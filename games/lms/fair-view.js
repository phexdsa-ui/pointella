// Last Man Standing: the board of a fair (docs/lms/fairs.md). Phex: "they offer amusement. thats where the minigames are hosted".
// It opens from the disc in the row of places, in every system of that fair, and with a tap on its station. Like the Aerie's board
// (aerie-view.js): a night page over the game with rows and keys. Its host, what you can play here, and where the ferry goes.
//
//   const fv = createFairView({ before, onPlay, onFerry, home })
//     onPlay(id)            a game's key: 'brawl', 'race', 'relic', 'dice' (fairs.js games)
//     onFerry(k)            the ferry: to fair k, or home to your Aerie (k null)
//     home() -> s           your Aerie's name
//     race                  the Racing fair's own rows (race-host.js): race.rows(win) in place of its game's, race.shut() when the board closes
//     arena                 the Arena's rows over its game's: Brawl for two (arena-host.js)
//     market                the Market's rows in place of its game's: Ivan with your junk, the trading post (market-host.js)
//     stand                 the Stadium's rows over its game's: Rift Breach to watch (stand-host.js)
//   fv.open(k) / fv.close() / fv.isOpen / fv.at (the fair it shows) / fv.place(box) / fv.say(text)
import { dotIcons } from '../../ui/icons.js';
import { createWindow } from '../../ui/window.js';
import { t as txt } from '../../ui/text.js';
import { portraitOf } from './commander.js';
import { FAIRS } from './fairs.js';

// a row for the ferry with a key to each of them (the Aerie's board has it too); less: the one you are at
export function ferryRow(win, less, onFerry) {
  const r = win.row('ferry'); r.append(win.icon('teleport'), win.text('nm', txt('Ferry')));
  FAIRS.forEach((f, k) => { if (k !== less) { const b = win.key(f.icon, txt('Ferry: {name}', { name: f.name }), () => onFerry(k), 'fr-to'); b.dataset.to = f.id; r.append(b); } });
  return r;
}

export function createFairView({ before, onPlay = () => {}, onFerry = () => {}, home = () => '', race = null, arena = null, stand = null, market = null, doc = document }) {
  const win = createWindow({ id: 'fairBoard', before, doc, say: '.wg-why', row: 'wg-row', html: `<div class="wg-in pt-panel">
  <div class="wg-top"><i class="ti fr-ic"></i><b class="wg-name"></b><button class="pt-key wg-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <div class="wg-pane"><div class="fr-host"><img alt=""><p></p></div><div class="wg-rows fr-games"></div><div class="wg-rows fr-ferry"></div></div>
  <p class="wg-why" aria-live="polite"></p>
</div>` });
  const { el, $, row, key, text, icon, say } = win; let at = -1;
  function fill() {
    const f = FAIRS[at]; const old = $('.fr-ic'), ic = icon(f.icon); ic.classList.add('fr-ic'); old.replaceWith(ic); $('.wg-name').textContent = f.name;
    $('.fr-host img').src = portraitOf(f.host); $('.fr-host p').textContent = f.says;
    $('.fr-games').replaceChildren(...(f.id === 'racing' && race ? race.rows(win) : f.id === 'arena' && arena ? arena.rows(win) : f.id === 'stadium' && stand ? stand.rows(win) : f.id === 'market' && market ? market.rows(win) : []), ...f.games.filter(() => !(f.id === 'racing' ? race : f.id === 'market' && market)).map((o) => { const r = row('game'); r.append(icon(o.icon), text('nm', o.name), key('play', txt('Play {name}', { name: o.name }), () => onPlay(o.id), 'main fr-play')); r.dataset.game = o.id; return r; }));
    const back = row('tele'); back.append(icon('aerie'), text('nm', home()), key('teleport', txt('Back to your Aerie'), () => onFerry(null), 'fr-home'));
    $('.fr-ferry').replaceChildren(ferryRow(win, at, onFerry), back); dotIcons(el);
  }
  $('.wg-close').addEventListener('click', () => api.close());
  const api = {
    open(k) { at = k; el.hidden = false; doc.body.dataset.wings = ''; say(''); fill(); },
    close() { if (at < 0) return; at = -1; race?.shut(); arena?.shut(); stand?.shut(); market?.shut(); el.hidden = true; delete doc.body.dataset.wings; },
    place(box) { const s = $('.wg-in').style; for (const k of ['left', 'top', 'right', 'bottom']) s[k] = `${box[k]}px`; },
    get isOpen() { return at >= 0; }, get at() { return at; }, el, say,
  };
  return api;
}
