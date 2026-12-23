// Who they were, how much of them you came to know, and what it cost them.
import { h, s, act, clamp } from './stage.js';
import { verdict, PARTS, clipPath } from './judge.js';
import { groups } from './scenes.js';
import { FEELINGS } from './gesture.js';
import { equation } from './meet/fortunes.js';
import { pack } from './share.js';
import { ROUNDS } from './rounds.js';

const NAME = Object.fromEntries(PARTS.map(p => [p, ROUNDS[p].verb]));
const pc = x => Math.round(x * 100), heavy = k => Math.round(90 + 760 * clamp(k)), list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// Each line about them is as heavy as how well you knew it.
function portrait(who, v, scenes) {
  const p = v.parts, r = p.read.each, got = r.filter(e => e.felt === e.meant).map(e => FEELINGS[e.meant]), lost = r.filter(e => e.felt !== e.meant).map(e => FEELINGS[e.meant]), S = [];
  S.push([who.space > .7 ? 'They need a lot of room at first.' : 'They let people come fairly near.', p.closer.known * (1 - .5 * p.closer.cost)]);
  S.push([who.fearStyle === 'freeze' ? 'When they’re frightened they go still. It looks like calm.' : 'When they’re frightened they shake, and hide it badly.', 1 - p.closer.cost]);
  S.push(['They feel the gap between what they hoped for and what they got.', 1 - Math.abs(p.fortunes.eq.hope - .6) / .6]);
  S.push([who.carry > .68 ? 'A feeling stays with them for a long time.' : 'A feeling fades in them before long.', 1 - Math.abs(p.fortunes.eq.carry - who.carry) / .7]);
  for (const e of p.fine.each) S.push([scenes.find(x => x.id === e.id).was[e.truth], e.p]);
  if (got.length) S.push([`They learned your ${list(got)}.`, got.length / 5]); if (lost.length) S.push([`They never read your ${list(lost)}.`, .12]);
  S.push([`In a panic they breathe ${Math.round(who.panic)} times a minute. At peace, ${Math.round(who.rest)}.`, p.hold.known]); return S;
}

// The six meetings as a climb: along is what it cost them, up is what you learned.
function climb(v, W, H) {
  const m = { l: 14, r: 14, t: 26, b: 30 }, maxX = Math.max(.42, v.cost * 1.28), X = c => m.l + (W - m.l - m.r) * c / maxX, Y = k => H - m.b - (H - m.t - m.b) * k, svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'climb', role: 'img', 'aria-label': `You knew ${pc(v.known)} percent of them at a cost of ${pc(v.cost)} percent` });
  const ray = (q, t) => { const x = Math.min(maxX, 1 / q), y = x * q, e = [X(x), Y(y)]; svg.append(s('path', { d: `M${X(0)} ${Y(0)}L${e}`, class: 'ray' }), s('text', { x: y > .98 ? e[0] + 4 : e[0] - 4, y: y > .98 ? e[1] - 8 : e[1] - 6, 'text-anchor': y > .98 ? 'start' : 'end', class: 'soft' }, t)); };
  ray(1, 'break even'); ray(4.5, 'careful'); if (.4 * maxX > .12) ray(.4, 'guessing');
  svg.append(s('path', { d: `M${X(0)} ${Y(0)}H${X(maxX)}`, class: 'hair' }), s('text', { x: X(maxX), y: H - 8, 'text-anchor': 'end', class: 'soft' }, 'what it cost them →'), s('text', { x: X(0), y: 14, class: 'soft' }, '↑ what you know of them'));
  let c = .06, k = 0, d = `M${X(c)} ${Y(k)}`; const dots = [], labels = []; let last = -99;
  for (const p of PARTS) { const c0 = c, k0 = k; c += .94 * v.parts[p].cost / 6; k += v.parts[p].known / 6; d += `L${X(c).toFixed(1)} ${Y(k).toFixed(1)}`; dots.push(s('circle', { cx: X(c), cy: Y(k), r: 4 })); const y = (Y(k) + Y(k0)) / 2 + (k - k0 < .04 ? -9 : 5); if (Math.abs(y - last) > 15) { labels.push(s('text', { x: Math.max(X(c), X(c0)) + 12, y }, NAME[p])); last = y; } }
  svg.append(s('path', { d: `M${X(0)} ${Y(0)}L${X(v.cost)} ${Y(v.known)}`, class: 'slope' }), s('path', { d, class: 'way', pathLength: 1 }), ...dots, ...labels); return svg;
}

