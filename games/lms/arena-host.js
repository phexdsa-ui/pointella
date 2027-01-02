// Last Man Standing: Brawl for two at the Arena (docs/lms/fairs.md "The Arena online", docs/brawl.md "Online"): the rows on the Arena's
// board (the weekly cup, fight somebody, watch those who fight, the week's wins), and the door to Brawl's page with the line to the server.
//   const host = createArenaHost({ net, g, me })    net() -> net online in the galaxy, else null (no rows then); g() the game; me() as brawl-door.js
//   host.tick(dt)     every frame; host.take(m) what the server said (net's onArena); host.rows(win) / host.shut() for fair-view.js
//   host.door, host.play(), host.cup(), host.watch(id), host.list
// The page (games/brawl.html?in=lms&net=fight|watch|cup) says { brawl: 'ready' | 'join' | 'loaded' | 'give' | 'in' } and hears { arena: m }.
import { FAIRS } from './fairs.js';
import { createBrawlDoor } from './brawl-door.js';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { startsAt } from './marks-view.js';
import { clock } from './race-live.js';
import { t as txt } from '../../ui/text.js';

const K = FAIRS.findIndex((f) => f.id === 'arena'), SHOWN = 4;   // so many fights on the board
export function createArenaHost({ net, g, me = () => ({}) }) {
  const none = { line: [], fights: [], best: [] }; let from = null, board = null, list = none, seen = null, mode = 'fight', drawn = '', off = 0, turning = false, folded = true;
  const say = (m) => net()?.arena(m);
  const door = createBrawlDoor({ me, also: () => `&net=${mode}`, onClose() { if (!turning) say({ do: 'leave' }); },
    onSaid(m) {
      if (m.brawl === 'ready') { say({ do: 'look' }); if (seen !== null) say({ do: 'watch', id: seen }); }   // again: the page hears all of it from the start
      else if (m.brawl === 'join') say({ do: mode === 'cup' ? 'enter' : 'seek', who: m.who, wear: m.wear }); else if (m.brawl === 'loaded') say({ do: 'ready' }); else if (m.brawl === 'give') say({ do: 'leave' }); else if (m.brawl === 'in') say({ do: 'in', m: m.m });
    } });
  const title = (who) => RIGGED[who]?.title ?? '', open = (how, id = null) => { mode = how; seen = id; door.open(); };
  const ofCup = (c) => c?.name || title(c?.who) || '–', round = (left) => (left === 2 ? txt('Final') : left === 4 ? txt('Semifinals') : left === 8 ? txt('Quarterfinals') : txt('Round of {n}', { n: left }));
  // the cup's row: when it is, who is in, how you did
  function cupRow() {
    const c = list.cup; if (!board || !c) return; const now = Date.now() + off, left = c.rounds.length ? c.rounds.at(-1).length * 2 : 0, mine = c.you === 'in' || c.you === 'hall';
    const put = (el, s) => { if (el.textContent !== s) el.textContent = s; };
    put(board.when, c.run ? round(left) : c.open ? txt('Starts in {time}', { time: clock((c.at - now) / 1000) }) : txt('Next one: {time}, at another hour each week', { time: startsAt(c.at, now) }));
    put(board.state, c.open ? (c.hall.length ? txt('In the hall: {names}', { names: c.hall.join(', ') }) : txt('The hall is open: go in')) : c.run && mine ? txt('You are still in it') : c.won ? txt('Last winner: {name}', { name: ofCup(c.won) }) : txt('Whoever loses is out. The winner\'s name stays here for a week.'));
    put(board.got, c.place && !c.open ? (c.place === 1 ? txt('You won it: {coins} Dot Coins', { coins: c.coins }) : txt('Place {place}: {coins} Dot Coins', { place: c.place, coins: c.coins })) : ''); board.got.hidden = !board.got.textContent;
    board.enter.hidden = !(c.open || (c.run && mine)); board.more.hidden = !c.rounds.length; board.tree.hidden = folded || !c.rounds.length;
  }
  function tree(win) {   // the newest round first, a line for each fight
    board.tree.replaceChildren(...list.cup.rounds.map((R) => { const box = win.tag('div', 'ar-round', ''); box.append(win.tag('small', '', round(R.length * 2)), ...R.map((p) => {
      const l = win.tag('p', '', ''), side = (c, i) => win.tag('b', p.won === null ? '' : p.won === i ? 'won' : 'lost', ofCup(c)); l.append(side(p.a, 0), win.tag('i', '', p.wins ? `${p.wins[0]} : ${p.wins[1]}` : ':'), side(p.b, 1)); return l; })); return box; }).reverse());
  }
  function fill() {
    if (!board) return; cupRow(); const { win } = board, now = JSON.stringify({ ...list, cup: list.cup?.rounds }); if (now === drawn) return; drawn = now; if (list.cup) tree(win);
    board.who.textContent = list.line.length ? txt('Waiting: {names}', { names: list.line.join(', ') }) : txt('Nobody waits. The computer fights you until somebody comes.');
    board.now.textContent = list.fights.length ? '' : txt('Nobody fights right now'); board.now.hidden = !!list.fights.length;
    board.fights.replaceChildren(...list.fights.slice().sort((a, b) => (a.cup ?? 99) - (b.cup ?? 99)).slice(0, SHOWN).map((f) => {
      const r = win.row('game duel'), n = win.tag('span', 'nm two'), [a, z] = f.names.map((s, i) => s || title(f.who[i])), b = win.key('watch', txt('Watch {a} against {b}', { a, b: z }), () => host.watch(f.id), 'ar-see'); b.dataset.fight = f.id; r.dataset.game = 'duel';
      n.append(win.tag('b', '', `${a} ${f.wins[0]} : ${f.wins[1]} ${z}`), win.tag('small', '', `${f.cup ? `${round(f.cup)} · ` : ''}${title(f.who[0])} · ${title(f.who[1])}`)); r.append(win.icon('watch'), n, b); return r; }));
    board.best.hidden = !list.best.length; board.wins.textContent = list.best.map((b, i) => `${i + 1}. ${b.name} ${b.wins}`).join('   '); win.icons();
  }
  const host = {
    door, get list() { return list; },
    take(m) { if (m.do === 'list') { list = m; if (m.cup) off = m.cup.now - Date.now(); fill(); }
      // your round begins: its page comes up by itself, over a fight you look at too
      if (m.do === 'pair' && m.cup && (!door.isOpen || mode === 'watch')) { turning = true; door.close(); turning = false; open('cup'); }
      door.tell({ arena: m }); },
    tick() {
      if (board && list.cup) cupRow();
      const n = net(), want = !!n && (g()?.fair === K || door.isOpen); if (from && from !== n) { from = null; list = none; }
      if (want && !from) { from = n; n.arena({ do: 'look' }); } else if (!want && from) { from = null; n?.arena({ do: 'unlook' }); list = none; }
    },
    play() { open(['in', 'hall'].includes(list.cup?.you) ? 'cup' : 'fight'); }, cup() { open('cup'); }, watch(id) { open('watch', id); },
    rows(win) {
      if (!net()) return [];
      const two = (a, b) => { const n = win.tag('span', 'nm two'); n.append(a, b); return n; }, big = (s) => win.tag('b', '', s), small = () => win.tag('small', '', '');
      const cup = win.row('game'), when = small(), state = small(), got = small(), enter = win.key('play', txt('Go into the cup'), () => host.cup(), 'main fr-play'), more = win.key('lanes', txt('Who meets whom'), () => { folded = !folded; cupRow(); }, 'ar-more'), tree = win.tag('div', 'ar-tree', '');
      cup.dataset.game = 'cup'; const words = two(big(txt('Brawl cup')), when); words.append(state, got); got.className = 'ar-got'; cup.append(win.icon('cup'), words, more, enter);
      const meet = win.row('game'), who = small(); meet.dataset.game = 'fight'; meet.append(win.icon('people'), two(big(txt('Fight somebody')), who), win.key('play', txt('Fight somebody'), () => host.play(), 'main fr-play'));
      const see = win.row('game'), now = small(); see.dataset.game = 'watch'; see.append(win.icon('watch'), two(big(txt('Watch')), now)); const fights = win.tag('div', 'wg-rows ar-fights', '');
      const best = win.row('game best'), wins = small(); best.dataset.game = 'wins'; best.append(win.icon('crown'), two(big(txt('Most wins this week')), wins));
      board = { win, who, now, fights, best, wins, when, state, got, enter, more, tree }; drawn = ''; fill(); return [cup, tree, meet, see, fights, best];
    },
    shut() { board = null; },
  };
  return host;
}
