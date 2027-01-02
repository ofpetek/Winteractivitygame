'use strict';
// Zombiler: kodla kurulan gövdeler, ekran kartında oynatılan yürüyüş, yol bulma, saldırı ve dev zombi.
const ZT = {
  yuruyen: { hp: 60, sp: [1.5, 2.5], dmg: 9, r: .34, sc: [.95, 1.08], pitch: 1 },
  kadin: { hp: 52, sp: [1.9, 2.9], dmg: 8, r: .32, sc: [.92, 1], pitch: 1.5 },
  kosucu: { hp: 42, sp: [4.5, 5.5], dmg: 7, r: .32, sc: [.95, 1.02], pitch: 1.3 },
  sisko: { hp: 270, sp: [1.3, 1.7], dmg: 18, r: .5, sc: [1.08, 1.18], pitch: .7 },
  dev: { hp: 2600, sp: [3, 3], dmg: 34, r: .42, sc: [2.9, 2.9], pitch: .45 }
};
const PIV = `const vec3 HIP=vec3(.1,.92,0.),KNEE=vec3(.1,.5,0.),SHO=vec3(.215,1.42,0.),ELB=vec3(.24,1.13,0.);
attribute vec3 aP;attribute vec4 iA,iB;attribute vec3 iC;varying vec3 vZ;varying float vFl;
void rx(inout vec3 p,inout vec3 n,vec3 o,float a){float s=sin(a),c=cos(a);p-=o;p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);p+=o;n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
void rz(inout vec3 p,inout vec3 n,vec3 o,float a){float s=sin(a),c=cos(a);p-=o;p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);p+=o;n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);}
void pose(inout vec3 p,inout vec3 n){float k=floor(aP.x+.5),ph=iA.x,w=iA.y,at=iA.z,sd=iA.w,ch=iB.z;
 if(k>=6.){float s=k<7.5?-1.:1.;vec3 m=vec3(s,1.,1.);float a=ph+(s>0.?3.1416:0.);if(mod(k,2.)>.5)rx(p,n,KNEE*m,-(.15+.75*max(0.,sin(a-1.1)))*w-.06);rx(p,n,HIP*m,sin(a)*.55*w+.03);}
 else{if(k==1.){if(iB.y>.5)p=vec3(0.,1.5,0.)+(p-vec3(0.,1.5,0.))*.02;rz(p,n,vec3(0.,1.5,0.),sin(ph*.5+sd*9.)*.13+(sd-.5)*.5);rx(p,n,vec3(0.,1.5,0.),.14+sin(ph*.9)*.06+at*.2);}
  if(k>=2.){float s=k<3.5?-1.:1.;vec3 m=vec3(s,1.,1.);float up=mix(.12+sin(ph+(s>0.?0.:3.14))*.3*w,1.25+sin(ph*.7+s+sd*6.)*.13+(sd-.5)*s*.5,ch);up+=at*(s>0.?.75:.55)-sin(at*3.1416)*.2;
   if(mod(k,2.)>.5)rx(p,n,ELB*m,.28+.35*ch*(.5+.5*sin(ph*.6+s))-at*.1);rx(p,n,SHO*m,up);rz(p,n,SHO*m,s*(.1+.12*iB.w));}
  rx(p,n,vec3(0.,.95,0.),-(.1+.16*ch+.22*at));rz(p,n,vec3(0.,.95,0.),sin(ph)*.06*w);}
 p.y+=abs(cos(ph))*.045*w;}`;
const ZMAT = (() => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .74, envMapIntensity: .6 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PIV).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal;vec3 zp=position;pose(zp,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=zp;vFl=iB.x;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor=mix(vColor,vColor*iC*1.5,step(.5,aP.z)*step(aP.z,1.5));vColor=mix(vColor,vColor*(iC.zxy*.55+.1),step(1.5,aP.z));vZ=vec3(aP.y,position.x+iA.w*20.,position.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vZ;varying float vFl;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      if(vZ.x<.5){float g=vn(vZ.yz*9.)*.6+vn(vZ.yz*27.)*.4;diffuseColor.rgb*=.62+.62*g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.012,.01),smoothstep(.63,.74,vn(vZ.yz*5.+7.)*.7+g*.3)*.85);}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor*step(.5,vZ.x)*3.5+vec3(.9,.25,.15)*vFl;');
  }; return m;
})();
const ZDEP = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); ZDEP.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PIV).replace('#include <begin_vertex>', 'vec3 zn=vec3(0.,1.,0.);vec3 transformed=position;pose(transformed,zn);'); };

