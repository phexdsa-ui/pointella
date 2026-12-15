// The playfield: the ground a game is played on, as a field of Pointella dots.
//
// Every dot has a home, a spring back to it and heat, like the face's dots
// (src/dots): things that happen on the table push it, it lights up and
// settles back, and once every dot is home it sleeps (step() returns false
// and nothing needs drawing). It never pushes anything back: a die, a ball
// or a cow is never moved by it.
//
//   const f = createPlayfield({ x0, y0, x1, y1, spacing, level: 'calm' });
//   f.impact(x, y, power, colour)   a ring runs out (a die lands, a ball hits)
//   f.wake(x, y, vx, vy, r)         dots part round something moving
//   f.trail(x, y, dx, dy, colour)   a swipe's comet trail
//   f.footprint(x, y, r, colour, {ring})  a die at rest: dots under it dim (+ one ring)
//   f.clearPrints()                 the footprints go (a new roll)
//   f.burst(x, y, colour)           a crit: gold rings beat out and the whole field throbs
//                                   warm for CRIT_S seconds
//   f.crack(x, y, colour)           a fumble: cracks to the edges, the whole field throbs red,
//                                   shakes and sinks for FUMBLE_S seconds, then grows back
//   f.touch(x, y) / f.touch(null)   a finger parts the dots while it is down
//   f.stream(ax, ay, bx, by, colour, seconds)  a stream of dots from a to b
//   f.gather(x, y, colour, seconds) the field glows toward a point (the tower's mouth)
//   f.swirl(x, y, colour, seconds)  dots turn round a point and drain (a pocket)
//   f.wipe(dir)                     the dots leave in a sweep and come back
//   f.level = 'off' | 'calm' | 'lively'   lively adds the idle Breathe
//   f.step(dt) -> awake?            then read the dots (see below) or draw2d(g)
//
// Coordinates are the game's own (pixels on a canvas, world x/z on the dice
// table). After step(), for dot i: px[i], py[i] where to draw it, al[i] its
// alpha, lit[i] how hot it is (0..1) and lr/lg/lb[i] its hot colour (0..1).
// Brand: resting dots are night-600 (#1b2647), heat is the face's blue
// unless an event brings its own colour (a die's, a mood's).

export const FIELD_LEVELS = ['off', 'calm', 'lively'];
export const FIELD_BASE = [0x1b / 255, 0x26 / 255, 0x47 / 255];
export const FIELD_BLUE = '#408cff';
export const CRIT_S = 3;     // how long a crit throbs the whole field
export const FUMBLE_S = 3;   // how long a fumble holds the whole field

const rgb = (c) => {
  if (Array.isArray(c)) return c;
  const h = String(c || FIELD_BLUE).replace('#', '');
  const v = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h.slice(0, 6), 16);
  return Number.isFinite(v) ? [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255] : [0.25, 0.55, 1];
};

