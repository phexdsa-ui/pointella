// Last Man Standing: the Guide (the start menu's fourth tab). Every object of
// the game drawn big with its name and what it does, grouped by kind
// (motherships, ships, flagships, bonuses, orbs, the map). ‹ › or a swipe on
// the stage walks the group; a chip opens another group.
// (Phex 2026-12-15: "add some detailed help page presenting each object. same
// kind together to switch through with some fancy pointella style animation
// (the last ones we used for the animated die)")
//
// The switch is the Swarm die's (games/dice-fx.js): the old object's dots
// break loose, swirl round as a swarm and settle into the new object, which
// then comes alive. Both pictures are read back as dots (sampleDots), so any
// object morphs into any other.
//
//   const guide = createGuide({ stage, name, about, count, chips, prev, next, colour })
//   guide.frame(t)       draw (call every frame while the tab shows)
//   guide.go(step)       next (+1) or previous (-1) in the group, with the swarm
//   guide.group(id)      open another group at its first object
//   guide.now            { group, index, item, morphing }

import { TYPES, TYPE_IDS, FLAGS, FLAG_IDS, BONUS_KINDS, RULES, MONSTERS, MONSTER_IDS } from './rules.js';
import { drawMonster, drawTreasure } from './monsters.js';
import { drawMothership, drawShipHD, drawFlagship, drawRock, drawBonus, drawItem, drawPopcorn, formation, FEW, TEAM_LOOKS, LOOK_NAMES, FLAG_COLOUR } from './looks.js';
import { FLEETS, TEAM_FLEETS } from './fleets.js';
import { FACTIONS, loadShipArt, shipArt } from './ship-art.js';
import { BRAND } from '../../ui/brand.js';
import { dotIcons, BONUS_ICON } from '../../ui/icons.js';
import { iconText } from './words.js';
import { t as txt, tn as txn } from '../../ui/text.js';
// the icon keys of the bonuses and orbs (docs/icons.md)
const BONUS_IC = BONUS_ICON;   // icons.js: the same keys on the map

const C = BRAND.color;
const TEAM_COL = [C['mood-mint'], C['mood-rose'], C['mood-amber'], C['mood-lilac']];
const TEAM_NAME = ['Mint', 'Rose', 'Amber', 'Lilac'];
export const MORPH_S = 1.1;   // how long the swarm takes from one object to the next

