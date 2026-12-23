// THE JUDGE: opens both sides, once, at the end.
//
// It gets the sealed truth and the witness's log and does only arithmetic.
// Nothing is compared with other visitors. Every score is against what was
// really there to be known.

import { clamp, HOPE, moods, fortunes } from './someone.js';
import { groups } from './scenes.js';

const log2 = Math.log2, SQ2 = Math.SQRT2;
export const EPS = .06;                                   // nobody is ever scored as if they'd been infinitely wrong

// The feeling plane is square in the lab (unpleasant to pleasant, still to
// stirred) and round here. These two carry points between them.
export const toDisc = (x, y) => [x * Math.sqrt(1 - y * y / 2), y * Math.sqrt(1 - x * x / 2)];
export const toSquare = (u, v) => { const a = u * u - v * v, q = x => Math.sqrt(Math.max(0, x)); return [.5 * q(2 + a + 2 * SQ2 * u) - .5 * q(2 + a - 2 * SQ2 * u), .5 * q(2 - a + 2 * SQ2 * v) - .5 * q(2 - a - 2 * SQ2 * v)]; };
const GRID = (() => { const g = []; for (let i = 0; i < 44; i++) for (let j = 0; j < 44; j++) { const u = (i + .5) / 22 - 1, v = (j + .5) / 22 - 1; if (u * u + v * v < 1) g.push([u, v]); } return g; })();
const mean = a => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);

// Bits: how much better than knowing nothing (an even spread over the disc)
// your answer was, judged along the whole path of what they really reported.
function bitsAlong(density, path) {
  const Z = mean(GRID.map(density)) || 1e-12;
  return mean(path.map(p => log2((1 - EPS) * density(p) / Z + EPS)));
}
export const clipPath = c => c.path.map(([v, a]) => toDisc(clamp(v / 100, -1, 1), clamp(a / 100, -1, 1)));
export function ringBits(clip, x, y, size) { const s2 = 2 * size * size; return bitsAlong(([u, v]) => Math.exp(-((u - x) ** 2 + (v - y) ** 2) / s2), clipPath(clip)); }
export function modelBits(clip, meta) {
  const [m, a] = clip.model, [sm, sa] = meta.modelSd, r = meta.modelCor, k = 1 / (2 * (1 - r * r));
  return bitsAlong(([u, v]) => { const [x, y] = toSquare(u, v), p = (x - m) / sm, q = (y - a) / sa; return Math.exp(-k * (p * p + q * q - 2 * r * p * q)); }, clipPath(clip));
}

// Small least squares with a gentle pull toward zero, enough for twelve answers.
export function solve(X, y, ridge) {
  const n = X[0].length, A = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => j < n ? X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? ridge[i] : 0) : X.reduce((s, r, k) => s + r[i] * y[k], 0)));
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i] || 1e-9; for (let k = 0; k < n; k++) if (k !== i) { const f = A[k][i] / d; for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j]; } }
  return A.map((r, i) => r[n] / (r[i] || 1e-9));
}

// The equation in your head: which mix of hope, result, carry-over and your own
// luck best explains the feelings you gave them.
export function headEquation(ev, answers) {
  const y = answers.map(a => Math.atanh(clamp(a, -.97, .97)) * 6), n = y.length; let best = null;
  for (let g = 0; g <= .951; g += .05) {
    let G = 0, H = 0; const X = y.map((_, i) => { G = G * g + (ev.got[i] - 5); H = H * g + (ev.hope[i] - 5); return [1, G, H, ev.you[i] - 5]; });
    const w = solve(X, y, [.05, .6, .6, 6]), rss = X.reduce((s, r, i) => s + (y[i] - r.reduce((t, v, k) => t + v * w[k], 0)) ** 2, 0) + .02 * n * (g - .5) ** 2;
    if (!best || rss < best.rss) best = { rss, carry: g, got: w[1], hope: -w[2], self: w[3] };
  }
  const unit = Math.max(.12, Math.abs(best.got)), sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
  const pull = [Math.abs(best.got) * sd(ev.got), Math.abs(best.hope) * sd(ev.hope), Math.abs(best.self) * sd(ev.you)], all = pull[0] + pull[1] + pull[2] + 1e-9;
  return { hope: best.hope / unit, carry: best.carry, self: best.self / unit, leak: pull[2] / all, trueHope: HOPE };
}
export function corr(a, b) { const A = mean(a), B = mean(b); let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - A) * (b[i] - B); aa += (v - A) ** 2; bb += (b[i] - B) ** 2; }); return aa * bb ? ab / Math.sqrt(aa * bb) : 0; }

// lean on one belief; the others give way in proportion
export function weigh(b, i, k) { const p = clamp(k > 0 ? b[i] + (.97 - b[i]) * k : b[i] * (1 + k), .01, .97), rest = 1 - b[i] || 1e-9; return b.map((x, j) => j === i ? p : x * (1 - p) / rest); }
const H = p => p.reduce((s, x) => x > 0 ? s - x * log2(x) : s, 0);
export function wouldTeach(move, belief) {              // expected drop in doubt, given what you believed when you asked
  const g = groups(move); let after = 0;
  for (const k of new Set(g)) { const idx = g.map((v, i) => v === k ? i : -1).filter(i => i >= 0), P = idx.reduce((s, i) => s + belief[i], 0); if (P > 0) after += P * H(idx.map(i => belief[i] / P)); }
  return H(belief) - after;
}

