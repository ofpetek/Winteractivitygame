/* Oyunun kuralları ve yapay zekâ yolcular. Ekrana hiçbir şey çizmez.
   Denge ayarları aşağıdaki AYAR listesindedir; sayıları değiştirmek yeterlidir. */
const AYAR = {
  gorevHedefi: 10,          // silah için gereken görev
  baslangicPara: 100,       // katilin ilk parası
  cinayetOdulu: 150,        // her cinayette kazandığı
  sahteGorev: 20,           // görev yapıyormuş gibi yapınca cebine giren
  fiyat: { bicak: 100, zehir: 70, akrep: 60 },
  sure: { serbest: 62, yemek: 24, uyku: 26 },
  toplamSaat: 5,            // 00:00 - 05:00
  botGorev: .3,             // yolcuların görev yapma isteği (0-1)
  botKontrol: .3,           // yatağını ya da yemeğini yoklama olasılığı
  hizOyuncu: 172, hizBot: 148,
};

const KISILER = [
  // iz: [şapka, atkı, gözlük]
  { ad: 'Kemal', den: "Kemal'den",  in: "Kemal'in",  i: "Kemal'i",  iz: [0, 0, 0], palto: '#3b6fc0', koyu: '#284c87', sac: '#2b1d18', ten: '#e9b991' },
  { ad: 'Orhan', den: "Orhan'dan",  in: "Orhan'ın",  i: "Orhan'ı",  iz: [1, 0, 0], palto: '#8a5a34', koyu: '#5f3c20', sac: '#8d8a88', ten: '#dca67d' },
  { ad: 'Selma', den: "Selma'dan",  in: "Selma'nın", i: "Selma'yı", iz: [0, 1, 0], palto: '#e27d2c', koyu: '#a8561a', sac: '#5a2a1a', ten: '#f0c6a2' },
  { ad: 'Rıfat', den: "Rıfat'tan",  in: "Rıfat'ın",  i: "Rıfat'ı",  iz: [0, 0, 1], palto: '#3f9160', koyu: '#286141', sac: '#171517', ten: '#c98f67' },
  { ad: 'Nermin', den: "Nermin'den", in: "Nermin'in", i: "Nermin'i", iz: [1, 1, 0], palto: '#8f45a0', koyu: '#612c6e', sac: '#3a211a', ten: '#f2cbaa' },
  { ad: 'Leyla', den: "Leyla'dan",  in: "Leyla'nın", i: "Leyla'yı", iz: [1, 0, 1], palto: '#e0bb35', koyu: '#a5851c', sac: '#1f1714', ten: '#d9a079' },
  { ad: 'Vildan', den: "Vildan'dan", in: "Vildan'ın", i: "Vildan'ı", iz: [0, 1, 1], palto: '#dd5f86', koyu: '#a33e60', sac: '#b9652f', ten: '#f3cfb2' },
];
const IZLER = [
  { ad: 'Şapka',  yok: 'şapkasız',  var: 'şapkalı',  notu: ['Saç telleri buldum, şapka izi yok', 'Yerde şapka tüyü buldum'] },
  { ad: 'Atkı',   yok: 'atkısız',   var: 'atkılı',   notu: ['Yaka düğmesi düşmüş, boynu açıkmış', 'Tırnak arasında atkı ipliği var'] },
  { ad: 'Gözlük', yok: 'gözlüksüz', var: 'gözlüklü', notu: ['Kirpik izi var, gözlük takmıyor', 'Yerde gözlük camı kırığı var'] },
];

/* ---------- Trenin planı ---------- */
const ARA = 44, KORIDOR = 206, ODA_W = 180;
const VAGONLAR = [
  { id: 'loko',  ad: 'Lokomotif',       kisa: 'Lokomotif', w: 520, yer: 'lokomotifte' },
  { id: 'yat1',  ad: 'Yataklı vagon 1', kisa: 'Odalar',    w: 720, yer: '1. yataklı vagonda', odalar: [0, 1, 2, 3] },
  { id: 'yemek', ad: 'Yemekli vagon',   kisa: 'Yemek',     w: 800, yer: 'yemekli vagonda' },
  { id: 'yat2',  ad: 'Yataklı vagon 2', kisa: 'Odalar',    w: 720, yer: '2. yataklı vagonda', odalar: [4, 5, 6, 7] },
  { id: 'salon', ad: 'Salon vagonu',    kisa: 'Salon',     w: 640, yer: 'salonda' },
  { id: 'yuk',   ad: 'Yük vagonu',      kisa: 'Yük',       w: 560, yer: 'yük vagonunda' },
];
const ODALAR = [];
{
  let x = 0;
  for (const v of VAGONLAR) {
    v.x = x; x += v.w + ARA;
    (v.odalar || []).forEach((no, i) => {
      const ox = v.x + i * ODA_W;
      ODALAR[no] = { no, v: v.id, x: ox, w: ODA_W, kapi: ox + 134, banyo: no === 7 };
    });
  }
}
const TREN_W = VAGONLAR.at(-1).x + VAGONLAR.at(-1).w;
const vg = id => VAGONLAR.find(v => v.id === id);
const MOBILYA = [];
const mob = (v, tip, x, y, w, h, ek) => MOBILYA.push({ v, tip, x: vg(v).x + x, y, w, h, ...ek });
mob('loko', 'kazan', 40, 0, 170, 92);
mob('loko', 'vana', 250, 0, 100, 34);
mob('loko', 'komur', 388, 0, 118, 66);
for (let i = 0; i < 7; i++) mob('yemek', 'masa', 34 + i * 88, 8, 62, 46, { kim: i });
mob('yemek', 'tezgah', 660, 0, 130, 50);
mob('salon', 'piyano', 34, 0, 112, 54);
mob('salon', 'telgraf', 180, 0, 80, 40);
mob('salon', 'dolap', 404, 0, 60, 32);
mob('salon', 'soba', 520, 0, 74, 46);
mob('salon', 'koltuk', 196, 226, 84, 28);
mob('salon', 'koltuk', 420, 226, 84, 28);
mob('yuk', 'sigorta', 44, 0, 74, 18);
mob('yuk', 'sandik', 150, 0, 130, 60);
mob('yuk', 'bavullar', 312, 0, 120, 48);
mob('yuk', 'fici', 460, 0, 84, 50);
mob('yuk', 'sandik2', 180, 228, 90, 26);
for (const o of ODALAR) {
  const k = o.x - vg(o.v).x;
  if (o.banyo) { mob(o.v, 'lavabo', k + 28, 0, 76, 34); mob(o.v, 'kuvet', k + 116, 0, 52, 60); }
  else { mob(o.v, 'yatak', k + 12, 2, 62, 100, { kim: o.no }); mob(o.v, 'bavul', k + 114, 4, 50, 28, { kim: o.no }); }
}
const yatakYeri = i => ({ x: ODALAR[i].x + 92, y: 62 });
const bavulYeri = i => ({ x: ODALAR[i].x + 138, y: 50 });
const sandalye = i => ({ x: vg('yemek').x + 65 + i * 88, y: 74 });
const DOLAP = { x: vg('salon').x + 434, y: 52 };
const ist = (ad, tip, v, x, y) => ({ ad, tip, x: vg(v).x + x, y, v });
const ISTASYON = [
  ist('Kazana kömür at', 'zaman', 'loko', 125, 112),
  ist('Buhar vanasını ayarla', 'doldur', 'loko', 300, 54),
  ist('Çay demle', 'doldur', 'yemek', 694, 70),
  ist('Tepsileri diz', 'sirala', 'yemek', 758, 70),
  ist('Aynanın buğusunu sil', 'sil', 'yat2', 540 + 66, 54),
  ist('Piyanoyu akort et', 'tekrar', 'salon', 90, 74),
  ist('Telgrafı yanıtla', 'tekrar', 'salon', 220, 60),
  ist('Camın buzunu sil', 'sil', 'salon', 334, 30),
  ist('Sobayı yak', 'zaman', 'salon', 557, 66),
  ist('Sigortayı bağla', 'kablo', 'yuk', 81, 38),
  ist('Bavulları diz', 'sirala', 'yuk', 372, 68),
];

