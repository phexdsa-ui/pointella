// What is wrong with a face of the Face tool, in words (docs/characters.md, "The Face tool"). Whether a point is in the right place only the picture shows.
//
//   node tools/studio/check-face.mjs <file.json>     do its points fit together, are its numbers possible; exit code 1 when something is wrong
//   node tools/studio/check-face.mjs --brief         the form of a face, what each mood is for everyone, and what each number may be
import { readFileSync } from 'node:fs';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { MOODS, MOOD_PARTS, marksProblems } from '../../src/chars/face-tune.js';
import { readFace } from '../../src/chars/face-file.js';
import { PRESETS } from '../../src/plugins/presets.js';

const [path] = process.argv.slice(2), stop = (text) => { console.error(text); process.exit(2); }, LIMIT = { strength: [0, 1.6], ...Object.fromEntries(MOOD_PARTS.map(([k, , a, b]) => [k, [a, b]])) };
if (!path) stop('Which file? node tools/studio/check-face.mjs <file.json>, or --brief');
if (path === '--brief') {
  console.log(`A face (base.who: ${Object.keys(RIGGED).filter((id) => RIGGED[id].texture && RIGGED[id].tune).map((id) => `${id} ${RIGGED[id].title}`).join(', ')}):
face.marks: where it is on the model, counted from the nose, x to the right in the picture, y up. The person sets these by eye; change them only when asked.
  seamLine [[x, y] ...] the lips' line from left to right; eyes [[inner x, inner y, outer x, outer y, upper lid y, lower lid y]] one for both or two; chin, eye, brow: heights; jawWidth; depth; chinFade; lidSkin
face.moods.<mood>: { strength, <part> }: strength times what everyone has, a part in place of everyone's. What is left out is as for everyone. Parts and their range:
  ${Object.entries(LIMIT).map(([k, [a, b]]) => `${k} ${a} to ${b}`).join(', ')}
face.talk: { jaw, lips }, 1 as everyone, 0 to 1.8: how far it opens in talk.
For everyone:\n${MOODS.map((m) => `  ${m}: ${Object.entries(PRESETS[m].params).map(([k, v]) => `${k} ${v}`).join(', ') || 'at rest'}`).join('\n')}`);
} else {
  const text = readFileSync(path, 'utf8'), r = readFace(text); if (r.error) stop(r.error); const wrong = marksProblems(r.tune.marks).map((x) => `These points do not fit together: ${x}`); let given = null; try { given = JSON.parse(text).face; } catch { given = r.tune; } // a face.js is read, never run
  for (const [m, T] of Object.entries(given?.moods ?? {})) { if (!MOODS.includes(m)) { wrong.push(`There is no mood "${m}"`); continue; } for (const [k, v] of Object.entries(T ?? {})) { const L = Object.hasOwn(LIMIT, k) && LIMIT[k]; if (!L) wrong.push(`${m}: there is no part "${k}"`); else if (!(v >= L[0] && v <= L[1])) wrong.push(`${m}: ${k} is ${v}, it goes from ${L[0]} to ${L[1]}`); } }
  for (const [k, v] of Object.entries(given?.talk ?? {})) if (!['jaw', 'lips'].includes(k)) wrong.push(`talk: there is no "${k}"`); else if (!(v >= 0 && v <= 1.8)) wrong.push(`talk: ${k} is ${v}, it goes from 0 to 1.8`);
  console.log(`${r.file?.title ?? r.who ?? 'A face'}: ${Object.keys(r.tune.moods ?? {}).length} moods of its own`); for (const w of wrong) console.log(`WRONG ${w}`); if (!wrong.length) console.log('all good. Whether a point is in the right place only the picture shows'); process.exit(wrong.length ? 1 : 0);
}
