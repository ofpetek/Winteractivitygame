// Kek Dünyası: bütün gezegen kek. Ye, kırıntı kazan, dükkandan güçlen.
const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rnd = (a, b) => a + Math.random() * (b - a);
const sayi = n => Math.floor(n).toLocaleString('tr-TR');
const AZ_HAREKET = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Ayarlar: fiyatlar ve güçler buradan değişir ---------- */
const R = 26, CEKIRDEK = 10, HEDEF = 0.8;   // gezegen yarıçapı, kiraz çekirdek, bitirme oranı
const ALETLER = [
  { ad: 'Süt dişleri', b: 0.95, hiz: 3, guc: 1, fiyat: 0, not: 'Başlangıç dişlerin.' },
  { ad: 'Tatlı kaşığı', b: 1.25, hiz: 3.2, guc: 1.5, fiyat: 50, not: 'Daha büyük lokma.' },
  { ad: 'Dev çatal', b: 1.6, hiz: 3.6, guc: 2, fiyat: 300, not: 'Çikolatalı katı rahat yer.' },
  { ad: 'Pasta küreği', b: 2.1, hiz: 3.8, guc: 3, fiyat: 1400, not: 'Koca bir dilimi kaldırır.' },
  { ad: 'Mikser matkap', b: 2.5, hiz: 6, guc: 5, fiyat: 4500, not: 'Bitter çikolatayı bile deler.' },
];
const YUKSELTME = {
  mide: { ad: 'Büyük mide', max: 8, ilk: 120, kat: 2.4, not: 'Her lokma %25 daha çok kırıntı verir.' },
  ayak: { ad: 'Hızlı ayakkabı', max: 5, ilk: 100, kat: 2.6, not: 'Yürürken daha hızlısın.' },
  adam: { ad: 'Kurabiye adam', max: 8, ilk: 400, kat: 2.3, not: 'Yanında gezer, senin için de yer.' },
  dis: { ad: 'Tank dişleri', max: 12, ilk: 6000, kat: 2.1, not: 'Tankın ağzı büyür.', tank: 1 },
  top: { ad: 'Krema topu', max: 12, ilk: 5000, kat: 2.1, not: 'Top daha büyük patlar.', tank: 1 },
};
const TANK_FIYAT = 7500;
// kalınlık sonu (derinlik), tür: 0 krema kaplama, 1 pandispanya, 2 parlak dolgu, 3 çikolata
const KATMAN = [[0.6, 0, 1, 1], [3.2, 1, 1, 1], [3.9, 2, 1, 2], [6.6, 1, 2, 2], [7.3, 2, 2, 4], [10.2, 1, 3, 3], [11, 2, 4, 6], [99, 3, 5, 5]]
  .map(([son, tur, sert, deger]) => ({ son, tur, sert, deger }));
const DUNYALAR = [
  { ad: 'Çilekli pasta', gok: ['#4cc6cf', '#d9f6ea'], renk: ['#ff86b0', '#f7cf78', '#fff6e6', '#7a4023', '#e0254f', '#f2bd62', '#e08a1e', '#40190f'],
    isim: ['Çilekli krema', 'Pandispanya', 'Vanilya kreması', 'Kakaolu kek', 'Çilek reçeli', 'Ballı kek', 'Karamel', 'Bitter çikolata'] },
  { ad: 'Çikolata bombası', gok: ['#ff9f6b', '#ffe9c4'], renk: ['#6b3320', '#8d4b2a', '#ffe9d2', '#54291a', '#f0921f', '#a8673b', '#fff3dc', '#35130b'],
    isim: ['Çikolata sosu', 'Kakaolu kek', 'Süt kreması', 'Brovni', 'Portakal reçeli', 'Fındıklı kek', 'Beyaz çikolata', 'Bitter çikolata'] },
  { ad: 'Limonlu cheesecake', gok: ['#3f9fe0', '#e6f6ff'], renk: ['#ffe14d', '#fff0c2', '#ffffff', '#f3cf7c', '#ffb300', '#ffe9a8', '#8fd14a', '#b8752d'],
    isim: ['Limon sosu', 'Peynir kreması', 'Yoğurt kreması', 'Limonlu kek', 'Mango sosu', 'Vanilyalı kek', 'Misket limonu', 'Bisküvi taban'] },
  { ad: 'Fıstıklı rüya', gok: ['#ff8fa8', '#ffe8dc'], renk: ['#a8d65c', '#dcd07a', '#fff8e2', '#7fa63c', '#e0305a', '#e9c476', '#f2a63a', '#4a2413'],
    isim: ['Fıstık kreması', 'Fıstıklı kek', 'Kaymak', 'Antep fıstığı', 'Vişne reçeli', 'İrmikli kek', 'Bal', 'Bitter çikolata'] },
  { ad: 'Kırmızı kadife', gok: ['#f7b733', '#fff1cf'], renk: ['#fffaf0', '#c3273c', '#fff3e0', '#a11c30', '#ff7fa6', '#c3273c', '#ffd35a', '#5c0f1c'],
    isim: ['Beyaz krema', 'Kadife kek', 'Peynir kreması', 'Koyu kadife kek', 'Ahududu', 'Kadife kek', 'Altın karamel', 'Vişneli çikolata'] },
];

const BASLANGIC = V(0.12, 0.75, 0.65).normalize(), KIOSK = V(-0.13, 0.9, 0.42).normalize(), ISIRIK = V(0.95, 0.16, 0.42).normalize();

/* ---------- Oyun durumu ---------- */
const yeniDurum = () => ({ para: 0, toplam: 0, alet: 0, mide: 0, ayak: 0, adam: 0, tank: 0, dis: 0, top: 0, dunya: 0, sure: 0, sesKapali: false });
let D = yeniDurum();
let asama = 'giris';          // giris, oyun, dukkan, final, bitti
let tankta = false;
const dunya = () => DUNYALAR[D.dunya % DUNYALAR.length];

/* ---------- Sahne ---------- */
const canvas = $('sahne');
const cizer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
cizer.shadowMap.enabled = true;
cizer.shadowMap.type = THREE.PCFSoftShadowMap;
const sahne = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(55, 1, 0.3, 260);
const isik = new THREE.HemisphereLight('#ffffff', '#ffc9a8', 1.9);
const gunes = new THREE.DirectionalLight('#fff1d6', 2.5);
gunes.castShadow = true;
gunes.shadow.mapSize.set(1536, 1536);
Object.assign(gunes.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 110 });
gunes.shadow.bias = -0.0006; gunes.shadow.normalBias = 0.06;
sahne.add(isik, gunes, gunes.target);