// six small glasses
const glass = (...k) => s('svg', { viewBox: '-106 -106 212 212', class: 'glass', 'aria-hidden': 'true' }, s('circle', { r: 104, class: 'hair' }), s('g', { transform: 'scale(100 -100)' }, ...k));
const poly = (P, c) => s('path', { d: 'M' + P.map(p => p.map(x => x.toFixed(3)).join(' ')).join('L'), class: c });
function pictures(v, log, clips, scenes) {
  const p = v.parts, out = {}, fit = (a, f) => a.map((x, i) => [-.8 + 1.6 * i / Math.max(1, a.length - 1), f(x)]);
  out.strangers = glass(log.strangers.map(a => { const c = clips.find(c => c.id === a.id), P = clipPath(c), m = [0, 1].map(k => P.reduce((t, q) => t + q[k], 0) / P.length); return [s('path', { d: `M${a.x} ${a.y}L${m}`, class: 'tie' }), s('circle', { cx: a.x, cy: a.y, r: .07, class: 'ring' }), s('circle', { cx: m[0], cy: m[1], r: .045, class: 'fill' })]; }));
  const tr = log.closer.trace; out.closer = tr && tr.length > 1 ? glass(s('circle', { cx: 0, cy: -.0, r: .16, class: 'fill' }), tr.map(([d, f], i) => { const a = -1.57 + 4.4 * i / tr.length; return s('circle', { cx: Math.cos(a) * Math.min(.93, d), cy: Math.sin(a) * Math.min(.93, d), r: .012 + .07 * f, class: f > .3 ? 'fill' : 'ring' }); })) : glass(s('circle', { r: .16, class: 'fill' }), s('circle', { r: Math.min(.9, log.closer.nearest), class: 'ring' }));
  out.fortunes = glass(poly([[-.9, 0], [.9, 0]], 'faint'), poly(fit(p.fortunes.truth, x => x * .6), 'truth'), poly(fit(p.fortunes.answers, x => x * .6), 'mine'));
  // a question as a cake: as many slices as there were possible answers
  const asks = p.fine.each.flatMap(e => e.asked.map(a => ({ g: groups(scenes.find(x => x.id === e.id).moves[a.move]) }))), N = asks.length, cols = Math.min(3, Math.ceil(Math.sqrt(N))), rows = Math.ceil(N / cols), R = N > 4 ? .22 : N > 1 ? .3 : .5;
  out.fine = glass(asks.map(({ g }, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, N - row * cols), x = ((i % cols) - (inRow - 1) / 2) * R * 2.35, y = ((rows - 1) / 2 - row) * R * 2.35, kinds = [...new Set(g)]; let a = 1.5708; const cuts = kinds.length > 1 ? kinds.map(k => { const e = s('path', { d: `M${x} ${y}L${x + R * Math.cos(a)} ${y + R * Math.sin(a)}`, class: 'ring' }); a -= 6.2832 * g.filter(q => q === k).length / 4; return e; }) : []; return [s('circle', { cx: x, cy: y, r: R, class: kinds.length > 1 ? 'ring' : 'fill' }), ...cuts]; }));
  const word = p.read.each.map((e, i) => s('text', { x: 0, y: -52 + i * 28, 'text-anchor': 'middle', 'font-size': 25, 'font-weight': e.felt === e.meant ? 800 : 120, class: 'word' }, FEELINGS[e.meant])); out.read = s('svg', { viewBox: '-106 -106 212 212', class: 'glass', 'aria-hidden': 'true' }, s('circle', { r: 104, class: 'hair' }), word);
  const ht = log.hold.trace, y = r => clamp((r - 4) / 28) * 1.2 - .6; out.hold = ht && ht.length > 1 ? glass(poly(fit(ht.map(a => a[0]), y), 'truth'), poly(fit(ht.map(a => a[1] || ht[0][0]), y), 'mine')) : glass(poly([[-.7, y(log.hold.from)], [.7, y(log.hold.to)]], 'truth')); return out;
}
function captions(v) {
  const p = v.parts, dead = p.fine.each.flatMap(e => e.asked).filter(a => a.taught < .02).length, n = p.fine.each.flatMap(e => e.asked).length, left = b => b > 0 ? pc(Math.pow(2, -b)) : 100;
  return { strangers: p.strangers.bits > .05 ? `You narrowed them to ${left(p.strangers.bits)}% of the circle. A machine, ${left(p.strangers.model)}%.` : `No closer than chance. A machine got to ${left(p.strangers.model)}% of the circle.`, closer: p.closer.touched ? `${Math.round(p.closer.seconds)} seconds to touch. Frightened ${p.closer.flinches === 1 ? 'once' : p.closer.flinches ? p.closer.flinches + ' times' : 'never'}.` : `No touch. Frightened ${p.closer.flinches} times.`, fortunes: p.fortunes.eq.hope < .25 ? 'You saw what they got, and not what they’d hoped for.' : p.fortunes.eq.leak > .18 ? 'Your own luck coloured theirs.' : 'You counted their hopes, not just their luck.', fine: dead ? `${dead} of your ${n} questions had only one possible answer.` : `All ${n} of your questions could have changed your mind.`, read: `They read ${p.read.right} of your 5 feelings.`, hold: p.hold.together < 1 ? 'You breathed calmly, alone.' : `Together for ${Math.round(p.hold.together)} seconds${p.hold.back ? `, and back ${Math.max(1, Math.round(p.hold.back))} s after the door` : ''}.` };
}
const PRACTISE = { strangers: 'Watch the breath before the face. And when you’re unsure, say so.', closer: 'Stop when they do. Let them take the next step.', fortunes: 'Before “how did it go?”, ask “what were you hoping for?”', fine: 'Skip questions that can only get a “no, I’m fine”.', read: 'Pick one feeling people miss in you, and say its name out loud.', hold: 'Match them first. Calm comes after.' };

