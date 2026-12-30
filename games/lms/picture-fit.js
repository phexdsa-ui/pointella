// Last Man Standing: which part of your picture shows in your frame (docs/lms/hud.md, "Your picture"; Phex: "picture / photo
// selection need a way to adjust the shown place"). It lies in your own window (#meWin): the whole picture behind the frame.
// One finger moves it, two fingers, the wheel or the discs make it bigger. Nothing is kept before Keep it.
//
//   const f = createPictureFit({ box, name, keep })
//     name()              your name, shown on the frame's foot as in the game
//     keep(square, kept)  Keep it: the part in the frame as a canvas of OUT px, and { url, x, y, z } to open it again later
//   f.open({ url, x, y, z })   true once it shows, false: not a picture; f.close() -> was it open; f.isOpen; f.at { x, y, z }
//   shrink(image)         the picture as a JPEG data URL, at most KEEP px long: small enough to stay on the phone
//   cropOf(w, h, at)      the square shown, { sx, sy, s, x, y, z } in the picture's px; at: its middle (0..1 each) and how often
//                         it is enlarged. Never past the picture's edge
import { t as txt } from '../../ui/text.js';
import { dotIcon } from '../../ui/icons.js';
import { discLabel } from './hud.js';
export const OUT = 320, KEEP = 1024, MOST = 6;   // px, px, times (choices)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v, d) => (Number.isFinite(v) ? v : d);
export function cropOf(w, h, at = {}) {
  const z = clamp(num(at.z, 1), 1, MOST), s = Math.min(w, h) / z, x = clamp(num(at.x, 0.5), s / 2 / w, 1 - s / 2 / w), y = clamp(num(at.y, 0.5), s / 2 / h, 1 - s / 2 / h);
  return { sx: x * w - s / 2, sy: y * h - s / 2, s, x, y, z };
}
export function shrink(im) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, KEEP / Math.max(w, h)), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.fillStyle = '#0a0e1f'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height);   // a see-through one on night, not black
  return cv.toDataURL('image/jpeg', 0.84);
}
export function createPictureFit({ box, name = () => '', keep }) {
  const el = document.createElement('div'); el.className = 'mw-fit'; el.hidden = true;
  el.innerHTML = '<div class="pf-stage" tabindex="0" role="application"><img alt="" draggable="false"><div class="pf-frame"><span></span></div></div><div class="pf-side"><p></p><div class="pf-zoom"><button type="button" class="pt-disc" data-z="out"></button><button type="button" class="pt-disc" data-z="in"></button></div><div class="pf-keys"><button type="button" class="pt-key" data-do="cancel"></button><button type="button" class="pt-key main" data-do="keep"></button></div></div>';
  box.append(el);
  const $ = (q) => el.querySelector(q), stage = $('.pf-stage'), frame = $('.pf-frame'), out = $('[data-z=out]'), more = $('[data-z=in]');
  let img = $('img'), src = '', at = { x: 0.5, y: 0.5, z: 1 }, turn = 0;
  $('p').textContent = txt('Move the picture with a finger, zoom with two'); stage.setAttribute('aria-label', $('p').textContent);
  $('[data-do=cancel]').textContent = txt('Cancel'); $('[data-do=keep]').textContent = txt('Keep it');
  for (const [b, icon, word] of [[out, 'minus', txt('Smaller')], [more, 'plus', txt('Bigger')]]) { dotIcon(b, icon); discLabel(b, word); b.title = word; }
  const crop = () => cropOf(img.naturalWidth, img.naturalHeight, at);
  function draw() {
    if (el.hidden) return;
    const c = crop(), F = frame.clientWidth, k = F / c.s; at = { x: c.x, y: c.y, z: c.z };
    img.style.width = `${img.naturalWidth * k}px`; img.style.height = `${img.naturalHeight * k}px`;
    img.style.transform = `translate(${stage.clientWidth / 2 - c.x * img.naturalWidth * k}px, ${stage.clientHeight / 2 - c.y * img.naturalHeight * k}px)`;
    out.disabled = c.z <= 1; more.disabled = c.z >= MOST;
  }
  // moved by dx, dy px on the screen
  function move(dx, dy) { const k = crop().s / frame.clientWidth; at = { ...at, x: at.x - dx * k / img.naturalWidth, y: at.y - dy * k / img.naturalHeight }; draw(); }
  // z times as big, and what lies at px, py (from the frame's middle) stays there
  function zoom(z, px = 0, py = 0) {
    const a = crop(), b = Math.min(img.naturalWidth, img.naturalHeight) / clamp(z, 1, MOST), F = frame.clientWidth;
    at = { z, x: at.x + px * (a.s - b) / F / img.naturalWidth, y: at.y + py * (a.s - b) / F / img.naturalHeight }; draw();
  }
  const down = new Map(), mid = () => { const r = stage.getBoundingClientRect(), p = [...down.values()], n = p.length; return { x: p.reduce((s, q) => s + q.x, 0) / n - r.left - r.width / 2, y: p.reduce((s, q) => s + q.y, 0) / n - r.top - r.height / 2, d: n > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 }; };
  stage.addEventListener('pointerdown', (e) => { if (down.size > 1) return; down.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { stage.setPointerCapture(e.pointerId); } catch { /* it is gone already */ } });
  stage.addEventListener('pointermove', (e) => {
    if (!down.has(e.pointerId)) return;
    const a = mid(); down.set(e.pointerId, { x: e.clientX, y: e.clientY }); const b = mid();
    move(b.x - a.x, b.y - a.y); if (a.d > 0 && b.d > 0) zoom(at.z * b.d / a.d, b.x, b.y);
  });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(k, (e) => down.delete(e.pointerId));
  stage.addEventListener('wheel', (e) => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoom(at.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }, { passive: false });
  stage.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key];
    if (d) move(...d); else if (e.key === '+' || e.key === '=') zoom(at.z * 1.25); else if (e.key === '-') zoom(at.z / 1.25); else return;
    e.preventDefault(); e.stopPropagation();
  });
  out.addEventListener('click', () => zoom(at.z / 1.25)); more.addEventListener('click', () => zoom(at.z * 1.25));
  $('[data-do=cancel]').addEventListener('click', () => api.close());
  $('[data-do=keep]').addEventListener('click', () => {
    const c = crop(), cv = document.createElement('canvas'); cv.width = cv.height = OUT; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, c.sx, c.sy, c.s, c.s, 0, 0, OUT, OUT);
    const kept = { url: src, x: c.x, y: c.y, z: c.z }; api.close(); keep(cv, kept);
  });
  new ResizeObserver(draw).observe(stage);
  const api = {
    get isOpen() { return !el.hidden; }, get at() { return { ...at }; },
    async open({ url, x, y, z }) {
      const mine = ++turn, next = new Image(); next.alt = ''; next.draggable = false; next.src = url;
      try { await next.decode(); } catch { return false; }
      if (mine !== turn) return true;   // another one was opened meanwhile, or this one closed
      img.replaceWith(next); img = next; src = url; at = { x, y, z }; down.clear();
      $('.pf-frame span').textContent = name(); el.hidden = false; box.classList.add('fitting'); draw(); return true;
    },
    close() { turn++; if (el.hidden) return false; el.hidden = true; box.classList.remove('fitting'); img.removeAttribute('src'); src = ''; return true; },
  };
  return api;
}
