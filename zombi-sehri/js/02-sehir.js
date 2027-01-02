'use strict';
// Terk edilmiş şehir: dokular, binalar, iç mekânlar, sokak eşyaları, gökyüzü, çarpışma kutuları ve yol bulma ızgarası.
const H2 = Math.PI / 2;

/* ---------- Kir: düz renkli yüzeylere dünya konumuna bağlı leke ve pas ekler ---------- */
const IND = { value: .5 }; // iç mekâna giren gök ışığı
const grime = (m, { amt = .38, inner = false } = {}) => {
  m.onBeforeCompile = s => {
    s.uniforms.uInd = IND;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 gw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ngw=instanceMatrix*gw;\n#endif\nvGw=(modelMatrix*gw).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;uniform float uInd;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {float g=vn(vGw.xz*1.3+vGw.y*vec2(.9,.4))*.45+vn(vGw.xy*4.1+vGw.zz*3.7)*.3+vn(vGw.xy*15.+vGw.zz*13.)*.25;float st=vn(vec2(vGw.x+vGw.z,vGw.y*.22)*3.1);
        diffuseColor.rgb*=1.-${amt.toFixed(2)}*smoothstep(.38,.8,g*.65+st*.35);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.86,.68),smoothstep(.5,.85,st)*${(amt * .8).toFixed(2)});}`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + (inner ? 'reflectedLight.indirectDiffuse*=uInd;reflectedLight.indirectSpecular*=uInd;' : ''));
  }; m.customProgramCacheKey = () => 'g' + amt + inner; return m;
};
MAT.dirt = grime(new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .7 }));
MAT.rust = grime(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .45 }), { amt: .7 });
MAT.inn = grime(new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, envMapIntensity: .5 }), { amt: .32, inner: true });
MAT.innGl = grime(new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, envMapIntensity: .6 }), { amt: .3, inner: true });
MAT.paint = grime(new T.MeshStandardMaterial({ vertexColors: true, roughness: .36, metalness: .25 }), { amt: .55 });
MAT.soft.envMapIntensity = .7;

/* ---------- Çizilmiş dokular ---------- */
const NZ = canvasTex(512, 512, (x, w, h) => { const d = x.createImageData(w, h), L = (a, b) => { const r = seeded(9), t = Array.from({ length: a * b }, r); return (u, v) => { const X = u * a, Y = v * b, i = Math.floor(X), j = Math.floor(Y), f = X - i, g = Y - j, s = f * f * (3 - 2 * f), q = g * g * (3 - 2 * g), A = (m, n) => t[(n % b) * a + m % a]; return lerp(lerp(A(i, j), A(i + 1, j), s), lerp(A(i, j + 1), A(i + 1, j + 1), s), q); }; }, N = [4, 9, 21, 47, 130].map(n => L(n, n)); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let f = 0, a = .42; for (const n of N) { f += a * n(i / w, j / h); a *= .62; } const q = (j * w + i) * 4; d.data[q] = d.data[q + 1] = d.data[q + 2] = clamp((f - .18) * 340, 0, 255); d.data[q + 3] = 255; } x.putImageData(d, 0, 0); }).image;
const noiseOn = (x, w, h, a, mode = 'multiply', s = 1) => { x.save(); x.globalAlpha = a; x.globalCompositeOperation = mode; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) x.drawImage(NZ, i * w / s, j * h / s, w / s, h / s); x.restore(); };
const rep = t => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
const lin = t => { t.colorSpace = T.NoColorSpace; return t; };

// Cephe: 4 pencere x 4 kat. Renk, parlaklık ve kabartma birlikte çizilir.
const FAC = {
  tugla: { wall: '#8a5140', trim: '#b9a78f', win: [.56, .62], brick: 1 }, siva: { wall: '#b79a6c', trim: '#8c7350', win: [.5, .56] },
  beton: { wall: '#85878a', trim: '#6a6c70', win: [.78, .46], band: 1 }, mavi: { wall: '#6f8b92', trim: '#c5c3b4', win: [.5, .6] }, pembe: { wall: '#a8695c', trim: '#d2c3ab', win: [.46, .62] }
};
const facadeMat = k => {
  const o = FAC[k], R = seeded(k.length * 77 + k.charCodeAt(0)), S = 1024, C = S / 4, D = Array.from({ length: 16 }, () => ({ s: R(), b: R(), c: R(), q: R() }));
  const layer = (sz, kind) => canvasTex(sz, sz, x => {
    x.scale(sz / S, sz / S); const c = kind === 'c'; x.fillStyle = c ? o.wall : kind === 'r' ? '#e6e6e6' : '#b0b0b0'; x.fillRect(0, 0, S, S);
    if (o.brick && kind !== 'r') for (let j = 0; j < 64; j++) for (let i = 0; i < 17; i++) { const v = R(); x.fillStyle = c ? `rgba(${v > .5 ? '255,190,150' : '40,10,5'},${Math.abs(v - .5) * .34})` : '#c4c4c4'; x.fillRect(i * 64 - (j % 2) * 32 + 2, j * 16 + 2, 60, 12); }
    if (c) { noiseOn(x, S, S, .5); noiseOn(x, S, S, .22, 'overlay', 3); }
    for (let n = 0; n < 16; n++) {
      const d = D[n], X = (n % 4) * C, Y = (n >> 2) * C, w = C * o.win[0], h = C * o.win[1], a = X + (C - w) / 2, b = Y + C * .17;
      if (o.band && c) { x.fillStyle = 'rgba(30,32,36,.28)'; x.fillRect(X, b - 8, C, h + 16); }
      x.fillStyle = c ? o.trim : kind === 'r' ? '#dddddd' : '#f2f2f2'; x.fillRect(a - 11, b - 11, w + 22, h + 20); x.fillRect(a - 18, b + h + 4, w + 36, 11); // çerçeve ve denizlik
      if (c) { x.fillStyle = 'rgba(10,8,6,.34)'; x.fillRect(a - 18, b + h + 15, w + 36, 7); const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, '#0b1013'); g.addColorStop(.6, '#1d2a30'); g.addColorStop(1, '#2c3a3e'); x.fillStyle = g; } else x.fillStyle = kind === 'r' ? '#242424' : '#3a3a3a';
      x.fillRect(a, b, w, h);
      if (d.c < .4 && c) { x.fillStyle = ['#8d8570', '#6f4a44', '#5d6a63'][n % 3]; x.beginPath(); x.moveTo(a, b); x.lineTo(a + w * .42, b); x.quadraticCurveTo(a + w * .22, b + h * .5, a + w * .28, b + h * .95); x.lineTo(a, b + h * .8); x.fill(); }
      const broken = d.s < .42; if (broken) { x.fillStyle = c ? '#040506' : kind === 'r' ? '#ffffff' : '#101010'; x.beginPath(); const m = a + w * (.3 + d.b * .4), e = b + h * (.3 + d.q * .4); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.beginPath(); let t = 0; for (let i = 0; i < 9; i++) { t += .35 + R() * .7; const r = .3 + R() * .45; x.lineTo(m + Math.cos(t) * r * w, e + Math.sin(t) * r * h); } x.fill(); x.restore(); }
      x.fillStyle = c ? '#3a3733' : '#d8d8d8'; x.fillRect(a + w / 2 - 4, b, 8, h); if (w < C * .7) x.fillRect(a, b + h * .32, w, 7); else { x.fillRect(a + w * .25 - 3, b, 6, h); x.fillRect(a + w * .75 - 3, b, 6, h); }
      if (d.s > .78) for (let i = 0; i < 3; i++) { x.save(); x.translate(a + w / 2, b + h * (.2 + i * .3)); x.rotate((d.b - .5) * .5 + (i - 1) * .12); x.fillStyle = c ? ['#7a6244', '#665037', '#857052'][i] : kind === 'r' ? '#ffffff' : '#ffffff'; x.fillRect(-w * .6, -13, w * 1.2, 27); x.restore(); }
      if (c) { const g = x.createLinearGradient(0, b + h + 18, 0, Y + C * 1.25); g.addColorStop(0, `rgba(20,14,8,${.35 * d.q})`); g.addColorStop(1, 'rgba(20,14,8,0)'); x.fillStyle = g; x.fillRect(a + w * d.b * .5, b + h + 18, w * .45, C * .5); }
    }
    if (c) { noiseOn(x, S, S, .28, 'multiply', 2); }
  });
  const t = rep(layer(S, 'c')), r = lin(rep(layer(512, 'r'))), b = lin(rep(layer(512, 'b')));
  return new T.MeshStandardMaterial({ map: t, roughnessMap: r, roughness: 1, bumpMap: b, bumpScale: 2.2, envMapIntensity: .8 });
};
const shutterMat = () => { const R = seeded(5), W = 2048, GR = ['KAÇIN', 'GELİYORLAR', 'YARDIM EDİN', 'ÖLÜ ŞEHİR', 'KİMSE KALMADI', 'SESSİZ OL']; return new T.MeshStandardMaterial({
  roughness: .75, metalness: .15, envMapIntensity: .6, map: rep(canvasTex(W, 512, x => { for (let i = 0; i < 4; i++) { const a = i * 512; x.fillStyle = '#6f6a62'; x.fillRect(a, 0, 512, 512); const c = ['#4f6a72', '#8b8f90', '#7d4a3c', '#5b6a4c'][i]; x.fillStyle = c; x.fillRect(a + 34, 60, 444, 452); for (let j = 0; j < 30; j++) { x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(a + 34, 60 + j * 15, 444, 4); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(a + 34, 65 + j * 15, 444, 3); } x.fillStyle = '#3c3833'; x.fillRect(a + 20, 44, 472, 18); x.save(); x.translate(a + 256, 290 + R() * 60); x.rotate((R() - .5) * .18); x.font = '400 84px "Rubik Dirt","Arial Black",sans-serif'; x.textAlign = 'center'; x.fillStyle = ['#c9261c', '#e9e2d0', '#151515', '#c9261c'][i]; const t = GR[i + (i > 1 ? 1 : 0)]; const m = x.measureText(t).width; x.scale(Math.min(1, 410 / m), 1); x.fillText(t, 0, 0); x.restore(); } noiseOn(x, W, 512, .6, 'multiply', 2); })) }); };
const groundMat = (base, rep8, lines) => new T.MeshStandardMaterial({ roughness: .93, envMapIntensity: .55, map: (() => { const t = rep(canvasTex(1024, 1024, x => { const R = seeded(31); x.fillStyle = base; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 9000; i++) { const v = R(); x.fillStyle = `rgba(${v > .5 ? '255,255,255' : '0,0,0'},${.05 + R() * .1})`; x.fillRect(R() * 1024, R() * 1024, 2, 2); } noiseOn(x, 1024, 1024, .55); if (lines) { x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 5; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 1024); x.moveTo(0, i * 128); x.lineTo(1024, i * 128); x.stroke(); } } else { x.lineCap = 'round'; for (let k = 0; k < 13; k++) { let a = R() * 1024, b = R() * 1024, t = R() * 6.28; x.strokeStyle = 'rgba(8,8,8,.7)'; for (let i = 0; i < 26; i++) { x.lineWidth = 1 + R() * 3; x.beginPath(); x.moveTo(a, b); t += (R() - .5) * 1.3; a += Math.cos(t) * 17; b += Math.sin(t) * 17; x.lineTo(a, b); x.stroke(); } } } })); t.repeat.set(rep8, rep8); return t; })() });

/* ---------- Dokulu dörtgen toplayıcı ---------- */
class Quads {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  // a: sol alt köşe, e: yatay kenar, f: dikey kenar
  add(a, e, f, u0, v0, u1, v1) { const b = this.p.length / 3, n = V(...e).cross(V(...f)).normalize(); for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { this.p.push(a[0] + e[0] * s + f[0] * t, a[1] + e[1] * s + f[1] * t, a[2] + e[2] * s + f[2] * t); this.n.push(n.x, n.y, n.z); this.u.push(lerp(u0, u1, s), lerp(v0, v1, t)); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  // dik kutunun dört yüzü
  walls(x0, x1, y0, y1, z0, z1, uf, v0, v1, off = 0) { const w = x1 - x0, d = z1 - z0; this.add([x0, y0, z1], [w, 0, 0], [0, y1 - y0, 0], off, v0, off + uf(w), v1); this.add([x1, y0, z0], [-w, 0, 0], [0, y1 - y0, 0], off, v0, off + uf(w), v1); this.add([x1, y0, z1], [0, 0, -d], [0, y1 - y0, 0], off, v0, off + uf(d), v1); this.add([x0, y0, z0], [0, 0, d], [0, y1 - y0, 0], off, v0, off + uf(d), v1); }
  mesh(m, sh = true) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = sh; return o; }
}

/* ---------- Çarpışma ve yol bulma ---------- */
const HALF = 131, NG = 264, NO = 132; // ızgara: 1 metrelik hücreler
const Col = {
  all: [], grid: new Map(), solid: new Uint8Array(NG * NG), solid2: new Uint8Array(NG * NG), low: new Float32Array(NG * NG),
  box(x0, x1, y0, y1, z0, z1, o = {}) { const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), ...o }; this.all.push(b); return b; },
  bake() {
    for (const b of this.all) {
      for (let i = Math.floor(b.x0 / 8); i <= Math.floor(b.x1 / 8); i++) for (let j = Math.floor(b.z0 / 8); j <= Math.floor(b.z1 / 8); j++) { const k = i * 1000 + j; this.grid.has(k) || this.grid.set(k, []); this.grid.get(k).push(b); }
      if (b.y0 > 1.7 || b.y1 < .45) continue; const m = .3;
      for (let i = Math.max(0, Math.ceil(b.x0 - m + NO - .5)); i <= Math.min(NG - 1, Math.floor(b.x1 + m + NO - .5)); i++) for (let j = Math.max(0, Math.ceil(b.z0 - m + NO - .5)); j <= Math.min(NG - 1, Math.floor(b.z1 + m + NO - .5)); j++) this.solid[j * NG + i] = 1;
    }
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NG || y >= NG || this.solid[y * NG + x]) s = 1; } this.solid2[j * NG + i] = s; }
  },
  near(x, z) { return this.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) || []; },
  around(x, z, r) { const S = new Set(); for (const a of [-r, r]) for (const b of [-r, r]) for (const c of this.near(x + a, z + b)) S.add(c); return S; },
  cell(x, z) { const i = Math.floor(x + NO), j = Math.floor(z + NO); return i < 0 || j < 0 || i >= NG || j >= NG ? -1 : j * NG + i; },
  free(x, z, big) { const c = this.cell(x, z); return c >= 0 && !(big ? this.solid2 : this.solid)[c]; },
  slab(x, z) { const a = Math.abs(((x + 125) % 50 + 50) % 50 - 25), b = Math.abs(((z + 125) % 50 + 50) % 50 - 25); return a < 18 && b < 18 && Math.abs(x) < 118 && Math.abs(z) < 118 ? .15 : 0; },
  // Işın: en yakın kutuya uzaklık
  ray(o, d, max = 300) {
    let best = max, hit = null, n = 0; const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (const b of this.all) {
      let a = (b.x0 - o.x) * ix, c = (b.x1 - o.x) * ix, e = (b.y0 - o.y) * iy, f = (b.y1 - o.y) * iy, g = (b.z0 - o.z) * iz, h = (b.z1 - o.z) * iz;
      const nx = Math.min(a, c), ny = Math.min(e, f), nz = Math.min(g, h), t0 = Math.max(nx, ny, nz), t1 = Math.min(Math.max(a, c), Math.max(e, f), Math.max(g, h));
      if (t1 < 0 || t0 > t1 || t0 < 0 || t0 > best) continue; best = t0; hit = b; n = t0 === nx ? 0 : t0 === ny ? 1 : 2;
    }
    let gr = false; if (d.y < 0) { const t = (0.02 - o.y) * iy; const sl = this.slab(o.x + d.x * t, o.z + d.z * t), t2 = (sl + .01 - o.y) * iy; if (t2 > 0 && t2 < best) { best = t2; hit = null; n = 1; gr = true; } }
    return { t: best, b: hit, n: [V(-Math.sign(d.x), 0, 0), V(0, -Math.sign(d.y), 0), V(0, 0, -Math.sign(d.z))][n], any: !!hit || gr };
  },
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d * 2); for (let i = 1; i < n; i++) if (!this.free(lerp(ax, bx, i / n), lerp(az, bz, i / n))) return false; return true; }
};
// Oyuncuya doğru akış haritası: bütün zombiler tek hesapla yol bulur
const Flow = {
  d: new Uint16Array(NG * NG), d2: new Uint16Array(NG * NG), q: new Int32Array(NG * NG),
  run(x, z, big) {
    const D = big ? this.d2 : this.d, S = big ? Col.solid2 : Col.solid, q = this.q; D.fill(65535); let a = 0, b = 0; const ci = Math.floor(x + NO), cj = Math.floor(z + NO);
    for (let r = 0; r <= (big ? 14 : 4) && !b; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const X = ci + i, Y = cj + j; if (X < 0 || Y < 0 || X >= NG || Y >= NG) continue; const c = Y * NG + X; if (!S[c] && D[c]) { D[c] = 0; q[b++] = c; } }
    while (a < b) { const c = q[a++], n = D[c] + 1, i = c % NG; if (i > 0 && !S[c - 1] && D[c - 1] > n) { D[c - 1] = n; q[b++] = c - 1; } if (i < NG - 1 && !S[c + 1] && D[c + 1] > n) { D[c + 1] = n; q[b++] = c + 1; } if (c >= NG && !S[c - NG] && D[c - NG] > n) { D[c - NG] = n; q[b++] = c - NG; } if (c < NG * (NG - 1) && !S[c + NG] && D[c + NG] > n) { D[c + NG] = n; q[b++] = c + NG; } }
  },
  // bulunduğu hücreden en alçak komşuya yön
  dir(x, z, big, out) {
    const D = big ? this.d2 : this.d, i = Math.floor(x + NO), j = Math.floor(z + NO); let best = D[j * NG + i] ?? 65535, bx = 0, bz = 0; const at = (a, b) => a < 0 || b < 0 || a >= NG || b >= NG ? 65535 : D[b * NG + a];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const v = at(i + a, j + b); if (v === 65535) continue; if (a && b && (at(i + a, j) === 65535 || at(i, j + b) === 65535)) continue; const s = v + (a && b ? .4 : 0); if (s < best) { best = s; bx = a; bz = b; } }
    if (!bx && !bz) { out.set(0, 0, 0); return 65535; } out.set(i + bx + .5 - NO - x, 0, j + bz + .5 - NO - z).normalize(); return best;
  }
};

/* ---------- Gökyüzü ve günün saati ---------- */
const SKY = {
  gun: { zen: '#5d7f92', hor: '#d8c7a0', sun: '#ffe0ac', si: 3.3, sky: '#c6d6dc', gnd: '#8a7c66', hi: 2, fog: .0068, ex: 1.18, env: 1 },
  aksam: { zen: '#3b3552', hor: '#e0662c', sun: '#ff8440', si: 2.7, sky: '#a98ba6', gnd: '#7d5140', hi: 1.5, fog: .0095, ex: 1.08, env: .7 },
  gece: { zen: '#060c1a', hor: '#1d3442', sun: '#9dc0ff', si: 1.7, sky: '#5878a4', gnd: '#25333e', hi: 1.35, fog: .0135, ex: 1.3, env: .22 }
};
for (const k in SKY) for (const c of ['zen', 'hor', 'sun', 'sky', 'gnd']) SKY[k][c] = new T.Color(SKY[k][c]);

const City = {
  lots: [], doors: [], fires: [], spots: [], lights: [],
  sky() {
    const m = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { zen: { value: new T.Color() }, hor: { value: new T.Color() }, sc: { value: new T.Color() }, sd: { value: V(0, 1, 0) }, t: { value: 0 }, nt: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: NOISE + `varying vec3 d;uniform vec3 zen,hor,sc,sd;uniform float t,nt;void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(y,.48));float s=max(dot(v,sd),0.);
        c+=sc*(pow(s,8.)*.16+pow(s,80.)*.3)*(1.-nt*.6);c+=sc*mix(smoothstep(.9992,.9996,s)*14.,smoothstep(.9988,.99915,s)*(1.6-.9*vn(v.xy*60.)),nt);
        if(nt>.1){vec2 q=v.xz/(y+.4)*210.,g=floor(q);float r=h2(g);c+=vec3(.8,.9,1.)*step(.9955,r)*smoothstep(.34,.1,length(fract(q)-.5))*nt*smoothstep(.05,.4,y)*(.5+.5*sin(t*3.+r*900.));}
        if(v.y>.01){vec2 p=v.xz/(y+.14);float f=fbm(p*vec2(1.2,1.9)+t*.012);f=smoothstep(.36,.85,f)*smoothstep(.01,.22,y);vec3 k=mix(hor*.9,zen*.55,.5)+sc*pow(s,5.)*.35*(1.-nt*.7);c=mix(c,k,f*.78);}gl_FragColor=vec4(c,1.);}`
    })); m.frustumCulled = false; m.renderOrder = -10; return m;
  },
  // n: 0 gündüz, 1 akşam, 2 gece
  light(n, x, z) {
    const A = n < 1 ? SKY.gun : SKY.aksam, B = n < 1 ? SKY.aksam : SKY.gece, t = n < 1 ? n : n - 1, u = this.dome.material.uniforms, c = (o, k) => o.copy(A[k]).lerp(B[k], t), f = k => lerp(A[k], B[k], t);
    c(u.zen.value, 'zen'); c(u.hor.value, 'hor'); c(u.sc.value, 'sun'); c(this.sun.color, 'sun'); c(this.hemi.color, 'sky'); c(this.hemi.groundColor, 'gnd'); this.hemi.intensity = f('hi');
    const nt = clamp(n - 1, 0, 1); u.nt.value = nt; const el = n < 1 ? lerp(.72, .13, n) : n < 1.5 ? lerp(.13, .03, (n - 1) * 2) : lerp(.03, .75, (n - 1.5) * 2), az = n < 1.5 ? .9 : 3.6; u.sd.value.set(Math.cos(az), el * 1.1, Math.sin(az)).normalize();
    this.sun.intensity = f('si') * smooth(.02, .14, el); this.sun.target.position.set(x, 0, z); this.sun.position.copy(u.sd.value).multiplyScalar(130).add(this.sun.target.position);
    this.fog.color.copy(u.hor.value).multiplyScalar(lerp(.8, .62, nt)); this.fog.density = f('fog'); G.ex = f('ex'); this.nt = nt; this.n = n;
    const e = f('env'); for (const m of this.envs) m.envMapIntensity = m.e0 * e; IND.value = lerp(.8, .5, nt);
  },
  build(scene) {
    this.scene = scene; const R = this.R = seeded(20260102), r = (a, b) => a + R() * (b - a), pk = a => a[Math.floor(R() * a.length)];
    this.dome = this.sky(); scene.add(this.dome); this.fog = scene.fog = new T.FogExp2(0xffffff, .01);
    const L = this.sun = new T.DirectionalLight(0xffffff, 3); L.castShadow = true; L.shadow.mapSize.set(TOUCH ? 1536 : 3072, TOUCH ? 1536 : 3072); const sc = L.shadow.camera; sc.left = sc.bottom = -48; sc.right = sc.top = 48; sc.near = 10; sc.far = 260; L.shadow.normalBias = .05; L.shadow.bias = -.0005; scene.add(L, L.target); this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1); scene.add(this.hemi);
    this.fac = {}; for (const k in FAC) this.fac[k] = { q: new Quads(), m: facadeMat(k) }; this.shut = { q: new Quads(), m: shutterMat() };
    this.B = {}; this.envs = [];
    const cb = (x, z) => this.B[Math.floor((x + 150) / 100) + ',' + Math.floor((z + 150) / 100)] ||= new Builder(); this.cb = cb;
    const bx = (c, x0, x1, y0, y1, z0, z1, m = 'dirt', col = true) => { cb((x0 + x1) / 2, (z0 + z1) / 2).add(BOX, c, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [0, 0, 0], [x1 - x0, y1 - y0, z1 - z0], m); if (col) Col.box(x0, x1, y0, y1, z0, z1); }; this.bx = bx;
    // tabelalar tek dokuda
    this.signC = document.createElement('canvas'); this.signC.width = this.signC.height = 2048; this.signN = 0; this.signQ = new Quads();

    /* zemin ve yollar */
    const gr = new T.Mesh(new T.PlaneGeometry(560, 560), groundMat('#5b5a59', 56)); gr.rotation.x = -H2; gr.receiveShadow = true; scene.add(gr);
    const side = new Quads(), mark = new Quads(), ln = (x, z, w, d) => mark.add([x - w / 2, .02, z + d / 2], [w, 0, 0], [0, 0, -d], 0, 0, 1, 1);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = (i - 2) * 50, z = (j - 2) * 50; side.add([x - 18, .15, z + 18], [36, 0, 0], [0, 0, -36], x / 8, -z / 8, x / 8 + 4.5, -z / 8 + 4.5); bx('#8d8a84', x - 18.15, x + 18.15, 0, .149, z - 18.15, z + 18.15, 'dirt', false); }
    scene.add(side.mesh(groundMat('#8f8b84', 1, true))); scene.children.at(-1).castShadow = false;
    for (let a = 0; a < 6; a++) { const c = -125 + a * 50; for (let t = -118; t < 118; t += 6) { const m = ((t + 125) % 50 + 50) % 50; if (m < 11 || m > 41) continue; ln(c, t, .18, 3); ln(t, c, 3, .18); } for (let b = 0; b < 6; b++) { const e = -125 + b * 50; for (let k = -2; k <= 2; k++) { if (b < 5) ln(c + k * 2.4, e + 9.6, 1.1, 3); if (a < 5) ln(c + 9.6, e + k * 2.4, 3, 1.1); } } }
    const mk = mark.mesh(grime(new T.MeshStandardMaterial({ color: '#b9b4a4', roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { amt: .9 })); mk.castShadow = false; scene.add(mk);

    /* mahalle planı */
    const PLAN = { '2,2': 'meydan', '1,3': 'park', '3,1': 'benzin', '0,2': 'otopark', '0,4': ['depo', 2, 'ASKERİ DEPO'], '4,0': ['hastane', 0, 'DEVLET HASTANESİ'], '1,0': ['okul', 0, 'CUMHURİYET ORTAOKULU'], '3,3': ['avm', 2, 'ŞEHİR AVM'] };
    const SHOPS = [['market', 'BEREKET MARKET'], ['karakol', 'POLİS KARAKOLU'], ['ev', 'GÜL APARTMANI'], ['eczane', 'ŞİFA ECZANESİ'], ['av', 'AVCI MEHMET AV BAYİİ'], ['lokanta', 'USTA KEBAP'], ['ev', 'ÇINAR APARTMANI'], ['market', 'KARDEŞLER BAKKAL'], ['lokanta', 'FIRIN SICAK EKMEK'], ['depo', 'OTO TAMİR'], ['ev', 'OTEL YILDIZ'], ['karakol', 'MERKEZ BANKASI'], ['market', 'UCUZCU MARKET'], ['ev', 'DENİZ APARTMANI'], ['eczane', 'SAĞLIK OCAĞI'], ['lokanta', 'ÇAY OCAĞI'], ['okul', 'HALK KÜTÜPHANESİ'], ['depo', 'İTFAİYE'], ['ev', 'LALE APARTMANI'], ['av', 'KAMP DÜNYASI'], ['market', 'MANAV HASAN'], ['lokanta', 'BALIKÇI'], ['ev', 'HUZUR APARTMANI'], ['depo', 'HURDACI'], ['okul', 'DERSHANE'], ['karakol', 'BELEDİYE']]; let si = 0;
    // ortaya yakın bloklar önce dükkân alsın
    const order = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) order.push([i, j]); order.sort((a, b) => Math.hypot(a[0] - 2, a[1] - 2) - Math.hypot(b[0] - 2, b[1] - 2));
    const keys = Object.keys(FAC);
    for (const [i, j] of order) {
      const cx = (i - 2) * 50, cz = (j - 2) * 50, p = PLAN[i + ',' + j];
      if (Array.isArray(p)) { this.house({ x: cx, z: cz, w: 30, d: 30, n: 1 + (p[0] === 'hastane' ? 3 : p[0] === 'avm' ? 1 : 1), st: p[0] === 'hastane' ? 'mavi' : p[0] === 'okul' ? 'siva' : 'beton', enter: p[0], side: p[1], name: p[2] }); continue; }
      if (p) { this[p](cx, cz); continue; }
      const t = R(); let lots; if (t < .45) lots = [[-8, -8, 14, 14], [8, -8, 14, 14], [-8, 8, 14, 14], [8, 8, 14, 14]]; else if (t < .7) lots = [[0, -8, 30, 14], [0, 8, 30, 14]]; else lots = [[0, -8, 30, 14], [-8, 8, 14, 14], [8, 8, 14, 14]];
      // merkeze bakan yüzlerden iki bina girilebilir olsun
      const ent = lots.map((l, k) => [k, Math.hypot(cx + l[0], cz + l[1])]).sort((a, b) => a[1] - b[1]).slice(0, 2).map(e => e[0]);
      lots.forEach((l, k) => {
        const e = ent.includes(k) && si < SHOPS.length ? SHOPS[si++] : null, wide = l[2] > 20; let s = l[1] > 0 ? 0 : 2; if (!wide && R() < .5) s = l[0] > 0 ? 1 : 3;
        this.house({ x: cx + l[0], z: cz + l[1], w: l[2], d: l[3], n: Math.floor(r(1.2, 6.9)), st: pk(keys), enter: e && e[0], side: s, name: e && e[1] });
      });
    }
    this.streets(r, pk); this.edge(r, pk);

    /* birleştir */
    for (const k in this.fac) scene.add(this.fac[k].q.mesh(this.fac[k].m)); scene.add(this.shut.q.mesh(this.shut.m));
    const st = new T.CanvasTexture(this.signC); st.colorSpace = T.SRGBColorSpace; st.anisotropy = 8; const sm = this.signQ.mesh(new T.MeshStandardMaterial({ map: st, roughness: .6, envMapIntensity: .6 })); sm.castShadow = false; scene.add(sm);
    for (const k in this.B) scene.add(this.B[k].build());
    Col.bake();
    // çevre yansıması
    const es = new T.Scene(), d2 = this.sky(), u = d2.material.uniforms; u.zen.value.copy(SKY.gun.zen); u.hor.value.copy(SKY.gun.hor); u.sc.value.copy(SKY.gun.sun); u.sd.value.set(.6, .6, .5).normalize(); es.add(d2); const gd = new T.Mesh(new T.CircleGeometry(200, 24), new T.MeshBasicMaterial({ color: '#4c463c' })); gd.rotation.x = -H2; gd.position.y = -3; es.add(gd); scene.environment = this.env = Gfx.env(es);
    const S = new Set(); scene.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) S.add(o.material); }); for (const k in MAT) if (MAT[k].isMeshStandardMaterial) S.add(MAT[k]); for (const m of S) { m.e0 = m.envMapIntensity; this.envs.push(m); }
    this.pl = [0, 1, 2].map(() => { const l = new T.PointLight('#ff8a3c', 0, 15, 1.7); scene.add(l); return l; });
  },
  sign(name) { const n = this.signN++, X = (n % 2) * 1024, Y = (n >> 1) * 128, x = this.signC.getContext('2d'), C = [['#a3261d', '#f2ead8'], ['#1f4e6b', '#f2ead8'], ['#e0d6bd', '#9c2118'], ['#2f5a3b', '#f2ead8'], ['#232321', '#e0b13c']][n % 5]; x.save(); x.fillStyle = C[0]; x.fillRect(X, Y, 1024, 128); x.strokeStyle = C[1]; x.lineWidth = 5; x.strokeRect(X + 9, Y + 9, 1006, 110); x.fillStyle = C[1]; x.font = '800 78px "Barlow Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, X + 512, Y + 69, 960); x.globalAlpha = .55; x.globalCompositeOperation = 'multiply'; x.drawImage(NZ, 0, (n * 60) % 380, 512, 64, X, Y, 1024, 128); x.restore(); return [X / 2048, 1 - (Y + 128) / 2048, (X + 1024) / 2048, 1 - Y / 2048]; },

  /* ---------- Bina ---------- */
  house(b) {
    const R = this.R, r = (a, c) => a + R() * (c - a), { x, z, w, d } = b, G0 = 3.75, y1 = G0 + b.n * 3.2, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, bx = this.bx, trim = FAC[b.st].trim;
    b.y1 = y1; this.lots.push(b); const F = this.fac[b.st].q, uf = L => Math.max(1, Math.round(L / 3.5)) / 4;
    F.walls(x0, x1, G0, y1, z0, z1, uf, 0, b.n / 4, Math.floor(R() * 4) / 4); Col.box(x0, x1, G0 - .15, y1, z0, z1);
    // çatı: korkuluk, su deposu, anten, çanak
    const B = this.cb(x, z); bx('#57534d', x0, x1, y1 - .05, y1, z0, z1, 'dirt', false); for (const [a, c, e, f] of [[x0 - .15, x1 + .15, z0 - .15, z0 + .15], [x0 - .15, x1 + .15, z1 - .15, z1 + .15], [x0 - .15, x0 + .15, z0, z1], [x1 - .15, x1 + .15, z0, z1]]) bx(trim, a, c, y1 - .1, y1 + .7, e, f, 'dirt', false);
    for (let i = 0; i < 2; i++) { const a = r(x0 + 2, x1 - 2), c = r(z0 + 2, z1 - 2); B.add(cyl(.7, .7, 1.5, 14), '#9aa3a5', [a, y1 + 1.1, c], [0, 0, 0], 1, 'rust'); B.add(cyl(.03, .03, 2.6, 5), '#333', [a + 1, y1 + 1.3, c], [0, 0, 0], 1, 'rust'); B.add(SPHL, '#b5b5b0', [a - 1, y1 + .8, c + .8], [.6, r(0, 6), 0], [.5, .5, .12], 'dirt'); }
    bx(trim, x0 - .12, x1 + .12, G0 - .08, G0 + .12, z0 - .12, z1 + .12, 'dirt', false);
    // sokağa bakan balkonlar ve klimalar
    const front = (k, off, y, o) => { const s = [[x + off, z1, 0], [x1, z - off, H2], [x - off, z0, Math.PI], [x0, z + off, -H2]][k]; return new T.Matrix4().makeRotationY(s[2]).setPosition(s[0], y, s[1]); }, len = [w, d, w, d];
    for (let k = 0; k < 4; k++) { const nb = Math.round(len[k] / 3.5), bw = len[k] / nb; for (let f = 0; f < b.n; f++) for (let i = 0; i < nb; i++) { const M = front(k, (i + .5) * bw - len[k] / 2, G0 + f * 3.2), q = R(), P = (g, c, p, s, m, rt) => B.addM(g, c, M.clone().multiply(new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...(rt || [0, 0, 0]))), V(...s))), m);
      if (q < .2 && b.st !== 'beton') { P(BOX, '#77726a', [0, .08, .55], [2.5, .16, 1.1], 'dirt'); for (let h = 0; h < 2; h++) P(BOX, '#3d3a36', [0, .55 + h * .45, 1.06], [2.5, .05, .05], 'rust'); for (let h = -5; h <= 5; h++) P(BOX, '#3d3a36', [h * .245, .55, 1.06], [.035, .9, .035], 'rust'); for (const s of [-1, 1]) P(BOX, '#3d3a36', [s * 1.23, .98, .55], [.05, .05, 1.1], 'rust'); if (R() < .4) P(BOX, ['#9b3b2e', '#c9b99a', '#4b6b7c'][Math.floor(R() * 3)], [.3, .62, 1.1], [1, .8, .02], 'dirt'); }
      else if (q < .3) { P(BOX, '#a9a79f', [1.15, .35, .2], [.75, .52, .32], 'dirt'); P(cyl(.18, .18, .02, 12), '#2a2a2a', [1.05, .35, .37], [1, 1, 1], 'rust', [H2, 0, 0]); } } }
    if (b.enter) bx('#57534d', x0 + .02, x1 - .02, 3.62, G0 + .06, z0 + .02, z1 - .02, 'dirt', false);
    if (!b.enter) { this.shut.q.walls(x0, x1, .15, G0 - .1, z0, z1, L => Math.round(L / 3.5) / 4, 0, 1, Math.floor(R() * 4) / 4); Col.box(x0, x1, 0, G0, z0, z1); return; }
    this.inside(b);
  },
  // Girilebilen zemin kat
  inside(b) {
    const R = this.R, r = (a, c) => a + R() * (c - a), pk = a => a[Math.floor(R() * a.length)], s = b.side, odd = s % 2, lw = odd ? b.d : b.w, ld = odd ? b.w : b.d, IB = new Builder(), OB = this.cb(b.x, b.z), Y = .17, TOP = 3.6;
    const W = (lx, lz) => s === 0 ? [b.x + lx, b.z + lz] : s === 1 ? [b.x + lz, b.z - lx] : s === 2 ? [b.x - lx, b.z - lz] : [b.x - lz, b.z + lx], ang = s * H2;
    const box = (B, c, x0, x1, y0, y1, z0, z1, m, col = true) => { const p = W((x0 + x1) / 2, (z0 + z1) / 2), a = (odd ? z1 - z0 : x1 - x0), e = (odd ? x1 - x0 : z1 - z0); B.add(BOX, c, [p[0], (y0 + y1) / 2, p[1]], [0, 0, 0], [a, y1 - y0, e], m); if (col) Col.box(p[0] - a / 2, p[0] + a / 2, y0, y1, p[1] - e / 2, p[1] + e / 2); };
    const geo = (B, g, c, lx, y, lz, sc = [1, 1, 1], m = 'inn', rt = [0, 0, 0]) => { const p = W(lx, lz); B.addM(g, c, new T.Matrix4().makeRotationY(ang).setPosition(p[0], y, p[1]).multiply(new T.Matrix4().compose(V(), new T.Quaternion().setFromEuler(new T.Euler(...rt)), V(...sc))), m); };
    b.W = W; const big = ld > 20, wide = lw > 20, X = lw / 2, Z = ld / 2, wc = pk(['#a9a08a', '#8fa0a0', '#b09a84', '#9aa68c']), ext = new T.Color(FAC[b.st].wall).multiplyScalar(.8);
    // delikli duvar: dış yüz ve iç yüz ayrı renkte
    const wall = (ax, at, a0, a1, holes, out) => {
      const seg = (p, q, y0, y1) => { if (q - p < .01) return; const P = (o0, o1) => ax === 'x' ? [p, q, y0, y1, o0, o1] : [o0, o1, y0, y1, p, q]; if (out) { const k = out > 0; box(OB, ext, ...P(k ? at : at - .17, k ? at + .17 : at), 'dirt', false); box(IB, wc, ...P(k ? at - .13 : at, k ? at : at + .13), 'inn', false); const t = P(at - .15, at + .15), a = W(t[0], t[4]), c = W(t[1], t[5]); Col.box(a[0], c[0], y0, y1, a[1], c[1]); } else box(IB, wc, ...P(at - .1, at + .1), 'inn'); };
      let c = a0; for (const h of holes.sort((p, q) => p.c - q.c)) { const p = h.c - h.w / 2, q = h.c + h.w / 2; seg(c, p, 0, TOP); if (h.y0) seg(p, q, 0, h.y0); seg(p, q, h.y1, TOP); c = q; } seg(c, a1, 0, TOP);
    };
    const dx = wide ? pk([-8, 0, 8]) : 0, door = { c: dx, w: 2.4, y1: 2.6 }, win = c => ({ c, w: 2.4, y0: .95, y1: 2.85 }), fr = [door]; for (let c = -X + 3; c <= X - 3; c += 4) if (Math.abs(c - dx) > 2.6) fr.push(win(c));
    const bd = wide ? -dx || 6 : 3, back = [{ c: bd, w: 2, y1: 2.5 }]; wall('x', Z - .17, -X, X, fr, 1); wall('x', -Z + .17, -X, X, back, -1);
    const sw = () => { const a = []; if (big) for (let c = -Z + 4; c <= Z - 4; c += 5) a.push(win(c)); return a; }; wall('z', X - .17, -Z, Z, sw(), 1); wall('z', -X + .17, -Z, Z, sw(), -1);
    // kırık camlar
    const shard = new T.BufferGeometry(); shard.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, .2, 1, 0], 3)); shard.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); shard.setIndex([0, 1, 2, 0, 2, 1]); for (const h of fr) if (h.y0) { for (let i = 0; i < 4; i++) geo(IB, shard, '#7f979c', h.c - 1.2 + r(0, 1.9), h.y0, Z - .17, [r(.2, .6), r(.2, .9), 1], 'glass'); if (R() < .35) for (let i = 0; i < 2; i++) geo(OB, BOX, pk(['#6e583c', '#7d6748']), h.c, 1.4 + i * .8, Z + .05, [2.9, .26, .05], 'dirt', [0, 0, r(-.2, .2)]); }
    const fc = { market: '#8e8c84', eczane: '#a3aaa8', hastane: '#a3aaa8', okul: '#8b7a5c', ev: '#7b5c3e', lokanta: '#96806a', karakol: '#7c8084', av: '#6f5a40', depo: '#6b6a66', avm: '#9b968c' }[b.enter];
    box(IB, fc, -X, X, .1, Y, -Z, Z, 'inn', false); box(IB, '#8c897f', -X, X, TOP - .05, TOP + .05, -Z, Z, 'inn', false); // zemin ve tavan
    // iç bölmeler
    const P = []; // kapı ağızları: eşya konmaz
    P.push([dx, Z], [bd, -Z]); const gap = (c, w = 2.2) => ({ c, w, y1: 2.5 }); let rooms;
    if (big) { wall('x', 3, -X, X, [gap(-9), gap(0, 3), gap(9)]); wall('x', -3, -X, X, [gap(-9), gap(0, 3), gap(9)]); wall('z', -4, -Z, -3, [gap(-9)]); wall('z', 5, 3, Z, [gap(9)]); P.push([-9, 3], [0, 3], [9, 3], [-9, -3], [0, -3], [9, -3], [-4, -9], [5, 9]); rooms = [[-X, 5, 3, Z], [5, X, 3, Z], [-X, X, -3, 3, 1], [-X, -4, -Z, -3], [-4, X, -Z, -3]]; }
    else if (wide) { const a = -5, c = 5; wall('z', a, -Z, Z, [gap(0)]); wall('z', c, -Z, Z, [gap(-1)]); P.push([a, 0], [c, -1]); rooms = [[-X, a, -Z, Z], [a, c, -Z, Z], [c, X, -Z, Z]]; }
    else { const k = -2.5; wall('x', k, -X, X, [gap(-3)]); P.push([-3, k]); rooms = [[-X, X, k, Z], [-X, X, -Z, k]]; }
    // tavan lambası, sarkan kablo
    for (const q of rooms) { const cx = (q[0] + q[1]) / 2, cz = (q[2] + q[3]) / 2; geo(IB, BOX, '#c9c7bd', cx, TOP - .1, cz, [1.5, .08, .2], 'inn', [0, 0, R() < .4 ? .25 : 0]); }

    const spots = [], used = [], free = (x, z, rad) => P.every(p => Math.hypot(p[0] - x, p[1] - z) > rad + 1.3) && used.every(u => Math.abs(u[0] - x) > u[2] + rad * .8 || Math.abs(u[1] - z) > u[3] + rad * .8);
    // mobilya: f(x, z, dön) yerel; dön=0 iken önü +z'ye bakar
    const fur = (kind, x, z, ry) => {
      const t = Math.round(ry / H2) % 4, o2 = t % 2, c = Math.cos(ry), n = Math.sin(ry), Q = (a, e) => [x + a * c + e * n, z - a * n + e * c];
      const bb = (col, a0, a1, y0, y1, e0, e1, m = 'inn', k = false) => { const p = Q((a0 + a1) / 2, (e0 + e1) / 2), q = o2 ? [e1 - e0, a1 - a0] : [a1 - a0, e1 - e0]; box(IB, col, p[0] - q[0] / 2, p[0] + q[0] / 2, Y + y0, Y + y1, p[1] - q[1] / 2, p[1] + q[1] / 2, m, k); }, gg = (g, col, a, y, e, sc, m, rt) => { const p = Q(a, e); geo(IB, g, col, p[0], Y + y, p[1], sc, m, rt); };
      const solid = (a, e, h) => { const q = o2 ? [e, a] : [a, e], p0 = W(x - q[0], z - q[1]), p1 = W(x + q[0], z + q[1]); Col.box(p0[0], p1[0], 0, Y + h, p0[1], p1[1]); used.push([x, z, q[0], q[1]]); }, spot = (a, y, e) => { const p = Q(a, e), q = W(p[0], p[1]); spots.push([q[0], Y + y, q[1]]); };
      const wd = pk(['#6b4a2c', '#7c5a38', '#59402a']);
      if (kind === 'raf') { for (const a of [-1.05, 1.05]) bb('#55585a', a - .03, a + .03, 0, 1.9, -.25, .25); for (let h = 0; h < 4; h++) { bb('#7b7f80', -1.05, 1.05, .12 + h * .5, .16 + h * .5, -.25, .25, 'innGl'); for (let i = 0; i < 6; i++) if (R() < .5) { const col = pk(['#a33a2c', '#c79a35', '#3d6c86', '#5b7a42', '#b9b2a0', '#7c3c5c']); R() < .5 ? gg(cyl(.06, .06, .17, 10), col, -.85 + i * .34, .25 + h * .5, r(-.1, .12), [1, 1, 1], 'innGl') : bb(col, -.95 + i * .34, -.75 + i * .34, .16 + h * .5, .4 + h * .5, -.08, .14); } } solid(1.1, .28, 1.9); spot(0, .68, .2); }
      else if (kind === 'tezgah') { bb(wd, -1.3, 1.3, 0, .95, -.35, .35); bb('#b6b0a2', -1.36, 1.36, .95, 1.01, -.42, .42, 'innGl'); bb('#2c3033', -.9, -.5, 1.01, 1.28, -.2, .15); solid(1.36, .42, 1); spot(.5, 1.01, 0); }
      else if (kind === 'dolap') { const q = pk(['#6a7a78', '#84867f', '#5d5f63']); bb(q, -.5, .5, 0, 2, -.28, .28, 'innGl'); bb('#1b1c1d', -.005, .005, .1, 1.9, .28, .285); for (const a of [-.08, .06]) bb('#c9c9c0', a, a + .02, .95, 1.1, .28, .31, 'innGl'); gg(BOX, q, .78, 1, .5, [.02, 1.8, .5], 'innGl', [0, .5 + ry, 0]); solid(.52, .3, 2); }
      else if (kind === 'masa') { bb(wd, -.75, .75, .7, .76, -.45, .45); for (const a of [-.68, .68]) for (const e of [-.38, .38]) bb(wd, a - .035, a + .035, 0, .7, e - .035, e + .035); for (const e of [-.75, .75]) { bb('#4b3a28', -.22, .22, .42, .46, e - .2, e + .2); bb('#4b3a28', -.22, .22, .46, .95, e + Math.sign(e) * .18 - .02, e + Math.sign(e) * .18 + .02); for (const a of [-.19, .19]) bb('#3c2e20', a - .02, a + .02, 0, .42, e - .18, e + .18); } solid(.78, .55, .76); spot(.2, .76, 0); }
      else if (kind === 'sira') { bb('#9a7a4c', -.6, .6, .68, .73, -.25, .25); for (const a of [-.55, .55]) bb('#4d5356', a - .02, a + .02, 0, .68, -.22, .22); bb('#9a7a4c', -.55, .55, .4, .44, -.75, -.45); solid(.62, .5, .73); spot(0, .73, 0); }
      else if (kind === 'yatak') { bb('#b9b4a6', -.48, .48, .42, .6, -1, 1); bb('#8a8d8e', -.5, .5, .32, .42, -1.02, 1.02, 'innGl'); bb('#d2cdbf', -.34, .34, .6, .72, -.95, -.6); bb(pk(['#6d7f79', '#84584c', '#4f6178']), -.5, .5, .58, .63, -.3, 1); for (const a of [-.46, .46]) for (const e of [-.95, .95]) bb('#777', a - .025, a + .025, 0, .9 - (e > 0 ? .3 : 0), e - .025, e + .025); solid(.52, 1.04, .65); spot(0, .63, .3); }
      else if (kind === 'koltuk') { const q = pk(['#6b3f38', '#4c5a4b', '#5a5068']); bb(q, -.95, .95, .12, .45, -.4, .42); bb(q, -.95, .95, .45, .9, -.42, -.2); for (const a of [-1, .8]) bb(q, a, a + .2, .12, .62, -.42, .42); solid(1.02, .44, .5); spot(0, .46, .1); }
      else if (kind === 'sandik') { for (const [a, h, e] of [[-.45, 0, 0], [.45, 0, .05], [-.05, .7, 0]]) { bb('#57613f', a - .42, a + .42, h, h + .68, e - .34, e + .34); bb('#3d452c', a - .43, a + .43, h + .5, h + .55, e - .35, e + .35); bb('#c9b56a', a - .12, a + .12, h + .25, h + .36, e + .34, e + .345); } solid(.9, .4, .7); spot(.5, .7, .05); }
      else if (kind === 'varil') { for (const [a, e] of [[-.35, 0], [.35, .1]]) { gg(cyl(.29, .29, .9, 16), pk(['#7c3a26', '#3c5a66', '#6a6a3a']), a, .45, e, [1, 1, 1], 'innGl'); for (const h of [.3, .6]) gg(cyl(.305, .305, .03, 16), '#444', a, h, e, [1, 1, 1], 'innGl'); } solid(.66, .36, .9); spot(.35, .9, .1); }
      else if (kind === 'buzluk') { bb('#aeb3b1', -.55, .55, 0, 2, -.35, .35, 'innGl'); bb('#10181b', -.45, .45, .25, 1.85, .35, .36, 'innGl'); for (let h = 0; h < 4; h++) bb('#767a7a', -.45, .45, .5 + h * .35, .52 + h * .35, .36, .39); solid(.56, .38, 2); }
      else if (kind === 'tahta') { bb('#1f3a2e', -1.5, 1.5, 1, 2.2, -.05, .02, 'innGl'); bb('#8a6a42', -1.55, 1.55, .95, 1, -.06, .08); solid(1.5, .1, .4); }
    };
    const SET = { market: [['raf', 'raf', 'buzluk'], ['raf']], eczane: [['dolap', 'raf', 'yatak'], ['tezgah']], hastane: [['yatak', 'dolap', 'yatak', 'raf'], ['yatak']], okul: [['dolap', 'raf', 'tahta'], ['sira']], ev: [['koltuk', 'dolap', 'yatak', 'raf'], ['masa']], lokanta: [['tezgah', 'buzluk', 'dolap'], ['masa']], karakol: [['dolap', 'dolap', 'sandik'], ['masa']], av: [['raf', 'sandik', 'tezgah'], ['tezgah']], depo: [['sandik', 'varil', 'raf', 'dolap'], ['sandik']], avm: [['raf', 'buzluk', 'koltuk', 'tezgah'], ['raf']] }[b.enter];
    for (const q of rooms) {
      const [x0, x1, z0, z1, hall] = q; if (hall) { for (const x of [x0 + 2.2, x1 - 2.2]) fur(pk(['sandik', 'varil']), x, 0, 0); continue; }
      for (let x = x0 + 1.9; x <= x1 - 1.5; x += 2.9) { if (free(x, z0 + .75, 1)) fur(pk(SET[0]), x, z0 + .75 + .0, 0); if (Math.abs(z1 - Z) > .1 && free(x, z1 - .75, 1)) fur(pk(SET[0]), x, z1 - .75, Math.PI); }
      for (let z = z0 + 3.6; z <= z1 - 2.5; z += 2.9) { if (free(x0 + .75, z, 1)) fur(pk(SET[0]), x0 + .75, z, H2); if (free(x1 - .75, z, 1)) fur(pk(SET[0]), x1 - .75, z, 3 * H2); }
      const n = Math.floor((x1 - x0 - 5.6) / 3.6) + 1, m = Math.floor((z1 - z0 - 5.6) / 3.2) + 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = (x0 + x1) / 2 + (i - (n - 1) / 2) * 3.6, z = (z0 + z1) / 2 + (j - (m - 1) / 2) * 3.2; if (R() < .85 && free(x, z, .9)) fur(pk(SET[1]), x, z, 0); }
      for (let i = 0; i < 9; i++) geo(IB, BOX, pk(['#b8b2a0', '#6e675a', '#4c463c', '#9a6b4a']), r(x0 + .6, x1 - .6), Y + .015, r(z0 + .6, z1 - .6), [r(.1, .4), .02, r(.1, .35)], 'inn', [0, r(0, 3), 0]);
    }
    // tabela ve tente
    const uv = this.sign(b.name), sw2 = Math.min(lw - 2, 9), a = W(dx - (wide ? sw2 / 2 : sw2 / 2), Z + .22), e = W(dx + sw2 / 2, Z + .22); box(OB, '#2a2826', dx - sw2 / 2 - .08, dx + sw2 / 2 + .08, 2.92, 3.72, Z, Z + .2, 'rust', false); this.signQ.add([a[0], 3, a[1]], [e[0] - a[0], 0, e[1] - a[1]], [0, .65, 0], ...uv);
    for (const k of [-1, 1]) box(OB, '#4a3a2a', dx + k * 1.2 - .07, dx + k * 1.2 + .07, 0, 2.66, Z - .06, Z + .12, 'dirt', false); geo(OB, BOX, '#5d4630', dx + 1.55, 1.25, Z + .5, [.07, 2.3, 1], 'dirt', [0, .5, 0]);
    const g = IB.build(); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); // tavan zaten gölge yapar
    b.group = g; this.scene.add(g); b.spots = spots; b.P = P.map(p => W(...p)); b.rooms = rooms.map(q => { const c = W((q[0] + q[1]) / 2, (q[2] + q[3]) / 2); return c; }); const dw = W(dx, Z + 1); b.door = dw; this.doors.push(b);
  },

  /* ---------- Özel bloklar ---------- */
  tree(x, z, h = 5) { const R = this.R, B = this.cb(x, z), br = (a, d, l, w, n) => { const e = a.clone().addScaledVector(d, l); B.limb(a.toArray(), e.toArray(), w, w * .62, '#4a3c30', 'dirt', false); if (n > 0) for (let i = 0; i < 3; i++) br(e, d.clone().add(V(R() - .5, R() * .5, R() - .5).multiplyScalar(1.5)).normalize(), l * .68, w * .58, n - 1); }; br(V(x, .1, z), V(R() * .1, 1, R() * .1).normalize(), h * .4, .17, 3); Col.box(x - .2, x + .2, 0, 3, z - .2, z + .2); },
  bench(x, z, ry) { const B = this.cb(x, z), M = new T.Matrix4().makeRotationY(ry).setPosition(x, .15, z), P = (c, p, s, m = 'dirt') => B.addM(BOX, c, M.clone().multiply(new T.Matrix4().compose(V(...p), new T.Quaternion(), V(...s))), m); for (let i = 0; i < 3; i++) P('#6d5233', [0, .45, -.16 + i * .16], [1.8, .05, .13]); for (let i = 0; i < 2; i++) P('#6d5233', [0, .7 + i * .18, -.27], [1.8, .13, .05]); for (const s of [-.75, .75]) { P('#2c2c2c', [s, .22, 0], [.06, .45, .45], 'rust'); P('#2c2c2c', [s, .65, -.3], [.06, .5, .06], 'rust'); } const c = Math.abs(Math.cos(ry)) > .5; Col.box(x - (c ? .9 : .3), x + (c ? .9 : .3), 0, .6, z - (c ? .3 : .9), z + (c ? .3 : .9)); },
  barrel(x, z, fire) { const B = this.cb(x, z); B.add(cyl(.3, .3, .9, 16), fire ? '#5a3324' : '#47606a', [x, .45 + Col.slab(x, z), z], [0, 0, 0], 1, 'rust'); Col.box(x - .3, x + .3, 0, 1, z - .3, z + .3); if (fire) this.fires.push(V(x, 1 + Col.slab(x, z), z)); },
  // kum torbası siperi
  sandbag(x, z, L, alongX) { const B = this.cb(x, z), R = this.R; for (let h = 0; h < 3; h++) for (let i = 0; i < L / .6; i++) { const o = (i + .5 + (h % 2) * .5) * .6 - L / 2; if (o > L / 2) continue; B.add(SPHL, R() < .5 ? '#8a7a58' : '#786a4c', [x + (alongX ? o : 0), .14 + h * .24, z + (alongX ? 0 : o)], [0, alongX ? 0 : H2, 0], [.36, .15, .22], 'dirt'); } Col.box(x - (alongX ? L / 2 : .25), x + (alongX ? L / 2 : .25), 0, .78, z - (alongX ? .25 : L / 2), z + (alongX ? .25 : L / 2)); },
  meydan(cx, cz) { // saat kulesi
    const B = this.cb(cx, cz), bx = this.bx; bx('#8f8571', cx - 3, cx + 3, 0, .5, cz - 3, cz + 3); bx('#9a8d74', cx - 2, cx + 2, .5, 4, cz - 2, cz + 2); bx('#a3967c', cx - 1.5, cx + 1.5, 4, 11, cz - 1.5, cz + 1.5); bx('#877a62', cx - 1.8, cx + 1.8, 11, 11.4, cz - 1.8, cz + 1.8); bx('#a3967c', cx - 1.3, cx + 1.3, 11.4, 14, cz - 1.3, cz + 1.3); B.add(new T.ConeGeometry(2.3, 2.6, 4), '#5b3a2c', [cx, 15.3, cz], [0, Math.PI / 4, 0], 1, 'dirt');
    for (let k = 0; k < 4; k++) { const M = new T.Matrix4().makeRotationY(k * H2), P = (g, c, p, rt, s, m) => { const q = new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...rt)), V(...s)); B.addM(g, c, new T.Matrix4().makeTranslation(cx, 0, cz).multiply(M).multiply(q), m); }; P(cyl(.95, .95, .08, 28), '#d8d0b8', [0, 12.7, 1.32], [H2, 0, 0], [1, 1, 1], 'dirt'); P(BOX, '#1c1a18', [.14, 12.95, 1.39], [0, 0, -.5], [.07, .6, .03], 'dirt'); P(BOX, '#1c1a18', [-.3, 12.75, 1.39], [0, 0, 1.45], [.05, .75, .03], 'dirt'); P(BOX, '#2c2620', [0, 7.4, 1.5], [0, 0, 0], [.6, 1.7, .06], 'dirt'); P(BOX, '#2c2620', [0, 1.9, 2.01], [0, 0, 0], [1.2, 2.4, .06], 'dirt'); }
    for (const [a, c] of [[-13, -13], [13, -13], [-13, 13], [13, 13], [-13, 0], [13, 0]]) { bx('#77736a', cx + a - 1.2, cx + a + 1.2, 0, .6, cz + c - 1.2, cz + c + 1.2); this.tree(cx + a, cz + c, 6); } for (const a of [-6, 6]) { this.bench(cx + a, cz - 10, 0); this.bench(cx + a, cz + 10, Math.PI); } this.barrel(cx - 7, cz + 5, true); this.barrel(cx + 8, cz - 6, true); this.sandbag(cx, cz + 13.5, 6, true); this.sandbag(cx, cz - 13.5, 6, true);
  },
  park(cx, cz) { const R = this.R; for (let i = 0; i < 13; i++) { const a = -14 + R() * 28, c = -14 + R() * 28; if (Math.abs(a) < 2 || Math.abs(c) < 2) continue; this.tree(cx + a, cz + c, 4.5 + R() * 3); } for (const s of [-1, 1]) { this.bench(cx + s * 5, cz + 2.4, Math.PI); this.bench(cx + 2.4, cz + s * 5, -H2); }
    const B = this.cb(cx, cz); this.bx('#5f5c45', cx - 15, cx + 15, .15, .165, cz - 15, cz + 15, 'dirt', false); this.bx('#9a8f78', cx - 15, cx + 15, .165, .18, cz - 1.3, cz + 1.3, 'dirt', false); this.bx('#9a8f78', cx - 1.3, cx + 1.3, .165, .18, cz - 15, cz + 15, 'dirt', false);
    // salıncak ve kaydırak
    for (const s of [-1.6, 1.6]) { B.limb([cx + 8 + s, .1, cz + 7], [cx + 8 + s, 2.4, cz + 8], .05, .05, '#a33a2c', 'rust'); B.limb([cx + 8 + s, .1, cz + 9], [cx + 8 + s, 2.4, cz + 8], .05, .05, '#a33a2c', 'rust'); } B.limb([cx + 6.4, 2.4, cz + 8], [cx + 9.6, 2.4, cz + 8], .05, .05, '#a33a2c', 'rust'); for (const s of [-.7, .7]) { B.add(BOX, '#333', [cx + 8 + s, .6, cz + 8], [0, 0, s * .1], [.45, .04, .2], 'dirt'); for (const e of [-.2, .2]) B.limb([cx + 8 + s + e, .6, cz + 8], [cx + 8 + s + e, 2.4, cz + 8], .012, .012, '#777', 'rust'); } Col.box(cx + 6.2, cx + 9.8, 0, 2.4, cz + 7.6, cz + 8.4); this.barrel(cx - 4, cz - 4, true); },
  benzin(cx, cz) { const bx = this.bx, B = this.cb(cx, cz); bx('#c9c3b4', cx - 9, cx + 9, 4.6, 5.4, cz - 3, cz + 9, 'dirt'); bx('#a3261d', cx - 9.05, cx + 9.05, 4.8, 5.15, cz - 3.05, cz + 9.05, 'dirt', false); for (const a of [-6, 6]) { bx('#8e8a80', cx + a - .25, cx + a + .25, 0, 4.6, cz + 2.75, cz + 3.25); for (const s of [-1.3, 1.3]) { bx('#b33a2a', cx + a - .45, cx + a + .45, 0, 1.7, cz + 3 + s - .3, cz + 3 + s + .3, 'paint'); bx('#1c2225', cx + a - .3, cx + a + .3, 1.1, 1.5, cz + 3 + s - .31, cz + 3 + s + .31, 'dirt', false); } }
    this.house({ x: cx, z: cz - 11, w: 30, d: 8, n: 1, st: 'beton', enter: null, side: 0 }); for (let i = 0; i < 4; i++) this.barrel(cx + 11 + (i % 2), cz + 8 + i * .8, i === 2); const uv = this.sign('PETROL'); for (const s of [1, -1]) this.signQ.add([cx - 4 * s, 4.75, cz + 3 + s * 6.1], [8 * s, 0, 0], [0, .5, 0], ...uv); },
  otopark(cx, cz) { for (let i = 0; i < 6; i++) { const x = cx - 12.5 + i * 5; this.bx('#b9b4a4', x - .05, x + .05, .15, .17, cz - 14, cz - 8, 'dirt', false); this.bx('#b9b4a4', x - .05, x + .05, .15, .17, cz + 8, cz + 14, 'dirt', false); } this.parked = [[cx - 10, cz - 11], [cx, cz - 11], [cx + 5, cz + 11], [cx - 5, cz + 11], [cx + 10, cz - 11]]; this.barrel(cx, cz, true); },

  /* ---------- Sokaklar: arabalar, lambalar, çöpler ---------- */
  streets(r, pk) {
    const R = this.R, cars = { sedan: [], taksi: [], minibus: [], otobus: [] }, size = { sedan: [.95, 2.25], taksi: [.95, 2.25], minibus: [1.05, 2.7], otobus: [1.3, 5.4] };
    const put = (k, x, z, a, roll = 0) => { cars[k].push({ M: new T.Matrix4().compose(V(x, Col.slab(x, z) + (roll ? .95 : 0), z), new T.Quaternion().setFromEuler(new T.Euler(0, a, roll, 'YXZ')), V(1, 1, 1)), c: pk(['#8d2f26', '#3f5d70', '#a8a294', '#3b3d3f', '#6d7a5a', '#8a6b3a', '#c5bfae']) }); const [hw, hl] = size[k], n = Math.ceil(hl / hw); // döndürülmüş gövde küçük kutularla kaplanır
      const s = Math.sin(a), c = Math.cos(a), q = Math.abs(s) > .97 || Math.abs(c) > .97; if (q) { const A = Math.abs(s) > .7; Col.box(x - (A ? hl : hw), x + (A ? hl : hw), 0, k === 'otobus' ? 3 : k === 'minibus' ? 2.1 : 1.0, z - (A ? hw : hl), z + (A ? hw : hl)); if (k === 'sedan' || k === 'taksi') Col.box(x - (A ? 1.1 : .75), x + (A ? 1.1 : .75), 1, 1.48, z - (A ? .75 : 1.1), z + (A ? .75 : 1.1)); } else for (let i = 0; i < n * 2; i++) { const t = (i + .5) / (n * 2) * 2 - 1, L = t * (hl - .5); Col.box(x + s * L - hw * .78, x + s * L + hw * .78, 0, k === 'otobus' ? 3 : k === 'minibus' ? 2.1 : 1.25, z + c * L - hw * .78, z + c * L + hw * .78); } };
    for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) for (const v of [0, 1]) { const c = -125 + a * 50, m = -100 + b * 50; for (let t = -13; t <= 13; t += 8.6) { if (R() > .42) continue; const off = pk([-3.6, 3.6, 5.3, -5.3]) + r(-.4, .4), x = v ? m + t : c + off, z = v ? c + off : m + t; if (Math.hypot(x, z - 24) < 9) continue; const an = (v ? H2 : 0) + (R() < .5 ? Math.PI : 0) + (R() < .45 ? r(-.7, .7) : 0); put(pk(['sedan', 'sedan', 'sedan', 'taksi', 'minibus']), x, z, an); } }
    for (const [x, z] of this.parked || []) put('sedan', x, z, 0); put('otobus', -25, 30, .9); put('otobus', 75, -28, -.6); put('otobus', 27, -72, 1.9); put('minibus', 20, 27.5, .5);
    const mk = { sedan: this.car(0), taksi: this.car(1), minibus: this.van(), otobus: this.bus() };
    for (const k in cars) { const g = mk[k].instances(cars[k].map(c => c.M)); g.children.forEach(m => { m.castShadow = true; m.frustumCulled = false; if (m.material === MAT.paint && k !== 'taksi') cars[k].forEach((c, i) => m.setColorAt(i, col(c.c))); }); this.scene.add(g); }
    // sokak lambaları
    const L = new Builder(); L.add(cyl(.07, .1, 6, 8), '#4a4f50', [0, 3, 0], [0, 0, 0], 1, 'rust'); L.add(BOX, '#4a4f50', [0, 6, .7], [-.12, 0, 0], [.07, .07, 1.6], 'rust'); L.add(BOX, '#2d3132', [0, 6.08, 1.5], [-.12, 0, 0], [.22, .1, .55], 'rust'); L.add(cyl(.2, .2, .2, 8), '#3a3f40', [0, .1, 0], [0, 0, 0], 1, 'rust'); const lm = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = (i - 2) * 50, z = (j - 2) * 50; for (const [a, b, ry] of [[-8, 17.3, 0], [17.3, 8, H2], [8, -17.3, Math.PI], [-17.3, -8, -H2]]) { lm.push(new T.Matrix4().compose(V(x + a, .15, z + b), new T.Quaternion().setFromEuler(new T.Euler(R() < .15 ? .25 : 0, ry, 0, 'YXZ')), V(1, 1, 1))); Col.box(x + a - .1, x + a + .1, 0, 6, z + b - .1, z + b + .1); } } this.scene.add(L.instances(lm));
    // çöp konteyneri, çöp torbası, moloz, varil
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = (i - 2) * 50, z = (j - 2) * 50; if (i === 2 && j === 2) continue; const e = pk([-1, 1]), a = x + r(-4, 4); this.bx('#3e5a44', a - .8, a + .8, .25, 1.25, z + e * 16.9 - .45, z + e * 16.9 + .45, 'rust'); this.bx('#2f4534', a - .84, a + .84, 1.25, 1.33, z + e * 16.9 - .49, z + e * 16.9 + .49, 'rust', false); const B = this.cb(a, z); for (let k = 0; k < 4; k++) B.add(SPHL, pk(['#1d1e1f', '#2a2c2b', '#3a3a30']), [a + 1.3 + r(0, 1), .35, z + e * (16.6 + r(0, .7))], [0, r(0, 3), 0], [r(.25, .42), r(.2, .32), r(.25, .4)], 'dirt'); if (R() < .5) this.barrel(x + e * 21, z + r(-12, 12), true); for (let k = 0; k < 10; k++) { const p = x + r(-24, 24), q = z + pk([-1, 1]) * r(18.5, 24), s = r(.08, .32); this.cb(p, q).add(BOX, pk(['#77736a', '#8a5140', '#5d5a54']), [p, s * .3, q], [r(0, 3), r(0, 3), r(0, 3)], [s, s * .7, s * 1.2], 'dirt'); } }
    // yerdeki kâğıt, çatlak ve leke
    const t = canvasTex(1024, 256, x => { const q = seeded(3); x.fillStyle = 'rgba(200,192,170,.92)'; x.save(); x.translate(128, 128); x.rotate(.3); x.fillRect(-60, -80, 120, 160); x.fillStyle = 'rgba(50,48,44,.8)'; x.fillRect(-50, -70, 100, 16); for (let i = 0; i < 12; i++) x.fillRect(-50, -44 + i * 10, 46 + q() * 50, 4); x.restore(); for (let k = 1; k < 3; k++) for (let i = 0; i < 46; i++) { const a = q() * 6.28, d = q() * q() * 90; x.fillStyle = k === 1 ? 'rgba(38,14,10,.34)' : 'rgba(12,12,12,.3)'; x.beginPath(); x.arc(k * 256 + 128 + Math.cos(a) * d, 128 + Math.sin(a) * d * .8, 6 + q() * 26, 0, 7); x.fill(); } for (let i = 0; i < 90; i++) { x.fillStyle = ['#6b4a24', '#8a6a30', '#5a3a1e'][i % 3]; x.beginPath(); x.ellipse(768 + 20 + q() * 216, 20 + q() * 216, 9, 4, q() * 3, 0, 7); x.fill(); } });
    const D = new Quads(); for (let i = 0; i < 420; i++) { const x = r(-120, 120), z = r(-120, 120), y = Col.slab(x, z); if (y && Math.max(Math.abs(((x + 125) % 50) - 25), Math.abs(((z + 125) % 50) - 25)) < 15.5) continue; const k = Math.floor(R() * 4), s = k ? r(1.2, 3.6) : .6, a = r(0, 6.28), c = Math.cos(a) * s, n = Math.sin(a) * s; D.add([x - c / 2 - n / 2, y + .025, z + n / 2 - c / 2 + 0], [n, 0, c], [c, 0, -n], k / 4 + .004, .02, k / 4 + .246, .98); } const dm = D.mesh(new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide })); dm.castShadow = false; this.scene.add(dm);
  },
  car(taxi) { const B = new Builder(), W = '#ffffff', c = taxi ? '#c9962a' : W, ex = (pts, w, b) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); const g = new T.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b * .7, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(H2); return g; };
    B.add(ex([[-2.15, .35], [-2.2, .72], [-1.95, .88], [-1.1, .95], [1.25, .95], [2.05, .84], [2.18, .6], [2.15, .35]], 1.8, .1), c, [0, 0, 0], [0, 0, 0], 1, 'paint'); B.add(ex([[-1.45, .9], [-.85, 1.4], [.55, 1.4], [1.15, .9]], 1.56, .1), '#11181b', [0, 0, 0], [0, 0, 0], 1, 'innGl'); B.add(ex([[-.85, 1.38], [-.8, 1.44], [.5, 1.44], [.55, 1.38]], 1.5, .1), c, [0, 0, 0], [0, 0, 0], 1, 'paint'); for (const z of [-.15, .15]) for (const s of [-1, 1]) B.limb([s * .8, .93, z * 7.3], [s * .74, 1.42, z * (z > 0 ? 5 : 3.2)], .035, .035, c, 'paint', false); for (const s of [-1, 1]) B.add(BOX, c, [s * .79, 1.17, -.1], [0, 0, s * .12], [.04, .5, .07], 'paint');
    for (const z of [-1.35, 1.35]) for (const s of [-1, 1]) { const flat = z > 0 && s > 0; B.add(cyl(.33, .33, .22, 18), '#141414', [s * .8, flat ? .26 : .33, z], [0, 0, H2], [flat ? .78 : 1, 1, 1], 'dirt'); B.add(cyl(.19, .19, .24, 12), '#7b7d7d', [s * .8, .33, z], [0, 0, H2], 1, 'rust'); } for (const z of [-2.24, 2.22]) { B.add(BOX, '#2b2d2e', [0, .45, z], [0, 0, 0], [1.72, .2, .1], 'rust'); for (const s of [-.62, .62]) B.add(BOX, z < 0 ? '#c9c4ac' : '#6a1712', [s, .7, z * .985], [0, 0, 0], [.36, .15, .06], 'innGl'); } B.add(BOX, '#1b1b1b', [0, .36, 0], [0, 0, 0], [1.5, .2, 3.9], 'dirt'); if (taxi) { B.add(BOX, '#e5d9b0', [0, 1.55, -.1], [0, 0, 0], [.5, .16, .2], 'dirt'); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) B.add(BOX, i % 2 ? '#1a1a1a' : '#e8e2d0', [s * .905, .74, -1.1 + i * .2], [0, 0, 0], [.01, .1, .2], 'dirt'); } return B; },
  van() { const B = new Builder(); B.add(rbox(1.95, 1.25, 5.2, .2), '#ffffff', [0, .98, 0], [0, 0, 0], 1, 'paint'); B.add(rbox(1.8, .75, 4.7, .2), '#ffffff', [0, 1.78, .15], [0, 0, 0], 1, 'paint'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.add(BOX, '#10171a', [s * .895, 1.72, -1.45 + i * 1.02], [0, 0, s * .05], [.04, .5, .86], 'innGl'); B.add(BOX, '#10171a', [0, 1.72, -2.2], [.25, 0, 0], [1.55, .55, .05], 'innGl'); for (const z of [-1.7, 1.7]) for (const s of [-1, 1]) { B.add(cyl(.36, .36, .24, 18), '#141414', [s * .86, .36, z], [0, 0, H2], 1, 'dirt'); B.add(cyl(.2, .2, .26, 12), '#7b7d7d', [s * .86, .36, z], [0, 0, H2], 1, 'rust'); } for (const s of [-.7, .7]) { B.add(BOX, '#c9c4ac', [s, .95, -2.6], [0, 0, 0], [.35, .2, .05], 'innGl'); B.add(BOX, '#6a1712', [s, 1, 2.6], [0, 0, 0], [.2, .4, .05], 'innGl'); } B.add(BOX, '#2b2d2e', [0, .5, -2.62], [0, 0, 0], [1.8, .22, .1], 'rust'); return B; },
  bus() { const B = new Builder(); B.add(rbox(2.5, 2.6, 10.6, .22), '#ffffff', [0, 1.75, 0], [0, 0, 0], 1, 'paint'); for (const s of [-1, 1]) { B.add(BOX, '#7b2a22', [s * 1.255, 1.1, 0], [0, 0, 0], [.02, .3, 10.2], 'dirt'); for (let i = 0; i < 7; i++) B.add(BOX, '#0f1619', [s * 1.25, 2.15, -4.3 + i * 1.43], [0, 0, 0], [.04, .95, 1.25], 'innGl'); } B.add(BOX, '#0f1619', [0, 2.05, -5.3], [0, 0, 0], [2.1, 1.2, .05], 'innGl'); B.add(BOX, '#0f1619', [0, 2.3, 5.3], [0, 0, 0], [1.9, .8, .05], 'innGl'); B.add(BOX, '#d8a92c', [0, 2.84, -5.31], [0, 0, 0], [1.5, .22, .05], 'dirt'); for (const z of [-3.3, 3.1]) for (const s of [-1, 1]) { B.add(cyl(.5, .5, .3, 20), '#141414', [s * 1.12, .5, z], [0, 0, H2], 1, 'dirt'); B.add(cyl(.28, .28, .32, 12), '#7b7d7d', [s * 1.12, .5, z], [0, 0, H2], 1, 'rust'); } return B; },
  /* ---------- Şehrin sınırı: beton duvar ve arkadaki silüet ---------- */
  edge(r, pk) {
    const R = this.R; for (let t = -132; t < 132; t += 4) for (const [x, z, v] of [[t + 2, -133, 0], [t + 2, 133, 0], [-133, t + 2, 1], [133, t + 2, 1]]) { const h = 4 + r(-.15, .15), B = this.cb(x * .98, z * .98), q = v ? [.5, h, 3.92] : [3.92, h, .5], e = v ? [1.3, .5, 3.9] : [3.9, .5, 1.3]; B.add(BOX, pk(['#8b8880', '#7d7a73', '#949188']), [x, h / 2, z], [v ? 0 : r(-.02, .02), 0, v ? r(-.02, .02) : 0], q, 'dirt'); B.add(BOX, '#77746d', [x, .25, z], [0, 0, 0], e, 'dirt'); if (R() < .08) B.add(BOX, '#a3261d', [x - (v ? Math.sign(x) * .26 : 0), 2.4, z - (v ? 0 : Math.sign(z) * .26)], [0, 0, .7], v ? [.01, .2, 1.6] : [1.6, .2, .01], 'dirt'); }
    for (const s of [-1, 1]) { Col.box(s * 132.3, s * 134, 0, 30, -135, 135); Col.box(-135, 135, 0, 30, s * 132.3, s * 134); }
    const K = Object.keys(FAC); for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 + r(-.03, .03), sq = Math.min(1 / Math.abs(Math.cos(a)), 1 / Math.abs(Math.sin(a))), d = sq * (150 + r(0, 75)), w = Math.round(r(3, 6)) * 3.5, h = Math.round(r(4, 15)) * 3.2, x = Math.cos(a) * d, z = Math.sin(a) * d; this.fac[pk(K)].q.walls(x - w / 2, x + w / 2, 0, h, z - w / 2, z + w / 2, L => L / 14, 0, h / 12.8); this.cb(clamp(x, -149, 149), clamp(z, -149, 149)).add(BOX, '#55524c', [x, h, z], [0, 0, 0], [w, .5, w], 'dirt'); }
    // uzakta yükselen dumanlar
    this.smoke = []; const sm = new T.SpriteMaterial({ map: PUFF, color: '#1c1a1a', transparent: true, opacity: .5, depthWrite: false, fog: false }); for (const [x, z] of [[-190, -120], [150, -210], [60, 215], [-210, 110]]) for (let i = 0; i < 8; i++) { const s = new T.Sprite(sm); s.userData = { x, z, i, k: r(.8, 1.2) }; this.smoke.push(s); this.scene.add(s); }
  },
  update(dt, t, p) {
    this.dome.material.uniforms.t.value = t; for (const s of this.smoke) { const u = s.userData, f = ((u.i + t * .07) % 8) / 8; s.position.set(u.x + f * f * 45, 12 + f * 110, u.z + f * 14); s.scale.setScalar((18 + f * 62) * u.k); s.material.opacity = .42; }
    for (const b of this.doors) b.group.visible = Math.max(Math.abs(b.x - p.x), Math.abs(b.z - p.z)) < 62;
    const near = this.fires.map(f => [f, f.distanceToSquared(p)]).sort((a, b) => a[1] - b[1]); this.pl.forEach((l, i) => { const f = near[i]; if (f && f[1] < 2500) { l.position.copy(f[0]); l.position.y += .5; l.intensity = (16 + 5 * Math.sin(t * 13 + i * 2) + 4 * Math.sin(t * 23.7 + i)) * (.5 + this.nt * .6) * smooth(2500, 1200, f[1]); } else l.intensity = 0; });
    this.ft = (this.ft || 0) - dt; if (this.ft < 0) { this.ft = .055; for (const [f, d] of near) { if (d > 2200) break; FX.add(V(f.x + rnd(-.12, .12), f.y - .1, f.z + rnd(-.12, .12)), V(rnd(-.1, .1), rnd(1, 2), rnd(-.1, .1)), { life: rnd(.35, .7), s0: .55, s1: .1, c: pick(['#ff7a22', '#ff9a30', '#ff5514']), k: 4, add: 1 }); if (Math.random() < .25) FX.add(V(f.x, f.y + .6, f.z), V(.2, 1.3, .1), { life: 2, s0: .5, s1: 1.9, c: '#1c1b1b', a: .35 }); } }
  }
};
