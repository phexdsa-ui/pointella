// Last Man Standing: fleets flying in formation (docs/lms/flags.md, "Together"). Phex: "Own formation flight - just for yourself so your
// fleets don't scatter. Enable/Disable and as move order on the ring", and for a rally: "fly at same speed. any 2nd attack command on the
// same target or a move / attack on another will let that player break formation and fly at full speed".
// The rules' part, no page in here.
//
// A formation has a middle that flies to the target round the rocks at the slowest fleet's speed; every fleet flies to its place beside it.
// The middle waits a little for who is behind. Near the target it lets go: each fleet does what it was sent for, still at that speed (f.pace).
//
//   FORMS.start({ fleets, to, team, by, rally })   fleets that have their order already
//   FORMS.leave(f)      out of it, at its own speed again
//   FORMS.steer(f)      where to fly instead of its target, or null
//   FORMS.tick(dt)  save()  load(list)             g.forms: [{ id, by, team, rally, to, x, y, hx, hy, v, wait, path, repath, at: [[fid, forward, side]] }]
//   places(types, n)    the wedge: the places of one player's fleets; group(k): where the k-th player's wedge stands
export const FORM = Object.freeze({ step: 128, let: 560, patience: 12, kinds: ['point', 'ms', 'fleet', 'battle', 'monster', 'pirate', 'portal', 'deposit', 'bonus'] });

const FIVE = { ward: [[0.95, 0]], lance: [[0, -0.85], [0, 0.85]], dart: [[-0.95, -1.6], [-0.95, 1.6]] };   // the Ward in front, Lances behind it, Darts on the wings
const REST = [[-0.95, 0], [-1.9, -0.85], [-1.9, 0.85], [-1.9, 0], [0, 0]];
export function places(types) {
  const used = {}, rest = [...REST];
  return types.map((k) => { const i = (used[k] = (used[k] ?? -1) + 1); return FIVE[k]?.[i] ?? rest.shift(); });
}
// players side by side in a wedge of wedges: one in front, then two, three, ...
export function group(k) {
  let row = 0, first = 0; while (k >= first + row + 1) { first += row + 1; row++; }
  return [-row * 3.4, (k - first - row / 2) * 4.6];
}
export const spot = (c, [f, l]) => ({ x: c.x + (c.hx * f - c.hy * l) * FORM.step, y: c.y + (c.hy * f + c.hx * l) * FORM.step });

