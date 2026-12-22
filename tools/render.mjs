// node tools/render.mjs [--w 1920 --h 1080 --n 56 --fps 30 --from 0 --to end --out cinematic/video.mp4 --crf 15 --cut film|social]
// Renders the film frame by frame in headless Chrome and pipes the frames straight to ffmpeg.
import { spawn } from 'node:child_process'; import { open } from './serve.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { parseArgs } from 'node:util';
const a = parseArgs({ options: Object.fromEntries(['w', 'h', 'n', 'fps', 'from', 'to', 'out', 'crf', 'cut'].map(k => [k, { type: 'string' }])) }).values, W = +(a.w || 1920), H = +(a.h || 1080), N = +(a.n || 56), fps = +(a.fps || 30), out = a.out || 'cinematic/video.mp4';
fs.mkdirSync(path.dirname(out), { recursive: true }); const { page, close } = await open('src/filmpage.js', { width: W, height: H }); const info = await page.evaluate((w, h, cut) => window.init(w, h, cut), W, H, a.cut);
const f0 = Math.round((+a.from || 0) * fps), f1 = Math.round(Math.min(+a.to || info.duration, info.duration) * fps), ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', a.crf || '15', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709', '-threads', '4', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r())); const t0 = Date.now();
for (let f = f0; f < f1; f++) {
  const s = await page.evaluate((t, n) => { window.frame(t, n); return document.querySelector('canvas').toDataURL('image/jpeg', .98); }, f / fps, N);
  if (!ff.stdin.write(Buffer.from(s.slice(23), 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  if ((f - f0) % 150 === 149) console.log(`${f + 1 - f0}/${f1 - f0} frames, ${((Date.now() - t0) / (f + 1 - f0)).toFixed(0)} ms each`);
}
ff.stdin.end(); await done; console.log(`wrote ${out}: ${f1 - f0} frames in ${((Date.now() - t0) / 60000).toFixed(1)} min`); await close();
