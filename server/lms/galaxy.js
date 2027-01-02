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
//   gx.person(token, want)     { team, sys, carry }: where this person is, a new one at their arm's home (want: the team they chose)
//   gx.turn(token, team)       another team (the start screen's factions): to its island's home; the people whose Wing it changed
//   gx.idOf(token)             their public id: a token is a login and never goes to another phone
//   gx.sleep(m)                a system's match is done: keep its record, and its people's banks
//   gx.out(token, p, T, g)     someone left a system (its clock T, its game g): their bank and mercs go with them
//   gx.copy(matches)           everything, for a phone to keep (sealed by the lobby)
//   gx.take(copy, awake)       a phone's copy: the newer records win, awake systems keep theirs
//   gx.at                      when the galaxy last changed (ms); 0: knows nothing yet
//   gx.find(token, sys)        discovery: this person's first visit to a system, true when it is new (people: known, a list of ids)
//   gx.scan(token, sys, k) / scansOf(token, sys)   the planets and moons they scanned (people: scans, a list for each system; games/lms/scan.js)
//   gx.foundOf(token)          the systems they know, their home first (travel.js startsOf, then known)
//   gx.jumpOf(token, to)       what a jump there is for them: {} known, { fresh, lit } a discovery, null: no lane from what they know
//   gx.light(team)             a repaired beacon lights the core for that team: no points to discover there; true when it is new
//   gx.open(team, wall, by)    the walls (walls.js): that team opened it, true when it is new
//   gx.beat(token)             this person fought a Warden that went down: the line is open for them (people: warden), true when it is new
//   gx.openOf(token)           the walls open for them
//   gx.shut(token, from, to)   the walls a jump would go through that are shut for them (only the Warden line while exploring)
//   gx.builder(sys, sid, token)  who built a structure (the 🏗 page's Mine across systems, docs/lms/built.md)
//   gx.seatFor(sys, token, g)    the seat that built that person's structures there: theirs again when it wakes
//   gx.builtOf(team, token, matches, sys)  the 🏗 page: the team's systems with something built, and system sys's structures
//   gx.prizeOf(sys) / gx.prizeCounts() / gx.takePrize(sys, team)   step 4b (war.js): who holds the prize systems
//   gx.score(team, pts) / gx.warTick(dt) / gx.warOf()               the war score: +1 an hour a prize, +5 a mothership beaten
//   gx.wings                   the Wings (server/lms/wings.js, docs/lms/wings.md): kept in the copy too
//   gx.hallFor(sys, token)     the Wing hall that stands in system sys for that person (docs/lms/wings.md step 3), else null:
//                              a hall place shows the Wing ranked there; the own-hall system shows the person's own Wing's
//                              hall when it has no place (Phex: "you only see your own there if you got no other")
//   gx.looksOf(token)          step 4b: the looks a person owns and wears (treasure.js), kept here and in the copy;
//   gx.setCommander(token, m)  who a person is (docs/gear.md): true when others see something new; gx.commanders: the Map;
//   gx.cmdOf(token)            their commander as others see them, only with pieces they own; null: not shown
//   gx.decoOf(token)           what others see of them (null: none yet); gx.looks: the Map
//   gx.hallsOf(team)           [[sys, tag, name], ...] the team's places that have a hall (the galaxy map)

import { TAKES, buildGalaxy } from '../../games/lms/galaxy.js';
import { TEAMS } from '../../games/lms/rules.js';
import { STRUCT, DECAY, kOf, decayOf, decayList, lastsFor, worn } from '../../games/lms/build.js';
import { cleanScans } from '../../games/lms/scan.js';
import { carryOf, cleanCarry, nextTo, startsOf, systemRecord } from '../../games/lms/travel.js';
import { passPoints } from '../../games/lms/points.js';
import { passStaff } from '../../games/lms/staff.js';
import { shutWalls, WALL_IDS } from '../../games/lms/walls.js';
import { WAR } from '../../games/lms/war.js';
import { createWings, createIds } from './wings.js';
import { guardCount } from '../../games/lms/guard.js';
import { newCollection, cleanCollection, decoOf, ownsGear } from '../../games/lms/treasure.js';
import { cleanMissions, freshMissions } from '../../games/lms/missions.js';
import { cleanSent, seenBy } from '../../games/lms/commander.js';

