// Procedural metals, wood and engraved plates. No image files.
import * as THREE from 'three';
import FONT from './font.js';
export const G = { uFocus: { value: new THREE.Vector3() }, uFocusR: { value: 900 }, uFall: { value: .25 }, uAO: { value: .9 } };
const NOISE = /* glsl */`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
float h1(float x){return fract(sin(x*127.1)*43758.5453);} float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}`;
let seed = 1;
export function metal({ color = 0xc08a48, dark = 0x3a2413, rough = .34, patina = .35, turn = 1, map, bump, roughMap, metalness = 1, wood = false, bumpScale = 1, straight = 0 } = {}) {
  color = new THREE.Color(color); if (!wood) { const l = .3 * color.r + .59 * color.g + .11 * color.b; color.lerp(new THREE.Color(l, l, l), .2); }
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness, map: map || null, bumpMap: bump || null, bumpScale, roughnessMap: roughMap || null });
  m.userData.u = { uSeed: { value: seed++ * 13.7 }, uPat: { value: patina }, uTurn: { value: turn }, uDark: { value: new THREE.Color(dark) }, uGlow: { value: new THREE.Color(0, 0, 0) }, uDim: { value: 1 }, uStraight: { value: straight } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u, G);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vON;varying vec3 vW;varying vec3 vRx;varying vec3 vRy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vON=normal;vW=(modelMatrix*vec4(position,1.)).xyz;vRx=normalMatrix*vec3(1.,0.,0.);vRy=normalMatrix*vec3(0.,1.,0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec3 vON;varying vec3 vW;varying vec3 vRx;varying vec3 vRy;uniform float uSeed,uPat,uTurn,uDim,uFocusR,uFall,uAO,uStraight;uniform vec3 uDark,uGlow,uFocus;' + NOISE)
      .replace('#include <roughnessmap_fragment>', wood ? `#include <roughnessmap_fragment>
        vec3 wo=${wood === 'y' ? 'vO.yxz' : 'vO'};vec3 q=wo*vec3(.02,.16,.16)+uSeed;float ring=n3(q*vec3(1.,2.2,2.2)+1.5*fbm(q));float gr=n3(wo*vec3(.12,3.2,3.2)+uSeed);diffuseColor.rgb*=mix(.45,1.25,ring)*mix(.75,1.1,gr);roughnessFactor=clamp(.42+.25*gr,.2,1.);`
        : `#include <roughnessmap_fragment>
        float big=fbm(vO*.045+uSeed),mid=fbm(vO*.31+uSeed*2.),fin=n3(vO*2.6+uSeed);
        float pat=smoothstep(.34,.80,big*.70+mid*.30)*uPat;
        diffuseColor.rgb=mix(diffuseColor.rgb,uDark,pat*.55)*mix(.95,1.04,fin);
        float edge=smoothstep(.2,.5,abs(vON.z))*(1.-smoothstep(.85,.97,abs(vON.z)));
        roughnessFactor=clamp(roughnessFactor+pat*.22+(mid-.5)*.14+(fin-.5)*.05-edge*.12,.12,.95);`)
      .replace('#include <map_fragment>', '\n#ifdef USE_MAP\n{float ink=texture2D(map,vMapUv).r;diffuseColor.rgb*=mix(vec3(.055,.03,.018),vec3(1.),ink);}\n#endif\n')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${wood ? '' : `{float r=length(vO.xy);float face=smoothstep(.93,.99,abs(vON.z));float g=(n1(r*7.3+uSeed)-.5)+.6*(n1(r*19.+uSeed)-.5);float gs=(n1(vO.y*5.+uSeed+.3*vO.x)-.5);
        vec3 rd=normalize(vec3(vO.xy,0.)+1e-5);vec3 pv=normalize(vRx*rd.x+vRy*rd.y),pt=normalize(vRy);
        vec3 sc=vec3(n3(vO*1.1+uSeed),n3(vO*1.1+uSeed+9.),n3(vO*1.1+uSeed+21.))-.5;
        normal=normalize(normal+face*uTurn*(1.-uStraight)*.052*g*pv+face*uTurn*uStraight*.045*gs*pt+.03*sc);}`}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if NUM_DIR_LIGHT_SHADOWS > 0
        {DirectionalLightShadow d0=directionalLightShadows[0];float dv=getShadow(directionalShadowMap[0],d0.shadowMapSize,1.,d0.shadowBias,d0.shadowRadius,vDirectionalShadowCoord[0]);
        dv=mix(1.,dv,uAO);irradiance*=dv;radiance*=mix(.16,1.,dv);}
        #endif`)
      .replace('#include <opaque_fragment>', `{float d=distance(vW,uFocus);outgoingLight*=mix(uFall,1.,exp(-d*d/(uFocusR*uFocusR)));}outgoingLight=outgoingLight*uDim+uGlow*(.35+.65*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (wood ? 'wood' + wood : 'metal');
  return m;
}
// ---------------------------------------------------------------- engraved plates drawn on canvas
export function strokeText(c, s, x, y, h, ang = 0, { mirror = false, align = 'c' } = {}) {
  const k = h / 6; let w = 0; for (const ch of s) w += ((FONT[ch] || FONT[' '])[0] + 1.5) * k; w -= 1.5 * k;
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(mirror ? -1 : 1, 1); let px = align === 'c' ? -w / 2 : 0;
  c.beginPath();
  for (const ch of s) { const [adv, st] = FONT[ch] || FONT[' ']; for (const l of st) l.forEach((p, i) => { const X = px + p[0] * k, Y = p[1] * k - h / 2; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); px += (adv + 1.5) * k; }
  c.stroke(); c.restore(); return w;
}
// draw(ctx) works in millimetres, y up, over [x0,x1]x[y0,y1]. One shared software canvas is drawn, its red channel is copied
// into a single-channel texture, and the shader uses that one texture for both ink and relief. Capped at 4096 px: never
// use canvas filters or per-plate canvases here, they allocate a full layer per stroke.
let scratch = null;
export function engraved(x0, y0, x1, y1, pxmm, draw, { lw = .42, max = 4096 } = {}) {
  const k = Math.min(pxmm, max / Math.max(x1 - x0, y1 - y0)), W = Math.round((x1 - x0) * k), H = Math.round((y1 - y0) * k);
  scratch ??= document.createElement('canvas'); scratch.width = W; scratch.height = H; const c = scratch.getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.setTransform(W / (x1 - x0), 0, 0, -H / (y1 - y0), -x0 * W / (x1 - x0), y1 * H / (y1 - y0));
  c.strokeStyle = c.fillStyle = '#000'; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; draw(c);
  const src = c.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0, o = (H - 1 - y) * W, q = y * W; x < W; x++) a[o + x] = src[(q + x) * 4];
  scratch.width = scratch.height = 1;
  const t = new THREE.DataTexture(a, W, H, THREE.RedFormat, THREE.UnsignedByteType); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; t.needsUpdate = true;
  return { map: t, bump: t, uv: g => { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[2 * i] = (p.getX(i) - x0) / (x1 - x0); u[2 * i + 1] = (p.getY(i) - y0) / (y1 - y0); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; } };
}
