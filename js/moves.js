// Getting over things, up on things, up ladders, and riding on the roof of an RV
import * as A from './audio.js';
import {kg} from './inv.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, e = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const LAD = .36; // how far in front of the rungs he hangs
export const Moves = {
  // ---------- what is under these feet ----------
  // the ground, a floor, the top of something, or the roof of an RV
  // what he is standing on, by how it sounds
  sole() { const p = this.p, q = this.roof(p.x, p.z, p.y); return q && q.y > p.y - .3 ? 'metal' : p.wet > .02 ? 'water' : this.W.under(p.x, p.z, p.y); },
  footing(x, z, y) { let g = this.W.floor(x, z, y); for (const s of this.W.near(x, z, .06)) { if (s.pass || s.y1 > y + .36 || s.y1 <= g) continue; if (this.W.off2(s, x, z) < .1) g = s.y1; } const q = this.roof(x, z, y); return q && q.y > g ? q.y : g; },
  // the RV that carries this spot
  roof(x, z, y, up = .4) { for (const q of this.rvs) { if (q.out || Math.abs(q.x - x) > 14 || Math.abs(q.z - z) > 14) continue; const [a, h, b] = q.onto(x, y, z), t = q.top(a, b); if (!t || t > h + up) continue; return {rv: q, a, b, h: t, y: q.spot(a, t, b)[1], off: h - t}; } return null; },
  // is there room for a body here, between two heights?
  room(x, z, y0, y1, r = .25) { for (const s of this.W.near(x, z, r + .05)) { if (s.pass || s.y1 < y0 || s.y0 > y1) continue; if (this.W.off2(s, x, z) < r) return false; } return !this.rvs.some(q => { if (q.out || q.gap(x, z) >= r || y0 > q.y + 5) return false; const [a, h, b] = q.onto(x, y0, z); return h < (q.top(a, b) || 3) - .05 || b < 3.3 && b > 2.6 && h < 2.9; }); },
  // the RV keeps a body outside. Up on the hood only the cab is in the way, up on the roof only what stands there
  bump(p, r, q) {
    const [a, h, b] = q.onto(p.x, p.y, p.z); if (h < 1) return this.push(p, r, q); if (h > 2.7) { for (const t of q.v.turrets) { if (t.out) continue; const d = Math.hypot(a, b - t.z), m = .42 + r; if (d < m && d > .01) { const s = q.spot(a / d * m, h, t.z + (b - t.z) / d * m); p.x = s[0]; p.z = s[2]; } } return; }
    if (b > 3 && Math.abs(a) < 1.3 + r) { if (b < 3.36 + r) { const s = q.spot(a, h, 3.36 + r); p.x = s[0]; p.z = s[2]; } } else this.push(p, r, q);
  },
  // ---------- riding on an RV ----------
  // at the start of a step: where the RV has taken him since the last one
  carried(p) {
    const o = p.on; this.ride = null; if (!o) return; const q = o.rv; if (q.out) { p.on = null; return; } const s = q.spot(o.a, o.h, o.b), d = wrap(q.yaw - o.yaw), c = Math.cos(d), n = Math.sin(d), jx = q.vx - o.vx, jz = q.vz - o.vz; this.ride = {x: o.x, z: o.z, X: s[0], Z: s[2], c, n, d}; p.y += s[1] - o.y; p.x = s[0]; p.z = s[2]; this.yaw += d; const vx = p.vx; p.vx = vx * c + p.vz * n; p.vz = -vx * n + p.vz * c; o.vx = q.vx; o.vz = q.vz;
    if (Math.hypot(jx, jz) > 2.4) { p.vx -= jx * .9; p.vz -= jz * .9; p.slip = this.time + .5; A.play('thud', .5); } // a crash under his feet
  },
  // at the end of a step: does he still stand on it?
  settle(p) {
    const q = this.roof(p.x, p.z, p.y, .3); if (q && !p.fly && !p.vy && q.off < .3) { const o = p.on && p.on.rv === q.rv ? p.on : {vx: q.rv.vx, vz: q.rv.vz}; if (!p.on) { p.vx -= q.rv.vx; p.vz -= q.rv.vz; } p.on = o; Object.assign(o, {rv: q.rv, a: q.a, h: q.h, b: q.b, x: p.x, z: p.z, y: q.y, yaw: q.rv.yaw}); return; }
    const o = p.on; if (o) { const r = o.rv, [a, h, b] = r.onto(p.x, p.y, p.z), t = r.top(a, b); if (t && p.fly && h > t - .3) { Object.assign(o, {a, h, b, x: p.x, z: p.z, y: p.y, yaw: r.yaw}); return; } p.vx += r.vx; p.vz += r.vz; p.on = null; p.off = Math.hypot(p.vx, p.vz); } // jumping on it is fine, but over the edge he keeps its speed
    if (p.off && !p.fly) { if (p.off > 8 && this.hurtBy) this.hurtBy((p.off - 7) * 2.4); p.off = 0; }
  },
  hurtBy(n) { this.wound(n, 'legs'); A.play('thud', 1); },
  // ---------- jumping and climbing ----------
  // how deep is this thing, seen from here? Steps along until its top ends
  deep(x, z, y, s, c, max = 1.5) { for (let d = 0; d <= max; d += .08) { const g = this.footing(x + s * d, z + c * d, y + .05); if (g < y - .3) return d; } return max + 1; },
  // can a body slide from here to there between these two heights, with no wall, post or floor in between? Every step of the way, not only both ends
  slide9(x0, z0, x1, z1, a, b, r = .15) { const W = this.W, D = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(D / .07)); for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), z = mix(z0, z1, i / n); for (const s of W.near(x, z, r)) if (!s.pass && s.y0 < b && s.y1 > a && W.off2(s, x, z) < (i ? r : .02)) return false; } return true; },
  // nothing over his head that he would have to go through: a floor, a balcony, a roof
  clear9(x, z, y0, y1) { return y1 < y0 + .9 || this.W.floor(x, z, y1 + .02, 0) < y0 + .62; },
  // an edge in front of him that hands can reach, with room to stand or crouch on top, or to come down behind it
  ledge() {
    const p = this.p, W = this.W, max = p.vy || p.fly ? 1.3 : 2.05, v = Math.hypot(p.vx, p.vz), ways = [this.yaw]; if (v > 1) ways.push(Math.atan2(p.vx, p.vz));
    for (const a of ways) { const s = Math.sin(a), c = Math.cos(a);
      for (let d = .3; d < 1.15; d += .12) { const x = p.x + s * d, z = p.z + c * d, L = []; for (const q of W.near(x, z, .05)) if (!q.pass && !q.tree && !q.wreck && W.off2(q, x, z) <= 0 && q.y1 - p.y > .42 && q.y1 - p.y < max) L.push(q.y1); const f = W.floor(x, z, p.y + max, 0); if (f - p.y > .42) L.push(f);
        for (const y of L.sort((a, b) => a - b)) { const h = y - p.y; if (h > .9 && !this.room(p.x, p.z, p.y + 1.72, y + .95, .2) || !this.slide9(p.x, p.z, x, z, y + .1, y + .9) || !this.clear9(p.x, p.z, p.y, y)) continue; const D = this.deep(x, z, y, s, c), edge = d - .08, m = {a, h, top: y, ex: p.x + s * edge, ez: p.z + c * edge};
          // thin enough to go over in one move: down on the far side
          if (D < 1.35 && (h < 1.34 || D < .5)) { const q = D + .42, X = x + s * q, Z = z + c * q, g = this.footing(X, Z, y + .1); let free = this.room(x + s * D / 2, z + c * D / 2, y + .12, y + .95, .2); if (free && g > p.y - 2.6 && g < y - .25) for (const t of [0, .3]) if (this.room(X + s * t, Z + c * t, g + .36, g + 1.6, .24) && free && this.slide9(x, z, X + s * t, Z + c * t, y + .1, y + .9)) return {...m, deep: D, k: h < 1.34 ? 'over' : 'wall', x: X + s * t, z: Z + c * t, y: h < 1.34 ? Math.max(g, y - .9) : y, g}; }
          if (D < .34 || !this.room(x, z, y + .09, y + 1.05)) continue; return {...m, k: 'up', x, y, z, low: !this.room(x, z, y + .09, y + 1.72)}; } }
      // up on an RV: the hood first, then the roof
      if (p.fly && p.vy < 0) continue; for (const q of this.rvs) { if (q.out || q.gap(p.x, p.z) > 1.15 && !(p.on && p.on.rv === q) || Math.abs(q.f) > 1.5) continue; let E = null; for (let d = .2; d < 2.1; d += .08) { const x = p.x + s * d, z = p.z + c * d, [u, , b] = q.onto(x, p.y + 1.5, z), t = q.top(u, b); if (!t) continue; const Y = q.spot(u, t, b)[1], h = Y - p.y; if (h < .42) continue; if (h > 3.4) break; if (!E || Math.abs(E.t - t) > .5) E = {d, t}; if (t > 2 && (Math.abs(u) > .98 || b < q.v.rear + .3 || b > 2.9) || d - E.d < .3) continue; if (q.v.turrets.some(g => !g.out && Math.hypot(u, b - g.z) < .8)) continue; if (this.room && this.W.near(x, z, .3).some(w => !w.pass && w.y1 > Y + .1 && w.y0 < Y + 1.5 && this.W.off2(w, x, z) < .25) || !this.slide9(p.x, p.z, x, z, Y + .12, Y + .95) || !this.clear9(p.x, p.z, p.y, Y)) continue; return {k: 'up', a, h, top: Y, ex: p.x + s * (E.d - .04), ez: p.z + c * (E.d - .04), x, y: Y, z, rv: q, roof: t > 2}; } } }
    return null;
  },
  // who may climb this RV? Wire and current keep everybody off, except its own crew on the ladder
  wired(q) { const s = q.parts.sides; return s && !s.off && (s.id === 'barbs' || s.id === 'zapper' || q.fit.sides === 'barbs' || q.fit.sides === 'zapper') ? q.fit.sides || s.id : null; },
  sting(q, a) { const p = this.p, z = this.wired(q) === 'zapper'; this.wound(z ? 16 : 10, 'body'); A.play(z ? 'zap' : 'ting', .9); p.vx = -Math.sin(a) * 3; p.vz = -Math.cos(a) * 3; this.ui.say(z ? 'The walls are live. Nobody climbs up there' : q.own === this.team || !this.N ? 'Barbed wire. Use the ladder at the back' : 'Barbed wire. Nobody climbs up there', 'bad'); },
  hop() {
    const p = this.p; if (this.driving || this.over || p.roll || p.mant || this.act || this.use || this.down) return; if (p.lad) return this.letGo(); if (this.stance) return this.stand(0); const l = this.ladder(); if (l && !l.top && Math.cos(wrap(this.yaw - l.L.yaw)) > .5) return this.grab(l); const m = this.ledge();
    if (m) { if (p.st < .06) { this.ui.say('Too tired to climb', 'bad'); return; } if (m.rv && this.wired(m.rv)) return this.sting(m.rv, m.a); const h = m.h, v = Math.hypot(p.vx, p.vz), J = Math.max(0, h - 1.95), D = Math.hypot(m.x - p.x, m.z - p.z); p.mant = {...m, t: 0, v, J, T: m.k === 'over' ? cl(D / Math.max(3.1, v * .95), .46, .8) + h * .06 : .4 + h * .3 + (J > .05 ? .25 : 0) + (m.k === 'wall' ? .1 : 0), x0: p.x, y0: p.y, z0: p.z}; if (m.rv) { const q = m.rv, L = (x, y, z) => q.onto(x, y, z); p.mant.L = [L(p.x, p.y, p.z), L(m.ex, p.y, m.ez), L(m.x, m.y, m.z), L(m.ex, m.top, m.ez)]; p.mant.yw = m.a - q.yaw; } p.on = null; p.st = Math.max(0, p.st - .04 - h * .04); p.reload = 0; p.swing = 0; p.vy = 0; p.fly = 0; p.vx = p.vz = 0; A.play('swing', .6); this.noise(p.x, p.z, 9); this.ui.dirty(); return; }
    if (p.fly || p.vy) return; if (p.st < .1 || p.wind) { this.ui.say('Too tired to jump', 'bad'); return; } p.vy = kg(this.P.person) > 80 ? 4.4 : 5.6; p.fly = .01; p.st -= .07; A.play('step_' + this.sole(), .9); A.play('it_cloth', .5); this.noise(p.x, p.z, 8);
  },
  haulUp(dt) {
    const p = this.p, m = p.mant, q = m.rv; m.t += dt / m.T; const u = Math.min(1, m.t); let S = [m.x0, m.y0, m.z0], E = [m.ex, m.y0, m.ez], G = [m.x, m.y, m.z], top = m.top, a = m.a; if (q) { S = q.spot(...m.L[0]); E = q.spot(...m.L[1]); G = q.spot(...m.L[2]); const t = q.spot(...m.L[3]); top = t[1]; E = [t[0], S[1], t[2]]; a = m.yw + q.yaw; } const s = Math.sin(a), c = Math.cos(a), ed = (E[0] - S[0]) * s + (E[2] - S[2]) * c, P = {speed: 0, fine: 1, near: false, back: true, grime: .15, pitch: 0, id: null, sel: p.sel, ledge: 0, edge: 0}; p.speed = 0; this.aim = false; let yw = a;
    if (m.k === 'step') { const k = e(0, 1, u); [p.x, p.y, p.z] = mix3(S, G, k); P.speed = Math.hypot(G[0] - S[0], G[2] - S[2]) / m.T; P.near = true; }
    else if (m.k === 'over') { const k = u * .8 + .2 * e(0, 1, u), h = m.h; p.x = mix(S[0], G[0], k); p.z = mix(S[2], G[2], k); p.y = mix(S[1], G[1], e(.5, 1, u)) + Math.max(0, h - .42) * Math.pow(Math.sin(Math.PI * cl((u - .04) / .9)), m.deep > .6 ? .5 : .7); P.over = Math.max(.001, Math.min(.999, u)); P.ledge = top - p.y; P.edge = ed + .1 - ((p.x - S[0]) * s + (p.z - S[2]) * c); if (!m.half && u > .22) { m.half = 1; A.play('land', .5); A.play('it_cloth', .8); } }
    else { const tall = m.J > .05, w = this.wayUp(m, u), hang = Math.max(0, ed - .42), i0 = e(0, tall ? .26 : .14, u), i1 = e(tall ? .6 : .44, 1, u), x = mix(S[0] + s * hang * i0, G[0], i1), z = mix(S[2] + c * hang * i0, G[2], i1); p.x = x; p.z = z; p.y = S[1] + w * (top - S[1]); P.climb = Math.max(.001, tall ? u < .3 ? u / .3 * .18 : .18 + (u - .3) / .7 * .82 : u); P.ledge = top - p.y; P.edge = ed - ((x - S[0]) * s + (z - S[2]) * c); P.jump = tall ? e(.02, .2, u) * (1 - e(.24, .4, u)) : 0; P.hang = tall ? 1 : 0; if (!m.half && u > .5) { m.half = 1; A.play(m.rv ? 'step_metal' : 'land', .8); A.play('it_cloth', .8); } if (tall && !m.grab && u > .27) { m.grab = 1; A.play(m.rv ? 'plate' : 'land', .7); } }
    if (u >= 1) { const fw = m.k === 'over' ? Math.max(2.2, Math.min(5.5, m.v * .9)) : m.k === 'wall' ? 1.6 : 0; p.mant = null; this.stance = m.low ? 1 : 0; p.vy = 0; p.vx = s * fw; p.vz = c * fw; if (q) { const t = this.roof(p.x, p.z, p.y); if (t) { p.on = null; this.settle(p); } } p.okx = p.x; p.okz = p.z; }
    this.mv = {yaw: yw, u: P.over || P.climb || 0, edge: P.edge, ledge: P.ledge, hang: P.hang, over: P.over, step: m.k === 'step'}; this.man.vis = this.camN > .44; this.man.pose(dt, p.x, p.y, p.z, yw, P); this.ui.dirty();
  },
  // how high he is, 0 to 1: a jump to the edge when it is out of reach, then the pull
  wayUp(m, u) { const h = m.h, j = m.J / h; return m.J > .05 ? j * e(.03, .26, u) + (1 - j) * e(.4, .8, u) : e(.08, .78, u); },
  // ---------- ladders ----------
  // the nearest one, from below or from above
  ladder() {
    const p = this.p, L = []; for (const l of this.W.ladders || []) if (Math.abs(l.x - p.x) < 3 && Math.abs(l.z - p.z) < 3) L.push(l); for (const q of this.rvs) if (!q.out && !(Math.abs(q.f) > 1.5) && Math.abs(q.x - p.x) < 14 && Math.abs(q.z - p.z) < 14) L.push(this.rvLadder(q)); let b = null, bd = 1.25;
    for (const l of L) { const s = Math.sin(l.yaw), c = Math.cos(l.yaw), lo = Math.hypot(l.x - p.x, l.z - p.z), hi = Math.hypot(l.x + s * (LAD + .5) - p.x, l.z + c * (LAD + .5) - p.z); if (Math.abs(p.y - l.y0) < .9 && lo < bd) { bd = lo; b = {L: l, top: 0}; } if (Math.abs(p.y - l.y1) < .5 && hi < bd) { bd = hi; b = {L: l, top: 1}; } } return b;
  },
  rvLadder(q) { const r = q.v.rear - .09, a = q.spot(.74, 0, r - LAD), t = q.spot(.74, 3.09, r + .1); return {x: a[0], z: a[2], y0: a[1], y1: t[1], yaw: q.yaw, rv: q}; },
  // what to show at a ladder
  ladderAt() { const l = this.ladder(); if (!l || this.p.lad || this.p.fly) return null; const q = l.L.rv; if (q && this.wired(q) && q.own !== this.team && this.N && !l.top) return {t: 'Barbed wire covers the ladder', k: '', no: 1, far: 1}; return {t: l.top ? 'Climb down' : q ? 'Climb on the roof' : 'Climb up', k: 'F', go: () => this.grab(l), lad: 1}; },
  grab(l) { const p = this.p, L = l.L, q = L.rv; if (q && this.wired(q) && q.own !== this.team && this.N && !l.top) return this.sting(q, L.yaw); const top = L.y1 - L.y0; p.lad = {L, h: l.top ? top - .25 : Math.max(0, p.y - L.y0), in: 0, x: p.x, y: p.y, z: p.z, fx: 0}; p.on = null; p.vx = p.vz = p.vy = p.fly = 0; p.reload = 0; p.swing = 0; this.stance = 0; this.aim = false; A.play('step_metal', .8); this.ui.dirty(); },
  letGo() { const p = this.p, l = p.lad; p.lad = null; p.fly = .01; p.vy = -.1; p.vx = -Math.sin(l.L.yaw) * 1.2; p.vz = -Math.cos(l.L.yaw) * 1.2; this.ui.dirty(); },
  onLadder(dt, k) {
    const p = this.p, l = p.lad, L = l.L.rv ? this.rvLadder(l.L.rv) : l.L, top = L.y1 - L.y0, go = l.in < 1 ? 0 : (k.w ? 1 : 0) - (k.s ? 1 : 0), sp = (k.shift && p.st > .05 && !p.wind ? 2.3 : 1.5) * (kg(this.P.person) > 75 ? .75 : 1), h0 = l.h; l.in = Math.min(1, l.in + dt / .28); l.h = Math.max(0, Math.min(top, l.h + go * sp * dt)); if (go) p.st = Math.max(0, p.st - dt * (k.shift ? .09 : .02)); else p.st = Math.min(1, p.st + dt / 9); if (Math.floor(l.h / .3) !== Math.floor(h0 / .3)) { A.play('step_metal', .5); this.noise(p.x, p.z, 5); }
    const i = e(0, 1, l.in); p.x = mix(l.x, L.x, i); p.z = mix(l.z, L.z, i); p.y = mix(l.y, L.y0 + l.h, i); if (L.rv) { const t = L.rv.spot(.74, l.h, L.rv.v.rear - .09 - LAD); [p.x, p.y, p.z] = mix3([l.x, l.y, l.z], t, i); } p.speed = 0; this.aim = false; this.stance = 0; p.crouch = p.prone = false; const s = Math.sin(L.yaw), c = Math.cos(L.yaw), q = L.rv;
    if (q && Math.abs(q.f) > 9) { this.ui.say('You lost your grip', 'bad'); return this.letGo(); } if (l.in >= 1 && go < 0 && l.h <= 0) { p.lad = null; p.fly = 0; p.vy = 0; p.okx = p.x; p.okz = p.z; }
    else if (l.in >= 1 && go > 0 && l.h >= top) { const d = LAD + (q ? .75 : .62), x = L.x + s * d, z = L.z + c * d; p.lad = null; p.mant = {k: 'up', a: L.yaw, h: .5, top: L.y1, ex: L.x + s * LAD, ez: L.z + c * LAD, x, y: L.y1, z, t: .42, T: .95, J: 0, v: 0, x0: p.x, y0: L.y1 - .5, z0: p.z}; if (q) { const f = (a, b, d2) => q.onto(a, b, d2), m = p.mant; m.rv = q; m.L = [f(m.x0, m.y0, m.z0), f(m.ex, m.y0, m.ez), f(x, L.y1, z), f(m.ex, m.top, m.ez)]; m.yw = 0; } p.y = L.y1 - .5 + this.wayUp(p.mant, .42) * .5; }
    this.man.vis = this.camN > .44; this.man.pose(dt, p.x, p.y, p.z, L.yaw, {speed: 0, fine: 1, near: false, back: true, grime: .15, pitch: this.pit, id: null, sel: p.sel, lad: Math.max(.001, p.y - L.y0), look: cl(wrap(this.yaw - L.yaw), -1.1, 1.1), gap: LAD});
  }
};
