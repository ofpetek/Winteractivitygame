'use strict';
// Çekirdek: çizim motoru, son işlem, model kurucu, parçacıklar, girdi ve ses.
const T = THREE;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const TOUCH = matchMedia('(pointer: coarse)').matches;
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---------- Kayıt ---------- */
const SAVE_KEY = 'son-kisi-1';
const G = { save: { best: 0, bestKill: 0, run: null, set: { q: null, vol: .7, sens: 1, diff: 1 } }, time: 0, paused: true, state: 'menu' };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) G.save = { ...G.save, ...s, set: { ...G.save.set, ...s.set } }; } catch (e) { }
G.store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { } };
// Tohumlu rastgelelik: şehir her açılışta aynı, içindeki eşyalar farklı olur
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Çizim motoru ---------- */
const Gfx = {
  q: 1, auto: true,
  init() {
    const r = this.r = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.NoToneMapping; r.autoClear = true;
    this.pm = new T.PMREMGenerator(r);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const mk = (fs, un) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false });
    this.mBright = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);
      for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;c+=min(texture2D(t,u+o).rgb,vec3(12.));}c*=.25;
      float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.2,l),1.);}`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.mBlur = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;
      c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, d: { value: new T.Vector2() } });
    this.mOut = mk(`varying vec2 u;uniform sampler2D t,b1,b2,b3;uniform float ex,hurt,time,asp;
      vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
        x=A*(x/.6);vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.432951)+.238081;return clamp(B*(a/b),0.,1.);}
      void main(){vec3 c=texture2D(t,u).rgb;c+=texture2D(b1,u).rgb*.22+texture2D(b2,u).rgb*.2+texture2D(b3,u).rgb*.2;
        c=aces(c*ex);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08);
        vec2 q=(u-.5)*vec2(min(asp,1.3),1.);float v=dot(q,q);c=mix(c,c*c*(3.-2.*c),.28);c*=1.-v*.3;c=mix(c,vec3(.55,.02,.02),hurt*smoothstep(.08,.5,v));
        float n=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)/170.;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, ex: { value: 1 }, hurt: { value: 0 }, time: { value: 0 }, asp: { value: 1 } });
    this.auto = G.save.set.q === null;
    this.q = G.save.set.q ?? 1;
    addEventListener('resize', () => this.size());
    this.size();
  },
  names: ['Hızlı', 'Yüksek', '4K'],
  set(q, byUser) { this.q = q; if (byUser) { this.auto = false; G.save.set.q = q; G.store(); } this.size(); this.ms = 0; this.n = -40; },
  size() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), long = Math.max(w, h);
    const target = [Math.min(long, 1100), Math.min(long * Math.max(1, devicePixelRatio), 2400), 3840][this.q];
    const k = target / long; this.r.setPixelRatio(1); this.r.setSize(Math.round(w * k), Math.round(h * k), false);
    this.w = Math.round(w * k); this.h = Math.round(h * k);
    this.r.shadowMap.enabled = this.q > 0;
    (this.rts || []).forEach(t => t.dispose());
    const o = { type: T.HalfFloatType, magFilter: T.LinearFilter, minFilter: T.LinearFilter, depthBuffer: false };
    const main = this.main = new T.WebGLRenderTarget(this.w, this.h, { ...o, depthBuffer: true, samples: [0, 4, 2][this.q] });
    main.depthTexture = new T.DepthTexture(this.w, this.h, T.FloatType);
    this.lv = [4, 8, 20].map(d => [0, 1].map(() => new T.WebGLRenderTarget(Math.max(2, this.w * Math.min(1, 1920 / this.w) / d | 0), Math.max(2, this.h * Math.min(1, 1920 / this.w) / d | 0), o)));
    this.rts = [main, ...this.lv.flat()];
    for (const c of [G.cam, G.gunCam]) if (c) { c.aspect = w / h; c.updateProjectionMatrix(); }
    if (G.scene) G.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  },
  pass(mat, rt) { this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); },
  draw(scene, cam, gun, ex = 1, hurt = 0) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam);
    // elimizdeki silah ayrı katmanda çizilir ki duvarların içine girmesin
    if (gun) { r.autoClear = false; r.clearDepth(); const s = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(gun.scene, gun.cam); r.shadowMap.autoUpdate = s; r.autoClear = true; }
    const b = this.mBright.uniforms; b.t.value = this.main.texture; b.px.value.set(1.5 / this.w, 1.5 / this.h); this.pass(this.mBright, this.lv[0][0]);
    const bl = this.mBlur.uniforms; let src = this.lv[0][0];
    for (const [A, B] of this.lv) {
      for (let k = 0; k < 2; k++) {
        bl.t.value = src.texture; bl.d.value.set(1 / A.width, 0); this.pass(this.mBlur, B);
        bl.t.value = B.texture; bl.d.value.set(0, 1 / A.height); this.pass(this.mBlur, A); src = A;
      }
    }
    const u = this.mOut.uniforms; u.t.value = this.main.texture; u.b1.value = this.lv[0][0].texture; u.b2.value = this.lv[1][0].texture; u.b3.value = this.lv[2][0].texture;
    u.ex.value = ex; u.hurt.value = hurt; u.time.value = G.time % 10; u.asp.value = this.w / this.h; this.pass(this.mOut, null);
  },
  // Bilgisayar yavaşsa kaliteyi kendiliğinden bir kademe indirir.
  watch(dt) {
    this.ms = (this.ms || 0); this.n = (this.n || 0) + 1; if (this.n > 0) this.ms += dt;
    if (this.n >= 70) {
      const avg = this.ms / this.n; this.fps = 1 / avg; this.n = 0; this.ms = 0;
      if (avg > 1 / 27 && this.q > 0 && !document.hidden) {
        if (this.auto) { this.set(this.q - 1); UI.toast('Akıcı oynaman için grafik “' + this.names[this.q] + '” yapıldı'); }
        else if (!this.told) { this.told = 1; UI.toast('Oyun yavaşsa Ayarlar’dan grafiği düşür'); }
      }
    }
  },
  env(scene) { return this.pm.fromScene(scene, 0, .1, 3000).texture; }
};

