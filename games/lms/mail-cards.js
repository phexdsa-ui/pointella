// Last Man Standing: mails you can use (docs/lms/mail.md, "Cards"). Phex: "we need interactive mail cards for that.
// screens with buttons and lists and ...". One card is built from the same parts, whatever it is about.
//
//   mailCard(doc, { face, ic, title, when, about, rows, keys, foot: [left, right] })   the card as an element
//     face   a picture (who it is from), or ic: an icon; rows: [{ ic, title, sub, bar: 0..1, col, key, el }]: key an element at the right
//   wornCard({ things, have, on })   what a 'worn' mail shows, for mailCard: the structures that need repair (match.js needs())
//     have: { ore, ice, ... } of your bank; on: { mend(thing or null for all), show(thing) }; key(ic, word, title, fn, cls) makes a key
import { STRUCT } from './build.js';
import { WORN_COLOUR } from './build-view.js';
import { RES_COLOUR } from './eco-view.js';
import { short, t as txt, wait } from '../../ui/text.js';

const make = (doc, tag, cls, ...kids) => { const n = doc.createElement(tag); n.className = cls; n.append(...kids.filter((k) => k !== null && k !== undefined && k !== '')); return n; };
const icon = (doc, ic) => { const i = make(doc, 'i', 'ti'); i.dataset.ic = ic; return i; };

export function mailCard(doc, { face = '', ic = '', title, when = '', about = '', rows = [], keys = [], foot = [] }) {
  const im = face ? make(doc, 'img', 'mc-face') : null; if (im) { im.src = face; im.alt = ''; }
  const line = (r) => {
    const mid = make(doc, 'span', 'mc-mid', make(doc, 'b', '', r.title), r.sub ? make(doc, 'small', '', r.sub) : null), el = make(doc, 'div', 'mc-row', icon(doc, r.ic), mid, r.key ?? null);
    if (r.bar !== undefined) { const b = make(doc, 'i', 'mc-bar'); b.style.setProperty('--f', String(Math.max(0, Math.min(1, r.bar)))); b.style.setProperty('--c', r.col); mid.append(b); }
    for (const [k, v] of Object.entries(r.data ?? {})) el.dataset[k] = v;
    return el;
  };
  return make(doc, 'div', 'mc', make(doc, 'div', 'mc-top', im ?? (ic ? icon(doc, ic) : null), make(doc, 'span', '', make(doc, 'b', 'pp-name', title), make(doc, 'small', '', when))),
    about ? make(doc, 'p', '', about) : null, rows.length ? make(doc, 'div', 'mc-rows', ...rows.map(line)) : null, keys.length ? make(doc, 'div', 'mc-keys', ...keys) : null,
    foot.some(Boolean) ? make(doc, 'div', 'mc-foot', ...foot.map((f) => make(doc, 'small', '', f || ' '))) : null);
}

const RES = ['ore', 'ice', 'gas'];
export const costText = (cost) => RES.filter((k) => cost[k]).map((k) => short(cost[k])).join(' + ');
export const canPay = (cost, have) => Object.entries(cost).every(([k, n]) => (have[k] ?? 0) >= n);
export const wornTitle = (things) => (things.length === 1 ? txt('A structure needs you') : txt('{n} structures need you', { n: things.length }));
export function wornCard({ doc, things, have = {}, key, on }) {
  const mine = things.filter((t) => t.own && !t.rep), sum = {}; for (const t of mine) for (const [k, n] of Object.entries(t.cost)) sum[k] = (sum[k] ?? 0) + n;
  const price = (b, cost) => { b.classList.toggle('no', !canPay(cost, have)); return b; };
  const pay = (t) => { const b = key(RES.find((k) => t.cost[k]) ?? 'repair', costText(t.cost), txt('Repair it: {cost}', { cost: costText(t.cost) }), () => on.mend(t), 'mc-pay'); b.style.setProperty('--c', RES_COLOUR[RES.find((k) => t.cost[k])] ?? ''); return price(b, t.cost); };
  return {
    about: txt('They fall apart if nobody repairs them.'),
    rows: things.map((t) => ({ ic: `st-${t.kind}`, title: txt(STRUCT[t.kind].name), sub: t.rep ? txt('{place} · being repaired', { place: t.place }) : txt('{place} · gone in {time}', { place: t.place, time: wait(t.left, { tight: true, seconds: false }) }), bar: t.hp / 100, col: t.rep ? 'var(--dot)' : WORN_COLOUR[t.worn], data: { sid: t.id, sys: t.sys },
      key: t.rep ? null : t.own ? pay(t) : key('target', txt('Show'), txt('Show it on the map'), () => on.show(t)) })),
    keys: [key('target', txt('Show'), txt('Show the first one on the map'), () => on.show(things[0])), ...(mine.length ? [price(key('repair', txt('Repair all · {cost}', { cost: costText(sum) }), txt('Repair all of them'), () => on.mend(null), 'main mc-all'), sum)] : [])],
    foot: [mine.length ? txt('You have {have}', { have: RES.filter((k) => sum[k]).map((k) => `${short(have[k] ?? 0)} ${txt(k)}`).join(', ') }) : ''],
  };
}
