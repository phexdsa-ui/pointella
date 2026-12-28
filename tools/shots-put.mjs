// Gives everybody the camera samples of a file (docs/lms/battles.md, "Camera samples"): writes them as SAVED into games/lms/shots.js.
//   node tools/shots-put.mjs <the file, or the text Copy gives> [--add]     --add: beside those that are there
import { readFileSync, writeFileSync } from 'node:fs';
import { SAVED } from '../games/lms/shots.js';
import { added, readShots } from '../games/sim/shots-file.js';
const args = process.argv.slice(2), file = args.find((a) => a !== '--add'); if (!file) { console.error('usage: node tools/shots-put.mjs <file> [--add]'); process.exit(1); }
const got = readShots(readFileSync(file, 'utf8')); if (got.error) { console.error(`${file}: ${got.error}`); process.exit(1); }
const list = added(args.includes('--add') ? SAVED : [], got.list), at = new URL('../games/lms/shots.js', import.meta.url), text = readFileSync(at, 'utf8'), line = /^export const SAVED = Object\.freeze\(\[[\s\S]*?\]\);$/m;
if (!line.test(text)) { console.error('games/lms/shots.js: SAVED is not where it was'); process.exit(1); }
writeFileSync(at, text.replace(line, () => `export const SAVED = Object.freeze([\n${list.map((q) => `  ${JSON.stringify(q)},\n`).join('')}]);`)); console.log(`${list.length} samples: games/lms/shots.js`);