/* ---------- Malzemeler ve model kurucu ---------- */
const MAT = {
  mat: new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 }),
  soft: new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, envMapIntensity: .6 }),
  skin: new T.MeshStandardMaterial({ vertexColors: true, roughness: .58, envMapIntensity: .8 }),
  gloss: new T.MeshStandardMaterial({ vertexColors: true, roughness: .22 }),
  metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .9 }),
  steel: new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .6 }),
  glow: new T.MeshBasicMaterial({ vertexColors: true }),
  glass: new T.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: .1, transparent: true, opacity: .32 })
};
const col = c => c instanceof T.Color ? c : new T.Color(c);
class Builder {
  constructor() { this.b = {}; }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = 1, m = 'mat', k = 1) {
    const M = new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s));
    return this.addM(geo, color, M, m, k);
  }
  addM(geo, color, M, m = 'mat', k = 1) {
    const b = this.b[m] ||= { p: [], n: [], c: [], i: [] }, N = new T.Matrix3().getNormalMatrix(M), v = V(), c = col(color), base = b.p.length / 3;
    const P = geo.attributes.position, Q = geo.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); b.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); b.n.push(v.x, v.y, v.z); b.c.push(c.r * k, c.g * k, c.b * k);
    }
    const flip = M.determinant() < 0, I = geo.index, n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) { const a = base + (I ? I.getX(i) : i), d = base + (I ? I.getX(i + 1) : i + 1), e = base + (I ? I.getX(i + 2) : i + 2); flip ? b.i.push(a, e, d) : b.i.push(a, d, e); }
    return this;
  }
  // iki nokta arasında, uçları yuvarlak konik uzuv
  limb(a, b, r1, r2, color, m = 'mat', caps = true) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    this.addM(new T.CylinderGeometry(r2, r1, L, 14, 1, !0), color, new T.Matrix4().compose(A.clone().lerp(B, .5), q, V(1, 1, 1)), m);
    if (caps) { this.add(SPH, color, a, [0, 0, 0], r1, m); this.add(SPH, color, b, [0, 0, 0], r2, m); }
    return this;
  }
  geos() { const o = {}; for (const m in this.b) { const b = this.b[m], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); o[m] = g; } return o; }
  build(shadow = true) {
    const g = new T.Group(), o = this.geos();
    for (const m in o) { const k = new T.Mesh(o[m], MAT[m]); k.castShadow = shadow && m !== 'glow' && m !== 'glass'; k.receiveShadow = shadow && m !== 'glow'; g.add(k); }
    return g;
  }
  // aynı modelden çok sayıda
  instances(list, shadow = true) {
    const g = new T.Group(), o = this.geos();
    for (const m in o) { const k = new T.InstancedMesh(o[m], MAT[m], list.length); list.forEach((M, i) => k.setMatrixAt(i, M)); k.castShadow = shadow && m !== 'glow'; k.receiveShadow = shadow; k.frustumCulled = false; g.add(k); }
    return g;
  }
}
const SPH = new T.SphereGeometry(1, 20, 14), SPHL = new T.SphereGeometry(1, 8, 6), BOX = new T.BoxGeometry(1, 1, 1);
const cyl = (r1, r2, h, n = 20, open = false) => new T.CylinderGeometry(r1, r2, h, n, 1, open);
const rbox = (w, h, d, r = .03, n = 3) => {
  const g = new T.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), P = g.attributes.position, N = g.attributes.normal, v = V(), c = V(); r = Math.min(r, w / 2, h / 2, d / 2);
  const f = (t, L) => { const a = Math.abs(t) / (L / 2); const i = Math.round(a * n); return Math.sign(t) * (i === 0 ? 0 : (L / 2 - r) + r * Math.sin(((i - 1) / Math.max(1, n - 1)) * Math.PI / 2)); };
  for (let i = 0; i < P.count; i++) {
    v.set(f(P.getX(i), w), f(P.getY(i), h), f(P.getZ(i), d)); c.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(c); if (v.lengthSq() < 1e-12) v.set(N.getX(i), N.getY(i), N.getZ(i)); v.normalize(); N.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); P.setXYZ(i, c.x, c.y, c.z);
  }
  return g;
};
// Halkalar boyunca yüzey: gövde, kanat, vücut...
const loft = (rings, caps = true) => {
  const n = rings[0].length, p = [], uv = [], idx = []; rings.forEach((R, i) => { for (let a = 0; a <= n; a++) { p.push(...R[a % n]); uv.push(a / n, i / (rings.length - 1)); } });
  const w = n + 1; for (let i = 0; i < rings.length - 1; i++) for (let a = 0; a < n; a++) { const q = i * w + a; idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
  if (caps) for (const i of [0, rings.length - 1]) { const c = [0, 1, 2].map(k => rings[i].reduce((s, v) => s + v[k], 0) / n), b = p.length / 3; p.push(...c); uv.push(.5, i ? 1 : 0); for (let a = 0; a < n; a++) { const q = i * w + a; i ? idx.push(q, b, q + 1) : idx.push(q, q + 1, b); } }
  let vol = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; vol += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
  if (vol < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < rings.length; i++) { const a = i * w, b = a + n, v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return g;
};
// dik eksenli gövde halkaları: [y, rx, rz, cx, cz]
const body = (rs, n = 20) => loft(rs.map(([y, rx, rz, cx = 0, cz = 0]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318; return [cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]; })));
// z eksenli tüp: [z, rx, ry, cy, cx]
const tube = (rs, n = 40) => loft(rs.map(([z, rx, ry, cy = 0, cx = 0]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318 - Math.PI / 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z]; })));
// kanat kesitleri: {x,y,z(hücum kenarı),c(veter),t(kalınlık)}
const canvasTex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
const label = (txt, { w = 512, h = 128, bg = null, fg = '#fff', font = `400 ${Math.round(h * .66)}px "Titan One", "Arial Black", sans-serif`, glow } = {}) => canvasTex(w, h, x => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; if (glow) { x.shadowColor = glow; x.shadowBlur = 24; } x.fillStyle = fg; // İ harfi yazı tipinde olmadığı için noktası elle konur
  const q = txt.replace(/İ/g, 'I'), W = x.measureText(q).width, fs = parseFloat(font.match(/([\d.]+)px/)[1]); x.translate(w / 2, h / 2 + 4); x.scale(Math.min(1, w * .94 / W), 1); x.fillText(q, 0, 0);
  [...txt].forEach((c, i) => { if (c !== 'İ') return; const a = x.measureText(q.slice(0, i)).width, b = x.measureText(q.slice(0, i + 1)).width; x.beginPath(); x.arc((a + b - W) / 2, -fs * .52, fs * .1, 0, 7); x.fill(); }); });

