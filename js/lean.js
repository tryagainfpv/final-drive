// Passengers lean out of a window to shoot. Where the windows are, how a body hangs out of one, and the open pane behind it
import {THREE, Kit} from './gfx.js';
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), TILT = .58, HIP = .95, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, P = V(), O = V(), A = V(), D = V(), U = V(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
export const ease = e => e * e * (3 - 2 * e);
// side, then seat: [z, sill, half width of the body there, middle, width, height of the glass]. 1 is beside the driver, 2 and 3 are in the back
const WIN = {'-1': {1: [2.24, 1.5, 1.02], 2: [1.05, 1.6, 1.25, 1.98, 1.0, .8], 3: [-2, 1.76, 1.25, 2.05, .98, .6]}, 1: {1: [.95, 1.64, 1.25, 2.0, 1.13, .74], 2: [-.75, 1.76, 1.25, 2.05, .78, .6], 3: [-2.3, 1.87, 1.25, 2.1, .68, .48]}};
// e: how far out he is, 0 to 1. Gives the feet, the tilt, the way he has to aim from there, and where head and chest are
export function hang(rv, seat, s, yaw, pit, e, o = {head: V(), chest: V(), at: [0, 0, 0], tip: new THREE.Matrix4()}) {
  const w = WIN[s][seat] || WIN[s][2], q = rv.d.q; P.set(s * (w[2] - .03 - .55 * (1 - e)), w[1] + .05 - .2 * (1 - e), w[0]).applyQuaternion(q); P.x += rv.x; P.y += rv.y; P.z += rv.z; O.set(s, 0, 0).applyQuaternion(q); O.y = 0; O.normalize(); A.crossVectors(UP, O); Q.setFromAxisAngle(A, TILT * e);
  U.copy(UP).applyQuaternion(Q); o.head.copy(P).addScaledVector(U, .7); o.chest.copy(P).addScaledVector(U, .36); o.at[0] = P.x; o.at[1] = P.y - HIP; o.at[2] = P.z; o.tip.makeTranslation(P.x, P.y, P.z).multiply(M.makeRotationFromQuaternion(Q)).multiply(M.makeTranslation(-P.x, -P.y, -P.z));
  D.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).applyQuaternion(Q.invert()); o.yaw = Math.atan2(D.x, D.z); o.pit = Math.asin(cl(D.y, -1)); o.ox = O.x; o.oz = O.z; o.s = s; o.e = e; return o;
}
// is this spot inside the RV? The hood is low and the bunk over the cab sticks out
export const inside = (rv, x, y, z, pad = .2) => { const [lx, lz] = rv.local(x, z), h = y - rv.y; return h < 3.45 + pad && Math.abs(lx) < 1.25 + pad && lz > (rv.v.rear ?? -3.55) - .5 - pad && lz < (h < 1.55 ? 4.15 : h < 2 ? 3 : 3.4) + pad; };
// the window: the opening behind it, and the glass that goes down into the door. open: 0 shut to 1 down
export function pane(rv, seat, s, t, open = 1) {
  const H = rv.holes = rv.holes || {}, k = s + '|' + seat; let m = H[k]; if (!m || m.userData.v !== rv.v) {
    const w = WIN[s][seat] || WIN[s][2], K = new Kit(), G = new Kit(); let y0; K.as('plain'); G.as('glass');
    if (w.length > 3) { K.bev(s * (w[2] + .026), w[3], w[0], .012, w[5], w[4], '#16171b', .002); y0 = w[3] - w[5] / 2; G.bev(s * (w[2] + .034), w[5] / 2, w[0], .012, w[5], w[4], '#4d8596', .002).as('metal').bev(s * (w[2] + .037), w[5] - .012, w[0], .014, .024, w[4], '#23252b', .003); }
    else { const n = K.n0; K.side([[2.74, 1.49], [2.355, 1.925], [2.3, 1.955], [2.04, 1.955], [2.04, 1.49]], .012, '#16171b', s * 1.052, 0, 0, .002); K.warp(n, (x, y, z) => [x * (1 - Math.max(0, y - 1.42) * .15), y, z]); y0 = 1.49; const q = G.n0; G.side([[2.72, .01], [2.35, .425], [2.3, .455], [2.05, .455], [2.05, .01]], .012, '#4d8596', s * 1.06, 0, 0, .002); G.warp(q, (x, y, z) => [x * (1 - Math.max(0, y + .07) * .15), y, z]); }
    m = H[k] = K.mesh(); m.castShadow = false; const g = G.mesh(); g.castShadow = false; g.position.y = y0; m.add(g); m.userData = {g, v: rv.v}; rv.v.g.add(m); }
  m.visible = true; m.userData.t = t; m.userData.g.scale.y = Math.max(.07, 1 - ease(Math.min(1, open)) * .95);
}
export function panes(rv, t) { if (rv.holes) for (const k in rv.holes) if (rv.holes[k].userData.t < t - .12) rv.holes[k].visible = false; }
