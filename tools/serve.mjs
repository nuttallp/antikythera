// Headless Chrome with a real GPU, loading a bundled entry point from memory.
import esbuild from 'esbuild'; import puppeteer from 'puppeteer-core'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import http from 'node:http'; import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..');
function chrome() { if (process.env.CHROME) return process.env.CHROME; const c = path.join(os.homedir(), '.cache/puppeteer/chrome-headless-shell'); const m = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']; return m.find(fs.existsSync) || c; }
// Hard stop: kills the browser if its process tree passes LIMIT_GB or the machine runs short of memory.
// (An early version of this renderer exhausted the host's memory. This must stay.)
const LIMIT_GB = +(process.env.AK_MEM_GB || 5), MIN_FREE = 15;
function guard(pid) {
  const tick = () => { try {
    const rows = execFileSync('ps', ['-axo', 'pid=,ppid=,rss='], { encoding: 'utf8' }).trim().split('\n').map(l => l.trim().split(/\s+/).map(Number)), kids = new Set([pid]); let grew = true;
    while (grew) { grew = false; for (const [p, q] of rows) if (kids.has(q) && !kids.has(p)) { kids.add(p); grew = true; } }
    const gb = rows.reduce((a, [p, , r]) => a + (kids.has(p) ? r : 0), 0) / 1048576; guard.peak = Math.max(guard.peak || 0, gb);
    const free = process.platform === 'darwin' ? +execFileSync('/usr/sbin/sysctl', ['-n', 'kern.memorystatus_level'], { encoding: 'utf8' }) : 100; guard.minFree = Math.min(guard.minFree ?? 100, free);
    if (gb > LIMIT_GB || free < MIN_FREE) { for (const p of kids) try { process.kill(p, 'SIGKILL'); } catch {} console.error(`MEMORY GUARD: browser ${gb.toFixed(1)} GB, system ${free}% free. Killed.`); process.exit(9); }
  } catch (e) { if (e.code !== 'ESRCH') console.error('guard', e.message); } };
  const h = setInterval(tick, 200); h.unref(); return () => clearInterval(h);
}
export async function bundle(entry, minify = false) { const r = await esbuild.build({ entryPoints: [path.join(root, entry)], bundle: true, write: false, format: 'iife', minify, target: 'es2022', logLevel: 'error' }); return r.outputFiles[0].text; }
export async function open(entry, { width = 1920, height = 1080 } = {}) {
  const js = await bundle(entry); return serve(`<!doctype html><meta charset=utf8><style>body{margin:0;background:#000}</style><canvas></canvas><script>${js.replace(/<\/script/g, '<\\/script')}</script>`, { width, height });
}
export const openFile = (f, o) => serve(fs.readFileSync(f, 'utf8'), o);
async function serve(html, { width, height }) {
  const srv = http.createServer((q, s) => { s.setHeader('content-type', 'text/html'); s.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await puppeteer.launch({ executablePath: chrome(), headless: true, protocolTimeout: 0, args: ['--use-angle=' + (process.platform === 'darwin' ? 'metal' : 'gl'), '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-timer-throttling', '--hide-scrollbars'] });
  const stop = guard(b.process().pid); const p = await b.newPage(); await p.setViewport({ width, height }); let seen = 0; p.on('console', m => { if (seen++ < 12) console.log('[page]', m.text().slice(0, 1200)); }); p.on('console', m => { if (/CONTEXT_LOST|command buffer/i.test(m.text())) { console.error('GPU context lost: stopping'); b.process().kill('SIGKILL'); process.exit(8); } }); p.on('pageerror', e => console.log('[error]', String(e.stack || e).slice(0, 1500)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); return { page: p, close: async () => { stop(); console.log(`peak browser memory ${guard.peak?.toFixed(2)} GB, lowest system free ${guard.minFree}%`); await b.close(); srv.close(); } };
}
export async function grab(page, file, type = 'image/png', q = .95) { const s = await page.evaluate((t, q) => document.querySelector('canvas').toDataURL(t, q), type, q); fs.writeFileSync(file, Buffer.from(s.split(',')[1], 'base64')); }
