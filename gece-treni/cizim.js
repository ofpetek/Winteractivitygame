/* Treni, manzarayı ve yolcuları çizer. Oyun kurallarına dokunmaz. */
const Ciz = (() => {
  const UST = -66, ALT = 322, BURUN = 230;
  const krem = '#f6ead2', kirmizi = '#a3213a', koyuK = '#6f1228', pirinc = '#e6b65a', ceviz = '#5a3326';
  const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const O = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  const P = (c, f, ...n) => { c.fillStyle = f; c.beginPath(); c.moveTo(n[0], n[1]); for (let i = 2; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]); c.closePath(); c.fill(); };
  const L = (c, s, g, ...n) => { c.strokeStyle = s; c.lineWidth = g; c.lineCap = 'round'; c.beginPath(); c.moveTo(n[0], n[1]); for (let i = 2; i < n.length; i += 2) c.lineTo(n[i], n[i + 1]); c.stroke(); };
  const gr = (c, x1, y1, x2, y2, ...s) => { const g = c.createLinearGradient(x1, y1, x2, y2); s.forEach((r, i) => g.addColorStop(i / (s.length - 1), r)); return g; };
  const isik = (c, x, y, r, renk) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, renk); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

  /* ----- vagonlar (bir kez çizilip saklanır) ----- */
  const DUVAR = ['#3f5f8f', '#8a6239', '#b5683a', '#4a7f60', '#77507f', '#a58a3c', '#a55672', '#5f8f95'];
  function pencere(c, x, y, w, h) {
    R(c, x - 4, y - 4, w + 8, h + 9, '#3c2018', 4); R(c, x - 3, y + h + 1, w + 6, 3, pirinc, 1);
    c.clearRect(x, y, w, h);
    c.fillStyle = 'rgba(190,225,235,.13)'; c.fillRect(x, y, w, h);
    P(c, 'rgba(255,255,255,.14)', x + w * .2, y, x + w * .42, y, x + w * .22, y + h, x, y + h);
    c.fillStyle = 'rgba(235,246,250,.75)'; for (const k of [0, 1]) { c.beginPath(); const X = k ? x + w : x, s = k ? -1 : 1; c.moveTo(X, y + h); c.lineTo(X, y + h - 9); c.quadraticCurveTo(X + s * 3, y + h - 3, X + s * 12, y + h); c.fill(); }
  }
  function duvar(c, x, w, renk, alt) { R(c, x, -46, w, 46, renk); R(c, x, -16, w, 16, alt); R(c, x, -17, w, 2, pirinc); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, 0, w, 7); }
  const lamba = (c, x, y) => { R(c, x - 2, y, 4, 7, pirinc); P(c, '#fff1c4', x - 8, y + 2, x + 8, y + 2, x + 5, y - 9, x - 5, y - 9); isik(c, x, y, 90, 'rgba(255,205,120,.34)'); };

  const ES = {
    kazan(c, m) {
      R(c, m.x, m.y - 50, m.w, m.h + 50, gr(c, m.x, 0, m.x + m.w, 0, '#26343c', '#50646e', '#1f2b32'), 14);
      for (const y of [-34, 74]) for (let i = 0; i < 9; i++) O(c, m.x + 14 + i * 18, y, 2.5, 2.5, '#8fa3ab');
      R(c, m.x + 45, 8, 80, 60, '#141c21', 30); R(c, m.x + 52, 15, 66, 50, gr(c, 0, 15, 0, 65, '#ffd36b', '#f0682b', '#9e2415'), 24);
      for (const a of [60, 76, 92, 106]) P(c, '#ffe9a0', m.x + a, 62, m.x + a + 6, 36, m.x + a + 11, 62);
      O(c, m.x + 32, -12, 15, 15, pirinc); O(c, m.x + 32, -12, 11, 11, krem); L(c, '#a3213a', 2, m.x + 32, -12, m.x + 39, -19);
      isik(c, m.x + 85, 60, 130, 'rgba(255,130,50,.5)');
    },
    vana(c, m) {
      R(c, m.x, -40, m.w, 74, '#33464f', 5);
      for (const [i, k] of [[20, '#c43245'], [50, pirinc], [80, '#c43245']]) { L(c, '#9fb2ba', 5, m.x + i, -36, m.x + i, 30); c.strokeStyle = k; c.lineWidth = 4; c.beginPath(); c.arc(m.x + i, 8, 11, 0, 7); c.stroke(); L(c, k, 3, m.x + i - 10, 8, m.x + i + 10, 8); O(c, m.x + i, 8, 3, 3, '#fff'); }
    },
    komur(c, m) { R(c, m.x, 10, m.w, 56, '#46352c', 3); for (let i = 0; i < 34; i++) O(c, m.x + 12 + (i * 37 % 94), 48 - (i * 23 % 52) * (1 - Math.abs((i * 37 % 94) - 47) / 70), 11, 9, ['#15181b', '#242a2f', '#33393f'][i % 3]); R(c, m.x, 48, m.w, 18, '#6a4a39', 2); R(c, m.x, 48, m.w, 3, '#8d6a54'); },
    masa(c, m) {
      const k = KISILER[m.kim]; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(m.x + 3, m.y + m.h, m.w, 6);
      R(c, m.x, m.y, m.w, m.h, '#fffaf0', 5); R(c, m.x, m.y + m.h - 12, m.w, 12, '#dccdb4', 4); R(c, m.x, m.y + m.h - 12, m.w, 3, k.palto);
      R(c, m.x + 25, m.y + 2, 5, 10, pirinc); P(c, '#ffe6a6', m.x + 20, m.y + 3, m.x + 35, m.y + 3, m.x + 31, m.y - 7, m.x + 24, m.y - 7); isik(c, m.x + 28, m.y, 48, 'rgba(255,205,120,.3)');
    },
    tezgah(c, m) {
      R(c, m.x, m.y - 6, m.w, 56, ceviz, 4); R(c, m.x, m.y - 6, m.w, 34, '#d9c5a2', 4); R(c, m.x, 26, m.w, 3, pirinc);
      R(c, m.x + 22, -26, 24, 36, gr(c, m.x + 22, 0, m.x + 46, 0, '#b67f2e', '#ffe09a', '#a86f22'), 9); R(c, m.x + 28, -36, 12, 11, pirinc, 3); L(c, '#8c5b1a', 3, m.x + 34, 4, m.x + 34, 12); L(c, pirinc, 3, m.x + 18, -14, m.x + 18, -4); L(c, pirinc, 3, m.x + 50, -14, m.x + 50, -4);
      for (let i = 0; i < 4; i++) { O(c, m.x + 78 + i * 13, 16, 6, 3, '#fff'); R(c, m.x + 75 + i * 13, 4, 6, 11, '#b4402a', 2); }
      for (let i = 0; i < 3; i++) O(c, m.x + 96, -2 - i * 4, 20, 5, i % 2 ? '#fff' : '#cfd8da');
    },
    piyano(c, m) { R(c, m.x, -34, m.w, 88, '#1d1416', 5); R(c, m.x + 5, -28, m.w - 10, 34, '#35232a', 3); R(c, m.x + 4, 14, m.w - 8, 18, '#fff8ea', 2); for (let i = 0; i < 15; i++) { R(c, m.x + 10 + i * 7, 14, .8, 18, '#b7a99a'); if (i % 7 !== 2 && i % 7 !== 6) R(c, m.x + 8 + i * 7, 14, 4, 11, '#1b1214'); } R(c, m.x + 42, -24, 30, 24, krem, 1); for (let i = 0; i < 4; i++) L(c, '#7b6a58', 1, m.x + 46, -19 + i * 5, m.x + 68, -19 + i * 5); O(c, m.x + 14, -22, 3, 5, '#ffe29b'); O(c, m.x + 98, -22, 3, 5, '#ffe29b'); isik(c, m.x + 56, 0, 70, 'rgba(255,205,120,.25)'); },
    telgraf(c, m) { R(c, m.x, 2, m.w, 38, '#7a4a30', 4); R(c, m.x, 2, m.w, 24, '#a26a45', 4); R(c, m.x + 10, 8, 34, 9, pirinc, 2); O(c, m.x + 38, 7, 5, 4, '#1b1214'); c.strokeStyle = '#1d3b43'; c.lineWidth = 2; for (const k of [0, 6, 12]) { c.beginPath(); c.arc(m.x + 54 + k, 8, 5, 0, 7); c.stroke(); } L(c, krem, 5, m.x + 48, 19, m.x + 74, 21); },
    dolap(c, m) { R(c, m.x, -40, m.w, 72, '#4b2a1f', 4); R(c, m.x + 5, -35, m.w - 10, 52, '#19262a', 3); R(c, m.x + 5, 20, m.w - 10, 8, '#70412f', 2); },
    soba(c, m) { R(c, m.x + 30, -46, 14, 40, '#2a3236'); R(c, m.x + 6, -14, 62, 54, gr(c, m.x, 0, m.x + 70, 0, '#1f3f46', '#3d7480', '#1b363c'), 10); R(c, m.x, -18, 74, 8, '#2a3236', 3); R(c, m.x + 20, 4, 34, 22, '#ffb24a', 6); P(c, '#e8502a', m.x + 24, 26, m.x + 31, 9, m.x + 37, 20, m.x + 43, 7, m.x + 50, 26); R(c, m.x + 12, 38, 8, 8, '#1a2225'); R(c, m.x + 54, 38, 8, 8, '#1a2225'); isik(c, m.x + 37, 22, 100, 'rgba(255,140,60,.42)'); },
    sigorta(c, m) { R(c, m.x, -40, m.w, 50, '#5d6c70', 4); R(c, m.x + 5, -35, m.w - 10, 40, '#26333a', 2); ['#e0503f', '#f0c04a', '#4fb0d8', '#77c27a'].forEach((k, i) => { L(c, k, 3, m.x + 14 + i * 15, -30, m.x + 20 + (i * 2 % 4) * 14, 0); O(c, m.x + 14 + i * 15, -30, 3, 3, krem); }); R(c, m.x + 10, 10, 54, 8, '#434f54', 2); },
    sandik(c, m) { for (const [x, y, w, h] of [[0, 4, 62, 54], [66, 12, 60, 46], [20, -36, 56, 42]]) { R(c, m.x + x, y, w, h, '#a87443', 2); R(c, m.x + x, y, w, 9, '#c99258', 2); R(c, m.x + x, y + 9, 6, h - 9, '#80532c'); R(c, m.x + x + w - 6, y + 9, 6, h - 9, '#80532c'); L(c, '#80532c', 4, m.x + x + 7, y + h - 4, m.x + x + w - 7, y + 13); } },
    bavullar(c, m) { R(c, m.x, 24, m.w, 24, '#4b3226', 2); [[4, -8, 40, 34, '#b6433a'], [48, -20, 30, 46, '#3b6f7c'], [82, 0, 34, 26, '#d4a24a'], [10, -32, 32, 22, '#7b4d78']].forEach(([x, y, w, h, k]) => { R(c, m.x + x + w / 2 - 6, y - 4, 12, 6, '#2c1c16', 2); R(c, m.x + x, y, w, h, k, 4); R(c, m.x + x + 5, y, 3, h, 'rgba(0,0,0,.25)'); R(c, m.x + x + w - 8, y, 3, h, 'rgba(0,0,0,.25)'); R(c, m.x + x, y, w, 3, 'rgba(255,255,255,.25)', 2); }); },
    fici(c, m) { for (const x of [0, 42]) { R(c, m.x + x + 2, -12, 38, 60, gr(c, m.x + x, 0, m.x + x + 40, 0, '#6b4024', '#b4774a', '#5a341d'), 10); O(c, m.x + x + 21, -11, 18, 7, '#8f5c36'); R(c, m.x + x + 1, 2, 40, 5, '#39464b'); R(c, m.x + x + 1, 32, 40, 5, '#39464b'); } },
    yatak(c, m) {
      const k = KISILER[m.kim]; R(c, m.x + 3, m.y + 4, m.w, m.h, 'rgba(0,0,0,.25)', 6);
      R(c, m.x, m.y - 26, m.w, 30, ceviz, 6); R(c, m.x + 5, m.y - 21, m.w - 10, 16, '#7d4a36', 4);
      R(c, m.x, m.y, m.w, m.h, '#fbf4e6', 6); R(c, m.x + 9, m.y + 5, m.w - 18, 22, '#fff', 8); R(c, m.x + 9, m.y + 23, m.w - 18, 4, '#dccfbb', 3);
      R(c, m.x, m.y + 38, m.w, m.h - 38, k.palto, 6); R(c, m.x, m.y + 38, m.w, 10, '#fffaf0', 3); c.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 3; i++) c.fillRect(m.x, m.y + 58 + i * 14, m.w, 4);
      R(c, m.x, m.y + m.h - 7, m.w, 9, ceviz, 3);
    },
    bavul(c, m) { const k = KISILER[m.kim]; R(c, m.x - 3, 8, m.w + 6, 22, '#6d412f', 3); R(c, m.x - 3, 8, m.w + 6, 5, '#8d5a42', 2); R(c, m.x + 18, -19, 14, 7, '#2c1c16', 3); R(c, m.x + 4, -14, m.w - 8, 25, k.koyu, 4); R(c, m.x + 4, -14, m.w - 8, 4, 'rgba(255,255,255,.3)', 3); R(c, m.x + 20, -4, 10, 6, pirinc, 1); },
    lavabo(c, m) { R(c, m.x + 12, -42, 52, 34, pirinc, 16); R(c, m.x + 15, -39, 46, 28, gr(c, 0, -39, 0, -11, '#cfe7ea', '#8db9c1'), 14); R(c, m.x, 6, m.w, 26, '#f7f4ec', 6); O(c, m.x + 38, 16, 22, 7, '#b9cdd1'); L(c, '#8b9ba0', 4, m.x + 38, 2, m.x + 38, 10); },
    kuvet(c, m) { R(c, m.x + 8, -6, 36, 60, '#fff', 14); R(c, m.x + 13, 0, 26, 48, '#bcd6da', 10); },
  };
  const ONDE = {
    koltuk(c, m) { O(c, m.x + 42, m.y + 28, 44, 6, 'rgba(0,0,0,.25)'); R(c, m.x, m.y - 20, m.w, 46, '#245a63', 12); R(c, m.x + 6, m.y - 16, m.w - 12, 26, '#327683', 9); for (const x of [26, 42, 58]) O(c, m.x + x, m.y - 4, 2, 2, pirinc); R(c, m.x - 4, m.y - 4, 12, 30, '#1c474f', 5); R(c, m.x + m.w - 8, m.y - 4, 12, 30, '#1c474f', 5); },
    sandik2(c, m) { R(c, m.x, m.y - 16, 44, 40, '#a87443', 2); R(c, m.x, m.y - 16, 44, 8, '#c99258', 2); L(c, '#80532c', 4, m.x + 4, m.y + 20, m.x + 40, m.y - 5); R(c, m.x + 48, m.y - 6, 40, 30, '#8f6036', 2); R(c, m.x + 48, m.y - 6, 40, 7, '#b27d49', 2); },
  };

  function vagonCiz(c, v) {
    const x = v.x, w = v.w, yat = !!v.odalar;
    // zemin
    c.save(); c.beginPath(); c.rect(x, -46, w, 296); c.clip();
    R(c, x, 0, w, 250, { loko: '#46555b', yemek: '#2f6b70', salon: '#7d4c2d', yuk: '#5e4029' }[v.id] || '#6b4030');
    if (v.id === 'loko') { R(c, x, 0, w, 250, '#56666d'); c.strokeStyle = '#46555b'; c.lineWidth = 2; for (let i = 0; i < w; i += 26) { c.beginPath(); c.moveTo(x + i, 0); c.lineTo(x + i, 250); c.stroke(); } for (let j = 20; j < 250; j += 40) for (let i = 13; i < w; i += 26) O(c, x + i, j, 2, 2, '#7d8f96'); duvar(c, x, w, '#2d4750', '#233940'); }
    else if (v.id === 'yemek') { for (let i = 0; i * 32 < w; i++) for (let j = 0; j < 8; j++) R(c, x + i * 32, j * 32, 32, 32, (i + j) % 2 ? '#e7d6b6' : '#2f6b70'); R(c, x + 10, 178, w - 20, 54, kirmizi, 3); R(c, x + 10, 183, w - 20, 2, pirinc); R(c, x + 10, 225, w - 20, 2, pirinc); duvar(c, x, w, '#8f2a3d', '#6a3a2a'); }
    else if (v.id === 'salon') { for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) R(c, x + i * 80 - (j % 2) * 40, j * 16, 79, 15, ['#a5683f', '#98603a', '#b07248'][(i * 2 + j) % 3]); c.save(); c.beginPath(); c.rect(x, 0, w, 250); c.clip(); O(c, x + 330, 160, 170, 62, '#1f5962'); O(c, x + 330, 160, 156, 54, '#e5c98d'); O(c, x + 330, 160, 148, 50, '#2c7480'); c.restore(); duvar(c, x, w, '#1f5660', '#5a3326'); }
    else if (v.id === 'yuk') { for (let j = 0; j < 11; j++) { R(c, x, j * 24, w, 23, ['#8a6242', '#7d583a', '#93694a'][j % 3]); for (let i = (j * 83) % 140; i < w; i += 140) R(c, x + i, j * 24, 2, 23, '#5e4029'); } duvar(c, x, w, '#7a5539', '#64432b'); for (let i = 0; i < w; i += 40) R(c, x + i, -46, 2, 46, '#5e4029'); }
    else {
      v.odalar.forEach(no => {
        const o = ODALAR[no];
        if (o.banyo) { for (let i = 0; i * 20 < o.w; i++) for (let j = 0; j < 7; j++) R(c, o.x + i * 20, j * 20, 19, 19, (i + j) % 2 ? '#dfeaea' : '#a9c8cc'); duvar(c, o.x, o.w, '#7fb0b6', '#e7efec'); }
        else { for (let j = 0; j < 8; j++) R(c, o.x, j * 18, o.w, 17, j % 2 ? '#8c5a3c' : '#966343'); R(c, o.x + 82, 40, 76, 72, KISILER[no].koyu, 4); R(c, o.x + 87, 45, 66, 62, krem, 2); R(c, o.x + 91, 49, 58, 54, KISILER[no].palto, 2); duvar(c, o.x, o.w, DUVAR[no], '#5a3326'); c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 6; i < o.w; i += 14) c.fillRect(o.x + i, -46, 5, 29); }
      });
    }
    c.restore();
    // pencereler
    if (v.id === 'yemek') for (let i = 0; i < 7; i++) pencere(c, x + 38 + i * 88, -40, 54, 27);
    if (v.id === 'salon') { pencere(c, x + 178, -40, 72, 27); pencere(c, x + 282, -41, 104, 34); }
    if (v.id === 'loko') pencere(c, x + 366, -40, 120, 27);
    if (v.id === 'yuk') pencere(c, x + 318, -42, 60, 8);
    if (yat) v.odalar.forEach(no => { const o = ODALAR[no]; if (o.banyo) return; pencere(c, o.x + 82, -40, 42, 25); });
    for (const m of MOBILYA) if (m.v === v.id && ES[m.tip]) ES[m.tip](c, m);
    if (yat) {
      // koridor
      R(c, x, 122, w, 130, '#6b4030'); R(c, x, 176, w, 62, kirmizi); R(c, x, 181, w, 2, pirinc); R(c, x, 231, w, 2, pirinc);
      for (let i = 20; i < w; i += 40) P(c, '#bb3b52', x + i, 198, x + i + 9, 207, x + i, 216, x + i - 9, 207);
      v.odalar.forEach(no => {
        const o = ODALAR[no];
        R(c, o.x, 122, o.w, 44, '#7a4432'); R(c, o.x, 118, o.w, 7, '#3a1f17'); R(c, o.x, 162, o.w, 4, '#3a1f17'); R(c, o.x, 166, o.w, 7, 'rgba(0,0,0,.25)');
        for (const a of [10, 60]) { R(c, o.x + a, 131, 44, 26, '#8f5540', 3); R(c, o.x + a + 3, 134, 38, 20, '#82493a', 2); }
        // kapı
        R(c, o.kapi - 23, 118, 46, 50, '#3a1f17', 3); R(c, o.kapi - 18, 118, 36, 58, '#8c5a3c'); R(c, o.kapi + 14, 120, 7, 48, '#b0714d', 2); O(c, o.kapi + 17, 146, 2, 2, pirinc);
        const k = KISILER[no]; R(c, o.x + 22, 126, 72, 20, pirinc, 3); R(c, o.x + 24, 128, 68, 16, k ? k.koyu : '#2f6b70', 2);
        c.fillStyle = '#fff'; c.font = '600 13px "Barlow Semi Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k ? k.ad : 'Banyo', o.x + 58, 136.5);
        // bölme duvarı
        if (o.x > x) { R(c, o.x - 5, -50, 10, 172, '#3a1f17'); R(c, o.x - 5, -50, 3, 172, '#6b4030'); }
      });
      for (const o of v.odalar.map(n => ODALAR[n])) { lamba(c, o.x + 102, 136); isik(c, o.x + 100, 40, 110, 'rgba(255,205,120,.2)'); }
    } else if (v.id !== 'loko') for (let i = v.id === 'yemek' ? 109 : 152; i < w - 40; i += v.id === 'yemek' ? 176 : 118) lamba(c, x + i, -22);
    // dış kabuk
    R(c, x - 6, -58, w + 12, 13, '#2a1712', 6); R(c, x - 6, -58, w + 12, 5, '#dcebef', 5);
    R(c, x - 6, -56, 9, 306, '#3a1f17'); R(c, x + w - 3, -56, 9, 306, '#3a1f17');
    for (const a of [x - 7, x + w - 4]) { c.fillStyle = v.id === 'loko' ? '#56666d' : '#6b4030'; if (!(v.id === 'loko' && a < x)) c.fillRect(a, 178, 11, 58); }
    const govde = v.id === 'loko' ? ['#2d4750', '#16272d'] : [kirmizi, koyuK];
    R(c, x - 6, 248, w + 12, 44, gr(c, 0, 248, 0, 292, govde[0], govde[1]), 4); R(c, x - 6, 246, w + 12, 5, '#3a1f17', 2); R(c, x - 6, 257, w + 12, 2, pirinc); R(c, x - 6, 281, w + 12, 2, pirinc);
    c.fillStyle = krem; c.font = '19px Limelight, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v.ad, x + w / 2, 270.5);
    R(c, x + 10, 290, w - 20, 8, '#151d20');
    // körük
    if (v !== VAGONLAR.at(-1)) { R(c, x + w + 4, 170, ARA - 8, 86, '#20282b'); R(c, x + w, 178, ARA, 58, '#4b565a'); for (let i = 6; i < ARA; i += 8) { R(c, x + w + i, 168, 3, 11, '#39464b'); R(c, x + w + i, 235, 3, 24, '#39464b'); } R(c, x + w, 272, ARA, 8, '#151d20'); }
    if (v.id === 'loko') {
      P(c, '#1d2f36', -6, 30, -6, 292, -96, 292, -96, 70); R(c, -150, 70, 150, 190, gr(c, 0, 70, 0, 260, '#5d7882', '#2d4750', '#122026'), 30);
      for (const a of [-128, -84, -40]) R(c, a, 70, 5, 190, pirinc);
      R(c, -116, 6, 34, 70, gr(c, -116, 0, -82, 0, '#1a2a30', '#4a636d', '#142126'), 4); R(c, -122, 0, 46, 13, '#16252b', 4); R(c, -122, -3, 46, 5, '#dcebef', 3);
      O(c, -152, 160, 12, 62, '#122026'); O(c, -150, 128, 13, 16, pirinc); O(c, -153, 128, 9, 12, '#fff8dc');
      P(c, kirmizi, -150, 262, 0, 262, 0, 292, -200, 300); P(c, koyuK, -150, 276, 0, 276, 0, 292, -200, 300);
    }
  }
  let saklanan = {}, olcek = 0;
  function vagonResmi(v, s) {
    if (s !== olcek) { saklanan = {}; olcek = s; }
    if (!saklanan[v.id]) {
      const sol = v.id === 'loko' ? BURUN : 10, t = document.createElement('canvas');
      t.width = Math.ceil((v.w + sol + ARA) * s); t.height = Math.ceil((ALT - UST) * s);
      const c = t.getContext('2d'); c.scale(s, s); c.translate(sol - v.x, -UST); vagonCiz(c, v); saklanan[v.id] = { t, sol };
    }
    return saklanan[v.id];
  }

  /* ----- yolcular ----- */
  function kisi(c, i, o = {}) {   // ayak noktası (0,0)
    const k = KISILER[i], ad = o.hareket ? Math.sin((o.yuru || 0) * .16) : 0, zip = Math.abs(ad) * 2;
    c.save(); if (!o.golgesiz) O(c, 0, 0, 14, 5, 'rgba(0,0,0,.32)');
    c.scale(o.yon < 0 ? -1 : 1, 1); c.translate(0, -zip);
    R(c, -8 + ad * 4, -11, 7, 12, '#231a1c', 3); R(c, 1 - ad * 4, -11, 7, 12, '#231a1c', 3);
    // palto
    c.fillStyle = k.palto; c.beginPath(); c.moveTo(-8, -32); c.quadraticCurveTo(0, -36, 8, -32); c.lineTo(13, -7); c.quadraticCurveTo(0, -3, -13, -7); c.closePath(); c.fill();
    c.fillStyle = k.koyu; c.beginPath(); c.moveTo(-8, -32); c.lineTo(-2, -34); c.lineTo(-4, -5); c.quadraticCurveTo(-9, -5, -13, -7); c.closePath(); c.fill();
    O(c, 3, -22, 1.3, 1.3, pirinc); O(c, 3.5, -15, 1.3, 1.3, pirinc);
    R(c, 7 - ad * 2, -30, 6, 16, k.koyu, 3); O(c, 10 - ad * 2, -13, 3, 3, k.ten);
    // kafa
    O(c, 0, -42, 11.5, 12, k.sac); if (i % 2 === 0 && i) { R(c, -12, -44, 7, 17, k.sac, 4); }
    O(c, 1.5, -40.5, 9.5, 10, k.ten); O(c, 2, -49, 9.5, 4.5, k.sac); O(c, -8.5, -41, 3.5, 7, k.sac);
    const u = o.uykuda, d = o.olu;
    if (d) for (const a of [-1, 7]) { L(c, '#2a1715', 1.5, a - 2, -43, a + 2, -39); L(c, '#2a1715', 1.5, a + 2, -43, a - 2, -39); }
    else if (u) { L(c, '#2a1715', 1.5, -3, -40, 1, -40); L(c, '#2a1715', 1.5, 5, -40, 9, -40); }
    else { O(c, 0, -41, 1.6, 2.1, '#2a1715'); O(c, 7, -41, 1.6, 2.1, '#2a1715'); }
    L(c, '#9c4a3a', 1.4, 1.5, -35, 5.5, d ? -35 : -35.6); O(c, -3, -36.5, 2, 1.3, 'rgba(214,80,70,.35)');
    if (i === 1) { P(c, k.sac, -2, -37, 3.5, -38.5, 9, -37, 3.5, -35.5); }
    const [sapka, atki, gozluk] = k.iz;
    if (gozluk) { c.strokeStyle = '#161314'; c.lineWidth = 1.7; for (const a of [0, 7.4]) { O(c, a, -41, 3.6, 3.6, 'rgba(210,240,250,.45)'); c.beginPath(); c.arc(a, -41, 3.6, 0, 7); c.stroke(); } L(c, '#161314', 1.5, -4, -41, -9, -42); }
    if (atki) { const a = { 2: '#1f7f8c', 4: '#f2e2b8', 6: '#3c4fa0' }[i]; R(c, -9, -33, 19, 7, a, 3.5); R(c, -8, -30, 6.5, 17, a, 2); R(c, -8, -18, 6.5, 2.5, 'rgba(0,0,0,.3)'); R(c, -8, -24, 6.5, 2, 'rgba(255,255,255,.45)'); }
    if (sapka) { const a = { 1: ['#3b2a22', '#a3213a'], 4: ['#f0e7da', '#cbbba4'], 5: ['#7a2340', '#e6b65a'] }[i]; if (i === 4) { R(c, -12, -58, 26, 14, a[0], 7); R(c, -13, -50, 28, 7, a[1], 4); } else { R(c, -9, -60, 21, 13, a[0], 4); O(c, 1, -48.5, 17, 3.6, a[0]); R(c, -9, -52.5, 21, 3.5, a[1]); } }
    if (o.bicak) { P(c, '#e9f1f4', 11, -20, 25, -27, 14, -15); R(c, 8, -19, 6, 5, '#3a1f17', 2); }
    if (o.silah) { R(c, 9, -20, 15, 4, '#1a2225', 1); R(c, 9, -18, 5, 8, '#6b4030', 1); }
    c.restore();
  }

  /* ----- manzara ----- */
  const cam = (c, x, y, h, f, kar) => { for (let i = 0; i < 3; i++) { const w = h * (.22 + i * .1), a = y - h + i * h * .25, b = a + h * .42; c.fillStyle = f; c.beginPath(); c.moveTo(x, a); c.quadraticCurveTo(x + w * .3, b - h * .1, x + w, b); c.quadraticCurveTo(x, b + h * .07, x - w, b); c.quadraticCurveTo(x - w * .3, b - h * .1, x, a); c.fill(); if (kar) { c.fillStyle = kar; c.beginPath(); c.moveTo(x, a); c.quadraticCurveTo(x - w * .3, b - h * .1, x - w, b); c.quadraticCurveTo(x - w * .4, b - h * .02, x - w * .1, b - h * .12); c.closePath(); c.fill(); } } };
  const say = n => { const a = Math.sin(n * 127.1) * 43758.5; return a - Math.floor(a); };
  function manzara(c, W, H, s, kx, ky, t) {
    const Y = y => (y - ky) * s, uf = Y(-108), z = az ? 0 : t;
    c.fillStyle = gr(c, 0, Math.min(0, uf - 300 * s), 0, uf, '#0d1b2a', '#17394a', '#3f7482'); c.fillRect(0, 0, W, Math.max(1, uf + 2));
    for (let i = 0; i < 60; i++) { const y = say(i + 9) * (uf - 30); if (y > 0) { c.globalAlpha = .3 + say(i) * .6; c.fillStyle = '#fff'; c.fillRect(say(i + 3) * W, y, 1.6, 1.6); } } c.globalAlpha = 1;
    const ax = W * .8, ay = Math.max(Y(-205), 34 * s); isik(c, ax, ay, 150 * s, 'rgba(255,244,214,.35)'); O(c, ax, ay, 26 * s, 26 * s, '#fff4d8'); O(c, ax - 7 * s, ay - 5 * s, 6 * s, 6 * s, '#eedfb9'); O(c, ax + 8 * s, ay + 7 * s, 4 * s, 4 * s, '#eedfb9');
    const sira = (hiz, ar, f) => { const k = (z * hiz - kx * hiz / 420) , n0 = Math.floor((-k * s - ar * s) / (ar * s)); for (let n = n0; n * ar * s + k * s < W + ar * s * 2; n++) f((n * ar + k) * s, n); };
    sira(7, 210, (x, n) => { const h = (70 + say(n) * 70) * s, w = 190 * s; P(c, '#2b5866', x - w, uf + 3, x, uf - h, x + w, uf + 3); P(c, '#8fb6c0', x - w * .26, uf - h * .74, x, uf - h, x + w * .3, uf - h * .7, x + w * .1, uf - h * .78, x + w * .02, uf - h * .64, x - w * .1, uf - h * .78); });
    c.fillStyle = gr(c, 0, uf, 0, H, '#6f9dad', '#537f94', '#274a60'); c.fillRect(0, uf, W, H - uf);
    sira(26, 34, (x, n) => cam(c, x, uf + 12 * s, (26 + say(n + 5) * 22) * s, '#1c4753'));
    sira(70, 74, (x, n) => cam(c, x + say(n) * 30 * s, Y(-84), (48 + say(n + 2) * 30) * s, '#153c48', '#8fb5c1'));
    sira(190, 250, (x, n) => { const h = (80 + say(n + 7) * 36) * s; O(c, x, Y(-52), 26 * s, 5 * s, 'rgba(30,70,85,.35)'); cam(c, x, Y(-52), h, '#0f2f3a', '#b4d0d8'); });
    sira(260, 620, x => { L(c, '#3a2a25', 5 * s, x, Y(-55), x, Y(-170)); L(c, '#3a2a25', 4 * s, x - 18 * s, Y(-160), x + 18 * s, Y(-160)); });
    // ray
    c.fillStyle = 'rgba(40,82,98,.55)'; c.fillRect(0, Y(292), W, 34 * s);
    sira(420, 30, x => R(c, x, Y(300), 13 * s, 20 * s, '#4a3329', 2)); R(c, 0, Y(303), W, 3.5 * s, '#cfdde0'); R(c, 0, Y(315), W, 4 * s, '#9fb2b8');
  }
  function onManzara(c, W, H, s, kx, ky, t) {
    const Y = y => (y - ky) * s, z = az ? 0 : t;
    for (let i = -200; i < TREN_W; i += 105) { const x = (i - kx + 60) * s; if (x < -40 * s || x > W + 40 * s) continue; const r = (i < 480 ? 19 : 14) * s, y = Y(305) - r + 3 * s; O(c, x, y, r, r, '#1b2427'); O(c, x, y, r * .72, r * .72, i < 480 ? kirmizi : '#5d6c70'); for (let a = 0; a < 3; a++) { const q = -z * 9 + a * Math.PI / 3; L(c, '#1b2427', 2.4 * s, x - Math.cos(q) * r * .7, y - Math.sin(q) * r * .7, x + Math.cos(q) * r * .7, y + Math.sin(q) * r * .7); } O(c, x, y, r * .2, r * .2, pirinc); }
    for (let n = -1; n < 9; n++) { const ar = 330, top = ar * 9, k = ((n * ar + z * 520 - kx * 1.25) % top + top) % top - 120; const x = k * s; if (x > W + 120 * s) continue; const y = Y(430 + say(n + 20) * 120); if (y - 120 * s < H) { O(c, x, y, 50 * s, 9 * s, 'rgba(30,70,85,.35)'); cam(c, x, y, (105 + say(n + 30) * 40) * s, '#0c2630', '#a9c7d1'); } }
    c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const d = .4 + say(i) * .8, x = ((say(i + 50) * W + z * 260 * d * s) % (W + 20)) - 10, y = (say(i + 90) * H + z * 70 * d) % H; c.globalAlpha = .25 + d * .4; c.beginPath(); c.arc(x, y, (.8 + d * 1.2) * s, 0, 7); c.fill(); } c.globalAlpha = 1;
  }

  /* ----- bir kare ----- */
  const izler = [];
  function ates(d) { izler.push({ ...d, t: .35 }); }
  function satirla(c, m, w) { const l = ['']; for (const k of m.split(' ')) { const a = l.at(-1) ? l.at(-1) + ' ' + k : k; if (c.measureText(a).width > w && l.at(-1)) l.push(k); else l[l.length - 1] = a; } return l; }
  function kare(cv, o) {   // o: {x, hepsi, t, dt, hedefler}
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'), s = Math.max(.7, Math.min(2.1, H / 490, W / 380)), gen = W / s;
    const kx = Math.max(-BURUN, Math.min(TREN_W - gen + 40, o.x - gen / 2)), ky = 118 - H / s * (o.orta || .54) + (az ? 0 : Math.sin(o.t * 7) * .5);
    kare.s = s; kare.kx = kx; kare.ky = ky;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); manzara(c, W, H, s, kx, ky, o.t);
    const q = dpr * s;
    for (const v of VAGONLAR) { if (v.x + v.w + ARA < kx || v.x - BURUN > kx + gen) continue; const r = vagonResmi(v, q); c.drawImage(r.t, (v.x - r.sol - kx) * s, (UST - ky) * s, r.t.width / dpr, r.t.height / dpr); }
    onManzaraOnce(c, s, kx, ky, o.t);
    c.save(); c.scale(s, s); c.translate(-kx, -ky);
    const ben = G.ben >= 0 ? G.kisi[G.ben] : null, bb = ben && !o.hepsi ? bolge(ben) : null, gor = p => !bb || bolge(p) === bb, ic = x => x > kx - 80 && x < kx + gen + 80;
    // tabaklar, dolap, kapılar
    for (let i = 0; i < 7; i++) { const x = sandalye(i).x; if (!ic(x)) continue; O(c, x + 5, 33, 13, 8, '#cbd6d8'); O(c, x + 5, 32, 12, 7, '#fff'); if (G.kisi[i].sag && !(G.faz === 'yemek' && G.kisi[i].yedi) && G.faz !== 'uyku') { O(c, x + 3, 31, 7, 4, '#a9552f'); O(c, x + 9, 31, 3, 2.5, '#6f9a45'); } if (G.tabak[i] && (o.hepsi || G.ben === G.katil)) { O(c, x + 5, 31, 8, 4.5, '#86c440'); O(c, x + 2, 27, 1.8, 1.8, '#b9e86f'); O(c, x + 9, 25, 1.5, 1.5, '#b9e86f'); } }
    if (ic(DOLAP.x)) { const a = DOLAP.x - 30; if (G.silah.durum === 'dolap') { isik(c, DOLAP.x, -8, 70, 'rgba(255,225,140,.75)'); R(c, a + 13, -14, 32, 7, '#dfe8ea', 2); R(c, a + 13, -10, 10, 15, '#8d5a42', 2); } else { R(c, a + 5, -35, 24, 52, 'rgba(150,195,205,.4)'); R(c, a + 31, -35, 24, 52, 'rgba(150,195,205,.4)'); if (G.silah.durum === 'kilitli') { R(c, a + 14, -14, 32, 6, '#33454c', 2); R(c, a + 14, -10, 9, 14, '#33454c', 2); } R(c, a + 24, 0, 12, 10, pirinc, 2); } }
    if (G.faz === 'uyku') for (const d of ODALAR) if (kilitli(d)) { R(c, d.kapi - 18, 118, 36, 48, '#9a5f42', 2); R(c, d.kapi - 12, 124, 24, 16, '#7d4a36', 2); R(c, d.kapi - 12, 144, 24, 16, '#7d4a36', 2); O(c, d.kapi + 13, 143, 2.5, 2.5, '#ff6a55'); }
    for (let i = 0; i < 7; i++) if (G.yatak[i] && (o.hepsi || G.ben === G.katil)) akrep(c, ODALAR[i].x + 43, 70);
    // işaretler
    if (o.hedefler) for (const h of o.hedefler) { if (!ic(h.x)) continue; const y = h.y - 46 + (az ? 0 : Math.sin(o.t * 4) * 3); P(c, h.ana ? kirmizi : krem, h.x, y + 13, h.x - 9, y, h.x, y - 5, h.x + 9, y); P(c, h.ana ? '#ff9aa9' : '#fff', h.x, y + 5, h.x - 4, y, h.x, y - 2, h.x + 4, y); O(c, h.x, h.y, 12, 4, h.ana ? 'rgba(163,33,58,.45)' : 'rgba(246,234,210,.4)'); }
    // derinliğe göre sırala
    const l = [];
    for (const m of MOBILYA) if (ONDE[m.tip] && ic(m.x + 40)) l.push([m.y + 26, () => ONDE[m.tip](c, m)]);
    for (const d of G.ceset) if (ic(d.x) && (gor(d))) l.push([d.y - 4, () => {
      if (d.yatakta) return yatan(c, d.kim, true);
      c.save(); c.translate(d.x, d.y); O(c, 0, 2, 32, 9, 'rgba(0,0,0,.3)'); if (d.nasil === 'bicak' || d.nasil === 'kursun') O(c, 6, 3, 20, 6, 'rgba(110,14,34,.75)'); c.translate(-24, 0); c.rotate(Math.PI / 2); c.translate(0, 0); kisi(c, d.kim, { yon: 1, olu: true, golgesiz: true }); c.restore();
      if (d.incelendi) { R(c, d.x - 5, d.y - 34, 10, 13, pirinc, 2); c.fillStyle = '#2a1712'; c.font = '700 10px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✓', d.x, d.y - 27); }
    }]);
    if (G.silah.durum === 'yerde' && gor(G.silah)) l.push([G.silah.y, () => { isik(c, G.silah.x, G.silah.y, 34, 'rgba(255,225,140,.7)'); R(c, G.silah.x - 9, G.silah.y - 4, 20, 5, '#1a2225', 1); R(c, G.silah.x - 9, G.silah.y - 2, 6, 9, '#6b4030', 1); }]);
    for (const p of G.kisi) { if (!p.sag || !ic(p.x) || !(gor(p) || p.i === G.ben)) continue; l.push([p.y, () => { if (p.uyku) return yatan(c, p.i, false, o.t); c.save(); c.translate(p.x, p.y); if (p.i === G.ben) { c.strokeStyle = krem; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, 0, 7); c.stroke(); } kisi(c, p.i, { yon: p.yon, hareket: p.hareket, yuru: p.yuru, bicak: p.is?.k === 'saldir', silah: p.is?.k === 'nisan' || (p.i === G.ben && G.silah.kim === p.i) }); c.restore(); }]); }
    if (o.hayalet) l.push([o.hayalet.y, () => { c.save(); c.globalAlpha = .55; c.translate(o.hayalet.x, o.hayalet.y - 8 + Math.sin(o.t * 3) * 3); kisi(c, G.ben, { yon: o.hayalet.yon, golgesiz: true, uykuda: true }); c.restore(); }]);
    l.sort((a, b) => a[0] - b[0]).forEach(k => k[1]());
    for (const p of G.kisi) if (p.sag && gor(p) && p.is?.k === 'nisan') { const k = G.kisi[p.is.kim]; L(c, 'rgba(255,90,80,.8)', 1.5, p.x + p.yon * 20, p.y - 19, k.x, k.y - 22); }
    for (let i = izler.length; i--;) { const a = izler[i]; L(c, `rgba(255,240,190,${a.t * 2.8})`, 4, a.x1, a.y1 - 19, a.x2, a.y2 - 22); isik(c, a.x1, a.y1 - 19, 60, `rgba(255,220,140,${a.t * 2})`); if ((a.t -= o.dt) <= 0) izler.splice(i, 1); }
    // görmediğin yerler karanlık
    const kara = (x, y, w, h, a = .7) => { c.fillStyle = `rgba(12,24,33,${a})`; c.fillRect(x, y, w, h); };
    for (const v of VAGONLAR) { if (v.x + v.w < kx || v.x > kx + gen) continue; if (!v.odalar) { if (bb && bb !== v.id) kara(v.x, -46, v.w, 294); } else { if (bb && bb !== v.id) kara(v.x, 122, v.w, 126); for (const n of v.odalar) if (bb && bb !== 'oda' + n) kara(ODALAR[n].x, -46, ODA_W, 168); } }
    if (G.faz === 'uyku') { c.fillStyle = 'rgba(14,30,52,.42)'; c.fillRect(-8, -46, TREN_W + 16, 294); }
    // konuşma balonları
    const yz = Math.max(13 / s, 11); c.textBaseline = 'middle'; c.textAlign = 'center';
    for (const p of G.kisi) {
      if (!p.sag || !ic(p.x) || !(gor(p) || p.i === G.ben)) continue;
      const ust = p.y - 66 - (KISILER[p.i].iz[0] ? 4 : 0);
      if (p.soz) {
        c.font = `600 ${yz}px Barlow, sans-serif`; const sl = satirla(c, p.soz.m, 165), w = Math.max(...sl.map(a => c.measureText(a).width)) + 18, h = sl.length * yz * 1.25 + 11;
        const x = Math.max(kx + w / 2 + 6, Math.min(kx + gen - w / 2 - 6, p.x)), y = Math.max(ust - h - 4, ky + 110 / s);
        R(c, x - w / 2, y, w, h, p.soz.m === '!' ? kirmizi : '#fffaf0', 9); P(c, p.soz.m === '!' ? kirmizi : '#fffaf0', p.x - 6, y + h - 1, p.x + 6, y + h - 1, p.x, y + h + 8);
        c.fillStyle = p.soz.m === '!' ? '#fff' : '#2a1712'; sl.forEach((a, i) => c.fillText(a, x, y + 6 + yz * .62 + i * yz * 1.25));
      } else if (!p.uyku) { c.font = `600 ${yz}px "Barlow Semi Condensed", sans-serif`; const m = KISILER[p.i].ad + (p.i === G.ben ? ' (sen)' : ''), w = c.measureText(m).width + 10; R(c, p.x - w / 2, ust - yz * .7, w, yz * 1.35, 'rgba(20,32,40,.72)', 4); c.fillStyle = '#fff'; c.fillText(m, p.x, ust); }
      if (p.is && !['sohbet', 'uyu'].includes(p.is.k) && (p.i === G.ben || p.is.k !== 'sahte')) { R(c, p.x - 20, p.y + 8, 40, 6, 'rgba(20,32,40,.8)', 3); R(c, p.x - 19, p.y + 9, 38 * Math.min(1, p.is.t / p.is.T), 4, p.is.k === 'saldir' ? '#ff6a55' : krem, 2); }
    }
    c.restore(); onManzara(c, W, H, s, kx, ky, o.t);
  }
  function onManzaraOnce(c, s, kx, ky, t) { // farlar ve duman
    const X = x => (x - kx) * s, Y = y => (y - ky) * s; if (X(-160) < -400) return;
    const g = c.createLinearGradient(X(-155), 0, X(-420), 0); g.addColorStop(0, 'rgba(255,244,200,.75)'); g.addColorStop(1, 'rgba(255,244,200,0)'); P(c, g, X(-155), Y(120), X(-420), Y(60), X(-420), Y(300), X(-155), Y(138));
    for (let i = 0; i < 9; i++) { const a = az ? i / 9 : ((t * .32 + i / 9) % 1); c.globalAlpha = (1 - a) * .6; O(c, X(-98 + a * 330), Y(-6 - a * 120 - Math.sin(a * 9 + i) * 8), (12 + a * 42) * s, (10 + a * 30) * s, '#e6eff0'); } c.globalAlpha = 1;
  }
  function yatan(c, i, olu, t = 0) {
    const o = ODALAR[i], k = KISILER[i]; c.save(); c.beginPath(); c.rect(o.x + 8, -40, 70, 92); c.clip(); c.translate(o.x + 42, 64); kisi(c, i, { yon: 1, uykuda: !olu, olu, golgesiz: true }); c.restore();
    R(c, o.x + 12, 40, 62, 58, k.palto, 6); R(c, o.x + 12, 40, 62, 10, '#fffaf0', 3); R(c, o.x + 22, 56, 42, 34, 'rgba(255,255,255,.14)', 14);
    if (!olu) { c.fillStyle = krem; c.textAlign = 'center'; for (let a = 0; a < 3; a++) { const f = (t * .5 + a / 3) % 1; c.globalAlpha = 1 - f; c.font = `700 ${10 + f * 8}px Barlow, sans-serif`; c.fillText('z', o.x + 62 + f * 16, 8 - f * 34); } c.globalAlpha = 1; }
  }
  function akrep(c, x, y) { O(c, x, y, 7, 5, '#2a1712'); O(c, x + 7, y, 4, 3.5, '#45241a'); for (const a of [-1, 1]) { L(c, '#2a1712', 1.6, x + 8, y + a * 3, x + 14, y + a * 6); O(c, x + 15, y + a * 6, 2.6, 2, '#a3213a'); for (const b of [-4, 0, 4]) L(c, '#2a1712', 1.2, x + b, y + a * 4, x + b - 2, y + a * 9); } c.strokeStyle = '#2a1712'; c.lineWidth = 3; c.beginPath(); c.arc(x - 9, y - 6, 6, 1.2, 4.9); c.stroke(); O(c, x - 7, y - 12, 2.3, 2.3, '#a3213a'); }
  function portre(cv, i, ek = {}) { const c = cv.getContext('2d'), w = cv.width, h = cv.height; c.clearRect(0, 0, w, h); c.save(); const s = h / (ek.boy || 46); c.scale(s, s); c.translate(w / s / 2 - 1, ek.ayak || 64); kisi(c, i, { yon: 1, golgesiz: !ek.ayak, ...ek }); c.restore(); }
  return { kare, portre, ates, sifirla: () => { saklanan = {}; } };
})();
