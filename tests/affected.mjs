// Which test pages a change touches: every page of tests.js that loads a changed file, directly or through
// other files. The pull request check (.github/workflows/browser-tests.yml) runs just those (docs/testing.md).
//
//   node tests/affected.mjs < changed-files.txt     the pages, one a line
//   node tests/affected.mjs --self-test             its own checks (tests/check-lists.mjs runs them on GitHub)
//
// How it knows: it reads every quoted text in a page, script or style that is the path of a file in the repo
// (imports, src, href, fetch, an iframe's page), and follows those. A path put together at run time
// (`../src/ships/models/${id}/`) counts as everything under its fixed part. Read too widely it runs a page too
// many, never one too few; what it cannot see at all, the nightly run of every page finds.
// Only words (*.md, docs/, LICENSE) or only Android's own code (android/) touch no page.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEXT = /\.(html|js|mjs|css|json)$/;
const RUNNER = ['tests/run-all.mjs', 'tests/affected.mjs', 'tests/shares.mjs', '.github/workflows/browser-tests.yml']; // a change to the runner itself: every page

// What one file names: { files, folders }. all: a Set of the repo's files; dirs: a Set of its folders.
export function namesOf(file, src, all, dirs) {
  const files = new Set(), folders = new Set(), here = posix.dirname(file);
  // from the file's own folder; a script also runs in a page of games/ or tests/, whose paths start at the page
  const bases = [here, 'games', 'tests', '.'];
  for (const m of src.matchAll(/(["'`])((?:(?!\1)[^\n\\]){2,300})\1|url\(\s*([^'")\s]+)\s*\)/g)) {
    // `${base}src/ships/...`: what stands before the path only says how deep the page is
    const raw = (m[2] ?? m[3]).replace(/^\$\{[^}]*\}\/?/, ''), hole = raw.indexOf('${');
    const text = (hole >= 0 ? raw.slice(0, hole) : raw).split(/[?#]/)[0];
    if (!/[./]/.test(text) || /\s/.test(text) || /^[a-z]+:|^\/\//i.test(text)) continue;
    for (const base of bases) {
      const p = posix.normalize(posix.join(base, text));
      if (p.startsWith('..') || p === '.' || p === './') continue;
      if (all.has(p)) files.add(p);
      else if (hole >= 0 || text.endsWith('/')) {
        const dir = p.endsWith('/') ? p.slice(0, -1) : posix.dirname(p);
        if (dir.includes('/') && dirs.has(dir)) folders.add(dir + '/');
      }
    }
  }
  return { files, folders };
}

export function affected({ changed, pages, all, read }) {
  if (changed.some((f) => RUNNER.includes(f))) return [...pages];
  const real = changed.filter((f) => !/\.md$|^docs\/|^LICENSE|^android\/|^server\/|^\.github\//.test(f));
  if (!real.length) return [];
  const known = new Set(all), dirs = new Set(), memo = new Map();
  for (const f of all) for (let d = posix.dirname(f); d !== '.'; d = posix.dirname(d)) dirs.add(d);
  for (const f of real) known.add(f); // a deleted file still counts for whoever names it
  const names = (f) => { if (!memo.has(f)) memo.set(f, TEXT.test(f) ? namesOf(f, read(f) ?? '', known, dirs) : { files: new Set(), folders: new Set() }); return memo.get(f); };
  return pages.filter((page) => {
    const seen = new Set([page]), queue = [page];
    while (queue.length) {
      const f = queue.pop();
      if (real.includes(f)) return true;
      // the start page's lists name every test page and card: they are read as data there, not loaded
      if (f === 'tests.js' || f === 'home.js') continue;
      // a game's Back link names the start page too: only a test page that opens it itself follows it
      if (f === 'index.html' && !names(page).files.has(f)) continue;
      // the games hub's list likewise: its .html are links, a test that opens one names it itself
      const n = f === 'games/list.js' ? { files: [...names(f).files].filter((x) => !x.endsWith('.html')), folders: names(f).folders } : names(f);
      if (real.some((c) => [...n.folders].some((d) => c.startsWith(d)))) return true;
      // test-touch.js opens the floater, only for the pages that ask it to
      const skip = f === 'tests/test-touch.js' && !/openOverlay/.test(read(page) ?? '') ? 'overlay.html' : '';
      for (const x of n.files) if (x !== skip && !seen.has(x)) { seen.add(x); queue.push(x); }
    }
    return false;
  });
}

// Its own checks: [name, ok] pairs.
export function selfTest() {
  const repo = {
    'tests/a.html': '<script type="module">import { x } from "../src/x.js"; frame.src = `../games/g.html?t=${n}`;</script>',
    'tests/b.html': '<link rel="stylesheet" href="../ui/b.css">',
    'src/x.js': "export { y } from './y.js';", 'src/y.js': '',
    'games/g.html': '<script type="module" src="ship.js"></script>', 'games/ship.js': 'load(`${base}src/models/${id}/${id}.glb`)',
    'src/models/hauler/hauler.glb': '', 'ui/b.css': "src: url('../media/f.ttf')", 'media/f.ttf': '', 'docs/x.md': '', 'tests.js': '',
    'tests/c.html': '<script type="module">import { L } from "../games/list.js";</script>', 'games/list.js': "import './icons.js'; export const L = [{ page: 'g.html' }];", 'games/icons.js': '',
  };
  const run = (...changed) => affected({ changed, pages: ['tests/a.html', 'tests/b.html', 'tests/c.html'], all: Object.keys(repo), read: (f) => repo[f] }).join();
  return [
    ['affected: a file imported by an imported file runs the page', run('src/y.js') === 'tests/a.html'],
    ['affected: a page in a frame, and a model whose path is made at run time', run('games/ship.js') === 'tests/a.html' && run('src/models/hauler/hauler.glb') === 'tests/a.html'],
    ['affected: a new model in that folder too', run('src/models/miner/miner.glb') === 'tests/a.html'],
    ['affected: a font named by a style', run('media/f.ttf') === 'tests/b.html'],
    ['affected: the test page itself', run('tests/b.html') === 'tests/b.html'],
    ['affected: words alone run nothing, the runner itself runs everything', run('docs/x.md') === '' && run('tests/run-all.mjs') === 'tests/a.html,tests/b.html,tests/c.html'],
    ['affected: the games hub\'s list does not run the pages it links to, but what it loads', run('games/list.js', 'games/icons.js') === 'tests/c.html' && run('games/g.html') === 'tests/a.html'],
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--self-test')) {
    const r = selfTest(); for (const [n, ok] of r) console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}`);
    process.exit(r.every(([, ok]) => ok) ? 0 : 1);
  }
  const ROOT = fileURLToPath(new URL('../', import.meta.url));
  const { TESTS } = await import(pathToFileURL(ROOT + 'tests.js'));
  const all = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(Boolean);
  const changed = readFileSync(0, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
  const read = (f) => { try { return readFileSync(ROOT + f, 'utf8'); } catch { return null; } };
  for (const p of affected({ changed, pages: TESTS.map((t) => t.file), all, read })) console.log(p);
}
