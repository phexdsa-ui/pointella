// Last Man Standing online: what the server (server/lms/match.js) and the page
// (net.js) share. The server runs the real game and sends every command that
// went through, marked with the tick it came at. The page runs the same rules
// on the same commands at the same ticks, so its copy stays the same without
// the positions ever being sent. Every CHECK_EVERY ticks the server adds a
// sum of its game; a page whose sum differs asks for the whole game again.
//
//   const args = cleanArgs(g, name, args)   a person's command from the network, checked; null: refuse it
//   const r = createReplica(g, n)           the page's copy, n ticks old
//   r.take({ n, c, h })  r.step()  r.pump()  r.load(n, state)  r.ask(name, args)

import { TYPE_IDS, FLAG_IDS, RULES_VERSION } from './rules.js';
import { STRUCT_IDS } from './build.js';
import { TRADE } from './economy.js';
import { BADGE_IDS, SHOWN } from './points.js';
import { cleanCrewAsk } from './staff.js';
import { MARK_IDS, MARK_EVENTS } from './marks.js';
import { RALLY_TARGETS } from './rally.js';
import { MERC, MISSIONS, RANK_IDS, MERC_NAMES, MERC_LOOKS } from './mercs.js';

// Page and server must speak the same: raise the second number when a message changes.
export const VERSION = `${RULES_VERSION}.52`;   // .52: scan, feed, missions and jobs (missions.js, jobs.js), and what you scanned comes with your seat; .50: a jump says if it discovers, found and the Warden line are your own; .49: a tester asks for the player numbers (numbers); .48: your command crew and its gear (crew, findPiece); .47: letters in chains (chains), one structure mended from a mail; .46: repair everything you have (mend), your structures in other systems (setFar); .45: the Market (market, trade); .44: which badges others see (showBadges); .43: Rift Breach to watch at the Stadium (stand); .42: Brawl for two at the Arena (arena); .41: the race for everybody (race); .40: the crew's stories (tales); .39: treasures can hold junk, kept with the looks (treasure.js); .38: fights, the team's and the Wing's battles for the Overview; .37: join with the fleets you picked; .36: flags on the map (plant, unplant, claim), Together and rallies (together, breakAway, join, quitRally, rallyAttack, go, callOff, leader); .35: the start (wreck, mend, mendSkip; fix in a carry); .34: chat lines translated (translate, translated; translate in welcome); .33: group chats (groups, group, groupline) and mail tidy; .32: ship levels (earn; xp in a carry); .31: Google sign-in (google, signin, others; google in me); .30: events (calendar); .29: mail (mail, mailed, erase, erased); .28: friends and the blacklist (people, person; who in seat and chat, whos in start); .27: players kept by the server (newkey, keyed, next in hello; me, code, recover, recovered); .26: your faction's team (team in galaxy, arm; teams in lobby); .25: the ships you picked (ships; ships in seat and start); .24: your commander (commander; cmd in seat and the Wing page, cmds and commander in start; won in looks; gear in treasures); .23: looks on the server (treasure, looks, analyse; looks and decos in start, deco in seat; spendTreasure); .22: the Wing bank (giveWing, bank, week and building in the Wing page); .21: Wing halls (hall in start, hall, wing do hall); .20: mercs (rentMerc, callMerc, mercHome, dismissMerc commands; mercs in a carry); .19: Wings (wing, tags in start, tag in seat and chat, Wing chat); .18: Rift Breach online (mode in quick, make and the lobby list); .17: testers (hello tester, tester, report, reported; testers in start, tester in seat and chat)

export const TICK = 0.05;
export const CHECK_EVERY = 40;
// every command, the player's id first (begin and addSeat take none); begin, seat, unseat, addSeat and leader (the rally badge) are the server's alone
export const COMMANDS = ['job', 'jobOff', 'feed', 'scan', 'crew', 'findPiece', 'showBadges', 'grant', 'payMend', 'mendFree', 'setFar', 'send', 'boost', 'retreat', 'setType', 'setFlag', 'teleport', 'cancelTeleport', 'shield', 'breaker', 'fortify', 'double', 'help', 'plant', 'unplant', 'claim', 'together', 'breakAway', 'join', 'quitRally', 'rallyAttack', 'go', 'callOff', 'leader', 'build', 'repair', 'defend', 'takeDown', 'upgrade', 'jump', 'begin', 'seat', 'unseat', 'addSeat', 'prizes', 'rentMerc', 'callMerc', 'mercHome', 'dismissMerc', 'giveWing', 'spendTreasure', 'earn', 'wreck', 'mend', 'mendSkip', 'trade'];   // prizes: the server's, like seat (cleanArgs refuses it from a phone)

const num = (v) => typeof v === 'number' && Number.isFinite(v);

