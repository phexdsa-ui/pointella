// The blows' sounds of a staged fight, made on the spot (no files): a short burst of noise over a low
// falling tone; a block is higher and shorter, a body on the ground lower and longer. A shot is a sharp crack, a
// push of low air and a tail that rolls away (docs/characters.md, "Gunslinger").
//   createThuds()  .unlock() on a touch (a browser starts sound only from one), .play({ kind, power })
const KIND = { hit: { low: 120, noise: 1500, secs: 0.22, gain: 0.8 }, block: { low: 210, noise: 2600, secs: 0.12, gain: 0.5 }, land: { low: 65, noise: 500, secs: 0.45, gain: 0.9 }, shot: { low: 95, noise: 1100, secs: 0.9, gain: 0.7, crack: 0.05 } };
export function createThuds() {
  let ctx = null, hiss = null;
  const T = {
    played: 0, last: null,
    unlock() { try { ctx ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); ctx.resume?.().catch(() => {}); } catch { /* no sound here */ } },
    play({ kind, power = 1 }) {
      const K = KIND[kind]; if (!K || !ctx || ctx.state !== 'running') return false;
      const t = ctx.currentTime, loud = K.gain * Math.min(1, 0.5 + power * 0.3);
      if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const out = (gain, secs) => { const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs); g.connect(ctx.destination); return g; };
      const o = ctx.createOscillator(); o.frequency.setValueAtTime(K.low * 1.8, t); o.frequency.exponentialRampToValueAtTime(K.low * 0.5, t + K.secs); o.connect(out(loud, K.secs)); o.start(t); o.stop(t + K.secs);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = hiss; f.type = 'lowpass'; f.frequency.value = K.noise; s.connect(f); f.connect(out(loud * 0.6, K.secs * 0.5)); s.start(t); s.stop(t + K.secs);
      if (K.crack) { const c = ctx.createBufferSource(), h = ctx.createBiquadFilter(); c.buffer = hiss; h.type = 'highpass'; h.frequency.value = 1800; c.connect(h); h.connect(out(loud * 1.1, K.crack)); c.start(t); c.stop(t + K.crack); }
      T.played++; T.last = kind; return true;
    },
  };
  return T;
}
