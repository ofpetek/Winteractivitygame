/* Ekranlar, tuşlar, sesler, mini görevler ve ana döngü. */
{
const $ = i => document.getElementById(i), sahne = $('sahne'), UC = Ciz3.kur(sahne), Cz = UC ? Ciz3 : Ciz, kart = $('kart'), perde = $('perde');
const ROL = {
  katil: { ad: 'Katil', is: ['Kimse görmeden öldür, her cinayette 150 ₺ kazan.', 'Odandaki gizli bavuldan bıçak, zehirli yemek ve akrep al.', 'Kars’a varmadan en fazla bir yolcu kalsın.'] },
  dedektif: { ad: 'Dedektif', is: ['Cesetleri incele: her biri katilin bir özelliğini ele verir.', 'Her saat bir yolcuyu sorgulayabilirsin.', 'Silah dolabı açılınca silahı alıp katili vurabilirsin.'] },
  masum: { ad: 'Masum', is: ['Yolcularla birlikte 10 görev yapın, silah dolabı açılsın.', 'Yolcularla konuş, kimin yabancı odadan çıktığını öğren.', 'Yemeğini ve yatağını yoklamayı unutma: saatte tek hakkın var.'] },
};
const FAZ = { serbest: 'Serbest saat', yemek: 'Yemek vakti', uyku: 'Uyku vakti' };
const IK = {
  bicak: '<svg class="ik" viewBox="0 0 24 24"><path d="M4 20l5-5M8 14l2 2M10 14L20 3c1 6-3 11-8 13z"/></svg>',
  zehir: '<svg class="ik" viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M8 14h8"/></svg>',
  akrep: '<svg class="ik" viewBox="0 0 24 24"><ellipse cx="11" cy="14" rx="4" ry="3"/><path d="M7 14C2 13 3 5 8 5M8 5l2 1M15 13l4-3 2 1M15 15l4 3 2-1M9 17l-1 3M12 17v3M10 11L9 9M13 11l1-2"/></svg>',
};
let ekran = 'giris', T = 0, son = 0, oyuncu = false, hayalet = null, isaret = Array(7).fill(0), panel = null, mini = null, kamX = 900, kamY = 206, acilis = 0, goz = { yaw: -.35, pitch: -.12 }, gozHedef = null, sonHedef = null, kes = false, konusan = -1, saldiri = false, adimlar = {}, sonEylem = '', bitisT = 0;
let sakla = { tur: 0, masum: 0, katil: 0, ses: true };
try { Object.assign(sakla, JSON.parse(localStorage.getItem('gece-treni') || '{}')); } catch {}
const kaydet = () => { try { localStorage.setItem('gece-treni', JSON.stringify(sakla)); } catch {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- Ses ---------- */
let ac, ana, gurultu, rayT = 0;
function sesKur() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); ana = ac.createGain(); ana.gain.value = sakla.ses ? .5 : 0; ana.connect(ac.destination);
    gurultu = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ac = null; }
}
const gozde = () => UC && Ciz3.gozde();
const aciF = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const yonu = (p, h) => Math.atan2(p.x - h.x, p.y - h.y);   // p noktasından h noktasına bakış açısı
function nota(f, t = 0, s = .2, v = .2, tip = 'sine', f2) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + t; o.type = tip; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + s); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .01); g.gain.exponentialRampToValueAtTime(.001, a + s); o.connect(g).connect(ana); o.start(a); o.stop(a + s + .02); }
function hisir(t, s, v, f, q = 1, pan = 0) { if (!ac) return; const b = ac.createBufferSource(), g = ac.createGain(), k = ac.createBiquadFilter(), a = ac.currentTime + t; b.buffer = gurultu; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.001, a + s); b.connect(k).connect(g); if (pan && ac.createStereoPanner) { const s2 = ac.createStereoPanner(); s2.pan.value = pan; g.connect(s2).connect(ana); } else g.connect(ana); b.start(a, Math.random() * .5); b.stop(a + s); }
const SES = {
  zil: () => [0, .28, .56].forEach(t => { nota(1180, t, .5, .16); nota(1770, t, .4, .06); }),
  duduk: () => [0, .55].forEach((t, i) => [392, 494, 587].forEach(f => nota(f, t, i ? 1.2 : .4, .06, 'sawtooth'))),
  gorev: () => [523, 659, 784].forEach((f, i) => nota(f, i * .09, .25, .16, 'triangle')),
  dolap: () => [392, 523, 659, 1046].forEach((f, i) => nota(f, i * .12, .5, .16, 'triangle')),
  ipucu: () => [440, 554, 440].forEach((f, i) => nota(f, i * .12, .3, .14, 'triangle')),
  para: () => [988, 1319].forEach((f, i) => nota(f, i * .08, .25, .14, 'square')),
  alarm: () => [0, .2, .4].forEach(t => nota(330, t, .18, .16, 'sawtooth', 220)),
  bicak: () => { hisir(0, .18, .7, 3200, 2); nota(150, .05, .3, .35, 'sine', 50); },
  ciglik: () => nota(700, 0, .6, .16, 'sawtooth', 1250),
  al: () => { hisir(0, .06, .5, 2500, 3); hisir(.12, .06, .5, 1800, 3); },
  ates: () => { hisir(0, .5, 1, 900, .5); nota(130, 0, .4, .6, 'sine', 35); },
  tik: () => nota(620, 0, .07, .1, 'triangle'), yanlis: () => nota(190, 0, .22, .14, 'square', 130),
};
const cal = k => { if (k && SES[k]) SES[k](); };

