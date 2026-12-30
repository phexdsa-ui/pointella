// Last Man Standing: rallies (docs/lms/flags.md, "Rally"). Phex: "formation rally points for battles - lasting only for some time. players
// joining a rally flag will form fleets moving in formation. a player with a rally badge can issue an attack. all will see it. fleets will
// start moving in 5s or when all have clicked - and fly at same speed. any 2nd attack command on the same target or a move / attack on
// another will let that player break formation and fly at full speed".
// The rules' part, no page in here. The flag is a mark (marks.js) of the kind rally, with two things more:
//   in      [{ pid, k, ready }]   who joined; k: which wedge of the wedge of wedges is theirs (formation.js group)
//   attack  { to, at, by } or null: ordered, starts at g.T = at
// A fleet that is part of it has f.rally = the flag's id until it starts, is sent elsewhere, fights or is lost.
//
//   g.join(pid, id, fids)      your fleets that are free (or these of them) fly to your place at the flag; one rally a player
//   g.rallyCount(m)            { players, fleets, there }   there: the fleets already in their place
//   g.quitRally(pid)           out of it again, the fleets stay where they are
//   g.rallyAttack(pid, target) only with the badge (p.leader), and only in a rally
//   g.go(pid)                  "I am ready"; when everyone in it is, it starts at once
//   g.callOff(pid)             whoever ordered it, before it starts
//   g.leader(pid, on)          the badge: the server's alone (match.js), or the page in a game of its own
// Events: rallyJoin, rallyAttack { by, to, x, y }, rallyOff { why }, rallyStart { n, players }.
import { t as txt } from '../../ui/text.js';
import { places, group, spot } from './formation.js';

export const RALLY_S = 5;   // Phex: "fleets will start moving in 5s or when all have clicked"
export const RALLY_TARGETS = ['ms', 'fleet', 'battle', 'monster', 'pirate'];
const UP = { hx: 0, hy: -1 };   // before there is a target the wedge looks up the map

