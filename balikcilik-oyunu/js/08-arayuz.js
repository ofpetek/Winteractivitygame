// Arayüz: göstergeler, görevler, dükkân, kayıt
'use strict';
const $ = id => document.getElementById(id);
const SAVE_KEY = 'yakamoz-adasi-v1';
const newSave = () => ({ money: 0, bag: [], guns: {}, hasRod: false, rod: 0, caught: 0, kills: 0, kt: {}, kg: {}, rec: {}, sold: 0, quest: 0, engine: false, time: 8.2, day: 1, earned: 0, pos: null, met: false, raidT: RAID_EVERY, raids: 0 });
function saveGame() { if (!G.s || G.mode === 'intro' || G.mode === 'title') return; try { G.s.time = W.time; G.s.pos = [P.p.x, P.p.y, P.p.z, P.yaw]; localStorage.setItem(SAVE_KEY, JSON.stringify(G.s)); } catch { } }
function loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && s.bag ? { ...newSave(), ...s } : null; } catch { return null; } }
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' ₺', kgs = k => k < 1 ? Math.round(k * 1000) + ' g' : k.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' kg';
const ENGINE = 3500;
const QUESTS = [
  { t: () => 'Enkazın yanından oltanı al', at: () => W.pt.rod, ok: s => s.hasRod },
  { t: s => `İskelenin ucundan balık tut (${Math.min(s.caught, 3)}/3)`, at: () => W.pt.pier, ok: s => s.caught >= 3 },
  { t: () => 'Balıkları Rıza Reis’e sat', at: () => W.pt.shop, ok: s => s.sold > 0 },
  { t: s => `Para biriktir, tabanca al (${tl(Math.min(s.money, 250))} / 250 ₺)`, at: s => s.money >= 250 ? W.pt.shop : null, ok: s => s.guns.pistol },
  { t: () => 'Bir kuş vur, düştüğü yerden al', ok: s => s.sold > 0 && (s.pick || 0) > 0 },
  { t: s => `Pompalı tüfek al (${tl(Math.min(s.money, 650))} / 650 ₺)`, at: s => s.money >= 650 ? W.pt.shop : null, ok: s => s.guns.shotgun },
  { t: s => `Pompalıyla 3 kuş vur (${Math.min(s.kg.shotgun || 0, 3)}/3)`, ok: s => (s.kg.shotgun || 0) >= 3 },
  { t: s => `Keskin nişancı tüfeği al (${tl(Math.min(s.money, 1500))} / 1.500 ₺)`, at: s => s.money >= 1500 ? W.pt.shop : null, ok: s => s.guns.sniper },
  { t: () => 'V şeklinde geçen yaban kazlarından birini vur', ok: s => s.kt.kaz > 0 },
  { t: s => `Tekne motorunu al (${tl(Math.min(s.money, ENGINE))} / 3.500 ₺)`, at: s => s.money >= ENGINE ? W.pt.shop : null, ok: s => s.engine },
  { t: () => 'Motoru tak, tekneyi denize indir', at: () => W.pt.boat, ok: s => s.escaped },
  { t: () => 'Ada senin. Rekor balığı ve altın mercanı ara.', ok: () => false }
];
const UI = {
  thumbs: {}, mk: [],
  quest(quiet) { const s = G.s; let ch = false; while (QUESTS[s.quest].ok(s)) { s.quest++; ch = true; } $('task').lastElementChild.textContent = RAID.on ? RAID.text() : QUESTS[s.quest].t(s); if (ch && !quiet) { SND.good(); this.toast('Yeni görev: ' + QUESTS[s.quest].t(s)); saveGame(); } },
  money() { $('money').textContent = tl(G.s.money); const n = G.s.bag.length; $('bagn').textContent = n ? `Çantada ${n} av, ${tl(G.s.bag.reduce((a, b) => a + b.p, 0))}` : ''; },
  clock() { const h = Math.floor(W.time), m = Math.floor((W.time % 1) * 6) * 10, t = `${G.s.day}. gün, ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; if (t !== this.ct) $('clock').textContent = this.ct = t; const r = RAID.on ? 'Korsan baskını!' : `Korsanlara ${Math.max(1, Math.ceil((G.s.raidT - RAID_WARN) / 60))} dk`; if (r !== this.rt) $('raid').textContent = this.rt = r; },
  hp() { const on = P.hp < 99.5 || RAID.on; $('hp').hidden = !on; $('hp').querySelector('i').style.width = Math.max(0, P.hp) + '%'; $('hurt').style.opacity = clamp(P.hit * .75 + (P.hp < 35 ? .35 : 0)); },
  slots() { $('slots').innerHTML = ITEMS.map((k, i) => owns(k) ? `<button data-k="${k}" class="${VM.cur === k ? 'on' : ''}" aria-label="${k === 'rod' ? 'Olta' : WPN[k].n}"><b>${i + 1}</b><img src="${this.thumbs[k] || ''}" alt=""></button>` : '').join(''); $('cross').className = WPN[VM.cur] ? 'gun' : ''; $('tFire').textContent = VM.cur === 'rod' ? 'Olta' : 'Ateş'; for (const b of ['tAim', 'tRel']) $(b).hidden = !WPN[VM.cur]; this.ammo(); },
  ammo() { const w = WPN[VM.cur]; if (!w) { $('ammo').innerHTML = VM.cur === 'rod' ? `<span>${RODS[G.s.rod].n}</span>` : ''; return; } const s = G.s.guns[VM.cur]; $('ammo').innerHTML = `<span>${w.n}</span>${s.mag} <em>/ ${s.res}</em>`; },
  toast(t) { const b = $('toasts'); if (b.lastChild && b.lastChild.textContent === t && performance.now() - this.lt < 2500) return; this.lt = performance.now(); const p = document.createElement('p'); p.textContent = t; b.append(p); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => p.remove(), 3600); },
  hit() { const h = $('hitm'); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); },
  prompt(k, t) { const v = t ? (IS_TOUCH ? t : `<kbd>${k}</kbd>${t}`) : ''; if (v !== this.pv) $('prompt').innerHTML = this.pv = v; },
  prompt2(t) { if (t !== this.p2) $('bite').textContent = this.p2 = t; },
  scope(on, z) { if (on !== this.sc) { $('scope').hidden = !on; this.sc = on; } if (on) $('zoom').textContent = z.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + '×'; $('cross').classList.toggle('off', VM.ads > .5 && VM.cur !== 'minigun' || !!FISHING.show); },
  charge(v) { $('charge').hidden = !v; if (v) $('charge').firstChild.style.height = v * 100 + '%'; },
  fight(t, st, d, pull) { const f = $('fight'); if (t === null) { f.hidden = true; return; } f.hidden = false; const i = f.querySelector('.ten i'); i.style.width = t * 100 + '%'; i.style.background = t > .78 ? '#e2321b' : t > .55 ? '#efb13a' : '#9fd0a5'; f.querySelector('.sta i').style.width = (st ?? 1) * 100 + '%'; $('dist').textContent = d ? `${Math.round(d)} m` : ''; },
  catchCard(f, it, rec) { const c = $('card'); $('toasts').hidden = !!f; if (!f) { c.hidden = true; return; } c.hidden = false; c.children[0].textContent = f.n; c.children[1].textContent = `${kgs(it.kg)}, ${tl(it.p)}${rec ? ' · Yeni rekor' : ''}`; c.children[2].textContent = IS_TOUCH ? 'Çantaya koymak için dokun' : 'Çantaya koymak için tıkla'; },
  marks() {
    const L = [], q = QUESTS[G.s.quest], a = RAID.on ? null : q.at && q.at(G.s); if (RAID.prize) L.push({ p: W.pt.chest, c: 'bird', n: 'Sandık' }); if (a) L.push({ p: a, c: '' }); for (const b of WILD.list) if (b.st === 'dead' && b.rest) L.push({ p: b.p, c: 'bird', n: b.o.n }); const box = $('marks'); while (box.children.length < L.length) box.append(document.createElement('div')); const v = V3(), w = innerWidth, h = innerHeight;
    [...box.children].forEach((e, i) => { const m = L[i]; if (!m || VM.ads > .5) { e.style.display = 'none'; return; } const d = m.p.distanceTo(P.p); if (d < 3.5) { e.style.display = 'none'; return; } v.copy(m.p); v.y += m.c ? .5 : 1.6; v.project(G.cam); let x = v.x, y = v.y; if (v.z > 1) { x = -x; y = -.9; x = Math.sign(x || 1) * .88; } x = clamp(x, -.88, .88); y = clamp(y, IS_TOUCH ? -.3 : -.72, .78); e.style.display = ''; e.className = m.c; e.textContent = (m.n ? m.n + ' ' : '') + Math.round(d) + ' m'; e.style.transform = `translate(${(x * .5 + .5) * w}px,${(.5 - y * .5) * h}px) translate(-50%,-50%)`; });
  },
  // --- dükkân
  say(t) { $('say').textContent = t; },
  openShop() { G.mode = 'shop'; IN.fire = IN.aim = false; if (FISHING.show) FISHING.closeShow(); if (FISHING.st !== 'idle') FISHING.reset(); unlock(); $('shop').hidden = false; $('hud').hidden = true; $('touch').hidden = true; this.say(G.s.met ? pick(['Ne getirdin bakalım?', 'Deniz bugün cömert miydi?', 'Terazim doğru tartar, merak etme.', 'Kazlar yüksekten geçiyor, tabanca yetişmez.']) : 'Geçmiş olsun evlat, tekneni gördüm. Balık getir, parasını peşin veririm. Arkada silah da var, motor da.'); G.s.met = true; this.shop(); SND.coin(); },
  closeShop() { $('shop').hidden = true; $('hud').hidden = false; $('touch').hidden = !IS_TOUCH; G.cam.clearViewOffset(); G.mode = 'play'; lock(); this.slots(); this.money(); this.quest(); saveGame(); },
  shop() {
    const s = G.s, g = {}; $('smoney').textContent = tl(s.money); s.bag.forEach(b => { const k = b.id; (g[k] ||= { k, kind: b.k, n: (FISH[k] || BIRDS[k]).n, c: 0, p: 0, kg: 0 }); g[k].c++; g[k].p += b.p; g[k].kg += b.kg || 0; }); const L = Object.values(g).sort((a, b) => b.p - a.p), tot = L.reduce((a, b) => a + b.p, 0);
    $('sell').innerHTML = '<h3>Sat</h3>' + (L.length ? L.map(i => `<div class="it"><img src="${this.thumbs[i.k]}" alt=""><span>${i.c} ${i.n}<small>${i.kind === 'fish' ? kgs(i.kg) : 'av kuşu'}</small></span><b>${tl(i.p)}</b><button data-sell="${i.k}">Sat</button></div>`).join('') + `<button class="go all" data-sell="*">Hepsini sat, ${tl(tot)}</button>` : '<p>Çantan boş. İskelenin ucunda balık bol.</p>');
    const C = []; for (const k of Object.keys(WPN)) { const w = WPN[k], o = s.guns[k]; C.push(o ? [k, `${w.n} mermisi`, `${w.ammo[0]} adet. Sende ${o.mag + o.res} var.`, w.ammo[1], 'ammo:' + k] : [k, w.n, w.desc, w.price, 'gun:' + k]); } const r = RODS[s.rod + 1]; C.push(r ? ['rod' + (s.rod + 1), r.n, r.desc, r.p, 'rod'] : ['rod', 'Usta oltası', 'En iyi olta zaten sende.', 0, '']); C.push(['engine', 'Tekne motoru', s.engine ? 'Teknenin yanında seni bekliyor.' : 'Tekneni onarır, adadan kurtarır.', s.engine ? 0 : ENGINE, 'engine']);
    $('buy').innerHTML = '<h3>Satın al</h3><div class="g">' + C.map(([i, n, d, p, a]) => `<article><img src="${this.thumbs[i] || ''}" alt=""><b>${n}</b><p>${d}</p>${p ? `<button data-buy="${a}" ${s.money < p ? 'disabled' : ''}>${s.money < p ? tl(p - s.money) + ' eksik' : tl(p)}</button>` : ''}</article>`).join('') + '</div>';
  },
  sell(k) { const s = G.s; let t = 0; s.bag = s.bag.filter(b => k === '*' || b.id === k ? (t += b.p, false) : true); if (!t) return; s.money += t; s.earned += t; s.sold++; SND.coin(); this.say(t > 400 ? 'Vay canına, ne av ama!' : pick(['Güzel, güzel. Paran burada.', 'Bereketli olsun.', 'Taze bunlar, hemen satılır.'])); this.shop(); saveGame(); },
  buy(a) { const s = G.s, [t, k] = a.split(':'); const pay = p => s.money >= p && (s.money -= p, SND.coin(), true); if (t === 'gun' && pay(WPN[k].price)) { s.guns[k] = { mag: WPN[k].mag, res: WPN[k].ammo[0] }; VM.next = k; this.say(k === 'sniper' ? 'Dürbününe iyi bak. Nefesini tut, öyle bas.' : k === 'minigun' ? 'Bunu nereden bulduğumu sorma. Korsanlar düşünsün.' : 'Dolu veriyorum, dikkatli taşı.'); } else if (t === 'ammo' && pay(WPN[k].ammo[1])) s.guns[k].res += WPN[k].ammo[0]; else if (t === 'rod' && pay(RODS[s.rod + 1].p)) { s.rod++; buildRod(); this.say('Bununla daha uzağa atarsın.'); } else if (t === 'engine' && pay(ENGINE)) { s.engine = true; this.say('Motoru teknenin yanına bıraktım. Yolun açık olsun!'); } this.shop(); saveGame(); }
};
// Model resimleri (dükkân ve alt çubuk için)
function makeThumbs(r) {
  const c = document.createElement('canvas'); c.width = 360; c.height = 200; const x = c.getContext('2d'), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1.8, .01, 50), l = new THREE.DirectionalLight(0xffffff, 3.2); l.position.set(2, 4, 3); sc.add(l, new THREE.HemisphereLight(0xffffff, 0x99a0a0, 1.6)); sc.environment = LIGHT.env.texture; sc.environmentIntensity = 1.2; r.setPixelRatio(1); r.setSize(360, 200, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0, 0);
  const shot = (k, o, ry, rx = 0, rz = 0, crop) => { const h = new THREE.Group(); o.rotation.set(rx, ry, rz); h.add(o); sc.add(h); const b = new THREE.Box3().setFromObject(h), s = b.getSize(V3()), m = b.getCenter(V3()), d = Math.max(s.x / 1.8, s.y) / (2 * Math.tan(10 * PI / 180)) * 1.1 + s.z / 2; cam.position.set(m.x, m.y, m.z + d); if (crop) cam.position.set(crop[0], crop[1], crop[2]); r.setRenderTarget(null); r.clear(); r.render(sc, cam); x.clearRect(0, 0, 360, 200); x.drawImage(r.domElement, 0, 0, 360, 200); UI.thumbs[k] = c.toDataURL('image/png'); sc.remove(h); };
  for (const k of Object.keys(WPN)) shot(k, GUNS[k](), PI / 2 - .25, .12); for (let i = 0; i < 3; i++) shot('rod' + i, makeRod(i), 0, 0, -1.25, [.14, .06, 1.75]); for (const k in FISH) shot(k, makeFish(k), FISH[k].junk ? .9 : PI / 2 + .15); for (const k in BIRDS) { const b = makeBird(k); poseWings(b, 0, 1); shot(k, b, PI / 2 - .35, .05); }
  const B = new Builder(); B.add('paint', gBox(.5, .42, .62, .09, 4), { c: 0xe2521b, p: [0, .95, 0] }).add('paint', gBox(.52, .07, .64, .02), { c: 0xf4ecd9, p: [0, .85, 0] }).add('metal', gBox(.22, .8, .26, .04), { c: 0x3b4048, p: [0, .4, .02] }).add('metal', gCap(.1, .35), { c: 0x3b4048, p: [0, -.05, .05], r: [PI / 2, 0, 0] }).add('metal', gBox(.03, .25, .2, .01), { c: 0x3b4048, p: [0, -.22, .08] }).add('metal', gBox(.3, .3, .1, .02), { c: 0x3b4048, p: [0, .55, -.2] }); for (let i = 0; i < 3; i++) B.add('metal', gSph(.13, 14, 8), { c: 0xb0b4b8, p: [Math.cos(i * 2.09) * .13, -.05 + Math.sin(i * 2.09) * .13, .36], s: [.9, .55, .12], r: [0, .5, i * 2.09] }); W.engineMake = () => B2(); const parts = B.build(); const B2 = () => parts.clone(); shot('engine', parts.clone(), .8);
  UI.thumbs.rod = UI.thumbs['rod' + G.s.rod]; r.toneMapping = THREE.NoToneMapping;
}
