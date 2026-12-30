// What is wrong with a scene of the scene editor, in words (docs/story-scene.md, "The editor"):
//
//   node tools/studio/check-scene.mjs <file.json>            what the page's check shows; exit code 1 when something is wrong
//   node tools/studio/check-scene.mjs <file.json> --brief    who the two are, how they sound, our rules for a line, and the file
import { readFileSync } from 'node:fs';
import { MONSTERS, MONSTER_IDS } from '../../games/lms/rules.js';
import { briefFor, checkScene, readScene } from '../../src/story/script.js';

const [path, what] = process.argv.slice(2), stop = (text) => { console.error(text); process.exit(2); };
if (!path) stop('Which file? node tools/studio/check-scene.mjs <file.json>');
const r = readScene(readFileSync(path, 'utf8'), { bosses: MONSTER_IDS.map((id) => ({ id, name: MONSTERS[id].name })) }); if (r.error) stop(r.error);
if (what === '--brief') console.log(briefFor({ ...r.file, scene: r.scene }));
else { const found = checkScene(r.scene); console.log(`${r.file.title}: ${r.scene.lines.length} lines, ${r.scene.ships.length} ships`); for (const f of found) console.log(`${f.how === 'wrong' ? 'WRONG' : 'look '} ${f.what}${f.at?.line !== undefined ? ` (line ${f.at.line + 1})` : ''}`); if (!found.length) console.log('all good'); process.exit(found.some((f) => f.how === 'wrong') ? 1 : 0); }