/* ---------- Gürültü ve duman dokusu ---------- */
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
const PUFF = (() => { const n = 256, a = new Uint8Array(n * n * 4), P = []; const H = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return lerp(lerp(H(i, j), H(i + 1, j), u), lerp(H(i, j + 1), H(i + 1, j + 1), u), w); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / n - .5) * 2, y = (j / n - .5) * 2, r = Math.hypot(x, y); let f = 0, A = .5, s = 4; for (let k = 0; k < 5; k++) { f += A * vn(i / n * s + 7, j / n * s + 3); s *= 2.1; A *= .5; } const d = clamp((1 - r) * 1.5 - (1 - f) * .75 + .1, 0, 1), q = (j * n + i) * 4; a[q] = a[q + 1] = a[q + 2] = 255 * clamp(.55 + f * .55, 0, 1); a[q + 3] = 255 * smooth(0, .75, d) * smooth(1, .8, r); }
  const t = new T.DataTexture(a, n, n); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
// Kamerayla birlikte sarılan, gerçek boyutlu bulut alanı

/* ---------- Parçacıklar ---------- */
class Particles {
  constructor(scene, max = 1400) {
    this.max = max; this.i = 0; this.d = Array.from({ length: max }, () => ({ l: 0 })); const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.P = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.C = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.R = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); for (const a of [this.P, this.C, this.R]) a.setUsage(T.DynamicDrawUsage); g.setAttribute('aP', this.P); g.setAttribute('aC', this.C); g.setAttribute('aR', this.R);
    this.m = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: { m: { value: PUFF } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aP,aC;attribute vec2 aR;varying vec2 u;varying vec4 c;varying float ad;void main(){u=uv;c=aC;ad=aR.y;float s=sin(aR.x),k=cos(aR.x);vec4 v=viewMatrix*vec4(aP.xyz,1.);v.xy+=mat2(k,s,-s,k)*position.xy*aP.w;gl_Position=projectionMatrix*v;}',
      fragmentShader: 'uniform sampler2D m;varying vec2 u;varying vec4 c;varying float ad;void main(){float r=length(u-.5)*2.;vec4 t=texture2D(m,u);float a=mix(t.a,max(0.,1.-r)*max(0.,1.-r),ad)*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb*a*mix(t.r,1.,ad),a*(1.-ad));}'
    })); this.m.frustumCulled = false; this.m.renderOrder = 8; scene.add(this.m);
  }
  add(p, v, o) { const d = this.d[this.i = (this.i + 1) % this.max]; Object.assign(d, { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, l: o.life, L: o.life, s0: o.s0, s1: o.s1, c: col(o.c), k: o.k || 1, a: o.a ?? 1, ad: o.add ? 1 : 0, r: rnd(6.28), g: o.g || 0, dr: o.drag || 0 }); }
  boom(p, s = 1, drift = V()) {
    for (let i = 0; i < 14; i++) this.add(p, V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(9 * s).add(drift), { life: rnd(.25, .6), s0: 3 * s, s1: 11 * s, c: '#ffb347', k: 9, add: 1, drag: 2 });
    for (let i = 0; i < 16; i++) this.add(p, V(rnd(-1, 1), rnd(-.6, 1), rnd(-1, 1)).multiplyScalar(11 * s).add(drift), { life: rnd(1.2, 2.6), s0: 4 * s, s1: 15 * s, c: pick(['#3a3532', '#57504b', '#241f1d']), a: .85, drag: 1.4, g: 1 });
    for (let i = 0; i < 26; i++) this.add(p, V(rnd(-1, 1), rnd(-.5, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(18, 50) * s).add(drift), { life: rnd(.5, 1.4), s0: .9 * s, s1: .1, c: '#ffc266', k: 14, add: 1, g: -14, drag: .7 });
  }
  update(dt) {
    let n = 0; for (const d of this.d) {
      if (d.l <= 0) continue; d.l -= dt; if (d.l <= 0) continue; const e = Math.exp(-d.dr * dt); d.vx *= e; d.vy = d.vy * e + d.g * dt; d.vz *= e; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const t = 1 - d.l / d.L;
      this.P.setXYZW(n, d.x, d.y, d.z, lerp(d.s0, d.s1, Math.sqrt(t))); const f = d.ad ? 1 - t : Math.min(1, t * 8) * (1 - t); this.C.setXYZW(n, d.c.r * d.k, d.c.g * d.k, d.c.b * d.k, d.a * f); this.R.setXY(n, d.r + t, d.ad); n++;
    } this.m.geometry.instanceCount = n; this.P.needsUpdate = this.C.needsUpdate = this.R.needsUpdate = true; this.m.visible = n > 0;
  }
}