// a ring of dots (no lines in the brand)
function ring(g, x, y, r, col, n, size, spin = 0, a = 1) {
  g.fillStyle = col; g.globalAlpha = a;
  for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2 + spin; g.beginPath(); g.arc(x + Math.cos(q) * r, y + Math.sin(q) * r, size, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
function fleet(g, w, h, t, type, colour) {
  const sc = Math.min(w, h) / (type === 'dart' ? 58 : 46), n = FEW[type];
  for (let i = 0; i < n; i++) {
    const [lx, ly] = formation(type, i, n);
    drawShipHD(g, w / 2 + lx * sc * (type === 'lance' ? 1.25 : 1) + (type === 'dart' ? sc * 2 : 0), h / 2 + ly * sc, sc * 2.6, colour, Math.sin(t * 0.5) * 0.1, type, t, i);
  }
}

const S = (w, h) => Math.min(w, h);
export const GUIDE = Object.freeze([
  { id: 'ms', name: txt('Motherships'), items: [
    { id: 'you', name: txt('Your mothership'), about: txt('Keep it alive: when every mothership of a team is down, the team is out. It teleports once at the start, then recharges. Your own wears the face\'s blue glow.'),
      draw: (g, w, h, t) => { g.fillStyle = 'rgba(64,140,255,0.16)'; g.beginPath(); g.arc(w / 2, h / 2, S(w, h) * 0.38, 0, 7); g.fill(); drawMothership(g, w / 2, h / 2, S(w, h) * 0.2, t, TEAM_COL[0], { look: 'bloom', hull: 1 }); } },
    ...TEAM_LOOKS.map((look, k) => ({ id: `team-${k}`,
      get name() { return `${TEAM_NAME[k]}: ${shipArt.ready ? FACTIONS[k].name : LOOK_NAMES[look]}`; },   // dots until the pictures are there
      get about() { return (shipArt.ready ? txt('Team {team}\'s motherships, from the {name} fleet, or {list} when its player picks that (your ships: on the start screen and in the Hangar). The arc of dots beside it is its hull: it goes red when low.', { team: TEAM_NAME[k], name: FACTIONS[k].name, list: TEAM_FLEETS[k].slice(1).map((id) => FLEETS[id].name).join(txt(' or ')) }) : txt('Team {team}\'s motherships, in the {look} look of the dice. The arc of dots beside it is its hull: it goes red when low.', { team: TEAM_NAME[k], look: LOOK_NAMES[look] })); },
      draw: (g, w, h, t) => drawMothership(g, w / 2, h / 2, S(w, h) * 0.2, t, TEAM_COL[k], { look, hull: k === 3 ? 0.25 : 0.8 - k * 0.15 }) })),
    { id: 'frost', name: txt('Frost shield'), about: txt('The shield :shield:: no one can attack it while it is up. It drops when you attack; you can still defend and join fights.'),
      draw: (g, w, h, t) => drawMothership(g, w / 2, h / 2, S(w, h) * 0.2, t, TEAM_COL[0], { look: 'bloom', hull: 1, shield: true }) },
    { id: 'ember', name: txt('Ember: beaten'), about: txt('A beaten mothership fights on. Its first fight after that scores double, once; then it burns.'),
      draw: (g, w, h, t) => drawMothership(g, w / 2, h / 2, S(w, h) * 0.2, t, TEAM_COL[1], { look: 'mimic', state: 'burn' }) },
  ] },
  { id: 'ships', name: txt('Ships'), items: TYPE_IDS.map((id) => ({ id, name: `:${id}: ${TYPES[id].name}: ${TYPES[id].effect}`, about: txn(TYPES[id].value, '{about} Speed {speed}, {n} point a ship.', '{about} Speed {speed}, {n} points a ship.', { about: TYPES[id].about, speed: TYPES[id].speed }),
    draw: (g, w, h, t) => fleet(g, w, h, t, id, TEAM_COL[0]) })) },
  { id: 'flags', name: txt('Flagships'), items: FLAG_IDS.map((id) => ({ id, name: `:${id}: ${FLAGS[id].name}`, about: txt('{about} Every fleet flies under one flagship, picked in the setup.', { about: FLAGS[id].about }),
    draw: (g, w, h, t) => drawFlagship(g, w / 2, h / 2, S(w, h) * 0.11, TEAM_COL[0], Math.sin(t * 0.6) * 0.2, id, t) })) },
  { id: 'bonus', name: txt('Bonuses'), items: [
    ...['ships', 'repair', 'recharge', 'overcharge'].map((id) => ({ id, name: `:${BONUS_IC[id]}: ${BONUS_KINDS[id].name}`, about: txt('{about}. A Black hole in an amber ring where no one can teleport, behind rocks. Fly a fleet over it; it comes back later.', { about: BONUS_KINDS[id].about }),
      draw: (g, w, h, t) => drawBonus(g, w / 2, h / 2, S(w, h) * 0.24, t, BONUS_IC[id]) })),
    { id: 'team', name: txt('Team bonus'), about: txt('The ring of four colours: whoever takes it gives it to the whole team, every standing teammate.'),
      draw: (g, w, h, t) => drawBonus(g, w / 2, h / 2, S(w, h) * 0.24, t, 'ships', { team: true }) },
  ] },
  { id: 'monsters', name: txt('Monsters'), items: MONSTER_IDS.map((id) => ({ id, name: `${MONSTERS[id].name}: +${MONSTERS[id].pts}`,
    about: txt('{about} It guards a treasure: beat it and your team gets {pts} points. {name} hit it 1.5x. Ships it shoots down come back whole when the fleet gets home: no losses. It comes back after {monsterBack} minutes.', { about: MONSTERS[id].about, pts: MONSTERS[id].pts, name: TYPES[MONSTERS[id].weak].name, monsterBack: Math.round(RULES.monsterBack / 60) }),
    draw: (g, w, h, t) => {
      const r = S(w, h) * (id === 'wyrm' ? 0.1 : id === 'maw' ? 0.17 : 0.12), tx = w / 2 + Math.cos(t * 0.6) * w * 0.35, ty = h / 2 + Math.sin(t * 0.9) * h * 0.3;
      drawTreasure(g, w / 2, id === 'wyrm' ? h / 2 : h * 0.8, S(w, h) * 0.05, t);
      drawMonster(g, id, w / 2, id === 'wyrm' ? h / 2 : h * 0.44, r, t, tx, ty);
    } })) },
  { id: 'orbs', name: txt('Orbs'), items: ['fortify', 'double', 'mod'].map((id) => ({ id, name: `:${BONUS_IC[id]}: ${BONUS_KINDS[id].name}`, about: (id === 'mod' ? txt('{about}. Orbs lie loose on the map and come back somewhere else.', { about: BONUS_KINDS[id].about }) : txt('{about}. Orbs lie loose on the map and come back somewhere else. You keep up to {skillMax}.', { about: BONUS_KINDS[id].about, skillMax: RULES.skillMax })),
    draw: (g, w, h, t) => drawItem(g, w / 2, h / 2, S(w, h) * 0.17, t, BONUS_IC[id], id === 'fortify' ? C['mood-mint'] : id === 'double' ? C['mood-amber'] : C['mood-lilac']) })) },
  { id: 'map', name: txt('The map'), items: [
    { id: 'rock', name: txt('Sand rock'), about: txt('Rocks block the way: fleets fly round them, so a bonus behind rocks takes longer to reach.'),
      draw: (g, w, h, t) => drawRock(g, w / 2, h / 2, S(w, h) * 0.26, t, 3) },
    { id: 'zone', name: txt('No-teleport ring'), about: txt('The amber rings round the bonuses: no mothership may teleport inside one.'),
      draw: (g, w, h, t) => { ring(g, w / 2, h / 2, S(w, h) * 0.38, C['mood-amber'], 40, 2, -t * 0.1, 0.6); drawBonus(g, w / 2, h / 2, S(w, h) * 0.12, t, 'heal'); } },
    { id: 'battle', name: txt('A fight'), about: txt('Fleets that meet fight inside a ring of light. Every ship shot down pops like popcorn and scores its points; a fleet that loses half its ships goes home.'),
      draw: (g, w, h, t) => {
        ring(g, w / 2, h / 2, S(w, h) * 0.36, '#eaf0ff', 36, 1.8, t * 0.7, 0.4 + 0.15 * Math.sin(t * 5));
        drawPopcorn(g, w / 2 + Math.sin(t) * 20, h / 2, S(w, h) * 0.06, (t * 0.7) % 1, TEAM_COL[1], 3);
        drawPopcorn(g, w / 2 - 30, h / 2 + 18, S(w, h) * 0.05, (t * 0.7 + 0.5) % 1, TEAM_COL[0], 2);
      } },
  ] },
]);

// the bright pixels of a picture as dots: [{ x, y, r, g, b }]
export function sampleDots(canvas, max = 700, step = 3) {
  const x = canvas.getContext('2d', { willReadFrequently: true }), { width: W, height: H } = canvas;
  const d = x.getImageData(0, 0, W, H).data, out = [];
  for (let y = 0; y < H; y += step) for (let i = 0; i < W; i += step) {
    const k = (y * W + i) * 4;
    if (d[k + 3] > 90 && d[k] + d[k + 1] + d[k + 2] > 150) out.push({ x: i, y, r: d[k], g: d[k + 1], b: d[k + 2] });
  }
  // keep max of them, spread evenly
  if (out.length <= max) return out;
  const keep = [], every = out.length / max;
  for (let i = 0; i < max; i++) keep.push(out[Math.floor(i * every)]);
  return keep;
}

export function createGuide({ stage, name, about, steps = null, count, chips, prev, next, groups = GUIDE, onOpen = () => {}, win = window }) {
  const doc = stage.ownerDocument;
  const off = doc.createElement('canvas');
  let gi = 0, ii = 0, morph = null, last = 0;
  let G = groups;
  const item = () => G[gi].items[ii];
  const size = () => {
    const dpr = Math.min(2, win.devicePixelRatio || 1), w = stage.clientWidth || 300, h = stage.clientHeight || 200;
    if (stage.width !== Math.round(w * dpr) || stage.height !== Math.round(h * dpr)) { stage.width = Math.round(w * dpr); stage.height = Math.round(h * dpr); }
    return { w, h, dpr };
  };
  // one picture of an object, on a canvas of its own (to read back as dots)
  function picture(it, t) {
    const { w, h, dpr } = size();
    off.width = stage.width; off.height = stage.height;
    const g = off.getContext('2d', { willReadFrequently: true });
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    it.draw(g, w, h, t);
    return off;
  }
  function words() {
    const it = item(), grp = G[gi];
    name.innerHTML = iconText(it.name); about.innerHTML = iconText(it.about); dotIcons(name); dotIcons(about);
    if (steps) { steps.innerHTML = (it.steps ?? []).map(([ic, text]) => `<li><i class="ti" data-ic="${ic}"></i><span>${iconText(text)}</span></li>`).join(''); dotIcons(steps); }
    count.textContent = `${ii + 1} / ${grp.items.length}`;
    for (const c of chips.querySelectorAll('[data-group]')) c.classList.toggle('on', c.dataset.group === grp.id);
  }
  loadShipArt().then((ok) => { if (ok) words(); });   // the team ships' names change with their looks
  const fill = () => chips.replaceChildren(...G.map((grp) => {
    const b = doc.createElement('button');
    b.className = 'pt-key'; b.dataset.group = grp.id;
    b.innerHTML = `<i class="ti" data-ic="${grp.icon ?? 'guide'}"></i><span>${grp.name}</span>`; dotIcons(b);
    b.addEventListener('click', () => { onOpen(grp.id); guide.group(grp.id); });
    return b;
  }));
  // start the swarm from what is on the stage now to the next object
  function swarmTo(ng, ni) {
    const from = sampleDots(stage), was = { gi, ii };
    gi = ng; ii = ni;
    const to = sampleDots(picture(item(), last));
    words();
    if (!from.length || !to.length) { morph = null; return; }
    // pair every dot: the bigger side sets the count, the other repeats
    const n = Math.max(from.length, to.length), pairs = [];
    for (let k = 0; k < n; k++) {
      const a = from[k % from.length], b = to[(k * 7919) % to.length];
      pairs.push({ a, b, spin: (k % 2 ? 1 : -1) * (1.5 + (k % 5) * 0.4), lift: 0.3 + ((k * 37) % 100) / 140, ph: (k * 2.39996) % 6.283 });
    }
    morph = { pairs, t0: last, was };
  }
  const guide = {
    get groups() { return G; },
    // another book (how.js: one for each game), open at its first page
    set(next) { G = next; gi = ii = 0; morph = null; fill(); words(); },
    get now() { return { group: G[gi].id, index: ii, item: item(), morphing: !!morph }; },
    go(step) {
      // past a chapter's last page the next one opens
      let g2 = gi, i2 = ii + step;
      if (i2 < 0) { g2 = (gi + G.length - 1) % G.length; i2 = G[g2].items.length - 1; } else if (i2 >= G[gi].items.length) { g2 = (gi + 1) % G.length; i2 = 0; }
      swarmTo(g2, i2);
    },
    group(id) {
      const k = G.findIndex((x) => x.id === id);
      if (k < 0 || (k === gi && !morph)) { if (k === gi) words(); return; }
      swarmTo(k, 0);
    },
    frame(t) {
      last = t;
      const { w, h, dpr } = size(), g = stage.getContext('2d', { willReadFrequently: true });
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, stage.width, stage.height);
      if (morph) {
        const u = Math.min(1, (t - morph.t0) / MORPH_S), e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
        const cx = stage.width / 2, cy = stage.height / 2, R = Math.min(stage.width, stage.height) * 0.32;
        const swirl = Math.sin(u * Math.PI);   // most loose half way
        for (const p of morph.pairs) {
          const bx = p.a.x + (p.b.x - p.a.x) * e, by = p.a.y + (p.b.y - p.a.y) * e;
          // the swarm: each dot circles the middle on its own orbit while it travels
          const q = p.ph + u * p.spin * Math.PI * 2;
          const x = bx + (cx + Math.cos(q) * R * p.lift - bx) * swirl * 0.7, y = by + (cy + Math.sin(q) * R * p.lift * 0.75 - by) * swirl * 0.7;
          const r = Math.round(p.a.r + (p.b.r - p.a.r) * e), gg = Math.round(p.a.g + (p.b.g - p.a.g) * e), b = Math.round(p.a.b + (p.b.b - p.a.b) * e);
          g.fillStyle = `rgb(${r},${gg},${b})`;
          g.beginPath(); g.arc(x, y, (1.1 + swirl * 0.9) * dpr, 0, 7); g.fill();
        }
        // the new object fades in as the swarm settles
        if (u > 0.75) { g.globalAlpha = (u - 0.75) / 0.25; g.drawImage(picture(item(), t), 0, 0); g.globalAlpha = 1; }
        if (u >= 1) morph = null;
        return;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      item().draw(g, w, h, t);
    },
  };
  prev.addEventListener('click', () => guide.go(-1));
  next.addEventListener('click', () => guide.go(1));
  // a swipe on the stage: left = next, right = previous
  let down = null;
  stage.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  stage.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) guide.go(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { down = null; });
  fill(); words();
  return guide;
}
