// A battle of the simulator fought by the pooled maths (pools.js) in place of the game's rules (docs/lms/pooled-battles.md). The game
// only holds the fleets for the 3D view: what a step comes to is written into them, and the events are the ones the rules send.
//
//   poolFight(g, own, { hp, roll }) -> { pools, step(dt), join(f, side, bonus), ms }   join: the hook for who comes in later (battle.js); one with
//                                                             f.retreat set leaves by itself when that is over, as in the rules
//          ms: what the last step's tick of the pools alone took; own: [side 0's fleets, ...]; hp: times the game's hit points;
//                                                             roll: 0..1 by the fight's seed
import { createPools, finals } from './pools.js';
import { RULES } from '../lms/rules.js';

// The pools know no luck. Fleets fight to their last ship (rules.js defeatAt, 0), and which one loses it first is by the fight's seed (turn).
// With defeatAt turned on again each fleet's nerve breaks a little before or after it (choice): with less a whole type was gone within two seconds
export const NERVE = 0.1;

// Up to this many fleets fly where the game has them; more fly in groups of the 3D view's own (fight-groups.js) and need no place after
// the first seconds, in which they come in
const FEW = 8, COME_S = 5;

export function poolFight(g, own, { hp = 1, roll }) {
  const b = g.battles[0], pools = createPools({ sides: own.length, size: g.size, turn: Math.floor(roll() * 2 ** 20) }), left = new Set(own.flat()); let ms = 0;
  const enter = (f, side, bonus) => pools.join(f.id, side, finals(f.type, { flag: f.flag, size: g.size[f.type], ships: f.ships, hp, bonus }), RULES.defeatAt && RULES.defeatAt + (roll() * 2 - 1) * NERVE);
  own.forEach((list, side) => { for (const f of list) enter(f, side); });
  function join(f, side, bonus) { if (enter(f, side, bonus)) left.add(f); }
  // it goes: beaten, or by order, and then a tenth of its ships stays behind
  function home(f, h, type) {
    const at = { fx: f.x, fy: f.y }, p = g.P(f.owner), lost = type === 'retreat' ? Math.ceil(h.ships * RULES.retreatLoss) : 0; left.delete(f);
    Object.assign(f, { ships: h.ships - lost, battle: null, state: 'home', order: null, path: null, dmg: 0, retreat: 0, x: p.x, y: p.y }); p.kills += h.kills; g.onKill?.(f, h.kills);
    g.events.push({ type, fid: f.id, pid: p.id, team: p.team, ...at, x: f.x, y: f.y, ...(type === 'retreat' ? { lost } : { ships: f.ships }) });
  }

  function circle(f, dt) {   // as the rules' move(): round the battle on its player's side; the 3D view places small fights by it
    const p = g.P(f.owner), a = Math.atan2(p.y - b.y, p.x - b.x) + (f.idx - 2) * 0.35 + Math.sin(b.t * 0.6 + f.idx) * 0.15, k = Math.min(1, dt * 2);
    f.x += (b.x + Math.cos(a) * 70 - f.x) * k; f.y += (b.y + Math.sin(a) * 70 - f.y) * k;
    const x = b.x - f.x, y = b.y - f.y, l = Math.hypot(x, y) || 1; f.hx = x / l; f.hy = y / l;
  }
  function step(dt) {
    g.T += dt; if (!g.battles.length) return;
    b.t += dt;
    const t0 = performance.now(), gone = pools.tick(dt); ms = performance.now() - t0;
    for (const h of gone) home(g.F(h.id), h, 'beaten');
    for (const f of left) if (f.retreat > 0 && (f.retreat -= dt) <= 0) home(f, pools.leave(f.id), 'retreat');
    const move = left.size <= FEW || b.t < COME_S; for (const f of left) { f.ships = pools.ships(f.id); f.fx += dt; if (move) circle(f, dt); }   // only because all of them are on the screen
    const there = own.map((_, i) => i).filter((i) => pools.fleets(i)); if (there.length > 1) return;
    g.battles.length = 0; for (const f of left) Object.assign(f, { battle: null, state: 'hold', fx: 0 });
    g.events.push({ type: 'battleEnd', bid: b.id, x: b.x, y: b.y, team: there.length ? g.P(own[there[0]][0].owner).team : null });
  }
  return { pools, step, join, get ms() { return ms; } };
}