export async function results(ctx) {
  const { stage, who, data, witness, mark, sound, shared } = ctx, log = witness.log, v = verdict(who, log, data); ctx.verdict = v;
  stage.wipe(); stage.say(); stage.layout({}); await stage.night(false); document.body.classList.remove('testing'); document.body.classList.add('done'); window.Amogh?.tuck(false);
  const eq = v.eq.toFixed(1), W = Math.min(innerWidth - 44, 900), narrow = innerWidth < 640, pics = pictures(v, log, data.clips, data.scenes), cap = captions(v), weak = PARTS.reduce((a, b) => v.parts[b].known - v.parts[b].cost < v.parts[a].known - v.parts[a].cost ? b : a);
  const link = async () => location.origin + location.pathname + '#r=' + await pack(who.seed, log), said = h('span', { role: 'status', class: 'said' });
  const view = h('article', { id: 'result', tabindex: -1 },
    h('section', { class: 'first' }, h('div', { class: 'quotient', role: 'img', 'aria-label': `EQ ${eq}: known ${pc(v.known)} percent, cost ${pc(v.cost)} percent` },
      h('div', { class: 'frac' }, h('div', {}, h('b', {}, pc(v.known)), h('span', {}, 'understood')), h('hr'), h('div', {}, h('b', {}, pc(v.cost)), h('span', {}, 'cost them'))), h('div', { class: 'equals' }, h('b', {}, eq), h('span', {}, shared ? 'EQ' : 'your EQ'))),
      h('p', { class: 'lead' }, v.eq < 1 ? 'Being known by you costs people more than it gives them. That can change.' : v.eq < 2.5 ? 'You find people out, and they pay some of the price.' : v.eq < 5 ? 'You find people out, and they hardly feel it.' : 'You find people out almost for free.'), h('p', { class: 'fine' }, `1 is break even. If you did it again you’d land between ${v.range[0].toFixed(1)} and ${v.range[1].toFixed(1)}.`)),
    h('section', {}, h('h2', {}, 'This is who you met.'), h('div', { class: 'portrait' }, portrait(who, v, data.scenes).map(([t, k]) => h('p', { style: { 'font-weight': heavy(k) } }, t))), h('p', { class: 'fine' }, 'Heavy lines are what you found out. Faint ones, you missed. No one will meet them again.')),
    h('section', {}, h('h2', {}, 'The climb.'), climb(v, narrow ? 360 : 900, narrow ? 400 : 520)),
    h('section', { class: 'six' }, PARTS.map(p => h('figure', {}, pics[p], h('figcaption', {}, h('b', {}, NAME[p]), cap[p])))),
    h('section', {}, h('h2', {}, 'Your equation for a feeling.'), equation('yours', v.parts.fortunes.eq.hope, v.parts.fortunes.eq.carry, v.parts.fortunes.eq.self), equation('theirs', .6, who.carry, 0)),
    h('section', {}, h('h2', {}, 'Try this next.'), h('p', { class: 'huge' }, PRACTISE[weak])),
    h('section', { class: 'last' }, h('p', { class: 'acts' }, act('Meet someone else', () => { location.href = location.pathname + '?go'; }), act('Save the picture', async () => { await picture(ctx, v); said.textContent = 'Saved.'; }, 'quiet'), act('Copy my link', async () => { const u = await link(); try { await navigator.clipboard.writeText(u); said.textContent = 'Copied.'; } catch { prompt('Your link', u); } }, 'quiet'), said),
      h('p', { class: 'fine' }, 'An invention, not a diagnosis. Nothing left this device. ', h('a', { href: 'how.html' }, 'How it works')),
      h('details', {}, h('summary', {}, 'Check the seal'), h('p', { class: 'fine' }, 'Who they are was fixed before you began. This is the fingerprint taken then: '), h('code', {}, mark), h('p', { class: 'fine' }, 'And this is everything it was taken from. Run it through any SHA-256 tool:'), h('code', {}, JSON.stringify(who)))),
    h('section', {}, h('now-you-know', {}, ['A feeling is what happened, minus what was hoped for.', '“Are you angry with me?” gets the same answer whether they are or not.', 'You can’t calm someone from far away. Go to where they are first.'].map(t => h('p', {}, t)))));
  document.body.append(view); requestAnimationFrame(() => view.classList.add('here')); view.focus({ preventScroll: true }); if (!shared) sound.chord(v.eq > 1 ? 'warm' : 'open');
  new IntersectionObserver((E, o) => E.forEach(e => { if (e.isIntersecting) { e.target.classList.add('drawn'); o.unobserve(e.target); } }), { threshold: .4 }).observe(view.querySelector('.climb'));
  // the air on the first screen: warm for what was learned, cold for what it cost
  const A = () => { const q = view.querySelector('.quotient').getBoundingClientRect(); stage.put(narrow ? stage.W * .5 : stage.W * .74, narrow ? 62 + stage.W * .43 - view.scrollTop : q.top + q.height * .5, narrow ? stage.W * .43 : Math.min(stage.H * .40, stage.W * .23), 12); }; A(); view.addEventListener('scroll', A, { passive: true }); stage.on('resize', A);
  stage.tick(dt => { if (view.scrollTop > stage.H) return; stage.person({ breath: Math.sin(stage.time * .9), flow: -.55 + .3 * Math.sin(stage.time * .9), warmth: clamp(v.known * 1.1), unrest: v.cost * .5, size: 1.1, smile: 0, frown: 0 }, dt, 0, .06); const c = clamp(v.cost) * dt * 7; for (const u of [-.42, .42]) stage.air.puff(stage.X(u), stage.Y(-.3), -c, 0, stage.R * .1); });
}

