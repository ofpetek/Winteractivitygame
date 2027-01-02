'use strict';
// Çekirdek: çizim motoru, son işlem (bloom + sinematik renk), model kurucu, girdi, ses, arayüz yardımcıları.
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
const SAVE_KEY = 'tokat-havayollari-1';
const G = {
  save: { money: 250, own: {}, visited: { TR: 1 }, cur: 'TR', slaps: 0, kills: 0, bags: 0, vest: 0, set: { q: null, voice: 1, vol: .7 } },
  modes: {}, mode: null, paused: true, time: 0, journey: null
};
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) G.save = { ...G.save, ...s, set: { ...G.save.set, ...s.set } }; } catch (e) { }
G.store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.save)); } catch (e) { } };
G.earn = (n, why) => {
  G.save.money = Math.max(0, G.save.money + n); G.store(); UI.money();
  if (why) UI.toast(n ? (n > 0 ? '+' : '−') + Math.abs(n) + ' ₺  ' + why : why, n > 0 ? 'good' : 'bad');
  if (n > 0) Snd.cash(); else if (n < 0) Snd.wrong();
};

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
        c=aces(c*ex);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14);
        vec2 q=(u-.5)*vec2(min(asp,1.3),1.);float v=dot(q,q);c=mix(c,c*c*(3.-2.*c),.28);c*=1.-v*.3;c=mix(c,vec3(.75,.05,.03),hurt*smoothstep(.08,.5,v));
        float n=fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)/170.;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, ex: { value: 1 }, hurt: { value: 0 }, time: { value: 0 }, asp: { value: 1 } });
    this.auto = G.save.set.q === null;
    this.q = G.save.set.q ?? (TOUCH ? 1 : 2);
    addEventListener('resize', () => this.size());
    this.size();
  },
  names: ['Hızlı', 'Yüksek', '4K Ultra'],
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
    const m = G.mode; if (m && m.cam) { m.cam.aspect = w / h; m.cam.updateProjectionMatrix(); }
    for (const k in G.modes) G.modes[k].scene && G.modes[k].scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; });
  },
  pass(mat, rt) { this.quad.material = mat; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); },
  draw(scene, cam, ex = 1, hurt = 0) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam);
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
  env(scene) { const t = this.pm.fromScene(scene, 0, .1, 30000); return t.texture; },
  thumb(obj, w, h) {
    const s = new T.Scene(), c = new T.PerspectiveCamera(24, w / h, .01, 50), g = obj.clone(); s.add(g);
    const box = new T.Box3().setFromObject(g), m = box.getCenter(V()), z = box.getSize(V()); g.position.sub(m);
    const d = Math.max(z.z / (w / h), z.y) * 2.9; c.position.set(-d, d * .18, d * .1); c.lookAt(0, 0, 0);
    s.add(new T.HemisphereLight(0xffffff, 0x8899aa, 3)); const L = new T.DirectionalLight(0xffffff, 5); L.position.set(-3, 4, 1); s.add(L);
    if (this.studio) s.environment = this.studio;
    const rt = new T.WebGLRenderTarget(w, h, { samples: 4 }), a = new Uint8Array(w * h * 4); const old = new T.Color(); this.r.getClearColor(old); const oa = this.r.getClearAlpha();
    this.r.setClearColor(0, 0); this.r.setRenderTarget(rt); this.r.clear(); this.r.render(s, c); this.r.readRenderTargetPixels(rt, 0, 0, w, h, a); this.r.setClearColor(old, oa); this.r.setRenderTarget(null); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), id = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4, q = ((h - 1 - j) * w + i) * 4; for (let k = 0; k < 3; k++) id.data[p + k] = 255 * Math.pow(a[q + k] / 255, 1 / 2.2); id.data[p + 3] = a[q + 3]; }
    x.putImageData(id, 0, 0); return cv.toDataURL();
  }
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
const wing = (ss, vert = false) => {
  const n = 12, prof = []; for (let i = 0; i < n * 2; i++) { const up = i < n, k = up ? 1 - i / n : (i - n) / n, x = k * k * (3 - 2 * k) * .5 + k * .5; prof.push([x, (up ? 1 : -1) * 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4)]); }
  return loft(ss.map(s => prof.map(([x, y]) => vert ? [s.x + y * s.t * s.c, s.y, s.z + x * s.c] : [s.x, s.y + y * s.t * s.c, s.z + x * s.c])));
};
const canvasTex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; };
const label = (txt, { w = 512, h = 128, bg = null, fg = '#fff', font = `400 ${Math.round(h * .66)}px "Titan One", "Arial Black", sans-serif`, glow } = {}) => canvasTex(w, h, x => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; if (glow) { x.shadowColor = glow; x.shadowBlur = 24; } x.fillStyle = fg; // İ harfi yazı tipinde olmadığı için noktası elle konur
  const q = txt.replace(/İ/g, 'I'), W = x.measureText(q).width, fs = parseFloat(font.match(/([\d.]+)px/)[1]); x.translate(w / 2, h / 2 + 4); x.scale(Math.min(1, w * .94 / W), 1); x.fillText(q, 0, 0);
  [...txt].forEach((c, i) => { if (c !== 'İ') return; const a = x.measureText(q.slice(0, i)).width, b = x.measureText(q.slice(0, i + 1)).width; x.beginPath(); x.arc((a + b - W) / 2, -fs * .52, fs * .1, 0, 7); x.fill(); }); });
