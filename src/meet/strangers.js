// Meeting one. Five real people, twelve seconds each, seen only as air.
import { h, s, clamp, act } from '../stage.js';
import { recording } from '../body.js';
import { brief } from '../rounds.js';
import { clipPath, ringBits, modelBits, toDisc } from '../judge.js';

const WORDS = [['afraid', -.62, .66], ['panicking', -.38, .86], ['upset', -.84, .3], ['miserable', -.93, -.02], ['sad', -.74, -.4], ['worn out', -.42, -.76], ['half asleep', 0, -.9], ['neutral', 0, 0], ['resting', .42, -.76], ['calm', .7, -.45], ['content', .9, -.08], ['happy', .84, .34], ['thrilled', .6, .7], ['wide awake', .05, .9], ['bored', -.3, -.38], ['curious', .32, .38], ['tense', -.36, .38], ['at ease', .36, -.32]];
export const wordAt = (u, v) => WORDS.reduce((b, w) => { const d = (w[1] - u) ** 2 + (w[2] - v) ** 2; return d < b[0] ? [d, w[0]] : b; }, [9, ''])[1];
const HALF = 1.177;                                         // the ring holds half of your belief

export const state = r => ({ breath: r.breath, flow: r.flow, warmth: .12 + .75 * r.smile - .7 * r.frown * (1 - r.smile) - .25 * r.skin, unrest: .02 + r.skin, smile: r.smile, frown: r.frown * (1 - .7 * r.smile) });

async function primer({ stage, sound }) {
  const steps = [['breathing', () => ({})], ['heartbeat', () => ({ heart: 1 })], ['nervous', t => ({ skin: clamp(t * .5) })], ['smiling', t => ({ smile: clamp(t * 1.4) })], ['frowning', t => ({ frown: clamp(t * 1.4) })]];
  let T = 0, hb = 0;
  for (const [word, f] of steps) {
    stage.wipe(); const m = stage.mark(word, 0, -.78, 'big'); let t = 0;
    await stage.until(dt => {
      t += dt; T += dt; const a = 6.2832 * T / 4, x = f(t), r = { breath: -Math.cos(a), flow: Math.sin(a), skin: x.skin || 0, smile: x.smile || 0, frown: x.frown || 0 };
      if (x.heart) { hb += dt * 1.2; if (hb > 1) { hb = 0; stage.beat(0, 0, 1); sound.beat(1); } }
      const st = state(r); stage.person(st, dt); sound.breath(r.flow); sound.mood(st.warmth, st.unrest, .8); return t * stage.speed > 3.2;
    });
    m.classList.remove('here');
  }
  sound.hush(); stage.wipe();
}

