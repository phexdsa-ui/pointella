// Round the map: the red edge of an alarm and the lava's, the minimap in the corner, and the speed-up signs on the fleets' tracks.
// A part of the game's page (ui.js): ui is what the page shares with its parts (ui.g the game, ui.ME you, ui.view the map, ...).
import { RULES } from './rules.js';
import { teamColor } from './view.js';
import { BRAND } from '../../ui/brand.js';
import { dotIcons } from '../../ui/icons.js';
import { MONSTER_COLOUR } from './monsters.js';
import { FLAG_COLOUR } from './marks-view.js';
import { drawSystemMini } from './stars.js';
import { countdown, t as words, inLang } from '../../ui/text.js';

export function createMinimap(ui) {
  const { $ } = ui;
  // ---------- the screen's edge: alarm and lava ----------
  // (Phex: "when the own mothership is attacked the screen needs a lighting effect
  // border flashing red", "after the mothership got destroyed a lava border effect
  // stays permanent") A frame of dots round the screen, brightest at the edge:
  // red and flashing while your mothership is under attack, slow molten lava
  // (coral, amber, rose) from the moment it is destroyed to the end of the game.
  const edge = $('edge'), ectx = edge.getContext('2d');
  let alarmA = 0, lavaA = 0;
  const edgeState = () => ({ alarm: alarmA, lava: lavaA });
  function drawEdge(dt, t) {
    const me = ui.g.P(ui.ME);
    const attacked = !!me && ui.g.msUnderAttack(ui.ME), down = !!me && me.defeated;
    alarmA += ((attacked ? 1 : 0) - alarmA) * Math.min(1, dt * 6);
    lavaA += ((down ? 1 : 0) - lavaA) * Math.min(1, dt * 1.5);
    if (alarmA < 0.01) alarmA = 0;
    if (lavaA < 0.01) lavaA = 0;
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (edge.width !== Math.round(W * dpr) || edge.height !== Math.round(H * dpr)) { edge.width = Math.round(W * dpr); edge.height = Math.round(H * dpr); }
    const c = ectx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    if (!alarmA && !lavaA) { edge.hidden = true; return; }
    edge.hidden = false;
    const SP = 9, ROWS = 4;
    // walks the frame: rows of dots from the edge inwards, k = 0 at the edge
    const ring = (fn) => {
      for (let k = 0; k < ROWS; k++) {
        const m = 4 + k * SP;
        for (let x = m; x <= W - m; x += SP) { fn(x, m, k, x / W); fn(x, H - m, k, 2 - x / W); }
        for (let y = m + SP; y <= H - m - SP; y += SP) { fn(m, y, k, 3 + y / H); fn(W - m, y, k, 5 - y / H); }
      }
    };
    if (lavaA) {
      const LAVA = [MC['mood-rose'], MC['mood-coral'], MC['mood-amber']];
      c.shadowBlur = 8; 
      ring((x, y, k, u) => {
        // molten: slow waves along the frame pick the colour and how deep the lava reaches
        const w = Math.sin(u * 9 + t * 0.9) * 0.5 + Math.sin(u * 23 - t * 1.7) * 0.3 + Math.sin(x * 0.05 + y * 0.04 + t * 0.6) * 0.2;
        const reach = 1.6 + w * 1.4;
        if (k > reach) return;
        const col = LAVA[Math.max(0, Math.min(2, Math.round(1 + w * 1.6 - k * 0.3)))];
        const a = lavaA * (1 - k / (reach + 1)) * (0.75 + 0.25 * Math.sin(t * 3 + u * 40));
        c.globalAlpha = Math.max(0, a); c.fillStyle = col; c.shadowColor = col;
        c.beginPath(); c.arc(x, y, 2.6 - k * 0.35 + Math.max(0, w) * 0.8, 0, 7); c.fill();
      });
    }
    if (alarmA) {
      const flash = 0.35 + 0.65 * Math.max(0, Math.sin(t * Math.PI * 2 * 1.4)) ** 2;   // 1.4 flashes a second
      c.shadowBlur = 12; c.shadowColor = MC.bad; c.fillStyle = MC.bad;
      ring((x, y, k) => {
        c.globalAlpha = alarmA * flash * (1 - k / ROWS);
        c.beginPath(); c.arc(x, y, 2.8 - k * 0.45, 0, 7); c.fill();
      });
    }
    c.shadowBlur = 0; c.globalAlpha = 1;
  }

  // ---------- the minimap: the whole round map in a corner ----------
  // (Phex: "i guess we need a minimap") Motherships by team colour (yours blue
  // and bigger, beaten ones hollow), your fleets, battles, the team's last ask
  // and the camera's view as a dotted box. Tap or drag on it to look there.
  const MC = BRAND.color;
  const mini = $('minimap'), mctx = mini.getContext('2d');
  let miniDrag = false;
  function miniSize() {
    // Rift Breach: the front strip is wide (hud.css), the round minimap square
    const css = mini.clientWidth || 112, cssH = mini.clientHeight || css, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (mini.width !== Math.round(css * dpr) || mini.height !== Math.round(cssH * dpr)) { mini.width = Math.round(css * dpr); mini.height = Math.round(cssH * dpr); }
    return { css, cssH, k: mini.width / css };
  }
  // a spot on the minimap (css px from its corner) to a spot on the map
  function miniToWorld(mx, my, G = ui.g, v = ui.view) {
    if (G.rift) { const b = riftBox(G); return v.flip === -1 ? { x: -(mx - b.ox) / b.s, y: (my - b.oy) / b.s } : { x: (mx - b.ox) / b.s, y: (my - b.oy) / b.s }; }
    const { css } = miniSize(), r = css / 2 - 4, s = G.R / r;
    let x = (mx - css / 2) * s, y = (my - css / 2) * s;
    const d = Math.hypot(x, y);
    if (d > G.R) { x *= G.R / d; y *= G.R / d; }
    return { x, y };
  }
  function miniLook(e) {
    const b = mini.getBoundingClientRect(), on = ui.watchView?.isOn ? ui.watchView : null, w = miniToWorld(e.clientX - b.left - mini.clientLeft, e.clientY - b.top - mini.clientTop, on?.watched.g, on?.view);
    if (on) { on.look(w.x, w.y); return; }   // a watched game: its camera, not yours under it
    ui.view.cam.x = w.x; ui.view.cam.y = w.y; ui.clampCam();
  }
  mini.addEventListener('pointerdown', (e) => { e.stopPropagation(); miniDrag = true; mini.setPointerCapture?.(e.pointerId); miniLook(e); });
  mini.addEventListener('pointermove', (e) => { if (miniDrag) miniLook(e); });
  mini.addEventListener('pointerup', () => { miniDrag = false; });
  mini.addEventListener('pointercancel', () => { miniDrag = false; });
  // the enemy teams' shapes on the minimap (yours are round dots)
  const ENEMY_SHAPE = ['tri', 'square', 'diamond', 'hex'];
  function miniShape(c, x, y, r, shape, col) {
    c.globalAlpha = 1; c.fillStyle = col; c.beginPath();
    const n = { tri: 3, square: 4, diamond: 4, hex: 6, star: 8 }[shape] ?? 4, rot = { tri: -Math.PI / 2, square: Math.PI / 4, diamond: 0, hex: 0, star: 0 }[shape] ?? 0;
    for (let i = 0; i < n; i++) {
      const a = rot + i / n * Math.PI * 2, rr = shape === 'star' && i % 2 ? r * 0.45 : shape === 'tri' ? r * 1.2 : r;
      if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }
  // Rift Breach: the front strip, the whole band in the wide box at the top right (docs/lms/rift-breach.md;
  // css px: centre ox, oy, scale s), mirrored for Rose; who holds what in their colours, as on the map
  function riftBox(G = ui.g) {
    const { css, cssH } = miniSize(), m = G.rift.map, s = Math.min((css - 14) / m.L, (cssH - 12) / m.W);
    return { s, ox: css / 2, oy: cssH / 2, css };
  }
  function drawRiftMini(t, G = ui.g, me = ui.ME, v = ui.view) {
    const { k } = miniSize(), c = mctx, m = G.rift.map, b = riftBox(G), F = v.flip ?? 1;
    const X = (x) => (b.ox + F * x * b.s) * k, Y = (y) => (b.oy + y * b.s) * k;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, mini.width, mini.height);
    // the dots go in batches, one path and one fill a colour (it drew 230 fills a frame one by one), after the ground
    const batch = new Map();
    const dot = (x, y, rad, col, a = 1) => { const key = `${col}|${a}`; let l = batch.get(key); if (!l) batch.set(key, (l = [])); l.push(x, y, rad * k); };
    const flush = () => { for (const [key, l] of batch) { const i = key.lastIndexOf('|'); c.globalAlpha = Number(key.slice(i + 1)); c.fillStyle = key.slice(0, i); c.beginPath(); for (let j = 0; j < l.length; j += 3) { c.moveTo(l[j] + l[j + 2], l[j + 1]); c.arc(l[j], l[j + 1], l[j + 2], 0, 7); } c.fill(); } batch.clear(); };
    c.globalAlpha = 0.9; c.fillStyle = MC['night-800']; c.fillRect((b.ox - m.L / 2 * b.s) * k, (b.oy - m.W / 2 * b.s) * k, m.L * b.s * k, m.W * b.s * k);
    for (let i = 0; i <= 40; i++) { const x = -m.L / 2 + i / 40 * m.L; dot(X(x), Y(-m.W / 2), 0.7, MC['rim-strong'], 0.8); dot(X(x), Y(m.W / 2), 0.7, MC['rim-strong'], 0.8); }
    // who holds what: the HQ sections and each held anchor's ground in the holder's colour (rift-view.js TERRITORY)
    c.save(); c.beginPath(); c.rect((b.ox - m.L / 2 * b.s) * k, (b.oy - m.W / 2 * b.s) * k, m.L * b.s * k, m.W * b.s * k); c.clip();
    c.globalCompositeOperation = 'lighter';
    for (const h of m.hq) { c.globalAlpha = 0.45; c.fillStyle = teamColor(h.team); const x0 = X(h.team === 0 ? -m.L / 2 : m.L / 2), x1 = X(h.team === 0 ? -m.L / 2 + m.hqLen : m.L / 2 - m.hqLen); c.fillRect(Math.min(x0, x1), Y(-m.W / 2), Math.abs(x1 - x0), m.W * b.s * k); }
    for (const a of m.anchors) {
      const s0 = G.rift.st.anchors[a.id]; if (s0.own == null) continue;
      const r = 1500 * b.s * k, gr = c.createRadialGradient(X(a.x), Y(a.y), 0, X(a.x), Y(a.y), r), col = teamColor(s0.own);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = G.rift.cut(a.id) ? 0.3 : 0.75; c.fillStyle = gr; c.fillRect(X(a.x) - r, Y(a.y) - r, 2 * r, 2 * r);
    }
    c.restore();
    for (let i = 0; i <= 12; i++) { const y = -m.W / 2 + i / 12 * m.W; dot(X(0), Y(y), 0.8, MC['mood-lilac'], 0.7); }
    // the HQs and the anchors in their holders' colours, bigger with their level
    for (const h of m.hq) miniShape(c, X(h.x), Y(h.y), 3 * k, 'hex', teamColor(h.team));
    for (const a of m.anchors) {
      const s = G.rift.st.anchors[a.id], col = s.own == null ? MC['ink-muted'] : teamColor(s.own);
      dot(X(a.x), Y(a.y), 1.4 + G.rift.level(a.id) * 0.5, col, G.rift.cut(a.id) ? 0.5 : 1);
      if (s.by != null) dot(X(a.x), Y(a.y), 3.2 + Math.sin(t * 6), teamColor(s.by), 0.35);
    }
    const me0 = G.P(me);
    for (const p of G.players) {
      if (p.id === me || p.defeated) continue;
      if (p.team === (me < 0 ? 0 : me0.team)) dot(X(p.x), Y(p.y), 1.1, teamColor(p.team), 0.9);
      else miniShape(c, X(p.x), Y(p.y), 1.6 * k, 'tri', teamColor(p.team));
    }
    for (const f of G.fleets) if (f.owner === me && f.state !== 'home' && f.ships > 0) dot(X(f.x), Y(f.y), 1, MC.dot, 0.9);
    flush();
    if (me >= 0) { c.shadowColor = MC.dot; c.shadowBlur = 6 * k; dot(X(me0.x), Y(me0.y), 2.4, MC.dot, 1); flush(); c.shadowBlur = 0; }
    const a0 = v.toWorld(0, 0), a1 = v.toWorld(v.size.W, v.size.H);
    const x0 = Math.max(Math.min(X(a0.x), X(a1.x)), 0), x1 = Math.min(Math.max(X(a0.x), X(a1.x)), mini.width), y0 = Math.max(Y(a0.y), 0), y1 = Math.min(Y(a1.y), mini.height);
    for (let x = x0; x <= x1; x += 4 * k) { dot(x, y0, 0.6, MC.ink, 0.8); dot(x, y1, 0.6, MC.ink, 0.8); }
    for (let y = y0; y <= y1; y += 4 * k) { dot(x0, y, 0.6, MC.ink, 0.8); dot(x1, y, 0.6, MC.ink, 0.8); }
    flush();
    c.globalAlpha = 1;
  }
  // G, me, v: another game while watching (👁, watch-v.js): its system, its camera, no "you"
  let miniGame = null;   // for the tests: the game the minimap drew last
  function drawMini(t, G = ui.g, me = ui.ME, v = ui.view) {
    const watching = G !== ui.g; miniGame = G;
    if (G.rift) { drawRiftMini(t, G, me, v); return; }   // Rift Breach: the band
    const { css, k } = miniSize(), c = mctx, r = css / 2 - 4, s = r / G.R, o = css / 2;
    const X = (x) => (o + x * s) * k, Y = (y) => (o + y * s) * k;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, mini.width, mini.height);
    const dot = (x, y, rad, col, a = 1) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, rad * k, 0, 7); c.fill(); };
    // the ground and its rim, in dots
    c.globalAlpha = 0.9; c.fillStyle = MC['night-800']; c.beginPath(); c.arc(o * k, o * k, r * k, 0, 7); c.fill();
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2 + t * 0.05; dot((o + Math.cos(a) * r) * k, (o + Math.sin(a) * r) * k, 0.9, MC['rim-strong'], 0.9); }
    drawSystemMini(c, ui.g, X, Y, s, k);   // chill: the sun, the belt and the planets (stars.js)
    // Phex: "does the minimap contain a lot of irrelevant info?" - picked B, "but i would prefer
    // solid colors and symbols for enemies": no rings, no far fights or monsters; your team as
    // round dots, every enemy mothership a solid shape of its team (bigger when near you).
    const ring = (x, y, rr, n, col, a, sz = 0.6) => { for (let i = 0; i < n; i++) { const q = i / n * 6.283; dot(x + Math.cos(q) * rr * k, y + Math.sin(q) * rr * k, sz, col, a); } };
    const me0 = G.P(me), NEAR = Math.max(3000, G.R * 0.25), near = (o) => Math.hypot(o.x - me0.x, o.y - me0.y) < NEAR;
    const ours = (pid) => G.P(pid).team === me0.team;
    // fights your team is in: a red pulse
    for (const b of G.battles) {
      if (!((b.ms != null && ours(b.ms)) || G.fleets.some((f) => f.battle === b.id && ours(f.owner)))) continue;
      ring(X(b.x), Y(b.y), 2.6 + 0.6 * Math.sin(t * 6), 6, MC.bad, 0.9, 0.7);
    }
    // monsters near you: a little star in their colour
    for (const m of G.monsters) if (m.alive && near(m)) miniShape(c, X(m.x), Y(m.y), 2.2 * k, 'star', MONSTER_COLOUR[m.kind]);
    for (const p of G.pirates ?? []) miniShape(c, X(p.x), Y(p.y), 1.8 * k, 'diamond', BRAND.color['mood-rose']);   // pirates, wherever they are
    // motherships: teammates round, enemies a solid shape of their team
    const big = G.players.length > 60;
    for (const p of G.players) {
      if ((p.id === me && !watching) || p.defeated || p.away) continue;
      const col = teamColor(p.team);
      if (ours(p.id)) dot(X(p.x), Y(p.y), big ? 1.3 : 1.8, col, 0.95);
      else miniShape(c, X(p.x), Y(p.y), (near(p) ? 2.6 : big ? 1.5 : 1.9) * k, ENEMY_SHAPE[p.team % ENEMY_SHAPE.length], col);
    }
    // the Aerie Guard's patrols: gold (guard.js)
    for (const q of G.guard?.list ?? []) { ring(X(q.x), Y(q.y), 2.6, 6, BRAND.color['mood-amber'], 0.95, 0.7); dot(X(q.x), Y(q.y), 1.1, MC.ink, 1); }
    // your fleets out on the map
    for (const f of G.fleets) if (f.owner === me && f.state !== 'home' && f.ships > 0) dot(X(f.x), Y(f.y), 1.3, MC.dot, 0.9);
    // the team's last ask
    const team = G.P(me).team, h = [...G.helps].reverse().find((x) => x.team === team);
    if (h) ring(X(h.x), Y(h.y), 4 + Math.sin(t * 4), 8, MC['mood-amber'], 0.9, 0.8);
    // the team's flags: a small ring in their colour (marks.js)
    if (!watching) for (const m of G.marksFor(team)) ring(X(m.x), Y(m.y), 3.2, 6, FLAG_COLOUR[m.kind], 0.95, 0.8);
    // you
    if (!watching) { const you = G.P(me); c.shadowColor = MC.dot; c.shadowBlur = 6 * k; dot(X(you.x), Y(you.y), 3, MC.dot, 1); c.shadowBlur = 0; }
    if (v.lens) {   // in 3D: the piece of the floor the screen shows, narrow in front, wide behind
      const { W, H } = v.size, q = [[0, 0], [W, 0], [W, H], [0, H]].map(([x, y]) => v.toWorld(x, y)).map((p) => [X(p.x), Y(p.y)]);
      q.forEach(([ax, ay], i) => { const [bx, by] = q[(i + 1) % 4], n = Math.min(90, Math.ceil(Math.hypot(bx - ax, by - ay) / (4 * k))); for (let j = 0; j < n; j++) { const x = ax + (bx - ax) * j / n, y = ay + (by - ay) * j / n; if (Math.hypot(x - o * k, y - o * k) < r * k) dot(x, y, 0.7, MC.ink, 0.8); } });
      c.globalAlpha = 1; return;
    }
    // the camera's view, a box of dots
    const a = v.toWorld(0, 0), b = v.toWorld(v.size.W, v.size.H);
    const x0 = Math.max(X(a.x), 0), y0 = Math.max(Y(a.y), 0), x1 = Math.min(X(b.x), mini.width), y1 = Math.min(Y(b.y), mini.height);
    if (x1 - x0 < mini.width * 0.95 || y1 - y0 < mini.height * 0.95) {
      const step = 4 * k;
      for (let x = x0; x <= x1; x += step) { dot(x, y0, 0.7, MC.ink, 0.8); dot(x, y1, 0.7, MC.ink, 0.8); }
      for (let y = y0; y <= y1; y += step) { dot(x0, y, 0.7, MC.ink, 0.8); dot(x1, y, 0.7, MC.ink, 0.8); }
    }
    c.globalAlpha = 1;
  }

  // ---------- ⚡ on the track: speed up and the arrival time, per flying fleet ----------
  // (Phex: "wherever i tap a speed icon with the fleet number is placed on the track
  // close", "arrival time needs to be shown per icon")
  function updateTracks() {
    const box = $('tracks');
    const placed = [];   // fleets flying together: their ⚡ step aside instead of piling up
    for (const f of ui.g.P(ui.ME).fleets) {
      let b = box.querySelector(`.trk[data-fid="${f.id}"]`);
      const show = f.state === 'move' && f.ships > 0 && f.retreat <= 0;
      if (!show) { if (b) b.hidden = true; continue; }
      if (!b) {
        b = document.createElement('button');
        b.className = 'trk';
        b.dataset.fid = f.id;
        b.innerHTML = '<span class="bz" data-ic="boost"></span><b></b><i></i><span class="cd"></span>';
        dotIcons(b);
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        b.addEventListener('click', () => {
          const r = ui.g.boost(ui.ME, f.id);
          ui.hint(r.ok ? words('Fleet {n}: speed up', { n: f.idx + 1 }) : words('Fleet {n}: {why}', { n: f.idx + 1, why: inLang(r.why) }));
        });
        box.append(b);
      }
      b.hidden = false;
      // on the track, a little ahead of the fleet
      const next = f.path?.[0] ?? (f.order?.x != null ? f.order : f);   // a new order gets its path on the next tick
      const fs = ui.view.toScreen(f.x, f.y, 46), ns = ui.view.toScreen(next.x, next.y, 46);
      let dx = ns.x - fs.x, dy = ns.y - fs.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const ahead = Math.min(l, 52);
      let px = fs.x + dx * ahead, py = fs.y + dy * ahead;
      for (let k = 0; k < 5 && placed.some((q) => Math.abs(q.x - px) < 70 && Math.abs(q.y - py) < 32); k++) { px += -dy * 34; py += dx * 34; }
      placed.push({ x: px, y: py });
      b.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
      b.querySelector('b').textContent = f.idx + 1;
      const eta = ui.g.eta(f);
      b.querySelector('i').textContent = eta == null ? '' : eta < 60 ? words('{n}s', { n: Math.ceil(eta) }) : countdown(eta);
      const left = Math.max(0, f.boostReady - ui.g.T) / RULES.boostCd;
      b.querySelector('.cd').style.setProperty('--left', left.toFixed(3));
      b.classList.toggle('on', ui.g.T < f.boostUntil);
      b.classList.toggle('wait', left > 0 && ui.g.T >= f.boostUntil);
    }
  }

  return {
    edgeState, drawEdge, MC, miniToWorld, drawMini, updateTracks, get miniGame() { return miniGame; },
  };
}