// ---- each meeting: known (0 to 1) and cost (0 to 1) ----
export const judge = {
  strangers(log, clips, meta) {
    const each = log.map(a => { const c = clips.find(c => c.id === a.id); return { id: a.id, bits: ringBits(c, a.x, a.y, a.size), model: modelBits(c, meta), size: a.size }; });
    const bits = mean(each.map(e => e.bits)), model = mean(each.map(e => e.model));
    return { each, bits, model, known: clamp(bits / 3), cost: clamp(mean(each.map(e => Math.max(0, -e.bits))) / 4) };
  },
  closer(log) {
    const got = log.touched ? 1 : .85 * clamp(1 - (log.nearest - .17) / .8);
    return { touched: log.touched, seconds: log.seconds, scared: log.hurt, flinches: log.flinches, lag: log.lag, known: got, cost: clamp(log.hurt / 9) };
  },
  fortunes(log, who) {
    const ev = fortunes(who.seed, who.carry), truth = moods(ev.hope, ev.got, who.carry), eq = headEquation(ev, log.answers), r = corr(log.answers, truth);
    return { ev, truth, answers: log.answers, eq, r, trueCarry: who.carry, known: r > 0 ? r * r : 0, cost: clamp(eq.leak * 1.6) };
  },
  fine(log, who, scenes) {
    const each = log.map(s => {
      const sc = scenes.find(x => x.id === s.id), truth = who.scenes.find(x => x.id === s.id).truth;
      const asked = s.asks.map(a => { const v = sc.moves.map(m => wouldTeach(m, a.before)), top = Math.max(...v); return { move: a.move, taught: v[a.move], top, share: top > .02 ? clamp(v[a.move] / top) : 1, hurt: sc.moves[a.move].hurts[truth] }; });
      const p = s.belief[truth], bits = log2(((1 - EPS) * p + EPS / 4) / .25);
      return { id: s.id, truth, p, bits, asked, hurt: Math.max(0, asked.reduce((t, a) => t + a.hurt, 0)), sure: Math.max(...s.belief), first: s.asks[0].before };
    });
    return { each, share: mean(each.flatMap(e => e.asked.map(a => a.share))), known: mean(each.map(e => clamp(e.bits / 2))), cost: clamp(mean(each.map(e => e.hurt)) / .9 + .25 * mean(each.map(e => e.sure > .6 && e.p < .25 ? 1 : 0))) };
  },
  read(log) { return { ...log, known: clamp(log.bits / log2(5)), cost: .5 * (1 - log.right / log.of) }; },
  hold(log) {
    const back = log.back || null, k = .6 * clamp(log.together / (.62 * log.seconds)) + .4 * (log.shocked ? (back ? clamp(1 - (back - 2) / 16) : 0) : 0);
    return { ...log, known: clamp(k), cost: clamp(log.hurt / 42) };
  },
};
export const PARTS = ['strangers', 'closer', 'fortunes', 'fine', 'read', 'hold'];
export const BASE = .06;                                  // nobody is known for free
export function verdict(who, log, { clips, meta, scenes }) {
  const r = { strangers: judge.strangers(log.strangers, clips, meta), closer: judge.closer(log.closer), fortunes: judge.fortunes(log.fortunes, who), fine: judge.fine(log.fine, who, scenes), read: judge.read(log.read), hold: judge.hold(log.hold) };
  const known = mean(PARTS.map(p => r[p].known)), cost = BASE + (1 - BASE) * mean(PARTS.map(p => r[p].cost));
  return { parts: r, known, cost, eq: known / cost, range: wobble(r, log, who) };
}
// How much would the number move if you took it again? Redraw the answers it was
// built from, with replacement, and see where the quotient lands.
function wobble(r, log, who) {
  let a = 987654321; const u = () => (a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, g = () => Math.sqrt(-2 * Math.log(1 - u() * .9999)) * Math.cos(6.2832 * u()), draw = x => x.map(() => x[Math.floor(u() * x.length)]), out = [];
  const idx = log.fortunes.answers.map((_, i) => i);
  for (let k = 0; k < 300; k++) {
    const s = draw(r.strangers.each), i = draw(idx), c = corr(i.map(j => log.fortunes.answers[j]), i.map(j => r.fortunes.truth[j])), e = draw(r.read.each), f = draw(r.fine.each), n = () => .09 * g();
    const K = [clamp(mean(s.map(x => x.bits)) / 3), clamp(r.closer.known + (r.closer.touched ? 0 : n())), c > 0 ? c * c : 0, mean(f.map(x => clamp(x.bits / 2))), clamp(mean(e.map(x => log2(.94 * x.p + .012) + log2(5))) / log2(5)), clamp(r.hold.known + n())];
    const C = [clamp(mean(s.map(x => Math.max(0, -x.bits))) / 4), clamp(r.closer.cost + n()), clamp(r.fortunes.cost + n()), clamp(r.fine.cost + n()), .5 * mean(e.map(x => x.felt === x.meant ? 0 : 1)), clamp(r.hold.cost + n())];
    out.push(mean(K) / (BASE + (1 - BASE) * mean(C)));
  }
  out.sort((x, y) => x - y); return [out[30], out[269]];
}
