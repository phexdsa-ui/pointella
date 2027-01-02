// A scene's lines taken from the characters' stories (docs/story-scene.md, "Chapters in a scene"). No DOM.
//   A line that came from a chapter has `from: { who, chapter, line, text }` (counted from 0; text: as it was taken). It counts only while who says
//   it is still `who` and the words are still those: a line somebody wrote on is the scene's own (script.js tidyScene drops `from`).
//   `tale(who)` is the character's story as it is now (tale.js taleOf).
//
//   linkOf(S, l, tale)        null: the scene's own; else { who, chapter, line, title, now }: now: the chapter's line as it is today, null when it is gone
//   isNews(l, link)           the chapter says it differently by now
//   chapterIn(S, who, c, tale)   { all, in, news: [index in S.lines], left: [line of the chapter] } of chapter c
//   borrow(S, who, c, ks, tale)  S.lines with the chapter's lines ks put in at the end (in a battle story each with its second), or { error }
//   renew(S, ks, tale)        S.lines with the chapter's new words in lines ks
//   newsOf(S, tale)           [finding]: the lines whose chapter has new words
import { RIGGED } from '../chars/cast/rigged.js';
import { finding } from '../studio/file.js';
import { LIMITS, sidesOf } from './script.js';

const texts = (c) => c?.lines.map((l) => l.text.trim()) ?? [];
export function linkOf(S, l, tale) {
  const f = l.from; if (!f || f.who !== S[l.side] || f.text !== l.text) return null; const C = tale(f.who).chapters, here = texts(C[f.chapter]), out = (chapter, line) => ({ who: f.who, chapter, line, title: C[chapter].title, now: C[chapter].lines[line] });
  if (here[f.line] === f.text) return out(f.chapter, f.line); // where it was; else the same words elsewhere: lines and chapters move
  const k = here.indexOf(f.text); if (k >= 0) return out(f.chapter, k); for (let c = 0; c < C.length; c++) { const i = texts(C[c]).indexOf(f.text); if (i >= 0) return out(c, i); }
  const taken = S.lines.some((x) => x !== l && x.from?.who === f.who && x.text === here[f.line]); // the line in its place is another one the scene has: its own is gone
  return here[f.line] && !taken ? out(f.chapter, f.line) : { who: f.who, chapter: f.chapter, line: f.line, title: C[f.chapter]?.title ?? '', now: null };
}
export const isNews = (l, link) => !!link?.now && link.now.text.trim() !== l.text;
export function chapterIn(S, who, c, tale) {
  const all = texts(tale(who).chapters[c]).flatMap((t, k) => (t ? [k] : [])), had = new Set(), news = []; S.lines.forEach((l, i) => { const k = linkOf(S, l, tale); if (k?.who !== who || k.chapter !== c || !k.now) return; had.add(k.line); if (isNews(l, k)) news.push(i); });
  return { all: all.length, in: had.size, news, left: all.filter((k) => !had.has(k)) };
}
const copy = (who, chapter, line, tale) => { const x = tale(who).chapters[chapter].lines[line], text = x.text.trim(); return { text, mood: x.mood, from: { who, chapter, line, text } }; };
export function borrow(S, who, c, ks, tale) {
  const side = sidesOf(S, who)[0]; if (!side) return { error: `${RIGGED[who].title} is not in this scene` }; if (S.lines.length + ks.length > LIMITS.lines) return { error: `A scene has at most ${LIMITS.lines} lines: no room for ${ks.length} more` };
  const out = S.lines.slice(); for (const k of ks) { const last = out.at(-1); out.push({ side, ...copy(who, c, k, tale), by: 'person', ...(S.mode === 'story' ? { at: last ? Math.min(90, last.at + Math.max(3, 1 + last.text.length / 30)) : 1 } : {}) }); } return out;
}
export const renew = (S, ks, tale) => S.lines.map((l, i) => { const k = ks.includes(i) && linkOf(S, l, tale); return k?.now ? { ...l, ...copy(k.who, k.chapter, k.line, tale), by: 'person' } : l; });
export const newsOf = (S, tale) => S.lines.flatMap((l, i) => { const k = linkOf(S, l, tale); return isNews(l, k) ? [finding('look', `Line ${i + 1}: its chapter "${k.title}" has new words`, { line: i })] : []; });
