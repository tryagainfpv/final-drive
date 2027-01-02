// Marks people set: on the map, one each, where they stay, and with the middle mouse button at whatever the crosshair is on, one for each of you, for a minute. Your whole crew sees both
import {THREE} from './gfx.js';
import {ITEMS} from './data.js';
import {TEAMS} from './party.js';
import * as A from './audio.js';
const INK = ['#ffd23c', '#6ec6ff', '#8fe388', '#ff9ed2'], FOE = '#ff5a48', REACH = 420, v = new THREE.Vector3(), d3 = new THREE.Vector3();
const SVG = {
  spot: '<path d="M12 2l8 10-8 10-8-10z"/><circle cx="12" cy="12" r="2.6" class="h"/>',
  foe: '<path d="M12 1.5l10.5 10.5L12 22.5 1.5 12z"/><path d="M10.6 6h2.8l-.5 7.4h-1.8zM10.6 15.2h2.8v2.7h-2.8z" class="h"/>',
  loot: '<path d="M3 8.5L12 4l9 4.5v8L12 21l-9-4.5z"/><path d="M4.6 9.4L12 13l7.4-3.6M12 13v6.4" class="l"/>',
  body: '<path d="M12 2l8 10-8 10-8-10z"/><path d="M8.7 8.7l6.6 6.6M15.3 8.7l-6.6 6.6" class="l"/>',
  rv: '<path d="M3 7.5c0-1.2.8-2 2-2h10.5l5.5 6V17H3z"/><path d="M6 8.6h4v3H6zM12 8.6h3l2.4 3H12z" class="h"/>'
};
export class Pins {
  constructor(R) { this.R = R; this.l = []; this.n = 0; this.hot = []; this.pool = []; }
  get me() { return this.R.N ? this.R.N.me : 0; }
  // who is who: the same color for the same man on everybody's screen
  ink(id) { const N = this.R.N; if (!N || this.R.solo) return INK[0]; const l = [N.me, ...N.crew.map(m => m.id)].sort((a, b) => a - b); return INK[Math.max(0, l.indexOf(id)) % INK.length]; }
  name(id) { const N = this.R.N; if (!N || this.R.solo || id === N.me) return ''; const m = N.mates.get(id); return m ? m.name : ''; }
  get pins() { return this.l.filter(p => p.k === 'pin'); } get pings() { return this.l.filter(p => p.k !== 'pin'); }
  send(o) { if (this.R.N && !this.R.solo) this.R.tell({k: 'pin', ...o}); }
  // ---------- on the map ----------
  set(x, z) { for (const p of this.pins) if (p.by === this.me) { this.l = this.l.filter(q => q !== p); this.send({id: p.id, off: 1}); } /* only ever one of yours */ const o = {id: `${this.me}.${++this.n}`, x: Math.round(x), z: Math.round(z), q: 'pin'}; this.add(this.me, o); this.send(o); A.play('ping', .5); return o; }
  drop(id) { this.l = this.l.filter(p => p.id !== id); this.send({id, off: 1}); A.play('ui', .5); }
  // ---------- at the crosshair ----------
  ping() {
    const R = this.R, now = R.time; if (R.over) return; this.hot = this.hot.filter(t => now - t < 4); if (this.hot.length > 3) return; this.hot.push(now); const t = this.target(); if (!t) { R.ui.say('Nothing there to ping'); return; }
    const o = {id: `${this.me}.${++this.n}`, x: +t.x.toFixed(2), y: +t.y.toFixed(2), z: +t.z.toFixed(2), q: t.q, n: t.n || ''}; this.add(this.me, o); this.send(o);
  }
  // what the crosshair is on: somebody, an RV, something to open, or just a place
  target() {
    const R = this.R, c = R.gfx.cam, o = c.position, d = c.getWorldDirection(d3), W = R.W, at = t => ({x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t}); let e = W.ray(o, d, REACH, true, false, 1), hit = null;
    for (const r of R.rvs) { if (r.out || r === R.rv && R.driving) continue; const t = r.ray(o, d, e); if (t < e && t > .3) { e = t; hit = {q: 'rv', n: r.own === R.team ? r.old9 ? 'Our old RV' : 'Our RV' : R.N ? `${TEAMS[r.tm].n} crew's RV` : 'RV'}; } }
    for (const h of R.H.ray(o, d, e)) if (!h.o.hide && h.o.team !== R.team) { const q = h.o; return {x: q.x, y: q.y + (q.crouch ? 1.5 : 2.1), z: q.z, q: 'foe', n: q.team ? 'Raider' : q.role === 'heavy' ? 'The big guy' : 'Scav'}; }
    if (R.N) for (const h of R.N.ray(o, d, e, R.team)) if (h.t < e) return {x: h.m.x, y: h.m.y + 2, z: h.m.z, q: 'foe', n: 'Player'};
    const p = at(e); let b = null, m = 1; for (const q of W.boxes) { if (q.gone || q.kind === 'rv' || Math.abs(q.x - p.x) > 3 || Math.abs(q.z - p.z) > 3) { if (q.gone || q.kind === 'rv' || (q.x - o.x) * d.x + (q.z - o.z) * d.z < 0 || (q.x - o.x) ** 2 + (q.z - o.z) ** 2 > (e + 2) ** 2) continue; } const X = q.x - o.x, Y = q.y + (q.body || q.loose || q.pile ? .15 : .1) - o.y, Z = q.z - o.z, u = Math.min(e + .7, X * d.x + Y * d.y + Z * d.z); if (u < .5) continue; const f = Math.hypot(X - d.x * u, Y - d.y * u, Z - d.z * u) / (q.loose ? .42 : q.body ? .85 : .75); if (f < m) { m = f; b = q; } }
    if (b) { const i = b.loose && b.g && b.g.items[0], n = b.body ? b.o && b.o.mate ? b.n : 'Body' : i ? ITEMS[i.id].n : b.pile || b.kind === 'drop' ? 'Dropped gear' : b.n || 'Container'; return {x: b.x, y: b.y + (b.body ? .5 : b.loose ? .35 : .75), z: b.z, q: b.body ? 'body' : 'loot', n}; }
    if (hit) return {...p, ...hit, y: p.y + .6}; if (e >= REACH - .5) return null; return {...p, y: p.y + .25, q: 'spot'};
  }
  // ---------- everybody's ----------
  add(by, o) {
    const R = this.R; if (o.off) { this.l = this.l.filter(p => p.id !== o.id); return; } if (![o.x, o.z].every(isFinite)) return; const ping = o.q !== 'pin', p = {id: String(o.id), by, k: ping ? 'ping' : 'pin', q: SVG[o.q] ? o.q : 'spot', x: +o.x, y: ping ? +o.y : 0, z: +o.z, n: String(o.n || '').slice(0, 40), c: o.q === 'foe' ? FOE : this.ink(by), who: this.name(by), t0: R.time, T: ping ? 60 : 1e9};
    if (ping) this.l = this.l.filter(q => q.k !== 'ping' || q.by !== by); /* his last one makes way */ this.l.push(p); if (ping) A.play(o.q === 'foe' ? 'pingfoe' : 'ping', .8); return p;
  }
  left(id) { this.l = this.l.filter(p => p.by !== id); }
  // the pings, drawn over the world
  draw(el, on) {
    const R = this.R, t = R.time; if (this.l.some(p => t - p.t0 > p.T)) this.l = this.l.filter(p => t - p.t0 <= p.T); const L = on ? this.pings : [], E = this.pool, c = R.gfx.cam, w = innerWidth, h = innerHeight; while (E.length < L.length) { const e = document.createElement('div'); el.append(e); E.push({e}); }
    E.forEach((s, i) => { const p = L[i]; if (!p) { if (s.on) { s.on = 0; s.e.style.display = 'none'; } return; } const P = R.driving ? R.rv : R.p, d = Math.hypot(p.x - P.x, p.y - (P.y || 0), p.z - P.z), k = p.id + Math.round(d); if (s.k !== k) { s.k = k; s.e.style.setProperty('--k', p.c); s.e.innerHTML = `<svg viewBox="0 0 24 24">${SVG[p.q]}</svg><span>${p.n ? `<b></b> ` : ''}${Math.round(d)} m${p.who ? '<i></i>' : ''}</span>`; if (p.n) s.e.querySelector('b').textContent = p.n; if (p.who) s.e.querySelector('i').textContent = p.who; }
      v.set(p.x, p.y, p.z).project(c); const vis = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02; if (!!s.on !== vis) { s.on = vis ? 1 : 0; s.e.style.display = vis ? '' : 'none'; } if (!vis) return; const a = t - p.t0, pop = a < .25 ? 1.7 - a * 2.8 : 1; s.e.style.opacity = Math.min(1, (p.T - a) / 2).toFixed(2); s.e.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) scale(${pop.toFixed(2)})`; });
  }
  clear() { for (const s of this.pool) s.e.remove(); this.pool = []; }
}
