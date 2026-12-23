// Meeting two. Come close enough to touch, without frightening them.
import { h, clamp, buzz } from '../stage.js';
import { Living } from '../body.js';
import { brief } from '../rounds.js';
import { Shy } from '../someone.js';

export async function closer(ctx) {
  const { stage, sound, who, witness, air } = ctx;
  await brief(ctx, 'closer'); stage.wipe(); stage.say(h('h2', {}, 'Go to the dotted ring.'), h('p', {}, 'That’s where you start.'));
  const me = stage.line('circle', { r: .06, class: 'ring' }), gate = stage.line('circle', { r: .09, cx: 0, cy: -.9, class: 'gate' }), tip = stage.mark('start here', 0, -.72, 'tag');
  const them = new Living(sound), shy = new Shy(who), pos = { u: 0, v: -.9 }, at = { u: 0, v: .05 }; let ds = 9, near = 1.5, key = false, lagAt = null, lags = [], fl = 0, tr = 0; const trace = [];
  me.style.opacity = 0; const P = stage.p;
  const hand = dt => {                                      // pointer, finger or arrow keys
    const K = stage.keys, kx = (K.has('ArrowRight') ? 1 : 0) - (K.has('ArrowLeft') ? 1 : 0), ky = (K.has('ArrowUp') ? 1 : 0) - (K.has('ArrowDown') ? 1 : 0);
    if (kx || ky) { key = true; const v = K.has('Shift') ? .6 : .2; pos.u += kx * v * dt; pos.v += ky * v * dt; return true; }
    if (P.seen && (P.type !== 'touch' || P.down) && (!key || stage.time - P.moved < .1)) { key = false; pos.u = P.u; pos.v = P.v + (P.type === 'touch' ? 46 / stage.lens.r : 0); return pos.u * pos.u + pos.v * pos.v < 1.15; } return key;
  };
  await stage.until(dt => { const on = hand(dt); me.style.opacity = on ? 1 : 0; me.setAttribute('cx', pos.u); me.setAttribute('cy', pos.v); them.step(stage, shy.signs(), dt, at.u, at.v, .62, .7); return on && (key || Math.hypot(pos.u, pos.v + .9) < (P.type === 'touch' ? .34 : .13)); });
  gate.classList.add('gone'); tip.classList.remove('here'); sound.tap(); stage.say(h('h2', {}, 'Get close enough to touch.'), h('p', {}, 'Slowly. If they pull back, stop and wait.'));

  ctx.shy = shy; let ou = pos.u, ov = pos.v;
  await stage.until(dt => {
    const on = hand(dt), du = pos.u - at.u, dv = pos.v - at.v, d = Math.hypot(du, dv); if (ds > 8) ds = d;
    const v = clamp((ds - d) / dt, -4, 4); ds = d; shy.step(dt, on ? d : 1.4, on ? v : 0, on);
    const L = shy.lean * .5, tu = du / (d || 1) * L, tv = .05 + dv / (d || 1) * L, k = Math.min(1, dt * 6); at.u += (tu - at.u) * k; at.v += (tv - at.v) * k;
    if (on && shy.fear < .35) near = Math.min(near, d); if (shy.flinches > fl) { fl = shy.flinches; buzz(25); lagAt = shy.t; } if (lagAt != null && v < .05) { lags.push(shy.t - lagAt); lagAt = null; }
    me.style.opacity = on ? 1 : .15; me.setAttribute('cx', pos.u); me.setAttribute('cy', pos.v); me.style.strokeWidth = 1.5 + 2 * shy.trust;
    if (on) { const w = Math.min(.05, dt); air.push(stage.X(pos.u), stage.Y(pos.v), clamp((pos.u - ou) / dt, -5, 5) * stage.R * w * 6, clamp((pos.v - ov) / dt, -5, 5) * stage.R * w * 6, .05); air.body(stage.X(pos.u), stage.Y(pos.v), .24 + .3 * shy.trust, 0, stage.R * .07, 1 - Math.exp(-dt * 7), .02); } ou = pos.u; ov = pos.v;
    them.step(stage, shy.signs(), dt, at.u, at.v, .62); stage.arc(shy.t / 60); if ((tr += dt) > .5) { tr = 0; trace.push([+Math.min(d, 1.4).toFixed(2), +shy.fear.toFixed(2)]); }
    return shy.touched || shy.t > 60;
  });
  stage.arc(0); sound.hush(); witness.note('closer', { touched: shy.touched, seconds: shy.t, hurt: shy.hurt, flinches: shy.flinches, lag: lags.length ? lags.reduce((a, b) => a + b) / lags.length : null, nearest: near, trust: shy.trust, trace });
  if (shy.touched) sound.chord('warm'); me.classList.add('gone'); stage.say(h('h2', {}, shy.touched ? 'You touched.' : 'They never let you in.'));
  let t = 0; await stage.until(dt => { t += dt; them.step(stage, shy.touched ? { breathRate: 10, breathDepth: 1, heart: 60, unrest: 0, warmth: 1, size: 1.35 } : shy.signs(), dt, at.u, at.v, .62, .6); return t * stage.speed > 3; }); sound.hush(); stage.wipe();
}
