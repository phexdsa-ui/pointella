// A rigged character talking (docs/characters.md, "Faces that talk"): the face's parameters (the dot
// face's own: src/face/params.js) while a line is said, for the engine's face rig on the character
// (src/chars/face-rig.js). Shared by the story scene (games/scene.html) and the talking frame
// (games/talk.html), so both move the same parts the same way.
//   createTalker()                        one a character
//     .update(dt, { talking, text, at, mood, listening, level, mouth })  -> params (jawOpen, smile, mouthWide, ...)
//       text, at: the line and how far it is said (the letter now); the mouth takes the shape of
//       that letter's sound (vowels open the jaw, e/i widen, o/u round, m/b/p press the lips)
//       level: with a real voice (src/chars/voice.js), its loudness now, 0 to 1: the jaw opens with
//       it and the mouth rests in its pauses; left out, the letters alone move it (no sound)
//       mouth: the shape of the sound the voice says now ({ s, rest }, voice.js line.mouth(), made from the
//       recording: visemes.js); it takes the letters' place. Left out or null: the letters and the loudness
//       tune: the character's own settings (RIGGED[id].tune, face-tune.js): how strong each mood, the jaw and the lips are on it
//       show: a mood held at its talking strength without a word said (the Face tool)
//       mood: an expression preset's name (src/plugins/presets.js); it blends in and stays
//       through the line (Phex: "give them emotions during the talk")
//     createTalker({ seed }): the eyes live on their own, talking or not: blinks and small looks to the side,
//     as often as the mood has them (LIFE); the head is held as the mood holds it and stirs a little
//   moodOf(text)                          a line's mood: given by hand (voices/moods.js), else a guess from its words
//   talkTurns(turns, t, params, talking)  the head: the mood's tilt and the stir, and the speaker's nod with the
//                                         weight of the voice (skin.js poseBones turns)
import { moodParams } from './face-tune.js';
import { LINE_MOODS } from './voices/moods.js';

export const TALK = {
  spring: 26,     // how fast the mouth reaches a sound's shape (higher: snappier)
  moodIn: 0.5,    // seconds a mood takes to come
  moodTalk: 0.85, // a mood's strength while talking
  moodListen: 0.45, // the one listening shows a little of the line's mood
  nod: 0.03,      // the nod, radians
  quiet: 0.08,    // with a voice: below this loudness the mouth rests (voice.js QUIET)
  lips: 48,       // with the voice's own shapes: a quicker mouth, the sounds are short
  shapeJaw: [0.75, 0.4], // and a sound's jaw times (a + b * loudness)
  // while a mouth speaks, the sounds lead it: this much of a mood's own mouth stays, the brows, eyes and head keep the mood whole
  // (Phex: "talking and emotion at once is a bit ... strange"); the whole mood comes back in a pause
  moodMouth: { smile: 0.4, mouthWide: 0.25, mouthRound: 0.25, upperLipRaise: 0.25, lipPress: 0.25, jawOpen: 0.15 },
  moodJaw: 0.4,   // a mood's jaw when it is shown without a word (in a pause of the voice the jaw rests)
  lead: [0.06, 0.3], // seconds the sounds take to get the mouth, and to give it back (so the gap between two words does not flap)
  stress: 0.35,   // the brows go with a loud word: this much of how far it stands over the line's loudness
  voiceJaw: [0.45, 0.8], // with a voice: a letter's jaw times (a + b * loudness)
};
// the talking frame's lines (games/talk.html), each with the mood its words give
export const TALK_LINES = ['Unknown ships, coming in fast. I have never seen these before.', 'Ha, we got them! Beautiful shooting.', 'Too many of them. Fall back, run!', 'Enough. They will pay for this.', 'We lost the cruiser. Sorry, it was too late.', 'Hold the line and wait for my mark.'];
// how the eyes live in each mood: seconds between blinks (from, to), how long a blink takes, how often the look
// wanders (seconds) and how far, and how the head is held (radians: nod down, turn, tilt) and stirs. Choices.
export const LIFE = {
  neutral: { blink: [2.4, 5], shut: 0.17, look: [1.6, 3.6], far: 0.45, head: [0, 0, 0], stir: 1 },
  joy: { blink: [2, 4], shut: 0.18, look: [1.4, 3], far: 0.45, head: [-0.03, 0, 0.05], stir: 1.4 },
  sadness: { blink: [2.2, 4.4], shut: 0.32, look: [2.4, 4.5], far: 0.35, head: [0.09, 0, 0.06], stir: 0.6 },
  anger: { blink: [4.5, 8], shut: 0.14, look: [3, 6], far: 0.15, head: [0.06, 0, 0], stir: 0.6 },
  surprise: { blink: [3, 6], shut: 0.13, look: [1.2, 2.6], far: 0.5, head: [-0.06, 0, 0], stir: 1 },
  fear: { blink: [0.8, 2.2], shut: 0.12, look: [0.5, 1.3], far: 0.9, head: [-0.02, 0.05, 0.02], stir: 1.6 },
};
export const HEAD = ['headPitch', 'headYaw', 'headRoll'];
export const KEYS = ['jawOpen', 'smile', 'mouthWide', 'mouthRound', 'lipPress', 'upperLipRaise', 'browRaise', 'browInnerUp', 'browFurrow', 'eyeClose', 'eyeWide', 'eyeSquint', 'gazeX', 'gazeY'];

