// A character's story as something to write and to keep (docs/designer.md, "The story"). No DOM: the page and Node read it.
//   A tale: { core: { who, values, brings, never }, chapters: [{ title, call, lines: [{ text, mood?, by? }] }], again: ['…'] }
//     core      who they are at heart (crew-cores.js); chapters: what they tell, in order (crew-stories.js)
//     call      what Future says before a chapter; again: what she says of one who has been waiting (future-calls.js)
//     mood      of a line; none: the one its words give (talk.js moodOf). by: 'ai' until a person keeps the line or writes on it
//   It stands in the character's file (pointella-character) under `tale`, only when it differs from the game's.
//
//   madeTale(who)            as the game has it now; nobody's story yet: no chapters
//   taleOf(who, file)        the one in the file, else the game's
//   tidyTale(x)              only what a tale can hold
//   sameTale(a, b)           the same words and moods, whoever wrote them
//   withTale(file, who, t)   the file with this tale in it, or without one when it is the game's
//   toDo(who, t)             { record: [{ chapter, line, text, who }], translate: [text] }: what the game needs before it can have it
//   checkTale(who, t)        [finding] (src/studio/file.js); at: { chapter, line? }
//   briefTale(who, t)        what to give an AI, so that its answer can be pasted; readAnswer(text, was) the tale in the answer, new lines marked, or { error }
//   notThis(t, c, i, was)    line i of chapter c, which an AI wrote: as it was before, or gone
import { VOICES, hasVoice } from '../chars/voice.js';
import { LINE_MOODS } from '../chars/voices/moods.js';
import { moodOf } from '../chars/talk.js';
import { finding } from '../studio/file.js';
import { CREW_STORIES } from './crew-stories.js';
import { CREW_CORES } from './crew-cores.js';
import { FUTURE_CALLS } from './future-calls.js';

export const MOODS = ['neutral', 'joy', 'sadness', 'anger', 'surprise', 'fear'];
export const CORE = { who: 'Who they are', values: 'What they value', brings: 'What they want for others', never: 'What they never do' };
export const LIMITS = Object.freeze({ chapters: 12, lines: 16, text: 220, long: 120, title: 40, core: 400, again: 4 });
const words = (x, most = LIMITS.text) => (typeof x === 'string' ? x.replace(/<[^>]*>|[<>]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, most) : ''), list = (x) => (Array.isArray(x) ? x : []);

export function tidyTale(x) {
  const o = x && typeof x === 'object' ? x : {};
  return {
    core: Object.fromEntries(Object.keys(CORE).map((k) => [k, words(o.core?.[k], LIMITS.core)])),
    chapters: list(o.chapters).filter((c) => c && typeof c === 'object').slice(0, LIMITS.chapters).map((c) => ({ title: words(c.title, LIMITS.title), call: words(c.call),
      lines: list(c.lines).map((l) => (typeof l === 'string' ? { text: l } : l)).filter((l) => l && typeof l === 'object').slice(0, LIMITS.lines).map((l) => ({ text: words(l.text), ...(MOODS.includes(l.mood) ? { mood: l.mood } : {}), ...(l.by === 'ai' ? { by: 'ai' } : {}) })) })),
    again: list(o.again).map((t) => words(t)).slice(0, LIMITS.again),
  };
}
export function madeTale(who) {
  const F = FUTURE_CALLS[who];
  return tidyTale({ core: CREW_CORES[who], again: F?.again, chapters: (CREW_STORIES[who] ?? []).map((c, i) => ({ title: c.title, call: F?.calls[i], lines: c.lines.map((text) => ({ text, mood: LINE_MOODS[text] })) })) });
}
const plain = (t) => JSON.stringify({ core: Object.keys(CORE).map((k) => t.core[k].trim()), again: t.again.map((x) => x.trim()).filter(Boolean), chapters: t.chapters.map((c) => [c.title.trim(), c.call.trim(), c.lines.map((l) => [l.text.trim(), l.mood ?? moodOf(l.text)])]) });
export const sameTale = (a, b) => plain(a) === plain(b);
export const taleOf = (who, file) => (file?.tale ? tidyTale(file.tale) : madeTale(who));
export function withTale(file, who, tale) { const { tale: _, ...f } = file ?? {}, t = tidyTale(tale); return sameTale(t, madeTale(who)) && !t.chapters.some((c) => c.lines.some((l) => l.by)) ? f : { ...f, tale: t }; }

