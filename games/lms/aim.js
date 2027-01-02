// What a tap on the map means: where a teleport goes, the target under the finger, the ring with what you can do there, sending fleets.
// A part of the game's page (ui.js): ui is what the page shares with its parts (ui.g the game, ui.ME you, ui.view the map, ...).
import { levelAt } from './levels.js';
import { guardName } from './guard.js';
import { fairSpot } from './fair-art.js';
import { guardUnder } from './guard-view.js';
import { teamColor } from './view.js';
import { BRAND } from '../../ui/brand.js';
import { FORM } from './formation.js';
import { createAimRing } from './aim-ring.js';
import { bodyAt } from './planet-card.js';
import { whaleUnder } from './feed.js';
import { RIFT } from './rift.js';
import { inLang, t as txt, tn as txn } from '../../ui/text.js';

const RALLY_NEAR = 200;   // how far from a rally's flag a tap still means the rally (choice)
export function createAim(ui) {
  const { $ } = ui;
  // ---------- taps on the map ----------
  function nearest(list, w, r) {
    let best = null, bd = r;
    for (const o of list) { const d = Math.hypot(o.x - w.x, o.y - w.y); if (d < bd) { bd = d; best = o; } }
    return best;
  }
  // ---------- where a teleport goes (Phex: "selecting a teleport spot is impossible. (a) it claims all the time
  // too close to rocks. (b) it needs a preview when hold. (c) it needs an autoarrange teleport when just pressing at
  // the center or when clicking from zoomed out view") ----------
  // A tap: the spot itself when free, else the free spot nearest to it in the same anchor ring or HQ section
  // (g.tpSpot); zoomed out, a tap near an anchor's dot is a tap on the anchor. A hold (TP_HOLD_MS) shows where
  // it would land before you let go: the ghost mothership, the jump's seconds, or why not; drag to move it.
  // That is Rift Breach, where one tap acts. Everywhere else Teleport never jumps by itself (Phex: "not executing but
  // show the place in form of a transparent station and let the player adjust it and confirm"): the see-through station
  // stands there, drag it or tap elsewhere, and a ring under it (aim-ring.js) has Teleport and Cancel.
  const TP_HOLD_MS = 280, TP_REACH_PX = 40;   // choices
  const tpReach = () => Math.max(0, TP_REACH_PX / ui.view.cam.z - (ui.g.rift ? RIFT.ringR : 0));
  function tpPreview(w) {
    const r = ui.g.tpSpot(ui.ME, w.x, w.y, { reach: tpReach(), wait: true });
    ui.view.tpPreview = r.why ? { tx: w.x, ty: w.y, why: r.why } : { tx: w.x, ty: w.y, x: r.x, y: r.y, moved: r.moved, wait: r.wait };
    return r;
  }
  function teleportAt(w) {
    ui.view.tpPreview = null;
    const spot = ui.g.tpSpot(ui.ME, w.x, w.y, { reach: tpReach() });
    if (spot.why) { ui.hint(txt('Teleport: {why}', { why: inLang(spot.why) }), 2600); return; }
    teleportTo(spot);
  }
  // Phex: "A" (the group comes along) - "its an implicit recall. delaying the teleport"
  const tpGroup = () => [...ui.view.selected].filter((id) => ui.g.F(id)?.state !== 'home');
  function teleportTo(spot) {
    const group = tpGroup();
    const r = ui.g.teleport(ui.ME, spot.x, spot.y, group);
    const wait = r.ok ? Math.round(r.at - ui.g.T) : 0;   // Rift Breach: the jump's own time (rift.js tpTime)
    ui.hint(r.ok ? txt('Teleport in {wait} s{more}{more2}. Tap it to stop', { wait, more: group.length ? txn(group.length, ', {n} fleet along', ', {n} fleets along') : '', more2: r.cost ? txt(', {cost} energy', { cost: r.cost }) : '' }) : txt('Teleport: {why}', { why: inLang(r.why) }), r.ok ? Math.min(6, wait) * 1000 : 2600);
    if (r.ok) ui.setMode(null);
  }
  let tpHold = null;   // { timer, on }: a hold in teleport mode
  // the see-through station: tpAt where you want it, tpDrag the finger's distance from it while you drag
  let tpAt = null, tpDrag = null;
  const TP_GRAB = 46;   // px round it that take hold of it (choice)
  const aimRing = createAimRing($('aring'));
  function tpClose() { tpAt = null; tpDrag = null; ui.view.tpPreview = null; if (aimRing.kind === 'tp') aimRing.close(); }
  function tpStart() {   // Teleport on the left: the middle of what you see, or beside your mothership when that is there
    const W = innerWidth, H = innerHeight, m = ui.view.toScreen(ui.g.P(ui.ME).x, ui.g.P(ui.ME).y), near = Math.hypot(m.x - W / 2, m.y - H / 2) < 130;
    return ui.view.toWorld(W / 2 - (near && W >= H ? 150 : 0), H / 2 - (near && W < H ? 140 : 0));
  }
  function tpOpen(w) {
    if (ui.mode !== 'teleport') ui.setMode('teleport', txt('Drag the station where you want it, then press Teleport'));
    tpPlace(w);
  }
  function tpPlace(w) { tpAt = w; tpPreview(w); tpShow(); }
  const tpSpotNow = () => { const v = ui.view.tpPreview; return v && (v.why ? { x: v.tx, y: v.ty } : { x: v.x, y: v.y }); };
  function tpShow() {
    const v = ui.view.tpPreview, p = ui.g.P(ui.ME), cost = v && !v.why ? Math.ceil(ui.g.eco?.tpCost(p, v.x, v.y, tpGroup().length) ?? 0) : 0, poor = cost > (p.energy ?? 0);
    aimRing.show('tp', [
      { id: 'go', icon: 'ok', word: v?.why ? txt('Not here') : txt('Teleport'), cost, poor, main: true, off: !v || !!v.why || poor, a: 42 * Math.PI / 180, run: () => { const s = tpSpotNow(); if (s) teleportTo(s); } },
      { id: 'no', icon: 'close', word: txt('Cancel'), a: 138 * Math.PI / 180, run: () => ui.setMode(null) },
    ]);
  }
  // What a tap at world point w means.
  function targetAt(w) {
    const z = ui.view.cam.z, px = (n) => Math.max(n, 26 / z);
    const ms = nearest(ui.g.players, w, px(90));
    if (ms) return ms.id === ui.ME ? { kind: 'home' } : { kind: 'ms', id: ms.id };
    const fl = nearest(ui.g.fleets.filter((f) => f.ships > 0 && f.state !== 'home' && ui.g.hostile(f.owner, ui.ME)), w, px(55));
    if (fl) return fl.battle ? { kind: 'battle', id: fl.battle } : { kind: 'fleet', id: fl.id };
    const b = nearest(ui.g.battles, w, px(130));
    if (b) return { kind: 'battle', id: b.id };
    const mon = nearest(ui.g.monsters.filter((x) => x.alive), w, px(150));
    if (mon) return { kind: 'monster', id: mon.id };
    const pir = nearest(ui.g.pirates ?? [], w, px(80));
    if (pir) return { kind: 'pirate', id: pir.id };
    const portal = nearest((ui.g.structs ?? []).filter((s) => s.built && (s.kind === 'portal' || (s.kind === 'dock' && (s.lv ?? 1) >= 3))), w, px(80));   // a level 3 orbital dock is a portal too
    if (portal) return { kind: 'portal', id: portal.id };
    const dep = nearest(ui.g.deposits ?? [], w, px(90));
    if (dep) return { kind: 'deposit', id: dep.id };
    const bonus = nearest(ui.g.bonuses.filter((x) => x.active), w, px(70));
    if (bonus) return { kind: 'bonus', id: bonus.id };
    const flag = ui.rally.near(w, px(RALLY_NEAR));   // fleets sent to a rally's flag join it (Phex sent theirs there and they stood idle)
    if (flag) return { kind: 'rally', id: flag.id };
    return { kind: 'point', x: w.x, y: w.y };
  }
  const lastOwnTap = { id: null, t: 0 };
  const WORD = { home: txt('coming home'), ms: txt('attacking the mothership'), fleet: txt('attacking the fleet'), battle: txt('joining the fight'), bonus: txt('fetching the bonus'), monster: txt('off to fight the monster'), deposit: txt('off to mine'), portal: txt('off through the portal'), pirate: txt('chasing the pirate'), point: txt('flying there'), rally: txt('flying to the rally') };

  const onFair = (w, k) => { if (!ui.g.hub) return false; const s = fairSpot(ui.g); return Math.hypot(w.x - s.x, w.y - s.y) < s.r * k; };   // a fair's station (fair-art.js)
  let selectHints = 0;
  const FIGHT_TAP = 24;   // px round a fight's centre that are its marker's
  const AIM_PX = 48;   // the blue circle's reach (choice)
  const quickAction = () => !!ui.g.rift;   // one tap acts: on in Rift Breach (Phex), the double tap elsewhere
  let aimAt = null;
  function closeAim() { aimAt = null; ui.view.aim = null; if (aimRing.kind === 'aim') aimRing.close(); }
  // what the picked fleets would do there: the ring's first disc, and a second tap on the circle
  const FIGHT = ['attack', txt('Attack')], MAIN = { point: ['send', txt('Move')], home: ['home', txt('Home')], fleet: FIGHT, monster: FIGHT, pirate: FIGHT, battle: ['attack', txt('Join')], deposit: ['mine', txt('Mine')], portal: ['st-portal', txt('Go through')], bonus: ['send', txt('Fetch')], rally: ['fl-rally', txt('Join the rally')] };
  const mainOf = (t) => (t.kind === 'ms' ? (ui.g.hostile(t.id, ui.ME) ? FIGHT : ['send', txt('Fly there')]) : MAIN[t.kind] ?? MAIN.point);
  function aimShow() {
    const p = ui.g.P(ui.ME), wait = ui.g.eco ? 0 : Math.ceil(p.tpReady - ui.g.T), [icon, word] = mainOf(aimAt.t), lead = ui.rally.aims(aimAt.t), some = [...ui.view.selected].some((id) => ui.g.F(id)?.ships > 0), many = !lead && !p.together && FORM.kinds.includes(aimAt.t.kind) && [...ui.view.selected].filter((id) => ui.g.F(id)?.ships > 0).length > 1;   // switched on, every order is one already
    aimRing.show('aim', [
      lead ? { id: 'rally', icon: 'fl-rally', word: txt('Rally attack'), main: true, a: -Math.PI / 2, run: rallyAim } : { id: 'main', icon, word, main: true, a: -Math.PI / 2, run: () => sendAim() },
      ...(lead ? [{ id: 'main', icon, word: txt('Only me'), off: !some, a: 25 * Math.PI / 180, run: () => sendAim() }] : []),
      ...(many ? [{ id: 'form', icon: 'form', word: txt('Together'), a: -32 * Math.PI / 180, run: () => sendAim({ form: true }) }] : []),
      ...(lead ? [] : [{ id: 'tp', icon: 'teleport', word: p.tpTo ? txt('On its way') : wait > 0 ? `${wait} s` : txt('Teleport'), off: !!p.tpTo || wait > 0, a: (many ? 34 : 25) * Math.PI / 180, run: () => { const { x, y } = ui.view.aim; tpOpen({ x, y }); } }]),
      { id: 'close', icon: 'close', word: txt('Close'), a: 155 * Math.PI / 180, run: closeAim },
    ]);
  }
  const rallyAim = () => { const { t } = aimAt; closeAim(); ui.rally.attack(t); };
  function sendAim(how = null) { const { t, w } = aimAt; closeAim(); sendTo(t, w, how); }
  function sendTo(t, w, how = null) {
    const r = t.kind === 'rally' ? ui.g.join(ui.ME, t.id, [...ui.view.selected]) : how ? ui.g.send(ui.ME, [...ui.view.selected], t, how) : ui.g.send(ui.ME, [...ui.view.selected], t);
    ui.hint(!r.ok ? r.why : r.broke ? txt('Out of the formation: at full speed') : r.formed ? txn(r.sent, '{n} fleet together', '{n} fleets together') : txn(r.sent, '{n} fleet {what}', '{n} fleets {what}', { what: WORD[t.kind] }));
    if (r.ok && (t.kind === 'point' || quickAction())) ui.view.marks.push({ x: w.x, y: w.y, t: 0, life: 0.5, kind: 'ring', color: aimColour(t.kind), r: 60 });   // quick action: the only feedback, so on every target
    ui.updateSide();
  }
  // every frame: the ring stays with its spot; it goes with the last picked fleet, and when its spot has left the screen
  function updateAim(t) {
    if (ui.g.over) { closeAim(); if (tpAt) ui.setMode(null); return; }
    if (aimAt) {
      const p = ui.view.toScreen(ui.view.aim.x, ui.view.aim.y);
      if (!ui.view.selected.size && !ui.rally.aims(aimAt.t) || p.x < -40 || p.y < -40 || p.x > innerWidth + 40 || p.y > innerHeight + 40) { closeAim(); return; }
      ui.view.aim.fids = [...ui.view.selected]; aimShow(); aimRing.place(p); aimRing.frame(t);
    } else if (tpAt) { tpShow(); const s = tpSpotNow(); if (s) aimRing.place(ui.view.toScreen(s.x, s.y)); }
  }
  const aimColour = (k) => BRAND.color[['ms', 'fleet', 'battle', 'monster', 'pirate'].includes(k) ? 'mood-coral' : k === 'deposit' ? 'mood-amber' : k === 'home' ? 'mood-mint' : k === 'rally' ? 'mood-lilac' : 'dot'];
  function tapMap(sx, sy) {
    const w = ['build', 'flag', 'teleport'].includes(ui.mode) ? ui.view.toWorld(sx, sy) : ui.view.tapWorld(sx, sy);   // to place something: the ground itself
    const was = ui.placeCard.spot && ui.view.toScreen(ui.placeCard.spot.x, ui.placeCard.spot.y);   // a tap shuts the coordinates' card and does its own job
    ui.placeCard.close(); const fedOne = ui.whaleCard.id; ui.whaleCard.close();
    if (ui.mode) ui.fightPage.close();
    if (ui.mode === 'build') { ui.openBuild(w); return; }
    if (ui.mode === 'flag') { ui.flags.put(w); return; }
    if (ui.mode === 'teleport') { if (ui.g.rift) teleportAt(w); else tpPlace(w); return; }
    // the second tap on the blue circle, soon or late: its first disc (Phex: "2nd tap on the blue circle triggers the default")
    if (aimAt) {
      const c = ui.view.toScreen(ui.view.aim.x, ui.view.aim.y), r = aimRing.at ?? c;
      if (Math.hypot(sx - c.x, sy - c.y) < AIM_PX || Math.hypot(sx - r.x, sy - r.y) < 40) { if (ui.rally.aims(aimAt.t)) rallyAim(); else sendAim(); return; }
    }
    // a teleport on its way: a tap on it stops it (Phex: "an abort by tapping it")
    // In Rift Breach also its start end: the mothership is half at each end while it travels
    const tp = ui.g.P(ui.ME).tpTo, me = ui.g.P(ui.ME), reachTp = Math.max(150, 40 / ui.view.cam.z);
    if (tp && (Math.hypot(w.x - tp.x, w.y - tp.y) < reachTp || (ui.g.rift && Math.hypot(w.x - me.x, w.y - me.y) < reachTp))) {
      ui.g.cancelTeleport(ui.ME); ui.hint(ui.g.rift ? txt('Teleport stopped · :teleport: {tpReady} s', { tpReady: Math.ceil(me.tpReady - ui.g.T) }) : txt('Teleport stopped'), 1600); return;
    }
    if (ui.mode === 'breaker') {
      const t = nearest(ui.g.players.filter((p) => ui.g.hostile(p.id, ui.ME)), w, Math.max(120, 30 / ui.view.cam.z));
      const r = t ? ui.g.breaker(ui.ME, t.id) : { ok: false, why: txt('tap an enemy mothership') };
      ui.hint(r.ok ? txt('{name}\'s shield is down', { name: t.name }) : txt('Shieldbreaker: {why}', { why: inLang(r.why) }));
      if (r.ok) ui.setMode(null);
      return;
    }
    if (ui.mode?.startsWith('u-')) {   // a skill of your crew (skills-view.js): the fleet under the tap
      const id = ui.mode.slice(2), t = nearest(ui.skills.skillAims(id), w, Math.max(150, 44 / ui.view.cam.z));
      if (t) ui.skills.skillAt(id, t); else ui.hint(txt('Tap one of the fleets in the fight, or the key again to stop'), 2400);
      return;
    }
    if (ui.fightPage.key) ui.fightPage.close();   // a touch elsewhere shuts a fight's ring, and does its own job
    if (!ui.mode && ui.flags.tap(sx, sy)) return;
    // the sign under a worn structure of your team: its page, with Repair (own-things.md)
    const sign = !ui.mode && ui.view.signs.find((q) => sx > q.x - 6 && sx < q.x + q.w + 6 && sy > q.y - 6 && sy < q.y + q.h + 6);
    if (sign) { ui.closeRing(); ui.openBuilt(sign.sid); return; }
    if (!ui.mode && ui.fightTap(sx, sy)) return;
    // a shielded enemy mothership: ✸ comes up on it (see openBrk)
    const shielded = nearest(ui.g.players.filter((p) => ui.g.hostile(p.id, ui.ME) && p.shieldOn && !p.defeated), w, Math.max(110, 30 / ui.view.cam.z));
    if (!ui.mode && shielded) { ui.closeRing(); ui.openBrk(shielded); return; }
    // someone's commander under their name: a tap on the picture shows them large (docs/gear.md); not while fleets are being sent somewhere
    const seen = !ui.mode && ui.view.faces.find((f) => Math.hypot(f.x - sx, f.y - sy) < 20);
    if (seen) { const cmd = ui.net?.cmds?.get(seen.pid), p = ui.g.P(seen.pid); if (cmd) { ui.closeRing(); ui.card.open({ name: p.name, cmd, color: teamColor(p.team), who: seen.pid === ui.ME ? null : ui.net.whos.get(seen.pid), did: p.pts ? { level: levelAt(p.xp), deeds: p.deeds, show: p.show } : null }); return; } }
    ui.closeBrk();
    if (ui.mode === 'help') {
      const mine = Math.hypot(w.x - ui.g.P(ui.ME).x, w.y - ui.g.P(ui.ME).y) < Math.max(140, 30 / ui.view.cam.z);
      ui.g.help(ui.ME, mine ? 'defend' : 'attack', w.x, w.y);
      ui.hint(mine ? txt('Asked your team to defend you') : txt('Asked your team to attack there'));
      ui.setMode(null);
      return;
    }
    // the Aerie's station (aerie-art.js): a tap on its middle opens the Merc dock, even with fleets picked
    // (choice: only the middle, so fleets can still be sent round it)
    if (!ui.mode && ui.g.station && Math.hypot(w.x - ui.g.station.x, w.y - ui.g.station.y) < ui.g.station.r * 0.4) { ui.mercToggle(true, 'dock'); return; }
    // a fair's station: its board (fair-view.js), like the Aerie's only its middle while fleets are picked
    if (!ui.mode && onFair(w, 0.5)) { ui.fairOpen(); return; }
    // Phex: "the own mothership has always higher click priority than the own fleets"
    const meMs = ui.g.P(ui.ME), onMine = Math.hypot(w.x - meMs.x, w.y - meMs.y) < Math.max(90, 26 / ui.view.cam.z);
    // own fleet out on the map: select it; a double tap speeds it up
    const own = onMine ? null : nearest(ui.g.fleets.filter((f) => f.owner === ui.ME && f.state !== 'home' && f.ships > 0), w, Math.max(50, 24 / ui.view.cam.z));
    const now = performance.now();
    if (own && lastOwnTap.id === own.id && now - lastOwnTap.t < 350) {
      lastOwnTap.id = null;
      if (!ui.view.selected.has(own.id)) ui.toggle(own);
      ui.boostFleets([own]);
      return;
    }
    lastOwnTap.id = own?.id ?? null; lastOwnTap.t = now;
    if (own && (!ui.view.selected.size || ui.view.selected.has(own.id))) { ui.openRing(own); return; }
    ui.closeRing();
    const t = targetAt(w), lead = ui.rally.aims(t);   // a rally's leader aims for all of it, with fleets picked or not
    if (!ui.view.selected.size && !lead) {
      if (onMine) { $('all').click(); return; }
      // the Aerie's station (aerie-art.js): its Merc dock, the Mercs page on its Dock tab
      if (ui.g.station && Math.hypot(w.x - ui.g.station.x, w.y - ui.g.station.y) < ui.g.station.r * 1.2) { ui.mercToggle(true, 'dock'); return; }
      if (onFair(w, 1.2)) { ui.fairOpen(); return; }
      const patrol = guardUnder(ui.g, w.x, w.y, Math.max(110, 24 / ui.view.cam.z));   // the Aerie Guard: who that is
      if (patrol) { ui.hint(txt('{name} keeps your home side safe. If a planet\'s monster goes for your miners, it comes to help.', { name: guardName(patrol) }), 4200); return; }
      // a planet or moon: select it, its card (planet-card.js; Phex: "i wish to be able to select the planet")
      const k = ui.g.sys ? bodyAt(ui.g, w.x, w.y, Math.max(30, 20 / ui.view.cam.z)) : -1;
      if (k >= 0) { ui.planetOpen(k === ui.view.planet ? -1 : k); return; }   // a tap on the selected one again shuts it
      if (ui.planetCard?.isOpen) { ui.planetOpen(-1); return; }   // a tap on empty map shuts the card
      const whale = whaleUnder(ui.g, w.x, w.y, 22 / ui.view.cam.z);   // a space whale: its card (whale-card.js); again shuts it
      if (whale) { if (whale.id !== fedOne) ui.whaleCard.open(whale.id); return; }
      if (fedOne) return;
      if (was && Math.hypot(was.x - sx, was.y - sy) < AIM_PX) return;   // on its own spot: only shut
      ui.placeCard.open(w.x, w.y);   // empty map: where it is (Phex: "coordinates (at postings, when clicking places)")
      if (selectHints++ < 2) ui.hint(txt('Select fleets in the sidebar first'));   // the first two times (choice): the card is the answer now
      return;
    }
    // Phex: "sending fleets needs to become a quick double tap with visual pointella style feedback after the
    // first tap": the first tap aims (view.aim) and opens the ring round the spot, a second on it or on the same target sends
    // Rift Breach: quick action (Phex: "a quick action mode which is turned on in this match. so clicking
    // somewhere results in immediate action"): one tap sends, no aiming first
    if (quickAction() && !lead || aimAt && t.kind === aimAt.t.kind && t.id != null && t.id === aimAt.t.id) { closeAim(); if (lead) ui.rally.attack(t); else sendTo(t, w); return; }
    closeAim(); aimAt = { t, w };
    ui.view.aim = { x: w.x, y: w.y, t0: now / 1000, color: aimColour(t.kind), fids: [...ui.view.selected] };
    aimShow(); aimRing.place({ x: sx, y: sy });
  }

  // drag to look, pinch to zoom, tap to order
  const pts = new Map();
  let pan = null, pinch = null, placeHold = 0;
  const PLACE_HOLD_MS = 550;   // as long as the fleet discs' long tap
  const canvas = $('map');
  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* made-up touches */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) pan = { x: e.clientX, y: e.clientY, cx: ui.view.cam.x, cy: ui.view.cam.y, moved: false };
    if (pts.size === 1 && ui.flags.grab(e)) pan = null;
    else if (pts.size === 1 && ui.mode === 'teleport' && !ui.g.rift && !ui.g.over) {
      const s = tpSpotNow(), p = s && ui.view.toScreen(s.x, s.y);   // a finger on the see-through station takes hold of it; elsewhere it moves the map
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < Math.max(TP_GRAB, 62 * ui.view.cam.z)) { tpDrag = { dx: p.x - e.clientX, dy: p.y - e.clientY, x: e.clientX, y: e.clientY, moved: false }; pan = null; }
    } else if (pts.size === 1 && ui.mode === 'teleport' && !ui.g.over) {
      const at = { x: e.clientX, y: e.clientY };
      tpHold = { on: false, timer: setTimeout(() => { if (!tpHold) return; tpHold.on = true; const p = pts.values().next().value ?? at; tpPreview(ui.view.toWorld(p.x, p.y)); }, TP_HOLD_MS) };
    } else if (pts.size === 1 && !ui.mode && !ui.g.over && !ui.opening?.isOn && !ui.watchView.isOn) {
      // held on the map: its coordinates, also with fleets picked, where a tap aims
      const p = pan; clearTimeout(placeHold);
      placeHold = setTimeout(() => { if (pan !== p || p.moved || ui.mode) return; p.moved = true; const w = ui.view.toWorld(p.x, p.y); ui.overview.close(); closeAim(); ui.closeRing(); ui.closeBrk(); ui.fightPage.close(); ui.planetOpen(-1); ui.whaleCard.close(); ui.placeCard.open(w.x, w.y); }, PLACE_HOLD_MS);
    } else if (tpHold) { clearTimeout(tpHold.timer); tpHold = null; ui.view.tpPreview = null; }
    if (pts.size === 2) { tpDrag = null; ui.flags.drop(); if (!$('bring').hidden) ui.foldBuild(); const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: ui.view.cam.z }; pan = null; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ui.flags.drag(e)) return;
    if (tpDrag) { tpDrag.moved ||= Math.hypot(e.clientX - tpDrag.x, e.clientY - tpDrag.y) > 6; if (tpDrag.moved) tpPlace(ui.view.toWorld(e.clientX + tpDrag.dx, e.clientY + tpDrag.dy)); return; }
    if (tpHold?.on) { tpPreview(ui.view.toWorld(e.clientX, e.clientY)); return; }   // the held spot follows the finger
    if (ui.view.lens && (pinch || pan)) {   // the system in 3D: the same fingers move its camera (system-3d.js); here only what a tap is
      if (pan && Math.hypot(e.clientX - pan.x, e.clientY - pan.y) > 8) { pan.moved = true; if (tpHold) { clearTimeout(tpHold.timer); tpHold = null; } if (!$('bring').hidden) ui.foldBuild(); }
    } else if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      ui.view.cam.z = Math.max(ui.view.minZ(), Math.min(ui.MAX_Z, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
    } else if (pan) {
      const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
      if (Math.hypot(dx, dy) > 8) { pan.moved = true; if (tpHold) { clearTimeout(tpHold.timer); tpHold = null; } }
      if (pan.moved && !$('bring').hidden) ui.foldBuild();
      if (pan.moved) { ui.view.cam.x = pan.cx - (ui.view.flip ?? 1) * dx / ui.view.cam.z; ui.view.cam.y = pan.cy - dy / ui.view.cam.z; clampCam(); }
    }
  });
  const lift = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId); clearTimeout(placeHold);
    if (ui.flags.drop()) { if (!pts.size) { pan = null; pinch = null; } return; }
    if (tpDrag) { tpDrag = null; if (!pts.size) { pan = null; pinch = null; } return; }
    if (tpHold) {
      const held = tpHold.on; clearTimeout(tpHold.timer); tpHold = null;
      if (held) { ui.view.tpPreview = null; if (e.type === 'pointerup' && !ui.g.over && ui.mode === 'teleport') teleportAt(ui.view.toWorld(e.clientX, e.clientY)); if (!pts.size) { pan = null; pinch = null; } return; }
    }
    if (pan && !pan.moved && e.type === 'pointerup' && !ui.g.over && !ui.skills.swallowTap) tapMap(e.clientX, e.clientY);
    if (!pts.size) ui.skills.swallowTap = false;
    if (!pts.size) { pan = null; pinch = null; }
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault(); if (ui.view.lens) return;
    const before = ui.view.toWorld(e.clientX, e.clientY);
    ui.view.cam.z = Math.max(ui.view.minZ(), Math.min(ui.MAX_Z, ui.view.cam.z * Math.exp(-e.deltaY * 0.0015)));
    const after = ui.view.toWorld(e.clientX, e.clientY);
    ui.view.cam.x += before.x - after.x; ui.view.cam.y += before.y - after.y;
    clampCam();
  }, { passive: false });
  function clampCam() {
    // Rift Breach: on the band (rift.js)
    if (ui.g.rift) { const m = ui.g.rift.map; ui.view.cam.x = Math.max(-m.L / 2, Math.min(m.L / 2, ui.view.cam.x)); ui.view.cam.y = Math.max(-m.W / 2, Math.min(m.W / 2, ui.view.cam.y)); return; }
    const r = Math.hypot(ui.view.cam.x, ui.view.cam.y), max = ui.g.R;
    if (r > max) { ui.view.cam.x *= max / r; ui.view.cam.y *= max / r; }
  }

  return {
    get holds() { return !!tpDrag || !!tpHold?.on; },   // a finger has the see-through station: the camera stays
    tpClose, tpStart, tpOpen, targetAt, WORD, FIGHT_TAP, closeAim, updateAim, tapMap, clampCam,
  };
}
