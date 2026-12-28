// Last Man Standing: inside your mothership (docs/lms/inside.md; Phex, 2026-12-28: "oh yes i want them ingame"): the Interior
// designer's page, games/interior-designer.html, over the game like Brawl. What you furnish is kept on this device.
//   const door = createInsideDoor()     door.open(room) / door.close() / door.isOpen / door.frame     room: a room's id, or none: the whole ship
import { createDoor } from './brawl-door.js';

export function insideUrl(room = null) {
  const q = new URLSearchParams({ in: 'lms' }); if (room) q.set('room', room);
  return `${new URL('../interior-designer.html', import.meta.url).href.split('?')[0]}?${q}`;
}
export function createInsideDoor(more = {}) {
  let room = null; const door = createDoor({ id: 'inside', title: 'Inside your mothership', url: () => insideUrl(room), said: 'inside', ...more }), { open } = door;
  door.open = (to = null) => { room = to; open(); };
  return door;
}
