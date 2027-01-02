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
// ?test: no start screen, seed 7, window.__lms = { missionsView, g, bots, view, ui, TICK, drawBetween, ... }.
// ?test&setup: the same, but with the setup screen.
// ?seed=N picks the map's seed.
// ?galaxy: the chill galaxy, step 1 (docs/lms/galaxy.md): opens the galaxy view, 🌌 brings it back; Visit plays
// that system as a chill world of your own. Behind this link only until it goes online.
// ?opening: on a test page, the chill opening scene plays as it would for a player (?test leaves it out); ?opening=again: also when
// it was seen before (docs/lms/opening.md).
// Online play uses SERVER_URL; ?online: the server this page came from; ?dev: the dev server, with main's newest version; ?server=wss://...: another one (?test: none unless asked).

import { PRACTICE, practiceUrl } from './practice.js';   // first: it says what localStorage is
import { longTag } from './wings.js';
import { createGame, defaultPlayers, TYPE_IDS, TEAMS, RULES, FLAG_IDS } from './rules.js';
import { createBots } from './bots.js';
import { createView, teamColor } from './view.js';
import { dotIcon, dotIcons, ti, iconTime } from '../../ui/icons.js';
import { fullKey, iconText } from './words.js';
import { createLanguageKeys } from './language.js';
import { createGuide } from './guide.js';
import { createNet } from './net.js';
import { VERSION as GAME_VERSION } from './sync.js';
import { createChat } from './chat.js';
import { createTranslate } from './translate.js';
import { createHud, hudAudit, insets, discLabel } from './hud.js';
import { createOwnWindow } from './own-window.js';
import { createPictureFit, shrink } from './picture-fit.js';
import { STRUCT, kOf, ownKind } from './build.js';
import { buildGalaxy, ZONES } from './galaxy.js';
import { createGalaxyView, LAYERS } from './galaxy-view.js';
import { createFps, gpuName } from '../../ui/fps.js';
import { createBuiltView } from './built-view.js';
import { createPlanetCard, findText } from './planet-card.js';
import { cleanScans } from './scan.js';
import { createWingView } from './wing-view.js';
import { createMercView } from './merc-view.js';
import { rosterOf } from './mercs.js';
import { createHallView } from './hall-view.js';
import { packRecipe, unpackRecipe, costOf } from './hall.js';
import { createHangarView } from './hangar-view.js';
import { createDepot } from './depot.js';
import { createProfile } from './profile.js';
import { createStaffView } from './staff-view.js';
import { cleanStaff, passStaff } from './staff.js';
import { createPointsView } from './points-view.js';
import { levelAt, levelNews } from './levels.js';
import { powerOf, COINS, cleanPoints, cleanDeeds, cleanShow, passPoints } from './points.js';
import { createCrewView } from './crew-view.js';
import { CAST } from './cast-dots.js';
import { COMMANDER_PIC, cleanCommander, loadCommander, nameOf, outfitFor, owned, packCommander, portraitOf, saveCommander } from './commander.js';
import { fleetOk, loadPicks, savePicks } from './fleets.js';
import { loadFleet, loadShipArt, shipArt } from './ship-art.js';
import { mapCovered } from './covers.js';
import { bootScreen } from './boot.js';
import { createNews } from './news-tab.js';
import { NEWS } from './calendar.js';
import { createCommanderCard } from './commander-card.js';
import { GEAR, SCHEMES } from '../../src/chars/gear/gear.js';
import { newCollection, cleanCollection, takeLoot, rollLoot, wingLooks, decoOf, ownsGear, OWN } from './treasure.js';
import { hallSite, nearHall } from './hall-site.js';
import { createAerieView } from './aerie-view.js';
import { createBrawlDoor } from './brawl-door.js';
import { createFairView } from './fair-view.js';
import { createStandHost } from './stand-host.js';
import { createMarketHost } from './market-host.js';
import { createGameDoor } from './fair-doors.js';
import { createRaceHost } from './race-host.js';
import { createArenaHost } from './arena-host.js';
import { ferryOf } from './travel.js';
import { FAIRS, MARKET } from './fairs.js';
import { createStoryDoor } from './story-door.js';
import { createSimDoor } from './sim-door.js';
import { createInsideDoor } from './inside-door.js';
import { createShipLevel } from './ship-level.js';
import { createWatchView } from './watch-view.js';
import { createFightPage } from './fight-page.js';
import { createSystemPage } from './system-page.js';
import { enterFull } from '../../ui/fullscreen.js';
import { createPlaceCard } from './place-card.js';
import { createWhaleCard } from './whale-card.js';
import { createMissions } from './missions-host.js';
import { createMissionsView } from './missions-view.js';
import { createDayClock } from './day-clock.js';
import { createFlags } from './marks-view.js';
import { createPartner } from './partner.js';
import { createRally } from './rally-view.js';
import { createPeopleView } from './people-view.js';
import { SERVER_URL } from './server-url.js';
import { openSignIn } from './sign-in.js';
import { createKept, findPlaces, longText, shortText } from './places.js';
import { checkFresh, freshButton } from '../../ui/fresh.js';
import { RIFT, riftPlayers } from './rift.js';
import { HOW } from './how.js';
import { stillLogo, playLogo, readyLogo, logoPlaying } from './logo.js';
import { isTester, unlock, forget, testerCode, createTesterTab } from './tester.js';
import { createOpening } from './opening.js';
import { createOpening3d } from './opening-3d.js';
import { createRepairView, roomOf } from './repair-view.js';
import { broken } from './repair.js';
import { createVoice } from '../../src/chars/voice.js';
import { createMusic, musicButton } from '../../src/audio/music.js';
import { clock, inLang, language, num, race, t as txt, tn as txn, translate as translatePage } from '../../ui/text.js';
import { createFleetBar } from './fleet-bar.js';
import { gearPower } from './staff.js';
import { createPartNews } from './staff-hints.js';
import { createSkills } from './skills-view.js';
import { createAsks } from './asks-view.js';
import { createAim } from './aim.js';
import { createSetup } from './setup-view.js';
import { createMinimap } from './minimap.js';
// what this page shares with its parts (fleet-bar.js, skills-view.js, asks-view.js, aim.js, setup-view.js, minimap.js): always as it is now
const ui = {
  get $() { return $; }, get ME() { return ME; }, get g() { return g; }, get view() { return view; }, get hint() { return hint; }, get closeAim() { return closeAim; },
  get clampCam() { return clampCam; }, get fightPage() { return fightPage; }, get mode() { return mode; }, set mode(v) { mode = v; },
  get focusHome() { return focusHome; }, get unhint() { return unhint; }, get closeRing() { return closeRing; }, get tpClose() { return tpClose; },
  get tpStart() { return tpStart; }, get tpOpen() { return tpOpen; }, get toMap() { return toMap; }, get seenHelp() { return seenHelp; },
  get fleetOf() { return fleetOf; }, get boostFleets() { return boostFleets; }, get updateSide() { return updateSide; }, get mercToggle() { return mercToggle; }, get fairOpen() { return fairOpen; },
  get MAX_Z() { return MAX_Z; }, get net() { return net; }, get planetCard() { return planetCard; }, get planetOpen() { return planetOpen; },
  get toggle() { return toggle; }, get openRing() { return openRing; }, get skills() { return skills; }, get setMode() { return setMode; },
  get foldBuild() { return foldBuild; }, get openBuild() { return openBuild; }, openBuilt(sid) { builtToggle(true); builtView.show(sid); }, get openBrk() { return openBrk; }, get closeBrk() { return closeBrk; },
  get overview() { return overview; }, get missions() { return missions; }, get missionsView() { return missionsView; }, get hereSys() { return hereSys; }, get sysInfo() { return sysInfo; }, get goPlace() { return goPlace; }, get watchView() { return watchView; }, get fightTap() { return fightTap; }, get placeCard() { return placeCard; }, get whaleCard() { return whaleCard; }, get flags() { return flags; }, get rally() { return rally; },
  get card() { return card; }, get opening() { return opening; }, get PLAY_TEAM() { return PLAY_TEAM; }, get isOffline() { return isOffline; },
  get teamSize() { return teamSize; }, get seedNow() { return seedNow; }, get battleSize() { return battleSize; }, get riftTeam() { return riftTeam; },
  get takeSide() { return takeSide; }, get setFleet() { return setFleet; }, get shipPicks() { return shipPicks; }, get myFleet() { return myFleet; },
  get newGame() { return newGame; }, get updateSkills() { return updateSkills; }, get updateTop() { return updateTop; }, get MC() { return MC; },
  get showTab() { return showTab; }, get showLobby() { return showLobby; },
};


const q = new URLSearchParams(location.search);
// Phex 2026-12-19 (card): "Galaxy on for chill": the chill link (?chill) opens the galaxy, online with everyone
if (q.has('chill')) { q.delete('chill'); q.set('galaxy', ''); }
if (PRACTICE) for (const k of ['galaxy', 'match', 'rift', 'room', 'mode', 'news', 'server', 'online', 'opening', 'logo', 'notice', 'story']) q.delete(k);   // the start again (practice.js): only that
const TEST = q.has('test');
const SETUP = !TEST || ['setup', 'match', 'rift'].some((k) => q.has(k)) && !q.has('galaxy');   // the test pages start at once, unless they ask for the start screen or for a shared match
const $ = (id) => document.getElementById(id);
const wordsIn = (el) => { for (const n of el.childNodes) if (n.nodeType === 3) { const s = n.data.trim(); if (s) n.data = n.data.replace(s, () => inLang(s)); } else wordsIn(n); };   // finished English texts of the shared parts
translatePage(document.body);   // the page's fixed words, before any name goes in (docs/lms/languages.md)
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
  if (gm === 'chill') { g.P(ME).xp = ship?.own() ?? 0; ownPoints(g.P(ME)); g.P(ME).scanned = cleanScans(ownScans()[more.galaxy?.here]); }   // without a server the phone keeps your level, points and badges
  showGame();
}
// everything on the page that belongs to one game, for the game g
function showGame() {
  ship.fresh();
  document.body.dataset.mode = g.mode;   // chill hides the score, the clock and the fight skills (lms.html)
  tabsNow(); howFor(g.mode); if ($('cam-galaxy')) $('cam-galaxy').hidden = g.mode !== 'chill';
  // the map's dots on the GPU (gl-dots.js, docs/lms/performance.md); ?gl=0 draws them all on 2D as before
  const vo = { me: ME, gl: q.get('gl') === '0' ? null : $('mapgl'), sky: q.get('sky') };
  if (view) { const cam = view.cam; view = createView($('map'), g, vo); Object.assign(view.cam, cam); } else view = createView($('map'), g, vo);
  view.tagOf = (pid) => net?.tags?.get(pid) ?? '';   // Wing tags over motherships (docs/lms/wings.md)
  view.decoOf = (pid) => (pid === ME ? myDeco : net?.decos?.get(pid) ?? null);   // treasure looks (treasure.js): yours, and others' online (step 4b)
  view.fleetOf = fleetOf;   // the ships each player picked (fleets.js)
  view.flags = (ctx, t) => { rally.draw(ctx, t); flags.draw(ctx, t); }; if (flags?.isOpen) flags.close();   // flags on the map
  view.faceOf = faceOf;   // the commanders others show (docs/gear.md)
  view.hall = hallSite(net?.hall);
  setTimeout(aerieShow, 0);   // (after the page's set-up: showGame runs during it too)   // a Wing hall place or the own-hall system: the hall standing there (docs/lms/wings.md step 3)
  view.field.wipe(1);
  planetOpen(-1);
  chat.game(g, ME, !!net);
  closeBrk(); fightPage?.reset(); $('cam-3d').hidden = !g.sys; placeCard?.close(); whaleCard?.close();
  focusHome(); systemPage?.reset();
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
function dropHint() {   // clear of the counters, the time of day and the orders: under what it would lie on
  const h = $('hint'); h.style.marginTop = h.style.marginBottom = ''; let down = 0;
  for (const el of [$('gauges'), $('dayClock'), $('orders'), $('rbar')]) {
    if (!el || (!el.offsetParent && getComputedStyle(el).position !== 'fixed')) continue;
    const a = h.getBoundingClientRect(), b = el.getBoundingClientRect(), foot = b.bottom + (el.id === 'orders' ? 14 : 0);   // the words under its discs
    if (b.height && a.left < b.right && a.right > b.left && a.top < foot && a.bottom > b.top) { down += Math.ceil(foot - a.top + 6); h.style.marginTop = `${down}px`; h.style.marginBottom = `${-down}px`; }   // both: its row stays as low as it was, or it would push the chat line off a low screen
  }
}
addEventListener('resize', () => { $('hint').style.marginTop = $('hint').style.marginBottom = ''; setTimeout(() => { if ($('hint').classList.contains('on')) dropHint(); }, 350); });   // the phone was turned: where it lay counts no more
function hint(text, ms = 2200) {   // :key: marks and "24 ore" come out as icons (icons.js iconText)
  $('hintText').innerHTML = iconText(text); dotIcons($('hintText'));
  $('hint').classList.add('on');
  dropHint();
  clearTimeout(hintTimer);
  if (ms) hintTimer = setTimeout(() => $('hint').classList.remove('on'), ms);
}
const unhint = () => { clearTimeout(hintTimer); $('hint').classList.remove('on'); };

// ---------- the HUD's buttons wear dot icons (Phex picked look B, Constellation) ----------
const HUD_ICONS = { 'sk-build': 'build', 'sk-teleport': 'teleport', 'sk-flag': 'flag', formAll: 'form', 'sk-shield': 'shield', 'sk-breaker': 'breaker', 'sk-fortify': 'fortify', 'sk-double': 'double',
  'sk-help': 'help', 'sk-view': 'whole', 'cam-home': 'station', 'cam-inside': 'inside', 'cam-out': 'station', 'cam-target': 'target', 'cam-3d': 'planet', 'cam-built': 'built', 'cam-aerie': 'aerie', 'cam-mail': 'mail', meWing: 'wing', 'cam-full': 'full', 'cam-help': 'menu', mePhoto: 'photo', mePick: 'pick', meNoPic: 'nopic', meShare: 'share', meMerc: 'merc', homeAll: 'home', boostAll: 'boost', all: 'all' };
for (const [id, key] of Object.entries(HUD_ICONS)) dotIcon($(id), key);
// a small word under each (Phex: "need a small font description beneath game icons"): one short word, the title says it whole
const HUD_WORDS = { 'sk-build': txt('Build'), 'sk-teleport': txt('Teleport'), 'sk-flag': txt('Flag'), formAll: txt('Together'), 'sk-shield': txt('Shield'), 'sk-breaker': txt('Breaker'), 'sk-fortify': txt('Fortify'), 'sk-double': txt('Double'), 'sk-help': txt('Ask help'), 'sk-view': txt('Map'),
  'cam-home': txt('Station'), 'cam-inside': txt('Inside'), 'cam-out': txt('Outside'), 'cam-target': txt('Last ask'), 'cam-3d': '3D', 'cam-built': txt('Built'), 'cam-aerie': txt('Aerie'), 'cam-mail': txt('Mail'), 'cam-full': txt('Full'), 'cam-help': txt('Menu'), homeAll: txt('Home'), boostAll: txt('Speed'), all: txt('All'),
  mePhoto: txt('Photo'), mePick: txt('Picture'), meNoPic: txt('Remove'), meShare: txt('Share'), meWing: txt('Wing'), meMerc: txt('Mercs') };
for (const [id, word] of Object.entries(HUD_WORDS)) discLabel($(id), word);
dotIcon($('brk'), 'breaker');
dotIcons(document);   // tabs, keys and icons in the menu's texts (data-ic)

// ---------- the chat (chat.js): your team's lines and the game's events ----------
// Translate, at the bottom of the chat's side (docs/lms/translate.md)
const translate = createTranslate({ ask: (m) => (conn?.translate ? conn.translate(m) : false), onChange: () => translateShow(), onNone: () => hint(txt('No translation right now: the lines stay as written'), 3000) });
function translateShow() { const b = $('chatTranslate'); b.hidden = !net || !translate.can; b.classList.toggle('lit', translate.on); b.setAttribute('aria-pressed', String(translate.on)); b.querySelector('em').textContent = translate.on ? txt('On') : txt('Off'); b.title = translate.on ? txt('What others write shows in your language. Tap: as they wrote it') : txt('What others write, in your language'); }
$('chatTranslate').addEventListener('click', () => translate.toggle());
const chat = createChat({ box: $('chat'), bar: $('chatBar'),
  onSend(text, to) {
    // offline (Phex missed the text line): it goes in your own tab; the bots don't read
    if (!net) { chat.message({ pid: ME, name: g.P(ME).name, text, to, tester: isTester() }); return true; }
    const ok = !!net.chat(text, to); if (!ok) hint(txt('Not connected: not sent')); return ok;
  },
  onWho: (who, name) => peopleView.person(who, name), dress: translate.dress,
  onLook(x, y) { view.cam.x = x; view.cam.y = y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100); clampCam(); },
  codes: () => (inGalaxy() ? galView.codes : null), nameOf: (sys) => galView.nameFor(sys), onPlace: (p) => goPlace(p) });
