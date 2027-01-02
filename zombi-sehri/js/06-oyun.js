'use strict';
// Oyun akışı: gündüz yağma, gece baskını, göstergeler, harita, menüler ve ana döngü.
const fmt = n => Math.round(n).toLocaleString('tr-TR');
const UI = {
  toast(t, c = '') { const b = $('toasts'); if (b.lastChild && b.lastChild.textContent === t) return; const d = document.createElement('div'); d.className = 'toast ' + c; d.textContent = t; b.append(d); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => d.remove(), c === 'gun' ? 4200 : 2600); },
  big(a, b) { const e = $('big'); $('bigA').textContent = a; $('bigB').textContent = b; e.hidden = false; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); clearTimeout(this.bt); this.bt = setTimeout(() => e.hidden = true, 4200); },
  prompt(t) { const p = $('prompt'); p.hidden = !t; $('tTake').hidden = !t; if (t && p.dataset.t !== t) { p.dataset.t = t; $('promptT').textContent = t; } },
  show(id) { for (const k of ['menu', 'pause', 'over']) $(k).hidden = k !== id; $('hud').hidden = !!id; if (id) $('toasts').textContent = ''; $('touch').hidden = !TOUCH || !!id; },
  pause() { if (G.state !== 'play' || G.paused) return; G.paused = true; In.clear(); In.free(); this.show('pause'); $('bNight').hidden = Run.phase !== 'gun'; },
  resume() { G.paused = false; In.clear(); this.show(null); In.lock(); },
  menu() {
    G.state = 'menu'; G.paused = true; In.free(); this.show('menu'); const r = G.save.run; $('bGo').textContent = r ? r.day + '. günden devam et' : 'Oyuna başla'; $('bNew').hidden = !r; $('best').textContent = G.save.best ? `Rekorun: ${G.save.best} gece, ${fmt(G.save.bestKill)} zombi` : 'Henüz rekor yok. İlk geceyi atlatabilecek misin?';
    Z.all = []; Flying.clear(); Loot.clear(); Player.hold.visible = false; Player.torch.intensity = 0; City.nt = 0; const r2 = seeded(4); for (let i = 0; i < 60; i++) { const e = Z.spawn(pick(['yuruyen', 'kadin', 'yuruyen', 'kosucu', 'sisko']), 25 + (r2() - .5) * 15, 36 - r2() * 74); e.ch = .2 + r2() * .8; e.w = .45 + r2() * .3; e.yaw = Math.PI + (r2() - .5) * .5; e.m = .5 + r2() * .6; } const d = Z.spawn('dev', 21.5, 4); d.yaw = Math.PI + .06; d.ch = .5; d.w = .5; d.m = .0; d.dev = 1;
  },
  menuTick(dt) { const t = G.time, c = G.cam, por = innerHeight > innerWidth; if (c.fov !== (por ? 62 : 44)) { c.fov = por ? 62 : 44; c.updateProjectionMatrix(); } c.position.set(25 + (CALM ? 0 : Math.sin(t * .11) * 1.1), 1.75, 47); c.rotation.set(.075, por ? 0 : .09, 0); City.light(.86, 25, 12); for (const e of Z.all) { e.ph += dt * (1.3 + e.m * 1.9); if (!e.dev) { e.z += e.m * dt; if (e.z > 41) e.z = -38; } } Player.pos.set(25, 0, 40); }
};
const HUD = {
  hit(h) { const c = $('cross'); c.classList.remove('hit', 'head'); void c.offsetWidth; c.classList.add(h ? 'head' : 'hit'); clearTimeout(this.t); this.t = setTimeout(() => c.classList.remove('hit', 'head'), 120); },
  hurtFrom(a) { const d = document.createElement('i'); d.style.transform = `rotate(${Player.yaw - a}rad)`; $('dirs').append(d); setTimeout(() => d.remove(), 900); },
  ammo() { const P = Player, g = GUNS[P.cur], s = P.spare(); $('mag').textContent = P.own[P.cur]; $('spare').textContent = s === Infinity ? '/ ∞' : '/ ' + s; $('mag').classList.toggle('low', P.own[P.cur] <= g.mag * .25); },
  guns() { const P = Player; $('gunN').textContent = GUNS[P.cur].ad; $('slots').innerHTML = Object.keys(GUNS).map((k, i) => k in P.own ? `<button data-gun="${k}" class="${k === P.cur ? 'on' : ''}"><b>${i + 1}</b>${{ tabanca: 'Tabanca', glock: 'Glock 17', pompali: 'Pompalı', ak47: 'AK-47', sniper: 'Sniper', minigun: 'Minigun' }[k]}</button>` : '').join(''); this.ammo(); },
  items() { const P = Player; for (const [k, n] of [['nF', P.food_n], ['nH', P.med], ['nG', P.bomb]]) document.querySelectorAll('.' + k).forEach(e => e.textContent = n); },
  bars() { const P = Player, set = (id, v) => { const e = $(id); e.style.setProperty('--v', clamp(v, 0, 100) + '%'); e.classList.toggle('low', v < 28); }; set('hp', P.hp); set('food', P.food); set('arm', P.arm); $('arm').hidden = P.arm <= 0; $('hpN').textContent = Math.ceil(P.hp); $('foodN').textContent = Math.ceil(P.food); },
  tick(dt) {
    this.n = (this.n || 0) - dt; if (this.n > 0) return; this.n = .1; this.bars(); const R = Run; $('dayN').textContent = R.day + (R.phase === 'gece' ? '. gece' : '. gün');
    if (R.phase === 'gece') { $('info').textContent = `${R.left()} zombi kaldı`; $('time').style.setProperty('--v', 100 * (1 - R.left() / R.total) + '%'); } else { const s = Math.ceil(R.t); $('info').textContent = `Baskına ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('time').style.setProperty('--v', 100 * R.t / R.len + '%'); } $('time').classList.toggle('night', R.phase === 'gece');
    const b = Z.all.find(e => e.kind === 'dev' && !e.dead); $('boss').hidden = !b; if (b) $('boss').style.setProperty('--v', 100 * b.hp / b.max + '%'); this.map();
  },
  // Küçük harita: bakılan yön hep yukarıda
  base() { const c = this.bc = document.createElement('canvas'); c.width = c.height = 1080; const x = c.getContext('2d'), k = 4, o = 135; x.fillStyle = '#35373a'; x.fillRect(0, 0, 1080, 1080); x.fillStyle = '#4b4b49'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) x.fillRect(((i - 2) * 50 - 18 + o) * k, ((j - 2) * 50 - 18 + o) * k, 144, 144); x.fillStyle = '#4c5a3c'; x.fillRect((-50 - 15 + o) * k, (50 - 15 + o) * k, 120, 120); for (const l of City.lots) { x.fillStyle = l.enter ? '#a39a86' : '#6d6a64'; x.fillRect((l.x - l.w / 2 + o) * k, (l.z - l.d / 2 + o) * k, l.w * k, l.d * k); } x.fillStyle = '#f1e9d6'; for (const l of City.doors) { x.beginPath(); x.arc((l.door[0] + o) * k, (l.door[1] + o) * k, 6, 0, 7); x.fill(); } },
  map() { const c = $('map'), x = c.getContext('2d'), S = 320, s = 2.5, P = Player.pos; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#1d1f21'; x.fillRect(0, 0, S, S); x.translate(S / 2, S * .58); x.rotate(Player.yaw); x.scale(s, s); x.drawImage(this.bc, -135 - P.x, -135 - P.z, 270, 270);
    const has = new Map(); for (const o of Loot.L) if (o.b) has.set(o.b, (has.get(o.b) || 0) + (GUNS[o.t] ? 100 : 1)); for (const [b, n] of has) { x.fillStyle = n >= 100 ? '#ff7a3c' : '#e5c15a'; x.beginPath(); x.arc(b.x - P.x, b.z - P.z, n >= 100 ? 3.4 : 2.3, 0, 7); x.fill(); } for (const e of Z.all) { if (e.dead) continue; x.fillStyle = '#e8352a'; x.beginPath(); x.arc(e.x - P.x, e.z - P.z, e.kind === 'dev' ? 3.6 : 1.3, 0, 7); x.fill(); }
    x.setTransform(1, 0, 0, 1, S / 2, S * .58); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -13); x.lineTo(9, 9); x.lineTo(0, 4); x.lineTo(-9, 9); x.fill(); }
};
const Run = {
  day: 1, phase: 'gun', kills: 0, heads: 0, shots: 0, hits: 0, loot: 0,
  start(load) {
    const s = load && G.save.run; if (!s) { G.save.run = null; G.store(); } Object.assign(this, { day: s ? s.day : 1, kills: s ? s.kills : 0, heads: s ? s.heads : 0, shots: 0, hits: 0, loot: 0 }); G.run = this; Z.all = []; Flying.clear(); Player.reset(s && s.P); Player.hold.visible = true; Flow.run(Player.pos.x, Player.pos.z); this.sky = 0; this.dawn(!s, true); HUD.guns(); HUD.items(); HUD.bars(); G.state = 'play'; G.paused = false; In.clear(); UI.show(null); In.lock(); Player.update(.001);
    UI.big(this.day + '. gün', s ? 'Hava kararmadan hazırlan' : 'Binalara gir, silah ve yemek topla'); if (!s) setTimeout(() => G.state === 'play' && UI.toast('Haritadaki noktalar: turuncu silah, sarı eşya'), 4500);
  },
  dawn(first, quiet) { this.phase = 'gun'; this.len = this.day === 1 ? 100 : 85; this.t = this.len; Loot.fill(first); this.warn = false; if (!quiet) { G.save.run = { day: this.day, kills: this.kills, heads: this.heads, P: Player.pack() }; G.store(); } for (let i = 0; i < 9; i++) this.wander(20, 75); },
  wander(a, b) { const q = Z.place(a, b); if (q) Z.spawn(Math.random() < .08 * Math.min(this.day, 4) ? 'kosucu' : pick(['yuruyen', 'kadin']), ...q); },
  night() {
    this.phase = 'gece'; const D = [.65, 1, 1.25][G.save.set.diff]; this.total = Math.round((30 + this.day * 22) * D); this.toSpawn = this.total; this.devs = Math.min(4, Math.floor(this.day / 2)); this.total += this.devs; this.base = this.kills0 = 0; this.sp = 1.5; this.wave = 0; for (const e of Z.all) e.agg = true; this.total += Z.alive(); Snd.siren(); UI.big(this.day + '. gece', this.devs ? 'Baskın başladı. Yer sarsılıyor, dev geliyor!' : 'Baskın başladı. Sabaha kadar dayan!');
  },
  left() { return this.toSpawn + this.devs + Z.alive(); },
  kill(e, o) { this.kills++; if (o.head) this.heads++; if (G.state === 'play' && this.phase === 'gece' && Math.random() < (e.kind === 'dev' ? 1 : .07)) { const L = Object.keys(Player.own).map(k => GUNS[k].ammo).filter(Boolean); const t = e.kind === 'dev' ? 'ilac' : L.length ? pick(L) : 'konserve'; if (Col.free(e.x, e.z)) Loot.put(t, e.x, Col.slab(e.x, e.z) + .02, e.z, null); } },
  kind() { const r = Math.random(), d = this.day; return r < Math.min(.34, .05 * d) ? 'kosucu' : r < Math.min(.34, .05 * d) + Math.min(.13, .025 * d) ? 'sisko' : r < .7 ? 'yuruyen' : 'kadin'; },
  update(dt) {
    if (this.phase === 'gun') {
      this.t -= dt; this.sky = damp(this.sky, smooth(36, 4, this.t) * 1, 1.2, dt); if (this.t < 20 && !this.warn) { this.warn = true; UI.big('Hava kararıyor', 'Şarjörünü doldur, sırtını duvara ver'); Snd.beat(); } if ((this.wt = (this.wt || 0) - dt) < 0) { this.wt = 2.5; if (Z.alive() < 9 + this.day * 2) this.wander(30, 75); } if (this.t <= 0) this.night();
    } else {
      this.sky = Math.min(2, this.sky + dt * .14); this.sp -= dt; const cap = Math.min(Z.max, 34 + this.day * 22); if (this.sp < 0 && this.toSpawn > 0 && Z.alive() < cap) { this.sp = rnd(1.4, 3); const n = Math.min(this.toSpawn, Math.round(rnd(3, 6 + this.day * 1.5)), cap - Z.alive()), c = Z.place(24, 50); if (c) for (let i = 0; i < n; i++) { const x = c[0] + rnd(-3.5, 3.5), z = c[1] + rnd(-3.5, 3.5); if (!Col.free(x, z)) continue; Z.spawn(this.kind(), x, z, { rise: 1, agg: 1 }); this.toSpawn--; } }
      if (this.devs > 0 && this.toSpawn < this.total * .55) { const q = Z.place(26, 55, true, false); if (q) { this.devs--; Z.spawn('dev', ...q, { rise: 1, agg: 1 }); Snd.roar(); Player.shake = 1.2; UI.big('Dev zombi', 'Kafasına nişan al, taşlarından kaç'); } }
      // son kalanlar uzakta takılırsa yakına getir
      if (this.left() <= 7) { this.far = (this.far || 0) + dt; if (this.far > 7) { this.far = 0; for (const e of Z.all) if (!e.dead && Math.hypot(e.x - Player.pos.x, e.z - Player.pos.z) > 32) { const q = Z.place(18, 30, e.kind === 'dev'); if (q) { e.x = q[0]; e.z = q[1]; } } } }
      if (this.left() <= 0) { this.day++; G.save.best = Math.max(G.save.best, this.day - 1); G.save.bestKill = Math.max(G.save.bestKill, this.kills); Snd.dawn(); Player.hp = Math.min(100, Player.hp + 35); this.dawn(); UI.big('Sabah oldu', (this.day - 1) + '. geceyi atlattın. Binalarda yeni eşyalar var'); }
    }
    City.light(this.sky, Player.pos.x, Player.pos.z); Snd.mood(clamp(this.sky - .6, 0, 1));
  },
  over(why) { G.state = 'over'; G.paused = true; In.free(); In.clear(); Snd.roar(); const n = this.day - 1, rec = n > G.save.best || this.kills > G.save.bestKill; G.save.best = Math.max(G.save.best, n); G.save.bestKill = Math.max(G.save.bestKill, this.kills); G.store(); setTimeout(() => { UI.show('over'); $('ovT').textContent = why || 'Zombiler seni yakaladı'; $('ovL').innerHTML = [[n, 'gece dayandın'], [fmt(this.kills), 'zombi vurdun'], [fmt(this.heads), 'kafadan isabet'], [fmt(this.loot), 'eşya topladın']].map(a => `<li><b>${a[0]}</b>${a[1]}</li>`).join(''); $('ovR').hidden = !rec; const r = G.save.run; $('bRetry').textContent = r ? r.day + '. günün sabahından devam et' : 'Yeniden dene'; $('bFresh').hidden = !r; }, 900); }
};
const Game = {
  async init() {
    const load = t => { $('load').textContent = t; return new Promise(r => setTimeout(r, 30)); };
    try { await load('Şehir kuruluyor…'); Gfx.init(); } catch (e) { $('load').textContent = 'Bu cihaz 3 boyutlu grafikleri (WebGL 2) açamadı. Chrome, Edge veya Safari’nin güncel sürümünü dene.'; return; }
    const f = document.fonts ? Promise.all(['400 80px "Rubik Dirt"', '800 78px "Barlow Condensed"'].map(q => document.fonts.load(q, 'ĞŞİığş'))).catch(() => 0) : 0; await Promise.race([f, new Promise(r => setTimeout(r, 2500))]);
    G.scene = new T.Scene(); City.build(G.scene); await load('Zombiler uyanıyor…'); FX = new Fx(G.scene, 1500); Trail.build(G.scene); Flying.build(G.scene); Z.build(G.scene); await load('Silahlar yağlanıyor…'); Player.build(); HUD.base(); In.init(); this.bind(); Gfx.size(); UI.menu(); this.ready = true; $('load').remove(); requestAnimationFrame(t => { this.last = t; this.loop(t); });
  },
  bind() {
    const on = (id, f) => $(id).onclick = () => { Snd.init(); Snd.click(); f(); }; on('bGo', () => Run.start(true)); on('bNew', () => Run.start(false)); on('bRes', () => UI.resume()); on('bPause', () => UI.pause()); on('bQuit', () => UI.menu()); on('bNight', () => { Run.t = .1; UI.resume(); }); on('bRetry', () => Run.start(true)); on('bFresh', () => Run.start(false)); on('bMenu', () => UI.menu());
    addEventListener('pointerdown', () => Snd.init()); document.addEventListener('visibilitychange', () => { if (document.hidden) UI.pause(); if (Snd.c) document.hidden ? Snd.c.suspend() : Snd.c.resume(); });
    const S = G.save.set, seg = (id, v, f) => { const b = [...$(id).children], sh = i => b.forEach((e, j) => e.setAttribute('aria-pressed', i === j)); b.forEach((e, i) => e.onclick = () => { Snd.init(); Snd.click(); f(i); sh(i); }); sh(v); return sh; }; seg('diff', S.diff, i => { S.diff = i; G.store(); }); this.segQ = seg('gfx', Gfx.q, i => Gfx.set(i, true)); $('vol').value = S.vol * 100; $('vol').oninput = e => Snd.vol(e.target.value / 100); $('sens').value = S.sens * 100; $('sens').oninput = e => { S.sens = e.target.value / 100; G.store(); };
    $('slots').addEventListener('click', e => { const b = e.target.closest('[data-gun]'); if (b) Player.pick(b.dataset.gun); }); document.body.classList.toggle('t', TOUCH);
  },
  last: 0,
  loop(now) {
    requestAnimationFrame(t => Game.loop(t)); const raw = (now - Game.last) / 1000, dt = clamp(raw, .001, .05); Game.last = now; G.time += dt;
    if (G.state === 'menu') UI.menuTick(dt); else if (!G.paused) { Player.update(dt); if (!G.paused) { Run.update(dt); Z.update(dt); Flying.update(dt); Loot.update(dt, G.time); HUD.tick(dt); } } else if (G.state === 'over') { Player.dead = true; G.cam.position.y = damp(G.cam.position.y, Player.pos.y + .35, 3, dt); G.cam.rotation.z = damp(G.cam.rotation.z, .9, 2, dt); Player.hold.visible = false; Player.hurtFx = .8; }
    const live = G.state === 'menu' || !G.paused; In.frame(); if (live) { FX.update(dt); Trail.update(dt); City.update(dt, G.time, Player.pos); } G.cam.updateMatrixWorld(); Z.draw(G.cam); Gfx.draw(G.scene, G.cam, G.state === 'play' && Player.hold.visible ? { scene: Player.gs, cam: G.gunCam } : null, G.ex * (G.state === 'menu' ? 1 : G.exI || 1), G.state === 'menu' ? 0 : Player.hurtFx); if (raw < .5) { const q = Gfx.q; Gfx.watch(raw); if (q !== Gfx.q) Game.segQ(Gfx.q); }
  }
};
Game.init();
