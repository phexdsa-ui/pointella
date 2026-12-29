// Last Man Standing: the bots that play the other motherships (and your
// ally). Simple on purpose: every couple of seconds each bot looks round and
// gives orders with the same commands a person uses (rules.js), so a bot can
// never do what you can't.
//
//   const bots = createBots(game, { aggression, rand })   rand: the bots' own random numbers (online: so the game's stay the same on every phone)
//   bots.step(dt)                      every frame, after game.step
//   bots.answer(help)                  (used by step) allies answer help requests

import { RULES, TYPES, TYPE_IDS, FLAG_IDS, MONSTERS, createGrid } from './rules.js';

export const HELP_AGAIN_S = 60;   // a bot asks for help at most once a minute

export function createBots(g, opts = {}) {
  const mem = new Map();
  const rand = opts.rand ?? g.rand;
  const aggression = opts.aggression ?? 1;
  const power = (f) => g.worth(f) * TYPES[f.type].atk * TYPES[f.type].hp;
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // what every bot asks about, worked out once per step (not once per bot):
  // fleets out in the open in a grid, and per battle each team's power
  // (at 100 a team there are 2,000 fleets and a hundred battles)
  const outGrid = createGrid(1024);
  let seen = -1;
  const inBattle = new Map();   // battle id -> Map(team -> power)
  function look() {
    if (seen === g.T) return;
    seen = g.T;
    outGrid.clear(); inBattle.clear();
    for (const f of g.fleets) {
      if (f.ships <= 0) continue;
      if (f.state !== 'home') outGrid.add(f);
      if (f.battle) {
        let m = inBattle.get(f.battle); if (!m) inBattle.set(f.battle, (m = new Map()));
        const t = g.P(f.owner).team; m.set(t, (m.get(t) ?? 0) + power(f));
      }
    }
  }
  const near = (x, y, r, keep) => { const out = []; outGrid.each(x, y, r, (o) => { if (d(o, { x, y }) < r && keep(o)) out.push(o); return false; }); return out; };

  function idle(p) {
    return p.fleets.filter((f) => f.ships > 0 && f.rally == null && !f.battle && f.retreat <= 0 &&
      ((f.state === 'home' && g.worth(f) >= RULES.cap * 0.7) || f.state === 'hold'));
  }

  // the start teleport: a hop to somewhere near, toward a teammate now and then
  function teleportStart(p) {
    for (let k = 0; k < 20; k++) {
      const a = rand() * Math.PI * 2, r = 400 + rand() * 1400;
      const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      if (Math.hypot(x, y) < (g.R ?? RULES.mapR) - 400 && g.teleport(p.id, x, y).ok) return true;
    }
    return false;
  }

  // the setup: every bot picks its fleets' types and flagships
  if (g.phase === 'setup') {
    for (const p of g.players) {
      if (!p.bot) continue;
      for (const f of p.fleets) { g.setType(p.id, f.id, TYPE_IDS[Math.floor(rand() * 3)]); g.setFlag(p.id, f.id, FLAG_IDS[Math.floor(rand() * FLAG_IDS.length)]); }
    }
  }

  function answerHelps(p, m, free) {
    for (const h of g.helps) {
      if (h.id <= m.seenHelp) continue;
      m.seenHelp = h.id;
      if (h.team !== p.team || h.from === p.id || !free.length) continue;
      const n = Math.min(free.length, h.kind === 'defend' ? 2 : 2);
      const go = free.splice(0, n).map((f) => f.id);
      const atMs = g.battles.find((b) => b.ms === h.from);
      if (h.kind === 'defend') g.send(p.id, go, atMs ? { kind: 'battle', id: atMs.id } : { kind: 'ms', id: h.from });
      else {
        const near = g.battles.find((b) => Math.hypot(b.x - h.x, b.y - h.y) < 300);
        const ms = g.players.find((q) => g.hostile(q.id, p.id) && !q.defeated && Math.hypot(q.x - h.x, q.y - h.y) < 250);
        g.send(p.id, go, near ? { kind: 'battle', id: near.id } : ms ? { kind: 'ms', id: ms.id } : { kind: 'point', x: h.x, y: h.y });
      }
      g.events.push({ T: g.T, type: 'helpAnswer', pid: p.id, to: h.from, help: h.id, n: go.length });
    }
  }

  function think(p, m) {
    const free = idle(p);
    answerHelps(p, m, free);
    const home = g.battles.find((b) => b.ms === p.id);
    // under attack: call for help once, pull fleets home
    if (home) {
      // a new fight at home: ask, but not again for every wave of the same siege
      // (Phex 2026-12-15: the asks "always show the same calling for help")
      if (m.helpFor !== home.id) { m.helpFor = home.id; if (g.T - (m.helpT ?? -1e9) >= HELP_AGAIN_S) { m.helpT = g.T; g.help(p.id, 'defend', p.x, p.y); } }
      const out = free.filter((f) => f.state === 'hold');
      if (out.length) g.send(p.id, out.map((f) => f.id), { kind: 'battle', id: home.id });
    }
    // shield up when enemies come close
    look();
    const team = p.team;
    const threat = near(p.x, p.y, 900, (f) => g.hostile(f.owner, p.id) && f.state === 'move');
    if (!home && threat.length && !p.shieldOn && g.T >= p.shieldReady && rand() < 0.5) g.shield(p.id);
    // in battle: skills, and run when it goes badly
    const fighting = p.fleets.filter((f) => f.battle);
    if (fighting.length >= 2 && p.fortifyN > 0 && g.T >= p.fortifyUntil && rand() < 0.3) g.fortify(p.id);
    if (fighting.length >= 3 && p.doubleN > 0 && !p.double && rand() < 0.3) g.double(p.id);
    // speed up fleets on their way to a fight or a mothership
    for (const f of p.fleets) if (f.state === 'move' && (f.order?.kind === 'battle' || f.order?.kind === 'ms') && g.T >= f.boostReady && rand() < 0.4) g.boost(p.id, f.id);
    for (const f of fighting) {
      if (f.state === 'home' || f.retreat > 0) continue;
      const b = g.B(f.battle);
      if (!b) continue;
      const pw = inBattle.get(b.id) ?? new Map();
      let mine = 0, theirs = 0;
      for (const [t, v] of pw) if (t === team) mine += v; else theirs += v;
      if (f.ships < f.start * 0.75 && theirs > mine * 1.4 && rand() < 0.5) g.retreat(p.id, f.id);
    }
    // worn fleets out in the open go home to fill up
    for (const f of p.fleets) if (f.state === 'hold' && f.rally == null && g.worth(f) < RULES.cap * 0.5) g.send(p.id, [f.id], { kind: 'home' });
    let left = idle(p);
    // a rally flag of a person on the team, not too far: up to three bots join, and are ready as soon as the attack is ordered (choice)
    const at = g.rallyOf(p.id);
    if (at) { if (at.attack && !at.in.find((i) => i.pid === p.id).ready) g.go(p.id); }
    else if (left.length >= 3 && !home) {
      const m2 = g.marks.find((q) => q.kind === 'rally' && q.team === team && !q.attack && !g.P(q.by).bot && d(q, p) < 5000 && q.in.filter((i) => g.P(i.pid).bot).length < 3);
      if (m2 && g.join(p.id, m2.id).ok) return;
    }
    if (g.rift) { riftThink(p, m, left); return; }   // Rift Breach: the front, not the hunt
    if (!left.length) return;
    // a big push on a mothership now and then
    m.push -= 2;
    if (m.push <= 0 && left.length >= 3 && g.T > 60 / aggression) {
      m.push = (35 + rand() * 30) / aggression;
      const foes = g.players.filter((q) => g.hostile(q.id, p.id) && !q.defeated).sort((a, b) => d(a, p) + a.hull * 3 - d(b, p) - b.hull * 3);
      const t = foes[0];
      if (t) {
        if (t.shieldOn && g.T >= p.breakerReady) g.breaker(p.id, t.id);
        if (!t.shieldOn) { const go = left.slice(0, 3).map((f) => f.id); g.send(p.id, go, { kind: 'ms', id: t.id }); left = left.slice(3); }
      }
    }
    // now and then a hunt: a monster near home, with the fleets it is weak against first
    if (left.length >= 2 && rand() < 0.2 * aggression) {
      const mon = g.monsters.filter((q) => q.alive && d(q, p) < 2800).sort((a, b) => d(a, p) - d(b, p))[0];
      if (mon) {
        const weak = MONSTERS[mon.kind].weak;
        const go = [...left].sort((a, b) => (b.type === weak) - (a.type === weak)).slice(0, 3);
        g.send(p.id, go.map((f) => f.id), { kind: 'monster', id: mon.id });
        left = left.filter((f) => !go.includes(f));
      }
    }
    for (const f of left) {
      if (rand() > 0.35 * aggression) continue;
      // join a friend's fight close by
      const friend = g.battles.find((b) => { if (d(b, f) >= 2200) return false; const pw = inBattle.get(b.id); return !!pw && pw.has(team) && [...pw.keys()].some((t) => t !== team); });
      if (friend) { g.send(p.id, [f.id], { kind: 'battle', id: friend.id }); continue; }
      // hunt a fleet we beat
      const prey = near(f.x, f.y, 2200, (o) => g.hostile(o.owner, p.id) && o.state !== 'home' && o.ships > 0)
        .sort((a, b) => (TYPES[f.type].beats === b.type) - (TYPES[f.type].beats === a.type) || d(a, f) - d(b, f))[0];
      if (prey && (TYPES[f.type].beats === prey.type || g.worth(prey) < g.worth(f) * 0.8)) { g.send(p.id, [f.id], { kind: 'fleet', id: prey.id }); continue; }
      // fetch a bonus
      const bonus = g.bonuses.filter((b) => b.active && d(b, f) < 2600).sort((a, b) => d(a, f) - d(b, f))[0];
      if (bonus && rand() < 0.5) { g.send(p.id, [f.id], { kind: 'bonus', id: bonus.id }); continue; }
      // otherwise drift back home
      if (f.state === 'hold' && rand() < 0.3) g.send(p.id, [f.id], { kind: 'home' });
    }
  }

  // ---------- Rift Breach (rift.js; docs/lms/rift-breach.md › Bots) ----------
  // every bot keeps to a lane; it takes the anchors it may start in its lane (nearest first), goes for one
  // that cuts the enemy's line, answers an anchor of its team being taken, takes a lost high level one back
  // quickly, jumps its mothership to its lane's front anchor, and once the enemy's HQ is breached sends all there
  const RF = g.rift;
  const ringOf = (a, k) => ({ x: a.x + Math.cos(k * 2.4) * RF.RIFT.ringR * 0.45, y: a.y + Math.sin(k * 2.4) * RF.RIFT.ringR * 0.45 });
  const inRing = (f, a) => Math.hypot(f.x - a.x, f.y - a.y) < RF.RIFT.ringR - 30;
  function riftThink(p, m, left) {
    const A = RF.map.anchors, st = RF.st.anchors, t = p.team, foe = 1 - t, fwd = t === 0 ? 1 : -1;
    if (m.lane == null) { const mates = g.players.filter((q) => q.team === t); m.lane = mates.indexOf(p) % RF.map.lanes; }
    const mine = (a) => st[a.id].own === t;
    // both teams holding in one ring sit there for ever unless they are close enough to fight (engageR is
    // far smaller than the ring): a fleet of ours in a contested ring goes for the nearest enemy fleet in it
    for (const f of left) {
      if (f.state !== 'hold') continue;
      const a = A.find((x) => st[x.id].contested && inRing(f, x));
      if (!a) continue;
      const foes = near(a.x, a.y, RF.RIFT.ringR, (o) => g.P(o.owner).team === foe && o.state !== 'home' && !o.battle);
      const o = foes.sort((x, y) => d(x, f) - d(y, f))[0];
      if (o) g.send(p.id, [f.id], { kind: 'fleet', id: o.id });
    }
    // a fleet holding in the ring of an anchor that is not ours yet, or ours and contested, stays
    left = left.filter((f) => !(f.state === 'hold' && A.some((a) => inRing(f, a) && (!mine(a) || st[a.id].contested))));
    // the mothership: to its lane's front anchor when the recharge is up (and nothing fights at home)
    if (!p.tpTo && g.T >= p.tpReady && !g.msUnderAttack(p.id) && !p.defeated) {
      // not onto the front itself (three motherships parked on each front anchor stalled every bot match at the
      // rift, back when a mothership in a ring held it; now only fleets do, and this still takes more anchors):
      // the most forward held anchor of its lane whose neighbours are all held too, one mothership a ring (choice)
      const safe = (a) => a.nb.every((k) => st[k].own === t) && !g.players.some((o) => o !== p && o.team === t && !o.defeated && d(o, a) < RF.RIFT.ringR);
      const front = A.filter((a) => mine(a) && !RF.cut(a.id) && !st[a.id].contested && a.lanes.includes(m.lane) && safe(a)).sort((a, b) => fwd * (b.x - a.x))[0];
      if (front && Math.hypot(front.x - p.x, front.y - p.y) > 2500) {
        for (let k = 0; k < 8; k++) { const q = { x: front.x + Math.cos(k * 0.8 + p.id) * 200, y: front.y + Math.sin(k * 0.8 + p.id) * 200 }; if (g.teleport(p.id, q.x, q.y, []).ok) break; }
      }
    }
    if (!left.length) return;
    const send = (n, x, y) => { const go = left.splice(0, n); if (go.length) g.send(p.id, go.map((f) => f.id), { kind: 'point', x, y }); };
    // the enemy's HQ breached: everything there
    const eh = RF.map.hq[foe];
    if (RF.st.hq[foe].breached) { send(left.length, eh.x + (rand() - 0.5) * 300, eh.y + (rand() - 0.5) * 300); return; }
    // ours being taken (not too far): two fleets go back
    const lost = A.filter((a) => mine(a) && st[a.id].by === foe && Math.hypot(a.x - p.x, a.y - p.y) < 6000).sort((a, b) => d(a, p) - d(b, p))[0];
    if (lost) { const q = ringOf(lost, p.id); send(2, q.x, q.y); }
    // a lost anchor of level 2 or more, still in the fast retake's time
    const back = A.find((a) => { const s = st[a.id]; return s.own === foe && s.lost?.team === t && s.lost.lv >= 2 && g.T - s.lost.T < RF.RIFT.retakeS && RF.canStart(t, a.id); });
    if (back && left.length) { const q = ringOf(back, p.id); send(3, q.x, q.y); }
    if (!left.length) return;
    // the anchors it may start: in its lane first, one that cuts the enemy's line first, nearest first
    const can = A.filter((a) => RF.canStart(t, a.id));
    const cuts = (a) => st[a.id].own === foe && a.nb.filter((k) => st[k].own === foe).length >= 2;
    const score = (a) => d(a, p) * (a.lanes.includes(m.lane) ? 1 : 2.2) * (cuts(a) ? 0.6 : 1) * (st[a.id].by === t ? 0.7 : 1);
    const goal = can.sort((a, b) => score(a) - score(b))[0];
    if (goal && rand() < 0.85 * Math.min(1.5, aggression + 0.3)) { const q = ringOf(goal, p.id); send(st[goal.id].own === foe ? left.length : Math.min(left.length, 3), q.x, q.y); }   // an enemy's: all it has
    // the rest: help a friend's fight close by, or hold the lane's front
    for (const f of left) {
      const friend = g.battles.find((b) => { if (d(b, f) >= 2200) return false; const pw = inBattle.get(b.id); return !!pw && pw.has(t) && [...pw.keys()].some((x) => x !== t); });
      if (friend) { g.send(p.id, [f.id], { kind: 'battle', id: friend.id }); continue; }
      if (f.state === 'home' && rand() < 0.4) { const fr = A.filter((a) => mine(a) && a.lanes.includes(m.lane)).sort((a, b) => fwd * (b.x - a.x))[0]; if (fr) { const q = ringOf(fr, f.idx + p.id); g.send(p.id, [f.id], { kind: 'point', x: q.x, y: q.y }); } }
    }
  }

  return {
    step(dt) {
      for (const p of g.players) {
        if (!p.bot) continue;
        let m = mem.get(p.id);
        if (!m) {
          mem.set(p.id, (m = { t: 0.5 + rand() * 2, tp: 1 + rand() * 4, seenHelp: 0, push: 20 + rand() * 30, helpFor: null }));
          if (g.T > 10) { m.tp = null; m.seenHelp = g.helps.at(-1)?.id ?? 0; }   // takes over a person's seat mid-game: stay there, skip old asks
        }
        if (m.tp != null && g.T >= m.tp) { m.tp = null; if (!g.rift) teleportStart(p); }   // the rift: everyone starts in their HQ section
        m.t -= dt;
        if (m.t > 0) continue;
        m.t = 1.6 + rand() * 0.8;
        think(p, m);
      }
    },
  };
}