$('chatBar').addEventListener('click', () => chat.toggle(true));
$('chatClose').addEventListener('click', () => chat.toggle(false));

// ---------- the fleet sidebar and a fleet's ring (fleet-bar.js) ----------
const bar = createFleetBar(ui), { buildSide, boostFleets, toggle, updateSide, selectAll, openRing, closeRing, updateRing } = bar;

// ---------- the skills and what is built (skills-view.js) ----------
const skills = createSkills(ui), { setMode, foldBuild, openBuild, updateBuild, openBrk, closeBrk, updateBrk, fightItems, updateSkills } = skills;

// ---------- top bar ----------
let avReady = false, ownName = '';   // the avatar frame (below) is set up; your name as it is now
const hud = createHud(), gauges = hud.gauges;
const dayClock = createDayClock($('dayClock')), pointsView = createPointsView({ el: $('pts'), onTap: () => profile.open('points') });
// a battle's time left races down in hundredths, so it is never taken for the time of day under your frame (docs/lms/hud.md)
const clockEl = $('clock'), [clockM, clockH] = [document.createTextNode(''), document.createElement('small')]; clockEl.replaceChildren(clockM, clockH);
function updateClock() {
  if (g.mode === 'chill') return;
  const [m, h] = race(g.gameS - g.T - (running ? acc : 0), { hours: false }); if (clockM.data !== m) clockM.data = m; if (clockH.textContent !== h) clockH.textContent = h;
}
function updateTop() {
  if (avReady) showAvatar();
  dayClock.tick(); updateClock();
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

// ---------- help asks from your team (asks-view.js) ----------
// the daily missions (missions-host.js), in the Overview
const missions = createMissions({ game: () => g, me: () => ME, online: () => !!net, hint: (...a) => hint(...a), send: (m) => net?.job(m) });
const missionsView = createMissionsView({ before: $('hud'), missions, points: () => g?.P(ME)?.pts?.mp ?? 0, onGo(p) { planetOpen(-1); view.cam.x = p.x; view.cam.y = p.y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 900); clampCam(); }, hint: (...a) => hint(...a) });
const asks = createAsks(ui), { askShown, updateAsks, overview, war: warTab } = asks;

// ---------- what a tap on the map means (aim.js) ----------
const aim = createAim(ui), { tpClose, tpStart, tpOpen, targetAt, WORD, FIGHT_TAP, closeAim, updateAim, tapMap, clampCam } = aim;

// ---------- the start screen's choices (setup-view.js) ----------
const setup = createSetup(ui), { buildSetup, pickFaction, showShips, drawShipTile, closePick, updateSetup, drawTiles, sizesFor, showTeamSize, NET_SIZES, setTeamSize } = setup;

// ---------- the camera: your station, the last ask ----------
// 🏗: what you and your team built here (built-view.js; Phex: "plan an overview of built things in galaxy")
const builtView = createBuiltView({ before: $('hud'), nameFor: (sys) => (galView ? galView.nameFor(sys) || galView.codes[sys] : ''), game: () => g, me: () => ME, onClose: () => builtToggle(false), gl: () => q.get('gl') !== '0', isHome: () => galaxy != null && galView != null && galHere >= 0 && galHere === galView.home,
  sysName: () => (galaxy && galHere >= 0 ? galaxy.systems[galHere]?.name : ''),
  onDock(m) { const r = g.crew(ME, m); hint(!r.ok ? inLang(r.why) : m.do === 'dock' ? txt(':docked: Your mothership docks: one minute') : txt(':docked: Undocked'), 2600); },
  onAct(act, s) {   // the page's keys are rules commands (online they go to the server)
    if (act === 'arm') { hint(txt(':takedown: Tap again to take it down'), 3000); return null; }
    const r = g[act](ME, s.id);
    if (!r?.ok) { hint(r?.why ?? txt('not now'), 2400); return r; }
    const sum = (o) => Object.entries(o ?? {}).map(([k, n]) => `${n} ${txt(k)}`).join(', ');
    hint(act === 'repair' ? txt(':repair: Mending: {sum}', { sum: sum(r.cost) }) : act === 'defend' ? txt(':defend: {sent} on their way', { sent: r.sent ?? '' }) : act === 'upgrade' ? txt(':upgrade: Level {lv}: a convoy brings {sum}', { lv: r.lv, sum: sum(r.cost) }) : txt(':takedown: Taken down: +{sum}', { sum: sum(r.back) }), 2400);
    return r;
  },
  // online in the galaxy (step 3): the bar opens the sheet of your team's systems, from the server
  online: () => !!net?.gal && typeof conn?.built === 'function', ask: (sys) => conn?.built?.(sys), galaxy: () => galaxy, here: () => (net?.gal ? net.sys : galHere),
  // Repair all: online the server mends everything of yours in every system, as far as your bank pays; else what is here
  onMend() {
    if (net?.gal && conn?.mend) { conn.mend(); return; }
    const sum = {}; let n = 0, left = 0;
    for (const s of [...g.structs].filter((q) => q.owner === ME && ownKind(q.kind) && q.built && !(q.rep > 0) && q.hp < kOf(q).hp * 0.95).sort((a, b) => a.hp / kOf(a).hp - b.hp / kOf(b).hp)) {
      const r = g.repair(ME, s.id); if (!r.ok) { left++; continue; }
      n++; for (const [k, v] of Object.entries(r.cost)) sum[k] = (sum[k] ?? 0) + v;
    }
    mended({ n, left, cost: sum });
  },
  onJump(sys) { builtToggle(false); galVisit(galaxy?.systems[sys]); },
  // 👁 Watch (step 4): the server sends that system's game, net.js keeps a copy following it
  onWatch(sys, s) { if (!conn?.watch) return; watchWant = { sys, x: s?.x ?? 0, y: s?.y ?? 0 }; conn.watch(sys); },
  onLook(x, y) { builtToggle(false); view.cam.x = x; view.cam.y = y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100); clampCam(); } });
