// A rigged character talking (docs/characters.md, "Faces that talk"): the face's parameters (the dot
// face's own: src/face/params.js) while a line is said, for the engine's face rig on the character
// (src/chars/face-rig.js). Shared by the story scene (games/scene.html) and the talking frame
// (games/talk.html), so both move the same parts the same way.
//   createTalker()                        one a character
//     .update(dt, { talking, text, at, mood, listening, level })  -> params (jawOpen, smile, mouthWide, ...)
//       text, at: the line and how far it is said (the letter now); the mouth takes the shape of
//       that letter's sound (vowels open the jaw, e/i widen, o/u round, m/b/p press the lips)
//       level: with a real voice (src/chars/voice.js), its loudness now, 0 to 1: the jaw opens with
//       it and the mouth rests in its pauses; left out, the letters alone move it (no sound)
//       mood: an expression preset's name (src/plugins/presets.js); it blends in and stays
//       through the line (Phex: "give them emotions during the talk")
//   moodOf(text)                          a line's mood: given by hand (voices/moods.js), else a guess from its words
//   talkTurns(turns, t, params)           the speaker's nod (skin.js poseBones turns)
import { PRESETS } from '../plugins/presets.js';
import { LINE_MOODS } from './voices/moods.js';

export const TALK = {
  spring: 26,     // how fast the mouth reaches a sound's shape (higher: snappier)
  moodIn: 0.5,    // seconds a mood takes to come
  moodTalk: 0.85, // a mood's strength while talking
  moodListen: 0.45, // the one listening shows a little of the line's mood
  nod: 0.03,      // the nod, radians
  quiet: 0.08,    // with a voice: below this loudness the mouth rests (voice.js QUIET)
  voiceJaw: [0.45, 0.8], // with a voice: a letter's jaw times (a + b * loudness)
};
// the talking frame's lines (games/talk.html), each with the mood its words give
export const TALK_LINES = ['Unknown ships, coming in fast. I have never seen these before.', 'Ha, we got them! Beautiful shooting.', 'Too many of them. Fall back, run!', 'Enough. They will pay for this.', 'We lost the cruiser. Sorry, it was too late.', 'Hold the line and wait for my mark.'];
export const KEYS = ['jawOpen', 'smile', 'mouthWide', 'mouthRound', 'lipPress', 'upperLipRaise', 'browRaise', 'browInnerUp', 'browFurrow'];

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

export function createTalker() {
  const now = Object.fromEntries(KEYS.map((k) => [k, 0])), vel = Object.fromEntries(KEYS.map((k) => [k, 0]));
  const mood = Object.fromEntries(KEYS.map((k) => [k, 0]));
  let clock = 0;
  return {
    params: now,
    update(dt, { talking = false, text = '', at = 0, mood: name = 'neutral', listening = false, level = null } = {}) {
      dt = Math.min(Math.max(dt, 0), 0.25); clock += dt;
      // the mood: the preset's brows and mouth, blended in
      const P = PRESETS[name]?.params ?? {}, k = talking ? TALK.moodTalk : listening ? TALK.moodListen : 0.3;
      for (const key of KEYS) mood[key] += (((P[key] ?? 0) * k) - mood[key]) * Math.min(1, dt / TALK.moodIn * 3);
      // the mouth: the sound of the letter being said (the one typed now; the spring blends the fast ones)
      let s = talking ? soundOf(text[Math.min(text.length - 1, Math.floor(at))]) : REST;
      const paused = talking && level != null && level < TALK.quiet; // a pause in the voice: the mouth rests
      if (talking && level != null) s = level < TALK.quiet ? REST : [s[0] * (TALK.voiceJaw[0] + TALK.voiceJaw[1] * Math.min(1, level)), s[1], s[2], s[3], s[4]]; // the voice's loudness
      const goal = { jawOpen: s[0], mouthWide: s[1], mouthRound: s[2], lipPress: s[3], upperLipRaise: s[4] };
      // small steps: one big step of a stiff spring (a slow frame) would fly off
      const n = Math.min(60, Math.ceil(dt / (1 / 240))), h = dt / n;
      for (let i = 0; i < n; i++) for (const key of KEYS) {
        const g = (goal[key] ?? 0) + mood[key] * (key === 'jawOpen' ? (talking && !paused ? 0.4 : 0) : 1) + (key === 'browRaise' && talking ? now.jawOpen * 0.2 : 0);
        vel[key] += ((g - now[key]) * TALK.spring * TALK.spring - vel[key] * 2 * TALK.spring * 0.8) * h;
        now[key] += vel[key] * h;
      }
      now.jawOpen = now.jawOpen < 0.01 && !talking ? 0 : Math.max(0, Math.min(1, now.jawOpen)); // shut is shut
      for (const key of ['mouthWide', 'mouthRound', 'lipPress', 'upperLipRaise', 'browRaise', 'browInnerUp', 'browFurrow']) now[key] = Math.max(0, Math.min(1, now[key]));
      now.smile = Math.max(-1, Math.min(1, now.smile));
      return now;
    },
    get clock() { return clock; },
  };
}

export function talkTurns(turns, t, params = null) {
  const nod = TALK.nod * Math.sin(t * 5) + (params ? params.jawOpen * 0.02 : 0);
  turns.Head = [...(turns.Head ?? []), [1, 0, 0, nod]];
  return turns;
}
