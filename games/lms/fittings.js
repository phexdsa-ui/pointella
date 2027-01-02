// Last Man Standing: the gear of ships and rooms (docs/lms/crew-gear.md). Chill only. No drawing, no page: rules.js asks it, so
// every phone and the server have the same numbers.
// Phex: "outfitting points which will upgrade rooms or ships with gear [...] the outfitting gives the stats", and on the numbers
// "make them way smaller. add even levels to earn on top after unlock. let them slowely grow". So a piece begins tiny and grows
// with its own ten levels, which it earns only while it is fitted.
//
//   PLACES[place]       { icon, name, spots: [{ id, name, pieces: [three ids, by what they cost] }] }   nine places, three spots each
//   PIECES[id]          { id, place, spot, cost: 1 to 3, name, gives, takes }   gives, takes: a key of GIVES
//   costOf(ids)         the outfitting points a list of pieces needs
//   pieceLevel(xp)      1 to GEAR_TOP
//   boonOf(id, xp, soft)   [[key, n]]: what it gives and takes now, n in percent (or whole: command, logistics). soft: half the price (Elite)
//   sumBoons(list)      { key: n }, the fights' ones together no more than FIGHT_CAP
import { t as txt } from '../../ui/text.js';

export const GEAR_TOP = 10;
// points a piece needs for each level (choice: the last one after about three months of play, like the ship's level)
export const GEAR_NEED = Object.freeze([0, 0, 1000, 3000, 7000, 13000, 22000, 35000, 53000, 76000, 105000]);
export const GROW = Object.freeze({ 1: [0.5, 1.5], 2: [1, 3], 3: [1.5, 4.5] });   // percent at level 1 and at level 10, by what it costs (choice)
export const WHOLE_AT = Object.freeze({ 1: [1], 2: [1, 10], 3: [1, 5, 10] });   // command and logistics cannot grow by half a place: one more at each of these levels
export const TAKES = 1, FIGHT_CAP = 15;               // what a piece of 3 points takes; all fights' bonuses together (choices)

// what gear can give. fight: counts for the cap. less: the number goes down, and that is the good thing (a wait, a cost)
export const GIVES = Object.freeze({
  dmg: { name: txt('Damage'), fight: true }, hp: { name: txt('Health'), fight: true }, speed: { name: txt('Speed') }, hold: { name: txt('Cargo') },
  hunt: { name: txt('Damage to monsters'), fight: true }, siege: { name: txt('Damage to motherships'), fight: true },
  guns: { name: txt('Mothership\'s guns'), fight: true }, hull: { name: txt('Mothership\'s hull'), fight: true }, mend: { name: txt('Hull repair') },
  boostWait: { name: txt('Speed up is ready sooner'), less: true }, boostFor: { name: txt('Speed up lasts longer') }, cmd: { name: txt('Command'), whole: true },
  refill: { name: txt('Fleets fill up faster') }, newShips: { name: txt('New ships') }, comeback: { name: txt('Lost ships come home sooner'), less: true },
  bring: { name: txt('Ore, ice and gas brought home') }, log: { name: txt('Logistics'), whole: true }, build: { name: txt('Build time'), less: true },
  energy: { name: txt('Energy') }, teleport: { name: txt('Teleport cost'), less: true }, jump: { name: txt('Jump cost'), less: true },
  dig: { name: txt('Digging') }, epWait: { name: txt('Exploration points come back sooner'), less: true }, mpWait: { name: txt('Mission points come back sooner'), less: true },
});