const IN_GAME = new Set([...Object.values(CREW_STORIES).flat().flatMap((c) => [c.title, ...c.lines]), ...Object.values(FUTURE_CALLS).flatMap((c) => [...c.calls, ...c.again])]); // these have their languages (tests/check-lists.mjs sees to it)
export function toDo(who, t) {
  const record = [], all = [], say = (id, text, chapter, line) => { const x = text.trim(); if (!x) return; all.push(x); if (!hasVoice(id, x)) record.push({ who: id, text: x, chapter, line }); };
  t.chapters.forEach((c, i) => { if (c.title.trim()) all.push(c.title.trim()); say('future', c.call, i, 'call'); c.lines.forEach((l, k) => say(who, l.text, i, k)); }); t.again.forEach((x, k) => say('future', x, null, k));
  return { record, translate: [...new Set(all)].filter((x) => !IN_GAME.has(x)) };
}
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
export function checkTale(who, t) {
  const out = [], name = (c, i) => (c.title.trim() ? `"${c.title.trim()}"` : `Chapter ${i + 1}`), made = CREW_STORIES[who]?.length ?? 0;
  t.chapters.forEach((c, i) => {
    const at = { chapter: i }; if (!c.title.trim()) out.push(finding('wrong', `Chapter ${i + 1} has no title`, at)); if (!c.lines.some((l) => l.text.trim())) out.push(finding('wrong', `${name(c, i)} has no lines yet`, at));
    else c.lines.forEach((l, k) => { if (!l.text.trim()) out.push(finding('wrong', `Line ${k + 1} of ${name(c, i)} has no words`, { ...at, line: k })); else if (l.text.length > LIMITS.long) out.push(finding('look', `Line ${k + 1} of ${name(c, i)} is long: ${l.text.length} letters, up to ${LIMITS.long} read well`, { ...at, line: k })); });
    if (!c.call.trim()) out.push(finding('wrong', `Future has no word yet before ${name(c, i)}`, at));
  });
  if (t.chapters.length && !t.again.some((x) => x.trim())) out.push(finding('wrong', `Future has no word yet for when ${VOICES[who]?.name ?? 'they'} waits`));
  if (t.chapters.length < made) out.push(finding('look', `The game has ${some(made, 'chapter')}, here are ${t.chapters.length}. Players keep the number they have heard`));
  const { record, translate } = toDo(who, t), need = [record.length && `${some(record.length, 'line')} to record`, translate.length && `${some(translate.length, 'text')} to translate`].filter(Boolean);
  if (need.length) out.push(finding('look', `New for the game: ${need.join(', ')}`, record.length && record[0].chapter !== null ? { chapter: record[0].chapter } : null));
  return out.sort((a, b) => (b.how === 'wrong') - (a.how === 'wrong'));
}

export function briefTale(who, t) {
  const name = VOICES[who]?.name ?? who;
  return `This is the background story of ${name}, one of the crew in our space game. ${name} tells it to the player, who is called Commander, one chapter a day. Suggest better or more lines for it.

How ${name} sounds: ${VOICES[who]?.desc ?? 'not written down yet'}

Our rules:
- Everything fits "core": who they are, what they value, what they want for others, what they never do. Do not change "core".
- Give back the whole JSON below, nothing cut. Leave lines you do not change exactly as they are.
- A chapter: a "title" of at most ${LIMITS.title} letters, five or six "lines" that are spoken aloud, and "call": one sentence by Future, the ship's AI, who tells the player that ${name} wants to talk. She says what she noticed and never the story itself.
- A line: { "text": "...", "mood": one of ${MOODS.join(', ')} }. At most ${LIMITS.long} letters, simple words, one thought. Each chapter but the last ends on something the next one answers.
- "again": what Future says of somebody who has been waiting. She never pushes.
- Names of other companies, games or brands never appear.

${JSON.stringify(tidyTale(t), null, 1)}
`;
}
export function markNew(t, was) { const old = new Map(was.chapters.flatMap((c) => c.lines.map((l) => [l.text.trim(), l]))); return { ...t, chapters: t.chapters.map((c) => ({ ...c, lines: c.lines.map(({ by, ...l }) => { const o = old.get(l.text.trim()); return o ? { ...l, ...(o.by ? { by: o.by } : {}) } : { ...l, by: 'ai' }; }) })) }; }
export function readAnswer(text, was) {
  let x; try { const s = String(text), from = s.indexOf('{'), to = s.lastIndexOf('}'); x = JSON.parse(s.slice(from, to + 1)); } catch { return { error: 'There is no story in it' }; } // an AI likes to put words round it
  const t = x?.tale ?? x; if (!Array.isArray(t?.chapters) || !t.chapters.length) return { error: 'There is no story in it' };
  return { tale: markNew({ ...tidyTale(t), core: was.core }, was) };
}
export function notThis(t, c, i, was) {
  const old = was?.chapters[c]?.lines[i], here = t.chapters[c].lines, back = old && !here.some((l, k) => k !== i && l.text === old.text) && old.text !== here[i].text;
  return { ...t, chapters: t.chapters.map((x, k) => (k !== c ? x : { ...x, lines: back ? here.map((l, n) => (n === i ? old : l)) : here.filter((_, n) => n !== i) })) };
}