/* ---------- Model yardımcıları: renkli parçaları tek ağda birleştirir ---------- */
const boya = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
const G = {
  kure: (r, a = 18) => new THREE.SphereGeometry(r, a, Math.round(a * 0.7)),
  sil: (r1, r2, h, a = 18) => new THREE.CylinderGeometry(r1, r2, h, a),
  koni: (r, h, a = 14) => new THREE.ConeGeometry(r, h, a),
  halka: (r, t, a = 22) => new THREE.TorusGeometry(r, t, 8, a),
  kutu(w, h, d, r = 0.12) {
    const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const b = Math.min(r, d / 3);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b * 0.6, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
    return g.translate(0, 0, -d / 2 + b);
  },
};
// parça: [geometri, renk, [konum], [dönüş], [ölçek]]
function parcaGeo(parcalar) {
  const poz = [], nor = [], ren = [], m = new THREE.Matrix4(), c = new THREE.Color();
  for (const [g, renk, p = [0, 0, 0], d = [0, 0, 0], o = [1, 1, 1]] of parcalar) {
    const n = g.index ? g.toNonIndexed() : g.clone();
    n.applyMatrix4(m.compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...d)), V(...o)));
    c.set(renk);
    const a = n.attributes.position.array, b = n.attributes.normal.array;
    for (let i = 0; i < a.length; i++) { poz.push(a[i]); nor.push(b[i]); }
    for (let i = 0; i < a.length / 3; i++) ren.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(ren, 3));
  return g;
}
function model(parcalar) {
  const m = new THREE.Mesh(parcaGeo(parcalar), boya);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const grup = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
const PI = Math.PI;

/* Aletler: sap aşağıda, uç yukarıda */
const aletModel = [
  () => model([[G.kutu(0.5, 0.42, 0.2, 0.1), '#ffffff', [-0.28, 0, 0]], [G.kutu(0.5, 0.42, 0.2, 0.1), '#ffffff', [0.28, 0, 0]], [G.kutu(1.2, 0.3, 0.3, 0.1), '#ff7c9c', [0, 0.3, 0]]]),
  () => model([[G.sil(0.06, 0.09, 1.2), '#dfe8ee', [0, 0.1, 0]], [G.kure(0.32), '#f4f9fc', [0, 0.95, 0], [0, 0, 0], [0.8, 1.1, 0.32]]]),
  () => model([[G.sil(0.08, 0.11, 1.5), '#e3203f', [0, 0, 0]], [G.kutu(0.72, 0.26, 0.14, 0.08), '#e9f1f5', [0, 0.85, 0]], ...[-0.27, -0.09, 0.09, 0.27].map(x => [G.koni(0.07, 0.75, 8), '#e9f1f5', [x, 1.28, 0]])]),
  () => model([[G.sil(0.1, 0.1, 1.4), '#c97b35', [0, -0.1, 0]], [G.sil(0.17, 0.12, 0.25), '#3d1a10', [0, 0.62, 0]], [G.kutu(1, 1.2, 0.12, 0.2), '#ffc928', [0, 1.3, 0]], [G.kutu(0.8, 0.16, 0.16, 0.06), '#fff', [0, 1.85, 0]]]),
  () => model([[G.kutu(0.5, 0.7, 0.5, 0.12), '#ff5f95', [0, 0.1, 0]], [G.sil(0.13, 0.2, 0.35), '#3d1a10', [0, 0.6, 0]], ...[0, 1, 2, 3].map(i => [G.halka(0.36, 0.045), '#eef4f7', [0, 1.3, 0], [0, i * PI / 4, 0], [1, 1.5, 1]]), [G.koni(0.16, 0.5), '#ffc928', [0, 2, 0]]]),
];

/* Obur: ağzı kocaman mavi canavar */
function oburYap() {
  const govde = model([
    [G.kure(0.72, 26), '#2f6bff', [0, 0.85, 0], [0, 0, 0], [1, 1.08, 0.94]],
    [G.kure(0.5), '#9cc4ff', [0, 0.6, 0.3], [0, 0, 0], [0.95, 0.75, 0.9]],
    [G.kure(0.2), '#fff', [-0.24, 1.32, 0.5]], [G.kure(0.2), '#fff', [0.24, 1.32, 0.5]],
    [G.kure(0.1), '#1a1020', [-0.21, 1.34, 0.66]], [G.kure(0.1), '#1a1020', [0.21, 1.34, 0.66]],
    [G.koni(0.34, 0.75, 20), '#ffc928', [0, 1.95, -0.05], [-0.1, 0, 0]], [G.halka(0.31, 0.07), '#ff5f95', [0, 1.62, 0], [PI / 2, 0, 0]], [G.kure(0.13), '#ff5f95', [0, 2.34, -0.09]],
    [G.kure(0.2), '#2f6bff', [-0.74, 0.8, 0.1]],
  ]);
  const agiz = model([[G.kure(0.4), '#7a0f2b', [0, 0, 0], [0, 0, 0], [1, 1, 0.42]], [G.kure(0.22), '#ff7c9c', [0, -0.2, 0.08], [0, 0, 0], [1, 0.5, 0.5]], [G.kutu(0.15, 0.17, 0.08, 0.03), '#fff', [-0.1, 0.3, 0.14]], [G.kutu(0.15, 0.17, 0.08, 0.03), '#fff', [0.1, 0.3, 0.14]]]);
  agiz.position.set(0, 0.86, 0.58);
  const ayak = [-0.3, 0.3].map(x => { const a = model([[G.kure(0.22), '#1c48c4', [0, 0, 0.08], [0, 0, 0], [1, 0.62, 1.4]]]); a.position.set(x, 0.12, 0); return a; });
  const el = grup(model([[G.kure(0.2), '#2f6bff']]));
  el.position.set(0.76, 0.85, 0.2);
  const o = grup(govde, agiz, el, ...ayak);
  return Object.assign(o, { govde, agiz, el, ayak, aletNo: -1 });
}
function aletTak(o, no) {
  if (o.aletNo === no) return;
  o.aletNo = no;
  if (o.el.children[1]) o.el.remove(o.el.children[1]);
  if (no) { const a = aletModel[no](); a.position.y = 0.35; a.rotation.y = no === 3 ? 0 : 0.4; o.el.add(a); }
}

/* Kek yeme tankı: dev dişli ağız, bisküvi tekerlek, krema topu */
function tankYap() {
  const p = [
    [G.kutu(2.1, 1, 3.3, 0.25), '#ffc928', [0, 1.15, -0.2]], [G.kutu(2.16, 0.16, 3.36, 0.06), '#fff4dc', [0, 1.35, -0.2]],
    [G.sil(0.95, 1.1, 0.55, 26), '#ff5f95', [0, 1.9, -0.45]], [G.halka(0.72, 0.13), '#fff4dc', [0, 2.2, -0.45], [PI / 2, 0, 0]],
    [G.sil(0.1, 0.1, 0.9), '#3d1a10', [-0.7, 1.8, -1.75]], [G.sil(0.1, 0.1, 0.9), '#3d1a10', [0.7, 1.8, -1.75]], [G.kure(0.19), '#fff', [-0.7, 2.35, -1.75]], [G.kure(0.19), '#fff', [0.7, 2.35, -1.75]],
  ];
  for (const x of [-1.38, 1.38]) {
    p.push([G.kutu(0.72, 1.06, 3.9, 0.34), '#3d1a10', [x, 0.6, -0.15]]);
    for (let i = 0; i < 9; i++) p.push([G.kutu(0.78, 0.12, 0.2, 0.04), '#6b3320', [x, 1.14, -1.75 + i * 0.4]]);
    for (const z of [-1.5, -0.6, 0.3, 1.2]) p.push([G.sil(0.38, 0.38, 0.8, 20), '#eab368', [x, 0.56, z], [0, 0, PI / 2]], [G.sil(0.13, 0.13, 0.88), '#e3203f', [x, 0.56, z], [0, 0, PI / 2]]);
  }
  const dis = (n, y, don) => Array.from({ length: n }, (_, i) => [G.koni(0.2, 0.55, 4), '#ffffff', [-1.05 + i * 2.1 / (n - 1), y, 1.25], [don, PI / 4, 0]])
    .concat([0.3, 0.8].flatMap(z => [-1.1, 1.1].map(x => [G.koni(0.18, 0.45, 4), '#ffffff', [x, y, z], [don, PI / 4, 0]])));
  const ust = model([[G.kutu(2.6, 0.55, 1.6, 0.24), '#e3203f', [0, 0.3, 0.7]], ...dis(6, -0.12, PI),
    [G.kure(0.36), '#fff', [-0.6, 0.78, 0.75]], [G.kure(0.36), '#fff', [0.6, 0.78, 0.75]], [G.kure(0.18), '#1a1020', [-0.56, 0.84, 1.02]], [G.kure(0.18), '#1a1020', [0.56, 0.84, 1.02]],
    [G.kutu(0.7, 0.16, 0.2, 0.06), '#7a0f2b', [-0.6, 1.14, 0.9], [0, 0, -0.3]], [G.kutu(0.7, 0.16, 0.2, 0.06), '#7a0f2b', [0.6, 1.14, 0.9], [0, 0, 0.3]]]);
  const alt = model([[G.kutu(2.5, 0.42, 1.6, 0.18), '#c0152f', [0, -0.22, 0.7]], [G.kutu(1.5, 0.14, 1.2, 0.06), '#ff7c9c', [0, 0.04, 0.6]], ...dis(5, 0.18, 0)]);
  ust.position.set(0, 1.1, 1.25); alt.position.set(0, 0.72, 1.25);
  const namlu = model([[G.sil(0.2, 0.26, 2.2), '#fff4dc', [0, 0, 1.1], [PI / 2, 0, 0]], [G.sil(0.34, 0.24, 0.4, 8), '#3d1a10', [0, 0, 2.2], [PI / 2, 0, 0]], [G.halka(0.25, 0.07), '#ff5f95', [0, 0, 1.2]]]);
  namlu.position.set(0, 2.3, 0.1); namlu.rotation.x = -0.32;
  const t = grup(model(p), ust, alt, namlu);
  return Object.assign(t, { ust, alt, namlu });
}
const adamModel = () => model([
  [G.kutu(0.5, 0.6, 0.18, 0.12), '#b9702f', [0, 0.65, 0]], [G.sil(0.32, 0.32, 0.18, 22), '#b9702f', [0, 1.2, 0], [PI / 2, 0, 0]],
  [G.kutu(0.2, 0.5, 0.18, 0.09), '#b9702f', [-0.16, 0.25, 0], [0, 0, -0.15]], [G.kutu(0.2, 0.5, 0.18, 0.09), '#b9702f', [0.16, 0.25, 0], [0, 0, 0.15]],
  [G.kutu(0.5, 0.18, 0.18, 0.08), '#b9702f', [-0.38, 0.8, 0], [0, 0, 0.35]], [G.kutu(0.5, 0.18, 0.18, 0.08), '#b9702f', [0.38, 0.8, 0], [0, 0, -0.35]],
  [G.kure(0.05), '#fff', [-0.11, 1.26, 0.11]], [G.kure(0.05), '#fff', [0.11, 1.26, 0.11]], [G.kutu(0.24, 0.05, 0.05, 0.02), '#fff', [0, 1.09, 0.1]],
  [G.kure(0.06), '#e3203f', [0, 0.82, 0.12]], [G.kure(0.06), '#3fbf5a', [0, 0.62, 0.12]], [G.kutu(0.52, 0.05, 0.2, 0.02), '#fff', [0, 0.42, 0]],
]);
function kioskYap() {
  const p = [[G.kutu(4.2, 2.5, 2.6, 0.2), '#fff4dc', [0, 1.3, -0.4]], [G.kutu(3.3, 1.15, 0.2, 0.1), '#3d1a10', [0, 1.75, 0.95]], [G.kutu(4.4, 0.25, 1, 0.08), '#c97b35', [0, 1.05, 1.2]], [G.kutu(4.6, 0.35, 3, 0.14), '#ff5f95', [0, 2.75, -0.4]]];
  for (let i = 0; i < 7; i++) p.push([G.kutu(0.64, 0.12, 1.3, 0.05), i % 2 ? '#ffffff' : '#ff5f95', [-1.92 + i * 0.64, 2.5, 1.45], [0.45, 0, 0]]);
  p.push([G.sil(0.75, 0.55, 0.7, 20), '#eab368', [0, 3.2, -0.4]], [G.kure(0.85), '#ff86b0', [0, 3.7, -0.4], [0, 0, 0], [1, 0.7, 1]], [G.kure(0.5), '#ff86b0', [0, 4.3, -0.4]], [G.kure(0.24), '#e3203f', [0, 4.85, -0.4]]);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#3d1a10'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffc928'; x.font = '800 88px "Baloo 2",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DÜKKAN', 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const tabela = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: t }));
  tabela.position.set(0, 1.8, 1.08);
  return grup(model(p), tabela);
}

/* ---------- Gezegen: küpten bükülmüş küre, her köşenin kendi yüksekliği var ---------- */
const N = 104, N1 = N + 1, YUZ = N1 * N1, TOP = 6 * YUZ;
const yon = new Float32Array(TOP * 3), agirlik = new Float32Array(TOP), ustR = new Float32Array(TOP), H = new Float32Array(TOP);
const yuzler = [];
const EKSEN = [0, 1, 2, 3, 4, 5].map(f => { const k = f >> 1, n = f & 1; return { k, s: n ? -1 : 1, u: n ? (k + 2) % 3 : (k + 1) % 3, v: n ? (k + 1) % 3 : (k + 2) % 3 }; });
for (let f = 0; f < 6; f++) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
  const e = EKSEN[f], u = Math.tan((i / N * 2 - 1) * PI / 4), v = Math.tan((j / N * 2 - 1) * PI / 4), l = Math.sqrt(1 + u * u + v * v), q = f * YUZ + j * N1 + i;
  yon[q * 3 + e.k] = e.s / l; yon[q * 3 + e.u] = u / l; yon[q * 3 + e.v] = v / l;
  const h = PI / 2 / N;
  agirlik[q] = h * h * (1 + u * u) * (1 + v * v) / (l * l * l) * (i % N ? 1 : 0.5) * (j % N ? 1 : 0.5);
}
function zemin(x, y, z, dizi = H) {       // verilen yöndeki kek yüksekliği
  const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z);
  const k = a >= b && a >= c ? 0 : b >= c ? 1 : 2, p = k === 0 ? x : k === 1 ? y : z, f = k * 2 + (p < 0 ? 1 : 0), e = EKSEN[f], m = Math.abs(p);
  const uu = e.u === 0 ? x : e.u === 1 ? y : z, vv = e.v === 0 ? x : e.v === 1 ? y : z;
  const s = clamp((Math.atan(uu / m) * 4 / PI + 1) / 2 * N, 0, N - 1e-4), t = clamp((Math.atan(vv / m) * 4 / PI + 1) / 2 * N, 0, N - 1e-4);
  const i = s | 0, j = t | 0, fs = s - i, ft = t - j, q = f * YUZ + j * N1 + i;
  return (dizi[q] * (1 - fs) + dizi[q + 1] * fs) * (1 - ft) + (dizi[q + N1] * (1 - fs) + dizi[q + N1 + 1] * fs) * ft;
}
const zeminV = (v, d) => zemin(v.x, v.y, v.z, d);

