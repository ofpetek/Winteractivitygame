'use strict';
// Kabin kavgası: yakadan tutup fırlatma, kabinde silah. Çizgi film tarzı, kansız.
// Küçük kemancı, kaptan ve satıcı dokunulmazdır.
Object.assign(SAY, {
  tutuldu: ['Yakamı bırak, gömlek yeni!', 'Ayaklarım yere değmiyor!', 'Ben valiz miyim?!', 'İndir beni, yükseklik korkum var!', 'Biletimde bu yazmıyordu!'],
  ucan: ['Uçuyorum!', 'Kanatsız da oluyormuş!', 'Yol verin, geliyorum!', 'Annem beni görse!'],
  dondu: ['Bagaj gibi fırlatıldım!', 'Bir daha, bir daha!', 'Kemerimi takayım artık.', 'Başım dönüyor…'],
  disari: ['Paraşütüm var mıydı?', 'Ben zaten inecektim!', 'Aktarma bu muymuş?'],
  hayalet: ['Ben bulutlara taşınıyorum!', 'Kanatlarım çıktı, bilet parası geri!', 'Manzara buradan daha güzelmiş.', 'Bagajım size emanet!', 'En azından bacak mesafesi geniş!'],
  korku: ['Hosteste silah mı var?!', 'Ben sadece su istemiştim!', 'Koltuğun altına sığar mıyım?', 'Bir daha trenle gideceğim!', 'Uslu duracağım, söz!'],
  yeni: ['Merhaba, yeni geldim. Burası sakin mi?', 'Bu koltuk neden sıcak?', 'Güzel yer, az önce boşaldı galiba.']
});
MAT.ghost = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false });
// elde tutulan silah modeli (kollarla birlikte)
const heldGun = k => { const g = gunModel(k), h = new Builder(), sk = '#e3b08a'; h.add(SPH, sk, [0, -.035, .02], [.3, 0, 0], [.03, .045, .04], 'skin'); for (let i = 0; i < 3; i++) h.add(SPH, sk, [0, -.012 - i * .022, -.012], [0, 0, 0], [.028, .012, .018], 'skin'); h.limb([0, -.05, .05], [.09, -.2, .36], .032, .06, RED, 'soft'); const fz = { mp5: -.27, ak47: -.27, roket: -.2 }[k]; if (fz) { h.add(SPH, sk, [0, .0, fz], [0, 0, 0], [.036, .03, .05], 'skin'); h.limb([-.01, -.02, fz + .03], [-.2, -.22, .2], .03, .055, RED, 'soft'); } g.add(h.build(false)); return g; };
const makeChute = (c = '#4b5a3c') => { const B = new Builder(); B.add(new T.SphereGeometry(1, 20, 8, 0, 6.3, 0, 1.3), pick([RED, '#f7f7f2', TEAL]), [0, 3.2, 0], [0, 0, 0], [3, 2, 3], 'soft'); for (let i = 0; i < 8; i++) { const a = i * .785; B.limb([Math.cos(a) * 2.8, 3.7, Math.sin(a) * 2.8], [0, .6, 0], .02, .02, '#eee', 'mat', false); } B.limb([0, -.5, 0], [0, .5, 0], .22, .26, c); B.add(SPH, '#e3b08a', [0, .9, 0], [0, 0, 0], .2, 'skin'); return B.build(false); };
const makeGhost = () => { const B = new Builder(), W = '#ffffff'; B.add(body([[.3, .015, .015, .07, .06], [.42, .07, .06, .04, .03], [.58, .12, .1], [.78, .15, .12], [.92, .135, .115], [1, .125, .12], [1.08, .145, .14], [1.17, .15, .148], [1.26, .125, .125], [1.32, .075, .075], [1.34, .02, .02]], 24), W, [0, 0, 0], [0, 0, 0], 1, 'ghost'); for (const s of [1, -1]) { B.add(SPH, '#1b2a3a', [s * .05, 1.15, -.145], [0, 0, 0], [.018, .026, .01], 'mat'); for (let i = 0; i < 4; i++) B.add(SPH, W, [s * (.24 + i * .09), .92 - i * .05, .1], [0, 0, s * -.5], [.12, .05 + i * .012, .03], 'ghost'); } B.add(SPH, '#1b2a3a', [0, 1.07, -.15], [0, 0, 0], [.022, .016, .01], 'mat'); B.add(new T.TorusGeometry(.13, .014, 8, 28), '#ffd84a', [0, 1.46, 0], [H2, 0, 0], 1, 'glow', 2.5); return B.build(false); };

