// Last Man Standing: how to play, a book for each game (docs/lms/start-screen.md; Phex: "how to play needs to be per
// game mode. chill needs a complex one"). Shown by guide.js in the start screen's and the menu's How to play tab.
//
//   HOW[mode]   'chill', 'battle' or 'rift': its chapters [{ id, name, icon, items }]; an item is one page:
//               { id, name, about, steps: [[icon key, text], ...], draw(g, w, h, t) }
//
// Text is plain, with :key: for an icon (icons.js); numbers come from the rules, so they stay true when a rule changes.
// Pages are short: a picture that moves, one or two sentences, then steps to do.

import { TYPES, RULES, MONSTERS, TEAMS } from './rules.js';
import { MAX_LEVEL, XP } from './levels.js';
import { STRUCT, BUILD, OWN, DECAY, LEVEL, NETWORK } from './build.js';
import { ECO } from './economy.js';
import { PIRATE } from './pirates.js';
import { MERC } from './mercs.js';
import { RIFT } from './rift.js';
import { WAR } from './war.js';
import { DISCOVER } from './travel.js';
import { buildGalaxy } from './galaxy.js';
import { GUIDE } from './guide.js';
import { drawMothership, drawFlagship, drawShipHD, drawPlace, drawPopcorn, drawRimShip } from './looks.js';
import { drawMonster, drawTreasure } from './monsters.js';
import { drawPlanet, drawSun } from './stars.js';
import { drawDeposit } from './eco-view.js';
import { structModel, drawStruct } from './struct-art.js';
import { riftModel } from './rift-art.js';
import { dome, drawRiftAnchor, drawRiftHq } from './rift-view.js';
import { AERIE_DIR, AERIE_MODEL } from './aerie-art.js';
import { hallModel, stale } from './hall-art.js';
import { drawHall } from './hall-models.js';
import { PRESETS } from './hall.js';
import { drawIcon } from '../../ui/icons.js';
import { BRAND } from '../../ui/brand.js';
import { span, t as txt, num } from '../../ui/text.js';

const C = BRAND.color, TAU = Math.PI * 2, MINT = TEAMS[0].color, ROSE = TEAMS[1].color;
const min = Math.min, cos = Math.cos, sin = Math.sin;
const chapter = (id, name, icon, items) => ({ id, name, icon, items });
const from = (id) => GUIDE.find((x) => x.id === id).items;   // the pages that show one kind of thing each (guide.js)
const only = (id, ...ids) => from(id).filter((x) => ids.includes(x.id));
const cost = (c) => Object.entries(c).map(([k, n]) => `${n} ${txt(k)}`).join(', ');

// ---------- pictures ----------
const dots = (g, x, y, r, col, n, size = 1.6, spin = 0, a = 1) => { g.fillStyle = col; g.globalAlpha = a; for (let i = 0; i < n; i++) { const q = i / n * TAU + spin; g.beginPath(); g.arc(x + cos(q) * r, y + sin(q) * r, size, 0, 7); g.fill(); } g.globalAlpha = 1; };
const way = (g, x0, y0, x1, y1, col, t, n = 14) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const u = (i / n + t * 0.12) % 1; g.globalAlpha = 0.25 + 0.6 * sin(u * Math.PI); g.beginPath(); g.arc(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 1.7, 0, 7); g.fill(); } g.globalAlpha = 1; };
const ship = (g, x, y, s, t, type = 'dart', dir = 0, col = MINT) => { for (const [i, lx, ly] of [[0, 0, 0], [1, -2.4, -2], [2, -2.4, 2]]) drawShipHD(g, x + (lx * cos(dir) - ly * sin(dir)) * s, y + (lx * sin(dir) + ly * cos(dir)) * s, s, col, dir, type, t, i); };
const icon = (g, key, x, y, r, t) => drawIcon(g, key, x, y, r * 1.7, t);
const model = (kind, v = {}) => (g, w, h, t) => drawStruct(g, structModel(kind), w, h, t, { team: [111, 226, 184], zoom: 1.05, ...v });
// a finger's tap: a ring of dots that closes in, twice for a double tap
const taps = (g, x, y, t, twice = true) => { const u = t % 2.4; for (const at of twice ? [0, 0.35] : [0]) { const k = (u - at) / 0.5; if (k > 0 && k < 1) dots(g, x, y, 30 - 20 * k, C.dot, 18, 2, 0, 1 - k * 0.6); } };

