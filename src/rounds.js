// The six rounds in plain words, and a small moving demonstration of each. The
// start page and the instructions before every round both play these.
import { h, s, act, clamp, ease, mix } from './stage.js';

export const ROUNDS = {
  strangers: { verb: 'Read', line: 'See how five strangers feel.', title: 'Read five strangers.', steps: ['Watch the air for twelve seconds.', 'Press the spot that fits how they felt.', 'Not sure? Drag the ring wider.'] },
  closer: { verb: 'Approach', line: 'Get close, gently.', title: 'Get close without scaring them.', steps: ['Move towards them slowly.', 'If they pull back, stop and wait.', 'Reach them within a minute.'] },
  fortunes: { verb: 'Imagine', line: 'Guess how their luck feels.', title: 'Guess how their luck feels.', steps: ['See what they hoped for, then got.', 'Drag up for good, down for bad.', 'Old feelings linger. Carry them over.'] },
  fine: { verb: 'Ask', line: 'Find what “fine” means.', title: 'Find out what “fine” means.', steps: ['Four stories. One is true.', 'Ask up to three things and watch the air.', 'Hold down the story you believe.'] },
  read: { verb: 'Show', line: 'Let them read you.', title: 'Now they read you.', steps: ['You get a feeling, like joy.', 'Press, and move the way it feels.', 'They learn you, then they guess.'] },
  hold: { verb: 'Calm', line: 'Breathe a panic away.', title: 'Calm someone down.', steps: ['Press, breathe in. Let go, breathe out.', 'Join their fast breath first.', 'Then slow down. They’ll follow.'] },
};
export const ORDER = Object.keys(ROUNDS);

const k = (t, a, b) => ease(clamp((t - a) / (b - a)));
const HAND = 'M13 31c-2-3-5.500-7-7.500-9.500-1.700-2.200 1-4.600 3.200-3l3.300 2.700V6.500a2.500 2.500 0 0 1 5 0V15l8 1.600c2.500.500 3.800 2.200 3.500 4.700L27.300 31Z';
const PATHS = {                                              // how a hand moves when it feels something
  joy: t => [.5 * Math.sin(t * 1.9), -.3 + .55 * Math.abs(Math.sin(t * 4.6))], grief: t => [-.05 + .08 * Math.sin(t), .42 - .2 * t],
};

// Each scene is a loop: at time t, where the hand is, how they are, what the caption says.
const SCENE = {
  strangers: { secs: 9.5, at(t) {
    if (t < 4.2) return { tag: 'watch', arc: t / 4.2, them: { warmth: -.5, unrest: .55, rate: 24, size: 1 } };
    const m = k(t, 4.7, 5.9), g = k(t, 6.7, 7.6), at = [mix(.5, -.45, m), mix(.42, .34, m)];
    return { axes: 1, tag: t < 6.2 ? 'press how they felt' : 'wider if you’re unsure', hand: [at[0] + g * .3, at[1] - g * .1, t > 6 && t < 8], ring: t > 6 ? [...at, .13 + .19 * g] : null, word: t > 6 ? 'upset' : '' };
  } },
  closer: { secs: 11, at(t) {
    if (t < 4) { const y = t < 1.2 ? -.8 : mix(-.8, -.32, k(t, 1.2, 1.6)) - .5 * k(t, 2.8, 3.8), f = clamp((t - 1.4) * 4) * (1 - k(t, 3, 4)); return { tag: 'too fast', hand: [0, y], ring: [0, y, .07], them: { warmth: .3 - 1.1 * f, unrest: f, rate: 14 + 18 * f, size: 1 - .35 * f }, at: [0, .1 + .12 * f] }; }
    const y = -.82 + .3 * k(t, 4, 5.6) + .22 * k(t, 6.6, 7.8) + .24 * k(t, 8.6, 9.6), w = k(t, 5, 9.6); return { tag: 'slowly', hand: [0, y], ring: [0, y, .07], them: { warmth: .3 + .6 * w, unrest: .03, rate: 12, size: 1 + .2 * w }, at: [0, .1 - .06 * w] };
  } },
  fortunes: { secs: 9, at(t) {
    const up = t > 4.5, u = up ? t - 4.5 : t, H = up ? -.2 : .3, G = up ? .42 : -.42, fall = k(u, .6, 1.2), y = (up ? .5 : -.5) * k(u, 1.9, 2.9);
    return { tag: u < 1.6 ? 'hoped, then got' : up ? 'so they feel good' : 'so they feel bad', luck: [H, mix(H, G, fall)], hand: [.18, y, u > 1.7 && u < 3.6], ring: [.18, y, .1], them: { warmth: y * 1.9, unrest: .05, rate: 13, size: .55 }, at: [.18, y] };
  } },
  fine: { secs: 8.5, at(t) {
    const p = k(t, 4, 6.6); return { tag: t < 3.4 ? 'watch the air, not the words' : 'hold the one you believe', says: t < 3.2 ? '“I’m fine.”' : '', list: t > 3.4 ? p : -1, hand: t > 3.4 ? [.34, -.09, t > 4 && t < 7] : null, them: t < 3.3 && { warmth: -.85, unrest: .25, rate: 11, size: .8 }, at: [0, .02] };
  } },
  read: { secs: 9, at(t) { const g = t > 4.5, u = g ? t - 4.5 : t, on = u > .7 && u < 4; return { tag: on ? 'press, and move' : '', huge: g ? 'grief' : 'joy', low: on, hand: [...PATHS[g ? 'grief' : 'joy'](Math.max(0, u - .7)), on], trail: on }; } },
  hold: { secs: 13, at(t, D) {                               // the pace falls while the two breathe together
    const rate = mix(26, 11, k(t, 3, 12)); D.ph = (D.ph + rate / 60 * D.dt) % 1; const c = (13 - rate) / 13, b = -Math.cos(6.2832 * D.ph), inn = D.ph < .5; return { tag: inn ? 'press: breathe in' : 'let go: breathe out', ring: [0, 0, .44 + .13 * b], thick: true, hand: [.5, -.5, inn], them: { warmth: .85 + 1.5 * Math.min(0, c), unrest: clamp(-c * .7), rate, size: 1, ph: D.ph } };
  } },
};

