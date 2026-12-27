// Last Man Standing: friends and the blacklist on the server (docs/lms/friends.md). No sockets and nothing of Node's:
// match.js passes messages in. Everything here goes by public id, so a new key for a person changes nothing.
//
//   const social = createSocial({ disk, people, now, live, tagOf })
//     people               people.js
//     live(token)          { on, sys } where that person is now (sys null outside the galaxy)
//     tagOf(token)         their Wing's tag, or ''
//   social.act(token, m)   m: { do, who | name, ... } from a phone; { ok, why, touched: [tokens to tell] }
//     do: ask { who } or { name: 'Ann #4821' } · accept · decline · unfriend · block · unblock { who } · note { who, text } · hide { on }
//   social.view(token)     { friends, asks, sent, blocked, met, hide } for that person's page
//   social.person(token, id)   one person as they may see them, with what is between the two; null: nobody
//   social.blocks(token, other)   token has other (a token) on the blacklist
//   social.friends(token, other)
//   social.erase(id)       a person goes, from everybody's lists too
//   social.met(tokens)     these people are in one match now
//
// Phex's plan: friends on any team, only your own team sees where you are; a blocked person is not told.

export const SOCIAL = { friends: 100, blocked: 200, asks: 50, note: 60, met: 20, askHour: 20, againMs: 7 * 86400000 };