let gal = null;
const TEAM_ALPHA = { rim: 0.95, outer: 0.75, wild: 0.7 };
// the galaxy: its systems as dots in their island's colour; lit: which zones stand out
function galaxyPic(lit) {
  return (g, w, h, t) => {
    gal ??= buildGalaxy(1);
    const S = min(w, h) * 0.47, a = t * 0.03;
    for (const s of gal.systems) {
      const x = w / 2 + (s.x * cos(a) - s.y * sin(a)) * S, y = h / 2 + (s.x * sin(a) + s.y * cos(a)) * S, own = TEAM_ALPHA[s.zone], on = !lit || lit(s);
      g.fillStyle = own ? TEAMS[s.arm]?.color ?? C.ink : s.zone === 'core' ? C['mood-coral'] : C.ink; g.globalAlpha = on ? own ?? 0.9 : 0.16;
      g.beginPath(); g.arc(x, y, s.home || s.heart ? 4 : on ? 2 : 1.4, 0, 7); g.fill();
      if (s.home && on) dots(g, x, y, 8, TEAMS[s.arm]?.color ?? C.ink, 10, 1.2, t * 0.5);
    }
    g.globalAlpha = 1;
  };
}
const discs = (keys) => (g, w, h, t) => { const r = min(w / keys.length / 2.6, h * 0.2); keys.forEach((k, i) => { const x = w * (i + 0.5) / keys.length; dots(g, x, h / 2, r * 1.25, C.dot, 26, 1.3, t * 0.2, 0.6); icon(g, k, x, h / 2, r * 0.8, t); }); };
const mining = (kind, look, type) => (g, w, h, t) => {
  const s = min(w, h), px = w * 0.68, py = h * 0.5; drawPlanet(g, px, py, s * 0.24, t, look, -0.8, -0.4, {});
  const a = t * 0.5, dx = px + cos(a) * s * 0.36, dy = py + sin(a) * s * 0.3; drawDeposit(g, dx, dy, s * 0.09, kind, t, 0.8, 3);
  const u = t * 0.8; ship(g, dx + cos(u) * s * 0.13, dy + sin(u) * s * 0.13, s * 0.022, t, type, u + Math.PI / 2);
  way(g, dx, dy, w * 0.16, h * 0.5, C['mood-amber'], t); drawMothership(g, w * 0.2, h * 0.5, s * 0.11, t, MINT, { hull: 1 });
};
const fight = (id) => (g, w, h, t) => {
  const s = min(w, h); drawTreasure(g, w * 0.72, h * 0.84, s * 0.05, t); drawMonster(g, id, w * 0.7, h * 0.46, s * 0.13, t, w * 0.2, h * 0.5);
  ship(g, w * 0.24 + sin(t) * 8, h * 0.36, s * 0.03, t, 'lance', 0.1); ship(g, w * 0.2 + sin(t + 1) * 8, h * 0.64, s * 0.03, t, 'ward', -0.1);
  drawPopcorn(g, w * 0.46, h * 0.5, s * 0.05, (t * 0.7) % 1, ROSE, 2);
};

// ---------- pages every game has ----------
const send = (once) => ({ id: 'send', name: once ? txt('One tap sends them') : txt('Tap twice to send'), draw: (g, w, h, t) => { const u = (t % 4) / 4, x = w * (0.2 + 0.55 * u); way(g, w * 0.2, h * 0.6, w * 0.78, h * 0.4, C.dot, t); taps(g, w * 0.78, h * 0.4, t, !once); ship(g, x, h * 0.6 - h * 0.2 * u * 0.95, min(w, h) * 0.03, t, 'dart', -0.15); },
  about: (once ? txt('Pick your fleets on the discs at the right edge, then tap the map once.') : txt('Pick your fleets on the discs at the right edge, then tap the map: a ring opens there. Its first disc sends them, and so does a second tap on the circle.')),
  steps: [['send', txt('Tap a fleet disc to pick or unpick it. :all: picks all of them or none.')], ['all', txt('Double tap a disc for only that fleet. Swipe along the discs for a group.')],
    ['attack', txt('Crossed blades mark a fight. Tap them to join, or to see it in 3D.')],
    ['target', txt('What you tap says what they do: fight an enemy or a monster, fetch a bonus, join a fight, or just fly there. Your mothership means home.')],
    ['map', txt('Drag to look round, pinch to zoom. The minimap jumps to where you tap it.')], ['place', txt('Hold a finger on the map for its coordinates: send them in the chat, a tap on them goes there.')]] });
const ring = { id: 'ring', name: txt('The ring round a fleet'), draw: (g, w, h, t) => { const s = min(w, h), r = s * 0.33; ship(g, w / 2, h / 2, s * 0.04, t, 'lance', 0); ['send', 'home', 'retreat', 'boost', 'group'].forEach((k, i) => { const a = -Math.PI / 2 + (i - 2) * 0.75; icon(g, k, w / 2 + cos(a) * r, h / 2 + sin(a) * r + s * 0.06, s * 0.075, t); }); dots(g, w / 2, h / 2, s * 0.2, C.dot, 30, 1.4, t * 0.3, 0.7); },
  about: txt('A long tap on a disc, or a tap on your fleet on the map, looks at it and opens its ring. With a ring open, a long tap on a disc sends that fleet home.'),
  steps: [['send', txt('Send only this fleet: then tap where.')], ['home', txt('Fly home. The big :home: under :all: brings all picked fleets.')], ['retreat', txt('Out of a fight and home in {retreatS} s, for {retreatLoss}% of its ships.', { retreatS: RULES.retreatS, retreatLoss: RULES.retreatLoss * 100 })],
    ['boost', txt('Speed up for {boostS} s, ready again after {boostCd} s. A double tap on the fleet does it too.', { boostS: RULES.boostS, boostCd: RULES.boostCd })], ['group', txt('Add it to the picked group.')]] };
const counters = { id: 'types', name: txt('What beats what'), draw: (g, w, h, t) => { const s = min(w, h), r = s * 0.3, on = Math.floor(t / 1.6) % 3; ['dart', 'lance', 'ward'].forEach((k, i) => { const a = -Math.PI / 2 + i * TAU / 3, b = a + TAU / 3, x = w / 2 + cos(a) * r * 1.5, y = h * 0.54 + sin(a) * r; if (i === on) way(g, x, y, w / 2 + cos(b) * r * 1.5, h * 0.54 + sin(b) * r, C['mood-amber'], t * 3, 10); drawShipHD(g, x, y, s * 0.075, MINT, 0, k, t, i); }); },
  about: txt('Every fleet flies one ship type. The right one hits half as hard again, the wrong one a third less.'),
  steps: [['dart', TYPES.dart.about], ['lance', TYPES.lance.about], ['ward', TYPES.ward.about]] };
