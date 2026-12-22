// Takes an app's big files (res-bundles.mjs) out of its web folder, before the APK is packed:
//
//   node android/tools/split-res.mjs <app> <web dir> <out dir>
//
// Each file goes to <out dir>/<its SHA-256>, and <web dir>/res-list.json says which path has which hash:
//   { "v": 1, "bundles": { id: { title, each } }, "files": { path: { sha, size, bundle } } }
// The workflow puts <out dir> into the release "res" (upload-res.sh); the app (ResFiles.java) downloads from there.
// The list is part of the APK, so the APK decides which bytes are right. A name is the hash of its content,
// so a file that did not change keeps its name from build to build and is never downloaded again.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUNDLES } from './res-bundles.mjs';

export const globRe = (g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\0').replace(/\*\*/g, '\x01').replace(/\*/g, '[^/]*').replace(/\0/g, '(?:.*/)?').replace(/\x01/g, '.*') + '$');

const walk = (root, dir = '') => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(root, `${dir}${e.name}/`) : [`${dir}${e.name}`]));

export function splitRes(bundles, web, out) {
  const all = walk(web).sort(), list = { v: 1, bundles: {}, files: {} };
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  for (const b of bundles) {
    const res = b.files.map(globRe), mine = all.filter((f) => !list.files[f] && res.some((r) => r.test(f)));
    if (!mine.length) continue; // a build without the voice model or MediaPipe has nothing to list
    list.bundles[b.id] = { title: b.title ?? '', each: !!b.each };
    for (const f of mine) {
      if (/\.(m?js|html|css)$/.test(f)) throw new Error(`${f}: scripts and pages stay in the APK`);
      const bytes = readFileSync(join(web, f)), sha = createHash('sha256').update(bytes).digest('hex');
      list.files[f] = { sha, size: bytes.length, bundle: b.id };
      if (!existsSync(join(out, sha))) writeFileSync(join(out, sha), bytes);
      rmSync(join(web, f));
    }
  }
  writeFileSync(join(web, 'res-list.json'), JSON.stringify(list, null, 1));
  return list;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [app, web, out] = process.argv.slice(2);
  if (!BUNDLES[app] || !web || !out) { console.error('usage: node split-res.mjs <app> <web dir> <out dir>'); process.exit(2); }
  const { files } = splitRes(BUNDLES[app], web, out), n = Object.values(files);
  console.log(`${app}: ${n.length} files out of the APK, ${(n.reduce((a, f) => a + f.size, 0) / 1e6).toFixed(1)} MB`);
}
