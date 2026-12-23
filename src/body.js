// Turns a state of being into weather. Everyone in Unsaid, real or invented, is
// drawn by this one function, so what you learn to read in one you can use on all.

export function weather(air, x, y, R, s, dt) {
  // s: breath -1..1, flow (+ in, - out), warmth -1..1, unrest 0..1, size, smile 0..1, frown 0..1
  const r = R * (.27 + .055 * s.breath) * (s.size ?? 1), w = Math.max(-1, Math.min(1, s.warmth)), u = Math.max(0, Math.min(1.2, s.unrest));
  const k = 1 - Math.exp(-dt * 9), t = w >= 0 ? .16 + .62 * w : .10 + .85 * w;
  air.body(x, y, t, u * .55, r, k, .03 + .22 * u);
  const dir = t >= 0 ? 1 : -1, out = Math.max(0, -s.flow);
  if (out > .02) { air.push(x, y + dir * r * .5, 0, dir * out * R * dt * 5.2, r * .9); air.puff(x, y + dir * r * .75, t * out * dt * 5, u * out * dt * 2, r * .62); }
  if (s.smile > .03) for (const q of [-1, 1]) { air.push(x + q * r * .85, y + r * .2, q * s.smile * R * dt * 1.6, s.smile * R * dt * 7.5, r * .42); air.puff(x + q * r * .8, y + r * .35, s.smile * dt * 5.2, .1 * dt, r * .3); }
  if (s.frown > .03) for (const q of [-1, 1]) { air.push(x + q * r * .5, y - r * .5, 0, -s.frown * R * dt * 5.0, r * .4); air.puff(x + q * r * .55, y - r * .6, -s.frown * dt * 5.0, s.frown * dt * .8, r * .3); }
}
const dec = b => { const s = atob(b), a = new Float32Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) / 255; return a; };
export function recording(c) {               // a stretch of a real person's body, ready to ask "what now?"
  const ch = { breath: dec(c.breath), skin: dec(c.skin), smile: dec(c.smile), frown: dec(c.frown) }, n = ch.breath.length, hz = n / c.secs;
  const at = (a, t) => { const x = Math.max(0, Math.min(n - 1.001, t * hz)), i = x | 0, f = x - i; return a[i] * (1 - f) + a[i + 1] * f; };
  return { secs: c.secs, beats: c.beats.map(b => b / 1000), at: t => { const b = at(ch.breath, t) * 2 - 1, b0 = at(ch.breath, t - .1) * 2 - 1, b1 = at(ch.breath, t + .1) * 2 - 1; return { breath: b, flow: (b1 - b0) / .2 * .45, skin: at(ch.skin, t), smile: at(ch.smile, t), frown: at(ch.frown, t) }; } };
}
// Someone who breathes on their own. Give it signs (rates, warmth, unrest) and
// it keeps the breath and the heart going between frames.
export class Living {
  constructor(sound) { this.b = Math.random(); this.h = 0; this.sound = sound; this.warm = 0; this.stir = 0; }
  step(stage, sg, dt, u = 0, v = 0, scale = 1, loud = 1) {
    const k = Math.min(1, dt * 4); this.warm += (sg.warmth - this.warm) * k; this.stir += (sg.unrest - this.stir) * k;
    this.b += sg.breathRate / 60 * dt; const a = 6.2832 * this.b, breath = -Math.cos(a) * sg.breathDepth, flow = Math.sin(a) * sg.breathDepth * Math.min(1.2, sg.breathRate / 14);
    this.h += sg.heart / 60 * dt; if (this.h >= 1) { this.h -= 1; stage.beat(u, v, .3 + .6 * this.stir); this.sound?.beat(loud * (.35 + .5 * this.stir)); }
    this.sound?.breath(flow, loud * .8); this.sound?.mood(this.warm, this.stir, loud);
    stage.person({ breath, flow, warmth: this.warm, unrest: this.stir, size: sg.size, smile: 0, frown: 0 }, dt, u, v, scale);
  }
}
