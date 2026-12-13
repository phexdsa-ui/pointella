// 🔄 The face while an update runs (Phex 2026-12-13: "a slow scan move from
// bottom up (repeating) and the head changing color according to the
// progress"). A band of light goes up the face again and again, and every
// dot turns towards a mood colour that follows the progress: peri at the
// start, sky half way, mint when it is in. A failed update flashes the bad
// red and goes back to the face's own colours.
//
// It only sets the renderer's effects (src/render/renderer.js: scan, tint);
// the shader does the rest. Steps come from the update bubble
// (src/app/update-notice.js), the same ones the app sends (Updater.step).
//
//   const scan = createUpdateScan({ effects: renderer.effects });
//   core.use(scan.system);  scan.set({ stage, pct });  scan.on;  scan.level

import { BRAND } from '../../ui/brand.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
// The progress's colours, 0 .. 1 (brand mood dots; docs/brand.md).
export const STOPS = ['mood-peri', 'mood-sky', 'mood-mint'].map((k) => hex(BRAND.color[k]));
const BAD = hex(BRAND.color.bad);

export const PERIOD = 2.4; // seconds from the chin to above the head
const LOW = -1.25; // world y where the band starts (the face fits a unit sphere)
const HIGH = 1.25;
const WIDTH = 0.2; // half width of the band
const TINT = 0.8; // how far the dots go to the progress colour
const RUNNING = ['check', 'download', 'install'];

// The progress colour at level 0..1.
export function colorAt(level) {
  const t = Math.max(0, Math.min(1, level)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(t));
  const f = t - i;
  return STOPS[i].map((c, k) => c + (STOPS[i + 1][k] - c) * f);
}

// How far along a step is, 0..1: looking is the start, the download is most
// of the way, installing is the end.
export function levelOf(step) {
  if (!step) return 0;
  if (step.stage === 'check') return 0;
  if (step.stage === 'download') return Number(step.pct) >= 0 ? 0.05 + 0.85 * Math.min(100, Number(step.pct)) / 100 : 0.3;
  if (step.stage === 'install') return 1;
  return 0;
}

export function createUpdateScan({ effects }) {
  let on = false;
  let level = 0; // shown, eases towards target
  let target = 0;
  let strength = 0; // the band, eases in and out
  let mix = 0; // the tint
  let bad = 0; // a failure's red, fades
  let phase = 0;

  function set(step) {
    const running = !!step && RUNNING.includes(step.stage);
    if (running && !on) { phase = 0; level = levelOf(step); }
    on = running;
    if (running) target = levelOf(step);
    if (step?.stage === 'fail') bad = 1;
  }

  function update(dt) {
    const k = Math.min(1, dt * 3);
    strength += ((on ? 1 : 0) - strength) * k;
    mix += ((on ? TINT : 0) - mix) * k;
    level += (target - level) * Math.min(1, dt * 2);
    bad = Math.max(0, bad - dt / 2.5);
    if (strength < 0.002 && mix < 0.002 && bad <= 0) {
      effects.scan[2] = 0;
      effects.tint[3] = 0;
      return;
    }
    phase = (phase + dt / PERIOD) % 1;
    // Soft at both ends, so the band comes in under the chin and goes out over the head.
    effects.scan[0] = LOW + (HIGH - LOW) * phase;
    effects.scan[1] = WIDTH;
    effects.scan[2] = strength * Math.sin(Math.PI * phase);
    effects.scan[3] = 0.6;
    const c = colorAt(level);
    const tint = bad > 0 ? c.map((v, i) => v + (BAD[i] - v) * bad) : c;
    effects.tint.set(tint, 0);
    effects.tint[3] = Math.max(mix, bad * TINT);
  }

  return {
    set,
    system: { name: 'update-scan', update },
    get on() { return on; },
    get level() { return level; },
  };
}
