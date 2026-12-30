// Last Man Standing: the Aerie's board (docs/lms/wings.md, step 5). Phex: "you think the wing system eould be a good
// place to have a central join the event view?" The Aerie: every team member passes through it (choice: not one
// Wing's hall). Opened from the Aerie disc in your own Aerie, online. A night page in the map's place, like the Wing
// page: icons and numbers, rows and keys.
//
//   const av = createAerieView({ before, send, onTeleport, hallName, onBrawl, onSim })
//     send(m)            { t: 'events' } asks what's on; { t: 'event', id | mode + size, wing } joins (net.js)
//     onTeleport()       the teleporter key: to your Wing's hall (step 3b, travel.js teleportOf)
//     hallName() -> s    where the teleporter goes ('' hides it: no Wing hall to go to)
//     onBrawl()          the Brawl key: the fighting game over the board (brawl-door.js)
//     onSim()            the battle simulator's key: from a duel to a mass battle (sim-door.js)
//   av.take(m)           the server's 'events': { open: [{ id, mode, size, people, min, wing }], sizes: { rift, battle } }
//   av.open() / av.close() / av.isOpen / av.place(box) / av.state
//
// Rows: what you can join now. The quick ones (a Rift Breach of 5, 10 or 25 a side, a battle) and the open
// matches with how many are in and how many of your Wing. A row's key joins alone; the Wing key joins and calls
// your Wing (Wing chat), and your Wing's members land on your side.
import { dotIcons } from '../../ui/icons.js';
import { createWindow } from '../../ui/window.js';
import { t as txt } from '../../ui/text.js';

const MODE_ICON = { rift: 'rift', battle: 'attack' };
const MODE_WORD = { rift: txt('Rift Breach'), battle: txt('Battle') };

export function createAerieView({ before, send = () => {}, onTeleport = () => {}, hallName = () => '', onBrawl = () => {}, onSim = () => {}, doc = document }) {
  const win = createWindow({ id: 'aerieBoard', before, doc, say: '.wg-why', row: 'wg-row', html: `<div class="wg-in pt-panel">
  <div class="wg-top"><i class="ti" data-ic="aerie"></i><b class="wg-name">The Aerie</b><button class="pt-key wg-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <div class="wg-rows ae-tele"></div>
  <div class="wg-rows ae-brawl"></div>
  <div class="wg-sum ae-head"><i class="ti" data-ic="play"></i><span class="n">Events</span></div>
  <div class="wg-pane"><div class="wg-rows ae-list"></div></div>
  <p class="wg-why" aria-live="polite"></p>
</div>` });
  const { el, $, row, key, text, icon, say } = win;
  let open = false, state = { open: [], sizes: { rift: [5, 10, 25], battle: [null] } }, timer = 0;

  const join = (m, what) => { say(txt('Joining {what}…', { what })); send({ t: 'event', ...m }); };

  function fill() {
    // the teleporter (step 3b): one key to your Wing's hall
    const hall = hallName(), tele = $('.ae-tele');
    tele.replaceChildren(); tele.hidden = !hall;
    if (hall) { const r = row('tele'); r.append(icon('teleport'), text('nm', hall), key('teleport', txt('Teleport to {hall}', { hall }), () => onTeleport(), 'main ae-go')); tele.append(r); }
    const r = row('brawl'); r.append(icon('punch'), text('nm', txt('Brawl')), key('play', txt('Play Brawl'), () => onBrawl(), 'main ae-fight')); const m = row('sim'); m.append(icon('attack'), text('nm', txt('Battle simulator')), key('play', txt('Open the battle simulator'), () => onSim(), 'main ae-sim')); $('.ae-brawl').replaceChildren(m, r);
    const list = $('.ae-list'); list.replaceChildren();
    // the quick ones: always there to join
    for (const mode of ['rift', 'battle']) for (const size of state.sizes?.[mode] ?? []) {
      const what = `${MODE_WORD[mode]}${size ? ` ${size}v${size}` : ''}`, r = row(`quick ${mode}`);
      r.append(icon(MODE_ICON[mode]), text('nm', what), key('wing', txt('{what} with your Wing: join and call them', { what }), () => join({ mode, size, wing: true }, what), 'ae-wing'), key('play', txt('Join {what}', { what }), () => join({ mode, size }, what), 'main ae-join'));
      list.append(r);
    }
    // open matches: how many are in, how many of your Wing, how long it runs
    for (const x of state.open ?? []) {
      const what = `${MODE_WORD[x.mode] ?? txt('Battle')} ${x.size}v${x.size}`, r = row(`open ${x.mode}${x.wing ? ' me' : ''}`);
      r.dataset.id = x.id;
      r.append(icon(MODE_ICON[x.mode] ?? 'attack'), text('nm', what), icon('people'), text('n', `${x.people}`));
      if (x.wing) r.append(icon('wing'), text('n tg', `${x.wing}`));
      if (x.min != null) r.append(icon('time'), text('n', `${x.min}m`));
      r.append(key('play', txt('Join this {what}', { what }), () => join({ id: x.id, mode: x.mode, size: x.size }, what), 'main ae-join'));
      list.append(r);
    }
    dotIcons(el);
  }

  $('.wg-close').addEventListener('click', () => api.close());
  const api = {
    take(m) { state = { open: Array.isArray(m?.open) ? m.open : [], sizes: m?.sizes ?? state.sizes }; if (open) fill(); },
    open() { open = true; el.hidden = false; doc.body.dataset.wings = ''; say(''); fill(); send({ t: 'events' }); clearInterval(timer); timer = setInterval(() => open && send({ t: 'events' }), 5000); },
    close() { open = false; el.hidden = true; delete doc.body.dataset.wings; clearInterval(timer); },
    place(box) { const s = $('.wg-in').style; s.left = `${box.left}px`; s.top = `${box.top}px`; s.right = `${box.right}px`; s.bottom = `${box.bottom}px`; },
    get isOpen() { return open; }, get state() { return state; }, el, say,
  };
  return api;
}
