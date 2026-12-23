// Relic dealer's small sounds, made on the spot (no files): a tick that rises with the price, the till, a low no.
//   createSounds()  .on, .unlock() on a touch, .tick(k) (0 to 1), .till(best), .no(), .tap()
export function createSounds() {
  let ctx = null;
  const note = (f, at, secs, gain, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + secs); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + secs + 0.02); };
  const can = () => S.on && ctx?.state === 'running';
  const S = {
    on: true, played: [],
    unlock() { try { ctx ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); ctx.resume?.().catch(() => {}); } catch { /* no sound here */ } },
    tick(k) { if (can()) note(240 * 2 ** (k * 2.4), 0, 0.05, 0.05, 'triangle'); },
    till(best) { S.played.push('till'); if (!can()) return; for (const [i, f] of [1319, 1760, ...(best ? [2093, 2637] : [])].entries()) note(f, i * 0.09, 0.7, 0.09); note(3520, 0.02, 0.25, 0.03, 'square'); },
    no() { S.played.push('no'); if (!can()) return; note(196, 0, 0.22, 0.12, 'triangle'); note(147, 0.16, 0.4, 0.12, 'triangle'); },
    tap() { if (can()) note(660, 0, 0.06, 0.04); },
  };
  return S;
}
