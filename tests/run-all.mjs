// Run every page in tests.js headless and judge it like the start page's Run all.
//
//   PW_MODULES=<folder>/node_modules node tests/run-all.mjs [pages at once] [part of a file name]
//   SHOW_OUT=1 also prints each page's whole #out (every check line).
//   PAGES=<file> only the pages in it, one a line (what tests/affected.mjs prints).
//   SHARD=2/8 only that share of the pages, shared out by the time they take (tests/shares.mjs; GitHub runs the shares side by
//   side). There a page with `parts` in tests.js runs in parts (tests/parts.js); without SHARD every page runs whole.
//   RERUN=1 a page that failed runs once more, alone, at the end; passed then, it counts as "flaky", not failed.
//   SLOW=3 every page gets three times its limit (no graphics card: the dice table with many dice is that slow).
//   NOTES=<file> writes down which files each page loaded that passed at once, WOULD=<file> are the pages whose pass could have
//   been kept (tests/kept.mjs); one of those that fails says so. One page at a time only.
//   On GitHub the results also go to the run's summary page (.github/workflows/browser-tests.yml).
//
// PW_MODULES: a node_modules with playwright, three@0.170.0 and cannon-es@0.20.0,
// installed outside the repo, e.g.
//   mkdir -p ~/pw-bench && cd ~/pw-bench && npm init -y && npm install playwright three@0.170.0 cannon-es@0.20.0
// The repo is served from disk on http://localhost:<port>/ (byte ranges for audio; a real server, since the browser
// loads audio worklets past page.route, and localhost, since they need a secure page);
// cdn.jsdelivr.net/npm is served from PW_MODULES; every other request is refused.
// Pages at once: 1 by default. Timing checks (dice, catch flick, playfield, Last Man
// Standing) flake when many run at once; rerun a failed one alone before calling it broken.
// Verdicts as on the start page: pass, FAIL, look (no pass/fail: open it to look), and
// timeout (still running at the page's limit). Exit code: 1 when a page failed or timed out.

import { nameOf, shareOf, units } from './shares.mjs';
import { blobs, note } from './kept.mjs';
import { createRequire } from 'node:module';
import { appendFileSync, readFileSync, statSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = fileURLToPath(new URL('../', import.meta.url));
const NM = process.env.PW_MODULES;
if (!NM || !existsSync(join(NM, 'playwright'))) {
  console.error('Set PW_MODULES to a node_modules folder with playwright, three and cannon-es (see the top of this file).');
  process.exit(2);
}
const { chromium } = createRequire(join(NM, 'x.js'))('playwright');
const { TESTS } = await import(pathToFileURL(join(REPO, 'tests.js')));
const AT_ONCE = Math.max(1, +(process.argv[2] || 1));
const ONLY = process.argv[3];
const SLOW = Math.max(1, +(process.env.SLOW || 1));
const PAGES = process.env.PAGES && new Set(readFileSync(process.env.PAGES, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean));
const LIST = shard(TESTS.filter((t) => (!ONLY || t.file.includes(ONLY)) && (!PAGES || PAGES.has(t.file))), process.env.SHARD);
function shard(list, which) { // { ...test, name }: name is its file, with ?part=1/3 for a part
  if (!which) return list.map((t) => ({ ...t, name: t.file }));
  return shareOf(units(list), ...which.split('/').map(Number)).map(({ t, part }) => ({ ...t, name: nameOf(t, part) }));
}
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
};

function answer(file, asked) { // { status, headers, body } for a file, or a part of it
  if (!existsSync(file) || statSync(file).isDirectory()) return { status: 404, headers: {}, body: 'not found' };
  const body = readFileSync(file), type = MIME[extname(file)] || 'application/octet-stream';
  const range = asked?.match(/bytes=(\d+)-(\d*)/);
  if (range) {
    const a = +range[1], b = Math.min(range[2] ? +range[2] : Infinity, body.length - 1);
    return { status: 206, headers: { 'content-type': type, 'content-range': `bytes ${a}-${b}/${body.length}`, 'accept-ranges': 'bytes' }, body: body.subarray(a, b + 1) };
  }
  return { status: 200, headers: { 'content-type': type, 'accept-ranges': 'bytes' }, body };
}
const ASKED = new Set(); // what the page now running asked for
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); // no way out of the repo
  ASKED.add(path.replace(/^\/+/, ''));
  const r = answer(join(REPO, path), req.headers.range);
  res.writeHead(r.status, { ...r.headers, 'cache-control': 'no-store' }); res.end(r.body);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const HOME = `localhost:${server.address().port}`;

