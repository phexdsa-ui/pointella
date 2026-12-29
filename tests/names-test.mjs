// The name check (tools/names.mjs, docs/names.md) in made-up repos, with made-up names: commits that must go through and commits that must
// not, a pull request as GitHub shows it, and that a find never prints the name.
//   node tests/names-test.mjs        needs git; no browser. GitHub: .github/workflows/checks.yml
import { execFileSync, spawnSync, spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), T = mkdtempSync(join(tmpdir(), 'names-')), R = join(T, 'repo'), HOME = join(T, 'home');
let count = 0, failed = 0; const check = (n, ok, more = '') => { count++; if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : `\n     ${more}`}`); };
const env = { PATH: process.env.PATH, HOME, GIT_CONFIG_NOSYSTEM: '1', POINTELLA_NAMES: 'Zyxmüller, Qubo' };
const git = (a, more = {}) => { const r = spawnSync('git', a, { cwd: R, env: { ...env, ...more }, encoding: 'utf8' }); return { ok: r.status === 0, out: r.stdout + r.stderr }; };
mkdirSync(R); mkdirSync(HOME); for (const f of ['.githooks', 'tools/names.mjs']) cpSync(join(ROOT, f), join(R, f), { recursive: true });
git(['init', '-q', '-b', 'main']); git(['config', 'user.name', 'Phex']); git(['config', 'user.email', 'phexdsa-ui@users.noreply.github.com']);
const setup = execFileSync(process.execPath, ['tools/names.mjs', 'setup'], { cwd: R, env, encoding: 'utf8' });
check('setup turns the hooks on', /hooks are on/.test(setup) && !/NOTE/.test(setup) && git(['config', 'core.hooksPath']).out.trim() === '.githooks', setup);
let n = 0;
const commit = (body, { msg = 'A change', file = `f${++n}.txt`, more } = {}) => { writeFileSync(join(R, file), body); git(['add', '-A']); const r = git(['commit', '-q', '-m', msg], more); git(['reset', '-q', '--hard']); return r; };
const home = ['', 'home', 'somebody', 'x'].join('/'), stops = (name, r, where) => check(name, !r.ok && r.out.includes(where) && !/zyxm|qubo/i.test(r.out), r.out);
check('a clean commit goes through', commit('made by Phex, in /home/' + 'lms/x\n').ok);
stops('a name in a file', commit('one\nby ZYXMULLER\n'), 'line 2');
stops('a name inside another word', commit('mail: a.zyxmüller@x.test\n'), 'line 1');
stops('a name in the bytes of a picture', commit(Buffer.from('\0\0PNG\0Zyxmuller\0', 'latin1')), 'inside this file');
stops('the same as a wide text', commit(Buffer.from('\0\0' + [...'Zyxmuller'].join('\0'), 'latin1')), 'inside this file');
stops('a file name', commit('x', { file: 'zyxmuller.txt' }), 'a file name');
stops('a short name by itself', commit('Qubo2024-PC\n'), 'line 1');
check('a short name inside a word is only a word', commit('qubox and aqubo\n').ok);
stops('somebody\'s home folder', commit(home + '\n'), 'home folder');
stops('a name in the message', commit('x', { msg: 'Thanks\n\nZyxmuller' }), 'commit message');
stops('an author who is not Phex', commit('x', { more: { GIT_AUTHOR_NAME: 'Some One', GIT_AUTHOR_EMAIL: 'some@firm.test' } }), 'author');
git(['checkout', '-q', '-b', 'zyxmuller-work']); stops('a branch name', commit('x'), 'branch'); git(['checkout', '-q', 'main']);
git(['checkout', '-q', '-b', 'side']); commit('side\n'); git(['checkout', '-q', 'main']); commit('main\n');
check('a merge is looked at too', !git(['merge', '--no-ff', '-m', 'Zyxmuller', 'side']).ok); git(['merge', '--abort']);
const none = commit('x', { more: { POINTELLA_NAMES: '' } }); check('without the list it says so and lets a clean commit through', none.ok && /NOTE: no list/.test(none.out), none.out);
mkdirSync(join(HOME, '.config/pointella'), { recursive: true }); writeFileSync(join(HOME, '.config/pointella/names'), 'zyxmuller\n');
stops('the list from the file', commit('zyxmuller\n', { more: { POINTELLA_NAMES: '' } }), 'line 1');

// GitHub's side, answered by a small server
const me = { name: 'Phex', email: 'phexdsa-ui@users.noreply.github.com' }; let files = [], commits = [];
const srv = createServer((q, r) => { const u = q.url; r.end(u.includes('/commits') ? JSON.stringify(commits) : u.includes('/files') ? JSON.stringify(files) : u.includes('/compare') ? JSON.stringify({ files }) : u.includes('/blobs/') ? Buffer.from('\0zyxmuller', 'latin1') : '{}'); });
await new Promise((o) => srv.listen(0, '127.0.0.1', o));
const hub = (ev) => new Promise((o) => { writeFileSync(join(T, 'ev.json'), JSON.stringify(ev)); let out = ''; const p = spawn(process.execPath, ['tools/names.mjs', 'github'], { cwd: R, env: { ...env, GITHUB_EVENT_PATH: join(T, 'ev.json'), GITHUB_API_URL: `http://127.0.0.1:${srv.address().port}`, GITHUB_REPOSITORY: 'a/b', GITHUB_TOKEN: 't' } }); p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (c) => o({ ok: c === 0, out })); });
const pr = (more) => ({ pull_request: { number: 1, title: 'A change', body: 'What changes', head: { ref: 'claude/x' }, ...more } });
commits = [{ sha: 'a'.repeat(64), commit: { message: 'x', author: me, committer: { name: 'GitHub', email: 'noreply@github.com' } } }]; files = [{ filename: 'a.js', status: 'modified', changes: 1, patch: '@@ -1,2 +7,2 @@\n one\n-zyxmuller\n+fine' }];
check('GitHub: a clean pull request, one that takes the name out', (await hub(pr())).ok);
stops('GitHub: a name in the description', await hub(pr({ body: 'Requested by\nQubo' })), 'the description, line 2');
files[0].patch = '@@ -1,2 +7,2 @@\n one\n+zyxmuller'; stops('GitHub: a new line with a name', await hub(pr()), 'a.js, line 8');
files = [{ filename: 'a.glb', status: 'added', changes: 0, sha: '1' }]; stops('GitHub: a new model with a name in it', await hub(pr()), 'a.glb');
files = []; commits[0].commit.author = { name: 'Some One', email: 'some@firm.test' }; stops('GitHub: an author who is not Phex', await hub(pr()), 'author');
check('GitHub: a clean push', (await hub({ before: 'b', after: 'c', commits: [{ id: 'd'.repeat(64), message: 'x', author: me, committer: me }] })).ok);
srv.close(); rmSync(T, { recursive: true, force: true });
console.log(`${count} checks, ${failed ? `${failed} FAILED` : 'all passed'}`); process.exitCode = failed ? 1 : 0;
