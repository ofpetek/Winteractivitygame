'use strict';
// Oyuncu: yürüme, nişan, ateş, can, açlık. Yağma: binalara dağıtılan eşyalar.
const Player = {
  pos: V(0, 0, 27), vel: V(), yaw: 0, pitch: 0, hp: 100, arm: 0, food: 100, shake: 0, fl: 0, flP: 0, hurtFx: 0,
  build() {
    const c = G.cam = new T.PerspectiveCamera(74, 1, .08, 900); c.rotation.order = 'YXZ'; G.scene.add(c);
    this.torch = new T.SpotLight('#ffeccb', 0, 46, .5, .55, 1.25); this.torch.position.set(.15, -.1, .1); this.torch.target.position.set(0, -.02, -1); c.add(this.torch, this.torch.target);
    this.flash = new T.PointLight('#ffb765', 0, 26, 1.6); G.scene.add(this.flash);
    // silah katmanı
    const s = this.gs = new T.Scene(); G.gunCam = new T.PerspectiveCamera(52, 1, .01, 8); this.gH = new T.HemisphereLight(0xffffff, 0x777777, 1.4); this.gD = new T.DirectionalLight(0xffffff, 2); this.gD.position.set(-.4, 1, .6); this.gF = new T.PointLight('#ffb765', 0, 4, 1.5); this.gF.position.set(.1, 0, -1); s.add(this.gH, this.gD, this.gF); s.environment = City.env;
    this.hold = new T.Group(); s.add(this.hold); this.models = {};
    for (const k in GUNS) { const g = GUNS[k], o = new T.Group(), m = gunModel(k); o.add(m); o.gun = m; const two = g.hands === 'iki'; o.add(armModel([.14, -.3, .42], [0, -.022, .03])); const L = new T.Group(); L.add(armModel(two ? [-.34, -.3, .34] : k === 'minigun' ? [-.42, -.1, .5] : [-.42, -.36, .22], two ? [-.012, -.04, -.008] : g.fore, true)); o.add(L); o.left = L;
      const f = o.fire = new T.Group(); const mt = new T.MeshBasicMaterial({ map: this.flashTex ||= canvasTex(128, 128, x => { x.translate(64, 64); for (let i = 0; i < 9; i++) { x.rotate(.698); const g = x.createLinearGradient(0, 0, 0, -62); g.addColorStop(0, '#fff6d0'); g.addColorStop(.5, 'rgba(255,170,60,.8)'); g.addColorStop(1, 'rgba(255,90,10,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-10, 0); x.lineTo(0, -(i % 2 ? 40 : 62)); x.lineTo(10, 0); x.fill(); } }), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); mt.color.setScalar(5); const q = k === 'tabanca' || k === 'glock' ? .2 : .32; f.add(new T.Mesh(new T.PlaneGeometry(q, q), mt)); for (const r of [0, H2]) { const s2 = new T.Mesh(new T.PlaneGeometry(q * 1.5, q * .5), mt); s2.rotation.set(0, H2, 0); const w = new T.Group(); w.rotation.z = r; w.add(s2); s2.position.z = -q * .55; f.add(w); } f.position.copy(m.muzzle); f.visible = false; m.add(f); o.visible = false; this.hold.add(o); this.models[k] = o; }
  },
  reset(s) {
    Object.assign(this, { hp: 100, arm: 0, food: 100, shake: 0, cd: 0, rel: 0, aimT: 0, spin: 0, recoil: 0, rx: 0, bob: 0, sw: 0, vy: 0, ground: true, dead: false, hurtFx: 0, fl: 0, stam: 1, cur: 'tabanca', own: { tabanca: GUNS.tabanca.mag }, ammo: { m9: 0, fisek: 0, m762: 0, agir: 0, serit: 0 }, bomb: G.save.set.diff < 2 ? 2 : 0, food_n: 1, med: G.save.set.diff < 2 ? 2 : 1 }); if (s) Object.assign(this, JSON.parse(JSON.stringify(s)));
    this.pos.set(0, .15, 20.5); this.vel.set(0, 0, 0); this.yaw = Math.PI; this.pitch = 0; this.pick(this.cur, true); this.lastGroan = 0;
  },
  pack() { const o = {}; for (const k of ['hp', 'arm', 'food', 'cur', 'own', 'ammo', 'bomb', 'food_n', 'med']) o[k] = this[k]; return o; },
  pick(k, now) { if (!(k in this.own) || (k === this.cur && !now)) return; this.cur = k; this.rel = 0; this.spin = 0; this.cd = .35; this.sw = now ? 0 : 1; for (const q in this.models) this.models[q].visible = q === k; if (!now) Snd.reload(.2); HUD.guns(); },
  cycle(d) { const L = Object.keys(GUNS).filter(k => k in this.own); this.pick(L[(L.indexOf(this.cur) + d + L.length) % L.length]); },
  spare(k = this.cur) { const a = GUNS[k].ammo; return a ? this.ammo[a] : Infinity; },
  reload() { const g = GUNS[this.cur]; if (this.rel > 0 || this.own[this.cur] >= g.mag) return; if (!this.spare()) { if (!this.own[this.cur]) { UI.toast(AMMO[g.ammo].ad + ' bitti! Binalarda ara', 'bad'); } return; } this.rel = g.rel; Snd.reload(g.rel); },
  hit(d, e, push = 0) {
    if (this.dead || G.state !== 'play') return; d *= [.4, .7, 1.35][G.save.set.diff]; if (this.arm > 0) { const a = Math.min(this.arm, d * .65); this.arm -= a; d -= a; } this.hp -= d; this.hurtFx = Math.min(1, this.hurtFx + .25 + d * .025); this.shake = Math.max(this.shake, .5); Snd.ouch();
    const dx = this.pos.x - e.x, dz = this.pos.z - e.z, l = Math.hypot(dx, dz) || 1; this.vel.x += dx / l * push; this.vel.z += dz / l * push; HUD.hurtFrom(Math.atan2(-dx, -dz)); if (this.hp <= 0) { this.hp = 0; this.dead = true; Run.over(); }
  },
  eat() { if (!this.food_n) return UI.toast('Yemeğin yok. Marketlere ve lokantalara bak', 'bad'); if (this.food > 92 && this.hp > 95) return UI.toast('Karnın tok'); this.food_n--; this.food = Math.min(100, this.food + 40); this.hp = Math.min(100, this.hp + 12); Snd.eat(); HUD.items(); },
  heal() { if (!this.med) return UI.toast('İlk yardım çantan yok. Eczane ve hastaneye bak', 'bad'); if (this.hp > 97) return UI.toast('Canın zaten dolu'); this.med--; this.hp = Math.min(100, this.hp + 60); Snd.heal(); HUD.items(); },
  bombT() { if (!this.bomb) return UI.toast('El bomban yok', 'bad'); this.bomb--; const d = this.dir(); Flying.add('bomba', G.cam.position.clone().addScaledVector(d, .4), d.multiplyScalar(17).add(V(0, 3.2, 0)).add(V(this.vel.x, 0, this.vel.z))); Snd.noise(.15, { v: .2, f: 1200 }); this.sw = .7; HUD.items(); },
  dir(s = 0) { const a = rnd(6.28), r = s * Math.sqrt(Math.random()); return V(Math.cos(a) * r, Math.sin(a) * r, -1).normalize().applyEuler(G.cam.rotation); },
  shoot() {
    const k = this.cur, g = GUNS[k]; if (this.own[k] <= 0) { Snd.empty(); this.cd = .3; this.reload(); return; } this.own[k]--; this.cd = g.rate; const o = G.cam.position.clone(), aim = this.aimT, mv = Math.hypot(this.vel.x, this.vel.z), sp = g.spr * (1 - aim * (g.scope ? 1 : .6)) * (g.pel ? 1 : 1 + mv * .12) + (this.ground ? 0 : .02) + Math.min(.02, this.recoil * (g.auto ? .18 : .04)), R = this.models[k].gun;
    const mz = V(.16, -.13, -.8).applyEuler(G.cam.rotation).add(o); Run.shots++; let any = false, hd = false;
    for (let i = 0; i < (g.pel || 1); i++) {
      const d = this.dir(sp), w = Col.ray(o, d, 260), hs = Z.ray(o, d, w.t); let left = g.pierce || 1, end = w.t, n = 0;
      for (const h of hs) { if (!left--) break; const p = o.clone().addScaledVector(d, h.t), f = g.fall ? clamp(1.25 - h.t / 34, .25, 1.1) : 1; any = true; if (h.head) hd = true; Z.hurt(h.e, g.dmg * f * (h.head ? 2.8 : 1) * (n++ ? .75 : 1), d, { head: h.head, push: g.push || 1.1, gun: k }); if (!g.pel || i % 3 === 0) { FX.goo(p, 4, 2); } Snd.splat(.16 / (1 + h.t * .05), Z.pan(h.e)); if (!left) end = h.t; }
      if (end === w.t && w.any) { const p = o.clone().addScaledVector(d, w.t); if (!g.pel || i % 2 === 0) FX.dust(p, w.n); if (w.t < 60) Trail.hole(p, w.n); } if (!g.pel || i < 5) Trail.add(mz, o.clone().addScaledVector(d, Math.min(end, 120)), g.scope ? 2 : 1);
    }
    if (any) { HUD.hit(hd); Snd.hit(); Run.hits++; } Snd.shot(k); this.recoil = Math.min(1.4, this.recoil + (g.auto ? .3 : 1)); this.rx += g.kick * (aim > .5 ? .7 : 1); this.pitch = Math.min(1.5, this.pitch + g.kick * .42); this.yaw += rnd(-.4, .4) * g.kick * .6; this.shake = Math.max(this.shake, g.kick * 2.2);
    R.parent.fire.visible = true; R.parent.fire.rotation.z = rnd(6.28); this.fireT = .045; this.flash.color.set('#ffb765'); this.flash.position.copy(mz); this.fl = .06; this.flP = 60; Z.noise(o.x, o.z, 55); HUD.ammo();
  },
  update(dt) {
    const g = GUNS[this.cur], p = this.pos, aimWant = In.aim && this.rel <= 0 && !this.dead; this.aimT = damp(this.aimT, aimWant ? 1 : 0, 13, dt); const fov = lerp(this.run ? 79 : 74, g.fov, this.aimT), sens = G.save.set.sens * fov / 74;
    this.yaw -= In.dx * .0022 * sens + In.edge * dt * 1.9; this.pitch = clamp(this.pitch - In.dy * .0022 * sens, -1.45, 1.5);
    /* yürüme */
    let x = In.x, z = In.y; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } const want = (In.k.ShiftLeft || In.k.ShiftRight || (TOUCH && In.jy < -.93)) && z < -.3 && !aimWant && !In.fire; this.run = want && this.stam > .02 && l > .3; this.stam = clamp(this.stam + dt * (this.run ? -.13 : .2), 0, 1); if (want && this.stam <= .02) this.stam = -.25;
    const sp = (this.run ? 7.1 : 4.5) * (g.slow || 1) * (aimWant ? .6 : 1) * (this.food <= 0 ? .75 : 1), s = Math.sin(this.yaw), c = Math.cos(this.yaw), vx = (x * c + z * s) * sp, vz = (-x * s + z * c) * sp, k = this.ground ? 11 : 3; this.vel.x = damp(this.vel.x, vx, k, dt); this.vel.z = damp(this.vel.z, vz, k, dt);
    if (this.ground && (In.hit.Space)) { this.vy = 5.5; this.ground = false; Snd.step(true); } this.vy -= 14.5 * dt;
    const step = this.ground ? .42 : .12, nx = p.x + this.vel.x * dt, nz = p.z + this.vel.z * dt; p.x = nx; p.z = nz; const r = .34;
    for (let it = 0; it < 2; it++) for (const b of Col.around(p.x, p.z, r + .1)) { if (b.y1 <= p.y + step || b.y0 >= p.y + 1.72) continue; const qx = clamp(p.x, b.x0, b.x1), qz = clamp(p.z, b.z0, b.z1), dx = p.x - qx, dz = p.z - qz, d = dx * dx + dz * dz; if (d >= r * r) continue; if (d > 1e-9) { const q = Math.sqrt(d); p.x = qx + dx / q * r; p.z = qz + dz / q * r; } else { const a = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((m, n) => m[0] - n[0])[0]; p.x += a[1] * (a[0] + r); p.z += a[2] * (a[0] + r); } }
    let gy = Col.slab(p.x, p.z), ce = 99; for (const b of Col.around(p.x, p.z, .24)) { if (p.x < b.x0 - .22 || p.x > b.x1 + .22 || p.z < b.z0 - .22 || p.z > b.z1 + .22) continue; if (b.y1 <= p.y + step && b.y1 > gy) gy = b.y1; if (b.y0 > p.y + 1.2 && b.y0 < ce) ce = b.y0; }
    p.y += this.vy * dt; if (p.y + 1.78 > ce && this.vy > 0) { this.vy = 0; p.y = Math.min(p.y, ce - 1.78); } if (p.y <= gy || (this.ground && p.y - gy < .42 && this.vy <= 0)) { if (!this.ground && this.vy < -5) { Snd.step(true); this.shake = Math.max(this.shake, .25); } p.y = p.y < gy ? Math.min(gy, p.y + 7 * dt + .02) : Math.max(gy, p.y - 7 * dt); if (Math.abs(p.y - gy) < .03) p.y = gy; this.vy = 0; this.ground = true; } else this.ground = false;
    const v = Math.hypot(this.vel.x, this.vel.z), b0 = Math.floor(this.bob / Math.PI); if (this.ground) this.bob += v * dt * 1.75; if (Math.floor(this.bob / Math.PI) !== b0 && v > 1) { Snd.step(this.run, p.y > .16); if (this.run) Z.noise(p.x, p.z, 11); }
    /* silah */
    for (let i = 1; i < 7; i++) if (In.hit['Digit' + i]) this.pick(Object.keys(GUNS)[i - 1]); if (In.wheel) this.cycle(In.wheel > 0 ? 1 : -1); if (In.hit.KeyQ) this.cycle(1); if (In.hit.KeyR) this.reload(); if (In.hit.KeyF) this.eat(); if (In.hit.KeyH) this.heal(); if (In.hit.KeyG) this.bombT(); if (In.hit.Aim) In.aim = !In.aim;
    this.cd = Math.max(0, this.cd - dt); const own = this.own[this.cur];
    if (this.rel > 0) { this.rel -= dt; if (this.rel <= 0) { const n = Math.min(g.mag - own, this.spare()); this.own[this.cur] += n; if (g.ammo) this.ammo[g.ammo] -= n; HUD.ammo(); } }
    const trig = g.auto ? In.fire : In.fireHit || (TOUCH && In.fire); if (g.spin) { this.spin = clamp(this.spin + dt / g.spin * (In.fire && own > 0 && this.rel <= 0 ? 1 : -1.2), 0, 1); const o = this.models.minigun.gun.spin; o.rotation.z += this.spin * dt * 34; this.wh = (this.wh || 0) - dt; if (this.spin > .15 && this.wh < 0) { this.wh = .09; Snd.tone(120 + this.spin * 190, .12, { type: 'sawtooth', v: .05 }); } }
    if (trig && this.rel <= 0 && (!g.spin || this.spin >= 1)) { let n = 0; while (this.cd <= 0 && n++ < 3) { this.shoot(); if (!g.auto || this.own[this.cur] <= 0) break; if (this.cd > dt) break; } } if (own <= 0 && this.rel <= 0 && this.cd <= 0 && this.spare()) this.reload();
    /* açlık ve can */
    this.food = Math.max(0, this.food - dt * (this.run ? .28 : .18)); if (this.food <= 0) { this.hp -= dt * .8; if (this.hp <= 0) { this.hp = 0; this.dead = true; Run.over('Açlıktan bayıldın'); } } else if (this.food > 45 && this.hp < 100) this.hp = Math.min(100, this.hp + dt * .55); if (this.hp < 30) { this.bt = (this.bt || 0) - dt; if (this.bt < 0) { this.bt = .95; Snd.beat(); } }
    this.view(dt, fov, v);
  },
  view(dt, fov, v) {
    const c = G.cam, g = GUNS[this.cur], o = this.models[this.cur], p = this.pos; this.shake = damp(this.shake, 0, 6, dt); const sh = CALM ? this.shake * .25 : this.shake, b = this.ground ? Math.min(1, v / 5) * (1 - this.aimT * .75) : 0;
    this.eye = this.eye === undefined || Math.abs(this.eye - p.y) > 1.5 ? p.y : damp(this.eye, p.y, 16, dt); c.position.set(p.x + Math.cos(this.yaw) * Math.cos(this.bob) * .025 * b, this.eye + 1.64 + Math.abs(Math.sin(this.bob)) * .045 * b, p.z); c.rotation.set(this.pitch + rnd(-.02, .02) * sh, this.yaw + rnd(-.02, .02) * sh, rnd(-.015, .015) * sh); if (Math.abs(c.fov - fov) > .02) { c.fov = fov; c.updateProjectionMatrix(); }
    this.recoil = damp(this.recoil, 0, 9, dt); this.rx = damp(this.rx, 0, 10, dt); this.sw = Math.max(0, this.sw - dt * 3.4); const a = smooth(0, 1, this.aimT), re = this.rel > 0 ? Math.sin(clamp(1 - this.rel / g.rel, 0, 1) * Math.PI) : 0; this.lx = damp(this.lx || 0, clamp(In.dx * -.0009, -.05, .05), 10, dt); this.ly = damp(this.ly || 0, clamp(In.dy * .0009, -.05, .05), 10, dt);
    const q = [0, 1, 2].map(i => lerp(g.pos[i], g.ads[i], a)); o.position.set(q[0] + Math.cos(this.bob) * .012 * b + this.lx * (1 - a), q[1] + Math.abs(Math.sin(this.bob)) * -.014 * b - re * .13 - this.sw * .3 + this.ly * (1 - a) + Math.sin(G.time * 1.6) * .0025, q[2] + this.rx * .9 + re * .05); o.rotation.set(this.rx * 1.4 * (1 - a * .6) + re * .55 - this.sw * .7, (1 - a) * .035 + this.lx * 2, re * -.45 + (this.run ? .12 * b : 0)); if (this.run) { o.rotation.y += .35 * b; o.position.y -= .03 * b; }
    if (o.gun.pump) { const t = this.cd > 0 && g.rate - this.cd > .25 ? Math.sin(clamp((g.rate - this.cd - .25) / .45, 0, 1) * Math.PI) : 0; o.gun.pump.position.z = t * .1; o.left.position.z = t * .1; } else o.left.position.set(0, -re * .14, re * .1);
    if ((this.fireT -= dt) < 0) o.fire.visible = false; this.fl = Math.max(0, this.fl - dt); this.flash.intensity = this.fl > 0 ? this.flP : 0; this.gF.intensity = o.fire.visible ? 3 : 0; $('scope').hidden = !(g.scope && a > .82); this.hold.visible = !(g.scope && a > .82) && !this.dead;
    this.hurtFx = damp(this.hurtFx, this.hp < 30 ? .35 : 0, 2, dt); const ins = this.inside = p.y > .155 && City.doors.some(d => Math.abs(d.x - p.x) < d.w / 2 && Math.abs(d.z - p.z) < d.d / 2), dk = Math.max(City.nt, ins ? .55 : 0, smooth(.8, 1.2, City.n || 0) * .6); this.torch.intensity = damp(this.torch.intensity, dk > .3 ? 62 * dk : 0, 6, dt); this.in = damp(this.in || 0, ins ? 1 : 0, 4, dt); const H = City.hemi, L = City.sun; this.gH.color.copy(H.color); this.gH.groundColor.copy(H.groundColor); this.gH.intensity = H.intensity * lerp(1.3, .55, this.in) + this.torch.intensity * .006; this.gD.color.copy(L.color); this.gD.intensity = L.intensity * lerp(.75, .12, this.in); this.gD.position.copy(City.dome.material.uniforms.sd.value).applyQuaternion(c.quaternion.clone().invert()); G.exI = lerp(1, lerp(1.45, 1.1, City.nt), this.in);
  }
};

/* ---------- Yağma ---------- */
const FOODS = [['konserve', 'Konserve', 1], ['su', 'Su ve bisküvi', 1], ['ekmek', 'Ekmek', 1]];
const Loot = {
  L: [], mats: {},
  model(t) {
    if (this.mats[t]) return this.mats[t].clone(); const B = new Builder(), L = (c, p, s, m = 'mat', r) => B.add(BOX, c, p, r || [0, 0, 0], s, m); let g;
    if (GUNS[t]) { g = gunModel(t); if (g.fire) g.fire = null; const w = new T.Group(); g.rotation.z = H2; g.position.set(0, .03, .05); g.scale.setScalar(1.15); w.add(g); g = w; }
    else if (AMMO[t]) { const a = AMMO[t]; B.add(rbox(.26, .15, .17, .012), t === 'serit' ? '#4d5938' : a.c, [0, .075, 0], [0, 0, 0], 1, 'mat'); L('#e8e0c8', [0, .08, .087], [.18, .07, .003]); L('#2a2a26', [0, .152, 0], [.24, .006, .15]); for (let i = 0; i < 5; i++) { B.add(cyl(.012, .012, .05, 10), '#c99b3a', [-.08 + i * .04, .17, .02], [0, 0, 0], 1, 'metal'); B.add(new T.ConeGeometry(.011, .025, 10), t === 'fisek' ? '#b0281c' : '#b0602c', [-.08 + i * .04, .207, .02], [0, 0, 0], 1, 'metal'); } }
    else if (t === 'konserve') { for (const [x, z, c] of [[-.07, 0, '#b0392a'], [.06, .03, '#c99a30'], [0, -.1, '#4f7a3c']]) { B.add(cyl(.05, .05, .12, 18), c, [x, .06, z], [0, 0, 0], 1, 'gloss'); for (const y of [.002, .118]) B.add(cyl(.052, .052, .008, 18), '#c9ccc9', [x, y, z], [0, 0, 0], 1, 'metal'); B.add(cyl(.0505, .0505, .04, 18), '#efe6cf', [x, .06, z], [0, 0, 0], 1, 'mat'); } }
    else if (t === 'su') { B.add(cyl(.045, .045, .2, 16), '#6fb2d0', [-.05, .1, 0], [0, 0, 0], 1, 'gloss'); B.add(cyl(.018, .04, .05, 16), '#8cc6de', [-.05, .225, 0], [0, 0, 0], 1, 'gloss'); B.add(cyl(.02, .02, .025, 12), '#2b5f9a', [-.05, .26, 0]); B.add(cyl(.046, .046, .06, 16), '#f0f0ea', [-.05, .12, 0]); B.add(rbox(.1, .05, .18, .012), '#a8572c', [.09, .025, 0]); }
    else if (t === 'ekmek') { B.add(SPH, '#b9783a', [0, .055, 0], [0, .3, 0], [.18, .065, .085], 'soft'); for (let i = -1; i < 2; i++) B.add(SPH, '#dba763', [i * .08, .105, 0], [0, .7, 0], [.045, .015, .016], 'soft'); }
    else if (t === 'ilac') { B.add(rbox(.3, .2, .13, .03), '#e9e5da', [0, .1, 0], [0, 0, 0], 1, 'mat'); for (const s of [[.1, .034], [.034, .1]]) L('#c22a20', [0, .1, .067], [...s, .004]); B.add(new T.TorusGeometry(.04, .009, 8, 16, Math.PI), '#444', [0, .2, 0]); }
    else if (t === 'yelek') { B.add(body([[0, .16, .09], [.12, .17, .1], [.26, .17, .1], [.34, .1, .08]], 18), '#2f3b33', [0, 0, 0], [0, 0, 0], 1, 'soft'); for (let i = 0; i < 3; i++) B.add(rbox(.08, .08, .04, .01), '#232d26', [-.095 + i * .095, .1, .105], [0, 0, 0], 1, 'soft'); }
    else if (t === 'bomba') { for (const x of [-.06, .06]) { B.add(SPH, '#46532f', [x, .065, 0], [0, 0, 0], [.05, .065, .05], 'mat'); B.add(cyl(.018, .018, .04, 10), '#888', [x, .14, 0], [0, 0, 0], 1, 'metal'); B.add(BOX, '#aaa', [x + .03, .12, 0], [0, 0, .2], [.012, .08, .016], 'metal'); } }
    g ||= B.build(false); const w = new T.Group(); w.add(g); this.mats[t] = w; return w.clone();
  },
  name: t => GUNS[t]?.ad || AMMO[t]?.ad || { konserve: 'Konserve', su: 'Su ve bisküvi', ekmek: 'Ekmek', ilac: 'İlk yardım çantası', yelek: 'Çelik yelek', bomba: 'El bombası' }[t],
  W: {
    market: 'konserve konserve su su ekmek m9 fisek', eczane: 'ilac ilac ilac su', hastane: 'ilac ilac su yelek m9', okul: 'su konserve m9 m762 ilac', ev: 'konserve su ekmek m9 fisek ilac', lokanta: 'ekmek ekmek konserve su fisek', karakol: 'm9 m762 m762 yelek bomba fisek', av: 'fisek fisek agir agir bomba', depo: 'm762 serit serit agir bomba yelek', avm: 'konserve su yelek m9 m762 bomba ekmek'
  },
  clear() { for (const o of this.L) G.scene.remove(o.g); this.L = []; },
  put(t, x, y, z, b) { const g = this.model(t); g.position.set(x, y, z); g.rotation.y = rnd(6.28); G.scene.add(g); if (!this.ring) { this.ring = new T.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, map: canvasTex(8, 64, (x, w, h) => { const q = x.createLinearGradient(0, h, 0, 0); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, w, h); }) }); this.ringG = this.ring.clone(); this.ringG.color.set('#ff5a30').multiplyScalar(.9); } const c = new T.Mesh(this.cg ||= cyl(.17, .2, .55, 18, true), GUNS[t] ? this.ringG : this.ring); c.position.y = .27 * (GUNS[t] ? 3.4 : 1); if (GUNS[t]) c.scale.set(2, 3.4, 2); g.add(c); const o = { t, g, b, x, y, z }; this.L.push(o); return o; },
  // Gün başında dağıt. Her silahtan en az bir tane mutlaka vardır, güçlüler daha uzaktadır.
  fill(first) {
    this.clear(); const D = City.doors.slice().sort((a, b) => Math.hypot(a.x, a.z - 20) - Math.hypot(b.x, b.z - 20)), used = new Set(), at = b => { const S = shuffle(b.spots.slice()); for (const s of S) { const k = s.join(); if (!used.has(k)) { used.add(k); return s; } } const c = pick(b.rooms); return [c[0] + rnd(-.8, .8), .18, c[1] + rnd(-.8, .8)]; };
    const give = (t, list) => { const b = pick(list), s = at(b); this.put(t, ...s, b); return b; }, N = D.length, rg = (a, b) => D.slice(Math.floor(N * a), Math.max(Math.floor(N * a) + 1, Math.floor(N * b))), of = (...k) => D.filter(b => k.includes(b.enter));
    if (!('glock' in Player.own)) { const b = D[0], s = at(b); this.put('glock', ...s, b); this.put('m9', ...at(b), b); } if (!('pompali' in Player.own)) { const b = give('pompali', rg(.08, .3)); this.put('fisek', ...at(b), b); } if (!('ak47' in Player.own)) { const b = give('ak47', of('karakol')); this.put('m762', ...at(b), b); give('ak47', rg(.3, .6)); } if (!('sniper' in Player.own)) { const b = give('sniper', rg(.5, 1).filter(b => ['ev', 'av', 'okul', 'avm'].includes(b.enter))); this.put('agir', ...at(b), b); } if (!('minigun' in Player.own)) { const b = D.find(b => b.name === 'ASKERİ DEPO'); this.put('minigun', ...at(b), b); this.put('serit', ...at(b), b); this.put('serit', ...at(b), b); }
    for (const b of D) { const n = b.w > 20 && b.d > 20 ? 9 : b.w + b.d > 40 ? 5 : 3; for (let i = 0; i < n; i++) { if (Math.random() > (first ? .95 : .7)) continue; this.put(pick(this.W[b.enter].split(' ')), ...at(b), b); } }
  },
  take(o) {
    const P = Player, t = o.t; G.scene.remove(o.g); this.L.splice(this.L.indexOf(o), 1); let m = this.name(t);
    if (GUNS[t]) { const a = GUNS[t]; if (t in P.own) { P.ammo[a.ammo] += a.mag; m = a.ad + ': +' + a.mag + ' mermi'; Snd.take(); } else { P.own[t] = a.mag; P.ammo[a.ammo] += a.mag; P.pick(t); Snd.gun(); m = a.ad + ' buldun!'; } }
    else if (AMMO[t]) { P.ammo[t] += AMMO[t].n; m = '+' + AMMO[t].n + ' ' + AMMO[t].ad; Snd.take(); } else { if (t === 'ilac') P.med++; else if (t === 'bomba') { P.bomb += 2; m = '+2 el bombası'; } else if (t === 'yelek') P.arm = 100; else P.food_n++; Snd.take(); }
    UI.toast(m, GUNS[t] ? 'gun' : 'good'); Run.loot++; HUD.guns(); HUD.items(); HUD.ammo();
  },
  update(dt, t) {
    const p = Player.pos, c = G.cam.position, f = G.cam.getWorldDirection(V()); let best = null, bs = .55; for (const o of this.L) { const d = Math.hypot(o.x - p.x, o.z - p.z); o.g.visible = d < 46; if (!o.g.visible) continue; if (d < 2.6 && Math.abs(o.y - p.y) < 2.2) { const q = V(o.x - c.x, o.y + .1 - c.y, o.z - c.z).normalize().dot(f) + (d < 1.1 ? .25 : 0); if (q > bs) { bs = q; best = o; } } }
    if (this.ring) { this.ring.opacity = .32 + Math.sin(t * 3) * .1; this.ringG.opacity = .2 + Math.sin(t * 4) * .07; } UI.prompt(best ? this.name(best.t) + ' al' : ''); if (best && In.hit.KeyE) this.take(best);
  }
};
