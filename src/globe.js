// A bronze Earth for the film: the coastlines are numbers in coast.js, inked and raised by the same engraving pass as the dials.
import * as THREE from 'three';
import { metal, engraved } from './materials.js';
import COAST from './coast.js';
const RAD = Math.PI / 180;
export const RADIUS = 100;
export const onGlobe = (lon, lat, r = RADIUS) => new THREE.Vector3(r * Math.cos(lat * RAD) * Math.sin(lon * RAD), r * Math.sin(lat * RAD), r * Math.cos(lat * RAD) * Math.cos(lon * RAD));
export class Globe {
  constructor({ world = false } = {}) {
    const [X0, X1, Y0, Y1] = world ? [-180, 180, -90, 90] : [-112, 104, -45, 88];                  // the film only ever sees one side
    this.root = new THREE.Group(); const e = engraved(X0, Y0, X1, Y1, world ? 22 : 19, c => {
      c.fillStyle = '#4c4c4c'; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.strokeStyle = '#1c1c1c'; c.lineWidth = .11;                                           // sea: cut back and darkened, with a graticule
      for (let k = -180; k <= X1; k += 15) { c.beginPath(); c.moveTo(k, Y0); c.lineTo(k, 80); c.stroke(); } for (let k = -80; k <= 80; k += 10) { c.beginPath(); c.moveTo(X0, k); c.lineTo(X1, k); c.stroke(); }
      c.beginPath(); for (const s of COAST) { let x = 0, y = 0; for (let i = 0; i < s.length; i += 2) { x += s[i]; y += s[i + 1]; i ? c.lineTo(x / 20, y / 20) : c.moveTo(x / 20, y / 20); } c.closePath(); }
      c.fillStyle = '#fff'; c.fill('evenodd'); c.strokeStyle = '#000'; c.lineWidth = .24; c.stroke(); }, { max: world ? 8192 : 4096 });
    const g = new THREE.SphereGeometry(RADIUS, 256, 160), n = g.attributes.uv; for (let i = 0; i < n.count; i++) n.setXY(i, (n.getX(i) * 360 - 180 - X0) / (X1 - X0), (n.getY(i) * 180 - 90 - Y0) / (Y1 - Y0)); g.rotateY(-Math.PI / 2);
    const m = this.ball = new THREE.Mesh(g, metal({ color: 0xcf9d5c, rough: world ? .60 : .46, patina: .16, map: e.map, bump: e.bump, bumpScale: .9, turn: 0 })); this.root.add(m);
    // a fixed meridian ring, as on a real globe, and the pin that says where the machine's clock belongs
    const gold = metal({ color: 0xe2b566, rough: .22, patina: .05 }), ring = this.ring = new THREE.Mesh(new THREE.TorusGeometry(RADIUS + 5, .55, 12, 200), gold); ring.rotation.y = Math.PI / 2; this.root.add(ring);
    this.pin = new THREE.Group(); const rod = new THREE.Mesh(new THREE.CylinderGeometry(.4, .12, 6, 24), gold), bead = this.bead = new THREE.Mesh(new THREE.SphereGeometry(1.75, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0xa81f12, roughness: .12, clearcoat: 1, emissive: 0xff3a18, emissiveIntensity: .5 })); rod.position.y = 3.2; bead.position.y = 6.6; this.pin.add(rod, bead); this.root.add(this.pin);
    this.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.root.visible = false;
  }
  // the pin and ring stay where they are; the Earth turns under them until longitude `lon` is beneath the pin
  pose(lon, lat = 37.5) { this.ball.rotation.y = -lon * RAD; const p = onGlobe(0, lat); this.pin.position.copy(p); this.pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize()); this.lon = lon; this.lat = lat; this.root.updateMatrixWorld(true); }
  at(lon, lat, r) { return this.ball.localToWorld(onGlobe(lon, lat, r)); }
}
