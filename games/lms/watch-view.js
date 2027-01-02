// Last Man Standing: 👁 Watch, step 4 of the 🏗 page (docs/lms/built.md; Phex: "watch shall work yes").
// Another system of the galaxy, live, without moving your mothership: a copy of its game follows the
// server (net.watch / net.watched) and is drawn here with the map's own drawing (view.js), over the map.
// Your own system goes on meanwhile. ✕ or 🏗 takes you back.
//
//   const wv = createWatchView({ before, onClose, gl })   gl(): its dots on the GPU (a canvas under its map)
//   wv.start(watched, { name, team, x, y })   watched: net.watched; the camera on x, y
//     watched.stand: a Rift Breach from the Stadium's stand (stand-host.js): the score and the clock in the bar, both teams seen alike, and the
//     camera goes where most ships fight until you take it (the key with the swords gives it back)
//   wv.look(x, y)  the camera there (the minimap's tap);  wv.follows
//   wv.frame(dt)   every frame while on;  wv.stop();  wv.isOn;  wv.place(box): the bar's room
import { createView } from './view.js';
import { dotIcons } from '../../ui/icons.js';
import { createWindow } from '../../ui/window.js';
import { TEAMS } from './rules.js';
import { t as txt } from '../../ui/text.js';

const LOOK_S = 4, WIDE = 2300;   // choices: how long the camera stays with a fight at least, and how much of the map it shows then
// who looks on is nobody: no ship, no team
const NOBODY = Object.freeze({ id: -1, team: -1, name: '', x: 0, y: 0, bot: false, away: true, fleets: Object.freeze([]) });

