// One raid, several players. The host's game runs the scavs, the other crews and the loot. Every player runs his own legs and his own gun,
// and whoever sits at the wheel runs the RV. This file carries it all back and forth.
import {THREE} from './gfx.js';
import {Survivor} from './actors.js';
import {Nav} from './world.js';
import {ITEMS, reach} from './data.js';
import {make, add, addAny, take, grid, bodyOf, GRIDS, cell, each, bags, remove, spot, size, isBag, packed, unpack, mark} from './inv.js';
import {kitOf, kitWear, TEAMS} from './party.js';
import {wear} from './parts.js';
import {Crews} from './bots.js';
import * as A from './audio.js';
import {hang, pane, ease} from './lean.js';
import * as Door from './door.js';
import {off} from './peek.js';
const SEL = ['primary', 'primary2', 'sidearm', 'melee'], FOOD = ['water', 'energy', 'beans', 'chips', 'pills', 'bandage', 'medkit', 'stim', 'surgery'], KIND = {water: 'drink', energy: 'drink', beans: 'eat', chips: 'eat', pills: 'pill', stim: 'pill', surgery: 'wrap', bandage: 'wrap', medkit: 'wrap'};
const flat = o => JSON.parse(JSON.stringify(o)), cl = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), R1 = v => Math.round(v * 100) / 100, P3 = p => [R1(p.x), R1(p.y), R1(p.z)], tq = new THREE.Quaternion(), tp = new THREE.Vector3(), PS = 36, RS = 19, ACTS = ['pick', 'pry', 'search', 'help', 'lift', 'fix', 'wire', 'turn'];
// steps of 5 cm: two bytes then reach 1638 m, which is further than the county goes
const SC = 20;
const clean = i => { if (!i || !ITEMS[i.id]) return null; if (ITEMS[i.id].g && !i.g) i.g = grid(...ITEMS[i.id].g); return i; }, tidy = g => { g.items = (g.items || []).filter(clean); return g; };
export class Link {
  constructor(R, mp) {
    this.R = R; this.mp = mp; this.net = mp.party.net; this.me = mp.me; this.hot9 = new Set(); this.mates = new Map(); this.boxes = new Map(); this.locks = new Map(); this.seats = {}; this.held = null; this.t1 = this.t2 = this.t3 = this.tk = 0; this.born = []; this.lost = []; this.pile = 0; this.fates = []; this.kitS = ''; this.waiting = true; this.ready = new Set([this.me]); this.age = 0; this.asks = new Map(); this.miss = new Set(); this.mt = 0; this.fins = new Map(); this.home = null; this.gn = 0;
    for (const m of mp.men) if (m.id !== this.me) this.join(m);
    for (const t of mp.teams) { this.seats[t.i] = t.late ? t.late.s : [0, 1, 2, 3].map(i => t.ids[i] ?? null); } R.W.boxes.forEach((b, i) => this.reg(b, 'b' + i)); for (const t of mp.teams) this.hold9(t);
    this.roles();
  }
  // somebody who is in there, or comes back. Who died before leaves his body where it is
  join(m) {
    const R = this.R, old = this.mates.get(m.id); { if (old && old.dead) { this.mates.delete(m.id); old.gone = old.out = 1; old.grave = 1; this.mates.set('g' + ++this.gn, old); } const man = old && !old.dead ? old.man : new Survivor(R.scene), q = {id: m.id, name: m.name, team: m.team + 1, c: TEAMS[m.team].c, kit: m.kit, man, x: 0, y: 0, z: 0, vx: 0, vz: 0, n: null, age: 9, hp: 100, dead: 0, out: 0, rv: null, sees: 0, yaw: 0, pit: 0, f: 0, sel: 0, v: new Float32Array(PS)}; q.T = {mate: q, team: q.team, x: 0, y: 0, z: 0, see: 1}; man.wear(kitWear(m.kit)); man.hide(); if (m.away) q.out = q.T.dead = 1; this.mates.set(m.id, q); if (this.host) { if (old && old.nav) q.nav = q.T.nav = old.nav; else this.scout(q); } return q; }
  }
  // the hold of an RV is a container like any other
  hold9(t) { return this.reg({n: `${TEAMS[t.tm].n} crew's RV`, kind: 'rv', g: t.rv.store, ri: t.i, x: 0, z: 0, lock: 1}, 'r' + t.i); }
  // whose RV a team came in with last
  side(tm) { let r = null; for (const t of this.mp.teams) if (t.tm === tm && (!r || t.i > r.i)) r = t; return r; }
  // this game runs the raid, or only shows it. That can change in the middle
  get host() { return !!this.net.host; }
  scout(q) { q.nav = q.T.nav = new Nav(this.R.W); this.R.W.navs.push(q.nav); }
  roles() {
    const R = this.R; R.H.ask = R.H.cut9 = R.H.onlay = R.H.born = R.H.bye = null; if (!this.host) { R.H.ask = (o, n, vx, vz, by, head) => { this.net.up({k: 'h', i: o.i, n: R1(n), v: [R1(vx), R1(vz)], by, h: head ? 1 : 0, q: R.H.soft !== 1 ? R.H.soft : undefined}); return true; }; R.H.cut9 = o => { if (!o.dead && this.byId) this.byId.delete(o.i); }; } else { R.H.onlay = (o, m) => this.net.all({k: 'lay', i: o.i, p: [Math.round(m.x * 50) / 50, Math.round(m.y * 50) / 50, Math.round(m.z * 50) / 50]}); R.H.born = o => this.born.push(o); R.H.bye = o => this.lost.push(o.i); }
    R.H.quiet = !this.host;
  }
  reg(b, c) { b.c = c; this.boxes.set(c, b); return b; }
  team(i) { return this.mp.teams.find(t => t.i === i); }
  store(rv) { return this.team(rv.i).rv.store; }
  get crew() { return [...this.mates.values()].filter(m => m.team === this.R.team && !m.grave); }
  // ---------- sending ----------
  up(m) { if (this.host) this.hear(this.me, m); else this.net.up(m); }
  all(m) { if (this.host) this.net.all(m); else { m.all = 1; this.net.up(m); } }                       // everybody else sees it too
  to(id, m) { if (id === this.me) this.hear(this.net.hub, m); else if (this.host) this.net.to(id, m); else this.net.up({...m, to: id}); }
  loaded() { this.up({k: 'loaded', id: this.me}); }
  // ---------- every frame ----------
  step(dt) {
    const R = this.R, p = R.p; this.age += dt; if (!this.host && (this.mt -= dt) < 0) { this.mt = .6; this.missing(); } for (const m of this.mates.values()) this.move(m, dt);
    if ((this.t1 -= dt) < 0) { this.t1 = .066; if (!R.over) this.sendMe(); }
    for (const r of R.rvs) if (r.auth === this.me && !r.out && ((r.nt = (r.nt || 0) - dt) < 0)) { r.nt = Math.abs(r.f) > .2 || r.shook ? .066 : .5; r.shook = 0; this.sendRV(r); } for (const r of R.rvs) if (r.pd && r.auth === this.me && !r.out && (r.pt = (r.pt || 0) - dt) < 0) { r.pt = .2; r.pd = 0; this.tellParts(r); }
    if (this.host) { if (this.born.length) { this.net.all({k: 'sp', l: this.born.filter(o => !o.dead).map(o => this.who(o))}); this.born.length = 0; } if (this.lost.length) { this.net.all({k: 'ds', l: this.lost}); this.lost = []; } if ((this.t3 -= dt) < 0) { this.t3 = .085; this.sendAll(); } this.guides(dt); if ((this.tk -= dt) < 0) { this.tk = 5; this.net.all({k: 'time', c: R1(R.clock), w: R.skySet || undefined}); } this.backup(dt); this.upkeep(dt); if (this.waiting && (this.age > 45 || [...this.mates.values()].every(m => m.out || this.ready.has(m.id)))) { this.waiting = false; this.net.all({k: 'begin'}); } }
  }
  sendMe() {
    const R = this.R, p = R.p, a = this.buf1 = this.buf1 || new Float32Array(PS), u = R.use, hot = R.aim || p.swing || R.time - (R.shotT || -9) < 2.2 || p.reload > 0 || R.gun && R.gun.laser; a[0] = 1; a[1] = this.me; a[2] = p.x; a[3] = p.y; a[4] = p.z; a[5] = p.vx; a[6] = p.vz; a[7] = R.yaw; a[8] = R.pit;
    a[9] = (p.crouch ? 1 : 0) | (p.prone ? 2 : 0) | (hot && !R.run ? 4 : 0) | (R.run ? 8 : 0) | (R.act || u && !u.eat ? 16 : 0) | (R.light ? 32 : 0) | (R.driving ? 64 : 0) | (R.power > 1 ? 128 : 0) | (R.welding ? 256 : 0) | (p.mant ? 1024 : 0) | (p.fly > .04 ? 2048 : 0) | (R.down ? 512 : 0) | (R.driving && R.lean > .4 ? 4096 | (R.win.s > 0 ? 8192 : 0) : 0) | (p.lad ? 16384 : 0) | (p.on && !R.driving ? 32768 : 0) | (p.mant && R.mv && R.mv.over ? 65536 : 0) | (R.nvOn ? 131072 : 0); a[10] = SEL.indexOf(p.sel); a[11] = p.roll || 0; a[12] = p.mant ? p.mant.y - p.y : p.ra || 0; a[13] = p.swing || 0; a[14] = p.reload > 0 ? p.reload / (p.reloadT || 1) : 0; a[15] = u && u.eat ? FOOD.indexOf(u.id) + 1 : 0; a[16] = p.mant ? Math.min(.99, p.mant.t) : u ? Math.min(1, u.t / u.T) : 0; a[17] = R.down ? -Math.max(.01, R.down.t) : p.hp; a[31] = R.driving ? 0 : p.tl || 0; if (!R.driving) a[26] = R.power > 1 ? R.power : 0; a[18] = R.driving ? R.rv.i : -1; { const w = R.driving || R.down ? null : R.doing(); a[32] = w ? ACTS.indexOf(w.k) + 1 : 0; if (w) { a[33] = w.u || 0; a[34] = w.h ?? 1; a[35] = (w.d ?? .5) + (w.q ? 10 : 0); } } if (p.mant && R.mv) { a[12] = R.mv.ledge || 0; a[27] = R.mv.yaw; a[28] = R.mv.edge ?? .4; a[29] = R.mv.step ? 0 : R.mv.u; a[30] = R.mv.hang || 0; } else if (p.lad) { a[12] = p.y - p.lad.L.y0; a[27] = p.lad.L.rv ? p.lad.L.rv.yaw : p.lad.L.yaw; } else if (p.on && !R.driving) { a[19] = p.on.rv.i; a[20] = p.on.a; a[21] = p.on.rv.onto(p.x, p.y, p.z)[1]; a[22] = p.on.b; a[23] = p.on.rv.yaw; }
    if (R.driving && this.gunner(R.rv)) R.rv.v.turrets.slice(0, 4).forEach((t, i) => { a[19 + i * 2] = t.t.rotation.y; a[20 + i * 2] = t.p.rotation.x; }); this.host ? this.net.binAll(a.buffer) : this.net.bin(this.net.hub, a.buffer);
  }
  sendRV(r) { const a = this.buf2 = this.buf2 || new Float32Array(RS), d = r.d; a.set([2, r.i, d.p.x, d.p.y, d.p.z, d.q.x, d.q.y, d.q.z, d.q.w, d.v.x, d.v.y, d.v.z, r.steer, r.thr, r.rpm, r.hull, r.fuel, (r.dead ? 1 : 0) | (r.nit ? 2 : 0), this.me]); if (this.host) this.net.binAll(a.buffer); else this.net.bin(this.net.hub, a.buffer); }
  // the host tells each player about the scavs he could see
  sendAll() {
    const L = this.R.H.l; for (const m of this.mates.values()) { if (m.gone || m.home) continue; if (m.f & 3) { /* who is looking at him while he creeps */ const e = []; for (const o of L) if (!o.dead && o.tg === m.T && Math.abs(o.x - m.x) < 120 && Math.abs(o.z - m.z) < 120) { if (o.st === 'fight') { if (o.los) e.push(o.i, 1); } else if (o.sus > .03) e.push(o.i, Math.min(.99, o.sus)); } if (e.length || m.ey9) this.net.bin(m.id, new Float32Array([5, e.length / 2, ...e.slice(0, 60)]).buffer); m.ey9 = e.length; } const far = m.f & 128 ? reach((m.n[26] || 4) * .7) : 175, l = L.filter(o => !o.dead && Math.abs(o.x - m.x) < (o.sn9 ? Math.max(far, 200) : far) && Math.abs(o.z - m.z) < (o.sn9 ? Math.max(far, 200) : far)), b = new ArrayBuffer(8 + l.length * 14), v = new DataView(b); v.setFloat32(0, 3, true); v.setUint16(4, l.length, true); v.setUint8(6, Math.min(255, m.T.hot || 0)); let q = 8;
      for (const o of l) { v.setUint16(q, o.i, true); v.setInt16(q + 2, o.x * SC, true); v.setInt16(q + 4, o.y * 100, true); v.setInt16(q + 6, o.z * SC, true); v.setUint8(q + 8, Math.round((wrap(o.yaw) + Math.PI) * 40.5)); v.setUint8(q + 9, Math.min(255, o.spd * 25)); v.setUint8(q + 10, (o.crouch ? 1 : 0) | (o.aiming ? 2 : 0) | (o.st === 'fight' ? 4 : 0) | (o.burn > 0 ? 8 : 0) | (o.rel > 0 ? 16 : 0)); v.setInt8(q + 11, (o.pit || 0) * 100); v.setUint8(q + 12, o.rel > 0 ? cl(o.rel / (o.gun ? o.gun.reload * 1.35 : 1), 0, 1) * 255 : (o.swing || 0) * 255); v.setUint8(q + 13, (o.down > 0 ? Math.min(63, Math.ceil(o.down)) : 0) | (o.rol > 0 ? 64 : 0) | (o.busy > 0 ? 128 : 0)); q += 14; } this.net.bin(m.id, b); }
  }
  who(o) { return {i: o.i, r: o.role, w: o.wear, a: o.arm, q: o.att && o.att.length ? o.att : undefined, o: o.opt, s: R1(o.seed), g: R1(o.grime), c: R1(o.sc), p: P3(o), y: R1(o.yaw), t: o.team, sn: o.sn9 ? 1 : undefined}; }
  // the way to each player, for the scavs who are after him
  guides(dt) { for (const m of this.mates.values()) { if (m.out || m.dead) continue; if ((m.gt = (m.gt || Math.random() * .5) - dt) < 0) { m.gt = .5; if (!m.rv || Math.abs(m.rv.f) < 9) m.nav.flow(m.x, m.z, m.y); } } }
  // ---------- receiving ----------
  bin(id, b) {
    const n = b.byteLength; if (n < 8) return; if (new DataView(b).getFloat32(0, true) === 3) { if (!this.host) this.puppets(new DataView(b)); return; } const a = new Float32Array(b); if (a[0] === 4) { if (!this.host) this.R.mech.take(a); return; } if (a[0] === 5) { if (!this.host) { this.eyes = []; this.eyesAt = this.age; for (let i = 2; i + 1 < a.length; i += 2) this.eyes.push([a[i], a[i + 1]]); } return; } if (a[0] === 1) { const m = this.mates.get(a[1]); if (!m || this.host && id !== a[1]) return; if (this.host) this.relay(m, b); if (a.length === PS && isFinite(a[2] + a[3] + a[4] + a[7])) this.state(m, a); }
    else if (a[0] === 2) { const r = this.R.rvs.find(q => q.i === a[1]); if (!r || r.auth === this.me || this.host && r.auth !== id) return; if (this.host) this.net.binAll(b, id); if (a.length === RS && isFinite(a[2] + a[5] + a[9])) { r.n = a.slice(); r.age = 0; if (!r.seen) { r.seen = 1; r.d.p.set(a[2], a[3], a[4]); r.d.q.set(a[5], a[6], a[7], a[8]); } } }
  }
  // far away strangers get every fifth step, that is enough for the map
  relay(m, b) { m.rn = (m.rn || 0) + 1; for (const q of this.mates.values()) if (q !== m && !q.gone && !q.home && (Math.hypot(q.x - m.x, q.z - m.z) < 230 || m.rn % (q.team === m.team ? 3 : 6) === 0)) this.net.bin(q.id, b); }
  state(m, a) { if (!m.n) { m.x = a[2]; m.y = a[3]; m.z = a[4]; m.yaw = a[7]; } m.n = a.slice(); m.age = 0; m.f = a[9]; m.hp = a[17]; m.rv = a[18] >= 0 ? this.R.rvs.find(r => r.i === a[18]) : null; if (m.rv) { m.rv.v.turrets.slice(0, 4).forEach((t, i) => { if (this.seatOf(m.id, m.rv) === this.gunSeat(m.rv)) { t.wy = a[19 + i * 2]; t.wp = a[20 + i * 2]; } }); } }
  puppets(v) { const H = this.R.H, n = v.getUint16(4, true); H.chasing = v.getUint8(6); let q = 8; for (let k = 0; k < n; k++, q += 14) { const id = v.getUint16(q, true), o = this.byId && this.byId.get(id); if (!o) this.miss.add(id); if (!o || o.dead) continue; o.nx = v.getInt16(q + 2, true) / SC; o.ny = v.getInt16(q + 4, true) / 100; o.nz = v.getInt16(q + 6, true) / SC; o.nyaw = v.getUint8(q + 8) / 40.5 - Math.PI; o.spd = v.getUint8(q + 9) / 25; const f = v.getUint8(q + 10); o.crouch = f & 1; o.aiming = !!(f & 2); const st = f & 4 ? 'fight' : 'idle'; o.st = st; o.burn = f & 8 ? .3 : 0; o.pit = v.getInt8(q + 11) / 100; const ph = v.getUint8(q + 12) / 255; if (f & 16) { o.rel = ph * (o.gun ? o.gun.reload * 1.35 : 1); o.swing = 0; } else { o.rel = 0; o.swing = ph; } const dn = v.getUint8(q + 13); o.down = dn & 63; o.rb = dn & 64 ? 1 : 0; o.busy = dn & 128 ? .35 : 0; if (Math.hypot(o.nx - o.x, o.nz - o.z) > 5) { o.x = o.nx; o.z = o.nz; o.y = o.ny; } o.ago = 0; } }
  hear(id, m) {
    const R = this.R; if (this.host && id !== this.me && !this.mates.has(id)) return; if (this.host && m.to !== undefined) { const t = m.to; delete m.to; m.from = id; if (t !== this.me) return this.net.to(t, m); } if (this.host && m.all && id !== this.me) { delete m.all; this.net.all({...m, from: id}, id); m.from = id; } const f = this['on_' + m.k]; if (f) f.call(this, m, this.host ? id : m.from ?? this.net.hub);
  }
  on_loaded(m, id) { this.ready.add(id); }
  on_begin() { this.waiting = false; }
  on_time(m) { this.R.setTime(m); }
  on_kit(m, id) { const q = this.mates.get(m.id); if (q) { q.kit = m.kit; q.man.wear(kitWear(m.kit)); } }
  // ---------- scavs and other crews ----------
  on_sp(m) { this.byId = this.byId || new Map(); for (const s of m.l) { if (!ITEMS[s.a] || this.byId.has(s.i)) continue; const o = this.R.H.spawn(s.r, s.p[0], s.p[2], 'idle', 0, s.p[1], 0, s); if (!o) continue; o.team = s.t; o.y = s.p[1]; o.yaw = o.nyaw = s.y; o.nx = o.x; o.ny = o.y; o.nz = o.z; this.byId.set(o.i, o); } }
  // What the host tells about has to exist here as well, and what he no longer tells about must not stand around. Whatever does not fit is asked for
  missing() {
    const v = this.R.view || this.R.p, l = [...this.miss]; this.miss.clear(); if (this.byId) for (const [i, o] of this.byId) if (!o.dead && o.ago > 3 && Math.hypot(o.x - v.x, o.z - v.z) < 140) l.push(i); if (l.length) this.net.up({k: 'who', l: l.slice(0, 60)});
  }
  on_who(m, id) {
    if (!this.host || !Array.isArray(m.l)) return; const H = this.R.H, sp = [], ds = []; for (const i of m.l.slice(0, 60)) { const o = H.l.find(q => q.i === i); if (!o) ds.push(i); else if (o.dead) { if (o.last9) this.net.to(id, o.last9); else ds.push(i); } else sp.push(this.who(o)); } if (sp.length) this.net.to(id, {k: 'sp', l: sp}); if (ds.length) this.net.to(id, {k: 'ds', l: ds});
  }
  on_anew(m) { const R = this.R, B = l => (Array.isArray(l) ? l : []).map(c => this.boxes.get(c)).filter(b => b && b.c !== this.held); R.restock.put(B(m.l), m.m || [], m.p || [], B(m.x)); }
  // somebody who died long ago and has been back since
  on_bury(m) { if (!Array.isArray(m.p)) return; const R = this.R, at = q => q && Math.hypot(q.x - m.p[0], q.z - m.p[1]) < 3; for (const [id, q] of this.mates) if (q.grave && at(q)) { this.mates.delete(id); q.man.hide(); } for (const b of R.W.boxes) if (b.kind === 'corpse' && at(b)) { b.gone = 1; if (R.graves) R.graves = R.graves.filter(g => { if (!at(g.box)) return true; g.hide(); return false; }); } }
  on_ds(m) { const H = this.R.H; for (const i of m.l) { const o = this.byId && this.byId.get(i); if (!o) continue; this.byId.delete(i); H.l = H.l.filter(q => q !== o); H.drop(o); if (o.box) o.box.gone = 1; } }
  on_h(m, id) { const o = this.R.H.l.find(q => q.i === m.i), q = this.mates.get(id); if (!o || o.dead) return this.on_who({l: [m.i]}, id); if (isFinite(m.n)) { if (m.s) o.stun = Math.max(o.stun, m.s); if (m.b) o.burn = m.b; if (m.n) { const H = this.R.H; H.soft = m.q > 0 && m.q < 3 ? m.q : 1; H.hurt(o, Math.min(m.n, 4000), m.v[0], m.v[1], m.by, m.h, q ? q.T : id === this.me ? this.R.T : undefined); H.soft = 1; } } }
  touch(o, b, s) { if (this.host) { if (b) o.burn = b; if (s) o.stun = s; } else { if (b && o.burn > b - 1) return; if (b) o.burn = b; this.net.up({k: 'h', i: o.i, n: 0, b, s}); } }
  died(o, by, head, who) { this.reg(o.box, 'o' + o.i); this.net.all(o.last9 = {k: 'die', i: o.i, f: (o.fall || []).map(v => typeof v === 'number' ? R1(v) : v), by, h: head ? 1 : 0, w: who && who.mate ? who.mate.id : who && who.me ? this.me : -1, p: P3(o)}); }
  on_die(m) { const o = this.byId && this.byId.get(m.i); if (!o || o.dead) return; o.x = m.p[0]; o.y = m.p[1]; o.z = m.p[2]; o.dead = .001; o.fall = m.f; this.R.killed(o, m.by, m.h, m.w === this.me ? {me: 1} : null); this.reg(o.box, 'o' + o.i); if (m.w === this.me) this.R.ui.hit(1, m.h); }
  // where he came to rest on the host's screen is where he lies
  on_lay(m) { const o = this.byId && this.byId.get(m.i); if (o && o.dead && Array.isArray(m.p) && m.p.every(isFinite)) o.lay = m.p; }
  // the machines
  on_mh(m, id) { const u = this.R.mech.l[m.i], q = this.mates.get(id); if (u && isFinite(m.n) && q) this.R.mech.hurt(u, Math.min(m.n, 4000), m.p || '', m.by, m.h, q.T); } on_mj(m) { if (Number.isInteger(m.j) && m.j >= 0 && m.j < 4) this.R.mech.snapped(m); } on_mk(m) { this.R.mech.ended(m, m.w === this.me ? {me: 1} : null); }
  on_mo(m) { const u = this.R.mech.l[m.i]; if (u && u.on9) { u.out9 = 1; } }
  on_mb(m) { const u = this.R.mech.l[m.i]; if (u) { u.man = {w: m.w, o: m.o}; u.on9 = 1; u.out9 = 0; this.R.mech.dress9(u); } }
  on_n(m) { this.R.H.noise(m.x, m.z, Math.min(110, m.r)); if (m.s) this.R.heard(m.x, m.z, Math.min(110, m.r)); }
  on_bark(m) { const o = this.byId && this.byId.get(m.i); if (o && !o.dead) this.R.barks.play(o, m.f, m.n, m.c); }
  on_wave(m) { const q = this.R.W.keep[m.i]; if (q) this.R.waved(q, String(m.d).slice(0, 12)); } on_mr(m) { for (const n of m.l || []) this.R.mech.again(n); }
  on_horn(m) { const q = this.R.W.keep[m.i]; if (!q || !q.horn) return; if (m.fix) { q.cut = q.blown = 0; return; } if (m.cut) this.R.hornCut(q); else { if (m.on) q.blown = 1; this.R.blare(q, m.on); } }
  noise(x, z, r, loud) { if (r < 12 && (this.nz = (this.nz || 0) + 1) % 2) return; this.net.up({k: 'n', x: R1(x), z: R1(z), r, s: loud ? 1 : undefined}); }
  on_wound(m) { const R = this.R; if (R.over || R.driving && !(R.lean > .3)) return; if (m.b) R.blow = m.b; R.wound(Math.min(400, m.n), m.z, m.q > 0 && m.q < 3 ? m.q : 1); if (m.bite) { R.p.slow = .4; A.play('hit', .8); } this.by = m.who; }
  // somebody of a crew goes down, and somebody else picks him up
  get myName() { const m = this.mp.men.find(q => q.id === this.me); return m ? m.name : 'Your mate'; }
  on_down(m, id) { const q = this.mates.get(m.id ?? id); if (!q || this.R.over) return; if (q.team === this.R.team) { this.R.ui.say(`${q.name} is down. Get to him`, 'bad', 'mate'); A.play('hurt', .5); } }
  on_helping() { const d = this.R.down; if (d) d.help = this.R.time + .9; }
  on_revive(m) { this.R.revived(String(m.by || 'Your mate').slice(0, 20)); }
  on_whiz(m) { const p = m.p, d = m.d; if (Array.isArray(p) && Array.isArray(d) && [...p, ...d].every(isFinite)) A.whiz(p[0], p[1], p[2], d[0], d[1], d[2]); else A.play('whiz', .7); }
  // ---------- things everybody sees and hears ----------
  shot(kind, id, m, ends, n) { this.all({k: 'fx', s: kind, i: id, m: P3(m), q: ends.map(P3), n}); }
  on_fx(m, id) { const R = this.R, fx = R.fx, a = {x: m.m[0], y: m.m[1], z: m.m[2]}; if (Math.hypot(a.x - (R.view || R.p).x, a.z - (R.view || R.p).z) > 320) return; fx.flash(a.x, a.y, a.z, m.n > 1 ? 1.4 : .9); fx.puff(a.x, a.y, a.z, m.n > 1 ? .38 : .25, '#fff0a0', .07, 0, 0, 0); if (m.s) A.at(m.s, a.x, a.z, 1.05, a.y); for (const q of m.q) { const b = {x: q[0], y: q[1], z: q[2]}; fx.ray(a, b, '#ffd8a0', .03, .07); fx.burst(b.x, b.y, b.z, 2, ['#d8ccb0', '#8a8078'], 2, .05, 1.5, .35); if (!R.driving && !R.over) { const p = R.p, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / l; if (t > 3 && t < l && Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / l < 1.6 && Math.random() < .6) A.whiz(a.x + dx * t / l, p.y + 1.5, a.z + dz * t / l, dx, b.y - a.y, dz, 1.3); } } if (m.i >= 0) { const q = this.mates.get(m.i); if (q) { q.man.kick = .12; q.shot = this.age; } } else { const o = this.byId && this.byId.get(-m.i - 1); if (o) o.a.kick = .14; else if (m.i < -60000) R.mech.shot(-m.i - 1); } }
  on_lob(m) { this.R.lob(m.id, {x: m.p[0], y: m.p[1], z: m.p[2]}, ...m.v, 1); const t = this.R.thrown[this.R.thrown.length - 1]; if (m.l) { t.lob = 1; t.t = 4; } }
  on_break(m) { const R = this.R, W = R.W; if (m.b !== undefined) { const b = W.breaks[m.b]; if (b && !b.o.off) { W.smash(b); for (const s of W.near(b.x, b.z, 3)) if (s.brk === b) s.off = 1; A.at('wood', b.x, b.z, 1, (b.y ?? A.ear.y - 1) + 1); } } else if (m.t !== undefined) { const o = W.trees[m.t]; if (o && !o.dead) { o.dead = 1; W.stale = W.felled = 1; for (const s of W.near(o.x, o.z, 2)) if (s.tree === o) s.off = 1; A.at('tree', o.x, o.z, .9, (o.y ?? A.ear.y - 1) + 1); } } else if (m.w !== undefined) { const w = W.wrecks[m.w]; if (w) { w.x = m.p[0]; w.z = m.p[1]; w.yaw = m.p[2]; w.vx = m.v[0]; w.vz = m.v[1]; w.vr = m.v[2]; } } }
  on_sn(m) { if (!this.host && Array.isArray(m.l)) this.R.snip.heard(m.l.slice(0, 12)); }
  on_raise(m) { const b = this.R.W.breaks[m.b]; if (b && b.k === 'boomarm') this.R.W.raise(b); }
  on_pump(m) { const q = this.R.W.pumps[m.i]; if (q) q.fuel = m.f; } on_unlock(m) { const b = this.boxes.get(m.c); if (b) { b.lock = 0; if (b.ri !== undefined && this.R.crews) this.R.crews.alarm(b.ri); if (b.ri !== undefined && this.rig(b.ri).own === this.R.team) this.R.ui.say('Your RV has been broken into', 'bad', 'rv'); } } on_alarm(m) { if (this.R.crews) this.R.crews.alarm(m.i); const rv = this.rig(m.i); if (rv && rv.own === this.R.team && !this.R.over) { this.R.ui.say('Somebody is breaking into your RV', 'bad', 'rv'); A.at('pry', rv.x, rv.z, 1, (rv.y ?? A.ear.y - 1) + 1); } }
  on_shove(m) { const R = this.R, b = this.rig(m.i), a = this.rig(m.a); if (!a || !b || b.out || b.auth !== this.me || ![...m.p, ...m.j, m.v].every(isFinite)) return; R.shoved(b, a, {p: m.p, j: m.j, v: Math.min(40, m.v)}); }
  on_siren(m) { const r = this.R.rvs.find(q => q.i === m.i); if (r) { this.R.siren = 15; this.R.sirRV = r; } }
  on_say(m) { this.R.ui.say(String(m.t).slice(0, 90), m.b ? 'bad' : '', typeof m.c === 'string' ? m.c : ''); }
  // ---------- the RVs ----------
  rig(i) { return this.R.rvs.find(r => r.i === i); }
  // four places: 0 at the wheel, 1 beside him, 2 and 3 in the back. Which one you get depends on the door you use
  seatOf(id, rv) { return this.seats[rv.i] ? this.seats[rv.i].indexOf(id) : -1; }
  // the roof guns. Alone, you drive and shoot. With others on your team, they belong to the seat beside the driver and to nobody else, whether it is taken or not. Somebody who has left the game does not count
  band(id) { const t = this.teamOf(id); let n = this.R.team - 1 === t ? 1 : 0; for (const q of this.mates.values()) if (q.team - 1 === t && !q.gone) n++; return n; }
  gunSeat(rv) { const d = (this.seats[rv.i] || [])[0]; return d != null && this.band(d) < 2 ? 0 : 1; }
  gunner(rv) { return this.seatOf(this.me, rv) === this.gunSeat(rv); } aboard(rv) { return (this.seats[rv.i] || []).filter(i => i != null); }
  sit(rv, door, h = 0) { this.off9 = 0; this.up({k: 'sit', i: rv.i, d: door, h}); } rise(rv) { this.off9 = this.age + 1.5; this.up({k: 'rise', i: rv.i}); }
  on_sit(m, id) { const s = this.seats[m.i], rv = this.R.rvs.find(r => r.i === m.i); if (!s || !rv || rv.out || s.includes(id)) return; const T = this.teamOf(id) + 1; if (rv.own !== T ? !T || m.d !== 0 || !(m.h || rv.key === T) || this.aboard(rv).length || rv.crew : rv.lame && m.d === 0 && !m.h) return; /* somebody else's RV has to be hot-wired, and so does one of yours that was shut down. The one you came in you have the key to */ const k = (m.d === 0 ? [0] : m.d === 1 ? [1] : [2, 3]).find(q => s[q] == null); if (k === undefined) { this.to(id, {k: 'say', t: m.d === 0 ? 'Somebody is already at the wheel' : 'That seat is taken', b: 1}); return; } s[k] = id; if (k === 0) rv.auth = id; if (rv.own !== T || rv.lame && k === 0) { const had = rv.own; if (rv.bot) { rv.bot = 0; rv.crew = 0; if (this.R.crews) this.R.crews.robbed(rv.i); if (k) rv.auth = id; } const q = {k: 'took', i: rv.i, t: T, id}; this.net.all(q); this.on_took(q); if (had !== T) this.stock(this.boxes.get('r' + rv.i)); } this.tellSeats(m.i); }
  // an RV has changed hands
  // a mark of somebody in your crew
  on_pin(m, id) { const q = this.mates.get(id); if (q && q.team === this.R.team) this.R.pins.add(id, m); }
  on_took(m) { const R = this.R, rv = this.rig(m.i); if (!rv) return; const was = rv.own; rv.own = m.t; rv.lame = 0; rv.old9 = 0; let old = 0; for (const r of R.rvs) if (r !== rv && r.own === m.t && !r.out) { r.lame = 1; old = 1; } /* one crew, one RV that runs */ if (R.over) return; if (m.id === this.me && (was !== m.t ? rv.key !== m.t : 1)) take(R.carry, 'hotwire', 1); const end = old ? '. Your other RV will not start any more' : ''; if (m.t === R.team) R.ui.say(m.id === this.me ? (was === m.t ? 'It runs again' : 'It is yours') + (end || '. Drive it out on your side, and it stays yours') : `${(this.mates.get(m.id) || {}).name || 'Your mate'} took ${rv.key === m.t ? 'your RV back' : `the ${TEAMS[rv.tm].n} crew's RV`}${end}`); else if (was === R.team) R.ui.say('Your RV is being stolen', 'bad', 'rv'); }
  on_rise(m, id) { const s = this.seats[m.i]; if (!s || !s.includes(id)) return; s[s.indexOf(id)] = null; this.tellSeats(m.i); }
  teamOf(id) { return id === this.me ? this.R.team - 1 : this.mates.has(id) ? this.mates.get(id).team - 1 : -1; }
  tellSeats(i) { const rv = this.R.rvs.find(r => r.i === i), m = {k: 'seats', i, l: this.seats[i], a: rv.auth}; this.net.all(m); this.on_seats(m); }
  on_seats(m) { const R = this.R, rv = R.rvs.find(r => r.i === m.i); if (!rv) return; this.seats[m.i] = m.l; if (m.l.some(i => i != null)) rv.old9 = 0; const had = rv.auth; rv.auth = m.a; if (rv.auth === this.me && had !== this.me && rv.n) { rv.d.v.set(rv.n[9], rv.n[10], rv.n[11]); rv.d.still = 0; } if (R.over) return; const k = m.l.indexOf(this.me); if (k >= 0 && !R.driving && !(this.off9 > this.age)) { /* a list from before he got out does not pull him back in */ R.swap(rv); R.board(k); } }
  puppet(rv, dt) {
    const n = rv.n, d = rv.d; if (n) { rv.age += dt; const e = Math.min(rv.age, .3), k = Math.min(1, dt * 13); tp.set(n[2] + n[9] * e, n[3] + n[10] * e, n[4] + n[11] * e); if (tp.distanceTo(d.p) > 9) d.p.copy(tp); else d.p.lerp(tp, k); d.q.slerp(tq.set(n[5], n[6], n[7], n[8]), k); d.v.set(n[9], n[10], n[11]); d.steer = n[12]; rv.read(); rv.thr = n[13]; rv.rpm = n[14]; rv.hull = n[15]; rv.fuel = n[16]; const dead = !!(n[17] & 1); if (dead && !rv.dead) { if (rv.age9) { this.R.ablaze(rv); A.at('boom', rv.x, rv.z, 1.5, (rv.y ?? A.ear.y - 1) + 1); } if (rv === this.R.rv) this.R.ui.say('The RV has broken down. Get out and patch it.', 'bad', 'rv'); } if (rv.soot9 && !dead) { if (rv.hull >= rv.st.hull * .98) rv.scorch(0); else if (rv.dead) rv.scorch(.4); } rv.dead = dead; rv.age9 = 1; rv.nit = !!(n[17] & 2); for (const w of d.ws) { w.rot += rv.f * dt / w.R; if (w.st) w.st1 = n[12]; } } rv.pose();
  }
  // the roof guns follow whoever has them, on every screen, whoever runs the RV itself. Your own hands nobody else moves
  barrels(rv, dt) { const s = this.seats[rv.i], id = s ? s[this.gunSeat(rv)] : null; for (const t of rv.v.turrets) { if (id == null || id === this.me) { t.wy = undefined; continue; } if (t.wy === undefined) continue; t.t.rotation.y += wrap(t.wy - t.t.rotation.y) * Math.min(1, dt * 12); t.p.rotation.x += (t.wp - t.p.rotation.x) * Math.min(1, dt * 12); } }
  // hull damage, repairs and fuel go to whoever runs that RV
  care(rv, op, n, id) { if (rv.auth === this.me) this.R.tend(rv, op, n, id); else this.to(rv.auth, {k: 'care', i: rv.i, op, n: R1(n), p: id === undefined ? undefined : id || 0}); }
  on_care(m) { const rv = this.R.rvs.find(r => r.i === m.i); if (rv && isFinite(m.n)) { if (rv.auth !== this.me) { if (this.host) this.net.to(rv.auth, m); return; } this.R.tend(rv, m.op, m.n, m.p === undefined ? undefined : typeof m.p === 'string' && (rv.parts[m.p] || m.p === 'hull') ? m.p : null); rv.shook = 1; } }
  // how whole every part of an RV is, from whoever runs it
  tellParts(rv) { this.all({k: 'parts', i: rv.i, l: Object.values(rv.parts).map(p => Math.round(p.hp))}); }
  on_parts(m, id) { const rv = this.R.rvs.find(r => r.i === m.i); if (rv && rv.auth !== this.me && Array.isArray(m.l)) rv.setParts(m.l); }
  rvOut(rv) { this.up({k: 'leave', i: rv.i}); }
  on_leave(m, id) {
    const rv = this.rig(m.i), t = rv && this.side(rv.own - 1); if (!rv || rv.out || rv.auth !== id && id !== this.me) return; // whoever brought the RV of the crew that drives it out gets it, stolen or not
    const owner = t.ai || this.here(t.owner) ? t.owner : id; const l = this.aboard(rv), mine = [], loot = [], back = new Map(), view = flat(this.store(rv)), crew = this.mp.men.filter(q => q.team === t.tm).map(q => q.id); for (const i of unpack(view.items.slice())) if (!view.items.includes(i)) { let s = spot(view, i); while (!s) { view.h++; s = spot(view, i); } Object.assign(i, s); view.items.push(i); } for (const i of view.items) { delete i.hid; if (i.by && !crew.includes(i.by - 1)) delete i.by; } if (!t.ai) for (const id of crew) if (this.here(id)) this.to(id, {k: 'hold', i: t.tm, g: {w: view.w, h: view.h, items: view.items}, l});
    // what somebody of the crew brought along goes back to him, wherever he is now. Only what was found on the way is divided
    for (const i of unpack(flat(this.store(rv)).items)) { delete i.hid; if (i.g) mark(i.g.items); const o = i.by ? i.by - 1 : -1, m = o >= 0 && this.mp.men.find(q => q.id === o && q.team === t.tm); delete i.by; if (!m) loot.push(i); else if (o === owner) mine.push(i); else if (this.here(o)) back.set(o, [...back.get(o) || [], i]); else mine.push(i); }
    for (const [o, l] of back) this.to(o, {k: 'back', l, from: 'The RV'});
    const store = grid(view.w, this.store(rv).h); for (const i of mine) if (!add(store, i)) loot.push(i); const d = {k: 'rvout', i: m.i, t: t.tm, to: t.ai ? -1 : owner, l, rv: {hull: Math.round(rv.hull), fuel: rv.fuel, store, parts: wear(rv.parts), fit: rv.fit}, n: loot.length}; this.net.all(d); this.on_rvout(d); if (!t.ai && l.length) this.divide(t.tm, l, loot);
  }
  // is he still in the lobby, alive or not
  here(id) { return id === this.me || this.mates.has(id) && !this.mates.get(id).gone; }
  on_back(m) { this.R.ui.G.giveBack(m); }
  // whose thing is this, if it belongs to somebody else of your crew
  whose(i) { if (!i.by || i.by === this.me + 1) return null; const l = this.mp.men.filter(q => q.team === this.R.team - 1), k = l.findIndex(q => q.id === i.by - 1); return k < 0 ? null : {id: l[k].id, n: l[k].name, k}; }
  // on the way out: what belongs to others of your crew goes back to them. What you had packed in their things comes out first
  handBack(per) {
    if (this.cutOff) return; const R = this.R, out = new Map(); R.loose = []; R.gave = [];
    each(per, (i, g, s) => { const w = this.whose(i); if (!w || !this.here(w.id)) return; if (i.g) R.loose.push(...i.g.items.splice(0)); g ? remove(g, i) : per.slots[s] = null; delete i.by; if (!out.has(w.id)) out.set(w.id, {n: w.n, l: []}); out.get(w.id).l.push(i); });
    for (const i of [...R.loose]) if (i.id !== 'cash' && addAny(bags(per), i)) R.loose.splice(R.loose.indexOf(i), 1);
    for (const [id, o] of out) { this.to(id, {k: 'back', l: flat(o.l), from: this.myName}); R.gave.push({n: o.n, l: o.l.map(i => ({id: i.id, n: i.n}))}); }
  }
  on_rvout(m) { const R = this.R, rv = R.rvs.find(r => r.i === m.i); if (!rv || rv.out) return; rv.out = 1; rv.v.g.visible = false; if (m.to === this.me) { const f = {...m.rv, i: m.i, mine: rv.key === R.team && R.mineRV}; this.fates.push(f); if (this.settled) { R.ui.G.rvHome(this.fates.splice(0)); } } const us = m.t === R.team - 1; if (us && !R.over && m.l.includes(this.me)) { this.sharing = m.n > 0; R.finish('out'); } else if (us && !R.over) R.ui.say(R.rvs.some(r => !r.out && r.own === R.team) ? 'Your crew drove one RV out. You still have the other' : 'Your crew drove off without you. You can still walk out', 'bad'); else if (!us) R.ui.say(`The ${TEAMS[m.t].n} crew got away${m.t !== rv.tm ? ` with the ${TEAMS[rv.tm].n} crew's RV` : ''}`, '', 'crew'); }
  // everybody who made it sees the haul, and says what he can do without
  divide(i, l, all) {
    if (!all.length) return; const D = this.cut_ = this.cut_ || {}, S = D[i] = {l, all, no: new Map(l.map(q => [q, new Set()])), ok: new Set(), end: null}; if (l.length === 1) return this.deal(i); for (const id of l) this.to(id, {k: 'split', i, all: all.map(q => q.u), s: 120}); S.till = performance.now() + 121500; S.end = setTimeout(() => this.deal(i), 121500);
  }
  on_split(m) { this.pie = {i: m.i, all: new Set(m.all), no: new Set(), ok: 0, t: performance.now() + m.s * 1000, votes: {}, who: []}; this.R.ui.G.splitting && this.R.ui.G.splitting(this.pie); }
  // the whole hold of your RV as it came home, and later who got what out of it
  on_hold(m) { if (this.pie && !m.l.includes(this.me)) return; this.home = {g: m.g, l: m.l, got: null, to: {}}; this.R.ui.ending(); }
  on_shares(m) { if (this.home) { this.home.got = m.got; this.home.to = m.who; } this.pie = null; this.R.ui.ending(); }
  // what somebody of your crew carried out on him, and how it ended for him
  tellFin(why, per) { const l = []; if (per) each(per, i => { l.push({id: i.id, n: i.n, f: i.by ? 0 : 1}); }); const m = {k: 'fin', id: this.me, why, l: l.slice(0, 90)}; this.fins.set(this.me, m); this.all(m); }
  on_fin(m, id) { if (!this.mates.has(m.id) || !Array.isArray(m.l)) return; this.fins.set(m.id, m); this.R.ui.ending(); }
  pass(u) { const p = this.pie; if (!p || p.ok || !p.all.has(u)) return; p.no.has(u) ? p.no.delete(u) : p.no.add(u); this.up({k: 'pass', i: p.i, no: [...p.no]}); } agree() { const p = this.pie; if (p) { p.ok = 1; this.up({k: 'agree', i: p.i}); } }
  on_pass(m, id) { const S = this.cut_ && this.cut_[m.i]; if (!S || !S.no.has(id)) return; S.no.set(id, new Set(m.no)); const v = {}; for (const it of S.all) { const n = S.l.filter(q => S.no.get(q).has(it.u)).length; if (n) v[it.u] = n; } for (const q of S.l) this.to(q, {k: 'votes', v, ok: [...S.ok], n: S.l.length}); }
  on_votes(m) { if (this.pie) { this.pie.votes = m.v; this.pie.who = m.ok; this.R.ui.ending(); } }
  on_agree(m, id) { const S = this.cut_ && this.cut_[m.i]; if (!S || !S.l.includes(id)) return; S.ok.add(id); this.on_pass({i: m.i, no: [...S.no.get(id)]}, id); this.enough(m.i); }
  // everybody who is still there has said OK
  enough(i) { const S = this.cut_ && this.cut_[i]; if (S && !S.done && S.l.filter(q => this.here(q)).every(q => S.ok.has(q))) this.deal(i); }
  // stacks are cut into even parts. Everything else goes, dearest first, to whoever has the least so far. What nobody wants stays with whose RV it is
  deal(i) {
    const S = this.cut_[i]; if (!S || S.done) return; S.done = 1; clearTimeout(S.end); const get = new Map(S.l.map(q => [q, []])), sum = new Map(S.l.map(q => [q, 0])), to = {}, give = (q, it, u) => { get.get(q).push(it); sum.set(q, sum.get(q) + ITEMS[it.id].v * it.n); (to[u] = to[u] || []).push(q); };
    for (const it of [...S.all].sort((a, b) => ITEMS[b.id].v * b.n - ITEMS[a.id].v * a.n)) { let w = S.l.filter(q => !S.no.get(q).has(it.u)); if (!w.length) w = [this.side(i).owner].filter(q => S.l.includes(q)); if (!w.length) w = S.l; w = w.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (ITEMS[it.id].st > 1) { const e = Math.floor(it.n / w.length); let rest = it.n - e * w.length; for (const q of w.sort((a, b) => sum.get(a) - sum.get(b))) { const n = e + (rest-- > 0 ? 1 : 0); if (n) give(q, {...make(it.id, n)}, it.u); } } else { w.sort((a, b) => sum.get(a) - sum.get(b)); give(w[0], it, it.u); } }
    const got = Object.fromEntries([...get].map(([q, l]) => { const o = []; for (const it of l) { const p = ITEMS[it.id].st > 1 && o.find(x => x.id === it.id); if (p) p.n += it.n; else o.push({id: it.id, n: it.n}); } return [q, o]; })); for (const q of this.mp.men) if (q.team === i && this.here(q.id)) this.to(q.id, {k: 'shares', got, who: to});
    for (const q of S.l) this.to(q, {k: 'share', l: get.get(q)});
  }
  on_share(m) { this.sharing = false; this.pie = null; this.R.ui.G.share((m.l || []).filter(clean)); }
  // ---------- loot: one pair of hands in a container at a time ----------
  open(b, go, lk) { if (this.held && this.held !== b.c) this.close(); this.asks.set(b.c, go); b.lk8 = lk && lk.length ? lk : null; this.up({k: 'open', c: b.c, lk: lk && lk.length ? lk : undefined}); }
  on_open(m, id) { const b = this.boxes.get(m.c), h = this.locks.get(m.c); if (!b) return; if (h !== undefined && h !== id && this.alive(h)) { const n = h === this.me ? this.mp.men.find(q => q.id === h).name : this.mates.get(h).name; this.to(id, {k: 'busy', c: m.c, n}); return; } this.locks.set(m.c, id); this.R.roll(b); if (m.lk) this.R.lucky(b, m.lk); this.mark(b); this.to(id, {k: 'has', c: m.c, d: b.per ? {per: b.per} : {g: b.g}}); }
  alive(id) { return id === this.me ? !this.R.over : this.mates.has(id) && !this.mates.get(id).out && !this.mates.get(id).dead; }
  on_busy(m) { this.asks.delete(m.c); { const b = this.boxes.get(m.c); if (b && b.lk8) { b.owe = b.lk8; b.lk8 = null; } } this.R.ui.say(`${m.n} is already going through that`, 'bad'); }
  on_has(m) { const b = this.boxes.get(m.c), go = this.asks.get(m.c); if (!b || !go) return; this.asks.delete(m.c); if (!this.host) this.fill(b, m.d); this.held = m.c; this.last = JSON.stringify(b.per || b.g); go(b); }
  fill(b, d) { if (d.per) { if (!b.per) b.per = d.per; else Object.assign(b.per, d.per); } else if (b.g) { b.g.w = d.g.w; b.g.h = d.g.h; b.g.items = d.g.items; } else b.g = d.g; }
  // whatever changed in the open container
  push() { const b = this.held && this.boxes.get(this.held); if (b) { const s = JSON.stringify(b.per || b.g); if (s !== this.last) { this.last = s; this.up({k: 'put', c: this.held, d: JSON.parse(b.per ? `{"per":${s}}` : `{"g":${s}}`)}); } } const k = JSON.stringify(kitOf(this.R.P.person)); if (k !== this.kitS) { this.kitS = k; this.all({k: 'kit', id: this.me, kit: JSON.parse(k)}); } }
  close() { if (!this.held) return; this.push(); const c = this.held; this.held = null; this.up({k: 'shut', c}); }
  on_shut(m, id) { if (this.locks.get(m.c) === id) this.locks.delete(m.c); }
  on_put(m, id) { const b = this.boxes.get(m.c); if (!b || this.locks.get(m.c) !== id) return; if (id !== this.me) this.fill(b, m.d); this.mark(b); this.spread(b, id); }
  // others need to know what a stripped body looks like, what lies in a pile, and what your crew has in the RV
  spread(b, id) { if (b.per) { const w = {}; for (const s in b.per.slots) if (b.per.slots[s]) w[s] = b.per.slots[s].id; const m = {k: 'bare', c: b.c, w}; this.net.all(m, id); if (id !== this.me) this.on_bare(m); } else if (b.kind === 'drop' || b.loose) { const m = {k: 'pile', c: b.c, p: [b.x, b.y, b.z], g: b.g}; this.net.all(m, id); if (id !== this.me) this.R.heap(b); } else if (b.kind === 'rv') this.stock(b, id); }
  stock(b, not) { const rv = this.rig(b.ri); for (const m of this.mates.values()) if (rv && m.team === rv.own && m.id !== not && !m.gone && !m.home) this.net.to(m.id, {k: 'stock', c: b.c, g: b.g}); }
  on_stock(m) { if (this.held !== m.c) { const b = this.boxes.get(m.c); if (b) this.fill(b, {g: m.g}); } }
  on_bare(m) { const b = this.boxes.get(m.c); if (!b || !b.o) return; b.left = m.w; this.R.undress(b, m.w); }
  // ammunition the roof guns eat
  use(rv, id, n) { take([this.store(rv)], id, n); if (!this.host) this.net.up({k: 'use', i: rv.i, id, n}); }
  on_use(m) { const t = this.team(m.i); if (t && ITEMS[m.id]) take([t.rv.store], m.id, Math.min(50, m.n)); }
  drop(it, p) { this.up({k: 'drop', p: P3(p), it}); }
  on_drop(m, id) { const R = this.R, it = clean(m.it); if (!it) return; let b = R.drops.find(d => Math.hypot(d.x - m.p[0], d.z - m.p[2]) < 2 && !this.locks.has(d.c)); if (!b) b = this.pileAt('d' + ++this.pile, m.p); if (packed(it) && !isBag(it)) { const r = it.g.items; it.g.items = []; for (const o of r) while (!add(b.g, o)) b.g.h++; } while (!add(b.g, it)) b.g.h++; R.heap(b); this.mark(b); this.net.all({k: 'pile', c: b.c, p: [b.x, b.y, b.z], g: b.g}); }
  pileAt(c, p) { const R = this.R, b = this.reg(R.pileBox(p[0], p[1], p[2]), c); return b; }
  on_pile(m) { let b = this.boxes.get(m.c); if (!b) b = this.pileAt(m.c, m.p); if (this.held !== m.c) this.fill(b, {g: m.g}); this.R.heap(b); }
  // ---------- other players ----------
  move(m, dt) {
    const R = this.R, n = m.n, T = m.T; if (m.dead) { m.dead += dt; if (Math.hypot(m.x - (R.view || R.p).x, m.z - (R.view || R.p).z) < 160 || m.dead < 6) { m.man.vis = true; m.man.pose(dt, m.x, m.y, m.z, m.yaw, {speed: 0, fine: 1, hit: m.fall || [0, 0, 0], pitch: 0, id: null, dead: cl(m.dead / .6, .01, 1), back: true, grime: .15}); const dl = m.man.a.doll; if (dl && m.box) { m.box.x = dl.mid.x; m.box.y = dl.mid.y + .05; m.box.z = dl.mid.z; } } else m.man.hide(); return; } if (m.out || !n) { m.man.hide(); return; }
    m.age += dt; const up9 = !m.rv && m.f & 32768 ? R.rvs.find(q => q.i === n[19] && !q.out) : null; let ride = null; if (up9) { const o = m.on9 && m.on9.rv === up9 ? m.on9 : m.on9 = {rv: up9, a: n[20], h: n[21], b: n[22], x: m.x, z: m.z, yaw: up9.yaw, fresh: 1}, k = Math.min(1, dt * 14); o.a += (n[20] - o.a) * k; o.h += (n[21] - o.h) * k; o.b += (n[22] - o.b) * k; const s9 = up9.spot(o.a, o.h, o.b), d9 = wrap(up9.yaw - o.yaw); if (!o.fresh) { const was = up9.spot(o.la, o.lh, o.lb); ride = {x: o.x, z: o.z, X: was[0], Z: was[2], c: Math.cos(d9), n: Math.sin(d9), d: d9}; m.yaw += d9; } o.fresh = 0; o.la = o.a; o.lh = o.h; o.lb = o.b; o.x = s9[0]; o.z = s9[2]; o.yaw = up9.yaw; m.x = s9[0]; m.y = s9[1]; m.z = s9[2]; } else if (m.rv) { m.on9 = null; m.x = m.rv.x; m.y = m.rv.y; m.z = m.rv.z; } else { m.on9 = null; const e = Math.min(m.age, .22), tx = n[2] + n[5] * e, tz = n[4] + n[6] * e, k = Math.min(1, dt * 14); if (Math.hypot(tx - m.x, tz - m.z) > 5) { m.x = tx; m.z = tz; m.y = n[3]; } else { m.x += (tx - m.x) * k; m.z += (tz - m.z) * k; m.y += (n[3] - m.y) * k; } }
    m.yaw += wrap(n[7] + (up9 ? wrap(up9.yaw - n[23]) : 0) - m.yaw) * Math.min(1, dt * 16); m.pit += (n[8] - m.pit) * Math.min(1, dt * 16); m.tl = (m.tl || 0) + ((m.rv ? 0 : n[31] || 0) - (m.tl || 0)) * Math.min(1, dt * 16); { const q = m.tl ? off(m.yaw, m.tl, .9) : null; T.x = q ? m.x + q[0] : m.x; T.y = m.y; T.z = q ? m.z + q[1] : m.z; } T.rv = m.rv; T.crouch = !!(m.f & 1); T.prone = !!(m.f & 2); T.roll = n[11]; T.light = !!(m.f & 32); T.moving = m.rv ? 0 : Math.hypot(n[5], n[6]); T.dead = m.dead || m.out || m.hp < 0;
    // he gets in or out: show it
    { const was = m.in9, now = m.rv || null; if (was !== undefined && was !== now && Math.hypot(m.x - (R.view || R.p).x, m.z - (R.view || R.p).z) < 90) { if (m.b9) Door.swing(m.b9.rv, m.b9.i, 0); m.b9 = null; if (now && m.fp9) { const k = now.door(m.fp9.x, m.fp9.z, 3.2); if (k >= 0) m.b9 = Door.begin(now, k, m.fp9, 0); } else if (was && !now && !was.out) { const k = was.door(m.x, m.z, 3.2); if (k >= 0) m.b9 = Door.begin(was, k, m, 1); } } m.in9 = now; if (!m.rv) m.fp9 = {x: m.x, y: m.y, z: m.z};
      if (m.b9 && (m.dead || m.out || !Door.go(m.b9, m.man, dt, R.W, {speed: 0, fine: 1, hit: [0, 0, 0], pitch: 0, id: null, gun: false, sel: 'melee', back: true, grime: .15}, m, m.yaw, q => A.at(q, m.b9.rv.x, m.b9.rv.z, 1, m.b9.rv.y + 1.2)))) m.b9 = null; if (m.b9) return; }
    const v = R.view || R.p, d = Math.hypot(m.x - v.x, m.z - v.z); m.d = d; const wd = m.f & 256, dn = m.f & 512, s = wd ? 'sidearm' : SEL[n[10]] || 'melee', it = dn ? null : wd ? 'welder' : m.kit[s], id = Array.isArray(it) ? it[0] : it, g = wd || id && ITEMS[id].gun; { const o9 = m.rv && m.f & 4096 && g ? 1 : 0; if (!(m.le > 0) && o9) m.ls9 = m.f & 8192 ? 1 : -1; m.lw = m.rv ? cl((m.lw || 0) + (o9 || m.le > 0 ? dt / .12 : -dt / .3), 0, 1) : 0; m.le = m.rv ? cl((m.le || 0) + (o9 ? dt / .26 : -dt / .24), 0, 1) : 0; if (m.lw > 0 && d < 210) pane(m.rv, Math.max(1, this.seatOf(m.id, m.rv)), m.ls9, R.time, m.lw); T.lean = m.le > .5 ? m.ls9 : 0; if (m.le > 0 && d < 210) { const st = Math.max(1, this.seatOf(m.id, m.rv)), w = m.lp = hang(m.rv, st, m.ls9, m.yaw, m.pit, ease(m.le), m.lp); m.man.vis = m.le > .18; m.man.pose(dt, 0, 0, 0, w.yaw, {speed: 0, near: false, fine: 0, hit: [0, 0, 0], pitch: w.pit, id, gun: !!g, aiming: true, sel: s, att: Array.isArray(it) ? it[2] : null, reload: n[14], dead: 0, back: true, grime: .15, at: w.at, tip: w.tip}); return; } } if (m.rv || d > (R.power > 1 ? reach(R.power * .7) + 20 : 210)) { m.man.hide(); return; } m.man.vis = true; if (wd && (m.wf = (m.wf || 0) - dt) < 0) { m.wf = .08; const w = m.man.a.muzzle ? m.man.a.muzzle('pistol', tp) : null; if (w) R.sparks({x: w.x + Math.sin(m.yaw) * .1, y: w.y - .05, z: w.z + Math.cos(m.yaw) * .1}); } const roll = n[11] > 0 ? Math.min(.99, n[11] + m.age / .74) : 0, eat = FOOD[n[15] - 1], sp = Math.hypot(n[5], n[6]);
    m.man.pose(dt, m.x, m.y, m.z, m.f & (1024 | 16384) && !roll ? n[27] : roll ? m.yaw + wrap(n[12] - m.yaw) * cl(roll / .12, 0, 1) * (1 - cl((roll - .74) / .26, 0, 1)) : m.yaw, {speed: sp, roll, climb: m.f & 1024 && !(m.f & 65536) && n[29] ? Math.min(.99, Math.max(.001, n[29] + m.age)) : 0, over: m.f & 65536 ? Math.min(.99, Math.max(.001, n[29] + m.age * 1.6)) : 0, lad: m.f & 16384 ? m.lh9 = Math.max(.01, (m.lh9 ?? n[12]) + (n[12] - (m.lh9 ?? n[12])) * Math.min(1, dt * 14)) : (m.lh9 = undefined, 0), ledge: n[12], edge: m.f & 1024 ? n[28] : undefined, hang: n[30], jump: n[30] && n[29] < .2 ? cl(n[29] / .15, 0, 1) : 0, near: !up9, ride, air: m.f & 2048 ? .2 : 0, fine: d < 25, hit: [0, 0, 0], crouch: T.crouch, prone: T.prone, pitch: m.pit, id, gun: !!g, aiming: !!(m.f & 4 || wd), wall: m.wl9 || 0, tilt: Math.abs(m.tl) > .01 ? m.tl : 0, swing: n[13] ? Math.min(.99, n[13] + m.age) : 0, sel: s, act: n[32] && !eat ? {k: ACTS[n[32] - 1], u: n[33], h: n[34], d: n[35] % 10, q: n[35] > 9 ? 1 : 0} : null, eat: eat ? {id: eat, k: KIND[eat], u: Math.min(1, n[16] + m.age * .4)} : null, att: Array.isArray(it) ? it[2] : null, reload: n[14], dead: 0, back: true, grime: .15});
    { const nv = m.f & 131072 ? 1 : 0; if (nv !== (m.man.nv || 0)) { m.man.nv = nv; m.man.wear(kitWear(m.kit)); if (d < 14) A.at('tab', m.x, m.z, .5, m.y + 1.6); } } if (sp > 1 && (!T.crouch || sp > 2.4) && !T.prone && d < 26 && m.sd !== m.man.a.stp) { m.sd = m.man.a.stp; A.at('foot_' + (m.y > this.R.W.h(m.x, m.z) + 2 && this.R.roof(m.x, m.z, m.y) ? 'metal' : this.R.W.under(m.x, m.z, m.y)), m.x, m.z, m.f & 8 ? 1.15 : T.crouch ? .42 : .7, m.y + .1); }
  }
  // people in the way of a bullet: [{m, t, head}]
  ray(o, d, max, team) { const r = []; for (const m of this.mates.values()) { if (m.rv && m.le > .6 && m.lp && !m.dead && !m.out && m.team !== team) { for (const [q, w, hd] of [[m.lp.head, .2, 1], [m.lp.chest, .32, 0]]) { const X = q.x - o.x, Y = q.y - o.y, Z = q.z - o.z, t = X * d.x + Y * d.y + Z * d.z; if (t > 0 && t < max + .3 && Math.hypot(X - d.x * t, Y - d.y * t, Z - d.z * t) < w) { r.push({m, t: Math.max(0, t - .15), head: hd}); break; } } continue; } if (m.dead || m.out || m.rv || !m.n || m.team === team) continue; const lo = m.f & 2, h = lo ? .5 : m.f & 1 ? 1.25 : 1.85, wx = m.x - o.x, wz = m.z - o.z, h2 = d.x * d.x + d.z * d.z, t = Math.max(0, (wx * d.x + wz * d.z) / (h2 || 1e-6)); if (t > max) continue; const y = o.y + d.y * t - m.y, le = m.tl ? off(m.yaw, m.tl, cl((y - (m.f & 1 ? .5 : .9)) / .7, 0, 1)) : [0, 0] /* from the hips up he leans */, l = Math.hypot(o.x + d.x * t - m.x - le[0], o.z + d.z * t - m.z - le[1]); if (l > (lo ? .55 : .34) || y < -.1 || y > h) continue; r.push({m, t: Math.max(0, t - .15), head: y > h - .3 && l < .22 ? 1 : 0}); } return r; }
  hurtMate(m, n, zone, dx, dz, soft) { this.to(m.id, {k: 'wound', n: R1(n), z: zone, q: soft, b: [R1(dx * 3.4), .3, R1(dz * 3.4)], who: this.me}); }
  // ---------- the end of it ----------
  dead(per, p, fall) { const c = 'p' + this.me + '_' + Date.now().toString(36); /* he may die here more than once */ this.all({k: 'dead', id: this.me, c, per, p: P3(p), y: R1(this.R.yaw), f: fall.map(R1), by: this.by ?? -1}); this.body9 = this.bodyBox({id: this.me, name: this.mp.men.find(q => q.id === this.me).name, kit: kitOf(per), man: this.R.man}, per, p, c); this.body9.own = 1; if (this.host) this.freeSeat(this.me); else this.up({k: 'over'}); }
  bodyBox(m, per, p, c) { for (const g of GRIDS) { const c = cell(per, g); if (c) for (const i of c.items) delete i.hid; } const b = this.reg({kind: 'corpse', n: m.name, x: p.x, y: p.y + .3, z: p.z, body: 1, per: this.host ? per : null, per0: per, o: {seed: 50 + m.id, role: '', grime: .15, look: null, man: m.man, mate: 1}}, c || 'p' + m.id); this.R.undress(b, Object.fromEntries(Object.entries(m.kit).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]))); this.R.W.boxes.push(b); return b; }
  on_dead(m, id) { const q = this.mates.get(m.id); if (!q || q.dead) return; q.dead = .001; q.x = m.p[0]; q.y = m.p[1]; q.z = m.p[2]; q.yaw = m.y; q.fall = m.f; q.kit = {...q.kit}; q.box = this.bodyBox(q, m.per, {x: q.x, y: q.y, z: q.z}, typeof m.c === 'string' ? m.c : ''); q.T.dead = 1; if (this.host) { this.freeSeat(q.id); this.freeLocks(q.id); } if (q.team === this.R.team) this.R.ui.say(`${q.name} is dead`, 'bad', 'mate'); else if (m.by === this.me) { this.R.ui.say(`You killed ${q.name}`); this.R.kills++; } }
  on_over() {}
  on_halt() { if (!this.R.over) { this.R.ui.say('The host ended the raid', 'bad'); this.R.finish('cut'); } }
  out(why) { this.all({k: 'gone', id: this.me, why}); if (this.host) { this.freeSeat(this.me); this.freeLocks(this.me); } }
  on_gone(m) { const q = this.mates.get(m.id); if (q && m.why === 'left') q.gone = 1; if (!q || q.out) return; q.out = 1; q.T.dead = 1; q.man.hide(); if (this.host) { this.freeSeat(q.id); this.freeLocks(q.id); } if (q.team === this.R.team && m.why === 'out') this.R.ui.say(`${q.name} made it out`, '', 'mate'); }
  freeLocks(id) { for (const [c, h] of this.locks) if (h === id) this.locks.delete(c); }
  freeSeat(id) { for (const i in this.seats) { const rv = this.R.rvs.find(r => r.i === +i), s = this.seats[i], k = s.indexOf(id); if (k < 0 && !(rv && rv.auth === id)) continue; if (k >= 0) s[k] = null; if (rv && rv.auth === id) rv.auth = this.anyOf(rv.own - 1, id); this.tellSeats(+i); } }
  // somebody to look after a parked RV
  anyOf(i, not) { const l = this.mp.men.filter(m => m.team === i && m.id !== not && (m.id === this.me ? !this.R.over : this.mates.has(m.id) && !this.mates.get(m.id).out && !this.mates.get(m.id).dead)); return l.length ? l[0].id : this.me; }
  // a player's connection dropped
  left(id) { const q = this.mates.get(id); if (!q) return; q.gone = 1; if (this.host) for (const i in this.cut_ || {}) this.enough(+i); if (!q.out) { this.on_gone({id, why: 'left'}); this.net.all({k: 'gone', id, why: 'left'}); } this.ready.add(id); }
  cut(why) { const R = this.R; this.cutOff = 1; for (const m of this.mates.values()) if (!m.dead) { m.out = 1; m.man.hide(); } this.net = {to() {}, all() {}, up() {}, bin() {}, binAll() {}}; if (!R.over) { R.ui.say(why, 'bad'); R.finish('cut'); } else R.ui.cut && R.ui.cut(); }
  // ---------- in and out ----------
  // somebody has gone home. He only needs to hear what changes for good
  on_home(m, id) { const q = this.mates.get(m.id ?? id); if (q) { q.home = 1; if (!q.out && !q.dead) this.on_gone({id: q.id, why: 'home'}); } this.R.pins.left(m.id ?? id); }
  // a crew drives in: your own, somebody else's, or one of the computer's. m: {t: their RV, men, from: the road}
  on_arrive(m) {
    const R = this.R, t = m.t; for (const w of m.men) { const q = this.mp.men.find(x => x.id === w.id); q ? Object.assign(q, w, {away: 0}) : this.mp.men.push(w); this.fins.delete(w.id); if (w.id !== this.me) this.join(w); } /* what they drove before is not theirs any more, unless they get back into it */ if (!t.ai) for (const r of R.rvs) if (r.own === t.tm + 1 && !(this.seats[r.i] || []).some(i => i != null)) r.old9 = 1; for (const r of [...R.rvs]) if (r.key === t.tm + 1) { r.key = 0; r.left9 = R.time; if (r.out) this.on_scrap({i: r.i}); }
    t.rv.store.sh = 1; this.mp.teams.push(t); this.seats[t.i] = [0, 1, 2, 3].map(i => t.ids[i] ?? null); const rv = R.bringRV(t, m.from); rv.auth = t.ai ? this.net.hub : t.ids[0]; R.rvs.push(rv); this.mp.teams = this.mp.teams.filter(q => this.rig(q.i) || q === this.side(q.tm)); this.hold9(t); this.mark(this.boxes.get('r' + t.i)); if (t.ai) { if (this.host) R.crews.add(rv, t); return; }
    if (t.ids.includes(this.me)) { this.settled = 0; this.fates = []; this.home = this.pie = null; this.sharing = false; this.kitS = ''; this.held = null; this.asks.clear(); R.comeIn(t); R.ui.G.arrived(); } else R.ui.say(`The ${TEAMS[t.tm].n} crew is back in the county`, '', 'crew');
  }
  // an RV nobody will miss
  on_scrap(m) { const R = this.R, r = this.rig(m.i); if (!r || R.driving && R.rv === r) return; R.rvs = R.rvs.filter(q => q !== r); R.W.rigs = R.rvs; R.scene.remove(r.v.g); r.v.g.traverse(o => o.geometry && o.geometry.dispose()); this.boxes.delete('r' + m.i); this.hot9.delete('r' + m.i); delete this.seats[m.i]; if (!this.mp.teams.some(t => t.i === m.i && t === this.side(t.tm))) this.mp.teams = this.mp.teams.filter(t => t.i !== m.i); if (R.rv === r && R.rvs.length) R.rv = R.rvs[0]; }
  // the host tidies up: an RV whose crew is dead or gone stays for five minutes. Whoever hot-wires it in that time keeps it
  upkeep(dt) {
    if ((this.ut = (this.ut ?? 5) - dt) > 0) return; this.ut = 5; const R = this.R, P = R.players, L = [...P, ...(R.crews ? R.crews.men : [])], alive = t => this.mp.men.some(m => m.team === t - 1 && this.alive(m.id) && !(this.mates.get(m.id) || {}).home) || !!R.crews && R.crews.l.some(c => c.t.tm === t - 1 && c.st !== 'over');
    for (const r of [...R.rvs]) { if (r.out) continue; if (r.bot || (this.seats[r.i] || []).some(i => i != null) || !r.old9 && alive(r.own)) { r.left9 = R.time; continue; } if (R.time - (r.left9 ?? (r.left9 = R.time)) < 300 || L.some(p => Math.hypot(p.x - r.x, p.z - r.z) < 26)) continue; const m = {k: 'scrap', i: r.i}; this.net.all(m); this.on_scrap(m); }
  }
  // the computer gives a color back when people want it
  evict(tm) { const R = this.R, C = R.crews; if (!C) return; for (const c of C.l) if (c.t.tm === tm && c.st !== 'over') { for (const o of [...c.men]) if (!o.dead) { R.H.l = R.H.l.filter(q => q !== o); R.H.drop(o); } c.men = []; c.kit = []; c.st = 'over'; c.rv.bot = 0; if (!c.rv.gone) { const m = {k: 'scrap', i: c.rv.i}; this.net.all(m); this.on_scrap(m); } } }
  // everything somebody needs who has never been in this county. He builds it from its number like everybody did, then hears what has changed since
  latecomer(p) {
    const R = this.R, W = R.W, H = R.H, out = id => id === this.me ? !!R.over : !!(this.mates.get(id) || {}).out || !!(this.mates.get(id) || {}).dead, L = {br: [], up: [], tr: [], wr: W.wrecks.map((w, i) => [i, R1(w.x), R1(w.z), R1(w.yaw)]), pu: (W.pumps || []).map(q => R1(q.fuel)), ho: [], me: R.mech.l.map(u => [u.n, u.dead ? 1 : 0, u.husk ? 1 : 0, u.off ? Object.values(u.off).join('') : '', R1(u.x), R1(u.y), R1(u.z), R1(u.yaw)]), un: [], pi: [], de: [], pa: R.rvs.map(r => [r.i, Object.values(r.parts).map(q => Math.round(q.hp))])};
    W.breaks.forEach((b, i) => { if (b.o.off) L.br.push(i); else if (b.raised) L.up.push(i); }); W.trees.forEach((t, i) => { if (t.dead) L.tr.push(i); }); W.keep.forEach((q, i) => { if (q.wail || q.blown || q.cut) L.ho.push([i, q.wail ? 1 : 0, q.cut ? 1 : 0]); }); for (const [c, b] of this.boxes) { if (c[0] === 'd' && b.g && b.g.items.length) L.pi.push({c, p: [b.x, b.y, b.z], g: b.g}); else if (c[0] === 'b' && !b.lock && b.lock0) L.un.push(c); } for (const o of H.l) if (o.dead && o.last9 && o.box && !o.box.gone) L.de.push({s: this.who(o), d: o.last9, b: o.box.left || 0});
    return flat({seed: this.mp.seed, c: R.clock, w: R.skySet, solo: 0, hub: this.me, late: L, teams: this.mp.teams.filter(t => this.rig(t.i)).map(t => { const r = this.rig(t.i); return {...t, rv: {...t.rv, hull: r.hull, fuel: r.fuel}, late: {s: this.seats[t.i], own: r.own, key: r.key, lame: r.lame || 0, o9: r.old9 || 0, crew: r.crew || 0, auth: r.auth, out: r.out || 0}}; }), men: [...this.mp.men.filter(m => m.id !== p.id).map(m => ({...m, away: out(m.id) ? 1 : 0})), {id: p.id, name: p.name, team: p.team, kit: {}, away: 1}]});
  }
  catchUp(L) {
    const R = this.R, W = R.W; for (const t of this.mp.teams) { const r = this.rig(t.i); if (r && t.late) { const q = t.late; Object.assign(r, {own: q.own, key: q.key, lame: q.lame, old9: q.o9, crew: q.crew, auth: q.auth}); if (q.out) { r.out = 1; r.v.g.visible = false; } delete t.late; } } for (const i of L.br) this.on_break({b: i}); for (const i of L.tr) this.on_break({t: i}); for (const i of L.up) this.on_raise({b: i}); for (const [i, x, z, y] of L.wr) { const w = W.wrecks[i]; if (w) { w.x = x; w.z = z; w.yaw = y; w.vx = w.vz = w.vr = .0001; } } L.pu.forEach((f, i) => { if (W.pumps[i]) W.pumps[i].fuel = f; });
    for (const [i, w, c] of L.ho) { const q = W.keep[i]; q.blown = 1; q.cut = c; if (w) { q.wail = 1; q.wt = R.time; } } for (const c of L.un) { const b = this.boxes.get(c); if (b) b.lock = 0; } for (const [n, d, h, o, x, y, z, a] of L.me) { const u = R.mech.l[n]; if (!u) continue; Object.assign(u, {x, y, z, yaw: a}); if (u.off && o) Object.keys(u.off).forEach((k, i) => { u.off[k] = +o[i] || 0; }); if (d) { u.dead = 99; R.mech.wreck(u); } else if (h) { u.husk = 1; R.mech.wreck(u); } } for (const [i, l] of L.pa) { const r = this.rig(i); if (r) r.setParts(l); }
    for (const p of L.pi) this.on_pile(p); this.on_sp({l: L.de.map(e => e.s)}); for (const e of L.de) { this.on_die(e.d); const o = this.byId.get(e.d.i); if (o) o.dead = 30; if (e.b) this.on_bare({c: 'o' + e.d.i, w: e.b}); }
  }
  // everybody who could be in the way of a crew that comes in now, and how much that counts. The road with the most room is theirs
  fair(tm) {
    const R = this.R, W = R.W, L = []; if (!R.over && !R.away && R.team !== tm + 1) { const p = R.driving ? R.rv : R.p; L.push([p.x, p.z, 1]); } for (const m of this.left_) if (m.team !== tm + 1 && m.n) L.push([m.x, m.z, 1]); if (R.crews) for (const c of R.crews.l) { if (c.st === 'over' || c.st === 'stray') continue; L.push([c.rv.x, c.rv.z, 1.15]); for (const o of c.up) L.push([o.x, o.z, 1.15]); } for (const q of W.keep) if (q.wail) L.push([q.x, q.z, 1.1]); for (const h of R.noisy || []) if (R.time - h[2] < 120) L.push([h[0], h[1], 1.05]);
    let b = Math.floor(Math.random() * W.starts.length), bv = -1; W.starts.forEach((s, i) => { if (R.rvs.some(r => !r.out && Math.hypot(r.x - s.x, r.z - s.z) < 70)) return; const v = L.length ? Math.min(...L.map(([x, z, k]) => Math.hypot(x - s.x, z - s.z) * k)) * (.96 + Math.random() * .08) : Math.random(); if (v > bv) { bv = v; b = i; } }); return b;
  }
  // ---------- another host ----------
  // something in there is not as it was any more
  mark(b) { if (b && b.c) this.hot9.add(b.c); }
  // every two seconds the heir gets what he would need
  backup(dt) { const h = this.mp.party.L && this.mp.party.L.heir; if (this.waiting || h === null || h === undefined || (this.bt = (this.bt ?? 1) - dt) > 0) return; this.bt = 2; this.net.to(h, {k: 'snap', R: this.save()}); }
  // everything only the host knows: what is in the boxes, who lives where and what he is up to, the other crews and their plans
  save() {
    const R = this.R, H = R.H, W = R.W, S = this.sent9 || (this.sent9 = new Map()), all = !S.size, b = []; for (const r of R.rvs) this.hot9.add('r' + r.i); for (const c of this.hot9) { const q = this.boxes.get(c); if (!q || !(q.per || q.g)) continue; const d = q.per ? {per: q.per} : {g: q.g}, s = JSON.stringify(d); if (S.get(c) === s) continue; S.set(c, s); b.push([c, d]); } if (all && !b.length) b.push(['-', {}]);
    const who = T => !T || T.dead ? 0 : T.me ? [1, this.me] : T.mate ? [1, T.mate.id] : T.i ? [2, T.i] : 0, C = R.crews ? R.crews.l : [], K = W.keep, n1 = v => Math.round((v || 0) * 10) / 10, men = [], bag = [];
    for (const o of H.l) { if (o.dead) { if (o.sq && o.bag && o.bag.length && o.box && !o.box.per) bag.push([o.i, o.bag]); continue; } const k = o.place ? K.indexOf(o.place) : -1; men.push({i: o.i, h: n1(o.hp), m: o.max, p: P3(o), y: R1(o.yaw), s: o.st, q: o.squad, e: [n1(o.hx), n1(o.hz), n1(o.tx), n1(o.tz)], t: n1(o.think), g: o.mag, a: [R1(o.arm_b), R1(o.arm_h)], v: R1(o.sp), r: o.army || undefined, l: o.lv || undefined, d: o.down > 0 ? n1(o.down) : undefined, n: o.dn || undefined, f: who(o.tg) || undefined, k: k < 0 ? undefined : k, c: k < 0 || !o.camp || !o.place.crew ? undefined : o.place.crew.indexOf(o.camp), z: o.hide ? 1 : undefined, w: o.sq ? o.sq.rv.i : undefined, x: o.sq ? [o.slot || 0, o.keep ? 1 : 0] : undefined, b: o.sq ? o.bag : undefined, u: o.kits, j: o.nd}); }
    const keep = []; K.forEach((q, i) => { if (q.crew || q.up > 0 || q.due || q.blown || q.thin) keep.push([i, {wv: q.wave ? n1(q.wave.t - R.time) : undefined, qu: q.quiet === undefined ? undefined : n1(R.time - q.quiet), lo: q.lost || 0, on: q.on ? 1 : 0, up: n1(q.up), due: q.due ? 1 : 0, fuse: n1(q.fuse), blown: q.blown ? 1 : 0, cut: q.cut ? 1 : 0, tries: q.tries || 0, at: q.at ? q.at.map(n1) : 0, thin: q.thin || 0, wail: q.wail ? 1 : 0, c: q.crew ? q.crew.map(c => [c.role, R1(c.x), R1(c.z), R1(c.y), c.squad, c.post ? q.posts.indexOf(c.post) : -1, c.hide ? 1 : 0, R1(c.face), c.dead ? 1 : 0, c.extra ? 1 : 0, c.h ? [R1(c.h[0]), R1(c.h[1]), R1(c.h[2]), c.h[3] ? 1 : 0, R1(c.h[4])] : 0]) : 0}]); });
    const L = {}; for (const [c, id] of this.locks) L[c] = id; const cut = {}; for (const i in this.cut_ || {}) { const q = this.cut_[i]; if (!q.done) cut[i] = {l: q.l, all: q.all, no: [...q.no].map(([a, s]) => [a, [...s]]), ok: [...q.ok], s: Math.max(3, Math.round((q.till - performance.now()) / 1000))}; }
    return {all: all ? 1 : 0, b, men, bag, keep, L, cut, c: R1(R.clock), ids: H.ids, sq: H.squad, pile: this.pile, crews: C.map(c => c.save()), mech: R.mech.save()};
  }
  // whoever holds something open says so again, and goes on
  moved() { if (this.held) this.up({k: 'held', c: this.held}); this.miss.clear(); this.mt = 2; for (const [i, o] of this.byId || []) o.ago = Math.min(o.ago || 0, 1); }
  on_held(m, id) { if (!this.locks.has(m.c)) this.locks.set(m.c, id); }
  // this game no longer runs it. Everybody on foot becomes a picture of what the new host says
  yield_() {
    const R = this.R, H = R.H, W = R.W; this.byId = new Map(); for (const o of H.l) { this.byId.set(o.i, o); o.nx = o.x; o.ny = o.y; o.nz = o.z; o.nyaw = o.yaw; o.ago = 0; o.sq = o.tg = o.task = o.camp = o.place = o.bn = null; o.hide = 0; } for (const r of R.rvs) { r.bot = 0; r.crew = 0; r.loose = 0; } R.crews = null; H.sink = null; for (const q of this.mates.values()) q.nav = q.T.nav = undefined; W.navs = [W.nav]; for (const q of W.keep) { q.nav = q.hnav = q.man = null; q.nf = null; }
    for (const i in this.cut_ || {}) clearTimeout(this.cut_[i].end); this.cut_ = null; this.locks.clear(); this.born = []; this.lost = []; this.sent9 = null; this.roles(); this.mt = 3;
  }
  // this game runs it from here on. S: what the last host left behind, was: who that was, sudden: he is gone
  crown(S, was, sudden) {
    const R = this.R, H = R.H, W = R.W, K = W.keep, old = this.mates.get(was), byId = this.byId || new Map(), fix = l => (l || []).filter(clean); this.waiting = false; this.sent9 = null; this.bt = 1; this.roles(); for (const q of this.mates.values()) if (!q.grave) this.scout(q); this.miss.clear();
    for (const b of this.boxes.values()) if (b.per0 && !b.per) b.per = b.per0; for (const o of H.l) { o.stale = false; o.ago = 0; o.think = Math.random() * 3; o.hx = o.x; o.hz = o.z; o.tx = o.x; o.tz = o.z; o.tg = null; o.bn = null; o.mx = o.mz = o.vx = o.vz = 0; }
    if (S) {
      this.pile = Math.max(this.pile, S.pile || 0); H.ids = Math.max(S.ids || 0, ...H.l.map(o => o.i)) + (sudden ? 40 : 0); H.squad = (S.sq || 0) + 20;
      for (const [c, d] of S.b) { const b = this.boxes.get(c); if (!b || !(d.g || d.per)) continue; if (this.held === c) continue; if (d.g) tidy(d.g); this.fill(b, d); this.hot9.add(c); if (b.kind === 'rv') this.stock(b); } for (const c in S.L) if (S.L[c] !== was || sudden !== 1) this.locks.set(c, S.L[c]); if (this.held) this.locks.set(this.held, this.me);
      for (const [i, s] of S.keep) { const q = K[i]; if (!q) continue; const c = s.c, wv = s.wv, qu = s.qu; delete s.c; delete s.wv; delete s.qu; q.wave = wv === undefined ? null : {t: R.time + Math.max(1, wv)}; q.quiet = qu === undefined ? undefined : R.time - qu; q.lost = s.lo; delete s.lo; Object.assign(q, s, {due: s.due ? R.time + 1.5 : 0, at: s.at || null, wt: R.time, nf: null, nav: null, hnav: null, man: null}); q.crew = c ? c.map(a => ({role: a[0], x: a[1], z: a[2], y: a[3], squad: a[4], post: a[5] >= 0 ? q.posts[a[5]] : undefined, hide: a[6], face: a[7], dead: a[8], extra: a[9], h: a[10] || undefined})) : null; }
      R.crews = new Crews(R, this.mp, S.crews); const seen = new Set();
      for (const s of S.men) {
        const o = byId.get(s.i); seen.add(s.i); if (!o || o.dead) continue; const far = Math.hypot(o.nx - s.p[0], o.nz - s.p[2]); if (!sudden || !(o.nx !== undefined && far < 30)) { if (Math.hypot(o.x - s.p[0], o.z - s.p[2]) > 1.5) { o.x = s.p[0]; o.y = s.p[1]; o.z = s.p[2]; } o.yaw = s.y; }
        Object.assign(o, {hp: s.h, max: s.m, st: s.s, squad: s.q, hx: s.e[0], hz: s.e[1], tx: s.e[2], tz: s.e[3], think: s.t, mag: s.g, arm_b: s.a[0], arm_h: s.a[1], sp: s.v, army: s.r || 0, lv: s.l || 0, down: s.d || 0, dn: s.n || 0, help: 0, hide: s.z || 0, kits: s.u, nd: s.j, lost: 0, los: 0, react: .3, cd: .3 + Math.random() * .5, rel: 0, swing: 0, burn: 0, stun: 0});
        if (s.k !== undefined) { o.place = K[s.k]; if (s.c >= 0 && o.place.crew) { o.camp = o.place.crew[s.c]; if (o.camp && o.camp.post) { o.post = o.camp.post; } } } if (s.w !== undefined) { const c = R.crews.l.find(c => c.rv.i === s.w); if (c) { o.sq = c; o.slot = s.x[0]; o.keep = s.x[1]; o.bag = fix(s.b); c.men.push(o); c.squad = o.squad; } }
        if (s.f) { o.tg = s.f[0] === 1 ? s.f[1] === this.me ? R.T : (this.mates.get(s.f[1]) || {}).T : byId.get(s.f[1]); if (!o.tg || o.tg.dead) o.tg = null; } if (!o.tg && o.st === 'fight') o.st = 'seek';
      }
      if (!sudden) for (const o of [...H.l]) if (!o.dead && !seen.has(o.i)) { H.l = H.l.filter(q => q !== o); H.drop(o); } for (const [i, l] of S.bag || []) { const o = byId.get(i); if (o) { o.bag = fix(l); o.sq = o.sq || {}; } }
      for (const i in S.cut || {}) { const q = S.cut[i], D = this.cut_ = this.cut_ || {}, s = q.s * 1000; D[i] = {l: q.l, all: q.all, no: new Map(q.no.map(([a, l]) => [a, new Set(l)])), ok: new Set(q.ok), till: performance.now() + s, end: setTimeout(() => this.deal(+i), s)}; }
      R.crews.ready();
    } else R.crews = new Crews(R, this.mp, []); R.mech.crown(S && S.mech);
    if (sudden === 1) this.left(was); else if (!sudden) this.freeSeat(was); for (const r of R.rvs) if (r.auth === was && !r.out && (this.seats[r.i] || [])[0] !== was) r.auth = r.bot ? this.me : this.anyOf(r.own - 1, was); for (const r of R.rvs) if (!r.out) this.tellSeats(r.i);
  }
  // who is still in there
  get left_() { return [...this.mates.values()].filter(m => !m.out && !m.dead); }
}
