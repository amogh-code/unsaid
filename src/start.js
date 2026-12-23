// The start page: what emotional intelligence is, the take, how to read the air,
// what you'll do. One glass travels down the page and each part plays inside it.
import { Letters, h, act, face, rag, clamp, ease, mix } from './stage.js';
import { ROUNDS, ORDER, Demo } from './rounds.js';

// what people say, and what comes off them while they say it
const LIES = [
  [['I’m', -.7, .3], ['fine.', -.95, .55]],
  [['Do', .75, .8], ['whatever', .95, 1], ['you', .8, .8], ['want.', 1, .9]],
  [['It’s', -.45, .1], ['nothing.', -.9, .15]],
  [['So', .5, .2], ['happy', .85, .5], ['for', -.6, .6], ['you.', -.9, .8]],
];
const FEEL = {
  happy: { warmth: .9, unrest: .04, smile: 1, frown: 0, rate: 15, heart: 74, size: 1.05, say: 'Warm air rises.' },
  sad: { warmth: -.85, unrest: .02, smile: 0, frown: .8, rate: 9, heart: 60, size: .9, say: 'Cold air sinks.' },
  scared: { warmth: -.3, unrest: 1, smile: 0, frown: 0, rate: 32, heart: 128, size: .85, say: 'It shakes, and breathes fast.' },
  calm: { warmth: .4, unrest: 0, smile: 0, frown: 0, rate: 8, heart: 54, size: 1.2, say: 'Slow and even.' },
};
const WAYS = { push: { known: 40, cost: 80 }, gentle: { known: 80, cost: 20 } };

// someone breathing in the glass, easing towards however they should feel now
class Body {
  constructor(stage) { this.st = stage; this.n = { warmth: 0, unrest: 0, smile: 0, frown: 0, rate: 12, heart: 64, size: 1 }; this.b = 0; this.h = 0; }
  step(want, dt, u = 0, v = 0, scale = 1) {
    const n = this.n; for (const k in n) if (want[k] != null) n[k] += (want[k] - n[k]) * Math.min(1, dt * 3.5); this.b += n.rate / 60 * dt; this.h += n.heart / 60 * dt; const a = 6.2832 * this.b;
    if (this.h >= 1) { this.h -= 1; this.st.beat(u, v, .3 + .6 * n.unrest); } this.st.person({ ...n, breath: -Math.cos(a), flow: Math.sin(a) * .8 }, dt, u, v, scale);
  }
}

