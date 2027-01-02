// Last Man Standing: the Gear and Crew tabs of your profile (docs/lms/crew-gear.md): your nine places with their three spots, the bridge with
// the commander and the seats, everybody's trees and their two own skills. What may be done the rules say (staff.js); this only asks.
// Phex: "the unique skills dont look like a selection" (so: this one or that one), "i like the soft fill" (a card in its rank's colour).
//
//   const sv = createStaffView({ kit, state, ask, talk, docks, redraw, up })
//     kit        the window's { tag, icon, key, wordKey } (ui/window.js)      state()   the player (rules.js), or null outside Chill
//     ask(m)     the command crew, answers { ok, why }                   talk(who) they say a line
//     docks()    { sid } of a station to dock at here, or null           redraw()  the page is to be drawn again       up()  held upright?
// Gear has two pages: ships and rooms, and the five flagships (flagships.js).
//   sv.gear() / sv.crew()     the tab's nodes        sv.side(tab)   the left column's nodes, or null: yours as always
//   sv.key(tab)               what would look different now       sv.home(tab)   back to its first page       sv.back(tab)   one page back; false: none
//   sv.news(p)                something to pick or to talk about: a dot on the tab
//   boonText(key, n)          '+0.5% Damage'
import { PLACES, PLACE_IDS, PIECES, SHIPS, GIVES, GEAR_TOP, GEAR_NEED, boonOf, costOf, pieceLevel } from './fittings.js';
import { CREW, MISSIONS, POINTS, SEATS, SEAT_AT, TREES, TREE_IDS, UNIQUE, UNIQ_AT, boonsOf, crewLevel, goalNews, levelOfKey, mayFit, opens, pointsOf, promotion, redoCost, roomOpen, shipLevel } from './staff.js';
import { FLAG_KEYS, RANKS, RANK_AT, rankOf } from './ranks.js';
import { DMG, WAYS, WAY_AT, WAY_TOP, isFlag, leadFrom } from './flagships.js';
import { FLAGS, RULES } from './rules.js';
import { NEED } from './levels.js';
import { nameOf, portraitOf } from './commander.js';
import { num, t as txt, tn as txn } from '../../ui/text.js';

export const GIVE_ICON = Object.freeze({ dmg: 'damage', hp: 'health', speed: 'boost', hold: 'store', hunt: 'monster', siege: 'breaker', guns: 'attack', hull: 'health', mend: 'repair', boostWait: 'time', boostFor: 'boost', cmd: 'command', refill: 'docked', newShips: 'ships', comeback: 'home', bring: 'ore', log: 'logistics', build: 'build', energy: 'energy', teleport: 'teleport', jump: 'jump', dig: 'dig', epWait: 'ep', mpWait: 'mp' });
export const SKILL_ICON = Object.freeze({ torque: 'torque', parts: 'repair', laststand: 'danger', duel: 'attack', cleanretreat: 'retreat', pincer: 'form', farsight: 'farsight', boarding: 'ore', lastword: 'lastword', charm: 'face', failsafe: 'failsafe', straybeam: 'teleport', loudmouth: 'amp', encore: 'boost', keepaway: 'spikes', plug: 'nope', thirdarm: 'krakenarms', honey: 'barrel', mindcrown: 'mindcrown', calm: 'dig', moon: 'tothemoon', diamond: 'crystal' });
const TREE_COL = { war: 'mood-rose', work: 'mood-amber', travel: 'mood-sky' }, pic = (place) => `url("${new URL(`./fit-pics/${place}.webp`, import.meta.url).href}")`, face = (who) => `url("${portraitOf(who)}")`;
const tenth = (n) => num(Math.round(Math.abs(n) * 10) / 10);
export const boonText = (key, n) => { const G = GIVES[key], minus = (n < 0) !== !!G.less && n !== 0; return `${minus ? '−' : '+'}${G.whole ? Math.abs(n) : `${tenth(n)}%`} ${G.name}`; };

