// Last Man Standing: the card of a spot on the map (docs/lms/coordinates.md; Phex: "coordinates (at postings, when
// clicking places)"): a ring of dots on the spot, its name and numbers, and keys: into the chat, copy, keep, the kept ones.
//
//   const pc = createPlaceCard({ before, view, here, info, kept, onShare, onCopy, onGo })
//     view(): the map's view (toScreen); here(): the system you are in, or null outside the galaxy;
//     info(sys): { code, name } of a system; kept: createKept() (places.js);
//     onMail(p): write a mail with it, null: no such key now (pc.mail(on));
//     onFlag(p): the flags' ring there (marks-view.js); onShare(p) / onCopy(p) / onGo(p): p = { sys, x, y }
//   pc.open(x, y) / pc.close() / pc.isOpen / pc.spot      the spot is on the map: it goes along when you look elsewhere
//   pc.tick()             every frame: keeps it at its spot; closed when the spot has left the screen
import { insets } from './hud.js';
import { dotIcon, dotIcons } from '../../ui/icons.js';
import { KEEP_NAME, longText } from './places.js';
import { t as txt, translate } from '../../ui/text.js';

const GAP = 26, OUT = 60;   // px: from the spot to the card; how far off the screen the spot may be

export function createPlaceCard({ before, view, here, info, kept, onShare, onCopy, onGo, onFlag, onFull = null, onMail = null, doc = document }) {
  const el = doc.createElement('div'); el.id = 'place'; el.className = 'pt-panel'; el.hidden = true;
  el.innerHTML = `<b class="pl-name"></b>
    <div class="pl-keys"><button class="pt-key" data-do="flag" data-ic="flag" title="${txt('Put a flag here')}"><span>${txt('Flag')}</span></button><button class="pt-key" data-do="share" data-ic="chat" title="Put it in the chat"><span>Chat</span></button><button class="pt-key" data-do="mail" data-ic="mail" title="Send it by mail"><span>Mail</span></button><button class="pt-key" data-do="copy" data-ic="copy" title="Copy it"><span>Copy</span></button><button class="pt-key" data-do="keep" data-ic="place"><span>Keep</span></button><button class="pt-key" data-do="list" data-ic="more" title="The places you keep" aria-expanded="false"><span>Kept</span></button><button class="pt-key" data-do="close" data-ic="close" title="Close"><span>Close</span></button></div>
    <div class="pl-list" hidden></div>`;
  const pin = doc.createElement('i'); pin.id = 'placePin'; pin.hidden = true;
  before.parentNode.insertBefore(pin, before); before.parentNode.insertBefore(el, before); translate(el); dotIcons(el);
  const $ = (s) => el.querySelector(s), list = $('.pl-list'), keep = $('[data-do="keep"]');
  let spot = null;
  const textOf = (p) => longText({ ...(p.sys === null ? {} : info(p.sys)), x: p.x, y: p.y });

  function paint() {
    $('.pl-name').textContent = textOf(spot);
    const on = kept.has(spot); keep.classList.toggle('on', on); keep.setAttribute('aria-pressed', String(on));
    keep.title = on ? txt('Kept: tap to forget it') : txt('Keep this place'); keep.setAttribute('aria-label', keep.title);
    $('[data-do="list"]').disabled = !kept.list.length;
    if (!kept.list.length) showList(false);
    list.replaceChildren(...kept.list.map(row));
  }
  function row(p) {
    const r = doc.createElement('div'), name = doc.createElement('input'), go = doc.createElement('button'), off = doc.createElement('button');
    r.className = 'pl-row';
    name.maxLength = KEEP_NAME; name.value = p.name; name.placeholder = txt('Name it'); name.setAttribute('aria-label', txt('Name of {place}', { place: textOf(p) })); name.autocomplete = 'off'; name.enterKeyHint = 'done';
    name.addEventListener('change', () => kept.name(p, name.value));
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });
    go.className = 'pt-key pl-go'; go.title = txt('Go there'); const at = doc.createElement('span'); at.textContent = textOf(p); go.append(at); dotIcon(go, 'target');
    go.addEventListener('click', () => onGo(p));
    off.className = 'pt-key pl-off'; off.title = txt('Forget it'); off.setAttribute('aria-label', off.title); dotIcon(off, 'close');
    off.addEventListener('click', () => { kept.drop(p); paint(); place(); });
    r.append(name, go, off); return r;
  }
  function showList(on) { list.hidden = !on; $('[data-do="list"]').setAttribute('aria-expanded', String(on)); }
  function place(stay = false) {   // stay: the camera was only just sent there, the view knows with its next frame
    const s = view().toScreen(spot.x, spot.y), W = innerWidth, H = innerHeight;
    const typing = el.contains(doc.activeElement) && doc.activeElement.tagName === 'INPUT';   // the keyboard makes the window short: stay
    if (!stay && !typing && (s.x < -OUT || s.y < -OUT || s.x > W + OUT || s.y > H + OUT)) { api.close(); return; }
    pin.style.transform = `translate(${s.x}px, ${s.y}px)`;
    const e = insets(doc), w = el.offsetWidth, h = el.offsetHeight, above = s.y - GAP - h;
    const x = Math.max(e.left, Math.min(W - e.right - w, s.x - w / 2));
    const y = Math.max(e.top, Math.min(H - e.bottom - h, above >= e.top ? above : s.y + GAP));   // over the spot, under it near the top
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  const api = {
    el, pin,
    get isOpen() { return !!spot; },
    get spot() { return spot; },
    open(x, y) { spot = { sys: here(), x, y }; showList(false); el.hidden = pin.hidden = false; paint(); place(true); },
    close() { if (!spot) return; if (el.contains(doc.activeElement)) doc.activeElement.blur(); spot = null; el.hidden = pin.hidden = true; },
    mail(on) { $('[data-do="mail"]').hidden = !on; },
    tick() { if (spot) place(); },
  };
  const DO = {
    flag() { const p = spot; api.close(); onFlag(p); },
    share() { const p = spot; api.close(); onShare(p); },
    mail() { const p = spot; api.close(); onMail?.(p); },
    copy() { onCopy(spot); },
    keep() { if (kept.has(spot)) kept.drop(spot); else if (!kept.add(spot)) onFull?.(); paint(); place(); },
    list() { showList(list.hidden); place(); },
    close() { api.close(); },
  };
  for (const b of el.querySelectorAll('[data-do]')) b.addEventListener('click', () => { if (spot) DO[b.dataset.do](); });
  return api;
}
