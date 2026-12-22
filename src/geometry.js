// Procedural geometry. Every mesh in the simulator is generated here from tooth counts and dimensions.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const TAU = Math.PI * 2;
export const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];

// Triangular teeth, as on the fragments (Price 1974; Freeth et al. 2006): straight flanks, slightly blunted tips.
export function toothOutline(z, m, ph = 0) {
  const p = TAU / z, rp = z * m / 2, ra = rp + 0.86 * m, rf = rp - 0.98 * m, pts = [];
  for (let k = 0; k < z; k++) { const c = ph + k * p; pts.push(polar(rf, c - .455 * p), polar(ra - .1 * m, c - .062 * p), polar(ra, c), polar(ra - .1 * m, c + .062 * p), polar(rf, c + .455 * p)); }
  return pts;
}
const toPath = (pts, P = THREE.Path) => { const s = new P(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; };
export const circlePts = (r, n = 96, x = 0, y = 0, a0 = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a0 + i / n * TAU), y + r * Math.sin(a0 + i / n * TAU)]);
export function spokeWindows(r0, r1, n, w, a0) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + k * TAU / n, b = a + TAU / n, i0 = Math.asin(w / 2 / r0), i1 = Math.asin(w / 2 / r1), pts = [], N = Math.ceil(r1 * (b - a) / 3) + 4;
    for (let i = 0; i <= N; i++) pts.push(polar(r1, a + i1 + (b - a - 2 * i1) * i / N));
    const M = Math.max(4, Math.ceil(r0 * (b - a) / 3)); for (let i = M; i >= 0; i--) pts.push(polar(r0, a + i0 + (b - a - 2 * i0) * i / M));
    out.push(pts);
  }
  return out;
}
export function extrude(outer, holes, z0, z1, bevel = .22, crease = .45) {
  const s = toPath(outer, THREE.Shape); for (const h of holes) s.holes.push(toPath(h));
  const b = Math.min(bevel, (z1 - z0) / 3);
  let g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1, steps: 1 });
  g.translate(0, 0, z0 + b); g.deleteAttribute('uv'); g = toCreasedNormals(g, crease); g.clearGroups(); return g;
}
export function tube(r0, r1, z0, z1, n = 72, b = .2) {                 // lathe about z with small bevels
  const v = (r, z) => new THREE.Vector2(r, z), pts = r0 > 0 ? [v(r0, z0 + b), v(r0 + b, z0), v(r1 - b, z0), v(r1, z0 + b), v(r1, z1 - b), v(r1 - b, z1), v(r0 + b, z1), v(r0, z1 - b), v(r0, z0 + b)] : [v(0, z0), v(r1 - b, z0), v(r1, z0 + b), v(r1, z1 - b), v(r1 - b, z1), v(0, z1)];
  let g = new THREE.LatheGeometry(pts, n); g.rotateX(Math.PI / 2); // lathe axis y -> z
  g.scale(1, 1, 1); g.deleteAttribute('uv'); g = toCreasedNormals(g, .5); fixWinding(g); return g;
}
// LatheGeometry orientation depends on the profile direction: flip triangles whose stored normal disagrees with their winding / points inward.
function fixWinding(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array; let vol = 0;
  for (let i = 0; i < p.length; i += 9) vol += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (vol < 0) { for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { let t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; t = n[i + 3 + k]; n[i + 3 + k] = -n[i + 6 + k]; n[i + 6 + k] = -t; n[i + k] = -n[i + k]; } }
}
export function squareArbor(z0, z1, h = 3, R = 3.7) { const pts = []; const c = Math.acos(h / R); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; for (let i = 0; i <= 4; i++) pts.push(polar(R, a + c + (Math.PI / 2 - 2 * c) * i / 4)); } return extrude(pts, [], z0, z1, .3, .6); }
export function crownTeeth(z, R, w, x0, h, body) {                    // contrate wheel, axis +x, teeth toward -x. x0 = pitch plane
  const pos = [], p = TAU / z, ri = R - w / 2, ro = R + w / 2, xt = x0 - .9 * h, xr = x0 + 1.0 * h, P = (r, a, x) => [x, r * Math.sin(a), -r * Math.cos(a)];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), n = 6;
  for (let k = 0; k < z; k++) { const c = (k + .5) * p, l = c - .455 * p, t0 = c - .05 * p, t1 = c + .05 * p, r = c + .455 * p, e = c + .5 * p, s = c - .5 * p;
    quad(P(ri, l, xr), P(ri, t0, xt), P(ro, t0, xt), P(ro, l, xr)); quad(P(ri, t0, xt), P(ri, t1, xt), P(ro, t1, xt), P(ro, t0, xt)); quad(P(ri, t1, xt), P(ri, r, xr), P(ro, r, xr), P(ro, t1, xt));
    quad(P(ri, s, xr), P(ri, l, xr), P(ro, l, xr), P(ro, s, xr)); quad(P(ri, r, xr), P(ri, e, xr), P(ro, e, xr), P(ro, r, xr));
    for (const [q, f] of [[ri, 1], [ro, 0]]) { const T = [P(q, l, xr), P(q, t0, xt), P(q, t1, xt), P(q, r, xr)]; f ? quad(T[3], T[2], T[1], T[0]) : quad(T[0], T[1], T[2], T[3]); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function rodX(r, x0, x1, n = 48) { const g = tube(0, r, x0, x1, n); g.rotateY(Math.PI / 2); return g; }
export function hullPts(a, ra, b, rb, n = 24) {                         // stadium / tapered capsule
  const d = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, t = Math.asin(Math.max(-1, Math.min(1, (ra - rb) / L))), pts = [];
  for (let i = 0; i <= n; i++) { const u = d + Math.PI / 2 - t + (Math.PI + 2 * t) * i / n; pts.push([a[0] + ra * Math.cos(u), a[1] + ra * Math.sin(u)]); }
  for (let i = 0; i <= n; i++) { const u = d - Math.PI / 2 + t + (Math.PI - 2 * t) * i / n; pts.push([b[0] + rb * Math.cos(u), b[1] + rb * Math.sin(u)]); }
  return pts;
}
export const rot = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
export const slotPts = (x0, x1, w) => hullPts([x0, 0], w / 2, [x1, 0], w / 2, 10);
export const rectPts = (x0, y0, x1, y1, r = 0, n = 6) => { if (!r) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; const o = []; for (const [cx, cy, a] of [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]]) for (let i = 0; i <= n; i++) o.push([cx + r * Math.cos(a + i / n * Math.PI / 2), cy + r * Math.sin(a + i / n * Math.PI / 2)]); return o; };
// Two-centre Greek spiral, clockwise from 12 o'clock seen from the back
export function spiralR(turn, r0, pitch) { const h = Math.floor(turn * 2 + 1e-9), rr = r0 + pitch / 2 * h; if (h % 2 === 0) return rr; const s = Math.sin(Math.PI / 2 - TAU * turn) * pitch / 2, cy = pitch / 2; return s + Math.sqrt(Math.max(0, s * s - cy * cy + rr * rr)); }
export const backDir = turn => Math.PI / 2 + TAU * turn;                  // back-view clockwise turn -> front-frame angle
export function spiralSlot(c, r0, pitch, turns, w) {
  const N = Math.round(turns * 180), a = [], b = [];
  for (let i = 0; i <= N; i++) { const t = Math.min(i / N * turns, turns - 1e-6), r = spiralR(t, r0, pitch), d = backDir(t); a.push([c[0] + (r + w / 2) * Math.cos(d), c[1] + (r + w / 2) * Math.sin(d)]); b.push([c[0] + (r - w / 2) * Math.cos(d), c[1] + (r - w / 2) * Math.sin(d)]); }
  return a.concat(b.reverse());
}
