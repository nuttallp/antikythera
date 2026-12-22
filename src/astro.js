// Epoch, calibration of the hand-set pointers, calendars and the Saros eclipse model.
// Mean elements (Meeus, Astronomical Algorithms) are used ONCE, at the epoch, the way the maker would have
// set the pointers from a table. After that only the gears move anything.
import { Mechanism } from './kinematics.js';
const D2R = Math.PI / 180, TAU = Math.PI * 2;
export const wrap360 = x => ((x % 360) + 360) % 360;
export const wrap180 = x => wrap360(x + 180) - 180;
export const TROPICAL_YEAR = 365.24219;
export const DELTA_T = 12780 / 86400;                         // days, 205 BC (3h33m, NASA/GSFC)

export function meanElements(jdUT) {
  const T = (jdUT + DELTA_T - 2451545) / 36525, p = (...c) => wrap360(c.reduceRight((a, b) => a * T + b, 0));
  return { sun: p(280.46646, 36000.76983, 0.0003032), moon: p(218.3164477, 481267.88123421, -0.0015786, 1 / 538841),
    perigee: p(83.3532465, 4069.0137287, -0.0103200, -1 / 80053), node: p(125.0445479, -1934.1362891, 0.0020754, 1 / 467441),
    mercury: p(252.250906, 149474.0722491, 0.00030397), venus: p(181.979801, 58519.2130302, 0.00031014),
    mars: p(355.433275, 19141.6964746, 0.00031097), jupiter: p(34.351484, 3036.3027889, 0.00022374), saturn: p(50.077471, 1223.5110141, 0.00051952) };
}
// Epoch: mean New Moon preceding the Full Moon of 12 May 205 BC (Freeth 2014; Carman & Evans 2014)
const NM0_GUESS = 1646997.5 - 0;                                // refined below
function meanNewMoon(jd) { for (let i = 0; i < 6; i++) { const e = meanElements(jd); jd -= wrap180(e.moon - e.sun) / 12.19074912; } return jd; }
export const EPOCH_JD = meanNewMoon(jdFromJulian(-204, 4, 28));
export function jdFromJulian(y, m, d) { if (m <= 2) { y--; m += 12; } return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d - 1524.5; }
export function julianFromJd(jd) {
  const Zr = Math.floor(jd + 0.5), f = jd + 0.5 - Zr, B = Zr + 1524, C = Math.floor((B - 122.1) / 365.25), D = Math.floor(365.25 * C), E = Math.floor((B - D) / 30.6001);
  const day = B - D - Math.floor(30.6001 * E), m = E < 14 ? E - 1 : E - 13, y = m > 2 ? C - 4716 : C - 4715; return { y, m, d: day, h: f * 24 };
}
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const eraYear = y => y <= 0 ? `${1 - y} BC` : `AD ${y}`;
export const fmtJD = jd => { const c = julianFromJd(jd); return `${c.d} ${MONTHS[c.m - 1]} ${eraYear(c.y)}`; };

