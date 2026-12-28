// The site's big files (3D models, music) stay in the browser as long as they
// are the same (docs/resources.md). GitHub Pages gives every file a new date
// with each build, so the browser's own cache fetches all of them again; here a
// file is kept under its hash, and the site's list (res.json, written at deploy
// by tests/res-list.mjs) says which hash each path has now.
//
//   const r = await keepFetch(url)     like fetch(url), for a whole file; tried again when the connection drops (steady.js)
//
// Most of them are not on the site itself but on that of the repo pointella-assets (ASSETS), each once under its hash: the site
// and the released game share it. The list names those in `assets`.
//
// Big files that are on neither come from the repo (REPO: raw.githubusercontent.com allows it); the list names
// them too, so they are kept the same way.
//
//   repoRoot(base)      where such a file starts: REPO on the published site, else base (the way from the page to the repo's top)
//
// Works only on the published site, where this file's own address carries the
// build (?v=, docs/fresh-files.md). Everywhere else (the app, which has its own
// store in ResFiles.java, a local copy) and whenever something here fails, it is
// steadyFetch alone. A browser without a store of its own (private windows) still gets every file, it just keeps none.
//
//   createKeeper({ root, build, fetch, caches, digest })     for tests

import { steadyFetch } from './steady.js';

export const ASSETS = 'https://phexdsa-ui.github.io/pointella-assets/f/';
export const REPO = 'https://raw.githubusercontent.com/phexdsa-ui/pointella/main/';
export const repoRoot = (base, host = globalThis.location?.hostname ?? '') => (host.endsWith('.github.io') ? REPO : base);

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

export function createKeeper({ root, build, fetch: get = (...a) => globalThis.fetch(...a), caches: stores = globalThis.caches,
  digest = globalThis.crypto?.subtle ? async (b) => hex(await globalThis.crypto.subtle.digest('SHA-256', b)) : null } = {}) {
  const on = !!(build && stores && digest);   // does it keep anything?
  const name = `pointella-res:${root}`;   // the site and the released game (/lms/) each keep their own
  const keyOf = (sha) => `${root}res/${sha}`;
  let ready = null;

  // the list and the store (none in a browser without one); what the list does not name any more is dropped
  const open = () => (ready ??= (async () => {
    const r = await get(`${root}res.json?v=${build}`);
    if (!r.ok) throw new Error(`res.json: ${r.status}`);
    const { files, assets = [] } = await r.json(), away = new Set(assets), now = new Set(Object.values(files).map(keyOf));
    const store = on ? await stores.open(name).catch(() => null) : null;
    if (store) for (const q of await store.keys()) if (!now.has(q.url)) await store.delete(q);
    return { files, away, store };
  })().catch(() => null));

  // from the assets site when it is there; should that fail, from the repo
  async function download(url, path, sha, away) {
    if (!away.has(sha)) return get(url);
    const r = await get(ASSETS + sha).catch(() => null);
    return r?.ok ? r : get(REPO + path);
  }

  return {
    on,
    async fetch(url) {
      const full = new URL(url, globalThis.location?.href ?? root).href.replace(/[?#].*$/, '');
      const from = [root, REPO].find((x) => full.startsWith(x)), at = build && from ? await open() : null;
      const path = from && decodeURIComponent(full.slice(from.length)), sha = at?.files[path];
      if (!sha) return get(url);
      const had = await at.store?.match(keyOf(sha)).catch(() => null);
      if (had) return had;
      const r = await download(url, path, sha, at.away);
      if (!r.ok || !at.store) return r;
      const body = await r.arrayBuffer(), headers = { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream' };
      // kept only when it is what the list says: just after a build an old copy may still come (it is used, not kept)
      if ((await digest(body).catch(() => '')).startsWith(sha)) await at.store.put(keyOf(sha), new Response(body, { headers })).catch(() => {}); // full: then not kept
      return new Response(body, { headers });
    },
  };
}

const here = new URL(import.meta.url);
const keeper = createKeeper({ root: new URL('../../', here).href.replace(/[?#].*$/, ''), build: here.searchParams.get('v'), fetch: (url) => steadyFetch(url) });
export const keepFetch = (url) => keeper.fetch(url);
