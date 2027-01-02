// The Market (server/lms/market.js, docs/lms/market.md): Ivan's day with a player's junk, each piece paid once and only for a price the
// customer would pay; the trading post as a command of the rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLobby } from '../lms/match.js';
import { createMarket } from '../lms/market.js';
import { VERSION } from '../../games/lms/sync.js';
import { createDay, coinsFor, PAY } from '../../games/relic/rules.js';
import { PEOPLE } from '../../games/relic/words.js';
import { seeded } from '../../src/core/rng.js';
import { TRADE, tradeFor } from '../../games/lms/economy.js';

// what a phone plays from what the server said; best: the right tale and answer, and a price just under the limit
function phoneDay(deal) { return createDay({ rand: seeded(deal.seed), coming: deal.coming.map((c) => ({ ...c, ask: PEOPLE[c.who].asks[c.ask] })) }); }
function play(D, over = 1) {
  const d = D.next(), topic = d.ask.topic, tone = PEOPLE[d.who].falls; D.tell(topic); D.answer(tone);
  return { topic, tone, price: d.limit * over * 0.97 };
}
const sell = (M, token, deal, n, junk, over, purse) => { const D = phoneDay(deal); let m; for (let i = 0; i <= n; i++) m = play(D, over); return M.sale(token, { id: deal.id, n, ...m }, junk, (c) => { purse.n += c; return true; }); };

test('your junk comes first, his own stock fills the day; the phone and the server play the same day', () => {
  const M = createMarket({ rand: seeded(3) }), first = new Set(); let without = 0;
  for (const [junk, own] of [[{}, 0], [{ duck: 4 }, 1], [{ duck: 1, mug: 1, clock: 1 }, 3], [{ duck: 1, mug: 1, clock: 1, cone: 1, lava: 1, gnome: 2, disco: 1 }, 5]]) for (let i = 0; i < 20; i++) {
    const d = M.open('a', junk); assert.equal(d.coming.length, 5); assert.equal(d.coming.filter((c) => c.own).length, own, JSON.stringify([junk, d.coming]));
    assert.ok(d.coming.every((c) => c.ask >= 0 && c.own === (junk[c.good] > 0))); assert.equal(new Set(d.coming.map((c) => c.good)).size, 5); assert.equal(new Set(d.coming.map((c) => c.who)).size, 5); first.add(d.coming[0].who); if (d.coming.every((c) => c.who !== 'doge')) without++;
  }
  assert.ok(first.size > 5 && first.has('doge') && without > 10, 'anybody comes first, and Doge not every day');
});

test('a sale: one piece gone, paid by its price, once', () => {
  const M = createMarket({ rand: seeded(5) }), junk = { duck: 2 }, purse = { n: 0 }, deal = M.open('a', junk), n = deal.coming.findIndex((c) => c.own);
  const r = sell(M, 'a', deal, n, junk, 1, purse); assert.ok(r.ok, r.why); assert.equal(r.good, 'duck'); assert.ok(r.coins >= PAY.least && r.coins <= PAY.most); assert.equal(purse.n, r.coins); assert.deepEqual(junk, { duck: 1 });
  assert.equal(sell(M, 'a', deal, n, junk, 1, purse).ok, false, 'not twice'); assert.deepEqual([purse.n, junk.duck], [r.coins, 1]);
  const d2 = M.open('a', junk), k = d2.coming.findIndex((c) => c.own); assert.equal(sell(M, 'a', deal, k, junk, 1, purse).why, 'That day is over');
  assert.ok(sell(M, 'a', d2, k, junk, 1, purse).ok); assert.deepEqual(junk, {}, 'none left');
});