export const EGYPTIAN = ['ΘΩΘ', 'ΦΑΩΦΙ', 'ΑΘΥΡ', 'ΧΟΙΑΚ', 'ΤΥΒΙ', 'ΜΕΧΕΙΡ', 'ΦΑΜΕΝΩΘ', 'ΦΑΡΜΟΥΘΙ', 'ΠΑΧΩΝ', 'ΠΑΥΝΙ', 'ΕΠΕΙΦ', 'ΜΕΣΟΡΗ'];
export const EGYPTIAN_LAT = ['Thoth', 'Phaophi', 'Hathyr', 'Choiak', 'Tybi', 'Mecheir', 'Phamenoth', 'Pharmouthi', 'Pachon', 'Payni', 'Epeiph', 'Mesore', 'Epagomenai'];
export const ZODIAC = ['ΚΡΙΟΣ', 'ΤΑΥΡΟΣ', 'ΔΙΔΥΜΟΙ', 'ΚΑΡΚΙΝΟΣ', 'ΛΕΩΝ', 'ΠΑΡΘΕΝΟΣ', 'ΧΗΛΑΙ', 'ΣΚΟΡΠΙΟΣ', 'ΤΟΞΟΤΗΣ', 'ΑΙΓΟΚΕΡΩΣ', 'ΥΔΡΟΧΟΟΣ', 'ΙΧΘΥΕΣ'];
export const ZODIAC_LAT = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const CORINTHIAN = ['ΦΟΙΝΙΚΑΙΟΣ', 'ΚΡΑΝΕΙΟΣ', 'ΛΑΝΟΤΡΟΠΙΟΣ', 'ΜΑΧΑΝΕΥΣ', 'ΔΩΔΕΚΑΤΕΥΣ', 'ΕΥΚΛΕΙΟΣ', 'ΑΡΤΕΜΙΣΙΟΣ', 'ΨΥΔΡΕΥΣ', 'ΓΑΜΕΙΛΙΟΣ', 'ΑΓΡΙΑΝΙΟΣ', 'ΠΑΝΑΜΟΣ', 'ΑΠΕΛΛΑΙΟΣ'];
export const CORINTHIAN_LAT = ['Phoinikaios', 'Kraneios', 'Lanotropios', 'Machaneus', 'Dodekateus', 'Eukleios', 'Artemisios', 'Psydreus', 'Gameilios', 'Agrianios', 'Panamos', 'Apellaios'];
export const GAMES = [['ΛΑ', 'ΙΣΘΜΙΑ', 'ΟΛΥΜΠΙΑ'], ['ΛΒ', 'ΝΕΜΕΑ', 'ΝΑΑ'], ['ΛΓ', 'ΙΣΘΜΙΑ', 'ΠΥΘΙΑ'], ['ΛΔ', 'ΝΕΜΕΑ', 'ΑΛΙΕΙΑ']];
export const GAMES_LAT = ['Isthmian and Olympic Games', 'Nemean Games and Naa', 'Isthmian and Pythian Games', 'Nemean Games and Halieia'];
// Egyptian civil date: 1 Thoth of year 1 of Nabonassar = JD 1448637.5 (26 Feb 747 BC)
export function egyptian(jd) { const d = Math.floor(jd - 1448637.5), i = ((d % 365) + 365) % 365; return { index: i, month: Math.floor(i / 30), day: i % 30 + 1, year: Math.floor(d / 365) + 1 }; }

// -------------------------------------------------- Saros dial: Freeth's Eclipse Year Model (PLoS ONE 2014)
// 1 month = 38 EYu, eclipse year = 446 EYu, node points at 66 and 289 EYu.
export function eclipseGlyphs() {
  const out = []; let prevLunar = -9;
  const nodeDist = x => { let best = null; for (const [k, np] of [66, 289].entries()) { const d = ((x - np + 223 + 446) % 446) - 223; if (best === null || Math.abs(d) < Math.abs(best.d)) best = { d, k }; } return best; };
  for (let n = 1; n <= 223; n++) {
    const F = nodeDist((38 * (n - 1) + 17) % 446), N = nodeDist((38 * (n - 1) + 36) % 446);
    let lunar = Math.abs(F.d) <= 20; if (lunar && prevLunar === n - 1) lunar = false; if (lunar) prevLunar = n;
    const north = N.k === 0 ? N.d < 0 : N.d > 0;               // k=0: descending node point
    const solar = Math.abs(N.d) <= (north ? 20 : 7);
    if (lunar || solar) out.push({ n, lunar, solar, lunarNode: F.d, solarNode: N.d });
  }
  return out;
}
// Hours that survive on the bronze (Freeth 2014, Table S3B): 24h scale from 06:00 local
export const GLYPH_HOURS = { lunar: { 20: 18, 26: 7, 79: 10, 114: 12, 125: 2, 131: 14, 137: 5, 172: 18, 178: 21, 184: 4, 190: 9 },
  solar: { 25: 6, 72: 14, 78: 1, 119: 22, 125: 3, 131: 21, 137: 12, 172: 12, 178: 9, 184: 1 } };
export const OBSERVED_GLYPHS = [13, 20, 25, 26, 67, 72, 78, 79, 114, 119, 120, 125, 131, 137, 172, 178, 184, 190];

// Metonic dial: 235 named months; 7 of the 19 years carry a 13th month.
export function metonicMonths() {
  const out = []; let acc = 0;
  for (let y = 0; y < 19; y++) { const target = Math.floor((y + 1) * 235 / 19 + 1e-9), len = target - acc; for (let m = 0; m < len; m++) out.push({ year: y + 1, month: Math.min(m, 11), embolimos: m === 12, first: m === 0 }); acc = target; }
  return out;
}
export const FIRST_CRESCENT = 2 / 38;           // months after mean New Moon (EYM: 2 EYu)
export const METONIC_LEAD = 4;                  // Metonic month 1 = 4 months after Saros month 1 (Phoinikaios, late Aug 205 BC)

