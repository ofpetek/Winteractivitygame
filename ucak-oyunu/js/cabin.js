'use strict';
// Kabin: hostes görevleri, konuşan yolcular, tokat, dükkân, kokpit kapısı, tepeye çıkan merdiven.
const ITEMS = { cay: ['Çay', '#a8371c'], su: ['Su', '#58b7e8'], kahve: ['Kahve', '#5a3420'], sandvic: ['Sandviç', '#d9a441'], yastik: ['Yastık', '#eef2f5'], battaniye: ['Battaniye', '#2f7f9a'] };
const SAY = {
  sohbet: ['Cam kenarı benim hakkımdı.', 'Aşağıdaki deniz mi, göl mü?', 'Kulaklarım tıkandı, alo?', 'Kaptan hızlı sürüyor, aferin.', 'Bu koltuk yatıyor mu acaba?', 'Bulut pamuk şekere benziyor.', 'Ben uçaktan hiç korkmam. Hiç. Biraz.', 'Tekerlekleri içeri aldılar mı?', 'Dükkânda indirim var mı?', 'Yanımdaki horluyor, duydunuz mu?', 'Kayınvalidem de bu uçakta…', 'Simit servisi ne zaman?', 'Telefonu uçak moduna aldım, ama uçmadı.', 'Az önce kanatta biri mi yürüdü?', 'Kemancı kız ne güzel çalıyor!', 'Ben bu filmi izlemiştim.', 'İnince ilk işim döner yemek.', 'Valizim inşallah bizimle geliyordur.'],
  cevap: ['Çok naziksiniz, teşekkürler.', 'İyiyim, siz nasılsınız?', 'Kaç saat kaldı?', 'Bu havayolunun adı neden “Tokat”?', 'Üniformanız çok şık!', 'Bir şey istemem, sağ olun.', 'Ben hep sizinle uçuyorum.', 'Şu bulut demin de vardı.'],
  iste: { cay: ['Bir çay alabilir miyim?', 'Çay var mı, demli olsun!'], su: ['Çok susadım, su lütfen!', 'Bir bardak su alayım.'], kahve: ['Uyanmam lazım, kahve!', 'Sade bir kahve lütfen.'], sandvic: ['Karnım gurulduyor, sandviç!', 'Bir sandviç rica etsem?'], yastik: ['Boynum tutuldu, yastık?', 'Yastık alabilir miyim?'], battaniye: ['Dondum, battaniye lütfen!', 'Klima çok soğuk, battaniye?'] },
  sagol: ['Ellerinize sağlık!', 'Süpersiniz, bu bahşiş sizin!', 'Tam istediğim gibi!', 'Dünyanın en iyi hostesi!'],
  yanlis: ['Ben bunu istemedim ki…', 'Yok yok, başka bir şeydi.'],
  kaba: ['BEN PİLOTTAN İYİ UÇURURUM!', 'KEMER TAKMAM, KARIŞMAYIN!', 'MÜZİĞİ SON SES AÇIYORUM!', 'ÖNDEKİ KOLTUĞU TEKMELERİM!', 'CAMI AÇIN, HAVA ALACAĞIM!'],
  tokat: ['Ayy, yanağım!', 'Ne yaptım ben şimdi?!', 'Anneee!', 'Yıldızları gördüm!', 'Bu tokat bilete dâhil mi?', 'Öbür yanağım kıskandı!', 'Of, beş parmağın beşi de çıktı!', 'Uykum açıldı, sağ ol!', 'Şikâyet edeceğim! Kime edeceğim?'],
  uslan: ['Tamam tamam, kemerimi takıyorum!', 'Özür dilerim, uslu duracağım.', 'Haklısınız, oturuyorum!'],
  cocuk: ['Yeni parça öğrendim, dinler misin?', 'Büyüyünce orkestrada çalacağım!', 'Alkış alabilir miyim?'],
  kaptan: ['Uçağı sen uçurmak ister misin?', 'Hava açık, keyfimiz yerinde.', 'Tepeye çıkarsan sıkı tutun!'],
  satici: ['Hoş geldin! Glock bugün çok uygun.', 'Minigun son kalan, haberin olsun.', 'F-16’lara roket iyi gelir!']
};
const Cabin = {
  title: 'Hostes', look: true, stick: true, exposure: .8,
  help: [['W A S D', 'Yürü'], ['Fare', 'Etrafa bak'], ['E', 'Konuş, al, ver, kapı aç'], ['F veya sol tık', 'Tokat at'], ['G', 'Elindekini bırak'], ['P', 'Mola']],
  helpT: [['Sol taraf', 'Parmağını sürükle, yürü'], ['Sağ taraf', 'Parmağını sürükle, bak'], ['Yap', 'Konuş, al, ver, kapı aç'], ['Tokat', 'Tokat at']],
  pads: [['KeyE', 'Yap', 'big'], ['KeyF', 'Tokat', 'hot big'], ['KeyG', 'Bırak']],
  build() {
    const sc = this.scene = new T.Scene(), W = 1.78, self = this; this.cam = new T.PerspectiveCamera(70, 1, .03, 20000); sc.add(this.cam); this.lk = new Look(this.cam); this.out = aloft(sc, 'gun', { cloudY: -60, shadow: 11, n: 60, size: 80 });
    this.out.sun.position.set(40, 21, -16); this.out.sun.intensity = 10; this.out.hemi.intensity = .28;
    // iç mekân yansıması
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(5, 4, 16), new T.MeshBasicMaterial({ color: '#5d6068', side: T.BackSide }))); for (const s of [1, -1]) { const l = new T.Mesh(new T.PlaneGeometry(14, .7), new T.MeshBasicMaterial({ color: new T.Color(3.4, 3.1, 2.7), side: T.DoubleSide })); l.position.set(s * 2.4, .2, 0); l.rotation.y = H2; es.add(l); const t = new T.Mesh(new T.PlaneGeometry(.4, 14), l.material); t.position.set(s * .7, 1.9, 0); t.rotation.x = H2; es.add(t); } sc.environment = Gfx.env(es); Gfx.studio = sc.environment;
    const B = new Builder(), Z0 = -8, Z1 = 9.4, LEN = Z1 - Z0, mid = (Z0 + Z1) / 2;
    // pencereli duvar modülleri
    const sh = new T.Shape(); sh.moveTo(-.5, .95); sh.lineTo(.5, .95); sh.lineTo(.5, 1.78); sh.lineTo(-.5, 1.78); const rr = (P, x, y, w, h, r) => { P.moveTo(x - w / 2 + r, y - h / 2); P.lineTo(x + w / 2 - r, y - h / 2); P.absarc(x + w / 2 - r, y - h / 2 + r, r, -H2, 0); P.lineTo(x + w / 2, y + h / 2 - r); P.absarc(x + w / 2 - r, y + h / 2 - r, r, 0, H2); P.lineTo(x - w / 2 + r, y + h / 2); P.absarc(x - w / 2 + r, y + h / 2 - r, r, H2, Math.PI); P.lineTo(x - w / 2, y - h / 2 + r); P.absarc(x - w / 2 + r, y - h / 2 + r, r, Math.PI, Math.PI * 1.5); };
    const hole = new T.Path(); rr(hole, 0, 1.32, .38, .54, .16); sh.holes.push(hole); const wg = new T.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: false, curveSegments: 10 });
    const fr = new T.Shape(); rr(fr, 0, 1.32, .47, .63, .2); const fh = new T.Path(); rr(fh, 0, 1.32, .365, .525, .155); fr.holes.push(fh); const fg = new T.ExtrudeGeometry(fr, { depth: .012, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 12 });
    const wl = '#dedad1', Mx = (s, z) => new T.Matrix4().compose(V(s * W, 0, z), new T.Quaternion().setFromEuler(new T.Euler(0, s > 0 ? H2 : -H2, 0)), V(1, 1, 1)), Mf = (s, z) => new T.Matrix4().compose(V(s * (W - .012), 0, z), new T.Quaternion().setFromEuler(new T.Euler(0, s > 0 ? -H2 : H2, 0)), V(1, 1, 1));
    for (let z = Z0 + .5; z < Z1; z++) for (const s of [1, -1]) { const shop = z > 5.4 && s > 0; if (z < Z1 - .8 && !shop) { B.addM(wg, wl, Mx(s, z), 'mat'); B.addM(fg, '#f7f6f3', Mf(s, z), 'gloss'); if (Math.random() < .22) B.add(rbox(.01, .24, .3, .004), '#dcdad5', [s * (W + .03), 1.41, z]); } else B.add(BOX, wl, [s * (W + .035), 1.365, z], [0, 0, 0], [.07, .83, 1]); B.add(BOX, '#cfccc6', [s * (W - .001), 1.36, z + .5], [0, 0, 0], [.004, .82, .008]); }
    for (const s of [1, -1]) {
      B.add(BOX, '#35506a', [s * (W + .03), .475, mid], [0, 0, 0], [.08, .95, LEN]); B.add(rbox(.03, .05, LEN, .012), '#c9ced2', [s * (W - .012), .95, mid], [0, 0, 0], 1, 'gloss'); B.add(rbox(.05, .14, LEN, .02), '#22303e', [s * (W - .02), .09, mid], [0, 0, 0], 1, 'mat');
      // bagaj dolapları
      for (let z = -4.9; z < 5.2; z += 1.26) { B.add(rbox(.72, .42, 1.24, .1, 4), '#f1efeb', [s * 1.47, 2.02, z + .6], [0, 0, s * .06], 1, 'gloss'); B.add(rbox(.012, .035, .16, .005), '#9aa2a8', [s * 1.11, 1.9, z + .6], [0, 0, 0], 1, 'metal'); B.add(rbox(.3, .025, .36, .01), '#d5d8da', [s * 1.3, 1.795, z + .6], [0, 0, 0], 1, 'gloss'); for (const q of [-.1, 0, .1]) B.add(cyl(.018, .018, .01, 12), '#fff3d8', [s * 1.3, 1.779, z + .6 + q], [0, 0, 0], 1, 'glow', 1.5); }
      B.add(BOX, '#ffe9cf', [s * 1.02, 2.235, 0], [0, 0, s * .6], [.06, .012, 10.3], 'glow', 2.6);
    }
    // tavan kemeri
    const ar = []; for (const z of [Z0, Z1]) { const R = []; for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; R.push([Math.cos(a) * 1.84, 1.76 + Math.sin(a) * .66, z]); } for (let i = 18; i >= 0; i--) { const a = Math.PI * i / 18; R.push([Math.cos(a) * 1.9, 1.76 + Math.sin(a) * .72, z]); } ar.push(R); } B.add(loft(ar, false), '#f0eeea');
    for (let z = -7; z < 9; z += 2.6) B.add(rbox(.5, .012, 1.3, .005), '#fff2df', [0, 2.405, z], [0, 0, 0], 1, 'glow', 1.5);
    // ön ve arka duvar
    for (const [z, d] of [[Z0, 1], [Z1, -1]]) B.add(BOX, d > 0 ? '#e2dfd8' : '#d6dadb', [0, 1.25, z - d * .04], [0, 0, 0], [3.7, 2.6, .08]);
    B.add(rbox(.86, 2, .05, .03), '#c9d1d7', [0, 1.0, Z0 + .03], [0, 0, 0], 1, 'gloss'); B.add(rbox(.95, 2.08, .03, .03), '#8d99a3', [0, 1.02, Z0 + .012], [0, 0, 0], 1, 'metal'); B.add(SPH, '#dfe5ea', [.33, 1, Z0 + .08], [0, 0, 0], .035, 'metal'); B.add(cyl(.02, .02, .02, 16), '#223', [0, 1.55, Z0 + .06], [H2, 0, 0], 1, 'gloss');
    // mutfak tezgâhları
    const counter = (x, z0, z1, c) => { const l = z1 - z0, z = (z0 + z1) / 2, s = Math.sign(x); B.add(rbox(.72, .9, l, .03), c, [x, .45, z]); B.add(rbox(.78, .045, l + .04, .015), '#e6e9eb', [x, .92, z], [0, 0, 0], 1, 'gloss'); for (let i = 0; i < Math.round(l / .42); i++) { B.add(rbox(.01, .36, .36, .008), '#c4ccd2', [x - s * .363, .62, z0 + .24 + i * .42], [0, 0, 0], 1, 'metal'); B.add(rbox(.02, .02, .14, .008), '#55606a', [x - s * .375, .74, z0 + .24 + i * .42], [0, 0, 0], 1, 'metal'); B.add(rbox(.01, .26, .36, .008), '#c4ccd2', [x - s * .363, .26, z0 + .24 + i * .42], [0, 0, 0], 1, 'metal'); } B.add(rbox(.42, .5, l, .03), '#eceae6', [s * 1.56, 2.0, z], [0, 0, 0], 1, 'gloss'); };
    counter(-1.38, -7.6, -5.35, '#2f4b63'); counter(1.38, -6.9, -5.35, '#2f4b63');
    B.add(rbox(.3, .42, .34, .04), '#aeb7bd', [-1.5, 1.16, -7.3], [0, 0, 0], 1, 'metal'); B.add(cyl(.05, .05, .12, 16), '#222', [-1.33, 1.12, -7.3]); B.add(SPHL, '#ff4a2e', [-1.345, 1.28, -7.38], [0, 0, 0], .012, 'glow', 4);
    for (const s of [1, -1]) B.add(rbox(.9, 2.35, .05, .02), '#d9d6cf', [s * 1.33, 1.17, -5.18], [0, 0, 0], 1, 'mat');
    // dükkân bölümü
    for (const s of [1, -1]) B.add(rbox(.8, 2.35, .05, .02), '#1c3a4c', [s * 1.38, 1.17, 5.3]);
    B.add(rbox(.34, .95, 2.5, .04), '#a3281f', [.92, .475, 7.1]); B.add(rbox(.44, .05, 2.6, .02), '#f0e6d4', [.92, .97, 7.1], [0, 0, 0], 1, 'gloss'); B.add(rbox(.01, .5, 2.2, .005), '#f4d7a0', [.747, .5, 7.1], [0, 0, 0], 1, 'mat');
    B.add(rbox(.04, 1.3, 2.9, .01), '#26343f', [1.74, 1.6, 7.1]); for (const y of [1.05, 1.42, 1.79, 2.16]) B.add(rbox(.1, .018, 2.9, .005), '#d9a441', [1.69, y - .03, 7.1], [0, 0, 0], 1, 'metal'); B.add(rbox(.03, .02, 2.8, .005), '#ffdca0', [1.66, 2.24, 7.1], [0, 0, 0], 1, 'glow', 3);
    B.add(rbox(.3, 1.9, 2.5, .03), '#3a5266', [-1.6, .95, 7.1]); for (let y = .25; y < 1.8; y += .38) { B.add(rbox(.34, .03, 2.4, .01), '#dfe3e6', [-1.55, y, 7.1], [0, 0, 0], 1, 'gloss'); for (let i = 0; i < 15; i++) { const c = pick(CLOTH), h = rnd(.12, .24), z = 6 + i * .157; if (Math.random() < .5) B.add(cyl(.045, .045, h, 14), c, [-1.45, y + .015 + h / 2, z], [0, 0, 0], 1, 'gloss'); else B.add(rbox(.1, h, .11, .012), c, [-1.45, y + .015 + h / 2, z], [0, 0, 0], 1, 'gloss'); B.add(rbox(.005, .03, .07, .002), '#fffbe8', [-1.377, y, z]); } }
    B.add(rbox(.2, .16, .2, .02), '#20262b', [.95, 1.08, 8.0], [0, .2, 0], 1, 'gloss'); B.add(rbox(.02, .15, .22, .01), '#8fd6ff', [.83, 1.17, 7.98], [0, 0, .25], 1, 'glow', 1.1);
    // merdiven ve kapak
    for (const s of [1, -1]) B.limb([s * .24, .05, 8.75], [s * .24, 2.5, 9.15], .022, .022, '#e8b62c', 'gloss'); for (let i = 0; i < 9; i++) { const t = (i + .5) / 9; B.limb([-.24, .05 + t * 2.45, 8.75 + t * .4], [.24, .05 + t * 2.45, 8.75 + t * .4], .016, .016, '#e8b62c', 'gloss'); } B.add(cyl(.42, .42, .04, 32), '#aab4bb', [0, 2.4, 8.85], [0, 0, 0], 1, 'metal'); B.add(new T.TorusGeometry(.42, .03, 10, 36), '#e8b62c', [0, 2.385, 8.85], [H2, 0, 0], 1, 'gloss'); B.add(new T.TorusGeometry(.1, .014, 8, 24), RED, [0, 2.34, 8.85], [H2, 0, 0], 1, 'gloss');
    sc.add(B.build());
    // halı
    const carpet = canvasTex(512, 512, x => { x.fillStyle = '#23405a'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${pick(['255,255,255', '0,0,0', '90,160,190'])},${rnd(.02, .1)})`; x.fillRect(rnd(512), rnd(512), 2, 2); } x.fillStyle = 'rgba(226,52,45,.5)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.save(); x.translate(64 + i * 128, 64 + j * 128 + (i % 2) * 64); x.rotate(.4); x.globalAlpha = .28; x.fillStyle = '#9fd0dd'; handPath(x, 46); x.restore(); } }, [2.4, 11.5]);
    const fl = new T.Mesh(new T.PlaneGeometry(3.6, LEN), new T.MeshStandardMaterial({ map: carpet, roughness: 1 })); fl.rotation.x = -H2; fl.position.set(0, 0, mid); fl.receiveShadow = true; sc.add(fl); const a2 = new T.Mesh(new T.PlaneGeometry(.66, 10), new T.MeshStandardMaterial({ color: '#8f2a25', roughness: 1 })); a2.rotation.x = -H2; a2.position.set(0, .004, 0); a2.receiveShadow = true; sc.add(a2);
    // koltuklar
    const S = new Builder(), sc1 = '#245a78', sc2 = '#1b4760'; S.add(rbox(.5, .15, .5, .06, 4), sc1, [0, .43, -.02], [0, 0, 0], 1, 'soft'); S.add(rbox(.5, .7, .12, .055, 4), sc1, [0, .82, .25], [.13, 0, 0], 1, 'soft'); S.add(rbox(.07, .62, .15, .03), sc2, [.215, .8, .235], [.13, 0, 0], 1, 'soft'); S.add(rbox(.07, .62, .15, .03), sc2, [-.215, .8, .235], [.13, 0, 0], 1, 'soft'); S.add(rbox(.34, .22, .13, .05, 4), sc2, [0, 1.235, .3], [.13, 0, 0], 1, 'soft'); S.add(rbox(.27, .15, .145, .03), '#f2f0ea', [0, 1.265, .299], [.13, 0, 0], 1, 'soft'); for (const s of [1, -1]) { S.add(rbox(.05, .045, .4, .018), '#2a3238', [s * .265, .64, 0], [0, 0, 0], 1, 'mat'); S.add(rbox(.035, .2, .3, .01), '#3b454d', [s * .265, .53, .02]); S.limb([s * .2, .36, .1], [s * .22, .02, .18], .018, .018, '#9aa4ab', 'metal'); S.limb([s * .2, .36, -.1], [s * .22, .02, -.18], .018, .018, '#9aa4ab', 'metal'); } S.add(rbox(.4, .25, .02, .01), '#dcdfe1', [0, .8, .345], [.13, 0, 0], 1, 'gloss'); S.add(rbox(.26, .16, .012, .008), '#0b1a26', [0, 1.06, .378], [.13, 0, 0], 1, 'gloss'); S.add(rbox(.235, .135, .006, .003), '#3fa7d6', [0, 1.06, .386], [.13, 0, 0], 1, 'glow', .8); S.add(rbox(.36, .1, .03, .01), '#3a4a56', [0, .6, .33], [.13, 0, 0], 1, 'soft');
    const seats = []; this.seats = []; for (let r = 0; r < 10; r++) for (const x of [-1.26, -.7, .7, 1.26]) { const z = -4.35 + r * .98; seats.push(new T.Matrix4().setPosition(x, 0, z)); this.seats.push([x, z, r]); } sc.add(S.instances(seats));
    // yolcular
    this.pax = []; for (const [x, z, r] of this.seats) { if (Math.random() < .2 && !(r < 2)) continue; if (r === 0 && x > 0) continue; const fem = Math.random() < .5, old = Math.random() < .16, hj = fem && Math.random() < .25, p = makePerson({ pose: 'sit', fem, old, hijab: hj ? pick(['#c9697a', '#5a8fa8', '#d8c3a0', '#6b5a8a', '#2f6f62']) : 0, style: fem ? pick(['uzun', 'topuz', 'kivircik', 'uzun']) : pick(['kisa', 'yan', 'kel', 'kivircik', 'kisa']), ...(old ? { hair: pick(['#c9c7c3', '#e8e6e2']) } : {}), beard: !fem && Math.random() < .35, mus: !fem && Math.random() < .2, glasses: Math.random() < .3 ? pick(['#1a1a1a', '#7a3b1c', '#c9a04a']) : 0, hat: !hj && Math.random() < .07 ? 'sapka' : 0, sleeve: Math.random() < .3 ? 0 : 1 }); p.position.set(x, 0, z); p.scale.setScalar(.98); p.st = 'ok'; p.slaps = 0; p.pitch = rnd(.84, 1.08); sc.add(p); this.pax.push(p); }
    const add = (p, x, z, ry) => { p.position.set(x, 0, z); p.rotation.y = ry; sc.add(p); return p; };
    this.kid = add(makeViolinist(), .86, -4.72, .75); this.kid.pitch = 1.45; this.kid.femVoice = 1;
    this.kap = add(makePerson({ pose: 'stand', arms: 'yan', skin: '#e6b691', hair: '#2a1d16', style: 'yan', beard: 1, glasses: '#151515', shirt: '#1c2c44', pants: '#1c2c44', fat: 1.14, tie: '#0c1420', collar: '#f4f4f4', hat: 'kaptan' }), 1.25, -7.45, Math.PI - .35); this.kap.pitch = .82;
    this.sat = add(makePerson({ pose: 'stand', fem: 1, style: 'topuz', hair: '#7a2f1b', skin: '#cf9468', shirt: '#e7b53c', pants: '#2b3544', arms: 'tezgah', glasses: '#b3322a' }), 1.36, 7.1, H2); this.sat.pitch = 1.05; this.sat.femVoice = 1;
    // dükkân duvarındaki silahlar
    const wallG = [['ak47', 2.05, 6.75], ['roket', 1.68, 7.0], ['mp5', 1.33, 6.5], ['glock', 1.35, 7.45], ['minigun', 1.33, 8.2]]; for (const [k, y, z] of wallG) { const g = gunModel(k); g.position.set(1.64, y - .02, z); g.scale.setScalar(k === 'roket' ? .95 : 1); sc.add(g); }
    const sg = sign('DÜKKÂN', 1.5, .3, { bg: '#b02a20', fg: '#ffe7b0', k: 1.7 }); sg.position.set(.7, 2.08, 7.1); sg.rotation.y = -H2; sc.add(sg); const s2 = sign('DÜKKÂN →', .62, .13, { bg: '#b02a20', fg: '#fff' }); s2.position.set(-1.28, 2.05, 5.265); s2.rotation.y = Math.PI; sc.add(s2); const s3 = sign('UÇAĞIN TEPESİ ↑', .8, .13, { bg: '#e8b62c', fg: '#14304d' }); s3.position.set(0, 1.95, Z1 - .01); s3.rotation.y = Math.PI; sc.add(s3); const s4 = sign('KOKPİT', .5, .12, { bg: NAVY, fg: '#fff' }); s4.position.set(0, 2.18, Z0 + .01); sc.add(s4); const s5 = sign('MUTFAK', .5, .12, { bg: NAVY, fg: '#fff' }); s5.position.set(-1.3, 2.05, -5.21); s5.rotation.y = 0; sc.add(s5);
    // mutfaktaki ürünler
    this.stock = []; const spots = [['cay', -1.2, -6.85], ['kahve', -1.2, -6.3], ['su', -1.2, -5.75], ['sandvic', 1.2, -6.6], ['yastik', 1.28, -6.1], ['battaniye', 1.28, -5.62]]; for (const [k, x, z] of spots) { const g = new T.Group(); const n = k === 'yastik' || k === 'battaniye' ? [[0, 0], [0, 0, .09]] : [[0, 0], [-.14, .09], [-.14, -.09]]; for (const [a, b, y = 0] of n) { const m = this.item(k); m.position.set(a * Math.sign(-x) * -1, y, b); g.add(m); } g.position.set(x, .945, z); sc.add(g); const l = sign(ITEMS[k][0], .3, .075, { bg: '#ffffff', fg: NAVY }); l.position.set(Math.sign(x) * 1.33, 1.67, z); l.rotation.y = x > 0 ? -H2 : H2; sc.add(l); this.stock.push({ k, g }); }
    // ışıklar
    for (const [x, y, z, c, i, d] of [[0, 2.1, -6.4, '#ffe6c8', 2.2, 7], [0, 2.1, -2.2, '#ffe9cf', 2.2, 7], [0, 2.1, 2.4, '#ffe9cf', 2.2, 7], [.1, 2.05, 7.1, '#ffcf90', 2.6, 6]]) { const l = new T.PointLight(c, i, d, 1.6); l.position.set(x, y, z); sc.add(l); }
    // camdan görünen kanat
    const pl = makePlane(); pl.children[0].visible = false; pl.position.set(0, .2, 0); pl.traverse(o => { if (o.isMesh) o.castShadow = false; }); pl.gear.visible = false; this.wingp = pl; pl.children.forEach((c, i) => { if (c.isMesh) c.visible = false; }); sc.add(pl);
    // el
    this.hand = new T.Group(); this.hand.add(makeHand()); this.hand.traverse(o => { o.receiveShadow = true; }); this.cam.add(this.hand); this.hold = new T.Group(); this.hold.position.set(-.2, -.2, -.42); this.cam.add(this.hold); this.st = new Particles(sc, 120);
    // tokat izi
    this.mark = canvasTex(128, 128, x => { x.fillStyle = 'rgba(214,28,28,.85)'; x.translate(64, 64); handPath(x, 108); });
  },
  item(k) {
    const B = new Builder(), c = ITEMS[k][1]; if (k === 'cay') { B.add(cyl(.052, .045, .008, 24), '#f4f4f4', [0, .004, 0], [0, 0, 0], 1, 'gloss'); B.add(body([[.01, .018, .018], [.035, .026, .026], [.055, .02, .02], [.08, .027, .027]], 20), c, [0, 0, 0], [0, 0, 0], 1, 'gloss'); B.add(body([[.08, .0275, .0275], [.095, .03, .03]], 20), '#e9f2f5', [0, 0, 0], [0, 0, 0], 1, 'glass'); B.add(rbox(.016, .01, .012, .002), '#fff', [.036, .012, .01]); }
    if (k === 'su') { B.add(cyl(.032, .027, .1, 20), c, [0, .05, 0], [0, 0, 0], 1, 'glass'); B.add(cyl(.03, .026, .075, 20), '#bfe6f7', [0, .04, 0], [0, 0, 0], 1, 'gloss'); } if (k === 'kahve') { B.add(cyl(.038, .028, .11, 22), '#f6f3ec', [0, .055, 0]); B.add(cyl(.0385, .033, .045, 22), RED, [0, .055, 0]); B.add(cyl(.041, .041, .012, 22), '#3b2417', [0, .115, 0], [0, 0, 0], 1, 'gloss'); }
    if (k === 'sandvic') { B.add(rbox(.15, .008, .1, .003), '#f4f4f4', [0, .004, 0], [0, 0, 0], 1, 'gloss'); B.add(rbox(.13, .024, .075, .012), c, [0, .022, 0]); B.add(rbox(.136, .009, .082, .004), '#6fae3c', [0, .037, 0]); B.add(rbox(.128, .01, .078, .004), '#d8402f', [0, .045, 0]); B.add(rbox(.13, .008, .08, .003), '#f6d564', [0, .053, 0]); B.add(rbox(.13, .03, .075, .015), c, [0, .07, 0]); } if (k === 'yastik') B.add(SPH, c, [0, .055, 0], [0, 0, 0], [.13, .055, .17], 'soft'); if (k === 'battaniye') for (let i = 0; i < 3; i++) B.add(rbox(.24, .035, .3, .016), i % 2 ? '#e7eef1' : c, [0, .02 + i * .034, 0], [0, 0, 0], 1, 'soft');
    return B.build();
  },
  enter(a = {}) {
    if (!G.journey) Game.start(); const roof = a.from === 'roof'; this.cam.position.set(0, 1.62, roof ? 8.1 : -5.6); this.lk.yaw = roof ? 0 : Math.PI; this.lk.pitch = -.06; this.have = null; this.hold.clear(); this.slapT = 0; this.tw = 2.5; this.tt = 1; this.tr = 14; this.bob = 0; this.turb = 0; this.nt = 40; this.combo = 0; this.comboT = 0;
    if (!this.told) { this.told = 1; setTimeout(() => G.mode === this && UI.toast(TOUCH ? 'Mutfaktan ürünü al, isteyen yolcuya götür' : 'E: al ve ver  ·  F: tokat'), 600); }
  },
  setHave(k) { this.have = k; this.hold.clear(); if (k) { const m = this.item(k); m.scale.setScalar(1.15); this.hold.add(m); } },
  near() { // bakılan en yakın etkileşim
    const c = this.cam.position, d = this.cam.getWorldDirection(V()), v = V(); let best = null, bs = .62; const t = (o, y, r, fn) => { o.getWorldPosition(v); v.y += y; v.sub(c); const l = v.length(); if (l > r) return; const s = v.normalize().dot(d) - l * .05; if (s > bs) { bs = s; best = fn; } };
    for (const s of this.stock) t(s.g, .05, 1.9, { a: 'stock', s }); for (const p of this.pax) t(p.head, .1, 1.95, { a: 'pax', p }); t(this.kid.head, .1, 1.9, { a: 'kid', p: this.kid }); t(this.kap.head, 0, 2, { a: 'kap', p: this.kap }); t(this.sat.head, -.2, 2.2, { a: 'shop', p: this.sat });
    if (c.z < -6.7 && d.z < -.5) { const k = V(0, 1.3, -8).sub(c).normalize().dot(d); if (k > bs) best = { a: 'cock' }; } if (c.z > 7.5 && d.z > .2) { const k = V(0, 1.7, 9).sub(c).normalize().dot(d); if (k > bs) best = { a: 'up' }; }
    return best;
  },
  talk(p, arr, o = {}) { const t = typeof arr === 'string' ? arr : pick(arr); p.talk = o.t || 2.2; UI.say(p.head, t, { pitch: p.pitch, who: p, now: true, near: this.ear(p), ...o }); },
  ear(p) { return clamp(1.25 - p.position.distanceTo(this.cam.position) * .11, .3, 1); },
  act(n) {
    if (n.a === 'stock') { this.setHave(n.s.k); Snd.click(); return; }
    if (n.a === 'cock') { Snd.ding(); Game.go('pilot', { resume: true }); return; }
    if (n.a === 'up') { if (!Game.guns().length) { Snd.wrong(); UI.toast('Önce dükkândan bir silah al!', 'bad'); return; } Game.go('roof'); return; }
    if (n.a === 'shop') { this.talk(n.p, SAY.satici); Game.shop(); return; } if (n.a === 'kap') { this.talk(n.p, SAY.kaptan); return; } if (n.a === 'kid') { this.talk(n.p, SAY.cocuk); return; }
    const p = n.p; if (p.st === 'want') {
      if (!this.have) { this.talk(p, pick(SAY.iste[p.want])); return; } if (this.have !== p.want) { this.talk(p, SAY.yanlis); Snd.wrong(); return; }
      const tip = 25 + Math.round(clamp(p.wt / 45, 0, 1) * 20); p.st = 'ok'; UI.unsay('w' + p.id); this.setHave(null); this.talk(p, SAY.sagol, { c: 'good' }); G.earn(tip, 'bahşiş'); return;
    } if (p.st === 'rude') { this.talk(p, SAY.kaba, { c: 'bad' }); return; } this.talk(p, SAY.cevap);
  },
  slap(n) {
    if (this.slapT > 0) return; this.slapT = .5; this.slapHit = false; this.slapN = n && n.p && n.a === 'pax' ? n : n && n.p ? n : null;
  },
  land(n) {
    const p = n.p; if (n.a !== 'pax') { if (n.a === 'kid') this.talk(p, 'Çak bir beşlik!', { c: 'good' }); else if (n.a === 'kap') this.talk(p, 'Hop, kaptana vurulmaz!'); else this.talk(p, 'Müşteri değilim, satıcıyım!'); Snd.click(); return; }
    Snd.slap(); setTimeout(() => Snd.ouch(), 60); p.hit = 1; p.side = this.cam.position.x < p.position.x ? 1 : -1; p.slaps++; p.sleep = false; p.dizzy = p.slaps > 2 ? 4 : 1; G.save.slaps++; this.shake = .25; this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 3; if (this.combo > 2) UI.toast(this.combo + '’li tokat kombosu!');
    const w = p.head.localToWorld(V(-p.side * .13, .13, -.06)); for (let i = 0; i < 14; i++) this.st.add(w, V(rnd(-1, 1), rnd(-.2, 1), rnd(-1, 1)).multiplyScalar(1.3), { life: rnd(.3, .7), s0: .05, s1: .01, c: pick(['#ffe066', '#fff', '#ff9a4a']), k: 5, add: 1, drag: 2 });
    if (!p.mk) { const m = new T.Mesh(new T.PlaneGeometry(.1, .12), new T.MeshBasicMaterial({ map: this.mark, transparent: true, depthWrite: false })); p.head.add(m); p.mk = m; } p.mk.position.set(-p.side * .112, .115, -.068); p.mk.rotation.set(0, -p.side * (H2 + .55), 0); p.mk.material.opacity = 1; p.mkt = 14;
    if (p.st === 'rude') { p.st = 'ok'; UI.unsay('w' + p.id); this.talk(p, SAY.uslan, { c: 'good' }); G.earn(40, 'kaba yolcu uslandı'); } else { this.talk(p, SAY.tokat, { c: 'bad' }); G.store(); }
  },
  update(dt, t) {
    const c = this.cam, p = c.position; this.lk.update(dt); const ix = In.x, iy = In.y, sp = (In.k.ShiftLeft ? 3.4 : 2.3) * dt, s = Math.sin(this.lk.yaw), k = Math.cos(this.lk.yaw); let nx = p.x + (ix * k + iy * s) * sp, nz = p.z + (iy * k - ix * s) * sp;
    const lim = z => z < -5.3 ? [-.82, .82] : z < 5.45 ? [-.26, .26] : [-1.2, .52], ok = (x, z) => { const [a, b] = lim(z); return z > -7.5 && z < 8.55 && x >= a - 1e-3 && x <= b + 1e-3; };
    if (ok(p.x, nz)) p.z = nz; else if (nz > -7.5 && nz < 8.55) { const [a, b] = lim(nz); if (p.x < a) p.x = Math.min(a, p.x + sp * 1.2); else if (p.x > b) p.x = Math.max(b, p.x - sp * 1.2); } const [la, lb] = lim(p.z); p.x = clamp(nx, la, lb);
    const mv = Math.hypot(ix, iy); this.bob += mv * dt * 9; this.turb = Math.max(0, this.turb - dt); this.nt -= dt; if (this.nt < 0) { this.nt = rnd(50, 80); this.turb = 4; Snd.ding(); UI.toast('Kaptan: Türbülansa giriyoruz, sıkı tutunun!'); } const tq = CALM ? 0 : Math.min(1, this.turb) * .018; p.y = 1.62 + (CALM ? 0 : Math.sin(this.bob) * .012) + Math.sin(t * 31) * tq; c.rotation.z = Math.sin(t * 23) * tq * .8 + Math.sin(t * .23) * .006; this.shake = Math.max(0, (this.shake || 0) - dt);
    this.out.update(dt, c, 60); this.wingp.fans.forEach(f => f.rotation.z += dt * 30);
    // yolcu davranışları
    const w = V(); for (const a of this.pax) { a.tick(dt, t); if (a.dizzy > 0) a.dizzy -= dt; if (a.mkt > 0) { a.mkt -= dt; a.mk.material.opacity = Math.min(1, a.mkt / 3); } if (a.dizzy > 0 && a.slaps > 2 && Math.random() < dt * 14) { a.head.getWorldPosition(w); const q = t * 5 + rnd(.4); this.st.add(V(w.x + Math.cos(q) * .17, w.y + .36, w.z + Math.sin(q) * .17), V(), { life: .35, s0: .05, s1: .02, c: '#ffe066', k: 4, add: 1 }); } if (a.st === 'rude') { a.position.y = Math.abs(Math.sin(t * 9 + a.ph)) * .05; a.talk = Math.max(a.talk, .2); } else a.position.y = 0; const ds = a.position.z - p.z; a.look = damp(a.look, Math.abs(ds) < 1.6 && a.st !== 'ok' ? clamp(Math.atan2(a.position.x - p.x, a.position.z - p.z), -1.1, 1.1) : 0, 4, dt); if (a.st === 'want') { a.wt -= dt; if (a.wt <= 0) { a.st = 'ok'; UI.unsay('w' + a.id); this.talk(a, 'Boş ver, vazgeçtim…', { c: 'bad', now: false }); } } }
    this.kid.tick(dt, t); this.kap.tick(dt, t); this.sat.tick(dt, t); Snd.violin(clamp(1 - p.distanceTo(this.kid.position) / 9, 0, 1) ** 2 * .07, dt);
    this.tt -= dt; if (this.tt < 0 && Snd.talking) this.tt = .7; if (this.tt < 0) { this.tt = rnd(2.5, 5); const q = this.pax.filter(a => a.st === 'ok' && Math.abs(a.position.z - p.z) < 4); if (q.length) this.talk(pick(q), SAY.sohbet, { now: false }); }
    const wants = this.pax.filter(a => a.st === 'want').length; this.tw -= dt; if (this.tw < 0 && wants < 4) { this.tw = rnd(5, 10); const q = this.pax.filter(a => a.st === 'ok'); if (q.length) { const a = pick(q); a.id ??= ++Game.uid; a.st = 'want'; a.want = pick(Object.keys(ITEMS)); a.wt = 60; UI.say(a.head, ITEMS[a.want][0] + ' lütfen!', { t: 999, key: 'w' + a.id, c: 'want', dy: .46 }); UI.bubbles.at(-1).far = 14; Snd.say(pick(SAY.iste[a.want]), { who: a, pitch: a.pitch, near: this.ear(a) }); } }
    this.tr -= dt; if (this.tr < 0) { this.tr = rnd(18, 30); const q = this.pax.filter(a => a.st === 'ok'); if (q.length && !this.pax.some(a => a.st === 'rude')) { const a = pick(q); a.id ??= ++Game.uid; a.st = 'rude'; UI.say(a.head, pick(SAY.kaba), { t: 999, key: 'w' + a.id, c: 'rude', dy: .46, pitch: a.pitch, who: a, now: true, near: 1 }); UI.bubbles.at(-1).far = 16; } }
    // etkileşim
    const n = this.near(); let pr = ''; if (n) { if (n.a === 'stock') pr = ITEMS[n.s.k][0] + ' al'; else if (n.a === 'pax') pr = n.p.st === 'want' ? (this.have === n.p.want ? ITEMS[n.p.want][0] + ' ver' : 'İstediği: ' + ITEMS[n.p.want][0]) : n.p.st === 'rude' ? (TOUCH ? 'Tokat düğmesine bas!' : 'F ile tokat at!') : 'Konuş'; else pr = { cock: 'Kokpite geç', up: 'Uçağın tepesine çık', shop: 'Dükkâna bak', kap: 'Kaptanla konuş', kid: 'Kemancıyla konuş' }[n.a]; } UI.prompt(pr);
    if (In.hit.KeyE && n) this.act(n); if (G.mode !== this || G.paused) return; if (In.hit.KeyF || In.fireHit) this.slap(n); if (In.hit.KeyG) this.setHave(null);
    this.comboT -= dt; const h = this.hand; if (this.slapT > 0) { this.slapT -= dt; const q = 1 - this.slapT / .5; if (q > .42 && !this.slapHit) { this.slapHit = true; if (this.slapN) this.land(this.slapN); else Snd.noise(.14, { v: .18, f: 1400, type: 'bandpass' }); } const e = q < .3 ? smooth(0, .3, q) * -.35 : q < .55 ? lerp(-.35, 1, smooth(.3, .5, q)) : lerp(1, 0, smooth(.6, 1, q)); h.position.set(.3 - e * .42, -.17 + Math.max(0, e) * .12, -.42 - Math.max(0, e) * .14); h.rotation.set(.35, .15 + e * .75, -.1 + e * .25); } else { h.position.set(.32, -.3 + Math.sin(this.bob) * .008, -.4); h.rotation.set(.45, .2, -.15); }
    this.hold.rotation.y = t * .4; this.hold.position.y = -.19 + Math.sin(this.bob) * .006; this.st.update(dt);
    Snd.engine(.05, 420, .004, 92); Game.fly(dt); const J = G.journey; UI.info(J ? `${LANDS[J.to].ad} yolunda  %${Math.round(J.p * 100)}${this.have ? '  ·  Elinde: ' + ITEMS[this.have][0] : wants ? `  ·  ${wants} yolcu bekliyor` : ''}` : '');
  }
};
