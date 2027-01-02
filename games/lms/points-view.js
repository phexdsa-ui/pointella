// Last Man Standing: Dot Coins and the three kinds of points, a column going down under your clock (docs/lms/hud.md; Phex: "under the
// clock but all going down"). Chill only. On a very low screen two by two: a column has no room there (choice). A tap opens the
// profile page's Points, which says what each is for and when the next one comes.
//
//   const pv = createPointsView({ el, onTap })
//   pv.show(pts)      pts: points.js, or null: nothing to show here
import { BACK } from './points.js';
import { dotRing } from './gauges.js';
import { dotIcon } from '../../ui/icons.js';
import { BRAND } from '../../ui/brand.js';
import { num, short, t as txt } from '../../ui/text.js';

const C = BRAND.color;
// in order; icon, colour and name are also the profile page's
export const POINT_LOOK = Object.freeze({
  coins: { icon: 'credit', col: C['mood-amber'], name: txt('Dot Coins'), from: txt('Out of treasures, and from the junk Ivan sells for you') },
  mp: { icon: 'mp', col: C['mood-rose'], name: txt('Mission points'), from: txt('For missions: special monster fights and pirate hunts') },
  ep: { icon: 'ep', col: C['mood-peri'], name: txt('Exploration points'), from: txt('For discovering systems and scanning planets') },
  tp: { icon: 'tp', col: C['mood-mint'], name: txt('Team points'), from: txt('Out of events, by the event of the day') },
});
export const fillOf = (k, pts) => (k === 'mp' || k === 'ep' ? Math.min(1, pts[k] / BACK.full) : pts[k] > 0 ? 1 : 0);

export function createPointsView({ el, onTap = () => {} }) {
  const doc = el.ownerDocument, items = {};
  for (const [k, L] of Object.entries(POINT_LOOK)) {
    const p = doc.createElement('span'); p.className = 'pv'; p.dataset.k = k; p.style.setProperty('--c', L.col);
    p.innerHTML = '<span class="pv-r"><canvas></canvas><i class="pv-i"></i></span><span class="pv-n"><b></b><small></small></span>';
    dotIcon(p.querySelector('.pv-i'), L.icon); el.append(p); items[k] = { p, cv: p.querySelector('canvas'), b: p.querySelector('b'), small: p.querySelector('small'), was: '' };
  }
  el.addEventListener('click', onTap);
  return {
    show(pts) {
      if (el.hidden !== !pts) el.hidden = !pts;
      if (!pts) return;
      for (const [k, it] of Object.entries(items)) {
        const of = k === 'mp' || k === 'ep' ? BACK.full : 0, is = `${pts[k]} ${it.cv.clientWidth}`; if (it.was === is) continue;
        it.was = is; it.b.textContent = short(pts[k], { from: 10000 }); it.small.textContent = of ? `/${of}` : ''; it.p.title = `${POINT_LOOK[k].name}: ${num(pts[k])}${of ? ` / ${of}` : ''}`;
        dotRing(it.cv, fillOf(k, pts), POINT_LOOK[k].col, 16);
      }
    },
  };
}
