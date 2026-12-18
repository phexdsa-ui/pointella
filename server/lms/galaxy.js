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

import { buildGalaxy } from '../../games/lms/galaxy.js';
import { TEAMS } from '../../games/lms/rules.js';
import { carryOf, cleanCarry, systemRecord } from '../../games/lms/travel.js';

export const MAX_AWAKE = 24;     // systems awake at once (choice: each runs its whole world every tick)

export function createGalaxy({ seed = 1, explore = true } = {}) {
  const gal = buildGalaxy(seed);
  const records = new Map();   // system id -> { at, ...systemRecord }
  const people = new Map();    // token -> { team, sys, carry }
  let at = 0;
  const gx = {
    gal, seed, records, people, explore,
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
      return { galaxy: seed, at: Date.now(), systems: [...rec], people: [...who] };
    },
    // a phone's copy: only for this galaxy; what is newer here stays (choice: also across rules versions,
    // a record is only structures, banks and deposits)
    take(c, awake = () => false) {
      if (!c || c.galaxy !== seed || !Array.isArray(c.systems) || !Array.isArray(c.people)) return false;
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
      at = Math.max(at, c.at ?? 0);
      return true;
    },
  };
  return gx;
}
