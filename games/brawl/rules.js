// The rules of the fighting game (docs/brawl.md): who stands where, which move runs, what lands. No picture and no
// clock in here: one .tick() is 1/60 s, the same input gives the same fight.
//   const b = createBout({ wide })   wide: how much further the rival's body comes out in front than a slim one's (a bear's)
//   b.input(event)     what gestures.js emits; a 'side' also says view: 1 or -1, which way round the rival is away from the viewer
//   b.tick()           a sixtieth of a second further; -> [{ kind, ... }] what happened in it
//        start { who, move }, hit { who (was hit), move, power, n (the combo) }, miss { move }, step, jump, land { who, power }, back (the rival stands again)
//        charge { n } (one more is full), empty (a hyper without a charge), call { level }, hyper { level } (it goes off; .hyper: { level, at, ... } while its ships are there)
//   b.me, b.rival      { x, z, y, face, act, at (ticks in it), move, seq (changes with every new act), ... }
//   b.combo, b.best, b.freeze
// World: as tall as a figure of 10; a face of 0 looks to +z, so forward is (sin face, cos face).
export const TPS = 60;
// Ticks: hit (it lands), free (it is over when it missed), next (another strike may follow from here when it landed).
// reach: hips to hips. best: where the attacker wants to stand for it, lunge: how far it goes for that at most.
export const MOVES = {
  jab: { hit: 6, free: 20, next: 8, reach: 5.6, best: 4.2, lunge: 2.2, cost: 4, stun: 22, push: 0.5, pop: 0.3, react: 'head', power: 0.6, freeze: 4 },
  cross: { hit: 8, free: 24, next: 10, reach: 5.6, best: 4.3, lunge: 2.2, cost: 5, stun: 24, push: 0.6, pop: 0.3, react: 'body', power: 0.8, freeze: 5 },
  hook: { hit: 11, free: 34, next: 15, reach: 5.6, best: 4.1, lunge: 2.4, cost: 9, stun: 34, push: 2.2, pop: 0.34, react: 'head', power: 1.2, freeze: 7 },
  kick: { hit: 15, free: 38, next: 19, reach: 7, best: 5.6, lunge: 4, cost: 11, stun: 34, push: 3.2, pop: 0.26, react: 'body', power: 1.3, freeze: 7 },
  launcher: { hit: 14, free: 42, next: 18, reach: 6.4, best: 4.9, lunge: 2.6, cost: 9, launch: 0.56, push: 2.4, pop: 0.42, react: 'up', power: 1.3, freeze: 8 },
  sweep: { hit: 16, free: 44, next: 40, reach: 6.4, best: 4.9, lunge: 2.6, cost: 8, launch: 0.2, push: 2.2, low: true, react: 'legs', power: 1, freeze: 6 },
  throw: { hit: 9, free: 34, next: 99, reach: 5, best: 3.4, lunge: 3, cost: 14, grab: true, power: 1.2, freeze: 0 },
  special: { hit: 22, free: 54, next: 60, reach: 7, best: 5.2, lunge: 7, cost: 16, launch: 0.34, push: 5.5, pop: 0.3, react: 'fly', power: 1.8, freeze: 10 },
  duckJab: { hit: 7, free: 20, next: 9, reach: 5.6, best: 4.4, lunge: 1.4, cost: 4, stun: 20, push: 0.5, pop: 0.25, react: 'body', power: 0.6, freeze: 4, duck: true },
  // in the air. float: what the attacker rises with after a hit, so that the next one has time; dive: down at this speed, it lands with the feet
  airJab: { hit: 6, free: 22, next: 10, reach: 5.8, best: 4.3, lunge: 0.6, cost: 5, stun: 24, push: 0.5, pop: 0.32, react: 'head', power: 0.8, freeze: 4, air: true, float: 0.13 },
  airHook: { hit: 8, free: 26, next: 12, reach: 5.8, best: 4.2, lunge: 0.8, cost: 7, stun: 26, push: 0.7, pop: 0.32, react: 'head', power: 1, freeze: 5, air: true, float: 0.13 },
  airRise: { hit: 9, free: 32, next: 14, reach: 6.4, best: 4.8, lunge: 1, cost: 8, launch: 0.4, push: 1, pop: 0.42, react: 'up', power: 1.2, freeze: 6, air: true, float: 0.24 },
  dive: { hit: 9, free: 60, next: 60, reach: 6.8, best: 4.4, lunge: 3, cost: 11, stun: 36, push: 2, pop: -0.5, react: 'head', power: 1.6, freeze: 8, air: true, dive: 0.34 },
  airKick: { hit: 9, free: 30, next: 14, reach: 6.8, best: 5.2, lunge: 1.2, cost: 9, stun: 30, push: 2, pop: 0.28, react: 'head', power: 1.2, freeze: 6, air: true },
};
export const RULE = {
  walk: 0.12, back: 0.09, air: 0.1, // a tick
  gravity: 0.022, jump: 0.47, crouch: 4, // crouch: ticks before it leaves the ground
  slant: 0.35, follow: 0.24, // a swipe up this far off straight jumps that way; how fast a jump goes after a launched rival at most
  side: 15, sideWay: 3, // a sidestep: ticks, how far
  wait: 9, // ticks a move that came too early waits
  chain: 24, // ticks after a tap in which the next one goes on with the chain
  apart: 3.1, ring: 15, // the closest they stand; how far from the middle they get
  down: 34, rise: 62, throwing: 46,
  full: 100, heal: 80, // health, and ticks after a combo until the rival (who only trains) is whole again
};
// Hypers. cost: charges; free: ticks after which the one who called it may move again; last: the ships are gone;
// shots: the ticks in which one lands, hurt: what each takes, end: the last one throws the rival away
export const HYPERS = {
  1: { cost: 1, free: 32, last: 96, shots: [32, 37, 42, 62, 67, 72], hurt: 4, power: 1.1, freeze: 3 },
  3: { cost: 3, free: 126, last: 156, shots: [48, 54, 60, 66, 72, 78, 84, 90, 96, 104], hurt: 7, power: 1.4, freeze: 2, end: true },
};
// The bar: how many charges it holds, what is in it at the start, what a point of damage fills; calling: ticks until the
// simple one goes off at the soonest / until the finger that stays makes it the ultra / until that goes off by itself
export const CHARGE = { full: 3, start: 1, gain: 0.03, soon: 14, ultra: 36, most: 58 };
const CHAIN = ['jab', 'cross', 'hook'], AIR = ['airJab', 'airHook'], SWIPES = { f: 'kick', d: 'sweep', b: 'throw' }, FLYING = { f: 'airKick', b: 'airKick', u: 'airRise', d: 'dive' }; // a swipe up from the ground jumps
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (u) => u * u * (3 - 2 * u), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createBout({ gap = 8, wide = 0 } = {}) {
  const man = (x, face) => ({ x, z: 0, y: 0, vx: 0, vy: 0, vz: 0, face, act: 'stand', at: 0, move: null, seq: 0, landed: false, way: 0, charge: 0, level: 0, hp: RULE.full, power: 0, lean: 0, react: null });
  const me = man(-gap / 2, Math.PI / 2), rival = man(gap / 2, -Math.PI / 2), who = [me, rival]; me.charge = CHARGE.start;
  const stick = { on: false, f: 0, u: 0, soon: 0 }; let want = null, chain = 0, chainTill = -1, out = [], calm = 0, held = false, out0 = []; // out0: told with the next tick
  const to = () => Math.atan2(rival.x - me.x, rival.z - me.z), dist = () => Math.hypot(rival.x - me.x, rival.z - me.z);
  const act = (f, name, more) => { Object.assign(f, { act: name, at: 0, move: null, landed: false, way: 0, react: null }, more); f.seq++; };
  const shove = (f, a, far) => { f.vx = Math.sin(a) * far * 0.15; f.vz = Math.cos(a) * far * 0.15; }; // dies out by 0.85 a tick: `far` in all
  const B = {
    me, rival, who, stick, now: 0, freeze: 0, combo: 0, best: 0, hyper: null, dist, to,
    input(e) {
      if (e.type === 'stick') { Object.assign(stick, { on: e.on, f: e.f, u: e.u, soon: e.soon }); return; }
      if (e.type === 'tap') want = { kind: 'tap', till: B.now + RULE.wait };
      if (e.type === 'swipe') want = { kind: 'swipe', dir: e.dir, power: e.power, lean: e.lean, till: B.now + RULE.wait };
      if (e.type === 'side') want = { kind: 'side', way: (e.dir === 'u' ? 1 : -1) * (e.view ?? 1), till: B.now + RULE.wait };
      if (e.type === 'hold' && e.from !== 'u' && e.to !== 'u') { // it stays at the end of a special
        if (me.charge < 1) out0.push({ kind: 'empty', who: 0 }); else if (!B.hyper) { held = true; want = { kind: 'hyper', till: B.now + 40 }; }
      }
      if (e.type === 'release') held = false;
      if (e.type === 'turn') {
        const till = B.now + RULE.wait + 6, next = { kind: 'swipe', dir: e.to, power: 1, lean: 0, till };
        if (e.from !== 'u') want = { kind: 'turn', rise: e.from === 'd' && e.to === 'u', power: 1, lean: 0, till };
        else if (want?.dir === 'u') { want.then = next; want.till = till; } // the jump itself still waits
        else if (me.act === 'jump' || me.y > 0) want = next; // up and on without lifting: the follow-up
      }
    },
    tick() {
      out = out0; out0 = [];
      if (B.freeze > 0) { B.freeze--; return out; }
      B.now++;
      begin(); for (const f of who) f.at++;
      mine(); if (me.act !== 'call') his(); fly(); bounds(); // while a hyper is called the rival hangs where it is
      return out;
    },
  };
  // may the waiting move start now?
  function begin() {
    if (!want) return; if (want.till < B.now) { want = null; return; }
    const m = me.move && MOVES[me.move], up = me.y > 0;
    const open = me.act === 'stand' || me.act === 'duck' || (me.act === 'side' && me.at > 7) || (up && me.act === 'jump') || (me.act === 'strike' && (me.at >= m.free || (me.landed && me.at >= m.next)));
    if (want.kind === 'hyper') { // out of a special once that has landed or missed, out of a blow that landed, or standing
      if (me.y > 0 || !(/stand|duck|side/.test(me.act) || (me.act === 'strike' && me.at > m.hit))) return;
      act(me, 'call', { level: 1 }); me.vx = me.vz = 0; chain = chainTill = -1; want = null; out.push({ kind: 'call', who: 0, level: 1 }); return;
    }
    const swap = want.kind === 'turn' && me.act === 'strike' && !m.air && (me.at < m.hit || me.landed); // a corner: the strike that had just begun becomes the special
    if (!open && !swap) return;
    if (want.kind === 'side') { if (me.y > 0) return; act(me, 'side', { way: want.way }); out.push({ kind: 'step', who: 0 }); want = null; return; }
    if (!up && want.dir === 'u') { // up is a jump, slanted it goes that way; out of a blow that landed, too
      const lean = want.lean ?? 0, way = Math.abs(lean) > RULE.slant ? Math.sign(lean) : stick.on ? stick.f : 0;
      act(me, 'jump', { way }); out.push({ kind: 'jump', who: 0 }); chain = chainTill = -1; want = want.then ? { ...want.then, till: B.now + RULE.wait } : null; return;
    }
    let name;
    if (up) { if (want.kind === 'tap') { chain = B.now <= chainTill && AIR.includes(me.last) ? 1 - AIR.indexOf(me.last) : 0; name = AIR[chain]; } else name = want.kind === 'turn' ? 'airKick' : FLYING[want.dir]; }
    else if (want.kind === 'turn') name = want.rise ? 'launcher' : 'special';
    else if (want.kind === 'swipe') name = SWIPES[want.dir];
    else if (me.act === 'duck') name = 'duckJab';
    else { chain = B.now <= chainTill ? (chain + 1) % CHAIN.length : 0; name = CHAIN[chain]; }
    const M = MOVES[name], d = dist() - wide, go = clamp(d - M.best, -0.4, M.lunge * (want.kind === 'swipe' ? 0.6 + 0.4 * want.power : 1));
    act(me, 'strike', { move: name, go, power: want.power ?? 0, lean: want.lean ?? 0, last: name });
    if (M.dive) me.vx = me.vz = 0;
    if (want.kind === 'tap') chainTill = B.now + M.free + RULE.chain; else chainTill = -1;
    out.push({ kind: 'start', who: 0, move: name }); want = null;
  }
  function turnTo(f, a, rate) { f.face += clamp(angle(a - f.face), -rate, rate); }
  function mine() {
    const s = me.act;
    if (s === 'stand' || s === 'duck') {
      const low = stick.on && (stick.u < 0 || stick.soon < 0), name = low ? 'duck' : 'stand'; if (name !== s) act(me, name);
      turnTo(me, to(), 0.3);
      const v = low ? 0 : stick.f > 0 ? RULE.walk : stick.f < 0 ? -RULE.back : 0; me.vx = Math.sin(me.face) * v; me.vz = Math.cos(me.face) * v; me.x += me.vx; me.z += me.vz; me.way = Math.sign(v);
      if (stick.u > 0 && !low) { act(me, 'jump', { way: stick.f }); out.push({ kind: 'jump', who: 0 }); stick.u = 0; }
    } else if (s === 'side') { // round the rival; up on the screen is away from the viewer
      const u = me.at / RULE.side, k = (ease(Math.min(1, u)) - ease(Math.min(1, (me.at - 1) / RULE.side))) * RULE.sideWay, a = to() + Math.PI / 2 * me.way;
      me.vx = Math.sin(a) * k; me.vz = Math.cos(a) * k; me.x += me.vx; me.z += me.vz; turnTo(me, to(), 0.3);
      if (me.at >= RULE.side) act(me, 'stand');
    } else if (s === 'jump' || (s === 'strike' && MOVES[me.move].air)) {
      if (s === 'jump' && me.at <= RULE.crouch && me.y === 0) { if (me.at === RULE.crouch) { me.vy = RULE.jump; me.y = 0.01; 
          const after = rival.act === 'air' && me.way >= 0, v = after ? clamp((dist() - wide - 3.6) / 18, 0, RULE.follow) : RULE.air * me.way; // after a launched rival it goes as far as he flies
          me.vx = Math.sin(me.face) * v; me.vz = Math.cos(me.face) * v; } else turnTo(me, to(), 0.3); }
      else {
        const dive = s === 'strike' && MOVES[me.move].dive; if (dive) me.vy = rival.act === 'air' && !me.landed && me.at <= MOVES[me.move].hit ? -0.03 : -dive; else me.vy -= RULE.gravity; // one in the air is hit first, then both go down
        me.y += me.vy; me.x += me.vx; me.z += me.vz;
        if (s === 'strike') strike();
        if (me.y <= 0 && dive && me.at < MOVES[me.move].hit) land(MOVES[me.move]);
        if (me.y <= 0) { me.y = me.vy = 0; act(me, 'stand'); out.push({ kind: 'land', who: 0, power: dive ? 0.7 : 0.25 }); }
        else if (me.act === 'strike' && me.at >= MOVES[me.move].free) me.act = 'jump', me.at = 99, me.move = null, me.seq++;
      }
    } else if (s === 'strike') strike();
    else if (s === 'call') { // the finger stays on and the bar is full: the ultra
      turnTo(me, to(), 0.3);
      if (held && me.level === 1 && me.at >= CHARGE.ultra && me.charge >= HYPERS[3].cost) { me.level = 3; out.push({ kind: 'call', who: 0, level: 3 }); }
      if (me.at >= CHARGE.soon && (!held || me.at >= (me.level === 3 ? CHARGE.most : CHARGE.ultra))) {
        const level = me.level; me.charge -= HYPERS[level].cost; B.hyper = { level, at: 0, x: rival.x, z: rival.z, face: to(), hits: 0 };
        act(me, 'hyper', { level }); out.push({ kind: 'hyper', who: 0, level });
      }
    } else if (s === 'hyper') { turnTo(me, to(), 0.1); if (me.at >= HYPERS[me.level].free) act(me, 'stand'); }
    else if (s === 'throwing') {
      const u = me.at / RULE.throwing, a = me.from + me.spin * Math.PI * ease(clamp((u - 0.15) / 0.6, 0, 1)), r = wide + 2.8 + 2.6 * ease(clamp((u - 0.4) / 0.35, 0, 1));
      me.face = a; rival.x = me.x + Math.sin(a) * r; rival.z = me.z + Math.cos(a) * r; rival.y = 2.6 * Math.sin(Math.PI * clamp((u - 0.12) / 0.63, 0, 1)); rival.face = a + Math.PI;
      if (u >= 0.75 && rival.act === 'held') { rival.y = 0; act(rival, 'down', { react: 'slam' }); hurt(MOVES.throw, 'throw'); out.push({ kind: 'land', who: 1, power: 1.4 }); B.freeze = 6; }
      if (me.at >= RULE.throwing) act(me, 'stand');
    }
    if (B.now > chainTill) chain = -1;
  }
  function strike() {
    const M = MOVES[me.move];
    if (me.at <= M.hit) { // it goes in while it winds up, and keeps the rival in its eyes for the first half
      if (me.at <= M.hit / 2) turnTo(me, to(), 0.25);
      const k = (ease(me.at / M.hit) - ease((me.at - 1) / M.hit)) * me.go; if (M.air) { me.x += Math.sin(me.face) * k; me.z += Math.cos(me.face) * k; } else { me.vx = Math.sin(me.face) * k; me.vz = Math.cos(me.face) * k; me.x += me.vx; me.z += me.vz; }
    } else if (!M.air) me.vx = me.vz = 0;
    if (me.at === M.hit) land(M);
    if (me.at >= M.free && !M.air && me.act === 'strike') act(me, M.duck && stick.on && stick.u < 0 ? 'duck' : 'stand');
  }
  function land(M) {
    const a = to(), d = dist() - wide, off = Math.abs(Math.sin(a - me.face) * dist()), hits = d <= M.reach && Math.cos(a - me.face) > 0 && off < 1.6 && !/down|rise|held/.test(rival.act)
      && (M.low ? rival.y < 0.8 : M.grab ? rival.y === 0 : Math.abs(rival.y - me.y) < 6.5);
    if (!hits) { out.push({ kind: 'miss', who: 0, move: me.move }); return; }
    me.landed = true; if (M.float) { me.vy = Math.max(me.vy, M.float); me.vx *= 0.3; me.vz *= 0.3; }
    if (M.grab) { const from = me.face; act(me, 'throwing', { from, spin: 1 }); act(rival, 'held'); return; }
    const n = hurt(M, me.move), air = rival.y > 0 || rival.act === 'air'; rival.face = a + Math.PI;
    if (air || M.launch) { act(rival, 'air', { react: air ? 'juggle' : M.react }); rival.vy = air && M.pop < 0 ? M.pop : air && M.air ? clamp(me.vy + (me.y + 1 - rival.y) * 0.035 - 0.016 * n, -0.1, 0.4) : air ? Math.max(0.04, (M.pop ?? 0.2) - 0.035 * (n - 2)) : M.launch; rival.y = Math.max(rival.y, 0.01); shove(rival, a, M.push + 0.35 * n); }
    else { act(rival, 'hurt', { react: M.react, stun: Math.max(8, M.stun - (n - 1)) }); shove(rival, a, M.push + 0.12 * n); }
    B.freeze = M.freeze;
  }
  // the ships' shots: they go for the rival wherever it is, and hold it up in the air
  function fly() {
    const y = B.hyper; if (!y) return; y.at++; const H = HYPERS[y.level];
    if (H.shots.includes(y.at) && rival.act !== 'held') {
      const end = H.end && y.at === H.shots.at(-1), air = rival.act !== 'stand' && rival.act !== 'hurt'; y.hits++;
      hurt({ cost: H.hurt, power: end ? 2.4 : H.power }, y.level === 3 ? 'ultra' : 'hyper');
      if (end) { act(rival, 'air', { react: 'fly' }); rival.vy = 0.42; rival.y = Math.max(rival.y, 0.01); shove(rival, y.face, 6); }
      else if (air || H.end) { act(rival, 'air', { react: 'juggle' }); rival.vy = clamp((3.2 - rival.y) * 0.05, -0.05, 0.2) + 0.04; rival.y = Math.max(rival.y, 0.01); rival.vx = rival.vz = 0; }
      else { act(rival, 'hurt', { react: y.hits % 2 ? 'head' : 'body', stun: 26 }); shove(rival, y.face, 0.25); }
      B.freeze = end ? 9 : H.freeze;
    }
    if (y.at >= H.last) B.hyper = null;
  }
  function hurt(M, move) {
    B.combo++; B.best = Math.max(B.best, B.combo); calm = 0;
    rival.hp = Math.max(1, rival.hp - M.cost * Math.max(/hyper|ultra/.test(move) ? 0.5 : 0.3, 1 - 0.1 * (B.combo - 1)));
    if (!/hyper|ultra/.test(move)) { const was = Math.floor(me.charge); me.charge = Math.min(CHARGE.full, me.charge + M.cost * CHARGE.gain); if (Math.floor(me.charge) > was) out.push({ kind: 'charge', who: 0, n: Math.floor(me.charge) }); }
    out.push({ kind: 'hit', who: 1, move, power: M.power, n: B.combo }); return B.combo;
  }
  function his() { // he only trains: stands, is hit, falls, gets up
    const f = rival, s = f.act;
    if (s !== 'held') { const air = s === 'air', go = air ? 1 / 3 : 1, k = air ? 0.95 : 0.85; f.x += f.vx * go; f.z += f.vz * go; f.vx *= k; f.vz *= k; } // in the air the same way takes three times as long
    if (s === 'stand') { turnTo(f, to() + Math.PI, 0.12); if (B.combo) { B.combo = 0; out.push({ kind: 'back' }); } if (++calm > RULE.heal && f.hp < RULE.full) f.hp = Math.min(RULE.full, f.hp + 1.5); }
    else if (s === 'hurt') { if (f.at >= f.stun) act(f, 'stand'); }
    else if (s === 'air') { f.vy -= RULE.gravity; f.y += f.vy; if (f.y <= 0) { f.y = f.vy = 0; act(f, 'down', { react: 'fell' }); out.push({ kind: 'land', who: 1, power: 1 }); } }
    else if (s === 'down') { if (f.at >= RULE.down) act(f, 'rise'); }
    else if (s === 'rise') { if (f.at >= RULE.rise) act(f, 'stand'); }
  }
  function bounds() {
    if (me.act !== 'throwing' && !/down|rise/.test(rival.act) && Math.abs(me.y - rival.y) < 5) { // they do not stand in each other
      const d = dist(), least = RULE.apart + wide; if (d < least) { const a = d < 1e-3 ? me.face : to(), k = least - d; const share = Math.hypot(rival.x, rival.z) > RULE.ring - 0.5 ? 0 : rival.act === 'stand' ? 0.5 : 0.15; me.x -= Math.sin(a) * k * (1 - share); me.z -= Math.cos(a) * k * (1 - share); rival.x += Math.sin(a) * k * share; rival.z += Math.cos(a) * k * share; }
    }
    for (const f of who) { const r = Math.hypot(f.x, f.z); if (r > RULE.ring) { f.x *= RULE.ring / r; f.z *= RULE.ring / r; } }
  }
  return B;
}
