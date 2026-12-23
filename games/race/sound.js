// Gate Racer's sounds, made on the spot (no files): the engine hums higher with the speed, a gate chimes higher with every
// one in a row, a rock knocks, a rift sweeps.
//   createRaceSound()  .on, .unlock() on a touch, .engine(speed, running), .play(kind, { chain, clean }), .played (tests)
export function createRaceSound() {
  let ctx = null, hum = null;
  const SCALE = [0, 2, 4, 7, 9, 12];
  const tone = (type, from, to, secs, gain, at = 0) => { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + secs + 0.02); };
  const S = {
    on: true, played: 0,
    unlock() { try { ctx ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); ctx.resume?.().catch(() => {}); } catch { /* no sound here */ } },
    engine(speed, running) {
      if (!ctx || ctx.state !== 'running') return;
      if (!hum) { const g = ctx.createGain(), f = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator(); g.gain.value = 0; f.type = 'lowpass'; a.type = 'sawtooth'; b.type = 'triangle'; a.connect(f); b.connect(f); f.connect(g).connect(ctx.destination); a.start(); b.start(); hum = { g, f, a, b }; }
      const t = ctx.currentTime, v = Math.min(1.6, speed / 80); hum.a.frequency.setTargetAtTime(42 + v * 46, t, 0.08); hum.b.frequency.setTargetAtTime(63 + v * 70, t, 0.08); hum.f.frequency.setTargetAtTime(160 + v * 520, t, 0.1); hum.g.gain.setTargetAtTime(S.on && running ? 0.05 + v * 0.035 : 0, t, 0.12);
    },
    play(kind, { chain = 1, clean = false } = {}) {
      if (!S.on || !ctx || ctx.state !== 'running') return false; S.played++;
      const n = 392 * 2 ** (SCALE[Math.min(5, chain)] / 12);
      if (kind === 'gate') { tone('triangle', n, n, 0.3, 0.16); tone('sine', n * 1.5, n * 1.5, 0.35, 0.09, 0.05); if (clean) tone('sine', n * 2, n * 2, 0.5, 0.1, 0.1); }
      if (kind === 'miss') tone('sine', 220, 150, 0.25, 0.12);
      if (kind === 'rock') { tone('square', 120, 38, 0.35, 0.2); tone('sawtooth', 340, 60, 0.18, 0.1); }
      if (kind === 'bump' || kind === 'edge') tone('triangle', 180, 90, 0.12, 0.12);
      if (kind === 'rift') { tone('sawtooth', 90, 1300, 0.7, 0.09); tone('sine', 1500, 180, 0.9, 0.12, 0.05); }
      if (kind === 'light') tone('sine', 440, 440, 0.18, 0.16);
      if (kind === 'go') tone('sine', 880, 880, 0.5, 0.18);
      if (kind === 'lap') { tone('triangle', 523, 523, 0.18, 0.14); tone('triangle', 784, 784, 0.3, 0.14, 0.12); }
      if (kind === 'end') [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.45, 0.14, i * 0.13));
      return true;
    },
  };
  return S;
}
