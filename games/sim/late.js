// Who comes into a running battle late in the simulator (docs/lms/battles.md, "Joining late"; Phex, 2026-12-27: "Would it make sense having
// a simulation for a real player joining?", "Battle Simulator first"): simulated players with five fleets and what their account
// brings, who may leave early again. When and where they come is drawn by the fight's seed, so the same fight has the same ones. No DOM.
//
//   LATE                       how many come, for each player a side began with: none, some, many
//   bonusOf(level)             an account's bonuses in the form of pools.js grown(): { attack: { level }, hull: { level } }, level 0 to CAP
//   createLate({ roll, sides, span, how, level }) -> { how, level (both can be set in the fight), due(t, live) }
//     sides: players each side began with; span: seconds such a fight takes, about; live(i): is side i still in it
//     due(t, live) -> who comes by now: [{ side, level, stays }]   stays: seconds until it leaves by itself, Infinity: it stays to the end
export const LATE = Object.freeze({ none: 0, some: 0.3, many: 1 });
const COME = [0.08, 0.75], EARLY = 0.4, STAY = [0.12, 0.4];   // choices: when they come and how long the four in ten stay who leave early, in parts of the fight's length

export const bonusOf = (level = 0) => ({ attack: { level }, hull: { level } });

export function createLate({ roll, sides, span, how = 'none', level = 0 }) {
  const came = sides.map(() => 0); let turn = 0, from = 0;   // from: turned on in the middle of a fight, their time begins there
  const between = ([a, b]) => (a + (b - a) * roll()) * span;
  return {
    how, level, came,
    due(t, live) {
      if (!LATE[this.how]) from = t;
      const out = [], k = Math.max(0, Math.min(1, ((t - from) / span - COME[0]) / (COME[1] - COME[0])));
      if (LATE[this.how]) for (let n = 0; n < sides.length; n++) {   // evenly over the time, a side after the other
        const i = (turn + n) % sides.length, all = Math.max(1, Math.round(sides[i] * LATE[this.how])), by = Math.floor(k * all + (i + 1) / (sides.length + 1));
        while (came[i] < Math.min(all, by) && live(i)) { came[i]++; out.push({ side: i, level: this.level, stays: roll() < EARLY ? between(STAY) : Infinity }); }
      }
      if (out.length) turn++;
      return out;
    },
  };
}
