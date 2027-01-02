// What a scope sees. The world around you is drawn the way it always is. For the picture in the glass there is a second, small set of things:
// only what lies in the narrow cone the scope looks down, in the detail it deserves at that magnification. So nothing around the scope changes when you look through it,
// and in the glass things are there before they come into the picture.
import {THREE} from './gfx.js';
const CELL = 48, FAR = 1000;
export class Lens {
  constructor(W) { this.W = W; this.set = new Map(); this.on = false; this.t = 0; this.back = null; }
  // squared distance as the glass brings it closer, or 1e9 for what it cannot see. pad: how far beside the cone still counts, for shadows that fall into it
  eff(x, z, pad) { const dx = x - this.x, dz = z - this.z, f = dx * this.dx + dz * this.dz, s = Math.abs(dx * this.dz - dz * this.dx); return f < -pad || s > Math.max(0, f) * this.tan + pad ? 1e9 : (dx * dx + dz * dz) / (this.k * this.k); }
  near(x, z, pad) { return Math.sqrt(this.eff(x, z, pad)); }
  // one kind of thing, made when it is first needed. It grows as it has to
  kind(key, src) { let m = this.set.get(key); if (!m) { this.set.set(key, m = {src, l: [], im: null}); } m.src = src; return m; }
  aim(c, d, zoom, half) {
    const L = Math.hypot(d.x, d.z) || 1, x = d.x / L, z = d.z / L, k = Math.max(1, zoom * .52), now = performance.now(); if (this.on && Math.hypot(c.x - this.x, c.z - this.z) < 2.5 && Math.abs(k / this.k - 1) < .08 && x * this.dx + z * this.dz > .99978 && now - this.t < 450) return;
    this.on = true; this.t = now; this.x = c.x; this.z = c.z; this.dx = x; this.dz = z; this.k = k; this.tan = Math.tan(Math.min(1.1, half + .06)); this.fill();
  }
  off() { this.on = false; }
  fill() {
    const W = this.W, C = []; if (!W.scat || !W.treeIM) return; /* the firing range is small enough to be drawn as it is */ for (const m of this.set.values()) m.l.length = 0;
    for (let i = Math.floor((this.x - FAR) / CELL); i <= (this.x + FAR) / CELL; i++) for (let j = Math.floor((this.z - FAR) / CELL); j <= (this.z + FAR) / CELL; j++) { const X = i * CELL + 24 - this.x, Z = j * CELL + 24 - this.z, f = X * this.dx + Z * this.dz, s = Math.abs(X * this.dz - Z * this.dx); if (f < -60 || f > FAR || s > Math.max(0, f) * this.tan + 52) continue; C.push([i * 4096 + j, Math.max(0, Math.hypot(X, Z) - 34) / this.k]); }
    for (const n in W.scat) { const q = W.scat[n], r2 = q.r * q.r, f2 = q.far * q.far, R = Math.max(q.r, q.lo ? q.far : 0), a = this.kind(n, q.hi), b = q.lo && this.kind(n + '~', q.lo); for (const [key, d] of C) { if (d > R) continue; const c = q.cells.get(key); if (c) for (const o of c) { if (o.off) continue; const e = this.eff(o.x, o.z, 14); if (e < r2) a.l.push(o); else if (b && e < f2) b.l.push(o); } } }
    const T = W.treeIM.map((g, t) => g.map((im, h) => this.kind('t' + t + h, im))); for (const [key] of C) { const c = W.treeC.get(key); if (c) for (const o of c) { if (o.dead) continue; const e = this.eff(o.x, o.z, 16); if (e < 1e8) T[o.t][e < 3600 ? 1 : e < 36100 ? 0 : 2].l.push(o); } }
    { const [lo, hi] = W.bushIM, a = this.kind('b0', lo), b = this.kind('b1', hi); for (const q of W.bushAll) { const e = this.eff(q.m[12], q.m[14], 6); if (e < 1156) b.l.push(q); else if (e < 67600) a.l.push(q); } }
    (W.shelfIM || []).forEach((im, n) => { const a = this.kind('s' + n, im); for (const m of im.l) if (this.eff(m[12], m[14], 3) < 900) a.l.push({m}); });
    for (const m of this.set.values()) this.put(m);
  }
  put(m) {
    const n = m.l.length, s = m.src; if (!n) { if (m.im) m.im.count = 0; return; } if (!m.im || m.im.geometry !== s.geometry || m.im.instanceMatrix.count < n) { if (m.im) { this.W.scene.remove(m.im); m.im.dispose(); } const im = m.im = new THREE.InstancedMesh(s.geometry, s.material, Math.ceil(n * 1.4) + 8); im.castShadow = s.castShadow; im.receiveShadow = s.receiveShadow; im.frustumCulled = false; im.visible = false; im.name = 'lens'; this.W.scene.add(im); }
    const im = m.im, A = im.instanceMatrix.array; let tint = !!s.instanceColor; for (let i = 0; i < n; i++) { A.set(m.l[i].m, i * 16); if (m.l[i].c) tint = true; } if (tint) { if (!im.instanceColor) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count * 3), 3); const c = im.instanceColor.array; for (let i = 0; i < n; i++) { const q = m.l[i], t = q.rgb || q.c; c[i * 3] = t ? t[0] : 1; c[i * 3 + 1] = t ? t[1] : 1; c[i * 3 + 2] = t ? t[2] : 1; } im.instanceColor.needsUpdate = true; }
    im.count = n; im.instanceMatrix.needsUpdate = true;
  }
  // the picture in the glass is about to be drawn: its own things instead of the ones round here
  show() {
    const W = this.W, B = this.back = [], see = (m, v) => { if (m && m.visible !== v) { B.push([m, m.visible]); m.visible = v; } }, x = this.x, z = this.z, k = this.k, hide = m => see(m, false);
    this.land = []; if (!W.scat || !W.treeIM) return; for (const n in W.scat) { hide(W.scat[n].hi); hide(W.scat[n].lo); } for (const g of W.treeIM) g.forEach(hide); W.bushIM.forEach(hide); for (const m of W.shelfIM || []) hide(m); for (const m of this.set.values()) if (m.im) see(m.im, m.im.count > 0);
    for (const q of W.shown) { const d = (q.x - x) ** 2 + (q.z - z) ** 2, r = q.r * k; see(q.m, d < r * r); } for (const w of W.wrecks) see(w.m, this.eff(w.x, w.z, 12) < 67600); for (const c of W.cells9 || []) if (c.z9) for (let i = 0; i < 2; i++) if (c.z9[i]) see(c.mesh[i], true);
    for (const g of W.gt) { if (!g.l || this.eff(g.x, g.z, 92) > 1e8) continue; const d = Math.hypot(Math.max(0, Math.abs(g.x - x) - 64), Math.max(0, Math.abs(g.z - z) - 64)) / k, l = d < 48 ? 0 : d < 150 ? 1 : d < 330 ? 2 : 3; if (l < g.l) { this.land.push(g); g.m.geometry.setIndex(W.gix[l]); } }
  }
  hide() { for (const [m, v] of this.back || []) m.visible = v; this.back = null; for (const g of this.land || []) g.m.geometry.setIndex(this.W.gix[g.l]); this.land = null; }
}
