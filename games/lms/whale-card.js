// Last Man Standing: the card of a space whale (docs/lms/whales.md): a tap on one with no fleet selected chooses it (a ring of dots, whales.js)
// and opens this beside it: who it is, and Feed with what a meal takes. It swims along with the whale.
//
//   const wc = createWhaleCard({ before, game, me, view, onFeed, onClose })   onFeed(id) -> { ok, why }; onClose(): it shut
//   wc.open(id) / wc.close() / wc.isOpen / wc.id / wc.tick()                  tick: every frame; closed when the whale has left the screen
import { insets } from './hud.js';
import { dotIcons, ti } from '../../ui/icons.js';
import { FEED, WHALES, mealOf, podOf, whaleAt } from './feed.js';
import { res } from './words.js';
import { clock, esc, t as txt, translate } from '../../ui/text.js';

const GAP = 22, OUT = 60, SINGS = 9000;
export function createWhaleCard({ before, game, me, view, onFeed, onClose = () => {}, doc = document }) {
  const el = doc.createElement('div'); el.id = 'whale'; el.className = 'pt-panel'; el.hidden = true;
  el.innerHTML = '<b class="wh-name"></b><span class="wh-song" role="status" hidden></span><div class="wh-row"><button class="pt-key wh-feed" data-ic="whale"><span></span></button><span class="wh-full" role="status" hidden></span><button class="pt-key wh-close" data-ic="close" title="Close" aria-label="Close"></button></div>';
  before.parentNode.insertBefore(el, before); translate(el); dotIcons(el);
  const $ = (s) => el.querySelector(s), put = (n, html) => { if (n.dataset.html !== html) { n.dataset.html = html; n.innerHTML = html; dotIcons(n); } };
  let id = null, sings = 0;   // until when its thanks stand on the card
  function fill() {
    const g = game(), p = g.P(me()), left = (p?.fed?.[id] ?? 0) - g.T, meal = mealOf(p), feed = $('.wh-feed'), full = $('.wh-full');
    $('.wh-name').textContent = WHALES[id];
    const song = $('.wh-song'); song.hidden = performance.now() > sings; if (!song.hidden) song.textContent = txt('Listen, it sings for you');
    feed.hidden = left > 0; full.hidden = left <= 0;
    put(feed.querySelector('span'), `<b>${esc(txt('Feed'))}</b>${res(meal ?? 'gas', FEED.n)}${meal ? '' : res('ice', FEED.n)}`);
    feed.disabled = !meal; feed.title = meal ? txt('Feed it') : txt('A whale eats {n} gas or {n} ice, and you have too little of both', { n: FEED.n });
    if (left > 0) { put(full, `${ti('ok')}<b>${esc(txt('Full'))}</b>${ti('time')}<b>${clock(left)}</b>`); full.title = txt('It is full: hungry again in {n} min', { n: Math.ceil(left / 60) }); }
  }
  function place() {
    const g = game(), w = g.sys && podOf(g.sys).find((q) => q.id === id); if (!w) { api.close(); return; }
    const at = whaleAt(g.sys, w, g.T), s = view().toScreen(at.x, at.y), W = innerWidth, H = innerHeight;
    if (s.x < -OUT || s.y < -OUT || s.x > W + OUT || s.y > H + OUT) { api.close(); return; }
    const e = insets(doc), cw = el.offsetWidth, h = el.offsetHeight, r = Math.min(H * 0.25, Math.max(18, w.half * 1.15 * view().cam.z)) + GAP, above = s.y - r - h;
    const x = Math.max(e.left, Math.min(W - e.right - cw, s.x - cw / 2)), y = Math.max(e.top, Math.min(H - e.bottom - h, above >= e.top ? above : s.y + r));
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  const api = {
    el, get isOpen() { return !el.hidden; }, get id() { return id; },
    open(one) { id = one; sings = 0; el.hidden = false; view().whale = id; fill(); place(); },
    close() { if (el.hidden) return; id = null; el.hidden = true; view().whale = null; onClose(); },
    tick() { if (!el.hidden) { fill(); place(); } },
  };
  $('.wh-close').addEventListener('click', () => api.close());
  $('.wh-feed').addEventListener('click', () => { if (id) { if (onFeed(id)?.ok) sings = performance.now() + SINGS; fill(); place(); } });
  return api;
}
