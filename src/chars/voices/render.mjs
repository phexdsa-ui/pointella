// Gives the characters their voices (docs/voices.md): speaks every line (lines.js) in every
// character's voice (VOICES in ../voice.js) and the line's mood (moodOf in ../talk.js) with Qwen3-TTS,
// a free, open speech model (Apache-2.0), through qwen.py: one acted take a mood a character
// (voices/<character>/takes/<mood>.ogg, kept: new lines are said from the same takes), then each line
// as a small Ogg Opus file in voices/<character>/<key>.ogg. Writes index.js (which lines have a
// file). Lines already there are kept; files of lines no longer said go.
//   node src/chars/voices/render.mjs --python <python> --model <wav2vec2 folder> [--only <character>] [--again] [--new-takes]
//     [--set tour|rest]  only the talking frame's and Play all's lines (TALK_LINES), or only the others
//     --again: speak the lines once more (after a description or take change); --new-takes: design the takes again too
// Setup (outside the repo): python -m venv v && v/bin/pip install torch qwen-tts soundfile; ffmpeg with libopus.
// The models (about 9 GB) come from huggingface.co (Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign and -Base).
// Then it runs visemes.mjs (--model, same --python): every new recording gets its mouth shapes in the same
// run (Phex: "creating a shapes file is mandatory in our pipeline"; tests/check-lists.mjs fails on a voice file
// without them). Setup for that: visemes.mjs's header.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VOICES, lineKey } from '../voice.js';
import { moodOf, TALK_LINES } from '../talk.js';
import { spokenLines } from './lines.js';
import { MONSTERS, MONSTER_IDS } from '../../../games/lms/rules.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const python = arg('--python', 'python3'), model = arg('--model'), only = arg('--only'), set = arg('--set'), again = process.argv.includes('--again'), newTakes = process.argv.includes('--new-takes');

if (!model) { console.error('--model <folder> missing: the wav2vec2 model visemes.mjs makes the mouth shapes with (docs/voices.md)'); process.exit(1); }

const lines = spokenLines({ bosses: MONSTER_IDS.map((id) => MONSTERS[id].name) });
const want = new Set(lines.map(lineKey));
const inSet = (text) => !set || (set === 'tour') === TALK_LINES.includes(text); // the lines this run speaks
const characters = [];
for (const [id, V] of Object.entries(VOICES)) {
  if (only && id !== only) continue;
  const dir = path.join(here, id), takes = path.join(dir, 'takes');
  fs.mkdirSync(dir, { recursive: true });
  if (newTakes) fs.rmSync(takes, { recursive: true, force: true });
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.ogg') && (!want.has(f.slice(0, -4)) || ((again || newTakes) && lines.some((t) => lineKey(t) === f.slice(0, -4) && inSet(t))))) fs.rmSync(path.join(dir, f));
  const todo = lines.filter((text) => inSet(text) && !fs.existsSync(path.join(dir, `${lineKey(text)}.ogg`))).map((text) => ({ text, mood: moodOf(text), file: lineKey(text) }));
  characters.push({ id, desc: V.desc, takes, out: dir, lines: todo });
}
console.log(`${lines.length} lines, ${characters.reduce((n, c) => n + c.lines.length, 0)} to speak`);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voices-'));
fs.writeFileSync(path.join(tmp, 'job.json'), JSON.stringify({ characters }));
try { execFileSync(python, ['-I', path.join(here, 'qwen.py'), path.join(tmp, 'job.json')], { stdio: 'inherit' }); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// index.js: the lines each character has a file for
const index = {};
for (const id of Object.keys(VOICES)) {
  const dir = path.join(here, id);
  index[id] = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.ogg')).map((f) => f.slice(0, -4)).sort() : [];
}
fs.writeFileSync(path.join(here, 'index.js'), `// Written by render.mjs (docs/voices.md): the lines (lineKey) each character has a voice file for. Do not edit.\nexport const VOICED = {\n${Object.entries(index).map(([id, keys]) => `  '${id}': '${keys.join(' ')}',`).join('\n')}\n};\n`);
console.log(Object.entries(index).map(([id, k]) => `${id} ${k.length}`).join(', '));

// The mouth shapes of every new recording, in the same run
execFileSync(process.execPath, [path.join(here, 'visemes.mjs'), '--model', model, '--python', python, ...(only ? ['--only', only] : [])], { stdio: 'inherit' });
