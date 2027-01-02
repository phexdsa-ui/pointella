// The rules of the fighting game (docs/brawl.md): who stands where, which move runs, what lands. No picture and no
// clock in here: one .tick() is 1/60 s, the same input gives the same fight. Both fighters have the same rules.
//   const b = createBout({ wide, mine, fight })   wide, mine: how much further the rival's body, and mine, comes out in front than a
//                      slim one's (a bear's); fight: a round with time and an end; without it the rival only trains and is whole again soon
//   b.input(event, i)  what gestures.js emits, for fighter i (0: me, 1: the rival); a 'side' also says view: 1 or -1, which way round
//                      the other one is away from the viewer
//   b.tick()           a sixtieth of a second further; -> [{ kind, who, ... }] what happened in it
//        dash, roll,
//        start { move }, hit { who (was hit), move, power, n (the combo), counter }, block { who (blocked), move, power }, miss { move }, step, jump,
//        land { power }, back (stands again after a combo), broke (out of a throw), over { who (won, -1: nobody), how: 'ko' | 'time' }
//        charge { n } (one more is full), empty (a hyper without a charge), call { level }, hyper { level } (it goes off; .hyper: { level, by, at, ... } while its ships are there)
//   b.me, b.rival      { x, z, y, face, act, at (ticks in it), move, seq (changes with every new act), guarding, taken (hits in a row), ... }
//   b.save(), b.load(s)   the whole fight as plain data, and back
//   b.combo, b.best    how many I have landed in a row, now and at most; b.freeze; b.left (ticks of the round), b.over; b.gap(i): how far fighter i has to reach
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
  dash: 18, dashFar: 5.6, dashOpen: 12, dashSafe: 8, // a dash back: ticks, how far, when the next move may follow, until when blows go past it
  roll: 34, rollFar: 7, rollMost: 11, rollSafe: [3, 24], // a roll: ticks, how far at least and at most (past the other one), the ticks in which nothing hits it
  wait: 9, asked: 60, // ticks a move that came too early waits; a hyper waits longer, also through a blow it takes
  chain: 24, // ticks after a tap in which the next one goes on with the chain
  apart: 3.1, ring: 15, // the closest they stand; how far from the middle they get
  down: 34, rise: 62, throwing: 46,
  full: 100, heal: 80, // health, and ticks after a combo until the rival (who only trains) is whole again
  time: 60 * 60, last: 100, // a round; ticks after its end until the winner is glad
  chip: 0.15, blocked: 0.5, counter: 1.25, breaks: 16, // what a blocked special or hyper still takes, how long a block holds of what the blow would stun; a blow into the other's own; ticks to get out of a throw
};
// Hypers. cost: charges; free: ticks after which the one who called it may move again; last: the ships are gone;
// shots: the ticks in which one lands, hurt: what each takes, end: the last one throws the rival away
export const HYPERS = {
  1: { cost: 1, free: 32, last: 96, shots: [32, 37, 42, 62, 67, 72], hurt: 4, power: 1.1, freeze: 3 },
  3: { cost: 3, free: 126, last: 156, shots: [48, 54, 60, 66, 72, 78, 84, 90, 96, 104], hurt: 7, power: 1.4, freeze: 2, end: true },
};
// The bar: how many charges it holds, what is in it at the start, what a point of damage fills; calls: ticks the simple one / the
// ultra is called for before it goes off; the other one hangs meanwhile
export const CHARGE = { full: 3, start: 1, gain: 0.03, calls: { 1: 14, 3: 40 } };
const CHAIN = ['jab', 'cross', 'hook'], AIR = ['airJab', 'airHook'], SWIPES = { f: 'kick', d: 'sweep' }, TURNS = { du: 'launcher', bf: 'throw', fd: 'roll' }, FLYING = { f: 'airKick', b: 'airKick', u: 'airRise', d: 'dive' }; // a swipe up from the ground jumps, one back dashes; any other turn is the special
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (u) => u * u * (3 - 2 * u), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createBout({ gap = 8, wide = 0, mine = 0, fight = false } = {}) {
  const man = (id, x, face, wide) => ({ id, wide, x, z: 0, y: 0, vx: 0, vy: 0, vz: 0, face, act: 'stand', at: 0, move: null, seq: 0, landed: false, way: 0, charge: 0, level: 0, hp: RULE.full, power: 0, lean: 0, react: null, guarding: false, taken: 0,
    stick: { on: false, f: 0, u: 0, soon: 0 }, want: null, chain: 0, till: -1 }); // till: the chain of taps goes on until then
  const me = man(0, -gap / 2, Math.PI / 2, mine), rival = man(1, gap / 2, -Math.PI / 2, wide), who = [me, rival]; for (const f of who) Object.defineProperty(f, 'foe', { value: who[1 - f.id] }); me.charge = CHARGE.start; if (fight) rival.charge = CHARGE.start;
  let out = [], calm = 0, out0 = [], due = []; // out0: told with the next tick; due: the blows that land in this one
  const to = (f = me) => Math.atan2(f.foe.x - f.x, f.foe.z - f.z), dist = () => Math.hypot(rival.x - me.x, rival.z - me.z);
  const act = (f, name, more) => { Object.assign(f, { act: name, at: 0, move: null, landed: false, blocked: false, way: 0, react: null }, more); f.seq++; };
  const shove = (f, a, far) => { f.vx = Math.sin(a) * far * 0.15; f.vz = Math.cos(a) * far * 0.15; }; // dies out by 0.85 a tick: `far` in all
  const tell = (kind, f, more) => out.push({ kind, who: f.id, ...more });
  const reach = (f) => dist() - f.foe.wide - f.wide * 0.6; // how far f has to reach: a thick body is reached sooner, and its own arms start further out
  const calling = () => who.find((f) => f.act === 'call');
  const B = {
    me, rival, who, stick: me.stick, now: 0, freeze: 0, best: 0, hyper: null, left: RULE.time, over: null, fight, dist, to, gap: (i = 0) => reach(who[i]),
    get combo() { return rival.taken; },
    // all of it as plain data, between two ticks, and back again (a fight online goes back a little when a move arrives late: net.js)
    save: () => JSON.parse(JSON.stringify({ who, now: B.now, freeze: B.freeze, best: B.best, hyper: B.hyper, left: B.left, over: B.over, calm, out0 })),
    load(s) {
      const c = JSON.parse(JSON.stringify(s)); calm = c.calm; out0 = c.out0; due = [];
      c.who.forEach((m, i) => { const f = who[i], stick = f.stick; for (const k of Object.keys(f)) if (!(k in m)) delete f[k]; Object.assign(f, m, { stick: Object.assign(stick, m.stick) }); });
      for (const k of ['now', 'freeze', 'best', 'hyper', 'left', 'over']) B[k] = c[k];
    },
    input(e, i = 0) {
      const f = who[i]; if (B.over) return;
      if (e.type === 'stick') { Object.assign(f.stick, { on: e.on, f: e.f, u: e.u, soon: e.soon }); return; }
      if (e.type === 'tap') f.want = { kind: 'tap', till: B.now + RULE.wait };
      if (e.type === 'swipe') f.want = { kind: 'swipe', dir: e.dir, power: e.power, lean: e.lean, till: B.now + RULE.wait };
      if (e.type === 'side') f.want = { kind: 'side', way: (e.dir === 'u' ? 1 : -1) * (e.view ?? 1), till: B.now + RULE.wait };
      if (e.type === 'circle') { // half a circle: a hyper, a full one: the ultra, or with less in the bar the simple one. Without a charge the flying kick
        const level = e.full && f.charge >= HYPERS[3].cost ? 3 : f.charge >= 1 ? 1 : 0; if (!level) out0.push({ kind: 'empty', who: i });
        if (level && !B.hyper) { f.want = { kind: 'hyper', level, till: B.now + RULE.asked }; return; }
        f.want = { kind: 'turn', turn: 'df', power: 1, lean: 0, till: B.now + RULE.wait + 6 }; return;
      }
      if (e.type === 'turn') {
        const till = B.now + RULE.wait + 6, next = { kind: 'swipe', dir: e.to, power: 1, lean: 0, till };
        if (e.from !== 'u') f.want = { kind: 'turn', turn: e.from + e.to, power: 1, lean: 0, till };
        else if (f.want?.dir === 'u') { f.want.then = next; f.want.till = till; } // the jump itself still waits
        else if (f.act === 'jump' || f.y > 0) f.want = next; // up and on without lifting: the follow-up
        else f.want = { kind: 'swipe', dir: 'u', power: 1, lean: 0, till, then: next };
      }
    },
    tick() {
      out = out0; out0 = [];
      if (B.freeze > 0) { B.freeze--; return out; }
      B.now++;
      for (const f of who) begin(f); for (const f of who) f.at++;
      const hangs = calling()?.foe; // while a hyper is called the other one hangs where it is
      for (const f of who) if (f !== hangs) live(f);
      // both blows are looked at before either lands: two at once hit both, and a grab loses against a blow
      const now = due.map((d) => ({ ...d, hits: reaches(d) })); due = [];
      if (now.length === 2 && now.every((d) => d.hits) && now.some((d) => d.M.grab)) { if (now.every((d) => d.M.grab)) { now.length = 0; broke(me); } else now.find((d) => d.M.grab).hits = false; }
      for (const d of now) land(d);
      if (!hangs || B.hyper) fly(); bounds();
      for (const f of who) f.guarding = !B.over && (f.act === 'block' || (/^(stand|duck)$/.test(f.act) && f.stick.on && f.stick.f <= 0 && f.stick.u <= 0 && (f.stick.soon <= 0)));
      if (fight && !B.over && !hangs && !B.hyper && --B.left <= 0) end(me.hp === rival.hp ? -1 : me.hp > rival.hp ? 0 : 1, 'time');
      if (B.over) { B.over.at++; if (B.over.at > RULE.last) for (const f of who) if (B.over.who === f.id && f.act === 'stand') act(f, 'win'); }
      return out;
    },
  };
  function end(winner, how) { B.over = { who: winner, how, at: 0 }; for (const f of who) { f.want = null; Object.assign(f.stick, { on: false, f: 0, u: 0, soon: 0 }); } out.push({ kind: 'over', who: winner, how }); }
  // may the waiting move of f start now?
  function begin(f) {
    if (!f.want) return; if (f.want.till < B.now) { f.want = null; return; }
    const want = f.want, foe = f.foe, m = f.move && MOVES[f.move], up = f.y > 0;
    if (f.act === 'held') { if (f.at <= RULE.breaks && want.kind === 'swipe' && want.dir === 'b') broke(f); return; } // the same swipe gets out of a throw
    const open = f.act === 'stand' || f.act === 'duck' || (f.act === 'side' && f.at > 7) || (f.act === 'dash' && f.at > RULE.dashOpen) || (up && f.act === 'jump') || (f.act === 'strike' && (f.at >= m.free || (f.landed && f.at >= m.next && (!f.blocked || want.kind === 'tap')))); // a blocked blow leads on to the next tap only
    if (want.kind === 'hyper') { // out of a special once that has landed or missed, out of a blow that landed, or standing
      if (B.hyper || calling() || f.y > 0 || !(/stand|duck|side/.test(f.act) || (f.act === 'dash' && open) || (f.act === 'strike' && f.at > m.hit))) return;
      const { level } = want; act(f, 'call', { level }); f.vx = f.vz = 0; f.chain = f.till = -1; f.want = null; tell('call', f, { level }); return;
    }
    const swap = want.kind === 'turn' && f.act === 'strike' && !m.air && f.landed && !f.blocked; // a turn follows a blow that landed at once
    if (!open && !swap) return;
    if (want.kind === 'side') { if (f.y > 0) return; act(f, 'side', { way: want.way }); tell('step', f); f.want = null; return; }
    if (!up && want.dir === 'u') { // up is a jump, slanted it goes that way; out of a blow that landed, too
      const lean = want.lean ?? 0, way = Math.abs(lean) > RULE.slant ? Math.sign(lean) : f.stick.on ? f.stick.f : 0;
      act(f, 'jump', { way }); tell('jump', f); f.chain = f.till = -1; f.want = want.then ? { ...want.then, till: B.now + RULE.wait } : null; return;
    }
    if (!up && want.dir === 'b') { act(f, 'dash'); tell('dash', f); f.chain = f.till = -1; f.want = null; return; }
    if (!up && want.turn === 'fd') { roll(f); return; }
    let name;
    if (up) { if (want.kind === 'tap') { f.chain = B.now <= f.till && AIR.includes(f.last) ? 1 - AIR.indexOf(f.last) : 0; name = AIR[f.chain]; } else name = want.kind === 'turn' ? 'airKick' : FLYING[want.dir]; }
    else if (want.kind === 'turn') name = TURNS[want.turn] ?? 'special';
    else if (want.kind === 'swipe') name = SWIPES[want.dir];
    else if (f.act === 'duck') name = 'duckJab';
    else { f.chain = B.now <= f.till ? (f.chain + 1) % CHAIN.length : 0; name = CHAIN[f.chain]; }
    const M = MOVES[name], d = reach(f), go = clamp(d - M.best, -0.4, M.lunge * (want.kind === 'swipe' ? 0.6 + 0.4 * want.power : 1));
    act(f, 'strike', { move: name, go, power: want.power ?? 0, lean: want.lean ?? 0, last: name });
    if (M.dive) f.vx = f.vz = 0;
    if (want.kind === 'tap') f.till = B.now + M.free + RULE.chain; else f.till = -1;
    tell('start', f, { move: name }); f.want = null;
  }
  // a roll goes past the other one and ends behind their back; at the edge of the ring a little to one side
  function roll(f) {
    const foe = f.foe, clear = RULE.apart + f.wide + foe.wide + 0.4, far = clamp(dist() + clear, RULE.rollFar, RULE.rollMost), a = to(f);
    const ends = [0, 0.4, -0.4, 0.8, -0.8].map((o) => ({ a: a + o, x: f.x + Math.sin(a + o) * far, z: f.z + Math.cos(a + o) * far })), fits = (p) => Math.hypot(p.x, p.z) <= RULE.ring && Math.hypot(p.x - foe.x, p.z - foe.z) >= clear - 0.3;
    const p = ends.find(fits); act(f, 'roll', { from: p?.a ?? a, go: p ? far : Math.max(0, dist() - clear) }); f.face = f.from; tell('roll', f); f.chain = f.till = -1; f.want = null;
  }
  const safe = (f) => f.act === 'roll' && f.at >= RULE.rollSafe[0] && f.at <= RULE.rollSafe[1];
  function turnTo(f, a, rate) { f.face += clamp(angle(a - f.face), -rate, rate); }
  // a tick of one fighter, whatever it is doing
  function live(f) {
    const s = f.act, foe = f.foe, stick = f.stick;
    if (s === 'stand' || s === 'duck') {
      if (f.taken) { f.taken = 0; tell('back', f); }
      if (!fight && f === rival && ++calm > RULE.heal && f.hp < RULE.full) f.hp = Math.min(RULE.full, f.hp + 1.5);
      const low = stick.on && (stick.u < 0 || stick.soon < 0), name = low ? 'duck' : 'stand'; if (name !== s) act(f, name);
      turnTo(f, to(f), f === rival && !fight ? 0.12 : 0.3);
      const v = low ? 0 : stick.f > 0 ? RULE.walk : stick.f < 0 ? -RULE.back : 0; f.vx = Math.sin(f.face) * v; f.vz = Math.cos(f.face) * v; f.x += f.vx; f.z += f.vz; f.way = Math.sign(v);
      if (stick.u > 0 && !low) { act(f, 'jump', { way: stick.f }); tell('jump', f); stick.u = 0; }
    } else if (s === 'side') { // round the other one; up on the screen is away from the viewer
      const u = f.at / RULE.side, k = (ease(Math.min(1, u)) - ease(Math.min(1, (f.at - 1) / RULE.side))) * RULE.sideWay, a = to(f) + Math.PI / 2 * f.way;
      f.vx = Math.sin(a) * k; f.vz = Math.cos(a) * k; f.x += f.vx; f.z += f.vz; turnTo(f, to(f), 0.3);
      if (f.at >= RULE.side) act(f, 'stand');
    } else if (s === 'dash' || s === 'roll') { // back out of reach, eyes on the other one; or forward along the line it began on
      const n = s === 'dash' ? RULE.dash : RULE.roll, way = (at) => { const u = clamp(at / n, 0, 1); return s === 'dash' ? 1 - (1 - u) ** 2.2 : ease(clamp(u * 1.12, 0, 1)); }, k = (way(f.at) - way(f.at - 1)) * (s === 'dash' ? -RULE.dashFar : f.go);
      if (s === 'dash') turnTo(f, to(f), 0.3); f.vx = Math.sin(f.face) * k; f.vz = Math.cos(f.face) * k; f.x += f.vx; f.z += f.vz; if (f.at >= n) act(f, 'stand');
    } else if (s === 'jump' || (s === 'strike' && MOVES[f.move].air)) {
      if (s === 'jump' && f.at <= RULE.crouch && f.y === 0) {
        if (f.at < RULE.crouch) { turnTo(f, to(f), 0.3); return; }
        const after = foe.act === 'air' && f.way >= 0, v = after ? clamp((dist() - foe.wide - 3.6) / 18, 0, RULE.follow) : RULE.air * f.way; // after a launched rival it goes as far as he flies
        f.vy = RULE.jump; f.y = 0.01; f.vx = Math.sin(f.face) * v; f.vz = Math.cos(f.face) * v;
      } else {
        const M = s === 'strike' && MOVES[f.move], dive = M && M.dive; if (dive) f.vy = foe.act === 'air' && !f.landed && f.at <= M.hit ? -0.03 : -dive; else f.vy -= RULE.gravity; // one in the air is hit first, then both go down
        f.y += f.vy; f.x += f.vx; f.z += f.vz;
        if (s === 'strike') strike(f);
        if (f.y <= 0 && dive && f.at < M.hit) due.push({ f, M, move: f.move });
        if (f.y <= 0) { f.y = f.vy = 0; act(f, 'stand'); tell('land', f, { power: dive ? 0.7 : 0.25 }); }
        else if (f.act === 'strike' && f.at >= MOVES[f.move].free) { f.act = 'jump'; f.at = 99; f.move = null; f.seq++; }
      }
    } else if (s === 'strike') strike(f);
    else if (s === 'call') { // the rings close, then the ships come
      turnTo(f, to(f), 0.3);
      if (f.at >= CHARGE.calls[f.level]) {
        const level = f.level; f.charge -= HYPERS[level].cost; B.hyper = { level, by: f.id, at: 0, x: foe.x, z: foe.z, face: to(f), hits: 0 };
        act(f, 'hyper', { level }); tell('hyper', f, { level });
      }
    } else if (s === 'hyper') { turnTo(f, to(f), 0.1); if (f.at >= HYPERS[f.level].free) act(f, 'stand'); }
    else if (s === 'throwing') {
      const u = f.at / RULE.throwing, a = f.from + f.spin * Math.PI * ease(clamp((u - 0.15) / 0.6, 0, 1)), r = f.wide + foe.wide + 2.8 + 2.6 * ease(clamp((u - 0.4) / 0.35, 0, 1));
      f.face = a; foe.x = f.x + Math.sin(a) * r; foe.z = f.z + Math.cos(a) * r; foe.y = 2.6 * Math.sin(Math.PI * clamp((u - 0.12) / 0.63, 0, 1)); foe.face = a + Math.PI;
      if (u >= 0.75 && foe.act === 'held') { foe.y = 0; act(foe, 'down', { react: 'slam' }); hurt(foe, MOVES.throw, 'throw'); tell('land', foe, { power: 1.4 }); B.freeze = 6; }
      if (f.at >= RULE.throwing) act(f, 'stand');
    } else if (/hurt|block|air|down|rise/.test(s)) {
      const air = s === 'air', go = air ? 1 / 3 : 1, k = air ? 0.95 : 0.85; f.x += f.vx * go; f.z += f.vz * go; f.vx *= k; f.vz *= k; // in the air the same way takes three times as long
      if (s === 'hurt' || s === 'block') { if (f.at >= f.stun) act(f, s === 'block' && stick.on && stick.u < 0 ? 'duck' : 'stand'); }
      else if (air) { f.vy -= RULE.gravity; f.y += f.vy; if (f.y <= 0) { f.y = f.vy = 0; act(f, 'down', { react: 'fell' }); tell('land', f, { power: 1 }); } }
      else if (s === 'down') { if (f.at >= RULE.down && f.hp > 0) act(f, 'rise'); }
      else if (f.at >= RULE.rise) act(f, 'stand');
    }
    if (B.now > f.till) f.chain = -1;
  }
  function strike(f) {
    const M = MOVES[f.move];
    if (f.at <= M.hit) { // it goes in while it winds up, and keeps the other one in its eyes for the first half
      if (f.at <= M.hit / 2) turnTo(f, to(f), 0.25);
      const k = (ease(f.at / M.hit) - ease((f.at - 1) / M.hit)) * f.go; if (M.air) { f.x += Math.sin(f.face) * k; f.z += Math.cos(f.face) * k; } else { f.vx = Math.sin(f.face) * k; f.vz = Math.cos(f.face) * k; f.x += f.vx; f.z += f.vz; }
    } else if (!M.air) f.vx = f.vz = 0;
    if (f.at === M.hit) due.push({ f, M, move: f.move });
    if (f.at >= M.free && !M.air && f.act === 'strike') act(f, M.duck && f.stick.on && f.stick.u < 0 ? 'duck' : 'stand');
  }
  // does this blow get to the other one? In a sidestep the first half goes past everything but a sweep
  function reaches({ f, M }) {
    const foe = f.foe, a = to(f), d = reach(f), off = Math.abs(Math.sin(a - f.face) * dist());
    return d <= M.reach && Math.cos(a - f.face) > 0 && off < 1.6 && !/down|rise|held|throwing|call|hyper|win/.test(foe.act) && !(foe.act === 'side' && foe.at < 9 && !M.low) && !(foe.act === 'dash' && foe.at < RULE.dashSafe) && !safe(foe) && (fight ? !B.over : true)
      && (M.low ? foe.y < 0.8 : M.grab ? foe.y === 0 && !/hurt|block/.test(foe.act) : Math.abs(foe.y - f.y) < 6.5);
  }
  function land({ f, M, move, hits }) {
    const foe = f.foe, a = to(f);
    if (!hits) { tell('miss', f, { move }); return; }
    const mine = f.move === move; if (mine) f.landed = true;
    if (foe.guarding && !M.grab && (M.low ? foe.act === 'duck' || foe.stick.u < 0 : M.dive || M.air ? foe.act !== 'duck' && foe.stick.u >= 0 : true)) { blocks(foe, f, M, move, a, mine); return; } // a sweep is blocked low, one from the air standing
    if (M.float && mine) { f.vy = Math.max(f.vy, M.float); f.vx *= 0.3; f.vz *= 0.3; }
    if (M.grab) { const from = f.face; act(f, 'throwing', { from, spin: 1 }); act(foe, 'held'); return; }
    const counter = foe.act === 'strike' && foe.at < MOVES[foe.move].hit, n = hurt(foe, M, move, counter), air = foe.y > 0 || foe.act === 'air'; foe.face = a + Math.PI;
    if (air || M.launch || foe.hp <= 0) { act(foe, 'air', { react: air ? 'juggle' : M.react === 'up' || M.react === 'legs' ? M.react : 'fly' }); foe.vy = air && M.pop < 0 ? M.pop : air && M.air ? clamp(f.vy + (f.y + 1 - foe.y) * 0.035 - 0.016 * n, -0.1, 0.4) : air ? Math.max(0.04, (M.pop ?? 0.2) - 0.035 * (n - 2)) : M.launch ?? 0.3; foe.y = Math.max(foe.y, 0.01); shove(foe, a, M.push + 0.35 * n); }
    else { act(foe, 'hurt', { react: M.react, stun: Math.max(8, M.stun - (n - 1)) + (counter ? 6 : 0) }); shove(foe, a, M.push + 0.12 * n); }
    B.freeze = Math.max(B.freeze, M.freeze + (counter ? 3 : 0));
  }
  function blocks(foe, f, M, move, a, mine) {
    if (mine) f.blocked = true;
    const heavy = move === 'special' || /hyper|ultra/.test(move); if (heavy) foe.hp = Math.max(1, foe.hp - M.cost * RULE.chip); // a block never loses the round
    foe.face = a + Math.PI; act(foe, 'block', { stun: Math.round(Math.max(9, (M.stun ?? 26) * RULE.blocked)), low: !!M.low }); shove(foe, a, (M.push ?? 1) * 0.7 + 0.5);
    fill(foe, M.cost * 0.4); tell('block', foe, { move, power: M.power * 0.6 }); B.freeze = Math.max(B.freeze, Math.ceil(M.freeze * 0.6));
  }
  function broke(f) { const g = f.foe; f.want = g.want = null; f.y = g.y = 0; for (const h of [f, g]) { act(h, 'block', { stun: 16 }); shove(h, to(h) + Math.PI, 2.4); } tell('broke', f); B.freeze = 5; }
  // the ships' shots: they go for the other one wherever it is, and hold it up in the air
  function fly() {
    const y = B.hyper; if (!y) return; y.at++; const H = HYPERS[y.level], foe = who[1 - y.by], move = y.level === 3 ? 'ultra' : 'hyper';
    if (H.shots.includes(y.at) && foe.act !== 'held' && foe.act !== 'throwing' && !safe(foe) && !(B.over && foe.act === 'win')) {
      const last = H.end && y.at === H.shots.at(-1), air = !/^(stand|duck|side|dash|roll|hurt|block|strike)$/.test(foe.act) || foe.y > 0; y.hits++;
      if (foe.guarding && !air) { blocks(foe, who[y.by], { cost: H.hurt, stun: 26, push: 0.3, power: H.power, freeze: H.freeze }, move, y.face, false); if (last) shove(foe, y.face, 4); }
      else {
        hurt(foe, { cost: H.hurt, power: last ? 2.4 : H.power }, move);
        if (last || (foe.hp <= 0 && !air)) { act(foe, 'air', { react: 'fly' }); foe.vy = 0.42; foe.y = Math.max(foe.y, 0.01); shove(foe, y.face, 6); }
        else if (air || H.end) { act(foe, 'air', { react: 'juggle' }); foe.vy = clamp((3.2 - foe.y) * 0.05, -0.05, 0.2) + 0.04; foe.y = Math.max(foe.y, 0.01); foe.vx = foe.vz = 0; }
        else { act(foe, 'hurt', { react: y.hits % 2 ? 'head' : 'body', stun: 26 }); shove(foe, y.face, 0.25); }
        B.freeze = last ? 9 : H.freeze;
      }
    }
    if (y.at >= H.last) B.hyper = null;
  }
  function fill(f, points) { const was = Math.floor(f.charge); f.charge = Math.min(CHARGE.full, f.charge + points * CHARGE.gain); if (Math.floor(f.charge) > was) tell('charge', f, { n: Math.floor(f.charge) }); }
  function hurt(f, M, move, counter = false) {
    const ship = /hyper|ultra/.test(move), foe = f.foe; f.taken++; if (f === rival) { B.best = Math.max(B.best, f.taken); calm = 0; } if (f.want?.kind !== 'hyper') f.want = null; // a hyper that is asked for waits out the blow
    f.hp = Math.max(fight ? 0 : 1, f.hp - M.cost * Math.max(ship ? 0.5 : 0.3, 1 - 0.1 * (f.taken - 1)) * (counter ? RULE.counter : 1)); if (fight && f.hp < 0.5) f.hp = 0;
    if (!ship) { fill(foe, M.cost); if (fight) fill(f, M.cost * 0.5); }
    tell('hit', f, { move, power: M.power, n: f.taken, counter }); if (fight && f.hp <= 0 && !B.over) end(foe.id, 'ko'); return f.taken;
  }
  function bounds() {
    const [a, b] = who;
    if (!who.some((f) => /throwing|down|rise|roll/.test(f.act)) && Math.abs(a.y - b.y) < 5) { // they do not stand in each other
      const d = dist(), least = RULE.apart + a.wide + b.wide; if (d < least) {
        const at = d < 1e-3 ? a.face : to(a), k = least - d, w = (f) => (Math.hypot(f.x, f.z) > RULE.ring - 0.5 ? 0 : /^(stand|duck|strike|side|dash|jump)$/.test(f.act) ? 1 : 0.18), [p, q] = [w(a), w(b)], share = p + q ? q / (p + q) : 0.5;
        a.x -= Math.sin(at) * k * (1 - share); a.z -= Math.cos(at) * k * (1 - share); b.x += Math.sin(at) * k * share; b.z += Math.cos(at) * k * share; }
    }
    for (const f of who) { const r = Math.hypot(f.x, f.z); if (r > RULE.ring) { f.x *= RULE.ring / r; f.z *= RULE.ring / r; } }
  }
  return B;
}
