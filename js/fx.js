// Chunky particles, tracers, fires, lightning. Pools only, nothing is created while playing.
import {THREE, Kit, toon, soft} from './gfx.js';
import {Blaze} from './blaze.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
// these colours mean fire: a puff of them starts hot and ends as smoke
const HOT = {'#ffc93c': 1.15, '#ff8a3a': 1, '#ef6a3a': .9, '#fff3c0': 1.3, '#ffb04a': .8}, INK = [.035, .03, .04], ASH = [.13, .12, .14];
export class FX {
  constructor(scene, W) {
    this.W = W; this.l = []; this.puffs = []; this.rays = []; this.fires = []; const mk = (k, n, mat) => { const m = new THREE.InstancedMesh(k.geo(), mat, n); m.frustumCulled = false; m.count = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); scene.add(m); return m; };
    this.bits = mk(new Kit().add('box', 0, 0, 0, 1, 1, 1, '#fff'), 700, toon({vertexColors: true}, 0)); this.balls = mk(new Kit().add('ball', 0, 0, 0, 1, 1, 1, '#fff'), 260, toon({vertexColors: true}, 1));
    this.lines = mk(new Kit().add('box', 0, .5, 0, 1, 1, 1, '#fff'), 80, new THREE.MeshBasicMaterial({fog: false})); this.light = new THREE.PointLight('#ffc98a', 0, 20, 1.5); scene.add(this.light); this.blz = new Blaze(scene, W);
  }
  bit(x, y, z, vx, vy, vz, s, col, life = 1, g = 14) { if (this.l.length > 690) this.l.shift(); this.l.push({x, y, z, vx, vy, vz, s, c: C.set(col).getHex(), t: life, life, g, r: Math.random() * 6}); }
  burst(x, y, z, n, col, sp = 4, s = .09, up = 2, life = .8) { const a = Array.isArray(col) ? col : [col]; for (let i = 0; i < n; i++) { const q = Math.random() * 6.28, r = Math.random() * sp; this.bit(x, y, z, Math.cos(q) * r, Math.random() * sp * .7 + up * Math.random(), Math.sin(q) * r, s * (.5 + Math.random()), a[i % a.length], life * (.6 + Math.random() * .7)); } }
  puff(x, y, z, s, col, life = .8, vx = 0, vy = 1, vz = 0) { const h = HOT[col]; if (h) { this.blz.puff({x, y, z, vx, vy, vz, drag: 2, lift: .6, s0: s * .5, s1: s * 1.15, life: life * 1.15, h0: h, hc: life * 1.75, er: .4, a: INK, b: ASH}); return; } if (this.puffs.length > 250) this.puffs.shift(); this.puffs.push({x, y, z, s, c: C.set(col).getHex(), t: life, life, vx, vy, vz}); }
  ray(a, b, col = '#fff0a8', w = .03, life = .05) { if (this.rays.length > 78) this.rays.shift(); this.rays.push({a: [a.x, a.y, a.z], b: [b.x, b.y, b.z], c: C.set(col).getHex(), w, t: life, life}); }
  flash(x, y, z, k = 1) { this.light.color.set('#ffc98a'); this.light.position.set(x, y, z); this.light.intensity = 15 * k; }
  zap(a, b) { let p = {x: a.x, y: a.y, z: a.z}; const n = 6; for (let i = 1; i <= n; i++) { const u = i / n, j = i < n ? .5 : 0, q = {x: a.x + (b.x - a.x) * u + (Math.random() - .5) * j, y: a.y + (b.y - a.y) * u + (Math.random() - .5) * j, z: a.z + (b.z - a.z) * u + (Math.random() - .5) * j}; this.ray(p, q, i % 2 ? '#bfe9ff' : '#ffffff', .06, .14); p = q; } }
  boom(x, y, z, r) { this.blz.boom(x, y, z, r); this.burst(x, y + .3, z, 14 + Math.round(r * 2), ['#3b3236', '#5b4a45', '#2b292e'], 11, .12, 6, 1.5); }
  // burning fuel on the ground. It hurts as long and as far as it burns
  fire(x, z, r, y) { const Y = y ?? this.W.h(x, z), f = this.blz.burn({x, y: Y, z, r, k: 1.25, n: 25, burn: 17, smoke: 85, soft: 1, low: .95, h: .1}); this.fires.push({x, z, y: Y, r, r0: r, f, t: 17}); for (let i = 0; i < 9; i++) { const a = i * .7 + Math.random(), v = 2 + Math.random() * 4; this.blz.puff({x: x + Math.cos(a) * .4, y: Y + .4, z: z + Math.sin(a) * .4, vx: Math.cos(a) * v, vy: 2 + Math.random() * 3, vz: Math.sin(a) * v, drag: 2.6, lift: 1.6, s0: .3, s1: .7 + Math.random() * .5, life: 1 + Math.random() * .8, h0: 1.25, hc: .55 + Math.random() * .3, er: .45, a: INK, b: ASH}); } for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 5; this.blz.spark(x, Y + .3, z, Math.cos(a) * v, 2 + Math.random() * 5, Math.sin(a) * v, .03, .5 + Math.random() * .6, 12); } return f; }
  step(dt) {
    let n = 0; this.l = this.l.filter(p => (p.t -= dt) > 0);
    for (const p of this.l) { p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const h = this.W.h(p.x, p.z) + p.s * .4; if (p.y < h) { p.y = h; p.vy *= -.25; p.vx *= .6; p.vz *= .6; } const s = p.s * Math.min(1, p.t * 4); M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r + p.t * 5, p.r, p.t * 4)), S.set(s, s, s)); this.bits.setMatrixAt(n, M); this.bits.setColorAt(n++, C.setHex(p.c)); }
    this.up(this.bits, n); n = 0;
    for (const f of this.fires) { f.t -= dt; f.r = f.r0 * Math.min(1, .25 + this.blz.fire(f.f) * 1.1); if (this.blz.fire(f.f) < .12) f.t = Math.min(f.t, 0); if (f.f.t < 1) f.t = Math.max(f.t, .1); } this.fires = this.fires.filter(f => f.t > 0);
    this.puffs = this.puffs.filter(p => (p.t -= dt) > 0);
    for (const p of this.puffs) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 2; p.vz *= 1 - dt * 2; const u = p.t / p.life, s = p.s * Math.sin(Math.min(1, u * 1.15 + .02) * Math.PI * .93 + .1) * 1.1; M.compose(V.set(p.x, p.y, p.z), Q.identity(), S.setScalar(Math.max(.001, s))); this.balls.setMatrixAt(n, M); this.balls.setColorAt(n++, C.setHex(p.c)); }
    this.up(this.balls, n); n = 0; this.rays = this.rays.filter(r => (r.t -= dt) > 0);
    for (const r of this.rays) { D.set(r.b[0] - r.a[0], r.b[1] - r.a[1], r.b[2] - r.a[2]); const l = D.length() || .01, w = r.w * (r.t / r.life); M.compose(V.set(...r.a), Q.setFromUnitVectors(UP, D.divideScalar(l)), S.set(w, l, w)); this.lines.setMatrixAt(n, M); this.lines.setColorAt(n++, C.setHex(r.c)); } this.up(this.lines, n);
    this.light.intensity *= Math.max(0, 1 - dt * 14); this.blz.step(dt, this);
  }
  up(m, n) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