const kekU = { uRenk: { value: Array.from({ length: 8 }, () => new THREE.Color()) }, uSon: { value: KATMAN.map(k => k.son) }, uTur: { value: KATMAN.map(k => k.tur) }, uCek: { value: CEKIRDEK } };
const kekMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
kekMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, kekU);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ust; varying float vUst; varying vec3 vP;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUst=ust; vP=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying float vUst; varying vec3 vP; uniform vec3 uRenk[8]; uniform float uSon[8]; uniform float uTur[8]; uniform float uCek;
    float kPar=.8; float kPut=0.;
    vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
    float gur(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
      return mix(mix(mix(h3(i).x,h3(i+vec3(1,0,0)).x,f.x),mix(h3(i+vec3(0,1,0)).x,h3(i+vec3(1,1,0)).x,f.x),f.y),
                 mix(mix(h3(i+vec3(0,0,1)).x,h3(i+vec3(1,0,1)).x,f.x),mix(h3(i+vec3(0,1,1)).x,h3(i+vec3(1,1,1)).x,f.x),f.y),f.z);}
  `).replace('#include <color_fragment>', `
    float yr=length(vP); vec3 yn=vP/yr; float der=vUst-yr+(gur(vP*.9+40.)-.5)*.5; int kat=7;
    for(int i=0;i<8;i++){ if(der<uSon[i]){kat=i;break;} }
    vec3 rk=uRenk[kat]; float tur=uTur[kat];
    if(yr<uCek+.12){ rk=vec3(.72,.01,.05); kPar=.12; }
    else if(tur<.5){ kPar=.38; rk*=.93+.1*gur(vP*.7);
      vec3 hu=floor(vP/1.15), rs=h3(hu+7.), q=vP-(hu+.5+(rs-.5)*.4)*1.15; q-=yn*dot(q,yn);
      vec3 ek=h3(hu+91.)-.5; ek=normalize(ek-yn*dot(ek,yn)+.001);
      float d=length(q-ek*clamp(dot(q,ek),-.15,.15));
      if(rs.z>.45 && der<.5){ vec3 sk= rs.x<.25?vec3(1.,.85,.1): rs.x<.5?vec3(.05,.55,.75): rs.x<.75?vec3(1.):vec3(.8,.03,.12); rk=mix(sk,rk,smoothstep(.06,.085,d)); } }
    else if(tur<1.5){ kPar=.95; kPut=1.; float g=gur(vP*4.5)*.6+gur(vP*10.)*.4; rk*=mix(.62,1.06,smoothstep(.24,.52,g)); }
    else if(tur<2.5){ kPar=.22; rk*=.92+.14*gur(vP*1.6); }
    else { kPar=.3; kPut=.25; rk*=.85+.35*gur(vP*2.2); }
    diffuseColor.rgb=rk;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kPar;')
    .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(vec3(gur(vP*5.),gur(vP*5.+17.),gur(vP*5.+31.))-.5)*kPut*.55);');
};
const gezegen = new THREE.Group(); sahne.add(gezegen);
{
  const ix = new Uint32Array(N * N * 6); let t = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * N1 + i; ix.set([a, a + 1, a + N1 + 1, a, a + N1 + 1, a + N1], t); t += 6; }
  for (let f = 0; f < 6; f++) {
    const g = new THREE.BufferGeometry();
    for (const [ad, n] of [['position', 3], ['normal', 3], ['ust', 1]]) { const b = new THREE.BufferAttribute(new Float32Array(YUZ * n), n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(ad, b); }
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.boundingSphere = new THREE.Sphere(V(), R + 4);
    const m = new THREE.Mesh(g, kekMat); m.castShadow = m.receiveShadow = true;
    gezegen.add(m); yuzler.push(g);
  }
}
// f yüzünün [i0..i1]x[j0..j1] bölümünü yeniden çizer
function yenile(f, i0 = 0, i1 = N, j0 = 0, j1 = N) {
  i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(N, i1); j1 = Math.min(N, j1);
  const g = yuzler[f], P = g.attributes.position.array, Q = g.attributes.normal.array;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const l = j * N1 + i, q = f * YUZ + l, x = yon[q * 3], y = yon[q * 3 + 1], z = yon[q * 3 + 2], r = H[q];
    P[l * 3] = x * r; P[l * 3 + 1] = y * r; P[l * 3 + 2] = z * r;
    // iki teğet yönde eğimi ölç
    let ax, ay, az; if (Math.abs(y) < 0.8) { ax = z; ay = 0; az = -x; } else { ax = 0; ay = -z; az = y; }
    const al = 1 / Math.hypot(ax, ay, az); ax *= al; ay *= al; az *= al;
    const bx = y * az - z * ay, by = z * ax - x * az, bz = x * ay - y * ax, e = 0.38 / r;
    const da = (zemin(x + ax * e, y + ay * e, z + az * e) - zemin(x - ax * e, y - ay * e, z - az * e)) / 0.76;
    const db = (zemin(x + bx * e, y + by * e, z + bz * e) - zemin(x - bx * e, y - by * e, z - bz * e)) / 0.76;
    const nx = x - ax * da - bx * db, ny = y - ay * da - by * db, nz = z - az * da - bz * db, nl = 1 / Math.hypot(nx, ny, nz);
    Q[l * 3] = nx * nl; Q[l * 3 + 1] = ny * nl; Q[l * 3 + 2] = nz * nl;
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}

let yenen = 0, tamHacim = 1, cekirdekGorundu = false;
const katmanBul = d => { for (let i = 0; i < 8; i++) if (d < KATMAN[i].son) return i; return 7; };
// c merkezli, b yarıçaplı küreyi kekten oyar. {hacim, deger, kat} döner.
function oy(c, b) {
  const L2 = c.lengthSq(), L = Math.sqrt(L2), th = L > b ? Math.asin(b / L) : PI, ca = [c.x, c.y, c.z];
  let hacim = 0, deger = 0, derin = 0;
  for (let f = 0; f < 6; f++) {
    const e = EKSEN[f], w = ca[e.k] * e.s / L;
    let i0 = 0, i1 = N, j0 = 0, j1 = N;
    if (th < 0.35) {
      if (w < 0.2) continue;
      const a = Math.atan(ca[e.u] / L / w) * 4 / PI, d = Math.atan(ca[e.v] / L / w) * 4 / PI, g = th * 2.6;
      i0 = Math.max(0, Math.floor((a - g + 1) / 2 * N)); i1 = Math.min(N, Math.ceil((a + g + 1) / 2 * N));
      j0 = Math.max(0, Math.floor((d - g + 1) / 2 * N)); j1 = Math.min(N, Math.ceil((d + g + 1) / 2 * N));
      if (i0 > i1 || j0 > j1) continue;
    }
    let m0 = 1e9, m1 = -1, n0 = 1e9, n1 = -1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = f * YUZ + j * N1 + i, nk = yon[q * 3] * c.x + yon[q * 3 + 1] * c.y + yon[q * 3 + 2] * c.z;
      if (nk <= 0) continue;
      const k = b * b - L2 + nk * nk; if (k <= 0) continue;
      const s = Math.sqrt(k), r = H[q]; if (r <= nk - s) continue;
      const y = Math.max(CEKIRDEK, r < nk + s ? nk - s : r - 2 * s); if (y >= r) continue;
      const h = agirlik[q] * (r * r * r - y * y * y) / 3, d = ustR[q] - (r + y) / 2;
      hacim += h; deger += h * KATMAN[katmanBul(d)].deger; derin += h * d; H[q] = y;
      if (i < m0) m0 = i; if (i > m1) m1 = i; if (j < n0) n0 = j; if (j > n1) n1 = j;
    }
    // komşu yüzlerin kenarları da düzgün görünsün diye pay bırak
    if (m1 >= 0) kirli.push([f, m0 - 2, m1 + 2, n0 - 2, n1 + 2]);
  }
  yenen += hacim;
  return { hacim, deger, kat: hacim ? katmanBul(derin / hacim) : 0 };
}
const kirli = [];
function kirliCiz() {
  const k = {};
  for (const [f, a, b, c, d] of kirli) { const x = k[f]; k[f] = x ? [Math.min(x[0], a), Math.max(x[1], b), Math.min(x[2], c), Math.max(x[3], d)] : [a, b, c, d]; }
  kirli.length = 0;
  for (const f in k) yenile(+f, ...k[f]);
}

