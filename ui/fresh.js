// Does this page run the newest files? (docs/fresh-files.md)
//
// On the published site every script, module and style URL carries its build
// (?v=231, ui/stamp.js), this file's own URL too: that is the build the page
// was made with. version.js, fetched past every cache, says which build is
// out now. When they differ the page came from an old cached copy: the start
// screens then show "Old files · reload". The repo copy (app, Acode, local
// runs) has no stamps: nothing to check there.
//
//   const f = await checkFresh();   // { state: 'local' | 'fresh' | 'old' | 'unknown', mine, live, old }
//   freshButton(f, el)              // the reload pill into el, when f.state is 'old'

// The build this page's files carry, from our own URL; null on an unstamped copy.
export const buildOf = (url) => {
  const v = new URL(url, 'http://x/').searchParams.get('v');
  return v && /^\d+$/.test(v) ? Number(v) : null;
};
export const MINE = buildOf(import.meta.url);

// The build out now, from version.js next to the site's root (ui/../version.js).
export async function liveBuild(fetchText = (u) => fetch(u, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''))) {
  const text = await fetchText(new URL(`../version.js?t=${Date.now()}`, import.meta.url).href);
  const m = /\bbuild:\s*(\d+)/.exec(text || '');
  return m ? Number(m[1]) : null;
}

// Loaded files (scripts, modules, styles) whose stamp is not build live.
export function oldFiles(live, urls = performance.getEntriesByType('resource').map((e) => e.name)) {
  return urls.filter((u) => { const b = buildOf(u); return b !== null && b !== live; })
    .map((u) => new URL(u, 'http://x/').pathname.split('/').pop());
}

// Test pages set window.__freshTest = { mine, live } in a page before it loads,
// or the same in sessionStorage 'pointella-fresh-test' for a page opened by its
// URL (tests/test-fresh.html), to see the pill on an unstamped copy.
const testing = () => {
  if (globalThis.__freshTest) return globalThis.__freshTest;
  try { return JSON.parse(sessionStorage.getItem('pointella-fresh-test')); } catch { return null; }
};
export async function checkFresh(opts = testing() ? { mine: testing().mine, fetchText: async () => `build: ${testing().live}`, urls: [] } : {}) {
  const { mine = MINE, fetchText, urls } = opts;
  if (mine === null) return { state: 'local', mine, live: null, old: [] };
  const live = await liveBuild(fetchText).catch(() => null);
  if (live === null) return { state: 'unknown', mine, live, old: [] };
  const old = oldFiles(live, urls);
  if (mine !== live && !old.length) old.push('the page');
  return { state: old.length ? 'old' : 'fresh', mine, live, old };
}

// A reload pill for a page with old files, put into el (or after it). The
// reload asks the server again for the page, which then names the new files.
export function freshButton(f, el, { reload = () => location.reload(), where = 'append' } = {}) {
  if (f?.state !== 'old' || !el) return null;
  const doc = el.ownerDocument;
  const b = doc.createElement('button');
  b.type = 'button';
  b.className = 'pt-fresh';
  b.textContent = 'Old files · reload';
  b.title = `This page came from an old copy (build ${f.mine}); build ${f.live} is out. Tap to load it.`;
  b.setAttribute('aria-label', 'Old files: reload the page');
  b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); reload(); });
  if (where === 'after') el.after(b); else el.append(b);
  return b;
}
