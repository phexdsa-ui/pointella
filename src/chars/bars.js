// The buffers of someone's clothes (docs/designer.md, "Buffers"; Phex: "is there a view in the character designer where those buffers can be
// seen and edited?"): round bars along the bones that push the cloth aside (swing.js, body). rigged.js (bars) and worn.js (BODY) have them as
// made; what was changed by hand stands in gear/fits.js under `bars`, by a bar's name. No DOM and no 3D library.
//   barId(bar)            'L_Upperarm>L_Forearm:cape'
//   otherSide(id)         the same bar on the other side of the body, or null
//   tidyBar(n), tidyBars(all)   { r, r2, move } within BAR; null when nothing is left. r, r2: how thick at its two ends (world units, a character is
//                         10 tall; 0 at both: off), move: [x, y, z] off its bones, as she stands at rest: x to her left, y up, z forward
//   withBars(list, all)   the bars with those changes
export const BAR = Object.freeze({ thick: 2.5, move: 1.5 });
export const barId = (b) => `${b.from}>${b.to}${b.for ? `:${b.for}` : ''}`;
export const otherSide = (id) => (/^[LR]_/.test(id) ? id.replace(/\b([LR])_/g, (_, s) => `${s === 'L' ? 'R' : 'L'}_`) : null);
const round = (x) => Math.round(x * 1000) / 1000 || 0, num = (x) => Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function tidyBar(n) {
  const out = {}; for (const k of ['r', 'r2']) if (num(n?.[k])) out[k] = round(clamp(n[k], 0, BAR.thick));
  if (Array.isArray(n?.move)) { const m = [0, 1, 2].map((i) => (num(n.move[i]) ? round(clamp(n.move[i], -BAR.move, BAR.move)) : 0)); if (m.some(Boolean)) out.move = m; }
  return Object.keys(out).length ? out : null;
}
export function tidyBars(all) {
  const out = {}; for (const id of Object.keys(all ?? {}).sort()) { const n = /^\w+>\w+(:\w+)?$/.test(id) && tidyBar(all[id]); if (n) out[id] = n; }
  return Object.keys(out).length ? out : null;
}
export const withBars = (list, all) => list.map((b) => { const n = tidyBar(all?.[barId(b)]); return n ? { ...b, r2: b.r2 ?? b.r, ...n } : b; });