const losses = (mode) => ({ id: 'losses', name: txt('Ships come back'), draw: (g, w, h, t) => { const s = min(w, h); drawMothership(g, w * 0.7, h / 2, s * 0.17, t, MINT, { hull: 0.8 }); const u = (t % 3) / 3; ship(g, w * (0.12 + 0.36 * u), h * 0.5, s * 0.03, t, 'dart', 0); way(g, w * 0.12, h * 0.5, w * 0.56, h * 0.5, MINT, t); },
  about: txt('A fleet holds {cap} Darts, {cap2} Lances or {cap3} Wards, and all three are equally strong. A place in your reserve fills two Darts or one Lance; a Ward takes two. It fights to its last ship; then it is back at your mothership and fills up from your reserve. Retreat saves nine in ten.', { cap: RULES.cap * RULES.size.dart, cap2: RULES.cap, cap3: RULES.cap * RULES.size.ward }),
  steps: [['ships', txt('{replenishN} new ships arrive every {replenishS} minutes.', { replenishN: RULES.replenishN, replenishS: RULES.replenishS / 60 })], ['monster', txt('Ships a monster shoots down are never lost: they are whole again at home.')],
    ...(mode === 'chill' ? [['time', txt('Ships lost to another team in a battle zone come back after {comebackS} minutes.', { comebackS: WAR.comebackS / 60 })]] : mode === 'rift' ? [['heal', txt('A beaten mothership is back at its HQ after {backS} s.', { backS: RIFT.backS })]] : [['heal', txt('Your mothership has a hull. At zero it is beaten, and its first fight after that scores double.')]])] });
const flagsBook = chapter('flags', txt('Flagships'), 'shift', from('flags').map((x) => ({ ...x, about: x.about.replace(txt(' Every fleet flies under one flagship, picked in the setup.'), txt(' Each fleet has one: pick it on your fleet cards on the start screen.')) })));
const talk = (chill) => ({ id: 'talk', name: chill ? txt('You are not alone') : txt('Talk and help'), draw: discs(chill ? ['chat', 'team', 'wing', 'me'] : ['chat', 'help', 'defend', 'attack']),
  about: chill ? txt('Everyone you meet is a person, and most of what you build helps your whole team.') : txt('Your team can come and help, and so can you.'),
  steps: [['chat', (chill ? txt('The line at the bottom opens the chat: your team, everyone in this system, and your Wing.') : txt('The line at the bottom opens the chat: your team or the whole match.'))],
    ...(chill ? [] : [['help', txt('Ask for help, then tap your mothership (defend) or a target (attack).')], ['target', txt('Looks at the last ask of your team.')]]),
    ['me', txt('Your picture is your profile: name, photo, commander, and :share: a link that brings friends straight here.')], ['full', txt('Full screen. :helpq: opens this book while the game goes on.')]] });

