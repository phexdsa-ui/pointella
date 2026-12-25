// Fixing a recorded line's mouth shapes by hand (the Lip tool, games/lips.html; docs/voices.md, "Fixed by hand").
// A line is a row of blocks, { v: the shape's letter (visemes.js), n: how many steps of STEP seconds }. Every change gives a
// new row and keeps the line's length: the mouth never runs away from the voice.
//   blocksOf(text), textOf(blocks)      from and to the text in mouth.json ("M4A5_3")
//   steps(blocks), startOf(blocks, i)   how long the line is, where a block begins, in steps
//   blockAt(blocks, step)               the block said there
//   setShape(blocks, i, v)              another shape
//   moveEdge(blocks, i, by)             the border between block i and the next one moves by steps; each keeps one step at least
//   splitBlock(blocks, i)               two halves of the same shape (one of a single step stays whole)
//   removeBlock(blocks, i)              it goes; its neighbours share its time
//   fixText(who, lines)                 the file the tool saves: { tool, who, lines: { key: [recording, shapes, the words] } }
//   putFixes(mouth, fix, recordingOf)   those lines into a mouth.json object, marked HAND: { mouth, done: [keys], wrong: [why not] }
//   keepsEntry(entry, recording, again) does visemes.mjs keep this entry of mouth.json, or make it anew?
import { VISEMES } from './visemes.js';

export const HAND = 'hand'; // the third part of an entry in mouth.json that was fixed by hand
const LONGEST = 35; // steps one letter holds in the text (base 36)

export function blocksOf(text) {
  const out = [];
  for (const [, v, n] of (text ?? '').matchAll(/([_A-Z])([0-9a-z])/g)) {
    const last = out.at(-1), len = parseInt(n, 36);
    if (last?.v === v) last.n += len; else if (len) out.push({ v, n: len });
  }
  return out;
}
export function textOf(blocks) {
  const joined = [];
  for (const b of blocks) { if (joined.at(-1)?.v === b.v) joined.at(-1).n += b.n; else joined.push({ ...b }); }
  let out = '';
  for (const { v, n } of joined) for (let left = n; left > 0; left -= LONGEST) out += v + Math.min(LONGEST, left).toString(36);
  return out;
}
export const steps = (blocks) => blocks.reduce((sum, b) => sum + b.n, 0);
export const startOf = (blocks, i) => steps(blocks.slice(0, i));
export function blockAt(blocks, step) {
  let end = 0;
  for (let i = 0; i < blocks.length; i++) { end += blocks[i].n; if (step < end) return i; }
  return blocks.length - 1;
}

export const setShape = (blocks, i, v) => blocks.map((b, k) => (k === i ? { ...b, v } : b));
export function moveEdge(blocks, i, by) {
  const a = blocks[i], b = blocks[i + 1];
  if (!a || !b) return blocks;
  const d = Math.max(1 - a.n, Math.min(b.n - 1, Math.round(by)));
  return blocks.map((x, k) => (k === i ? { ...x, n: x.n + d } : k === i + 1 ? { ...x, n: x.n - d } : x));
}
export function splitBlock(blocks, i) {
  const b = blocks[i];
  if (!b || b.n < 2) return blocks;
  const half = Math.ceil(b.n / 2);
  return [...blocks.slice(0, i), { ...b, n: half }, { ...b, n: b.n - half }, ...blocks.slice(i + 1)];
}
export function removeBlock(blocks, i) {
  const b = blocks[i];
  if (!b || blocks.length < 2) return blocks;
  const before = i === 0 ? 0 : i === blocks.length - 1 ? b.n : Math.floor(b.n / 2);
  return blocks.map((x, k) => (k === i - 1 ? { ...x, n: x.n + before } : k === i + 1 ? { ...x, n: x.n + b.n - before } : x)).filter((_, k) => k !== i);
}

export const fixText = (who, lines) => `${JSON.stringify({ tool: 'lips', who }).slice(0, -1)},"lines":{\n${Object.entries(lines).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}}\n`;

export function putFixes(mouth, fix, recordingOf) {
  const out = { ...mouth }, done = [], wrong = [];
  for (const [key, [recording, shapes]] of Object.entries(fix?.lines ?? {})) {
    const now = recordingOf(key), was = mouth[key];
    if (!now || !was) { wrong.push(`${key}: no such line`); continue; }
    if (now !== recording) { wrong.push(`${key}: the line was recorded again since, look at it in the tool once more`); continue; }
    if (!/^([_A-Z][0-9a-z])+$/.test(shapes) || blocksOf(shapes).some((b) => !VISEMES[b.v])) { wrong.push(`${key}: not mouth shapes`); continue; }
    if (steps(blocksOf(shapes)) !== steps(blocksOf(was[1]))) { wrong.push(`${key}: not as long as the line`); continue; }
    out[key] = [recording, shapes, HAND]; done.push(key);
  }
  return { mouth: out, done, wrong };
}
// what was fixed by hand stays for as long as the recording does, even when all lines are made again
export const keepsEntry = (entry, recording, again = false) => entry?.[0] === recording && (!again || entry[2] === HAND);
