// Last Man Standing: the mail on the server (docs/lms/mail.md). No sockets and nothing of Node's: match.js passes
// messages in. Everything goes by public id, like the friends (social.js).
//
//   const mail = createMail({ disk, people, social, now, news, things })
//     things(token)              what they built that is under half its health, worst first (match.js): the card of a 'worn' mail
//     news                       calendar.js NEWS
//   mail.send(token, who, text, { re, near })   one person to another, into their chain (chains.js); near: they are in
//                                one Wing; re: the start of what is answered. { ok, why, to: token or null }
//   mail.chains                  chains.js: letters between two players, no end and not in the box
//   mail.wing(token, tag, tokens, text)    a Wing's founder or steward to its members; { ok, why, to: tokens }
//   mail.report(token, line)     the game to someone who is away: lines gather in one mail until it is read
//   mail.worn(token)             something they built needs repair: one card, gone by itself once nothing does
//   mail.event(id, e, text)     about an event (events.js); mail.invite(token, id, e): a friend asks someone to come; false: their box is full
//   mail.act(token, m)           m: { do: read | keep | del, n } · { do: only, on }; { ok, why }
//                                { do: tidy }: every read one goes, kept ones stay
//   mail.view(token)             { list, unread, only }: newest first
//   mail.sweep()                 mails past their time go
//   mail.erase(id)               everything to and from a person: theirs goes, their name in others' goes

import { createChains } from './chains.js';

// life: days a mail of a kind stays, kept: days one stays that you keep (Phex: "mails need a maximum life time"; the numbers are a choice)
export const MAIL = { text: 500, box: 100, days: 30, kept: 90, life: { worn: 3, event: 7, notice: 7 }, strangers: 3, friends: 60, wings: 3, lines: 20, re: 80 };
const HOUR = 3600000, DAY = 86400000;
// what people write: letters of any script and line breaks, no control characters
export const cleanMail = (t) => String(t ?? '').replace(/\r\n?/g, '\n').replace(/[^\P{C}\n]/gu, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAIL.text);

