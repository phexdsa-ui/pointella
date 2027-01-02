// A whole fight of two people by ticks alone (docs/brawl.md, "Online"): the rounds (match.js) and the bout (rules.js) as one thing that
// can be kept and put back, so the server and both phones work out the same fight from the same inputs. No DOM, no clock.
//   const d = createDuel({ wides })     wides: how thick each of the two is (WIDE in roster.js)
//   d.input(e, i)                       a gesture of fighter i, before the next tick. Before "Fight" only what rests is remembered
//   d.tick()                            1/60 s further -> what happened (rules.js)
//   d.save() / d.load(s)                plain data, and back
//   d.t, d.bout, d.match, d.before (where the two stood before the bout's last tick), d.part(f) how far between that and now, f: 0..1 of a tick
//   seen(d, seat) -> { bout, match }    as fighter `seat` sees it: me, who[0] and wins[0] are theirs; turned(e, seat) the same for what happened
import { createBout, TPS } from './rules.js';
import { createMatch } from './match.js';

const SLOW = 0.4, SLOWLY = 34;   // the last blow of a round in slow motion, as on the page against the computer
export function createDuel({ wides = [0, 0] } = {}) {
  const match = createMatch(); let bout = null, rested = [null, null], acc = 0;
  const fresh = (charge) => { bout = createBout({ mine: wides[0], wide: wides[1], fight: true }); if (charge) bout.who.forEach((f, i) => { f.charge = charge[i]; }); d.before = shot(); acc = 0; };
  const shot = () => bout.who.map(({ x, y, z, face }) => ({ x, y, z, face })), slow = () => bout.over && bout.over.at < SLOWLY;
  const d = {
    t: 0, before: null, match, get bout() { return bout; },
    part: (f) => (bout.freeze > 0 ? 1 : slow() ? Math.min(1, acc + f * SLOW) : f),
    input(e, i) { if (e.type === 'stick') rested[i] = e; if (match.phase === 'fight') bout.input(e, i); },
    tick() {
      d.t++; const w = match.step(1 / TPS, bout.over);
      if (w === 'fight') rested.forEach((e, i) => { if (e) bout.input(e, i); });
      if (w === 'next') fresh(bout.who.map((f) => f.charge));
      if (match.phase === 'intro') return [];
      if (slow() && (acc += SLOW) < 1) return []; if (acc >= 1) acc--; else if (!slow()) acc = 0;
      d.before = shot(); return bout.tick();
    },
    save: () => ({ t: d.t, acc, rested: [...rested], before: d.before.map((b) => ({ ...b })), match: match.save(), bout: bout.save() }),
    load(s) { d.t = s.t; acc = s.acc; rested = [...s.rested]; d.before = s.before.map((b) => ({ ...b })); match.load(s.match); if (!bout) fresh(); bout.load(s.bout); },
  };
  fresh(); return d;
}
export const turned = (e, seat) => (seat === 1 && e.who >= 0 ? { ...e, who: 1 - e.who } : e);
export function seen(d, seat) {
  const o = seat === 1 ? 1 : 0, pair = (p) => (o ? [p[1], p[0]] : p);
  return {
    bout: {
      get me() { return d.bout.who[o]; }, get rival() { return d.bout.who[1 - o]; }, get who() { return pair(d.bout.who); }, get combo() { return d.bout.who[1 - o].taken; },
      get freeze() { return d.bout.freeze; }, get left() { return d.bout.left; }, get now() { return d.bout.now; }, fight: true,
      get over() { const v = d.bout.over; return v && turned(v, o); }, get hyper() { const h = d.bout.hyper; return h && (o ? { ...h, by: 1 - h.by } : h); },
      to: () => d.bout.to(d.bout.who[o]), gap: (i = 0) => d.bout.gap(o ? 1 - i : i), dist: () => d.bout.dist(),
    },
    match: { get phase() { return d.match.phase; }, get word() { return d.match.word; }, get round() { return d.match.round; }, get wins() { return pair(d.match.wins); }, get won() { const w = d.match.won; return w === null ? null : o ? 1 - w : w; } },
  };
}
