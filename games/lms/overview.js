// Last Man Standing: the Overview, everything of yours that is running, from a thin tab on the left edge (docs/lms/hud.md,
// "The Overview"; Phex picked it from mocks of what the players know: "thats what my players are used to", "do it all").
//
//   overviewRows(g, me, { asks })   what is running now, no DOM: [{ title, icon, count ("2 / 5"), tab, rows: [{ id, icon, text, left (s or null), key, act }] }]
//        asks: [{ id, icon, text, left }]   the help asks on screen, newest first
//        flags: the flags you see, in groups by who set them, each { title, count, rows } (marks-view.js; Phex: "in categories who set them")
//        a row's n: it stands for so many (teleport places)
//        what a row shows (Phex: "iconize the texts"): bits, in turn an icon { i }, a fleet's number { no }, a name or number { t, c: colour };
//        text is the same as a sentence, for a held finger and a screen reader. key: the word for its key, ki: that key's icon; a place has its coordinates under it, or at: the other system (Phex: "location instead of go")
//        act: { go: {x, y, wide} } look there, as far off as shows that width | { boost: fleet id } | { pick: [fleet ids] } | { ask: id } | { mercs: true }
//        war: the War tab's groups { title, sub, none, rows } (war-tab.js), each a tab of its own inside; a row's vs: { own, their, k, a, b }:
//        both sides' ships, your share of them and the two colours, in place of a time
//        tab: which of TABS a group is in; none: over them all (help asks)
//   const ov = createOverview({ tab, panel, veil, rows, act, all })   rows(): the above; act(a): do it; all(): true: all tabs are there, else
//        Fleets and Flags, the others only with something in them; ov.open / close / isOpen / show(tab id) / tick(now)
// A row's bar runs from the first time the page saw it: the rules keep no start time, so after a reload it starts again (choice).
import { fleetState } from './fleet-state.js';
import { STRUCT, BUILD } from './build.js';
import { MISSION_NAMES, MISSION_ICON } from './mercs.js';
import { xyText } from './places.js';
import { ti, dotIcons } from '../../ui/icons.js';
import { countdown, t as txt, lower, tn as txn } from '../../ui/text.js';