// the planet card: Fight the guard and Mine send your fleets at home (rules commands, like a send)
let planetT = 0;
// without a server this phone keeps what you scanned in each system, and the junk a scan brings (online the server does)
const SCANS_KEY = 'lms.scans', ownScans = () => { try { return JSON.parse(localStorage.getItem(SCANS_KEY)) ?? {}; } catch { return {}; } };
function onFind(e) {
  hint(txt('Your scan found {what}', { what: findText(e.find) }), 3000); if (net) return;
  if (e.find.kind === 'junk') { takeLoot(looks, `junk-${e.find.key}`); looksSaved(); }
  if (galHere >= 0) try { localStorage.setItem(SCANS_KEY, JSON.stringify({ ...ownScans(), [galHere]: g.P(ME).scanned })); } catch { /* only until the game closes */ }
}
planetCard = createPlanetCard({ before: $('hud'), game: () => g, me: () => ME, onClose: () => { view.planet = -1; }, onShare: (x, y) => sharePlace({ sys: hereSys(), x, y }), onFind, onAct(act, k, kind) {
  if (act === 'scan') {   // scan.js: once for each, for exploration points
    const r = g.scan(ME, k); if (r.ok) view.swept = { k, at: performance.now() }; else hint(inLang(r.why), 3000);
    return r;
  }
  if (act === 'up') {   // a planet upgrade (planets.md): build it, or raise it a level; the team bank pays (Phex)
    const s = g.structs.find((q) => q.kind === kind && q.on === k), q = g.sys.at(k), name = STRUCT[kind].name;
    const r = s ? g.upgrade(ME, s.id) : g.build(ME, kind, q.x, q.y);
    hint(r.ok ? txt(':build: {name}{more}: a convoy is on its way', { name, more: s ? txt(': level {lv}', { lv: r.lv }) : '' }) : `${name}: ${r.why}`, 2600);
    return r;
  }
  if (act === 'network') {   // the team bank pays (Phex); a convoy brings it, it must land before the guard wakes
    const q = g.sys.at(k), r = g.build(ME, 'network', q.x, q.y);
    hint(r.ok ? txt(':build: Suppression network: a convoy is on its way, it must land before the guard wakes') : txt('Suppression network: {why}', { why: inLang(r.why) }), 3000);
    return r;
  }
  const ids = g.fleets.filter((f) => f.owner === ME && f.state === 'home' && f.ships > 0).map((f) => f.id);
  const m = g.monsters.find((q) => q.on === k && q.alive), dep = (g.deposits ?? []).filter((d) => d.on === k && d.amt > 0).sort((a, b) => b.amt - a.amt)[0];
  const t = act === 'fight' ? (m && { kind: 'monster', id: m.id }) : (dep && { kind: 'deposit', id: dep.id });
  const r = !ids.length ? { ok: false, why: txt('no fleet at home') } : !t ? { ok: false, why: act === 'fight' ? txt('no guard to fight') : txt('nothing to mine') } : g.send(ME, ids, t);
  hint(r.ok ? txn(r.sent, '{n} fleet {what}', '{n} fleets {what}', { what: WORD[t.kind] }) : inLang(r.why), 2400);
  if (r.ok) updateSide();
  return r;
} });
let galVisit = () => {};   // the galaxy's Visit / Jump, set where the galaxy map is made
let watchWant = null;
const watchView = createWatchView({ before: $('hud'), onClose: () => watchStop(true), gl: () => q.get('gl') !== '0' });
function watchStop(back = false) { const stand = back && watchView.watched?.stand; conn?.unwatch?.(); watchView.stop(); watchWant = null; if (stand) fairOpen(); }   // from the stand back to its board
function watchGot(w) {   // net.js onWatch: a watched game arrived (or ended: null)
  if (!w) { if (watchView.watched?.stand) { watchView.stop(); fairOpen(); } else watchView.stop(); return; }
  if (w.stand) { fairView.close(); systemPage.leave(); watchView.start(w, { name: standHost.title }); watchPlace(); return; }
  if (watchWant?.sys !== w.sys) return;
  builtToggle(false); systemPage.leave();
  watchView.start(w, { name: galaxy?.systems[w.sys]?.name ?? '', team: g.P(ME).team, x: watchWant.x, y: watchWant.y });
  watchPlace();
}
function watchPlace() {   // the bar under the avatar and the minimap
  if (!watchView.isOn) return;
  const av = $('avatar').getBoundingClientRect(), mm = $('minimap').getBoundingClientRect();
  if (watchView.watched.stand) {   // nothing of your own beside it: on a wide screen it sits in the top row
    const L = Math.max(av.right, $('cam-full')?.getBoundingClientRect().right ?? 0) + 12, R = innerWidth - mm.left + 12;
    if (innerWidth - L - R >= 380) { watchView.place({ left: L, top: Math.round(mm.top), right: R }); return; }
  }
  watchView.place({ left: insets().left, top: Math.round(Math.max(av.bottom, $('dayClock').getBoundingClientRect().bottom, mm.bottom, $('gauges').getBoundingClientRect().bottom, $('cam-help').getBoundingClientRect().bottom + 12) + 10), right: insets().right });
}
addEventListener('resize', watchPlace);
// a fight's centre on the map (view.js drawFightMarks): its ring and the fight in 3D (fight-page.js, docs/lms/battles.md)
const fightPage = createFightPage({ before: $('hud'), ring: $('bfring'), game: () => g, me: () => ME, picked: () => g.P(ME).fleets.filter((f) => view.selected.has(f.id)), fleetOf: (pid) => fleetOf(pid), name: (pid) => (pid === ME ? txt('You') : g.P(pid).name), hint, sent: () => updateSide(), items: fightItems });
const markAt = (sx, sy) => view.fightMarks.find((m) => Math.hypot(m.x - sx, m.y - sy) < FIGHT_TAP) ?? null;
// the star system in 3D (system-page.js, docs/lms/system-3d.md): yours, to play in, or the one you Watch, to look at
const seenNow = () => (watchView.isOn ? watchView.view : view);
const systemPage = createSystemPage({ before: $('hud'), hint, map: $('map'), view: () => view, watching: () => watchView.isOn, busy: () => aim.holds || flags.holds, changed: () => { const k = $('cam-3d'), on = systemPage.plays; k.classList.toggle('on', on); k.ariaPressed = String(on); }, game: () => (watchView.isOn ? net?.watched?.g : g), me: () => (watchView.isOn ? watchView.me : ME), fleetOf: (pid) => (watchView.isOn ? null : fleetOf(pid)), hall: () => (watchView.isOn ? null : net?.hall ?? null), race: () => (watchView.isOn ? null : raceHost.live),
  name: (pid) => (watchView.isOn ? net.watched.g.P(pid).name : pid === ME ? txt('You') : g.P(pid).name), title: () => (watchView.isOn ? watchView.name : sysInfo(hereSys()).name) || txt('Star system'), from: () => { const v = seenNow(); return { x: v.cam.x, y: v.cam.y, span: Math.min(v.size.W, v.size.H) / v.cam.z }; } });
$('cam-3d').addEventListener('click', () => { closeRing(); closeBrk(); closeAim(); planetOpen(-1); fightPage.close(); placeCard.close(); whaleCard.close(); if (mode) setMode(null); if (systemPage.isOpen) systemPage.leave(); else systemPage.open(); });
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
  if (!chat.put(shortText(placeOf(p)))) hint(txt('Your text is full'), 2000);
}
const copyPlace = (p) => copyText(longText(placeOf(p)));
async function copyText(text) {
  let say = txt('Copied'), ms = 1400;
  try { await navigator.clipboard.writeText(text); } catch { say = text; ms = 5000; }
  if (peopleView.isOpen) peopleView.say(say); else hint(say, ms);   // the page lies over the hint
}
function showSpot(p) {
  if (galView?.isOpen) galCloseFn();
  lookEnd();
  if (p.x === null) return;
  planetOpen(-1); closeRing(); closeBrk(); fightPage.close();
  view.cam.x = p.x; view.cam.y = p.y; view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1100); clampCam();
  placeCard.open(p.x, p.y);
}
// the place in the middle of the map, as text
function lookedAt() { const c = view?.cam; return c ? shortText(placeOf({ sys: hereSys(), x: c.x, y: c.y })) : ''; }
// a place as somebody wrote it: 'Solcae C25 · 512:488'
function goText(text) { const p = findPlaces(text.toUpperCase(), inGalaxy() ? galView.codes : null)[0]; if (p) goPlace(p); }
function goPlace(p) {
  const here = hereSys();
  if (p.sys !== null && here === null) { hint(txt('That is in the galaxy: play Chill to go there'), 2600); return; }
  if (p.sys === null || p.sys === here) { if (p.x === null) hint(txt('You are in this system'), 1800); showSpot(p); return; }
  goNext = p.x === null ? null : p;   // another system: the galaxy map on it, Jump goes there
  if (!galView.sighted(p.sys)) { goNext = null; hint(txt('You have not discovered that system yet'), 3000); return; }
  placeCard.close(); whaleCard.close(); if (!galView.isOpen) galShowFn();
  galView.look(p.sys, Math.max(galView.cam.z, 6)); galView.pick(p.sys);
  hint(txt(':teleport: Jump takes you to {place}', { place: longText(sysInfo(p.sys)) }), 3000);
}
function arrived() { const p = goNext; goNext = null; if (p && p.sys === hereSys()) showSpot(p); }
const keptPlaces = createKept('lms.places', KEEPS ? localStorage : null), partner = createPartner(KEEPS ? localStorage : null, { wings: () => net?.wingState?.list }), flags = createFlags(ui, { kept: keptPlaces, here: hereSys, partner });
const rally = createRally(ui, { isTester });
// a whale: feed it (feed.js); the map shows the meal fly over and how it sings
const whaleCard = createWhaleCard({ before: $('bfring'), game: () => g, me: () => ME, view: () => view, onFeed(id) {
  const r = g.feed(ME, id); if (!r.ok) hint(inLang(r.why), 2800); return r; } });
const placeCard = createPlaceCard({ onFlag: (p) => flags.open(p), onFull: () => hint(flags.full(), 2600), before: $('bfring'), view: () => view, here: hereSys, info: sysInfo, kept: keptPlaces, onShare: sharePlace, onCopy: copyPlace, onGo: goPlace, onMail: (p) => peopleView.write({ text: shortText(placeOf(p)) }) });
const mended = ({ n, left, cost }) => hint(n ? txt(':repair: Mending {n}: {sum}', { n, sum: Object.entries(cost).map(([k, v]) => `${v} ${txt(k)}`).join(', ') }) + (left ? ' · ' + txt('not enough for {n} more', { n: left }) : '') : left ? txt('Not enough to pay for it') : txt('Nothing of yours needs it'), 3000);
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
const peopleView = createPeopleView({ before: $('hud'), dress: translate.dress, send: (m) => (conn ? (m.t === 'me' ? conn.me() : m.t === 'code' ? conn.newCode() : m.t === 'people' ? conn.people(m) : m.t === 'mail' ? conn.mail(m) : m.t === 'chains' ? conn.chains(m) : m.t === 'groups' ? conn.groups(m) : m.t === 'calendar' ? conn.calendar(m) : m.t === 'notices' ? conn.notices(m) : m.t === 'erase' ? conn.erase() : m.t === 'google' ? conn.google(m) : m.t === 'others' ? conn.others() : conn.recover(m.code)) : false), onCopy: copyText, bank: () => g?.P(ME) ?? {}, onMend: (t) => conn?.mend?.(t), onShow: (t) => goPlace({ sys: t.sys, x: t.x, y: t.y }), onPlace: goText, onGoogle: openSignIn, players: () => conn?.players?.() ?? [], onPlay: (id) => { if (!conn?.play(id)) peopleView.say(txt('That player is not on this phone any more')); }, onForget: (id) => conn?.forget(id),
  here: lookedAt, onAerie: () => { const s = galaxy?.aeries?.[g?.P(ME)?.team]; if (s != null) goPlace({ sys: s, x: null, y: null }); },
  pills: (node) => chat.pills(node), leads: () => ['founder', 'steward'].includes(net?.wingState?.mine?.role),
  sysText: (sys) => (galaxy ? sysInfo(sys).name ? numbered(galaxy.systems[sys]) : sysInfo(sys).code : ''), onGo: (sys) => goPlace({ sys, x: null, y: null }), colorOf: (team) => (team === null || team === undefined ? '' : teamColor(team)) });
const wingView = createWingView({ before: $('hud'), partner, send: (m) => conn?.wing?.(m), onHall: (mine) => hallOpen(mine), onCommander: (x) => card.open({ name: x.name, cmd: x.cmd, color: teamColor(g?.P(ME)?.team ?? 1), who: x.me ? null : x.who }), onWho: (x) => peopleView.person(x.who, x.name), onHangar: () => { wingView.close(); hangarView.open(looks); },
  ask: (m) => (m.t === 'notices' ? conn?.notices?.(m) : conn?.calendar?.(m)), onEvents: () => { wingView.close(); peopleView.open('events'); }, here: lookedAt, onShow: goText,
  onGive: (n) => { if (net?.sys == null) { hint(txt('Wings live in the galaxy online'), 3000); return; } const r = g?.giveWing?.(ME, n); if (r && !r.ok) hint(inLang(r.why), 3000); } });   // the Wing bank (step 3b): a logged command, online only
// the hall editor (docs/lms/wings.md step 2): until halls stand in the galaxy (step 3) a built hall is kept on the phone
const HALL_KEY = 'lms.hall';
const hallKept = () => { try { const v = localStorage.getItem(HALL_KEY); return v ? unpackRecipe(v) : null; } catch { return null; } };
const hallView = createHallView({ before: $('hud'), onHangar: () => { hallView.close(); hangarView.open(looks); },
  wing: () => { const m = wingView.state?.mine; return m ? { name: m.name, tag: m.tag, team: m.team, crest: m.crest, level: m.level, members: m.n, on: m.n } : null; },
  // online the Wing's hall is kept by the server (step 3): it stands on its place, or in your own-hall system
  onBuild(r) { const m = wingView.state?.mine;
    if (net?.sys != null && m) { const c = costOf(m.hall ? unpackRecipe(m.hall) : null, r);
      if (m.building) return { ok: false, why: txt('The hall is being built: wait for it') };
      if (c.ore > (m.bank ?? 0)) return { ok: false, why: txt('The Wing bank has {bank} ore: this needs {ore}', { bank: m.bank ?? 0, ore: c.ore }) };   // step 3b: the Wing bank pays
      conn?.wing?.({ do: 'hall', recipe: packRecipe(r), owned: wingLooks(looks) }); return { ok: true }; }
    try { localStorage.setItem(HALL_KEY, packRecipe(r)); } catch {} return { ok: true }; } });
