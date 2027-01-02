// Skeletons, poses and skinned crowds. Every person and every piece of gear shares one bone layout,
// so a backpack or vest is just another skin drawn with the wearer's bones.
import {THREE, toon} from './gfx.js';
export const PEOPLE = {};                                            // name -> {J, hand, hi, lo}
export let BONES = [];
const PAR = {spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', clavL: 'chest', uarmL: 'clavL', farmL: 'uarmL', handL: 'farmL', clavR: 'chest', uarmR: 'clavR', farmR: 'uarmR', handR: 'farmR', thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', pack: 'chest'};
const raw = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
function unpack(m) {
  const q = new Uint16Array(raw(m.p)), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) P[i] = q[i] * m.sc + m.lo[i % 3]; const A = (a, n, norm) => new THREE.BufferAttribute(a, n, norm), g = new THREE.InstancedBufferGeometry(), F = new Float32Array(q.length), K = new Float32Array(m.n), col = new THREE.Color(); let v = 0;
  for (const [n, c, k] of m.tab) { col.set(c); for (let e = v + n; v < e; v++) { F[v * 3] = col.r; F[v * 3 + 1] = col.g; F[v * 3 + 2] = col.b; K[v] = k; } }
  g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(new Int8Array(raw(m.m)), 3, true)); g.setAttribute('color', A(F, 3)); g.setAttribute('aK', A(K, 1)); g.setAttribute('aJ', A(new Uint8Array(raw(m.j)), 4)); g.setAttribute('aW', A(new Uint8Array(raw(m.w)), 4, true)); g.setIndex(A(m.n < 65536 ? new Uint16Array(raw(m.i)) : new Uint32Array(raw(m.i)), 1)); return g;
}
// Skin that lies under cloth is never drawn: bodies and clothes bend a little differently, so in a long stride it would come through. Everything above (or for the chest below) the line goes
const UNDER = {boxers: [.755, 9], shorts: [.575, 9], legsTorn: [.76, 9], chest: [-9, .992]};
function strip(g, r) { if (!g || !r) return g; const K = g.attributes.aK, p = g.attributes.position, I = g.index.array, o = [], hid = i => Math.floor((K.getX(i) + .5) % 200 / 20) === 3 && p.getY(i) > r[0] && p.getY(i) < r[1]; for (let i = 0; i < I.length; i += 3) if (!(hid(I[i]) && hid(I[i + 1]) && hid(I[i + 2]))) o.push(I[i], I[i + 1], I[i + 2]); g.setIndex(new THREE.BufferAttribute(new I.constructor(o), 1)); return g; }
// the night vision helmet with its goggles down: both tubes swing forward in front of the eyes, on an arm from the mount
function lowered(g) {
  const A = g.attributes, n = A.position.count, B = [[0, 1.752, .15, .011, .056, .008], [0, 1.7, .158, .036, .008, .012]], bx = B.map(b => new THREE.BoxGeometry(b[3] * 2, b[4] * 2, b[5] * 2).translate(b[0], b[1], b[2])), more = bx.reduce((s, b) => s + b.attributes.position.count, 0), q = new THREE.InstancedBufferGeometry(), c = new THREE.Color('#2a2c31'), I = [...g.index.array];
  for (const k of ['position', 'normal', 'color', 'aK', 'aJ', 'aW']) { const a = A[k], s = a.itemSize, o = new a.array.constructor((n + more) * s); o.set(a.array.subarray(0, n * s)); q.setAttribute(k, new THREE.BufferAttribute(o, s, a.normalized)); } const P = q.attributes.position, M = q.attributes.normal, K = A.aK;
  for (let i = 0; i < n; i++) { const t = Math.round(K.getX(i)) % 20; if (t !== 9 && t !== 10) continue; const y = P.getY(i), z = P.getZ(i), u = M.getY(i), w = M.getZ(i); P.setY(i, 1.683 - (z - .147)); P.setZ(i, .116 + (y - 1.769)); M.setY(i, -w); M.setZ(i, u); }
  let v = n; for (const b of bx) { const p = b.attributes.position, m = b.attributes.normal; for (const i of b.index.array) I.push(v + i); for (let i = 0; i < p.count; i++, v++) { P.setXYZ(v, p.getX(i), p.getY(i), p.getZ(i)); M.setXYZ(v, m.getX(i), m.getY(i), m.getZ(i)); q.attributes.color.setXYZ(v, c.r, c.g, c.b); q.attributes.aK.setX(v, 0); q.attributes.aJ.setXYZW(v, 4, 0, 0, 0); q.attributes.aW.setXYZW(v, 1, 0, 0, 0); } }
  q.setIndex(new THREE.BufferAttribute(new g.index.array.constructor(I), 1)); return q;
}
export async function loadPeople(url = 'assets/people.json' + new URL(import.meta.url).search) { const d = await (await fetch(url)).json(); BONES = d.bones; for (const n in d.m) { const m = d.m[n]; PEOPLE[n] = {J: m.J, hand: m.hand, hi: strip(unpack(m.hi), UNDER[n]), lo: m.lo && strip(unpack(m.lo), UNDER[n])}; } const h = PEOPLE.nvg; if (h) PEOPLE.nvgd = {J: h.J, hand: h.hand, hi: lowered(h.hi), lo: h.lo && lowered(h.lo)}; }

