// Who plays what in the concert film at any second (docs/concert-film.md), out of the notes its music is made of (notes.js), so the picture plays what one hears.
//   M          the film's marks in seconds: tune, hush, intro, waltz, stop, ding, bell, go, last, march, soft, loud, mend
//   I[b], W1[b], W2[b], march(b)      when a beat is            bar(t)      { beats: 3 | 4 | 2, n: which beat of the bar, k: how far to the next, live } for who conducts
//   partOf(section, t)      [p, up]: how far the bow, the slide or the hands are, and whether they play or rest (players.js)
//   clapAt(t)               [p, up] of the hands of who claps: applause, and on the beat in the march         hitOf(section, t)   how long ago its last note began
import N from './notes.js';
export const M = N.marks, I = N.intro, W1 = N.waltz1, W2 = N.waltz2, march = (b) => N.march[0] + b * N.march[1], BEATS = N.march[2], END = M.mend + 19.5;
const c01 = (x) => Math.max(0, Math.min(1, x)), ease = (x) => { x = c01(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
// notes that begin together are one stroke
const lines = new Map(), notesOf = (names) => { const key = names.join(); if (!lines.has(key)) { const L = []; for (const n of names) { const a = N.notes[n] ?? []; for (let i = 0; i < a.length; i += 2) L.push([a[i], a[i + 1]]); } L.sort((a, b) => a[0] - b[0]); const out = []; for (const [t, d] of L) { const l = out.at(-1); if (l && t - l[0] < 0.07) l[1] = Math.max(l[1], d); else { if (l) l[1] = Math.min(l[1], t - l[0]); out.push([t, d]); } } lines.set(key, out); } return lines.get(key); };
const last = (L, t) => { let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m][0] <= t) a = m + 1; else b = m; } return a - 1; };
const FROM = { violin1: ['violin1', 'tremolo'], violin2: ['violin2', 'tremolo'], viola: ['viola', 'tremolo'] };
export const hitOf = (part, t) => { const L = notesOf(FROM[part] ?? [part]), i = last(L, t); return i < 0 ? 99 : t - L[i][0]; };
const BOWED = ['violin1', 'violin2', 'viola', 'cello', 'bass'], HITS = ['timpani', 'snare', 'harp'];
export function partOf(part, t) { // up: in a rest shorter than 3.5 s nobody lowers the instrument, it dropped to the knee and flew up again
  const L = notesOf(FROM[part] ?? [part]), i = last(L, t), a = L[i], b = L[i + 1], since = a ? t - a[0] - a[1] : 99, till = b ? b[0] - t : 99, up = a && (since < 0.9 || (b && b[0] - a[0] - a[1] < 3.5)) ? 1 : ease(Math.max(1 - (till - 0.25) / 1.1, 1 - (since - 0.9) / 1.2));
  if (HITS.includes(part)) { if (!a) return [0.5, up]; const side = (n) => (((n % 2) + 2) % 2), k = a && b ? c01((t - a[0]) / Math.max(0.01, b[0] - a[0])) : a ? 0 : 1, long = b && a ? b[0] - a[0] : 1; if (!b) return [side(i), up]; if (long > 0.7) return [mix(side(i), side(i + 1), ease((t - (b[0] - 0.4)) / 0.4)), up]; return [mix(side(i), side(i + 1), ease(k)), up]; }
  if (BOWED.includes(part)) {
    if (N.notes.tremolo && ['violin1', 'violin2', 'viola'].includes(part)) { const T = notesOf(['tremolo']), j = last(T, t); if (T[j] && t < T[j][0] + T[j][1] + 0.05) return [0.72 + 0.07 * Math.sin(t * 58), 1]; }
    // down, up, down: a long note takes the whole bow, a short one a hand's breadth of it, and between two notes the bow stays where it is
    const reach = (n) => 0.16 + 0.8 * c01((L[n]?.[1] ?? 0.3) / 1.1), end = (n) => 0.5 + (n % 2 ? -0.5 : 0.5) * reach(n); if (!a) return [end(0) > 0.5 ? 0.2 : 0.8, up]; const k = ease((t - a[0]) / Math.max(0.12, Math.min(a[1], b ? b[0] - a[0] : a[1]))); return [mix(i ? end(i - 1) : 1 - end(0), end(i), 0.3 * k + 0.7 * c01((t - a[0]) / Math.max(0.12, a[1]))), up];
  }
  if (part === 'trombone') { const at = (n) => (L[n] ? ((n * 7919) % 5) / 5 * 0.8 : 0.1); return [mix(at(i - 1), at(i), ease(a ? (t - a[0]) / 0.12 : 0)), up]; }
  return [a ? 0.5 + 0.5 * Math.exp(-(t - a[0]) * 6) : 0.5, up];
}
// where the bar is: for who conducts
export function bar(t) {
  const on = (T, n, up = 0) => { const i = T.findLastIndex((x) => x <= t); return i < 0 || i >= T.length - 1 ? null : { beats: n, n: (i + up) % n, k: (t - T[i]) / (T[i + 1] - T[i]), i, live: 1 }; };
  if (t < M.intro) return { beats: 3, n: 2, k: c01((t - (M.intro - 0.6)) / 0.6), i: -1, live: ease((t - (M.intro - 2.4)) / 1.2) }; if (t < M.waltz) return on(I, 3) ?? { beats: 3, n: 2, k: 1, live: 1 }; if (t < M.stop) return on(W1, 3) ?? { beats: 3, n: 2, k: 1, live: 1 };
  if (t < M.go) return { beats: 3, n: 2, k: c01((t - (M.go - 0.6)) / 0.6), live: ease((t - (M.go - 1)) / 0.6) }; if (t < M.last + 0.42) return on(W2, 3) ?? { beats: 3, n: 0, k: 0, live: 1 }; if (t < M.march - 0.6) return { beats: 2, n: 0, k: 0, live: 1 - ease((t - M.last - 0.6) / 0.8) };
  if (t < M.mend + 0.1) { const b = (t - N.march[0]) / N.march[1], i = Math.floor(b); return { beats: 2, n: ((i % 2) + 2) % 2, k: b - i, i, live: ease((t - M.march + 0.6) / 0.5) }; } return { beats: 2, n: 0, k: 0, live: 1 - ease((t - M.mend - 1.4) / 1) };
}
// The harp, string by string: the hands take turns, three or four strings each, the lowest with the ring finger and the highest with the thumb.
//   harpAt(t)      { L, R: { at: 0 low strings .. 1 high ones, off: 0 at the strings .. 1 on the way to the next ones }, fist: { L, R: how far each finger is closed, the thumb first } }
const HARP = (() => {
  const S = N.strings, notes = [], G = { L: [], R: [] }; for (let i = 0; i < S.length; i += 2) notes.push([S[i], S[i + 1]]); let side = 'L', now = [];
  const put = (h, l) => { if (!l.length) return; const high = [...l].sort((a, b) => b[1] - a[1]); G[h].push({ from: l[0][0], to: l.at(-1)[0], at: c01((l.reduce((a, n) => a + n[1], 0) / l.length - 45) / 48), notes: l.map((n) => [n[0], high.indexOf(n)]) }); };
  const end = () => { if (now.length && now.at(-1)[0] - now[0][0] < 0.02 && now.length > 1) { const l = [...now].sort((a, b) => a[1] - b[1]), m = l.length >> 1; put('L', l.slice(0, m)); put('R', l.slice(m)); } else { put(side, now); side = side === 'L' ? 'R' : 'L'; } now = []; };
  notes.forEach((n, i) => { const gap = i ? n[0] - notes[i - 1][0] : 9; if (now.length && (gap > 0.6 || (gap > 0.02 && now.length >= (gap < 0.15 ? 4 : 3)) || (gap > 0.02 && notes[i + 1] && notes[i + 1][0] - n[0] < 0.02))) end(); now.push(n); }); end(); return G;
})();
function handAt(L, t) { let i = -1; { let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m].from - 0.05 <= t) a = m + 1; else b = m; } i = a - 1; } const g = L[i], n = L[i + 1]; if (!g) return [n.at, 0]; if (!n || t < g.to + 0.03) return [g.at, 0]; const z = n.from - 0.05, a = Math.max(g.to + 0.03, z - 0.9), k = c01((t - a) / Math.max(0.01, z - a)); return [mix(g.at, n.at, ease(k)), Math.sin(k * Math.PI) ** 2 * Math.min(1, (z - a) / 0.5)]; }
const BELL = Array.from({ length: 13 }, (_, i) => [(i - 6) / 50, Math.cos((i - 6) / 14 * Math.PI) ** 2]), SUM = BELL.reduce((a, x) => a + x[1], 0);
export function harpAt(t) {
  const out = { fist: {} }; for (const h of ['L', 'R']) {
    let at = 0, off = 0; for (const [d, w] of BELL) { const x = handAt(HARP[h], t + d); at += x[0] * w / SUM; off += x[1] * w / SUM; }
    // a finger reaches for its string, pulls it and lets go
    const f = [0.2, 0.26, 0.3, 0.34, 0.42]; for (const g of HARP[h]) { if (g.from > t + 0.5 || g.to < t - 0.8) continue; for (const [n, i] of g.notes) { const u = t - n, pull = ease((u + 0.05) / 0.13) * (1 - ease((u - 0.1) / 0.5)), wait = ease((u + 0.34) / 0.2) * (1 - ease((u + 0.05) / 0.1)); f[i] += 0.5 * pull * (1 - c01((f[i] - 0.34) * 2)) - 0.16 * wait; } }
    out[h] = { at, off }; out.fist[h] = f.map(c01);
  } return out;
}
export function clapAt(t) {
  if (t > M.last + 0.5 && t < M.march - 0.3) { const u = t - M.last, k = ease((u - 0.5) / 0.4) * (1 - ease((t - M.march + 0.9) / 0.6)); return [0.5 + 0.5 * Math.sin(t * 24), k]; }
  if (t > M.soft - 0.6 && t < M.mend + 0.05) { const b = (t - N.march[0]) / N.march[1], k = b - Math.round(b), loud = t > M.loud - 0.3 ? 1 : 0.6; return [1 - loud * (1 - Math.exp(-Math.abs(k) * 9)), ease((t - M.soft + 0.6) / 0.5)]; }
  if (t >= M.mend + 0.05) return [0.5 + 0.5 * Math.sin(t * 25), ease((t - M.mend - 0.3) / 0.3) * (t < M.mend + 9 ? 1 : 0)]; return [0, 0];
}
