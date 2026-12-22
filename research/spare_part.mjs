// Would a second copy of the Moon's pin-and-slot have fixed the outer planets?   node research/spare_part.mjs
// The machine as built comes from src/ (tooth counts only). The what-if machine puts one more pin-and-slot unit, with the lunar
// proportions measured on the bronze (axle 1.1 mm off centre, pin 9.6 mm out), into each planet's mean motion. The sky is
// astronomy-engine (VSOP87), which neither machine sees except where a line below says "fitted".
import { createMachine, TROPICAL_YEAR, meanElements } from '../src/astro.js';
import * as A from 'astronomy-engine';
const M = createMachine(), R = Math.PI / 180, w180 = x => ((x + 180) % 360 + 360) % 360 - 180, T = jd => A.MakeTime(jd - 2451545), el = M.elements, ax = id => M.bodies.get(id).axis;
export const LUNAR = 1.1 / 9.6;
const BODY = { saturn: A.Body.Saturn, jupiter: A.Body.Jupiter, mars: A.Body.Mars }, SYN = { saturn: 427 / 442, jupiter: 315 / 344, mars: 133 / 284 };
export const sky = (k, y) => { const r = M.read(y); return A.Ecliptic(A.GeoVector(BODY[k], T(r.jd), true)).elon; };
const slot = (L, e, w) => w + Math.atan2(Math.sin((L - w) * R), Math.cos((L - w) * R) - e) / R;                     // slotted wheel, axle off centre by e
export function whatif(k, y, e, w, dL = 0) { const p = M.spec.pinslots.find(q => q.id === k), a = ax(p.driver), b = ax(p.follower), q = Math.hypot(a[0] - b[0], a[1] - b[1]) / p.d, L = el[k] + dL + 360 * (1 - SYN[k]) * y, l = e ? slot(L, e, w) : L, s = el.sun + 360 * y;
  return Math.atan2(Math.sin(l * R) + q * Math.sin(s * R), Math.cos(l * R) + q * Math.cos(s * R)) / R; }
const grid = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + .5) / n);
const stat = (f, D) => { let s = 0, m = 0; for (const [y, t] of D) { const d = Math.abs(w180(f(y) - t)); s += d * d; m = Math.max(m, d); } return [Math.sqrt(s / D.length), m]; };
const data = (k, a, b, n = 6000) => grid(a, b, n).map(y => [y, sky(k, y)]);
const min1 = (f, a, b) => { let lo = a, hi = b; for (let j = 0; j < 5; j++) { let bx = lo, bv = 1e9; const st = (hi - lo) / 24; for (let i = 0; i <= 24; i++) { const x = lo + i * st, v = f(x); if (v < bv) { bv = v; bx = x; } } lo = bx - st; hi = bx + st; } return (lo + hi) / 2; };
if (process.argv[1].endsWith('spare_part.mjs')) {
  const f2 = x => x.map(v => v.toFixed(2)).join(' / ');
  for (const k in BODY) {
    const train = data(k, 0, 30, 2500), test = data(k, 30, 130, 9000), all = data(k, 0, 100, 9000);
    let chk = 0; for (const [y] of all) chk = Math.max(chk, Math.abs(w180(whatif(k, y, 0, 0) - M.read(y)[k])));
    // one free choice: which way round to mount the part
    const rw = (e, D = train) => { let best = [1e9]; for (let w = 0; w < 360; w += 5) { const v = stat(y => whatif(k, y, e, w), D)[0]; if (v < best[0]) best = [v, w]; } return min1(w => stat(y => whatif(k, y, e, w), D)[0], best[1] - 5, best[1] + 5); };
    const w = rw(LUNAR); let dL = 0, ww = w; for (let i = 0; i < 8; i++) { dL = min1(d => stat(y => whatif(k, y, LUNAR, ww, d), train)[0], dL - 4, dL + 4); ww = min1(q => stat(y => whatif(k, y, LUNAR, q, dL), train)[0], ww - 20, ww + 20); }
    const d0 = min1(d => stat(y => whatif(k, y, 0, 0, d), train)[0], -12, 12);
    const es = min1(e => { const q = rw(e, train.filter((_, i) => i % 8 === 0)); return stat(y => whatif(k, y, e, q), train)[0]; }, .02, .35), wS = rw(es);
    console.log(`\n${k}: formula reproduces the geared machine to ${chk.toExponential(1)} deg`);
    console.log('  rms / worst, deg          years 30-130 (never fitted)');
    console.log('  as built                 ', f2(stat(y => whatif(k, y, 0, 0), test)));
    console.log('  as built, start refitted ', f2(stat(y => whatif(k, y, 0, 0, d0), test)));
    console.log('  + exact lunar copy       ', f2(stat(y => whatif(k, y, LUNAR, w), test)), ` mounted toward ${((w % 360) + 360) % 360 | 0} deg, start unchanged`);
    console.log('  + copy, start refitted   ', f2(stat(y => whatif(k, y, LUNAR, ww, dL), test)), ` start moved ${dL.toFixed(2)} deg`);
    console.log('  + copy, wrong way round  ', f2(stat(y => whatif(k, y, LUNAR, w + 180), test)));
    console.log(`  + custom offset ${(es * 9.6).toFixed(2)} mm   `, f2(stat(y => whatif(k, y, es, wS), test)));
  }
}
