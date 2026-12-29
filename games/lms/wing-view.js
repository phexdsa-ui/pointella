// Last Man Standing: the Wing page (docs/lms/wings.md, step 1). Phex: "i want a clan concept. calling them
// wings"; "Wings need tags and names selected by them". Opened from your frame's ring (the Wing disc) in the
// galaxy online. A night page in the map's place, like the 🏗 page: icons and numbers, tabs and keys.
//
//   const wv = createWingView({ before, send, onHall })   send(m): { do, ... } to the server (net.wing); onHall(mine): the hall key (hall-view.js); onCommander(member): a tap on the picture of a member's commander (commander-card.js); onWho(member): a tap on a member's name; onHangar(): the Hangar key (hangar-view.js)
//   wv.take(state)       the server's 'wing' message: { mine, list, applied }
//   wv.open() / wv.close() / wv.isOpen / wv.place(box)
//   wv.state             the last state taken
//
// Tabs: your Wing (members, who waits, leave), your team's Wings (apply, report) and ✎ (found one, or for its
// founder and stewards: name, tag and crest). Names come from people: they only ever go in as text.
import { WING, CREST_COLOURS, CREST_SHAPES, crestFrom, crestBit, crestOk, wingName, wingTag, levelAt } from './wings.js';
import { drawCrest, crestCanvas, crestColour } from './crest.js';
import { dotIcons } from '../../ui/icons.js';
import { nameOf, portraitOf } from './commander.js';
import { SCHEMES } from '../../src/chars/gear/gear.js';
import { RES_COLOUR } from './eco-view.js';

const ROLE_ICON = { founder: 'command', steward: 'shield', member: '' };
const ROLE_WORD = { founder: 'Founder', steward: 'Steward', member: 'Member' };
const days = (ms) => Math.ceil(ms / 86400000);

