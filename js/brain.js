// How they fight. Each of them looks for something to stand behind, shoots from there and comes out only for a reason. A squad shares what it knows:
// some keep your head down while one of them moves, closer or round your side. Scavs do a bit of this, soldiers most of it, other crews all of it and fast.
import {kindOf} from './sfx.js';
import {rect} from './geo.js';
import {at as sndAt} from './audio.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// react: seconds until the first shot. acc: how far the shots stray. peek: how long he shows himself. rest: how long he stays down. tempo: seconds between moves of the squad. go: how many of them may move at once.
// flank: how often a move goes round the side. sup: shoots at where you were to keep you down. look: how far he looks for cover. run: how fast he crosses the open
export const SKILL = [
  {react: 1, acc: 1, peek: [1.1, 2.4], rest: [1.2, 3], tempo: [7, 12], go: .3, flank: .25, sup: .25, look: 11, run: 1, tries: 7, nade: 0, heal: 0, burst: 1},
  {react: .72, acc: .8, peek: [1, 2.1], rest: [.8, 1.9], tempo: [4.5, 7.5], go: .36, flank: .45, sup: .65, look: 16, run: 1.1, tries: 11, nade: .3, heal: 0, burst: 1.15},
  {react: .46, acc: .6, peek: [.8, 1.7], rest: [.5, 1.3], tempo: [2.6, 4.8], go: .45, flank: .62, sup: .9, look: 22, run: 1.14, tries: 15, nade: .7, heal: 1, burst: 1.3}
];
export const skill = o => o.team ? 2 : o.army ? 1 : 0;
const MEM = 24;
export class Brain {
  constructor(H) { this.H = H; this.G = new Map(); this.t = 0; this.turn = 0; this.boom = 0; }
  get W() { return this.H.W; }
  // walls, hills and RVs are in the way of the eye
  sees(ax, ay, az, bx, by, bz, skip) { if (!this.W.sees(ax, ay, az, bx, by, bz)) return false; const R = this.W.rigs; if (!R) return true; const dx = bx - ax, dy = by - ay, dz = bz - az, l = hyp(dx, dy, dz) || 1; for (const q of R) { if (q.out || q === skip) continue; const t = cl(((q.x - ax) * dx + (q.z - az) * dz) / (dx * dx + dz * dz || 1)); if (hyp(ax + dx * t - q.x, az + dz * t - q.z) > 6.5) continue; if (q.ray({x: ax, y: ay, z: az}, {x: dx / l, y: dy / l, z: dz / l}, l) < l - .05) return false; } return true; }
  // a parked RV is as good as a wall
  rigs(x, z, R) { const l = []; for (const q of this.W.rigs || []) { if (q.out || Math.abs(q.f) > .6 || hyp(q.x - x, q.z - z) > R + 5) continue; const m = (q.v.front + q.v.rear) / 2, [a, b] = q.at(0, m), s = q.cv9 || (q.cv9 = {}); s.o = rect(a, b, 1.28, (q.v.front - q.v.rear) / 2, q.yaw); s.y0 = q.y; s.y1 = q.y + 3; s.rig = 1; l.push(s); } return l; }
  step(dt) { this.t += dt; this.bud = 2; /* a few hard questions in each frame, not all at once */ if ((this.tk = (this.tk || 0) - dt) < 0) { this.tk = .25; this.plan(.25); } }
  group(o) { const k = o.team ? 't' + o.team : o.place && o.place.up > 0 ? o.place : 's' + o.squad; let g = this.G.get(k); if (!g) this.G.set(k, g = {k, men: [], know: new Map(), next: this.t + rnd(1.5, 4), nade: this.t + rnd(5, 12), used: this.t}); g.used = this.t; return g; }
  // somebody of the squad sees him, or hears him run
  spot(g, T, heard = 0) { let k = g.know.get(T); if (!k) g.know.set(T, k = {x: T.x, y: T.y, z: T.z, t: this.t, still: this.t, sx: T.x, sz: T.z}); k.x = T.x + (heard ? rnd(-2, 2) : 0); k.y = T.y; k.z = T.z + (heard ? rnd(-2, 2) : 0); k.t = this.t - (heard ? .8 : 0); if (hyp(T.x - k.sx, T.z - k.sz) > 2.6) { k.sx = T.x; k.sz = T.z; k.still = this.t; } return k; }
  // from where he shoots at us
  eyes(T, k) { return {x: k.x, y: k.y + (T.rv ? 2 : this.t - k.t < .6 && T.prone ? .4 : 1.45), z: k.z}; }
  // ---------- a fight, one man, one frame ----------
  // returns where to go and where to look
  fight(o, T, dt, c) {
    const W = this.W, K = SKILL[skill(o)], g = this.group(o), b = o.bn || (o.bn = {st: 'new', t: 0, hp: o.hp, hits: 0, peeks: 0}), out = this.out = this.out || {}; out.mx = out.mz = out.sp = 0; out.face = null; if (g.tick !== this.t) { g.tick = this.t; g.men = []; } g.men.push(o); b.seen = this.t; b.T = T;
    if (o.los) { this.spot(g, T); if (!b.los) { b.los = 1; if (this.t - (b.lt ?? -9) > .9) o.cd = Math.max(o.cd, K.react * rnd(.3, .62) + c.d * .003); } b.lt = this.t; } else { b.los = 0; if (c.d < 22 && (T.moving || 0) > 3 && (b.ear = (b.ear || 0) - dt) < 0) { b.ear = .5; this.spot(g, T, 1); } } const k = g.know.get(T) || this.spot(g, T), age = this.t - k.t; if (age < 1.5) o.lost = Math.min(o.lost, .5);
    const E = this.eyes(T, k), ex = E.x - o.x, ez = E.z - o.z, D = hyp(ex, ez) || 1, aim = Math.atan2(ex, ez); b.t -= dt; b.sup = Math.max(0, (b.sup || 0) - dt); if (o.hp < b.hp - 2) { b.hits++; b.hurt = this.t; b.sup = Math.max(b.sup, skill(o) > 1 ? .5 : 1.1); } b.hp = o.hp; o.acc = K.acc * (b.sup > 0 && b.st !== 'peek' ? 1.25 : 1); if (o.aimT < .6 && skill(o) > 1 && o.aiming) o.aimT = .6 + o.aimT * .3; const fixed = o.post && o.post.tower;
    // he lost sight of what hides him: somebody came round
    if (b.c && !fixed && (b.ck = (b.ck || rnd(.1, .5)) - dt) < 0) { b.ck = .45; if (b.st === 'hide' && age < 1.2 && o.los && o.crouch) { b.bare = (b.bare || 0) + 1; if (b.bare > 1) { b.c = null; b.st = 'new'; b.bare = 0; } } else b.bare = 0; }
    if (fixed && !b.c) { b.c = {x: o.x, z: o.z, px: o.x, pz: o.z, over: 1, fixed: 1}; b.st = 'hide'; b.t = rnd(.2, .8); }
    // ---------- what now? ----------
    if (b.st === 'new') { if (!this.find(o, g, T, E, 'near')) { if (b.none) this.open(o, T, dt, c, out, D, aim, age); else out.face = aim; } }
    if (b.st === 'run') this.run(o, g, T, dt, c, out, D, aim, K);
    else if (b.st === 'hide') this.hide(o, g, T, dt, c, out, D, aim, age, K, E);
    else if (b.st === 'peek') this.peek(o, g, T, dt, c, out, D, aim, age, K, E, k);
    else if (b.st === 'hunt') this.hunt(o, g, T, dt, c, out, D, aim, age, k);
    return out;
  }
  // caught where there is nothing to hide behind: keep moving sideways and shoot
  open(o, T, dt, c, out, D, aim, age) {
    const b = o.bn, K = SKILL[skill(o)], r = o.T; if ((b.jt = (b.jt || 0) - dt) < 0) { b.jt = rnd(.7, 1.7); b.js = Math.random() < .5 ? 1 : -1; b.jf = D > r.far ? 1 : D < r.near * .6 ? -.9 : rnd(-.4, .4); } const s = b.js, f = b.jf; if (o.los) { let x = Math.sin(aim) * f + Math.cos(aim) * s, z = Math.cos(aim) * f - Math.sin(aim) * s; const l = hyp(x, z) || 1; if (this.H.stuck(o.x + x / l * 1.1, o.z + z / l * 1.1, o.y)) { b.js = -s; } else { out.mx = x / l; out.mz = z / l; out.sp = o.rel > 0 ? 3.6 : 2.1; } out.face = aim; this.shoot(o, T, dt, c, K); }
    else if (age > 1.2) { const w = c.nav.way(o.x, o.z, o.y, c.way); if (w) { out.mx = w.x; out.mz = w.z; out.sp = 2.6; } else { out.mx = Math.sin(aim); out.mz = Math.cos(aim); out.sp = 2.4; } o.aiming = D < 30; out.face = aim; } else { out.face = aim; o.crouch = 1; }
    if (b.none < this.t) { b.none = 0; b.st = 'new'; }
  }
  // on the way to the next cover
  run(o, g, T, dt, c, out, D, aim, K) {
    const b = o.bn, C = b.c; if (!C) { b.st = 'new'; return; } const P = b.path, i = b.pi || 0, q = P && i < P.length ? P[i] : [C.x, C.z], dx = q[0] - o.x, dz = q[1] - o.z, d = hyp(dx, dz), last = !P || i >= P.length - 1; if (d < (last ? .35 : .75)) { if (!last) b.pi = i + 1; else { b.st = 'hide'; b.t = b.sup > 0 ? rnd(.6, 1.2) : rnd(.15, .5) * (2.2 - K.react); b.hits = 0; b.peeks = 0; b.at = this.t; o.crouch = 1; out.face = aim; return; } }
    out.mx = dx / (d || 1); out.mz = dz / (d || 1); out.sp = o.sp * K.run; const ahead = Math.cos(wrap(Math.atan2(dx, dz) - aim)); if (o.los && o.rel <= 0 && (D < 11 || ahead > .35 && D < 26) && !(b.sup > 0 && D > 9) && o.mag > 0) { out.sp = Math.min(out.sp, 3.1); out.face = aim; this.shoot(o, T, dt, c, K, 1.5); }
    if ((b.pt = (b.pt || .8) - dt) < 0) { b.pt = .8; if (b.px !== undefined && hyp(o.x - b.px, o.z - b.pz) < .35) { if (++b.stk > 1) { C.s && (C.s.bad = this.t + 12); b.c = null; b.st = 'new'; b.stk = 0; } } else b.stk = 0; b.px = o.x; b.pz = o.z; } if (this.t > b.till) { b.c = null; b.st = 'new'; }
  }
  // down behind it: get his breath, load, patch himself up, and wait for the right moment
  hide(o, g, T, dt, c, out, D, aim, age, K, E) {
    const b = o.bn, C = b.c; if (!C) { b.st = 'new'; return; } o.crouch = 1; out.face = aim; if (!C.fixed) { const dx = C.x - o.x, dz = C.z - o.z, d = hyp(dx, dz); if (d > .3) { out.mx = dx / d; out.mz = dz / d; out.sp = d > 1 ? o.sp : 2; } } if (o.rel <= 0 && o.mag < Math.ceil(o.gun.mag * (b.sup > 0 ? .5 : .34)) && o.gun.mag > 1) this.load(o);
    if (K.heal && o.hp < o.max * .5 && (o.kits ?? (o.kits = 2)) > 0 && !(b.heal > 0) && age > .3) { b.heal = 3.4; o.kits--; } if (b.heal > 0) { b.heal -= dt; o.busy = .15; if (b.heal <= 0) { o.hp = Math.min(o.max, o.hp + 38); b.hp = o.hp; } return; }
    if (o.los && o.rel <= 0 && (D < 9 || b.bare && skill(o))) { out.sp = 0; this.shoot(o, T, dt, c, K); b.t = Math.min(b.t, .2); if (D < 9) b.sup = 0; } if (o.rel > 0 || b.sup > 0) { b.t = Math.max(b.t, .15); return; } if (b.t > 0) return;
    // nobody has seen him for a while. Two go and look, the others keep their guns on the place
    b.st = 'peek'; b.peeks++; b.pk = 0; b.t = rnd(...K.peek) * (b.cover > this.t ? 1.7 : 1); b.shot = 0; if (C.alt && (b.hits > 0 || Math.random() < .4)) { const a = [C.px, C.pz]; C.px = C.alt[0]; C.pz = C.alt[1]; C.alt = a; } b.hits = 0; b.low = skill(o) > 0 && !C.over && Math.random() < .45;
  }
  // up or out to the side, shoot, and down again before he answers
  peek(o, g, T, dt, c, out, D, aim, age, K, E, k) {
    const b = o.bn, C = b.c; if (!C) { b.st = 'new'; return; } const dx = C.px - o.x, dz = C.pz - o.z, d = hyp(dx, dz); o.crouch = b.low ? 1 : 0; out.face = aim; o.aiming = true; if (d > .16 && !C.fixed) { out.mx = dx / d; out.mz = dz / d; out.sp = Math.min(2.7, .8 + d * 4); } b.pk += dt; const back = t => { b.st = 'hide'; b.t = t; };
    if (b.hurt > this.t - .25 && b.hurt > (b.hh || 0)) { b.hh = b.hurt; if (!C.fixed || skill(o)) return back(rnd(...K.rest) * 1.5); } if (o.mag <= 0) { if (o.rel <= 0) this.load(o); return back(rnd(...K.rest)); }
    if (o.los) { if (this.shoot(o, T, dt, c, K)) b.shot++; } else if (d < .3 && age < 7 && (b.cover > this.t || age < 2.5 && Math.random() < K.sup * dt * 2.5 || b.spray > this.t)) { if (!(b.spray > this.t)) b.spray = this.t + rnd(.5, 1.2); this.shoot(o, {x: k.x + rnd(-.5, .5), y: k.y - .15, z: k.z + rnd(-.5, .5), crouch: 1, gone: 1}, dt, c, K, 1.3); } // at where he was, so that he stays there
    if (b.t < 0 && !(o.burst > 0 && o.los)) { if (o.los && o.hp > o.max * .6 && !(b.sup > 0) && b.pk < 4.5 && Math.random() < .5) { b.t = rnd(.4, .9); return; } back(rnd(...K.rest) * (age > 3 ? 1.4 : 1)); }
  }
  // nobody knows where he is. To where he was last, gun up, from corner to corner
  hunt(o, g, T, dt, c, out, D, aim, age, k) {
    const b = o.bn; if (age < .7) { b.st = 'new'; b.c = null; return; } const P = b.path, i = b.pi || 0; if (!P || i >= P.length || this.t > b.till) { g.clear = this.t; b.st = 'new'; b.c = null; return; } const q = P[i], dx = q[0] - o.x, dz = q[1] - o.z, d = hyp(dx, dz); if (d < .8) b.pi = i + 1; out.mx = dx / (d || 1); out.mz = dz / (d || 1); out.sp = 2.7; o.aiming = true; out.face = D < 14 || i >= P.length - 2 ? aim : Math.atan2(dx, dz); if (o.los) { b.st = 'new'; b.c = null; }
    if ((b.pt = (b.pt || .9) - dt) < 0) { b.pt = .9; if (b.px !== undefined && hyp(o.x - b.px, o.z - b.pz) < .3) { b.st = 'new'; b.c = null; } b.px = o.x; b.pz = o.z; }
  }
  load(o) { o.rel = o.gun.reload * (1.35 - skill(o) * .12); o.mag = o.gun.mag; o.burst = 0; sndAt('reload_' + kindOf(o.gun), o.x, o.z, .8, o.y + 1.3); }
  // pulls the trigger when the gun is on him. In bursts: long ones close by, single shots far off
  shoot(o, T, dt, c, K, loose = 1) {
    o.aiming = true; if (o.rel > 0) return 0; if (o.mag <= 0) { this.load(o); return 0; } const face = Math.atan2(T.x - o.x, T.z - o.z), d = hyp(T.x - o.x, T.z - o.z); o.aimT += dt; if (o.cd > 0 || o.stun > 0 || Math.cos(face - o.yaw) < .97) return 0; const G = o.gun; if (o.burst <= 0) o.burst = G.pellets || G.rate > .8 ? 1 : G.auto ? Math.round((d < 11 ? rnd(5, 9) : d < 28 ? rnd(3, 6) : rnd(2, 4)) * K.burst) : Math.floor(rnd(1, 4)); o.burst--; o.mag--; const hot = 1 + Math.min(1, Math.max(0, (T.hot || 0) - 1) * .13);
    o.cd = o.burst > 0 ? Math.max(G.rate * 1.12, .09) : (rnd(.45, 1.1) * (.5 + K.react * .7) + (G.rate > .6 ? .5 : 0)) * hot; o.a.kick = Math.min(.25, G.kick * 4); const a = o.acc; o.acc = a * loose; c.on.shotAt(o, c.eye, T); o.acc = a; return 1;
  }
  // ---------- something to stand behind ----------
  // mode: near: just get safe. push: closer to him. flank: round his side. back: further away. Returns true once he is on his way
  find(o, g, T, E, mode) {
    const b = o.bn; if (b.none > this.t && mode === 'near' || this.bud <= 0) return false; this.bud--; const W = this.W, H = this.H, K = SKILL[skill(o)], ro = o.T, ex = E.x - o.x, ez = E.z - o.z, D = hyp(ex, ez) || 1, R = mode === 'near' ? K.look : K.look * 1.25, far = o.role === 'rifleman' || o.role === 'raider' && ro.far > 30, want = cl(D, ro.near * .8, ro.far), A = g.axis ?? Math.atan2(-ex, -ez), L = [], mates = g.men.filter(q => q !== o && q.bn && q.bn.c).map(q => q.bn.c), leash = o.sq ? 60 : o.place && o.place.up > 0 ? 180 : 88;
    const nx = o.x + (mode === 'push' || mode === 'flank' ? ex / D * Math.min(R * .5, D * .4) : 0), nz = o.z + (mode === 'push' || mode === 'flank' ? ez / D * Math.min(R * .5, D * .4) : 0); for (const s of [...W.near(nx, nz, R), ...this.rigs(nx, nz, R)]) {
      if (s.pass || s.see || s.bad > this.t || s.y0 > o.y + .9 || s.y1 < o.y + .72) continue; const cx = s.r ? s.cx : s.o ? s.o.x : (s.x0 + s.x1) / 2, cz = s.r ? s.cz : s.o ? s.o.z : (s.z0 + s.z1) / 2; if (s.r && s.r < .17) continue; const dx = cx - E.x, dz = cz - E.z, l = hyp(dx, dz) || 1; if (l < 3.2) continue; const ux = dx / l, uz = dz / l, px = uz, pz = -ux, hgt = s.y1 - o.y, low = hgt < 1.38; let w, dep, O = null; if (s.r) w = dep = s.r; else { O = s.o || {a: (s.x1 - s.x0) / 2, b: (s.z1 - s.z0) / 2, c: 1, s: 0}; const c = O.c, n = O.s, ax = [c, -n], bx = [n, c]; w = Math.abs(px * ax[0] + pz * ax[1]) * O.a + Math.abs(px * bx[0] + pz * bx[1]) * O.b; dep = Math.abs(ux * ax[0] + uz * ax[1]) * O.a + Math.abs(ux * bx[0] + uz * bx[1]) * O.b; } if (w < .2 || w > 40) continue;
      const add = (x, z, qx, qz, over, alt) => { const r = hyp(x - o.x, z - o.z); if (r > R * 1.3 || hyp(x - o.hx, z - o.hz) > leash && !o.sq) return; const de = hyp(x - E.x, z - E.z); let v = r * (mode === 'near' ? 1.1 : .35) + Math.abs(de - want) * (mode === 'near' ? .22 : .1) + Math.random() * 1.6 - (over ? .6 : 0) - Math.min(w, 1.2) * .8 - (s.y1 - o.y > 1.38 && !over ? .3 : 0); if (de < ro.near * .5) v += 6; if (mode === 'push') { if (de > D - 2.5) return; v += Math.max(0, ro.near * .8 - de) * 1.2 - (D - de) * .35; } else if (mode === 'flank') { const a = Math.abs(wrap(Math.atan2(x - E.x, z - E.z) - A)); if (a < .5) return; v -= Math.min(a, 1.7) * 7; } else if (mode === 'back') { if (de < D + 2) return; } for (const m of mates) { const q = hyp(m.x - x, m.z - z); if (q < 1.6) return; if (q < 4) v += (4 - q) * 1.1; } if (b.c && hyp(b.c.x - x, b.c.z - z) < 1.5) return; L.push({x, z, px: qx, pz: qz, over, alt, v, s, w}); };
      if (low) { const n = w > 1.3 ? [-.55, 0, .55] : [0]; for (const q of n) { const x = cx + ux * (dep + .46) + px * w * q, z = cz + uz * (dep + .46) + pz * w * q; add(x, z, x - ux * .1, z - uz * .1, 1); } } else if (w < .62) { const x = cx + ux * (dep + .5), z = cz + uz * (dep + .5), e = w + .42; add(x, z, x + px * e, z + pz * e, 0, [x - px * e, z - pz * e]); } else for (const q of [-1, 1]) { // the two ends of it, as he sees them
        const back = O ? this.edge(s, O, cx, cz, ux, uz, px, pz, q) : [cx + ux * s.r * .75 + px * q * s.r * .66, cz + uz * s.r * .75 + pz * q * s.r * .66]; add(back[0] + ux * .46 - px * q * .42, back[1] + uz * .46 - pz * q * .42, back[0] + ux * .5 + px * q * .5, back[1] + uz * .5 + pz * q * .5, 0); }
    }
    L.sort((p, q) => p.v - q.v); let n = 0; for (const q of L) { if (n++ > K.tries) break; const y = W.floor(q.x, q.z, o.y + .4, .5); if (Math.abs(y - o.y) > 1.3 || H.stuck(q.x, q.z, y) || W.near(q.x, q.z, .3).some(s => !s.pass && s.y1 > y + .4 && s.y0 < y + 1.3 && W.off2(s, q.x, q.z) < .24)) continue; if (this.sees(E.x, E.y, E.z, q.x, y + .85, q.z)) continue; let ok = this.sees(E.x, E.y, E.z, q.px, y + (q.over ? 1.5 : 1.35), q.pz); if (ok && H.stuck(q.px, q.pz, y) && !q.over) ok = false; if (!ok && q.alt && this.sees(E.x, E.y, E.z, q.alt[0], y + 1.35, q.alt[1])) { q.px = q.alt[0]; q.pz = q.alt[1]; q.alt = null; ok = true; } if (!ok && mode !== 'back' && mode !== 'near') continue; if (!ok && n < 7) continue;
      const r = hyp(q.x - o.x, q.z - o.z), P = r > 3.2 ? this.path(o, q.x, q.z, mode === 'flank' ? E : mode === 'push' ? E : null, mode === 'flank' ? 3 : 1.4) : null; if (r > 3.2 && !P) { q.s.bad = this.t + 8; if (this.bud-- <= 0) break; continue; } b.c = q; b.path = P; b.pi = 0; b.st = 'run'; b.mode = mode; b.stk = 0; b.pt = .8; b.px = undefined; b.till = this.t + 3 + (P ? P.length * .9 : 2) / Math.max(2, o.sp * .4) + r * .35; b.none = 0; return true; }
    if (mode === 'near') b.none = this.t + rnd(1.2, 2.4); return false;
  }
  // the corner that sticks out furthest to one side, on the side away from him
  edge(s, O, cx, cz, ux, uz, px, pz, q) { const c = O.c, n = O.s; let b = null, v = -1e9; for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = c * O.a * i + n * O.b * j, z = -n * O.a * i + c * O.b * j, k = (x * px + z * pz) * q * 1 + (x * ux + z * uz) * .55; if (k > v) { v = k; b = [cx + x, cz + z]; } } return b; }
  // a way there over the next few houses, if possible where he cannot look
  path(o, X, Z, E, shy) {
    this.bud--; const W = this.W, H = this.H, S = .95, N = 61, h = N >> 1, ox = o.x, oz = o.z, gi = Math.round((X - ox) / S) + h, gj = Math.round((Z - oz) / S) + h; if (gi < 1 || gj < 1 || gi > N - 2 || gj > N - 2) return null; const cost = this.cs = this.cs || new Float32Array(N * N), from = this.fr = this.fr || new Int16Array(N * N), fl = this.fl = this.fl || new Int8Array(N * N), vis = this.vs = this.vs || new Int8Array(N * N), ys = this.ys = this.ys || new Float32Array(N * N); cost.fill(1e9); fl.fill(0); vis.fill(0); const s0 = h * N + h, goal = gj * N + gi; cost[s0] = 0; from[s0] = -1; ys[s0] = o.y; const Q = [[hyp(gi - h, gj - h), s0]]; let n = 0; const push = e => { let i = Q.push(e) - 1; while (i) { const p = i - 1 >> 1; if (Q[p][0] <= Q[i][0]) break; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, pop = () => { const t = Q[0], e = Q.pop(); if (Q.length) { Q[0] = e; let i = 0; for (;;) { let m = i * 2 + 1; if (m >= Q.length) break; if (m + 1 < Q.length && Q[m + 1][0] < Q[m][0]) m++; if (Q[m][0] >= Q[i][0]) break; [Q[m], Q[i]] = [Q[i], Q[m]]; i = m; } } return t; };
    while (Q.length && n++ < 750) { const [, u] = pop(); if (fl[u] === 2) continue; fl[u] = 2; if (u === goal) { const P = []; for (let v = u; v >= 0 && v !== s0; v = from[v]) P.push([ox + (v % N - h) * S, oz + ((v / N | 0) - h) * S]); P.reverse(); const o2 = [], clear = (a, c) => { const d = hyp(c[0] - a[0], c[1] - a[1]), m = Math.ceil(d / .55); for (let i = 1; i < m; i++) if (H.stuck(a[0] + (c[0] - a[0]) * i / m, a[1] + (c[1] - a[1]) * i / m, o.y)) return false; return true; }; let a = [ox, oz]; if (!E) { for (let i = 0; i < P.length;) { let j = Math.min(P.length - 1, i + 7); while (j > i && !clear(a, P[j])) j--; o2.push(P[j]); a = P[j]; i = j + 1; } } else o2.push(...P.filter((_, i) => i % 2 || i === P.length - 1)); o2[o2.length - 1] = [X, Z]; return o2; }
      const ui = u % N, uj = u / N | 0; for (let di = -1; di < 2; di++) for (let dj = -1; dj < 2; dj++) { if (!di && !dj) continue; const i = ui + di, j = uj + dj; if (i < 1 || j < 1 || i > N - 2 || j > N - 2) continue; const v = j * N + i; if (fl[v] > 1 || fl[v] < 0) continue; const x = ox + (i - h) * S, z = oz + (j - h) * S; if (!fl[v]) { const y = W.floor(x, z, ys[u] + .3, .5); if (Math.abs(y - ys[u]) > .75 || H.stuck(x, z, y) && v !== goal) { fl[v] = -1; continue; } ys[v] = y; fl[v] = 1; } let c = di && dj ? 1.414 : 1; if (E) { const i3 = Math.floor(i / 3) * 3 + 1, j3 = Math.floor(j / 3) * 3 + 1, q = j3 * N + i3; if (!vis[q]) vis[q] = this.sees(E.x, E.y, E.z, ox + (i3 - h) * S, ys[v] + 1.2, oz + (j3 - h) * S) ? 2 : 1; if (vis[q] > 1) c += shy; } const k = cost[u] + c; if (k < cost[v]) { cost[v] = k; from[v] = u; push([k + hyp(gi - i, gj - j), v]); } } } return null;
  }
  // ---------- what the squad does, four times a second ----------
  plan(dt) {
    for (const [k, g] of this.G) {
      if (this.t - g.used > 30) { this.G.delete(k); continue; } const M = g.men.filter(o => !o.dead && !(o.down > 0) && o.st === 'fight' && o.bn && this.t - o.bn.seen < .5 && o.gun && !o.fix); for (const [T, q] of g.know) if (T.dead || this.t - q.t > MEM) g.know.delete(T); if (!M.length) continue; const L = M[0], K = SKILL[Math.max(...M.map(skill))]; let T = null, age = 1e9; for (const o of M) { const q = g.know.get(o.bn.T); if (q && this.t - q.t < age) { age = this.t - q.t; T = o.bn.T; } } if (!T) continue; const q = g.know.get(T), E = this.eyes(T, q);
      let ax = 0, az = 0; for (const o of M) { const d = hyp(o.x - q.x, o.z - q.z) || 1; ax += (o.x - q.x) / d; az += (o.z - q.z) / d; } g.axis = Math.atan2(ax, az); const moving = M.filter(o => o.bn.st === 'run' && o.bn.mode !== 'near' || o.bn.st === 'hunt').length, free = M.filter(o => o.bn.st === 'hide' && !(o.post && o.post.tower) && o.rel <= 0 && !(o.bn.heal > 0) && o.bn.mode9 !== 1);
      // hurt badly, and somebody else is still standing: get out of the line of fire
      for (const o of M) if (skill(o) && o.hp < o.max * .34 && o.bn.st === 'hide' && !(o.bn.fled > this.t - 25) && M.length > 1) { o.bn.fled = this.t; if (this.find(o, g, T, E, 'back')) break; }
      // he sits still and we know where: something to make him move
      if (age < 9 && this.t - q.still > (K.react < .5 ? 4 : 7) && this.t > g.nade && this.t > this.boom && !T.rv && !T.a) { const o = M.filter(o => (o.nd ?? (o.nd = Math.random() < SKILL[skill(o)].nade ? skill(o) > 1 ? 2 : 1 : 0)) > 0 && o.bn.st === 'hide' && o.rel <= 0).map(o => ({o, d: hyp(o.x - q.x, o.z - q.z)})).filter(e => e.d > 9 && e.d < 27).sort((a, b) => a.d - b.d)[0]; if (o && !M.some(m => hyp(m.x - q.x, m.z - q.z) < 8.5) && this.lob(o.o, q)) { o.o.nd--; g.nade = this.t + rnd(13, 24); this.boom = this.t + 7; continue; } g.nade = Math.max(g.nade, this.t + 1); }
      if (this.t < g.next || this.bud < 1) continue; if (moving >= Math.max(1, Math.round(M.length * K.go))) continue; if (!free.length) { g.next = this.t + .5; continue; } g.next = this.t + rnd(...K.tempo) * (M.length < 2 ? 1.7 : 1);
      const d = o => hyp(o.x - q.x, o.z - q.z), pick = free.filter(o => !(o.bn.sup > 0)); if (!pick.length) continue;
      if (age > 6) { const n = M.length > 3 ? 2 : 1, l = pick.sort((a, b) => d(a) - d(b)).slice(0, n); for (const o of l) { const P = d(o) < 27 ? this.path(o, q.x + rnd(-2, 2), q.z + rnd(-2, 2), null, 0) : null; if (P) { Object.assign(o.bn, {st: 'hunt', path: P, pi: 0, till: this.t + 4 + P.length * 1.2, pt: .9, px: undefined}); } else if (!this.find(o, g, T, E, 'push') && o.bn.c && o.bn.c.s) o.bn.c.s.bad = 0; } for (const o of M) if (!l.includes(o)) o.bn.cover = this.t + 3; continue; }
      const o = pick[Math.floor(Math.random() * pick.length)], D = d(o), close = D < o.T.near * .75, burned = o.bn.peeks > 3; if (M.length < 2 && !burned && !(D > o.T.far) && Math.random() < .6) continue; /* a good place is not given up for nothing */
      const mode = close ? burned ? 'flank' : null : Math.random() < K.flank || g.flanked === undefined ? 'flank' : 'push'; if (!mode) continue; if (this.find(o, g, T, E, mode) || mode === 'flank' && Math.random() < .5 && this.find(o, g, T, E, 'push')) { g.flanked = mode === 'flank' ? this.t : g.flanked; for (const m of M) if (m !== o) { m.bn.cover = this.t + 3.2; if (m.bn.st === 'hide' && !(m.bn.sup > 0)) m.bn.t = Math.min(m.bn.t, rnd(0, .35)); } } // the others keep his head down meanwhile
    }
  }
  // a pipe bomb in a high bow
  lob(o, q) { const H = this.H, y = o.y + 1.7, dx = q.x - o.x, dz = q.z - o.z, d = hyp(dx, dz), t = .75 + d * .028; if (!H.toss || !this.sees(o.x, y + .5, o.z, o.x + dx * .45, Math.max(y, q.y) + 3.4, o.z + dz * .45)) return false; const e = 1 + rnd(-.1, .12); H.toss(o, {x: o.x + dx / d * .5, y, z: o.z + dz / d * .5}, dx / t * e + rnd(-.6, .6), (q.y - y) / t + 7.5 * t, dz / t * e + rnd(-.6, .6)); o.bn.t = 1; o.swing9 = .4; return true; }
  // a shot passed close by: he keeps his head down
  near(o, n = .5) { const b = o.bn; if (b) b.sup = Math.min(2.2, b.sup + n * (1.5 - skill(o) * .45)); }
}
