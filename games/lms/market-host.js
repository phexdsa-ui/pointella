// Last Man Standing: the Market's board (docs/lms/market.md): Ivan, who sells the junk out of your treasures for Dot Coins, and the trading
// post, where you swap resources. Phex: "also a market and trading post. thats where the relic game is hosted. and the trash ivan sells is the
// trash you get from opening treadures".
//   const host = createMarketHost({ net, g, me, trade, junk })
//     net() -> net online in the galaxy, else null (then Ivan sells only his own stock, for fun); g() the game; me() your player;
//     trade(from, to, n) -> { ok, got, why }; junk() -> { key: how many }
//   host.door, host.take(m) what the server said (net's onMarket), host.rows(win) / host.shut() for fair-view.js, host.fill() the numbers again,
//   host.tick(dt) every frame, host.pick { from, to, n (a number or 'all') }
// The page (games/relic.html?in=lms&net=1) says { relic: 'open' } and { relic: 'sale', id, n, topic, tone, price }, and hears { market: m }.
import { createGameDoor } from './fair-doors.js';
import { TRADE, tradeFor } from './economy.js';
import { res } from './words.js';
import { SHAPES } from '../../ui/icons.js';
import { num, short, inLang, t as txt } from '../../ui/text.js';

const AMOUNTS = [100, 500, 'all'];
export function createMarketHost({ net, g, me, trade, junk }) {
  let board = null, online = false, drawn = '', next = 0;
  const pick = { from: 'ore', to: 'energy', n: 100 }, name = (k) => txt(SHAPES[k].name);
  const amount = () => (pick.n === 'all' ? Math.floor(me()?.[pick.from] ?? 0) : pick.n);
  const door = createGameDoor('relic', { also: () => ((online = !!net()) ? '&net=1' : ''),
    onSaid(m) {
      if (!online) return; const n = net(); if (!n) { door.tell({ market: { lost: true } }); return; }
      if (m.relic === 'open') n.market({ do: 'open' }); else if (m.relic === 'sale') n.market({ do: 'sale', id: m.id, n: m.n, topic: m.topic, tone: m.tone, price: m.price });
    }, onClose: () => host.fill() });
  const host = {
    door, pick, take(m) { door.tell({ market: m }); },
    tick(dt) { if (board && (next -= dt) <= 0) { next = 0.25; host.fill(); } },
    fill() {
      if (!board) return; const p = me(); if (!p) return;
      const have = Object.values(junk() ?? {}).reduce((a, n) => a + n, 0), n = amount(), now = JSON.stringify([have, !!net(), p.pts?.coins, pick, n, ...TRADE.kinds.map((k) => Math.floor(p[k]))]); if (now === drawn) return; drawn = now;
      board.sells.textContent = !net() ? txt('Offline he sells only his own stock, for fun') : have ? txt('He sells your junk for Dot Coins. You have {n}', { n: num(have) }) : txt('You have no junk: he sells his own stock, for fun');
      board.coins.textContent = num(p.pts?.coins ?? 0);
      for (const [side, keys] of [['from', board.from], ['to', board.to]]) for (const b of keys) { const k = b.dataset.res, on = pick[side] === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.lastElementChild.textContent = short(Math.floor(p[k])); }
      for (const b of board.amounts) { const on = b.dataset.n === String(pick.n); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
      board.deal.innerHTML = `${res(pick.from, num(n), true)}<i>→</i>${res(pick.to, num(tradeFor(n)), true)}`; board.win.icons();
      board.swap.disabled = n < TRADE.least || n > p[pick.from];
    },
    rows(win) {
      const { tag } = win, two = (a, b) => { const n = tag('span', 'nm two'); n.append(a, b); return n; }, set = (m) => () => { Object.assign(pick, m); host.fill(); };
      const ivan = win.row('game'), sells = tag('small', ''), purse = tag('span', 'mk-coins'), coins = tag('b', ''); ivan.dataset.game = 'relic'; purse.title = txt('Dot Coins'); purse.append(win.icon('credit'), coins);
      ivan.append(win.icon('relic'), two(tag('b', '', txt('Relic dealer')), sells), purse, win.key('play', txt('Play {name}', { name: txt('Relic dealer') }), () => door.open(), 'main fr-play'));
      const post = win.row('game mk-post'); post.dataset.game = 'trade';
      const kinds = (side, label) => { const box = tag('div', 'mk-side'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label); const keys = TRADE.kinds.map((k) => { const b = win.key(k, `${label}: ${name(k)}`, () => { const other = side === 'from' ? 'to' : 'from'; if (pick[other] === k) pick[other] = pick[side]; pick[side] = k; host.fill(); }, 'mk-res'); b.dataset.res = k; b.append(tag('span', '')); return b; }); box.append(tag('small', '', label), ...keys); return [box, keys]; };
      const [give, from] = kinds('from', txt('You give')), [get, to] = kinds('to', txt('You get'));
      const many = tag('div', 'mk-side'); many.append(tag('small', '', txt('How much'))); const amounts = AMOUNTS.map((n) => { const b = tag('button', 'pt-key mk-n', n === 'all' ? txt('All') : num(n)); b.type = 'button'; b.dataset.n = String(n); b.addEventListener('click', set({ n })); return b; }); many.append(...amounts);
      const deal = tag('span', 'mk-deal'), swap = win.wordKey('store', txt('Swap'), txt('Swap'), () => { const n = amount(), { from: a, to: b } = pick, r = trade(a, b, n); win.say(r.ok ? txt('Swapped: {n} {what} for you', { n: num(r.got), what: name(b) }) : inLang(r.why)); host.fill(); }, 'main mk-swap');
      const head = tag('div', 'mk-head'); head.append(win.icon('store'), two(tag('b', '', txt('Trading post')), tag('small', '', txt('You get {n} for every 100 you give', { n: tradeFor(100) }))));
      const foot = tag('div', 'mk-side mk-foot'); foot.append(deal, swap); post.append(head, give, get, many, foot);
      board = { win, sells, coins, from, to, amounts, deal, swap }; drawn = ''; host.fill(); return [ivan, post];
    },
    shut() { board = null; },
  };
  return host;
}