// online: treasures are analysed only at your own Wing's hall, your mothership at its heart (Phex: "motherships have to
// teleport there to analyse them")
function analyseWhy() {
  if (net?.sys == null) return null;
  const mine = wingView.state?.mine, p = g?.P(ME);
  if (!mine) return txt('Join a Wing: treasures open at its hall');
  if (!mine.hall) return txt('Your Wing has no hall yet');
  if (net.hall?.id !== mine.id) return txt('Go to your Wing\'s hall to analyse');
  if (!p || !nearHall(g, p.x, p.y)) return txt('Fly your mothership to the hall\'s heart');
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
// the Depot (depot.js, docs/lms/depot.md): everything you own on one page, from your own window
const depot = createDepot({ before: $('hud'),
  state: () => { const p = g?.mode === 'chill' ? g.P(ME) : null; return { bank: p, treasures: p?.found ?? (p ? {} : null), looks, crest: !!commander.crest, color: teamColor(g?.P(ME)?.team ?? 1), fleet: myFleet(), coins: p?.pts?.coins ?? null }; },
  go: (kind) => ({ ...(g?.mode === 'chill' && galaxy?.fairs && { resources: toMarket, junk: toMarket }), looks: () => hangarView.open(looks), gear: () => hangarView.open(looks, 'commander'),
    // a hall to open them at: only online; without one the Wing page, where you join or build
    treasures: online() && !$('meWing').hidden ? () => { const m = wingView.state?.mine; if (m?.hall) hallOpen(m); else wingToggle(true); } : null })[kind] ?? null });
// the voices over the map, the crew's here and at the repairs: one player, so that nobody talks over another
let mapVoice = null; const theVoice = () => (mapVoice ??= createVoice({ base: '../', shapes: false, on: q.get('voice') !== '0' && !window.__clock }));
// the crew's stories (crew-view.js, docs/lms/crew.md): the first time you play a day Future says which of them wants to talk; you talk to them inside, or on the Crew page from your own window
const crew = createCrewView({ before: $('hud'), online: () => online() && !!conn?.tales, ask: (have, tell) => conn?.tales?.(have, tell), go: () => goInside(null), voice: theVoice,
  ready: () => running && !PRACTICE && (!TEST || q.has('tales')) && g?.mode === 'chill' && $('start').hidden && !repair.scene && !opening?.isOn && document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.id === 'map',
  onTalked: () => missions.talked(), onChange: () => { callers(); if (ownWin.isOpen) ownWin.refresh(); } });
setInterval(() => { crew.tick(); missions.tick(); }, 1500);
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
  try { if (cv) localStorage.setItem(COMMANDER_PIC, cv.toDataURL('image/jpeg', 0.86)); else localStorage.removeItem(COMMANDER_PIC); } catch { hint(txt('This phone would not keep the picture'), 2400); }
  showAvatar();
}
const commanderOff = () => { commanderSet({ ...commander, picture: false }); try { localStorage.removeItem(COMMANDER_PIC); } catch { /* private mode */ } };
// the Aerie's board (aerie-view.js, wings.md step 5): events to join, the teleporter to your Wing's hall; in your own Aerie
const myHall = () => {   // where the teleporter goes: your Wing's place, else your own-hall system (it shows your hall there)
  const m = wingView.state?.mine, team = g?.P(ME)?.team; if (!m?.hall || !galaxy || team == null) return null;
  const at = (net?.halls ?? []).find(([, tag]) => tag === m.tag); return at ? at[0] : galaxy.owns?.[team] ?? null;
};
// Brawl, from the board: you are your commander, with the pieces you own
const brawlMe = () => (commander.who ? { who: commander.who, outfit: owned(commander.who, outfitFor(commander, commander.who), (p) => (p === 'banner' ? !!commander.crest : ownsGear(looks, p))) } : {});
const brawlDoor = createBrawlDoor({ me: brawlMe });
const simDoor = createSimDoor({ me: () => ({ team: g.P(ME).team, ships: myFleet() }) });   // the battle simulator, from the board too
const insideDoor = createInsideDoor({ onClose: () => { delete document.body.dataset.inside; }, onBusy: (on) => { document.body.dataset.inside = on ? 'busy' : ''; }, onMend: () => repair.mend(), onTalk: (id) => crew.talk(id) });   // your mothership's rooms, from the left side, in Chill
const callers = () => insideDoor.callers(crew.news.map((id) => ({ id, label: txt('Talk to {name}', { name: CAST[id].name }) }))); callers();   // who waits for you in the rooms
// your ship's level (levels.js): earned in Chill, shown on your frame's corner there; a battle has none of its own
const ship = createShipLevel({ el: $('avLevel'), onRise: ({ level, opens }) => hint(opens ? txt('Ship level {level}: the {opens} opens. Tap Station, then Inside', { level, opens }) : txt('Ship level {level}', { level }), 5000) });
let shipAt = 0;
// ---------- Dot Coins, points, badges, power (points.js, docs/lms/profile.md) ----------
// without a server this phone keeps them, as your level; while the game is shut the points go on coming back
const PTS_KEY = 'lms.points'; let ptsKept = 0;
function ownPoints(p) {
  try { const k = JSON.parse(localStorage.getItem(PTS_KEY)); if (!k) return; p.pts = passPoints(cleanPoints(k.pts), Math.max(0, Date.now() - (k.at || Date.now())) / 1000); p.deeds = cleanDeeds(k.deeds); p.show = cleanShow(k.show, p.deeds); if (k.staff) p.staff = passStaff(cleanStaff(k.staff), Math.max(0, Date.now() - (k.at || Date.now())) / 1000); } catch { /* private mode: new ones */ }
}
function keepPoints(p) {
  if (net || performance.now() - ptsKept < 3000) return; ptsKept = performance.now();
  try { localStorage.setItem(PTS_KEY, JSON.stringify({ at: Date.now(), pts: p.pts, deeds: p.deeds, show: p.show, staff: p.staff })); } catch { /* only until the game closes */ }
}
// what you built, in the whole galaxy: the server says it (asked now and then), offline this system's
let builtOnline = 0, builtAsked = -1e9;
function builtAsk(wait = 90000) { if (net?.gal && conn?.built && performance.now() - builtAsked > wait) { builtAsked = performance.now(); conn.built(); } }
function myPower() {
  const p = g.P(ME), ships = p.reserve + p.fleets.reduce((n, f) => n + g.worth(f), 0), here = (g.structs ?? []).filter((s) => s.owner === ME && s.built).length;
  return powerOf({ ships, level: levelAt(p.xp ?? 0), built: net?.gal ? builtOnline : here, gear: gearPower(p) });
}
const profile = createProfile({ before: $('hud'), ask: () => builtAsk(5000),
  onWing: () => wingToggle(true), onShow: (ids) => { g.showBadges?.(ME, ids); },
  state: () => { const p = g.P(ME), m = wingView.state?.mine;
    return { name: ownName, pic: document.querySelector('.mw-pic').style.backgroundImage, wing: m ? { name: m.name, tag: `[${longTag(m.team, m.tag)}]`, crest: m.crest, role: m.role } : null,
      level: levelNews(p.xp ?? 0), power: p.pts ? myPower() : powerOf({}), pts: p.pts ?? cleanPoints(null), deeds: p.deeds ?? {}, show: p.show ?? [], staff: p.staff ? p : null }; },
  staff: (kit, redraw, up) => createStaffView({ kit, redraw: () => { redraw(); if (net) setTimeout(redraw, 400); }, up, state: () => (g?.mode === 'chill' && g.P(ME)?.staff && !g.P(ME).away ? g.P(ME) : null), ask: (m) => g.crew(ME, m), docks: dockNear,
    talk: (who) => { Promise.resolve(theVoice()?.play(who, HELLO)).catch(() => {}); hint(txt('{name}: {line}', { name: nameOf(who), line: txt(HELLO) }), 4200); } }) });
const HELLO = 'Hold the line and wait for my mark.';   // a line everybody has a voice for (src/chars/talk.js TALK_LINES)
// where your mothership can dock here: the nearest station of your team, or the Aerie (null: nowhere)
function dockNear() { const p = g.P(ME), s = (g.structs ?? []).filter((q) => q.kind === 'station' && q.team === p.team && q.built).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; return s ? { sid: s.id } : g.dock != null && g.dock === p.team ? { sid: null } : null; }
function pointsShow(on) {
  const p = on ? g.P(ME) : null, here = !!p?.pts && !broken(p), room = $('repairCard')?.hidden !== false && !(document.body.dataset.galaxy !== undefined && innerHeight < 340);   // that card, and a very low galaxy map, need the place
  pointsView.show(here && room && !watchView.isOn && $('taleCard')?.hidden !== false ? p.pts : null); $('avPower').hidden = !here; $('avatar').classList.toggle('pow', here);
  if (!p?.pts) return; keepPoints(p); builtAsk(); if (here) { const t = num(myPower().total); if ($('avPower').lastElementChild.textContent !== t) $('avPower').lastElementChild.textContent = t; }
}
const partNews = createPartNews({ say: (text) => hint(text, 8000) });   // Future tells of each part of the command crew when it opens
function shipShow() {
  const on = g.mode === 'chill' && !!g.P(ME) && !g.P(ME).away; $('avLevel').hidden = !on;
  pointsShow(on);
  const n = on ? ship.seen(g.P(ME).xp ?? 0, !!net) : ship.news(!!net); insideDoor.tell(n);
  partNews.tick(on ? g.P(ME) : null, performance.now(), broken(g.P(ME)) || !!mode || profile.isOpen || !!galView?.isOpen || fightPage.isOpen || $('hint').classList.contains('on') || $('taleCard')?.hidden === false || $('repairCard')?.hidden === false || q.has('test') && !q.has('parts'));
  return n;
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
function goInside(room = roomOf(repair.scene)) { insideDoor.tell(shipShow()); insideDoor.open(typeof room === 'string' ? room : null); document.body.dataset.inside = ''; }
$('cam-out').addEventListener('click', () => insideDoor.close());
const lookEnd = () => { if (!systemPage.plays) systemPage.leave(); if (watchView.isOn) watchStop(); };   // your own system in 3D stays: it is the map
function toMap() { if (fightPage.isOpen) fightPage.leave(); lookEnd(); }   // the Compass works in every view: first out of a fight in 3D or a watched system
const storyDoor = createStoryDoor();   // our films (docs/opening-film.md): the opening at every start, one before the first fight against players
const storyAsks = (!TEST || q.has('story')) && !PRACTICE;
const openingComes = () => storyAsks && !q.has('clock') && !window.__clock && !$('start').hidden && !net && tabNow !== 'news' && !['match', 'rift', 'chill', 'galaxy', 'room'].some((k) => q.has(k)) && storyDoor.comes();
function showAlways() { const b = $('storyAlways'), on = storyDoor.always; b.ariaChecked = String(on); b.firstElementChild.classList.toggle('on', on); }
// the fairs (docs/lms/fairs.md): their board, the games' own pages over the game, the ferry
const fairAbout = (s) => (s.spot === 0 ? FAIRS[s.fair].about : FAIRS[s.fair].name);
const raceHost = createRaceHost({ net: () => (net?.gal ? net : null), gal: () => galaxy, g: () => g, mapOpen: () => !!galView?.isOpen, ferryTo: (s) => ferryTo(s) });   // the race for everybody
const arenaHost = createArenaHost({ net: () => (net?.gal ? net : null), g: () => g, me: brawlMe });   // Brawl for two
const standHost = createStandHost({ net: () => (net?.gal ? net : null), g: () => g });   // Rift Breach to watch
const marketHost = createMarketHost({ net: () => (net?.gal ? net : null), g: () => g, me: () => g.P(ME), trade: (a, b, n) => g.trade(ME, a, b, n), junk: () => looks.junk });   // Ivan and the trading post
const gameDoors = { brawl: brawlDoor, arena: arenaHost.door, race: raceHost.door, relic: marketHost.door, ...Object.fromEntries(['dice'].map((id) => [id, createGameDoor(id)])) }, playing = () => Object.values(gameDoors).some((d) => d.isOpen);
const fairView = createFairView({ before: $('hud'), onPlay: (id) => gameDoors[id].open(), onFerry: (k) => ferry(k), home: () => txt('The Aerie'), race: raceHost, arena: arenaHost, stand: standHost, market: marketHost });
function ferry(k) { ferryTo(k === null ? galaxy?.aeries[g.P(ME).team] : galaxy?.fairs[k][0]); }
function ferryTo(s) { const board = fairView.isOpen ? fairView : aerieView; if (s == null) return;
  if (net?.gal) { const r = g.jump(ME, s); if (!r.ok) { board.say(inLang(r.why)); return; } }
  fairView.close(); aerieView.close(); if (net?.gal) hint(txt('The ferry leaves…'), 3000); else galVisit(galaxy.systems[s]); }
// from the Depot to the Market: its board when you are there, the ferry from an Aerie or another fair, else the way there in words
function toMarket() { const hub = galaxy.fairs[MARKET][0]; if (g.fair === MARKET) fairOpen(); else if (ferryOf(galaxy, g.sysId, hub)) ferryTo(hub); else hint(txt('The Market: a free ferry goes there from your Aerie'), 5000); }
const fairOpen = () => { if (g.fair == null) return; if (wingView.isOpen) wingView.close(); if (mercView.isOpen) mercView.close(); fairView.open(g.fair); fairView.place(FULL()); };
const aerieView = createAerieView({ before: $('hud'), onFerry: (k) => ferry(k), onSim: () => simDoor.open(), send: (m) => conn?.board?.(m),
  hallName: () => { const s = myHall(); return s == null ? '' : galaxy.systems[s].hall != null ? txt('[{tag}] · place {hall}', { tag: longTag(wingView.state.mine.team, wingView.state.mine.tag), hall: galaxy.systems[s].hall }) : txt('[{tag}] · your hall', { tag: longTag(wingView.state.mine.team, wingView.state.mine.tag) }); },
  onTeleport: () => { const s = myHall(); if (s == null) return; const r = g.jump(ME, s); if (!r.ok) { aerieView.say(inLang(r.why)); return; } aerieView.close(); hint(txt('Teleporting to your Wing\'s hall…'), 3000); } });
function placesShow() {   // the places at the bottom that not every game has
  $('meWing').hidden = !(net?.sys != null && typeof net?.wing === 'function');   // Wings live in the galaxy online
  $('meMerc').hidden = !g?.merc;   // mercs: chill worlds
}
function aerieShow() {   // the same disc is your Aerie's board there, and a fair's at the fair
  const b = $('cam-aerie'), f = g?.fair != null ? FAIRS[g.fair] : null, own = net?.sys != null && g?.dock != null && g.dock === g.P(ME)?.team; b.hidden = !own && !f;
  const is = f?.id ?? 'aerie'; if ((b.dataset.is ?? 'aerie') !== is) { b.dataset.is = is; b.title = f ? txt('{name}: its games and the ferry', { name: f.name }) : txt('The Aerie: events to join, the teleporter to your Wing\'s hall'); b.setAttribute('aria-label', b.title); dotIcon(b, f ? f.icon : 'aerie'); discLabel(b, f ? f.name : txt('Aerie')); }
  if (!own && aerieView.isOpen) aerieView.close(); if (fairView.isOpen && fairView.at !== (g?.fair ?? -1)) fairView.close();
}
$('cam-aerie').addEventListener('click', () => { if (g.fair != null) { if (fairView.isOpen) fairView.close(); else fairOpen(); return; } if (aerieView.isOpen) { aerieView.close(); return; } if (wingView.isOpen) wingView.close(); if (mercView.isOpen) mercView.close(); aerieView.open(); aerieWhere(); });
// the pages from your frame and the Aerie's board open full screen, over the HUD (Phex: "such menus please full
// screen"); each has its title and its ✕ at the top
const FULL = () => insets();   // 8 px from the edges, clear of the camera hole
function aerieWhere() { aerieView.place(FULL()); }
addEventListener('resize', () => { if (aerieView.isOpen) aerieWhere(); if (fairView.isOpen) fairView.place(FULL()); });
let analysed = null;   // the server's answer to an analysis: resolves hall-view's promise
function looksGot(m) {
  if (m.start) {   // who you are: this phone says it; one that knows nobody yet takes what the server has
    cmdSent = ''; const c = m.commander;
    if (!commander.who && c) { commander = cleanCommander({ who: c.who, picture: c.show, outfits: { [c.who]: c }, crest: commander.crest }); saveCommander(localStorage, commander); showAvatar(); if (hangarView.isOpen) hangarView.commander.refresh(); }
    else commanderTell(true);
  }
  if (m.won) hint(txt('{name} is yours: a piece only for {name2}', { name: GEAR[OWN[m.won].piece].name, name2: nameOf(OWN[m.won].who) }), 5000);
  // the first start online: a server with no looks of yours takes the ones this phone kept (step 4a) once
  if (m.start && (!m.looks || (!Object.keys(m.looks.owned ?? {}).length && !m.looks.dust)) && (Object.keys(looks.owned).length || looks.dust)) { conn?.treasure?.({ do: 'adopt', looks }); return; }
  if (!m.looks) return;
  looks = cleanCollection(m.looks); looksSaved();
  if (hangarView.isOpen) hangarView.open(looks);
  depot.refresh(); marketHost.fill();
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
      if (!preview && g?.mode === 'chill') { const p = g.P(ME); if (p.found[kind] > 0) g.spendTreasure(ME, kind, COINS[lootOf(id).rarity]); } takeLoot(looks, id); looksSaved(); hallView.setOwned?.(wingLooks(looks)); } };
  // with a Wing: its tier and level; without (?hall): a preview of every tier with every trophy to try (choice)
  const builtNow = mine?.hall && net?.sys != null ? unpackRecipe(mine.hall) : hallKept();
  hallView.open(mine ? { built: builtNow, tier: Math.max(1, mine.tier || 1), level: mine.level, earned: mine.earned ?? [], ...analysing } : { built: hallKept(), tier: 4, preview: true, earned: ['banner', 'banner', 'wreck', 'wreck', 'shard', 'vault'], ...analysing });
}
function wingGot(st) {
  const crest = st.mine?.crest ?? null;   // the banner carries it, also when you play offline later
  if (JSON.stringify(crest) !== JSON.stringify(commander.crest)) { commander = { ...commander, crest }; saveCommander(localStorage, commander); if (hangarView.isOpen) hangarView.commander.refresh(); }
  wingView.take(st); chat.wing(net?.sys != null); }
