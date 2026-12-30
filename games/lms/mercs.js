// Last Man Standing: mercs, crews you rent by the hour and call for missions in
// the chill galaxy (docs/lms/mercs.md). Phex: "called mercs. belongs in the
// aerie", "price is own resources. i see up to 3 mercs ... simply asaignable to
// tasks ... no simple ship regeneration. you call them for a mission, they leave
// after (or get destroyed) and are 10 minutes gone to recover", "i was fine with
// the hourly rental model, just with breaks", "they do their job and cost time.
// you can send them home at any time", "i dont think that they belong in any
// battle zones". No DOM: the server runs it too.
//
//   createMercs(g, { ev, yes, no, RULES, TYPES, R })   chill only: g.merc (and the commands below)
//   g.rentMerc(pid, { name, rank, hours, look, test })  at your team's Merc dock (g.dock: the team whose Aerie this is), from your own bank
//   g.callMerc(pid, crewId, mission, target, types)     a mission: 'hunt' | 'guard' | 'escort' | 'raid' | 'aid'
//   g.mercHome(pid, crewId)                             send it home (a break follows)
//   g.dismissMerc(pid, crewId)                          let it go: half of the unused rent comes back
//   g.merc.crews[pid]: [{ id, name, rank, look, left, breakUntil, seat, mission, test }]
//   a merc's seat: p.merc = { owner, crew } on a mission, { owner: -1 } when free (an empty seat)
//   g.merc.carry(pid) / arrive(pid, list) / gone(pid)   your crews travel with you (travel.js carryOf, g.seat, g.unseat)
//
// The crew's brain is part of the rules (it sends fleets like a person, with the rules' own send), so every
// copy of the game agrees on what it does without extra messages.
import { left as leftText, t as txt } from '../../ui/text.js';

export const MERC = Object.freeze({
  crews: 3,             // a person (Phex: "up to 3")
  breakS: 600,          // after every mission, done, beaten or sent home (Phex: "10 minutes gone to recover")
  hours: Object.freeze({ 1: 1, 3: 2.5, 8: 6 }),   // rent for so many hours costs so many hours' price (choice)
  refund: 0.5,          // dismissing: this much of the unused rent comes back (choice)
  ranks: Object.freeze({   // my numbers (choice), from the first draft (Phex: "i was fine with the hourly rental model")
    rookie: Object.freeze({ name: txt('Rookie'), fill: 0.6, hull: 0.6, rent: Object.freeze({ ore: 120, energy: 80 }), wing: 0, chev: 1 }),
    veteran: Object.freeze({ name: txt('Veteran'), fill: 1, hull: 1, rent: Object.freeze({ ore: 240, energy: 160, gas: 40 }), wing: 0, chev: 2 }),
    ace: Object.freeze({ name: txt('Ace'), fill: 1, hull: 1.5, rent: Object.freeze({ ore: 360, energy: 240, gas: 60, crystal: 10 }), wing: 3, chev: 3 }),
  }),
  guardR: 900,          // a guard fights what comes this close to its spot
  escortR: 900,         // an escort fights what comes this close to what it escorts
  keepR: 300,           // an escort's fleets stay this close
  aidQuietS: 5,         // Aid ends when your fight has been over this long
  thinkS: 1,            // a crew looks round once a second
  spawnR: 420,          // a crew warps in this far from where it is needed
});
export const MISSIONS = Object.freeze(['hunt', 'guard', 'escort', 'raid', 'aid']);
export const MISSION_ICON = Object.freeze({ hunt: 'target', guard: 'defend', escort: 'send', raid: 'alert', aid: 'help' });
export const MISSION_NAMES = Object.freeze({ hunt: txt('Hunt'), guard: txt('Guard'), escort: txt('Escort'), raid: txt('Break the raid'), aid: txt('Aid') });
export const RANK_IDS = Object.freeze(Object.keys(MERC.ranks));
// captains' names (the roster of the day draws from them)
export const MERC_NAMES = Object.freeze(['Old Brass', 'Vesper', 'Kettle', 'Saltglass', 'Nine Moons', 'Hollow Jack', 'Tinder', 'Grey Halyard',
  'Marrow', 'Quill', 'Ashlock', 'Long Shore', 'Rook', 'Ember Vane', 'Copperjaw', 'Still Water', 'Patch', 'Lantern', 'Sorrel', 'Dun Arrow']);
export const MERC_LOOKS = Object.freeze(['clockwork', 'bloom', 'poison', 'mimic']);

