// Last Man Standing: Rift Breach, the third mode (docs/lms/rift-breach.md; Phex: "left vs right linear
// battles. two teams trying to cross the rift. a symetric linear map from start of one team to the
// other. goal is to capture the others teams HQ. section inbetween have rift ankers to capture (simply
// get there with fleets) and motherships can teleport at those"). No DOM: the server runs it too.
//
//   riftMap(rand, teamSize)    the map of one match: a long band, 3 or 4 lanes split by ridges of rocks,
//                              five columns of anchors (forks: one anchor shared by two lanes), the rift
//                              down the middle with a bridge a lane, an HQ at each end. The left half is
//                              drawn from rand and mirrored, so both teams get the same.
//   createRift(g, ctx)         the rules on that map, installed by rules.js for mode 'rift': taking
//                              anchors, their levels, cut off anchors, the HQs, teleport times, the end.
//
// The world: x from -L/2 (Mint's HQ, team 0) to L/2 (Rose's HQ, team 1), y from -W/2 to W/2.
// Numbers marked "choice" in the doc are my picks, open for Phex.

import { t as txt } from '../../ui/text.js';
export const RIFT = Object.freeze({
  sizes: [5, 10, 25],      // team sizes in the Setup (choice)
  laneH: 1580,             // a lane's height (choice)
  len10: 19000,            // the band's length at 10 a team; it grows with the square root of the team size
  hqPart: 0.1,             // each HQ section: this share of the length
  ringR: 320,              // an anchor's ring
  takeS: 12,               // seconds to fill a ring with one fleet (Phex: "simply get there with fleets")
  perFleet: 0.25, fastest: 2,   // each more fleet +25%, at most twice as fast
  slide: 0.05,             // an empty ring slides back this share a second
  levels: [90, 180, 300],  // held this long: level 1, 2, 3 (Phex: "taken anchors shall upgrade themself slowely")
  lv1Take: 1.5,            // level 1: taking it lasts this much longer
  turretDps: 6,            // level 2: the turret's damage a second, in ship health
  mendS: 5,                // level 3: your fleets in its ring mend a ship this often
  yardPerMin: 10,          // level 3: ships a minute to the team's reserve
  retakeS: 60,             // a lost anchor taken back this fast gets its old level back, less one (Phex: "fast retakes are advantageous")
  hqR: 520, hqTakeS: 60, hqTurretDps: 8,   // the HQ: its ring, the time to take it, its two turrets
  tpBase: 6, tpPerK: 1, tpMax: 20, tpRift: 1.5, tpCut: 1.5,   // teleport: 6 s + 1 s a 1,000 of the way, at most 20 (Phex: "teleportations must take time")
  tpCd: 60,                // recharge after a landing
  backS: 20,               // a beaten mothership comes back at its HQ after this
  overtimeS: 120,          // a tie when the clock ends: two more minutes, anchors taken twice as fast
});

// the match's size and clock for teams of n
export function riftSize(n) {
  const s = Math.sqrt(Math.max(2, n) / 10);
  return { L: Math.round(RIFT.len10 * s / 100) * 100, gameS: (n <= 5 ? 15 : n <= 10 ? 20 : 25) * 60 };
}

// two teams of n; player 0 is you, the rest bots
export function riftPlayers(n = 10, names = ['Mint', 'Rose']) {
  const out = [];
  for (let t = 0; t < 2; t++) for (let k = 0; k < n; k++) out.push({ team: t, bot: !(t === 0 && k === 0), name: t === 0 && k === 0 ? 'You' : `${names[t]} ${k + 1}` });
  return out;
}

export const LOOKS = ['sand', 'ice', 'ember', 'crystal'];