/* ---------- Süsler: yenince ikramiye verir ---------- */
const sus = [
  { ad: 'çilek', para: 12, adet: 34, boy: 0.75, geo: () => parcaGeo([[new THREE.LatheGeometry([[0, 0], [0.3, 0.12], [0.62, 0.6], [0.72, 1], [0.5, 1.28], [0, 1.35]].map(a => new THREE.Vector2(...a)), 16), '#e8203a'], ...[0, 1, 2, 3, 4].map(i => [G.koni(0.16, 0.6, 5), '#3fae4a', [Math.sin(i * 1.257) * 0.3, 1.38, Math.cos(i * 1.257) * 0.3], [Math.cos(i * 1.257) * 1.3, 0, -Math.sin(i * 1.257) * 1.3]]), ...Array.from({ length: 18 }, (_, i) => [G.kure(0.045, 6), '#ffe08a', [Math.sin(i * 2.4) * (0.45 + 0.24 * (i % 3) / 2), 0.4 + 0.28 * (i % 3), Math.cos(i * 2.4) * (0.45 + 0.24 * (i % 3) / 2)]])]) },
  { ad: 'mum', para: 15, adet: 16, boy: 1, geo: () => parcaGeo([[G.sil(0.2, 0.2, 2), '#ffffff', [0, 1, 0]], ...[0.3, 0.8, 1.3, 1.8].map(y => [G.halka(0.19, 0.06), '#2f9be0', [0, y, 0], [PI / 2 + 0.35, 0, 0]]), [G.sil(0.03, 0.03, 0.2), '#3d1a10', [0, 2.08, 0]], [G.kure(0.17), '#ffb400', [0, 2.38, 0], [0, 0, 0], [0.8, 1.6, 0.8]], [G.kure(0.09), '#fff3b0', [0, 2.3, 0.1]]]) },
  { ad: 'krema', para: 10, adet: 34, boy: 0.85, geo: () => parcaGeo([0, 1, 2, 3].map(i => [G.halka(0.62 - i * 0.16, 0.27 - i * 0.03, 18), '#fffaf0', [0, 0.2 + i * 0.3, 0], [PI / 2 + 0.1, 0, i]]).concat([[G.koni(0.22, 0.5), '#fffaf0', [0, 1.45, 0]]])) },
  { ad: 'lolipop', para: 18, adet: 18, boy: 1.15, geo: () => parcaGeo([[G.sil(0.07, 0.07, 2.2), '#ffffff', [0, 1.1, 0]], [G.sil(0.75, 0.75, 0.22, 26), '#ff5f95', [0, 2.6, 0], [PI / 2, 0, 0]], [G.halka(0.5, 0.13), '#fff', [0, 2.6, 0], [0, 0, 0], [1, 1, 1]], [G.sil(0.25, 0.25, 0.28), '#fff', [0, 2.6, 0], [PI / 2, 0, 0]]]) },
  { ad: 'makaron', para: 14, adet: 22, boy: 0.9, geo: () => parcaGeo([[G.sil(0.6, 0.7, 0.34, 22), '#35c3b0', [0, 0.2, 0]], [G.sil(0.6, 0.6, 0.18, 22), '#fff4dc', [0, 0.46, 0]], [G.kure(0.68, 22), '#35c3b0', [0, 0.55, 0], [0, 0, 0], [1, 0.55, 1]]]) },
  { ad: 'altın kiraz', para: 200, adet: 5, boy: 1.1, geo: () => parcaGeo([[G.kure(0.6, 22), '#ffc21a', [0, 0.6, 0]], [G.sil(0.05, 0.05, 1), '#8a5a10', [0.15, 1.5, 0], [0, 0, -0.35]], [G.kure(0.16), '#fff6c8', [-0.22, 0.85, 0.42]]]) },
];
const bos = new THREE.Object3D(), YUKARI = V(0, 1, 0);
for (const s of sus) {
  s.mesh = new THREE.InstancedMesh(s.geo(), s.para === 200 ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.35, emissive: '#7a4a00' }) : boya, s.adet);
  s.mesh.castShadow = true; s.mesh.frustumCulled = false; gezegen.add(s.mesh); s.tane = [];
}
function susKoy(s, i) {
  const t = s.tane[i]; if (t.y) bos.scale.setScalar(0); else {
    bos.position.copy(t.d).multiplyScalar(t.r = zeminV(t.d) - 0.08); bos.quaternion.setFromUnitVectors(YUKARI, t.d); bos.rotateY(t.a); bos.scale.setScalar(s.boy * t.o);
  }
  bos.updateMatrix(); s.mesh.setMatrixAt(i, bos.matrix); s.mesh.instanceMatrix.needsUpdate = true;
}

/* ---------- Dünyayı kur ---------- */
function tohum(n) { let a = n * 7919 + 13; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
function dunyaKur(kayit) {
  const r = tohum(D.dunya + 1), d = dunya();
  const dalga = Array.from({ length: 9 }, (_, i) => ({ v: V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(2.5 + i * 1.3), f: r() * 6.3, g: 1 / (1.6 + i * 0.7) }));
  for (let q = 0; q < TOP; q++) { const x = yon[q * 3], y = yon[q * 3 + 1], z = yon[q * 3 + 2]; let h = R; for (const w of dalga) h += w.g * Math.sin(w.v.x * x + w.v.y * y + w.v.z * z + w.f); ustR[q] = H[q] = h; }
  d.renk.forEach((c, i) => kekU.uRenk.value[i].set(c));
  document.body.style.background = `linear-gradient(${d.gok[0]},${d.gok[1]})`;
  oy(ISIRIK.clone().multiplyScalar(R + 3), 11); oy(ISIRIK.clone().applyAxisAngle(YUKARI, 0.33).multiplyScalar(R + 2), 7.5); kirli.length = 0;  // gezegenden biri önce davranmış
  tamHacim = 0; for (let q = 0; q < TOP; q++) tamHacim += agirlik[q] * (H[q] ** 3 - CEKIRDEK ** 3) / 3;
  yenen = 0; cekirdekGorundu = false;
  if (kayit) {
    const b = atob(kayit.h); for (let q = 0; q < TOP; q++) H[q] = Math.max(CEKIRDEK, Math.min(H[q], ustR[q] - (b.charCodeAt(q * 2) * 256 + b.charCodeAt(q * 2 + 1)) / 65535 * 24 + 0.0004));
    yenen = kayit.yenen; cekirdekGorundu = kayit.cek;
  }
  for (let f = 0; f < 6; f++) { yuzler[f].attributes.ust.array.set(ustR.subarray(f * YUZ, (f + 1) * YUZ)); yuzler[f].attributes.ust.needsUpdate = true; yenile(f); }
  let k = 0;
  for (const s of sus) for (let i = 0; i < s.adet; i++, k++) {
    let v; do v = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < 0.05 || v.normalize().angleTo(KIOSK) < 0.3 || v.angleTo(BASLANGIC) < 0.1 || (!kayit && v.angleTo(ISIRIK) < 0.42));
    s.tane[i] = { d: v, a: r() * 6.3, o: 0.8 + r() * 0.5, y: kayit ? kayit.sus[k] === '1' : false }; susKoy(s, i);
  }
  P.d.copy(BASLANGIC); P.yuz.copy(KIOSK).sub(BASLANGIC); P.kam.copy(P.yuz); P.gun.set(1, 0, 0.3); duzle(); P.r = zeminV(P.d); P.vr = 0;
  P.yuz.applyAxisAngle(P.d, 2.9);
  gezegen.scale.setScalar(1); gezegen.visible = true;
  adamlariKur(); vitrinKoy(); hudYaz(true);
}

/* ---------- Oyuncu ---------- */
const P = { d: V(), r: R, vr: 0, yuz: V(), kam: V(), gun: V(), hiz: 0, egim: 0.5, lokma: 0, cigne: 0, ates: 0, yuksel: 0, adim: 0, don: new THREE.Quaternion() };
function teget(v, d) { return v.addScaledVector(d, -v.dot(d)).normalize(); }
function duzle() { P.d.normalize(); teget(P.yuz, P.d); teget(P.kam, P.d); teget(P.gun, P.d); }
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), v4 = V();
function yonlendir(o, ust, ileri, h = 1) { v1.crossVectors(ust, ileri).normalize(); v2.crossVectors(v1, ust); q1.setFromRotationMatrix(m4.makeBasis(v1, ust, v2)); h >= 1 ? o.quaternion.copy(q1) : o.quaternion.slerp(q1, h); }

const obur = oburYap(), tank = tankYap(), surucu = oburYap(), kiosk = kioskYap(), vitrinTank = tankYap();
surucu.scale.setScalar(0.78); surucu.position.set(0, 1.75, -0.45); surucu.el.visible = false; tank.add(surucu); tank.visible = false;
sahne.add(obur, tank); gezegen.add(kiosk, vitrinTank);
function vitrinKoy() {
  const yer = (o, d, e, aci) => { o.position.copy(d).multiplyScalar(zeminV(d) - 0.05); v3.copy(P0yon).applyAxisAngle(d, aci); teget(v3, d); yonlendir(o, d.clone(), v3.clone()); };
  yer(kiosk, KIOSK, 0, 0);
  const t = KIOSK.clone().applyAxisAngle(v4.copy(BASLANGIC).sub(KIOSK).normalize(), -0.2).normalize();
  yer(vitrinTank, t, 0, 0.35); vitrinTank.visible = !D.tank;
}
const P0yon = BASLANGIC.clone().sub(KIOSK).normalize();

