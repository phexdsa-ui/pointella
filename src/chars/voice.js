// The characters' real voices (docs/voices.md): every line they can say, spoken once by a free,
// open speech model (Qwen3-TTS, Apache-2.0; src/chars/voices/render.mjs) in each character's own
// voice and the line's mood, and kept as a small audio file. The talk follows it: the line types as the voice says it
// and the mouth opens with its loudness (src/chars/talk.js, the `level` it takes).
//   VOICES                      a character's voice, described in words (a choice, for Phex)
//   lineKey(text)               the file name of a line (a hash of its words)
//   hasVoice(id, text)          is there a file for it (src/chars/voices/index.js, written by render.mjs)
//   voiceUrl(id, text, base)    where it is, from a page at depth `base`
//   envelopeOf(samples, rate)   its loudness, FPS steps a second, 0 to 1
//   spokenOf(env)               how much of the line is said at each step (pauses add nothing), 0 to 1
//   createVoice({ base })       the player a page keeps: play(id, text) -> a playing line or null
//     .play(id, text) -> Promise<{ dur, now() (seconds in), level(), said() (0..1), mouth(), done(), stop() } | null>
//       mouth(): the mouth's shape for the sound said now (visemes.js mouthAt), from voices/<id>/mouth.json; null when
//       there is none, or it was made from another recording (then the loudness moves the mouth, as before)
//       createVoice({ shapes: false }): never asks for them (a page whose faces only open and shut)
//   readVoice(id, text, base)   a line to be read, not played: its length, loudness and mouth at any second
//   VOICE_WAIT                  ms the words wait for a line's voice to load. Later than that they type without it, and a
//                               voice that comes then is dropped: words never start twice (Phex)
//     .on, .stop(), .unlock() (call it on a touch: a browser only lets sound start from one)
import { VOICED } from './voices/index.js';
import { readShapes, mouthAt, fileKey } from './visemes.js';

// One voice a character: how it sounds, in words, for Qwen3-TTS's voice design (src/chars/voices/qwen.py).
// Each character gets one acted take per mood from it, and every line is said in the voice of its mood's take
// (Phex: "3", one take per mood). The words are a choice made while building, for Phex to change; Bärchen's
// is deep and growly (Phex: "got no deep bearish voice").
export const VOICES = {
  warrior: { name: 'Ivan', desc: 'Male, about 45, a battle-hardened warrior. Very deep, low-pitched bass voice, rough and gravelly, with a slight Eastern European accent.' },
  mechanic: { name: 'Nova', desc: 'Female, about 25, a starship mechanic. Bright, quick, warm mezzo voice, a little husky, casual American accent.' },
  'green-man': { name: 'Jade', desc: 'Male, about 28, a laid-back pilot. Smooth, easy baritone, relaxed and a little cocky, American accent.' },
  captain: { name: 'Marek', desc: 'Female, about 35, a British navy captain. Low-to-mid alto voice, firm, clear and crisp received-pronunciation accent.' },
  raider: { name: 'Rook', desc: 'Female, about 30, a space raider. Low, smoky alto, tough and dry, with a light Scottish accent.' },
  'punk-man': { name: 'Spike', desc: 'Male, about 22, a punk. Raspy tenor, fast and cheeky, London street accent.' },
  'punk-woman': { name: 'Nyx', desc: 'Female, about 22, a punk. Sharp, bright, edgy voice, quick and sarcastic, American accent.' },
  'femme-fatale': { name: 'Vesper', desc: 'Female, about 35, a femme fatale. Low, sultry, smooth contralto, slow and velvety, with a slight French accent.' },
  delinda: { name: 'Delinda', desc: 'Female, about 25, Delinda Sheridan, a rebellious princess with psionic powers, daughter of the leader of an elite human faction. Clear, refined mezzo-soprano, poised and self-assured with a defiant edge, a quiet intensity, soft neutral accent.' },
  'polar-bear': { name: 'Bärchen', desc: 'Male, a huge polar-bear man. Extremely deep, booming bass voice, growly and rumbling like a bear, slow and warm, with a slight German accent.' },
  doge: { name: 'Doge', desc: 'Male, about 30, a Shiba Inu dog man, a gamer who got rich with investments. Light, soft, slightly nasal tenor, warm and innocent, full of wonder, very sure of himself, speaks in short, unhurried phrases, American accent.' },
  future: { name: 'Future', desc: 'Female, about 30, a woman in white and gold armour. Clear, warm, luminous mezzo-soprano, kind and calm with a quiet strength that can turn firm and commanding, unhurried and precise, with a light, elegant British accent.' },
  // the four space raiders, undead (docs/characters.md)
  grimm: { name: 'Grimm', desc: 'Male, about 50, a huge undead space raider. Very low, hollow, rasping bass voice like gravel in a steel drum, slow and heavy, dry humour, with a slight Scandinavian accent.' },
  echo: { name: 'Echo', desc: 'Female, about 30, an undead space raider scout. Cool, breathy, low mezzo voice with a dry whispery rasp, quiet, quick and precise, American accent.' },
  viktor: { name: 'Viktor', desc: 'Male, about 35, an undead space raider gunner. Dark, thin, hoarse baritone voice, cold and mocking, drawling, with a Russian accent.' },
  rivet: { name: 'Rivet', desc: 'Female, about 45, an undead space raider mechanic. Deep, husky, cracked contralto voice, blunt and warm-hearted, with a broad Northern English accent.' },
};

export const VOICE_WAIT = 4000; // (a choice; a file that fails lets the words go at once)
export const FPS = 50; // loudness steps a second
export const LEAD = 0.045; // seconds the mouth is ahead of the sound: it shapes a sound before it is heard, and the face eases into it
export const QUIET = 0.08; // below this the mouth rests (a pause between words)