// Yolcuların sesi: cihazda Türkçe ses varsa gerçekten konuşurlar, yoksa mırıldanırlar.
let trSes = [];
const sesleriBul = () => { try { trSes = speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang)); } catch {} };
sesleriBul(); try { speechSynthesis.addEventListener('voiceschanged', sesleriBul); } catch {}
const TON = [.85, .6, 1.25, .95, 1.1, 1.45, 1.3];
function seslendir(i, m) {
  if (!sakla.ses || ekran !== 'oyun') return;
  const soru = panel === 'konus';
  if (trSes.length) {
    try {
      if (soru) speechSynthesis.cancel(); else if (speechSynthesis.pending || speechSynthesis.speaking && Math.random() < .4) return;
      const u = new SpeechSynthesisUtterance(m.replace(/[“”…]/g, ' ')); u.lang = 'tr-TR'; u.voice = trSes[i % trSes.length]; u.pitch = TON[i]; u.rate = 1.08; u.volume = .9; speechSynthesis.speak(u); return;
    } catch {}
  }
  const n = Math.min(16, Math.ceil(m.length / 2.6)); for (let k = 0; k < n; k++) nota(210 * TON[i] * (1 + .22 * Math.sin(k * 2.3 + m.charCodeAt(k % m.length))), k * .085, .075, .09, 'triangle');
}

/* ---------- Haberler ---------- */
function haberYaz(m, tur) {
  const p = document.createElement('p'); p.className = tur; p.textContent = m; $('haber').append(p);
  while ($('haber').children.length > 4) $('haber').firstChild.remove();
  setTimeout(() => p.remove(), 4500 + m.length * 55);
}
olay = (k, v) => {
  if (ekran !== 'oyun') return;
  if (k === 'haber') haberYaz(v.m, v.tur);
  else if (k === 'ses') cal(v);
  else if (k === 'soz') { const b = G.kisi[G.ben]; if (v.kim !== G.ben && (hayalet ? Math.abs(hayalet.x - G.kisi[v.kim].x) < 260 : !b.uyku && bolge(b) === bolge(G.kisi[v.kim]))) { seslendir(v.kim, v.m); const b2 = hayalet || b; if (gozde() && panel !== 'konus' && v.m.length > 1 && Math.abs(aciF(goz.yaw, yonu(b2, G.kisi[v.kim]))) > .6) haberYaz(`${KISILER[v.kim].ad}: “${v.m}”`, ''); } }
  else if (k === 'ates') { Cz.ates(v); cal('ates'); }
  else if (k === 'oldun') { kapat(); hayalet = { x: G.kisi[G.ben].x, y: G.kisi[G.ben].y, yon: 1 }; haberYaz({ bicak: 'Bıçaklandın.', zehir: 'Yediğin yemek zehirliydi.', akrep: 'Uykunda seni akrep soktu.', kursun: 'Vuruldun.' }[v.nasil], 'tehlike'); }
  else if (k === 'faz') { if (v !== 'serbest' && panel === 'mini') kapat(); }
  else if (k === 'bitti') { kapat(); bitisT = 1.8; }
};

/* ---------- Paneller ---------- */
function goster(ad, html, { koyu = true, alt = false } = {}) { if (document.pointerLockElement) document.exitPointerLock(); panel = ad; kart.innerHTML = html; perde.className = (koyu ? 'koyu ' : '') + (alt ? 'alt' : ''); perde.hidden = false; kart.scrollTop = 0; kart.querySelectorAll('canvas[data-k]').forEach(c => Cz.portre(c, +c.dataset.k, c.dataset.tam ? { boy: 78, ayak: 71 } : {})); (kart.querySelector('[autofocus]') || kart).focus({ preventScroll: true }); }
function kapat() { panel = null; konusan = -1; mini?.dur?.(); mini = null; perde.hidden = true; kart.innerHTML = ''; document.activeElement?.blur?.(); }
const bas = m => `<div class="bas"><h2>${m}</h2><button data-kapat aria-label="Kapat"><svg class="ik" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>`;
const izMetni = i => KISILER[i].iz.map((v, t) => v ? IZLER[t].var : '').filter(Boolean).join(', ') || 'şapkasız, atkısız, gözlüksüz';
kart.addEventListener('click', e => { if (e.target.closest('[data-kapat]')) kapat(); });
perde.addEventListener('pointerdown', e => { if (e.target === perde && ['defter', 'dukkan', 'konus', 'mini'].includes(panel)) kapat(); });