const SPOTS = {
  dart: ['dart', txt('Darts'), [['guns', txt('Guns'), 'dmg', 'hp', [txt('Quick guns'), txt('Long guns'), txt('Storm guns')]], ['hull', txt('Hull'), 'hp', 'speed', [txt('Light plates'), txt('Hard plates'), txt('Full armour')]], ['engine', txt('Engine'), 'speed', 'hp', [txt('Tail burner'), txt('Twin burner'), txt('Overdrive')]]]],
  lance: ['lance', txt('Lances'), [['guns', txt('Main gun'), 'siege', 'dmg', [txt('Focus lens'), txt('Long barrel'), txt('Siege gun')]], ['hull', txt('Hull'), 'hp', 'speed', [txt('Slim plates'), txt('Double wall'), txt('Bulkheads')]], ['bay', txt('Bay'), 'hold', 'dmg', [txt('Side pods'), txt('Cargo bay'), txt('Salvage bay')]]]],
  ward: ['ward', txt('Wards'), [['guns', txt('Guns'), 'hunt', 'hold', [txt('Side guns'), txt('Broadside'), txt('Hammers')]], ['hull', txt('Shield'), 'hp', 'speed', [txt('Field coil'), txt('Twin coil'), txt('Dome')]], ['bay', txt('Hold'), 'hold', 'speed', [txt('Big hold'), txt('Deep hold'), txt('Freighter')]]]],
  ship: ['mothership', txt('Mothership'), [['guns', txt('Guns'), 'guns', 'hull', [txt('Deck guns'), txt('Gun ring'), txt('Star cannon')]], ['hull', txt('Hull'), 'hull', 'mend', [txt('Patches'), txt('Second skin'), txt('Fortress')]], ['drones', txt('Repair drones'), 'mend', 'guns', [txt('Spare drone'), txt('Drone pair'), txt('Drone swarm')]]]],
  bridge: ['bridge', txt('Bridge'), [['helm', txt('Helm'), 'boostWait', 'boostFor', [txt('Quick orders'), txt('Pilot desk'), txt('Race desk')]], ['push', txt('Boosters'), 'boostFor', 'boostWait', [txt('Small push'), txt('Long push'), txt('Full push')]], ['command', txt('Command'), 'cmd', 'boostWait', [txt('Duty desk'), txt('War table'), txt('High seat')]]]],
  hangar: ['hangar', txt('Hangar'), [['dock', txt('Dock'), 'refill', 'newShips', [txt('Quick dock'), txt('Twin dock'), txt('Ring dock')]], ['shop', txt('Workshop'), 'newShips', 'refill', [txt('Toolbox'), txt('Crane'), txt('Twin crane')]], ['beacon', txt('Beacon'), 'comeback', 'refill', [txt('Small beacon'), txt('Bright beacon'), txt('Lighthouse')]]]],
  refinery: ['refinery', txt('Refinery'), [['smelter', txt('Smelter'), 'bring', 'energy', [txt('Small oven'), txt('Melting pot'), txt('Furnace')]], ['drones', txt('Drone bay'), 'log', 'build', [txt('Drone rack'), txt('Drone deck'), txt('Drone hive')]], ['build', txt('Builders'), 'build', 'bring', [txt('Print arm'), txt('Print line'), txt('Print hall')]]]],
  engine: ['engine', txt('Engine room'), [['reactor', txt('Reactor'), 'energy', 'teleport', [txt('Power cells'), txt('Outer ring'), txt('Twin star')]], ['coils', txt('Coils'), 'teleport', 'energy', [txt('Tuned coils'), txt('Cold coils'), txt('Deep coils')]], ['drive', txt('Jump drive'), 'jump', 'energy', [txt('Star chart'), txt('Jump lens'), txt('Rift lens')]]]],
  observ: ['observatory', txt('Observatory'), [['scope', txt('Telescope'), 'dig', 'hold', [txt('Small glass'), txt('Great glass'), txt('Deep eye')]], ['globe', txt('Star globe'), 'epWait', 'hold', [txt('Sky map'), txt('Sky globe'), txt('Living map')]], ['radio', txt('Radio'), 'mpWait', 'dig', [txt('Small dish'), txt('Wide dish'), txt('Great dish')]]]],
};
export const PIECES = {}, PLACES = {};
for (const [place, [icon, name, spots]] of Object.entries(SPOTS)) {
  PLACES[place] = Object.freeze({ id: place, icon, name, spots: Object.freeze(spots.map(([spot, word, gives, takes, names]) => Object.freeze({ id: spot, name: word,
    pieces: Object.freeze(names.map((n, i) => { const id = `${place}-${spot}-${i + 1}`; PIECES[id] = Object.freeze({ id, place, spot, cost: i + 1, name: n, gives, takes: i === 2 ? takes : null }); return id; })) }))) });
}
Object.freeze(PIECES); Object.freeze(PLACES);
export const PLACE_IDS = Object.freeze(Object.keys(PLACES)), SHIPS = Object.freeze(['dart', 'lance', 'ward']);

export const costOf = (ids) => ids.reduce((n, id) => n + (PIECES[id]?.cost ?? 0), 0);
export function pieceLevel(xp = 0) { let n = 1; while (n < GEAR_TOP && xp >= GEAR_NEED[n + 1]) n++; return n; }
export function boonOf(id, xp = 0, soft = false) {
  const P = PIECES[id]; if (!P) return [];
  const lv = pieceLevel(xp), whole = GIVES[P.gives].whole, [a, b] = GROW[P.cost];
  const n = whole ? WHOLE_AT[P.cost].filter((k) => lv >= k).length : a + (b - a) * (lv - 1) / (GEAR_TOP - 1);
  return [[P.gives, n], ...(P.takes ? [[P.takes, -TAKES * (soft ? 0.5 : 1)]] : [])];
}
// boons: [[key, n]] of one ship type or of the mothership with its rooms
export function sumBoons(boons) {
  const out = {}; for (const [k, n] of boons) out[k] = (out[k] ?? 0) + n;
  let over = Object.keys(out).reduce((n, k) => n + (GIVES[k].fight ? Math.max(0, out[k]) : 0), 0);
  if (over > FIGHT_CAP) for (const k of Object.keys(out)) if (GIVES[k].fight && out[k] > 0) out[k] *= FIGHT_CAP / over;
  return out;
}
