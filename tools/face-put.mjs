// Puts faces saved by the Face tool into the repo (docs/characters.md): writes src/chars/cast/models/<id>/face.js.
//   node tools/face-put.mjs <a face's file> [...]     --print: only show it
import { readFileSync, writeFileSync } from 'node:fs';
import { RIGGED } from '../src/chars/cast/rigged.js';
import { readFace } from '../src/chars/face-file.js';
import { tuneText } from '../src/chars/face-tune.js';
const args = process.argv.slice(2), print = args.includes('--print'), files = args.filter((a) => a !== '--print');
if (!files.length) { console.error('usage: node tools/face-put.mjs [--print] <a face\'s file> [...]'); process.exit(1); }
for (const f of files) {
  const { who, tune, error } = readFace(readFileSync(f, 'utf8')); if (error || !who) { console.error(`${f}: ${error ?? 'it does not say whose face it is'}`); process.exit(1); }
  const text = tuneText(RIGGED[who].title, tune); if (print) process.stdout.write(text); else { writeFileSync(new URL(`../src/chars/cast/models/${who}/face.js`, import.meta.url), text); console.log(`${RIGGED[who].title}: src/chars/cast/models/${who}/face.js`); }
}
