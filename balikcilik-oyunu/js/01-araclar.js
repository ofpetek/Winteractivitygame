// Ortak araçlar: matematik, gürültü, doku üretimi, malzemeler, model kurucu
'use strict';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function makeRng(s) {
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

// --- Periyodik gradyan gürültüsü
const PERM = new Uint8Array(512);
{ const r = makeRng(4711), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const GX = [1, -1, 0, 0, .7071, -.7071, .7071, -.7071], GY = [0, 0, 1, -1, .7071, .7071, -.7071, -.7071];
function noise(x, y, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const m = v => ((v % per) + per) % per & 255;
  const x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1);
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const g = (a, b, dx, dy) => { const h = PERM[PERM[a] + b] & 7; return GX[h] * dx + GY[h] * dy; };
  const a = g(x0, y0, xf, yf), b = g(x1, y0, xf - 1, yf), c = g(x0, y1, xf, yf - 1), d = g(x1, y1, xf - 1, yf - 1);
  return (a + u * (b - a) + v * (c - a + u * (a - b - c + d))) * 1.5;
}
function fbm(x, y, oct = 4, per = 256) {
  let s = 0, a = .5;
  for (let i = 0; i < oct; i++) { s += a * noise(x + i * 17, y + i * 31, per); x *= 2; y *= 2; per *= 2; a *= .5; }
  return s;
}

// --- Dokular
const TEX = {};
const nextFrame = () => new Promise(r => setTimeout(r, 0));
function dataTex(data, w, h, srgb) {
  const t = new THREE.DataTexture(data, w, h);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// fn(u,v) -> [r,g,b,yükseklik]; renk ve kabartma dokusu üretir
function surface(size, strength, fn) {
  const col = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4), H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const c = fn(x / size, y / size), i = y * size + x; H[i] = c[3];
    col[i * 4] = clamp(c[0]) * 255; col[i * 4 + 1] = clamp(c[1]) * 255; col[i * 4 + 2] = clamp(c[2]) * 255; col[i * 4 + 3] = clamp(c[3]) * 255;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, xp = y * size + (x + 1) % size, xm = y * size + (x + size - 1) % size, yp = (y + 1) % size * size + x, ym = (y + size - 1) % size * size + x;
    const dx = (H[xm] - H[xp]) * strength, dy = (H[ym] - H[yp]) * strength, l = 1 / Math.hypot(dx, dy, 1);
    nor[i * 4] = (dx * l * .5 + .5) * 255; nor[i * 4 + 1] = (dy * l * .5 + .5) * 255; nor[i * 4 + 2] = (l * .5 + .5) * 255; nor[i * 4 + 3] = 255;
  }
  return { map: dataTex(col, size, size, true), nor: dataTex(nor, size, size) };
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
async function makeTextures(step) {
  const big = IS_TOUCH ? 512 : 1024, R = makeRng(9);
  step('Kum taneleri seriliyor');
  await nextFrame();
  TEX.sand = surface(big, 5, (u, v) => {
    const w = fbm(u * 4, v * 4, 3, 4), rip = Math.sin((v * 22 + w * 2.2) * Math.PI * 2) * .5 + .5, g = R(), n = noise(u * 40, v * 40, 40);
    const k = .9 + w * .18 + (g - .5) * .11 + rip * .035 + (g > .992 ? -.28 : 0);
    return [.86 * k, .755 * k, .56 * k, .35 + rip * .2 + g * .1 + n * .12];
  });
  await nextFrame();
  TEX.grass = surface(big, 5, (u, v) => {
    const a = fbm(u * 6, v * 6, 4, 6), b = noise(u * 64, v * 64, 64), c = noise(u * 150, v * 50, 50), g = R();
    const k = .72 + a * .5 + b * .18 + c * .16 + (g - .5) * .2, dry = smooth(.05, .4, fbm(u * 5 + 9, v * 5, 3, 5));
    return [lerp(.27, .47, dry) * k, lerp(.37, .4, dry) * k, lerp(.13, .2, dry) * k, .5 + a * .3 + b * .2 + g * .1];
  });
  await nextFrame();
  TEX.fur = surface(512, 5, (u, v) => { const a = noise(u * 90 + noise(u * 9, v * 9, 9) * 2, v * 9, 90), b = noise(u * 180, v * 18, 180), c = fbm(u * 6, v * 6, 3, 6), k = .84 + a * .34 + b * .2 + c * .24; return [k, k * .985, k * .96, .5 + a * .35 + b * .2]; });
  step('Kayalar yontuluyor');
  await nextFrame();
  TEX.rock = surface(big, 9, (u, v) => {
    const a = fbm(u * 5, v * 5, 5, 5), r = 1 - Math.abs(fbm(u * 4 + 3, v * 7, 4, 28)) * 3.4, c = smooth(.9, 1, r), g = R(), l = noise(u * 9, v * 9, 9);
    const k = .56 + a * .42 - c * .2 + (g - .5) * .07, m = smooth(.15, .6, l);
    return [k * lerp(1, .9, m), k * lerp(.96, .96, m), k * lerp(.88, .72, m), .5 + a * .7 - c * .25 + g * .03];
  });
  await nextFrame();
  const woodFn = (plank, seams) => (u, v) => {
    const p = Math.floor(u * plank), s = Math.abs(u * plank - p - .5) * 2, off = PERM[p + 3] / 9;
    const gr = noise(u * 48, v * 3 + off, 48 * 4), ring = Math.sin((u * plank * 4 + fbm(u * 5 + off, v * 2, 3, 40) * 3.5) * 6.28) * .5 + .5;
    const seam = seams ? smooth(.93, 1, s) : 0, k = (.78 + gr * .18 + ring * .14 + (PERM[p + 40] / 255 - .5) * .2) * (1 - seam * .75) + (R() - .5) * .04;
    return [k, k * .97, k * .93, .6 + ring * .12 + gr * .1 - seam * .6];
  };
  TEX.plank = surface(512, 4, woodFn(6, true));
  TEX.grain = surface(512, 2, woodFn(2, false));
  TEX.bark = surface(256, 7, (u, v) => { const a = fbm(u * 9, v * 3, 4, 9 * 3), k = .7 + a * .7 + (R() - .5) * .08; return [k, k * .95, k * .88, .5 + a]; });
  TEX.cloth = surface(256, 3, (u, v) => { const k = .82 + .12 * Math.sin(u * 64 * 6.283) * Math.sin(v * 64 * 6.283) + noise(u * 8, v * 8, 8) * .12 + (R() - .5) * .08; return [k, k, k, k]; });
  TEX.scratch = surface(512, 1.2, (u, v) => { const a = noise(u * 6, v * 90, 90), b = fbm(u * 6, v * 6, 4, 6), k = .86 + a * .05 + b * .22; return [k, k, k, .5 + a * .2 + b * .25]; });
  step('Dalgalar hesaplanıyor');
  await nextFrame();
  const wv = surface(512, 14, (u, v) => { const a = fbm(u * 6, v * 6, 5, 6), b = 1 - Math.abs(fbm(u * 5 + 40, v * 5 + 9, 4, 5)) * 2; return [0, 0, 0, .5 + a * .32 + b * .13]; });
  TEX.water = wv.nor;
  const nd = new Uint8Array(256 * 256 * 4);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = x / 256, v = y / 256, i = (y * 256 + x) * 4;
    nd[i] = clamp(.5 + fbm(u * 4, v * 4, 5, 4) * .95) * 255; nd[i + 1] = clamp(.5 + fbm(u * 8 + 5, v * 8 + 2, 5, 8) * .95) * 255;
    nd[i + 2] = clamp(1 - Math.abs(fbm(u * 6 + 50, v * 6 + 3, 3, 6)) * 4) * 255; nd[i + 3] = 255;
  }
  TEX.noise = dataTex(nd, 256, 256);
  step('Yapraklar çiziliyor');
  await nextFrame();
  const leaves = (hue, n, len, wid) => canvasTex(512, 512, (g, w) => {
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * w * .4, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, L = len * (.7 + R() * .6);
      g.save(); g.translate(x, y); g.rotate(a + (R() - .5) * 2); g.fillStyle = `hsl(${hue + R() * 22} ${34 + R() * 18}% ${17 + 22 * i / n + R() * 8}%)`;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, -wid, L, 0); g.quadraticCurveTo(L * .5, wid, 0, 0); g.fill();
      g.strokeStyle = 'rgba(230,240,170,.16)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke(); g.restore();
    }
  });
  TEX.leaf = leaves(78, 420, 46, 13); TEX.bush = leaves(92, 380, 54, 11);
  TEX.soft = canvasTex(128, 128, (g, w) => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, '#fff'); d.addColorStop(.4, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); });
}

