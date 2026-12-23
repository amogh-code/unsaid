// Meeting four. They say one thing. Four stories could be behind it.
import { h, act, clamp, Letters, rag } from '../stage.js';
import { brief } from '../rounds.js';
import { weigh } from '../judge.js';

const weight = p => Math.round(60 + 880 * Math.pow(p, .75));
export async function fine(ctx) {
  const { stage, sound, who, data, witness, air } = ctx;
  stage.wipe(); stage.say(); await stage.night(true); await brief(ctx, 'fine'); stage.say(); stage.layout({ text: 520, share: .37, tall: .122 }); stage.goHome(8); await stage.until(() => Math.abs(stage.lens.r - stage.aim.r) + Math.abs(stage.lens.x - stage.aim.x) + Math.abs(stage.lens.y - stage.aim.y) < 1);
  const L = new Letters(stage), look = air.look; let give = 0, now = null;
  const speak = async (text, [warm, stir]) => {
    give = 0; await stage.over(.3, k => { look.inkOn = Math.min(look.inkOn, 1 - k); }); now = { text, warm, stir }; set(); sound.voice(text, warm, stir); sound.mood(warm, stir, .8); setTimeout(() => sound.hush(1.2), 1800); await stage.over(.5, k => { look.inkOn = k; }); give = 1;
  };
  const set = () => { if (!now) return; const R = stage.lens.r, n = now.text.length < 9 ? 1 : now.text.length < 24 ? 2 : now.text.length < 44 ? 3 : 4, lines = rag(now.text, n), size = Letters.fit(lines, R * (n > 3 ? 1.35 : 1.5), R * (n > 2 ? .27 : .36), 400); L.set(lines.map(l => [{ t: l, warm: Math.sign(now.warm) * Math.max(.4, Math.abs(now.warm)), stir: now.stir }]), { x: stage.lens.x, y: stage.lens.y, size, weight: 400, align: 'center', lead: 1.04, spread: .05 }); };
  const offs = [stage.tick(dt => { if (give) air.letters(1 - Math.exp(-dt * 5)); }), stage.on('resize', set)];
  const old = { buoy: air.buoy, cool: air.cool }; air.buoy = 1.9; air.cool = 1.9;

  for (const [n, sc] of who.scenes.entries()) {
    const D = data.scenes.find(x => x.id === sc.id); let b = [.25, .25, .25, .25], done, held = -1; const asks = [], finish = new Promise(r => done = r);
    const pct = [], lines = sc.order.map(i => { const p = h('small', {}); pct[i] = p; const e = h('p', { class: 'story', role: 'slider', tabindex: 0, 'aria-label': D.stories[i], 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('span', {}, D.stories[i]), p);
      e.addEventListener('pointerdown', ev => { held = i; e.setPointerCapture?.(ev.pointerId); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(k, () => { held = -1; });
      e.addEventListener('keydown', ev => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key]; if (k) { ev.preventDefault(); b = weigh(b, i, .12 * k); show(); } }); e.i = i; return e; });
    const show = () => lines.forEach(e => { const p = b[e.i]; e.style.fontWeight = weight(p); e.setAttribute('aria-valuenow', Math.round(p * 100)); pct[e.i].textContent = Math.round(p * 100) + '%'; });
    const off = stage.tick(dt => { if (held >= 0) { b = weigh(b, held, dt * .95); show(); } });
    const says = h('div', { class: 'asks' }, sc.moves.map(i => h('button', { type: 'button', onclick: async e => { if (asks.length > 2 || says.classList.contains('wait')) return; asks.push({ move: i, before: b.map(x => +x.toFixed(3)) }); e.currentTarget.classList.add('said'); e.currentTarget.disabled = true; says.classList.add('wait'); await speak(D.moves[i].reply[sc.truth], D.moves[i].air[sc.truth]); says.classList.remove('wait'); go.disabled = false; if (asks.length > 2) says.classList.add('spent'); } }, D.moves[i].say)));
    const go = act('I know what it is', () => done()); go.disabled = true;
    stage.say(h('p', { class: 'set' }, D.set), h('p', { class: 'hint' }, 'Hold down the story you believe'), h('div', { class: 'stories' }, lines), h('p', { class: 'hint' }, 'Ask up to three things'), says, h('p', { class: 'acts' }, go)); show(); speak(D.says, D.air);
    await finish; off(); witness.note('fine', { id: sc.id, asks, belief: b.map(x => +x.toFixed(3)) });
    // the truth gets all the weight
    says.remove(); go.parentElement.remove(); stage.box.querySelectorAll('.hint').forEach(e => e.remove()); lines.forEach(e => { e.inert = true; e.classList.add('told', e.i === sc.truth ? 'true' : 'false'); e.style.fontWeight = e.i === sc.truth ? 800 : 40; });
    const right = b[sc.truth]; sound.chord(right > .5 ? 'warm' : 'cold'); stage.box.append(h('p', {}, right > .75 ? 'You knew.' : right > .4 ? 'You half knew.' : 'You didn’t see it.')); await stage.ask(n ? 'Go on' : 'Another evening');
  }
  give = 0; await stage.over(.4, k => { look.inkOn = 1 - k; }); offs.forEach(f => f()); Object.assign(air, old); stage.layout({}); stage.goHome();
}