// A letter's mouth: [jawOpen, mouthWide, mouthRound, lipPress, upperLipRaise]
const SOUND = { a: [0.65, 0.1, 0, 0, 0], e: [0.38, 0.55, 0, 0, 0], i: [0.28, 0.7, 0, 0, 0], y: [0.28, 0.55, 0, 0, 0],
  o: [0.5, 0, 0.6, 0, 0], u: [0.22, 0, 0.85, 0, 0], w: [0.15, 0, 0.8, 0, 0],
  m: [0, 0, 0, 0.75, 0], b: [0.02, 0, 0, 0.7, 0], p: [0.02, 0, 0, 0.75, 0],
  f: [0.08, 0.1, 0, 0.2, 0.45], v: [0.1, 0.1, 0, 0.15, 0.4], s: [0.12, 0.45, 0, 0, 0.1], z: [0.12, 0.4, 0, 0, 0.1],
  t: [0.18, 0.25, 0, 0, 0], d: [0.2, 0.2, 0, 0, 0], n: [0.18, 0.2, 0, 0, 0], l: [0.25, 0.15, 0, 0, 0], r: [0.22, 0, 0.3, 0, 0],
  c: [0.2, 0.3, 0, 0, 0], k: [0.22, 0.2, 0, 0, 0], g: [0.25, 0.15, 0, 0, 0], h: [0.35, 0.05, 0, 0, 0], j: [0.2, 0.1, 0.35, 0, 0],
  q: [0.2, 0, 0.6, 0, 0], x: [0.2, 0.35, 0, 0, 0] };
const REST = [0, 0, 0, 0, 0];
const soundOf = (ch) => SOUND[ch?.toLowerCase()] ?? (/[0-9]/.test(ch ?? '') ? SOUND.e : REST);

