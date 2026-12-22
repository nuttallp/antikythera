// Accumulation renderer. Every finished frame is the average of N complete renders that differ in lens position,
// sub-pixel offset, time inside the shutter, light position and sky direction. Depth of field, motion blur, area-light
// penumbrae, ambient occlusion and anti-aliasing are therefore all measured, not faked in post.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { G, metal } from './materials.js';
import SPEC from './mechanism.js';
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fs, u, extra = {}) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...extra }));

let r1;
export class Studio {
  constructor(canvas, { width, height, samples = 24, shadow = 2048 } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    this.N = samples; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(35, 16 / 9, 5, 6000); this.shadow = shadow;
    this.grade = { exposure: 1, bloom: .1, vignette: .34, grain: .011, fade: 1, warm: 0, ca: .0009, sat: 1.06 }; this.lens = { focus: 600, aperture: 3 }; this.rays = null;
    this.#lights(); this.#env(); this.#post(); this.rig(0); this.setSize(width, height);
  }
  #lights() {
    const mk = (c, i, s) => { const l = new THREE.DirectionalLight(c, i); l.castShadow = true; l.shadow.mapSize.set(s, s); l.shadow.radius = 1; l.shadow.bias = -.0006; l.shadow.normalBias = .12; this.scene.add(l, l.target); return l; };
    this.dome = mk(0xffffff, .00001, this.shadow); this.key = mk(0xffe2bd, 3.2, this.shadow); this.rim = mk(0xa9c6ff, 1.5, this.shadow);
    this.keyDir = new THREE.Vector3(-.55, .75, .8).normalize(); this.rimDir = new THREE.Vector3(.8, .35, -.35).normalize(); this.keySize = .13; this.rimSize = .12;
    this.target = new THREE.Vector3(); this.radius = 260; this.domeAxis = null;
  }
  #env() {                                                            // softboxes in a dark room
    const s = new THREE.Scene(), sh = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;
      float box(vec3 d,vec3 c,vec3 u,vec2 s,float k){vec3 w=normalize(c);float t=dot(d,w);if(t<=0.)return 0.;vec3 r=normalize(cross(u,w)),v=cross(w,r);vec2 q=abs(vec2(dot(d,r),dot(d,v))/t)-s;return (1.-smoothstep(-k,k,max(q.x,q.y)));}
      void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.030,.028,.030),vec3(.085,.092,.11),smoothstep(-.3,1.,d.y));
      c+=vec3(1.,.80,.56)*5.2*box(d,vec3(-.8,.75,.75),vec3(0,1,0),vec2(.42,.30),.08);
      c+=vec3(1.,.70,.42)*1.9*box(d,vec3(.95,.12,.75),vec3(0,1,0),vec2(.12,.75),.06);
      c+=vec3(.50,.68,1.)*2.6*box(d,vec3(.9,.45,-.75),vec3(0,1,0),vec2(.20,.65),.08);
      c+=vec3(.55,.72,1.)*2.0*box(d,vec3(-1.,.2,-.6),vec3(0,1,0),vec2(.14,.7),.08);
      c+=vec3(1.,.88,.72)*2.4*box(d,vec3(.1,1.,.1),vec3(0,0,1),vec2(.55,.35),.12);
      c+=vec3(1.,.78,.54)*1.5*box(d,vec3(.35,.5,-.95),vec3(0,1,0),vec2(.40,.22),.08);
      c+=vec3(1.,.86,.66)*.55*box(d,vec3(.35,.12,1.),vec3(0,1,0),vec2(.55,.50),.42);
      c+=vec3(.9,.6,.35)*.35*smoothstep(.2,-.9,d.y);gl_FragColor=vec4(c,1.);}` })); s.add(sh);
    const g = new THREE.PMREMGenerator(this.r); this.scene.environment = g.fromScene(s, 0, .1, 100).texture; this.scene.environmentIntensity = .85; g.dispose();
    this.scene.background = null;
    const bd = this.backdrop = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { c: { value: new THREE.Vector3(0, .1, -1) }, a: { value: 1 }, hz: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 c;uniform float a;uniform float hz;void main(){vec3 d=normalize(p);float g=max(dot(d,normalize(c)),0.);vec3 k=vec3(.0035,.0042,.0055)+vec3(.030,.034,.040)*pow(g,7.)+vec3(.040,.030,.020)*pow(g,34.);k*=mix(1.,smoothstep(-.03,.42,d.y),hz);gl_FragColor=vec4(k*a,1.);}' }));
    bd.renderOrder = -10; bd.frustumCulled = false; this.scene.add(bd);
    const tb = this.table = new THREE.Mesh(new THREE.CircleGeometry(3200, 96).rotateX(-Math.PI / 2), metal({ color: 0x15110f, rough: .42, metalness: 0, wood: true })); tb.receiveShadow = true; tb.position.y = -(SPEC.dims.caseHalfH + 11); this.scene.add(tb);
  }
  #post() {
    this.addQ = pass('varying vec2 vUv;uniform sampler2D t;uniform float w;void main(){vec3 c=min(texture2D(t,vUv).rgb,vec3(14.));gl_FragColor=vec4(c*w,1.);}', { t: { value: null }, w: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
    this.brightQ = pass('varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)s+=texture2D(t,vUv+px*vec2(i,j)).rgb;s*=.25*k;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(.55,2.2,l),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.blurQ = pass('varying vec2 vUv;uniform sampler2D t;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/18.);s+=k*texture2D(t,vUv+d*float(i)).rgb;w+=k;}gl_FragColor=vec4(s/w,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    // light shafts: what is bright, smeared away from the lamp. Gears that block the lamp cut the shafts.
    this.rayQ = pass('varying vec2 vUv;uniform sampler2D t;uniform vec2 c;uniform float k;void main(){vec2 d=(vUv-c)*k/32.,p=vUv;vec3 s=vec3(0.);float w=1.,W=0.;for(int i=0;i<32;i++){s+=w*texture2D(t,p).rgb;W+=w;w*=.965;p-=d;}gl_FragColor=vec4(s/W,1.);}', { t: { value: null }, c: { value: new THREE.Vector2() }, k: { value: .9 } });
    this.finalQ = pass(`varying vec2 vUv;uniform sampler2D t,b0,b1,b2,o,ry;uniform float rk,sat,ks,ex,bl,vg,gr,fd,sd,ca,oa,warm;uniform vec2 asp;
      vec3 aces(vec3 v){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(B*v,0.,1.);}
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec2 c=vUv-.5;vec3 x;x.r=texture2D(t,vUv+c*ca).r;x.g=texture2D(t,vUv).g;x.b=texture2D(t,vUv-c*ca).b;x*=ks;
      x+=bl*(texture2D(b0,vUv).rgb*.9+texture2D(b1,vUv).rgb*.8+texture2D(b2,vUv).rgb*.7);if(rk>0.)x+=rk*texture2D(ry,vUv).rgb;
      float r=length(c*asp);x*=ex*mix(1.,smoothstep(1.05,.18,r),vg);x=aces(x*1.25);
      float l=dot(x,vec3(.2126,.7152,.0722));x=mix(vec3(l),x,sat);x=mix(x*vec3(.94,.985,1.06),x*vec3(1.035,1.,.95),smoothstep(0.,.55,l));
      x=pow(max(x,vec3(0.)),vec3(1./2.2));x+=gr*(h(gl_FragCoord.xy+sd)+h(gl_FragCoord.xy*1.3+sd*2.)-1.)*(1.-.6*l);x*=fd;
      vec4 ov=texture2D(o,vUv);x=x*(1.-ov.a*oa)+ov.rgb*oa;gl_FragColor=vec4(x+(h(gl_FragCoord.xy+7.)-.5)/255.,1.);}`,
      { ry: { value: null }, rk: { value: 0 }, sat: { value: 1.06 }, t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, o: { value: null }, ks: { value: 1 }, ex: { value: 1 }, bl: { value: .1 }, vg: { value: .3 }, gr: { value: .02 }, fd: { value: 1 }, sd: { value: 0 }, ca: { value: 0 }, oa: { value: 0 }, warm: { value: 0 }, asp: { value: new THREE.Vector2(1, 1) } });
  }
  setSize(w, h) {
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; for (const t of [this.sub, this.acc, ...(this.bl || []).flat(), ...(this.ry || [])]) t?.dispose();
    const mk = (a, b, type = THREE.HalfFloatType, depth = false) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    this.sub = mk(w, h, THREE.HalfFloatType, true); this.acc = mk(w, h, THREE.FloatType); this.bl = [4, 8, 24].map(k => [mk(w / k, h / k), mk(w / k, h / k)]); this.ry = [mk(w / 4, h / 4), mk(w / 4, h / 4)];
  }
  rig(yaw = 0, { key = 1, rim = 1, env = 1 } = {}) {                     // turn the whole lighting rig about the vertical
    const y = new THREE.Vector3(0, 1, 0); this.keyDir.set(-.62, .62, .72).normalize().applyAxisAngle(y, yaw); this.rimDir.set(.85, .4, -.25).normalize().applyAxisAngle(y, yaw); this.scene.environmentRotation.set(0, yaw, 0); this.key.intensity = 5.4 * key; this.rim.intensity = 3 * rim; this.scene.environmentIntensity = 1.55 * env;
  }
  aim(l, dir, spread, u, v) {                                           // sample a point on a disc-shaped lamp
    const a = new THREE.Vector3(0, 1, 0).cross(dir); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); const b = dir.clone().cross(a), r = Math.sqrt(u) * spread, t = v * Math.PI * 2, R = this.radius * 1.15;
    const d = dir.clone().addScaledVector(a, r * Math.cos(t)).addScaledVector(b, r * Math.sin(t)).normalize(); l.position.copy(this.target).addScaledVector(d, 1200); l.target.position.copy(this.target);
    const c = l.shadow.camera; if (c.right !== R) { c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1200 - 700; c.far = 1200 + 900; c.updateProjectionMatrix(); } l.updateMatrixWorld(); l.target.updateMatrixWorld();
  }
  domeDir(i, n) {                                                       // cosine-weighted hemisphere around the camera-facing axis
    const v = new THREE.Vector3(), ax = this.domeAxis || new THREE.Vector3().subVectors(this.cam.position, this.target).normalize().add(new THREE.Vector3(0, .35, 0)).normalize();
    const u = (i + .5) / n, t = i * 2.39996323 + (this.seed || 0), r = Math.sqrt(u) * .97, a = new THREE.Vector3(0, 1, 0.01).cross(ax).normalize(), b = ax.clone().cross(a); return v.copy(ax).multiplyScalar(Math.sqrt(1 - r * r)).addScaledVector(a, r * Math.cos(t)).addScaledVector(b, r * Math.sin(t)).normalize();
  }
  // pose(tau) is called with tau in [0,1) across the shutter
  begin() { const r = this.r; r.setRenderTarget(this.acc); r.setClearColor(0, 1); r.clear(); this.count = 0; }
  sample(i, N, pose, weight = 1) {
    const { r, cam, scene } = this, k = i + 1; pose?.((i + .5) / N); if (this.table) this.table.receiveShadow = true;
    cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); this.backdrop.position.copy(cam.position); this.backdrop.material.uniforms.hz.value = this.table.visible ? 1 : 0; this.backdrop.material.uniforms.c.value.subVectors(this.target, cam.position).normalize();
    const e = cam.projectionMatrix.elements, la = Math.sqrt((halton(k, 2) + .5 / N) % 1), lt = halton(k, 3) * Math.PI * 2, ap = this.lens.aperture, dx = ap * la * Math.cos(lt), dy = ap * la * Math.sin(lt), F = this.lens.focus;
    const p0 = cam.position.clone(), X = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), Y = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    cam.position.addScaledVector(X, dx).addScaledVector(Y, dy); cam.updateMatrixWorld(true); e[8] += -e[0] * dx / F + (halton(k, 5) - .5) * 2.4 / this.w; e[9] += -e[5] * dy / F + (halton(k, 7) - .5) * 2.4 / this.h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    this.aim(this.key, this.keyDir, this.keySize, halton(k, 11), halton(k, 13)); this.aim(this.rim, this.rimDir, this.rimSize, halton(k, 13), halton(k, 11)); this.aim(this.dome, this.domeDir(i, N), 0, 0, 0);
    r.setRenderTarget(this.sub); r.setClearColor(this.bg ?? 0x000000, 1); r.clear(); r.render(scene, cam);
    this.addQ.material.uniforms.t.value = this.sub.texture; this.addQ.material.uniforms.w.value = weight; r.setRenderTarget(this.acc); r.autoClear = false; this.addQ.render(r); r.autoClear = true;
    cam.position.copy(p0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); this.count += weight; if (this.sync !== false) this.wait();
  }
  wait() { const g = this.r.getContext(); r1 ??= new Float32Array(4); this.r.setRenderTarget(this.sub); g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, r1); }   // keep the GPU queue short
  finish(overlay = null, target = null) {
    const { r, bl, w, h } = this, g = this.grade, q = (Q, t, set) => { set?.(Q.material.uniforms); r.setRenderTarget(t); Q.render(r); };
    // normalise by the number of samples through the exposure uniform
    const ks = 1 / this.count; let src = this.acc.texture;
    [0, 1, 2].forEach(i => { if (i === 0) q(this.brightQ, bl[0][0], u => { u.t.value = src; u.px.value.set(1.5 / w, 1.5 / h); u.k.value = ks; }); const s = i ? bl[i - 1][0].texture : bl[0][0].texture;
      q(this.blurQ, bl[i][1], u => { u.t.value = s; u.d.value.set(1.3 / bl[i][0].width, 0); }); q(this.blurQ, bl[i][0], u => { u.t.value = bl[i][1].texture; u.d.value.set(0, 1.3 / bl[i][0].height); }); });
    if (this.rays) { q(this.rayQ, this.ry[0], u => { u.t.value = bl[0][0].texture; u.c.value.set(this.rays.x, this.rays.y); u.k.value = .92; }); q(this.rayQ, this.ry[1], u => { u.t.value = this.ry[0].texture; u.k.value = .10; }); }
    q(this.finalQ, target, u => { u.ry.value = this.ry[1].texture; u.rk.value = this.rays ? this.rays.k : 0; u.sat.value = g.sat; u.t.value = src; u.b0.value = bl[0][0].texture; u.b1.value = bl[1][0].texture; u.b2.value = bl[2][0].texture; u.ex.value = g.exposure; u.ks.value = ks; u.bl.value = g.bloom; u.vg.value = g.vignette; u.gr.value = g.grain; u.fd.value = g.fade; u.ca.value = g.ca; u.sd.value = (this.frame || 0) % 1000 * 1.37; u.asp.value.set(Math.max(1, w / h) * .8, .8); u.o.value = overlay; u.oa.value = overlay ? 1 : 0; });
    r.setRenderTarget(null);
  }
  render(pose, overlay, N = this.N) { this.begin(); for (let i = 0; i < N; i++) this.sample(i, N, pose); this.finish(overlay); }
  look(pos, at, fov, { aperture, focus } = {}) { this.cam.position.set(...pos); this.cam.up.set(0, 1, 0); this.cam.lookAt(...at); this.cam.fov = fov; const f = new THREE.Vector3(...(focus || at)); const d = new THREE.Vector3(); this.cam.updateMatrixWorld(true); this.cam.getWorldDirection(d); this.lens.focus = Math.max(20, f.sub(this.cam.position).dot(d)); if (aperture !== undefined) this.lens.aperture = aperture; }
}
