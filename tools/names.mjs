// Keeps real names out of the repo (docs/names.md; only "Phex" may appear): in files, file names, commit messages,
// authors, branch names and pull requests. The same file stands in all our repos.
//
//   node tools/names.mjs setup            once in every clone: turns the hooks in .githooks/ on, says if the list is missing
//   node tools/names.mjs all              looks through every file of the checkout, and its last 200 commits
//   node tools/names.mjs staged           what is about to be committed        (.githooks/pre-commit)
//   node tools/names.mjs message <file>   a commit's message, author, branch   (.githooks/commit-msg)
//   node tools/names.mjs github           a pull request or a push             (.github/workflows/names.yml)
//
// The names to look for are NOT in the repo, which is public. They come from the variable POINTELLA_NAMES (commas between them) or
// the file ~/.config/pointella/names (one a line). Without them it still checks authors and home folders, and says so.
// A find is told by its place only, never by the word, because GitHub's logs are public too. Ends with 1 when there is one.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
const say = (...a) => git(...a).toString().trim();

export function names(env = process.env, home = homedir()) {
  const file = join(home, '.config/pointella/names'), text = env.POINTELLA_NAMES?.trim() || (existsSync(file) ? readFileSync(file, 'utf8') : '');
  return [...new Set(text.split(/[\n,;]/).map((w) => w.trim()).filter((w) => w.length > 2))];
}

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// A long name counts anywhere, also inside another word; a short one only by itself, numbers and _ after it do not hide it.
export function finder(list) {
  const esc = (w) => plain(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), long = list.filter((w) => w.length > 4).map(esc), short = list.filter((w) => w.length < 5).map(esc);
  const re = (parts) => parts.length ? new RegExp(parts.join('|')) : null;
  const any = re([...long, ...short.map((w) => `(?<![a-z0-9+/])${w}(?![a-z])`)]), sure = re(long);
  return { text: (s) => !!any?.test(plain(s)), bytes: (b) => { const s = b.toString('latin1').toLowerCase(); return !!sure && (sure.test(s) || sure.test(s.replaceAll('\0', ''))); } };
}

// Somebody's home folder names them. These are nobody's.
const NOBODY = /^(lms|user|users|ubuntu|runner|claude|root|node|name|you|me|phex)$/i;
export const homePath = (s) => [...s.matchAll(/(?<![\w.~-])\/(?:home|Users)\/([\w.-]+)|\b[A-Za-z]:\\+Users\\+([\w.-]+)/g)].some((m) => !NOBODY.test(m[1] ?? m[2]));
// Who may stand as a commit's author.
export const known = (name, mail) => /phex|^claude|^github|\[bot\]$/i.test(name) && /phex|@users\.noreply\.github\.com$|^noreply@(github|anthropic)\.com$/i.test(mail);

export function check(list) {
  const find = finder(list), bad = [], line = (where, s) => { if (find.text(s)) bad.push(`${where}: a real name`); else if (homePath(s)) bad.push(`${where}: somebody's home folder`); };
  return { bad, line,
    text: (where, s) => String(s ?? '').split('\n').forEach((l, i) => line(`${where}, line ${i + 1}`, l)),
    path: (p) => { if (find.text(p)) bad.push('a file name with a real name in it'); },
    file(path, b) { this.path(path); if (b.subarray(0, 8000).includes(0)) { if (find.bytes(b)) bad.push(`${path}: a real name inside this file`); } else this.text(path, b.toString()); },
    who(where, name, mail) { if (!known(name ?? '', mail ?? '')) bad.push(`${where}: the author or committer is not Phex or Claude (git config user.name Phex, and user.email the account's noreply address)`); if (find.text(`${name} ${mail}`)) bad.push(`${where}: a real name as author or committer`); } };
}

