// Ada, deniz, gökyüzü, ışık ve bitki örtüsü
'use strict';
const SOUTH = Math.PI / 2, LAKE = { x: 46, z: -6, r: 17 };
const W = { size: 460, seg: 368, colliders: [], boxes: [], decks: [], trees: [], pads: [], time: 8, storm: 0, flash: 0 };
function coastR(a) {
  const c = Math.cos(a), s = Math.sin(a), b = angDiff(a, SOUTH) / .5;
  return 106 + 17 * noise(c * 1.3 + 7, s * 1.3 + 3) + 8 * noise(c * 3.1 + 2, s * 3.1 + 20) + 3 * noise(c * 9, s * 9 + 40) - 17 * Math.exp(-b * b);
}
function rawHeight(x, z) {
  const r = Math.hypot(x, z), d = coastR(Math.atan2(z, x)) - r; let h;
  if (d < 0) h = Math.max(-15, -7 * (1 - Math.exp(d * .012)) + d * .016);
  else {
    h = 1.75 * (1 - Math.exp(-d * .058)) + smooth(15, 62, d) * (3.2 + 4.2 * fbm(x * .019, z * .019, 4));
    const m = Math.exp(-((x + 30) ** 2 + (z + 40) ** 2) / (2 * 23 * 23)), rg = 1 - Math.abs(fbm(x * .035 + 9, z * .035, 5)) * 2.2;
    h += m * (21 + 13 * rg) * smooth(3, 34, d) + 9 * Math.exp(-((x - 38) ** 2 + (z + 62) ** 2) / 420) * smooth(3, 30, d);
    h += .12 * noise(x * .3, z * .3) * smooth(6, 20, d);
  }
  const l = Math.hypot(x - LAKE.x, z - LAKE.z) + 3 * noise(x * .1, z * .1); h = lerp(h, -2.1, smooth(LAKE.r + 9, LAKE.r - 9, l));
  for (const p of W.pads) h = lerp(h, p.h, smooth(p.r * 2, p.r, Math.hypot(x - p.x, z - p.z)));
  return h;
}
let HG, HN;
function height(x, z) {
  const u = (x / W.size + .5) * W.seg, v = (z / W.size + .5) * W.seg; if (u < 0 || v < 0 || u >= W.seg || v >= W.seg) return -15;
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * HN + i;
  return (HG[k] * (1 - a) + HG[k + 1] * a) * (1 - b) + (HG[k + HN] * (1 - a) + HG[k + HN + 1] * a) * b;
}
const slopeAt = (x, z) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2;
function shorePoint(a, inland = 0) { let r = 170; while (r > 20 && (W.raw || rawHeight)(Math.cos(a) * r, Math.sin(a) * r) < .02) r -= .25; r -= inland; return V3(Math.cos(a) * r, 0, Math.sin(a) * r); }