function wingPlace() {
  if (!wingView.isOpen) return;
  wingView.place(FULL());
}
addEventListener('resize', wingPlace);
// mercs (docs/lms/mercs.md): your rented crews, a mission each; the page in the map's place, like the Wing page
// what a mission goes for, from where you are (choice: no picking on the map yet: the nearest or your own)
function mercTarget(mission) {
  const G = g, p = G?.P(ME);
  if (!G?.merc || !p) return { why: txt('only in a chill world') };
  if (G.war?.zone) return { why: txt('mercs stay out of battle zones and the core') };
  const mine = G.fleets.find((f) => f.owner === ME && f.state === 'monster' && G.M(f.mon)?.alive);
  if (mission === 'hunt') {
    if (mine) return { target: { kind: 'monster', id: mine.mon } };
    const mo = G.monsters.filter((m) => m.alive).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return mo ? { target: { kind: 'monster', id: mo.id } } : { why: txt('no monster here now') };
  }
  if (mission === 'guard') {
    const st = (G.structs ?? []).find((s) => s.kind === 'station' && s.team === p.team && s.built);
    return { target: st ? { kind: 'struct', id: st.id } : { kind: 'point', x: p.x, y: p.y } };
  }
  if (mission === 'escort') return { target: { kind: 'me' } };
  if (mission === 'raid') return G.pirates?.length ? { target: null } : { why: txt('no raid here now') };
  if (mission === 'aid') return mine || G.battles.some((b) => b.ms === ME) ? { target: null } : { why: txt('you are in no fight') };
  return { why: txt('no such mission') };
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
  if (!s) { hint(txt('Your Aerie is in the galaxy: the Merc dock is one lane south of your home'), 3000); return; }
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
function mailShow() { const b = $('cam-mail'), n = peopleView.unread + peopleView.asks + peopleView.events; b.hidden = !net; b.classList.toggle('new', n > 0); b.title = n ? txt('Mail, events and friends: {n} new', { n }) : txt('Mail, events and friends'); placeCard.mail(!!net);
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
  if (!h) { hint(txt('No attack or defense ask in the last minute')); return; }
  view.cam.x = h.x; view.cam.y = h.y;
  view.cam.z = Math.max(view.cam.z, Math.min(view.size.W, view.size.H) / 1400);
  const who = g.P(h.from);
  const def = h.kind === 'defend';
  hint(`${h.from === ME ? (def ? txt('Your defense ask') : txt('Your attack ask')) : def ? txt('{name}\'s defense ask', { name: who.name }) : txt('{name}\'s attack ask', { name: who.name })}${camAsk.list.length > 1 ? txt(' · {i}/{n}, tap again for the next', { i: camAsk.i + 1, n: camAsk.list.length }) : ''}`, 2000);
});

// ---------- round the map (minimap.js) ----------
const minimap = createMinimap(ui), { edgeState, drawEdge, MC, miniToWorld, drawMini, updateTracks } = minimap;