function staged(c) {
  const files = git('diff', '--cached', '--name-only', '-z', '--no-renames', '--diff-filter=ACM').toString().split('\0').filter(Boolean);
  for (const f of files) if (!say('ls-files', '-s', '--', f).startsWith('160000')) c.file(f, git('show', `:${f}`));
}
function message(c, file) {
  c.text('the commit message', readFileSync(file, 'utf8').split('\n# ------------------------ >8')[0]);
  for (const w of ['AUTHOR', 'COMMITTER']) { const m = say('var', `GIT_${w}_IDENT`).match(/^(.*) <(.*)> /); c.who(`this commit (${w.toLowerCase()})`, m?.[1], m?.[2]); }
  let branch = ''; try { branch = say('symbolic-ref', '--short', 'HEAD'); } catch { /* no branch */ } c.line('the branch name', branch);
}
function commits(c, list) { for (const k of list) { const at = `commit ${k.id.slice(0, 10)}`; c.text(`${at}, message`, k.message); for (const p of [k.author, k.committer]) c.who(at, p?.name, p?.email); } }
function all(c) {
  for (const f of git('ls-files', '-z').toString().split('\0').filter(Boolean)) if (existsSync(f)) try { c.file(f, readFileSync(f)); } catch (e) { if (e.code !== 'EISDIR') throw e; }
  commits(c, say('log', '-200', '--format=%H%x01%an%x01%ae%x01%cn%x01%ce%x01%B%x02').split('\x02').map((x) => x.trim().split('\x01')).filter((x) => x.length > 5)
    .map(([id, an, ae, cn, ce, message]) => ({ id, message, author: { name: an, email: ae }, committer: { name: cn, email: ce } })));
}

async function github(c, env = process.env) {
  const ev = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')), base = `${env.GITHUB_API_URL}/repos/${env.GITHUB_REPOSITORY}`, pr = ev.pull_request;
  const get = async (path, accept = 'application/vnd.github+json') => { const r = await fetch(base + path, { headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept } }); if (!r.ok) throw new Error(`GitHub answers ${r.status} to ${path}`); return r; };
  const pages = async (path) => { const o = []; for (let n = 1; n < 31; n++) { const p = await (await get(`${path}?per_page=100&page=${n}`)).json(); o.push(...p); if (p.length < 100) break; } return o; };
  let files = [];
  if (pr) {
    c.text('the title', pr.title); c.text('the description', pr.body); c.line('the branch name', pr.head.ref);
    commits(c, (await pages(`/pulls/${pr.number}/commits`)).map((k) => ({ id: k.sha, ...k.commit }))); files = await pages(`/pulls/${pr.number}/files`);
  } else {
    commits(c, ev.commits ?? []); if (ev.before && !/^0+$/.test(ev.before)) files = (await (await get(`/compare/${ev.before}...${ev.after}`)).json()).files ?? [];
  }
  for (const f of files) {
    if (f.status === 'removed') continue; c.path(f.filename);
    if (f.patch) { let n = 0; for (const l of f.patch.split('\n')) { const at = l.match(/^@@ -\S+ \+(\d+)/); if (at) n = at[1] - 1; else if (l[0] !== '-') { n++; if (l[0] === '+') c.line(`${f.filename}, line ${n}`, l.slice(1)); } } }
    else if (f.changes !== 0 || f.status === 'added') c.file(f.filename, Buffer.from(await (await get(`/git/blobs/${f.sha}`, 'application/vnd.github.raw+json')).arrayBuffer()));
  }
  console.log(`${files.length} files looked at`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, file] = process.argv.slice(2), list = names(), c = check(list), modes = { staged, message, all, github };
  const missing = 'NOTE: no list of names (POINTELLA_NAMES or ~/.config/pointella/names, docs/names.md): only authors and home folders are checked.';
  if (what === 'setup') { git('config', 'core.hooksPath', '.githooks'); console.log('The hooks are on.' + (list.length ? '' : `\n${missing}`)); }
  else if (!modes[what]) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0]); process.exitCode = 1; }
  else {
    if (!list.length) console.error(missing);
    await modes[what](c, what === 'message' ? file : undefined);
    if (c.bad.length) { console.error(`STOP: only "Phex" may appear here (docs/names.md).\n  ${[...new Set(c.bad)].slice(0, 50).join('\n  ')}`); process.exitCode = 1; } else if (what === 'all' || what === 'github') console.log('No real names found.');
  }
}
