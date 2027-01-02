// The race for everybody (docs/lms/fairs.md "The race for real"; Phex: "i want that racing game being visible for real. each color a
// system and the fleets jumping"). One race every EVERY seconds by the clock, up to six people, the computer's pilots in the empty
// places. The server runs it beside the galaxy's rules (server/lms/match.js) and tells only those who fly or look. No DOM, no picture.
//
//   const meet = createMeet({ course, now, kept, keep })    now() -> ms; kept: what keep(x) was given last (the week's best times)
//     meet.look(id, send) / meet.unlook(id)     send(m) gets what happens: { do: 'grid' | 'go' | 'at', ... }
//     meet.join(id, { name, fleet, colour })    a place in the next race (more than six: the ones after wait for the one after that)
//     meet.leave(id)                            gives it back; in a running race the computer flies on
//     meet.report(id, packed)                   where a person's ship is (rules.js pack); what no ship can do is not taken
//     meet.step()                               a few times a second
//     meet.rekey(was, to) / meet.erase(id) / meet.race / meet.crew / meet.line / meet.best
//   Each person's own phone flies their ship and reports it; the computer's pilots fly here. Silent for SILENT s: the computer takes over
//   until they are heard again.
//
//   const f = createFollower({ course, now, watch })   the other side: a phone that flies or looks (watch: only looks, its own ship too comes from there)
//     f.take(m) -> the message's `do`; f.race, f.crew (in the race's order, you first if you fly), f.mine (you fly), f.left() seconds to the
//     next start, f.line (names), f.place (yours in it, -1: none), f.last, f.best; f.lag: ticks this phone should catch up; f.run(dt) -> events
import { createRace, TPS } from './rules.js';
import { COLOURS, PILOTS, PLACES, SHIPS } from './crew.js';
import { seeded } from './course.js';

export const EVERY = 300, LINE = 8;   // (choice) seconds between two starts; so long before the start everyone stands on the grid
const LONGEST = 190, AFTER = 6, SILENT = 3, LOOKERS = 5, BESTS = 5;   // a race's end at the latest; seconds it is still shown; every so many steps a looker hears
const FASTEST = 140, SLACK = 90;       // units a second all along, over what the best flight makes (123): more is not taken
const STEER = { skill: 0.8, daring: 0.2 };   // the computer at a person's stick
const weekOf = (ms) => Math.floor((ms / 86400000 + 3) / 7);   // weeks from Monday, UTC, as the Wings' ranking has them
const tidy = (v) => Array.isArray(v) && v.length === 11 && v.every((x) => typeof x === 'number' && Number.isFinite(x));