// a fleet's state in icons where one alone does not say it: on its way to the rally, in its place there
const DOES = { rallying: ['send', 'fl-rally'], rally: ['fl-rally', 'ok'] };
export function overviewRows(g, me, { asks = [], flags = [], war = [] } = {}) {
  const p = g.P(me), out = [], add = (title, icon, rows, tab) => { if (rows.length) out.push({ title, icon, tab, rows }); };
  add(txt('Help asks'), 'help', asks.map((a) => ({ id: `a${a.id}`, icon: a.icon, text: a.text, bits: [{ t: a.name ?? a.text }], left: a.left, key: txt('Go'), ki: 'pin', act: { ask: a.id } })));
  for (const f of flags) if (f.rows.length) out.push({ title: f.title, word: f.word, icon: f.icon ?? 'flag', tab: 'flags', count: f.count, rows: f.rows });
  for (const f of war) out.push({ ...f, icon: 'attack', tab: 'war' });
  // your team's sites and next levels: the convoy's way there, or a ruin's repair
  add(txt('Building'), 'build', (g.structs ?? []).filter((s) => s.team === p.team && (!s.built || s.up)).map((s) => {
    const h = g.haulers.find((q) => q.kind === 'convoy' && q.to === s.id);
    const left = h ? Math.max(0, Math.hypot(s.x - h.x, s.y - h.y) - 40) / BUILD.convoy : s.fixAt != null ? s.fixAt - g.T : null;
    return { id: `b${s.id}${s.up ?? ''}`, icon: `st-${s.kind}`, text: `${STRUCT[s.kind].name}${s.up ? txt(', level {up}', { up: s.up }) : ''}`, bits: s.up ? [{ i: 'upgrade' }, { t: s.up }] : [{ i: h ? 'send' : 'build' }], left, key: txt('Go'), ki: 'pin', act: { go: { x: s.x, y: s.y } } };
  }), 'build');
  const fl = [], docked = [];
  for (const f of p.fleets) {
    const s = fleetState(g, f);
    if (s.key === 'docked') { docked.push(f); continue; }
    const fast = s.eta != null && f.boostReady <= g.T;
    fl.push({ id: `f${f.id}${s.key}`, icon: f.type, text: txt('Fleet {n}: {word}', { n: f.idx + 1, word: lower(s.word) }), bits: [{ no: f.idx + 1 }, ...(DOES[s.key] ?? [s.icon]).map((i) => ({ i }))], left: s.eta, ki: fast ? 'boost' : 'pin', key: s.key === 'lost' ? null : fast ? txt('Speed') : txt('Go'), act: fast ? { boost: f.id } : { go: { x: f.x, y: f.y } } });
  }
  if (docked.length && !p.defeated) fl.push({ id: 'home', icon: 'docked', text: txn(docked.length, 'Fleet {list} at home', 'Fleets {list} at home', { list: docked.map((f) => f.idx + 1).join(', ') }), bits: docked.map((f) => ({ no: f.idx + 1 })), left: null, key: txt('Send'), ki: 'send', act: { pick: docked.map((f) => f.id) } });
  add(txt('Fleets'), 'send', fl, 'fleets');
  add(txt('Mercs'), 'merc', (g.merc?.crews[me] ?? []).map((c) => {
    const at = c.mission && g.P(c.seat), rest = !c.mission && c.breakUntil > g.T;
    return { id: `m${c.id}${c.mission ? 'on' : rest ? 'rest' : ''}`, icon: 'merc', text: `${c.name}: ${c.mission ? lower(MISSION_NAMES[c.mission.kind]) : rest ? txt('on a break') : txt('ready')}`, bits: [{ t: c.name }, { i: c.mission ? MISSION_ICON[c.mission.kind] : rest ? 'wait' : 'ok' }], ki: at ? 'pin' : 'help', left: rest ? c.breakUntil - g.T : null, key: at ? txt('Go') : rest ? null : txt('Call'), act: at ? { go: { x: at.x, y: at.y } } : { mercs: true }, idle: !at && !rest };
  }), 'mercs');
  return out;
}
// what the tab counts: all that runs, not what waits at home or is ready
// Phex: "overview needs tabs inside"
export const TABS = [['fleets', 'send', () => txt('Fleets')], ['war', 'attack', () => txt('War')], ['flags', 'flag', () => txt('Flags')], ['build', 'build', () => txt('Building')], ['mercs', 'merc', () => txt('Mercs')]];
export const running = (groups) => groups.filter((q) => q.tab !== 'war').reduce((n, q) => n + q.rows.reduce((k, r) => k + (r.id === 'home' || r.idle ? 0 : r.n ?? 1), 0), 0);