/* Kurabiye adamlar */
const adamlar = [];
function adamlariKur() {
  while (adamlar.length < D.adam) { const o = adamModel(); gezegen.add(o); adamlar.push({ o, d: V(), y: V(), t: 0, l: rnd(0, 1) }); }
  while (adamlar.length > D.adam) gezegen.remove(adamlar.pop().o);
  for (const a of adamlar) if (!a.d.lengthSq() || a.dunya !== D.dunya) { a.dunya = D.dunya; a.d.copy(P.d).add(v1.set(rnd(-0.15, 0.15), rnd(-0.15, 0.15), rnd(-0.15, 0.15))).normalize(); teget(a.y.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), a.d); a.r = zeminV(a.d); }
}
function adamlarYap(dt) {
  for (const a of adamlar) {
    a.t += dt; a.l -= dt;
    a.y.applyAxisAngle(a.d, Math.sin(a.t * 0.7 + a.l) * dt);
    if (P.d.angleTo(a.d) * P.r > 15) a.y.lerp(v1.copy(P.d).sub(a.d), 0.05);   // oyuncudan çok uzaklaşma
    teget(a.y, a.d); a.d.addScaledVector(a.y, 2.6 * dt / a.r).normalize(); teget(a.y, a.d);
    a.r += (zeminV(a.d) - a.r) * Math.min(1, dt * 9);
    if (a.l < 0) { a.l = 0.7; const b = 1 + D.adam * 0.05; lokma(v1.copy(a.d).multiplyScalar(a.r).addScaledVector(a.y, 0.7).clone(), b, 3, 0.5); }
    a.o.position.copy(a.d).multiplyScalar(a.r + Math.abs(Math.sin(a.t * 9)) * 0.18); yonlendir(a.o, a.d, a.y); a.o.rotateZ(Math.sin(a.t * 9) * 0.16);
  }
}

/* ---------- Kırıntı parçacıkları, bulutlar, krema topları ---------- */
const KS = 260, kirMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.15), new THREE.MeshStandardMaterial({ roughness: 0.8 }), KS), kir = Array.from({ length: KS }, () => ({ p: V(), h: V(), o: 0 }));
kirMesh.frustumCulled = false; sahne.add(kirMesh); let kirNo = 0; const krenk = new THREE.Color();
for (let i = 0; i < KS; i++) kirMesh.setColorAt(i, krenk.set('#fff'));
function sac(c, kat, n, g) {
  const u = v3.copy(c).normalize();
  for (let i = 0; i < n; i++) {
    const k = kir[kirNo]; k.p.copy(c).add(v4.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(g * 0.6)); k.h.copy(u).multiplyScalar(rnd(3, 7) * (0.6 + g * 0.25)).add(v4.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(2 + g)); k.o = rnd(0.7, 1.5) * (0.6 + g * 0.2);
    kirMesh.setColorAt(kirNo, krenk.set(dunya().renk[kat]).offsetHSL(0, 0, rnd(-0.06, 0.06))); kirNo = (kirNo + 1) % KS;
  }
  kirMesh.instanceColor.needsUpdate = true;
}
function kirYap(dt) {
  for (let i = 0; i < KS; i++) {
    const k = kir[i]; if (k.o > 0) { k.o -= dt * 1.4; k.h.addScaledVector(v1.copy(k.p).normalize(), -19 * dt); k.p.addScaledVector(k.h, dt); }
    bos.position.copy(k.p); bos.quaternion.identity(); bos.rotation.set(k.o * 5, k.o * 7, 0); bos.scale.setScalar(Math.max(0, k.o)); bos.updateMatrix(); kirMesh.setMatrixAt(i, bos.matrix);
  }
  kirMesh.instanceMatrix.needsUpdate = true;
}
const bulutlar = new THREE.Group(); sahne.add(bulutlar);
{
  const g = parcaGeo([[G.kure(1.5), '#fff'], [G.kure(1.15), '#fff', [1.5, -0.35, 0.5]], [G.kure(1.25), '#ffe3ec', [-1.3, -0.3, 0.7]], [G.kure(1.2), '#fff', [0.3, -0.4, 1.5]], [G.kure(1.1), '#ffe3ec', [0.5, -0.4, -1.4]], [G.kure(0.9), '#fff', [-1.1, -0.5, -1.1]]]), mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#775560' });
  const r = tohum(5); for (let i = 0; i < 15; i++) { const b = new THREE.Mesh(g, mt), d = V(); do d.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); while (d.angleTo(ISIRIK) < 0.75); b.position.copy(d).multiplyScalar(41 + r() * 9); b.quaternion.setFromUnitVectors(YUKARI, d); b.rotateY(r() * 6); b.scale.setScalar(0.7 + r() * 0.8); bulutlar.add(b); }
}
const toplar = [], topModel = () => model([[G.kure(0.5), '#fffaf0'], [G.koni(0.28, 0.5), '#fffaf0', [0, 0.55, 0]], [G.kure(0.2), '#e3203f', [0, 0.85, 0]]]);
function atesEt() {
  P.ates = 1.4; ses.top();
  const o = topModel(); tank.namlu.getWorldPosition(v1); v2.copy(P.yuz).multiplyScalar(2); o.position.copy(v1).add(v2); sahne.add(o);
  toplar.push({ o, h: P.yuz.clone().multiplyScalar(19 + P.hiz).addScaledVector(P.d, 7), t: 0 }); P.tepme = 1;
}
function toplarYap(dt) {
  for (let i = toplar.length; i--;) {
    const t = toplar[i]; t.t += dt; t.h.addScaledVector(v1.copy(t.o.position).normalize(), -20 * dt); t.o.position.addScaledVector(t.h, dt); t.o.rotation.x += dt * 9;
    if (t.o.position.length() < zeminV(v1.copy(t.o.position).normalize()) + 0.2 || t.t > 6) {
      lokma(t.o.position, 2.7 + D.top * 0.32, 9, 1); sac(t.o.position, 2, 24, 2.4); sars(0.5, t.o.position); ses.patla(); sahne.remove(t.o); toplar.splice(i, 1);
    }
  }
}
let sarsinti = 0; const sars = (g, yer) => { if (!AZ_HAREKET) sarsinti = Math.max(sarsinti, g * (yer ? clamp(1.5 - yer.distanceTo(kamera.position) / 40, 0, 1) : 1)); };

/* ---------- Yeme ---------- */
let birikti = 0, birikSure = 0, sertUyari = 0;
function lokma(c, b, guc, dolu, taban) {
  const d = c.clone().normalize(), kat = katmanBul(zeminV(d, ustR) - Math.min(c.length(), zeminV(d))), sert = KATMAN[kat].sert * (1 + D.dunya * 0.15);
  const o = clamp(guc / sert, 0.5, 1);
  const ilkB = b; b *= o / (1 + D.dunya * 0.3);      // her yeni gezegen daha sert
  if (taban) c.addScaledVector(d, b - ilkB);   // tankın ısırığı hep yere değsin
  const s = oy(c, b); let k = s.deger;
  for (const u of sus) for (let i = 0; i < u.adet; i++) {
    const t = u.tane[i]; if (t.y) continue;
    const dx = c.distanceTo(v2.copy(t.d).multiplyScalar(t.r + 0.5));
    if (dx < b + 0.55) { t.y = true; k += u.para; susKoy(u, i); ses.para(); if (u.para === 200) bildir('Altın kiraz! +' + sayi(200 * carpan())); }
    else if (dx < b * 2 + 3) susKoy(u, i);
  }
  if (c.distanceTo(kiosk.position) < 9) vitrinKoy();
  if (k > 0) { kazan(k * carpan()); if (s.hacim > 0.05) sac(c.clone(), s.kat, Math.ceil(5 * dolu + b), b * 0.5); }
  if (!cekirdekGorundu && zeminV(d) < CEKIRDEK + 0.1) { cekirdekGorundu = true; kazan(1000 * carpan()); bildir('Kiraz çekirdeğe ulaştın! +' + sayi(1000 * carpan())); ses.odul(); }
  return { o, hacim: s.hacim };
}
const carpan = () => (1 + D.mide * 0.25) * (1 + D.dunya * 0.6);
function kazan(k) { D.para += k; D.toplam += k; birikti += k; }
const oran = () => clamp(yenen / (tamHacim * HEDEF), 0, 1);

