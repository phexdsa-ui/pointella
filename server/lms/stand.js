// The stand of a running Rift Breach: people at the Stadium look on (docs/lms/fairs.md "Rift Breach to watch"). Phex: "maybe we can
// even host rift there to watch". They see it LATE_S behind, so nobody can tell a player where the enemy is; the house's own match, only
// computers, is shown as it happens. It keeps what the match was every KEY_S and its ticks since, nothing of it is in the match's state.
//
//   const st = createStand({ match, late })   match: { n, g, id, size, mode, seed }
//   st.tick({ n, c, h })     what the match just sent to its players (match.js flush)
//   st.step(dt, flush)       every step: a new key when it is time (flush first), then what is old enough goes out
//   st.watch(send) / st.unwatch(send)   false: nothing old enough yet, or full;   st.count;   st.end()  the match is gone
//   st.about                 { min, left, score: [a, b], over } as the stand sees it, null before the first
// A looker hears { t: 'watch', stand: true, late, ... state }, then 'wtick' as the 🏗 page's Watch does, and 'unwatched' at the end.

export const LATE_S = 30;      // Phex's plan: "the picture runs 30 seconds late"
export const KEY_S = 15;       // (choice) a looker starts at one of these and runs on from there
export const LOOKERS = 40;     // (choice) at most, in one match

export function createStand({ match, late = LATE_S }) {
  let t = 0, last = -Infinity, log = [], keys = [], seq = 0, out = 0;   // log: { q, at, n, c, h }; out: the last q that went out
  const lookers = new Set(), g = match.g;
  const text = (e) => JSON.stringify({ t: 'wtick', match: match.id, n: e.n, c: e.c, ...(e.h && { h: e.h }) });
  const old = () => keys.findLast((k) => k.at <= t - late) ?? null;
  const st = {
    late,
    get count() { return lookers.size; },
    get about() { return old()?.about ?? null; },
    tick(m) { if (keys.length) log.push({ q: ++seq, at: t, ...m }); },
    step(dt, flush = () => {}) {
      t += dt;
      if (g.phase === 'play' && (t - last >= KEY_S || (g.over && !keys.at(-1)?.about.over))) {
        flush(); last = t;
        keys.push({ at: t, q: seq, n: match.n, state: JSON.stringify(g.save()), about: { min: Math.floor(g.T / 60), left: Math.max(0, Math.round(g.gameS - g.T)), score: [g.rift.count(0), g.rift.count(1)], over: g.over ? { winner: g.over.winner } : null } });
      }
      for (const e of log) if (e.q > out && e.at <= t - late) { out = e.q; if (lookers.size) { const s = text(e); for (const send of lookers) send(s); } }
      const k = old(); if (k && k !== keys[0]) { keys = keys.slice(keys.indexOf(k)); log = log.filter((e) => e.q > k.q); }
    },
    watch(send) {
      const k = old(); if (!k || (lookers.size >= LOOKERS && !lookers.has(send))) return false;
      send(`${JSON.stringify({ t: 'watch', stand: true, late, match: match.id, seed: match.seed, size: match.size, mode: match.mode, n: k.n }).slice(0, -1)},"state":${k.state}}`);
      for (const e of log) if (e.q > k.q && e.q <= out) send(text(e));
      lookers.add(send); return true;
    },
    unwatch(send) { lookers.delete(send); },
    end() { const s = JSON.stringify({ t: 'unwatched', match: match.id }); for (const send of lookers) send(s); lookers.clear(); },
  };
  return st;
}
