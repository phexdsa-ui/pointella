// Last Man Standing: what a flagship becomes (docs/lms/crew-gear.md, "Flagships"). Chill only. No drawing, no page: the rules count.
// Phex: "give it ranks based on level", one choice of two; their bonuses as small as the gear's ("make them way smaller").
// Each of the five has XP of its own, from the fights it flies in, a rank like everybody (ranks.js) and, from Veteran on, one of two ways.
//   WAYS[flag]           [{ id, name, icon, about, n: [at Veteran, at Elite] }] the two (the names are choices, the numbers too)
//   WAY_AT, WAY_TOP      the rank that picks, the rank that makes it stronger
//   DMG, MORE            what each rank above the first adds to the fleet's damage; how much stronger the effect is from Proven on
//   leadFrom(rank, way, flag)   { flag, dmg, more, [way's id]: its number } what the rules ask for
import { FLAG_KEYS } from './ranks.js';
import { t as txt } from '../../ui/text.js';

const way = (id, name, icon, about, n) => Object.freeze({ id, name, icon, about, n: Object.freeze(n) });
export const WAYS = Object.freeze({
  guard: [way('fortress', txt('Fortress'), 'fortify', txt('It takes even less damage.'), [0.03, 0.06]), way('light', txt('Light armour'), 'boost', txt('It is hardly slower than the others, as an Elite not at all.'), [0.08, 0.15])],
  jam: [way('wide', txt('Wide jam'), 'jam', txt('It jams a second fleet half of the time, as an Elite all the time.'), [0.5, 1]), way('long', txt('Long jam'), 'time', txt('A jammed fleet stays jammed for some seconds longer.'), [3, 5])],
  burst: [way('big', txt('Big blast'), 'burst', txt('More of its damage splashes on.'), [0.05, 0.1]), way('backfire', txt('Backfire'), 'home', txt('Some of its damage splashes on the mothership its enemies defend.'), [0.1, 0.2])],
  shift: [way('longer', txt('Long shift'), 'time', txt('Its shift lasts longer than its effect.'), [0.25, 0.5]), way('first', txt('First strike'), 'attack', txt('For the first seconds of a fight it is strong against everybody.'), [1, 2])],
  pierce: [way('nose', txt('Steel nose'), 'pierce', txt('It hits the type that beats it harder.'), [0.05, 0.1]), way('breaker', txt('Hull breaker'), 'breaker', txt('It hits motherships harder.'), [0.1, 0.2])],
});
export const WAY_AT = 3, WAY_TOP = 4, DMG = 0.005, MORE = 1.1;
export const isFlag = (key) => FLAG_KEYS.includes(key);
export function leadFrom(rank, pick, flag) {
  const w = rank >= WAY_AT ? WAYS[flag]?.[pick] : null;
  return { flag, dmg: 1 + DMG * (rank - 1), more: rank >= 2 ? MORE : 1, gold: rank >= 5, ...(w && { [w.id]: w.n[rank >= WAY_TOP ? 1 : 0] }) };
}
