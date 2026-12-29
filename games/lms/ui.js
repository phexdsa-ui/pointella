// Last Man Standing: the page (games/lms.html). Touches on the map, the
// fleet sidebar, the skills, help asks from your team, start and end.
//
// Map: drag looks round, pinch (or the wheel) zooms, a tap gives the order
// for the selected fleets (or, with a skill waiting for a spot, uses it).
// Sidebar: tap a fleet's disc to look at it and open its ring (✓ group, 🎯
// send, ⌂ home, ⤺ retreat, ⚡, type); swipe along the discs to select a
// group, All selects every fleet that can fly, ⌂ under it brings them home;
// ⚡ boost, ⤺ retreat by each disc; a tap on a disc picks or unpicks it, a double tap picks only it, or every fleet when it was picked already, a long tap opens its ring. Speeding up: ⚡ by a fleet, the ⚡ under All (every
// selected fleet that flies, or all of them), or a double tap on a fleet (its
// disc or the fleet on the map).
// Setup (the start screen): each fleet's ship type and flagship, picked with
// a tap on its pills, before the game begins.
//
// ?test: no start screen, seed 7, window.__lms = { g, bots, view, ui, TICK, drawBetween, ... }.
// ?test&setup: the same, but with the setup screen.
// ?seed=N picks the map's seed.
// ?galaxy: the chill galaxy, step 1 (docs/lms/galaxy.md): opens the galaxy view, 🌌 brings it back; Visit plays
// that system as a chill world of your own. Behind this link only until it goes online.
// ?opening: on a test page, the chill opening scene plays as it would for a player (?test leaves it out); ?opening=again: also when
// it was seen before (docs/lms/opening.md).
// Online play uses SERVER_URL; ?online: the server this page came from; ?dev: the dev server, with main's newest version; ?server=wss://...: another one (?test: none unless asked).

import { createGame, defaultPlayers, mapFor, TYPES, TYPE_IDS, TEAMS, RULES, FLAGS, FLAG_IDS } from './rules.js';
import { createBots } from './bots.js';
import { createView, teamColor } from './view.js';
import { drawFleetPreview, FLAG_COLOUR, drawMothership, drawFlagship, drawShipHD, TEAM_LOOKS } from './looks.js';
import { BRAND } from '../../ui/brand.js';
import { dotIcon, dotSign, dotIcons, ti, iconText, iconTime } from '../../ui/icons.js';
import { createGuide } from './guide.js';
import { createNet } from './net.js';
import { VERSION as GAME_VERSION } from './sync.js';
import { createChat } from './chat.js';
import { createTranslate } from './translate.js';
import { MONSTER_COLOUR } from './monsters.js';
import { drawSystemMini } from './stars.js';
import { createHud, hudAudit, insets, discLabel } from './hud.js';
import { KIND_COLOUR, reachOf } from './build-view.js';
import { ringDisc, addHalo, keepOn, drawHalo, FLEET_HALO, BUILD_HALO } from './ring.js';
import { createAimRing } from './aim-ring.js';
import { createOverview, overviewRows } from './overview.js';
import { createOwnWindow } from './own-window.js';
import { STRUCT, STRUCT_IDS, teamPays } from './build.js';
import { buildGalaxy } from './galaxy.js';
import { crossing, border, shutWhy } from './walls.js';
import { createGalaxyView, LAYERS } from './galaxy-view.js';
import { createFps, gpuName } from '../../ui/fps.js';
import { createBuiltView } from './built-view.js';
import { createPlanetCard, bodyAt } from './planet-card.js';
import { createWingView } from './wing-view.js';
import { createMercView } from './merc-view.js';
import { rosterOf } from './mercs.js';
import { createHallView } from './hall-view.js';
import { packRecipe, unpackRecipe, costOf } from './hall.js';
import { createHangarView } from './hangar-view.js';
import { COMMANDER_PIC, cleanCommander, loadCommander, nameOf, outfitFor, owned, packCommander, portraitOf, saveCommander } from './commander.js';
import { FLEETS, FLEET_ABOUT, TEAM_FLEETS, fleetOk, fleetPicture, loadPicks, savePicks } from './fleets.js';
import { fleetThere, loadFleet, loadShipArt, shipArt } from './ship-art.js';
import { bootScreen } from './boot.js';
import { createNews } from './news-tab.js';
import { NEWS } from './calendar.js';
import { createCommanderCard } from './commander-card.js';
import { GEAR, SCHEMES } from '../../src/chars/gear/gear.js';
import { newCollection, cleanCollection, takeLoot, rollLoot, wingLooks, decoOf, ownsGear, OWN } from './treasure.js';
import { hallSite, nearHall } from './hall-site.js';
import { createAerieView } from './aerie-view.js';
import { createBrawlDoor } from './brawl-door.js';
import { createStoryDoor } from './story-door.js';
import { createSimDoor } from './sim-door.js';
import { createInsideDoor } from './inside-door.js';
import { createShipLevel } from './ship-level.js';
import { createWatchView } from './watch-view.js';
import { fleetState, fleetAct, fleetPips, ACT_GUARD_MS } from './fleet-state.js';
import { createFightPage } from './fight-page.js';
import { enterFull, fullKey } from '../../ui/fullscreen.js';
import { createPlaceCard } from './place-card.js';
import { createPeopleView } from './people-view.js';
import { SERVER_URL } from './server-url.js';
import { openSignIn } from './sign-in.js';
import { createKept, longText, shortText } from './places.js';
import { checkFresh, freshButton } from '../../ui/fresh.js';
import { RIFT, riftPlayers } from './rift.js';
import { HOW } from './how.js';
import { stillLogo, playLogo, readyLogo, logoPlaying } from './logo.js';
import { isTester, unlock, forget, testerCode, createTesterTab } from './tester.js';
import { createOpening } from './opening.js';
import { createOpening3d } from './opening-3d.js';
import { createVoice } from '../../src/chars/voice.js';
import { createMusic, musicButton } from '../../src/audio/music.js';

const q = new URLSearchParams(location.search);
// Phex 2026-12-19 (card): "Galaxy on for chill": the chill link (?chill) opens the galaxy, online with everyone
if (q.has('chill')) { q.delete('chill'); q.set('galaxy', ''); }
const TEST = q.has('test');
const SETUP = !TEST || ['setup', 'match', 'rift'].some((k) => q.has(k)) && !q.has('galaxy');   // the test pages start at once, unless they ask for the start screen or for a shared match
const $ = (id) => document.getElementById(id);
let ME = 0;   // your seat (online the server picks it)
const MAX_Z = 2.2;   // close enough to see the hi-res ships

let g, bots, view;
let net = null;   // the online match (net.js), null offline
let running = false, mode = null, speed = 1;
let hintTimer = 0;
const seenHelp = new Set();

// Phex: "set the default to 25" (players a team: 100 motherships). The test pages keep the rules' 4 unless they ask with ?team=<n> or ?team=play
const PLAY_TEAM = 25;
const teamAsked = q.get('team');
const isOffline = () => !SERVER || offline;
let teamSize = Math.max(RULES.minTeam, Math.min(RULES.maxTeam, teamAsked === 'play' || (!TEST && !teamAsked) ? PLAY_TEAM : Number(teamAsked) || RULES.teamSize)), seedNow = 0;
// Phex: "lets add a chill mode. just join and be there. no points. just people and (really hard)
// monsters and treasures". It is the start screen's first tab (docs/lms/start-screen.md; Phex: "chill (online) becoming
// the main page"); offline you are alone in it: every other seat is empty.
// Rift Breach (rift.js; docs/lms/rift-breach.md): ?mode=rift opens its tab, ?mode=battle Battle's
// ?rift=10: a Rift Breach quick match online (below), offline the start screen on Breach at that size
let gameMode = ['chill', 'battle', 'rift'].includes(q.get('mode')) ? q.get('mode') : q.has('rift') && !q.has('match') ? 'rift' : TEST || q.has('match') ? 'battle' : 'chill';   // the test pages keep Battle unless they ask
let battleSize = teamSize;   // the Setup's size for battle; chill is one world size for all
let riftTeam = RIFT.sizes.includes(Number(q.get('rift'))) ? Number(q.get('rift')) : RIFT.sizes.includes(Number(teamAsked)) ? Number(teamAsked) : 10;   // Rift Breach's size: 5, 10 or 25 a team (choice)
// more: more for createGame (the galaxy: { galaxy: { gal, here } }, so a system plays its zone offline too)
let planetCard = null;   // the planet card (planet-card.js), made with the HUD below
function planetOpen(k) { if (!planetCard) return; if (k < 0) { planetCard.close(); view.planet = -1; return; } planetCard.open(k); view.planet = k; }
// what this phone keeps of the start screen: your side in each game, your five fleets, the offline switch. A test page
// keeps nothing, so the next one starts clean, unless it asks (?keep)
const KEEPS = !TEST || q.has('keep');
const kept = (key) => { if (!KEEPS) return null; try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const keep = (key, v) => { if (KEEPS) try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: only until the game closes */ } };
// your side: a faction is a ship fleet and the colour that flies it. Each game keeps its own (choice: a match as Rose
// does not move your home in the galaxy); Battle starts with Chill's, Breach has only the first two
const SIDE_KEY = 'lms.faction', sides = { ...(kept(SIDE_KEY) ?? {}) }, isTeam = (t) => TEAMS.some((x) => x.id === t);
let firstSide = TEST ? 0 : Math.floor(Math.random() * TEAMS.length);   // until you pick one, or the server knows you (choice)
const picked = (gm) => (isTeam(sides[gm]) ? sides[gm] : null);
const sideOf = (gm) => (gm === 'rift' ? (picked('rift') ?? sideOf('battle')) % 2 : picked(gm) ?? picked('chill') ?? firstSide);
function takeSide(gm, team) { sides[gm] = team; keep(SIDE_KEY, sides); }
// your five fleets' types and flagships, once you changed one: every game starts with them
const FLEETS_KEY = 'lms.fleets';
let fleetPicks = null;
{ const had = kept(FLEETS_KEY); if (Array.isArray(had) && had.length === RULES.fleets && had.every((f) => Array.isArray(f) && TYPE_IDS.includes(f[0]) && FLAG_IDS.includes(f[1]))) fleetPicks = had; }
function wearFleets() { if (fleetPicks) g.P(ME).fleets.forEach((f, i) => { const [type, flag] = fleetPicks[i]; if (f.type !== type) g.setType(ME, f.id, type); if (f.flag !== flag) g.setFlag(ME, f.id, flag); }); }
function setFleet(f, type, flag) {
  if (type !== f.type) g.setType(ME, f.id, type); if (flag !== f.flag) g.setFlag(ME, f.id, flag);
  fleetPicks = g.P(ME).fleets.map((x) => (x.id === f.id ? [type, flag] : [x.type, x.flag])); keep(FLEETS_KEY, fleetPicks);
}
// the ships you fly, one of your colour's three (fleets.js; Phex: "give every color 3 to select"): on the start screen and in the Hangar, any time, looks only
const shipPicks = loadPicks(localStorage);
loadShipArt().then((ok) => { document.body.dataset.ships = ok ? '1' : '0'; });
const myFleet = () => shipPicks[g?.P(ME)?.team ?? 0];
// a merc flies its renter's ships, a bot its team's usual ones (choices)
function fleetOf(pid) { const own = g.P(pid)?.merc?.owner, who = own >= 0 ? own : pid; return who === ME ? myFleet() : net?.ships?.get(who) ?? null; }
function fleetSet(id) {
  const team = g.P(ME).team; if (!fleetOk(team, id)) return;
  shipPicks[team] = id; savePicks(localStorage, shipPicks); net?.tellShips?.(); showShips();
}
function newGame(seed, setup = SETUP, size = teamSize, gm = gameMode, more = {}) {
  if (gm === 'chill') size = RULES.chillTeam;
  else if (gm === 'rift') { size = RIFT.sizes.includes(size) ? size : riftTeam; riftTeam = size; }
  else battleSize = size;
  // your seat: the first of your side
  const side = sideOf(gm), seat = side * size;
  seedNow = seed; teamSize = size; gameMode = gm; ME = seat;
  const players = gm !== 'chill' && !side ? undefined
    : (gm === 'rift' ? riftPlayers(size) : defaultPlayers(size)).map((p, i) => ({ ...p, bot: gm !== 'chill' && i !== seat, away: gm === 'chill' && i !== seat, name: i === seat ? 'You' : i ? p.name : `${TEAMS[0].name} 1` }));
  g = createGame({ seed, setup, teamSize: size, mode: gm, players, ...more });
  bots = createBots(g);
  if (g.phase === 'setup' || gm === 'chill') wearFleets();
  if (gm === 'chill') g.P(ME).xp = ship?.own() ?? 0;   // without a server the phone keeps your level
  showGame();
}
// everything on the page that belongs to one game, for the game g
function showGame() {
  ship.fresh();
  document.body.dataset.mode = g.mode;   // chill hides the score, the clock and the fight skills (lms.html)
  tabsNow(); howFor(g.mode); if ($('cam-galaxy')) $('cam-galaxy').hidden = g.mode !== 'chill';
  // the map's dots on the GPU (gl-dots.js, docs/lms/performance.md); ?gl=0 draws them all on 2D as before
  const vo = { me: ME, gl: q.get('gl') === '0' ? null : $('mapgl') };
  if (view) { const cam = view.cam; view = createView($('map'), g, vo); Object.assign(view.cam, cam); } else view = createView($('map'), g, vo);
  view.tagOf = (pid) => net?.tags?.get(pid) ?? '';   // Wing tags over motherships (docs/lms/wings.md)
  view.decoOf = (pid) => (pid === ME ? myDeco : net?.decos?.get(pid) ?? null);   // treasure looks (treasure.js): yours, and others' online (step 4b)
  view.fleetOf = fleetOf;   // the ships each player picked (fleets.js)
  view.faceOf = faceOf;   // the commanders others show (docs/gear.md)
  view.hall = hallSite(net?.hall);
  setTimeout(aerieShow, 0);   // (after the page's set-up: showGame runs during it too)   // a Wing hall place or the own-hall system: the hall standing there (docs/lms/wings.md step 3)
  view.field.wipe(1);
  planetOpen(-1);
  chat.game(g, ME, !!net);
  closeBrk(); fightPage?.reset(); placeCard?.close();
  focusHome();
  buildSide();
  selectAll();
  mode = null;
  seenHelp.clear(); askShown?.clear?.(); camAsk = { list: [], i: 0, t: 0 };
  $('asks').replaceChildren();
  buildSetup();
  showTeamSize();
  if (window.__lms) Object.assign(window.__lms, { g, bots, view });
}

function focusHome() {
  const me = g.P(ME);
  view.resize();
  const { W, H } = view.size;
  view.cam.x = me.x; view.cam.y = me.y;   // your station in the middle
  view.cam.z = Math.min(W, H) / 1100;
}

// ---------- hint pill ----------
// the pill sits under the counters, never on them (Phex's phone: "Build: touch where it goes" lay over them)
function dropHint() {
  const h = $('hint'), gg = $('gauges'); h.style.marginTop = '';
  if (!gg?.offsetParent && getComputedStyle(gg ?? h).position !== 'fixed') return;
  const a = h.getBoundingClientRect(), b = gg.getBoundingClientRect();
  if (b.height && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) h.style.marginTop = `${Math.ceil(b.bottom - a.top + 6)}px`;
}
function hint(text, ms = 2200) {   // :key: marks and "24 ore" come out as icons (icons.js iconText)
  $('hintText').innerHTML = iconText(text); dotIcons($('hintText'));
  $('hint').classList.add('on');
  dropHint();
  clearTimeout(hintTimer);
  if (ms) hintTimer = setTimeout(() => $('hint').classList.remove('on'), ms);
}
const unhint = () => { clearTimeout(hintTimer); $('hint').classList.remove('on'); };

// ---------- the HUD's buttons wear dot icons (Phex picked look B, Constellation) ----------
const HUD_ICONS = { 'sk-build': 'build', 'sk-teleport': 'teleport', 'sk-shield': 'shield', 'sk-breaker': 'breaker', 'sk-fortify': 'fortify', 'sk-double': 'double',
  'sk-help': 'help', 'sk-view': 'whole', 'cam-home': 'station', 'cam-inside': 'inside', 'cam-out': 'station', 'cam-target': 'target', 'cam-built': 'built', 'cam-aerie': 'aerie', 'cam-mail': 'mail', meWing: 'wing', 'cam-full': 'full', 'cam-help': 'menu', mePhoto: 'photo', mePick: 'pick', meNoPic: 'nopic', meShare: 'share', meMerc: 'merc', homeAll: 'home', boostAll: 'boost', all: 'all' };
for (const [id, key] of Object.entries(HUD_ICONS)) dotIcon($(id), key);
// a small word under each (Phex: "need a small font description beneath game icons"): one short word, the title says it whole
const HUD_WORDS = { 'sk-build': 'Build', 'sk-teleport': 'Teleport', 'sk-shield': 'Shield', 'sk-breaker': 'Breaker', 'sk-fortify': 'Fortify', 'sk-double': 'Double', 'sk-help': 'Ask help', 'sk-view': 'Map',
  'cam-home': 'Station', 'cam-inside': 'Inside', 'cam-out': 'Outside', 'cam-target': 'Last ask', 'cam-built': 'Built', 'cam-aerie': 'Aerie', 'cam-mail': 'Mail', 'cam-full': 'Full', 'cam-help': 'Menu', homeAll: 'Home', boostAll: 'Speed', all: 'All',
  mePhoto: 'Photo', mePick: 'Picture', meNoPic: 'Remove', meShare: 'Share', meWing: 'Wing', meMerc: 'Mercs' };
for (const [id, word] of Object.entries(HUD_WORDS)) discLabel($(id), word);
dotIcon($('brk'), 'breaker');
dotIcons(document);   // tabs, keys and icons in the menu's texts (data-ic)

// ---------- the chat (chat.js): your team's lines and the game's events ----------
// Translate, at the bottom of the chat's side (docs/lms/translate.md)
const translate = createTranslate({ ask: (m) => (conn?.translate ? conn.translate(m) : false), onChange: () => translateShow(), onNone: () => hint('No translation right now: the lines stay as written', 3000) });
function translateShow() { const b = $('chatTranslate'); b.hidden = !net || !translate.can; b.classList.toggle('lit', translate.on); b.setAttribute('aria-pressed', String(translate.on)); b.querySelector('em').textContent = translate.on ? 'On' : 'Off'; b.title = translate.on ? 'What others write shows in your language. Tap: as they wrote it' : 'What others write, in your language'; }
$('chatTranslate').addEventListener('click', () => translate.toggle());
const chat = createChat({ box: $('chat'), bar: $('chatBar'),
  onSend(text, to) {
    // offline (Phex missed the text line): it goes in your own tab; the bots don't read
    if (!net) { chat.message({ pid: ME, name: g.P(ME).name, text, to, tester: isTester() }); return true; }
    const ok = !!net.chat(text, to); if (!ok) hint('Not connected: not sent'); return ok;
  },
  onWho: (who, name) => peopleView.person(who, name), dress: translate.dress,
  onLook(x, y) { view.cam.x = x; view.cam.y = y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100); clampCam(); },
  codes: () => (inGalaxy() ? galView.codes : null), nameOf: (sys) => galView.nameFor(sys), onPlace: (p) => goPlace(p) });
$('chatBar').addEventListener('click', () => chat.toggle(true));
$('chatClose').addEventListener('click', () => chat.toggle(false));

// ---------- the sidebar ----------
let swipe = null;
function buildSide() {
  const side = $('side');
  side.querySelectorAll('.row').forEach((r) => r.remove());
  for (const f of g.P(ME).fleets) {
    const row = document.createElement('div');
    row.className = 'row';
    row.dataset.fid = f.id;
    row.innerHTML = `<button class="pt-disc fa" hidden><small></small></button><button class="fl" data-fid="${f.id}"><span class="no">${fleetPips(f.idx)}</span><span class="ic"></span><span class="n"></span><span class="fg"></span><span class="st"></span></button>`;
    side.append(row);
    const disc = row.querySelector('.fl');
    row.querySelector('.fa').addEventListener('click', (e) => fleetDo(f.id, e.currentTarget));
    let held = null;
    // Phex (2026-12-20): "single tap on fleet: select or unselect / double tap: select this fleet only / long tap:
    // focus view on fleet. show menu / single or double tap while ring is open, close the ring and perform the
    // action / long tap while ring is open sends the fleet home or retreats when in combat"
    // Phex (2026-12-22): "double tap on an already selected fleet (side bar) should toggle to select all"
    disc.addEventListener('pointerdown', (e) => {
      held = setTimeout(() => { held = 'done'; if (ringFid !== null) { closeRing(); homeOrRetreat(f); } else { focusFleet(f); openRing(f); } }, DISC_HOLD_MS);
      swipe = { y: e.clientY, x: e.clientX, from: f, on: null, seen: new Set() };
    });
    let lastUp = 0, toAll = false;   // toAll: what a double tap does, settled before its first tap changes the group
    const up = () => {
      const swiped = swipe?.on !== null && swipe?.on !== undefined;
      swipe = null;
      if (held === 'done') { held = null; return; }
      clearTimeout(held); held = null;
      if (swiped) return;
      const now = performance.now();
      closeRing();
      if (now - lastUp < DISC_DOUBLE_MS) { lastUp = 0; if (toAll) { selectAll(); hint(`All ${view.selected.size} selected: tap the map`, 1600); } else selectOnly(f); return; }
      lastUp = now;
      toAll = view.selected.has(f.id) && !allSelected();
      toggle(f);
      if (!view.selected.has(f.id)) hint(view.selected.size ? `Fleet ${f.idx + 1} left the group · ${view.selected.size} selected` : 'None selected', 1400);
    };
    disc.addEventListener('pointermove', (e) => {
      // a swipe along the sidebar selects a group: every disc the finger crosses
      // (unselects them when it starts on a selected one)
      if (!swipe) return;
      if (swipe.on === null && Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) > 12) {
        clearTimeout(held); held = null;
        swipe.on = !view.selected.has(swipe.from.id);
        closeRing();
      }
      if (swipe.on === null) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#side .fl');
      const fl = el && g.F(Number(el.dataset.fid));
      for (const x of [swipe.from, fl]) {
        if (!x || swipe.seen.has(x.id)) continue;
        swipe.seen.add(x.id);
        if (swipe.on) view.selected.add(x.id); else view.selected.delete(x.id);
      }
      hint(view.selected.size ? `${view.selected.size} selected: tap the map` : 'None selected', 1600);
      updateSide();
    });
    disc.addEventListener('pointerup', up);
    disc.addEventListener('pointercancel', () => { clearTimeout(held); held = null; swipe = null; });
    disc.addEventListener('click', (e) => e.preventDefault());
  }
  updateSide();
}
const DISC_HOLD_MS = 550, DISC_DOUBLE_MS = 350;
// only this fleet in the group (a double tap on its disc)
function selectOnly(f) {
  view.selected.clear(); view.selected.add(f.id);
  closeRing(); updateSide();
  hint(`Only fleet ${f.idx + 1}`, 1400);
}
// a long tap on a disc while a ring is open: that fleet home, or out of its fight
function homeOrRetreat(f) {
  if (f.battle) { const r = g.retreat(ME, f.id); hint(r.ok ? `Fleet ${f.idx + 1} retreats: home in ${RULES.retreatS} s` : `Fleet ${f.idx + 1}: ${r.why}`); }
  else if (f.state === 'home') hint(`Fleet ${f.idx + 1} is home`, 1400);
  else { const r = g.send(ME, [f.id], { kind: 'home' }); hint(r.ok ? `Fleet ${f.idx + 1}: coming home` : `Fleet ${f.idx + 1}: ${r.why}`); }
  updateSide();
}
// speed up these fleets, the ones that fly
function boostFleets(list) {
  const flying = list.filter((f) => f.state === 'move' || f.state === 'hold');
  if (!flying.length) { hint('Speed up: no fleet is flying'); return 0; }
  const ok = flying.filter((f) => g.boost(ME, f.id).ok);
  if (ok.length) hint(ok.length === 1 ? `Fleet ${ok[0].idx + 1}: speed up` : `${ok.length} fleets speed up`);
  else { const f = flying[0]; hint(`Speed up ready in ${Math.ceil(f.boostReady - g.T)} s`); }
  updateSide();
  return ok.length;
}
// ⌂ under All: the selected fleets (or every one out) fly home (Phex: "fleets need also return to base buttons")
$('homeAll').addEventListener('click', () => {
  const mine = g.P(ME).fleets, list = (view.selected.size ? mine.filter((f) => view.selected.has(f.id)) : mine).filter((f) => f.state !== 'home');
  if (!list.length) { hint('Every fleet is home'); return; }
  const r = g.send(ME, list.map((f) => f.id), { kind: 'home' });
  hint(r.ok ? `${r.sent} fleet${r.sent > 1 ? 's' : ''} coming home` : r.why);
  updateSide();
});
$('boostAll').addEventListener('click', () => {
  const mine = g.P(ME).fleets;
  boostFleets(view.selected.size ? mine.filter((f) => view.selected.has(f.id)) : mine);
});

