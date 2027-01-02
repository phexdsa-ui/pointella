// Last Man Standing, the server's matches, with no sockets in here (main.js
// has them) and nothing of Node's, so tests (tests/test-lms-online.html too) play whole matches with plain functions.
//
//   const lobby = createLobby();
//   const c = lobby.connect(send)     send(text) reaches this phone
//   c.message(text)  c.close()
//   lobby.step(seconds)               a few times a second
//   lobby.stats()
//   lobby.handover()                  this server stops: every phone gets the last copy
//
// The takeover: a match lives on when the server restarts. Phones hold a
// sealed copy of it (seal.js): a fresh one every COPY_S for COPY_PHONES of
// them, and the last one for all when the server is told to stop. A phone that
// comes back to a server that doesn't know its match is asked for its copy; the
// newest one offered within OFFER_S is played on. Players keep their seats.
//
// shortcut: while an old and a new server overlap (Render: about a minute), a
// phone that drops out of the old one starts its copy on the new one, and the
// others join that older state later; hand over before the switch if it hurts.
//
// A phone says hello and gets the list of open matches, then takes a quick
// match, makes a room (a 4-letter code, not in the list) or joins one. The
// first person in is the host and starts it; a quick match also starts by
// itself after SETUP_S.
//
// The chill world (mode 'chill' in the rules) is one open match for everybody:
// no bots, no start, no end. A seat nobody has is empty (away), g.seat and
// g.unseat fill and clear it, and it is gone when the last one has left.
//
// A match runs the rules the page runs (games/lms/rules.js). Every seat starts
// as a bot; a person takes one over on the team with the fewest people. Every
// command that goes through, a person's or a bot's, is sent on with the number
// of ticks played before it (games/lms/sync.js says why).
//
// Rift Breach (mode 'rift', rift.js, docs/lms/rift-breach.md): a quick match or a room like a battle,
// two teams of 5, 10 or 25 (RIFT.sizes) instead of four. A quick match only meets others of its mode.
//
// The galaxy (galaxy.js, docs/lms/galaxy.md): each awake system is a chill match of its own (sys: its
// id). A phone says galaxy and lands in the system it was last in, else its arm's home; jump (a logged
// command) takes it along a lane into the next system's match, woken from its record if it slept.
// A system nobody is in sleeps after EMPTY_S. Phones keep sealed copies of the whole galaxy.
//
// Who the players are, their recovery codes and the galaxy on the server's own disk: people.js, disk.js,
// docs/lms/people.md. Only with a disk (createLobby's disk); a key from before that is replaced once.
//
// shortcut: every match runs on the one thread, so a slow tick in one delays
// the others; give each match a worker when several big ones run at once.

import { createGame, defaultPlayers, mapFor, rng, RULES, RULES_VERSION, TEAMS } from '../../games/lms/rules.js';
import { createBots } from '../../games/lms/bots.js';
import { RIFT, riftPlayers } from '../../games/lms/rift.js';
import { fleetOk } from '../../games/lms/fleets.js';
import { TICK, CHECK_EVERY, COMMANDS, cleanArgs, sum, VERSION } from '../../games/lms/sync.js';
import { wakeSystem, carryOf, noWay } from '../../games/lms/travel.js';
import { COINS } from '../../games/lms/points.js';
import { WAR, prizeBoost } from '../../games/lms/war.js';
import { warOf } from '../../games/lms/fights.js';
import { shutWhy } from '../../games/lms/walls.js';
import { createMeet } from '../../games/race/meet.js';
import { createCourse } from '../../games/race/course.js';
import { createArena } from '../../games/brawl/net.js';
import { FAIRS } from '../../games/lms/fairs.js';
import { createGalaxy, MAX_AWAKE } from './galaxy.js';
import { createStand } from './stand.js';
import { createMarket } from './market.js';
import { createSignIn } from './google.js';
import { createPeople } from './people.js';
import { count, deedsFor, giftKind, paysFor, visit } from '../../games/lms/missions.js';
import { TIERS, WHY, dear, jobsIn } from '../../games/lms/jobs.js';
import { cleanTales, mergeTales, contactToday, dayOf } from '../../games/lms/tales.js';
import { createSocial } from './social.js';
import { createMail, MAIL } from './mail.js';
import { createGroups } from './groups.js';
import { createEvents } from './events.js';
import { createNotices } from './notices.js';
import { createCounts } from './counts.js';
import { powerOf } from '../../games/lms/points.js';
import { levelAt } from '../../games/lms/levels.js';
import { NEWS, EVENTS as CALENDAR } from '../../games/lms/calendar.js';
import { sectorCodes, longText, findPlaces } from '../../games/lms/places.js';
import { STRUCT, kOf, lastsFor, mendCost, ownKind, worn } from '../../games/lms/build.js';
import { rollLoot, takeLoot, buyLoot, wear, cleanCollection, winOwn, lootOf, RARITY } from '../../games/lms/treasure.js';
import { nearHall } from '../../games/lms/hall.js';
import { TESTER_CODE, REPORT_MAX } from '../../games/lms/tester.js';

export const SETUP_S = 45;      // to pick fleets and wait for others
export const DROP_S = 5;        // a lost phone's seat goes to a bot after this
export const EMPTY_S = 60;      // a match with nobody in it ends after this
export const CHILL_SIZE = RULES.chillTeam;    // seats a team the chill world starts with; it grows past them (Phex: "chill mode has no player limit")
export const CHILL_DROP_S = 60;  // a lost phone keeps its place there this long
export const MAX_SEATS = 400;   // over all matches, bots too
export const MAX_CMDS = 20;     // messages a second from one phone
export const MAX_CHAT = 5;      // chat lines from one person in CHAT_S
export const CHAT_S = 10;
export const REPORTS = 200;     // testers' reports kept (docs/lms/testers.md)
export const REPORT_GAP_S = 20; // one report a phone in this long

export const COPY_S = 20;       // how old a copy can get: what a crash costs at most
export const COPY_PHONES = 2;
export const SAVE_S = 30;       // the galaxy goes to the server's disk this often, and when the server stops
export const RECOVER_PHONE = 10;    // recovery codes one connection may try
export const RECOVER_MINUTE = 60;   // and all phones together in a minute
export const OFFER_S = 1.5;     // wait this long for a newer copy from another phone
export const ASK_S = 10;        // a phone waits this long for its match to come back
export const HOLD_S = 8;        // a match taken over waits this long for everybody
export const COPY_MAX_S = 300;  // older copies are refused

const MEND_UNDER = 0.95;   // Repair all leaves alone what is as good as new (choice)
const FIGHTS = 20;   // the War tab's rows for the Wing, the team and PvE, at most each (choice)
const id = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');

