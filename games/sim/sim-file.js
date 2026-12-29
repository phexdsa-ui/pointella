// A setup of the battle simulator as a file (docs/lms/battles.md, "Setups"; src/studio/file.js). No DOM.
//   setup = { sides, hp, maths, ratio, late: { how, level } }     what a fight is made of, as games/sim/main.js has it
//   tidySetup(x)                  the same put right, or null when there are not two sides in it
//   nameOf(setup)                 'Gravity 3, Dice 3', what it is called
//   setupFile(setup, was, title)  { kind: 'pointella-battle', ..., battle: setup }; title: a name somebody gave it, else it is called what it is
//   checkSetup(setup)             what somebody should look at: [{ how, what, at: { side } or null }]
//   readSetup(text)               { setup, file } or { error }
import { FLEETS } from '../lms/fleets.js';
import { finding, open, wrap } from '../../src/studio/file.js';
import { apart, clean, count, CREWS, HP_FIRST, HP_MAX, MATHS, MAX_SIDES } from './battle.js';
import { LATE } from './late.js';
import { CAP } from './pools.js';

const FIRST = [[0, 'gravity'], [2, 'dice'], [1, 'terran'], [3, 'alien']];
export function tidySetup(x) {
  if (!Array.isArray(x?.sides) || x.sides.length < 2 || x.sides.length > MAX_SIDES || x.sides.some((s) => !s || typeof s !== 'object')) return null;
  const hp = Number(x.hp), level = Number(x.late?.level);
  return { sides: apart(x.sides.map((s, i) => clean(s, { team: FIRST[i][0], ships: FIRST[i][1], flag: 'mix', mix: 'mixed', n: { dart: 1, lance: 1, ward: 1 } }))), hp: hp >= 1 && hp <= HP_MAX ? Math.round(hp) : HP_FIRST, maths: MATHS.includes(x.maths) ? x.maths : MATHS[0],
    ratio: Object.hasOwn(CREWS, x.ratio ?? '') ? x.ratio : 'even', late: { how: Object.hasOwn(LATE, x.late?.how ?? '') ? x.late.how : 'none', level: level >= 0 && level <= CAP ? level : 0 } };
}
export const nameOf = (setup) => setup.sides.map((s) => `${FLEETS[s.ships].name} ${count(s)}`).join(', ');
export const setupFile = (setup, was = {}, title = null) => { const s = tidySetup(setup), name = title || nameOf(s); return wrap('battle', s, { id: was.id ?? name, title: name }, was); };
export const FAR = 3, CROWD = 1200; // choices: so many times as many fleets are no fair fight, and so many in all are slow on a phone
export function checkSetup({ sides }) {
  const n = sides.map(count), most = n.indexOf(Math.max(...n)), all = n.reduce((a, b) => a + b, 0), word = (i) => FLEETS[sides[i].ships].name;
  return [...n.flatMap((k, i) => (n[most] >= k * FAR ? [finding('look', `${word(most)} has ${Math.round(n[most] / k)} times as many fleets as ${word(i)}`, { side: i })] : [])), ...(all >= CROWD ? [finding('look', `${all.toLocaleString('en')} fleets: that is slow on a phone`)] : [])];
}
export function readSetup(text) { const f = open(text, 'battle'); if (f.error) return f; const setup = tidySetup(f.content); return setup ? { setup, file: f.file } : { error: 'There are no two sides in this file' }; }