async function picture(ctx, v) {
  const { stage } = ctx, c = document.createElement('canvas'), W = 1080, H = 1350; c.width = W; c.height = H; const g = c.getContext('2d'), F = (w, z) => { g.font = `${w} ${z}px Ysabeau, sans-serif`; }; await Promise.all([200, 500, 800].map(w => document.fonts.load(`${w} 60px Ysabeau`)));
  g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, W, H); const view = document.getElementById('result'); if (view.scrollTop > 0) { view.scrollTop = 0; await stage.wait(.2); }
  await stage.until(() => Math.abs(stage.lens.y - stage.aim.y) + Math.abs(stage.lens.x - stage.aim.x) < 2); await stage.wait(1.2);
  const L = { ...stage.lens }, d = stage.dpr, R = 330;
  if (L.r > 60 && L.y > 0 && L.y < stage.H) await stage.still(cv => { g.save(); g.beginPath(); g.arc(W / 2, 430, R, 0, 7); g.clip(); g.drawImage(cv, (L.x - L.r) * d, (L.y - L.r) * d, 2 * L.r * d, 2 * L.r * d, W / 2 - R, 430 - R, 2 * R, 2 * R); g.restore(); });
  g.strokeStyle = g.fillStyle = '#16171e'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, 430, R, 0, 7); g.stroke(); g.textBaseline = 'alphabetic'; g.textAlign = 'center';
  F(300, 150); g.fillText(pc(v.known), 330, 960); g.fillText(pc(v.cost), 330, 1130); g.fillRect(220, 995, 220, 3); F(500, 34); g.textAlign = 'left'; g.fillText('known', 455, 950); g.fillText('cost', 455, 1120); F(700, 250); g.textAlign = 'right'; g.fillText(v.eq.toFixed(1), W - 90, 1080); F(500, 34); g.fillText('EQ', W - 96, 1130);
  F(500, 32); g.textAlign = 'left'; g.fillText('Unsaid', 90, 1270); g.textAlign = 'right'; g.fillText('Built by Amogh Sai Krishnan', W - 90, 1270); const u = c.toDataURL('image/png'), a = h('a', { href: u, download: 'unsaid.png' }); document.body.append(a); a.click(); a.remove(); return u;
}