export function createMeet({ course, now = () => Date.now(), kept = null, keep = () => {} }) {
  const lookers = new Map(); let line = [], race = null, crew = [], k = -1, last = null, n = 0, over = 0, told = '', from = 0;
  let best = kept?.week === weekOf(now()) ? kept.best : [], week = weekOf(now());
  const start = (i) => i * EVERY * 1000, secs = () => now() / 1000, t = () => secs() - k * EVERY;
  const seatOf = (id) => crew.findIndex((c) => c.id === id && !c.gone);
  const show = (c) => ({ name: c.name, fleet: c.fleet, colour: c.colour, ...(c.id && { person: true }) });
  const nextK = () => { const i = Math.ceil((secs() + LINE) / EVERY); return i === k ? i + 1 : i; };
  const grid = (id) => ({ do: 'grid', next: start(nextK()) / 1000 - secs(), line: line.map((l) => l.name), you: line.findIndex((l) => l.id === id), last, best: best.map(({ name, time }) => ({ name, time })), on: !!race });
  const go = (id) => ({ do: 'go', k, at: race.t, people: crew.filter((c) => c.id).length, seat: seatOf(id), crew: crew.map(show), r: race.all.map((_, i) => race.pack(i)) });
  const tellAll = (make) => { for (const [id, send] of lookers) send(make(id)); };

  function lineUp(i) {   // everyone on the grid: people first in the list, they start behind the computer's pilots
    k = i; over = 0; const rnd = seeded(i * 7919 + 13), people = line.splice(0, PLACES), colours = new Set(COLOURS.map((_, c) => c)), ships = SHIPS.map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((s) => s[1]);
    crew = people.map((p) => { const c = colours.has(p.colour) ? p.colour : [...colours][0]; colours.delete(c); return { ...p, colour: c }; });
    for (const P of PILOTS.slice(0, PLACES - crew.length)) { const c = [...colours][Math.floor(rnd() * colours.size)]; colours.delete(c); crew.push({ ...P, fleet: ships.pop(), colour: c }); }
    const all = crew.map((c) => (c.id ? { person: true, far: true, skill: STEER.skill, daring: STEER.daring } : { skill: c.skill, daring: c.daring, pace: c.pace }));
    race = createRace({ course, seed: i, people: people.length, auto: all[0], rivals: all.slice(1) }); race.to(-LINE * TPS);
    for (const c of crew) c.heard = secs() + LINE; tellAll(go);
  }
  function finish() {   // the winner, and the week's best times: people's only, each their best
    const o = race.order().filter((r) => r.done); last = o.length ? { k, name: crew[o[0].i].name, time: o[0].done, ...(crew[o[0].i].id && { person: true }) } : last;
    const w = weekOf(now()); if (w !== week) { week = w; best = []; } let more = false;
    for (const r of o) { const c = crew[r.i]; if (!c.id || c.helped) continue; const was = best.find((b) => b.id === c.id); if (was && was.time <= r.done) continue; if (was) best.splice(best.indexOf(was), 1); best.push({ id: c.id, name: c.name, time: r.done }); more = true; }
    if (more) { best.sort((a, b) => a.time - b.time); best.length = Math.min(BESTS, best.length); keep({ week, best }); }
  }
  const api = {
    look(id, send) { lookers.set(id, send); send(grid(id)); if (race) send(go(id)); },
    unlook(id) { lookers.delete(id); },
    join(id, { name, fleet, colour } = {}) {
      const o = { id, name: String(name ?? 'Player'), fleet: SHIPS.includes(fleet) ? fleet : SHIPS[0], colour: COLOURS[colour] ? colour : 0 }, was = line.find((l) => l.id === id);
      if (was) Object.assign(was, o); else if (!(race && seatOf(id) >= 0 && !race.all[seatOf(id)].done)) line.push(o);
    },
    leave(id) { line = line.filter((l) => l.id !== id); const i = race ? seatOf(id) : -1; if (i >= 0) { crew[i].gone = true; if (race.all[i].far) help(i); } },
    report(id, p) {
      const i = race ? seatOf(id) : -1; if (i < 0 || !tidy(p) || race.t < 0) return false; const r = race.all[i], [track, s, x, y, , , v, chain, lap, , done] = p, T = course.tracks[track];
      if (!T || s < 0 || s > T.len + 5 || Math.abs(x) > 12 || Math.abs(y) > 9 || v < 0 || v > 200 || chain < 0 || chain > 5 || !Number.isInteger(lap) || lap < 0) return false;
      const at = race.along({ ...r, track, s, lap }), whole = race.laps * course.tracks[0].len; if (at > race.t * FASTEST + SLACK || at < race.along(r) - 400) return false;
      if (!r.far) { if (Math.abs(at - race.along(r)) > 200) return false; race.fly(i, null); }   // back at the stick, where the computer has brought it
      const end = done && at >= whole - 1 ? Math.max(race.t - 2, Math.min(race.t, done)) : 0; crew[i].heard = secs();
      race.put(i, [...p.slice(0, 10), r.done || end]); return true;
    },
    step() {
      n++; const want = Math.floor((secs() + LINE) / EVERY); if (want !== k && t() > LONGEST || k < 0) { if (k < 0) k = want - 1; race = null; }
      if (!race && want > k) { const late = secs() - want * EVERY; if (late < LONGEST - 30) lineUp(want); else k = want; }
      if (race) {
        let left = 900; const ev = []; while (race.t < t() && left--) ev.push(...race.tick());   // a server that starts in the middle catches up in a few steps
        crew.forEach((c, i) => { if (c.id && race.all[i].far && race.t > 0 && secs() - c.heard > SILENT) help(i); });
        if (!over && (race.t > LONGEST || race.all.every((r) => r.done))) { over = race.t + AFTER; finish(); tellAll(grid); }
        if (over && race.t >= over) { race = null; crew = []; }
      }
      const m = race && { do: 'at', at: race.t, r: race.all.map((_, i) => race.pack(i)) };
      if (m) for (const [id, send] of lookers) if (seatOf(id) >= 0 || n % LOOKERS === 0) send(m);
      const now = JSON.stringify([line.map((l) => [l.id, l.name]), !!race, last?.k]); if (now !== told) { told = now; tellAll(grid); }
    },
    rekey(was, to) { for (const o of [...line, ...crew, ...best]) if (o.id === was) o.id = to; lookers.delete(was); keep({ week, best }); },
    erase(id) { api.leave(id); lookers.delete(id); best = best.filter((b) => b.id !== id); keep({ week, best }); },
    get race() { return race; }, get crew() { return crew; }, get line() { return line; }, get best() { return best; }, get last() { return last; }, get k() { return k; }, get t() { return t(); },
  };
  function help(i) { crew[i].helped = true; race.fly(i, STEER); }
  return api;
}