/* ---------- Girdi ---------- */
const tus = {}, kol = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, bak = { id: null, x: 0, y: 0 }; let basili = false, dugmeBas = false;
addEventListener('keydown', e => {
  if (e.code === 'Escape' && asama === 'dukkan') return dukkanKapat();
  if (e.code === 'KeyB' && !e.repeat) { if (asama === 'oyun') return dukkanAc(); if (asama === 'dukkan') return dukkanKapat(); }
  if (asama !== 'oyun') return;
  if (e.code === 'KeyT' && !e.repeat) tankDegis();
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  tus[e.code] = true;
});
addEventListener('keyup', e => { tus[e.code] = false; if (asama === 'oyun' && e.code === 'Space') e.preventDefault(); });
const birak = () => { for (const k in tus) tus[k] = false; basili = dugmeBas = false; kol.id = bak.id = null; kol.x = kol.y = 0; $('kol').hidden = true; $('ye').classList.remove('bas'); };
addEventListener('blur', birak);
canvas.addEventListener('pointerdown', e => {
  if (asama !== 'oyun') return; canvas.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.5 && kol.id === null) { Object.assign(kol, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); const k = $('kol'); k.hidden = false; k.style.left = e.clientX + 'px'; k.style.top = e.clientY + 'px'; k.firstChild.style.transform = ''; }
  else if (bak.id === null) { Object.assign(bak, { id: e.pointerId, x: e.clientX, y: e.clientY }); if (e.pointerType === 'mouse' && e.button === 0) basili = true; }
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === kol.id) { let x = (e.clientX - kol.ox) / 52, y = (e.clientY - kol.oy) / 52; const l = Math.max(1, Math.hypot(x, y)); kol.x = x / l; kol.y = -y / l; $('kol').firstChild.style.transform = `translate(${kol.x * 40}px,${-kol.y * 40}px)`; }
  else if (e.pointerId === bak.id) { P.kam.applyAxisAngle(P.d, -(e.clientX - bak.x) * 0.006); P.egim = clamp(P.egim + (e.clientY - bak.y) * 0.005, 0.12, 1.35); bak.x = e.clientX; bak.y = e.clientY; }
});
const kalk = e => { if (e.pointerId === kol.id) { kol.id = null; kol.x = kol.y = 0; $('kol').hidden = true; } if (e.pointerId === bak.id) { bak.id = null; basili = false; } };
canvas.addEventListener('pointerup', kalk); canvas.addEventListener('pointercancel', kalk); canvas.addEventListener('contextmenu', e => e.preventDefault());
$('ye').addEventListener('pointerdown', e => { e.preventDefault(); dugmeBas = true; $('ye').classList.add('bas'); try { $('ye').setPointerCapture(e.pointerId); } catch {} });
for (const t of ['pointerup', 'pointercancel']) $('ye').addEventListener(t, () => { dugmeBas = false; $('ye').classList.remove('bas'); });
$('ye').addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Oyun adımı ---------- */
function oyuncuYap(dt) {
  let x = (tus.KeyD || tus.ArrowRight ? 1 : 0) - (tus.KeyA || tus.ArrowLeft ? 1 : 0) + kol.x, y = (tus.KeyW || tus.ArrowUp ? 1 : 0) - (tus.KeyS || tus.ArrowDown ? 1 : 0) + kol.y;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  const ye = tus.Space || basili || dugmeBas, kuvvet = Math.min(1, l), dusuyor = P.iniyor > 0;
  const sag = v3.crossVectors(P.kam, P.d), azami = tankta ? 9 : 5.6 + D.ayak * 0.8;
  if (kuvvet > 0.08 && !dusuyor) {
    const git = v4.copy(P.kam).multiplyScalar(y).addScaledVector(sag, x).normalize();
    const aci = Math.atan2(v1.crossVectors(P.yuz, git).dot(P.d), P.yuz.dot(git));
    P.yuz.applyAxisAngle(P.d, clamp(aci, -1, 1) * Math.min(1, dt * (tankta ? 5 : 12)));
    if (bak.id === null) P.kam.applyAxisAngle(P.d, -x * dt * 1.5);
    P.hiz += (azami * kuvvet * (tankta ? Math.max(0.25, Math.cos(aci)) : 1) - P.hiz) * Math.min(1, dt * 7);
  } else P.hiz *= Math.exp(-dt * 10);
  const on = v1.copy(P.d).addScaledVector(P.yuz, 1.2 / P.r).normalize(), dik = zeminV(on) - P.r;
  const hiz = P.hiz * clamp(1.15 - dik * 0.28, 0.35, 1);
  q2.setFromAxisAngle(v2.crossVectors(P.d, P.yuz).normalize(), hiz * dt / P.r);
  P.d.applyQuaternion(q2); P.yuz.applyQuaternion(q2); P.kam.applyQuaternion(q2); P.gun.applyQuaternion(q2); duzle();
  const z = zeminV(P.d);
  if (P.iniyor > 0) {             // tank gökten iner
    P.vr -= 30 * dt; P.r += P.vr * dt;
    if (P.r <= z) { P.iniyor = 0; P.r = z; P.vr = 0; lokma(v1.copy(P.d).multiplyScalar(z + 0.5).clone(), 4.5, 9, 1); sac(P.d.clone().multiplyScalar(z), 0, 60, 4); sars(1.2); ses.patla(); }
  } else if (P.r > z + 0.02) { P.vr -= 26 * dt; P.r = Math.max(z, P.r + P.vr * dt); if (P.r === z) P.vr = 0; }
  else { P.vr = 0; P.r += (z - P.r) * Math.min(1, dt * 13); }

  P.lokma -= dt; P.ates -= dt;
  let cig = false;
  if (tankta && !dusuyor) {
    const b = 2.05 + D.dis * 0.24;
    if (P.hiz > 1.2 && P.lokma <= 0) { P.lokma = 0.17; const t = lokma(v1.copy(P.d).multiplyScalar(P.r + b - 0.35).addScaledVector(P.yuz, 1.7).clone(), b, 5 + D.dis, 0.4, true); P.yiyor = t.hacim > 0.4 ? 0.25 : P.yiyor; if (t.hacim > 0.4) ses.hart(0.5); }
    cig = (P.yiyor = (P.yiyor || 0) - dt) > 0;
    if (ye && P.ates <= 0) atesEt();
  } else if (ye && !dusuyor) {
    cig = true;
    if (P.lokma <= 0) {
      const a = ALETLER[D.alet]; P.lokma = 1 / a.hiz;
      const e = 0.55 + a.b * 0.55, oz = zeminV(v1.copy(P.d).multiplyScalar(P.r).addScaledVector(P.yuz, e).normalize());
      const t = lokma(v1.copy(P.d).multiplyScalar(clamp(oz, P.r - a.b * 0.7, P.r + a.b * 1.1)).addScaledVector(P.yuz, e).clone(), a.b, a.guc, 1);
      ses.hart(1);
      if (t.o < 1 && D.sure > sertUyari) { sertUyari = D.sure + 25; bildir('Bu katman sert! Dükkandan daha güçlü alet al.'); }
    }
  }
  P.cigne = cig ? P.cigne + dt * (tankta ? 16 : ALETLER[D.alet].hiz * 2 * PI) : 0;
  P.adim += hiz * dt * 2.6;
}
function gorunus(dt) {
  const o = tankta ? tank : obur; obur.visible = !tankta && asama !== 'final'; tank.visible = tankta;
  o.position.copy(P.d).multiplyScalar(P.r);
  if (tankta) {
    const s = v3.crossVectors(P.kam, P.d).clone(), h = a => zeminV(v1.copy(P.d).addScaledVector(a, 1.4 / P.r).normalize());
    const dz = clamp(h(P.yuz) - h(v4.copy(P.yuz).negate()), -2.4, 2.4) / 2.8; s.crossVectors(P.yuz, P.d); const dx = clamp(h(s) - h(v4.copy(s).negate()), -2.4, 2.4) / 2.8;
    const ust = P.d.clone().addScaledVector(P.yuz, -dz * 0.8).addScaledVector(s, -dx * 0.8).normalize();
    yonlendir(tank, ust, P.yuz, Math.min(1, dt * 9));
    const a = P.cigne ? Math.abs(Math.sin(P.cigne)) * 0.55 : 0.16; tank.ust.rotation.x = -a; tank.alt.rotation.x = a * 0.7;
    P.tepme = Math.max(0, (P.tepme || 0) - dt * 4); tank.namlu.position.z = 0.1 - P.tepme * 0.6; tank.scale.setScalar(1 + D.dis * 0.05);
    surucu.agiz.scale.y = 0.35; surucu.position.y = 1.75 + Math.abs(Math.sin(P.adim)) * 0.05 * Math.min(1, P.hiz);
  } else {
    yonlendir(obur, P.d, P.yuz); aletTak(obur, D.alet);
    const c = P.cigne ? (Math.sin(P.cigne) + 1) / 2 : 0.15, sis = 1 + oran() * 0.3, yur = Math.min(1, P.hiz / 3);
    obur.agiz.scale.set(1, 0.25 + c * 0.95, 1); obur.govde.scale.set(sis, 1 - c * 0.05, sis); obur.agiz.position.z = 0.58 * sis + 0.02;
    obur.el.position.x = 0.76 * sis; obur.el.rotation.x = P.cigne ? 0.3 + Math.sin(P.cigne) * 0.9 : 0.15;
    obur.ayak.forEach((a, i) => { const f = P.adim * 1.3 + i * PI; a.position.z = Math.sin(f) * 0.28 * yur; a.position.y = 0.12 + Math.max(0, Math.cos(f)) * 0.2 * yur; });
    obur.position.addScaledVector(P.d, Math.abs(Math.sin(P.adim * 1.3)) * 0.1 * yur);
  }
}
const kBak = V();
function kameraYap(dt) {
  if (asama === 'giris') {
    const t = performance.now() / 1000, dar = innerWidth < innerHeight, u = dar ? 98 : 74, a = 0.62 + (AZ_HAREKET ? 0 : Math.sin(t * 0.25) * 0.22);
    kamera.position.set(Math.sin(a) * u, u * 0.38, Math.cos(a) * u); kamera.up.set(0, 1, 0); kamera.lookAt(0, dar ? 6 : 13, 0);
    gunes.position.set(35, 55, 45); gunes.target.position.set(0, 8, 0); return;
  }
  const u = (tankta ? 13 + D.dis * 0.4 : 8.6) * (innerWidth < innerHeight ? 1.25 : 1), bas = v3.copy(P.d).multiplyScalar(P.r + (tankta ? 2.2 : 1.3));
  const k = v4.copy(bas).addScaledVector(P.kam, -Math.cos(P.egim) * u).addScaledVector(P.d, Math.sin(P.egim) * u);
  let yuk = 0; for (const t of [0.25, 0.45, 0.7, 1]) { v1.copy(bas).lerp(k, t); const r = v1.length(); yuk = Math.max(yuk, (zeminV(v1.normalize()) + 0.9 - r) / t); }
  yuk = Math.min(yuk, 18); P.yuksel += (yuk - P.yuksel) * Math.min(1, dt * (yuk > P.yuksel ? 7 : 2.5));
  k.addScaledVector(P.d, P.yuksel);
  const kes = P.kesKamera, s = kes ? 1 : Math.min(1, dt * 10); P.kesKamera = false;
  kamera.position.lerp(k, s); kBak.lerp(bas.addScaledVector(P.kam, 1.6), kes ? 1 : Math.min(1, s * 1.3)); kamera.up.copy(P.d);
  if (sarsinti > 0.01) { kamera.position.add(v1.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(sarsinti * 0.5)); sarsinti *= Math.exp(-dt * 6); }
  kamera.lookAt(kBak);
  gunes.target.position.copy(P.d).multiplyScalar(P.r); gunes.position.copy(gunes.target.position).addScaledVector(P.d, 42).addScaledVector(P.gun, 24);
}

