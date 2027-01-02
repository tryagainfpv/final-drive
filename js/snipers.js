// A man with a scoped rifle up in a watch tower. A faint red line goes over the ground in front of the wall: that is where he is looking. When he has seen you, it stops, comes to you and settles.
// The moment it stands still on you, he fires, and the bullet goes where the line ends. So it is his warning and his aim in one: run across his view and it trails behind you, get behind something and he has to begin again.
// The host thinks for him. Everybody else is told where the line ends, a few times a second.
import {THREE} from './gfx.js';
import {Beam} from './laser.js';
import {halo} from './mechs.js';
import {fresh} from './actors.js';
import * as A from './audio.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), R1 = v => Math.round(v * 10) / 10, P = new THREE.Vector3();
// how far he sees somebody who walks upright by day, and how hard his bullet hits before armor: three hits for somebody without any
export const FAR = 150, HIT = 42;
export class Snipers {
  constructor(R) { this.R = R; this.b = []; this.g = []; this.told = 0; }
  aimY(T) { return T.y + (T.rv ? 1.7 : T.prone ? .24 : T.crouch ? .85 : 1.2); }
  // can he see him? Through the gaps of the railing, over the wall, not through leaves
  sees(o, T) { return this.R.H.brain.sees(o.x, o.y + (o.crouch ? 1.05 : 1.55), o.z, T.x, this.aimY(T), T.z, T.rv); }
  range(T, q) { const R = this.R, dark = cl((R.t - .6) / .3); return FAR * (T.rv ? 1.15 : (T.prone ? .32 : T.crouch ? .56 : T.moving > 5 ? 1.12 : 1) * (T.see || 1)) * (1 - dark * (T.light || T.rv ? .1 : .42)) * (R.H.murk || 1) * (q && q.up > 0 ? 1.12 : 1); }
  // somewhere on the ground in front of him that he can see
  pick(o) {
    const W = this.R.W, q = o.place, hot = q && q.up > 0 && q.at, S = o.sn9; for (let i = 0; i < 9; i++) { let x, z; if (hot && i < 6) { const a = Math.random() * 6.283, r = rnd(0, 22); x = q.at[0] + Math.sin(a) * r; z = q.at[1] + Math.cos(a) * r; if (hyp(x - o.x, z - o.z) > FAR) continue; } else { const a = S.yaw + rnd(-1.15, 1.15), r = rnd(26, 105); x = o.x + Math.sin(a) * r; z = o.z + Math.cos(a) * r; } const y = W.h(x, z) + .5; if (W.sees(o.x, o.y + 1.5, o.z, x, y, z)) return {x, y, z}; } return {x: o.x + Math.sin(S.yaw) * 45, y: W.h(o.x + Math.sin(S.yaw) * 45, o.z + Math.cos(S.yaw) * 45) + .8, z: o.z + Math.cos(S.yaw) * 45};
  }
  calm(o) { const S = o.sn9; S.s = 1; S.ai = S.sy = 0; S.tg = null; S.n = 0; o.st = 'idle'; o.los = 0; o.sus = 0; o.tg = null; S.go = this.pick(o); S.t = rnd(2, 4); }
  // ---------- one frame of his life, on the computer of the host ----------
  think(o, Ts, dt, H) {
    const R = this.R, S = o.sn9, q = o.place, W = R.W; S.cool -= dt; S.duck -= dt; S.t -= dt; o.mx = o.mz = o.spd = 0; o.crouch = S.duck > 0 ? 1 : 0; o.aiming = true; if (S.hp === undefined) S.hp = o.hp; o.st = S.tg ? 'fight' : 'idle'; if (S.tg) o.tg = S.tg; else if (!(o.sus > 0)) o.los = 0; if (!S.p) { S.p = this.pick(o); S.go = this.pick(o); S.t = 2; }
    if (o.hp < S.hp - 2) { /* hit: he goes down behind the boards for a moment, and then looks for whoever did that */ S.duck = rnd(1.6, 2.8); S.s = Math.min(S.s, 2); S.ai = Math.min(S.ai, .3); S.sy = 0; S.hurt = 1; } S.hp = o.hp;
    // who could he see
    if ((S.lc = (S.lc || 0) - dt) < 0) {
      S.lc = .15; const lx = Math.atan2(S.p.x - o.x, S.p.z - o.z); let b = null, bs = 0; const L = H.more ? [...Ts, ...H.more()] : Ts;
      for (const T of L) { if (T.dead || T.down > 0 || T.team === o.team || T.out || T.mach) continue; const d = hyp(T.x - o.x, T.z - o.z); if (d < 5 || d > 190) continue; const r = this.range(T, q), mine = S.tg === T; if (d > r * (mine ? 1.2 : 1)) continue; const off = Math.abs(wrap(Math.atan2(T.x - o.x, T.z - o.z) - lx)), eye = mine || off < .3 ? 1 : off < .9 ? .5 : q && q.up > 0 ? .5 : .14; if (!this.sees(o, T)) continue; const k = (mine ? 3 : 1) * eye / (.6 + 2.3 * d / r); if (k > bs) { bs = k; b = T; } }
      if (b && b === S.tg) { o.los = 1; S.lost = 0; o.sx = b.x; o.sz = b.z; } else if (S.tg) { o.los = 0; }
      if (!S.tg) { if (b) { if (S.su !== b) { S.su = b; o.sus = 0; } o.sus = (o.sus || 0) + .15 * bs * (S.hurt ? 1.8 : 1); o.tg = b; o.sx = b.x; o.sz = b.z; if (o.sus > .3 && !(S.near > 0)) { S.near = 1.2; S.go = {x: b.x + rnd(-6, 6), y: W.h(b.x, b.z) + .4, z: b.z + rnd(-6, 6)}; } if (o.sus > 1) { S.tg = b; S.s = 2; S.ai = S.sy = 0; S.lost = 0; o.st = 'fight'; o.lost = 0; o.los = 1; S.hurt = 0; } } else o.sus = Math.max(0, (o.sus || 0) - .03); }
    }
    S.near = (S.near || 0) - dt; let T = S.tg; if (T && (T.dead || T.down > 0 || T.out)) { this.calm(o); T = null; }
    if (T && !o.los) { S.lost = (S.lost || 0) + dt; S.sy = 0; S.ai = Math.max(0, S.ai - dt * .8); if (S.lost > 6.5) { this.calm(o); S.go = {x: o.sx + rnd(-4, 4), y: W.h(o.sx, o.sz) + .6, z: o.sz + rnd(-4, 4)}; T = null; } }
    // the line moves: in long sweeps, or after somebody. It is quick to get near and slow to settle, and it cannot quite keep up with somebody who runs across
    const d = T ? hyp(T.x - o.x, T.z - o.z) : hyp(S.p.x - o.x, S.p.z - o.z), to = T ? o.los ? {x: T.x, y: this.aimY(T), z: T.z} : {x: o.sx, y: W.h(o.sx, o.sz) + 1, z: o.sz} : S.go; const ex = to.x - S.p.x, ey = to.y - S.p.y, ez = to.z - S.p.z, e = hyp(ex, ey, ez) || 1e-6;
    // the longer somebody keeps going the same way, the better he knows where to hold. A turn, or a stop, throws him off
    if (T && o.los) { const V = S.v, k = Math.min(1, dt * 2.6); if (S.of === T && dt > 0) for (let i = 0; i < 3; i++) { const u = ((i ? i > 1 ? T.z : T.y : T.x) - S.at[i]) / dt; V[i] += ((Math.abs(u) > 40 ? 0 : u) - V[i]) * k; } S.of = T; S.at = [T.x, T.y, T.z]; } else S.of = null;
    if (!T) S.s = 1; if (S.duck > 0) { S.s = T ? 2 : 1; } else if (T) { const v = Math.min(e * 3.1, 34), k = v * dt / e, h = o.los ? .94 * cl((S.ai - .7) / 1.9) * dt : 0; S.p.x += ex * k + S.v[0] * h; S.p.y += ey * k + S.v[1] * h * .6; S.p.z += ez * k + S.v[2] * h; } else { const v = Math.min(e * 1.1, 9); S.p.x += ex / e * v * dt; S.p.z += ez / e * v * dt; S.p.y += (Math.max(W.h(S.p.x, S.p.z) + .35, W.h(S.p.x, S.p.z)) - S.p.y) * Math.min(1, dt * 6); if (e < 2.5 || S.t < -14) { if (S.t < 0) { S.go = this.pick(o); S.t = rnd(1.2, 3.4); } } }
    if (T && S.duck <= 0) {
      S.ai += o.los ? dt : 0; const tol = .25 + d * .0016, on = o.los && e < tol, need = (S.n ? .7 : 1.35) + d * (S.n ? .006 : .011); S.sy = on ? S.sy + dt : Math.max(0, S.sy - dt * 2); const ready = S.cool <= 0 && o.stun <= 0 && o.los;
      S.s = S.cool > 1.1 ? 4 : S.cool < .6 && o.los && !(o.stun > 0) && S.ai > need - .5 && S.sy > .12 ? 3 : 2; if (ready && (S.ai > need && S.sy > .55 || S.ai > need + 2.4 && e < 3.2)) { this.fire(o, T, H); S.cool = o.gun.rate + rnd(1.5, 2.2); S.ai = 0; S.sy = 0; S.n++; S.shot = 1; if (--o.mag <= 0) { o.mag = o.gun.mag; o.rel = S.cool = o.gun.reload * 1.35 + .6; A.at('reload', o.x, o.z, .8, o.y + 1.3); } }
    }
    const a = Math.atan2(S.p.x - o.x, S.p.z - o.z), L = hyp(S.p.x - o.x, S.p.z - o.z); o.yaw += wrap(a - o.yaw) * Math.min(1, dt * 10); o.pit = cl(Math.atan2(S.p.y - (o.y + 1.4), Math.max(2, L)), -.9, .6); o.aimT = S.ai; o.y += (W.floor(o.x, o.z, o.y) - o.y) * Math.min(1, dt * 12); o.rel > 0 && (o.aiming = false);
  }
  // somebody at the foot of his ladder: no time for aiming, he shoots like everybody else
  close(o, Ts) { const S = o.sn9, r = S.by ? 17 : 12; S.by = Ts.some(T => !T.dead && !(T.down > 0) && !T.out && !T.rv && T.team !== o.team && (S.by || S.tg === T || o.sus > .5 || T.moving > 3) && hyp(T.x - o.x, T.z - o.z) < r) ? 1 : 0; if (S.by) { S.s = 0; S.tg = null; S.ai = S.sy = 0; S.p = null; } return S.by; }
  muzzle(o) { return o.posed && o.a && o.d < 190 ? o.a.muzzle(o.arm, new THREE.Vector3(), o.att) : {x: o.x + Math.sin(o.yaw) * .8, y: o.y + 1.42, z: o.z + Math.cos(o.yaw) * .8}; }
  // the bullet goes where the line ends. Whoever it was meant for is hit if he is still there
  fire(o, T, H) {
    const R = this.R, S = o.sn9, g = o.gun, m = this.muzzle(o), from = {x: o.x, y: m.y, z: o.z}, L = hyp(S.p.x - from.x, S.p.y - from.y, S.p.z - from.z) || 1, s = .0011, d = {x: (S.p.x - from.x) / L + rnd(-s, s), y: (S.p.y - from.y) / L + rnd(-s, s), z: (S.p.z - from.z) / L + rnd(-s, s)}, n = hyp(d.x, d.y, d.z); d.x /= n; d.y /= n; d.z /= n; o.a.kick = .25; R.fx.flash(m.x, m.y, m.z, 1.5); R.fx.puff(m.x, m.y, m.z, .34, '#fff0a0', .07, 0, 0, 0); A.at(g.snd, o.x, o.z, 1.15, m.y);
    let e = R.W.ray(from, d, L + 60, true, false, 2), bit = null, hit = 0, near = 9, by = null; for (const c of R.rvs) { if (c.out || hyp(c.x - o.x, c.z - o.z) > L + 70) continue; const t = c.gap(from.x, from.z) > .5 ? c.ray(from, d, e) : e; if (t < e) { e = t; hit = c === T.rv ? 1 : 0; bit = c.at_; } }
    if (!T.rv) { const X = T.x - from.x, Y = this.aimY(T) - from.y, Z = T.z - from.z, t = X * d.x + Y * d.y + Z * d.z, a = hyp(from.x + d.x * t - T.x, from.z + d.z * t - T.z), v = Math.abs(from.y + d.y * t - this.aimY(T)); if (t < e) { near = a; by = [from.x + d.x * t, from.y + d.y * t, from.z + d.z * t, d.x, d.y, d.z].map(v => Math.round(v * 100) / 100); if (a < (T.roll ? .15 : .3) && v < (T.prone ? .24 : T.crouch ? .55 : .75)) { hit = 1; e = t; } } }
    const w = {x: from.x + d.x * e, y: from.y + d.y * e, z: from.z + d.z * e}; R.fx.ray(m, w, '#ffd8b0', .035, .11); R.fx.burst(w.x, w.y, w.z, 7, T.rv && hit ? ['#ffc93c', '#9fb0b8'] : ['#d8ccb0', '#8a8078'], 3, .06, 2, .5); if (R.N) R.N.shot(g.snd, -o.i - 1, m, [w], 1);
    if (hit && T.rv) { R.hitRV(T.rv, g.dmg * .1, bit); A.at('ting', T.rv.x, T.rv.z, .8, (T.rv.y ?? 0) + 1); }
    else if (hit) { const z = Math.random(), zone = z < .05 ? 'head' : z < .24 ? 'legs' : 'body', b = [d.x * 3.8, .35, d.z * 3.8]; if (T.mate) R.N.to(T.mate.id, {k: 'wound', n: HIT, z: zone, b}); else if (T.a) H.hurt(T, HIT * 1.2, d.x * 1.8, d.z * 1.8, 'gun', zone === 'head', o); else if (T === R.T) { R.blow = b; R.wound(HIT, zone); } }
    else if (near < 2.2 && by) { if (T === R.T) A.whiz(...by); else if (T.mate) R.N.to(T.mate.id, {k: 'whiz', p: by.slice(0, 3), d: by.slice(3)}); }
  }
  // ---------- what everybody sees ----------
  // k: dark and haze. The line is hardly there by day, and you can follow it at night
  step(dt) {
    const R = this.R, c = R.gfx.cam.position, px = 2 * Math.tan(R.gfx.cam.fov * Math.PI / 360) / Math.max(500, innerHeight), host = !R.N || R.N.host, W = R.sky || {}, k = cl((R.t - .42) * 2.2 + (W.fog || 0) * .6 + (W.rain || 0) * .25), me = R.driving ? R.rv : R.p; let n = 0; const tell = host && R.N && (this.nt = (this.nt || 0) - dt) < 0 ? [] : null; if (tell) this.nt = .12;
    for (const o of R.H.l) {
      const S = o.sn9; if (!S || o.dead || o.down > 0) { continue; } if (!host) { S.age = (S.age || 0) + dt; if (S.age > 1.2 || !S.q) { S.p = null; continue; } if (!S.p) S.p = {...S.q}; const a = Math.min(1, dt * 11); S.p.x += (S.q.x - S.p.x) * a; S.p.y += (S.q.y - S.p.y) * a; S.p.z += (S.q.z - S.p.z) * a; }
      if (!S.p || S.by) continue; if (tell && (R.H.close || []).includes(o)) tell.push([o.i, R1(S.p.x), Math.round(S.p.y * 100) / 100, R1(S.p.z), S.duck > 0 || o.rel > 0 ? 0 : S.s]); const st = host ? S.duck > 0 || o.rel > 0 ? 0 : S.s : S.q.s; if (!st || hyp(o.x - c.x, o.z - c.z) > 230 || n > 5) continue;
      const m = this.muzzle(o), L = hyp(S.p.x - m.x, S.p.y - m.y, S.p.z - m.z) || 1, d = {x: (S.p.x - m.x) / L, y: (S.p.y - m.y) / L, z: (S.p.z - m.z) / L}; let e = S.e ?? L; if ((S.ct = (S.ct || 0) - dt) < 0 || !S.e) { S.ct = .06; e = S.e = R.las.cast(m, d, Math.min(190, L + 40), null, o); }
      S.lk += ((st === 3 ? 1 : st === 4 ? -.55 : 0) - S.lk) * Math.min(1, dt * 9); const B = this.b[n] || (this.b[n] = new Beam(R.scene)), G = this.g[n] || (this.g[n] = halo(R.scene, '#ff3a28', .3)); n++; const b = {x: m.x + d.x * e, y: m.y + d.y * e, z: m.z + d.z * e}, pow = (.42 - .2 * k) * (1 + .7 * Math.max(0, S.lk)) * (1 + Math.min(0, S.lk)); /* by day there has to be more of it, or the sun drowns it */ B.long(m, b, pow, e < 188, px, R.time, c, 1 - k);
      // the glass of his scope catches the light of it. The more it looks at you, the more you see of it
      const X = c.x - m.x, Y = c.y - m.y, Z = c.z - m.z, l = hyp(X, Y, Z) || 1, f = Math.max(0, (X * d.x + Y * d.y + Z * d.z) / l), gl = (.16 + .84 * f ** 60) * (.5 + .5 * k) * (1 + .5 * Math.max(0, S.lk)) * (st === 4 ? .4 : 1); G.visible = true; G.position.set(m.x + X / l * .3, m.y + Y / l * .3, m.z + Z / l * .3); G.scale.setScalar((.1 + l * .0055) * (.55 + gl)); G.material.opacity = cl(gl * .85);
      if (!this.told && st > 1 && hyp(b.x - me.x, b.z - me.z) < 3 && !R.over) { this.told = 1; R.ui.say('A sniper has his laser on you. Get behind something before it settles', 'bad', 'aim'); }
    }
    for (let i = n; i < this.b.length; i++) { this.b[i].hide(); this.g[i].visible = false; } if (tell && tell.length) R.tell({k: 'sn', l: tell});
  }
  heard(l) { const H = this.R.H; for (const [i, x, y, z, s] of l) { const o = H.l.find(o => o.i === i); if (!o || ![x, y, z].every(Number.isFinite)) continue; const S = o.sn9 || (o.sn9 = fresh(o.yaw)); S.q = {x, y, z, s}; S.age = 0; } }
  free() { for (const b of this.b) b.free(); for (const g of this.g) { this.R.scene.remove(g); g.material.dispose(); } this.b = []; this.g = []; }
}
