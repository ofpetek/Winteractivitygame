// Rıza Reis'in iki özel malı: çelik yelek ve portal cihazı
'use strict';
// --- Çelik yelek: hasarın dörtte üçünü üstüne alır, yıpranır, onarılır
const VEST = {
  price: 1800, max: 300, k: .75,
  fix: s => Math.max(20, Math.round((1 - s.vest / VEST.max) * 60) * 10),
  has: () => G.s.vest !== null && G.s.vest !== undefined,
  take(d) { const s = G.s; if (!s.vest || s.vest <= 0) return d; const a = Math.min(d * this.k, s.vest); s.vest -= a; if (G.t - (this.st || -9) > .12) { this.st = G.t; SND.click(2100, .3); SND.tone('triangle', 1900, 1500, .09, .05); } if (s.vest <= 0) { s.vest = 0; UI.toast('Çelik yeleğin parçalandı. Rıza Reis onarır.'); SND.burst('bandpass', 1400, 300, .35, .5); } return d - a; },
  mend(v) { if (this.has()) G.s.vest = Math.min(this.max, G.s.vest + v); },
  ui() { const o = this.has(); $('vest').hidden = !o; if (o) $('vest').querySelector('i').style.width = G.s.vest / this.max * 100 + '%'; }
};
function makeVest() {
  const g = new THREE.Group(), B = new Builder(), CL = 0x2c3a3f, ST = 0x8d969e, body = [[-.2, -.3], [.2, -.3], [.235, -.05], [.2, .1], [.15, .17], [.13, .3], [.075, .3], [.06, .2], [-.06, .2], [-.075, .3], [-.13, .3], [-.15, .17], [-.2, .1], [-.235, -.05]];
  B.add('cloth', gExtr(body, .035, .014), { c: CL, p: [0, 0, .1] }).add('cloth', gExtr(body, .035, .014), { c: CL, p: [0, 0, -.13] });
  for (const s of [-1, 1]) B.add('cloth', gBox(.05, .2, .24, .016), { c: 0x223035, p: [s * .215, -.16, 0] }).add('cloth', gBox(.062, .034, .25, .014), { c: 0x223035, p: [s * .103, .3, 0] }).add('metal', gBox(.05, .05, .016, .005), { c: 0xb9a15a, p: [s * .103, .24, .137] });
  B.add('metal', gExtr([[-.125, -.1], [.125, -.1], [.14, .05], [.09, .14], [-.09, .14], [-.14, .05]], .024, .01), { c: ST, p: [0, .02, .13] });
  for (const [x, y] of [[-.1, -.06], [.1, -.06], [-.1, .05], [.1, .05], [0, .115]]) B.add('metal', gSph(.011, 12, 8), { c: 0xd4d9dd, p: [x, y, .168] });
  for (let i = -1; i < 2; i++) B.add('metal', gBox(.105, .115, .03, .01), { c: i ? 0x6d767e : 0x7b858d, p: [i * .118, -.19, .145] }).add('cloth', gBox(.03, .13, .012, .004), { c: 0xe2521b, p: [i * .118, -.19, .165] });
  g.add(B.build()); return g;
}
// --- Portal cihazı
const PCOL = [new THREE.Color(.12, .55, 1), new THREE.Color(1, .25, .015)];
function makePortalGun() {
  const g = new THREE.Group(), B = new Builder(), SH = 0xe9e4d6, Z = [PI / 2, 0, 0];
  B.add('paint', gCap(.052, .17, 22), { c: SH, p: [0, .018, .0], r: Z, s: [1, 1, 1] }).add('paint', gBox(.07, .05, .16, .02), { c: 0x0e3a46, p: [0, -.012, .01] }).add('polymer', gExtr([[0, 0], [.046, 0], [.05, -.115], [.008, -.12]], .026, .006), { c: DARK, r: [0, -PI / 2, 0], p: [0, -.03, .02] }).add('metal', gTor(.02, .0035, PI * 1.1, 8, 18), { c: DARK, p: [0, -.05, 0], r: [0, PI / 2, PI] });
  B.add('metal', gCyl(.03, .04, .06, 24), { c: STEEL, p: [0, .018, -.15], r: Z }).add('glass', gCyl(.026, .026, .14, 22), { c: 0xcfe8f2, p: [0, .018, -.24], r: Z }).add('metal', gTor(.034, .006, PI * 2, 10, 26), { c: STEEL, p: [0, .018, -.31] }).add('metal', gCyl(.012, .012, .2, 12), { c: 0xb9a15a, p: [0, .078, -.02], r: Z });
  for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + PI / 2, c = Math.cos(a), s = Math.sin(a); B.add('paint', gTube([[c * .035, .018 + s * .035, -.13], [c * .062, .018 + s * .062, -.2], [c * .066, .018 + s * .066, -.29], [c * .04, .018 + s * .04, -.37]], 14, .0085, 8), { c: SH }); }
  g.add(B.build()); const mk = (geo, c, k) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k) })); g.add(m); return m; }, core = mk(gCyl(.01, .01, .13, 12), PCOL[0], 4), lamps = [0, 1].map(i => { const m = mk(gTor(.053, .0045, PI * 2, 8, 30), PCOL[i], 2.2); m.position.set(0, .018, i ? .055 : -.055); return m; }), tip = mk(gSph(.014, 14, 10), PCOL[0], 5);
  core.rotation.x = PI / 2; core.position.set(0, .018, -.24); tip.position.set(0, .018, -.345); g.userData = { core, tip, lamps, muzzle: V3(0, .018, -.38), grip: [[0, -.082, .05], .021, .18] }; return g;
}
const PORTAL = {
  W: .66, H: 1.14, P: [], t: 0, want: null,
  init() {
    const g = makePortalGun(), [p, r, tl] = g.userData.grip, h = makeHand(r, [.05, -.16, .3]), h2 = makeHand(r + .02, [-.16, -.14, .26]); h.position.set(...p); h.rotation.x = tl; h2.scale.set(-.9, .9, .9); h2.position.set(-.012, -.045, -.1); h2.rotation.set(-.5, 0, .5); g.add(h, h2); g.visible = false; g.traverse(o => { o.castShadow = false; o.frustumCulled = false; }); g.scale.setScalar(.8); VM.root.add(g); VM.models.portal = g;
    const vs = 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fs = `uniform sampler2D t; uniform vec2 res; uniform vec3 col; uniform float T,mx,on; varying vec2 v;
      float n(vec2 p){ return sin(p.x*3.1+T*1.7)*.5+sin(p.y*4.3-T*2.3+p.x*2.)*.3+sin((p.x+p.y)*7.-T*3.1)*.2; }
      void main(){ float a=atan(v.y,v.x), d=length(v)*1.06+n(vec2(a*2.,T*.4))*.028; if(d>1.) discard;
        float sw=.5+.5*sin(a*3.+d*13.-T*4.+n(v*2.)*1.6); vec3 c=col*(.05+.5*sw*sw*(.35+d))*mix(.35,1.,on); c+=col*.5*exp(-d*3.5)*on;
        if(mx>0.) c=mix(c,texture2D(t,gl_FragCoord.xy/res).rgb,mx*smoothstep(.93,.84,d));
        float rim=smoothstep(.8,.93,d)*(.72+.28*sin(a*9.-T*7.)); c=mix(c,col*3.4+vec3(.35)*smoothstep(.9,.98,d),rim); gl_FragColor=vec4(c,1.); }`;
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(this.W * 2.1, this.H * 2.1), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, res: { value: new THREE.Vector2(1, 1) }, col: { value: PCOL[i] }, T: SHARED.uTime, mx: { value: 0 }, on: { value: 0 } }, vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide })); m.visible = false; m.castShadow = false; G.scene.add(m); this.P.push({ i, m, on: false, p: V3(), a: 0, k: 0, M: new THREE.Matrix4(), rt: null }); }
    this.vc = new THREE.PerspectiveCamera(); this.vc.matrixAutoUpdate = this.vc.matrixWorldAutoUpdate = false;
  },
  clear() { for (const q of this.P) { q.on = false; q.m.visible = false; } this.pv = null; },
  // bakılan yerde ayakta duracak zemin
  aim(max = 130) {
    const o = G.cam.getWorldPosition(V3()), d = V3(0, 0, -1).applyQuaternion(G.cam.getWorldQuaternion(new THREE.Quaternion())), q = V3(); W.near = W.colliders.filter(c => Math.hypot(c.x - o.x, c.z - o.z) < max + 10); const hit = castRay(o, d, max); let T = hit ? hit.t : max, deck = false;
    for (let t = .6; t < T; t += .25) { q.copy(o).addScaledVector(d, t); const [f, s] = floorAt(q.x, q.z, q.y + .5); if (s === 'wood' && q.y < f) { T = t; deck = true; break; } const e = q.clone(); collide(e, 0); if ((e.x - q.x) ** 2 + (e.z - q.z) ** 2 > 1e-6 && q.y < height(q.x, q.z) + 3.4) { T = t; break; } }
    if (!hit && !deck && T >= max) return { no: 'Çok uzak. Daha yakın bir yere tut.' }; q.copy(o).addScaledVector(d, Math.max(T - .15, .5)); for (let i = 0; i < 4; i++) collide(q, .78); const [f, s] = floorAt(q.x, q.z, Math.max(q.y, height(q.x, q.z)) + .8); if (s === 'water') return { no: 'Portal suda açılmıyor.' }; if (s !== 'wood' && slopeAt(q.x, q.z) > 1.15) return { no: 'Burası çok dik, portal tutunamıyor.' }; if (Math.hypot(q.x, q.z) > 165) return { no: 'Çok uzak. Daha yakın bir yere tut.' };
    const l = Math.hypot(q.x - P.p.x, q.z - P.p.z); if (l < 1.3) return { no: 'Biraz daha ileriye tut.' }; return { p: V3(q.x, f, q.z), a: Math.atan2(P.p.x - q.x, P.p.z - q.z) };
  },
  place(i) {
    if (VM.cd > 0) return; VM.cd = .35; VM.rec = 1; const u = VM.obj.userData, r = this.aim(), mz = VM.obj.localToWorld(u.muzzle.clone()), c = PCOL[i].getHex(); for (const m of [u.core, u.tip]) m.material.color.copy(PCOL[i]).multiplyScalar(5);
    if (r.no) { UI.toast(r.no); SND.tone('square', 160, 110, .14, .06); return; } const q = this.P[i], z = this.P[1 - i]; if (z.on && z.p.distanceTo(r.p) < 1.9) { UI.toast('İki portal çok yakın oldu.'); SND.tone('square', 160, 110, .14, .06); return; }
    G.scene.add(q.m); q.p.copy(r.p); q.a = r.a; q.on = true; q.k = 0; q.M.makeRotationY(q.a).setPosition(q.p); q.m.position.set(q.p.x, q.p.y + this.H + .02, q.p.z); q.m.rotation.y = q.a; q.m.visible = true; this.pv = null;
    const e = q.m.position; for (let n = 0; n < 16; n++) FX.emit('add', mz.clone().lerp(e, n / 16), V3(rnd(-.2, .2), rnd(-.2, .2), rnd(-.2, .2)), c, .16, .3, { boost: 5 }); for (let n = 0; n < 26; n++) { const a = n / 26 * 6.283, w = V3(Math.cos(a) * this.W * Math.cos(q.a), Math.sin(a) * this.H, -Math.cos(a) * this.W * Math.sin(q.a)); FX.emit('add', e.clone().add(w), w.clone().multiplyScalar(rnd(1, 2.4)), c, .09, rnd(.3, .6), { boost: 5 }); }
    SND.tone('sine', i ? 520 : 680, i ? 150 : 210, .32, .2, { wet: .4 }); SND.tone('sawtooth', 90, 240, .25, .05); if (navigator.vibrate && IS_TOUCH) navigator.vibrate(25); if (!z.on && !this.told) { this.told = true; UI.toast(IS_TOUCH ? 'Şimdi öbür rengi başka yere aç.' : `Şimdi ${i ? 'sol' : 'sağ'} tuşla öbür portalı başka yere aç.`); } else if (z.on && !this.told2) { this.told2 = true; UI.toast('Birinden gir, öbüründen çık.'); }
  },
  link(a, b) { return b.M.clone().multiply(new THREE.Matrix4().makeRotationY(PI)).multiply(a.M.clone().invert()); },
  // kamera portal düzleminden geçtiyse oyuncuyu öbür tarafa taşı
  cross() {
    const c = G.cam, [A, B] = this.P; if (!A.on || !B.on) { this.pv = null; return; } const now = c.position.clone(); if (this.pv && this.pv.distanceTo(now) < 2) for (const [a, b] of [[A, B], [B, A]]) {
      const I = a.M.clone().invert(), u = this.pv.clone().applyMatrix4(I), v = now.clone().applyMatrix4(I); if (u.z * v.z > 0 || Math.abs(u.z - v.z) < 1e-5) continue; const t = u.z / (u.z - v.z), x = lerp(u.x, v.x, t), fy = P.p.y - a.p.y; if (Math.abs(x) > this.W || fy < -.8 || fy > 1.2) continue;
      const T = this.link(a, b), dy = b.a + PI - a.a; P.p.applyMatrix4(T); P.v.applyAxisAngle(V3(0, 1, 0), dy); P.yaw += dy; collide(P.p); P.p.y = Math.max(P.p.y, floorAt(P.p.x, P.p.z, P.p.y + .6)[0]); c.position.applyMatrix4(T); c.rotation.y += dy; c.updateMatrixWorld(true); now.copy(c.position); if (FISHING.st !== 'idle') FISHING.reset(); MAP.t = 0;
      SND.tone('sine', 300, 820, .28, .16, { wet: .5 }); SND.burst('bandpass', 700, 2200, .25, .18); this.flash = .35; G.s.warps = (G.s.warps || 0) + 1; break;
    } this.pv = now;
  },
  menu() { if (G.mode === 'play' && VM.cd <= 0) CHART.open(true); },
  jump(n) { if (G.mode !== 'play' || G.zz) return; G.mode = 'warp'; this.t = 0; this.n = n; this.did = false; IN.fire = IN.aim = false; IN.k = {}; if (FISHING.st !== 'idle') FISHING.reset(); $('hud').hidden = true; $('touch').hidden = true; const f = $('fade'); f.style.transition = 'opacity .45s'; f.style.background = 'radial-gradient(circle,#e9fbff,#58b7ff 45%,#123a78)'; f.style.opacity = 1; SND.tone('sine', 120, 900, .9, .2, { wet: .5 }); SND.burst('bandpass', 300, 2600, .9, .22); },
  warp(dt) { this.t += dt; if (this.t > .55 && !this.did) { this.did = true; ISLE.tn = this.n; ISLE.go(this.n); } else if (this.did && this.t > .8) { ISLE.arrive(); equip('portal'); const f = $('fade'); f.style.transition = 'opacity .6s'; setTimeout(() => { f.style.background = ''; f.style.transition = ''; }, 700); SND.tone('sine', 900, 200, .5, .16, { wet: .5 }); } },
  update(dt) {
    if (G.mode === 'warp') { this.warp(dt); return; } if (G.mode === 'play') { this.cross(); if (VM.cur === 'portal') { if (IN.fire && !IN.held) { IN.held = true; this.want = 0; } if (IN.aim) { IN.aim = false; this.want = 1; } if (this.want !== null && VM.cd <= 0) { this.place(this.want); this.want = null; } } else this.want = null; }
    const on = this.P[0].on && this.P[1].on; for (const q of this.P) if (q.on) { q.k = Math.min(1, q.k + dt * 3.6); const s = 1 - (1 - q.k) ** 3; q.m.scale.set(s, s, 1); q.m.material.uniforms.on.value = damp(q.m.material.uniforms.on.value, on ? 1 : .25, 6, dt); if (Math.random() < dt * 9 && q.p.distanceTo(P.p) < 50) { const a = rnd(6.28); FX.emit('add', q.m.position.clone().add(V3(Math.cos(a) * this.W * Math.cos(q.a), Math.sin(a) * this.H, -Math.cos(a) * this.W * Math.sin(q.a))), V3(rnd(-.3, .3), rnd(-.1, .5), rnd(-.3, .3)), PCOL[q.i].getHex(), .05, rnd(.4, .9), { boost: 5 }); } }
    this.flash = Math.max(0, (this.flash || 0) - dt); POST.fin.uniforms.white.value = this.flash * .35;
  },
  pose(m, am, R) { const a = G.cam.aspect < 1 ? .55 : 1, T = G.t; R.position.set(.185 * a + Math.cos(P.bob) * .011 * am + VM.sway.x, -.16 - Math.abs(Math.sin(P.bob)) * .013 * am + VM.sway.y + Math.sin(T * 1.4) * .0018 - VM.raise * .3, -.32 + VM.rec * .05); R.rotation.set(VM.rec * .12 - VM.raise * .9 + VM.sway.y, .06 + VM.sway.x * 1.4, VM.sway.x * 2); const u = m.userData, k = 1 + .25 * Math.sin(T * 6) + VM.rec * 1.5; u.tip.scale.setScalar(k); u.lamps.forEach((l, i) => l.material.color.copy(PCOL[i]).multiplyScalar(this.P[i].on ? 3 : .35)); },
  // portalın içinden görünen manzara
  render(r, scene, cam) {
    const [A, B] = this.P; for (const q of this.P) q.m.material.uniforms.mx.value = 0; if (!A.on || !B.on || IS_TOUCH || POST.q === 'low' || G.mode === 'intro' || G.mode === 'title') return; cam.updateMatrixWorld(true); const o = cam.getWorldPosition(V3()), F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), sp = new THREE.Sphere(), zoom = cam.fov < 30 ? 3 : 1, L = [];
    for (const [a, b] of [[A, B], [B, A]]) { const d = a.m.position.distanceTo(o) / zoom; if (d < 48 && F.intersectsSphere(sp.set(a.m.position, 1.3))) L.push([a, b, d]); } if (!L.length) return;
    const w = POST.rt.width, h = POST.rt.height, k = Math.min(.6, 1500 / w), vw = VM.root.visible, au = r.shadowMap.autoUpdate, fs = FX.scale.value, uc = SEAU.uCenter.value.clone(), gv = W.grass.map(g => g.visible), C = this.vc; VM.root.visible = false; r.shadowMap.autoUpdate = false; FX.scale.value = fs * k; r.autoClear = true;
    for (const [a, b] of L) {
      const W2 = Math.round(w * k), H2 = Math.round(h * k); if (!a.rt || a.rt.width !== W2 || a.rt.height !== H2) { if (a.rt) a.rt.dispose(); a.rt = new THREE.WebGLRenderTarget(W2, H2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
      const T = this.link(a, b); C.matrixWorld.multiplyMatrices(T, cam.matrixWorld); C.matrix.copy(C.matrixWorld); C.matrixWorldInverse.copy(C.matrixWorld).invert(); C.projectionMatrix.copy(cam.projectionMatrix); C.projectionMatrixInverse.copy(cam.projectionMatrixInverse); C.near = cam.near; C.far = cam.far; const s = Math.sign(o.clone().applyMatrix4(a.M.clone().invert()).z) || 1, n = V3(Math.sin(b.a) * s, 0, Math.cos(b.a) * s);
      // portalın arkasında kalanları kes
      const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, b.p.clone().addScaledVector(n, -.02)).applyMatrix4(C.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = C.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
      const vp = V3().setFromMatrixPosition(C.matrixWorld); SEAU.uCenter.value.set(Math.round(vp.x / 2) * 2, 0, Math.round(vp.z / 2) * 2); W.grass.forEach(g => { g.visible = Math.hypot(g.userData.c[0] - b.p.x, g.userData.c[1] - b.p.z) < 60; }); b.m.visible = false; r.setRenderTarget(a.rt); r.render(scene, C); b.m.visible = true;
    }
    VM.root.visible = vw; r.shadowMap.autoUpdate = au; FX.scale.value = fs; SEAU.uCenter.value.copy(uc); W.grass.forEach((g, i) => { g.visible = gv[i]; }); for (const [a, , d] of L) { const u = a.m.material.uniforms; u.t.value = a.rt.texture; u.res.value.set(w, h); u.mx.value = smooth(46, 34, d) * smooth(.35, 1, a.k); }
  },
  map(dot) { for (const q of this.P) if (q.on) dot(q.p, 4.5, q.i ? '#ff7a1a' : '#2f8dff', true); }
};
ITEMS.push('portal');
