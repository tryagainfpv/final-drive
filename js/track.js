// What you are looking for. You track any number of trader jobs and one upgrade. Whatever those still need carries a mark out there: a yellow "!" for a job, a green wrench for the upgrade.
import {THREE} from './gfx.js';
import {ITEMS, MODS} from './data.js';
import {bags, count} from './inv.js';
import {STASH, FIT, STATION, costOf, PARTS, LOCAL, RARE, fitAt, fitLvl, lvl, TK, TRADERS, open, stores, goal} from './econ.js';
export const jobKey = o => `${o.t}:${o.chain ? 'c' + o.j.n : 'p' + o.s.i}`;
// jobs that want things, boxes of some kind opened, or you in a certain place
export const seeks = o => !!(o.j.give || o.j.open || o.j.at || o.j.visit);
export const SIGN = {
  q: '<svg class="mq" viewBox="0 0 20 28"><path d="M6.2 2h7.6l-1.5 15H7.7z"/><circle cx="10" cy="22.6" r="3.3"/></svg>',
  u: '<svg class="mu9" viewBox="0 0 28 28"><path d="M25.3 7.2l-4.5 4.5-4.1-.9-.9-4.1 4.5-4.5a7.6 7.6 0 0 0-9.6 9.9L2.9 19.9a3.7 3.7 0 0 0 5.2 5.2l7.8-7.8a7.6 7.6 0 0 0 9.4-10.1z"/></svg>'
};
const T = P => P.track || (P.track = {j: [], u: null});
// what an upgrade takes, or null once it is built: 'stash', 'fit:guns', 'sta:bench', 'mod:plow'
export function upgradeOf(P, k) {
  const [a, b, n] = String(k || '').split(':'); if (a === 'stash') { const N = STASH[+b - 1]; return N && P.up.stash === +b - 1 ? {n: N.n, need: N.need} : null; } if (a === 'fit') { const l = +(n || 1), f = fitAt(b, l); return f && fitLvl(P, b) === l - 1 ? {n: f.n, need: f.need} : null; }
  if (a === 'sta') { const l = lvl(P, b); if (!STATION[b] || l !== +n - 1) return null; const part = STATION[b].part[l]; return {n: l ? `${STATION[b].n} level ${n}` : STATION[b].n, need: {...(part ? {[part]: 1} : {}), ...costOf(b, l).need}}; } if (a === 'mod') return MODS[b] && !P.mods.includes(b) && !Object.values(P.rv.fit).includes(b) ? {n: MODS[b].n, need: MODS[b].need} : null; return null;
}
export const isOn = (P, kind, key) => kind === 'u' ? T(P).u === key : T(P).j.includes(key);
export function toggle(P, kind, key) { const t = T(P); if (kind === 'u') { t.u = t.u === key ? null : key; return !!t.u; } const i = t.j.indexOf(key); if (i >= 0) t.j.splice(i, 1); else t.j.push(key); return i < 0; }
// {item: {q: how many a job still wants, u: how many the upgrade does}}, kinds: boxes a job wants opened, rows: the same for reading. more: other places your things are in
export function wanted(P, more = []) {
  const t = T(P), src = [...new Set([...stores(P), ...bags(P.person), P.person.safe, ...more])].filter(Boolean), left = {}, m = {}, kinds = new Set(), at = {}, go = {}, rows = []; if (!t.j.length && !t.u) return {m, kinds, at, go, rows, any: 0};
  const hold = id => left[id] ??= count(src, id) + Object.values(P.person.slots).filter(i => i && i.id === id).length, eat = (need, k) => Object.entries(need).map(([id, n]) => { const h = Math.min(n, hold(id)); left[id] -= h; if (h < n) (m[id] = m[id] || {q: 0, u: 0})[k] += n - h; return [id, h, n]; });
  const J = TK.flatMap(c => open(P, c)); t.j = t.j.filter(k => J.some(o => jobKey(o) === k && seeks(o)));
  for (const k of t.j) { const o = J.find(o => jobKey(o) === k); if (o.j.give) rows.push({k: 'q', key: k, n: o.j.n, who: TRADERS[o.t].s, l: eat(o.j.give, 'q')}); else { const a = Math.floor(o.s.p || 0), G = goal(o.j); if (a < G) { for (const q of o.j.kinds || []) { at[q] = kinds.has(q) && !at[q] ? null : o.j.at ? [...(at[q] || []), o.j.at] : null; kinds.add(q); } for (const w of o.j.visit ? o.j.visit.filter(v => !(o.s.v || []).includes(v)) : o.j.at ? [o.j.at] : []) { const g = go[w] = go[w] || {l: []}; g.q = 1; if (!g.l.includes(o.j.n)) g.l.push(o.j.n); } } rows.push({k: 'q', key: k, n: o.j.n, who: TRADERS[o.t].s, l: [], a, G}); } }
  const u = upgradeOf(P, t.u); if (u) { const p = (P.put || {})[t.u] || {}, rest = {}; for (const id in u.need) rest[id] = Math.max(0, u.need[id] - (p[id] || 0)); rows.push({k: 'u', key: t.u, n: u.n, l: eat(rest, 'u').map(([id, h]) => [id, h + Math.min(p[id] || 0, u.need[id]), u.need[id]])}); } else t.u = null; for (const id in m) { const w = LOCAL[id] || PARTS[id] || RARE[id]; if (w) { const g = go[w[0]] = go[w[0]] || {l: []}; g.l.push(ITEMS[id].n); if (m[id].q) g.q = 1; if (m[id].u) g.u = 1; } } return {m, kinds, at, go, rows, any: Object.keys(m).length + kinds.size + Object.keys(go).length};
}
export const marks = w => w ? (w.q ? SIGN.q : '') + (w.u ? SIGN.u : '') : '';

