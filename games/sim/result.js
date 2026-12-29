// How a simulator's battle ended (docs/lms/battles.md; Phex, 2026-12-26: "it anyway is a boring result. survivors, retreated, losses"):
// a row for each side with its ships in three numbers and as one bar. Its looks are in games/battle-sim.html (.rs).
//
//   resultBoard({ rows, seconds, maths }) -> element      maths: which rules it was fought by (battle.js MATHS)
//     rows: [{ name, color, you, won, survivors, retreated, lost }]   ships; the winner goes first, then who saved the most
import { dotIcon } from '../../ui/icons.js';
const n3 = (n) => n.toLocaleString('en');
export function resultBoard({ rows, seconds, maths = 'today' }) {
  const el = document.createElement('div'); el.className = 'rs';
  const put = (tag, cls, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; el.append(e); return e; };
  put('span', ''); for (const [cls, word] of [['live', 'Survivors'], ['back', 'Retreated'], ['lost', 'Losses']]) put('span', `rs-h ${cls}`, word);
  for (const r of [...rows].sort((a, b) => b.won - a.won || (b.survivors + b.retreated) - (a.survivors + a.retreated))) {
    const name = put('b', 'rs-n', r.name); if (r.you) name.append(Object.assign(document.createElement('small'), { textContent: ' you' })); name.style.color = r.color;
    for (const k of ['survivors', 'retreated', 'lost']) put('b', `rs-v ${k}`, n3(r[k]));
    const bar = put('div', 'rs-b'); bar.style.setProperty('--c', r.color);
    for (const [cls, k] of [['live', 'survivors'], ['back', 'retreated'], ['lost', 'lost']]) { const i = document.createElement('i'); i.className = cls; i.style.flexGrow = r[k]; i.hidden = !r[k]; bar.append(i); }
  }
  put('p', 'rs-f', `${n3(rows.reduce((a, r) => a + r.survivors + r.retreated + r.lost, 0))} ships fought for ${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}${maths === 'pools' ? ' by pools' : ''}`);
  return el;
}

// Whose flagship beat the most ships, over the result: it comes when the camera is there (fight-victory.js)
//   mvpBadge({ who, flag, ships, color }) -> element      who: its owner's name; flag: the flagship's
export function mvpBadge({ who, flag, ships, color }) {
  const el = document.createElement('div'), put = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; el.append(e); return e; }; el.className = 'mvp'; el.style.setProperty('--c', color);
  const b = put('span', 'mvp-b', 'MVP'), i = document.createElement('i'); i.className = 'ti'; dotIcon(i, 'crown'); b.prepend(i); b.title = 'Most valuable player'; put('b', 'mvp-w', who); put('small', 'mvp-s', `${flag}, beat ${n3(ships)} ship${ships === 1 ? '' : 's'}`); return el;
}

// How many fights of one setup went (many.js), in the same look: a row for each side, how often it won and where that truly lies.
//   manyBoard({ rows: [{ name, color, you, wins, share, low, high, left }], sum }) -> element
export function manyBoard({ rows, sum }) {
  const el = document.createElement('div'), pc = (v) => `${Math.round(v * 100)}%`; el.className = 'rs';
  const put = (tag, cls, text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; el.append(e); return e; };
  put('span', ''); for (const word of ['Wins', 'Give or take', 'Ships left']) put('span', 'rs-h', word);
  for (const r of rows) {
    const name = put('b', 'rs-n', r.name); if (r.you) name.append(Object.assign(document.createElement('small'), { textContent: ' you' })); name.style.color = r.color;
    put('b', 'rs-v wins', pc(r.share)); put('b', 'rs-v', `±${Math.round((r.high - r.low) * 50)}`); put('b', 'rs-v', pc(r.left));
    const bar = put('div', 'rs-b'); bar.style.setProperty('--c', r.color); bar.style.animation = 'none'; for (const [cls, v] of [['live', r.share], ['lost', 1 - r.share]]) { const i = document.createElement('i'); i.className = cls; i.style.flexGrow = v; i.hidden = !v; bar.append(i); }
  }
  put('p', 'rs-f', `${sum.fights} fights of about ${Math.floor(sum.seconds / 60)}:${String(Math.floor(sum.seconds % 60)).padStart(2, '0')}${sum.draws ? `, ${sum.draws} without a winner` : ''}`);
  return el;
}
