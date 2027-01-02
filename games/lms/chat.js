// Last Man Standing: the chat. One line that always shows the last message
// (Phex: "the chat window should be a one line (last message) visible and
// expandable"); a tap opens the panel from the left, its channels down the side
// (Phex, on the game their players know: "and thats the chat system"; docs/lms/hud.md,
// "The chat"). Two channels: Team, what your team
// writes (the server sends it to your team alone) and what happens to your team,
// and Everyone (`match`): what every human in the match writes, nothing else (online only). A third, Wing, while you are in a
// Wing (docs/lms/wings.md): your Wing's people, wherever they are in the galaxy. A person's Wing tag goes before
// their name ([SKYT] Ann).
//
//   const chat = createChat({ box, bar, onSend, onLook, codes, nameOf, onPlace, onWho, dress });   box: the panel, bar: the line, onLook(x, y): a line's 🎯
//                                 coordinates in a text (places.js, docs/lms/coordinates.md) become a pill to tap: codes(): the
//                                 galaxy's sector numbers or null, nameOf(sys): a system's name or '', onPlace({ sys, x, y }): the tap
//                                 a name of another person is tapped for more about them: onWho(who, name), who: their public id
//                                 dress(node, text, pills, shown): another person's words, to be translated (translate.js)
//   chat.game(g, me, online)      a new game, or another seat in it; another game empties both tabs
//   chat.read()                   every frame, before the view empties g.events
//   chat.message({ pid, name, text, to, tag, team, me, tester })   chat.news(text, team)   online: something about a person;
//                                 tester: the tester badge before the name (docs/lms/testers.md); tag: the Wing tag (docs/lms/wings.md)
//   chat.wing(on)                 show or hide the Wing tab
//   chat.toggle()
//   chat.put(text)                open, with text added to what is being written (a place from the map)
//
// The text field is at the bottom, the newest line right above it (Phex: "put
// the textfield to enter and send at the bottom"); while a phone's keyboard
// covers it, the panel moves up. Names and texts come from other people: they only
// ever go in as text.

import { nameOf } from './commander.js';
import { titleOf } from './jobs.js';
import { PIECES, PLACES } from './fittings.js';
import { RANKS } from './ranks.js';
import { insets } from './hud.js';
import { longTag } from './wings.js';
import { guardName } from './guard.js';
import { TEAMS, BONUS_KINDS, FLAGS, MONSTERS, RULES } from './rules.js';
import { dotIcon, dotIcons } from '../../ui/icons.js';
import { iconText } from './words.js';
import { STRUCT } from './build.js';
import { MARK_EVENTS } from './marks.js';
import { startsAt } from './marks-view.js';
import { findPlaces, longText, shortText, xyText } from './places.js';
import { clock, t as txt, tn as txn, lower } from '../../ui/text.js';

const YOU = txt('You');

// events that happen somewhere: their line gets a 🎯 that looks there (Phex: "icons for coordinates
// to click in each line (having a location)")
const PLACED = new Set(['guardHelp', 'mark', 'rallyAttack', 'msDown', 'beaten', 'help', 'pickup', 'monsterDown', 'jobHere', 'monsterBack', 'monsterBeat', 'whole', 'pirates', 'pirateDown', 'monsterFight', 'haulerLost', 'structLost', 'fellApart', 'built', 'mending', 'takenDown']);

const STRIP = 300;      // px: a page this short on its side has the keyboard up
const KEEP = 80;        // lines a tab keeps
const HOLD_MS = 8000;   // a teammate's message stays on the line this long before an event takes it

// a flag a teammate planted (marks.js)
const markLine = (who, e) => (e.kind === 'event' ? txt(':fl-event: {who} planted a flag: {name}, {time}', { who, name: MARK_EVENTS[e.what].name(), time: startsAt(e.at) })
  : e.kind === 'rally' ? txt(':fl-rally: {who} planted a rally flag. Tap it to join', { who }) : e.kind === 'tp' ? txt(':fl-tp: {who}: teleport here, place {n}', { who, n: e.n }) : e.kind === 'prime' ? txt(':fl-prime: {who} marked the primary target', { who }) : txt(':fl-defend: {who}: defend this', { who }));

