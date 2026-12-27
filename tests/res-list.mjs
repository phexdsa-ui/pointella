// Writes res.json, the list of a site's big files with their hashes, for src/res/keep.js (docs/resources.md).
// Run by the Pages workflow on the copy it publishes, never on the repo:
//
//   node tests/res-list.mjs <site folder> [<folder in it with a site of its own> ...]
//
// { "v": 1, "files": { path: the first 32 hex digits of its SHA-256 } }: every 3D model, the fight's finer ships and all music.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKIP = new Set(['.git', 'node_modules', 'android', 'server', 'docs']);
export const BIG = /\.glb$|^src\/ships\/game-high\/|^media\/music\/.*\.mp3$/;

export function resList(root, own = []) {
  const files = {};
  const walk = (dir) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = `${dir}${e.name}`;
      if (e.isDirectory()) { if (!SKIP.has(e.name) && !own.includes(p)) walk(`${p}/`); }
      else if (BIG.test(p)) files[p] = createHash('sha256').update(readFileSync(join(root, p))).digest('hex').slice(0, 32);
    }
  };
  walk('');
  return { v: 1, files };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [site, ...own] = process.argv.slice(2);
  if (!site) { console.error('usage: node tests/res-list.mjs <site folder> [<own site in it> ...]'); process.exit(2); }
  for (const [root, skip] of [[site, own], ...own.map((o) => [join(site, o), []])]) {
    const list = resList(root, skip);
    writeFileSync(join(root, 'res.json'), JSON.stringify(list));
    console.log(`${join(root, 'res.json')}: ${Object.keys(list.files).length} files`);
  }
}
