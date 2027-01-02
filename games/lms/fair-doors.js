// Last Man Standing: the games of the fairs over the game (docs/lms/fairs.md), each its own page in a full-screen frame as Brawl is
// (brawl-door.js): you stay online, nothing of the map is drawn under it, and closing it takes the frame away with all it loaded.
//   const door = createGameDoor('race', { onClose })   'race', 'relic' or 'dice'; door.open() / close() / isOpen / frame; also(): more for its address
import { createDoor } from './brawl-door.js';
import { t as txt } from '../../ui/text.js';

const PAGES = { race: [() => new URL('../race.html', import.meta.url), txt('Gate Racer')], relic: [() => new URL('../relic.html', import.meta.url), txt('Relic dealer')], dice: [() => new URL('../dice.html', import.meta.url), txt('Dice table')] };
export const createGameDoor = (id, more = {}) => createDoor({ id: `fair-${id}`, title: PAGES[id][1], url: () => `${PAGES[id][0]().href.split('?')[0]}?in=lms${more.also?.() ?? ''}`, said: id, ...more });
