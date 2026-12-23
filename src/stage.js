// The room everything happens in: one canvas of air, one round glass, a column
// of words, and the visitor's hand. Meetings only talk to this file.
import { Air } from './air.js';
import { weather } from './body.js';

export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, k) => a + (b - a) * k;
export const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } };
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const p in v) e.style.setProperty(p, v[p]);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c);
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const k in props || {}) if (props[k] != null) e.setAttribute(k, props[k]);
  for (const c of kids.flat(9)) if (c != null) e.append(c);
  return e;
}

// The mark: a disc of light with a knife edge crossing it. Also the button and
// the progress sign: the further you are, the further the knife has come.
let discs = 0;
export function disc(k = .5, size = 22) {
  const id = 'd' + (++discs);
  const e = s('svg', { viewBox: '-12 -12 24 24', width: size, height: size, class: 'disc', 'aria-hidden': 'true' },
    s('clipPath', { id }, s('circle', { r: 10 })),
    s('g', { 'clip-path': `url(#${id})` }, s('rect', { class: 'knife', x: -34, y: -12, width: 24, height: 24 })),
    s('circle', { r: 10, class: 'rim' }));
  e.set = v => e.style.setProperty('--k', (clamp(v) * 20).toFixed(2) + 'px');
  e.set(k);
  return e;
}
export function act(label, fn, cls = '') {
  return h('button', { class: 'act ' + cls, type: 'button', onclick: fn }, disc(.5, 26), h('span', {}, label));
}

export class Stage {
  constructor({ canvas, lines, marks, panel }) {
    this.canvas = canvas; this.panel = panel; this.marksBox = marks; this.lines = lines;
    this.q = new URLSearchParams(location.search);
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.low = this.q.has('low');                         // coarse air, for tests on machines without graphics
    this.speed = +(this.q.get('speed') || 1);             // shortens the pauses, never the physics
    const small = Math.min(innerWidth, innerHeight) < 600;
    this.dpr = this.low ? .5 : Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
    this.size();
    this.air = new Air(canvas, this.low ? { simShort: 56, heatShort: 150, jacobi: 6 } : small ? { simShort: 112, heatShort: 400, jacobi: 12 } : {});
    this.rim = s('g', {}); this.in = s('g', {}); lines.append(this.rim, this.in);
    this.clock = s('circle', { r: 1, class: 'clock', pathLength: 1, transform: 'rotate(-90)', 'stroke-dasharray': '0 1' });
    this.rim.append(this.clock);
    this.ticks = new Set(); this.subs = {}; this.time = 0; this.acc = 0; this.last = 0; this.after = null;
    this.brain = null; this.isNight = false; this.gone = false; this.slow = 0; this.next = 0;
    this.lens = { x: this.W / 2, y: this.H / 2, r: 10 }; this.aim = { ...this.lens }; this.lv = { x: 0, y: 0, r: 0 }; this.stiff = 5; this.home = true;
    this.p = { px: this.W / 2, py: this.H / 2, u: 9, v: 9, x: 0, y: 0, su: 0, sv: 0, down: false, seen: false, type: 'mouse', moved: 0, id: null };
    this.keys = new Set();
    this.listen(); this.layout(); Object.assign(this.lens, this.aim); this.publish();
    requestAnimationFrame(t => this.frame(t));
  }
  size() {
    this.W = innerWidth; this.H = innerHeight;
    this.canvas.width = Math.max(2, Math.round(this.W * this.dpr)); this.canvas.height = Math.max(2, Math.round(this.H * this.dpr));
  }
  // wide: words on the left, glass on the right. tall: glass on top, words below.
  layout(o = this.opts || {}) {
    this.opts = o; const { W, H } = this, m = clamp(W * .05, 22, 96);
    this.wide = W / H > 1.05;
    if (this.wide) {
      const tw = Math.min(o.text || 440, W * (o.share || .33)), x0 = m + tw + Math.min(56, W * .03), R = Math.min(H * .43 - 6, (W - m * .7 - x0) / 2) * (o.scale || 1);
      this.spot = { x: (x0 + W - m * .7) / 2, y: H * .5, r: R }; this.col = { x: m, w: tw, top: 0 };
    } else {
      const R = Math.min(W * .455, H * (o.tall || .25)), y0 = 58 + (o.tall ? 0 : Math.max(0, H - 58 - 2 * R - 330) * .45);
      this.spot = { x: W / 2, y: y0 + R, r: R }; this.col = { x: m, w: W - 2 * m, top: y0 + 2 * R + (o.tall ? 12 : 22) };
    }
    const root = document.documentElement; root.classList.toggle('wide', this.wide);
    root.style.setProperty('--m', m + 'px'); root.style.setProperty('--col', this.col.w + 'px'); root.style.setProperty('--top', this.col.top + 'px');
    if (this.home) this.aim = { ...this.spot };
  }
  goHome(stiff = 5) { this.home = true; this.stiff = stiff; this.aim = { ...this.spot }; }
  put(x, y, r, stiff = 5) { this.home = false; this.stiff = stiff; this.aim = { x, y, r }; }