const sign = (txt, w, h, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: label(txt, { w: 1024, h: Math.round(1024 * h / w), ...o }), transparent: !o.bg })); if (o.k) m.material.color.setScalar(o.k); return m; };

/* ---------- Gökyüzü, bulut, uzaktaki yer ---------- */
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
const SKIES = {
  gun: { zen: '#1d5fb8', hor: '#a9d4f2', sun: '#fff1d6', gr: '#8fb6cf', dir: [.75, .62, -.35], si: 3.4, hemi: [0xbfe0ff, 0x8a8f80, 1.5] },
  batim: { zen: '#274a8f', hor: '#ffb27a', sun: '#ffb26b', gr: '#c98f86', dir: [.8, .22, -.62], si: 3.6, hemi: [0xbfc8ff, 0xb98a78, 1.5] },
  ogle: { zen: '#1668c9', hor: '#cfe6f5', sun: '#fffaf0', gr: '#a8c4cf', dir: [-.5, .8, -.4], si: 3.6, hemi: [0xcfe6ff, 0x9a9580, 1.5] }
};
const makeSky = k => {
  const s = SKIES[k], m = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false,
    uniforms: { zen: { value: col(s.zen) }, hor: { value: col(s.hor) }, sc: { value: col(s.sun) }, gr: { value: col(s.gr) }, sd: { value: V(...s.dir).normalize() }, t: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: NOISE + `varying vec3 d;uniform vec3 zen,hor,sc,gr,sd;uniform float t;void main(){vec3 v=normalize(d);float y=v.y;
      vec3 c=mix(hor,zen,pow(clamp(y,0.,1.),.52));if(y<0.)c=mix(hor,gr,smoothstep(0.,-.25,y));
      float s=max(dot(v,sd),0.);c+=sc*(pow(s,6.)*.18+pow(s,60.)*.35+pow(s,900.)*2.)+sc*smoothstep(.99955,.9998,s)*40.;
      if(y>.02){vec2 p=v.xz/(y+.12);float f=fbm(p*vec2(1.1,2.6)+t*.004);f=smoothstep(.5,.95,f)*smoothstep(.02,.3,y);c=mix(c,vec3(1.05)+sc*.15,f*.5);}
      gl_FragColor=vec4(c,1.);}`
  })); m.frustumCulled = false; m.renderOrder = -10; return m;
};
const PUFF = (() => { const n = 256, a = new Uint8Array(n * n * 4), P = []; const H = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return lerp(lerp(H(i, j), H(i + 1, j), u), lerp(H(i, j + 1), H(i + 1, j + 1), u), w); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / n - .5) * 2, y = (j / n - .5) * 2, r = Math.hypot(x, y); let f = 0, A = .5, s = 4; for (let k = 0; k < 5; k++) { f += A * vn(i / n * s + 7, j / n * s + 3); s *= 2.1; A *= .5; } const d = clamp((1 - r) * 1.5 - (1 - f) * .75 + .1, 0, 1), q = (j * n + i) * 4; a[q] = a[q + 1] = a[q + 2] = 255 * clamp(.55 + f * .55, 0, 1); a[q + 3] = 255 * smooth(0, .75, d) * smooth(1, .8, r); }
  const t = new T.DataTexture(a, n, n); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
