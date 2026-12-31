// Sculpting with signed distance functions. Describe a volume as a function, get a clean skinned mesh back.
import {MeshoptSimplifier as MS} from 'meshoptimizer';
await MS.ready;
export const hyp = Math.hypot, abs = Math.abs, max = Math.max, min = Math.min, sin = Math.sin, cos = Math.cos;
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const U = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };          // smooth join
export const Us = (k, ...d) => d.reduce((a, b) => U(a, b, k)), S = (a, b, k) => -U(-a, b, k), X = (a, b, k) => -U(-a, -b, k); // cut, keep the overlap
export const cap = (x, y, z, a, b, r, q = r) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = cl((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz)); return hyp(px - vx * h, py - vy * h, pz - vz * h) - (r + (q - r) * h); };
export const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = hyp(a, b, d), g = hyp(a / r[0], b / r[1], d / r[2]); return g < 1e-9 ? -min(...r) : k * (k - 1) / g; };
export const box = (x, y, z, c, h, r = .01) => { const a = abs(x - c[0]) - h[0] + r, b = abs(y - c[1]) - h[1] + r, d = abs(z - c[2]) - h[2] + r; return hyp(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r; };
export const path = (x, y, z, pts, r, q = r) => { let d = 9; for (let i = 0; i < pts.length - 1; i++) d = min(d, cap(x, y, z, pts[i], pts[i + 1], r + (q - r) * i / (pts.length - 1), r + (q - r) * (i + 1) / (pts.length - 1))); return d; };
const h3 = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const L = (a, b, t) => a + (b - a) * t; return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) - .5; };
// sharp creases like folded cloth
export const fold = (x, y, z, fx, fy, fz, a) => { const n = noise(x * fx, y * fy, z * fz), m = noise(x * fx * 2.1 + 7, y * fy * 2.1, z * fz * 2.1); return (abs(n) * 2 - .5 + m * .5) * a; };

// f: distance function, lo/hi: bounds, h: cell size
function net(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz).fill(9), B = 6, at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h); if (abs(d) > B * h * 1.35 + .02) { if (d < 0) for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) V[at(a, b, c)] = -9; continue; }
    for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) V[at(a, b, c)] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v = []; for (let q = 0; q < 8; q++) { const d = V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(d); if (d < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, c = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
    let x = lo[0] + (i + sx / c) * h, y = lo[1] + (j + sy / c) * h, z = lo[2] + (k + sz / c) * h, gx, gy, gz; const e = h * .35;
    for (let r = 0; r < 3; r++) { const d = f(x, y, z); gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = hyp(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (r < 2) { const s = cl(d, -h * .6, h * .6); x -= gx * s; y -= gy * s; z -= gz * s; } }
    id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(gx, gy, gz);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? T.push(a, b, c, a, c, d) : T.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[at(i, j, k)] < 0; if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s); if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  return {P: new Float32Array(P), N: new Float32Array(N), T: new Uint32Array(T)};
}
const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
// part: {f, b: [[lo],[hi]], c: colour, k: surface code, h: cell, e: allowed error, w: skin function or bone index}
export function part(p, lod, W) {
  const h = p.h * (lod ? 1.8 : 1), m = p.m && !lod ? p.m : net(p.f, p.b[0].map(v => v - h * 2.2), p.b[1].map(v => v + h * 2.2), h); if (!m.T.length) { console.log('empty part', p.n); return null; }
  let [ix] = MS.simplifyWithAttributes(m.T, m.P, 3, m.N, 3, [.35, .35, .35].map(v => v * (lod ? .5 : 1)), null, 0, (p.e || .0024) * (lod ? 4.5 : 1), ['ErrorAbsolute']);
  if (p.cull) { let q = 0; for (let i = 0; i < ix.length; i += 3) { const v = [0, 1, 2].map(j => (m.P[ix[i] * 3 + j] + m.P[ix[i + 1] * 3 + j] + m.P[ix[i + 2] * 3 + j]) / 3); if (p.cull(...v)) continue; ix[q++] = ix[i]; ix[q++] = ix[i + 1]; ix[q++] = ix[i + 2]; } ix = ix.slice(0, q); }
  const map = new Map(), o = {p: [], n: [], c: [], k: [], j: [], w: [], i: []}, col = hex(p.c);
  for (const v of ix) { let q = map.get(v); if (q === undefined) { q = map.size; map.set(v, q); const x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2]; o.p.push(x, y, z); o.n.push(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]); o.c.push(...col); o.k.push((p.k || 0) + (p.v || 0) * 200); let s = typeof p.w === 'number' ? [[p.w, 0, 0, 0], [255, 0, 0, 0]] : W ? W(x, y, z, p.w) : [[0, 0, 0, 0], [255, 0, 0, 0]]; if (p.blend) { const k = p.blend(x, y, z), j = s[0].slice(0, 3), w = s[1].slice(0, 3).map(v => Math.round(v * (1 - k))); s = [[...j, 0], [...w, 255 - w.reduce((a, b) => a + b)]]; } o.j.push(...s[0]); o.w.push(...s[1]); } o.i.push(q); }
  return o;
}
// join parts and pack them small: positions 16 bit in a box, normals 8 bit
export function pack(parts) {
  const o = {p: [], n: [], j: [], w: [], i: []}, tab = []; for (const q of parts) { if (!q || !q.p.length) continue; const b = o.p.length / 3; tab.push([q.p.length / 3, '#' + q.c.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''), q.k[0]]); for (const k of 'pnjw') for (const v of q[k]) o[k].push(v); for (const v of q.i) o.i.push(v + b); }
  const lo = [9, 9, 9], hi = [-9, -9, -9], n = o.p.length / 3; for (let i = 0; i < o.p.length; i++) { lo[i % 3] = min(lo[i % 3], o.p[i]); hi[i % 3] = max(hi[i % 3], o.p[i]); } const sc = max(...hi.map((v, i) => v - lo[i])) / 65535, b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
  return {n, t: o.i.length / 3, lo: lo.map(v => +v.toFixed(6)), sc, tab, p: b64(new Uint16Array(o.p.map((v, i) => Math.round((v - lo[i % 3]) / sc)))), m: b64(new Int8Array(o.n.map(v => Math.round(v * 127)))), j: b64(new Uint8Array(o.j)), w: b64(new Uint8Array(o.w)), i: b64(n < 65536 ? new Uint16Array(o.i) : new Uint32Array(o.i))};
}