async function run(browser, t) {
  ASKED.clear();
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.host === HOME) return route.continue();
    if (u.host === 'cdn.jsdelivr.net' && u.pathname.startsWith('/npm/')) {
      return route.fulfill(answer(join(NM, u.pathname.slice(5).replace(/^(@[^/]+\/)?([^/@]+)@[^/]+/, '$1$2')), route.request().headers().range));
    }
    return route.abort();
  });
  const page = await ctx.newPage(), start = Date.now(), limit = (t.limit || 20000) * SLOW;
  // the same waiting and judging as runOne / judge in index.html
  const read = () => page.evaluate(() => ({
    out: document.getElementById('out')?.textContent.trim() ?? '',
    hasOut: !!document.getElementById('out'),
    box: [...document.querySelectorAll('pre')].find((p) => p.textContent.startsWith('ERROR'))?.textContent.trim() ?? '',
    complete: document.readyState === 'complete',
  })).catch(() => null);
  let last = null, steady = 0, finished = false, completeAt = null;
  try { await page.goto(`http://${HOME}/${t.name}`, { timeout: limit, waitUntil: 'commit' }); } catch { /* judged below */ }
  await page.waitForTimeout(400);
  while (Date.now() - start < limit) {
    await page.waitForTimeout(250);
    const now = await read();
    if (!now) continue;
    if (now.box && !/Checking its files/.test(now.box.split('\n').at(-1))) { last = now; finished = true; break; }
    const busy = !now.out || /^running/i.test(now.out);
    steady = !busy && last && now.out === last.out ? steady + 250 : 0;
    last = now;
    if (steady >= 1000 || (!busy && now.complete && steady >= 500)) { finished = true; break; }
    if (now.complete) completeAt ??= Date.now();
    if (completeAt && !busy && Date.now() - completeAt > 3000) { finished = true; break; }
    if (!now.hasOut && completeAt && Date.now() - completeAt > 2000) { finished = true; break; }
  }
  await ctx.close();
  const lines = (last?.out ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  const bad = lines.filter((l) => !/^ok\b/.test(l) && /^FAIL\b|\bFAILED\b|\bproblem\(s\)|\bmissing\b/.test(l));
  const good = lines.filter((l) => /all passed|no problems|load on the first try/i.test(l));
  const verdict = last?.box || bad.length ? 'FAIL' : good.length ? 'pass' : finished ? 'look' : 'timeout';
  const fails = last?.box ? [last.box.split('\n').slice(1).join(' ')] : bad;
  const end = lines.at(-1) || '(no #out)';
  if (process.env.SHOW_OUT) console.log(last?.out ?? '');   // SHOW_OUT=1: every check line of the page
  return { file: t.name, verdict, s: (Date.now() - start) / 1000, fails, last: end };
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--enable-unsafe-swiftshader'] });
const NOTES = AT_ONCE === 1 && process.env.NOTES, ALL = NOTES && blobs();
const WOULD = new Map(process.env.WOULD ? readFileSync(process.env.WOULD, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t')) : []);
const results = [], t0 = Date.now();
const broken = (r) => r.verdict === 'FAIL' || r.verdict === 'timeout';
const say = (r) => console.log(`${r.verdict.padEnd(7)} ${r.s.toFixed(1).padStart(6)} s  ${r.file}${r.verdict === 'pass' ? '' : '  ' + why(r).slice(0, 200)}`);
const why = (r) => r.fails.join(' | ') || r.last;
let next = 0;
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  while (next < LIST.length) {
    const t = LIST[next++], r = await run(browser, t); results.push(r); say(r);
    if (NOTES && r.verdict === 'pass') appendFileSync(NOTES, JSON.stringify(note({ t, name: t.name, asked: ASKED, all: ALL, sha: process.env.SHA ?? '' })) + '\n');
  }
}));
if (process.env.RERUN) {
  for (const r of results.filter(broken)) {
    console.log(`again, alone: ${r.file}`);
    const r2 = await run(browser, LIST.find((t) => t.name === r.file)); say(r2);
    if (!broken(r2)) Object.assign(r, { verdict: 'flaky', last: `failed once, then passed: ${why(r)}`, fails: [] });
    else Object.assign(r, r2);
  }
}
const wrong = results.filter((r) => WOULD.has(r.file) && (broken(r) || r.verdict === 'flaky'));
for (const r of wrong) console.log(`KEPT ${r.verdict === 'flaky' ? 'flaky' : 'WRONG'}: ${r.file} would have kept its pass from ${WOULD.get(r.file).slice(0, 10)}`);
await browser.close();
server.close();
const count = (v) => results.filter((r) => r.verdict === v).length;
console.log(`\n${results.length} pages in ${((Date.now() - t0) / 60000).toFixed(1)} min, ${AT_ONCE} at once: ${count('pass')} passed, ${count('FAIL')} failed, ${count('look')} to look at, ${count('timeout')} timed out${count('flaky') ? `, ${count('flaky')} flaky` : ''}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const cell = (x) => x.replace(/[|\n<]/g, ' ').slice(0, 300), odd = results.filter((r) => r.verdict !== 'pass' && r.verdict !== 'look');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `**${count('pass')} of ${results.length} pages passed**\n\n${odd.length ? `| Page | | What |\n| --- | --- | --- |\n${odd.map((r) => `| ${r.file} | ${r.verdict} | ${cell(why(r))} |`).join('\n')}\n\n` : ''}${wrong.map((r) => `Would have kept its pass from ${WOULD.get(r.file).slice(0, 10)}, but ${r.verdict === 'flaky' ? 'was flaky' : 'failed twice'}: ${r.file}\n\n`).join('')}`);
}
process.exit(count('FAIL') + count('timeout') ? 1 : 0);