// what a rent costs: rank and hours
export function rentCost(rank, hours) {
  const r = MERC.ranks[rank], k = MERC.hours[hours];
  if (!r || !k) return null;
  return Object.fromEntries(Object.entries(r.rent).map(([res, n]) => [res, Math.round(n * k)]));
}
// six captains a day, the same for a whole team: a seed and the day number pick them
export function rosterOf(seed, day) {
  let s = (Math.imul(seed | 0, 2654435761) ^ Math.imul(day | 0, 40503) ^ 0x9e3779b9) >>> 0;
  const next = () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5) >>> 0; return s / 4294967296; };
  const names = [...MERC_NAMES], out = [];
  for (let i = 0; i < 6; i++) { const k = Math.floor(next() * names.length); out.push({ name: names.splice(k, 1)[0], look: MERC_LOOKS[Math.floor(next() * MERC_LOOKS.length)] }); }
  return out;
}

export function createMercs(g, { ev, yes, no, RULES, TYPES, R }) {
  const m = { crews: {}, nextCrew: 1 };
  // the rules' own send, addSeat and unseat (rules.js hands them over before anyone wraps them): the server logs
  // the wrapped ones and a phone sends them on, but the brain runs on every copy, so it must not do either
  const raw = {};
  m.use = (fns) => Object.assign(raw, fns);
  const P = (id) => g.players[id];
  const mine = (pid) => (m.crews[pid] ??= []);
  const crewOf = (pid, cid) => (m.crews[pid] ?? []).find((c) => c.id === cid) ?? null;
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const busySeat = (p) => !!p.merc && p.merc.owner >= 0;
  m.isMerc = busySeat;
  m.ownerOf = (p) => (busySeat(p) ? p.merc.owner : p.id);   // whose a merc's kills and loot are
  m.crewOf = crewOf;
  m.state = (c) => (c.mission ? 'mission' : g.T < c.breakUntil ? 'break' : 'ready');

  // ---------- renting, at the Merc dock ----------
  g.rentMerc = (pid, o = {}) => {
    const p = P(pid);
    if (!p || p.away || busySeat(p)) return no(txt('no seat'));
    const rank = o.rank ?? 'veteran', hours = o.hours ?? 1, cost = rentCost(rank, hours);
    if (!cost) return no(txt('no such rent'));
    if (mine(pid).length >= MERC.crews) return no(txt('{crews} crews at most', { crews: MERC.crews }));
    if (!o.test && g.dock !== p.team) return no(txt('rent at the Merc dock in your Aerie'));
    const lv = MERC.ranks[rank].wing;
    if (!o.test && lv && (o.wingLevel ?? 0) < lv) return no(txt('an Ace needs your Wing at level {lv}', { lv }));
    if (!o.test) {
      const short = Object.entries(cost).find(([k, n]) => (p[k] ?? 0) < n);
      if (short) return no(txt('needs {short} {short2} (you have {p})', { short: short[1], short2: txt(short[0]), p: Math.floor(p[short[0]] ?? 0) }));
      for (const [k, n] of Object.entries(cost)) p[k] -= n;
    }
    const name = String(o.name ?? MERC_NAMES[(m.nextCrew - 1) % MERC_NAMES.length]).slice(0, 24);
    const c = { id: m.nextCrew++, name, rank, look: MERC_LOOKS.includes(o.look) ? o.look : 'clockwork', left: hours * 3600, paid: o.test ? 0 : 1, breakUntil: 0, seat: -1, mission: null, test: !!o.test };
    mine(pid).push(c);
    ev({ type: 'mercRent', pid, crew: c.id, name, rank, x: p.x, y: p.y });
    return yes({ crew: c.id, cost: o.test ? {} : cost });
  };
  g.dismissMerc = (pid, cid) => {
    const c = crewOf(pid, cid); if (!c) return no(txt('no such crew'));
    if (c.mission) release(pid, c, 'dismissed', false);
    const back = {};
    if (c.paid) for (const [k, n] of Object.entries(MERC.ranks[c.rank].rent)) { back[k] = Math.floor(n * c.left / 3600 * MERC.refund); P(pid)[k] = (P(pid)[k] ?? 0) + back[k]; }
    m.crews[pid] = mine(pid).filter((q) => q !== c);
    ev({ type: 'mercGone', pid, crew: cid, name: c.name, why: 'dismissed' });
    return yes({ back });
  };

  // ---------- a mission ----------
  // where it is needed: the target's spot (and checks that it is a target)
  function anchorOf(pid, mission, t) {
    const me = P(pid);
    if (mission === 'hunt') { const mo = t?.kind === 'monster' ? g.M(t.id) : null; return mo?.alive ? { x: mo.x, y: mo.y } : null; }
    if (mission === 'guard') {
      if (t?.kind === 'struct') { const s = (g.structs ?? []).find((q) => q.id === t.id); return s && s.team === me.team ? { x: s.x, y: s.y } : null; }
      if (t?.kind === 'point' && Number.isFinite(t.x) && Number.isFinite(t.y)) return { x: t.x, y: t.y };
      return null;
    }
    if (mission === 'escort') {
      if (!t || t.kind === 'me') return { x: me.x, y: me.y };
      if (t.kind === 'hauler') { const h = (g.haulers ?? []).find((q) => q.id === t.id); return h && h.team === me.team ? { x: h.x, y: h.y } : null; }
      return null;
    }
    if (mission === 'raid') return g.pirates?.length ? { x: me.x, y: me.y } : null;
    if (mission === 'aid') return fightOf(pid) ? { x: me.x, y: me.y } : null;
    return null;
  }
  const NOPE = { hunt: txt('pick a monster'), guard: txt('pick a spot or a structure of your team'), escort: txt('pick yourself or a convoy of yours'), raid: txt('no raid here now'), aid: txt('you are in no fight') };
  // your fight now: a monster your fleets fight, or a battle at your mothership
  function fightOf(pid) {
    const f = g.fleets.find((q) => q.owner === pid && q.state === 'monster' && q.mon != null && g.M(q.mon)?.alive);
    if (f) return { kind: 'monster', id: f.mon };
    const b = g.battles.find((q) => q.ms === pid);
    return b ? { kind: 'battle', id: b.id } : null;
  }
  // a free spot near a place: off the rocks, off the edge, away from motherships
  function spotNear(x, y, r) {
    for (let k = 0; k < 48; k++) {
      const a = k * 2.39996, rr = r + (k >> 4) * 160, sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr;
      if (Math.hypot(sx, sy) > R - 260 || g.inRock(sx, sy, 120) || g.inZone(sx, sy)) continue;
      if (g.players.some((q) => !q.away && Math.hypot(q.x - sx, q.y - sy) < 280)) continue;
      return { x: sx, y: sy };
    }
    return null;
  }
  function seatFor(team) {
    const free = g.players.find((q) => q.away && q.merc && q.merc.owner < 0 && q.team === team);
    if (free) return free;
    const r = raw.addSeat(team);
    return r.ok ? P(r.pid) : null;
  }
  g.callMerc = (pid, cid, mission, target = null, types = null) => {
    const me = P(pid), c = crewOf(pid, cid);
    if (!me || me.away || busySeat(me)) return no(txt('no seat'));
    if (!c) return no(txt('no such crew'));
    if (c.mission) return no(txt('{name} is on a mission', { name: c.name }));
    if (g.T < c.breakUntil) return no(txt('{name} is back in {time}', { name: c.name, time: leftText(c.breakUntil - g.T) }));
    if (c.left <= 0) return no(txt('the rent is over'));
    if (!MISSIONS.includes(mission)) return no(txt('no such mission'));
    if (g.war?.zone) return no(txt('mercs stay out of battle zones and the core'));
    const at = anchorOf(pid, mission, target);
    if (!at) return no(NOPE[mission]);
    // it warps in: by a hunt's monster on your side of it, by a guard's spot, else by you
    let ax = at.x, ay = at.y;
    if (mission === 'hunt') { const dd = Math.hypot(me.x - at.x, me.y - at.y) || 1, k = Math.min(1, 520 / dd); ax = at.x + (me.x - at.x) * k; ay = at.y + (me.y - at.y) * k; }
    const spot = spotNear(ax, ay, mission === 'hunt' ? 200 : MERC.spawnR);
    if (!spot) return no(txt('no room for it there'));
    const s = seatFor(me.team);
    if (!s) return no(txt('no seat for it'));
    const rk = MERC.ranks[c.rank];
    s.away = false; s.merc = { owner: pid, crew: c.id }; s.name = c.name; s.x = spot.x; s.y = spot.y;
    s.reserve = 0; s.nextShips = Infinity; s.hull = RULES.hull * rk.hull; s.defeated = false; s.lastStand = 'none';
    s.treasures = 0; s.found = {}; s.tpTo = null; s.shieldOn = false;
    const tt = Array.isArray(types) ? types : null;
    s.fleets.forEach((f, i) => {
      const ty = tt?.[i] && TYPES[tt[i]] ? tt[i] : MIX[mission][i];
      const a = f.idx / RULES.fleets * Math.PI * 2 - Math.PI / 2;
      Object.assign(f, { type: ty, ships: Math.round(g.capOf(ty) * rk.fill), start: Math.round(g.capOf(ty) * rk.fill), state: 'home', order: null, path: null, mon: null, battle: null, retreat: 0, boostUntil: 0, cargo: 0, fill: 0,
        x: s.x + Math.cos(a) * 125, y: s.y + Math.sin(a) * 125, hx: Math.cos(a), hy: Math.sin(a) });
    });
    c.seat = s.id; c.mission = { kind: mission, target: target ? { ...target } : null, since: g.T, quiet: 0, think: 0 };
    ev({ type: 'mercIn', pid, crew: c.id, seat: s.id, name: c.name, mission, team: s.team, x: s.x, y: s.y });
    return yes({ seat: s.id });
  };
  // each mission's suggested mix (choice): the five fleets' types
  const MIX = { hunt: ['lance', 'lance', 'lance', 'ward', 'lance'], guard: ['ward', 'ward', 'lance', 'ward', 'dart'], escort: ['dart', 'ward', 'dart', 'ward', 'lance'], raid: ['dart', 'dart', 'dart', 'dart', 'lance'], aid: ['lance', 'ward', 'dart', 'lance', 'ward'] };
  m.MIX = MIX;
  g.mercHome = (pid, cid) => {
    const c = crewOf(pid, cid); if (!c) return no(txt('no such crew'));
    if (!c.mission) return no(txt('{name} is not on a mission', { name: c.name }));
    release(pid, c, 'home', true);
    return yes({ back: c.breakUntil });
  };
  // the crew leaves: it warps out, its seat is empty again, a break follows
  function release(pid, c, why, rest = true) {
    const s = P(c.seat);
    if (s) {
      raw.unseat(s.id);
      s.merc = { owner: -1 };
      s.name = 'Merc berth';
    }
    ev({ type: 'mercOut', pid, crew: c.id, name: c.name, why, seat: c.seat, team: s?.team, x: s?.x ?? 0, y: s?.y ?? 0 });
    c.mission = null; c.seat = -1;
    if (rest) c.breakUntil = g.T + MERC.breakS;
  }

  // ---------- the brain: what a crew does on its mission (only commands a person has) ----------
  const free = (f) => f.ships > 0 && !f.battle && !(f.retreat > 0) && f.state !== 'monster' && f.state !== 'battle';
  const going = (f, kind, id) => f.order && f.order.kind === kind && f.order.id === id;
  function sendTo(s, fleets, target) { const ids = fleets.map((f) => f.id); if (ids.length) raw.send(s.id, ids, target); }
  // threats near a place: pirates, monsters your team fights there
  function threatNear(x, y, r, team) {
    let best = null, bd = r;
    for (const q of g.pirates ?? []) { const dd = Math.hypot(q.x - x, q.y - y); if (dd < bd) { bd = dd; best = { kind: 'pirate', id: q.id }; } }
    if (best) return best;
    for (const mo of g.monsters) {
      if (!mo.alive) continue;
      const dd = Math.hypot(mo.x - x, mo.y - y);
      if (dd < r && g.fleets.some((f) => f.state === 'monster' && f.mon === mo.id && g.P(f.owner).team === team)) return { kind: 'monster', id: mo.id };
    }
    return null;
  }
  // fleets spread round a spot (a ring, so they don't sit on top of each other)
  function holdRound(s, x, y, r) {
    s.fleets.forEach((f, i) => {
      if (!free(f)) return;
      const a = i / s.fleets.length * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (Math.hypot(f.x - px, f.y - py) > 160 && !(f.order?.kind === 'point' && Math.hypot(f.order.x - px, f.order.y - py) < 120)) raw.send(s.id, [f.id], { kind: 'point', x: px, y: py });
    });
  }
  function attack(s, t) {
    const fl = s.fleets.filter((f) => free(f) && !going(f, t.kind, t.id));
    sendTo(s, fl, t);
  }
  // one look round; answers why the mission is over, or null
  function think(pid, c, s) {
    const me = P(pid), k = c.mission.kind, t = c.mission.target;
    if (k === 'hunt') {
      const mo = g.M(t.id);
      if (!mo?.alive) return 'done';
      attack(s, { kind: 'monster', id: mo.id });
      return null;
    }
    if (k === 'guard') {
      const at = anchorOf(pid, 'guard', t);
      if (!at) return 'done';   // what it guarded is gone
      const th = threatNear(at.x, at.y, MERC.guardR, me.team);
      if (th) attack(s, th); else holdRound(s, at.x, at.y, 160);
      return null;
    }
    if (k === 'escort') {
      const at = anchorOf(pid, 'escort', t);
      if (!at) return 'done';   // the convoy arrived (or is lost)
      const th = threatNear(at.x, at.y, MERC.escortR, me.team);
      if (th) attack(s, th); else holdRound(s, at.x, at.y, MERC.keepR * 0.6);
      return null;
    }
    if (k === 'raid') {
      if (!g.pirates?.length) return 'done';
      // every fleet at the nearest pirate to it
      for (const f of s.fleets) {
        if (!free(f)) continue;
        let best = null, bd = Infinity;
        for (const q of g.pirates) { const dd = d(f, q); if (dd < bd) { bd = dd; best = q; } }
        if (best && !going(f, 'pirate', best.id)) raw.send(s.id, [f.id], { kind: 'pirate', id: best.id });
      }
      return null;
    }
    if (k === 'aid') {
      const fight = fightOf(pid);
      if (!fight) { c.mission.quiet += MERC.thinkS; return c.mission.quiet >= MERC.aidQuietS ? 'done' : null; }
      c.mission.quiet = 0;
      attack(s, fight);
      return null;
    }
    return 'done';
  }

  m.tick = (dt) => {
    for (const [k, list] of Object.entries(m.crews)) {
      const pid = +k, owner = P(pid);
      for (const c of [...list]) {
        // the rent runs while you play (breaks too), not while you are away
        if (owner && !owner.away && !busySeat(owner)) c.left -= dt;
        if (c.left <= 0) {
          if (c.mission) release(pid, c, 'rent', false);
          m.crews[pid] = mine(pid).filter((q) => q !== c);
          ev({ type: 'mercGone', pid, crew: c.id, name: c.name, why: 'rent' });
          continue;
        }
        if (!c.mission) continue;
        const s = P(c.seat);
        // you left (a jump, offline): its mission ends
        if (!owner || owner.away) { release(pid, c, 'you left', true); continue; }
        // beaten: its mothership down, or no ship left (nothing grows back)
        if (!s || s.defeated || s.fleets.every((f) => f.ships <= 0)) { release(pid, c, 'beaten', true); continue; }
        c.mission.think -= dt;
        if (c.mission.think > 0) continue;
        c.mission.think = MERC.thinkS;
        const why = think(pid, c, s);
        if (why) release(pid, c, why, true);
      }
    }
  };

  // ---------- travelling: your crews go with you (travel.js carryOf, g.seat) ----------
  // what goes in your carry: a crew on a mission warps out, so its break starts (rest: seconds of break left)
  m.carry = (pid) => (m.crews[pid] ?? []).map((c) => ({ name: c.name, rank: c.rank, look: c.look, left: Math.ceil(c.left), paid: c.paid,
    rest: c.mission ? MERC.breakS : Math.max(0, Math.ceil(c.breakUntil - g.T)) }));
  // you sit down here (g.seat): your crews from the carry, new ids in this system; no carry, no crews
  m.arrive = (pid, list) => {
    delete m.crews[pid];
    for (const q of (Array.isArray(list) ? list : []).slice(0, MERC.crews)) mine(pid).push({ id: m.nextCrew++, name: q.name, rank: q.rank, look: q.look, left: q.left, paid: q.paid, breakUntil: q.rest ? g.T + q.rest : 0, seat: -1, mission: null, test: false });
  };
  // you leave this system (g.unseat): missions end here, the crews are in your carry now
  m.gone = (pid) => { for (const c of [...(m.crews[pid] ?? [])]) if (c.mission) release(pid, c, 'you left', true); delete m.crews[pid]; };

  m.save = () => ({ nextCrew: m.nextCrew, crews: Object.fromEntries(Object.entries(m.crews).map(([k, l]) => [k, l.map((c) => ({ ...c, mission: c.mission && { ...c.mission, target: c.mission.target && { ...c.mission.target } } }))])) });
  m.load = (s) => {
    m.nextCrew = s?.nextCrew ?? 1;
    m.crews = Object.fromEntries(Object.entries(s?.crews ?? {}).map(([k, l]) => [k, l.map((c) => ({ ...c, mission: c.mission && { ...c.mission, target: c.mission.target && { ...c.mission.target } } }))]));
  };
  return m;
}
