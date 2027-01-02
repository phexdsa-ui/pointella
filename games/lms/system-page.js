// Last Man Standing: your star system in 3D (docs/lms/system-3d.md; Phex: "can we render the whole system so it becomes 3D visible?", then "i would say all
// interactions. if one wants to flip back they can do it"). Its picture is system-3d.js, loaded with three.js the first time. Two ways:
//   play   your own system: the picture lies under the map's canvas (body[data-deep]), and the map's own code goes on over it: every key, ring, flag and order
//          is the flat map's, only the sums between screen and system are the picture's (view.lens). The camera is one with the flat map's (view.cam)
//   look   a system you Watch: a page of its own with a title and keys (body[data-space]); a tap follows
//
//   const sp = createSystemPage({ before, map, view, game, me, watching, busy, from, fleetOf, name, title, hint })
//     before: the element the page goes in front of; map: the map's canvas, view(): its view; game(), me(): the game that is looked at (yours, or the
//     one you Watch) and your seat in it; watching(): it is one you Watch; busy(): a finger holds something, the camera stays; from(): what the map shows,
//     { x, y, span }; fleetOf(pid), name(pid): a player's ships and name; title(): the system's name; hall(): the Wing hall that stands there (net.hall); race(): race-live.js or null
//     or null; hint(text, ms); changed(): it opened or shut
//   sp.open() / sp.leave(), sp.isOpen, sp.plays: open to play, sp.ready: its picture is there
//   sp.frame(dt, events)   every frame while it is open, inside the drawing between two ticks; to play: before view.frame
//   sp.home()              the camera goes to your mothership
//   sp.reset()             another game: shut, and open again when you were playing in 3D (choice)
//   sp.s3                  the 3D view, for tests
import { TEAMS } from './rules.js';
import { layNames } from './names-3d.js';
import { dotIcon } from '../../ui/icons.js';
import { discLabel } from './hud.js';
import { fullKey } from './words.js';
import { createWindow } from '../../ui/window.js';
import { t as txt } from '../../ui/text.js';

