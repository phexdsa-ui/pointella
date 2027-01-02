// Ivan's day at the Market of Last Man Standing (docs/lms/market.md), by the rules of Relic dealer (games/relic/rules.js). The server says who
// comes and what Ivan has for them, the player's own junk first; the phone plays it and says how each piece of theirs was sold. The same
// chance is played again here, so no price counts that the customer would not have paid, and each piece is paid once.
//   const market = createMarket({ rand })
//     market.open(token, junk)               -> { id, seed, coming: [{ who, ask (its number), good, own }] }; the day before is gone
//     market.sale(token, m, junk, pay)       m: { id, n (the customer's number), topic, tone (null: said nothing), price }; junk: { key: how many },
//                                            one less after it; pay(coins) -> true when they were given    -> { ok, good, coins } or { ok: false, why }
// A restart of the server forgets the days: the junk of an open one is still there, and the next day begins anew.
import { createDay, plan, coinsFor, RULE } from '../../games/relic/rules.js';
import { PEOPLE } from '../../games/relic/words.js';
import { seeded } from '../../src/core/rng.js';

const MOST_DAYS = 2000;   // so many open days are remembered, the oldest goes first
export function createMarket({ rand = Math.random } = {}) {
  const days = new Map(); let last = 0;
  const no = (why) => ({ ok: false, why });
  return {
    open(token, junk) {
      const id = ++last, seed = 1 + Math.floor(rand() * 2147483646), coming = plan(rand, RULE.count, junk);
      days.delete(token); days.set(token, { id, day: createDay({ rand: seeded(seed), coming }) });
      if (days.size > MOST_DAYS) days.delete(days.keys().next().value);
      return { id, seed, coming: coming.map((c) => ({ who: c.who, ask: PEOPLE[c.who].asks.indexOf(c.ask), good: c.good, own: !!c.own })) };
    },
    sale(token, m, junk, pay) {
      const d = days.get(token); if (!d || d.id !== m.id) return no('That day is over');
      const D = d.day; if (!Number.isInteger(m.n) || m.n <= D.at || m.n >= D.count || typeof m.price !== 'number' || !Number.isFinite(m.price)) return no('No such deal');
      const c = D.coming[m.n]; if (!c.own || !(junk[c.good] > 0)) return no('That is not yours to sell');
      while (D.at < m.n) D.next();   // the customers before left, or bought from Ivan's own stock
      if (!D.deal.tales.some((t) => t.topic === m.topic)) return no('No such deal');
      D.tell(m.topic); D.answer(D.deal.answers.some((a) => a.tone === m.tone) ? m.tone : null); D.setPrice(m.price);
      const r = D.offer(); if (r?.result !== 'sold') return no('They would not pay that');
      const coins = coinsFor(r.price); if (!pay(coins)) return no('The coins did not arrive');
      if (--junk[c.good] <= 0) delete junk[c.good];
      return { ok: true, good: c.good, coins };
    },
  };
}