export const MAX_AWAKE = 24;     // systems awake at once (choice: each runs its whole world every tick)

export function createGalaxy({ seed = 1, explore = true, now = () => Date.now() } = {}) {   // now: the Wings' clock (tests)
  const gal = buildGalaxy(seed);
  const records = new Map();   // system id -> { at, ...systemRecord }
  const scansIn = (o) => { const all = o && typeof o === 'object' ? Object.entries(o).map(([i, list]) => [i, cleanScans(list)]).filter(([i, list]) => /^\d+$/.test(i) && gal.systems[i] && list.length) : []; return all.length ? { scans: Object.fromEntries(all) } : {}; };   // from a copy
  const people = new Map();    // token -> { team, sys, carry, known: [system ids], warden: true }   known, warden: only once there is something
  const lit = new Set();       // the teams whose beacon lights the core
  const prizes = new Map(), war = TEAMS.map(() => 0);   // sys -> the team that holds it; each team's war score (step 4b)
  // the walls each team has opened: team -> Map wall -> who opened it (Phex: openings count for newcomers)
  const opened = TEAMS.map(() => new Map());
  let at = 0;
  // the 🏗 page (step 3): who built what ("sys:id" -> token; a seat's number changes when a system wakes again)
  // and when one of a team's structures last lost health ("sys:id" -> [hp, ms])
  const builders = new Map(), seen = new Map();
  const ids = createIds();   // token -> public id: what other phones may know of a person
  const wings = createWings({ now, seen: (token) => gx.cmdOf(token), idOf: ids.of, crowd: () => people, guards: (team) => guardCount(gal, team) });
  const commanders = new Map();   // token -> { who, gear, scheme, glow, show } (commander.js cleanSent)
  const looks = new Map();     // token -> the looks out of their treasures (treasure.js, wings.md step 4b)
  const isTeam = (t) => TEAMS.some((x) => x.id === t);
  const fell = [], warned = new Map();   // what fell apart asleep, for the mail: { token, sys, kind, x, y }; "sys:id" -> 'half' | 'soon', already said
  const SOON = 6 * 3600;   // seconds before it is gone: the second warning (choice)
  const HIT_MS = 10000;   // lost health in the last 10 s: under attack (choice)
  const gx = {
    gal, seed, records, people, explore, wings, looks, commanders, now, idOf: ids.of,
    keepIds: ids.take,   // the public ids the server kept (people.js), before any copy
    setCommander(token, m) {
      const was = JSON.stringify(gx.cmdOf(token)), c = cleanSent(m);
      if (c) commanders.set(token, c); else commanders.delete(token);
      return JSON.stringify(gx.cmdOf(token)) !== was;
    },
    cmdOf: (token) => seenBy(commanders.get(token), (piece) => (piece === 'banner' ? wings.of(token) != null : ownsGear(looks.get(token), piece)), wings.crestOf(token)),
    looksOf(token) { if (!looks.has(token)) looks.set(token, newCollection()); return looks.get(token); },
    decoOf: (token) => (looks.has(token) ? decoOf(looks.get(token)) : null),
    find(token, sys) {
      const p = people.get(token);
      if (!p || !gal.systems[sys] || gx.knows(token, sys)) return false;
      (p.known ??= []).push(sys); at = Date.now();
      return true;
    },
    scan(token, sys, k) { const p = people.get(token); if (!p) return; ((p.scans ??= {})[sys] ??= []).push(k); at = Date.now(); },
    // the daily missions (games/lms/missions.js): theirs, and that they changed
    missionsOf(token) { const p = people.get(token); return p ? (p.missions ??= freshMissions()) : null; },
    touched() { at = Date.now(); },
    scansOf: (token, sys) => people.get(token)?.scans?.[sys] ?? [],
    knows(token, sys) { const p = people.get(token); return !!p && (!!p.known?.includes(sys) || startsOf(gal, p.team).includes(sys)); },
    foundOf(token) { const p = people.get(token); return p ? [...new Set([...startsOf(gal, p.team), ...(p.known ?? [])])] : []; },
    jumpOf(token, to) {
      if (gx.knows(token, to)) return {};
      const known = new Set(gx.foundOf(token));
      return nextTo(gal, (i) => known.has(i), to) ? { fresh: true, ...(gx.isLit(token) && gal.systems[to].zone === 'core' && { lit: true }) } : null;
    },
    light(team) { if (!isTeam(team) || lit.has(team)) return false; lit.add(team); at = Date.now(); return true; },
    isLit: (token) => lit.has(people.get(token)?.team),
    hallFor(sys, token) {
      const s = gal.systems[sys]; if (!s || (s.hall == null && s.own == null)) return null;
      const places = wings.places(s.arm);
      if (s.hall != null) { const w = places[s.hall - 1]; return w ? { ...w, place: s.hall } : null; }
      const mine = wings.hallOf(wings.of(token));
      return mine && mine.team === s.arm && !places.some((w) => w.id === mine.id) ? { ...mine, place: 0 } : null;
    },
    hallsOf: (team) => (gal.halls?.[team] ?? []).map((sys, i) => [sys, wings.places(team)[i]]).filter((e) => e[1]).map(([sys, w]) => [sys, w.tag, w.name]),
    opened,
    open(team, wall, by) {
      const o = opened[team];
      if (!o || !WALL_IDS.includes(wall) || wall === 'warden' || o.has(wall)) return false;
      o.set(wall, by ?? null); at = Date.now();
      return true;
    },
    beat(token) { const p = people.get(token); if (!p || p.warden) return false; p.warden = true; at = Date.now(); return true; },
    openOf(token) { const p = people.get(token); return p ? WALL_IDS.filter((w) => (w === 'warden' ? p.warden : opened[p.team].has(w))) : []; },
    // step 4b (war.js): who holds each prize system, and each team's war score
    prizeOf: (sys) => prizes.get(sys) ?? -1,
    prizeCounts: () => TEAMS.map((t) => [...prizes.values()].filter((v) => v === t.id).length),
    takePrize(sys, team) { if (!gal.systems[sys]?.prize || prizes.get(sys) === team) return false; prizes.set(sys, team); at = Date.now(); return true; },
    score(team, pts) { if (war[team] !== undefined && pts > 0) { war[team] += pts; at = Date.now(); } },
    // each held prize: WAR.scoreHour an hour
    warTick(dt) { for (const t of prizes.values()) war[t] += WAR.scoreHour * dt / 3600; },
    warOf: () => ({ war: war.map((v) => Math.floor(v)), prizes: [...prizes] }),
    shut(token, from, to) { const open = gx.openOf(token); return shutWalls(gal, people.get(token)?.team, from, to, (w) => open.includes(w), explore); },
    get at() { return at; },
    // a newcomer joins the team they chose on the start screen, else the one with the fewest people in the galaxy (choice), and starts at its home
    person(token, want = null) {
      let p = people.get(token);
      if (!p) {
        const n = TEAMS.map((t) => [...people.values()].filter((q) => q.team === t.id).length), team = isTeam(want) ? want : n.indexOf(Math.min(...n));
        people.set(token, (p = { team, sys: gal.homes[team], carry: null }));
        at = Date.now();
      }
      return p;
    },
    // another faction (docs/lms/start-screen.md): your bank, treasures and mercs come along, your buildings stay with the
    // old team and you leave its Wing, which is that team's (choices)
    turn(token, team) {
      const p = people.get(token);
      if (!p || !isTeam(team) || p.team === team) return [];
      const left = wings.act(token, p.team, '', { do: 'leave' });
      p.team = team; p.sys = gal.homes[team]; at = Date.now();
      return left.ok ? left.touched : [];
    },
    // a person's data goes (docs/lms/mail.md): what they built stays with the team, nobody's
    erase(token) {
      const p = people.get(token), left = p ? wings.act(token, p.team, '', { do: 'leave' }) : null;
      wings.erase(token);
      for (const m of [people, commanders, looks]) m.delete(token);
      for (const [key, t] of builders) if (t === token) builders.delete(key);
      ids.erase(token); at = Date.now();
      return left?.ok ? left.touched.filter((t) => t !== token) : [];
    },
    // a person's key is another one now (people.js): everything of theirs goes along
    rekey(was, token) {
      for (const m of [people, commanders, looks]) if (m.has(was)) { m.set(token, m.get(was)); m.delete(was); }
      for (const [key, t] of builders) if (t === was) builders.set(key, token);
      ids.rekey(was, token); wings.rekey(was, token);
      at = Date.now();
    },
    moved(token, sys, carry) { const p = people.get(token); if (p) { p.sys = sys; p.carry = carry; p.out = now(); at = Date.now(); } },
    seated(token) { const p = people.get(token); if (p) p.carry = null; },
    out(token, pl, T = 0, g = null) { const p = people.get(token); if (p && !pl.away) { p.carry = carryOf(pl, T, g); p.out = now(); at = Date.now(); } },
    // what somebody brings along when they come back: their points went on coming while they were away (points.js)
    carryIn(token) { const p = people.get(token); if (!p?.carry) return null; if (p.carry.pts && p.out) { const s = Math.max(0, now() - p.out) / 1000; passPoints(p.carry.pts, s); if (p.carry.staff) passStaff(p.carry.staff, s); } p.out = now(); return p.carry; },
    sleep(m) {
      for (const [token, s] of m.seats) gx.out(token, m.g.P(s.pid), m.g.T, m.g);
      records.set(m.sys, { at: Date.now(), wore: now(), ...systemRecord(m.g) });
      at = Date.now();
    },
    record(id) { gx.wear(id); return records.get(id) ?? null; },
    // everything built wears down in real time, also in a sleeping system (build.js DECAY). wore: up to when it has; a record from before this starts now
    wear(id) {
      const r = records.get(id), t = now(); if (!r || t - (r.wore ?? 0) < 1000) return;
      const { left, gone } = decayList(r.structs, r.wore == null ? 0 : (t - r.wore) / 1000), ids = new Set(gone.map((s) => s.id));
      records.set(id, { ...r, wore: t, structs: left, ...(ids.size && { haulers: (r.haulers ?? []).filter((h) => !ids.has(h.to) && !ids.has(h.from)) }) });
      for (const s of gone) gx.lost(id, s);
    },
    lost(sys, s) { const key = `${sys}:${s.id}`, token = builders.get(key); if (token) fell.push({ token, sys, kind: s.kind, x: s.x, y: s.y }); builders.delete(key); warned.delete(key); seen.delete(key); },
    fellApart: () => fell.splice(0),
    // what this person built and still stands, for their team: [{ sys, s, m }], m: its match when it is awake
    thingsOf(token, matches) {
      const team = people.get(token)?.team, live = new Map(matches.filter((m) => m.sys != null && !m.g.over).map((m) => [m.sys, m])), out = [];
      for (const [key, t] of builders) {
        if (t !== token) continue;
        const cut = key.indexOf(':'), sys = Number(key.slice(0, cut)), id = Number(key.slice(cut + 1)), m = live.get(sys);
        const s = (m ? m.g.structs : records.get(sys)?.structs ?? []).find((x) => x.id === id);
        if (s && s.team === team) out.push({ sys, s, m: m ?? null });
      }
      return out;
    },
    // a sleeping system's structure mended at once
    mendAsleep(sys, id) { const r = records.get(sys); if (!r) return; records.set(sys, { ...r, at: Date.now(), structs: r.structs.map((s) => (s.id === id ? { ...s, hp: kOf(s).hp, rep: null, repHp: null } : s)) }); at = Date.now(); },
    // what needs its owner, said once each: [{ token, sys, s, what: 'half' | 'soon' }]
    warnings(matches) {
      const out = [];
      for (const token of new Set(builders.values())) for (const { sys, s } of gx.thingsOf(token, matches)) {
        if (!s.built || !STRUCT[s.kind]) continue;
        const key = `${sys}:${s.id}`, w = worn(s), what = s.rep > 0 || w === 'fine' ? null : lastsFor(s) < SOON ? 'soon' : 'half', was = warned.get(key);
        if (!what) { warned.delete(key); continue; }
        if (was === what || was === 'soon') continue;
        warned.set(key, what); out.push({ token, sys, s, what });
      }
      return out;
    },
    builders,
    // the seats whose structures other people built in system sys
    seatsOfOthers(sys, token, g) {
      const out = new Set();
      for (const [key, t] of builders) {
        if (t === token || !key.startsWith(`${sys}:`)) continue;
        const st = g.structs.find((x) => x.id === Number(key.slice(key.indexOf(':') + 1)));
        if (st) out.add(st.owner);
      }
      return out;
    },
    // the seat that built this token's structures in system sys (g: that system's game), else null
    seatFor(sys, token, g) {
      for (const [key, t] of builders) {
        if (t !== token || !key.startsWith(`${sys}:`)) continue;
        const st = g.structs.find((x) => x.id === Number(key.slice(key.indexOf(':') + 1)));
        if (st) return st.owner;
      }
      return null;
    },
    builder(sys, sid, token) { if (Number.isInteger(sys) && Number.isInteger(sid) && typeof token === 'string') builders.set(`${sys}:${sid}`, token); },
    // every system with something of the team's: [{ sys, n, mine, hurt, hit, awake, people }], the ones that need you
    // first (under attack, then hurt), then by count; and for sys its structures
    builtOf(team, token, matches, sys = null) {
      const now = Date.now(), live = new Map(matches.filter((m) => m.sys != null && !m.g.over).map((m) => [m.sys, m]));
      const ids = new Set([...records.keys(), ...live.keys()]), out = [];
      let shown = null;
      for (const id of ids) {
        const m = live.get(id), list = (m ? m.g.structs : records.get(id)?.structs ?? []).filter((s) => s.team === team);
        if (!list.length) continue;
        const one = list.map((s) => {
          const key = `${id}:${s.id}`, was = seen.get(key);
          let hitAt = was?.[1] ?? 0;
          if (m && was && s.hp < was[0] - 0.01 - (STRUCT[s.kind] ? decayOf(s, (now - was[2]) / 1000) * 1.1 : 0)) hitAt = now;   // more than it wears down by itself
          if (m) seen.set(key, [s.hp, hitAt, now]);
          const max = STRUCT[s.kind] ? kOf(s).hp : s.hp;
          return { id: s.id, kind: s.kind, hp: Math.ceil(s.hp), built: !!s.built, x: Math.round(s.x), y: Math.round(s.y), ...(s.fixAt != null && { fixAt: s.fixAt }),
            ...(s.since != null && { since: s.since }), ...(s.store != null && { store: Math.floor(s.store) }), ...(s.lv > 1 && { lv: s.lv }), ...(s.up && { up: s.up }), mine: builders.get(key) === token, hurt: s.built && s.hp < max * DECAY.half, hit: now - hitAt < HIT_MS, ...(s.rep > 0 && { rep: 1 }) };
        });
        const people = m ? m.g.players.filter((p) => p.team === team && !p.bot && !p.away).length : 0;
        out.push({ sys: id, n: one.length, mine: one.filter((s) => s.mine).length, hurt: one.filter((s) => s.hurt).length, hit: one.filter((s) => s.hit).length, awake: !!m, people });
        if (id === sys) shown = { sys: id, T: m ? m.g.T : records.get(id)?.T ?? 0, structs: one };
      }
      out.sort((a, b) => (b.hit > 0) - (a.hit > 0) || (b.hurt > 0) - (a.hurt > 0) || b.n - a.n || a.sys - b.sys);
      return { systems: out, shown };
    },
    copy(matches) {
      const rec = new Map(records), who = new Map([...people].map(([t, p]) => [t, { ...p }]));
      for (const m of matches) {
        if (m.sys == null || m.g.over) continue;
        rec.set(m.sys, { at: Date.now(), wore: now(), ...systemRecord(m.g) });
        for (const [token, s] of m.seats) { const p = who.get(token), pl = m.g.P(s.pid); if (p && !pl.away) { p.carry = carryOf(pl, m.g.T, m.g); p.out = now(); } }
      }
      return { galaxy: seed, layout: gal.layout, at: Date.now(), systems: [...rec], people: [...who], lit: [...lit], opened: opened.map((o) => [...o]), builders: [...builders], warned: [...warned], prizes: [...prizes], war: [...war], wings: wings.copy(), looks: [...looks], commanders: [...commanders], ids: ids.copy() };
    },
    // a phone's copy: only for this galaxy and its layout, or one that only had fewer systems (TAKES; a copy of the spiral arms is not taken); what is newer here stays (choice: also across rules versions,
    // a record is only structures, banks and deposits)
    take(c, awake = () => false) {
      if (!c || c.galaxy !== seed || !TAKES.includes(c.layout) || !Array.isArray(c.systems) || !Array.isArray(c.people)) return false;
      for (const e of c.systems) {
        if (!Array.isArray(e) || !Number.isInteger(e[0]) || !gal.systems[e[0]] || !e[1] || typeof e[1] !== 'object') continue;
        const [id, r] = e, have = records.get(id);
        if (!awake(id) && (!have || (r.at ?? 0) > have.at)) records.set(id, { ...r, at: r.at ?? 0 });
      }
      for (const e of c.people) {
        if (!Array.isArray(e) || typeof e[0] !== 'string' || !/^[0-9a-f]{32}$/.test(e[0]) || people.has(e[0])) continue;
        const p = e[1] ?? {};
        if (!TEAMS.some((t) => t.id === p.team) || !gal.systems[p.sys]) continue;
        people.set(e[0], { team: p.team, sys: p.sys, carry: cleanCarry(p.carry), ...(typeof p.out === 'number' && p.out > 0 && { out: Math.min(p.out, now()) }),
          ...(Array.isArray(p.known) && p.known.length && { known: [...new Set(p.known.filter((i) => Number.isInteger(i) && gal.systems[i]))] }), ...(p.warden === true && { warden: true }), ...scansIn(p.scans), ...(p.missions && { missions: cleanMissions(p.missions) }) });
      }
      if (Array.isArray(c.lit)) for (const t of c.lit) if (isTeam(t)) lit.add(t);
      if (Array.isArray(c.opened)) c.opened.forEach((list, team) => { if (opened[team] && Array.isArray(list)) for (const e of list) if (Array.isArray(e) && WALL_IDS.includes(e[0]) && e[0] !== 'warden' && !opened[team].has(e[0])) opened[team].set(e[0], typeof e[1] === 'string' ? e[1].slice(0, 16) : null); });
      if (Array.isArray(c.builders)) for (const e of c.builders) if (Array.isArray(e) && typeof e[0] === 'string' && /^\d+:\d+$/.test(e[0]) && typeof e[1] === 'string' && /^[0-9a-f]{32}$/.test(e[1]) && !builders.has(e[0])) builders.set(e[0], e[1]);
      if (Array.isArray(c.warned)) for (const e of c.warned) if (Array.isArray(e) && builders.has(e[0]) && !warned.has(e[0]) && (e[1] === 'half' || e[1] === 'soon')) warned.set(e[0], e[1]);
      if (Array.isArray(c.prizes)) for (const e of c.prizes) if (Array.isArray(e) && gal.systems[e[0]]?.prize && TEAMS.some((t) => t.id === e[1]) && !prizes.has(e[0])) prizes.set(e[0], e[1]);
      if (Array.isArray(c.war) && c.war.length === 4) c.war.forEach((v, t) => { if (typeof v === 'number' && Number.isFinite(v) && v > war[t]) war[t] = Math.min(v, 1e7); });
      ids.take(c.ids);
      if (c.wings) wings.take(c.wings);
      if (Array.isArray(c.looks)) for (const e of c.looks) if (Array.isArray(e) && /^[0-9a-f]{32}$/.test(e[0]) && !looks.has(e[0])) looks.set(e[0], cleanCollection(e[1]));
      if (Array.isArray(c.commanders)) for (const e of c.commanders) { const one = Array.isArray(e) && /^[0-9a-f]{32}$/.test(e[0]) && !commanders.has(e[0]) && cleanSent(e[1]); if (one) commanders.set(e[0], one); }
      at = Math.max(at, c.at ?? 0);
      return true;
    },
  };
  return gx;
}
