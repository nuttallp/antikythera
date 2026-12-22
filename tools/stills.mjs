import { open, grab } from './serve.mjs'; import fs from 'node:fs';
const shots = JSON.parse(fs.readFileSync(process.argv[2])), out = process.argv[3], W = +(process.argv[4] || 1280), H = +(process.argv[5] || 720), N = +(process.argv[6] || 24);
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open('src/still.js', { width: W, height: H });
console.log(await page.evaluate((w, h, n) => window.init(w, h, n), W, H, N));
for (const s of shots) { const ms = await page.evaluate(o => window.shot(o), s); await grab(page, `${out}/${s.name}.png`); console.log(s.name, ms.toFixed(0) + ' ms'); } await close();
