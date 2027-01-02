// Last Man Standing: the Wings on the server (docs/lms/wings.md, step 1). No sockets and nothing of Node's:
// match.js passes messages in, this keeps the Wings and answers with what each person may see.
// The rules both sides share (names, tags, the filter, crests, levels) are in games/lms/wings.js.
//
//   const wings = createWings({ now, seen, idOf })   seen(token): that person's commander as others see them (docs/gear.md), or null
//                                      idOf(token): their public id. A token is the login of a phone: it never goes to another one,
//                                      so what a view calls who, and what a phone sends back as who, is this id
//   wings.act(token, team, pname, m)   m: { do, ... } from a phone; { ok, why, touched: [tokens to tell] }
//     do: found { name, tag, crest } · apply { id } · unapply { id } · accept { who } · decline { who }
//         leave · kick { who } · steward { who, on } · rename { name, tag } · crest { crest } · report { id }
//   wings.view(token, team)            { mine, list, applied } for that person (see below)
//   wings.idOf(token)                  their public id (above)
//   wings.of(token) / tagOf(token)     the Wing's id, null when none / its tag ('FLDG' when none, '????' while hidden)
//   wings.longTagOf(token)             that tag with the faction's letter ('M·SKYT'), for what other people read as text
//   wings.members(id)                  the tokens of a Wing
//   wings.with(token)                 (t) => is t in the same Wing; the Fledglings of a team are one too
//   wings.points(token, kind, n)       a member earned the Wing points (WING_POINTS)
//   wings.named(token, pname)          a member's name changed
//   wings.copy() / wings.take(c)       kept with the galaxy's copy on phones
//   wings.places(team)                 step 3: the team's Wings with a hall, most points first, HALLS.places of them (place 1, 2, ...)
//   wings.earn(id, kind)               step 6: a trophy earned (banner, wreck, shard, vault) for the hall's ring
//   wings.give(token, n)               step 3b: n ore into the member's Wing bank (after the rules took it: g.giveWing)
//   wings.due(done)                    done(id): a Wing whose hall stands now. Builds done now (they take costOf's time): the teams whose places changed
//   (the places are ranked each Monday 00:00 UTC by the week's Wing points; halls built since fill empty places)
//   wings.hallOf(id)                   a Wing's hall as the game draws it: { id, team, name, tag, crest, n, tier, level, recipe }
//     do: hall { recipe, owned }       step 3: the founder or a steward builds the hall (a packed recipe, hall.js); owned: the
//                                      treasure pieces the builder holds (kept on the phone until step 4b, so taken on trust)
//
// Roles: the founder, up to WING.stewards stewards (accept, decline, kick members, rename, crest), members.
// A Wing is inside one team (Phex: "it somehow doesnt make sense having wings in other teams").

import { HALLS } from '../../games/lms/galaxy.js';
import { cleanRecipe, packRecipe, unpackRecipe, costOf, TREASURE_PIECE, TROPHIES } from '../../games/lms/hall.js';
import { WING, wingName, wingTag, longTag, nameKey, crestOk, crestFrom, wingLevel, hallTier, WING_POINTS, FLEDGE_TAG, FLEDGE_CREST } from '../../games/lms/wings.js';
import { GUARD_TAG, GUARD_CREST } from '../../games/lms/guard.js';

const TOKEN = /^[0-9a-f]{32}$/;