// --- Malzemeler
const MAT = {};
function makeMaterials() {
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const ns = k => new THREE.Vector2(k, k);
  MAT.wood = std({ map: TEX.grain.map, normalMap: TEX.grain.nor, normalScale: ns(.7), roughness: .78 });
  MAT.plank = std({ map: TEX.plank.map, normalMap: TEX.plank.nor, normalScale: ns(1), roughness: .8, side: THREE.DoubleSide });
  MAT.walnut = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: TEX.grain.map, normalMap: TEX.grain.nor, normalScale: ns(.35), roughness: .5, clearcoat: .45, clearcoatRoughness: .3 });
  MAT.metal = std({ map: TEX.scratch.map, normalMap: TEX.scratch.nor, normalScale: ns(.25), metalness: .92, roughness: .34 });
  MAT.iron = std({ map: TEX.rock.map, normalMap: TEX.rock.nor, normalScale: ns(.5), metalness: .55, roughness: .68 });
  MAT.polymer = std({ normalMap: TEX.cloth.nor, normalScale: ns(.35), roughness: .62 });
  MAT.paint = std({ roughness: .42, normalMap: TEX.scratch.nor, normalScale: ns(.3) });
  MAT.cloth = std({ map: TEX.cloth.map, normalMap: TEX.cloth.nor, normalScale: ns(.8), roughness: .95, side: THREE.DoubleSide });
  MAT.skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .6, sheen: .5, sheenColor: new THREE.Color(.5, .15, .08), sheenRoughness: .5 });
  MAT.matte = std({ roughness: .9, side: THREE.DoubleSide });
  MAT.fur = std({ map: TEX.fur.map, normalMap: TEX.fur.nor, normalScale: ns(.9), roughness: .93 });
  MAT.rock = std({ map: TEX.rock.map, normalMap: TEX.rock.nor, normalScale: ns(1.3), roughness: .92 });
  MAT.bark = std({ map: TEX.bark.map, normalMap: TEX.bark.nor, normalScale: ns(1.2), roughness: .95 });
  MAT.glass = new THREE.MeshPhysicalMaterial({ color: 0x9fc4cc, roughness: .06, metalness: .1, transparent: true, opacity: .35, side: THREE.DoubleSide });
  MAT.lens = new THREE.MeshPhysicalMaterial({ color: 0x17203a, roughness: .04, metalness: .6, iridescence: 1, iridescenceIOR: 1.8 });
  MAT.glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, .9) });
}

