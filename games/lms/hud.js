// Last Man Standing: the HUD as one part (Phex: "is the HUD a clear seperate testable part?").
//
// The HUD is everything over the map while you play. Its markup is in games/lms.html (#hud, #avatar, #cams,
// #gauges, #chat ...), its look in games/lms/hud.css, its placing here, and its layout checks in
// tests/test-lms-hud.html: every size, every state, nothing overlapping, all on screen, big enough to tap.
//
//   const hud = createHud()      makes the counters (gauges.js) and places what CSS can't
//   hud.place()                  after a resize or a change of mode: the avatar frame level with the minimap,
//                                what you do at the lower left, your fleets' orders at their head, where you go at the bottom right
//   hud.check()                  every frame: places again when a disc came or went
//   hud.fold(on)                 the row of places folded away or out (kept on the phone)
//   hud.gauges                   the counters: set(key, me, team, fill), check(), fit()
//   hudParts(doc)                every HUD part on screen now: [{ name, el, r }] (r: its box)
//   hudAudit(doc)                what is wrong with them now: { overlap: ['a / b'], off: [...], small: [...] }
import { createGauges } from './gauges.js';
import { t as txt } from '../../ui/text.js';

// the parts, by selector; each element found is one part. A part may only overlap the ones named in LAP.
export const HUD_PARTS = [
  ['top', '#clock, #teams > .pt-chip, #top > .pt-fresh'],   // .pt-fresh: Old files · reload (ui/fresh.js)
  ['counter', '#gauges .gg'],
  ['avatar', '#cam-me'], ['badge', '#avBadge, #avLevel, #avPower'],
  ['time of day', '#dayClock'],   // yours and UTC, under your frame (day-clock.js)
  ['points', '#pts'],   // Dot Coins and points, a column under the clock (points-view.js)
  ['avatar disc', '#cam-full, #cam-help'],
  ['own window', '#meWin'],   // a tap on your frame (own-window.js), over the rest; badge: testers (docs/lms/testers.md)
  ['minimap', '#minimap'], ['map disc', '#sideTop .pt-disc'],   // Rift Breach: #minimap is the front strip (wide)
  ['fleet', '#side .fl'], ['fleet slot', '#side .fa'],   // Speed or Retreat beside it
  ['order', '#orders .pt-disc'],   // All, Home, Speed at the fleets' head
  ['skill', '#skills .pt-disc'],   // what you do, on the left
  ['place', '#cams .pt-disc'], ['fold strip', '#camsFold'], ['overview tab', '#ovTab'], ['compass', '#compass .pt-disc'],   // where you go, at the bottom right
  ['chat', '#chatBar'], ['open chat', '#chat'],
  ['ask', '#asks .ask'],
  ['label', '.lms-lbl:not(#meWin .lms-lbl)'],   // the small word under an icon disc (discLabel)
  ['watch bar', '#watch .wv-bar'],
  ['system card', '.gal-board'],   // the picked system on the galaxy map (galaxy-view.js)
  ['whale card', '#whale'],   // feed a whale (whale-card.js): beside it, likewise
  ['place card', '#place'],   // a spot's coordinates (place-card.js): beside its spot, so it may lie over the rest
  ['flag time', '#flWhen'],   // an event flag's time (marks-view.js), beside the flag
  ['rally', '#rbar'],   // a rally you are in, its attack's count, its flight (rally-view.js)
  ['story card', '#taleCard'],   // Future says who of the crew wants to talk (crew-view.js)
  ['repair card', '#repairCard'],   // the start: the crew's line and task (repair-view.js)
  ['opening skip', '#opSkip'],   // the chill opening scene's Skip (opening.js): the only part on screen while it plays
  ['planet card', '#planet'],   // a tapped planet or moon (planet-card.js): may lie over the rest, like the open chat   // 👁 Watch (watch-view.js): another system live, its name and ✕
];
const LAP = new Set(['avatar|badge']);   // the tester badge and your ship's level on its corners
// the open chat may lie over the rest (Phex: "actually the open chat window can overlay things and be larger")
const OVER = new Set(['open chat', 'own window', 'planet card', 'place card']);
const TAP = new Set(['points', 'avatar disc', 'map disc', 'fleet', 'fleet slot', 'order', 'skill', 'place', 'compass', 'avatar']);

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
  const box = (el) => { const r = el?.getBoundingClientRect(); return r?.width && r.height ? r : null; };
  const shown = (sel) => [...doc.querySelectorAll(sel)].filter((el) => el.offsetParent !== null || (el.getClientRects().length && getComputedStyle(el).display !== 'none'));
  const upright = () => window.innerHeight > window.innerWidth;
  const inGalaxy = () => 'galaxy' in doc.body.dataset;
  const LABEL = 14;   // the small word under a disc
  let chatH = 30;   // the chat line's height while it shows: its place is kept while the open chat lies there
  // a text not sent yet stays there with one line of the chat, taller than the chat line: the rest makes room for it
  const chatTop = () => { const e = insets(doc), ch = $('chat'), r = box($('chatBar')) ?? (ch?.classList.contains('draft') ? box(ch) : null); if (r) chatH = Math.round(r.height); return window.innerHeight - e.bottom - chatH; };
  const css = (el, o) => { for (const [k, v] of Object.entries(o)) { const x = typeof v === 'number' ? `${Math.round(v)}px` : v; if (el.style.getPropertyValue(k) !== x) el.style.setProperty(k, x); } };
  const cls = (el, o) => { for (const [k, v] of Object.entries(o)) el.classList.toggle(k, !!v); };
  const FOLD_KEY = 'lms.placesFolded'; let folded = false; try { folded = localStorage.getItem(FOLD_KEY) === '1'; } catch { /* private mode */ }
  const strip = $('camsFold'); strip.innerHTML = `<span class="tri">${'<i></i>'.repeat(6)}</span>`;
  const building = () => !$('bring').hidden;
  const low = () => window.innerHeight <= 420;
  // on a low screen the build ring needs the row's room: it folds by itself while you build
  // and in a small window that is no phone's: the row would lie on the chat; there a tap on the strip opens it for the moment (choice)
  let opened = false; const tight = () => !upright() && window.innerWidth < 560;
  const isFolded = () => (tight() ? !opened : folded) || (building() && !upright() && window.innerHeight <= 500);
  function fold(on = !folded) { folded = on; try { localStorage.setItem(FOLD_KEY, on ? '1' : '0'); } catch { /* private mode */ } place(); }
  strip.addEventListener('click', () => { if (tight() && !building()) { opened = !opened; place(); return; } if (isFolded() && !folded) return; fold(); });

  // your fleets' orders. Upright right beneath the minimap (Phex: "should stick at the top beneath the minimap"); else
  // over the fleets, and only where the window is too low for that a column left of them
  const fleets = () => { const l = [...doc.querySelectorAll('#side .fl')].map(box).filter(Boolean); return l.length ? { top: Math.min(...l.map((r) => r.top)), bottom: Math.max(...l.map((r) => r.bottom)), left: Math.min(...l.map((r) => r.left)), right: Math.max(...l.map((r) => r.right)) } : null; };
  const ROW = 200;   // how far the four orders in a row reach to the left, words and all
  const underMap = (right) => Math.max(...['minimap', ...shown('#sideTop .pt-disc').map((b) => b.id)].map((id) => { const r = box($(id)); return r && r.right > right - ROW ? r.bottom + (id === 'minimap' ? 0 : LABEL) : 0; }));
  const SLOT = 38;   // what the slot beside each fleet needs, there or not: nothing jumps when a fleet sets off
  const ORDERS = 40 + LABEL, GAP = 8;   // the row with its words; the least room over and under the fleets (their number and sign reach out)
  let packed = false;   // on its side: the fleets made room for the row (packFleets)
  function placeOrders() {
    const at = $('orders'), f = fleets(); if (!f) return;
    const W = window.innerWidth, over = underMap(f.right), row = packed || f.top - over >= 64;
    cls(at, { col: !row }); cls(at, { two: false }); css(at, { '--s': low() ? 34 : 40, right: row ? W - f.right + 4 : W - f.left + 10 + SLOT, top: packed ? over + 6 : row ? (upright() ? over + 10 : f.top - 62) : f.top + 2 });
    // a very low window (a phone on its side with the browser's bar): the column would lie on the Compass, so two by two
    const c = !row && box($('compass')), r = c && box(at); if (r && r.bottom + LABEL > c.top - 4 && r.left < c.right + 4) cls(at, { two: true });
  }
  // on its side the row belongs beneath the minimap too: where it does not fit, the fleets move down and get a little smaller
  // (Phex: "doesnt it fit beneath the minimap with some minor adjustments?", "fleet can also move a bit down"; docs/lms/hud.md)
  function packFleets() {
    const side = $('side'); packed = false; css(side, { '--dy': 0, '--down': 'initial', '--fl': 'initial', '--fg': 'initial' }); cls(side, { tight: false });
    const f = !upright() && fleets(); if (!f) return;
    const over = underMap(f.right), n = side.querySelectorAll('.fl').length; if (f.top - over >= 64) return;
    const head = over + 6 + (low() ? 34 : 40) + LABEL + 6, end = window.innerHeight - insets(doc).bottom - 6, size = side.querySelector('.fl').offsetHeight;
    const pitch = Math.min(size + 6, (end - head + 4) / n), fl = Math.floor(Math.min(size, pitch - 4));
    if (fl < 31) {   // too low for that: the orders stand left of them, and all five fleets fit under the minimap (Phex's picture had the fifth cut off)
      if (f.bottom > end) { const t = over + 6, p = (end - t + 4) / n, small = Math.floor(Math.min(size, p - 4)); css(side, { '--fl': small, '--fg': `${p - small}px`, '--down': 0 }); cls(side, { tight: small < 44 }); css(side, { '--down': t - fleets().top }); }
      return;
    }
    packed = true; css(side, { '--fl': fl, '--fg': `${pitch - fl}px`, '--down': 0 }); cls(side, { tight: fl < 44 });
    const g = fleets(); css(side, { '--down': head + Math.max(0, end - head - (g.bottom - g.top)) / 2 - g.top });
  }
  // upright the fleets stand in the middle between the orders and the corner under them (Phex: "centered between the top and bottom buttons")
  function placeFleets() {
    if (!upright()) return; const side = $('side'); css(side, { '--dy': 0 });
    const f = fleets(), c = f && box($('compass')); if (!f) return;
    const h = f.bottom - f.top, over = underMap(f.right), end = c && c.left < f.right ? c.top : chatTop() - 10, head = over + 10 + ORDERS, start = end - head >= h + 2 * GAP ? head : over;
    css(side, { '--dy': Math.round((start + end) / 2 - (f.top + f.bottom) / 2) });
  }
  // where you go: the two you need most in the corner, the row of places beside them. Upright the row lies right over the chat
  // line and the corner stands up the right edge (Phex: "so there is no 2nd deep lane mid screen")
  function placePlaces() {
    const cams = $('cams'), go = $('compass'), W = window.innerWidth, H = window.innerHeight, e = insets(doc), up = upright();
    const m = [...go.children].filter((b) => !b.hidden && getComputedStyle(b).display !== 'none').length;
    const count = [...cams.children].filter((b) => !b.hidden).length;
    const can = count > 1, away = can && isFolded(), bare = count === 1, narrow = up ? W < 400 : W < 700;
    const s = up ? (narrow ? 37 : 42) : narrow ? 38 : 44, step = up ? (narrow ? 40 : 47) : narrow ? 41 : 52, B = up ? 52 : narrow ? 48 : 56, rowW = count * step + 14;
    cls(cams, { fold: away, bare, none: !count }); css(cams, { '--s': s, '--step': step }); css(go, { '--big': B });
    const side = box($('side'));   // on the galaxy map too, where it is not seen: nothing of this moves from view to view
    let laneTop, left;   // the row's upper edge and what reaches furthest left, for the rest
    const at = (el, right, foot, more = {}) => css(el, { left: 'auto', top: 'auto', right: W - right, bottom: H - foot, ...more });   // its lower right corner
    let stripAt = null, col = false;
    if (up) {
      const foot = chatTop() - 10 - LABEL, right = W - e.right; laneTop = foot - s; left = right;
      const y1 = !count ? foot : laneTop - 8 - LABEL - 4, need = m * B + (m - 1) * 18;
      const f = fleets();
      col = !f || y1 - need - underMap(f.right) - 10 - ORDERS >= f.bottom - f.top + 2 * GAP;
      if (bare && !col) { at(go, right, foot + (B - s) / 2); left = right - m * B - (m - 1) * 10 - 14; at(cams, left, foot); left -= s; }
      else { at(go, right, y1); at(cams, bare ? right - (B - s) / 2 : right, bare ? foot : foot + 19); left = right - (bare ? s : away ? 0 : rowW); if (can) stripAt = away ? [W - (e.right > 8 ? e.right : 0) - 12, laneTop - 6] : [left - 12, laneTop - 6]; }
      if (stripAt) css(strip, { height: s + 24 });
    } else {
      const foot = H - e.bottom - LABEL, clear = !side || side.bottom < foot - B - 6, right = clear ? W - e.right : side.left - 8 - SLOT;
      at(go, right, foot); left = right - m * B - Math.max(0, m - 1) * 10; laneTop = foot - B;
      const mid = foot - (B - s) / 2;
      if (count) { at(cams, left - (bare ? 14 : 8), bare ? mid : mid + 19); if (!away) left -= bare ? 14 + s : 8 + rowW; }
      if (can) { stripAt = away ? [left - 18, foot - B + 1] : [left - 12, mid - s - 7]; css(strip, { height: away ? B - 2 : s + 26 }); left = stripAt[0]; }
    }
    cls(go, { col });
    strip.hidden = !stripAt;
    if (stripAt) {
      css(strip, { left: stripAt[0], top: stripAt[1] }); cls(strip, { lone: away && !up, new: away && !!cams.querySelector('.new:not([hidden])') });
      (away ? [0, 1, 1, 0, 0, 1] : [1, 0, 0, 1, 1, 0]).forEach((on, i) => strip.firstChild.children[i].classList.toggle('o', !!on));
      const t = away ? txt('Show the places') : txt('Fold the places away'); strip.title = t; strip.setAttribute('aria-label', t); strip.setAttribute('aria-expanded', String(!away));
    }
    $('hud').style.setProperty('--chat-w', up ? '100vw' : `${Math.max(120, Math.round(left - 10 - e.left))}px`);
    return { laneTop, left };
  }
  // what you do: a column right over the chat line, as tall as fits under your frame, then more columns; on a low screen in rows
  function placeActions({ laneTop }) {
    const at = $('skills'), H = window.innerHeight, up = upright(), n = shown('#skills > .pt-disc').length, narrow = !up && window.innerWidth < 700, s = up ? 42 : narrow ? 40 : 44, pitch = s + 16;
    const clock = (box($('dayClock')) ?? box($('cam-me'))).bottom, foot = chatTop() - 10 - LABEL;
    // Dot Coins and points going down under the clock (Phex); two by two where a column has no room over what you do (choice)
    const pts = $('pts'), tight = low() && !up, most = foot - pitch - 14 - clock - (inGalaxy() ? 22 : 0);   // on the galaxy map a line of text stands over what you do (notesNow in galaxy-view.js)
    let under = clock + 12;
    if (!pts.hidden) {
      const size = tight ? [24, 1] : [30, 5], tall = 4 * size[0] + 3 * size[1], two = tall > most, side = two && 2 * size[0] + size[1] + 12 > most;   // not even two rows: one row beside the clock
      cls(pts, { two: two && !side, side }); css(pts, { '--pr': `${size[0]}px`, '--pg': `${size[1]}px`, '--pl': `${Math.max(10, Math.ceil(insets(doc).left + 16 - $('avatar').getBoundingClientRect().left))}px` });   // clear of the Overview's tab at the edge
      under = side ? clock + 12 : (box(pts)?.bottom ?? clock) + 8;
    }
    const room = Math.floor((foot - under - 50 - s) / pitch) + 1;
    const rows = !up && low() && n < 4 ? 1 : Math.max(1, Math.min(n || 1, low() ? 2 : 9, room));
    css(at, { '--s': s, '--b': H - foot, '--rows': String(rows), '--gx': narrow ? 12 : 18 });
    // the Overview's tab: on the edge right over what you do, as tall as the gap to your frame lets it (overview.js);
    // on a very low screen it reaches up at the edge, beside the points
    const gap0 = under - 10, gap1 = (box(at)?.top ?? foot - rows * pitch) - 10, h = Math.max(30, Math.min(54, gap1 - gap0));
    css($('ovTab'), { top: Math.max(clock + 2, gap1 - h), height: h });
    // your team's asks for help: under your frame, beside the column or over the rows
    const asks = $('asks'), beside = rows > 2; css(asks, { 'margin-top': 0, 'margin-left': beside ? s + 14 : 14, 'flex-direction': beside ? 'column' : 'row' });   // over the rows there is one line's room
    const t = under - asks.getBoundingClientRect().top, floor = beside ? laneTop - 8 : foot - rows * pitch;
    css(asks, { 'margin-top': t, 'max-height': Math.max(44, floor - under) });
  }
  // every frame: a disc came or went, another mode, the chat line got its second row: place them again
  let sig = '';
  function check() {
    const chill = doc.body.dataset.mode === 'chill', view = $('sk-view'), host = $(chill ? 'sideTop' : 'compass');   // a battle has no galaxy: the whole map takes its place in the corner
    if (view.parentElement !== host) host.prepend(view);
    const r = $('chatBar').hidden ? ($('chat').classList.contains('draft') ? $('chat').offsetHeight : 0) : $('chatBar').offsetHeight;
    const s = `${doc.body.dataset.mode}|${inGalaxy()}|${r}|${building()}|${doc.querySelectorAll('#side .fl').length}|${[...$('cams').children, ...$('compass').children, ...$('skills').children, $('pts')].map((b) => (b.hidden ? 0 : b.classList.contains('new') ? 2 : 1)).join('')}`;
    if (s !== sig) { sig = s; place(); requestAnimationFrame(() => gauges.fit()); }
  }
  function place() {
    // level with the minimap: in the corner on its side, under the top bar upright; the rest from the edges inwards
    const mm = $('minimap').getBoundingClientRect(), av = $('avatar');
    if (!mm.height) return;
    const top = Math.round(mm.top) + 'px';
    if (av.style.top !== top) { av.style.top = top; requestAnimationFrame(() => gauges.fit()); }
    chatTop(); $('hud').style.setProperty('--chat-h', chatH + 'px');
    packFleets(); const lane = placePlaces(); placeFleets();
    placeOrders(); placeActions(lane);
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
  return { gauges, place, check, fold, relayout, get folded() { return folded; } };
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