// public ids, a random one for each token (galaxy.js keeps them): nothing about the token can be read from one
export function createIds() {
  const ids = new Map(), used = new Set();
  return {
    of(token) {
      let v = ids.get(token);
      if (!v) { do v = [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join(''); while (used.has(v)); ids.set(token, v); used.add(v); }
      return v;
    },
    // the same person under a new token (people.js): their id stays
    rekey(was, token) { const v = ids.get(was); if (v) { ids.delete(was); ids.set(token, v); } },
    erase(token) { const v = ids.get(token); if (v) { ids.delete(token); used.delete(v); } },
    copy: () => [...ids],
    take(list) { if (Array.isArray(list)) for (const e of list) if (Array.isArray(e) && TOKEN.test(e[0]) && typeof e[1] === 'string' && /^[0-9a-f]{12}$/.test(e[1]) && !ids.has(e[0]) && !used.has(e[1])) { ids.set(e[0], e[1]); used.add(e[1]); } },
  };
}

// crowd(): token -> { team } of everyone in the galaxy. Who is in no Wing there is one of their team's Fledglings (Phex: "FLDG is fine");
// guards(team): how many patrols its Aerie Guard flies (games/lms/guard.js). Both stand in the list of Wings, nobody applies to them.
export function createWings({ now = () => Date.now(), seen = () => null, idOf = createIds().of, crowd = () => new Map(), guards = () => 0 } = {}) {
  const wings = new Map();    // id -> wing
  const of = new Map();       // token -> wing id
  const held = new Map();     // team:tag -> until (ms): a tag given up stays reserved a while
  let next = 1;
  // step 3b, the weekly ranking (Phex's plan: "re-ranked every Monday by the week's Wing points"): the places of each
  // team as ranked at the start of the week; a hall built since fills an empty place at once (choice)
  const WEEK = 7 * 86400000, weekOf = (t) => Math.floor((t - 4 * 86400000) / WEEK);   // 1970-01-01 was a Thursday: weeks from Monday 00:00 UTC
  let ranked = null; const ranks = new Map();   // team -> Wing ids, last week's best first
  function rerank() {
    const wk = weekOf(now()); if (wk === ranked) return;
    ranks.clear();
    for (const w of [...wings.values()].sort((a, b) => (b.week ?? 0) - (a.week ?? 0) || b.points - a.points || a.id - b.id)) if (w.hall) { if (!ranks.has(w.team)) ranks.set(w.team, []); ranks.get(w.team).push(w.id); }
    for (const w of wings.values()) w.week = 0;
    ranked = wk;
  }

  const role = (w, token) => (w.founder === token ? 'founder' : w.stewards.has(token) ? 'steward' : w.members.has(token) ? 'member' : null);
  const leads = (w, token) => role(w, token) === 'founder' || role(w, token) === 'steward';
  const no = (why) => ({ ok: false, why });
  const heldKey = (team, tag) => `${team}:${tag}`;
  // a name is one of a kind in the galaxy, a tag in its team (it is shown with the faction's letter: longTag)
  const taken = (name, tag, team, but = null) => {
    const k = nameKey(name);
    for (const w of wings.values()) {
      if (w.id === but) continue;
      if (name && nameKey(w.name) === k) return 'That name is taken';
      if (tag && w.team === team && w.tag === tag) return 'That tag is taken';
    }
    if (tag && (held.get(heldKey(team, tag)) ?? 0) > now() && !(but && wings.get(but)?.was === tag)) return 'That tag is taken';
    return null;
  };
  const shown = (w) => !w.hidden;
  // its place in its team by this week's points, 0 while it has none
  const weekPlace = (w) => (w.week ? 1 + [...wings.values()].filter((x) => x.team === w.team && (x.week ?? 0) > w.week).length : 0);
  const summary = (w) => ({ team: w.team, earned: w.earned ?? [], hall: w.hall ?? null, bank: w.bank ?? 0, week: w.week ?? 0, building: w.build ? { recipe: w.build.recipe, at: w.build.at } : null, id: w.id, name: shown(w) ? w.name : `Wing ${w.id}`, tag: shown(w) ? w.tag : '????', crest: w.crest, n: w.members.size, level: wingLevel(w.points), tier: hallTier(wingLevel(w.points), w.members.size), points: w.points });
  function drop(w, token) {
    w.members.delete(token); w.stewards.delete(token); of.delete(token);
    if (!w.members.size) { held.set(heldKey(w.team, w.tag), now() + WING.renameMs); wings.delete(w.id); return; }
    if (w.founder === token) {   // the founder goes: the oldest steward, else the oldest member
      const by = (list) => [...list].sort((a, b) => w.members.get(a).at - w.members.get(b).at)[0];
      w.founder = by(w.stewards.size ? w.stewards : w.members.keys());
      w.stewards.delete(w.founder);
    }
  }

  const teamOf = (token) => crowd().get(token)?.team ?? null;
  const own = (team) => {
    let n = 0; for (const [t, p] of crowd()) if (p.team === team && !of.has(t)) n++;
    const g = guards(team), row = (npc, id, name, tag, crest, count) => ({ npc, id, team, name, tag, crest, n: count, level: 0, points: 0 });
    return [...(g ? [row('guard', -1, 'The Aerie Guard', GUARD_TAG, GUARD_CREST, g)] : []), ...(crowd().size ? [row('fledglings', -2, 'Fledglings', FLEDGE_TAG, FLEDGE_CREST, n)] : [])];
  };

  const api = {
    act(token, team, pname, m) {
      if (!m || typeof m !== 'object' || typeof token !== 'string') return no('?');
      const mine = wings.get(of.get(token)), name = typeof pname === 'string' ? pname.slice(0, 16) : 'Player';
      const them = mine && typeof m.who === 'string' ? [...mine.members.keys(), ...mine.apps.keys()].find((t) => idOf(t) === m.who) ?? null : null;
      switch (m.do) {
        case 'found': {
          if (mine) return no('Leave your Wing first');
          const n = wingName(m.name); if (!n.ok) return n;
          const t = wingTag(m.tag); if (!t.ok) return t;
          const clash = taken(n.v, t.v, team); if (clash) return no(clash);
          const id = next++, at = now();
          const w = { id, team, name: n.v, tag: t.v, crest: crestOk(m.crest) ?? crestFrom(id * 7919), founder: token, stewards: new Set(), members: new Map([[token, { name, at }]]), apps: new Map(), points: 0, at, renamed: 0, reports: new Set(), hidden: false, was: null };
          wings.set(id, w); of.set(token, id);
          for (const o of wings.values()) o.apps.delete(token);
          return { ok: true, id, touched: [token] };
        }
        case 'apply': {
          const w = wings.get(m.id);
          if (!w) return no('That Wing is gone');
          if (mine) return no('Leave your Wing first');
          if (w.team !== team) return no('Only Wings of your own team');
          if (w.members.size >= WING.maxMembers) return no('That Wing is full');
          if (w.apps.size >= WING.applyMax && !w.apps.has(token)) return no('That Wing has too many waiting: try later');
          w.apps.set(token, { name, at: now() });
          return { ok: true, touched: [token, w.founder, ...w.stewards] };
        }
        case 'unapply': { const w = wings.get(m.id); w?.apps.delete(token); return { ok: true, touched: w ? [token, w.founder, ...w.stewards] : [token] }; }
        case 'accept': case 'decline': {
          if (!mine || !leads(mine, token)) return no('Only the founder and stewards');
          const a = them && mine.apps.get(them); if (!a) return no('Not waiting any more');
          mine.apps.delete(them);
          if (m.do === 'accept') {
            if (of.has(them)) return no('Already in a Wing');
            if (mine.members.size >= WING.maxMembers) return no('Your Wing is full');
            mine.members.set(them, { name: a.name, at: now() }); of.set(them, mine.id);
            for (const o of wings.values()) o.apps.delete(them);
          }
          return { ok: true, touched: [...mine.members.keys(), them] };
        }
        case 'leave': {
          if (!mine) return no('You are in no Wing');
          const was = [...mine.members.keys()];
          drop(mine, token);
          return { ok: true, touched: was };
        }
        case 'kick': {
          if (!mine || !them || !mine.members.has(them) || them === token) return no('?');
          const r = role(mine, token), t = role(mine, them);
          if (!(r === 'founder' || (r === 'steward' && t === 'member'))) return no('Only the founder, or a steward for members');
          const was = [...mine.members.keys()];
          drop(mine, them);
          return { ok: true, touched: was };
        }
        case 'steward': {
          if (!mine || role(mine, token) !== 'founder') return no('Only the founder');
          if (!them || !mine.members.has(them) || them === token) return no('?');
          if (m.on) { if (mine.stewards.size >= WING.stewards && !mine.stewards.has(them)) return no(`At most ${WING.stewards} stewards`); mine.stewards.add(them); } else mine.stewards.delete(them);
          return { ok: true, touched: [...mine.members.keys()] };
        }
        case 'rename': {
          if (!mine || !leads(mine, token)) return no('Only the founder and stewards');
          if (now() - mine.renamed < WING.renameMs && !mine.hidden) return no('A new name once a week');
          const n = wingName(m.name); if (!n.ok) return n;
          const t = wingTag(m.tag); if (!t.ok) return t;
          const clash = taken(n.v, t.v === mine.tag ? null : t.v, mine.team, mine.id); if (clash) return no(clash);
          if (t.v !== mine.tag) { held.set(heldKey(mine.team, mine.tag), now() + WING.renameMs); mine.was = mine.tag; }
          mine.name = n.v; mine.tag = t.v; mine.renamed = now(); mine.hidden = false; mine.reports.clear();
          return { ok: true, touched: [...mine.members.keys()] };
        }
        case 'crest': {
          if (!mine || !leads(mine, token)) return no('Only the founder and stewards');
          const c = crestOk(m.crest); if (!c) return no('?');
          mine.crest = c;
          return { ok: true, touched: [...mine.members.keys()] };
        }
        // the hall (step 3): any change is built at once (choice until the Wing bank, step 3b, pays for it)
        case 'hall': {
          if (!mine || !leads(mine, token)) return no('Only the founder and stewards');
          if (typeof m.recipe !== 'string' || m.recipe.length > 40) return no('?');
          if (!hallTier(wingLevel(mine.points), mine.members.size)) return no(`A hall needs ${WING.minMembers} members`);
          const lv = wingLevel(mine.points), owned = (Array.isArray(m.owned) ? m.owned : []).filter((k) => Object.values(TREASURE_PIECE).includes(k));
          const want = cleanRecipe(unpackRecipe(m.recipe), { tier: hallTier(lv, mine.members.size), level: lv, earned: mine.earned ?? [], owned });
          // step 3b: the Wing bank pays (hall.js costOf: only what is new), the works take their time to build
          if (mine.build) return no('The hall is being built: wait for it');
          const cost = costOf(mine.hall ? unpackRecipe(mine.hall) : null, want);
          if ((mine.bank ?? 0) < cost.ore) return no(`The Wing bank has ${mine.bank ?? 0} ore: this needs ${cost.ore}`);
          mine.bank = (mine.bank ?? 0) - cost.ore;
          if (cost.s > 0) { mine.build = { recipe: packRecipe(want), at: now() + cost.s * 1000 }; return { ok: true, touched: [...mine.members.keys()] }; }
          mine.hall = packRecipe(want); mine.build = null;
          mine.hallAt = now();
          return { ok: true, touched: [...mine.members.keys()], hall: mine.id };
        }
        // a name someone finds wrong: WING.reports different people from outside the Wing hide it until a new one
        case 'report': {
          const w = wings.get(m.id);
          if (!w || w.members.has(token)) return no('?');
          w.reports.add(token);
          if (w.reports.size >= WING.reports) w.hidden = true;
          return { ok: true, touched: w.hidden ? [token, ...w.members.keys()] : [token] };
        }
        default: return no('?');
      }
    },
    // mine: the whole of your Wing (members with roles; the waiting list for its founder and stewards), else null
    // list: your team's Wings, biggest level first; applied: the Wings you asked to join
    view(token, team) {
      const w = wings.get(of.get(token));
      const mine = w && { ...summary(w), team: w.team, since: w.at, place: weekPlace(w), role: role(w, token), hidden: w.hidden,
        renameIn: Math.max(0, WING.renameMs - (now() - w.renamed)), realName: w.name, realTag: w.tag,
        members: [...w.members].map(([t, x]) => ({ who: idOf(t), name: x.name, role: role(w, t), me: t === token, ...(seen(t) && { cmd: seen(t) }) })).sort((a, b) => ['founder', 'steward', 'member'].indexOf(a.role) - ['founder', 'steward', 'member'].indexOf(b.role) || a.name.localeCompare(b.name)),
        ...(leads(w, token) && { apps: [...w.apps].map(([t, x]) => ({ who: idOf(t), name: x.name })) }) };
      const list = [...wings.values()].filter((x) => x.team === team).map(summary).sort((a, b) => b.points - a.points || b.n - a.n || a.id - b.id);
      const applied = [...wings.values()].filter((x) => x.apps.has(token)).map((x) => x.id);
      return { mine: mine || null, list: [...list, ...own(team)], applied };
    },
    of: (token) => of.get(token) ?? null,
    idOf,
    crestOf: (token) => wings.get(of.get(token))?.crest ?? null,
    places(team) {
      rerank();
      const ok = (w) => w && w.team === team && w.hall && !w.hidden, first = (ranks.get(team) ?? []).map((id) => wings.get(id)).filter(ok);
      const rest = [...wings.values()].filter((w) => ok(w) && !first.includes(w)).sort((a, b) => b.points - a.points || a.id - b.id);
      return [...first, ...rest].slice(0, HALLS.places).map((w) => api.hallOf(w.id));
    },
    // a trophy earned (step 6): kept with the Wing for its hall's trophy ring (hall.js cleanRecipe: earned ones only)
    earn(id, kind) { const w = wings.get(id); if (!w || !TROPHIES.includes(kind)) return false; w.earned = [...(w.earned ?? []), kind].slice(-60); return true; },
    // the Wing bank (step 3b): ore a member gave (a logged command took it from their bank, rules: g.giveWing)
    give(token, n) { const w = wings.get(of.get(token)); if (!w || !(n > 0)) return null; w.bank = Math.min(1e9, (w.bank ?? 0) + Math.floor(n)); return [...w.members.keys()]; },
    // halls whose build is done now: their teams (the places there are seen again)
    due(done = () => {}) { const teams = new Set(); for (const w of wings.values()) if (w.build && w.build.at <= now()) { w.hall = w.build.recipe; w.hallAt = now(); w.build = null; teams.add(w.team); done(w.id); } return [...teams]; },
    hallOf(id) { const w = wings.get(id); if (!w?.hall) return null; const s = summary(w); return { id: w.id, team: w.team, name: s.name, tag: s.tag, crest: w.crest, n: s.n, tier: s.tier, level: s.level, recipe: w.hall }; },
    roleOf(token) { const w = wings.get(of.get(token)); return w ? role(w, token) : null; },
    levelOf(token) { const w = wings.get(of.get(token)); return w ? wingLevel(w.points) : 0; },   // mercs: an Ace needs Wing level 3
    tagOf(token) { const w = wings.get(of.get(token)); return !w ? (teamOf(token) === null ? '' : FLEDGE_TAG) : w.hidden ? '????' : w.tag; },
    longTagOf(token) { const w = wings.get(of.get(token)); return longTag(w ? w.team : teamOf(token), api.tagOf(token)); },
    with(token) { const id = of.get(token), team = teamOf(token); return id != null ? (t) => of.get(t) === id : (t) => team !== null && !of.has(t) && teamOf(t) === team; },
    members: (id) => [...(wings.get(id)?.members.keys() ?? [])],
    points(token, kind, n = 1) { const w = wings.get(of.get(token)), p = (WING_POINTS[kind] ?? 0) * n; if (w && p > 0) { rerank(); w.points += p; w.week = (w.week ?? 0) + p; } },
    named(token, pname) { const w = wings.get(of.get(token)); if (w && typeof pname === 'string') w.members.get(token).name = pname.slice(0, 16); },
    erase(token) { for (const w of wings.values()) { w.apps.delete(token); w.reports.delete(token); } },   // after they left theirs (act leave)
    // a person's key is another one now (people.js): their Wing, role, place in line and reports stay
    rekey(was, token) {
      if (of.has(was)) { of.set(token, of.get(was)); of.delete(was); }
      const map = (m) => new Map([...m].map(([t, v]) => [t === was ? token : t, v])), set = (s) => new Set([...s].map((t) => (t === was ? token : t)));
      for (const w of wings.values()) {
        if (w.founder === was) w.founder = token;
        if (w.members.has(was)) w.members = map(w.members);
        if (w.apps.has(was)) w.apps = map(w.apps);
        if (w.stewards.has(was)) w.stewards = set(w.stewards);
        if (w.reports.has(was)) w.reports = set(w.reports);
      }
    },
    get size() { return wings.size; },
    copy: () => ({ next, ranked, ranks: [...ranks], held: [...held], wings: [...wings.values()].map((w) => ({ ...w, stewards: [...w.stewards], members: [...w.members], apps: [...w.apps], reports: [...w.reports] })) }),
    // a phone's copy: Wings this server does not know yet (by id), their members if not in another Wing already
    take(c) {
      if (!c || !Array.isArray(c.wings)) return false;
      for (const x of c.wings) {
        if (!x || !Number.isInteger(x.id) || wings.has(x.id) || !Number.isInteger(x.team)) continue;
        const n = wingName(x.name, { old: true }), t = wingTag(x.tag, { old: true }), crest = crestOk(x.crest);
        if (!n.ok || !t.ok || !crest || taken(n.v, t.v, x.team) || typeof x.founder !== 'string' || !TOKEN.test(x.founder)) continue;
        const members = new Map((Array.isArray(x.members) ? x.members : []).filter((e) => Array.isArray(e) && TOKEN.test(e[0]) && !of.has(e[0]) && e[1] && typeof e[1].name === 'string')
          .slice(0, WING.maxMembers).map(([tk, v]) => [tk, { name: v.name.slice(0, 16), at: Number(v.at) || 0 }]));
        if (!members.has(x.founder)) continue;
        const earned = (Array.isArray(x.earned) ? x.earned : []).filter((k) => TROPHIES.includes(k)).slice(-60), keep = { tier: 4, level: 99, earned, owned: Object.values(TREASURE_PIECE) };
        const w = { id: x.id, team: x.team, name: n.v, tag: t.v, crest, founder: x.founder, stewards: new Set((x.stewards ?? []).filter((s) => members.has(s)).slice(0, WING.stewards)), members,
          apps: new Map(), hall: typeof x.hall === 'string' && x.hall.length <= 40 ? packRecipe(cleanRecipe(unpackRecipe(x.hall), keep)) : null, hallAt: Number(x.hallAt) || 0, earned, bank: Math.max(0, Math.min(1e9, Math.floor(Number(x.bank) || 0))), week: Math.max(0, Number(x.week) || 0),
          build: x.build && typeof x.build.recipe === 'string' && x.build.recipe.length <= 40 && Number.isFinite(x.build.at) ? { recipe: packRecipe(cleanRecipe(unpackRecipe(x.build.recipe), keep)), at: x.build.at } : null, points: Math.max(0, Math.min(1e7, Number(x.points) || 0)), at: Number(x.at) || 0, renamed: Number(x.renamed) || 0, reports: new Set(), hidden: !!x.hidden, was: null };
        wings.set(w.id, w); for (const tk of members.keys()) of.set(tk, w.id);
      }
      if (Number.isInteger(c.next)) next = Math.max(next, c.next);
      if (Number.isInteger(c.ranked) && Array.isArray(c.ranks) && ranked === null) { ranked = c.ranked; for (const e of c.ranks) if (Array.isArray(e) && Number.isInteger(e[0]) && Array.isArray(e[1])) ranks.set(e[0], e[1].filter(Number.isInteger)); }
      for (const w of wings.values()) next = Math.max(next, w.id + 1);
      if (Array.isArray(c.held)) for (const e of c.held) if (Array.isArray(e) && typeof e[0] === 'string' && Number.isFinite(e[1])) for (const k of e[0].includes(':') ? [e[0]] : [0, 1, 2, 3].map((team) => heldKey(team, e[0]))) held.set(k, Math.max(held.get(k) ?? 0, e[1]));   // an older copy held a tag for all teams
      return true;
    },
  };
  return api;
}
