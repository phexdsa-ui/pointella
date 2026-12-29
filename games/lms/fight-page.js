// Last Man Standing: what a tap on a fight's centre opens (docs/lms/battles.md; Phex: "shows as option join / speed join /
// cancel ... and view. yes i want to enter a 3D view of the fight"): the ring of discs round the marker, and the full screen
// page with the fight in 3D (fight-3d.js, loaded with three.js the first time).
//
//   const fp = createFightPage({ before, ring, game, me, picked, fleetOf, name, hint, sent })
//     before: the element the page goes in front of; ring: the ring's box (.lms-ring); game(), me(): the game and your seat;
//     picked(): the fleets in your group; fleetOf(pid): the ships a player picked; name(pid); hint(text, ms); sent(): after an order
//     keys: the page's discs in place of the game's own: [{ id, icon, label, title, when: 'fight' | 'end' | undefined (always),
//     main, run }]; the fleets at the side take no orders then, a tap only looks at one: own() says which and what each does,
//     [{ f, ships, key, word, icon, title }] (fleet-state.js; out: it is beaten, there is nothing to look at); title: over the page; board(won): what stands at the end instead of the game's words, { text, colour, el }; onLeave()
//     (the battle simulator, games/sim/); items(): what you can use in the fight, at the left edge: [{ id, icon, label, title, n: how many
//     are left, left and total: seconds it still works, run }]; details(): which ships are finer ones, whole(team): that side flies all three factions of its colour (fight-3d.js); effects(): the extra effects (fight-extra.js)
//   fp.open(key) / fp.close(), fp.key      the ring, on that fight (fights.js)
//   fp.tick(t, at)        every frame: at(fight) where its marker is on the screen; closes it when the fight is over
//   fp.join(key, fast)    sends the group (or every free fleet when none is picked); fast: they speed up as soon as they fly
//   fp.view(key) / fp.leave(), fp.isOpen   the 3D page
//   fp.frame(dt, events, gap)   every frame while it is open, inside the drawing between two ticks
//   fp.quiet              your fleets are gone, but the enemy is still there: the page stays, Join sends new ones (fights.js stillThere)
//   fp.bare               Hide is on: only the battle and the eye that brings the rest back
//   fp.reset()            another game: all of it shut
//   fp.f3                 the 3D view, for tests
import { FLAGS, MONSTERS, RULES, TEAMS, TYPES } from './rules.js';
import { dotIcon, dotIcons } from '../../ui/icons.js';
import { addHalo, drawHalo, keepOn, ringDisc, FLEET_HALO } from './ring.js';
import { discLabel } from './hud.js';
import { fullKey } from '../../ui/fullscreen.js';
import { fleetState, fleetAct, fleetPips, ACT_GUARD_MS } from './fleet-state.js';
import { createFightRings } from './fight-rings.js';
import { createRush, fightOf, freeFor, headed, nextAt, sidesOf, stillThere, targetOf } from './fights.js';
import { BOSS } from './battle-fx.js';
import { drawTreasure, MONSTER_COLOUR } from './monsters.js';
import { xyText } from './places.js';
import { t as words } from '../../ui/text.js';

const LABELS = 12, LABEL_W = 96, LABEL_H = 22;