// ---------- start, end, the loop ----------
function showEnd() {
  const o = g.over;
  const mine = g.P(ME).team;
  $('againSay').textContent = '';
  $('endTitle').textContent = o.winner === mine ? txt('YOU WIN') : txt('GAME OVER');
  // Rift Breach: how it ended and the anchors each team held (choice)
  const RIFT_WHY = { hq: txt('took the HQ'), time: txt('more anchors at the end'), held: txt('held anchors longer') };
  const line = (r) => (g.rift ? txt('{anchors} anchors{more}', { anchors: r.anchors, more: r.team === o.winner ? ` · ${RIFT_WHY[o.why] ?? ''}` : '' }) : txt('{points} points{more}', { points: Math.floor(r.points), more: r.alive ? '' : txt(' · down') }));
  $('rank').innerHTML = o.rank.map((r, i) => `<div class="pt-row"><span class="pt-mood" style="color:${TEAMS[r.team].color}"></span><div class="txt"><b>${i + 1}. ${TEAMS[r.team].name}${r.team === mine ? txt(' (you)') : ''}</b><span>${line(r)}</span></div></div>`).join('');
  $('end').hidden = false;
}
let lastT = 0, sideT = 0, ended = false;
// ?fps: a frame counter top left (ui/fps.js), for a phone with no other way to see it; a tap opens its details
const fps = q.has('fps') ? createFps({ info: () => { const gd = $('mapgl').__glDots, gl = view?.gl; return `gpu ${gl ? 'on' : 'off'}${gl ? txt(' · {count} dots · {gpuName}', { count: gd.count.toLocaleString('en'), gpuName: gpuName($('mapgl').getContext('webgl2')) }) : ''}`; } }) : null;
// The rules run at a fixed 20 Hz (the step the tests use), not once per drawn
// frame: at 100 a team, ticking at 60 Hz cost a phone most of its frame.
// Between ticks the fleets are drawn where they would be (interpolated).
export const TICK = 0.05;
let acc = 0, prevX = new Float32Array(0), prevY = new Float32Array(0);
const JUMP = 400;   // a teleport or a retreat home: drawn where it lands, not slid
let prevG = [];   // where the Aerie Guard's patrols were
function snapFleets() {
  const fl = g.fleets;
  if (prevX.length !== fl.length) { prevX = new Float32Array(fl.length); prevY = new Float32Array(fl.length); }
  for (let i = 0; i < fl.length; i++) { prevX[i] = fl[i].x; prevY[i] = fl[i].y; }
  prevG = g.guard?.list.map((q) => [q.x, q.y]) ?? [];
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
  const gl = g.guard?.list ?? [], was = gl.map((q) => [q.x, q.y]);
  if (prevG.length === gl.length) gl.forEach((q, i) => { const [px, py] = prevG[i]; if (Math.abs(q.x - px) + Math.abs(q.y - py) < JUMP) { q.x = px + (q.x - px) * a; q.y = py + (q.y - py) * a; } });
  try { draw(); } finally { for (let i = 0; i < fl.length; i++) { fl[i].x = tx[i]; fl[i].y = ty[i]; } gl.forEach((q, i) => { [q.x, q.y] = was[i]; }); }
}
let boot = null;   // the loading screen (below)
// Behind a view over the whole map (covers.js: the start screen, the ? menu, the Wing page ...) the map is drawn only until all of it
// is there, then its picture stays and the match goes on: every frame of it, sky and planets, cost more than the start screen itself
// (docs/lms/performance.md). Anything that changes it (another faction, game or size, a ship that loaded) draws it again.
const behind = { key: [], drawn: 0, still: false };
const BEHIND_S = 1.5, BEHIND_MAX = 15;   // seconds it is drawn after the last change; at most, when the sky never comes
addEventListener('visibilitychange', () => { behind.drawn = 0; });   // a phone may drop the picture of a page it hid
function behindStill(dt) {
  if (opening?.isOn || !mapCovered(document, innerWidth, innerHeight)) { behind.drawn = 0; return (behind.still = false); }
  const gd = $('mapgl').__glDots, sky = gd?.sky, c = view.cam, key = [g, innerWidth, innerHeight, devicePixelRatio, c.x, c.y, c.z, g.P(ME)?.team, ui.shipPicks.join(), shipArt.ready, shipArt.n, shipArt.got, systemPage.plays, systemPage.ready, !!gd?.worldArt?.ready(), !!gd?.lost];
  if (key.some((v, i) => v !== behind.key[i])) { behind.key = key; behind.drawn = 0; }
  behind.still = behind.drawn > BEHIND_MAX || (behind.drawn > BEHIND_S && (!sky || !sky.wanted || sky.shown >= 1));
  if (!behind.still) behind.drawn += dt;
  return behind.still;
}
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
    updateClock();
    fps?.add('hud', performance.now() - t0); fps?.add('icons', iconTime());
    if (g.over && !ended) { ended = true; running = false; closeMenu(); showEnd(); }
  }
  if (now > shipAt) { shipAt = now + 500; shipShow(); }
  planetCard?.read(); missions.read(); chat.read();   // before view.frame, which empties the events
  arenaHost.tick(dt); standHost.tick(); marketHost.tick(dt); raceHost.tick(dt); view.race = raceHost.live; if (galView?.isOpen) galView.setRace(raceHost.live);
  music.play(trackNow(now / 1000), { duck: !!opening?.isOn });
  repair.frame(now);   // the start, repairing your ship (repair-view.js)
  opening?.frame(dt);   // the chill opening scene: its camera before the map is drawn, its staged parts over it
  // while the galaxy covers the map, the game goes on but nothing of it is drawn: two full-screen canvases
  // drawn every frame were too much for the phone (Phex's recording of the galaxy); the minimap is hidden there
  if (planetCard?.isOpen && (planetT -= dt) <= 0) { planetT = 0.25; planetCard.tick(); }   // the planet card's numbers, 4 times a second (the map goes on under it)
  // nor under the loading screen until all is there, nor behind the logo's film (Phex: "start screen stutters")
  if (galView?.isOpen || playing() || simDoor.isOpen || insideDoor.isOpen || storyDoor.isOpen || (boot?.on && !boot.loaded) || (logoPlaying() && !$('start').hidden)) { g.events.length = 0; }
  else if (builtView.isOpen) { g.events.length = 0; builtView.tick(now / 1000); }   // 🏗 covers the screen (built-view.js)
  else if (fightPage.isOpen) { const ev = g.events.splice(0); drawBetween(() => fightPage.frame(dt, ev, dt * 1000)); }   // a fight in 3D covers the map
  else if (systemPage.isOpen && !systemPage.plays) { net?.stepWatch?.(); g.events.length = 0; systemPage.frame(dt); }   // a watched system in 3D covers the map
  else if (systemPage.plays && !systemPage.ready) g.events.length = 0;   // yours in 3D: on its way
  else if (watchView.isOn) { g.events.length = 0; net?.stepWatch?.(); watchView.frame(dt); if (net?.watched) drawMini(now / 1000, net.watched.g, watchView.me, watchView.view); }   // 👁 another system over the map (watch-view.js)
  else if (behindStill(dt)) { g.events.length = 0; drawTiles(now / 1000); warTab.tick(now, overview.isOpen && overview.tab === 'war'); overview.tick(now); }
  else {
    drawBetween(() => {
      const t0 = fps ? performance.now() : 0;
      if (fps) view.parts = fps.open ? new Map() : null;
      if (systemPage.plays) systemPage.frame(dt, g.events);   // in 3D: that picture first, then the map's marks over it
      view.frame(dt);
      const t1 = fps ? performance.now() : 0;
      if (fps) { fps.add('map', t1 - t0); fps.map(view.parts, t1 - t0); }
      updateTracks();
      drawMini(now / 1000);
      fps?.add('mini', performance.now() - t1);
      updateRing(now / 1000); updateAim(now / 1000); flags.frame(now / 1000); rally.frame(now / 1000); warTab.tick(now, overview.isOpen && overview.tab === 'war'); overview.tick(now);
      updateBuild(now / 1000);
      updateBrk();
      placeCard.tick(); whaleCard.tick();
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
// how the galaxy map looks (Phex: "neon and realistic. make a setup switch"; docs/lms/galaxy.md): Settings in the own window
const LOOK_KEY = 'lms.gallook', lookKeys = $('meGalaxy').querySelectorAll('[data-look]');
let mapLook = kept(LOOK_KEY) === 'real' ? 'real' : 'neon'; const showLook = () => { for (const b of lookKeys) { b.classList.toggle('on', b.dataset.look === mapLook); b.setAttribute('aria-checked', String(b.dataset.look === mapLook)); } };
for (const b of lookKeys) b.addEventListener('click', () => { mapLook = b.dataset.look; keep(LOOK_KEY, mapLook); showLook(); galView?.setStyle(mapLook); });
showLook();
const langKeys = createLanguageKeys({ box: $('langs'), key: $('langKey'), card: $('meLang') });
for (const id of ['music', 'musicMenu', 'musicMe']) musicButton($(id), music);
const soundOn = () => { music.unlock(); theVoice().unlock(); };   // without it the crew's lines stay silent: a browser lets sound start only from a touch
addEventListener('pointerdown', soundOn, true);
addEventListener('click', soundOn, true);   // some browsers let sound start only from the end of a touch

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
  if (PRACTICE) return '';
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
    onTester(ok) { if (!ok && isTester()) { forget(); hint(txt('This server does not know that tester code: badge off'), 3000); } showTester(); },
    onLobby(matches, chill, people, teams) {
      // Play in Chill, or the shared link (?chill): into the galaxy (step 2), where you were last or your arm's home
      if (autoGalaxy && !net) { const team = galSide; autoGalaxy = false; galSide = null; conn.galaxy(netName(), team); hint(txt('Into the galaxy…'), 3000); return; }
      // Quick match, or the shared match link (?match=25): one of that size
      if (autoMatch && !net) { conn.quick(netName(), autoMatch, autoMode); autoMatch = 0; return; }
      if (net) { leaveMatch(); if (!left) netSay(txt('That match is gone')); }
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
      chat.news(txt('{name} took the prize {place}{more}', { name: TEAMS[m.team].name, place: numbered(s), more: mine ? txt(': +10% mining for your team') : '' }), m.team);
      if (mine) hint(txt('Prize taken: {name}', { name: s.name }), 3000);
    },
    // the walls: your team opened one (walls.js), told in the Team chat
    onLit(m) { if (!net) return; galView?.setLit(true); const say = m.by ? txt('{by} repaired an ancient beacon: the core is lit, discovering its systems takes your team no points', { by: m.by }) : txt('An ancient beacon is lit: discovering the core\'s systems takes your team no points'); chat.news(say, m.team); hint(say, 4000); },
    onOpened(m) { if (!net) return; if (m.mine) { hint(txt('The Warden is beaten: the Warden line is open for you, for good'), 4000); return; } const w = { veil: txt('the ion veil'), warden: txt('the Warden line'), rift: txt('the gravity rift') }[m.wall]; chat.news(m.by ? txt('{by} opened {w} for your team', { by: m.by, w }) : txt('Your team opened {w}', { w }), m.team); hint(txt('{w} is open for your team', { w: w[0].toUpperCase() + w.slice(1) }), 3000); },
    // discovery: someone on your team found a system (you too): told in the Team chat, and on the map
    onMended(m) { mended(m); if (peopleView.isOpen) peopleView.say($('hintText').textContent); },
    onBuilt(m) { builtOnline = (m.systems ?? []).reduce((n, s) => n + s.mine, 0); builtView.take(m); },
    onWing: (st) => wingGot(st),
    onMe(m) { peopleView.me(m); if (m.kept) showWho({ name: m.name, no: m.no, code: m.code, google: !!m.google?.linked }, !!m.google); },
    onWho(who, google) { showWho(who, google); peopleView.arrived(); },
    onPeople(m) {
      const was = peopleView.asks; peopleView.take(m); mailShow();
      if (peopleView.asks > was) hint(txt('{name} wants to be your friend', { name: m.asks.at(-1).name }), 4000);
    },
    onPerson: (m) => peopleView.took(m),
    onMail(m) { peopleView.mail(m); mailShow(); if (m.got && !peopleView.isOpen) hint(m.got.starts ? txt(':date: {starts} starts now', { starts: m.got.starts }) : m.got.soon ? txt(':date: {title} starts in half an hour', { title: m.got.soon }) : txt(':mail: Mail from {name}', { name: m.got.name }), m.got.starts || m.got.soon ? 6000 : 3000); },
    onGroups(m) { peopleView.groups(m); mailShow(); },
    onTranslator(yes) { translate.server(yes); }, onTranslated(m) { translate.answer(m); },
    onGroup: (m) => peopleView.group(m),
    onGroupLine(m) { const g = peopleView.groupLine(m); mailShow(); if (g) hint(txt(':people: {name} in {g}', { name: m.line.name, g }), 3000); },
    onNotices: (m) => wingView.notices(m),
    onCalendar(m) { wingView.calendar(m); peopleView.calendar(m); mailShow(); },
    onMailed: (to, who) => peopleView.mailed(to, who),
    onChains(m) { peopleView.chains(m); mailShow(); if (m.got && !peopleView.isOpen) hint(txt(':mail: Mail from {name}', { name: m.got.name }), 3000); },
    onChain: (m) => peopleView.chain(m),
    onErased() { conn = null; lobby = null; if (net) leaveMatch(); peopleView.close(); peopleView.mail({ list: [], unread: 0 }); peopleView.calendar({ list: [] }); peopleView.noGroups(); mailShow(); openNet(); showLobby(); hint(txt('Your data is deleted: you are new here'), 4000); },
    onNumbers: (m) => testerTab.numbers(m),
    onReported(n) { if (peopleView.isOpen) peopleView.say(txt('Thank you: the report is sent')); },
    onCode: (code) => peopleView.code(code),
    // this phone has another person's key now: a fresh connection as them, with their name
    onGoogle: (m) => peopleView.google(m),
    onRecovered(name, others) {
      conn = null; lobby = null; if (net) leaveMatch();
      const n = cleanName(name); if (n) { $('netName').value = n; netName(); }
      peopleView.close(); peopleView.noGroups(); openNet(); showLobby(); hint(others ? txt('Your other phones are signed out') : txt('Welcome back{more}', { more: n ? `, ${n}` : '' }), 3000);
    },
    onLooks: (m) => looksGot(m), onTales: (m) => crew.take(m), onMissions: (m) => missions.take(m), onOther: () => crew.forget(),
    onEvents: (m) => aerieView.take(m),
    onAnalysed(m) { const done = analysed; analysed = null; done?.(m.id ?? { why: m.why }); },
    onRace: (m) => raceHost.take(m), onArena: (m) => arenaHost.take(m), onStand: (m) => standHost.take(m), onMarket: (m) => marketHost.take(m),
    onHall(n) { if (view) view.hall = hallSite(n.hall); galView?.setHalls(n.halls); },
    onWatch: (w) => watchGot(w),
    onFound(m) {
      const s = galaxy?.systems[m.sys]; if (!s || !net) return;
      hint(txt('You discovered {place}', { place: numbered(s) }), 3500);
    },
    onSeat(p, was) { if (net && g.phase === 'play' && p.id !== ME) chat.news(p.bot ? txt('{name} is gone, a bot plays on', { name: was.name }) : txt('{name} is in', { name: p.name }), p.team); },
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
      chat.wing(n.sys !== null);   // without a Wing: the Fledglings'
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
  b.querySelector('span').textContent = safe ? who.name : google ? txt('Sign in') : txt('Player'); b.classList.toggle('safe', safe);
  b.title = safe ? txt('You are {name} #{no}: your player is safe', { name: who.name, no: who.no }) : txt('You: sign in, keep your player');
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
  $('go').textContent = isOffline() ? txt('Start') : !chillOn ? txt('Quick match') : move ? txt('Move to {name}', { name: TEAMS[team].name }) : txt('Play');
  $('facMove').hidden = !move;
  if (move) $('facMove').textContent = txt('You play for {name}. Your mothership moves to {name2}\'s island: your bank, treasures and mercs come along, your buildings stay with {name}, and you leave your Wing.', { name: TEAMS[arm].name, name2: TEAMS[team].name });
  for (const isle of $('factions').children) { const n = chillOn ? lobby?.teams?.[+isle.dataset.team] : 0; isle.querySelector('i').textContent = n ? txt('{n} online', { n }) : ''; }
  const line = isOffline() ? (chillOn ? txt('Offline: a galaxy of your own') : txt('Offline: bots fill every other seat'))
    : !on ? (conn?.status.state !== 'waiting' ? txt('Connecting…') : chillOn ? txt('The server is waking up: play on, you join it by itself') : txt('The server is waking up: your match starts then'))
      : chillOn ? (lobby.people ? txn(lobby.people, '{n} person in the galaxy now', '{n} people in the galaxy now') : txt('The galaxy is quiet: be the first')) : autoMatch ? txt('Finding a match…') : '';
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
    const lines = document.createElement('div'); lines.className = 'txt';
    const name = document.createElement('b'); name.textContent = m.mode === 'rift' ? txt('Breach · {n} a team', { n: m.size }) : txt('{n} a team', { n: m.size });
    const about = document.createElement('span');
    about.textContent = txn(m.people, '{n} person in · {more}', '{n} people in · {more}', { more: m.min === null ? txt('starts soon') : txt('running for {min} min', { min: m.min }) });
    lines.append(name, about); b.append(lines);
    b.addEventListener('click', () => conn?.join(netName(), { id: m.id }));
    return b;
  }));
  $('netNone').hidden = list.length > 0;
}
$('netMake').addEventListener('click', () => conn?.make(netName(), teamSize, g.mode));
const joinCode = () => { const code = $('netCode').value.trim(); if (code.length === 4) conn?.join(netName(), { code }); else netSay(txt('A room code has 4 letters')); };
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
  inner: () => pictureFit.close(),
  onClose(keep) { $('meName').blur(); if (keep) { const n = cleanName($('meName').value), was = g.P(ME)?.name; if (n && n !== was) saveName(); } },
  tell: () => ({ ship: shipShow(), treasures: g.mode === 'chill' ? g.P(ME)?.treasures ?? 0 : null, wing: !$('meWing').hidden, online: !!conn, asks: peopleView.asks, unread: peopleView.unread, tester: isTester(), inside: g.mode === 'chill', tale: crew.news.length ? CAST[crew.news[0]].name : null, power: g.mode === 'chill' && g.P(ME)?.pts ? myPower().total : null }) });
