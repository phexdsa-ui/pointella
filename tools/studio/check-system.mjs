// What is wrong with a star system shaped in the System designer, in words (docs/system-designer.md):
//
//   node tools/studio/check-system.mjs <file.json>            what the page's Check shows; exit code 1 when something is wrong
//   node tools/studio/check-system.mjs <file.json> --brief    the rules, the limits and the form of a system, for an AI that is to change it
import { readFileSync } from 'node:fs';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { briefFor, checkSystem, tidySystem } from '../../games/lms/system-design.js';
import { open } from '../../src/studio/file.js';

const [path, what] = process.argv.slice(2), stop = (text) => { console.error(text); process.exit(2); };
if (!path) stop('Which file? node tools/studio/check-system.mjs <file.json>');
const r = open(readFileSync(path, 'utf8'), 'system'); if (r.error) stop(r.error); const d = tidySystem(r.content); if (!d) stop('There is no star system in this file');
const { seed = 1, system } = r.file.base ?? {}, s = { ...(buildGalaxy(seed).systems[system] ?? {}), name: r.file.title, story: r.file.story ?? '' }; // one that was added to a galaxy is checked as on a gate side
if (what === '--brief') console.log(briefFor(d, s, '', s.story));
else { const found = checkSystem(d, s); console.log(`${r.file.title}: ${d.planets.length} planets, ${d.belts.length} belts, ${d.things.length} things`); for (const f of found) console.log(`${f.how === 'wrong' ? 'WRONG' : 'look '} ${f.what}${f.at && f.at !== 'system' ? ` (${f.at})` : ''}`); if (!found.length) console.log('all good'); process.exit(found.some((f) => f.how === 'wrong') ? 1 : 0); }
