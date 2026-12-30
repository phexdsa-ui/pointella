// Last Man Standing: the ring of the move indicator (Phex: "can we open a circle with teleport button ... and a move button
// (default action at top). 2nd tap on the blue circle triggers the default"). Two looks of one ring, a .lms-ring (hud.css #aring):
//   'aim'   round the spot a tap picked for the picked fleets: what they would do there on top, Teleport, Close
//   'flags', 'plant', 'flag'   the same ring for the flags (marks-view.js, its own box #flring)
//   'tp'    under the see-through station of a teleport: Teleport with its cost, Cancel. The station itself is view.tpPreview (view.js)
// What the discs do is the caller's (ui.js, "sending" and "where a teleport goes"); docs/lms/rules.md tells it all.
//
//   const r = createAimRing(box)
//   r.show(kind, items)   items: [{ id, icon, word, main, off, cost, a (angle), run }]; the same kind again only changes them
//   r.place(p)            follow the spot p on the screen, kept on it; r.at: where the ring's middle went
//   r.frame(t)            the halo's dots
//   r.close()             r.kind: 'aim', 'tp' or null
import { ringDisc, addHalo, drawHalo, keepOn, FLEET_HALO } from './ring.js';
import { dotIcon, ti, dotIcons } from '../../ui/icons.js';

const HALO = Object.freeze({ ...FLEET_HALO, fade: [0.1, 0.2, 0.75] });   // a light backing: the blue circle under it is what you tap
const LOOK = { aim: { all: 66 + 34, right: 70 }, tp: { all: 88 + 14, right: 0, bottom: 10 }, plant: { all: 88 + 14, right: 0, bottom: 10 }, flags: { all: 88 + 34, right: 0 }, flag: { all: 88 + 34, right: 0 } };   // the room each keeps to the screen's edge; aim: clear of the fleets

export function createAimRing(box) {
  let kind = null, at = null, items = [];
  function close() { kind = null; at = null; items = []; box.hidden = true; box.replaceChildren(); }
  function show(k, list) {
    items = list;
    if (k !== kind || box.querySelectorAll('.pt-disc').length !== list.length) {
      close(); kind = k; items = list; box.dataset.kind = k; box.hidden = false;
      if (k !== 'tp' && k !== 'plant') addHalo(box);
      list.forEach((it, i) => {
        const b = ringDisc(i, list.length, { a: it.a, cls: it.main ? 'main' : '' }); b.dataset.id = it.id; b.innerHTML = '<span class="w"></span>';
        b.addEventListener('click', (e) => { e.stopPropagation(); const now = items.find((x) => x.id === it.id); if (now && !now.off) now.run(); });
        box.append(b);
      });
    }
    for (const it of list) {
      const b = box.querySelector(`[data-id="${it.id}"]`), w = b.querySelector('.w'), key = `${it.word}|${it.cost ?? ''}|${!!it.poor}`;
      dotIcon(b, it.icon); b.disabled = !!it.off; b.title = it.word;
      if (w.dataset.key !== key) { w.dataset.key = key; w.textContent = it.word; if (it.cost) { w.insertAdjacentHTML('beforeend', ` <b class="${it.poor ? 'poor' : ''}">${ti('energy')}${it.cost}</b>`); dotIcons(w); } }
    }
  }
  return {
    show, close, get kind() { return kind; }, get at() { return at; },
    place(p) { if (kind) at = keepOn(box, p, LOOK[kind]); },
    frame(t) { if (kind === 'aim' || kind === 'flags' || kind === 'flag') drawHalo(box.querySelector('.halo'), t, HALO); },
  };
}