function cleanTarget(g, t) {
  if (!t || typeof t !== 'object') return null;
  if (t.kind === 'home') return { kind: 'home' };
  if (t.kind === 'point') return num(t.x) && num(t.y) ? { kind: 'point', x: t.x, y: t.y } : null;
  const there = { ms: () => g.P(t.id), fleet: () => g.F(t.id), battle: () => g.B(t.id), monster: () => g.M(t.id), bonus: () => g.bonuses.some((b) => b.id === t.id), deposit: () => (g.deposits ?? []).some((d) => d.id === t.id), portal: () => (g.structs ?? []).some((s) => s.id === t.id && s.kind === 'portal'), pirate: () => (g.pirates ?? []).some((p) => p.id === t.id) };
  return Number.isInteger(t.id) && Object.hasOwn(there, t.kind) && there[t.kind]() ? { kind: t.kind, id: t.id } : null;
}

// The arguments after the player's id, rebuilt from what the network sent.
export function cleanArgs(g, name, a) {
  if (!Array.isArray(a)) return null;
  const setup = name === 'setType' || name === 'setFlag';
  if (g.phase === 'setup' && !setup) return null;
  switch (name) {
    case 'send': {
      const to = cleanTarget(g, a[1]);
      return to && Array.isArray(a[0]) && a[0].length <= 5 && a[0].every(Number.isInteger) ? [a[0], to, ...(a[2]?.form === true ? [{ form: true }] : [])] : null;
    }
    case 'boost': case 'retreat': case 'breaker': return Number.isInteger(a[0]) ? [a[0]] : null;
    case 'setType': return Number.isInteger(a[0]) && TYPE_IDS.includes(a[1]) ? [a[0], a[1]] : null;
    case 'setFlag': return Number.isInteger(a[0]) && FLAG_IDS.includes(a[1]) ? [a[0], a[1]] : null;
    case 'teleport': {   // the spot, and the group's fleets that come along
      const fids = a[2] ?? [];
      return num(a[0]) && num(a[1]) && Array.isArray(fids) && fids.length <= 5 && fids.every(Number.isInteger) ? [a[0], a[1], fids] : null;
    }
    case 'help': return (a[0] === 'defend' || a[0] === 'attack') && num(a[1]) && num(a[2]) ? [a[0], a[1], a[2]] : null;
    case 'plant': {   // left, the seconds until an event starts, counts from here, not from what a phone's clock says
      if (!MARK_IDS.includes(a[0]) || !num(a[1]) || !num(a[2])) return null;
      const o = a[3] ?? {}, on = o.on && Number.isInteger(o.on.id) && ['ms', 'fleet', 'monster', 'pirate', 'struct'].includes(o.on.kind) ? { kind: o.on.kind, id: o.on.id } : null;
      if (a[0] !== 'event') return [a[0], a[1], a[2], { on }];
      return num(o.at) ? [a[0], a[1], a[2], { at: Math.round(o.at), left: Math.round((o.at - Date.now()) / 1000), what: Object.hasOwn(MARK_EVENTS, o.what) ? o.what : 'meet' }] : null;
    }
    case 'showBadges': return typeof g.showBadges === 'function' && Array.isArray(a[0]) && a[0].length <= SHOWN && a[0].every((id) => BADGE_IDS.includes(id)) ? [a[0]] : null;
    case 'crew': { const m = typeof g.crew === 'function' ? cleanCrewAsk(a[0]) : null; return m && [m]; }   // your command crew (staff.js); findPiece is the server's
    case 'feed': return typeof g.feed === 'function' && typeof a[0] === 'string' && a[0].length < 20 ? [a[0]] : null;
    case 'scan': return typeof g.scan === 'function' && Number.isInteger(a[0]) ? [a[0]] : null;
    case 'unplant': case 'claim': return Number.isInteger(a[0]) ? [a[0]] : null;
    case 'join': return !Number.isInteger(a[0]) ? null : a[1] == null ? [a[0]] : Array.isArray(a[1]) && a[1].length <= 5 && a[1].every(Number.isInteger) ? [a[0], a[1]] : null;   // the flag, and which fleets (none named: all that are free)
    case 'jump': return typeof g.jump === 'function' && Number.isInteger(a[0]) ? [a[0], ...(a[1] && typeof a[1] === 'object' ? [{ ...(a[1].fresh && { fresh: true }), ...(a[1].lit && { lit: true }) }] : [])] : null;   // what follows is the server's to say (match.js), never the phone's
    case 'build': return STRUCT_IDS.includes(a[0]) && num(a[1]) && num(a[2]) ? [a[0], a[1], a[2]] : null;
    case 'repair': case 'defend': case 'takeDown': case 'upgrade': return Number.isInteger(a[0]) ? [a[0]] : null;
    case 'together': return [a[0] === true];
    case 'rallyAttack': { const to = cleanTarget(g, a[0]); return to && RALLY_TARGETS.includes(to.kind) ? [to] : null; }
    case 'quitRally': case 'go': case 'callOff': case 'breakAway': case 'shield': case 'fortify': case 'double': case 'cancelTeleport': return [];
    case 'wreck': case 'mend': case 'mendSkip': return typeof g[name] === 'function' ? [] : null;   // the start (repair.js)
    // mercs (mercs.js): a test crew never comes from a phone; wingLevel is put in by the server (match.js), never the phone's
    case 'rentMerc': {
      const o = a[0];
      if (!o || typeof o !== 'object' || !RANK_IDS.includes(o.rank) || !Object.hasOwn(MERC.hours, o.hours)) return null;
      return [{ rank: o.rank, hours: +o.hours, name: MERC_NAMES.includes(o.name) ? o.name : MERC_NAMES[0], look: MERC_LOOKS.includes(o.look) ? o.look : MERC_LOOKS[0], wingLevel: Number.isInteger(o.wingLevel) ? Math.max(0, Math.min(10, o.wingLevel)) : 0 }];
    }
    case 'callMerc': {
      if (!Number.isInteger(a[0]) || !MISSIONS.includes(a[1])) return null;
      const t = a[2];
      let to = null;
      if (t != null) {
        if (t.kind === 'me') to = { kind: 'me' };
        else if (t.kind === 'hauler' || t.kind === 'struct') to = Number.isInteger(t.id) ? { kind: t.kind, id: t.id } : null;
        else to = cleanTarget(g, t);
        if (!to) return null;
      }
      const types = a[3] == null ? null : Array.isArray(a[3]) && a[3].length <= 5 && a[3].every((k) => TYPE_IDS.includes(k)) ? [...a[3]] : undefined;
      return types === undefined ? null : [a[0], a[1], to, types];
    }
    case 'trade': return TRADE.kinds.includes(a[0]) && TRADE.kinds.includes(a[1]) && Number.isInteger(a[2]) && a[2] > 0 ? [a[0], a[1], a[2]] : null;
    case 'mercHome': case 'dismissMerc': return Number.isInteger(a[0]) ? [a[0]] : null;
    case 'giveWing': return typeof g.giveWing === 'function' && Number.isInteger(a[0]) && a[0] > 0 && a[0] <= 1e6 ? [a[0]] : null;   // the Wing bank (wings.md step 3b)
    default: return null;
  }
}

