// Last Man Standing: the Overview, everything of yours that is running, from a thin tab on the left edge (docs/lms/hud.md,
// "The Overview"; Phex picked it from mocks of what the players know: "thats what my players are used to", "do it all").
//
//   overviewRows(g, me, { asks })   what is running now, no DOM: [{ title, icon, rows: [{ id, icon, text, left (s or null), key, act }] }]
//        asks: [{ id, icon, text, left }]   the help asks on screen, newest first
//        act: { go: {x, y} } look there | { boost: fleet id } | { pick: [fleet ids] } | { ask: id } | { mercs: true }
//   const ov = createOverview({ tab, panel, veil, rows, act })   rows(): the above; act(a): do it; ov.open / close / isOpen / tick(now)
// A row's bar runs from the first time the page saw it: the rules keep no start time, so after a reload it starts again (choice).
import { fleetState } from './fleet-state.js';
import { STRUCT, BUILD } from './build.js';
import { MISSION_NAMES } from './mercs.js';
import { ti, dotIcons } from '../../ui/icons.js';

export const mmss = (s) => { const n = Math.max(0, Math.ceil(s)), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60, two = (x) => String(x).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(n % 60)}` : `${m}:${two(n % 60)}`; };

export function overviewRows(g, me, { asks = [] } = {}) {
  const p = g.P(me), out = [], add = (title, icon, rows) => { if (rows.length) out.push({ title, icon, rows }); };
  add('Help asks', 'help', asks.map((a) => ({ id: `a${a.id}`, icon: a.icon, text: a.text, left: a.left, key: 'Go', act: { ask: a.id } })));
  // your team's sites and next levels: the convoy's way there, or a ruin's repair
  add('Building', 'build', (g.structs ?? []).filter((s) => s.team === p.team && (!s.built || s.up)).map((s) => {
    const h = g.haulers.find((q) => q.kind === 'convoy' && q.to === s.id);
    const left = h ? Math.max(0, Math.hypot(s.x - h.x, s.y - h.y) - 40) / BUILD.convoy : s.fixAt != null ? s.fixAt - g.T : null;
    return { id: `b${s.id}${s.up ?? ''}`, icon: `st-${s.kind}`, text: `${STRUCT[s.kind].name}${s.up ? `, level ${s.up}` : ''}`, left, key: 'Go', act: { go: { x: s.x, y: s.y } } };
  }));
  const fl = [], docked = [];
  for (const f of p.fleets) {
    const s = fleetState(g, f);
    if (s.key === 'docked') { docked.push(f); continue; }
    const fast = s.eta != null && f.boostReady <= g.T;
    fl.push({ id: `f${f.id}${s.key}`, icon: s.icon, text: `Fleet ${f.idx + 1}: ${s.word.toLowerCase()}`, left: s.eta, key: s.key === 'lost' ? null : fast ? 'Speed' : 'Go', act: fast ? { boost: f.id } : { go: { x: f.x, y: f.y } } });
  }
  if (docked.length && !p.defeated) fl.push({ id: 'home', icon: 'docked', text: `Fleet${docked.length > 1 ? 's' : ''} ${docked.map((f) => f.idx + 1).join(', ')} at home`, left: null, key: 'Send', act: { pick: docked.map((f) => f.id) } });
  add('Fleets', 'send', fl);
  add('Mercs', 'merc', (g.merc?.crews[me] ?? []).map((c) => {
    const at = c.mission && g.P(c.seat), rest = !c.mission && c.breakUntil > g.T;
    return { id: `m${c.id}${c.mission ? 'on' : rest ? 'rest' : ''}`, icon: 'merc', text: `${c.name}: ${c.mission ? MISSION_NAMES[c.mission.kind].toLowerCase() : rest ? 'on a break' : 'ready'}`, left: rest ? c.breakUntil - g.T : null, key: at ? 'Go' : rest ? null : 'Call', act: at ? { go: { x: at.x, y: at.y } } : { mercs: true } };
  }));
  return out;
}
// what the tab counts: all that runs, not what waits at home or is ready
export const running = (groups) => groups.reduce((n, q) => n + q.rows.filter((r) => r.id !== 'home' && r.key !== 'Call').length, 0);

const DOTS = `<span class="tri">${'<i></i>'.repeat(6)}</span>`;
export function createOverview({ tab, panel, veil, rows, act }) {
  const first = new Map();   // row id -> the most seconds it ever had left
  let on = false, last = -1e9;
  tab.innerHTML = `${DOTS}<b class="cnt" hidden></b>`; panel.innerHTML = '<h3>Overview</h3><div class="body"></div>';
  const body = panel.querySelector('.body'), cnt = tab.querySelector('.cnt');
  const arrow = () => { (on ? [0, 1, 1, 0, 0, 1] : [1, 0, 0, 1, 1, 0]).forEach((v, i) => tab.firstChild.children[i].classList.toggle('o', !!v)); const t = on ? 'Close the overview' : 'Overview: all that is running'; tab.title = t; tab.setAttribute('aria-label', t); tab.setAttribute('aria-expanded', String(on)); };
  function set(v) { if (v === on) return; on = v; panel.hidden = veil.hidden = !on; tab.classList.toggle('open', on); arrow(); last = -1e9; api.tick(performance.now()); if (!on) body.replaceChildren(); }
  function row(r) {
    let el = body.querySelector(`[data-row="${r.id}"]`);
    if (!el) {
      el = document.createElement('div'); el.className = 'r'; el.dataset.row = r.id;
      el.innerHTML = `${ti(r.icon)}<span class="tx"><span class="nm"></span><small></small><span class="bar"><i></i></span></span><button class="pt-key"></button>`; dotIcons(el);
      el.lastChild.addEventListener('click', () => { const a = el.act; if (a && act(a) !== false) set(false); });
    }
    el.act = r.act;
    const put = (sel, t) => { const q = el.querySelector(sel); if (q.textContent !== t) q.textContent = t; };
    put('.nm', r.text); put('small', r.left == null ? '' : mmss(r.left)); put('button', r.key ?? ''); el.lastChild.hidden = !r.key;
    const top = Math.max(first.get(r.id) ?? 0, r.left ?? 0); first.set(r.id, top);
    const bar = el.querySelector('.bar'); bar.hidden = r.left == null; bar.firstChild.style.width = `${top ? Math.round((1 - r.left / top) * 100) : 0}%`;
    return el;
  }
  function draw(groups) {
    const want = [];
    for (const q of groups) {
      let h = body.querySelector(`[data-group="${q.title}"]`); if (!h) { h = document.createElement('h4'); h.dataset.group = q.title; h.innerHTML = `${ti(q.icon)}<span>${q.title}</span>`; dotIcons(h); }
      want.push(h, ...q.rows.map(row));
    }
    // only what changed moves, so a finger on a key never loses it
    for (const el of [...body.children]) if (!want.includes(el)) el.remove();
    want.forEach((el, i) => { if (body.children[i] !== el) body.insertBefore(el, body.children[i] ?? null); });
  }
  const api = {
    get isOpen() { return on; }, open: () => set(true), close: () => set(false),
    tick(now) {
      if (now - last < 250) return; last = now;
      const groups = rows(), n = running(groups), t = n > 99 ? '99' : String(n);
      if (cnt.textContent !== t) cnt.textContent = t; cnt.hidden = !n || on;
      const ids = new Set(groups.flatMap((q) => q.rows.map((r) => r.id))); for (const k of first.keys()) if (!ids.has(k)) first.delete(k);
      for (const q of groups) for (const r of q.rows) if (r.left != null) first.set(r.id, Math.max(first.get(r.id) ?? 0, r.left));
      if (on) draw(groups);
    },
  };
  tab.addEventListener('click', () => set(!on)); veil.addEventListener('click', () => set(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) set(false); });
  arrow();
  return api;
}
