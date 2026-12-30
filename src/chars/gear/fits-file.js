// The settings of the gear (docs/designer.md) and the file fits.js, with no DOM and no 3D library, so Node reads it too.
// What a setting means: fit.js.
//
//   tidyFit(n), tidyFits(all), fitsText(all)   as told in fit.js; tidyArms(a) the arms' two angles, or null
import { GEAR, canDress, canWear } from './gear.js';
import { tidyBars } from '../bars.js';

export const LIMITS = Object.freeze({ move: 4, size: Object.freeze([0.4, 2.2]), arms: Object.freeze([-10, 30]) });
export const num = (x) => (Number.isFinite(x) ? x : 0);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), round = (x, k) => Math.round(x * k) / k || 0;
export const three = (a) => [0, 1, 2].map((i) => num(a?.[i]));

export function tidyFit(n) {
  const move = three(n?.move).map((x) => round(clamp(x, -LIMITS.move, LIMITS.move), 1000)), turn = three(n?.turn).map((x) => round(((x + 180) % 360 + 360) % 360 - 180, 10)), size = round(clamp(num(n?.size) || 1, ...LIMITS.size), 1000), out = {};
  if (move.some(Boolean)) out.move = move; if (turn.some(Boolean)) out.turn = turn; if (size !== 1) out.size = size;
  return Object.keys(out).length ? out : null;
}
// how far the arms hang off the body, left and right, in degrees (Phex: "a general model shoulder (arm) modifier"; src/chars/moves/play.js)
export function tidyArms(a) { const n = [0, 1].map((i) => round(clamp(num(a?.[i]), ...LIMITS.arms), 10)); return n.some(Boolean) ? n : null; }
export function tidyFits(all) {
  const out = {};
  for (const who of Object.keys(all ?? {}).sort()) { const a = canDress(who) && tidyArms(all[who]?.arms); if (a) out[who] = { arms: a }; const b = canDress(who) && tidyBars(all[who]?.bars); if (b) (out[who] ??= {}).bars = b; for (const id of Object.keys(GEAR)) { const n = canWear(who, id) && tidyFit(all[who]?.[id]); if (n) (out[who] ??= {})[id] = n; } }
  return out;
}
export function fitsText(all) {
  const say = (n) => (Array.isArray(n) ? `[${n.join(', ')}]` : n && typeof n === 'object' ? `{ ${Object.entries(n).map(([k, v]) => `${/^\w+$/.test(k) ? k : `'${k}'`}: ${say(v)}`).join(', ')} }` : `${n}`);
  return `// Where a character's gear sits, set by hand: written by the Character designer (games/designer.html, docs/designer.md).
// What each part means: src/chars/gear/fit.js. Not listed: it sits where pieces.js puts it. arms: how far they hang off the body, [left, right] in degrees. bars: the buffers of the clothes (src/chars/bars.js).
export const FITS = {
${Object.entries(tidyFits(all)).map(([who, P]) => `  '${who}': {\n${Object.entries(P).map(([id, n]) => `    ${id}: ${say(n)},\n`).join('')}  },\n`).join('')}};
`;
}
