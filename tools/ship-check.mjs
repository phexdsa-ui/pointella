// Looks over ships saved by the Ship designer (docs/ship-designer.md, "The check") and prints what someone should look at.
//   node tools/ship-check.mjs --brief             the form of a ship, the limits, every part with its spots, for an AI that is to change one
//   node tools/ship-check.mjs <a ship's file> [...]     ends with 1 when a file can't be read, 2 when there is something to look at
import { readFileSync } from 'node:fs';
import { checkShip } from '../src/ships/parts/check.js';
import { readShip } from '../src/ships/parts/file.js';
import { KINDS, LIMITS, PARTS, WEAPON_IDS, spotsFor } from '../src/ships/parts/parts.js';
import { AREAS } from '../src/ships/parts/paint.js';
const files = process.argv.slice(2); let end = files.length ? 0 : 1;
if (files[0] === '--brief') { brief(); process.exit(0); }
 if (end) console.error('usage: node tools/ship-check.mjs <a ship\'s file> [...]');
for (const f of files) {
  const { ship, error } = readShip(readFileSync(f, 'utf8')); if (error) { console.log(`${f}: ${error}`); end = 1; continue; }
  const found = checkShip(ship); console.log(`${ship.title}: ${ship.parts.length} parts, ${found.length ? `${found.length} to look at` : 'all clear'}`); for (const x of found) console.log(`  part ${x.at.part + 1}: ${x.what}`); if (found.length && !end) end = 2;
}
process.exit(end);

function brief() {
  console.log(`A ship's file: { kind: 'pointella-ship', form, id, title, story, base, ship: { weapon, paint, parts } }
weapon: ${WEAPON_IDS.join(', ')}. paint: a colour like #8899aa for any of ${AREAS.join(', ')}, one for the whole ship; left out: as it is.
parts: a list of at most ${LIMITS.parts}. The first is a hull. Every other one sits on an earlier one: { part, to: its place in the list (from 0), on: a free spot of that part }.
  mirror: true   on both sides, with all it carries; on is then the right one of the two spots
  size ${LIMITS.size.join(' to ')} (this and all it carries), stretch [wide, high, long] ${LIMITS.stretch.join(' to ')} (this alone), turn [nod, swing, roll] in degrees, out ${LIMITS.out.join(' to ')} (off its spot)
  story: what people should know about it; by: 'ai' on what you put in. At most ${LIMITS.deep} deep. A spot holds one part. What breaks a rule is left out when the file is opened, with all that sits on it.
Looks only: no part changes how a ship fights, the weapon does.`);
  for (const [kind, title] of Object.entries(KINDS)) { console.log(title); for (const [id, P] of Object.entries(PARTS)) if (P.kind === kind) { const spots = spotsFor(id, 'gun'); console.log(`  ${id}: ${P.about}.${P.group === 'round' ? ` It goes on: 'middle' of a hull${PARTS.gun.around ? ', a gun or a spike' : ''}.` : ''} Spots: ${spots.join(', ') || 'none'}`); } }
}
