// Pictures of everything folded up: img/<id>_f.webp. Runs inside the game's own page, with the studio that photographs guns
export default async pg => {
  const fs = await import('fs'), only = (process.env.ONLY || '').split(',').filter(Boolean);
  const ids = await pg.evaluate(async () => {
    const q = [...document.querySelectorAll('script[type=module]')].map(s => new URL(s.src).search)[0] || '', {studio} = await import('/js/gunpic.js' + q), F = await import('/js/folded.js' + q), {ITEMS} = await import('/js/data.js' + q), {THREE: T} = await import('/js/gfx.js' + q), r = __game.gfx.r, S = studio(), G = new T.Group(); S.s.add(G); G.add(S.m); S.m.rotation.set(0, 0, 0); G.rotation.set(.3, -.3, 0, 'XYZ');
    const LUT = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const v = i / 255; LUT[i] = Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055)); }
    window.snapFold = id => {
      const [iw, ih] = ITEMS[id].fold, px = 140, w = iw * px, h = ih * px, K = 3, W = w * K, H = h * K, g = F.foldedGeo(id); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new T.Vector3()); S.m.geometry = g; S.m.position.copy(c).negate(); G.updateMatrixWorld(true);
      let mx = 0, my = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9; const P = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(S.m.matrixWorld); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } mx = (x1 - x0) / 2; my = (y1 - y0) / 2;
      const need = Math.max(my, mx / (w / h)) * 1.09, cam = S.cam, X = (x0 + x1) / 2, Y = (y0 + y1) / 2; cam.fov = 12; cam.aspect = w / h; cam.position.set(X, Y, need / Math.tan(6 * Math.PI / 180)); cam.lookAt(X, Y, 0); cam.updateProjectionMatrix();
      const A = new T.WebGLRenderTarget(W, H, {type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(W, H)}), B = new T.WebGLRenderTarget(W, H); A.depthTexture.type = T.UnsignedIntType; const u = S.mat.uniforms; u.t.value = A.texture; u.d.value = A.depthTexture; u.px.value.set(1 / W, 1 / H); u.ink.value = 1.35 * 1.5 * K / 2; u.near.value = cam.near; u.far.value = cam.far; const D = new Uint8Array(W * H * 4); r.setRenderTarget(A); r.clear(); r.render(S.s, cam); r.setRenderTarget(B); r.clear(); r.render(S.p, S.pc); r.readRenderTargetPixels(B, 0, 0, W, H, D); r.setRenderTarget(null);
      const im = new ImageData(W, H), o = im.data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4, j = (y * W + x) * 4, a = D[i + 3]; o[j + 3] = a; for (let k = 0; k < 3; k++) o[j + k] = a ? LUT[Math.min(255, Math.round(D[i + k] * 255 / a))] : 0; }
      const c1 = document.createElement('canvas'), c2 = document.createElement('canvas'); c1.width = W; c1.height = H; c1.getContext('2d').putImageData(im, 0, 0); c2.width = w; c2.height = h; const x = c2.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c1, 0, 0, w, h); A.depthTexture.dispose(); A.dispose(); B.dispose(); g.dispose(); return c2.toDataURL('image/webp', .9);
    }; return F.FOLDS;
  });
  for (const id of ids) { if (only.length && !only.includes(id)) continue; const u = await pg.evaluate(i => snapFold(i), id); fs.writeFileSync(`/home/claude/rig/img/${id}_f.webp`, Buffer.from(u.split(',')[1], 'base64')); } console.log(ids.length, 'folded');
};
