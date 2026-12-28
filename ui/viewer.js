// What the viewer pages share (ui/viewer.css has the layout; docs/ui-patterns.md, "A viewer page").
//
//   viewKey('Turn', 'turn', { id, data, on, onclick, tab })  a key (or a tab) with a dot icon and its word
//   dressKeys(root)      the same for keys written in the page: <button class="pt-key" data-ic="turn"><span>Turn</span></button>
//   lit(el, on)          a key that is on: .on and aria-pressed (a tab: aria-selected)
//   pickRow(el)          a .vw-pick row fades at the side where it goes on; returns show(key), which scrolls a key into view
//   (by itself)          a full screen key at the right end of the page's first row, unless the page has its own (data-ic="full")
//   onStage(el, size)    size(width, height) now and whenever the stage changes its size (the controls wrap, the phone turns)
import { dotIcon, dotIcons } from '../games/lms/icons.js';
import { fullKey } from '../games/lms/fullscreen.js';

export function lit(el, on) {
  el.classList.toggle('on', !!on);
  el.setAttribute(el.getAttribute('role') === 'tab' ? 'aria-selected' : 'aria-pressed', String(!!on));
}

export function viewKey(word, icon, { id, data = {}, on = false, onclick, tab = false } = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = tab ? 'pt-tab' : 'pt-key';
  if (tab) b.setAttribute('role', 'tab');
  if (id) b.id = id;
  Object.assign(b.dataset, data);
  const s = document.createElement('span');
  s.textContent = word;
  b.append(s);
  b.setAttribute('aria-label', word); // else the icon would name it
  if (icon) dotIcon(b, icon);
  if (onclick) b.onclick = onclick;
  lit(b, on);
  return b;
}

export function dressKeys(root) {
  for (const b of root.querySelectorAll('[data-ic]')) if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title || b.textContent.trim());
  dotIcons(root);
}

export function pickRow(el) {
  const edges = () => {
    const max = el.scrollWidth - el.clientWidth;
    el.classList.toggle('more-left', el.scrollLeft > 4);
    el.classList.toggle('more-right', el.scrollLeft < max - 4);
  };
  el.addEventListener('scroll', edges, { passive: true });
  let shown = null;
  // The lettering loads after the first scroll and makes the keys wider: the lit one is brought back into view then.
  const sizes = new ResizeObserver(() => show(shown));
  sizes.observe(el);
  edges();
  // Scrolls the row itself, never the page round it (scrollIntoView would).
  const show = (key) => {
    if (!key) return edges();
    if (key !== shown) { if (shown) sizes.unobserve(shown); shown = key; sizes.observe(key); }
    const r = el.getBoundingClientRect(), k = key.getBoundingClientRect(), side = 44;
    if (k.left < r.left + side) el.scrollLeft -= r.left + side - k.left;
    else if (k.right > r.right - side) el.scrollLeft += k.right - r.right + side;
    edges();
  };
  return show;
}

export function onStage(el, size) {
  let w = 0, h = 0;
  const run = () => {
    if (el.clientWidth === w && el.clientHeight === h) return;
    w = el.clientWidth; h = el.clientHeight;
    if (w && h) size(w, h);
  };
  new ResizeObserver(run).observe(el);
  run();
}

// Full screen, on every viewer page in the same place: the first row gives it room, so it lies on nothing. A workshop (ui/workshop.css) has no
// such row: there it is one more disc at the end of its head. Only one: right after a new build, an old page can load this file twice, once
// from each build (docs/fresh-files.md).
if (!document.getElementById('fullscreen')) { const head = document.querySelector('.vw-stage > #head');
  if (head) { const b = document.createElement('button'); b.type = 'button'; b.id = 'fullscreen'; b.className = 'pt-disc'; b.setAttribute('aria-label', 'Fullscreen'); dotIcon(b, 'full'); head.append(b); fullKey(b, 'on'); }
  const top = document.querySelector('.vw-top');
  if (top?.firstElementChild && !document.querySelector('[data-ic="full"]')) {
    const b = viewKey('Fullscreen', 'full', { id: 'fullscreen' }), first = top.firstElementChild;
    b.classList.add('vw-full'); b.querySelector('span').remove();
    if (getComputedStyle(top).flexDirection === 'row') top.append(b); // the page has one row already
    else { const row = document.createElement('div'); row.className = 'vw-first'; first.replaceWith(row); row.append(first, b); }
    fullKey(b, 'on');
  } }
