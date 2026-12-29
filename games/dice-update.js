// ⬇️ The standalone dice apps (Pointella Dice, Pointella Tower; android/dice)
// say a newer build is out the way Pointella's floater does (Phex
// 2026-12-14: "similar to pointella with a speech bubble and a scan
// animation"): the same speech bubble (src/app/update-notice.js, look in
// ui/update-bubble.css) from the header's small face, tap it to update, ×
// for not this build; it stays until another replaces it. While the update
// runs the bubble counts the download in dots and the face scans itself
// bottom to top, its dots turning peri -> sky -> mint with the progress
// (src/app/update-scan.js, worked out in JS for the SVG face: shadeAt).
//
// DiceActivity (android/shell) calls, once the page is there:
//   diceUpdate({ latest, mine, build, name })   a newer build is out (versionCodes)
//   diceUpdating({ stage, build, pct, text })   each step of the update (SelfUpdate.step)
// and keeps the last of each in window.__diceUpdate / __diceUpdating for a
// page that comes later. A tap on the bubble calls Android.update().
//
//   const upd = startDiceUpdate({ el, react: (mood) => {}, redraw: (scanning) => {} });
//   upd.shade(colour, svgY)  -> { color, grow } while the face scans, else null
//   upd.notice, upd.scan, upd.effects

import { createUpdateNotice } from '../src/app/update-notice.js';
import { createUpdateScan, shadeAt, plainEffects } from '../src/app/update-scan.js';

export const SKIP_KEY = 'dicetable:update:skip';
export const NAME = 'Pointella Dice'; // until the app names itself

// The header face's SVG y (0 top .. 100 bottom) in the scan's world units
// (-1.25 chin .. 1.25 above the head).
export const worldY = (y) => (50 - y) / 40;

export function startDiceUpdate({ el, words, react = () => {}, redraw = () => {}, win = window }) {
  let name = NAME;
  const effects = plainEffects();
  const scan = createUpdateScan({ effects });
  const lit = () => effects.scan[2] > 0 || effects.tint[3] > 0;
  let raf = 0;
  let last = 0;
  function frame(t) {
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 1 / 60;
    last = t;
    scan.system.update(dt);
    const on = scan.on || lit();
    redraw(on);
    if (on) raf = win.requestAnimationFrame(frame);
    else { raf = 0; last = 0; }
  }
  const run = () => { if (!raf) raf = win.requestAnimationFrame(frame); };

  const notice = createUpdateNotice({
    el, words,
    name: () => name,
    skipKey: SKIP_KEY,
    app: { update: () => win.Android?.update?.() }, // the app's bridge can come after the page
    react,
    step: (s) => { scan.set(s); run(); },
  });

  win.diceUpdate = (m) => {
    if (m?.name) name = String(m.name);
    notice.receive(m);
  };
  win.diceUpdating = (s) => {
    try { notice.progress(typeof s === 'string' ? JSON.parse(s) : s); } catch { /* not a step */ }
  };
  if (win.__diceUpdate) win.diceUpdate(win.__diceUpdate);
  if (win.__diceUpdating) win.diceUpdating(win.__diceUpdating);

  return {
    notice,
    scan,
    effects,
    shade: (colour, y) => (scan.on || lit() ? shadeAt(effects, colour, worldY(y)) : null),
  };
}