const meOpen = () => ownWin.isOpen;
function openProfile() {
  closeRing(); setMode(null); overview.close();
  $('meName').value = myName();
  const sh = $('meShare');
  sh.dataset.link = shareLink();
  sh.title = g.mode === 'chill' ? txt('Share the link: friends come straight into the chill world') : g.mode === 'rift' ? txt('Share the link: friends come straight into a Rift Breach match of {n} a team', { n: g.teamSize }) : txt('Share the link: friends come straight into an online match of {n} a team', { n: matchSize(teamSize) });
  sh.hidden = !SERVER && !TEST;   // a link into the chill world needs the server, but tests see it too
  ownWin.open();
}
function closeProfile(keep = true) { ownWin.close(keep); }
$('cam-me').addEventListener('click', () => (meOpen() ? closeProfile() : openProfile()));
// ---------- you: the avatar frame (Phex: "the profile button becomes an avatar frame. picture to upload. name be shown") ----------
// The picture stays on this phone (a small JPEG in localStorage; **choice**: others do not see it yet).
// The whole picture stays too, with the place shown, so it can be moved later (picture-fit.js); no room for it: the frame's part alone.
const PIC_KEY = 'lms.picture', PIC_WHOLE = 'lms.pictureWhole';
let picShown = null;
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
  if (picShown !== pic) {   // this runs all the time: only what changed is set
    picShown = pic; $('avDots').hidden = !!pic; $('meNoPic').hidden = !pic; document.querySelector('.mw-pic').style.backgroundImage = `url(${pic || $('avDots').toDataURL()})`;
  }
  const own = !!pic && !commander.picture, b = $('meFit'), say = own ? txt('Move or zoom your picture') : pic ? txt('Your commander') : txt('A picture from the phone');
  if (b.title !== say) { b.title = say; b.setAttribute('aria-label', say); b.disabled = !!pic && !own; b.querySelector('.ti').hidden = !own; }
  const mine = typeof g === 'undefined' ? null : g?.P?.(ME), n = mine?.name && !/^(You|Player)$/.test(mine.name) ? mine.name : ($('netName').value || txt('Player'));
  if (ownName !== n) { ownName = n; $('cam-me').setAttribute('aria-label', n); }   // not on the picture: in your own window
  hud.place();   // the frame level with the minimap, the camera discs under it (hud.js)
}
// a picture or photo: first which part of it shows (Phex: "a way to adjust the shown place"), then a small square of that
const notOne = () => hint(txt('That file is not a picture'), 2200);
const pictureFit = createPictureFit({ box: $('meWin'), keep(square, whole) {
  try { localStorage.removeItem(PIC_WHOLE); localStorage.setItem(PIC_KEY, square.toDataURL('image/jpeg', 0.84)); commanderOff(); hint(txt('Your picture is in your frame'), 2000); } catch { hint(txt('This phone would not keep the picture'), 2400); }
  try { localStorage.setItem(PIC_WHOLE, JSON.stringify(whole)); } catch { /* no room: it can be moved within the square */ }
  showAvatar(); } });