export function createPlayfield(opts = {}) {
  const rnd = opts.random || Math.random;
  let level = FIELD_LEVELS.includes(opts.level) ? opts.level : 'calm';
  let x0 = 0, y0 = 0, x1 = 1, y1 = 1, sp = 1, n = 0;
  let hx, hy, x, y, vx, vy, heat, hr, hg, hb, fade, fadeT, dim, dimT, sink;
  const out = { px: null, py: null, al: null, lit: null, lr: null, lg: null, lb: null };
  let waves = [], cracks = [], streams = [], gathers = [], swirls = [], trails = 0;
  let dread = null;   // a fumble: the whole field throbs red and sinks
  let glow = null, wipe = null, finger = null, T = 0, awake = true, quietFor = 0;
  const S = () => (level === 'lively' ? 1 : 0.7);
  const cache = { ok: true, key: '', canvas: null };   // draw2d's picture of the resting dots

  // the dots' homes in buckets (cells of 2 spacings), so an effect at a point
  // looks only at the dots round it, not the whole field: a big map has
  // thousands of dots and hundreds of things moving over it
  let cellW = 1, cols = 1, rows = 1, cellStart = new Int32Array(2), cellIds = new Int32Array(0), hits = new Int32Array(0);
  function buildIndex() {
    cellW = sp * 2;
    cols = Math.max(1, Math.ceil((x1 - x0) / cellW) + 1); rows = Math.max(1, Math.ceil((y1 - y0) / cellW) + 1);
    const cellOf = (i) => Math.min(rows - 1, Math.max(0, Math.floor((hy[i] - y0) / cellW))) * cols + Math.min(cols - 1, Math.max(0, Math.floor((hx[i] - x0) / cellW)));
    cellStart = new Int32Array(cols * rows + 1);
    for (let i = 0; i < n; i++) cellStart[cellOf(i) + 1]++;
    for (let c = 0; c < cols * rows; c++) cellStart[c + 1] += cellStart[c];
    const fill = cellStart.slice(0, cols * rows);
    cellIds = new Int32Array(n);
    for (let i = 0; i < n; i++) cellIds[fill[cellOf(i)]++] = i;
    hits = new Int32Array(n);
  }
  // the dots whose home is within r (+ a margin for dots pushed off home) of
  // (cx, cy): fills hits[0..count) and returns count
  const MARGIN = 3;
  function near(cx, cy, r) {
    const R = r + sp * MARGIN;
    const c0 = Math.max(0, Math.floor((cx - R - x0) / cellW)), c1 = Math.min(cols - 1, Math.floor((cx + R - x0) / cellW));
    const r0 = Math.max(0, Math.floor((cy - R - y0) / cellW)), r1 = Math.min(rows - 1, Math.floor((cy + R - y0) / cellW));
    let m = 0;
    for (let rr = r0; rr <= r1; rr++) for (let c = c0; c <= c1; c++) {
      const k = rr * cols + c;
      for (let j = cellStart[k], e = cellStart[k + 1]; j < e; j++) hits[m++] = cellIds[j];
    }
    return m;
  }

  function resize(o) {
    x0 = o.x0; y0 = o.y0; x1 = o.x1; y1 = o.y1;
    sp = o.spacing || Math.sqrt(((x1 - x0) * (y1 - y0)) / (o.count || 1800));
    const row = sp * 0.866, pts = [];
    for (let yy = y0 + row / 2, j = 0; yy < y1; yy += row, j++) {
      for (let xx = x0 + (j % 2 ? sp : sp / 2); xx < x1; xx += sp) pts.push(xx, yy);
    }
    n = pts.length / 2;
    const F = () => new Float32Array(n);
    hx = F(); hy = F(); x = F(); y = F(); vx = F(); vy = F(); heat = F(); hr = F(); hg = F(); hb = F();
    fade = F().fill(1); fadeT = F().fill(1); dim = F().fill(1); dimT = F().fill(1); sink = F().fill(1);
    for (let i = 0; i < n; i++) { hx[i] = x[i] = pts[2 * i]; hy[i] = y[i] = pts[2 * i + 1]; hr[i] = 0.25; hg[i] = 0.55; hb[i] = 1; }
    buildIndex();
    for (const k of Object.keys(out)) out[k] = F();
    out.px.set(hx); out.py.set(hy); out.al.fill(1);
    waves = []; cracks = []; streams = []; gathers = []; swirls = []; glow = null; dread = null; wipe = null;
    awake = true;
  }
  resize({ x0: opts.x0 ?? 0, y0: opts.y0 ?? 0, x1: opts.x1 ?? 1, y1: opts.y1 ?? 1, spacing: opts.spacing, count: opts.count });

  const on = () => level !== 'off';
  const wakeUp = () => { awake = true; quietFor = 0; };
  // heats the dots near (cx, cy) within r, by amount (fading to the edge), in colour c
  function heatAt(cx, cy, r, amount, c) {
    const r2 = r * r, m = near(cx, cy, r);
    for (let j = 0; j < m; j++) {
      const i = hits[j];
      const dx = x[i] - cx, dy = y[i] - cy, q2 = dx * dx + dy * dy;
      if (q2 >= r2) continue;
      const k = (1 - Math.sqrt(q2) / r) * amount;
      if (k <= 0) continue;
      heat[i] = Math.min(1, heat[i] + k);
      hr[i] = c[0]; hg[i] = c[1]; hb[i] = c[2];
    }
  }
  // pushes the dots out from (cx, cy) within r
  function push(cx, cy, r, p) {
    const m = near(cx, cy, r);
    for (let j = 0; j < m; j++) {
      const i = hits[j];
      const dx = x[i] - cx, dy = y[i] - cy, q = Math.hypot(dx, dy);
      if (q >= r || q < 1e-6) continue;
      const k = (1 - q / r) * p / q;
      vx[i] += dx * k; vy[i] += dy * k;
    }
  }

  const f = {
    get n() { return n; },
    get spacing() { return sp; },
    get level() { return level; },
    set level(v) { if (FIELD_LEVELS.includes(v) && v !== level) { level = v; f.reset(); } },
    get awake() { return on() && awake; },
    get busy() { return waves.length + cracks.length + streams.length + gathers.length + swirls.length + (glow ? 1 : 0) + (dread ? 1 : 0) + (wipe ? 1 : 0) + (finger ? 1 : 0); },
    get box() { return { x0, y0, x1, y1 }; },
    get homeX() { return hx; },
    get homeY() { return hy; },
    out,
    resize(o) { resize(o); },
    // everything home, no effects (a new game, a level change)
    reset() {
      waves = []; cracks = []; streams = []; gathers = []; swirls = []; glow = null; dread = null; wipe = null; finger = null;
      for (let i = 0; i < n; i++) { x[i] = hx[i]; y[i] = hy[i]; vx[i] = vy[i] = heat[i] = 0; fade[i] = fadeT[i] = dim[i] = dimT[i] = sink[i] = 1; }
      wakeUp();
    },
    impact(cx, cy, power = 0.5, colour) {
      if (!on()) return;
      const p = Math.max(0, Math.min(1, power)) * S();
      if (p < 0.03) return;
      waves.push({ x: cx, y: cy, t: 0, p, c: rgb(colour), v: sp * 11, life: 1.4, w: sp * 0.9 });
      push(cx, cy, sp * 3.2, sp * 7 * p);
      wakeUp();
    },
    wake(cx, cy, mvx, mvy, r) {
      if (!on()) return;
      const s = Math.hypot(mvx, mvy);
      if (s < 1e-3) return;
      const R = (r || sp * 2) * 1.3, k0 = Math.min(1, s / (sp * 20)) * S(), m = near(cx, cy, R);
      for (let j = 0; j < m; j++) {
        const i = hits[j];
        const dx = x[i] - cx, dy = y[i] - cy, q = Math.hypot(dx, dy);
        if (q >= R || q < 1e-6) continue;
        const k = (1 - q / R) * k0;
        vx[i] += dx / q * k * sp * 1.6; vy[i] += dy / q * k * sp * 1.6;
        heat[i] = Math.min(1, heat[i] + k * 0.12); hr[i] = 0.56; hg[i] = 0.73; hb[i] = 1;
      }
      wakeUp();
    },
    trail(cx, cy, dx = 0, dy = 0, colour = '#4fd1ff') {
      if (!on()) return;
      const c = rgb(colour), l = Math.hypot(dx, dy) || 1;
      heatAt(cx, cy, sp * 2, 0.35 * S(), c);
      const m = near(cx, cy, sp * 2);
      for (let j = 0; j < m; j++) {
        const i = hits[j];
        const ex = x[i] - cx, ey = y[i] - cy, q = Math.hypot(ex, ey);
        if (q >= sp * 2) continue;
        const k = (1 - q / (sp * 2)) * S();
        vx[i] += dx / l * k * sp * 0.6; vy[i] += dy / l * k * sp * 0.6;
      }
      trails++;
      wakeUp();
    },
    footprint(cx, cy, r, colour, { ring = true } = {}) {
      if (!on()) return;
      const m = near(cx, cy, r);
      for (let j = 0; j < m; j++) { const i = hits[j]; if (Math.hypot(hx[i] - cx, hy[i] - cy) < r) dimT[i] = 0.25; }
      if (ring) waves.push({ x: cx, y: cy, t: 0, p: 0.35 * S(), c: rgb(colour), v: sp * 4.5, life: 1.1, w: sp * 0.7, from: r * 0.9 });
      wakeUp();
    },
    clearPrints() {
      for (let i = 0; i < n; i++) dimT[i] = 1;
      wakeUp();
    },
    burst(cx, cy, colour = '#ffd166') {
      if (!on()) return;
      // Phex: a crit "got to keep pulsing": gold rings beat out over the whole
      // table and the field throbs warm for CRIT_S seconds, like the fumble's length
      const c = rgb(colour);
      glow = { x: cx, y: cy, c, t: 0, life: CRIT_S };
      waves.push({ x: cx, y: cy, t: 0, p: 1, c, v: sp * 17, life: 1.6, w: sp * 1.1 });
      for (let k = 1; k <= 3; k++) waves.push({ x: cx, y: cy, t: -k * 0.12, p: 0.6, c, v: sp * (11 + k * 2), life: 1.4, w: sp * 0.8 });
      for (let k = 1; k * 0.5 < CRIT_S - 0.6; k++) waves.push({ x: cx, y: cy, t: -k * 0.5, p: 0.9 - k * 0.06, c, v: sp * 16, life: 1.5, w: sp * 1.1 });
      push(cx, cy, sp * 12, sp * 8);
      wakeUp();
    },
    crack(cx, cy, colour = '#ff6b6b') {
      if (!on()) return;
      // Phex: "way too little intense. got to hit the whole board for some time":
      // cracks run to the table's edges, the whole field throbs red and sinks,
      // a quake shakes every dot, and it all comes back after about 3 s
      const c = rgb(colour), list = [], reach = Math.hypot(x1 - x0, y1 - y0);
      for (let k = 0; k < 9; k++) list.push({ a: k / 9 * Math.PI * 2 + rnd() * 0.5, l: 0, max: reach * (0.7 + rnd() * 0.3), w: rnd() * 9 });
      cracks.push({ x: cx, y: cy, c, t: 0, list });
      dread = { c, t: 0, life: FUMBLE_S };
      waves.push({ x: cx, y: cy, t: 0, p: 1, c, v: sp * 22, life: 1.6, w: sp * 1.2 });
      waves.push({ x: cx, y: cy, t: -0.35, p: 0.8, c, v: sp * 18, life: 1.5, w: sp * 1.0 });
      for (let i = 0; i < n; i++) { const a = rnd() * 6.2832, k = sp * (6 + rnd() * 8); vx[i] += Math.cos(a) * k; vy[i] += Math.sin(a) * k; }
      push(cx, cy, reach, sp * 10);
      wakeUp();
    },
    touch(cx, cy) {
      if (cx == null || !on()) { finger = null; if (on()) wakeUp(); return; }
      finger = { x: cx, y: cy };
      wakeUp();
    },
    stream(ax, ay, bx, by, colour = '#ff7b54', seconds = 0.6) {
      if (!on()) return;
      streams.push({ ax, ay, bx, by, c: rgb(colour), t: 0, life: Math.max(0.1, seconds) });
      wakeUp();
    },
    gather(cx, cy, colour = FIELD_BLUE, seconds = 0.5) {
      if (!on()) return;
      const R = sp * 9;
      gathers.push({ x: cx, y: cy, c: rgb(colour), t: 0, life: Math.max(0.15, seconds), R });
      // rings running in toward the point
      waves.push({ x: cx, y: cy, t: 0, p: 0.55 * S(), c: rgb(colour), v: -R / seconds, life: seconds, w: sp * 0.9, from: R });
      wakeUp();
    },
    swirl(cx, cy, colour = '#ff4fa3', seconds = 1) {
      if (!on()) return;
      swirls.push({ x: cx, y: cy, c: rgb(colour), t: 0, life: seconds, R: sp * 7 });
      wakeUp();
    },
    wipe(dir = 1) {
      if (!on()) return;
      wipe = { t: 0, dir: dir < 0 ? -1 : 1, moved: new Uint8Array(n) };
      wakeUp();
    },

    // One frame. Returns true while anything moves or glows (draw it then).
    step(dt) {
      if (!on()) return false;
      dt = Math.max(0, Math.min(0.05, dt || 0));
      T += dt;
      const breathe = level === 'lively';
      if (!awake && !breathe) return false;
      const s = S(), W = x1 - x0 || 1;
      for (const w of waves) w.t += dt;
      waves = waves.filter((w) => w.t < w.life);
      if (glow && (glow.t += dt) > glow.life) glow = null;
      for (const c of cracks) {
        c.t += dt;
        if (c.t > FUMBLE_S - 0.6) continue;   // the cracks stay lit, then let go
        for (const L of c.list) {
          L.l = Math.min(L.max, L.l + dt * sp * 60);
          for (let i = 0; i < n; i++) {
            const dx = hx[i] - c.x, dy = hy[i] - c.y, q = Math.hypot(dx, dy);
            if (q > L.l || q < sp * 1.3) continue;
            let da = Math.atan2(dy, dx) - L.a + Math.sin(q / sp * 0.65 + L.w) * 0.18;
            da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) * q;
            if (da < sp * 0.4) { heat[i] = 1; hr[i] = c.c[0]; hg[i] = c.c[1]; hb[i] = c.c[2]; sink[i] = Math.min(sink[i], 0.6); }
            else if (da < sp * 1.1) sink[i] = Math.min(sink[i], 0.12);
          }
        }
      }
      cracks = cracks.filter((c) => c.t < FUMBLE_S);
      if (dread) {
        dread.t += dt;
        // a second jolt, as if the table were hit again
        if (dread.t - dt < 0.45 && dread.t >= 0.45) for (let i = 0; i < n; i++) { const a = rnd() * 6.2832, k = sp * 5; vx[i] += Math.cos(a) * k; vy[i] += Math.sin(a) * k; }
        if (dread.t < FUMBLE_S - 0.8) for (let i = 0; i < n; i++) sink[i] = Math.min(sink[i], 0.6);
        if (dread.t > dread.life) dread = null;
      }
      for (const st of streams) {
        st.t += dt;
        const u = Math.min(1, st.t / st.life), px = st.ax + (st.bx - st.ax) * u, py = st.ay + (st.by - st.ay) * u;
        heatAt(px, py, sp * 1.7, 0.5 * s, st.c);
      }
      streams = streams.filter((st) => st.t < st.life);
      for (const g of gathers) {
        g.t += dt;
        const u = Math.min(1, g.t / g.life);
        heatAt(g.x, g.y, g.R * (1 - 0.6 * u), 0.08 * s, g.c);
        const m = near(g.x, g.y, g.R);
        for (let j = 0; j < m; j++) {
          const i = hits[j];
          const dx = g.x - x[i], dy = g.y - y[i], q = Math.hypot(dx, dy);
          if (q >= g.R || q < 1e-6) continue;
          const k = (1 - q / g.R) * sp * 9 * s * dt;
          vx[i] += dx / q * k * 6; vy[i] += dy / q * k * 6;
        }
      }
      gathers = gathers.filter((g) => g.t < g.life);
      for (const w of swirls) {
        w.t += dt;
        const m = near(w.x, w.y, w.R);
        for (let j = 0; j < m; j++) {
          const i = hits[j];
          const dx = x[i] - w.x, dy = y[i] - w.y, q = Math.hypot(dx, dy);
          if (q >= w.R || q < sp * 0.3) continue;
          const k = (1 - q / w.R);
          vx[i] += (-dy / q * 20 - dx / q * 6) * k * sp * dt * s;
          vy[i] += (dx / q * 20 - dy / q * 6) * k * sp * dt * s;
          heat[i] = Math.min(1, heat[i] + k * dt * 4); hr[i] = w.c[0]; hg[i] = w.c[1]; hb[i] = w.c[2];
        }
      }
      swirls = swirls.filter((w) => w.t < w.life);
      if (wipe) {
        wipe.t += dt;
        const t = wipe.t;
        for (let i = 0; i < n; i++) {
          const e = wipe.dir > 0 ? (hx[i] - x0) / W : (x1 - hx[i]) / W;
          if (t < 0.75) {
            if (t > e * 0.6) { fadeT[i] = 0; vx[i] += wipe.dir * sp * 30 * dt; heat[i] = Math.max(heat[i], 0.6 * (1 - fade[i])); hr[i] = 0.48; hg[i] = 0.55; hb[i] = 1; }
          } else if (t > 0.75 + e * 0.6) {
            if (!wipe.moved[i]) { wipe.moved[i] = 1; x[i] = hx[i] - wipe.dir * sp * 3; y[i] = hy[i]; vx[i] = vy[i] = 0; }
            fadeT[i] = 1;
          }
        }
        if (t > 1.9) { wipe = null; for (let i = 0; i < n; i++) fadeT[i] = 1; }
      }

      // the springs, and what each dot looks like this frame
      const k = 170, damp = Math.exp(-9 * dt), cool = Math.exp(-2.5 * dt), fr = Math.min(1, dt * 6), rec = dt * 0.5;
      let moving = 0;
      const { px, py, al, lit, lr, lg, lb } = out;
      const FR = sp * 3.4;
      for (let i = 0; i < n; i++) {
        // a finger moves the dots' home out of its way while it is down
        let tx = hx[i], ty = hy[i];
        if (finger) {
          const dx = hx[i] - finger.x, dy = hy[i] - finger.y, q = Math.hypot(dx, dy);
          if (q < FR && q > 1e-6) {
            const e = (1 - q / FR) ** 1.5;
            tx += dx / q * e * sp * 1.1; ty += dy / q * e * sp * 1.1;
            heat[i] = Math.min(1, heat[i] + e * 0.06); hr[i] = 0.70; hg[i] = 0.53; hb[i] = 0.92;
          }
        }
        vx[i] += (tx - x[i]) * k * dt; vy[i] += (ty - y[i]) * k * dt;
        vx[i] *= damp; vy[i] *= damp;
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        let h = heat[i], cr = hr[i], cg = hg[i], cb = hb[i], ox = 0, oy = 0;
        for (const w of waves) {
          if (w.t < 0) continue;
          const r = (w.from || 0) + w.t * w.v;
          if (r < 0) continue;
          const dx = hx[i] - w.x, dy = hy[i] - w.y, q2 = dx * dx + dy * dy;
          // far from the ring: e would be under 0.02 anyway (3 widths out), skip the maths
          const lo = r - 3 * w.w, hi = r + 3 * w.w;
          if (q2 > hi * hi || (lo > 0 && q2 < lo * lo)) continue;
          const q = Math.sqrt(q2) || 1;
          const e = Math.exp(-((q - r) ** 2) / (2 * w.w * w.w)) * w.p * (1 - w.t / w.life);
          if (e < 0.02) continue;
          if (e > h) { h = e; cr = w.c[0]; cg = w.c[1]; cb = w.c[2]; }
          const d = Math.sign(w.v) * e * sp * 0.12;
          ox += dx / q * d; oy += dy / q * d;
        }
        if (dread) {
          const e = Math.max(0, 1 - dread.t / dread.life) * (0.45 + 0.25 * Math.sin(dread.t * 10 - (hx[i] + hy[i]) / sp * 0.15));
          if (e > h) { h = e; cr = dread.c[0]; cg = dread.c[1]; cb = dread.c[2]; }
        }
        if (glow) {
          const q = Math.hypot(hx[i] - glow.x, hy[i] - glow.y);
          const e = Math.min(1, (glow.life - glow.t) / 0.8) * (0.4 + 0.25 * Math.sin(glow.t * 12.6 - q / sp * 0.4)) * Math.max(0.35, 1 - q / (Math.hypot(W, y1 - y0) * 0.9));
          if (e > h) { h = e; cr = glow.c[0]; cg = glow.c[1]; cb = glow.c[2]; }
        }
        if (breathe) {
          const e = 0.35 * Math.max(0, Math.sin(((hx[i] - x0) * 0.6 + (hy[i] - y0)) / sp * 0.16 - T * 0.9)) ** 6;
          if (e > h) { h = e; cr = 0.25; cg = 0.55; cb = 1; }
        }
        fade[i] += (fadeT[i] - fade[i]) * fr;
        dim[i] += (dimT[i] - dim[i]) * fr;
        if (sink[i] < 1) sink[i] = Math.min(1, sink[i] + rec);
        const m = Math.hypot(x[i] - hx[i], y[i] - hy[i]);
        h = Math.max(h, Math.min(1, m / (sp * 0.8)));
        heat[i] *= cool;
        if (heat[i] < 0.004) heat[i] = 0;
        px[i] = x[i] + ox; py[i] = y[i] + oy;
        al[i] = fade[i] * dim[i] * sink[i];
        lit[i] = h; lr[i] = cr; lg[i] = cg; lb[i] = cb;
        if (m > sp * 0.01 || Math.abs(vx[i]) + Math.abs(vy[i]) > sp * 0.02 || h > 0.01 ||
            Math.abs(fade[i] - fadeT[i]) > 0.01 || Math.abs(dim[i] - dimT[i]) > 0.01 || sink[i] < 1) moving++;
      }
      trails = 0;
      if (moving || f.busy) { quietFor = 0; awake = true; }
      else if ((quietFor += dt) > 0.1) {
        awake = false;
        for (let i = 0; i < n; i++) { x[i] = hx[i]; y[i] = hy[i]; vx[i] = vy[i] = 0; px[i] = hx[i]; py[i] = hy[i]; lit[i] = 0; fade[i] = fadeT[i]; dim[i] = dimT[i]; al[i] = fade[i] * dim[i]; }
      }
      return awake || breathe;
    },

    // Draws the field on a 2D canvas (the mini-games). Units: the context's.
    // r: dot radius at rest (default spacing / 10), alpha: resting dots' alpha.
    draw2d(g, { r = sp * 0.1, alpha = 0.55 } = {}) {
      if (!on()) return;
      const { px, py, al, lit, lr, lg, lb } = out, [br, bg, bb] = FIELD_BASE;
      // Resting dots come from a picture made once (per size): a phone then
      // draws one image a frame, plus only the dots that are doing something.
      // A dot that fades or sinks needs the full draw (the picture can't dim).
      const scale = (g.getTransform ? g.getTransform().a : 1) || 1;
      let full = !cache.ok;
      for (let i = 0; i < n && !full; i++) if (al[i] < 0.98) full = true;
      if (!full) {
        const key = [n, r, alpha, scale, x0, y0, x1, y1].join();
        if (cache.key !== key) {
          const cw = Math.ceil((x1 - x0) * scale), ch = Math.ceil((y1 - y0) * scale);
          const c = cache.canvas || (cache.canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch) : Object.assign(document.createElement('canvas')));
          c.width = cw; c.height = ch;
          const cg = c.getContext('2d');
          cg.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
          cg.fillStyle = `rgba(${br * 255 | 0},${bg * 255 | 0},${bb * 255 | 0},${alpha})`;
          cg.beginPath();
          for (let i = 0; i < n; i++) { cg.moveTo(hx[i] + r, hy[i]); cg.arc(hx[i], hy[i], r, 0, 6.2832); }
          cg.fill();
          cache.key = key;
        }
        g.drawImage(cache.canvas, x0, y0, x1 - x0, y1 - y0);
      } else {
        g.fillStyle = `rgba(${br * 255 | 0},${bg * 255 | 0},${bb * 255 | 0},${alpha})`;
        g.beginPath();
        for (let i = 0; i < n; i++) {
          if (lit[i] > 0.02 || al[i] < 0.98) continue;
          g.moveTo(px[i] + r, py[i]); g.arc(px[i], py[i], r, 0, 6.2832);
        }
        g.fill();
      }
      // the rest in buckets of like colour and size: one path each (a phone
      // draws a few dozen paths a frame, not a fill per dot)
      const core = new Map(), glow = new Map();
      for (let i = 0; i < n; i++) {
        const h = lit[i];
        if (h <= 0.02 && al[i] >= 0.98) continue;
        if (al[i] < 0.02) continue;
        const L = Math.min(5, Math.round(h * 5)), A = Math.min(4, Math.round(al[i] * 4));
        const kr = Math.round(lr[i] * 7), kg = Math.round(lg[i] * 7), kb = Math.round(lb[i] * 7);
        const key = ((kr * 8 + kg) * 8 + kb) * 64 + L * 8 + A;
        let list = core.get(key);
        if (!list) core.set(key, (list = []));
        list.push(i);
        if (L >= 2) { let gl = glow.get(key); if (!gl) glow.set(key, (gl = [])); gl.push(i); }
      }
      const paint = (map, halo) => {
        for (const [key, list] of map) {
          const A = (key & 7) / 4, L = ((key >> 3) & 7) / 5, c = key >> 6, cr = (c >> 6) / 7, cg = ((c >> 3) & 7) / 7, cb = (c & 7) / 7;
          const u = Math.min(1, L * 1.4 + (L > 0 ? 0.35 : 0));
          const rad = r * (1 + L * 1.3) * (0.6 + 0.4 * A) * (halo ? 3 : 1);
          if (halo) g.fillStyle = `rgba(${cr * 255 | 0},${cg * 255 | 0},${cb * 255 | 0},${(L - 0.25) * 0.25 * A})`;
          else g.fillStyle = `rgba(${Math.round((br + (cr - br) * u) * 255)},${Math.round((bg + (cg - bg) * u) * 255)},${Math.round((bb + (cb - bb) * u) * 255)},${(alpha + L * (1 - alpha)) * A})`;
          g.beginPath();
          for (const i of list) { g.moveTo(px[i] + rad, py[i]); g.arc(px[i], py[i], rad, 0, 6.2832); }
          g.fill();
        }
      };
      paint(glow, true);
      paint(core, false);
    },
  };
  return f;
}
