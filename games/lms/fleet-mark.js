// The mark of your own fleets on the map: a thin ring of fine dots and a small dot in the fleet's middle, see-through,
// so the ships and the ground show (Phex, 2026-12-25: "our fleet marker is way too fat and its filled glow is
// disturbing"). Selected is brighter, never filled. docs/lms/hud.md, "The fleet marker".
//   fleetMarkR(sc, type)                         the ring's radius in px; sc: the fleet's size on the map (view.js)
//   drawFleetMark(g, x, y, r, t, col, { on, docked })   on: selected; docked: at home, the ring alone (only when selected)
const TAU = Math.PI * 2;
const alpha = (hex, a) => { const v = parseInt(hex.slice(1), 16); return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`; };
export const MARK = Object.freeze({ dot: 0.8, heart: 2.2, on: 0.75, off: 0.45, gap: 4.5 });

// Wards fly in a circle: their ring goes just outside it, or the ships would hide it
export const fleetMarkR = (sc, type) => Math.max(14, (type === 'ward' ? 52 : 30) * sc);

export function drawFleetMark(g, x, y, r, t, col, { on = false, docked = false } = {}) {
  if (docked && !on) return;
  const n = Math.max(12, Math.min(72, Math.round(TAU * r / MARK.gap)));
  g.fillStyle = alpha(col, on ? MARK.on : MARK.off);
  g.beginPath();
  for (let k = 0; k < n; k++) { const a = k / n * TAU + t * 0.3, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; g.moveTo(px + MARK.dot, py); g.arc(px, py, MARK.dot, 0, TAU); }
  if (!docked) { g.moveTo(x + MARK.heart, y); g.arc(x, y, MARK.heart, 0, TAU); }
  g.fill();
}