export function createWatchView({ before, onClose = () => {}, gl = () => true, doc = document }) {
  const { el, $ } = createWindow({ id: 'watch', before, doc, html: `<canvas class="wv-gl"></canvas><canvas class="wv-map" title="Drag to look around"></canvas>
  <div class="wv-bar pt-panel"><i class="ti" data-ic="watch"></i><b class="wv-name"></b><span class="wv-score" hidden></span><span class="wv-live"><i class="ti" data-ic="online"></i></span><small class="wv-late" hidden></small><button class="pt-key wv-follow" data-ic="attack" title="Follow the fights" aria-label="Follow the fights" hidden></button><button class="pt-key wv-close" data-ic="close" title="Back to your system" aria-label="Back to your system"></button></div>` });
  const canvas = $('.wv-map');
  const fingers = new Map(); let view = null, w = null, me = 0, follows = false, goal = null, stay = 0, drawn = '';
  $('.wv-close').addEventListener('click', () => onClose());
  const follow = (on) => { follows = on; stay = 0; goal = null; const k = $('.wv-follow'); k.classList.toggle('on', on); k.ariaPressed = String(on); };
  $('.wv-follow').addEventListener('click', () => follow(!follows));
  const zoom = (k) => { view.cam.z = Math.max(view.minZ(), Math.min(2, view.cam.z * k)); };
  canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {   // one finger moves the map, two zoom it
    const f = fingers.get(e.pointerId); if (!f || !view) return; const n = fingers.size, other = n > 1 ? [...fingers].find(([id]) => id !== e.pointerId)[1] : null, k = view.flip ?? 1;
    if (follows && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 2) follow(false);
    view.cam.x -= k * (e.clientX - f.x) / view.cam.z / n; view.cam.y -= (e.clientY - f.y) / view.cam.z / n;
    if (other) zoom(Math.hypot(e.clientX - other.x, e.clientY - other.y) / Math.max(1, Math.hypot(f.x - other.x, f.y - other.y)));
    f.x = e.clientX; f.y = e.clientY;
  });
  const up = (e) => { fingers.delete(e.pointerId); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { if (!view) return; e.preventDefault(); if (follows) follow(false); zoom(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  // the stand's camera: the fight with the most ships, else an anchor somebody takes, else the rift
  function direct(dt) {
    const g = w.g; if ((stay -= dt) <= 0) {
      stay = LOOK_S; let most = 0; goal = null;
      for (const b of g.battles) { let n = b.ms != null ? 20 : 0; for (const f of g.fleets) if (f.battle === b.id) n += f.ships; if (n > most) { most = n; goal = { id: b.id, x: b.x, y: b.y }; } }
      if (!goal) { const a = g.rift.map.anchors.find((a) => g.rift.st.anchors[a.id].by != null); goal = a ? { x: a.x, y: a.y } : { x: 0, y: 0 }; }
    }
    const b = goal.id == null ? null : g.battles.find((x) => x.id === goal.id); if (b) { goal.x = b.x; goal.y = b.y; }
    const k = 1 - Math.exp(-dt * 1.6), z = Math.min(view.size.W, view.size.H) / WIDE; view.cam.x += (goal.x - view.cam.x) * k; view.cam.y += (goal.y - view.cam.y) * k; view.cam.z += (Math.max(view.minZ(), z) - view.cam.z) * k;
  }
  function score() {   // anchors held and the time left, or who has won
    const g = w.g, left = Math.max(0, Math.ceil(g.gameS - g.T)), o = g.over, now = `${g.rift.count(0)} ${g.rift.count(1)} ${left} ${!!o}`; if (now === drawn) return; drawn = now;
    const s = $('.wv-score'), chip = (t, text) => { const c = doc.createElement('span'), m = doc.createElement('i'); c.className = 'wv-team'; m.className = 'pt-mood'; m.style.color = TEAMS[t].color; c.append(m, String(text)); return c; }, b = doc.createElement('b');
    b.textContent = o ? txt('{team} wins', { team: TEAMS[o.winner]?.name ?? '' }) : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; s.replaceChildren(chip(0, g.rift.count(0)), b, chip(1, g.rift.count(1)));
  }
  doc.defaultView.addEventListener('resize', () => view?.resize());
  const api = {
    get isOn() { return !!w; },
    get view() { return view; },
    get watched() { return w; },
    get name() { return $('.wv-name').textContent; },   // of the system
    get me() { return me; },   // the seat it is drawn as (the minimap too)
    start(watched, { name = '', team = 0, x = 0, y = 0 } = {}) {
      w = watched; el.hidden = false; doc.body.dataset.watch = '';
      $('.wv-name').textContent = name;
      // drawn as one of your team's away seats there: your team's colours, no fleet of its own (choice)
      me = watched.stand ? -1 : watched.g.players.find((p) => p.team === team)?.id ?? 0;
      if (watched.stand) { const P = watched.g.P; watched.g.P = (id) => (id === -1 ? NOBODY : P(id)); }
      fingers.clear(); drawn = ''; for (const c of ['.wv-score', '.wv-follow']) $(c).hidden = !watched.stand; $('.wv-live').hidden = !!watched.late; $('.wv-late').hidden = !watched.late; $('.wv-late').textContent = watched.late ? txt('{n} s late', { n: watched.late }) : ''; if (watched.stand) doc.body.dataset.watch = 'rift'; follow(!!watched.stand);
      // its dots on the GPU like the map's (gl-dots.js, docs/lms/performance.md); gl() false (?gl=0): all on 2D
      view = createView(canvas, watched.g, { me, gl: gl() ? $('.wv-gl') : null });
      view.resize();
      view.cam.x = x; view.cam.y = y; view.cam.z = Math.min(view.size.W, view.size.H) / (watched.stand ? WIDE : 900);
    },
    stop() { w = null; view = null; el.hidden = true; delete doc.body.dataset.watch; },
    look(x, y) { if (!view) return; follow(false); view.cam.x = x; view.cam.y = y; }, get follows() { return follows; }, get goal() { return goal; },
    frame(dt) { if (!view) return; if (w.stand) { score(); if (follows) direct(Math.min(dt, 0.1)); } view.frame(dt); },
    place(box) { const s = $('.wv-bar').style; s.left = `${box.left}px`; s.top = `${box.top}px`; s.right = `${box.right}px`; },
    el,
  };
  return api;
}