export function createMail({ disk = null, people, social, now = () => Date.now(), news = [], things = () => [], notice = () => null, onRead = () => {} }) {
  const chains = createChains({ disk, people, now });
  const boxes = new Map(), states = new Map(), sent = new Map();   // id -> mails by n; id -> { next, only, news: { id: 'read' | 'gone' } }; id -> { kind: times }
  for (const [key, x] of disk?.all('mail') ?? []) { const id = key.split(':')[0]; if (!boxes.has(id)) boxes.set(id, new Map()); boxes.get(id).set(x.n, x); }
  for (const [id, s] of disk?.all('mailbox') ?? []) states.set(id, s);
  const box = (id) => boxes.get(id) ?? boxes.set(id, new Map()).get(id);
  const state = (id) => states.get(id) ?? states.set(id, { next: 1, only: false, news: {} }).get(id);
  const keepState = (id) => disk?.put('mailbox', id, state(id));
  const keep = (id, x) => { box(id).set(x.n, x); disk?.put('mail', `${id}:${x.n}`, x); };
  const drop = (id, n) => { boxes.get(id)?.delete(n); disk?.del('mail', `${id}:${n}`); };
  const no = (why) => ({ ok: false, why });
  const lasts = (x) => (x.kept ? MAIL.kept : MAIL.life[x.ev ? 'event' : x.kind] ?? MAIL.days) * DAY, old = (x) => now() - x.at > lasts(x);
  const tidy = (id) => { for (const x of boxes.get(id)?.values() ?? []) if (old(x)) drop(id, x.n); };
  // letters from before the chains go into them, once (an invitation to an event stays a mail)
  for (const [id, b] of boxes) for (const x of [...b.values()].sort((a, c) => a.n - c.n)) if (x.kind === 'player' && !x.ev) { if (x.from) chains.old(id, x.from, { at: x.at, text: x.text, ...(x.re && { re: x.re }) }, x.read); drop(id, x.n); }

  // room for one more: the oldest read one goes, else the oldest; false: everything in it is kept
  function room(id) {
    tidy(id);
    const b = box(id); if (b.size < MAIL.box) return true;
    const list = [...b.values()].filter((x) => !x.kept).sort((a, c) => c.read - a.read || a.at - c.at || a.n - c.n);
    if (!list.length) return false;
    drop(id, list[0].n); return true;
  }
  function put(id, x) { const s = state(id); if (!room(id)) return false; keep(id, { n: s.next++, at: now(), read: false, kept: false, ...x }); keepState(id); return true; }
  function often(id, kind, most, ms) {
    const s = sent.get(id) ?? sent.set(id, {}).get(id), list = (s[kind] ?? []).filter((t) => now() - t < ms);
    s[kind] = list;
    return { full: list.length >= most, count: () => list.push(now()) };
  }

  const api = {
    chains,
    send(token, who, text, { re = '', near = false } = {}) {
      const me = people.touch(token), them = typeof who === 'string' ? people.byId(who) : null, clean = cleanMail(text);
      if (!them) return no('That player is gone');
      if (them.id === me.id) return no('That is you');
      if (!clean) return no('Write something first');
      if (social.blocks(token, them.token)) return no('You blocked them: unblock first');
      const known = near || social.friends(token, them.token) || chains.wrote(me.id, them.id);   // who wrote to you gets an answer
      if (!known && state(them.id).only) return no('They take mail from friends and their Wing only');
      const o = often(me.id, known ? 'friends' : 'strangers', known ? MAIL.friends : MAIL.strangers, HOUR);
      if (o.full) return no(known ? `At most ${MAIL.friends} mails an hour` : `At most ${MAIL.strangers} mails an hour to people who are not your friends`);
      if (social.blocks(them.token, token)) { o.count(); chains.add(me.id, them.id, { text: clean }, { lost: true }); return { ok: true, to: null }; }   // it looks sent
      chains.add(me.id, them.id, { text: clean, ...(re && { re: cleanMail(re).replace(/\s+/g, ' ').slice(0, MAIL.re) }) });
      o.count();
      return { ok: true, to: them.token };
    },
    wing(token, tag, tokens, text) {
      const me = people.touch(token), clean = cleanMail(text);
      if (!clean) return no('Write something first');
      const o = often(me.id, 'wings', MAIL.wings, DAY);
      if (o.full) return no(`At most ${MAIL.wings} mails a day to the whole Wing`);
      o.count();
      const to = tokens.filter((t) => t !== token && people.of(t) && !social.blocks(t, token) && put(people.of(t).id, { kind: 'wing', from: me.id, name: me.name, tag, text: clean }));
      return { ok: true, to };
    },
    // a notice that goes out at once takes one of the day's mails to the Wing
    wingToday(id) { const o = often(id, 'wings', MAIL.wings, DAY); if (o.full) return no(`At most ${MAIL.wings} mails a day to the whole Wing`); o.count(); return { ok: true }; },
    // a Wing's notice (notices.js): a repeat takes the place of the last one, unless that is kept
    notice(id, x) { for (const y of [...box(id).values()]) if (y.nid === x.nid && !y.kept) drop(id, y.n); return put(id, { kind: 'notice', ...x }); },
    report(token, line) {
      const p = people.of(token); if (!p) return false;
      const last = [...box(p.id).values()].filter((x) => x.kind === 'report' && !x.read && !old(x)).sort((a, b) => b.n - a.n)[0];
      if (!last) return put(p.id, { kind: 'report', from: null, name: '', text: '', lines: [[now(), line]] });
      last.lines = [...last.lines, [now(), line]].slice(-MAIL.lines); last.at = now(); keep(p.id, last);
      return true;
    },
    worn(token) {
      const p = people.of(token); if (!p) return false;
      for (const x of [...box(p.id).values()]) if (x.kind === 'worn') drop(p.id, x.n);   // the newest word on it is enough
      return put(p.id, { kind: 'worn', from: null, name: '', text: '' });
    },
    event: (id, e, text) => put(id, { kind: 'event', from: null, name: '', title: e.title, ev: e.id, text: [text, e.place].filter(Boolean).join(' ') }),
    invite(token, id, e) { const me = people.touch(token); return put(id, { kind: 'player', from: me.id, name: me.name, title: e.title, ev: e.id, text: [`Come to "${e.title}"`, e.place].filter(Boolean).join(' · ') }); },
    act(token, m) {
      const p = people.touch(token), s = state(p.id);
      if (m.do === 'only') { s.only = !!m.on; keepState(p.id); return { ok: true }; }
      if (m.do === 'tidy') {
        for (const x of [...(boxes.get(p.id)?.values() ?? [])]) if (x.read && !x.kept) drop(p.id, x.n);
        for (const x of news) if (s.news[x.id] === 'read') s.news[x.id] = 'gone';
        keepState(p.id); return { ok: true };
      }
      if (typeof m.n === 'string') {   // news: 'news:<id>'
        const id = m.n.slice(5); if (!news.some((x) => x.id === id)) return no('That mail is gone');
        if (m.do === 'read') s.news[id] ??= 'read'; else if (m.do === 'del') s.news[id] = 'gone'; else return no('News cannot be kept');
        keepState(p.id); return { ok: true };
      }
      const x = boxes.get(p.id)?.get(m.n); if (!x) return no('That mail is gone');
      if (m.do === 'read') { if (!x.read) { keep(p.id, { ...x, read: true }); if (x.nid) onRead(p.id, x.nid); } }
      else if (m.do === 'keep') keep(p.id, { ...x, kept: !!m.on });
      else if (m.do === 'del') drop(p.id, x.n);
      else return no('?');
      return { ok: true };
    },
    view(token) {
      const p = people.of(token); if (!p) return { list: [], unread: 0, only: false };
      tidy(p.id);
      const worn = [...box(p.id).values()].filter((x) => x.kind === 'worn'), need = worn.length ? things(token) : [];
      if (!need.length) for (const x of worn) drop(p.id, x.n);
      const s = state(p.id), mine = [...(boxes.get(p.id)?.values() ?? [])].map((x) => ({ ...x, name: (x.from && people.byId(x.from)?.name) || x.name, ...(x.kind === 'worn' && { things: need }), ...(x.nid && { notice: notice(token, x.nid) }), until: x.at + lasts(x) }));
      const all = news.filter((x) => s.news[x.id] !== 'gone' && now() - x.at < MAIL.days * DAY && x.at <= now()).map((x) => ({ n: `news:${x.id}`, kind: 'news', at: x.at, title: x.title, text: x.text, read: s.news[x.id] === 'read', kept: false, until: x.at + MAIL.days * DAY }));
      const list = [...mine, ...all].sort((a, b) => b.at - a.at || (b.n > a.n ? 1 : -1));
      return { list, unread: list.filter((x) => !x.read).length, only: s.only };
    },
    sweep() { for (const id of boxes.keys()) tidy(id); },
    erase(id) {
      chains.erase(id);
      for (const n of [...(boxes.get(id)?.keys() ?? [])]) drop(id, n);
      boxes.delete(id); states.delete(id); sent.delete(id); disk?.del('mailbox', id);
      for (const [other, b] of boxes) for (const x of b.values()) if (x.from === id) keep(other, { ...x, from: null, name: 'Someone who left' });
    },
  };
  return api;
}
