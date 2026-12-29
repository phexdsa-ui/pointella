// Last Man Standing: the HUD as one part (Phex: "is the HUD a clear seperate testable part?").
//
// The HUD is everything over the map while you play. Its markup is in games/lms.html (#hud, #avatar, #cams,
// #gauges, #chat ...), its look in games/lms/hud.css, its placing here, and its layout checks in
// tests/test-lms-hud.html: every size, every state, nothing overlapping, all on screen, big enough to tap.
//
//   const hud = createHud()      makes the counters (gauges.js) and places what CSS can't
//   hud.place()                  after a resize or a change of mode: the avatar frame level with the minimap,
//                                the camera discs under it, the counters between the frame and the minimap
//   hud.gauges                   the counters: set(key, me, team, fill), check(), fit()
//   hudParts(doc)                every HUD part on screen now: [{ name, el, r }] (r: its box)
//   hudAudit(doc)                what is wrong with them now: { overlap: ['a / b'], off: [...], small: [...] }
import { createGauges } from './gauges.js';

// the parts, by selector; each element found is one part. A part may only overlap the ones named in LAP.
export const HUD_PARTS = [
  ['top', '#clock, #teams > .pt-chip, #top > .pt-fresh'],   // .pt-fresh: Old files · reload (ui/fresh.js)
  ['counter', '#gauges .gg'],
  ['avatar', '#cam-me'], ['badge', '#avBadge, #avLevel'],   // your name lies inside the frame's foot (the HUD page checks it stays there)
  ['avatar disc', '#cam-full, #cam-help'],
  ['name field', '#meName'], ['your disc', '#meRing .pt-disc'],   // a tap on your frame: the name turns into a field, your discs under it; badge: testers (docs/lms/testers.md)
  ['minimap', '#minimap'], ['minimap disc', '#sideTop .pt-disc'],   // Rift Breach: #minimap is the front strip (wide)
  ['fleet', '#side .fl'],
  ['skill', '#skills .pt-disc'],
  ['camera disc', '#cams .pt-disc'],
  ['chat', '#chatBar'], ['open chat', '#chat'],
  ['ask', '#asks .ask'],
  ['label', '.lms-lbl'],   // the small word under an icon disc (discLabel)
  ['watch bar', '#watch .wv-bar'],
  ['system card', '.gal-board'],   // the picked system on the galaxy map (galaxy-view.js)
  ['place card', '#place'],   // a spot's coordinates (place-card.js): beside its spot, so it may lie over the rest
  ['opening skip', '#opSkip'],   // the chill opening scene's Skip (opening.js): the only part on screen while it plays
  ['planet card', '#planet'],   // a tapped planet or moon (planet-card.js): may lie over the rest, like the open chat   // 👁 Watch (watch-view.js): another system live, its name and ✕
];
const LAP = new Set(['avatar|name field', 'avatar|badge']);   // the name's field in the frame's foot, the tester badge and your ship's level on its corners
// the open chat may lie over the rest (Phex: "actually the open chat window can overlay things and be larger")
const OVER = new Set(['open chat', 'planet card', 'place card']);
const TAP = new Set(['avatar disc', 'your disc', 'name field', 'minimap disc', 'fleet', 'skill', 'camera disc', 'avatar']);

// how far from each edge buttons and text stay, in px: the HUD's own edge, or the camera hole's strip where that is
// wider (hud.css --in-*; #hud's padding is the same sum, worked out by the browser)
export function insets(doc = document) {
  const hud = doc.getElementById('hud'), cs = hud && getComputedStyle(hud), n = (k) => Math.max(8, parseFloat(cs?.[k]) || 0);
  return { left: n('paddingLeft'), top: n('paddingTop'), right: n('paddingRight'), bottom: n('paddingBottom') };
}

// the small word under an icon disc (Phex: "need a small font description beneath game icons"). It belongs to the disc:
// it dims, hides and is tapped with it. An empty word takes it away; the same word again does nothing.
export function discLabel(el, word) {
  let s = el.querySelector(':scope > .lms-lbl');
  if (!word) { s?.remove(); return null; }
  if (!s) { s = el.ownerDocument.createElement('span'); s.className = 'lms-lbl'; el.append(s); }
  if (s.textContent !== word) s.textContent = word;
  return s;
}

