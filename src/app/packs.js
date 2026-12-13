// Packs: add-ons Pointella downloads on their own (Settings › Packs in the
// floater), so the app itself stays small. A pack is a folder of web files
// with a pack.json (packs/list.js says what is in it); the app keeps the
// installed ones in its own storage and serves them at packs/<id>/, the same
// place as in the repo, so a pack's imports work in both.
//
// In the app (Android.packs*, Packs.java):
//   Android.packs()          -> '{"bridge":1,"installed":[pack.json...],"catalog":[...]|null,"busy":"id"|""}'
//   Android.packCatalog()    looks for the release's catalog, then calls dotface.packs(json)
//   Android.packInstall(id)  downloads, checks and unpacks it, then dotface.packs(json)
//   Android.packRemove(id)   deletes it, then dotface.packs(json)
// In a browser every pack in packs/list.js counts as installed.

import { PACK_IDS } from '../../packs/list.js';

// What the floater offers packs (the page's side of Android and act in games);
// a pack whose bridge is higher needs a newer app.
export const BRIDGE = 1;

const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };

export function createPacks({ app = null, base, load = (url) => import(url), fetchJson = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)), onChange = () => {}, play = () => {} } = {}) {
  let installed = [];
  let catalog = null; // what the release offers (app only); null = not looked yet
  let busy = '';
  let picked = null; // the pack whose ring is open
  let ready = null;

  function take(json) {
    const m = typeof json === 'string' ? parse(json) : json;
    if (!m) return;
    installed = Array.isArray(m.installed) ? m.installed.filter((p) => p && p.id) : installed;
    if ('catalog' in m) catalog = Array.isArray(m.catalog) ? m.catalog : null;
    busy = m.busy || '';
    onChange();
  }

  async function refresh() {
    if (app?.packs) { take(app.packs()); return; }
    const found = await Promise.all(PACK_IDS.map((id) => fetchJson(new URL(`packs/${id}/pack.json`, base)).catch(() => null)));
    installed = found.filter((p) => p && p.id);
    onChange();
  }
  ready = Promise.resolve().then(refresh); // after the page has set up what onChange reads

  const find = (id) => installed.find((p) => p.id === id) ?? null;
  const offer = (id) => catalog?.find((p) => p.id === id) ?? null;

  // The pack's state for its row: installed, update (a newer zip), get (not here), old (needs a newer app).
  function stateOf(id) {
    const mine = find(id), there = offer(id);
    if (there && (there.bridge ?? 1) > BRIDGE) return mine ? 'installed' : 'old';
    if (!mine) return 'get';
    if (there && (there.sha256 ? there.sha256 !== mine.sha256 : (there.version ?? 0) > (mine.version ?? 0))) return 'update';
    return 'installed';
  }

  const all = () => {
    const ids = new Set([...installed.map((p) => p.id), ...(catalog ?? []).map((p) => p.id)]);
    return [...ids].map((id) => ({ ...(offer(id) ?? {}), ...(find(id) ?? {}), id }));
  };

  function install(id) { if (!app?.packInstall || busy) return false; busy = id; app.packInstall(id); onChange(); return true; }
  function remove(id) { if (!app?.packRemove || busy) return false; app.packRemove(id); return true; }

  const NOTE = { installed: 'Installed', update: 'Update', get: 'Get', old: 'Needs a newer app' };
  const rings = {
    // Settings › Packs: one disc per pack, its ring has what can be done with it.
    packs: () => {
      if (app?.packCatalog && catalog === null && !busy) { busy = '…'; app.packCatalog(); }
      const rows = all().map((p) => ({
        icon: p.icon || '📦',
        label: () => (busy === p.id ? `${p.title ?? p.id} …` : `${p.title ?? p.id} · ${NOTE[stateOf(p.id)]}`),
        on: () => stateOf(p.id) === 'installed' || stateOf(p.id) === 'update',
        pack: p.id,
        act: () => { picked = p.id; },
        ring: 'pack',
      }));
      if (!rows.length) rows.push({ icon: '⏳', label: busy ? 'Looking…' : 'No packs yet', act: () => {}, stay: true });
      return [...rows, { icon: '↩', label: 'Back', back: true, ring: 'settings' }];
    },
    pack: () => {
      const id = picked, s = stateOf(id), p = all().find((x) => x.id === id) ?? { id };
      const rows = [];
      if (s === 'get') rows.push({ icon: '⬇️', label: `Get ${p.title ?? id}`, act: () => install(id) });
      if (s === 'update') rows.push({ icon: '🔄', label: 'Update', act: () => install(id) });
      if (s === 'old') rows.push({ icon: '⬆️', label: 'Update Pointella first', act: () => app?.update?.() });
      if (find(id) && p.kind === 'game') rows.push({ icon: '▶️', label: 'Play', act: () => play(id), keepOpen: true });
      if (find(id)) rows.push({ icon: '🗑️', label: 'Remove', hold: 1, act: () => remove(id) });
      rows.push({ icon: '↩', label: 'Back', back: true, ring: 'packs' });
      return rows;
    },
  };

  return {
    ready: () => ready,
    refresh,
    receive: take, // dotface.packs(json): the app's news (after look, install, remove)
    get installed() { return installed; },
    get catalog() { return catalog; },
    get busy() { return busy; },
    pick(id) { picked = id; },
    stateOf,
    all,
    install,
    remove,
    has: (id) => !!find(id),
    // Installed game packs, for the Games ring and the hub.
    games: () => installed.filter((p) => p.kind === 'game' && (p.bridge ?? 1) <= BRIDGE),
    // The create function of a game pack (its module, imported from packs/<id>/).
    async game(id) {
      await ready;
      const p = find(id);
      if (!p || p.kind !== 'game') return null;
      const mod = await load(new URL(`packs/${id}/${p.entry}`, base).href);
      const make = mod[p.export] ?? mod.default;
      return typeof make === 'function' ? make : null;
    },
    rings,
  };
}
