// The iPad app's own page and what it needs, put into the app before it is built (docs/ipad-app.md):
//
//   node ios/tools/home.mjs <out dir> <build>      the page, its style, fonts and pictures, and the list of packs with the build in it
//   node ios/tools/home.mjs list <file> <build>    only that list (ios/packs.json), to be signed (android/tools/sign-sets.mjs) and published
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const packs = (build) => { const { packs: all, ...head } = JSON.parse(readFileSync(join(ROOT, 'ios/packs.json'), 'utf8')); return { ...head, core: build, build, packs: all }; };
// what the page loads: ui/brand.css names the two fonts
export const files = () => ['games/ipad.html', 'test-errors.js', 'ui/brand.css', ...new Set([...readFileSync(join(ROOT, 'ui/brand.css'), 'utf8').matchAll(/url\(['"]?\.\.\/([^'")?]+)/g)].map((m) => m[1])), ...packs(0).packs.map((p) => p.art).filter(Boolean)];

export function home(out, build) {
  rmSync(out, { recursive: true, force: true });
  for (const f of files()) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(ROOT, f), join(out, f)); }
  writeFileSync(join(out, 'packs.json'), JSON.stringify(packs(build)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [a, b, c] = process.argv.slice(2), list = a === 'list', build = Number(list ? c : b);
  if (!a || !Number.isInteger(build) || build < 1) { console.error('usage: node home.mjs <out dir> <build> | list <file> <build>'); process.exit(2); }
  if (list) writeFileSync(b, JSON.stringify(packs(build))); else home(a, build);
  console.log(list ? `the list of packs: ${b}` : `the app's own page: ${files().length} files in ${a}`);
}