export class Demo {
  constructor(stage, kind) {
    this.st = stage; this.sc = SCENE[kind]; this.t = 0; this.dt = 0; this.ph = 0; this.b = 0; this.hb = 0; this.now = { warmth: 0, unrest: 0 }; this.size = 1; this.last = null; this.bits = [];
    const keep = e => { this.bits.push(e); return e; }, mark = (t, u, v, c) => keep(stage.mark(t, u, v, c));
    this.ring = keep(stage.line('circle', { class: 'ring' })); this.ring.style.opacity = 0;
    this.hand = mark('', 0, 0, 'hand'); this.hand.append(s('svg', { viewBox: '0 0 34 34', width: 44, height: 44 }, s('circle', { cx: 14.5, cy: 6, r: 6, class: 'dent' }), s('path', { d: HAND })));
    this.tag = mark('', 0, kind === 'strangers' ? -.5 : -.8, 'tag bold say');
    if (kind === 'strangers') { this.axes = [mark('bad', -.84, 0, 'end'), mark('good', .84, 0, 'end'), mark('stirred up', 0, .86, 'end'), mark('still', 0, -.86, 'end'), keep(stage.line('path', { d: 'M-.7 0H.7M0 -.38V.76M0 -.6V-.76', class: 'faint' }))]; this.word = mark('', -.45, .34, 'tag'); }
    if (kind === 'fortunes') { this.bar = keep(stage.line('path', { class: 'hope' })); this.bead = keep(stage.line('circle', { r: .05, cx: -.42, class: 'fill' })); this.tie = keep(stage.line('path', { class: 'tie' })); }
    if (kind === 'fine') { this.says = mark('', 0, .02, 'huge guess'); this.says.style.setProperty('--o', 1); this.list = ['tired', 'proud', 'hurt', 'jealous'].map((w, i) => { const e = mark(w, 0, .45 - i * .27, 'huge guess'); e.style.setProperty('--o', 0); return e; }); }
    if (kind === 'read') { this.huge = mark('', 0, 0, 'huge'); }
  }
  step(dt) {
    const S = this.st, t = this.t = (this.t + dt) % this.sc.secs; this.dt = dt; const f = this.sc.at(t, this), at = f.at || [0, 0];
    this.tag.textContent !== (f.tag || '') && (this.tag.textContent = f.tag || '');
    if (f.them) {                                            // the same air as in the test itself
      const n = this.now, q = Math.min(1, dt * 6), T = f.them; n.warmth += (T.warmth - n.warmth) * q; n.unrest += (T.unrest - n.unrest) * q; this.size += (T.size - this.size) * q; this.b = T.ph ?? (this.b + T.rate / 60 * dt) % 1; const a = 6.2832 * this.b;
      S.person({ breath: -Math.cos(a), flow: Math.sin(a) * .8, warmth: n.warmth, unrest: n.unrest, size: this.size, smile: 0, frown: 0 }, dt, at[0], at[1], .85);
      this.hb += dt * (.9 + n.unrest * .9); if (this.hb > 1) { this.hb = 0; S.beat(at[0], at[1], .25 + .5 * n.unrest); }
    }
    if (f.hand) { this.hand.at(f.hand[0], f.hand[1]); this.hand.classList.toggle('down', !!f.hand[2]); if (f.trail && this.last) trail(S, this.last, f.hand, dt); this.last = f.trail ? f.hand : null; } this.hand.style.opacity = f.hand ? '' : 0;
    this.ring.style.opacity = f.ring ? 1 : 0; if (f.ring) { this.ring.setAttribute('cx', f.ring[0]); this.ring.setAttribute('cy', f.ring[1]); this.ring.setAttribute('r', f.ring[2]); this.ring.style.strokeWidth = f.thick ? 3 : 2; }
    if (this.axes) { S.arc(f.arc || 0); this.axes.forEach(e => e.style.opacity = f.axes ? '' : 0); this.word.textContent = f.word || ''; }
    if (f.luck) { this.bar.setAttribute('d', `M-.66 ${f.luck[0]}H-.18`); this.bead.setAttribute('cy', f.luck[1]); this.tie.setAttribute('d', `M-.42 ${f.luck[0]}V${f.luck[1]}`); }
    if (this.list) { this.says.textContent = f.says; this.list.forEach((e, i) => { const p = i === 2 ? .25 + .72 * f.list : .25 - .24 * f.list; e.style.setProperty('--o', f.list < 0 ? 0 : .3 + .7 * p); e.style.fontWeight = Math.round(60 + 840 * p); }); }
    if (this.huge) { this.huge.textContent = f.huge; this.huge.classList.toggle('low', !!f.low); }
  }
  stop() { for (const e of this.bits) { e.classList.add('gone'); e.classList.remove('here'); e.style.opacity = ''; setTimeout(() => e.remove(), 300); } this.st.arc(0); }
}
// a hand moving through the air: up is warm, down is cold, fast is stirred up
export function trail(S, a, b, dt) {
  const vx = (b[0] - a[0]) / dt, vy = (b[1] - a[1]) / dt, sp = Math.hypot(vx, vy), R = S.R, n = clamp(Math.ceil(sp * dt / .05), 1, 8);
  for (let i = 1; i <= n; i++) { const x = S.X(a[0] + (b[0] - a[0]) * i / n), y = S.Y(a[1] + (b[1] - a[1]) * i / n), q = dt / n; S.air.push(x, y, clamp(vx, -9, 9) * R * q * 6, clamp(vy, -9, 9) * R * q * 6, R * .10); S.air.puff(x, y, clamp(vy * .35 + .3 * Math.sign(vy + .02), -1, 1) * (.6 + sp) * q * 14, clamp(sp / 6) * q * 6, R * .075); }
}

