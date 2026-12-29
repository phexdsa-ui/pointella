// Last Man Standing: your ship's level on the page (docs/lms/inside.md; the points are the rules', levels.js): the number in a ring
// of dots on your frame's corner, a word when it rises, and what the rooms (inside-door.js) are told.
//
//   const ship = createShipLevel({ el, store, onRise })
//     el          the badge on the frame     store: localStorage     onRise({ level, opens })   opens: the title of a room that opens now, or null
//   ship.own()            the points this phone kept of games without a server
//   ship.seen(xp, on)     the points now, as often as you like; on: a game online, whose points the server keeps
//   ship.news(on)         { level, xp, next, k, ... } as last seen there: for a battle, which has no level of its own
import { levelNews } from './levels.js';
import { ROOMS } from '../../src/station/rooms.js';
import { BRAND } from '../../ui/brand.js';
import { t as txt } from '../../ui/text.js';

export const SHIP_KEY = 'lms.ship', DOTS = 16;
export function createShipLevel({ el, store = localStorage, onRise = () => {} }) {
  const kept = () => { try { const k = JSON.parse(store.getItem(SHIP_KEY)); return { own: k?.own > 0 ? k.own : 0, online: k?.online > 0 ? k.online : 0 }; } catch { return { own: 0, online: 0 }; } };
  const cv = el.appendChild(el.ownerDocument.createElement('canvas')), num = el.appendChild(el.ownerDocument.createElement('b')); let said = '', was = null;
  function draw(n) {
    const lit = n.next === null ? DOTS : Math.floor(n.k * DOTS), is = `${n.level} ${lit}`; if (is === said) return; said = is; num.textContent = n.level;
    el.title = n.next === null ? txt('Your ship: level {level}, the highest', { level: n.level }) : txt('Your ship: level {level}', { level: n.level });
    cv.width = cv.height = 68; const g = cv.getContext('2d'); for (let i = 0; i < DOTS; i++) { const a = i / DOTS * Math.PI * 2 - Math.PI / 2; g.fillStyle = i < lit ? BRAND.color['mood-amber'] : BRAND.color['rim-strong']; g.beginPath(); g.arc(34 + Math.cos(a) * 29, 34 + Math.sin(a) * 29, i < lit ? 3.6 : 2.4, 0, 7); g.fill(); }
  }
  return {
    own: () => kept().own,
    news: (on) => { const k = kept(); return levelNews(on ? k.online : Math.max(k.own, k.online)); },
    seen(xp, on) {
      const n = levelNews(xp), k = kept(), key = on ? 'online' : 'own'; draw(n);
      if (k[key] !== xp) { k[key] = xp; try { store.setItem(SHIP_KEY, JSON.stringify(k)); } catch { /* no storage: only this visit */ } }
      if (was && was.on === on && n.level > was.level) onRise({ level: n.level, opens: Object.values(ROOMS).find((R) => R.opens > was.level && R.opens <= n.level)?.title ?? null });
      was = { on, level: n.level }; return n;
    },
    fresh() { was = null; },   // another game, another seat: no word about the difference
  };
}
