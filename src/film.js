// The film: a list of shots. Each shot says which moment of machine time is on screen, where the camera is and what is
// written over it. Nothing here moves a gear. Shots only choose the crank position (in years) that the solver is given.
import * as THREE from 'three';
import SPEC from './mechanism.js';
import { G } from './materials.js';
import { write, measure } from './lettering.js';
import { fmtJD } from './astro.js';
import { Globe } from './globe.js';
export const R = Math.PI / 180, PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (x, a = 0, b = 1) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); }, lerp = (a, b, u) => a + (b - a) * u;
// from research/earth_spin.mjs: the longitude the engraved hours fit with no slowdown, and with the accepted 3.5 hours
export const ECL = 1.5774, SPIN = { wrong: -31, right: 22, hours: 3.5 };
export const FPS = 30, SHUTTER = .5;
export const GOLD = '#f0c987', PALE = '#f6ecd9', DIM = '#b9a98f', D = SPEC.display;
// fade in at a, out at b (seconds inside the shot)
export const env = (t, a, b, i = .8, o = .6) => ss(t, a, a + i) * (1 - ss(t, b - o, b));
// spherical camera keys: { az, el, r, at, fov, ap }, azimuth 0 = front, 180 = back
export function cam(t, keys) { let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++; const a = keys[i], b = keys[i + 1] || a, u = b === a ? 0 : (keys.length > 2 ? ss(t, a.t, b.t) : (x => x * x * (3 - 2 * x))(clamp((t - a.t) / (b.t - a.t)))), m = k => lerp(a[k], b[k], u), at = a.at.map((v, j) => lerp(v, b.at[j], u)), az = m('az') * R, el = m('el') * R, r = Math.exp(lerp(Math.log(a.r), Math.log(b.r), u));
  return { at, pos: [at[0] + r * Math.cos(el) * Math.sin(az), at[1] + r * Math.sin(el), at[2] + r * Math.cos(el) * Math.cos(az)], fov: m('fov'), ap: m('ap'), focus: a.focus ? a.focus.map((v, j) => lerp(v, (b.focus || a.focus)[j], u)) : at }; }
// play a shot faster: d, camera, crank and text all share one clock
const tight = (k, s) => { const o = { ...s, d: +(s.d * k).toFixed(3) }; for (const f of ['year', 'cam', 'light', 'glow', 'show', 'date', 'fade', 'explode', 'globe']) if (typeof s[f] === 'function') o[f] = (t, ...a) => s[f](t / k, ...a); o.text = (f, t, r) => s.text(f, t / k, r); return o; };
export const NOFRONT = { case: 0, dial: 0, rings: 0, hands: 0, moon: 0, tubes: 0, front: 0 }, BACKOPEN = { case: 0, backplate: 0, hands: 0 };
const MARS = { case: 0, dial: 0, rings: 0, hands: 0, moon: 0, tubes: 0, front: 0, cp: 0, b1: 0, cosmos1: 0, strap: 0, frame: 0, back: 0, input: 0, crank: 0, backplate: 0, pillars: 0 };   // only the wheels that drive Mars
export const TRAIN = { ...BACKOPEN, input: 0, crank: 0, cosmos1: 0, cosmos2: 0, cp: 0, strap: 0, pillars: 0, ...NOFRONT }; for (const b of ['e34', 'k1', 'k2', 'l', 'm', 'n', 'o', 'p', 'q', 'f', 'g', 'h', 'i', 'e6']) TRAIN['#' + b] = 0;   // only the wheels that drive the Moon