function turBaslat() {
  sesKur(); kapat(); yeniOyun(true); if (ekran === 'giris') acilis = 2.6; ekran = 'rol'; hayalet = null; isaret.fill(0); $('haber').innerHTML = ''; sonEylem = ''; kamX = G.kisi[G.ben].x;
  $('giris').hidden = true; $('oyun').hidden = true;
  const r = G.kisi[G.ben].rol, k = KISILER[G.ben];
  goster('rol', `<div class="rol ${r}"><canvas width="240" height="300" data-k="${G.ben}" data-tam="1"></canvas><div><p>Sen ${k.ad}. Bu turdaki rolün:</p><h2>${ROL[r].ad}</h2></div></div>
    <ul>${ROL[r].is.map(s => `<li>${s}</li>`).join('')}</ul>
    <p>${gozde() ? (matchMedia('(hover:none)').matches ? 'Sol yarıyı sürükleyerek yürü, sağ yarıyı sürükleyerek etrafına bak. Yerdeki ışıklı iz seni hedefe götürür.' : 'WASD ile yürü, fareyle etrafına bak (ekrana bir kez tıkla, bırakmak için Esc). Yerdeki ışıklı iz seni hedefe götürür; ilk eylemin tuşu E.') : matchMedia('(hover:none)').matches ? 'Yürümek için ekranın sol yarısını sürükle. Yapabileceklerin sağ altta belirir.' : 'WASD ya da ok tuşlarıyla yürü. Yapabileceklerin sağ altta belirir; ilk eylemin tuşu E.'}</p>
    <button class="ana" id="tamam" autofocus>Yolculuğa başla</button>`);
  $('tamam').onclick = () => { kapat(); ekran = 'oyun'; $('oyun').hidden = false; cal('duduk'); goz = { yaw: -.35, pitch: -.12 }; if (gozde()) gecis(); ciz0(); haberYaz('Saat 00:00. Tren Kars’a doğru yola çıktı.', 'faz'); };
}
function gecis() { kes = true; const g = $('gecis'); g.classList.remove('ac'); void g.offsetWidth; g.classList.add('ac'); }
function sonEkrani() {
  ekran = 'son'; $('oyun').hidden = true; try { speechSynthesis.cancel(); } catch {}
  const b = G.bitti, ben = G.kisi[G.ben], kazandin = (b.kazanan === 'katil') === (ben.rol === 'katil'), k = KISILER[G.katil];
  sakla.tur++; sakla[b.kazanan]++; if (kazandin) sakla.kazanc = (sakla.kazanc || 0) + 1; kaydet();
  const neden = { vuruldu: `${k.ad} vuruldu, yolcular kurtuldu.`, varis: 'Tren Kars’a vardı ve polis bindi. Sağ kalanlar kurtuldu.', bitti: 'Trende katilden başka en fazla bir kişi kaldı.' }[b.neden];
  cal(kazandin ? 'dolap' : 'alarm');
  goster('son', `<div class="rol katil"><canvas width="240" height="300" data-k="${G.katil}" data-tam="1"></canvas><div><p>${kazandin ? 'Kazandın' : 'Kaybettin'}. Katil:</p><h2>${k.ad}${G.ben === G.katil ? ' (sen)' : ''}</h2><p>${neden}</p></div></div>
    <ul><li>Dedektif: ${KISILER[G.kisi.find(p => p.rol === 'dedektif').i].ad}${ben.rol === 'dedektif' ? ' (sen)' : ''}.</li><li>Katil ${G.oldurulen} kişiyi öldürdü.</li><li>Yolcular ${G.toplamGorev} görev yaptı.</li><li>Şimdiye dek ${sakla.tur} turda ${sakla.kazanc || 0} galibiyetin var.</li></ul>
    <button class="ana" id="yeni" autofocus>Yeni tur, yeni rol</button>`);
  $('yeni').onclick = turBaslat;
}
function defterAc() {
  if (panel === 'defter') return kapat();
  const M = ['İşaretle', 'Şüpheli', 'Temiz'];
  goster('defter', bas('Defter') + `<p>${G.ipucu.length ? 'Katil ' + G.ipucu.map(u => u.v ? IZLER[u.t].var : IZLER[u.t].yok).join(', ') + '.' : 'Henüz katile dair bir iz yok.'} ${G.ifsa >= 0 ? `Görgü tanığı var: ${KISILER[G.ifsa].ad}!` : ''}</p>` +
    G.kisi.map(p => { const olu = !p.sag && (p.i === G.ben || G.ceset.some(c => c.kim === p.i && c.bulundu)), uyan = G.ipucu.every(u => KISILER[p.i].iz[u.t] === u.v) && !G.temiz.includes(p.i);
      return `<div class="yolcu ${olu ? 'olu' : ''} ${uyan ? '' : 'elendi'}"><canvas width="100" height="100" data-k="${p.i}"></canvas><span><b>${KISILER[p.i].ad}</b>${p.i === G.ben ? ' (sen)' : ''}<small>${olu ? 'öldü' : izMetni(p.i) + (G.temiz.includes(p.i) ? '. Tanığı var' : G.sorguKaydi[p.i] ? '. Sorguda çelişti' : '')}</small></span>${p.i === G.ben || olu ? '' : `<button data-i="${p.i}" data-m="${isaret[p.i]}">${M[isaret[p.i]]}</button>`}</div>`; }).join(''));
  kart.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; isaret[i] = (isaret[i] + 1) % 3; b.dataset.m = isaret[i]; b.textContent = M[isaret[i]]; });
}
function dukkanAc() {
  const MAL = [['bicak', 'Bıçak', 'Yanındaki birini hemen öldürür. Tek kullanımlık.'], ['zehir', 'Zehir', 'Yemekli vagonda birinin tabağına koy. Yiyen biraz sonra ölür.'], ['akrep', 'Akrep', 'Birinin yatağına bırak. Uykusunda sokar.']];
  const ciz = () => {
    goster('dukkan', bas('Gizli bavul') + `<p>Paran: <b>${G.para} ₺</b></p>` + MAL.map(([k, a, m]) => `<div class="mal">${IK[k]}<span><b>${a}</b>, sende ${G.canta[k]}<small>${m}</small></span><button class="ana" data-al="${k}" ${G.para < AYAR.fiyat[k] || G.canta[k] >= 2 ? 'disabled' : ''}>${AYAR.fiyat[k]} ₺</button></div>`).join(''));
    kart.querySelectorAll('[data-al]').forEach(b => b.onclick = () => { if (satinAl(b.dataset.al)) { cal('para'); ciz(); } });
  };
  ciz();
}
function konusAc(kim) {
  const K = KISILER[kim];
  dinlet(kim, 5); gozHedef = yonu(G.kisi[G.ben], G.kisi[kim]);
  goster('konus', bas(K.ad) + `<div class="konus"><canvas width="152" height="152" data-k="${kim}"></canvas><p id="yanit" aria-live="polite">Efendim?</p></div><div class="sira" id="sorular"></div>`, { koyu: false, alt: true });
  const sorular = () => {
    $('sorular').innerHTML = [['nerede', 'Neredeydin?'], ['gordun', 'Bir şey gördün mü?'], ['kim', 'Kimden şüpheleniyorsun?'], ['sucla', 'Birini suçla']].map(([k, m]) => `<button data-s="${k}">${m}</button>`).join('');
    $('sorular').querySelectorAll('button').forEach(b => b.onclick = () => {
      if (b.dataset.s !== 'sucla') return yanitla(sor(kim, b.dataset.s));
      dinlet(kim, 6); $('yanit').textContent = 'Sence katil kim?';
      $('sorular').innerHTML = G.kisi.filter(p => p.sag && p.i !== G.ben).map(p => `<button data-h="${p.i}">${KISILER[p.i].ad}</button>`).join('');
      $('sorular').querySelectorAll('button').forEach(h => h.onclick = () => { yanitla(sor(kim, 'sucla', +h.dataset.h)); if (panel === 'konus') sorular(); });
    });
  };
  const yanitla = m => { if (m) $('yanit').textContent = m; else kapat(); };
  konusan = kim;
  mini = { kare() { const p = G.kisi[kim], b = G.kisi[G.ben]; if (!p.sag || p.uyku || uzak(p, b) > 130 || bolge(p) !== bolge(b)) kapat(); } };
  sorular();
}

