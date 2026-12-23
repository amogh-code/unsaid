// Real activation points from published brain scans (Neurosynth), drawn as dots
// inside the glass. The places that a meeting leans on glow, and warm the air.
import { PARTS } from './judge.js';

export async function loadBrain(air, base = '') {
  const [meta, buf] = await Promise.all([fetch(base + 'data/brain.json').then(r => r.json()), fetch(base + 'data/brain.bin').then(r => r.arrayBuffer())]);
  air.loadDots(buf); return new Brain(air, meta);
}
export class Brain {
  constructor(air, meta) { this.air = air; this.meta = meta; this.turn = .6; this.alpha = 0; this.want = 0; this.w = [0, 0, 0, 0, 0, 0]; this.part = null; }
  show(part) { this.part = part; this.want = 1; }
  hide() { this.want = 0; }
  matrix() {                                    // MNI x right, y forward, z up, turned about the vertical and tipped a little toward us
    const c = Math.cos(this.turn), s = Math.sin(this.turn), t = .24, ct = Math.cos(t), st = Math.sin(t);
    const rows = [[c, s, 0], [s * st, -c * st, ct], [s * ct, -c * ct, -st]];
    return [rows[0][0], rows[1][0], rows[2][0], rows[0][1], rows[1][1], rows[2][1], rows[0][2], rows[1][2], rows[2][2]];
  }
  step(dt, warmAir = true) {
    this.turn += dt * .16; this.alpha += (this.want - this.alpha) * Math.min(1, dt * 2.2);
    PARTS.forEach((p, i) => { this.w[i] += ((p === this.part ? 1 : 0) - this.w[i]) * Math.min(1, dt * 2); });
    if (!warmAir || !this.part || this.alpha < .3) return;
    const m = this.matrix(), [cx, cy, r] = this.air.look.lens;
    for (const [x, y, z] of this.meta.parts[this.part].peaks) { const a = x / 95, b = (y + 18) / 95, c = (z - 14) / 95, X = m[0] * a + m[3] * b + m[6] * c, Y = m[1] * a + m[4] * b + m[7] * c, Z = m[2] * a + m[5] * b + m[8] * c, k = 1 / (1 - Z * .22); this.air.puff(cx + X * k * r * .98, cy + Y * k * r * .98, dt * 2.1 * this.alpha, .1 * dt, r * .05); }
  }
  draw(night) { this.air.drawDots({ rot: this.matrix(), weights: this.w, alpha: this.alpha, size: Math.max(1.4, this.air.look.lens[2] * this.air.H / 190), base: night ? [.86, .88, .93] : [.10, .11, .15], hot: night ? [1, .66, .44] : [.86, .30, .10] }); }
}
