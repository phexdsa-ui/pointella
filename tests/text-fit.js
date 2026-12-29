// Do the texts on screen fit where they stand? (docs/lms/languages.md, "Does it fit")
//   textFit(doc)   -> ['#playBtn "Spielen": wider than its button', …]: what is cut or runs over, by eye it would be the same list
// Three things: a small word under a disc that touches the next word or a neighbour, a text wider than the button, tab or pill it stands in,
// and a text cut off by its own box (overflow hidden) or by the edge of the screen. Text that scrolls or ends in … on purpose is left out.
const BOX = 'button, .pt-tab, .pt-chip, .pt-btn, .pt-pill, [role="tab"], .mw-card';
const seen = (el) => el.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? !!el.offsetParent;
export function textFit(doc) {
  const win = doc.defaultView, W = win.innerWidth, H = win.innerHeight, out = [], words = [];
  const name = (el, s) => `${el.id ? '#' + el.id : el.closest('[id]') ? '#' + el.closest('[id]').id + ' ' + (el.className || el.localName) : el.className || el.localName} "${s.slice(0, 40)}"`;
  const walk = doc.createTreeWalker(doc.body, 4), range = doc.createRange();
  for (let n; n = walk.nextNode();) {
    const s = n.data.trim(), el = n.parentElement;
    if (!/\p{L}/u.test(s) || !el || ['SCRIPT', 'STYLE'].includes(el.tagName) || !seen(el)) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > H) continue;
    const at = doc.elementFromPoint(Math.min(W - 1, Math.max(0, (r.left + r.right) / 2)), Math.min(H - 1, Math.max(0, (r.top + r.bottom) / 2)));
    if (!at || !(at.contains(el) || el.contains(at) || at.closest(BOX) === el.closest(BOX))) continue;   // under something else
    if (el.closest('.lms-lbl')) { words.push({ el, s, r }); if (r.left < -1 || r.right > W + 1) out.push(`${name(el, s)}: over the edge of the screen`); continue; }
    let scrolls = false, cut = null;
    for (let e = el; e && e !== doc.body; e = e.parentElement) {
      const c = win.getComputedStyle(e); if (c.textOverflow === 'ellipsis' || /auto|scroll/.test(c.overflowX)) { scrolls = true; break; }
      if (/hidden|clip/.test(c.overflowX) && !cut) { const q = e.getBoundingClientRect(); if (r.right > q.right + 1.5 || r.left < q.left - 1.5) cut = e; }
      if (e.tagName === 'CANVAS') break;
    }
    if (scrolls) continue;
    const b = el.closest(BOX);
    if (b) { const q = b.getBoundingClientRect(); if (r.right > q.right + 1.5 || r.left < q.left - 1.5) { out.push(`${name(b, s)}: wider than its button, by ${Math.round(Math.max(r.right - q.right, q.left - r.left))}`); continue; }
      if (r.bottom > q.bottom + 3 || r.top < q.top - 3) { out.push(`${name(b, s)}: taller than its button, by ${Math.round(Math.max(r.bottom - q.bottom, q.top - r.top))}`); continue; } }
    if (cut) out.push(`${name(el, s)}: cut off`); else if (r.right > W + 1.5 || r.left < -1.5) out.push(`${name(el, s)}: over the edge of the screen`);
  }
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) { const a = words[i].r, b = words[j].r;
    if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`"${words[i].s}" and "${words[j].s}": the words under two discs run into each other`); }
  const mini = doc.getElementById('minimap'), m = mini && seen(mini) ? mini.getBoundingClientRect() : null;
  if (m) for (const w of words) if (w.r.left < m.right - 4 && m.left < w.r.right - 4 && w.r.top < m.bottom - 4 && m.top < w.r.bottom - 4) out.push(`"${w.s}": over the minimap, by ${Math.round(w.r.right - m.left)}`);
  return [...new Set(out)];
}