// -------------------------------------------------- calibrated machine
export function createMachine() {
  const M = new Mechanism(), el = meanElements(EPOCH_JD), st0 = M.solve(0), ax = id => M.bodies.get(id).axis;
  const dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const p of M.spec.pinslots) {
    if (p.id === 'moon') { M.phase.moon = dir(ax('k1'), ax('k2')) - (st0.k1 - st0.e34) + (el.moon - el.perigee) * -D2R; continue; }
    M.phase[p.id] = (el[p.id] - el.sun) * D2R + dir(ax(p.follower), ax(p.driver)) - st0[p.driver];
  }
  for (const f of M.spec.followers) {
    const L = f.id === 'sun' ? 65.5 : el[f.id], a = ax(f.driver);        // solar apogee 65;30 (Hipparchus)
    M.phase[f.id] = -(L - el.sun) * D2R + Math.atan2(a[1], a[0]) - st0[f.driver];
  }
  const st = M.solve(0), geo = (p, L) => el.sun + Math.atan2(p * Math.sin((L - el.sun) * D2R), 1 + p * Math.cos((L - el.sun) * D2R)) / D2R;
  const spec = M.spec, ps = Object.fromEntries(spec.pinslots.map(p => [p.id, p])), fo = Object.fromEntries(spec.followers.map(p => [p.id, p]));
  const off = id => { const a = ax(ps[id].driver), b = ax(ps[id].follower); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const want = { meansun: el.sun, sun: geo(fo.sun.d / fo.sun.i, 65.5), nodes: el.node, moon: el.moon };
  for (const k of ['mercury', 'venus']) want[k] = geo(fo[k].d / fo[k].i, el[k]);
  for (const k of ['mars', 'jupiter', 'saturn']) want[k] = geo(ps[k].d / off(k), el[k]);
  const src = { meansun: 'b1', date: 'b1', sun: 'sun', nodes: 'nod4', moon: 'b3', mercury: 'mercury', venus: 'venus', mars: 'mar7', jupiter: 'jup7', saturn: 'sat7' };
  // Moon: k2 leads or lags the driving pin by the equation of centre. Set the pointer so that its MEAN
  // motion agrees with the mean Moon at the epoch.
  want.moon -= ((st.k2 - st.k1 - M.phase.moon) / D2R) % 360;
  M.src = src; want.date = want.meansun;
  for (const k in want) M.offset[k] = -want[k] * D2R - st[src[k]];
  M.elements = el;
  M.lon = (s, k) => wrap360(-(s[src[k]] + M.offset[k]) / D2R);              // ecliptic longitude shown on the Zodiac dial
  // back dials: turns made since the pointer stood at the start of its spiral
  M.read = years => {
    const s = M.solve(-TAU * years), months = years * 235 / 19, r = { st: s, years, jd: EPOCH_JD + years * TROPICAL_YEAR };
    for (const k in want) r[k] = M.lon(s, k);
    r.phase = wrap360(r.moon - r.meansun); r.months = months;
    r.saros = s.g / TAU - FIRST_CRESCENT * 4 / 223; r.exeligmos = s.i / TAU - FIRST_CRESCENT / 669;       // turns (CW from the back)
    r.metonic = s.n / TAU - (METONIC_LEAD + FIRST_CRESCENT) / 47; r.callippic = s.q / TAU - (METONIC_LEAD + FIRST_CRESCENT) / 940;
    r.games = -s.o / TAU - (METONIC_LEAD + FIRST_CRESCENT) / (4 * 235 / 19);
    const w = (x, n) => ((x % n) + n) % n;
    r.sarosCell = Math.floor(w(r.saros, 4) / 4 * 223) + 1; r.sarosFrac = w(r.saros, 4) / 4 * 223 % 1; r.metonicCell = Math.floor(w(r.metonic, 5) / 5 * 235) + 1;
    r.exeligmosSector = Math.floor(w(r.exeligmos, 1) * 3); r.gamesYear = Math.floor(w(r.games, 1) * 4) + 1; r.callippicSector = Math.floor(w(r.callippic, 1) * 4) + 1;
    return r;
  };
  return M;
}