export function createFightPage({ before, ring, game, me, picked, fleetOf, name, hint, sent = () => {}, details = () => null, whole = () => false, effects = () => null, items = () => [], keys = null, own = () => [], views: moreViews = [], title = null, board = null, onLeave = () => {}, doc = document }) {
  let key = null, rush = null, rushOf = null, f3 = null, making = null, open = null, over = null, sideT = 0, was = null, quiet = null;   // was: the open fight as it was last
  const at = (k) => fightOf(game(), k) ?? (k === open ? quiet : null);
  const now = () => (key ? fightOf(game(), key) : null);
  const mine = () => game().P(me()).fleets;
  const inIt = (fight) => fight.units.filter((f) => f.owner === me());
  const coming = (fight) => mine().filter((f) => headed(fight, f));
  const leaving = (fight) => inIt(fight).filter((f) => f.state !== 'home' && f.retreat <= 0);
  const many = (n, word) => `${n} fleet${n === 1 ? '' : 's'} ${word}`;

  // ---------- the orders ----------
  function join(k, fast) {   // with no group: every free fleet, but once a fight is lost not the beaten ones on their way home
   
    const g = game(), fight = at(k); if (!fight) { hint('That fight is over'); return false; }
    const group = picked(), from = group.length ? group : mine().filter((f) => !(k === open && quiet && f.order?.kind === 'home' && f.ships <= g.capOf(f.type) * RULES.defeatAt)), go = freeFor(g, fight, from), way = fast ? coming(fight).filter((f) => !group.length || group.includes(f)) : [];
    if (!go.length && !way.length) { hint(coming(fight).length ? 'Your fleets are on their way' : inIt(fight).length ? 'Your fleets are in it' : 'No fleet is free', 2200); return false; }
    const r = go.length ? g.send(me(), go.map((f) => f.id), targetOf(fight)) : { ok: true, sent: 0 };
    if (!r.ok) { hint(r.why, 2400); return false; }
    if (fast) { hurry(g, fight, [...go, ...way].map((f) => f.id)); }
    hint(`${many(r.sent || way.length, fast ? 'at full speed to the fight' : 'joining the fight')}`, 2200); sent(); return true;
  }
  function hurry(g, fight, ids) { if (rushOf !== g) { rushOf = g; rush = createRush(g, me()); } rush.add(fight, ids); rush.tick(); }
  function retreat(k) {
    const g = game(), fight = fightOf(g, k), n = (fight ? leaving(fight) : []).filter((f) => g.retreat(me(), f.id).ok).length;
    hint(n ? `${many(n, n === 1 ? 'retreats' : 'retreat')}` : 'None of your fleets is in it', 2200); sent();
  }
  // Cancel: fleets on their way there turn back; with none on the way it only shuts the ring
  function cancel(k) {
    const g = game(), fight = fightOf(g, k), back = fight ? coming(fight) : [];
    if (back.length) { const r = g.send(me(), back.map((f) => f.id), { kind: 'home' }); hint(r.ok ? many(r.sent, 'turning back') : r.why, 2200); sent(); }
    close();
  }

  // ---------- the ring ----------
  const ITEMS = [
    { id: 'join', icon: 'attack', label: 'Join', title: 'Send your group into this fight', run: () => { if (join(key, false)) close(); } },
    { id: 'fast', icon: 'boost', label: 'Speed join', title: 'Send your group and speed it up', run: () => { if (join(key, true)) close(); } },
    { id: 'view', icon: 'watch', label: 'View', title: 'See this fight in 3D', run: () => { const k = key; close(); view(k); } },
    { id: 'retreat', icon: 'retreat', label: 'Retreat', title: 'Your fleets leave this fight, a tenth of the ships stays behind', run: () => { retreat(key); close(); } },
    { id: 'cancel', icon: 'close', label: 'Cancel', title: 'Fleets on their way there turn back; else only shut this', run: () => cancel(key) },
  ];
  function openRing(k) {
    key = k; ring.replaceChildren(); addHalo(ring);
    const mid = doc.createElement('button'); mid.className = 'mid'; mid.title = 'Join'; mid.setAttribute('aria-label', 'Join'); dotIcon(mid, 'attack'); mid.addEventListener('click', (e) => { e.stopPropagation(); ITEMS[0].run(); }); ring.append(mid);
    ITEMS.forEach((it, i) => {
      const b = ringDisc(i, ITEMS.length); b.dataset.id = it.id; b.title = it.title; dotIcon(b, it.icon); discLabel(b, it.label);
      b.addEventListener('click', (e) => { e.stopPropagation(); it.run(); }); ring.append(b);
    });
    const sum = doc.createElement('div'); sum.className = 'sum'; ring.append(sum); ring.hidden = false;
  }
  function close() { key = null; ring.hidden = true; ring.replaceChildren(); }
  const teamName = (t) => TEAMS[t]?.name ?? '';
  const ordered = (fight) => { const g = game(), mine = g.P(me())?.team; return sidesOf(g, fight).sort((a, b) => (b.team === mine) - (a.team === mine) || (b.team >= 0) - (a.team >= 0)); };   // yours first
  function score(el, fight, words = true, more = '') {   // who fights, with how many ships
    const all = ordered(fight); if (all.length > 2) words = false;   // three or four names do not fit a phone: their colours say it
    const h = all.map((s) => (s.team < 0 ? `<b style="color:${MONSTER_COLOUR[fight.m.kind]}"><i class="ti" data-ic="monster"></i>${Math.ceil(s.k * 100)}%</b>` : `<b style="color:${TEAMS[s.team].color}">${words ? `${teamName(s.team)} ` : ''}${s.ships}</b>`)).join('') + more;
    if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; dotIcons(el); }
  }
  function tick(t, at) {
    rush?.tick(); if (!key) return;
    const fight = now(); if (!fight || game().over) { close(); return; }
    ring.querySelector('[data-id="retreat"]').disabled = !leaving(fight).length;
    score(ring.querySelector('.sum'), fight, false, `<small>${xyText(fight.x, fight.y)}</small>`);
    keepOn(ring, at(fight), { all: 112, right: 62, bottom: 36 });
    drawHalo(ring.querySelector('.halo'), t, FLEET_HALO);
  }

  // ---------- the page ----------
  const el = doc.createElement('div'); el.id = 'fight'; el.hidden = true;
  el.innerHTML = `<canvas class="fp-3d" title="Drag to move, two fingers zoom, turn and tilt, tap a fleet to follow it"></canvas><div class="fp-names" aria-hidden="true"></div><p class="fp-wait" role="status"></p>
  <div class="fp-top"><i class="ti" data-ic="attack"></i><b class="fp-name"></b><button class="pt-disc fp-full" data-ic="full" aria-label="Fullscreen"></button><button class="pt-disc fp-close" data-ic="close" title="Back to the map" aria-label="Back to the map"></button></div>
  <div class="fp-score"></div><p class="fp-end" role="status" hidden></p>
  <div class="fp-card" role="status" hidden><i class="ti"></i><span><b></b><small></small></span></div>
  <div class="fp-views" role="menu" aria-label="Camera" hidden></div><button class="pt-disc fp-view" data-ic="look" aria-haspopup="menu" aria-expanded="false"></button><button class="pt-disc fp-hide" data-ic="watch"></button><div class="fp-keys"></div><div class="fp-items"></div><div class="fp-side"></div>`;
  before.parentNode.insertBefore(el, before); dotIcons(el);
  const rings = createFightRings({ fleetOf, doc }); el.querySelector('.fp-score').append(rings.el);
  const $ = (s) => el.querySelector(s), canvas = $('.fp-3d'), names = $('.fp-names');
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  $('.fp-close').addEventListener('click', leave); fullKey($('.fp-full'));
  const KEYS = keys ?? [
    { id: 'join', icon: 'attack', label: 'Join', title: 'Send your group into this fight', when: 'fight', run: () => join(open, false) },
    { id: 'fast', icon: 'boost', label: 'Speed join', title: 'Send your group and speed it up', when: 'fight', main: true, run: () => join(open, true) },
    { id: 'ret', icon: 'retreat', label: 'Retreat', title: 'Your fleets leave this fight, a tenth of the ships stays behind', when: 'fight', run: () => retreat(open) },
    { id: 'map', icon: 'map', label: 'To the map', title: 'Back to the map', when: 'end', main: true, run: () => leave() },
  ];
  for (const k of KEYS) { const b = doc.createElement('button'); b.className = `pt-disc fp-${k.id}${k.main ? ' lit' : ''}`; b.title = k.title; dotIcon(b, k.icon); discLabel(b, k.label); b.addEventListener('click', () => k.run(b)); $('.fp-keys').append(b); }
  const showKeys = (when) => { for (const k of KEYS) $(`.fp-${k.id}`).hidden = !!k.when && k.when !== when; };
  // your fingers (fight-camera.js), as on a map (Phex: "it rotates most of the time ... no better solution for rotation and moving
  // camera?"): one moves, round a fleet you follow it turns and tilts (Phex: "they should be able to adjust the angle"); two zoom to the spot between them, turned they turn it, both up or down tilt it. A tap on a fleet follows it,
  // one beside lets it go; two taps fly to that spot. With a mouse: the wheel zooms, the right button or Shift turns and tilts
  let toEditor = null;   // a tap goes to the camera sample editor instead
  const pts = new Map(), SLACK = 9, TAP_MS = 350, TWIST = 0.16; let pinch = null, tap = null, tapped = null, fling = null;
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const two = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; };
  const begin = () => { const n = two(); f3?.camera.grab(n.x, n.y); return { ...n, from: n, does: null, turns: false, starts: [...pts.values()].map((q) => ({ ...q })) }; };
  // what two fingers do is settled by their first px: both the same way up or down is a tilt, all else holds the picture
  function pinched(c) {
    const n = two(), p = pinch, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), [a, b] = [...pts.values()].map((q, i) => ({ x: q.x - p.starts[i].x, y: q.y - p.starts[i].y }));
    if (!p.does) {
      if (Math.max(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y)) < SLACK) return;
      const both = a.y * b.y > 0 && Math.min(Math.abs(a.y), Math.abs(b.y)) > 3, one = !both && Math.min(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y)) < 3; if (one && Math.max(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y)) < SLACK * 2) return;   // the other one has not moved yet
      p.does = both && !c.flat && Math.abs(n.d - p.from.d) < Math.abs(n.y - p.from.y) * 0.6 && Math.abs(n.x - p.from.x) < Math.abs(n.y - p.from.y) ? 'tilt' : 'hold';
    }
    if (p.does === 'tilt') c.tilt(n.y - p.y);
    else {
      if (c.fid == null) c.pan(n.x - p.x, n.y - p.y); if (n.d > 8 && p.d > 8) c.zoom(p.d / n.d, n.x, n.y);
      if (p.turns) c.twist(wrap(n.a - p.a), n.x, n.y); else if (Math.abs(wrap(n.a - p.from.a)) > TWIST) p.turns = true;   // a pinch is never quite straight: it turns only when you mean it
    }
    Object.assign(p, n);
  }
  canvas.addEventListener('pointerdown', (e) => {
    views(false);
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } const p = spot(e); pts.set(e.pointerId, p); f3?.camera.hold(pts.size); fling = null;
    tap = pts.size === 1 ? { ...p, at: e.timeStamp, turns: e.button === 2 || e.shiftKey } : null; pinch = pts.size === 2 ? begin() : null; if (tap) f3?.camera.grab(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !f3) return; const q = spot(e), dx = q.x - p.x, dy = q.y - p.y;
    if (tap && !tap.far) { if (Math.hypot(q.x - tap.x, q.y - tap.y) < SLACK) return; tap.far = true; }   // a finger that taps is never quite still
    Object.assign(p, q); const c = f3.camera;
    if (pts.size === 1) {
      if (tap?.turns || c.fid != null) { c.orbit(dx, dy); return; } c.pan(dx, dy);
      const ms = Math.max(1, e.timeStamp - (fling?.at ?? e.timeStamp - 16)), k = Math.min(1, ms / 60), v = fling ?? { x: 0, y: 0 }; fling = { x: v.x + (dx / ms - v.x) * k, y: v.y + (dy / ms - v.y) * k, at: e.timeStamp };
    } else if (pts.size === 2 && pinch) pinched(c);
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return; f3?.camera.hold(pts.size); pinch = pts.size === 2 ? begin() : null; const t = tap; if (!pts.size) tap = null;
    if (!pts.size && fling && f3 && e.timeStamp - fling.at < 60 && Math.hypot(fling.x, fling.y) > 0.25) f3.camera.pan(fling.x * 130, fling.y * 130);   // let go while moving: it glides on a little
    if (pts.size === 1 && f3) { const [q] = pts.values(); f3.camera.grab(q.x, q.y); } fling = null;
    if (e.type !== 'pointerup' || !t || t.far || pts.size || e.timeStamp - t.at > TAP_MS || !f3) return;
    const c = f3.camera, again = tapped && e.timeStamp - tapped.at < TAP_MS && Math.hypot(t.x - tapped.x, t.y - tapped.y) < 40; tapped = again ? null : { ...t, at: e.timeStamp };
    if (f3.victory) return;   // who flies there is nobody to follow
    if (again) c.dive(t.x, t.y); else if (toEditor) toEditor(c.pick(t.x, t.y)); else { const fid = c.pick(t.x, t.y); if (fid !== c.fid || fid != null) c.follow(fid); paintView(); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); const p = spot(e); f3?.camera.zoom(Math.exp(e.deltaY * 0.0012), p.x, p.y); }, { passive: false });
  // who moves the camera (Phex, 2026-12-27: "we got flat, cinematic, focused, free with timer to cinematic or on event (end), total free"): the
  // key says it, a tap opens the choice. Focused is a tap on a fleet
  const VIEWS = [['cinema', 'film', 'Cinematic', 'Shots of where the most is going on'], ['free', 'look', 'Free', 'You move it; after a while without a touch the shots begin'], ['locked', 'lock', 'Locked', 'You move it, and it stays until the fight is over'], ['flat', 'above', 'Flat', 'Straight from above, like the map']];
  const viewKey = $('.fp-view'), viewBox = $('.fp-views'), secs = doc.createElement('small'); viewKey.append(secs);
  for (const [id, icon, word, about] of VIEWS) { const b = doc.createElement('button'); b.className = 'pt-disc'; b.dataset.view = id; b.title = about; b.setAttribute('role', 'menuitemradio'); dotIcon(b, icon); discLabel(b, word); b.addEventListener('click', () => { f3?.camera.setStyle(id); views(false); }); viewBox.append(b); }
  function views(on) { viewBox.hidden = !on; viewKey.setAttribute('aria-expanded', on); el.classList.toggle('viewing', on); paintView(); }
  for (const v of moreViews) { const b = doc.createElement('button'); b.className = 'pt-disc'; b.dataset.more = v.id; b.title = v.title; dotIcon(b, v.icon); discLabel(b, v.label); b.addEventListener('click', () => { views(false); v.run(); }); viewBox.append(b); }
  viewKey.addEventListener('click', () => views(viewBox.hidden));
  function paintView() {
    const c = f3?.camera, now = c?.style ?? 'free', q = VIEWS.find((v) => v[0] === now), word = q?.[2] ?? 'Focused', left = c?.left != null && c.left <= 5 ? String(Math.ceil(c.left)) : '';
    dotIcon(viewKey, q?.[1] ?? 'target'); discLabel(viewKey, word); if (secs.textContent !== left) secs.textContent = left;
    const what = `Camera: ${word}`; if (viewKey.title !== what) { viewKey.title = what; viewKey.setAttribute('aria-label', what); } for (const b of viewBox.querySelectorAll('[data-view]')) { b.classList.toggle('lit', b.dataset.view === now); b.setAttribute('aria-checked', b.dataset.view === now); }
    card();
  }
  // the fleet you follow: what it is, its ships, what it does
  function card() {
    const e = $('.fp-card'), g = game(), f = open && f3?.camera.fid != null ? g.F(f3.camera.fid) : null; e.hidden = !f || !viewBox.hidden || !!over; if (e.hidden) return;
    const p = g.P(f.owner), put = (q, text) => { if (q.textContent !== text) q.textContent = text; }; dotIcon(e.firstChild, f.type); e.style.setProperty('--c', TEAMS[p.team].color);
    put(e.querySelector('b'), `${f.owner === me() ? 'Your' : name(f.owner)} ${TYPES[f.type].name}`); put(e.querySelector('small'), `${f.ships} of ${g.capOf(f.type)} ships · ${fleetState(g, f).word}`);
  }

  // Hide (Phex: "totally hide the UI inside ... while being able to zoom, select"): all of it goes but the battle; the key itself stays
  // where it is, as a faint eye, and brings it back (Phex: "but how to see the HUD again?")
  let bare = false; const hideKey = $('.fp-hide'); discLabel(hideKey, 'Hide');
  function setBare(on) { bare = on; el.classList.toggle('bare', on); hideKey.setAttribute('aria-pressed', on); hideKey.title = on ? 'Show the controls again' : 'Hide all controls, only the battle stays'; hideKey.setAttribute('aria-label', hideKey.title); }
  hideKey.addEventListener('click', () => { setBare(!bare); if (bare) once('lms-fight-bare', 'Tap the eye to see the controls again', 3500); }); setBare(false);
  function once(k, text, ms) {   // once on this phone
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch { return; }
    hint(text, ms);
  }

  const titleOf = (fight) => (fight.m ? BOSS[fight.m.kind].name : fight.ms ? `Siege of ${fight.ms.id === me() ? 'your station' : name(fight.ms.id)}` : 'Battle');
  async function view(k) {
    const fight = fightOf(game(), k); if (!fight) { hint('That fight is over'); return; }
    setBare(false); open = k; over = quiet = lastWon = prize = null; el.classList.remove('prized', 'boarded', 'hero'); delete $('.fp-end').dataset.quiet; was = fight; sideT = 0; el.hidden = false; doc.body.dataset.fight = ''; $('.fp-name').textContent = title ?? titleOf(fight); $('.fp-end').hidden = true; $('.fp-score').hidden = false; showKeys('fight');
    names.replaceChildren(); $('.fp-wait').textContent = 'Flying in…'; rings.reset(); views(false); paint(fight); side();
    try {
      making ??= import('./fight-3d.js').then((m) => m.createFight3d({ canvas, host: el, fleetOf, details, whole, effects }));
      const got = await making; if (open !== k) return;
      const still = fightOf(game(), k); if (!still) { leave(); hint('That fight is over'); return; }
      f3 = got; f3.show(game(), still, me()); paintView(); once('lms-fight-touch', 'One finger moves. Two fingers zoom, turn and tilt', 6000); $('.fp-wait').textContent = '';
    } catch (e) { console.warn('fight:', e?.message ?? e); making = null; if (open === k) { leave(); hint('The 3D view did not load. Tap View again', 3200); } }
  }
  function leave() { const from = open; open = over = quiet = was = null; el.hidden = true; delete doc.body.dataset.fight; pts.clear(); if (from) onLeave(); }
  function paint(fight) {
    rings.see(game(), fight); rings.paint(game(), fight, game().P(me())?.team);
    if (keys) return;
    const g = game(), free = freeFor(g, fight, picked().length ? picked() : mine()).length;
    $('.fp-join').disabled = !free; $('.fp-fast').disabled = !free && !coming(fight).some((f) => g.T >= f.boostReady); $('.fp-ret').disabled = !leaving(fight).length;
  }
  // your fleets down the right edge: ships, and what each does (fleet-state.js). A tap: one that is free joins, one on its
  // way there turns back, one in the fight is looked at
  function sideTap(id) {
    const g = game(), f = g.F(id), fight = at(open); if (!f || !fight) return;
    if (keys) { const q = own().find((o) => o.f === f); if (q?.out || q?.away) { hint(q.title, 2200); return; } }
    if (fight.units.includes(f)) { if (f3) { f3.look(f3.camera.fid === id ? null : id); paintView(); side(); } return; }   // once more: no longer
    const back = headed(fight, f); if (!back && !freeFor(g, fight, [f]).length) { hint(`This fleet is ${fleetState(g, f).word.toLowerCase()}`, 1800); return; }
    const r = g.send(me(), [id], back ? { kind: 'home' } : targetOf(fight)); hint(r.ok ? `Fleet ${f.idx + 1} ${back ? 'turns back' : 'joins the fight'}` : r.why, 1800); sent();
  }
  function side() {
    const g = game(), fight = at(open), box = $('.fp-side'), list = keys ? own() : mine().map((f) => ({ f, ships: f.ships, ...fleetState(g, f) }));   // in the simulator nobody comes back: no orders there
    while (box.children.length > list.length) box.lastChild.remove();
    while (box.children.length < list.length) { const row = doc.createElement('div'), sp = doc.createElement('button'), b = doc.createElement('button'); row.className = 'fp-row'; sp.className = 'pt-disc fp-sp'; dotIcon(sp, 'boost'); sp.append(doc.createElement('small')); sp.addEventListener('click', () => { if (performance.now() - Number(sp.dataset.since) < ACT_GUARD_MS) return; const id = Number(b.dataset.fid); if (sp.dataset.act === 'retreat') back(id); else speed(id); }); b.className = 'fp-fl'; b.innerHTML = '<span class="d"><span class="ic"></span><span class="n"></span><span class="no"></span><span class="fg"></span><span class="holo" hidden><b></b></span><span class="sig"></span></span>'; b.addEventListener('click', () => sideTap(Number(b.dataset.fid))); row.append(sp, b); box.append(row); }
    list.forEach((q, i) => {
      const { f } = q, b = box.children[i].lastChild, sp = b.previousSibling, s = q.eta != null ? Math.max(1, Math.ceil(q.eta)) : 0, holo = b.querySelector('.holo'), put = (sel, text) => { const e = b.querySelector(sel); if (e.textContent !== text) e.textContent = text; };
      b.dataset.fid = f.id; b.classList.toggle('on', f3?.camera.fid === f.id); put('.n', String(q.ships)); put('.holo b', !s ? '' : s < 100 ? String(s) : words('{n}m', { n: Math.ceil(s / 60) })); holo.hidden = !s; b.classList.toggle('flies', !!s);   // the seconds to its arrival stand on the state icon as a hologram (Phex: "a holo?")
        // what it does is its icon (Phex: "the fleet state text can be removed"), the word is in its title
      dotIcon(b.querySelector('.ic'), f.type); const no = b.querySelector('.no'); if (no.dataset.i !== String(f.idx)) { no.dataset.i = f.idx; no.innerHTML = fleetPips(f.idx); } const fg = b.querySelector('.fg'); fg.hidden = !FLAGS[f.flag]; if (!fg.hidden) dotIcon(fg, f.flag);
      if (b.dataset.k !== q.key) { b.dataset.k = q.key; dotIcon(b.querySelector('.sig'), q.icon); } b.title = q.title ?? `Fleet ${f.idx + 1}: ${q.ships} ships, ${q.word.toLowerCase()}${s ? ` in ${s} s` : ''}`;
      // its speed-up: one that flies goes faster, a free one is sent into the fight and goes faster
      const wait = Math.ceil(f.boostReady - g.T), on = g.T < f.boostUntil, there = !fight || keys ? false : f.state === 'move' && f.retreat <= 0 ? true : freeFor(g, fight, [f]).length > 0;
      const act = fight && !keys ? fleetAct(g, f) : null, out = act?.id === 'retreat', does = out ? 'retreat' : 'boost'; if (sp.dataset.act !== does) { sp.dataset.act = does; sp.dataset.since = performance.now(); dotIcon(sp, does); }   // in a fight: out of it, this one alone
      if (out) { sp.hidden = sp.disabled = false; sp.classList.remove('lit'); sp.lastChild.textContent = ''; sp.title = `Retreat: fleet ${f.idx + 1}`; sp.setAttribute('aria-label', sp.title); return; }
      sp.hidden = !there; sp.disabled = wait > 0; sp.classList.toggle('lit', on); const n = wait > 0 ? String(wait) : ''; if (sp.lastChild.textContent !== n) sp.lastChild.textContent = n; sp.title = f.state === 'move' ? `Speed up fleet ${f.idx + 1}` : `Send fleet ${f.idx + 1} at full speed`; sp.setAttribute('aria-label', sp.title);
    });
    use();
  }
  function back(id) { const f = game().F(id), r = f && game().retreat(me(), id); if (!r) return; hint(r.ok ? `Fleet ${f.idx + 1} retreats` : r.why, 1800); sent(); side(); }
  function speed(id) {   // Phex: "speed buttons to the fleets"
    const g = game(), f = g.F(id), fight = at(open); if (!f || !fight) return;
    if (f.state === 'move') { const r = g.boost(me(), id); hint(r.ok ? `Fleet ${f.idx + 1} speeds up` : r.why, 1800); }
    else { const r = g.send(me(), [id], targetOf(fight)); if (r.ok) { hurry(g, fight, [id]); } hint(r.ok ? `Fleet ${f.idx + 1} at full speed to the fight` : r.why, 1800); }
    sent(); side();
  }
  // what you can use without leaving the fight (Phex: "item activation like fortify has to be available")
  function use() {
    const box = $('.fp-items'), list = over ? [] : items();
    if ([...box.children].map((b) => b.dataset.id).join() !== list.map((q) => q.id).join()) box.replaceChildren(...list.map((q) => {
      const b = doc.createElement('button'); b.className = 'pt-disc'; b.dataset.id = q.id; b.title = q.title; b.innerHTML = '<i class="well" aria-hidden="true"><i class="gold"></i></i>'; dotIcon(b, q.icon); const n = doc.createElement('small'); b.append(n); discLabel(b, q.label);
      b.addEventListener('click', () => { items().find((o) => o.id === q.id)?.run(); use(); }); return b; }));
    list.forEach((q, i) => { const b = box.children[i], n = q.left > 0 ? `${Math.ceil(q.left - 1e-6)} s` : `${q.n}x`, e = b.querySelector('small'); if (e.textContent !== n) e.textContent = n; b.classList.toggle('live', !!q.live || q.left > 0); b.classList.toggle('used', !q.n && !q.live && !(q.left > 0)); b.style.setProperty('--fill', q.left > 0 ? (q.left / q.total).toFixed(3) : 0); });
  }
  // ---------- how it ends ----------
  function line(text, more, colour = '') { const e = $('.fp-end'); e.textContent = text; if (more) { const q = doc.createElement('small'); q.textContent = more; e.append(q); } e.style.color = colour; e.hidden = false; }
  const prized = (won) => won?.type === 'monsterDown' && !!won.who?.includes(me());   // Phex: "win is the treasure or? so present it"
  let prize = null;
  function drawPrize(dt) {   // the treasure over its line, in a wreath of dots that opens round it
    const c = prize.el, k = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; prize.t += dt; if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    const x = c.getContext('2d'), t = prize.t, up = 1 - (1 - Math.min(1, t / 0.7)) ** 3; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2 + t * 0.25, r = h * (0.36 + 0.1 * Math.sin(t * 2 + i * 0.8)) * up; x.globalAlpha = 0.35 + 0.35 * Math.sin(t * 3 + i * 1.7); x.fillStyle = i % 3 ? '#ffd166' : MONSTER_COLOUR[prize.kind]; x.beginPath(); x.arc(w / 2 + Math.cos(a) * r * 1.25, h / 2 + Math.sin(a) * r, 1.6 + (i % 3) * 0.5, 0, 7); x.fill(); }
    x.globalAlpha = 1; drawTreasure(x, w / 2, h / 2, h * 0.19 * up, t);
  }
  // Phex: "its beaten ... what a bad win line": what happened, and under it what it means for you
  function endLine(won) {
    const g = game(), my = g.P(me()).team, colour = won?.team != null ? TEAMS[won.team].color : '';
    if (won?.type === 'monsterDown') {
      const down = BOSS[won.kind].down, p = g.P(me());
      if (prized(won)) { return [`${MONSTERS[won.kind].name}'s treasure!`, `${down}. ${p.treasures > 1 ? `You have ${p.treasures} treasures now` : 'Your first treasure'}`, 'var(--mood-amber)']; }
      return [`${down}!`, won.who ? `Its treasure goes to ${teamName(won.team)}` : `${won.pts} points for ${won.pid === me() ? 'you' : teamName(won.team)}`, colour];
    }
    if (won?.team == null) return ['The guns fall silent', open[0] === 'm' ? 'The fleets have left' : 'Nobody holds the field', ''];
    const ms = was?.ms;
    if (ms) return ms.team === won.team ? ['The siege is broken!', ms.id === me() ? 'Your station stands' : `${name(ms.id)}'s station stands`, colour] : ['The station falls!', `${ms.id === me() ? 'Your station' : `${name(ms.id)}'s station`} burns, ${teamName(won.team)} wins`, colour];
    return won.team === my ? ['Victory!', `${teamName(won.team)} holds the field`, colour] : ['Defeat', `${teamName(won.team)} holds the field`, colour];
  }
  function ended(won) {
    setBare(false);   // how it ended is worth seeing
    const own = board?.(won); f3?.end(won?.type === 'monsterDown' ? 'monster' : 'battle', won?.team, own?.best ?? null); quiet = null; delete $('.fp-end').dataset.quiet;
    const [text, more, colour] = own ? [own.text, '', own.colour] : endLine(won); over = text; line(text, more, colour); if (own?.badge) $('.fp-end').prepend(own.badge); el.classList.remove('hero'); if (own) $('.fp-end').append(own.el); el.classList.toggle('boarded', !!own); if (!own) f3?.camera.rest(true);   // the end is the one thing that takes the camera from you (Phex: "only end takes over")
    $('.fp-score').hidden = true; showKeys('end'); use();
    if (prized(won)) { prize = { el: doc.createElement('canvas'), kind: won.kind, t: 0 }; prize.el.className = 'fp-prize'; $('.fp-end').prepend(prize.el); }
    el.classList.toggle('prized', !!prize);
  }
  // Nobody is in the fight any more. Is the enemy still there, the page stays, with the keys to send new fleets (Phex: "dont end the
  // battle just cause the fleets are all gone, the player may want to reengage"). lastWon: who won, for when the enemy leaves too
  let lastWon = null;
  function noFight(events) {
    const id = Number(was.key.slice(1)), b = was.kind === 'battle', won = events.find((e) => (e.type === 'battleEnd' && e.bid === id && b) || (e.type === 'monsterDown' && e.mid === id && !b)); if (won) lastWon = won;
    const my = game().P(me()).team, stay = keys || won?.type === 'monsterDown' ? null : stillThere(game(), was, my);
    if (!stay) { const w = lastWon; lastWon = null; ended(w); return null; }
    quiet = stay; const go = coming(stay).length, e = $('.fp-end');
    if (go) e.hidden = true;
    else if (e.hidden || !e.dataset.quiet) { setBare(false); line(stay.m ? `${BOSS[stay.m.kind].name} still stands` : stay.ms ? 'The station still stands' : 'They hold the field', 'Send more fleets to fight on'); e.dataset.quiet = '1'; }
    return stay;
  }
  function goesOn(fight) {   // it goes on: maybe as another battle, at the same place
    if (fight.key !== open) open = fight.key; if (over) f3?.camera.rest(false);
    if (quiet || over) { $('.fp-end').hidden = true; delete $('.fp-end').dataset.quiet; $('.fp-score').hidden = false; showKeys('fight'); $('.fp-name').textContent = title ?? titleOf(fight); }
    quiet = over = lastWon = prize = null; el.classList.remove('prized', 'boarded', 'hero'); was = fight; return fight;
  }
  // what the result board leaves free for the ships: on its side what is left of it, upright what is over it
  function beside() {
    const o = el.getBoundingClientRect(), b = $('.fp-end').getBoundingClientRect(), top = $('.fp-close').getBoundingClientRect().bottom - o.top, x = b.left - o.left, y = b.top - o.top;
    return x > o.width * 0.3 ? { x: 0, y: top, w: x, h: Math.max(60, $('.fp-keys').getBoundingClientRect().top - o.top - top) } : { x: 0, y: top, w: o.width, h: Math.max(60, y - top) };
  }
  // the fleets' names: yours first, then the nearest; one that would lie on another is left out
  let room = 96;   // px at the top that the rings have
  function label() {
    const list = [], el2 = names.children;
    for (const l of f3.labels()) { if (list.length >= LABELS) break; if (l.on || l.aim) l.y = Math.max(room, l.y); if (!l.on && !l.aim && (l.y < room || l.y > f3.stage.height - (over ? 140 : 96) || l.x < LABEL_W / 2 || l.x > f3.stage.width - LABEL_W / 2 - ($('.fp-side').childElementCount ? 150 : 0) || list.some((o) => Math.abs(o.x - l.x) < LABEL_W && Math.abs(o.y - l.y) < LABEL_H))) continue; list.push(l); }
    while (el2.length < list.length) names.append(doc.createElement('span'));
    while (el2.length > list.length) names.lastChild.remove();
    list.forEach((l, i) => { const s = el2[i], text = `${l.pid === me() ? 'You' : name(l.pid)} ${l.ships}`; if (s.textContent !== text) s.textContent = text; s.style.color = TEAMS[l.team].color; s.classList.toggle('on', l.on); s.classList.toggle('aim', l.aim); s.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -100%)`; });
  }
  function frame(dt, events = [], gap = 0, eye = null) {   // eye: see fight-3d.js
    rush?.tick(); if (!open) return;
    const next = fightOf(game(), open) ?? (keys ? null : nextAt(game(), was)), fight = next ? goesOn(next) : over ? null : noFight(events);
    if ((sideT -= eye ?? dt) <= 0) { sideT = 0.2; side(); if (fight) paint(fight); paintView(); const top = $('.fp-score').getBoundingClientRect(); room = top.height ? top.bottom - el.getBoundingClientRect().top + 24 : 96; }
    if (f3 && !$('.fp-wait').textContent) { f3.within(el.classList.contains('boarded') ? beside() : null); f3.frame(dt, fight, gap, eye); if (over) el.classList.toggle('hero', !!f3.victory?.arrived); if (!bare) label(); }
    if (prize) drawPrize(dt);
  }
  return { get key() { return key; }, get isOpen() { return !!open; }, get bare() { return bare; }, get openKey() { return open; }, get over() { return over; }, get quiet() { return quiet; }, get f3() { return f3; }, set onTap(run) { toEditor = run; }, open: openRing, close, tick, join, retreat, view, leave, frame, el,
    reset() { close(); leave(); rush = null; } };
}
