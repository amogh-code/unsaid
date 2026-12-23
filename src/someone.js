// SOMEONE: the side that knows the truth.
//
// An invented person. Everything about their inner life is decided from one
// random seed before the visitor arrives, and nothing in this file ever looks
// at a score. It only answers one question: given what just happened to them,
// what do they feel now?

export function rng(seed) {              // small, fast, repeatable
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  f.normal = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(6.283185307 * f());
  return f;
}
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

// How hopes and results turn into a feeling. The shape and the ratio come from
// the happiness equation (Rutledge et al. 2014; ratio of the two weights from
// the replication by Vanhasbroeck et al. 2021: 0.06 for what was expected, 0.15
// for the surprise). Rearranged: a feeling is what you got, minus 0.6 of what
// you hoped for, plus whatever is still with you from before.
export const HOPE = 0.6;

export function invent(seed, clips, scenes) {
  const r = rng(seed);
  const kinds = r.shuffle(['afraid', 'amused', 'calm', 'bored', 'wild']);
  if (kinds[0] === 'wild') [kinds[0], kinds[2]] = [kinds[2], kinds[0]];        // nobody starts with the hard one
  const used = new Set(), strangers = kinds.map(k => { const c = r.shuffle(clips.filter(c => c.kind === k && !used.has(c.person)))[0]; used.add(c.person); return c.id; });
  const near = scenes.filter(s => s.near), far = scenes.filter(s => !s.near);
  const sc = r.shuffle([r.pick(near), r.pick(far)]).map(s => ({ id: s.id, truth: Math.floor(r() * 4), order: r.shuffle([0, 1, 2, 3]), moves: r.shuffle(s.moves.map((_, i) => i)) }));
  return {
    seed,
    space: r.range(.60, .80),            // how much room they need at first (1 = the whole mirror)
    speed: r.range(.16, .30),            // how fast you may come without it feeling like an attack
    thaw: r.range(.062, .088),            // how fast calm company turns into trust
    fearStyle: r() < .5 ? 'freeze' : 'flutter', // what fear looks like on them
    carry: r.range(.5, .85),             // how much of a feeling is still there at the next event
    panic: r.range(23, 27),              // breaths a minute when it all gets too much
    rest: r.range(7, 8.5),               // breaths a minute when they are at peace
    strangers, scenes: sc, feelings: [r.shuffle([0, 1, 2, 3, 4]), r.shuffle([0, 1, 2, 3, 4])],
  };
}

// ---------- coming closer ----------
// p is you, s is them; distances are in mirror radii.
export class Shy {
  constructor(who) { this.w = who; this.fear = .12; this.trust = 0; this.hurt = 0; this.touch = 0; this.touched = false; this.lean = 0; this.t = 0; this.vin = 0; this.flinches = 0; this.up = false; }
  room() { return this.w.space * (1 - .9 * this.trust); }
  step(dt, d, v, present) {              // d distance, v closing speed, present: are you there at all
    const w = this.w; this.t += dt; this.vin += (v - this.vin) * Math.min(1, dt * 14);
    const R = this.room(), near = Math.exp(-Math.max(0, d - .15) / .55);
    const rush = present ? Math.max(0, this.vin - w.speed * (1 + 1.4 * this.trust)) * near : 0;
    const crowd = present ? Math.max(0, (R - d) / Math.max(R, .12)) : 0;
    const s = 2.6 * rush + 1.5 * Math.pow(crowd, 1.4);
    this.fear = clamp(this.fear + (s * (1 - this.fear) - this.fear / 1.7) * dt);
    const f = this.fear, close = present && d < R + .42 && d > R * .72;
    if (close && f < .28) this.trust = clamp(this.trust + w.thaw * (1 - .35 * this.trust) * (1 - f) * dt * 1.15);
    if (f > .5) this.trust = clamp(this.trust - .16 * (f - .5) * dt);
    this.hurt += Math.max(0, f - .14) * dt;
    if (!this.up && f > .36) { this.up = true; this.flinches++; } else if (this.up && f < .22) this.up = false;
    this.lean += ((this.trust > .25 && f < .25 ? .10 * this.trust : 0) - .22 * f - this.lean) * Math.min(1, dt * 3);
    if (present && d < .17 && f < .5) this.touch += dt; else this.touch = Math.max(0, this.touch - dt * 2);
    if (this.touch > .9) this.touched = true;
    return this;
  }
  // what can be seen from outside
  signs() {
    const f = this.fear, freeze = this.w.fearStyle === 'freeze';
    return { breathRate: freeze ? 13 - 9 * f : 13 + 20 * f - 3 * this.trust, breathDepth: freeze ? Math.max(.06, 1 - 1.35 * f) : 1 - .45 * f, heart: freeze ? 66 - 8 * f : 66 + 62 * f, unrest: freeze ? .02 : clamp(.05 + 1.1 * f), warmth: .30 + .55 * this.trust - .75 * f, size: 1 - .34 * f + .12 * this.trust };
  }
}