export async function strangers(ctx) {
  const { stage, sound, who, data, witness } = ctx;
  stage.layout({}); stage.goHome();
  await brief(ctx, 'strangers');
  stage.say(h('h2', {}, 'What you’ll see.'), h('p', {}, 'Real people, recorded in a lab. This is what their body does to the air.')); await primer(ctx);
  stage.say(h('h2', {}, 'Ready?'), h('p', {}, 'Twelve seconds each.')); await stage.ask('Meet the first');

  for (const [n, id] of who.strangers.entries()) {
    const c = data.clips.find(x => x.id === id), rec = recording(c); let t = 0, b = 0;
    stage.wipe(); const five = h('p', { class: 'five', 'aria-label': `Person ${n + 1} of 5` }, [0, 1, 2, 3, 4].map(i => h('i', { class: i < n ? 'was' : i === n ? 'is' : '' })));
    stage.say(five, h('h2', {}, 'Just watch.'), h('p', {}, 'Good or bad? Stirred up or still?'));
    await stage.until(dt => {
      t += dt; const r = rec.at(Math.min(t, rec.secs - .01)), st = state(r); stage.arc(t / rec.secs);
      while (b < rec.beats.length && rec.beats[b] <= t) { stage.beat(0, 0, .35 + .8 * r.skin); sound.beat(.5 + .5 * r.skin); b++; }
      stage.person(st, dt); sound.breath(r.flow); sound.mood(st.warmth, st.unrest); return t >= rec.secs;
    });
    sound.hush(); stage.arc(0);

    // where were they?
    const ends = [stage.mark('bad', -.86, 0, 'end'), stage.mark('good', .86, 0, 'end'), stage.mark('stirred up', 0, .88, 'end'), stage.mark('still', 0, -.88, 'end')];
    stage.line('path', { d: 'M-.7 0H.7M0 -.78V.78', class: 'faint' });
    const ring = stage.line('circle', { r: .3, class: 'ring' }), tag = stage.mark('', 0, 0, 'tag'); let set = null, start = null, size = .3;
    ring.style.opacity = 0;
    const show = (u, v, r) => { ring.setAttribute('cx', u); ring.setAttribute('cy', v); ring.setAttribute('r', r); ring.style.opacity = 1; tag.textContent = wordAt(u, v); tag.at(u, v); };
    const fix = () => { const q = Math.hypot(set.x, set.y); if (q > .98) { set.x *= .98 / q; set.y *= .98 / q; } show(set.x, set.y, set.r); go.disabled = false; };
    stage.say(five.cloneNode(true), h('h2', {}, 'How did they feel?'), h('p', {}, 'Press the spot that fits. Drag wider if you’re unsure.')); let done; const answered = new Promise(r => done = r);
    const go = act('That’s it', () => done()); go.disabled = true; stage.box.append(h('p', { class: 'acts' }, go));
    const offs = [
      stage.on('down', () => { const P = stage.p; if (Math.hypot(P.u, P.v) > 1.12) return; start = [P.px, P.py]; set = { x: P.u, y: P.v, r: size }; fix(); sound.tap(P.u); }),
      stage.on('up', () => { start = null; }),
      stage.on('key', e => { const k = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key]; if (k || e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); set ||= { x: 0, y: 0, r: .3 }; if (k) { set.x += k[0]; set.y += k[1]; } else set.r = clamp(set.r + (e.key === '-' ? -.04 : .04), .1, .9); fix(); } }),
      stage.tick(() => { const P = stage.p; if (start) { const d = Math.hypot(P.px - start[0], P.py - start[1]) / stage.lens.r; if (d > .07) { set.r = size = clamp(d, .1, .9); fix(); } } else if (!set && P.seen && P.inside) { show(P.u, P.v, .3); ring.style.opacity = .4; } }),
    ];
    await answered; offs.forEach(f => f()); witness.note('strangers', { id, x: set.x, y: set.y, size: set.r / HALF });

    // what they really said, moment by moment
    ends.forEach(e => e.classList.add('dim')); const P = clipPath(c), bits = ringBits(c, set.x, set.y, set.r / HALF), theirs = modelBits(c, data.meta), end = P[P.length - 1], m = toDisc(...c.model);
    const path = stage.line('path', { d: 'M' + P.map(p => p.map(x => x.toFixed(3)).join(' ')).join('L'), class: 'truth', pathLength: 1 }); requestAnimationFrame(() => path.classList.add('drawn'));
    stage.line('circle', { r: .028, cx: end[0], cy: end[1], class: 'fill' }); tag.textContent = 'you'; tag.at(set.x, set.y); stage.line('path', { d: `M${m[0] - .03} ${m[1]}h.06M${m[0]} ${m[1] - .03}v.06`, class: 'cross' });
    const mean = P.reduce((q, p) => [q[0] + p[0] / P.length, q[1] + p[1] / P.length], [0, 0]);
    const far = Math.hypot(mean[0] - set.x, mean[1] - set.y) > .16; if (far) stage.mark('them', end[0], end[1] + (end[1] > .8 ? -.1 : .1), 'tag bold');
    if (Math.hypot(m[0] - set.x, m[1] - set.y) > .2 && Math.hypot(m[0] - end[0], m[1] - end[1]) > .22) stage.mark('machine', m[0], m[1] - .08, 'tag small');
    bits > 1 ? sound.chord('warm') : sound.chord('cold');
    stage.say(five.cloneNode(true), h('h2', {}, `They were ${wordAt(...mean)}.`), h('p', {}, `Watching ${c.film}.`), narrowed(bits, theirs));
    await stage.ask(n < 4 ? 'Next' : 'Go on');
  }
  stage.wipe();
}
// Bits as a picture: how much of the circle you still had to search.
function narrowed(bits, machine) {
  const one = (b, label) => { const f = clamp(Math.pow(2, -b), 0, 1); return h('figure', { class: 'left' }, s('svg', { viewBox: '-26 -26 52 52', width: 58, height: 58, 'aria-hidden': 'true' }, s('circle', { r: 24, class: 'hair' }), s('circle', { r: (24 * Math.sqrt(f)).toFixed(2), class: 'fill' })), h('figcaption', {}, label, h('b', {}, b > 0 ? `${(100 * f).toFixed(0)}% left` : 'no closer'))); };
  return h('div', { class: 'pair', title: `You: ${bits.toFixed(1)} bits. Machine: ${machine.toFixed(1)} bits.` }, one(bits, 'you'), one(machine, 'a machine'));
}