/* ---------- Mini görevler ---------- */
const nokta = (n, d) => `<div class="nokta">${Array.from({ length: n }, (_, i) => `<i class="${i < d ? 'd' : ''}"></i>`).join('')}</div>`;
const MINI = {
  zaman(g, bit) {
    let n = 0, p = 0, y = 1, b = .4;
    g.innerHTML = `<p>İbre sarı bölgedeyken at. Üç isabet yeter.</p><div class="ray"><i class="b"></i><i class="g"></i></div><div id="nk">${nokta(3, 0)}</div><button class="ana" id="at">At</button>`;
    const B = g.querySelector('.b'), I = g.querySelector('.g'), yer = () => { b = rast(.08, .7); B.style.left = b * 100 + '%'; B.style.width = '20%'; }; yer();
    $('at').onclick = () => { if (p >= b && p <= b + .2) { n++; cal('tik'); hisir(0, .2, .3, 700); if (n === 3) return bit(); yer(); } else { n = Math.max(0, n - 1); cal('yanlis'); } $('nk').innerHTML = nokta(3, n); };
    return { kare(dt) { p += y * dt * (.75 + n * .15); if (p > 1) { p = 1; y = -1; } if (p < 0) { p = 0; y = 1; } I.style.left = p * 100 + '%'; }, tus: () => $('at').click() };
  },
  doldur(g, bit) {
    let n = 0, s = 0, basili = false, b = .6;
    g.innerHTML = `<p>Basılı tut, çizgilerin arasında bırak. İki kez.</p><div class="tup"><i class="s"></i><i class="b"></i></div><div id="nk">${nokta(2, 0)}</div><button class="ana" id="tut" style="touch-action:none">Basılı tut</button>`;
    const S = g.querySelector('.s'), B = g.querySelector('.b'), yer = () => { b = rast(.42, .78); B.style.bottom = b * 100 + '%'; B.style.height = '15%'; }; yer();
    const birak = () => { if (!basili) return; basili = false; if (s >= b - .01 && s <= b + .16) { n++; cal('tik'); if (n === 2) return bit(); yer(); } else cal('yanlis'); s = 0; $('nk').innerHTML = nokta(2, n); };
    const t = $('tut'); t.onpointerdown = e => { basili = true; try { t.setPointerCapture(e.pointerId); } catch {} }; t.onpointerup = t.onpointercancel = birak; t.oncontextmenu = e => e.preventDefault();
    return { kare(dt) { if (basili) { s += dt * .5; if (s > 1) birak(); } S.style.height = s * 100 + '%'; }, tus: () => basili = true, tusBirak: birak };
  },
  tekrar(g, bit) {
    const R = ['#a3213a', '#1f5660', '#a8761c', '#5c3a78'], A = ['Do', 'Mi', 'Sol', 'Si'], dz = Array.from({ length: 4 }, () => Math.floor(rast(4))); let n = 0, oynar = true, z = [];
    g.innerHTML = `<p>Sırayı dinle, sonra aynısını bas.</p><div class="nota">${A.map((a, i) => `<button data-n="${i}" style="background:${R[i]}">${a}</button>`).join('')}</div><div id="nk">${nokta(4, 0)}</div>`;
    const bt = [...g.querySelectorAll('[data-n]')], yak = i => { nota([262, 330, 392, 494][i], 0, .35, .25, 'triangle'); bt[i].classList.add('y'); z.push(setTimeout(() => bt[i].classList.remove('y'), 300)); };
    const cal4 = () => { oynar = true; n = 0; $('nk').innerHTML = nokta(4, 0); dz.forEach((d, i) => z.push(setTimeout(() => yak(d), 500 + i * 480))); z.push(setTimeout(() => oynar = false, 500 + 4 * 480)); }; cal4();
    bt.forEach((b, i) => b.onclick = () => { if (oynar) return; yak(i); if (dz[n] === i) { n++; $('nk').innerHTML = nokta(4, n); if (n === 4) { oynar = true; z.push(setTimeout(bit, 350)); } } else { cal('yanlis'); cal4(); } });
    return { dur: () => z.forEach(clearTimeout), rakam: i => bt[i]?.click() };
  },
  kablo(g, bit) {
    const R = [['#a3213a', '●'], ['#1f5660', '▲'], ['#a8761c', '■'], ['#5c3a78', '◆']], a = karistir([0, 1, 2, 3]), b = karistir([0, 1, 2, 3]); let s = -1, n = 0;
    g.innerHTML = `<p>Soldaki kablolara, sağdaki aynı işareti bağla.</p><div class="kablo"><svg></svg>${[a, b].map((l, t) => `<div>${l.map(k => `<button data-t="${t}" data-c="${k}" style="background:${R[k][0]}" aria-label="${['sol', 'sağ'][t]} ${R[k][1]}">${R[k][1]}</button>`).join('')}</div>`).join('')}</div>`;
    g.querySelectorAll('[data-t]').forEach(x => x.onclick = () => {
      const k = +x.dataset.c; if (x.dataset.ok) return;
      if (x.dataset.t === '0') { s = k; g.querySelectorAll('.y').forEach(q => q.classList.remove('y')); x.classList.add('y'); cal('tik'); return; }
      if (s < 0) return; if (k !== s) return cal('yanlis');
      const sol = g.querySelector(`[data-t="0"][data-c="${k}"]`), W = g.querySelector('.kablo').getBoundingClientRect(), o = e => { const r = e.getBoundingClientRect(); return [r.left - W.left + r.width / 2, r.top - W.top + r.height / 2]; }, [x1, y1] = o(sol), [x2, y2] = o(x);
      g.querySelector('svg').innerHTML += `<path d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}" stroke="${R[k][0]}" stroke-width="8" fill="none"/>`;
      sol.dataset.ok = x.dataset.ok = 1; sol.classList.remove('y'); s = -1; cal('tik'); if (++n === 4) setTimeout(bit, 300);
    });
    return {};
  },
  sirala(g, bit) {
    const l = karistir([1, 2, 3, 4, 5]), kg = [4, 9, 15, 22, 30].map(k => k + Math.floor(rast(4))); let n = 5;
    g.innerHTML = `<p>En ağırdan en hafife doğru sırayla dokun.</p><div class="dizi">${l.map(k => `<button data-k="${k}" style="width:62px;height:${62 + Math.floor(rast(3)) * 18}px">${kg[k - 1]}<br>kg</button>`).join('')}</div>`;
    g.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (b.classList.contains('y')) return; if (+b.dataset.k === n) { b.classList.add('y'); cal('tik'); if (--n === 0) bit(); } else { cal('yanlis'); n = 5; g.querySelectorAll('.y').forEach(x => x.classList.remove('y')); } });
    return {};
  },
  sil(g, bit) {
    g.innerHTML = '<p>Parmağınla ya da fareyle ovarak camı temizle.</p><canvas id="buz" width="480" height="220"></canvas>';
    const k = $('buz'), c = k.getContext('2d'), iz = new Set(); let son = null, tamam = false;
    k.style.background = 'linear-gradient(#26505f,#7fb0b4 60%,#dcebef 61%)';
    c.fillStyle = '#e4f1f4'; c.fillRect(0, 0, 480, 220); c.strokeStyle = '#b9d6dd'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = rast(480), y = rast(220); for (let a = 0; a < 6; a++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a * 1.047) * 20, y + Math.sin(a * 1.047) * 20); c.stroke(); } }
    c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineWidth = 62;
    const ov = (x, y) => { if (tamam) return; c.beginPath(); c.moveTo(...(son || [x, y])); c.lineTo(x + .1, y); c.stroke(); const a = son || [x, y]; for (let q = 0; q <= 1; q += .2) { const X = a[0] + (x - a[0]) * q, Y = a[1] + (y - a[1]) * q; for (const [i, j] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) { const u = Math.floor((X + i) / 40), w = Math.floor((Y + j) / 40); if (u >= 0 && u < 12 && w >= 0 && w < 6) iz.add(u + ',' + w); } } son = [x, y]; if (iz.size > 54) { tamam = true; bit(); } };
    const yer = e => { const r = k.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 480, (e.clientY - r.top) / r.height * 220]; };
    k.onpointerdown = e => { son = null; try { k.setPointerCapture(e.pointerId); } catch {} ov(...yer(e)); }; k.onpointermove = e => { if (e.buttons) ov(...yer(e)); }; k.onpointerup = () => son = null;
    return { tus: () => { son = null; for (let i = 0; i < 3; i++) { son = null; ov(rast(480), rast(220)); } } };
  },
};
function miniAc(st) {
  const s = ISTASYON[st]; goster('mini', bas(s.ad) + '<div id="mg" style="display:grid;gap:14px"></div>', { koyu: false });
  mini = MINI[s.tip]($('mg'), () => { kapat(); const p = G.kisi[G.ben]; if (!p.sag || G.bitti) return; gorevBitti(p, st); if (G.silah.durum === 'kilitli') haberYaz(`Görev tamam: ${G.gorev}/${AYAR.gorevHedefi}`, 'para'); });
}

