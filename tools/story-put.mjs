// Puts a story written in the Character designer's Story tab into the game (docs/designer.md, "The story"): who they are (src/story/crew-cores.js),
// their chapters (crew-stories.js), what Future says before them (future-calls.js), the mood of each line (src/chars/voices/moods.js) and the
// voice files the app takes along (android/lms/build.gradle.kts). Then it says what is still to do: voices and languages.
//   node tools/story-put.mjs <a character's file> [...]     --check: only say what is wrong or missing, write nothing
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MONSTERS, MONSTER_IDS } from '../games/lms/rules.js';
import { lineKey } from '../src/chars/voice.js';
import { spokenLines } from '../src/chars/voices/lines.js';
import { LINE_MOODS } from '../src/chars/voices/moods.js';
import { moodOf } from '../src/chars/talk.js';
import { CREW_STORIES } from '../src/story/crew-stories.js';
import { FUTURE_CALLS } from '../src/story/future-calls.js';
import { RIGGED } from '../src/chars/cast/rigged.js';
import { CORE, checkTale, madeTale, sameTale, tidyTale, toDo } from '../src/story/tale.js';
import { open } from '../src/studio/file.js';

const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`, key = (id) => (/^[a-z]\w*$/i.test(id) ? id : q(id)), stop = (text) => { throw new Error(text); };
const neat = (t) => ({ core: Object.fromEntries(Object.entries(t.core).map(([k, v]) => [k, v.trim()])), again: t.again.map((x) => x.trim()).filter(Boolean), chapters: t.chapters.map((c) => ({ title: c.title.trim(), call: c.call.trim(), lines: c.lines.map((l) => ({ text: l.text.trim(), mood: l.mood ?? moodOf(l.text) })) })) });

// one character's entry in a list file, in place of what was there, or as the last one
export function putEntry(src, id, body, end) {
  const from = src.indexOf(`\n  ${key(id)}: `); if (from >= 0) { const to = src.indexOf(`\n${end}\n`, from); if (to < 0) stop(`No end of ${id}`); return `${src.slice(0, from)}\n${body}${src.slice(to + end.length + 1)}`; }
  const last = src.indexOf('\n};\n'); if (last < 0) stop('This is no list'); return `${src.slice(0, last)}\n${body}${src.slice(last)}`;
}
export const storyText = (id, t) => `  ${key(id)}: Object.freeze([\n${t.chapters.map((c) => `    { title: ${q(c.title)}, lines: [\n${c.lines.map((l) => `      ${q(l.text)}`).join(',\n')}] },`).join('\n')}\n  ].map(Object.freeze)),`;
export const callText = (id, t) => `  ${key(id)}: Object.freeze({\n    calls: Object.freeze([\n${t.chapters.map((c) => `      ${q(c.call)}`).join(',\n')}]),\n    again: Object.freeze([\n${t.again.map((x) => `      ${q(x)}`).join(',\n')}]),\n  }),`;
export function putCore(src, id, core) { // one line each
  const line = `  ${key(id)}: Object.freeze({ ${Object.keys(CORE).map((k) => `${k}: ${q(core[k])}`).join(', ')} }),`, all = src.split('\n'), i = all.findIndex((l) => l.startsWith(`  ${key(id)}: `));
  if (i >= 0) all[i] = line; else all.splice(all.lastIndexOf('};'), 0, line); return all.join('\n');
}
export function putMoods(src, was, now, others) { // was, now: Map text -> mood; others: what somebody else says too
  const all = src.split('\n'), at = (text) => all.findIndex((l) => l.startsWith(`  ${q(text)}: `)); let last = -1;
  for (const text of was.keys()) { const i = at(text); if (i < 0) continue; if (now.has(text) || others.has(text)) last = i; else { all.splice(i, 1); last = i - 1; } }
  for (const [text, mood] of now) { const i = at(text), line = `  ${q(text)}: ${q(mood)},`; if (i >= 0) { all[i] = line; last = i; } else { if (last < 0) last = all.lastIndexOf('};') - 1; all.splice(++last, 0, line); } }
  return all.join('\n');
}
export function putVoices(src, stories, calls) { // the app's two lists, in the order of the stories
  const block = (file, urls) => { const rows = []; for (let i = 0; i < urls.length; i += 5) rows.push(urls.slice(i, i + 5).map((u) => `"${u}"`).join(', ')); return `include("${file}",\n                ${rows.join(',\n                ')})`; }, url = (id) => (t) => `src/chars/voices/${id}/${lineKey(t)}.ogg`;
  const swap = (s, file, urls) => { const from = s.indexOf(`include("${file}"`), to = s.indexOf('")', from); if (from < 0 || to < 0) stop(`No list for ${file}`); return s.slice(0, from) + block(file, [...new Set(urls)]) + s.slice(to + 2); };
  return swap(swap(src, 'src/story/crew-stories.js', Object.entries(stories).flatMap(([id, C]) => C.flatMap((c) => c.lines.map(url(id))))), 'src/story/future-calls.js', Object.values(calls).flatMap((c) => [...c.calls, ...c.again].map(url('future'))));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) try {
  const args = process.argv.slice(2), only = args.includes('--check'), files = args.filter((a) => !a.startsWith('--')); if (!files.length) stop('usage: node tools/story-put.mjs [--check] <a character\'s file> [...]');
  const at = (f) => new URL(`../${f}`, import.meta.url), F = { core: 'src/story/crew-cores.js', story: 'src/story/crew-stories.js', call: 'src/story/future-calls.js', mood: 'src/chars/voices/moods.js', app: 'android/lms/build.gradle.kts' }, S = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, readFileSync(at(f), 'utf8')]));
  const stories = { ...CREW_STORIES }, calls = { ...FUTURE_CALLS }, bosses = MONSTER_IDS.map((id) => MONSTERS[id].name), next = new Set(); let wrong = 0, put = 0;
  for (const f of files) {
    const r = open(readFileSync(f, 'utf8'), 'character'), who = r.file?.base?.who; if (r.error) stop(`${f}: ${r.error}`); if (!Object.hasOwn(RIGGED, who ?? '')) stop(`${f}: nobody is called "${who}"`); const name = RIGGED[who].title; if (!r.file.tale) { console.log(`${name}: the story is as in the game`); continue; }
    const t = neat(tidyTale(r.file.tale)), was = madeTale(who), found = checkTale(who, t), ai = r.file.tale.chapters?.flatMap((c) => c.lines ?? []).filter((l) => l.by === 'ai').length; for (const x of found) console.log(`${x.how === 'wrong' ? 'WRONG' : 'look '} ${name}: ${x.what}`); if (ai) console.log(`look  ${name}: ${ai} lines are from Claude and nobody kept them yet`);
    if (found.some((x) => x.how === 'wrong') || (!t.chapters.length && was.chapters.length)) { wrong++; console.log(`WRONG ${name}: not put in`); continue; }
    if (sameTale(t, was)) { console.log(`${name}: the story is as in the game`); continue; }
    const before = new Map([...was.chapters.flatMap((c) => c.lines.map((l) => [l.text, l.mood])), ...was.chapters.map((c) => [c.call, null]), ...was.again.map((x) => [x, null])]), moods = new Map([...t.chapters.flatMap((c) => [...c.lines.map((l) => [l.text, l.mood])]), ...[...t.chapters.map((c) => c.call), ...t.again].map((x) => [x, LINE_MOODS[x] ?? moodOf(x)])]);
    const others = new Set(Object.keys(RIGGED).filter((id) => id !== who && id !== 'future').flatMap((id) => spokenLines({ bosses, who: id }))); for (const [id, C] of Object.entries(calls)) if (id !== who) for (const x of [...C.calls, ...C.again]) others.add(x);
    S.core = putCore(S.core, who, t.core); if (t.chapters.length) { S.story = putEntry(S.story, who, storyText(who, t), '  ].map(Object.freeze)),'); S.call = putEntry(S.call, who, callText(who, t), '  }),'); S.mood = putMoods(S.mood, before, moods, others); stories[who] = t.chapters.map((c) => ({ title: c.title, lines: c.lines.map((l) => l.text) })); calls[who] = { calls: t.chapters.map((c) => c.call), again: t.again }; }
    const todo = toDo(who, t); for (const x of todo.record) next.add(x.who); put++; console.log(`${name}: ${t.chapters.length} chapters, ${todo.record.length} lines to record, ${todo.translate.length} texts to translate`);
  }
  if (put && !only) {
    S.app = putVoices(S.app, stories, calls); for (const [k, f] of Object.entries(F)) writeFileSync(at(f), S[k]);
    console.log(`\nNext:\n${[...next].map((id) => `  node src/chars/voices/render.mjs --only ${id} --python … --model …     its voices and mouth shapes (docs/voices.md)`).join('\n')}${next.size ? '\n' : ''}  node tests/texts.mjs     the titles and lines each language still needs\n  tests/test-lms-crew.html says what is missing`);
  }
  if (wrong) process.exit(1);
} catch (e) { console.error(e.message); process.exit(1); }
