// The other crews when nobody plays them. They drive in along the roads, park outside the wire, walk in, fill their pockets, fight whoever they meet,
// carry it back and drive out on the far side. Only the host runs them.
import {THREE} from './gfx.js';
import {ITEMS, GUNS, BOXES} from './data.js';
import {make, add, grid, rollBox, rvStats} from './inv.js';
import {Nav} from './world.js';
import {dress} from './dress.js';
const R = Math.random, rnd = (a, b) => a + R() * (b - a), one = l => l[Math.floor(R() * l.length)], cl = (v, a, b) => Math.max(a, Math.min(b, v)), q0 = new THREE.Quaternion(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// an RV somebody has already put work into, with what they took before you met them
export function rollRig() {
  const fit = {}, put = (s, l, p) => { if (R() < p) fit[s] = one(l); }; put('ram', ['bullbar', 'bullbar', 'plow', 'spikes'], .55); put('armor', ['sheet', 'sheet', 'steel', 'comp'], .6); put('sides', ['barbs', 'scythes'], .25); put('roof1', ['mg', 'mg', 'scatter'], .5); if (fit.roof1) put('roof2', ['mg', 'scatter'], .25); put('sec1', ['cargo', 'cargo', 'medbay', 'workshop'], .5); if (fit.sec1) put('sec2', ['cargo', 'cargo', 'medbay'], .3); put('engine', ['tuned', 'tuned', 'turbo'], .4); put('tires', ['mud', 'monster'], .45); put('tank', ['tank2'], .3); put('util', ['floods', 'sentry'], .3);
  const s = rvStats(fit), store = grid(8, s.rows), all = ['toolbox', 'toolbox', 'partshelf', 'bulkrack', 'guncase', 'ammobox', 'foodshelf', 'foodshelf', 'medshelf', 'medcase', 'milcrate', 'footlocker', 'techcage', 'luggage', 'luggage', 'cabinet', 'safe', 'stockbox'].filter(k => BOXES[k]); for (const g of s.guns) if (g.ammo) for (let i = 0; i < 2; i++) add(store, make(g.ammo, g.ammo === 'a556' ? 60 : 12));
  for (let i = 0, n = 3 + Math.floor(R() * 5 + s.rows / 5); i < n; i++) for (const it of rollBox(one(all)).items) if (it.id !== 'cash') add(store, it); for (const [id, a, b] of [['a9', 20, 60], ['bandage', 1, 3], ['water', 1, 3], ['beans', 1, 3], ['scrap', 3, 9]]) if (R() < .6) add(store, make(id, Math.round(rnd(a, b))));
  return {rv: {fit, hull: Math.round(s.hull * rnd(.7, 1)), fuel: Math.round(s.tank * rnd(.6, 1)), store}, crew: 2 + Math.floor(R() * 2.6)};
}
// every road point is a place to be, joined to its neighbours. Good enough to find a way from anywhere to anywhere
class Roads {
  constructor(W) {
    this.P = []; this.E = []; const at = new Map(), join = (a, b) => { const d = Math.hypot(this.P[a][0] - this.P[b][0], this.P[a][1] - this.P[b][1]); this.E[a].push([b, d]); this.E[b].push([a, d]); };
    for (const r of W.roads) { at.set(r, this.P.length); r.p.forEach((p, i) => { this.P.push(p); this.E.push([]); if (i) join(this.P.length - 2, this.P.length - 1); }); } this.at = (r, i) => at.get(r) + i;
    for (const r of W.roads) if (r.from) join(this.at(r, 0), this.at(r.from, r.at)); const n = W.ring.p.length; join(this.at(W.ring, 0), this.at(W.ring, n - 1)); for (const s of W.spokes) join(this.at(s, 0), this.near(...s.p[0], this.at(W.ring, 0), n));
  }
  near(x, z, a = 0, n = this.P.length) { let b = 1e9, k = a; for (let i = a; i < a + n; i++) { const d = Math.hypot(this.P[i][0] - x, this.P[i][1] - z); if (d < b) { b = d; k = i; } } return k; }
  way(a, b) { const n = this.P.length, D = new Float64Array(n).fill(1e9), F = new Int32Array(n).fill(-1), Q = [[0, a]]; D[a] = 0; while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [d, u] = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); if (d > D[u]) continue; if (u === b) break; for (const [v, w] of this.E[u]) if (d + w < D[v]) { D[v] = d + w; F[v] = u; Q.push([d + w, v]); } } const o = []; for (let u = b; u >= 0; u = F[u]) o.push(this.P[u]); return o.reverse(); }
}
export class Crews {
  constructor(raid, mp) { this.R = raid; this.l = []; this.roads = new Roads(raid.W); for (const t of mp.teams) if (t.ai) this.l.push(new Crew(this, raid.rvs.find(r => r.i === t.i), t)); }
  // everybody on foot
  get men() { return this.l.flatMap(c => c.men.filter(o => !o.dead)); }
  step(dt) { if (this.R.N.waiting) return; for (const c of this.l) if (c.st !== 'over') c.step(dt); }
}
class Crew {
  constructor(C, rv, t) {
    this.C = C; this.R = C.R; this.rv = rv; this.t = t; this.men = []; this.kit = Array.from({length: t.crew || 3}, () => ({hp: 100, bag: []})); rv.bot = 1; rv.crew = this.kit.length; this.v = 0; this.st = 'wait'; this.tm = 0; this.pause = rnd(3, 25); this.nav = new Nav(this.R.W); this.R.W.navs.push(this.nav); this.goal = null; this.goals = []; this.took = 0; this.squad = ++this.R.H.squad;
    // one big place, and perhaps something small on the way
    const W = this.R.W, near = W.spots.filter(s => s.k !== 'convoy' && s.road), big = one(W.pois); this.trips = [big]; if (R() < .6 && near.length) this.trips.splice(R() < .5 ? 0 : 1, 0, one(near)); if (R() < .6) this.trips.push(one(W.pois.filter(p => p !== big)));
  }
  get lead() { return this.men.find(o => !o.dead); }
  next() {
    const W = this.R.W, G = this.C.roads, from = G.near(this.rv.x, this.rv.z), p = this.place = this.trips.shift(); let to, cut = 0; if (!p) { const q = W.ways[(this.rv.from + 3) % 6]; to = G.at(q, q.p.length - 9); this.leaving = 1; } else if (p.road) to = G.at(p.road, p.i); else { const g = one(p.gates); this.gate = g; const r = W.roads.find(q => q.poi === p && Math.hypot(q.p[q.p.length - 4][0] - g.x, q.p[q.p.length - 4][1] - g.z) < 40); if (r) { to = G.at(r, r.p.length - 1); cut = 9; } else to = G.near(g.x + g.nx * 40, g.z, G.at(W.ring, 0), W.ring.p.length); }
    const w = G.way(from, to); if (cut) w.splice(Math.max(2, w.length - cut)); this.rail(w); this.st = 'drive';
  }
  // the RV follows the road like a train follows its rails, only slower in the bends. Corners are rounded off first
  rail(w) {
    let P = w.map(p => [p[0], p[1]]); for (let n = 0; n < 3; n++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(P[P.length - 1]); P = o; } const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.path = P; this.L = L; this.s = 0; this.k = 0; const a = this.on(0); this.off = [this.rv.x - a[0], this.rv.z - a[1]]; this.turnIn = wrap(this.rv.yaw - this.dir(0));
  }
  on(s) { const L = this.L, P = this.path; let lo = 0, hi = L.length - 1; s = cl(s, 0, L[hi]); while (hi - lo > 1) { const m = lo + hi >> 1; if (L[m] <= s) lo = m; else hi = m; } const u = (s - L[lo]) / (L[hi] - L[lo] || 1); return [P[lo][0] + (P[hi][0] - P[lo][0]) * u, P[lo][1] + (P[hi][1] - P[lo][1]) * u]; }
  dir(s) { const E = this.L[this.L.length - 1], a = this.on(Math.max(0, Math.min(E - 7, s - 3))), b = this.on(Math.min(E, Math.max(7, s + 4))); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  roll(dt) {
    const rv = this.rv, left = this.L[this.L.length - 1] - this.s, y0 = this.dir(this.s), bend = Math.max(...[8, 16, 26].map(d => Math.abs(wrap(this.dir(this.s + d) - y0)) / (d + 6))); let top = Math.min(rv.st.top * .8, 16, Math.sqrt(3.4 / Math.max(.004, bend))); top = Math.min(top, Math.sqrt(Math.max(0, left - .5) * 5)); if (rv.dead || rv.fuel <= 0) top = 0;
    for (const o of this.R.rvs) if (o !== rv && !o.out) { const [x, z] = rv.local(o.x, o.z); if (z > 0 && z < 17 && Math.abs(x) < 2.9) { top = 0; if (this.v < 1) this.jam = (this.jam || 0) + dt; } } if (this.jam > 1.5 && left < 80 && !this.leaving) { this.jam = 0; return true; } if (this.jam > 2.5) { top = 6; this.side = 5.2; if (this.jam < 3) this.jam = 3; this.jam += dt; if (this.jam > 11) { this.jam = 0; this.side = 0; } } this.v += cl(top - this.v, -7 * dt, 3.6 * dt); if (this.v < .05 && top <= .3) this.v = 0;
    this.s += this.v * dt; const f = Math.exp(-this.v * dt / 7), p = this.on(this.s); this.off = this.off.map(v => v * f); this.turnIn *= f; this.sd = (this.sd || 0) + cl((this.side || 0) - (this.sd || 0), -2.2 * dt, 2.2 * dt); const yaw = this.dir(this.s) + this.turnIn, y = rv.d.p.y; q0.copy(rv.d.q); rv.d.steer = cl(wrap(this.dir(this.s + 6) - yaw), -.5, .5); this.set(p[0] + this.off[0] - Math.cos(yaw) * this.sd, p[1] + this.off[1] + Math.sin(yaw) * this.sd, yaw, q0, y, dt); rv.fuel = Math.max(1, rv.fuel - this.v * dt * rv.st.use * .5); return left < 1;
  }
  set(x, z, yaw, q, y, dt) { const rv = this.rv, d = rv.d; d.place(x, z, yaw); if (q) { d.q.copy(q.slerp(d.q, Math.min(1, dt * 7))); d.p.y = y + (d.p.y - y) * Math.min(1, dt * 9); } d.v.set(Math.sin(yaw) * this.v, 0, Math.cos(yaw) * this.v); d.still = 0; for (const w of d.ws) { w.rot += this.v * dt / w.R; if (w.st) w.st1 = d.steer; } rv.read(); rv.thr = this.v > .5 ? .5 : 0; rv.rpm = 800 + this.v * 120; rv.pose(); if (this.v > 4) this.R.H.noise(rv.x, rv.z, 34); }
  out() {
    const H = this.R.H, W = this.R.W, rv = this.rv; this.v = 0; this.set(rv.x, rv.z, rv.yaw, null, 0, 0); rv.crew = 0; this.kit.forEach((k, i) => { const [x, z] = rv.at(i % 2 ? -2.1 : 2.1, i < 2 ? 2.2 : -.6 - i * .4), y = W.floor(x, z, rv.y + .6); if (k.as) k.as.i = ++H.ids; const o = H.spawn('raider', x, z, 'idle', this.squad, y, i % 2, k.as); if (!o) return; if (!k.as) { if (!o.wear.vest && R() < .7) o.wear.vest = one(['chestrig', 'chestrig', 'police', 'scraparmor', 'padvest', 'plates']); if (!o.wear.bag) o.wear.bag = one(['bag1', 'duffel', 'assaultpack', 'bag2', 'sling']); if (!o.wear.head && R() < .5) o.wear.head = one(['combathelm', 'cap', 'beanie', 'pot']); o.look = dress(o.wear, o.opt); o.a.pz = o.look.z; o.arm_b = 1 - (1 - (ITEMS[o.wear.vest]?.arm || 0)) * (1 - (ITEMS[o.wear.top]?.arm || 0)); o.arm_h = 1 - (1 - (ITEMS[o.wear.head]?.arm || 0)) * (1 - (ITEMS[o.wear.face]?.arm || 0)); }
      o.team = rv.i + 1; o.sq = this; o.bag = k.bag; o.hp = k.hp; o.yaw = rv.yaw; o.slot = i; this.men.push(o); }); this.kit = [];
  }
  back() { const H = this.R.H, rv = this.rv; for (const o of this.men) if (!o.dead) { this.kit.push({hp: Math.min(100, o.hp + 40), bag: [], as: {i: 0, w: o.wear, a: o.arm, o: o.opt, s: o.seed, g: o.grime, c: o.sc}}); for (const it of o.bag) add(this.t.rv.store, it); H.l = H.l.filter(q => q !== o); H.drop(o); } this.men = []; rv.crew = this.kit.length; }
  aim(x, z, y) { this.goal = {x, z, y}; this.tm = 0; this.dig = 0; this.nav.flow(x, z, y); }
  // what is worth opening here, near things first
  plan() {
    const W = this.R.W, p = this.place, q = p.road ? {x: p.x, z: p.z, w: 30, d: 30} : p, L = W.boxes.filter(b => !b.body && b.kind !== 'drop' && !b.gone && !b.lock && Math.abs(b.x - q.x) < q.w && Math.abs(b.z - q.z) < q.d), o = []; let at = this.gate && !p.road ? {x: this.gate.x - this.gate.nx * 14, z: this.gate.z - this.gate.nz * 14} : this.rv; if (this.gate && !p.road) o.push({x: at.x, z: at.z, y: W.h(at.x, at.z), pass: 1});
    for (let n = p.road ? 3 : 7 + Math.floor(R() * 6); n > 0 && L.length; n--) { L.sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z)); const b = L.splice(Math.floor(R() * Math.min(L.length, 7)), 1)[0]; o.push({b, x: b.x, z: b.z, y: W.floor(b.x, b.z, b.y - .4)}); at = b; } if (this.gate && !p.road) o.push({...o[0]}); this.goals = o;
  }
  step(dt) {
    const rv = this.rv, H = this.R.H; this.men = this.men.filter(o => H.l.includes(o)); const alive = this.men.filter(o => !o.dead), hot = alive.some(o => o.st === 'fight'); this.tm += dt;
    if (!alive.length && !this.kit.length) { this.st = 'over'; rv.bot = 0; rv.crew = 0; rv.d.v.set(0, 0, 0); return; }
    if (this.st === 'wait') { if (this.tm > this.pause) this.next(); }
    else if (this.st === 'drive') {
      const hit = rv.hurtT && this.R.time - rv.hurtT < 1; if (rv.dead || hit && rv.hull < rv.st.hull * .7 && !this.leaving) { this.v = Math.max(0, this.v - dt * 9); this.set(rv.x, rv.z, rv.yaw, null, 0, dt); if (this.v <= .1) { this.out(); this.st = 'stand'; this.tm = 0; this.aim(rv.x, rv.z, rv.y); } return; }
      if (this.roll(dt)) { this.v = 0; if (this.leaving) { this.st = 'over'; rv.bot = 0; this.R.N.on_leave({i: rv.i}, this.R.me); return; } this.out(); this.plan(); this.st = 'loot'; this.turn(); }
    } else if (this.st === 'stand') { // the RV was stopped by somebody. See him off first, then carry on
      if (hot) this.tm = 0; if (this.tm > 14) { if (rv.dead) this.R.tend(rv, 'patch', 0); if (alive.every(o => Math.hypot(o.x - rv.x, o.z - rv.z) < 9) || this.tm > 40) { this.back(); if (this.path) this.st = 'drive'; else this.next(); } }
    } else if (this.st === 'loot') {
      const L = alive[0], g = this.goal; if (!g || hot) { this.tm = Math.max(0, this.tm - dt); return; } const d = Math.hypot(L.x - g.x, L.z - g.z), here = d < (g.pass ? 5 : 1.9) && Math.abs(L.y - g.y) < 1.8; if (here && g.pass) return this.turn(); if (here) { this.dig += dt; if (this.dig > 6 + (g.b ? g.b.n.length % 3 : 0)) { this.take(L, g.b); this.turn(); } } else if (this.tm > 55) this.turn();
    } else if (this.st === 'home') { if (hot) { this.tm = Math.max(0, this.tm - dt); return; } const near = alive.filter(o => Math.hypot(o.x - rv.x, o.z - rv.z) < 7).length; if (near === alive.length || near && this.tm > 25 || this.tm > 90) { this.back(); this.next(); } }
  }
  turn() { const g = this.goals.shift(); if (!g) { this.st = 'home'; const [x, z] = this.rv.at(-2.6, -.4); this.aim(x, z, this.R.W.floor(x, z, this.rv.y + .6)); return; } this.aim(g.x, g.z, g.y); Object.assign(this.goal, g); }
  take(o, b) { const N = this.R.N; if (!b || N.locks.has(b.c)) return; this.R.W.open(b); for (const i of [...b.g.items]) if (o.bag.length < 12 && R() < .7) { b.g.items.splice(b.g.items.indexOf(i), 1); delete i.hid; o.bag.push(i); this.took++; } }
  // where each of them goes: the first to the next thing worth having, the rest spread out around him and watch
  order(o, out) {
    const g = this.goal; if (!g || this.st === 'wait') return null; const L = this.lead, first = o === L, dx = g.x - o.x, dz = g.z - o.z, d = Math.hypot(dx, dz), stop = this.st === 'home' ? 1.6 + o.slot * .8 : first ? 1.1 : 2.6 + o.slot * 1.3; if (o.st === 'idle' && o.lost) o.lost = 0; o.hx = o.x; o.hz = o.z;
    if (d < stop && Math.abs(o.y - g.y) < 1.8) return {go: 0, crouch: first && this.st === 'loot', face: first ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz) + Math.sin(this.tm * .4 + o.slot * 2) * .7}; if (!first && L && this.st === 'loot' && Math.hypot(o.x - L.x, o.z - L.z) < 2 && d < 9) return {go: 0, face: o.yaw};
    const w = this.nav.way(o.x, o.z, o.y, out), s = this.st === 'home' ? 4.2 : d > 40 ? 4 : 3.1; return w ? {go: 1, x: w.x, z: w.z, s} : {go: 1, x: dx / (d || 1), z: dz / (d || 1), s};
  }
}
