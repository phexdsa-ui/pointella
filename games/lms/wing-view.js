// Last Man Standing: the Wing page (docs/lms/wings.md, step 1). Phex: "i want a clan concept. calling them
// wings"; "Wings need tags and names selected by them". Opened from your frame's ring (the Wing disc) in the
// galaxy online. A night page in the map's place, like the 🏗 page: icons and numbers, tabs and keys.
//
//   const wv = createWingView({ before, send, onHall })   send(m): { do, ... } to the server (net.wing); onHall(mine): the hall key (hall-view.js); onCommander(member): a tap on the picture of a member's commander (commander-card.js); onWho(member): a tap on a member's name; onHangar(): the Hangar key (hangar-view.js)
//   wv.take(state)       the server's 'wing' message: { mine, list, applied }
//   wv.notices(m)        the server's 'notices' (notice-list.js); wv.calendar(m): its 'calendar', for the next event (event-list.js)
//                        ask(m): { t: 'notices' | 'calendar', do, ... }; onEvents(): the events' page; here(), onShow(place): as notice-list.js
//   wv.open() / wv.close() / wv.isOpen / wv.place(box)
//   wv.state             the last state taken
//
// Tabs: the overview (crest, numbers, notices, the next event; Phex: "put them in a wing overview where the wings details can be seen"),
// members (who waits, the hall, leave), notices, your team's Wings (apply, report) and ✎ (found one, or for its
// founder and stewards: name, tag and crest). Names come from people: they only ever go in as text.
import { WING, CREST_COLOURS, CREST_SHAPES, crestFrom, crestBit, crestOk, wingName, wingTag, levelAt, longTag } from './wings.js';
import { LETTER } from './places.js';
import { TEAMS } from './rules.js';
import { drawCrest, crestCanvas, crestColour } from './crest.js';
import { dotIcons } from '../../ui/icons.js';
import { nameOf, portraitOf } from './commander.js';
import { SCHEMES } from '../../src/chars/gear/gear.js';
import { RES_COLOUR } from './eco-view.js';
import { wait, short, when, language, t as txt, inLang } from '../../ui/text.js';
import { createNoticeList } from './notice-list.js';
import { createWindow } from '../../ui/window.js';

const ROLE_ICON = { founder: 'command', steward: 'shield', member: '' };
const ROLE_WORD = { founder: txt('Founder'), steward: txt('Steward'), member: txt('Member') };
const NPC_ABOUT = { guard: txt('Your faction\'s own patrols. They keep the home side safe.'), fledglings: txt('Home of everyone without a Wing, until they join or found one.') };
const days = (ms) => Math.ceil(ms / 86400000);

