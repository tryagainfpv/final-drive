// What the crosshair is on: finds the one thing he points at, and draws a line of light around it
import {THREE, Kit} from './gfx.js';
import * as P1 from './props.js';
import * as P2 from './props2.js';
import * as P3 from './scenery.js';
import * as P4 from './heli.js';
import {skinVertex} from './rig.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, V = () => new THREE.Vector3(), IM = new THREE.Matrix4(), M = new THREE.Matrix4(), O = V(), D = V(), P = V(), HIT = V(), BX = new THREE.Box3(), RY = new THREE.Ray(), Q = new THREE.Quaternion(), UP = V().set(0, 1, 0), ONE = V().set(1, 1, 1), DIR = V();
const PR = {...P1, ...P2, ...P3, ...P4};
// what can hold something, in the order it is believed when two stand in the same place
const HOLD = 'safe toolChest crateBox carton footlocker milcrate nightstand dresser dresserOpen wardrobe wardrobeOpen kitchen medCabinet desk fileCab locker iceChest suitcase fridge barfridge register gunRack cage glassCounter counter reception shelfFrame clothesRail roundRack stall palletRack ibc pallet drum bin dumpster bench workbench toolbench pew pulpit altar tackle stove bathCab sink medshelf armoryRack mannequin'.split(' '), RANK = new Map(HOLD.map((n, i) => [n, i])), RIDE = new Set(['truck', 'railCar', 'jeep', 'car']), MOB = new Set(['trunk', 'freight', 'stockbox', 'toolbox', 'bulkrack', 'locker']);
export const holds = f => RANK.has(f) || RIDE.has(f);
// open shelves and racks: the line goes round the whole thing, not round every can on it
const OPEN = new Set(['cage', 'clothesRail', 'roundRack', 'palletRack']), FULL = new Set(['shelfFrame', 'gunRack', 'stall', 'desk', 'counter', 'glassCounter', 'reception', 'fridge', 'pallet', 'mannequin']), hulls = new Map();
const SIZE = {trunk: [1.5, .7, .9], freight: [2.1, 1.7, .5], rack: [1.4, 1.4, .7], fuelrack: [1.2, 1.2, 1], default: [.9, .8, .7]}, geos = new Map(), noise = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const geoOf = (f, q) => { const k = f + '|' + q.map(v => typeof v === 'function' ? 'R' : v).join(); let g = geos.get(k); if (!g) { const K = new Kit(), R = noise(977); PR[f](K, ...q.map(v => typeof v === 'function' ? R : v)); g = K.geo(1); if (!g.boundingBox) g.computeBoundingBox(); geos.set(k, g); } return g; };
export class Glow {
  constructor(R) {
    this.R = R; this.gfx = R.gfx; const gx = this.gfx, u = this.u = {dz: {value: gx.rt.depthTexture}, rs: {value: new THREE.Vector2()}, nr: {value: .15}, fr: {value: 1400}, tl: {value: .07}}; this.sc = new THREE.Scene(); this.on = null; this.a = 0;
    const FS = 'uniform sampler2D dz;uniform vec2 rs;uniform float nr,fr,tl;float L(float d){return nr*fr/(fr-d*(fr-nr));}void main(){float a=L(texture2D(dz,gl_FragCoord.xy/rs).x),b=L(gl_FragCoord.z);if(b>a+tl+b*.012)discard;gl_FragColor=vec4(1.);}';
    this.mat = new THREE.ShaderMaterial({uniforms: u, side: THREE.DoubleSide, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FS}); this.FS = FS; this.skins = new Map();
    this.rt = new THREE.WebGLRenderTarget(4, 4, {format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: false}); const o = this.o = {m: {value: this.rt.texture}, px: {value: new THREE.Vector2()}, c: {value: new THREE.Color()}, k: {value: 0}};
    const ring = [...Array(12)].map((_, i) => `s=max(s,texture2D(m,v+px*vec2(${Math.cos(i * Math.PI / 6).toFixed(4)},${Math.sin(i * Math.PI / 6).toFixed(4)})).x);`).join(''), half = [...Array(6)].map((_, i) => `s=max(s,texture2D(m,v+px*.5*vec2(${Math.cos(i * Math.PI / 3 + .3).toFixed(4)},${Math.sin(i * Math.PI / 3 + .3).toFixed(4)})).x);`).join('');
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({uniforms: o, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D m;uniform vec2 px;uniform vec3 c;uniform float k;void main(){float i=texture2D(m,v).x,s=0.;${ring}${half}float a=max(s-i,0.)*k+i*.1*k;if(a<.01)discard;gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}`})); q.frustumCulled = false; this.ps = new THREE.Scene(); this.ps.add(q); this.pc = new THREE.Camera(); gx.glow = this;
  }
  free() { if (this.gfx.glow === this) this.gfx.glow = null; this.rt.dispose(); this.mat.dispose(); for (const m of this.skins.values()) m.dispose(); }
  // ---------- which thing a box belongs to ----------
  index() { const W = this.R.W, C = this.cells = new Map(), put = t => { const k = Math.floor(t.x / 6) * 4096 + Math.floor(t.z / 6), c = C.get(k); c ? c.push(t) : C.set(k, [t]); }; for (const t of W.things || []) put(t); for (const n in W.scat) { const f = n.split('|')[0]; if (holds(f)) for (const o of W.scat[n].list) put({f, x: o.x, y: o.y, z: o.z, m: o.m, geo: W.scat[n].hi.geometry}); } }
  shape(b) {
    if (b.glow) return b.glow; if (!this.cells) this.index(); const w = this.R.W.wrecks.find(w => w.box === b); if (w) return b.glow = {mesh: w.m, geo: w.m.geometry, far: 1.9}; let best = null, s = 9; const L = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) L.push(...this.cells.get((Math.floor(b.x / 6) + i) * 4096 + Math.floor(b.z / 6) + j) || []);
    for (const t of L) { const ride = RIDE.has(t.f); if (ride && !MOB.has(b.kind)) continue; if (Math.abs(t.y - b.y) > 2.6) continue; const e = this.made(t), bb = e.geo.boundingBox || (e.geo.computeBoundingBox(), e.geo.boundingBox); P.set(b.x, t.y + .01, b.z).applyMatrix4(IM.copy(e.m).invert()); const d = Math.hypot(Math.max(bb.min.x - P.x, P.x - bb.max.x, 0), Math.max(bb.min.z - P.z, P.z - bb.max.z, 0)), y0 = t.y + bb.min.y - b.y, y1 = t.y + bb.max.y - b.y; if (d > (ride ? 1.3 : .75) || y0 > .5 || y1 < -1.25) continue; const q = d * 2 + (ride ? 1 : RANK.get(t.f) * .012) + Math.hypot(t.x - b.x, t.z - b.z) * .15; if (q < s) { s = q; best = {...e, far: ride ? 2 : 0, f: t.f}; } }
    if (!best) { const z = SIZE[b.kind] || SIZE.default, g = new THREE.BoxGeometry(...z).translate(0, z[1] / 2, 0); g.computeBoundingBox(); best = {geo: g, m: new THREE.Matrix4().setPosition(b.x, this.R.W.floor(b.x, b.z, b.y), b.z), guess: 1}; } return b.glow = best;
  }
  made(t) { if (!t.geo) { t.geo = t.soup ? this.soup(t.soup) : geoOf(t.f, t.q); } if (!t.m) t.m = new THREE.Matrix4().compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(UP, t.a), ONE); else if (!t.m.isMatrix4) t.m = new THREE.Matrix4().fromArray(t.m); return {geo: t.geo, m: t.m}; }
  soup(a) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeBoundingBox(); return g; }
  // the rig of a body on the ground
  actor(b) { const o = b.o; return o && (o.man ? {a: o.man.a, c: o.man.c, row: o.man.a.row, look: o.man.look} : o.a && !o.stale ? {a: o.a, c: this.R.H.c, row: o.row, look: o.look} : null); }
  // ---------- the crosshair ----------
  // the box he points at, if it is within reach
  pick(reach = 2.5) {
    const R = this.R, W = R.W, c = R.gfx.cam, p = R.p; O.copy(c.position); c.getWorldDirection(DIR); const back = Math.hypot(O.x - p.x, O.z - p.z) + 3.4, e = W.ray(O, DIR, back + 2, true, true); let b = null, s = 1e9;
    for (const q of W.boxes) {
      if (q.gone || q.kind === 'rv' || (q.pile || q.loose) && !q.g.items.length) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > reach + 1.8 || q.y - p.y > 2 || p.y - q.y > 1.5) continue; let t = null;
      if (q.body) { if (d > reach) continue; const a = this.actor(q); if (a) for (const n of ['hips', 'chest', 'head', 'shinL', 'shinR', 'handL', 'handR']) { a.a.rig.point(n, 0, 0, 0, P); const u = P.sub(O).dot(DIR); if (u < .2) continue; const l = P.addScaledVector(DIR, -u).length(); if (l < .3 && (t === null || u < t)) t = u; } }
      else if (q.loose || q.pile) { if (d > reach) continue; P.set(q.x, q.y - .18, q.z).sub(O); const u = P.dot(DIR); if (u > .2 && P.addScaledVector(DIR, -u).length() < (q.loose ? .26 : .48)) t = u - .2; }
      else { const g = this.shape(q); if (!g.far && !g.guess && d > reach + .9) continue; const m = g.mesh ? (g.mesh.updateMatrixWorld(), g.mesh.matrixWorld) : g.m; IM.copy(m).invert(); RY.origin.copy(O).applyMatrix4(IM); RY.direction.copy(DIR).transformDirection(IM); BX.copy(g.geo.boundingBox || (g.geo.computeBoundingBox(), g.geo.boundingBox)).expandByScalar(.05); if (BX.containsPoint(RY.origin)) continue; if (RY.intersectBox(BX, HIT)) { const h = HIT.applyMatrix4(m); t = h.distanceTo(O); if (g.far && Math.hypot(h.x - q.x, h.z - q.z) > g.far || Math.hypot(h.x - p.x, h.z - p.z) > reach - .2 || t < .2) t = null; } }
      if (t === null || t > e + .1 && !this.own(q, e, t)) continue; const v = t - (q.loose || q.pile ? .25 : 0) + (q.g && !q.g.items.length || q.per && q.bare ? .3 : 0); if (v < s) { s = v; b = q; }
    } return b;
  }
  // the ray ran into something first. Fine if that is the block around this very thing, but not if it is a wall before it
  own(q, e, t) { if (t > e + 1) return false; const W = this.R.W, ex = O.x + DIR.x * (e + .03), ez = O.z + DIR.z * (e + .03); if (q.body || q.loose || q.pile) return t < e + .5 && Math.abs(DIR.y) > .15 && O.y + DIR.y * e < q.y + .25; const g = this.shape(q); if (g.mesh) return true; const c = HIT; g.geo.boundingBox.getCenter(c).applyMatrix4(g.m); const ey = O.y + DIR.y * (e + .03), big = s => s.o ? s.o.a * s.o.b > 5 : !s.r && (s.x1 - s.x0) * (s.z1 - s.z0) > 20; let n = null, d = .1; for (const s of W.near(ex, ez, .2)) { if (s.pass || s.y1 < ey - .1 || s.y0 > ey + .1) continue; const l = W.off2(s, ex, ez); if (l < d) { d = l; n = s; } } return !!n && !big(n) && W.off2(n, c.x, c.z) <= .03; }
  // ---------- the line ----------
  show(b, lock) {
    if (!b) { this.on = null; return; } this.o.c.value.set(lock ? '#ffa64d' : '#fff0b0'); const a = b.body && this.actor(b), k = a ? a.look.m.join() + a.row : b.pile ? b.pk || b.pile.children.length : 1; if (this.on === b && this.key === k) return; this.on = b; this.key = k; this.a = 0; for (const m of [...this.sc.children]) { this.sc.remove(m); if (m.own) m.geometry.dispose(); }
    this.u.tl.value = .07; const add = (g, m, mat = this.mat) => { const q = new THREE.Mesh(g, mat); q.matrixAutoUpdate = false; q.frustumCulled = false; if (m) q.matrix.copy(m); this.sc.add(q); return q; };
    if (a) { let mt = this.skins.get(a.c); if (!mt) { mt = new THREE.ShaderMaterial({uniforms: {...this.u, bt: {value: a.c.tex}}, side: THREE.DoubleSide, depthTest: false, depthWrite: false, vertexShader: skinVertex, fragmentShader: this.FS}); this.skins.set(a.c, mt); } const id = new THREE.InstancedBufferAttribute(new Float32Array([a.row]), 1); for (const n of a.look.m) { const l = a.c.layers[n + 'hi'] || a.c.layers[n]; if (!l) continue; const g = new THREE.InstancedBufferGeometry(); g.index = l.g.index; for (const s in l.g.attributes) if (s !== 'aI') g.setAttribute(s, l.g.attributes[s]); g.setAttribute('aI', id); g.instanceCount = 1; add(g, null, mt); } }
    else if (b.mech && b.mech.body) b.mech.body.root.traverse(m => { if (m.part && m.visible) add(m.geometry, m.matrixWorld).of = m; });
    else if (b.pile) { b.pile.updateMatrixWorld(true); b.pile.traverse(m => { if (m.isMesh && !m.isInstancedMesh) { const q = add(m.geometry, m.matrixWorld); q.of = m; } }); }
    else if (!b.loose) { const g = this.shape(b); let G = g.geo; if (OPEN.has(g.f)) { G = hulls.get(g.geo); if (!G) { const z = g.geo.boundingBox.getSize(V()), c = g.geo.boundingBox.getCenter(V()); G = new THREE.BoxGeometry(z.x, z.y, z.z).translate(c.x, c.y, c.z); hulls.set(g.geo, G); } } this.u.tl.value = G !== g.geo || FULL.has(g.f) ? .7 : .07; const q = add(G, g.mesh ? g.mesh.matrixWorld : g.m); q.of = g.mesh; }
  }
  draw(r, cam) {
    if (!this.on || !this.sc.children.length) return; this.a = Math.min(1, this.a + .14); const s = this.gfx.rt; if (this.rt.width !== s.width || this.rt.height !== s.height) this.rt.setSize(s.width, s.height); this.u.dz.value = s.depthTexture; this.u.rs.value.set(s.width, s.height); this.u.nr.value = cam.near; this.u.fr.value = cam.far; const w = Math.max(1.7, s.height / 1080 * 3.3); this.o.px.value.set(w / s.width, w / s.height); this.o.k.value = this.a * .95; for (const m of this.sc.children) if (m.of) m.matrix.copy(m.of.matrixWorld);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.sc, cam); r.setRenderTarget(null); const ac = r.autoClear; r.autoClear = false; r.render(this.ps, this.pc); r.autoClear = ac;
  }
}