// A guess at a line's mood from its words (a choice, for Phex to tune; a line may also give its own)
const MOODS = [
  ['fear', /\b(run|retreat|too many|fall back|get out|we can't|no way|they're everywhere|help)\b/i],
  ['anger', /\b(damn|enough|pay for|destroy|crush|traitor|how dare|fire everything|now!)\b/i],
  ['joy', /\b(ha|haha|yes|great|nice|got (it|him|them)|we did it|beautiful|good|thanks|well done)\b/i],
  ['sadness', /\b(lost|gone|sorry|didn't make it|too late|alone)\b/i],
  ['surprise', /\b(what|look|wait|whoa|is that|unknown|never seen)\b/i],
];
const HAND = Object.entries(LINE_MOODS).map(([t, mood]) => [new RegExp(`^${t.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace('{n}', '\\d+').replace('{boss}', '.+')}$`), mood]); // the hand-given moods (src/chars/voices/moods.js)
export function moodOf(text = '') {
  for (const [re, name] of HAND) if (re.test(text.trim())) return name;
  for (const [name, re] of MOODS) if (re.test(text)) return name;
  if (/!/.test(text)) return 'surprise';
  return 'neutral';
}

export function createTalker({ seed = 1 } = {}) {
  const now = Object.fromEntries([...KEYS, ...HEAD].map((k) => [k, 0])), vel = Object.fromEntries(KEYS.map((k) => [k, 0]));
  const mood = Object.fromEntries(KEYS.map((k) => [k, 0])), own = ['eyeClose', 'gazeX', 'gazeY']; // own: moved by blinks and looks, not the spring
  let clock = 0, r = (seed * 2654435761) >>> 0, mean = 0, loud = 0, lead = 0;
  const rnd = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; }, within = ([a, b]) => a + (b - a) * rnd();
  let blinks = 0, blinkAt = -9, shut = 0.17, nextBlink = 0.6 + rnd() * 2.5, nextLook = rnd() * 2, look = [0, 0], held = [0, 0, 0];
  return {
    params: now,
    update(dt, { talking = false, text = '', at = 0, mood: name = 'neutral', listening = false, level = null, mouth = null, tune = null, show = false } = {}) {
      dt = Math.min(Math.max(dt, 0), 0.25); clock += dt;
      // the mood: the preset's brows, eyes and mouth, blended in
      const P = moodParams(name, tune), L = LIFE[name] ?? LIFE.neutral, k = talking || show ? TALK.moodTalk : listening ? TALK.moodListen : 0.3, soft = Math.min(1, dt / TALK.moodIn * 3);
      for (const key of KEYS) mood[key] += (((P[key] ?? 0) * k) - mood[key]) * soft;
      // the mouth: the voice's own shape now, or the sound of the letter being said (the spring blends the fast ones)
      let s = !talking ? REST : mouth ? mouth.s : soundOf(text[Math.min(text.length - 1, Math.floor(at))]);
      const quiet = level != null && level < TALK.quiet, paused = talking && (mouth ? mouth.rest : quiet); // a pause in the voice: the mouth rests
      if (talking && mouth) s = [s[0] * (level == null ? 1 : TALK.shapeJaw[0] + TALK.shapeJaw[1] * Math.min(1, level)), ...s.slice(1)];
      else if (talking && level != null) s = quiet ? REST : [s[0] * (TALK.voiceJaw[0] + TALK.voiceJaw[1] * Math.min(1, level)), s[1], s[2], s[3], s[4]]; // the voice's loudness
      const { jaw: jawK = 1, lips: lipK = 1 } = tune?.talk ?? {}, goal = { jawOpen: s[0] * jawK, mouthWide: s[1] * lipK, mouthRound: s[2] * lipK, lipPress: s[3], upperLipRaise: s[4] };
      // a stressed word: louder than the line so far
      const v = talking && level != null ? Math.min(1, level) : 0; mean += (v - mean) * Math.min(1, dt / 0.8); loud += (Math.max(0, v - mean) - loud) * Math.min(1, dt / 0.09);
      const stress = loud * TALK.stress, speaks = talking && !paused ? 1 : 0; lead += (speaks - lead) * Math.min(1, dt / TALK.lead[speaks ? 0 : 1]);
      // small steps: one big step of a stiff spring (a slow frame) would fly off
      const n = Math.min(60, Math.ceil(dt / (1 / 240))), h = dt / n, spring = mouth ? TALK.lips : TALK.spring;
      const share = (key) => (key === 'jawOpen' ? (s[3] > 0.5 ? 0 : talking ? TALK.moodMouth.jawOpen * lead : show ? TALK.moodJaw : 0) : (1 - lead) + (TALK.moodMouth[key] ?? 1) * lead); // lips shut for m, b, p: shut in every mood
      for (let i = 0; i < n; i++) for (const key of KEYS) {
        if (own.includes(key)) continue;
        const S = key in goal ? spring : TALK.spring;
        const g = (goal[key] ?? 0) + mood[key] * share(key) + (key === 'browRaise' && talking ? (name === 'anger' ? 0 : now.jawOpen * 0.2 + stress) : key === 'browFurrow' && name === 'anger' ? stress : 0);
        vel[key] += ((g - now[key]) * S * S - vel[key] * 2 * S * 0.8) * h;
        now[key] += vel[key] * h;
      }
      now.jawOpen = now.jawOpen < 0.01 && !talking ? 0 : Math.max(0, Math.min(1, now.jawOpen)); // shut is shut
      for (const key of KEYS) if (key !== 'jawOpen' && key !== 'smile' && !own.includes(key)) now[key] = Math.max(0, Math.min(1, now[key]));
      now.smile = Math.max(-1, Math.min(1, now.smile));
      // the eyes: a blink (down fast, up slower), the look jumping to a new spot now and then
      if (clock >= nextBlink) { blinks++; blinkAt = clock; shut = L.shut; nextBlink = clock + shut + (rnd() < 0.12 ? 0.12 : within(L.blink)); }
      const b = (clock - blinkAt) / shut, lids = b >= 1 ? 0 : b < 0.4 ? b / 0.4 : 1 - ((b - 0.4) / 0.6) ** 2;
      now.eyeClose = Math.max(Math.min(0.6, mood.eyeClose), lids);
      if (clock >= nextLook) { look = rnd() < (talking ? 0.55 : 0.4) ? [0, 0] : [(rnd() * 2 - 1) * L.far, (rnd() * 2 - 1) * L.far * 0.5]; nextLook = clock + within(L.look); } // back to the other's face again and again
      const jump = Math.min(1, dt * 30);
      now.gazeX += (Math.max(-1, Math.min(1, look[0] + mood.gazeX)) - now.gazeX) * jump; now.gazeY += (Math.max(-1, Math.min(1, look[1] + mood.gazeY)) - now.gazeY) * jump;
      // the head: held as the mood holds it, stirring, a little after the eyes
      const t = clock + seed * 7, on = talking ? 1 : listening ? 0.55 : 0.3, st = L.stir * (talking ? 1 : 0.6);
      const to = [L.head[0] * on + Math.sin(t * 0.53 + 1) * 0.012 * st + loud * 0.09, L.head[1] * on + Math.sin(t * 0.71) * 0.03 * st + now.gazeX * 0.05, L.head[2] * on + Math.sin(t * 0.43 + 2) * 0.016 * st];
      held = held.map((x, i) => x + (to[i] - x) * Math.min(1, dt * (i ? 4 : 9)));
      HEAD.forEach((key, i) => { now[key] = held[i]; });
      return now;
    },
    get clock() { return clock; },
    get blinks() { return blinks; }, // so far
  };
}

export function talkTurns(turns, t, params = null, talking = true) {
  const nod = (talking ? TALK.nod * 0.5 * Math.sin(t * 5) + (params ? params.jawOpen * 0.02 : 0) : 0) + (params?.headPitch ?? 0);
  turns.Head = [...(turns.Head ?? []), [1, 0, 0, nod], [0, 1, 0, params?.headYaw ?? 0], [0, 0, 1, params?.headRoll ?? 0]];
  return turns;
}