async function fitPicture(o) { if (!meOpen()) openProfile(); else if (ownWin.tab !== 'you') ownWin.show('you'); if (!(await pictureFit.open(o))) notOne(); }
function takePicture(file) {
  if (!file) return;
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const small = shrink(im); URL.revokeObjectURL(url); fitPicture({ url: small }); };
  im.onerror = () => { URL.revokeObjectURL(url); notOne(); };
  im.src = url;
}
$('meFit').addEventListener('click', () => {
  let pic = '', whole = null; try { pic = localStorage.getItem(PIC_KEY) || ''; whole = JSON.parse(localStorage.getItem(PIC_WHOLE)); } catch { /* private mode, or not ours */ }
  if (!pic) $('mePick').click(); else fitPicture(/^data:image\//.test(whole?.url) ? whole : { url: pic });
});
// in the app a file field with a camera opens only the picker, so the photo goes through Android.takePhoto: the
// camera app's picture comes back here as a data URL (Phex: the frame's discs did nothing in the app)
$('mePhoto').addEventListener('click', () => { if (window.Android?.takePhoto) window.Android.takePhoto(); else $('meFileCam').click(); });
window.__lmsPhoto = (url) => { fetch(url).then((r) => r.blob()).then((b) => takePicture(b)).catch(notOne); };
$('mePlayer').addEventListener('click', () => { closeProfile(); peopleView.open('you'); });
$('netPlayer').addEventListener('click', () => peopleView.open('you'));
$('meWing').addEventListener('click', () => { wingToggle(true); });
for (const [id, run] of Object.entries({ meProfile: () => profile.open(), meWings: () => wingToggle(true), meLoot: () => depot.open(), meCrew: () => crew.open(), meLooks: () => hangarView.open(looks), meInside: () => goInside(), meFriends: () => peopleView.open('friends'),
  meMail: () => peopleView.open('mail'), meBlocked: () => peopleView.open('blocked'), meFull: () => $('cam-full').click(), meMenu: () => $('cam-help').click() })) $(id).addEventListener('click', () => { closeProfile(); run(); });
$('meCommander').addEventListener('click', () => { closeProfile(); hangarView.open(looks, 'commander'); });
$('cam-inside').addEventListener('click', () => { if (performance.now() - insideAt > 350) goInside(); });
$('meMerc').addEventListener('click', () => { mercToggle(true); });
$('mePick').addEventListener('click', () => $('meFile').click());
for (const id of ['meFileCam', 'meFile']) $(id).addEventListener('change', (e) => { takePicture(e.target.files?.[0]); e.target.value = ''; });
$('meNoPic').addEventListener('click', () => { commanderOff(); try { localStorage.removeItem(PIC_KEY); localStorage.removeItem(PIC_WHOLE); } catch { /* private mode */ } showAvatar(); });
// ?: the guide, in the menu over the running game
$('cam-help').addEventListener('click', () => { if (!running) return; closeProfile(); openMenu(); });   // ? is the menu too (☰ went, Phex): online it opens on who is in, offline on the guide
avDots(); avReady = true; showAvatar();
addEventListener('resize', () => setTimeout(showAvatar, 50));
function saveName() {
  const n = cleanName($('meName').value);
  if (!n) { hint(txt('A name needs 2 letters or more'), 2200); return false; }
  $('netName').value = n; netName();   // kept for next time
  if (net) net.rename(n); else g.P(ME).name = n;
  hint(txt('You are {n} now', { n }), 2000); showAvatar(); return true;
}
$('meName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); if (saveName()) closeProfile(false); } });
$('meShare').addEventListener('click', async () => {
  const url = shareLink(); $('meShare').dataset.link = url;
  try {
    const title = g.mode === 'chill' ? txt('Last Man Standing: the chill world') : g.mode === 'rift' ? txt('Last Man Standing: Rift Breach, {n} a team', { n: g.teamSize }) : txt('Last Man Standing: {n} a team', { n: matchSize(teamSize) });
    if (window.Android?.share) { window.Android.share(title, url); return; }   // the app: Android's share sheet (a WebView has no navigator.share)
    if (navigator.share) { await navigator.share({ title, url }); return; }
    await navigator.clipboard.writeText(url); hint(txt('Link copied: send it to your friends'), 2200);
  } catch { hint(txt('The link: {url}', { url }), 5000); }
});
// who is in, by team; a tap on a team moves you there
function showRoom() {
  const { code, host } = net.room, chillOn = g.mode === 'chill', people = g.players.filter((p) => !p.bot && !p.away);
  const key = JSON.stringify([g.phase, menuOpen, code, host, ME, people.map((p) => [p.id, p.name, net.testers?.has(p.id)])]);
  if (key === roomKey) return;
  roomKey = key;
  $('roomLeave').hidden = menuOpen;   // Leave game is under the menu then
  $('roomName').textContent = chillOn ? galaxy?.systems[net.sys]?.name ?? txt('Chill world') : code ?? txt('Quick match');
  $('roomAbout').innerHTML = iconText(chillOn ? (people.length === 1 ? txt('Only you in this system now. :galaxy: shows where the others are.') : txn(people.length, '{n} person in this system now. :galaxy: shows where the others are.', '{n} people in this system now. :galaxy: shows where the others are.'))
    : [code && txt('The room code: friends type it in to join.'), txt('{n} a team, bots take the empty seats.', { n: teamSize }), g.phase === 'setup' && (g.mode === 'rift' ? txt('Tap a team to play in it; your fleets are under Breach.') : txt('Tap a team to play in it; your fleets are under Battle.'))].filter(Boolean).join(' ')); dotIcons($('roomAbout'));
  $('roomTeams').replaceChildren(...TEAMS.map((t) => {
    const b = document.createElement('button'), mine = people.filter((p) => p.team === t.id);
    b.className = 'team'; b.dataset.team = String(t.id); b.classList.toggle('on', g.P(ME).team === t.id);
    b.style.setProperty('--team', t.color);
    const head = document.createElement('b'); head.textContent = t.name;
    const free = teamSize - mine.length, rest = document.createElement('i');
    rest.textContent = chillOn ? (mine.length ? '' : txt('nobody here')) : txn(free, '{n} bot', '{n} bots');
    b.append(head, ...mine.map((p) => { const s = document.createElement('span'); s.textContent = `${p.name}${p.id === ME ? txt(' (you)') : ''}`; if (p.id === host) { s.insertAdjacentHTML('afterbegin', ti('host')); dotIcons(s); }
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
    const text = host === ME ? txt('Start now{secs}', { secs }) : s === null ? txt('Waiting for {name} to start', { name: g.P(host)?.name ?? txt('the host') }) : txt('Starting{secs}', { secs });
    if ($('go').textContent !== text) $('go').textContent = text;
  } else if (!running && !ended) { $('start').hidden = true; closePick(); running = true; if (!net.gal) startTip(); }
}
// the first words of a game: what to do first in it
const TIPS = { battle: txt('Tip: teleport once now, then send your fleets'), rift: txt('Tip: send your fleets at the nearest rift anchor'), chill: txt('Tip: double tap a dotted planet to gather, then :build: build. ? tells the rest') };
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
  if (net) { $('againSay').textContent = net.again() ? txt('Finding the next match…') : txt('Not connected to the server, trying again…'); return; }
  $('end').hidden = true; ended = false;
  newGame((Math.random() * 1e9) | 0);
  if (SETUP) { showTab('setup'); $('start').hidden = false; running = false; } else running = true;
});

// ---------- the chill opening scene (opening.js, docs/lms/opening.md; Phex: "not a trailer only but an ingame
// opening scene") ----------
// The first time you pick Chill on this device; the guide's Replay plays it again. With the galaxy (?galaxy, the
// chill link) it starts on the galaxy map, without it (offline Chill) only the beats in your system play.
let opening = null, galOpenFn = null, galCloseFn = null, galShowFn = null;
const repair = createRepairView({ game: () => g, me: () => ME, view: () => view, running: () => running && $('start').hidden, gal: () => galView, here: () => (net?.gal ? net.sys : galHere), door: insideDoor,
  building: () => ({ on: mode === 'build', open: !$('bring').hidden, kind: skills.buildKind }), openRoom: (room) => goInside(room), openGal: () => galShowFn?.(), closeGal: () => { if (galView?.isOpen) galCloseFn?.(); }, focusHome: () => focusHome(),
  voice: theVoice, onChange: () => { hud.place(); updateSide(); updateSkills(); }, leave: PRACTICE ? () => location.replace(practiceUrl(false)) : null });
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
  if (PRACTICE) { repair.start(); return; }
  if (g?.mode !== 'chill' || (TEST && !q.has('opening') && !q.has('repair'))) return;
  // a new player starts with the repair instead (docs/lms/repair-start.md); the scene stays under Replay. ?repair: on a test page too
  if (!q.has('opening')) { if (repair.wanted()) repair.start(); return; }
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
  const at = v && new Date(v.at), when = at && !Number.isNaN(at.getTime()) ? ` · ${at.toLocaleDateString(language() === 'en' ? [] : language(), { day: 'numeric', month: 'short' })} ${at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '';
  if (!v) return txt('v{v} · local copy', { v: GAME_VERSION });
  return released ? txt('v{v} · build {build}', { v: GAME_VERSION, build: v.build }) : `${txt('Preview · v{v} · build {build}', { v: GAME_VERSION, build: v.build })} · ${v.sha}${when}`;
}
let galaxy = null, galView = null, galHere = -1, verText = '', galaxyIn = () => {}, galStatus = () => {};   // the galaxy (?galaxy, below) shows the version too
const showVersion = (v) => { const t = versionLine(v); $('verMark').textContent = t; $('verMark').classList.toggle('preview', !!v && !RELEASED); verText = t; galView?.version(t); };
showVersion(null);
import(`../../version.js?t=${Date.now()}`).then(({ VERSION }) => showVersion(VERSION)).catch(() => {});
// Old files (docs/fresh-files.md): a page from an old cached copy says so beside the version, tap reloads it.
// In the game's top bar too: ?galaxy (and ?chill, ?match) start without the start screen (Phex: "we got a direct start into galaxy ... maybe add it there too?").
checkFresh().then((f) => { for (const b of [freshButton(f, $('verMark'), { where: 'after' }), freshButton(f, $('top'))]) if (b) { wordsIn(b); b.title = inLang(b.title); } }).catch(() => {});
// ---------- the chill galaxy, step 1 (Phex: "yes plan the galaxy. lets say ... 400 systems with spiral arms?") ----------
// Chill is the galaxy (docs/lms/galaxy.md): Play goes into it from the start screen, the shared link (?chill, ?galaxy)
// straight. The galaxy view over the game; offline its Jump starts that system here.
if (q.has('hall')) hallOpen();
if (q.has('profile')) profile.open(q.get('profile') || undefined);
if (q.has('depot')) depot.open(q.get('depot') || undefined);
if (q.has('hangar')) hangarView.open(looks, q.get('hangar') || undefined);
function makeGalaxy() {
  if (galaxy) return;
  galaxy = buildGalaxy(Number(q.get('galaxy')) || 1);
  // the galaxy takes the map's place under the game's own HUD; only the skills switch
  // (Phex: "we want a consistant HUD just switch buttons"), the picked system is told on the map itself
  let gridWord = () => {};
  galView = createGalaxyView(document.body, galaxy, { team: 0, gl: q.get('gl') !== '0', before: $('hud'), onPick: () => galButtons(), onLayer: (l) => gridWord(l), onFail: () => hint(txt('The 3D view did not load. Try again'), 3200), onShare: (sys) => sharePlace({ sys, x: null, y: null }) });
  const b = document.createElement('button'); b.className = 'pt-disc'; b.id = 'cam-galaxy'; b.title = txt('The galaxy: 440 systems, four islands');
  $('compass').prepend(b); dotIcon(b, 'galaxy'); discLabel(b, txt('Galaxy'));
  const GK = [['gk-home', 'home', txt('Your home system'), txt('Home')], ['gk-whole', 'whole', txt('The whole galaxy'), txt('Galaxy')],
    ['gk-route', 'target', txt('Route: the lanes from home to the picked system'), txt('Route')], ['gk-visit', 'teleport', txt('Jump there: play the picked system'), txt('Jump')], ['gk-grid', 'grid', '', txt('Grid')]];
  for (const [id, icon, title, word] of GK) { const k = document.createElement('button'); k.className = 'pt-disc gk'; k.id = id; k.title = title; $(id === 'gk-home' ? 'compass' : 'skills').appendChild(k); dotIcon(k, icon); discLabel(k, word); }
  const galButtons = () => { const p = galView.picked; $('gk-route').disabled = p < 0 || p === galView.here; $('gk-visit').disabled = p < 0 || (!!net?.gal && p === galView.here); galHomeFn(); };
  // 🌌 toggles, and says which way (Phex: "the galaxy button has to toggle. clearly recognizeable. different symbol.
  // different color for insystem view and galaxy map"): in a system it shows the galaxy in lilac, on the galaxy map
  // the star system in amber, ringed amber
  const galToggle = (on) => { b.classList.toggle('on', on); dotIcon(b, on ? 'system' : 'galaxy'); discLabel(b, on ? txt('System') : txt('Galaxy'));
    b.title = on ? txt('Back to your system') : txt('The galaxy: 440 systems, four islands'); b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on)); };
  // the minimap hides on the galaxy map (Phex: "the minimap makes no sense in the galaxy view"); the side board takes its corner
  const openGal = () => { placeCard.close(); whaleCard.close(); if (builtView.isOpen) builtToggle(false); if (wingView.isOpen) wingView.close(); if (mercView.isOpen) mercView.close(); insideDoor.close(); toMap(); galView.open(galHere >= 0 ? galHere : galView.home); document.body.dataset.galaxy = ''; $('minimap').style.visibility = 'hidden'; galButtons(); galToggle(true); insideAt = 0; hud.place(); hud.gauges.fit(); };
  const closeGal = () => { galView.close(); delete document.body.dataset.galaxy; $('minimap').style.visibility = ''; galToggle(false); hud.place(); hud.gauges.fit(); };   // the map's discs and the thumb come and go: place them, the counters fit again
  b.addEventListener('click', () => (galView.isOpen ? closeGal() : openGal()));
  // Home is Inside while your home is the system in focus: picked, near and on the screen (Phex: "when home and focus are equal, it could show instead the inside icon")
  let homeIn = false; galHomeFn = () => { const me = g.P(ME), on = g.mode === 'chill' && !!me && !me.away && galView.atHome; if (on === homeIn) return; homeIn = on; if (on) insideAt = performance.now();
    const k = $('gk-home'); dotIcon(k, on ? 'inside' : 'home'); discLabel(k, on ? txt('Inside') : txt('Home')); k.title = on ? txt('Inside your mothership: its rooms') : txt('Your home system'); k.setAttribute('aria-label', k.title); };
  $('gk-home').addEventListener('click', () => { if (!homeIn) { galView.goHome(); galHomeFn(); } else if (performance.now() - insideAt > 350) { closeGal(); goInside(); } });
  $('gk-whole').addEventListener('click', () => galView.whole());
  // the tactical map's layers (Phex: "in game this is the default galaxy map but the grid also can be switched off"): each tap one less, then all again
  const GRID = { grid: [txt('Grid'), txt('The map: sectors and every system\'s border. Tap: sectors only')], sectors: [txt('Sectors'), txt('The map: sectors only. Tap: the stars alone')], stars: [txt('Stars'), txt('The map: the stars alone. Tap: the galaxy in 3D')], '3d': ['3D', txt('The galaxy in 3D, to look at. Tap: sectors and every system\'s border')] };
  // 3D is the fourth step (Phex: "just add it to the existing view toggle button"); it is not kept: the map opens flat again, for playing (choice)
  gridWord = (l) => { const k = $('gk-grid'), [word, title] = GRID[l]; discLabel(k, word); k.title = title; k.setAttribute('aria-label', title); k.classList.toggle('on', l !== 'stars'); };
  galView.setLayer(kept('lms.galgrid')); $('gk-grid').addEventListener('click', () => { galView.setLayer(LAYERS[(LAYERS.indexOf(galView.layer) + 1) % LAYERS.length]); keep('lms.galgrid', galView.flat); });
  galView.setStyle(mapLook);
  $('gk-route').addEventListener('click', () => galView.showRoute());
  $('gk-visit').addEventListener('click', () => galVisit(galaxy.systems[galView.picked]));
  galVisit = (s) => { if (!s) return;
    // online (step 2): the jump goes to the server, which puts you in that system's match (Phex: "for now the
    // server is in "exploration phase". meaning players can teleport anywhere as they like for free")
    if (net?.gal) { const fresh = !net.found?.has(s.id), r = g.jump(ME, s.id); if (!r.ok) { hint(inLang(r.why), 4000); return; } closeGal(); hint(fresh ? txt('Into the dark…') : txt('Jumping to {place}…', { place: numbered(s) }), 3000); return; }
    const me = g.P(ME); let bring = null; if (broken(me)) { const r = g.jump(ME, s.id); if (!r.ok) { hint(inLang(r.why), 3000); return; } bring = r.carry; }   // the start's jump: what is yours comes along, offline too
    galHere = s.id; closeGal(); newGame(s.seed, false, teamSize, 'chill', { galaxy: { gal: galaxy, here: s.id, explore: true } }); $('start').hidden = true; g.begin(); if (bring) g.seat(ME, me.name, { ...bring, scanned: ownScans()[galHere] }); running = true; updateTop(); updateSkills();
    hint(`${numbered(s)}: ${s.heart ? txt('the middle of the galaxy') : s.fair != null ? fairAbout(s) : s.aerie != null ? txt('{name}\'s Aerie, the Merc dock', { name: TEAMS[s.aerie]?.name ?? txt('a team') }) : s.zone === 'core' ? txt('in the core') : s.zone === 'inner' ? txt('a battle zone') : s.zone === 'wild' ? txt('{name}\'s wilds', { name: TEAMS[s.arm]?.name ?? txt('a team') }) : txt('{name} island', { name: TEAMS[s.arm]?.name ?? '?' })}`); arrived(); };
  // online: you are where the server says (onStart), seen from your own arm
  galaxyIn = (n) => {
    if (n.gal.seed !== galaxy.seed) hint(txt('The server plays galaxy {seed}, this page shows {seed2}', { seed: n.gal.seed, seed2: galaxy.seed }), 4000);
    galView.setTeam(g.P(ME).team); galView.setHere(n.sys); galView.setKnown(n.found); galView.setLit(n.lit); galView.setOpened(n.opened); galView.setWar(n.war); galView.setHalls(n.halls); galHere = n.sys;
    if (galView.isOpen && !opening?.isOn) closeGal();   // the opening scene closes it itself
    if (dockNext) setTimeout(dockHere, 200);   // the Mercs page's hot link: arrived in your Aerie
    const s = galaxy.systems[n.sys]; if (s) hint(`${numbered(s)}: ${s.heart ? txt('the middle of the galaxy') : s.fair != null ? fairAbout(s) : s.aerie != null ? txt('the Aerie, the Merc dock') : s.zone === 'core' ? txt('in the core') : ZONES.find((z) => z.id === s.zone)?.name ?? s.zone}`, 3000);
    arrived();
  };
  // the connection, quietly (Phex: a pill "Can't reach the server" every 2 s "needs a better solution"): while it
  // waits a dotted amber ring turns round 🌌 and the galaxy map says how long; you play your home offline meanwhile
  // and go online by yourself when the server answers (choice: what you did offline stays offline)
  galStatus = (st) => {
    const wait = st.state !== 'online';
    if (wait) b.dataset.net = 'wait'; else delete b.dataset.net;
    galView.status(wait ? () => { const s = Math.floor((performance.now() - st.since) / 1000), t = clock(s);
      return s < 120 ? txt('Offline · waking the galaxy server · {t}', { t }) : txt('Offline · the galaxy server does not answer, still trying · {t}', { t }); } : null);
    b.title = wait ? txt('Offline: the galaxy server is waking up. Tap for the galaxy') : galView.isOpen ? txt('Back to your system') : txt('The galaxy: 440 systems, four islands');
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
    if (lobby) { conn.galaxy(netName(), side); hint(txt('Into the galaxy…'), 3000); }
    else { autoGalaxy = true; galSide = side; galStatus(conn?.status ?? { state: 'connecting', since: performance.now() }); if (tap) openNet(); else setTimeout(openNet, 400); }   // a moment for a test page to put its made-up socket in
  }
  maybeOpening(tap);
  updateTop(); updateSkills();
}
if (q.has('galaxy')) enterGalaxy();
// the start again (practice.js): the key under How to play, and its page, which begins from a tap (sound and full screen need one)
$('repairAgain').hidden = PRACTICE; $('repairAgain').addEventListener('click', () => location.assign(practiceUrl(true)));
$('practiceBack').addEventListener('click', () => location.replace(practiceUrl(false)));
$('practiceGo').addEventListener('click', () => { $('practice').hidden = true; enterFull(); enterGalaxy({ tap: true }); });
if (PRACTICE) { $('start').hidden = true; $('practice').hidden = false; }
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
  $('meTester').title = on ? txt('Tester: report a bug, game speed') : txt('Testers: type the tester code');
  testerTab.show();
  if (!on && document.querySelector('#tabs [data-tab="tester"].on')) showTab(menuOpen ? (net ? 'who' : 'how') : 'setup');
}
function tryCode() {
  const f = $('meCode'), code = f.value.trim(); f.value = '';
  if (!unlock(code)) { hint(txt('That is not the tester code'), 2200); return false; }
  conn?.tester?.(code);   // online the server checks it too, and tells the others
  showTester(); hint(txt('Tester badge on: the Tester tab is in the menu'), 3000);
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
  if ((TEST && !q.has('notice')) || window.__clock || PRACTICE) return;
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
  window.__lms = { missionsView, profile, pointsView, raceHost, arenaHost, standHost, marketHost, get voice() { return mapVoice; }, flags, rally, langKeys, peopleView, translate, news, get boot() { return boot; }, get logoFilm() { return logoPlaying(); }, music, aerieView, fairView, gameDoors, brawlDoor, simDoor, insideDoor, ship, storyDoor, aerieShow, gauges, hud, hudAudit, hint, galaxyServer, builtView, builtToggle, get planetCard() { return planetCard; }, planetOpen, watchView, fightPage, systemPage, placeCard, whaleCard, missions, goPlace, hereSys, wingView, wingToggle, mercView, mercToggle, mercTarget, hallView, hallOpen, hangarView, depot, crew, get commander() { return commander; }, card, looksGot, wingGot, get looks() { return looks; }, get miniGame() { return minimap.miniGame; },
    g, bots, view, targetAt, tapMap, miniToWorld, showTab, guide, showFull, askReset() { askShown.clear(); }, openRing, closeRing, closeAim, overview, ownWin, pictureFit, get ringFid() { return bar.ringFid; }, get brkPid() { return skills.brkPid; }, drawMini, drawEdge, edgeState, TICK, drawBetween, snapFleets,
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
    get behindStill() { return behind.still; },
    boostFleets,
    newGame,
    get game() { return g; },
    get seedNow() { return seedNow; },
    get galaxy() { return galaxy; },
    get galView() { return galView; },
    get galHere() { return galHere; },
    enterGalaxy, pickFaction, sides, get offline() { return isOffline(); }, get lobby() { return lobby; },
    versionLine, showVersion, repair,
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
    window.__lmsUpd = startDiceUpdate({ el: $('upd'), words: wordsIn });
  });
  return updLoad;
}
window.diceUpdate = (m) => { window.__diceUpdate = m; return loadUpdate(); };
window.diceUpdating = (s) => { window.__diceUpdating = s; return loadUpdate(); };
if (window.__diceUpdate || window.__diceUpdating) loadUpdate();
import('./last-stop.js').then((m) => m.askLastStop()).catch(() => {});   // the app: it froze or crashed the last time
window.__started = true; // the app: these pages run (WebSet.java goes back to its own ones without this)
