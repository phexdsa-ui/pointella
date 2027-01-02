// Last Man Standing: letters between two players, one chain a pair, kept for ever (docs/lms/mail.md, "One chain a player").
// Phex: "mail exchange between players can stay forever but it needs to be in one chain under the players name".
// Each side has its own copy: deleting it leaves the other's alone. By public id, like the mail (mail.js, which owns this).
//
//   const chains = createChains({ disk, people, now })
//   chains.add(from, to, { text, re }, { lost })   a letter goes to both copies; lost: only the writer has it (they are blocked, and not told)
//   chains.list(id)            [{ who, name, no, team, left, last: { me, text, at }, unread }], the newest talk first
//   chains.open(id, who, before)   { who, name, no, team, left, lines: [{ n, at, me, text, re }], more }: the newest PAGE, or those before line `before`
//   chains.seen(id, who) · chains.del(id, who) · chains.wrote(id, other): has `other` ever written to `id`
//   chains.erase(id)           the person goes: their copies, their name and id in everybody else's
export const PAGE = 100;

export function createChains({ disk = null, people, now = () => Date.now() }) {
  const all = new Map();   // id -> other -> { next, seen, left, lines }
  const keyOf = (id, who) => `${id}:${who}`;
  const mine = (id) => all.get(id) ?? all.set(id, new Map()).get(id);
  const fresh = () => ({ next: 1, seen: 0, left: false, lines: [] });
  for (const [key, h] of disk?.all('chain') ?? []) { const [id, who] = key.split(':'); mine(id).set(who, { ...fresh(), ...h, lines: [] }); }
  for (const [key, x] of disk?.all('chainline') ?? []) { const [id, who] = key.split(':'), c = all.get(id)?.get(who); if (c) c.lines.push(x); else disk.del('chainline', key); }
  for (const m of all.values()) for (const c of m.values()) c.lines.sort((a, b) => a.n - b.n);
  const keep = (id, who, c) => disk?.put('chain', keyOf(id, who), { next: c.next, seen: c.seen, left: c.left });
  const keepLine = (id, who, x) => disk?.put('chainline', `${keyOf(id, who)}:${x.n}`, x);
  function line(id, who, x) {
    const c = mine(id).get(who) ?? mine(id).set(who, fresh()).get(who), l = { n: c.next++, at: now(), ...x };
    c.lines.push(l); if (l.me) c.seen = l.n; keepLine(id, who, l); keep(id, who, c);
    return l;
  }
  function drop(id, who) {
    const c = all.get(id)?.get(who); if (!c) return false;
    for (const x of c.lines) disk?.del('chainline', `${keyOf(id, who)}:${x.n}`);
    disk?.del('chain', keyOf(id, who)); all.get(id).delete(who); return true;
  }
  const head = (who, c) => { const p = c.left ? null : people.byId(who); return { who, name: p?.name ?? 'Someone who left', no: p?.no ?? null, team: p?.team ?? null, left: !p }; };
  return {
    add(from, to, x, { lost = false } = {}) { const l = line(from, to, { ...x, me: true }); if (!lost) line(to, from, { ...x, me: false }); return l; },
    // a letter from before there were chains (mail.js): with its own time, read or not
    old(id, who, x, read) { const l = line(id, who, { ...x, me: false }), c = mine(id).get(who); if (read) { c.seen = l.n; keep(id, who, c); } },
    list: (id) => [...(all.get(id) ?? [])].filter(([, c]) => c.lines.length).map(([who, c]) => {
      const x = c.lines.at(-1); return { ...head(who, c), last: { me: x.me, text: x.text, at: x.at }, unread: c.lines.filter((l) => !l.me && l.n > c.seen).length };
    }).sort((a, b) => b.last.at - a.last.at),
    open(id, who, before = Infinity) {
      const c = all.get(id)?.get(who); if (!c) return null;
      const l = c.lines.filter((x) => x.n < before); return { ...head(who, c), lines: l.slice(-PAGE), more: l.length > PAGE };
    },
    seen(id, who) { const c = all.get(id)?.get(who); if (!c || c.seen === c.next - 1) return false; c.seen = c.next - 1; keep(id, who, c); return true; },
    del: drop,
    wrote: (id, other) => !!all.get(id)?.get(other)?.lines.some((x) => !x.me),
    erase(id) {
      for (const who of [...(all.get(id)?.keys() ?? [])]) drop(id, who);
      all.delete(id);
      // what they wrote to others stays with those, under no name and no id
      for (const [other, m] of all) {
        const c = m.get(id); if (!c) continue;
        const gone = `left-${crypto.randomUUID().slice(0, 8)}`, lines = c.lines; drop(other, id);
        const was = { ...c, left: true, lines }; m.set(gone, was); for (const x of lines) keepLine(other, gone, x); keep(other, gone, was);
      }
    },
  };
}