// ---------- the marks over things in the world ----------
const FAR = 34, v = new THREE.Vector3();
export class Finder {
  constructor(el) { this.el = el; this.l = []; this.t = 0; this.pool = []; }
  clear() { if (this.l.length || this.pool.some(e => e.on)) { this.l = []; for (const e of this.pool) { e.on = 0; e.style.display = 'none'; } } }
  // four times a second: what is near, in sight and wanted
  look(R, W9) {
    const p = R.p, W = R.W, L = [], c = R.gfx.cam.position, M = W9.m; for (const b of W.boxes) {
      if (b.gone) continue; const dx = b.x - p.x, dz = b.z - p.z, d2 = dx * dx + dz * dz; if (d2 > FAR * FAR || Math.abs(b.y - p.y) > 9) continue; let q = 0, u = 0, y = b.y + .42, x = b.x, z = b.z;
      if (!b.body && !b.opened && !b.pile && W9.kinds.has(b.kind) && (!W9.at[b.kind] || W9.at[b.kind].includes(R.placeAt(b.x, b.z)))) q = 1;
      const seen = b.pile || b.opened; if (seen) { const gs = b.per ? [b.per.pock, ...['pants', 'top', 'vest', 'bag'].map(s => b.per.slots[s] && b.per.slots[s].g)] : [b.g]; for (const g of gs) if (g) for (const i of g.items) { const w = !i.hid && M[i.id]; if (w) { q = q || w.q; u = u || w.u; } } if (b.per) for (const s in b.per.slots) { const i = b.per.slots[s], w = i && M[i.id]; if (w) { q = q || w.q; u = u || w.u; } } if (b.pile) y = b.y + (b.loose ? .1 : .2); }
      if (!q && !u) continue; if (b.body) y = b.y + .5; const d = Math.sqrt(d2); if (d > 2.4 && !W.sees(c.x, c.y, c.z, x - dx / d * .5, y + .12, z - dz / d * .5)) continue; L.push({b, x, y, z, k: (q ? 'q' : '') + (u ? 'u' : ''), d});
    }
    L.sort((a, b) => a.d - b.d); this.l = L.slice(0, 16); const E = this.pool; while (E.length < this.l.length) { const e = document.createElement('div'); e.style.display = 'none'; e.on = 0; this.el.append(e); E.push(e); } this.l.forEach((o, i) => { const e = E[i]; if (e.k !== o.k) { e.k = o.k; e.innerHTML = (o.k.includes('q') ? SIGN.q : '') + (o.k.includes('u') ? SIGN.u : ''); } }); for (let i = this.l.length; i < E.length; i++) if (E[i].on) { E[i].on = 0; E[i].style.display = 'none'; }
  }
  step(R, W9, dt) {
    if (!W9 || !W9.any || R.driving || R.over || R.power > 1) return this.clear(); if ((this.t -= dt) < 0) { this.t = .22; this.look(R, W9); }
    const c = R.gfx.cam, w = innerWidth, h = innerHeight; this.l.forEach((o, i) => { const e = this.pool[i], d = Math.hypot(o.x - R.p.x, o.z - R.p.z); v.set(o.x, o.y + .05 * Math.sin(R.time * 3 + o.x), o.z).project(c); const on = v.z < 1 && Math.abs(v.x) < 1.04 && Math.abs(v.y) < 1.04; if (on) { const s = Math.max(.52, Math.min(1.1, 1.18 - d / 42)), a = Math.min(1, (FAR - d) / 6); e.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) scale(${s.toFixed(2)})`; e.style.opacity = a.toFixed(2); } if (!!e.on !== on) { e.on = on ? 1 : 0; e.style.display = on ? '' : 'none'; } });
  }
}
