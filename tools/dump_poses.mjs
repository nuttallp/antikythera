// Hands the solver's own poses, tooth phases and dial data to the Python CAD so both share one machine.
import { writeFileSync } from 'node:fs';
import { createMachine, eclipseGlyphs, metonicMonths, EPOCH_JD, egyptian } from '../src/astro.js';
const M = createMachine(), n = +(process.argv[2] || 60), samples = [];
for (let i = 0; i < n; i++) { const y = i === 0 ? 0 : i / n * 18.61 + (i * 0.6180339 % 1) * 0.31, r = M.read(y); const axes = {}; for (const [b, o] of M.bodies) if (o.frame !== 'side') axes[b] = M.worldAxis(r.st, b);
  samples.push({ years: y, st: r.st, axes }); }
writeFileSync('cad/poses.json', JSON.stringify({ ph: Object.fromEntries([...M.gears].map(([k, g]) => [k, g.ph])), phase: M.phase, offset: M.offset, samples,
  meshes: M.order.filter(o => o.kind === 'mesh').map(o => ({ a: o.A.id, b: o.B.id, carrier: o.carrier })), glyphs: eclipseGlyphs(), metonic: metonicMonths(), egyptian: egyptian(EPOCH_JD) }));