function toggle(f) {
  if (view.selected.has(f.id)) view.selected.delete(f.id); else view.selected.add(f.id);
  if (view.selected.size) hint(`${view.selected.size} selected: tap the map`, 1600);
  updateSide();
}
function updateSide() {
  for (const f of g.P(ME).fleets) {
    const row = document.querySelector(`#side .row[data-fid="${f.id}"]`);
    if (!row) continue;
    const disc = row.querySelector('.fl');
    disc.classList.toggle('sel', view.selected.has(f.id));
    disc.classList.toggle('empty', f.ships <= 0);
    disc.dataset.state = f.retreat > 0 ? 'retreat' : f.battle ? 'battle' : f.state;
    const ic = disc.querySelector('.ic');
    dotIcon(ic, f.type);
    disc.querySelector('.n').textContent = f.ships;
    disc.classList.toggle('fast', g.T < f.boostUntil);
    const now = fleetState(g, f), st = disc.querySelector('.st'), word = f.retreat > 0 ? `retreat ${f.retreat.toFixed(1)} s` : f.state === 'monster' ? 'fighting a monster' : now.word.toLowerCase();
    if (st.dataset.k !== now.key) { st.dataset.k = now.key; dotIcon(st, now.icon); }
    const flag = FLAGS[f.flag], fg = disc.querySelector('.fg'); fg.hidden = !flag; if (flag) dotIcon(fg, f.flag);
    disc.title = `Fleet ${f.idx + 1}: ${f.ships} ${TYPES[f.type].name}, ${flag ? `${flag.name} flagship, ` : ''}${word}`;
    showAct(row.querySelector('.fa'), f);
  }
  $('all').classList.toggle('on', allSelected());
}
// the slot beside each fleet: Speed while it flies, Retreat while it fights, empty else (fleet-state.js)
function showAct(b, f) {
  const a = fleetAct(g, f), id = a?.id ?? '';
  if ((b.dataset.act ?? '') !== id) { b.dataset.act = id; b.dataset.since = performance.now(); b.hidden = !a; if (a) { dotIcon(b, a.icon); b.title = `${a.word}: fleet ${f.idx + 1}`; b.setAttribute('aria-label', b.title); } }
  if (!a) return;
  b.classList.toggle('lit', a.on); b.classList.toggle('wait', a.wait > 0);
  const n = b.querySelector('small'), s = a.wait > 0 ? String(a.wait) : ''; if (n.textContent !== s) n.textContent = s;
}
function fleetDo(id, b) {
  const f = g.F(id), a = f && fleetAct(g, f); if (!a || a.id !== b.dataset.act || performance.now() - Number(b.dataset.since) < ACT_GUARD_MS) return;
  if (a.id === 'boost') { boostFleets([f]); return; }
  const r = g.retreat(ME, id); hint(r.ok ? `Fleet ${f.idx + 1} retreats: home in ${RULES.retreatS} s` : `Fleet ${f.idx + 1}: ${r.why}`); updateSide();
}
// every fleet with ships is in the group
function allSelected() {
  const mine = g.P(ME).fleets;
  return mine.length > 0 && mine.filter((f) => f.ships > 0).every((f) => view.selected.has(f.id));
}
// Phex: "all fleets should be preselected": a new game starts with every fleet in the group
function selectAll() {
  view.selected.clear();
  for (const f of g.P(ME).fleets) if (f.ships > 0) view.selected.add(f.id);
  updateSide();
}
$('all').addEventListener('click', () => {
  const can = g.P(ME).fleets.filter((f) => f.ships > 0 && !f.battle && f.retreat <= 0);
  const allOn = can.length && can.every((f) => view.selected.has(f.id));
  view.selected.clear();
  if (!allOn) for (const f of can) view.selected.add(f.id);
  hint(allOn ? 'None selected' : `${view.selected.size} selected: tap the map`, 1600);
  updateSide();
});

// ---------- a fleet's ring (Phex: "can they get on click pointella style ring menus?") ----------
// Tap a fleet (its disc on the right, or the fleet on the map): the view goes
// to it and the brand's discs open round it on a halo of drifting dots:
// ✓ in the group (or not), 🎯 send just this one (then tap the map), ⌂ fly
// home, ⤺ retreat, ⚡ speed up, and at home the next ship type. A tap on the
// map closes it (and still gives the order). ✕ closes it too.
const RING_R = FLEET_HALO.r, OUTER_R = 128;   // hud.css #fring: --R, --R2
let ringFid = null, typesOpen = false;
// the outer ring of ship types, fanned out round the type disc; the fleet's own type lit
function toggleTypes(f) {
  const box = $('fring');
  box.querySelectorAll('.outer').forEach((b) => b.remove());
  typesOpen = !typesOpen;
  if (!typesOpen) return;
  const tb = box.querySelector('[data-id="type"]');
  const a0 = Math.atan2(Number(tb.style.getPropertyValue('--y')), Number(tb.style.getPropertyValue('--x')));
  TYPE_IDS.forEach((id, i) => {
    const a = a0 + (i - (TYPE_IDS.length - 1) / 2) * 0.44;
    const b = ringDisc(i, TYPE_IDS.length, { a, cls: 'outer', step: 30 });
    b.dataset.type = id; b.title = `${TYPES[id].name}: ${TYPES[id].about}`;
    b.innerHTML = `<span>${TYPES[id].name}</span>`;
    b.classList.toggle('on', id === f.type);
    dotIcon(b, id);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const fl = g.F(ringFid);
      if (fl && fl.type !== id) {
        const r = g.setType(ME, fl.id, id);
        hint(r.ok ? `Fleet ${fl.idx + 1}: ${TYPES[id].name} · ${TYPES[id].about}` : `Fleet ${fl.idx + 1}: ${r.why}`, 3200);
        updateSide();
      }
      toggleTypes(fl);
      updateRing();
    });
    box.append(b);
  });
}
function focusFleet(f) {
  view.cam.x = f.x; view.cam.y = f.y;
  view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100);
  clampCam();
}
function ringItems(f) {
  const flying = f.state === 'move' || f.state === 'hold';
  return [
    { id: 'sel', icon: view.selected.has(f.id) ? 'group' : 'ungroup', label: view.selected.has(f.id) ? 'In group' : 'Group', on: view.selected.has(f.id),
      run: () => { toggle(f); } },
    { id: 'send', icon: 'send', label: 'Send', off: f.ships <= 0 || f.retreat > 0 || f.state === 'battle',
      run: () => { view.selected.clear(); view.selected.add(f.id); updateSide(); hint(`Fleet ${f.idx + 1}: tap the map`, 1600); closeRing(); } },
    { id: 'home', icon: 'home', label: 'Home', off: f.state === 'home' || f.retreat > 0 || f.state === 'battle',
      run: () => { const r = g.send(ME, [f.id], { kind: 'home' }); hint(r.ok ? `Fleet ${f.idx + 1}: coming home` : `Fleet ${f.idx + 1}: ${r.why}`); updateSide(); } },
    { id: 'ret', icon: 'retreat', label: 'Retreat', off: f.state === 'home' || f.retreat > 0,
      run: () => { const r = g.retreat(ME, f.id); hint(r.ok ? `Fleet ${f.idx + 1} retreats: home in ${RULES.retreatS} s` : `Fleet ${f.idx + 1}: ${r.why}`); updateSide(); } },
    { id: 'boost', icon: 'boost', label: g.T < f.boostReady && flying ? `${Math.ceil(f.boostReady - g.T)} s` : 'Speed', off: !flying || g.T < f.boostReady,
      run: () => boostFleets([f]) },
    // Phex: "the fleet type toggle is confusing - show the actual selection there and
    // when clicking do a pointella style outer ring"
    { id: 'type', icon: f.type, label: TYPES[f.type].name, off: f.state !== 'home' || !!f.battle, on: typesOpen,
      run: () => toggleTypes(f) },
    { id: 'close', icon: 'close', label: 'Close', run: () => closeRing() },
  ];
}
function openRing(f) {
  fightPage.close(); closeAim();
  ringFid = f.id; typesOpen = false;
  const box = $('fring');
  box.replaceChildren();
  addHalo(box);
  const mid = document.createElement('div'); mid.className = 'mid'; box.append(mid);
  const items = ringItems(f);
  items.forEach((it, i) => {
    const b = ringDisc(i, items.length);
    b.dataset.id = it.id;
    b.innerHTML = '<span></span>';
    b.addEventListener('click', (e) => { e.stopPropagation(); const now = ringItems(g.F(ringFid)).find((x) => x.id === it.id); if (now && !now.off) now.run(); updateRing(); });
    box.append(b);
  });
  box.hidden = false;
  updateRing();
}
function closeRing() { ringFid = null; typesOpen = false; $('fring').hidden = true; $('fring').replaceChildren(); }
function updateRing(t = 0) {
  if (ringFid === null) return;
  const f = g.F(ringFid), box = $('fring');
  if (!f || g.over) { closeRing(); return; }
  for (const it of ringItems(f)) {
    const b = box.querySelector(`[data-id="${it.id}"]`);
    if (!b) continue;
    dotIcon(b, it.icon);
    b.querySelector('span').textContent = it.label;
    b.disabled = !!it.off; b.classList.toggle('on', !!it.on);
  }
  box.querySelector('.mid').textContent = String(f.idx + 1);
  // round the fleet, kept on the screen
  if (typesOpen && (f.state !== 'home' || f.battle)) toggleTypes(f);
  keepOn(box, view.toScreen(f.x, f.y), { all: (typesOpen ? OUTER_R : RING_R) + 34, right: 70 });   // clear of the fleets
  // the halo: a dark disc with dots drifting round, like the floater's
  drawHalo(box.querySelector('.halo'), t, FLEET_HALO);
}

// ---------- skills ----------
function setMode(m, text) {
  mode = mode === m ? null : m;
  closeAim(); if (mode !== 'teleport') tpClose();
  document.querySelectorAll('#skills .pt-disc').forEach((b) => b.classList.toggle('on', b.id === `sk-${mode}`));
  if (mode) hint(text, 0); else unhint();
}
// chill: the build ring (Phex picked C: "got to be a touch, spawn ring, show preview, select on the ring. confirm to
// build by pressing the element in the mid process"). 🛠, then touch the map: a ring of the structures opens round that
// spot, each with its cost in dots; a pick shows it in the middle and its outline on the spot; pressing the middle
// builds it (a convoy brings it: "to build you need to wait for a convoy"). A touch anywhere else folds it away.
const BRING_R = BUILD_HALO.r, ABORT_DOWN = 44,   // ✕ sits under the ring: room for it under the screen's edge too
   RES_DOT = { ore: BRAND.color['mood-amber'], ice: BRAND.color['mood-sky'], gas: BRAND.color['mood-lilac'], energy: BRAND.color['mood-coral'], crystal: BRAND.color['mood-mint'], antimatter: BRAND.color['mood-rose'] ?? BRAND.color['mood-coral'] };
let buildKind = null, buildAt = null;
const payer = (kind) => (teamPays(kind) ? g.eco.bank(g.P(ME)) : g.P(ME));
const canPay = (kind) => Object.entries(STRUCT[kind].cost).every(([r, n]) => (payer(kind)[r] ?? 0) >= n);
// what a structure here would meet: go, short (red costs), nope (not allowed: the spot, the one station, no room
// left) or wait (every convoy and drone is out); why says it in words for the hint
function buildState(k) {
  const L = g.bld.limits(g.P(ME).team), spot = buildAt ? g.bld.spot(ME, k, buildAt.x, buildAt.y).why : null;
  if (spot) return { s: 'nope', why: `Not here: ${spot}` };
  if (L.cmdUsed >= L.cmd) return { s: 'nope', why: `Command full: ${L.cmdUsed} of ${L.cmd} structures` };
  if (L.logUsed >= L.log) return { s: 'wait', why: `Wait: ${L.logUsed} of ${L.log} convoys and drones are out` };
  if (!canPay(k)) return { s: 'short', why: 'Not enough to pay for it' };
  return { s: 'go', why: '' };
}
// a touch on another control folds it away (Phex: "when clicking elsewhere it doesnt collapse and gets
// displaced due to scrolling"); that touch does nothing else. A touch on the map moves the spot there, 🛠 stays
// on and the pick stays (Phex: "keep the build button selected and move the building spot when clicking
// elsewhere and add an abort button at bottom"): ✕ under the ring folds it
let swallowTap = false;
document.addEventListener('pointerdown', (e) => {
  const box = $('bring');
  if (box.hidden || box.contains(e.target) || e.target.closest?.('#sk-build') || e.target === $('map')) return;
  closeBuild(); unhint(); swallowTap = true;
}, true);
document.addEventListener('pointerup', () => setTimeout(() => { swallowTap = false; }, 0), true);
function closeBuild() { foldBuild(); buildKind = null; if (mode === 'build') setMode('build'); }
// a drag or pinch on the map folds the ring, so it never slides off its spot; 🛠 stays on and the pick stays: the
// next touch opens it there (choice)
function foldBuild() { buildAt = null; view.plan = null; $('bring').hidden = true; $('bring').replaceChildren(); }
$('sk-build').addEventListener('click', () => {
  if (mode === 'build') { closeBuild(); unhint(); return; }
  closeRing();
  const L = g.bld.limits(g.P(ME).team);
  setMode('build', `Build: touch where it goes (command ${L.cmdUsed}/${L.cmd}, logistics ${L.logUsed}/${L.log})`);
});
function openBuild(w) {
  buildAt = { x: w.x, y: w.y };
  view.cam.x = w.x; view.cam.y = w.y; clampCam();   // the spot to the middle, so the ring fits (Phex: "you can simple recenter on a build click")
  const box = $('bring');
  if (!box.hidden) { updateBuild(); return; }   // already open: it moves to the new spot, the pick stays
  box.replaceChildren();
  addHalo(box);
  // a kind that needs a gate system (the veil anchor) shows only there; an ancient one only where its ruin is
  const kinds = STRUCT_IDS.filter((k) => !STRUCT[k].planet && (!STRUCT[k].gate || STRUCT[k].gate === g.gate) && (!STRUCT[k].ruin || g.ruins?.some((r) => r.kind === k)));   // planet structures: from the planet card
  kinds.forEach((k, i) => {
    const K = STRUCT[k], b = ringDisc(i, kinds.length);
    b.dataset.kind = k; b.title = `${K.name}: ${K.about}${K.one ? ' (the team bank pays)' : ''}`;
    b.style.setProperty('--k', KIND_COLOUR[k]);
    const c = document.createElement('span'); c.className = 'cost'; b.append(c);
    dotIcon(b, `st-${k}`);
    b.addEventListener('click', (e) => {
      e.stopPropagation(); buildKind = k;
      const re = reachOf(k);
      if (re) {   // its whole range on the screen: zoom out round the spot if it doesn't fit (never in)
        const { W, H } = view.size, fit = (Math.min(W, H) / 2 - 24) / re.r;
        if (view.cam.z > fit) { view.cam.z = Math.max(view.minZ(), fit); view.cam.x = buildAt.x; view.cam.y = buildAt.y; clampCam(); }
      }
      updateBuild();
      const st = buildState(k);
      hint(`${K.name}: ${K.about}${re ? ` (${re.word} ${re.r})` : ''}${st.why ? `. ${st.why}` : ''}`, 3200);
    });
    box.append(b);
  });
  const abort = document.createElement('button'); abort.className = 'pt-disc abort'; abort.title = 'Stop building';
  dotIcon(abort, 'close');
  abort.addEventListener('click', (e) => { e.stopPropagation(); closeBuild(); unhint(); });
  box.append(abort);
  const mid = document.createElement('button'); mid.className = 'pt-disc mid';
  mid.title = 'Pick a structure on the ring, then press here to build it';
  mid.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!buildKind) { hint('Pick a structure on the ring first', 1800); return; }
    const kind = buildKind, st = buildState(kind);
    if (st.s !== 'go') { hint(`${STRUCT[kind].name}: ${st.why}`, 2600); return; }
    const r = g.build(ME, kind, buildAt.x, buildAt.y);
    hint(r.ok ? `${STRUCT[kind].name}: a convoy is on its way${STRUCT[kind].fix ? `, then the repair takes ${Math.round(STRUCT[kind].fix / 3600)} h` : ''}` : `${STRUCT[kind].name}: ${r.why}`, 2600);
    if (r.ok) closeBuild();
  });
  box.append(mid);
  box.hidden = false;
  updateBuild();
}
function updateBuild(t = performance.now() / 1000) {
  const box = $('bring');
  if (!buildAt || box.hidden) return;
  if (g.over || mode !== 'build') { closeBuild(); return; }
  const team = g.P(ME).team;
  for (const b of box.querySelectorAll('.pt-disc[data-kind]')) {
    const k = b.dataset.kind, from = payer(k), c = b.querySelector('.cost');
    // Phex: "resource + red costs what we miss / green costs if all is fine": all there, every number green; else
    // what you have in its resource's colour, what you miss red
    const all = canPay(k);
    const h = Object.entries(STRUCT[k].cost).map(([r, n]) => { const have = (from[r] ?? 0) >= n;
      return `<b class="${all ? 'ok' : have ? 'has' : 'no'}"${!all && have ? ` style="color:${RES_DOT[r]}"` : ''}><i style="background:${RES_DOT[r]}"></i>${n}</b>`; }).join('');
    if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
    // every disc carries its own state (Phex: "the forbidden signs are not shown"): ⊘ where it can't go here (or your
    // team has its station), ⏳ while every convoy is out
    const taken = STRUCT[k].one && g.structs.some((s) => s.team === team && s.kind === k), ds = taken ? 'nope' : buildState(k).s;
    b.classList.toggle('short', ds === 'short'); b.classList.toggle('on', k === buildKind); b.classList.toggle('nope', ds === 'nope'); b.classList.toggle('wait', ds === 'wait');
    dotSign(b, ds === 'nope' || ds === 'wait' ? ds : null);
  }
  const mid = box.querySelector('.mid'), st = buildKind ? buildState(buildKind) : null;
  if (buildKind && mid.dataset.icon !== `st-${buildKind}`) { dotIcon(mid, `st-${buildKind}`); mid.style.setProperty('--k', KIND_COLOUR[buildKind]); }
  if (buildKind) dotSign(mid, st?.s === 'wait' || st?.s === 'nope' ? st.s : null);   // drawn into the icon itself
  for (const s of ['go', 'short', 'nope', 'wait']) mid.classList.toggle(s, st?.s === s);
  const why = st?.s === 'nope';
  // its range of effect round the spot, on the map (Phex: "when placing mines and turrets alike, its necessary to see
  // their range of effect"): a ruin's kind sits on its ruin, a drill shows the deposit it would take
  const re = buildKind && reachOf(buildKind), sp = re ? g.bld.spot(ME, buildKind, buildAt.x, buildAt.y) : null;
  view.plan = re ? { kind: buildKind, x: sp.ruin?.x ?? buildAt.x, y: sp.ruin?.y ?? buildAt.y, team, bad: why, dep: sp.dep ?? null } : null;
  // round the spot, kept on the screen
  const p = view.toScreen(buildAt.x, buildAt.y), at = keepOn(box, p, { all: BRING_R + 40, bottom: ABORT_DOWN });
  // the halo: a dark disc with drifting dots, and the picked structure's outline on the spot (red where it can't go)
  const outline = buildKind && ((x, S) => {
    const r = Math.max(12, STRUCT[buildKind].r * view.cam.z), cx = S / 2 + (p.x - at.x), cy = S / 2 + (p.y - at.y);
    x.fillStyle = why ? BRAND.color['mood-coral'] : KIND_COLOUR[buildKind];
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + t * 0.6; x.globalAlpha = 0.45 + 0.4 * ((i + Math.floor(t * 6)) % 4 === 0); x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.8, 0, 7); x.fill(); }
    // a range small enough to sit under the halo shows on it too, not dimmed by it
    const rr = re && re.r * view.cam.z, q = view.plan && view.toScreen(view.plan.x, view.plan.y);
    if (rr && rr < S / 2) {
      const n = Math.max(16, Math.round(Math.PI * 2 * rr / 11)), qx = S / 2 + (q.x - at.x), qy = S / 2 + (q.y - at.y);
      x.globalAlpha = 0.85;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * 0.08; x.beginPath(); x.arc(qx + Math.cos(a) * rr, qy + Math.sin(a) * rr, i % 4 === 0 ? 2.2 : 1.5, 0, 7); x.fill(); }
    }
  });
  drawHalo(box.querySelector('.halo'), t, { ...BUILD_HALO, under: outline || null });
}
$('sk-teleport').addEventListener('click', () => {
  const p = g.P(ME);
  if (p.tpTo) { g.cancelTeleport(ME); hint('Teleport stopped', 1600); return; }   // tapping 🌀 while it charges stops it too
  if (g.T < p.tpReady) { hint(`Teleport ready in ${Math.ceil(p.tpReady - g.T)} s`); return; }
  if (g.rift) { setMode('teleport', 'Tap an anchor your team holds, or your HQ section, or hold to see where it lands: the jump takes its time'); return; }
  if (mode === 'teleport') { setMode(null); return; }
  tpOpen(tpStart());
});
$('sk-shield').addEventListener('click', () => { const r = g.shield(ME); hint(r.ok ? `Shield up for ${RULES.shieldS} s: it drops when you start an attack` : `Shield: ${r.why}`, 3000); });
// Phex: "shield breaker probably is best a click target and use on target (confirm on tap) ... the selection button is annoying":
// tap a shielded enemy mothership and ✸ comes up on it; tap ✸ to break the shield. The ✸ in the skills only shows its recharge.
$('sk-breaker').addEventListener('click', () => {
  const p = g.P(ME);
  hint(g.T < p.breakerReady ? `Shieldbreaker ready in ${Math.ceil(p.breakerReady - g.T)} s` : 'Shieldbreaker: tap a shielded enemy mothership, then :breaker: on it', 2600);
});
let brkPid = null;
function openBrk(t) { brkPid = t.id; $('brk').hidden = false; updateBrk(); hint(`${t.name} has a shield: tap :breaker: to break it`, 2200); }
function closeBrk() { brkPid = null; $('brk').hidden = true; }
function updateBrk() {
  if (brkPid === null) return;
  const t = g.P(brkPid), me = g.P(ME);
  if (!t || !t.shieldOn || t.defeated || g.over) { closeBrk(); return; }
  const left = Math.max(0, me.breakerReady - g.T), b = $('brk'), p = view.toScreen(t.x, t.y);
  b.disabled = left > 0;
  b.querySelector('span').textContent = left > 0 ? `${Math.ceil(left)} s` : 'Break';
  b.style.left = `${Math.round(p.x)}px`; b.style.top = `${Math.round(p.y - Math.max(46, RULES.msR * view.cam.z + 34))}px`;
}
$('brk').addEventListener('click', (e) => {
  e.stopPropagation();
  const t = brkPid === null ? null : g.P(brkPid);
  const r = t ? g.breaker(ME, t.id) : { ok: false, why: 'no target' };
  hint(r.ok ? `${t.name}'s shield is down` : `Shieldbreaker: ${r.why}`);
  if (r.ok) closeBrk(); else updateBrk();
  updateSkills();
});
const useFortify = () => { const r = g.fortify(ME); hint(r.ok ? `Fortify: your fleets take half the damage for ${RULES.fortifyS} s` : `Fortify: ${r.why}`, 3000); updateSkills(); };
$('sk-fortify').addEventListener('click', useFortify);
const useDouble = () => { const r = g.double(ME); hint(r.ok ? (r.now ? `2x points in your ${r.now} fight${r.now > 1 ? 's' : ''}` : '2x points in your next fight') : `2x: ${r.why}`, 3000); updateSkills(); };
$('sk-double').addEventListener('click', useDouble);
// the same two in a fight in 3D (fight-page.js); 2x only where there are points
const fightItems = () => { const p = g.P(ME); return [{ id: 'fortify', icon: 'fortify', label: 'Fortify', title: $('sk-fortify').title, n: p.fortifyN, left: p.fortifyUntil - g.T, total: RULES.fortifyS, run: useFortify },
  ...(g.mode === 'chill' || g.rift ? [] : [{ id: 'double', icon: 'double', label: 'Double', title: $('sk-double').title, n: p.doubleN, live: !!p.double, run: useDouble }])]; };
$('sk-help').addEventListener('click', () => setMode('help', 'Tap your mothership (defend me) or a target (attack there)'));
let wide = false;
$('sk-view').addEventListener('click', () => { if (fightPage.isOpen) { toMap(); wide = false; } wide = !wide; if (wide) view.fit(); else focusHome(); });

function updateSkills() {
  const p = g.P(ME);
  const cd = (id, ready, total) => {
    const b = $(id), left = Math.max(0, ready - g.T);
    b.querySelector('small').textContent = left > 0 ? Math.ceil(left) : '';
    b.style.background = left > 0 ? `conic-gradient(rgba(5,7,15,.7) ${left / total}turn, var(--night-600) 0)` : '';
  };
  cd('sk-teleport', p.tpReady, g.rift ? RIFT.tpCd : RULES.teleportCd);
  cd('sk-breaker', p.breakerReady, RULES.breakerCd);
  if (p.shieldOn) { $('sk-shield').querySelector('small').textContent = Math.ceil(p.shieldUntil - g.T); $('sk-shield').style.background = ''; } else cd('sk-shield', p.shieldReady, RULES.shieldCd);
  $('sk-shield').classList.toggle('live', p.shieldOn);
  $('sk-fortify').classList.toggle('used', p.fortifyN <= 0 && g.T >= p.fortifyUntil);
  $('sk-fortify').classList.toggle('live', g.T < p.fortifyUntil);
  // Phex: "fortify icon needs a gold fill when activated and fill has to decrease to
  // indicate how long it's active"
  const fortLeft = Math.min(RULES.fortifyS, Math.max(0, p.fortifyUntil - g.T));
  $('sk-fortify').style.setProperty('--fill', (fortLeft / RULES.fortifyS).toFixed(3));
  $('sk-fortify').querySelector('small').textContent = fortLeft > 0 ? `${Math.min(RULES.fortifyS, Math.ceil(fortLeft - 1e-6))} s` : `${p.fortifyN}x`;
  $('sk-double').classList.toggle('used', p.doubleN <= 0 && !p.double);
  $('sk-double').classList.toggle('live', !!p.double);
  $('sk-double').querySelector('small').textContent = `${p.doubleN}x`;
  const fl = g.fleets.filter((f) => f.owner === ME && (f.state === 'move' || f.state === 'hold'));
  $('boostAll').disabled = !fl.length;
}

