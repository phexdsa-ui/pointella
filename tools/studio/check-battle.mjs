// What somebody should look at in a battle of the simulator, and how even it is (docs/lms/battles.md, docs/studio.md):
//
//   node tools/studio/check-battle.mjs <file.json> [fights, 60 unless said; 0: none]   what the studio's check shows; exit code 1 when it is no battle
//   node tools/studio/check-battle.mjs --brief                                         what a side can be, and the limits
import { readFileSync } from 'node:fs';
import { FLAGS, TEAMS } from '../../games/lms/rules.js';
import { FLEET_ABOUT, FLEETS, TEAM_FLEETS } from '../../games/lms/fleets.js';
import { CREWS, HP_MAX, MATHS, MAX_N, MAX_SIDES, MIXES, shipsOf } from '../../games/sim/battle.js';
import { LATE } from '../../games/sim/late.js';
import { createMany } from '../../games/sim/many.js';
import { checkSetup, readSetup } from '../../games/sim/sim-file.js';

const [path, fights = '60'] = process.argv.slice(2);
if (!path) { console.error('Which file? node tools/studio/check-battle.mjs <file.json>'); process.exit(2); }
if (path === '--brief') {
  console.log(`battle.sides: 2 to ${MAX_SIDES}, each another team (colour); the first is the person's. A side is { team, ships, flag, mix, n: { dart, lance, ward }, whole }`);
  for (const t of TEAMS) console.log(`team ${t.id} ${t.name}: ${TEAM_FLEETS[t.id].map((f) => `${f} (${FLEET_ABOUT[f]})`).join('; ')}`);
  console.log(`Ships are looks only, all fleets are equally strong. n: fleets of each type, 1 to ${MAX_N} in all, spread by mix: ${MIXES.map((m) => m.id).join(', ')}. Darts beat Lances, Lances beat Wards, Wards beat Darts.`);
  console.log('flag: mix (all five in turn), or one for all:'); for (const f of Object.values(FLAGS)) console.log(`  ${f.id}: ${f.name}. ${f.about}`);
  console.log(`whole: true flies all three fleets of the colour. hp: 1 to ${HP_MAX}. ratio: ${Object.keys(CREWS).join(', ')}. maths: ${MATHS.join(', ')}. late: { how: ${Object.keys(LATE).join(', ')}, level: 0 to 0.5 }`); process.exit(0);
}
const r = readSetup(readFileSync(path, 'utf8')); if (r.error) { console.error(r.error); process.exit(1); }
const { setup } = r, found = checkSetup(setup); console.log(`${r.file.title}: ${setup.sides.map((s) => `${FLEETS[s.ships].name} ${shipsOf(s, setup.ratio)} ships`).join(', ')}`);
for (const f of found) console.log(`look  ${f.what}`); if (!found.length) console.log('all good');
if (+fights > 0) { const m = createMany(setup, { fights: +fights }), end = Date.now() + 60000; while (!m.step(500) && Date.now() < end); const s = m.sum(); console.log(`${s.fights} fights: ${{ even: 'even', few: 'too few to tell', uneven: 'not even' }[s.word] ?? 'none ended in time'}; ${s.sides.map((x, i) => `${FLEETS[setup.sides[i].ships].name} wins ${Math.round(x.share * 100)}%`).join(', ')}`); }
