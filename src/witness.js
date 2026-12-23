// THE WITNESS: the side that sees you.
//
// Writes down what the visitor did and when. It is never told the truth about
// someone, so it can't lean one way or the other. The log stays on this device.

export class Witness {
  constructor() { this.log = { began: Date.now(), strangers: [], closer: null, fortunes: null, fine: [], read: null, hold: null }; }
  note(part, value) { if (Array.isArray(this.log[part])) this.log[part].push(value); else this.log[part] = value; }
}