// ---------- top bar ----------
let avReady = false;   // the avatar frame (below) is set up
const hud = createHud(), gauges = hud.gauges;
function updateTop() {
  if (avReady) showAvatar();
  const left = Math.max(0, g.gameS - g.T);
  $('clock').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  const mine = g.P(ME).team;
  const html = TEAMS.filter((t) => g.players.some((p) => p.team === t.id)).map((t) => {
    const out = g.players.filter((p) => p.team === t.id).every((p) => p.defeated);
    // Rift Breach: the anchors each team holds, not points (choice)
    return `<span class="pt-chip${t.id === mine ? ' me' : ''}${out && !g.rift ? ' out' : ''}" data-team="${t.id}"><span class="pt-mood" style="color:${t.color}"></span>${g.rift ? g.rift.count(t.id) : g.teamPoints(t.id)}</span>`;
  }).join(' ');
  if ($('teams').innerHTML !== html) $('teams').innerHTML = html;
  const p = g.P(ME);
  if (g.mode === 'chill') gauges.set('treasure', p.treasures, null, 1);
  if (g.eco) { const bank = g.eco.bank(p); for (const k of ['ore', 'ice', 'gas', 'energy', 'crystal', 'antimatter']) { const me = p[k] ?? 0, team = bank?.[k] ?? 0; gauges.set(k, me, team, team > 0 ? me / team : 0); } }
  gauges.set('ships', Math.floor(p.reserve), null, 1 - (p.nextShips - g.T) / RULES.replenishS);
  gauges.check(); placesShow(); insideShow(); hud.check();
}

// ---------- help asks from your team ----------
// A teammate's help ask (Phex: "a small icon representing the attacked guy. 1 icon
// to snap view there and showing distance after clicking and marking him"): the
// mothership at stake drawn small (the asker's when they are attacked, the enemy's
// nearest the spot for an attack), a 🛡 or ⚔ badge, and 🎯: tap it to look there
// and mark him (amber rings and a dotted trail on the map); the ask then shows how
// far he is from your mothership. Tap 🎯 again to let go. Fleets go there the
// usual way: select them, tap him on the map.
const ASK_S = 10, MARK_S = 45;
const askShown = new Map();   // pid -> when its last ask chip came
function atStake(h) {
  if (h.kind === 'defend') return g.P(h.from);
  let best = null, bd = Infinity;
  for (const p of g.players) if (g.hostile(p.id, h.from)) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = p; } }
  return best ?? g.P(h.from);
}
const farText = (d) => d < 1000 ? `${Math.round(d / 10) * 10}` : `${(d / 1000).toFixed(1)}k`;
function markAsk(el, pid) {
  const on = view.target?.pid === pid && el.classList.contains('marked');
  for (const a of $('asks').querySelectorAll('.ask.marked')) a.classList.remove('marked');
  if (on) { view.target = null; el.remove(); return; }
  const p = g.P(pid);
  view.target = { pid };
  el.classList.add('marked'); el.dataset.until = String(g.T + MARK_S);
  view.cam.x = p.x; view.cam.y = p.y;
  view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1400);
  clampCam();
}
function updateAsks() {
  for (const h of g.helps) {
    if (seenHelp.has(h.id)) continue;
    seenHelp.add(h.id);
    if (h.from === ME || h.team !== g.P(ME).team) continue;
    const p = atStake(h);
    if (g.T - (askShown.get(p.id) ?? -1e9) < 30) continue;   // the same mothership asked a moment ago: no new chip
    askShown.set(p.id, g.T);
    for (const old of [...$('asks').children]) if (old.dataset.pid === String(p.id) && !old.classList.contains('marked')) old.remove();   // one ask per mothership
    while ($('asks').children.length >= 3) ($('asks').querySelector('.ask:not(.marked)') ?? $('asks').firstElementChild).remove();   // a big team asks a lot: the newest three
    const el = document.createElement('div');
    el.className = 'ask';
    el.dataset.pid = String(p.id); el.dataset.kind = h.kind; el.dataset.until = String(g.T + ASK_S);
    el.title = `${g.P(h.from).name}: ${h.kind === 'defend' ? 'help, we are attacked!' : 'attack with us!'}`;
    el.innerHTML = `<span class="who"><canvas width="44" height="44"></canvas><b data-ic="${h.kind === 'defend' ? 'defend' : 'attack'}"></b></span><button class="pt-disc look" title="Look there and mark him"></button><span class="far"></span>`;
    dotIcon(el.querySelector('.look'), 'target'); dotIcons(el);
    el.querySelector('.look').addEventListener('click', () => markAsk(el, p.id));
    $('asks').append(el);
  }
  // keep them alive: a picture of the mothership, the distance once marked, gone when their time is up
  const me = g.P(ME), dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const el of [...$('asks').children]) {
    const p = g.P(Number(el.dataset.pid));
    if (!p || g.T > Number(el.dataset.until) || (el.classList.contains('marked') && view.target?.pid !== p.id)) {
      if (view.target?.pid === p?.id && el.classList.contains('marked')) view.target = null;
      el.remove(); continue;
    }
    const c = el.querySelector('canvas'), x = c.getContext('2d'), w = 22;
    if (c.width !== Math.round(w * dpr)) { c.width = c.height = Math.round(w * dpr); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, w);
    drawMothership(x, w / 2, w / 2, 6, g.T, teamColor(p.team), { look: TEAM_LOOKS[p.team], hull: p.hull / RULES.hull, state: p.defeated ? 'burn' : 'ok', fleet: fleetOf(p.id) });
    el.querySelector('.far').textContent = el.classList.contains('marked') ? farText(Math.hypot(p.x - me.x, p.y - me.y)) : '';
  }
}

// ---------- the Overview: all that runs, from the tab on the left edge (overview.js) ----------
const overview = createOverview({
  tab: $('ovTab'), panel: $('overview'), veil: $('ovVeil'),
  rows: () => overviewRows(g, ME, { asks: [...$('asks').children].reverse().map((el) => ({ id: el.dataset.pid, icon: el.dataset.kind === 'defend' ? 'defend' : 'attack', text: el.title, left: Number(el.dataset.until) - g.T })) }),
  act(a) {
    if (a.go) lookThere(a.go.x, a.go.y);
    else if (a.boost != null) { boostFleets([g.F(a.boost)]); return false; }   // the panel stays: there may be more to speed up
    else if (a.pick) { closeRing(); view.selected.clear(); for (const id of a.pick) view.selected.add(id); updateSide(); hint(`${a.pick.length} selected: tap the map`, 2600); }
    else if (a.ask != null) { const el = $('asks').querySelector(`.ask[data-pid="${a.ask}"]`); if (el && !el.classList.contains('marked')) markAsk(el, Number(a.ask)); }
    else if (a.mercs) mercToggle(true);
  },
});
function lookThere(x, y) { view.cam.x = x; view.cam.y = y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100); clampCam(); }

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
const tpReach = () => Math.max(0, TP_REACH_PX / view.cam.z - (g.rift ? RIFT.ringR : 0));
function tpPreview(w) {
  const r = g.tpSpot(ME, w.x, w.y, { reach: tpReach(), wait: true });
  view.tpPreview = r.why ? { tx: w.x, ty: w.y, why: r.why } : { tx: w.x, ty: w.y, x: r.x, y: r.y, moved: r.moved, wait: r.wait };
  return r;
}
function teleportAt(w) {
  view.tpPreview = null;
  const spot = g.tpSpot(ME, w.x, w.y, { reach: tpReach() });
  if (spot.why) { hint(`Teleport: ${spot.why}`, 2600); return; }
  teleportTo(spot);
}
// Phex: "A" (the group comes along) - "its an implicit recall. delaying the teleport"
const tpGroup = () => [...view.selected].filter((id) => g.F(id)?.state !== 'home');
function teleportTo(spot) {
  const group = tpGroup();
  const r = g.teleport(ME, spot.x, spot.y, group);
  const wait = r.ok ? Math.round(r.at - g.T) : 0;   // Rift Breach: the jump's own time (rift.js tpTime)
  hint(r.ok ? `Teleport in ${wait} s${group.length ? `, ${group.length} fleet${group.length > 1 ? 's' : ''} along` : ''}${r.cost ? `, ${r.cost} energy` : ''}. Tap it to stop` : `Teleport: ${r.why}`, r.ok ? Math.min(6, wait) * 1000 : 2600);
  if (r.ok) setMode(null);
}
let tpHold = null;   // { timer, on }: a hold in teleport mode
// the see-through station: tpAt where you want it, tpDrag the finger's distance from it while you drag
let tpAt = null, tpDrag = null;
const TP_GRAB = 46;   // px round it that take hold of it (choice)
const aimRing = createAimRing($('aring'));
function tpClose() { tpAt = null; tpDrag = null; view.tpPreview = null; if (aimRing.kind === 'tp') aimRing.close(); }
function tpStart() {   // Teleport on the left: the middle of what you see, or beside your mothership when that is there
  const W = innerWidth, H = innerHeight, m = view.toScreen(g.P(ME).x, g.P(ME).y), near = Math.hypot(m.x - W / 2, m.y - H / 2) < 130;
  return view.toWorld(W / 2 - (near && W >= H ? 150 : 0), H / 2 - (near && W < H ? 140 : 0));
}
function tpOpen(w) {
  if (mode !== 'teleport') setMode('teleport', 'Drag the station where you want it, then press Teleport');
  tpPlace(w);
}
function tpPlace(w) { tpAt = w; tpPreview(w); tpShow(); }
const tpSpotNow = () => { const v = view.tpPreview; return v && (v.why ? { x: v.tx, y: v.ty } : { x: v.x, y: v.y }); };
function tpShow() {
  const v = view.tpPreview, p = g.P(ME), cost = v && !v.why ? Math.ceil(g.eco?.tpCost(p, v.x, v.y, tpGroup().length) ?? 0) : 0, poor = cost > (p.energy ?? 0);
  aimRing.show('tp', [
    { id: 'go', icon: 'ok', word: v?.why ? 'Not here' : 'Teleport', cost, poor, main: true, off: !v || !!v.why || poor, a: 42 * Math.PI / 180, run: () => { const s = tpSpotNow(); if (s) teleportTo(s); } },
    { id: 'no', icon: 'close', word: 'Cancel', a: 138 * Math.PI / 180, run: () => setMode(null) },
  ]);
}
// What a tap at world point w means.
export function targetAt(w) {
  const z = view.cam.z, px = (n) => Math.max(n, 26 / z);
  const ms = nearest(g.players, w, px(90));
  if (ms) return ms.id === ME ? { kind: 'home' } : { kind: 'ms', id: ms.id };
  const fl = nearest(g.fleets.filter((f) => f.ships > 0 && f.state !== 'home' && g.hostile(f.owner, ME)), w, px(55));
  if (fl) return fl.battle ? { kind: 'battle', id: fl.battle } : { kind: 'fleet', id: fl.id };
  const b = nearest(g.battles, w, px(130));
  if (b) return { kind: 'battle', id: b.id };
  const mon = nearest(g.monsters.filter((x) => x.alive), w, px(150));
  if (mon) return { kind: 'monster', id: mon.id };
  const pir = nearest(g.pirates ?? [], w, px(80));
  if (pir) return { kind: 'pirate', id: pir.id };
  const portal = nearest((g.structs ?? []).filter((s) => s.built && (s.kind === 'portal' || (s.kind === 'dock' && (s.lv ?? 1) >= 3))), w, px(80));   // a level 3 orbital dock is a portal too
  if (portal) return { kind: 'portal', id: portal.id };
  const dep = nearest(g.deposits ?? [], w, px(90));
  if (dep) return { kind: 'deposit', id: dep.id };
  const bonus = nearest(g.bonuses.filter((x) => x.active), w, px(70));
  if (bonus) return { kind: 'bonus', id: bonus.id };
  return { kind: 'point', x: w.x, y: w.y };
}
const lastOwnTap = { id: null, t: 0 };
const WORD = { home: 'coming home', ms: 'attacking the mothership', fleet: 'attacking the fleet', battle: 'joining the fight', bonus: 'fetching the bonus', monster: 'off to fight the monster', deposit: 'off to mine', portal: 'off through the portal', pirate: 'chasing the pirate', point: 'flying there' };

let selectHints = 0;
const FIGHT_TAP = 24;   // px round a fight's centre that are its marker's
const AIM_PX = 48;   // the blue circle's reach (choice)
const quickAction = () => !!g.rift;   // one tap acts: on in Rift Breach (Phex), the double tap elsewhere
let aimAt = null;
function closeAim() { aimAt = null; view.aim = null; if (aimRing.kind === 'aim') aimRing.close(); }
// what the picked fleets would do there: the ring's first disc, and a second tap on the circle
const FIGHT = ['attack', 'Attack'], MAIN = { point: ['send', 'Move'], home: ['home', 'Home'], fleet: FIGHT, monster: FIGHT, pirate: FIGHT, battle: ['attack', 'Join'], deposit: ['mine', 'Mine'], portal: ['st-portal', 'Go through'], bonus: ['send', 'Fetch'] };
const mainOf = (t) => (t.kind === 'ms' ? (g.hostile(t.id, ME) ? FIGHT : ['send', 'Fly there']) : MAIN[t.kind] ?? MAIN.point);
function aimShow() {
  const p = g.P(ME), wait = g.eco ? 0 : Math.ceil(p.tpReady - g.T), [icon, word] = mainOf(aimAt.t);
  aimRing.show('aim', [
    { id: 'main', icon, word, main: true, a: -Math.PI / 2, run: sendAim },
    { id: 'tp', icon: 'teleport', word: p.tpTo ? 'On its way' : wait > 0 ? `${wait} s` : 'Teleport', off: !!p.tpTo || wait > 0, a: 25 * Math.PI / 180, run: () => { const { x, y } = view.aim; tpOpen({ x, y }); } },
    { id: 'close', icon: 'close', word: 'Close', a: 155 * Math.PI / 180, run: closeAim },
  ]);
}
function sendAim() { const { t, w } = aimAt; closeAim(); sendTo(t, w); }
function sendTo(t, w) {
  const r = g.send(ME, [...view.selected], t);
  hint(r.ok ? `${r.sent} fleet${r.sent > 1 ? 's' : ''} ${WORD[t.kind]}` : r.why);
  if (r.ok && (t.kind === 'point' || quickAction())) view.marks.push({ x: w.x, y: w.y, t: 0, life: 0.5, kind: 'ring', color: aimColour(t.kind), r: 60 });   // quick action: the only feedback, so on every target
  updateSide();
}
// every frame: the ring stays with its spot; it goes with the last picked fleet, and when its spot has left the screen
function updateAim(t) {
  if (g.over) { closeAim(); if (tpAt) setMode(null); return; }
  if (aimAt) {
    const p = view.toScreen(view.aim.x, view.aim.y);
    if (!view.selected.size || p.x < -40 || p.y < -40 || p.x > innerWidth + 40 || p.y > innerHeight + 40) { closeAim(); return; }
    view.aim.fids = [...view.selected]; aimShow(); aimRing.place(p); aimRing.frame(t);
  } else if (tpAt) { tpShow(); const s = tpSpotNow(); if (s) aimRing.place(view.toScreen(s.x, s.y)); }
}
const aimColour = (k) => BRAND.color[['ms', 'fleet', 'battle', 'monster', 'pirate'].includes(k) ? 'mood-coral' : k === 'deposit' ? 'mood-amber' : k === 'home' ? 'mood-mint' : 'dot'];
function tapMap(sx, sy) {
  const w = view.toWorld(sx, sy);
  const was = placeCard.spot && view.toScreen(placeCard.spot.x, placeCard.spot.y);   // a tap shuts the coordinates' card and does its own job
  placeCard.close();
  if (mode) fightPage.close();
  if (mode === 'build') { openBuild(w); return; }
  if (mode === 'teleport') { if (g.rift) teleportAt(w); else tpPlace(w); return; }
  // the second tap on the blue circle, soon or late: its first disc (Phex: "2nd tap on the blue circle triggers the default")
  if (aimAt) {
    const c = view.toScreen(view.aim.x, view.aim.y), r = aimRing.at ?? c;
    if (Math.hypot(sx - c.x, sy - c.y) < AIM_PX || Math.hypot(sx - r.x, sy - r.y) < 40) { sendAim(); return; }
  }
  // a teleport on its way: a tap on it stops it (Phex: "an abort by tapping it")
  // In Rift Breach also its start end: the mothership is half at each end while it travels
  const tp = g.P(ME).tpTo, me = g.P(ME), reachTp = Math.max(150, 40 / view.cam.z);
  if (tp && (Math.hypot(w.x - tp.x, w.y - tp.y) < reachTp || (g.rift && Math.hypot(w.x - me.x, w.y - me.y) < reachTp))) {
    g.cancelTeleport(ME); hint(g.rift ? `Teleport stopped · :teleport: ${Math.ceil(me.tpReady - g.T)} s` : 'Teleport stopped', 1600); return;
  }
  if (mode === 'breaker') {
    const t = nearest(g.players.filter((p) => g.hostile(p.id, ME)), w, Math.max(120, 30 / view.cam.z));
    const r = t ? g.breaker(ME, t.id) : { ok: false, why: 'tap an enemy mothership' };
    hint(r.ok ? `${t.name}'s shield is down` : `Shieldbreaker: ${r.why}`);
    if (r.ok) setMode(null);
    return;
  }
  if (fightPage.key) fightPage.close();   // a touch elsewhere shuts a fight's ring, and does its own job
  if (!mode && fightTap(sx, sy)) return;
  // a shielded enemy mothership: ✸ comes up on it (see openBrk)
  const shielded = nearest(g.players.filter((p) => g.hostile(p.id, ME) && p.shieldOn && !p.defeated), w, Math.max(110, 30 / view.cam.z));
  if (!mode && shielded) { closeRing(); openBrk(shielded); return; }
  // someone's commander under their name: a tap on the picture shows them large (docs/gear.md); not while fleets are being sent somewhere
  const seen = !mode && view.faces.find((f) => Math.hypot(f.x - sx, f.y - sy) < 20);
  if (seen) { const cmd = net?.cmds?.get(seen.pid), p = g.P(seen.pid); if (cmd) { closeRing(); card.open({ name: p.name, cmd, color: teamColor(p.team), who: seen.pid === ME ? null : net.whos.get(seen.pid) }); return; } }
  closeBrk();
  if (mode === 'help') {
    const mine = Math.hypot(w.x - g.P(ME).x, w.y - g.P(ME).y) < Math.max(140, 30 / view.cam.z);
    g.help(ME, mine ? 'defend' : 'attack', w.x, w.y);
    hint(mine ? 'Asked your team to defend you' : 'Asked your team to attack there');
    setMode(null);
    return;
  }
  // the Aerie's station (aerie-art.js): a tap on its middle opens the Merc dock, even with fleets picked
  // (choice: only the middle, so fleets can still be sent round it)
  if (!mode && g.station && Math.hypot(w.x - g.station.x, w.y - g.station.y) < g.station.r * 0.4) { mercToggle(true, 'dock'); return; }
  // Phex: "the own mothership has always higher click priority than the own fleets"
  const meMs = g.P(ME), onMine = Math.hypot(w.x - meMs.x, w.y - meMs.y) < Math.max(90, 26 / view.cam.z);
  // own fleet out on the map: select it; a double tap speeds it up
  const own = onMine ? null : nearest(g.fleets.filter((f) => f.owner === ME && f.state !== 'home' && f.ships > 0), w, Math.max(50, 24 / view.cam.z));
  const now = performance.now();
  if (own && lastOwnTap.id === own.id && now - lastOwnTap.t < 350) {
    lastOwnTap.id = null;
    if (!view.selected.has(own.id)) toggle(own);
    boostFleets([own]);
    return;
  }
  lastOwnTap.id = own?.id ?? null; lastOwnTap.t = now;
  if (own && (!view.selected.size || view.selected.has(own.id))) { openRing(own); return; }
  closeRing();
  if (!view.selected.size) {
    if (onMine) { $('all').click(); return; }
    // the Aerie's station (aerie-art.js): its Merc dock, the Mercs page on its Dock tab
    if (g.station && Math.hypot(w.x - g.station.x, w.y - g.station.y) < g.station.r * 1.2) { mercToggle(true, 'dock'); return; }
    // a planet or moon: select it, its card (planet-card.js; Phex: "i wish to be able to select the planet")
    const k = g.sys ? bodyAt(g, w.x, w.y, Math.max(30, 20 / view.cam.z)) : -1;
    if (k >= 0) { planetOpen(k === view.planet ? -1 : k); return; }   // a tap on the selected one again shuts it
    if (planetCard?.isOpen) { planetOpen(-1); return; }   // a tap on empty map shuts the card
    if (was && Math.hypot(was.x - sx, was.y - sy) < AIM_PX) return;   // on its own spot: only shut
    placeCard.open(w.x, w.y);   // empty map: where it is (Phex: "coordinates (at postings, when clicking places)")
    if (selectHints++ < 2) hint('Select fleets in the sidebar first');   // the first two times (choice): the card is the answer now
    return;
  }
  // Phex: "sending fleets needs to become a quick double tap with visual pointella style feedback after the
  // first tap": the first tap aims (view.aim) and opens the ring round the spot, a second on it or on the same target sends
  // Rift Breach: quick action (Phex: "a quick action mode which is turned on in this match. so clicking
  // somewhere results in immediate action"): one tap sends, no aiming first
  const t = targetAt(w);
  if (quickAction() || aimAt && t.kind === aimAt.t.kind && t.id != null && t.id === aimAt.t.id) { closeAim(); sendTo(t, w); return; }
  closeAim(); aimAt = { t, w };
  view.aim = { x: w.x, y: w.y, t0: now / 1000, color: aimColour(t.kind), fids: [...view.selected] };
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
  if (pts.size === 1) pan = { x: e.clientX, y: e.clientY, cx: view.cam.x, cy: view.cam.y, moved: false };
  if (pts.size === 1 && mode === 'teleport' && !g.rift && !g.over) {
    const s = tpSpotNow(), p = s && view.toScreen(s.x, s.y);   // a finger on the see-through station takes hold of it; elsewhere it moves the map
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < Math.max(TP_GRAB, 62 * view.cam.z)) { tpDrag = { dx: p.x - e.clientX, dy: p.y - e.clientY, x: e.clientX, y: e.clientY, moved: false }; pan = null; }
  } else if (pts.size === 1 && mode === 'teleport' && !g.over) {
    const at = { x: e.clientX, y: e.clientY };
    tpHold = { on: false, timer: setTimeout(() => { if (!tpHold) return; tpHold.on = true; const p = pts.values().next().value ?? at; tpPreview(view.toWorld(p.x, p.y)); }, TP_HOLD_MS) };
  } else if (pts.size === 1 && !mode && !g.over && !opening?.isOn && !watchView.isOn) {
    // held on the map: its coordinates, also with fleets picked, where a tap aims
    const p = pan; clearTimeout(placeHold);
    placeHold = setTimeout(() => { if (pan !== p || p.moved || mode) return; p.moved = true; const w = view.toWorld(p.x, p.y); overview.close(); closeAim(); closeRing(); closeBrk(); fightPage.close(); planetOpen(-1); placeCard.open(w.x, w.y); }, PLACE_HOLD_MS);
  } else if (tpHold) { clearTimeout(tpHold.timer); tpHold = null; view.tpPreview = null; }
  if (pts.size === 2) { tpDrag = null; if (!$('bring').hidden) foldBuild(); const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.cam.z }; pan = null; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (tpDrag) { tpDrag.moved ||= Math.hypot(e.clientX - tpDrag.x, e.clientY - tpDrag.y) > 6; if (tpDrag.moved) tpPlace(view.toWorld(e.clientX + tpDrag.dx, e.clientY + tpDrag.dy)); return; }
  if (tpHold?.on) { tpPreview(view.toWorld(e.clientX, e.clientY)); return; }   // the held spot follows the finger
  if (pinch && pts.size >= 2) {
    const [a, b] = [...pts.values()];
    view.cam.z = Math.max(view.minZ(), Math.min(MAX_Z, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
  } else if (pan) {
    const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
    if (Math.hypot(dx, dy) > 8) { pan.moved = true; if (tpHold) { clearTimeout(tpHold.timer); tpHold = null; } }
    if (pan.moved && !$('bring').hidden) foldBuild();
    if (pan.moved) { view.cam.x = pan.cx - (view.flip ?? 1) * dx / view.cam.z; view.cam.y = pan.cy - dy / view.cam.z; clampCam(); }
  }
});
const lift = (e) => {
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId); clearTimeout(placeHold);
  if (tpDrag) { tpDrag = null; if (!pts.size) { pan = null; pinch = null; } return; }
  if (tpHold) {
    const held = tpHold.on; clearTimeout(tpHold.timer); tpHold = null;
    if (held) { view.tpPreview = null; if (e.type === 'pointerup' && !g.over && mode === 'teleport') teleportAt(view.toWorld(e.clientX, e.clientY)); if (!pts.size) { pan = null; pinch = null; } return; }
  }
  if (pan && !pan.moved && e.type === 'pointerup' && !g.over && !swallowTap) tapMap(e.clientX, e.clientY);
  if (!pts.size) swallowTap = false;
  if (!pts.size) { pan = null; pinch = null; }
};
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const before = view.toWorld(e.clientX, e.clientY);
  view.cam.z = Math.max(view.minZ(), Math.min(MAX_Z, view.cam.z * Math.exp(-e.deltaY * 0.0015)));
  const after = view.toWorld(e.clientX, e.clientY);
  view.cam.x += before.x - after.x; view.cam.y += before.y - after.y;
  clampCam();
}, { passive: false });
function clampCam() {
  // Rift Breach: on the band (rift.js)
  if (g.rift) { const m = g.rift.map; view.cam.x = Math.max(-m.L / 2, Math.min(m.L / 2, view.cam.x)); view.cam.y = Math.max(-m.W / 2, Math.min(m.W / 2, view.cam.y)); return; }
  const r = Math.hypot(view.cam.x, view.cam.y), max = g.R;
  if (r > max) { view.cam.x *= max / r; view.cam.y *= max / r; }
}

