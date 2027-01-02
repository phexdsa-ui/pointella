// Checks that every page's JavaScript parses and that the start page's lists
// (tests.js, home.js) are well formed. Run by CI on every push and pull
// request, and by the Pages workflow before it publishes, so one stray quote
// can't empty the start page again.
//
//   node tests/check-lists.mjs            check the repo
//   node tests/check-lists.mjs --self-test also check that a broken list is caught
//
// Prints "ok   ..." / "FAIL ..." lines and "N checks, all passed" (or
// "N checks, K FAILED"); exits 1 on a failure.

import { execFileSync, spawnSync } from 'node:child_process';
import { createHash, createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { selfTest as affectedTest } from './affected.mjs';
import { selfTest as sharesTest } from './shares.mjs';
import { selfTest as keptTest } from './kept.mjs';
import { fileKey } from '../src/chars/visemes.js';
import { APP_PAGES, checkWeb } from '../android/tools/check-web.mjs';
import { RIGGED, SMALL } from '../src/chars/cast/rigged.js';
import { BUNDLES } from '../android/tools/res-bundles.mjs';
import { globRe, splitRes } from '../android/tools/split-res.mjs';
import { nativeId, webSet } from '../android/tools/web-set.mjs';
import { GAME_APPS, appFiles } from '../android/tools/game-apps.mjs';
import { readList, wrongs } from '../src/story/film-list.js';
import { LEVEL, files as homeFiles, pictures, shown } from '../ios/tools/home.mjs';
import { appKey, signFile } from '../android/tools/sign-sets.mjs';
import { LANGS, allProblems, textProblems } from './texts.mjs';
import { takeOut, takeOutAssets, takeOutOfGame } from './off-site.mjs';
import { SHIPS, offSite } from '../src/ships/ships.js';
import { FLEETS } from '../games/lms/fleets.js';
import { FLAG_IDS } from '../games/lms/rules.js';
import { coverProblems } from '../games/lms/covers.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let count = 0;
let failed = 0;
function check(name, ok, detail = '') {
  count++;
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${!ok && detail ? `\n     ${detail.split('\n').join('\n     ')}` : ''}`);
}

// Parses source as a module (or a plain script), returns '' or the error.
export function parseError(source, module = true) {
  const args = module ? ['--input-type=module', '--check'] : ['--check', '-'];
  const r = spawnSync(process.execPath, args, { input: source, encoding: 'utf8' });
  if (r.status === 0) return '';
  const lines = r.stderr.split('\n');
  const msg = lines.find((l) => /Error/.test(l)) || 'does not parse';
  const at = lines[0]?.match(/:(\d+)$/)?.[1];
  return at ? `${msg} (line ${at})` : msg;
}

// A page's own key, a viewer page's (viewer.js puts it in .vw-top).
const hasFullKey = (html) => /data-ic="full"|fullKey\(|fullCorner\(/.test(html) || /ui\/(viewer|model-page)\.js/.test(html) && /class="vw-top"|workshop\.css/.test(html);
const isModule = (src) => /^\s*(import|export)\b/m.test(src);

// Inline <script> blocks of a page: { module, code, line }.
export function inlineScripts(html) {
  const found = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (let m; (m = re.exec(html));) {
    if (/\bsrc\s*=/.test(m[1])) continue;
    const type = m[1].match(/\btype\s*=\s*["']?([^"'\s>]+)/)?.[1] || '';
    if (type && type !== 'module' && !/javascript/.test(type)) continue;
    const line = html.slice(0, m.index).split('\n').length;
    found.push({ module: type === 'module', code: m[2], line });
  }
  return found;
}

// What is wrong with the start page's lists; [] when nothing.
export function listProblems({ GROUPS, NEWEST, TESTS }, home, exists = () => true) {
  const bad = [];
  if (!Array.isArray(GROUPS) || !GROUPS.length) bad.push('GROUPS is empty');
  if (!Array.isArray(TESTS) || !TESTS.length) bad.push('TESTS is empty');
  if (!Number.isInteger(NEWEST) || NEWEST < 1) bad.push('NEWEST is not a positive number');
  const groups = new Set((GROUPS || []).map((g) => g.id));
  const seen = new Set();
  (TESTS || []).forEach((t, i) => {
    const at = `TESTS[${i}] ${t?.file || ''}`;
    for (const k of ['file', 'title', 'group', 'about']) {
      if (typeof t?.[k] !== 'string' || !t[k]) bad.push(`${at}: no ${k}`);
    }
    if (t?.group && !groups.has(t.group)) bad.push(`${at}: unknown group "${t.group}"`);
    if (t?.file && seen.has(t.file)) bad.push(`${at}: listed twice`);
    if (t?.file) seen.add(t.file);
    if (t?.file && !exists(t.file)) bad.push(`${at}: file missing`);
    if (t?.card && !exists(t.card)) bad.push(`${at}: card ${t.card} missing`);
    if (t?.limit !== undefined && !(t.limit > 0)) bad.push(`${at}: bad limit`);
  });
  if (home) {
    if (!Array.isArray(home.FEATURED) || !home.FEATURED.length) bad.push('FEATURED is empty');
    if (!Array.isArray(home.NEWS) || !home.NEWS.length) bad.push('NEWS is empty');
    (home.NEWS || []).forEach((n, i) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(n?.date || '')) bad.push(`NEWS[${i}]: bad date`);
      if (typeof n?.text !== 'string' || !n.text) bad.push(`NEWS[${i}]: no text`);
      if (n?.page && !exists(n.page)) bad.push(`NEWS[${i}]: page ${n.page} missing`);
    });
    (home.FEATURED || []).forEach((f, i) => {
      if (!['apk', 'page', 'video', 'image'].includes(f?.kind)) bad.push(`FEATURED[${i}]: unknown kind`);
      for (const k of ['file', 'card', 'video', 'poster', 'icon', 'image']) {
        if (f?.[k] && !exists(f[k])) bad.push(`FEATURED[${i}]: ${k} ${f[k]} missing`);
      }
    });
  }
  return bad;
}


// The shared lists merge by keeping both sides (.gitattributes, merge=union). A line both sides changed, or one side
// took out, then stays in its old form too: the twins. [] when none.
export function twins({ gaps = '', readme = '', news = [] }) {
  const bad = [], twice = (what, keys) => { const seen = new Set(); for (const k of keys) { if (seen.has(k)) bad.push(`${what}: twice "${k}"`); seen.add(k); } };
  twice('docs/gaps.md', gaps.split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2, 62)));
  // a merge can put a new open line at the end of the file, below Solved, where nobody looks
  for (const l of (gaps.split('\n## Solved\n')[1] ?? '').split('\n')) if (/^- (?!\d{4}-\d\d-\d\d: )/.test(l)) bad.push(`docs/gaps.md: an open line under Solved "${l.slice(2, 62)}"`);
  twice('docs/README.md', [...readme.matchAll(/^\| \[([^\]]+)\]/gm)].map((m) => m[1]));
  twice('home.js NEWS', news.map((n) => `${n.date} ${n.text}`.slice(0, 80)));
  return bad;
}

// CLAUDE.md's reference, "Skills and tools": every skill of .claude/skills and every script of the repo stands there, and what stands there exists.
// files: all of the repo's; skill(name): its SKILL.md. The parts of tools/blender/ count as one. [] when nothing.
export function referenceProblems({ claude = '', files = [], skill = () => '' }) {
  const text = claude.split('\n## ').find((s) => s.startsWith('Skills and tools')) ?? '', named = new Set([...text.matchAll(/`([^`]+)`/g)].flatMap((m) => m[1].split(/\s+/))), bad = [];
  const tools = files.filter((f) => /\.(mjs|py|sh)$/.test(f) && !f.startsWith('tools/blender/')), skills = files.map((f) => f.match(/^\.claude\/skills\/([^/]+)\/SKILL\.md$/)?.[1]).filter(Boolean);
  for (const f of tools) if (!named.has(f) && !named.has(f.split('/').pop())) bad.push(`${f} is not in CLAUDE.md, "Skills and tools"`);
  for (const s of skills) { if (!named.has(s)) bad.push(`the skill ${s} is not in CLAUDE.md, "Skills and tools"`); if (!new RegExp(`^---\\nname: "?${s}"?\\ndescription: \\S`).test(skill(s))) bad.push(`the skill ${s} does not begin with its name and description`); }
  for (const n of named) if (/\.(mjs|py|sh)$/.test(n) && !files.some((f) => f === n || f.endsWith('/' + n))) bad.push(`CLAUDE.md names ${n}, which is not there`);
  for (const [, n] of text.matchAll(/^\| `([\w-]+)` \|/gm)) if (!skills.includes(n)) bad.push(`CLAUDE.md names the skill ${n}, which is not there`);
  return bad;
}

