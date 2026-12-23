// Unsaid. One visit, start to finish.
import { Stage, Letters, h, act, disc, face, rag, clamp } from './stage.js';
import { Sound } from './sound.js';
import { invent, seal } from './someone.js';
import { SCENES } from './scenes.js';
import { Witness } from './witness.js';
import { PARTS } from './judge.js';
import { loadBrain } from './brain.js';
import { results } from './results.js';
import { unpack } from './share.js';
import { strangers } from './meet/strangers.js';
import { closer } from './meet/closer.js';
import { fortunes } from './meet/fortunes.js';
import { fine } from './meet/fine.js';
import { read } from './meet/read.js';
import { hold } from './meet/hold.js';

const $ = id => document.getElementById(id), root = document.documentElement;
const MEET = { strangers, closer, fortunes, fine, read, hold };
export const LAW = {
  strangers: ['The body|says it first.', 'amygdala, insula'],
  closer: ['People open|at their|own speed.', 'amygdala, temporal cortex'],
  fortunes: ['A feeling is|what happened,|minus hope.', 'ventral striatum, midbrain'],
  fine: ['Ask the question|that could|prove you wrong.', 'temporoparietal junction, precuneus'],
  read: ['If no one|can read it,|you’re alone with it.', 'motion and speech areas'],
  hold: ['You can’t lead|anyone|from far away.', 'inferior frontal cortex, amygdala'],
};
// what people say, and what comes off them while they say it
const LIES = [
  [['I’m', -.7, .3], ['fine.', -.95, .55]],
  [['Do', .75, .8], ['whatever', .95, 1], ['you', .8, .8], ['want.', 1, .9]],
  [['It’s', -.45, .1], ['nothing.', -.9, .15]],
  [['So', .5, .2], ['happy', .85, .5], ['for', -.6, .6], ['you.', -.9, .8]],
];

async function hero(ctx) {
  const { stage, sound, air } = ctx, L = new Letters(stage), look = air.look; let k = 0, t = 0, on = 0, touched = false, leaving = false;
  const lay = () => { const words = LIES[k], one = words.map(w => w[0]).join(' '), wide = stage.wide, n = wide ? (words.length > 3 ? 2 : 1) : words.length > 3 ? 3 : 2, lines = rag(one, n), m = clamp(stage.W * .05, 22, 96);
    const size = Letters.fit(lines, stage.W - 2 * m, wide ? Math.min(stage.H * (n > 1 ? .30 : .42), stage.W * .2) : stage.W * .30, 260); let i = 0;
    L.set(lines.map(l => l.split(' ').map(() => { const w = words[i++]; return { t: w[0], warm: w[1], stir: w[2] }; })), { x: m - size * .03, y: stage.H * (wide ? .40 : .34), size, weight: 260, lead: .92 }); };
  stage.box = null; const words = h('div', { class: 'words hero' }, h('h1', { class: 'sr' }, 'Unsaid: an emotional intelligence test'), h('p', {}, 'Don’t believe it. ', h('span', { style: { 'white-space': 'nowrap' } }, 'Move the glass.'))); stage.panel.append(words); requestAnimationFrame(() => words.classList.add('here')); stage.box = words;
  document.body.classList.add('front'); await face(260, 400); lay();
  const old = { cool: air.cool, buoy: air.buoy }; air.cool = 2.2; air.buoy = 1.7; look.inkOn = 0; const R = () => Math.min(stage.H * .25, stage.W * .36), glide = () => { const b = L.boxes, i = clamp((t % 9) / 7.4), a = b[0], z = b[b.length - 1], q = i * i * (3 - 2 * i); return b.length ? [a.x + a.w * .4 + (z.x + z.w * .6 - a.x - a.w * .4) * q, a.y + (z.y - a.y) * q] : [stage.W / 2, stage.H / 2]; };
  { const [x, y] = glide(); Object.assign(stage.lens, { x, y, r: 4 }); stage.put(x, y, R(), 3); }
  const offs = [stage.on('resize', lay), stage.tick(dt => {
    t += dt; on += ((leaving ? 0 : t % 9 > 8.2 && !touched ? 0 : 1) - on) * Math.min(1, dt * 4); look.inkOn = on; if (!leaving && on > .5) air.letters(1 - Math.exp(-dt * 4));
    const P = stage.p; if (P.seen && P.moved > .5 && !leaving) touched = true; if (!leaving) { if (touched && P.seen) stage.put(P.px, P.py - (P.type === 'touch' ? 70 : 0), R(), 9); else if (!stage.calm || t < .1) { const [x, y] = glide(); stage.put(x, y, R(), 3); } }
    const kk = Math.floor(t / 9) % LIES.length; if (kk !== k && !leaving && !stage.calm) { k = kk; lay(); }
  })];
  const go = new Promise(r => { words.append(h('p', { class: 'acts' }, act('Meet someone', () => r()), h('span', { class: 'fine' }, 'An emotional intelligence test. Ten minutes.'))); });
  await go; leaving = true; sound.start(); sound.chord('open'); document.body.classList.remove('front'); document.body.classList.add('testing'); window.Amogh?.tuck(); stage.layout({}); stage.goHome(4); await stage.wait(.7); offs.forEach(f => f()); look.inkOn = 0; Object.assign(air, old);
}

