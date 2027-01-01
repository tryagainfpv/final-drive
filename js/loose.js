// Small things that lie about: a can on a counter, a battery on a workbench, tape on the floor of a garage. Where they can lie was worked out once for the whole county, what lies there is different in every raid, and the same for everybody in it.
import {rng} from './geo.js';
import {ITEMS, TABLES, BOXES, weigh} from './data.js';
import {make, add, grid, remove, addAny} from './inv.js';
import {STREWN, NEXT} from './strewn.js';
import * as A from './audio.js';
import {feel} from './sfx.js';
const AT = {gas: ['snacks', 'fuel', 'tools'], quarry: ['tools', 'parts'], sawmill: ['tools', 'parts'], trailers: ['kitchen', 'bedroom', 'tools'], pier: ['snacks', 'hunting'], motel: ['bedroom', 'bath', 'snacks'], junk: ['parts', 'tools'], chapel: ['kitchen', 'bedroom'], power: ['tools', 'gadgets'], train: ['crate', 'freight'], farm: ['barn', 'kitchen'], lookout: ['hunting', 'snacks'], cabin: ['kitchen', 'hunting'], camp: ['scav', 'snacks', 'ammo'], crash: ['army', 'pharmacy'], convoy: ['army', 'ammo'], trunk: ['trunk', 'snacks']};
const OK = new Set(['mat', 'food', 'med', 'val', 'ammo', 'tool', 'thrown', 'mod', 'sch']), small = id => { const d = ITEMS[id]; return d && OK.has(d.c) && d.w * d.h <= 4 && d.w <= 2; }, memo = {};
const table = k => memo[k] = memo[k] || (AT[NEXT[k]] || (BOXES[NEXT[k]] || {t: ['junk']}).t).map(t => TABLES[t].filter(e => small(e[0]))).filter(t => t.length);
export function strew(W, seed) {
  const R = rng(seed ^ 0x3c9d), out = []; for (const [x, y, z, k, up] of STREWN) { const go = R() < (up ? .36 : .15), a = R(), b = R(), c = R(), T = table(k); if (!go || !T.length) continue; const t = T[Math.floor(a * T.length)], h = W.heat(x, z); let s = 0; for (const e of t) s += e[1] * weigh(ITEMS[e[0]].r, h); let q = b * s, e = t[0]; for (const o of t) if ((q -= o[1] * weigh(ITEMS[o[0]].r, h)) <= 0) { e = o; break; }
    const d = ITEMS[e[0]], n = Math.max(1, Math.min(d.st || 1, Math.round(e[2] + c * (e[3] - e[2]) * .6))), g = grid(3, 3); add(g, make(e[0], n)); const o = {kind: 'loose', loose: 1, n: d.n, x, y: y + .3, z, g, seen: 1e9, turn: c * 6.28, h: 1}; W.boxes.push(o); out.push(o); } return out;
}
// only what is near has a body
export function bodies(R, THREE, c) { for (const o of R.lying) { const d = Math.hypot(o.x - c.x, o.z - c.z), on = d < 62 && o.g.items.length; if (on && !o.pile) { o.pile = new THREE.Group(); o.pk = null; o.pile.position.set(o.x, o.y - .3, o.z); o.pile.rotation.y = o.turn; R.scene.add(o.pile); R.heap(o); } else if (o.pile && (d > 74 || !o.g.items.length)) { R.scene.remove(o.pile); o.pile = null; } } }
// straight into a pocket
export function grab(R, b) {
  const N = R.N, go = () => { const it = b.g.items[0]; if (it) { remove(b.g, it); if (addAny(R.carry, it)) { A.play(feel(it.id, ITEMS[it.id].c), 1); } else { add(b.g, it); R.ui.say('No room for it', 'bad'); } R.heap(b); R.ui.dirty(); } if (N) N.close(); }; if (N) N.open(b, go); else go();
}