// ---------- the map ----------
export function riftMap(rand, teamSize = 10, opts = {}) {
  const { L } = riftSize(teamSize);
  const lanes = opts.lanes ?? (rand() < 0.5 ? 3 : 4);
  const W = lanes * RIFT.laneH, hqLen = L * RIFT.hqPart, half = L / 2;
  const r = (a, b) => a + rand() * (b - a);
  // lanes: each its own width
  const wts = [...Array(lanes)].map(() => r(0.8, 1.35)), sum = wts.reduce((a, b) => a + b);
  const bounds = [-W / 2]; for (const w of wts) bounds.push(bounds[bounds.length - 1] + w / sum * W);
  const centre = (i) => (bounds[i] + bounds[i + 1]) / 2, laneHt = (i) => bounds[i + 1] - bounds[i];
  // ridges: wind, mirrored left to right (a function of |x|)
  const ridges = [...Array(lanes - 1)].map((_, k) => ({ y0: bounds[k + 1], a: r(0.05, 0.09) * RIFT.laneH, f: r(1.2, 2.4) / 1000, p: r(0, 9) }));
  const ridgeY = (k, x) => { const q = ridges[k], u = Math.abs(x); return q.y0 + Math.sin(u * q.f + q.p) * q.a + Math.sin(u * q.f * 2.7 + q.p) * q.a * 0.3; };
  // columns, left half: outer and mid; the rift at 0
  const c1 = -half + L * r(0.16, 0.21), c2 = -half + L * r(0.31, 0.37);
  const colX = [c1, c2, 0, -c2, -c1];
  // the rift: its wiggle, a bridge a lane (now and then a lane without one, choice)
  const rw = r(0.6, 1.1), rp = r(0, 9), rf = r(0.6, 1.2) / 1000;
  const riftX = (y) => Math.sin(y * rf + rp) * 120 * rw;
  const noBridge = opts.noBridge ?? (rand() < 0.3 ? Math.floor(rand() * lanes) : -1);
  const bridges = [...Array(lanes)].map((_, i) => (i === noBridge ? null : centre(i) + r(-0.15, 0.15) * laneHt(i)));
  // forks (Phex: "its more like the section moves inbetween two lanes"): a column where two
  // neighbouring lanes share one anchor, between them; 1 or 2 a half, never on the rift,
  // never two in one column on 3 lanes
  const forks = [], nf = opts.forks ?? (rand() < 0.5 ? 1 : 2);
  for (let k = 0; k < nf; k++) {
    let ci, rr, tries = 0;
    do { ci = rand() < 0.5 ? 0 : 1; rr = Math.floor(rand() * (lanes - 1)); tries++; }
    while (tries < 40 && forks.some((f) => f.ci === ci && (lanes === 3 || Math.abs(f.r - rr) < 2)));
    if (forks.some((f) => f.ci === ci && (lanes === 3 || Math.abs(f.r - rr) < 2))) continue;
    forks.push({ ci, r: rr, x: colX[ci] + r(-200, 200) });
  }
  // anchors: left half, then the rift, then the mirror
  const anchors = [];
  const add = (a) => { a.id = anchors.length; anchors.push(a); return a; };
  const left = [];
  for (const ci of [0, 1]) {
    for (let i = 0; i < lanes; i++) {
      const f = forks.find((q) => q.ci === ci && (q.r === i || q.r + 1 === i));
      if (f) { if (f.r === i) left.push({ ci, lanes: [i, i + 1], x: f.x, y: ridgeY(i, f.x), fork: true }); continue; }
      const x = colX[ci] + r(-220, 220);
      left.push({ ci, lanes: [i], x, y: centre(i) + r(-0.2, 0.2) * laneHt(i) });
    }
  }
  for (const a of left) add({ ...a });
  bridges.forEach((y, i) => { if (y != null) add({ ci: 2, lanes: [i], x: riftX(y), y, bridge: true }); });
  for (const a of left) add({ ...a, ci: 4 - a.ci, x: -a.x });
  // neighbours along each lane (a fork anchor is in two lanes); the lanes meet in the HQ sections, so
  // the anchors of an outer column are neighbours of each other too
  for (const a of anchors) a.nb = [];
  for (const ci of [0, 4]) {
    const c = anchors.filter((a) => a.ci === ci);
    for (const a of c) for (const b of c) if (a !== b) a.nb.push(b.id);
  }
  for (let i = 0; i < lanes; i++) {
    const on = anchors.filter((a) => a.lanes.includes(i)).sort((a, b) => a.ci - b.ci);
    for (let k = 1; k < on.length; k++) {
      const a = on[k - 1], b = on[k];
      if (b.ci - a.ci !== 1) continue;   // a lane with no bridge: its two sides don't meet at the rift
      if (!a.nb.includes(b.id)) a.nb.push(b.id);
      if (!b.nb.includes(a.id)) b.nb.push(a.id);
    }
  }
  // rocks: the band's edges, the ridges (open at forks and in the HQ sections), the rift (open at bridges)
  const rocks = [];
  for (let x = -half; x <= half; x += 120) for (const s of [-1, 1]) rocks.push({ x, y: s * (W / 2 + 45), r: 80, edge: true });
  for (let y = -W / 2; y <= W / 2; y += 120) for (const s of [-1, 1]) rocks.push({ x: s * (half + 45), y, r: 80, edge: true });
  ridges.forEach((_, k) => {   // the left half, mirrored
    for (let x = -half + hqLen; x < -170; x += 115) {
      if (forks.some((f) => f.r === k && Math.abs(x - f.x) < 360)) continue;
      const y = ridgeY(k, x) + r(-40, 40), rr = r(70, 92);
      rocks.push({ x, y, r: rr, ridge: true }, { x: -x, y, r: rr, ridge: true });
    }
  });
  for (let y = -W / 2; y <= W / 2; y += 125) {
    if (bridges.some((b) => b != null && Math.abs(y - b) < 330)) continue;
    rocks.push({ x: riftX(y), y, r: 120, rift: true });
    rocks.push({ x: riftX(y) + (Math.round(y / 125) % 2 ? 110 : -110), y: y + 60, r: 85, rift: true });
  }
  // now and then a rock island in a lane (mirrored): the lane goes round it
  const islands = [];
  if (rand() < 0.5) {
    const i = Math.floor(rand() * lanes), x = r(c1 + 900, c2 - 900), y = centre(i) + r(-0.1, 0.1) * laneHt(i);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, rx = x + Math.cos(a) * 160, ry = y + Math.sin(a) * 90; islands.push({ x: rx, y: ry, r: 85, island: true }); islands.push({ x: -rx, y: ry, r: 85, island: true }); }
  }
  rocks.push(...islands);
  // bonus pockets: a no-teleport ring each, mirrored (choice: two a half)
  const pockets = [], kinds = ['ships', 'repair', 'recharge', 'overcharge'], koff = Math.floor(rand() * 4);
  for (let k = 0; k < 2; k++) {
    let x = 0, y = 0;
    for (let t = 0; t < 40; t++) {
      const i = Math.floor(rand() * lanes);
      x = r(c1 + 500, c2 - 500); y = centre(i) + r(-0.25, 0.25) * laneHt(i);
      if (anchors.every((a) => Math.hypot(a.x - x, a.y - y) > 900) && pockets.every((p) => Math.hypot(p.x - x, p.y - y) > 1500) && islands.every((q) => Math.hypot(q.x - x, q.y - y) > 600)) break;
    }
    const kind = kinds[(k + koff) % 4];
    pockets.push({ x, y, kind }, { x: -x, y, kind });
  }
  const hq = [{ team: 0, x: -half + hqLen / 2, y: 0 }, { team: 1, x: half - hqLen / 2, y: 0 }];
  const look = opts.look ?? LOOKS[Math.floor(rand() * LOOKS.length)];
  return { L, W, lanes, hqLen, bounds, colX, riftX: { rw, rp, rf }, bridges, forks, anchors, rocks, pockets, hq, look, ridges };
}

