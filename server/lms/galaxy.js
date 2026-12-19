// Last Man Standing: the chill galaxy on the server, step 2 (docs/lms/galaxy.md). No sockets and
// nothing of Node's: match.js holds the matches, this holds what the galaxy remembers.
//
// Phex's plan: one lockstep match per awake system; a system with nobody in it sleeps after
// EMPTY_S (match.js) and keeps a record of its changes (travel.js systemRecord); people jump along
// lanes (g.jump, a logged command) and land in the next system's match, woken if it slept.
// Phex: "keep the galaxy as copies on phones": the records and where everybody is go to a few
// phones now and then, sealed (seal.js); a server that starts with none asks the phones for theirs.
//
//   const gx = createGalaxy({ seed })
//   gx.gal                     the galaxy (games/lms/galaxy.js)
//   gx.explore                 the exploration phase: jumps go anywhere for nothing (Phex: "for now")
//   gx.person(token)           { team, sys, carry }: where this person is, a new one at their arm's home
//   gx.sleep(m)                a system's match is done: keep its record, and its people's banks
//   gx.out(token, p)           someone left a system: their bank goes with them
//   gx.copy(matches)           everything, for a phone to keep (sealed by the lobby)
//   gx.take(copy, awake)       a phone's copy: the newer records win, awake systems keep theirs
//   gx.at                      when the galaxy last changed (ms); 0: knows nothing yet
//   gx.find(team, sys, by)     discovery: a team's first visit to a system (by: who), true when it is new
//   gx.foundOf(team)           the systems that team has found, its home first
//   gx.open(team, wall, by)    the walls (walls.js): that team opened it, true when it is new
//   gx.openOf(team)            the walls open for that team
//   gx.shut(team, from, to)    the walls a jump would go through that are shut for that team ([] while exploring)

import { buildGalaxy } from '../../games/lms/galaxy.js';
import { TEAMS } from '../../games/lms/rules.js';
import { carryOf, cleanCarry, systemRecord } from '../../games/lms/travel.js';
import { crossing, border, WALL_IDS } from '../../games/lms/walls.js';

export const MAX_AWAKE = 24;     // systems awake at once (choice: each runs its whole world every tick)

export function createGalaxy({ seed = 1, explore = true } = {}) {
  const gal = buildGalaxy(seed);
  const records = new Map();   // system id -> { at, ...systemRecord }
  const people = new Map();    // token -> { team, sys, carry }
  // discovery (step 2, choice: per team, Phex's scout plan "reveals systems for team"): team -> Map system -> who found it
  const found = TEAMS.map((t) => new Map([[gal.homes[t.id], null]]));
  // the walls each team has opened: team -> Map wall -> who opened it (Phex: openings count for newcomers)
  const opened = TEAMS.map(() => new Map());
  let at = 0;
  const gx = {
    gal, seed, records, people, explore, found,
    find(team, sys, by) {
      const f = found[team];
      if (!f || !gal.systems[sys] || f.has(sys)) return false;
      f.set(sys, by ?? null); at = Date.now();
      return true;
    },
    foundOf: (team) => [...(found[team]?.keys() ?? [])],
    opened,
    open(team, wall, by) {
      const o = opened[team];
      if (!o || !WALL_IDS.includes(wall) || o.has(wall)) return false;
      o.set(wall, by ?? null); at = Date.now();
      return true;
    },
    openOf: (team) => [...(opened[team]?.keys() ?? [])],
    shut: (team, from, to) => (explore ? [] : [...border(gal, team, to), ...crossing(gal, from, to).filter((w) => !opened[team]?.has(w))]),
    get at() { return at; },
    // a newcomer joins the team with the fewest people in the galaxy (choice) and starts at its home
    person(token) {
      let p = people.get(token);
      if (!p) {
        const n = TEAMS.map((t) => [...people.values()].filter((q) => q.team === t.id).length), team = n.indexOf(Math.min(...n));
        people.set(token, (p = { team, sys: gal.homes[team], carry: null }));
        at = Date.now();
      }
      return p;
    },
    moved(token, sys, carry) { const p = people.get(token); if (p) { p.sys = sys; p.carry = carry; at = Date.now(); } },
    seated(token) { const p = people.get(token); if (p) p.carry = null; },
    out(token, pl) { const p = people.get(token); if (p && !pl.away) { p.carry = carryOf(pl); at = Date.now(); } },
    sleep(m) {
      for (const [token, s] of m.seats) gx.out(token, m.g.P(s.pid));
      records.set(m.sys, { at: Date.now(), ...systemRecord(m.g) });
      at = Date.now();
    },
    record: (id) => records.get(id) ?? null,
    copy(matches) {
      const rec = new Map(records), who = new Map([...people].map(([t, p]) => [t, { ...p }]));
      for (const m of matches) {
        if (m.sys == null || m.g.over) continue;
        rec.set(m.sys, { at: Date.now(), ...systemRecord(m.g) });
        for (const [token, s] of m.seats) { const p = who.get(token), pl = m.g.P(s.pid); if (p && !pl.away) p.carry = carryOf(pl); }
      }
      return { galaxy: seed, layout: gal.layout, at: Date.now(), systems: [...rec], people: [...who], found: found.map((f) => [...f]), opened: opened.map((o) => [...o]) };
    },
    // a phone's copy: only for this galaxy and its layout (a copy of the spiral arms is not taken); what is newer here stays (choice: also across rules versions,
    // a record is only structures, banks and deposits)
    take(c, awake = () => false) {
      if (!c || c.galaxy !== seed || c.layout !== gal.layout || !Array.isArray(c.systems) || !Array.isArray(c.people)) return false;
      for (const e of c.systems) {
        if (!Array.isArray(e) || !Number.isInteger(e[0]) || !gal.systems[e[0]] || !e[1] || typeof e[1] !== 'object') continue;
        const [id, r] = e, have = records.get(id);
        if (!awake(id) && (!have || (r.at ?? 0) > have.at)) records.set(id, { ...r, at: r.at ?? 0 });
      }
      for (const e of c.people) {
        if (!Array.isArray(e) || typeof e[0] !== 'string' || !/^[0-9a-f]{32}$/.test(e[0]) || people.has(e[0])) continue;
        const p = e[1] ?? {};
        if (!TEAMS.some((t) => t.id === p.team) || !gal.systems[p.sys]) continue;
        people.set(e[0], { team: p.team, sys: p.sys, carry: cleanCarry(p.carry) });
      }
      if (Array.isArray(c.found)) c.found.forEach((list, team) => { if (found[team] && Array.isArray(list)) for (const e of list) if (Array.isArray(e) && gal.systems[e[0]] && !found[team].has(e[0])) found[team].set(e[0], typeof e[1] === 'string' ? e[1].slice(0, 16) : null); });
      if (Array.isArray(c.opened)) c.opened.forEach((list, team) => { if (opened[team] && Array.isArray(list)) for (const e of list) if (Array.isArray(e) && WALL_IDS.includes(e[0]) && !opened[team].has(e[0])) opened[team].set(e[0], typeof e[1] === 'string' ? e[1].slice(0, 16) : null); });
      at = Math.max(at, c.at ?? 0);
      return true;
    },
  };
  return gx;
}