// Gövde: o.fat kalınlık, o.lo uzaktaki sade hali
const zGeo = (kind, lo) => {
  const P = [], part = (k, cloth = 0, glow = 0) => { const B = new Builder(); P.push({ k, cloth, glow, B }); return B; }, N = lo ? 8 : 16, S = lo ? SPHL : new T.SphereGeometry(1, 10, 7), cy = (a, b, h, n) => cyl(a, b, h, lo ? 6 : n || 12);
  const f = { yuruyen: 1, kadin: .88, kosucu: .84, sisko: 1.5, dev: 1.22 }[kind], big = kind === 'dev', skin = { yuruyen: '#8d9a78', kadin: '#9a9f8a', kosucu: '#8a8f83', sisko: '#8f9a62', dev: '#76805f' }[kind], sk2 = new T.Color(skin).multiplyScalar(.72), sore = '#5d1c18', bone = '#cfc4a2';
  const limb = (B, a, b, r1, r2, c) => { const A = V(...a), E = V(...b), d = E.clone().sub(A), L = d.length(); B.addM(new T.CylinderGeometry(r2, r1, L, lo ? 6 : 10, 1, true), c, new T.Matrix4().compose(A.clone().lerp(E, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); B.add(S, c, a, [0, 0, 0], r1); B.add(S, c, b, [0, 0, 0], r2); };
  /* gövde */
  const belly = kind === 'sisko' ? [[.84, .22, .17], [.95, .29, .25, 0, -.04], [1.08, .31, .28, 0, -.07], [1.22, .27, .22, 0, -.03], [1.36, .22, .15], [1.46, .13, .1], [1.5, .07, .07]] : [[.86, .155 * f, .115 * f], [.95, .165 * f, .12 * f], [1.06, .145 * f, .105 * f], [1.2, .175 * f, .125 * f, 0, .012], [1.34, .195 * f, .125 * f, 0, .02], [1.43, .165 * f, .095 * f, 0, .015], [1.49, .075, .07, 0, .01]];
  const tor = part(0, big ? 0 : 1); tor.add(body(belly, N), big ? skin : kind === 'sisko' ? '#b9b3a2' : '#a9a9a9', [0, 0, 0]);
  const t0 = part(0); t0.add(body([[1.45, .06, .062, 0, .005], [1.52, .052, .055, 0, -.005], [1.58, .05, .05, 0, -.01]], lo ? 6 : 12), skin, [0, 0, 0]);
  if (!lo) { // yırtık gömlekten görünen kaburgalar ve yara
    const z = kind === 'sisko' ? -.3 : -.118 * f; t0.add(S, sore, [.07, kind === 'sisko' ? 1.1 : 1.24, z + .035], [0, 0, 0], [.075 * f, .11, .05]); for (let i = 0; i < 4; i++) t0.add(new T.TorusGeometry(.055 * f, .0075, 6, 12, 2.4), bone, [.07, (kind === 'sisko' ? 1.04 : 1.18) + i * .036, z + .012], [H2, 0, .35], [1, 1, 1]);
    if (kind !== 'kosucu' && !big) { t0.add(rbox(.06, .035, .04, .01), '#555', [-.06, 1.455, -.07], [.5, .5, .3]); t0.add(rbox(.06, .035, .04, .01), '#555', [.06, 1.455, -.07], [.5, -.5, -.3]); }
    if (kind === 'yuruyen') { tor.add(rbox(.04, .3, .012, .004), '#4a1512', [-.02, 1.28, -.125], [.06, 0, .2]); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; tor.add(new T.ConeGeometry(.035, .1, 4), '#8a8a8a', [Math.cos(a) * .15 * f, .845, Math.sin(a) * .11 * f], [Math.PI, 0, 0]); }
  }
  if (kind === 'kosucu') tor.add(S, '#8b8b8b', [0, 1.49, .05], [0, 0, 0], [.13, .09, .1]);
  if (big) { for (let i = 0; i < 6; i++) t0.add(new T.ConeGeometry(.035, .2 - Math.abs(i - 3) * .03, lo ? 5 : 8), bone, [(i % 2 - .5) * .1, 1.02 + i * .085, .13], [1.9, 0, 0]); for (const s of [-1, 1]) { t0.add(S, skin, [s * .17, 1.43, .02], [0, 0, 0], [.12, .1, .11]); t0.add(S, sk2, [s * .09, 1.3, -.1], [0, 0, 0], [.1, .08, .06]); } for (let i = 0; i < 3; i++) for (const s of [-1, 1]) t0.add(S, sk2, [s * .05, 1.16 - i * .075, -.11], [0, 0, 0], [.045, .034, .035]); }
  /* kafa */
  const H = part(1), hs = big ? .9 : 1, hy = 1.655; H.add(loft([[1.53, .045, .05, -.02], [1.56, .066, .078, -.03], [1.6, .078, .096, -.018], [1.65, .087, .108, 0], [1.7, .09, .112, .006], [1.75, .078, .096, .008], [1.785, .045, .058, .01], [1.795, .012, .016, .01]].map(([y, a, b, c]) => Array.from({ length: N }, (_, i) => { const t = i / N * 6.28318; return [Math.cos(t) * a * hs, y, c + Math.sin(t) * b * hs]; }))), skin, [0, 0, 0]);
  for (const s of [-1, 1]) { H.add(S, '#1a100d', [s * .035, hy + .018, -.093 * hs], [0, 0, 0], [.022, .018, .014]); if (!lo) { H.add(S, sk2, [s * .036, hy + .042, -.093 * hs], [0, 0, s * -.35], [.028, .009, .014]); H.add(S, skin, [s * .089 * hs, hy - .005, .005], [0, 0, 0], [.014, .03, .02]); H.add(S, sk2, [s * .047, hy - .035, -.082 * hs], [0, 0, 0], [.022, .014, .014]); } }
  const E = part(1, 0, 1); for (const s of [-1, 1]) E.add(S, big ? '#ff3a1c' : kind === 'kosucu' ? '#ff9a2a' : '#ffe08a', [s * .035, hy + .018, -.106 * hs], [0, 0, 0], big ? .0125 : .0095);
  H.add(S, '#1c0b09', [0, hy - .074, -.09 * hs], [0, 0, 0], [.037, .027, .024]); if (!lo) { for (let i = 0; i < 6; i++) for (const e of [0, 1]) H.add(BOX, bone, [(i - 2.5) * .0105, hy - .058 - e * .032, -.109 * hs + Math.abs(i - 2.5) * .003], [0, 0, rnd(-.2, .2)], [.0075, .014, .006]); H.add(new T.ConeGeometry(.014, .034, 6), sk2, [0, hy - .018, -.111 * hs], [-.3, 0, 0]); H.add(S, sore, [.055, hy - .06, -.07], [0, 0, 0], [.03, .035, .03]); H.add(S, sore, [-.045, hy + .09, -.06], [0, 0, 0], [.03, .022, .03]); }
  const hair = { yuruyen: '#2b211a', kadin: '#4b3320', sisko: '#3a332c' }[kind]; if (hair) { H.add(S, hair, [.008, hy + .065, .022], [0, 0, 0], [.088, .078, .1]); if (kind === 'kadin') for (let i = 0; i < (lo ? 4 : 9); i++) { const a = -.1 + i / (lo ? 3 : 8) * 3.34; H.addM(new T.ConeGeometry(.034, .3 + (i % 3) * .05, 5), hair, new T.Matrix4().compose(V(Math.cos(a) * .078, hy - .05 - (i % 3) * .02, .015 + Math.sin(a) * .09), new T.Quaternion().setFromEuler(new T.Euler(Math.PI, 0, 0)), V(1, 1, 1))); } }
  if (kind === 'kosucu') { const K = part(1, 1); K.add(S, '#8b8b8b', [0, hy + .02, .035], [0, 0, 0], [.112, .135, .112]); }
  /* kollar */
  for (const s of [-1, 1]) {
    const k = s < 0 ? 2 : 4, af = big ? 1.75 : Math.min(f, 1.25), x = s * .215, x2 = s * .24, up = part(k, big ? 0 : 1); limb(up, [x, 1.42, 0], [x2, 1.13, 0], .058 * af, .044 * af, big ? skin : '#a9a9a9');
    const fo = part(k + 1); if (s > 0 && !big && kind !== 'kosucu') { limb(fo, [x2, 1.13, 0], [x2, .88, 0], .036 * af, .026 * af, skin); } else { const c = part(k + 1, big ? 0 : 1); limb(c, [x2, 1.13, 0], [x2, .96, 0], .044 * af, .04 * af, big ? skin : '#999999'); limb(fo, [x2, .97, 0], [x2, .88, 0], .034 * af, .026 * af, skin); }
    fo.add(S, sk2, [x2, .835, 0], [0, 0, 0], [.022 * af, .05 * af, .042 * af]); for (let i = 0; i < (lo ? 2 : 4); i++) { const z = (i - 1.5) * .02 * af; limb(fo, [x2, .8, z], [x2 - s * .012, .745, z * 1.5], .0095 * af, .008 * af, sk2); if (!lo) limb(fo, [x2 - s * .012, .745, z * 1.5], [x2 - s * .035, .705, z * 1.6], .008 * af, .0035 * af, '#3a3a2c'); } if (!lo) { limb(fo, [x2 - s * .01, .85, -.035 * af], [x2 - s * .025, .79, -.065 * af], .011 * af, .006 * af, sk2); fo.add(S, sore, [x2 + s * .02, 1, .012], [0, 0, 0], [.025 * af, .06, .026 * af]); }
  }
  /* bacaklar */
  for (const s of [-1, 1]) {
    const k = s < 0 ? 6 : 8, lf = big ? 1.45 : Math.min(f, 1.3), x = s * .1, sk = kind === 'kadin'; const th = part(k, 2); limb(th, [x, .92, 0], [x, .5, 0], .088 * lf, .06 * lf, '#8f8f8f');
    const sh = part(k + 1, sk || big ? 0 : 2); limb(sh, [x, .5, 0], [x, s > 0 && !lo ? .2 : .11, .01], .058 * lf, .046 * lf, sk || big ? skin : '#858585'); const fo = part(k + 1); if (s > 0) limb(fo, [x, .24, .01], [x, .09, .01], .036 * lf, .032 * lf, skin);
    if (big || (s > 0 && kind === 'yuruyen')) { fo.add(S, sk2, [x, .045, -.05], [0, 0, 0], [.05 * lf, .045, .125 * lf]); } else fo.add(lo ? BOX : rbox(.1, .09, .27, .035, 2), kind === 'kadin' ? '#4a2622' : '#1f1b18', [x, .05, -.045], [0, 0, 0], lo ? [.1, .09, .27] : 1);
  }
  if (kind === 'kadin') { const K = part(0, 2); K.add(body([[.6, .2, .17], [.75, .18, .14], [.92, .15, .115]], N), '#9a9a9a', [0, 0, 0]); }
  const g = new T.BufferGeometry(), A = { p: [], n: [], c: [], a: [], i: [] }; for (const q of P) for (const m in q.B.b) { const b = q.B.b[m], o = A.p.length / 3; for (const v of b.p) A.p.push(v); for (const v of b.n) A.n.push(v); for (const v of b.c) A.c.push(v); for (const v of b.i) A.i.push(v + o); for (let i = 0; i < b.p.length / 3; i++) A.a.push(q.k, q.glow, q.cloth); }
  g.setAttribute('position', new T.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(A.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(A.c, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(A.a, 3)); g.setIndex(A.i); return g;
};

const Z = {
  all: [], meshes: {}, CAP: 170,
  build(scene) {
    for (const k in ZT) { this.meshes[k] = [0, 1].map(lo => { const g = zGeo(k, lo), n = k === 'dev' ? 6 : this.CAP, m = new T.InstancedMesh(g, ZMAT, n); for (const [a, s] of [['iA', 4], ['iB', 4], ['iC', 3]]) { const b = new T.InstancedBufferAttribute(new Float32Array(n * s), s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(a, b); } m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.customDepthMaterial = ZDEP; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; }); }
  },
  get max() { return TOUCH ? 62 : Gfx.q === 0 ? 85 : 135; },
  spawn(kind, x, z, o = {}) {
    const t = ZT[kind], D = [.75, 1, 1.3][G.save.set.diff], n = G.run ? G.run.day : 1; const e = { kind, t, x, z, y: -1.9 * (o.rise ? 1 : 0), rise: o.rise ? 1 : 0, yaw: rnd(6.28), sc: rnd(...t.sc), hp: t.hp * D * (kind === 'dev' ? 1 + (n - 1) * .22 : 1 + Math.min(1.2, (n - 1) * .07)), sp: rnd(...t.sp) * (kind === 'dev' ? 1 : Math.min(1.35, 1 + (n - 1) * .035)) * (G.save.set.diff === 0 ? .85 : 1), ph: rnd(6.28), seed: Math.random(), w: 0, at: 0, ch: 0, cd: rnd(.5), fl: 0, head: 0, agg: !!o.agg, dx: 0, dz: 0, kx: 0, kz: 0, think: rnd(.2), dead: 0, gr: rnd(1, 9), c: pick([[.5, .18, .15], [.2, .3, .42], [.55, .5, .4], [.24, .32, .22], [.42, .36, .2], [.3, .3, .32], [.4, .24, .36], [.62, .6, .55]]), wx: 0, wz: 0, wt: 0, sl: 0, th: rnd(3, 6) };
    e.max = e.hp; this.all.push(e); return e;
  },
  // oyuncunun görmediği, yolu açık bir yer bulur
  place(min, max, big, hide = true) {
    const p = Player.pos; for (let i = 0; i < 60; i++) { const a = rnd(6.283), d = rnd(min, max), x = clamp(p.x + Math.cos(a) * d, -126, 126), z = clamp(p.z + Math.sin(a) * d, -126, 126); if (!Col.free(x, z, big) || !Col.free(x, z, true)) continue; const c = Col.cell(x, z); if (Flow.d[c] > 400 || Math.hypot(x - p.x, z - p.z) < min * .8) continue; if (hide && i < 45) { const f = (x - p.x) * -Math.sin(Player.yaw) + (z - p.z) * -Math.cos(Player.yaw); if (f > 0 && Col.clear(p.x, p.z, x, z)) continue; } return [x, z]; } return null;
  },
  alive() { let n = 0; for (const e of this.all) if (!e.dead) n++; return n; },
  noise(x, z, r) { for (const e of this.all) if (!e.agg && Math.hypot(e.x - x, e.z - z) < r) { e.agg = true; } },
  // Kurşun ışını zombilere değiyor mu
  ray(o, d, max, out = []) {
    for (const e of this.all) { if (e.dead) continue; const s = e.sc, rx = o.x - e.x, rz = o.z - e.z, r = e.t.r * s, fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw), hl = (.1 + e.ch * .14) * s;
      // kafa küresi
      const hx = o.x - e.x - fx * hl, hy = o.y - e.y - 1.65 * s, hz = o.z - e.z - fz * hl, b = hx * d.x + hy * d.y + hz * d.z, hr = (e.kind === 'dev' ? .15 : .185) * s, c = hx * hx + hy * hy + hz * hz - hr * hr, q = b * b - c; if (q > 0 && !e.head) { const t = -b - Math.sqrt(q); if (t > 0 && t < max) { out.push({ e, t, head: true }); continue; } }
      const A = d.x * d.x + d.z * d.z, B = rx * d.x + rz * d.z, C = rx * rx + rz * rz - r * r, Q = B * B - A * C; if (Q > 0 && A > 1e-6) { const t = (-B - Math.sqrt(Q)) / A, y = o.y + d.y * t - e.y; if (t > 0 && t < max && y > 0 && y < 1.55 * s) out.push({ e, t, head: false }); } }
    return out.sort((a, b) => a.t - b.t);
  },
  pan(e) { const dx = e.x - Player.pos.x, dz = e.z - Player.pos.z, d = Math.hypot(dx, dz) || 1; return clamp((dx * Math.cos(Player.yaw) - dz * Math.sin(Player.yaw)) / d, -1, 1) * .8; },
  hurt(e, dmg, dir, o = {}) {
    if (e.dead) return; e.hp -= dmg; e.fl = .5; e.agg = true; const k = (o.push || 1.2) / (e.kind === 'dev' ? 14 : e.kind === 'sisko' ? 3 : 1); e.kx += dir.x * k; e.kz += dir.z * k; if (e.hp <= 0) this.die(e, dir, o);
  },
  die(e, dir, o = {}) {
    e.dead = .001; e.fx = dir.x; e.fz = dir.z; const l = Math.hypot(e.fx, e.fz) || 1; e.fx /= l; e.fz /= l; const p = V(e.x, e.y + 1.2 * e.sc, e.z), d = Player.pos.distanceTo(p); Run.kill(e, o);
    if (o.head && e.kind !== 'dev') { e.head = 1; p.y = e.y + 1.65 * e.sc; FX.goo(p, 16, 3.4); Snd.head(.5 / (1 + d * .05), this.pan(e)); } else FX.goo(p, 8, 2.4);
    if (e.kind === 'sisko') setTimeout(() => { if (G.state === 'play') Boom.at(V(e.x, e.y + .8, e.z), 4.2, 110, { green: 1, me: 22 }); }, 260);
    if (e.kind === 'dev') { Snd.roar(); FX.goo(p, 40, 7); }
  },
  update(dt) {
    const p = Player.pos, night = Run.phase === 'gece', L = this.all, dr = V(); this.ft = (this.ft || 0) - dt;
    if (this.ft <= 0) { this.ft = .22; Flow.run(p.x, p.z); if (L.some(e => e.kind === 'dev' && !e.dead)) Flow.run(p.x, p.z, true); }
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || a.rise > 0) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.dead) continue; const dx = b.x - a.x, dz = b.z - a.z, r = (a.t.r * a.sc + b.t.r * b.sc) * .92, q = dx * dx + dz * dz; if (q < r * r && q > 1e-5) { const d = Math.sqrt(q), m = (r - d) / d * Math.min(1, dt * 9), wa = b.kind === 'dev' ? 1 : a.kind === 'dev' ? 0 : .5; this.move(a, -dx * m * wa, -dz * m * wa); this.move(b, dx * m * (1 - wa), dz * m * (1 - wa)); } } }
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i]; e.fl = Math.max(0, e.fl - dt * 4); if (e.dead) { e.dead += dt; e.w = damp(e.w, 0, 8, dt); e.at = damp(e.at, 0, 8, dt); if (e.dead < .5) this.move(e, e.fx * dt * 2.2, e.fz * dt * 2.2); if (e.dead > 9) L.splice(i, 1); continue; }
      const big = e.kind === 'dev', gy = Col.slab(e.x, e.z); if (e.rise > 0) { e.rise -= dt * (big ? .45 : .85); e.y = gy - 1.9 * e.sc * smooth(0, 1, Math.max(0, e.rise)); e.ph += dt * 4; e.ch = 1; if (Math.random() < dt * 14) FX.add(V(e.x + rnd(-.4, .4) * e.sc, gy + .1, e.z + rnd(-.4, .4) * e.sc), V(rnd(-1, 1), rnd(1, 3), rnd(-1, 1)), { life: .8, s0: .3 * e.sc, s1: .9 * e.sc, c: '#5b5246', a: .6, g: -4 }); if (e.rise <= 0) e.y = gy; continue; }
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), dy = p.y - e.y; if (d > 105 && !night) { L.splice(i, 1); continue; }
      if (!e.agg) { if (night) e.agg = true; else if ((e.think -= dt) < 0) { e.think = .3; const f = (-Math.sin(e.yaw) * dx - Math.cos(e.yaw) * dz) / (d || 1); if (d < (f > 0 ? 21 : 7) && Col.clear(e.x, e.z, p.x, p.z)) { e.agg = true; Snd.groan(.35 / (1 + d * .06), this.pan(e), e.t.pitch * 1.2); } } }
      let sp = 0; const reach = (e.t.r + .85) * (big ? 2.1 : e.sc);
      if (e.agg) {
        e.ch = damp(e.ch, 1, 4, dt); sp = e.sp;
        if ((e.think -= dt) < 0) { e.think = rnd(.1, .22); if (d < 8 && !big && Col.clear(e.x, e.z, p.x, p.z)) { dr.set(dx, 0, dz).normalize(); } else if (Flow.dir(e.x, e.z, big, dr) === 65535) { dr.set(0, 0, 0); if (d > 3) dr.set(dx / d * .6, 0, dz / d * .6); } e.dx = dr.x; e.dz = dr.z; }
        if (d < reach * .8) sp *= .15;
        if ((e.cd -= dt) < 0 && d < reach && dy < 3.4 && dy > -2) { const o = V(e.x, e.y + 1.15 * (big ? 1.6 : 1), e.z), t = V(p.x, p.y + 1.1, p.z).sub(o), l = t.length(), h = Col.ray(o, t.normalize(), l); if (h.t >= l - .35 || (h.b && h.b.y1 < 1.6) || big) { e.cd = big ? 2.1 : rnd(.95, 1.3); e.at = .01; e.hitT = big ? .55 : .3; if (big) e.slam = 1; } else e.cd = .3; }
        if (big) { e.th -= dt; if (e.th < 0 && d > 9 && d < 48 && e.cd < 0) { e.th = rnd(4, 7); const o = V(e.x, 4.6, e.z), t = V(p.x, p.y + 1, p.z).sub(o), l = t.length(); if (Col.ray(o, t.normalize(), l).t > l - 1) { e.at = .01; e.hitT = .55; e.rock = 1; e.cd = 1.4; } } }
        if (e.at > 0) { e.hitT -= dt; e.at = e.hitT > 0 ? Math.min(1, e.at + dt * (big ? 2 : 4.5)) : Math.max(0, e.at - dt * 3); if (e.hitT <= 0 && e.hitT > -5) { e.hitT = -9; if (e.rock) { e.rock = 0; Rocks.throw(e); } else if (e.slam) { e.slam = 0; const q = V(e.x - Math.sin(e.yaw) * 1.8, e.y + .2, e.z - Math.cos(e.yaw) * 1.8); Snd.boom(.5); Player.shake = 1; for (let n = 0; n < 22; n++) { const a = n / 22 * 6.283; FX.add(q, V(Math.cos(a) * 9, rnd(1, 3), Math.sin(a) * 9), { life: .9, s0: .6, s1: 2.6, c: '#6b6154', a: .6, drag: 2.5 }); } const u = Math.hypot(p.x - q.x, p.z - q.z); if (u < 4.6 && dy < 3.5) Player.hit(e.t.dmg * (1 - u / 9), e, 7); } else if (Math.hypot(p.x - e.x, p.z - e.z) < reach + .45 && dy < 3.4) Player.hit(e.t.dmg, e, 2); } }
      } else { e.ch = damp(e.ch, 0, 3, dt); if ((e.wt -= dt) < 0) { e.wt = rnd(2, 6); const a = rnd(6.28); e.wx = Math.random() < .35 ? 0 : Math.cos(a); e.wz = e.wx ? Math.sin(a) : 0; } e.dx = e.wx; e.dz = e.wz; sp = e.wx ? .55 : 0; }
      if (e.kx || e.kz) { this.move(e, e.kx * dt * 4, e.kz * dt * 4); const q = Math.exp(-dt * 7); e.kx *= q; e.kz *= q; sp *= 1 - Math.min(.8, Math.hypot(e.kx, e.kz) * .35); }
      const ox = e.x, oz = e.z; if (sp) { const l = Math.hypot(e.dx, e.dz); if (l > .05) { this.move(e, e.dx * sp * dt, e.dz * sp * dt); const want = Math.atan2(-e.dx, -e.dz), u = e.agg && d < 3 ? Math.atan2(-dx, -dz) : want; let a = (u - e.yaw) % 6.28318; if (a > Math.PI) a -= 6.28318; if (a < -Math.PI) a += 6.28318; e.yaw += a * Math.min(1, dt * (big ? 3.5 : 7)); } } else if (e.agg) e.yaw = Math.atan2(-dx, -dz);
      const mv = Math.hypot(e.x - ox, e.z - oz) / dt; e.w = damp(e.w, clamp(mv / 2 / e.sc * (big ? 1.3 : 1), 0, 1.25), 8, dt); const f0 = Math.floor(e.ph / Math.PI); e.ph += dt * (1.2 + mv * 2.6 / e.sc); if (big && Math.floor(e.ph / Math.PI) !== f0 && mv > .5 && d < 40) { Snd.tone(52, .22, { v: .5 * smooth(40, 6, d), to: 28 }); Player.shake = Math.max(Player.shake, .3 * smooth(26, 4, d)); }
      e.y = damp(e.y, gy + (e.at > .3 && dy > 1 ? Math.min(1.2, dy - .8) : 0), 12, dt);
      if ((e.gr -= dt) < 0) { e.gr = rnd(4, 13) * (1 + L.length * .02); if (d < 42) big ? Snd.groan(.8 * smooth(50, 8, d), this.pan(e), .5, 1.8) : Snd.groan(.34 * smooth(44, 3, d), this.pan(e), e.t.pitch * rnd(.85, 1.15)); }
    }
  },
  move(e, x, z) { const big = e.kind === 'dev', now = Col.free(e.x, e.z, big); if (Col.free(e.x + x, e.z + z, big) || !now) { e.x += x; e.z += z; } else if (Col.free(e.x + x, e.z, big)) e.x += x; else if (Col.free(e.x, e.z + z, big)) e.z += z; e.x = clamp(e.x, -130, 130); e.z = clamp(e.z, -130, 130); },
  draw(cam) {
    const M = this._M ||= new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), S = V(), P = V(), ax = V(), n = {}, c = cam.position, f = cam.getWorldDirection(V()); for (const k in ZT) n[k] = [0, 0]; const near = TOUCH ? 14 : 24;
    for (const e of this.all) {
      const dx = e.x - c.x, dz = e.z - c.z, d = Math.hypot(dx, dz); if (d > 10 && (dx * f.x + dz * f.z) / d < -.1) continue; const lo = d > near * (e.kind === 'dev' ? 3 : 1) ? 1 : 0, m = this.meshes[e.kind][lo], i = n[e.kind][lo]; if (i >= m.instanceMatrix.count) continue; n[e.kind][lo]++;
      Q.setFromAxisAngle(ax.set(0, 1, 0), e.yaw); let y = e.y; if (e.dead) { const t = clamp(e.dead / .55, 0, 1), a = (t * t * (1.9 - .9 * t)) * 1.53; Q2.setFromAxisAngle(ax.set(e.fz, 0, -e.fx), a); Q.premultiply(Q2); y = e.y + Math.sin(a) * .13 * e.sc - smooth(6.5, 9, e.dead) * .7 * e.sc; }
      M.compose(P.set(e.x, y, e.z), Q, S.setScalar(e.sc)); m.setMatrixAt(i, M); const A = m.geometry.attributes; A.iA.setXYZW(i, e.ph, e.w, e.at, e.seed); A.iB.setXYZW(i, e.fl, e.head, e.dead ? .25 : e.ch, e.dead ? 5 * clamp(e.dead * 2, 0, 1) : 0); A.iC.setXYZ(i, ...e.c);
    }
    for (const k in ZT) this.meshes[k].forEach((m, j) => { m.count = n[k][j]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; for (const a of ['iA', 'iB', 'iC']) m.geometry.attributes[a].needsUpdate = true; } });
  }
};