// ---------- the setup: each fleet's type and flagship ----------
// Every row shows its fleet alive in a little tile (ships and flagship, hi-res);
// the fleet last touched flies big in the preview. The type pill cycles; the
// flagship pill opens a picker with all five flagships alive.
let setupFocus = 0, pickFor = null;
const tiles = [];   // { canvas, type(), flag(), big }
function tile(canvas, type, flag) { tiles.push({ canvas, type, flag }); return canvas; }
function buildSetup() {
  const box = $('setup');
  if (!box) return;
  box.replaceChildren();
  tiles.length = 0;
  for (const f of g.P(ME).fleets) {
    const row = document.createElement('div');
    row.className = 'srow';
    row.dataset.fid = f.id;
    row.innerHTML = `<canvas class="tile"></canvas><span class="no">${f.idx + 1}</span><button class="ty" title="Its ships: tap for the next type"></button><button class="fg" title="Its flagship: tap to pick one"></button>`;
    tile(row.querySelector('canvas'), () => f.type, () => f.flag);
    row.querySelector('canvas').addEventListener('click', () => { setupFocus = f.idx; updateSetup(); });
    row.querySelector('.ty').addEventListener('click', () => {
      setFleet(f, TYPE_IDS[(TYPE_IDS.indexOf(f.type) + 1) % TYPE_IDS.length], f.flag);
      setupFocus = f.idx; updateSetup();
    });
    row.querySelector('.fg').addEventListener('click', () => { setupFocus = f.idx; updateSetup(); openPick(f); });
    box.append(row);
  }
  buildFactions();
  tiles.push({ canvas: $('hero'), stage: true });
  // the flagship picker
  const grid = $('pickGrid');
  grid.replaceChildren();
  for (const id of FLAG_IDS) {
    const b = document.createElement('button');
    b.className = 'pick';
    b.dataset.flag = id;
    b.innerHTML = `<canvas></canvas><b style="color:${FLAG_COLOUR[id]}">${ti(id)} ${FLAGS[id].name}</b><span>${FLAGS[id].about}</span>`; dotIcons(b);
    tile(b.querySelector('canvas'), () => (pickFor ? pickFor.type : 'dart'), () => id).pick = true;
    b.addEventListener('click', () => {
      if (pickFor) setFleet(pickFor, pickFor.type, id);
      closePick();
    });
    grid.append(b);
  }
  updateSetup();
}
// ---------- your faction (docs/lms/start-screen.md; Phex: "faction selection and presented fleets") ----------
// All twelve by colour, three each; picking one picks its colour's side too. In Breach only the two that play.
function buildFactions() {
  if ($('factions').childElementCount) return;
  $('factions').append(...TEAMS.map((t) => {
    const isle = document.createElement('div'); isle.className = 'isle'; isle.dataset.team = t.id; isle.style.setProperty('--team', t.color);
    isle.innerHTML = `<b>${t.name}<i></i></b>`;
    for (const id of TEAM_FLEETS[t.id]) {
      const b = document.createElement('button'); b.className = 'fac'; b.dataset.team = t.id; b.dataset.fleet = id; b.setAttribute('role', 'radio'); b.title = `${FLEETS[id].name}: ${FLEET_ABOUT[id]}`;
      b.innerHTML = `<img alt="" src="lms/factions/${fleetPicture(t.id, id)}">${FLEETS[id].name}`;
      b.addEventListener('click', () => pickFaction(t.id, id));
      isle.append(b);
    }
    return isle;
  }));
}
function pickFaction(team, id) {
  shipPicks[team] = id; savePicks(localStorage, shipPicks);
  takeSide(g.mode, team);
  if (net) { if (g.P(ME).team !== team) net.team(team); else net.tellShips?.(); showShips(); return; }   // in a room: the server moves you
  if (g.P(ME).team !== team) newGame(seedNow, true, teamSize, g.mode);
  updateSetup(); updateTop(); updateSkills(); showLobby(true);
}
function showShips() {
  const team = g.P(ME).team, id = shipPicks[team], col = teamColor(team);
  for (const isle of $('factions').children) isle.hidden = g.mode === 'rift' && +isle.dataset.team > 1;
  for (const b of $('factions').querySelectorAll('.fac')) { const on = +b.dataset.team === team && b.dataset.fleet === id; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }
  $('stage').style.setProperty('--team', col);
  $('facName').textContent = `${FLEETS[id].name} · ${TEAMS[team].name}`;
  $('facAbout').textContent = FLEET_ABOUT[id];
}
// the stage: the mothership in the middle, your five fleets as they are picked flying round it, the last touched one ringed
function drawStage(x, w, h, t) {
  const p = g.P(ME), col = teamColor(p.team), fleet = myFleet(), cx = w / 2, cy = h * 0.42, R = Math.min(w * 0.17, h * 0.27);
  const at = p.fleets.map((f, i) => { const a = i / p.fleets.length * Math.PI * 2 - 0.9 + t * 0.07; return { f, a, x: cx + Math.cos(a) * w * 0.38, y: cy + Math.sin(a) * h * 0.27 }; }).sort((a, b) => a.y - b.y);
  const s = Math.max(5, Math.min(w, h) * 0.034);
  const one = ({ f, a, x: fx, y: fy }) => {
    const dir = Math.atan2(Math.cos(a) * h * 0.27, -Math.sin(a) * w * 0.38), c = Math.cos(dir), n = Math.sin(dir);
    if (f.idx === setupFocus) { x.fillStyle = MC.dot; for (let i = 0; i < 26; i++) { const b = i / 26 * Math.PI * 2 + t * 0.3; x.beginPath(); x.arc(fx + Math.cos(b) * s * 5.6, fy + Math.sin(b) * s * 4, 1.1, 0, 7); x.fill(); } }
    for (const [i, lx, ly] of [[0, -3.4, -2.3], [1, -3.4, 2.3], [2, 0.6, -2.9], [3, 0.6, 2.9]]) drawShipHD(x, fx + (lx * c - ly * n) * s, fy + (lx * n + ly * c) * s, s * 0.85, col, dir, f.type, t, i, null, fleet);
    drawFlagship(x, fx, fy, s, col, dir, f.flag, t, { fleet });
  };
  at.filter((e) => e.y < cy).forEach(one);
  if (fleetThere(p.team, fleet) || !shipArt.ready) drawMothership(x, cx, cy, R, t, col, { fleet, look: TEAM_LOOKS[p.team], hull: 1 });
  else { x.fillStyle = col; for (let i = 0; i < 3; i++) { x.globalAlpha = 0.35 + 0.6 * Math.max(0, Math.sin(t * 4 - i)); x.beginPath(); x.arc(cx + (i - 1) * 14, cy, 3.5, 0, 7); x.fill(); } x.globalAlpha = 1; }   // running dots while it loads
  at.filter((e) => e.y >= cy).forEach(one);
}
// one of the three on its tile in the Hangar: its mothership, or running dots while it loads
function drawShipTile(x, w, h, t, team, id) {
  const s = Math.min(w, h);
  if (fleetThere(team, id)) { drawMothership(x, w / 2, h / 2, s * 0.29, t, teamColor(team), { fleet: id }); return; }
  x.fillStyle = teamColor(team); for (let i = 0; i < 3; i++) { x.globalAlpha = 0.35 + 0.6 * Math.max(0, Math.sin(t * 4 - i)); x.beginPath(); x.arc(w / 2 + (i - 1) * 12, h / 2, 3, 0, 7); x.fill(); } x.globalAlpha = 1;
}
function openPick(f) {
  pickFor = f;
  $('pickTitle').textContent = `FLEET ${f.idx + 1} · FLAGSHIP`;
  for (const b of document.querySelectorAll('#pickGrid .pick')) b.classList.toggle('on', b.dataset.flag === f.flag);
  $('pick').hidden = false;
}
function closePick() { $('pick').hidden = true; pickFor = null; updateSetup(); }
$('pick').addEventListener('click', (e) => { if (e.target === $('pick')) closePick(); });
function updateSetup() {
  for (const f of g.P(ME).fleets) {
    const row = document.querySelector(`#setup .srow[data-fid="${f.id}"]`);
    if (!row) continue;
    row.querySelector('.ty').innerHTML = `${ti(f.type)}${TYPES[f.type].name}`; dotIcons(row.querySelector('.ty'));
    const fg = row.querySelector('.fg');
    fg.innerHTML = `${ti(f.flag)}${FLAGS[f.flag].name}`; dotIcons(fg);
    fg.style.color = FLAG_COLOUR[f.flag];
    row.classList.toggle('on', f.idx === setupFocus);
  }
  const f = g.P(ME).fleets[setupFocus];
  $('setupAbout').innerHTML = `<b>Fleet ${f.idx + 1}:</b> ${TYPES[f.type].about} <b>${ti(f.flag)} ${FLAGS[f.flag].name}:</b> ${FLAGS[f.flag].about}`; dotIcons($('setupAbout'));
  showShips(); updateSide();
}
// the tiles, drawn while the setup shows (every other frame: they are many dots)
let tileFrame = 0;
function drawTiles(t) {
  if ($('start').hidden || (tileFrame++ & 1)) return;
  const col = teamColor(g.P(ME).team), dpr = Math.min(2, window.devicePixelRatio || 1);
  for (const tl of tiles) {
    if (tl.pick && $('pick').hidden) continue;
    const c = tl.canvas, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) continue;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = '#05070f'; x.fillRect(0, 0, w, h);
    if (tl.stage) drawStage(x, w, h, t); else drawFleetPreview(x, w, h, t, tl.type(), tl.flag(), col, 7, myFleet());
  }
}

// ---------- how many a team (Phex: "player numbers per team choseable from 2 - 100 and the map size being adjusted accordingly") ----------
const sizesFor = () => (g.mode === 'rift' ? RIFT.sizes : isOffline() ? TEAM_PRESETS : NET_SIZES);
function showTeamSize() {
  const m = mapFor(teamSize);
  presets(sizesFor(), g.mode === 'rift' ? 2 : 4);
  for (const b of $('teamPresets').children) { const on = Number(b.dataset.n) === teamSize; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }
  if (g.mode === 'chill') { $('teamAbout').textContent = ''; return; }
  if (g.rift) {   // Rift Breach: two teams, this match's drawn map (↻ draws another)
    const rm = g.rift.map;
    $('teamAbout').textContent = `${teamSize * 2} motherships · ${rm.lanes} lanes · ${rm.anchors.length} anchors · ${Math.round(g.gameS / 60)} min`;
    return;
  }
  $('teamAbout').textContent = `${teamSize * 4} motherships · map ${(m.R * 2 / 1000).toFixed(1)}k across${m.s !== 1 ? ` (×${(m.s).toFixed(1)})` : ''} · ${Math.round(m.gameS / 60)} min`;
}
// the player picks (Phex: "nice player number bracket blibs", then "get rid of the slider and the 2"): more dots, bigger games
const TEAM_PRESETS = [4, 10, 25, 50, 100], NET_SIZES = TEAM_PRESETS.filter((n) => n < 100);   // online not 100: more motherships than the server takes
// the size picks of the mode: Battle's five, Rift Breach's three (two teams)
function presets(list, teams) {
  const box = $('teamPresets');
  if (box.dataset.list === list.join()) return;
  box.dataset.list = list.join(); box.replaceChildren();
  list.forEach((n, i) => {
    const b = document.createElement('button');
    b.className = 'pt-chip'; b.dataset.n = String(n); b.title = `${n} a team, ${n * teams} motherships`;
    b.innerHTML = `<span class="blips">${'<i></i>'.repeat(2 * (i + 1))}</span>${n}`;
    b.setAttribute('role', 'radio');
    b.addEventListener('click', () => setTeamSize(n));
    box.appendChild(b);
  });
}
// Rift Breach: another drawn map (a new seed), the same picks
$('riftNew')?.addEventListener('click', () => {
  newGame((Math.random() * 1e9) | 0, true, teamSize, 'rift');
  updateSetup(); updateTop(); updateSkills(); showTeamSize();
  view.fit();
});
// the games' tabs
for (const b of $('modePicks').children) b.addEventListener('click', () => { if (!net) setGameMode(b.dataset.mode); showTab('setup'); });
function setGameMode(gm) {
  if (gm === g.mode) return;
  newGame(seedNow, true, gm === 'rift' ? riftTeam : gm === 'battle' && !isOffline() && !NET_SIZES.includes(battleSize) ? PLAY_TEAM : battleSize, gm);
  updateSetup(); updateTop(); updateSkills(); showLobby(true);
}
function setTeamSize(n) {
  n = Math.max(RULES.minTeam, Math.min(RULES.maxTeam, Math.round(n)));
  if (n === teamSize) { showTeamSize(); return; }
  newGame(seedNow, true, n);
  updateSetup(); updateTop(); updateSkills();
  showTeamSize();
}

// ---------- the camera: your station, the last ask ----------
// 🏗: what you and your team built here (built-view.js; Phex: "plan an overview of built things in galaxy")
const builtView = createBuiltView({ before: $('hud'), game: () => g, me: () => ME, onClose: () => builtToggle(false), gl: () => q.get('gl') !== '0', isHome: () => galaxy != null && galView != null && galHere >= 0 && galHere === galView.home,
  sysName: () => (galaxy && galHere >= 0 ? galaxy.systems[galHere]?.name : ''),
  onAct(act, s) {   // the page's keys are rules commands (online they go to the server)
    if (act === 'arm') { hint(':takedown: Tap again to take it down', 3000); return null; }
    const r = g[act](ME, s.id);
    if (!r?.ok) { hint(r?.why ?? 'not now', 2400); return r; }
    const sum = (o) => Object.entries(o ?? {}).map(([k, n]) => `${n} ${k}`).join(', ');
    hint(act === 'repair' ? `:repair: Mending: ${sum(r.cost)}` : act === 'defend' ? `:defend: ${r.sent ?? ''} on their way` : act === 'upgrade' ? `:upgrade: Level ${r.lv}: a convoy brings ${sum(r.cost)}` : `:takedown: Taken down: +${sum(r.back)}`, 2400);
    return r;
  },
  // online in the galaxy (step 3): the bar opens the sheet of your team's systems, from the server
  online: () => !!net?.gal && typeof conn?.built === 'function', ask: (sys) => conn?.built?.(sys), galaxy: () => galaxy, here: () => (net?.gal ? net.sys : galHere),
  onJump(sys) { builtToggle(false); galVisit(galaxy?.systems[sys]); },
  // 👁 Watch (step 4): the server sends that system's game, net.js keeps a copy following it
  onWatch(sys, s) { if (!conn?.watch) return; watchWant = { sys, x: s?.x ?? 0, y: s?.y ?? 0 }; conn.watch(sys); },
  onLook(x, y) { builtToggle(false); view.cam.x = x; view.cam.y = y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100); clampCam(); } });
// the planet card: Fight the guard and Mine send your fleets at home (rules commands, like a send)
let planetT = 0;
planetCard = createPlanetCard({ before: $('hud'), game: () => g, me: () => ME, onClose: () => { view.planet = -1; }, onShare: (x, y) => sharePlace({ sys: hereSys(), x, y }), onAct(act, k, kind) {
  if (act === 'up') {   // a planet upgrade (planets.md): build it, or raise it a level; the team bank pays (Phex)
    const s = g.structs.find((q) => q.kind === kind && q.on === k), q = g.sys.at(k), name = STRUCT[kind].name;
    const r = s ? g.upgrade(ME, s.id) : g.build(ME, kind, q.x, q.y);
    hint(r.ok ? `:build: ${name}${s ? `: level ${r.lv}` : ''}: a convoy is on its way` : `${name}: ${r.why}`, 2600);
    return r;
  }
  if (act === 'network') {   // the team bank pays (Phex); a convoy brings it, it must land before the guard wakes
    const q = g.sys.at(k), r = g.build(ME, 'network', q.x, q.y);
    hint(r.ok ? ':build: Suppression network: a convoy is on its way, it must land before the guard wakes' : `Suppression network: ${r.why}`, 3000);
    return r;
  }
  const ids = g.fleets.filter((f) => f.owner === ME && f.state === 'home' && f.ships > 0).map((f) => f.id);
  const m = g.monsters.find((q) => q.on === k && q.alive), dep = (g.deposits ?? []).filter((d) => d.on === k && d.amt > 0).sort((a, b) => b.amt - a.amt)[0];
  const t = act === 'fight' ? (m && { kind: 'monster', id: m.id }) : (dep && { kind: 'deposit', id: dep.id });
  const r = !ids.length ? { ok: false, why: 'no fleet at home' } : !t ? { ok: false, why: act === 'fight' ? 'no guard to fight' : 'nothing to mine' } : g.send(ME, ids, t);
  hint(r.ok ? `${r.sent} fleet${r.sent > 1 ? 's' : ''} ${WORD[t.kind]}` : r.why, 2400);
  if (r.ok) updateSide();
  return r;
} });
let galVisit = () => {};   // the galaxy's Visit / Jump, set where the galaxy map is made
let watchWant = null;
const watchView = createWatchView({ before: $('hud'), onClose: () => watchStop(), gl: () => q.get('gl') !== '0' });
function watchStop() { conn?.unwatch?.(); watchView.stop(); watchWant = null; }
function watchGot(w) {   // net.js onWatch: a watched game arrived (or ended: null)
  if (!w) { watchView.stop(); return; }
  if (watchWant?.sys !== w.sys) return;
  builtToggle(false);
  watchView.start(w, { name: galaxy?.systems[w.sys]?.name ?? '', team: g.P(ME).team, x: watchWant.x, y: watchWant.y });
  watchPlace();
}
function watchPlace() {   // the bar under the avatar and the minimap
  if (!watchView.isOn) return;
  const av = $('avatar').getBoundingClientRect(), mm = $('minimap').getBoundingClientRect();
  watchView.place({ left: insets().left, top: Math.round(Math.max(av.bottom, mm.bottom, $('gauges').getBoundingClientRect().bottom, $('cam-help').getBoundingClientRect().bottom + 12) + 10), right: insets().right });
}
addEventListener('resize', watchPlace);
// a fight's centre on the map (view.js drawFightMarks): its ring and the fight in 3D (fight-page.js, docs/lms/battles.md)
const fightPage = createFightPage({ before: $('hud'), ring: $('bfring'), game: () => g, me: () => ME, picked: () => g.P(ME).fleets.filter((f) => view.selected.has(f.id)), fleetOf: (pid) => fleetOf(pid), name: (pid) => (pid === ME ? 'You' : g.P(pid).name), hint, sent: () => updateSide(), items: fightItems });
const markAt = (sx, sy) => view.fightMarks.find((m) => Math.hypot(m.x - sx, m.y - sy) < FIGHT_TAP) ?? null;
function fightTap(sx, sy) {   // true: the tap was on a fight's centre
  const m = markAt(sx, sy); if (!m) return false;
  closeRing(); closeBrk(); closeAim(); if (planetCard?.isOpen) planetOpen(-1); fightPage.open(m.key); return true;
}
// ---------- coordinates (places.js, docs/lms/coordinates.md) ----------
const inGalaxy = () => !!galView && g.mode === 'chill' && (net ? !!net.gal : galHere >= 0);
const hereSys = () => (inGalaxy() ? (net ? net.sys : galHere) : null);
const sysInfo = (sys) => (inGalaxy() ? { code: galView.codes[sys], name: galView.nameFor(sys) } : {});
const numbered = (s) => `${s.name} ${galView.codes[s.id]}`;   // a system in a sentence: its name and its number
const placeOf = (p) => ({ ...(p.sys === null ? {} : sysInfo(p.sys)), x: p.x ?? undefined, y: p.y ?? undefined });
let goNext = null;   // a place in another system: shown when you get there
function sharePlace(p) {   // into the text you are writing; the name comes back where it is read, for who knows the system
  if (!chat.put(shortText(placeOf(p)))) hint('Your text is full', 2000);
}
const copyPlace = (p) => copyText(longText(placeOf(p)));
async function copyText(text) {
  let say = 'Copied', ms = 1400;
  try { await navigator.clipboard.writeText(text); } catch { say = text; ms = 5000; }
  if (peopleView.isOpen) peopleView.say(say); else hint(say, ms);   // the page lies over the hint
}
function showSpot(p) {
  if (galView?.isOpen) galCloseFn();
  if (watchView.isOn) watchStop();
  if (p.x === null) return;
  planetOpen(-1); closeRing(); closeBrk(); fightPage.close();
  view.cam.x = p.x; view.cam.y = p.y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100); clampCam();
  placeCard.open(p.x, p.y);
}
function goPlace(p) {
  const here = hereSys();
  if (p.sys !== null && here === null) { hint('That is in the galaxy: play Chill to go there', 2600); return; }
  if (p.sys === null || p.sys === here) { if (p.x === null) hint('You are in this system', 1800); showSpot(p); return; }
  goNext = p.x === null ? null : p;   // another system: the galaxy map on it, Jump goes there
  placeCard.close(); if (!galView.isOpen) galShowFn();
  galView.look(p.sys, Math.max(galView.cam.z, 6)); galView.pick(p.sys);
  hint(`:teleport: Jump takes you to ${longText(sysInfo(p.sys))}`, 3000);
}
function arrived() { const p = goNext; goNext = null; if (p && p.sys === hereSys()) showSpot(p); }
const placeCard = createPlaceCard({ before: $('bfring'), view: () => view, here: hereSys, info: sysInfo, kept: createKept('lms.places', KEEPS ? localStorage : null), onShare: sharePlace, onCopy: copyPlace, onGo: goPlace, onMail: (p) => peopleView.write({ text: shortText(placeOf(p)) }) });
function builtToggle(on = !builtView.isOpen) {
  if (on && galView?.isOpen) $('cam-galaxy')?.click();
  if (on && watchView.isOn) { watchStop(); on = false; }   // 🏗 while watching: back to your own system
  if (on && wingView.isOpen) wingView.close();
  if (on && mercView.isOpen) mercView.close();
  if (on) builtView.open(); else builtView.close();
  $('cam-built').classList.toggle('on', on); $('cam-built').setAttribute('aria-pressed', String(on));
}
$('cam-built').addEventListener('click', () => builtToggle());
// your Wing (wing-view.js, docs/lms/wings.md; Phex: "i want a clan concept. calling them wings"): from the Wing disc
// on your frame's ring, in the galaxy online
// the People page (docs/lms/people.md): your number for others and the recovery code, also from the start screen
const peopleView = createPeopleView({ before: $('hud'), dress: translate.dress, send: (m) => (conn ? (m.t === 'me' ? conn.me() : m.t === 'code' ? conn.newCode() : m.t === 'people' ? conn.people(m) : m.t === 'mail' ? conn.mail(m) : m.t === 'groups' ? conn.groups(m) : m.t === 'calendar' ? conn.calendar(m) : m.t === 'erase' ? conn.erase() : m.t === 'google' ? conn.google(m) : m.t === 'others' ? conn.others() : conn.recover(m.code)) : false), onCopy: copyText, onGoogle: openSignIn, players: () => conn?.players?.() ?? [], onPlay: (id) => { if (!conn?.play(id)) peopleView.say('That player is not on this phone any more'); }, onForget: (id) => conn?.forget(id),
  here: () => { const c = view?.cam; return c ? shortText(placeOf({ sys: hereSys(), x: c.x, y: c.y })) : ''; }, onAerie: () => { const s = galaxy?.aeries?.[g?.P(ME)?.team]; if (s != null) goPlace({ sys: s, x: null, y: null }); },
  pills: (node) => chat.pills(node), leads: () => ['founder', 'steward'].includes(net?.wingState?.mine?.role),
  sysText: (sys) => (galaxy ? sysInfo(sys).name ? numbered(galaxy.systems[sys]) : sysInfo(sys).code : ''), onGo: (sys) => goPlace({ sys, x: null, y: null }), colorOf: (team) => (team === null || team === undefined ? '' : teamColor(team)) });
const wingView = createWingView({ before: $('hud'), send: (m) => conn?.wing?.(m), onHall: (mine) => hallOpen(mine), onCommander: (x) => card.open({ name: x.name, cmd: x.cmd, color: teamColor(g?.P(ME)?.team ?? 1), who: x.me ? null : x.who }), onWho: (x) => peopleView.person(x.who, x.name), onHangar: () => { wingView.close(); hangarView.open(looks); },
  onGive: (n) => { if (net?.sys == null) { hint('Wings live in the galaxy online', 3000); return; } const r = g?.giveWing?.(ME, n); if (r && !r.ok) hint(r.why, 3000); } });   // the Wing bank (step 3b): a logged command, online only