// ---------- Chill ----------
const S = STRUCT, rents = MERC.ranks;
const chill = [
  chapter('start', txt('First steps'), 'play', [
    { id: 'what', name: txt('One galaxy for everybody'), draw: galaxyPic(), about: txt('No clock and no points. You drop in, gather, build and hunt with whoever is there, and leave when you like. What you built stays.'),
      steps: [['station', txt('You start at home, on your colour\'s island. It is safe there: no pirates.')], ['galaxy', txt('Over 500 systems wait on the galaxy map.')], ['team', txt('People of other colours only fight you in the battle zones and the core.')]] },
    { id: 'five', name: txt('Your first ten minutes'), draw: mining('ore', 'amber', 'ward'), about: txt('Do these in order and you have a base that feeds itself.'),
      steps: [['ore', txt('Send all fleets to a rock in the belt that shows :ore:. They fill up and fly home by themselves.')], ['ice', txt('Do the same at a moon or the ice planet for :ice:.')], ['st-solar', txt('Build a solar array: {cost}. It makes energy for good.', { cost: cost(S.solar.cost) })],
        ['st-drill', txt('Build a drill on a deposit: {cost}. It digs while you do something else.', { cost: cost(S.drill.cost) })], ['st-station', txt('Build a station once the team bank has {cost}: room for more of everything.', { cost: cost(S.station.cost) })], ['monster', txt('Then go and hunt a monster together.')]] },
  ]),
  chapter('ship', txt('Your ship\'s level'), 'inside', [
    { id: 'level', name: txt('It grows with what you do'), draw: discs(['inside', 'upgrade']), about: txt('{n} levels, about a week of playing. The number sits on your frame\'s corner, its dots show how near the next one is. You never lose a level.', { n: MAX_LEVEL }),
      steps: [['ore', txt('Bring home ore, ice and gas: about a point for ten. Rare ones bring more.')], ['build', txt('Build and raise: a fifth of what it cost.')], ['monster', txt('A monster beaten: {monster} points for everyone who fought it. A pirate: {pirate}.', { monster: XP.monster, pirate: XP.pirate })], ['galaxy', txt('A system you discover: {found}.', { found: XP.found })], ['inside', txt('Tap :inside: at the bottom. Rooms, chairs and docked ships open with your level, and you furnish them.')]] },
  ]),
  chapter('fleets', txt('Your fleets'), 'send', [send(false), ring, counters, losses('chill')]),
  chapter('gather', txt('Gather'), 'ore', [
    { id: 'mine', name: txt('Dig and carry'), draw: mining('ice', 'sky', 'lance'), about: txt('Tap a deposit with fleets picked, then Mine. They circle it, fill their holds and fly home alone.'),
      steps: [['ward', txt('A Ward carries {ward}, a Lance {lance}, a Dart {dart}: Wards are your miners, Darts are quick.', { ward: ECO.hold.ward, lance: ECO.hold.lance, dart: ECO.hold.dart })], ['ore', txt('Ore: rich rocks along the belt.')], ['ice', txt('Ice: moons and the ice planet.')], ['gas', txt('Gas: the ring of the ringed planet.')], ['energy', txt('Energy: close to the sun and in the comet\'s tail.')], ['time', txt('A deposit runs low and fills up again by itself.')]] },
    { id: 'bank', name: txt('Your bank and your team\'s'), draw: discs(['ore', 'ice', 'gas', 'energy']), about: txt('The counters at the top show what you have, and small under it what your team has. {teamShare}% of all you earn goes to the team.', { teamShare: ECO.teamShare * 100 }),
      steps: [['me', txt('You pay for what you build.')], ['team', txt('The team bank pays for the station and everything on planets.')], ['jump', txt('Your own bank travels with you, the team\'s stays in its system.')]] },
    { id: 'rare', name: txt('Crystal and antimatter'), draw: (g, w, h, t) => { const s = min(w, h); drawDeposit(g, w * 0.32, h / 2, s * 0.2, 'crystal', t, 1, 2); drawDeposit(g, w * 0.68, h / 2, s * 0.2, 'antimatter', t, 1, 5); }, about: txt('Two rare ones, for the big repairs in the core. Their counters show once you have some.'),
      steps: [['crystal', txt('Crystal: battle zones, your own wilds, the core, and old ruins.')], ['antimatter', txt('Antimatter: only in the core, hot and close to the sun.')]] },
  ]),
  chapter('energy', txt('Energy'), 'energy', [
    { id: 'energy', name: txt('What energy is for'), draw: model('solar'), about: txt('Your mothership makes a little by itself: {trickle} a minute. The rest you gather or produce.', { trickle: ECO.trickle * 60 }),
      steps: [['teleport', txt('Teleport: {tpBase} energy, {tpPerK} more for each 1,000 of distance and {tpFleet} for each fleet along. No waiting time.', { tpBase: ECO.tpBase, tpPerK: ECO.tpPerK, tpFleet: ECO.tpFleet })], ['st-portal', txt('A fleet through a warp portal: {jump} energy.', { jump: S.portal.jump })], ['st-solar', txt('A solar array makes {energy} a second, a gas reactor {energy2} but burns gas.', { energy: S.solar.energy, energy2: S.reactor.energy })], ['store', txt('You can hold {energyMax}.', { energyMax: num(ECO.energyMax) })]] },
    { id: 'tp', name: txt('Move your mothership'), draw: (g, w, h, t) => { const s = min(w, h), u = (t % 4) / 4; g.globalAlpha = 1 - u; drawMothership(g, w * 0.25, h / 2, s * 0.15, t, MINT, { hull: 1 }); g.globalAlpha = u; drawMothership(g, w * 0.75, h / 2, s * 0.15, t, MINT, { hull: 1 }); g.globalAlpha = 1; dots(g, w * 0.75, h / 2, s * (0.4 - 0.12 * u), C.dot, 40, 1.8, t); way(g, w * 0.25, h / 2, w * 0.75, h / 2, C['mood-coral'], t * 3); },
      about: txt('Close to a deposit your fleets fly short ways. That is worth more than fast ships.'), steps: [['teleport', txt('Tap :teleport:, drag the see-through station where you want it and press Teleport. It charges {teleportDelay} s; tap :teleport: again to stop.', { teleportDelay: RULES.teleportDelay })], ['group', txt('Fleets at home and in your picked group come along, unless they fight.')], ['nope', txt('Not in rocks, not in the sun, not on top of others.')]] },
  ]),
  chapter('build', txt('Build'), 'build', [
    { id: 'how', name: txt('Place it, a convoy brings it'), draw: (g, w, h, t) => { const s = min(w, h), u = (t % 5) / 5; drawMothership(g, w * 0.2, h * 0.5, s * 0.12, t, MINT, { hull: 1 }); way(g, w * 0.2, h * 0.5, w * 0.78, h * 0.5, C['mood-amber'], t); for (let i = 0; i < 3; i++) drawRimShip(g, 'hauler', w * (0.2 + 0.5 * u) - i * s * 0.11, h * 0.5 + sin(t + i) * 4, s * 0.05, MINT, 0); dots(g, w * 0.82, h * 0.5, s * 0.2, C.dot, 30, 1.8, t * 0.2, 0.8); icon(g, 'st-turret', w * 0.82, h * 0.5, s * 0.11, t); },
      about: txt('Nothing appears at once: three haulers carry it there. Until they arrive, look after them.'), steps: [['build', txt('Tap :build:, then the spot. A ring of what you can build opens.')], ['ok', txt('Green numbers: you have it. Red: that much is missing.')], ['nope', txt('It cannot go there. The hint says why when you tap it.')], ['wait', txt('All your haulers are out: wait a moment.')], ['ok', txt('Pick one, then press it in the middle.')]] },
    { id: 'limits', name: txt('Command and logistics'), draw: discs(['command', 'logistics']), about: txt('Drills, solar arrays, reactors and turrets are your own and count on your own limits, in the whole galaxy. What everybody uses counts on your team\'s, in each system.'),
      steps: [['command', txt('Your command: how many structures of your own you can keep. {cmd}, and one more with every rank of your ship.', { cmd: OWN.cmd })], ['logistics', txt('Your logistics: how many of your convoys and drones fly at once. {log}, one more with every rank, and one for a station and each shipyard of your team there.', { log: OWN.log })],
        ['team', txt('Your team\'s: command {cmd}, {cmd2} more with a station. Logistics {log}, {log2} more with a station, {log3} with a shipyard.', { cmd: BUILD.cmd, cmd2: S.station.cmd, log: BUILD.log, log2: S.station.log, log3: S.shipyard.log })]] },
    { id: 'worn', name: txt('Repair what you built'), draw: discs(['repair', 'alert']), about: txt('Everything built wears down, also while you are away. At nothing it falls apart and its place is free.'),
      steps: [['time', txt('Your own last {a} days at level 1, {b} at level 2 and {c} at level 3. The team\'s last {n}.', { a: DECAY.own[0], b: DECAY.own[1], c: DECAY.own[2], n: DECAY.team })], ['repair', txt('Amber, under half its health: it works at half speed. Repair it in Buildings, or all of yours at once.')], ['alert', txt('Coral, under {n}%: a teammate who repairs it takes it over.', { n: DECAY.take * 100 })]] },
    ...[['station', txt('The heart of a base, one a team. Convoys start here and drones unload here.'), [['team', txt('The team bank pays it.')]]],
      ['drill', txt('Sits by a deposit and digs for you. A drone carries it home.'), [['reach', txt('Within {near} of a deposit. Up to {n} players can drill there.', { near: S.drill.near, n: OWN.drills })], ['pirates', txt('Pirates hunt its drone: keep a turret near.')]]],
      ['solar', txt('Energy from the sun, all the time. Your first building.'), []],
      ['reactor', txt('Twice the energy of a solar array, for {burn} gas a second.', { burn: S.reactor.burn }), []],
      ['turret', txt('Shoots pirates, and helps your fleets against monsters.'), [['range', txt('Range {range}. The ring shows it before you build.', { range: S.turret.range })]]],
      ['portal', txt('Two of them make a short cut. Fleets sent to one come out at your team\'s next.'), [['energy', txt('{jump} energy a fleet.', { jump: S.portal.jump })]]],
      ['shipyard', txt('More haulers and drones at the same time.'), []]].map(([k, about, steps]) => ({ id: k, name: txt(':st-{k}: {name}', { k, name: S[k].name }), about, draw: model(k), steps: [['build', cost(S[k].cost)], ...steps] })),
    { id: 'levels', name: txt('Raise it, repair it'), draw: (g, w, h, t) => { [0, 1, 2].forEach((i) => { g.save(); g.translate(w * i / 3, 0); drawStruct(g, structModel('turret'), w / 3, h, t, { team: [111, 226, 184], zoom: 0.8 + i * 0.22 }); g.restore(); for (let k = 0; k <= i; k++) { g.fillStyle = C['mood-amber']; g.beginPath(); g.arc(w * (i + 0.5) / 3 + (k - i / 2) * 10, h - 12, 3, 0, 7); g.fill(); } }); },
      about: txt('Tap a building for its page, or :built: for all your team has built anywhere. {max} levels, each stronger.', { max: LEVEL.max }),
      steps: [['upgrade', txt('Level 2 costs {cost}× its price, level 3 {cost2}×. It works on while the convoy comes.', { cost: LEVEL.cost[1], cost2: LEVEL.cost[2] })], ['repair', txt('Hurt? A repair costs up to half its price.')], ['takedown', txt('Take down gives half back and frees command.')]] },
  ]),
  chapter('pirates', txt('Pirates'), 'pirates', [
    { id: 'pirates', name: txt('They want your convoys'), draw: (g, w, h, t) => { const s = min(w, h); way(g, w * 0.1, h * 0.62, w * 0.9, h * 0.62, C['mood-amber'], t); drawRimShip(g, 'hauler', w * 0.44, h * 0.62, s * 0.08, MINT, 0); for (let i = 0; i < 2; i++) { const a = t * 0.8 + i * Math.PI; drawRimShip(g, 'raider', w * 0.5 + cos(a) * s * 0.4, h * 0.5 + sin(a) * s * 0.26, s * 0.075, C['mood-coral'], a + Math.PI / 2); } },
      about: txt('Weak against you, deadly for haulers and drones. The first raid comes after {first} s, then one about every {every} minutes. None on your island\'s safe outer half.', { first: PIRATE.first, every: (PIRATE.every / 60).toFixed(1) }),
      steps: [['dart', txt('They run when a fleet comes. Darts catch them.')], ['ore', txt('Each one you beat drops {loot} ore.', { loot: PIRATE.loot })], ['st-turret', txt('A turret on the way does it for you.')], ['station', txt('Your mothership shoots them when they come close.')]] },
  ]),
  chapter('monsters', txt('Monsters'), 'monster', [
    { id: 'hunt', name: txt('Hunt together'), draw: fight('kraken'), about: txt('They are far too strong for one. Bring friends, mercs or turrets, and everyone who fought gets the treasure.'),
      steps: [['ward', txt('The right ship type hits {monsterWeak}× as hard: see each one\'s page.', { monsterWeak: RULES.monsterWeak })], ['alert', txt('Badly hurt, it calls its kin. Beat them first: they shield it.')], ['danger', txt('In its last {rageAt}% it rages and hits {rage}× as hard.', { rageAt: RULES.rageAt * 100, rage: RULES.rage })], ['time', txt('It is back after {monsterBack} minutes.', { monsterBack: RULES.monsterBack / 60 })]] },
    ...from('monsters').map((x) => ({ ...x, name: MONSTERS[x.id].name, about: MONSTERS[x.id].about, steps: [[MONSTERS[x.id].weak, txt('{name} hit it {monsterWeak}× as hard.', { name: TYPES[MONSTERS[x.id].weak].name, monsterWeak: RULES.monsterWeak })]] })),
    { id: 'treasure', name: txt(':treasure: Treasures'), draw: (g, w, h, t) => drawTreasure(g, w / 2, h * 0.58, min(w, h) * 0.2, t), about: txt('They open into looks for your mothership, flagships and fleets, and gear for your commander. Never into strength.'),
      steps: [['hall', txt('Fly your mothership to the heart of your Wing\'s hall and analyse one there.')], ['outfit', txt('Wear what you found in the Hangar, under your picture.')]] },
  ]),
  chapter('planets', txt('Planets'), 'planet', [
    { id: 'take', name: txt('Take a planet'), draw: (g, w, h, t) => { const s = min(w, h); drawPlanet(g, w / 2, h / 2, s * 0.27, t, 'sky', -0.8, -0.4, {}); dots(g, w / 2, h / 2, s * 0.38, C.dot, 48, 2, t * 0.3); drawMonster(g, 'wyrm', w / 2 + cos(t * 0.4) * s * 0.52, h / 2 + sin(t * 0.4) * s * 0.3, s * 0.05, t); }, about: txt('With no fleet picked, tap a planet: its card shows its guard, its deposits and what you can do.'),
      steps: [['monster', txt('A guard attacks whoever digs there. Beat it.')], ['st-network', txt('While it is gone, build a suppression network from the card: {cost}, from the team bank.', { cost: cost(S.network.cost) })], ['ok', txt('While it has team energy the guard stays away and the planet is yours.')], ['danger', txt('Out of energy? The guard wakes {wake} s later.', { wake: NETWORK.wake })]] },
    ...[['rig', txt('Its deposits hold more and fill up faster, for everyone.')], ['dock', txt('Your team\'s fleets unload here and dig on. Later it repairs them and is a portal too.')], ['grid', txt('Shoots pirates near the planet. Later it guards the network and fights the guard.')]].map(([k, about]) => ({ id: k, name: txt(':st-{k}: {name}', { k, name: S[k].name }), about, draw: model(k), steps: [['build', txt('{cost}, from the team bank.', { cost: cost(S[k].cost) })], ['planet', txt('Only on a planet your team holds, from its card.')]] })),
  ]),
  chapter('galaxy', txt('The galaxy'), 'galaxy', [
    { id: 'map', name: txt('Jump to another system'), draw: galaxyPic(), about: txt(':galaxy: opens the galaxy map, :system: goes back. Your mothership and all your fleets jump together.'),
      steps: [['target', txt('Tap a system: its board shows what it holds and how dangerous it is.')], ['jump', txt('Press :jump: to go. Right now, while we explore, every jump to a system you know is free.')], ['search', txt('Your map is your own: follow a way into the dark and you discover the next system, for {n} :ep:.', { n: DISCOVER.ep })], ['time', txt('A system sleeps when nobody is there. Your buildings wait.')]] },
    { id: 'island', name: txt('Your island'), draw: galaxyPic((s) => (s.zone === 'rim' || s.zone === 'outer') && s.arm === 0), about: txt('Nobody from another team builds or fights here.'),
      steps: [['ok', txt('The outer half, round your home: no pirates at all.')], ['pirates', txt('The half towards the middle: pirates, and more to find.')]] },
    { id: 'wilds', name: txt('Wilds and battle zones'), draw: galaxyPic((s) => s.zone === 'inner' || s.zone === 'wild'), about: txt('Monsters 1.5× as tough, twice the pirates, and :crystal:.'),
      steps: [['monster', txt('Your own wilds, on your way in: one crystal deposit and no other teams.')], ['zone', txt('A battle zone lies between two islands: two crystal deposits, prizes, and the other colours.')]] },
    { id: 'core', name: txt('The core'), draw: galaxyPic((s) => s.zone === 'core'), about: txt('The middle of the galaxy: monsters twice as tough and more of them, :antimatter: and the ruins of whoever was here before.'),
      steps: [['danger', txt('Other teams can fight you here, for double war score.')], ['team', txt('Come as a group.')]] },
  ]),
  chapter('war', txt('Battle zones'), 'zone', [
    { id: 'prize', name: txt('Take a prize system'), draw: (g, w, h, t) => { const s = min(w, h); drawSun(g, w / 2, h / 2, s * 0.13, t, 'yellow'); dots(g, w / 2, h / 2, s * 0.36, C['mood-amber'], 40, 2.2, t * 0.4); ship(g, w * 0.24, h * 0.42, s * 0.03, t, 'lance', 0.2); ship(g, w * 0.76, h * 0.6, s * 0.03, t, 'ward', Math.PI + 0.2, ROSE); }, about: txt('Each battle zone has two, ringed in amber. Be the only team there for {prizeS} minutes and it is yours.', { prizeS: WAR.prizeS / 60 }),
      steps: [['dig', txt('Each prize: {prizeBoost}% more mining for your whole team, everywhere.', { prizeBoost: WAR.prizeBoost * 100 })], ['count', txt('Also {scoreHour} war score an hour.', { scoreHour: WAR.scoreHour })]] },
    { id: 'beaten', name: txt('When you lose'), draw: (g, w, h, t) => drawMothership(g, w / 2, h / 2, min(w, h) * 0.2, t, MINT, { hull: 0.2 }), about: txt('You are sent home to your island, whole again. Your bank stays yours.'),
      steps: [['count', txt('A beaten mothership is {scoreDown} war score for the other team, {scoreDown2} in the core.', { scoreDown: WAR.scoreDown, scoreDown2: WAR.scoreDown * WAR.coreX })], ['time', txt('Lost ships are back after {comebackS} minutes.', { comebackS: WAR.comebackS / 60 })]] },
  ]),
  chapter('walls', txt('Walls'), 'gate', [
    { id: 'walls', name: txt('Three walls to the middle'), draw: model('anchor'), about: txt('While we explore only the Warden line stops you. The other two can be opened already, and what your team opens stays open.'),
      steps: [['st-anchor', txt('The ion veil, across your island: build a veil anchor in a gate system ({cost}).', { cost: cost(S.anchor.cost) })], ['warden', txt('The Warden line, on the way out: help to beat a Warden in a gate system. Then it is open for you, for good.')], ['st-gateway', txt('The gravity rift, round the core: repair an ancient gate.')]] },
  ]),
  chapter('ruins', txt('Ruins'), 'ruin', ['gateway', 'forge', 'beacon', 'bastion'].map((k) => ({ id: k, name: txt(':st-{k}: {name}', { k, name: S[k].name }), draw: model(k, { fix: 0.6 }), about: `${S[k].about[0].toUpperCase()}${S[k].about.slice(1)}.`, steps: [['repair', txt('{cost}, in the core, with :build: on the ruin.', { cost: cost(S[k].cost) })], ['time', txt('It takes {span}. Guard it.', { span: span(S[k].fix) })]] }))),
  chapter('wings', txt('Wings'), 'wing', [
    { id: 'wing', name: txt('Fly in a Wing'), draw: discs(['wing', 'chat', 'hall']), about: txt('A Wing is your clan: up to 30 people of one colour, with a name, a tag, a crest and a chat of its own.'),
      steps: [['me', txt('Tap :wing: at the bottom to found one or join one.')], ['count', txt('Finding systems, building, prizes and beaten guards raise its level.')]] },
    { id: 'hall', name: txt('The hall'), draw: (() => { let m = null; return (g, w, h, t) => drawHall(g, (m = m && !stale(m) ? m : hallModel({ ...Object.values(PRESETS)[0], trophies: [] }, { tier: 2, members: 6, on: 6 })), w, h, t, { team: [111, 226, 184], zoom: 1.1 }); })(), about: txt('Your Wing\'s own system, built from the Wing bank the way you want it. A show of what you did together, never strength.'),
      steps: [['ore', txt('Give ore to the Wing bank on the Wing page.')], ['outfit', txt('Founder and stewards shape it: heart, orbits, works, light.')], ['treasure', txt('It is where treasures are opened.')]] },
  ]),
  chapter('mercs', txt('Aerie and mercs'), 'merc', [
    { id: 'aerie', name: txt('The Aerie'), draw: (g, w, h, t) => drawPlace(g, AERIE_MODEL, w / 2, h / 2, min(w, h) * 0.46, MINT, AERIE_DIR + sin(t * 0.3) * 0.25) || drawStruct(g, structModel(AERIE_MODEL), w, h, t, { team: [111, 226, 184], zoom: 1.1 }), about: txt('Your team\'s great station, one system south of home. Calm, and full of doors.'),
      steps: [['merc-dock', txt('The Merc dock.')], ['zone', txt('The event board: battles and Rift Breaches you can join from here.')], ['teleport', txt('A free teleporter to your Wing\'s hall and back.')]] },
    { id: 'merc', name: txt('Hire a crew'), draw: (g, w, h, t) => { const s = min(w, h); drawMothership(g, w * 0.34, h / 2, s * 0.17, t, MINT, { hull: 1 }); drawMothership(g, w * 0.72, h / 2, s * 0.12, t, MINT, { look: 'clockwork', hull: 1 }); dots(g, w * 0.72, h / 2, s * 0.26, C['mood-amber'], 30, 1.8, t * 0.4); }, about: txt('Up to {crews} crews fly for you. You rent them by the hour and call them for one mission at a time.', { crews: MERC.crews }),
      steps: [['merc', txt('A {name}: {cost} an hour. A {name2} is as strong as you: {cost2}.', { name: rents.rookie.name, cost: cost(rents.rookie.rent), name2: rents.veteran.name, cost2: cost(rents.veteran.rent) })], ['target', txt('Missions: hunt a monster, guard a spot, escort, break a raid, or aid your fight. :merc: is at the bottom.')], ['time', txt('After a mission they rest {breakS} minutes.', { breakS: MERC.breakS / 60 })]] },
  ]),
  flagsBook,
  chapter('people', txt('People'), 'team', [talk(true)]),
];