const steps = kind => h('ol', { class: 'steps' }, ROUNDS[kind].steps.map(t => h('li', {}, t)));
// Before a round: what you do, shown in the glass while the words say it.
export async function brief(ctx, kind, go = 'Start') {
  const { stage } = ctx, n = ORDER.indexOf(kind) + 1; stage.wipe(); stage.say(h('p', { class: 'fine' }, `Round ${n} of 6`), h('h2', {}, ROUNDS[kind].title), steps(kind));
  const d = new Demo(stage, kind), off = stage.tick(dt => d.step(dt)); await stage.ask(go); off(); d.stop(); ctx.sound.start(); await stage.wait(.3);
}
// In the middle of a round: everything stops until you've read it.
export function helper({ stage, sound }) {
  const nav = document.querySelector('header nav'), where = h('span', { class: 'where' }), b = h('button', { type: 'button', class: 'help' }, 'What do I do?'); nav.prepend(where, b); let kind = null; b.hidden = true;
  b.addEventListener('click', () => {
    if (!kind) return; const box = h('dialog', { class: 'helpbox', 'aria-label': ROUNDS[kind].title }, h('h2', {}, ROUNDS[kind].title), steps(kind), h('p', { class: 'acts' }, act('Carry on', () => box.close())));
    stage.paused = true; sound.c?.suspend?.(); box.addEventListener('close', () => { box.remove(); b.blur(); stage.paused = false; sound.c?.resume?.(); }); document.body.append(box); box.showModal();
  });
  nav.addEventListener('click', e => { if (e.detail) document.activeElement?.blur?.(); });   // so Enter and Space go back to the round
  return k => { kind = k; b.hidden = !k; where.textContent = k ? `${ORDER.indexOf(k) + 1} of 6` : ''; };
}
