// The promo's shot list (docs/promo.md). Data plus a little setup code, played by
// games/promo/player.js on games/promo.html. Every shot is a real page of the game, played
// live; nothing here is a picture or a mock-up.
//
// A shot:
//   id        a name (?shot=<id> starts there)
//   len       seconds on screen (a shot plays on until the next one is ready)
//   card      { kicker, title, sub, logo }: a title card drawn by the player, no page; logo: the game's logo for its title
//   url       the page, from games/ (the player adds clock=hold and loads it behind the shot before)
//   ready(w)  true when the page has loaded (w: the page's window)
//   failed(w) a reason when the page could not load (the shot is skipped)
//   setup(w)  runs once it is ready, before the cut, time still stopped (async; yield often)
//   tick(w, t) every frame while it plays (t: seconds into the shot): camera moves
//   hide      CSS selectors of the page's own controls, hidden in the promo
//   captions  [[seconds, text], ...] in the caption pill
//   clock     false for a page without src/promo/clock.js: it runs from when it loads (fine for loops)
//   capY      where the caption pill sits from the top (CSS), when the page has its own bar there
//
// Choices made while building (Phex to confirm): the order, the lengths, the words, the
// seeds, the ships and characters picked, the title "Last Man Standing" with "a Pointella
// game" and the end card's link.

import { SHIPS } from '../../src/ships/ships.js';
import { RIGGED } from '../../src/chars/cast/rigged.js';

// Work in slices so the shot on screen keeps moving (the pages share one thread with the player).
// fn(i) returns true to stop early.
export async function sliced(n, fn, ms = 6) {
  for (let i = 0; i < n;) {
    const end = Date.now() + ms;
    while (i < n && Date.now() < end) if (fn(i++)) return true;
    await new Promise((r) => setTimeout(r, 0));
  }
  return false;
}

const lmsReady = (w) => !!w.__lms?.game && !!w.__lms.view;
const LMS_HIDE = '#hint';
const LMS_CAP = 'calc(max(18px, env(safe-area-inset-top)) + 84px)'; // under the game's top bar and its counter

// The busiest fight on the map: the battle with the most fleets in it.
function busiest(g) {
  let best = null, bn = 0;
  for (const bt of g.battles) {
    const n = g.fleets.filter((f) => f.battle === bt.id && f.ships > 0).length;
    if (n > bn) { bn = n; best = bt; }
  }
  return best;
}
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export const SHOTS = [
  { id: 'title', len: 3.2, card: { kicker: 'a Pointella game', title: 'Last Man Standing', logo: true, sub: 'Played live, nothing pre-made' } },
  {
    id: 'story', len: 20, url: 'scene.html?mode=story&seed=3&speed=1.5&fs=0',
    ready: (w) => !!w.__scene?.ready, failed: (w) => w.__scene?.error,
    hide: '#top, #full, #turn',
    captions: [[0.4, 'Two fleets meet at the vault'], [8.6, 'Then it wakes up'], [11, 'Truce: turn on it together']],
  },
  {
    id: 'ships', len: 8, url: 'ships.html?ship=destroyer&team=amber',
    ready: (w) => !!w.__ships?.ship && w.__ships.frames > 0, failed: (w) => w.__ships?.error,
    async setup(w) {
      w.document.getElementById('fight').click();
      for (let i = 0; i < 200 && !w.__ships.battle; i++) await new Promise((r) => setTimeout(r, 50));
    },
    hide: '.vw-top, .vw-dock, #bar, #fleet, #hp',
    captions: [[0.3, 'Ship against ship, in bursts']],
  },
  {
    id: 'hero', len: 6, url: 'rigged.html?who=warrior&coat=0&move=swing',
    ready: (w) => !!w.__rigged?.who && w.__rigged.frames > 0, failed: (w) => w.__rigged?.error,
    hide: '.vw-top, .vw-dock, #cast, #bar',
    captions: [[0.3, 'Heroes on a real skeleton']],
  },
  {
    id: 'boss', len: 10, url: 'scene.html?mode=boss&seed=5&fs=0',
    ready: (w) => !!w.__scene?.ready, failed: (w) => w.__scene?.error,
    hide: '#top, #full, #turn',
    captions: [[0.3, 'Take on the game\'s monsters']],
  },
  {
    id: 'battle', len: 7, url: 'lms.html?test&seed=7',
    ready: lmsReady, hide: LMS_HIDE, capY: LMS_CAP,
    async setup(w) {
      const L = w.__lms, g = L.game, bots = L.bots;
      L.running = false;
      let best = null;
      await sliced(20 * 240, (n) => {
        g.step(0.05); bots.step(0.05);
        if (n > 20 * 60 && n % 10 === 0) {
          for (const bt of g.battles) {
            const fs = g.fleets.filter((f) => f.battle === bt.id);
            if (fs.length >= 4 && new Set(fs.map((f) => f.owner)).size >= 2) { best = bt; return true; }
          }
        }
        return false;
      });
      best ??= busiest(g) ?? g.P(L.ME);
      this.at = { x: best.x, y: best.y };
      Object.assign(L.view.cam, { x: best.x, y: best.y, z: 1.2 });
      L.acc = 0; L.running = true;
    },
    tick(w, t) { w.__lms.view.cam.z = 1.2 + 0.4 * ease(t / 7); },
    captions: [[0.3, 'Fleets besiege a mothership']],
  },
  {
    id: 'big', len: 9, url: 'lms.html?test&seed=11&team=100',
    ready: lmsReady, hide: LMS_HIDE, capY: LMS_CAP,
    async setup(w) {
      const L = w.__lms, g = L.game, bots = L.bots;
      L.running = false;
      await sliced(20 * 20, () => { g.step(0.05); bots.step(0.05); }); // 20 s in: about 90 fights going
      L.view.fit();
      this.wide = { ...L.view.cam }; this.at = null;
      L.acc = 0; L.running = true;
    },
    tick(w, t) {
      const L = w.__lms, cam = L.view.cam, k = ease((t - 3.5) / 3), W = this.wide;
      if (!W) return;
      if (k > 0 && !this.at) { const b = busiest(L.game) ?? L.game.P(L.ME); this.at = { x: b.x, y: b.y }; } // picked as the zoom starts
      const A = this.at ?? W;
      cam.x = W.x + (A.x - W.x) * k; cam.y = W.y + (A.y - W.y) * k;
      cam.z = W.z * Math.pow(0.9 / W.z, k); // zoom in evenly
    },
    captions: [[0.3, '400 motherships on one map'], [4.5, 'Fights everywhere at once']],
  },
  { id: 'end', len: 4.5, card: { kicker: 'Play it free in your browser', title: 'Last Man Standing', logo: true, sub: 'phexdsa-ui.github.io/pointella/lms' } },
];