// ---------- Battle ----------
const skill = (id, name, about, steps = []) => ({ id, name: `:${id}: ${name}`, about, steps, draw: discs([id]) });
const battle = [
  chapter('goal', txt('The goal'), 'play', [
    { id: 'goal', name: txt('Last team standing'), draw: (g, w, h, t) => TEAMS.forEach((k, i) => { const a = i * TAU / 4 + t * 0.1 + 0.6; drawMothership(g, w / 2 + cos(a) * w * 0.3, h / 2 + sin(a) * h * 0.28, min(w, h) * 0.11, t, k.color, { hull: 1 - i * 0.2 }); }), about: txt('Four teams, one map, one clock. Win by being the last team with a mothership, or by points when the time is up.'),
      steps: [['ships', txt('Every enemy ship you shoot down scores: a Dart {value}, a Lance {value2}, a Ward {value3}.', { value: TYPES.dart.value, value2: TYPES.lance.value, value3: TYPES.ward.value })], ['attack', txt('A mothership beaten: {msKill} points.', { msKill: RULES.msKill })], ['monster', txt('Monsters guard treasures worth 110 to 160 points.')], ['team', txt('Bots take every seat nobody has.')]] },
    { id: 'first', name: txt('Your first minute'), draw: (g, w, h, t) => { const s = min(w, h); drawMothership(g, w / 2, h / 2, s * 0.17, t, MINT, { hull: 1 }); dots(g, w / 2, h / 2, s * (0.45 - 0.1 * (t % 1)), C.dot, 40, 1.8, t); }, about: txt('You start somewhere random.'), steps: [['teleport', txt('You can teleport at once: go next to your team, or next to a bonus.')], ['ships', txt('Fetch the bonuses in amber rings.')], ['attack', txt('Then pick one enemy together and take its mothership.')]] },
  ]),
  chapter('fleets', txt('Your fleets'), 'send', [send(false), ring, counters, losses('battle')]),
  chapter('skills', txt('Skills'), 'shield', [
    skill('teleport', txt('Teleport'), txt('Your mothership jumps. It charges {teleportDelay} s where everyone can see it, then recharges {teleportCd} s.', { teleportDelay: RULES.teleportDelay, teleportCd: RULES.teleportCd }), [['group', txt('Fleets at home and in the picked group come along, unless they fight.')], ['nope', txt('Not inside the amber rings round a bonus.')]]),
    skill('shield', txt('Shield'), txt('Nobody can attack your mothership for {shieldS} s. It drops when you attack.', { shieldS: RULES.shieldS })), skill('breaker', txt('Shieldbreaker'), txt('Tap it, then a shielded mothership: its shield is gone.')),
    skill('fortify', txt('Fortify'), txt('Your fleets take half the damage for {fortifyS} s.', { fortifyS: RULES.fortifyS }), [['count', txt('You hold up to {skillMax}. Orbs on the map give more.', { skillMax: RULES.skillMax })]]), skill('double', txt('×2 points'), txt('Your fights now, or the next one, score double.'), [['count', txt('You hold up to {skillMax}.', { skillMax: RULES.skillMax })]]),
  ]),
  chapter('ms', txt('Motherships'), 'station', from('ms')),
  flagsBook,
  chapter('bonus', txt('Bonuses'), 'ships', [...from('bonus'), ...from('orbs'), ...from('map')]),
  chapter('monsters', txt('Monsters'), 'monster', from('monsters')),
  chapter('people', txt('Your team'), 'team', [talk(false)]),
];

