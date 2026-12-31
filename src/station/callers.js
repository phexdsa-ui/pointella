// Who of the crew wants to talk to you: a bubble of three dots over their head, wherever they walk or sit (docs/lms/crew.md; the game says who, inside-door.js).
//   const B = createCallers({ host, people, toScreen, free, taken, onTalk })
//     people.list (people.js)      toScreen(vector) { x, y, seen }      onTalk(id): a tap on a bubble
//     free()   { left, top, right, bottom }: where a bubble may be      taken()   boxes { x, y, w, h } it steps out of the way of (names, keys)
//   B.set([{ id, label }])         B.place()  every picture      B.shown  the ids to be seen now
import * as THREE from 'three';

const SIZE = 48, GAP = 4, OVER = 0.3; // px, px, metres over the head
export const TALL = 1.85;
export function createCallers({ host, people, toScreen, free, taken = () => [], onTalk = () => {} }) {
  const box = document.createElement('div'), v = new THREE.Vector3(); let who = []; box.id = 'callers'; host.append(box);
  const B = {
    shown: [],
    set(list) {
      who = (Array.isArray(list) ? list : []).filter((w) => typeof w?.id === 'string').map((w) => ({ id: w.id, label: String(w.label ?? '') }));
      box.replaceChildren(...who.map((w) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.who = w.id; b.title = w.label; b.setAttribute('aria-label', w.label); b.append(...[0, 1, 2].map(() => document.createElement('i'))); b.onclick = () => onTalk(w.id); b.hidden = true; w.el = b; return b; })); B.shown = [];
    },
    place() {
      if (!who.length) return; const F = free(), used = [...taken()]; B.shown = [];
      for (const w of who) {
        const P = people.list.find((p) => p.id === w.id); let on = !!P?.group.visible, x = 0, y = 0;
        if (on) { const p = toScreen(v.copy(P.group.position).setY(P.group.position.y + P.ground + (P.tall ?? TALL) + OVER)); on = p.seen && p.x > F.left && p.x < F.right && p.y > F.top - SIZE && p.y < F.bottom + SIZE; x = Math.min(F.right - SIZE, Math.max(F.left, p.x - SIZE / 2)); y = Math.min(F.bottom - SIZE, Math.max(F.top, p.y - SIZE)); }
        if (on) { // up out of the way of a name or a key; no room above: down; neither (a low screen): to the nearest free place at the side
          const hit = (X, at) => used.find((r) => X < r.x + r.w + GAP && X + SIZE + GAP > r.x && at < r.y + r.h + GAP && at + SIZE + GAP > r.y);
          const go = (X, way) => { let at = y, r; for (let i = 0; i < 24 && (r = hit(X, at)); i++) at = way < 0 ? r.y - SIZE - GAP - 0.5 : r.y + r.h + GAP + 0.5; return !hit(X, at) && at >= F.top && at <= F.bottom - SIZE ? at : null; };
          let to = go(x, -1) ?? go(x, 1);
          if (to === null) { let least = Infinity; const from = x; for (const X of used.flatMap((r) => [r.x - SIZE - GAP - 0.5, r.x + r.w + GAP + 0.5])) if (X >= F.left && X <= F.right - SIZE) for (const way of [-1, 1]) { const at = go(X, way), far = at === null ? Infinity : Math.hypot(X - from, at - y); if (far < least) { least = far; x = X; to = at; } } }
          y = to ?? y; used.push({ x, y, w: SIZE, h: SIZE }); w.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; B.shown.push(w.id);
        }
        w.el.hidden = !on;
      }
    },
  };
  return B;
}
