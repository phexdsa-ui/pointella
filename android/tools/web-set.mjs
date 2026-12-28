// An app's pages and scripts as one set, so an update that changed nothing else
// needs no new APK (docs/resources.md, "Pages and scripts"):
//
//   node android/tools/web-set.mjs <app> <web dir> <out dir> <versionCode> <release tag>
//
// Run by the build after split-res.mjs. Writes
//   <web dir>/web-list.json    in the APK: { v, app, native, tag, stay }
//   <out dir>/web-<app>.json   the set: { v, app, build, native, bundle: { sha, size }, files: [{ path, sha, size, stay? }] }
//   <out dir>/web-<app>.bin    the files one after another in that order, gzipped
// sign-sets.mjs signs the set's list; the workflow puts all three beside the APK.
//
//   native   a hash of everything that makes the app's Android part. A set fits only an APK with the same one:
//            when Java, a manifest or a build file changed, the app takes the new APK instead.
//   stay     files over 1 MB, and an app's many voices (`stay` in game-apps.mjs): not in the bundle, taken from the APK, which must
//            have the same bytes
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { GAME_APPS } from './game-apps.mjs';
import { globRe } from './split-res.mjs';

export const STAY = 1e6;
const sha = (b) => createHash('sha256').update(b).digest('hex');
const SKIP = new Set(['build', '.gradle', 'test']);
const walk = (root, dir = '') => (existsSync(join(root, dir)) ? readdirSync(join(root, dir), { withFileTypes: true }) : [])
  .flatMap((e) => (e.isDirectory() ? (SKIP.has(e.name) ? [] : walk(root, `${dir}${e.name}/`)) : [`${dir}${e.name}`]));

// the module an app is built from: its own, or android/games for a mini-game (one flavour each)
export const moduleOf = (app) => (GAME_APPS[app] ? GAME_APPS[app].module ?? 'games' : app);

export function nativeId(android, app) {
  const files = ['build.gradle.kts', 'settings.gradle.kts', 'gradle.properties', ...walk(android, `${moduleOf(app)}/`), ...walk(android, 'shell/')].filter((f) => existsSync(join(android, f))).sort();
  return sha(files.map((f) => `${f} ${sha(readFileSync(join(android, f)))}\n`).join(''));
}

export function webSet({ app, web, out, build, tag, native, keep = (GAME_APPS[app]?.stay ?? []).map(globRe) }) {
  const all = (function files(dir = '') { return readdirSync(join(web, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}${e.name}/`) : [`${dir}${e.name}`])); })()
    .filter((f) => f !== 'web-list.json').sort();
  const files = [], parts = [], stay = {};
  for (const path of all) {
    const b = readFileSync(join(web, path)), f = { path, sha: sha(b), size: b.length };
    if (b.length > STAY || keep.some((r) => r.test(path))) { f.stay = true; stay[path] = f.sha; } else parts.push(b);
    files.push(f);
  }
  const bundle = gzipSync(Buffer.concat(parts), { level: 9 });
  const list = { v: 1, app, build, native, bundle: { sha: sha(bundle), size: bundle.length }, files };
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  writeFileSync(join(web, 'web-list.json'), JSON.stringify({ v: 1, app, native, tag, stay }));
  writeFileSync(join(out, `web-${app}.json`), JSON.stringify(list));
  writeFileSync(join(out, `web-${app}.bin`), bundle);
  return list;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [app, web, out, build, tag] = process.argv.slice(2);
  if (!/^\d+$/.test(build ?? '') || !tag) { console.error('usage: node web-set.mjs <app> <web dir> <out dir> <versionCode> <release tag>'); process.exit(2); }
  const native = nativeId(join(dirname(fileURLToPath(import.meta.url)), '..'), app);
  const l = webSet({ app, web, out, build: +build, tag, native });
  console.log(`${app}: pages and scripts as a set of ${l.files.length} files, ${(l.bundle.size / 1e6).toFixed(2)} MB, for Android part ${native.slice(0, 8)}`);
}