// --- Dalgalar (aynı denklem hem ekran kartında hem oyun mantığında)
const WAVES = [[.2, -1, 27, .2], [.72, -.7, 16, .12], [-.6, -.8, 9.3, .065], [1, .12, 5.6, .03]].map(([x, z, L, A]) => { const l = Math.hypot(x, z), k = 6.2832 / L; return [x / l * k, z / l * k, Math.sqrt(9.8 * k), A]; });
const SKYU = {
  uTime: SHARED.uTime, uSun: { value: V3(0, 1, 0) }, uMoon: { value: V3(0, 1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
  uNight: { value: 0 }, uCloud: { value: .45 }, uFlash: { value: 0 }, uNoise: { value: null }, uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() }
};
const SKY_GLSL = `
uniform float uTime,uNight,uCloud,uFlash; uniform vec3 uSun,uMoon,uZen,uHor,uGlow,uSunCol,uCloudLit,uCloudDark; uniform sampler2D uNoise;
vec3 skyBase(vec3 d){
  float h=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-exp(-h*3.4)); float sd=max(dot(d,uSun),0.);
  c+=uGlow*(pow(sd,5.)*.75+pow(sd,48.)*.8)*exp(-h*2.6); c+=uHor*.18*exp(-h*14.); return c;
}
float cn(vec2 p){ return texture2D(uNoise,p).r*.56+texture2D(uNoise,p*2.17+.31).r*.27+texture2D(uNoise,p*5.3+.7).g*.13+texture2D(uNoise,p*12.1).g*.05; }
vec4 clouds(vec3 d){
  if(d.y<.012) return vec4(0.);
  vec2 p=d.xz/(d.y+.16)*.085+uTime*vec2(.0011,.0006); float n=cn(p), c=smoothstep(1.-uCloud,1.25-uCloud,n);
  float n2=cn(p+normalize(uSun.xz+.001)*.022); float l=clamp(.55+(n-n2)*3.4,0.,1.); float sd=pow(max(dot(d,uSun),0.),9.);
  vec3 col=mix(uCloudDark,uCloudLit,l*(1.-c*.35))+uSunCol*sd*(1.-c)*.55; col+=uFlash*vec3(.16,.19,.28)*(.25+n*1.4);
  return vec4(col,c*smoothstep(.012,.15,d.y));
}`;
const SKYDOME = {};
function makeSky(scene) {
  SKYU.uNoise.value = TEX.noise;
  const m = new THREE.ShaderMaterial({
    uniforms: SKYU, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position*50.,1.); gl_Position=p; }',
    fragmentShader: SKY_GLSL + `varying vec3 vD;
    float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d);
      if(uNight>.01){ vec3 q=d*190.; vec3 i=floor(q); float s=h3(i); float r=length(fract(q)-.5); c+=uNight*step(.9935,s)*smoothstep(.42,.05,r)*(1.+2.*fract(s*911.))*vec3(.8,.9,1.1)*smoothstep(0.,.2,d.y)*(.75+.25*sin(uTime*3.+s*900.));
        float mw=texture2D(uNoise,d.xz*.35+.2).r*exp(-pow(dot(d,normalize(vec3(.5,.35,-.7)))*3.2,2.)); c+=uNight*mw*vec3(.05,.06,.1);
        float md=dot(d,uMoon); c+=uNight*(smoothstep(.99965,.99985,md)*vec3(3.2,3.3,3.1)*(.7+.3*texture2D(uNoise,d.xy*9.).r)+pow(max(md,0.),350.)*vec3(.3,.36,.5)); }
      float sd=dot(d,uSun); c+=uSunCol*smoothstep(.99955,.9999,sd)*26.*step(-.02,d.y);
      vec4 k=clouds(d); c=mix(c,k.rgb,k.a*.94); if(d.y<0.) c=mix(c,uHor*.55,smoothstep(0.,-.25,d.y)); gl_FragColor=vec4(c,1.); }`
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; scene.add(s); SKYDOME.mesh = s;
}

// --- Deniz
const SEAU = { ...SKYU, uAmp: { value: 1 }, uH: { value: null }, uNrm: { value: null }, uLight: { value: new THREE.Color() }, uCenter: { value: V3() }, uFogD: { value: .002 }, uWaves: { value: WAVES.map(w => new THREE.Vector4(...w)) } };
const shoreAtt = d => .1 + .9 * smooth(.2, 5.5, d);
function waveH(x, z) {
  const t = SHARED.uTime.value; let h = 0; for (const w of WAVES) h += w[3] * Math.sin(w[0] * x + w[1] * z - w[2] * t);
  return h * SEAU.uAmp.value * shoreAtt(-height(x, z)) + .06 * Math.sin(t * .7);
}
function makeSea(scene) {
  const n = 256, hd = new Uint16Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4; hd[k] = THREE.DataUtils.toHalfFloat(height(((i + .5) / n - .5) * W.size, ((j + .5) / n - .5) * W.size)); hd[k + 3] = 15360; }
  const ht = new THREE.DataTexture(hd, n, n, THREE.RGBAFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
  SEAU.uH.value = ht; SEAU.uNrm.value = TEX.water;
  const q = IS_TOUCH ? 150 : 260, g = new THREE.PlaneGeometry(2, 2, q, q); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) for (const k of ['X', 'Z']) { const v = p['get' + k](i); p['set' + k](i, Math.sign(v) * (Math.abs(v) * 70 + Math.pow(Math.abs(v), 5) * 1900)); }
  const mat = new THREE.ShaderMaterial({
    uniforms: SEAU, transparent: true,
    vertexShader: `uniform float uTime,uAmp; uniform vec3 uCenter; uniform vec4 uWaves[4]; uniform sampler2D uH; varying vec3 vW; varying vec2 vS; varying float vC;
    void main(){ vec3 p=position+vec3(uCenter.x,0.,uCenter.z); vec2 uv=p.xz/${W.size.toFixed(1)}+.5; float ins=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
      float gh=mix(-15.,textureLod(uH,uv,0.).r,ins); float at=.1+.9*smoothstep(.2,5.5,-gh); float h=0.; vS=vec2(0.);
      for(int i=0;i<4;i++){ float a=uWaves[i].x*p.x+uWaves[i].y*p.z-uWaves[i].z*uTime; float A=uWaves[i].w*uAmp*at; h+=A*sin(a); vS+=uWaves[i].xy*A*cos(a); }
      vC=h; p.y=h+.06*sin(uTime*.7); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: SKY_GLSL + `uniform sampler2D uH,uNrm; uniform float uAmp,uFogD; uniform vec3 uLight; varying vec3 vW; varying vec2 vS; varying float vC;
    void main(){ vec3 toC=cameraPosition-vW; float dist=length(toC); vec3 V=toC/dist; vec2 uv=vW.xz/${W.size.toFixed(1)}+.5; float gh=-15.;
      if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) gh=texture2D(uH,uv).r; float depth=max(vW.y-gh,0.); vec2 p=vW.xz; float far=exp(-dist*.012), st=min(uAmp*.35,1.6);
      vec2 n1=texture2D(uNrm,p*.031+uTime*vec2(.006,.011)).xy-.5, n2=texture2D(uNrm,p*.083-uTime*vec2(.014,.006)).xy-.5, n3=texture2D(uNrm,p*.27+uTime*vec2(.02,-.025)).xy-.5;
      vec2 nn=(n1*.9+n2*.75*(.3+.7*far)+n3*.55*far)*(.5+st*.35); vec3 N=normalize(vec3(-vS.x-nn.x,1.,-vS.y-nn.y));
      float nv=max(dot(N,V),0.), F=.02+.98*pow(1.-nv,5.); vec3 R=reflect(-V,N); R.y=abs(R.y)+.02; R=normalize(R); vec3 sky=skyBase(R); vec4 k=clouds(R); sky=mix(sky,k.rgb,k.a*.8);
      float sp=max(dot(R,uSun),0.); vec3 spec=uSunCol*(pow(sp,700.)*38.+pow(sp,90.)*1.1); float mp=max(dot(R,uMoon),0.); spec+=uNight*vec3(.5,.6,.8)*(pow(mp,300.)*3.+pow(mp,40.)*.15);
      float path=depth/max(V.y,.14); vec3 shallow=vec3(.06,.42,.42), deep=vec3(.004,.05,.095); float dk=1.-exp(-depth*.34);
      vec3 body=mix(shallow,deep,dk)*uLight; body+=vec3(.02,.2,.17)*uLight*max(vC,0.)*.55*pow(max(dot(V,-uSun)*.5+.5,0.),2.);
      float a=1.-exp(-path*.62); float fo=texture2D(uNoise,p*.11+uTime*.012).g, fo2=texture2D(uNoise,p*.37-uTime*.02).b;
      float band=sin(depth*9.+uTime*1.15+fo*7.)*.5+.5; float sh=smoothstep(.5,.0,depth)*(.35+.65*band); float foam=smoothstep(.5,.95,sh+fo2*.42)*smoothstep(0.,.03,depth);
      foam+=smoothstep(.32,.85,(vC/max(uAmp,1.)-.16)*2.4+fo*fo2*.9*min(st,1.)-.25)*clamp(st-.3,0.,1.)*.9; foam=clamp(foam,0.,1.);
      a=max(a,F); vec3 c=(body*(1.-F)*a+sky*F)/max(a,.001)+spec; c=mix(c,uLight*.82,foam*.85); a=max(a,foam*.85); a*=smoothstep(0.,.05,depth);
      c+=uFlash*vec3(.05,.065,.1)*(.4+F*3.); float fg=1.-exp(-pow(dist*uFogD,1.6)); vec3 fd=normalize(vec3(-V.x,.02,-V.z)); c=mix(c,skyBase(fd),fg); a=mix(a,1.,fg*step(.3,depth)); gl_FragColor=vec4(c,a); }`
  });
  const s = new THREE.Mesh(g, mat); s.frustumCulled = false; s.renderOrder = 2; scene.add(s); W.sea = s;
}

// --- Arazi
function makeTerrain(scene) {
  HN = W.seg + 1; HG = new Float32Array(HN * HN);
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) HG[j * HN + i] = rawHeight((i / W.seg - .5) * W.size, (j / W.seg - .5) * W.size);
  const g = new THREE.PlaneGeometry(W.size, W.size, W.seg, W.seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, HG[i]); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tS: { value: TEX.sand.map }, tG: { value: TEX.grass.map }, tR: { value: TEX.rock.map }, nS: { value: TEX.sand.nor }, nG: { value: TEX.grass.nor }, nR: { value: TEX.rock.nor }, uNoise: { value: TEX.noise }, uTime: SHARED.uTime });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP,vNw; uniform sampler2D tS,tG,tR,nS,nG,nR,uNoise; uniform float uTime; vec3 gN; float gWet;`)
      .replace('#include <map_fragment>', `{
      vec3 n0=normalize(vNw); vec2 p=vP.xz; float mac=texture2D(uNoise,p*.006).r, mid=texture2D(uNoise,p*.031).g, dist=length(cameraPosition-vP), nr=exp(-dist*.045);
      vec4 s1=texture2D(tS,p*.31), s2=texture2D(tS,p*.047+.3), g1=texture2D(tG,p*.27), g2=texture2D(tG,p*.039+.6); vec3 bw=pow(abs(n0),vec3(4.)); bw/=bw.x+bw.y+bw.z;
      vec4 r1=texture2D(tR,vP.zy*.13)*bw.x+texture2D(tR,p*.13)*bw.y+texture2D(tR,vP.xy*.13)*bw.z; vec4 r2=texture2D(tR,vP.zy*.027)*bw.x+texture2D(tR,p*.027)*bw.y+texture2D(tR,vP.xy*.027)*bw.z;
      float wr=smoothstep(.22,.42,1.-n0.y+(r1.a-.5)*.3+(mid-.5)*.2); wr=max(wr,smoothstep(15.,22.,vP.y+(mid-.5)*9.));
      float wg=smoothstep(1.5,2.5,vP.y+(mid-.5)*1.7+(g1.a-s1.a)*1.1)*(1.-wr);
      vec3 sand=mix(s2.rgb,s1.rgb,.4+.5*nr)*1.02, grass=mix(g2.rgb,g1.rgb,.45+.4*nr)*mix(vec3(.72,.86,.62),vec3(1.18,1.1,.9),mac), rock=mix(r2.rgb,r1.rgb,.55)*mix(vec3(.86,.84,.82),vec3(1.1,1.04,.94),mac);
      rock=mix(rock,grass*.8,smoothstep(.55,.72,mid)*.5*n0.y);
      vec3 c=mix(sand,grass,wg); c=mix(c,rock,wr);
      float swash=.16+.08*sin(uTime*.7-.6)+.12*(mid-.5); gWet=smoothstep(swash+.38,swash,vP.y); c*=mix(1.,.52,gWet*(1.-wr*.5));
      if(vP.y<.1){ float q1=texture2D(uNoise,p*.16+uTime*.016).b,q2=texture2D(uNoise,p*.19-uTime*.013+.4).b; c*=.8+1.15*pow(min(q1,q2),3.)*smoothstep(.1,-.5,vP.y)*exp(vP.y*.25); c=mix(c,c*vec3(.5,.8,.7),smoothstep(-.5,-5.,vP.y)); }
      vec2 a=(texture2D(nS,p*.31).xy*2.-1.)*(1.-gWet*.7), b=texture2D(nG,p*.27).xy*2.-1., r=texture2D(nR,p*.13).xy*2.-1.+(texture2D(nR,vP.xy*.13).xy*2.-1.)*bw.z+(texture2D(nR,vP.zy*.13).xy*2.-1.)*bw.x;
      vec2 nx=mix(mix(a*.55,b*.8,wg),r*1.05,wr)*(.35+.65*nr); gN=normalize(n0+vec3(nx.x,0.,nx.y)); diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.96,.3,gWet*step(vP.y,1.2));')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);');
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; scene.add(t); W.terrain = t;
}

// --- Bitkiler ve kayalar
function inst(scene, geo, mat, list, o = {}) {   // list: {p,q|ry,s,c}
  const im = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach((i, k) => { if (i.q) q.copy(i.q); else q.setFromEuler(e.set(i.rx || 0, i.ry || 0, i.rz || 0)); const s = i.s; m.compose(i.p, q, Array.isArray(s) ? V3(...s) : V3(s, s, s)); im.setMatrixAt(k, m); if (i.c) im.setColorAt(k, _c.set(i.c)); });
  im.castShadow = o.cast !== false; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); return im;
}
function cardBlob(R, blobs, n, size) {
  const pos = [], nor = [], uv = [], col = []; const a = V3(), b = V3(), nn = V3(), c0 = V3();
  blobs.forEach(([bx, by, bz, br]) => { c0.x += bx / blobs.length; c0.y += (by - br * .5) / blobs.length; c0.z += bz / blobs.length; });
  for (let i = 0; i < n; i++) {
    const [bx, by, bz, br] = blobs[i % blobs.length]; const th = R() * 6.283, y = R() * 1.7 - .7, rr = Math.sqrt(Math.max(0, 1 - y * y)), d = br * (.55 + .45 * Math.sqrt(R()));
    const dx = Math.cos(th) * rr, dz = Math.sin(th) * rr, px = bx + dx * d, py = by + y * d * .8, pz = bz + dz * d, s = size * (.7 + R() * .6);
    nn.set(dx + (R() - .5), y * .7 + (R() - .5), dz + (R() - .5)).normalize(); a.set(R() - .5, R() - .5, R() - .5).cross(nn).normalize(); b.crossVectors(nn, a);
    const sh = clamp(.5 + .55 * (y * .5 + .5) * (d / br) + (R() - .5) * .12); const N = V3(px - c0.x, py - c0.y, pz - c0.z).normalize(); N.y += .25; N.normalize();
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push(px + (a.x * (u - .5) + b.x * (v - .5)) * s, py + (a.y * (u - .5) + b.y * (v - .5)) * s, pz + (a.z * (u - .5) + b.z * (v - .5)) * s); nor.push(N.x, N.y, N.z); uv.push(u, v); col.push(sh, sh, sh); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
function palmGeo(R, H) {
  const bx = (R() - .3) * 2.6, pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([bx * t * t, H * t, .4 * Math.sin(t * 3) * (R() * .3 + .7)]); }
  const trunk = gTube(pts, 30, .17, 9), tp = trunk.attributes.position; // dipte kalın, tepede ince
  { const cv = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), c = V3(); for (let i = 0; i < tp.count; i++) { const ring = Math.floor(i / 10), t = ring / 30; cv.getPointAt(t, c); const k = 1.45 - .75 * t + (t < .08 ? .7 * (1 - t / .08) : 0) + (ring % 2) * .1; tp.setXYZ(i, c.x + (tp.getX(i) - c.x) * k, c.y + (tp.getY(i) - c.y) * k, c.z + (tp.getZ(i) - c.z) * k); } trunk.computeVertexNormals(); const u = trunk.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 2, u.getX(i) * 9); }
  paint(trunk, 0xa99679); const top = pts[6], pos = [], col = [], tri = (a, b, c, k0, k1) => { pos.push(...a, ...b, ...c); for (const k of [k0, k0, k1]) col.push(.16 * k + .1 * (k > 1 ? k - 1 : 0), .3 * k, .07 * k); };
  const F = 17; for (let f = 0; f < F; f++) {
    const az = f / F * 6.283 * 2.4 + R() * .4, lift = lerp(1.05, -.35, f / F) + (R() - .5) * .15, L = 3.1 + R() * .7, ca = Math.cos(az), sa = Math.sin(az); let x = 0, y = 0, an = lift; const N = 20, sg = L / N, P = [];
    for (let i = 0; i <= N; i++) { P.push([x, y, an]); x += Math.cos(an) * sg; y += Math.sin(an) * sg; an -= (.055 + .05 * i / N) * (1.25 - .25 * f / F); }
    const w = (r, v, s) => [top[0] + ca * r - sa * s, top[1] + .05 + v, top[2] + sa * r + ca * s];
    for (let i = 1; i <= N; i++) { const t = i / N, ll = .95 * Math.sin(Math.PI * (.1 + .84 * t)) + .1, [r, v] = P[i], [r0, v0] = P[i - 1];
      for (const s of [-1, 1]) { const j = R() * .12, tip = w(r + ll * .55, v - ll * (.33 + j), s * ll * .8); tri(w(r0, v0, 0), w(lerp(r0, r, .75), lerp(v0, v, .75), 0), tip, .85 + .3 * R(), 1.5); }
      tri(w(r0, v0 + .01, -.02), w(r0, v0 + .01, .02), w(r, v + .01, 0), 1.3, 1.3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const v = V3(n.getX(i), Math.abs(n.getY(i)) + .5, n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  const nuts = []; for (let i = 0; i < 5; i++) nuts.push(paint(gSph(.14, 10, 8).translate(top[0] + Math.cos(i * 1.26) * .24, top[1] - .17, top[2] + Math.sin(i * 1.26) * .24), 0x5b3d20));
  return { trunk: joinGeos([trunk, ...nuts]), fronds: g };
}
function rockGeo(seed, flat = .8) {
  let g = new THREE.IcosahedronGeometry(1, 5); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = THREE.mergeVertices(g, 1e-4); const p = g.attributes.position, v = V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let k = 1 + .42 * noise(v.x * 1.2 + seed * 9, v.y * 1.2 + v.z * 1.3 + seed) + .16 * noise(v.x * 3 + seed, v.z * 3 + v.y * 2.3) + .05 * noise(v.x * 9, v.y * 9 + v.z * 7); // düz kırık yüzeyler
    for (let j = 0; j < 5; j++) { const d = V3(Math.sin(seed * 7 + j * 2.1), Math.cos(seed * 3 + j * 1.7), Math.sin(seed + j * 3.3)).normalize(), q = v.dot(d); if (q > .72) k *= .74 / q + .02; } v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * flat, v.z); }
  g.computeVertexNormals(); g = g.toNonIndexed(); const q = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(q.count * 2);
  for (let i = 0; i < q.count; i += 3) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); for (let k = i; k < i + 3; k++) { const a = ny > nx && ny > nz ? [q.getX(k), q.getZ(k)] : nx > nz ? [q.getZ(k), q.getY(k)] : [q.getX(k), q.getY(k)]; uv[k * 2] = a[0] * .55; uv[k * 2 + 1] = a[1] * .55; } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); paint(g, 0xffffff); return g;
}
function makeNature(scene) {
  const R = makeRng(77), free = (x, z, m) => !W.pads.some(p => Math.hypot(x - p.x, z - p.z) < p.r + m) && !W.clear.some(p => Math.hypot(x - p.x, z - p.z) < p.r + m);
  const scatter = (n, ok, gap, arr = []) => { for (let t = 0; t < n * 60 && arr.length < n; t++) { const a = R() * 6.283, r = Math.sqrt(R()) * 128, x = Math.cos(a) * r, z = Math.sin(a) * r, h = height(x, z); if (!ok(x, z, h)) continue; if (gap && arr.some(q => (q.p.x - x) ** 2 + (q.p.z - z) ** 2 < gap * gap)) continue; arr.push({ p: V3(x, h, z), ry: R() * 6.283, s: 1 }); } return arr; };
  // palmiyeler
  const fm = windy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55 }), .0011), bm = windy(new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.bark.map, normalMap: TEX.bark.nor, roughness: .95 }), .0011);
  const palms = scatter(IS_TOUCH ? 44 : 74, (x, z, h) => h > 1 && h < 3.4 && free(x, z, 1.5) && slopeAt(x, z) < .3, 4.2);
  for (let v = 0; v < 3; v++) { const g = palmGeo(R, 6.4 + v * 1.3), L = palms.filter((_, i) => i % 3 === v); L.forEach(i => { i.s = .8 + R() * .4; W.colliders.push({ x: i.p.x, z: i.p.z, r: .32 }); i.p.y -= .1; }); inst(scene, g.trunk, bm, L); inst(scene, g.fronds, fm, L); }
  // ağaçlar
  const lm = windy(new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.leaf, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), .0008), bs = windy(new THREE.MeshStandardMaterial({ vertexColors: true, map: TEX.bush, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), .02);
  const trees = scatter(IS_TOUCH ? 50 : 95, (x, z, h) => h > 3.3 && h < 17 && slopeAt(x, z) < .6 && free(x, z, 3) && noise(x * .03 + 5, z * .03) > -.12 && Math.hypot(x - LAKE.x, z - LAKE.z) > 22, 4.4);
  for (let v = 0; v < 3; v++) {
    const h = 3.4 + v * .6, bl = [[0, h + 1.1, 0, 1.7]], tr = [paint(gTube([[0, -.3, 0], [.12, h * .5, .08], [-.05, h, 0], [.1, h + 1.2, .1]], 12, .2, 8), 0x8b7a66)];
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + R(), r = 1.5 + R() * .7, y = h * (.72 + R() * .45); bl.push([Math.cos(a) * r, y + .7, Math.sin(a) * r, 1.15 + R() * .4]); tr.push(paint(gTube([[0, y * .7, 0], [Math.cos(a) * r * .5, y * .9, Math.sin(a) * r * .5], [Math.cos(a) * r, y + .5, Math.sin(a) * r]], 8, .07, 6), 0x8b7a66)); }
    const L = trees.filter((_, i) => i % 3 === v); L.forEach(i => { i.s = .85 + R() * .55; i.p.y -= .1; i.c = new THREE.Color().setHSL(.2 + R() * .08, .25, .78 + R() * .2); W.colliders.push({ x: i.p.x, z: i.p.z, r: .38 }); W.trees.push(V3(i.p.x, i.p.y + (h + 2.5) * i.s, i.p.z)); });
    inst(scene, joinGeos(tr), MAT.bark, L.map(i => ({ ...i, c: null }))); inst(scene, cardBlob(R, bl, IS_TOUCH ? 190 : 300, 1.35), lm, L);
  }
  const bushes = scatter(IS_TOUCH ? 70 : 150, (x, z, h) => h > 1.9 && h < 15 && free(x, z, .5) && slopeAt(x, z) < .6, 1.8); bushes.forEach(i => { i.s = .55 + R() * .7; i.c = new THREE.Color().setHSL(.18 + R() * .1, .3, .7 + R() * .25); });
  inst(scene, cardBlob(R, [[0, .45, 0, .75], [.5, .35, .2, .5], [-.4, .3, .4, .5]], 90, .8), bs, bushes);
  // kayalar
  const shoreRocks = scatter(95, (x, z, h) => h > -1.6 && h < 1.1 && free(x, z, 3) && Math.abs(angDiff(Math.atan2(z, x), SOUTH)) > .62 && R() < .5, 0), hill = scatter(70, (x, z, h) => h > 3 && free(x, z, 2) && (slopeAt(x, z) > .35 || R() < .06), 2), peb = scatter(260, (x, z, h) => h > .1 && h < 6 && free(x, z, 0), 0);
  shoreRocks.forEach(i => { i.s = .5 + Math.pow(R(), 2.2) * 2.6; i.p.y -= i.s * .25; }); hill.forEach(i => { i.s = .5 + R() * R() * 2.2; i.p.y -= i.s * .2; }); peb.forEach(i => i.s = .06 + R() * .16);
  for (const a of [SOUTH + .52, SOUTH - .78, SOUTH + .64]) { const p = shorePoint(a, -7); for (let k = 0; k < 3; k++) shoreRocks.push({ p: V3(p.x + (R() - .5) * 8, -1, p.z + (R() - .5) * 8), ry: R() * 6, s: 2 + R() * 1.6 }); }
  const all = [...shoreRocks, ...hill, ...peb]; all.forEach(i => { i.rx = (R() - .5) * .5; const k = .78 + R() * .3; i.c = new THREE.Color(k, k * .98, k * .94); if (i.s > .55) W.colliders.push({ x: i.p.x, z: i.p.z, r: i.s * .85, top: i.p.y + i.s * .8 }); });
  for (let v = 0; v < 4; v++) inst(scene, rockGeo(v + 1, .7 + v * .08), MAT.rock, all.filter((_, i) => i % 4 === v)); W.rocks = shoreRocks.filter(i => i.s > 1.1);
  // çimen: bölge bölge çizilir
  const gp = [], gc = [], gn = []; for (let b = 0; b < 8; b++) { const a = R() * 6.283, x = (R() - .5) * .42, z = (R() - .5) * .42, h = .3 + R() * .38, w = .017 + R() * .01, lx = Math.cos(a) * h * .45, lz = Math.sin(a) * h * .45, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, mx = x + lx * .3, mz = z + lz * .3, k = .8 + R() * .4;
    const A = [x - sx, 0, z - sz], B = [x + sx, 0, z + sz], C = [mx + sx * .8, h * .55, mz + sz * .8], D = [mx - sx * .8, h * .55, mz - sz * .8], E = [x + lx, h, z + lz], c0 = [.12 * k, .17 * k, .05 * k], c1 = [.25 * k, .33 * k, .09 * k], c2 = [.46 * k, .5 * k, .19 * k];
    for (const [q, c] of [[A, c0], [B, c0], [C, c1], [A, c0], [C, c1], [D, c1], [D, c1], [C, c1], [E, c2]]) { gp.push(...q); gc.push(...c); gn.push(0, 1, 0); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3));
  const gm = windy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .75 }), .14, 1.6), cells = {}, CS = 20, NG = IS_TOUCH ? 15000 : 46000;
  for (let t = 0, c = 0; t < NG * 4 && c < NG; t++) { const a = R() * 6.283, r = Math.sqrt(R()) * 125, x = Math.cos(a) * r, z = Math.sin(a) * r, h = height(x, z); if (h < 1.9 + R() * .9 || h > 15 || slopeAt(x, z) > .42 || W.pads.some(p => Math.hypot(x - p.x, z - p.z) < p.r * .95)) continue; const dn = noise(x * .08, z * .08); if (dn < -.15 && R() < .7) continue; const k = Math.floor(x / CS) + ',' + Math.floor(z / CS); (cells[k] ||= []).push({ p: V3(x, h - .03, z), ry: R() * 6.283, s: [1, .65 + R() * .7 + dn * .5, 1], c: new THREE.Color().setHSL(.15 + R() * .07, .3, .72 + R() * .25) }); c++; }
  W.grass = Object.entries(cells).map(([k, l]) => { const m = inst(scene, gg, gm, l, { cast: false }), [i, j] = k.split(','); m.userData.c = [(+i + .5) * CS, (+j + .5) * CS]; return m; });
  // kır çiçekleri
  const fp = [], fc = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = a + .7; fp.push(0, .34, 0, Math.cos(a) * .055, .36, Math.sin(a) * .055, Math.cos(b) * .055, .36, Math.sin(b) * .055); fc.push(.5, .4, .1, 1, 1, 1, 1, 1, 1); } fp.push(-.006, 0, 0, .006, 0, 0, 0, .34, 0); fc.push(.1, .2, .05, .1, .2, .05, .15, .3, .08);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(fp.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const fl = scatter(900, (x, z, h) => h > 2.4 && h < 12 && slopeAt(x, z) < .35 && free(x, z, 0) && noise(x * .07 + 30, z * .07) > .12, 0); fl.forEach(i => { i.s = .8 + R() * .6; i.c = pick([0xf2ecd8, 0xf2ecd8, 0xe9b92c, 0xc92a1c, 0xb9a0dc]); });
  inst(scene, fg, gm, fl, { cast: false });
}

// --- Gün ışığı
const LIGHT = {};
function makeLights(scene, renderer) {
  const s = LIGHT.sun = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; const q = IS_TOUCH ? 2048 : 4096; s.shadow.mapSize.set(q, q); const c = s.shadow.camera; c.left = c.bottom = -42; c.right = c.top = 42; c.near = 1; c.far = 260; s.shadow.normalBias = .035; s.shadow.bias = -.0003; scene.add(s, s.target);
  LIGHT.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a55, .4); scene.add(LIGHT.hemi); scene.fog = new THREE.FogExp2(0xffffff, .0022);
  LIGHT.pm = new THREE.PMREMGenerator(renderer); LIGHT.es = new THREE.Scene(); const d = new THREE.Mesh(SKYDOME.mesh.geometry, SKYDOME.mesh.material); d.frustumCulled = false; LIGHT.es.add(d); LIGHT.envT = 0;
}
const mix3 = (c, a, b, t) => c.setRGB(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
function updateLight(scene, focus, dt, force) {
  const a = (W.time - 6) / 24 * Math.PI * 2, sd = SKYU.uSun.value.set(Math.cos(a) * .85, Math.sin(a), .42).normalize(), e = sd.y; SKYU.uMoon.value.set(-Math.cos(a) * .8, Math.max(.3, -Math.sin(a)), .5).normalize();
  const day = smooth(-.1, .24, e), dusk = Math.exp(-(((e - .05) / .15) ** 2)), st = W.storm, nite = 1 - smooth(-.2, -.03, e); W.day = day; W.night = nite;
  const U = SKYU; mix3(U.uZen.value, [.003, .006, .019], [.06, .2, .52], day); mix3(U.uHor.value, [.010, .019, .042], [.43, .64, .82], day);
  U.uZen.value.lerp(_c.setRGB(.13, .12, .3), dusk * .5); U.uHor.value.lerp(_c.setRGB(.88, .42, .22), dusk * .55); U.uGlow.value.setRGB(1, .5 + .35 * day * (1 - dusk), .18 + .5 * day * (1 - dusk)).multiplyScalar((.25 + dusk * 1.25) * smooth(-.2, 0, e) * (1 - st));
  const g = .034 + .22 * day; U.uZen.value.lerp(_c.setRGB(g * .7, g * .8, g), st * .85); U.uHor.value.lerp(_c.setRGB(g * 1.1, g * 1.25, g * 1.4), st * .85);
  mix3(U.uSunCol.value, [1, .42, .14], [1, .93, .8], smooth(.0, .36, e)).multiplyScalar(smooth(-.06, .05, e) * (1 - st * .95));
  U.uCloud.value = .47 + .36 * st; U.uNight.value = nite * (1 - st); U.uFlash.value = W.flash;
  mix3(U.uCloudLit.value, [.03, .038, .06], [1.05, 1.05, 1.06], day).lerp(_c.setRGB(1.15, .55, .32), dusk * .7).multiplyScalar(1 - st * .7); mix3(U.uCloudDark.value, [.008, .012, .024], [.42, .5, .6], day).lerp(_c.setRGB(.34, .2, .27), dusk * .7).multiplyScalar(1 - st * .6);
  const ash = W.ash || 0; if (ash) { const q = .05 + .5 * day; U.uZen.value.lerp(_c.setRGB(q * .22, q * .3, q * .24), .8); U.uHor.value.lerp(_c.setRGB(q * .72, q * .82, q * .5), .78); U.uCloud.value = .74; U.uCloudLit.value.lerp(_c.setRGB(q * .8, q * .95, q * .6), .75); U.uCloudDark.value.lerp(_c.setRGB(q * .2, q * .25, q * .2), .75); U.uNight.value *= .2; }
  if (W.cold) { const q = .04 + .72 * day; U.uZen.value.lerp(_c.setRGB(q * .34, q * .5, q * .74), .6); U.uHor.value.lerp(_c.setRGB(q * .8, q * .94, q * 1.08), .7); U.uCloud.value = .62; }
  const s = LIGHT.sun, sunOn = e > -.03; if (sunOn) { s.color.copy(U.uSunCol.value); const m = Math.max(s.color.r, .001); s.color.multiplyScalar(1 / m); s.intensity = 3.7 * smooth(-.03, .16, e) * (1 - st * .9); } else { s.color.setRGB(.5, .66, 1); s.intensity = .42 * smooth(-.03, -.14, e) * (1 - st * .5); }
  s.color.lerp(_c.setRGB(.8, .9, 1.2), clamp(W.flash)); s.intensity += W.flash * 2.2;
  if (ash) s.intensity *= .72; const dir = sunOn ? sd : U.uMoon.value, D = V3().copy(dir); D.y = Math.max(D.y, .09); D.normalize(); const tx = 84 / s.shadow.mapSize.x * 4; // gölge titremesini önle
  const f = V3(Math.round(focus.x / tx) * tx, Math.round(focus.y), Math.round(focus.z / tx) * tx); s.target.position.copy(f); s.position.copy(f).addScaledVector(D, 130);
  LIGHT.hemi.color.copy(U.uHor.value).lerp(U.uZen.value, .4); LIGHT.hemi.intensity = .55 + nite * 1.1; LIGHT.hemi.groundColor.copy(U.uHor.value).multiply(W.cold ? _c.setRGB(.6, .66, .74) : _c.setRGB(.62, .52, .36));
  SEAU.uLight.value.copy(U.uHor.value).multiplyScalar(.75).add(_c.copy(s.color).multiplyScalar(s.intensity * .16 * Math.max(D.y, .15))); SEAU.uAmp.value = lerp(1, 6, st); SHARED.uWind.value = 1 + st * 2;
  scene.fog.color.copy(U.uHor.value).multiplyScalar(1.1); scene.fog.density = lerp(ash ? .0026 : W.cold ? .0034 : .0021, .006, st); SEAU.uFogD.value = lerp(.0017, .0062, st);
  LIGHT.envT -= dt; if (LIGHT.envT < 0 || force) { LIGHT.envT = 14; const fl = U.uFlash.value, sc = U.uSunCol.value.clone(); U.uFlash.value = 0; U.uSunCol.value.multiplyScalar(.25); const r = LIGHT.pm.fromScene(LIGHT.es, 0, .1, 100); if (LIGHT.env) LIGHT.env.dispose(); LIGHT.env = r; scene.environment = r.texture; U.uFlash.value = fl; U.uSunCol.value.copy(sc); }
  scene.environmentIntensity = .8;
}

// --- Parçacıklar: duman, kıvılcım, serpinti, tüy, yağmur
const FX = {
  init(scene) {
    const mk = (n, add) => {
      const g = new THREE.BufferGeometry(), o = { n, i: 0, p: new Float32Array(n * 3), c: new Float32Array(n * 4), s: new Float32Array(n), v: new Float32Array(n * 3), L: new Float32Array(n), M: new Float32Array(n).fill(1), g: new Float32Array(n), a: new Float32Array(n), gr: new Float32Array(n) };
      g.setAttribute('position', new THREE.BufferAttribute(o.p, 3)); g.setAttribute('pc', new THREE.BufferAttribute(o.c, 4)); g.setAttribute('ps', new THREE.BufferAttribute(o.s, 1));
      const m = new THREE.ShaderMaterial({ uniforms: { t: { value: TEX.soft }, k: FX.scale }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'attribute vec4 pc; attribute float ps; uniform float k; varying vec4 c; void main(){ c=pc; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=ps*k/max(-p.z,.1); }', fragmentShader: 'uniform sampler2D t; varying vec4 c; void main(){ float a=texture2D(t,gl_PointCoord).a*c.a; if(a<.004) discard; gl_FragColor=vec4(c.rgb,a); }' });
      o.m = new THREE.Points(g, m); o.m.frustumCulled = false; o.m.renderOrder = 5; scene.add(o.m); return o;
    };
    this.norm = mk(900, false); this.add = mk(400, true);
    const fs = new THREE.Shape(); fs.moveTo(0, -.06); fs.quadraticCurveTo(.03, 0, 0, .07); fs.quadraticCurveTo(-.03, 0, 0, -.06); this.fe = new THREE.InstancedMesh(new THREE.ShapeGeometry(fs), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }), 140); this.fe.frustumCulled = false; this.fe.castShadow = false; this.fd = [...Array(140)].map(() => ({ l: 0 })); for (let i = 0; i < 140; i++) { this.fe.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.fe.setColorAt(i, _c.set(0xffffff)); } scene.add(this.fe); this.fi = 0;
    const rn = IS_TOUCH ? 2500 : 7000, rp = new Float32Array(rn * 6), re = new Float32Array(rn * 2); for (let i = 0; i < rn; i++) { const x = rnd(40), y = rnd(24), z = rnd(40); rp.set([x, y, z, x, y, z], i * 6); re[i * 2 + 1] = 1; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('e', new THREE.BufferAttribute(re, 1));
    this.rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ uniforms: { uTime: SHARED.uTime, o: { value: 0 }, f: SKYU.uFlash }, transparent: true, depthWrite: false, vertexShader: 'attribute float e; uniform float uTime; void main(){ vec3 p=position; p.y-=uTime*17.; p.x+=uTime*5.; vec3 b=vec3(40.,24.,40.); p=mod(p-cameraPosition+b*.5,b)-b*.5+cameraPosition; p+=e*vec3(-.16,.55,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float o,f; void main(){ gl_FragColor=vec4(vec3(.2,.25,.32)*(1.+f*1.5),o); }' })); this.rain.frustumCulled = false; this.rain.visible = false; this.rain.renderOrder = 6; scene.add(this.rain);
  },
  scale: { value: 900 },
  emit(k, p, v, c, size, life, o = {}) { const q = this[k], i = q.i = (q.i + 1) % q.n; q.p.set([p.x, p.y, p.z], i * 3); q.v.set([v.x, v.y, v.z], i * 3); _c.set(c); const m = o.boost || 1; q.c.set([_c.r * m, _c.g * m, _c.b * m, 0], i * 4); q.s[i] = size; q.L[i] = life; q.M[i] = life; q.g[i] = o.g || 0; q.a[i] = o.a ?? 1; q.gr[i] = o.grow || 0; },
  splash(p, k = 1) { for (let i = 0; i < 26 * k; i++) { const a = rnd(6.28), r = rnd(.3, 1.6) * k; this.emit('norm', p, V3(Math.cos(a) * r, rnd(1.5, 4.5) * Math.sqrt(k), Math.sin(a) * r), 0xe6f4f6, rnd(.04, .12), rnd(.5, 1), { g: 9, a: .8 * (W.day * .8 + .2) }); } for (let i = 0; i < 5; i++) this.emit('norm', p, V3(rnd(-.6, .6), rnd(.5, 1), rnd(-.6, .6)), 0xdcecef, .3 * k, .6, { grow: 1.4, a: .3 * (W.day * .8 + .2) }); },
  dust(p, c = 0xcbb48a) { for (let i = 0; i < 9; i++) this.emit('norm', p, V3(rnd(-.7, .7), rnd(.5, 2), rnd(-.7, .7)), c, rnd(.08, .2), rnd(.4, .9), { g: 2.5, grow: .7, a: .55 * (W.day * .8 + .2) }); },
  feathers(p, v, cols, n = 16) { for (let i = 0; i < n; i++) { const k = this.fi = (this.fi + 1) % 140; this.fd[k] = { l: rnd(2, 5), p: p.clone(), v: V3(rnd(-2, 2), rnd(-1, 2.5), rnd(-2, 2)).addScaledVector(v, .35), a: rnd(6), b: rnd(6), s: rnd(.7, 1.7) }; this.fe.setColorAt(k, _c.set(pick(cols))); } this.fe.instanceColor.needsUpdate = true; },
  clear() { for (const k of ['norm', 'add']) { this[k].L.fill(0); } },
  update(dt) {
    for (const k of ['norm', 'add']) { const q = this[k]; for (let i = 0; i < q.n; i++) { if (q.L[i] <= 0) { if (q.c[i * 4 + 3]) q.c[i * 4 + 3] = 0; continue; } q.L[i] -= dt; const j = i * 3; q.v[j + 1] -= q.g[i] * dt; q.p[j] += q.v[j] * dt; q.p[j + 1] += q.v[j + 1] * dt; q.p[j + 2] += q.v[j + 2] * dt; q.s[i] += q.gr[i] * dt; const t = 1 - Math.max(q.L[i], 0) / q.M[i]; q.c[i * 4 + 3] = q.a[i] * Math.min(t * 9, 1) * (1 - t); } for (const a of ['position', 'pc', 'ps']) q.m.geometry.attributes[a].needsUpdate = true; }
    const m = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); let any = false;
    this.fd.forEach((f, i) => { if (f.l <= 0) return; any = true; f.l -= dt; f.v.multiplyScalar(Math.exp(-2.4 * dt)); f.v.y -= 2 * dt; f.a += dt * 2.5; f.b += dt * 3.1; f.p.addScaledVector(f.v, dt); f.p.x += Math.sin(f.a) * dt * .5; const fl = Math.max(height(f.p.x, f.p.z), .05) + .02; if (f.p.y < fl) { f.p.y = fl; f.v.set(0, 0, 0); } const s = f.l > 0 ? f.s * Math.min(1, f.l) : 0; m.compose(f.p, Q.setFromEuler(E.set(f.a, f.b, 0)), V3(s, s, s)); this.fe.setMatrixAt(i, m); }); if (any) this.fe.instanceMatrix.needsUpdate = true;
    this.rain.visible = W.storm > .05; this.rain.material.uniforms.o.value = .5 * W.storm;
  }
};