export function createHud(doc = document) {
  const $ = (id) => doc.getElementById(id);
  const gauges = createGauges($('gauges'));
  function place() {
    // level with the minimap: in the corner on its side, under the top bar upright; the camera discs start under it
    const mm = $('minimap').getBoundingClientRect(), av = $('avatar'), cams = $('cams');
    if (!mm.height) return;
    const top = Math.round(mm.top) + 'px';
    if (av.style.top !== top) { av.style.top = top; requestAnimationFrame(() => gauges.fit()); }
    const room = Math.max(0, Math.round(mm.bottom + 24 - cams.getBoundingClientRect().top + (parseFloat(cams.style.marginTop) || 0))) + 'px';
    if (cams.style.marginTop !== room) cams.style.marginTop = room;
  }
  // the phone's keyboard shrinks the window; on some phones (Firefox) the HUD kept that short height after the
  // keyboard went, cutting the discs off at about half height until a later resize (Phex's screenshot). So after
  // any resize or when a text field lets go: make the HUD measure itself afresh,
  // and place the parts once more, a few times while the keyboard slides away.
  const hudEl = $('hud');
  function relayout() {
    if (!hudEl) return;
    // give it the window's height for one layout, then let go again (inset 0 holds it): the change makes the
    // browser measure the HUD afresh, and nothing stays pinned to an old height for the other parts to measure
    hudEl.style.height = Math.round(window.innerHeight) + 'px'; void hudEl.offsetHeight;
    hudEl.style.height = ''; void hudEl.offsetHeight;
    // after PR 223 Phex's phone still showed the discs cut off half way: laid out right but painted only down to the
    // old height. Taking the HUD out of the page and back in one go (no frame drawn between) makes the browser
    // paint all of it again. Not while its text field has the keyboard: that would take the focus away.
    if (!hudEl.contains(doc.activeElement)) { hudEl.style.display = 'none'; void hudEl.offsetHeight; hudEl.style.display = ''; }
    place(); gauges.fit();
  }
  let timers = [];
  const soon = () => { for (const t of timers) clearTimeout(t); relayout(); timers = [50, 300, 700].map((ms) => setTimeout(relayout, ms)); };
  window.addEventListener('resize', soon);
  window.visualViewport?.addEventListener('resize', soon);
  // only a text field letting go (the keyboard): a button losing focus at every tap made the whole HUD and the
  // build ring blink 4 times on Phex's phone ("the ring flickers as whole like 3x")
  doc.addEventListener('focusout', (e) => { if (e.target?.matches?.('input, textarea, [contenteditable]')) soon(); });
  return { gauges, place, relayout };
}

const seen = (el) => {
  if (!el.isConnected || el.closest('[hidden]')) return false;
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
// parts are rounded boxes (a disc is a box rounded all the way): two overlap when their boxes, shrunk by their
// corner radius, are closer than the two radii together. So round discs on an arc may touch corners, not dots.
const radius = (el, r) => { const v = getComputedStyle(el).borderTopLeftRadius, n = parseFloat(v) || 0; return Math.min(v.endsWith('%') ? n / 100 * r.width : n, r.width / 2, r.height / 2); };
function gap(a, b) {
  const ra = radius(a.el, a.r), rb = radius(b.el, b.r);
  const dx = Math.max(0, Math.max(a.r.left + ra, b.r.left + rb) - Math.min(a.r.right - ra, b.r.right - rb));
  const dy = Math.max(0, Math.max(a.r.top + ra, b.r.top + rb) - Math.min(a.r.bottom - ra, b.r.bottom - rb));
  if (dx === 0 && dy === 0) {   // the inner boxes overlap: by how much
    const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    return -Math.min(ox, oy);
  }
  return Math.hypot(dx, dy) - ra - rb;
}
export function hudParts(doc = document) {
  const out = [];
  for (const [name, sel] of HUD_PARTS) for (const el of doc.querySelectorAll(sel)) if (seen(el)) out.push({ name, el, r: el.getBoundingClientRect(), id: el.id || el.dataset.k || el.dataset.icon || el.className });
  return out;
}
export function hudAudit(doc = document, { tap = 30 } = {}) {
  const win = doc.defaultView, W = win.innerWidth, H = win.innerHeight, parts = hudParts(doc);
  const overlap = [], off = [], small = [], hole = [], edge = insets(doc);
  for (const p of parts) {
    const r = p.r;
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) off.push(`${p.name} ${p.id}`);
    // in the camera hole's strip (a strip under 8 px is none)
    if ((edge.left > 8 && r.left < edge.left - 1) || (edge.right > 8 && r.right > W - edge.right + 1) || (edge.top > 8 && r.top < edge.top - 1)) hole.push(`${p.name} ${p.id}`);
    if (TAP.has(p.name) && Math.min(r.width, r.height) < tap) small.push(`${p.name} ${p.id} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    if (LAP.has(`${a.name}|${b.name}`) || LAP.has(`${b.name}|${a.name}`) || OVER.has(a.name) || OVER.has(b.name)) continue;
    if (gap(a, b) < -1) overlap.push(`${a.name} ${a.id} / ${b.name} ${b.id}`);
  }
  return { overlap, off, small, hole, parts: parts.length };
}
