// Last Man Standing: the sounds of the 3D fight (docs/lms/battles.md, "The sounds"): synth lasers, charge-ups, beams, zaps, explosions
// and engines (Phex, 2026-12-26: "we need lasers, phasers, zaps ... synts would fit", "also charge ups"), louder the nearer the camera is
// and from the side they are on. A crowd is not louder than a few: each kind has a shortest time between two. The files are in
// media/sounds/, made by make.py there; they load with the first sound asked for.
//
//   const s = createFightSound({ volume, cam })    volume(): 0..1, 0: off
//   s.play(kind, at)      one of KINDS, at: where in the view
//   s.hum(near)           every frame: 0..1 how near the engines are; silent by itself when the frames stop
//   s.ready               a promise: all files are here (or failed); null before the first sound
//   s.asked, s.played     how many of each kind were asked for and heard (tests)
//
// gap: seconds between two of a kind; reach: at that distance it is half as loud; gain; n: so many versions, by turns
export const KINDS = Object.freeze({
  shot: { file: 'laser', n: 3, gap: 0.11, reach: 22, gain: 0.3 }, cannon: { file: 'cannon', gap: 0.35, reach: 30, gain: 0.42 }, charge: { file: 'charge', gap: 0.5, reach: 26, gain: 0.4 },
  beam: { file: 'beam', gap: 0.3, reach: 34, gain: 0.5 }, pierce: { file: 'pierce', gap: 0.35, reach: 40, gain: 0.5 }, burst: { file: 'zap', gap: 0.3, reach: 44, gain: 0.55 }, jam: { file: 'jam', gap: 0.6, reach: 40, gain: 0.4 },
  hit: { file: 'hit', gap: 0.22, reach: 16, gain: 0.3 }, boom: { file: 'boom', n: 3, gap: 0.13, reach: 44, gain: 0.7 }, big: { file: 'big', gap: 0.4, reach: 150, gain: 1 }, jump: { file: 'jump', gap: 0.12, reach: 110, gain: 0.6 },
});
const LOOP = [0.5, 6.5];   // the engines go round between these: an mp3 has a little silence at both ends
export const FILES = Object.freeze([...Object.values(KINDS).flatMap((k) => (k.n ? Array.from({ length: k.n }, (_, i) => `${k.file}-${i + 1}`) : [k.file])), 'engine']);

export function createFightSound({ volume, cam }) {
  let ctx = null, out = null, engine = null, failed = false, coming = null, turn = 0, asleep = -1e9; const last = {}, asked = {}, played = {}, bufs = new Map();
  function ready() {
    if (failed) return false;
    if (!ctx) {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;   // before the first tap a browser gives none
      try { ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); } catch { failed = true; return false; }
      out = ctx.createGain(); const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -16; soft.ratio.value = 6; const all = ctx.createGain(); all.gain.value = 0.45; out.connect(soft).connect(all).connect(ctx.destination);   // the compressor makes it louder again: below the top, so that nothing cracks
      coming = Promise.all(FILES.map((f) => fetch(new URL(`../../media/sounds/${f}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).then((b) => { bufs.set(f, b); }).catch((e) => console.warn('fight sound', e))));
    }
    if (ctx.state !== 'running') { const t = performance.now(); if (t - asleep > 500) { asleep = t; ctx.resume?.().catch(() => {}); } return false; }   // asked twice a second, not for every shot: they pile up
    return true;
  }
  return {
    asked, played, get ready() { return coming; },
    play(kind, at) {
      asked[kind] = (asked[kind] ?? 0) + 1; const v = volume(); if (!v || !ready()) return false; const K = KINDS[kind], t = ctx.currentTime; if (t - (last[kind] ?? -9) < K.gap) return false;
      const near = 1 / (1 + (cam.position.distanceTo(at) / K.reach) ** 2); if (near < 0.03) return false;
      const buf = bufs.get(K.n ? `${K.file}-${turn++ % K.n + 1}` : K.file); if (!buf) return false; last[kind] = t; played[kind] = (played[kind] ?? 0) + 1; out.gain.value = 0.25 + 0.75 * v;
      const p = at.clone().project(cam), pan = ctx.createStereoPanner?.(), src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.playbackRate.value = kind === 'charge' ? 1 : 0.93 + Math.random() * 0.14; g.gain.value = near * K.gain; src.connect(g);
      if (pan) { pan.pan.value = Math.max(-0.8, Math.min(0.8, (p.z < 1 ? p.x * 0.7 : 0) || 0)); g.connect(pan).connect(out); } else g.connect(out);
      src.onended = () => { g.disconnect(); pan?.disconnect(); }; src.start(t); return true;
    },
    hum(near) {
      const v = volume(); if (!engine && (!v || !ready() || !bufs.has('engine'))) return;
      if (!engine) { const g = ctx.createGain(), f = ctx.createBiquadFilter(), n = ctx.createBufferSource(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; n.buffer = bufs.get('engine'); n.loop = true; [n.loopStart, n.loopEnd] = LOOP; n.connect(f).connect(g).connect(out); n.start(0, LOOP[0]); engine = { g, f }; }
      const t = ctx.currentTime, q = engine.g.gain; q.cancelScheduledValues(t); q.setTargetAtTime(v ? 0.06 + 0.34 * near : 0, t, 0.15); q.setTargetAtTime(0, t + 0.6, 0.15); engine.f.frequency.setTargetAtTime(300 + 2600 * near, t, 0.2);   // no more frames: it fades
    },
  };
}
