// What is wrong with a galaxy shaped in the Galaxy designer, in words (docs/galaxy-designer.md):
//
//   node tools/studio/check-galaxy.mjs <file.json>             what the page's Check shows; exit code 1 when something is wrong
//   node tools/studio/check-galaxy.mjs <file.json> --brief [region]   the words for an AI that is to have ideas for it
//   node tools/studio/check-galaxy.mjs <file.json> --ideas <answer.json>   which of its ideas can be done, and what each one would break
//   node tools/studio/check-galaxy.mjs <file.json> --take <answer.json> [<new file.json> [title]]   put the ideas that can be done into the file, or into a new one (a mock-up)
import { readFileSync, writeFileSync } from 'node:fs';
import { LAYOUT, TAKES, buildGalaxy } from '../../games/lms/galaxy.js';
import { REGIONS, briefFor, carryShape, checkGalaxy, counts, readIdeas, takeIdea, tidyShape } from '../../games/lms/galaxy-shape.js';
import { open, wrap, write } from '../../src/studio/file.js';

const [path, what, more, out, title] = process.argv.slice(2), stop = (text) => { console.error(text); process.exit(2); };
if (!path) stop('Which file? node tools/studio/check-galaxy.mjs <file.json>');
const r = open(readFileSync(path, 'utf8'), 'galaxy'); if (r.error) stop(r.error);
const { seed, layout } = r.file.base ?? {}; if (!Number.isInteger(seed)) stop('The file does not say which galaxy it grew from'); if (!TAKES.includes(layout)) stop(`Made on layout ${layout}, the galaxy is at ${LAYOUT} now`);
const base = buildGalaxy(seed), shape = tidyShape(carryShape(r.content, layout), base), line = (f) => `${f.how === 'wrong' ? 'WRONG' : 'look '} ${f.what}`;
if (what === '--brief') { if (more && !REGIONS.some((x) => x.id === more)) stop(`Regions: ${REGIONS.map((x) => x.id).join(' ')}`); console.log(briefFor(base, shape, { region: more ?? null, title: r.file.title, story: r.file.story })); }
else if (what === '--take') {
  const ideas = readIdeas(readFileSync(more, 'utf8')); if (!ideas) stop('No ideas in that answer'); let now = shape, n = 0;
  ideas.forEach((idea, i) => { const t = takeIdea(base, now, idea); if (t.error) console.log(`${i + 1}. can't be done, ${t.error}`); else { now = t.shape; n++; } });
  writeFileSync(out ?? path, write(wrap('galaxy', now, { id: r.file.id, title: title ?? r.file.title, story: r.file.story ?? '', base: { ...r.file.base, layout: LAYOUT } }, r.file))); console.log(`${n} of ${ideas.length} are in ${out ?? path}`); for (const f of checkGalaxy(base, now)) console.log(line(f)); process.exit(n === ideas.length ? 0 : 1);
} else if (what === '--ideas') {
  const ideas = readIdeas(readFileSync(more, 'utf8')); if (!ideas) stop('No ideas in that answer'); const was = new Set(checkGalaxy(base, shape).map((f) => f.what));
  ideas.forEach((idea, i) => { const t = takeIdea(base, shape, idea), bad = t.error ? [] : checkGalaxy(base, t.shape).filter((f) => !was.has(f.what)); console.log(`${i + 1}. ${idea.do} ${idea.system ?? idea.name ?? idea.region ?? `${idea.from} to ${idea.to}`}: ${t.error ? `can't be done, ${t.error}` : bad.length ? '' : 'fine'}`); for (const f of bad) console.log(`   ${line(f)}`); });
} else {
  const c = counts(base, shape), finds = checkGalaxy(base, shape); console.log(`${r.file.title}: ${c.all} systems, ${c.added} new, ${c.changed} changed, ${c.lanes} lanes changed`);
  for (const f of finds) console.log(line(f)); if (!finds.length) console.log('all good'); process.exit(finds.some((f) => f.how === 'wrong') ? 1 : 0);
}
