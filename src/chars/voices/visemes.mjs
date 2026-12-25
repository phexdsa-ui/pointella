// Gives every recorded line its mouth shapes (docs/voices.md, "Mouth shapes"): finds when each sound of
// the line is said in its file (visemes.py) and writes voices/<character>/mouth.json:
//   { "<line key>": ["<key of the recording>", "<shapes>"] }     (read by ../visemes.js)
// A line fixed by hand (a third part, "hand": fix-mouth.mjs) is kept, with --again too, until its recording changes.
// Run it after render.mjs. Only lines whose recording is new or changed are done again (--again: all).
//   node src/chars/voices/visemes.mjs --model <folder> --python <python> [--only <character>] [--again]
// Setup (outside the repo): python -m venv v && v/bin/pip install torch transformers phonemizer espeakng-loader numpy;
// config.json, vocab.json and pytorch_model.bin from huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft; ffmpeg.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VOICES, lineKey } from '../voice.js';
import { fileKey } from '../visemes.js';
import { HAND, keepsEntry } from '../lip-edit.js';
import { spokenLines } from './lines.js';
import { MONSTERS, MONSTER_IDS } from '../../../games/lms/rules.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const model = arg('--model'), python = arg('--python', 'python3'), only = arg('--only'), again = process.argv.includes('--again');
if (!model) { console.error('--model <dir> missing'); process.exit(1); }

const bosses = MONSTER_IDS.map((id) => MONSTERS[id].name);
const job = [], mouths = {};
for (const [id, V] of Object.entries(VOICES)) {
  if (only && id !== only) continue;
  const dir = path.join(here, id), file = path.join(dir, 'mouth.json'), texts = new Map(spokenLines({ bosses, who: id }).map((t) => [lineKey(t), t]));
  if (!fs.existsSync(dir)) continue;
  const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, M = mouths[id] = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.ogg')).sort()) {
    const key = f.slice(0, -4), ogg = path.join(dir, f), made = fileKey(fs.readFileSync(ogg));
    if (!texts.has(key)) continue; // no longer said
    if (keepsEntry(old[key], made, again)) { M[key] = old[key]; continue; }
    if (old[key]?.[2] === HAND) console.warn(`${id}/${key}: recorded again, so its shapes fixed by hand are made anew: "${texts.get(key)}"`);
    M[key] = [made, '']; job.push({ id, key, file: ogg, text: texts.get(key), lang: V.lang ?? 'en-us' });
  }
}
console.log(`${job.length} lines to do`);
if (job.length) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'visemes-')), out = path.join(tmp, 'out.json');
  fs.writeFileSync(path.join(tmp, 'job.json'), JSON.stringify(job));
  execFileSync(python, ['-I', path.join(here, 'visemes.py'), path.resolve(model), path.join(tmp, 'job.json'), out], { stdio: 'inherit' });
  const got = JSON.parse(fs.readFileSync(out, 'utf8'));
  for (const it of job) if (got[it.file]) mouths[it.id][it.key][1] = got[it.file]; else delete mouths[it.id][it.key];
  fs.rmSync(tmp, { recursive: true, force: true });
}
for (const [id, M] of Object.entries(mouths)) {
  fs.writeFileSync(path.join(here, id, 'mouth.json'), `{\n${Object.entries(M).map(([k, v]) => `"${k}":${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  console.log(id, Object.keys(M).length);
}
