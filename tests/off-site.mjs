// Takes the models out of a site that its pages load from the repo instead (docs/resources.md, "Left in the repo"):
// models-full/, the 3D fight's finer ships (src/ships/game-high/), the .glb files of the ships that offSite() in src/ships/ships.js names
// and those of the monsters and buildings (src/beasts/, src/builds/). Run by the Pages workflow on
// the copy it publishes, after res-list.mjs, never on the repo:
//
//   node tests/off-site.mjs <site folder> [<folder in it with a site of its own> ...]
//
// Then the big files that the site of pointella-assets has (its list.json, read from the web, or --assets <file>): out of each
// site too, and named in its res.json, which src/res/keep.js goes by. One that is not there yet stays. No answer: all stay.
//
// Each site goes by its own ships.js. A site of its own is the released game (/lms/): it keeps only the models of the ships
// its opening flies (SHIPS_3D in games/lms/opening-3d.js), the only ones the game loads; its light ones for the map are in
// src/*/game/, the finer ships of its 3D fight come from the repo too. When those cannot be read, it keeps all it has.
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sizeOf = (p) => (statSync(p).isDirectory() ? readdirSync(p).reduce((s, n) => s + sizeOf(join(p, n)), 0) : statSync(p).size);
export const MAX_MB = 1000; // GitHub's limit for a site

export async function takeOut(root) {
  const gone = [], full = join(root, 'models-full'), list = join(root, 'src/ships/ships.js');
  const { SHIPS = {}, offSite } = existsSync(list) ? await import(pathToFileURL(resolve(list))) : {};
  if (!offSite) return gone; // its pages know no other place
  if (existsSync(full)) { gone.push(['models-full', sizeOf(full)]); rmSync(full, { recursive: true }); }
  gone.push(...finer(root));
  for (const kind of ['beasts', 'builds']) if (asksRepo(join(root, `src/${kind}/${kind}.js`))) gone.push(...models(root, kind));
  for (const id of Object.keys(SHIPS).filter(offSite)) for (const f of [SHIPS[id].model, SHIPS[id].lines]) {
    const p = `src/ships/models/${id}/${f}`, at = join(root, p);
    if (existsSync(at)) { gone.push([p, sizeOf(at)]); rmSync(at); }
  }
  return gone;
}

// does this script load from the repo what the site has not?
const asksRepo = (file) => existsSync(file) && readFileSync(file, 'utf8').includes('${repoRoot(');
const finer = (root) => { // the 3D fight's finer ships: games/lms/ship-art.js loadHigh
  const high = join(root, 'src/ships/game-high'); if (!existsSync(high) || !asksRepo(join(root, 'games/lms/ship-art.js'))) return [];
  const mb = sizeOf(high); rmSync(high, { recursive: true }); return [['src/ships/game-high', mb]];
};
const models = (root, kind, keep = []) => { // the .glb files of src/<kind>/models/<id>/
  const gone = [], dir = join(root, `src/${kind}/models`); if (!existsSync(dir)) return gone;
  for (const id of readdirSync(dir)) if (!keep.includes(id) && statSync(join(dir, id)).isDirectory()) for (const f of readdirSync(join(dir, id))) if (f.endsWith('.glb')) {
    const at = join(dir, id, f); gone.push([`src/${kind}/models/${id}/${f}`, sizeOf(at)]); rmSync(at);
  }
  return gone;
};

export const LIST = 'https://phexdsa-ui.github.io/pointella-assets/list.json';
// have: the hashes on the assets site
export function takeOutAssets(root, have) {
  const gone = [], list = join(root, 'res.json'), keep = join(root, 'src/res/keep.js');
  if (!existsSync(list) || !existsSync(keep) || !readFileSync(keep, 'utf8').includes('ASSETS + sha')) return gone; // an older release: it loads only from its own site
  const res = JSON.parse(readFileSync(list, 'utf8')); res.assets = [...new Set(Object.values(res.files))].filter((h) => have.has(h));
  for (const [p, h] of Object.entries(res.files)) if (have.has(h) && existsSync(join(root, p))) { gone.push([p, sizeOf(join(root, p))]); rmSync(join(root, p)); }
  writeFileSync(list, JSON.stringify(res));
  return gone;
}

export function takeOutOfGame(root) {
  const gone = finer(root), file = join(root, 'games/lms/opening-3d.js');
  const line = existsSync(file) ? readFileSync(file, 'utf8').match(/^export const SHIPS_3D = .*?\}/m)?.[0] ?? '' : '';
  const flown = [...line.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]), ships = join(root, 'src/ships/models');
  if (!flown.length || flown.some((id) => !existsSync(join(ships, id)))) return gone;
  for (const kind of ['ships', 'builds', 'beasts']) gone.push(...models(root, kind, kind === 'ships' ? flown : []));
  return gone;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), k = args.indexOf('--assets'), from = k >= 0 ? args.splice(k, 2)[1] : null, [site, ...own] = args;
  if (!site) { console.error('usage: node tests/off-site.mjs <site folder> [<own site in it> ...] [--assets <list.json>]'); process.exit(2); }
  let have = new Set();
  try {
    if (from) have = new Set(JSON.parse(readFileSync(from, 'utf8')).files);
    else { const r = await fetch(LIST, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(r.status); have = new Set((await r.json()).files); }
  } catch (e) { console.log(`::warning::the assets site's list did not come (${e.message}): every big file stays in this site`); }
  for (const root of [site, ...own.map((o) => join(site, o))]) {
    const gone = root === site ? await takeOut(root) : takeOutOfGame(root); gone.push(...takeOutAssets(root, have));
    console.log(`${root}: ${gone.length} left out, ${(gone.reduce((s, g) => s + g[1], 0) / 1e6).toFixed(0)} MB`);
  }
  const mb = sizeOf(site) / 1e6;
  console.log(`the site: ${mb.toFixed(0)} MB of ${MAX_MB}`);
  if (mb > MAX_MB * 0.9) console.log(`::warning::The site is ${mb.toFixed(0)} MB, GitHub's limit is ${MAX_MB} (docs/resources.md)`);
}
