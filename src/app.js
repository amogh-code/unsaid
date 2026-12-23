// Unsaid. One visit, start to finish.
import { Stage, h, disc } from './stage.js';
import { Sound } from './sound.js';
import { invent, seal } from './someone.js';
import { SCENES } from './scenes.js';
import { Witness } from './witness.js';
import { PARTS } from './judge.js';
import { loadBrain } from './brain.js';
import { results } from './results.js';
import { start } from './start.js';
import { helper } from './rounds.js';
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
  read: ['If no one can|read it, you’re|alone with it.', 'motion and speech areas'],
  hold: ['You can’t lead|anyone|from far away.', 'inferior frontal cortex, amygdala'],
};
async function interlude(ctx, part) {
  const { stage, brain, sound, dial } = ctx, [law, places] = LAW[part], n = brain.meta.parts[part].studies; dial.set((PARTS.indexOf(part) + 1) / 7);
  brain.show(part); const off = stage.tick(dt => brain.step(dt)); sound.chord('open');
  stage.say(h('h2', { class: 'law' }, law.split('|').map(l => h('span', {}, l))), h('p', { class: 'fine' }, `${places[0].toUpperCase() + places.slice(1)}. Lit from ${n} brain-scan studies.`));
  await stage.wait(1.2); await stage.ask(part === 'hold' ? 'See my result' : 'Next round'); brain.hide(); stage.say(); setTimeout(off, 2500); await stage.wait(.6);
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
  const at = q.get('at') || (q.has('go') ? 'strangers' : null), help = helper(ctx); if (at) { document.body.classList.add('testing'); document.readyState === 'complete' ? window.Amogh?.tuck() : addEventListener('load', () => window.Amogh?.tuck()); stage.goHome(); } else await start(ctx);
  let awake = null; try { awake = await navigator.wakeLock?.request('screen'); } catch { /* the screen may dim */ }
  for (const p of PARTS.slice(at ? Math.max(0, PARTS.indexOf(at)) : 0)) { if (p === 'read' || p === 'hold') await stage.night(true, .01); help(p); await MEET[p](ctx); help(null); await interlude(ctx, p); if (q.has('one')) return; }
  awake?.release?.(); await results(ctx);
}
main();
