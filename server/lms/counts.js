// Last Man Standing: how many play, day by day (docs/lms/testers.md, "Player numbers"). Phex: "you could add some statistic
// counters like concurrent active players and total active players per day requestable".
//
//   const counts = createCounts({ disk, now })
//   counts.step(dt, here)     here: () => the numbers (ids) of who is connected now, each once; looked at every LOOK_S
//   counts.days(n)            the newest n days, newest first: { day, most, at, active }
//                             most: most at the same time, at: when that was (ms), active: how many were here for ACTIVE_S or longer
//   counts.save()             when the server stops
//
// A day goes from midnight to midnight where Phex lives (ZONE). Kept: the numbers of a day, nothing about who. Only for the
// running day the server also keeps which player numbers it has counted, so a restart counts nobody twice; the next day
// that list is gone. Without a disk it counts in memory.

export const ZONE = 'Europe/Vienna', ACTIVE_S = 60, KEEP_DAYS = 400;
const LOOK_S = 5, SAVE_S = 60;
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
export const dayOf = (ms) => fmt.format(ms);   // 2027-01-02

export function createCounts({ disk = null, now = Date.now } = {}) {
  const days = new Map(disk?.all('count') ?? []);
  let day = dayOf(now()), seen = new Map(), lookIn = 0, saveIn = SAVE_S, changed = false;   // seen: id -> seconds here today
  const kept = Object.fromEntries(disk?.all('counting') ?? []).today;
  if (kept?.day === day) seen = new Map(kept.seen); else if (kept) disk.del('counting', 'today');
  const of = (d) => { if (!days.has(d)) days.set(d, { most: 0, at: null, active: 0 }); return days.get(d); };
  function save() {
    if (!changed) return;
    changed = false;
    disk?.put('count', day, of(day)); disk?.put('counting', 'today', { day, seen: [...seen] });
  }
  function turn(to) {   // midnight
    save(); day = to; seen = new Map(); disk?.del('counting', 'today');
    for (const d of [...days.keys()].sort().slice(0, -KEEP_DAYS)) { days.delete(d); disk?.del('count', d); }
  }
  return {
    step(dt, here) {
      lookIn -= dt; saveIn -= dt;
      if (lookIn <= 0) {
        const s = LOOK_S - lookIn; lookIn = LOOK_S;
        const t = now(), d = dayOf(t); if (d !== day) turn(d);
        const ids = here(), c = of(day);
        if (ids.length > c.most) { c.most = ids.length; c.at = t; changed = true; }
        for (const id of ids) {
          const was = seen.get(id) ?? 0; if (was >= ACTIVE_S) continue;
          seen.set(id, was + s); changed = true;
          if (was + s >= ACTIVE_S) c.active++;
        }
      }
      if (saveIn <= 0) { saveIn = SAVE_S; save(); }
    },
    days: (n = 7) => [...days.entries()].sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, n).map(([d, c]) => ({ day: d, ...c })),
    save,
  };
}
