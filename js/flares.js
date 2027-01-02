// Green flares on the ways out that are yours. Each burns on a drum beside the road, throws its light on the ground and sends up a column of smoke you can see from a long way off.
import {THREE, toon} from './gfx.js';
import {halo} from './mechs.js';
const N = 46, TALL = 62, SEE = 1500, M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, fr = v => v - Math.floor(v), hash = i => fr(Math.sin(i * 127.1 + 11.7) * 43758.5);
// one puff: a few balls grown into each other, so the edge is lumpy the way smoke is drawn
function lump() {
  const B = [[0, 0, 0, 1], [.62, .1, .2, .62], [-.55, .22, -.25, .66], [.08, .58, -.1, .62], [-.12, -.3, .58, .6], [.15, .05, -.66, .58]], P = [], I = []; for (const [x, y, z, r] of B) { const g = new THREE.SphereGeometry(r, 10, 7), p = g.attributes.position, o = P.length / 3; for (let i = 0; i < p.count; i++) P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); for (const i of g.index.array) I.push(o + i); }
  // what lies inside another ball is never seen
  const inn = i => B.some(([x, y, z, r]) => Math.hypot(P[i * 3] - x, P[i * 3 + 1] - y, P[i * 3 + 2] - z) < r - .02), K = []; for (let i = 0; i < I.length; i += 3) if (!(inn(I[i]) && inn(I[i + 1]) && inn(I[i + 2]))) K.push(I[i], I[i + 1], I[i + 2]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(K); g.computeVertexNormals(); const q = new Float32Array(P.length).fill(1); g.setAttribute('color', new THREE.BufferAttribute(q, 3)); return g;
}
const add = o => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o});
export class Flares {
  constructor(R) { this.R = R; this.l = []; this.key = ''; this.im = new THREE.InstancedMesh(lump(), toon({vertexColors: true}, 1), N * 5); this.im.frustumCulled = false; this.im.count = 0; this.im.castShadow = false; this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 15), 3); R.scene.add(this.im); }
  // the ones of this trip
  lay() {
    const R = this.R, W = R.W, k = R.outs.map(e => e.n).join(); if (k === this.key) return; this.key = k; this.drop(); for (const e of R.outs) {
      if (!e.flare) continue; const [x, y, z] = e.flare, P = [], ring = (r, up) => { for (let i = 0; i < 40; i++) { const v = [i + 1, i].map(q => { const a = q / 40 * 6.28319, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; return [X, W.h(X, Z) + up, Z]; }), c = [x, W.h(x, z) + up, z], m = v.map(p => [(p[0] + x) / 2, W.h((p[0] + x) / 2, (p[2] + z) / 2) + up, (p[2] + z) / 2]); P.push(...c, ...m[0], ...m[1], ...m[0], ...v[0], ...v[1], ...m[0], ...v[1], ...m[1]); } }; ring(8.5, .07); ring(5.2, .08); ring(2.6, .09);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const pool = new THREE.Mesh(g, add({color: '#36ff7c', opacity: .2, side: THREE.DoubleSide})); const stick = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .24, 8), toon({color: '#c8342c'})), fire = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(.9, 6, 2.2), fog: false})); stick.position.set(x, y + .1, z); stick.rotation.z = .5; fire.position.set(x - .065, y + .23, z); const h1 = halo(R.scene, '#4dff8c', 1.2), h2 = halo(R.scene, '#b8ffd0', .4); h1.position.copy(fire.position); h2.position.copy(fire.position); R.scene.add(pool, stick, fire); this.l.push({e, x, y: y + .2, z, pool, stick, fire, h1, h2, s: hash(x)});
    }
  }
  step(dt) {
    const R = this.R; if (!R.outs) return; if (R.away) { this.im.count = 0; for (const f of this.l) for (const m of [f.pool, f.stick, f.fire, f.h1, f.h2]) m.visible = false; this.key = ''; return; } this.lay(); const c = R.gfx.cam.position, t = R.time, wind = .35 + (R.sky && R.sky.wind || .3), night = ss(.45, 1, R.t), wx = Math.sin(t * .013 + 1) * .5 + .75, wz = Math.cos(t * .011) * .6; let n = 0, b = null, bd = 34;
    for (const f of this.l) {
      const d = Math.hypot(f.x - c.x, f.z - c.z), on = d < SEE, near = d < 320, k = .72 + .28 * Math.sin(t * 31 + f.s * 9) * Math.sin(t * 17.3) + .12 * Math.sin(t * 53); f.stick.visible = d < 90; f.fire.visible = on; f.pool.visible = near; f.h1.visible = f.h2.visible = on; f.pool.material.opacity = (.07 + .2 * night) * k; const q = 1 + d * .006; f.fire.scale.setScalar((.85 + k * .3) * Math.min(5, q)); f.h1.scale.setScalar(2.2 * (.8 + k * .3) * Math.min(6, q)); f.h2.scale.setScalar(.7 * (.8 + k * .5) * Math.min(6, q)); f.h1.material.opacity = (.4 + .4 * night); f.h2.material.opacity = .9; if (!on) continue; if (d < bd) { bd = d; b = f; } if (near && R.fx && Math.random() < dt * 14) R.fx.bit(f.fire.position.x, f.fire.position.y, f.fire.position.z, (Math.random() - .5) * 1.6, 1.2 + Math.random() * 2, (Math.random() - .5) * 1.6, .03, Math.random() < .5 ? '#eafff0' : '#5dff97', .5, 7);
      // the column: every puff is born at the flare, rises, grows, drifts with the wind and comes apart at the top
      for (let i = 0; i < N; i++) {
        const u = fr(t / 17 + (i + .5 * hash(i)) / N + f.s), h1 = hash(i * 3 + 1), h2 = hash(i * 7 + 2), up = TALL * u ** .98, dr = wind * u ** 1.55 * 30, w = u * 3.2, s = (.34 + 4.3 * u ** .84) * (.8 + .45 * h1) * (.35 + .65 * ss(0, .03, u)) * (1 - ss(.78, 1, u)); if (s < .03) continue;
        V.set(f.x + wx * dr + Math.sin(t * .5 + i * 2.1) * w * .5 + (h1 - .5) * w, f.y + up, f.z + wz * dr + Math.cos(t * .43 + i * 1.7) * w * .5 + (h2 - .5) * w); Q.setFromEuler(E.set(h1 * 6 + t * .12 * (h2 - .5), h2 * 6 + t * .1, h1 * 4)); this.im.setMatrixAt(n, M.compose(V, Q, S.setScalar(s)));
        C.setRGB(.2 + .32 * u, 1 - .22 * u, .24 + .26 * u).multiplyScalar(1 + night * 7 * (1 - u) ** 5 + night * .6); this.im.setColorAt(n++, C);
      }
    }
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true;
    // its light falls on whoever stands close
    const L = R.fx && R.fx.light; if (b && L && L.intensity < 5 && night > .1) { L.color.set('#4dff8c'); L.position.set(b.x, b.y + 1.2, b.z); L.intensity = 5 * night * (.8 + .3 * Math.sin(t * 31)); }
  }
  drop() { for (const f of this.l) { for (const m of [f.pool, f.stick, f.fire, f.h1, f.h2]) { this.R.scene.remove(m); m.material.dispose(); if (m.geometry && m.type !== 'Sprite') m.geometry.dispose(); } } this.l = []; }
  free() { this.drop(); this.R.scene.remove(this.im); this.im.geometry.dispose(); this.im.dispose(); }
}
