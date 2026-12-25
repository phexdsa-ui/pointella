// Last Man Standing: what a tap on a fight's centre opens (docs/lms/battles.md; Phex: "shows as option join / speed join /
// cancel ... and view. yes i want to enter a 3D view of the fight"): the ring of discs round the marker, and the full screen
// page with the fight in 3D (fight-3d.js, loaded with three.js the first time).
//
//   const fp = createFightPage({ before, ring, game, me, picked, fleetOf, name, hint, sent })
//     before: the element the page goes in front of; ring: the ring's box (.lms-ring); game(), me(): the game and your seat;
//     picked(): the fleets in your group; fleetOf(pid): the ships a player picked; name(pid); hint(text, ms); sent(): after an order
//   fp.open(key) / fp.close(), fp.key      the ring, on that fight (fights.js)
//   fp.tick(t, at)        every frame: at(fight) where its marker is on the screen; closes it when the fight is over
//   fp.join(key, fast)    sends the group (or every free fleet when none is picked); fast: they speed up as soon as they fly
//   fp.view(key) / fp.leave(), fp.isOpen   the 3D page
//   fp.frame(dt, events, gap)   every frame while it is open, inside the drawing between two ticks
//   fp.reset()            another game: all of it shut
//   fp.f3                 the 3D view, for tests
import { TEAMS } from './rules.js';
import { dotIcon, dotIcons } from './icons.js';
import { addHalo, drawHalo, keepOn, ringDisc, FLEET_HALO } from './ring.js';
import { createRush, fightOf, freeFor, headed, sidesOf, targetOf } from './fights.js';
import { BOSS } from './battle-fx.js';
import { MONSTER_COLOUR } from './monsters.js';
import { xyText } from './places.js';

const LABELS = 12, LABEL_W = 96, LABEL_H = 22;