/* ---------- Tuşlar ve dokunma ---------- */
const basili = new Set(), TUS = ['E', 'Q', 'R', 'F', 'C'], YON = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
addEventListener('keydown', e => {
  if (ekran !== 'oyun' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (YON[e.code]) { basili.add(e.code); e.preventDefault(); return; }
  if (e.repeat) return;
  if (e.code === 'Escape' && panel) return kapat();
  if (e.code === 'KeyN') return defterAc();
  if (e.code === 'KeyM') return sesDegis();
  if (e.code === 'KeyV' && UC) return kameraDegis();
  if (panel === 'mini' && e.code === 'Space') { e.preventDefault(); mini?.tus?.(); return; }
  if (panel) return;
  const i = TUS.indexOf(e.code.replace('Key', '')); if (i >= 0) $('eylem').querySelectorAll('button')[i]?.click();
});
addEventListener('keyup', e => { basili.delete(e.code); if (e.code === 'Space' && panel === 'mini') { e.preventDefault(); mini?.tusBirak?.(); } });
addEventListener('blur', () => basili.clear());
let jo = null, bk = null;
const bakCevir = (x, y, h) => { goz.yaw -= x * h; goz.pitch = Math.max(-1.25, Math.min(1.1, goz.pitch - y * h)); gozHedef = null; };
document.addEventListener('mousemove', e => { if (document.pointerLockElement === sahne && gozde() && ekran === 'oyun') bakCevir(Math.max(-120, Math.min(120, e.movementX)), Math.max(-120, Math.min(120, e.movementY)), .0023); });
sahne.addEventListener('pointerdown', e => {
  if (ekran !== 'oyun') return;
  if (gozde() && (e.pointerType === 'mouse' || e.clientX > innerWidth * .45)) {
    if (!bk) { bk = { id: e.pointerId, x: e.clientX, y: e.clientY, h: e.pointerType === 'mouse' ? .004 : .0062 }; try { sahne.setPointerCapture(e.pointerId); } catch {} }
    return;
  }
  if (jo) return; jo = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { sahne.setPointerCapture(e.pointerId); } catch {} $('cubuklu').style.left = e.clientX + 'px'; $('cubuklu').style.top = e.clientY + 'px'; $('cubuklu').hidden = false; $('cubuklu').firstChild.style.transform = ''; });
sahne.addEventListener('click', e => { if (ekran === 'oyun' && gozde() && !panel && e.pointerType !== 'touch' && !matchMedia('(hover:none)').matches && !document.pointerLockElement) try { sahne.requestPointerLock()?.catch?.(() => {}); } catch {} });
sahne.addEventListener('pointermove', e => { if (bk?.id === e.pointerId) { if (!document.pointerLockElement) bakCevir(e.clientX - bk.x, e.clientY - bk.y, bk.h); bk.x = e.clientX; bk.y = e.clientY; return; } if (jo?.id !== e.pointerId) return; let x = (e.clientX - jo.x) / 44, y = (e.clientY - jo.y) / 44; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } jo.dx = x; jo.dy = y; $('cubuklu').firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; });
const joBit = e => { if (bk?.id === e.pointerId) bk = null; if (jo?.id === e.pointerId) { jo = null; $('cubuklu').hidden = true; } };
sahne.addEventListener('pointerup', joBit); sahne.addEventListener('pointercancel', joBit); sahne.addEventListener('contextmenu', e => e.preventDefault());
function sesDegis() { sakla.ses = !sakla.ses; kaydet(); sesKur(); if (ana) ana.gain.value = sakla.ses ? .5 : 0; if (!sakla.ses) try { speechSynthesis.cancel(); } catch {} sesIkon(); }
const sesIkon = () => { $('sesd').querySelector('.ac').style.display = sakla.ses ? '' : 'none'; $('sesd').querySelector('.kp').style.display = sakla.ses ? 'none' : ''; };
const KAL = { oto: 'Otomatik', '4k': '4K sabit', hizli: 'Hızlı' };
function kaliteDegis() { const l = Object.keys(KAL); sakla.kalite = l[(l.indexOf(sakla.kalite || 'oto') + 1) % 3]; kaydet(); const c = Ciz3.kaliteSec(sakla.kalite); haberYaz(`Görüntü: ${KAL[sakla.kalite]}, şu an ${c}`, 'faz'); }
function kameraDegis() { sakla.kamera = Ciz3.kameraSec(); kaydet(); kes = true; if (document.pointerLockElement) document.exitPointerLock(); haberYaz('Kamera: ' + ['karakterin gözü', 'yukarıdan', 'yakın', 'alçak'][sakla.kamera], 'faz'); }
if (UC) { if (sakla.kamera) Ciz3.kameraSec(sakla.kamera); if (sakla.kalite) Ciz3.kaliteSec(sakla.kalite); sahne.addEventListener('wheel', e => { e.preventDefault(); Ciz3.yaklas(e.deltaY > 0 ? 1.07 : .935); }, { passive: false }); } else $('kamera').hidden = $('kalite').hidden = true;
$('kamera').onclick = kameraDegis; $('kalite').onclick = kaliteDegis; $('sesd').onclick = sesDegis; $('defter').onclick = defterAc; $('basla').onclick = turBaslat; sesIkon();
$('atla').onclick = () => { let n = 0; while (!G.bitti && n++ < 60000) adim(1 / 30); bitisT = .01; };