export function createWingView({ before, send = () => {}, onHall = () => {}, onHangar = () => {}, onCommander = () => {}, onWho = () => {}, onGive = null, partner = null, ask = () => {}, onEvents = () => {}, here = () => '', onShow = () => {}, doc = document }) {
  const win = createWindow({ id: 'wings', before, doc, say: '.wg-why', tabs: '.wg-tabs', row: 'wg-row', html: `<div class="wg-in pt-panel">
  <div class="wg-top"><span class="wg-crest"></span><b class="wg-name"></b><span class="wg-lv"></span><button class="pt-key wg-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <nav class="pt-tabs stack wg-tabs" role="tablist">
    <button class="pt-tab" role="tab" data-tab="over" data-ic="wing" title="Your Wing at a glance"><span>Overview</span></button>
    <button class="pt-tab" role="tab" data-tab="mine" data-ic="people" title="Your Wing"><span>Members</span><b></b></button>
    <button class="pt-tab" role="tab" data-tab="news" data-ic="mail" title="Your Wing's notices"><span>Notices</span><b></b></button>
    <button class="pt-tab" role="tab" data-tab="team" data-ic="team" title="Your team's Wings"><span>All Wings</span><b></b></button>
    <button class="pt-tab" role="tab" data-tab="edit" data-ic="build" title="Found a Wing, or its name, tag and crest"><span></span></button>
  </nav>
  <div class="wg-pane wg-over" hidden><div class="wo-left"><div class="wo-banner"></div><div class="wo-tiles"></div></div><div class="wo-right"></div></div>
  <div class="wg-pane wg-news" hidden></div>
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
    <div class="wg-keys"><button class="pt-key main wg-save" data-ic="ok" title="Found the Wing" aria-label="Found the Wing"></button></div>
  </div>
  <p class="wg-why" aria-live="polite"></p>
</div>` });
  const { el, $, row, key, wordKey, text, icon, say } = win;
  const notices = createNoticeList({ pane: $('.wg-news'), ask: (m) => ask({ t: 'notices', ...m }), say, wordKey, text: win.tag, icon, row, here, onShow: (p) => { api.close(); onShow(p); }, doc });
  let events = [];
  let open = false, tab = 'team', state = { mine: null, list: [], applied: [] }, draft = null, armed = null;

  // a member's commander, small (docs/gear.md): a tap shows them large
  const face = (x) => { const b = doc.createElement('button'), im = doc.createElement('img'); b.type = 'button'; b.className = 'wg-cmd'; b.title = txt('{name}\'s commander: {name2}', { name: x.name, name2: nameOf(x.cmd.who) }); b.setAttribute('aria-label', b.title);
    b.style.setProperty('--c', SCHEMES[x.cmd.scheme]?.dot ?? 'var(--rim)'); im.alt = ''; im.src = portraitOf(x.cmd.who); b.append(im); b.addEventListener('click', () => onCommander(x)); return b; };
  const person = (x) => { const b = doc.createElement('button'); b.type = 'button'; b.className = 'nm who'; b.title = txt('{name}: friend, block, report', { name: x.name }); b.textContent = x.name; b.addEventListener('click', () => onWho(x)); return b; };
  // the tag in a list, the faction's letter in its colour
  const tagText = (w) => { const s = text('tg', `[${longTag(w.team, w.tag)}]`), l = LETTER[w.team]; if (l) { const b = text('fl', l); b.style.color = TEAMS[w.team].color; s.replaceChildren('[', b, `·${w.tag}]`); } return s; };
  // a key that does its thing on the second tap (leave, kick, report)
  const twice = (id, fn, why) => () => { if (armed === id) { armed = null; fn(); } else { armed = id; say(why); fill(); } };

  function show(t) {
    tab = t;
    win.mark(t);
    say(''); notices.form(false);
    for (const p of ['over', 'mine', 'news', 'team', 'edit']) $(`.wg-${p}`).hidden = p !== t;
    if (t === 'edit') startDraft();
    fill();
  }
  win.onTab(show);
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
    $('.wg-save').title = m ? txt('Save the name, tag and crest') : txt('Found the Wing'); $('.wg-save').setAttribute('aria-label', $('.wg-save').title);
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
    const sh = $('.wg-shapes'); sh.replaceChildren(...CREST_SHAPES.map((shape) => { const b = doc.createElement('button'); b.className = `pt-key${draft.crest.shape === shape ? ' main' : ''}`; b.title = shape; b.setAttribute('aria-label', txt('Frame: {shape}', { shape: txt(shape) })); b.append(crestCanvas({ ...draft.crest, shape, bits: 0 }, 22)); b.addEventListener('click', () => { draft.crest.shape = shape; drawGrid(); }); b.disabled = $('.wg-save').hidden; return b; }));
    $('.wg-sym').textContent = draft.crest.sym === 2 ? '↔↕' : '↔';
    for (const [cls, k2] of [['.wg-swa', 'a'], ['.wg-swb', 'b']]) $(cls).replaceChildren(...CREST_COLOURS.map((col) => { const b = doc.createElement('button'); b.className = `wg-dot${draft.crest[k2] === col ? ' on' : ''}`; b.style.setProperty('--c', crestColour(col)); b.title = col; b.setAttribute('aria-label', txt('Colour {k}: {col}', { k: k2.toUpperCase(), col: txt(col) })); b.disabled = $('.wg-save').hidden; b.addEventListener('click', () => { draft.crest[k2] = col; drawGrid(); }); return b; }));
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
      if (!n.ok || !t.ok) { say(inLang((n.ok ? t : n).why)); return; }
      send({ do: 'rename', name: n.v, tag: t.v });
    }
    if (m) { if (JSON.stringify(crestOk(draft.crest)) !== JSON.stringify(m.crest)) send({ do: 'crest', crest: crestOk(draft.crest) }); say(''); return; }
    const n = wingName(draft.name), t = wingTag(draft.tag);
    if (!n.ok || !t.ok) { say(inLang((n.ok ? t : n).why)); return; }
    send({ do: 'found', name: n.v, tag: t.v, crest: crestOk(draft.crest) });
  });
  $('.wg-hall').addEventListener('click', () => onHall(state.mine));
  $('.wg-hangar').addEventListener('click', () => onHangar());
  $('.wg-leave').addEventListener('click', twice('leave', () => send({ do: 'leave' }), txt('Tap again to leave your Wing')));

  // ---------- the overview ----------
  function overview(m) {
    const words = text('span', ''), b = $('.wo-banner'); words.append(text('wo-name', m.name), text('wo-sub', [`[${longTag(m.team, m.tag)}]`, m.since ? txt('since {day}', { day: new Date(m.since).toLocaleDateString(language() === 'en' ? [] : language(), { day: 'numeric', month: 'long', year: 'numeric' }) }) : ''].filter(Boolean).join(' · ')));
    b.style.setProperty('--w', crestColour(m.crest.a)); b.replaceChildren(crestCanvas(m.crest, 72), words);
    const tile = (ic, n, word, go, title = word) => { const t = doc.createElement(go ? 'button' : 'div'); t.className = 'wo-tile'; t.title = title; if (go) { t.type = 'button'; t.addEventListener('click', go); } t.append(icon(ic), text('n', n), text('w', word)); return t; };
    $('.wo-tiles').replaceChildren(
      tile('people', `${m.n}/${WING.maxMembers}`, txt('Members'), () => show('mine')), tile('online', `${m.online ?? 1}`, txt('Online now')), tile('power', short(m.power ?? 0), txt('Power'), null, txt('Everybody\'s ship level and structures, and the ships of who plays now')),
      tile('crown', m.place ? `#${m.place}` : '–', txt('This week'), () => show('team'), txt('Your Wing\'s place in your team by this week\'s points')), tile('ore', short(m.bank ?? 0), txt('Wing bank'), () => show('mine')),
      tile('hall', m.building ? wait((m.building.at - Date.now()) / 1000, { tight: true, seconds: false }) : m.hall ? ['', 'I', 'II', 'III', 'IV'][m.tier] || 'I' : '–', txt('Hall'), () => onHall(state.mine)));
    const head = (w, k) => { const h = doc.createElement('div'); h.className = 'wo-head'; h.append(text('', w), ...(k ? [k] : [])); return h; }, none = (w) => { const p = doc.createElement('p'); p.className = 'nt-none'; p.textContent = w; return p; };
    const rows = notices.rows(2), next = events.find((e) => e.kind !== 'rank'), ev = [];
    if (next) {
      const r = row('nt'), mid = doc.createElement('div'), small = doc.createElement('small'), name = doc.createElement('b'); mid.className = 'nt-mid'; name.textContent = next.kind === 'wing' ? next.title : inLang(next.title); small.textContent = [when(next.at), next.weekly ? txt('every week') : ''].filter(Boolean).join(' · '); mid.append(name, small);
      const keys = doc.createElement('div'); keys.className = 'nt-keys'; keys.append(wordKey('ok', next.mine === 'yes' ? txt('You come') : txt('I come'), txt('Say yes to it'), () => (next.mine === 'yes' ? onEvents() : ask({ t: 'calendar', do: 'answer', id: next.id, a: 'yes' })), `wo-come${next.mine === 'yes' ? '' : ' main'}`));
      r.append(icon('date'), mid, keys); ev.push(r);
    }
    const wants = []; if (m.apps?.length) { const r = row('app wo-wants'); r.append(icon('help'), text('nm', txt('Waiting to join: {n}', { n: m.apps.length })), wordKey('people', txt('Show'), txt('See who wants to join'), () => show('mine'), 'main')); wants.push(r); }
    $('.wo-right').replaceChildren(...wants, head(txt('Notices'), notices.leads ? wordKey('plus', txt('New'), txt('Write to your whole Wing, once or again and again'), () => { show('news'); notices.form(true); }, 'wo-new') : null), ...(rows.length ? rows : [none(txt('No notices yet.'))]),
      head(txt('Next'), wordKey('date', txt('Events'), txt('All events'), () => onEvents(), 'wo-events')), ...(ev.length ? ev : [none(txt('No event planned.'))]));
  }

  // ---------- filling the page from the state ----------
  function fill() {
    const m = state.mine;
    // the top: your Wing's crest, tag and name, level; with none: the Wing icon
    const top = $('.wg-crest'); top.replaceChildren(icon('wing')); dotIcons(top);   // the Wing disc's own icon (Phex: "same icon + text title")
    $('.wg-name').textContent = m ? txt('Wing · [{tag}] {name}', { tag: longTag(m.team, m.tag), name: m.name }) : txt('Wings');   // a title on every page (Phex: "if i see a title per opened menu")
    $('.wg-lv').innerHTML = m ? `<span class="k">LV</span>${m.level}` : '';
    for (const k of ['over', 'mine', 'news']) el.querySelector(`[data-tab="${k}"]`).hidden = !m;
    el.querySelector('[data-tab="news"] b').textContent = notices.count || ''; el.querySelector('[data-tab="edit"] span').textContent = m ? txt('Name') : txt('Found');
    el.querySelector('[data-tab="mine"] b').textContent = m ? `${m.n}` : '';
    el.querySelector('[data-tab="team"] b').textContent = `${state.list.length}`;
    if (!m && ['over', 'mine', 'news'].includes(tab)) { show('team'); return; }
    if (m) {
      overview(m);
      const next = levelAt(m.level + 1);
      $('.wg-sum').innerHTML = '';
      $('.wg-sum').append(icon('people'), text('n', `${m.n}/${WING.maxMembers}`), icon('upgrade'), text('n', m.level >= 10 ? `${m.points}` : `${m.points}/${next}`), ...(m.tier ? [text('k', ['', 'I', 'II', 'III', 'IV'][m.tier])] : []));
      // the Wing bank (step 3b): its ore, + to give 100 of yours; a hall being built and how long it still takes
      const bank = $('.wg-bank'), ore = text('n', `${m.bank ?? 0}`); ore.style.color = RES_COLOUR.ore;
      bank.replaceChildren(icon('ore'), ore);
      if (onGive) bank.append(key('ore', txt('Give 100 ore of yours to the Wing bank'), () => onGive(100), 'wg-give'));
      if (m.building) { bank.append(icon('build'), text('n', wait((m.building.at - Date.now()) / 1000, { tight: true, seconds: false }))); }
      bank.title = txt('Wing bank: {bank} ore{more}', { bank: m.bank ?? 0, more: m.building ? txt(', the hall is being built') : '' });
      dotIcons(bank);
      const apps = $('.wg-apps'); apps.replaceChildren(...(m.apps ?? []).map((a) => {
        const r = row('app'); r.append(icon('help'), text('nm', a.name), key('ok', txt('Take {name} in', { name: a.name }), () => send({ do: 'accept', who: a.who }), 'main'), key('nope', txt('Not {name}', { name: a.name }), () => send({ do: 'decline', who: a.who }))); return r;
      }));
      const lead = m.role === 'founder', stew = m.role === 'steward';
      $('.wg-members').replaceChildren(...m.members.map((x) => {
        const r = row(`mem${x.me ? ' me' : ''}`);
        r.append(ROLE_ICON[x.role] ? icon(ROLE_ICON[x.role]) : text('ri', ''), ...(x.cmd ? [face(x)] : []), x.me ? text('nm', `${x.name} (you)`) : person(x));
        r.title = ROLE_WORD[x.role];
        if (!x.me && lead) r.append(key('shield', x.role === 'steward' ? txt('{name}: no longer a steward', { name: x.name }) : txt('{name}: steward', { name: x.name }), () => send({ do: 'steward', who: x.who, on: x.role !== 'steward' }), x.role === 'steward' ? 'main' : ''));
        if (!x.me && (lead || (stew && x.role === 'member'))) r.append(key('takedown', txt('{name} out of the Wing. Tap twice', { name: x.name }), twice(`kick:${x.who}`, () => send({ do: 'kick', who: x.who }), txt('Tap again: {name} leaves the Wing', { name: x.name })), `danger${armed === `kick:${x.who}` ? ' on' : ''}`));
        return r;
      }));
      $('.wg-leave').classList.toggle('on', armed === 'leave');
    }
    // your team's Wings
    $('.wg-none').hidden = state.list.length > 0;
    $('.wg-list').replaceChildren(...state.list.map((w) => {
      const r = row(`wing${m?.id === w.id || (!m && w.npc === 'fledglings') ? ' me' : ''}`);
      const both = text('both', ''); both.append(tagText(w), text('nm', w.npc ? txt(w.name) : w.name)); both.title = w.name;   // the name under the tag where it is narrow
      if (w.npc) {   // the game's own two: nobody asks to join them, nobody reports them
        const about = NPC_ABOUT[w.npc]; r.classList.add('npc'); r.title = both.title = about; both.append(text('ab', about));
        r.append(crestCanvas(w.crest, 30), both, icon(w.npc === 'guard' ? 'shield' : 'people'), text('n', `${w.n}`));
        return r;
      }
      r.append(crestCanvas(w.crest, 30), both, icon('people'), text('n', `${w.n}`), text('k', 'LV'), text('n', `${w.level}`));
      if (!m) {
        r.classList.add('ask');
        const waits = state.applied.includes(w.id);
        r.append(waits ? key('wait', txt('Waiting: tap to take it back'), () => send({ do: 'unapply', id: w.id })) : key('send', txt('Ask to join [{tag}]', { tag: longTag(w.team, w.tag) }), () => send({ do: 'apply', id: w.id }), 'main'));
      }
      if (m?.id !== w.id && partner?.can(w.tag)) { const is = partner.is(w.tag), b = key('partner', is ? txt('[{tag}] is your partner Wing. Tap to unpin it', { tag: longTag(w.team, w.tag) }) : txt('Pin [{tag}] as your partner Wing', { tag: longTag(w.team, w.tag) }), () => { partner.toggle(w.tag); fill(); }, `wg-star${is ? ' on' : ''}`); b.setAttribute('aria-pressed', String(is)); r.append(b); }
      if (m?.id !== w.id) r.append(key('alert', txt('Report the name of [{tag}]. Tap twice', { tag: longTag(w.team, w.tag) }), twice(`rep:${w.id}`, () => send({ do: 'report', id: w.id }), txt('Tap again to report [{tag}]\'s name', { tag: longTag(w.team, w.tag) })), armed === `rep:${w.id}` ? 'danger on' : ''));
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
      const had = !!state.mine, gone = had && !s.mine, who = (x) => `${x?.id ?? ''} ${x?.role ?? ''}`, other = who(state.mine) !== who(s.mine);   // another Wing or another rank: other notices and events
      state = { mine: s.mine ?? null, list: s.list ?? [], applied: s.applied ?? [] };
      armed = null; if (open && other) { ask({ t: 'notices' }); ask({ t: 'calendar' }); }
      if (open && (had !== !!state.mine || gone)) { draft = null; show(state.mine ? 'over' : 'team'); return; }
      if (open && tab === 'edit' && state.mine) startDraft();
      if (open) fill();
    },
    notices(m) { if (m.kept === false) return; notices.take(m); if (open) fill(); },
    calendar(m) { if (m.kept === false) return; events = m.list ?? []; if (open) fill(); },
    open() { open = true; el.hidden = false; doc.body.dataset.wings = ''; armed = null; show(state.mine ? 'over' : 'team'); send(null); ask({ t: 'notices' }); ask({ t: 'calendar' }); },
    close() { open = false; el.hidden = true; delete doc.body.dataset.wings; },
    place(box) { const s = $('.wg-in').style; s.left = `${box.left}px`; s.top = `${box.top}px`; s.right = `${box.right}px`; s.bottom = `${box.bottom}px`; },
  };
  return api;
}
