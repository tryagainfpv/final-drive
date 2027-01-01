// How the RV drives. The model comes from Infini-Rally: a free body on springs, tyres that slip and slide, a different grip for every surface. Tuned here for something tall and heavy.
import {THREE} from './gfx.js';
const V = THREE.Vector3, G = 9.81, cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// grip, slip ratio at the peak, slip angle at the peak, grip kept in a full slide, rolling drag, softness
export const SURF = {asphalt: [.98, .13, .15, .86, 0, 0], dirt: [.84, .2, .22, .95, .45, .4], grass: [.78, .24, .26, .94, .76, .6], sand: [.77, .25, .27, .95, .8, .8], rock: [.8, .18, .21, .88, .5, .1]};
const curve = (s, k) => { const C = 2 - Math.asin(k) * .63662, B = 1.95 / C, z = Math.tan(1.5708 / C), E = (B - z) / (B - Math.atan(B)), x = B * s; return Math.sin(C * Math.atan(x - E * (x - Math.atan(x)))); };
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), up = new V(), f = new V(), n = new V(), r = new V(), a = new V(), b = new V(), vc = new V(), F = new V(), T = new V(), t = new V(), l = new V(), c = new V(), Y = new V(0, 1, 0);
const cross = (p, d, m) => c.crossVectors(p, d).multiplyScalar(m);
// five gears. STE: how fast each one goes, as a share of the top speed. It changes up early, at about 2900, and in the last one it sits between 2400 and 2900
const STE = [.15, .3, .48, .7, 1], IDLE = 700, PULL = 2250, shift = (g, k) => g < 5 && k > STE[g - 1] * .97 ? g + 1 : g > 1 && k < STE[g - 2] * .74 ? g - 1 : g;
// the same for an RV that nobody steers by hand. g: the gear it is in, k: its speed as a share of the top speed
export const revs = (g, k) => { g = shift(g, k); return [g, IDLE + Math.min(1.06, k / STE[g - 1]) * PULL]; };
export class Drive {
  // o: W world, wheels [{x, z, R, st}], m mass, front, rear, w half width, acc, top, off (0 stock tyres, 1 the best)
  constructor(o) {
    Object.assign(this, o); this.p = new V(); this.q = new THREE.Quaternion(); this.v = new V(); this.w = new V(); this.hcg = 1.02;
    const zf = o.wheels.filter(w => w.st)[0].z, rs = o.wheels.filter(w => !w.st), zr = rs.reduce((s, w) => s + w.z, 0) / rs.length, wf = 2 * Math.min(.4, .5 - .05 * (rs.length / 2)); this.zf = zf; this.zc = zf * wf + zr * (1 - wf); this.base = zf - zr;
    const L = o.front - o.rear; this.I = new V(o.m * (L * L + 7) / 12 * .8, o.m * (L * L + 7) / 12 * .85, o.m * 14 / 12);
    this.ws = o.wheels.map((w, i) => { const F0 = o.m * G * (w.st ? wf / 2 : (1 - wf) / rs.length), mc = F0 / G; return {...w, i, dz: w.z - this.zc, F0, K: mc * 88, C: mc * 7.4, u: 0, om: 0, rot: 0, sx: 0, sy: 0, slip: 0, sl: 0, on: true, Fz: F0, s: new Array(6).fill(0), st1: 0, wx: 0, wy: 0, wz: 0, off: 0}; });
    this.ws.forEach(w => w.o = this.ws.find(q => q !== w && q.z === w.z)); this.steer = 0; this.th = 0; this.br = 0; this.gear = 1; this.rpm = 700; this.sh = 0; this.air = 0; this.tip = 0; this.still = 0; this.slick = 0; // slick: the back was knocked loose and slides for that long
    // corners of the body that can touch the ground
    this.hull = []; for (const x of [-1.2, 1.2]) this.hull.push([x, .62, o.front - .1], [x, .66, o.rear + .1], [x * .95, 3.1, o.front - .9], [x * .95, 3.1, o.rear + .1], [x * .95, 3.1, (o.front + o.rear) / 2]);
  }
  place(x, z, yaw) { const W = this.W; W.normal(x, z, n, 2.4); q0.setFromUnitVectors(Y, n); this.q.setFromAxisAngle(Y, yaw).premultiply(q0); this.v.set(0, 0, 0); this.w.set(0, 0, 0); let y = -1e9; for (const w of this.ws) { a.set(w.x, 0, w.z).applyQuaternion(this.q); y = Math.max(y, W.h(x + a.x, z + a.z) - a.y); } a.set(0, this.hcg, this.zc).applyQuaternion(this.q); this.p.set(x + a.x, y + a.y + .02, z + a.z); this.still = 0; for (const w of this.ws) { w.u = w.om = w.sx = w.sy = 0; } }
  get yaw() { a.set(0, 0, 1).applyQuaternion(this.q); return Math.atan2(a.x, a.z); }
  // what a wheel stands on
  ground(x, z, ny, out) {
    const W = this.W, hard = W.hard(x, z), S = hard ? SURF.asphalt : W.track && W.track(x, z) ? SURF.dirt : ny < .8 ? SURF.rock : W.pal.dry ? SURF.sand : SURF.grass, k = this.off; for (let i = 0; i < 6; i++) out[i] = S[i]; if (!hard) { out[0] *= lerp(.95, 1.16, k); out[4] *= lerp(1, .12, k); } return hard;
  }
  // i: {t -1..1, s -1..1, brake}. power scales the pull, top is the speed it runs out at
  step(dt, i, power, top) {
    f.set(0, 0, 1).applyQuaternion(this.q); const vf = f.dot(this.v), sp = this.v.length(); if (this.still > .6 && !i.t && sp < .05) { this.th = 0; return; } this.still = sp < .04 && !i.t && this.w.length() < .02 ? this.still + dt : 0;
    // steering: less lock at speed, and the front wheels follow the direction of travel a little
    a.set(1, 0, 0).applyQuaternion(this.q); const beta = vf > 3 ? Math.atan2(a.dot(this.v) + this.w.y * (this.zf - this.zc), vf) : 0, lim = lerp(.62, .2, ss(3, 27, sp)), want = cl(beta * .45 * ss(3, 10, vf) + i.s * lim, -.66, .66), rt = 2.6 * dt; this.steer += cl(want - this.steer, -rt, rt);
    // pedals. The other pedal brakes first, then pulls away the other way
    let th = 0, br = 0, dir = this.dir || 1; if (i.t > .05) { if (vf < -.7) br = i.t; else { dir = 1; th = i.t; } } else if (i.t < -.05) { if (vf > .7) br = -i.t; else { dir = -1; th = -i.t; } } this.dir = dir; const hand = i.brake ? 1 : 0, park = !i.t && Math.abs(vf) < .7 ? 1 : 0; if (i.brake) { br = Math.max(br, .45); th *= .3; }
    this.th += (th - this.th) * Math.min(1, dt * 7); this.br = br; this.slick = Math.max(0, this.slick - dt);
    // gears are for the ear and for the short gap in the pull when they change
    { const k = Math.max(0, vf) / this.top; if (dir < 0) this.gear = -1; else { if (this.gear < 1) this.gear = 1; if (this.sh <= 0) { const g = shift(this.gear, k); if (g > this.gear) this.sh = .26; this.gear = g; } } this.sh -= dt; const span = dir < 0 ? 7 : STE[this.gear - 1] * this.top; let om = 0; for (const w of this.ws) om += Math.abs(w.om * w.R); om /= this.ws.length; const e = cl(om / span, 0, 1.06), wr = Math.max(620 + this.th * (480 + 350 * (1 - e)), (om > .5 ? IDLE : 0) + e * PULL); this.rpm += ((this.sh > 0 ? wr * .8 : wr) - this.rpm) * Math.min(1, dt * 7); }
    const pull = power * Math.max(0, 1 - Math.pow(Math.max(0, vf * dir) / (dir > 0 ? top : 7), 1.7)) * (this.sh > 0 && dir > 0 ? .25 : 1) * (dir < 0 ? .7 : 1), N = Math.max(1, Math.ceil(dt / .0042)), h = dt / N; this.wade = this.W.tide ? cl(this.W.tide(this.p.x, this.p.z) - this.W.h(this.p.x, this.p.z), 0, 1.2) : 0;
    for (let k = 0; k < N; k++) this.sub(h, this.th * pull * this.m * dir, br, hand, park, vf);
    const q = this.q; q.normalize(); if (!isFinite(this.p.x + this.v.x + q.w)) this.place(this.lx || 0, this.lz || 0, 0); else { this.lx = this.p.x; this.lz = this.p.z; }
    let on = 0; for (const w of this.ws) { w.rot += w.om * dt; on += w.on ? 1 : 0; } this.air = on ? 0 : this.air + dt;
    // on its side and going nowhere: put it back on its wheels
    up.set(0, 1, 0).applyQuaternion(q); this.tip = up.y < .55 && sp < 2.5 ? this.tip + dt : 0; if (this.tip > 1.4) { this.tip = 0; const y = this.yaw; a.set(0, -this.hcg, -this.zc).applyQuaternion(q); this.place(this.p.x + a.x, this.p.z + a.z, y); this.p.y += .4; }
  }
  sub(h, pull, br, hand, park, vf) {
    const m = this.m, W = this.W, ws = this.ws, P = this.p, Q = this.q; F.set(0, -m * G, 0); T.set(0, 0, 0); up.set(0, 1, 0).applyQuaternion(Q); f.set(0, 0, 1).applyQuaternion(Q); F.addScaledVector(this.v, -this.v.length() * m * .0009 - m * (this.wade || 0) * (.35 + .09 * this.v.length()));
    // each wheel that starts to spin gets less, and what it loses goes to the ones that still hold
    let on = 0, share = 0; for (const w of ws) { if (w.on) on++; w.tc = pull && Math.sign(w.om * w.R - (w.vx || 0)) === Math.sign(pull) ? 1 - .94 * cl((w.sl - 1.25) * .8, 0, 1) : 1; if (!w.on) w.tc = .05; share += w.tc; } const tq = pull / ws.length * Math.min(2, ws.length / Math.max(.2, share));
    for (const w of ws) {
      const R = w.R; a.set(w.x, R - this.hcg, w.dz).applyQuaternion(Q); const hx = P.x + a.x, hy = P.y + a.y, hz = P.z + a.z, st = w.st ? this.steer : 0; w.st1 = st; t.set(Math.sin(st), 0, Math.cos(st)).applyQuaternion(Q);
      W.normal(hx, hz, n, .5); const e = R * .42, dy = R - Math.sqrt(R * R - e * e); let gy = Math.max(W.h(hx, hz), W.h(hx + t.x * e, hz + t.z * e) - dy, W.h(hx - t.x * e, hz - t.z * e) - dy), hard = true; if (!W.hard(hx, hz)) { hard = false; gy += (W.noise(hx * .75, hz * .75) - .5) * .07 + (W.noise(hx * 2.1 + 9, hz * 2.1) - .5) * .025; } w.off = hard ? 0 : 1;
      const uy = Math.max(.35, up.y), u = (gy + R / Math.max(.6, n.y) - hy) / uy; let Fz = 0; r.copy(a).addScaledVector(n, -R); vc.crossVectors(this.w, r).add(this.v); const du = -vc.dot(n) / uy; const max = .2, was = w.u;
      if (u > -max && up.y > .1) { let Fs = w.F0 + w.K * u + w.C * (du > 0 ? .75 : 1.15) * cl(du, -4, 4) + w.K * .35 * (u - (w.o ? w.o.u : u)); if (u > max * .62) Fs += (u - max * .62) * w.K * 7 + Math.max(0, du) * w.C * 1.4; Fz = cl(Fs, 0, w.F0 * 5.5); w.u = Math.min(u, max); } else w.u = Math.max(-max, w.u - h * 2.4);
      w.on = Fz > 0; w.Fz = Fz; w.wx = hx; w.wy = gy; w.wz = hz; let Fx = 0, Fy = 0, S = w.s; const Iw = 11 * (R / .45) * (w.st ? 1 : 1.5);
      if (w.on) {
        this.ground(hx, hz, n.y, S); t.addScaledVector(n, -t.dot(n)).normalize(); l.crossVectors(n, t); const vx = vc.dot(t), vy = vc.dot(l), sig = .32; w.vx = vx; w.vy = vy;
        w.sx = cl((w.sx + h * (w.om * R - vx) / sig) / (1 + h * Math.abs(vx) / sig), -3, 3); w.sy = cl((w.sy - h * vy / sig) / (1 + h * Math.abs(vx) / sig), -2, 2);
        const kx = w.sx / S[1], ky = w.sy / S[2], sl = Math.hypot(kx, ky) + 1e-6, load = cl(1.1 - .1 * Fz / w.F0, .62, 1.1), Fm = S[0] * load * Fz * curve(sl, S[3]) * (w.st ? 1 : 1.06 * (1 - .86 * cl(this.slick * 1.6, 0, 1))) * (w.flat ? .55 : 1); Fx = Fm * kx / sl; Fy = Fm * ky / sl; const vs = Math.hypot(w.om * R - vx, vy); w.sl = sl; w.slip = vs;
        if (S[5] > 0 && vs > .1 && sl > 1.1) Fy -= S[5] * .25 * Fz * ss(1.1, 3.5, sl) * Math.min(1, Math.abs(vy) / 5) * vy / vs;   // a sliding wheel ploughs into soft ground
        const low = 1 - ss(.3, 2.2, Math.abs(vx) + Math.abs(vy)); Fy -= low * cl(vy * w.F0 * 1.1, -Fz * .45, Fz * .45); if (low > 0 && (park || hand)) Fx -= low * cl(vx * w.F0 * 1.1, -Fz * .4, Fz * .4);
        const drag = Fz * cl(vx, -1, 1) * (.012 + (w.flat ? .1 : 0) + S[4] * (.045 + .011 * Math.min(18, Math.abs(vx)))); F.addScaledVector(n, Fz).addScaledVector(t, Fx - drag).addScaledVector(l, Fy);
        T.add(cross(r, n, Fz)); b.copy(r).addScaledVector(up, .3); T.add(cross(b, t, Fx - drag)); b.addScaledVector(up, .12); T.add(cross(b, l, Fy));
      } else { w.sx *= .98; w.sy *= .98; w.sl = w.slip = 0; w.vx = vf; }
      w.om += (tq * w.tc * R - Fx * R - w.om * .6) / Iw * h; let Tb = br * m * G * R * (w.st ? .3 : .22) * 1.1; if (Math.abs(w.vx) > 2.5 && w.on) { const over = -w.sx * Math.sign(w.vx) / S[1]; Tb *= cl(1 - (over - .85) * 2.4, .05, 1); } if (!w.st && hand) Tb += m * G * R * .5; if (park) Tb += m * G * R * .3; const dw = Tb / Iw * h; w.om = Math.abs(w.om) < dw ? 0 : w.om - Math.sign(w.om) * dw;
    }
    // it leans, but it wants to stay on its feet
    { const g = W.normal(P.x, P.z, n, 2.2), tilt = 1 - up.dot(g); if (tilt > .09) { b.crossVectors(up, g); T.addScaledVector(b, m * 30 * ss(.09, .4, tilt)); T.addScaledVector(this.w, -m * 1.5 * ss(.09, .4, tilt)); } if (on) T.y -= this.w.y * m * 2.2; }
    this.v.addScaledVector(F, h / m); q0.copy(Q).invert(); T.applyQuaternion(q0); T.x *= h / this.I.x; T.y *= h / this.I.y; T.z *= h / this.I.z; this.w.add(T.applyQuaternion(Q)); this.w.multiplyScalar(1 - .12 * h); const wl = this.w.length(); if (wl > 7) this.w.multiplyScalar(7 / wl);
    P.addScaledVector(this.v, h); if (wl > 1e-6) { q1.setFromAxisAngle(a.copy(this.w).normalize(), this.w.length() * h); Q.premultiply(q1); }
    for (const [x, y, z] of this.hull) { a.set(x, y - this.hcg, z - this.zc).applyQuaternion(Q).add(P); const g = W.h(a.x, a.z); if (a.y < g) { W.normal(a.x, a.z, n, .8); b.copy(a); const d = g - a.y; this.hit(b, n, .05, y > 2 ? .5 : .12); P.addScaledVector(n, Math.min(d * .3, .05)); } }
  }
  // stop the body at a point. k points toward the body. Returns the closing speed
  hit(p, k, bounce, mu) {
    r.copy(p).sub(this.p); vc.crossVectors(this.w, r).add(this.v); const vn = vc.dot(k); if (vn >= 0) return 0; const inv = d => { l.crossVectors(r, d).applyQuaternion(q0.copy(this.q).invert()); return 1 / this.m + l.x * l.x / this.I.x + l.y * l.y / this.I.y + l.z * l.z / this.I.z; };
    const j = -(1 + bounce) * vn / inv(k); this.kick(r, k, j); t.copy(vc).addScaledVector(k, -vn); const tl = t.length(); if (tl > .01) { t.multiplyScalar(-1 / tl); this.kick(r, t, Math.min(mu * j, tl / inv(t))); } return -vn;
  }
  // how easily a point of it gives way along d, and how fast that point moves
  give(p, d) { r.copy(p).sub(this.p); l.crossVectors(r, d).applyQuaternion(q0.copy(this.q).invert()); return 1 / this.m + l.x * l.x / this.I.x + l.y * l.y / this.I.y + l.z * l.z / this.I.z; }
  vel(p, out) { r.copy(p).sub(this.p); return out.crossVectors(this.w, r).add(this.v); }
  push(p, d, j) { r.copy(p).sub(this.p); this.kick(r, d, j); this.still = 0; }
  kick(p, d, j) { this.v.addScaledVector(d, j / this.m); l.crossVectors(p, d).multiplyScalar(j).applyQuaternion(q0.copy(this.q).invert()); l.x /= this.I.x; l.y /= this.I.y; l.z /= this.I.z; this.w.add(l.applyQuaternion(this.q)); }
}
// a turned rectangle A {x, z, yaw, hx, hz} against an upright box or a circle. Gives depth, the way out for A, and where they touch
export function touch(A, s, out) {
  const cy = Math.cos(A.yaw), sy = Math.sin(A.yaw);
  if (s.r) { const dx = s.cx - A.x, dz = s.cz - A.z, lx = cy * dx - sy * dz, lz = sy * dx + cy * dz, qx = cl(lx, -A.hx, A.hx), qz = cl(lz, -A.hz, A.hz); let ex = qx - lx, ez = qz - lz, d = Math.hypot(ex, ez), pen; if (d >= s.r) return null; if (d < 1e-4) { const u = A.hx - Math.abs(lx), v = A.hz - Math.abs(lz); if (u < v) { ex = -Math.sign(lx) || 1; ez = 0; pen = u + s.r; } else { ex = 0; ez = -Math.sign(lz) || 1; pen = v + s.r; } } else { ex /= d; ez /= d; pen = s.r - d; } out.d = pen; out.nx = cy * ex + sy * ez; out.nz = -sy * ex + cy * ez; out.px = A.x + cy * qx + sy * qz; out.pz = A.z - sy * qx + cy * qz; return out; }
  if (s.o) { const o = s.o, dx = A.x - o.x, dz = A.z - o.z, B = {x: dx * o.c - dz * o.s, z: dx * o.s + dz * o.c, yaw: A.yaw - o.yaw, hx: A.hx, hz: A.hz}, h = touch(B, {x0: -o.a, x1: o.a, z0: -o.b, z1: o.b}, out); if (!h) return null; const {nx, nz, px, pz} = h; out.nx = nx * o.c + nz * o.s; out.nz = -nx * o.s + nz * o.c; out.px = o.x + px * o.c + pz * o.s; out.pz = o.z - px * o.s + pz * o.c; return out; }
  const bx = (s.x0 + s.x1) / 2, bz = (s.z0 + s.z1) / 2, hx = (s.x1 - s.x0) / 2, hz = (s.z1 - s.z0) / 2, dx = A.x - bx, dz = A.z - bz; let bd = 1e9, nx = 0, nz = 0;
  for (let i = 0; i < 4; i++) { const a0 = i === 0 ? cy : i === 1 ? sy : i === 2 ? 1 : 0, a1 = i === 0 ? -sy : i === 1 ? cy : i === 2 ? 0 : 1, D = dx * a0 + dz * a1, o = Math.abs(cy * a0 - sy * a1) * A.hx + Math.abs(sy * a0 + cy * a1) * A.hz + Math.abs(a0) * hx + Math.abs(a1) * hz - Math.abs(D); if (o <= 0) return null; if (o < bd - 1e-6) { const g = D < 0 ? -1 : 1; bd = o; nx = a0 * g; nz = a1 * g; } }
  let x = 0, z = 0, k = 0; for (let i = 0; i < 4; i++) { const u = i < 2 ? 1 : -1, v = i & 1 ? -1 : 1, X = A.x + cy * u * A.hx + sy * v * A.hz, Z = A.z - sy * u * A.hx + cy * v * A.hz; if (X > s.x0 - .02 && X < s.x1 + .02 && Z > s.z0 - .02 && Z < s.z1 + .02) { x += X; z += Z; k++; } const U = u > 0 ? s.x1 : s.x0, W = v > 0 ? s.z1 : s.z0, ex = U - A.x, ez = W - A.z; if (Math.abs(cy * ex - sy * ez) < A.hx + .02 && Math.abs(sy * ex + cy * ez) < A.hz + .02) { x += U; z += W; k++; } }
  if (!k) { x = cl(A.x, s.x0, s.x1); z = cl(A.z, s.z0, s.z1); k = 1; } out.d = bd; out.nx = nx; out.nz = nz; out.px = x / k; out.pz = z / k; return out;
}
