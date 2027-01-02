// Last Man Standing: the events on the server (docs/lms/events.md). No sockets and nothing of Node's: match.js passes
// messages in. People go by public id, like the friends (social.js) and the mail (mail.js).
//
//   const events = createEvents({ disk, people, social, mail, wings, placeOf, now, calendar })
//     wings()                    the galaxy's Wings (wings.js), null without a galaxy
//     placeOf(text)              a typed place as the game writes it ('Solcae C25 · 512:488'), null: no such place
//     calendar                   calendar.js EVENTS: for everybody, or a function that gives them
//   events.act(token, m)         { ok, why, said, touched: tokens whose page changed, mailed: who got a mail }
//     m.do: make { title, text, at, place, weekly (again each week, until cancelled) } · answer { id, a: yes | maybe | no } · invite { id, who } · cancel { id }
//   events.view(token)           { now, leads, list: [{ id, kind: all | wing | rank, title, text, at, end, place, aerie, by, who, tag, mine, n: [yes, maybe, no],
//                                names (who comes, Wing events), can (cancel it) }] }, the next one first
//   events.due()                 what starts now, or in half an hour: people who said yes get a mail; [[token, title, soon]]
//   events.erase(id)             a person goes: their answers, and the events they made
import { cleanMail } from './mail.js';

export const EVENTS = { title: 40, text: 200, open: 10, soon: 5 * 60000, ahead: 60 * 86400000, long: 3600000, late: 900000, invites: 20, before: 30 * 60000 };
const WEEK = 7 * 86400000, HOUR = 3600000, ANSWERS = ['yes', 'maybe', 'no'];
// the Wings' places are ranked anew each Monday 00:00 UTC (wings.js); 1970-01-05 was a Monday
export const nextRanking = (t) => (Math.floor((t - 4 * 86400000) / WEEK) + 1) * WEEK + 4 * 86400000;
const line = (s, max) => cleanMail(s).replace(/\s+/g, ' ').slice(0, max);

