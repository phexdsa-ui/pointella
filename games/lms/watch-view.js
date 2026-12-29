// Last Man Standing: 👁 Watch, step 4 of the 🏗 page (docs/lms/built.md; Phex: "watch shall work yes").
// Another system of the galaxy, live, without moving your mothership: a copy of its game follows the
// server (net.watch / net.watched) and is drawn here with the map's own drawing (view.js), over the map.
// Your own system goes on meanwhile. ✕ or 🏗 takes you back.
//
//   const wv = createWatchView({ before, onClose, gl })   gl(): its dots on the GPU (a canvas under its map)
//   wv.start(watched, { name, team, x, y })   watched: net.watched; the camera on x, y
//   wv.frame(dt)   every frame while on;  wv.stop();  wv.isOn;  wv.place(box): the bar's room
import { createView } from './view.js';
import { dotIcons } from '../../ui/icons.js';

export function createWatchView({ before, onClose = () => {}, gl = () => true, doc = document }) {
  const el = doc.createElement('div'); el.id = 'watch'; el.hidden = true;
  el.innerHTML = `<canvas class="wv-gl"></canvas><canvas class="wv-map" title="Drag to look around"></canvas>
  <div class="wv-bar pt-panel"><i class="ti" data-ic="watch"></i><b class="wv-name"></b><span class="wv-live"><i class="ti" data-ic="online"></i></span><button class="pt-key wv-close" data-ic="close" title="Back to your system" aria-label="Back to your system"></button></div>`;
  before.parentNode.insertBefore(el, before);
  dotIcons(el);
  const $ = (s) => el.querySelector(s), canvas = $('.wv-map');
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  let view = null, w = null, drag = null, me = 0;
  $('.wv-close').addEventListener('click', () => onClose());
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!drag || !view) return; view.cam.x -= (e.clientX - drag.x) / view.cam.z; view.cam.y -= (e.clientY - drag.y) / view.cam.z; drag = { x: e.clientX, y: e.clientY }; });
  const up = () => { drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { if (!view) return; e.preventDefault(); view.cam.z = Math.max(view.minZ(), Math.min(2, view.cam.z * Math.exp(-e.deltaY * 0.0015))); }, { passive: false });
  doc.defaultView.addEventListener('resize', () => view?.resize());
  const api = {
    get isOn() { return !!w; },
    get view() { return view; },
    get watched() { return w; },
    get me() { return me; },   // the seat it is drawn as (the minimap too)
    start(watched, { name = '', team = 0, x = 0, y = 0 } = {}) {
      w = watched; el.hidden = false; doc.body.dataset.watch = '';
      $('.wv-name').textContent = name;
      // drawn as one of your team's away seats there: your team's colours, no fleet of its own (choice)
      me = watched.g.players.find((p) => p.team === team)?.id ?? 0;
      // its dots on the GPU like the map's (gl-dots.js, docs/lms/performance.md); gl() false (?gl=0): all on 2D
      view = createView(canvas, watched.g, { me, gl: gl() ? $('.wv-gl') : null });
      view.resize();
      view.cam.x = x; view.cam.y = y; view.cam.z = Math.min(view.size.W, view.size.H) / 900;
    },
    stop() { w = null; view = null; el.hidden = true; delete doc.body.dataset.watch; },
    frame(dt) { if (!view) return; view.frame(dt); },
    place(box) { const s = $('.wv-bar').style; s.left = `${box.left}px`; s.top = `${box.top}px`; s.right = `${box.right}px`; },
    el,
  };
  return api;
}
