// A county that never stops must not run dry, and must not fill up with rubbish. What was taken, broken or used up is put right once nobody has been near for five minutes. The host looks after it and tells the others
import {BOXES, ITEMS} from './data.js';
import {make} from './inv.js';
const FAR = 200, WAIT = 300, LITTER = 1200, hyp = Math.hypot;
export class Restock {
  constructor(R) { this.R = R; this.t = 0; this.n = 0; this.pumps = (R.W.pumps || []).map(q => q.fuel); for (const o of R.lying) o.g0 = o.g.items.map(i => ({...i})); }
  // everybody who should not see it happen
  folk() { const R = this.R, L = [...R.players]; if (R.crews) { L.push(...R.crews.men); for (const c of R.crews.l) if (c.st !== 'over' && !c.rv.out) L.push(c.rv); } return L; }
  // once a second a tenth of everything is looked at
  step(dt) {
    if ((this.t -= dt) > 0) return; this.t = 1; const R = this.R, W = R.W, N = R.N, k = this.n = (this.n + 1) % 10, T = this.folk(), near = (x, z, r = FAR) => T.some(p => hyp(p.x - x, p.z - z) < r), L = [], M = [], P = [], F = [], rig = (x, z) => R.rvs.some(r => !r.out && hyp(r.x - x, r.z - z) < 12);
    // q: something that is not as it was. at: when somebody was last near
    const due = (q, w = WAIT) => { if (q.q9 === undefined || near(q.x, q.z)) { q.q9 = R.time; return false; } return R.time - q.q9 > w; };
    for (let i = k; i < W.boxes.length; i += 10) { const b = W.boxes[i]; if (b.gone || N && N.locks.has(b.c)) continue; if (b.kind === 'drop' && !b.g0) { if (due(b, b.g.items.length ? LITTER : 60)) F.push(b); continue; } if (b.body || b.kind === 'rv' || b.kind === 'corpse') continue; if (b.g0 ? b.g.items.length >= b.g0.length : !b.g && !(b.lock0 && !b.lock)) continue; if (due(b)) L.push(b); }
    for (let i = k; i < W.breaks.length; i += 10) { const b = W.breaks[i]; if (b.o && (b.o.off || b.raised >= 1) && due(b, WAIT * 1.5) && !rig(b.x, b.z)) M.push(i); } if (!k) (W.pumps || []).forEach((q, i) => { if (q.fuel < this.pumps[i] - .5 && due(q)) P.push(i); });
    if (L.length || M.length || P.length || F.length) { const m = {k: 'anew', l: L.filter(b => !b.g0).map(b => b.c), m: M, p: P, x: F.map(b => b.c)}; if (N) N.net.all(m); this.put(L, M, P, F); for (const b of L) if (b.g0 && N) { N.mark(b); N.net.all({k: 'pile', c: b.c, p: [b.x, b.y, b.z], g: b.g}); } }
    if (!k && W.boxes.some(b => b.gone)) { for (const b of W.boxes) if (b.gone && N && N.boxes.get(b.c) === b) N.boxes.delete(b.c); W.boxes = W.boxes.filter(b => !b.gone); } if (!k && N) this.graves(N, near);
  }
  put(L, M, P, F) {
    const R = this.R, W = R.W; for (const b of L) { b.q9 = undefined; b.seen = 0; b.picked = 0; b.lk9 = 0; if (b.g0) { b.g.items = b.g0.filter(i => ITEMS[i.id]).map(i => ({...i, u: make(i.id, 1).u})); R.heap(b); } else { b.g = null; if (b.lock0) b.lock = BOXES[b.kind].lock; if (R.N) R.N.hot9.delete(b.c); } }
    for (const i of M) { const b = W.breaks[i]; if (b) { b.q9 = undefined; W.mend(b); } } for (const i of P) { const q = W.pumps[i]; if (q) { q.q9 = undefined; q.fuel = this.pumps[i]; } } for (const b of F) { b.gone = 1; if (b.pile) R.scene.remove(b.pile); R.drops = R.drops.filter(d => d !== b); }
  }
  // the dead of earlier trips are gone after a quarter of an hour
  graves(N, near) { for (const b of this.R.W.boxes) if (b.kind === 'corpse' && !b.gone) { b.t9 = b.t9 || this.R.time; if (this.R.time - b.t9 > 900 && !near(b.x, b.z, 120)) { const m = {p: [Math.round(b.x), Math.round(b.z)]}; N.net.all({k: 'bury', ...m}); N.on_bury(m); } } }
}