// ---------- drawing ----------
const NB = 20, TW = NB * 3 + 10, HEAD = `attribute vec4 aJ,aW;attribute float aK,aI;uniform highp sampler2D bt;varying vec3 vR;varying vec4 vT,vX;varying float vK,vG;
  vec4 tx(int c){return texelFetch(bt,ivec2(c,int(aI+.5)),0);}
  mat4 bm(float b){int x=int(b+.5)*3;vec4 p=tx(x),q=tx(x+1),r=tx(x+2);return mat4(p.x,q.x,r.x,0.,p.y,q.y,r.y,0.,p.z,q.z,r.z,0.,p.w,q.w,r.w,1.);}`,
  NRM = `mat4 sk=bm(aJ.x)*aW.x+bm(aJ.y)*aW.y+bm(aJ.z)*aW.z+bm(aJ.w)*aW.w;vX=tx(${NB * 3 + 8});vec3 objectNormal=mat3(sk)*normal;`, POS = `vec3 q0=position;float ks=mod(aK+.1,20.);vec3 od;{float ax=abs(q0.x);vec3 A=vec3(.178,1.42,-.012),D=vec3(.178,-.214,-.01);vec3 Q=vec3(ax,q0.yz);float u=clamp(dot(Q-A,D)/dot(D,D),0.,1.);vec3 ar=Q-A-D*u;ar/=max(length(ar),.02);vec3 to=vec3(ax*.55,max(0.,q0.y-1.38)*1.1,q0.z);to/=max(length(to),.02);od=mix(to,ar,smoothstep(.17,.23,ax));od.x*=q0.x<0.?-1.:1.;}if(ks>7.&&ks<8.)q0+=od*vX.x;float ak=mod(aK+.5,200.),va=floor((aK+.5)/200.);vec4 g4=tx(${NB * 3 + 9});if(ak>120.&&ak<140.||va>4.5&&va<5.5||va>7.5)q0+=od*vX.y;if(ak>60.&&ak<80.&&abs(q0.x)>.13&&abs(q0.x)<mod(g4.y,10.))q0-=normal*.016;vec3 transformed=(sk*vec4(q0,1.)).xyz;if(va>.5){float hs=position.x>0.?g4.z:g4.w,fl=floor(g4.y/10.);bool nb=mod(fl,2.)>.5,it=mod(floor(fl/2.),2.)>.5,lt=fl>3.5;if(va<1.5?abs(hs-1.)>.5:va<2.5?hs>.5:va>6.5&&va<7.5?hs<1.5:va<3.5?nb:va<4.5?it:va>5.5&&va<6.5&&lt||va>7.5&&(it||lt))transformed=vec3(0.,-50.,0.);}`,
  VAR = `vR=position;vK=floor(mod(aK+.5,20.));{int sl=int(floor(ak/20.));vT=sl>0?tx(${NB * 3 - 1}+sl):vec4(1.,1.,1.,-1.);}vG=tx(${NB * 3 + 9}).x;`,
  FR = `uniform float hot;varying vec3 vR;varying vec4 vT,vX;varying float vK,vG;
  float hh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
  COL = `#include <color_fragment>
  float faceA=0.;
  int K=int(vK+.5),Q=int(vT.w+.5);vec3 C=diffuseColor.rgb*vT.rgb;float nb=n3(vR*41.+3.),na=n3(vR*13.+vX.z*7.);
  if(Q>0&&(K==12||K==4||K==5))K=Q==1?4:Q==2?5:Q==5?11:Q==9?9:12;
  vec2 uw=vec2(atan(vR.x,abs(vR.z)+.02)*.145,vR.y);if(vR.y>1.52){vec3 fn=abs(cross(dFdx(vR),dFdy(vR)));uw=(fn.y>max(fn.x,fn.z)?vec2(vR.x,vR.z):fn.x>fn.z?vec2(vR.z,vR.y):vec2(vR.x,vR.y))*1.7;}if(vR.y<.95)uw.x=vR.x+vR.z*.8;if(abs(vR.x)>.2&&vR.y>.8&&vR.y<1.45){float ap=(abs(vR.x)-.178)*.766+(vR.y-1.42)*.64;uw=vec2(atan(vR.z+.012,ap)*.062,vR.y*.766-abs(vR.x)*.64);}
  if(K==4){vec2 g=uw/.052;vec2 s=step(.5,fract(g));C*=mix(1.,.50,s.x*.62)*mix(1.,.50,s.y*.62);vec2 t=abs(fract(g+.25)-.5);C=mix(C,C*.45,step(.46,max(t.x,t.y))*.7);}
  if(K==5){float d=n3(vR*vec3(17.,7.,17.)+n3(vR*30.)*.9);C=mix(C,C*1.13+.004,smoothstep(.60,.63,d));C=mix(C,C*.89,smoothstep(.64,.67,n3(vR*vec3(12.,6.,12.)+9.+nb*.5)));}
  if(K==14){C=mix(C,C*vec3(.84,.77,.71),smoothstep(.60,.66,n3(vR*vec3(19.,12.,19.)+vX.z*5.+nb*.6))*vG);}
  if(K==11){C=mix(C,C*1.1+.002,smoothstep(.655,.675,n3(vR*vec3(17.,10.,17.)+nb*.9)));C=mix(C,C*.76,smoothstep(.62,.65,n3(vR*8.+4.)));}
  if(K==12){if(Q==3){vec3 p=vR*vec3(11.,14.,11.);float a=n3(p+nb*.5),b=n3(p*1.1+19.+nb*.5),c=n3(p*1.3+37.);C=mix(C,C*vec3(.52,.50,.42),step(.55,a));C=mix(C,C*vec3(1.45,1.32,1.05)+.01,step(.6,b));C=mix(C,vec3(.035,.035,.03),step(.68,c));}
    if(Q==8){vec3 p=floor(vR/.0135)*.0135*vec3(12.,15.,12.);float a=n3(p),b=n3(p*1.3+19.);C=mix(C,C*vec3(.58,.55,.48),step(.56,a));C=mix(C,C*1.42+.01,step(.62,b));}
    if(Q==4)C=mix(C,vec3(.82,.79,.70),step(.5,fract(uw.y/.058)));if(Q==7)C=mix(C,C*1.8+.03,step(.86,fract(uw.x/.03)));
    if(Q==6){vec2 g=uw/.075;g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),f=fract(g)-.5+(vec2(hh(vec3(i,1.)),hh(vec3(i,5.)))-.5)*.3;float a=atan(f.y,f.x)*2.5+hh(vec3(i,3.))*6.,r=length(f);float pt=step(r,.20+.13*abs(cos(a)));C=mix(C,hh(vec3(i,7.))>.5?vec3(.93,.80,.52):vec3(.90,.32,.26),pt);C=mix(C,vec3(.95,.75,.15),step(r,.07));C=mix(C,C*.55,step(.72,n3(vec3(vR.xy*22.,vR.z*9.)))*(1.-pt));}
    float d=n3(vR*vec3(15.,9.,15.)+nb*.8);C=mix(C,C*.86,smoothstep(.62,.65,d));C=mix(C,C*1.10,smoothstep(.68,.71,n3(vR*vec3(12.,7.,12.)+2.+nb*.6)));}
  if(K==13||K==9)C=mix(C,C*.8,smoothstep(.66,.69,nb*.4+na*.6));
  if(vT.w>-.5&&K!=14)C=mix(C,C*vec3(.55,.47,.40),smoothstep(.60,.64,n3(vR*vec3(10.,6.,10.)+vX.z*9.+nb*.8))*vG*.75);
  C=mix(C,vec3(.03,.025,.03),vX.w*(.55+.4*step(.5,na)));diffuseColor.rgb=C;`,
  END = `#include <opaque_fragment>
  {vec3 V=normalize(vViewPosition);
  #if NUM_DIR_LIGHTS>0
  vec3 L=directionalLights[0].direction;float s=dot(normal,normalize(L+V));if(K==9)gl_FragColor.rgb+=directionalLights[0].color*(C*.30+.03)*smoothstep(.955,.96,s);if(K==11)gl_FragColor.rgb+=directionalLights[0].color*(C*.24+.008)*smoothstep(.98,.985,s);if(K==13)gl_FragColor.rgb+=directionalLights[0].color*.09*smoothstep(.90,.91,s);
  float r=1.-max(dot(normal,V),0.);gl_FragColor.rgb+=C*directionalLights[0].color*.16*smoothstep(.70,.73,r)*step(-.15,dot(normal,L));
  #endif
  if(K==14)faceA=1.;
  if(K==10)gl_FragColor.rgb=diffuseColor.rgb*1.15;if(vX.z<0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.86,.74),.42);if(hot>.5)gl_FragColor.rgb=vec3(2.7+.9*dot(normal,V)+.25*C.r);}`;
// the same bodies as a flat shape, for the line around what you point at
export const skinVertex = `#include <common>\n${HEAD}\nvoid main(){${NRM}${POS}gl_Position=projectionMatrix*viewMatrix*vec4(transformed,1.);}`;
// seen through a thermal sight, everybody glows
export const HOT = {value: 0};
function skinPatch(tex) {
  const p = s => { s.uniforms.bt = {value: tex}; s.uniforms.hot = HOT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <beginnormal_vertex>', NRM).replace('#include <begin_vertex>', POS + VAR); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#define SOFTSHADE\n#include <common>\n' + FR).replace('#include <color_fragment>', COL).replace('#include <opaque_fragment>', END).replace('* .5 + .5, 0., 1.);', '* .5 + .5, 0., 1.);if(faceA>.5)gl_FragColor.a=mix(.62,gl_FragColor.a,.5);'); }; p.key = 'skin'; return p;
}
export class Crowd {
  constructor(scene, max, both) {
    this.max = max; this.a = new Float32Array(TW * 4 * max); this.tex = new THREE.DataTexture(this.a, TW, max, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.tex.needsUpdate = true; this.scene = scene; this.layers = {};
    this.mat = toon({vertexColors: true, side: both ? THREE.DoubleSide : THREE.FrontSide}, 1, skinPatch(this.tex)); this.dep = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); const tex = this.tex; this.dep.onBeforeCompile = s => { s.uniforms.bt = {value: tex}; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <begin_vertex>', NRM + POS); }; this.dep.customProgramCacheKey = () => 'skindepth';
  }
  layer(key, geo, shadow = true) { let l = this.layers[key]; if (l) return l; const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const ids = new THREE.InstancedBufferAttribute(new Float32Array(this.max), 1); ids.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', ids); g.instanceCount = 0; const m = new THREE.Mesh(g, this.mat); m.customDepthMaterial = this.dep; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.visible = false; this.scene.add(m); return this.layers[key] = {m, g, ids, n: 0}; }
  begin() { for (const k in this.layers) this.layers[k].n = 0; }
  put(l, row) { l.ids.array[l.n++] = row; }
  end() { this.tex.needsUpdate = true; for (const k in this.layers) { const l = this.layers[k]; l.g.instanceCount = l.n; l.m.visible = l.n > 0; l.ids.needsUpdate = true; } }
  // t: {A top, B trousers, C skin, D hat, E mask, F armor, G pack, H gloves: [r, g, b, pattern]}. x: strap offset, seed (below 0 flashes white), burnt, grime
  tint(row, t, x = 0, seed = 0, burn = 0, grime = 0, bulk = 0, sleeve = 0, gl = 0, gr = 0) { const A = this.a, o = (row * TW + NB * 3) * 4; for (let i = 0; i < 8; i++) { const c = t['ABCDEFGH'[i]]; if (c) A.set(c, o + i * 4); } const e = o + 32; A[e] = x; A[e + 1] = bulk; A[e + 2] = seed; A[e + 3] = burn; A[e + 4] = grime; A[e + 5] = sleeve; A[e + 6] = gl; A[e + 7] = gr; }
}
const L3 = new THREE.Color(); export const PAT = {plaid: 1, denim: 2, camo: 3, stripe: 4, leather: 5, floral: 6, pin: 7, digital: 8, gloss: 9};
export const lin = (h, p = 0) => { L3.set(h); return [L3.r, L3.g, L3.b, PAT[p] || 0]; };

// ---------- skeleton ----------
const v = () => new THREE.Vector3(), q0 = new THREE.Quaternion(), e0 = new THREE.Euler(), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), A = v(), Bv = v(), Cv = v(), Dv = v(), S = v(), T = v(), El = v(), ONE = new THREE.Vector3(1, 1, 1), X = v(), Y = v(), Z = v();
const basis = (m, d, p) => { X.copy(d).normalize(); Y.copy(p).addScaledVector(X, -p.dot(X)); if (Y.lengthSq() < 1e-8) Y.set(0, 0, 1).addScaledVector(X, -X.z); Y.normalize(); Z.crossVectors(X, Y); return m.makeBasis(X, Y, Z); };
export class Rig {
  constructor(p) {
    const J = p.J, f = (n, s) => { const k = n.replace(/[LR]$/, ''), a = J[k]; return new THREE.Vector3(n.endsWith('R') ? -a[0] : a[0], a[1], a[2]); }; this.names = BONES; this.id = Object.fromEntries(BONES.map((n, i) => [n, i])); this.par = BONES.map(n => n === 'hips' ? -1 : this.id[PAR[n]]); this.J = BONES.map(f); this.G = BONES.map(() => new THREE.Matrix4()); this.off = BONES.map((n, i) => this.par[i] < 0 ? this.J[i].clone() : this.J[i].clone().sub(this.J[this.par[i]])); this.r = {};
    this.root = new THREE.Matrix4(); this.arms = {}; for (const [s, m] of [['L', 1], ['R', -1]]) { const M = a => new THREE.Vector3(a[0] * m, a[1], a[2]), u = this.J[this.id['uarm' + s]], e = this.J[this.id['farm' + s]], h = this.J[this.id['hand' + s]], pole = new THREE.Vector3(0, -.3, -1), a = this.arms[s] = {m, l1: e.distanceTo(u), l2: h.distanceTo(e), hs: p.hand.s, d: M(p.hand.d), t: M(p.hand.t), n: M(p.hand.n)}; a.u0 = basis(new THREE.Matrix4(), e.clone().sub(u), pole).invert(); a.f0 = basis(new THREE.Matrix4(), h.clone().sub(e), pole).invert(); a.h0 = basis(new THREE.Matrix4(), a.d, a.t).invert(); }
    this.leg = this.J[this.id.thighL].y; const fw = new THREE.Vector3(0, 0, 1); this.legs2 = {}; for (const [s, m] of [['L', 1], ['R', -1]]) { const t = this.J[this.id['thigh' + s]], k = this.J[this.id['shin' + s]], a = this.J[this.id['foot' + s]]; this.legs2[s] = {m, l1: k.distanceTo(t), l2: a.distanceTo(k), u0: basis(new THREE.Matrix4(), k.clone().sub(t), fw).invert(), f0: basis(new THREE.Matrix4(), a.clone().sub(k), fw).invert(), ay: a.y}; }
  }
  // rot: {bone: [x,y,z]}. drop: hips offset [x,y,z]. hands: {L|R: {p: grip point, d, t, pole, w: true if p is the wrist}} all in body space
  // feet, when given: {L|R: {p: ankle, yaw, pitch}} in body space. The knees then bend to suit
  solve(rot, drop, hands, packZ = 0, feet = null) {
    const G = this.G, id = this.id; for (let i = 0; i < BONES.length; i++) { const n = BONES[i]; if (/^(uarm|farm|hand)/.test(n) || feet && /^(thigh|shin|foot)/.test(n)) continue; const r = rot[n], o = this.off[i]; if (r) q0.setFromEuler(e0.set(r[0], r[1] || 0, r[2] || 0, 'YXZ')); else q0.identity(); A.copy(o); if (i === 0) { A.x += drop[0]; A.y += drop[1]; A.z += drop[2]; } if (n === 'pack') A.z -= packZ; m0.compose(A, q0, ONE); if (this.par[i] < 0) G[i].copy(m0); else G[i].multiplyMatrices(G[this.par[i]], m0); }
    if (feet) for (const s of ['L', 'R']) { const a = this.legs2[s], h = feet[s], it = id['thigh' + s], is = id['shin' + s], ia = id['foot' + s]; S.copy(this.off[it]).applyMatrix4(G[id.hips]); T.copy(h.p); A.copy(T).sub(S); let d = A.length(); const mx = (a.l1 + a.l2) * .998, mn = (a.l1 + a.l2) * .32; const e = Math.max(mn, Math.min(mx, d)); A.multiplyScalar(e / (d || 1)); d = e; T.copy(S).add(A); A.divideScalar(d); h.pole ? Bv.copy(h.pole) : Bv.set(Math.sin(h.yaw) + a.m * .06, .12, Math.cos(h.yaw)); this.bend(A, Bv, d, a.l1, a.l2, S, T, it, is, a.u0, a.f0); m0.makeRotationFromEuler(e0.set(h.pitch || 0, h.yaw, 0, 'YXZ')); G[ia].copy(m0).setPosition(T); }
    for (const s of ['L', 'R']) { const a = this.arms[s], h = hands[s], cl = id['clav' + s], iu = id['uarm' + s], ie = id['farm' + s], ih = id['hand' + s]; S.copy(this.off[iu]).applyMatrix4(G[cl]); T.copy(h.p); if (h.d) { basis(m1, h.d, h.t); if (!h.w) { X.setFromMatrixColumn(m1, 0); Y.setFromMatrixColumn(m1, 1); Z.crossVectors(Y, X).multiplyScalar(-a.m); T.addScaledVector(X, -.078 * a.hs).addScaledVector(Z, -.026 * a.hs); } }
      A.copy(T).sub(S); let d = A.length(); const mx = (a.l1 + a.l2) * .997; if (d > mx) { A.multiplyScalar(mx / d); d = mx; T.copy(S).add(A); } A.divideScalar(d || 1); const c = (a.l1 * a.l1 + d * d - a.l2 * a.l2) / (2 * d || 1), r = Math.sqrt(Math.max(1e-6, a.l1 * a.l1 - c * c)); Bv.copy(h.pole).addScaledVector(A, -h.pole.dot(A)).normalize(); El.copy(S).addScaledVector(A, c).addScaledVector(Bv, r);
      Cv.copy(El).sub(S); G[iu].multiplyMatrices(basis(m0, Cv, Bv), a.u0).setPosition(S); Dv.copy(T).sub(El); G[ie].multiplyMatrices(basis(m0, Dv, Bv), a.f0).setPosition(El); if (h.d) G[ih].multiplyMatrices(m1.copy(basis(m0, h.d, h.t)), a.h0).setPosition(T); else { G[ih].copy(G[ie]).setPosition(T); if (h.r) { m0.makeRotationFromEuler(e0.set(...h.r)); m1.copy(G[ih]).setPosition(0, 0, 0); G[ih].multiplyMatrices(m1, m0).setPosition(T); } } }
  }
  // two bones from S to T with the joint pushed toward the pole
  bend(dir, pole, d, l1, l2, S, T, i1, i2, u0, f0) { const G = this.G, c = (l1 * l1 + d * d - l2 * l2) / (2 * d || 1), r = Math.sqrt(Math.max(1e-6, l1 * l1 - c * c)); Bv.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (Bv.lengthSq() < 1e-8) Bv.set(0, 0, 1); Bv.normalize(); El.copy(S).addScaledVector(dir, c).addScaledVector(Bv, r); Cv.copy(El).sub(S); G[i1].multiplyMatrices(basis(m0, Cv, Bv), u0).setPosition(S); Dv.copy(T).sub(El); G[i2].multiplyMatrices(basis(m0, Dv, Bv), f0).setPosition(El); }
  // straight from three joints, for a body that has gone limp
  limb(S0, E0, T0, pole, i1, i2, u0, f0) { Cv.copy(E0).sub(S0); Dv.copy(T0).sub(E0); this.G[i1].multiplyMatrices(basis(m0, Cv, pole), u0).setPosition(S0); this.G[i2].multiplyMatrices(basis(m0, Dv, pole), f0).setPosition(E0); }
  write(A2, row) { const R = this.root; for (let i = 0; i < BONES.length; i++) { const j = this.J[i]; m0.multiplyMatrices(R, this.G[i]); const e = m0.elements, o = (row * TW + i * 3) * 4; for (let k = 0; k < 3; k++) { const a = e[k], b = e[4 + k], c = e[8 + k]; A2[o + k * 4] = a; A2[o + k * 4 + 1] = b; A2[o + k * 4 + 2] = c; A2[o + k * 4 + 3] = e[12 + k] - a * j.x - b * j.y - c * j.z; } } }
  point(bone, x, y, z, out) { return out.set(x, y, z).applyMatrix4(this.G[this.id[bone]]).applyMatrix4(this.root); }
  // steps with real knees. ph phase, a stride 0..1, run 0..1, crouch 0..1, side strafe -1..1. Returns hip drop
  legs(rot, ph, a, run, crouch, side = 0, back = 1) { const k = crouch * .95; for (const [s, m] of [['L', 1], ['R', -1]]) { const p = ph + (m > 0 ? 0 : Math.PI), sw = Math.sin(p) * a * (.5 + run * .24) * back, lift = Math.max(0, Math.cos(p)) * a; rot['thigh' + s] = [-sw - lift * (.22 + run * .55) - k * .95, 0, side * Math.sin(p) * a * .35 + m * .045 + m * crouch * .08]; const kn = .06 + lift * (.75 + run * .75) + Math.max(0, -Math.sin(p) * back) * a * run * .7 + Math.max(0, Math.sin(p) * back) * a * run * .5 + k * 1.75; rot['shin' + s] = [kn, 0, 0]; rot['foot' + s] = [-(rot['thigh' + s][0] + kn) * (.85 - lift * .35) + (sw < 0 ? -sw * .25 : 0), 0, -m * .045]; } return -crouch * .27 - a * (.018 + run * .03) + Math.abs(Math.cos(ph)) * a * (.03 + run * .05) - .004; }
}
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