test('nobody is paid for a price over the limit, for his stock, for junk that is gone, or for nonsense', () => {
  const M = createMarket({ rand: seeded(7) }), junk = { duck: 1 }, purse = { n: 0 }; let deal = M.open('a', junk), n = deal.coming.findIndex((c) => c.own);
  const no = (r) => { assert.equal(r.ok, false); assert.equal(purse.n, 0); };
  no(sell(M, 'a', deal, (n + 1) % 5, junk, 1, purse)); no(sell(M, 'b', deal, n, junk, 1, purse));
  for (const m of [{}, { n: 1.5 }, { n: 99 }, { n: -1 }, { n, price: '9' }, { n, price: NaN }, { n, price: 100, topic: 'nope' }]) no(M.sale('a', { id: deal.id, ...m }, junk, () => { purse.n++; return true; }));
  deal = M.open('a', junk); n = deal.coming.findIndex((c) => c.own); no(sell(M, 'a', deal, n, junk, 1.2, purse)); assert.equal(junk.duck, 1, 'still his');
  deal = M.open('a', junk); n = deal.coming.findIndex((c) => c.own); no(sell(M, 'a', deal, n, {}, 1, purse));
  assert.deepEqual([coinsFor(10), coinsFor(2000), coinsFor(9950)], [PAY.least, 10, PAY.most]);
});

function visitor(lobby, name, sys) {
  const p = { got: [] }, c = lobby.connect((text) => p.got.push(JSON.parse(text))); p.say = (m) => c.message(JSON.stringify(m)); p.last = (t) => p.got.findLast((m) => m.t === t);
  p.say({ t: 'hello', v: VERSION, token: null }); p.token = p.last('welcome').token; lobby.galaxy.person(p.token, 0); lobby.galaxy.people.get(p.token).sys = sys; p.say({ t: 'galaxy', name }); p.close = () => c.close();
  p.m = lobby.matches.find((m) => m.seats.has(p.token)); p.me = p.m.g.P(p.m.seats.get(p.token).pid); return p;
}
test('in the galaxy: sold at the Market only, the coins and the junk are the server\'s', () => {
  const lobby = createLobby({ seed: () => 3, galaxy: 1 }), gal = lobby.galaxy.gal, ann = visitor(lobby, 'Ann', gal.fairs[2][0]), col = lobby.galaxy.looksOf(ann.token); col.junk.duck = 1;
  ann.say({ t: 'market', do: 'open' }); const { deal } = ann.last('market'), n = deal.coming.findIndex((c) => c.own), D = phoneDay(deal); let m; for (let i = 0; i <= n; i++) m = play(D);
  const had = ann.me.pts.coins; ann.say({ t: 'market', do: 'sale', id: deal.id, n, ...m }); const { sold } = ann.last('market'); assert.ok(sold.ok, sold.why); assert.equal(ann.me.pts.coins, had + sold.coins);
  assert.deepEqual(ann.last('looks').looks.junk, {}); ann.say({ t: 'market', do: 'sale', id: deal.id, n, ...m }); assert.equal(ann.last('market').sold.ok, false); assert.equal(ann.me.pts.coins, had + sold.coins);
  const bob = visitor(lobby, 'Bob', gal.homes[0]); bob.say({ t: 'market', do: 'open' }); assert.equal(bob.last('market'), undefined); assert.equal(bob.last('no').why, 'Ivan sells at the Market');
});

test('the trading post: 60 for 100, only at the Market, nothing rare, never more than you have', () => {
  const lobby = createLobby({ seed: () => 3, galaxy: 1 }), gal = lobby.galaxy.gal, ann = visitor(lobby, 'Ann', gal.fairs[2][1]), cmd = (p, ...args) => p.say({ t: 'cmd', name: 'trade', args });
  Object.assign(ann.me, { ore: 500, ice: 0, energy: 0, crystal: 50 }); const was = ann.m.g.banks.map((b) => b.ice).join();
  cmd(ann, 'ore', 'ice', 200); assert.deepEqual([ann.me.ore, ann.me.ice], [300, tradeFor(200)]); assert.equal(ann.m.g.banks.map((b) => b.ice).join(), was);
  for (const a of [['ore', 'ice', 301], ['ore', 'ore', 100], ['ore', 'crystal', 100], ['crystal', 'ore', 50], ['ore', 'ice', -100], ['ore', 'ice', 10.5], ['ore', 'ice', TRADE.least - 1]]) cmd(ann, ...a);
  assert.deepEqual([ann.me.ore, ann.me.ice, ann.me.crystal], [300, 120, 50]);
  ann.me.energy = 1990; assert.equal(ann.m.g.trade(ann.me.id, 'ore', 'energy', 100).ok, false); assert.equal(ann.me.ore, 300);
  const bob = visitor(lobby, 'Bob', gal.homes[0]); bob.me.ore = 500; cmd(bob, 'ore', 'ice', 100); assert.equal(bob.me.ore, 500);
});
