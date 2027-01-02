// Laser modules: a thin red line from the gun to whatever is in the way. Yours, your friends', and those of anybody else who has one
import {THREE, soft} from './gfx.js';
import {EYE, halo} from './mechs.js';
import {off} from './peek.js';
const Zv = new THREE.Vector3(), MAX = 140, DOT = new THREE.SphereGeometry(1, 10, 8), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, P = new THREE.Vector3(), D = new THREE.Vector3(), N = 28;
// The beam is a strip that always turns its face to the eye. Bright along the middle, nothing at the edges, and you see through all of it.
// It gets wider and thinner on its way until nothing is left of it, and dust drifts through it.
const STRIP = (() => { const g = new THREE.BufferGeometry(), A = new Float32Array((N + 1) * 6), I = []; for (let i = 0; i <= N; i++) { const u = (i / N) ** 1.7, j = i * 6; A[j] = A[j + 3] = u; A[j + 1] = 1; A[j + 4] = -1; if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setIndex(I); return g; })();
const light = () => new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  uniforms: {a: {value: new THREE.Vector3()}, b: {value: new THREE.Vector3()}, px: {value: .001}, pow: {value: 1}, far: {value: 50}, half9: {value: 14}, wd: {value: .0011}, al: {value: 1}, time: {value: 0}},
  vertexShader: `uniform vec3 a,b;uniform float px,wd;varying float s,v,w9;void main(){vec3 d=b-a;float L=length(d);d/=max(L,.001);s=position.x*L;v=position.y;vec3 p=a+d*s,e=cameraPosition-p;float q=length(e);vec3 x=cross(d,e);x/=max(length(x),.0001);float w=max(.009+s*wd,q*px*3.6);w9=q*px/w;p+=x*w*v;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform float pow,far,half9,time,al;varying float s,v,w9;float h(float n){return fract(sin(n)*43758.5);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
    void main(){float t=abs(v),glow=exp(-t*t*5.)*(1.-smoothstep(.75,1.,t)),c=max(.16,w9*.95),core=exp(-t*t/(c*c));float fade=exp(-s/half9*.69)*(1.-smoothstep(far*.45,far,s))*smoothstep(0.,.12,s);
      float dust=.72+.38*n1(s*2.3-time*.7)*n1(s*.6+time*.23+7.)+.16*n1(s*9.-time*1.9);float k=fade*dust*pow;vec3 col=vec3(1.,.05,.03)*(glow*.34+core*.62)+vec3(.5,.22,.16)*core*core*.35*fade;gl_FragColor=vec4(col*k,clamp((glow*.10+core*.34)*k*al,0.,.8));}`});
