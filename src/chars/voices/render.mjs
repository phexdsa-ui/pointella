// Gives the characters their voices (docs/voices.md): speaks every line (lines.js) in every
// character's voice (VOICES in ../voice.js) with Kokoro, a free, open speech model (Apache-2.0),
// and keeps each as a small Ogg Opus file in voices/<character>/<key>.ogg, then writes index.js
// (which lines have a file). Lines already there are kept; files of lines no longer said go.
//   node src/chars/voices/render.mjs --model <dir with kokoro-v1.0.onnx, voices-v1.0.bin> --python <python>
//     [--only <character>] [--again]  (--again: speak them all once more, after a voice change)
// Setup (outside the repo): python -m venv v && v/bin/pip install kokoro-onnx soundfile; the two
// model files from github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0). ffmpeg with libopus.
// Then run visemes.mjs: the mouth shapes of the new recordings.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VOICES, lineKey } from '../voice.js';
import { spokenLines } from './lines.js';
import { MONSTERS, MONSTER_IDS } from '../../../games/lms/rules.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const model = arg('--model'), python = arg('--python', 'python3'), only = arg('--only'), again = process.argv.includes('--again');
if (!model) { console.error('--model <dir> missing'); process.exit(1); }

const lines = spokenLines({ bosses: MONSTER_IDS.map((id) => MONSTERS[id].name) });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voices-'));
const job = [];
for (const [id, V] of Object.entries(VOICES)) {
  if (only && id !== only) continue;
  const dir = path.join(here, id); fs.mkdirSync(dir, { recursive: true });
  const want = new Set(lines.map(lineKey));
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.ogg') && !want.has(f.slice(0, -4))) fs.rmSync(path.join(dir, f));
  for (const text of lines) {
    const key = lineKey(text);
    if (!again && fs.existsSync(path.join(dir, `${key}.ogg`))) continue;
    job.push({ voice: V.voice, speed: V.speed, lang: V.lang, text, file: `${id}__${key}` });
  }
}
console.log(`${lines.length} lines, ${job.length} to speak`);
if (job.length) {
  fs.writeFileSync(path.join(tmp, 'job.json'), JSON.stringify(job));
  execFileSync(python, ['-I', path.join(here, 'kokoro.py'), path.resolve(model), path.join(tmp, 'job.json'), tmp], { stdio: 'inherit' });
  for (const it of job) {
    const [id, key] = it.file.split('__');
    // mono Opus, 20 kbit/s, the silence at both ends cut down to a little
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, `${it.file}.wav`),
      '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,adelay=40,apad=pad_dur=0.12',
      '-ac', '1', '-c:a', 'libopus', '-b:a', '20k', '-application', 'voip', path.join(here, id, `${key}.ogg`)]);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });

// index.js: the lines each character has a file for
const index = {};
for (const id of Object.keys(VOICES)) {
  const dir = path.join(here, id);
  index[id] = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.ogg')).map((f) => f.slice(0, -4)).sort() : [];
}
fs.writeFileSync(path.join(here, 'index.js'), `// Written by render.mjs (docs/voices.md): the lines (lineKey) each character has a voice file for. Do not edit.\nexport const VOICED = {\n${Object.entries(index).map(([id, keys]) => `  '${id}': '${keys.join(' ')}',`).join('\n')}\n};\n`);
console.log(Object.entries(index).map(([id, k]) => `${id} ${k.length}`).join(', '));
