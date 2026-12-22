// Builds the public page into _site/: node tools/site.mjs   (needs ffmpeg; run npm run build first)
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import COAST from '../src/coast.js'; import { FREETH, JONES, residuals, solve } from '../research/earth_spin.mjs';
const root = path.resolve(import.meta.dirname, '..'), at = (...p) => path.join(root, ...p), out = at('_site'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
const X = l => ((l + 80) / 140 * 900).toFixed(1), Y = b => ((66 - b) / 66 * 470 * .94 + 10).toFixed(1); let d = '';
for (const c of COAST) { let x = 0, y = 0; const P = []; for (let i = 0; i < c.length; i += 2) { x += c[i]; y += c[i + 1]; P.push([x / 20, y / 20]); } if (P.some(([l, b]) => l > -84 && l < 64 && b > -6 && b < 72)) d += 'M' + P.map(([l, b]) => X(l) + ' ' + Y(b)).join('L') + 'Z'; }
const f = solve(residuals(FREETH)), j = solve(residuals(JONES)), r = x => +(x * 15).toFixed(1), page = fs.readFileSync(at('site/index.html'), 'utf8').replace('<!--MAP-->', `<path d="${d}" fill="#6b5230" stroke="#c69a56" stroke-width=".8" fill-rule="evenodd"/>`).replace('/*DATA*/null', JSON.stringify({ f: r(f.off), fe: r(f.se), j: r(j.off), je: r(j.se) }));
fs.writeFileSync(path.join(out, 'index.html'), page); fs.writeFileSync(path.join(out, '.nojekyll'), ''); fs.copyFileSync(at('dist/antikythera.html'), path.join(out, 'simulator.html')); fs.copyFileSync(at('docs/img/earth_spin.png'), path.join(out, 'earth_spin.png'));
const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a]), film = at('cinematic/antikythera_social.mp4');
ff('-i', film, '-vf', 'scale=1080:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', path.join(out, 'film.mp4')); ff('-i', film, '-frames:v', '1', '-vf', 'scale=1080:-2', '-q:v', '3', path.join(out, 'poster.jpg')); ff('-i', film, '-frames:v', '1', '-vf', 'scale=1200:-2,crop=1200:630:0:20', '-q:v', '3', path.join(out, 'card.jpg'));
for (const n of fs.readdirSync(out)) console.log(n, fs.statSync(path.join(out, n)).size);
