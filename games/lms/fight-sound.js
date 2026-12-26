// Last Man Standing: the sounds of the 3D fight (docs/lms/battles.md, "Extra effects"), made on the spot, no files: engines that hum,
// shots, explosions, louder the nearer the camera is and from the side they are on. A crowd is not louder than a few: each kind has a
// shortest time between two.
//
//   const s = createFightSound({ volume, cam })    volume(): 0..1, 0: off
//   s.play(kind, at)      'shot' | 'beam' | 'boom' | 'big' | 'jump' | 'pierce' | 'jam' | 'burst', at: where in the view
//   s.hum(near)           every frame: 0..1 how near the engines are; silent by itself when the frames stop
//   s.asked, s.played     how many of each kind were asked for and heard (tests)
const GAP = { shot: 0.06, beam: 0.16, boom: 0.07, big: 0.25, jump: 0.05, pierce: 0.14, jam: 0.2, burst: 0.14 }, REACH = { shot: 26, beam: 34, boom: 48, big: 150, jump: 110, pierce: 40, jam: 40, burst: 44 };

export function createFightSound({ volume, cam }) {
  let ctx = null, out = null, noise = null, engine = null, failed = false; const last = {}, asked = {}, played = {};
  function ready() {
    if (failed) return false;
    if (!ctx) {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;   // before the first tap a browser gives none
      try { ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); } catch { failed = true; return false; }
      out = ctx.createGain(); const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -20; soft.ratio.value = 8; out.connect(soft).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') { ctx.resume?.().catch(() => {}); return false; } return true;
  }
  const fade = (gain, t, up, secs, to) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); g.connect(to); return g; };
  function tone(type, from, to, secs, gain, dest) { const t = ctx.currentTime, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + secs); o.connect(fade(gain, t, 0.006, secs, dest)); o.start(t); o.stop(t + secs + 0.02); }
  function rush(from, to, secs, gain, dest, up = 0.006, kind = 'lowpass', sharp = 0.8) { const t = ctx.currentTime, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(); n.buffer = noise; n.loop = true; f.type = kind; f.Q.value = sharp; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + secs); n.connect(f).connect(fade(gain, t, up, secs, dest)); n.start(t, Math.random()); n.stop(t + secs + 0.02); }
  return {
    asked, played,
    play(kind, at) {
      asked[kind] = (asked[kind] ?? 0) + 1; const v = volume(); if (!v || !ready()) return false; const t = ctx.currentTime; if (t - (last[kind] ?? -9) < GAP[kind]) return false;
      const far = cam.position.distanceTo(at), near = 1 / (1 + (far / REACH[kind]) ** 2); if (near < 0.03) return false; last[kind] = t; played[kind] = (played[kind] ?? 0) + 1; out.gain.value = 0.25 + 0.75 * v;
      const p = at.clone().project(cam), pan = ctx.createStereoPanner?.(), dest = ctx.createGain(), any = 0.85 + Math.random() * 0.3; dest.gain.value = near; if (pan) { pan.pan.value = Math.max(-0.8, Math.min(0.8, p.z < 1 ? p.x * 0.7 : 0)); dest.connect(pan).connect(out); } else dest.connect(out);
      if (kind === 'shot') tone('square', 900 * any, 160, 0.11, 0.07, dest);
      else if (kind === 'beam') { tone('sawtooth', 210 * any, 330, 0.32, 0.06, dest); tone('sine', 1300 * any, 900, 0.28, 0.05, dest); }
      else if (kind === 'boom') { rush(900 * any, 70, 0.6, 0.55, dest); tone('sine', 110 * any, 34, 0.45, 0.4, dest); }
      else if (kind === 'big') { rush(1600, 40, 2.6, 0.9, dest); tone('sine', 82, 22, 1.8, 0.8, dest); rush(5000, 700, 0.25, 0.4, dest); }
      else if (kind === 'jump') { rush(300, 3600 * any, 0.42, 0.3, dest, 0.34, 'bandpass', 2.5); tone('sine', 70, 40, 0.6, 0.35, dest); }
      else if (kind === 'pierce') { tone('sawtooth', 1900 * any, 240, 0.3, 0.09, dest); tone('sine', 2600, 800, 0.2, 0.05, dest); }
      else if (kind === 'jam') { tone('square', 70 * any, 64, 0.5, 0.05, dest); rush(1800, 2600, 0.5, 0.12, dest, 0.1, 'bandpass', 9); }
      else if (kind === 'burst') { rush(5200, 1300, 0.22, 0.3, dest, 0.004, 'highpass'); tone('sawtooth', 420 * any, 90, 0.2, 0.09, dest); }
      setTimeout(() => { dest.disconnect(); pan?.disconnect(); }, 3200); return true;
    },
    hum(near) {
      const v = volume(); if (!engine && (!v || !ready())) return;
      if (!engine) { const g = ctx.createGain(), f = ctx.createBiquadFilter(), n = ctx.createBufferSource(), a = ctx.createOscillator(), b = ctx.createOscillator(), low = ctx.createGain(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 180; n.buffer = noise; n.loop = true; a.type = b.type = 'sawtooth'; a.frequency.value = 41; b.frequency.value = 61.7; low.gain.value = 0.25; a.connect(low); b.connect(low); low.connect(f); n.connect(f); f.connect(g).connect(out); n.start(); a.start(); b.start(); engine = { g, f }; }
      const t = ctx.currentTime, q = engine.g.gain; q.cancelScheduledValues(t); q.setTargetAtTime(v ? 0.04 + 0.2 * near : 0, t, 0.15); q.setTargetAtTime(0, t + 0.6, 0.15); engine.f.frequency.setTargetAtTime(110 + 260 * near, t, 0.2);   // no more frames: it fades
    },
  };
}
