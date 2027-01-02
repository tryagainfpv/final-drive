// Laser modules: a thin red line from the gun to whatever is in the way. Yours, your friends', and those of anybody else who has one
import {THREE} from './gfx.js';
import {Line, EYE, halo} from './mechs.js';
import {off} from './peek.js';
const MAX = 140, DOT = new THREE.SphereGeometry(1, 10, 8), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, P = new THREE.Vector3(), D = new THREE.Vector3();
class Beam {
  constructor(s) { this.s = s; this.wide = new Line(s, '#ff2a1e', .14); this.core = new Line(s, '#ff3a2a', .8); this.dot = new THREE.Mesh(DOT, new THREE.MeshBasicMaterial({color: new THREE.Color(5, 1.1, .8), fog: false})); this.dot.frustumCulled = false; s.add(this.dot); this.halo = halo(s, '#ff4a3a', .2); this.all = [this.wide.m, this.core.m, this.dot, this.halo]; this.hide(); }
  hide() { for (const m of this.all) m.visible = false; }
  // from a to b. k: how clearly it shows in this light, hit: it ends on something
  show(a, b, k, hit) {
    const d = Math.hypot(b.x - EYE.x, b.y - EYE.y, b.z - EYE.z) || 1, l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1; this.wide.set(a.x, a.y, a.z, b.x, b.y, b.z, 7); this.core.set(a.x, a.y, a.z, b.x, b.y, b.z, 2.3); this.wide.m.material.opacity = .15 + .08 * k; this.core.m.material.opacity = .8 + .14 * k; this.wide.m.visible = this.core.m.visible = l > .15; this.dot.visible = this.halo.visible = hit; if (!hit) return; const q = .03 / d, s = .015 + d * .0021;
    this.dot.position.set(b.x + (EYE.x - b.x) * q, b.y + (EYE.y - b.y) * q, b.z + (EYE.z - b.z) * q); this.halo.position.copy(this.dot.position); this.dot.scale.setScalar(s); this.halo.scale.setScalar(s * 10);
  }
  free() { for (const m of this.all) this.s.remove(m); this.wide.g.dispose(); this.core.g.dispose(); }
}
export class Lasers {
  constructor(R) { this.R = R; this.l = []; this.n = 0; }
  // how far until something stops it. own: the RV he leans out of
  cast(o, d, max, own, me) {
    const R = this.R; let t = R.W.ray(o, d, max); const h = R.H.ray(o, d, t).find(h => h.o !== me); if (h) t = Math.min(t, h.t); const u = R.mech.ray(o, d, t); if (u) t = Math.min(t, u.t); for (const q of R.rvs) if (q !== own && !q.out && Math.abs(q.x - o.x) < t + 6 && Math.abs(q.z - o.z) < t + 6) t = Math.min(t, q.ray(o, d, t)); if (R.N) for (const m of R.N.ray(o, d, t, -1)) if (m.m !== me) t = Math.min(t, m.t); if (me && !R.driving && !R.over) { /* on me */ const p = R.p, x = R.T.x - o.x, z = R.T.z - o.z, h = d.x * d.x + d.z * d.z, k = (x * d.x + z * d.z) / (h || 1), y = o.y + d.y * k - p.y; if (k > 0 && k < t && Math.hypot(o.x + d.x * k - R.T.x, o.z + d.z * k - R.T.z) < .24 && y > 0 && y < (p.prone ? .5 : p.crouch ? 1.2 : 1.8)) t = Math.max(0, k - .2); } return t;
  }
  put(a, d, own, me, k) { const t = this.cast(a, d, MAX, own, me), b = this.l[this.n] || (this.l[this.n] = new Beam(this.R.scene)); this.n++; b.show(a, {x: a.x + d.x * t, y: a.y + d.y * t, z: a.z + d.z * t}, k, t < MAX - .5); }
  step() {
    const R = this.R, c = R.gfx.cam.position, g = R.gun, p = R.p, W = R.sky || {}; EYE.copy(c); this.n = 0; const k = cl((R.t - .45) * 2.4 + (W.fog || 0) * .6 + (W.rain || 0) * .25 + (W.cloud || 0) * .2 + (R.dim || 0) * .3), lean = R.driving && R.lean > .85 && R.win && R.win.p;
    if (g && g.laser && (!R.driving || lean) && !R.down && !R.over && !R.run && !(R.scA > .5 && !R.fp) && !p.roll && !(p.reload > 0) && !p.mant && !p.lad && !R.act && !R.use && R.man.vis) { const it = R.item, a = R.man.a.rail(it.id, P, it.att && Object.keys(it.att)); if (a) { const T = R.aimAt(MAX, lean ? R.lcd + .5 : R.fp > .5 ? .3 : R.camD + .3); D.set(T.x - a.x, T.y - a.y, T.z - a.z).normalize(); this.put({x: a.x, y: a.y, z: a.z}, {x: D.x, y: D.y, z: D.z}, lean ? R.rv : null, null, k); } }
    if (R.N) for (const m of R.N.mates.values()) { const n = m.n, it = n && m.kit && m.kit[['primary', 'primary2', 'sidearm'][n[10]] || '']; if (!n || m.dead || m.out || !m.man.vis || m.d > 160 || !Array.isArray(it) || !(it[2] || []).includes('laser') || m.f & (8 | 16 | 256 | 512 | 1024 | 16384) || n[11] > 0 || n[14] > 0 || m.rv && !(m.le > .85)) continue; const a = m.man.a.rail(it[0], P, it[2]); if (!a) continue; const cp = Math.cos(m.pit), d = {x: Math.sin(m.yaw) * cp, y: Math.sin(m.pit), z: Math.cos(m.yaw) * cp}, h = m.f & 2 ? .4 : m.f & 1 ? 1.15 : 1.5, le = off(m.yaw, m.tl || 0), o = {x: m.x + le[0], y: m.y + h, z: m.z + le[1]}; if (!m.rv) { const t = Math.max(6, this.cast(o, d, MAX, null, m)); D.set(o.x + d.x * t - a.x, o.y + d.y * t - a.y, o.z + d.z * t - a.z).normalize(); } else D.set(d.x, d.y, d.z); this.put({x: a.x, y: a.y, z: a.z}, {x: D.x, y: D.y, z: D.z}, m.rv, m, k); }
    // anybody else with one on his gun, while he has it up
    let e = 0; for (const o of R.H.close || []) { if (e > 4) break; if (o.dead || !o.aiming || !o.gun || o.d > 95 || o.rel > 0 || o.down > 0 || !o.posed || !o.att || !o.att.includes('laser')) continue; const a = o.a.rail(o.arm, P, o.att); if (!a) continue; e++; D.set(0, 0, 1).transformDirection(o.a.hold); this.put({x: a.x, y: a.y, z: a.z}, {x: D.x, y: D.y, z: D.z}, null, o, k); }
    for (let i = this.n; i < this.l.length; i++) this.l[i].hide();
  }
  free() { for (const b of this.l) b.free(); this.l = []; }
}