/* ---------- Üst bilgi ---------- */
$('harita').innerHTML = VAGONLAR.map(v => `<span style="flex:${v.w} 1 0">${v.kisa}</span>`).join('') + '<i></i>';
const yaz = (i, m) => { const e = $(i); if (e.textContent !== m) e.textContent = m; };
function ciz0() {
  const p = G.kisi[G.ben]; $('rozet').className = p.rol; yaz('rozet', `${KISILER[G.ben].ad}: ${ROL[p.rol].ad.toLocaleLowerCase('tr')}`);
  $('gn').innerHTML = Array(AYAR.gorevHedefi).fill('<i></i>').join('');
}
function yonTarif(h) { const p = G.kisi[G.ben]; sonHedef = h; if (gozde()) return gozTarif(p, h); const f = VAGONLAR.indexOf(vagonAt(h.x)) - VAGONLAR.indexOf(vagonAt(p.x)); return !f ? '' : f < 0 ? ` ← ${-f} vagon solda` : ` ${f} vagon sağda →`; }
function gozTarif(p, h) {
  const n = Math.abs(VAGONLAR.indexOf(vagonAt(h.x)) - VAGONLAR.indexOf(vagonAt(p.x))), w = rota(p, h).find(q => uzak(q, p) > 26); if (!w) return '';
  const a = aciF(goz.yaw, yonu(p, w)), y = Math.abs(a) < .6 ? '↑ önünde' : Math.abs(a) > 2.3 ? '↓ arkanda' : a > 0 ? '← solunda' : 'sağında →';
  return n ? ` ${y.match(/[↑↓←→]/)[0]} ${n} vagon` : ` (${y})`;
}
function izYap() {   // yerde, kapılardan geçerek hedefe giden ışıklı noktalar
  const p = G.kisi[G.ben]; if (!gozde() || !sonHedef || !p.sag || p.uyku || G.bitti) return [];
  const l = []; let a = p, kal = 34; for (const b of rota({ x: p.x, y: p.y, serit: 0 }, sonHedef)) { const d = uzak(a, b); let t = kal; for (; t < d && l.length < 44; t += 24) l.push({ x: a.x + (b.x - a.x) * t / d, y: a.y + (b.y - a.y) * t / d }); kal = t - d; a = b; } return l;
}
function hedefler() {
  sonHedef = null;
  const p = G.kisi[G.ben], l = []; let m = '';
  if (!p.sag) return [l, 'Ruh olarak geziyorsun'];
  const katil = p.rol === 'katil', g = G.silah, acik = g.durum === 'dolap' || g.durum === 'yerde';
  if (!katil || G.faz === 'serbest') ISTASYON.forEach((s, i) => { if (G.istasyon[i] <= 0 && G.faz === 'serbest') l.push({ x: s.x, y: s.y }); });
  if (katil) {
    l.push({ ...bavulYeri(p.i), ana: 1 }); const c = G.canta;
    if (g.durum === 'yerde') { l.push({ x: g.x, y: g.y, ana: 1 }); m = 'Silah yerde, camdan at!' + yonTarif(g); }
    else if (G.ifsa === p.i) m = 'Herkes seni biliyor. Acele et!';
    else if (!c.bicak && !c.zehir && !c.akrep) m = G.para >= 60 ? 'Odandaki gizli bavuldan alışveriş yap' + yonTarif(bavulYeri(p.i)) : 'Görev yapar gibi görün, para biriktir';
    else m = c.bicak ? 'Birini yalnız yakala' : c.zehir ? 'Birinin tabağını zehirle' + yonTarif(sandalye(3)) : 'Birinin boş yatağına akrep koy';
    if (c.zehir) for (let i = 0; i < 7; i++) if (i !== p.i && G.kisi[i].sag && !G.tabak[i]) l.push({ ...sandalye(i) });
    if (c.akrep && G.faz === 'serbest') for (let i = 0; i < 7; i++) if (i !== p.i && G.kisi[i].sag && !G.yatak[i]) l.push({ ...yatakYeri(i), y: 96 });
  } else {
    const ci = p.rol === 'dedektif' && G.ceset.find(c => c.bulundu && !c.incelendi);
    if (g.kim === p.i) { const a = adaylar(p.i); m = p.biliyor >= 0 ? `Katil ${KISILER[p.biliyor].ad}. Bul ve vur!` : a.length === 1 ? `İzler ${KISILER[a[0].i].i} gösteriyor!` : 'Silah sende. Katilden eminsen vur'; }
    else if (acik) { l.push({ x: g.x, y: g.y, ana: 1 }); m = 'Silahı al' + yonTarif(g); }
    else if (ci) { l.push({ x: ci.x, y: ci.y, ana: 1 }); m = 'Cesedi incele' + yonTarif(ci); }
    else { m = 'Görev yap, yolcularla konuş'; if (gozde() && l.length) m = 'Görev yap' + yonTarif([...l].sort((a, b) => uzak(a, p) - uzak(b, p))[0]); }
    if (G.faz === 'yemek' && !p.yedi) { l.push({ ...sandalye(p.i), ana: 1 }); m = 'Kendi masanda yemeğini ye' + yonTarif(sandalye(p.i)); }
    if (G.faz === 'uyku' && !p.uyudu) { l.push({ ...yatakYeri(p.i), ana: 1 }); m = 'Odana gidip uyu' + yonTarif(yatakYeri(p.i)); }
  }
  return [l, m];
}
function ustCiz(m) {
  const S = AYAR.sure, top = S.serbest + S.yemek + S.uyku, gec = { serbest: 0, yemek: S.serbest, uyku: S.serbest + S.yemek }[G.faz] + S[G.faz] - G.kalan, dk = Math.min(59, Math.floor(gec / top * 60));
  yaz('sa', `0${G.saat}:${String(dk).padStart(2, '0')}`); yaz('faz', FAZ[G.faz]); $('cubuk').firstChild.style.width = G.kalan / S[G.faz] * 100 + '%'; yaz('hedef', m);
  const x = hayalet ? hayalet.x : G.kisi[G.ben].x, h = $('harita'), i = VAGONLAR.indexOf(vagonAt(x)), e = h.children[i], v = VAGONLAR[i];
  h.lastChild.style.left = e.offsetLeft + Math.max(0, Math.min(1, (x - v.x) / v.w)) * e.offsetWidth + 'px'; for (let k = 0; k < 6; k++) h.children[k].classList.toggle('bur', k === i);
  yaz('gs', G.silah.durum === 'kilitli' ? `Görev ${G.gorev}/${AYAR.gorevHedefi}` : G.silah.durum === 'dolap' ? 'Dolap açık' : G.silah.durum === 'yerde' ? 'Silah yerde' : G.silah.kim === G.ben ? 'Silah sende' : 'Silah birinde');
  [...$('gn').children].forEach((k, j) => k.className = j < G.gorev ? 'd' : '');
  const c = G.canta, ht = G.ben === G.katil ? `<b>${G.para} ₺</b>` + Object.keys(c).map(k => `<span>${IK[k]}${c[k]}</span>`).join('') : ''; if ($('canta').dataset.h !== ht) { $('canta').dataset.h = ht; $('canta').innerHTML = ht; } $('canta').hidden = !ht;
  const l = panel ? [] : eylemler(), z = JSON.stringify(l.map(e => [e.k, e.kim, e.st, e.ad])); 
  if (z !== sonEylem) { sonEylem = z; $('eylem').innerHTML = l.map((e, i) => `<button class="${e.tur || ''}" data-e="${i}"><kbd>${TUS[i]}</kbd>${esc(e.ad)}</button>`).join(''); $('eylem').querySelectorAll('button').forEach(b => b.onclick = () => calistir(l[+b.dataset.e])); }
  const p = G.kisi[G.ben]; $('ruh').hidden = !hayalet || !!G.bitti; $('uyuma').hidden = !(p.sag && p.uyku);
}
function calistir(e) {
  const gun = eylemler().find(a => a.k === e.k && a.kim === e.kim && a.st === e.st); if (!gun) return; // bu arada değişmiş olabilir
  document.activeElement?.blur?.();
  if (e.k === 'gorevAc') miniAc(e.st); else if (e.k === 'dukkan') dukkanAc(); else if (e.k === 'konusAc') konusAc(e.kim); else yap(e);
}

