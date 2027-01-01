// How the test pages are shared out over GitHub's machines (.github/workflows/browser-tests.yml, docs/testing.md):
// by how long each really takes there (tests/times.json, seconds), not by its limit in tests.js.
//
//   node tests/shares.mjs [kept.txt] < pages.txt        how many machines these pages are worth, without the pieces in kept.txt (tests/kept.mjs)
//   node tests/shares.mjs --times <job log> ...         puts the times in those logs of a run into times.json
//   node tests/shares.mjs --self-test                   its own checks (tests/check-lists.mjs runs them on GitHub)
//
// A page with `parts: n` in tests.js counts as n pages (tests/parts.js). One without a measured time counts a third of its limit.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mine, share } from './parts.js';

export const MOST = 16;      // machines for one run: GitHub gives the account 20 jobs at once, all pull requests together
export const MINUTES = 8;    // what one machine should get, beside its minute and a half to get ready
export const LEAST = 4;      // ... and at least, when kept passes leave little to run
const FILE = fileURLToPath(new URL('./times.json', import.meta.url));

export const nameOf = (t, part = '') => t.file + (part ? `?part=${part}` : '');
// what there is to run, each { t, part, s }: a page, or one part of it
export function units(tests, times = JSON.parse(readFileSync(FILE, 'utf8'))) {
  return tests.flatMap((t) => Array.from({ length: t.parts ?? 1 }, (_, i) => {
    const part = t.parts > 1 ? `${i + 1}/${t.parts}` : '', whole = times[t.file] ?? (t.limit ?? 20000) / 3000;
    return { t, part, s: times[nameOf(t, part)] ?? whole / (t.parts ?? 1) };
  }));
}
const worth = (list, minutes) => Math.ceil(list.reduce((s, u) => s + u.s, 0) / 60 / minutes);
// kept: a Set of names that are not run. What is left goes to as many machines as all of it would have got, to be done sooner, but each gets LEAST
export const machines = (list, kept = new Set()) => { const left = without(list, kept); return Math.min(MOST, left.length, worth(list, MINUTES), worth(left, LEAST)); };
export const without = (list, kept) => !kept.size ? list : list.filter((u) => !kept.has(nameOf(u.t, u.part)));
export const keptIn = (file) => new Map(file ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t')) : []); // name → commit
// share i of n: the longest first, each to the machine with the least so far
export function shareOf(list, i, n) {
  const sum = Array(n).fill(0), out = [];
  for (const u of [...list].sort((a, b) => b.s - a.s)) { const k = sum.indexOf(Math.min(...sum)); sum[k] += u.s; if (k === i - 1) out.push(u); }
  return out;
}
// the times in the logs' lines ("pass     51.1 s  tests/test-x.html"); of several the middle one
export function timesIn(logs) {
  const all = {};
  for (const m of logs.matchAll(/\b(?:pass|look)\s+([\d.]+) s\s+(tests\/\S+)/g)) (all[m[2]] ??= []).push(+m[1]);
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [k, Math.round(v.sort((a, b) => a - b)[v.length >> 1])]));
}

export function selfTest() {
  const tests = [{ file: 'a', parts: 2 }, { file: 'b', limit: 60000 }, { file: 'c' }, { file: 'd' }], us = units(tests, { a: 100, 'a?part=2/2': 70, c: 5, d: 900 });
  const got = [1, 2, 3].flatMap((i) => shareOf(us, i, 3)), one = shareOf(us, 1, 3);
  const every = (n) => [1, 2, 3, 4, 5].every((k) => Array.from({ length: n }, (_, i) => mine(k, i + 1, n)).filter(Boolean).length === 1);
  return [
    ['parts: every block and every item of a list is in exactly one part, all of them when the page runs whole', [1, 2, 3, 7].every(every) && [1, 2, 3, 7].every((n) => Array.from({ length: n }, (_, i) => share([1, 2, 3, 4, 5], i + 1, n)).flat().join() === '1,2,3,4,5')],
    ['shares: a part has its own time, or its part of the page\'s; an unknown page a third of its limit', us.map((u) => `${nameOf(u.t, u.part)} ${u.s}`).join() === 'a?part=1/2 50,a?part=2/2 70,b 20,c 5,d 900'],
    ['shares: every page is in exactly one share, the longest alone', got.length === 5 && new Set(got).size === 5 && one.length === 1 && one[0].t.file === 'd'],
    ['shares: machines by the time they take, never more than there are pages', machines(us) === 3 && machines([]) === 0 && machines(Array(400).fill({ s: 60 })) === MOST],
    ['shares: with kept passes the rest is spread over as many machines as before, but not for a few minutes each', (() => {
      const l = Array.from({ length: 64 }, (_, i) => ({ t: { file: `p${i}` }, part: '', s: 60 })), but = (n) => new Set(l.slice(n).map((u) => u.t.file));
      return machines(l) === 8 && machines(l, but(40)) === 8 && machines(l, but(8)) === 2 && machines(l, but(0)) === 0 && without(l, but(40)).length === 40;
    })()],
    ['shares: the times out of a run\'s log', JSON.stringify(timesIn('Z pass  51.1 s  tests/x.html\nZ FAIL  9.0 s  tests/x.html  FAIL no\npass  3 s  tests/y.html?part=1/2')) === '{"tests/x.html":51,"tests/y.html?part=1/2":3}'],
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { TESTS } = await import('../tests.js'), [how, ...files] = process.argv.slice(2);
  if (how === '--self-test') {
    const r = selfTest(); for (const [n, ok] of r) console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}`);
    process.exit(r.every(([, ok]) => ok) ? 0 : 1);
  }
  if (how === '--times') {
    const now = { ...JSON.parse(readFileSync(FILE, 'utf8')), ...timesIn(files.map((f) => readFileSync(f, 'utf8')).join('\n')) };
    const known = new Set(units(TESTS, {}).flatMap((u) => [u.t.file, nameOf(u.t, u.part)]));
    const kept = Object.keys(now).filter((k) => known.has(k)).sort().map((k) => `  ${JSON.stringify(k)}: ${now[k]}`);
    writeFileSync(FILE, `{\n${kept.join(',\n')}\n}\n`); console.log(`${kept.length} times in tests/times.json`);
  } else {
    const pages = new Set(readFileSync(0, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean));
    console.log(machines(units(TESTS.filter((t) => pages.has(t.file))), keptIn(how)));
  }
}
