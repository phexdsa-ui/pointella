// Last Man Standing: a Wing's notices (docs/lms/wings.md, "Notices"). Phex: "we also need wing mails with some more rules. like
// reoccuring notification and so on". The founder and stewards write one; it goes out as a mail, once or on chosen days, until
// its last day. No sockets and nothing of Node's: match.js passes messages in. People go by public id, as in the mail (mail.js).
//
//   const notices = createNotices({ disk, people, social, mail, wings, placeOf, here, now })
//     here(token)                is that person playing now (then they are not away)
//   notices.act(token, m)        { ok, why, said, touched, mailed }
//     make { text, at, days, until, tz, to, answer, options, place }
//        at: the first time (ms), nothing: now · days: weekdays 0 Monday to 6 Sunday of who writes it, [] for once · until: no mail after it
//        tz: minutes their clock is behind UTC (Date's getTimezoneOffset) · to: all | stewards | away · answer: none | yesno | vote | place
//     stop { id } · answer { id, a } (the option's number) · mute { on }: no repeats for me
//   notices.view(token)          { leads, muted, list: [{ id, by, text, to, next, times (the coming week's), last, sent, read, answer, options, n, mine, place, can }] }
//   notices.card(token, id)      one of them as its mail shows it, null when it is over
//   notices.read(id, nid)        that person opened its mail
//   notices.due()                what goes out now: the tokens who got a mail
//   notices.erase(id)            a person goes: what they wrote, read and answered
import { cleanMail } from './mail.js';

const DAY = 86400000, MIN = 60000;
// all numbers are choices, told to Phex: five at a time, three days make somebody away
export const NOTICE = { text: 300, running: 5, ahead: 60 * DAY, long: 92 * DAY, away: 3 * DAY, stays: 3 * DAY, late: 60 * MIN, options: 4, option: 24, tos: ['all', 'stewards', 'away'], answers: ['none', 'yesno', 'vote', 'place'] };
const oneLine = (s, max) => cleanMail(s).replace(/\s+/g, ' ').slice(0, max);

// the next time after t: on one of its days, at the time of day it began
export function nextTime(n, t) {
  if (!n.days.length) return n.first > t ? n.first : null;
  for (let at = n.first + Math.max(0, Math.floor((t - n.first) / DAY)) * DAY, k = 0; k < 9; k++, at += DAY)
    if (at > t && n.days.includes((new Date(at - n.tz * MIN).getUTCDay() + 6) % 7)) return at <= n.until ? at : null;
  return null;
}