export async function start(ctx) {
  const { stage, sound, air } = ctx, look = air.look, L = new Letters(stage), body = new Body(stage); let leave; const go = new Promise(r => leave = r), P = stage.p;
  document.body.classList.add('front'); stage.layout({}); await face(260, 400);
  const down = i => view.scrollTo({ top: secs[i].el.offsetTop, behavior: stage.calm ? 'auto' : 'smooth' });
  const meet = (t = 'Meet someone', c = '') => act(t, () => leave(), c), sec = (n, words) => h('section', {}, h('div', { class: 'txt' }, words, n < 5 && h('p', { class: 'acts' }, act('Next', () => down(n + 1), 'quiet'))), h('div', { class: 'hole' }));

  // ---- 1. the words lie and the air doesn't: you find that out before reading anything
  const hero = (() => {
    let k = 0, t = 0, on = 0, touched = false; const R = () => Math.min(stage.H * .25, stage.W * .36), old = { cool: air.cool, buoy: air.buoy };
    const lay = () => { const words = LIES[k], one = words.map(w => w[0]).join(' '), wide = stage.wide, n = wide ? (words.length > 3 ? 2 : 1) : words.length > 3 ? 3 : 2, lines = rag(one, n), m = clamp(stage.W * .05, 22, 96);
      const size = Letters.fit(lines, stage.W - 2 * m, wide ? Math.min(stage.H * (n > 1 ? .28 : .40), stage.W * .19) : stage.W * .29, 260); let i = 0;
      L.set(lines.map(l => l.split(' ').map(() => { const w = words[i++]; return { t: w[0], warm: w[1], stir: w[2] }; })), { x: m - size * .03, y: stage.H * (wide ? .37 : .32), size, weight: 260, lead: .92 }); };
    const glide = () => { const b = L.boxes, i = clamp((t % 9) / 7.4), a = b[0], z = b[b.length - 1], q = i * i * (3 - 2 * i); return b.length ? [a.x + a.w * .4 + (z.x + z.w * .6 - a.x - a.w * .4) * q, a.y + (z.y - a.y) * q] : [stage.W / 2, stage.H / 2]; };
    lay(); stage.on('resize', () => document.body.classList.contains('front') && lay());
    return { el: h('section', { class: 'hello' }, h('h1', { class: 'sr' }, 'Unsaid: an emotional intelligence test'), h('div', { class: 'txt' }, h('p', { class: 'big' }, 'Don’t believe it. ', h('span', {}, 'Move the glass.')), h('p', {}, 'An emotional intelligence test you play. Ten minutes.'), h('p', { class: 'acts' }, act('Show me how it works', () => down(1)), meet('Skip to the test', 'quiet')))),
      free: true, first: true, enter() { air.cool = 2.2; air.buoy = 1.7; }, exit() { Object.assign(air, old); on = 0; look.inkOn = 0; }, drop() { this.first = true; touched = false; },
      step(dt) { t += dt; on += ((t % 9 > 8.2 && !touched ? 0 : 1) - on) * Math.min(1, dt * 4); look.inkOn = on * clamp(1 - view.scrollTop / (stage.H * .3)); if (look.inkOn > .5) air.letters(1 - Math.exp(-dt * 4));
        if (P.seen && P.moved > .5 && view.scrollTop < 9) touched = true; if (touched && P.seen) stage.put(P.px, P.py - (P.type === 'touch' ? 70 : 0), R(), 9); else if (!stage.calm || this.first) { const [x, y] = glide(); stage.put(x, y, R(), 3); } this.first = false;
        const kk = Math.floor(t / 9) % LIES.length; if (kk !== k && !stage.calm) { k = kk; lay(); } } };
  })();

  // ---- 2. notice, understand, help
  const three = (() => {
    const w = ['Notice', 'Understand', 'Help'].map(x => h('li', {}, x)); let t = 0, tag, ring, was = -1;
    return { el: sec(1, [h('h2', {}, 'What is emotional intelligence?'), h('p', { class: 'big' }, 'Knowing what someone feels when they haven’t said it. Then making it better.'), h('ol', { class: 'grow' }, w)]),
      enter() { t = 0; was = -1; tag = stage.mark('', 0, .78, 'big'); ring = stage.line('circle', { r: .2, class: 'ring thick' }); ring.style.opacity = 0; },
      step(dt) { t = (t + dt) % 11; const i = t < 3.2 ? 0 : t < 6 ? 1 : 2, q = clamp((t - 6.4) / 2.6); if (i !== was) { was = i; w.forEach((e, j) => e.classList.toggle('is', j === i)); tag.textContent = ['“I’m fine.”', 'they’re scared', 'stay close'][i]; } ring.style.opacity = i === 2 ? 1 : 0; ring.setAttribute('r', mix(.92, .46, ease(q)) + .03 * Math.sin(6.2832 * body.b));
        body.step(q > .5 ? { ...FEEL.calm, warmth: .75 } : FEEL.scared, dt); } };
  })();

  // ---- 3. how to read the air
  const legend = (() => {
    let on = 'happy', t = 0, mine = false; const say = h('p', { class: 'big say', role: 'status' }), pick = k => { on = k; t = 0; say.textContent = FEEL[k].say; b.forEach(e => e.setAttribute('aria-pressed', e.k === k)); };
    const b = Object.keys(FEEL).map(k => { const e = h('button', { type: 'button', onclick: () => { mine = true; pick(k); } }, k); e.k = k; return e; }); pick('happy');
    return { el: sec(2, [h('h2', {}, 'Here, a feeling looks like air.'), h('div', { class: 'moods' }, b), say]), enter() { t = 0; }, step(dt) { t += dt; if (!mine && t > 3.6) pick(Object.keys(FEEL)[(Object.keys(FEEL).indexOf(on) + 1) % 4]); body.step(FEEL[on], dt); } };
  })();

  // ---- 4. the take
  const take = (() => {
    let way = 'push', t = 0, mine = false, a = { known: 0, cost: 0 }, ring, you, them, q = 0; const N = h('b'), C = h('b'), E = h('b'), pick = k => { way = k; t = 0; b.forEach(e => e.setAttribute('aria-pressed', e.k === k)); };
    const b = [['push', 'Push them'], ['gentle', 'Go gently']].map(([k, l]) => { const e = h('button', { type: 'button', onclick: () => { mine = true; pick(k); } }, l); e.k = k; return e; }); pick('push');
    return { el: sec(3, [h('h2', {}, 'Our take: count what it cost them.'), h('div', { class: 'sum' }, h('div', { class: 'fr' }, h('span', {}, N, ' what you understood'), h('span', {}, C, ' what it cost them')), h('div', { class: 'is' }, h('span', {}, 'EQ'), E)), h('div', { class: 'moods two' }, b)]),
      enter() { t = 0; a = { known: 0, cost: 0 }; ring = stage.line('circle', { r: .1, class: 'ring thick' }); you = stage.mark('you', -.86, -.2, 'tag bold'); them = stage.mark('them', .2, -.52, 'tag bold'); },
      step(dt) { t += dt; if (!mine && t > 5.5) pick(way === 'push' ? 'gentle' : 'push'); const W = WAYS[way], p = clamp(t / (way === 'push' ? .5 : 2.8)); for (const k of ['known', 'cost']) a[k] += (W[k] * clamp(t / 1.6) - a[k]) * Math.min(1, dt * 5); N.textContent = Math.round(a.known); C.textContent = Math.round(a.cost); E.textContent = (a.known / Math.max(8, a.cost)).toFixed(1);
        q = ease(p); const hurt = way === 'push' && t > .3, x = mix(-.8, way === 'push' ? -.22 : -.36, q); ring.setAttribute('cx', x); ring.setAttribute('cy', 0); you.at(x, -.2); them.at(hurt ? .24 : .1, -.52); body.step(hurt ? { ...FEEL.scared, warmth: -.7, size: .75 } : way === 'push' ? FEEL.calm : { ...FEEL.calm, warmth: .4 + .5 * q }, dt, hurt ? .24 : .1); } };
  })();

  // ---- 5. what you'll do
  const plan = (() => {
    let d = null, t = 0, i = 0, mine = false; const show = j => { d?.stop(); i = j; t = 0; d = new Demo(stage, ORDER[j]); b.forEach((e, n) => e.setAttribute('aria-pressed', n === j)); };
    const b = ORDER.map((k, j) => h('button', { type: 'button', onclick: () => { mine = true; show(j); } }, h('b', {}, ROUNDS[k].verb), h('span', {}, ROUNDS[k].line)));
    return { el: sec(4, [h('h2', {}, 'What you’ll do.'), h('ol', { class: 'plan' }, b.map(e => h('li', {}, e)))]), enter() { show(i); }, exit() { d?.stop(); d = null; }, step(dt) { t += dt; d.step(dt); if (!mine && t > d.sc.secs - .05) show((i + 1) % 6); } };
  })();

  // ---- 6. the number, and off you go
  const ready = { el: sec(5, [h('h2', {}, 'At the end, a number.'), h('div', { class: 'ruler', role: 'img', 'aria-label': '0.4 is guessing, 1 is break even, 4.5 is attentive' }, [[.4, 'guessing', 14], [1, 'break even', 38], [4.5, 'attentive', 80]].map(([n, w, x]) => h('span', { style: { '--x': x + '%' } }, h('b', {}, n), w))), h('p', {}, 'No sign-up. Nothing leaves your device. It’s a game with research behind it, not a diagnosis.'), h('p', { class: 'acts' }, meet('Start the test'))]), step(dt) { body.step({ ...FEEL.calm, warmth: .7 }, dt); } };

  const secs = [hero, three, legend, take, plan, ready], view = h('article', { id: 'start', tabindex: -1 }, secs.map(x => x.el)); document.body.append(view); view.focus({ preventScroll: true }); requestAnimationFrame(() => view.classList.add('here'));
  let cur = null, box = null; const target = () => { const r = cur.el.querySelector('.hole').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2 - 3]; };
  const clear = () => { cur?.exit?.(); stage.wipe(); };
  const off = stage.tick(dt => {
    const mid = stage.H / 2; let best = null, d = 1e9; for (const x of secs) { const r = x.el.getBoundingClientRect(), q = Math.abs(clamp(mid, r.top, r.bottom) - mid) + Math.abs((r.top + r.bottom) / 2 - mid) * .001; if (q < d) { d = q; best = x; } }
    if (best !== cur) { const first = !cur; if (cur) clear(); cur = best; if (cur.free && !first) cur.drop(); cur.enter?.(); box = null; }
    if (!cur.free) { const [x, y, r] = target(); stage.put(x, y, r, box ? 26 : 7); if (!box && Math.abs(stage.lens.y - y) + Math.abs(stage.lens.x - x) < 6) box = true; }
    cur.step(dt);
  });
  { const b = L.boxes[0]; if (b) Object.assign(stage.lens, { x: b.x + b.w * .4, y: b.y, r: 4 }); }
  await go; off(); clear(); sound.start(); sound.chord('open'); view.classList.remove('here'); view.inert = true; setTimeout(() => view.remove(), 800);
  document.body.classList.remove('front'); document.body.classList.add('testing'); window.Amogh?.tuck(); stage.layout({}); stage.goHome(4); await stage.wait(.7); look.inkOn = 0;
}