async function interlude(ctx, part) {
  const { stage, brain, sound, dial } = ctx, [law, places] = LAW[part], n = brain.meta.parts[part].studies; dial.set((PARTS.indexOf(part) + 1) / 7);
  brain.show(part); const off = stage.tick(dt => brain.step(dt)); sound.chord('open');
  stage.say(h('h2', { class: 'law' }, law.split('|').map(l => h('span', {}, l))), h('p', { class: 'fine' }, `${places[0].toUpperCase() + places.slice(1)}. Lit from ${n} brain-scan studies.`));
  await stage.wait(1.2); await stage.ask(part === 'hold' ? 'See who they were' : 'Go on'); brain.hide(); stage.say(); setTimeout(off, 2500); await stage.wait(.6);
}

async function main() {
  const q = new URLSearchParams(location.search); document.querySelector('header .home').prepend(disc(.5, 26)); const dial = document.querySelector('header .home .disc');
  let stage; try { stage = new Stage({ canvas: $('air'), lines: $('lines'), marks: $('marks'), panel: $('panel') }); } catch (e) { root.classList.add('flat'); $('panel').append(h('div', { class: 'words here' }, h('h2', {}, 'This needs WebGL 2.'), h('p', {}, 'It draws moving air, and this browser can’t. Try a current Chrome, Safari, Edge or Firefox.'))); console.warn(e.message); return; }
  const sound = new Sound(), b = $('sound'), tell = () => { b.textContent = sound.on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', sound.on); }; tell(); b.addEventListener('click', () => { sound.toggle(); tell(); });
  stage.on('lost', () => { stage.say(h('h2', {}, 'The picture stopped.'), h('p', {}, 'Your graphics card let go of it. Reload to start again.')); });
  const [people, brain] = await Promise.all([fetch('data/people.json').then(r => r.json()), loadBrain(stage.air)]); stage.brain = brain;
  const data = { clips: people.clips, meta: people.meta, scenes: SCENES }, shared = location.hash.startsWith('#r=') ? await unpack(location.hash.slice(3)).catch(() => null) : q.has('example') ? await fetch('data/example.json').then(r => r.json()) : null;
  const seed = shared?.seed ?? (q.has('seed') ? +q.get('seed') : crypto.getRandomValues(new Uint32Array(1))[0]), who = invent(seed, data.clips, SCENES), witness = new Witness(), mark = await seal(who).catch(() => '');
  const ctx = { stage, sound, air: stage.air, who, data, witness, log: witness.log, brain, dial, mark, shared: !!shared }; window.unsaid = ctx;
  if (shared) { Object.assign(witness.log, shared.log); dial.set(.5); return results(ctx); }
  // throw the orange dot through the glass and it warms the air it passes
  let ox = 0, oy = 0; stage.tick(() => { const d = document.getElementById('amogh-signature')?.shadowRoot?.querySelector('.dot'); if (!d || document.body.classList.contains('testing')) return; const r = d.getBoundingClientRect(), x = (r.left + 13) / stage.H, y = 1 - (r.top + 13) / stage.H, vx = x - ox, vy = y - oy; ox = x; oy = y; if (Math.hypot(vx, vy) > .002 && Math.hypot(vx, vy) < .4) { stage.air.puff(x, y, .5, .1, .035); stage.air.push(x, y, vx * 14, vy * 14, .04); } });
  const at = q.get('at'); if (at) { document.body.classList.add('testing'); addEventListener('load', () => window.Amogh?.tuck()); stage.goHome(); } else await hero(ctx);
  for (const p of PARTS.slice(at ? Math.max(0, PARTS.indexOf(at)) : 0)) { if (p === 'read' || p === 'hold') await stage.night(true, .01); await MEET[p](ctx); await interlude(ctx, p); if (q.has('one')) return; }
  await results(ctx);
}
main();
