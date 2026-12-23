// Everything you hear is made here, from a few oscillators and filtered noise.
// Warm feelings sit on a clean chord, cold ones rub against a note next door.

export class Sound {
  constructor() { this.on = localStorage.getItem('unsaid.sound') !== 'off'; this.c = null; }
  start(c = new (window.AudioContext || window.webkitAudioContext)()) {
    if (this.c) { this.c.resume?.(); return; }
    this.c = c; const g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    const limit = c.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(c.destination);
    this.out = g(this.on ? .9 : 0, limit);
    // a room: noise dying away
    const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * t); d[i] = lp * Math.pow(1 - t, 3.2); } }
    this.wet = c.createConvolver(); this.wet.buffer = ir; this.wet.connect(g(.55, this.out));
    const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.noise = nb;
    // breath
    const bs = c.createBufferSource(); bs.buffer = nb; bs.loop = true; this.bf = c.createBiquadFilter(); this.bf.type = 'bandpass'; this.bf.frequency.value = 500; this.bf.Q.value = .8; this.bg = g(0, this.out); this.bg.connect(this.wet); bs.connect(this.bf); this.bf.connect(this.bg); bs.start();
    // the chord a feeling makes
    this.mf = c.createBiquadFilter(); this.mf.type = 'lowpass'; this.mf.frequency.value = 420; this.mf.Q.value = .4; this.mg = g(0, this.out); this.mg.connect(this.wet); this.mf.connect(this.mg);
    this.v = {}; for (const [k, f, type] of [['root', 110, 'triangle'], ['fifth', 164.8, 'sine'], ['third', 277.2, 'sine'], ['top', 329.6, 'sine'], ['rub', 116.5, 'triangle'], ['low', 55, 'sine']]) { const o = c.createOscillator(), a = g(0, this.mf); o.type = type; o.frequency.value = f; o.connect(a); o.start(); this.v[k] = { o, a }; }
    this.shake = 0;
  }
  toggle(v = !this.on) { this.on = v; localStorage.setItem('unsaid.sound', v ? 'on' : 'off'); if (this.c) { this.c.resume?.(); this.out.gain.setTargetAtTime(v ? .9 : 0, this.c.currentTime, .08); } return v; }
  set(p, v, t = .08) { p.setTargetAtTime(v, this.c.currentTime, t); }
  hush(t = .5) { if (!this.c) return; this.set(this.bg.gain, 0, t); this.set(this.mg.gain, 0, t); }
  breath(flow, amount = 1) { if (!this.c) return; const a = Math.min(1, Math.abs(flow)); this.set(this.bg.gain, .16 * amount * Math.pow(a, 1.3), .05); this.set(this.bf.frequency, flow > 0 ? 760 : 430, .08); }
  mood(warm, stir, level = 1) {
    if (!this.c) return; const w = Math.max(0, warm), k = Math.max(0, -warm), T = this.c.currentTime; this.shake += .35 + stir;
    const tr = 1 - .5 * stir * (.5 + .5 * Math.sin(this.shake * 1.7) * Math.sin(this.shake * .63));
    this.set(this.mg.gain, .15 * level * tr, .06); this.set(this.mf.frequency, 300 + 900 * w + 700 * stir, .12);
    const s = (n, v) => this.v[n].a.gain.setTargetAtTime(v, T, .12); s('root', .5); s('low', .35 * k + .15); s('fifth', .30 * (1 - k)); s('third', .30 * w); s('top', .20 * w * w); s('rub', .42 * k);
  }
  note(f, { at = 0, len = .5, gain = .1, type = 'sine', to = 0, wet = true } = {}) {
    if (!this.c) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * .8);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(gain, t + .008); a.gain.exponentialRampToValueAtTime(.0002, t + len); o.connect(a); a.connect(this.out); if (wet) a.connect(this.wet); o.start(t); o.stop(t + len + .05);
  }
  beat(k = 1) { this.note(96, { to: 48, len: .17, gain: .34 * k, type: 'triangle', wet: false }); this.note(80, { at: .15, to: 44, len: .15, gain: .18 * k, type: 'triangle', wet: false }); }
  tap(u = 0) { this.note(520 * Math.pow(2, u / 2), { len: .12, gain: .05, type: 'triangle' }); }
  chord(kind = 'warm') { const F = kind === 'warm' ? [220, 277.2, 329.6, 440] : kind === 'cold' ? [196, 207.7, 293.7] : [220, 329.6]; F.forEach((f, i) => this.note(f, { at: i * .07, len: 2.4, gain: .075 })); }
  slam() { if (!this.c) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), t = c.currentTime; s.buffer = this.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(120, t + .3); a.gain.setValueAtTime(.8, t); a.gain.exponentialRampToValueAtTime(.001, t + .5); s.connect(f); f.connect(a); a.connect(this.out); a.connect(this.wet); s.start(t); s.stop(t + .6); this.note(70, { to: 34, len: .4, gain: .6 }); }
  // a voice in the next room: you can't hear the words, only how they're said
  voice(text, warm, stir) {
    if (!this.c) return; const c = this.c, n = Math.max(2, Math.min(11, Math.round(text.replace(/[^aeiouy]/gi, '').length * .8))), step = .20 - .07 * stir + .03 * Math.max(0, -warm), base = 150 + 45 * stir + 18 * warm, t0 = c.currentTime + .05;
    const o = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), lp = c.createBiquadFilter(), a = c.createGain(); o.type = 'sawtooth'; f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 6; lp.type = 'lowpass'; lp.frequency.value = 620;
    a.gain.value = 0; o.connect(f1); o.connect(f2); f1.connect(lp); f2.connect(lp); lp.connect(a); a.connect(this.out); a.connect(this.wet);
    for (let i = 0; i < n; i++) { const t = t0 + i * step * (1 + .18 * Math.sin(i * 2.3)), k = i / (n - 1); const p = base * Math.pow(2, (warm < 0 ? -.35 * k : .12 * Math.sin(k * 5) + .1 * k) + .05 * Math.sin(i * 4.1) * (1 + 2 * stir)); o.frequency.setTargetAtTime(p, t, .03); f1.frequency.setTargetAtTime([420, 560, 330, 480][i % 4], t, .03); f2.frequency.setTargetAtTime([1100, 900, 1300, 800][i % 4], t, .03); a.gain.setTargetAtTime(.5, t, .025); a.gain.setTargetAtTime(.06, t + step * .55, .035); }
    const end = t0 + n * step * 1.2; a.gain.setTargetAtTime(0, end, .06); o.start(t0); o.stop(end + .5);
  }
}
