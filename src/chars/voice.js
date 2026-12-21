// The characters' real voices (docs/voices.md): every line they can say, spoken once by a free,
// open speech model (Kokoro, Apache-2.0; src/chars/voices/render.mjs) in each character's own
// voice and kept as a small audio file. The talk follows it: the line types as the voice says it
// and the mouth opens with its loudness (src/chars/talk.js, the `level` it takes).
//   VOICES                      a character's voice: the model's voice, its speed (a choice, for Phex)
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
//     .on, .stop(), .unlock() (call it on a touch: a browser only lets sound start from one)
import { VOICED } from './voices/index.js';
import { readShapes, mouthAt, fileKey } from './visemes.js';

// One voice a character (Kokoro's voice names: a/b = American/British, f/m). The picks are a
// choice made while building, for Phex to listen to and change: a deep, slow voice for the warrior,
// a British one for the navy captain, a low, slow one for the femme fatale.
export const VOICES = {
  warrior: { name: 'Ivan', voice: 'am_fenrir', speed: 0.92, lang: 'en-us' },
  mechanic: { name: 'Nova', voice: 'af_heart', speed: 1.05, lang: 'en-us' },
  'green-man': { name: 'Jade', voice: 'am_michael', speed: 1.0, lang: 'en-us' },
  captain: { name: 'Marek', voice: 'bf_emma', speed: 0.97, lang: 'en-gb' },
  raider: { name: 'Rook', voice: 'af_kore', speed: 1.0, lang: 'en-us' },
  'punk-man': { name: 'Spike', voice: 'am_puck', speed: 1.08, lang: 'en-us' },
  'punk-woman': { name: 'Nyx', voice: 'af_aoede', speed: 1.08, lang: 'en-us' },
  'femme-fatale': { name: 'Vesper', voice: 'af_bella', speed: 0.9, lang: 'en-us' },
  'polar-bear': { name: 'Bärchen', voice: 'bm_george', speed: 0.88, lang: 'en-gb' },
};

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