// ayak sesleri yönünden gelir; biri bıçak çekince ekranın kenarı kızarır
function cevreSesi(ben) {
  const k = G.kisi.some(p => p.sag && p.is?.k === 'saldir' && p.is.kim === G.ben), n = G.kisi.some(p => p.sag && p.is?.k === 'nisan' && p.is.kim === G.ben); if ((k || n) && !saldiri) cal('ciglik'); saldiri = k || n; $('tehlike').classList.toggle('ac', saldiri);
  if (!ac || !sakla.ses || !gozde() || hayalet || ben.uyku) return;
  for (const p of G.kisi) { const a = Math.floor(p.yuru / 30); if (adimlar[p.i] === a) continue; adimlar[p.i] = a; if (!p.sag || !p.hareket) continue; const d = uzak(p, ben); if (d > 300 || Math.abs(p.x - ben.x) > 300) continue; const ic = bolge(p) === bolge(ben) ? 1 : .4; hisir(0, .06, p === ben ? .1 : .2 * ic * (1 - d / 300), p === ben ? 190 : 260, 1.4, p === ben ? 0 : Math.max(-.95, Math.min(.95, -Math.sin(aciF(goz.yaw, yonu(ben, p)))))); }
}
/* ---------- Ana döngü ---------- */
function dongu(z) {
  requestAnimationFrame(dongu);
  const ham = (z - son) / 1000 || 0, dt = Math.min(.05, ham); son = z; T += dt;
  if (!G) return;
  let hl = null;
  if (ekran === 'oyun') {
    let dx = jo?.dx || 0, dy = jo?.dy || 0; for (const k of basili) { dx += YON[k][0]; dy += YON[k][1]; }
    bakisYon = gozde() ? goz.yaw : null;
    if (gozde()) { // yürüyüş, bakılan yöne göre
      if (basili.has('ArrowLeft')) { dx++; goz.yaw += dt * 2.3; } if (basili.has('ArrowRight')) { dx--; goz.yaw -= dt * 2.3; }
      if (gozHedef !== null) { const a = aciF(goz.yaw, gozHedef); goz.yaw += a * Math.min(1, dt * 7); goz.pitch += ((panel === 'konus' ? -.34 : -.05) - goz.pitch) * Math.min(1, dt * 5); if (Math.abs(a) < .02 && (panel !== 'konus' || goz.pitch < -.32)) gozHedef = null; }
      const c = Math.cos(goz.yaw), s = Math.sin(goz.yaw); [dx, dy] = [dx * c + dy * s, dy * c - dx * s];
    }
    const ben = G.kisi[G.ben], yuru = Math.hypot(dx, dy) > .25;
    if (!G.bitti) {
      if (yuru && ['mini', 'konus', 'dukkan'].includes(panel)) kapat();
      if (hayalet) { const n = Math.max(1, Math.hypot(dx, dy)); hayalet.x = Math.max(20, Math.min(TREN_W - 20, hayalet.x + dx / n * 420 * dt)); hayalet.y = Math.max(20, Math.min(240, hayalet.y + dy / n * 260 * dt)); if (dx) hayalet.yon = Math.sign(dx); }
      else if (!yuru) ben.hareket = false; else oyuncuYuru(dx, dy, dt);
      for (let i = ben.sag && ben.uyku ? 3 : 1; i--;) adim(dt);
      mini?.kare?.(dt); cevreSesi(ben);
    } else if ((bitisT -= dt) <= 0) sonEkrani();
    const [l, m] = hedefler(); hl = l; if (ekran === 'oyun') ustCiz(m);
    if (ac && sakla.ses && (rayT -= dt) <= 0) { rayT = .92; hisir(0, .07, .09, 240, 1.5); hisir(.13, .07, .07, 200, 1.5); }
  } else if (ekran === 'giris') { adim(dt); if (G.bitti) yeniOyun(false); }
  const hx = hayalet ? hayalet.x : ekran === 'giris' ? 420 + (Math.sin(T * .05) + 1) * 900 : G.kisi[G.ben].x;
  kamX += (hx - kamX) * Math.min(1, dt * 7); if (Math.abs(hx - kamX) > 900) kamX = hx;
  const odakY = hayalet ? hayalet.y : ekran === 'giris' ? 206 : G.kisi[G.ben].y; kamY += (odakY - kamY) * Math.min(1, dt * 5); if (acilis > 0) acilis -= dt;
  $('nisan').hidden = !(gozde() && ekran === 'oyun' && !panel && !G.kisi[G.ben].uyku);
  Cz.kare(sahne, { x: kamX, y: kamY, t: T, dt, ham, giris: ekran === 'giris' || (ekran === 'rol' && gozde()), acilis, kes, goz, konusan, iz: ekran === 'oyun' ? izYap() : null, elsiz: panel === 'mini' || panel === 'dukkan' || panel === 'defter' || ekran !== 'oyun', hepsi: !!hayalet || ekran !== 'oyun', hayalet, hedefler: hl, orta: ekran === 'giris' ? (innerWidth < 700 ? .5 : .53) : innerWidth < 700 ? .5 : .55 }); kes = false;
}
function skorYaz() { if (sakla.tur) { $('skor').hidden = false; $('skor').textContent = `${sakla.tur} tur oynadın: masumlar ${sakla.masum}, katil ${sakla.katil} kez kazandı.`; } }
function ac0(d) {
  skorYaz();
  if (d?.G?.kisi && !d.G.bitti) { G = d.G; hayalet = d.hayalet; isaret = d.isaret; ekran = 'oyun'; kamX = G.kisi[G.ben].x; $('giris').hidden = true; $('oyun').hidden = false; ciz0(); } else { yeniOyun(false); kamX = 420 + 900; }
  requestAnimationFrame(dongu);
}
document.fonts?.ready.then(() => Cz.sifirla()); document.fonts?.load('19px Limelight').then(() => Cz.sifirla()).catch(() => {});
const hot = window.claude?.hot; hot?.snapshot?.(() => ekran === 'oyun' && !G.bitti ? { G, hayalet, isaret } : {});
hot?.ready ? hot.ready(ac0) : ac0(hot?.data ?? {});
}
