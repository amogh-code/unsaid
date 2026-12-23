// Simulated visitors. They play every meeting by a fixed habit, so we can see
// what the numbers mean before any person has taken the test.
import fs from 'node:fs';
import { invent, rng, clamp, Shy, Panicking, fortunes, moods } from '../src/someone.js';
import { SCENES, groups } from '../src/scenes.js';
import { verdict, toDisc, clipPath, wouldTeach } from '../src/judge.js';
import { FEELINGS, features, readAs } from '../src/gesture.js';
const D = JSON.parse(fs.readFileSync(new URL('../data/people.json', import.meta.url)));
export const data = { clips: D.clips, meta: D.meta, scenes: SCENES };
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

export function playCloser(who, habit, r, dt = 1 / 60) {
  const s = new Shy(who); let d = 1.0, v = 0, near = 1, hold = 0, backoff = 0, seen = 0, prev = d; const lags = []; let fl = 0, flAt = 0, waiting = false; const trace = [];
  while (s.t < 60 && !s.touched) {
    seen += (s.fear - seen) * Math.min(1, dt / (habit.react || .25));                 // what the bot notices, a little late
    let want = 0;
    if (habit.kind === 'rush') want = d > .05 ? .9 : 0;
    else if (habit.kind === 'timid') want = d > .85 ? .15 : 0;
    else if (habit.kind === 'ideal') { const R = s.room(); want = d > R + .04 ? Math.min(who.speed * .9, (d - R - .02) * 1.2) : 0; if (s.trust > .82) want = d > .08 ? who.speed : 0; }
    else { // watcher: comes on at some pace, stops or backs off when they flinch, waits for them to settle
      if (seen > habit.mind) backoff = habit.wait; if (backoff > 0) { backoff -= dt; want = seen > habit.mind ? -.25 : 0; } else want = d > .08 ? habit.pace : 0;
      if (habit.patient && s.t % 6 < habit.patient) want = Math.min(want, 0);
    }
    v += (want - v) * Math.min(1, dt * 6); d = clamp(d - v * dt, .02, 1.25);
    if (s.flinches > fl) { fl = s.flinches; flAt = s.t; waiting = true; } if (waiting && v < .05) { lags.push(s.t - flAt); waiting = false; }
    s.step(dt, d - s.lean * .5, v, true); if (s.fear < .35) near = Math.min(near, d); if (s.t > trace.length * .5) trace.push([+d.toFixed(2), +s.fear.toFixed(2)]);
  }
  return { touched: s.touched, seconds: s.t, hurt: s.hurt, flinches: s.flinches, nearest: near, lag: lags.length ? mean(lags) : null, trust: s.trust, trace };
}
export function playHold(who, habit, r, dt = 1 / 60, trust = .7) {
  const p = new Panicking(who, trust); let rate = habit.start === 'match' ? 20 : habit.start, phase = 0, seenRate = who.panic, lostFor = 0; const trace = [];
  while (!p.done) {
    seenRate += (p.rate - seenRate) * dt / 1.6;                                        // it takes a couple of breaths to see someone's pace
    if (habit.kind === 'lead') { const gap = p.rate - rate; if (p.sync > .5) { rate -= habit.lead * dt; lostFor = 0; } else { lostFor += dt; if (lostFor > habit.notice) rate += (seenRate - rate) * dt / 1.2; } rate = clamp(rate, 6.5, 32); }
    if (habit.kind === 'follow') rate += (seenRate - rate) * dt / 1.2;
    if (habit.kind === 'random') { if (r() < dt / 3) rate = r.range(5, 30); }
    phase = (phase + rate / 60 * dt + (p.sync > .2 || habit.kind !== 'calm' ? .12 * Math.sin(6.283 * (p.phase - phase)) * dt * (habit.kind === 'lead' || habit.kind === 'follow' ? 2.2 : 0) : 0) + 1) % 1;
    p.step(dt, { on: true, phase, rate }); if (p.t > trace.length * .5) trace.push([+p.rate.toFixed(1), +rate.toFixed(1)]);
  }
  return { together: p.together, seconds: p.t, hurt: p.hurt, shocked: p.shocked, back: p.back, from: who.panic, to: p.rate, best: p.best, trace };
}
// crude but distinct ways of moving, with noise, standing in for people
export function gesture(k, r, loose = .2) {
  const T = 4, P = [], n = () => 1 + loose * r.normal(); let x = 0, y = 0, t = 0, ph = r() * 6; const w = [n(), n(), n()];
  for (let i = 0; i < T * 60; i++) { t = i / 60;
    if (k === 'joy') { ph += 6.6 * w[0] / 60; const b = Math.abs(Math.sin(ph)); x = .5 * w[1] * Math.sin(ph * .37); y = -.2 + .55 * w[2] * Math.pow(b, .7); }
    if (k === 'grief') { x = .10 * w[1] * Math.sin(t * .9) - .1; y = .45 - .22 * w[0] * t - .03 * Math.sin(t * 2); }
    if (k === 'anger') { ph += 13 * w[0] / 60; x = .45 * w[1] * Math.sign(Math.sin(ph)) * Math.pow(Math.abs(Math.sin(ph)), .5); y = .1 + .4 * w[2] * Math.sin(ph * 1.7 + 1) - .1 * t * .3; }
    if (k === 'fear') { ph += 26 * w[0] / 60; x = .07 * w[1] * Math.sin(ph) + .05 * Math.sin(ph * 2.7) + .02 * r.normal(); y = .06 * w[2] * Math.sin(ph * 1.31) + .02 * r.normal(); }
    if (k === 'peace') { ph += 1.5 * w[0] / 60; x = .42 * w[1] * Math.cos(ph); y = .26 * w[2] * Math.sin(ph); }
    if (k === 'same') { ph += 3 / 60; x = .3 * Math.cos(ph) + .01 * r.normal(); y = .3 * Math.sin(ph) + .01 * r.normal(); }
    P.push([t, x + .002 * r.normal(), y + .002 * r.normal()]); }
  return P;
}
export function playRead(who, r, loose, flat) {
  const mine = {}; for (const i of who.feelings[0]) mine[FEELINGS[i]] = features(gesture(flat ? 'same' : FEELINGS[i], r, loose));
  const each = who.feelings[1].map(i => { const f = features(gesture(flat ? 'same' : FEELINGS[i], r, loose)), p = readAs(f, mine); return { meant: i, felt: p.indexOf(Math.max(...p)), p: p[i], all: p }; });
  return { each, right: each.filter(e => e.felt === e.meant).length, of: 5, bits: mean(each.map(e => Math.log2(.94 * e.p + .06 / 5) + Math.log2(5))) };
}
function playFine(who, habit, r) {
  return who.scenes.map(s => {
    const sc = SCENES.find(x => x.id === s.id); let b = [.25, .25, .25, .25]; if (habit.prior) { b = b.map(() => .1); b[Math.floor(r() * 4)] = .7; } const asks = [];
    for (let n = 0; n < 3; n++) {
      if (n && Math.max(...b) > (habit.stop || .8)) break;
      const left = sc.moves.map((_, i) => i).filter(i => !asks.some(a => a.move === i)); let m;
      if (habit.kind === 'best') m = left.sort((i, j) => wouldTeach(sc.moves[j], b) - wouldTeach(sc.moves[i], b) || mean(sc.moves[i].hurts) - mean(sc.moves[j].hurts))[0]; else if (habit.kind === 'worst') m = left.sort((i, j) => wouldTeach(sc.moves[i], b) - wouldTeach(sc.moves[j], b))[0]; else m = r.pick(left);
      asks.push({ move: m, before: b.slice() }); const g = groups(sc.moves[m]); const post = b.map((x, i) => g[i] === g[s.truth] ? x : 0), z = post.reduce((a, c) => a + c, 0); b = b.map((x, i) => x * (1 - habit.learn) + (z ? post[i] / z : x) * habit.learn);
    }
    return { id: s.id, asks, belief: b };
  });
}
export const HABITS = {
  'perfect observer': { ring: 'model', closer: { kind: 'ideal' }, carry: 1, hope: .6, self: 0, noise: .02, fine: { kind: 'best', learn: 1 }, loose: .1, hold: { kind: 'lead', start: 'match', lead: .55, notice: .6 } },
  'attentive':        { ring: 'human', off: .26, size: .34, closer: { kind: 'watch', pace: .26, mind: .30, wait: 2.2, react: .3 }, carry: .7, hope: .45, self: .06, noise: .12, fine: { kind: 'random', learn: .8 }, loose: .2, hold: { kind: 'lead', start: 'match', lead: .5, notice: 2 } },
  'ordinary':         { ring: 'human', off: .42, size: .36, closer: { kind: 'watch', pace: .42, mind: .42, wait: 1.6, react: .45 }, carry: .3, hope: .2, self: .12, noise: .22, fine: { kind: 'random', learn: .6, prior: true }, loose: .3, hold: { kind: 'lead', start: 9, lead: .4, notice: 7 } },
  'sure and careless':{ ring: 'human', off: .75, size: .14, closer: { kind: 'rush' }, carry: 0, hope: 0, self: .4, noise: .3, fine: { kind: 'worst', learn: .3, prior: true }, loose: .5, hold: { kind: 'calm', start: 7 } },
  'random':           { ring: 'random', closer: { kind: 'watch', pace: .8, mind: 2, wait: 0, react: 1 }, random: true, fine: { kind: 'random', learn: 0, prior: true }, flat: true, hold: { kind: 'random', start: 14 } },
};
export function play(seed, h) {
  const who = invent(seed, data.clips, SCENES), r = rng(seed * 7 + 13), ev = fortunes(who.seed, who.carry);
  const strangers = who.strangers.map(id => { const c = data.clips.find(c => c.id === id), P = clipPath(c), m = [mean(P.map(p => p[0])), mean(P.map(p => p[1]))];
    if (h.ring === 'model') { const q = toDisc(...c.model); return { id, x: q[0], y: q[1], size: .36 }; } if (h.ring === 'random') { const a = r() * 6.28, q = Math.sqrt(r()); return { id, x: q * Math.cos(a), y: q * Math.sin(a), size: r.range(.14, .7) }; }
    return { id, x: clamp(m[0] + h.off * r.normal(), -.98, .98), y: clamp(m[1] + h.off * r.normal(), -.98, .98), size: h.size }; });
  const closer = playCloser(who, h.closer, r);
  let m = 0; const answers = ev.hope.map((x, i) => { if (h.random) return r.range(-1, 1); m = m * (h.carry * who.carry) + (ev.got[i] - 5) - h.hope * (x - 5) + h.self * (ev.you[i] - 5) * .6; return clamp(Math.tanh(m / 6) + h.noise * r.normal(), -1, 1); });
  const log = { strangers, closer, fortunes: { answers }, fine: playFine(who, h.fine, r), read: playRead(who, r, h.loose || .3, h.flat), hold: playHold(who, h.hold, r, 1 / 60, closer.trust) };
  return { who, log, v: verdict(who, log, data) };
}
if (process.argv[1].endsWith('bots.js')) {
  for (const [name, h] of Object.entries(HABITS)) {
    const R = Array.from({ length: 60 }, (_, i) => play(1000 + i * 17, h).v), q = k => R.map(k).sort((a, b) => a - b), med = a => a[a.length >> 1];
    const parts = Object.keys(R[0].parts).map(p => `${p} ${med(q(v => v.parts[p].known)).toFixed(2)}/${med(q(v => v.parts[p].cost)).toFixed(2)}`).join('  ');
    const e = q(v => v.eq); console.log(name.padEnd(18), 'known', med(q(v => v.known)).toFixed(2), 'cost', med(q(v => v.cost)).toFixed(2), 'EQ', med(e).toFixed(1), `(${e[6].toFixed(1)} to ${e[53].toFixed(1)})`, '|', parts);
    console.log('                    bits', med(q(v => v.parts.strangers.bits)).toFixed(2), 'model', med(q(v => v.parts.strangers.model)).toFixed(2), 'touch s', med(q(v => v.parts.closer.seconds)).toFixed(0), 'touched', mean(R.map(v => +v.parts.closer.touched)).toFixed(2), 'scared', med(q(v => v.parts.closer.scared)).toFixed(1), 'eq hope', med(q(v => v.parts.fortunes.eq.hope)).toFixed(2), 'carry', med(q(v => v.parts.fortunes.eq.carry)).toFixed(2), 'leak', med(q(v => v.parts.fortunes.eq.leak)).toFixed(2), 'read', med(q(v => v.parts.read.right)), 'hold', med(q(v => v.parts.hold.together)).toFixed(0) + '/' + med(q(v => v.parts.hold.seconds)).toFixed(0), 'back', med(q(v => v.parts.hold.back || 99)).toFixed(1), 'hurt', med(q(v => v.parts.hold.hurt)).toFixed(0));
  }
}
