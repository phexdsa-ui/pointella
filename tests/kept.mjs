// Which passes a new commit could keep: a page whose every loaded file is still the same (docs/testing.md, "Kept passes").
// So far it only says so and skips nothing: every page still runs.
//
//   node tests/kept.mjs fetch <folder>              the notes of earlier runs, from GitHub (needs gh, GITHUB_REPOSITORY, BRANCH, GITHUB_RUN_ID)
//   node tests/kept.mjs <folder> < pages.txt        the pieces of these pages that would keep their pass, "name <tab> commit" a line;
//                                                   how many, and how much time, goes to stderr
//   node tests/kept.mjs --self-test                 its own checks (tests/check-lists.mjs runs them on GitHub)
//
// The runner serves every file itself, so it knows what a page really loaded, also what it asked for and did not get. NOTES=<file>
// makes tests/run-all.mjs write that down for each page that passed at its first try, one JSON a line. The browser's and the
// libraries' versions stand in the workflow, so they count through that file.
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { nameOf, units } from './shares.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const FIXED = ['tests/run-all.mjs', 'tests/kept.mjs', '.github/workflows/browser-tests.yml']; // a change to one of these: no pass is kept
const DAYS = 7, RUNS = 10, MAIN_RUNS = 3; // how far back it looks

// every file of the commit with its fingerprint (git's own)
export const blobs = () => new Map(execFileSync('git', ['ls-tree', '-r', '-z', 'HEAD'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 })
  .split('\0').filter(Boolean).map((l) => { const [info, path] = l.split('\t'); return [path, info.split(' ')[2].slice(0, 24)]; }));
const setting = (t) => `${t.limit ?? ''} ${t.parts ?? ''}`; // what tests.js says about how it runs
// '' = asked for and not there
export function note({ t, name, asked, all, sha }) {
  return { name, sha, setting: setting(t), files: Object.fromEntries([...new Set([...asked, ...FIXED])].sort().map((f) => [f, all.get(f) ?? ''])) };
}
export const holds = (n, t, all) => n.setting === setting(t) && FIXED.every((f) => f in n.files) && Object.entries(n.files).every(([f, id]) => (all.get(f) ?? '') === id);
// list: units() of shares.mjs → those with a note that holds, each { u, sha }
export function kept({ list, notes, all }) {
  const by = Map.groupBy(notes, (n) => n.name);
  return list.flatMap((u) => { const n = by.get(nameOf(u.t, u.part))?.find((x) => holds(x, u.t, all)); return n ? [{ u, sha: n.sha }] : []; });
}

export function selfTest() {
  const all = new Map([...FIXED, 'tests/a.html', 'src/x.js'].map((f, i) => [f, `id${i}`])), t = { file: 'tests/a.html', parts: 2 };
  const n = note({ t, name: 'tests/a.html?part=1/2', asked: ['tests/a.html', 'src/x.js', 'src/gone.js'], all, sha: 'abc' });
  const list = [1, 2].map((i) => ({ t, part: `${i}/2`, s: 5 }));
  const got = (change = {}, as = t, notes = [n]) => {
    const now = new Map(all); for (const [f, id] of Object.entries(change)) if (id) now.set(f, id); else now.delete(f);
    return kept({ list: list.map((u) => ({ ...u, t: as })), notes, all: now }).map((k) => `${k.u.part} ${k.sha}`).join();
  };
  return [
    ['kept: same files, the pass stays, for that part only', got() === '1/2 abc'],
    ['kept: a file it never loaded may change or come', got({ 'src/other.js': 'new' }) === '1/2 abc'],
    ['kept: a changed or deleted file ends it', got({ 'src/x.js': 'new' }) === '' && got({ 'src/x.js': '' }) === ''],
    ['kept: a file it asked for in vain ends it when it comes', got({ 'src/gone.js': 'new' }) === ''],
    ['kept: another runner, workflow (browser, libraries) or limit ends it', FIXED.every((f) => got({ [f]: 'new' }) === '') && got({}, { ...t, limit: 9 }) === ''],
    ['kept: an older note that holds counts beside a newer one that does not', got({}, t, [{ ...n, sha: 'new', files: { ...n.files, 'src/x.js': 'other' } }, n]) === '1/2 abc'],
    ['kept: a note without the runner in it never holds', got({}, t, [{ ...n, files: { 'src/x.js': all.get('src/x.js') } }]) === ''],
  ];
}

// the notes of this branch's last runs and of main's, each machine's file as <folder>/<artifact id>.jsonl
async function fetchNotes(folder) {
  const { GITHUB_REPOSITORY: repo, BRANCH: branch, GITHUB_RUN_ID: me } = process.env, sh = promisify(execFile), big = { maxBuffer: 1e9, encoding: 'buffer' };
  const api = async (path) => JSON.parse((await sh('gh', ['api', `repos/${repo}/actions/${path}`], big)).stdout);
  const since = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 10);
  const runs = async (b, n) => (await api(`workflows/browser-tests.yml/runs?branch=${encodeURIComponent(b)}&created=%3E%3D${since}&per_page=${n + 1}`)).workflow_runs
    .filter((r) => String(r.id) !== me && r.head_repository?.full_name === repo).slice(0, n); // a fork's branch may have the same name: its notes don't count
  const from = [...(branch && branch !== 'main' ? await runs(branch, RUNS) : []), ...await runs('main', MAIN_RUNS)];
  const lists = await Promise.all(from.map((r) => api(`runs/${r.id}/artifacts?per_page=100`)));
  const todo = lists.flatMap((l) => l.artifacts).filter((a) => a.name.startsWith('passes-') && !a.expired);
  mkdirSync(folder, { recursive: true });
  let next = 0, got = 0;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (next < todo.length) {
      const a = todo[next++], zip = join(folder, `${a.id}.zip`);
      try {
        writeFileSync(zip, (await sh('gh', ['api', `repos/${repo}/actions/artifacts/${a.id}/zip`], big)).stdout);
        writeFileSync(join(folder, `${a.id}.jsonl`), (await sh('unzip', ['-p', zip], big)).stdout); got++;
      } catch (e) { console.error(`notes ${a.id} left out: ${String(e.message).slice(0, 200)}`); }
    }
  }));
  console.error(`notes of ${from.length} earlier runs: ${got} of ${todo.length} files`);
}
const read = (folder) => (existsSync(folder) ? readdirSync(folder) : []).filter((f) => f.endsWith('.jsonl')).sort().reverse()
  .flatMap((f) => readFileSync(join(folder, f), 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } })); // a machine stopped while it wrote: half a line

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [how, folder] = process.argv.slice(2);
  if (how === '--self-test') {
    const r = selfTest(); for (const [n, ok] of r) console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}`);
    process.exit(r.every(([, ok]) => ok) ? 0 : 1);
  }
  if (how === 'fetch') await fetchNotes(folder);
  else {
    const { TESTS } = await import('../tests.js'), pages = new Set(readFileSync(0, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean));
    const list = units(TESTS.filter((t) => pages.has(t.file))), k = kept({ list, notes: read(how), all: blobs() });
    const min = (l) => Math.round(l.reduce((s, u) => s + u.s, 0) / 60);
    for (const { u, sha } of k) console.log(`${nameOf(u.t, u.part)}\t${sha}`);
    console.error(`${k.length} of ${list.length} pieces would keep their pass, ${min(k.map((x) => x.u))} of ${min(list)} min of tests`);
  }
}
