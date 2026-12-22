// Kinematic solver for the Antikythera mechanism.
// Nothing here knows an astronomical period. One input angle (b1) is propagated through
//   mesh:      zA*(wA - wCarrier) + zB*(wB - wCarrier) = 0, with exact tooth phase
//   pin-slot:  the slotted wheel points at the driving pin, about its own (eccentric) axis
//   follower:  a slotted arm on the central axis points at the pin
// so every pointer position is a consequence of tooth counts and geometry only.
import SPEC from './mechanism.js';
const TAU = Math.PI * 2;
const mod = (x, m) => ((x % m) + m) % m;
const near = (a, ref) => a + TAU * Math.round((ref - a) / TAU);   // unwrap a to the branch nearest ref

export class Mechanism {
  constructor(spec = SPEC) {
    this.spec = spec;
    this.bodies = new Map(spec.bodies.map(b => [b.id, { ...b }]));
    this.gears = new Map();
    for (const b of this.bodies.values()) for (const g of b.gears) this.gears.set(g.id, { ...g, body: b.id, ph: 0 });
    this.phase = {};           // calibration: pin angle within its driving body
    this.offset = {};          // calibration: pointer angle on its output arbor
    for (const p of [...spec.pinslots, ...spec.followers]) this.phase[p.id] = 0;
    this.order = this.#plan();
    this.#phaseTeeth();
  }
  // Order in which body angles can be computed, starting from b1 and the fixed gears.
  #plan() {
    const known = new Set(['b1', ...[...this.bodies.values()].filter(b => b.fixed).map(b => b.id)]), ops = [];
    const edges = this.spec.meshes.map(([a, b]) => ({ a: this.gears.get(a), b: this.gears.get(b) }));
    let left = [...edges, ...this.spec.pinslots.map(p => ({ pin: p }))];
    const frameReady = id => { const f = this.bodies.get(id).frame; return f === 'case' || known.has(this.spec.frames[f].body); };
    while (left.length) {
      const n = left.length;
      left = left.filter(e => {
        let from, to;
        if (e.pin) { from = e.pin.driver; to = e.pin.follower; if (!known.has(from)) return true; ops.push({ kind: 'pin', pin: e.pin, from, to }); }
        else {
          const ka = known.has(e.a.body), kb = known.has(e.b.body);
          if (ka && kb) throw new Error(`over-constrained mesh ${e.a.id}~${e.b.id}`);
          if (!ka && !kb) return true;
          const [A, B] = ka ? [e.a, e.b] : [e.b, e.a]; from = A.body; to = B.body;
          if (!frameReady(from) || !frameReady(to)) return true;
          const fa = this.bodies.get(from).frame, fb = this.bodies.get(to).frame;
          ops.push({ kind: 'mesh', A, B, from, to, carrier: fa !== 'case' ? fa : fb });
        }
        known.add(to); return false;
      });
      if (left.length === n) throw new Error('unresolvable: ' + left.map(e => e.pin ? e.pin.id : e.a.id + '~' + e.b.id));
    }
    return ops;
  }
  frameAngle(st, f) { return f === 'case' || f === 'side' ? 0 : st[this.spec.frames[f].body]; }
  axisIn(body, frame) {                       // body axis in the rest frame of the given carrier (origin = carrier axis)
    const b = this.bodies.get(body), o = this.spec.frames[frame].axis;
    return b.frame === frame && frame !== 'case' ? b.axis : [b.axis[0] - o[0], b.axis[1] - o[1]];
  }
  // All body angles (rad, CCW from the front, absolute in space) for a given b1 angle.
  solve(b1) {
    const st = { b1 };
    for (const b of this.bodies.values()) if (b.fixed) st[b.id] = 0;
    for (const op of this.order) {
      if (op.kind === 'mesh') {
        const w = this.frameAngle(st, op.carrier);
        st[op.to] = w - (op.A.teeth / op.B.teeth) * (st[op.from] - w);
      } else st[op.to] = this.pinAngle(st, op.pin);
    }
    for (const f of this.spec.followers) st[f.id] = this.pinAngle(st, f);
    st.a = b1 * 223 / 48;                       // crank, rotation about its own +x axis: b1 (223) ~ a1 (48 crown)
    // Moon-phase differential: 20-tooth crown on the Moon arm rolling round the 20-tooth mean-Sun gear b0
    st.phaseBall = -(st.b3 - b1) * 20 / 20;
    return st;
  }
  pinRel(st, p) {                               // pin position in the carrier frame
    const D = this.bodies.get(p.driver), w = this.frameAngle(st, D.frame), a = st[p.driver] - w + this.phase[p.id];
    return [D.axis[0] + p.d * Math.cos(a), D.axis[1] + p.d * Math.sin(a), a, w];
  }
  pinAngle(st, p) {
    const [x, y, a, w] = this.pinRel(st, p);
    if (p.follower) { const c = this.bodies.get(p.follower).axis; return w + near(Math.atan2(y - c[1], x - c[0]), a); }
    const ax = this.bodies.get(p.driver).axis;
    return w + near(Math.atan2(y, x), Math.atan2(ax[1], ax[0]));
  }
  // Give every gear the tooth phase that makes it mesh: tooth of A opposite gap of B on the line of centres.
  #phaseTeeth() {
    const st = this.solve(0);
    for (const op of this.order) if (op.kind === 'mesh') {
      const { A, B } = op, pa = this.axisIn(A.body, op.carrier), pb = this.axisIn(B.body, op.carrier);
      const w = this.frameAngle(st, op.carrier), al = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
      const ua = (al - (st[A.body] - w) - A.ph) * A.teeth / TAU, ub = 0.5 - ua;
      B.ph = mod(al + Math.PI - (st[B.body] - w) - ub * TAU / B.teeth, TAU / B.teeth);
    }
    this.zero = st;
  }
  // Tooth phase error (in pitches) at a mesh; 0 = perfectly in mesh. Used by the tests.
  meshError(st, op) {
    const { A, B } = op, w = this.frameAngle(st, op.carrier), pa = this.axisIn(A.body, op.carrier), pb = this.axisIn(B.body, op.carrier);
    const al = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]);
    const u = (al - st[A.body] + w - A.ph) * A.teeth / TAU + (al + Math.PI - st[B.body] + w - B.ph) * B.teeth / TAU;
    return mod(u, 1) - 0.5;
  }
  worldAxis(st, id) {
    const b = this.bodies.get(id); if (b.frame === 'case') return b.axis;
    const f = this.spec.frames[b.frame], w = this.frameAngle(st, b.frame), c = Math.cos(w), s = Math.sin(w);
    return [f.axis[0] + c * b.axis[0] - s * b.axis[1], f.axis[1] + s * b.axis[0] + c * b.axis[1]];
  }
}
