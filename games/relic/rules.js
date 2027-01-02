// The rules of Relic dealer (docs/relic.md): who comes, what Ivan tells them, how much they believe and how far the price can go.
// No picture, no clock of its own: the page calls tick(dt). The same `rand` gives the same day.
//   const day = createDay({ rand, count, coming })   coming: who comes with what, instead of by chance (tryOut makes one)
//     .deal            the customer now, or null: { who, ask, good, tales: [{ topic, line }], answers: [{ tone, line }], stage,
//                      belief, limit, price, strikes, again (their second and last look), left (seconds of patience, or null), log }
//     .next()          the next customer (null: the day is over)
//     .tell(topic)     -> how it went over: 1 they love it, 0 fine, -1 they know better;   stage 'tale' -> 'doubt'
//     .hurry()         the doubt has been asked: from now on the patience runs
//     .answer(tone)    -> 1, 0, -1; null: Ivan said nothing in time;                       stage 'doubt' -> 'price'
//     .setPrice(p)     the price in the air; .drag(from, up) -> the price a drag of so many pixels makes
//     .step(way)       the next price up (1) or down (-1), about a tenth away: what a tap on a key makes
//     .offer()         -> { result: 'sold' | 'high' | 'walk', price, limit, best }
//     .tick(dt)        -> 'silent' or 'walk' when the patience is gone in that moment
//     .face()          how they look at the price now: { mood, k }
//   plan(rand, count, have)   who comes; have: { key: how many } of the player's own junk, used first (c.own), Ivan's stock fills the rest, and nobody is always first
//   coinsFor(price)   the Dot Coins Last Man Standing's market pays for a piece of junk sold at that price
//     .total, .sales   credits so far; [{ who, good, price, limit, sold, best }]
import { GOODS, PEOPLE, FIRST } from './words.js';

export const RULE = {
  count: 5,            // customers a day
  base: 1000,          // what an ordinary customer would pay for a tale they neither love nor doubt
  tale: { 1: 1.5, 0: 1.1, '-1': 0.65 }, // how a tale and an answer change what they would pay
  answer: { 1: 1.45, 0: 1.1, '-1': 0.65, silent: 0.55 },
  luck: [0.8, 1.25],   // nobody knows what is in their purse today
  start: 50,           // the first price
  most: 9950,
  pull: 95,            // pixels of drag that make the price e times as high
  step: 1.1,           // one tap on Raise: a tenth more
  best: 0.9,           // from here on it was as high as it goes
  gone: 1.6,           // so far over the limit they leave at once
  strikes: 2,          // the second price too high is the last
  back: 0.35,          // going down looks guilty: half the price down costs this much of a half
  think: 14, haggle: 16, again: 10, // seconds: for an answer, for the price, for another price
};
// The market in Last Man Standing (docs/lms/market.md; choice): a piece of junk out of a treasure brings so many Dot Coins
export const PAY = { per: 200, least: 3, most: 15 };
export const coinsFor = (price) => Math.max(PAY.least, Math.min(PAY.most, Math.round(price / PAY.per)));
export const RANKS = [[0, 'Junk man'], [2500, 'Market crier'], [4500, 'Antique dealer'], [6500, 'Professor of prices'], [8500, 'Silver tongue'], [10500, 'Legend of the trade']];
export const rankOf = (total) => RANKS.findLast(([from]) => total >= from)[1];

// a price as a dealer would say it: 480, 1,250, 3,900
export function round(p) { const step = p < 200 ? 10 : p < 1000 ? 20 : 50; return Math.max(10, Math.min(RULE.most, Math.round(p / step) * step)); }

const shuffled = (list, rand) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// How they look at a price that is this share of their limit
export function faceAt(f, share) {
  const r = share + f.early, up = (a, b) => Math.max(0, Math.min(1, (r - a) / (b - a)));
  if (r > 1) return { mood: 'anger', k: 0.6 + 0.4 * up(1, 1.3) };
  if (r > 0.8) return { mood: 'surprise', k: 0.5 + 0.5 * up(0.8, 1) };
  if (r > 0.55) return { mood: 'neutral', k: 1 };
  return { mood: 'joy', k: 1 - 0.4 * up(0.3, 0.55) };
}

// One deal to try something from the workshop: a thing (with someone who loves one of its tales) or a customer (with a thing they love)
export function tryOut(key, rand = Math.random) {
  const all = Object.keys(PEOPLE).flatMap((who) => PEOPLE[who].asks.flatMap((ask) => Object.keys(GOODS).filter((g) => GOODS[g].tales[ask.topic]).map((good) => ({ who, ask, good })))).filter((c) => c.good === key || c.who === key);
  return all.length ? [all[Math.floor(rand() * all.length)]] : null;
}