// where the rift runs at height y (the view draws it from the same numbers)
export const riftXAt = (m, y) => Math.sin(y * m.riftX.rf + m.riftX.rp) * 120 * m.riftX.rw;
export const levelOf = (grow) => (grow >= RIFT.levels[2] ? 3 : grow >= RIFT.levels[1] ? 2 : grow >= RIFT.levels[0] ? 1 : 0);
export const homeCol = (team) => (team === 0 ? 0 : 4);

// ---------- the rules on that map ----------
// ctx: { ev, TYPES, RULES, dockAll, P }
export function createRift(g, m, ctx) {
  const { ev, TYPES, RULES } = ctx;
  const half = m.L / 2;
  const A = m.anchors;
  const st = {
    anchors: A.map((a) => ({ id: a.id, own: null, by: null, prog: 0, grow: 0, lost: null, contested: false, mend: 0, shotAt: 0 })),
    hq: m.hq.map((h) => ({ team: h.team, prog: 0, breached: false, shotAt: 0 })),
    held: [0, 0], yard: [0, 0], overtime: false,
  };
  const S = (id) => st.anchors[id];
  const enemy = (t) => 1 - t;
  const inBand = (x, y, pad = 0) => Math.abs(x) < half - pad && Math.abs(y) < m.W / 2 - pad;
  const inHq = (t, x, y, pad = 0) => inBand(x, y, pad) && (t === 0 ? x < -half + m.hqLen - pad : x > half - m.hqLen + pad);

  // which anchors are joined to each team's HQ through anchors it holds
  let conn = [new Set(), new Set()];
  function connect() {
    conn = [0, 1].map((t) => {
      const seen = new Set(), q = A.filter((a) => a.ci === homeCol(t) && S(a.id).own === t).map((a) => a.id);
      q.forEach((id) => seen.add(id));
      while (q.length) { const id = q.shift(); for (const n of A[id].nb) if (!seen.has(n) && S(n).own === t) { seen.add(n); q.push(n); } }
      return seen;
    });
  }
  connect();
  const cut = (id) => S(id).own != null && !conn[S(id).own].has(id);
  const level = (id) => levelOf(S(id).grow);
  const live = (id) => (cut(id) ? 0 : level(id));   // a cut off anchor's level does nothing (Phex: "some penalty so cutting is beneficial")
  // a team may start an anchor next to one it holds (cut off or not), or next to its HQ
  // (Phex: "new anchors must connect to an anchor ... even cut ones can be used to connect new ones")
  const canStart = (t, id) => S(id).own !== t && (A[id].ci === homeCol(t) || A[id].nb.some((n) => S(n).own === t));
  const takeS = (id) => RIFT.takeS * (live(id) >= 1 ? RIFT.lv1Take : 1) / (st.overtime ? 2 : 1);

  // who is in a ring: fleets out on the map (not docked) per team, and motherships
  const near = (x, y, r) => {
    const fl = [[], []], ms = [false, false];
    for (const f of g.fleets) if (f.ships > 0 && f.state !== 'home' && f.retreat <= 0 && Math.hypot(f.x - x, f.y - y) < r) fl[g.P(f.owner).team]?.push(f);
    for (const p of g.players) if (!p.defeated && !p.away && Math.hypot(p.x - x, p.y - y) < r) ms[p.team] = true;
    return { fl, ms };
  };
  // damage d (in ship health) to fleet f: whole ships go; empty, it goes home
  const hurt = (f, d) => {
    f.dmg += d;
    const hp = TYPES[f.type].hp / g.size[f.type];
    let n = 0;
    while (f.dmg >= hp && f.ships > 0) { f.dmg -= hp; f.ships--; n++; }
    if (f.ships <= 0 && f.state !== 'home') { f.ships = 0; f.battle = null; f.state = 'move'; f.order = { kind: 'home' }; f.path = null; f.dmg = 0; }
    return n;
  };
  const shoot = (s, x, y, foes, dps, dt, kind) => {
    if (!foes.length) return;
    const t = foes.reduce((a, c) => (g.worth(c) > g.worth(a) ? c : a));
    const n = hurt(t, dps * dt);
    if (g.T - s.shotAt >= 1) { s.shotAt = g.T; ev({ type: 'riftShot', kind, x, y, tx: t.x, ty: t.y, fid: t.id, team: g.P(t.owner).team, n }); }
  };

  function take(id, t) {
    const s = S(id), a = A[id], from = s.own, fromLv = from == null ? 0 : level(id);
    // the fast retake: the team that lost it, back within retakeS, gets its old level less one
    const back = s.lost && s.lost.team === t && g.T - s.lost.T <= RIFT.retakeS ? Math.max(0, s.lost.lv - 1) : 0;
    s.lost = from == null ? null : { team: from, lv: fromLv, T: g.T };
    s.own = t; s.by = null; s.prog = 0; s.grow = back ? RIFT.levels[back - 1] : 0; s.mend = 0;
    connect();
    ev({ type: 'anchorTaken', aid: id, team: t, from, lv: back, x: a.x, y: a.y });
  }

  function anchors(dt) {
    connect();
    for (const a of A) {
      // only fleets hold a ring (Phex: "it needs fleets to stay inside to be defended"): a mothership in it
      // neither stops the enemy filling it nor fills it
      const s = S(a.id), { fl } = near(a.x, a.y, RIFT.ringR);
      const has = [fl[0].length > 0, fl[1].length > 0];
      s.contested = has[0] && has[1];
      // its level grows while held and joined up
      if (s.own != null && !cut(a.id)) s.grow += dt;
      // who is filling it
      const t = fl[0].length && !has[1] ? 0 : fl[1].length && !has[0] ? 1 : -1;
      const need = s.own == null ? 1 : 2;   // an enemy's anchor first empties, then fills
      if (t >= 0 && s.own !== t && (s.by === t || canStart(t, a.id))) {
        if (s.by !== t) { s.by = t; s.prog = 0; }
        const n = fl[t].length, k = Math.min(RIFT.fastest, 1 + RIFT.perFleet * (n - 1));
        s.prog += k / takeS(a.id) * dt;
        if (s.prog >= need) take(a.id, t);
      } else if (!s.contested && s.by != null) {
        s.prog -= RIFT.slide * need * dt;
        if (s.prog <= 0) { s.prog = 0; s.by = null; }
      }
      if (s.own == null) continue;
      const lv = live(a.id), foes = fl[enemy(s.own)];
      // level 2: its turret shoots enemy fleets in the ring
      if (lv >= 2) shoot(s, a.x, a.y, foes, RIFT.turretDps, dt, 'turret');
      // level 3: your fleets in its ring mend, and the team gets ships
      if (lv >= 3) {
        s.mend += dt;
        if (s.mend >= RIFT.mendS) { s.mend -= RIFT.mendS; for (const f of fl[s.own]) if (!f.battle && f.ships < g.capOf(f.type)) {   // a Lance's worth each time: two Darts, a Ward every other time
          f.mend = (f.mend ?? 0) + g.size[f.type]; const n = Math.min(Math.floor(f.mend), g.capOf(f.type) - f.ships); f.ships += n; f.mend %= 1; } }
        st.yard[s.own] += RIFT.yardPerMin / 60 * dt;
      }
    }
    // the yards' ships: one at a time to whoever of the team has the fewest in reserve
    for (const t of [0, 1]) while (st.yard[t] >= 1) {
      st.yard[t]--;
      const p = g.players.filter((q) => q.team === t && !q.away).sort((a, b) => a.reserve - b.reserve)[0];
      if (p) p.reserve++;
    }
    for (const t of [0, 1]) st.held[t] += A.filter((a) => S(a.id).own === t).length * dt;
  }

  // the HQs: shielded until the enemy holds one of its outer column's anchors (Phex: "goal is to capture
  // the others teams HQ"); then fleets in its ring with no defender take it in hqTakeS
  function hqs(dt) {
    m.hq.forEach((h, i) => {
      const s = st.hq[i], t = h.team, foe = enemy(t);
      const was = s.breached;
      s.breached = A.some((a) => a.ci === homeCol(t) && S(a.id).own === foe);
      if (s.breached !== was) ev({ type: s.breached ? 'hqBreached' : 'hqShielded', team: t, x: h.x, y: h.y });
      if (!s.breached) { s.prog = 0; return; }
      const { fl } = near(h.x, h.y, RIFT.hqR);   // the HQ too: only fleets defend it (choice, as the anchors)
      shoot(s, h.x, h.y, fl[foe], RIFT.hqTurretDps * 2, dt, 'hq');
      if (fl[foe].length && !fl[t].length) {
        const k = Math.min(RIFT.fastest, 1 + RIFT.perFleet * (fl[foe].length - 1));
        s.prog += k / (RIFT.hqTakeS / (st.overtime ? 2 : 1)) * dt;
        if (s.prog >= 1 && !g.over) end('hq', foe);
      } else if (!fl[foe].length) s.prog = Math.max(0, s.prog - RIFT.slide * dt);
    });
  }

  // a beaten mothership comes back at its HQ after backS (choice), with half its hull
  function comeBack() {
    for (const p of g.players) {
      if (!p.defeated) { p.downAt = 0; continue; }
      if (!p.downAt) { p.downAt = g.T + RIFT.backS; continue; }
      if (g.T < p.downAt || g.battles.some((b) => b.ms === p.id)) continue;
      const at = spawn(p.team, p.id);
      Object.assign(p, { defeated: false, lastStand: 'none', hull: RULES.hull / 2, x: at.x, y: at.y, tpTo: null, tpReady: g.T + RIFT.tpCd, downAt: 0 });
      for (const f of p.fleets) if (f.state !== 'home' && !f.battle) { f.state = 'move'; f.order = { kind: 'home' }; f.path = null; }
      ctx.dockAll(p);
      ev({ type: 'msBack', pid: p.id, team: p.team, x: p.x, y: p.y });
    }
  }

  const count = (t) => A.filter((a) => S(a.id).own === t).length;
  function end(why, winner) {
    const rank = [0, 1].map((t) => ({ team: t, points: g.teamPoints(t), anchors: count(t), held: Math.round(st.held[t]), alive: true }))
      .sort((a, b) => (a.team === winner ? -1 : b.team === winner ? 1 : 0));
    g.over = { why, winner, rank };
    ev({ type: 'over', ...g.over });
  }
  // the clock: more anchors wins; a tie, two minutes more at double speed; still a tie, the anchor-seconds
  function clock() {
    if (g.over || g.T < g.gameS) return;
    const a = count(0), b = count(1);
    if (a !== b) return end('time', a > b ? 0 : 1);
    if (!st.overtime) { st.overtime = true; g.gameS += RIFT.overtimeS; ev({ type: 'overtime', s: RIFT.overtimeS }); return; }
    end('held', st.held[0] >= st.held[1] ? 0 : 1);
  }

  // a start spot in the team's HQ section, away from the HQ and the others
  function spawn(team, pid) {
    const h = m.hq[team];
    let best = null;
    for (let k = 0; k < 300; k++) {
      const x = h.x + (g.rand() - 0.5) * (m.hqLen - 500), y = (g.rand() - 0.5) * (m.W - 700);
      if (Math.hypot(x - h.x, y - h.y) < RIFT.hqR + 250) continue;
      const gap = Math.min(Infinity, ...g.players.filter((p) => p.id !== pid).map((p) => Math.hypot(p.x - x, p.y - y)));
      if (gap > 320) return { x, y };
      if (!best || gap > best.gap) best = { x, y, gap };
    }
    return best ?? { x: h.x, y: h.y + RIFT.hqR + 300 };
  }

  // ---------- teleport ----------
  // only into your HQ section or the ring of an anchor your team holds (Phex: "motherships can teleport
  // at those"), not a contested one
  function tpWhy(p, x, y) {
    if (!inBand(x, y, 200)) return txt('too close to the edge');
    if (inHq(p.team, x, y, 150)) return null;
    const a = A.find((q) => Math.hypot(q.x - x, q.y - y) < RIFT.ringR);
    if (!a || S(a.id).own !== p.team) return txt('only to your HQ or an anchor your team holds');
    if (S(a.id).contested) return txt('that anchor is contested');
    return null;
  }
  // how long it takes: along the lanes (Phex: "crossing lanes counts as full length back to the last
  // crossing and forth"), through the rift's section half as long again, to a cut off anchor too
  function tpTime(p, x, y, len) {
    const way = len ?? Math.hypot(x - p.x, y - p.y) * 1.25;
    let s = RIFT.tpBase + RIFT.tpPerK * way / 1000;
    const inRift = (q) => q > m.colX[1] && q < m.colX[3];   // the rift's section: between the mid columns
    if (Math.sign(p.x) !== Math.sign(x) || inRift(p.x) || inRift(x)) s *= RIFT.tpRift;
    const a = A.find((q) => Math.hypot(q.x - x, q.y - y) < RIFT.ringR);
    if (a && cut(a.id)) s *= RIFT.tpCut;
    return Math.min(RIFT.tpMax * (a && cut(a.id) ? RIFT.tpCut : 1), s);
  }

  return {
    map: m, st, RIFT, inBand, inHq, canStart, cut, level, live, spawn, tpWhy, tpTime, count,
    anchor: (id) => ({ ...A[id], ...S(id), level: level(id), cut: cut(id) }),
    joined: (t) => new Set(conn[t]),
    // a point inside the band (orders to a spot outside it are pulled in)
    clamp: (x, y) => ({ x: Math.max(-half + 120, Math.min(half - 120, x)), y: Math.max(-m.W / 2 + 120, Math.min(m.W / 2 - 120, y)) }),
    off: (x, y) => !inBand(x, y, 20),
    tick(dt) { anchors(dt); hqs(dt); comeBack(); clock(); },
    save: () => JSON.parse(JSON.stringify(st)),
    load: (s) => { Object.assign(st, JSON.parse(JSON.stringify(s))); connect(); },
  };
}