// ---------- Rift Breach ----------
const inRing = (w, h) => [w / 2, h * 0.66, min(w * 0.42, h * 0.5)];   // where it stands in its picture
const hqPic = (broken) => (g, w, h, t) => {
  const [x, y, r] = inRing(w, h);
  if (drawRiftHq(g, x, y, r * 0.95, '#ff7ab0', 0.26 + sin(t * 0.3) * 0.25)) dome(g, x, y, r, 1.1, t, broken);
  else drawStruct(g, riftModel(broken ? 'rb-hq-breached' : 'rb-hq'), w, h, t, { team: [255, 122, 176], zoom: 1.1 });
};
const anchorPic = (lv) => (g, w, h, t) => drawRiftAnchor(g, lv, w / 2, h * 0.72, min(w, h) * 0.5, MINT, t * 0.2) || drawStruct(g, riftModel(`rb-anchor-${lv}`), w, h, t, { team: [111, 226, 184], zoom: 1.05 });
const rift = [
  chapter('goal', txt('The goal'), 'play', [
    { id: 'goal', name: txt('Take the other headquarters'), draw: hqPic(false), about: txt('Two teams, left against right, with a rift between you. Win by taking the other HQ.'),
      steps: [['rift', txt('Fight your way along the lanes from anchor to anchor.')], ['time', txt('No HQ taken when the clock ends: the team with more anchors wins.')], ['map', txt('Every match draws a new map. You always start on the left.')]] },
    { id: 'hq', name: txt('Breaching an HQ'), draw: hqPic(true), about: txt('It cannot be taken while its team holds the way to it.'),
      steps: [['rift', txt('Take an anchor next to it first.')], ['attack', txt('Then hold its ring with fleets for {hqTakeS} s.', { hqTakeS: RIFT.hqTakeS })], ['defend', txt('Yours is breached? One of your fleets in the ring stops it.')]] },
  ]),
  chapter('fleets', txt('Your fleets'), 'send', [send(true), ring, counters, losses('rift')]),
  chapter('anchors', txt('Rift anchors'), 'rift', [
    { id: 'take', name: txt('Take an anchor'), draw: anchorPic(0), about: txt('Fleets inside its ring fill it. Nobody needs to be beaten, but enemies in the ring stop it.'),
      steps: [['send', txt('{takeS} s with one fleet, up to twice as fast with more.', { takeS: RIFT.takeS })], ['lanes', txt('Only one next to an anchor you hold, or next to your HQ.')], ['defend', txt('Only fleets defend it: a mothership in the ring does not count.')]] },
    { id: 'grow', name: txt('Hold it and it grows'), draw: anchorPic(3), about: txt('The longer you hold one, the more it does.'),
      steps: [['time', txt('Level 1 after {levels} s: slower to take from you.', { levels: RIFT.levels[0] })], ['st-turret', txt('Level 2 after {levels} minutes: a turret.', { levels: RIFT.levels[1] / 60 })], ['heal', txt('Level 3 after {levels} minutes: it mends fleets and sends new ships.', { levels: RIFT.levels[2] / 60 })]] },
    { id: 'cut', name: txt('Cut them off'), draw: anchorPic(1), about: txt('An anchor with no way back to its HQ is weak: no growth, no turret, no mending, and slow to teleport to.'), steps: [['attack', txt('Strike behind their front and everything past it goes dim.')]] },
  ]),
  chapter('lanes', txt('Lanes and bridges'), 'lanes', [
    { id: 'lanes', name: txt('Stay in your lane'), draw: (g, w, h, t) => { for (let k = 0; k < 3; k++) { const y = h * (0.25 + k * 0.25); way(g, w * 0.08, y, w * 0.44, y, MINT, t); way(g, w * 0.92, y, w * 0.56, y, ROSE, t); } for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? C['mood-lilac'] : ROSE; g.beginPath(); g.arc(w / 2 + sin(i * 0.5 + t) * 7, h * i / 40, 1.8, 0, 7); g.fill(); } }, about: txt('Ridges close the lanes off. You change lanes at the HQ, or where two lanes share one anchor.'), steps: [['rift', txt('Bridges are the only way over the rift, each with an anchor on it. That is where the big fights are.')]] },
    { id: 'tp', name: txt('Teleport to an anchor'), draw: discs(['teleport', 'rift']), about: txt('Your mothership can go to your HQ or to any anchor your team holds.'),
      steps: [['time', txt('The rift slows it down: {tpBase} s and more with distance, {tpMax} s at most. Both ends see it.', { tpBase: RIFT.tpBase, tpMax: RIFT.tpMax })], ['teleport', txt('Tap :teleport:, then an anchor. Hold your finger to see where you will land.')], ['recharge', txt('Ready again after {tpCd} s.', { tpCd: RIFT.tpCd })]] },
  ]),
  chapter('skills', txt('Skills'), 'shield', battle.find((c) => c.id === 'skills').items.filter((x) => ['shield', 'breaker', 'fortify'].includes(x.id))),
  flagsBook,
  chapter('bonus', txt('Bonuses'), 'ships', [...only('bonus', 'ships', 'repair', 'recharge', 'overcharge'), ...only('orbs', 'fortify', 'mod')]),
  chapter('people', txt('Your team'), 'team', [talk(false)]),
];

export const HOW = Object.freeze({ chill, battle, rift });