export function createFightPage({ before, ring, game, me, picked, fleetOf, name, hint, sent = () => {}, doc = document }) {
  let key = null, rush = null, rushOf = null, f3 = null, making = null, open = null, over = null, sideT = 0;
  const now = () => (key ? fightOf(game(), key) : null);
  const mine = () => game().P(me()).fleets;
  const inIt = (fight) => fight.units.filter((f) => f.owner === me());
  const coming = (fight) => mine().filter((f) => headed(fight, f));
  const leaving = (fight) => inIt(fight).filter((f) => f.state !== 'home' && f.retreat <= 0);
  const many = (n, word) => `${n} fleet${n === 1 ? '' : 's'} ${word}`;

  // ---------- the orders ----------
  function join(k, fast) {
    const g = game(), fight = fightOf(g, k); if (!fight) { hint('That fight is over'); return false; }
    const group = picked(), from = group.length ? group : mine(), go = freeFor(g, fight, from), way = fast ? coming(fight).filter((f) => !group.length || group.includes(f)) : [];
    if (!go.length && !way.length) { hint(coming(fight).length ? 'Your fleets are on their way' : inIt(fight).length ? 'Your fleets are in it' : 'No fleet is free', 2200); return false; }
    const r = go.length ? g.send(me(), go.map((f) => f.id), targetOf(fight)) : { ok: true, sent: 0 };
    if (!r.ok) { hint(r.why, 2400); return false; }
    if (fast) { if (rushOf !== g) { rushOf = g; rush = createRush(g, me()); } rush.add(fight, [...go, ...way].map((f) => f.id)); rush.tick(); }
    hint(`${many(r.sent || way.length, fast ? 'at full speed to the fight' : 'joining the fight')}`, 2200); sent(); return true;
  }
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
      const b = ringDisc(i, ITEMS.length); b.dataset.id = it.id; b.title = it.title; b.innerHTML = '<span></span>'; dotIcon(b, it.icon); b.querySelector('span').textContent = it.label;
      b.addEventListener('click', (e) => { e.stopPropagation(); it.run(); }); ring.append(b);
    });
    const sum = doc.createElement('div'); sum.className = 'sum'; ring.append(sum); ring.hidden = false;
  }
  function close() { key = null; ring.hidden = true; ring.replaceChildren(); }
  const teamName = (t) => TEAMS[t]?.name ?? '';
  function score(el, fight, more = '') {   // who fights, with how many ships
    const h = sidesOf(game(), fight).map((s) => (s.team < 0 ? `<b style="color:${MONSTER_COLOUR[fight.m.kind]}"><i class="ti" data-ic="monster"></i>${Math.ceil(s.k * 100)}%</b>` : `<b style="color:${TEAMS[s.team].color}">${teamName(s.team)} ${s.ships}</b>`)).join('') + more;
    if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; dotIcons(el); }
  }
  function tick(t, at) {
    rush?.tick(); if (!key) return;
    const fight = now(); if (!fight || game().over) { close(); return; }
    ring.querySelector('[data-id="retreat"]').disabled = !leaving(fight).length;
    score(ring.querySelector('.sum'), fight, `<small>${xyText(fight.x, fight.y)}</small>`);
    keepOn(ring, at(fight), { all: FLEET_HALO.r + 34, right: 70, bottom: 30 });
    drawHalo(ring.querySelector('.halo'), t, FLEET_HALO);
  }

  // ---------- the page ----------
  const el = doc.createElement('div'); el.id = 'fight'; el.hidden = true;
  el.innerHTML = `<canvas class="fp-3d" title="Drag to look round, pinch to come closer"></canvas><div class="fp-names" aria-hidden="true"></div><p class="fp-wait" role="status"></p>
  <div class="fp-top"><i class="ti" data-ic="attack"></i><b class="fp-name"></b><button class="pt-key fp-close" data-ic="close" title="Back to the map" aria-label="Back to the map"></button></div>
  <div class="fp-score"><i class="fp-bar"></i><span class="fp-sides"></span></div><p class="fp-end" role="status" hidden></p>
  <div class="fp-keys"><button class="pt-key fp-join" data-ic="attack" title="Send your group into this fight"><span>Join</span></button><button class="pt-key main fp-fast" data-ic="boost" title="Send your group and speed it up"><span>Speed join</span></button><button class="pt-key danger fp-ret" data-ic="retreat" title="Your fleets leave this fight, a tenth of the ships stays behind"><span>Retreat</span></button><button class="pt-key main fp-map" data-ic="map" hidden><span>To the map</span></button></div>`;
  before.parentNode.insertBefore(el, before); dotIcons(el);
  const $ = (s) => el.querySelector(s), canvas = $('.fp-3d'), names = $('.fp-names');
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  $('.fp-close').addEventListener('click', leave); $('.fp-map').addEventListener('click', leave);
  $('.fp-join').addEventListener('click', () => join(open, false)); $('.fp-fast').addEventListener('click', () => join(open, true)); $('.fp-ret').addEventListener('click', () => retreat(open));
  const pts = new Map(); let pinch = 0;
  const apart = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', (e) => { try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) pinch = apart(); });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !f3) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) f3.orbit(dx, dy); else if (pts.size === 2) { const d = apart(); if (d > 0 && pinch > 0) f3.zoom(pinch / d); pinch = d; }
  });
  const up = (e) => { pts.delete(e.pointerId); pinch = pts.size === 2 ? apart() : 0; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); f3?.zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });

  const titleOf = (fight) => (fight.m ? BOSS[fight.m.kind].name : fight.ms ? `Siege of ${fight.ms.id === me() ? 'your station' : name(fight.ms.id)}` : 'Battle');
  async function view(k) {
    const fight = fightOf(game(), k); if (!fight) { hint('That fight is over'); return; }
    open = k; over = null; sideT = 0; el.hidden = false; doc.body.dataset.fight = ''; $('.fp-name').textContent = titleOf(fight); $('.fp-end').hidden = $('.fp-map').hidden = true; $('.fp-score').hidden = false; for (const c of ['join', 'fast', 'ret']) $(`.fp-${c}`).hidden = false;
    names.replaceChildren(); $('.fp-wait').textContent = 'Flying in…'; paint(fight);
    try {
      making ??= import('./fight-3d.js').then((m) => m.createFight3d({ canvas, host: el, fleetOf }));
      const got = await making; if (open !== k) return;
      const still = fightOf(game(), k); if (!still) { leave(); hint('That fight is over'); return; }
      f3 = got; f3.show(game(), still, me()); $('.fp-wait').textContent = '';
    } catch (e) { console.warn('fight:', e?.message ?? e); making = null; if (open === k) { leave(); hint('The 3D view did not load. Tap View again', 3200); } }
  }
  function leave() { open = null; over = null; el.hidden = true; delete doc.body.dataset.fight; pts.clear(); }
  function paint(fight) {
    score($('.fp-sides'), fight);
    const s = sidesOf(game(), fight).filter((x) => x.team >= 0), stops = []; let at = 0;
    if (fight.m) { const k = Math.round(sidesOf(game(), fight).at(-1).k * 100); $('.fp-bar').style.background = `linear-gradient(90deg, ${MONSTER_COLOUR[fight.m.kind]} ${k}%, var(--night-600) ${k}%)`; }
    else { for (const x of s) { const to = at + x.k * 100; stops.push(`${TEAMS[x.team].color} ${at}% ${to}%`); at = to; } $('.fp-bar').style.background = stops.length > 1 ? `linear-gradient(90deg, ${stops.join(', ')})` : TEAMS[s[0]?.team]?.color ?? ''; }
    const g = game(), free = freeFor(g, fight, picked().length ? picked() : mine()).length;
    $('.fp-join').disabled = !free; $('.fp-fast').disabled = !free && !coming(fight).some((f) => g.T >= f.boostReady); $('.fp-ret').disabled = !leaving(fight).length;
  }
  function ended(events) {
    const g = game(), id = Number(open.slice(1)), won = events.find((e) => (e.type === 'battleEnd' && e.bid === id && open[0] === 'b') || (e.type === 'monsterDown' && e.mid === id && open[0] === 'm'));
    f3?.end(won?.type === 'monsterDown' ? 'monster' : 'battle', won?.team);
    over = won?.type === 'monsterDown' ? 'It is beaten' : won?.team != null ? `${teamName(won.team)} wins` : open[0] === 'm' ? 'The fleets have left' : 'The fight is over';
    const e = $('.fp-end'); e.textContent = over; e.style.color = won?.team != null && g ? TEAMS[won.team].color : ''; e.hidden = false; $('.fp-map').hidden = false; $('.fp-score').hidden = true; for (const c of ['join', 'fast', 'ret']) $(`.fp-${c}`).hidden = true;
  }
  // the fleets' names: yours first, then the nearest; one that would lie on another is left out
  function label() {
    const list = [], el2 = names.children;
    for (const l of f3.labels()) { if (list.length >= LABELS) break; if (l.y < 96 || l.y > f3.stage.height - (over ? 124 : 84) || l.x < LABEL_W / 2 || l.x > f3.stage.width - LABEL_W / 2 || list.some((o) => Math.abs(o.x - l.x) < LABEL_W && Math.abs(o.y - l.y) < LABEL_H)) continue; list.push(l); }
    while (el2.length < list.length) names.append(doc.createElement('span'));
    while (el2.length > list.length) names.lastChild.remove();
    list.forEach((l, i) => { const s = el2[i], text = `${l.pid === me() ? 'You' : name(l.pid)} ${l.ships}`; if (s.textContent !== text) s.textContent = text; s.style.color = TEAMS[l.team].color; s.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) translate(-50%, -100%)`; });
  }
  function frame(dt, events = [], gap = 0) {
    rush?.tick(); if (!open) return;
    const fight = over ? null : fightOf(game(), open);
    if (!fight && !over) ended(events);
    if (fight && (sideT -= dt) <= 0) { sideT = 0.2; paint(fight); }
    if (f3 && !$('.fp-wait').textContent) { f3.frame(dt, fight, gap); label(); }
  }
  return { get key() { return key; }, get isOpen() { return !!open; }, get openKey() { return open; }, get over() { return over; }, get f3() { return f3; }, open: openRing, close, tick, join, retreat, view, leave, frame, el,
    reset() { close(); leave(); rush = null; } };
}
