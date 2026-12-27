// Looks over ships saved by the Ship designer (docs/ship-designer.md, "The check") and prints what someone should look at.
//   node tools/ship-check.mjs <a ship's file> [...]     ends with 1 when a file can't be read, 2 when there is something to look at
import { readFileSync } from 'node:fs';
import { checkShip } from '../src/ships/parts/check.js';
import { readShip } from '../src/ships/parts/file.js';
const files = process.argv.slice(2); let end = files.length ? 0 : 1; if (end) console.error('usage: node tools/ship-check.mjs <a ship\'s file> [...]');
for (const f of files) {
  const { ship, error } = readShip(readFileSync(f, 'utf8')); if (error) { console.log(`${f}: ${error}`); end = 1; continue; }
  const found = checkShip(ship); console.log(`${ship.title}: ${ship.parts.length} parts, ${found.length ? `${found.length} to look at` : 'all clear'}`); for (const x of found) console.log(`  part ${x.at.part + 1}: ${x.what}`); if (found.length && !end) end = 2;
}
process.exit(end);
