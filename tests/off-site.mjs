// Takes the models out of a site that its pages load from the repo instead (docs/resources.md, "Left in the repo"):
// models-full/, the 3D fight's finer ships (src/ships/game-high/) and the .glb files of the ships that offSite() in src/ships/ships.js names. Run by the Pages workflow on
// the copy it publishes, after res-list.mjs, never on the repo:
//
//   node tests/off-site.mjs <site folder> [<folder in it with a site of its own> ...]
//
// Each site goes by its own ships.js. A site of its own is the released game (/lms/): it keeps only the models of the ships
// its opening flies (SHIPS_3D in games/lms/opening-3d.js), the only ones the game loads; its light ones for the map are in
// src/*/game/. When those cannot be read, it keeps all it has.
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sizeOf = (p) => (statSync(p).isDirectory() ? readdirSync(p).reduce((s, n) => s + sizeOf(join(p, n)), 0) : statSync(p).size);
export const MAX_MB = 1000; // GitHub's limit for a site

export async function takeOut(root) {
  const gone = [], full = join(root, 'models-full'), list = join(root, 'src/ships/ships.js');
  const { SHIPS = {}, offSite } = existsSync(list) ? await import(pathToFileURL(resolve(list))) : {};
  if (!offSite) return gone; // its pages know no other place
  if (existsSync(full)) { gone.push(['models-full', sizeOf(full)]); rmSync(full, { recursive: true }); }
  const high = join(root, 'src/ships/game-high'); if (existsSync(high)) { gone.push(['src/ships/game-high', sizeOf(high)]); rmSync(high, { recursive: true }); }   // games/lms/ship-art.js loadHigh
  for (const id of Object.keys(SHIPS).filter(offSite)) for (const f of [SHIPS[id].model, SHIPS[id].lines]) {
    const p = `src/ships/models/${id}/${f}`, at = join(root, p);
    if (existsSync(at)) { gone.push([p, sizeOf(at)]); rmSync(at); }
  }
  return gone;
}

export function takeOutOfGame(root) {
  const gone = [], file = join(root, 'games/lms/opening-3d.js');
  const line = existsSync(file) ? readFileSync(file, 'utf8').match(/^export const SHIPS_3D = .*?\}/m)?.[0] ?? '' : '';
  const flown = [...line.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]), ships = join(root, 'src/ships/models');
  if (!flown.length || flown.some((id) => !existsSync(join(ships, id)))) return gone;
  for (const kind of ['ships', 'builds', 'beasts']) { const dir = join(root, `src/${kind}/models`); if (!existsSync(dir)) continue;
    for (const id of readdirSync(dir)) if (!(kind === 'ships' && flown.includes(id)) && statSync(join(dir, id)).isDirectory()) for (const f of readdirSync(join(dir, id))) if (f.endsWith('.glb')) {
      const at = join(dir, id, f); gone.push([`src/${kind}/models/${id}/${f}`, sizeOf(at)]); rmSync(at);
    } }
  return gone;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [site, ...own] = process.argv.slice(2);
  if (!site) { console.error('usage: node tests/off-site.mjs <site folder> [<own site in it> ...]'); process.exit(2); }
  for (const root of [site, ...own.map((o) => join(site, o))]) {
    const gone = root === site ? await takeOut(root) : takeOutOfGame(root);
    console.log(`${root}: ${gone.length} left out, ${(gone.reduce((s, g) => s + g[1], 0) / 1e6).toFixed(0)} MB`);
  }
  const mb = sizeOf(site) / 1e6;
  console.log(`the site: ${mb.toFixed(0)} MB of ${MAX_MB}`);
  if (mb > MAX_MB * 0.9) console.log(`::warning::The site is ${mb.toFixed(0)} MB, GitHub's limit is ${MAX_MB} (docs/resources.md)`);
}