  listen() {
    addEventListener('resize', () => {
      const w = innerWidth, hh = innerHeight;
      if (w === this.W && Math.abs(hh - this.H) < 90 && this.p.type === 'touch') return;   // a phone's address bar sliding away
      this.size(); this.air.resize(); this.layout(); this.emit('resize');
    });
    const P = this.p, take = e => { P.px = e.clientX; P.py = e.clientY; P.type = e.pointerType || 'mouse'; P.moved = this.time; };
    addEventListener('pointermove', e => {
      if (P.id != null && e.pointerId !== P.id) return;
      take(e); P.seen = true; this.emit('move', e);
    }, { passive: true });
    addEventListener('pointerdown', e => {
      if (e.button) return;
      take(e); this.where(); P.seen = true;
      if (e.target.closest?.('button,a,input,[role=slider],label,summary')) return;
      P.down = true; P.id = e.pointerId; this.emit('down', e);
    });
    const up = e => {
      if (P.id != null && e.pointerId !== P.id) return;
      const was = P.down; P.down = false; P.id = null;
      if (e.pointerType === 'touch') P.seen = false;
      if (was) this.emit('up', e);
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    document.addEventListener('pointerleave', () => { if (!P.down) P.seen = false; });
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (!e.repeat) this.keys.add(e.key); this.emit('key', e); });
    addEventListener('keydown', e => { if (e.key === 'Enter' && !this.paused && !e.target.closest?.('button,a,summary,[role=slider]')) { const a = [...this.panel.querySelectorAll('.words.here .act:not(:disabled)')].pop(); if (a) { e.preventDefault(); a.click(); } } });
    addEventListener('keyup', e => { this.keys.delete(e.key); this.emit('keyup', e); });
    addEventListener('blur', () => { this.keys.clear(); if (P.down) { P.down = false; P.id = null; this.emit('up'); } });
    addEventListener('contextmenu', e => { if (document.body.classList.contains('testing') && !e.target.closest?.('a')) e.preventDefault(); });
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gone = true; this.emit('lost'); });
  }
  on(k, fn) { (this.subs[k] ||= new Set()).add(fn); return () => this.subs[k].delete(fn); }
  emit(k, e) { for (const f of [...(this.subs[k] || [])]) f(e); }
  tick(fn) { this.ticks.add(fn); return () => this.ticks.delete(fn); }
  until(fn) { return new Promise(r => { const off = this.tick(dt => { const v = fn(dt); if (v) { off(); r(v); } }); }); }
  wait(sec) { let t = 0; return this.until(dt => (t += dt * this.speed) >= sec); }
  over(sec, fn, curve = ease) { let t = 0; return this.until(dt => { t = Math.min(1, t + dt * this.speed / sec); fn(curve(t)); return t >= 1; }); }

  // ---- places: u and v run from -1 to 1 across the glass ----
  X(u) { return (this.lens.x + u * this.lens.r) / this.H; }
  Y(v) { return 1 - (this.lens.y - v * this.lens.r) / this.H; }
  get R() { return this.lens.r / this.H; }
  where() {
    const P = this.p; P.u = (P.px - this.lens.x) / this.lens.r; P.v = -(P.py - this.lens.y) / this.lens.r;
    P.x = P.px / this.H; P.y = 1 - P.py / this.H; P.inside = P.u * P.u + P.v * P.v < 1;
  }
  publish() {
    const st = document.documentElement.style, L = this.lens;
    st.setProperty('--cx', L.x.toFixed(1) + 'px'); st.setProperty('--cy', L.y.toFixed(1) + 'px'); st.setProperty('--r', L.r.toFixed(1) + 'px');
    this.rim.setAttribute('transform', `translate(${L.x} ${L.y}) scale(${L.r})`);
    this.in.setAttribute('transform', `translate(${L.x} ${L.y}) scale(${L.r} ${-L.r})`);
  }

  frame(now) {
    if (this.gone) return;
    requestAnimationFrame(t => this.frame(t));
    const dt = clamp((now - this.last) / 1000, .001, .05); this.last = now;
    if (document.hidden) return; if (this.paused) { this.air.draw(); return; }
    this.time += dt; this.pace(dt);
    const L = this.lens, A = this.aim, V = this.lv, w = this.stiff; let moved = false;
    for (const k of ['x', 'y', 'r']) {
      const n = Math.max(1, Math.ceil(dt * w / .4));
      for (let i = 0; i < n; i++) { const d = dt / n; V[k] += (w * w * (A[k] - L[k]) - 2 * w * V[k]) * d; L[k] += V[k] * d; }
      if (Math.abs(V[k]) > .5 || Math.abs(A[k] - L[k]) > .05) moved = true; else L[k] = A[k];
    }
    if (moved || this.moved) this.publish(); this.moved = moved;
    const P = this.p, ou = P.u, ov = P.v; this.where();
    const a = Math.min(1, dt * 18); P.su += ((P.u - ou) / dt - P.su) * a; P.sv += ((P.v - ov) / dt - P.sv) * a;
    this.air.look.lens = [L.x / this.H, 1 - L.y / this.H, L.r / this.H];
    for (const f of [...this.ticks]) f(dt);
    this.acc += dt; if (this.acc > 1 / 80) { this.air.step(Math.min(this.acc, .034)); this.acc = 0; }
    this.air.draw();
    if (this.brain && this.brain.alpha > .004) this.brain.draw(this.isNight);
    if (this.after) { const f = this.after; this.after = null; f(); }
  }
  // if this machine can't keep up, draw the air more coarsely rather than slowly
  pace(dt) {
    if (this.low) return;
    this.slow = this.slow * .985 + (dt > .024 ? .015 : 0);
    if (this.time < 2 || this.time < this.next || this.slow < .6 || this.air.opt.heatShort <= 240) return;
    const o = this.air.opt; o.heatShort = Math.round(o.heatShort * .75); o.simShort = Math.max(72, Math.round(o.simShort * .8)); o.jacobi = Math.max(8, o.jacobi - 3);
    this.dpr = Math.max(1, this.dpr - .35); this.size(); this.air.resize(); this.emit('resize'); this.next = this.time + 3; this.slow = 0;
  }
  still(fn) { return new Promise(r => { this.after = () => r(fn(this.canvas)); }); }   // read the picture in the same breath it was drawn

  // ---- words, as few as possible ----
  say(...kids) {
    const old = [...this.panel.children];
    for (const o of old) { o.classList.remove('here'); o.inert = true; setTimeout(() => o.remove(), 320); }
    const box = h('div', { class: 'words' }, ...kids); this.panel.append(box);
    setTimeout(() => box.classList.add('here'), old.length ? 180 : 30);
    this.box = box; return box;
  }
  ask(label, cls) { return new Promise(r => { const b = act(label, () => { b.disabled = true; buzz(8); r(); }, cls); this.box.append(h('p', { class: 'acts' }, b)); }); }

  // ---- things drawn in the glass ----
  mark(text, u, v, cls = '') {
    const e = h('span', { class: 'mark ' + cls }, text);
    e.at = (a, b) => { e.style.setProperty('--u', a.toFixed(4)); e.style.setProperty('--v', b.toFixed(4)); return e; };
    e.at(u, v); this.marksBox.append(e); requestAnimationFrame(() => e.classList.add('here')); return e;
  }
  line(tag, props) { const e = s(tag, props); this.in.append(e); return e; }
  wipe() {
    for (const e of [...this.in.children, ...this.marksBox.children]) { e.classList.add('gone'); e.classList.remove('here'); setTimeout(() => e.remove(), 300); }
    this.arc(0);
  }
  arc(f) { this.clock.setAttribute('stroke-dasharray', `${clamp(f).toFixed(4)} 2`); this.clock.style.opacity = f > .002 ? 1 : 0; }
  person(st, dt, u = 0, v = 0, scale = 1) { weather(this.air, this.X(u), this.Y(v), this.R * scale, st, dt); }
  beat(u, v, amp) { this.air.ring(this.X(u), this.Y(v), amp); }

  // the knife crosses the room: day to night, or back
  async night(on, sec = 1.9) {
    if (on === this.isNight) return;
    const a = on ? -1.2 : 1.2, look = this.air.look, flip = () => document.documentElement.classList.toggle('night', on); this.isNight = on;
    if (this.calm) { look.cut = -a; flip(); return; }
    setTimeout(flip, sec * 420 / this.speed);
    await this.over(sec, k => { look.cut = a - 2 * a * k; });
  }
}

