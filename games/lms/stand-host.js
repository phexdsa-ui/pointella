// Last Man Standing: Rift Breach to watch at the Stadium (docs/lms/fairs.md "Rift Breach to watch"): the rows on the Stadium's board, a
// key to each running match, and what happens when one opens or ends. The match itself is a watched game (net.js, watch-view.js).
//   const host = createStandHost({ net, g })   net() -> net online in the galaxy, else null (no rows then); g() the game
//   host.tick()       every frame; host.take(m) the matches (net's onStand); host.rows(win) / host.shut() for fair-view.js
//   host.watch(id)    'house': the computer teams' own match, begun when somebody looks on;  host.title, host.list
import { FAIRS } from './fairs.js';
import { t as txt } from '../../ui/text.js';

const K = FAIRS.findIndex((f) => f.id === 'stadium'), SHOWN = 4;   // so many matches on the board
export function createStandHost({ net, g }) {
  const none = { list: [], house: null }; let from = null, board = null, list = none, drawn = '', title = '';
  const say = (m) => net()?.stand(m), name = (m) => txt('Breach · {n} a team', { n: m.size });
  const state = (m) => `${m.score[0]} : ${m.score[1]} · ${txt('{n} min left', { n: Math.ceil(m.left / 60) })}`;
  function fill() {
    if (!board) return; const { win } = board, now = JSON.stringify(list); if (now === drawn) return; drawn = now;
    board.now.textContent = list.list.length ? txt('You see it {n} seconds late', { n: 30 }) : txt('Nobody plays right now');
    board.house.textContent = list.house ? state(list.house) : txt('Computer teams, whenever you like');
    board.list.replaceChildren(...list.list.slice(0, SHOWN).map((m) => {
      const r = win.row('game breach'), n = win.tag('span', 'nm two'), sides = m.names.map((a) => a.join(', ') || txt('Computer')), b = win.key('watch', txt('Watch {a} against {b}', { a: sides[0], b: sides[1] }), () => host.watch(m.id, name(m)), 'st-see'); r.dataset.game = 'breach'; b.dataset.match = m.id;
      n.append(win.tag('b', '', `${sides[0]} – ${sides[1]}`), win.tag('small', '', `${name(m)} · ${state(m)}`)); r.append(win.icon('rift'), n, b); return r; })); win.icons();
  }
  const host = {
    get list() { return list; }, get title() { return title; },
    take(m) { list = { list: m.list ?? [], house: m.house ?? null }; fill(); },
    tick() {
      const n = net(), want = !!n && g()?.fair === K; if (from && from !== n) { from = null; list = none; }
      if (want && !from) { from = n; n.stand({ do: 'look' }); } else if (!want && from) { from = null; n?.stand({ do: 'unlook' }); list = none; }
    },
    watch(id, called = txt('House match')) { title = called; say({ do: 'watch', id }); host.asked = id; }, asked: null,
    rows(win) {
      if (!net()) return [];
      const two = (a, b) => { const n = win.tag('span', 'nm two'); n.append(a, b); return n; }, big = (s) => win.tag('b', '', s), small = () => win.tag('small', '', '');
      const see = win.row('game'), now = small(), rows = win.tag('div', 'wg-rows st-list', ''); see.dataset.game = 'stand'; see.append(win.icon('rift'), two(big(txt('Rift Breach')), now));
      const own = win.row('game'), house = small(); own.dataset.game = 'house'; own.append(win.icon('watch'), two(big(txt('House match')), house), win.key('watch', txt('Watch the house match'), () => host.watch('house'), 'main st-see'));
      board = { win, now, list: rows, house }; drawn = ''; fill(); return [see, rows, own];
    },
    shut() { board = null; },
  };
  return host;
}