// --- Parçaları malzemeye göre birleştiren kurucu
const _c = new THREE.Color();
function paint(geo, c) {
  _c.set(c); const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
function joinGeos(list) {
  const L = list.map(g => {
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes.color) paint(g, 0xffffff);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    return g;
  });
  return THREE.mergeGeometries(L);
}
class Builder {
  constructor() { this.parts = {}; }
  add(mat, geo, o = {}) {
    if (o.c !== undefined) paint(geo, o.c);
    if (o.uv) { const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * o.uv[0], u.getY(i) * o.uv[1]); }
    const m = new THREE.Matrix4(), s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0], p = o.p || [0, 0, 0];
    m.compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s)); geo.applyMatrix4(m);
    (this.parts[mat] ||= []).push(geo); return this;
  }
  build(shadow = true) {
    const g = new THREE.Group();
    for (const k in this.parts) { const m = new THREE.Mesh(joinGeos(this.parts[k]), MAT[k]); m.castShadow = shadow && k !== 'glass' && k !== 'glow'; m.receiveShadow = true; g.add(m); }
    return g;
  }
}
const gBox = (x, y, z, r = .01, seg = 2) => new THREE.RoundedBoxGeometry(x, y, z, seg, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
const gCyl = (a, b, h, n = 20, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open);
const gSph = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
const gCap = (r, l, n = 12) => new THREE.CapsuleGeometry(r, l, 6, n);
const gTor = (r, t, arc = Math.PI * 2, a = 10, b = 24) => new THREE.TorusGeometry(r, t, a, b, arc);
const gTube = (pts, n = 24, r = .05, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), n, r, rad);
const gLathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
function gExtr(pts, depth, bevel = .004, curve = false) {   // z ekseninde ortalanmış profil
  const s = new THREE.Shape();
  if (curve) { s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map(p => new THREE.Vector2(...p))); } else pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -depth / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 6, u.getX(i) * 2.2); return g;
}
// Rüzgâr: uTime ile köşe noktalarını sallar
const SHARED = { uTime: { value: 0 }, uWind: { value: 1 } };
function windy(mat, k, pow = 2) {
  mat.onBeforeCompile = s => {
    s.uniforms.uTime = SHARED.uTime; s.uniforms.uWind = SHARED.uWind;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;
      #endif
      float wk=pow(max(position.y,0.),${pow.toFixed(1)})*${k.toFixed(5)}*uWind;
      transformed.x+=(sin(uTime*1.5+wq.x*.25+wq.z*.17)+.45*sin(uTime*3.7+wq.x*.9+wq.y))*wk;
      transformed.z+=(cos(uTime*1.2+wq.z*.23)+.4*sin(uTime*4.1+wq.z*1.1+wq.y))*wk*.7; }`);
  };
  mat.customProgramCacheKey = () => 'wind' + k + pow; return mat;
}
