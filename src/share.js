// A result fits in a link. It sits after the #, so it is never sent to any server.
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const through = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
const trim = v => typeof v === 'number' ? +v.toFixed(3) : Array.isArray(v) ? v.map(trim) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trim(x)])) : v;
const thin = t => t && t.filter((_, i) => i % Math.ceil(t.length / 40) === 0);
export async function pack(seed, log) {
  const { began, ...rest } = log; void began; const l = trim(rest); if (l.closer.trace) l.closer.trace = thin(l.closer.trace); if (l.hold.trace) l.hold.trace = thin(l.hold.trace);
  return b64(await through(new TextEncoder().encode(JSON.stringify({ seed, log: l })), new CompressionStream('deflate-raw')));
}
export async function unpack(t) {
  const o = JSON.parse(new TextDecoder().decode(await through(un(t), new DecompressionStream('deflate-raw')))), L = o.log, num = (...a) => a.every(Number.isFinite);
  if (!num(o.seed) || L.strangers.length !== 5 || !L.strangers.every(a => num(a.x, a.y, a.size)) || L.fortunes.answers.length !== 12 || !num(...L.fortunes.answers) || L.fine.length !== 2 || L.read.each.length !== 5 || !num(L.hold.together, L.hold.seconds, L.hold.hurt, L.closer.hurt)) throw new Error('not a result'); return o;
}
