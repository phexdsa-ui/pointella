// Fights a setup of the battle simulator many times and says who wins how often (docs/lms/battles.md, "Many fights").
//   node tools/battle-many.mjs <a setup's file> [fights, 200 unless said] [first seed]
import { readFileSync } from 'node:fs';
import { FLEETS } from '../games/lms/fleets.js';
import { createMany } from '../games/sim/many.js';
import { readSetup } from '../games/sim/sim-file.js';
const [file, fights = '200', seed = '1'] = process.argv.slice(2); if (!file) { console.error('usage: node tools/battle-many.mjs <a setup\'s file> [fights] [first seed]'); process.exit(1); }
const { setup, error } = readSetup(readFileSync(file, 'utf8')); if (error) { console.error(`${file}: ${error}`); process.exit(1); }
const m = createMany(setup, { fights: Math.max(1, Number(fights) || 200), seed: Number(seed) || 1 }), pc = (v) => `${Math.round(v * 100)}%`; while (!m.step(1000));
const r = m.sum(); console.log(`${r.fights} fights, ${Math.round(r.seconds)} s each on average, ${r.draws} without a winner: ${{ even: 'even', few: 'too few to tell', uneven: 'not even' }[r.word]}`);
r.sides.forEach((s, i) => console.log(`${FLEETS[setup.sides[i].ships].name}: wins ${pc(s.share)} (${pc(s.low)} to ${pc(s.high)}), keeps ${pc(s.left)} of its ships`));
