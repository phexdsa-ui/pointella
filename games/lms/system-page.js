// Last Man Standing: the page with your star system in 3D (docs/lms/system-3d.md; Phex: "the map stays 2D from usability. 3D is for viewing it. also in
// game"). Its picture is system-3d.js, loaded with three.js the first time; here are its title, keys, names and fingers. Nothing here gives orders.
//
//   const sp = createSystemPage({ before, game, me, from, fleetOf, name, title, hall, hint })
//     before: the element the page goes in front of; game(), me(): the game that is looked at (yours, or the one you Watch) and your seat in it;
//     from(): what the map shows, { x, y, span }; fleetOf(pid), name(pid): a player's ships and name; title(): the system's name; hall(): the
//     Wing hall that stands there (net.hall) or null; hint(text, ms)
//   sp.open() / sp.leave(), sp.isOpen
//   sp.frame(dt, events)   every frame while it is open, inside the drawing between two ticks
//   sp.home()              the camera goes to your mothership
//   sp.reset()             another game: shut
//   sp.s3                  the 3D view, for tests
import { TEAMS } from './rules.js';
import { dotIcon } from '../../ui/icons.js';
import { discLabel } from './hud.js';
import { fullKey } from './words.js';
import { createWindow } from '../../ui/window.js';
import { t as txt } from '../../ui/text.js';

const LABELS = 14, W = 92, H = 19;   // so many names at most, and the room each needs

export function createSystemPage({ before, game, me, from = () => null, fleetOf, name, title, hall = () => null, hint = () => {}, doc = document }) {
  const { el, $ } = createWindow({ id: 'sys3d', before, doc, html: `<canvas class="fp-3d" title="Drag to move, two fingers zoom, turn and tilt, tap something to follow it"></canvas><div class="fp-names" aria-hidden="true"></div><p class="fp-wait" role="status"></p>
  <div class="fp-top"><i class="ti" data-ic="system"></i><b class="fp-name"></b><button class="pt-disc fp-full" data-ic="full" aria-label="Fullscreen"></button><button class="pt-disc fp-close" data-ic="close" title="Back to the map" aria-label="Back to the map"></button></div>
  <button class="pt-disc sy-whole" title="The whole system"></button>` });
  const canvas = $('.fp-3d'), names = $('.fp-names'), whole = $('.sy-whole'); let open = false, s3 = null, making = null, steps = 0, ready = false;
  dotIcon(whole, 'whole'); discLabel(whole, txt('System')); fullKey($('.fp-full'));
  $('.fp-close').addEventListener('click', leave); whole.addEventListener('click', () => s3?.whole());
  const doing = (what) => { try { window.Android?.doing?.(what); } catch { /* an older app */ } };   // for the app's report of a stop (last-stop.js)

  // Opened as a fight's View is (docs/lms/battles.md, "The freeze on View"): the map's pictures are put away first, this one comes on the screen after its third frame
  async function show() {
    if (open || !game()?.sys) return; open = true; ready = false; steps = 0; el.hidden = false; el.classList.add('coming'); doc.body.dataset.space = ''; names.replaceChildren(); $('.fp-name').textContent = title(); $('.fp-wait').textContent = txt('Flying in…'); doing('3D system: loading');
    try {
      making ??= import('./system-3d.js').then((m) => m.createSystem3d({ canvas, host: el, fleetOf }));
      const got = await making; if (!open) return; const g = game(); if (!g?.sys) { leave(); return; }
      s3 = got; doing('3D system: setting up'); s3.show(g, me(), from(), hall()); ready = true; $('.fp-wait').textContent = '';
      try { if (!localStorage.getItem('lms-space-touch')) { localStorage.setItem('lms-space-touch', '1'); hint(txt('One finger moves. Two fingers zoom, turn and tilt. Tap something to follow it'), 6000); } } catch { /* private mode */ }
    } catch (e) { console.warn('system in 3D:', e?.message ?? e); making = null; if (open) { leave(); hint(txt('The 3D view did not load. Try again'), 3200); } }
  }
  function leave() { if (!open) return; open = ready = false; el.hidden = true; delete doc.body.dataset.space; doing('the map'); }

  // the names: what you follow first, you, the fights, your fleets, the motherships of your team, the worlds, then the others. None over another
  const rank = (o, on, team) => (o.id === on ? 0 : o.kind === 'ms' && o.own ? 1 : o.kind === 'fight' ? (o.own ? 2 : 6) : o.kind === 'fleet' && o.own ? 3 : o.kind === 'ms' ? (o.team === team ? 4 : 7) : o.kind === 'place' ? 4.5 : o.kind === 'world' ? 5 : o.kind === 'monster' ? 6 : 9);
  function textOf(o, on) {
    if (o.kind === 'ms') return o.own ? txt('You') : name(o.pid); if (o.kind === 'fleet') return o.own ? txt('Fleet {n}', { n: o.idx + 1 }) : o.id === on ? `${name(o.pid)} ${o.ships}` : '';
    if (o.kind === 'fight') return txt('Battle'); if (o.kind === 'place' && o.what === 'aerie') return txt('Aerie'); if (o.kind === 'monster' && o.id !== on && o.px < 36) return ''; if (o.kind === 'world') return o.id === 'sun' || ((o.moon || o.body === 'comet') && o.id !== on && o.px < 14) ? '' : o.name; return o.name;
  }
  function label() {
    const g = game(), team = g.P(me())?.team, on = s3.state.following, w = s3.stage.width, h = s3.stage.height, list = [], top = 60;
    for (const o of s3.items.filter((q) => q.seen).map((q) => ({ o: q, r: rank(q, on, team) })).filter((q) => q.r < 9).sort((a, b) => a.r - b.r || b.o.px - a.o.px)) {
      if (list.length >= LABELS) break; const q = o.o, text = textOf(q, on); if (!text) continue; const x = q.sx, y = q.sy - Math.min(q.px / 2, h * 0.3) - 7;
      if (x < W / 2 || x > w - W / 2 || y < top || y > h - 30 || list.some((l) => Math.abs(l.x - x) < W && Math.abs(l.y - y) < H)) continue; list.push({ q, text, x, y });
    }
    const spans = names.children; while (spans.length < list.length) names.append(doc.createElement('span')); while (spans.length > list.length) names.lastChild.remove();
    list.forEach((l, i) => { const s = spans[i]; if (s.textContent !== l.text) s.textContent = l.text; s.style.color = l.q.own ? 'var(--dot-soft)' : TEAMS[l.q.team]?.color ?? 'var(--ink)'; s.classList.toggle('on', l.q.id === on); s.classList.toggle('small', l.q.kind === 'world'); s.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -100%)`; });
  }
  function frame(dt, events = []) {
    if (!open || !ready) return; const g = game(); if (!g?.sys) { leave(); return; }
    if (steps < 3) doing(`3D system: frame ${steps + 1}`); s3.frame(dt, g, events); if (steps < 3 && ++steps === 3) { doing('3D system: running'); el.classList.remove('coming'); } label();
  }
  return { open: show, leave, frame, reset: leave, home() { if (ready) s3.home(); }, get isOpen() { return open; }, get s3() { return s3; }, el };
}