/* ---------- Girdi ---------- */
const In = {
  k: {}, hit: {}, dx: 0, dy: 0, fire: false, fireHit: false, aim: false, wheel: 0, jx: 0, jy: 0, lockOff: false, edge: 0, fails: 0,
  init() {
    const on = () => G.state === 'play' && !G.paused, v = $('view');
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT/.test(e.target.tagName)) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'play') { e.preventDefault(); G.paused ? UI.resume() : UI.pause(); } return; }
      if (!on()) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (!this.k[e.code]) this.hit[e.code] = true; this.k[e.code] = true;
    });
    addEventListener('keyup', e => { this.k[e.code] = false; }); addEventListener('blur', () => this.clear());
    v.addEventListener('contextmenu', e => e.preventDefault());
    v.addEventListener('mousedown', e => { if (TOUCH || !on()) return; if (!document.pointerLockElement && !this.lockOff) { this.lock(); return; } if (e.button === 0) this.fire = this.fireHit = true; if (e.button === 2) this.aim = true; });
    addEventListener('mouseup', e => { if (TOUCH) return; if (e.button === 0) this.fire = false; if (e.button === 2) this.aim = false; });
    addEventListener('wheel', e => { if (on()) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    addEventListener('mousemove', e => { if (TOUCH || !on()) return; if (document.pointerLockElement || this.lockOff) { this.dx += clamp(e.movementX, -200, 200); this.dy += clamp(e.movementY, -200, 200); } const x = e.clientX / innerWidth; this.edge = this.lockOff ? (x < .05 ? -1 : x > .95 ? 1 : 0) : 0; });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { this.ever = true; if (G.paused) this.free(); return; } if (on() && !this.freeing) UI.pause(); this.freeing = false; });
    // Bazı çerçevelerde fare kilidi yasak: o zaman fareyle kenara giderek dönülür
    document.addEventListener('pointerlockerror', () => { if (!this.ever && ++this.fails > 1) this.lockOff = true; });
    const ids = {};
    v.addEventListener('touchstart', e => { e.preventDefault(); if (!on()) return; for (const t of e.changedTouches) { const L = t.clientX < innerWidth * .42; ids[t.identifier] = { L, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY }; if (L) { const s = $('stick'); s.style.left = t.clientX + 'px'; s.style.top = t.clientY + 'px'; s.hidden = false; } } }, { passive: false });
    const move = e => { e.preventDefault(); for (const t of e.changedTouches) { const d = ids[t.identifier]; if (!d) continue; if (d.L) { const x = t.clientX - d.x0, y = t.clientY - d.y0, l = Math.max(52, Math.hypot(x, y)); this.jx = x / l; this.jy = y / l; $('knob').style.transform = `translate(${this.jx * 42}px,${this.jy * 42}px)`; } else { this.dx += (t.clientX - d.x) * 2.2; this.dy += (t.clientY - d.y) * 2.2; } d.x = t.clientX; d.y = t.clientY; } };
    const end = e => { for (const t of e.changedTouches) { const d = ids[t.identifier]; if (d && d.L) { this.jx = this.jy = 0; $('stick').hidden = true; $('knob').style.transform = ''; } delete ids[t.identifier]; } };
    v.addEventListener('touchmove', move, { passive: false }); v.addEventListener('touchend', end); v.addEventListener('touchcancel', end);
    // Ateş düğmesi basılıyken parmağı kaydırınca nişan da döner
    const f = $('tFire'); f.addEventListener('touchstart', e => { e.preventDefault(); if (!on()) return; const t = e.changedTouches[0]; ids[t.identifier] = { x: t.clientX, y: t.clientY, f: 1 }; this.fire = this.fireHit = true; }, { passive: false });
    f.addEventListener('touchmove', move, { passive: false }); for (const n of ['touchend', 'touchcancel']) f.addEventListener(n, e => { this.fire = false; end(e); });
    document.querySelectorAll('[data-key]').forEach(b => b.addEventListener('touchstart', e => { e.preventDefault(); if (on()) this.hit[b.dataset.key] = true; }, { passive: false }));
  },
  lock() { if (TOUCH || this.lockOff) return; try { const p = $('view').requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { this.lockOff = true; } },
  free() { if (document.pointerLockElement) { this.freeing = true; document.exitPointerLock(); } },
  clear() { this.k = {}; this.hit = {}; this.fire = this.fireHit = this.aim = false; this.dx = this.dy = this.jx = this.jy = this.wheel = 0; },
  frame() { this.hit = {}; this.fireHit = false; this.dx = this.dy = this.wheel = 0; },
  get x() { return clamp((this.k.KeyD || this.k.ArrowRight ? 1 : 0) - (this.k.KeyA || this.k.ArrowLeft ? 1 : 0) + this.jx, -1, 1); },
  get y() { return clamp((this.k.KeyS || this.k.ArrowDown ? 1 : 0) - (this.k.KeyW || this.k.ArrowUp ? 1 : 0) + this.jy, -1, 1); }
};

