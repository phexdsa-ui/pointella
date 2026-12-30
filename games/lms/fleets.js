// Last Man Standing: the ship fleets and which three each team chooses from (docs/lms/model-ships.md; Phex: "lets give
// every color 3 to select. some will be duplicate than"). Looks only: weapons, speed and hull are the same in all of
// them. Kept on this phone, one pick a team ('lms.ships'); online the others see it (match.js 'ships').
//   FLEETS[id]            { name, ms, flags, fleet }: its mothership's model, its flagships' first part, its Dart, Lance, Ward
//   TEAM_FLEETS[team]     its three, the first is what you fly until you pick, and what bots fly
//   fleetOk(team, id)     that team may fly it
//   FLEET_ABOUT[id]       a line about it, for the start screen; fleetPicture(team, id): its small picture there (games/lms/factions/)
//   loadPicks(store), savePicks(store, picks)   [id of team 0, team 1, ...], always fleets that team may fly
import { t as txt } from '../../ui/text.js';
const own = (id, name) => Object.freeze({ name, ms: `${id}-mothership`, flags: id, fleet: Object.freeze([`${id}-dart`, `${id}-destroyer`, `${id}-cruiser`]) });
export const FLEETS = Object.freeze({
  gravity: Object.freeze({ name: 'Gravity', ms: 'gravity-mothership', flags: 'gravity', fleet: Object.freeze(['gravity-dart', 'destroyer', 'cruiser']) }),
  terran: Object.freeze({ name: 'Terran', ms: 'mothership', flags: 'flag', fleet: Object.freeze(['dart', 'slim-destroyer', 'heavy-cruiser']) }),
  dice: own('dice', 'Dice'), alien: own('alien', 'Alien'),
  orb: own('orb', 'Orb'), reef: own('reef', 'Reef'), aexes: own('aexes', 'Aexes'), thorn: own('thorn', 'Thorn'), regal: own('regal', 'Regal'), relic: own('relic', 'Relic'), dusk: own('dusk', 'Dusk'),
});
export const TEAM_FLEETS = Object.freeze([
  Object.freeze(['gravity', 'orb', 'reef']),     // Mint
  Object.freeze(['terran', 'aexes', 'thorn']),   // Rose
  Object.freeze(['dice', 'regal', 'relic']),     // Amber
  Object.freeze(['alien', 'dusk', 'reef']),      // Lilac: Reef twice, eleven fleets for twelve places
]);
export const FLEET_ABOUT = Object.freeze({   // choice: looks, never strength
  gravity: txt('Dark hulls held together by rings of pull'), orb: txt('Grey spheres on one long, burning drive'), reef: txt('Deep sea glass that swims through space'),
  terran: txt('White station rings, straight out of the yard'), aexes: txt('Scrap steel under red war paint'), thorn: txt('Black living hulls round a burning heart'),
  dice: txt('White dice, thrown and locked in orbit'), regal: txt('White and gold, dressed for the throne'), relic: txt('Bronze shells round an old light'),
  alien: txt('Grown, not built, and very much awake'), dusk: txt('Swept silver wings with violet eyes'),
});
export const fleetPicture = (team, id) => `${['mint', 'rose', 'amber', 'lilac'][team]}-${id}.webp`;
export const PICKS_KEY = 'lms.ships';
export const fleetOk = (team, id) => typeof id === 'string' && !!TEAM_FLEETS[team]?.includes(id);
export function loadPicks(store) {
  let had = null; try { had = JSON.parse(store.getItem(PICKS_KEY)); } catch { /* none, or a broken one */ }
  return TEAM_FLEETS.map((three, team) => (Array.isArray(had) && fleetOk(team, had[team]) ? had[team] : three[0]));
}
export function savePicks(store, picks) { try { store.setItem(PICKS_KEY, JSON.stringify(picks)); } catch { /* private mode: only until the game closes */ } }