// the hall editor (docs/lms/wings.md step 2): until halls stand in the galaxy (step 3) a built hall is kept on the phone
const HALL_KEY = 'lms.hall';
const hallKept = () => { try { const v = localStorage.getItem(HALL_KEY); return v ? unpackRecipe(v) : null; } catch { return null; } };
const hallView = createHallView({ before: $('hud'), onHangar: () => { hallView.close(); hangarView.open(looks); },
  wing: () => { const m = wingView.state?.mine; return m ? { name: m.name, tag: m.tag, crest: m.crest, level: m.level, members: m.n, on: m.n } : null; },
  // online the Wing's hall is kept by the server (step 3): it stands on its place, or in your own-hall system
  onBuild(r) { const m = wingView.state?.mine;
    if (net?.sys != null && m) { const c = costOf(m.hall ? unpackRecipe(m.hall) : null, r);
      if (m.building) return { ok: false, why: 'The hall is being built: wait for it' };
      if (c.ore > (m.bank ?? 0)) return { ok: false, why: `The Wing bank has ${m.bank ?? 0} ore: this needs ${c.ore}` };   // step 3b: the Wing bank pays
      conn?.wing?.({ do: 'hall', recipe: packRecipe(r), owned: wingLooks(looks) }); return { ok: true }; }
    try { localStorage.setItem(HALL_KEY, packRecipe(r)); } catch {} return { ok: true }; } });
// online: treasures are analysed only at your own Wing's hall, your mothership at its heart (Phex: "motherships have to
// teleport there to analyse them")
function analyseWhy() {
  if (net?.sys == null) return null;
  const mine = wingView.state?.mine, p = g?.P(ME);
  if (!mine) return 'Join a Wing: treasures open at its hall';
  if (!mine.hall) return 'Your Wing has no hall yet';
  if (net.hall?.id !== mine.id) return 'Go to your Wing\'s hall to analyse';
  if (!p || !nearHall(g, p.x, p.y)) return 'Fly your mothership to the hall\'s heart';
  return null;
}
// the looks out of treasures (treasure.js, docs/lms/wings.md step 4): kept on the phone until the server keeps them (4b)
const LOOKS_KEY = 'lms.looks';
let looks = (() => { try { return cleanCollection(JSON.parse(localStorage.getItem(LOOKS_KEY))); } catch { return newCollection(); } })();
let myDeco = decoOf(looks);
const looksSaved = () => { myDeco = decoOf(looks); try { localStorage.setItem(LOOKS_KEY, JSON.stringify(looks)); } catch {} };
// online (step 4b) the server keeps them: a change goes to it, its answer (onLooks) is what counts; kept on the phone too
const online = () => net?.sys != null;
const hangarView = createHangarView({ before: $('hud'), team: () => teamColor(g?.P(ME)?.team ?? 1), onChange: looksSaved,
  onWear: (slot, id) => { if (online()) conn?.treasure?.({ do: 'wear', slot, id }); }, onBuy: (id) => { if (online()) conn?.treasure?.({ do: 'buy', id }); },
  ships: { team: () => g?.P(ME)?.team ?? 1, get: myFleet, set: fleetSet, draw: drawShipTile },
  commander: { get: () => commander, set: commanderSet, picture: commanderPicture, crest: () => commander.crest } });
// your commander (commander.js, docs/gear.md): on this phone; with "In my frame" on, they are your frame's picture,
// and online others see them: by your name on the map, in the Wing page, large on a tap (commander-card.js)
let commander = loadCommander(localStorage), cmdTimer = 0, cmdSent = '';
function commanderTell(now = false) {   // to the server, once the taps have settled
  clearTimeout(cmdTimer);
  cmdTimer = setTimeout(() => { if (!online() || !commander.who) return; const m = packCommander(commander), s = JSON.stringify(m); if (s === cmdSent) return; cmdSent = s; conn?.commander?.(m); }, now ? 0 : 600);
}
function commanderSet(c) { commander = c; saveCommander(localStorage, c); commanderTell(); }
const card = createCommanderCard({ before: $('hud'), onWho: (who, name) => peopleView.person(who, name) });
const facePics = new Map();   // who -> their small picture, loaded when someone here shows them
function faceOf(pid) {
  const cmd = net?.cmds?.get(pid); if (!cmd) return null;
  let img = facePics.get(cmd.who); if (!img) { img = new Image(); img.src = portraitOf(cmd.who); facePics.set(cmd.who, img); }
  return img.complete && img.naturalWidth ? { img, color: SCHEMES[cmd.scheme]?.glow ?? teamColor(g.P(pid).team) } : null;
}
function commanderPicture(cv) {
  try { if (cv) localStorage.setItem(COMMANDER_PIC, cv.toDataURL('image/jpeg', 0.86)); else localStorage.removeItem(COMMANDER_PIC); } catch { hint('This phone would not keep the picture', 2400); }
  showAvatar();
}
const commanderOff = () => { commanderSet({ ...commander, picture: false }); try { localStorage.removeItem(COMMANDER_PIC); } catch { /* private mode */ } };
// the Aerie's board (aerie-view.js, wings.md step 5): events to join, the teleporter to your Wing's hall; in your own Aerie
const myHall = () => {   // where the teleporter goes: your Wing's place, else your own-hall system (it shows your hall there)
  const m = wingView.state?.mine, team = g?.P(ME)?.team; if (!m?.hall || !galaxy || team == null) return null;
  const at = (net?.halls ?? []).find(([, tag]) => tag === m.tag); return at ? at[0] : galaxy.owns?.[team] ?? null;
};
// Brawl, from the board: you are your commander, with the pieces you own
const brawlDoor = createBrawlDoor({ me: () => (commander.who ? { who: commander.who, outfit: owned(commander.who, outfitFor(commander, commander.who), (p) => (p === 'banner' ? !!commander.crest : ownsGear(looks, p))) } : {}) });
const simDoor = createSimDoor({ me: () => ({ team: g.P(ME).team, ships: myFleet() }) });   // the battle simulator, from the board too
const insideDoor = createInsideDoor({ onClose: () => { delete document.body.dataset.inside; }, onBusy: (on) => { document.body.dataset.inside = on ? 'busy' : ''; } });   // your mothership's rooms, from the left side, in Chill
// your ship's level (levels.js): earned in Chill, shown on your frame's corner there; a battle has none of its own
const ship = createShipLevel({ el: $('avLevel'), onRise: ({ level, opens }) => hint(opens ? `Ship level ${level}: the ${opens} opens. Tap Station, then Inside` : `Ship level ${level}`, 5000) });
let shipAt = 0;
function shipShow() {
  const on = g.mode === 'chill' && !!g.P(ME) && !g.P(ME).away; $('avLevel').hidden = !on;
  const n = on ? ship.seen(g.P(ME).xp ?? 0, !!net) : ship.news(!!net); insideDoor.tell(n); return n;
}
// Station and Inside are one key (Phex: "the inside could be simply a toggle when the mothership is focused and centered"):
// while your mothership is in the middle of the screen, and not tiny, it opens the rooms; else it takes you there
let galHomeFn = () => {}, insideAt = 0;   // when it turned into Inside: a double tap on Station doesn't go in
function insideShow() {
  if (galView?.isOpen) { galHomeFn(); return; }
  const me = g.P(ME), b = $('cam-inside'), h = $('cam-home'), was = !b.hidden, { W, H } = view.size, c = view.cam;
  const on = g.mode === 'chill' && !!me && !me.away && !fightPage.isOpen && !watchView.isOn && c.z >= Math.min(W, H) / 2200 && Math.hypot(c.x - me.x, c.y - me.y) * c.z < (was ? 72 : 36);
  if (on === was) return;
  const held = document.activeElement === (was ? b : h);
  b.hidden = !on; h.hidden = on; if (on) insideAt = performance.now();
  if (held) (on ? b : h).focus({ preventScroll: true });
}
function goInside() { insideDoor.tell(shipShow()); insideDoor.open(); document.body.dataset.inside = ''; }
$('cam-out').addEventListener('click', () => insideDoor.close());
function toMap() { if (fightPage.isOpen) fightPage.leave(); if (watchView.isOn) watchStop(); }   // the Compass works in every view: first out of a fight in 3D or a watched system
const storyDoor = createStoryDoor();   // our films (docs/opening-film.md): the opening at every start, one before the first fight against players
const storyAsks = !TEST || q.has('story');
const openingComes = () => storyAsks && !q.has('clock') && !window.__clock && !$('start').hidden && !net && tabNow !== 'news' && !['match', 'rift', 'chill', 'galaxy', 'room'].some((k) => q.has(k)) && storyDoor.comes();
function showAlways() { const b = $('storyAlways'), on = storyDoor.always; b.ariaChecked = String(on); b.firstElementChild.classList.toggle('on', on); }
const aerieView = createAerieView({ before: $('hud'), onBrawl: () => brawlDoor.open(), onSim: () => simDoor.open(), send: (m) => conn?.board?.(m),
  hallName: () => { const s = myHall(); return s == null ? '' : galaxy.systems[s].hall != null ? `[${wingView.state.mine.tag}] · place ${galaxy.systems[s].hall}` : `[${wingView.state.mine.tag}] · your hall`; },
  onTeleport: () => { const s = myHall(); if (s == null) return; const r = g.jump(ME, s); if (!r.ok) { aerieView.say(r.why); return; } aerieView.close(); hint('Teleporting to your Wing\'s hall…', 3000); } });
function placesShow() {   // the places at the bottom that not every game has
  $('meWing').hidden = !(net?.sys != null && typeof net?.wing === 'function');   // Wings live in the galaxy online
  $('meMerc').hidden = !g?.merc;   // mercs: chill worlds
}
function aerieShow() { const b = $('cam-aerie'); b.hidden = !(net?.sys != null && g?.dock != null && g.dock === g.P(ME)?.team); if (b.hidden && aerieView.isOpen) aerieView.close(); }
$('cam-aerie').addEventListener('click', () => { if (aerieView.isOpen) { aerieView.close(); return; } if (wingView.isOpen) wingView.close(); if (mercView.isOpen) mercView.close(); aerieView.open(); aerieWhere(); });
// the pages from your frame and the Aerie's board open full screen, over the HUD (Phex: "such menus please full
// screen"); each has its title and its ✕ at the top
const FULL = () => insets();   // 8 px from the edges, clear of the camera hole
function aerieWhere() { aerieView.place(FULL()); }
addEventListener('resize', () => aerieView.isOpen && aerieWhere());
let analysed = null;   // the server's answer to an analysis: resolves hall-view's promise
function looksGot(m) {
  if (m.start) {   // who you are: this phone says it; one that knows nobody yet takes what the server has
    cmdSent = ''; const c = m.commander;
    if (!commander.who && c) { commander = cleanCommander({ who: c.who, picture: c.show, outfits: { [c.who]: c }, crest: commander.crest }); saveCommander(localStorage, commander); showAvatar(); if (hangarView.isOpen) hangarView.commander.refresh(); }
    else commanderTell(true);
  }
  if (m.won) hint(`${GEAR[OWN[m.won].piece].name} is yours: a piece only for ${nameOf(OWN[m.won].who)}`, 5000);
  // the first start online: a server with no looks of yours takes the ones this phone kept (step 4a) once
  if (m.start && (!m.looks || (!Object.keys(m.looks.owned ?? {}).length && !m.looks.dust)) && (Object.keys(looks.owned).length || looks.dust)) { conn?.treasure?.({ do: 'adopt', looks }); return; }
  if (!m.looks) return;
  looks = cleanCollection(m.looks); looksSaved();
  if (hangarView.isOpen) hangarView.open(looks);
  hallView.setOwned?.(wingLooks(looks));
}
// your treasures by monster: in a chill game your own; the ?hall preview gets three to try (choice)
const treasuresOf = (preview) => (preview ? { kraken: 1, watcher: 1, wyrm: 1 } : g?.mode === 'chill' ? { ...(g.P(ME)?.found ?? {}) } : {});
function hallOpen(mine = null) {
  if (wingView.isOpen) wingView.close();
  const preview = !mine, tr = treasuresOf(preview);
  const analysing = { owned: wingLooks(looks), treasures: tr, speed: Number(q.get('analyse')) || 1,
    onAnalyse: (kind) => { const why = !preview && analyseWhy(); if (why) return { why };
      if (!preview && online()) return new Promise((done) => { analysed = done; conn?.treasure?.({ do: 'analyse', kind }); });   // online the server draws it (step 4b)
      return rollLoot(Math.random, kind); },
    onTake(kind, id) { if (!preview && online()) { conn?.treasure?.({ do: 'take' }); return; }   // the server spends it and sends the looks
      if (!preview && g?.mode === 'chill') { const p = g.P(ME); if (p.found[kind] > 0) { p.found[kind]--; p.treasures = Math.max(0, p.treasures - 1); } } takeLoot(looks, id); looksSaved(); hallView.setOwned?.(wingLooks(looks)); } };
  // with a Wing: its tier and level; without (?hall): a preview of every tier with every trophy to try (choice)
  const builtNow = mine?.hall && net?.sys != null ? unpackRecipe(mine.hall) : hallKept();
  hallView.open(mine ? { built: builtNow, tier: Math.max(1, mine.tier || 1), level: mine.level, earned: mine.earned ?? [], ...analysing } : { built: hallKept(), tier: 4, preview: true, earned: ['banner', 'banner', 'wreck', 'wreck', 'shard', 'vault'], ...analysing });
}
function wingGot(st) {
  const crest = st.mine?.crest ?? null;   // the banner carries it, also when you play offline later
  if (JSON.stringify(crest) !== JSON.stringify(commander.crest)) { commander = { ...commander, crest }; saveCommander(localStorage, commander); if (hangarView.isOpen) hangarView.commander.refresh(); }
  wingView.take(st); chat.wing(!!(net?.sys != null && st.mine)); }
function wingPlace() {
  if (!wingView.isOpen) return;
  wingView.place(FULL());
}
addEventListener('resize', wingPlace);
// mercs (docs/lms/mercs.md): your rented crews, a mission each; the page in the map's place, like the Wing page
// what a mission goes for, from where you are (choice: no picking on the map yet: the nearest or your own)
function mercTarget(mission) {
  const G = g, p = G?.P(ME);
  if (!G?.merc || !p) return { why: 'only in a chill world' };
  if (G.war?.zone) return { why: 'mercs stay out of battle zones and the core' };
  const mine = G.fleets.find((f) => f.owner === ME && f.state === 'monster' && G.M(f.mon)?.alive);
  if (mission === 'hunt') {
    if (mine) return { target: { kind: 'monster', id: mine.mon } };
    const mo = G.monsters.filter((m) => m.alive).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return mo ? { target: { kind: 'monster', id: mo.id } } : { why: 'no monster here now' };
  }
  if (mission === 'guard') {
    const st = (G.structs ?? []).find((s) => s.kind === 'station' && s.team === p.team && s.built);
    return { target: st ? { kind: 'struct', id: st.id } : { kind: 'point', x: p.x, y: p.y } };
  }
  if (mission === 'escort') return { target: { kind: 'me' } };
  if (mission === 'raid') return G.pirates?.length ? { target: null } : { why: 'no raid here now' };
  if (mission === 'aid') return mine || G.battles.some((b) => b.ms === ME) ? { target: null } : { why: 'you are in no fight' };
  return { why: 'no such mission' };
}
// the Merc dock's six captains of the day, the same for the whole team (choice: the galaxy's seed and the team pick them)
const mercRoster = () => rosterOf((galaxy?.seed ?? 1) * 4 + (g?.P(ME)?.team ?? 0), Math.floor(Date.now() / 86400000));
const mercView = createMercView({ before: $('hud'), game: () => g, me: () => ME, targetFor: mercTarget, hint, roster: mercRoster,
  wingLevel: () => net?.wingState?.mine?.level ?? 0, colour: () => TEAMS[g?.P(ME)?.team ?? 0].color, goDock: () => goDock() });
// the Mercs page's hot link (Phex: "mercs menu should get a hot link to the place"): in your Aerie the camera flies
// to its station and the page turns to the Dock tab; elsewhere you jump to your Aerie (the galaxy's Visit / Jump)
// and, once there, the same
let dockNext = false;
function dockHere() {
  if (!g?.station || g.dock == null || g.dock !== g.P(ME)?.team) return false;
  dockNext = false; view.resize(); view.cam.x = g.station.x; view.cam.y = g.station.y; view.cam.z = Math.min(view.size.W, view.size.H) / 1400;
  mercToggle(true, 'dock'); return true;
}
function goDock() {
  if (dockHere()) return;
  const team = g?.P(ME)?.team, s = galaxy?.systems.find((x) => x.aerie === team);
  if (!s) { hint('Your Aerie is in the galaxy: the Merc dock is one lane south of your home', 3000); return; }
  mercView.close(); dockNext = true; galVisit(s);
  setTimeout(() => { if (dockNext && !dockHere()) setTimeout(() => { if (dockNext) dockHere(); }, 1500); }, 300);   // online the server moves you a moment later (galaxyIn)
}
function mercPlace() {
  if (!mercView.isOpen) return;
  mercView.place(FULL());
}
addEventListener('resize', mercPlace);
function mercToggle(on = !mercView.isOpen, tab) {
  if (on) { if (builtView.isOpen) builtToggle(false); if (wingView.isOpen) wingView.close(); if (galView?.isOpen) $('cam-galaxy')?.click(); mercView.open(tab); mercPlace(); } else mercView.close();
}
function wingToggle(on = !wingView.isOpen) {
  if (on) { if (builtView.isOpen) builtToggle(false); if (mercView.isOpen) mercView.close(); if (galView?.isOpen) $('cam-galaxy')?.click(); wingView.open(); wingPlace(); } else wingView.close();
}
// ✉: the mail, the friends and you (people-view.js); a dot while there is something unread
function mailShow() { const b = $('cam-mail'), n = peopleView.unread + peopleView.asks + peopleView.events; b.hidden = !net; b.classList.toggle('new', n > 0); b.title = n ? `Mail, events and friends: ${n} new` : 'Mail, events and friends'; placeCard.mail(!!net);
  const c = peopleView.groupsNew; $('chatGroups').hidden = !net; $('chatGroups').querySelector('b').textContent = c ? Math.min(99, c) : ''; translateShow(); }
$('chatGroups').addEventListener('click', () => { chat.toggle(false); peopleView.openGroups(); });
$('cam-mail').addEventListener('click', () => peopleView.open(peopleView.unread ? 'mail' : peopleView.asks ? 'friends' : peopleView.events ? 'events' : 'mail'));
$('cam-home').addEventListener('click', () => { toMap(); focusHome(); insideShow(); });   // no "Your mothership" pop-up: the camera flying there says it (Phex: "useless")
// 🎯: the team's newest ask; tapped again soon, the one before it, and so on
// (one per mothership, the last minute's), so it does not land on the same one every time
let camAsk = { list: [], i: 0, t: 0 };
$('cam-target').addEventListener('click', () => {
  const mine = g.P(ME).team, now = performance.now(), newest = g.helps.at(-1)?.id;
  if (now - camAsk.t > 4000 || !camAsk.list.length || camAsk.newest !== newest) {
    const seen = new Set(), list = [];
    for (const h of [...g.helps].reverse()) {
      if (h.team !== mine || g.T - h.T > 60 || seen.has(h.from)) continue;
      seen.add(h.from); list.push(h);
    }
    camAsk = { list, i: 0, t: now, newest };
  } else camAsk = { ...camAsk, i: (camAsk.i + 1) % camAsk.list.length, t: now };
  const h = camAsk.list[camAsk.i];
  if (!h) { hint('No attack or defense ask in the last minute'); return; }
  view.cam.x = h.x; view.cam.y = h.y;
  view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1400);
  const who = g.P(h.from);
  hint(`${h.from === ME ? 'Your' : `${who.name}'s`} ${h.kind === 'defend' ? 'defense' : 'attack'} ask${camAsk.list.length > 1 ? ` · ${camAsk.i + 1}/${camAsk.list.length}, tap again for the next` : ''}`, 2000);
});

// ---------- the screen's edge: alarm and lava ----------
// (Phex: "when the own mothership is attacked the screen needs a lighting effect
// border flashing red", "after the mothership got destroyed a lava border effect
// stays permanent") A frame of dots round the screen, brightest at the edge:
// red and flashing while your mothership is under attack, slow molten lava
// (coral, amber, rose) from the moment it is destroyed to the end of the game.
const edge = $('edge'), ectx = edge.getContext('2d');
let alarmA = 0, lavaA = 0;
const edgeState = () => ({ alarm: alarmA, lava: lavaA });
function drawEdge(dt, t) {
  const me = g.P(ME);
  const attacked = !!me && g.msUnderAttack(ME), down = !!me && me.defeated;
  alarmA += ((attacked ? 1 : 0) - alarmA) * Math.min(1, dt * 6);
  lavaA += ((down ? 1 : 0) - lavaA) * Math.min(1, dt * 1.5);
  if (alarmA < 0.01) alarmA = 0;
  if (lavaA < 0.01) lavaA = 0;
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (edge.width !== Math.round(W * dpr) || edge.height !== Math.round(H * dpr)) { edge.width = Math.round(W * dpr); edge.height = Math.round(H * dpr); }
  const c = ectx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  if (!alarmA && !lavaA) { edge.hidden = true; return; }
  edge.hidden = false;
  const SP = 9, ROWS = 4;
  // walks the frame: rows of dots from the edge inwards, k = 0 at the edge
  const ring = (fn) => {
    for (let k = 0; k < ROWS; k++) {
      const m = 4 + k * SP;
      for (let x = m; x <= W - m; x += SP) { fn(x, m, k, x / W); fn(x, H - m, k, 2 - x / W); }
      for (let y = m + SP; y <= H - m - SP; y += SP) { fn(m, y, k, 3 + y / H); fn(W - m, y, k, 5 - y / H); }
    }
  };
  if (lavaA) {
    const LAVA = [MC['mood-rose'], MC['mood-coral'], MC['mood-amber']];
    c.shadowBlur = 8; 
    ring((x, y, k, u) => {
      // molten: slow waves along the frame pick the colour and how deep the lava reaches
      const w = Math.sin(u * 9 + t * 0.9) * 0.5 + Math.sin(u * 23 - t * 1.7) * 0.3 + Math.sin(x * 0.05 + y * 0.04 + t * 0.6) * 0.2;
      const reach = 1.6 + w * 1.4;
      if (k > reach) return;
      const col = LAVA[Math.max(0, Math.min(2, Math.round(1 + w * 1.6 - k * 0.3)))];
      const a = lavaA * (1 - k / (reach + 1)) * (0.75 + 0.25 * Math.sin(t * 3 + u * 40));
      c.globalAlpha = Math.max(0, a); c.fillStyle = col; c.shadowColor = col;
      c.beginPath(); c.arc(x, y, 2.6 - k * 0.35 + Math.max(0, w) * 0.8, 0, 7); c.fill();
    });
  }
  if (alarmA) {
    const flash = 0.35 + 0.65 * Math.max(0, Math.sin(t * Math.PI * 2 * 1.4)) ** 2;   // 1.4 flashes a second
    c.shadowBlur = 12; c.shadowColor = MC.bad; c.fillStyle = MC.bad;
    ring((x, y, k) => {
      c.globalAlpha = alarmA * flash * (1 - k / ROWS);
      c.beginPath(); c.arc(x, y, 2.8 - k * 0.45, 0, 7); c.fill();
    });
  }
  c.shadowBlur = 0; c.globalAlpha = 1;
}

