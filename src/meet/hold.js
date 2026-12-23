// Meeting six. It gets too much for them. Breathe with them.
import { h, clamp } from '../stage.js';
import { brief } from '../rounds.js';
import { Panicking } from '../someone.js';

// Turns press and release into a breath with a pace and a place in it.
export class Breather {
  constructor() { this.rate = 0; this.in = false; this.a = -99; this.b = -99; this.long = 0; this.n = 0; }
  press(t) { if (this.in) return; if (this.n && t - this.a < 14) { const r = clamp(60 / (t - this.a), 4, 45); this.rate = this.rate ? this.rate * .35 + r * .65 : r; } this.a = t; this.in = true; this.n++; }
  release(t) { if (!this.in) return; this.b = t; this.long = t - this.a; this.in = false; if (this.n === 1) this.rate = clamp(30 / Math.max(.3, this.long), 4, 45); }
  at(t) { const el = t - (this.in ? this.a : this.b), base = this.rate || 20, half = 30 / base, rate = el > half ? Math.max(4, 30 / el) : base; return { on: this.n > 0 && el < 9, rate, phase: (this.in ? 0 : .5) + .5 * Math.min(.98, el / half) }; }
}
export async function hold(ctx) {
  const { stage, sound, who, witness, log } = ctx;
  await brief(ctx, 'hold'); const how = 'Press to breathe in. Let go to breathe out.'; stage.wipe(); stage.say(h('h2', {}, 'Breathe with them.'), h('p', {}, how));
  const p = ctx.pan = new Panicking(who, log.closer?.trust ?? .6), y = new Breather(), ring = stage.line('circle', { r: .4, class: 'ring thick' }); let t = 0, w = .3, stir = .9, hb = 0, lost = 0, hinted = false, slammed = false, tr = 0, size = .4; const trace = [];
  const down = () => { y.press(t); }, up = () => { y.release(t); };
  const offs = [stage.on('down', down), stage.on('up', up), stage.on('key', e => { if (e.key === ' ' && !e.repeat) { e.preventDefault(); down(); } }), stage.on('keyup', e => { if (e.key === ' ') up(); })];
  await stage.until(dt => {
    t += dt; const me = y.at(t); if (y.n) p.step(dt, me); else p.phase = (p.phase + p.rate / 60 * dt) % 1;
    const panic = clamp((p.rate - who.rest) / (who.panic - who.rest)), k = Math.min(1, dt * 2.5); w += ((.85 - 1.5 * panic) - w) * k; stir += (panic * (1 - .4 * p.sync) - stir) * k;
    const a = 6.2832 * p.phase, breath = -Math.cos(a), flow = Math.sin(a); stage.person({ breath: breath * 1.5, flow: flow * .9, warmth: w, unrest: stir * .95, size: 1.02, smile: 0, frown: 0 }, dt); sound.breath(flow, .9); sound.mood(w, stir, .7);
    hb += (62 + 70 * panic) / 60 * dt; if (hb >= 1) { hb -= 1; stage.beat(0, 0, .3 + .5 * panic); sound.beat(.4 + .5 * panic); }
    const mine = me.on ? -Math.cos(6.2832 * me.phase) : 0; size += (.42 + .13 * mine - size) * Math.min(1, dt * 12); ring.setAttribute('r', size); ring.style.strokeWidth = 1.5 + 5 * p.sync; ring.style.opacity = y.n ? 1 : .35;
    if (p.shocked && !slammed) { slammed = true; sound.slam(); for (let i = 0; i < 4; i++) setTimeout(() => stage.beat(0, 0, 2.6), i * 70); stage.say(h('h2', {}, 'A door slams.'), h('p', {}, 'Find their breath again.')); }
    if (y.n) { lost = p.sync < .4 ? lost + dt : 0; if (lost > 6 && !hinted) { hinted = true; stage.say(h('h2', {}, y.at(t).rate < p.rate ? 'Faster. Join them first.' : 'Slower. Let them catch up.'), h('p', {}, how)); } if ((tr += dt) > .5) { tr = 0; trace.push([+p.rate.toFixed(1), +(me.on ? me.rate : 0).toFixed(1)]); } stage.arc(p.t / 105); }
    return p.done;
  });
  offs.forEach(f => f()); stage.arc(0); witness.note('hold', { together: p.together, seconds: p.t, hurt: p.hurt, shocked: p.shocked, back: p.back, from: who.panic, to: p.rate, best: p.best, trace });
  const calm = p.rate < who.rest + 4; stage.say(h('h2', {}, calm ? 'They’re all right now.' : 'You both tried.')); if (calm) sound.chord('warm'); sound.hush(1.5); ring.classList.add('gone');
  let q = 0; await stage.until(dt => { q += dt; const a = q * 6.2832 * p.rate / 60; stage.person({ breath: -Math.cos(a), flow: Math.sin(a) * .7, warmth: calm ? .9 : 0, unrest: calm ? 0 : .3, size: 1.1, smile: 0, frown: 0 }, dt); return q * stage.speed > 3.4; }); stage.wipe();
}
