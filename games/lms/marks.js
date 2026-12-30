// Last Man Standing: flags on the map (docs/lms/flags.md). Phex: "we need flags (positional marker) of different kinds".
// The rules' part, no page in here. In the code a flag on the map is a *mark*: FLAGS (rules.js) are the flagships.
//
//   event    where something starts, at a time of day (Chill): stands until EVENT_AFTER s after it
//   tp       "teleport here (+ player number)": a numbered place, one player takes it
//   prime    the primary target: an enemy mothership or fleet, a monster, a pirate; it moves along; one a team
//   rally    fleets gather here for one attack in formation (rally.js)
//   defend   hold this: a mothership of the team, a structure, or a spot
//   (your own flags stay on your phone: createKept in places.js)
//
//   g.marks                          [{ id, kind, by, team, x, y, T, until, on, n, who, at, what }]
//   g.plant(pid, kind, x, y, o)      o: { on: { kind, id } } for prime and defend; { at (ms, the clock), left (s until then), what } for event
//   g.mayPlant(pid, kind)            null, or why not: the team's and the player's own limit
//   g.unplant(pid, id)               your own; one whose planter is gone: anyone in the team
//   g.claim(pid, id)                 take a numbered place, or give yours back
//   g.marksFor(team, now)            what a team sees
// Events: mark, markGone { id, kind, why: 'down' | 'time' | 'target' | 'landed' | 'started' }, markClaim.
import { t as txt } from '../../ui/text.js';

export const MARK = Object.freeze({
  // s: how long; max: at once in a team; each: at once from one player
  event: { max: 3, each: 1 }, tp: { s: 600, max: 9, each: 5 }, prime: { s: 180, max: 1, each: 1 }, defend: { s: 300, max: 3, each: 2 }, rally: { s: 600, max: 2, each: 1 },
});
export const MARK_EACH = 5;   // and all kinds together from one player: Phex, "there must be a limit"
export const MARK_IDS = Object.keys(MARK);
export const EVENT_AFTER = 1800, EVENT_AHEAD = 7 * 86400, EVENT_SOON = 60, LANDED_R = 260;
// what an event flag is for; the roadmap's own events (feature 6) join this list
export const MARK_EVENTS = Object.freeze({
  meet: { icon: 'people', name: () => txt('Meeting') }, monster: { icon: 'monster', name: () => txt('Monster Hunt') }, pirates: { icon: 'pirates', name: () => txt('Pirate Hunt') },
  defend: { icon: 'defend', name: () => txt('Defense') }, attack: { icon: 'attack', name: () => txt('Attack') },
});