const DOTS = `<span class="tri">${'<i></i>'.repeat(6)}</span>`;
export function createOverview({ tab, panel, veil, rows, act, all = () => true }) {
  const first = new Map();   // row id -> the most seconds it ever had left
  let on = false, last = -1e9, at = TABS[0][0], sub = 'team', subSet = false;
  tab.innerHTML = `${DOTS}<b class="cnt" hidden></b>`; panel.innerHTML = `<h3>${txt('Overview')}</h3><div class="top"></div><nav class="pt-tabs stack" role="tablist">${TABS.map(([id, ic, word]) => `<button class="pt-tab" role="tab" data-tab="${id}" data-ic="${ic}"><span>${word()}</span><b></b></button>`).join('')}</nav><nav class="pt-tabs subs" role="tablist" hidden></nav><div class="body" role="tabpanel"></div>`; dotIcons(panel);
  const body = panel.querySelector('.body'), top = panel.querySelector('.top'), picks = [...panel.querySelectorAll('.pt-tab')], subs = panel.querySelector('.subs'), none = Object.assign(document.createElement('p'), { className: 'none', textContent: txt('Nothing here right now') }), cnt = tab.querySelector('.cnt');
  const arrow = () => { (on ? [0, 1, 1, 0, 0, 1] : [1, 0, 0, 1, 1, 0]).forEach((v, i) => tab.firstChild.children[i].classList.toggle('o', !!v)); const t = on ? txt('Close the overview') : txt('Overview: all that is running'); tab.title = t; tab.setAttribute('aria-label', t); tab.setAttribute('aria-expanded', String(on)); };
  function set(v) { if (v === on) return; on = v; panel.hidden = veil.hidden = !on; tab.classList.toggle('open', on); arrow(); last = -1e9; api.tick(performance.now()); if (!on) { body.replaceChildren(); top.replaceChildren(); } }
  function show(id) { if (at !== id) { at = id; body.replaceChildren(); body.scrollTop = 0; } last = -1e9; api.tick(performance.now()); }
  function bit(b) {
    if (b.i) { const s = document.createElement('span'); s.innerHTML = ti(b.i); return s.firstChild; }
    const e = document.createElement('span'); e.textContent = b.no ?? b.t; if (b.no) e.className = 'no'; if (b.c) e.style.color = b.c; return e;
  }
  function row(r) {
    let el = panel.querySelector(`[data-row="${r.id}"]`);
    if (!el) {
      el = document.createElement('div'); el.className = 'r'; el.dataset.row = r.id;
      el.innerHTML = `${r.icon ? ti(r.icon) : ''}<span class="tx"><span class="nm"></span><small></small><span class="bar"><i></i></span></span><button class="pt-key"></button>`; dotIcons(el);
      el.lastChild.addEventListener('click', () => { const a = el.act; if (a && act(a) !== false) set(false); });
    }
    el.act = r.act;
    const put = (sel, t) => { const q = el.querySelector(sel); if (q.textContent !== t) q.textContent = t; };
    const nm = el.querySelector('.nm'), sign = JSON.stringify(r.bits ?? r.text); if (nm.dataset.k !== sign) { nm.dataset.k = sign; nm.replaceChildren(...(r.bits ?? [{ t: r.text }]).map(bit)); dotIcons(nm); }
    if (el.title !== r.text) { el.title = r.text; nm.setAttribute('role', 'img'); nm.setAttribute('aria-label', r.text); }
    put('small', r.vs ? `${r.vs.own} : ${r.vs.their}` : r.left == null ? '' : countdown(r.left)); const kb = el.lastChild; kb.hidden = !r.key; const where = r.act?.go ? xyText(r.act.go.x, r.act.go.y) : r.act?.place ? r.at : '';
    if (r.key && kb.dataset.k !== r.ki) { kb.dataset.k = r.ki; kb.title = r.key; kb.innerHTML = `${ti(r.ki)}<span></span>`; dotIcons(kb); }
    if (r.key && kb.lastChild.textContent !== where) { kb.lastChild.textContent = where; kb.setAttribute('aria-label', where ? `${r.key}, ${where}` : r.key); }
    const most = Math.max(first.get(r.id) ?? 0, r.left ?? 0); first.set(r.id, most);
    const bar = el.querySelector('.bar'); bar.hidden = r.left == null && !r.vs; bar.firstChild.style.width = `${r.vs ? Math.round(r.vs.k * 100) : most ? Math.round((1 - r.left / most) * 100) : 0}%`;
    if (r.vs) { bar.style.setProperty('--ov-a', r.vs.a); bar.style.setProperty('--ov-b', r.vs.b || 'var(--mood-coral)'); }
    return el;
  }
  function draw(groups) {
    for (const b of picks) {
      const id = b.dataset.tab, mine = groups.filter((q) => q.tab === id), n = id === 'war' ? mine.reduce((k, q) => k + q.rows.length, 0) : running(mine), s = n ? (n > 99 ? '99' : String(n)) : '';
      b.hidden = !(mine.length || id === 'fleets' || id === 'war' || id === 'flags' || all()); if (b.hidden && at === id) at = TABS[0][0];
      if (b.lastChild.textContent !== s) b.lastChild.textContent = s;
    }
    for (const b of picks) { const is = b.dataset.tab === at; b.classList.toggle('on', is); b.setAttribute('aria-selected', String(is)); }
    fill(top, groups.filter((q) => !q.tab));
    let here = groups.filter((q) => q.tab === at), said = TABS.find((q) => q[0] === at)[2](), empty = txt('Nothing here right now');
    if (at === 'war') { const one = inWar(here); empty = one?.none ?? empty; said = one?.title; here = one?.rows.length ? [one] : []; }
    subs.hidden = at !== 'war' || subs.children.length < 2;
    if (none.textContent !== empty) none.textContent = empty;
    fill(body, here, none, said);
  }
  // War: Wing and Team, tabs of their own; until you pick one it is on the Wing while that has a battle
  function inWar(here) {
    if (!subSet) sub = here.find((q) => q.sub === 'wing')?.rows.length ? 'wing' : 'team';
    const one = here.find((q) => q.sub === sub) ?? here[0], k = here.map((q) => q.sub).join();
    if (subs.dataset.k !== k) {
      subs.dataset.k = k;
      subs.replaceChildren(...here.map((q) => { const b = document.createElement('button'); b.className = 'pt-tab'; b.dataset.sub = q.sub; b.dataset.ic = q.sub; b.setAttribute('role', 'tab'); b.innerHTML = '<span></span><b></b>'; b.firstChild.textContent = q.title;
        b.addEventListener('click', () => { sub = q.sub; subSet = true; body.replaceChildren(); last = -1e9; api.tick(performance.now()); }); return b; })); dotIcons(subs);
    }
    for (const q of here) { const b = subs.querySelector(`[data-sub=${q.sub}]`), s = q.rows.length ? String(q.rows.length) : ''; b.classList.toggle('on', q === one); b.setAttribute('aria-selected', String(q === one)); if (b.lastChild.textContent !== s) b.lastChild.textContent = s; }
    return one;
  }
  function fill(box, groups, empty, said) {   // said: the tab's own word, no heading says it again
    const want = [];
    for (const q of groups) {
      let h = box.querySelector(`[data-group="${q.title}"]`); if (!h) { h = document.createElement('h4'); h.dataset.group = q.title; h.title = q.title; h.innerHTML = `${ti(q.icon)}<span>${q.word ?? q.title}</span><small></small>`; dotIcons(h); }
      h.hidden = q.title === said;
      if (h.lastChild.textContent !== (q.count ?? '')) h.lastChild.textContent = q.count ?? '';
      want.push(h, ...q.rows.map(row));
    }
    if (!want.length && empty) want.push(empty);
    // only what changed moves, so a finger on a key never loses it
    for (const el of [...box.children]) if (!want.includes(el)) el.remove();
    want.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] ?? null); });
  }
  const api = {
    get isOpen() { return on; }, get tab() { return at; }, show, open: () => set(true), close: () => set(false),
    tick(now) {
      if (now - last < 250) return; last = now;
      const groups = rows(), n = running(groups), t = n > 99 ? '99' : String(n);
      if (cnt.textContent !== t) cnt.textContent = t; cnt.hidden = !n || on;
      const ids = new Set(groups.flatMap((q) => q.rows.map((r) => r.id))); for (const k of first.keys()) if (!ids.has(k)) first.delete(k);
      for (const q of groups) for (const r of q.rows) if (r.left != null) first.set(r.id, Math.max(first.get(r.id) ?? 0, r.left));
      if (on) draw(groups);
    },
  };
  for (const b of picks) b.addEventListener('click', () => show(b.dataset.tab));
  tab.addEventListener('click', () => set(!on)); veil.addEventListener('click', () => set(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) set(false); });
  arrow();
  return api;
}
