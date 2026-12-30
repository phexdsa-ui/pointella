// A camera that points at a place: it flies there, stays while a ring marks it, and flies back. Phex: "we need a camera move (also in
// the scene editor) which points the player to a place to build". Only the timing, so a flat map (games/lms/repair-view.js) and a 3D
// scene (games/scene.html) move the same; no DOM, no three.js.
//
//   pointOut(t, times)   t: seconds since it began -> { k, mark, over }
//     k      0 where the camera was, 1 at the place (soft at both ends)
//     mark   0..1: how much of the ring is to be seen
//     over   it is back
//   POINT                the times it takes when none are given: { go, hold, back } in seconds; hold: Infinity stays there
//   drawPlaceRing(g, x, y, r, t, { colour, glow, mark })   the turning ring of dots round it on a 2D canvas
export const POINT = Object.freeze({ go: 1.1, hold: 1.9, back: 1 });
const soft = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

export function pointOut(t, { go = POINT.go, hold = POINT.hold, back = POINT.back } = {}) {
  const there = go > 0 ? soft(t / go) : t >= 0 ? 1 : 0, left = t - go - hold;
  if (left <= 0) return { k: there, mark: soft((t - go * 0.6) / 0.4), over: false };
  return { k: back > 0 ? 1 - soft(left / back) : 0, mark: soft(1 - left / 0.35), over: left >= back };
}

export function drawPlaceRing(g, x, y, r, t, { colour, glow = colour, mark = 1 }) {
  const n = Math.max(14, Math.round(r * 0.62)); g.save(); g.fillStyle = colour; g.shadowColor = glow; g.shadowBlur = 8; g.globalAlpha *= mark;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * 0.8; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 2.3, 0, 7); g.fill(); }
  g.restore();
}
