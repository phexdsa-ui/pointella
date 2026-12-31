// Last Man Standing: inside your mothership (docs/lms/inside.md; Phex, 2026-12-28: "oh yes i want them ingame"): the Interior
// designer's page, games/interior-designer.html, over the game like Brawl. What you furnish is kept on this device.
//   door.tell({ level, xp, next })     your ship's level (levels.js): which rooms are open; also while they are looked at
//   const door = createInsideDoor()     door.open(room) / door.close() / door.isOpen / door.frame     room: a room's id, or none: the whole ship
//   door.callers([{ id, label }])        who of the crew wants to talk to you (crew-view.js): a bubble over their head; a tap on it: onTalk(id)
//   onBusy(on): a shelf, the plan or a thing in hand is open in there; the Compass (hud.md) steps aside meanwhile
import { createDoor } from './brawl-door.js';
import { t as txt } from '../../ui/text.js';

export function insideUrl(room = null, { level = 1, xp = 0, next = 0, fix = null } = {}) {
  const q = new URLSearchParams({ in: 'lms', level, xp, next: next ?? 0 }); if (room) q.set('room', room); if (fix !== null) q.set('fix', fix);
  return `${new URL('../interior-designer.html', import.meta.url).href.split('?')[0]}?${q}`;
}
export function createInsideDoor({ onBusy = () => {}, onMend = () => {}, onTalk = () => {}, ...more } = {}) {
  let room = null, ship = {}, fix = null, who = []; const call = () => door.frame?.contentWindow?.postMessage({ inside: 'callers', who }, location.origin); const door = createDoor({ id: 'inside', title: txt('Inside your mothership'), url: () => insideUrl(room, { ...ship, fix }), said: 'inside', onSaid: (d) => { if (d.inside === 'busy') onBusy(!!d.on); else if (d.inside === 'mend') onMend(); else if (d.inside === 'talk') onTalk(d.who); else if (d.inside === 'ready') call(); }, ...more }), { open } = door;
  door.open = (to = null) => { room = to; open(); };
  door.tell = (n) => { if (n.xp === ship.xp && n.level === ship.level) return; ship = n; door.frame?.contentWindow?.postMessage({ inside: 'level', level: n.level, xp: n.xp, next: n.next }, location.origin); };
  door.fix = (step) => { if (step === fix) return; fix = step; door.frame?.contentWindow?.postMessage({ inside: 'fix', fix }, location.origin); };   // the start (repair-view.js): what is still broken, null: nothing
  door.callers = (list) => { who = list; call(); };
  return door;
}
