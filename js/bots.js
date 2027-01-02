// The other crews when nobody plays them. They do what you would do: drive in along the roads, park near the checkpoint, leave one at the roof gun and one on guard,
// shoot their way in, fill their pockets, pick each other up, come running when somebody touches their RV, weld it, and drive out on the far side.
// Only the host runs them.
import {THREE} from './gfx.js';
import {ITEMS, GUNS, BOXES} from './data.js';
import {make, add, grid, rollBox, rvStats, bare, packed} from './inv.js';
import {Nav} from './world.js';
import {revs} from './drive.js';
import {dress} from './dress.js';
import {rigLike, worth} from './match.js';
import {EAR} from './garrison.js';
const R = Math.random, rnd = (a, b) => a + R() * (b - a), one = l => l[Math.floor(R() * l.length)], cl = (v, a, b) => Math.max(a, Math.min(b, v)), q0 = new THREE.Quaternion(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// an RV somebody has already put work into, with what they took before you met them. fit: the RV of a player it is measured on
export function rollRig(like, n = 2) {
  const fit = rigLike(like), rich = Math.min(1, worth(like) / 6000);
  const s = rvStats(fit), store = grid(8, s.rows), all = ['toolbox', 'toolbox', 'partshelf', 'bulkrack', 'guncase', 'ammobox', 'foodshelf', 'foodshelf', 'medshelf', 'medcase', 'milcrate', 'footlocker', 'techcage', 'luggage', 'luggage', 'cabinet', 'safe', 'stockbox'].filter(k => BOXES[k]); for (const g of s.guns) if (g.ammo) for (let i = 0; i < 2; i++) add(store, make(g.ammo, g.ammo === 'a556' ? 60 : 12));
  for (let i = 0, n = 2 + Math.floor(R() * 3 + rich * 4); i < n; i++) for (const it of rollBox(one(all)).items) if (it.id !== 'cash') add(store, it); for (const [id, a, b] of [['a9', 20, 60], ['bandage', 1, 3], ['water', 1, 3], ['beans', 1, 3], ['scrap', 3, 9]]) if (R() < .6) add(store, make(id, Math.round(rnd(a, b))));
  return {rv: {fit, hull: Math.round(s.hull * rnd(.7, 1)), fuel: Math.round(s.tank * rnd(.6, 1)), store}, crew: n};
}
// every road point is a place to be, joined to its neighbours. Good enough to find a way from anywhere to anywhere
class Roads {
  constructor(W) {
    this.P = []; this.E = []; const at = new Map(), join = (a, b) => { const d = Math.hypot(this.P[a][0] - this.P[b][0], this.P[a][1] - this.P[b][1]); this.E[a].push([b, d]); this.E[b].push([a, d]); };
    for (const r of W.roads) { at.set(r, this.P.length); r.p.forEach((p, i) => { this.P.push(p); this.E.push([]); if (i) join(this.P.length - 2, this.P.length - 1); }); } this.at = (r, i) => at.get(r) + i;
    for (const [r, i, q, j] of W.joins) join(this.at(r, i), this.at(q, j)); join(this.at(W.ring, 0), this.at(W.ring, W.ring.p.length - 1));
  }
  near(x, z, a = 0, n = this.P.length) { let b = 1e9, k = a; for (let i = a; i < a + n; i++) { const d = Math.hypot(this.P[i][0] - x, this.P[i][1] - z); if (d < b) { b = d; k = i; } } return k; }
  way(a, b) { const n = this.P.length, D = new Float64Array(n).fill(1e9), F = new Int32Array(n).fill(-1), Q = [[0, a]]; D[a] = 0; while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [d, u] = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); if (d > D[u]) continue; if (u === b) break; for (const [v, w] of this.E[u]) if (d + w < D[v]) { D[v] = d + w; F[v] = u; Q.push([d + w, v]); } } const o = []; for (let u = b; u >= 0; u = F[u]) o.push(this.P[u]); return o.reverse(); }
}
export class Crews {
  // old: what the host before this one left behind
  constructor(raid, mp, old) {
    this.R = raid; this.l = []; this.roads = new Roads(raid.W); for (const t of mp.teams) if (t.ai && raid.rvs.some(r => r.i === t.i) && !(old && !old.some(s => s.i === t.i))) { const c = new Crew(this, raid.rvs.find(r => r.i === t.i), t); this.l.push(c); if (old) c.load(old.find(s => s.i === t.i)); }
    this.mp = mp;
    // one of a crew goes down instead of dying while there is somebody left to help him, like you
    raid.H.sink = (o, by) => { const c = o.sq; if (!c || o.down > 0 || by === 'bleed' || (o.dn || 0) > 2 || !c.up.some(q => q !== o) && !c.kit.length) return false; o.dn = (o.dn || 0) + 1; o.down = [60, 36, 18, 8][Math.min(3, o.dn - 1)]; o.hp = 45; o.help = 0; o.aiming = false; o.st = 'idle'; o.gox = null; o.tg = null; o.busy = 0; o.burn = 0; return true; };
  }
  // another crew of the computer's drives in
  add(rv, t) { this.l = this.l.filter(c => c.st !== 'over'); const c = new Crew(this, rv, t); c.pause = rnd(1, 6); this.l.push(c); }
  // everybody on foot
  get men() { return this.l.flatMap(c => c.men.filter(o => !o.dead)); }
  // their RV is gone. They stay where it stood, and shoot at whoever shows up
  robbed(i) { const c = this.l.find(c => c.rv.i === i); if (!c || c.st === 'over') return; const r = c.rv; c.st = 'stray'; c.goal = null; c.goals = []; c.welder = null; c.rv = {i, tm: r.tm, x: r.x, z: r.z, y: r.y, yaw: r.yaw, v: {front: r.v.front, rear: r.v.rear, turrets: []}, parts: {}, hull: 1, st: {hull: 1}, d: r.d, at: r.at, local: r.local, gap: r.gap, out: 1, gone: 1}; c.kit = []; for (const o of c.up) if (o.st === 'seek') o.st = 'idle'; }
  // an RV with somebody in it, as something to shoot at. Only the other crews do
  get rigs() { const l = []; for (const c of this.l) { if (c.st === 'over' || c.st === 'stray' || !c.kit.length || c.rv.out) { if (c.T9) c.T9.dead = 1; continue; } const v = c.rv, t = c.T9 = c.T9 || {bot9: 1, rv: v, moving: 0, see: 1, crouch: false}; t.dead = v.dead && !c.kit.length ? 1 : 0; t.team = v.tm + 1; t.x = v.x; t.y = v.y; t.z = v.z; l.push(t); } return l; }
  // two crews that come across each other do not just drive on
  meet() {
    const L = this.l.filter(c => c.st !== 'over' && c.st !== 'stray'), W = this.R.W, H = this.R.H, now = this.R.time; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.t.tm === b.t.tm) continue; let d = 1e9, p = null, q = null; for (const x of a.units) for (const y of b.units) { const e = Math.hypot(x.x - y.x, x.z - y.z); if (e < d) { d = e; p = x; q = y; } } if (d > 95 * (H.murk || 1)) continue; if (!W.sees(p.x, p.y + 1.9, p.z, q.x, q.y + 1.9, q.z)) continue; a.contact(b, now); b.contact(a, now);
    }
  }
  // somebody is breaking into one of their RVs
  alarm(i) { const c = this.l.find(c => c.rv.i === i); if (!c || c.st === 'over' || c.st === 'stray') return; if (c.st === 'wait' || c.st === 'drive' && c.v < .6) { c.out(); c.st = 'stand'; c.tm = 0; c.aim(c.rv.x, c.rv.z, c.rv.y); } c.eject(); c.rush(); }
  // another RV ran into theirs
  rammed(rv, by, v) { const c = this.l.find(c => c.rv === rv); if (c && c.st !== 'over' && c.st !== 'stray') c.rammed(by, v); }
  // a siren. Whoever can hear it drops everything and drives there
  hear(q) { const id = q.k + Math.round(q.wt); for (const c of this.l) { if (c.st === 'over' || c.st === 'stray' || c.call || c.rv.dead || c.ans === id) continue; const d = Math.min(...[c.rv, ...c.up].map(o => Math.hypot(o.x - q.horn.x, o.z - q.horn.z))); if (d < EAR) { c.ans = id; c.call = {q, t: this.R.time + rnd(2, 7), go: 0}; } } }
  // everybody on foot is back with his crew: off they go
  ready() { for (const c of this.l) c.resume(); }
  step(dt) { if (this.R.N.waiting) return; if ((this.ht = (this.ht || 0) - dt) < 0) { this.ht = 1; for (const q of this.R.W.keep) if (q.wail && this.R.time - q.wt < 150) this.hear(q); this.meet(); } for (const c of this.l) if (c.st !== 'over') c.step(dt); }
}
class Crew {
  constructor(C, rv, t) {
    this.C = C; this.R = C.R; this.rv = rv; this.t = t; this.men = []; this.kit = Array.from({length: t.crew || 3}, (_, i) => ({hp: 100, bag: [], like: t.like && t.like[i % t.like.length]})); rv.bot = 1; rv.crew = this.kit.length; this.v = 0; this.st = 'wait'; this.tm = 0; this.pause = rnd(3, 25); this.nav = new Nav(this.R.W); this.R.W.navs.push(this.nav); this.goal = null; this.goals = []; this.took = 0; this.squad = ++this.R.H.squad;
    // one big place, and perhaps something small on the way
    const W = this.R.W, near = W.spots.filter(s => !s.on && s.road), big = R() < .3 ? W.heart : one(W.pois); this.trips = [big]; if (R() < .6 && near.length) this.trips.splice(R() < .5 ? 0 : 1, 0, one(near)); if (R() < .6) this.trips.push(one(W.pois.filter(p => p !== big)));
  }
  // ---------- for the next host: what they were up to ----------
  ref(p) { const W = this.R.W; if (!p) return 0; const i = W.pois.indexOf(p); if (i >= 0) return ['p', i]; if (p === W.heart) return ['h']; const j = W.spots.indexOf(p); return j >= 0 ? ['s', j] : 0; }
  spot_(r) { const W = this.R.W; return !r ? null : r[0] === 'h' ? W.heart : W[r[0] === 'p' ? 'pois' : 'spots'][r[1]] || null; }
  save() { const g = q => q && {x: q.x, z: q.z, y: q.y, pass: q.pass, c: q.b && q.b.c}; return {i: this.rv.i, st: this.st, tm: Math.round(this.tm), pa: this.pause, t: this.trips.map(p => this.ref(p)), pl: this.ref(this.place), g: this.gate && this.place && this.place.gates ? this.place.gates.indexOf(this.gate) : -1, go: this.goals.filter(q => !q.aid).map(g), gl: this.goal && !this.goal.aid ? g(this.goal) : 0, kit: this.kit, took: this.took, v: Math.round(this.v * 10) / 10, le: this.leaving ? 1 : 0, ex: this.exitAt, cl: this.call ? [this.ref(this.call.q), this.call.go, this.call.turn || 0] : undefined, sn: Math.round(this.R.time - (this.since || this.R.time)), df: this.defend ? 1 : 0, road: this.path ? 1 : 0}; }
  load(s) {
    const rv = this.rv; if (!s || s.st === 'over') { this.st = 'over'; this.kit = []; rv.bot = 0; rv.crew = 0; return; } const W = this.R.W; this.old = s; this.kit = s.kit || []; for (const k of this.kit) k.bag = k.bag || []; rv.crew = this.kit.length; this.tm = s.tm; this.pause = s.pa; this.trips = s.t.map(r => this.spot_(r)).filter(Boolean); this.place = this.spot_(s.pl); this.gate = s.g >= 0 && this.place && this.place.gates ? this.place.gates[s.g] : null; this.took = s.took; this.v = s.v || 0; this.leaving = s.le; if (s.ex !== undefined) this.exitAt = s.ex; if (s.cl && this.spot_(s.cl[0])) this.call = {q: this.spot_(s.cl[0]), t: 0, go: s.cl[1], turn: s.cl[2]}; this.defend = s.df; this.since = this.R.time - s.sn;
  }
  // the men are there as well now
  resume() {
    const s = this.old; if (!s || this.st === 'over') return; this.old = null; const B = this.R.N.boxes, g = q => ({x: q.x, z: q.z, y: q.y, pass: q.pass, b: q.c ? B.get(q.c) : undefined}); this.goals = s.go.map(g); this.st = s.st; if (s.st === 'stray') { this.st = 'loot'; this.rv.bot = 0; this.rv.crew = 0; this.C.robbed(this.rv.i); return; } if (s.gl) { const q = g(s.gl); this.aim(q.x, q.z, q.y); Object.assign(this.goal, q); this.tm = s.tm; }
    if (s.st === 'drive') { if (!this.leaving && this.place) { this.trips.unshift(this.place); this.gate9 = this.gate; } else if (this.leaving) this.trips = []; const v = this.v; this.next(); this.v = v; } else if (s.st === 'stand' && s.road && this.place && !this.leaving) this.trips.unshift(this.place); else if (s.st === 'loot' && !this.goal) this.turn();
  }
  // where it comes from, and how to get there from what they are doing. They are in it already if they are at that place
  answer() {
    const C = this.call, q = C.q, near = [...q.gates].filter(g => g.road).sort((a, b) => Math.hypot(a.x - this.rv.x, a.z - this.rv.z) - Math.hypot(b.x - this.rv.x, b.z - this.rv.z))[0]; C.go = 1; if (!near || this.rv.dead || this.place === q && this.st !== 'wait') { if (this.st !== 'drive' || this.leaving || this.place !== q) this.call = null; return; }
    this.trips = this.trips.filter(p => p !== q); if (this.st === 'drive' || this.st === 'stand') { C.turn = 1; return; } this.trips.unshift(q); this.gate9 = near; if (this.st === 'wait') { this.next(); return; } this.defend = 0; this.turn(1);
  }
  // on the road already: brake, and take another way from here
  divert() { const q = this.call.q, rv = this.rv; this.call.turn = 0; if (!this.leaving && this.place && this.place !== q) this.trips.unshift(this.place); this.leaving = 0; this.trips.unshift(q); this.gate9 = [...q.gates].filter(g => g.road).sort((a, b) => Math.hypot(a.x - rv.x, a.z - rv.z) - Math.hypot(b.x - rv.x, b.z - rv.z))[0]; const v = this.v; this.next(); this.v = v; }
  // on his feet
  get up() { return this.men.filter(o => !o.dead && !(o.down > 0)); }
  get lead() { const l = this.up; return l.find(o => !o.keep) || l[0]; }
  next() {
    const W = this.R.W, G = this.C.roads, from = G.near(this.rv.x, this.rv.z), p = this.place = this.trips.shift(); let to, cut = 0; if (!p) { const e = W.exits[this.exitAt ?? (this.exitAt = one(this.rv.outs))]; to = G.at(e.road, e.i); this.leaving = 1; } else if (p.road) to = G.at(p.road, p.i); else { const g = p.gates.includes(this.gate9) ? this.gate9 : one(p.gates.filter(g => g.road)); this.gate9 = null; this.gate = g; const r = g.road, e = Math.hypot(r.p[0][0] - g.x, r.p[0][1] - g.z) < 20 ? 0 : r.p.length - 1; to = G.at(r, e); cut = 10; }
    const w = G.way(from, to); if (cut) w.splice(Math.max(2, w.length - cut)); this.rail(w); this.st = 'drive';
  }
  // the RV follows the road like a train follows its rails, only slower in the bends. Corners are rounded off first
  rail(w) {
    let P = w.map(p => [p[0], p[1]]); for (let n = 0; n < 3; n++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(P[P.length - 1]); P = o; } const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.path = P; this.L = L; this.s = 0; this.k = 0; const a = this.on(0); this.off = [this.rv.x - a[0], this.rv.z - a[1]]; this.turnIn = wrap(this.rv.yaw - this.dir(0));
  }
  on(s) { const L = this.L, P = this.path; let lo = 0, hi = L.length - 1; s = cl(s, 0, L[hi]); while (hi - lo > 1) { const m = lo + hi >> 1; if (L[m] <= s) lo = m; else hi = m; } const u = (s - L[lo]) / (L[hi] - L[lo] || 1); return [P[lo][0] + (P[hi][0] - P[lo][0]) * u, P[lo][1] + (P[hi][1] - P[lo][1]) * u]; }
  dir(s) { const E = this.L[this.L.length - 1], a = this.on(Math.max(0, Math.min(E - 7, s - 3))), b = this.on(Math.min(E, Math.max(7, s + 4))); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  roll(dt) {
    const rv = this.rv, left = this.L[this.L.length - 1] - this.s, y0 = this.dir(this.s), bend = Math.max(...[8, 16, 26].map(d => Math.abs(wrap(this.dir(this.s + d) - y0)) / (d + 6))); const run = this.flee > this.R.time; let top = Math.min(rv.st.top * (run ? .95 : .8), run ? 22 : 16, Math.sqrt((run ? 4.6 : 3.4) / Math.max(.004, bend))); top = Math.min(top, Math.sqrt(Math.max(0, left - .5) * 5)); if (Math.abs(this.turnIn) > .7) top = Math.min(top, 3.4); /* turning round takes a moment */ if (rv.dead || rv.fuel <= 0) top = 0;
    for (const o of this.R.rvs) if (o !== rv && !o.out) { const [x, z] = rv.local(o.x, o.z); if (z > 0 && z < 17 && Math.abs(x) < 2.9) { top = 0; if (this.v < 1) this.jam = (this.jam || 0) + dt; } } if (run && this.jam > 1.3) { this.jam = 0; this.stop(); return false; } if (this.jam > 1.5 && left < 80 && !this.leaving) { this.jam = 0; return true; } if (this.jam > 2.5) { top = 6; this.side = 5.2; if (this.jam < 3) this.jam = 3; this.jam += dt; if (this.jam > 11) { this.jam = 0; this.side = 0; } } this.v += cl(top - this.v, -7 * dt, 3.6 * dt); if (this.v < .05 && top <= .3) this.v = 0;
    this.s += this.v * dt; const f = Math.exp(-this.v * dt / 7), p = this.on(this.s); this.off = this.off.map(v => v * f); this.turnIn *= f; this.sd = (this.sd || 0) + cl((this.side || 0) - (this.sd || 0), -2.2 * dt, 2.2 * dt); const yaw = this.dir(this.s) + this.turnIn, y = rv.d.p.y; q0.copy(rv.d.q); rv.d.steer = cl(wrap(this.dir(this.s + 6) - yaw), -.5, .5); this.set(p[0] + this.off[0] - Math.cos(yaw) * this.sd, p[1] + this.off[1] + Math.sin(yaw) * this.sd, yaw, q0, y, dt); rv.fuel = Math.max(1, rv.fuel - this.v * dt * rv.st.use * .5); if (this.touch()) return false; return left < 1;
  }
  // on its rails it is as solid as everybody else. A scrape slows it down, a real blow throws it off the line, and from there on its wheels decide
  touch() {
    const rv = this.rv, Z = this.R; let big = 0; if (this.v > .5) { const n = rv.knock(Z.hits(rv), this.v); if (n) this.v *= n > 1 ? .86 : .97; } if (!rv.press((o, h) => { const v = rv.d.v, e = o.d.v, c = -((v.x - (o.bot && !(o.loose > 0) ? Math.sin(o.yaw) * o.f : e.x)) * h.nx + (v.z - (o.bot && !(o.loose > 0) ? Math.cos(o.yaw) * o.f : e.z)) * h.nz); big = Math.max(big, c); Z.clash(rv, o, h, 0); })) return false; const a = this.on(this.s); if (big > 1.2) { rv.loose = Math.max(rv.loose || 0, Math.min(2, .7 + big * .12)); this.foe = null; this.held = 1.4; this.v = Math.max(0, rv.f); this.lt = 0; return true; }
    this.off = [rv.x - a[0] + Math.cos(rv.yaw) * (this.sd || 0), rv.z - a[1] - Math.sin(rv.yaw) * (this.sd || 0)]; this.v = Math.min(this.v, 1.2); return false;
  }
  set(x, z, yaw, q, y, dt) { const rv = this.rv, d = rv.d; d.place(x, z, yaw); if (q) { d.q.copy(q.slerp(d.q, Math.min(1, dt * 7))); d.p.y = y + (d.p.y - y) * Math.min(1, dt * 9); } d.v.set(Math.sin(yaw) * this.v, 0, Math.cos(yaw) * this.v); d.still = 0; for (const w of d.ws) { w.rot += this.v * dt / w.R; if (w.st) w.st1 = d.steer; } rv.read(); rv.thr = this.v > .5 ? .45 : 0; [this.gr, rv.rpm] = revs(this.gr || 1, this.v / 21); rv.pose(); if (this.v > 4) this.R.H.noise(rv.x, rv.z, 34); }
  out(as = 0) {
    const H = this.R.H, rv = this.rv, n = this.kit.length; this.v = 0; if (!as) this.set(rv.x, rv.z, rv.yaw, null, 0, 0); else if (!(rv.loose > 0)) rv.loose = .6;
    // who stays: one inside if there is a gun on the roof that still works, and one or two outside to watch the RV
    const gun = rv.v.turrets.some(t => !t.out) && (n > 2 || n === 2 && R() < .5) ? 1 : 0, kit = this.kit; this.kit = gun ? kit.splice(R() * n | 0, 1) : []; rv.crew = this.kit.length; const k = kit.length, keep = k > 3 && R() < .45 ? 2 : k > 2 || gun && k > 1 && R() < .35 ? 1 : 0; kit.forEach((q, i) => this.step_out(q, i, i >= k - keep));
  }
  step_out(k, i, keep) {
    const H = this.R.H, W = this.R.W, rv = this.rv, [x, z] = rv.at(i % 2 ? -2.1 : 2.1, i < 2 ? 2.2 : -.6 - i * .4), y = W.floor(x, z, rv.y + .6); if (k.as) k.as.i = ++H.ids; const o = H.spawn('raider', x, z, 'idle', this.squad, y, i % 2, k.as, k.like); if (!o) { this.kit.push(k); rv.crew = this.kit.length; return null; }
    if (!k.as && !k.like) { if (!o.wear.vest && R() < .7) o.wear.vest = one(['chestrig', 'chestrig', 'police', 'scraparmor', 'padvest', 'police']); if (!o.wear.bag) o.wear.bag = one(['bag1', 'duffel', 'assaultpack', 'bag2', 'sling']); if (!o.wear.head && R() < .5) o.wear.head = one(['combathelm', 'cap', 'beanie', 'pot']); o.look = dress(o.wear, o.opt); o.a.pz = o.look.z; o.arm_b = 1 - (1 - (ITEMS[o.wear.vest]?.arm || 0)) * (1 - (ITEMS[o.wear.top]?.arm || 0)); o.arm_h = 1 - (1 - (ITEMS[o.wear.head]?.arm || 0)) * (1 - (ITEMS[o.wear.face]?.arm || 0)); }
    o.team = rv.tm + 1; o.sq = this; o.bag = k.bag; o.hp = k.hp; o.dn = k.dn || 0; o.yaw = rv.yaw; o.slot = i; o.keep = keep ? 1 : 0; this.men.push(o); return o;
  }
  // the one inside comes out, by the door on the far side from whoever is at it
  eject() { const k = this.kit.shift(); if (!k) return; this.rv.crew = this.kit.length; const o = this.step_out(k, 5, 1); if (o) o.stun = .4; }
  // everybody back to the RV, something is wrong there
  rush() { if (this.st !== 'loot' || this.C.R.time < (this.calm || 0)) return; this.calm = this.C.R.time + 25; if (this.goal && !this.goal.aid) this.goals.unshift(this.goal); this.st = 'home'; this.defend = 1; const [x, z] = this.rv.at(-2.6, -.4); this.aim(x, z, this.R.W.floor(x, z, this.rv.y + .6)); for (const o of this.up) if (o.st === 'seek') o.st = 'idle'; }
  back() { const H = this.R.H, rv = this.rv; for (const o of this.men) if (!o.dead && !(o.down > 0)) { this.kit.push({hp: Math.min(100, o.hp + 40), dn: o.dn, bag: [], like: 0, as: {i: 0, w: o.wear, a: o.arm, q: o.att, o: o.opt, s: o.seed, g: o.grime, c: o.sc}}); o.job = null; const left = this.kit[this.kit.length - 1].bag; for (const it of o.bag) { if (!packed(it) && ITEMS[it.id].fold) it.f = 1; if (!add(this.t.rv.store, it)) left.push(it); } H.l = H.l.filter(q => q !== o); H.drop(o); } this.men = this.men.filter(o => H.l.includes(o)); rv.crew = this.kit.length; }
  aim(x, z, y) { this.goal = {x, z, y}; this.tm = 0; this.dig = 0; this.nav.flow(x, z, y); }
  // what is worth opening here, near things first
  plan() {
    const W = this.R.W, p = this.place, L = W.boxes.filter(b => !b.body && b.kind !== 'drop' && !b.loose && !b.gone && !b.lock && (p.road ? Math.hypot(b.x - p.x, b.z - p.z) < p.r + 5 : W.within(p, b.x, b.z))), o = []; let at = this.gate && !p.road ? {x: this.gate.x - this.gate.nx * 14, z: this.gate.z - this.gate.nz * 14} : this.rv; if (this.gate && !p.road) o.push({x: at.x, z: at.z, y: W.h(at.x, at.z), pass: 1});
    for (let n = p.road ? 3 : 7 + Math.floor(R() * 6); n > 0 && L.length; n--) { L.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)); const b = L.splice(Math.floor(R() * Math.min(L.length, 7)), 1)[0]; o.push({b, x: b.x, z: b.z, y: W.floor(b.x, b.z, b.y - .4)}); at = b; } if (this.gate && !p.road) o.push({...o[0]}); this.goals = o;
  }
  // first to where the trouble is, then whatever there is to take
  toward(q) { const W = this.R.W, g = this.gate, at = q.at || [q.horn.x, q.horn.z], l = []; if (g) { const d = Math.hypot(at[0] - g.x, at[1] - g.z); if (d > 110) { const m = [(at[0] + g.x) / 2, (at[1] + g.z) / 2], p = [...q.list].filter(p => p[2] === undefined).sort((a, b) => Math.hypot(a[0] - m[0], a[1] - m[1]) - Math.hypot(b[0] - m[0], b[1] - m[1]))[0]; if (p) l.push({x: p[0], z: p[1], y: W.h(p[0], p[1]), pass: 1}); } } l.push({x: at[0], z: at[1], y: W.h(at[0], at[1]), pass: 1}); this.goals.splice(g ? 1 : 0, 0, ...l); }
  // ---------- hit by another RV. On the move they fight the wheel and try to get away. Spun round or stopped, they get out and shoot ----------
  rammed(by, v) {
    const rv = this.rv, R = this.R; if (v < .9) { rv.loose = Math.max(rv.loose || 0, .25); return; } this.foe = by; this.foeT = R.time; rv.loose = Math.max(rv.loose || 0, Math.min(2, .7 + v * .12));
    if (this.st === 'drive') { if (!this.halt) this.flee = R.time + 22; } else if (this.st === 'wait') { this.v = 0; this.stop(); } else if (v > 1.6) { this.rush(); this.angry(26); }
  }
  // where they can be hit: the RV as long as somebody is in it, and everybody on foot
  get units() { const l = this.up.slice(); if (this.kit.length || !l.length) l.push(this.rv); return l; }
  // another crew. Most of the time they have it out. With the loot on board and the way home in front of them, they would rather get away
  contact(o, now) {
    if (this.prey && this.prey !== o && this.fightT > now) return; if (this.prey !== o || !(this.fightT > now - 40)) { this.prey = o; this.will = R() < (this.st === 'drive' ? this.leaving ? .3 : .8 : .92) ? 1 : 0; if (!this.will && this.st === 'drive') this.flee = now + 14; } this.fightT = now + (this.will ? 26 : 12); if (!this.will) return; this.foe = o.rv; this.foeT = now; if (this.st === 'drive' && !this.halt && !(this.rv.loose > 0) && !this.turning && !this.spun) this.halt = 1; else if (this.st === 'wait') { this.out(1); this.st = 'stand'; this.tm = 0; this.aim(this.rv.x, this.rv.z, this.rv.y); }
  }
  // those who have nobody in their sights go where the others are, a few steps at a time
  press(dt) {
    const o = this.prey; if (!o) return; if (!(this.fightT > this.R.time) || o.st === 'over') { this.prey = null; return; } if (!this.will || this.st === 'drive' || this.st === 'wait' || (this.pr = (this.pr || 0) - dt) > 0) return; this.pr = 1.3; const U = o.units; for (const m of this.up) { if (m.st === 'fight' || m.fix || m.stun > 0) continue; let b = null, d = 1e9; for (const u of U) { const e = Math.hypot(u.x - m.x, u.z - m.z); if (e < d) { d = e; b = u; } } if (!b || d > 130) continue; if (m.keep && d > 50) continue; m.st = 'seek'; const k = Math.min(1, 24 / d); m.tx = m.x + (b.x - m.x) * k + rnd(-4, 4); m.tz = m.z + (b.z - m.z) * k + rnd(-4, 4); m.think = 5; m.tg = m.tg && !m.tg.dead && m.tg.team !== m.team ? m.tg : null; }
  }
  // everybody near hears where that came from
  angry(r) { const f = this.foe; if (!f || this.R.time - this.foeT > 12) return; for (const o of this.up) if (o.st !== 'fight' && Math.hypot(o.x - f.x, o.z - f.z) < r + 30) { o.st = 'seek'; o.tx = f.x + rnd(-2, 2); o.tz = f.z + rnd(-2, 2); o.think = rnd(8, 14); o.stun = Math.max(o.stun || 0, rnd(.1, .5)); } }
  stop() { const rv = this.rv; this.halt = this.sting = this.spun = this.turning = 0; this.v = 0; this.out(1); this.st = 'stand'; this.tm = 0; this.aim(rv.x, rv.z, rv.y); this.angry(40); }
  // back on the rails from wherever it stands now
  rejoin(s = this.nearS(160)) { const rv = this.rv, a = this.on(s); this.s = s; this.off = [rv.x - a[0], rv.z - a[1]]; this.spun = 0; this.turnIn = wrap(rv.yaw - this.dir(s)); this.v = Math.max(0, rv.f); this.sd = this.side = 0; return [Math.hypot(...this.off), Math.abs(this.turnIn)]; }
  nearS(r) { const E = this.L[this.L.length - 1]; let b = 1e9, k = this.s; for (let s = Math.max(0, this.s - r); s <= Math.min(E, this.s + r); s += 2) { const a = this.on(s), d = Math.hypot(a[0] - this.rv.x, a[1] - this.rv.z); if (d < b) { b = d; k = s; } } return k; }
  // off the rails: real wheels, and somebody at the wheel who tries to get it straight again. False: it goes nowhere any more
  slide(dt) {
    const rv = this.rv, s = this.nearS(40), e = wrap(rv.yaw - this.dir(s)), a = this.on(s), off = Math.hypot(rv.x - a[0], rv.z - a[1]), [tx, tz] = this.on(s + (this.turning ? 13 : 11)), [lx, lz] = rv.local(tx, tz), aim = Math.atan2(lx, lz), d = rv.d, sp = Math.hypot(d.v.x, d.v.z), T = this.turning; this.s = s; this.v = Math.max(0, rv.f); rv.loose = Math.max(0, rv.loose - dt); this.lt = (this.lt || 0) + dt;
    if (!T && (Math.abs(e) > 1 || off > 12)) this.spun = 1; let t = 1, st = d.slick > 0 ? cl(aim * .6, -.3, .3) : cl(aim * 1.7, -1, 1), br = 0; /* caught out, he steers too late */ if (T) { this.turning -= dt; t = Math.abs(aim) > .9 ? .55 : .8; this.bk = this.bk > 0 ? this.bk - dt : 0; this.stk = sp < .5 ? (this.stk || 0) + dt : 0; if (this.stk > 1.1) { this.bk = 1.9; this.stk = -.6; } if (this.bk > 0) { t = -.7; st = -Math.sign(aim || 1); } } else if (this.spun) { t = 0; br = 1; } if (this.held > 0 && !T) { /* he ran into somebody: foot on the brake, not on the gas */ this.held -= dt; t = 0; br = 1; }
    rv.step(dt, {t: rv.dead ? 0 : t, s: st, brake: br}, this.R.hits(rv)); if (Math.abs(rv.f) > 3) this.R.H.noise(rv.x, rv.z, 34);
    if (T) { if (Math.abs(e) < .3 && off < 4.5 || this.turning <= 0) { this.turning = 0; this.rejoin(s); } return !rv.dead; }
    if (this.spun) return !(sp < 2 || this.lt > 6); if (sp < 1.1 && rv.loose <= 0) return false; if (rv.loose <= 0) { if (Math.abs(e) < .35 && Math.abs(d.w.y) < .45 && off < 8) { this.rejoin(s); this.lt = 0; } else if (this.lt > 7) return false; else rv.loose = .2; } return true;
  }
  step(dt) {
    const rv = this.rv, H = this.R.H; if (rv.loose > 0 && this.st !== 'drive' && this.st !== 'stray') { rv.step(dt, {t: 0, s: 0, brake: 1}, this.R.hits(rv)); if (rv.d.v.length() < .12) rv.loose = Math.max(0, rv.loose - dt); } this.men = this.men.filter(o => H.l.includes(o)); const alive = this.up, hurt = this.men.filter(o => o.down > 0 && !o.dead), team = alive.filter(o => !o.keep), hot = alive.some(o => o.st === 'fight'), busy = team.some(o => o.st === 'fight'); this.tm += dt;
    if (!alive.length && hurt.length) { if (this.kit.length) this.eject(); else for (const o of hurt) o.down = Math.min(o.down, .01); }
    if (!alive.length && !hurt.length && !this.kit.length) { this.st = 'over'; if (!rv.gone) { rv.bot = 0; rv.crew = 0; rv.d.v.set(0, 0, 0); } return; } if (this.st === 'stray') { this.aid(dt, alive, hurt); return; }
    // only the one at the roof gun is left: he waits a little, then drives home alone
    if (!alive.length && !hurt.length && this.st !== 'drive' && this.st !== 'wait') { if ((this.solo = (this.solo || 0) + dt) > 12 && !rv.dead) { this.solo = 0; this.trips = []; this.next(); } return; } this.solo = 0;
    this.press(dt); if (this.call && !this.call.go && this.R.time > this.call.t) this.answer(); this.aid(dt, alive, hurt); this.watch(dt, alive, hot); this.forage(dt, alive, hot); const jobs = alive.some(o => o.job); for (const o of alive) if (o.st !== 'fight' && o.hp < 80) o.hp = Math.min(80, o.hp + dt * 1.3); // bandages
    if (this.st === 'wait') { if (this.tm > this.pause) this.next(); }
    else if (this.st === 'drive') {
      // shot at: once may be a stray bullet. More than that, and they stop and get out, unless they are on their way home and the RV still runs
      const hit = rv.hurtT && this.R.time - rv.hurtT < .5; this.sting = Math.max(0, (this.sting || 0) + (hit ? dt : -dt * .25)); const lame = Object.values(rv.parts).filter(p => p.id[0] === 'w' && p.off).length > 1 || rv.parts.engine && rv.parts.engine.off;
      if (!this.halt && (rv.loose > 0 || this.turning > 0 || this.spun)) { if (!this.slide(dt)) this.stop(); return; } this.lt = 0;
      if (rv.dead || this.halt || this.sting > 1.3 && (!this.leaving || lame)) { this.halt = 1; this.v = Math.max(0, this.v - dt * 9); this.set(rv.x, rv.z, rv.yaw, null, 0, dt); if (this.v <= .1) { this.halt = this.sting = 0; this.out(); this.st = 'stand'; this.tm = 0; this.aim(rv.x, rv.z, rv.y); } return; }
      if (this.call && this.call.turn) { this.v = Math.max(0, this.v - 9 * dt); if (this.v < 2) this.divert(); }
      if (this.roll(dt)) { this.v = 0; if (this.leaving) { this.st = 'over'; rv.bot = 0; this.R.N.on_leave({i: rv.i}, this.R.me); return; } this.out(); this.plan(); if (this.call) { if (this.call.q === this.place) this.toward(this.call.q); this.call = null; } this.st = 'loot'; this.since = this.R.time; this.turn(); }
    } else if (this.st === 'stand') { // the RV was stopped by somebody. See him off first, mend what is broken, then carry on
      if (hot || hurt.length || this.prey && this.will) this.tm = 0; if (jobs) this.tm = Math.min(this.tm, 12); if (this.tm > 14 && !(this.broken() && this.tm < 60)) { if (rv.dead) this.R.tend(rv, 'patch', 0); if (alive.every(o => Math.hypot(o.x - rv.x, o.z - rv.z) < 9) || this.tm > 75) { this.back(); if (this.path) { this.st = 'drive'; const [o, e] = this.rejoin(); if (o > 3 || e > .5) this.turning = 15; } else this.next(); } }
    } else if (this.st === 'loot') {
      if (this.R.time - this.since > 280 && !busy && !hurt.length) { this.since = 1e9; this.turn(1); return; } this.unseen(dt); if (rv.hurtT && this.R.time - rv.hurtT < 1) this.rush(); const L = this.lead, g = this.goal; if (this.st !== 'loot') return; if (!team.length) { if (!hurt.length) this.turn(1); return; } if (!g) return; if (busy || g.aid || L.job || this.prey && this.will) { this.tm = Math.max(0, this.tm - dt); this.was = busy || this.was && !!L.job; return; } if (this.was) { this.was = 0; this.spoils(L); return; }
      const d = Math.hypot(L.x - g.x, L.z - g.z), here = d < (g.pass ? 5 : 1.9) && Math.abs(L.y - g.y) < 1.8; if (here && g.pass) return this.turn(); if (here) { this.dig += dt; if (g.b) L.busy = .2; if (this.dig > (g.b && g.b.body ? 4 : 6) + (g.b ? g.b.n.length % 3 : 0)) { this.take(L, g.b); this.turn(); } } else if (this.tm > 55) this.turn();
    } else if (this.st === 'home') {
      if (hot || hurt.length || jobs || this.prey && this.will) { this.tm = Math.max(0, this.tm - dt); return; } const near = alive.filter(o => Math.hypot(o.x - rv.x, o.z - rv.z) < 7.5).length, all = near === alive.length || near && this.tm > 25 || this.tm > 90; if (!all) return;
      if (!this.call && this.broken() && (this.fixT = (this.fixT || 0) + dt) < 50) return; this.fixT = 0; if (this.defend) { if ((this.clear = (this.clear || 0) + dt) < 8) return; this.clear = this.defend = 0; if (this.goals.length) { this.st = 'loot'; this.turn(); return; } } this.back(); this.next();
    }
  }
  // nobody near enough to see or hear it: the fight with the scavs there is only counted, man by man
  unseen(dt) {
    const q = this.place, Z = this.R, L = this.lead; if (!q || !q.w || !L || Z.players.some(p => Math.hypot(p.x - L.x, p.z - L.z) < 340)) return; if ((this.ab = (this.ab ?? 12) - dt) > 0) return; this.ab = rnd(8, 15); const l = q.crew ? q.crew.filter(c => !c.dead) : null; if (l ? !l.length : (q.thin || 0) > 20) return; if (l) { l.sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z))[0].dead = 1; } else q.thin = (q.thin || 0) + 1;
    const o = one(this.up); if (R() < .55) { o.hp -= rnd(5, 34); if (o.hp <= 0) { o.hp = 1; Z.H.hurt(o, 9, 0, 0, 'far'); } } else o.hp = Math.min(100, o.hp + 6); L.bag.length < 12 && R() < .25 && L.bag.push(make(one(['a9', 'a556', 'bandage', 'scrap']), Math.ceil(rnd(1, 9))));
  }
  // the worst part of their RV, if something is worth welding
  broken() { const rv = this.rv, l = Object.values(rv.parts).filter(p => p.hp < p.max * .95).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; return l ? l.id : rv.hull < rv.st.hull * .75 ? 'hull' : null; }
  // the nearest one who has his hands free helps whoever is down. Guards see to each other, the rest turn back for a man of theirs
  aid(dt, alive, hurt) {
    const H = this.R.H; for (const o of alive) if (o.fix && (!(o.fix.down > 0) || o.fix.dead || !hurt.includes(o.fix))) o.fix = null;
    for (const d of hurt) { const o = alive.filter(o => Math.hypot(o.x - d.x, o.z - d.z) < 1.9 && Math.abs(o.y - d.y) < 1.4 && !(o.st === 'fight' && o.los) && (!o.fix || o.fix === d)).sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z))[0]; if (!o) { d.hp2 = Math.max(0, (d.hp2 || 0) - dt); continue; } if (o.st !== 'idle') o.st = 'idle'; d.help = H.time_ + .3; o.busy = .25; o.fix = d; if ((d.hp2 = (d.hp2 || 0) + dt) > 4.5) { d.hp2 = 0; d.down = 0; d.hp = 35; d.st = 'idle'; d.stun = .6; o.fix = null; } }
    for (const o of alive) if (o.fix && Math.hypot(o.x - o.fix.x, o.z - o.fix.z) > 2.2) o.fix = null;
    if (!hurt.length || this.st === 'drive') { if (this.goal && this.goal.aid) { this.goal = null; if (this.st === 'loot') this.turn(); else { const [x, z] = this.rv.at(-2.6, -.4); this.aim(x, z, this.R.W.floor(x, z, this.rv.y + .6)); } } return; }
    // somebody who cannot see his man any more lets him go to help a friend
    for (const o of alive) if (o.st === 'fight' && !o.los && o.lost > 2.5) { o.st = 'idle'; o.sus = 0; o.gox = null; }
    if (!alive.some(o => o.st !== 'fight' && Math.hypot(o.x - hurt[0].x, o.z - hurt[0].z) < 40)) { const o = alive.filter(o => o.st === 'fight' && !o.los && o.bn && o.bn.st === 'hide' && !(o.bn.sup > 0)).sort((a, b) => Math.hypot(a.x - hurt[0].x, a.z - hurt[0].z) - Math.hypot(b.x - hurt[0].x, b.z - hurt[0].z))[0]; if (o && alive.length > 1) { o.st = 'idle'; o.sus = 0; for (const q of alive) if (q !== o && q.bn) q.bn.cover = H.brain.t + 4; } } // one goes, the others cover him
    const d = hurt.sort((a, b) => a.down - b.down)[0], g = this.goal; if (g && g.aid === d) { if (Math.hypot(g.x - d.x, g.z - d.z) > 2.5) { const t = this.tm; this.aim(d.x, d.z, d.y); this.goal.aid = d; this.tm = t; } } else { if (g && !g.aid && this.st === 'loot') this.goals.unshift(g); const t = this.tm; this.aim(d.x, d.z, d.y); this.goal.aid = d; if (this.st !== 'loot') this.tm = t; }
  }
  // whoever stands by the RV with nothing else to do takes the torch to it
  watch(dt, alive, hot) {
    const rv = this.rv, id = !hot && this.st !== 'drive' && this.st !== 'wait' ? this.broken() : null; if (!id) { this.welder = null; return; } let w = this.welder; if (!w || !alive.includes(w) || Math.hypot(w.x - rv.x, w.z - rv.z) > 12) w = this.welder = alive.filter(o => !o.fix && Math.hypot(o.x - rv.x, o.z - rv.z) < 12).sort((a, b) => b.keep - a.keep)[0]; if (!w) return;
    const a = this.R.partAt(rv, id), [lx, lz] = rv.local(a.x, a.z), sd = lx < -.05 ? -1 : 1, end = Math.abs(lx) < .6 && (lz > rv.v.front - .8 || lz < rv.v.rear + .6), [sx, sz] = end ? rv.at(0, lz + Math.sign(lz) * 1.1) : rv.at(sd * 1.95, Math.max(rv.v.rear + .5, Math.min(rv.v.front - .5, lz))); w.spot = {x: sx, z: sz, tx: a.x, tz: a.z};
    if (Math.hypot(w.x - sx, w.z - sz) < 1.3) { w.busy = .2; this.R.tend(rv, 'weld', 7 * dt, id); if ((this.wt = (this.wt || 0) - dt) < 0) { this.wt = .09; const V = this.R.T; if (Math.hypot(V.x - w.x, V.z - w.z) < 90) this.R.sparks({x: w.x + (a.x - w.x) * .45, y: Math.min(a.y, w.y + 1.3), z: w.z + (a.z - w.z) * .45}); } if ((this.pt = (this.pt || 0) - dt) < 0) { this.pt = 1; this.R.N.tellParts(rv); } }
  }
  // Once it is quiet, whoever has his hands free looks for something worth having close by: bodies first, whoever it was, and in a place the crates too. One always keeps watch
  forage(dt, alive, hot) {
    const Z = this.R, W = Z.W, N = Z.N, now = Z.time, hyp = Math.hypot, D = (o, b) => hyp(o.x - b.x, o.z - b.z), gone = b => !b || b.gone || N.locks.has(b.c) || (b.body ? b.per && bare(b.per) : b.g && !b.g.items.length); if (hot) this.cool = now + rnd(3, 7);
    for (const o of alive) { const j = o.job; if (!j) continue; if (o.st !== 'idle' || o.fix || hot || gone(j.b) || (j.t += dt) > 45) { if (j.b) j.b.nab = 0; o.job = null; continue; } if (D(o, j.b) > 1.6) continue; o.busy = .2; if ((j.w += dt) < j.n) continue; this.take(o, j.b, j.all); (j.b.by9 = j.b.by9 || {})[this.squad] = 1; j.b.nab = 0; o.job = null; }
    if (this.st === 'wait' || this.st === 'drive' || this.call || this.prey && this.will || now < (this.cool || 0) || alive.length < 1 || this.men.some(o => o.down > 0 && !o.dead) || (this.fg = (this.fg || 0) - dt) > 0) return; this.fg = .8;
    const free = alive.filter(o => o.st === 'idle' && !o.job && !o.fix && o !== this.welder && !(o.stun > 0) && !(o === this.lead && this.st === 'loot' && this.goal && this.goal.b)); if (free.length < 1 || alive.length > 1 && alive.filter(o => !o.job).length < 2) return; const o = one(free), L = [];
    for (const b of W.boxes) { const d = D(o, b); if (d > (b.body ? 42 : 11) || b.nab || b.kind === 'drop' || b.loose || b.lock || b.by9 && b.by9[this.squad] || b.body && b.o && b.o.sq === this || !b.body && this.st !== 'loot' || Math.abs(b.y - .4 - o.y) > 1.3 || gone(b)) continue; if (b.body && !(b.o && (b.o.mate || b.o.box))) continue; L.push([d * (b.body ? .5 : 1), b]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, b] of L.slice(0, 4)) if (W.sees(o.x, o.y + 1.1, o.z, b.x, o.y + 1, b.z)) { b.nab = 1; o.job = {b, t: 0, w: 0, n: b.body ? rnd(4, 8) : rnd(3, 6), all: R() < .4}; return; }
  }
  // after a fight somebody goes through the pockets of whoever lies closest
  spoils(L) { const b = this.R.W.boxes.filter(b => b.body && !b.gone && !b.picked && !(b.o && b.o.sq === this) && Math.hypot(b.x - L.x, b.z - L.z) < 16).sort((a, b) => Math.hypot(a.x - L.x, a.z - L.z) - Math.hypot(b.x - L.x, b.z - L.z))[0]; if (!b || R() < .25) return; b.picked = 1; if (this.goal && !this.goal.aid) this.goals.unshift(this.goal); this.aim(b.x, b.z, this.R.W.floor(b.x, b.z, b.y)); this.goal.b = b; }
  turn(no) { const g = no ? null : this.goals.shift(); if (!g) { if (no) this.goals = []; this.st = 'home'; const [x, z] = this.rv.at(-2.6, -.4); this.aim(x, z, this.R.W.floor(x, z, this.rv.y + .6)); return; } this.aim(g.x, g.z, g.y); Object.assign(this.goal, g); }
  take(o, b, all) {
    const N = this.R.N; if (!b || N.locks.has(b.c)) return; const like = i => all || R() < .45 + Math.min(.45, ITEMS[i.id].v0 / 900), max = all ? 40 : 16, grab = (g, i) => { g.items.splice(g.items.indexOf(i), 1); delete i.hid; o.bag.push(i); this.took++; };
    if (b.body) { this.R.roll(b); const per = b.per, gs = [per.pock, ...['bag', 'vest', 'top', 'pants'].map(k => per.slots[k] && per.slots[k].g)].filter(Boolean); for (const g of gs) for (const i of [...g.items]) if (o.bag.length < max && like(i)) grab(g, i);
      for (const k of ['primary', 'primary2', 'sidearm', 'vest', 'bag', 'head', ...(all ? ['face', 'hands', 'melee', 'top', 'pants'] : [])]) { const i = per.slots[k]; if (!i || o.bag.length >= max || packed(i) || !(all ? R() < .9 : R() < (k === 'primary' || k === 'vest' ? .5 : .25))) continue; per.slots[k] = null; if (ITEMS[i.id].fold) i.f = 1; o.bag.push(i); this.took++; }
      this.R.redress(b); if (b.c) { N.mark(b); N.spread(b, this.R.me); } return; }
    N.mark(b); this.R.W.open(b); for (const i of [...b.g.items]) if (o.bag.length < max && (all || R() < .7)) grab(b.g, i);
  }
  // where somebody who is down crawls to
  haven(o) { let b = 1e9, g = null; for (const q of this.up) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < b) { b = d; g = q; } } const d = this.rv.gap(o.x, o.z); return d < b ? this.rv : g; }
  // standing around the RV: a few spots on every side, looking outward, moving on now and then
  post(o) {
    const rv = this.rv, n = o.slot + Math.floor((this.tm + o.slot * 7) / 16), F = rv.v.front, B = rv.v.rear, [lx, lz] = [[2.9, F * .8], [-2.9, B * .5], [2.9, B * .8], [-2.9, F * .7], [0, F + 2.1], [.4, B - 2.1]][n % 6], [x, z] = rv.at(lx, lz), dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d < 1.1) return {go: 0, crouch: n % 3 === 0, face: Math.atan2(x - rv.x, z - rv.z) + Math.sin(this.tm * .35 + o.slot * 2) * .8}; return this.round(o, x, z, d > 9 ? 4.2 : 1.9);
  }
  // to a spot beside the RV without walking through it
  round(o, x, z, s, rv = this.rv) {
    const [ax, az] = rv.local(o.x, o.z), [bx, bz] = rv.local(x, z), F = rv.v.front + 1.3, B = rv.v.rear - 1.3, W = 2.2; let tx = x, tz = z;
    // does the straight way lead through it?
    let hit = 0; for (let u = 0; u <= 1; u += .1) { const px = ax + (bx - ax) * u, pz = az + (bz - az) * u; if (Math.abs(px) < 1.7 && pz < F - .7 && pz > B + .7) { hit = 1; break; } }
    if (hit) { const end = Math.abs(az - F) + Math.abs(bz - F) < Math.abs(az - B) + Math.abs(bz - B) ? F : B, sx = ax < 0 ? -1 : 1; [tx, tz] = (end === F ? az > F - 1.1 : az < B + 1.1) ? rv.at((bx < 0 ? -1 : 1) * 2.5, end) : rv.at(sx * 2.5, end); }
    const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz) || 1; return {go: 1, x: dx / d, z: dz / d, s};
  }
  // where each of them goes: the first to the next thing worth having, the rest spread out around him and watch
  order(o, out) {
    const w = this.way_(o, out); if (!w || !w.go) { o.stk = 0; return w; } // somebody who gets nowhere tries it sideways for a moment
    if ((o.pc = (o.pc || 0) - .016) < 0) { o.pc = .7; if (o.px !== undefined && Math.hypot(o.x - o.px, o.z - o.pz) < .35) o.stk = (o.stk || 0) + 1; else o.stk = 0; o.px = o.x; o.pz = o.z; if (o.stk > 1) { o.wig = this.R.time + .5 + R() * .9; o.wd = R() < .5 ? 1 : -1; o.stk = 0; } } if (o.wig > this.R.time) return {...w, x: w.z * o.wd - w.x * .3, z: -w.x * o.wd - w.z * .3}; return w;
  }
  way_(o, out) {
    o.hx = o.x; o.hz = o.z; if (this.st === 'wait') return null; if (o.fix) return {go: 0, crouch: 1, face: Math.atan2(o.fix.x - o.x, o.fix.z - o.z)};
    if (o === this.welder && o.spot) { const q = o.spot, d = Math.hypot(q.x - o.x, q.z - o.z); return d < 1.1 ? {go: 0, face: Math.atan2(q.tx - o.x, q.tz - o.z)} : this.round(o, q.x, q.z, 2.4); }
    if (o.job) { const b = o.job.b, d = Math.hypot(b.x - o.x, b.z - o.z); return d < 1.35 ? {go: 0, crouch: 1, face: Math.atan2(b.x - o.x, b.z - o.z)} : this.round(o, b.x, b.z, d > 8 ? 4 : 2.6); }
    const g = this.goal, rd = Math.hypot(o.x - this.rv.x, o.z - this.rv.z); if (o.keep || this.st === 'stand' || this.st === 'stray' || this.st === 'home' && rd < 7) { const q = g && g.aid, e = q ? Math.hypot(q.x - o.x, q.z - o.z) : 99; if (q && e < 30 && (o.keep || this.st !== 'loot')) return e < 1.2 ? {go: 0, crouch: 1, face: Math.atan2(q.x - o.x, q.z - o.z)} : e < 9 ? {go: 1, x: (q.x - o.x) / e, z: (q.z - o.z) / e, s: 4} : this.round(o, q.x, q.z, 4.4); if (o.keep || this.st !== 'loot') return this.post(o); }
    if (!g) return null; const L = this.lead, first = o === L, dx = g.x - o.x, dz = g.z - o.z, d = Math.hypot(dx, dz), stop = this.st === 'home' ? 1.6 + o.slot * .8 : first || g.aid ? 1.1 : 2.6 + o.slot * 1.3; if (o.st === 'idle' && o.lost) o.lost = 0;
    if (d < stop && Math.abs(o.y - g.y) < 1.8) return {go: 0, crouch: first && this.st === 'loot', face: first ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz) + Math.sin(this.tm * .4 + o.slot * 2) * .7}; if (!first && L && this.st === 'loot' && Math.hypot(o.x - L.x, o.z - L.z) < 2 && d < 9) return {go: 0, face: o.yaw};
    const w = this.nav.way(o.x, o.z, o.y, out), s = this.defend || g.aid || this.call && this.st === 'home' ? 5 : this.st === 'home' ? 4.2 : d > 40 ? 4 : 3.1; if (w) for (const v of this.R.rvs) if (!v.out && v.gap(o.x, o.z) < 1.5) return this.round(o, o.x + w.x * 9, o.z + w.z * 9, s, v); return w ? {go: 1, x: w.x, z: w.z, s} : {go: 1, x: dx / (d || 1), z: dz / (d || 1), s};
  }
}