const rankedName = (key) => PLACES[key]?.name ?? FLAGS[key]?.name ?? nameOf(key);   // a ship type, your mothership, a flagship or somebody of the crew
// What an event is called in the chat; null: not worth a line. [text, team of the dot]
export function eventLine(g, me, e) {
  const who = (pid) => (pid === me ? txt('You') : g.P(pid).name), mine = e.pid === me, team = g.P(me).team;
  const fleet = (fid) => txt('fleet {n}', { n: g.F(fid).idx + 1 });
  switch (e.type) {
    case 'begin': return [txt('The match begins')];
    case 'msDown': return [mine ? txt('Your mothership is destroyed by {name}', { name: g.P(e.by).name }) : txt('{who} destroyed {name}\'s mothership', { who: who(e.by), name: g.P(e.pid).name }), e.team];
    case 'guardHelp': return e.team === g.P(me).team ? [e.pid === me ? txt('{name} comes to help your miners', { name: guardName(e) }) : txt('{name} comes to help {who}\'s miners', { name: guardName(e), who: g.P(e.pid).name }), e.team] : null;
    case 'monsterFight': return e.guard && mine ? [txt('The {name} guards its planet: your {fleet} has to fight it', { name: MONSTERS[g.M(e.mid).kind].name, fleet: fleet(e.fid) }), g.P(me).team] : null;
    case 'beaten': return mine ? [e.ships ? txt('Your {fleet} is beaten: home with {ships} ships', { fleet: fleet(e.fid), ships: e.ships }) : txt('Your {fleet} is destroyed. New ships join it at your mothership', { fleet: fleet(e.fid) }), e.team] : null;
    case 'shieldDown': return mine ? [e.why === 'time' ? txt('Your shield has run out') : e.why === 'broken' ? txt('Your shield was broken') : txt('Your shield is down: you attacked'), e.team] : null;
    case 'help': return e.team === team && !mine ? [(e.kind === 'defend' ? txt('{who} asks for help: defend them', { who: who(e.from) }) : txt('{who} asks for help: attack with them', { who: who(e.from) })), e.team] : null;
    case 'mark': return e.team === team && !mine && e.by !== me ? [markLine(who(e.by), e), e.team] : null;
    case 'rallyAttack': return e.team === team ? [txt(':fl-rally: {who} ordered the rally\'s attack', { who: who(e.by) }), e.team] : null;
    case 'helpAnswer': return e.to === me ? [txn(e.n, '{who} sends you {n} fleet', '{who} sends you {n} fleets', { who: who(e.pid) }), team] : null;
    case 'ships': return mine ? [txt('{n} new ships in your reserve', { n: e.n }), e.team] : null;
    case 'pickup': {
      const kind = BONUS_KINDS[e.kind];
      if (e.teamBonus && e.team === team) return [(e.kind === 'ships' ? txt('{who} got {teamShips} ships for the whole team', { who: who(e.pid), teamShips: RULES.teamShips }) : txt('{who} got {name} for the whole team', { who: who(e.pid), name: kind.name })), e.team];
      return mine ? [txt('Your {fleet} got {name}', { fleet: fleet(e.fid), name: kind.name }), e.team] : null;
    }
    case 'monsterDown':
      if (e.who) {   // chill: a treasure for everyone who fought it
        const n = e.who.length - (e.who.includes(me) ? 1 : 0), others = n ? txn(n, ' and {n} other', ' and {n} others') : '';
        return e.who.includes(me) ? [txt('You{others} beat the {name}: a treasure for your collection', { others, name: MONSTERS[e.kind].name }), team]
          : [txt('{n} beat the {name} and share its treasure', { n: e.who.length, name: MONSTERS[e.kind].name }), e.team];
      }
      return [txt('{who} beat the {name}: +{pts} points', { who: who(e.pid), name: MONSTERS[e.kind].name, pts: e.pts }), e.team];
    case 'seatIn': return e.pid === me ? null : [txt('{name} is here', { name: g.P(e.pid).name }), e.team];
    case 'seatOut': return [txt('{name} left', { name: g.P(e.pid).name }), e.team];
    case 'jobHere': return [txt('{who} called a monster here: {title}', { who: who(e.pid), title: titleOf(e) }), e.team];
    case 'monsterBack': return [txt('The {name} is back', { name: MONSTERS[e.kind].name })];
    case 'monsterBeat': return mine ? [txt('Your {fleet} lost to the {name} and comes back whole at home', { fleet: fleet(e.fid), name: MONSTERS[g.M(e.mid).kind].name }), team] : null;
    case 'whole': return mine ? [txn(e.n, 'Your {fleet} is whole again: {n} ship back', 'Your {fleet} is whole again: {n} ships back', { fleet: fleet(e.fid) }), e.team] : null;
    case 'pirates': return [txt('Pirates! {n} coming in from the edge', { n: e.n })];
    case 'pirateDown': return e.pid === me ? [txt('You beat a pirate: +{loot} ore', { loot: e.loot }), team] : null;
    case 'haulerLost': return e.team === team ? [(mine ? (e.kind === 'convoy' ? txt('Pirates destroyed your convoy and its load') : txt('Pirates destroyed your drone and its load')) : (e.kind === 'convoy' ? txt('Pirates destroyed {name}\'s convoy and its load', { name: g.P(e.pid).name }) : txt('Pirates destroyed {name}\'s drone and its load', { name: g.P(e.pid).name }))), e.team] : null;
    case 'structLost': return e.team === team ? [(mine ? txt('Pirates destroyed your {name}', { name: lower(STRUCT[e.kind].name) }) : txt('Pirates destroyed {name}\'s {name2}', { name: g.P(e.pid).name, name2: lower(STRUCT[e.kind].name) })), e.team] : null;
    case 'fellApart': return e.team === team ? [(mine ? txt('Your {name} fell apart: nobody repaired it', { name: lower(STRUCT[e.kind].name) }) : txt('{name}\'s {name2} fell apart: nobody repaired it', { name: g.P(e.pid).name, name2: lower(STRUCT[e.kind].name) })), e.team] : null;
    case 'built': return e.team === team ? [(mine ? txt('Your {name} stands', { name: lower(STRUCT[e.kind].name) }) : txt('{name}\'s {name2} stands', { name: g.P(e.pid).name, name2: lower(STRUCT[e.kind].name) })), e.team] : null;
    case 'mending': if (e.far) return null;
      if (e.took != null && e.team === team) return [mine ? txt(':repair: You saved the {name}: it is yours now', { name: lower(STRUCT[e.kind].name) }) : e.took === me ? txt(':repair: {who} saved your {name}: it is theirs now', { who: who(e.pid), name: lower(STRUCT[e.kind].name) }) : txt(':repair: {who} saved a {name}: it is theirs now', { who: who(e.pid), name: lower(STRUCT[e.kind].name) }), e.team];
      return e.team === team ? [(mine ? txt(':repair: {who} are mending the {name}: {list}', { who: who(e.pid), name: lower(STRUCT[e.kind].name), list: Object.entries(e.cost).map(([k, n]) => `${n} ${txt(k)}`).join(', ') }) : txt(':repair: {who} is mending the {name}: {list}', { who: who(e.pid), name: lower(STRUCT[e.kind].name), list: Object.entries(e.cost).map(([k, n]) => `${n} ${txt(k)}`).join(', ') })), e.team] : null;
    case 'networkLost': return e.team === team ? [txt(':monster: The guard woke first: {who} lost the suppression network site, half back to the team bank', { who: who(e.pid) }), e.team] : null;
    case 'networkDark': return e.team === team ? [txt(':energy: A suppression network went dark: no team energy left, its guard wakes in 30 s'), e.team] : null;
    case 'upgrading': return e.team === team ? [(mine ? txt(':upgrade: {who} are raising the {name} to level {lv}: {list}', { who: who(e.pid), name: lower(STRUCT[e.kind].name), lv: e.lv, list: Object.entries(e.cost).map(([k, n]) => `${n} ${txt(k)}`).join(', ') }) : txt(':upgrade: {who} is raising the {name} to level {lv}: {list}', { who: who(e.pid), name: lower(STRUCT[e.kind].name), lv: e.lv, list: Object.entries(e.cost).map(([k, n]) => `${n} ${txt(k)}`).join(', ') })), e.team] : null;
    case 'upgraded': return e.team === team ? [(mine ? txt(':upgrade: Your {name} is level {lv}', { name: lower(STRUCT[e.kind].name), lv: e.lv }) : txt(':upgrade: {name}\'s {name2} is level {lv}', { name: g.P(e.pid).name, name2: lower(STRUCT[e.kind].name), lv: e.lv })), e.team] : null;
    case 'takenDown': return e.team === team ? [(mine ? txt(':takedown: {who} took down your {name}: {list}', { who: who(e.pid), name: lower(STRUCT[e.kind].name), list: Object.entries(e.back).map(([k, n]) => `+${n} ${txt(k)}`).join(', ') }) : txt(':takedown: {who} took down a {name}: {list}', { who: who(e.pid), name: lower(STRUCT[e.kind].name), list: Object.entries(e.back).map(([k, n]) => `+${n} ${txt(k)}`).join(', ') })), e.team] : null;
    // your command crew (staff.js): only yours
    case 'docked': return mine ? [txt(':docked: Your mothership is docked: commander, seats and gear can change'), team] : null;
    case 'dockStop': return mine ? [txt(':docked: Docking stopped: there is a fight near you'), team] : null;
    case 'crewJoins': return mine ? [txt(':people: {name} is ready for your command crew', { name: nameOf(e.who) }), team] : null;
    case 'crewUp': return mine ? [txt(':upgrade: {name} is level {n}', { name: nameOf(e.who), n: e.level }), team] : null;
    case 'promoted': return mine ? [txt(':upgrade: {name} is promoted: {rank}', { name: rankedName(e.key), rank: RANKS[e.rank].name }), team] : null;
    case 'pieceFound': return mine ? [e.again ? txt(':parts: {name} found again: one level more', { name: PIECES[e.id].name }) : txt(':parts: Found for your gear: {name}', { name: PIECES[e.id].name }), team] : null;
    case 'beamed': return mine ? [txt(':teleport: Failsafe: your {fleet} is beamed home', { fleet: fleet(e.fid) }), team] : null;
    case 'over': return [txt('{name} wins', { name: TEAMS[e.winner].name }), e.winner];
    default: return null;
  }
}