export function createFollower({ course, now = () => performance.now(), watch = false }) {
  let nextAt = 0, seats = [], acc = 0, at = 0, heard = 0;
  const f = {
    race: null, crew: [], mine: false, line: [], place: -1, last: null, best: [], k: -1,
    left: () => Math.max(0, (nextAt - now()) / 1000),
    take(m) {
      if (m.do === 'grid') { nextAt = now() + m.next * 1000; f.line = m.line; f.place = m.you; f.last = m.last; f.best = m.best; if (!m.on && !f.mine) { f.race = null; f.crew = []; } }
      else if (m.do === 'go') {
        if (f.race && f.k === m.k) { at = m.at; heard = now(); return 'again'; }   // the same one, after a lost connection
        f.k = m.k; f.mine = m.seat >= 0 && !watch; seats = f.mine ? [m.seat, ...m.crew.map((_, i) => i).filter((i) => i !== m.seat)] : m.crew.map((_, i) => i); f.crew = seats.map((i) => m.crew[i]);
        const all = f.crew.map((c, i) => ({ name: c.name, person: !!c.person, far: !(f.mine && !i) }));
        f.race = createRace({ course, seed: m.k, people: m.people, seat: f.mine ? m.seat : 0, auto: f.mine ? false : all[0], rivals: all.slice(1) }); if (f.mine) f.race.me.person = true;
        f.race.to(m.at * TPS); seats.forEach((s, i) => f.race.put(i, m.r[s], true)); at = m.at; heard = now(); acc = 0;
      } else if (m.do === 'at' && f.race) {
        const away = f.mine && m.at - f.race.t > 1; at = m.at; heard = now(); seats.forEach((s, i) => { if (i || !f.mine) f.race.put(i, m.r[s]); });
        if (away) { f.race.to(m.at * TPS); f.race.put(0, m.r[seats[0]], true); }   // this phone slept: on from where the computer has flown it
      }
      return m.do;
    },
    get lag() { return f.race ? (at + (now() - heard) / 1000 - f.race.t) * TPS : 0; },
    run(dt) { if (!f.race) return []; acc += dt * TPS + Math.max(-0.5, Math.min(2, f.lag * 0.05)); if (f.lag > 120) { f.race.to(f.race.t * TPS + f.lag); acc = 0; } const ev = []; while (acc >= 1) { acc--; ev.push(...f.race.tick()); } return ev; },
  };
  return f;
}
