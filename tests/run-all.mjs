// Run every page in tests.js headless and judge it like the start page's Run all.
//
//   PW_MODULES=<folder>/node_modules node tests/run-all.mjs [pages at once] [part of a file name]
//   SHOW_OUT=1 also prints each page's whole #out (every check line).
//
// PW_MODULES: a node_modules with playwright, three@0.170.0 and cannon-es@0.20.0,
// installed outside the repo, e.g.
//   mkdir -p ~/pw-bench && cd ~/pw-bench && npm init -y && npm install playwright three@0.170.0 cannon-es@0.20.0
// The repo is served from disk on http://pt.test/ (byte ranges for audio);
// cdn.jsdelivr.net/npm is served from PW_MODULES; every other request is refused.
// Pages at once: 1 by default. Timing checks (dice, catch flick, playfield, Last Man
// Standing) flake when many run at once; rerun a failed one alone before calling it broken.
// Verdicts as on the start page: pass, FAIL, look (no pass/fail: open it to look), and
// timeout (still running at the page's limit). Exit code: 1 when a page failed or timed out.

import { createRequire } from 'node:module';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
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
const LIST = TESTS.filter((t) => !ONLY || t.file.includes(ONLY));
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
};

function serve(route, file) {
  if (!existsSync(file) || statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
  const body = readFileSync(file), type = MIME[extname(file)] || 'application/octet-stream';
  const range = route.request().headers().range?.match(/bytes=(\d+)-(\d*)/);
  if (range) {
    const a = +range[1], b = range[2] ? +range[2] : body.length - 1;
    return route.fulfill({ status: 206, headers: { 'content-type': type, 'content-range': `bytes ${a}-${b}/${body.length}`, 'accept-ranges': 'bytes' }, body: body.subarray(a, b + 1) });
  }
  return route.fulfill({ status: 200, headers: { 'content-type': type, 'accept-ranges': 'bytes' }, body });
}

async function run(browser, t) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 } });
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.host === 'pt.test') return serve(route, join(REPO, decodeURIComponent(u.pathname)));
    if (u.host === 'cdn.jsdelivr.net' && u.pathname.startsWith('/npm/')) {
      return serve(route, join(NM, u.pathname.slice(5).replace(/^(@[^/]+\/)?([^/@]+)@[^/]+/, '$1$2')));
    }
    return route.abort();
  });
  const page = await ctx.newPage(), start = Date.now(), limit = t.limit || 20000;
  // the same waiting and judging as runOne / judge in index.html
  const read = () => page.evaluate(() => ({
    out: document.getElementById('out')?.textContent.trim() ?? '',
    hasOut: !!document.getElementById('out'),
    box: [...document.querySelectorAll('pre')].find((p) => p.textContent.startsWith('ERROR'))?.textContent.trim() ?? '',
    complete: document.readyState === 'complete',
  })).catch(() => null);
  let last = null, steady = 0, finished = false, completeAt = null;
  try { await page.goto('http://pt.test/' + t.file, { timeout: limit, waitUntil: 'commit' }); } catch { /* judged below */ }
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
  return { file: t.file, verdict, s: (Date.now() - start) / 1000, fails, last: end };
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--enable-unsafe-swiftshader'] });
const results = [], t0 = Date.now();
let next = 0;
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  while (next < LIST.length) {
    const r = await run(browser, LIST[next++]);
    results.push(r);
    console.log(`${r.verdict.padEnd(7)} ${r.s.toFixed(1).padStart(6)} s  ${r.file}${r.verdict === 'pass' ? '' : '  ' + (r.fails.join(' | ') || r.last).slice(0, 200)}`);
  }
}));
await browser.close();
const count = (v) => results.filter((r) => r.verdict === v).length;
console.log(`\n${results.length} pages in ${((Date.now() - t0) / 60000).toFixed(1)} min, ${AT_ONCE} at once: ${count('pass')} passed, ${count('FAIL')} failed, ${count('look')} to look at, ${count('timeout')} timed out`);
process.exit(count('FAIL') + count('timeout') ? 1 : 0);
