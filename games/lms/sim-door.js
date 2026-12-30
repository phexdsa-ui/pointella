// Last Man Standing: the battle simulator from the Aerie (docs/lms/battles.md, "The simulator"; Phex, 2026-12-25: "i need a
// battle simulator in the aerie. duel to massbattle"): its own page, games/battle-sim.html, over the game like Brawl.
//   const door = createSimDoor({ me })     me() -> { team, ships }   your colour and the ships you fly
import { createDoor } from './brawl-door.js';
import { t as txt } from '../../ui/text.js';

export function simUrl({ team = 0, ships = null } = {}) {
  const q = new URLSearchParams({ in: 'lms', team }); if (ships) q.set('ships', ships);
  return `${new URL('../battle-sim.html', import.meta.url).href.split('?')[0]}?${q}`;
}
export const createSimDoor = ({ me = () => ({}), ...more } = {}) => createDoor({ id: 'battleSim', title: txt('Battle simulator'), url: () => simUrl(me()), said: 'sim', ...more });
