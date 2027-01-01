// A body that has stopped being anybody: fourteen points held together by bones, falling on whatever is there. Settles, then sleeps.
import {THREE} from './gfx.js';
const V = THREE.Vector3, X = new V(), Y = new V(), Z = new V(), A = new V(), B = new V(), C = new V(), D = new V(), P = new V(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler();
const N = ['shL', 'shR', 'hiL', 'hiR', 'hd', 'elL', 'elR', 'haL', 'haR', 'knL', 'knR', 'anL', 'anR', 'nk'], BONE = {shL: 'uarmL', shR: 'uarmR', hiL: 'thighL', hiR: 'thighR', elL: 'farmL', elR: 'farmR', haL: 'handL', haR: 'handR', knL: 'shinL', knR: 'shinR', anL: 'footL', anR: 'footR', nk: 'neck'}, RAD = {shL: .1, shR: .1, hiL: .11, hiR: .11, hd: .1, elL: .045, elR: .045, haL: .035, haR: .035, knL: .06, knR: .06, anL: .06, anR: .06, nk: .08}, HEAVY = {shL: 1, shR: 1, hiL: 1.2, hiR: 1.2, nk: 1, hd: .6, knL: .6, knR: .6, elL: .35, elR: .35, haL: .25, haR: .25, anL: .4, anR: .4};
const frame = (m, r, u) => { X.copy(r).normalize(); Y.copy(u).addScaledVector(X, -u.dot(X)).normalize(); Z.crossVectors(X, Y); return m.makeBasis(X, Y, Z); };
export class Doll {
  // rig already posed in the last living frame, under root. v: how the body was moving, hit: [x, y, z] push, from: which height it struck
  constructor(rig, root, W, v, hit, big = 1) {
    this.rig = rig; this.W = W; this.t = 0; this.rest = 0; this.big = big; const p = this.p = {}, G = (n, o) => o.setFromMatrixPosition(M.multiplyMatrices(root, rig.G[rig.id[n]])); for (const n of N) { const a = n === 'hd' ? new V(0, .13, .02).applyMatrix4(rig.G[rig.id.head]).applyMatrix4(root) : G(BONE[n], new V()); p[n] = {n, a, b: new V(), r: RAD[n] * (n === 'hd' ? 1 : big), w: 1 / HEAVY[n]}; }
    const J = rig.J, j = n => J[rig.id[n]], q = {}; for (const n of N) q[n] = n === 'hd' ? j('head').clone().add(new V(0, .13, .02)) : j(BONE[n]).clone(); this.q = q; const L = this.c = [], c = (a, b, k = 1, min) => L.push([p[a], p[b], q[a].distanceTo(q[b]), k, min]);
    c('shL', 'shR'); c('hiL', 'hiR'); c('shL', 'hiL'); c('shR', 'hiR'); c('shL', 'hiR'); c('shR', 'hiL'); c('nk', 'shL'); c('nk', 'shR'); c('nk', 'hd'); c('nk', 'hiL', .5); c('nk', 'hiR', .5); c('hd', 'shL', .25); c('hd', 'shR', .25); for (const s of 'LR') { c('sh' + s, 'el' + s); c('el' + s, 'ha' + s); c('hi' + s, 'kn' + s); c('kn' + s, 'an' + s); const s2 = s === 'L' ? 'R' : 'L'; L.push([p['hi' + s], p['an' + s], (q['hi' + s].distanceTo(q['kn' + s]) * 2) * .5, .5, 1], [p['sh' + s], p['ha' + s], .3, .5, 1], [p['kn' + s], p['hi' + s2], .3, .4, 1], [p['ha' + s], p['nk'], .24, .4, 1]); } L.push([p.knL, p.knR, .14, .6, 1], [p.anL, p.anR, .12, .6, 1], [p.hd, p.hiL, .56, .5, 1], [p.hd, p.hiR, .56, .5, 1]);
    // the push lands on the upper body most, so the legs are left behind. Chance comes from a number everybody has, so he falls the same way for all
    let sd = ((hit[4] ?? Math.random() * 1e6) * 7919 + 13) >>> 0; const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (const n of N) { const o = p[n], k = {shL: 1, shR: 1, nk: 1.05, hd: 1.1, hiL: .72, hiR: .72, elL: .9, elR: .9, haL: .8, haR: .8, knL: .3, knR: .3, anL: .08, anR: .08}[n], j2 = 1 + (rnd() - .5) * .3; o.b.copy(o.a); const low = hit[3] === 'rv', kx = low ? {hd: .45, nk: .55, shL: .6, shR: .6, elL: .5, elR: .5, haL: .45, haR: .45}[n] || 1.12 : hit[3] === 'boom' ? .55 + k * .5 : k; /* a bumper takes the legs first */ o.b.x -= (v[0] + hit[0] * kx * j2) / 60; o.b.y -= (v[1] + hit[1] * (.7 + k * .4)) / 60; o.b.z -= (v[2] + hit[2] * kx * j2) / 60; } const tw = (rnd() - .5) * 1.4; p.shL.b.addScaledVector(A.copy(p.shL.a).sub(p.shR.a).cross(Y.set(0, 1, 0)), tw / 60 * 2); this.acc = 0;
  }
  step(dt) {
    this.t += dt; if (this.asleep) return; this.acc = Math.min(this.acc + dt, .05); const h = 1 / 60, p = this.p; while (this.acc >= h) { this.acc -= h; this.tick(h); }
    let m = 0; for (const n of N) m = Math.max(m, p[n].a.distanceToSquared(p[n].b)); this.rest = m < 4e-6 ? this.rest + dt : 0; if (this.rest > .35 || this.t > 7) this.asleep = true;
  }
  tick(h) {
    const p = this.p, W = this.W, L = this.c; for (const n of N) { const o = p[n]; A.copy(o.a).sub(o.b).multiplyScalar(o.on ? .97 : .994); const l = A.length(), mx = .28; if (l > mx) A.multiplyScalar(mx / l); o.b.copy(o.a); o.a.add(A); o.a.y -= 11.5 * h * h; o.on = false; }
    const early = Math.max(0, 1 - this.t / .32); // muscles let go one after another
    for (let k = 0; k < 9; k++) {
      for (const [a, b, d, s, min] of L) { A.copy(b.a).sub(a.a); const l = A.length() || 1e-6; if (min && l >= d) continue; const e = (l - d) / l * s / (a.w + b.w); a.a.addScaledVector(A, e * a.w); b.a.addScaledVector(A, -e * b.w); }
      // knees bend forward, elbows back
      A.copy(p.shL.a).add(p.shR.a).sub(p.hiL.a).sub(p.hiR.a); B.copy(p.hiL.a).sub(p.hiR.a); Z.crossVectors(B, A).normalize(); for (const [a, b, c, s] of [['hiL', 'knL', 'anL', 1], ['hiR', 'knR', 'anR', 1], ['shL', 'elL', 'haL', -1], ['shR', 'elR', 'haR', -1]]) { C.copy(p[a].a).add(p[c].a).multiplyScalar(.5); const d = D.copy(p[b].a).sub(C).dot(Z) * s; if (d < .02) { const e = (.02 - d) * .35 * s; p[b].a.addScaledVector(Z, e); p[a].a.addScaledVector(Z, -e * .5); p[c].a.addScaledVector(Z, -e * .5); } }
      if (early && k < 2) for (const s of 'LR') { D.copy(p['hi' + s].a).sub(p['an' + s].a); const l = D.length(), w = this.rig.legs2.L.l1 * 1.7 * this.big ** 0; if (l < w && D.y > 0) p['hi' + s].a.y += (w - l) * .22 * early; }
      if (k % 3 === 2) for (const n of N) { const o = p[n], g = W.floor(o.a.x, o.a.z, o.b.y, .35) + o.r; if (o.a.y < g) { o.a.y = g; const f = n[0] === 'a' || n[0] === 'k' ? .5 : .36; o.a.x += (o.b.x - o.a.x) * f; o.a.z += (o.b.z - o.a.z) * f; o.on = true; if (o.b.y > o.a.y) o.b.y = o.a.y; } }
    }
    for (const n of ['hd', 'nk', 'hiL', 'hiR', 'knL', 'knR', 'haL', 'haR']) { const o = p[n]; P.copy(o.a); if (W.collide(P, o.r + .02, o.a.y - .02, o.a.y + .02)) { o.a.x = P.x; o.a.z = P.z; o.b.x += (o.a.x - o.b.x) * .6; o.b.z += (o.a.z - o.b.z) * .6; } }
  }
  get mid() { return P.copy(this.p.hiL.a).add(this.p.hiR.a).multiplyScalar(.5); }
  // the whole body a little to the side
  slide(x, y, z) { for (const n of N) { const o = this.p[n]; o.a.x += x; o.a.y += y; o.a.z += z; o.b.x += x; o.b.y += y; o.b.z += z; } this.asleep = false; this.rest = Math.min(this.rest, .2); this.t = Math.min(this.t, 6); }
  shove(x, y, z) { this.asleep = false; this.rest = 0; this.t = Math.min(this.t, 5); for (const n of N) { this.p[n].b.x -= x / 60; this.p[n].b.y -= y / 60; this.p[n].b.z -= z / 60; } }
  // points back to bones. Everything is in world space, so the root stays put
  pose() {
    const R = this.rig, p = this.p, q = this.q, G = R.G, id = R.id, J = R.J, mid = (a, b, o) => o.copy(a).add(b).multiplyScalar(.5), set = (n, rot, pos) => { G[id[n]].makeRotationFromQuaternion(rot).setPosition(pos); return pos; };
    const f = (l, r, o, u, k) => { frame(M, A.copy(q[l]).sub(q[r]), u); frame(M2, B.copy(p[l].a).sub(p[r].a), k); return o.setFromRotationMatrix(M2.multiply(M.transpose())); }, up0 = mid(q.shL, q.shR, new V()).sub(mid(q.hiL, q.hiR, C)), up1 = mid(p.shL.a, p.shR.a, new V()).sub(mid(p.hiL.a, p.hiR.a, C)), qh = f('hiL', 'hiR', new THREE.Quaternion(), up0, up1), qc = f('shL', 'shR', new THREE.Quaternion(), up0, up1);
    const hp = mid(p.hiL.a, p.hiR.a, new V()).add(C.copy(J[id.hips]).sub(mid(q.hiL, q.hiR, D)).applyQuaternion(qh)); set('hips', qh, hp); Q.copy(qh).slerp(qc, .5); const nx = (n, par, rot, pq) => set(n, rot, new V().copy(R.off[id[n]]).applyQuaternion(pq).add(new V().setFromMatrixPosition(G[id[par]]))); nx('spine', 'hips', Q, qh); nx('chest', 'spine', qc, Q); const nk = nx('neck', 'chest', qc, qc); for (const n of ['clavL', 'clavR', 'pack']) nx(n, 'chest', qc, qc);
    A.copy(q.hd).sub(q.nk).applyQuaternion(qc).normalize(); B.copy(p.hd.a).sub(p.nk.a).normalize(); Q2.setFromUnitVectors(A, B); const qn = new THREE.Quaternion().slerp(Q2, .5).multiply(qc), qd = Q2.clone().multiply(qc); set('neck', qn, nk); nx('head', 'neck', qd, qn);
    Z.set(0, 0, 1).applyQuaternion(qc); const back = Z.clone().negate(), fw = new V(0, 0, 1).applyQuaternion(qh); for (const s of 'LR') { const a = R.arms[s], g = R.legs2[s], sh = new V().setFromMatrixPosition(G[id['uarm' + s]].copy(G[id['clav' + s]])).add(new V().copy(R.off[id['uarm' + s]]).applyQuaternion(qc)); const pole = (S0, E0, T0, d) => { C.copy(S0).add(T0).multiplyScalar(.5); D.copy(E0).sub(C); return D.lengthSq() < 4e-4 ? D.copy(d) : D.addScaledVector(d, .03); };
      const e = new V().copy(p['el' + s].a).sub(p['sh' + s].a).setLength(a.l1).add(sh), h = new V().copy(p['ha' + s].a).sub(p['el' + s].a).setLength(a.l2).add(e); R.limb(sh, e, h, pole(sh, e, h, back).clone(), id['uarm' + s], id['farm' + s], a.u0, a.f0); G[id['hand' + s]].copy(G[id['farm' + s]]).setPosition(h);
      const th = new V().copy(R.off[id['thigh' + s]]).applyQuaternion(qh).add(hp), k = new V().copy(p['kn' + s].a).sub(p['hi' + s].a).setLength(g.l1).add(th), t = new V().copy(p['an' + s].a).sub(p['kn' + s].a).setLength(g.l2).add(k); R.limb(th, k, t, pole(th, k, t, fw).clone(), id['thigh' + s], id['shin' + s], g.u0, g.f0); M.makeRotationFromEuler(E.set(.55, 0, s === 'L' ? .1 : -.1)); G[id['foot' + s]].copy(G[id['shin' + s]]).setPosition(0, 0, 0).multiply(M).setPosition(t); }
    R.root.identity();
  }
}
