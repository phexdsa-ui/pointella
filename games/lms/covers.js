// Last Man Standing: which views lie over the whole map, or nearly (Phex: "why is the game even drawn when we are in a practically
// full screen menu?", "there will be more (nearly) fullscreen views who shall work that way"). While one is open the map keeps its
// last picture and the match goes on (behindStill in ui.js; docs/ui-patterns.md, "A view over the whole map").
//
//   mapCovered(doc, w, h)   true while one of them is open
//   COVERS                  they cover it always; a new full screen view gets a line here: tests/check-lists.mjs fails without
//   NEARLY                  windows that do on a small screen only: they count when they fill SHARE of it
//   THROUGH                 as big as the screen, but the map shows through them, or ui.js stops the map for them in its own way
//   coverProblems(css)      the full screen views of a style sheet that stand in none of the three
export const COVERS = Object.freeze(['#start', '#wings', '#mercs', '#aerieBoard', '#fairBoard', '#hall', '#hangar', '#depot', '#profile', '#missions', '#cmdCard', '#people', '#crew']);
export const NEARLY = Object.freeze({ '#meWin': '#meWin', '#langs': '#langs .pt-panel', '#notice': '#notice .pt-panel', '#practice': '#practice .pt-panel', '#end': '#end .pt-panel' });   // the view: what of it covers
export const SHARE = 0.75;   // choice
export const THROUGH = Object.freeze(['#map', '#mapgl', '#hud', '#galaxy', '#built', '#watch', '#edge', '#tracks', '#boot', '#opening', '#fight', '#sys3d', '.screen', '.lms-veil', '.game-door']);

const shown = (doc, sel) => { const e = doc.querySelector(sel); return !!e && !e.hidden; };
export function mapCovered(doc, w, h) {
  if (COVERS.some((s) => shown(doc, s))) return true;
  return Object.entries(NEARLY).some(([s, part]) => { if (!shown(doc, s)) return false; const r = doc.querySelector(part)?.getBoundingClientRect(); return !!r && r.width * r.height >= w * h * SHARE; });
}
export function coverProblems(css) {
  const known = new Set([...COVERS, ...Object.keys(NEARLY), ...THROUGH]), bad = new Set();
  for (const [, who, rules] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/position:\s*fixed/.test(rules) || !/(^|[;\s])inset:\s*0\s*(;|$)/.test(rules) || /pointer-events:\s*none/.test(rules)) continue;
    for (const s of who.match(/[#.][\w-]+/g) ?? []) if (!known.has(s)) bad.add(s);
  }
  return [...bad];
}