export class Beam {
  constructor(s) { this.s = s; this.m = new THREE.Mesh(STRIP, light()); this.m.frustumCulled = false; this.m.renderOrder = 8; this.dot = new THREE.Mesh(DOT, soft({color: new THREE.Color(5, 1.1, .8), fog: false})); this.dot.frustumCulled = false; this.halo = halo(s, '#ff4a3a', .2); s.add(this.m, this.dot); this.all = [this.m, this.dot, this.halo]; this.hide(); }
  hide() { for (const m of this.all) m.visible = false; }
  // from a to b. mine: you are the one holding it. k: how much there is in the air to light up, from a clear day to a foggy night
  show(a, b, k, hit, mine, px, time) {
    const u = this.m.material.uniforms, l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1, far = mine ? 46 + 16 * k : 20 + 8 * k, e = Math.min(1, far / l); u.a.value.set(a.x, a.y, a.z); u.b.value.set(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, a.z + (b.z - a.z) * e); u.px.value = px; u.far.value = far; u.half9.value = mine ? 13 : 6; u.pow.value = mine ? .92 + .3 * k : .39 + .03 * k; u.time.value = time; this.m.visible = l > .15; this.dot.visible = this.halo.visible = hit; if (!hit) return;
    // where it lands: a hard point close by, a soft spot further out. Your own you can still find a long way off
    const d = Math.hypot(b.x - EYE.x, b.y - EYE.y, b.z - EYE.z) || 1, q = .03 / d, f = mine ? .38 + .62 * Math.exp(-l / 38) : .1 + .6 * Math.exp(-l / 16), s = .012 + d * (mine ? .0017 : .0013); this.dot.position.set(b.x + (EYE.x - b.x) * q, b.y + (EYE.y - b.y) * q, b.z + (EYE.z - b.z) * q); this.halo.position.copy(this.dot.position); this.dot.scale.setScalar(s); this.halo.scale.setScalar(s * (mine ? 9 : 7) * (1.5 - .5 * f)); this.dot.material.opacity = f; this.halo.material.opacity = f * (mine ? .75 : .5);
  }
  // one that is faint all the way from a tower to the ground, for a sniper. c: your eye
  long(a, b, pow, hit, px, time, c, day = 0) {
    const u = this.m.material.uniforms, l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1; u.a.value.set(a.x, a.y, a.z); u.b.value.set(b.x, b.y, b.z); u.px.value = px * .55; u.far.value = l * 2.4; u.half9.value = 220; u.wd.value = .0001; u.al.value = 1 + 2.4 * day; u.pow.value = pow; u.time.value = time; this.m.visible = true; this.dot.visible = this.halo.visible = hit; if (!hit) return;
    const d = Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) || 1, q = Math.min(.5, .05 / d), s = .011 + d * .0011, f = Math.min(1, pow * 2.6 + .12); this.dot.position.set(b.x + (c.x - b.x) * q, b.y + (c.y - b.y) * q, b.z + (c.z - b.z) * q); this.halo.position.copy(this.dot.position); this.dot.scale.setScalar(s); this.halo.scale.setScalar(s * 9); this.dot.material.opacity = f; this.halo.material.opacity = f * .55;
  }
  free() { for (const m of this.all) { this.s.remove(m); if (m.material) m.material.dispose(); } }
}
export class Lasers {
  constructor(R) { this.R = R; this.l = []; this.n = 0; }
  // how far until something stops it. own: the RV he leans out of
  cast(o, d, max, own, me) {
    const R = this.R; let t = R.W.leaves(o, d, R.W.ray(o, d, max, true, false, 2)); const h = R.H.ray(o, d, t).find(h => h.o !== me); if (h) t = Math.min(t, h.t); const u = R.mech.ray(o, d, t); if (u) t = Math.min(t, u.t); for (const q of R.rvs) if (q !== own && !q.out && Math.abs(q.x - o.x) < t + 6 && Math.abs(q.z - o.z) < t + 6) t = Math.min(t, q.ray(o, d, t)); if (R.N) for (const m of R.N.ray(o, d, t, -1)) if (m.m !== me) t = Math.min(t, m.t); if (me && !R.driving && !R.over) { /* on me */ const p = R.p, x = R.T.x - o.x, z = R.T.z - o.z, h = d.x * d.x + d.z * d.z, k = (x * d.x + z * d.z) / (h || 1), y = o.y + d.y * k - p.y; if (k > 0 && k < t && Math.hypot(o.x + d.x * k - R.T.x, o.z + d.z * k - R.T.z) < .24 && y > 0 && y < (p.prone ? .5 : p.crouch ? 1.2 : 1.8)) t = Math.max(0, k - .2); } return t;
  }
  // The beam leaves the gun the way the barrel points. T: what it is meant for. It only bends the last few degrees towards that, so it never leaves the gun sideways
  along(a, hold, T) { Zv.set(0, 0, 1).transformDirection(hold); if (!T) return D.copy(Zv); D.set(T.x - a.x, T.y - a.y, T.z - a.z).normalize(); const w = Math.acos(cl(D.dot(Zv), -1, 1)); if (w > .09) D.lerp(Zv, 1 - .09 / w).normalize(); return D; }
  // is the gun itself on this side of the wall? x, z: who holds it
  inside(a, x, z) { const dx = a.x - x, dz = a.z - z, l = Math.hypot(dx, dz); return l > .05 && this.R.W.ray({x, y: a.y, z}, {x: dx / l, y: 0, z: dz / l}, l, false) < l - .01; }
  put(a, d, own, me, k) { const t = this.cast(a, d, MAX, own, me), b = this.l[this.n] || (this.l[this.n] = new Beam(this.R.scene)); this.n++; b.show(a, {x: a.x + d.x * t, y: a.y + d.y * t, z: a.z + d.z * t}, k, t < MAX - .5, !me, this.px, this.R.time); }
  step() {
    const R = this.R, c = R.gfx.cam.position, g = R.gun, p = R.p, W = R.sky || {}; EYE.copy(c); this.n = 0; this.px = 2 * Math.tan(R.gfx.cam.fov * Math.PI / 360) / Math.max(500, innerHeight); const k = cl((R.t - .45) * 2.4 + (W.fog || 0) * .6 + (W.rain || 0) * .25 + (W.cloud || 0) * .2 + (R.dim || 0) * .3), lean = R.driving && R.lean > .85 && R.win && R.win.p;
    if (g && g.laser && (!R.driving || lean) && !R.down && !R.over && !R.run && !(R.scA > .5 && !R.fp) && !p.roll && !(p.reload > 0) && !p.mant && !p.lad && !R.act && !R.use && R.man.vis) { const it = R.item, a = R.man.a.rail(it.id, P, it.att && Object.keys(it.att)); if (a) { const T = R.aimAt(MAX, lean ? R.lcd + .5 : R.fp > .5 ? .3 : R.camD + .3); if (lean) D.set(T.x - a.x, T.y - a.y, T.z - a.z).normalize(); else this.along(a, R.man.a.hold, R.man.a.tk9 > .25 ? null : T); if (lean || !this.inside(a, R.T.x, R.T.z)) this.put({x: a.x, y: a.y, z: a.z}, {x: D.x, y: D.y, z: D.z}, lean ? R.rv : null, null, k); } }
    if (R.N) for (const m of R.N.mates.values()) { const n = m.n, it = n && m.kit && m.kit[['primary', 'primary2', 'sidearm'][n[10]] || '']; if (!n || m.dead || m.out || !m.man.vis || m.d > 160 || !Array.isArray(it) || !(it[2] || []).includes('laser') || m.f & (8 | 16 | 256 | 512 | 1024 | 16384) || n[11] > 0 || n[14] > 0 || m.rv && !(m.le > .85)) continue; const a = m.man.a.rail(it[0], P, it[2]); if (!a) continue; const cp = Math.cos(m.pit), d = {x: Math.sin(m.yaw) * cp, y: Math.sin(m.pit), z: Math.cos(m.yaw) * cp}, h = m.f & 2 ? .4 : m.f & 1 ? 1.15 : 1.5, le = off(m.yaw, m.tl || 0), o = {x: m.x + le[0], y: m.y + h, z: m.z + le[1]}; if (!m.rv) { const t = Math.max(6, this.cast(o, d, MAX, null, m)); this.along(a, m.man.a.hold, m.man.a.tk9 > .25 ? null : {x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t}); if (this.inside(a, o.x, o.z)) continue; } else D.set(d.x, d.y, d.z); this.put({x: a.x, y: a.y, z: a.z}, {x: D.x, y: D.y, z: D.z}, m.rv, m, k); }
    // anybody else with one on his gun, while he has it up
    let e = 0; for (const o of R.H.close || []) { if (e > 4) break; if (o.dead || !o.aiming || !o.gun || o.d > 95 || o.rel > 0 || o.down > 0 || !o.posed || !o.att || !o.att.includes('laser')) continue; const a = o.a.rail(o.arm, P, o.att); if (!a) continue; if (this.inside(a, o.x, o.z)) continue; e++; D.set(0, 0, 1).transformDirection(o.a.hold); this.put({x: a.x, y: a.y, z: a.z}, {x: D.x, y: D.y, z: D.z}, null, o, k); }
    for (let i = this.n; i < this.l.length; i++) this.l[i].hide();
  }
  free() { for (const b of this.l) b.free(); this.l = []; }
}
