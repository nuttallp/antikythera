// Builds the whole machine as a Three.js scene graph and poses it from the solver state.
import * as THREE from 'three';
import SPEC from './mechanism.js';
import * as K from './geometry.js';
import { metal, engraved, strokeText } from './materials.js';
import { createMachine, eclipseGlyphs, GLYPH_HOURS, metonicMonths, ZODIAC, EGYPTIAN, CORINTHIAN, GAMES, egyptian, EPOCH_JD, TROPICAL_YEAR } from './astro.js';
const TAU = Math.PI * 2, D = SPEC.display, Z = SPEC.layers, BZ = Z.back, HALF = Math.PI / 2, rad = d => d * Math.PI / 180;
const { tube, extrude, circlePts, hullPts, rot, slotPts, rectPts, polar } = K;

export class Model {
  constructor({ px = 17, caseWood = true } = {}) {
    this.M = createMachine(); this.root = new THREE.Group(); this.groups = {}; this.gearMesh = {}; this.parts = []; this.px = px;
    const B = this.B = { bronze: () => metal({ color: 0xc89455, rough: .30 }), gold: () => metal({ color: 0xd9ad62, rough: .27, patina: .2 }), red: () => metal({ color: 0xb87a45, rough: .33, patina: .4 }), plate: () => metal({ color: 0xa87c49, rough: .42, patina: .4, straight: 1 }), iron: () => metal({ color: 0x8a6a48, rough: .36, patina: .3 }), pale: () => metal({ color: 0xcfab74, rough: .3, patina: .22 }) };
    this.shared = { iron: B.iron(), plate: B.plate(), pin: metal({ color: 0xe0c08a, rough: .22, patina: .05 }) };
    this.#frame(); this.#gears(); this.#front(); this.#display(); this.#back(); if (caseWood) this.#case();
    this.root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    this.explode = 0; this.pose(0);
  }
  group(id, x = 0, y = 0) { if (!this.groups[id]) { const g = this.groups[id] = new THREE.Group(); g.position.set(x, y, 0); this.root.add(g); } return this.groups[id]; }
  // section: which sub-assembly a mesh belongs to, used for reveals; ez: exploded offset factor along z
  add(gid, geo, mat, { sec = 'back', ez = null, name = '', gear = null } = {}) {
    const m = new THREE.Mesh(geo, mat); geo.computeBoundingBox(); const b = geo.boundingBox; m.userData = { sec, zc: ez ?? (b.min.z + b.max.z) / 2, name, gear, body: gid }; m.name = name; this.group(gid).add(m); this.parts.push(m); return m;
  }
  #frame() {
    const { M } = this, P = this.shared.plate, I = this.shared.iron, ax = id => M.bodies.get(id).axis, mp = SPEC.dims.mp, f = { sec: 'frame' };
    const hole = (x, y, r) => circlePts(r, 32, x, y);
    this.add('case', extrude(rectPts(...mp, 5), [circlePts(11.7, 64)], -5, 0, .3), P, { ...f, name: 'Main Plate' });
    for (const b of ['c', 'l', 'd', 'm']) { const g = tube(0, 4, -5.9, .5, 24); g.translate(...ax(b), 0); this.add('case', g, I, f); }
    // bridge + fixed spindle
    const BR = [[-26, -56], [22, -56], [6, 40]];
    this.add('case', extrude(hullPts([0, 0], 13, [0, -32], 10), [circlePts(3.95, 32), circlePts(3.95, 32, 0, -32)], -15, -11), I, f);
    for (const [x, y] of BR) { this.add('case', extrude(hullPts([0, y > 0 ? 0 : -32], 8, [x, y], 6), [circlePts(3.95, 32, 0, y > 0 ? 0 : -32)], -14.9, -11.1), I, f); const g = tube(0, 6, -11, -5, 40); g.translate(x, y, 0); this.add('case', g, I, f); }
    this.add('case', tube(3.95, 7.5, -11, 14.6, 6 * 8), I, f);
    const col = [[108, 112], [-108, 112], [108, -100], [-108, -100]], colb = [[108, 90], [-108, 90], [108, -90], [-108, -90]];
    for (const [x, y] of col) { const g = tube(0, 5, 0, Z.sub, 40); g.translate(x, y, 0); this.add('case', g, I, { sec: 'front' }); const c = tube(0, 6.4, 0, 3, 40); c.translate(x, y, 0); this.add('case', c, I, { sec: 'front' }); }
    for (const [x, y] of colb) { const g = tube(0, 5, BZ + 5, -5, 40); g.translate(x, y, 0); this.add('case', g, I, { sec: 'backplate', ez: -34 }); }
    // front sub-plate
    const S = Z.sub; this.add('case', extrude(circlePts(34, 96), [circlePts(17.4, 72)], S, S + 4), P, { sec: 'front', name: 'Front sub-plate' });
    for (const c of col) this.add('case', extrude(hullPts([c[0] * .2, c[1] * .2], 9, c, 8), [], S + .1, S + 3.9), P, { sec: 'front' });
  }
  windows(id, z, m, frame) {                                          // which wheels are pierced, following Fragment A for b1 and e3
    const r = z * m / 2, sp = SPEC.spokes;
    if (id === 'b1') return K.spokeWindows(24, 95, 4, 24, rad(sp.A)); if (id === 'e3') return K.spokeWindows(19, 98, 4, 21, HALF); if (id === 'e4') return K.spokeWindows(19, 82, 4, 21, HALF);
    if (id === 'd2') return K.spokeWindows(14, 55, 5, 9, .3); if (id === 'm1') return K.spokeWindows(12, 40, 5, 8, .1); if (id === 'mer89') return K.spokeWindows(12, 37, 5, 8, .4);
    if (/^(mer72|sat86a|sat86b|mar80a|mar80b)$/.test(id)) return /a$/.test(id) ? [] : K.spokeWindows(id === 'mer72' ? 11 : 20, r - 7, 6, 7, .2); return [];
  }
  #gears() {
    const { M, B } = this, S = this.shared;
    const front = new Set(['planet']); const pinHole = {};
    for (const p of [...SPEC.pinslots, ...SPEC.followers]) pinHole[p.driver] = p;
    const slots = Object.fromEntries(SPEC.pinslots.map(p => [p.follower, p]));
    for (const b of M.bodies.values()) {
      if (b.id === 'a') continue; const g = this.group(b.id), zs = b.gears.flatMap(q => [q.z, q.z + q.t]), lo = Math.min(...zs), hi = Math.max(...zs), planet = b.planet || b.id === 'fix_rear' || b.id === 'fix_front';
      const sec = b.id === 'b1' ? 'b1' : planet ? (b.id === 'fix_front' || b.gears.every(q => q.z >= Z.S) ? 'cosmos2' : lo < Z.strap ? 'cosmos1' : 'cosmos2') : 'back';
      const isTube = !!b.output && b.planet, bore = { b1: 7.75, e2: 4, e34: 6.25, nod4: 5.45, sat7: 14.45, jup7: 12.95, mar7: 11.45, fix_rear: 6.6, fix_front: 17.4 }[b.id] || 0;
      const pp = b.planet && pinHole[b.id], ecc = { sat5: 7, jup5: 7, mar5: 15.9, k1: 5.6 }[b.id] || 0;
      b.gears.forEach((q, i) => {
        const wins = this.windows(q.id, q.teeth, q.m), holes = [...wins]; const h = ecc || bore; if (h) holes.push(circlePts(h, 72));
        if (slots[b.id]) { const p = slots[b.id], o = Math.hypot(...[0, 1].map(k => M.bodies.get(p.driver).axis[k] - b.axis[k])); holes.push(slotPts(p.d - o - .1, p.d + o + .1, 3.4)); }
        const mat = (planet ? [B.gold, B.pale, B.bronze] : [B.bronze, B.red, B.gold, B.bronze])[(q.teeth + i) % (planet ? 3 : 4)]();
        const me = this.add(b.id, extrude(K.toothOutline(q.teeth, q.m, M.gears.get(q.id).ph), holes, q.z, q.z + q.t, .24), mat, { sec, gear: q.id, name: `${q.id} (${q.teeth})` }); this.gearMesh[q.id] = me;
        const rr = q.teeth * q.m / 2; if (!h && rr > 12) this.add(b.id, tube(0, Math.min(6.4, rr * .4), q.z - .35, q.z + q.t + .35, 40, .3), S.iron, { sec });     // riveted hub
      });
      // arbor or pipe tying the wheels of one body together
      if (!ecc && b.id !== 'b1' && !b.fixed) {
        if (b.id === 'e34') this.add(b.id, tube(6.25, 12, lo - .2, hi + 1.2, 64), S.iron, { sec }); else if (b.id === 'e2') this.add(b.id, tube(4, 6, lo - .3, hi + .3, 48), S.iron, { sec });
        else if (isTube) { const t = SPEC.tubes.find(t => t.id === b.planet); this.add(b.id, tube(t.ri, t.ro + 4, lo - .2, hi + .9, 64), S.iron, { sec }); }
        else if (b.output && !planet || b.id === 'e6') { const [z0, z1] = { b3: [-22, D.capTop + 1.6], e6: [BZ + .5, -11.2], n: [BZ - 9, -30], o: [BZ - 4, -40], q: [BZ - 4, -45], g: [BZ - 9, -45], i: [BZ - 4, -55] }[b.id]; this.add(b.id, K.squareArbor(z0, z1), S.iron, { sec, ez: b.id === 'b3' ? 0 : null }); }
        else { const [z0, z1] = { c: [-15.6, -5], d: [-25.6, -5], l: [-15.6, -5], m: [BZ + 2, -5], p: [BZ + 2, -30], f: [BZ + 2, -25], h: [BZ + 2, -50], sun3: [53.2, 89.6] }[b.id] || [lo - .7, hi + .6]; this.add(b.id, tube(0, b.id === 'sun3' ? 6 : b.gears.length > 1 ? 4.6 : 3, z0, z1, 40), S.iron, { sec }); }
      }
      if (b.id === 'b1') this.add('b1', tube(7.75, 11.3, -9, 6.6, 64), S.iron, { sec: 'b1' });
      if (pp) this.pin(b.id, pp, sec);
      if (b.id === 'k1') this.pin('k1', SPEC.pinslots[0], 'back');
    }
    // k1/k2 eccentric stud and planetary eccentric journals ride on their carriers
    const w = (body, x, y, r, z0, z1, sec, n = 48) => { const g = tube(0, r, z0, z1, n); g.translate(x, y, 0); this.add(body, g, S.iron, { sec }); };
    const e3off = [0, 0]; w('e34', 0, 50, 5.5, -40.3, -35, 'back'); w('e34', 0, 52.2, 2.5, -46, -35, 'back'); w('e34', 0, 52.2, 4.4, -46.6, -45.1, 'back');
    const ax = id => M.bodies.get(id).axis;
    for (const [a, b, r, za, zb] of [['sat5', 'sat6', 6.8, Z.L1, Z.L2], ['jup5', 'jup6', 6.6, Z.L3, Z.L4], ['mar5', 'mar6', 15.7, Z.L5, Z.L6]]) { w('b1', ...ax(a), r, za - .3, za + 4, 'cosmos2', 72); if (Z.cp - za > 6) this.add('b1', (() => { const g = extrude(hullPts(ax(a), 5.6, ax(b), 5.6), [], za + 4, Z.cp); return g; })(), S.iron, { sec: 'cosmos2' }); w('b1', ...ax(b), 2.5, zb - .6, za, 'cosmos2'); w('b1', ...ax(b), 4.2, zb - 1.1, zb - .1, 'cosmos2'); }
  }
  pin(body, p, sec) {
    const M = this.M, a = M.phase[p.id], [x, y] = polar(p.d, a), q = M.bodies.get(body).gears[0], F = SPEC.followers.find(f => f.id === p.id), z0 = F ? Z[F.layer] - .4 : (p.id === 'moon' ? -45.8 : Z[{ saturn: 'L2', jupiter: 'L4', mars: 'L6' }[p.id]] - .6);
    const g = tube(0, 1.55, z0, q.z + q.t + .5, 24, .3); g.translate(x, y, 0); this.pins = this.pins || {}; this.pins[p.id] = this.add(body, g, this.shared.pin, { sec, name: 'pin:' + p.id, ez: (z0 + q.z) / 2 });
  }
  #front() {
    const { M, B } = this, S = this.shared, sp = SPEC.spokes, ax = id => M.bodies.get(id).axis, add = (g, m, sec, o) => this.add('b1', g, m, { sec, ...o }), at = (g, x, y) => (g.translate(x, y, 0), g);
    for (const [x, y] of SPEC.pillars.long) { add(at(tube(0, 4.4, 5.5, Z.cp, 40), x, y), S.iron, 'pillars'); add(at(tube(0, 5.6, 5.5, 8, 40), x, y), S.iron, 'pillars'); }
    for (const [x, y] of SPEC.pillars.short) add(at(tube(0, 3.8, 5.5, Z.strap, 40), x, y), S.iron, 'pillars');
    const [lx, ly] = SPEC.pillars.sunLug, sa = rad(sp.D); const blk = extrude(rot(rectPts(38, -5, 50, 5), sa), [], 6, Z.P3); add(blk, S.iron, 'cosmos1'); add(extrude(rot(rectPts(0, -4.5, 50, 4.5, 2), sa), [], Z.P3, Z.P3 + 3.2), B.gold(), 'cosmos1');
    // rods for planetary wheels
    for (const [b, z0, z1] of [['mer2', 5, 41.6], ['nod2', 5, 24], ['ven2', 5, 41.6], ['mer4', 37, 48.6], ['mer5', 32.4, 48.6], ['ven4', 37, 48.6], ['ven5', 32.4, 48.6], ['sat4', Z.L1 - .5, 85.2], ['jup4', Z.L3 - .5, 85.2], ['mar4', Z.L5 - .5, 85.2]]) add(at(tube(0, 2.5, z0, z1, 24), ...ax(b)), S.iron, z0 < 44 ? 'cosmos1' : 'cosmos2');
    // strap
    const ss = rad(SPEC.strapAngle); add(extrude(rot(rectPts(-105, -27, 105, 27, 6), ss), [circlePts(9.9, 64), rot(rectPts(18, -14, 46, 14, 4), ss), rot(rectPts(-44, -14, -18, 14, 4), ss)], Z.strap, Z.strap + 6), B.plate(), 'strap', { name: 'Strap' });
    for (const b of ['mer4', 'ven4']) add(extrude(hullPts(ax(b), 7, ax(b).map(v => v * .72), 12), [], Z.strap + .1, Z.strap + 5.9), B.plate(), 'strap');
    // circular plate
    const cpHoles = [circlePts(15.95, 72)], keep = [['sat2', 10], ['jup2', 10], ['sun3', 10], ['sat4', 6], ['sat5', 11], ['sat6', 8], ['jup4', 6], ['jup5', 11], ['jup6', 8], ['mar4', 6], ['mar5', 14], ['mar6', 10]].map(([b, r]) => [...ax(b), r]).concat(SPEC.pillars.long.map(p => [...p, 8]));
    for (const [R, r, n, o] of [[84, 14, 14, 0], [50, 10, 9, 12]]) for (let k = 0; k < n; k++) { const [x, y] = polar(R, rad(o + 360 * k / n)); if (keep.every(q => Math.hypot(q[0] - x, q[1] - y) > q[2] + r)) cpHoles.push(circlePts(r, 48, x, y)); }
    add(extrude(circlePts(112, 256), cpHoles, Z.cp, Z.cp + 5, .3), B.plate(), 'cp', { name: 'Circular Plate' });
    // tubes + followers
    const RZ = k => D.ringZ + k * D.ringPitch, top = { meansun: D.b0Z + 3, nodes: D.nodesZ + 2, mercury: RZ(6) + 2, venus: RZ(5) + 2, sun: RZ(4) + 2, mars: RZ(3) + 2, jupiter: RZ(2) + 2, saturn: RZ(1) + 2, date: RZ(0) + 2 };
    const src = this.src = { meansun: 'b1', date: 'b1', nodes: 'nod4', mercury: 'mercury', venus: 'venus', sun: 'sun', mars: 'mar7', jupiter: 'jup7', saturn: 'sat7' };
    SPEC.tubes.forEach((t, i) => this.add(src[t.id], tube(t.ri, t.ro, t.z0 + (t.id === 'date' ? 5 : 0), top[t.id], 72, .15), i % 2 ? S.iron : S.pin, { sec: 'tubes', ez: 88 }));
    for (const f of SPEC.followers) {
      const t = SPEC.tubes.find(q => q.id === f.id), z0 = Z[f.layer], r0 = Math.max(t.ro + 1.6, f.i - f.d - 2), r1 = f.i + f.d + 2, hw = { venus: 6.6, mercury: 5.6, sun: 4.4 }[f.id];
      const A = hullPts([0, 0], t.ro + 3.6, [r1 - 1, 0], hw); this.add(f.id, extrude(A, [circlePts(t.ri, 64), slotPts(r0 + 1.7, r1, 3.4)], z0, z0 + 3.4), B.pale(), { sec: f.id === 'sun' ? 'cosmos2' : 'cosmos1', name: 'follower:' + f.id });
    }
    for (const [b, f] of [['mer5', 'mercury'], ['ven5', 'venus']]) { const d = SPEC.followers.find(q => q.id === f).d; this.add(b, extrude(circlePts(d + 4, 128), f === 'mercury' ? K.spokeWindows(11, d - 4, 4, 8, M.phase[f]) : [], 33.2, 36.8), B.bronze(), { sec: 'cosmos1' }); }
    // crank
    const AZ = Z.b1 + 26.5, g = this.group('a'); g.position.set(0, 0, AZ);
    this.add('a', K.crownTeeth(48, 24, 5.6, 111.5, 1.0), B.red(), { sec: 'input', name: 'a1 (48)', gear: 'a1' }); this.gearMesh.a1 = g.children[0]; this.gearMesh.a1.material.side = THREE.DoubleSide;
    this.add('a', (() => { const q = tube(3, 27, 112.5, 117, 144, .3); q.rotateY(HALF); return q; })(), B.red(), { sec: 'input' });
    this.add('a', (() => { const q = K.squareArbor(112, 148); q.rotateY(HALF); return q; })(), S.iron, { sec: 'input' });
    this.add('a', (() => { const q = extrude(hullPts([0, 0], 8, [44, 0], 5.5), [], 141, 147); q.rotateY(HALF); return q; })(), B.gold(), { sec: 'crank' });
    this.add('a', (() => { const q = tube(0, 4.4, 146, 172, 40, 1); q.rotateY(HALF); q.translate(0, 0, -44); return q; })(), metal({ color: 0x6b3f20, rough: .5, metalness: 0, wood: 'x' }), { sec: 'crank' });
    for (const m of g.children) { m.userData.zc = 0; m.userData.rel = true; }
  }
  #display() {
    const { M, B, px } = this, S = this.shared, RZ = k => D.ringZ + k * D.ringPitch, O = M.offset, dir = k => O[k] + HALF;
    const names = { saturn: 'ΚΡΟΝΟΣ', jupiter: 'ΖΕΥΣ', mars: 'ΑΡΗΣ', sun: 'ΗΛΙΟΣ', venus: 'ΑΦΡΟΔΙΤΗ', mercury: 'ΕΡΜΗΣ' };
    const stone = (color, rough = .12, emissive = 0) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, emissive, emissiveIntensity: .15 });
    const stones = { mercury: stone(0x2fb5a5), venus: stone(0x1b3f9e), sun: metal({ color: 0xffcf6a, rough: .14, patina: 0 }), mars: stone(0xa81f12), jupiter: stone(0xe8e6dc), saturn: stone(0x0d0c10) };
    const cols = { date: 0xb98c50, saturn: 0xbd8a4e, jupiter: 0xcb9b58, mars: 0xb97a48, sun: 0xdcb163, venus: 0xc4935a, mercury: 0xcda066 };
    this.stones = {};
    D.rings.forEach((r, k) => {
      const z = RZ(k), t = SPEC.tubes.find(q => q.id === r.id), a = dir(r.id), hub = t.ro + 3.2, mid = (r.ri + r.ro) / 2, b = r.id;
      const e = engraved(-r.ro, -r.ro, r.ro, r.ro, Math.min(px, 8000 / (2 * r.ro)), c => {
        const ring = q => { c.beginPath(); c.arc(0, 0, q, 0, TAU); c.stroke(); }; ring(r.ro - .7); if (b !== 'date') ring(r.ri + .7);
        if (b === 'date') return; c.lineWidth = .5; strokeText(c, names[b], ...polar(mid, a + Math.PI), 3.9, a + Math.PI - HALF);
        c.lineWidth = .3; for (let i = 0; i < 72; i++) { if (i % 36 === 0 || Math.abs(i - 36) < 6 && i !== 36) continue; const [x, y] = polar(r.ro - 1.9, a + i / 72 * TAU), [u, v] = polar(r.ro - .7, a + i / 72 * TAU); c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); }
      });
      const wins = r.ri - hub > 5 ? K.spokeWindows(hub, r.ri, 4, 6, a) : [];
      const geo = extrude(circlePts(r.ro, 256), [circlePts(t.ro + .06, 72), ...wins], z, z + 2, .18); e.uv(geo);
      const mat = metal({ color: cols[b], rough: .3, patina: .25, map: e.map, bump: e.bump, bumpScale: .42 }); this.add(this.src[b], geo, mat, { sec: 'rings', name: 'ring:' + b });
      if (b === 'date') { const p = extrude(rot([[81, -2.4], [98, -1.1], [109, 0], [98, 1.1], [81, 2.4]], a), [], z + 2, z + 3.2, .3); this.add('b1', p, B.gold(), { sec: 'rings', name: 'pointer:date' }); }
      else { const g = b === 'sun' ? new THREE.SphereGeometry(3.4, 48, 32) : new THREE.SphereGeometry(2.7, 48, 32); g.scale(1, 1, .7); g.translate(...polar(mid, a), z + 2.4); this.stones[b] = this.add(this.src[b], g, stones[b], { sec: 'rings', name: 'stone:' + b }); const s = tube(2.6, 3.5, z + 1.8, z + 2.9, 48, .2); s.translate(...polar(mid, a), 0); if (b !== 'sun') this.add(this.src[b], s, S.pin, { sec: 'rings' }); }
    });
    // Dragon Hand
    const nz = D.nodesZ, na = dir('nodes'), H = [[0, -2.4], [60, -1.3], [74, -1.2], [78, -3], [86, 0], [78, 3], [74, 1.2], [60, 1.3], [0, 2.4], [-64, 1.3], [-72, 4.4], [-83, 5], [-77, 1.6], [-82, 0], [-77, -1.6], [-83, -5], [-72, -4.4], [-64, -1.3]];
    this.add('nod4', extrude(rot(H, na), [], nz + .2, nz + 1.8, .3), B.iron(), { sec: 'hands', name: 'pointer:nodes' }); this.add('nod4', tube(6.7, 11, nz, nz + 2, 72), B.iron(), { sec: 'hands' });
    // Moon cap with phase ball
    const ma = dir('moon'), R = D.capR, z0 = D.capZ + .8, zp = D.capPlate, bx = D.ballX, bz = D.ballZ, moonMat = B.pale();
    const [bxw, byw] = polar(bx, ma); this.add('b3', extrude(circlePts(R, 200), [circlePts(18.75, 96), circlePts(D.ballR + 1, 72, bxw, byw)], zp - 2.4, zp, .3), moonMat, { sec: 'moon' });
    this.add('b3', tube(R - 2.2, R, z0, zp - .3, 200), moonMat, { sec: 'moon' }); this.add('b3', tube(16.7, 18.6, z0 + 3, D.capTop - .3, 120), moonMat, { sec: 'moon' }); this.add('b3', tube(3, 18.6, D.capTop - 2.4, D.capTop, 120, .5), moonMat, { sec: 'moon' });
    for (const [q, w] of [[36.2, .5], [34.6, .28], [21.4, .28], [20.1, .5]]) this.add('b3', tube(q - w, q + w, zp - .3, zp + .32, 160, .25), B.gold(), { sec: 'moon' });
    this.add('b3', tube(D.ballR + .9, D.ballR + 2.1, 0, .7, 72, .25).translate(bxw, byw, zp - .1), B.gold(), { sec: 'moon' }); for (const [q, w] of [[15.6, .4], [9, .3]]) this.add('b3', tube(q - w, q + w, D.capTop - .3, D.capTop + .32, 120, .25), B.gold(), { sec: 'moon' });
    this.add('b3', extrude(rot([[R - 1.5, -3.6], [D.moonTip - 10, -1.3], [D.moonTip, 0], [D.moonTip - 10, 1.3], [R - 1.5, 3.6]], ma), [], z0, z0 + 2.2, .3), B.pale(), { sec: 'moon', name: 'pointer:moon' });
    const pg = this.phase = new THREE.Group(); pg.rotation.order = 'ZXY'; this.phaseHolder = new THREE.Group(); this.phaseHolder.rotation.z = ma; this.phaseHolder.position.z = bz; this.phaseHolder.add(pg); this.group('b3').add(this.phaseHolder);
    const half = (col, s) => { const g = new THREE.SphereGeometry(D.ballR, 64, 48, 0, TAU, 0, HALF); g.rotateX(HALF); if (s < 0) g.rotateX(Math.PI); const m = new THREE.Mesh(g, col); m.position.x = bx; m.userData = { sec: 'moon', zc: 125 }; m.name = 'ball'; pg.add(m); this.parts.push(m); return m; };
    half(new THREE.MeshPhysicalMaterial({ color: 0xf2eee2, roughness: .28, metalness: .15, clearcoat: .6 }), 1); half(new THREE.MeshPhysicalMaterial({ color: 0x07070a, roughness: .22, clearcoat: .8 }), -1); this.ball = pg.children[0];
    const crownG = K.crownTeeth(20, 8, 3, 8, .8); crownG.translate(0, 0, 0); const cm = new THREE.Mesh(crownG, B.gold()); cm.material.side = THREE.DoubleSide; cm.userData = { sec: 'moon', zc: 125 }; pg.add(cm); const rodg = K.rodX(1.4, 8, R - 1); const rm = new THREE.Mesh(rodg, S.pin); rm.userData = { sec: 'moon', zc: 125 }; pg.add(rm); this.parts.push(cm, rm);
    this.add('b1', extrude(K.toothOutline(20, D.phaseM, 0), [circlePts(5.2, 48)], D.b0Z, D.b0Z + 3), B.gold(), { sec: 'moon', name: 'b0 (20)', gear: 'b0' });
    // front plates
    const [x0, y0, x1, y1] = SPEC.dims.mp, [dz0, dz1] = D.dialZ, [zr0, zr1] = D.zodiac, [cr0, cr1] = D.calendar;
    const dial = engraved(x0, y0, x1, y1, px * 1.6, c => {
      for (let k = 0; k < 360; k++) { const a = HALF - rad(k), l = k % 30 === 0 ? zr0 + .4 : zr1 - (k % 5 === 0 ? 2.8 : 1.8); c.lineWidth = k % 30 ? .26 : .42; c.beginPath(); c.moveTo(...polar(l, a)); c.lineTo(...polar(zr1 - .2, a)); c.stroke(); }
      c.lineWidth = .3; for (const r of [zr0 + .4, zr1 - .2, zr1 - 3.1, cr1 + .8]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
      c.lineWidth = .46; ZODIAC.forEach((s, k) => { const a = HALF - rad(30 * k + 15); strokeText(c, s, ...polar(zr0 + 3.9, a), 3.7, a - HALF); });
      c.lineWidth = .5; 'ΑΒΓΔ'.split('').forEach((s, i) => strokeText(c, s, [-104, 104, 104, -104][i], [108, 108, -96, -96][i], 6));
    });
    const plateMat = e => metal({ color: 0xb98a50, rough: .37, patina: .3, straight: .7, map: e.map, bump: e.bump, bumpScale: .42 });
    this.add('case', dial.uv(extrude(rectPts(x0, y0, x1, y1, 3), [circlePts(D.dialHole, 256)], dz0, dz1 - 1.3, .2)), plateMat(dial), { sec: 'dial' });
    this.add('case', dial.uv(extrude(circlePts(cr0 - .3, 256), [circlePts(D.dialHole, 256)], dz1 - 1.35, dz1, .2)), plateMat(dial), { sec: 'dial', name: 'Zodiac' });
    this.add('case', dial.uv(extrude(rectPts(x0, y0, x1, y1, 3), [circlePts(cr1 + .3, 256)], dz1 - 1.35, dz1, .2)), plateMat(dial), { sec: 'dial' });
    const eg = egyptian(EPOCH_JD), day = d => dir('date') - (d - eg.index) * TAU / 365;
    const cal = engraved(-cr1, -cr1, cr1, cr1, px * 1.6, c => {
      for (let d = 0; d < 365; d++) { const a = day(d); c.lineWidth = d % 30 ? .26 : .42; c.beginPath(); c.moveTo(...polar(cr0 + .2, a)); c.lineTo(...polar(d % 30 === 0 ? cr1 - .4 : cr0 + (d % 10 ? 1.9 : 3), a)); c.stroke(); }
      c.lineWidth = .3; for (const r of [cr0 + .3, cr1 - .5, cr0 + 3.2]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
      c.lineWidth = .46; EGYPTIAN.forEach((s, k) => { const a = day(30 * k + 15); strokeText(c, s, ...polar(cr0 + 7.3, a), 3.7, a - HALF); });
    }, {});
    this.group('calendar'); this.add('calendar', cal.uv(extrude(circlePts(cr1, 365), [circlePts(cr0, 256)], dz1 - 1.3, dz1 + .15, .2)), metal({ color: 0xd2b079, rough: .3, patina: .25, map: cal.map, bump: cal.bump, bumpScale: .42 }), { sec: 'dial', name: 'Calendar' });
    // parapegma plates above and below the dial
    const H2 = SPEC.dims.caseHalfH, lines = ['ΑΝΑΤΕΛΛΕΙ ΥΑΔΕΣ ΕΣΠΕΡΙΑΙ', 'ΤΑΥΡΟΣ ΑΡΧΕΤΑΙ ΑΝΑΤΕΛΛΕΙΝ', 'ΛΥΡΑ ΕΠΙΤΕΛΛΕΙ ΕΣΠΕΡΙΑ', 'ΠΛΕΙΑΣ ΕΠΙΤΕΛΛΕΙ ΕΩΙΑ', 'ΥΑΣ ΕΠΙΤΕΛΛΕΙ ΕΩΙΑ', 'ΔΙΔΥΜΟΙ ΑΡΧΟΝΤΑΙ ΕΠΙΤΕΛΛΕΙΝ', 'ΑΕΤΟΣ ΕΠΙΤΕΛΛΕΙ ΕΣΠΕΡΙΟΣ', 'ΑΡΚΤΟΥΡΟΣ ΔΥΝΕΙ ΕΩΙΟΣ'];
    for (const [a, b] of [[y1 + 1, H2], [-H2, y0 - 1]]) { const e = engraved(x0, a, x1, b, px, c => { c.lineWidth = .42; const n = Math.floor((b - a - 14) / 9); for (let i = 0; i < n; i++) { const y = b - 11 - i * 9; strokeText(c, 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠ'[(i + (a > 0 ? 0 : 8)) % 16], x0 + 12, y, 4); strokeText(c, lines[(i + (a > 0 ? 0 : 3)) % 8], x0 + 24, y, 4, 0, { align: 'l' }); } c.lineWidth = .3; c.strokeRect(x0 + 4, a + 4, x1 - x0 - 8, b - a - 8); });
      this.add('case', e.uv(extrude(rectPts(x0, a, x1, b, 3), [], dz0, dz1, .3)), plateMat(e), { sec: 'dial' }); }
  }
  #back() {
    const { M, B, px } = this, S = this.shared, Q = { up: D.metonic, lo: D.saros }, gl = this.glyphs = eclipseGlyphs(), mo = metonicMonths(), H = SPEC.dims.caseHalfH, ax = id => M.bodies.get(id).axis;
    const at = (c, t, r) => { const d = K.backDir(t); return [c[0] + r * Math.cos(d), c[1] + r * Math.sin(d)]; }, seg = (x, a, b) => { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); };
    const txt = (x, s, c, t, r, h, up = true) => strokeText(x, s, ...at(c, t, r), h, K.backDir(t) - HALF, { mirror: true });
    const mat = e => metal({ color: 0xb58449, rough: .37, patina: .28, straight: .6, map: e.map, bump: e.bump, bumpScale: .42 });
    const HNUM = n => { const u = ['', 'Α', 'Β', 'Γ', 'Δ', 'Ε', 'ϛ', 'Ζ', 'Η', 'Θ'], t = ['', 'Ι']; return n > 12 ? HNUM(n - 12) : t[Math.floor(n / 10)] + u[n % 10]; };
    for (const [k, y0, y1] of [['up', .2, H], ['lo', -H, -.2]]) {
      const q = Q[k], c = q.c, T = q.turns, subs = k === 'up' ? [['o', D.games.r, 4], ['q', D.callippic.r, 4]] : [['i', D.exeligmos.r, 3]];
      const e = engraved(-116, y0, 116, y1, px * 1.6, x => {
        x.lineWidth = .24; for (let i = 0; i <= q.cells; i++) { const t = Math.min(i / q.cells * T, T - 1e-6), r = K.spiralR(t, q.r0, q.pitch); seg(x, at(c, t, r + 1), at(c, t, r + q.pitch - 1)); }
        if (k === 'up') { x.lineWidth = .17; mo.forEach((m, i) => { const t = (i + .5) / 235 * T, r = K.spiralR(t, q.r0, q.pitch) + q.pitch / 2, s = CORINTHIAN[m.month]; const n = s.length > 7 ? [s.slice(0, Math.ceil(s.length / 2)), s.slice(Math.ceil(s.length / 2))] : [s]; n.forEach((w, j) => txt(x, w, c, t, r + (n.length > 1 ? (.5 - j) * 1.9 : 0), 1.15)); }); }
        else { x.lineWidth = .26; for (const g of gl) { const t = (g.n - .5) / 223 * T, r = K.spiralR(t, q.r0, q.pitch) + q.pitch / 2, hl = GLYPH_HOURS.lunar[g.n], hs = GLYPH_HOURS.solar[g.n], both = g.lunar && g.solar; if (g.lunar) txt(x, 'Σ' + (hl ? ' ' + HNUM(hl) : ''), c, t, r + (both ? 1.3 : 0), both ? 1.9 : 2.4); if (g.solar) txt(x, 'Η' + (hs ? ' ' + HNUM(hs) : ''), c, t, r - (both ? 1.4 : 0), both ? 1.9 : 2.4); } }
        for (const [b, r, n] of subs) { const a = ax(b); x.lineWidth = .3; x.beginPath(); x.arc(...a, r, 0, TAU); x.stroke(); for (let i = 0; i < n; i++) seg(x, at(a, i / n, 2), at(a, i / n, r)); x.lineWidth = .3;
          if (b === 'o') GAMES.forEach((g, i) => { txt(x, g[0], a, -(i + .5) / 4, r * .66, 2.1); x.lineWidth = .2; txt(x, g[1], a, -(i + .5) / 4, r + 3.4, 1.25); txt(x, g[2], a, -(i + .5) / 4, r + 1.5, 1.25); x.lineWidth = .3; });
          if (b === 'q') 'ΑΒΓΔ'.split('').forEach((s, i) => txt(x, s, a, (i + .5) / 4, r * .66, 2.6)); if (b === 'i') ['', 'Η', 'Ιϛ'].forEach((s, i) => txt(x, s, a, (i + .5) / 3, r * .6, 4)); }
        x.lineWidth = .3; x.strokeRect(-113, y0 + 3, 226, y1 - y0 - 6);
      });
      const holes = [K.spiralSlot(c, q.r0, q.pitch, T, 1.7), circlePts(4, 32, ...c), ...subs.map(s => circlePts(4, 32, ...ax(s[0])))];
      this.add('case', e.uv(extrude(rectPts(-116, y0, 116, y1, 2), holes, BZ + 1.5, BZ + 4.5, .15)), mat(e), { sec: 'backplate', name: k === 'up' ? 'Metonic plate' : 'Saros plate' });
    }
    // pointers
    const r0 = M.read(0), st = r0.st, dirs = { n: K.backDir(r0.metonic) - st.n, g: K.backDir(r0.saros) - st.g, i: K.backDir(r0.exeligmos) - st.i, q: K.backDir(r0.callippic) - st.q, o: K.backDir(-r0.games) - st.o };
    this.sliders = {}; const o = { sec: 'hands' };
    for (const [b, q] of [['n', D.metonic], ['g', D.saros]]) { const a = dirs[b], z1 = BZ - 2.6; this.add(b, extrude(rot(hullPts([0, 0], 6.6, [108, 0], 2.7), a), [rot(slotPts(68, 105, 2.6), a)], z1 - 2.2, z1, .3), B.gold(), o); this.add(b, tube(0, 4.6, z1 - 4.6, z1 + .2, 48, .5), S.iron, o);
      const s = new THREE.Group(); s.rotation.z = a; const mk = (g, m) => { const h = new THREE.Mesh(g, m); h.userData = { ...o, zc: z1, body: b }; s.add(h); this.parts.push(h); }; const f = extrude([[-3.4, -3.8], [3.4, -3.8], [3.4, 3.8], [-3.4, 3.8]], [], z1 - 3.6, z1 - 2.1, .3); f.translate(0, 0, 0); const pn = tube(0, .8, z1 - 3, BZ + 3, 20); const tip = extrude([[-2, -.7], [-2, .7], [7.4, .12], [7.4, -.12]], [], BZ + .2, BZ + 1, .1); mk(f, S.iron); mk(pn, S.pin); this.group(b).add(s); this.sliders[b] = { s, q, a }; }
    for (const [b, L] of [['o', 9.6], ['q', 11.4], ['i', 18.5]]) { const a = dirs[b]; this.add(b, extrude(rot([[0, -1.7], [L - 3, -.8], [L, 0], [L - 3, .8], [0, 1.7], [-4, 1.1], [-4, -1.1]], a), [], BZ - 1.2, BZ + .2, .2), B.gold(), o); this.add(b, tube(0, 3.2, BZ - 1.9, BZ + .5, 40, .4), S.iron, o); }
  }
  #case() {
    const wood = () => metal({ color: 0x5a331a, rough: .5, metalness: 0, wood: 'y', patina: 0 }), H = SPEC.dims.caseHalfH, W = 116, z0 = BZ - 1, z1 = D.dialZ[1] + 2, t = 10, box = (x0, y0, x1, y1, za, zb) => { const g = extrude(rectPts(x0, y0, x1, y1), [], za, zb, .8); return g; }, o = { sec: 'case' }, w = wood(), w2 = metal({ color: 0x5a331a, rough: .5, metalness: 0, wood: 'x', patina: 0 });
    this.add('case', box(-W - t, -H - t, -W - .5, H + t, z0, z1), w, o);
    for (const [a, b, c, d] of [[-H - t, -34, z0, z1], [34, H + t, z0, z1], [-34, 34, z0, -9], [-34, 34, 62, z1]]) this.add('case', box(W + .5, a, W + t, b, c, d), w, o);   // right side, window for the crank gear
    this.add('case', (() => { const g = extrude(rectPts(-W - .5, -(z1), W + .5, -z0), [], H + .5, H + t, .8); g.rotateX(-HALF); return g; })(), w2, o); this.add('case', (() => { const g = extrude(rectPts(-W - .5, -(z1), W + .5, -z0), [], -H - t, -H - .5, .8); g.rotateX(-HALF); return g; })(), w2, o);
    const br = this.shared.plate; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const g = extrude([[0, 0], [26 * sx, 0], [26 * sx, 8 * sy], [8 * sx, 8 * sy], [8 * sx, 26 * sy], [0, 26 * sy]].map(([x, y]) => [x * -1 + sx * (W + t + .8), y * -1 + sy * (H + t + .8)])[Symbol.iterator] ? ((a) => sx * sy > 0 ? a : a.reverse())([[0, 0], [26 * sx, 0], [26 * sx, 8 * sy], [8 * sx, 8 * sy], [8 * sx, 26 * sy], [0, 26 * sy]].map(([x, y]) => [sx * (W + t + .8) - x, sy * (H + t + .8) - y])) : [], [], z1, z1 + 1.4, .3); this.add('case', g, br, o); }
  }
  // ------------------------------------------------------------------ pose from the solver
  pose(years, explode = this.explode) {
    const r = this.reading = this.M.read(years), st = r.st, M = this.M; this.explode = explode;
    for (const id in this.groups) { if (id === 'case' || id === 'calendar') continue; const g = this.groups[id]; if (id === 'a') { g.rotation.x = st.a; continue; } if (M.bodies.has(id)) { const [x, y] = M.worldAxis(st, id); g.position.set(x, y, 0); } g.rotation.z = st[id]; }
    this.phase.rotation.x = st.phaseBall - (M.offset.moon + HALF); const bz = M.offset.date + Math.PI * 1.5; for (const c of this.phase.children) if (c.name === 'ball') c.rotation.x = bz;
    // the owner of the machine moves the calendar ring back one hole every four years
    const e = egyptian(r.jd), f = r.jd - Math.floor(r.jd + .5) + .5, d0 = egyptian(EPOCH_JD), days = r.jd - EPOCH_JD, drift = -(st.b1) - days * TAU / 365;   // pointer turns minus day count
    this.groups.calendar.rotation.z = -Math.round(drift / (TAU / 365)) * TAU / 365;
    const w = (x, n) => ((x % n) + n) % n;
    for (const [b, t] of [['n', w(r.metonic, 5)], ['g', w(r.saros, 4)]]) { const { s, q, a } = this.sliders[b], R = K.spiralR(Math.min(t, q.turns - 1e-6), q.r0, q.pitch); s.position.set(R * Math.cos(a), R * Math.sin(a), 0); }
    for (const p of this.parts) p.position.z = p.userData.rel || p.parent?.parent === this.phaseHolder ? 0 : explode * (p.userData.zc - 0) * 1.0 + (p.position.z && p.userData.keep || 0);
    this.phaseHolder.position.z = D.ballZ + explode * 125;
    if (this.groups.a) this.groups.a.position.z = Z.b1 + 26.5 + explode * 3.5; this.root.updateMatrixWorld(true); return r;
  }
  world(kind, id, z) {                                                  // anchor points for labels and cameras
    const v = new THREE.Vector3(); const m = kind === 'gear' ? this.gearMesh[id] : this.parts.find(p => p.name === id); if (!m) throw new Error('no ' + id); const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; v.set(kind === 'gear' ? 0 : (b.min.x + b.max.x) / 2, kind === 'gear' ? 0 : (b.min.y + b.max.y) / 2, z ?? b.max.z); return m.localToWorld(v);
  }
  // opacity by section or body id. A part at .4 is present in 40% of the sub-frames, so it is truly see-through, shadows included.
  reveal(op, q) { for (const p of this.parts) { const u = p.userData; p.visible = Math.min(op[u.sec] ?? 1, op['#' + (u.body || 'b3')] ?? 1) > q; } }
  glow(map = {}) { for (const id in this.gearMesh) { const g = this.gearMesh[id].material.userData.u, k = map[id] || 0; g.uGlow.value.setRGB(1.0 * k, .62 * k, .24 * k); } }
  sections(vis) { for (const p of this.parts) p.visible = vis[p.userData.sec] !== false && vis[p.userData.sec] !== 0; }
}