export function installRally(g, { ev, yes, no, marks, forms, clamp }) {
  const all = () => g.marks.filter((m) => m.kind === 'rally');
  const mine = (pid) => { const m = all().find((q) => q.in.some((i) => i.pid === pid)); return m ? { m, i: m.in.find((q) => q.pid === pid) } : null; };
  const theirs = (pid, id) => g.P(pid).fleets.filter((f) => f.rally === id);
  const waits = (f) => f.ships > 0 && !f.battle && !(f.retreat > 0) && (f.state === 'hold' || f.state === 'move' && f.order?.kind === 'point');
  const out = (m, pid) => { for (const f of theirs(pid, m.id)) f.rally = null; m.in = m.in.filter((i) => i.pid !== pid); };
  const there = (o) => (o.kind === 'battle' ? g.B(o.id) : marks.alive(o));
  g.rallyOf = (pid) => mine(pid)?.m ?? null;

  g.rallyCount = (m) => { const fs = m.in.flatMap((i) => theirs(i.pid, m.id)); return { players: m.in.length, fleets: fs.length, there: fs.filter((f) => f.state === 'hold').length }; };

  g.join = (pid, id, fids = null) => {
    const p = g.P(pid), m = all().find((q) => q.id === id);
    if (!p || p.away || p.defeated || !m || m.team !== p.team) return no(txt('no such flag'));
    if (m.attack) return no(txt('it starts already'));
    const free = p.fleets.filter((f) => f.ships > 0 && !f.battle && !(f.retreat > 0)), picked = fids ? free.filter((f) => fids.includes(f.id)) : free;
    if (!picked.length) return no(txt('no fleet is free'));
    const ids = free.filter((f) => picked.includes(f) || f.rally === m.id).map((f) => f.id);   // the ones there already close up with them: one wedge
    const was = mine(pid), again = was?.m === m;   // again: the fleets that were busy or sent away come too
    const r = g.send(pid, ids, { kind: 'point', x: m.x, y: m.y }, { rally: true });
    if (!r.ok) return r;
    if (was && !again) out(was.m, pid);
    if (!again) { let k = 0; while (m.in.some((i) => i.k === k)) k++; m.in.push({ pid, k, ready: false }); }
    const [a, b] = group(m.in.find((i) => i.pid === pid).k), went = ids.map((q) => g.F(q)).filter((f) => f.state === 'move' && f.order?.kind === 'point');
    places(went.map((f) => f.type)).forEach(([c, d], i) => { const q = spot({ x: m.x, y: m.y, ...UP }, [a + c, b + d]); Object.assign(went[i].order, clamp(q.x, q.y)); went[i].rally = m.id; });
    if (!again) ev({ type: 'rallyJoin', id: m.id, pid, team: p.team, x: m.x, y: m.y });
    return yes({ sent: went.length });
  };
  g.quitRally = (pid) => { const w = mine(pid); if (!w) return no(txt('you are in no rally')); out(w.m, pid); return yes(); };
  g.rallyAttack = (pid, to) => {
    const p = g.P(pid), w = mine(pid);
    if (!p?.leader) return no(txt('only a rally leader can order it'));
    if (!w) return no(txt('you are in no rally'));
    if (w.m.attack) return no(txt('it starts already'));
    if (!to || !RALLY_TARGETS.includes(to.kind) || !there(to) || (to.kind === 'ms' && !g.hostile(pid, to.id)) || (to.kind === 'fleet' && !g.hostile(pid, g.F(to.id).owner))) return no(txt('it goes on an enemy, a monster or a pirate'));
    const t = there(to);
    for (const i of w.m.in) i.ready = i.pid === pid;
    w.m.attack = { to: { kind: to.kind, id: to.id }, at: g.T + RALLY_S, by: pid };
    ev({ type: 'rallyAttack', id: w.m.id, by: pid, team: p.team, to: { ...w.m.attack.to }, x: t.x, y: t.y });
    return yes();
  };
  g.go = (pid) => { const w = mine(pid); if (!w?.m.attack) return no(txt('no attack is ordered')); w.i.ready = true; return yes(); };
  const off = (m, why) => { m.attack = null; for (const i of m.in) i.ready = false; ev({ type: 'rallyOff', id: m.id, team: m.team, why, x: m.x, y: m.y }); };
  g.callOff = (pid) => { const w = mine(pid); if (w?.m.attack?.by !== pid) return no(txt('no attack is ordered')); off(w.m, 'stop'); return yes(); };
  g.leader = (pid, on) => { const p = g.P(pid); if (!p) return no(txt('not now')); p.leader = !!on; return yes(); };

  function start(m) {
    const { to, by } = m.attack, went = [], team = m.team, n = m.in.length;
    for (const i of [...m.in].sort((a, b) => a.k - b.k)) {
      const fs = theirs(i.pid, m.id).filter(waits); if (!fs.length) continue;
      g.send(i.pid, fs.map((f) => f.id), to, { rally: true });
      went.push(...fs.filter((f) => f.state === 'move' && f.order?.kind === to.kind));
    }
    for (const i of [...m.in]) out(m, i.pid);
    if (went.length > 1) forms.start({ fleets: went, to, team, by, rally: m.id, at: { x: m.x, y: m.y } });
    ev({ type: 'rallyStart', id: m.id, team, by, n: went.length, players: n, x: m.x, y: m.y });
    marks.drop(m, 'started');
  }
  return {
    tick() {
      for (const f of g.fleets) if (f.rally != null && !(waits(f) && g.marks.some((m) => m.id === f.rally))) f.rally = null;
      for (const m of all()) {
        for (const i of [...m.in]) { const p = g.P(i.pid); if (!p || p.away || p.defeated || !theirs(i.pid, m.id).length) out(m, i.pid); }
        if (!m.attack) continue;
        if (!m.in.length || !there(m.attack.to)) { off(m, 'target'); continue; }
        if (g.T >= m.attack.at || m.in.every((i) => i.ready)) start(m);
      }
    },
  };
}