export function installForms(g, { newId, targetOf, clamp }) {
  g.forms = [];
  const of = (f) => (f.form == null ? null : g.forms.find((q) => q.id === f.form) ?? null);
  const flies = (f) => f && f.ships > 0 && f.state === 'move' && !f.battle && !(f.retreat > 0);
  const members = (q) => q.at.map(([id]) => g.F(id)).filter((f) => f && f.form === q.id);
  function letGo(q) {   // they have arrived: on at the same speed, to a spot of the map each to its own place
    for (const [id, a, b] of q.at) { const f = g.F(id); if (f?.form !== q.id) continue; f.form = null; f.path = null; f.repath = 0;
      if (q.to.kind === 'point' && f.order?.kind === 'point') { const c = clamp(q.to.x, q.to.y), p = spot({ ...c, hx: q.hx, hy: q.hy }, [a, b]); Object.assign(f.order, clamp(p.x, p.y)); } }
    g.forms.splice(g.forms.indexOf(q), 1);
  }
  const F = {
    of,
    start({ fleets, to, team, by, rally = null, at = null }) {
      const t = targetOf(fleets[0]); if (!t || fleets.length < 2) return null;
      const n = fleets.length, x = at?.x ?? fleets.reduce((k, f) => k + f.x, 0) / n, y = at?.y ?? fleets.reduce((k, f) => k + f.y, 0) / n, l = Math.hypot(t.x - x, t.y - y);
      const v = Math.min(...fleets.map((f) => g.speedOf({ ...f, pace: null }))), who = [...new Set(fleets.map((f) => f.owner))], put = new Map();
      who.forEach((pid, k) => { const mine = fleets.filter((f) => f.owner === pid), [gx, gy] = who.length > 1 ? group(k) : [0, 0]; places(mine.map((f) => f.type)).forEach(([a, b], i) => put.set(mine[i].id, [a + gx, b + gy])); });
      const q = { id: newId(), by, team, rally, to: { ...to }, x, y, hx: l ? (t.x - x) / l : 1, hy: l ? (t.y - y) / l : 0, v, wait: 0, path: null, repath: 0, at: fleets.map((f) => [f.id, ...put.get(f.id)]) };
      for (const f of fleets) { F.leave(f); f.form = q.id; f.pace = v; f.path = null; f.repath = 0; }
      g.forms.push(q);
      return q;
    },
    leave(f) { if (f.form == null && f.pace == null) return false; f.form = null; f.pace = null; return true; },
    steer(f) { const q = of(f), at = q?.at.find(([id]) => id === f.id); return at ? spot(q, [at[1], at[2]]) : null; },
    // seconds until the middle is there
    eta(f) { const q = of(f), t = q && targetOf(f); if (!t) return null; let len = 0, ax = q.x, ay = q.y; for (const w of [...(q.path ?? []).slice(0, -1), t]) { len += Math.hypot(w.x - ax, w.y - ay); ax = w.x; ay = w.y; } return len / q.v; },
    tick(dt) {
      for (const f of g.fleets) if (f.pace != null && f.form == null && f.state !== 'move') f.pace = null;   // arrived
      for (const q of [...g.forms]) {
        for (const f of members(q)) if (!flies(f)) F.leave(f);
        const all = members(q), t = all.length && targetOf(all[0]);
        if (all.length < 2 && !q.rally || !t) { letGo(q); continue; }
        const d = Math.hypot(t.x - q.x, t.y - q.y);
        if (d < (q.to.kind === 'point' ? 30 : FORM.let)) { letGo(q); continue; }
        // who is behind: the middle slows down for them, but not for ever
        const late = Math.max(...all.map((f) => { const s = F.steer(f); return Math.hypot(s.x - f.x, s.y - f.y); }));
        let k = Math.max(0.15, Math.min(1, 1 - (late - 30) / 200));
        if (k < 0.5) { q.wait += dt; if (q.wait > FORM.patience) k = 1; } else if (q.wait <= FORM.patience) q.wait = 0;
        q.repath -= dt;
        if (!q.path?.length || q.repath <= 0) {
          const np = g.findPath(q.x, q.y, t.x, t.y); if (np) q.path = np.map((w) => ({ x: w.x, y: w.y })); else if (!q.path?.length) q.path = [{ x: t.x, y: t.y }];
          q.repath = np ? 1.5 : 0.1;
        }
        while (q.path.length > 1 && Math.hypot(q.path[0].x - q.x, q.path[0].y - q.y) < 30) q.path.shift();
        const w = q.path.length > 1 ? q.path[0] : t, dx = w.x - q.x, dy = w.y - q.y, l = Math.hypot(dx, dy) || 1;
        const s = Math.min(l, q.v * k * (all.every((f) => g.T < f.boostUntil) ? g.boostX : 1) * dt);
        q.x += dx / l * s; q.y += dy / l * s;
        const turn = Math.min(1, dt * 1.2); q.hx += (dx / l - q.hx) * turn; q.hy += (dy / l - q.hy) * turn;   // the wedge turns slowly, so nobody whips round
        const h = Math.hypot(q.hx, q.hy) || 1; q.hx /= h; q.hy /= h;
      }
    },
    save: () => g.forms.map((q) => ({ ...q, to: { ...q.to }, path: q.path && q.path.map((w) => ({ ...w })), at: q.at.map((a) => [...a]) })),
    load(list) { g.forms = (list ?? []).map((q) => ({ ...q, to: { ...q.to }, path: q.path && q.path.map((w) => ({ ...w })), at: q.at.map((a) => [...a]) })); },
  };
  return F;
}