/* ---------- Ses ---------- */
let AC = null, gurultu, anaSes, motor;
const ses = {
  ac() {
    if (AC) return AC.resume?.(); const S = window.AudioContext || window.webkitAudioContext; if (!S) return;
    AC = new S(); anaSes = AC.createGain(); anaSes.gain.value = D.sesKapali ? 0 : 0.5; anaSes.connect(AC.destination);
    gurultu = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = gurultu.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    const o = AC.createOscillator(), f = AC.createBiquadFilter(); motor = AC.createGain(); motor.gain.value = 0; o.type = 'sawtooth'; o.frequency.value = 48; f.frequency.value = 220; o.connect(f).connect(motor).connect(anaSes); o.start(); motor.o = o;
  },
  hisir(sure, frek, g, son = frek) { if (!AC) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(), t = AC.currentTime; s.buffer = gurultu; f.type = 'lowpass'; f.frequency.setValueAtTime(frek, t); f.frequency.exponentialRampToValueAtTime(son, t + sure); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + sure); s.connect(f).connect(a).connect(anaSes); s.start(t, Math.random() * 0.5, sure); },
  ton(f1, f2, sure, g, tip = 'sine', ge = 0) { if (!AC) return; const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime + ge; o.type = tip; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + sure); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + sure); o.connect(a).connect(anaSes); o.start(t); o.stop(t + sure); },
  hart(g) { ses.hisir(0.11, rnd(900, 1700), 0.5 * g, 300); ses.ton(rnd(150, 200), 80, 0.09, 0.25 * g, 'triangle'); },
  para() { ses.ton(880, 1320, 0.12, 0.2); ses.ton(1320, 1760, 0.16, 0.16, 'sine', 0.07); },
  top() { ses.ton(260, 60, 0.25, 0.6, 'square'); ses.hisir(0.2, 1200, 0.4, 200); },
  patla() { ses.hisir(0.6, 900, 1, 60); ses.ton(120, 35, 0.5, 0.8); },
  al() { [523, 659, 784].forEach((f, i) => ses.ton(f, f, 0.18, 0.25, 'triangle', i * 0.08)); },
  odul() { [523, 659, 784, 1047, 1319].forEach((f, i) => ses.ton(f, f, 0.3, 0.28, 'triangle', i * 0.11)); },
};

/* ---------- Ekran yazıları ---------- */
let bildirT;
function bildir(m) { const b = $('bildirim'); b.textContent = m; b.classList.add('var'); clearTimeout(bildirT); bildirT = setTimeout(() => b.classList.remove('var'), 2600); }
const ucan = Array.from({ length: 8 }, () => { const e = document.createElement('div'); e.className = 'uc big'; $('hud').append(e); return { e, t: 9 }; }); let ucNo = 0;
function ucanYap(dt) {
  birikSure += dt;
  if (birikti >= 1 && birikSure > 0.45) {
    const u = ucan[ucNo = (ucNo + 1) % 8]; u.e.textContent = '+' + sayi(birikti); birikti = 0; birikSure = 0;
    v1.copy(P.d).multiplyScalar(P.r + (tankta ? 4.5 : 3)).project(kamera); u.x = (v1.x + 1) / 2 * innerWidth + rnd(-40, 40); u.y = (1 - v1.y) / 2 * innerHeight; u.t = 0;
  }
  for (const u of ucan) if (u.t < 1) { u.t += dt * 1.1; u.e.style.transform = `translate(${u.x}px,${u.y - u.t * 70}px) translate(-50%,-50%)`; u.e.style.opacity = u.t >= 1 ? 0 : Math.min(1, 2.4 - u.t * 2.4); }
}
let hudT = 0, sonIpucu = '';
function hudYaz(zorla) {
  $('kirinti').textContent = sayi(D.para); const o = oran() * 100;
  $('yuzde').textContent = '%' + (o < 10 ? o.toFixed(1).replace('.', ',') : Math.floor(o)); $('cubuk').firstChild.style.width = o + '%'; $('gezegen').textContent = dunya().ad;
  const d = zeminV(P.d, ustR) - zeminV(P.d), k = katmanBul(d + 0.05), cek = zeminV(P.d) < CEKIRDEK + 0.1;
  $('katman').innerHTML = `<i style="background:${cek ? '#c0102c' : dunya().renk[k]}"></i>${cek ? 'Kiraz çekirdek' : dunya().isim[k]}`;
  const n = urunler().filter(u => u.acik && D.para >= u.fiyat).length, b = $('dukkanac').querySelector('b'); b.hidden = !n; b.textContent = n;
  $('tankbtn').hidden = !D.tank; $('tankbtn').textContent = tankta ? 'Tanktan in' : 'Tanka bin'; $('ye').textContent = tankta ? 'Ateş' : 'Ye';
  const ip = tankta ? '<kbd>WASD</kbd> sür ve ye <kbd>Boşluk</kbd> top at <kbd>T</kbd> in <kbd>B</kbd> dükkan' : `<kbd>WASD</kbd> yürü <kbd>Boşluk</kbd> veya fareyi basılı tut: ye <kbd>B</kbd> dükkan${D.tank ? ' <kbd>T</kbd> tank' : ''}`;
  if (ip !== sonIpucu) $('ipucu').innerHTML = sonIpucu = ip;
}