// two dark bands where wheels have pressed the ground, laid over it and never drawn over by ink
const TN = 3600;
export class Tracks {
  constructor(scene, W) {
    this.W = W; this.i = 0; this.last = []; const g = new THREE.BufferGeometry(); this.P = new Float32Array(TN * 18); this.A = new Float32Array(TN * 24); for (let i = 0; i < this.A.length; i += 4) { this.A[i] = .16; this.A[i + 1] = .1; this.A[i + 2] = .08; }
    this.p = new THREE.BufferAttribute(this.P, 3); this.a = new THREE.BufferAttribute(this.A, 4); this.p.onUpload(function () { this.clearUpdateRanges(); }); this.a.onUpload(function () { this.clearUpdateRanges(); }); this.p.setUsage(THREE.DynamicDrawUsage); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('color', this.a);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor})); this.m.frustumCulled = false; scene.add(this.m);
  }
  // k: which wheel. dark 0 lifts the wheel off the ground
  put(k, x, z, w, dark) {
    const l = this.last[k]; if (dark <= 0) { this.last[k] = null; return; } if (!l) { this.last[k] = {x, z, d: 0}; return; } const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d < .42) return; if (d > 3) { this.last[k] = {x, z, d: 0}; return; }
    const nx = dz / d * w / 2, nz = -dx / d * w / 2, a = l.a || [l.x + nx, l.z + nz, l.x - nx, l.z - nz], b = [x + nx, z + nz, x - nx, z - nz], o = this.i * 18, c = this.i * 24, W = this.W, y = (u, v) => W.h(u, v) + .022, V4 = [[a[0], a[1], l.d], [b[0], b[1], dark], [a[2], a[3], l.d], [a[2], a[3], l.d], [b[0], b[1], dark], [b[2], b[3], dark]];
    V4.forEach(([u, v, q], j) => { this.P[o + j * 3] = u; this.P[o + j * 3 + 1] = y(u, v); this.P[o + j * 3 + 2] = v; this.A[c + j * 4 + 3] = q; }); for (const [q, n, s] of [[this.p, 18, o], [this.a, 24, c]]) { q.addUpdateRange(s, n); q.needsUpdate = true; } this.i = (this.i + 1) % TN; this.last[k] = {x, z, d: dark, a: b};
  }
}
