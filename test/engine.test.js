import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { invent, fortunes, moods, seal, Shy, Panicking } from '../src/someone.js';
import { SCENES } from '../src/scenes.js';
import { toDisc, toSquare, ringBits, clipPath, headEquation, wouldTeach, weigh, corr, PARTS } from '../src/judge.js';
import { FEELINGS, STRANGER, readAs } from '../src/gesture.js';
import { Breather } from '../src/meet/hold.js';
import { pack, unpack } from '../src/share.js';
import { play, HABITS, data } from './bots.js';

const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], runs = h => Array.from({ length: 24 }, (_, i) => play(500 + i * 31, HABITS[h]).v);

test('the same seed always makes the same person, and the seal proves it', async () => {
  const a = invent(42, data.clips, SCENES), b = invent(42, data.clips, SCENES), c = invent(43, data.clips, SCENES);
  assert.deepEqual(a, b); assert.equal(await seal(a), await seal(b)); assert.notEqual(await seal(a), await seal(c));
  assert.equal(new Set(a.strangers).size, 5); assert.equal(a.scenes.length, 2);
});
test('the three parts are kept apart in the code', () => {
  const src = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  assert.ok(!/import/.test(src('someone.js').replace(/\/\/.*/g, ''))); assert.ok(!/from '/.test(src('witness.js')));
});
test('the round plane and the square one convert back and forth', () => { for (const [x, y] of [[0, 0], [.5, -.3], [-.9, .8], [1, 0]]) { const [a, b] = toSquare(...toDisc(x, y)); assert.ok(Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6); } });
test('a ring scores more the closer it is, and a sure miss costs more than an unsure one', () => {
  const c = data.clips[0], P = clipPath(c), m = [0, 1].map(k => P.reduce((t, p) => t + p[k], 0) / P.length);
  assert.ok(ringBits(c, ...m, .15) > ringBits(c, m[0] * .5, m[1] * .5, .15)); assert.ok(ringBits(c, -m[0], -m[1], .1) < ringBits(c, -m[0], -m[1], .7)); assert.ok(ringBits(c, ...m, .15) > 2);
});
test('the equation in your head is found again from the answers it made', () => {
  for (const seed of [3, 9, 27]) { const ev = fortunes(seed, .7), e = headEquation(ev, moods(ev.hope, ev.got, .7)); assert.ok(Math.abs(e.hope - .6) < .12, 'hope ' + e.hope); assert.ok(Math.abs(e.carry - .7) < .12); assert.ok(e.leak < .06); }
  const ev = fortunes(5, .7), only = headEquation(ev, ev.got.map(g => Math.tanh((g - 5) / 6))); assert.ok(Math.abs(only.hope) < .15 && only.carry < .2);
});
test('some questions can teach nothing, and every scene has one that settles it', () => { for (const s of SCENES) { const v = s.moves.map(m => wouldTeach(m, [.25, .25, .25, .25])); assert.ok(Math.min(...v) < 1e-9 && Math.max(...v) > 1.99, s.id); } });
test('leaning on one story keeps the whole at one', () => { let b = [.25, .25, .25, .25]; for (let i = 0; i < 60; i++) b = weigh(b, 2, .05); assert.ok(b[2] > .9 && Math.abs(b.reduce((a, c) => a + c) - 1) < 1e-9); b = weigh(b, 2, -.5); assert.ok(b[2] < .5 && Math.abs(b.reduce((a, c) => a + c) - 1) < 1e-9); });
test('rushing frightens them, waiting does not', () => { const w = invent(1, data.clips, SCENES), go = v => { const s = new Shy(w); let d = 1; for (let i = 0; i < 180; i++) { d = Math.max(.1, d - v / 60); s.step(1 / 60, d, d > .1 ? v : 0, true); } return s.fear; }; assert.ok(go(1.2) > .5); assert.ok(go(.05) < .1); });
test('a calm breath from far away never reaches a panicking person', () => { const w = invent(1, data.clips, SCENES), p = new Panicking(w); let f = 0; while (!p.done) { f = (f + 7 / 60 / 60) % 1; p.step(1 / 60, { on: true, phase: f, rate: 7 }); } assert.ok(p.together < 1 && p.rate > 15); });
test('press and release become a pace', () => { const b = new Breather(); let t = 0; for (let i = 0; i < 6; i++) { b.press(t); t += 2; b.release(t); t += 2; } b.press(t); assert.ok(Math.abs(b.at(t + .1).rate - 15) < .5); assert.ok(b.at(t + 1).phase > .2 && b.at(t + 1).phase < .3); assert.equal(b.at(t + 20).on, false); });
test('each feeling reads as itself', () => FEELINGS.forEach((k, i) => { const p = readAs(STRANGER[k], STRANGER); assert.equal(p.indexOf(Math.max(...p)), i); }));
test('better visitors score higher, without exception', () => { const m = ['random', 'ordinary', 'attentive', 'perfect observer'].map(h => med(runs(h).map(v => v.eq))); for (let i = 1; i < m.length; i++) assert.ok(m[i] > m[i - 1] * 1.4, m.join(' ')); assert.ok(m[0] < 1 && med(runs('sure and careless').map(v => v.eq)) < 1); });
test('every number stays inside its limits', () => { for (const h in HABITS) for (const v of runs(h)) { for (const p of PARTS) for (const k of ['known', 'cost']) assert.ok(v.parts[p][k] >= 0 && v.parts[p][k] <= 1, h + p + k); assert.ok(v.range[0] <= v.eq * 1.15 && v.range[1] >= v.eq * .85); } });
test('events and your own luck do not move together', () => { for (const s of [1, 2, 3, 4]) { const e = fortunes(s, .7); assert.ok(Math.abs(corr(e.mood, e.you)) < .3); } });
test('a result survives the trip through a link', async () => { const { who, log } = play(77, HABITS.attentive), t = await pack(who.seed, log), o = await unpack(t); assert.equal(o.seed, who.seed); assert.equal(o.log.strangers.length, 5); assert.ok(t.length < 4000, String(t.length)); await assert.rejects(unpack(t.slice(0, 40))); });
