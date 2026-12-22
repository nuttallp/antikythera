// The 5:4 cut for phones: one claim, one puzzle, one answer in 25 seconds, in type that reads with the sound off.
// Same machine, same solver and same numbers as the film. The shot list, the light and the scenery are its own.
import * as THREE from 'three';
import { write, measure } from './lettering.js';
import { Film, cam, env, ss, lerp, clamp, R, SPIN, ECL, NOFRONT, TRAIN } from './film.js';
import { Globe } from './globe.js';
import { Scenery, Air } from './scenery.js';
const WHITE = '#fffaf0', HOT = '#ffc04d', WARM = [1, .74, .44], COLD = [.42, .64, 1];
export const HIT = 6.35;                                                       // seconds into the globe shot when Greece arrives
export const GO = 3.0;                                                                // and when the Earth starts to turn
const spin = t => { const x = clamp((t - GO) / (HIT - GO)); return x < 1 ? x * x * (3 - 2 * x) * .35 + .65 * ss(x) : 1; };
const pop = (t, a) => { const x = clamp((t - a) / .16); return x >= 1 ? 1 : 1 + .34 * (1 - x) ** 2 - .05 * Math.sin(x * Math.PI); };
export class Social extends Film {
  constructor(studio, model, w, h) { if (studio.scene) model.globe ??= new Globe({ world: true }); super(studio, model, w, h); if (studio.scene) { this.sc = new Scenery(studio); this.air = new Air(this.globe); this.fh = h; } }
  setup(s, t) {
    const S = this.s, r = super.setup(s, t), f = s.fx ? s.fx(t) : {}; const p = 1 - .075 * Math.exp(-t * 7), k = s.shake ? s.shake(t) : 0; S.cam.fov *= p;     // every cut lands slightly tight and eases out
    if (k) { S.cam.position.x += k * Math.sin(t * 61); S.cam.position.y += k * Math.cos(t * 73); } S.cam.updateProjectionMatrix(); S.cam.updateMatrixWorld(true);
    S.key.color.setRGB(...(f.key || WARM)); S.rim.color.setRGB(...(f.rim || COLD)); S.grade.sat = f.sat ?? 1.22; S.grade.bloom = f.bloom ?? .16; S.grade.vignette = f.vig ?? .42; this.sc.pose({ t: t + s.t0, ...f }, this.fh); if (s.globe) this.air.pose(S.keyDir, f.air ?? 1, f.ring ?? 0); return r;
  }
  // centred lines that punch in word by word; a line is [text, height, colour, start]
  say(lines, y, t, b, { gap = 24, dark = .8, low = false, out = .14, step = .075 } = {}) {
    const o = 1 - ss(t, b - out, b); if (o <= 0) return; const c = this.c, H = lines.reduce((p, l) => p + l[1] + gap, 0), a0 = Math.min(...lines.map(l => l[3])), e = (a0 < 0 ? 1 : ss(t, a0, a0 + .15)) * o * this.a; if (e <= 0) return;
    if (dark) { const T = low ? y - 170 : 0, B = low ? 1080 : y + H + 130, g = low ? c.createLinearGradient(0, 1080, 0, T) : c.createLinearGradient(0, 0, 0, B); for (const [p, a] of [[0, dark], [.5, dark * .7], [.8, dark * .22], [1, 0]]) g.addColorStop(p, `rgba(2,4,9,${a * e})`); c.save(); c.fillStyle = g; c.fillRect(0, T, this.W, B - T); c.restore(); }
    let Y = y, n = 0; for (const [s, h0, col, a] of lines) { const W = s.split(' '), wide = h => W.reduce((p, w) => p + measure(w, h, 1.6), 0) + (W.length - 1) * h * .66, h = h0 * Math.min(1, (this.W - 100) / wide(h0)), gapw = h * .66; Y += h; let X = (this.W - wide(h)) / 2; n = 0;
      for (const w of W) { const at = a < 0 ? -1 : a + step * n++, ww = measure(w, h, 1.6), z = a < 0 ? 1 : pop(t, at), al = a < 0 ? 1 : clamp((t - at) / .07); if (al > 0) { c.save(); c.translate(X + ww / 2, Y - h / 2); c.scale(z, z); write(c, w, 0, h / 2, h, { align: 'c', color: '#02040a', track: 1.55, w: h * .30, alpha: .55 * al * o * this.a, halo: 0 }); write(c, w, 0, h / 2, h, { align: 'c', color: col, track: 1.55, w: h * .155, alpha: al * o * this.a, halo: 0 }); c.restore(); } X += ww + gapw; } Y += gap; }
  }
  // a map marker: a red dot that pulses
  mark([x, y], t) { const c = this.c, z = pop(t, 0), p = (t * 1.3) % 1; c.save(); c.globalAlpha = this.a * (1 - p) * .9; c.strokeStyle = '#ff5a36'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 14 + 46 * p, 0, 7); c.stroke(); c.globalAlpha = this.a; c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, 17 * z, 0, 7); c.fill(); c.fillStyle = '#ff3b1f'; c.beginPath(); c.arc(x, y, 11.5 * z, 0, 7); c.fill(); c.restore(); }
  script() {
    const M = this.m.M, OPEN = { ...TRAIN, frame: 0, input: 0 }, q = (() => { const a = 90 + 360 * M.read(ECL).saros; return [82 * Math.cos(a * R), -115 + 82 * Math.sin(a * R), -62]; })();
    return [
      // an eclipse burning behind the gears
      { name: 'hook', d: 2.1, back: true, exposure: 1.2, year: t => 1.6 + .045 * t, radius: 120, target: [16, -10, -26], fall: .5, pool: 200, show: () => OPEN, light: t => ({ yaw: lerp(150, 172, t / 2.1), key: 1.7, rim: 2.6, env: .16 }),
        cam: t => cam(t, [{ t: 0, az: 196, el: 6, r: 400, at: [14, 34, -26], fov: 34, ap: 1 }, { t: 2.1, az: 185, el: 2, r: 318, at: [14, 28, -26], fov: 34, ap: 1 }]), fx: t => ({ sun: { x: -.02 * t, y: -.27, r: .56, d: 2500, a: .8 }, rays: .5, sky: 1.2, stars: 1, dust: 1, dustR: 150 }),
        text: (f, t) => f.say([['EARTH HAS LOST', 116, WHITE, -1], ['3.5 HOURS', 178, HOT, -1]], 56, t, 9, { gap: 36 }) },
      // the machine under the night sky
      { name: 'what', d: 2.4, exposure: 1.2, year: t => .1 + .16 * t, radius: 330, target: [0, 0, 20], fall: .25, pool: 700, light: t => ({ yaw: lerp(34, 8, t / 2.4), key: 1.5, rim: 2.4, env: .5 }),
        cam: t => cam(t, [{ t: 0, az: 44, el: 1, r: 900, at: [0, 62, 40], fov: 34, ap: 1 }, { t: 2.4, az: 24, el: 4, r: 720, at: [0, 58, 50], fov: 34, ap: 1 }]), fx: t => ({ stars: 1, sky: 1.5, turn: 5.3 + .05 * t, dust: .8, dustR: 420 }),
        text: (f, t) => f.say([['A 2,000-YEAR-OLD COMPUTER', 80, WHITE, .02], ['HAS THE RECEIPTS', 116, HOT, .5]], 48, t, 2.4) },
      // totality over the eclipse dial
      { name: 'eclipse', d: 2.4, back: true, exposure: t => 1.15 + .9 * Math.exp(-(((t - .95) / .09) ** 2)), year: t => ECL - .5 + .42 * ss(t, 0, 2.4), radius: 260, target: [0, -60, -60], fall: .2, pool: 420, light: t => ({ yaw: 150, key: 1.35 - .6 * ss(t, .6, 1), rim: 2, env: .4 }),
        cam: t => cam(t, [{ t: 0, az: 206, el: -9, r: 780, at: [-122, -10, -40], fov: 40, ap: 1 }, { t: 2.4, az: 198, el: -7, r: 690, at: [-116, -14, -40], fov: 40, ap: 1 }]), fx: t => ({ stars: .2 + .8 * ss(t, .7, 1.2), sky: .4 + .9 * ss(t, .7, 1.2), turn: 2.4, sun: { x: .46, y: .30, r: .30, d: 3000, m: [lerp(1.3, 0, ss(t, -.7, .95)), lerp(.42, 0, ss(t, -.7, .95))], a: lerp(.13, .9, ss(t, .82, 1.02)) }, rays: lerp(.2, .5, ss(t, .82, 1.02)), dust: .8, dustR: 260 }),
        text: (f, t) => f.say([['THE GREEKS BUILT IT', 82, WHITE, .02], ['TO PREDICT ECLIPSES', 96, HOT, .4]], 836, t, 2.4, { low: true, dark: .9 }) },
      // the engraved hour
      { name: 'hours', d: 2.4, back: true, exposure: 1.55, year: () => ECL, show: () => ({ '#g': .12 }), radius: 60, target: q, fall: .1, pool: 62, light: t => ({ yaw: lerp(112, 138, t / 2.3), key: 2.1, rim: 1.6, env: .22 }),
        cam: t => cam(t, [{ t: 0, az: 160, el: 16, r: 150, at: [q[0] - 2, q[1] + 10, q[2]], fov: 32, ap: 1.2 }, { t: 2.3, az: 172, el: 9, r: 88, at: [q[0] - 1, q[1] + 6, q[2]], fov: 32, ap: 1 }]), fx: () => ({ dust: 1, dustR: 60, stars: 0, shaft: { k: .22, x: -.1, y: 1.1 } }),
        text: (f, t) => { f.say([['AND CARVED THE HOURS', 88, WHITE, .02], ['INTO BRONZE', 116, HOT, .42]], 54, t, 2.4, { dark: .92 }); f.say([['ϛ = THE 6TH HOUR OF NIGHT', 62, WHITE, .95]], 934, t, 2.4, { low: true, dark: .9 }); } },
      // the Earth: puzzle, turn, answer
      { name: 'globe', d: 11.35, exposure: t => 1.12 + 2.4 * Math.exp(-Math.max(0, t - HIT) * 9) * (t > HIT), year: () => ECL, globe: t => lerp(SPIN.wrong, SPIN.right + 720, spin(t)), radius: 135, target: [0, 0, 0], fall: .5, pool: 400, light: t => ({ yaw: lerp(-40, -6, ss(t, GO, HIT)), key: 1.2, rim: 1.15, env: .12 }), shake: t => t > HIT ? 5.5 * Math.exp(-(t - HIT) * 6) : 0,
        cam: t => cam(t, [{ t: 0, az: 14, el: 26, r: 660, at: [0, 22, 0], fov: 30, ap: .5, focus: [0, 60, 80] }, { t: GO, az: 8, el: 25, r: 560, at: [0, 24, 0], fov: 30, ap: .5, focus: [0, 60, 80] }, { t: HIT, az: 0, el: 30, r: 470, at: [0, 26, 0], fov: 30, ap: .5, focus: [0, 60, 80] }, { t: 11.4, az: -7, el: 29, r: 425, at: [0, 20, 0], fov: 30, ap: .5, focus: [0, 60, 80] }]),
        fx: t => ({ stars: 1, sky: 1.5, turn: 5.6 + .02 * t + .5 * spin(t), dust: 0, ring: clamp((t - HIT) / 1.5), air: 1 }),
        text: (f, t) => { const u = spin(t), g = f.globe, tip = f.px(g.at(g.lon, g.lat, 101)); if (t > .75) f.mark(tip, t < GO ? t - .75 : t > HIT ? t - HIT : 1, t < 12);
          f.say([['BUT THEY PUT THE GREEKS', 88, WHITE, .02], ['IN THE MIDDLE OF THE OCEAN', 92, HOT, .6]], 44, t, GO);
          f.say([['UNLESS EARTH SPUN FASTER', 92, WHITE, GO + .02], ['BACK THEN', 92, HOT, GO + .45]], 44, t, HIT - .1);
          if (t > HIT) f.track(SPIN.wrong + 720, lerp(SPIN.wrong, SPIN.right, ss(t, HIT, HIT + .5)) + 720, g.lat, env(t, HIT, 12, .1));
          if (t > GO) { const e = clamp((t - GO) / .15), z = pop(t, HIT); f.say([['', 1, WHITE, GO]], 940, t, 12, { low: true, dark: .8 }); f.c.save(); f.c.translate(675, 960); f.c.scale(z, z); write(f.c, (SPIN.hours * u).toFixed(1), -84, 58, 150, { align: 'r', color: WHITE, w: 21, alpha: e, halo: 1.2 }); write(f.c, 'HOURS', -28, -16, 64, { color: HOT, w: 9.5, alpha: e, halo: 1.2 }); write(f.c, 'LOST', -28, 58, 64, { color: HOT, w: 9.5, alpha: e, halo: 1.2 }); f.c.restore(); }
          f.say([['IT LANDS ON', 92, WHITE, HIT], ['GREECE', 190, HOT, HIT]], 44, t, HIT + 1.9, { step: 0, gap: 38 });
          const n = HIT + 2; f.say([['THE MOON IS SLOWING US DOWN', 92, WHITE, n], ['DAYS ARE GETTING LONGER', 96, HOT, n + 1]], 44, t, 12); } },
      // and the thing itself, flying apart in front of the Sun
      { name: 'end', d: 4.4, exposure: 1.25, year: t => 1.05 + .07 * t, radius: 560, target: [0, 0, 60], fall: .5, pool: 1100, light: t => ({ yaw: lerp(20, 64, t / 4.4), key: 1.5, rim: 2.8, env: .5 }), explode: t => 2.2 * ss(t, -.35, 1.5), show: () => ({ case: 0 }),
        cam: t => cam(t, [{ t: 0, az: 34, el: 5, r: 860, at: [0, -6, 60], fov: 36, ap: 1 }, { t: 4.4, az: 68, el: 11, r: 1210, at: [0, -10, 90], fov: 36, ap: .8 }]), fx: t => ({ stars: 1, sky: 1.2, turn: 5.9 + .05 * t, dust: .7, dustR: 560, sun: { x: .10 - .05 * t, y: .02, r: .34, d: 3000, a: .62 }, rays: .4 }),
        text: (f, t) => { f.say([['BUILT BY HAND', 104, WHITE, .02], ['2,000 YEARS AGO', 104, HOT, .3]], 48, t, 9); f.say([['REBUILT IN CODE', 86, WHITE, 2], ['BY OPUS 5.6', 96, HOT, 2.4]], 846, t, 9, { low: true, dark: .9 }); } },
    ];
  }
}
