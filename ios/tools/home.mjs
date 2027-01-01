// The iPad app's own page and its list of games (docs/ipad-app.md), for the app and for its updates without a new app:
//
//   node ios/tools/home.mjs <out dir> <build>             into the app before it is built: the page, all it loads, all pictures, the list
//   node ios/tools/home.mjs set <out dir> <build>         the same as a signed download: web-home.json, web-home.bin (sign-sets.mjs signs it)
//   node ios/tools/home.mjs list <file> <build> [<core>]  only the list (ios/packs.json), to be signed; core: the newest app, if it is not this build
//   node ios/tools/home.mjs native                        a hash of the app's own code: the same as in the released list = no new app needed
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkWeb } from '../../android/tools/check-web.mjs';
import { STAY, webSet } from '../../android/tools/web-set.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), PAGE = 'games/ipad.html';
// what the page may ask of the app: raised together with `level` in HomeView.swift when the page needs something new from it. An app with a
// lower one keeps the page it has
export const LEVEL = 1;

export function native(root = ROOT) {
  const files = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'xcuserdata' ? [] : files(`${dir}/${e.name}`)) : [`${dir}/${e.name}`]));
  const h = createHash('sha256'); for (const f of ['ios/Pointella', 'ios/Pointella.xcodeproj'].flatMap(files).filter((f) => !f.includes('/.')).sort()) h.update(f).update(readFileSync(join(root, f)));
  return h.digest('hex').slice(0, 16);
}
export const packs = (build, core = build) => { const { packs: all, ...head } = JSON.parse(readFileSync(join(ROOT, 'ios/packs.json'), 'utf8')); return { ...head, core, build, native: native(), packs: all }; };
/** What the list shows: every pack, or each of its items. */
export const shown = (all) => all.flatMap((p) => (p.items ?? [p]));
export const pictures = () => [...new Set(shown(packs(0).packs).flatMap((p) => [p.art, p.tile, p.logo]).filter(Boolean))];
// what the page loads: its scripts and what they import; ui/brand.css names the two fonts
export const files = () => [...new Set([PAGE, ...checkWeb(ROOT, [PAGE]).files, 'ui/brand.css', ...[...readFileSync(join(ROOT, 'ui/brand.css'), 'utf8').matchAll(/url\(['"]?\.\.\/([^'")?]+)/g)].map((m) => m[1]), ...pictures()])];

export function home(out, build) {
  rmSync(out, { recursive: true, force: true });
  for (const f of files()) { mkdirSync(dirname(join(out, f)), { recursive: true }); cpSync(join(ROOT, f), join(out, f)); }
  writeFileSync(join(out, 'packs.json'), JSON.stringify(packs(build)));
}
export function homeSet(out, build) {
  const web = mkdtempSync(join(tmpdir(), 'home-'));
  try {
    home(web, build); const l = webSet({ app: 'home', web, out, build, tag: 'ipad', native: String(LEVEL), keep: [] }), big = l.files.filter((f) => f.stay);
    if (big.length) throw new Error(`over ${STAY / 1e6} MB, make it smaller: ${big.map((f) => f.path).join(', ')}`);
    return l;
  } finally { rmSync(web, { recursive: true, force: true }); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), what = ['set', 'list', 'native'].includes(a[0]) ? a.shift() : 'home', [out, build, core] = [a[0], Number(a[1]), a[2] ? Number(a[2]) : undefined];
  if (what === 'native') { console.log(native()); process.exit(0); }
  if (!out || ![build, core ?? 1].every((n) => Number.isInteger(n) && n > 0)) { console.error('usage: node home.mjs [set] <out dir> <build> | list <file> <build> [<core>] | native'); process.exit(2); }
  if (what === 'list') { writeFileSync(out, JSON.stringify(packs(build, core))); console.log(`the list of games: ${out}`); }
  else if (what === 'set') { const l = homeSet(out, build); console.log(`the app's own page as a set: ${l.files.length} files, ${(l.bundle.size / 1e6).toFixed(1)} MB`); }
  else { home(out, build); console.log(`the app's own page: ${files().length} files in ${out}`); }
}