// The dice apps (android/dice) copy only the files listed in their build.gradle.kts and the three.js addon folders
// that android/tools/fetch-vendor.sh keeps. What games/dice.html imports and they leave out is a 404 in the app
// (2026-12-15: games/head-shapes.js). Returns what is missing: [] when nothing.
// Last Man Standing's app (android/lms) the same way, from games/lms.html: its <script src>, <link href> and the
// fonts its style sheet loads count too (tags: true).
export function diceApkMissing({ read, start = 'games/dice.html', gradle, vendor = '', gradlePath = 'android/dice/build.gradle.kts', tags = false }) {
  const want = new Set(), addons = new Set(), seen = new Set();
  const norm = (base, rel) => { const parts = base.split('/').slice(0, -1); for (const x of rel.split('/')) { if (x === '..') parts.pop(); else if (x !== '.') parts.push(x); } return parts.join('/'); };
  const walk = (f) => {
    if (seen.has(f)) return; seen.add(f);
    const src = read(f); if (src == null) return;
    const specs = [...src.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
    if (tags && f.endsWith('.html')) for (const m of src.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/g)) specs.push(m[1].startsWith('.') ? m[1] : './' + m[1]);
    if (tags && f.endsWith('.css')) for (const m of src.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) if (m[1].startsWith('.')) specs.push(m[1]);
    for (const spec of specs) {
      if (spec.startsWith('three/addons/')) addons.add(spec.split('/')[2]);
      else if (spec.startsWith('./') || spec.startsWith('../')) { const to = norm(f, spec.split(/[?#]/)[0]); want.add(to); walk(to); }
    }
  };
  walk(start);
  const globs = [...gradle.matchAll(/include\(([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
  const hit = (f) => globs.some((g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '.*').replace(/(?<!\.)\*/g, '[^/]*') + '$').test(f));
  const dirs = (vendor.match(/for d in ([^;]+);/) || [, ''])[1].trim().split(/\s+/);
  for (const m of vendor.matchAll(/cp [^\n]*examples\/jsm\/(\w+)\/[\w.-]+\.js /g)) dirs.push(m[1]);   // single addon files copied by name (the glTF loader)
  for (const m of vendor.matchAll(/for f in [^\n]*examples\/jsm\/(\w+)\/\$f\.js"/g)) dirs.push(m[1]);   // a few files of one folder
  return [...[...want].filter((f) => !hit(f)).map((f) => `${f} is not in ${gradlePath}`),
    ...[...addons].filter((d) => !dirs.includes(d)).map((d) => `three/addons/${d}/ is not kept by android/tools/fetch-vendor.sh`)];
}

// Every voice file needs its mouth shapes (Phex: "creating a shapes file is mandatory in our pipeline"): each
// src/chars/voices/<character>/<key>.ogg has an entry in that folder's mouth.json, made from this very recording
// (its fileKey) and not empty. Without one the mouth only opens and shuts with the loudness. voices is
// { character: { key: bytes } }, mouths { character: mouth.json's object or null }. Returns what is wrong: [] when nothing.
export function shapesMissing(voices, mouths) {
  const out = [];
  for (const [id, files] of Object.entries(voices)) {
    const M = mouths[id];
    for (const [key, bytes] of Object.entries(files)) {
      const m = M?.[key];
      if (!m) out.push(`${id}/${key}.ogg has no mouth shapes`);
      else if (m[0] !== fileKey(bytes)) out.push(`${id}/${key}.ogg has shapes from another recording`);
      else if (!m[1]) out.push(`${id}/${key}.ogg has empty mouth shapes`);
    }
  }
  return out;
}

// ---- the repo ----

const files = execFileSync('git', ['ls-files', '*.js', '*.mjs', '*.html'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter((f) => f && !f.startsWith('android/'));
let parsed = 0;
for (const f of files) {
  const src = readFileSync(join(ROOT, f), 'utf8');
  if (f.endsWith('.html')) {
    for (const s of inlineScripts(src)) {
      const err = parseError(s.code, s.module);
      parsed++;
      if (err) check(`${f} (script at line ${s.line}) parses`, false, err);
    }
  } else {
    const err = parseError(src, f.endsWith('.mjs') || isModule(src));
    parsed++;
    if (err) check(`${f} parses`, false, err);
  }
}
check(`all ${parsed} scripts in ${files.length} files parse`, failed === 0);
{ // new files count before they are committed, too
  const repo = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((f) => f && existsSync(join(ROOT, f)));
  const bad = referenceProblems({ claude: readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8'), files: repo, skill: (s) => readFileSync(join(ROOT, '.claude/skills', s, 'SKILL.md'), 'utf8') });
  check('CLAUDE.md names every skill and every tool of the repo, and only those', !bad.length, bad.join('\n'));
  // git leaves hooks out of a clone, so this is where a clone without them shows (docs/names.md)
  if (!process.env.CI) check('the name check runs before each commit (if not: node tools/names.mjs setup)', spawnSync('git', ['config', 'core.hooksPath'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim() === '.githooks');
}

let tests = null;
let home = null;
try { tests = await import(pathToFileURL(join(ROOT, 'tests.js'))); check('tests.js loads', true); } catch (e) { check('tests.js loads', false, e.message); }
try { home = await import(pathToFileURL(join(ROOT, 'home.js'))); check('home.js loads', true); } catch (e) { check('home.js loads', false, e.message); }
if (tests) {
  const problems = listProblems(tests, home, (p) => existsSync(join(ROOT, p.split(/[?#]/)[0])));
  check(`the start page's lists are well formed (${tests.TESTS?.length} tests, ${home?.NEWS?.length} news)`, !problems.length, problems.join('\n'));
}

{
  const rd = (f) => readFileSync(join(ROOT, f), 'utf8');
  const two = twins({ gaps: rd('docs/gaps.md'), readme: rd('docs/README.md'), news: home?.NEWS });
  check('after a merge that kept both sides: no line in twice (gaps, docs list, news), none open under Solved', !two.length, two.join('\n'));
}

// The phone check (tests/phone-checks.js): its pages are there, and each check still has its gap in docs/gaps.md
// (a gap that is closed takes its check with it).
export function phoneProblems({ checks, gaps, exists }) {
  return checks.flatMap((c) => [
    ...(c.page && !exists(c.page.split(/[?#]/)[0]) ? [`${c.id}: ${c.page} is missing`] : []),
    ...(!gaps.split('\n## Solved\n')[0].split('\n').some((l) => l.startsWith(`- ${c.gap}`)) ? [`${c.id}: no line in docs/gaps.md begins "${c.gap}"`] : []),
  ]);
}
{
  const { CHECKS } = await import(pathToFileURL(join(ROOT, 'tests/phone-checks.js')));
  const bad = phoneProblems({ checks: CHECKS, gaps: readFileSync(join(ROOT, 'docs/gaps.md'), 'utf8'), exists: (p) => existsSync(join(ROOT, p)) });
  check(`the phone check's ${CHECKS.length} checks have their page and their gap`, !bad.length, bad.join('\n'));
}

// Every dice app after the first (android/dice productFlavors) is its own app on the phone, so it needs its own
// launcher icon in src/<flavour>/res/mipmap-*: without one it shows the first app's icon (2026-12-17: Pointella
// Tower looked just like Pointella Dice). Returns what is missing or the same as main's: [] when nothing.
export const ICON_DENSITIES = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
export function flavourIconProblems({ gradle, bytes }) {
  const flavours = [...gradle.matchAll(/create\("([\w-]+)"\)/g)].map((m) => m[1]);
  const out = [];
  for (const f of flavours.slice(1)) {
    for (const dpi of ICON_DENSITIES) {
      for (const name of ['ic_launcher.png', 'ic_launcher_foreground.png']) {
        const own = bytes(`android/dice/src/${f}/res/mipmap-${dpi}/${name}`);
        const main = bytes(`android/dice/src/main/res/mipmap-${dpi}/${name}`);
        if (!own) out.push(`${f} has no mipmap-${dpi}/${name}`);
        else if (main && Buffer.compare(own, main) === 0) out.push(`${f}'s mipmap-${dpi}/${name} is the same as main's`);
      }
    }
  }
  return out;
}

{
  const rd = (f) => { try { return readFileSync(join(ROOT, f), 'utf8'); } catch { return null; } };
  const miss = diceApkMissing({ read: rd, gradle: rd('android/dice/build.gradle.kts') || '', vendor: rd('android/tools/fetch-vendor.sh') || '' });
  check('the dice apps carry every file games/dice.html imports (and the three.js addons it uses)', !miss.length, miss.join('\n'));
  const lms = diceApkMissing({ read: rd, start: 'games/lms.html', gradle: rd('android/lms/build.gradle.kts') || '', gradlePath: 'android/lms/build.gradle.kts', tags: true, vendor: rd('android/tools/fetch-vendor.sh') || '' });
  check('the Last Man Standing app carries every file games/lms.html loads (scripts, imports, styles, fonts)', !lms.length, lms.join('\n'));
  const words = allProblems();
  check(`every text of Last Man Standing is in all its languages (${LANGS.join(', ')}; docs/lms/languages.md)`, LANGS.length >= 6 && !words.length, words.slice(0, 40).join('\n') + (words.length > 40 ? `\n... and ${words.length - 40} more: node tests/texts.mjs` : ''));
  const lmsKts = rd('android/lms/build.gradle.kts') || '', langFiles = execFileSync('git', ['ls-files', 'games/lms/lang'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && !f.endsWith('/extra.js'));
  const langMiss = diceApkMissing({ read: (f) => (f === 'x.html' ? langFiles.map((l) => `<script src="${l}"></script>`).join('') : rd(f)), start: 'x.html', gradle: lmsKts, gradlePath: 'android/lms/build.gradle.kts', tags: true });
  check('the Last Man Standing app carries every language, with its letters', langFiles.length >= LANGS.length + 1 && !langMiss.length, langMiss.join('\n'));
  const brawl = diceApkMissing({ read: rd, start: 'games/brawl.html', gradle: rd('android/lms/build.gradle.kts') || '', gradlePath: 'android/lms/build.gradle.kts', tags: true, vendor: rd('android/tools/fetch-vendor.sh') || '' });
  check('and every file of Brawl, which the Aerie opens', !brawl.length, brawl.join('\n'));
  for (const [page, name] of [['games/race.html', 'Gate Racer'], ['games/relic.html', 'the Relic dealer'], ['games/dice.html', 'the dice table']]) { const m = diceApkMissing({ read: rd, start: page, gradle: lmsKts, gradlePath: 'android/lms/build.gradle.kts', tags: true, vendor: rd('android/tools/fetch-vendor.sh') || '' }); check(`and every file of ${name}, which a fair opens`, !m.length, m.join('\n')); }
  check('... with the ships and voices they load by name', /"game-apps\.mjs", "add", "race,relic"/.test(lmsKts) && BUNDLES.lms.findIndex((b) => b.id === 'racers') < BUNDLES.lms.findIndex((b) => b.id === 'ships'));
  // 293 files, 4 MB: with them in it the app was over its 30 MB
  const tales = BUNDLES.lms.find((b) => b.id === 'stories'), lost = (tales?.files ?? []).filter((f) => !existsSync(join(ROOT, f)) || !lmsKts.includes(`"${f}"`));
  check('the voices of the crew\'s stories are downloaded once, not in the APK; each is there and in the app\'s list', tales?.files.length > 250 && !tales.each && !lost.length, lost.join('\n'));
  const sim = diceApkMissing({ read: rd, start: 'games/battle-sim.html', gradle: rd('android/lms/build.gradle.kts') || '', gradlePath: 'android/lms/build.gradle.kts', tags: true, vendor: rd('android/tools/fetch-vendor.sh') || '' });
  check('and every file of the battle simulator, which the Aerie opens too', !sim.length, sim.join('\n'));
  const inside = diceApkMissing({ read: rd, start: 'games/interior-designer.html', gradle: rd('android/lms/build.gradle.kts') || '', gradlePath: 'android/lms/build.gradle.kts', tags: true, vendor: rd('android/tools/fetch-vendor.sh') || '' });
  const lmsGlobs = [...(rd('android/lms/build.gradle.kts') || '').replace(/\/\/ .*$/gm, '').matchAll(/include\(([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => globRe(x[1])));
  const crewFiles = SMALL.flatMap((id) => [`${id}-small.glb`, RIGGED[id].rigged, RIGGED[id].lines, 'views/face.json'].map((f) => `src/chars/cast/models/${id}/${f}`)), noCrew = crewFiles.filter((f) => !lmsGlobs.some((r) => r.test(f)));
  check('... with the crew aboard, their small models downloaded once, when the rooms are first opened', !noCrew.length && BUNDLES.lms.some((b) => b.each && SMALL.every((id) => b.files.some((g) => globRe(g).test(`src/chars/cast/models/${id}/${id}-small.glb`)))), noCrew.join('\n'));
  check('and every file of your mothership\'s rooms, which your frame opens', !inside.length, inside.join('\n'));
  const simGradle = rd('android/sim/build.gradle.kts') || '', simApp = diceApkMissing({ read: rd, start: 'games/battle-sim.html', gradle: simGradle, gradlePath: 'android/sim/build.gradle.kts', tags: true, vendor: rd('android/tools/fetch-vendor.sh') || '' });
  check('the battle simulator\'s own app carries every file its page loads', !simApp.length, simApp.join('\n'));
  check('... and writes its build into version.js before its pages become a set, for the fps details', simGradle.indexOf('"version.js").writeText') > 0 && simGradle.indexOf('"version.js").writeText') < simGradle.indexOf('listOf("web-set.mjs"'));
  const simShips = [...simGradle.matchAll(/"src\/ships\/game\/([^"]+)"/g)].map((m) => globRe(m[1])), shipFiles = Object.values(FLEETS).flatMap((f) => [f.ms, ...FLAG_IDS.map((x) => `${f.flags}-${x}`), ...f.fleet]).flatMap((id) => [`${id}.bin`, `${id}.webp`]);
  const fine = shipFiles.filter((f) => !Object.values(FLEETS).some((x) => f.startsWith(`${x.ms}.`)));
  check('... and every fleet ship and flagship has its finer model for the Details slider, in a bundle that comes one at a time', fine.every((f) => existsSync(join(ROOT, 'src/ships/game-high', f))) && ['lms', 'sim'].every((a) => BUNDLES[a].find((b) => b.files.includes('src/ships/game-high/*'))?.each), fine.filter((f) => !existsSync(join(ROOT, 'src/ships/game-high', f))).join(' '));
  check('... and every ship of all the factions, and nothing else of the map', shipFiles.every((f) => existsSync(join(ROOT, 'src/ships/game', f)) && simShips.some((r) => r.test(f))) && !simShips.some((r) => r.test('kraken.bin') || r.test('station.bin') || r.test('raider.bin')), shipFiles.filter((f) => !simShips.some((r) => r.test(f))).join('\n'));
  const bin = (f) => { try { return readFileSync(join(ROOT, f)); } catch { return null; } };
  const icons = flavourIconProblems({ gradle: rd('android/dice/build.gradle.kts') || '', bytes: bin });
  check('every dice app after the first has its own launcher icon (Pointella Tower)', !icons.length, icons.join('\n'));
}

// ---- the films' shelf (games/films.json, docs/films.md): the app reads the site's copy, so it must say what the films are ----
{
  let list = null, bad = []; try { const x = JSON.parse(readFileSync(join(ROOT, 'games/films.json'), 'utf8')); list = readList(x); if (list.length !== x.films.length) bad.push('an entry cannot be read (id, title), or is there twice'); bad.push(...wrongs(list)); for (const f of list) if (!f.branch && !existsSync(join(ROOT, `thumbs/films/${f.id}.webp`))) bad.push(`no picture thumbs/films/${f.id}.webp`); } catch (e) { bad.push(e.message); }
  check('games/films.json names every film, with its own words, length and size, and a picture', !bad.length, bad.join('\n'));
}

// ---- the mini-games' own apps (android/games, docs/game-apps.md): each is complete, and its big files leave the APK ----
{
  const read = (f) => { try { return readFileSync(join(ROOT, f), 'utf8'); } catch { return ''; } };
  const gradle = read('android/games/build.gradle.kts'), ci = read('.github/workflows/android-overlay.yml'), bad = [], seen = new Map();
  for (const [id, A] of Object.entries(GAME_APPS)) {
    let files = []; try { files = appFiles(ROOT, id); } catch (e) { bad.push(e.message); continue; }
    const res = A.bundles.map((b) => b.files.map(globRe)), big = files.filter((f) => /\.(glb|mp3)$/.test(f) || statSync(join(ROOT, f)).size > 1e6);
    for (const f of big) if (!res.some((r) => r.some((x) => x.test(f)))) bad.push(`${id}: ${f} stays in the APK`);
    if (A.tool && ![A.page, ...(A.pages ?? []).filter((p) => p.includes('designer'))].every((p) => /toolApp\(\)/.test(read(p)))) bad.push(`${id}: its page does not call toolApp (games/game-app.js)`);
    if (!A.module && new RegExp(`"${id}"[^)]*`).test(/plays = setOf\(([^)]*)\)/.exec(gradle)?.[1] ?? '') === !!A.tool) bad.push(`${id}: a game is in "plays" in build.gradle.kts, a tool is not`);
    if (files.length - files.filter((f) => res.some((r) => r.some((x) => x.test(f)))).length > 600 && !A.stay) bad.push(`${id}: hundreds of small files would come with every update: name them in stay`);
    for (const [i, r] of res.entries()) if (!files.some((f) => r.some((x) => x.test(f)))) bad.push(`${id}: its bundle ${A.bundles[i].id} is empty`);
    const src = A.module ? `android/${A.module}/src/main` : `android/games/src/${id}`, xml = read(`${src}/res/values/dice.xml`), said = (n) => new RegExp(`name="${n}"[^>]*>([^<]+)<`).exec(xml)?.[1];
    for (const [n, v] of [['dice_page', A.page], ['dice_release', A.release], ['dice_apk', A.apk]]) if (said(n) !== v) bad.push(`${id}: ${n} is ${said(n)}, not ${v}`);
    if (A.module ? !read(`${src}/AndroidManifest.xml`).includes(`android:label="${A.name}"`) || !read('android/settings.gradle.kts').includes(`":${A.module}"`) : !gradle.includes(`"${id}" to "${A.name}"`)) bad.push(`${id}: not in android/games/build.gradle.kts as ${A.name}`);
    if (A.module ? !ci.includes(`gh release create ${A.release} ${A.apk} `) || !ci.includes(`--title "${A.name}"`) : !ci.includes('gh release create "$release" "games-apks/$apk"')) bad.push(`${id}: the workflow does not publish it as ${A.release}, ${A.apk}, ${A.name}`);
    if (!home?.FEATURED?.some?.((f) => f.apks?.some((a) => a.release === A.release && a.asset === A.apk) || f.releases?.includes(A.release) && f.asset === A.apk)) bad.push(`${id}: no link to its app in home.js`);
    for (const dpi of ICON_DENSITIES) for (const n of ['ic_launcher.png', 'ic_launcher_foreground.png']) {
      const f = `${src}/res/mipmap-${dpi}/${n}`, b = existsSync(join(ROOT, f)) ? createHash('sha256').update(readFileSync(join(ROOT, f))).digest('hex') : null;
      if (!b) bad.push(`${id} has no mipmap-${dpi}/${n}`); else if (seen.has(b)) bad.push(`${f} is the same as ${seen.get(b)}`); seen.set(b, f);
    }
  }
  { // Pointella Assets and the apps that read from it agree on its name (docs/assets-app.md)
    const J = 'java/com/phex/dotface', app = /APP = "([^"]+)"/.exec(read(`android/shell/src/main/${J}/SharedRes.java`))?.[1], store = read('android/store/src/main/AndroidManifest.xml');
    check('Pointella Assets: its id, its provider and what the other apps look for are the same', !!app && read('android/store/build.gradle.kts').includes(`applicationId = "${app}"`) && store.includes(`android:authorities="${app}.files"`)
      && read('android/shell/src/main/AndroidManifest.xml').includes(`<package android:name="${app}" />`), app);
    check('... and it answers only apps with our key', (read(`android/store/src/main/${J}/AssetsProvider.java`).match(/\) (?:throws \w+ )?\{\n        ours\(\);/g) ?? []).length === 2);
  }
  { const list = execFileSync(process.execPath, [join(ROOT, 'android/tools/game-apps.mjs'), 'list'], { encoding: 'utf8' }).trim().split('\n').map((l) => l.split('\t')), own = Object.entries(GAME_APPS).filter(([, A]) => !A.module);
    check('what the workflow builds and publishes from: every game and tool once, six words each, no quotes that end its text', list.length === own.length && own.every(([id, A], i) => list[i].length === 6 && list[i].slice(0, 5).join() === [id, A.release, A.apk, A.page, A.name].join() && !/undefined|["`$\\]/.test(list[i][5])), list.map((l) => l.join(' ')).join('\n')); }
  check(`the mini-games', the tools' apps and Pointella Assets (${Object.keys(GAME_APPS).join(', ')}) carry all their pages load, with their own names, icons and releases`, !bad.length, bad.join('\n'));
}

// ---- Android's XML: no "--" inside a comment, the APK build stops there (2026-12-25) ----
export const xmlDashes = (text) => [...text.matchAll(/<!--([\s\S]*?)-->/g)].some((m) => m[1].includes('--'));
{
  const xml = execFileSync('git', ['ls-files', 'android/*.xml'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean), bad = xml.filter((f) => xmlDashes(readFileSync(join(ROOT, f), 'utf8')));
  check(`Android's ${xml.length} XML files have no "--" in a comment`, xml.length > 20 && !bad.length, bad.join('\n'));
  check('self-test: such a comment is caught', xmlDashes('<a/><!-- see --in-t -->') && !xmlDashes('<!-- a - b --><a/><!-- c -->'));
}

// ---- the licence notices name only files that are here (2026-12-28: the head's files had left, its lines had not) ----
// a path starts with one of our folders; * and <name> stand for anything, so the folder before them has to be there
function noticePathsGone(text, exists) {
  const paths = [...text.matchAll(/`((?:android|docs|games|media|models-full|packs|ig|server|src|tests|thumbs|ui|\.github)\/[^`\s]*)`/g)].map((m) => m[1]);
  return [...new Set(paths)].filter((p) => !exists(/[*<{]/.test(p) ? p.slice(0, p.search(/[*<{]/)).replace(/[^/]*$/, '') : p));
}
for (const f of ['NOTICE.md', 'THIRD_PARTY_NOTICES.md']) {
  const gone = noticePathsGone(readFileSync(join(ROOT, f), 'utf8'), (p) => existsSync(join(ROOT, p)));
  check(`${f} names only files that are here`, !gone.length, gone.join(', '));
}

// ---- the Pointella app moved to phexdsa-ui/pointella-floater: nothing here publishes an older one over it (docs/app-updates.md) ----
{
  const ci = readFileSync(join(ROOT, '.github/workflows/android-overlay.yml'), 'utf8');
  check('the release "app" holds the app from pointella-floater, no build from here', ci.includes('android/tools/moved-app.sh') && !/TAG=app\b|release create (app|packs)\b|FILES="pointella\.apk/.test(ci));
}

// ---- the apps' big files are taken out of the APK, each into a bundle (docs/resources.md) ----
{
  const res = Object.values(BUNDLES.lms).flatMap((b) => b.files.map(globRe));
  const listed = [...readFileSync(join(ROOT, 'android/lms/build.gradle.kts'), 'utf8').matchAll(/"([^"*]+\.(?:glb|mp3))"/g)].map((m) => m[1]);
  const inApk = listed.filter((f) => !res.some((r) => r.test(f)));
  check(`the Last Man Standing app downloads its models and music once (${listed.length} files)`, listed.length > 20 && !inApk.length, inApk.join('\n'));
  const web = mkdtempSync(join(tmpdir(), 'res-')), put = (f, s) => { mkdirSync(dirname(join(web, f)), { recursive: true }); writeFileSync(join(web, f), s); };
  try {
    put('web/m/a/x.glb', 'X'); put('web/m/b/x.glb', 'X'); put('web/m/b/y.glb', 'YY'); put('web/page.js', '1');
    const l = splitRes([{ id: 'models', title: 'T', files: ['m/*/*.glb'] }, { id: 'none', files: ['none/**'] }], join(web, 'web'), join(web, 'out'));
    const x = createHash('sha256').update('X').digest('hex');
    check('the build moves big files out under their hash and lists them', l.files['m/a/x.glb'].sha === x && l.files['m/b/y.glb'].size === 2 && l.files['m/b/x.glb'].bundle === 'models' && !l.bundles.none &&
      !existsSync(join(web, 'web/m/a/x.glb')) && existsSync(join(web, 'web/page.js')) && readdirSync(join(web, 'out')).length === 2 && readFileSync(join(web, 'out', x), 'utf8') === 'X' &&
      JSON.parse(readFileSync(join(web, 'web/res-list.json'), 'utf8')).files['m/b/x.glb'].sha === x);
    let refused = false; try { splitRes([{ id: 'code', files: ['*.js'] }], join(web, 'web'), join(web, 'out')); } catch { refused = existsSync(join(web, 'web/page.js')); }
    check('... and refuses scripts and pages', refused);
  } finally { rmSync(web, { recursive: true, force: true }); }
}

// ---- a workflow that downloads the repo by hand gives up on a hung download and tries again (docs/testing.md) ----
{
  const dir = join(ROOT, '.github/workflows'), bad = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).flatMap((f) => readFileSync(join(dir, f), 'utf8').split('\n').map((l, i) => [l, `${f}:${i + 1}`])).filter(([l]) => /\bgit fetch\b/.test(l) && !/for n in .*timeout \d+ git fetch/.test(l)).map(([, at]) => at);
  check('every workflow gives up on a hung download of the repo and tries again', !bad.length, bad.join('\n'));
}

// ---- the newer ships' models stay out of the published site (docs/resources.md, "Left in the repo") ----
{
  const lms = readFileSync(join(ROOT, 'android/lms/build.gradle.kts'), 'utf8'), flown = Object.keys(SHIPS).filter((id) => lms.includes(`src/ships/models/${id}/`));
  check('the ships the game itself flies are on its site', flown.length >= 4 && !flown.some(offSite), flown.filter(offSite).join('\n'));
  const site = mkdtempSync(join(tmpdir(), 'site-')), put = (f, s) => { mkdirSync(dirname(join(site, f)), { recursive: true }); writeFileSync(join(site, f), s); };
  try {
    for (const f of ['src/ships/ships.js', 'src/beasts/beasts.js', 'src/builds/builds.js', 'games/lms/ship-art.js', 'src/res/keep.js', 'src/res/steady.js']) put(f, readFileSync(join(ROOT, f), 'utf8'));
    for (const id of ['dart', 'dusk-dart']) for (const x of ['', '-low']) put(`src/ships/models/${id}/${id}${x}.glb`, 'M');
    put('models-full/ships/dusk-dart.glb', 'F'); put('src/ships/game-high/dart.bin', 'H'); put('src/ships/game/dart.bin', 'L');
    put('src/beasts/models/maw/maw.glb', 'M'); put('src/builds/models/drill/drill.glb', 'M'); put('src/beasts/game/maw.bin', 'L');
    const gone = await takeOut(site), is = (f) => existsSync(join(site, f));
    check('the Pages build leaves the newer fleets and the full models out, the fight\'s finer ships, the monsters and the buildings too, and nothing else', gone.length === 6 && !is('src/beasts/models/maw/maw.glb') && !is('src/builds/models/drill/drill.glb') && is('src/beasts/game/maw.bin') && !is('models-full') && !is('src/ships/game-high') && is('src/ships/game/dart.bin') && !is('src/ships/models/dusk-dart/dusk-dart.glb') && is('src/ships/models/dart/dart.glb') && is('src/ships/models/dart/dart-low.glb'), gone.join('\n'));
    const opening = readFileSync(join(ROOT, 'games/lms/opening-3d.js'), 'utf8'), game = join(site, 'lms');
    for (const id of [...flown, 'frigate']) put(`lms/src/ships/models/${id}/${id}.glb`, 'M');
    put('lms/src/beasts/models/maw/maw.glb', 'M'); put('lms/src/ships/game/dart.bin', 'M'); put('lms/src/ships/game-high/dart.bin', 'H');
    const none = takeOutOfGame(game); put('lms/games/lms/opening-3d.js', opening); put('lms/games/lms/ship-art.js', readFileSync(join(ROOT, 'games/lms/ship-art.js'), 'utf8'));
    const out = takeOutOfGame(game).map((g) => g[0]).sort().join();
    check('... and in the released game all but the ships its opening flies', !none.length && out === 'src/beasts/models/maw/maw.glb,src/ships/game-high,src/ships/models/frigate/frigate.glb' && flown.every((id) => is(`lms/src/ships/models/${id}/${id}.glb`)) && is('lms/src/ships/game/dart.bin'), out);
    put('m/a.glb', 'A'); put('m/new.glb', 'N'); put('res.json', JSON.stringify({ v: 1, files: { 'm/a.glb': 'ha', 'm/far.glb': 'hf', 'm/new.glb': 'hn' } }));
    put('old/m/a.glb', 'A'); put('old/res.json', '{"v":1,"files":{"m/a.glb":"ha"}}'); put('old/src/res/keep.js', 'an older release');
    const have = new Set(['ha', 'hf']), away = takeOutAssets(site, have).map((g) => g[0]).join(), older = takeOutAssets(join(site, 'old'), have);
    check('what the assets site has is left out and named in the list, a file it has not yet stays', away === 'm/a.glb' && !is('m/a.glb') && is('m/new.glb') && JSON.parse(readFileSync(join(site, 'res.json'), 'utf8')).assets.join() === 'ha,hf');
    check('... a release that does not know that site keeps all', !older.length && is('old/m/a.glb'));
  } finally { rmSync(site, { recursive: true, force: true }); }
}

// ---- an app's pages and scripts as one signed set (docs/resources.md, "Pages and scripts") ----
{
  const dir = mkdtempSync(join(tmpdir(), 'set-')), put = (f, s) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), s); };
  try {
    put('web/page.html', 'P'); put('web/src/a.js', 'AA'); put('web/big.mp3', Buffer.alloc(1_000_001)); put('web/voices/v.ogg', 'V');
    const l = webSet({ app: 'app', web: join(dir, 'web'), out: join(dir, 'out'), build: 7, tag: 'app', native: 'n', keep: [globRe('voices/*.ogg')] });
    const bin = readFileSync(join(dir, 'out/web-app.bin')), mine = JSON.parse(readFileSync(join(dir, 'web/web-list.json'), 'utf8'));
    check('a set holds the pages and scripts, big files and those an app names (its voices) stay in the APK', gunzipSync(bin).toString() === 'PAA' && l.files.map((f) => f.path).join() === 'big.mp3,page.html,src/a.js,voices/v.ogg' && l.files[3].stay && !!mine.stay['voices/v.ogg'] &&
      l.files[0].stay && mine.stay['big.mp3'] === l.files[0].sha && l.bundle.sha === createHash('sha256').update(bin).digest('hex') && !l.files.some((f) => f.path === 'web-list.json'));
    put('android/app/src/main/A.java', '1'); put('android/shell/src/main/B.java', '1'); put('android/app/src/test/T.java', '1'); put('android/lms/C.java', '1');
    const id = () => nativeId(join(dir, 'android'), 'app'), one = id();
    put('android/app/src/test/T.java', '2'); put('android/app/build/x', '2'); put('android/lms/C.java', '2');
    const same = id() === one; put('android/shell/src/main/B.java', '2');
    check('a set fits only the same Android part (tests and other apps do not count)', same && id() !== one);
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }), pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
    const file = join(dir, 'out/web-app.json');
    signFile(file, pem, publicKey.export({ type: 'spki', format: 'der' }).toString('base64'));
    let other = false; try { signFile(file, pem); } catch { other = true; }
    check('a list is signed, and only with the key the apps know', verify('sha256', readFileSync(file), publicKey, Buffer.from(readFileSync(`${file}.sig`, 'utf8'), 'base64')) && other && createPublicKey({ key: Buffer.from(appKey(), 'base64'), type: 'spki', format: 'der' }).asymmetricKeyType === 'ec');
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const silent = ['games/lms/ui.js'].filter((f) => !/\nwindow\.__started = true;[^\n]*\n(<\/script>\s*)?$/.test(readFileSync(join(ROOT, f), 'utf8')));
  check('the pages the apps start on say so as their last line (else the app drops a new set)', !silent.length, silent.join('\n'));
}

// ---- every voice file has its mouth shapes ----
{
  const V = join(ROOT, 'src/chars/voices'), voices = {}, mouths = {};
  let n = 0;
  for (const id of readdirSync(V, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    const oggs = readdirSync(join(V, id)).filter((f) => f.endsWith('.ogg'));
    if (!oggs.length) continue;
    voices[id] = Object.fromEntries(oggs.map((f) => [f.slice(0, -4), readFileSync(join(V, id, f))]));
    n += oggs.length;
    const mj = join(V, id, 'mouth.json');
    mouths[id] = existsSync(mj) ? JSON.parse(readFileSync(mj, 'utf8')) : null;
  }
  const bad = shapesMissing(voices, mouths);
  check(`all ${n} voice files have their mouth shapes (else run src/chars/voices/visemes.mjs, docs/voices.md)`, bad.length === 0,
    bad.slice(0, 12).join('\n') + (bad.length > 12 ? `\n... and ${bad.length - 12} more` : ''));
}

// ---- a long test page runs in parts on GitHub (tests/parts.js, docs/testing.md): one that did not split would run whole in every part ----
{
  const { TESTS } = await import('../tests.js'), long = TESTS.filter((t) => t.parts > 1), text = (f) => readFileSync(join(ROOT, f), 'utf8');
  const whole = long.filter((t) => !/\bmine\(|\bshare\(/.test(text(t.file)) && !/ships-each\.js/.test(text(t.file))).map((t) => t.file);
  check('every test page with `parts` in tests.js is written in parts', long.length > 0 && !whole.length, whole.join('\n'));
  const lost = TESTS.filter((t) => !(t.parts > 1) && /from '\.\/parts\.js'/.test(text(t.file))).map((t) => t.file);
  check('every page written in parts has `parts` in tests.js', !lost.length, lost.join('\n'));
}

// ---- shared code reaches into no game (CLAUDE.md, "File layout"): the old ones that still do, by file. This list only gets shorter ----
{
  const OLD = { 'src/chars/gear/pieces.js': ['crest', 'wings'], 'src/chars/gear/portraits.mjs': ['commander'], 'src/chars/voices/lines.js': ['opening-lines', 'words'], 'src/chars/voices/render.mjs': ['rules'], 'src/chars/voices/visemes.mjs': ['rules'], 'src/station/view.js': ['galaxy'] };
  const code = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'src', 'ui'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => /\.m?js$/.test(f) && !f.includes('/models/') && existsSync(join(ROOT, f)));
  const seen = code.flatMap((f) => [...readFileSync(join(ROOT, f), 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"`][./]+\/games\/(?:[\w-]+\/)*([\w-]+)\.js/g)].map((m) => [f, m[1]]));
  const bad = seen.filter(([f, n]) => !OLD[f]?.includes(n)).map((x) => x.join(' loads ')), gone = Object.entries(OLD).flatMap(([f, l]) => l.filter((n) => !seen.some(([a, b]) => a === f && b === n)).map((n) => `${f}: ${n}`));
  check('src/ and ui/ load nothing out of a game, but for the old ones listed here', code.length > 100 && !bad.length, bad.join('\n'));
  check('and that list names only what is still there', !gone.length, gone.join('\n'));
}

// ---- Pointella Launcher (android/launcher, docs/launcher.md): built, checked, signed and published, and its question-and-answer door is the page's ----
{
  const text = (f) => readFileSync(join(ROOT, f), 'utf8'), flow = text('.github/workflows/android-overlay.yml'), home = text('android/launcher/src/main/java/com/phex/dotface/HomeActivity.java'), page = text('games/ipad.html');
  check('Pointella Launcher is built, its page checked, its set signed, and both published', text('android/settings.gradle.kts').includes('":launcher"') && ['check-web.mjs android/launcher/', 'web-launcher.json', 'launcher-debug.apk pointella-launcher.apk', 'gh release create launcher pointella-launcher.apk $WEB_LAUNCHER'].every((x) => flow.includes(x)));
  check('... and a new list or picture publishes it', ["'ios/packs.json'", "'thumbs/ipad/**'"].every((x) => flow.includes(x)));
  const asks = [...new Set([...page.matchAll(/(?:ask\(|do: )'(\w+)'/g), ...page.matchAll(/run\([^()]*, '(\w+)'/g)].map((m) => m[1]))], lost = asks.filter((x) => !home.includes(`case "${x}"`));
  check('... and Android answers all that the page asks', asks.length >= 6 && !lost.length, `${asks} | not: ${lost}`);
}

// ---- the iPad app (ios/, docs/ipad-app.md) takes the sets of our Android apps: both sides agree on the key, the releases and the names ----
{
  const swift = ['PackSet', 'PackStore'].map((f) => readFileSync(join(ROOT, `ios/Pointella/${f}.swift`), 'utf8')).join('\n'), up = readFileSync(join(ROOT, 'android/tools/upload-res.sh'), 'utf8'), list = JSON.parse(readFileSync(join(ROOT, 'ios/packs.json'), 'utf8'));
  check('the iPad app knows the same key as the Android apps', /static let key = "([^"]+)"/.exec(swift)?.[1] === appKey());
  check('... and looks for big files in the releases the upload fills', /static let tags = \[(.*?)\]/.exec(swift)?.[1].replace(/[",]/g, '') === /^tags=\((.*)\)/m.exec(up)?.[1]);
  const file = (page) => page.split('?')[0], text = (f) => readFileSync(join(ROOT, f), 'utf8'), what = shown(list.packs), ids = (l) => l.map((p) => p.id), twice = (l) => l.filter((x, i) => l.indexOf(x) !== i), tabs = ids(list.tabs), bad = [];
  for (const p of list.packs) {
    const own = `android/${p.app}/src/main/res/values/dice.xml`; // an app with a module of its own says its release there
    if (!(p.app === p.release || GAME_APPS[p.app]?.release === p.release || (existsSync(join(ROOT, own)) && new RegExp(`"dice_release"[^>]*>${p.release}<`).test(text(own))))) bad.push(`${p.id}: no release of ours`); if (GAME_APPS[p.app] && GAME_APPS[p.app].page !== file(p.page)) bad.push(`${p.id}: not the page of its app`);
    for (const x of [p.page, ...(p.items ?? []).map((i) => i.page)]) if (!existsSync(join(ROOT, file(x)))) bad.push(`${p.id}: no ${x}`); else if (!/__started|gameApp\(|toolApp\(|lms\/ui\.js|sim\/main\.js/.test(text(file(x)))) bad.push(`${p.id}: ${x} never says __started, so the app takes it for broken`);
    if (!tabs.includes(p.tab)) bad.push(`${p.id}: no tab ${p.tab}`); bad.push(...twice(ids(p.items ?? [])).map((x) => `${p.id}: ${x} twice`));
  }
  for (const x of what) for (const k of ['title', 'short', 'text', 'art', 'tile']) if (!x[k]) bad.push(`${x.id}: no ${k}`); for (const f of pictures()) if (!existsSync(join(ROOT, f))) bad.push(`no ${f}`);
  check('... and everything it shows has a page that says it runs, a release of ours, a tab, words and pictures', list.packs.some((p) => p.id === 'lms' && p.branch === 'live') && !bad.length && !twice(ids(list.packs)).length, [...bad, ...twice(ids(list.packs))].join('\n'));
  { const on = ids(list.packs.find((p) => p.id === 'films').items), all = ids(JSON.parse(text('games/films.json')).films.filter((f) => !f.branch)), not = Object.values(GAME_APPS).filter((A) => A.release !== 'assets' && !list.packs.some((p) => p.release === A.release)).map((A) => A.name);
    check('... every film of games/films.json and every game and tool with an app of its own is on it', all.join() === on.join() && !not.length, `films: ${all} | there: ${on} | not there: ${not}`); }
  check('... and page and app agree on what the page may ask (LEVEL in ios/tools/home.mjs)', Number(/static let level = (\d+)/.exec(text('ios/Pointella/HomeView.swift'))?.[1]) === LEVEL);
  check('... and the server lets each of them in that plays online', readFileSync(join(ROOT, 'server/lms/main.js'), 'utf8').includes("'pointella://lms'"));
  const home = homeFiles(), lost = home.filter((f) => !existsSync(join(ROOT, f)));
  const big = home.filter((f) => !lost.includes(f) && readFileSync(join(ROOT, f)).length > 1e6); // over 1 MB a file would not be in the page's own download
  check('... and its own page has all its files, none of them over 1 MB', home.length >= 40 && !lost.length && !big.length, [...lost, ...big].join(', '));
}

// ---- full screen is a standard feature of every page (docs/ui-patterns.md, "Full screen") ----
{
  const OTHER = { 'games/lms.html': 'the disc in its HUD (games/lms/ui.js), checked by tests/test-lms.html', 'games/assets.html': 'only in its app', 'games/ipad.html': 'only in its app', 'games/battle-film.html': "the video's own key", 'games/promo.html': 'full from the first tap' };
  const bad = readdirSync(join(ROOT, 'games')).filter((f) => f.endsWith('.html')).map((f) => `games/${f}`).filter((f) => !(f in OTHER) && !hasFullKey(readFileSync(join(ROOT, f), 'utf8')));
  { const bad = ['games/lms.html', 'games/lms/hud.css'].flatMap((f) => coverProblems(readFileSync(f, 'utf8'))); check('every full screen view of Last Man Standing says whether it covers the map (games/lms/covers.js)', !bad.length, bad.join(', ')); }
  check('every page in games/ has a full screen key (ui/viewer.js, or fullKey / fullCorner in ui/fullscreen.js)', !bad.length, bad.join(', '));
}

// ---- a long press marks nothing blue (an iPad's text selection, Phex's photo of 2027-01-01; docs/ui-patterns.md, "Nothing to select") ----
{
  const TEXT = { 'games/index.html': 'a list of links', 'games/lms-privacy.html': 'a text to read', 'games/lms-signin.html': 'a code to copy', 'games/studio.html': 'a tool on a computer, with a console', 'games/assets.html': 'a list of files' };
  const off = (css) => /(^|[\s,}])body\s*\{[^}]*-webkit-user-select:\s*none/.test(css), shared = off(readFileSync(join(ROOT, 'ui/viewer.css'), 'utf8'));
  const bad = readdirSync(join(ROOT, 'games')).filter((f) => f.endsWith('.html')).map((f) => `games/${f}`).filter((f) => { const s = readFileSync(join(ROOT, f), 'utf8'); return !(f in TEXT) && !off(s) && !(shared && s.includes('ui/viewer.css')); });
  check('on no page in games/ does a long press select words (ui/viewer.css, or -webkit-user-select: none on its body)', !bad.length, bad.join(', '));
}

// ---- the checks catch what broke the start page (2026-12-14) ----

if (process.argv.includes('--self-test')) {
  for (const [name, ok] of [...affectedTest(), ...sharesTest(), ...keptTest()]) check(`self-test: ${name}`, ok);
  const broken = "export const TESTS = [\n  { file: 'a.html', title: 'A', group: 'core', about: 'the table's right side' },\n];\n";
  check('self-test: an unescaped quote in a list is caught', /line 2/.test(parseError(broken)));
  check('self-test: the escaped quote parses', parseError(broken.replace("table's", "table\\'s")) === '');
  check('self-test: a broken inline module is caught', inlineScripts('<script type="module">\nconst a = {;\n</script>').some((s) => parseError(s.code, s.module)));
  check('self-test: script src and JSON blocks are skipped', inlineScripts('<script src="x.js"></script><script type="application/json">{</script>').length === 0);
  const G = [{ id: 'core' }];
  check('self-test: a good list has no problems', listProblems({ GROUPS: G, NEWEST: 1, TESTS: [{ file: 'a', title: 'A', group: 'core', about: 'x' }] }).length === 0);
  check('self-test: unknown group, missing file and doubles are caught',
    listProblems({ GROUPS: G, NEWEST: 1, TESTS: [{ file: 'a', title: 'A', group: 'nope', about: 'x' }, { file: 'a', title: 'A', group: 'core', about: 'x' }] }, null, () => false).length === 4);
  const page = { 'games/dice.html': "<script type=module>import {a} from './head-shapes.js';import {B} from 'three/addons/objects/MarchingCubes.js';</script>", 'games/head-shapes.js': "import {H} from './dice-head.js';" };
  check('self-test: a file the dice app leaves out is caught (games/head-shapes.js, 2026-12-15)', diceApkMissing({ read: (f) => page[f] ?? '', gradle: 'include("games/dice.html", "games/dice-head.js")', vendor: 'for d in geometries math; do' }).join() === 'games/head-shapes.js is not in android/dice/build.gradle.kts,three/addons/objects/ is not kept by android/tools/fetch-vendor.sh');
  const lmsPage = { 'games/lms.html': '<script src="../test-errors.js"></script><link rel="stylesheet" href="../ui/brand.css"><script type="module" src="lms/ui.js"></script>', 'ui/brand.css': "src: url('../media/fonts/F.ttf')", 'games/lms/ui.js': "import { x } from './rules.js';" };
  check('self-test: a file the Last Man Standing app leaves out is caught (script, style, font, import)', diceApkMissing({ read: (f) => lmsPage[f] ?? '', start: 'games/lms.html', gradle: 'include("games/lms.html", "games/lms/ui.js")', gradlePath: 'L', tags: true }).sort().join() === 'games/lms/rules.js is not in L,media/fonts/F.ttf is not in L,test-errors.js is not in L,ui/brand.css is not in L');
  check('self-test: ... and none when listed', diceApkMissing({ read: (f) => page[f] ?? '', gradle: 'include("games/*.js", "games/dice.html")', vendor: 'for d in geometries objects; do' }).length === 0);
  { const all = new Map([['Fleet {n}', null], ['{n} ship', 2], ['Close', null]]), good = { 'Fleet {n}': 'Flota {n}', '{n} ship': { one: '{n} statek', few: '{n} statki', many: '{n} statków', other: '{n} statku' }, Close: 'Zamknij' };
    const bad = (more, less) => { const w = { ...good, ...more }; if (less) delete w[less]; return textProblems('pl', w, all).length; };
    check('self-test: a text a language misses, one too many, a lost gap and a missing plural form are caught', [bad(), bad({}, 'Close'), bad({ Old: 'Stary' }), bad({ 'Fleet {n}': 'Flota' }), bad({ '{n} ship': { one: '{n} statek' } })].join() === '0,1,1,1,3', [bad(), bad({}, 'Close'), bad({ Old: 'Stary' }), bad({ 'Fleet {n}': 'Flota' }), bad({ '{n} ship': { one: '{n} statek' } })].join()); }
  check('self-test: a gap, a doc and a news line in twice are caught', twins({ gaps: '- A b\n- A b\n- C', readme: '| [x.md](x.md) | a |\n| [x.md](x.md) | b |', news: [{ date: 'd', text: 't' }, { date: 'd', text: 't' }] }).length === 3);
  const ref = '# x\n\n## Skills and tools: here\n\n| `fly` | a |\n\n- `tools/a.mjs`, `b.py`\n\n## Next\n`c.sh`', at = ['tools/a.mjs', 'x/b.py', '.claude/skills/fly/SKILL.md'], fly = () => '---\nname: "fly"\ndescription: "Use it"\n---';
  check('self-test: a reference that names every skill and tool is fine', !referenceProblems({ claude: ref, files: at, skill: fly }).length);
  check('self-test: a tool or a skill it leaves out, one that has left, and a skill with no description are caught', [[...at, 'c.sh'], [...at, '.claude/skills/new/SKILL.md'], at.slice(1), at.slice(0, 2)].every((files) => referenceProblems({ claude: ref, files, skill: fly }).length)
    && referenceProblems({ claude: ref, files: at, skill: () => 'text' }).length === 1);
  check('self-test: an open line under Solved is caught', twins({ gaps: '- A\n\n## Solved\n\n- 2026-12-22: b\n- C' }).length === 1);
  check('self-test: ... and different ones are not', !twins({ gaps: '- A\n- B', readme: '| [x.md](x.md) |\n| [y.md](y.md) |', news: [{ date: 'd', text: 't' }] }).length);
  check('self-test: a phone check with no page and no gap is caught', phoneProblems({ checks: [{ id: 'a', page: 'x.html?q', gap: 'A' }], gaps: '- B', exists: () => false }).length === 2);
  const g2 = 'create("crosses") {} create("tower") {}';
  const A = Buffer.from('a'), B = Buffer.from('b');
  check('self-test: a dice app with the first app\'s icon, or none, is caught (Pointella Tower, 2026-12-17)',
    flavourIconProblems({ gradle: g2, bytes: (f) => (f.includes('/main/') ? A : f.includes('xxxhdpi') ? null : A) }).length === 10);
  check('self-test: ... and none when it has its own', flavourIconProblems({ gradle: g2, bytes: (f) => (f.includes('/main/') ? A : B) }).length === 0);
  const ogg = Buffer.from('OggS voice'), other = Buffer.from('OggS other take');
  check('self-test: a voice file with no shapes, or shapes from another recording, is caught', shapesMissing({ ivan: { a: ogg, b: ogg, c: ogg }, nova: { d: ogg } }, { ivan: { a: [fileKey(other), 'A5'], b: [fileKey(ogg), ''] }, nova: null }).join() ===
    'ivan/a.ogg has shapes from another recording,ivan/b.ogg has empty mouth shapes,ivan/c.ogg has no mouth shapes,nova/d.ogg has no mouth shapes');
  check('self-test: ... and none when each has its own', shapesMissing({ ivan: { a: ogg } }, { ivan: { a: [fileKey(ogg), 'A5_2'] } }).length === 0);
  check('self-test: a full screen view that says nothing about the map is caught', coverProblems('#new { position: fixed; inset: 0; background: #000; } #start, #hud { position: fixed; inset: 0; }').join() === '#new');
  check('self-test: a page without a full screen key is caught', !hasFullKey('<canvas></canvas>') && hasFullKey('<button data-ic="full">') && !hasFullKey("<script>import '../ui/viewer.js'</script>"));
  check('self-test: a notice for a file that has left is caught', noticePathsGone('`src/a.js` `src/gone.js` `media/x-*` `games/gone/<n>/` `@x/y`', (p) => ['src/a.js', 'media/'].includes(p)).join() === 'src/gone.js,games/gone/<n>/');
  check('self-test: empty news is caught', listProblems({ GROUPS: G, NEWEST: 1, TESTS: [{ file: 'a', title: 'A', group: 'core', about: 'x' }] }, { FEATURED: [], NEWS: [] }).length === 2);
}

console.log(failed ? `${count} checks, ${failed} FAILED` : `${count} checks, all passed`);
process.exit(failed ? 1 : 0);