// galaxy: { gx, sys, rec }: system sys of the galaxy, woken from its record rec (null: as its seed makes it)
// idOf(token): the public id others get with a seat and a chat line (people.js); mutes(token, from): token does not want from's lines; heard(text): somebody said that (translate.js)
// tester(token): that phone showed the tester code (docs/lms/testers.md): its badge goes with its seat's news and chat lines
export function createMatch({ size, seed, code = null, mode = null, from = null, grow = () => true, galaxy = null, house = false, tester = () => false, leads = () => false, idOf = () => null, mutes = () => false, heard = () => {} }) {
  const chill = mode === 'chill' || !!galaxy;
  if (galaxy) mode = 'chill';
  const rift = mode === 'rift';
  const teams = rift ? 2 : 4;
  const players = (rift ? riftPlayers(size) : defaultPlayers(size)).map((p, i) => ({ ...p, bot: !chill, away: chill, name: `${TEAMS[p.team].name} ${i % size + 1}` }));
  const g = createGame({ seed, players, teamSize: size, setup: !chill, mode, ...(galaxy && { galaxy: { gal: galaxy.gx.gal, here: galaxy.sys, explore: galaxy.gx.explore, prizeHolder: galaxy.gx.prizeOf(galaxy.sys) } }) });
  if (galaxy?.rec && !from) wakeSystem(g, galaxy.rec);
  if (galaxy && !from) g.mineBoost = galaxy.gx.prizeCounts().map(prizeBoost);   // the team's prizes anywhere in the galaxy (war.js)
  const bots = chill ? null : createBots(g, { rand: rng(seed ^ 0x5bd1e995) });
  const seats = new Map();      // token -> { pid, send, gone }
  const watchers = new Set();   // the 🏗 page's Watch (docs/lms/built.md): phones that only look, no seat, no commands
  const botName = players.map((p) => p.name);
  let n = 0, left = code || chill ? null : SETUP_S, acc = 0, empty = 0, after = 0;
  let log = [], check = null, sent = 0, hold = 0;
  if (from) {   // taken over from a copy
    g.load(from.state);
    n = sent = from.n; left = from.left; hold = HOLD_S;
    for (const [token, pid] of from.seats) seats.set(token, { pid, send: null, gone: 0 });
  }
  for (const name of COMMANDS) {
    const raw = g[name];
    if (typeof raw !== 'function') continue;   // jump: only in a galaxy system
    g[name] = (...args) => { const r = raw(...args); if (r.ok) log.push([n, name, ...args]); return r; };
  }

  const all = (m) => { const text = JSON.stringify(m); for (const s of seats.values()) s.send?.(text); };
  function flush() {
    if (!log.length && sent === n) return;
    all({ t: 'tick', n, c: log, ...(check && { h: check }) }); m.stand?.tick({ n, c: log, h: check });
    if (watchers.size) { const text = JSON.stringify({ t: 'wtick', match: m.id, n, c: log, ...(check && { h: check }) }); for (const w of watchers) w(text); }
    log = []; check = null; sent = n;
  }
  const tokenOf = (pid) => [...seats].find(([, s]) => s.pid === pid)?.[0];
  const whoAt = (pid) => { const t = tokenOf(pid); return t ? idOf(t) : null; };
  // the rally leader's badge (docs/lms/flags.md): testers have it, others only when the server's list names them
  const badge = (s, token) => { const on = tester(token) || leads(token); if (!!g.P(s.pid).leader !== on) g.leader(s.pid, on); };
  const testerAt = (pid) => { const t = tokenOf(pid); return !!t && !g.P(pid).bot && tester(t); };
  const testers = () => [...seats].filter(([t, s]) => tester(t) && !g.P(s.pid).bot).map(([, s]) => s.pid);
  // a person's Wing tag (docs/lms/wings.md) goes with their seat and their chat lines; '' when none
  const tagOf = (pid) => { if (!galaxy) return ''; const t = tokenOf(pid); return t ? galaxy.gx.wings.tagOf(t) : ''; };
  // the looks a person wears (treasure.js, wings.md step 4b): everyone in the system sees them
  const decoAt = (pid) => { if (!galaxy) return null; const t = tokenOf(pid); return t ? galaxy.gx.decoOf(t) : null; };
  // the commander they show (docs/gear.md): beside their name on the map
  const cmdAt = (pid) => { if (!galaxy) return null; const t = tokenOf(pid); return t ? galaxy.gx.cmdOf(t) : null; };
  // the ships they picked (games/lms/fleets.js): each phone says its own after every start, so nothing is kept here
  const shipsAt = (pid) => { const s = [...seats.values()].find((x) => x.pid === pid); return s && fleetOk(g.P(pid).team, s.ships) ? s.ships : null; };
  const seatNews = (pid) => { const p = g.P(pid), ships = shipsAt(pid), tag = tagOf(pid), deco = decoAt(pid), cmd = cmdAt(pid), whose = p.bot ? null : whoAt(pid); all({ t: 'seat', pid, name: p.name, bot: p.bot, ...(testerAt(pid) && { tester: true }), ...(tag && { tag }), ...(deco && { deco }), ...(cmd && { cmd }), ...(ships && { ships }), ...(whose && { who: whose }) }); };

  // the first person still connected
  const host = () => [...seats.values()].find((s) => s.send)?.pid ?? null;
  const roomNews = () => all({ t: 'room', code, host: host(), left });
  const free = (t) => g.players.find((p) => p.team === t && (chill ? p.away : p.bot && !p.defeated) && !m.held(p.id));
  // the Wing hall in this system for one seat (docs/lms/wings.md step 3): only in a hall place or the own-hall system
  const hallMsg = (token, team) => (galaxy ? { hall: galaxy.gx.hallFor(galaxy.sys, token), halls: galaxy.gx.hallsOf(team) } : {});
  function start(s) {
    flush();   // the others' copies and this state end at the same command
    s.send(JSON.stringify({ t: 'start', match: m.id, pid: s.pid, seed, size, mode, n, state: g.save(), testers: testers(), ships: [...seats.values()].map((x) => [x.pid, shipsAt(x.pid)]).filter((e) => e[1]), whos: [...seats.values()].map((x) => [x.pid, whoAt(x.pid)]).filter((e) => e[1]), ...(galaxy && { galaxy: galaxy.gx.seed, sys: galaxy.sys, explore: galaxy.gx.explore, found: galaxy.gx.foundOf(tokenOf(s.pid)), opened: galaxy.gx.openOf(tokenOf(s.pid)), ...(galaxy.gx.isLit(tokenOf(s.pid)) && { lit: true }), ...galaxy.gx.warOf(), tags: m.tags(), decos: m.decos(), cmds: m.cmds(), looks: galaxy.gx.looks.get(tokenOf(s.pid)) ?? null, commander: galaxy.gx.commanders.get(tokenOf(s.pid)) ?? null, ...hallMsg(tokenOf(s.pid), g.P(s.pid).team) }) }));
    seatNews(s.pid); roomNews();
  }

  const m = {
    id: from?.id ?? id(8), size, code, chill, mode, g, seats, sys: galaxy?.sys ?? null,
    warT: from ? g.T : -1,   // the war log (war.js) read up to here: a match taken over from a copy does not count it twice
    // everything another server needs to go on
    copy() { flush(); return { rules: RULES_VERSION, at: Date.now(), id: m.id, size, seed, code, mode, n, left, seats: [...seats].map(([token, s]) => [token, s.pid]), state: g.save(), ...(galaxy && { sys: galaxy.sys }) }; },
    // to the first phones connected
    send(text, phones = Infinity) { for (const s of seats.values()) if (s.send && phones-- > 0) s.send(text); },
    get n() { return n; },
    get done() { return after >= EMPTY_S || empty >= EMPTY_S; },
    get open() { return !g.over && (TEAMS.some((t) => free(t.id)) || (chill && grow())); },
    seatsUsed: () => (galaxy ? seats.size : chill ? g.players.length : size * teams),   // a galaxy system: MAX_AWAKE caps them instead
    held: (pid) => [...seats.values()].some((s) => s.pid === pid),
    // Watch: the game as it is now, then its ticks as 'wtick'; a watched system stays awake (choice)
    watch(send) { flush(); watchers.add(send); send(JSON.stringify({ t: 'watch', match: m.id, seed, size, mode, n, state: g.save(), ...(galaxy && { galaxy: galaxy.gx.seed, sys: galaxy.sys, explore: galaxy.gx.explore }) })); },
    unwatch(send) { watchers.delete(send); },
    get watched() { return watchers.size; }, house, seed,
    people: () => [...seats.values()].filter((s) => s.send).length,
    // A seat for this token: its own if it has one, else a bot's. False: none left.
    // No name: keep the one the seat has. team (the galaxy): on that team; carry: the bank brought along.
    join(token, send, name, team = null, carry = null) {
      let s = seats.get(token);
      if (!s) {
        const people = (t) => [...seats.values()].filter((x) => g.P(x.pid).team === t).length;
        if (team === null) team = TEAMS.map((t) => t.id).filter(free).sort((a, b) => people(a) - people(b))[0];
        else if (!free(team)) team = grow() ? g.P(g.addSeat(team).pid).team : undefined;
        if (team === undefined && chill && grow()) team = g.P(g.addSeat().pid).team;   // every seat taken: one more
        if (team === undefined) return false;
        // a woken galaxy system: the seat that built your structures here, when it is free, so they stay yours
        // (the 🏗 page's Mine and Take down go by the seat; galaxy.js builders keeps who built what)
        const was = galaxy ? galaxy.gx.seatFor(galaxy.sys, token, g) : null;
        // and not a seat whose structures someone else built, while another is free
        const others = galaxy ? galaxy.gx.seatsOfOthers(galaxy.sys, token, g) : new Set();
        const pick = was != null && g.P(was)?.team === team && g.P(was).away && !m.held(was) ? g.P(was)
          : g.players.find((p) => p.team === team && p.away && !m.held(p.id) && !others.has(p.id)) ?? free(team);
        seats.set(token, (s = { pid: pick.id }));
      }
      s.gone = 0;
      if (s.send && s.send !== send) s.send(JSON.stringify({ t: 'moved' }));
      const p = g.P(s.pid);
      if (chill) { if (p.away) g.seat(p.id, name ?? p.name, carry ?? undefined); } else { p.bot = false; if (name) p.name = name; }
      badge(s, token);
      flush();   // what came before is in the state this phone starts from
      s.send = send;
      start(s);
      return true;
    },
    // the same person under a new key (people.js)
    rekey(was, token) { const s = seats.get(was); if (s) { seats.delete(was); seats.set(token, s); } },
    // Another team, before the start: the fleets picked so far come along.
    team(token, t) {
      const s = seats.get(token);
      if (!s?.send || g.phase !== 'setup' || g.P(s.pid).team === t) return;
      const to = free(t), from = g.P(s.pid);
      if (!to) { s.send(JSON.stringify({ t: 'no', name: 'team', why: 'that team is full' })); return; }
      to.name = from.name; to.bot = false;
      from.name = botName[from.id]; from.bot = true;
      from.fleets.forEach((f, i) => { g.setType(to.id, to.fleets[i].id, f.type); g.setFlag(to.id, to.fleets[i].id, f.flag); });
      s.pid = to.id; g.leader(from.id, false); badge(s, token);
      start(s); seatNews(from.id);
    },
    command(token, name, args) {
      const s = seats.get(token), a = s && cleanArgs(g, name, args);
      const r = a ? g[name](s.pid, ...a) : { ok: false, why: 'not a command' };
      if (!r.ok) s?.send?.(JSON.stringify({ t: 'no', name, why: r.why }));
      return r;
    },
    // jumped out (g.jump has emptied the seat): the token has no seat here any more
    // their Wing or its tag changed: everyone here hears it
    ships(token, id) { const s = seats.get(token); if (!s || s.ships === id || !fleetOk(g.P(s.pid).team, id)) return; s.ships = id; seatNews(s.pid); },
    retag(token) { const s = seats.get(token); if (s) seatNews(s.pid); },
    // a hall was built or a place changed: everyone here sees it again
    rehall() { for (const [token, s] of seats) if (s.send && g.P(s.pid)) s.send(JSON.stringify({ t: 'hall', ...hallMsg(token, g.P(s.pid).team) })); },
    // the tags of the people here, for one phone that starts: [[pid, tag], ...]
    decos: () => (galaxy ? [...seats].map(([token, s]) => [s.pid, galaxy.gx.decoOf(token)]).filter((e) => e[1]) : []),
    cmds: () => (galaxy ? [...seats].map(([token, s]) => [s.pid, galaxy.gx.cmdOf(token)]).filter((e) => e[1]) : []),
    tags: () => (galaxy ? [...seats].map(([token, s]) => [s.pid, galaxy.gx.wings.tagOf(token)]).filter((e) => e[1]) : []),
    gone(token) { const s = seats.get(token); if (!s) return; flush(); seats.delete(token); seatNews(s.pid); roomNews(); },
    // a chat line: to everyone in the match (to: 'match'), else to the people on the same team
    say(token, text, to) {
      const s = seats.get(token), clean = cleanText(text);
      if (!s?.send || !clean) return;
      const now = performance.now();
      s.said = (s.said ?? []).filter((t) => now - t < CHAT_S * 1000);
      if (s.said.length >= MAX_CHAT) { s.send(JSON.stringify({ t: 'no', name: 'say', why: 'Slow down: too many messages' })); return; }
      s.said.push(now);
      heard(clean); const p = g.P(s.pid), match = to === 'match', line = JSON.stringify({ t: 'chat', to: match ? 'match' : 'team', pid: p.id, name: p.name, text: clean, ...(idOf(token) && { who: idOf(token) }), ...(tester(token) && { tester: true }), ...(tagOf(p.id) && { tag: tagOf(p.id) }) });
      for (const [t, o] of seats) if ((match || g.P(o.pid).team === p.team) && !mutes(t, token)) o.send?.(line);
    },
    // a new name for your seat, any time (Phex: "setting the name after game start in a profile icon")
    rename(token, name) {
      const s = seats.get(token);
      if (!s?.send || g.P(s.pid).bot) return;
      g.P(s.pid).name = name;
      seatNews(s.pid); roomNews();
    },
    // the tester badge went on or off for this phone: everyone in the match hears it
    testerNews(token) { const s = seats.get(token); if (s) { badge(s, token); seatNews(s.pid); } },
    go(token) { if (seats.has(token) && seats.get(token).pid === host()) g.begin(); },
    key(token) { flush(); seats.get(token)?.send?.(JSON.stringify({ t: 'key', n, state: g.save() })); },
    // send: the socket that closed; a newer one of the same phone stays
    drop(token, send) { const s = seats.get(token); if (s?.send === send) { s.send = null; s.gone = 0; roomNews(); } },
    leave(token) {
      const s = seats.get(token);
      if (!s) return;
      seats.delete(token);
      const p = g.P(s.pid);
      if (galaxy) galaxy.gx.out(token, p, g.T, g);   // their bank and mercs go with them
      if (chill) g.unseat(p.id); else { p.bot = true; p.name = botName[s.pid]; g.leader(p.id, false); }
      seatNews(s.pid); roomNews();
    },
    step(dt) {
      if (hold > 0) {   // taken over: not without the others
        hold = [...seats.values()].every((s) => s.send || g.P(s.pid).bot) ? 0 : hold - dt;
        return;
      }
      for (const [token, s] of seats) {
        if (s.send || g.P(s.pid).bot) continue;
        s.gone += dt;
        if (chill) { if (s.gone >= CHILL_DROP_S) m.leave(token); continue; }
        if (s.gone >= DROP_S) { g.P(s.pid).bot = true; seatNews(s.pid); }
      }
      empty = m.people() || watchers.size || m.stand?.count ? 0 : empty + dt;
      if (g.over) after += dt;
      if (g.phase === 'setup' && left !== null) { left = Math.max(0, left - dt); if (!left) g.begin(); }
      if (g.phase === 'play' && !g.over) {
        acc = Math.min(acc + dt, 1);   // a stall longer than a second is not caught up
        while (acc >= TICK - 1e-9 && !g.over) {
          acc -= TICK;
          g.step(TICK); n++;
          if (n % CHECK_EVERY === 0 || g.over) check = [n, sum(g)];
          if (!g.over) bots?.step(TICK);
        }
      }
      flush(); m.stand?.step(dt, flush);
    },
  };
  m.stand = rift ? createStand({ match: m, ...(house && { late: 0 }) }) : null;   // the Stadium's (stand.js)
  return m;
}

// One line of chat: no control or invisible characters, at most 140.
export function cleanText(v) {
  return typeof v === 'string' ? [...v.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 140).join('') : '';
}

