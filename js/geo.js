// Sizes, chance and plane geometry shared by everything that builds the county.
export const SIZE = 3072, HALF = SIZE / 2, CELL = 2, GN = SIZE / CELL + 1, TEX = 4096, TS = TEX / SIZE;
export const PI = Math.PI, H = PI / 2;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
// every browser must build the same county from the same seed, so places are kept on a fine raster
export const rd = v => Math.round(v * 16) / 16, pick = (R, a) => a[Math.floor(R() * a.length)], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const shuffle = (R, l) => l.map(v => [R(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);

// ---------- lines through points ----------
// a smooth line through a few points, as steps of about st metres
export function curve(pts, st = 5, closed = false) {
  const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[i] || (i < 0 ? [pts[0][0] * 2 - pts[1][0], pts[0][1] * 2 - pts[1][1]] : [pts[n - 1][0] * 2 - pts[n - 2][0], pts[n - 1][1] * 2 - pts[n - 2][1]]), D = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), T = (p, q) => Math.max(1e-3, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1]))), t1 = T(a, b), t2 = t1 + T(b, c), t3 = t2 + T(c, d), m = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2)); // centripetal: no loops and no overshoot
    for (let j = 0; j < m; j++) { const t = t1 + (t2 - t1) * j / m, L = (p, q, u, v) => [p[0] + (q[0] - p[0]) * (t - u) / (v - u), p[1] + (q[1] - p[1]) * (t - u) / (v - u)], A = L(a, b, 0, t1), B = L(b, c, t1, t2), C = L(c, d, t2, t3); D.push(L(L(A, B, 0, t2), L(B, C, t1, t3), t1, t2)); } }
  D.push(closed ? [...D[0]] : [...pts[n - 1]]); return even(D, st);
}
// the same line with its points an even distance apart
export function even(D, st = 5) { const L = [0]; for (let i = 1; i < D.length; i++) L.push(L[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1])); const T = L[L.length - 1], n = Math.max(2, Math.round(T / st)), o = []; let k = 0; for (let i = 0; i <= n; i++) { const s = T * i / n; while (k < L.length - 2 && L[k + 1] < s) k++; const u = (s - L[k]) / (L[k + 1] - L[k] || 1); o.push([D[k][0] + (D[k + 1][0] - D[k][0]) * u, D[k][1] + (D[k + 1][1] - D[k][1]) * u]); } return o; }
// take the kinks out of a line until nothing bends tighter than radius r. The ends stay where they are and keep their direction for hold points
export function relax(P, r, hold = 3, closed = false, N = 400) {
  const n = P.length; for (let k = 0; k < N; k++) { let bad = 0; const Q = P.map(p => [...p]); for (let i = closed ? 0 : hold; i < (closed ? n - 1 : n - hold); i++) { const a = P[closed ? (i - 1 + n - 1) % (n - 1) : i - 1], b = P[i], c = P[closed ? (i + 1) % (n - 1) : i + 1], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], s = (Math.hypot(ux, uz) + Math.hypot(vx, vz)) / 2, t = Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)); if (t / s > 1 / r) { bad = 1; Q[i][0] = b[0] + ((a[0] + c[0]) / 2 - b[0]) * .7; Q[i][1] = b[1] + ((a[1] + c[1]) / 2 - b[1]) * .7; } } if (closed) Q[n - 1] = [...Q[0]]; for (let i = 0; i < n; i++) P[i] = Q[i]; if (!bad) break; } return P;
}
// distance from a point to a line of points: [distance, index, how far along that piece]
export function near(P, x, z) { let b = 1e9, k = 0, v = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], c = P[i + 1], X = c[0] - a[0], Z = c[1] - a[1], u = cl(((x - a[0]) * X + (z - a[1]) * Z) / (X * X + Z * Z || 1)), d = Math.hypot(x - a[0] - X * u, z - a[1] - Z * u); if (d < b) { b = d; k = i; v = u; } } return [b, k, v]; }
export const dirAt = (P, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

// ---------- turned rectangles: {x, z, a, b, c, s}. a along its own x, b along its own z ----------
export const rect = (x, z, a, b, yaw) => { const q = yaw / H, r = Math.round(q), t = Math.abs(q - r) < 1e-6; return {x, z, a, b, yaw, c: t ? [1, 0, -1, 0][r & 3] : Math.cos(yaw), s: t ? [0, 1, 0, -1][r & 3] : Math.sin(yaw), sq: t}; };
export const inv = (o, x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; };
export const fwd = (o, x, z) => [o.x + x * o.c + z * o.s, o.z - x * o.s + z * o.c];
// how far outside of it, 0 when inside
export const gap = (o, x, z) => { const p = inv(o, x, z); return Math.hypot(Math.max(0, Math.abs(p[0]) - o.a), Math.max(0, Math.abs(p[1]) - o.b)); };
export function hits(p, q, m = 0) { const dx = q.x - p.x, dz = q.z - p.z; if (Math.hypot(dx, dz) > Math.hypot(p.a, p.b) + Math.hypot(q.a, q.b) + m) return false; for (const [X, Z] of [[p.c, -p.s], [p.s, p.c], [q.c, -q.s], [q.s, q.c]]) { const r = o => o.a * Math.abs(o.c * X - o.s * Z) + o.b * Math.abs(o.s * X + o.c * Z); if (Math.abs(dx * X + dz * Z) > r(p) + r(q) + m) return false; } return true; }
export const corners = (o, m = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => fwd(o, i * (o.a + m), j * (o.b + m)));