// Things made in the workshop are for the second and the fourth customer, and a customer made there comes every day (one of them, by chance).
// Who comes and what Ivan has for them: always FIRST first (not in Last Man Standing's Market: Phex, "the doge first customer rule must go in LMS"), then by chance; no thing and no person twice, each thing with a tale they love, and with one they know better if there is one left
export function plan(rand, count = RULE.count, have = null) {
  let best = null; const full = have ? Math.min(count, Object.keys(GOODS).filter((g) => have[g] > 0).length) : 0;
  for (let go = 0; go < 60; go++) {
    const used = new Set(), out = []; let traps = 0, owns = 0;
    const first = have ? [] : [FIRST], rest = shuffled(Object.keys(PEOPLE).filter((id) => !first.includes(id)), rand), own = rest.findIndex((id) => PEOPLE[id].mine); if (own >= count - 1) rest.unshift(...rest.splice(own, 1));
    for (const [i, who] of [...first, ...rest].slice(0, count).entries()) {
      const p = PEOPLE[who]; let ask = p.asks[Math.floor(rand() * p.asks.length)];
      const mine = i % 2 ? p.asks.flatMap((a) => Object.keys(GOODS).filter((g) => GOODS[g].mine && !used.has(g) && GOODS[g].tales[a.topic]).map((good) => ({ ask: a, good }))) : [];
      if (mine.length) { const m = mine[Math.floor(rand() * mine.length)]; ask = m.ask; if (GOODS[m.good].tales[p.cold]) traps++; used.add(m.good); out.push({ who, ...m }); continue; }
      const yours = full ? shuffled(p.asks.flatMap((a) => Object.keys(GOODS).filter((g) => have[g] > 0 && !used.has(g) && GOODS[g].tales[a.topic]).map((good) => ({ ask: a, good }))), rand)[0] : null;
      if (yours) { if (GOODS[yours.good].tales[p.cold]) traps++; owns++; used.add(yours.good); out.push({ who, ...yours, own: true }); continue; }
      const fit = shuffled(Object.keys(GOODS).filter((g) => !used.has(g) && GOODS[g].tales[ask.topic]), rand), trap = fit.find((g) => GOODS[g].tales[p.cold]), good = trap ?? fit[0];
      if (!good) break;
      if (trap) traps++; used.add(good); out.push({ who, ask, good });
    }
    if (out.length === count && (!best || owns > best.owns || (owns === best.owns && traps > best.traps))) best = { traps, owns, out };
    if (best?.traps === count && best.owns === full) break;
  }
  return best.out;
}

export function createDay({ rand = Math.random, count = RULE.count, coming = plan(rand, count) } = {}) {
  count = coming.length;
  const D = {
    count, at: -1, deal: null, total: 0, sales: [], coming,
    next() {
      const c = coming[++D.at]; if (!c) return (D.deal = null);
      const g = GOODS[c.good];
      D.deal = { ...c, stage: 'tale', belief: 1, luck: RULE.luck[0] + (RULE.luck[1] - RULE.luck[0]) * rand(), limit: 0, price: RULE.start, peak: RULE.start, guilt: 0, strikes: 0, left: null, log: [],
        tales: shuffled(Object.entries(g.tales), rand).map(([topic, line]) => ({ topic, line })), answers: shuffled(Object.entries(g.answers), rand).map(([tone, line]) => ({ tone, line })) };
      return D.deal;
    },
    tell(topic) {
      const d = D.deal; if (d?.stage !== 'tale') return null;
      const v = topic === d.ask.topic ? 1 : topic === PEOPLE[d.who].cold ? -1 : 0;
      d.belief *= RULE.tale[v]; d.log.push(v); d.stage = 'doubt'; return v;
    },
    hurry() { if (D.deal?.stage === 'doubt') D.deal.left = RULE.think; },
    answer(tone) {
      const d = D.deal, p = PEOPLE[d?.who]; if (d?.stage !== 'doubt') return null;
      const v = tone == null ? -1 : tone === p.falls ? 1 : tone === p.sees ? -1 : 0;
      d.belief *= tone == null ? RULE.answer.silent : RULE.answer[v]; d.log.push(v); d.stage = 'price'; d.left = RULE.haggle;
      d.full = d.limit = RULE.base * p.purse * d.belief * d.luck; return v;
    },
    drag: (from, up) => Math.max(10, Math.min(RULE.most, from * Math.exp(up / RULE.pull))),
    step(way) { const p = D.deal.price, to = round(p * (way > 0 ? RULE.step : 1 / RULE.step)); return to !== p ? to : round(p + way * (p < 200 ? 10 : p < 1000 ? 20 : 50)); },
    setPrice(p) {
      const d = D.deal; if (d?.stage !== 'price') return;
      d.price = round(p); d.peak = Math.max(d.peak, d.price);
      if (!d.again) d.guilt = Math.max(d.guilt, 1 - d.price / d.peak); d.limit = d.full * (1 - RULE.back * d.guilt);
    },
    offer() {
      const d = D.deal; if (d?.stage !== 'price') return null;
      const r = d.price / d.limit;
      if (r <= 1) return end(d, 'sold', r >= RULE.best);
      if (r > RULE.gone || ++d.strikes >= RULE.strikes) return end(d, 'walk');
      d.again = true; d.guilt = 0; d.limit = d.full; d.left = RULE.again; // price and limit stay as they are, and from here going down is free: they asked for it
      return { result: 'high', price: d.price, limit: d.limit };
    },
    tick(dt) {
      const d = D.deal; if (!d || d.left == null || d.stage === 'done') return null;
      d.left = Math.max(0, d.left - dt); if (d.left > 0) return null;
      if (d.stage === 'doubt') { D.answer(null); return 'silent'; }
      end(d, 'walk'); return 'walk';
    },
    face() {
      const d = D.deal, f = PEOPLE[d?.who]?.face; if (d?.stage !== 'price') return null;
      return faceAt(f, d.price / d.limit);
    },
  };
  function end(d, result, best = false) {
    d.stage = 'done'; d.left = null; const sold = result === 'sold';
    if (sold) D.total += d.price;
    D.sales.push({ who: d.who, good: d.good, price: d.price, limit: round(d.limit), sold, best });
    return { result, price: d.price, limit: d.limit, best };
  }
  return D;
}