export function createEvents({ disk = null, people, social, mail, wings = () => null, placeOf = () => null, now = () => Date.now(), calendar = [] }) {
  const made = new Map(), said = new Map(), told = new Set(), sent = new Map(), again = new Set();   // Wing events by id; answers by event: { public id: a }; started ones; invitations sent
  for (const [id, e] of disk?.all('event') ?? []) made.set(id, e);
  for (const [id, a] of disk?.all('answers') ?? []) said.set(id, a);
  for (const [id] of disk?.all('started') ?? []) told.add(id);
  const keep = (e) => { made.set(e.id, e); disk?.put('event', e.id, e); };
  const answers = (id) => said.get(id) ?? {};
  const keepAnswers = (id, a) => { said.set(id, a); disk?.put('answers', id, a); };
  function drop(id) { made.delete(id); said.delete(id); told.delete(id); for (const k of ['event', 'answers', 'started']) disk?.del(k, id); if (!id.endsWith('~')) { told.delete(`${id}~`); disk?.del('started', `${id}~`); } }
  const all = () => [...made.values(), ...(typeof calendar === 'function' ? calendar() : calendar).map((e) => ({ ...e, id: `all:${e.id}`, kind: 'all' }))];
  const find = (id) => all().find((e) => e.id === id);
  const over = (e) => now() >= e.end;
  const no = (why) => ({ ok: false, why });
  const leads = (token) => ['founder', 'steward'].includes(wings()?.roleOf(token));
  function sees(token, e) {
    if (e.kind === 'all') return true;
    const by = people.byId(e.by); if (by && by.token !== token && social.blocks(token, by.token)) return false;
    return wings()?.of(token) === e.wing || e.invited.includes(people.of(token)?.id);
  }
  // everybody whose page shows it
  const crowd = (e) => (e.kind === 'all' ? [] : [...new Set([...(wings()?.members(e.wing) ?? []), ...e.invited.map((id) => people.byId(id)?.token)])].filter((t) => t && sees(t, e)));
  const comers = (e, ...which) => Object.entries(answers(e.id)).filter(([, a]) => which.includes(a)).map(([id]) => people.byId(id)).filter((p) => p && sees(p.token, e));

  const DO = {
    make(token, m) {
      if (!leads(token)) return no('Only the founder and stewards make events for the Wing');
      const wing = wings().of(token), title = line(m.title, EVENTS.title), at = m.at;
      if (title.length < 3) return no('Give it a name');
      if (!Number.isFinite(at) || at < now() + EVENTS.soon || at > now() + EVENTS.ahead) return no('From 5 minutes to 60 days from now');
      const typed = line(m.place, 60), place = typed ? placeOf(typed) : '';
      if (place === null) return no('No such place: write it like C25 512:488');
      if ([...made.values()].filter((e) => e.wing === wing && !over(e)).length >= EVENTS.open) return no(`At most ${EVENTS.open} events at a time`);
      const me = people.touch(token), id = crypto.randomUUID().slice(0, 13);
      const e = { id, kind: 'wing', wing, tag: wings().longTagOf(token), by: me.id, title, text: cleanMail(m.text).slice(0, EVENTS.text), at: Math.round(at), end: Math.round(at) + EVENTS.long, place, invited: [], made: now(), ...(m.weekly === true && { weekly: true }) };
      keep(e); keepAnswers(id, { [me.id]: 'yes' });
      return { ok: true, said: 'Your Wing sees it now', touched: crowd(e) };
    },
    answer(token, m) {
      const e = find(m.id); if (!e || !sees(token, e) || over(e)) return no('That event is gone');
      if (!ANSWERS.includes(m.a)) return no('?');
      const me = people.touch(token);
      keepAnswers(e.id, { ...answers(e.id), [me.id]: m.a });
      return { ok: true, touched: e.kind === 'all' ? [token] : crowd(e) };
    },
    invite(token, m) {
      const e = find(m.id), p = typeof m.who === 'string' ? people.byId(m.who) : null; if (!e || !sees(token, e) || over(e)) return no('That event is gone');
      if (!p || !social.friends(token, p.token)) return no('You can invite friends only');
      if (answers(e.id)[p.id] || (e.kind === 'wing' && (e.invited.includes(p.id) || wings()?.of(p.token) === e.wing))) return no(`${p.name} knows about it`);
      const me = people.touch(token), list = (sent.get(me.id) ?? []).filter(([t]) => now() - t < HOUR);
      if (list.some(([, key]) => key === `${e.id}:${p.id}`)) return no(`${p.name} knows about it`);
      if (list.length >= EVENTS.invites) return no(`At most ${EVENTS.invites} invitations an hour`);
      if (!mail.invite(token, p.id, e)) return no('Their mailbox is full');
      sent.set(me.id, [...list, [now(), `${e.id}:${p.id}`]]);
      if (e.kind === 'wing') keep({ ...e, invited: [...e.invited, p.id] });
      return { ok: true, said: `${p.name} is invited`, touched: [token, p.token], mailed: [p.token] };
    },
    cancel(token, m) {
      const e = made.get(m.id); if (!e || over(e)) return no('That event is gone');
      if (wings()?.of(token) !== e.wing || !leads(token)) return no('Only the founder and stewards can cancel it');
      const who = crowd(e), me = people.touch(token).id;
      const mailed = comers(e, 'yes', 'maybe').filter((p) => p.id !== me);
      for (const p of mailed) mail.event(p.id, e, 'It is cancelled.');
      drop(e.id);
      return { ok: true, said: 'Cancelled: who wanted to come gets a mail', touched: who, mailed: mailed.map((p) => p.token) };
    },
  };
  return {
    act: (token, m) => (Object.hasOwn(DO, m.do) ? DO[m.do](token, m) : no('?')),
    view(token) {
      const me = people.of(token), t = now();
      const list = all().filter((e) => !over(e) && sees(token, e) && e.at - t < EVENTS.ahead).map((e) => {
        const a = Object.values(answers(e.id)), by = e.by && people.byId(e.by);
        return { id: e.id, kind: e.kind, title: e.title, text: e.text ?? '', at: e.at, end: e.end, place: e.place ?? '', ...(e.aerie && { aerie: true }), ...(by && { by: by.name, who: by.id }), ...(e.tag && { tag: e.tag }), ...(e.weekly && { weekly: true }),
          mine: answers(e.id)[me?.id] ?? null, n: ANSWERS.map((k) => a.filter((x) => x === k).length),
          ...(e.kind === 'wing' && { names: comers(e, 'yes').map((p) => p.name).slice(0, 30), can: wings()?.of(token) === e.wing && leads(token) }) };
      });
      const rank = nextRanking(t);
      if (wings()) list.push({ id: `rank:${rank}`, kind: 'rank', title: 'Wing ranking', text: 'The Wings\' places on the island are ranked by the points of the week, and a new week starts.', at: rank, end: rank, place: '', mine: null, n: [0, 0, 0] });
      return { now: t, leads: leads(token), list: list.sort((a, b) => a.at - b.at) };
    },
    // whose page shows a weekly event's next week since the last due()
    get again() { return [...again]; },
    due() {
      const out = [];
      again.clear();
      for (const e of all()) {
        if (now() >= e.at && !told.has(e.id)) {
          told.add(e.id); disk?.put('started', e.id, 1);
          // the server slept through the start by more than a quarter of an hour: too late to call anybody
          if (now() < Math.min(e.end, e.at + EVENTS.late)) for (const p of comers(e, 'yes')) { mail.event(p.id, e, 'It starts now.'); out.push([p.token, e.title]); }
        }
        else if (now() < e.at && e.at - now() <= EVENTS.before && !told.has(`${e.id}~`)) {
          told.add(`${e.id}~`); disk?.put('started', `${e.id}~`, 1);
          // made or moved less than half an hour before it: who said yes knows
          if (e.at - now() > EVENTS.soon) for (const p of comers(e, 'yes', 'maybe')) if (p.id !== e.by || now() - (e.made ?? 0) > EVENTS.before) { mail.event(p.id, e, 'It starts in half an hour.'); out.push([p.token, e.title, true]); }
        }
        if (e.kind !== 'wing') continue;
        if (!wings()?.members(e.wing).length || (over(e) && !e.weekly)) { drop(e.id); continue; }
        // every week: the next one is open again, everybody answers anew
        if (over(e)) {
          let at = e.at; while (at + EVENTS.long <= now()) at += WEEK;
          drop(e.id); keep({ ...e, id: crypto.randomUUID().slice(0, 13), at, end: at + EVENTS.long, invited: [] });
          for (const t of crowd({ ...e, invited: [] })) again.add(t);
        }
      }
      for (const id of [...said.keys(), ...told]) if (!find(id.replace(/~$/, ''))) drop(id);   // out of the calendar
      return out;
    },
    erase(id) {
      sent.delete(id);
      for (const e of [...made.values()]) if (e.by === id) drop(e.id); else if (e.invited.includes(id)) keep({ ...e, invited: e.invited.filter((x) => x !== id) });
      for (const [ev, a] of [...said]) if (a[id]) { const { [id]: _, ...rest } = a; keepAnswers(ev, rest); }
    },
  };
}
