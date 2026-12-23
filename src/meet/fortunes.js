// Meeting three. Twelve things happen to them. You draw how they feel.
import { h, act, clamp } from '../stage.js';
import { fortunes as deal, moods, HOPE } from '../someone.js';
import { headEquation } from '../judge.js';
const S = v => (v - 5) / 5 * .62;

export async function fortunes(ctx) {
  const { stage, sound, who, witness } = ctx;
  stage.wipe(); stage.say(h('h2', {}, 'They’ve turned away.'), h('p', {}, 'You can’t see their air now, only their luck. Drag them up or down to show how they feel. It’s one life: what happened before is still with them.'));
  const ev = ctx.ev = deal(who.seed, who.carry), n = ev.hope.length, answers = []; await stage.ask('Start');
  const line = stage.line('path', { class: 'hope' }), tie = stage.line('path', { class: 'tie' }), bead = stage.line('circle', { r: .042, cx: -.52, class: 'fill' }), mine = stage.line('circle', { r: .034, cx: .64, class: 'ring' }), grip = stage.line('circle', { r: .1, cx: .06, class: 'ring thick' });
  const L = { hope: stage.mark('hoped', -.8, 0, 'tag'), got: stage.mark('got', -.38, 0, 'tag bold'), you: stage.mark('you got', .64, 0, 'tag') }, T = stage.mark('how do they feel?', .06, -.86, 'tag');
  let mood = 0, want = 0, held = false, touched = false, breath = 0; stage.line('path', { d: 'M.06 -.66V.66', class: 'faint' });
  const draw = () => { grip.setAttribute('cy', mood * .62); };
  const offs = [
    stage.on('down', () => { const P = stage.p; if (P.inside) { held = true; touched = true; go.disabled = false; } }), stage.on('up', () => { if (held) sound.tap(want); held = false; }),
    stage.on('key', e => { const k = { ArrowUp: .08, ArrowDown: -.08 }[e.key]; if (k) { e.preventDefault(); want = clamp(want + k, -1, 1); touched = true; go.disabled = false; } }),
    stage.tick(dt => { if (held) want = clamp(stage.p.v / .62, -1, 1); mood += (want - mood) * Math.min(1, dt * 14); draw(); breath += dt; const a = breath * 1.5; stage.person({ breath: -Math.cos(a) * .5, flow: Math.sin(a) * .4, warmth: mood * .95, unrest: Math.abs(mood) * .12, size: .62 + .25 * Math.abs(mood), smile: 0, frown: 0 }, dt, .06, mood * .62, .8); if (touched) sound.mood(mood, Math.abs(mood) * .3, held ? 1 : .5); }),
  ];
  let next; const go = act('Next', () => next()), dots = h('p', { class: 'five twelve' }, ev.hope.map(() => h('i')));
  stage.say(h('h2', {}, 'How do they feel now?'), dots, h('p', { class: 'acts' }, go));
  for (let i = 0; i < n; i++) {
    [...dots.children].forEach((d, k) => d.className = k < i ? 'was' : k === i ? 'is' : ''); go.disabled = true; touched = false;
    const H = S(ev.hope[i]), G = S(ev.got[i]), Y = S(ev.you[i]); line.setAttribute('d', `M-.76 ${H}H-.28`); L.hope.at(-.66, H + (G > H ? -.06 : .06)); L.got.textContent = ''; L.you.textContent = ''; bead.style.opacity = 0; tie.setAttribute('d', ''); mine.style.opacity = 0;
    await stage.wait(.35); bead.style.opacity = 1; sound.note(260, { len: .2, gain: .05 });
    await stage.over(.55, k => { const y = H + (G - H) * k; bead.setAttribute('cy', y); tie.setAttribute('d', `M-.52 ${H}V${y}`); }); sound.note(260 * Math.pow(2, (ev.got[i] - ev.hope[i]) / 8), { len: .5, gain: .08, type: 'triangle' });
    L.got.textContent = 'got'; L.got.at(-.38, G); mine.setAttribute('cy', Y); mine.style.opacity = 1; L.you.textContent = 'you got'; L.you.at(.64, Y - .085);
    await new Promise(r => next = r); answers.push(+want.toFixed(3));
  }
  offs.forEach(f => f()); sound.hush(); witness.note('fortunes', { answers }); stage.wipe(); await stage.wait(.4);

  // what they felt, and what you thought they felt
  const truth = moods(ev.hope, ev.got, who.carry), eq = headEquation(ev, answers), U = i => -.72 + 1.44 * i / (n - 1), d = a => 'M' + a.map((m, i) => `${U(i).toFixed(3)} ${(m * .55).toFixed(3)}`).join('L');
  stage.line('path', { d: 'M-.8 0H.8', class: 'faint' }); const t1 = stage.line('path', { d: d(truth), class: 'truth', pathLength: 1 }), t2 = stage.line('path', { d: d(answers), class: 'mine' }); requestAnimationFrame(() => t1.classList.add('drawn'));
  const hi = truth.indexOf(Math.max(...truth)); stage.mark('them', U(hi), truth[hi] * .55 + .1, 'tag bold'); let far = 0; truth.forEach((m, i) => { if (Math.abs(m - answers[i]) > Math.abs(truth[far] - answers[far])) far = i; }); stage.mark('you', U(far), answers[far] * .55 + (answers[far] < truth[far] ? -.1 : .1), 'tag'); void t2;
  const off = stage.tick(dt => truth.forEach((m, i) => { const a = stage.air; a.puff(stage.X(U(i)), stage.Y(m * .55), m * dt * 2.6, .1 * dt, stage.R * .045); }));
  stage.say(h('h2', {}, 'Your equation for a feeling'), equation('yours', eq.hope, eq.carry, eq.self), equation('theirs', HOPE, who.carry, 0)); sound.chord(eq.hope > .3 ? 'warm' : 'cold');
  await stage.ask('Go on'); off(); stage.wipe();
}
// each word is as heavy as it counts
export function equation(label, hope, carry, self) {
  const w = x => ({ 'font-weight': Math.round(clamp(60 + 840 * Math.min(1, Math.abs(x)), 60, 900)) }), n = x => h('sub', {}, Math.abs(x).toFixed(1));
  return h('p', { class: 'eq' }, h('i', {}, label), h('span', { style: w(1) }, 'got'), h('span', { style: w(hope) }, hope < -.05 ? '+ hoped' : '− hoped', n(hope)), h('span', { style: w(carry) }, '+ before', n(carry)), h('span', { style: w(self) }, self < -.05 ? '− my luck' : '+ my luck', n(self)));
}
