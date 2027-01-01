// Bütün sesler tarayıcıda üretilir; ses dosyası yoktur
'use strict';
const SND = {
  ctx: null, vol: .8, nodes: {},
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { this.ctx = new C(); } catch { return; }
    const c = this.ctx; this.ctx.resume();
    this.comp = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(this.comp); this.comp.connect(c.destination);
    const n = this.noiseBuf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // yankı
    const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .35; this.rev.connect(rg); rg.connect(this.master);
    this.nodes.sea = this.loop('lowpass', 520, .1); this.nodes.surf = this.loop('bandpass', 1500, .03); this.nodes.wind = this.loop('bandpass', 420, .03); this.nodes.rain = this.loop('highpass', 2600, 0);
    const e = c.createOscillator(), e2 = c.createOscillator(), eg = c.createGain(), lp = c.createBiquadFilter(); e.type = 'sawtooth'; e2.type = 'square'; e.frequency.value = 42; e2.frequency.value = 21.3; lp.type = 'lowpass'; lp.frequency.value = 260; eg.gain.value = 0; e.connect(lp); e2.connect(lp); lp.connect(eg); eg.connect(this.master); e.start(); e2.start();
    this.nodes.engine = { gain: eg.gain, e, e2 };
  },
  setVol(v) { this.vol = v; if (this.ctx) this.master.gain.value = v; },
  loop(type, f, g) {
    const c = this.ctx, s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; q.type = type; q.frequency.value = f; q.Q.value = .6; a.gain.value = g; s.connect(q); q.connect(a); a.connect(this.master); s.start(0, Math.random() * 2); return { gain: a.gain, f: q.frequency };
  },
  out(vol, pan = 0, wet = 0) {
    const c = this.ctx, g = c.createGain(); g.gain.value = vol; let n = g;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); n = p; }
    n.connect(this.master); if (wet) { const w = c.createGain(); w.gain.value = wet; n.connect(w); w.connect(this.rev); } return g;
  },
  burst(type, f0, f1, dur, vol, o = {}) {   // filtrelenmiş gürültü patlaması
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + (o.at || 0), s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; q.type = type; q.Q.value = o.q || .7; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    s.connect(q); q.connect(g); g.connect(this.out(vol, o.pan, o.wet)); s.start(t, Math.random() * 2); s.stop(t + dur + .05);
  },
  tone(type, f0, f1, dur, vol, o = {}) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + (o.at || 0), s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    let n = s; if (o.lp) { const q = c.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = o.lp; q.Q.value = o.q || 1.5; s.connect(q); n = q; }
    n.connect(g); g.connect(this.out(vol, o.pan, o.wet)); s.start(t); s.stop(t + dur + .05);
  },
  shot(k) {
    if (k === 'roket') this.rocket();
    if (k === 'pistol') { this.burst('lowpass', 5200, 300, .22, .8, { wet: .5 }); this.tone('triangle', 190, 45, .14, .6); }
    if (k === 'shotgun') { this.burst('lowpass', 3600, 160, .42, 1.15, { wet: .8 }); this.tone('triangle', 120, 30, .25, .9); }
    if (k === 'minigun') { this.burst('lowpass', 4200, 420, .075, .5, { wet: .12 }); this.tone('triangle', 150, 62, .055, .36); }
    if (k === 'sniper') { this.burst('lowpass', 7000, 120, .6, 1.25, { wet: 1.2 }); this.burst('highpass', 3000, 900, .08, .6); this.tone('triangle', 150, 26, .32, 1); }
  },
  click(f = 1900, v = .16, at = 0) { this.burst('bandpass', f, f * .7, .04, v, { q: 4, at }); },
  coin() { [1180, 1570, 2090].forEach((f, i) => this.tone('sine', f, f, .32, .1, { at: i * .07 })); },
  good() { [392, 523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, .4, .1, { at: i * .09, wet: .3 })); },
  splash(v = 1, pan = 0) { this.burst('bandpass', 900, 380, .45, .4 * v, { pan, q: .8 }); this.burst('highpass', 2400, 1400, .3, .14 * v, { pan, at: .04 }); },
  step(s) { if (s === 'water') this.burst('bandpass', 700, 420, .2, .12); else if (s === 'wood') this.burst('lowpass', 420, 150, .1, .28); else if (s === 'sand') this.burst('bandpass', 1100, 600, .13, .07); else this.burst('bandpass', 1900, 900, .1, .055); },
  flap(v, pan) { for (let i = 0; i < 5; i++) this.burst('bandpass', 620, 300, .07, .25 * v, { pan, at: i * .075 }); },
  gull(v, pan) { const n = 1 + Math.floor(rnd(4)), b = rnd(900, 1150); for (let i = 0; i < n; i++) { this.tone('sawtooth', b * 1.35, b * .8, .26, .1 * v, { pan, at: i * .33, lp: 1800, q: 1.3, a: .05, wet: .3 }); } },
  crow(v, pan) { for (let i = 0; i < 2 + rnd(2); i++) this.tone('sawtooth', 520, 400, .22, .13 * v, { pan, at: i * .36, lp: 1150, q: 3, a: .03 }); },
  duck(v, pan) { for (let i = 0; i < 1 + rnd(3); i++) this.tone('sawtooth', 340, 250, .13, .15 * v, { pan, at: i * .2, lp: 950, q: 3, a: .015 }); },
  goose(v, pan) { this.tone('sawtooth', 380, 520, .24, .16 * v, { pan, lp: 1000, q: 2, a: .04, wet: .4 }); },
  partridge(v, pan) { for (let i = 0; i < 4; i++) this.tone('sawtooth', 720, 560, .09, .09 * v, { pan, at: i * .13, lp: 1500, q: 4 }); },
  thunder() { this.burst('lowpass', 900, 60, 2.8, 1.3, { wet: 1, a: .05 }); this.burst('lowpass', 240, 45, 3, 1.1, { at: .35, a: .3 }); },
  crash() { this.burst('lowpass', 2600, 90, 1.1, 1.6, { wet: .8 }); for (let i = 0; i < 7; i++) this.burst('bandpass', rnd(500, 1600), 200, .16, .8, { at: rnd(.8), q: 3 }); this.tone('triangle', 90, 24, .9, 1.2); },
  horn() { for (const [f, v] of [[98, .3], [147, .2], [196, .1]]) this.tone('sawtooth', f, f * 1.01, 2.4, v, { a: .25, wet: .7, lp: 500, q: .5 }); for (let i = 0; i < 6; i++) this.burst('lowpass', 170, 55, .3, .8, { at: 2.2 + i * .42, wet: .4 }); },
  musket(v, pan) { this.burst('lowpass', 2800, 150, .45, 1.1 * v, { pan, wet: .7 }); this.tone('triangle', 110, 32, .2, .6 * v, { pan }); },
  clang(v, pan) { for (const f of [2150, 3170, 4630]) this.tone('triangle', f, f * .97, .28, .1 * v, { pan, wet: .3 }); },
  grunt(v, pan) { this.tone('sawtooth', rnd(150, 200), 95, .2, .3 * v, { pan, lp: 620, q: 2, a: .02 }); },
  yell(v, pan) { const b = rnd(190, 260); this.tone('sawtooth', b, b * 1.35, .2, .2 * v, { pan, lp: 900, q: 2, a: .03, wet: .3 }); this.tone('sawtooth', b * 1.3, b * .8, .4, .22 * v, { pan, at: .2, lp: 800, q: 2, a: .03, wet: .3 }); },
  bellow(v, pan) { const b = rnd(62, 78); this.tone('sawtooth', b * 1.3, b, 1.1, .5 * v, { pan, lp: 340, q: 3, a: .12, wet: .4 }); this.tone('sawtooth', b * 2.1, b * 1.5, .8, .2 * v, { pan, lp: 520, q: 2, a: .15, wet: .3 }); this.burst('lowpass', 420, 160, .5, .3 * v, { pan }); },
  boar(v, pan) { for (let i = 0; i < 3; i++) this.tone('sawtooth', rnd(110, 150), 85, .13, .3 * v, { pan, at: i * .17, lp: 700, q: 3, a: .01 }); if (v > .6) this.tone('sawtooth', 620, 900, .35, .1 * v, { pan, at: .5, lp: 1700, q: 2, a: .04 }); },
  bleat(v, pan) { this.tone('sawtooth', 430, 300, .38, .16 * v, { pan, lp: 1100, q: 3, a: .04, wet: .4 }); },
  snarl(v, pan) { this.tone('sawtooth', 130, 85, .6, .3 * v, { pan, lp: 800, q: 4, a: .05 }); this.burst('bandpass', 900, 400, .5, .25 * v, { pan, q: 2 }); },
  howl(v, pan) { const b = rnd(330, 400); this.tone('triangle', b * .75, b * 1.35, .7, .16 * v, { pan, a: .2, wet: .9 }); this.tone('triangle', b * 1.35, b * 1.2, 1.5, .18 * v, { pan, at: .6, a: .1, wet: .9 }); this.tone('triangle', b * 1.2, b * .7, .8, .12 * v, { pan, at: 2, a: .05, wet: .9 }); },
  roar(v, pan) { this.tone('sawtooth', 125, 62, 1.3, .5 * v, { pan, lp: 620, q: 3, a: .1, wet: .5 }); this.burst('lowpass', 900, 240, 1, .5 * v, { pan, a: .08, wet: .4 }); },
  hoof(v, pan) { this.burst('lowpass', 210, 70, .09, .5 * v, { pan }); this.burst('lowpass', 180, 60, .08, .35 * v, { pan, at: .07 }); },
  thud(v, pan) { this.burst('lowpass', 260, 45, .3, .9 * Math.min(v, 1.6), { pan }); },
  blast(v, pan) { this.burst('lowpass', 2400, 60, 1.4, 1.1 * Math.min(v, 1.6), { pan, wet: .9 }); this.tone('triangle', 95, 24, .7, .9 * Math.min(v, 1.6), { pan }); this.burst('bandpass', 1500, 300, .35, .4 * Math.min(v, 1.6), { pan, at: .05 }); },
  rocket() { this.burst('bandpass', 1700, 320, .9, 1, { wet: .6, q: .6 }); this.burst('lowpass', 1400, 90, .5, 1, { wet: .5 }); this.tone('triangle', 120, 34, .25, .8); },
  zroar(v, pan) { v = Math.min(v, 1.5); for (const [k, g] of [[1, .55], [1.5, .3], [2.02, .2]]) { this.tone('sawtooth', 62 * k, 148 * k, .7, g * v, { pan, lp: 700 * k, q: 1.6, a: .12, wet: 1 }); this.tone('sawtooth', 150 * k, 44 * k, 2.1, g * v, { pan, at: .6, lp: 560 * k, q: 1.6, a: .05, wet: 1 }); } this.burst('bandpass', 1500, 320, 2.3, .55 * v, { pan, a: .25, wet: .9, q: .9 }); this.tone('square', 31, 24, 2.4, .3 * v, { pan, a: .2 }); },
  zstep(v, pan) { v = Math.min(v, 1.6); this.burst('lowpass', 210, 34, .8, 1.5 * v, { pan, wet: .5 }); this.tone('triangle', 58, 22, .55, 1.1 * v, { pan }); },
  zcharge(v, pan) { v = Math.min(v, 1.4); this.tone('sawtooth', 70, 620, 2.3, .22 * v, { pan, lp: 900, q: 2, a: .5, wet: .5 }); this.tone('sine', 220, 1500, 2.4, .12 * v, { pan, a: .8, wet: .6 }); },
  zbeam(v, pan) { v = Math.min(v, 1.4); this.burst('bandpass', 1500, 900, 3.4, .75 * v, { pan, a: .05, q: 1.2, wet: .5 }); this.tone('sawtooth', 96, 74, 3.5, .4 * v, { pan, lp: 520, q: 1.5, a: .04, wet: .4 }); this.tone('square', 690, 560, 3.4, .06 * v, { pan, a: .04, wet: .4 }); },
  zwhoosh(v, pan) { this.burst('bandpass', 260, 900, .9, 1.1 * Math.min(v, 1.4), { pan, a: .35, q: .8, wet: .4 }); },
  cough(i) { this.burst('lowpass', 420, 110, .16, .9, { at: i }); }
};
