// The lobby: who is here, which team they are on, who is ready. The host keeps the list and everybody else gets copies.
import {Net, newCode} from './net.js';
import {rollRig} from './bots.js';
import {measure} from './match.js';
import {grid, add, fits, spot, ghosts, mark} from './inv.js';
import {ITEMS} from './data.js';
export const TEAMS = [{n: 'Red', c: '#ef5b4c'}, {n: 'Blue', c: '#58a6f0'}, {n: 'Green', c: '#63c77a'}, {n: 'Yellow', c: '#ffc93c'}, {n: 'Purple', c: '#b98cf0'}], SEATS = 4;
const clean = s => String(s || '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 16) || 'Driver', flat = o => JSON.parse(JSON.stringify(o));
export class Party {
  // G: the game. ui: told whenever something changed
  constructor(G, ui) { this.G = G; this.ui = ui; this.net = null; this.L = null; this.busy = ''; this.err = ''; this.link = null; this.wait = []; this.pack = new Map(); this.gear = new Map(); this.trunks = {}; this.T = null; this.seq = 0; this.log = []; this.snap = null; this.inside = 0; this.bad = new Map(); this.lines = new Map(); setInterval(() => { this.sync(); this.elect(); this.tie(); this.fresh9(); }, 700); addEventListener('pagehide', () => { if (this.net && this.on) this.net.all({k: 'bye'}); }); }
  get on() { return !!this.L && !this.L.solo; } get host() { return !!(this.net && this.net.host); } get me() { return this.net ? this.net.me : 0; } get mine() { return this.L && this.L.p.find(p => p.id === this.me); }
  get name() { return clean(this.G.P.name || ''); }
  wire() { const N = new Net({msg: (id, m) => this.net === N && this.hear(id, m), bin: (id, b) => this.net === N && this.link && this.link.bin(id, b), side: (id, m) => this.net === N && this.aside(id, m), old: (id, m) => { if (!N.host && m.k !== 'via' && m.k !== 'line') N.up({k: 'via', id, m}); }, knows: (id, peer) => !!this.L && this.L.p.some(p => p.id === id && p.peer === peer), slow: () => !!(this.starting || this.link && this.link.waiting), where: () => { const h = this.L && this.L.p.find(p => p.id === this.L.h); return h && h.peer; }, join: (id, i) => { this.seat({id, name: clean(i.name), team: 0, ready: 0, raid: 0, peer: i.peer}); this.tell(); this.ui.say(`${clean(i.name)} joined`); }, left: id => this.net === N && this.left(id), lost: why => this.net === N && this.orphan(why)}); return N; }
  async create() {
    if (this.L && this.L.solo) this.leave(); if (this.busy) return; this.busy = 'Opening a lobby…'; this.err = ''; this.ui.lobby(); for (let i = 0; i < 4; i++) { const code = newCode(); this.net = this.wire(); try { await this.net.create(code); this.L = {code, ai: 1, p: [], rv: {}, on: 0, h: 0, heir: null}; this.seat({id: 0, name: this.name, team: 0, ready: 0, raid: 0, peer: this.net.peer.id}); break; } catch (e) { this.net.close(); this.net = null; if (e.message !== 'taken') { this.err = e.message; break; } } } this.busy = ''; this.ui.lobby();
  }
  // one player on his own, and four crews of the computer's. Nothing leaves this machine
  alone() {
    if (this.L || this.busy || this.net) return false; const nil = () => {}; this.net = {links: new Map(), me: 0, hub: 0, host: true, peer: {id: ''}, to: nil, all: nil, up: nil, bin: nil, binAll: nil, close: nil}; this.L = {code: '', ai: 1, solo: 1, p: [], rv: {}, on: 0, h: 0, heir: null}; this.seat({id: 0, name: this.name, team: 0, ready: 1, raid: 0, peer: ''}); this.poll(); this.start(); return true;
  }
  async enter(code) {
    if (this.L && this.L.solo) this.leave(); if (this.busy) return; code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-5); if (code.length < 5) { this.err = 'A code has five letters or numbers'; this.ui.lobby(); return; } this.busy = `Joining ${code}…`; this.err = ''; this.ui.lobby(); this.net = this.wire(); try { await this.net.join(code, {name: this.name}); } catch (e) { this.net.close(); this.net = null; this.L = null; this.err = e.message; } this.busy = ''; this.ui.lobby();
  }
  leave() { this.log = []; const l = this.link; this.link = null; this.inside = 0; clearTimeout(this.limbo); this.limbo = 0; if (this.net) { const passed = this.host && this.pass(); if (!passed && this.on) this.net.all({k: 'bye'}); this.net.close(this.on ? 900 : 0); } this.net = null; this.L = null; this.pack.clear(); this.unpack(); this.wait = []; if (l) { l.cut('You left the lobby'); this.G.forget(); } this.ui.lobby(); }
  lost(why) { const l = this.link; clearTimeout(this.limbo); this.limbo = 0; this.snap = null; if (this.net) this.net.close(); this.net = null; this.L = null; this.link = null; this.inside = 0; this.unpack(); this.err = why; if (l) { l.cut(why); this.G.forget(); } else this.ui.say(why, 'bad'); this.ui.lobby(); }
  left(id) { const p = this.L.p.find(q => q.id === id); this.L.p = this.L.p.filter(q => q.id !== id); this.pack.delete(id); this.gear.delete(id); if (this.link) this.link.left(id); if (p) this.ui.say(`${p.name} left`); this.tell(); }
  // the first team with room, fullest first so friends end up together
  seat(p) { const n = t => this.L.p.filter(q => q.team === t).length; p.team = [0, 1, 2, 3, 4].find(t => n(t) < SEATS) ?? 0; this.L.p.push(p); }
  // every crew votes for a captain, and the captain's RV goes. A tie leaves it with whoever it is now, and at first that is whoever came first
  poll() { for (const t of [0, 1, 2, 3, 4]) { const l = this.L.p.filter(p => p.team === t), n = id => l.filter(p => p.vote === id).length; if (!l.length) { this.L.rv[t] = null; continue; } for (const p of l) if (p.vote !== undefined && !l.some(q => q.id === p.vote)) delete p.vote; const now = l.find(p => p.id === this.L.rv[t]) || l[0]; let b = now; for (const p of l) if (n(p.id) > n(b.id)) b = p; this.L.rv[t] = b.id; } }
  tell() { if (!this.host) return; this.poll(); this.net.all({k: 'lobby', L: this.L}); this.load(); this.sync(); this.ui.lobby(); }
  // what you want changed. The host does it, guests ask
  ask(m) { if (this.host) this.hear(this.me, m); else if (this.net) this.net.up(m); }
  // the whole lobby reads this
  say(t) { this.ask({k: 'chat', t}); } heard(m) { this.log.push({n: clean(m.n), c: +m.c || 0, t: String(m.t).slice(0, 140)}); if (this.log.length > 60) this.log.shift(); this.unread = (this.unread || 0) + 1; this.ui.chatted(); }
  // everything about you the others need to see you, and your RV in case your team takes it
  bag() { const P = this.G.P; return {kit: kitOf(P.person), rv: flat({fit: P.rv.fit, hull: P.rv.hull, fuel: P.rv.fuel, store: P.rv.store, parts: P.rv.parts || {}})}; }
  ready(on) { this.ask({k: 'ready', on: on ? 1 : 0, bag: on ? this.bag() : null}); }
  // anything about your gear changed after you said ready
  stale() { this.sync(); const m = this.mine; if (m && m.ready && !this.inside && !this.starting) this.ready(0); }
  hear(id, m) {
    if (m.k === 'back' && (m.to === undefined || m.to === this.me)) { this.G.giveBack(m); return; }
    if (this.host) {
      if (!this.L) return; const p = this.L.p.find(q => q.id === id); if (!p) return; if (m.k === 'gear') { this.gear.set(id, m); this.load(p.team); return; }
      if (m.k === 'team') { if (!p.ready && !p.raid && m.t >= 0 && m.t < 5 && this.L.p.filter(q => q.team === m.t).length < SEATS) { p.team = m.t | 0; this.tell(); } return; }
      if (m.k === 'ready') { p.ready = m.on ? 1 : 0; if (m.on && m.bag) this.pack.set(id, m.bag); this.tell(); this.ripe(p.team); return; } if (m.k === 'here') { p.w = 1; this.tell(); this.ripe(p.team); return; }
      if (m.k === 'vote' || m.k === 'rv') { const v = m.k === 'rv' ? id : m.id; if (this.L.p.some(q => q.id === v && q.team === p.team)) { p.vote = v; this.tell(); } return; } if (m.k === 'talk') { const q = {k: 'talk', id, on: m.on ? 1 : 0, c: m.c ? 1 : 0}; this.net.all(q, id); if (this.voice) this.voice.heard(q); return; } if (m.k === 'chat') { const t = String(m.t || '').replace(/\s+/g, ' ').trim().slice(0, 140), now = Date.now(); if (!t || now - (p.ct || 0) < 350) return; p.ct = now; const q = {k: 'chat', n: p.name, c: p.team, t}; this.net.all(q); this.heard(q); return; } if (m.k === 'name') { p.name = clean(m.n); this.tell(); return; } if (m.k === 'home') { p.raid = 0; p.ready = 0; if (this.link) { this.net.all({k: 'home', id}, id); this.link.on_home({id}, id); } this.tell(); return; } if (m.k === 'moved') { if (id !== this.L.heir || m.id !== id) return; this.L.h = id; this.L.heir = null; this.net.yield_(id); this.fresh_(); if (this.link) this.link.yield_(); this.ui.say(`Your connection dropped for a moment. ${p.name} is the host now`, 'bad'); this.ui.lobby(); return; } if (m.k === 'line') { if (m.h === this.L.heir) { this.lines.set(id, m.ok); if (!m.ok) { this.bad.set(m.h, (this.bad.get(m.h) || 0) + 1); this.worse = 1; } } return; } if (m.k === 'via') { if (id === this.was && m.m && this.L.p.some(q => q.id === m.id)) this.hear(m.id, m.m); return; }
    } else {
      if (m.k === 'crown') { this.take(m); return; } if (m.k === 'reset') { this.wipe(); this.ui.say('A new county. Get ready'); this.ui.lobby(); return; } if (m.k === 'snap') { this.keepSnap(m.R); return; } if (m.k === 'moved') { this.moved(m.id); return; }
      if (m.k === 'lobby') { this.L = m.L; if (this.T && (!this.mine || this.T.t !== this.mine.team)) this.T = null; this.sync(); this.ui.lobby(); return; } if (m.k === 'trunk') { this.trunk(m.T); return; } if (m.k === 'chat') { this.heard(m); return; } if (m.k === 'talk') { if (this.voice) this.voice.heard(m); return; } if (m.k === 'start') { this.begin(m.d); return; }
    }
    if (this.link) this.link.hear(id, m); else if (this.starting) this.wait.push([id, m]);
  }
  get can() { return this.host && !this.L.on && this.L.p.every(p => p.ready || p.id === this.L.h); }
  start() {
    if (!this.can) return; this.sync(1); this.pack.set(this.me, this.bag()); const seed = this.G.seed || Math.floor(Math.random() * 1e9), teams = [], men = this.L.p.map(p => ({id: p.id, name: p.name, team: p.team, kit: this.pack.get(p.id).kit}));
    for (let t = 0; t < 5; t++) { const l = this.L.p.filter(p => p.team === t), own = this.L.rv[t]; if (l.length) { const o = l.find(p => p.id === own) || l[0]; teams.push({i: t, ai: 0, owner: o.id, ids: [o.id, ...l.filter(p => p !== o).map(p => p.id)], rv: this.loaded(t, o.id) || this.pack.get(o.id).rv}); } }
    // every crew of the computer's takes one of the players' crews as its measure, and is about as many
    if (this.L.ai) { const us = [...teams], any = l => l[Math.floor(Math.random() * l.length)]; for (let t = 0; t < 5; t++) if (!us.some(q => q.i === t)) { const q = any(us), n = Math.max(...us.map(t => t.ids.length)) < 2 ? any([1, 2, 2]) : Math.min(SEATS, Math.max(...us.map(t => t.ids.length))), kits = men.filter(m => q.ids.includes(m.id)).map(m => measure(m.kit)); teams.push({i: t, ai: 1, owner: 0, ids: [], ...rollRig(q.rv.fit, n), like: Array.from({length: n}, () => any(kits))}); } teams.sort((a, b) => a.i - b.i); }
    for (const t of teams) t.tm = t.i; this.L.on = 1; for (const p of this.L.p) { p.raid = p.w = 1; p.ready = 0; } const d = {seed, c: 120 + Math.random() * 210, teams, men, solo: this.L.solo ? 1 : 0, hub: this.me}; this.net.all({k: 'start', d}); this.tell(); this.begin(d);
  }
  // ---------- the county is running: a crew goes in once all of it is home and everybody has said ready ----------
  get crewHome() { const m = this.mine; return !!m && !this.L.p.some(p => p.team === m.team && p.raid); }
  ripe(t) {
    const L = this.L; if (!this.host || !L || !L.on || !this.link || this.link.waiting) return; const l = L.p.filter(p => p.team === t); if (!l.length || l.some(p => p.raid || !p.ready || !this.pack.get(p.id))) return; let wait = 0; for (const p of l) if (!p.w) { wait = 1; if (!p.due || performance.now() - p.due > 60000) { p.due = performance.now(); this.net.to(p.id, {k: 'start', d: this.link.latecomer(p)}); } } if (wait) return; /* who has never been there has to build the place first */
    const o = l.find(p => p.id === L.rv[t]) || l[0], kit = p => this.pack.get(p.id).kit, rec = {i: L.rvn = Math.max(4, L.rvn || 4) + 1, tm: t, ai: 0, owner: o.id, ids: [o.id, ...l.filter(p => p !== o).map(p => p.id)], rv: this.loaded(t, o.id) || this.pack.get(o.id).rv}, men = l.map(p => ({id: p.id, name: p.name, team: t, kit: kit(p)})); this.link.evict(t); this.trunks[t] = ''; for (const p of l) { p.raid = 1; p.ready = 0; } const m = {k: 'arrive', t: rec, men, from: this.link.fair(t)}; this.net.all(flat(m)); this.link.on_arrive(flat(m)); this.tell();
  }
  // crews of the computer's that got away or died: after a while others come, in colors nobody plays
  fresh9() {
    const L = this.L, K = this.link, R = K && K.R; if (!this.host || !L || !L.on || !L.ai || !R || !R.crews || K.waiting) return; const out = [0, 1, 2, 3, 4].filter(t => !L.p.some(p => p.team === t) && !R.crews.l.some(c => c.t.tm === t && c.st !== 'over')); if (!out.length) { this.next9 = 0; return; } if (!this.next9) { this.next9 = R.time + 70 + Math.random() * 80; return; } if (R.time < this.next9) return; this.next9 = 0; const t = out[Math.floor(Math.random() * out.length)], any = l => l[Math.floor(Math.random() * l.length)], us = K.mp.teams.filter(q => !q.ai), q = any(us), big = Math.max(...[0, 1, 2, 3, 4].map(t => L.p.filter(p => p.team === t).length)), n = big < 2 ? any([1, 2, 2]) : Math.min(SEATS, big), kits = K.mp.men.filter(m => q && q.ids.includes(m.id)).map(m => measure(m.kit)); if (!q || !kits.length) return;
    const m = {k: 'arrive', t: {i: L.rvn = Math.max(4, L.rvn || 4) + 1, tm: t, ai: 1, owner: 0, ids: [], ...rollRig(q.rv.fit, n), like: Array.from({length: n}, () => any(kits))}, men: [], from: K.fair(t)}; this.net.all(flat(m)); K.on_arrive(flat(m));
  }
  begin(d) { if (d.late && (this.link || this.starting)) return; this.starting = 1; for (const t of d.teams) t.rv.store.sh = 1; this.G.goTogether({...d, me: this.me, host: this.host, party: this}); }
  // ---------- what goes into the RV your crew takes ----------
  // Everybody tells the host what his RV is like and what he wants to put in the one that goes. The host fits it all into one hold and shows it to the crew
  sync(now) {
    const m = this.mine; if (!m || this.inside || this.starting || !this.net) return; const P = this.G.P, rv = P.rv, d = {rv: {n: rv.n, fit: rv.fit, hull: rv.hull, fuel: rv.fuel, parts: rv.parts || {}, store: {w: rv.store.w, h: rv.store.h, items: rv.store.items}}, lent: P.lent.items}, s = JSON.stringify(d) + m.team; if (s === this.said && !now) return; this.said = s; this.ask({k: 'gear', q: ++this.seq, ...flat(d)});
  }
  // the hold of a crew's RV, everybody's things in it
  hold(t) {
    const own = this.L.rv[t], g = this.gear.get(own); if (own === null || own === undefined || !g) return null; const s = grid(g.rv.store.w, g.rv.store.h), q = {}; for (const p of this.L.p) if (p.team === t && this.gear.has(p.id)) q[p.id] = this.gear.get(p.id).q; s.items = mark(flat(g.rv.store.items), own + 1);
    for (const p of this.L.p) if (p.team === t && p.id !== own && this.gear.has(p.id)) for (const i of flat(this.gear.get(p.id).lent)) { if (!i || !ITEMS[i.id]) continue; mark([i], p.id + 1); if (!fits(s, i, i.x, i.y, i.r)) { const a = spot(s, i); if (!a) continue; Object.assign(i, a); } s.items.push(i); }
    const rigs = {}; for (const p of this.L.p) if (p.team === t && this.gear.has(p.id)) { const r = this.gear.get(p.id).rv; rigs[p.id] = {n: r.n, fit: r.fit, hull: r.hull, parts: r.parts}; } return {t, own, q, rigs, n: g.rv.n, fit: g.rv.fit, hull: g.rv.hull, fuel: g.rv.fuel, parts: g.rv.parts, g: s};
  }
  loaded(t, own) { const h = this.hold(t); return h && h.own === own ? {fit: h.fit, hull: h.hull, fuel: h.fuel, parts: h.parts, store: h.g} : null; }
  load(t) { if (!this.L) return; for (const k of t === undefined ? [0, 1, 2, 3, 4] : [t]) { if (this.L.p.some(p => p.team === k && p.raid)) continue; const h = this.hold(k), s = JSON.stringify(h) + this.L.p.filter(p => p.team === k).map(p => p.id); if (!h || s === this.trunks[k]) continue; this.trunks[k] = s; for (const p of this.L.p) if (p.team === k) p.id === this.me ? this.trunk(h) : this.net.to(p.id, {k: 'trunk', T: h}); } }
  // it is yours that goes: the others' things lie between your own. Or it is not: then yours lie between theirs
  trunk(T) {
    const m = this.mine, P = this.G.P; if (!m || T.t !== m.team || this.inside || this.starting) return; const was = this.T && this.T.own; this.T = T; for (const r of P.fleet) ghosts(r.store, []); const me = this.me + 1, other = T.g.items.filter(i => i.by !== me);
    if (T.own === this.me) { if (P.lent.items.length) this.unpack(1); ghosts(P.rv.store, other); } else {
      ghosts(P.rv.store, []); P.lent.w = T.g.w; P.lent.h = T.g.h; ghosts(P.lent, other); if (T.q[this.me] === this.seq) for (const i of [...P.lent.items]) { const o = T.g.items.find(q => q.u === i.u && q.by === me); if (o) Object.assign(i, {x: o.x, y: o.y, r: o.r}); else { P.lent.items.splice(P.lent.items.indexOf(i), 1); this.G.stow(i); this.ui.say(`No room in the RV for the ${ITEMS[i.id].n.toLowerCase()}`, 'bad'); } }
    } if (was !== undefined && was !== null && was !== T.own) { const o = this.L.p.find(p => p.id === T.own); this.ui.say(T.own === this.me ? 'Your crew takes your RV' : `Your crew takes ${o ? o.name : 'another'}'s RV`); } this.ui.lobby(1);
  }
  // your things come back out of somebody else's RV
  unpack(own) { const P = this.G.P; ghosts(P.rv.store, []); if (!own) { this.T = null; this.trunks = {}; this.gear.clear(); } this.said = ''; for (const i of P.lent.items.splice(0)) this.G.stow(i); ghosts(P.lent, []); }
  who(by) { const l = this.L ? this.L.p : [], p = l.find(q => q.id === by - 1); return p && {n: p.name, k: l.filter(q => q.team === p.team).indexOf(p), team: p.team}; }
  // the raid is built and listening
  attach(link) { this.link = link; this.starting = 0; this.inside = link.mp.late ? 0 : 1; const w = this.wait; this.wait = []; for (const [id, m] of w) link.hear(id, m); }
  // ---------- when the host dies, gets out or vanishes ----------
  // The host names an heir: somebody who is still in the raid, with the fastest computer. Everybody else keeps a silent line to him, and he gets the state of things every two seconds
  elect() {
    if (!this.host || !this.L || this.L.solo || this.starting) return; const L = this.L, N = this.net, K = this.link, live = p => p.raid && K && K.alive(p.id), any = L.on && L.p.some(p => p.id !== this.me && p.w), ok = p => p.id !== this.me && N.links.has(p.id) && (!any || p.w), c = L.p.filter(ok), bad = p => this.bad.get(p.id) || 0, now = c.find(p => p.id === L.heir); if (L.on && (!K || K.waiting)) { if (L.heir !== null && !now) this.name_(null); return; }
    if (now && !(this.worse && c.some(p => bad(p) < bad(now)))) { this.worse = 0; return; } this.worse = 0; const ms = p => Math.max(16, (N.links.get(p.id) || {}).ms || 16), b = c.sort((a, b) => bad(a) - bad(b) || live(b) - live(a) || ms(a) - ms(b) || a.id - b.id)[0]; if (b || L.heir !== null) this.name_(b ? b.id : null);
  }
  name_(id) { if (this.L.heir === id) return; this.L.heir = id; this.lines.clear(); this.named = performance.now(); if (this.link) this.link.sent9 = null; this.tell(); }
  // the heir hears nothing from the host for seconds, and neither does anybody else: his computer froze or the line broke. We go on, and should he wake up he is a guest like the rest
  hush_() {
    const L = this.L, N = this.net, K = this.link, H = N && N.links.get(N.hub), quiet = () => performance.now() - H.seen; if (!L || L.solo || this.host || L.heir !== this.me || !L.on || !K || K.waiting || !H || this.limbo || this.polled || quiet() < (N.spares.size ? 4500 : 7000)) return; const P = this.polled = []; for (const l of N.spares.values()) N.raw(l, {k: 'gone?'});
    setTimeout(() => { if (this.polled !== P) return; this.polled = null; if (this.net !== N || this.host || this.limbo || this.link !== K || N.links.get(N.hub) !== H || quiet() < 4500 || P.some(s => s < 3500)) return; this.take({L, R: null, n: 1, id: N.hub}, 2); }, 900);
  }
  // a guest keeps his line to the heir standing
  tie() {
    this.hush_(); const L = this.L, N = this.net; if (!L || L.solo || !N || this.host || L.heir === null || L.heir === undefined || L.heir === this.me || this.limbo) { if (N && N.side && !this.host && !this.limbo && L && (L.heir === null || L.heir === this.me)) N.keep(null); return; } if (N.dialing || N.side && N.side.id === L.heir && N.side.c.open || this.tied > performance.now()) return; const h = L.p.find(p => p.id === L.heir); if (!h) return; this.tied = performance.now() + 4000; N.keep(h.id, h.peer, ok => { this.ask({k: 'line', h: h.id, ok}); if (!ok) this.tied = performance.now() + 9000; });
  }
  // can somebody take over, and has everybody got a line to him?
  get safe() { const L = this.L; return !!(this.host && L && !L.solo && L.heir !== null && L.heir !== undefined && this.net.links.has(L.heir) && (performance.now() - this.named > 9000 || L.p.every(p => p.id === this.me || p.id === L.heir || !this.net.links.has(p.id) || this.lines.get(p.id)))); }
  // the host hands everything over. He stays in the lobby as one of the guests, or leaves
  pass() {
    const L = this.L, h = L && L.heir; if (!this.host || L.solo || h === null || h === undefined || !this.net.links.has(h)) return false; const K = this.link, R = K && !K.waiting ? K.save(1) : null; L.h = h; L.heir = null; for (const p of L.p) p.ready = 0;
    this.net.to(h, {k: 'crown', L, R, n: this.net.next, id: this.me}); this.net.all({k: 'moved', id: h}, h); this.net.yield_(h); this.fresh_(); if (K) K.yield_(); this.ui.lobby(); return true;
  }
  fresh_() { this.pack.clear(); this.gear.clear(); this.trunks = {}; this.said = ''; this.bad.clear(); this.lines.clear(); this.snap = null; clearTimeout(this.limbo); this.limbo = 0; }
  // what the heir needs to carry on. What is in the boxes only comes when it changed
  keepSnap(R) { const S = this.snap, b = S && !R.all ? S.b : new Map(); for (const [c, d] of R.b) b.set(c, d); this.snap = {...R, b}; }
  // this game runs it now. was: who ran it before, sudden: 1 he is gone for good, 2 nobody hears him
  take(m, sudden) {
    if (m.R) this.keepSnap(m.R); const R = this.snap, K = this.link, L = this.L = m.L; this.was = m.id; L.h = this.me; L.heir = null; if (sudden === 1) L.p = L.p.filter(p => p.id !== m.id); for (const p of L.p) p.ready = 0; const mine = this.net.lead(Math.max(m.n || 1, ...L.p.map(p => p.id + 1), ...(K ? [...K.mates.keys()].map(i => i + 1) : []))); this.fresh_(); if (sudden) this.net.all({k: 'moved', id: this.me});
    if (K) K.crown(R, m.id, sudden); for (const q of mine) this.hear(this.me, q); if (L.on && !K && !L.p.some(p => p.raid)) L.on = 0; else if (L.on && !K) { for (const p of L.p) p.raid = p.w = 0; L.on = 0; this.net.all({k: 'reset'}); } this.ui.say('You are the host now'); this.tell();
  }
  // somebody else runs it now
  moved(id) { if (!this.L || this.host || this.net.hub === id) return; const h = this.L.p.find(p => p.id === id); if (!h) return; clearTimeout(this.limbo); this.limbo = 0; if (this.L.h !== id) this.ui.say(`${h.name} is the host now`); this.L.h = id; this.L.heir = null; this.said = ''; this.snap = null; this.net.follow(id, h.peer); if (this.link) this.link.moved(); this.ui.lobby(); }
  // on the silent line: the heir asks whether the host is gone for us too, or already speaks as the host
  aside(id, m) { const N = this.net; if (m.k === 'gone?') { const L = N.links.get(N.hub); N.raw(N.side, {k: 'gone!', s: L ? Math.round(performance.now() - L.seen) : 1e9}); return; } if (m.k === 'gone!') { if (this.polled) this.polled.push(m.s); return; } if (this.host || !this.L || id !== this.L.heir && id !== this.L.h) return; this.moved(id); if (m.k !== 'moved') this.hear(id, m); }
  // the host is gone. The heir makes sure the others do not hear him either, then carries on. The rest wait for him
  orphan(why) {
    const L = this.L, N = this.net, old = N && N.hub; if (!L || L.solo || this.starting || L.heir === null || L.heir === undefined || this.limbo || this.link && this.link.waiting) return this.lost(why); const h = L.p.find(p => p.id === L.heir); if (!h) return this.lost(why);
    if (L.heir === this.me) { this.polled = []; for (const l of N.spares.values()) N.raw(l, {k: 'gone?'}); this.limbo = setTimeout(() => { this.limbo = 0; const P = this.polled; this.polled = null; if (this.net !== N || this.host) return; if (P.some(s => s < 1500) && !P.some(s => s > 5000)) return this.lost(why); this.take({L: this.L, R: null, n: 1, id: old}, 1); }, N.spares.size ? 900 : 50); return; }
    this.ui.say(`The host is gone. ${h.name} takes over`, 'bad'); this.limbo = setTimeout(() => this.lost(why), 15000);
  }
  // you are out of it, in your garage. The county goes on
  outside() { this.inside = 0; this.said = ''; this.trunks = {}; this.ask({k: 'home'}); this.sync(1); }
  // a new county for everybody. Only when nobody is in the old one
  reset() { const L = this.L; if (!this.host || !L || L.p.some(p => p.raid)) return; this.net.all({k: 'reset'}); this.wipe(); L.on = 0; L.rvn = 4; for (const p of L.p) { p.raid = p.ready = p.w = 0; } this.tell(); }
  wipe() { const l = this.link; this.link = null; this.inside = 0; this.said = ''; this.trunks = {}; if (l) { l.cut('This county is gone'); this.G.forget(); } }
}
// what somebody is seen wearing and carrying
export const kitOf = p => { const k = {}; for (const s in p.slots) if (p.slots[s]) { const i = p.slots[s]; k[s] = i.att ? [i.id, 0, Object.keys(i.att)] : i.id; } return k; };
export const kitWear = k => { const slots = {}; for (const s in k) slots[s] = Array.isArray(k[s]) ? {id: k[s][0], att: Object.fromEntries((k[s][2] || []).map(a => [a, 1]))} : {id: k[s]}; return {slots}; };
