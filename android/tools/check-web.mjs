// Checks the web files copied into the app (copyWeb in each app's build.gradle.kts):
// every file the app's pages load, and everything those import, must be there.
// A file the copy rules leave out makes a page fail on the phone only (Phex
// 2026-12-13: packs/list.js was left out, the floater showed a red box).
//
//   node android/tools/check-web.mjs <web dir> [page.html ...]
//
// Pages default to the dice apps'. Follows <script src>, module
// imports (static, import('...') with a plain string, and a worker's new URL('...', import.meta.url)), relative only.
// Exit code 1 and a list when something is missing.
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';

export const APP_PAGES = ['games/dice.html'];

const COMMENT = /\/\*[\s\S]*?\*\/|(^|[^:'"\\])\/\/.*$/gm;
const IMPORT = /(?:^|[\s;}])(?:import|export)\s*(?:[^'";=()]*?\sfrom\s*)?['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)|\bnew URL\(\s*['"]([^'"]+\.m?js)['"]\s*,\s*import\.meta\.url\s*\)/g; // the last: a worker
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

const local = (spec) => !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(spec) && !spec.startsWith('/');

function importsOf(code) {
  const out = [];
  for (const m of code.replace(COMMENT, '$1').matchAll(IMPORT)) out.push(m[1] ?? m[2] ?? m[3]);
  return out.filter((spec) => local(spec) && /^\.\.?\//.test(spec));   // a bare name ('three') comes from the page's importmap, not the app's files
}

export function checkWeb(root, pages = APP_PAGES) {
  const missing = new Map(); // file -> who wanted it
  const seen = new Set();
  const queue = [];
  const want = (file, by) => {
    const clean = file.split(/[?#]/)[0];
    if (seen.has(clean)) return;
    seen.add(clean);
    if (!existsSync(clean)) { missing.set(relative(root, clean), relative(root, by)); return; }
    if (clean.endsWith('.js') || clean.endsWith('.mjs')) queue.push(clean);
  };
  for (const page of pages) {
    const file = join(root, page);
    if (!existsSync(file)) { missing.set(page, '(app page)'); continue; }
    const html = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    for (const [, attrs, body] of html.matchAll(SCRIPT)) {
      const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
      if (src) { if (local(src)) want(resolve(dirname(file), src), file); } else {
        for (const spec of importsOf(body)) want(resolve(dirname(file), spec), file);
      }
    }
  }
  while (queue.length) {
    const file = queue.shift();
    for (const spec of importsOf(readFileSync(file, 'utf8'))) want(resolve(dirname(file), spec), file);
  }
  return { missing: [...missing].map(([file, by]) => ({ file, by })), checked: seen.size, files: [...seen].map((f) => relative(root, f)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [root, ...pages] = process.argv.slice(2);
  if (!root) { console.error('usage: node check-web.mjs <web dir> [page.html ...]'); process.exit(2); }
  const { missing, checked } = checkWeb(resolve(root), pages.length ? pages : APP_PAGES);
  for (const m of missing) console.log(`missing: ${m.file}  (wanted by ${m.by})`);
  console.log(missing.length ? `${missing.length} of ${checked} files missing` : `${checked} files, all there`);
  process.exit(missing.length ? 1 : 0);
}
