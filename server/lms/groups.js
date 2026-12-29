// Last Man Standing: the group chats on the server (docs/lms/mail.md, "Groups"). No sockets and nothing of Node's:
// match.js passes messages in. Everything goes by public id, like the friends (social.js).
//
//   const groups = createGroups({ disk, people, social, mates, now })
//     mates(token)             the tokens of the people in that person's Wing (themselves too), [] when none
//   groups.act(token, m)       { ok, why, g, said, touched: [tokens whose list changed], line } line: what was written, to touched
//     m.do: make { name, who: [ids] } · set { g, name, who } (its head: exactly these stay or come) · say { g, text } ·
//           seen { g } · leave { g }
//   groups.list(token)         [{ id, name, n, last: { name, text, at } or null, unread }], the newest talk first
//   groups.open(token, g)      { id, name, head, people: [{ id, name, no, team, me }], lines: [{ n, at, who, name, text, me }] } or null
//   groups.wing(token)         who of your Wing you may add: [{ id, name, no, team }]
//   groups.sweep()             lines past their time go
//   groups.erase(id)           a person goes from every group; their lines stay without the name. The tokens to tell
//
// Phex: "one button to open group chat which opens a chat in the mail function". Who may be asked in: your friends and your Wing.

export const GROUPS = { people: 50, mine: 20, name: 24, text: 300, lines: 100, days: 30, minute: 20, makes: 10 };   // makes: a day
const DAY = 86400000;
const clean = (t, most) => String(t ?? '').replace(/[^\P{C}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, most);

export function createGroups({ disk = null, people, social, mates = () => [], now = () => Date.now() }) {
  const all = new Map(), talk = new Map(), said = new Map(), made = new Map();   // id -> { id, name, head, next, at, who: { id: { at, seen } } }; id -> lines, oldest first; id -> times
  let top = 0;
  for (const [id, g] of disk?.all('group') ?? []) { all.set(id, g); talk.set(id, []); top = Math.max(top, Number(id)); }
  for (const [key, x] of disk?.all('groupline') ?? []) { const l = talk.get(key.split(':')[0]); if (l) l.push(x); else disk.del('groupline', key); }
  for (const l of talk.values()) l.sort((a, b) => a.n - b.n);
  const keep = (g) => disk?.put('group', g.id, g);
  const cut = (id, x) => disk?.del('groupline', `${id}:${x.n}`);
  const no = (why) => ({ ok: false, why });
  const has = (g, id) => !!g && Object.hasOwn(g.who, id);
  const mine = (id) => [...all.values()].filter((g) => has(g, id));
  const tokens = (g) => Object.keys(g.who).map((id) => people.byId(id)?.token).filter(Boolean);
  const tidy = (id) => { const l = talk.get(id); while (l.length && (l.length > GROUPS.lines || now() - l[0].at > GROUPS.days * DAY)) cut(id, l.shift()); };
  function drop(g) { for (const x of talk.get(g.id)) cut(g.id, x); talk.delete(g.id); all.delete(g.id); disk?.del('group', g.id); }
  function often(map, id, most, ms) { const l = (map.get(id) ?? []).filter((t) => now() - t < ms); map.set(id, l); return { full: l.length >= most, count: () => l.push(now()) }; }
  // of these ids who may come in: a friend or someone of your Wing, who has room and does not block you. Whoever may
  // not is left out, and you hear how many, not why (a blocked person is never told)
  function welcome(token, ids) {
    const wing = new Set(mates(token)), me = people.of(token).id;
    return [...new Set(ids)].filter((id) => { const p = typeof id === 'string' && id !== me && people.byId(id);
      return p && (social.friends(token, p.token) || wing.has(p.token)) && !social.blocks(p.token, token) && !social.blocks(token, p.token) && mine(id).length < GROUPS.mine; });
  }
  // someone leaves: the next in line becomes its head; nobody left, the group goes
  function part(g, id) {
    delete g.who[id];
    const left = Object.entries(g.who).sort((a, b) => a[1].at - b[1].at);
    if (!left.length) { drop(g); return; }
    if (g.head === id) g.head = left[0][0];
    keep(g);
  }
  const heard = (token, x) => { const p = x.who && people.byId(x.who); return !p || !social.blocks(token, p.token); };

  const api = {
    act(token, m) {
      const me = people.touch(token), g = typeof m.g === 'string' ? all.get(m.g) : null;
      if (m.do === 'make') {
        const name = clean(m.name, GROUPS.name), ids = Array.isArray(m.who) ? m.who.slice(0, 200) : [];
        if (!name) return no('Give the group a name');
        if (!ids.length) return no('Tick someone first');
        if (mine(me.id).length >= GROUPS.mine) return no(`You are in ${GROUPS.mine} groups: leave one first`);
        const o = often(made, me.id, GROUPS.makes, DAY); if (o.full) return no(`At most ${GROUPS.makes} new groups a day`);
        const who = welcome(token, ids); if (!who.length) return no('None of them can come in');
        if (who.length + 1 > GROUPS.people) return no(`At most ${GROUPS.people} people in a group`);
        o.count();
        const n = { id: String(++top), name, head: me.id, next: 1, at: now(), who: {} };
        [me.id, ...who].forEach((id, i) => { n.who[id] = { at: now() + i, seen: 0 }; });
        all.set(n.id, n); talk.set(n.id, []); keep(n);
        const out = new Set(ids).size - who.length;
        return { ok: true, g: n.id, touched: tokens(n), ...(out && { said: `${out} could not come in` }) };
      }
      if (!has(g, me.id)) return no('That group is gone');
      if (m.do === 'say') {
        const text = clean(m.text, GROUPS.text); if (!text) return no('Write something first');
        const o = often(said, me.id, GROUPS.minute, 60000); if (o.full) return no('Slow down: too many messages');
        o.count();
        const x = { n: g.next++, at: now(), who: me.id, name: me.name, text };
        talk.get(g.id).push(x); disk?.put('groupline', `${g.id}:${x.n}`, x); g.at = x.at; g.who[me.id].seen = x.n; keep(g); tidy(g.id);
        return { ok: true, g: g.id, line: x, touched: tokens(g).filter((t) => heard(t, x)) };
      }
      if (m.do === 'seen') { if (g.who[me.id].seen !== g.next - 1) { g.who[me.id].seen = g.next - 1; keep(g); } return { ok: true, g: g.id, touched: [token] }; }
      if (m.do === 'leave') { const t = tokens(g); part(g, me.id); return { ok: true, g: g.id, touched: t }; }
      if (m.do === 'set') {
        if (g.head !== me.id) return no('Only the one who leads the group changes it');
        const name = clean(m.name, GROUPS.name), ids = new Set(Array.isArray(m.who) ? m.who.slice(0, 200) : []);
        if (!name) return no('Give the group a name');
        const was = tokens(g), fresh = welcome(token, [...ids].filter((id) => !has(g, id))), stay = Object.keys(g.who).filter((id) => id === me.id || ids.has(id));
        if (stay.length + fresh.length > GROUPS.people) return no(`At most ${GROUPS.people} people in a group`);
        const out = [...ids].filter((id) => !has(g, id)).length - fresh.length;
        const last = Math.max(now(), ...Object.values(g.who).map((x) => x.at));   // who came later leads later
        g.name = name; g.who = Object.fromEntries([...stay.map((id) => [id, g.who[id]]), ...fresh.map((id, i) => [id, { at: last + 1 + i, seen: g.next - 1 }])]); keep(g);
        return { ok: true, g: g.id, touched: [...new Set([...was, ...tokens(g)])], ...(out && { said: `${out} could not come in` }) };
      }
      return no('?');
    },
    list(token) {
      const id = people.of(token)?.id; if (!id) return [];
      return mine(id).sort((a, b) => b.at - a.at).map((g) => {
        tidy(g.id); const l = talk.get(g.id).filter((x) => heard(token, x)), x = l.at(-1), seen = g.who[id].seen;
        return { id: g.id, name: g.name, n: Object.keys(g.who).length, last: x ? { name: x.who === id ? 'You' : nameOf(x), text: x.text, at: x.at } : null, unread: l.filter((y) => y.n > seen && y.who !== id).length };
      });
    },
    open(token, gid) {
      const id = people.of(token)?.id, g = all.get(gid); if (!has(g, id)) return null;
      tidy(gid);
      return { id: gid, name: g.name, head: g.head === id, people: tokens(g).map((t) => ({ ...people.card(t), ...(t === token && { me: true }) })),
        lines: talk.get(gid).filter((x) => heard(token, x)).map((x) => api.line(token, x)) };
    },
    line: (token, x) => ({ n: x.n, at: x.at, who: x.who, name: nameOf(x), text: x.text, team: people.byId(x.who)?.team ?? null, me: x.who === people.of(token)?.id }),
    wing: (token) => [...mates(token)].filter((t) => t !== token).map((t) => people.card(t)).filter(Boolean),
    sweep() { for (const id of all.keys()) tidy(id); },
    erase(id) {
      const told = new Set();
      for (const l of talk) for (const x of l[1]) if (x.who === id) { x.who = null; x.name = 'Someone who left'; disk?.put('groupline', `${l[0]}:${x.n}`, x); }
      for (const g of mine(id)) { for (const t of tokens(g)) told.add(t); part(g, id); }
      made.delete(id); said.delete(id); told.delete(people.byId(id)?.token);
      return [...told];
    },
  };
  function nameOf(x) { return (x.who && people.byId(x.who)?.name) || x.name; }
  return api;
}