// ---------- the minimap: the whole round map in a corner ----------
// (Phex: "i guess we need a minimap") Motherships by team colour (yours blue
// and bigger, beaten ones hollow), your fleets, battles, the team's last ask
// and the camera's view as a dotted box. Tap or drag on it to look there.
const MC = BRAND.color;
const mini = $('minimap'), mctx = mini.getContext('2d');
let miniDrag = false;
function miniSize() {
  // Rift Breach: the front strip is wide (hud.css), the round minimap square
  const css = mini.clientWidth || 112, cssH = mini.clientHeight || css, dpr = Math.min(2, window.devicePixelRatio || 1);
  if (mini.width !== Math.round(css * dpr) || mini.height !== Math.round(cssH * dpr)) { mini.width = Math.round(css * dpr); mini.height = Math.round(cssH * dpr); }
  return { css, cssH, k: mini.width / css };
}
// a spot on the minimap (css px from its corner) to a spot on the map
function miniToWorld(mx, my) {
  if (g.rift) { const b = riftBox(); return view.flip === -1 ? { x: -(mx - b.ox) / b.s, y: (my - b.oy) / b.s } : { x: (mx - b.ox) / b.s, y: (my - b.oy) / b.s }; }
  const { css } = miniSize(), r = css / 2 - 4, s = g.R / r;
  let x = (mx - css / 2) * s, y = (my - css / 2) * s;
  const d = Math.hypot(x, y);
  if (d > g.R) { x *= g.R / d; y *= g.R / d; }
  return { x, y };
}
function miniLook(e) {
  const b = mini.getBoundingClientRect(), w = miniToWorld(e.clientX - b.left - mini.clientLeft, e.clientY - b.top - mini.clientTop);
  view.cam.x = w.x; view.cam.y = w.y; clampCam();
}
mini.addEventListener('pointerdown', (e) => { e.stopPropagation(); miniDrag = true; mini.setPointerCapture?.(e.pointerId); miniLook(e); });
mini.addEventListener('pointermove', (e) => { if (miniDrag) miniLook(e); });
mini.addEventListener('pointerup', () => { miniDrag = false; });
mini.addEventListener('pointercancel', () => { miniDrag = false; });
// the enemy teams' shapes on the minimap (yours are round dots)
const ENEMY_SHAPE = ['tri', 'square', 'diamond', 'hex'];
export function miniShape(c, x, y, r, shape, col) {
  c.globalAlpha = 1; c.fillStyle = col; c.beginPath();
  const n = { tri: 3, square: 4, diamond: 4, hex: 6, star: 8 }[shape] ?? 4, rot = { tri: -Math.PI / 2, square: Math.PI / 4, diamond: 0, hex: 0, star: 0 }[shape] ?? 0;
  for (let i = 0; i < n; i++) {
    const a = rot + i / n * Math.PI * 2, rr = shape === 'star' && i % 2 ? r * 0.45 : shape === 'tri' ? r * 1.2 : r;
    if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}
// Rift Breach: the front strip, the whole band in the wide box at the top right (docs/lms/rift-breach.md;
// css px: centre ox, oy, scale s), mirrored for Rose; who holds what in their colours, as on the map
function riftBox() {
  const { css, cssH } = miniSize(), m = g.rift.map, s = Math.min((css - 14) / m.L, (cssH - 12) / m.W);
  return { s, ox: css / 2, oy: cssH / 2, css };
}
function drawRiftMini(t) {
  const { k } = miniSize(), c = mctx, m = g.rift.map, b = riftBox(), F = view.flip ?? 1;
  const X = (x) => (b.ox + F * x * b.s) * k, Y = (y) => (b.oy + y * b.s) * k;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, mini.width, mini.height);
  // the dots go in batches, one path and one fill a colour (it drew 230 fills a frame one by one), after the ground
  const batch = new Map();
  const dot = (x, y, rad, col, a = 1) => { const key = `${col}|${a}`; let l = batch.get(key); if (!l) batch.set(key, (l = [])); l.push(x, y, rad * k); };
  const flush = () => { for (const [key, l] of batch) { const i = key.lastIndexOf('|'); c.globalAlpha = Number(key.slice(i + 1)); c.fillStyle = key.slice(0, i); c.beginPath(); for (let j = 0; j < l.length; j += 3) { c.moveTo(l[j] + l[j + 2], l[j + 1]); c.arc(l[j], l[j + 1], l[j + 2], 0, 7); } c.fill(); } batch.clear(); };
  c.globalAlpha = 0.9; c.fillStyle = MC['night-800']; c.fillRect((b.ox - m.L / 2 * b.s) * k, (b.oy - m.W / 2 * b.s) * k, m.L * b.s * k, m.W * b.s * k);
  for (let i = 0; i <= 40; i++) { const x = -m.L / 2 + i / 40 * m.L; dot(X(x), Y(-m.W / 2), 0.7, MC['rim-strong'], 0.8); dot(X(x), Y(m.W / 2), 0.7, MC['rim-strong'], 0.8); }
  // who holds what: the HQ sections and each held anchor's ground in the holder's colour (rift-view.js TERRITORY)
  c.save(); c.beginPath(); c.rect((b.ox - m.L / 2 * b.s) * k, (b.oy - m.W / 2 * b.s) * k, m.L * b.s * k, m.W * b.s * k); c.clip();
  c.globalCompositeOperation = 'lighter';
  for (const h of m.hq) { c.globalAlpha = 0.45; c.fillStyle = teamColor(h.team); const x0 = X(h.team === 0 ? -m.L / 2 : m.L / 2), x1 = X(h.team === 0 ? -m.L / 2 + m.hqLen : m.L / 2 - m.hqLen); c.fillRect(Math.min(x0, x1), Y(-m.W / 2), Math.abs(x1 - x0), m.W * b.s * k); }
  for (const a of m.anchors) {
    const s0 = g.rift.st.anchors[a.id]; if (s0.own == null) continue;
    const r = 1500 * b.s * k, gr = c.createRadialGradient(X(a.x), Y(a.y), 0, X(a.x), Y(a.y), r), col = teamColor(s0.own);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = g.rift.cut(a.id) ? 0.3 : 0.75; c.fillStyle = gr; c.fillRect(X(a.x) - r, Y(a.y) - r, 2 * r, 2 * r);
  }
  c.restore();
  for (let i = 0; i <= 12; i++) { const y = -m.W / 2 + i / 12 * m.W; dot(X(0), Y(y), 0.8, MC['mood-lilac'], 0.7); }
  // the HQs and the anchors in their holders' colours, bigger with their level
  for (const h of m.hq) miniShape(c, X(h.x), Y(h.y), 3 * k, 'hex', teamColor(h.team));
  for (const a of m.anchors) {
    const s = g.rift.st.anchors[a.id], col = s.own == null ? MC['ink-muted'] : teamColor(s.own);
    dot(X(a.x), Y(a.y), 1.4 + g.rift.level(a.id) * 0.5, col, g.rift.cut(a.id) ? 0.5 : 1);
    if (s.by != null) dot(X(a.x), Y(a.y), 3.2 + Math.sin(t * 6), teamColor(s.by), 0.35);
  }
  const me0 = g.P(ME);
  for (const p of g.players) {
    if (p.id === ME || p.defeated) continue;
    if (p.team === me0.team) dot(X(p.x), Y(p.y), 1.1, teamColor(p.team), 0.9);
    else miniShape(c, X(p.x), Y(p.y), 1.6 * k, 'tri', teamColor(p.team));
  }
  for (const f of g.fleets) if (f.owner === ME && f.state !== 'home' && f.ships > 0) dot(X(f.x), Y(f.y), 1, MC.dot, 0.9);
  flush();
  c.shadowColor = MC.dot; c.shadowBlur = 6 * k; dot(X(me0.x), Y(me0.y), 2.4, MC.dot, 1); flush(); c.shadowBlur = 0;
  const a0 = view.toWorld(0, 0), a1 = view.toWorld(view.size.W, view.size.H);
  const x0 = Math.max(Math.min(X(a0.x), X(a1.x)), 0), x1 = Math.min(Math.max(X(a0.x), X(a1.x)), mini.width), y0 = Math.max(Y(a0.y), 0), y1 = Math.min(Y(a1.y), mini.height);
  for (let x = x0; x <= x1; x += 4 * k) { dot(x, y0, 0.6, MC.ink, 0.8); dot(x, y1, 0.6, MC.ink, 0.8); }
  for (let y = y0; y <= y1; y += 4 * k) { dot(x0, y, 0.6, MC.ink, 0.8); dot(x1, y, 0.6, MC.ink, 0.8); }
  flush();
  c.globalAlpha = 1;
}
// G, me, v: another game while watching (👁, watch-v.js): its system, its camera, no "you"
let miniGame = null;   // for the tests: the game the minimap drew last
function drawMini(t, G = g, me = ME, v = view) {
  const watching = G !== g; miniGame = G;
  if (G.rift && !watching) { drawRiftMini(t); return; }   // Rift Breach: the band
  const { css, k } = miniSize(), c = mctx, r = css / 2 - 4, s = r / G.R, o = css / 2;
  const X = (x) => (o + x * s) * k, Y = (y) => (o + y * s) * k;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, mini.width, mini.height);
  const dot = (x, y, rad, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, rad * k, 0, 7); c.fill(); };
  // the ground and its rim, in dots
  c.globalAlpha = 0.9; c.fillStyle = MC['night-800']; c.beginPath(); c.arc(o * k, o * k, r * k, 0, 7); c.fill();
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2 + t * 0.05; dot((o + Math.cos(a) * r) * k, (o + Math.sin(a) * r) * k, 0.9, MC['rim-strong'], 0.9); }
  drawSystemMini(c, g, X, Y, s, k);   // chill: the sun, the belt and the planets (stars.js)
  // Phex: "does the minimap contain a lot of irrelevant info?" - picked B, "but i would prefer
  // solid colors and symbols for enemies": no rings, no far fights or monsters; your team as
  // round dots, every enemy mothership a solid shape of its team (bigger when near you).
  const ring = (x, y, rr, n, col, a, sz = 0.6) => { for (let i = 0; i < n; i++) { const q = i / n * 6.283; dot(x + Math.cos(q) * rr * k, y + Math.sin(q) * rr * k, sz, col, a); } };
  const me0 = G.P(me), NEAR = Math.max(3000, G.R * 0.25), near = (o) => Math.hypot(o.x - me0.x, o.y - me0.y) < NEAR;
  const ours = (pid) => G.P(pid).team === me0.team;
  // fights your team is in: a red pulse
  for (const b of G.battles) {
    if (!((b.ms != null && ours(b.ms)) || G.fleets.some((f) => f.battle === b.id && ours(f.owner)))) continue;
    ring(X(b.x), Y(b.y), 2.6 + 0.6 * Math.sin(t * 6), 6, MC.bad, 0.9, 0.7);
  }
  // monsters near you: a little star in their colour
  for (const m of G.monsters) if (m.alive && near(m)) miniShape(c, X(m.x), Y(m.y), 2.2 * k, 'star', MONSTER_COLOUR[m.kind]);
  for (const p of G.pirates ?? []) miniShape(c, X(p.x), Y(p.y), 1.8 * k, 'diamond', BRAND.color['mood-rose']);   // pirates, wherever they are
  // motherships: teammates round, enemies a solid shape of their team
  const big = G.players.length > 60;
  for (const p of G.players) {
    if ((p.id === me && !watching) || p.defeated || p.away) continue;
    const col = teamColor(p.team);
    if (ours(p.id)) dot(X(p.x), Y(p.y), big ? 1.3 : 1.8, col, 0.95);
    else miniShape(c, X(p.x), Y(p.y), (near(p) ? 2.6 : big ? 1.5 : 1.9) * k, ENEMY_SHAPE[p.team % ENEMY_SHAPE.length], col);
  }
  // your fleets out on the map
  for (const f of G.fleets) if (f.owner === me && f.state !== 'home' && f.ships > 0) dot(X(f.x), Y(f.y), 1.3, MC.dot, 0.9);
  // the team's last ask
  const team = G.P(me).team, h = [...G.helps].reverse().find((x) => x.team === team);
  if (h) ring(X(h.x), Y(h.y), 4 + Math.sin(t * 4), 8, MC['mood-amber'], 0.9, 0.8);
  // you
  if (!watching) { const you = G.P(me); c.shadowColor = MC.dot; c.shadowBlur = 6 * k; dot(X(you.x), Y(you.y), 3, MC.dot, 1); c.shadowBlur = 0; }
  // the camera's view, a box of dots
  const a = v.toWorld(0, 0), b = v.toWorld(v.size.W, v.size.H);
  const x0 = Math.max(X(a.x), 0), y0 = Math.max(Y(a.y), 0), x1 = Math.min(X(b.x), mini.width), y1 = Math.min(Y(b.y), mini.height);
  if (x1 - x0 < mini.width * 0.95 || y1 - y0 < mini.height * 0.95) {
    const step = 4 * k;
    for (let x = x0; x <= x1; x += step) { dot(x, y0, 0.7, MC.ink, 0.8); dot(x, y1, 0.7, MC.ink, 0.8); }
    for (let y = y0; y <= y1; y += step) { dot(x0, y, 0.7, MC.ink, 0.8); dot(x1, y, 0.7, MC.ink, 0.8); }
  }
  c.globalAlpha = 1;
}

// ---------- ⚡ on the track: speed up and the arrival time, per flying fleet ----------
// (Phex: "wherever i tap a speed icon with the fleet number is placed on the track
// close", "arrival time needs to be shown per icon")
function updateTracks() {
  const box = $('tracks');
  const placed = [];   // fleets flying together: their ⚡ step aside instead of piling up
  for (const f of g.P(ME).fleets) {
    let b = box.querySelector(`.trk[data-fid="${f.id}"]`);
    const show = f.state === 'move' && f.ships > 0 && f.retreat <= 0;
    if (!show) { if (b) b.hidden = true; continue; }
    if (!b) {
      b = document.createElement('button');
      b.className = 'trk';
      b.dataset.fid = f.id;
      b.innerHTML = '<span class="bz" data-ic="boost"></span><b></b><i></i><span class="cd"></span>';
      dotIcons(b);
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', () => {
        const r = g.boost(ME, f.id);
        hint(r.ok ? `Fleet ${f.idx + 1}: speed up` : `Fleet ${f.idx + 1}: ${r.why}`);
      });
      box.append(b);
    }
    b.hidden = false;
    // on the track, a little ahead of the fleet
    const next = f.path?.[0] ?? (f.order?.x != null ? f.order : f);   // a new order gets its path on the next tick
    const fs = view.toScreen(f.x, f.y), ns = view.toScreen(next.x, next.y);
    let dx = ns.x - fs.x, dy = ns.y - fs.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const ahead = Math.min(l, 52);
    let px = fs.x + dx * ahead, py = fs.y + dy * ahead;
    for (let k = 0; k < 5 && placed.some((q) => Math.abs(q.x - px) < 70 && Math.abs(q.y - py) < 32); k++) { px += -dy * 34; py += dx * 34; }
    placed.push({ x: px, y: py });
    b.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
    b.querySelector('b').textContent = f.idx + 1;
    const eta = g.eta(f);
    b.querySelector('i').textContent = eta == null ? '' : eta < 60 ? `${Math.ceil(eta)}s` : `${Math.floor(eta / 60)}:${String(Math.ceil(eta % 60)).padStart(2, '0')}`;
    const left = Math.max(0, f.boostReady - g.T) / RULES.boostCd;
    b.querySelector('.cd').style.setProperty('--left', left.toFixed(3));
    b.classList.toggle('on', g.T < f.boostUntil);
    b.classList.toggle('wait', left > 0 && g.T >= f.boostUntil);
  }
}

// ---------- start, end, the loop ----------
function showEnd() {
  const o = g.over;
  const mine = g.P(ME).team;
  $('againSay').textContent = '';
  $('endTitle').textContent = o.winner === mine ? 'YOU WIN' : 'GAME OVER';
  // Rift Breach: how it ended and the anchors each team held (choice)
  const RIFT_WHY = { hq: 'took the HQ', time: 'more anchors at the end', held: 'held anchors longer' };
  const line = (r) => (g.rift ? `${r.anchors} anchors${r.team === o.winner ? ` · ${RIFT_WHY[o.why] ?? ''}` : ''}` : `${Math.floor(r.points)} points${r.alive ? '' : ' · down'}`);
  $('rank').innerHTML = o.rank.map((r, i) => `<div class="pt-row"><span class="pt-mood" style="color:${TEAMS[r.team].color}"></span><div class="txt"><b>${i + 1}. ${TEAMS[r.team].name}${r.team === mine ? ' (you)' : ''}</b><span>${line(r)}</span></div></div>`).join('');
  $('end').hidden = false;
}
let lastT = 0, sideT = 0, ended = false;
// ?fps: a frame counter top left (ui/fps.js), for a phone with no other way to see it; a tap opens its details
const fps = q.has('fps') ? createFps({ info: () => { const gd = $('mapgl').__glDots, gl = view?.gl; return `gpu ${gl ? 'on' : 'off'}${gl ? ` · ${gd.count.toLocaleString('en')} dots · ${gpuName($('mapgl').getContext('webgl2'))}` : ''}`; } }) : null;
// The rules run at a fixed 20 Hz (the step the tests use), not once per drawn
// frame: at 100 a team, ticking at 60 Hz cost a phone most of its frame.
// Between ticks the fleets are drawn where they would be (interpolated).
export const TICK = 0.05;
let acc = 0, prevX = new Float32Array(0), prevY = new Float32Array(0);
const JUMP = 400;   // a teleport or a retreat home: drawn where it lands, not slid
function snapFleets() {
  const fl = g.fleets;
  if (prevX.length !== fl.length) { prevX = new Float32Array(fl.length); prevY = new Float32Array(fl.length); }
  for (let i = 0; i < fl.length; i++) { prevX[i] = fl[i].x; prevY[i] = fl[i].y; }
}
// moves every fleet to its drawn spot, runs draw(), puts them back
function drawBetween(draw) {
  const fl = g.fleets, a = acc / TICK;
  if (!running || prevX.length !== fl.length || a >= 1) { draw(); return; }
  const tx = new Float64Array(fl.length), ty = new Float64Array(fl.length);   // put back to the last bit: rounded (Float32Array), an online game drifted from the server's within seconds
  for (let i = 0; i < fl.length; i++) {
    const f = fl[i]; tx[i] = f.x; ty[i] = f.y;
    if (Math.abs(f.x - prevX[i]) + Math.abs(f.y - prevY[i]) < JUMP) { f.x = prevX[i] + (f.x - prevX[i]) * a; f.y = prevY[i] + (f.y - prevY[i]) * a; }
  }
  try { draw(); } finally { for (let i = 0; i < fl.length; i++) { fl[i].x = tx[i]; fl[i].y = ty[i]; } }
}
let boot = null;   // the loading screen (below)
function loop(now) {
  const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
  lastT = now;
  if (net) followNet();
  if (running && !(opening?.holds && !net)) {   // offline the rules hold still while the opening scene plays
    acc = Math.min(acc + dt * speed * (net ? net.rate() : 1), 1);
    let t0 = fps ? performance.now() : 0;
    while (acc >= TICK && running) {
      if (net && !net.ready()) { acc = TICK; break; }   // the server's next tick is not here yet
      snapFleets();
      if (net) net.step(); else { g.step(TICK); bots.step(TICK); }
      acc -= TICK;
      if (g.over) break;
    }
    if (fps) { const t1 = performance.now(); fps.add('rules', t1 - t0); t0 = t1; }
    sideT -= dt;
    if (sideT <= 0) { sideT = 0.15; updateSide(); updateSkills(); updateTop(); updateAsks(); }
    fps?.add('hud', performance.now() - t0); fps?.add('icons', iconTime());
    if (g.over && !ended) { ended = true; running = false; closeMenu(); showEnd(); }
  }
  if (now > shipAt) { shipAt = now + 500; shipShow(); }
  chat.read();   // before view.frame, which empties the events
  music.play(trackNow(now / 1000), { duck: !!opening?.isOn });
  opening?.frame(dt);   // the chill opening scene: its camera before the map is drawn, its staged parts over it
  // while the galaxy covers the map, the game goes on but nothing of it is drawn: two full-screen canvases
  // drawn every frame were too much for the phone (Phex's recording of the galaxy); the minimap is hidden there
  if (planetCard?.isOpen && (planetT -= dt) <= 0) { planetT = 0.25; planetCard.tick(); }   // the planet card's numbers, 4 times a second (the map goes on under it)
  // nor under the loading screen until all is there, nor behind the logo's film (Phex: "start screen stutters")
  if (galView?.isOpen || brawlDoor.isOpen || simDoor.isOpen || insideDoor.isOpen || storyDoor.isOpen || (boot?.on && !boot.loaded) || (logoPlaying() && !$('start').hidden)) { g.events.length = 0; }
  else if (builtView.isOpen) { g.events.length = 0; builtView.tick(now / 1000); }   // 🏗 covers the screen (built-view.js)
  else if (fightPage.isOpen) { const ev = g.events.splice(0); drawBetween(() => fightPage.frame(dt, ev, dt * 1000)); }   // a fight in 3D covers the map
  else if (watchView.isOn) { g.events.length = 0; net?.stepWatch?.(); watchView.frame(dt); if (net?.watched) drawMini(now / 1000, net.watched.g, watchView.me, watchView.view); }   // 👁 another system over the map (watch-view.js)
  else {
    drawBetween(() => {
      const t0 = fps ? performance.now() : 0;
      if (fps) view.parts = fps.open ? new Map() : null;
      view.frame(dt);
      const t1 = fps ? performance.now() : 0;
      if (fps) { fps.add('map', t1 - t0); fps.map(view.parts, t1 - t0); }
      updateTracks();
      drawMini(now / 1000);
      fps?.add('mini', performance.now() - t1);
      updateRing(now / 1000); updateAim(now / 1000); overview.tick(now);
      updateBuild(now / 1000);
      updateBrk();
      placeCard.tick();
      fightPage.tick(now / 1000, (f) => view.fightMarks.find((m) => m.key === f.key) ?? view.toScreen(f.x, f.y));
    });
    drawEdge(dt, now / 1000);
    drawTiles(now / 1000);
  }
  if (!$('start').hidden && !document.querySelector('#start .tab[data-tab="how"]').hidden) guide.frame(now / 1000);
  fps?.frame(now);
  requestAnimationFrame(loop);
}

// ---------- music (docs/music.md; Phex: "chill2 rift 1", "boss 2, fight 1") ----------
// Chill and Rift Breach have a loop each, a monster fight of yours in Chill the boss loop; Battle has none yet. The
// switch is in the menu's foot. A test page is silent without ?music; ?music=0 and the promo's held clock are too.
const music = createMusic({ base: '../', allowed: (TEST ? q.has('music') : true) && q.get('music') !== '0' && !window.__clock });
const BOSS_STAYS = 8;   // seconds the boss loop goes on after the last of your fleets left the fight (choice: no flicker)
let bossAt = -Infinity;
function trackNow(s) {
  if (!running) return null;
  if (g.mode === 'rift') return 'rift';
  if (g.mode !== 'chill') { bossAt = -Infinity; return null; }
  if (g.P(ME)?.fleets.some((f) => f.state === 'monster' && f.ships > 0 && g.M(f.mon)?.alive)) bossAt = s;
  return s - bossAt < BOSS_STAYS ? 'boss' : 'chill';
}
for (const id of ['music', 'musicMenu', 'musicMe']) musicButton($(id), music);
addEventListener('pointerdown', () => music.unlock(), true);
addEventListener('click', () => music.unlock(), true);   // some browsers let sound start only from the end of a touch

// the menu (? on the avatar) over a running game, which goes on behind it (Phex: "a back to menu button? (the game
// continues)"): how this game is played, and online who is in. The games' tabs are for the start screen.
let menuOpen = false;
function openMenu() {
  if (!running || menuOpen) return;
  menuOpen = true; roomKey = '';
  closeRing(); closeBrk(); fightPage.close(); setMode(null); chat.toggle(false);
  $('menuFoot').hidden = false; $('start').classList.add('over');
  showTab(net ? 'who' : 'how');
  $('start').hidden = false;
}
function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  $('menuFoot').hidden = true; $('start').classList.remove('over');
  $('start').hidden = true;
}
$('menuBack').addEventListener('click', closeMenu);
// out of this game: online your seat goes to a bot, offline the game ends
$('menuLeave').addEventListener('click', () => {
  closeMenu();
  if (net) { left = true; net.leave(); return; }
  running = false; newGame((Math.random() * 1e9) | 0, true);
  showTab('setup'); $('start').hidden = false;
});

// the start screen's tabs: the games (their faction, fleets and matches: 'setup'), 'who' is in, 'how' the picked game is
// played, 'news', 'tester'. The old names still work.
let tabNow = 'setup';
function showTab(id) {
  id = { online: 'who', play: 'how', help: 'how', guide: 'how' }[id] ?? id;
  if (id === 'who' && !net) id = 'setup';
  if (id === 'setup' && menuOpen) id = 'how';
  tabNow = id;
  for (const t of document.querySelectorAll('#start .tab')) { const on = t.dataset.tab === id; t.classList.toggle('on', on); t.hidden = !on; }
  tabsNow();
  $('setupFoot').hidden = menuOpen;
  $('opReplay').hidden = !(menuOpen && g?.mode === 'chill');
  if (id === 'tester') testerTab.show();
  if (id === 'news') news.show();
}
function tabsNow() {
  const mark = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); };
  for (const b of $('modePicks').children) { const mine = b.dataset.mode === g?.mode; b.hidden = menuOpen || (!!net && !mine); mark(b, mine && tabNow === 'setup'); b.classList.toggle('cur', mine); }
  for (const b of document.querySelectorAll('#tabs [data-tab]')) mark(b, b.dataset.tab === tabNow);
  document.querySelector('#tabs [data-tab="who"]').hidden = !net;
}
for (const b of document.querySelectorAll('#tabs [data-tab]')) b.addEventListener('click', () => showTab(b.dataset.tab));
// news, and the Pre-Alpha notice (news-tab.js, docs/lms/news.md)
const news = createNews({ tab: document.querySelector('#start .tab[data-tab="news"]'), notice: $('notice'), mark: document.querySelector('#tabs [data-tab="news"]'), news: NEWS,
  read: () => kept('lms.news'), keep: (v) => keep('lms.news', v), open: () => showTab('news') });
// how to play, a book for each game (how.js): the running one's, or the picked tab's
let guide = null, howMode = '';
function howFor(gm) { if (!guide || gm === howMode) return; howMode = gm; guide.set(HOW[gm]); openHow(false); }
function openHow(on) { if (on) $('how').dataset.open = ''; else delete $('how').dataset.open; document.querySelector('#start .tab[data-tab="how"]').scrollTop = 0; }
guide = createGuide({ stage: $('guideStage'), name: $('guideName'), about: $('guideAbout'), steps: $('guideSteps'), count: $('guideCount'), chips: $('guideChips'), prev: $('guidePrev'), next: $('guideNext'), groups: HOW.battle, onOpen: () => openHow(true) });
$('guideAll').addEventListener('click', () => openHow(false));
// ---------- fullscreen in a browser (Phex: "browser version definately need to go into fullscreen") ----------
// Start (and Play again) go fullscreen; ⛶ beside your frame toggles it. Not in the
// app (android/lms is fullscreen already), nor where the browser has none.
const showFull = fullKey($('cam-full'), 'on');