export function createSocial({ disk = null, people, now = () => Date.now(), live = () => ({ on: false, sys: null }), tagOf = () => '' }) {
  const all = new Map();   // id -> { friends: { id: { at, note } }, asks: { id: at }, sent: { id: at }, blocked: { id: at }, hide }
  const blank = () => ({ friends: {}, asks: {}, sent: {}, blocked: {}, hide: false });
  for (const [id, r] of disk?.all('social') ?? []) all.set(id, { ...blank(), ...r });
  const lately = new Map(), asked = new Map();   // id -> ids met, newest first; id -> times of asks in this hour
  const rec = (id) => all.get(id) ?? blank();
  const keep = (id, r) => { all.set(id, r); disk?.put('social', id, r); };
  const has = (o, id) => Object.hasOwn(o, id);
  const no = (why) => ({ ok: false, why });

  function between(mine, id) {
    return { friend: has(mine.friends, id) ? 'yes' : has(mine.asks, id) ? 'asks' : has(mine.sent, id) ? 'sent' : 'no', blocked: has(mine.blocked, id) };
  }
  // one person for another's page; what only friends see (online, last seen, where) only for friends
  function shown(me, mine, id) {
    const p = people.byId(id); if (!p) return null;
    const out = { ...people.card(p.token), tag: tagOf(p.token) || null, ...between(mine, id) };
    if (out.friend !== 'yes') return out;
    const l = live(p.token), hide = rec(id).hide;
    return { ...out, note: mine.friends[id].note ?? '', on: !hide && l.on, seen: hide ? null : p.seen, sys: !hide && l.on && p.team !== null && p.team === me.team ? l.sys : null };
  }
  function parted(a, b) { const r = rec(a); if (has(r.friends, b) || has(r.asks, b) || has(r.sent, b)) { delete r.friends[b]; delete r.asks[b]; delete r.sent[b]; keep(a, r); } }
  function join(a, b) {
    for (const [x, y] of [[a, b], [b, a]]) { const r = rec(x); delete r.asks[y]; delete r.sent[y]; r.friends[y] = { at: now(), note: '' }; keep(x, r); }
  }

  const api = {
    act(token, m) {
      const me = people.touch(token), mine = rec(me.id);
      if (m.do === 'hide') { mine.hide = !!m.on; keep(me.id, mine); return { ok: true, touched: [token] }; }
      const them = typeof m.who === 'string' ? people.byId(m.who) : typeof m.name === 'string' ? people.find(m.name) : null;
      if (!them) return no(m.name !== undefined ? 'Nobody has that name and number' : 'That player is gone');
      const id = them.id, theirs = rec(id);
      if (id === me.id) return no('That is you');
      const full = () => Object.keys(mine.friends).length >= SOCIAL.friends;
      switch (m.do) {
        case 'ask': {
          if (has(mine.friends, id)) return no('You are friends already');
          if (has(mine.blocked, id)) return no('You blocked them: unblock first');
          if (full()) return no(`At most ${SOCIAL.friends} friends`);
          if (has(mine.asks, id)) { if (Object.keys(theirs.friends).length >= SOCIAL.friends) return no('Their list is full'); join(me.id, id); return { ok: true, said: `You and ${them.name} are friends`, touched: [token, them.token] }; }
          if (has(mine.sent, id) && now() - mine.sent[id] < SOCIAL.againMs) return no('You asked them already');
          const hour = (asked.get(me.id) ?? []).filter((t) => now() - t < 3600000);
          if (hour.length >= SOCIAL.askHour) return no('Too many requests: try later');
          hour.push(now()); asked.set(me.id, hour);
          mine.sent[id] = now(); keep(me.id, mine);
          // on their blacklist, or with too many waiting: it looks sent, and nobody hears of it
          if (has(theirs.blocked, me.id) || Object.keys(theirs.asks).length >= SOCIAL.asks) return { ok: true, said: `Asked ${them.name}`, touched: [token] };
          theirs.asks[me.id] = now(); keep(id, theirs);
          return { ok: true, said: `Asked ${them.name}`, touched: [token, them.token] };
        }
        case 'accept': {
          if (!has(mine.asks, id)) return no('Not waiting any more');
          if (full()) return no(`At most ${SOCIAL.friends} friends`);
          if (Object.keys(theirs.friends).length >= SOCIAL.friends) return no('Their list is full');
          join(me.id, id);
          return { ok: true, said: `You and ${them.name} are friends`, touched: [token, them.token] };
        }
        case 'decline': delete mine.asks[id]; keep(me.id, mine); return { ok: true, touched: [token] };   // they are not told
        case 'unfriend': parted(me.id, id); parted(id, me.id); return { ok: true, touched: [token, them.token] };
        case 'block': {
          if (!has(mine.blocked, id) && Object.keys(mine.blocked).length >= SOCIAL.blocked) return no(`At most ${SOCIAL.blocked} blocked`);
          const were = has(mine.friends, id);
          parted(me.id, id); if (were) parted(id, me.id); else if (has(theirs.asks, me.id)) { delete theirs.asks[me.id]; keep(id, theirs); }   // your own request to them is off
          const r = rec(me.id); r.blocked[id] = now(); keep(me.id, r);
          return { ok: true, said: `Blocked ${them.name}`, touched: were ? [token, them.token] : [token] };
        }
        case 'unblock': delete mine.blocked[id]; keep(me.id, mine); return { ok: true, touched: [token] };
        case 'note': {
          if (!has(mine.friends, id) || typeof m.text !== 'string') return no('?');
          mine.friends[id].note = m.text.replace(/\p{C}/gu, '').trim().slice(0, SOCIAL.note); keep(me.id, mine);
          return { ok: true, touched: [token] };
        }
        default: return no('?');
      }
    },
    view(token) {
      const me = people.of(token); if (!me) return { friends: [], asks: [], sent: [], blocked: [], met: [], hide: false };
      const mine = rec(me.id), list = (o) => Object.keys(o).map((id) => shown(me, mine, id)).filter(Boolean);
      return {
        friends: list(mine.friends).sort((a, b) => b.on - a.on || a.name.localeCompare(b.name)),
        asks: list(mine.asks), sent: list(mine.sent), blocked: list(mine.blocked), hide: mine.hide,
        met: (lately.get(me.id) ?? []).filter((id) => !has(mine.friends, id) && !has(mine.blocked, id)).map((id) => shown(me, mine, id)).filter(Boolean),
      };
    },
    person(token, id) { const me = people.touch(token); return typeof id === 'string' && id !== me.id ? shown(me, rec(me.id), id) : null; },
    blocks(token, other) { const a = people.of(token), b = people.of(other); return !!a && !!b && has(rec(a.id).blocked, b.id); },
    friends(token, other) { const a = people.of(token), b = people.of(other); return !!a && !!b && has(rec(a.id).friends, b.id); },
    erase(id) {
      all.delete(id); disk?.del('social', id); lately.delete(id); asked.delete(id);
      for (const [other, r] of all) if (['friends', 'asks', 'sent', 'blocked'].some((k) => has(r, k) && has(r[k], id))) { for (const k of ['friends', 'asks', 'sent', 'blocked']) delete r[k][id]; keep(other, r); }
    },
    met(tokens) {
      const ids = tokens.map((t) => people.of(t)?.id).filter(Boolean);
      for (const id of ids) lately.set(id, [...new Set([...ids.filter((x) => x !== id), ...(lately.get(id) ?? [])])].slice(0, SOCIAL.met));
    },
  };
  return api;
}