// Kamerayla birlikte sarılan, gerçek boyutlu bulut alanı
class Clouds {
  constructor(sky, { n = 70, box = 2400, y = -60, h = 90, size = 90, per = 11, op = .9 } = {}) {
    const s = SKIES[sky], g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const C = [], O = [], S = []; for (let i = 0; i < n; i++) { const cx = rnd(box), cz = rnd(box), cy = y + rnd(-h, h), z = size * rnd(.5, 1.5); for (let k = 0; k < per; k++) { const a = rnd(6.28), r = Math.sqrt(rnd()) * z * 1.25, e = 1 - r / (z * 1.5); C.push(cx, cy, cz); O.push(Math.cos(a) * r, rnd(-.1, .55) * z * e, Math.sin(a) * r * .8); S.push(z * (.55 + e * .75), rnd(6.28), rnd(.82, 1.05)); } }
    g.setAttribute('aC', new T.InstancedBufferAttribute(new Float32Array(C), 3)); g.setAttribute('aO', new T.InstancedBufferAttribute(new Float32Array(O), 3)); g.setAttribute('aS', new T.InstancedBufferAttribute(new Float32Array(S), 3)); g.instanceCount = C.length / 3;
    this.u = { m: { value: PUFF }, off: { value: V() }, box: { value: box }, sc: { value: col(s.sun) }, hc: { value: col(s.hor) }, zc: { value: col(s.zen) }, sd: { value: V(...s.dir).normalize() }, op: { value: op }, cam: { value: V() } };
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute vec3 aC,aO,aS;uniform vec3 off,cam;uniform float box;varying vec2 u;varying float a,hh,sh;varying vec3 wd;
      void main(){vec3 c=aC+off;c.xz=mod(c.xz-cam.xz,box)-box*.5;float d=length(c.xz);vec3 w=c+aO;w.xz+=cam.xz;vec2 q=position.xy;float s=sin(aS.y),k=cos(aS.y);vec2 r=vec2(q.x*k-q.y*s,q.x*s+q.y*k)*aS.x*1.5;r.y*=.82;
      vec4 mv=viewMatrix*vec4(w,1.);mv.xy+=r;u=uv;hh=aO.y/aS.x+r.y/aS.x*.7;sh=aS.z;a=smoothstep(box*.5,box*.34,d)*smoothstep(aS.x*.5,aS.x*2.2,-mv.z);wd=w-cam;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform sampler2D m;uniform vec3 sc,hc,zc,sd;uniform float op;varying vec2 u;varying float a,hh,sh;varying vec3 wd;void main(){vec4 t=texture2D(m,u);if(t.a*a<.01)discard;
      float l=smoothstep(-.55,.75,hh+t.r*.45-.2);vec3 c=mix(mix(zc,hc,.7)*.85,sc*1.25+.08,l)*sh;float s=max(dot(normalize(wd),sd),0.);c+=sc*pow(s,10.)*(1.-t.a)*.9;gl_FragColor=vec4(mix(c,hc,smoothstep(500.,2600.,length(wd))*.55),t.a*a*op);}`
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
}
const farGround = (sky, y) => {
  const s = SKIES[sky], m = new T.Mesh(new T.CircleGeometry(16000, 48), new T.ShaderMaterial({
    uniforms: { off: { value: new T.Vector2() }, hor: { value: col(s.hor) }, sc: { value: col(s.sun) }, sd: { value: V(...s.dir).normalize() } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: NOISE + `varying vec3 w;uniform vec2 off;uniform vec3 hor,sc,sd;void main(){vec2 p=(w.xz+off)*.00045;float h=fbm(p),d=length(w.xz)/9000.;
      vec3 sea=mix(vec3(.012,.1,.19),vec3(.03,.28,.33),smoothstep(.36,.47,h));vec3 v=normalize(w-cameraPosition);vec3 n=normalize(vec3((fbm(w.xz*.05+off*.05)-.5)*.14,1.,(fbm(w.zx*.05+off.yx*.05)-.5)*.14));
      sea+=sc*pow(max(dot(reflect(v,n),sd),0.),90.)*2.2+hor*pow(1.-max(-v.y,0.),4.)*.5;float f=fbm(p*9.);vec2 c=floor((w.xz+off)/130.);float pl=h2(c);
      vec3 land=mix(vec3(.11,.2,.06),vec3(.3,.29,.12),f);land=mix(land,mix(vec3(.16,.27,.08),vec3(.42,.36,.16),pl),.55*step(.35,fbm(p*3.)));land=mix(land,vec3(.3,.26,.22),smoothstep(.62,.72,h));land=mix(land,vec3(.85),smoothstep(.72,.78,h+f*.05));
      vec3 o=mix(sea,vec3(.62,.55,.38),smoothstep(.47,.478,h));o=mix(o,land,smoothstep(.48,.49,h));gl_FragColor=vec4(mix(o,hor*.95,smoothstep(.02,1.,d)),1.);}`
  })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -5; return m;
};
// Yüksek irtifa dünyası (kabin, uçağın tepesi ve menü ortak kullanır)
const aloft = (scene, sky, { cloudY = -70, shadow = 26, groundY = -1100, size = 90, n = 80 } = {}) => {
  const s = SKIES[sky], o = { sky: makeSky(sky), clouds: new Clouds(sky, { y: cloudY, size, n }), ground: farGround(sky, groundY) };
  const es = new T.Scene(); es.add(makeSky(sky)); scene.environment = Gfx.env(es);
  scene.add(o.sky, o.ground, o.clouds.mesh);
  const L = o.sun = new T.DirectionalLight(col(s.sun), s.si); L.position.set(...s.dir).normalize().multiplyScalar(60); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); const c = L.shadow.camera; c.left = c.bottom = -shadow; c.right = c.top = shadow; c.near = 1; c.far = 140; L.shadow.normalBias = .03; L.shadow.bias = -.0004; scene.add(L, L.target);
  o.hemi = new T.HemisphereLight(...s.hemi); scene.add(o.hemi);
  o.update = (dt, cam, speed = 70) => { o.sky.material.uniforms.t.value += dt * 4; o.clouds.u.off.value.z += speed * dt; o.clouds.u.cam.value.copy(cam.getWorldPosition(V())); o.ground.material.uniforms.off.value.y -= speed * dt * 1.5; };
  return o;
};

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
  k: {}, hit: {}, dx: 0, dy: 0, fire: false, fireHit: false, jx: 0, jy: 0, lockOff: false, edge: 0,
  init() {
    const game = e => G.mode && !G.paused;
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; if (/INPUT|SELECT/.test(e.target.tagName)) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); UI.esc(); return; }
      if (!game()) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (!this.k[e.code]) this.hit[e.code] = true; this.k[e.code] = true;
    });
    addEventListener('keyup', e => { this.k[e.code] = false; }); addEventListener('blur', () => this.clear());
    const v = $('view'); v.addEventListener('contextmenu', e => e.preventDefault());
    v.addEventListener('mousedown', e => { if (TOUCH || !game()) return; if (G.mode.look && !document.pointerLockElement && !this.lockOff) { this.lock(); return; } if (e.button === 0) { this.fire = this.fireHit = true; } });
    addEventListener('mouseup', () => { if (!TOUCH) this.fire = false; });
    addEventListener('mousemove', e => { if (TOUCH || !game() || !G.mode.look) return; if (document.pointerLockElement || this.lockOff) { this.dx += clamp(e.movementX, -200, 200); this.dy += clamp(e.movementY, -200, 200); } const x = e.clientX / innerWidth; this.edge = this.lockOff && !document.pointerLockElement ? (x < .05 ? -1 : x > .95 ? 1 : 0) : 0; });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) { this.everLocked = true; if (G.paused) { this.free(); return; } } if (!document.pointerLockElement && G.mode && G.mode.look && !G.paused && !this.freeing) UI.pause(); this.freeing = false; });
    document.addEventListener('pointerlockerror', () => { if (!this.everLocked && ++this.fails > 1) this.lockOff = true; });
    // dokunmatik: sol yarı hareket, sağ yarı bakış
    const ids = {}; v.addEventListener('touchstart', e => { e.preventDefault(); if (!game()) return; for (const t of e.changedTouches) { const L = t.clientX < innerWidth * .45 && G.mode.stick; ids[t.identifier] = { L, x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY }; if (L) { const s = $('stick'); s.style.left = t.clientX + 'px'; s.style.top = t.clientY + 'px'; s.hidden = false; } else G.mode.tap && G.mode.tap(t.clientX, t.clientY); } }, { passive: false });
    v.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const d = ids[t.identifier]; if (!d) continue; if (d.L) { const x = t.clientX - d.x0, y = t.clientY - d.y0, l = Math.max(52, Math.hypot(x, y)); this.jx = x / l; this.jy = y / l; $('knob').style.transform = `translate(${this.jx * 42}px,${this.jy * 42}px)`; } else { this.dx += (t.clientX - d.x) * 2.3; this.dy += (t.clientY - d.y) * 2.3; } d.x = t.clientX; d.y = t.clientY; } }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { const d = ids[t.identifier]; if (d && d.L) { this.jx = this.jy = 0; $('stick').hidden = true; $('knob').style.transform = ''; } delete ids[t.identifier]; } }; v.addEventListener('touchend', end); v.addEventListener('touchcancel', end);
  },
  lock() { if (TOUCH || this.lockOff) return; try { const p = $('view').requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { this.lockOff = true; } },
  fails: 0,
  free() { if (document.pointerLockElement) { this.freeing = true; document.exitPointerLock(); } },
  clear() { this.k = {}; this.hit = {}; this.fire = this.fireHit = false; this.dx = this.dy = this.jx = this.jy = 0; },
  frame() { this.hit = {}; this.fireHit = false; this.dx = this.dy = 0; },
  get x() { return clamp((this.k.KeyD || this.k.ArrowRight ? 1 : 0) - (this.k.KeyA || this.k.ArrowLeft ? 1 : 0) + this.jx, -1, 1); },
  get y() { return clamp((this.k.KeyS || this.k.ArrowDown ? 1 : 0) - (this.k.KeyW || this.k.ArrowUp ? 1 : 0) + this.jy, -1, 1); }
};
class Look { constructor(cam) { this.cam = cam; this.yaw = 0; this.pitch = 0; cam.rotation.order = 'YXZ'; } update(dt, k = 1) { this.yaw -= In.dx * .0022 * k + In.edge * dt * 1.8; this.pitch = clamp(this.pitch - In.dy * .0022 * k, -1.4, 1.45); this.cam.rotation.y = this.yaw; this.cam.rotation.x = this.pitch; } }

/* ---------- Ses (hepsi kodla üretilir) ---------- */
const Snd = {
  init() { if (this.c) { this.c.resume(); return; } try { const c = this.c = new (window.AudioContext || webkitAudioContext)(); this.o = c.createGain(); this.o.gain.value = G.save.set.vol; const k = c.createDynamicsCompressor(); this.o.connect(k); k.connect(c.destination);
    const b = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource(); n.buffer = b; n.loop = true; this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 300; this.eg = c.createGain(); this.eg.gain.value = 0; n.connect(this.ef); this.ef.connect(this.eg); this.eg.connect(this.o); n.start(); const w = this.ew = c.createOscillator(); w.type = 'sawtooth'; w.frequency.value = 70; this.wg = c.createGain(); this.wg.gain.value = 0; const wf = c.createBiquadFilter(); wf.frequency.value = 400; w.connect(wf); wf.connect(this.wg); this.wg.connect(this.o); w.start(); } catch (e) { this.c = null; } },
  vol(v) { G.save.set.vol = v; G.store(); if (this.c) this.o.gain.value = v; },
  engine(v, f = 300, whine = 0, wf = 70) { if (!this.c) return; const t = this.c.currentTime; this.eg.gain.setTargetAtTime(v, t, .2); this.ef.frequency.setTargetAtTime(f, t, .2); this.wg.gain.setTargetAtTime(whine, t, .2); this.ew.frequency.setTargetAtTime(wf, t, .2); },
  tone(f, d, { type = 'sine', v = .2, to, at = 0 } = {}) { if (!this.c) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(this.o); o.start(t); o.stop(t + d + .05); },
  noise(d, { v = .3, f = 1000, type = 'lowpass', to, q = .7, at = 0 } = {}) { if (!this.c) return; const c = this.c, t = c.currentTime + at, n = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.nb; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f, t); if (to) F.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(F); F.connect(g); g.connect(this.o); n.start(t, rnd(1.5)); n.stop(t + d + .05); },
  slap() { this.noise(.09, { v: 1.1, f: 2400, type: 'bandpass', q: .6 }); this.noise(.2, { v: .5, f: 900, to: 200 }); this.tone(230, .09, { v: .4, to: 90 }); },
  shot(k) { if (k === 'roket') { this.noise(1.1, { v: .7, f: 1800, to: 200 }); this.tone(120, .4, { v: .5, to: 40 }); return; } const [f, d, v] = { glock: [2600, .16, .5], mp5: [3000, .1, .36], ak47: [1700, .2, .6], minigun: [2200, .08, .34] }[k]; this.noise(d, { v, f, to: 250 }); this.tone(170, d * .8, { type: 'square', v: v * .35, to: 45 }); },
  boom(v = .9) { this.noise(1.6, { v, f: 900, to: 50 }); this.tone(90, .9, { v: v * .7, to: 25 }); },
  cash() { this.tone(1318, .1, { v: .12, type: 'triangle' }); this.tone(1976, .28, { v: .12, type: 'triangle', at: .07 }); }, wrong() { this.tone(210, .28, { type: 'sawtooth', v: .1, to: 120 }); }, ding() { this.tone(784, .7, { v: .13 }); this.tone(587, .9, { v: .13, at: .35 }); }, click() { this.tone(660, .05, { type: 'triangle', v: .1 }); }, beep() { this.tone(980, .12, { type: 'square', v: .05 }); }, ring() { [880, 1108, 1318].forEach((f, i) => this.tone(f, .3, { v: .12, at: i * .07 })); }, reload() { this.noise(.05, { v: .25, f: 3000, type: 'highpass' }); this.noise(.06, { v: .3, f: 2000, type: 'highpass', at: .22 }); }, hit() { this.tone(1500, .04, { type: 'square', v: .05 }); }, ouch() { this.noise(.12, { v: .5, f: 500 }); },
  // Küçük kemancının çaldığı parça: Neşeye Övgü (Beethoven, kamu malı)
  violin(v, dt) { if (!this.c) return; this.vt = (this.vt || 0) - dt; if (this.vt > 0) return; const N = [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2, 4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 2, 0, 0], D = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, .5, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, .5, 3], i = this.vi = ((this.vi ?? -1) + 1) % N.length, d = D[i] * .36; this.vt = d; if (v < .01) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), F = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 440 * 2 ** ((N[i] + 2) / 12); l.frequency.value = 5.6; lg.gain.value = 4; l.connect(lg); lg.connect(o.frequency); F.frequency.value = 2300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d + .05); o.connect(F); F.connect(g); g.connect(this.o); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1); },
  // ---- Konuşma: cihazdaki Türkçe seslerden erkek ve en doğal olanı seçer ----
  MALE: /tolga|ahmet|\bcem\b|erkek|\bmale\b/i, FEMALE: /emel|yelda|filiz|seda|kad[ıi]n|female/i,
  voices() { try { return speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang)); } catch (e) { return []; } },
  voice(fem) { // kalite: "Natural/Online/Enhanced" sesler çok daha akıcı
    const L = this.voices(), mine = !fem && L.find(v => v.name === G.save.set.vn); if (mine) return mine;
    const sc = v => (this.MALE.test(v.name) ? (fem ? -100 : 100) : this.FEMALE.test(v.name) ? (fem ? 100 : -100) : 0) + (/natural|neural|online|premium|enhanced|geli[sş]mi[sş]/i.test(v.name) ? 30 : 0) + (v.default ? 1 : 0);
    return L.sort((a, b) => sc(b) - sc(a))[0];
  },
  // ekrandaki yazıyı rahat okunur hale getirir (bağırışlar harf harf okunmasın, kısaltmalar söylensin)
  spoken(t) { if (t === t.toLocaleUpperCase('tr')) { t = t.toLocaleLowerCase('tr'); t = t[0].toLocaleUpperCase('tr') + t.slice(1); } return t.replace(/F-16[’']?/g, 'F on altı').replace(/Glock/g, 'Glok').replace(/Minigun/g, 'Minigan').replace(/[“”]/g, '').replace(/’/g, "'").replace(/…\s*$/, '.').replace(/…/g, ',').replace(/\?!/g, '?').replace(/([!?])\1+/g, '$1').trim(); },
  get talking() { return !!this.ut && performance.now() < this.utEnd; },
  hush() { clearTimeout(this.utT); if (this.ut) { const w = this.ut.who; this.ut = null; if (w) w.talk = 0; } try { speechSynthesis.cancel(); } catch (e) { } },
  // who: konuşan kişi; now: oyuncuya verilen cevap, süren sohbeti keser
  say(txt, { who, pitch = 1, now = false, near = 1 } = {}) {
    if (!G.save.set.voice || !window.speechSynthesis) return false; if (this.talking && !now) return false;
    try {
      const fem = !!(who && who.femVoice), v = this.voice(fem); if (!v) return false; const was = this.talking || speechSynthesis.speaking; this.hush();
      const u = new SpeechSynthesisUtterance(this.spoken(txt)); u.voice = v; u.lang = v.lang; u.rate = 1.04; u.volume = clamp(G.save.set.vol * 1.3 * near, 0, 1);
      // erkek ses yoksa eldeki ses kalınlaştırılır
      u.pitch = fem ? pitch : this.MALE.test(v.name) || (v.name === G.save.set.vn && !this.FEMALE.test(v.name)) ? pitch : pitch * .62;
      const me = this.ut = { u, who }, done = () => { if (this.ut === me) { this.ut = null; if (who) who.talk = 0; } }; this.utEnd = performance.now() + 2500 + txt.length * 130;
      u.onstart = () => { if (this.ut === me && who) who.talk = 20; }; u.onend = u.onerror = done; this.utT = setTimeout(() => speechSynthesis.speak(u), was ? 70 : 0); return true;
    } catch (e) { return false; }
  }
};

/* ---------- Arayüz ---------- */
const UI = {
  bubbles: [],
  money() { document.querySelectorAll('.money').forEach(e => e.textContent = G.save.money.toLocaleString('tr-TR') + ' ₺'); },
  toast(t, c = '') { const d = document.createElement('div'); d.className = 'toast ' + c; d.textContent = t; const b = $('toasts'); b.append(d); while (b.children.length > 3) b.firstChild.remove(); setTimeout(() => d.remove(), 3200); },
  info(t) { if ($('info').textContent !== t) $('info').textContent = t; $('info').hidden = !t; },
  prompt(t, key = 'E') { const p = $('prompt'); p.hidden = !t; if (t && p.dataset.t !== key + t) { p.dataset.t = key + t; p.innerHTML = (TOUCH ? '' : '<kbd>' + esc(key) + '</kbd>') + esc(t); } },
  // 3B noktaya bağlı konuşma balonu
  say(obj, txt, { t = 3.4, c = '', pitch, dy = .42, key, who, now, near } = {}) { if (key) this.unsay(key); const d = document.createElement('div'); d.className = 'bub ' + c; d.textContent = txt; $('bubs').append(d); this.bubbles.push({ d, obj, t, dy, key }); const s = this.bubbles.filter(b => !b.key); if (s.length > 4) this.drop(s[0]); if (pitch && Snd.say(txt, { who, pitch, now, near }) && !key) this.bubbles.at(-1).t = Math.max(t, 1.6 + txt.length * .085); },
  unsay(key) { this.bubbles.filter(b => b.key === key).forEach(b => this.drop(b)); }, drop(b) { b.d.remove(); this.bubbles.splice(this.bubbles.indexOf(b), 1); }, clearBubs() { [...this.bubbles].forEach(b => this.drop(b)); },
  tickBubs(dt, cam) { const v = V(), W = innerWidth, H = innerHeight; for (const b of [...this.bubbles]) { b.t -= dt; if (b.t <= 0) { this.drop(b); continue; } b.obj.getWorldPosition(v); v.y += b.dy; const ds = v.distanceTo(cam.position); v.project(cam); const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 && ds < (b.far || 9); b.d.style.visibility = on ? '' : 'hidden'; if (on) { const k = clamp(1.25 - ds * .09, .6, 1); b.d.style.transform = `translate(${clamp((v.x * .5 + .5) * W, 90, W - 90)}px,${clamp((-v.y * .5 + .5) * H, 110, H - 60)}px) translate(-50%,-100%) scale(${k})`; b.d.style.zIndex = Math.round(100 - ds * 5); } } },
  modal(html, btns, cls = '') { In.free(); In.clear(); G.paused = true; const m = $('modal'), c = $('card'); c.className = cls; c.innerHTML = html + '<div class="row">' + btns.map((b, i) => `<button class="${b.c || ''}" data-i="${i}">${esc(b.t)}</button>`).join('') + '</div>'; m.hidden = false; c.scrollTop = 0; this.btns = btns; c.querySelectorAll('.row button[data-i]').forEach(e => e.onclick = () => { Snd.click(); const b = btns[+e.dataset.i]; if (!b.stay) this.close(); b.f && b.f(); }); const f = c.querySelector('.row button'); f && f.focus({ preventScroll: true }); },
  close(resume = true) { $('modal').hidden = true; if (resume && G.mode && G.mode !== G.modes.menu) { G.paused = false; if (G.mode.look) In.lock(); } },
  esc() { if (!$('modal').hidden) { const b = this.btns && this.btns.find(b => b.esc); if (b) { this.close(); b.f && b.f(); } return; } if (G.mode && G.mode !== G.modes.menu) this.pause(); },
  pause() { if (G.paused) return; Snd.hush(); this.modal('<h2>Mola</h2>' + this.settings(), [{ t: 'Devam et', c: 'main', esc: 1 }, { t: 'Nasıl oynanır', f: () => UI.help() }, { t: 'Ana menü', f: () => Game.go('menu') }]); this.bind(); },
  settings() { return `<div class="set"><span>Grafik</span><div class="seg" id="sq">${Gfx.names.map((n, i) => `<button data-q="${i}" aria-pressed="${Gfx.q === i}">${n}</button>`).join('')}</div><label for="sv">Ses</label><input id="sv" type="range" min="0" max="1" step=".05" value="${G.save.set.vol}"><label for="st">Yolcular sesli konuşsun</label><input id="st" type="checkbox" ${G.save.set.voice ? 'checked' : ''}><label for="sn">Yolcu sesi</label>${Snd.voices().length ? `<div class="vo"><select id="sn"><option value="">Otomatik (erkek)</option>${Snd.voices().map(v => `<option ${v.name === G.save.set.vn ? 'selected' : ''} value="${esc(v.name)}">${esc(v.name)}</option>`).join('')}</select><button id="sd">Dinle</button></div>` : '<span id="sn">Bu cihazda Türkçe ses bulunamadı, balonlar yazıyla çıkar.</span>'}</div>`; },
  bind() { document.querySelectorAll('#sq button').forEach(b => b.onclick = () => { Gfx.set(+b.dataset.q, true); document.querySelectorAll('#sq button').forEach(x => x.setAttribute('aria-pressed', x === b)); }); $('sv').oninput = e => Snd.vol(+e.target.value); $('st').onchange = e => { G.save.set.voice = e.target.checked ? 1 : 0; G.store(); if (!e.target.checked) Snd.hush(); }; if ($('sd')) { const play = () => Snd.say('Merhaba, ben yolcunuz. Bir çay alabilir miyim?', { now: true, pitch: .96 }); $('sn').onchange = e => { G.save.set.vn = e.target.value; G.store(); play(); }; $('sd').onclick = play; } },
  help() { const m = G.mode; UI.modal('<h2>' + esc(m.title) + '</h2><ul class="keys">' + (TOUCH ? m.helpT : m.help).map(([k, t]) => `<li><b>${esc(k)}</b><span>${esc(t)}</span></li>`).join('') + '</ul>', [{ t: 'Tamam', c: 'main', esc: 1 }]); },
  // dokunmatik düğmeler tuş gibi davranır
  touch(list) { const p = $('pad'); p.innerHTML = ''; if (!TOUCH) return; list.forEach(([code, t, c]) => { const b = document.createElement('button'); b.textContent = t; b.className = c || ''; const dn = e => { e.preventDefault(); if (G.paused) return; if (code === 'FIRE') In.fire = In.fireHit = true; else { In.hit[code] = true; In.k[code] = true; } }, up = e => { e.preventDefault(); if (code === 'FIRE') In.fire = false; else In.k[code] = false; }; b.addEventListener('touchstart', dn, { passive: false }); b.addEventListener('touchend', up); b.addEventListener('touchcancel', up); p.append(b); }); }
};
