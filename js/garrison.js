// What a guarded place does as a whole. When the siren goes, its people take up positions or go and lie in wait indoors, and a little later more of them come in from outside,
// from the side you are not on. And when everybody has left a place alone for long enough, it fills up again. Only the host runs this.
import {Nav} from './world.js';
import {beyond} from './land.js';
const rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot, mix = l => { for (let i = l.length; i > 1;) { const j = Math.floor(Math.random() * i--); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// how far a siren carries, to you and to the other crews
export const EAR = 1300;
// seconds without anybody near until the first one comes back, and until they are all there again
export const CALM = [120, 300];
const WAVE = {base: [9, 11, 14, 18]}, FEW = [5, 6, 8, 10], SIDE = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
export class Garrison {
  constructor(R) { this.R = R; this.jobs = []; this.pool = []; }
  get band() { return this.R.mech.B - 1; }
  // one map of the place for all the ways through it
  net(q) { if (!q.net) { q.net = new Nav(this.R.W); q.net.navTo(q.x, q.z); } return q.net; }
  way(q, o, x, z, y) { const n = this.pool.pop() || new Nav(this.R.W); n.like(this.net(q)); n.flow(x, z, y, [q.x, q.z, 600], [o.x, o.z, o.y]); return n; }
  step(dt) { if (this.jobs.length) this.jobs.shift()(); }
  // ---------- the siren ----------
  called(q) {
    q.wave = {t: this.R.time + rnd(17, 25)}; this.deploy(q); if (this.R.crews) this.R.crews.hear(q);
  }
  // who does what. Those who see somebody go on fighting, a few and the big ones go where the trouble is, everybody else digs in or hides
  deploy(q) {
    const R = this.R, W = R.W, H = R.H, at = q.at = q.at || [q.horn.x, q.horn.z], far = o => hyp(o.x - at[0], o.z - at[1]), men = H.l.filter(o => o.place === q && !o.dead && !o.hide && !(o.down > 0) && o.gun && o.role !== 'heavy' && !o.task && !(o.post && o.post.tower) && !(o.st === 'fight' && o.los) && !(o.camp && o.camp.pilot)).sort((a, b) => far(a) - far(b)); men.splice(0, Math.min(6, Math.round(men.length * .22))); if (!men.length) return;
    const IN = this.rooms(q), want = Math.round(men.length * .42), put = (o, f) => { o.sta = {k: 'out'}; if (o.st === 'seek') o.st = 'idle'; this.jobs.push(f); }; let n = 0;
    for (const s of IN) { if (n >= want) break; let o = null, b = 85; for (const m of men) { const d = hyp(m.x - s.x, m.z - s.z); if (d < b) { b = d; o = m; } } if (!o) continue; n++; men.splice(men.indexOf(o), 1); put(o, () => this.send(q, o, s, 'in')); }
    const taken = []; for (const o of men) put(o, () => { const s = this.cover(q, at, o, taken) || {x: o.x, z: o.z, y: o.y, yaw: Math.atan2(at[0] - o.x, at[1] - o.z)}; taken.push(s); this.send(q, o, s, 'out'); }); // each of them where he is, behind whatever is closest
  }
  send(q, o, s, k) {
    if (o.dead || o.st === 'fight' || o.task || !o.sta) return; const done = o => { this.pool.length < 16 && nav && this.pool.push(nav); k === 'in' ? this.lurk(o, s) : this.stand(o, s); }, d = hyp(s.x - o.x, s.z - o.z), nav = d > 2.5 || k === 'in' ? this.way(q, o, s.x, s.z, s.y) : null; o.st = 'idle'; o.sus = 0;
    o.task = {nav, x: s.x, z: s.z, y: s.y, near: 2, look: [s.x + Math.sin(s.yaw) * 5, s.z + Math.cos(s.yaw) * 5], t: 0, hold: 0, soft: 1, max: this.R.H.t + 12 + d / 1.6, go: done, off: o => { nav && this.pool.length < 16 && this.pool.push(nav); if (o.st !== 'fight') this.stand(o, {x: o.x, z: o.z, y: o.y, yaw: s.yaw}); }};
  }
  // behind something, gun up, looking where they will come from
  stand(o, s) { o.st = 'idle'; o.post = {x: s.x, z: s.z, y: s.y, yaw: s.yaw, sta: 1}; o.hx = o.tx = s.x; o.hz = o.tz = s.z; o.gaze = s.yaw; o.think = rnd(3, 9); }
  // in a corner, quiet, until somebody comes through the door. He stays there even when the siren is over
  lurk(o, s) { o.st = 'idle'; o.hide = 1; o.sus = 0; o.hx = o.tx = s.x; o.hz = o.tz = s.z; o.yaw = o.gaze = s.yaw; if (o.camp) Object.assign(o.camp, {x: s.x, z: s.z, y: s.y, hide: 1, face: s.yaw}); }
  // corners to lie in wait in: a few to a building, not in one that somebody is standing in already
  rooms(q) {
    const R = this.R, W = R.W, L = [], B = new Map(), T = R.folk; for (const p of q.list) { const y = p[2] ?? W.h(p[0], p[1]), b = W.room(p[0], p[1], y + .5); if (!b) continue; B.has(b) ? B.get(b).push([p[0], p[1], y]) : B.set(b, [[p[0], p[1], y]]); } const l = mix([...B.values()].filter(P => !T.some(p => hyp(p.x - P[0][0], p.z - P[0][1]) < 11)));
    for (let n = 0; n < 3; n++) for (const P of l) { const p = P[Math.floor(Math.random() * P.length)]; for (let i = 0; i < 3; i++) { const c = R.nook(p[0], p[1], p[2]); if (!W.indoor(c.x, c.z, p[2] + .5) || L.some(s => hyp(s.x - c.x, s.z - c.z) < 2 && Math.abs(s.y - p[2]) < 1)) continue; L.push({x: c.x, z: c.z, y: p[2], yaw: c.yaw}); break; } } return L;
  }
  // something to kneel behind near him, on the side away from the trouble, with a view toward it
  cover(q, at, o, taken) {
    const R = this.R, W = R.W, A = [[o.x, o.z], ...mix([...q.list.filter(p => (p[2] === undefined || p[2] - W.h(p[0], p[1]) < .5) && hyp(p[0] - o.x, p[1] - o.z) < 38)]).slice(0, 5)]; if (Math.abs(o.y - W.h(o.x, o.z)) > 1.5) A.shift(); let b = null, bv = 1e9;
    for (const p of A) { for (const s of W.near(p[0], p[1], 9)) {
      if (s.pass || s.see || s.tree || s.brk) continue; const cx = s.r ? s.cx : s.o ? s.o.x : (s.x0 + s.x1) / 2, cz = s.r ? s.cz : s.o ? s.o.z : (s.z0 + s.z1) / 2, g = W.h(cx, cz), h = s.y1 - g; if (!(h > .7 && h < 1.5) || s.y0 > g + .4) continue; const dx = cx - at[0], dz = cz - at[1], l = hyp(dx, dz) || 1, ux = dx / l, uz = dz / l; if (l < 12) continue; let dep = s.r || 0, w = s.r || 0; if (!s.r) { const O = s.o || {a: (s.x1 - s.x0) / 2, b: (s.z1 - s.z0) / 2, c: 1, s: 0}; dep = Math.abs(ux * O.c - uz * O.s) * O.a + Math.abs(ux * O.s + uz * O.c) * O.b; w = Math.abs(uz * O.c + ux * O.s) * O.a + Math.abs(uz * O.s - ux * O.c) * O.b; } if (w < .3 || dep > 2.5) continue;
      const x = cx + ux * (dep + .5), z = cz + uz * (dep + .5), v = hyp(x - o.x, z - o.z) + Math.random() * 8 - Math.min(w, 1.5) * 3; if (v >= bv) continue; const y = W.h(x, z); if (q.rad && beyond(q, x, z) > -3 || taken.some(t => hyp(t.x - x, t.z - z) < 2.6) || !W.free(x, z, y) || W.indoor(x, z, y + .5) || R.H.stuck(x, z, y) || W.ray({x, y: y + 1.5, z}, {x: -ux, y: 0, z: -uz}, 13) < 9) continue; bv = v; b = {x, z, y, yaw: Math.atan2(-ux, -uz)}; } if (b && p[0] === o.x) break; } return b;
  }
  // over. Whoever stood somewhere else goes back to what he did before
  ease(q, men) { for (const o of men) { if (o.sta && o.sta.k === 'out' && o.st !== 'fight') { o.sta = null; o.task = null; const c = o.camp; o.post = c && c.post || null; if (c && !c.extra) { o.hx = c.x; o.hz = c.z; } this.R.H.home(o); } } }
  // ---------- the others ----------
  // a place with the siren on: is it time for them? Switched off before they are there, and nobody comes
  watch(q) { const w = q.wave; if (!w) return; if (q.cut || !q.wail) { q.wave = null; return; } if (this.R.time > w.t && q.on) { q.wave = null; this.arrive(q); } }
  // through the gate that is furthest from you, from far enough out that nobody sees them appear
  arrive(q) {
    const R = this.R, W = R.W, H = R.H, all = R.players.filter(p => (q.rad ? beyond(q, p.x, p.z) : hyp(p.x - q.x, p.z - q.z) - q.r) < 140), P = all.length ? all : R.folk; if (!P.length || !q.gates) return; let cx = 0, cz = 0; for (const p of P) { cx += p.x / P.length; cz += p.z / P.length; } let dx = q.x - cx, dz = q.z - cz, l = hyp(dx, dz); if (l < 10) { dx = q.x - q.at[0]; dz = q.z - q.at[1]; l = hyp(dx, dz) || 1; }
    const near = (x, z) => Math.min(...P.map(p => hyp(p.x - x, p.z - z))), g = [...q.gates].sort((a, b) => { const v = g => near(g.x, g.z) + 70 * ((g.x - q.x) * dx + (g.z - q.z) * dz) / (hyp(g.x - q.x, g.z - q.z) * l); return v(b) - v(a); })[0], at = this.outside(g, near, P), squad = [], n = Math.min((WAVE[q.k] || FEW)[this.band], H.free.length - 8);
    const nav = new Nav(W), X = g.x - g.nx * 9, Z = g.z - g.nz * 9; nav.flow(X, Z, W.h(X, Z)); const homes = q.list.filter(p => p[2] === undefined || p[2] - W.h(p[0], p[1]) < .5), dir = SIDE[Math.round(Math.atan2(g.z - q.z, g.x - q.x) / (Math.PI / 4)) & 7]; let first = null, sq = 0; if (!q.crew) q.crew = [];
    for (let i = 0; i < n; i++) { let x, z, ok = 0; for (let k = 0; k < 14 && !ok; k++) { const a = Math.random() * 6.283, r = 1 + Math.random() * (4 + k * .8); x = at[0] + Math.sin(a) * r; z = at[1] + Math.cos(a) * r; ok = !H.stuck(x, z, W.h(x, z)) && !squad.some(s => hyp(s.x - x, s.z - z) < 1); } if (i % 4 === 0) sq = ++H.squad; const r = Math.random(), role = q.army ? r < .6 ? 'rifleman' : 'gunner' : r < .16 ? 'brawler' : r < .6 ? 'gunner' : 'rifleman', o = H.spawn(role, x, z, 'idle', sq, undefined, q.army); if (!o) break; const h = homes[Math.floor(Math.random() * homes.length)] || [q.x, q.z], c = {role, x: h[0], z: h[1], y: W.h(h[0], h[1]), squad: sq, extra: 1}; q.crew.push(c);
      o.camp = c; o.place = q; o.haste = 1; o.hx = h[0]; o.hz = h[1]; o.yaw = Math.atan2(-g.nx, -g.nz); squad.push(o); first = first || o; const push = o => { const at = q.at || h; o.st = 'seek'; o.tx = at[0] + rnd(-6, 6); o.tz = at[1] + rnd(-6, 6); o.think = 14; }; o.task = {nav, x: X + rnd(-1.5, 1.5), z: Z + rnd(-1.5, 1.5), near: 5, close: 3, look: [X - g.nx * 9, Z - g.nz * 9], t: 0, hold: 0, soft: 1, max: H.t + 60, go: push, off: o => { if (o.st !== 'fight') push(o); }}; }
    if (!squad.length) return; q.up = Math.max(q.up, 75); R.barks.say(first, 'alarm', 1); this.R.tell({k: 'wave', i: W.keep.indexOf(q), d: dir}); this.R.waved(q, dir);
  }
  outside(g, near, P) {
    const W = this.R.W, R9 = g.road && g.road.p, hid = (x, z) => { const y = W.h(x, z); return near(x, z) > 75 && !P.some(p => { const d = hyp(p.x - x, p.z - z); return d < 280 && W.sees(p.x, (p.y ?? W.h(p.x, p.z)) + 1.7, p.z, x, y + 1.3, z); }); }; let at = [g.x + g.nx * 36, g.z + g.nz * 36]; for (const d of [30, 42, 56, 72, 90, 110]) { let x = g.x + g.nx * d, z = g.z + g.nz * d; if (R9) { let b = 1e9; for (const p of R9) { const e = Math.abs(hyp(p[0] - g.x, p[1] - g.z) - d), s = (p[0] - g.x) * g.nx + (p[1] - g.z) * g.nz; if (s > 0 && e < b) { b = e; x = p[0]; z = p[1]; } } } at = [x, z]; if (hid(x, z)) break; } return at;
  }
  // ---------- and when it is quiet again ----------
  refill() {
    const R = this.R, W = R.W, M = R.mech, T = [...R.players]; if (R.crews) { T.push(...R.crews.men); for (const c of R.crews.l) if (c.st !== 'over' && c.st !== 'stray' && !c.rv.out) T.push(c.rv); } for (const q of W.keep) {
      const dead = q.crew ? q.crew.filter(c => c.dead) : null, n = dead ? dead.length : q.thin || 0, m = M.l.some(u => u.q === q && (u.dead || u.husk)); if (!n && !m && !q.blown && !q.cut) { q.quiet = R.time; q.lost = 0; continue; }
      if (q.quiet === undefined || T.some(p => (q.rad ? beyond(q, p.x, p.z) : hyp(p.x - q.x, p.z - q.z) - q.r) < 200)) { q.quiet = R.time; q.lost = 0; continue; } const t = R.time - q.quiet; if (t < CALM[0]) continue; q.lost = Math.max(q.lost || 0, n); const left = Math.ceil(q.lost * (1 - Math.min(1, (t - CALM[0]) / (CALM[1] - CALM[0]))));
      if (dead) for (const c of mix(dead).slice(0, n - left)) this.back(q, c); else q.thin = Math.min(n, left); if (t >= CALM[1]) this.full(q);
    }
  }
  back(q, c) { if (c.extra) { q.crew = q.crew.filter(e => e !== c); return; } c.dead = 0; if (c.h) [c.x, c.z, c.y, c.hide, c.face] = c.h; }
  // as if nobody had ever been there, apart from what was taken
  full(q) {
    const R = this.R, M = R.mech, i = R.W.keep.indexOf(q); if (q.crew) { for (const c of [...q.crew]) this.back(q, c); } q.thin = 0; if (q.wail) { R.blare(q, 0); R.tell({k: 'horn', i, on: 0}); } Object.assign(q, {blown: 0, cut: 0, tries: 0, up: 0, due: 0, fuse: 0, wit: null, wave: null, at: null, lost: 0, quiet: R.time}); if (q.horn) R.tell({k: 'horn', i, fix: 1}); const l = M.l.filter(u => u.q === q && (u.dead || u.husk)).map(u => u.n); if (l.length) { for (const n of l) M.again(n); R.tell({k: 'mr', l}); }
  }
}