export function createNotices({ disk = null, people, social, mail, wings = () => null, placeOf = () => null, here = () => false, now = () => Date.now() }) {
  const all = new Map(), muted = new Set();
  for (const [id, n] of disk?.all('notice') ?? []) all.set(id, n);
  for (const [id] of disk?.all('unnotice') ?? []) muted.add(id);
  const keep = (n) => { all.set(n.id, n); disk?.put('notice', n.id, n); };
  const drop = (id) => { all.delete(id); disk?.del('notice', id); };
  const no = (why) => ({ ok: false, why });
  const leads = (token) => ['founder', 'steward'].includes(wings()?.roleOf(token));
  const idOf = (token) => people.of(token)?.id;
  const runs = (n) => n.next !== null;
  const sees = (token, n) => wings()?.of(token) === n.wing && (leads(token) || n.to === 'all' || n.sent.includes(idOf(token)));
  const crowd = (n) => (wings()?.members(n.wing) ?? []).filter((t) => sees(t, n));
  const options = (n) => (n.answer === 'yesno' ? 2 : n.answer === 'vote' ? n.options.length : 0);

  // it goes out: to whom it is for now, its mail from last time goes, answers start anew
  function send(n) {
    const by = people.byId(n.by), to = [];
    n.sent = []; n.read = []; n.said = {}; n.last = now();
    for (const t of wings()?.members(n.wing) ?? []) {
      const p = people.of(t); if (!p || p.id === n.by) continue;
      if (n.to === 'stewards' && !leads(t)) continue;
      if (n.to === 'away' && (here(t) || now() - p.seen < NOTICE.away)) continue;
      if (n.days.length && muted.has(p.id)) continue;
      if (by && social.blocks(t, by.token)) continue;
      if (mail.notice(p.id, { nid: n.id, from: n.by, name: by?.name ?? '', tag: n.tag, text: n.text })) { n.sent.push(p.id); to.push(t); }
    }
    return to;
  }
  const show = (token, n) => {
    const me = idOf(token), said = Object.values(n.said), times = [];
    for (let t = n.next, k = 0; t !== null && n.days.length && k < n.days.length; k++) { times.push(t); t = nextTime(n, t); }
    return { id: n.id, by: people.byId(n.by)?.name ?? '', text: n.text, to: n.to, next: n.next, times, last: n.last, sent: n.sent.length, read: n.read.length, answer: n.answer, options: n.options,
      n: Array.from({ length: options(n) }, (_, k) => said.filter((a) => a === k).length), mine: n.said[me] ?? null, place: n.place, can: leads(token) };
  };

  const DO = {
    make(token, m) {
      if (!leads(token)) return no('Only the founder and stewards write notices');
      const w = wings(), wing = w.of(token), text = cleanMail(m.text).slice(0, NOTICE.text), days = [...new Set(Array.isArray(m.days) ? m.days : [])].sort();
      if (!text) return no('Write something first');
      if (!days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) || !NOTICE.tos.includes(m.to ?? 'all') || !NOTICE.answers.includes(m.answer ?? 'none')) return no('?');
      const at = m.at ?? now(), until = days.length ? m.until : at, tz = m.tz ?? 0;
      if (!Number.isFinite(at) || at < now() - 5 * MIN || at > now() + NOTICE.ahead) return no('From now to 60 days ahead');
      if (!Number.isFinite(until) || until < at || until > now() + NOTICE.long) return no('Its last day: within three months');
      if (!Number.isInteger(tz) || Math.abs(tz) > 900) return no('?');
      if ([...all.values()].filter((n) => n.wing === wing && runs(n)).length >= NOTICE.running) return no(`At most ${NOTICE.running} notices at a time: stop one first`);
      const answer = m.answer ?? 'none', opts = answer === 'vote' ? [...new Set((Array.isArray(m.options) ? m.options : []).slice(0, NOTICE.options).map((s) => oneLine(s, NOTICE.option)).filter(Boolean))] : [];
      if (answer === 'vote' && opts.length < 2) return no('A vote needs two choices or more');
      const place = answer === 'place' ? placeOf(oneLine(m.place, 60)) : '';
      if (place === null) return no('No such place: write it like C25 512:488');
      // today only mails to the whole Wing count: what goes out at once takes one of the day's (mail.js)
      const first = Math.round(at), n = { id: crypto.randomUUID().slice(0, 13), wing, tag: w.longTagOf(token), by: people.touch(token).id, text, first, days, until: Math.round(until), tz, to: m.to ?? 'all', answer, options: opts, place, made: now(), next: null, last: 0, sent: [], read: [], said: {} };
      const soon = first <= now() && !days.length;
      if (soon) { const o = mail.wingToday(n.by); if (!o.ok) return o; }
      n.next = soon ? null : nextTime(n, Math.max(now(), first - 1));
      if (!soon && n.next === null) return no('None of its days comes before the last one');
      const mailed = soon ? send(n) : [];
      keep(n);
      return { ok: true, said: soon ? 'Sent' : 'It goes out at its time', touched: crowd(n), mailed };
    },
    stop(token, m) {
      const n = all.get(m.id); if (!n || wings()?.of(token) !== n.wing) return no('That notice is gone');
      if (!leads(token)) return no('Only the founder and stewards write notices');
      const touched = crowd(n); drop(n.id);
      return { ok: true, said: 'Stopped', touched, mailed: [] };
    },
    answer(token, m) {
      const n = all.get(m.id); if (!n || !sees(token, n)) return no('That notice is gone');
      if (!Number.isInteger(m.a) || m.a < 0 || m.a >= options(n)) return no('?');
      keep({ ...n, said: { ...n.said, [people.touch(token).id]: m.a } });
      return { ok: true, touched: crowd(n), mailed: [] };
    },
    mute(token, m) {
      const id = people.touch(token).id;
      if (m.on) { muted.add(id); disk?.put('unnotice', id, 1); } else { muted.delete(id); disk?.del('unnotice', id); }
      return { ok: true, touched: [token], mailed: [] };
    },
  };
  return {
    act: (token, m) => (Object.hasOwn(DO, m.do) ? DO[m.do](token, m) : no('?')),
    view: (token) => ({ leads: leads(token), muted: muted.has(idOf(token)), list: [...all.values()].filter((n) => sees(token, n)).sort((a, b) => (a.next ?? Infinity) - (b.next ?? Infinity) || b.last - a.last).map((n) => show(token, n)) }),
    card(token, id) { const n = all.get(id); return n && sees(token, n) ? show(token, n) : null; },
    read(id, nid) { const n = all.get(nid); if (!n || !n.sent.includes(id) || n.read.includes(id)) return []; n.read.push(id); keep(n); return crowd(n); },
    due() {
      const out = [], changed = new Set();
      for (const n of [...all.values()]) {
        if (!wings()?.members(n.wing).length || (!runs(n) && now() - Math.max(n.last, n.made) > NOTICE.stays)) { for (const t of crowd(n)) changed.add(t); drop(n.id); continue; }
        if (!runs(n) || n.next > now()) continue;
        // the server slept through its time: the next one is soon enough
        if (now() - n.next < NOTICE.late) out.push(...send(n).map((t) => [t, people.byId(n.by)?.name ?? '', n.tag]));
        n.next = nextTime(n, now()); keep(n); for (const t of crowd(n)) changed.add(t);
      }
      return { mailed: out, touched: [...changed] };
    },
    erase(id) {
      muted.delete(id); disk?.del('unnotice', id);
      for (const n of [...all.values()]) {
        if (n.by === id) { drop(n.id); continue; }
        if (n.sent.includes(id) || id in n.said) { const { [id]: _, ...said } = n.said; keep({ ...n, said, sent: n.sent.filter((x) => x !== id), read: n.read.filter((x) => x !== id) }); }
      }
    },
  };
}
