// The end of the New Year film (docs/new-year-film.md): a player takes over one of the dancers. In the film a hand that is written down plays (HAND); in the live
// film (games/film.html) it is the viewer's own from there on.
//   const G = createPlayer({ at: [x, z], yaw, room: [x, z, r] })     room: the circle one stays in
//     .step(dt, clock, { x, y, move })      x, y: the stick, -1 to 1, y up is towards the stage, away from the camera; move: 0 to 3, a dance that is tapped just now, or null
//     .state      { x, z, yaw, way (run so far), slide (backwards, in the moonwalk), run (0 to 1), move, since, combo, count (all that hit), hits: [clock, ...], last }
//   handAt(t)     the written hand t seconds after the takeover: { x, y, move, down }      playTo(G, t, clock0)     the whole way there, for a film that is jumped about in
// A dance tapped on the beat counts: the combo grows, a rocket goes up. Beside it the combo starts again.
import { beatOf } from './lamps.js';

export const MOVES = [['hipHop', 'Bounce'], ['soulSpin', 'Spin'], ['salsa2', 'Salsa'], ['moonwalk', 'Moonwalk']], NEAR = 0.24; // beats beside the beat that still count
const SPEED = 21, TURN = 9;
export function createPlayer({ at = [0, 9], yaw = 0, room = [0, 8, 21] } = {}) {
  const s = { x: at[0], z: at[1], yaw, way: 0, slide: 0, run: 0, move: null, since: -9, combo: 0, count: 0, best: 0, hits: [], last: null };
  return { state: s, step(dt, clock, { x = 0, y = 0, move = null } = {}) {
    const far = Math.min(1, Math.hypot(x, y)), go = far > 0.12;
    if (move !== null) { const b = beatOf(clock), off = Math.abs(b - Math.round(b)); s.move = move; s.since = clock; s.last = off <= NEAR ? 'hit' : 'miss'; if (off <= NEAR) { s.combo++; s.count++; s.best = Math.max(s.best, s.combo); s.hits.push(clock); if (s.hits.length > 40) s.hits.shift(); } else s.combo = 0; }
    s.run += ((go ? 1 : 0) - s.run) * (1 - Math.exp(-dt * 9)); if (go) { if (clock - s.since > 0.35) s.move = null; const a = Math.atan2(x, -y), d = Math.atan2(Math.sin(a - s.yaw), Math.cos(a - s.yaw)); s.yaw += d * (1 - Math.exp(-dt * TURN)); }
    const v = SPEED * s.run * Math.max(far, go ? 0.45 : 0.3) * dt * (s.move === null ? 1 : 0); s.x += Math.sin(s.yaw) * v; s.z += Math.cos(s.yaw) * v; s.way += v; if (s.move !== null && MOVES[s.move][0] === 'moonwalk') { s.slide += 8 * dt; s.x -= Math.sin(s.yaw) * 8 * dt; s.z -= Math.cos(s.yaw) * 8 * dt; } const dx = s.x - room[0], dz = s.z - room[1], r = Math.hypot(dx, dz); if (r > room[2]) { s.x = room[0] + dx / r * room[2]; s.z = room[1] + dz / r * room[2]; }
    return s; } };
}
// what the film's player does: a first careful try, a run round, then the dances on the beat (a beat is half a second)
const WAY = [[1.2, 0, 0], [1.5, 0, 0.9], [2.5, 0.35, 0.9], [3.1, 0.95, 0.2], [3.9, 0.5, -0.85], [4.6, -0.5, -0.8], [5.2, -0.7, 0.2], [5.45, 0, 0], [99, 0, 0]], TAPS = [[6, 0], [7.5, 1], [9, 2], [10, 3]];
export function handAt(t) { const i = WAY.findIndex((w) => w[0] > t); let x = 0, y = 0; if (i > 0) { const a = WAY[i - 1], b = WAY[i], k = (t - a[0]) / (b[0] - a[0]); x = a[1] + (b[1] - a[1]) * k; y = a[2] + (b[2] - a[2]) * k; } const d = TAPS.find(([at]) => t >= at && t < at + 0.28); return { x, y, down: d ? d[1] : null, stick: t > 1.1 && t < 5.5 }; }
export function playTo(G, t, clock0) { const DT = 1 / 60, n = Math.floor(t / DT); for (let i = 0; i < n; i++) { const u = i * DT, tap = TAPS.find(([at]) => at >= u - 1e-6 && at < u + DT - 1e-6); G.step(DT, clock0 + u, { ...handAt(u), move: tap ? tap[1] : null }); } return G.state; }
