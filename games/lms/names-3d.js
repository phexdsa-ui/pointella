// Last Man Standing: names over a 3D picture (system-page.js, galaxy-3d.js): none over another, the first in the list win.
//
//   layNames(box, list, { w, h, top, foot, wide, high, most })   box: an element over the whole picture; list, the most important first:
//        [{ text, x, y, color, on, small }]   x, y: where its lower middle stands, px; on: the one that is followed; small: a quiet one
export function layNames(box, list, { w, h, top = 60, foot = 30, wide = 92, high = 19, most = 14 }) {
  const out = [];
  for (const o of list) {
    if (out.length >= most) break; const { x, y } = o;
    if (!o.text || x < wide / 2 || x > w - wide / 2 || y < top || y > h - foot || out.some((l) => Math.abs(l.x - x) < wide && Math.abs(l.y - y) < high)) continue; out.push(o);
  }
  const spans = box.children; while (spans.length < out.length) box.append(box.ownerDocument.createElement('span')); while (spans.length > out.length) box.lastChild.remove();
  out.forEach((l, i) => { const s = spans[i]; if (s.textContent !== l.text) s.textContent = l.text; s.style.color = l.color; s.classList.toggle('on', !!l.on); s.classList.toggle('small', !!l.small); s.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -100%)`; });
  return out;
}