export function createSystemPage({ before, map, view, game, me, watching = () => false, busy = () => false, from = () => null, fleetOf, name, title, hall = () => null, race = () => null, hint = () => {}, changed = () => {}, doc = document }) {
  const { el, $ } = createWindow({ id: 'sys3d', before, doc, html: `<canvas class="fp-3d" title="Drag to move, two fingers zoom, turn and tilt, tap something to follow it"></canvas><div class="fp-names" aria-hidden="true"></div><p class="fp-wait" role="status"></p>
  <div class="fp-top"><i class="ti" data-ic="system"></i><b class="fp-name"></b><button class="pt-disc fp-full" data-ic="full" aria-label="Fullscreen"></button><button class="pt-disc fp-close" data-ic="close" title="Back to the map" aria-label="Back to the map"></button></div>
  <button class="pt-disc sy-whole" title="The whole system"></button>` });
  const canvas = $('.fp-3d'), names = $('.fp-names'), whole = $('.sy-whole'); let open = false, s3 = null, making = null, steps = 0, ready = false, play = false, cam = null;
  dotIcon(whole, 'whole'); discLabel(whole, txt('System')); fullKey($('.fp-full'));
  $('.fp-close').addEventListener('click', leave); whole.addEventListener('click', () => s3?.whole());
  const doing = (what) => { try { window.Android?.doing?.(what); } catch { /* an older app */ } };   // for the app's report of a stop (last-stop.js)

  // Opened as a fight's View is (docs/lms/battles.md, "The freeze on View"): the map's pictures are put away first, this one comes on the screen after its third frame
  async function show() {
    if (open || !game()?.sys) return; open = true; play = !watching(); cam = null; ready = false; steps = 0; el.hidden = false; el.classList.add('coming'); if (play) doc.body.dataset.deep = 'coming'; else doc.body.dataset.space = ''; changed(); names.replaceChildren(); $('.fp-name').textContent = title(); $('.fp-wait').textContent = txt('Flying in…'); doing('3D system: loading');
    try {
      making ??= import('./system-3d.js').then((m) => m.createSystem3d({ canvas, host: el, fleetOf, also: { el: map, on: () => open && ready && play && !busy() } }));
      const got = await making; if (!open) return; const g = game(); if (!g?.sys) { leave(); return; }
      s3 = got; s3.play = play ? { selected: view().selected, ghost: null } : null; doing('3D system: setting up'); s3.show(g, me(), from(), hall()); ready = true; $('.fp-wait').textContent = '';
      try { const seen = play ? 'lms-space-play' : 'lms-space-touch'; if (!localStorage.getItem(seen)) { localStorage.setItem(seen, '1'); hint(play ? txt('One finger moves. Two fingers zoom, turn and tilt. All else is as on the flat map') : txt('One finger moves. Two fingers zoom, turn and tilt. Tap something to follow it'), 6000); } } catch { /* private mode */ }
    } catch (e) { console.warn('system in 3D:', e?.message ?? e); making = null; if (open) { leave(); hint(txt('The 3D view did not load. Try again'), 3200); } }
  }
  function leave() { if (!open) return; open = ready = false; el.hidden = true; delete doc.body.dataset.space; delete doc.body.dataset.deep; view().lens = null; changed(); doing('the map'); }
  // one camera: whoever set the flat map's (a key, the minimap, a place in the chat) flies this one there; then the flat one stands where this one looks
  function follow(v) { const c = v.cam; if (cam && Math.abs(c.x - cam.x) + Math.abs(c.y - cam.y) + Math.abs(c.z / cam.z - 1) > 1e-9) s3.look(c.x, c.y, c.z); }
  function stand(v) { const q = s3.spot; Object.assign(v.cam, q); cam = { ...q }; }

  // the names: what you follow first, you, the fights, your fleets, the motherships of your team, the worlds, then the others. None over another
  const rank = (o, on, team) => (o.id === on ? 0 : o.kind === 'ms' && o.own ? 1 : o.kind === 'fight' ? (o.own ? 2 : 6) : o.kind === 'fleet' && o.own ? 3 : o.kind === 'ms' ? (o.team === team ? 4 : 7) : o.kind === 'place' ? 4.5 : o.kind === 'world' || o.kind === 'racer' ? 5 : o.kind === 'monster' ? 6 : 9);
  function textOf(o, on) {
    if (o.kind === 'ms') return o.own ? txt('You') : name(o.pid); if (o.kind === 'fleet') return o.own ? txt('Fleet {n}', { n: o.idx + 1 }) : o.id === on ? `${name(o.pid)} ${o.ships}` : '';
    if (o.kind === 'fight') return txt('Battle'); if (o.kind === 'place' && o.what === 'aerie') return txt('Aerie'); if (o.kind === 'monster' && o.id !== on && o.px < 36) return ''; if (o.kind === 'world') return o.id === 'sun' || ((o.moon || o.body === 'comet') && o.id !== on && o.px < 14) ? '' : o.name; return o.name;
  }
  function label() {
    const g = game(), team = g.P(me())?.team, on = s3.state.following, list = [];
    for (const { o } of s3.items.filter((q) => q.seen).map((q) => ({ o: q, r: rank(q, on, team) })).filter((q) => q.r < 9).sort((x, y) => x.r - y.r || y.o.px - x.o.px)) {
      const text = textOf(o, on); if (text) list.push({ text, x: o.sx, y: o.sy - Math.min(o.px / 2, s3.stage.height * 0.3) - 7, color: o.own ? 'var(--dot-soft)' : o.color ?? TEAMS[o.team]?.color ?? 'var(--ink)', on: o.id === on, small: o.kind === 'world' });
    }
    layNames(names, list, { w: s3.stage.width, h: s3.stage.height });
  }
  function frame(dt, events = []) {
    if (!open || !ready) return; const g = game(); if (!g?.sys) { leave(); return; }
    const v = play ? view() : null; if (v) { v.lens = s3.lens; follow(v); s3.play.selected = v.selected; const t = v.tpPreview; s3.play.ghost = t && !t.why ? t : null; }
    s3.race = race();
    if (steps < 3) doing(`3D system: frame ${steps + 1}`); s3.frame(dt, g, events); if (v) stand(v); if (steps < 3 && ++steps === 3) { doing('3D system: running'); el.classList.remove('coming'); if (play) doc.body.dataset.deep = 'on'; } label();
  }
  return { open: show, leave, frame, reset() { const again = open && play; leave(); if (again) show(); }, home() { if (ready) s3.home(); }, get isOpen() { return open; }, get plays() { return open && play; }, get ready() { return ready; }, get s3() { return s3; }, el };
}