export function installMarks(g, { ev, yes, no, newId, chill, clamp }) {
  g.marks = [];
  const alive = (o) => {   // where a mark's target is now; null: gone
    if (o.kind === 'ms') { const p = g.P(o.id); return p && !p.defeated && !p.away ? p : null; }
    if (o.kind === 'fleet') { const f = g.F(o.id); return f && f.ships > 0 && f.state !== 'home' ? f : null; }
    if (o.kind === 'monster') { const m = g.M(o.id); return m?.alive ? m : null; }
    if (o.kind === 'pirate') return (g.pirates ?? []).find((p) => p.id === o.id) ?? null;
    if (o.kind === 'struct') return (g.structs ?? []).find((s) => s.id === o.id) ?? null;
    return null;
  };
  const foe = (p, o) => (o.kind === 'ms' ? g.hostile(p.id, o.id) : o.kind === 'fleet' ? g.hostile(p.id, g.F(o.id).owner) : o.kind === 'monster' || o.kind === 'pirate');
  const ours = (p, o) => (o.kind === 'ms' ? g.P(o.id).team === p.team : o.kind === 'struct' && alive(o)?.team === p.team);
  const drop = (m, why) => { const i = g.marks.indexOf(m); if (i < 0) return; g.marks.splice(i, 1); ev({ type: 'markGone', id: m.id, kind: m.kind, team: m.team, by: m.by, why, x: m.x, y: m.y }); };

  // instead: the flag that would go for the new one
  g.mayPlant = (pid, kind, instead = null) => {
    const K = MARK[kind], team = g.marks.filter((m) => m !== instead && m.team === g.P(pid).team), mine = team.filter((m) => m.by === pid);
    if (kind !== 'prime' && team.filter((m) => m.kind === kind).length >= K.max) return txt('your team has {n} of these already', { n: K.max });   // a new target takes the old one's place
    if (kind !== 'prime' && mine.filter((m) => m.kind === kind).length >= K.each) return txt('you have {n} of these already', { n: K.each });
    if (mine.filter((m) => kind !== 'prime' || m.kind !== 'prime').length >= MARK_EACH) return txt('you have {n} flags already: take one down', { n: MARK_EACH });
    return null;
  };
  g.plant = (pid, kind, x, y, o = {}) => {
    const p = g.P(pid), K = MARK[kind];
    if (!p || p.away || g.over || g.phase !== 'play') return no(txt('not now'));
    if (!K) return no(txt('no such flag'));
    if (p.defeated) return no(txt('your mothership is down'));
    let on = null, at = { ...clamp(x, y) }, more = {};
    if (kind === 'prime') {
      if (!o.on || !alive(o.on) || !foe(p, o.on)) return no(txt('it goes on an enemy, a monster or a pirate'));
      on = { kind: o.on.kind, id: o.on.id };
    } else if (kind === 'defend' && o.on && alive(o.on) && ours(p, o.on)) on = { kind: o.on.kind, id: o.on.id };
    if (kind === 'event') {
      if (!chill) return no(txt('only in Chill'));
      if (!(o.left >= EVENT_SOON)) return no(txt('that time is over'));
      if (o.left > EVENT_AHEAD) return no(txt('at most 7 days ahead'));
      more = { at: o.at, what: Object.hasOwn(MARK_EVENTS, o.what) ? o.what : 'meet' };
    }
    if (on) { const t = alive(on); at = { x: t.x, y: t.y }; }
    const same = g.marks.filter((m) => m.team === p.team && m.kind === kind);
    const again = kind !== 'prime' && on && same.find((m) => m.on?.kind === on.kind && m.on.id === on.id) || null, why = g.mayPlant(pid, kind, again);
    if (why) return no(why);
    if (kind === 'prime') for (const m of same) drop(m, 'down');   // one a team: the newest counts
    else if (again) drop(again, 'down');   // the same thing again: its time starts anew
    if (kind === 'tp') { let n = 1; while (same.some((m) => m.n === n)) n++; more = { n, who: null }; }
    if (kind === 'rally') more = { in: [], attack: null };
    const m = { id: newId(), kind, by: pid, team: p.team, x: at.x, y: at.y, T: g.T, until: g.T + (kind === 'event' ? o.left + EVENT_AFTER : K.s), on, ...more };
    g.marks.push(m);
    ev({ type: 'mark', id: m.id, kind, by: pid, team: p.team, x: m.x, y: m.y, ...(m.n && { n: m.n }), ...(m.what && { what: m.what, at: m.at }) });
    return yes({ id: m.id });
  };
  g.unplant = (pid, id) => {
    const p = g.P(pid), m = g.marks.find((q) => q.id === id);
    if (!p || !m || m.team !== p.team) return no(txt('no such flag'));
    const by = g.P(m.by);
    if (m.by !== pid && by && !by.away && !by.bot && !by.defeated) return no(txt('{name} planted it', { name: by.name }));
    drop(m, 'down');
    return yes();
  };
  g.claim = (pid, id) => {
    const p = g.P(pid), m = g.marks.find((q) => q.id === id);
    if (!p || p.away || p.defeated || !m || m.team !== p.team || m.kind !== 'tp') return no(txt('no such flag'));
    if (m.who != null && m.who !== pid) return no(txt('{name} has that place', { name: g.P(m.who).name }));
    const had = m.who === pid;
    for (const q of g.marks) if (q.who === pid) q.who = null;   // one place a player
    m.who = had ? null : pid;
    ev({ type: 'markClaim', id, pid, team: p.team, n: m.n, on: !had, x: m.x, y: m.y });
    return yes({ on: !had, n: m.n });
  };
  g.marksFor = (team, now = Date.now()) => g.marks.filter((m) => m.team === team && !(m.at && now > m.at + EVENT_AFTER * 1000));

  const copy = (m) => ({ ...m, on: m.on && { ...m.on }, ...(m.in && { in: m.in.map((i) => ({ ...i })), attack: m.attack && { ...m.attack, to: { ...m.attack.to } } }) });
  return {
    alive, drop,
    tick() {
      for (const m of [...g.marks]) {
        if (g.T >= m.until && !m.attack) { drop(m, 'time'); continue; }
        if (m.on) { const t = alive(m.on); if (!t) { drop(m, 'target'); continue; } m.x = t.x; m.y = t.y; }
        if (m.who != null) {
          const p = g.P(m.who);
          if (!p || p.away || p.defeated) m.who = null;
          else if (!p.tpTo && Math.hypot(p.x - m.x, p.y - m.y) < LANDED_R) drop(m, 'landed');   // they are there: it has done its job
        }
      }
    },
    save: () => g.marks.map(copy),
    load(list) { g.marks = (list ?? []).map(copy); },
  };
}

// a galaxy system that slept (travel.js): only its event flags are worth keeping, their end counted again by the clock
export function wakeMarks(list, T, now = Date.now()) {
  return (list ?? []).filter((m) => m.kind === 'event' && now < m.at + EVENT_AFTER * 1000).map((m) => ({ ...m, until: T + (m.at - now) / 1000 + EVENT_AFTER }));
}
