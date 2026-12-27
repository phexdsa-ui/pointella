// What is wrong with a station's interior, as the Interior designer's Check shows it (docs/interior-designer.md). For an AI that made one, or a test.
//   node tools/station/check.mjs <file.json>     a line for each finding; exit code 1 when something is wrong
//   node tools/station/check.mjs --things        what can stand in a room: its id, the floor it takes, what it is
//   node tools/station/check.mjs --home          the interior Home as a file, to start from
import { readFileSync } from 'node:fs';
import { open, wrap, write } from '../../src/studio/file.js';
import { PARTS } from '../../src/station/parts.js';
import { ROOMS, checkInterior, tidyInterior } from '../../src/station/rooms.js';
import { INTERIORS } from '../../src/station/interiors.js';

const what = process.argv[2];
if (!what) { console.error('Usage: node tools/station/check.mjs <file.json> | --things | --home'); process.exit(2); }
if (what === '--things') { for (const [id, P] of Object.entries(PARTS)) console.log(`${id.padEnd(10)} ${(typeof P.foot === 'number' ? `circle, radius ${P.foot}` : `box ${P.foot.join(' x ')}`).padEnd(20)} ${(P.on ?? 'floor').padEnd(6)} ${P.title}: ${P.about}`); for (const [id, R] of Object.entries(ROOMS)) console.log(`room ${id}: ${R.title}, ${R.reach} from its middle to a wall, door at x = -${R.reach}`); process.exit(0); }
if (what === '--home') { process.stdout.write(write(wrap('interior', tidyInterior(INTERIORS.home.interior), { id: 'home', title: 'Home', base: { from: 'home' } }))); process.exit(0); }
const f = open(readFileSync(what, 'utf8'), 'interior'), it = f.error ? null : tidyInterior(f.content);
if (!it) { console.error(f.error ?? 'There is nothing in this file'); process.exit(1); }
const had = Object.values(f.content.rooms ?? {}).reduce((s, r) => s + (r?.items?.length ?? 0), 0), has = Object.values(it.rooms).reduce((s, r) => s + r.items.length, 0), all = checkInterior(it);
if (had !== has) console.log(`wrong  ${had - has} things can't be: an unknown part or room, or too many in one room`);
for (const x of all) console.log(`${x.how.padEnd(6)} ${x.at.room}${x.at.i === null ? '' : ` ${x.at.i}`}: ${x.what}`);
console.log(`${f.file.title}: ${has} things, ${all.length ? `${all.length} to look at` : 'all is well'}`); process.exit(had !== has || all.some((x) => x.how === 'wrong') ? 1 : 0);
