// Last Man Standing: the four fairs, amusement sectors at the galaxy's edge (docs/lms/fairs.md). Phex: "i want 4 indepent
// factions with their own sectors, at the edges of the map, one each between the player teams", "they offer amusement.
// thats where the minigames are hosted". Only what they are: galaxy.js lays them out, fair-view.js is their board,
// fair-art.js draws what stands there. No DOM: the server has it too.
//
//   FAIRS[k]        the fair between islands k and k + 1, behind battle zone k:
//                   { id, name, about, icon, host, says, games: [{ id, name, icon }], places: [{ name, star, thing }] }
//                   places[0] is its hub with the station; the rest of its FAIR.each systems have names like any other
//   FAIR            { each, r, size }  how many systems, how far out its middle is, how wide it is (galaxy units)
//   thingOf(s)      what stands in system s of a fair (fair-art.js): its hub's station or one of the big toys
//   fairName(s)     its fair's name, '' anywhere else
import { t as txt } from '../../ui/text.js';

export const FAIR = Object.freeze({ each: 8, r: 0.92, size: 0.095, gap: 0.045 });   // (choice)
// "One attraction each" is Phex's; names, hosts and looks: Phex, "fine".
export const FAIRS = Object.freeze([
  { id: 'arena', name: txt('Arena'), about: txt('Fights for fun'), icon: 'punch', host: 'polar-bear', says: txt('Gloves on, friend. Nobody gets hurt for long.'),
    games: [{ id: 'brawl', name: txt('Brawl'), icon: 'punch' }],
    places: [{ star: 'red' }, { name: txt('The Glove'), star: 'yellow', thing: 'glove' }, { name: txt('The Bell'), star: 'twin', thing: 'bell' }, { name: txt('The Trophy'), star: 'yellow', thing: 'trophy' }] },
  // the three colours of the race's track, each a system (Phex: "each color a system and the fleets jumping")
  { id: 'racing', name: txt('Racing'), about: txt('Races through gates and rifts'), icon: 'race', host: 'punk-woman', says: txt('Blink and you are last. Ready?'),
    games: [{ id: 'race', name: txt('Gate Racer'), icon: 'race' }],
    places: [{ star: 'twin' }, { name: txt('The Rim'), star: 'blue', thing: 'gate-blue' }, { name: txt('Whale Road'), star: 'yellow', thing: 'gate-mint' }, { name: txt('The Maw'), star: 'red', thing: 'gate-red' }] },
  { id: 'market', name: txt('Market'), about: txt('Relics, most of them real'), icon: 'relic', host: 'warrior', says: txt('Everything here is ancient. Trust me.'),
    games: [{ id: 'relic', name: txt('Relic dealer'), icon: 'relic' }],
    places: [{ star: 'yellow' }, { name: txt('The Lucky Coin'), star: 'yellow', thing: 'coin' }, { name: txt('The Crate'), star: 'red', thing: 'crate' }, { name: txt('Rubber Duck'), star: 'blue', thing: 'duck' }] },
  { id: 'stadium', name: txt('Stadium'), about: txt('Dice and big matches'), icon: 'die', host: 'femme-fatale', says: txt('Take a seat. The best ones are never empty for long.'),
    games: [{ id: 'dice', name: txt('Dice table'), icon: 'die' }],
    places: [{ star: 'blue' }, { name: txt('The Big Die'), star: 'yellow', thing: 'die' }, { name: txt('Disco Ball'), star: 'twin', thing: 'disco' }, { name: txt('The Doughnut'), star: 'red', thing: 'doughnut' }] },
].map((f) => Object.freeze(f)));
export const MARKET = FAIRS.findIndex((f) => f.id === 'market');
// what stands in the systems that are still free for more
export const TOYS = Object.freeze(['balloon', 'lolly', 'cone', 'carousel']);

export const thingOf = (s) => (s?.fair == null ? null : s.spot === 0 ? FAIRS[s.fair].id : FAIRS[s.fair].places[s.spot]?.thing ?? TOYS[(s.spot + s.fair) % TOYS.length]);
export const fairName = (s) => (s?.fair == null ? '' : FAIRS[s.fair].name);