/* ---------- Dükkan ---------- */
const resim = {};
function resimCek() {
  const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(28, 1, 0.1, 100), l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(3, 5, 6); s.add(l, new THREE.HemisphereLight('#fff', '#ffd9c0', 2.1));
  cizer.setPixelRatio(1); cizer.shadowMap.enabled = false;
  const cek = (ad, o, w = 300, h = 260, ry = -0.5, rx = 0.25, yakin = 1) => {
    cizer.setSize(w, h, false); k.aspect = w / h; k.updateProjectionMatrix(); const g = grup(o); s.add(g); g.rotation.set(rx, ry, 0); g.updateMatrixWorld(true);
    const kt = new THREE.Box3().setFromObject(g), c = kt.getCenter(V()), b = kt.getSize(V()); const u = Math.max(b.y, b.x / k.aspect) / 2 / Math.tan(14 * PI / 180) / yakin + b.z / 2;
    k.position.set(c.x, c.y, c.z + u); k.lookAt(c); cizer.setClearColor(0, 0); cizer.render(s, k); resim[ad] = canvas.toDataURL(); s.remove(g);
  };
  aletModel.forEach((m, i) => { const o = m(); o.rotation.z = i ? -0.5 : 0; cek('alet' + i, o); });
  const ob = oburYap(); ob.agiz.scale.y = 1.15; ob.govde.scale.set(1.35, 1, 1.35); ob.agiz.position.z = 0.8; ob.el.position.x = 1; cek('mide', ob, 300, 260, -0.35, 0.1);
  cek('ayak', model([[G.kutu(0.9, 0.26, 2.1, 0.1), '#fff', [0, 0.13, 0]], [G.kutu(0.8, 0.5, 1.9, 0.22), '#e3203f', [0, 0.45, 0]], [G.kutu(0.76, 0.8, 0.9, 0.22), '#e3203f', [0, 0.75, -0.48]], [G.kure(0.36), '#3d1a10', [0, 1.13, -0.5], [0, 0, 0], [0.9, 0.25, 1]], ...[0, 1, 2].map(i => [G.kutu(0.7, 0.08, 0.1, 0.03), '#ffc928', [0, 0.78 - i * 0.03, 0.08 + i * 0.24]]), [G.koni(0.28, 1, 3), '#ffc928', [0.45, 0.85, -1], [-1.7, 0, 0], [0.3, 1, 1]], [G.koni(0.28, 1, 3), '#ffc928', [-0.45, 0.85, -1], [-1.7, 0, 0], [0.3, 1, 1]]]), 300, 260, -1.1, 0.3);
  cek('adam', adamModel(), 300, 260, -0.3, 0.05);
  const t = tankYap(); t.ust.rotation.x = -0.45; t.alt.rotation.x = 0.25; const su = oburYap(); su.scale.setScalar(0.78); su.position.set(0, 1.75, -0.45); su.el.visible = false; t.add(su); cek('tank', t, 760, 560, -0.62, 0.22, 1.02);
  const t2 = tankYap(); cek('dis', grup(t2.ust, t2.alt), 300, 260, -0.4, 0.15); t2.ust.rotation.x = -0.4; cek('top', topModel(), 300, 260, 0.2, 0.3, 0.9);
  cizer.shadowMap.enabled = true;
}
const yFiyat = k => Math.round(YUKSELTME[k].ilk * YUKSELTME[k].kat ** D[k] / 10) * 10;
function urunler() {
  const u = [];
  if (!D.tank) u.push({ id: 'tank', fiyat: TANK_FIYAT, acik: true });
  ALETLER.forEach((a, i) => i && u.push({ id: 'alet' + i, grup: 0, ad: a.ad, not: a.not, fiyat: a.fiyat, acik: i > D.alet, durum: i === D.alet ? 'Elinde' : 'Aldın', img: 'alet' + i }));
  for (const k in YUKSELTME) { const y = YUKSELTME[k]; if (y.tank && !D.tank) continue; u.push({ id: k, grup: 1, ad: y.ad + (D[k] ? ' ' + D[k] : ''), not: y.not, fiyat: yFiyat(k), acik: D[k] < y.max, durum: 'En üst seviye', img: k }); }
  return u;
}
function dukkanCiz() {
  const u = urunler(), yaz = f => D.para >= f ? `Al: ${sayi(f)}` : `${sayi(f - D.para)} eksik`;
  const izg = g => `<div class="izgara">${u.filter(x => x.grup === g).map(x => `<article class="${x.acik ? '' : 'var'}"><img src="${resim[x.img]}" alt=""><h4>${x.ad}</h4><p>${x.not}</p><button data-al="${x.id}" ${x.acik && D.para >= x.fiyat ? '' : 'disabled'}>${x.acik ? yaz(x.fiyat) : x.durum}</button></article>`).join('')}</div>`;
  $('dpara').textContent = sayi(D.para) + ' kırıntı';
  $('liste').innerHTML = `<div id="tankkart" style="background:${dunya().gok[0]}"><img src="${resim.tank}" alt="Dev dişli sarı tank"><div><h3>Kek yeme tankı</h3><p>${D.tank ? 'Senin! Sürdükçe önüne çıkan her şeyi yer, krema topuyla uzağı patlatır.' : 'Dev dişleriyle sürerken yer. Krema topu kekte koca delikler açar.'}</p>${D.tank ? `<button data-al="bin" class="koyu">${tankta ? 'Tanktan in' : 'Tanka bin'}</button>` : `<button data-al="tank" ${D.para >= TANK_FIYAT ? '' : 'disabled'}>${yaz(TANK_FIYAT)}</button>`}</div></div>`
    + (D.tank ? '<h3>Güçlendirmeler</h3>' + izg(1) + '<h3>Aletler</h3>' + izg(0) : '<h3>Aletler</h3>' + izg(0) + '<h3>Güçlendirmeler</h3>' + izg(1));
}
function satinAl(id) {
  if (id === 'bin') { dukkanKapat(); return tankDegis(); }
  const u = urunler().find(x => x.id === id); if (!u || !u.acik || D.para < u.fiyat) return;
  D.para -= u.fiyat; ses.al();
  if (id === 'tank') {
    D.tank = 1; vitrinTank.visible = false; dukkanKapat(); tankta = true; P.r = zeminV(P.d) + 26; P.vr = -4; P.iniyor = 1; P.hiz = 0; yonlendir(tank, P.d, P.yuz); bildir('Kek yeme tankı geliyor!'); ses.odul(); kaydet(); return hudYaz();
  }
  if (id.startsWith('alet')) D.alet = +id.slice(4); else D[id]++;
  if (id === 'adam') adamlariKur();
  const kay = $('liste').scrollTop; dukkanCiz(); $('liste').scrollTop = kay; hudYaz(); kaydet();
  ($('liste').querySelector(`[data-al="${id}"]:not(:disabled)`) || $('kapat')).focus({ preventScroll: true });
}
function dukkanAc() { if (asama !== 'oyun' || P.iniyor > 0) return; birak(); asama = 'dukkan'; dukkanCiz(); $('dukkan').hidden = false; $('liste').scrollTop = 0; $('kapat').focus(); }
function dukkanKapat() { asama = 'oyun'; $('dukkan').hidden = true; canvas.focus(); }
function tankDegis() { if (!D.tank || P.iniyor > 0 || asama !== 'oyun') return; tankta = !tankta; P.cigne = 0; if (tankta) yonlendir(tank, P.d, P.yuz); sac(P.d.clone().multiplyScalar(P.r), 2, 14, 1.5); ses.al(); hudYaz(); }
$('liste').addEventListener('click', e => { const b = e.target.closest('[data-al]'); if (b) satinAl(b.dataset.al); });
$('dukkanac').onclick = dukkanAc; $('kapat').onclick = dukkanKapat; $('dukkan').addEventListener('click', e => { if (e.target === $('dukkan')) dukkanKapat(); });
$('tankbtn').onclick = () => { tankDegis(); canvas.focus(); };
const sesYaz = () => { $('ses').classList.toggle('kapali', D.sesKapali); if (AC) anaSes.gain.value = D.sesKapali ? 0 : 0.5; };
$('ses').onclick = () => { D.sesKapali = !D.sesKapali; sesYaz(); kaydet(); canvas.focus(); };

/* ---------- Gezegen bitti ---------- */
let finalT = 0;
function finalBasla() { asama = 'final'; finalT = 0; birak(); for (const t of toplar) sahne.remove(t.o); toplar.length = 0; ses.odul(); bildir('Son lokma!'); }
function finalYap(dt) {
  finalT += dt; const k = Math.max(0, 1 - (finalT / 1.8) ** 2); gezegen.scale.setScalar(Math.max(0.001, k)); tank.visible = obur.visible = false;
  if (Math.random() < dt * 30) { const d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); sac(d.multiplyScalar(R * k), rnd(0, 8) | 0, 6, 3); }
  if (finalT > 2.2) {
    asama = 'bitti'; const dk = Math.floor(D.sure / 60), sn = Math.floor(D.sure % 60), s = DUNYALAR[(D.dunya + 1) % DUNYALAR.length];
    $('bresim').src = resim.mide; $('bmetin').textContent = `${dunya().ad} gezegeni ${dk ? dk + ' dakika ' : ''}${sn} saniyede bitti. Yeni gezegen daha sert ama daha çok kırıntı verir. Aldığın her şey seninle gelir.`;
    $('sonraki').textContent = 'Sıradaki: ' + s.ad; $('bitti').hidden = false; $('sonraki').focus(); ses.patla();
  }
}
$('sonraki').onclick = () => { D.dunya++; D.sure = 0; sertUyari = 0; $('bitti').hidden = true; asama = 'oyun'; dunyaKur(); if (tankta) yonlendir(tank, P.d, P.yuz); P.kesKamera = true; kaydet(); canvas.focus(); bildir(dunya().ad); };

/* ---------- Kayıt ---------- */
const ANAHTAR = 'kek-dunyasi-1'; let silindi = false;
function paket() {
  const b = new Uint8Array(TOP * 2); for (let q = 0; q < TOP; q++) { const v = Math.round(clamp((ustR[q] - H[q]) / 24, 0, 1) * 65535); b[q * 2] = v >> 8; b[q * 2 + 1] = v & 255; }
  let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return { D, tankta, h: btoa(s), yenen, cek: cekirdekGorundu, sus: sus.flatMap(u => u.tane.map(t => t.y ? '1' : '0')).join('') };
}
function kaydet() { if (asama === 'giris' || asama === 'final' || asama === 'bitti') return; try { localStorage.setItem(ANAHTAR, JSON.stringify(paket())); } catch {} }
function kayitOku() { try { const k = JSON.parse(localStorage.getItem(ANAHTAR)); return k && k.D && k.h && atob(k.h).length === TOP * 2 ? k : null; } catch { return null; } }
addEventListener('pagehide', kaydet); document.addEventListener('visibilitychange', () => { if (document.hidden) { birak(); kaydet(); } });
setInterval(() => asama === 'oyun' && kaydet(), 15000);

/* ---------- Döngü ---------- */
function boyut() { const w = innerWidth, h = innerHeight; cizer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(hover:none)').matches ? 1.5 : 2)); cizer.setSize(w, h, false); kamera.aspect = w / h; kamera.fov = w < h ? 64 : 55; kamera.updateProjectionMatrix(); }
addEventListener('resize', boyut);
function adim(dt) {
  if (asama === 'oyun') {
    D.sure += dt; oyuncuYap(dt); adamlarYap(dt); toplarYap(dt); kirliCiz(); ucanYap(dt);
    if ((hudT -= dt) < 0) { hudT = 0.12; hudYaz(); }
    if (oran() >= 1) finalBasla();
  } else if (asama === 'final') finalYap(dt);
  if (asama !== 'dukkan') { if (asama !== 'final' && asama !== 'bitti') gorunus(dt); kirYap(dt); kameraYap(dt); if (!AZ_HAREKET) bulutlar.rotateOnWorldAxis(YUKARI, dt * 0.012); }
  if (motor) { motor.gain.value = tankta && asama === 'oyun' ? 0.05 + P.hiz * 0.012 : 0; motor.o.frequency.value = 42 + P.hiz * 5; }
}
let once = 0;
function dongu(t) { requestAnimationFrame(dongu); const dt = Math.min(0.05, (t - once) / 1000 || 0.016); once = t; adim(dt); cizer.render(sahne, kamera); }

function basla(kayit) {
  ses.ac(); if (kayit) { D = { ...yeniDurum(), ...kayit.D }; tankta = !!(kayit.tankta && D.tank); } else { D = { ...yeniDurum(), sesKapali: D.sesKapali }; tankta = false; }
  asama = 'oyun'; dunyaKur(kayit); if (tankta) yonlendir(tank, P.d, P.yuz); P.kesKamera = true; kBak.copy(P.d).multiplyScalar(P.r + 1.3);
  $('giris').hidden = true; $('hud').hidden = false; sesYaz(); canvas.focus(); kaydet();
}
function kur() {
  resimCek(); boyut();
  const k = kayitOku(); if (k) { D = { ...yeniDurum(), ...k.D }; }
  dunyaKur(k);
  $('basla').disabled = false; $('basla').textContent = k ? 'Yemeye devam et' : 'Yemeye başla'; $('basla').onclick = () => basla(k);
  $('sifirla').hidden = !k; let emin = false; $('sifirla').onclick = () => { if (!emin) { emin = true; $('sifirla').textContent = 'Emin misin? Hepsi silinir'; } else basla(null); };
  requestAnimationFrame(dongu);
}
Promise.race([document.fonts ? document.fonts.load('800 40px "Baloo 2"', 'DÜKKAN') : 0, new Promise(r => setTimeout(r, 1200))]).catch(() => {}).then(kur);
