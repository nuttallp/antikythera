// Film and interface lettering, drawn from the same single-stroke alphabet that engraves the dials.
import FONT from './font.js';
const X = { '.': [1.2, [[[.5, .15], [.7, .15], [.7, .4], [.5, .4], [.5, .15]]]], ',': [1.4, [[[.9, .6], [.3, -.9]]]], ':': [1.2, [[[.6, .9], [.6, 1.1]], [[.6, 3.6], [.6, 3.8]]]], "'": [1, [[[.5, 6], [.5, 4.6]]]], '=': [3.6, [[[.3, 2.2], [3.3, 2.2]], [[.3, 3.8], [3.3, 3.8]]]], '+': [3.6, [[[.2, 3], [3.4, 3]], [[1.8, 1.4], [1.8, 4.6]]]], '×': [3.2, [[[.3, 1.6], [2.9, 4.4]], [[2.9, 1.6], [.3, 4.4]]]], '(': [1.6, [[[1.4, 6.4], [.5, 4.8], [.3, 3], [.5, 1.2], [1.4, -.4]]]], ')': [1.6, [[[.2, 6.4], [1.1, 4.8], [1.3, 3], [1.1, 1.2], [.2, -.4]]]], '°': [1.8, [[[.9, 6], [.3, 5.4], [.9, 4.8], [1.5, 5.4], [.9, 6]]]], '?': [3, [[[.3, 4.7], [.6, 5.6], [1.5, 6], [2.4, 5.6], [2.7, 4.6], [2.3, 3.7], [1.5, 3], [1.5, 1.8]], [[1.4, .15], [1.6, .15], [1.6, .4], [1.4, .4], [1.4, .15]]]], '±': [3.6, [[[.2, 3.6], [3.4, 3.6]], [[1.8, 2], [1.8, 5.2]], [[.2, .6], [3.4, .6]]]], '!': [1.2, [[[.6, 6], [.6, 1.9]], [[.5, .15], [.7, .15], [.7, .4], [.5, .4], [.5, .15]]]], '•': [1.4, [[[.7, 2.9], [.7, 3.1]]]] };
const glyph = ch => X[ch] || FONT[ch] || FONT[' '];
// The dials are cut with short straight strokes. On screen the round letters get a true curve through the same points; corners and long straights stay as they are.
const DIV = 6, curve = l => {
  const n = l.length, shut = n > 3 && Math.hypot(l[0][0] - l[n - 1][0], l[0][1] - l[n - 1][1]) < 1e-6, seg = i => { const a = l[i], b = l[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d, d]; };
  if (n < 4) return l; const S = l.slice(1).map((_, i) => seg(i)), tan = i => { const p = S[i - 1] || (shut && S[n - 2]), q = S[i] || (shut && S[0]); if (!p || !q || p[0] * q[0] + p[1] * q[1] < .6) return null; const u = p[2] > 1.9 * q[2] ? 0 : q[2] > 1.9 * p[2] ? 1 : p[2] / (p[2] + q[2]), x = p[0] * (1 - u) + q[0] * u, y = p[1] * (1 - u) + q[1] * u, m = Math.hypot(x, y); return [x / m, y / m]; };
  const T = l.map((_, i) => tan(i)), out = [l[0]]; for (let i = 0; i < n - 1; i++) { const a = l[i], b = l[i + 1], s = S[i], mir = t => { const k = 2 * (t[0] * s[0] + t[1] * s[1]); return [k * s[0] - t[0], k * s[1] - t[1]]; }, A = T[i] || (T[i + 1] ? mir(T[i + 1]) : s), B = T[i + 1] || (T[i] ? mir(T[i]) : s);
    for (let j = 1; j <= DIV; j++) { const t = j / DIV, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 1 - h0, h3 = t3 - t2; out.push([0, 1].map(k => h0 * a[k] + h1 * s[2] * A[k] + h2 * b[k] + h3 * s[2] * B[k])); } } return out; };
const SMOOTH = new Map(), strokes = ch => { let g = SMOOTH.get(ch); if (!g) { const [adv, st] = glyph(ch); SMOOTH.set(ch, g = [adv, st.map(curve)]); } return g; };
export function measure(s, h, track = 2) { const k = h / 6; let w = -track * k; for (const c of s) w += (glyph(c)[0] + track) * k; return w; }
// reveal in [0,1] writes the text on, letter by letter
export function write(c, s, x, y, h, { align = 'l', track = 2, w = h * .1, color = '#f3e6cf', alpha = 1, reveal = 1, halo = .5 } = {}) {
  if (alpha <= 0 || reveal <= 0) return; const k = h / 6, W = measure(s, h, track); let px = align === 'c' ? x - W / 2 : align === 'r' ? x - W : x; const n = [...s].length;
  c.save(); c.lineCap = c.lineJoin = 'round';
  [...s].forEach((ch, i) => {
    const [adv, st] = strokes(ch), a = Math.max(0, Math.min(1, reveal * (n * .35 + 4) / 4 - i * .35 / 4)); 
    if (a > 0) for (const pass of halo ? [0, 1] : [1]) { c.globalAlpha = alpha * (pass ? 1 : halo * .5) * a; c.strokeStyle = pass ? color : '#050302'; c.lineWidth = pass ? w : w + h * .22; c.beginPath();
      for (const l of st) { const L = l.length - 1, e = a * L; for (let q = 0; q <= L; q++) { const P = l[q]; if (q === 0) { c.moveTo(px + P[0] * k, y - P[1] * k); continue; } if (q - 1 >= e) break; const f = Math.min(1, e - (q - 1)), O = l[q - 1]; c.lineTo(px + (O[0] + (P[0] - O[0]) * f) * k, y - (O[1] + (P[1] - O[1]) * f) * k); } } c.stroke(); }
    px += (adv + track) * k;
  }); c.restore();
}