/* ---------- Ses (hepsi kodla üretilir) ---------- */
const Snd = {
  init() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    try {
      const c = this.c = new (window.AudioContext || webkitAudioContext)(), k = c.createDynamicsCompressor(); this.o = c.createGain(); this.o.gain.value = G.save.set.vol; this.o.connect(k); k.connect(c.destination);
      const b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // rüzgâr ve gece uğultusu sürekli çalar
      const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = b; n.loop = true; f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = .6; this.wind = c.createGain(); this.wind.gain.value = .05; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .11; lg.gain.value = 170; l.connect(lg); lg.connect(f.frequency); l.start(); n.connect(f); f.connect(this.wind); this.wind.connect(this.o); n.start();
      this.dr = c.createGain(); this.dr.gain.value = 0; const df = c.createBiquadFilter(); df.frequency.value = 260; for (const q of [55, 55.6, 82.1]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(df); o.start(); } df.connect(this.dr); this.dr.connect(this.o);
    } catch (e) { this.c = null; }
  },
  vol(v) { G.save.set.vol = v; G.store(); if (this.c) this.o.gain.value = v; },
  mood(night) { if (!this.c) return; const t = this.c.currentTime; this.dr.gain.setTargetAtTime(night * .05, t, 1.5); this.wind.gain.setTargetAtTime(.045 + night * .03, t, 1.5); },
  // pan: -1 sol, 1 sağ
  out(pan) { if (!pan || !this.c.createStereoPanner) return this.o; const p = this.c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(this.o); return p; },
  tone(f, d, { type = 'sine', v = .2, to, at = 0, pan = 0 } = {}) { if (!this.c || v < .003) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(this.out(pan)); o.start(t); o.stop(t + d + .05); },
  noise(d, { v = .3, f = 1000, type = 'lowpass', to, q = .7, at = 0, pan = 0 } = {}) { if (!this.c || v < .003) return; const c = this.c, t = c.currentTime + at, n = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.nb; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f, t); if (to) F.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(F); F.connect(g); g.connect(this.out(pan)); n.start(t, rnd(1.5)); n.stop(t + d + .05); },
  shot(k) {
    const [f, d, v, lo] = { tabanca: [2300, .2, .5, 180], glock: [2800, .15, .46, 200], pompali: [1300, .42, .9, 110], ak47: [1800, .2, .6, 150], sniper: [1500, .8, 1, 95], minigun: [2300, .07, .34, 170] }[k];
    this.noise(d, { v, f, to: 220 }); this.tone(lo, d * .7, { type: 'square', v: v * .3, to: 40 }); this.noise(d * 3.5, { v: v * .12, f: 700, to: 120, at: .04 });
    if (k === 'pompali') { this.noise(.06, { v: .3, f: 2500, type: 'highpass', at: .36 }); this.noise(.06, { v: .35, f: 1800, type: 'highpass', at: .5 }); }
    if (k === 'sniper') { this.noise(.05, { v: .25, f: 3000, type: 'highpass', at: .5 }); this.noise(.06, { v: .3, f: 2000, type: 'highpass', at: .8 }); }
  },
  // Zombi hırıltısı: testere dalgası + iki ses süzgeci
  groan(v, pan, pitch = 1, d = rnd(.7, 1.5)) {
    if (!this.c || v < .01) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), m = c.createOscillator(), mg = c.createGain(), p = this.out(pan); o.type = 'sawtooth'; const f = rnd(62, 92) * pitch;
    o.frequency.setValueAtTime(f * 1.25, t); o.frequency.linearRampToValueAtTime(f * rnd(.7, 1.1), t + d); m.type = 'square'; m.frequency.value = rnd(22, 34); mg.gain.value = f * .22; m.connect(mg); mg.connect(o.frequency);
    for (const [q, a] of [[rnd(420, 640), 1], [rnd(950, 1400), .5]]) { const F = c.createBiquadFilter(), fg = c.createGain(); F.type = 'bandpass'; F.frequency.setValueAtTime(q, t); F.frequency.linearRampToValueAtTime(q * rnd(.6, 1.2), t + d); F.Q.value = 5; fg.gain.value = a; o.connect(F); F.connect(fg); fg.connect(g); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 2.2, t + d * .25); g.gain.linearRampToValueAtTime(0, t + d); g.connect(p); o.start(t); m.start(t); o.stop(t + d + .05); m.stop(t + d + .05);
  },
  roar() { this.groan(.9, 0, .55, 2.4); this.groan(.7, 0, .8, 2.1); this.noise(2, { v: .25, f: 500, to: 90 }); },
  boom(v = .9) { this.noise(1.7, { v, f: 900, to: 50 }); this.tone(90, .9, { v: v * .7, to: 25 }); },
  siren() { for (let i = 0; i < 3; i++) { this.tone(240, 1.5, { type: 'sawtooth', v: .07, to: 560, at: i * 2.6 }); this.tone(560, 1.1, { type: 'sawtooth', v: .06, to: 240, at: i * 2.6 + 1.45 }); } },
  splat(v = .3, pan = 0) { this.noise(.14, { v, f: 700, to: 180, pan }); }, head(v = .5, pan = 0) { this.noise(.2, { v, f: 1500, to: 200, pan }); this.tone(420, .12, { v: v * .4, to: 90, pan }); },
  hit() { this.tone(1500, .04, { type: 'square', v: .04 }); }, click() { this.tone(520, .05, { type: 'triangle', v: .1 }); }, empty() { this.noise(.03, { v: .2, f: 3000, type: 'highpass' }); },
  reload(d) { this.noise(.05, { v: .25, f: 2600, type: 'highpass' }); this.noise(.06, { v: .3, f: 1900, type: 'highpass', at: d * .55 }); this.noise(.05, { v: .35, f: 3000, type: 'highpass', at: d * .85 }); },
  take() { this.tone(620, .09, { type: 'triangle', v: .14 }); this.tone(930, .14, { type: 'triangle', v: .13, at: .07 }); }, gun() { this.reload(.3); [392, 523, 784].forEach((f, i) => this.tone(f, .28, { type: 'triangle', v: .13, at: i * .08 })); },
  eat() { for (let i = 0; i < 3; i++) this.noise(.08, { v: .3, f: 900, at: i * .17 }); }, heal() { this.noise(.3, { v: .2, f: 2600, type: 'highpass' }); this.tone(523, .3, { v: .1, at: .2 }); }, ouch() { this.noise(.14, { v: .55, f: 480 }); this.tone(150, .16, { v: .3, to: 70 }); },
  step(run, inside) { this.noise(.07, { v: run ? .13 : .07, f: inside ? 900 : 520, to: 160 }); }, beat() { this.tone(58, .16, { v: .5, to: 36 }); this.tone(54, .18, { v: .4, to: 32, at: .24 }); }, dawn() { [392, 494, 587, 784].forEach((f, i) => this.tone(f, .9, { type: 'triangle', v: .12, at: i * .16 })); }
};
