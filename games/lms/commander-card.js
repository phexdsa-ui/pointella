// Last Man Standing: someone's commander, large (docs/gear.md, "Others see your commander"). A tap on the small picture under
// a name on the map, or in the Wing page, opens it: the person's name, their character dressed, what they wear. Back closes it.
// three.js and the character (about 5 MB) load only here, as in the Hangar (src/chars/gear/stage.js).
//
//   const card = createCommanderCard({ before, onWho })
//   card.open({ name, cmd, color, who })    cmd: { who, gear, scheme, glow, crest? } from the server (commander.js seenBy);
//                                      who: their public id, for the key to them (onWho(who, name));
//                                      name: a person's, goes in as text; color: their team's
//                                      did: { level, deeds, show }: their ship level and the badges they show (profile.js), null: not here
//   card.close(), card.isOpen, card.stage (null until opened), card.error
import { GEAR, SCHEMES } from '../../src/chars/gear/gear.js';
import { cleanSent, nameOf } from './commander.js';
import { crestOk } from './wings.js';
import { badgeCanvas } from './profile.js';
import { BADGES } from './points.js';
import { dotIcon, dotIcons } from '../../ui/icons.js';
import { createWindow } from '../../ui/window.js';
import { t as txt } from '../../ui/text.js';

export function createCommanderCard({ before, onWho = () => {}, doc = document }) {
  const { el, $ } = createWindow({ id: 'cmdCard', before, doc, html: `<div class="cc-top"><b class="cc-name"></b><span class="cc-who"></span><span class="cc-did" hidden></span><button class="pt-key cc-person" data-ic="friend" title="Friend, block, report" hidden><span>Player</span></button></div>
    <div class="cc-stage"></div><div class="cc-load" hidden><span class="cc-steps">${'<i></i>'.repeat(12)}</span><span class="cc-msg" aria-live="polite"></span></div>
    <div class="cc-gear"></div><button class="pt-key cc-close" data-ic="back" title="Back" aria-label="Back"></button>` });
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', txt('Commander'));
  let stage = null, making = null, open = false, asked = 0;
  const step = (k, text) => { if (!open) return; $('.cc-load').hidden = k >= 1; $('.cc-msg').textContent = text; [...el.querySelectorAll('.cc-steps i')].forEach((d, i) => d.classList.toggle('on', i < Math.round(k * 12))); };
  $('.cc-person').addEventListener('click', () => { const b = $('.cc-person'); card.close(); onWho(b.dataset.who, b.dataset.name); });
  $('.cc-close').addEventListener('click', () => card.close());

  const card = {
    error: null, el, get stage() { return stage; }, get isOpen() { return open; },
    async open({ name = '', cmd, color = '', who: id = null, did = null }) {
      const c = cleanSent(cmd); if (!c) return false;
      const mine = ++asked, who = nameOf(c.who); open = true; el.hidden = false; card.error = null;
      $('.cc-person').hidden = !id; Object.assign($('.cc-person').dataset, { who: id ?? '', name });
      $('.cc-did').hidden = !did; if (did) { const l = doc.createElement('b'); l.textContent = txt('Ship level {level}', { level: did.level }); $('.cc-did').replaceChildren(l, ...did.show.map((b) => { const q = badgeCanvas(b, did.deeds, 40, doc); q.title = BADGES[b].name; return q; })); }
      $('.cc-name').textContent = name; $('.cc-name').style.color = color; $('.cc-who').textContent = c.scheme === 'original' ? who : `${who} · ${SCHEMES[c.scheme].name}`;
      $('.cc-gear').replaceChildren(...c.gear.map((id) => { const s = doc.createElement('span'), w = doc.createElement('span'); w.textContent = GEAR[id].name; s.dataset.gear = id; s.append(w); dotIcon(s, GEAR[id].icon); return s; }));
      $('.cc-load').classList.remove('bad'); step(0.02, txt('Getting {who}…', { who }));
      try {
        making ??= import('../../src/chars/gear/stage.js').then((m) => m.createStage({ host: $('.cc-stage'), onStep: step }));
        try { stage = await making; } catch (e) { making = null; throw e; }
        if (!open || mine !== asked) return false;
        stage.run(); return await stage.show(c.who, c, { crest: crestOk(cmd.crest) });
      } catch (e) {
        if (!open || mine !== asked) return false;
        card.error = String(e?.message ?? e); $('.cc-load').hidden = false; $('.cc-load').classList.add('bad');
        $('.cc-msg').textContent = stage?.failed ? txt('This phone cannot show them in 3D.') : txt('Could not load {who}.', { who }); return false;
      }
    },
    close() { open = false; asked++; el.hidden = true; stage?.stop(); stage?.free(); },
  };
  return card;
}