export class Film {
  constructor(studio, model, w, h) {
    this.s = studio; this.m = model; if (studio.scene) { this.globe = model.globe ??= new Globe(); if (!this.globe.root.parent) studio.scene.add(this.globe.root); } this.shots = this.script(); let t = 0; for (const x of this.shots) { x.t0 = t; t += x.d - (x.xf || 0); } this.duration = t;
    const cv = this.cv = document.createElement('canvas'); cv.width = w; cv.height = h; this.c = cv.getContext('2d', { willReadFrequently: true }); this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.NoColorSpace; this.tex.premultiplyAlpha = true; this.tex.generateMipmaps = false; this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.k = h / 1080; this.W = w / this.k;
  }
  // x: overlap (cross-dissolve) with the next shot, seconds
  active(t) { const out = []; this.shots.forEach((s, i) => { if (t >= s.t0 && t < s.t0 + s.d) { const p = this.shots[i - 1], n = this.shots[i + 1]; let w = 1; if (p?.xf && t < p.t0 + p.d) w = ss(t, s.t0, p.t0 + p.d); if (n && s.xf && t > n.t0) w = 1 - ss(t, n.t0, s.t0 + s.d); out.push([s, w]); } }); return out.length ? out : [[this.shots.at(-1), 1]]; }
  setup(s, t) {                                                         // state of the world at shot time t
    const { m, s: st } = this, y = s.year(t); this.y = y; const r = m.pose(y, s.explode ? s.explode(t) : 0), c = s.cam(t, r, m);
    this.globe.root.visible = !!s.globe; m.root.visible = !s.globe; if (s.globe) this.globe.pose(s.globe(t));
    if (s.follow) { const b = m.M.bodies.get(s.follow), a = r.st[s.follow], rot = p => { const x = p[0] - b.axis[0], q = p[1] - b.axis[1]; return [b.axis[0] + x * Math.cos(a) - q * Math.sin(a), b.axis[1] + x * Math.sin(a) + q * Math.cos(a), p[2]]; }; const o = c.pos.map((v, i) => v - c.at[i]); c.at = rot(c.at); c.focus = rot(c.focus); c.pos = o.map((v, i) => v + c.at[i]); }   // the camera rides with that wheel but stays upright
    st.look(c.pos, c.at, c.fov, { aperture: c.ap, focus: c.focus }); st.target.set(...(s.target || c.at)); st.radius = s.radius || 260; st.domeAxis = null; const L = s.light ? s.light(t) : {}; st.rig((L.yaw ?? (s.back ? 180 : 0)) * R, L); st.table.visible = !!s.table; G.uFocus.value.set(...c.focus); G.uFocusR.value = s.pool || 1e5; G.uFall.value = s.fall ?? .12; m.glow(s.glow ? s.glow(t) : {}); return r;
  }
  render(t, N) {
    const { s: S, m } = this, act = this.active(t), dt = SHUTTER / FPS; S.frame = Math.round(t * FPS); S.begin(); let fade = 0, exp = 0;
    act.forEach(([s, w]) => { const n = act.length === 1 ? N : Math.max(10, Math.round(N * (.3 + .4 * w)));
      for (let i = 0; i < n; i++) S.sample(i, n, u => { const tt = t - s.t0 + (u - .5) * dt; this.setup(s, tt); m.reveal(s.show ? s.show(tt) : {}, ((i * .61803399 + .37) % 1)); }, w / n * 64);
      const T = t - s.t0; fade += w * (s.fade ? s.fade(T) : 1); exp += w * (typeof s.exposure === 'function' ? s.exposure(T) : s.exposure ?? 1); });
    S.grade.fade = fade; S.grade.exposure = exp; const c = this.c, k = this.k; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height); c.setTransform(k, 0, 0, k, 0, 0);
    for (const [s, w] of act) { const T = t - s.t0; const r = this.setup(s, T); this.a = w; S.cam.updateMatrixWorld(true); s.text?.(this, T, r); if (s.date) this.date(r, w * s.date(T)); }
    this.tex.needsUpdate = true; S.finish(this.tex);
  }
  // ------------------------------------------------------------ typography
  px(v) { const p = (Array.isArray(v) ? new THREE.Vector3(...v) : v.clone()).project(this.s.cam); return [(p.x + 1) / 2 * this.W, (1 - p.y) / 2 * 1080]; }
  date(r, a) { if (a <= 0) return; write(this.c, fmtJD(r.jd).toUpperCase(), this.W - 96, 984, 24, { align: 'r', alpha: a, color: PALE, w: 2.2 }); }
  bed(e) { const c = this.c, g = c.createLinearGradient(0, 1080, 0, 700); for (const [p, a] of [[0, .78], [.35, .55], [.7, .18], [1, 0]]) g.addColorStop(p, `rgba(5,4,3,${a * e})`); c.save(); c.fillStyle = g; c.fillRect(0, 700, this.W, 380); c.restore(); }
  caption(big, lines, t, a, b, { x = 96, y = 944, k = 1, h = 38 * k, align = 'l' } = {}) { const e = env(t, a, b) * this.a; if (e <= 0) return; this.bed(e); const ls = [].concat(lines || []); const y0 = y - (ls.length - 1) * 36 * k - (k - 1) * 14;
    write(this.c, big, x, y0, h, { alpha: e, reveal: ss(t, a, a + 1.3), color: GOLD, w: h * .085, align, track: 2.4 }); ls.forEach((s, i) => write(this.c, s, x, y0 + (40 + i * 36) * k, 18.5 * k, { alpha: ss(t, a + .55 + i * .2, a + 1.4 + i * .2) * e, align, color: PALE, w: 1.75 * k })); }
  label(at, dx, dy, title, sub, t, a, b, { dot = true, k = 1 } = {}) {
    const e = env(t, a, b, .5, .5) * this.a; if (e <= 0) return; const [x, y] = this.px(at), g = ss(t, a, a + .7), c = this.c, X = x + dx, Y = y + dy, dir = Math.sign(dx) || 1, len = Math.max(measure(title, 21 * k), sub ? measure([].concat(sub).reduce((p, q) => q.length > p.length ? q : p, ''), 16.5 * k) : 0) + 8;
    { const n = [].concat(sub || []).length, w = len + 40, h = (52 + n * 27 + (n ? 10 : 0)) * k, cx = X + dir * len / 2, cy = Y - 40 * k + h / 2, q = c.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, a] of [[0, .6], [.5, .44], [.8, .14], [1, 0]]) q.addColorStop(p, `rgba(6,4,3,${a * e * g})`); c.save(); c.translate(cx, cy); c.scale(w * .78, h * .95); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); }
    c.save(); c.lineCap = 'round'; for (const [col, w, al] of [['#050302', 5, .35], [GOLD, 1.8, 1]]) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = e * al; c.beginPath(); c.moveTo(x, y); const g1 = clamp(g * 2), g2 = clamp(g * 2 - 1); c.lineTo(x + dx * g1, y + dy * g1); if (g2 > 0) c.lineTo(X + dir * len * g2, Y); c.stroke(); } if (dot) { c.globalAlpha = e; c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, 4.2 * g, 0, 7); c.fill(); } c.restore();
    const o = { align: dir > 0 ? 'l' : 'r', alpha: e }; write(this.c, title, X + dir * 6, Y - 11 * k, 21 * k, { ...o, reveal: ss(t, a + .3 / k, a + 1.1 / k), color: PALE, w: 2 * k }); [].concat(sub || []).forEach((q, i) => write(this.c, q, X + dir * 6, Y + (29 + i * 27) * k, 16.5 * k, { ...o, alpha: e * ss(t, a + .7 / k, a + 1.3 / k), color: '#efe0c4', w: 1.65 * k }));
  }
  gear(id, ang, rim = 1) { const m = this.m, g = m.M.gears.get(id), me = m.gearMesh[id], q = m.M.bodies.get(g.body)?.gears.find(x => x.id === id) || g, ax = m.M.worldAxis(m.reading.st, g.body); const r = q.teeth * q.m / 2 * rim, z = me.geometry.boundingBox; return new THREE.Vector3(ax[0] + r * Math.cos(ang * R), ax[1] + r * Math.sin(ang * R), (this.s.cam.position.z > 0 ? z.max.z : z.min.z) + me.position.z); }
  stone(k) { const p = this.m.stones[k], v = new THREE.Vector3(); p.geometry.boundingSphere ?? p.geometry.computeBoundingSphere(); return p.localToWorld(v.copy(p.geometry.boundingSphere.center)); }

  track(a, b, lat, e) { e *= this.a; if (e <= 0 || Math.abs(b - a) < .2) return; const c = this.c; c.save(); c.lineCap = c.lineJoin = 'round'; for (const [col, w, al] of [['#050302', 10, .4], ['#ffb48c', 5, 1]]) { c.beginPath(); for (let i = 0; i <= 60; i++) c[i ? 'lineTo' : 'moveTo'](...this.px(this.globe.at(lerp(a, b, i / 60), lat, 100.6))); c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = e * al; c.stroke(); } c.restore(); }
  // ------------------------------------------------------------ script
  script() {
    const RETRO0 = 1.377, M = this.m.M; let ECLT;
    return [
      // the first fifteen seconds: say what it is, show metal under a hard light, then name the two things it does
      { name: 'card', d: 4.4, year: t => .02 * t, radius: 120, target: [84, -70, 0], pool: 56, fall: .01, exposure: .5, fade: t => ss(t, 0, .4),
        show: () => ({ ...NOFRONT, frame: 1, cosmos2: 0, cp: 0, strap: 0, pillars: 0, cosmos1: 0, backplate: 0, input: 0, crank: 0 }), light: t => ({ yaw: lerp(-74, -40, t / 4.4), key: 1.2, rim: .8, env: .28 }),
        cam: t => cam(t, [{ t: 0, az: 46, el: -20, r: 128, at: [90, -64, 4], fov: 26, ap: 2.6 }, { t: 4.4, az: 52, el: -23, r: 142, at: [86, -68, 4], fov: 26, ap: 2.4 }]),
        text: (f, t) => { const w = (s, y, h, a0, a1, col, lw, tr) => write(f.c, s, f.W / 2, y, h, { align: 'c', alpha: f.a * ss(t, a0, a0 + .4), reveal: ss(t, a0, a1), color: col, w: lw, track: tr, halo: .6 }); w('THE ANTIKYTHERA MECHANISM', 506, 62, .1, 1, PALE, 4.8, 2.7); w('IS A 2,000-YEAR-OLD BRONZE COMPUTER', 592, 32, .7, 1.5, GOLD, 2.9, 2.5); w('THAT PREDICTED ECLIPSES AND TRACKED THE PLANETS', 646, 32, 1.1, 2, GOLD, 2.9, 2.5); } },
      { name: 'mesha', d: 2, exposure: 1.1, year: t => .3 + .055 * t, radius: 110, target: [100, 0, 20], fall: .12, pool: 80, show: () => ({ ...NOFRONT, cosmos2: 0, cp: 0, strap: 0, cosmos1: 0, backplate: 0, pillars: 0, crank: 0 }), light: t => ({ yaw: lerp(72, 54, t / 2), key: 2.3, rim: .9, env: .3 }),
        cam: t => cam(t, [{ t: 0, az: -18, el: 38, r: 112, at: [104, 0, 11], fov: 28, ap: 1.7 }, { t: 2, az: -26, el: 32, r: 98, at: [106, 0, 11], fov: 28, ap: 1.7 }]) },
      { name: 'meshb', d: 2, back: true, exposure: 1.3, year: t => 1.6 + .02 * t, radius: 110, target: [16, -20, -26], fall: .12, pool: 90, light: t => ({ yaw: lerp(148, 164, t / 2), key: 3.1, rim: 1, env: .26 }), show: () => TRAIN,
        cam: t => cam(t, [{ t: 0, az: 198, el: 25, r: 124, at: [17, -16, -26], fov: 28, ap: 1.8 }, { t: 2, az: 192, el: 21, r: 108, at: [15, -20, -26], fov: 28, ap: 1.8 }]) },
      { name: 'meshc', d: 1.9, back: true, exposure: 1.15, light: t => ({ yaw: lerp(128, 144, t / 1.9), key: 2.9, rim: 1, env: .27 }), follow: 'b1', year: t => 1.33 + .05 * t, radius: 95, target: [-8, -64, 56], fall: .15, pool: 110, show: () => MARS,
        cam: t => cam(t, [{ t: 0, az: 166, el: 22, r: 128, at: [6, -58, 56], fov: 28, ap: 1.7 }, { t: 1.9, az: 173, el: 17, r: 112, at: [4, -60, 56], fov: 28, ap: 1.7 }]) },
      { name: 'glance', d: 2.5, back: true, exposure: 1.15, year: t => 3.3 + .06 * t, radius: 190, target: [0, -100, -60], fall: .16, pool: 260, light: t => ({ yaw: 180 + lerp(-44, -30, t / 2.5), key: 1.8, env: .6 }),
        cam: t => cam(t, [{ t: 0, az: 156, el: 9, r: 372, at: [-60, -104, -60], fov: 32, ap: 1.8 }, { t: 2.5, az: 161, el: 8, r: 350, at: [-60, -106, -60], fov: 32, ap: 1.8 }]),
        text: (f, t) => f.label(f.cell(20), 250, -190, 'ECLIPSE DIAL', 'THE MONTH AND THE HOUR', t, .1, 3.2, { k: 1.55 }) },
      { name: 'point', d: 3, xf: .5, year: t => .1 + .06 * t, radius: 150, target: [0, 0, 95], fall: .22, pool: 240, light: t => ({ yaw: lerp(50, 32, t / 3), key: 1.7, env: .6 }),
        cam: t => cam(t, [{ t: 0, az: 27, el: 13, r: 372, at: [74, -2, 100], fov: 32, ap: 2 }, { t: 3, az: 20, el: 10, r: 388, at: [72, -2, 100], fov: 32, ap: 2 }]),
        text: (f, t) => f.label(f.stone('jupiter'), 290, -345, 'PLANETARY POINTERS', 'WHERE EACH PLANET IS TONIGHT', t, .1, 3.4, { k: 1.55 }) },
      tight(0.8, { name: 'crank', d: 12.5, xf: .8, year: t => .3 + .032 * t + .012 * Math.max(0, t - 2) ** 1.5 * .5, radius: 190, target: [50, 0, 10], fall: .3, pool: 330,
        show: () => ({ ...NOFRONT, cosmos2: 0, cp: 0, strap: 0, cosmos1: 0, backplate: 0, pillars: 0 }), glow: t => ({ a1: .5 * env(t, 1.6, 4.4), b1: .22 * env(t, 4.8, 8.4) }), light: () => ({ yaw: 18 }),
        cam: t => cam(t, [{ t: 0, az: 34, el: 16, r: 330, at: [112, -6, 22], fov: 30, ap: 2.2 }, { t: 12.5, az: 14, el: 10, r: 640, at: [40, 0, 5], fov: 30, ap: 1.2 }]),
        text: (f, t) => { f.label(f.m.gearMesh.a1.localToWorld(new THREE.Vector3(111, 20, 14)), -150, -190, 'CROWN WHEEL', '48 TEETH', t, 1.6, 6.4); f.label(f.gear('b1', 62, .93), 210, -60, 'MAIN DRIVE WHEEL', ['223 TEETH', 'ONE TURN IS ONE YEAR'], t, 5, 12); f.caption('TURN THE CRANK', 'ONE TURN CARRIES THE MACHINE THROUGH 78.6 DAYS', t, .9, 11.8); } }),
      tight(0.6, { name: 'hero', d: 12, xf: 1, table: true, year: t => .02 * t, radius: 340, target: [0, 0, 20], fall: .05, pool: 560, date: t => ss(t, 3, 4), light: () => ({ yaw: -12 }),
        cam: t => cam(t, [{ t: 0, az: -46, el: 5, r: 1300, at: [-150, -20, 30], fov: 28, ap: 1.6 }, { t: 12, az: -17, el: 7, r: 1080, at: [-165, -14, 50], fov: 28, ap: 1.6 }]),
        text: (f, t) => f.caption('GREECE, BEFORE 60 BC', ['A CRANK, A BOX OF GEARS AND THE KNOWN COSMOS ON ITS FACE', 'RECONSTRUCTED AFTER FREETH AND COLLEAGUES, 2021'], t, 1.6, 11.2) }),
      tight(0.88, { name: 'dial', d: 17, xf: 1, year: t => .24 + .021 * t, radius: 135, target: [0, 0, 95], fall: .3, pool: 260, date: () => 1,
        cam: t => cam(t, [{ t: 0, az: -24, el: 14, r: 400, at: [-6, 0, 100], fov: 33, ap: 2.4 }, { t: 17, az: 17, el: 8, r: 372, at: [6, 0, 100], fov: 33, ap: 2.4 }]),
        text: (f, t) => { const L = [['mercury', 'MERCURY', 1.5], ['venus', 'VENUS', 3.1], ['sun', 'SUN', 4.7], ['mars', 'MARS', 6.3], ['jupiter', 'JUPITER', 7.9], ['saturn', 'SATURN', 9.5]]; for (const [i, [k, n, a]] of L.entries()) { const p = f.px(f.stone(k)), c = f.px([0, 0, 100]), s = Math.sign(p[0] - c[0]) || 1; f.label(f.stone(k), s * (520 - Math.abs(p[0] - c[0])), 250 + (i % 4) * 92 - p[1], n, null, t, a, a + 4); }
          f.label(f.ball(), 250, -170, 'MOON', 'BLACK AND WHITE BALL SHOWS ITS PHASE', t, 11.4, 16.4); f.caption('THE SKY ON ONE FACE', 'POINTERS READ AGAINST THE ZODIAC AND THE EGYPTIAN YEAR', t, 1, 16.2); } }),
      tight(0.72, { name: 'phase', d: 11, xf: .8, year: t => 12 * 19 / 235 - .0035 + .0868 * (t + .4) / 11, radius: 70, fall: .25, pool: 120, date: () => 1, light: () => ({ yaw: 0 }),
        cam(t, r, m) { const a = r.st.b3 + M.offset.moon + PI / 2, b = [D.ballX * Math.cos(a), D.ballX * Math.sin(a), D.ballZ]; return { at: [b[0] * .8, b[1] * .8 , 124], pos: [b[0] * .35 - 34, b[1] * .35 + 22, 262 - 10 * ss(t, 0, 11)], fov: 27, ap: 1.7, focus: [b[0], b[1], 131] }; },
        text: (f, t, r) => { const n = r.phase < 12 || r.phase > 348 ? 'NEW MOON' : r.phase < 78 ? 'WAXING CRESCENT' : r.phase < 102 ? 'FIRST QUARTER' : r.phase < 168 ? 'WAXING GIBBOUS' : r.phase < 192 ? 'FULL MOON' : r.phase < 258 ? 'WANING GIBBOUS' : r.phase < 282 ? 'LAST QUARTER' : 'WANING CRESCENT'; const e = env(t, .8, 10.4) * f.a; f.bed(e); write(f.c, n, 96, 944, 38, { color: GOLD, alpha: e, w: 3.2, track: 2.4 }); write(f.c, 'A CROWN GEAR ROLLS THE BALL ONCE FROM NEW MOON TO NEW MOON', 96, 984, 18.5, { alpha: e, color: PALE, w: 1.75 }); } }),
      tight(0.78, { name: 'open', d: 19, xf: 1, year: t => 1.05 + .016 * t, radius: 560, target: [0, 0, 60], fall: .35, pool: 900, light: t => ({ yaw: 70 * ss(t, 2, 15), env: 1.35 }), explode: t => 2.35 * ss(t, 2.2, 10) * (1 - ss(t, 16.4, 19) * .0),
        show: t => ({ case: 1 - ss(t, .4, 2.6) }), cam: t => cam(t, [{ t: 0, az: 22, el: 6, r: 900, at: [0, 0, 40], fov: 32, ap: 1.4 }, { t: 9, az: 66, el: 14, r: 1130, at: [0, -26, 90], fov: 34, ap: 1 }, { t: 19, az: 112, el: 10, r: 980, at: [0, -20, 60], fov: 34, ap: 1 }]),
        text: (f, t) => { f.caption('SIXTY-NINE GEARS', ['THIRTY SURVIVE IN THE FRAGMENTS', 'THE REST ARE RECONSTRUCTED FROM ITS INSCRIPTIONS AND CYCLES'], t, 2.4, 17.8); f.label(f.m.world('part', 'Circular Plate').add(new THREE.Vector3(0, 100, 0)), -70, -120, 'PLANETS', null, t, 8.6, 14.5); f.label(f.gear('b1', 90, .96), -40, -150, 'THE YEAR', null, t, 9.4, 14.8); f.label(f.m.world('part', 'Metonic plate').add(new THREE.Vector3(0, 100, 0)), 60, -90, 'CALENDAR AND ECLIPSES', null, t, 10.2, 15.4); f.label(f.ball(), -60, 170, 'MOON', null, t, 7.8, 13.6); } }),
      { name: 'marsgear', d: 11.5, xf: .8, back: true, exposure: 1.0, light: t => ({ yaw: 180 + lerp(30, -12, t / 11.5), key: 1.15, env: .85 }), follow: 'b1', year: t => 1.27 + .034 * t, radius: 95, target: [-8, -64, 56], fall: .25, pool: 150,
        show: () => MARS, glow: t => ({ mar71: .10 * env(t, 1.5, 6), mar80a: .10 * env(t, 4.5, 10) }),
        cam: t => cam(t, [{ t: 0, az: 152, el: 18, r: 215, at: [-10, -48, 56], fov: 30, ap: 1.5 }, { t: 11.5, az: 196, el: 8, r: 185, at: [-9, -52, 56], fov: 30, ap: 1.4 }]),
        text: (f, t) => { f.label(f.pin('mars'), 210, -150, 'PIN AND SLOT', 'THE PIN RIDES OFF CENTRE AND CHANGES THE SPEED', t, 2, 10.6); f.caption('MARS', ['56 : 64   38 : 40 : 71   80 : 80', '133 CYCLES OF MARS IN 284 YEARS'], t, .8, 10.8); } },
      { name: 'retro', d: 13, xf: 1, year: t => lerp(1.30, 1.655, clamp((t + .3) / 13.3)), radius: 125, target: [20, 40, 95], fall: .3, pool: 190, date: () => 1, show: t => ({ '#b3': 1 - .82 * ss(t, .8, 2) }),
        cam: t => cam(t, [{ t: 0, az: 4, el: 6, r: 300, at: [22, 34, 100], fov: 28, ap: 1.4 }, { t: 13, az: 10, el: 10, r: 262, at: [26, 38, 100], fov: 28, ap: 1.4 }]),
        text: (f, t, r) => { const pt = y => { const L = M.read(y).mars, a = (90 - L) * R, u = clamp((y - RETRO0) / .2, 0, 1), q = 63.6 + 4.6 * u; return f.px([q * Math.cos(a), q * Math.sin(a), 106]); }; const c = f.c, e = env(t, .8, 12.4) * f.a; c.save(); c.lineCap = c.lineJoin = 'round'; for (const [col, w, al] of [['#050302', 10, .4], ['#ffb48c', 5, 1]]) { c.beginPath(); for (let y = 1.30; y <= r.years + 1e-9; y += .002) { const p = pt(y); y === 1.30 ? c.moveTo(...p) : c.lineTo(...p); } c.lineTo(...pt(r.years)); c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = e * al; c.stroke(); } c.restore();
          const y = r.years, back = y > RETRO0 && y < ECL; f.label(f.stone('mars'), 260, -40, back ? 'BACKWARD' : 'FORWARD', null, t, 1.2, 12.2); f.caption('MARS TURNS BACK', ['THE POINTER REVERSES ON 12 SEPTEMBER, 204 BC', 'THE REAL PLANET TURNED BACK ON 2 OCTOBER'], t, .8, 12.4); } },
      tight(0.8, { name: 'moontrain', d: 18, xf: 1, back: true, exposure: 1.08, light: t => ({ yaw: 180 + lerp(38, 8, t / 18), key: 1.15, env: .8 }), year: t => 1.6 + .011 * t, radius: 170, target: [15, 0, -20], fall: .3, pool: 330,
        show: () => TRAIN,
        glow: t => { const g = (a, b) => .16 * env(t, a, b); return { b2: g(1.4, 5), c1: g(1.4, 5), c2: g(5, 8.6), d1: g(5, 8.6), d2: g(8.6, 12.4), e2: g(8.6, 12.4) }; },
        cam: t => cam(t, [{ t: 0, az: 152, el: 24, r: 390, at: [40, 2, -12], fov: 30, ap: 1.5 }, { t: 18, az: 197, el: 14, r: 420, at: [34, -2, -20], fov: 30, ap: 1.4 }]),
        text: (f, t) => { const a = env(t, 1, 17.2) * f.a, x = 96; f.bed(a); f.label(f.gear('b2', 215, .8), 300, 40, '64 DRIVES 38', null, t, 1.6, 6.2); f.label(f.gear('c2', -70, .6), -200, 170, '48 DRIVES 24', null, t, 5.2, 9.6); f.label(f.gear('d2', 60, .85), -170, -50, '127 DRIVES 32', null, t, 8.8, 13.8);
          const P = [['64', '38', 1.6], ['48', '24', 5.2], ['127', '32', 8.8], ['254', '19', 12]]; let X = x; P.forEach(([n, d, s], i) => { const e = a * ss(t, s, s + .8), last = i === 3, col = last ? GOLD : PALE, w = Math.max(measure(n, 34), measure(d, 34)); if (i) { write(f.c, last ? '=' : '×', X, 902, 28, { alpha: e, color: DIM, w: 2.4 }); X += 46; } write(f.c, n, X + w / 2, 876, 34, { alpha: e, color: col, align: 'c', w: 3 }); f.c.save(); f.c.globalAlpha = e; f.c.strokeStyle = col; f.c.lineWidth = 2; f.c.beginPath(); f.c.moveTo(X - 4, 893); f.c.lineTo(X + w + 4, 893); f.c.stroke(); f.c.restore(); write(f.c, d, X + w / 2, 944, 34, { alpha: e, color: col, align: 'c', w: 3 }); X += w + 26; });
          write(f.c, 'THE MOON CIRCLES THE ZODIAC 254 TIMES IN 19 YEARS', x, 1000, 18.5, { alpha: a * ss(t, 12.6, 13.6), color: PALE, w: 1.75 }); } }),
      { name: 'moonpin', d: 13, xf: 1, back: true, exposure: 1.0, light: t => ({ yaw: 180 + lerp(-34, 14, t / 13), key: 1.2, env: .8 }), follow: 'e34', year: t => 1.8 + .009 * t, radius: 80, target: [0, 40, -42], fall: .2, pool: 120, show: () => ({ ...BACKOPEN, ...NOFRONT, cosmos1: 0, cosmos2: 0, cp: 0, strap: 0 }),
        cam: t => cam(t, [{ t: 0, az: 158, el: 22, r: 210, at: [0, 46, -42], fov: 28, ap: 1.6 }, { t: 13, az: 190, el: 10, r: 150, at: [0, 54, -44], fov: 28, ap: 1.5 }]),
        text: (f, t) => { f.label(f.pin('moon'), 220, -150, 'PIN AND SLOT', ['50 TEETH DRIVE 50 TEETH', 'ONE AXLE SITS 1.1 MM OFF CENTRE'], t, 2, 12); f.caption('THE MOON RUNS FAST, THEN SLOW', 'TWO GEARS AND A PIN REPRODUCE IT', t, .8, 12.2); } },
      tight(0.78, { name: 'calendar', d: 12, xf: 1, back: true, year: t => .86 + .022 * t, radius: 170, target: [0, 115, -60], fall: .2, pool: 260, date: () => 1, light: t => ({ yaw: 180 + lerp(24, -10, t / 12) }),
        cam: t => cam(t, [{ t: 0, az: 150, el: 10, r: 380, at: [4, 108, -60], fov: 32, ap: 1.5 }, { t: 12, az: 194, el: 6, r: 330, at: [-6, 106, -60], fov: 32, ap: 1.5 }]),
        text: (f, t) => { f.label([-58.4, 121, SPEC.layers.back], -200, -150, 'GAMES DIAL', ['OLYMPIA, DELPHI, NEMEA AND ISTHMIA', 'ON A FOUR-YEAR CYCLE'], t, 4.6, 10.8); f.caption('THE CALENDAR', '235 MONTHS FIT 19 YEARS, AND THE SPIRAL NAMES EVERY ONE', t, 1, 11); } }),
      tight(0.95, { name: 'eclipse', d: 19, xf: 1.2, back: true, exposure: 1.15, show: t => ({ '#g': 1 - .8 * ss(t, 11, 12.4) }), year: t => 1.2 + (ECL - 1.2) * ss(t, 0, 10.5), radius: 210, target: [0, -90, -60], fall: .16, pool: 260, date: () => 1, light: t => ({ yaw: 186 - 14 * ss(t, 0, 19) }),
        cam(t, r) { const u = ss(t, 5.5, 13), a = 90 + 360 * (ECLT = M.read(ECL).saros), q = [82 * Math.cos(a * R), -115 + 82 * Math.sin(a * R), -62]; const A = cam(t, [{ t: 0, az: 164, el: 7, r: 560, at: [0, -60, -60], fov: 32, ap: 1.5 }, { t: 19, az: 172, el: 7, r: 500, at: [0, -60, -60], fov: 32, ap: 1.5 }]), B = cam(t, [{ t: 0, az: 170, el: 12, r: 150, at: [q[0] - 6, q[1] - 6, q[2]], fov: 32, ap: 1.5 }, { t: 19, az: 176, el: 8, r: 118, at: [q[0] - 6, q[1] - 6, q[2]], fov: 32, ap: 1.5 }]); const mix = (x, y) => x.map((v, i) => lerp(v, y[i], u)); return { at: mix(A.at, B.at), pos: mix(A.pos, B.pos), focus: mix(A.focus, B.focus), fov: 32, ap: lerp(1.5, 1.1, u) }; },
        text: (f, t) => { f.caption('THE ECLIPSE DIAL', '223 MONTHS IN FOUR TURNS OF A SPIRAL', t, 1, 9.2); f.label(f.cell(20), -110, -190, 'Σ IS FOR SELENE, THE MOON', 'ϛ IS THE SIXTH HOUR OF THE NIGHT', t, 11.4, 18.2, { k: 1.3 }); f.caption('EVERY ECLIPSE HAS AN HOUR', ['THIS ONE WAS TOTAL, CLOSE TO MIDNIGHT IN GREECE', '21 OF THE ENGRAVED HOURS CAN STILL BE READ'], t, 11, 18.2, { k: 1.3 }); } }),
      tight(0.95, { name: 'spin', d: 26, xf: 1, exposure: 1.05, year: () => ECL, globe: t => lerp(SPIN.wrong, SPIN.right, ss(t, 9.4, 15.6)), radius: 125, target: [0, 0, 0], fall: .1, pool: 400, light: t => ({ yaw: lerp(-22, 2, t / 26), key: 1.35, rim: 1, env: .42 }),
        cam: t => cam(t, [{ t: 0, az: 9, el: 30, r: 420, at: [-14, 26, 0], fov: 30, ap: 1.6, focus: [0, 60, 80] }, { t: 26, az: -7, el: 27, r: 345, at: [-10, 30, 0], fov: 30, ap: 1.4, focus: [0, 60, 80] }]),
        text: (f, t) => { const g = f.globe, u = (g.lon - SPIN.wrong) / (SPIN.right - SPIN.wrong), tip = g.pin.localToWorld(new THREE.Vector3(0, 6.6, 0));
          f.track(SPIN.wrong, g.lon, g.lat, env(t, 9.4, 25));
          f.label(tip, 230, -110, 'OPEN OCEAN', '31 DEGREES WEST', t, 2.2, 9.4, { k: 1.4 }); f.label(tip, 230, -110, 'GREECE', '22 DEGREES EAST', t, 15.8, 25, { k: 1.4 });
          if (t > 9.4) { const e = env(t, 9.6, 25) * f.a; write(f.c, (SPIN.hours * u).toFixed(1), f.W - 270, 250, 96, { align: 'r', alpha: e, color: PALE, w: 5 }); write(f.c, 'HOURS', f.W - 250, 206, 27, { alpha: e, color: GOLD, w: 2 }); write(f.c, 'BEHIND', f.W - 250, 250, 27, { alpha: e, color: GOLD, w: 2 }); }
          f.caption('THOSE HOURS FIT A CLOCK HERE', ['IF EARTH HAD ALWAYS SPUN AT TODAY\'S SPEED', 'THE MACHINE WOULD BELONG IN THE MIDDLE OF THE ATLANTIC'], t, .8, 9, { k: 1.3 });
          f.caption('BUT EARTH IS SLOWING DOWN', 'SINCE 205 BC ITS SPIN HAS FALLEN 3.5 HOURS BEHIND', t, 9.4, 16.8, { k: 1.3 });
          f.caption('A 2,000-YEAR-OLD MACHINE RECORDED IT', ['THE BRONZE SAYS 3.6 HOURS, GIVE OR TAKE 0.6. MODERN MEASUREMENTS SAY 3.5', 'OUR CALCULATION FROM 21 ENGRAVED HOURS, NOT YET PEER REVIEWED'], t, 17.2, 25.2, { k: 1.3 }); } }),
      tight(0.92, { name: 'end', d: 17, table: true, year: t => 2 + .02 * t + .003 * t ** 1.8, radius: 340, target: [0, 0, 20], fall: .05, pool: 560, light: t => ({ yaw: lerp(-20, 12, ss(t, 0, 17)) }), fade: t => 1 - ss(t, 14.6, 16.8), date: t => 1 - ss(t, 9.5, 10.5),
        cam: t => cam(t, [{ t: 0, az: 27, el: 5, r: 620, at: [-20, 0, 60], fov: 30, ap: 1.8 }, { t: 17, az: -14, el: 6, r: 1100, at: [-205, -6, 40], fov: 30, ap: 1.4 }]),
        text: (f, t) => { f.caption('LOST AT SEA AROUND 60 BC', 'RAISED BY SPONGE DIVERS IN 1901', t, 1.4, 8.6); const a = env(t, 9.6, 16.4, 1, 1.2) * f.a; write(f.c, 'ANTIKYTHERA', 150, 540, 62, { alpha: a, reveal: ss(t, 9.6, 11.6), color: PALE, w: 4.2, track: 4.2 }); write(f.c, 'EVERY MOTION SOLVED FROM TOOTH COUNTS', 152, 600, 20, { alpha: a * ss(t, 11, 12), color: GOLD, w: 1.8, track: 2.8 }); } }),
    ];
  }
  ball() { const v = new THREE.Vector3(D.ballX, 0, D.ballR); return this.m.phaseHolder.localToWorld(v); }
  pin(k) { const p = this.m.pins[k], b = p.geometry.boundingBox, back = this.s.cam.position.z < 0; return p.localToWorld(new THREE.Vector3((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, back ? b.min.z : b.max.z)); }
  cell(n) { const q = D.saros, t = (n - .5) / 223 * 4, h = Math.floor(t * 2 + 1e-9), a = PI / 2 + 2 * PI * t, r = q.r0 + q.pitch / 2 * h + q.pitch / 2; return new THREE.Vector3(q.c[0] + r * Math.cos(a), q.c[1] + r * Math.sin(a), SPEC.layers.back); }
}
