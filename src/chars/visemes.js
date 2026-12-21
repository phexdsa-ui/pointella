// The mouth's shapes for the sounds of speech (docs/characters.md, "Faces that talk"), and when a
// recorded line has which (docs/voices.md, "Mouth shapes"; written by voices/visemes.mjs).
//   VISEMES           a letter's mouth: [jawOpen, mouthWide, mouthRound, lipPress, upperLipRaise]
//   fileKey(bytes)    a recording's key (a hash of the file): shapes made from another recording are not used
//   readShapes(text)  "M4A7_3" (a letter, then how many steps, in base 36) -> a track
//   mouthAt(track, t) the mouth at t seconds: { s: [5 numbers], rest } gliding between neighbours
export const STEP = 0.02; // seconds a step

// Choices made while building, for Phex to tune
export const VISEMES = {
  _: [0, 0, 0, 0, 0],            // a pause
  A: [0.6, 0.08, 0, 0, 0],      // father, cat, cup
  E: [0.38, 0.3, 0, 0, 0],      // bed, her, the
  I: [0.22, 0.5, 0, 0, 0.05],    // see, sit, yes
  O: [0.45, 0, 0.38, 0, 0],      // thought, go
  U: [0.18, 0, 0.55, 0, 0],       // you, good, we
  M: [0, 0, 0, 0.6, 0],          // m, b, p: the lips shut
  F: [0.06, 0.08, 0, 0.1, 0.4], // f, v: the lower lip at the teeth
  S: [0.08, 0.38, 0, 0, 0.1],   // s, z: teeth together, wide
  C: [0.12, 0, 0.36, 0, 0.2],    // sh, ch, j: pushed forward
  T: [0.18, 0.18, 0, 0, 0],       // t, d, n, l, th
  K: [0.24, 0.1, 0, 0, 0],      // k, g, ng, h
  R: [0.18, 0, 0.28, 0, 0],       // r
};

export function fileKey(bytes) { // FNV-1a, 32 bits, as voice.js lineKey
  const b = new Uint8Array(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength); let h = 0x811c9dc5;
  for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

export function readShapes(text) {
  if (!/^([_A-Z][0-9a-z])+$/.test(text ?? '')) return null;
  const track = []; let at = 0;
  for (let i = 0; i < text.length; i += 2) {
    const v = text[i], len = parseInt(text[i + 1], 36) * STEP, last = track[track.length - 1];
    if (!VISEMES[v]) return null;
    if (last?.v === v) last.end += len; else track.push({ v, at, end: at + len });
    at += len;
  }
  return track;
}

// Lips shut are shut: m, b, p (and f, v) are held whole; the others glide into their neighbours over
// BLEND seconds round each border, as a mouth does (a short sound between two vowels never gets its full shape).
const BLEND = 0.05, HARD = 'MF';
export function mouthAt(track, t) {
  const end = track.length ? track[track.length - 1].end : 0;
  if (!(t >= 0) || t >= end) return { v: '_', s: VISEMES._, rest: true };
  let i = 0; while (track[i].end <= t) i++;
  const c = track[i], own = VISEMES[c.v];
  if (HARD.includes(c.v)) return { v: c.v, s: own, rest: false };
  const mix = (n, d) => { if (!n || d >= BLEND || HARD.includes(n.v)) return null; const k = 0.5 * (1 - d / BLEND); return VISEMES[n.v].map((x, j) => own[j] + (x - own[j]) * k); };
  const s = (t - c.at < c.end - t ? mix(track[i - 1], t - c.at) : mix(track[i + 1], c.end - t)) ?? own;
  return { v: c.v, s, rest: c.v === '_' };
}