export function createWingView({ before, send = () => {}, onHall = () => {}, onHangar = () => {}, onCommander = () => {}, onWho = () => {}, onGive = null, doc = document }) {
  const el = doc.createElement('div'); el.id = 'wings'; el.hidden = true;
  el.innerHTML = `<div class="wg-in pt-panel">
  <div class="wg-top"><span class="wg-crest"></span><b class="wg-name"></b><span class="wg-lv"></span><button class="pt-key wg-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <nav class="pt-tabs wg-tabs" role="tablist">
    <button class="pt-tab" role="tab" data-tab="mine" data-ic="wing" title="Your Wing"><b></b></button>
    <button class="pt-tab" role="tab" data-tab="team" data-ic="team" title="Your team's Wings"><b></b></button>
    <button class="pt-tab" role="tab" data-tab="edit" data-ic="build" title="Found a Wing, or its name, tag and crest"></button>
  </nav>
  <div class="wg-pane wg-mine" hidden><div class="wg-sum"></div><div class="wg-sum wg-bank"></div><div class="wg-rows wg-apps"></div><div class="wg-rows wg-members"></div>
    <div class="wg-keys"><button class="pt-key wg-hangar" data-ic="treasure" title="Hangar: the looks out of your treasures" aria-label="Hangar"></button><button class="pt-key main wg-hall" data-ic="hall" title="Your hall: build and dress it" aria-label="Your hall"></button><button class="pt-key danger wg-leave" data-ic="back" title="Leave the Wing. Tap twice" aria-label="Leave the Wing"></button></div></div>
  <div class="wg-pane wg-team" hidden><div class="wg-rows wg-list"></div><p class="wg-none" hidden><i class="ti big" data-ic="wing"></i></p></div>
  <div class="wg-pane wg-edit" hidden>
    <div class="wg-names"><input class="wg-iname" maxlength="${WING.nameMax}" autocomplete="off" spellcheck="false" placeholder="Wing name" aria-label="Wing name">
      <input class="wg-itag" maxlength="${WING.tagMax}" autocomplete="off" spellcheck="false" placeholder="TAG" aria-label="Wing tag (${WING.tagMin} to ${WING.tagMax} letters)"></div>
    <p class="wg-wait" hidden><i class="ti" data-ic="time"></i><span></span></p>
    <div class="wg-crestbox"><canvas class="wg-grid" title="Tap the dots of your crest"></canvas>
      <div class="wg-crestkeys"><div class="wg-shapes"></div><button class="pt-key wg-sym" title="Mirror: left-right, or both ways"></button><button class="pt-key wg-roll" data-ic="shift" title="A new crest" aria-label="A new crest"></button></div></div>
    <div class="wg-sw"><span class="wg-swl">A</span><span class="wg-swa"></span></div>
    <div class="wg-sw"><span class="wg-swl">B</span><span class="wg-swb"></span></div>
    <p class="wg-why" aria-live="polite"></p>
    <div class="wg-keys"><button class="pt-key main wg-save" data-ic="ok" title="Found the Wing" aria-label="Found the Wing"></button></div>
  </div>
</div>`;
  before.parentNode.insertBefore(el, before);
  const $ = (s) => el.querySelector(s);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  dotIcons(el);
  let open = false, tab = 'team', state = { mine: null, list: [], applied: [] }, draft = null, armed = null;

  // a member's commander, small (docs/gear.md): a tap shows them large
  const face = (x) => { const b = doc.createElement('button'), im = doc.createElement('img'); b.type = 'button'; b.className = 'wg-cmd'; b.title = `${x.name}'s commander: ${nameOf(x.cmd.who)}`; b.setAttribute('aria-label', b.title);
    b.style.setProperty('--c', SCHEMES[x.cmd.scheme]?.dot ?? 'var(--rim)'); im.alt = ''; im.src = portraitOf(x.cmd.who); b.append(im); b.addEventListener('click', () => onCommander(x)); return b; };
  const row = (cls) => { const r = doc.createElement('div'); r.className = `wg-row ${cls}`; return r; };
  const key = (ic, title, fn, kind = '') => { const b = doc.createElement('button'); b.className = `pt-key ${kind}`; b.dataset.ic = ic; b.title = title; b.setAttribute('aria-label', title); b.addEventListener('click', fn); return b; };
  const text = (cls, s) => { const n = doc.createElement('span'); n.className = cls; n.textContent = s; return n; };
  const person = (x) => { const b = doc.createElement('button'); b.type = 'button'; b.className = 'nm who'; b.title = `${x.name}: friend, block, report`; b.textContent = x.name; b.addEventListener('click', () => onWho(x)); return b; };
  const icon = (ic) => { const i = doc.createElement('i'); i.className = 'ti'; i.dataset.ic = ic; return i; };
  // a key that does its thing on the second tap (leave, kick, report)
  const twice = (id, fn, why) => () => { if (armed === id) { armed = null; fn(); } else { armed = id; say(why); fill(); } };
  const say = (s) => { $('.wg-why').textContent = s; };

  function show(t) {
    tab = t;
    for (const b of el.querySelectorAll('.wg-tabs .pt-tab')) { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    for (const p of ['mine', 'team', 'edit']) $(`.wg-${p}`).hidden = p !== t;
    if (t === 'edit') startDraft();
    fill();
  }
  for (const b of el.querySelectorAll('.wg-tabs .pt-tab')) b.addEventListener('click', () => show(b.dataset.tab));
  $('.wg-close').addEventListener('click', () => api.close());

  // ---------- the draft: a Wing to found, or the name, tag and crest of yours ----------
  function startDraft() {
    const m = state.mine, leads = m && (m.role === 'founder' || m.role === 'steward');
    draft = m ? { name: m.realName, tag: m.realTag, crest: { ...m.crest } } : draft ?? { name: '', tag: '', crest: crestFrom(Math.floor(Math.random() * 2 ** 31)) };
    $('.wg-iname').value = draft.name; $('.wg-itag').value = draft.tag;
    const wait = m && m.renameIn > 0 && !m.hidden;
    $('.wg-iname').disabled = $('.wg-itag').disabled = !!m && (!leads || wait);
    $('.wg-wait').hidden = !wait || !leads; $('.wg-wait span').textContent = wait ? `${days(m.renameIn)} d` : '';
    for (const n of el.querySelectorAll('.wg-crestbox button, .wg-sw button')) n.disabled = !!m && !leads;
    $('.wg-save').hidden = !!m && !leads;
    $('.wg-save').title = m ? 'Save the name, tag and crest' : 'Found the Wing'; $('.wg-save').setAttribute('aria-label', $('.wg-save').title);
    say('');
    drawGrid();
  }
  $('.wg-iname').addEventListener('input', () => { draft.name = $('.wg-iname').value; });
  $('.wg-itag').addEventListener('input', () => { const v = $('.wg-itag').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v !== $('.wg-itag').value) $('.wg-itag').value = v; draft.tag = v; });
  const grid = $('.wg-grid');
  function drawGrid() {
    const s = 168, k = 2; grid.width = grid.height = s * k; grid.style.width = grid.style.height = `${s}px`;
    const g = grid.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, s, s);
    drawCrest(g, s / 2, s / 2, s, draft.crest);
    // the cells you can tap: a faint ring where a dot is off
    const c = s * 0.105; g.strokeStyle = 'rgba(143,186,255,.25)'; g.lineWidth = 1;
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (Math.hypot(i - 3, j - 3) < 3.4 && !(i === 3 && j === 3)) { g.beginPath(); g.arc(s / 2 + (i - 3) * c, s / 2 + (j - 3) * c, c * 0.36, 0, Math.PI * 2); g.stroke(); }
    // shapes, mirror, swatches
    const sh = $('.wg-shapes'); sh.replaceChildren(...CREST_SHAPES.map((shape) => { const b = doc.createElement('button'); b.className = `pt-key${draft.crest.shape === shape ? ' main' : ''}`; b.title = shape; b.setAttribute('aria-label', `Frame: ${shape}`); b.append(crestCanvas({ ...draft.crest, shape, bits: 0 }, 22)); b.addEventListener('click', () => { draft.crest.shape = shape; drawGrid(); }); b.disabled = $('.wg-save').hidden; return b; }));
    $('.wg-sym').textContent = draft.crest.sym === 2 ? '↔↕' : '↔';
    for (const [cls, k2] of [['.wg-swa', 'a'], ['.wg-swb', 'b']]) $(cls).replaceChildren(...CREST_COLOURS.map((col) => { const b = doc.createElement('button'); b.className = `wg-dot${draft.crest[k2] === col ? ' on' : ''}`; b.style.setProperty('--c', crestColour(col)); b.title = col; b.setAttribute('aria-label', `Colour ${k2.toUpperCase()}: ${col}`); b.disabled = $('.wg-save').hidden; b.addEventListener('click', () => { draft.crest[k2] = col; drawGrid(); }); return b; }));
  }
  grid.addEventListener('click', (e) => {
    if ($('.wg-save').hidden) return;
    const r = grid.getBoundingClientRect(), s = r.width, c = s * 0.105;
    const i = Math.round((e.clientX - r.left - s / 2) / c) + 3, j = Math.round((e.clientY - r.top - s / 2) / c) + 3;
    if (i < 0 || i > 6 || j < 0 || j > 6 || Math.hypot(i - 3, j - 3) >= 3.4 || (i === 3 && j === 3)) return;
    draft.crest.bits = (draft.crest.bits ^ (1 << crestBit(draft.crest, i, j))) >>> 0;
    drawGrid();
  });
  $('.wg-sym').addEventListener('click', () => { const c = draft.crest; c.sym = c.sym === 2 ? 1 : 2; if (c.sym === 2) c.bits &= 0xffff; drawGrid(); });
  $('.wg-roll').addEventListener('click', () => { const c = crestFrom(Math.floor(Math.random() * 2 ** 31)); draft.crest = { ...c, shape: draft.crest.shape }; drawGrid(); });
  $('.wg-save').addEventListener('click', () => {
    const m = state.mine;
    if (m && (draft.name !== m.realName || draft.tag !== m.realTag)) {
      const n = wingName(draft.name), t = wingTag(draft.tag);
      if (!n.ok || !t.ok) { say((n.ok ? t : n).why); return; }
      send({ do: 'rename', name: n.v, tag: t.v });
    }
    if (m) { if (JSON.stringify(crestOk(draft.crest)) !== JSON.stringify(m.crest)) send({ do: 'crest', crest: crestOk(draft.crest) }); say(''); return; }
    const n = wingName(draft.name), t = wingTag(draft.tag);
    if (!n.ok || !t.ok) { say((n.ok ? t : n).why); return; }
    send({ do: 'found', name: n.v, tag: t.v, crest: crestOk(draft.crest) });
  });
  $('.wg-hall').addEventListener('click', () => onHall(state.mine));
  $('.wg-hangar').addEventListener('click', () => onHangar());
  $('.wg-leave').addEventListener('click', twice('leave', () => send({ do: 'leave' }), 'Tap again to leave your Wing'));

  // ---------- filling the page from the state ----------
  function fill() {
    const m = state.mine;
    // the top: your Wing's crest, tag and name, level; with none: the Wing icon
    const top = $('.wg-crest'); top.replaceChildren(icon('wing')); dotIcons(top);   // the Wing disc's own icon (Phex: "same icon + text title")
    $('.wg-name').textContent = m ? `Wing · [${m.tag}] ${m.name}` : 'Wings';   // a title on every page (Phex: "if i see a title per opened menu")
    $('.wg-lv').innerHTML = m ? `<span class="k">LV</span>${m.level}` : '';
    el.querySelector('[data-tab="mine"]').hidden = !m;
    el.querySelector('[data-tab="mine"] b').textContent = m ? `${m.n}` : '';
    el.querySelector('[data-tab="team"] b').textContent = `${state.list.length}`;
    if (!m && tab === 'mine') { show('team'); return; }
    if (m) {
      const next = levelAt(m.level + 1);
      $('.wg-sum').innerHTML = '';
      $('.wg-sum').append(icon('people'), text('n', `${m.n}/${WING.maxMembers}`), icon('upgrade'), text('n', m.level >= 10 ? `${m.points}` : `${m.points}/${next}`), ...(m.tier ? [text('k', ['', 'I', 'II', 'III', 'IV'][m.tier])] : []));
      // the Wing bank (step 3b): its ore, + to give 100 of yours; a hall being built and how long it still takes
      const bank = $('.wg-bank'), ore = text('n', `${m.bank ?? 0}`); ore.style.color = RES_COLOUR.ore;
      bank.replaceChildren(icon('ore'), ore);
      if (onGive) bank.append(key('ore', 'Give 100 ore of yours to the Wing bank', () => onGive(100), 'wg-give'));
      if (m.building) { const left = Math.max(0, m.building.at - Date.now()), h = Math.floor(left / 3600e3), mm = Math.ceil(left % 3600e3 / 60e3); bank.append(icon('build'), text('n', h ? `${h}h ${mm}m` : `${mm}m`)); }
      bank.title = `Wing bank: ${m.bank ?? 0} ore${m.building ? ', the hall is being built' : ''}`;
      dotIcons(bank);
      const apps = $('.wg-apps'); apps.replaceChildren(...(m.apps ?? []).map((a) => {
        const r = row('app'); r.append(icon('help'), text('nm', a.name), key('ok', `Take ${a.name} in`, () => send({ do: 'accept', who: a.who }), 'main'), key('nope', `Not ${a.name}`, () => send({ do: 'decline', who: a.who }))); return r;
      }));
      const lead = m.role === 'founder', stew = m.role === 'steward';
      $('.wg-members').replaceChildren(...m.members.map((x) => {
        const r = row(`mem${x.me ? ' me' : ''}`);
        r.append(ROLE_ICON[x.role] ? icon(ROLE_ICON[x.role]) : text('ri', ''), ...(x.cmd ? [face(x)] : []), x.me ? text('nm', `${x.name} (you)`) : person(x));
        r.title = ROLE_WORD[x.role];
        if (!x.me && lead) r.append(key('shield', x.role === 'steward' ? `${x.name}: no longer a steward` : `${x.name}: steward`, () => send({ do: 'steward', who: x.who, on: x.role !== 'steward' }), x.role === 'steward' ? 'main' : ''));
        if (!x.me && (lead || (stew && x.role === 'member'))) r.append(key('takedown', `${x.name} out of the Wing. Tap twice`, twice(`kick:${x.who}`, () => send({ do: 'kick', who: x.who }), `Tap again: ${x.name} leaves the Wing`), `danger${armed === `kick:${x.who}` ? ' on' : ''}`));
        return r;
      }));
      $('.wg-leave').classList.toggle('on', armed === 'leave');
    }
    // your team's Wings
    $('.wg-none').hidden = state.list.length > 0;
    $('.wg-list').replaceChildren(...state.list.map((w) => {
      const r = row(`wing${m?.id === w.id ? ' me' : ''}`);
      r.append(crestCanvas(w.crest, 30), text('tg', `[${w.tag}]`), text('nm', w.name), icon('people'), text('n', `${w.n}`), text('k', 'LV'), text('n', `${w.level}`));
      if (!m) {
        const waits = state.applied.includes(w.id);
        r.append(waits ? key('wait', 'Waiting: tap to take it back', () => send({ do: 'unapply', id: w.id })) : key('send', `Ask to join [${w.tag}]`, () => send({ do: 'apply', id: w.id }), 'main'));
      }
      if (m?.id !== w.id) r.append(key('alert', `Report the name of [${w.tag}]. Tap twice`, twice(`rep:${w.id}`, () => send({ do: 'report', id: w.id }), `Tap again to report [${w.tag}]'s name`), armed === `rep:${w.id}` ? 'danger on' : ''));
      return r;
    }));
    dotIcons(el);
  }

  const api = {
    get isOpen() { return open; },
    get state() { return state; },
    get tab() { return tab; },
    show,
    take(s) {
      const had = !!state.mine, gone = had && !s.mine;
      state = { mine: s.mine ?? null, list: s.list ?? [], applied: s.applied ?? [] };
      armed = null;
      if (open && (had !== !!state.mine || gone)) { draft = null; show(state.mine ? 'mine' : 'team'); return; }
      if (open && tab === 'edit' && state.mine) startDraft();
      if (open) fill();
    },
    open() { open = true; el.hidden = false; doc.body.dataset.wings = ''; armed = null; show(state.mine ? 'mine' : 'team'); send(null); },
    close() { open = false; el.hidden = true; delete doc.body.dataset.wings; },
    place(box) { const s = $('.wg-in').style; s.left = `${box.left}px`; s.top = `${box.top}px`; s.right = `${box.right}px`; s.bottom = `${box.bottom}px`; },
  };
  return api;
}
