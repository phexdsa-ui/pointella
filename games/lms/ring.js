// Last Man Standing's rings round a spot on the map: the fleet's ring (ui.js openRing) and the build ring (ui.js openBuild).
// How they are built is in ui/ring.js, shared with other pages; here is where they may stand and how their halos look.
// The box is an element of class `lms-ring` (hud.css): fixed, no size, its middle on the spot.
import { insets } from './hud.js';
import { ringAt } from '../../ui/ring.js';
export * from '../../ui/ring.js';

export function keepOn(box, p, m, W = innerWidth, H = innerHeight) {
  const mm = typeof m === 'number' ? { all: m, right: 0 } : m, hole = insets(box.ownerDocument);   // clear of the camera hole too
  return ringAt(box, p, { left: mm.all + hole.left - 8, right: W - mm.all - (mm.right ?? 0) - hole.right + 8, top: mm.all + hole.top - 8, bottom: H - mm.all - (mm.bottom ?? 0) - hole.bottom + 8 });
}

// The two halos as they were drawn before this module (the HUD test pictures and the phone look the same).
export const FLEET_HALO = Object.freeze({ r: 66, S: 2 * (66 + 40), n: 40, fade: [0.82, 0.6, 0.75], rings: [0.55, 1.42], spin: [0.25, -0.18], alpha: [0.35, 0.25] });
export const BUILD_HALO = Object.freeze({ r: 92, S: 300, n: 44, fade: [0.55, 0.5, 0.7], rings: [0.62, 1.38], spin: [0.2, -0.15], alpha: [0.3, 0.2] });