export function cleanName(v) {
  const s = String(v ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return s.length >= 2 ? s : 'Player';
}

// a Rift Breach team size: one of RIFT.sizes, else 10 (choice)
export const riftSizeOf = (n) => (RIFT.sizes.includes(Number(n)) ? Number(n) : 10);

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   // no I and O: they read as 1 and 0
const newCode = () => [...crypto.getRandomValues(new Uint8Array(4))].map((b) => LETTERS[b % LETTERS.length]).join('');

// galaxy: the galaxy's seed (0: none); explore: the exploration phase, jumps to anywhere for nothing (Phex: on for now)
// leaders: who has the rally leader's badge besides the testers (docs/lms/flags.md)
// testerCode: the code that makes a phone a tester (docs/lms/testers.md); '' or null: no testers
export function createLobby({ seed = () => crypto.getRandomValues(new Uint32Array(1))[0], maxSeats = MAX_SEATS, seal = null, unseal = null, galaxy = 1, explore = true, testerCode = TESTER_CODE, leaders = [], log = () => {}, now = () => Date.now(), disk = null, hash, google = null, translate = null, news = NEWS, calendar = CALENDAR } = {}) {
  let matches = [], listed = '', copyIn = COPY_S, where = '';
  const testers = new Set();   // tokens of phones that showed the code since this server started (a phone shows it on every hello)
  const tester = (token) => testers.has(token);
  const counts = createCounts({ disk, now });   // how many play, day by day (counts.js)
  const hereNow = () => [...socks.keys()].map((t) => (people ? people.of(t)?.id : t)).filter(Boolean);   // a visitor who only looks is no player yet
  const reports = [];          // testers' bug reports, newest last, REPORTS at most (in memory: the log keeps them too)
  const gx = galaxy ? createGalaxy({ seed: galaxy, explore, now }) : null;
  // who the players are and what the server keeps on its disk (people.js, disk.js); no disk: nothing new to keep
  const people = disk ? createPeople({ disk, now, hash, ...(gx && { idOf: gx.idOf }) }) : null;
  if (gx && disk) { gx.keepIds(people.all().map((p) => [p.token, p.id])); for (const [, c] of disk.all('galaxy')) gx.take(people.renewed(c)); }
  // the race of the Racing fair (games/race/meet.js, docs/lms/fairs.md): one for everybody, beside the galaxy's rules
  const meet = gx ? createMeet({ course: createCourse(), now, kept: disk ? Object.fromEntries(disk.all('race')).best ?? null : null, keep: (x) => disk?.put('race', 'best', x) }) : null;
  const raceFair = FAIRS.findIndex((f) => f.id === 'racing');
  // Brawl for two at the Arena (games/brawl/net.js, docs/brawl.md "Online"), beside the galaxy's rules too
  const arena = gx ? createArena({ now, kept: disk ? Object.fromEntries(disk.all('arena')).week ?? null : null, keep: (x) => disk?.put('arena', 'week', x) }) : null;
  const arenaFair = FAIRS.findIndex((f) => f.id === 'arena');
  // signing in with Google (google.js, docs/lms/google.md); google: { client, verify }, null: switched off
  const signs = people && google ? createSignIn({ people, now, ...google, tell: (token, m) => socks.get(token)?.(m) }) : null;
  // friends and the blacklist (social.js, docs/lms/friends.md); what every match needs to know of a person
  const live = (token) => ({ on: socks.has(token), sys: matches.find((m) => m.sys !== null && m.seats.get(token)?.send)?.sys ?? null });
  const social = people && createSocial({ disk, people, now, live, tagOf: (t) => gx?.wings.longTagOf(t) ?? '' });
  // leaders: rally leaders by name and number, as friends write them ("Ann #4821"), or by public id
  const lead = new Set(leaders.map((s) => s.toLowerCase().replace(/\s+/g, '')));
  const leads = (t) => { const p = lead.size && people?.of(t); return !!p && (lead.has(`${p.name}#${p.no}`.toLowerCase().replace(/\s+/g, '')) || lead.has(p.id.toLowerCase())); };
  const who = { tester, leads, idOf: (t) => people?.of(t)?.id ?? null, mutes: (token, from) => !!social?.blocks(token, from), heard: (text) => translate?.heard(text) };
  const tellPeople = (token, more = {}) => socks.get(token)?.({ t: 'people', kept: !!people, ...social?.view(token), ...more });
  // the mail (mail.js, docs/lms/mail.md)
  const mail = people && createMail({ disk, people, social, now, news, things: (token) => needs(token), notice: (token, id) => notices.card(token, id), onRead: (id, nid) => { for (const t of notices.read(id, nid)) tellNotices(t); } });
  const tellChains = (token, more = {}) => socks.get(token)?.({ t: 'chains', kept: !!people, list: mail?.chains.list(people.of(token)?.id) ?? [], ...more });
  const tellMail = (token, more = {}) => socks.get(token)?.({ t: 'mail', kept: !!people, ...mail?.view(token), ...more });
  // the group chats (groups.js, docs/lms/mail.md): a list for everyone in them, the open one for who looks at it
  const groups = people && createGroups({ disk, people, social, now, mates: (t) => { const id = gx?.wings.of(t); return id == null ? [] : gx.wings.members(id); } });
  const tellGroups = (token, more = {}) => socks.get(token)?.({ t: 'groups', kept: !!people, ...(groups && { list: groups.list(token), wing: groups.wing(token) }), ...more });
  const codes = gx ? sectorCodes(gx.gal) : [];
  const sysName = (sys, x, y) => longText({ name: gx.gal.systems[sys].name, code: codes[sys], x, y });
  // the events (events.js, docs/lms/events.md); a place someone typed, as the game writes it: a system is needed
  const placeOf = (text) => { const p = gx && findPlaces(text.toUpperCase(), codes)[0]; return p && p.sys !== null ? sysName(p.sys, p.x ?? undefined, p.y ?? undefined) : null; };
  const events = people && createEvents({ disk, people, social, mail, wings: () => gx?.wings ?? null, placeOf, now, calendar });
  const tellEvents = (token, more = {}) => socks.get(token)?.({ t: 'calendar', kept: !!people, ...events?.view(token), ...more });
  // a Wing's notices (notices.js, docs/lms/wings.md)
  const notices = people && createNotices({ disk, people, social, mail, wings: () => gx?.wings ?? null, placeOf, here: (token) => socks.has(token), now });
  const tellNotices = (token, more = {}) => socks.get(token)?.({ t: 'notices', kept: !!people, ...notices?.view(token), ...more });
  // what happened while someone was away: only for who is not here now
  const away = (token, line) => { if (mail && token && !socks.has(token)) mail.report(token, line); };
  const AWAY_MS = 14 * 86400000;   // a team's news goes to people who played in the last two weeks (choice)
  let sweepIn = 0, startIn = 0;
  let saveIn = SAVE_S, tries = 0, triesIn = 60;   // tries: recovery codes typed on all phones in this minute
  const save = () => { if (disk && gx) disk.put('galaxy', gx.seed, gx.copy(matches)); };
  const opened = unseal && ((data) => (people ? people.renewed(unseal(data)) : unseal(data)));   // a copy from a phone may hold keys that are worth nothing any more
  const offers = new Map();    // match id -> { copy, wait }: the newest copy so far
  const askers = new Set();    // phones whose match isn't here (yet): { id, token, wait, enter, look }
  const waiting = new Set();   // phones looking at the list
  const used = () => matches.reduce((k, m) => k + (m.g.over ? 0 : m.seatsUsed()), 0);   // a finished one costs nothing; the chill world what it grew to
  const list = () => JSON.stringify({ t: 'lobby', chill: matches.find((m) => m.chill && m.sys === null)?.people() ?? 0, ...(gx && { galaxy: galaxyPeople(), teams: galaxyTeams() }), matches: matches.filter((m) => !m.code && !m.chill && m.open && m.people())
    .map((m) => ({ id: m.id, size: m.size, ...(m.mode === 'rift' && { mode: 'rift' }), people: m.people(), min: m.g.phase === 'setup' ? null : Math.floor(m.g.T / 60) })) });
  function make(size, code = null, mode = null, house = false) {
    size = mode === 'rift' ? riftSizeOf(size) : mapFor(Number.isFinite(size) ? size : undefined).teamSize;
    if (used() + size * (mode === 'rift' ? 2 : 4) > maxSeats) return null;
    const m = createMatch({ size, seed: seed(), code, mode, house, ...who, grow: () => used() + 1 <= maxSeats });
    matches.push(m);
    return m;
  }
  // ---------- the Stadium (stand.js, docs/lms/fairs.md) ----------
  const STAND_S = 2, HOUSE = RIFT.sizes[0], stadium = FAIRS.findIndex((f) => f.id === 'stadium');   // (choices) the board's news this often; the house's match is a small one
  const lounge = new Map(); let standIn = 0;   // say -> what it heard last: who looks at the Stadium's board
  const house = () => matches.find((m) => m.house && !m.g.over) ?? null;
  // no rooms: who plays by a code plays among friends (choice)
  const standing = () => matches.filter((m) => m.stand && !m.house && !m.code && !m.done && m.stand.about && !m.stand.about.over && (m.people() || m.stand.count));
  const line = (m) => ({ id: m.id, size: m.size, seen: m.stand.count, ...m.stand.about, names: [0, 1].map((t) => [...m.seats.values()].filter((s) => s.send && m.g.P(s.pid).team === t).map((s) => m.g.P(s.pid).name).slice(0, 5)) });
  function tellStand(only = null) {
    const h = house(), text = JSON.stringify({ t: 'stand', list: standing().map(line), house: h?.stand.about ? { size: h.size, seen: h.stand.count, ...h.stand.about } : null });
    for (const [say, had] of lounge) if ((!only || say === only) && had !== text) { lounge.set(say, text); say(JSON.parse(text)); }
  }
  const market = createMarket(), marketFair = FAIRS.findIndex((f) => f.id === 'market');   // Ivan's day for each who sells there (market.js, docs/lms/market.md)
  // ---------- the galaxy ----------
  const systems = () => matches.filter((m) => m.sys !== null && !m.done);
  const awake = (id) => systems().find((m) => m.sys === id) ?? null;
  // the start screen's factions: how many people each team has in the galaxy now
  const galaxyTeams = () => TEAMS.map((t) => systems().reduce((k, m) => k + [...m.seats.values()].filter((s) => s.send && m.g.P(s.pid).team === t.id).length, 0));
  const galaxyPeople = () => systems().reduce((k, m) => k + m.people(), 0);
  // system id's match: awake, else woken from its record; null: too many awake
  function wake(id) {
    const m = awake(id);
    if (m || systems().length >= MAX_AWAKE) return m;
    const w = createMatch({ size: CHILL_SIZE, seed: gx.gal.systems[id].seed, galaxy: { gx, sys: id, rec: gx.record(id) }, ...who, grow: () => used() + 1 <= maxSeats });
    matches.push(w);
    return w;
  }
  // for the galaxy view: how many people are in each awake system, to everyone in one
  function tellWhere() {
    const here = systems().map((m) => [m.sys, m.people()]).filter(([, k]) => k);
    const text = JSON.stringify({ t: 'where', here });
    if (text === where) return;
    where = text;
    for (const m of systems()) m.send(text);
  }
  // the walls: a built veil anchor opens the veil for its team, everyone in the galaxy hears it (a phone
  // keeps its own team's). A beaten Warden opens the Warden line for everyone who fought it, and only they hear it
  function openings(m) {
    const opens = [];
    for (const s of m.g.structs) if (s.kind === 'anchor' && s.built) opens.push([s.team, 'veil', m.g.P(s.owner)?.name]);
    // the core (ancients.js): a repaired ancient gate opens the gravity rift; a repaired beacon lights the core for its team
    for (const s of m.g.structs) if (s.kind === 'gateway' && s.built) opens.push([s.team, 'rift', m.g.P(s.owner)?.name]);
    m.lit ??= new Set();   // beacons already shining (the server's own mark, not the rules')
    for (const s of m.g.structs) if (s.kind === 'beacon' && s.built && !m.lit.has(s.id)) {
      m.lit.add(s.id);
      if (gx.light(s.team)) { const text = JSON.stringify({ t: 'lit', team: s.team, by: m.g.P(s.owner)?.name ?? null }); for (const x of systems()) x.send(text); }
    }
    const wins = m.g.wardenWins;
    for (let i = m.wardensSeen ?? 0; i < wins.length; i++) for (const [token, s] of m.seats) if (wins[i].who.includes(s.pid) && gx.beat(token)) s.send(JSON.stringify({ t: 'opened', wall: 'warden', mine: true }));
    m.wardensSeen = wins.length;
    for (const [team, wall, by] of opens) if (gx.open(team, wall, by)) {
      const text = JSON.stringify({ t: 'opened', team, wall, by: by ?? null });
      for (const x of systems()) x.send(text);
    }
  }
  // step 4b (war.js): a prize taken changes every team's mining everywhere; a beaten mothership in a battle zone or the
  // core goes home and scores for the team that beat it
  const homers = new Map();   // token -> send that person home
  // the Wings (server/lms/wings.js, docs/lms/wings.md): a person's phone by token, to tell them their Wing changed
  const socks = new Map();    // token -> say
  const ends = new Map();     // token -> hang up on that phone: its key was replaced
  const WING_CHAT = 5;        // Wing chat lines from one person in CHAT_S (as the match chat)
  const wingSaid = new Map();
  const analysing = new Map();   // token -> { kind, id, sys, at, ms }: a treasure being analysed (wings.md step 4b)
  // the Wing page's state, with what only the lobby knows: who plays now, and the Wing's power (points.js POWER: everybody's ship level and
  // structures, and the ships of who plays now)
  function wingView(token, team) {
    const v = gx.wings.view(token, team); if (!v.mine) return v;
    let online = 0, power = 0;
    for (const t of gx.wings.members(gx.wings.of(token))) {
      const at = matches.find((x) => x.seats.has(t)), p = at?.g.P(at.seats.get(t).pid), on = socks.has(t); if (on) online++;
      const ships = on && p && !p.away ? p.reserve + p.fleets.reduce((n, f) => n + at.g.worth(f), 0) : 0;
      power += powerOf({ ships, level: levelAt((p && !p.away ? p.xp : gx.people.get(t)?.carry?.xp) ?? 0), built: gx.thingsOf(t, matches).filter(({ s }) => s.built).length }).total;
    }
    return { ...v, mine: { ...v.mine, online, power } };
  }
  function tellWing(token) {
    const say = socks.get(token), p = gx.people.get(token);
    if (say && p) say({ t: 'wing', ...wingView(token, p.team) });
    for (const x of matches) if (x.sys !== null && x.seats.has(token)) x.retag(token);
  }
  // a line to everyone in your Wing, wherever they are in the galaxy
  function wingSay(token, name, team, text) {
    const mate = gx.wings.with(token), clean = cleanText(text), say = socks.get(token);   // without a Wing: your team's Fledglings
    if (!clean) return;
    const now = performance.now(), said = (wingSaid.get(token) ?? []).filter((t) => now - t < CHAT_S * 1000);
    if (said.length >= WING_CHAT) { say?.({ t: 'no', name: 'say', why: 'Slow down: too many messages' }); return; }
    said.push(now); wingSaid.set(token, said);
    translate?.heard(clean);
    const line = { t: 'chat', to: 'wing', pid: -1, name, team, text: clean, tag: gx.wings.tagOf(token), me: false, ...(who.idOf(token) && { who: who.idOf(token) }) };
    for (const [t, tell] of socks) if (mate(t) && !who.mutes(t, token)) tell({ ...line, me: t === token });
  }
  const warText = () => JSON.stringify({ t: 'war', ...gx.warOf() });
  let warSaid = '', warIn = 60, dayIn = 20;
  // step 6 (wings.md): trophies, earned by the Wings of the people on the side that did it (one each, choice):
  // a prize taken (banner), a monster beaten in the core (wreck), a Rift Breach won (shard); the vault comes with it
  function trophy(m, team, kind, what) {
    const done = new Set();
    for (const [token, s] of m.seats) {
      const p = m.g.P(s.pid), id = gx.wings.of(token);
      if (!p || p.bot || p.team !== team || id == null || done.has(id)) continue;
      done.add(id); if (!gx.wings.earn(id, kind)) continue;
      const line = { t: 'chat', to: 'wing', pid: -1, name: p.name, team, text: `${what}: a ${kind} for the Wing's hall`, tag: gx.wings.tagOf(token), news: true };
      for (const t of gx.wings.members(id)) { socks.get(t)?.({ ...line, me: t === token }); tellWing(t); }   // the Wing page and the hall editor see it at once
    }
  }
  // buildings lost while who built them is away: a line in their mail
  function losses(m) {
    if (m.sys === null) return;
    for (const e of m.g.events) if (e.T > (m.trT ?? -1) && e.type === 'structLost') away(gx.builders.get(`${m.sys}:${e.id}`), `Pirates destroyed your ${STRUCT[e.kind].name.toLowerCase()} at ${sysName(m.sys, e.x, e.y)}`);
    for (const e of m.g.events) if (e.T > (m.trT ?? -1) && e.type === 'fellApart') gx.lost(m.sys, e);
  }
  // saved by a teammate: it is theirs from now on (own-things.md)
  function tookOver(m, sid, token) {
    const key = `${m.sys}:${sid}`, was = gx.builders.get(key), s = m.g.structs.find((x) => x.id === sid);
    gx.builder(m.sys, sid, token);
    if (was && was !== token && s) tellThing(was, m.sys, `${m.g.P(m.seats.get(token).pid).name} saved your ${STRUCT[s.kind].name.toLowerCase()} at ${sysName(m.sys, s.x, s.y)}: it is theirs now`);
  }
  // about something you built: in your mail, unless you are there and see it
  const tellThing = (token, sys, line) => {
    if (!mail || matches.some((m) => m.sys === sys && m.seats.get(token)?.send)) return;
    if (mail.report(token, line) && socks.has(token)) tellMail(token);
  };
  // what people built wears down everywhere (docs/lms/own-things.md): sleeping systems, the warnings, and how much each has in other systems
  let wearIn = 0, farIn = 0;
  function upkeep(dt) {
    if ((wearIn -= dt) <= 0) {
      wearIn = 60;
      for (const id of [...gx.records.keys()]) if (!awake(id)) gx.wear(id);
      for (const w of gx.warnings(matches)) {
        if (!mail || matches.some((m) => m.sys === w.sys && m.seats.get(w.token)?.send)) continue;   // they are there and see it
        if (mail.worn(w.token)) tellMail(w.token);
      }
    }
    for (const f of gx.fellApart()) tellThing(f.token, f.sys, `Your ${STRUCT[f.kind].name.toLowerCase()} at ${sysName(f.sys, f.x, f.y)} fell apart: nobody repaired it`);
    if ((farIn -= dt) <= 0) { farIn = 5; for (const m of systems()) for (const [token, s] of m.seats) if (s.send) setFar(m, token); }
  }
  // the card of a 'worn' mail: everything of yours under half its health, what goes first on top
  const needs = (token) => (gx ? gx.thingsOf(token, matches) : []).filter(({ s }) => s.built && worn(s) !== 'fine' && Number.isFinite(lastsFor(s))).sort((a, b) => lastsFor(a.s) - lastsFor(b.s)).slice(0, 30)
    .map(({ sys, s }) => ({ sys, id: s.id, kind: s.kind, place: sysName(sys, s.x, s.y), x: s.x, y: s.y, hp: Math.round((s.hp / kOf(s).hp) * 100), worn: worn(s), left: Math.round(lastsFor(s)), cost: mendCost(s), own: ownKind(s.kind), rep: s.rep > 0 }));
  const wornOf = (token) => gx.thingsOf(token, matches).filter(({ s }) => ownKind(s.kind) && s.built && !(s.rep > 0) && s.hp < kOf(s).hp * MEND_UNDER);
  function setFar(m, token) {
    const p = m.g.P(m.seats.get(token)?.pid); if (!p || p.away) return;
    const n = gx.thingsOf(token, matches).filter((x) => x.sys !== m.sys && ownKind(x.s.kind) && !x.s.starter).length;
    if (n !== (p.far ?? 0)) m.g.setFar(p.id, n);
  }
  // a character's own piece (docs/gear.md): everyone who fought a monster that went down, for the commander they are
  function ownPieces(m) {
    if (m.sys === null) return;
    for (const e of m.g.events) {
      if (e.T <= (m.trT ?? -1) || e.type !== 'monsterDown') continue;
      for (const [token, s] of m.seats) {
        const c = e.who?.includes(s.pid) && gx.commanders.get(token); if (!c) continue;
        const col = gx.looksOf(token), won = winOwn(col, c.who); if (!won) continue;
        socks.get(token)?.({ t: 'looks', looks: col, won }); m.retag(token);
      }
    }
  }
  // the daily missions (games/lms/missions.js, docs/lms/missions.md): kept for each person, counted from what happens in the game, given at once
  // and the missions for points (jobs.js): a monster is called into the system you are in; whoever paid for it has it in their own list
  const jobAt = (id) => systems().find((m) => !m.done && jobsIn(m.g).some((q) => q.job.id === id)) ?? null;
  const seatOf = (token) => { const m = systems().find((x) => x.seats.get(token)?.send); return m ? { m, pid: m.seats.get(token).pid } : null; };
  const leftOf = ({ until, ...o }) => ({ ...o, left: Math.max(0, Math.round((until - now()) / 1000)) });
  function tellMissions(token, news) {
    const ms = gx?.missionsOf(token), say = socks.get(token); if (!ms || !say) return;
    say({ t: 'missions', sets: ms.sets.filter((s) => s.until > now()).map(leftOf), jobs: ms.jobs.filter((j) => j.until > now()).map((j) => { const at = j.paid && !j.done ? jobAt(j.id) : null; return { ...leftOf(j), ...(at && { at: at.sys }) }; }), ...(news && { news }) });
  }
  function missionDay(token, tell = false) {
    const ms = gx?.missionsOf(token); if (!ms) return; const s = seatOf(token), is = visit(ms, token, now(), levelAt(s?.m.g.P(s.pid).xp ?? 0)); if (is) gx.touched(); if (is || tell) tellMissions(token);
    for (const j of ms.jobs) if (j.due && s) payJob(token, j);
  }
  // a beaten one's reward; with its owner not in the galaxy it waits for them
  function payJob(token, j) {
    const s = seatOf(token), r = paysFor(j); gx.touched(); j.done = true; delete j.k; if (!s) { j.due = true; return; }
    delete j.due; s.m.g.grant(s.pid, 'treasure', r.n, r.key); s.m.g.earn(s.pid, 'job', r.xp); tellMissions(token, { job: { id: j.id, tier: j.tier, kind: j.kind } });
  }
  function jobDone(id) { for (const [token, p] of gx.people) for (const j of p.missions?.jobs ?? []) if (j.id === id && j.paid && !j.done) payJob(token, j); }
  // now and then: what is left of a legend is written down, and a monster whose time is up goes
  function jobsKept() {
    const here = systems().flatMap((m) => jobsIn(m.g).map((q) => [m, q])); if (!here.length) return; const own = new Map();
    for (const p of gx.people.values()) for (const j of p.missions?.jobs ?? []) if (j.paid && !j.done && j.until > now()) own.set(j.id, [...(own.get(j.id) ?? []), j]);
    for (const [m, q] of here) {
      const list = own.get(q.job.id); if (!list) { m.g.jobOff(q.job.pid, q.job.id); continue; }
      if (q.job.tier === 'legend') { const k = Math.round(q.hp / m.g.monHp(q.kind, q) * 1000) / 1000; for (const j of list) if (k < 1 && k > 0 && j.k !== k) { j.k = k; gx.touched(); } }
    }
  }
  // start: pay and call it; call: bring it here (again); join: pay in for one a teammate called into this system
  function jobAsk(m, token, pid, { do: what, id }, no) {
    const ms = gx.missionsOf(token), p = m.g.P(pid); if (!ms || !p || typeof id !== 'string') return;
    let j = ms.jobs.find((q) => q.id === id); const mine = !!j, t = now();
    if (what === 'join' && !j) {
      const q = jobsIn(m.g).find((o) => o.job.id === id), from = q && [...gx.people.values()].flatMap((o) => o.missions?.jobs ?? []).find((o) => o.id === id && o.paid && !o.done && o.until > t);
      if (from) j = { id, tier: from.tier, kind: from.kind, lv: from.lv, until: from.until, ...(from.k && { k: from.k }) };
    }
    if (!j || j.done || j.until <= t) { no(WHY.over); return; }
    if (what !== 'call' && j.paid) { no(WHY.paid); return; }
    if (what === 'call' && !j.paid) { no(WHY.start); return; }
    const cost = TIERS[j.tier].cost; if (!j.paid && p.pts.mp < cost) { no(dear(cost, p.pts.mp)); return; }
    if (what !== 'join') {
      const at = jobAt(id); if (at === m) { tellMissions(token); return; }
      if (at) { const r = at.g.jobOff(pid, id); if (!r.ok) { no(r.why); return; } if (j.tier === 'legend' && r.k < 1) j.k = r.k; }
      const r = m.g.job(pid, { id, tier: j.tier, kind: j.kind, lv: j.lv, ...(j.k && { hp: j.k }) }); if (!r.ok) { no(r.why); return; }
    }
    if (!j.paid) { m.g.grant(pid, 'mp', -cost); j.paid = true; if (!mine) ms.jobs.push(j); }
    gx.touched(); tellMissions(token);
  }
  function missionDone(m, token, task, n = 1) {
    const ms = gx?.missionsOf(token), pid = m.seats.get(token)?.pid; if (!ms || pid === undefined) return;
    const r = count(ms, task, n, now()); if (!r) return; gx.touched();
    for (const q of r.gifts) { m.g.grant(pid, 'coins', q.coins); if (q.treasure) m.g.grant(pid, 'treasure', q.treasure, giftKind(token, q.day)); m.g.earn(pid, 'job', q.xp); }
    tellMissions(token, { done: r.done, gifts: r.gifts });
  }
  const counted = new WeakSet();   // events by command have the time of the step before, so each is looked at by itself
  function missionDeeds(m) {
    if (m.sys === null) return; let of = null;
    for (const e of m.g.events) {
      if (counted.has(e)) continue; counted.add(e); if (e.type === 'monsterDown' && e.job) jobDone(e.job); const list = deedsFor(e); if (!list.length) continue;
      of ??= new Map([...m.seats].filter(([, s]) => s.send).map(([token, s]) => [s.pid, token]));
      for (const [pid, task, n] of list) if (of.has(pid)) missionDone(m, of.get(pid), task, n);
    }
  }
  function trophies(m) {
    losses(m);
    missionDeeds(m);
    ownPieces(m);
    if (m.sys !== null && gx.gal.systems[m.sys]?.zone === 'core') for (const e of m.g.events) {
      if (e.T <= (m.trT ?? -1)) continue;
      if (e.type === 'monsterDown' && e.team != null) trophy(m, e.team, 'wreck', `beat a monster in the core`);
    }
    m.trT = m.g.T;
    if (m.mode === 'rift' && m.g.over && !m.trophied) { m.trophied = true; if (m.g.over.winner != null) trophy(m, m.g.over.winner, 'shard', 'won a Rift Breach'); }
  }
  function wars(m) {
    const w = m.g.war; if (!w) return;
    for (const e of w.log) {
      if (e.T <= m.warT) continue;
      const held = e.kind === 'prize' ? gx.prizeOf(m.sys) : -1;
      if (e.kind === 'prize' && gx.takePrize(m.sys, e.team)) {
        if (people && held >= 0) for (const p of people.all()) if (p.team === held && now() - p.seen < AWAY_MS) away(p.token, `${TEAMS[e.team].name} took the prize system ${sysName(m.sys)} from your team`);
        trophy(m, e.team, 'banner', `took the prize ${gx.gal.systems[m.sys].name}`);
        const counts = gx.prizeCounts();
        for (const x of systems()) x.g.prizes(counts);
        const text = JSON.stringify({ t: 'prize', sys: m.sys, team: e.team });
        for (const x of systems()) x.send(text);
      }
      if (e.kind === 'down') {
        gx.score(e.by, WAR.scoreDown * (w.zone === 'core' ? WAR.coreX : 1));
        const token = [...m.seats].find(([, s]) => s.pid === e.pid)?.[0];
        if (token) { homers.get(token)?.(); away(token, `Your mothership was beaten in ${sysName(m.sys)}: it is home again`); }
      }
    }
    m.warT = Math.max(m.warT, ...w.log.map((e) => e.T));
  }
  function tellWar(dt) {
    gx.warTick(dt);
    // hall builds done (wings.md step 3b): the places of those teams are seen again
    const done = gx.wings.due((id) => { for (const t of gx.wings.members(id)) away(t, 'Your Wing\'s hall is finished'); });
    if (done.length) for (const x of systems()) { const s = gx.gal.systems[x.sys]; if (s && (s.hall != null || s.own != null) && done.includes(s.arm)) x.rehall(); }
    warIn -= dt;
    const text = warText();
    if (text === warSaid || (warIn > 0 && text.replace(/"war":\[[^\]]*\]/, '') === warSaid.replace(/"war":\[[^\]]*\]/, ''))) return;
    warSaid = text; warIn = 60;
    for (const x of systems()) x.send(text);
  }
  // a person's first time in a system: they found it, for themselves (Phex: "scanning should be personal")
  function discover(m, token) {
    const p = m.g.P(m.seats.get(token)?.pid);
    if (!p || !gx.find(token, m.sys)) return;
    gx.wings.points(token, 'found'); m.g.earn(p.id, 'found');   // your ship's level (games/lms/levels.js)
    m.seats.get(token).send(JSON.stringify({ t: 'found', sys: m.sys }));
  }
  const galaxyCopy = (bye) => JSON.stringify({ t: 'galcopy', galaxy: gx.seed, at: gx.at, data: seal(gx.copy(matches)), ...(bye && { bye }) });
  function sendGalaxy(bye) {
    if (!gx || !seal) return;
    const sys = systems().filter((m) => m.people());
    if (!sys.length) return;
    const text = galaxyCopy(bye);
    let k = bye ? Infinity : COPY_PHONES;
    for (const m of sys) { if (k <= 0) break; const n = Math.min(k, m.people()); m.send(text, n); k -= n; }
  }

  // one still filling, else a running one, else a new one
  function quick(size, mode = null) {
    const open = matches.filter((m) => !m.code && !m.chill && !m.house && m.size === size && (m.mode === 'rift') === (mode === 'rift') && m.open);
    return open.find((m) => m.g.phase === 'setup') ?? open[0] ?? make(size, null, mode);
  }
  const copyText = (m, bye) => JSON.stringify({ t: 'copy', match: m.id, data: seal(m.copy()), ...(bye && { bye }) });
  function offer(matchId, data) {
    const c = typeof data === 'string' ? opened(data) : null, age = c ? (Date.now() - c.at) / 1000 : Infinity;
    if (!c || c.id !== matchId || c.rules !== RULES_VERSION || Math.abs(age) > COPY_MAX_S || matches.some((m) => m.id === c.id)) return;
    const o = offers.get(c.id);
    if (!o) offers.set(c.id, { copy: c, wait: OFFER_S }); else if (c.n > o.copy.n) o.copy = c;
  }
  function takeOver(dt) {
    for (const [key, o] of offers) {
      o.wait -= dt;
      if (o.wait > 0) continue;
      offers.delete(key);
      const c = o.copy;
      if (c.sys !== undefined) { if (gx?.gal.systems[c.sys] && !awake(c.sys) && systems().length < MAX_AWAKE) matches.push(createMatch({ size: c.size, seed: c.seed, mode: c.mode, from: c, galaxy: { gx, sys: c.sys, rec: null }, ...who, grow: () => used() + 1 <= maxSeats })); continue; }
      if (used() + (c.mode === 'chill' ? c.state.players.length : c.size * (c.mode === 'rift' ? 2 : 4)) <= maxSeats) matches.push(createMatch({ size: c.size, seed: c.seed, code: c.code, mode: c.mode, from: c, ...who, grow: () => used() + 1 <= maxSeats }));
    }
    for (const a of askers) {
      const m = matches.find((x) => x.id === a.id && !x.g.over && x.seats.has(a.token));
      a.wait -= dt;
      if (m) { askers.delete(a); a.enter(m); } else if (a.wait <= 0) { askers.delete(a); a.look(); }
    }
  }
  const byCode = (code) => matches.find((m) => m.code === code && !m.g.over);

  return {
    get matches() { return matches; },
    get galaxy() { return gx; },
    get meet() { return meet; }, get arena() { return arena; },
    get reports() { return reports; },
    // GET /reports?code=...: the testers' reports, newest first; null: wrong code
    reportsFor: (code) => (testerCode && code === testerCode ? [...reports].reverse() : null),
    // GET /players?code=...: the days' player numbers, newest first (counts.js); null: wrong code
    playersFor: (code, n = 30) => (testerCode && code === testerCode ? { now: hereNow().length, days: counts.days(n) } : null),
    stats: () => ({ version: VERSION, matches: matches.length, people: matches.reduce((k, m) => k + m.people(), 0), ...(gx && { awake: systems().length }), disk: !!disk }),
    step(dt) {
      triesIn -= dt; if (triesIn <= 0) { triesIn = 60; tries = 0; }
      if (events && (startIn -= dt) <= 0) { startIn = 5;
        for (const [t, title, soon] of events.due()) { tellMail(t, { got: soon ? { soon: title } : { starts: title } }); tellEvents(t); }
        for (const t of events.again) tellEvents(t);
        const out = notices.due(); for (const [t, name, tag] of out.mailed) tellMail(t, { got: { name: `[${tag}] ${name}` } }); for (const t of out.touched) tellNotices(t);
      }
      counts.step(dt, hereNow);
      if (mail && (sweepIn -= dt) <= 0) { sweepIn = 3600; mail.sweep(); groups.sweep(); }
      saveIn -= dt; if (saveIn <= 0) { saveIn = SAVE_S; if (systems().length) save(); }
      takeOver(dt);
      for (const m of matches) m.step(dt);
      meet?.step(); arena?.step();
      copyIn -= dt;
      if (seal && copyIn <= 0) { copyIn = COPY_S; for (const m of matches) if (!m.g.over && m.people()) m.send(copyText(m), COPY_PHONES); sendGalaxy(false); }
      for (const m of matches) if (m.sys !== null && !m.done) { openings(m); wars(m); }
      if (lounge.size && (standIn -= dt) <= 0) { standIn = STAND_S; tellStand(); }
      for (const m of matches) if (m.done) m.stand?.end();
      if (gx) for (const m of matches) if (!m.done && (m.sys !== null || m.mode === 'rift')) trophies(m);
      if (gx && (dayIn -= dt) <= 0) { dayIn = 20; for (const m of systems()) for (const [token, s] of m.seats) if (s.send) missionDay(token); jobsKept(); }   // the next set at 00:00 UTC
      if (gx) { tellWar(dt); upkeep(dt); }
      for (const m of matches) if (m.done && m.sys !== null) gx.sleep(m);   // asleep: its record stays
      matches = matches.filter((m) => !m.done);
      if (gx) tellWhere();
      const now = list();
      if (now !== listed) { listed = now; for (const send of waiting) send(now); }
    },
    handover() {
      save(); counts.save();
      sendGalaxy(true);
      for (const m of matches) if (seal && !m.g.over && m.people()) m.send(copyText(m, true));
      matches = [];
    },
    connect(send) {
      let brawling = false;   // this phone listens to the Arena
      let racing = null;   // what the race sends to this phone
      let watching = null;   // the 🏗 page's Watch: the match this phone looks into
      let token = null, match = null, asker = null, galWant = false, galNext = null, budget = MAX_CMDS, at = performance.now(), reported = -Infinity;
      // the tester code (docs/lms/testers.md): right, the badge for this phone; '' takes it off; wrong, it says so
      function testerCheck(code, quiet = false) {
        if (typeof code !== 'string') return;
        const was = testers.has(token), ok = !!testerCode && code === testerCode;
        if (ok) testers.add(token); else testers.delete(token);
        if (code || !quiet) say({ t: 'tester', ok });
        if (was !== ok) match?.testerNews(token);
      }
      // a tester's bug report, or a player someone reports (about): kept, and in the server's log
      function report(m, about = null) {
        if (!(about || testers.has(token)) || typeof m.text !== 'string') return;
        const now = performance.now();
        if (now - reported < REPORT_GAP_S * 1000) { say({ t: 'no', name: 'report', why: `One report every ${REPORT_GAP_S} s: wait a moment` }); return; }
        reported = now;
        const p = match?.g.P(match.seats.get(token)?.pid);
        const r = { at: new Date().toISOString(), name: p?.name ?? null, sys: match?.sys ?? null, match: match?.id ?? null, ...(about && { about }), text: m.text.replace(/[^\P{C}\n\t]/gu, '').slice(0, REPORT_MAX) };
        reports.push(r); if (reports.length > REPORTS) reports.shift();
        log(`[report] ${JSON.stringify(r)}`);
        say({ t: 'reported', n: reports.length });
      }
      const say = (m) => send(JSON.stringify(m));
      // arm: the team this phone plays for in the galaxy, when it was there before
      const look = () => { match = null; waiting.add(send); const p = gx?.people.get(token); if (p) say({ t: 'arm', team: p.team }); send(list()); };
      // into match m; null: no room for a new one
      function enter(m, name, team = null, carry = null) {
        if (!m) { say({ t: 'full' }); return false; }
        if (carry && m.sys !== null) carry = { ...carry, scanned: gx.scansOf(token, m.sys) };   // what they scanned here before
        if (!m.join(token, send, name, team, carry)) { say({ t: 'no', name: 'join', why: 'that match is full' }); return false; }
        match = m; waiting.delete(send);
        if (m.sys !== null) { discover(m, token); setFar(m, token); missionDay(token, true); if (m.g.fair != null) missionDone(m, token, 'fair'); }
        const p = m.g.P(m.seats.get(token).pid); if (people) { people.touch(token, p.name, m.sys !== null ? p.team : null); social.met([token, ...[...m.seats].filter(([t, s]) => s.send && t !== token).map(([t]) => t)]); m.retag(token); }
        return true;
      }
      // beaten in a battle zone or the core (war.js): home to your island, whole again; your bank and the ships on
      // their way home come along
      function sendHome() {
        const s = match?.seats.get(token);
        if (!s || match.sys === null) return;
        const p = match.g.P(s.pid), team = p.team, home = gx.gal.homes[team], name = p.name, carry = carryOf(p, match.g.T, match.g);
        if (match.sys === home) return;
        match.g.unseat(s.pid);
        match.gone(token);
        watching?.unwatch(send); watching = null;
        gx.moved(token, home, carry);
        say({ t: 'home', why: 'Your mothership was beaten: back home to your island' });
        if (enter(wake(home), name, team, carry)) gx.seated(token); else look();
      }
      const outside = {
        quick: (m) => enter(m.mode === 'rift' ? quick(riftSizeOf(m.size), 'rift') : quick(mapFor(Number.isFinite(m.size) ? m.size : undefined).teamSize), cleanName(m.name)),
        chill: (m) => enter(matches.find((x) => x.chill && x.sys === null) ?? make(CHILL_SIZE, null, 'chill'), cleanName(m.name)),
        // the galaxy: where you were last, else your arm's home (Phex: "one arm per team"). team: the faction chosen on
        // the start screen; another one than before moves you to its island
        galaxy(m) {
          if (!gx) { say({ t: 'no', name: 'galaxy', why: 'this server has no galaxy' }); return; }
          const p = gx.person(token, m.team), told = gx.turn(token, m.team);
          for (const t of told) tellWing(t);
          if (enter(wake(p.sys), cleanName(m.name), p.team, gx.carryIn(token))) gx.seated(token);
        },
        make(m) { let code; do code = newCode(); while (byCode(code)); enter(make(m.size, code, m.mode === 'rift' ? 'rift' : null), cleanName(m.name)); },
        join(m) {
          const to = typeof m.code === 'string' ? byCode(m.code.toUpperCase()) : matches.find((x) => x.id === m.id && !x.code && !x.chill && !x.house && !x.g.over);
          if (to) enter(to, cleanName(m.name)); else say({ t: 'no', name: 'join', why: m.code ? 'no room with that code' : 'that match is over' });
        },
      };
      const inside = {
        cmd(m) {
          if (m.name !== 'jump' || match.sys === null) {
            // mercs: the Wing level is the server's to say (an Ace needs level 3), whatever the phone sent
            if (m.name === 'rentMerc' && Array.isArray(m.args) && m.args[0] && typeof m.args[0] === 'object') m.args[0] = { ...m.args[0], wingLevel: gx?.wings.levelOf(token) ?? 0 };
            if (m.name === 'giveWing' && !gx?.wings.of(token)) { say({ t: 'no', name: 'giveWing', why: 'You are in no Wing' }); return; }
            const r = match.command(token, m.name, m.args);
            if (m.name === 'giveWing' && r?.ok) for (const t of gx.wings.give(token, r.n) ?? []) tellWing(t);   // the Wing bank (wings.md step 3b)
            if (m.name === 'scan' && r?.ok && match.sys !== null) {
              gx.scan(token, match.sys, m.args[0]);
              if (r.find.kind === 'junk') { const col = gx.looksOf(token); takeLoot(col, `junk-${r.find.key}`); say({ t: 'looks', looks: col }); }   // junk lies with the looks
            }
            if (m.name === 'repair' && r?.took && match.sys !== null) tookOver(match, m.args[0], token);
            if (m.name === 'build' && r?.ok && match.sys !== null) { gx.builder(match.sys, r.id, token); gx.wings.points(token, 'built'); }   // the 🏗 page's Mine across systems
            return;
          }
          // along a lane into the next system: its match, woken if it sleeps
          const to = Array.isArray(m.args) ? m.args[0] : null, s = match.seats.get(token);
          if (!s || !gx.gal.systems[to]) return;
          if (!awake(to) && systems().length >= MAX_AWAKE) { say({ t: 'no', name: 'jump', why: 'The galaxy is busy: try again in a minute' }); return; }
          // the walls (walls.js): only the way in, while exploring only the Warden line
          const shut = gx.shut(token, match.sys, to), is = gx.jumpOf(token, to);
          if (shut.length) { say({ t: 'no', name: 'jump', why: shutWhy(shut[0]) }); return; }
          if (!is) { say({ t: 'no', name: 'jump', why: noWay() }); return; }
          const name = match.g.P(s.pid).name, r = match.command(token, 'jump', [to, is]);
          if (!r?.ok) return;
          match.gone(token);
          watching?.unwatch(send); watching = null;
          gx.moved(token, r.to, r.carry);
          if (enter(wake(r.to), name, gx.person(token).team, r.carry)) gx.seated(token); else look();
        },
        // the 🏗 page (docs/lms/built.md, step 3): your team's systems with something built, and the one picked
        built(m) {
          if (!gx || match.sys === null) return;
          const p = match.g.P(match.seats.get(token)?.pid); if (!p) return;
          const sys = Number.isInteger(m.sys) && gx.gal.systems[m.sys] ? m.sys : null;
          say({ t: 'built', worn: wornOf(token).length, ...gx.builtOf(p.team, token, matches, sys) });
        },
        // everything of your own that is worn, in every system, as far as your bank pays: the worst first (own-things.md)
        mend(m) {
          if (!gx || match.sys === null) return;
          const p = match.g.P(match.seats.get(token)?.pid); if (!p || p.away) return;
          const one = Number.isInteger(m.id) ? { sys: m.sys, id: m.id } : null;   // only this one (a mail's card), else all
          const list = wornOf(token).filter((x) => !one || (x.sys === one.sys && x.s.id === one.id)).sort((a, b) => a.s.hp / kOf(a.s).hp - b.s.hp / kOf(b.s).hp);
          const sum = {}, go = [];
          for (const x of list) {
            const cost = Object.entries(mendCost(x.s)); if (cost.some(([k, n]) => (p[k] ?? 0) < (sum[k] ?? 0) + n)) continue;
            for (const [k, n] of cost) sum[k] = (sum[k] ?? 0) + n; go.push(x);
          }
          if (!go.length || !match.g.payMend(p.id, sum).ok) { say({ t: 'mended', n: 0, left: list.length }); return; }
          for (const { sys, s, m } of go) if (m) m.g.mendFree(s.owner, s.id); else gx.mendAsleep(sys, s.id);
          say({ t: 'mended', n: go.length, left: list.length - go.length, cost: sum }); tellMail(token);
        },
        // the Overview's War tab (docs/lms/hud.md): your team's fights in every system that is awake, your Wing's marked
        fights() {
          if (!gx || match.sys === null) return;
          const p = match.g.P(match.seats.get(token)?.pid); if (!p) return;
          const mate = gx.wings.with(token);
          const list = matches.filter((q) => q.sys != null && !q.g.over && q.g.fleets.length).flatMap((q) => {
            const wing = new Set([...q.seats].filter(([t]) => mate(t)).map(([, s]) => s.pid));
            return warOf(q.g, p.team, { me: q === match ? p.id : -1, wing }).map((f) => ({ sys: q.sys, ...f }));
          });
          list.sort((a, b) => (a.ft < 0) - (b.ft < 0) || (b.sys === match.sys) - (a.sys === match.sys) || b.own + b.their - a.own - a.their);
          say({ t: 'fights', winged: true, list: [list.filter((f) => f.wing && !f.mon), list.filter((f) => !f.wing && !f.mon), list.filter((f) => f.mon).sort((a, b) => b.me - a.me || b.wing - a.wing)].flatMap((q) => q.slice(0, FIGHTS)) });
        },
        // 👁 Watch (step 4): look into another system of the galaxy without moving; it wakes if it sleeps.
        // Only a system where your team has built something (choice).
        watch(m) {
          if (!gx || match.sys === null) return;
          const p = match.g.P(match.seats.get(token)?.pid), sys = m.sys;
          if (!p || !Number.isInteger(sys) || !gx.gal.systems[sys] || sys === match.sys) return;
          if (!gx.builtOf(p.team, token, matches).systems.some((r) => r.sys === sys)) { say({ t: 'no', name: 'watch', why: 'Nothing of your team\'s there' }); return; }
          const w = wake(sys);
          if (!w) { say({ t: 'no', name: 'watch', why: 'The galaxy is busy: try again in a minute' }); return; }
          watching?.unwatch(send);
          watching = w; w.watch(send);
        },
        unwatch() { watching?.unwatch(send); watching = null; },
        // the Stadium: look (the matches one can see), unlook, watch one of them, or the house's
        stand(m) {
          if (!gx || match.sys === null) return;
          if (m.do === 'unlook') { lounge.delete(say); return; }
          if (m.do !== 'look' && m.do !== 'watch') return;
          if (gx.gal.systems[match.sys].fair !== stadium) { say({ t: 'no', name: 'stand', why: 'The matches are at the Stadium' }); return; }
          if (m.do === 'look') { lounge.set(say, ''); tellStand(say); return; }
          let to = m.id === 'house' ? house() : standing().find((x) => x.id === m.id);
          if (m.id === 'house' && !to && (to = make(HOUSE, null, 'rift', true))) { to.g.begin(); to.step(0); }   // it plays while somebody looks on
          watching?.unwatch(send); watching = null;
          if (to?.stand.watch(send)) watching = to.stand; else if (to || m.id === 'house') say({ t: 'no', name: 'stand', why: 'The stand is full: try again in a minute' }); else say({ t: 'no', name: 'stand', why: 'That match is over' });
        },
        // the race for everybody: look (who flies hears more often), join and leave its next start, at: where your ship is
        race(m) {
          if (!meet || match.sys === null) return;
          if (m.do === 'at') meet.report(token, m.r);
          else if (m.do === 'look') meet.look(token, racing = (x) => say({ t: 'race', ...x }));
          else if (m.do === 'unlook') meet.unlook(token);
          else if (m.do === 'leave') meet.leave(token);
          else if (m.do === 'join') {
            if (gx.gal.systems[match.sys].fair !== raceFair) { say({ t: 'no', name: 'race', why: 'The race starts at the Racing fair' }); return; }
            meet.join(token, { name: match.g.P(match.seats.get(token)?.pid)?.name, fleet: m.fleet, colour: m.colour });
          }
        },
        // Brawl for two: look (who waits, who fights), seek an opponent, leave, ready (loaded), in: a gesture, watch a fight
        arena(m) {
          if (!arena || match.sys === null) return;
          if (m.do === 'in') arena.input(token, m.m);
          else if (m.do === 'look') { brawling = true; arena.look(token, (x) => say({ t: 'arena', m: x })); }
          else if (m.do === 'unlook') { brawling = false; arena.unlook(token); }
          else if (m.do === 'leave') arena.leave(token);
          else if (m.do === 'ready') arena.ready(token);
          else if (m.do === 'seek' || m.do === 'watch') {
            if (gx.gal.systems[match.sys].fair !== arenaFair) { say({ t: 'no', name: 'arena', why: 'The fights are at the Arena' }); return; }
            if (m.do === 'watch') arena.watch(token, m.id); else arena.seek(token, { name: match.g.P(match.seats.get(token)?.pid)?.name, who: m.who, wear: m.wear });
          }
        },
        say(m) {
          if (m.to !== 'wing') { match.say(token, m.text, m.to); return; }
          const p = gx && match.sys !== null && match.g.P(match.seats.get(token)?.pid);
          if (p) wingSay(token, p.name, p.team, m.text);
        },
        // the Wings: what you may see (the Wing page opens), or something done (found, apply, accept, ...)
        wing(m) {
          if (!gx || match.sys === null) { say({ t: 'no', name: 'wing', why: 'Wings live in the galaxy' }); return; }
          const p = match.g.P(match.seats.get(token)?.pid); if (!p) return;
          gx.wings.named(token, p.name);
          if (m.do === undefined) { say({ t: 'wing', ...wingView(token, p.team) }); return; }
          const r = gx.wings.act(token, p.team, p.name, m);
          if (!r.ok) { say({ t: 'no', name: 'wing', why: r.why }); return; }
          for (const t of new Set([token, ...r.touched])) tellWing(t);
          if ((m.do === 'accept' || m.do === 'decline') && people) away(people.byId(m.who)?.token, m.do === 'accept' ? `You are in the Wing [${gx.wings.longTagOf(token)}] now: ${p.name} took you in` : `The Wing [${gx.wings.longTagOf(token)}] did not take you in`);
          if (r.hall) for (const x of systems()) { const s = gx.gal.systems[x.sys]; if (s && (s.hall != null || s.own != null) && s.arm === p.team) x.rehall(); }
        },
        // the Aerie's event board (wings.md step 5; Phex: "a central join the event view"): what's on, from your Aerie
        events() {
          if (!gx || match.sys === null) return;
          const mine = gx.wings.of(token), members = new Set(mine != null ? gx.wings.members(mine) : []);
          const open = matches.filter((x) => !x.code && !x.chill && x.open && x.people() && !x.g.over).map((x) => ({ id: x.id, mode: x.mode === 'rift' ? 'rift' : 'battle', size: x.size, people: x.people(),
            min: x.g.phase === 'setup' ? null : Math.floor(x.g.T / 60), wing: [...x.seats.keys()].filter((t) => members.has(t)).length }));
          say({ t: 'events', open, sizes: { rift: [...RIFT.sizes], battle: [null] } });
        },
        // join one: out of the galaxy (your bank stays with you there), into the match; Wing members land on the side of
        // the first of them in it (choice); with wing, the Wing hears of it in its chat
        event(m) {
          if (!gx || match.sys === null) return;
          const p = match.g.P(match.seats.get(token)?.pid), s = gx.gal.systems[match.sys];
          if (!p || s?.aerie !== p.team) { say({ t: 'no', name: 'event', why: 'The event board is in your Aerie' }); return; }
          const mode = m.mode === 'rift' ? 'rift' : null, name = p.name;
          let to = typeof m.id === 'string' ? matches.find((x) => x.id === m.id && !x.code && !x.chill && !x.house && x.open && !x.g.over) ?? null : null;
          if (!to) to = mode ? quick(riftSizeOf(m.size), 'rift') : quick(mapFor(Number.isFinite(m.size) ? m.size : undefined).teamSize);
          const mine = gx.wings.of(token); let team = null;
          if (mine != null && to) for (const t of gx.wings.members(mine)) { const st = to.seats.get(t); if (st && t !== token) { team = to.g.P(st.pid).team; break; } }
          const what = `${to?.mode === 'rift' ? 'Rift Breach' : 'a battle'} ${to?.size}v${to?.size}`;
          match.leave(token);
          if (!enter(to, name, team) && !enter(to, name)) { look(); return; }
          if (m.wing && mine != null) { const line = { t: 'chat', to: 'wing', pid: -1, name, team: p.team, text: `joins ${what} from the Aerie: come along`, tag: gx.wings.tagOf(token), news: true };
            for (const t of gx.wings.members(mine)) if (!who.mutes(t, token)) socks.get(t)?.({ ...line, me: t === token }); }
        },
        // who you are (docs/gear.md): kept for the own piece a won fight gives, shown to others when you want that
        commander(m) {
          if (!gx || match.sys === null) return;
          if (gx.setCommander(token, m)) match.retag(token);
        },
        // treasures (wings.md step 4b): analysed at your own Wing's hall, your mothership at its heart; the server draws
        // what it holds and keeps the looks; others see what you wear
        treasure(m) {
          if (!gx || match.sys === null) { say({ t: 'no', name: 'treasure', why: 'Treasures open in the galaxy' }); return; }
          const pid = match.seats.get(token)?.pid, p = match.g.P(pid); if (!p) return;
          const had = gx.looks.has(token), col = gx.looksOf(token), no = (why) => say({ t: 'no', name: 'treasure', why });
          const tell = (more = {}) => say({ t: 'looks', looks: col, ...more });
          const seen = () => { for (const x of matches) if (x.sys !== null && x.seats.has(token)) x.retag(token); };
          switch (m.do) {
            case undefined: tell(); return;
            // the looks a phone kept before the server did (step 4a): taken once, when the server has none (choice)
            // its junk is not: a phone could write any number, and the market pays for it (choice)
            case 'adopt': if (!had) { const c = cleanCollection(m.looks); c.junk = {}; Object.assign(col, c); seen(); } tell(); return;
            case 'analyse': {
              const h = gx.hallFor(match.sys, token);
              if (!h || h.id !== gx.wings.of(token)) { no('Go to your Wing\'s hall to analyse'); return; }
              if (!nearHall(match.g, p.x, p.y)) { no('Fly your mothership to the hall\'s heart'); return; }
              if (typeof m.kind !== 'string' || !(p.found?.[m.kind] > 0)) { no('No such treasure'); return; }
              const id = rollLoot(Math.random, m.kind);
              analysing.set(token, { kind: m.kind, id, sys: match.sys, at: gx.now(), ms: RARITY[lootOf(id).rarity].s * 1000 });
              say({ t: 'analyse', kind: m.kind, id }); return;
            }
            case 'take': {
              const j = analysing.get(token);
              if (!j || j.sys !== match.sys || gx.now() - j.at < j.ms * 0.9) { no('Not yet'); return; }
              if (!nearHall(match.g, p.x, p.y)) { analysing.delete(token); no('You left the heart: it stopped'); return; }
              const r = match.g.spendTreasure(pid, j.kind, COINS[lootOf(j.id).rarity]); if (!r?.ok) { analysing.delete(token); no(r?.why ?? 'No such treasure'); return; }
              analysing.delete(token); takeLoot(col, j.id); tell({ got: j.id });
              // the Wing hears of it (choice: every find, its rarity)
              const id = gx.wings.of(token), L = lootOf(j.id);
              if (id != null) { const line = { t: 'chat', to: 'wing', pid: -1, name: p.name, team: p.team, text: `opened a treasure: ${L.name} · ${L.rarity}`, tag: gx.wings.tagOf(token), news: true }; for (const t of gx.wings.members(id)) socks.get(t)?.({ ...line, me: t === token }); }
              return;
            }
            case 'stop': analysing.delete(token); return;
            case 'wear': { const r = wear(col, m.slot, m.id ?? null); if (!r.ok) { no(r.why); return; } tell(); seen(); return; }
            case 'buy': { const r = buyLoot(col, m.id); if (!r.ok) { no(r.why); return; } tell(); seen(); return; }
            default: no('?');
          }
        },
        job(m) { if (gx && match.sys !== null) { const pid = match.seats.get(token)?.pid; jobAsk(match, token, pid, m, (why) => say({ t: 'no', name: 'job', why })); } },
        // the Market: Ivan's day with your junk (open), and a piece of it sold (sale): counted again here, paid once
        market(m) {
          if (!gx || match.sys === null) return;
          const pid = match.seats.get(token)?.pid, no = (why) => say({ t: 'no', name: 'market', why }); if (!match.g.P(pid)) return;
          if (gx.gal.systems[match.sys].fair !== marketFair) { no('Ivan sells at the Market'); return; }
          const col = gx.looksOf(token);
          if (m.do === 'open') say({ t: 'market', deal: market.open(token, col.junk) });
          else if (m.do === 'sale') {
            const r = market.sale(token, m, col.junk, (n) => match.g.grant(pid, 'coins', n).ok);
            say({ t: 'market', sold: { id: m.id, n: m.n, ...r } }); if (r.ok) say({ t: 'looks', looks: col });
          }
        },
        ships: (m) => match.ships(token, m.fleet),
        go: () => match.go(token),
        key: () => match.key(token),
        team: (m) => match.team(token, m.team),
        name(m) { const n = cleanName(m.name); match.rename(token, n); if (n) people?.touch(token, n); },
        leave() { lounge.delete(say); watching?.unwatch(send); watching = null; match.leave(token); look(); },
        // after the end: a room meets again under its code, a quick match is the next one
        again() {
          if (!match.g.over) return;
          const { code, size, seats, mode } = match, name = match.g.P(seats.get(token)?.pid)?.name;
          match.leave(token);
          if (!enter(code ? byCode(code) ?? make(size, code, mode) : quick(size, mode), name)) look();
        },
      };
      // who you are, any time (docs/lms/people.md): me what the server keeps of you, code a new recovery code,
      // recover a code typed on another phone: this phone gets that person's key
      const mine = {
        me() { const p = people?.touch(token); say({ t: 'me', kept: !!people, ...(p && { ...people.card(token), code: !!p.code, google: signs ? signs.state(token) : null }) }); },
        // Google (google.js): start, code, take, off
        google(m) { if (!signs) { mine.me(); return; } const r = signs.act(token, m); if (r.token) say({ t: 'recovered', token: r.token, name: people.of(r.token).name }); else if (r.why) say({ t: 'no', name: 'google', why: r.why }); else if (r.found !== undefined) say({ t: 'google', found: r.found, saved: r.saved }); else if (m.do !== 'start') mine.me(); },
        // sign out my other phones: a new key for this one, every other phone's opens nothing (docs/lms/google.md)
        others() { if (!people) { mine.me(); return; } keying = { was: token, to: id(16), live: true }; say({ t: 'newkey', token: keying.to }); },
        code() { if (!people) { mine.me(); return; } say({ t: 'code', code: people.newCode(token) }); },
        // the crew's stories (games/lms/tales.js, docs/lms/crew.md): have is what this phone knows; ask: the day's first time one of the crew contacts them
        tales(m) {
          if (!people) { say({ t: 'tales', kept: false }); return; }
          const day = dayOf(now()), s = mergeTales(cleanTales(people.touch(token).tales), cleanTales(m.have), day), fresh = m.ask === true ? contactToday(s, day) : null;
          people.tales(token, s); say({ t: 'tales', kept: true, tales: s, fresh });
          if (m.ask === false && s.talked === day && match?.sys != null) missionDone(match, token, 'talk');   // a talk is through, also one heard again
        },
        // friends and the blacklist (social.js): do undefined asks for the page, look for one person
        people(m) {
          if (!people) { say({ t: 'people', kept: false }); return; }
          if (m.do === undefined) { tellPeople(token); return; }
          if (m.do === 'look') { say({ t: 'person', who: m.who, person: social.person(token, m.who) }); return; }
          if (m.do === 'report') { const p = typeof m.who === 'string' && people.byId(m.who); if (p && p.token !== token) { people.touch(token); report({ text: typeof m.text === 'string' ? m.text : '' }, { id: p.id, name: p.name, no: p.no, by: people.of(token).id }); } return; }
          const r = social.act(token, m);
          if (!r.ok) { say({ t: 'no', name: 'people', why: r.why }); return; }
          for (const t of new Set(r.touched)) tellPeople(t, t === token && { ...(r.said && { said: r.said }), done: m.do });
        },
        // the mail (mail.js): do undefined asks for it, send { who | name, text, re }, wing { text }, read, keep, del, only
        mail(m) {
          if (!people) { say({ t: 'mail', kept: false }); return; }
          const no = (why) => say({ t: 'no', name: 'mail', why });
          if (m.do === undefined) { tellMail(token); return; }
          if (m.do === 'send') {
            const them = typeof m.who === 'string' ? people.byId(m.who) : people.find(m.name);
            if (!them) { no(m.name !== undefined ? 'Nobody has that name and number' : 'That player is gone'); return; }
            const wing = gx?.wings.of(token), r = mail.send(token, them.id, m.text, { re: m.re, near: wing != null && wing === gx.wings.of(them.token) });
            if (!r.ok) { no(r.why); return; }
            const me = people.of(token).id;
            if (r.to) { translate?.heard(m.text); tellChains(r.to, { who: me, got: { name: people.of(token).name } }); }
            tellChains(token, { who: them.id }); say({ t: 'mailed', to: them.name, who: them.id }); return;
          }
          if (m.do === 'wing') {
            const id = gx?.wings.of(token), role = gx?.wings.roleOf(token);
            if (role !== 'founder' && role !== 'steward') { no('Only the founder and stewards write to the whole Wing'); return; }
            const r = mail.wing(token, gx.wings.longTagOf(token), gx.wings.members(id), m.text);
            if (!r.ok) { no(r.why); return; }
            for (const t of r.to) tellMail(t, { got: { name: `[${gx.wings.longTagOf(token)}] ${people.of(token).name}` } });
            say({ t: 'mailed', to: `your Wing (${r.to.length})` }); return;
          }
          const r = mail.act(token, m); if (!r.ok) no(r.why); tellMail(token);
        },
        // letters between two players (chains.js): do undefined asks for the list, open { who, before } for one, seen, del
        chains(m) {
          if (!people) { say({ t: 'chains', kept: false }); return; }
          const id = people.touch(token).id, who = String(m.who ?? '');
          if (m.do === 'open') {
            const chain = mail.chains.open(id, who, Number.isInteger(m.before) ? m.before : undefined);
            for (const l of chain?.lines ?? []) if (!l.me) translate?.heard(l.text);
            say({ t: 'chain', who, chain, before: m.before ?? null }); if (!mail.chains.seen(id, who)) return;
          } else if (m.do === 'seen') { if (!mail.chains.seen(id, who)) return; } else if (m.do === 'del') mail.chains.del(id, who); else if (m.do !== undefined) return;
          tellChains(token);
        },
        // the group chats (groups.js): do undefined asks for the list, open { g } for one, else make, set, say, seen, leave
        groups(m) {
          if (!people) { say({ t: 'groups', kept: false }); return; }
          if (m.do === undefined) { tellGroups(token); return; }
          const show = (t, g) => { const group = groups.open(t, g); for (const l of group?.lines ?? []) translate?.heard(l.text); socks.get(t)?.({ t: 'group', g, group }); };
          if (m.do === 'open') { groups.act(token, { do: 'seen', g: m.g }); show(token, m.g); tellGroups(token); return; }
          const r = groups.act(token, m);
          if (!r.ok) { say({ t: 'no', name: 'groups', why: r.why }); return; }
          if (r.line) { translate?.heard(r.line.text); for (const t of r.touched) socks.get(t)?.({ t: 'groupline', g: r.g, line: groups.line(t, r.line) }); return; }
          for (const t of r.touched) { tellGroups(t, t === token ? { done: m.do, g: r.g, ...(r.said && { said: r.said }) } : {}); if (m.do !== 'seen' && t !== token) show(t, r.g); }
          if (m.do === 'make' || m.do === 'set') show(token, r.g);
        },
        // a chat line in the reader's language (translate.js, docs/lms/translate.md): n is the phone's own number for it
        translate(m) {
          const n = Number(m.n); if (!Number.isInteger(n) || typeof m.text !== 'string') return;
          const answer = (x) => { if (!ended) say({ t: 'translated', n, ...(x ?? { no: true }) }); };
          if (!translate) { answer(null); return; }
          translate.ask(m.text, m.to, token).then(answer, () => answer(null));
        },
        // the events (events.js): do undefined asks for them, else make, answer, invite, cancel
        calendar(m) {
          if (!people) { say({ t: 'calendar', kept: false }); return; }
          if (m.do === undefined) { tellEvents(token); return; }
          const r = events.act(token, m);
          if (!r.ok) { say({ t: 'no', name: 'calendar', why: r.why }); return; }
          for (const t of new Set([token, ...r.touched])) tellEvents(t, t === token && { done: m.do, ...(r.said && { said: r.said }) });
          for (const t of r.mailed ?? []) tellMail(t, { got: { name: people.of(token).name } });
        },
        // a Wing's notices (notices.js): do undefined asks for them, else make, stop, answer, mute
        notices(m) {
          if (!people) { say({ t: 'notices', kept: false }); return; }
          if (m.do === undefined) { tellNotices(token); return; }
          const r = notices.act(token, m);
          if (!r.ok) { say({ t: 'no', name: 'notices', why: r.why }); return; }
          for (const t of new Set([token, ...r.touched])) tellNotices(t, t === token && { done: m.do, ...(r.said && { said: r.said }) });
          for (const t of r.mailed) tellMail(t, { got: { name: `[${gx.wings.longTagOf(token)}] ${people.of(token).name}` } });
          if (m.do === 'answer') tellMail(token);
        },
        // everything the server has of this person goes, now (docs/lms/mail.md, "What is kept")
        erase(m) {
          if (!people || m.sure !== true) return;
          const id = people.of(token)?.id, was = token;
          watching?.unwatch(send); watching = null; match?.leave(was);
          if (id) { mail.erase(id); social.erase(id); events.erase(id); notices.erase(id); for (const t of groups.erase(id)) tellGroups(t); }
          const told = gx?.erase(was) ?? [];
          people.erase(was); meet?.erase(was); arena?.erase(was); for (const x of [homers, socks, wingSaid, analysing, testers, ends]) x.delete(was);
          for (const x of matches) x.gone(was);
          for (const t of told) tellWing(t);
          save(); say({ t: 'erased' }); end(); waiting.delete(send);
        },
        recover(m) {
          if (!people) { mine.me(); return; }
          if (tries >= RECOVER_MINUTE || codeTries >= RECOVER_PHONE) { say({ t: 'no', name: 'recover', why: 'Too many tries: wait a minute' }); return; }
          tries++; codeTries++;
          const to = people.byCode(m.code);
          if (!to) { say({ t: 'no', name: 'recover', why: 'That code is not right' }); return; }
          say({ t: 'recovered', token: to, name: people.of(to).name });
        },
      };
      let codeTries = 0, keying = null;   // keying: a new key was handed out; the phone says when it has it
      // A key from before the server kept people is replaced by a new one, once. The phone writes the new one down
      // first and says so ('keyed'); a phone that lost the connection in between sends both (next).
      function rekey(was, to) {
        if (socks.get(was) !== say) socks.get(was)?.({ t: 'moved' });
        ends.get(was)?.();   // whoever still plays with the old key
        for (const x of matches) x.rekey(was, to);
        gx?.rekey(was, to); people.rekey(was, to); meet?.rekey(was, to); arena?.rekey(was, to);
        for (const x of [homers, socks, wingSaid, analysing]) x.delete(was);
        save();
      }
      const isKey = (v) => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);
      function hello(m) {
        if (m.v !== VERSION) { say({ t: 'update' }); return; }
        let key = isKey(m.token) ? m.token : id(16);
        if (people) {
          if (isKey(m.next) && people.of(m.next)) key = m.next;
          else if (people.retired(key)) key = id(16);   // an old key opens nothing
          else if (isKey(m.token) && people.stale(key)) {   // also one this server never met: the galaxy it is in may still come from a phone
            keying = { m, was: key, to: id(16) }; say({ t: 'newkey', token: keying.to }); return; }
        }
        welcome(m, key);
      }
      const end = () => { token = null; ended = true; match = null; };
      let ended = false;
      function welcome(m, key) {
        token = key;
        if (people) ends.set(token, end);
        // a player the server knows already, for the start screen; a visitor who only looks is not written down
        const me = people?.of(token);
        say({ t: 'welcome', token, ...(people && { who: me ? { id: me.id, name: me.name, no: me.no, code: !!me.code, google: !!me.google } : null, google: !!signs }), ...(translate && { translate: true }) });
        testerCheck(m.tester, true);   // before the match: its start already carries the badge
        if (gx) homers.set(token, sendHome);
        socks.set(token, say);
        if (people?.of(token)) { tellPeople(token); tellMail(token); tellChains(token); tellEvents(token); tellNotices(token); }   // who waits for an answer
        // this phone holds a newer copy of the galaxy than this server knows (it restarted): ask for it
        if (gx && unseal && m.gal === gx.seed && typeof m.galAt === 'number' && m.galAt > gx.at) { galWant = true; say({ t: 'want', galaxy: gx.seed }); }
        const was = matches.find((x) => !x.g.over && x.seats.has(token));   // dropped out of one: straight back in
        if (was && enter(was)) return;
        if (!unseal || typeof m.had !== 'string') { look(); return; }
        // its match ran on a server that is gone: ask for the copy
        asker = { id: m.had, token, wait: ASK_S, enter(x) { asker = null; if (!enter(x)) look(); }, look() { asker = null; look(); } };
        askers.add(asker);
        say({ t: 'want', match: m.had });
      }
      return {
        get asked() { return !!asker || galWant; },   // a copy may come: far longer than any other message
        message(text) {
          const now = performance.now();
          budget = Math.min(MAX_CMDS, budget + (now - at) / 1000 * MAX_CMDS); at = now;
          if (budget < 1) return;
          budget--;
          let m;
          try { m = JSON.parse(text); } catch { return; }
          if (!m || typeof m !== 'object') return;
          if (ended) return;
          if (keying) {
            if (m.t !== 'keyed') return;
            const k = keying; keying = null;
            if (k.live) {   // from the game itself: this phone comes back at once with its new key
              if (!m.ok || people.retired(k.was)) { say({ t: 'no', name: 'others', why: 'This phone keeps nothing: try it in a normal window' }); return; }
              watching?.unwatch(send); watching = null; match?.drop(k.was, send); match = null;   // its seat waits for it, as after a lost connection
              rekey(k.was, k.to); end(); say({ t: 'recovered', token: k.to, name: people.of(k.to).name, others: true }); return;
            }
            if (m.ok && !people.retired(k.was)) { rekey(k.was, k.to); people.touch(k.to); welcome(k.m, k.to); } else welcome(k.m, m.ok ? id(16) : people.stay(k.was));   // a phone that keeps nothing stays with its old key
            return;
          }
          if (!token) { if (m.t === 'hello') hello(m); else if (m.t === 'signin') signs ? signs.page(m, say) : say({ t: 'signin', why: 'Google sign-in is not switched on yet' }); return; }
          if (people?.retired(token)) { end(); say({ t: 'moved' }); return; }   // signed out from another phone, or deleted there
          if (Object.hasOwn(mine, m.t)) { mine[m.t](m); return; }
          if (m.t === 'tester') { testerCheck(m.code); return; }
          if (m.t === 'numbers') { if (testers.has(token)) say({ t: 'numbers', now: hereNow().length, days: counts.days(7) }); return; }   // the Tester tab
          if (m.t === 'report') { report(m); return; }
          if (m.t === 'galcopy') {
            if (galWant && typeof m.data === 'string') { galWant = false; gx.take(opened(m.data), (sys) => !!awake(sys)); if (galNext) outside.galaxy(galNext); galNext = null; }
            return;
          }
          if (galWant && m.t === 'galaxy' && !match) { galNext = m; return; }   // after its copy is in: it may say where this phone was
          if (asker) { if (m.t === 'copy') offer(asker.id, m.data); return; }
          const can = match ? inside : outside;
          if (Object.hasOwn(can, m.t)) can[m.t](m);
        },
        close() { lounge.delete(say); if (brawling && socks.get(token) === say) arena.unlook(token); if (racing && socks.get(token) === say) { meet.unlook(token); meet.leave(token); } if (ends.get(token) === end) ends.delete(token); if (homers.get(token) === sendHome) homers.delete(token); if (socks.get(token) === say) socks.delete(token); waiting.delete(send); askers.delete(asker); watching?.unwatch(send); watching = null; match?.drop(token, send); match = null; },
      };
    },
  };
}
