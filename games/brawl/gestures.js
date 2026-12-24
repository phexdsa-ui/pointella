// Reads fingers for the fighting game (docs/brawl.md, "Controls"). No buttons and no fixed stick: the spot a finger
// lands on is the centre of what it draws, and each turn of a swipe is the start of the next leg.
//   const g = createGestures({ facing: () => 1, emit: (e) => {} })
//     facing   1 when the rival is on the right of the screen, -1 on the left: asked when a finger lands, so a
//              gesture keeps the meaning it began with
//   g.down(id, x, y, t), g.move(id, x, y, t), g.up(id, x, y, t), g.cancel(id), g.tick(t)    pixels and seconds
// emits { type, t (known at), t0 (the finger landed at), ... }:
//   touch                          a finger landed
//   tap                            lifted soon, hardly moved
//   swipe  { dir, power, lean }    dir 'f' forward (to the rival), 'b' back, 'u' up, 'd' down; power 0..1 from its speed;
//                                  lean: how far off that direction, -1..1. Known on the way, before the lift
//   turn   { from, to }            the same finger turned a corner: a special, or what follows a jump (from 'u')
//   hold / release                 it stays at the end of a special / lifts again
//   stick  { on, f, u, soon }      a finger that rests, then slides: f and u are -1, 0 or 1; soon: u before it is sure
//   side   { dir }                 a short nudge up or down of a resting finger
export const FEEL = {
  swipe: 24,     // px: from here on it is a swipe
  tap: 0.22,     // s: a tap is lifted by then
  rest: 0.15,    // s: a finger that has not moved by then rests
  slow: 0.22,    // s: one that is on its way may take this long to become a swipe
  still: 8,      // px: less is not moving
  turn: 50,      // degrees off the first leg
  turnIn: 0.3,   // s after the first leg was known
  back: 18,      // px: the heading is read over this much of the way
  hold: 0.25,    // s still at the end of a special
  again: 0.18,   // s still at the end of a swipe: it rests there now
  stick: 20, lift: 26, // px from the centre: walking; jumping or ducking
  nudge: 0.14,   // s: up or down and back within this is a sidestep
  leash: 52,     // px: the centre follows a finger that slides further, so turning back answers at once
};
export function createGestures({ facing = () => 1, emit = () => {}, feel = {} } = {}) {
  const C = { ...FEEL, ...feel }, fingers = new Map();
  const say = (f, t, type, more) => emit({ type, t, t0: f.t0, id: f.id, ...more });
  const dirOf = (f, dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx * f.sign > 0 ? 'f' : 'b') : dy < 0 ? 'u' : 'd');
  const rest = (f, t, since) => { f.was = { mode: f.mode, since }; f.mode = 'rest'; f.ox = f.x; f.oy = f.y; f.f = f.u = f.soon = 0; f.edge = null; for (const o of fingers.values()) if (o !== f && o.mode === 'rest') letGo(o); say(f, t, 'stick', { on: true, f: 0, u: 0, soon: 0 }); };
  const letGo = (o) => { o.mode = 'done'; }; // two resting fingers: the newer one moves
  // a long frame: the clock ran on before the browser handed over what the finger did meanwhile, so it was taken for a
  // resting one too soon. An event from before that takes it back
  const early = (f, t) => { if (f.mode === 'rest' && f.was && t < f.was.since) { f.mode = f.was.mode; f.was = null; say(f, t, 'stick', { on: false, f: 0, u: 0, soon: 0 }); } };
  // the way it went over the last C.back px
  function heading(f) {
    let i = f.way.length - 1, l = 0; const [x, y] = f.way[i];
    while (i > 0 && l < C.back) { i--; l = Math.hypot(x - f.way[i][0], y - f.way[i][1]); }
    return [x - f.way[i][0], y - f.way[i][1], l];
  }
  function stick(f, t) {
    let dx = f.x - f.ox, dy = f.y - f.oy;
    if (Math.abs(dx) > C.leash) { f.ox = f.x - Math.sign(dx) * C.leash; dx = f.x - f.ox; }
    if (Math.abs(dy) > C.leash) { f.oy = f.y - Math.sign(dy) * C.leash; dy = f.y - f.oy; }
    const F = Math.abs(dx) > C.stick ? Math.sign(dx) * f.sign : 0, way = Math.abs(dy) > C.lift ? -Math.sign(dy) : 0;
    if (way && f.edge?.way !== way) f.edge = { way, t };
    if (!way && f.edge) { if (Math.abs(dy) > C.lift * 0.6 && t - f.edge.t < C.nudge) return; nudge(f, t); f.edge = null; }
    const U = f.edge && t - f.edge.t >= C.nudge ? f.edge.way : 0, soon = f.edge ? f.edge.way : 0;
    if (F !== f.f || U !== f.u || soon !== f.soon) { f.f = F; f.u = U; f.soon = soon; say(f, t, 'stick', { on: true, f: F, u: U, soon }); }
  }
  function nudge(f, t) { if (f.edge && t - f.edge.t < C.nudge) say(f, t, 'side', { dir: f.edge.way > 0 ? 'u' : 'd' }); }
  function step(f, t) { // what time alone decides
    const age = t - f.t0;
    if (f.mode === 'new' && age >= C.rest && (f.far < C.still || age >= C.slow)) rest(f, t, f.t0 + (f.far < C.still ? C.rest : C.slow));
    else if (f.mode === 'swiped' && t - f.moved >= C.again) rest(f, t, f.moved + C.again);
    else if (f.mode === 'turned' && !f.held && t - f.moved >= C.hold) { f.held = true; say(f, t, 'hold', { from: f.dir, to: f.to }); }
    else if (f.mode === 'rest') stick(f, t);
  }
  const G = {
    fingers,
    down(id, x, y, t) {
      const f = { id, x, y, t0: t, x0: x, y0: y, sign: facing() < 0 ? -1 : 1, mode: 'new', far: 0, moved: t, mx: x, my: y, way: [[x, y]] };
      fingers.set(id, f); say(f, t, 'touch');
    },
    move(id, x, y, t) {
      const f = fingers.get(id); if (!f) return;
      early(f, t); step(f, t); f.x = x; f.y = y;
      if (Math.hypot(x - f.mx, y - f.my) > C.still) { f.mx = x; f.my = y; f.moved = t; }
      f.way.push([x, y]); if (f.way.length > 40) f.way.shift();
      const dx = x - f.x0, dy = y - f.y0, d = Math.hypot(dx, dy); f.far = Math.max(f.far, d);
      if (f.mode === 'new' && d >= C.swipe) {
        f.mode = 'swiped'; f.dir = dirOf(f, dx, dy); f.leg = [dx / d, dy / d]; f.t1 = t; f.moved = t;
        const off = Math.abs(dx) > Math.abs(dy) ? -dy / d : dx * f.sign / d;
        say(f, t, 'swipe', { dir: f.dir, power: Math.max(0, Math.min(1, (d / Math.max(0.008, t - f.t0) - 250) / 1250)), lean: off });
      } else if (f.mode === 'swiped' && t - f.t1 <= C.turnIn) {
        const [hx, hy, l] = heading(f), cos = (hx * f.leg[0] + hy * f.leg[1]) / (l || 1);
        if (l >= C.back * 0.8 && cos < Math.cos(C.turn * Math.PI / 180)) { const to = dirOf(f, hx, hy); if (to !== f.dir) { f.mode = 'turned'; f.to = to; say(f, t, 'turn', { from: f.dir, to }); } }
      } else if (f.mode === 'rest') stick(f, t);
    },
    up(id, x, y, t) {
      const f = fingers.get(id); if (!f) return;
      early(f, t); if (Math.hypot(x - f.x, y - f.y) > 0.5) G.move(id, x, y, t);
      if (f.mode !== 'rest' && !(f.mode === 'new' && t - f.t0 < C.tap)) step(f, t);
      fingers.delete(id);
      if (f.far < C.swipe && t - f.t0 < C.tap && (f.mode === 'new' || (f.mode === 'rest' && !f.f && !f.soon))) { if (f.mode === 'rest') say(f, t, 'stick', { on: false, f: 0, u: 0, soon: 0 }); say(f, t, 'tap'); return; }
      if (f.mode === 'rest') { nudge(f, t); say(f, t, 'stick', { on: false, f: 0, u: 0, soon: 0 }); }
      if (f.mode === 'turned' && f.held) say(f, t, 'release', { from: f.dir, to: f.to });
    },
    cancel(id) { const f = fingers.get(id); if (!f) return; fingers.delete(id); if (f.mode === 'rest') say(f, f.moved, 'stick', { on: false, f: 0, u: 0, soon: 0 }); },
    tick(t) { for (const f of [...fingers.values()]) step(f, t); },
  };
  return G;
}
