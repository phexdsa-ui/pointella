// Last Man Standing: camera samples for the 3D fight's cinematic view (fight-camera.js, docs/lms/battles.md, "Camera samples"). Phex,
// 2026-12-27: "i still think that the camera angles are often strange. i guess we need an editor to make camera samples". They are
// flown and saved in the battle simulator (games/sim/shot-editor.js); what Phex sends goes into SAVED. No DOM.
//
//   sample = { kind, s, a, b }     s: seconds from the view a (start) to b (end)
//   view   = { yaw, pitch, dist, at: [along, up, side] }    as seen from the fleet it shows, along the line from it to the one it shoots
//            at: so it fits any fleet. at: the point looked at. For 'wide' it is as seen from the middle of the battle, in parts of its size
//   KINDS        when a sample fits: [{ id, icon, word, about }]
//   SAVED        the samples everybody has. A kind that has some is shown with these, without one the camera works its shot out itself
//   clean(v)     a sample put right (from storage, from a text), or null
import { t as txt } from '../../ui/text.js';
export const KINDS = Object.freeze([
  { id: 'attack', icon: 'attack', word: txt('Attack'), about: txt('A group on its way to the enemy') },
  { id: 'fire', icon: 'burst', word: txt('Losses'), about: txt('Where the most ships blow up') },
  { id: 'power', icon: 'shield', word: txt('Powers'), about: txt('A dome, lightning or beams at work') },
  { id: 'along', icon: 'group', word: txt('Group'), about: txt('A group in its place, whom it shoots at behind it') },
  { id: 'wide', icon: 'whole', word: txt('Overview'), about: txt('All of the battle') },
].map(Object.freeze));
export const SECONDS = Object.freeze({ min: 3, max: 20, first: 9 });

const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v * 1000) / 1000)) : null);
export function cleanView(v) {
  if (!v || !Array.isArray(v.at) || v.at.length !== 3) return null;
  const q = { yaw: num(v.yaw, -Math.PI, Math.PI), pitch: num(v.pitch, -0.5, 1.571), dist: num(v.dist, 0.01, 2000), at: v.at.map((n) => num(n, -2000, 2000)) };
  return [q.yaw, q.pitch, q.dist, ...q.at].includes(null) ? null : q;
}
export function clean(v) {
  const a = cleanView(v?.a), b = cleanView(v?.b); if (!a || !b || !KINDS.some((k) => k.id === v.kind)) return null;
  return { kind: v.kind, s: num(v.s, SECONDS.min, SECONDS.max) ?? SECONDS.first, a, b };
}

export const SAVED = Object.freeze([]);
