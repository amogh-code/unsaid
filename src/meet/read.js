// Meeting five. Now you are the one being read.
import { h, clamp } from '../stage.js';
import { FEELINGS, features, readAs, STRANGER } from '../gesture.js';
const SEC = 4, log2 = Math.log2;

export async function read({ stage, sound, who, witness, air }) {
  stage.wipe(); stage.say(h('h2', {}, 'Now they read you.'), h('p', {}, 'Press, and move the way each feeling moves.')); await stage.ask('I’m ready');
  const perform = async name => {                           // four seconds of your hand
    stage.wipe(); const m = stage.mark(name, 0, 0, 'huge'), hand = stage.line('circle', { r: .07, class: 'ring' }), P = stage.p, path = []; hand.style.opacity = 0; let t = -1, at = null, prev = null, key = { u: 0, v: 0 }, keyed = false;
    const off = stage.on('down', () => { if (P.inside && t < 0) t = 0; }), off2 = stage.on('key', e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); keyed = true; if (t < 0) t = 0; } });
    await stage.until(dt => {
      if (t < 0) return false; if (t === 0) { m.classList.add('low'); sound.tap(); } t += dt;
      if (keyed) { const K = stage.keys; key.u = clamp(key.u + ((K.has('ArrowRight') ? 1 : 0) - (K.has('ArrowLeft') ? 1 : 0)) * dt * 1.6, -.9, .9); key.v = clamp(key.v + ((K.has('ArrowUp') ? 1 : 0) - (K.has('ArrowDown') ? 1 : 0)) * dt * 1.6, -.9, .9); at = [key.u, key.v]; }
      else if (P.type !== 'touch' || P.down || !at) at = [clamp(P.u, -1.2, 1.2), clamp(P.v, -1.2, 1.2)];
      path.push([t, at[0], at[1]]); if (prev) { const vx = (at[0] - prev[0]) / dt, vy = (at[1] - prev[1]) / dt, sp = Math.hypot(vx, vy), R = stage.R; const steps = clamp(Math.ceil(sp * dt / .05), 1, 8);
        for (let i = 1; i <= steps; i++) { const x = stage.X(prev[0] + (at[0] - prev[0]) * i / steps), y = stage.Y(prev[1] + (at[1] - prev[1]) * i / steps), k = dt / steps; air.push(x, y, clamp(vx, -9, 9) * R * k * 6, clamp(vy, -9, 9) * R * k * 6, R * .10); air.puff(x, y, clamp(vy * .35 + .3 * Math.sign(vy + .02), -1, 1) * (.6 + sp) * k * 14, clamp(sp / 6) * k * 6, R * .075); } sound.mood(clamp(vy * .4, -1, 1), clamp(sp / 5), clamp(.3 + sp / 3)); }
      hand.setAttribute('cx', at[0]); hand.setAttribute('cy', at[1]); hand.style.opacity = 1; prev = at; stage.arc(t / SEC); return t >= SEC;
    });
    off(); off2(); stage.arc(0); sound.hush(.3); m.remove(); hand.remove(); return features(path) || features([...Array(60)].map((_, i) => [i / 15, 0, 0]));
  };
  const mine = {}; const five = k => h('p', { class: 'five' }, [0, 1, 2, 3, 4].map(i => h('i', { class: i < k ? 'was' : i === k ? 'is' : '' })));
  for (const [k, i] of who.feelings[0].entries()) { stage.say(five(k), h('h2', {}, 'They’re learning you.'), h('p', {}, `Move like ${FEELINGS[i]}.`)); mine[FEELINGS[i]] = await perform(FEELINGS[i]); await stage.wait(.35); }
  stage.say(h('h2', {}, 'Again, in a new order.'), h('p', {}, 'This time they guess.')); await stage.ask('Go');
  const each = [];
  for (const [k, i] of who.feelings[1].entries()) {
    stage.say(five(k), h('h2', {}, 'Make them feel it.'), h('p', {}, `Move like ${FEELINGS[i]}.`)); const f = await perform(FEELINGS[i]), p = readAs(f, mine), out = readAs(f, STRANGER), felt = p.indexOf(Math.max(...p));
    each.push({ meant: i, felt, p: +p[i].toFixed(3), out: out.indexOf(Math.max(...out)) }); const ok = felt === i;
    FEELINGS.forEach((w, j) => { const e = stage.mark(w, 0, .56 - j * .28, 'huge guess'); e.style.fontWeight = Math.round(40 + 860 * p[j]); e.style.setProperty('--o', .25 + .75 * p[j]); }); sound.chord(ok ? 'warm' : 'cold');
    stage.say(five(k), h('h2', {}, ok ? 'They felt it.' : `They felt ${FEELINGS[felt]}.`)); await stage.wait(2.4);
  }
  const bits = each.reduce((t, e) => t + log2(.94 * e.p + .06 / 5) + log2(5), 0) / 5; witness.note('read', { each, right: each.filter(e => e.felt === e.meant).length, of: 5, bits, outsider: each.filter(e => e.out === e.meant).length }); stage.wipe();
}