// One number for the state of a game (whole units: the last digits may differ between browsers).
export function sum(g) {
  let h = 2166136261;
  const add = (v) => { h = Math.imul(h ^ (Math.round(v) | 0), 16777619); };
  for (const p of g.players) { add(p.x); add(p.y); add(p.points); add(p.reserve); add(p.hull); }
  for (const p of g.players) if (p.energy !== undefined) { add(p.energy); add(p.ore); add(p.ice); add(p.gas); add(p.crystal ?? 0); add(p.antimatter ?? 0); add(p.fix ?? -1); }
  for (const b of g.banks ?? []) { add(b.energy); add(b.ore); add(b.ice); add(b.gas); add(b.crystal ?? 0); add(b.antimatter ?? 0); }
  for (const s of g.structs ?? []) { add(s.x); add(s.y); add(s.hp); add(s.built ? 1 : 0); add(s.lv ?? 1); }
  for (const h of g.haulers ?? []) { add(h.x); add(h.y); }
  for (const p of g.pirates ?? []) { add(p.x); add(p.y); add(p.hp); }
  add(g.pirateAt ?? 0);
  for (const f of g.fleets) { add(f.x); add(f.y); add(f.ships); add(f.state.length); }
  for (const m of g.monsters) add(m.hp);
  for (const m of g.marks ?? []) { add(m.id); add(m.x); add(m.y); add(m.who ?? -1); for (const i of m.in ?? []) add(i.pid * 2 + (i.ready ? 1 : 0)); add(m.attack?.at ?? -1); }
  for (const q of g.forms ?? []) { add(q.id); add(q.x); add(q.y); add(q.at.length); }
  add(g.battles.length); add(g.rand.save()); add(g.T); add(g.over ? g.over.winner + 1 : 0);
  return h >>> 0;
}

export function createReplica(g, n = 0) {
  const raw = Object.fromEntries(COMMANDS.map((c) => [c, g[c]]));
  let cmds = [], sums = new Map();
  const r = {
    n, target: n,   // ticks played, ticks the server has sent
    wrong: false,   // the last sum differed: ask for the whole game
    take(m) {
      for (const c of m.c) cmds.push(c);
      if (m.h) sums.set(m.h[0], m.h[1]);
      r.target = m.n;
    },
    // the commands due now
    pump() {
      let k = 0;
      while (k < cmds.length && cmds[k][0] <= r.n) { const [, name, ...args] = cmds[k++]; raw[name]?.(...args); }
      if (k) cmds.splice(0, k);
      return k;
    },
    step() {
      r.pump();
      if (r.n >= r.target) return false;
      g.step(TICK);
      r.n++;
      const want = sums.get(r.n);
      if (want !== undefined) { sums.delete(r.n); if (want !== sum(g)) r.wrong = true; }
      r.pump();
      return true;
    },
    load(at, state) { cmds = []; sums = new Map(); g.load(state); r.n = r.target = at; r.wrong = false; },
    // what a command would answer now, changing nothing: the real one comes back from the server
    ask(name, args) {
      const was = g.save(), events = g.events.slice();
      const answer = raw[name](...args);
      g.load(was); g.events.length = 0; g.events.push(...events);
      return answer;
    },
  };
  return r;
}