/* ---------- Yardımcılar ---------- */
const rast = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const sec = l => l[Math.floor(Math.random() * l.length)];
const karistir = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rast(i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const uzak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const vagonAt = x => VAGONLAR.find(v => x < v.x + v.w + ARA / 2) || VAGONLAR.at(-1);
const odaAt = (x, y) => y < 147 ? ODALAR.find(o => x >= o.x && x < o.x + o.w) : undefined;
const bolge = p => { const o = odaAt(p.x, p.y); return o ? 'oda' + o.no : vagonAt(p.x).id; };
function yerAdi(x, y) {
  const o = odaAt(x, y);
  return !o ? vagonAt(x).yer : o.banyo ? 'banyoda' : KISILER[o.no].in + ' odasında';
}

let G = null;                 // oyunun tüm durumu (düz veri)
let olay = () => {};          // arayüz buraya bağlanır: olay(tür, veri)

function yeniOyun(oyuncuVar = true, zorlaRol) {
  const roller = karistir(['katil', 'dedektif', 'masum', 'masum', 'masum', 'masum', 'masum']);
  const ben = oyuncuVar ? Math.floor(rast(7)) : -1;
  if (zorlaRol && ben >= 0) { const j = roller.indexOf(zorlaRol); [roller[ben], roller[j]] = [roller[j], roller[ben]]; }
  G = {
    ben, faz: 'serbest', kalan: AYAR.sure.serbest, saat: 0, sure: 0, bitti: null,
    gorev: 0, toplamGorev: 0, istasyon: ISTASYON.map(() => 0),
    tabak: Array(7).fill(0), yatak: Array(7).fill(0),
    silah: { durum: 'kilitli', x: DOLAP.x, y: DOLAP.y, kim: -1, t: 0 },
    ceset: [], ipucu: [], temiz: [], ifsa: -1, suphe: Array(7).fill(0), sorguKaydi: {},
    para: AYAR.baslangicPara, canta: { bicak: 0, zehir: 0, akrep: 0 }, bekleme: 12, oldurulen: 0,
    kisi: KISILER.map((k, i) => ({
      i, rol: roller[i], ...yatakYeri(i), yon: 1, yuru: 0, sag: true, yol: [], sonra: null, is: null,
      dus: rast(1, 5), serit: rast(-18, 18), yedi: false, uyudu: false, uyku: false, uykuT: 0,
      ac: false, uykusuz: false, kontrol: true, sorgu: true, zehirT: 0, tanik: null, biliyor: -1, soz: null, kac: 0,
      gordu: [], ikna: {}, sohbetT: rast(4, 14), iz: [], eskiBolge: 'oda' + i,
    })),
  };
  G.katil = roller.indexOf('katil');
  G.replik = []; G.sofraT = 6;
  return G;
}
const katilP = () => G.kisi[G.katil];
const masumlar = () => G.kisi.filter(p => p.sag && p.rol !== 'katil');
const haber = (m, tur = '') => olay('haber', { m, tur });
const fisilti = (p, m, tur = '') => { if (p.i === G.ben) olay('haber', { m, tur: tur || 'ozel' }); };
const konus = (p, m, t = 0) => { p.soz = { m, t: t || 1.6 + m.length * .055 }; if (m.length > 1) olay('soz', { kim: p.i, m }); };

/* ---------- Hareket ---------- */
function kilitli(o) {   // uyku saatinde içinde sahibi olan oda kilitlidir
  if (!o || o.banyo || G.faz !== 'uyku') return false;
  const s = G.kisi[o.no];
  return s.sag && odaAt(s.x, s.y) === o;
}
function gecilir(x, y) {
  const v = vagonAt(x), ic = x >= v.x + 12 && x <= v.x + v.w - 12;
  if (!ic) return x > 12 && x < TREN_W - 12 && y >= 184 && y <= 230;
  if (y > 244) return false;
  if (v.odalar) {
    if (y < 172) {
      const o = ODALAR.find(o => x >= o.x && x < o.x + o.w);
      if (y > 122) { if (!o || Math.abs(x - o.kapi) > 13) return false; }
      else if (!o || x < o.x + 13 || x > o.x + o.w - 13 || y < 14) return false;
    }
  } else if (y < 14) return false;
  return !MOBILYA.some(m => x > m.x - 7 && x < m.x + m.w + 7 && y > m.y - 4 && y < m.y + m.h + 7);
}
function hizi(p) {
  let h = p.i === G.ben ? AYAR.hizOyuncu : AYAR.hizBot;
  if (p.ac) h *= .82; if (p.uykusuz) h *= .82; if (p.kac > 0) h *= 1.15;
  return h;
}
function oyuncuYuru(dx, dy, dt) {
  const p = G.kisi[G.ben];
  if (!p || !p.sag || p.uyku) return;
  const n = Math.hypot(dx, dy); if (n < .15) { p.hareket = false; return; }
  if (p.is) p.is = null;
  const h = hizi(p) * Math.min(1, n) * dt; dx = dx / n * h; dy = dy / n * h;
  const ol = (x, y) => {
    if (!gecilir(x, y)) return false;
    if ((p.y > 147) !== (y > 147)) { const o = ODALAR.find(o => x >= o.x && x < o.x + o.w); if (o && o.no !== p.i && p.y > 147 && kilitli(o)) { if (!(p.uyari > G.sure)) { fisilti(p, 'Kapı içeriden kilitli.'); p.uyari = G.sure + 3; } return false; } }
    return true;
  };
  const ex = p.x, ey = p.y;
  if (ol(p.x + dx, p.y)) p.x += dx;
  if (ol(p.x, p.y + dy)) p.y += dy;
  else if (Math.abs(dy) > Math.abs(dx)) { // kapıya hafifçe hizala
    const o = ODALAR.find(o => Math.abs(p.x - o.kapi) < 42);
    if (o && ((dy < 0 && p.y > 147) || (dy > 0 && p.y < 147 && p.y > 90)) && Math.abs(p.x - o.kapi) > 3) { const a = Math.sign(o.kapi - p.x) * h; if (ol(p.x + a, p.y)) p.x += a; }
  }
  const g = Math.hypot(p.x - ex, p.y - ey);
  p.hareket = g > .01; p.yuru += g; if (Math.abs(dx) > .1) p.yon = Math.sign(dx);
}
function rota(p, b) {
  const a = odaAt(p.x, p.y), c = odaAt(b.x, b.y), k = KORIDOR + p.serit, l = [];
  if (a && a === c) return [{ x: b.x, y: b.y }];
  if (!a && !c && Math.abs(p.x - b.x) < 30) return [{ x: b.x, y: b.y }];
  if (a) l.push({ x: a.kapi, y: 110 }, { x: a.kapi, y: k }); else if (p.y < 150 || p.y > 236) l.push({ x: p.x, y: k });
  if (c) l.push({ x: c.kapi, y: k }, { x: c.kapi, y: 110 }); else l.push({ x: b.x, y: k });
  l.push({ x: b.x, y: b.y });
  return l;
}
const git = (p, b, sonra) => { p.yol = rota(p, b); p.sonra = sonra || null; p.is = null; };
function yolla(p, dt) {
  let kalan = hizi(p) * dt; p.hareket = true;
  while (kalan > 0 && p.yol.length) {
    const h = p.yol[0], d = uzak(p, h);
    if (p.y > 160 && h.y < 147) { const o = ODALAR.find(o => h.x >= o.x && h.x < o.x + o.w); if (o && o.no !== p.i && kilitli(o)) { p.yol = []; p.sonra = null; p.dus = 1; return; } }
    if (Math.abs(h.x - p.x) > 1) p.yon = Math.sign(h.x - p.x);
    if (d <= kalan) { p.x = h.x; p.y = h.y; p.yuru += d; kalan -= d; p.yol.shift(); }
    else { p.x += (h.x - p.x) / d * kalan; p.y += (h.y - p.y) / d * kalan; p.yuru += kalan; kalan = 0; }
  }
  if (!p.yol.length) { p.hareket = false; const s = p.sonra; p.sonra = null; if (s) basla(p, s.k, s); }
}

/* ---------- İşler ---------- */
const SURE = { gorev: 7, sahte: 5, ye: 3, kokla: 2.5, uyu: .6, bak: 2.5, akrep: 2, zehirle: 2, incele: 4, sorgula: 3, al: 1, yoket: 2, saldir: .55, nisan: 1.1, dukkan: 1.5 };
function basla(p, k, v = {}) { p.is = { ...v, k, t: 0, T: SURE[k] || 1 }; p.yol = []; p.sonra = null; }

function bitir(p, s) {
  const benim = p.i === G.ben;
  switch (s.k) {
    case 'gorev': return gorevBitti(p, s.st);
    case 'sahte': G.istasyon[s.st] = 30; G.para += AYAR.sahteGorev; if (benim) { fisilti(p, `Kimse anlamadı. Cebine ${AYAR.sahteGorev} ₺ girdi.`); olay('ses', 'para'); } break;
    case 'ye': {
      p.yedi = true;
      if (G.tabak[p.i]) { G.tabak[p.i] = 0; p.zehirT = rast(9, 22); }
      if (benim) fisilti(p, 'Karnın doydu.');
      break;
    }
    case 'kokla': {
      p.kontrol = false; const z = G.tabak[p.i]; G.tabak[p.i] = 0;
      if (z) { haber(`${KISILER[p.i].ad}: “Tabağımda zehir vardı, döktüm!”`, 'tehlike'); konus(p, 'Zehir!'); } else fisilti(p, 'Yemek temiz kokuyor.');
      break;
    }
    case 'bak': {
      p.kontrol = false; const a = G.yatak[p.i]; G.yatak[p.i] = 0;
      if (a) { haber(`${KISILER[p.i].ad}: “Yatağımdan akrep çıktı!”`, 'tehlike'); konus(p, 'Akrep!'); } else fisilti(p, 'Yatak temiz.');
      break;
    }
    case 'uyu': p.uyku = true; p.uykuT = 0; p.uyudu = true; break;
    case 'akrep': if (G.canta.akrep > 0 && !G.yatak[s.kim]) { G.canta.akrep--; G.yatak[s.kim] = 1; fisilti(p, `Akrep ${KISILER[s.kim].in} yatağında. Şimdi uyumasını bekle.`); } break;
    case 'zehirle':
      if (G.canta.zehir > 0 && !G.tabak[s.kim]) {
        G.canta.zehir--; G.tabak[s.kim] = 1; fisilti(p, `${KISILER[s.kim].in} tabağı zehirli.`);
        for (const o of gorenler(p)) { G.suphe[p.i] += 1; if (o.i !== G.ben) { haber(`${KISILER[o.i].ad}: “${KISILER[p.i].i} tabakların başında gördüm.”`); break; } }
      } break;
    case 'incele': incele(p, s.kim); break;
    case 'sorgula': sorgula(p, s.kim); break;
    case 'al': {
      const g = G.silah;
      if ((g.durum === 'dolap' || g.durum === 'yerde') && uzak(p, g) < 60) {
        g.durum = 'elde'; g.kim = p.i; olay('ses', 'al');
        haber(benim ? 'Silah sende. İçinde tek kurşun var.' : 'Biri silahı aldı. İçinde tek kurşun var.', 'onemli');
      } break;
    }
    case 'yoket': if (G.silah.durum === 'yerde') { silahGitti(); haber('Silah camdan atılmış! Yeni silah için 10 görev daha gerekiyor.', 'tehlike'); } break;
    case 'saldir': {
      const k = G.kisi[s.kim];
      if (k.sag && G.canta.bicak > 0 && bolge(k) === bolge(p) && uzak(k, p) < 62) bicakla(p, k);
      else { p.dus = 1; if (k.i === G.ben && k.sag) fisilti(k, 'Bıçaktan son anda kurtuldun!', 'tehlike'); }
      break;
    }
    case 'nisan': { const k = G.kisi[s.kim]; if (k.sag && bolge(k) === bolge(p) && uzak(k, p) < 260) atesEt(p, k); break; }
    case 'dukkan': if (!benim) botAlisveris(p); break;
    case 'sohbet': if (s.yol?.length) { p.yol = s.yol; p.sonra = s.sonra; return; } break;
  }
  if (!benim) p.dus = Math.max(p.dus, rast(.4, 1.6));
}
function gorevBitti(p, st) {
  if (G.istasyon[st] > 0) return;
  G.istasyon[st] = 34;
  if (p.rol === 'katil') { G.para += AYAR.sahteGorev; return; }
  if (p.i === G.ben) olay('ses', 'gorev');
  G.toplamGorev++;
  if (!['kilitli'].includes(G.silah.durum)) return;
  G.gorev = Math.min(AYAR.gorevHedefi, G.gorev + 1);
  if (G.gorev >= AYAR.gorevHedefi) {
    Object.assign(G.silah, { durum: 'dolap', x: DOLAP.x, y: DOLAP.y, kim: -1, t: 0 });
    haber('10 görev tamam! Salondaki silah dolabı açıldı.', 'onemli'); olay('ses', 'dolap');
  }
}
function silahGitti() { Object.assign(G.silah, { durum: 'kilitli', x: DOLAP.x, y: DOLAP.y, kim: -1 }); G.gorev = 0; }
const gorenler = p => G.kisi.filter(o => o.sag && !o.uyku && o.i !== p.i && o.rol !== 'katil' && bolge(o) === bolge(p));

/* ---------- Ölüm, ipucu, silah ---------- */
function oldur(k, nasil) {
  if (!k.sag) return;
  k.sag = false; k.is = null; k.yol = []; k.tanik = null; k.hareket = false;
  G.ceset.push({ kim: k.i, x: k.x, y: k.y, nasil, t: 0, bulundu: false, incelendi: false, yatakta: k.uyku });
  if (G.silah.durum === 'elde' && G.silah.kim === k.i) Object.assign(G.silah, { durum: 'yerde', x: k.x + 14, y: k.y, kim: -1, t: 0 });
  if (nasil !== 'kursun') {
    G.para += AYAR.cinayetOdulu; G.oldurulen++;
    fisilti(katilP(), `${KISILER[k.i].ad} öldü. +${AYAR.cinayetOdulu} ₺`, 'para'); if (G.ben === G.katil) olay('ses', 'para');
  }
  if (k.i === G.ben) olay('oldun', { nasil });
  bittiMi();
}
function bicakla(p, k) {
  G.canta.bicak--; G.bekleme = 7;
  const gor = gorenler(p).filter(o => o.i !== k.i);
  olay('ses', bolgedeMi(p) ? 'bicak' : ''); oldur(k, 'bicak');
  if (G.bitti) return;
  for (const o of gor) {
    o.biliyor = p.i;
    if (o.i === G.ben) fisilti(o, `Gördün: katil ${KISILER[p.i].ad}! Herkese duyur.`, 'tehlike');
    else {
      o.tanik = { t: 7, kim: p.i }; o.kac = 7; konus(o, '!', 7); o.is = null; if (bolgedeMi(o)) olay('ses', 'ciglik'); kacis(o, p);
      if (p.i === G.ben) fisilti(p, `${KISILER[o.i].ad} seni gördü! 7 saniye içinde susturmazsan herkese söyleyecek.`, 'tehlike');
    }
  }
}
const bolgedeMi = p => G.ben >= 0 && bolge(G.kisi[G.ben]) === bolge(p);
function ifsaEt(o, kim) {
  if (G.ifsa >= 0) return;
  G.ifsa = kim; for (const q of G.kisi) q.biliyor = kim;
  haber(`${KISILER[o.i].ad}: “Katil ${KISILER[kim].ad}! Gözümle gördüm!”`, 'tehlike'); konus(o, `Katil ${KISILER[kim].ad}!`, 4); olay('ses', 'alarm');
}
function atesEt(p, k) {
  olay('ates', { x1: p.x, y1: p.y, x2: k.x, y2: k.y });
  if (k.rol === 'katil') { oldur(k, 'kursun'); return; }
  silahGitti(); G.silah.durum = 'kilitli';
  oldur(k, 'kursun');
  if (!G.temiz.includes(k.i)) G.temiz.push(k.i);
  const c = G.ceset.at(-1); if (c) c.bulundu = c.incelendi = true;
  if (!G.bitti) haber(`${KISILER[p.i].ad}, ${KISILER[k.i].i} vurdu. Ama o masumdu! Yeni silah için 10 görev daha.`, 'tehlike');
}
function incele(p, ci) {
  const c = G.ceset[ci]; if (!c || c.incelendi) return;
  c.incelendi = true; c.bulundu = true;
  const kalan = [0, 1, 2].filter(t => !G.ipucu.some(u => u.t === t));
  const neden = { bicak: 'Bıçaklanmış', zehir: 'Zehirlenmiş', akrep: 'Akrep sokmuş' }[c.nasil];
  if (!kalan.length) { haber(`Dedektif ${KISILER[p.i].ad}: “${neden}. Yeni iz yok.”`, 'ipucu'); return; }
  const t = sec(kalan), v = KISILER[G.katil].iz[t];
  G.ipucu.push({ t, v });
  haber(`Dedektif ${KISILER[p.i].ad}: “${neden}. ${IZLER[t].notu[v]}. Katil ${v ? IZLER[t].var : IZLER[t].yok}!”`, 'ipucu'); olay('ses', 'ipucu');
}
function sorgula(p, kim) {
  p.sorgu = false;
  const k = G.kisi[kim]; if (!k.sag) return;
  const supheli = k.rol === 'katil' || Math.random() < .25;
  const bot = p.i !== G.ben;
  if (!supheli) { if (!G.temiz.includes(kim)) G.temiz.push(kim); haber(`Dedektif ${KISILER[p.i].ad}: “${KISILER[kim].in} tanığı var, temiz.”`, 'ipucu'); }
  else { G.suphe[kim] += 1.5; G.sorguKaydi[kim] = 1; haber(`Dedektif ${KISILER[p.i].ad}: “${KISILER[kim].ad} çelişkili konuşuyor. Kesin değil ama şüpheli.”`, 'ipucu'); }
  if (bot) konus(k, supheli ? 'Şey, ben… kompartımandaydım.' : 'Bütün gece buradaydım.');
}
const adaylar = gozlemci => G.kisi.filter(p => p.i !== gozlemci && p.sag && !G.temiz.includes(p.i) && G.ipucu.every(u => KISILER[p.i].iz[u.t] === u.v));

function bittiMi() {
  if (G.bitti) return;
  if (!katilP().sag) G.bitti = { kazanan: 'masum', neden: 'vuruldu' };
  else if (masumlar().length <= 1) G.bitti = { kazanan: 'katil', neden: 'bitti' };
  if (G.bitti) olay('bitti', G.bitti);
}

/* ---------- Oyuncunun yapabilecekleri ---------- */
let bakisYon = null;          // karakterin gözünden oynarken bakılan yön (radyan), yoksa null
const sapma = (p, k) => { let a = Math.atan2(p.x - k.x, p.y - k.y) - bakisYon; a = Math.abs(a % (Math.PI * 2)); return a > Math.PI ? Math.PI * 2 - a : a; };
function enYakin(p, l, d) {
  const y = l.filter(k => bolge(k) === bolge(p) && uzak(k, p) < d);
  if (p.i !== G.ben || bakisYon === null) return y.sort((a, b) => uzak(a, p) - uzak(b, p))[0];
  return y.filter(k => sapma(p, k) < (d > 200 ? Math.atan(18 / uzak(k, p)) + .05 : .8)).sort((a, b) => sapma(p, a) - sapma(p, b))[0];
}
function eylemler() {
  const p = G.kisi[G.ben], l = [];
  if (!p || !p.sag || p.uyku || p.is || G.bitti) return l;
  const katil = p.rol === 'katil', canli = G.kisi.filter(k => k.sag && k.i !== p.i), ad = i => KISILER[i].ad;
  if (katil && G.canta.bicak > 0 && G.bekleme <= 0) { const k = enYakin(p, canli, 54); if (k) l.push({ k: 'bicakla', kim: k.i, ad: `${KISILER[k.i].i} bıçakla`, tur: 'kan' }); }
  if (G.silah.durum === 'elde' && G.silah.kim === p.i) { const k = enYakin(p, canli, 230); if (k) l.push({ k: 'ates', kim: k.i, ad: `${KISILER[k.i].i} vur`, tur: 'kan' }); }
  if (!katil && p.biliyor >= 0 && G.ifsa < 0) l.push({ k: 'duyur', ad: 'Herkese duyur', tur: 'kan' });
  if (p.rol === 'dedektif') {
    const ci = G.ceset.findIndex(c => !c.incelendi && bolge(c) === bolge(p) && uzak(c, p) < 70);
    if (ci >= 0) l.push({ k: 'incele', kim: ci, ad: 'Cesedi incele', tur: 'ana' });
    if (p.sorgu) { const k = enYakin(p, canli.filter(k => !k.uyku && !G.temiz.includes(k.i)), 64); if (k) l.push({ k: 'sorgula', kim: k.i, ad: `${KISILER[k.i].i} sorgula` }); }
  }
  { const k = enYakin(p, canli.filter(k => !k.uyku), 72); if (k) l.push({ k: 'konusAc', kim: k.i, ad: `${ad(k.i)} ile konuş` }); }
  const g = G.silah;
  if ((g.durum === 'dolap' || g.durum === 'yerde') && bolge(g) === bolge(p) && uzak(g, p) < 48) { if (!katil) l.push({ k: 'al', ad: 'Silahı al', tur: 'ana' }); else if (g.durum === 'yerde') l.push({ k: 'yoket', ad: 'Silahı camdan at', tur: 'ana' }); }
  const o = odaAt(p.x, p.y);
  if (o && !o.banyo) {
    if (o.no === p.i) {
      if (uzak(p, yatakYeri(p.i)) < 46) {
        if (G.faz === 'uyku') l.push({ k: 'uyu', ad: katil ? 'Uyur gibi yap' : 'Uyu', tur: katil ? '' : 'ana' });
        if (p.kontrol && !katil) l.push({ k: 'bak', ad: 'Yatağı yokla' });
      }
      if (katil && uzak(p, bavulYeri(p.i)) < 48) l.push({ k: 'dukkan', ad: 'Gizli bavulu aç', tur: 'ana' });
    } else if (katil && G.canta.akrep > 0 && G.kisi[o.no].sag && !G.yatak[o.no] && !G.kisi[o.no].uyku && uzak(p, yatakYeri(o.no)) < 50) l.push({ k: 'akrep', kim: o.no, ad: 'Yatağa akrep koy', tur: 'kan' });
  }
  if (vagonAt(p.x).id === 'yemek' && p.y < 130) for (let i = 0; i < 7; i++) if (Math.abs(p.x - sandalye(i).x) < 32) {
    if (i === p.i && G.faz === 'yemek' && !p.yedi) { l.push({ k: 'ye', ad: 'Yemeğini ye', tur: 'ana' }); if (p.kontrol && !katil) l.push({ k: 'kokla', ad: 'Yemeği kokla' }); }
    if (i !== p.i && katil && G.canta.zehir > 0 && !G.tabak[i] && G.kisi[i].sag && !(G.faz === 'yemek' && G.kisi[i].yedi)) l.push({ k: 'zehirle', kim: i, ad: `${ad(i)}: tabağı zehirle`, tur: 'kan' });
  }
  const st = ISTASYON.findIndex((s, i) => G.istasyon[i] <= 0 && bolge(s) === bolge(p) && uzak(s, p) < 42);
  if (st >= 0) l.push(katil ? { k: 'sahte', st, ad: 'Görev yapar gibi görün' } : { k: 'gorevAc', st, ad: ISTASYON[st].ad, tur: 'ana' });
  const on = { kan: 0, ana: 1 }; // önemli eylemler önce
  return l.map((e, i) => [e, i]).sort((a, b) => (on[a[0].tur] ?? 2) - (on[b[0].tur] ?? 2) || a[1] - b[1]).map(e => e[0]).slice(0, 5);
}
function yap(e) {
  const p = G.kisi[G.ben]; if (!p || !p.sag || p.is || p.uyku) return;
  if (e.k === 'bicakla') bicakla(p, G.kisi[e.kim]);
  else if (e.k === 'ates') atesEt(p, G.kisi[e.kim]);
  else if (e.k === 'duyur') ifsaEt(p, p.biliyor);
  else basla(p, e.k, e);
}
function sor(kim, soru, hedef) {      // oyuncunun yolcuya sorusu; yolcu durup cevap verir
  const p = G.kisi[kim], ben = G.kisi[G.ben];
  if (!p.sag || p.uyku || !ben.sag) return null;
  p.yon = Math.sign(ben.x - p.x) || 1;
  const m = soru === 'sucla' ? suclamaDinle(p, hedef, G.ben) : p.tanik ? 'Bırak beni!' : cevap(p, soru, G.ben);
  konus(p, m); if (!p.tanik && !['saldir', 'nisan'].includes(p.is?.k)) dinlet(kim, 4);
  return m;
}
function dinlet(kim, T) {
  const p = G.kisi[kim]; if (['saldir', 'nisan'].includes(p.is?.k) || p.tanik) return;
  p.is = { k: 'sohbet', t: 0, T, yol: p.is?.yol || p.yol, sonra: p.is?.sonra || (p.is && p.is.k !== 'sohbet' ? null : p.sonra) }; p.yol = []; p.sonra = null;
}
function satinAl(k) { if (G.para < AYAR.fiyat[k] || G.canta[k] >= 2) return false; G.para -= AYAR.fiyat[k]; G.canta[k]++; return true; }

/* ---------- Yapay zekâ ---------- */
function kacis(p, tehlike) {
  const v = vagonAt(p.x), i = VAGONLAR.indexOf(v);
  const h = [i - 2, i - 1, i + 1, i + 2].filter(j => VAGONLAR[j] && VAGONLAR[j] !== v);
  // tehlikenin öte yanına koşma
  const iyi = h.filter(j => Math.sign(VAGONLAR[j].x - p.x) !== Math.sign(tehlike.x - p.x));
  const c = VAGONLAR[sec(iyi.length ? iyi : h)];
  git(p, { x: c.x + rast(80, c.w - 80), y: KORIDOR + p.serit });
}

/* ---------- Konuşmalar ---------- */
// Herkes nerede bulunduğunu ve kimi yabancı bir odadan çıkarken gördüğünü aklında tutar.
function hafiza(p) {
  const b = bolge(p); if (b === p.eskiBolge) return;
  const once = p.eskiBolge; p.eskiBolge = b;
  p.iz.push({ y: yerAdi(p.x, p.y), b }); if (p.iz.length > 6) p.iz.shift();
  if (once.startsWith('oda') && once !== 'oda' + p.i && once !== 'oda7' && !b.startsWith('oda')) {
    const oda = +once.slice(3);
    for (const o of G.kisi) if (o.sag && !o.uyku && o.i !== p.i && o.rol !== 'katil' && bolge(o) === b) {
      o.gordu.push({ kim: p.i, oda });
      if (o.i === G.ben) fisilti(o, `${KISILER[p.i].ad}, ${KISILER[oda].in} odasından çıktı.`);
    }
  }
}
function supheli(p) {          // bu yolcu kimden şüpheleniyor? katil başkasını suçlar
  if (p.biliyor >= 0 && G.kisi[p.biliyor].sag) return { kim: p.biliyor, kesin: true };
  const l = (p.rol === 'katil' ? G.kisi.filter(k => k.sag && k.i !== p.i && !G.temiz.includes(k.i)) : adaylar(p.i));
  if (!l.length) return null;
  const puan = k => G.suphe[k.i] + (p.ikna[k.i] || 0) + (p.rol !== 'katil' && p.gordu.some(g => g.kim === k.i) ? 2 : 0) + ((k.i * 7 + p.i * 3) % 5) * .08;
  const k = l.sort((a, b) => puan(b) - puan(a))[0];
  return { kim: k.i, guc: puan(k) };
}
function cevap(p, soru, soran) {
  const K = KISILER, olu = G.ceset.length;
  if (soru === 'nerede') {
    const l = p.iz.slice(-4, -1).filter(z => p.rol !== 'katil' || !/^oda/.test(z.b) || z.b === 'oda' + p.i);
    if (p.rol === 'katil' && Math.random() < .6) return sec(['Salondaydım, piyanonun yanında.', 'Kendi odamdaydım, yalnızdım.', 'Çay içiyordum. Neden sordun?', 'Yük vagonundaydım, sigortaya baktım.']);
    return l.length ? (y => sec([`Az önce ${y}.`, `Buraya gelmeden önce ${y}.`]))(l.at(-1).y.replace(K[p.i].in + ' odasında', 'odamda') + (/e$/.test(l.at(-1).y) ? 'ydim' : 'ydım')) : 'Odamdan yeni çıktım.';
  }
  if (soru === 'gordun') {
    if (p.rol === 'katil') { const l = G.kisi.filter(k => k.sag && k.i !== p.i && k.i !== soran && !G.temiz.includes(k.i)); if (l.length > 1 && Math.random() < .5) { const [a, b] = karistir(l); return `${K[a.i].i} ${K[b.i].in} odasından çıkarken gördüm.`; } return 'Hayır, bir şey görmedim.'; }
    const g = p.gordu.at(-1);
    if (g) return g.kim === soran ? `Seni ${K[g.oda].in} odasından çıkarken gördüm!` : `${K[g.kim].i} ${K[g.oda].in} odasından çıkarken gördüm.`;
    return sec(['Hiçbir şey görmedim.', 'Koridor boştu.', 'Bir gölge gördüm ama yüzünü seçemedim.']);
  }
  if (soru === 'kim') {
    const s = supheli(p);
    if (!s) return 'Hiçbir fikrim yok.';
    if (s.kesin) return `Katil ${K[s.kim].ad}! Eminim!`;
    if (!olu) return sec(['Daha kimse ölmedi, ağzını hayra aç.', 'Burada katil mi var?']);
    if (s.kim === soran && (s.guc > .6)) return sec(['Açıkçası senden.', 'Alınma ama senden.']);
    return s.guc < .6 ? sec(['Henüz kimseden emin değilim.', `İçimden bir ses ${K[s.kim].ad} diyor.`]) : sec([`${K[s.kim].den} şüpheleniyorum.`, `Bence ${K[s.kim].ad} bir şey saklıyor.`]);
  }
  return '';
}
function suclamaDinle(p, kim, soran) {   // oyuncu birini suçlayınca yolcu ikna olabilir
  const K = KISILER;
  if (kim === p.i) { p.ikna[soran] = (p.ikna[soran] || 0) + 1; return sec(['Ben mi? Sen ne diyorsun!', 'Asıl ben senden şüpheleniyorum!']); }
  if (G.temiz.includes(kim)) return `${K[kim].ad} olamaz, tanığı var.`;
  if (!G.ipucu.every(u => K[kim].iz[u.t] === u.v)) return `Olamaz, izler ${K[kim].i} göstermiyor.`;
  if (p.ikna[kim]) return 'Bunu zaten söyledin.';
  p.ikna[kim] = 1; G.suphe[kim] += .5;
  return sec([`${K[kim].ad} mı? Gözüm üstünde olacak.`, 'Ben de aynısını düşünüyordum.', `Haklı olabilirsin, ${K[kim].i} izleyeyim.`]);
}
const soyle = (t, kim, m) => G.replik.push({ t: G.sure + t, kim, m });
const HAVADAN = [
  ['Ne soğuk gece.', 'Soba bile ısıtmıyor.'], ['Bir ses duydun mu?', 'Raylardandır, korkma.'], ['Kars’a daha var mı?', 'Sabah beşte varırız.'],
  ['Çayı kim demledi?', 'Ben değil. İçme istersen.'], ['Kar hiç durmuyor.', 'Yol kapanmasa bari.'], ['Uyuyabildin mi?', 'Bu gürültüde mi?'], ['Işıklar titredi mi?', 'Ben de gördüm.'],
];
const ACILAR = [['Korkuyorum.', 'Yalnız dolaşma.'], ['Aramızda bir katil var.', 'Herkes birbirini kollasın.'], ['Yatağını yoklamadan yatma.', 'Yemeğini de kokla.'], ['Silahı bulmamız lazım.', 'Önce görevleri bitirelim.']];
function ikiliSohbet(a, b) {
  const r = Math.random(), K = KISILER, olu = G.ceset.some(c => c.bulundu);
  let l;
  if (olu && r < .3) l = [`${K[b.i].ad}, sen kimden şüpheleniyorsun?`, cevap(b, 'kim', a.i)];
  else if (olu && r < .5) l = [`${K[b.i].ad}, bir şey gördün mü?`, cevap(b, 'gordun', a.i)];
  else if (olu && r < .65) l = [`${K[b.i].ad}, sen neredeydin?`, cevap(b, 'nerede', a.i)];
  else l = sec(olu ? ACILAR : HAVADAN);
  konus(a, l[0]); soyle(2.7, b.i, l[1]);
}
function konusmalar(dt) {
  for (const p of G.kisi) if (p.sag) { hafiza(p); p.sohbetT -= dt; }
  const sira = G.replik.filter(r => r.t <= G.sure); G.replik = G.replik.filter(r => r.t > G.sure);
  for (const r of sira) { const p = G.kisi[r.kim]; if (p.sag && !p.uyku && !p.tanik) konus(p, r.m); }
  const uygun = p => p.sag && p.i !== G.ben && !p.uyku && !p.is && !p.tanik && !p.soz && p.sohbetT <= 0 && !(p.avT > 0);
  if (G.faz === 'serbest') {
    for (const a of G.kisi) if (uygun(a)) {
      const b = G.kisi.find(k => k !== a && uygun(k) && bolge(k) === bolge(a) && uzak(k, a) < 95);
      if (!b) continue;
      if (a.biliyor === b.i || b.biliyor === a.i) continue;
      a.yon = Math.sign(b.x - a.x) || 1; b.yon = -a.yon;
      for (const p of [a, b]) { p.is = { k: 'sohbet', t: 0, T: 5.6, yol: p.yol, sonra: p.sonra }; p.yol = []; p.sonra = null; p.sohbetT = rast(16, 32); }
      ikiliSohbet(a, b); break;
    }
  } else if (G.faz === 'yemek' && (G.sofraT -= dt) <= 0) {
    const l = karistir(G.kisi.filter(p => p.sag && p.i !== G.ben && p.yedi && !p.soz && !p.is && bolge(p) === 'yemek'));
    G.sofraT = 5.2; if (l.length > 1) ikiliSohbet(l[0], l[1]);
  }
}
const LAFLAR = ['Ne soğuk gece.', 'Tren çok sallanıyor.', 'Bir ses duydun mu?', 'Uykum geldi.', 'Kars’a daha var mı?', 'Kimseye güvenmiyorum.', 'Çay içsem iyi olur.', 'Kar hiç durmuyor.', 'Işıklar titredi mi?', 'Odamı kilitledim.'];
function botDusun(p) {
  if (p.rol === 'katil') return katilDusun(p);
  const kat = katilP();
  // silahlı yolcu
  if (G.silah.durum === 'elde' && G.silah.kim === p.i && G.faz !== 'uyku') {
    let h = p.biliyor;
    if (h < 0) {
      const a = adaylar(p.i);
      if (a.length === 1) h = a[0].i;
      else if (a.length === 2 && p.karar !== G.saat) { p.karar = G.saat; if (Math.random() < .4) p.biliyor = h = a.sort((x, y) => G.suphe[y.i] - G.suphe[x.i])[0].i; }
      else if (p.karar !== G.saat) { p.karar = G.saat; const s = a.sort((x, y) => G.suphe[y.i] - G.suphe[x.i])[0]; if (s && G.suphe[s.i] >= 2.5) p.biliyor = h = s.i; }
    }
    if (h >= 0 && G.kisi[h].sag) {
      const k = G.kisi[h];
      if (bolge(k) === bolge(p) && uzak(k, p) < 190) { p.yon = Math.sign(k.x - p.x) || 1; if (k.i === G.ben) fisilti(k, `${KISILER[p.i].ad} sana silah doğrulttu, kaç!`, 'tehlike'); return basla(p, 'nisan', { kim: h }); }
      git(p, { x: k.x, y: k.y }); p.dus = 0; p.avT = .6; return;
    } else if (h >= 0) p.biliyor = -1;
  }
  if (p.tanik) return kacis(p, kat);
  if (G.faz === 'uyku') {
    if (p.uyku) return;
    if (uzak(p, yatakYeri(p.i)) > 6) return git(p, yatakYeri(p.i), p.kontrol && Math.random() < AYAR.botKontrol ? { k: 'bak' } : { k: 'uyu' });
    return basla(p, 'uyu');
  }
  if (G.faz === 'yemek') {
    if (!p.yedi) {
      if (uzak(p, sandalye(p.i)) > 6) return git(p, sandalye(p.i), p.kontrol && Math.random() < AYAR.botKontrol ? { k: 'kokla' } : { k: 'ye' });
      return basla(p, 'ye');
    }
    p.dus = rast(3, 9); if (Math.random() < .3) konus(p, sec(LAFLAR)); return;
  }
  // bilinen katilden uzak dur
  if (p.biliyor >= 0 && G.kisi[p.biliyor].sag && G.silah.kim !== p.i && bolge(G.kisi[p.biliyor]) === bolge(p)) { p.kac = 3; return kacis(p, G.kisi[p.biliyor]); }
  if (p.rol === 'dedektif') {
    const ci = G.ceset.findIndex(c => c.bulundu && !c.incelendi);
    if (ci >= 0) return git(p, { x: G.ceset[ci].x + (G.ceset[ci].yatakta ? 0 : 18), y: G.ceset[ci].y }, { k: 'incele', kim: ci });
    if (p.sorgu) { const k = enYakin(p, G.kisi.filter(k => k.sag && k.i !== p.i && !k.uyku && !G.temiz.includes(k.i)), 90); if (k && Math.random() < .5) { if (k.i === G.ben) fisilti(k, `${KISILER[p.i].ad} seni sorguluyor.`); return basla(p, 'sorgula', { kim: k.i }); } }
  }
  const g = G.silah, oyuncuAlabilir = G.ben >= 0 && G.kisi[G.ben].sag && G.ben !== G.katil;
  if ((g.durum === 'dolap' || g.durum === 'yerde') && g.t > (oyuncuAlabilir ? 28 : 4) && !G.kisi.some(k => k.sonra?.k === 'al')) return git(p, { x: g.x, y: g.y }, { k: 'al' });
  const r = Math.random();
  if (r < AYAR.botGorev) {
    const bos = ISTASYON.map((s, i) => i).filter(i => G.istasyon[i] <= 0 && !G.kisi.some(k => k.sonra?.st === i || k.is?.st === i));
    if (bos.length) { const st = bos.sort((a, b) => uzak(ISTASYON[a], p) * rast(.4, 1.6) - uzak(ISTASYON[b], p) * rast(.4, 1.6))[0]; return git(p, ISTASYON[st], { k: 'gorev', st }); }
  }
  if (r < AYAR.botGorev + .15) return git(p, { x: ODALAR[p.i].x + 110, y: 84 });
  const v = sec(VAGONLAR); git(p, { x: v.x + rast(60, v.w - 60), y: KORIDOR + p.serit });
  p.dusSonra = rast(2, 7); if (Math.random() < .35) konus(p, sec(LAFLAR));
}
function botAlisveris() {
  const acele = G.ifsa === G.katil;
  for (let n = 0; n < 3; n++) {
    const l = Object.keys(AYAR.fiyat).filter(k => G.para >= AYAR.fiyat[k] && G.canta[k] < (k === 'bicak' ? 2 : 1));
    if (!l.length) break;
    satinAl(acele && l.includes('bicak') ? 'bicak' : sec(l));
  }
}
function katilDusun(p) {
  const canli = masumlar(), ac = G.ifsa === p.i, yalniz = gorenler(p);
  const g = G.silah;
  if (g.durum === 'yerde' && bolge(g) === bolge(p) && uzak(g, p) < 300 && yalniz.length === 0) return git(p, { x: g.x, y: g.y }, { k: 'yoket' });
  // bıçak: bölgede yalnızca kurban varsa (açığa çıktıysa fark etmez)
  if (G.canta.bicak > 0 && G.bekleme <= 0 && G.faz !== 'uyku') {
    let l = yalniz;
    const tanik = l.find(k => k.tanik);
    if (tanik || l.length === 1 || (ac && l.length)) {
      const k = tanik || l.sort((a, b) => uzak(a, p) - uzak(b, p))[0];
      if (!(k.i === G.ben && G.saat === 0 && !ac && Math.random() < .7)) {
        if (uzak(k, p) < 44) { p.yon = Math.sign(k.x - p.x) || 1; return basla(p, 'saldir', { kim: k.i }); }
        if (uzak(k, p) < 460) { git(p, { x: k.x, y: k.y }); p.avT = .35; return; }
      }
    }
    const kosan = canli.find(k => k.tanik); if (kosan) { git(p, { x: kosan.x, y: kosan.y }); p.avT = .4; return; }
  }
  if (G.faz === 'yemek') {
    if (!p.yedi) { if (uzak(p, sandalye(p.i)) > 6) return git(p, sandalye(p.i), { k: 'ye' }); return basla(p, 'ye'); }
    p.dus = rast(2, 5); return;
  }
  const canta = G.canta, bos = !canta.bicak && !canta.akrep && !canta.zehir;
  const enUcuz = AYAR.fiyat.akrep;
  if ((bos && G.para >= enUcuz) || G.para >= 200) return git(p, bavulYeri(p.i), { k: 'dukkan' });
  if (canta.zehir > 0) {
    const h = canli.filter(k => !G.tabak[k.i] && !(k.i === G.ben && G.saat === 0 && Math.random() < .5));
    const yem = vg('yemek'), kalabalik = canli.some(k => !k.uyku && bolge(k) === 'yemek');
    if (h.length && !kalabalik) { const k = sec(h); return git(p, { x: sandalye(k.i).x + 10, y: 74 }, { k: 'zehirle', kim: k.i }); }
    if (bolge(p) === 'yemek' && kalabalik && Math.random() < .5) { p.dus = 2; return; }
  }
  if (canta.akrep > 0 && G.faz === 'serbest' && G.kalan > 8) {
    const h = canli.filter(k => !G.yatak[k.i] && bolge(k) !== 'oda' + k.i && !(k.i === G.ben && G.saat === 0 && Math.random() < .5));
    if (h.length) { const k = sec(h); return git(p, yatakYeri(k.i), { k: 'akrep', kim: k.i }); }
  }
  if (G.faz === 'uyku') { if (uzak(p, yatakYeri(p.i)) > 6) return git(p, yatakYeri(p.i)); p.dus = 3; return; }
  if (canta.bicak > 0 && Math.random() < .6) { const k = sec(canli); git(p, { x: k.x, y: k.y }); p.avT = 2.5; return; }
  const b = ISTASYON.map((s, i) => i).filter(i => G.istasyon[i] <= 0);
  if (b.length && Math.random() < .75) { const st = sec(b); return git(p, ISTASYON[st], { k: 'sahte', st }); }
  const v = sec(VAGONLAR); git(p, { x: v.x + rast(60, v.w - 60), y: KORIDOR + p.serit });
}

/* ---------- Zaman ---------- */
function fazDegis() {
  if (G.faz === 'serbest') { G.faz = 'yemek'; haber('Yemek zili çaldı. Herkes kendi masasına!', 'faz'); olay('ses', 'zil'); }
  else if (G.faz === 'yemek') { G.faz = 'uyku'; haber('Işıklar söndü. Herkes odasına, uyku vakti.', 'faz'); olay('ses', 'duduk'); for (const p of G.kisi) { p.ac = !p.yedi; if (p.ac && p.sag) fisilti(p, 'Yemek yemedin: açsın ve yavaşladın.'); } }
  else {
    G.faz = 'serbest'; G.saat++;
    if (G.saat >= AYAR.toplamSaat) { G.bitti = { kazanan: 'masum', neden: 'varis' }; olay('bitti', G.bitti); return; }
    olay('ses', 'duduk');
    const olen = G.ceset.filter(c => c.yatakta && !c.bulundu);
    olen.forEach(c => c.bulundu = true);
    haber(olen.length ? `Düdük çaldı. ${olen.map(c => KISILER[c.kim].ad).join(' ve ')} uyanmadı.` : 'Düdük çaldı, herkes uyandı.', olen.length ? 'tehlike' : 'faz');
    for (const p of G.kisi) {
      p.uykusuz = !p.uyudu; if (p.uykusuz && p.sag) fisilti(p, 'Hiç uyumadın: yorgunsun ve yavaşladın.');
      p.uyku = false; p.yedi = p.uyudu = false; p.kontrol = p.sorgu = true; p.dus = rast(.5, 4);
    }
  }
  G.kalan = AYAR.sure[G.faz];
  for (const p of G.kisi) if (p.i !== G.ben && p.sag && !p.tanik && !['saldir', 'nisan'].includes(p.is?.k)) { p.is = null; p.yol = []; p.sonra = null; p.dus = Math.min(p.dus, rast(.2, 1.8)); }
  olay('faz', G.faz);
}
function adim(dt) {
  if (!G || G.bitti) return;
  G.sure += dt; G.kalan -= dt; G.bekleme -= dt; G.silah.t += dt;
  for (let i = 0; i < G.istasyon.length; i++) if (G.istasyon[i] > 0) G.istasyon[i] -= dt;
  if (G.kalan <= 0) { fazDegis(); if (G.bitti) return; }
  konusmalar(dt);
  for (const p of G.kisi) {
    if (p.soz && (p.soz.t -= dt) <= 0) p.soz = null;
    if (!p.sag) continue;
    if (p.kac > 0) p.kac -= dt;
    if (p.tanik && (p.tanik.t -= dt) <= 0) { const k = p.tanik.kim; p.tanik = null; ifsaEt(p, k); }
    if (p.zehirT > 0) { const e = p.zehirT; p.zehirT -= dt; if (e > 5 && p.zehirT <= 5) { konus(p, 'Midem…', 4); fisilti(p, 'Miden yanıyor. Yemek zehirliydi!', 'tehlike'); } if (p.zehirT <= 0) { oldur(p, 'zehir'); if (G.bitti) return; continue; } }
    if (p.uyku) { p.uykuT += dt; if (G.yatak[p.i] && p.uykuT > 4 && p.rol !== 'katil') { G.yatak[p.i] = 0; oldur(p, 'akrep'); if (G.bitti) return; } continue; }
    if (p.is) { p.hareket = false; p.is.t += dt; if (p.is.t >= p.is.T) { const s = p.is; p.is = null; bitir(p, s); if (G.bitti) return; } continue; }
    if (p.i === G.ben) continue;
    if (p.yol.length) {
      if (p.avT > 0 && (p.avT -= dt) <= 0) { p.yol = []; p.sonra = null; p.dus = 0; }
      else {
        yolla(p, dt);
        // katil yürürken fırsat kollar
        if (p.rol === 'katil' && G.canta.bicak > 0 && G.bekleme <= 0 && !p.is && G.faz !== 'uyku' && !(p.avT > 0)) { const y = gorenler(p); if (y.length === 1 && uzak(y[0], p) < 260 && Math.random() < dt * 1.2) { p.yol = []; p.sonra = null; p.dus = 0; } }
        continue;
      }
    }
    p.hareket = false;
    if (p.dusSonra) { p.dus = p.dusSonra; p.dusSonra = 0; }
    if ((p.dus -= dt) <= 0) { p.dus = rast(1, p.rol === 'katil' ? 4 : 8); botDusun(p); }
  }
  for (const c of G.ceset) {
    c.t += dt; if (c.bulundu || c.t < 1.2) continue;
    const b = bolge(c), o = G.kisi.find(k => k.sag && !k.uyku && k.rol !== 'katil' && bolge(k) === b);
    if (!o) continue;
    c.bulundu = true;
    const yanında = G.kisi.filter(k => k.sag && k.i !== o.i && bolge(k) === b && uzak(k, c) < 220);
    yanında.forEach(k => { G.suphe[k.i] += c.t < 14 ? 1 : .3; });
    haber(`${KISILER[o.i].ad}, ${yerAdi(c.x, c.y)} ${KISILER[c.kim].in} cesedini buldu.${yanında.length ? ' Yakınında: ' + yanında.map(k => KISILER[k.i].ad).join(', ') + '.' : ''}`, 'tehlike');
    olay('ses', 'alarm'); if (o.i !== G.ben) konus(o, 'İmdat!', 3);
  }
}
if (typeof module !== 'undefined') module.exports = { AYAR, KISILER, yeniOyun, adim, eylemler, yap, gecilir, rota, ISTASYON, ODALAR, yatakYeri, bavulYeri, sandalye, DOLAP, oyuncuYuru, satinAl, sor, get G() { return G; }, olayBagla: f => olay = f };
