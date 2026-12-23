// How a feeling moves. Turns a few seconds of someone's movement into a handful
// of numbers: how fast, how big, how even, how smooth, and whether the quick part
// goes up or down. The choice of qualities follows Sievers et al. (2013), who
// found the same five sliders carry the same feelings in music and in movement,
// in the US and in a Cambodian village.

export const FEELINGS = ['joy', 'grief', 'anger', 'fear', 'peace'];
const lg = x => Math.log(Math.max(1e-4, x));

export function features(path) {               // path: [t seconds, x, y] with y up, in mirror radii
  const P = []; if (path.length < 6) return null;
  const t0 = path[0][0], t1 = path[path.length - 1][0], dt = 1 / 50;          // even steps
  for (let t = t0, i = 0; t <= t1; t += dt) { while (i < path.length - 2 && path[i + 1][0] < t) i++; const a = path[i], b = path[i + 1], k = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))); P.push([a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); }
  if (P.length < 20) return null;
  const S = P.map((_, i) => { let x = 0, y = 0, n = 0; for (let k = -2; k <= 2; k++) { const q = P[i + k]; if (q) { x += q[0]; y += q[1]; n++; } } return [x / n, y / n]; });
  const V = S.slice(1).map((p, i) => [(p[0] - S[i][0]) / dt, (p[1] - S[i][1]) / dt]), sp = V.map(v => Math.hypot(v[0], v[1])), N = sp.length, avg = sp.reduce((a, b) => a + b, 0) / N;
  if (avg < .03) return { speed: lg(.03), size: lg(.03), rate: lg(.4), uneven: .3, up: 0, drift: 0, jag: lg(.08), turn: lg(.8), spread: lg(.03) };   // stillness is also an answer
  // strokes: from one slow moment or sharp turn to the next
  const cuts = [0]; for (let i = 3; i < N - 3; i++) { const lo = sp[i] <= sp[i - 1] && sp[i] <= sp[i + 1] && sp[i] < avg * .62, a = V[i - 3], b = V[i + 3], turn = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) + 1e-6) < -.2 && sp[i] > avg * .1; if ((lo || turn) && i - cuts[cuts.length - 1] > 4) cuts.push(i); } cuts.push(N - 1);
  const dur = cuts.slice(1).map((c, i) => (c - cuts[i]) * dt), size = cuts.slice(1).map((c, i) => Math.hypot(S[c][0] - S[cuts[i]][0], S[c][1] - S[cuts[i]][1]));
  const m = a => a.reduce((s, v) => s + v, 0) / a.length, sd = a => { const q = m(a); return Math.sqrt(m(a.map(v => (v - q) ** 2))); };
  let up = 0, down = 0, turnSum = 0, jerk = 0; for (let i = 0; i < N; i++) { const y = V[i][1]; if (y > 0) up += y * y; else down += y * y; if (i > 1) { const a = V[i - 1], b = V[i]; const c = Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])); if (sp[i] > avg * .15) turnSum += c; jerk += Math.hypot(V[i][0] - 2 * V[i - 1][0] + V[i - 2][0], V[i][1] - 2 * V[i - 1][1] + V[i - 2][1]); } }
  const cx = m(S.map(p => p[0])), cy = m(S.map(p => p[1])), spread = Math.sqrt(m(S.map(p => (p[0] - cx) ** 2 + (p[1] - cy) ** 2)));
  return { speed: lg(avg), size: lg(m(size)), rate: lg(dur.length / (N * dt)), uneven: sd(dur) / (m(dur) + 1e-6), up: (up - down) / (up + down + 1e-6), drift: Math.max(-1, Math.min(1, (S[N - 1][1] - S[0][1]) / .8)), jag: lg(jerk / N / (avg * dt * 50 + 1e-6)), turn: lg(turnSum / (N * dt)), spread: lg(spread) };
}
// how much each quality counts, in units of a typical difference between people's strokes
const SCALE = { speed: .62, size: .6, rate: .5, uneven: .34, up: .34, drift: .5, jag: .5, turn: .5, spread: .5 };
const KEYS = Object.keys(SCALE);
export const apart = (a, b) => Math.sqrt(KEYS.reduce((s, k) => s + ((a[k] - b[k]) / SCALE[k]) ** 2, 0) / KEYS.length);

// Our starting guess for how each feeling moves; used only for "what a stranger would read".
export const STRANGER = {
  joy:   { speed: lg(1.9), size: lg(.42), rate: lg(3.2), uneven: .35, up: .28, drift: .15, jag: lg(.16), turn: lg(5.5), spread: lg(.42) },
  grief: { speed: lg(.22), size: lg(.22), rate: lg(.9), uneven: .45, up: -.75, drift: -.8, jag: lg(.12), turn: lg(1.4), spread: lg(.20) },
  anger: { speed: lg(3.4), size: lg(.55), rate: lg(4.6), uneven: .45, up: -.30, drift: -.1, jag: lg(.42), turn: lg(11), spread: lg(.40) },
  fear:  { speed: lg(1.0), size: lg(.10), rate: lg(7.0), uneven: .60, up: .05, drift: .05, jag: lg(.50), turn: lg(16), spread: lg(.13) },
  peace: { speed: lg(.42), size: lg(.50), rate: lg(.8), uneven: .35, up: .02, drift: 0, jag: lg(.05), turn: lg(1.6), spread: lg(.34) },
};
export function readAs(f, dictionary, sharp = 2.6) {   // probabilities over the five feelings
  const d = FEELINGS.map(k => dictionary[k] ? apart(f, dictionary[k]) : 9), lo = Math.min(...d), e = d.map(x => Math.exp(-sharp * (x - lo))), z = e.reduce((a, b) => a + b, 0); return e.map(x => x / z);
}
