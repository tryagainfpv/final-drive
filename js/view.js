// Where the camera stands when you are on foot. It slides out to the shoulder and then back, as far as there is room for it, and never looks at you through a wall
import {slab} from './world.js';
const FAT = .24;
// room round a point: metres to the nearest solid thing in the list
function room(W, L, x, y, z) { let m = 9; for (const s of L) { const h = s.y0 > y ? s.y0 - y : y > s.y1 ? y - s.y1 : 0; if (h >= m) continue; const q = W.off2(s, x, z), d = h ? Math.hypot(q, h) : q; if (d < m) m = d; } return m; }
// walk from o along d: how far can it go before something is nearer than the camera is fat? Where it starts in a tight spot, tight is good enough
function slide(W, L, o, d, max) {
  const need = Math.min(FAT, room(W, L, o.x, o.y, o.z) - .005); let t = 0, a = 0; if (need <= 0) return 0;
  while (t < max) { t = Math.min(max, t + Math.max(.03, a - need)); a = room(W, L, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); if (a < need) { let u = Math.max(0, t - .3), v = t; for (let i = 0; i < 6; i++) { const m = (u + v) / 2; room(W, L, o.x + d.x * m, o.y + d.y * m, o.z + d.z * m) < need ? v = m : u = m; } return u; } } return max;
}
const V = {x: 0, y: 0, z: 0}, near = [];
// o: his head. r: to the right. b: straight back. Returns the shoulder point and how far back from it there is a clear view
export function shoulder(W, o, r, b, side, dist, up) {
  near.length = 0; for (const s of W.near(o.x, o.z, side + dist + .5)) if (!s.see && s.y1 > o.y - 2.6 && s.y0 < o.y + 2.6) near.push(s); const C = W.veil && W.veil.size ? W.veils(o.x, o.z, side + dist + .5) : null; if (C) for (const s of C) if (s.y1 > o.y - 2.6 && s.y0 < o.y + 2.6) near.push(s);
  const L = near, max = side; side = Math.max(0, slide(W, L, o, r, side)); const lost = 1 - side / max; // no room beside him: go over his head instead
  V.x = o.x + r.x * side; V.z = o.z + r.z * side; V.y = o.y; V.y += slide(W, L, V, UP, up + lost * .24); const c = {x: V.x, y: V.y, z: V.z, side, d: 0}; let d = slide(W, L, c, b, dist);
  // a wall, a door post or a shelf between the camera and him is no good either: come closer until he and most of the picture are clear. Thin posts and trees do not count
  if (d > .6) { const B = L.filter(s => !(s.r < .4) && !(s.r === undefined && (s.o ? Math.max(s.o.a, s.o.b) < .3 : s.x1 - s.x0 < .6 && s.z1 - s.z0 < .6))), P = [[-side, -.05, .96, 2], [-side - .16, -.5, .96, 1], [-side + .16, -.5, .96, 1], [-1.15, 0, .62, 1], [-.55, -.1, .62, 1], [.5, 0, .62, 1], [1.05, 0, .62, 1], [0, .42, .62, 1]].map(([u, v, k, n]) => [c.x + r.x * u, c.y + v, c.z + r.z * u, k, n]);
    if (B.length) for (let i = 0; i < 9 && d > .6; i++) { V.x = c.x + b.x * d; V.y = c.y + b.y * d; V.z = c.z + b.z * d; let bad = 0; for (const p of P) { const x = p[0] - V.x, y = p[1] - V.y, z = p[2] - V.z, l = Math.hypot(x, y, z) || 1; D.x = x / l; D.y = y / l; D.z = z / l; for (const s of B) { const t = slab(V, D, s); if (t >= 0 && t < l * p[3]) { bad += p[4]; break; } } } if (bad < 2) break; d = Math.max(.6, d - .28); } }
  c.d = d; return c;
}
const UP = {x: 0, y: 1, z: 0}, D = {x: 0, y: 0, z: 0};
// how high the camera may be at x, z before it is in the ceiling over his head. Uses what shoulder() found round him
export function lid(W, x, z, y) { let m = 1e9; for (const s of near) if (s.y0 > y + .1 && s.y0 - .2 < m && W.off2(s, x, z) < .2) m = s.y0 - .2; return Math.max(m, y); }