// FNV-1a, 32 bits, as 8 hex digits: the same in the renderer (node) and the page
export function lineKey(text) {
  let h = 0x811c9dc5;
  const s = String(text).trim();
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export const hasVoice = (id, text) => !!VOICED[id]?.includes(lineKey(text));
export const voiceUrl = (id, text, base = '../') => `${base}src/chars/voices/${id}/${lineKey(text)}.ogg`;

export function envelopeOf(samples, rate, fps = FPS) {
  const step = Math.max(1, Math.round(rate / fps)), n = Math.ceil(samples.length / step), env = new Float32Array(n);
  let top = 0;
  for (let i = 0; i < n; i++) {
    let sum = 0; const a = i * step, b = Math.min(samples.length, a + step);
    for (let j = a; j < b; j++) sum += samples[j] * samples[j];
    env[i] = Math.sqrt(sum / Math.max(1, b - a)); top = Math.max(top, env[i]);
  }
  if (top > 0) for (let i = 0; i < n; i++) env[i] = Math.min(1, env[i] / (top * 0.7)); // the loud parts reach 1
  return env;
}

export function spokenOf(env) {
  const out = new Float32Array(env.length + 1); let sum = 0;
  for (let i = 0; i < env.length; i++) { out[i] = sum; if (env[i] >= QUIET) sum += 1; }
  out[env.length] = sum;
  if (sum > 0) for (let i = 0; i <= env.length; i++) out[i] /= sum;
  return out;
}
const at = (arr, t, fps) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor(t * fps)))] ?? 0;

// A line to be read rather than played (a film whose sound is one file, games/film.html): { dur, level(t), said(t), mouth(t) }, t its seconds
export async function readVoice(id, text, base = '../') {
  const get = async (url, how) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r[how](); };
  const [b, shapes] = await Promise.all([get(voiceUrl(id, text, base), 'arrayBuffer'), get(`${base}src/chars/voices/${id}/mouth.json`, 'json')]);
  const made = fileKey(b), m = shapes[lineKey(text)], track = m && m[0] === made ? readShapes(m[1]) : null, sound = await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(b);
  const env = envelopeOf(sound.getChannelData(0), sound.sampleRate), spoken = spokenOf(env);
  return { dur: sound.duration, level: (t) => at(env, t, FPS), said: (t) => at(spoken, t, FPS), mouth: (t) => (track ? mouthAt(track, t + LEAD) : null) };
}

export function createVoice({ base = '../', on = true, shapes = true } = {}) {
  let ctx = null, now = null;
  const cache = new Map(); // url -> Promise<{ buffer, env, spoken, track }>
  const mouths = new Map(); // character -> Promise<its mouth.json, or {}>
  const mouthsOf = (id) => {
    if (!mouths.has(id)) mouths.set(id, fetch(`${base}src/chars/voices/${id}/mouth.json`).then((r) => (r.ok ? r.json() : {})).catch(() => { mouths.delete(id); return {}; }));
    return mouths.get(id);
  };
  const trackOf = async (id, key, made) => { const m = shapes ? (await mouthsOf(id))[key] : null; return m && m[0] === made ? readShapes(m[1]) : null; };
  const load = (id, text) => {
    const url = voiceUrl(id, text, base);
    if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); })
      .then((b) => { const track = trackOf(id, lineKey(text), fileKey(b)); return Promise.all([ctx.decodeAudioData(b), track]); }).then(([buffer, track]) => { const env = envelopeOf(buffer.getChannelData(0), buffer.sampleRate); return { buffer, env, spoken: spokenOf(env), track }; })
      .catch((e) => { cache.delete(url); throw e; }));
    return cache.get(url);
  };
  const V = {
    on,
    get ready() { return !!ctx && ctx.state === 'running'; },
    unlock() {
      if (!V.on) return;
      try { ctx ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); ctx.resume?.().catch(() => {}); } catch { /* no sound here */ }
    },
    has: hasVoice,
    prepare(id, text) { if (V.on && ctx && hasVoice(id, text)) load(id, text).catch(() => {}); }, // loads a line ahead, so that it starts at once when its turn comes
    async play(id, text) {
      V.stop();
      if (!V.on || !hasVoice(id, text) || !ctx) return null;
      if (ctx.state !== 'running') await ctx.resume?.().catch(() => {});
      if (ctx.state !== 'running') return null; // no touch yet: the line types without sound
      let clip; try { clip = await load(id, text); } catch (e) { console.warn('voice', e.message); return null; }
      if (!V.on) return null;
      const src = ctx.createBufferSource(); src.buffer = clip.buffer; src.connect(ctx.destination);
      const t0 = ctx.currentTime + 0.02, dur = clip.buffer.duration;
      let ended = false; src.onended = () => { ended = true; };
      src.start(t0);
      const line = {
        id, text, dur,
        now: () => Math.max(0, ctx.currentTime - t0),
        level: () => (ended ? 0 : at(clip.env, line.now(), FPS)),
        said: () => (ended || line.now() >= dur ? 1 : at(clip.spoken, line.now(), FPS)),
        mouth: () => (clip.track ? mouthAt(clip.track, ended ? Infinity : ctx.currentTime - t0 + LEAD) : null),
        done: () => ended || line.now() >= dur,
        stop: () => { if (!ended) { ended = true; try { src.stop(); } catch { /* not started */ } } },
      };
      now = line;
      return line;
    },
    stop() { now?.stop(); now = null; },
    get playing() { return now && !now.done() ? now : null; },
  };
  return V;
}
