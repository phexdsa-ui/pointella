// The sky of a system saved in the System designer, for the players (docs/system-designer.md, "The space behind it"): only the sky, nothing else of the file.
//
//   node tools/studio/put-sky.mjs <file.json> [...]    writes it into games/lms/own-skies.js; the same system again takes the newer one
//   node tools/studio/put-sky.mjs --out <file.json>    the system gets the game's own again
//   PUT_SKY_TO=<file>                                  writes there instead (tests/tools-test.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { buildGalaxy } from '../../games/lms/galaxy.js';
import { OWN_SKIES } from '../../games/lms/own-skies.js';
import { SKIES, tidySky } from '../../games/lms/system-looks.js';
import { open } from '../../src/studio/file.js';

const args = process.argv.slice(2), out = args[0] === '--out', files = out ? args.slice(1) : args, stop = (text) => { console.error(text); process.exit(2); }, all = { ...OWN_SKIES };
if (!files.length) stop('Which file? node tools/studio/put-sky.mjs <file.json>');
for (const path of files) {
  const r = open(readFileSync(path, 'utf8'), 'system'); if (r.error) stop(`${path}: ${r.error}`); const sky = tidySky(r.content.sky), b = r.file.base ?? {}, seed = b.systemSeed ?? buildGalaxy(b.seed ?? 1).systems[b.system]?.seed;
  if (!sky) stop(`${path}: there is no sky in this system`); if (!Number.isInteger(seed)) stop(`${path}: it says no system of the galaxy`);
  if (out) delete all[seed]; else all[seed] = sky; console.log(`${r.file.title}: ${out ? 'the game\'s own again' : SKIES[sky.kind]}`);
}
const to = new URL('../../games/lms/own-skies.js', import.meta.url), head = readFileSync(to, 'utf8').split('export ')[0];
writeFileSync(process.env.PUT_SKY_TO ?? to, `${head}export const OWN_SKIES = Object.freeze({\n${Object.entries(all).map(([seed, sky]) => `  ${seed}: Object.freeze({ ${Object.entries(sky).map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`).join(', ')} }),\n`).join('')}});\n`);
