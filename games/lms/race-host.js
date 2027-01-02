// Last Man Standing: the race for everybody in the game (docs/lms/fairs.md "The race for real"): who listens to it and when, its rows on
// the Racing fair's board, and the door to Gate Racer's page, which flies in it or alone.
//   const host = createRaceHost({ net, gal, g, mapOpen, ferryTo })
//     net() -> net online in the galaxy, else null (then the race of the clock runs on this phone); gal() the galaxy; g() the game;
//     mapOpen() the galaxy map is open; ferryTo(sys) the free ferry to a system
//   host.tick(dt)        every frame; host.take(m) what the server said (net's onRace)
//   host.live            race-live.js, or null; host.door; host.rows(win) / host.shut() for fair-view.js; host.play(alone)
// The page (games/race.html?in=lms&meet=1) says { race: 'ready' | 'join' | 'give' | 'at' } and hears { race: m }, the server's messages.
import { FAIRS } from './fairs.js';
import { createGameDoor } from './fair-doors.js';
import { clock, createRaceLive } from './race-live.js';
import { t as txt } from '../../ui/text.js';

const K = FAIRS.findIndex((f) => f.id === 'racing'), ICONS = ['mood-sky', 'mood-mint', 'mood-coral'];
export function createRaceHost({ net, gal, g, mapOpen = () => false, ferryTo = () => {} }) {
  let live = null, from, alone = true, board = null, told = 0;
  const say = (m) => { const n = net(); if (n) n.race(m); else if (live?.meet) { const M = live.meet; if (m.do === 'join') M.join('here', { ...m, name: g().players[0]?.name }); else if (m.do === 'leave') M.leave('here'); else if (m.do === 'at') M.report('here', m.r); else if (m.do === 'look') M.look('here', live.take); } };
  const door = createGameDoor('race', { also: () => (alone ? '' : '&meet=1'), onClose() { if (!alone) say({ do: 'leave' }); },
    onSaid(m) {
      if (alone) return;
      if (m.race === 'ready') say({ do: 'look' });   // again: the page hears all of it from the start
      else if (m.race === 'join') say({ do: 'join', fleet: m.fleet, colour: m.colour }); else if (m.race === 'give') say({ do: 'leave' }); else if (m.race === 'at') say({ do: 'at', r: m.r });
    } });
  function fill() {   // the numbers on the board
    if (!board || !live) return; const f = live.f, R = f.race, soon = R && R.t < 0 ? -R.t : f.left();
    board.when.textContent = txt('Next race in {time}', { time: clock(soon) }); board.who.textContent = f.line.length ? f.line.join(', ') : txt('Six ships, {n} laps', { n: 3 });
    board.now.textContent = R && R.t >= 0 ? live.say() : f.last ? txt('Last winner: {name}, {time}', { name: f.last.name, time: lapTime(f.last.time) }) : txt('See the fleets jump');
    board.best.hidden = !f.best.length; board.list.textContent = f.best.map((b, i) => `${i + 1}. ${b.name} ${lapTime(b.time)}`).join('   ');
  }
  const host = {
    door, take(m) { live?.take(m); }, get live() { return live; },
    tick(dt) {
      const n = net(); if (live && from !== n) { live = null; }
      const want = !!gal()?.fairs && (g()?.fair === K || mapOpen() || door.isOpen); if (!live && !want) return;
      if (!live) { from = n; live = createRaceLive({ gal: gal(), send: n ? (m) => n.race(m) : null, onTold(_, m) { if (!alone) door.tell({ race: m }); fill(); } }); }
      live.look(want); live.frame(dt); if ((told -= dt) <= 0) { told = 0.25; fill(); }
    },
    play(by) { alone = by; door.open(); },
    rows(win) {
      const two = (a, b) => { const n = win.tag('span', 'nm two'); n.append(a, b); return n; }, big = (s = '') => win.tag('b', '', s), small = (s = '') => win.tag('small', '', s);
      const meet = win.row('game'), when = big(), who = small(); meet.dataset.game = 'meet'; meet.append(win.icon('race'), two(when, who), win.key('play', txt('Fly in the next race'), () => host.play(false), 'main fr-play'));
      const see = win.row('game see'), now = small(); see.dataset.game = 'see'; see.append(win.icon('watch'), two(big(txt('Watch')), now), ...[1, 2, 3].map((i) => { const b = win.wordKey('system', FAIRS[K].places[i].name, txt('Watch at {name}', { name: FAIRS[K].places[i].name }), () => ferryTo(gal().fairs[K][i]), 'fr-see'); b.dataset.at = String(i); b.style.setProperty('--ring', `var(--${ICONS[i - 1]})`); return b; }));
      const own = win.row('game'); own.dataset.game = 'race'; own.append(win.icon('die'), win.text('nm', txt('Practise alone')), win.key('play', txt('Practise alone'), () => host.play(true), 'fr-play'));
      const best = win.row('game best'), list = small(); best.append(win.icon('trophy'), two(big(txt('Best times this week')), list));
      board = { when, who, now, best, list }; fill(); return [meet, see, own, best];
    },
    shut() { board = null; },
  };
  return host;
}
const lapTime = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