export function createStaffView({ kit, state, ask, talk = () => {}, docks = () => null, redraw = () => {}, up = () => false }) {
  const { tag, icon, wordKey } = kit, $n = (cls, ...kids) => { const d = tag('div', cls); d.append(...kids.filter(Boolean)); return d; };
  const but = (cls, fn, ...kids) => { const b = tag('button', cls); b.type = 'button'; b.append(...kids.filter(Boolean)); b.addEventListener('click', fn); return b; };
  let kin = 'rooms', flag = null, rung = null, place = null, spot = 0, piece = null, who = null, page = 'trees', tree = 'war', sel = null, seat = null, pickSkill = null, draft = null, sure = false, said = '';
  const go = (fn) => () => { said = ''; sure = false; fn(); redraw(); };
  const send = (m, then) => { const r = ask(m); said = r?.ok ? '' : r?.why && r.why !== '?' ? r.why : ''; if (r?.ok) then?.(); redraw(); return !!r?.ok; };
  const paint = (el, n) => { el.style.setProperty('--rk', `var(--${RANKS[n - 1].col})`); el.dataset.rank = n; return el; };
  const marks = (n) => { const s = tag('span', 'sf-mk'); s.setAttribute('aria-hidden', 'true'); for (let i = 0; i < RANKS[n - 1].marks; i++) s.append(tag('i', '')); return s; };
  const bar = (k) => { const b = tag('span', 'sf-bar'), i = tag('i', ''); i.style.width = `${Math.round(Math.min(1, Math.max(0, k)) * 100)}%`; b.append(i); return b; };
  const levelK = (xp, lv) => (NEED[lv + 1] ? (Math.min(xp, NEED[lv + 1]) - NEED[lv]) / (NEED[lv + 1] - NEED[lv]) : 1);
  const points = (spent, all) => { const s = tag('span', 'sf-pts'); s.title = txt('{spent} of {n} outfitting points used', { spent, n: all }); for (let i = 0; i < all; i++) s.append(tag('i', i < spent ? 'on' : '')); return s; };
  const note = (s) => tag('small', 'sf-note', s);
  const mySet = (p, pl) => p.staff.crew[p.staff.cmd].set[pl], myPoints = (p) => pointsOf(p.staff.crew[p.staff.cmd], crewLevel(p, p.staff.cmd));
  const keyOf = (pl) => (SHIPS.includes(pl) ? pl : 'ship');

  // the rank of one of the crew, a ship type or the mothership, and what its next one asks for
  function rankBox(p, key) {
    const n = rankOf(p.staff, key), q = promotion(p, key), box = paint($n('sf-rank'), n), head = $n('sf-rh', marks(n), tag('b', '', RANKS[n - 1].name), tag('span', 'lv', txt('Level {n}', { n: levelOfKey(p, key) })));
    box.append(head);
    if (!q) box.append(note(txt('The highest rank')));
    else if (!q.open) box.append(note(txt('{rank} from level {n}', { rank: RANKS[q.rank - 1].name, n: q.at })));
    else { box.append(note(`${RANKS[q.rank - 1].name}: ${q.text}`)); if (q.deed === 'talk') box.append(wordKey('chat', txt('Talk'), txt('They tell you something'), () => { talk(key); send({ do: 'talk', who: key }); }, 'sf-talk')); else if (q.of > 1) box.append(bar(q.n / q.of), note(txt('{n} of {next}', { n: num(q.n), next: num(q.of) }))); }
    return box;
  }
  // a change that needs the dock and its wait: what stands in the way, or the key itself
  function change(p, wait, word, ic, run) {
    const at = docks(), box = $n('sf-act');
    if (p.docking) box.append(note(txt('Docking: {n} s', { n: Math.ceil(p.docking.left) })), wordKey('close', txt('Stop'), txt('Do not dock'), () => send({ do: 'undock' })));
    else if (!p.docked) box.append(note(at ? txt('Dock at a station to change this') : txt('No station of your team here')), ...(at ? [wordKey('docked', txt('Dock'), txt('It takes a minute'), () => send({ do: 'dock', sid: at.sid }), 'main sf-dock')] : []));
    else if (wait > 0) box.append(note(txt('Possible again in {h} h', { h: Math.ceil(wait / 3600) })));
    else box.append(wordKey(ic, word, word, run, 'main sf-go'));
    return box;
  }
  const det = (title, more, act, pre) => $n('sf-det', pre, $n('g', tag('b', 't', title), tag('small', said ? 'bad' : '', said || more)), act);

  // ---------- gear ----------
  function gear() {
    const p = state(); if (!p?.staff) return [note(txt('Your crew and its gear are part of Chill'))];
    if (flag) return oneFlag(p); if (place) return onePlace(p);
    if (kin === 'flags') return flagships(p);
    const have = myPoints(p), grid = $n('sf-places'), ship = shipLevel(p);
    for (const pl of PLACE_IDS) {
      const P = PLACES[pl], open = roomOpen(pl, ship), set = mySet(p, pl), ranked = SHIPS.includes(pl) || pl === 'ship', n = rankOf(p.staff, keyOf(pl)), all = have[pl] ?? 0, spent = costOf(set.filter(Boolean)), img = tag('span', 'im'); img.style.backgroundImage = pic(pl);
      const first = set.filter(Boolean)[0], what = first ? boonText(...boonOf(first, p.staff.gear[first])[0]) : all ? txt('Nothing fitted yet') : txt('No points yet');
      const b = but(`sf-pl${open ? '' : ' shut'}`, go(() => { place = pl; spot = 0; piece = null; }), img, $n('tx', tag('b', '', P.name.replace('Observatory', 'Obser\u00advatory').replace('Mothership', 'Mother\u00adship')), ranked ? paint($n('rk', marks(n), tag('span', '', `${RANKS[n - 1].name} ${levelOfKey(p, keyOf(pl))}`)), n) : null, open && all ? points(Math.min(spent, all), all) : null, tag('small', '', open ? what : txt('Opens at ship level {n}', { n: { refinery: 4, engine: 8, observ: 11 }[pl] }))));
      b.dataset.place = pl; if (ranked) paint(b, n); if (all > spent && open) b.classList.add('free'); grid.append(b);
    }
    return [kinds(), grid, note(txt('{name} brings the points. Each place spends its own.', { name: nameOf(p.staff.cmd) }))];
  }
  // the two pages of this tab
  function kinds() { const sw = $n('sf-sw kinds'); for (const [id, ic, word] of [['rooms', 'upgrade', txt('Ships and rooms')], ['flags', 'flag', txt('Flagships')]]) { const b = wordKey(ic, word, word, go(() => { kin = id; }), kin === id ? 'on' : ''); b.dataset.kin = id; b.setAttribute('aria-pressed', String(kin === id)); sw.append(b); } return sw; }
  const wayOf = (p, k) => (rankOf(p.staff, k) >= WAY_AT ? WAYS[k][p.staff.flags[k].way] ?? null : null);
  function flagships(p) {
    const grid = $n('sf-places');
    for (const k of FLAG_KEYS) {
      const n = rankOf(p.staff, k), w = wayOf(p, k), img = tag('span', 'im'); img.style.backgroundImage = pic(k);
      const b = paint(but('sf-pl', go(() => { flag = k; pickSkill = null; rung = null; }), img, $n('tx', tag('b', '', FLAGS[k].name), paint($n('rk', marks(n), tag('span', '', `${RANKS[n - 1].name} ${levelOfKey(p, k)}`)), n), bar(levelK(p.staff.flags[k].xp, levelOfKey(p, k))), tag('small', '', w ? w.name : n >= WAY_AT ? txt('Choose its way') : txt('Choice at {rank}', { rank: RANKS[WAY_AT - 1].name })))), n);
      b.dataset.flag = k; if (n >= WAY_AT && !w) b.classList.add('free'); grid.append(b);
    }
    return [kinds(), grid, note(txt('A flagship learns in the fights it flies in.'))];
  }
  const share = (n) => `${num(Math.round(n * 1000) / 10)}%`;
  // what each rank brings
  const brings = (k, n) => [txt('Every rank makes its fleet hit {n} harder.', { n: share(DMG) }), txt('Its effect is a tenth stronger.'), txt('You choose its way.'), txt('Its way gets stronger.'), txt('Its fleet leaves a golden trail that everyone can see.')][n - 1];
  function oneFlag(p) {
    const n = rankOf(p.staff, flag), had = p.staff.flags[flag].way, pick = pickSkill ?? (wayOf(p, flag) ? had : 0), W = WAYS[flag], lad = $n('sf-lad');
    RANKS.forEach((r, i) => { const b = paint(but(`sf-rg${i < n ? '' : ' no'}${i === n - 1 ? ' now' : ''}${rung === i ? ' on' : ''}`, go(() => { rung = rung === i ? null : i; }), marks(i + 1), tag('b', '', r.name), tag('small', '', txt('Level {n}', { n: RANK_AT[i] }))), i + 1); b.dataset.rung = i + 1; lad.append(b); });
    const cards = W.map((w, i) => { const c = card(w.icon, w.name, w.about, pick === i, go(() => { pickSkill = i; rung = null; }), n >= WAY_AT ? '' : txt('From the rank {rank}', { rank: RANKS[WAY_AT - 1].name })); c.dataset.way = w.id; return c; }), w = W[pick];
    const run = () => send({ do: 'way', flag, n: pick }, () => { pickSkill = null; });
    const act = n < WAY_AT || had === pick ? null : had === null ? $n('sf-act', wordKey('ok', txt('Pick'), txt('One of the two'), run, 'main sf-go')) : change(p, p.staff.wait.places[flag], txt('Change'), 'ok', run);
    const foot = rung !== null ? det(RANKS[rung].name, brings(flag, rung + 1), null) : det(w.name, n < WAY_AT ? txt('From the rank {rank}', { rank: RANKS[WAY_AT - 1].name }) : had === pick ? txt('This is its way') : n >= WAY_TOP ? txt('An Elite is even better at it') : txt('It gets stronger with the rank Elite'), act);
    return [lad, $n('sf-two ways', cards[0], tag('span', 'or', txt('or')), cards[1]), foot];
  }
  // what it is worth now, as lines: its effect, the damage of its ranks, its way
  function nowOf(p, k) {
    const n = rankOf(p.staff, k), L = leadFrom(n, p.staff.flags[k].way, k), out = [], add = (name, v) => out.push([name, v]);
    if (k === 'guard') { add(txt('Damage taken'), `−${share((1 - RULES.guard) * L.more + (L.fortress ?? 0))}`); const s = Math.min(1, RULES.guardSpeed + (L.light ?? 0)); if (s < 1) add(txt('Speed'), `−${share(1 - s)}`); }
    if (k === 'jam') add(txt('Stays jammed'), txt('{n} s', { n: num(Math.round((RULES.jamS * L.more + (L.long ?? 0)) * 10) / 10) }));
    if (k === 'burst') { add(txt('Splash'), `+${share(RULES.burst * L.more + (L.big ?? 0))}`); if (L.backfire) add(txt('On motherships'), `+${share(L.backfire)}`); }
    if (k === 'shift') { add(txt('Against its counter'), `+${share((RULES.strong - 1) * L.more)}`); if (L.longer) add(txt('Lasts longer'), txt('{n} s', { n: num(L.longer) })); if (L.first) add(txt('First strike'), txt('{n} s', { n: num(L.first) })); }
    if (k === 'pierce') { const c = (1 - RULES.weak) * (L.more - 1) + (L.nose ?? 0); add(txt('Against its counter'), c ? `+${share(c)}` : txt('Full damage')); if (L.breaker) add(txt('On motherships'), `+${share(L.breaker)}`); }
    if (n > 1) add(txt('Fleet damage'), `+${share(L.dmg - 1)}`);
    return out;
  }
  function onePlace(p) {
    const P = PLACES[place], set = mySet(p, place), S = P.spots[spot], now = set[spot], show = $n('sf-show'), list = $n('sf-list'), all = myPoints(p)[place] ?? 0; show.style.backgroundImage = pic(place);
    P.spots.forEach((s, i) => { const id = set[i], b = but(`sf-spot s${i}${i === spot ? ' on' : ''}${id ? ' full' : ''}`, go(() => { spot = i; piece = null; }), $n('d', icon(GIVE_ICON[PIECES[s.pieces[0]].gives]), id ? tag('i', 'n', String(PIECES[id].cost)) : null), tag('span', '', id ? PIECES[id].name : s.name)); b.dataset.spot = s.id; show.append(b); });
    const chosen = piece ?? now ?? S.pieces[0];
    for (const id of S.pieces) {
      const q = PIECES[id], why = mayFit(p, id), lv = pieceLevel(p.staff.gear[id]), text = boonOf(id, p.staff.gear[id], rankOf(p.staff, keyOf(place)) >= 4).map(([k, n]) => boonText(k, n)).join(', ');
      const b = but(`sf-pc${id === chosen ? ' on' : ''}${why ? ' no' : ''}${id === now ? ' in' : ''}`, go(() => { piece = id; }), icon(GIVE_ICON[q.gives]), $n('g', tag('b', '', q.name), tag('small', '', text)), $n('r', points(q.cost, q.cost), tag('small', '', id === now ? txt('In use') : q.cost === 3 && !p.staff.found[id] ? txt('Not found yet') : txt('Level {n}', { n: lv })))); b.dataset.piece = id; list.append(b);
    }
    const q = PIECES[chosen], why = mayFit(p, chosen), next = set.map((id, i) => (i === spot ? chosen : id)), left = all - costOf(next.filter(Boolean)), xp = p.staff.gear[chosen] ?? 0, lv = pieceLevel(xp);
    let act = null, more;
    if (chosen === now) { more = lv < GEAR_TOP ? txt('Level {n}, it grows while you use it: {k}%', { n: lv, k: Math.floor((xp - GEAR_NEED[lv]) / (GEAR_NEED[lv + 1] - GEAR_NEED[lv]) * 100) }) : txt('Level {n}, fully grown', { n: lv }); act = change(p, p.staff.wait.places[place], txt('Take out'), 'takeout', () => send({ do: 'fit', place, set: set.map((id, i) => (i === spot ? null : id)) })); }
    else if (why) more = q.cost === 3 && !p.staff.found[chosen] ? txt('Beat a Warden or open rare treasures to find it') : why;
    else if (left < 0) more = txn(-left, '{n} more point needed', '{n} more points needed');
    else { more = now ? txt('Takes the place of {name}', { name: PIECES[now].name }) : txt('Uses {n} of your points', { n: q.cost }); const run = () => send({ do: 'fit', place, set: next }, () => { piece = null; }); act = now ? change(p, p.staff.wait.places[place], txt('Fit'), 'ok', run) : $n('sf-act', wordKey('ok', txt('Fit'), txt('Fit it'), run, 'main sf-go')); }
    return [$n('sf-fit', show, list), det(q.name, more, act)];
  }

  // ---------- crew ----------
  const want = (p) => draft ?? { cmd: p.staff.cmd, seats: p.staff.seats };
  const roleOf = (p, w) => { const d = want(p); return d.cmd === w ? 'cmd' : d.seats.some((s) => s?.who === w) ? 'seat' : p.staff.crew[w] ? 'free' : 'lock'; };
  const ROLE = { cmd: txt('Commander'), seat: txt('In a seat'), free: txt('Not in use'), lock: txt('Not ready yet') };
  const same = (p, d) => d.cmd === p.staff.cmd && JSON.stringify(d.seats) === JSON.stringify(p.staff.seats);
  // filling an empty seat goes at once; everything else is gathered and changed in one go
  function plan(p, d) {
    const S = p.staff; if (same(p, d)) { draft = null; redraw(); return; }
    const i = d.seats.findIndex((s, n) => JSON.stringify(s) !== JSON.stringify(S.seats[n])), only = d.cmd === S.cmd && i >= 0 && !S.seats[i] && d.seats.every((s, n) => n === i || JSON.stringify(s) === JSON.stringify(S.seats[n]));
    if (only) { send({ do: 'seat', i, ...d.seats[i] }); draft = null; } else draft = d; seat = null; who = null; redraw();
  }
  const lead = (p, w) => { const d = want(p); plan(p, { cmd: w, seats: d.seats.map((s) => (s?.who === w ? null : s)) }); };
  const sit = (p, w, skill) => { const d = want(p), ship = shipLevel(p), i = seat ?? (d.seats.findIndex((s) => s?.who === w) >= 0 ? d.seats.findIndex((s) => s?.who === w) : d.seats.findIndex((s, n) => !s && ship >= SEATS[n])); if (i < 0) { said = txt('No seat is free'); redraw(); return; } plan(p, { cmd: d.cmd, seats: d.seats.map((s, n) => (n === i ? { who: w, skill } : s?.who === w ? null : s)) }); };
  const leave = (p, w) => { const d = want(p); plan(p, { cmd: d.cmd, seats: d.seats.map((s) => (s?.who === w ? null : s)) }); };
  const photo = (w, cls) => { const i = tag('span', cls); i.style.backgroundImage = face(w); return i; };
  function crew() {
    const p = state(); if (!p?.staff) return [note(txt('Your crew and its gear are part of Chill'))];
    if (who) return onePerson(p);
    const d = want(p), ship = shipLevel(p), bridge = $n('sf-bridge'), lit = (w) => rankOf(p.staff, w);
    const chair = (w, cls, sub, fn) => { const b = but(`sf-ch ${cls}`, fn, photo(w, 'ph'), tag('i', 'lv', String(crewLevel(p, w))), tag('b', '', nameOf(w)), tag('small', '', sub)); b.dataset.who = w; return paint(b, lit(w)); };
    const seatOf = (i) => { const s = d.seats[i]; if (s) return Object.assign(chair(s.who, seat === i ? 'on' : '', UNIQUE[s.who][s.skill].name, go(() => { who = s.who; page = 'seat'; pickSkill = s.skill; }))); const open = ship >= SEATS[i], b = but(`sf-ch empty${open ? '' : ' shut'}${seat === i ? ' on' : ''}`, go(() => { seat = open && seat !== i ? i : null; }), $n('ph', icon(open ? 'plus' : 'lock')), tag('b', '', open ? txt('Free seat') : txt('Level {n}', { n: SEATS[i] }))); b.disabled = !open; return b; };
    [0, 1].forEach((i) => bridge.append(Object.assign(seatOf(i), { id: `sfSeat${i}` }))); bridge.append(chair(d.cmd, 'cmd', txt('Commander'), go(() => { who = d.cmd; page = 'trees'; }))); [2, 3].forEach((i) => bridge.append(Object.assign(seatOf(i), { id: `sfSeat${i}` })));
    const grid = $n('sf-all');
    for (const w of CREW) {
      const role = roleOf(p, w), c = p.staff.crew[w], lv = c ? crewLevel(p, w) : 0, q = goalNews(p), b = but(`sf-pp ${role}`, go(() => { who = w; page = role === 'cmd' || (role === 'free' && seat === null) ? 'trees' : 'seat'; pickSkill = d.seats.find((s) => s?.who === w)?.skill ?? null; }), photo(w, 'ph'), c ? tag('i', 'lv', String(lv)) : icon('lock'), tag('b', '', nameOf(w)), c ? bar(levelK(c.xp, lv)) : q?.who === w ? bar(q.n / q.of) : null, tag('small', '', ROLE[role]));
      b.dataset.who = w; if (c) { paint(b, lit(w)); if (toPick(p, w)) b.classList.add('new'); } grid.append(b);
    }
    const foot = draft ? det(txt('A new crew'), txt('Commander and seats change together, then not for 24 hours'), $n('sf-act', wordKey('undo', txt('Undo'), txt('Leave it as it was'), go(() => { draft = null; }), 'sf-undo'), change(p, p.staff.wait.crew, txt('Change'), 'ok', () => send({ do: 'crew', cmd: draft.cmd, seats: draft.seats }, () => { draft = null; }))))
      : note(seat !== null ? txt('Who takes this seat?') : txt('The commander brings the points. Each of the others brings a skill only they have.'));
    return [$n('sf-roll', bridge, grid), foot];
  }
  // something to pick for somebody who serves, or a talk
  function toPick(p, w) { const c = p.staff.crew[w], lv = crewLevel(p, w), q = promotion(p, w); return (q?.open && q.deed === 'talk') || (w === p.staff.cmd && (TREE_IDS.some((k) => c.trees[k].length < 3 && lv >= TREES[k].at[c.trees[k].length]) || (lv >= UNIQ_AT && c.uniq === null))); }
  function onePerson(p) {
    const c = p.staff.crew[who], name = nameOf(who), role = roleOf(p, who);
    if (!c) {
      const M = MISSIONS[who], q = goalNews(p), on = q?.who === who || who === 'mechanic', k = q?.who === who ? q : null;
      return [$n('sf-two', ...UNIQUE[who].map((u) => skillCard(u, false, null))), det(txt('{name} can command after a mission', { name }), k ? `${M.text}: ${txt('{n} of {next}', { n: num(k.n), next: num(k.of) })}` : M.text, on ? null : $n('sf-act', wordKey('play', txt('Begin'), txt('One mission at a time'), () => send({ do: 'mission', who }), 'main sf-go')))];
    }
    const sw = up() ? switcher() : null;
    if (page === 'seat') {
      const r = rankOf(p.staff, who), pick = pickSkill ?? 0, at = want(p).seats.find((s) => s?.who === who), cards = UNIQUE[who].map((u, i) => skillCard(u, pick === i, go(() => { pickSkill = i; }), r >= SEAT_AT[i] ? '' : txt('Works from the rank {rank}', { rank: RANKS[SEAT_AT[i] - 1].name })));
      const u = UNIQUE[who][pick], act = at && at.skill === pick ? $n('sf-act', wordKey('away', txt('Leave the seat'), txt('The seat is free then'), () => leave(p, who), 'sf-leave')) : role === 'cmd' ? null : $n('sf-act', wordKey('ok', at ? txt('Choose') : txt('Take a seat'), txt('Sit on the bridge'), () => sit(p, who, pick), 'main sf-go'));
      return [...(sw ? [sw] : []), $n('sf-two', cards[0], tag('span', 'or', txt('or')), cards[1]), det(u.name, role === 'cmd' ? txt('{name} is your commander', { name }) : u.tap ? txt('You tap it when you need it') : txt('It works by itself'), act)];
    }
    const lv = crewLevel(p, who), wrap = $n('sf-trees'), list = up() ? [tree] : TREE_IDS;
    if (up()) { const t = $n('sf-sw three'); for (const k of TREE_IDS) { const b = wordKey(TREES[k].icon, TREES[k].name, TREES[k].name, go(() => { tree = k; sel = null; }), k === tree ? 'on' : ''); b.dataset.tree = k; t.append(b); } wrap.append(t); }
    for (const k of list) wrap.append(oneTree(c, k, lv));
    const last = $n('sf-last'); last.append(tag('i', 'at', String(UNIQ_AT)));
    UNIQUE[who].forEach((u, i) => { if (i) last.append(tag('span', 'or', txt('or'))); const b = but(`sf-un${c.uniq === i ? ' got' : ''}${sel?.uniq === i ? ' on' : ''}${c.uniq !== null && c.uniq !== i ? ' no' : ''}`, go(() => { sel = { uniq: i }; }), icon(SKILL_ICON[u.id]), tag('b', '', u.name)); b.dataset.skill = u.id; last.append(b); });
    return [...(sw ? [sw] : []), wrap, last, pickBar(p, c, lv)];
  }
  function switcher() { const sw = $n('sf-sw'); for (const [id, ic, word] of [['trees', 'command', txt('As commander')], ['seat', 'inside', txt('In a seat')]]) { const b = wordKey(ic, word, word, go(() => { page = id; sel = null; }), page === id ? 'on' : ''); b.dataset.page = id; b.setAttribute('aria-pressed', String(page === id)); sw.append(b); } return sw; }   // upright over the page, else in the left column
  const card = (ic, name, about, on, fn, shut = '') => { const b = but(`sf-sk${on ? ' on' : ''}${shut ? ' shut' : ''}`, fn ?? (() => {}), $n('d', icon(ic)), tag('b', '', name), tag('small', '', about), shut ? tag('small', 'why', shut) : null); if (fn) b.setAttribute('aria-pressed', String(on)); return b; };
  const skillCard = (u, on, fn, shut) => { const b = card(SKILL_ICON[u.id], u.name, u.about, on, fn, shut); b.dataset.skill = u.id; return b; };
  function oneTree(c, k, lv) {
    const T = TREES[k], walk = c.trees[k], box = $n('sf-tree'); box.dataset.tree = k; box.style.setProperty('--w', `var(--${TREE_COL[k]})`);
    if (!up()) { const h = $n('hd', icon(T.icon), tag('b', '', T.name)); box.append(h); }
    const body = $n('bd'), NS = 'http://www.w3.org/2000/svg', svg = box.ownerDocument.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 300 300'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    for (const l of [0, 1]) for (const a of [0, 1, 2]) for (const b of [0, 1, 2]) if (opens(a, b)) { const e = box.ownerDocument.createElementNS(NS, 'line'); for (const [q, v] of [['x1', a * 100 + 50], ['y1', l * 100 + 50], ['x2', b * 100 + 50], ['y2', l * 100 + 150]]) e.setAttribute(q, v); if (walk[l] === a && walk[l + 1] === b) e.setAttribute('class', 'on'); svg.append(e); }
    const net = $n('net'); net.append(svg);
    T.at.forEach((at, line) => { body.append(tag('i', `at${lv >= at ? ' on' : ''}`, String(at))); for (const s of [0, 1, 2]) {
      const pl = T.skills[line * 3 + s], got = walk[line] === s, can = line === walk.length && lv >= at && opens(walk.at(-1) ?? null, s), b = but(`sf-nd${got ? ' got' : can ? ' can' : ' no'}${sel?.tree === k && sel.line === line && sel.s === s ? ' on' : ''}`, go(() => { sel = { tree: k, line, s }; }), $n('d', icon(PLACES[pl].icon), tag('i', 'n', `+${POINTS[line]}`)), tag('span', '', PLACES[pl].name)); b.dataset.node = `${k}-${line}-${s}`; b.title = txt('{place}, {n} points', { place: PLACES[pl].name, n: POINTS[line] }); net.append(b); } });
    body.append(net); box.append(body); return box;
  }
  function pickBar(p, c, lv) {
    if (sel?.uniq != null) {
      const u = UNIQUE[who][sel.uniq]; return det(u.name, c.uniq === sel.uniq ? u.about : c.uniq !== null ? txt('You picked the other one') : lv < UNIQ_AT ? `${u.about} ${txt('Opens at crew level {n}', { n: UNIQ_AT })}` : u.about, c.uniq === null && lv >= UNIQ_AT ? $n('sf-act', wordKey('ok', txt('Pick'), txt('One of the two'), () => send({ do: 'uniq', who, n: sel.uniq }), 'main sf-go')) : null);
    }
    if (sel) {
      const T = TREES[sel.tree], walk = c.trees[sel.tree], pl = T.skills[sel.line * 3 + sel.s], title = txt('{place}, {n} points', { place: PLACES[pl].name, n: POINTS[sel.line] });
      const why = walk[sel.line] === sel.s ? txt('Picked') : sel.line < walk.length ? txt('You went another way') : lv < T.at[sel.line] ? txt('Opens at crew level {n}', { n: T.at[sel.line] }) : sel.line > walk.length ? txt('Pick the line above first') : !opens(walk.at(-1) ?? null, sel.s) ? txt('No way from the skill above') : '';
      return det(title, why || txt('To spend on gear for this place'), why ? null : $n('sf-act', wordKey('ok', txt('Pick'), txt('It stays until you begin new trees'), () => send({ do: 'pick', who, tree: sel.tree, skill: sel.s }, () => { sel = null; }), 'main sf-go')));
    }
    const any = c.uniq !== null || TREE_IDS.some((k) => c.trees[k].length), cost = redoCost(p.staff), word = sure ? txt('Sure?') : txt('New trees');
    return det(txt('Pick a way down'), any ? (cost ? txt('New trees cost {n} Dot Coins this week', { n: num(cost) }) : txt('New trees: one free in a week, for your whole crew')) : txt('From an outer skill you reach two of the next line, from the middle one all three'), any ? change(p, 0, word, 'reset', () => { if (!sure) { sure = true; redraw(); } else { sure = false; send({ do: 'redo', who }); } }) : null);
  }

  // ---------- the left column ----------
  function side(tab) {
    const p = state(); if (!p?.staff) return null;
    const back = (fn) => kit.key('back', txt('Back'), go(fn), 'sf-back');
    if (tab === 'gear' && flag) {
      const img = tag('span', 'pf-pic'), lv = levelOfKey(p, flag), xp = p.staff.flags[flag].xp, ship = shipLevel(p), does = $n('sf-does'); img.style.backgroundImage = pic(flag);
      for (const [name, v] of nowOf(p, flag)) does.append($n('r', tag('small', '', name), tag('b', '', v)));
      const more = !NEED[lv + 1] ? txt('The highest level') : lv >= ship ? txt('At the top until your ship is level {n}', { n: ship + 1 }) : txt('{n} to go', { n: num(NEED[lv + 1] - xp) });
      return [$n('pf-hd', img, $n('g', tag('b', 'pf-name', FLAGS[flag].name), tag('small', '', FLAGS[flag].about)), back(() => { flag = null; })), $n('sf-lv', $n('r', tag('small', '', txt('Flagship level')), tag('b', '', String(lv))), bar(levelK(xp, lv)), tag('small', '', more)), rankBox(p, flag), does];
    }
    if (tab === 'gear' && place) {
      const all = myPoints(p)[place] ?? 0, spent = costOf(mySet(p, place).filter(Boolean)), img = tag('span', 'pf-pic'), does = $n('sf-does'), B = boonsOf(p), fight = new Set(mySet(p, place).filter(Boolean).flatMap((id) => boonOf(id, p.staff.gear[id]).map(([k]) => k))); img.style.backgroundImage = pic(place);
      for (const k of fight) { const n = (SHIPS.includes(place) ? B[place] : B.all)[k] ?? 0; does.append($n('r', tag('small', n < 0 ? 'bad' : '', boonText(k, n)))); } if (!fight.size) does.append(note(txt('Nothing fitted yet')));
      return [$n('pf-hd', img, $n('g', tag('b', 'pf-name', PLACES[place].name), tag('small', '', txt('{spent} of {n} outfitting points used', { spent, n: all })), points(Math.min(spent, all), all)), back(() => { place = null; piece = null; })), rankBox(p, keyOf(place)), does];
    }
    if (tab === 'crew' && who) {
      const c = p.staff.crew[who], role = roleOf(p, who), lv = c ? crewLevel(p, who) : 0, out = [$n('pf-hd', photo(who, 'pf-pic'), $n('g', tag('b', 'pf-name', nameOf(who)), tag('small', 'role', ROLE[role])), back(() => { who = null; sel = null; }))];
      if (c) {
        const ship = shipLevel(p), more = !NEED[lv + 1] ? txt('The highest level') : lv >= ship ? txt('At the top until your ship is level {n}', { n: ship + 1 }) : txt('{n} to go', { n: num(NEED[lv + 1] - c.xp) });
        out.push($n('sf-lv', $n('r', tag('small', '', txt('Crew level')), tag('b', '', String(lv))), bar(levelK(c.xp, lv)), tag('small', '', more)), rankBox(p, who));
        if (role !== 'cmd') out.push(wordKey('command', txt('Make commander'), txt('They bring their own gear'), () => lead(p, who), 'sf-lead'));
      }
      if (c && !up()) out.push(switcher()); return out;
    }
    return null;
  }
  const quiet = (p) => { const S = p.staff; return [S.cmd, S.seats, S.crew, S.gear, S.found, S.goal, goalNews(p), S.rank, S.up, S.ships, S.flags, S.redo, Math.ceil(S.wait.crew / 3600), Object.entries(S.wait.places).map(([k, v]) => [k, Math.ceil(v / 3600)]), S.wait.trees > 0, p.docked, p.docking && Math.ceil(p.docking.left), shipLevel(p), docks()?.sid]; };
  return {
    gear, crew, side,
    key: (tab) => { const p = state(); return (tab === 'gear' || tab === 'crew') && p?.staff ? JSON.stringify(quiet(p)) : ''; },
    home(tab) { said = ''; sure = false; if (tab === 'gear') { place = null; piece = null; flag = null; kin = 'rooms'; } else { who = null; sel = null; seat = null; } },
    back(tab) { if (tab === 'gear' && flag) { flag = null; return true; } if (tab === 'gear' && place) { place = null; piece = null; return true; } if (tab === 'crew' && who) { who = null; sel = null; return true; } return false; },
    news(p) { if (!p?.staff) return {}; const have = myPoints(p); return { crew: [p.staff.cmd, ...p.staff.seats.filter(Boolean).map((s) => s.who)].some((w) => toPick(p, w)), gear: FLAG_KEYS.some((k) => rankOf(p.staff, k) >= WAY_AT && p.staff.flags[k].way === null) || PLACE_IDS.some((pl) => { const set = mySet(p, pl), left = (have[pl] ?? 0) - costOf(set.filter(Boolean)); return left > 0 && PLACES[pl].spots.some((s, i) => !set[i] && s.pieces.some((id) => PIECES[id].cost <= left && !mayFit(p, id))); }) }; },
    openFlag(k) { kin = 'flags'; flag = isFlag(k) ? k : null; place = null; }, openPlace(pl) { flag = null; place = PLACES[pl] ? pl : null; spot = 0; piece = null; }, openWho(w, on = 'trees') { who = CREW.includes(w) ? w : null; page = on; },
    get place() { return place; }, get flag() { return flag; }, get who() { return who; }, get draft() { return draft; },
  };
}