// The short cut (?cut=short, about 30 s), Phex: "texturized and with dot effects enhanced ships +
// talking models in a short sequence": the ships close with their glowing dot highlights, the
// two textured characters talking close up, then the story scene where both come together.
const talking = (who, mood) => ({
  id: `talk-${who}`, len: 4.5, url: `talk.html?who=${who}&view=textured&talk=1&mood=${mood}&voice=0`, clock: false,
  ready: (w) => !!w.__talk?.ready && w.__talk.who === who && w.__talk.frames > 0, failed: (w) => w.__talk?.error,
  hide: '.vw-top, .vw-dock, #key',
});
export const SHORT = [
  { id: 'title', len: 2.2, card: { kicker: 'a Pointella game', title: 'Last Man Standing', logo: true, sub: '' } },
  { ...SHOTS.find((s) => s.id === 'ships'), len: 6, captions: [[0.3, 'Textured ships, lit in dots']] },
  { ...talking('warrior', 'anger'), captions: [[0.3, 'Heroes that talk']] },
  { ...talking('mechanic', 'joy'), captions: [] },
  { ...SHOTS.find((s) => s.id === 'story'), id: 'story', len: 10, url: 'scene.html?mode=story&seed=3&speed=2.2&fs=0', captions: [[0.3, 'Together against the vault']] },
  { id: 'end', len: 3.5, card: { kicker: 'Play it free in your browser', title: 'Last Man Standing', logo: true, sub: 'phexdsa-ui.github.io/pointella/lms' } },
];

// The parade (?cut=parade), Phex: "plan a short scene where all pass through in the scene
// recorder and make a video clip of 20mb max": every ship and every character, built from the
// lists, so a new one joins with no change here.
// - Ships: one shot a set (by their `set`, the flagships by their `look` too, else four at a time), the story scene's fly-by with
//   ?parade=<ships>: they fly past in a row while two characters talk in the frames below, the
//   next pair each fleet (textured first; only faces that are measured talk).
// - Characters: one short shot each on the rigged characters page, looking round, not talking:
//   a draftFace character's face is not measured yet (its jaw would pull chin and throat).
// Choices made while building: 5 s a fleet, 2.5 s a character, list order.
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
export function paradeShots(ships = SHIPS, cast = RIGGED) {
  const sets = [];
  for (const [id, S] of Object.entries(ships)) {
    const name = S.look ? `${S.look} ${S.set}` : S.set ?? null, last = sets.at(-1);
    if (last && (name ? last.name === name : !last.name && last.ids.length < 4)) last.ids.push(id);
    else sets.push({ name, ids: [id] });
  }
  const ids = Object.keys(cast), talks = ids.filter((id) => !cast[id].draftFace);
  const order = [...talks.filter((id) => cast[id].texture), ...talks.filter((id) => !cast[id].texture)];
  const pairs = [];
  for (let i = 0; i < order.length; i += 2) pairs.push([order[i], order[i + 1] ?? order[0]]);
  if (!pairs.length) pairs.push([ids[0], ids[1] ?? ids[0]]);
  const out = sets.map((S, k) => { const [a, b] = pairs[k % pairs.length]; return {
    id: `fleet-${k + 1}`, len: 5, url: `scene.html?seed=${k + 1}&left=${a}&right=${b}&parade=${S.ids.join(',')}&fs=0`,
    ready: (w) => !!w.__scene?.ready, failed: (w) => w.__scene?.error,
    hide: '#top, #full, #turn',
    captions: [[0.3, S.name ? `The ${cap(S.name)} fleet` : S.ids.map((id) => ships[id].title.replace(/ \(.*\)$/, '')).join(' · ')]],
  }; });
  for (const id of ids) {
    out.push({
      id: `hero-${id}`, len: 2.5, url: `rigged.html?who=${id}&coat=0&move=look`,
      ready: (w) => w.__rigged?.who === id && w.__rigged.frames > 0, failed: (w) => w.__rigged?.error,
      hide: '.vw-top, .vw-dock, #cast, #bar',
      captions: [[0.2, cast[id].title]],
    });
  }
  return out;
}
export const PARADE = [
  { id: 'title', len: 2.2, card: { kicker: 'a Pointella game', title: 'Last Man Standing', logo: true, sub: 'Every ship, every hero' } },
  ...paradeShots(),
  { id: 'end', len: 3, card: { kicker: 'Play it free in your browser', title: 'Last Man Standing', logo: true, sub: 'phexdsa-ui.github.io/pointella/lms' } },
];

// The cuts promo.html plays (?cut=<name>; the full one by default).
export const CUTS = { full: SHOTS, short: SHORT, parade: PARADE };