// ---------- online (net.js, server/lms) ----------
const DEV_URL = 'wss://pointella-lms-dev.onrender.com/lms';
// the galaxy's server: main's preview page (on the site, not the released /lms/) plays on the dev server with main's
// code; the released game and the app on the live server, which runs the same code as they do (choice)
const galaxyServer = (host = location.host, path = location.pathname) => (/github\.io$/.test(host) && !/\/lms\/games\//.test(path) ? DEV_URL : SERVER_URL);
const SERVER = (() => {
  const asked = q.get('server');
  if (asked) { try { return /^wss?:$/.test(new URL(asked).protocol) ? asked : ''; } catch { return ''; } }
  // ?galaxy (and ?chill, now the galaxy): galaxyServer above
  return q.has('online') && location.host ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/lms` : q.has('dev') ? DEV_URL : TEST ? '' : q.has('galaxy') ? galaxyServer() : SERVER_URL;
})();
// the newest version, not the released one: say so
$('devMark').hidden = !(SERVER && new URL(SERVER).host === new URL(DEV_URL).host);
const NAME_KEY = 'lms.name';
try { $('netName').value = localStorage.getItem(NAME_KEY) ?? ''; } catch { /* private mode */ }
let ownSize = teamSize, ownMode = gameMode;   // the start screen's, for after an online match
let roomKey = '', left = false;   // left: you pressed Leave (not: the match went away)
let conn = null;   // the connection: the start screen's, unless you play offline; net is the same one, in a match
let lobby = null;  // what the server last said about it: { matches, people, teams }
// offline: an extra for every game, kept (Phex: "offline becoming some nice to have bonus switch to be turned on for all
// modes"): your own galaxy, or a match with bots. With no server at all it is on and stays on
const OFF_KEY = 'lms.offline';
let offline = kept(OFF_KEY) === true && !['galaxy', 'match', 'rift'].some((k) => q.has(k));   // a shared link is an ask to play with others: it goes online this once, your switch stays as it was (choice)
const netSay = (text) => { $('netSay').textContent = text; if (peopleView.isOpen) peopleView.say(text); hint(text, 3000); };
const netName = () => { const n = $('netName').value.trim(); try { localStorage.setItem(NAME_KEY, n); } catch { /* private mode */ } return n; };
// the start screen connects as it opens (who is there, the open matches), unless you play offline
function openNet() {
  if (conn || isOffline()) return;
  // ?galaxy: quiet, the connection shows on 🌌 and on the galaxy map instead of a pill every few seconds
  // (Phex: "that needs a better solution")
  conn = createNet({ url: SERVER, onSay: netSay, quiet: () => !net || !!net.gal, myShips: (team) => shipPicks[team], onStatus: (st) => { galStatus(st); if (st.state !== 'online') lobby = null; showLobby(); },
    // testers (docs/lms/testers.md): the code goes with every hello; a server that doesn't know it takes the badge off
    tester: testerCode,
    onTester(ok) { if (!ok && isTester()) { forget(); hint('This server does not know that tester code: badge off', 3000); } showTester(); },
    onLobby(matches, chill, people, teams) {
      // Play in Chill, or the shared link (?chill): into the galaxy (step 2), where you were last or your arm's home
      if (autoGalaxy && !net) { const team = galSide; autoGalaxy = false; galSide = null; conn.galaxy(netName(), team); hint('Into the galaxy…', 3000); return; }
      // Quick match, or the shared match link (?match=25): one of that size
      if (autoMatch && !net) { conn.quick(netName(), autoMatch, autoMode); autoMatch = 0; return; }
      if (net) { leaveMatch(); if (!left) netSay('That match is gone'); }
      left = false;
      lobby = { matches, people: people ?? 0, teams };
      if (picked('chill') === null && isTeam(conn?.arm)) { firstSide = conn.arm; if (!running && g.mode !== 'rift' && g.P(ME).team !== sideOf(g.mode)) newGame(seedNow, true, teamSize, g.mode); }   // you played before factions: yours is the one you had
      showLobby();
    },
    onChat: (m) => { if (net) chat.message(m); },
    onWhere: (here) => galView?.setPeople(here),
    // step 4b (war.js): prizes and the war score on the galaxy map; a prize changing hands in the Match chat
    onWar: (w) => galView?.setWar(w),
    onPrize(m) {
      const s = galaxy?.systems[m.sys]; if (!s || !net) return;
      const mine = m.team === g.P(ME)?.team;
      chat.news(`${TEAMS[m.team].name} took the prize ${numbered(s)}${mine ? ': +10% mining for your team' : ''}`, m.team);
      if (mine) hint(`Prize taken: ${s.name}`, 3000);
    },
    // the walls: your team opened one (walls.js), told in the Team chat
    onOpened(m) { if (!net) return; const w = { veil: 'the ion veil', warden: 'the Warden line', rift: 'the gravity rift' }[m.wall]; chat.news(m.by ? `${m.by} opened ${w} for your team` : `Your team opened ${w}`, m.team); hint(`${w[0].toUpperCase()}${w.slice(1)} is open for your team`, 3000); },
    // discovery: someone on your team found a system (you too): told in the Team chat, and on the map
    onBuilt(m) { builtView.take(m); },
    onWing: (st) => wingGot(st),
    onMe(m) { peopleView.me(m); if (m.kept) showWho({ name: m.name, no: m.no, code: m.code, google: !!m.google?.linked }, !!m.google); },
    onWho(who, google) { showWho(who, google); peopleView.arrived(); },
    onPeople(m) {
      const was = peopleView.asks; peopleView.take(m); mailShow();
      if (peopleView.asks > was) hint(`${m.asks.at(-1).name} wants to be your friend`, 4000);
    },
    onPerson: (m) => peopleView.took(m),
    onMail(m) { peopleView.mail(m); mailShow(); if (m.got && !peopleView.isOpen) hint(m.got.starts ? `:date: ${m.got.starts} starts now` : `:mail: Mail from ${m.got.name}`, m.got.starts ? 6000 : 3000); },
    onGroups(m) { peopleView.groups(m); mailShow(); },
    onTranslator(yes) { translate.server(yes); }, onTranslated(m) { translate.answer(m); },
    onGroup: (m) => peopleView.group(m),
    onGroupLine(m) { const g = peopleView.groupLine(m); mailShow(); if (g) hint(`:people: ${m.line.name} in ${g}`, 3000); },
    onCalendar(m) { peopleView.calendar(m); mailShow(); },
    onMailed: (to) => peopleView.mailed(to),
    onErased() { conn = null; lobby = null; if (net) leaveMatch(); peopleView.close(); peopleView.mail({ list: [], unread: 0 }); peopleView.calendar({ list: [] }); peopleView.noGroups(); mailShow(); openNet(); showLobby(); hint('Your data is deleted: you are new here', 4000); },
    onReported(n) { if (peopleView.isOpen) peopleView.say('Thank you: the report is sent'); },
    onCode: (code) => peopleView.code(code),
    // this phone has another person's key now: a fresh connection as them, with their name
    onGoogle: (m) => peopleView.google(m),
    onRecovered(name, others) {
      conn = null; lobby = null; if (net) leaveMatch();
      const n = cleanName(name); if (n) { $('netName').value = n; netName(); }
      peopleView.close(); peopleView.noGroups(); openNet(); showLobby(); hint(others ? 'Your other phones are signed out' : `Welcome back${n ? `, ${n}` : ''}`, 3000);
    },
    onLooks: (m) => looksGot(m),
    onEvents: (m) => aerieView.take(m),
    onAnalysed(m) { const done = analysed; analysed = null; done?.(m.id ?? { why: m.why }); },
    onHall(n) { if (view) view.hall = hallSite(n.hall); galView?.setHalls(n.halls); },
    onWatch: (w) => watchGot(w),
    onFound(m) {
      const s = galaxy?.systems[m.sys]; if (!s || !net) return;
      const mine = m.by === g.P(ME)?.name && m.sys === net.sys;
      chat.news(mine ? `You found ${numbered(s)}` : `${m.by} found ${numbered(s)}`, m.team);
      if (mine) hint(`New system found: ${s.name}`, 3000);
    },
    onSeat(p, was) { if (net && g.phase === 'play' && p.id !== ME) chat.news(p.bot ? `${was.name} is gone, a bot plays on` : `${p.name} is in`, p.team); },
    onStart(n) {
      closeMenu(); testerTab?.show();   // online the server keeps time
      if (!net) { ownSize = teamSize; ownMode = gameMode; }
      const again = net?.g === n.g;
      net = n; g = n.g; bots = null; ME = n.pid; teamSize = g.teamSize;
      running = false; ended = false; acc = 0; roomKey = ''; left = false;
      closePick(); showGame(); showNet(); if (!again) showTab('who');
      $('netSay').textContent = '';
      $('start').hidden = false; $('end').hidden = true;
      // your side and your fleets come along: in the galaxy the server says the side, in a match's setup you ask for yours once
      if (n.sys !== null) takeSide('chill', g.P(ME).team);
      else if (!again && g.phase === 'setup' && picked(g.mode) !== null && g.P(ME).team !== picked(g.mode)) { n.team(picked(g.mode)); }
      if (n.sys !== null || g.phase === 'setup') wearFleets();
      updateSetup();
      if (n.sys !== null) { galaxyIn(n); if (!n.wingState) n.wing(); }   // your Wing: its chat tab, the Wing page
      chat.wing(!!(n.sys !== null && n.wingState?.mine));
    },
    onLost(why) { const was = net; conn = null; lobby = null; if (was) leaveMatch(); showLobby(); netSay(why); } });
}
window.addEventListener('pagehide', () => conn?.close());
// back to a game of your own behind the menu
function leaveMatch() {
  closeMenu();
  wingView.close(); mercView.close();
  net = null; running = false; ended = false;
  if (galView?.isOpen) galCloseFn?.();
  newGame((Math.random() * 1e9) | 0, true, ownSize, ownMode);
  showNet(); showTab('setup'); showLobby();
  $('start').hidden = false; $('end').hidden = true;
}
// in a room its size is fixed, and there are no other matches to pick
function showNet() {
  mailShow();
  $('matchBox').hidden = !!net; $('lobby').hidden = !!net; $('nameRow').hidden = !!net;
  $('room').hidden = !net;
  if (!net) $('go').disabled = false;
}
// the start screen's words that hang on the server: Play, who is there, a move to another island, the open matches
let said = '';   // the line showLobby wrote: anything else in it (a wrong code, a match that is gone) stays until your next pick
// your player on the start screen: safe (Google or a code) shows its name, else it asks you to sign in
function showWho(who, google) {
  const b = $('netPlayer'), safe = !!(who?.google || who?.code);
  b.querySelector('span').textContent = safe ? who.name : google ? 'Sign in' : 'Player'; b.classList.toggle('safe', safe);
  b.title = safe ? `You are ${who.name} #${who.no}: your player is safe` : 'You: sign in, keep your player';
}
// back from the browser's sign-in page into the app (SignInLink.java): the number comes along
window.lmsSignIn = () => { const code = window.__lmsSignIn; delete window.__lmsSignIn; if (code) peopleView.signed(code); };
if (window.__lmsSignIn) window.lmsSignIn();
function showLobby(fresh = false) {
  document.body.toggleAttribute('data-offline', isOffline());
  $('netPlayer').hidden = !!net || isOffline();
  $('offline').setAttribute('aria-checked', String(isOffline())); $('offline').firstElementChild.classList.toggle('on', isOffline()); $('offline').disabled = !SERVER;
  if (net || running) return;
  const chillOn = g.mode === 'chill', on = !!lobby, team = g.P(ME).team, arm = conn?.arm, move = chillOn && on && isTeam(arm) && arm !== team;
  $('go').textContent = isOffline() ? 'Start' : !chillOn ? 'Quick match' : move ? `Move to ${TEAMS[team].name}` : 'Play';
  $('facMove').hidden = !move;
  if (move) $('facMove').textContent = `You play for ${TEAMS[arm].name}. Your mothership moves to ${TEAMS[team].name}'s island: your bank, treasures and mercs come along, your buildings stay with ${TEAMS[arm].name}, and you leave your Wing.`;
  for (const isle of $('factions').children) { const n = chillOn ? lobby?.teams?.[+isle.dataset.team] : 0; isle.querySelector('i').textContent = n ? `${n} online` : ''; }
  const line = isOffline() ? (chillOn ? 'Offline: a galaxy of your own' : 'Offline: bots fill every other seat')
    : !on ? (conn?.status.state !== 'waiting' ? 'Connecting…' : chillOn ? 'The server is waking up: play on, you join it by itself' : 'The server is waking up: your match starts then')
      : chillOn ? (lobby.people ? `${lobby.people} ${lobby.people === 1 ? 'person' : 'people'} in the galaxy now` : 'The galaxy is quiet: be the first') : autoMatch ? 'Finding a match…' : '';
  if (fresh || $('netSay').textContent === said || !$('netSay').textContent) $('netSay').textContent = line;
  said = line;
  if (!chillOn && !isOffline()) showMatches((lobby?.matches ?? []).filter((m) => (m.mode === 'rift') === (g.mode === 'rift')));
}
$('offline').addEventListener('click', () => {
  if (!SERVER || net || running) return;
  offline = !offline; keep(OFF_KEY, offline);
  if (offline) { conn?.close(); conn = null; lobby = null; autoMatch = 0; autoGalaxy = false; } else openNet();
  if (g.mode === 'battle' && !sizesFor().includes(teamSize)) setTeamSize(PLAY_TEAM); else showTeamSize();
  showLobby(true);
});
function showMatches(list) {
  $('netList').replaceChildren(...list.map((m) => {
    const b = document.createElement('button');
    b.className = 'pt-row'; b.dataset.id = m.id;
    const txt = document.createElement('div'); txt.className = 'txt';
    const name = document.createElement('b'); name.textContent = m.mode === 'rift' ? `Breach · ${m.size} a team` : `${m.size} a team`;
    const about = document.createElement('span');
    about.textContent = `${m.people} ${m.people === 1 ? 'person' : 'people'} in · ${m.min === null ? 'starts soon' : `running for ${m.min} min`}`;
    txt.append(name, about); b.append(txt);
    b.addEventListener('click', () => conn?.join(netName(), { id: m.id }));
    return b;
  }));
  $('netNone').hidden = list.length > 0;
}
$('netMake').addEventListener('click', () => conn?.make(netName(), teamSize, g.mode));
const joinCode = () => { const code = $('netCode').value.trim(); if (code.length === 4) conn?.join(netName(), { code }); else netSay('A room code has 4 letters'); };
$('netJoin').addEventListener('click', joinCode);
$('netCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinCode(); });
$('roomLeave').addEventListener('click', () => { left = true; net?.leave(); });

// ---------- a direct way into the chill world, and 👤 for your name (Phex: "a direct entry to the chill
// mode which can be shared would be nice. maybe setting the name after game start in a profile icon?") ----------
// The link is this page with ?chill: online it joins the chill world as soon as the server answers
// (no menu); with no server it starts a chill world of your own. 👤 opens a card: your name (saved,
// and online the server tells everyone) and the link, to share or copy.
let autoGalaxy = false, galSide = null;   // into the galaxy as soon as the server answers, on the side picked for it (null: the link, as the server has you)
// Phex: "is there a direct entry to 25 player matches?": the page with ?match=25 (or 4, 10, 50) joins a
// quick online match of that size as soon as the server answers, like ?chill; with no server it opens
// the Setup at that size. A bare ?match, or a size the server doesn't take, is 25 (choice).
const matchSize = (n) => (NET_SIZES.includes(Number(n)) ? Number(n) : PLAY_TEAM);
// ?rift=10 (or 5, 25): a Rift Breach quick match of that size the same way; another size is 10 (choice)
let autoMode = !q.has('match') && q.has('rift') ? 'rift' : 'battle';
let autoMatch = q.has('galaxy') ? 0 : q.has('match') ? matchSize(q.get('match')) : autoMode === 'rift' ? riftTeam : 0;
const PUBLIC_PAGE = 'https://phexdsa-ui.github.io/pointella/lms/';   // the released game (docs/lms-render.md)
// the 👤 card's link: into the chill world from chill, into a match of your size from a battle
export const shareLink = (chillOn = g.mode === 'chill') => {
  // in the app the page is a local copy nobody else can open: share the released page instead
  const u = new URL(/^https?:$/.test(location.protocol) && !/appassets/.test(location.host) ? location.href : PUBLIC_PAGE), keep = ['dev', 'server'];
  for (const k of [...u.searchParams.keys()]) if (!keep.includes(k)) u.searchParams.delete(k);
  if (chillOn) u.searchParams.set('chill', ''); else if (g.mode === 'rift') u.searchParams.set('rift', String(RIFT.sizes.includes(g.teamSize) ? g.teamSize : 10)); else u.searchParams.set('match', String(matchSize(teamSize)));
  u.hash = '';
  return u.href.replace(/chill=(&|$)/, 'chill$1');
};
export const chillLink = () => shareLink(true);
const cleanName = (v) => { const s = String(v ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16); return s.length >= 2 ? s : ''; };
// a tap on your frame opens your own window (own-window.js); Enter in the name or closing it keeps the name typed
const myName = () => (g.P(ME)?.name && !/^(You|Player)$/.test(g.P(ME).name) ? g.P(ME).name : $('netName').value);
const ownWin = createOwnWindow({ box: $('meWin'), veil: $('meVeil'),
  onClose(keep) { $('meName').blur(); if (keep) { const n = cleanName($('meName').value), was = g.P(ME)?.name; if (n && n !== was) saveName(); } fitName(); },
  tell: () => ({ ship: shipShow(), treasures: g.mode === 'chill' ? g.P(ME)?.treasures ?? 0 : null, wing: !$('meWing').hidden, online: !!conn, asks: peopleView.asks, unread: peopleView.unread, tester: isTester(), inside: g.mode === 'chill' }) });
const meOpen = () => ownWin.isOpen;
function openProfile() {
  closeRing(); setMode(null); overview.close();
  $('meName').value = myName();
  const sh = $('meShare');
  sh.dataset.link = shareLink();
  sh.title = g.mode === 'chill' ? 'Share the link: friends come straight into the chill world' : g.mode === 'rift' ? `Share the link: friends come straight into a Rift Breach match of ${g.teamSize} a team` : `Share the link: friends come straight into an online match of ${matchSize(teamSize)} a team`;
  sh.hidden = !SERVER && !TEST;   // a link into the chill world needs the server, but tests see it too
  ownWin.open();
}
// the name on the frame's foot: a long one gets smaller (down to 11 px), then two lines, so it is read whole where it can be
function fitName() {
  const el = $('avName'); el.style.fontSize = ''; el.classList.remove('two');
  if (!el.clientWidth) return;
  let s = parseFloat(getComputedStyle(el).fontSize);
  const over = () => el.scrollWidth > el.clientWidth - 2;   // a pixel to spare: a name that just fits still got its … on screen
  while (over() && s > 11) { s -= 0.5; el.style.fontSize = s + 'px'; }
  if (over()) { el.style.fontSize = '11px'; el.classList.add('two'); }
}
function closeProfile(keep = true) { ownWin.close(keep); }
$('cam-me').addEventListener('click', () => (meOpen() ? closeProfile() : openProfile()));
// ---------- you: the avatar frame (Phex: "the profile button becomes an avatar frame. picture to upload. name be shown") ----------
// The picture stays on this phone (a small JPEG in localStorage; **choice**: others do not see it yet).
const PIC_KEY = 'lms.picture';
function avDots() {   // no picture yet: your outline in dots, to tap
  const cv = $('avDots'), S = 192; cv.width = cv.height = S; const x = cv.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#1b2a5a'); gr.addColorStop(1, '#2a1640'); x.fillStyle = gr; x.fillRect(0, 0, S, S);
  x.fillStyle = MC['dot-soft']; x.globalAlpha = 0.6;
  for (let y = 6; y < S; y += 11) for (let X = 6; X < S; X += 11) { const dx = X - S / 2, dy = y - S * 0.4, body = y > S * 0.66 && Math.abs(dx) < S * 0.3 + (y - S * 0.66) * 0.6;
    if (Math.hypot(dx / 0.8, dy) < S * 0.2 || body) { x.beginPath(); x.arc(X, y, 2.6, 0, Math.PI * 2); x.fill(); } }
}
function showAvatar() {
  let pic = ''; try { pic = (commander.picture && (localStorage.getItem(COMMANDER_PIC) || portraitOf(commander.who))) || localStorage.getItem(PIC_KEY) || ''; } catch { /* private mode */ }
  const img = $('avPic'); if ((img.getAttribute('src') || '') !== pic) { if (pic) img.src = pic; else img.removeAttribute('src'); }
  $('avDots').hidden = !!pic; $('meNoPic').hidden = !pic; document.querySelector('.mw-pic').style.backgroundImage = `url(${pic || $('avDots').toDataURL()})`;
  const mine = typeof g === 'undefined' ? null : g?.P?.(ME), n = mine?.name && !/^(You|Player)$/.test(mine.name) ? mine.name : ($('netName').value || 'Player');
  if ($('avName').textContent !== n) $('avName').textContent = n;
  hud.place(); fitName();   // the frame level with the minimap, the camera discs under it (hud.js)
}
// a picture: cut to a square and made small, so it fits in localStorage
function takePicture(file) {
  if (!file) return;
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const S = 192, cv = document.createElement('canvas'); cv.width = cv.height = S; const s = Math.min(im.width, im.height);
    cv.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, S, S); URL.revokeObjectURL(url);
    try { localStorage.setItem(PIC_KEY, cv.toDataURL('image/jpeg', 0.82)); commanderOff(); hint('Your picture is in your frame', 2000); } catch { hint('This phone would not keep the picture', 2400); }
    showAvatar(); };
  im.onerror = () => { URL.revokeObjectURL(url); hint('That file is not a picture', 2200); };
  im.src = url;
}
// in the app a file field with a camera opens only the picker, so the photo goes through Android.takePhoto: the
// camera app's picture comes back here as a data URL (Phex: the frame's discs did nothing in the app)
$('mePhoto').addEventListener('click', () => { if (window.Android?.takePhoto) window.Android.takePhoto(); else $('meFileCam').click(); });
window.__lmsPhoto = (url) => { fetch(url).then((r) => r.blob()).then((b) => takePicture(b)).catch(() => hint('That file is not a picture', 2200)); };
$('mePlayer').addEventListener('click', () => { closeProfile(); peopleView.open('you'); });
$('netPlayer').addEventListener('click', () => peopleView.open('you'));
$('meWing').addEventListener('click', () => { wingToggle(true); });
for (const [id, run] of Object.entries({ meWings: () => wingToggle(true), meLoot: () => hangarView.open(looks), meLooks: () => hangarView.open(looks), meInside: goInside, meFriends: () => peopleView.open('friends'),
  meMail: () => peopleView.open('mail'), meBlocked: () => peopleView.open('blocked'), meFull: () => $('cam-full').click(), meMenu: () => $('cam-help').click() })) $(id).addEventListener('click', () => { closeProfile(); run(); });
$('meCommander').addEventListener('click', () => { closeProfile(); hangarView.open(looks, 'commander'); });
$('cam-inside').addEventListener('click', () => { if (performance.now() - insideAt > 350) goInside(); });
$('meMerc').addEventListener('click', () => { mercToggle(true); });
$('mePick').addEventListener('click', () => $('meFile').click());
for (const id of ['meFileCam', 'meFile']) $(id).addEventListener('change', (e) => { takePicture(e.target.files?.[0]); e.target.value = ''; });
$('meNoPic').addEventListener('click', () => { commanderOff(); try { localStorage.removeItem(PIC_KEY); } catch { /* private mode */ } showAvatar(); });
// ?: the guide, in the menu over the running game
$('cam-help').addEventListener('click', () => { if (!running) return; closeProfile(); openMenu(); });   // ? is the menu too (☰ went, Phex): online it opens on who is in, offline on the guide
avDots(); avReady = true; showAvatar();
document.fonts?.ready.then(fitName);   // measured again in the frame's own font
addEventListener('resize', () => setTimeout(showAvatar, 50));
function saveName() {
  const n = cleanName($('meName').value);
  if (!n) { hint('A name needs 2 letters or more', 2200); return false; }
  $('netName').value = n; netName();   // kept for next time
  if (net) net.rename(n); else g.P(ME).name = n;
  hint(`You are ${n} now`, 2000); showAvatar(); return true;
}
$('meName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (saveName()) closeProfile(false); } });
$('meShare').addEventListener('click', async () => {
  const url = shareLink(); $('meShare').dataset.link = url;
  try {
    const title = g.mode === 'chill' ? 'Last Man Standing: the chill world' : g.mode === 'rift' ? `Last Man Standing: Rift Breach, ${g.teamSize} a team` : `Last Man Standing: ${matchSize(teamSize)} a team`;
    if (window.Android?.share) { window.Android.share(title, url); return; }   // the app: Android's share sheet (a WebView has no navigator.share)
    if (navigator.share) { await navigator.share({ title, url }); return; }
    await navigator.clipboard.writeText(url); hint('Link copied: send it to your friends', 2200);
  } catch { hint(`The link: ${url}`, 5000); }
});
// who is in, by team; a tap on a team moves you there
function showRoom() {
  const { code, host } = net.room, chillOn = g.mode === 'chill', people = g.players.filter((p) => !p.bot && !p.away);
  const key = JSON.stringify([g.phase, menuOpen, code, host, ME, people.map((p) => [p.id, p.name, net.testers?.has(p.id)])]);
  if (key === roomKey) return;
  roomKey = key;
  $('roomLeave').hidden = menuOpen;   // Leave game is under the menu then
  $('roomName').textContent = chillOn ? galaxy?.systems[net.sys]?.name ?? 'Chill world' : code ?? 'Quick match';
  $('roomAbout').innerHTML = iconText(chillOn ? `${people.length === 1 ? 'Only you' : `${people.length} people`} in this system now. :galaxy: shows where the others are.`
    : `${code ? 'The room code: friends type it in to join. ' : ''}${teamSize} a team, bots take the empty seats.${g.phase === 'setup' ? ` Tap a team to play in it; your fleets are under ${g.mode === 'rift' ? 'Breach' : 'Battle'}.` : ''}`); dotIcons($('roomAbout'));
  $('roomTeams').replaceChildren(...TEAMS.map((t) => {
    const b = document.createElement('button'), mine = people.filter((p) => p.team === t.id);
    b.className = 'team'; b.dataset.team = String(t.id); b.classList.toggle('on', g.P(ME).team === t.id);
    b.style.setProperty('--team', t.color);
    const head = document.createElement('b'); head.textContent = t.name;
    const free = teamSize - mine.length, rest = document.createElement('i');
    rest.textContent = chillOn ? (mine.length ? '' : 'nobody here') : `${free} bot${free === 1 ? '' : 's'}`;
    b.append(head, ...mine.map((p) => { const s = document.createElement('span'); s.textContent = `${p.name}${p.id === ME ? ' (you)' : ''}`; if (p.id === host) { s.insertAdjacentHTML('afterbegin', ti('host')); dotIcons(s); }
      if (net.testers?.has(p.id)) { s.insertAdjacentHTML('afterbegin', ti('tester').replace('class="ti"', 'class="ti tester"')); dotIcons(s); }   // testers wear their badge
      return s; }), rest);
    b.disabled = g.phase !== 'setup';
    b.addEventListener('click', () => { takeSide(g.mode, t.id); net?.team(t.id); });
    return b;
  }));
}
// every frame: the commands due now, the room, and the start when the server gives it
function followNet() {
  if (net.pump() && g.phase === 'setup') updateSetup();
  if (g.phase === 'setup' || menuOpen) showRoom();
  if (g.phase === 'setup') {
    const s = net.left(), host = net.room.host, secs = s === null ? '' : ` · ${Math.ceil(s)} s`;
    $('go').disabled = host !== ME;
    const text = host === ME ? `Start now${secs}` : s === null ? `Waiting for ${g.P(host)?.name ?? 'the host'} to start` : `Starting${secs}`;
    if ($('go').textContent !== text) $('go').textContent = text;
  } else if (!running && !ended) { $('start').hidden = true; closePick(); running = true; if (!net.gal) startTip(); }
}
// the first words of a game: what to do first in it
const TIPS = { battle: 'Tip: teleport once now, then send your fleets', rift: 'Tip: send your fleets at the nearest rift anchor', chill: 'Tip: double tap a dotted planet to gather, then :build: build. ? tells the rest' };
const startTip = () => hint(TIPS[g.mode], 5000);

$('go').addEventListener('click', () => {
  enterFull();
  if (net) { net.go(); return; }
  if (g.mode === 'chill') { takeSide('chill', g.P(ME).team); netName(); enterGalaxy({ tap: true, side: g.P(ME).team }); return; }
  if (isOffline()) { $('start').hidden = true; g.begin(); running = true; startTip(); return; }
  const find = () => { autoMatch = teamSize; autoMode = g.mode; if (lobby) { conn.quick(netName(), autoMatch, autoMode); autoMatch = 0; } else { openNet(); showLobby(true); } };
  if (storyAsks) storyDoor.first('battle', find); else find();
});
$('again').addEventListener('click', () => {
  enterFull();
  if (net) { $('againSay').textContent = net.again() ? 'Finding the next match…' : 'Not connected to the server, trying again…'; return; }
  $('end').hidden = true; ended = false;
  newGame((Math.random() * 1e9) | 0);
  if (SETUP) { showTab('setup'); $('start').hidden = false; running = false; } else running = true;
});

// ---------- the chill opening scene (opening.js, docs/lms/opening.md; Phex: "not a trailer only but an ingame
// opening scene") ----------
// The first time you pick Chill on this device; the guide's Replay plays it again. With the galaxy (?galaxy, the
// chill link) it starts on the galaxy map, without it (offline Chill) only the beats in your system play.
let opening = null, galOpenFn = null, galCloseFn = null, galShowFn = null;
function openingOf() {
  if (opening) return opening;
  // the cast's real voices (docs/voices.md); ?voice=0 or the promo's held clock: silent
  const voice = createVoice({ base: '../', shapes: false, on: q.get('voice') !== '0' && !window.__clock });
  // the cast's models and the new ships in live 3D (opening-3d.js; Phex picked "Live 3D in the game"); ?cast3d=0 leaves
  // them out, a test page loads them only with ?cast3d=1
  const live3d = TEST ? q.get('cast3d') === '1' : q.get('cast3d') !== '0';
  opening = createOpening({ before: $('hud'), view: () => view, game: () => g, me: () => ME, slowFps: TEST ? 0 : undefined, voice,
    three: live3d ? createOpening3d({ host: null, base: '../' }) : null,
    gesture: () => enterFull(),   // Phex: "has to enter full screen mode first": the tap that begins it goes full screen
    galaxy: galView ? { gv: galView, open: () => galOpenFn?.(), close: () => galCloseFn?.(), get home() { return galHere >= 0 ? galHere : galView.home; }, name: (id) => galaxy?.systems[id]?.name ?? '' } : null,
    onEnd: () => { updateTop(); updateSkills(); } });   // no ask after it (Phex: "tap the belt in the end makes no sense at all")
  return opening;
}
// fromTap: it starts from a tap (Start, Replay), which went full screen already; else (the chill link) it waits
// behind a "Tap to begin" card, whose tap goes full screen and wakes the sound
function maybeOpening(fromTap = false) {
  if (g?.mode !== 'chill' || (TEST && !q.has('opening'))) return;
  const op = openingOf();
  if (q.get('opening') === 'again' || op.shouldPlay()) op.start({ wait: !fromTap });
}
$('opReplay').addEventListener('click', () => { if (!running || g.mode !== 'chill') return; closeMenu(); enterFull(); openingOf().start(); });
newGame(TEST ? 7 : Number(q.get('seed')) || ((Math.random() * 1e9) | 0), SETUP, gameMode === 'rift' ? riftTeam : autoMatch || teamSize);
showNet(); showTab('setup'); showLobby();
// the start screen connects by itself; a shared match link (?match, ?rift) goes on into its match when the server answers
if (SETUP && !q.has('galaxy')) setTimeout(openNet, 400);   // a moment for a test page to put its made-up socket in
if (!SERVER) autoMatch = 0;
// The version on the start screen (Phex: "lets add a version number visible on the start screen. also for
// prebuilds the build number"). The released game (under /lms/) shows the game's version and its build; main's
// page, the preview, says Preview with the build, commit and time. The build comes from version.js, stamped by
// the Pages workflow, fetched fresh each time (a cached copy would show an old build).
const RELEASED = /\/lms\/games\//.test(location.pathname);
function versionLine(v, released = RELEASED) {
  const at = v && new Date(v.at), when = at && !Number.isNaN(at.getTime()) ? ` · ${at.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '';
  if (!v) return `v${GAME_VERSION} · local copy`;
  return released ? `v${GAME_VERSION} · build ${v.build}` : `Preview · v${GAME_VERSION} · build ${v.build} · ${v.sha}${when}`;
}
let galaxy = null, galView = null, galHere = -1, verText = '', galaxyIn = () => {}, galStatus = () => {};   // the galaxy (?galaxy, below) shows the version too
const showVersion = (v) => { const t = versionLine(v); $('verMark').textContent = t; $('verMark').classList.toggle('preview', /^Preview/.test(t)); verText = t; galView?.version(t); };
showVersion(null);
import(`../../version.js?t=${Date.now()}`).then(({ VERSION }) => showVersion(VERSION)).catch(() => {});
// Old files (docs/fresh-files.md): a page from an old cached copy says so beside the version, tap reloads it.
// In the game's top bar too: ?galaxy (and ?chill, ?match) start without the start screen (Phex: "we got a direct start into galaxy ... maybe add it there too?").
checkFresh().then((f) => { freshButton(f, $('verMark'), { where: 'after' }); freshButton(f, $('top')); }).catch(() => {});
// ---------- the chill galaxy, step 1 (Phex: "yes plan the galaxy. lets say ... 400 systems with spiral arms?") ----------
// Chill is the galaxy (docs/lms/galaxy.md): Play goes into it from the start screen, the shared link (?chill, ?galaxy)
// straight. The galaxy view over the game; offline its Jump starts that system here.
if (q.has('hall')) hallOpen();
if (q.has('hangar')) hangarView.open(looks, q.get('hangar') || undefined);
function makeGalaxy() {
  if (galaxy) return;
  galaxy = buildGalaxy(Number(q.get('galaxy')) || 1);
  // the galaxy takes the map's place under the game's own HUD; only the skills switch
  // (Phex: "we want a consistant HUD just switch buttons"), the picked system is told on the map itself
  galView = createGalaxyView(document.body, galaxy, { team: 0, gl: q.get('gl') !== '0', before: $('hud'), onPick: () => galButtons(), onShare: (sys) => sharePlace({ sys, x: null, y: null }) });
  const b = document.createElement('button'); b.className = 'pt-disc'; b.id = 'cam-galaxy'; b.title = 'The galaxy: 440 systems, four islands';
  $('compass').prepend(b); dotIcon(b, 'galaxy'); discLabel(b, 'Galaxy');
  const GK = [['gk-home', 'home', 'Your home system', 'Home'], ['gk-whole', 'whole', 'The whole galaxy', 'Galaxy'],
    ['gk-route', 'target', 'Route: the lanes from home to the picked system', 'Route'], ['gk-visit', 'teleport', 'Jump there: play the picked system', 'Jump'], ['gk-grid', 'grid', '', 'Grid']];
  for (const [id, icon, title, word] of GK) { const k = document.createElement('button'); k.className = 'pt-disc gk'; k.id = id; k.title = title; $(id === 'gk-home' ? 'compass' : 'skills').appendChild(k); dotIcon(k, icon); discLabel(k, word); }
  const galButtons = () => { const p = galView.picked; $('gk-route').disabled = p < 0 || p === galView.here; $('gk-visit').disabled = p < 0 || (!!net?.gal && p === galView.here); galHomeFn(); };
  // 🌌 toggles, and says which way (Phex: "the galaxy button has to toggle. clearly recognizeable. different symbol.
  // different color for insystem view and galaxy map"): in a system it shows the galaxy in lilac, on the galaxy map
  // the star system in amber, ringed amber
  const galToggle = (on) => { b.classList.toggle('on', on); dotIcon(b, on ? 'system' : 'galaxy'); discLabel(b, on ? 'System' : 'Galaxy');
    b.title = on ? 'Back to your system' : 'The galaxy: 440 systems, four islands'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on)); };
  // the minimap hides on the galaxy map (Phex: "the minimap makes no sense in the galaxy view"); the side board takes its corner
  const openGal = () => { placeCard.close(); if (builtView.isOpen) builtToggle(false); if (wingView.isOpen) wingView.close(); if (mercView.isOpen) mercView.close(); insideDoor.close(); toMap(); galView.open(galHere >= 0 ? galHere : galView.home); document.body.dataset.galaxy = ''; $('minimap').style.visibility = 'hidden'; galButtons(); galToggle(true); insideAt = 0; hud.place(); hud.gauges.fit(); };
  const closeGal = () => { galView.close(); delete document.body.dataset.galaxy; $('minimap').style.visibility = ''; galToggle(false); hud.place(); hud.gauges.fit(); };   // the map's discs and the thumb come and go: place them, the counters fit again
  b.addEventListener('click', () => (galView.isOpen ? closeGal() : openGal()));
  // Home is Inside while your home is the system in focus: picked, near and on the screen (Phex: "when home and focus are equal, it could show instead the inside icon")
  let homeIn = false; galHomeFn = () => { const me = g.P(ME), on = g.mode === 'chill' && !!me && !me.away && galView.atHome; if (on === homeIn) return; homeIn = on; if (on) insideAt = performance.now();
    const k = $('gk-home'); dotIcon(k, on ? 'inside' : 'home'); discLabel(k, on ? 'Inside' : 'Home'); k.title = on ? 'Inside your mothership: its rooms' : 'Your home system'; k.setAttribute('aria-label', k.title); };
  $('gk-home').addEventListener('click', () => { if (!homeIn) { galView.goHome(); galHomeFn(); } else if (performance.now() - insideAt > 350) { closeGal(); goInside(); } });
  $('gk-whole').addEventListener('click', () => galView.whole());
  // the tactical map's layers (Phex: "in game this is the default galaxy map but the grid also can be switched off"): each tap one less, then all again
  const GRID = { grid: ['Grid', 'The map: sectors and every system\'s border. Tap: sectors only'], sectors: ['Sectors', 'The map: sectors only. Tap: the stars alone'], stars: ['Stars', 'The map: the stars alone. Tap: sectors and every system\'s border'] };
  const gridTo = (l) => { galView.setLayer(l); const k = $('gk-grid'), [word, title] = GRID[galView.layer]; discLabel(k, word); k.title = title; k.setAttribute('aria-label', title); k.classList.toggle('on', galView.layer !== 'stars'); };
  gridTo(kept('lms.galgrid')); $('gk-grid').addEventListener('click', () => { gridTo(LAYERS[(LAYERS.indexOf(galView.layer) + 1) % LAYERS.length]); keep('lms.galgrid', galView.layer); });
  $('gk-route').addEventListener('click', () => galView.showRoute());
  $('gk-visit').addEventListener('click', () => galVisit(galaxy.systems[galView.picked]));
  galVisit = (s) => { if (!s) return;
    // online (step 2): the jump goes to the server, which puts you in that system's match (Phex: "for now the
    // server is in "exploration phase". meaning players can teleport anywhere as they like for free")
    if (net?.gal) { const shut = net.explore ? [] : [...border(galaxy, g.P(ME).team, s.id), ...crossing(galaxy, net.sys, s.id).filter((w) => !net.opened?.has(w))];
      if (shut.length) { hint(shutWhy(shut[0]), 4000); return; }
      const r = g.jump(ME, s.id); if (!r.ok) { hint(r.why, 3000); return; } closeGal(); hint(`Jumping to ${numbered(s)}…`, 3000); return; }
    galHere = s.id; closeGal(); newGame(s.seed, false, teamSize, 'chill', { galaxy: { gal: galaxy, here: s.id, explore: true } }); $('start').hidden = true; g.begin(); running = true; updateTop(); updateSkills();
    hint(`${numbered(s)}: ${s.heart ? 'the middle of the galaxy' : s.aerie != null ? `${TEAMS[s.aerie]?.name ?? 'a team'}'s Aerie, the Merc dock` : s.zone === 'core' ? 'in the core' : s.zone === 'inner' ? 'a battle zone' : s.zone === 'wild' ? `${TEAMS[s.arm]?.name ?? 'a team'}'s wilds` : `${TEAMS[s.arm]?.name ?? 'an'} island`}`); arrived(); };
  // online: you are where the server says (onStart), seen from your own arm
  galaxyIn = (n) => {
    if (n.gal.seed !== galaxy.seed) hint(`The server plays galaxy ${n.gal.seed}, this page shows ${galaxy.seed}`, 4000);
    galView.setTeam(g.P(ME).team); galView.setHere(n.sys); galView.setKnown(n.found); galView.setOpened(n.opened); galView.setWar(n.war); galView.setHalls(n.halls); galHere = n.sys;
    if (galView.isOpen && !opening?.isOn) closeGal();   // the opening scene closes it itself
    if (dockNext) setTimeout(dockHere, 200);   // the Mercs page's hot link: arrived in your Aerie
    const s = galaxy.systems[n.sys]; if (s) hint(`${numbered(s)}: ${s.heart ? 'the middle of the galaxy' : s.aerie != null ? 'the Aerie, the Merc dock' : s.zone === 'core' ? 'in the core' : (/^[aeiou]/.test(s.zone) ? 'an ' : 'a ') + s.zone + ' system'}`, 3000);
    arrived();
  };
  // the connection, quietly (Phex: a pill "Can't reach the server" every 2 s "needs a better solution"): while it
  // waits a dotted amber ring turns round 🌌 and the galaxy map says how long; you play your home offline meanwhile
  // and go online by yourself when the server answers (choice: what you did offline stays offline)
  galStatus = (st) => {
    const wait = st.state !== 'online';
    if (wait) b.dataset.net = 'wait'; else delete b.dataset.net;
    galView.status(wait ? () => { const s = Math.floor((performance.now() - st.since) / 1000), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      return s < 120 ? `Offline · waking the galaxy server · ${t}` : `Offline · the galaxy server does not answer, still trying · ${t}`; } : null);
    b.title = wait ? 'Offline: the galaxy server is waking up. Tap for the galaxy' : galView.isOpen ? 'Back to your system' : 'The galaxy: 440 systems, four islands';
  };
  galOpenFn = () => { openGal(); galView.pick(-1); }; galCloseFn = closeGal; galShowFn = openGal;
  galView.version(verText);
}
// into the galaxy: you start in your home system, playing at once, and go online by yourself when the server answers
// (side: the team picked for it, null: as the server has you; tap: it came from a tap, so full screen and sound are there)
function enterGalaxy({ tap = false, side = null } = {}) {
  makeGalaxy();
  galView.setTeam(sideOf('chill')); galHere = galView.home;
  newGame(galaxy.systems[galHere].seed, false, teamSize, 'chill', { galaxy: { gal: galaxy, here: galHere, explore: true } }); $('start').hidden = true; g.begin(); running = true;
  galShowFn();
  if (!isOffline()) {
    if (lobby) { conn.galaxy(netName(), side); hint('Into the galaxy…', 3000); }
    else { autoGalaxy = true; galSide = side; galStatus(conn?.status ?? { state: 'connecting', since: performance.now() }); if (tap) openNet(); else setTimeout(openNet, 400); }   // a moment for a test page to put its made-up socket in
  }
  maybeOpening(tap);
  updateTop(); updateSkills();
}
if (q.has('galaxy')) enterGalaxy();
// ---------- testers (docs/lms/testers.md; Phex: "Before we release I need a testers badge. That shall be connected
// to people with a code. We keep it simple for now 1234") ----------
// The tester disc round your frame: without the badge the name field takes the code, with it the Tester tab opens.
// The badge: on the frame's corner, before your name in the chat; online the others see it there and in who is in.
const testerTab = createTesterTab({ $, hint,
  info: () => ({ g, me: ME, net, server: SERVER, version: verText, released: RELEASED, seed: net ? null : seedNow, sysName: galaxy?.systems[net?.sys ?? galHere] ? numbered(galaxy.systems[net?.sys ?? galHere]) : '' }),
  setSpeed: (v) => { speed = net ? 1 : v; }, onChange: () => showTester() });
function showTester() {
  const on = isTester();
  $('avBadge').hidden = !on; 
  $('meTester').title = on ? 'Tester: report a bug, game speed' : 'Testers: type the tester code';
  testerTab.show();
  if (!on && document.querySelector('#tabs [data-tab="tester"].on')) showTab(menuOpen ? (net ? 'who' : 'how') : 'setup');
}
function tryCode() {
  const f = $('meCode'), code = f.value.trim(); f.value = '';
  if (!unlock(code)) { hint('That is not the tester code', 2200); return false; }
  conn?.tester?.(code);   // online the server checks it too, and tells the others
  showTester(); hint('Tester badge on: the Tester tab is in the menu', 3000);
  return true;
}
function openTester() {
  if (running) openMenu(); else $('start').hidden = false;
  showTab('tester');
}
$('meTester').addEventListener('click', () => {
  if (isTester()) { closeProfile(); openTester(); return; }
  const f = $('meCode').form; f.hidden = !f.hidden; if (!f.hidden) { $('meCode').value = ''; $('meCode').focus(); f.scrollIntoView({ block: 'nearest' }); }
});
$('meCode').form.addEventListener('submit', (e) => { e.preventDefault(); if (tryCode()) closeProfile(); });
showTester();
updateTop(); updateSkills();
// ---------- the logo (logo.js, docs/lms/logo.md): a tap plays its film; by itself it plays once a visit, as the start screen opens ----------
// ---------- loading first (boot.js, docs/lms/start-screen.md): the ships, your fleet, the factions' pictures and the film's own ----------
const logoFilm = () => playLogo($('logo'), { while: () => !$('start').hidden });
const logoStill = stillLogo($('logo'));
if (!$('boot').hidden) {
  const { team } = g.P(ME);
  boot = bootScreen($('boot'), { still: () => !$('start').hidden, progress: () => shipArt,
    parts: [loadShipArt().then(() => shipArt.all), loadFleet(team, myFleet()), logoStill, logoStill.then(readyLogo), ...[...document.querySelectorAll('#factions img')].map((i) => i.decode())] });
}
logoStill.then(() => boot?.done).then((how) => {
  const alone = q.has('logo') || (!TEST && !q.has('clock') && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  let seen = null; try { seen = sessionStorage.getItem('lms.logo'); } catch { /* no storage: play it */ }
  if (!alone || $('start').hidden || (seen && !q.has('logo')) || how === 'skipped' || how === 'late') return;   // still loading: it would stutter
  if (!q.has('logo') && openingComes()) return;   // the opening film comes now, and ends with the name
  try { sessionStorage.setItem('lms.logo', '1'); } catch { /* fine */ }
  return logoFilm();
}).catch((e) => { $('logo').textContent = 'LAST MAN STANDING'; $('logo').classList.add('plain'); console.warn('logo', e); });
// the notice comes up once everything is loaded and the film is over, only over the start screen: who goes straight into a game by a link
// sees it the next time. Test pages only with ?notice, the promo's player never
if (q.has('news')) showTab('news');   // ?news: a link straight to it
const noticed = (async () => {
  if ((TEST && !q.has('notice')) || window.__clock) return;
  await logoStill.catch(() => {}); await boot?.done;
  do await new Promise((r) => setTimeout(r, 200)); while (logoPlaying());
  if (!$('start').hidden && !menuOpen && !running && tabNow !== 'news' && !autoGalaxy && !autoMatch) news.ask();
})();
// the opening film: by itself at every start until it is switched off (Phex), on the plain start screen (a friend's link goes straight to the friend),
// after the notice; its switch and the film again under How to play. It asks first who saves data, wants less motion or did not wait for the loading
noticed.then(() => logoStill).then(() => boot?.done).then((how) => new Promise((r) => setTimeout(() => r(how), TEST ? 0 : 400))).then(async (how) => {
  while (logoPlaying() || !$('notice').hidden) await new Promise((r) => setTimeout(r, 250));
  if (openingComes()) storyDoor.start({ ask: how === 'skipped' || how === 'late' || !!navigator.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches, after: showAlways });
}).catch(() => {});
$('storyReplay').addEventListener('click', () => { enterFull(); storyDoor.open('opening', showAlways); });
$('storyAlways').addEventListener('click', () => { storyDoor.setAlways(!storyDoor.always); showAlways(); });
showAlways();
$('logo').addEventListener('click', () => { if (logoPlaying()) logoPlaying().stop(); else logoFilm(); });
if (TEST) {
  if (!SETUP) { $('start').hidden = true; running = true; }
  window.__lms = { peopleView, translate, news, get boot() { return boot; }, get logoFilm() { return logoPlaying(); }, music, aerieView, brawlDoor, simDoor, insideDoor, ship, storyDoor, aerieShow, gauges, hud, hudAudit, hint, galaxyServer, builtView, builtToggle, get planetCard() { return planetCard; }, planetOpen, watchView, fightPage, placeCard, goPlace, hereSys, wingView, wingToggle, mercView, mercToggle, mercTarget, hallView, hallOpen, hangarView, get commander() { return commander; }, card, looksGot, wingGot, get looks() { return looks; }, get miniGame() { return miniGame; },
    g, bots, view, targetAt, tapMap, miniToWorld, showTab, guide, showFull, askReset() { askShown.clear(); }, openRing, closeRing, closeAim, overview, ownWin, get ringFid() { return ringFid; }, get brkPid() { return brkPid; }, drawMini, drawEdge, edgeState, TICK, drawBetween, snapFleets,
    get acc() { return acc; },
    set acc(v) { acc = v; },
    get mode() { return mode; },
    set speed(v) { speed = v; },
    get running() { return running; },
    get net() { return net; },
    get conn() { return conn; },
    chat, openMenu, closeMenu, testerTab, showTester,
    get speed() { return speed; },
    get menuOpen() { return menuOpen; },
    get ME() { return ME; },
    set running(v) { running = v; },
    refresh() { updateSide(); updateSkills(); updateTop(); updateAsks(); },
    boostFleets,
    newGame,
    get game() { return g; },
    get seedNow() { return seedNow; },
    get galaxy() { return galaxy; },
    get galView() { return galView; },
    get galHere() { return galHere; },
    enterGalaxy, pickFaction, sides, get offline() { return isOffline(); }, get lobby() { return lobby; },
    versionLine, showVersion,
    get opening() { return opening; }, openingOf, maybeOpening,
  };
}
requestAnimationFrame(loop);

// ---------- the app (android/lms): a newer build of it ----------
// The shell's page (DiceActivity) calls diceUpdate({latest, mine, build, name})
// when a newer Last Man Standing is out (and diceUpdating for each step): then
// Pointella's speech bubble (games/dice-update.js) says so under the top bar,
// a tap updates (Android.update). Loaded only once the app calls.
let updLoad = null;
function loadUpdate() {
  // under the top bar, which takes two lines on a narrow screen
  const place = () => { $('upd').style.top = `${Math.round($('top').getBoundingClientRect().bottom + 8)}px`; };
  updLoad ??= import('../dice-update.js').then(({ startDiceUpdate }) => {
    place(); window.addEventListener('resize', place);
    window.__lmsUpd = startDiceUpdate({ el: $('upd') });
  });
  return updLoad;
}
window.diceUpdate = (m) => { window.__diceUpdate = m; return loadUpdate(); };
window.diceUpdating = (s) => { window.__diceUpdating = s; return loadUpdate(); };
if (window.__diceUpdate || window.__diceUpdating) loadUpdate();
window.__started = true; // the app: these pages run (WebSet.java goes back to its own ones without this)
