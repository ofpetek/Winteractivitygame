// Kuşların yaşamı: uçma, konma, yüzme, kaçma, düşme
'use strict';
const FLOCK = { p: V3(0, 42, -400), d: V3(0, 0, 1), wait: 6, alive: 0 };
const listener = () => G.cam.getWorldPosition(V3());
function sound3(fn, p, v = 1) { const L = listener(), d = p.distanceTo(L), r = V3(1, 0, 0).applyQuaternion(G.cam.getWorldQuaternion(new THREE.Quaternion())), pan = p.clone().sub(L).normalize().dot(r); const k = v / (1 + d * d / 500); if (k > .03) SND[fn](k, pan * .8); }
class Bird {
  constructor(type, i) { this.type = type; this.o = BIRDS[type]; this.i = i; this.g = makeBird(type); G.scene.add(this.g); this.p = this.g.position; this.v = V3(0, 0, 1); this.t = V3(); this.ph = rnd(6); this.fold = 0; this.bank = 0; this.call = rnd(4, 20); this.spawn(true); }
  get alive() { return !['dead', 'gone'].includes(this.st); }
  spot() {   // konacak yer
    for (let k = 0; k < 40; k++) {
      if (this.type === 'karga' && W.trees.length) return pick(W.trees).clone();
      if (this.type === 'marti') { if (Math.random() < .28) { const q = pick(W.perch); return q.clone(); } if (Math.random() < .3 && W.rocks.length) { const r = pick(W.rocks); return V3(r.p.x, r.p.y + r.s * .78, r.p.z); } const q = shorePoint(SOUTH + rnd(-1.6, 1.6), rnd(1, 11)); q.y = height(q.x, q.z); if (q.y > .25) return q; }
      if (this.type === 'ordek') { const a = rnd(6.28), r = rnd(12), q = V3(LAKE.x + Math.cos(a) * r, 0, LAKE.z + Math.sin(a) * r); if (height(q.x, q.z) < -.5) return q; }
      if (this.type === 'keklik') { const a = rnd(6.28), r = rnd(25, 88), q = V3(Math.cos(a) * r, 0, Math.sin(a) * r); q.y = height(q.x, q.z); if (q.y > 2.4 && q.y < 9 && slopeAt(q.x, q.z) < .3) return q; }
    } return V3(0, height(0, 40), 40);
  }
  spawn(first) {
    this.g.visible = true; this.g.rotation.set(0, rnd(6), 0); this.picked = false;
    if (this.type === 'kaz') { this.st = 'form'; const k = Math.ceil(this.i / 2), s = this.i % 2 ? 1 : -1; this.off = V3(s * k * 1.9, rnd(-.4, .4), -k * 1.7); return; }
    if (first && this.type !== 'marti' || first && Math.random() < .5) { this.p.copy(this.spot()); this.land(); return; }
    const a = rnd(6.28); this.p.set(Math.cos(a) * 190, rnd(18, 40), Math.sin(a) * 190); this.fly();
  }
  land() { this.st = this.type === 'ordek' ? 'swim' : 'sit'; this.v.set(0, 0, 0); this.wait = rnd(8, 30); this.yaw = this.g.rotation.y; this.walk = 0; this.g.rotation.x = this.g.rotation.z = 0; }
  fly(from) {
    this.st = 'air'; this.fear = from ? rnd(4, 8) : 0; this.landing = false; this.air = this.type === 'keklik' ? rnd(2.5, 4) : this.type === 'marti' ? rnd(18, 60) : rnd(8, 24);
    if (from) { const d = this.p.clone().sub(from); d.y = 0; d.normalize().applyAxisAngle(V3(0, 1, 0), rnd(-.7, .7)); this.t.copy(this.p).addScaledVector(d, this.type === 'keklik' ? 45 : 90); this.t.y = Math.max(height(this.t.x, this.t.z), 0) + (this.type === 'keklik' ? 5 : rnd(14, 26)); this.v.copy(d).multiplyScalar(3); this.v.y = 4.5; sound3('flap', this.p, this.type === 'keklik' ? 1.5 : .8); }
    else this.wander(); if (this.v.lengthSq() < 1) this.v.set(rnd(-2, 2), 3, rnd(-2, 2));
  }
  wander() { const a = rnd(6.28), r = this.type === 'marti' ? rnd(45, 135) : this.type === 'ordek' ? rnd(20, 90) : rnd(85), x = Math.cos(a) * r, z = this.type === 'marti' ? Math.abs(Math.sin(a) * r) + 10 : Math.sin(a) * r; this.t.set(x, Math.max(height(x, z), 0) + (this.type === 'marti' ? rnd(7, 24) : rnd(7, 15)), z); }
  hit(dir) { this.st = 'dead'; this.v.multiplyScalar(.55).addScaledVector(dir, 3.5); this.spin = V3(rnd(-7, 7), rnd(-4, 4), rnd(-7, 7)); this.dt = 0; this.rest = false; FX.feathers(this.p, this.v, this.o.fe, this.type === 'kaz' ? 24 : 16); SND.burst('bandpass', 700, 260, .12, .35); }
  update(dt, pl) {
    const g = this.g, p = this.p; this.ph += dt;
    if (this.st === 'gone') { if ((this.wait -= dt) < 0) { if (this.type !== 'kaz') this.spawn(false); } return; }
    if (this.st === 'dead') {
      this.dt += dt; const fl = Math.max(height(p.x, p.z), 0);
      if (!this.rest) { this.v.y -= 9.8 * dt; this.v.multiplyScalar(Math.exp(-.35 * dt)); p.addScaledVector(this.v, dt); g.rotation.x += this.spin.x * dt; g.rotation.z += this.spin.z * dt; g.rotation.y += this.spin.y * dt; poseWings(g, Math.sin(this.ph * 9) * .5, .35); if (Math.random() < dt * 5) FX.feathers(p, V3(), this.o.fe, 1);
        if (p.y < fl + .06) { this.rest = true; this.water = height(p.x, p.z) < -.1; if (this.water) { FX.splash(V3(p.x, .05, p.z), .8); sound3('splash', p); } else { FX.dust(V3(p.x, fl + .1, p.z)); FX.feathers(V3(p.x, fl + .3, p.z), V3(), this.o.fe, 6); } g.rotation.set(0, g.rotation.y, PI * .94); } }
      else { poseWings(g, -.5, .55); if (this.water) { p.y = waveH(p.x, p.z) + .05; const r = Math.hypot(p.x, p.z); if (height(p.x, p.z) < -.35 && Math.hypot(p.x - LAKE.x, p.z - LAKE.z) > 30) { p.x -= p.x / r * dt * 1.1; p.z -= p.z / r * dt * 1.1; } else if (Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < 30 && height(p.x, p.z) < -.35) { const d = V3(pl.x - p.x, 0, pl.z - p.z).normalize(); p.addScaledVector(d, dt * .7); } } else p.y = fl + .1; }
      if (this.dt > 150) this.remove(); return;
    }
    const dP = p.distanceTo(pl); if ((this.call -= dt) < 0) { this.call = rnd(7, 30); const s = { marti: 'gull', karga: 'crow', ordek: 'duck', kaz: 'goose', keklik: 'partridge' }[this.type]; if (dP < 110) sound3(s, p, 1); }
    if (this.st === 'form') { const d = FLOCK.d, r = V3(d.z, 0, -d.x), q = FLOCK.p.clone().addScaledVector(r, this.off.x + Math.sin(this.ph * .5 + this.i) * .3).addScaledVector(d, this.off.z); q.y += this.off.y + Math.sin(this.ph * .9 + this.i) * .35; if (this.fear > 0) { this.fear -= dt; q.addScaledVector(r, Math.sign(this.off.x || 1) * 5).y += 5; } p.lerp(q, p.distanceTo(q) > 60 ? 1 : 1 - Math.exp(-2 * dt)); g.visible = FLOCK.wait <= 0; g.rotation.set(0, Math.atan2(d.x, d.z), 0); poseWings(g, Math.sin(this.ph * 7.5 + this.i), 0); this.v.copy(d).multiplyScalar(13); return; }
    if (this.st === 'sit' || this.st === 'swim') {
      const scare = { marti: 6, karga: 11, keklik: 7.5, ordek: 11 }[this.type] * (G.crouch ? .55 : G.running ? 1.35 : 1); if (dP < scare) { this.fly(pl); return; }
      if ((this.wait -= dt) < 0) { if (this.type === 'keklik') this.wait = rnd(10, 30); else { this.fly(); return; } }
      this.fold = damp(this.fold, 1, 7, dt); poseWings(g, 0, this.fold);
      if (this.st === 'swim') { this.yaw += Math.sin(this.ph * .3 + this.i) * dt * .5; const nx = p.x + Math.sin(this.yaw) * dt * .4, nz = p.z + Math.cos(this.yaw) * dt * .4; if (height(nx, nz) < -.4) { p.x = nx; p.z = nz; } else this.yaw += dt * 2.5; p.y = waveH(p.x, p.z) + .07; g.rotation.y = this.yaw; g.rotation.z = Math.sin(this.ph * 1.7) * .05; }
      else { const gh = height(p.x, p.z), onG = p.y - gh < .5; if (onG && this.type !== 'karga') { if ((this.walk -= dt) < -3) { this.walk = rnd(1, 3); this.yaw += rnd(-1.6, 1.6); } if (this.walk > 0) { const s = this.type === 'keklik' ? .9 : .5, nx = p.x + Math.sin(this.yaw) * s * dt, nz = p.z + Math.cos(this.yaw) * s * dt; if (height(nx, nz) > .2) { p.x = nx; p.z = nz; } else this.yaw += 2 * dt; } p.y = height(p.x, p.z) + this.o.L * .42; g.rotation.x = this.walk < -1 && this.walk > -2.2 ? .5 : Math.sin(this.ph * 14) * (this.walk > 0 ? .05 : 0); } else if (this.type === 'karga') p.y = Math.max(p.y, gh); g.rotation.y = damp(g.rotation.y, this.yaw, 5, dt); }
      return;
    }
    // havada
    this.air -= dt; this.fear = Math.max(0, this.fear - dt); const sp = (this.type === 'keklik' ? 13 : this.type === 'ordek' ? 13 : this.type === 'karga' ? 8.5 : 8) * (this.fear ? 1.3 : 1);
    if (this.air < 0 && !this.landing && !this.fear) { const s = this.type === 'keklik' ? V3(this.t.x, height(this.t.x, this.t.z), this.t.z) : this.spot(); if (s.distanceTo(pl) > 16 && (this.type !== 'keklik' || s.y > 1.5)) { this.landing = true; this.t.copy(s); this.t.y += this.type === 'ordek' ? .1 : this.o.L * .42; } else { this.air = 3; this.wander(); } }
    const to = this.t.clone().sub(p), d = to.length(); if (this.landing && d < 1.1) { p.copy(this.t); g.rotation.set(0, Math.atan2(this.v.x, this.v.z), 0); if (this.type === 'ordek') FX.splash(p, .5); this.land(); return; } if (!this.landing && d < 9) this.wander();
    const sl = this.landing ? clamp(d / 14, .22, 1) : 1; to.normalize().multiplyScalar(sp * sl); const ov = Math.atan2(this.v.x, this.v.z); this.v.lerp(to, 1 - Math.exp(-(this.landing && d < 9 ? 5 : 1.25) * dt)); if (!this.landing) this.v.y += Math.sin(this.ph * .6 + this.i) * dt * 1.2; p.addScaledVector(this.v, dt); const mn = Math.max(height(p.x, p.z), 0) + (this.landing ? .2 : 2.5); if (p.y < mn) p.y = damp(p.y, mn, 6, dt);
    const ny = Math.atan2(this.v.x, this.v.z); this.bank = damp(this.bank, clamp(-angDiff(ny, ov) / dt * .55, -.9, .9), 3, dt); g.rotation.set(clamp(-this.v.y * .06, -.5, .5), ny, this.bank); const glide = this.type === 'marti' && !this.fear && Math.sin(this.ph * .45 + this.i) > -.15 && this.v.y < 1.2; this.fold = damp(this.fold, 0, 9, dt); this.fl = damp(this.fl || 0, glide ? 0 : 1, 3, dt); const f = { marti: 9, karga: 13, keklik: 30, ordek: 24 }[this.type] * (this.fear ? 1.25 : 1); poseWings(g, lerp(.22, Math.sin(this.ph * f), this.fl), this.fold);
  }
  remove() { this.st = 'gone'; this.g.visible = false; this.wait = rnd(14, 34); }
}
const WILD = {
  list: [], init() { const k = IS_TOUCH ? .7 : 1; for (const [t, n] of [['marti', 12], ['karga', 5], ['keklik', 8], ['ordek', 7], ['kaz', 7]]) for (let i = 0; i < Math.round(n * k); i++) this.list.push(new Bird(t, i)); },
  update(dt, pl) {
    const gz = this.list.filter(b => b.type === 'kaz'); FLOCK.wait -= dt; if (FLOCK.wait <= 0) { FLOCK.p.addScaledVector(FLOCK.d, 13 * dt); if (FLOCK.p.length() > 420 && FLOCK.p.dot(FLOCK.d) > 0 || !gz.some(b => b.st === 'form')) { FLOCK.wait = rnd(18, 35); const a = rnd(6.28); FLOCK.d.set(Math.cos(a), 0, Math.sin(a)); FLOCK.p.copy(FLOCK.d).multiplyScalar(-400).add(V3(rnd(-50, 50), 0, rnd(-30, 70))); FLOCK.p.y = rnd(36, 52); gz.forEach(b => { if (b.st === 'gone' || b.st === 'form') { b.st = 'form'; b.fear = 0; } }); } }
    for (const b of this.list) b.update(dt, pl);
  },
  scare(p, r) { for (const b of this.list) { const d = b.p.distanceTo(p); if (b.st === 'form') { if (d < r * 1.6) b.fear = 3; } else if ((b.st === 'sit' || b.st === 'swim') && d < r) b.fly(p); else if (b.st === 'air' && d < r) { b.fear = Math.max(b.fear, 3); b.landing = false; } } }
};
