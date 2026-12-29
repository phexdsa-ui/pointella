// One character's face settings (docs/characters.md, "The Face tool"): src/chars/cast/models/<id>/face.js, written by
// the Face tool (games/face.html), read through rigged.js (RIGGED[id].texFace, .tune).
//   export default {
//     marks: { seamLine, eyes, chin, eye, brow, jawWidth, depth, chinFade, lidSkin },  where the face is on the textured model (face-rig.js faceOf); lidSkin: how much
//                                                      skin over an eye moves with its lid (shares of the eye's height, 1.15), less for low brows
//     moods: { joy: { strength: 1.1, smile: 0.7 } },   how this face shows a mood: `strength` times the preset
//                                                      (src/plugins/presets.js), a named part in place of the preset's
//     talk: { jaw: 0.9, lips: 1.1 },                   how far the jaw opens and the lips shape while it talks (1: as everyone)
//   };
// What is left out is as for everyone. Data in, data out: no page, no three.js.
import { PRESETS } from '../plugins/presets.js';

export const MOODS = ['neutral', 'joy', 'sadness', 'anger', 'surprise', 'fear'];
// the parts a mood can set: [key, its word, from, to]
export const MOOD_PARTS = [['smile', 'Smile', -1, 1], ['jawOpen', 'Jaw', 0, 1], ['browRaise', 'Brows up', 0, 1], ['browInnerUp', 'Inner brows', 0, 1], ['browFurrow', 'Furrow', 0, 1], ['eyeWide', 'Eyes wide', 0, 1], ['eyeSquint', 'Squint', 0, 1], ['eyeClose', 'Lids down', 0, 0.6], ['lipPress', 'Lips pressed', 0, 1]];
const near = (a, b) => Math.abs(a - b) < 0.005;
const round = (x) => (Array.isArray(x) ? x.map(round) : typeof x === 'number' ? Math.round(x * 1000) / 1000 : x);

// A mood's parameters on this face
export function moodParams(name, tune = null) {
  const P = PRESETS[name]?.params ?? {}, T = tune?.moods?.[name];
  if (!T) return P;
  const { strength = 1, ...own } = T;
  return Object.fromEntries(Object.entries({ ...P, ...own }).map(([k, v]) => [k, v * strength]));
}

// The settings with what is as for everyone left out, and the numbers short
export function tidyTune({ marks = {}, moods = {}, talk = {} } = {}) {
  const M = {};
  for (const [name, T] of Object.entries(moods)) {
    const P = PRESETS[name]?.params ?? {}, own = Object.entries(T).filter(([k, v]) => !near(v, k === 'strength' ? 1 : P[k] ?? 0));
    if (own.length) M[name] = Object.fromEntries(own.map(([k, v]) => [k, round(v)]));
  }
  const K = Object.fromEntries(Object.entries(talk).filter(([, v]) => !near(v, 1)).map(([k, v]) => [k, round(v)]));
  const out = { marks: Object.fromEntries(Object.entries(marks).filter(([, v]) => v != null).map(([k, v]) => [k, round(v)])) };
  if (Object.keys(M).length) out.moods = M;
  if (Object.keys(K).length) out.talk = K;
  return out;
}

// What would break the face rig in these marks (words; [] when nothing)
export function marksProblems(m) {
  const bad = [], L = m.seamLine ?? [];
  if (L.length < 2 || L.some((p, i) => i && p[0] <= L[i - 1][0])) bad.push('the lips\' points must run from left to right');
  const seam = L.length ? L.map((p) => p[1]).reduce((a, b) => a + b) / L.length : -0.14;
  if (!(m.chin < seam && seam < 0 && m.eye > 0 && m.brow > m.eye)) bad.push('from below: chin, lips, nose, eyes, brows');
  for (const e of m.eyes ?? []) if (!(e[4] > e[5] && Math.abs(e[2]) > Math.abs(e[0]))) bad.push('an eye: the upper lid over the lower one, the outer corner outside');
  if ((m.eyes?.length ?? 1) > 2 || m.eyes?.length === 0) bad.push('one eye (for both) or two');
  return bad;
}

// The file itself
export function tuneText(title, tune) {
  const T = tidyTune(tune), line = (o) => Object.entries(o).map(([k, v]) => `    ${k}: ${JSON.stringify(v).replace(/,/g, ', ').replace(/"(\w+)":/g, '$1: ')},\n`).join('');
  return `// ${title}'s face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js\nexport default {\n`
    + Object.entries(T).map(([k, o]) => `  ${k}: {\n${line(o)}  },\n`).join('') + '};\n';
}
