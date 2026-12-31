// Last Man Standing: who the players are, kept by the server (docs/lms/people.md). No sockets and nothing of
// Node's: main.js passes in where it is kept (disk.js) and how a code is hashed; the browser tests go without.
//
//   const people = createPeople({ disk, idOf, now, hash })
//     disk                        { all(kind) -> [[key, value]], put(kind, key, value), del(kind, key) }, or null: only in memory
//     idOf(token)                 the public id (wings.js createIds)
//     hash(text)                  a recovery code is kept only as its hash
//   people.touch(token, name, team)   they play: makes their record, keeps the newest name, team and time
//   people.of(token)              { token, id, no, name, team, seen, made, fresh, code } or null
//   people.card(token)            what others may see: { id, no, name, team }; "Ann #4821" is name and no
//   people.byId(id)               the record behind a public id, or null; people.find('Ann #4821') by name and number
//   people.newCode(token)         a new recovery code (the one before stops working); it is told once and not kept
//   people.byCode(text)           the token a code belongs to, or null
//   people.byGoogle(sub)          the token a Google account belongs to, or null (google.js, docs/lms/google.md)
//   people.bind(token, sub)       this Google account opens this person: { ok, why }. One account a person, one person an account
//   people.unbind(token)          and no longer
//   people.tales(token, tales)    keeps who of the crew has told them how much (games/lms/tales.js)
//   people.stale(token)           this key was made before keys were kept: hand out a new one
//   people.stay(token)            the phone could not take a new one: it stays, and is asked again next time
//   people.rekey(old, token)      the person's key is another one now; the old one is worth nothing from here on
//   people.erase(token)          the person goes; their key opens nothing any more, also in copies on phones
//   people.retired(token)         an old key
//   people.renewed(copy)          a copy from a phone (galaxy or match) with every old key in it replaced
//
// A token is the login of a phone. It never goes to another player's phone.

import { createIds } from './wings.js';

const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';   // none that look alike
const CODE = 16;
const SEEN_MS = 60000;   // "last seen" is written at most this often

const random = (n) => crypto.getRandomValues(new Uint8Array(n));
// evenly over the letters: a byte past the last full round is thrown away
function letters(n) {
  const top = 256 - (256 % LETTERS.length); let s = '';
  while (s.length < n) for (const b of random(n)) if (b < top && s.length < n) s += LETTERS[b % LETTERS.length];
  return s;
}
export const cleanCode = (text) => { const s = String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === CODE && [...s].every((c) => LETTERS.includes(c)) ? s : null; };
export const showCode = (s) => s.match(/.{4}/g).join('-');

export function createPeople({ disk = null, idOf = createIds().of, now = () => Date.now(), hash = (s) => s } = {}) {
  const people = new Map(), ids = new Map(), codes = new Map(), googles = new Map(), old = new Map();   // token -> record; hash -> token; Google's number -> token; old token -> the one after it
  const keep = (p) => { const { token, ...rest } = p; disk?.put('people', token, rest); };
  for (const [token, p] of disk?.all('people') ?? []) { people.set(token, { ...p, token }); ids.set(p.id, token); if (p.code) codes.set(p.code, token); if (p.google) googles.set(p.google, token); }
  for (const [token, to] of disk?.all('old') ?? []) old.set(token, to);

  const api = {
    get size() { return people.size; },
    all: () => [...people.values()],
    of: (token) => people.get(token) ?? null,
    touch(token, name = null, team = null) {
      let p = people.get(token);
      if (!p) { p = { token, id: idOf(token), no: 1000 + (new Uint32Array(random(4).buffer)[0] % 9000), name: 'Player', team: null, seen: 0, made: now(), fresh: true, code: null }; people.set(token, p); ids.set(p.id, token); }
      const news = (name && name !== p.name) || (team !== null && team !== p.team);
      if (name) p.name = name;
      if (team !== null) p.team = team;
      if (news || now() - p.seen > SEEN_MS) { p.seen = now(); keep(p); }
      return p;
    },
    card(token) { const p = people.get(token); return p ? { id: p.id, no: p.no, name: p.name, team: p.team } : null; },
    byId: (id) => people.get(ids.get(id)) ?? null,
    find(text) {
      const m = /^\s*(.+?)\s*#\s*(\d{4})\s*$/.exec(String(text)); if (!m) return null;
      const name = m[1].toLowerCase(), no = Number(m[2]);
      return [...people.values()].filter((p) => p.no === no && p.name.toLowerCase() === name).sort((a, b) => b.seen - a.seen)[0] ?? null;
    },
    newCode(token) {
      const p = api.touch(token), code = letters(CODE);
      if (p.code) codes.delete(p.code);
      p.code = hash(code); codes.set(p.code, token); keep(p);
      return showCode(code);
    },
    byCode(text) { const c = cleanCode(text); return (c && codes.get(hash(c))) ?? null; },
    byGoogle: (sub) => googles.get(sub) ?? null,
    bind(token, sub) {
      const p = api.touch(token);
      if (googles.has(sub) && googles.get(sub) !== token) return { ok: false, why: 'That Google account belongs to another player' };
      if (p.google && p.google !== sub) return { ok: false, why: 'This player has another Google account: disconnect it first' };
      p.google = sub; googles.set(sub, token); keep(p);
      return { ok: true };
    },
    // the crew's stories (games/lms/tales.js): who told them how much
    tales(token, tales) { const p = api.touch(token); p.tales = tales; keep(p); },
    unbind(token) { const p = people.get(token); if (!p?.google) return; googles.delete(p.google); delete p.google; keep(p); },
    stale: (token) => !people.get(token)?.fresh,
    stay(token) { const p = api.touch(token); p.fresh = false; keep(p); return token; },
    rekey(was, token) {
      const p = people.get(was);
      old.set(was, token); disk?.put('old', was, token);
      if (!p) return;
      people.delete(was); disk?.del('people', was);
      p.token = token; p.fresh = true; people.set(token, p); ids.set(p.id, token); if (p.code) codes.set(p.code, token); if (p.google) googles.set(p.google, token); keep(p);
    },
    erase(token) {
      const p = people.get(token);
      old.set(token, ''); disk?.put('old', token, '');
      if (!p) return;
      people.delete(token); ids.delete(p.id); if (p.code) codes.delete(p.code); if (p.google) googles.delete(p.google); disk?.del('people', token);
    },
    retired: (token) => old.has(token),
    renewed(copy) {
      if (!copy || !old.size) return copy;
      return JSON.parse(JSON.stringify(copy).replace(/"[0-9a-f]{32}"/g, (q) => { let t = q.slice(1, -1); while (old.has(t)) t = old.get(t); return `"${t}"`; }));
    },
  };
  return api;
}
