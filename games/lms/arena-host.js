// Last Man Standing: Brawl for two at the Arena (docs/lms/fairs.md "The Arena online", docs/brawl.md "Online"): the rows on the Arena's
// board (fight somebody, watch those who fight, the week's wins), and the door to Brawl's page with the line to the server.
//   const host = createArenaHost({ net, g, me })    net() -> net online in the galaxy, else null (no rows then); g() the game; me() as brawl-door.js
//   host.tick(dt)     every frame; host.take(m) what the server said (net's onArena); host.rows(win) / host.shut() for fair-view.js
//   host.door, host.play(), host.watch(id), host.list
// The page (games/brawl.html?in=lms&net=fight|watch) says { brawl: 'ready' | 'join' | 'loaded' | 'give' | 'in' } and hears { arena: m }.
import { FAIRS } from './fairs.js';
import { createBrawlDoor } from './brawl-door.js';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { t as txt } from '../../ui/text.js';

const K = FAIRS.findIndex((f) => f.id === 'arena'), SHOWN = 4;   // so many fights on the board
export function createArenaHost({ net, g, me = () => ({}) }) {
  const none = { line: [], fights: [], best: [] }; let from = null, board = null, list = none, seen = null, drawn = '';
  const say = (m) => net()?.arena(m);
  const door = createBrawlDoor({ me, also: () => `&net=${seen === null ? 'fight' : 'watch'}`, onClose() { say({ do: 'leave' }); },
    onSaid(m) {
      if (m.brawl === 'ready') { say({ do: 'look' }); if (seen !== null) say({ do: 'watch', id: seen }); }   // again: the page hears all of it from the start
      else if (m.brawl === 'join') say({ do: 'seek', who: m.who, wear: m.wear }); else if (m.brawl === 'loaded') say({ do: 'ready' }); else if (m.brawl === 'give') say({ do: 'leave' }); else if (m.brawl === 'in') say({ do: 'in', m: m.m });
    } });
  const title = (who) => RIGGED[who]?.title ?? '';
  function fill() {
    if (!board) return; const { win } = board, now = JSON.stringify(list); if (now === drawn) return; drawn = now;
    board.who.textContent = list.line.length ? txt('Waiting: {names}', { names: list.line.join(', ') }) : txt('Nobody waits. The computer fights you until somebody comes.');
    board.now.textContent = list.fights.length ? '' : txt('Nobody fights right now'); board.now.hidden = !!list.fights.length;
    board.fights.replaceChildren(...list.fights.slice(0, SHOWN).map((f) => {
      const r = win.row('game duel'), n = win.tag('span', 'nm two'), b = win.key('watch', txt('Watch {a} against {b}', { a: f.names[0], b: f.names[1] }), () => host.watch(f.id), 'ar-see'); b.dataset.fight = f.id; r.dataset.game = 'duel';
      n.append(win.tag('b', '', `${f.names[0]} ${f.wins[0]} : ${f.wins[1]} ${f.names[1]}`), win.tag('small', '', `${title(f.who[0])} · ${title(f.who[1])}`)); r.append(win.icon('watch'), n, b); return r; }));
    board.best.hidden = !list.best.length; board.wins.textContent = list.best.map((b, i) => `${i + 1}. ${b.name} ${b.wins}`).join('   '); win.icons();
  }
  const host = {
    door, get list() { return list; },
    take(m) { if (m.do === 'list') { list = m; fill(); } door.tell({ arena: m }); },
    tick() {
      const n = net(), want = !!n && (g()?.fair === K || door.isOpen); if (from && from !== n) { from = null; list = none; }
      if (want && !from) { from = n; n.arena({ do: 'look' }); } else if (!want && from) { from = null; n?.arena({ do: 'unlook' }); list = none; }
    },
    play() { seen = null; door.open(); }, watch(id) { seen = id; door.open(); },
    rows(win) {
      if (!net()) return [];
      const two = (a, b) => { const n = win.tag('span', 'nm two'); n.append(a, b); return n; }, big = (s) => win.tag('b', '', s), small = () => win.tag('small', '', '');
      const meet = win.row('game'), who = small(); meet.dataset.game = 'fight'; meet.append(win.icon('people'), two(big(txt('Fight somebody')), who), win.key('play', txt('Fight somebody'), () => host.play(), 'main fr-play'));
      const see = win.row('game'), now = small(); see.dataset.game = 'watch'; see.append(win.icon('watch'), two(big(txt('Watch')), now)); const fights = win.tag('div', 'wg-rows ar-fights', '');
      const best = win.row('game best'), wins = small(); best.dataset.game = 'wins'; best.append(win.icon('crown'), two(big(txt('Most wins this week')), wins));
      board = { win, who, now, fights, best, wins }; drawn = ''; fill(); return [meet, see, fights, best];
    },
    shut() { board = null; },
  };
  return host;
}