// ---- type set into the picture itself ----
const FACE = 'Ysabeau, "Gill Sans", "Trebuchet MS", sans-serif';
export const face = (...w) => Promise.all(w.map(x => document.fonts.load(`${x} 60px Ysabeau`).catch(() => {})));

// Words that give off air. Each word can be warmer or colder than the room.
export class Letters {
  constructor(stage) { this.st = stage; this.ink = document.createElement('canvas'); this.mask = document.createElement('canvas'); this.boxes = []; }
  // lines: [[{t, warm, stir}]]; x and y are where the block starts (or is centred) in px
  set(lines, { x, y, size, weight = 300, align = 'left', lead = .98, spread = 0 }) {
    const { ink, mask, st } = this, d = st.dpr, m = .5;
    ink.width = st.canvas.width; ink.height = st.canvas.height; mask.width = Math.ceil(st.W * m); mask.height = Math.ceil(st.H * m);
    const a = ink.getContext('2d'), b = mask.getContext('2d'); a.scale(d, d); b.scale(m, m);
    for (const c of [a, b]) { c.font = `${weight} ${size}px ${FACE}`; c.textBaseline = 'alphabetic'; }
    a.fillStyle = '#000'; this.boxes = [];
    const top = y - (lines.length - 1) * size * lead / 2 + size * .30;
    lines.forEach((ln, i) => {
      const sp = a.measureText(' ').width, full = a.measureText(ln.map(w => w.t).join(' ')).width, Y = top + i * size * lead;
      let X = align === 'center' ? x - full / 2 : x;
      for (const w of ln) {
        const ww = a.measureText(w.t).width; a.fillText(w.t, X, Y);
        b.fillStyle = `rgb(${Math.round(127.5 + 127.5 * clamp(w.warm, -1, 1))},${Math.round(255 * clamp(w.stir))},0)`; b.strokeStyle = b.fillStyle; b.lineWidth = size * spread; b.lineJoin = 'round'; if (spread) b.strokeText(w.t, X, Y); b.fillText(w.t, X, Y);
        this.boxes.push({ x: X, y: Y - size * .33, w: ww }); X += ww + sp;
      }
    });
    st.air.upload('ink', ink); st.air.upload('mask', mask); return this;
  }
  static fit(lines, max, start, weight = 300) {
    const c = document.createElement('canvas').getContext('2d'); c.font = `${weight} ${start}px ${FACE}`;
    return Math.min(start, start * max / Math.max(...lines.map(l => c.measureText(l).width)));
  }
}
// break a sentence into n lines of about the same length
export function rag(text, n) {
  const w = text.split(' '); if (n <= 1) return [text]; if (w.length <= n) return w;
  let best = null, cost = 1e9;
  const go = (i, left, acc) => {
    if (left === 1) { const all = [...acc, w.slice(i).join(' ')], m = Math.max(...all.map(l => l.length)), c = m * 3 + all.reduce((t, l) => t + m - l.length, 0) * .3; if (c < cost) { cost = c; best = all; } return; }
    for (let j = i + 1; j <= w.length - left + 1; j++) go(j, left - 1, [...acc, w.slice(i, j).join(' ')]);
  };
  go(0, n, []); return best;
}