// is an event about your team (the rest of the game is left out of the chat)
export function teamEvent(g, me, e) {
  const team = g.P(me).team;
  switch (e.type) {
    case 'begin': case 'over': case 'monsterBack': return false;
    case 'msDown': return e.team === team || g.P(e.by)?.team === team;
    case 'monsterDown': return e.who ? true : e.team === team;
    case 'seatIn': case 'seatOut': return g.mode === 'chill' && !g.P(e.pid)?.merc;   // a merc's seat comes and goes without a line
    default: return true;   // eventLine keeps only yours and your team's of the rest
  }
}

export function createChat({ box, bar, onSend, onLook, codes = () => null, nameOf = () => '', onPlace = () => {}, onWho = () => {}, dress = () => {} }) {
  const TABS = ['team', 'match', 'wing'];
  const tabs = Object.fromEntries(TABS.map((k) => [k, box.querySelector(`[data-chat="${k}"]`)]));
  const lists = Object.fromEntries(TABS.map((k) => [k, box.querySelector(`.lines.${k}`)]));
  // the newest line stays in view when the list gets shorter (the keyboard; Phex: "had to scroll manually"), unless
  // you scrolled further up yourself
  const atEnd = (l) => l.scrollHeight - l.scrollTop - l.clientHeight < 30, toEnd = (l) => { l.scrollTop = l.scrollHeight; };
  const stick = new Map(), fits = new ResizeObserver((es) => { for (const { target: l } of es) if (stick.get(l) !== false) toEnd(l); });
  for (const l of Object.values(lists)) { l.addEventListener('scroll', () => { if (l.clientHeight) stick.set(l, atEnd(l)); }); fits.observe(l); }
  const title = box.querySelector('.title'), count = { team: 0, match: 0, wing: 0 };   // what people wrote in a channel you do not look at
  const counts = () => { for (const k of TABS) { const t = count[k] ? String(Math.min(99, count[k])) : '', b = tabs[k].querySelector('b'); if (b.textContent !== t) b.textContent = t; } };
  const form = box.querySelector('form'), input = box.querySelector('input');
  let g = null, me = 0, online = null, tab = 'team';
  let holdUntil = 0, barTab = null;   // barTab: the tab of the message on the line

  // shut, the chat shows its last two lines: the dot and the message, and a light while a teammate's is unread
  // (Phex: "maybe always show 2 lines in collapsed. either last 2 or 1 + actual typed")
  function onBar(where, row, said) {
    const now = performance.now();
    if (!said && now < holdUntil) return;
    holdUntil = said ? now + HOLD_MS : 0;
    barTab = where;
    const r = document.createElement('div'); r.className = 'bl'; r.row = row; barFill(r);
    const prev = bar.querySelector('.bl:last-child');
    bar.replaceChildren(...(prev ? [prev, r] : [r]));
  }
  function barFill(r) {
    r.replaceChildren(...[...r.row.children].slice(1).filter((n) => !n.classList.contains('loc')).map((n) => n.cloneNode(true)));
    for (const b of r.querySelectorAll('.tr')) b.remove();
    // one line has no room: only the numbers, and the tap opens the chat like the rest of it
    for (const b of r.querySelectorAll('.at')) { const s = document.createElement('span'); s.className = 'at'; s.textContent = b.dataset.short; b.replaceWith(s); }
    for (const b of r.querySelectorAll('.who')) { const s = document.createElement('b'); s.append(...b.childNodes); b.replaceWith(s); }
    dotIcons(r);
  }
  // the coordinates in a text turn into pills; a name already written before its number is not said twice
  function pills(root) {
    const nodes = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) nodes.push(walk.currentNode);
    for (const n of nodes) {
      const text = n.data, found = findPlaces(text, codes()); if (!found.length) continue;
      const parts = []; let from = 0;
      for (const p of found) {
        const before = text.slice(from, p.i), name = p.sys === null ? '' : nameOf(p.sys);
        const spot = { code: p.code, x: p.x ?? undefined, y: p.y ?? undefined };
        const b = document.createElement('button'); b.type = 'button'; b.className = 'at'; b.title = txt('Go there');
        b.textContent = longText({ ...spot, name: before.trimEnd().endsWith(name) ? '' : name }); b.dataset.short = shortText(spot);
        b.addEventListener('click', () => onPlace({ sys: p.sys, x: p.x, y: p.y }));
        parts.push(before, b); from = p.i + p.len;
      }
      n.replaceWith(...parts, text.slice(from));
    }
  }
  function line(where, text, team, name, at0, tester = false, who = null) {   // name: a person said it; tester: wears the badge
    const row = document.createElement('div');
    const at = document.createElement('i'), dot = document.createElement('span'), body = document.createElement('span');
    const s = Math.floor(g.T);
    at.textContent = clock(s, { hours: false });
    dot.className = 'pt-mood'; dot.style.color = TEAMS[team]?.color ?? 'var(--ink-muted)';
    if (name) { const b = document.createElement(who ? 'button' : 'b'); if (who) { b.type = 'button'; b.className = 'who'; b.title = txt('Friend, block, report'); b.addEventListener('click', () => onWho(who, name.replace(/^\[[^\]]*\] /, ''))); } if (tester) { const i = document.createElement('i'); i.className = 'ti tester'; i.dataset.ic = 'tester'; i.title = txt('Tester'); b.append(i); dotIcons(b); } const co = document.createElement('span'); co.className = 'co'; co.textContent = ': '; b.append(name, co); body.append(b); }
    const words = document.createElement('template');
    if (name) words.content.append(text);   // what people type stays as typed
    else words.innerHTML = iconText(text);   // the game's own lines: icons, resources in colour
    pills(words.content);
    if (name) {   // a person's line: who and when over a bubble, their first letter in a tile of their team's colour
      const tx = document.createElement('span'); tx.className = 'tx'; tx.append(words.content); body.append(tx);
      row.className = name === YOU ? 'msg mine' : 'msg'; dot.dataset.ini = [...name.replace(/^\[[^\]]*\] /, '')][0]?.toUpperCase() ?? '';
    } else { body.append(words.content); dotIcons(body); }
    row.append(at, dot, body);
    if (at0 && Number.isFinite(at0.x) && Number.isFinite(at0.y)) {
      const look = document.createElement('button');
      look.className = 'loc'; look.title = txt('Look there');
      look.addEventListener('click', () => onLook?.(at0.x, at0.y));
      const num = document.createElement('span'); num.textContent = xyText(at0.x, at0.y); look.append(num);
      row.append(look); dotIcon(look, 'target');
    }
    const l = lists[where], low = atEnd(l);   // reading further up: stay there
    l.append(row);
    while (l.children.length > KEEP) l.firstElementChild.remove();
    if (low) toEnd(l);
    onBar(where, row, !!name);
    if (name && name !== YOU) dress(row.querySelector('.tx'), text, pills, () => { if (low || stick.get(l) !== false) toEnd(l); for (const r of bar.querySelectorAll('.bl')) if (r.row === row) barFill(r); });
  }
  function show(id) {
    tab = id;
    for (const k of TABS) { tabs[k].classList.toggle('on', k === id); tabs[k].setAttribute('aria-selected', String(k === id)); lists[k].hidden = k !== id; }
    count[id] = 0; counts(); title.textContent = id === 'team' ? txt('Your team') : id === 'wing' ? txt('Your Wing') : txt('Everyone');
    input.placeholder = id === 'team' ? txt('To your team') : id === 'wing' ? txt('To your Wing') : txt('To everyone in the match');
    input.setAttribute('aria-label', id === 'team' ? txt('Message to your team') : id === 'wing' ? txt('Message to your Wing') : txt('Message to everyone in the match'));
    stick.set(lists[id], true); toEnd(lists[id]);
    if (id === 'team' && !box.hidden) bar.classList.remove('new');
  }
  for (const k of TABS) tabs[k].addEventListener('click', () => show(k));
  // up by what the keyboard covers
  // On a phone on its side the keyboard leaves a strip of the screen: there the chat fills that strip, over the
  // rest of the HUD, its text field at the strip's bottom (Phex: "using the chat window is still pretty instable",
  // then "actually the open chat window can overlay things and be larger"). A browser lays the keyboard over the page
  // (visualViewport gets shorter); the app makes the whole page shorter instead, down to a strip no phone on its side
  // has without a keyboard (Phex: "the line to enter is hidden beneath the keyboard")
  function lift() {
    const v = window.visualViewport, focused = document.activeElement === input && !box.hidden;
    const under = v && focused ? innerHeight - v.height - v.offsetTop : 0, typing = focused && innerWidth > innerHeight && (under > 1 || innerHeight < STRIP);
    const was = box.classList.contains('typing');
    box.classList.toggle('typing', typing);
    if (typing) {
      const e = insets(); box.style.left = e.left + 'px'; box.style.width = Math.min(innerWidth - e.left - e.right, 760) + 'px'; box.style.bottom = '8px';
      box.style.height = Math.max(120, Math.round((v?.height ?? innerHeight) - 12)) + 'px';
    } else if (was) { box.style.height = ''; if (!box.hidden) place(); }
    const panel = !typing && !box.classList.contains('draft');   // upright the panel gets shorter by what the keyboard covers
    if (panel) { box.style.top = under > 1 ? `${Math.round(v.offsetTop)}px` : ''; box.style.bottom = under > 1 ? `${Math.round(under)}px` : ''; }
    box.style.transform = under > 1 && !panel ? `translateY(${-Math.round(under)}px)` : '';
  }
  for (const e of ['focus', 'blur']) input.addEventListener(e, lift);
  for (const e of ['resize', 'scroll']) window.visualViewport?.addEventListener(e, lift);
  addEventListener('resize', lift);
  // a touch anywhere else closes the open chat (Phex: "in game text view should collapse as soon as one clicks /
  // touches elsewhere"); the touch still does what it does there (the map, a button)
  document.addEventListener('pointerdown', (e) => {
    if (box.hidden || box.contains(e.target) || bar.contains(e.target)) return;
    if (!box.classList.contains('draft')) api.toggle(false);
  }, true);
  // closed with a text not sent yet: the chat keeps the text and Send, with one line of the chat over it (Phex: "when i
  // enter a text and decide to not send it yet, it shall be shown with the send button + 1 line of actual chat"); a tap
  // on that line or the tabs opens it whole again
  box.addEventListener('click', (e) => { if (box.classList.contains('draft') && !form.contains(e.target) && !e.target.closest('.bar, #chatClose')) api.toggle(true); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (text && onSend(text, tab)) { input.value = ''; if (box.classList.contains('draft')) api.toggle(false); }
  });

  // open it is the panel at the left edge (hud.css); with a text not sent yet it stands where the chat line was, as wide
  function place() {
    const was = bar.hidden; bar.hidden = false; const r = bar.getBoundingClientRect(); bar.hidden = was;
    box.style.left = box.style.width = box.style.bottom = box.style.top = '';
    if (!r.width || !box.classList.contains('draft')) return;
    box.style.left = r.left + 'px'; box.style.width = r.width + 'px';
    box.style.bottom = Math.max(0, innerHeight - r.bottom) + 'px';
  }
  addEventListener('resize', () => { if (box.classList.contains('draft')) place(); });   // the open panel is lift's: it may end at the keyboard
  form.addEventListener('input', () => { if (!input.value.trim() && box.classList.contains('draft')) api.toggle(false); });
  const api = {
    pills,   // also for the mail (people-view.js): the coordinates in what is under a node become pills
    get tab() { return tab; },
    show,
    game(game, pid, net) {
      if (game !== g) { for (const l of Object.values(lists)) l.replaceChildren(); bar.textContent = txt('Chat'); bar.classList.remove('new'); holdUntil = 0; barTab = null; for (const k of TABS) count[k] = 0; counts(); }
      g = game; me = pid;
      if (net !== online) { online = net; tabs.match.hidden = !net; if (!net) tabs.wing.hidden = true; show('team'); }   // offline nobody else is in the match
    },
    // Phex: Match is "just human chat": what happens goes in Team, and only what is about your team
    read() { for (const e of g.events) { const l = teamEvent(g, me, e) && eventLine(g, me, e); if (l) line('team', l[0], l[1], null, PLACED.has(e.type) ? e : null); } },
    news(text, team) { line('team', text, team); },
    // to: 'match' (Phex: "event chat is meant to be match chat. all humans in that match can talk there")
    // and its Match tab holds nothing else (Phex: "no events there. just human chat"); else your team's tab
    message({ pid, name, text, to, tag, team, me: mine, tester = false, who = null }) {
      const where = to === 'match' ? 'match' : to === 'wing' ? 'wing' : 'team', you = to === 'wing' ? !!mine : pid === me;
      const side = team ?? g.P(pid)?.team ?? g.P(me).team;
      line(where, text, side, you ? YOU : tag ? `[${longTag(side, tag)}] ${name}` : name, null, !!tester, you ? null : who);
      if (you || (!box.hidden && tab === where)) return;
      bar.classList.add('new'); count[where]++; counts();
    },
    wing(on) { if (tabs.wing.hidden === !on) return; tabs.wing.hidden = !on; if (!on && tab === 'wing') show('team'); },
    toggle(on = box.hidden) {
      const draft = !on && !!input.value.trim();
      box.classList.toggle('draft', draft); place();
      box.hidden = !on && !draft; bar.hidden = on || draft;
      if (on) show(barTab ?? tab);
      else input.blur();
    },
    put(text) {
      if (box.hidden || box.classList.contains('draft')) api.toggle(true);
      const was = input.value.trimEnd(), all = was ? `${was} ${text}` : text;
      if (all.length > input.maxLength) return false;
      input.value = all; return true;
    },
  };
  return api;
}
