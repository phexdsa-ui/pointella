// Puts the fixes saved in the Lip tool (games/lips.html) into the characters' mouth.json (docs/voices.md, "Fixed by hand").
//   node src/chars/voices/fix-mouth.mjs <file> [<file> ...]
// A line that was recorded again since, or is not as long as its recording's shapes, is left out and named.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VOICES } from '../voice.js';
import { fileKey } from '../visemes.js';
import { putFixes } from '../lip-edit.js';

const here = path.dirname(fileURLToPath(import.meta.url)), files = process.argv.slice(2);
if (!files.length) { console.error('which file? (Save in the Lip tool makes it)'); process.exit(1); }
for (const f of files) {
  const fix = JSON.parse(fs.readFileSync(f, 'utf8')), { who } = fix;
  if (!Object.hasOwn(VOICES, who)) { console.error(`${f}: no character ${who}`); process.exitCode = 1; continue; }
  const file = path.join(here, who, 'mouth.json');
  const recordingOf = (key) => { const ogg = path.join(here, who, `${key}.ogg`); return /^[0-9a-f]{8}$/.test(key) && fs.existsSync(ogg) ? fileKey(fs.readFileSync(ogg)) : null; };
  const { mouth, done, wrong } = putFixes(JSON.parse(fs.readFileSync(file, 'utf8')), fix, recordingOf);
  if (done.length) fs.writeFileSync(file, `{\n${Object.entries(mouth).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log(`${who}: ${done.length} lines fixed`);
  for (const w of wrong) { console.error(`  left out: ${w}`); process.exitCode = 1; }
}