const Brawl = {
  hp: 45,
  free(p) { return p.st === 'ok' || p.st === 'want' || p.st === 'rude'; },
  setup() { // Cabin.build sonunda
    this.pax.forEach(p => { p.home = p.position.clone(); p.hp = Brawl.hp; p.c = V(); p.v = V(); p.w = V(); }); this.gh = []; this.out2 = []; this.rk = []; this.guns = {}; this.gun = null; this.ammo = {}; this.holder = new T.Group(); this.cam.add(this.holder); this.fl = new T.PointLight('#ffc36b', 0, 6, 1.5); this.fl.position.set(.1, 0, -.9); this.cam.add(this.fl);
    const hg = new T.CircleGeometry(.018, 10); this.holes = new T.InstancedMesh(hg, new T.MeshBasicMaterial({ color: '#15181b', polygonOffset: true, polygonOffsetFactor: -3 }), 90); this.holes.frustumCulled = false; for (let i = 0; i < 90; i++) this.holes.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); this.hi = 0; this.scene.add(this.holes);
  },
  start() { this.held = null; this.cd = this.relT = this.kick = this.spin = 0; this.scare = 0; this.pax.forEach(p => { if (!this.free(p) && p.st !== 'gone') this.seat(p); }); for (const a of [this.gh, this.out2, this.rk]) { a.forEach(e => this.scene.remove(e.g)); a.length = 0; } this.arm(this.gun && G.save.own[this.gun] ? this.gun : null, true); },
  stop() { $('guns').hidden = true; this.fl.intensity = 0; if (this.held) { this.seat(this.held); this.held = null; } },
  seat(p) { p.st = 'ok'; p.dead = false; p.sleep = false; p.hp = Brawl.hp; p.visible = true; p.position.copy(p.home); p.rotation.set(0, 0, 0); if (p.xx) p.xx.visible = false; },
  list() { const g = this.gunList = Game.guns(), b = $('guns'); b.hidden = !g.length; b.innerHTML = [null, ...g].map((k, i) => `<span class="${k === this.gun ? 'on' : ''}">${TOUCH ? '' : '<kbd>' + i + '</kbd>'}${k ? GUNS[k].ad : 'Boş el'}</span>`).join('') + '<b id="ammo"></b>'; this.am(); },
  am() { const e = $('ammo'); if (e) e.textContent = !this.gun ? '' : this.relT > 0 ? 'dolduruluyor…' : this.ammo[this.gun] + ' / ' + GUNS[this.gun].mag; },
  arm(k, quiet) { this.gun = k; this.holder.clear(); this.relT = 0; this.spin = 0; if (k) { this.ammo[k] = this.ammo[k] || GUNS[k].mag; const g = this.guns[k] ||= heldGun(k); g.traverse(o => { o.receiveShadow = true; }); if (g.rocket) g.rocket.visible = true; this.holder.add(g); if (!quiet) Snd.reload(); } this.list(); },
  puff(w, n = 14, s = 1) { for (let i = 0; i < n; i++) this.st.add(w, V(rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1)).multiplyScalar(1.5 * s), { life: rnd(.3, .8), s0: .1 * s, s1: .34 * s, c: pick(['#ffffff', '#ffe9a8', '#dfeaf2']), a: .7, drag: 3 }); },
  off(p) { if (p.id) UI.unsay('w' + p.id); p.talk = 0; },
  /* --- tutma ve fırlatma --- */
  grab(p) { this.off(p); p.st = 'held'; this.held = p; this.setHave(null); Snd.noise(.12, { v: .5, f: 1800, type: 'bandpass' }); this.talk(p, SAY.tutuldu, { c: 'bad' }); },
  throwIt() {
    const p = this.held, d = this.cam.getWorldDirection(V()); this.held = null; Snd.noise(.35, { v: .45, f: 500, to: 2400, type: 'bandpass' });
    if (this.cam.position.z > 7.1 && d.z > .15) { p.st = 'out'; p.ot = 0; p.c.copy(p.position); this.talk(p, SAY.disari, { c: 'bad' }); Snd.noise(1, { v: .5, f: 400, to: 3000, type: 'bandpass' }); return; }
    d.y = Math.max(d.y, -.15); this.launch(p, d.multiplyScalar(7.5).add(V(0, 2.1, 0))); this.talk(p, SAY.ucan, { c: 'bad' });
  },
  launch(p, v) { this.off(p); p.st = 'fly'; p.ft = 0; p.rest = 0; p.v.copy(v); p.w.set(rnd(-7, 7), rnd(-4, 4), rnd(-5, 5)); p.c.copy(p.position).add(V(0, .8, 0)); p.c.y = Math.max(p.c.y, 1.5); p.hitSet = new Set(); },
  /* --- silah --- */
  kill(p, d, blast) {
    if (p.dead) return; this.off(p); if (this.held === p) this.held = null; p.dead = true; p.talk = 0; p.sleep = true; p.gt = 0; Snd.ouch(); Snd.tone(620, .5, { type: 'triangle', v: .14, to: 130 });
    if (!p.xx) { const B = new Builder(), m = p.p.beard ? 0 : 0; for (const s of [1, -1]) { B.add(SPH, p.p.skin, [s * .043, .168, -.112], [0, 0, 0], [.03, .027, .018], 'skin'); for (const r of [.785, -.785]) B.add(rbox(.048, .01, .006, .002), '#1a1412', [s * .043, .168, -.132 - m], [0, 0, r]); } p.xx = B.build(false); p.head.add(p.xx); } p.xx.visible = true;
    if (blast || p.st === 'fly') { if (p.st !== 'fly') this.launch(p, d); } else { p.st = 'dead'; p.tilt = (p.position.x < 0 ? -1 : 1) * rnd(.3, .5); }
  },
  ghost(p) { const w = p.head.getWorldPosition(V()); this.puff(w, 20); const g = makeGhost(); g.position.set(w.x, Math.min(.5, w.y - .9), w.z); g.rotation.y = Math.atan2(g.position.x - this.cam.position.x, g.position.z - this.cam.position.z); this.scene.add(g); const top = new T.Object3D(); top.position.y = 1.3; g.add(top); this.gh.push({ g, t: 0, x: w.x }); if (this.gh.length < 3) UI.say(top, pick(SAY.hayalet), { c: 'good', pitch: p.pitch, who: p, now: true, dy: .35 }); [784, 988, 1175, 1568].forEach((f, i) => Snd.tone(f, .5, { v: .06, at: i * .09 })); p.st = 'gone'; p.visible = false; p.back = rnd(18, 32); },
  panic() { if (this.scare > 0) return; this.scare = 3.5; const q = this.pax.filter(a => a.st === 'ok' && Math.abs(a.position.z - this.cam.position.z) < 4); if (q.length) this.talk(pick(q), SAY.korku, { c: 'bad', now: false }); },
  wallHit(o, d) { let t = 99, n = null; const f = (k, lim, nn) => { const q = (lim - o[k]) / d[k]; if (q > 0 && q < t) { t = q; n = nn; } }; if (d.x) f('x', d.x > 0 ? 1.765 : -1.765, V(-Math.sign(d.x), 0, 0)); if (d.y) f('y', d.y > 0 ? 2.38 : .006, V(0, -Math.sign(d.y), 0)); if (d.z) f('z', d.z > 0 ? 9.33 : -7.95, V(0, 0, -Math.sign(d.z))); return { p: o.clone().addScaledVector(d, t), n, t }; },
  aim(o, d, lim) { let best = null, bt = lim; const v = V(), t = (p, r, y, kind) => { p.head.getWorldPosition(v); v.y += y; v.sub(o); const a = v.dot(d); if (a < .1 || a > bt) return; if (v.addScaledVector(d, -a).length() < r + (TOUCH ? .1 : 0)) { bt = a; best = { p, kind, t: a }; } }; for (const p of this.pax) if (!p.dead && (this.free(p) || p.st === 'fly')) { t(p, .19, .13, 'pax'); t(p, .25, -.33, 'pax'); } for (const p of [this.kid, this.kap, this.sat]) { t(p, .24, .13, 'safe'); t(p, .32, -.35, 'safe'); } return best; },
  shoot(dt) {
    const k = this.gun, w = GUNS[k], g = this.guns[k]; this.cd -= dt; if (this.relT > 0) { this.relT -= dt; if (this.relT <= 0) { this.ammo[k] = w.mag; if (g.rocket) g.rocket.visible = true; this.am(); } return; }
    if (k === 'minigun') { this.spin = damp(this.spin, In.fire ? 1 : 0, 5, dt); g.spin.rotation.z += this.spin * dt * 38; if (In.fire && this.spin < .6) return; } if (!In.fire || this.cd > 0) return;
    const o = this.cam.position, d0 = this.cam.getWorldDirection(V()), safe = this.aim(o, d0, 20); if (safe && safe.kind === 'safe') { if (!(this.noT > 0)) { this.noT = 2; Snd.wrong(); this.talk(safe.p, safe.p === this.kid ? 'Bana nişan alınmaz, ben çocuğum!' : safe.p === this.kap ? 'Ben olmazsam uçağı kim uçuracak?' : 'Bana ateş edersen indirim yok!'); } return; }
    this.panic(); let n = 0; while (this.cd <= 0 && this.ammo[k] > 0 && n++ < 3) {
      this.cd += w.rate; this.ammo[k]--; if (n === 1) Snd.shot(k); this.kick = Math.min(.1, this.kick + w.kick); this.lk.pitch += w.kick * .15; const d = d0.clone(), mz = g.localToWorld(g.muzzle.clone());
      if (k === 'roket') { const r = g.rocket.clone(); g.rocket.visible = false; r.position.copy(mz); this.scene.add(r); this.rk.push({ g: r, v: d.multiplyScalar(13), l: 3 }); }
      else { d.add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(w.spr)).normalize(); const W = this.wallHit(o, d), h = this.aim(o, d, W.t); if (h && h.kind === 'pax') { const e = o.clone().addScaledVector(d, h.t - .1), p = h.p; for (let i = 0; i < 5; i++) this.st.add(e, V(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)), { life: rnd(.2, .5), s0: .07, s1: .02, c: pick(['#ffe066', '#fff']), k: 4, add: 1, drag: 2 }); p.hp -= w.dmg; p.hit = .7; p.side = d.x < 0 ? 1 : -1; if (p.hp <= 0) this.kill(p, d); else Snd.hit(); } else if (!h) { const q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), W.n); this.holes.setMatrixAt(this.hi = (this.hi + 1) % 90, new T.Matrix4().compose(W.p.clone().addScaledVector(W.n, .012), q, V(1, 1, 1))); this.holes.instanceMatrix.needsUpdate = true; for (let i = 0; i < 4; i++) this.st.add(W.p, W.n.clone().multiplyScalar(rnd(.5, 1.5)).add(V(rnd(-.6, .6), rnd(-.3, .8), rnd(-.6, .6))), { life: rnd(.2, .5), s0: .05, s1: .16, c: '#d9d6cf', a: .6, drag: 3 }); } }
      this.st.add(mz, V(), { life: .05, s0: .2, s1: .08, c: '#ffd080', k: 8, add: 1 }); this.fl.intensity = 7;
    } if (this.cd < -.1) this.cd = 0; this.am(); if (this.ammo[k] <= 0) { this.relT = w.rel; Snd.reload(); this.am(); }
  },
  blast(P) { this.st.boom(P, .13); Snd.boom(.9); this.shake = .4; this.turb = Math.max(this.turb, 1); for (const p of this.pax) { if (p.dead || !(this.free(p) || p.st === 'fly')) continue; const c = p.position.clone().add(V(0, 1, 0)).sub(P), l = c.length(); if (l < 2.1) this.kill(p, c.normalize().multiplyScalar(5).add(V(0, 3.2, 0)), true); } },
  /* --- her kare; true dönerse yolcunun olağan davranışı atlanır --- */
  tickPax(a, dt, t) {
    if (this.free(a)) return false; const w = V();
    if (a.st === 'gone') { a.back -= dt; if (a.back <= 0) { this.seat(a); a.slaps = 0; a.mkt = 0; if (a.mk) a.mk.material.opacity = 0; this.puff(a.head.getWorldPosition(w)); if (Math.abs(a.position.z - this.cam.position.z) < 4) this.talk(a, SAY.yeni, { now: false }); } return true; }
    a.tick(dt, t);
    if (a.st === 'held') { const s = Math.sin(this.lk.yaw), k = Math.cos(this.lk.yaw); a.position.set(clamp(this.cam.position.x - s * .8, -1.3, 1.3), .2 + Math.sin(t * 8) * .012, clamp(this.cam.position.z - k * .8, -7.6, 9)); a.rotation.set(Math.sin(t * 9) * .05, Math.atan2(-s, -k), Math.sin(t * 7) * .09); a.look = 0; }
    else if (a.st === 'dead') { a.gt += dt; a.rotation.z = damp(a.rotation.z, a.tilt, 7, dt); a.position.y = Math.max(0, Math.sin(Math.min(1, a.gt * 3) * 3.14)) * .07; if (a.gt > 1) this.ghost(a); }
    else if (a.st === 'out') { a.ot += dt; const q = smooth(0, .55, a.ot); a.position.lerpVectors(a.c, V(0, 2.3, 8.85), q); a.rotation.x += dt * 9; a.scale.setScalar(.98 * (1 - q * .55)); if (a.ot > .6) { a.scale.setScalar(.98); a.st = 'gone'; a.visible = false; a.back = rnd(20, 32); const g = makeChute(a.p.shirt), s = Math.random() < .5 ? -1 : 1; g.position.set(s * 9, 4.5, this.cam.position.z - 5); this.scene.add(g); this.out2.push({ g, l: 12 }); UI.toast('Paraşütü açıldı, camdan bak!', 'good'); } }
    else if (a.st === 'fly') {
      a.ft += dt; const c = a.c, v = a.v; v.y -= 9.5 * dt; c.addScaledVector(v, dt); const row = c.z > -5 && c.z < 5.1, fl = row && Math.abs(c.x) > .36 ? 1.3 : .36; let b = 0; if (c.y < fl) { if (row && fl > 1 && c.y < 1.05 && Math.abs(c.x) < .6) c.x = Math.sign(c.x) * .35; else { c.y = fl; if (v.y < 0) { b = -v.y; v.y *= -.42; v.x *= .72; v.z *= .72; a.w.multiplyScalar(.6); } } } if (c.y > 2.05) { c.y = 2.05; if (v.y > 0) v.y *= -.4; } if (Math.abs(c.x) > 1.35) { c.x = Math.sign(c.x) * 1.35; b = Math.abs(v.x); v.x *= -.5; } for (const [q, s] of [[-7.5, -1], [8.9, 1]]) if ((c.z - q) * s > 0) { c.z = q; b = Math.abs(v.z); v.z *= -.5; } if (b > 1.6) Snd.noise(.16, { v: Math.min(.7, b * .12), f: 420 });
      a.rotation.x += a.w.x * dt; a.rotation.y += a.w.y * dt; a.rotation.z += a.w.z * dt; a.position.copy(V(0, -.8, 0).applyQuaternion(a.quaternion)).add(c);
      if (v.length() > 2.2) for (const p of this.pax) if (p !== a && this.free(p) && !a.hitSet.has(p) && p.head.getWorldPosition(w).add(V(0, .1, 0)).distanceTo(c) < .5) { a.hitSet.add(p); p.hit = 1; p.dizzy = 2; p.side = v.x > 0 ? -1 : 1; Snd.slap(); this.puff(w, 6, .7); if (a.hitSet.size === 1) this.talk(p, SAY.tokat, { c: 'bad', now: false }); v.multiplyScalar(.8); }
      a.rest = v.length() < .9 ? a.rest + dt : 0; if (a.dead ? a.ft > 1.5 : a.ft > 3.4 || (a.rest > .5 && a.ft > 1.2)) { if (a.dead) this.ghost(a); else { this.puff(c); this.seat(a); this.puff(a.head.getWorldPosition(w)); a.dizzy = 4; this.talk(a, SAY.dondu, { now: false }); } }
    } return true;
  },
  tickFight(dt, t, n) { // n: bakılan hedef
    if (this.gunList.length !== Game.guns().length) this.list(); this.scare -= dt; this.noT = (this.noT || 0) - dt; const gl = [null, ...this.gunList]; if (!this.held) { gl.forEach((k, i) => { if (In.hit['Digit' + i] && k !== this.gun) this.arm(k); }); if (In.hit.KeyQ) { if (gl.length < 2) UI.toast('Önce dükkândan bir silah al!', 'bad'); else this.arm(gl[(gl.indexOf(this.gun) + 1) % gl.length]); } }
    if (In.hit.KeyR || (this.held && In.fireHit)) { if (this.held) { this.throwIt(); this.slapT = 0; this.cd = .35; } else if (n && n.a === 'pax') this.grab(n.p); else if (n && n.p) { Snd.wrong(); this.talk(n.p, n.a === 'kid' ? 'Beni değil, kemanımı dinle!' : 'Bana dokunma, işim var!'); } }
    else if (this.held) { /* eller dolu */ } else if (this.gun) this.shoot(dt); else if (In.fireHit) TOUCH ? UI.toast(gl.length < 2 ? 'Önce dükkândan bir silah al!' : 'Silah düğmesiyle silahını çek') : this.slap(n);
    this.kick = damp(this.kick, 0, 12, dt); this.fl.intensity = damp(this.fl.intensity, 0, 30, dt); const H = this.holder, k = this.gun, big = k === 'roket' || k === 'minigun'; H.visible = !!k && !this.held && this.slapT <= 0; if (k) { const r = this.relT > 0 ? Math.sin(this.relT / GUNS[k].rel * 3.14) : 0; H.position.set(big ? .22 : .17, (k === 'minigun' ? -.27 : -.16) + Math.sin(this.bob) * .006 - r * .14, (k === 'glock' ? -.42 : -.4) + this.kick); H.rotation.set(this.kick * 1.4 - r * .5, .035, 0); }
    for (const e of [...this.gh]) { e.t += dt; e.g.position.y += dt * (.25 + e.t * .22); e.g.position.x = e.x + Math.sin(e.t * 2.4) * .1; e.g.rotation.z = Math.sin(e.t * 2.4) * .12; if (e.t > 4) { this.scene.remove(e.g); this.gh.splice(this.gh.indexOf(e), 1); } }
    for (const e of [...this.out2]) { e.l -= dt; e.g.position.y -= dt * .9; e.g.position.z += dt * 1.6; e.g.rotation.z = Math.sin(t * 1.5) * .15; if (e.l < 0) { this.scene.remove(e.g); this.out2.splice(this.out2.indexOf(e), 1); } }
    for (const r of [...this.rk]) { const P = r.g.position; r.l -= dt; P.addScaledVector(r.v, dt); r.g.lookAt(P.clone().add(r.v.clone().negate())); this.st.add(P, V(rnd(-.3, .3), rnd(-.3, .3), rnd(-.3, .3)), { life: .7, s0: .08, s1: .35, c: '#e5e2dc', a: .5 }); const w = V(), hit = Math.abs(P.x) > 1.6 || P.y < .1 || P.y > 2.25 || P.z < -7.8 || P.z > 9.1 || this.pax.some(p => !p.dead && this.free(p) && (p.head.getWorldPosition(w).distanceTo(P) < .4)); if (hit || r.l < 0) { this.scene.remove(r.g); this.rk.splice(this.rk.indexOf(r), 1); this.blast(P.clone()); } }
  }
};
for (const k in Brawl) if (k !== 'hp') Cabin[k] = Brawl[k];