// ---------- fortunes ----------
export function fortunes(seed, carry, n = 12) {
  // twelve events whose hopes, results and your own luck don't move together,
  // so each one's pull on your guesses can be told apart afterwards
  const r = rng(seed ^ 0x51ED27), H = [2, 3, 4, 5, 6, 7, 8, 9], corr = (a, b) => { const m = x => x.reduce((s, v) => s + v, 0) / x.length, A = m(a), B = m(b); let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - A) * (b[i] - B); aa += (v - A) ** 2; bb += (b[i] - B) ** 2; }); return ab / Math.sqrt(aa * bb + 1e-9); };
  let best = null, score = 1e9;
  for (let k = 0; k < 260; k++) {
    const hope = Array.from({ length: n }, () => r.pick(H)), got = hope.map(h => clamp(Math.round(h + r.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 0])), 0, 10)), you = Array.from({ length: n }, () => r.pick([0, 1, 2, 8, 9, 10]));
    const mood = moods(hope, got, carry), before = mood.map((_, i) => i ? mood[i - 1] : 0);
    const c = Math.abs(corr(hope, got)) * 1.3 + Math.abs(corr(got, you)) + Math.abs(corr(hope, you)) + Math.abs(corr(mood, you)) * 1.4 + .8 * Math.abs(corr(before, you)) + .5 * Math.abs(corr(before, got)) + .5 * Math.abs(corr(before, hope));
    if (c < score) { score = c; best = { hope, got, you, mood }; }
  }
  return best;
}
export const scaled = m => Math.tanh(m / 6);
export function moods(hope, got, carry) {   // -1 (as low as it gets) to 1; 5 out of 10 is neither here nor there
  let m = 0; return hope.map((h, i) => scaled(m = m * carry + (got[i] - 5) - HOPE * (h - 5)));
}

// ---------- holding ----------
// Their breath is an oscillator. It can only be pulled by a rhythm close to its
// own (Adler's locking condition), so a calm breath from far away does nothing.
export class Panicking {
  constructor(who, trust = .6) { this.w = who; this.rate = who.panic; this.phase = 0; this.sync = 0; this.safety = 0; this.hurt = 0; this.together = 0; this.t = 0; this.best = who.panic; this.shocked = false; this.shockAt = 0; this.back = 0; this.done = false; this.low = 0; this.reach = 4.6 + 2.2 * trust; this.alone = 0; }
  pull() { return this.reach; }              // breaths a minute apart they can still follow
  step(dt, you) {                            // you = {phase (0..1), rate, on}
    this.t += dt; const w = this.w, TAU = 6.283185307;
    const gap = you.on ? you.rate - this.rate : 99, locked = Math.abs(gap) < this.pull();
    const diff = you.on ? Math.sin(TAU * (you.phase - this.phase)) : 0, cos = you.on ? Math.cos(TAU * (you.phase - this.phase)) : 0;
    const k = locked ? 1.9 : .25;            // radians a second
    this.phase = (this.phase + (this.rate / 60 + (you.on ? k * diff / TAU : 0)) * dt + 1) % 1;
    const s = you.on && locked ? Math.max(0, cos) : 0; this.sync += (s - this.sync) * Math.min(1, dt * 1.4);
    if (this.sync > .55) { this.together += dt; this.safety = clamp(this.safety + dt / 34); this.alone = 0; } else { this.alone += dt; this.safety = clamp(this.safety - dt / 120); }
    const pullTo = w.panic - (w.panic - w.rest) * this.safety;
    const drift = this.sync > .5 ? (you.rate - this.rate) * .55 * this.sync + (pullTo - this.rate) * .05 : (Math.min(w.panic, pullTo + 3) - this.rate) * .14;
    this.rate = clamp(this.rate + drift * dt, w.rest - 1, w.panic + 3);
    this.hurt += clamp((this.rate - w.rest) / (w.panic - w.rest)) * (1 - this.sync) * dt;
    this.best = Math.min(this.best, this.rate);
    if (!this.shocked && (this.rate < 13.5 && this.t > 16 || this.t > 46)) this.shock();
    if (this.shocked && !this.back && this.t - this.shockAt > .8 && this.sync > .5 && this.rate > 0 && locked) { this.hold = (this.hold || 0) + dt; if (this.hold > 1.2) this.back = this.t - this.shockAt - 1.2; } else if (this.shocked && !this.back) this.hold = 0;
    this.low = this.shocked && this.back && this.rate < w.rest + 2.4 && this.sync > .55 ? this.low + dt : 0;
    if (this.low > 5 || this.t > 105) this.done = true;
    return this;
  }
  shock() { this.shocked = true; this.shockAt = this.t; this.beforeShock = this.rate; this.rate = this.w.panic - 1; this.safety *= .45; this.sync *= .2; this.phase = (this.phase + .5) % 1; }
}

// ---------- the seal ----------
// The truth is locked before you begin: its fingerprint is taken at the start
// and anyone can check at the end that nothing was changed to suit an answer.
export async function seal(who) {
  const txt = JSON.stringify(who), b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
