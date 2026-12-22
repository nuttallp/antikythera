// node tools/filmstills.mjs outdir W H N t1,t2,...   (seconds, or shotname+offset)
import { open, grab } from './serve.mjs'; import fs from 'node:fs';
const [out, W, H, N, ts, cut] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const { page, close } = await open('src/filmpage.js', { width: +W, height: +H });
const info = await page.evaluate((w, h, cut) => window.init(w, h, cut), +W, +H, cut); console.log(JSON.stringify(info)); const T0 = Object.fromEntries(info.shots);
for (const q of ts.split(',')) { const m = q.match(/^([a-z]+)\+(.+)$/), t = m ? T0[m[1]] + +m[2] : +q; const ms = await page.evaluate((t, n) => window.frame(t, n), t, +N); await grab(page, `${out}/${q}.png`); console.log(q, t.toFixed(2), ms.toFixed(0) + 'ms'); } await close();
