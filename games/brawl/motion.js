// How a fighter's body goes from move to move (docs/brawl.md, "Animation"): the new move takes over at once, and
// what the body was doing dies out on top of it. Nothing is faded: at the change, each bone's distance from the new
// move and its speed are kept, and both run down like a damped spring, so an arm swings through instead of stopping.
//   const m = createMotion('guard')
//     .go(clip, { from, speed, amp, stiff, span, meet })  from there on; stiff: how fast the old one dies out (per s);
//          span: may start up to this much later in the clip, where the body is closest to it already;
//          meet: [clip time, seconds from now]: the speed is set so that this moment comes just then (a blow lands on time)
//     .speed(k)       another speed from here on
//     .step(dt)       -> pose for createActor(c).apply (src/chars/moves/play.js), on the spot: the game moves the fighter
import { poseAt, clip } from '../../src/chars/moves/play.js';
import { BONES } from '../../src/chars/moves/bones.js';

const NB = BONES.length, FAST = 16; // rad/s: more speed than this is not carried over
// q (x, y, z, w) of a times b turned back, as a turn vector (axis times angle)
function away(a, i, b, k, out, o) {
  const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = -b[k], by = -b[k + 1], bz = -b[k + 2], bw = b[k + 3];
  let x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz;
  if (w < 0) { x = -x; y = -y; z = -z; w = -w; }
  const s = Math.hypot(x, y, z), g = s < 1e-6 ? 2 : 2 * Math.atan2(s, w) / s;
  out[o] = x * g; out[o + 1] = y * g; out[o + 2] = z * g;
}
function turned(v, o, q, i) { // q turned by the vector v, in place
  const x = v[o], y = v[o + 1], z = v[o + 2], a = Math.hypot(x, y, z); if (a < 1e-6) return;
  const s = Math.sin(a / 2) / a, ax = x * s, ay = y * s, az = z * s, aw = Math.cos(a / 2), bx = q[i], by = q[i + 1], bz = q[i + 2], bw = q[i + 3];
  q[i] = aw * bx + ax * bw + ay * bz - az * by; q[i + 1] = aw * by - ax * bz + ay * bw + az * bx; q[i + 2] = aw * bz + ax * by - ay * bx + az * bw; q[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
// a clip's pose with the way it travels taken out
function onSpot(name, t, amp) {
  const c = clip(name), k = c.secs > 0.01 ? Math.max(0, c.loop ? t / c.secs : Math.min(1, t / c.secs)) : 0;
  const p = poseAt(name, c.loop ? t : Math.min(t, c.secs), { amp }), n = (c.n - 1) * 4;
  if (!c.back) { p.hip[0] -= (c.hip[n] - c.hip[0]) * (c.loop ? k % 1 : k); p.hip[2] -= c.loop ? (c.stride ?? 0) * k : (c.hip[n + 2] - c.hip[2]) * k; }
  return p;
}
export function createMotion(first = 'guard') {
  const off = new Float32Array(NB * 3), vel = new Float32Array(NB * 3), hipOff = [0, 0, 0, 0], hipVel = [0, 0, 0, 0], a = new Float32Array(NB * 3), b = new Float32Array(NB * 3);
  let name = first, t = 0, speed = 1, amp = 1, stiff = 18, last = null, before = null, gone = 1 / 60;
  const spring = (x, v, dt) => { const j = v + stiff * x, e = Math.exp(-stiff * dt); return [(x + j * dt) * e, (v - j * stiff * dt) * e]; };
  const M = {
    get name() { return name; }, get t() { return t; },
    go(to, { from = 0, speed: s = 1, amp: k = 1, stiff: y = 18, span = 0, meet = null } = {}) {
      if (last && span > 0) { // where the body is closest to it already
        let best = Infinity, at = from;
        for (let i = 0; i <= 4; i++) { const u = from + span * i / 4, p = onSpot(to, u, k); let sum = 0; for (let n = 0; n < NB; n++) { away(last.q, n * 4, p.q, n * 4, a, 0); sum += a[0] * a[0] + a[1] * a[1] + a[2] * a[2]; } if (sum < best) { best = sum; at = u; } }
        from = at;
      }
      if (meet) s = Math.max(0.2, (meet[0] - from) / Math.max(0.01, meet[1]));
      if (last) {
        const p = onSpot(to, from, k), n = onSpot(to, from + s / 60, k);
        for (let i = 0; i < NB; i++) {
          away(last.q, i * 4, p.q, i * 4, off, i * 3);
          if (before) away(last.q, i * 4, before.q, i * 4, a, i * 3); away(n.q, i * 4, p.q, i * 4, b, i * 3);
          for (let j = i * 3; j < i * 3 + 3; j++) vel[j] = (before ? a[j] / gone : 0) - b[j] * 60;
          const v = Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2]); if (v > FAST) for (let j = i * 3; j < i * 3 + 3; j++) vel[j] *= FAST / v;
        }
        for (let i = 0; i < 4; i++) { hipOff[i] = last.hip[i] - p.hip[i]; hipVel[i] = Math.max(-4, Math.min(4, (before ? (last.hip[i] - before.hip[i]) / gone : 0) - (n.hip[i] - p.hip[i]) * 60)); }
      }
      name = to; t = from; speed = s; amp = k; stiff = y;
    },
    speed(k) { speed = k; },
    step(dt) {
      if (dt <= 0 && last) return last;
      t += dt * speed;
      const p = onSpot(name, t, amp);
      for (let i = 0; i < NB * 3; i++) [off[i], vel[i]] = spring(off[i], vel[i], dt);
      for (let i = 0; i < NB; i++) turned(off, i * 3, p.q, i * 4);
      for (let i = 0; i < 4; i++) { [hipOff[i], hipVel[i]] = spring(hipOff[i], hipVel[i], dt); p.hip[i] += hipOff[i]; }
      before = last; last = p; gone = Math.max(dt, 1 / 240);
      return p;
    },
  };
  return M;
}
