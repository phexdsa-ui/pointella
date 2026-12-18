// Last Man Standing: the galaxy view (step 1 of the chill galaxy, docs/lms/galaxy.md). A full-screen
// panel over the game: the four arms as dots, the zones' walls as rings of dots, lanes as rows of
// dots, your home lit in your team's colour. Drag to look round, pinch or wheel to zoom, tap a system
// for its card; Visit starts that system as a chill world of your own (offline, step 1).
//
//   const gv = createGalaxyView(host, gal, { team, onVisit, onClose })
//   gv.open(id?)  gv.close()  gv.pick(id)  gv.at(id) -> [x, y] on screen  gv.isOpen  gv.cam

import { BRAND } from '../../ui/brand.js';
import { BARRIERS, ZONES, STARS, LAYOUTS, SPECIALS, armAngle, ARMS } from './galaxy.js';
import { TEAMS } from './rules.js';

const C = BRAND.color, TAU = Math.PI * 2;
// the stars keep their own colours (game world, not UI)
export const STAR_COLOUR = { yellow: C['mood-amber'], red: C['mood-coral'], blue: C['mood-sky'], twin: C['dot-soft'], pulsar: C['mood-lilac'], hole: C['mood-rose'] };
const WALL_COLOUR = { veil: C['mood-sky'], warden: C['mood-amber'], rift: C['mood-lilac'] };
const ZONE_NAME = Object.fromEntries(ZONES.map((z) => [z.id, z.name]));

export function createGalaxyView(host, gal, { team = 0, onVisit, onClose } = {}) {
  const el = document.createElement('div'); el.id = 'galaxy'; el.hidden = true;
  el.innerHTML = `<canvas></canvas>
    <div class="gTop"><b class="title">Galaxy</b><span class="sub">400 systems · four arms · drag, pinch, tap a system</span><span class="sub ver"></span></div>
    <button class="pt-disc gClose" title="Back to your system" aria-label="Close the galaxy">✕</button>
    <button class="pt-disc gHome" title="Your home system" aria-label="Your home system">⌂</button>
    <div class="gCard pt-panel" hidden><b class="name"></b><span class="what"></span><span class="lanes"></span>
      <div class="row"><button class="pt-btn primary gVisit">Visit</button><button class="pt-btn gRoute">Route</button></div></div>`;
  host.appendChild(el);
  const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), card = el.querySelector('.gCard');
  const home = gal.homes[team] ?? gal.homes[0];
  const cam = { x: 0, y: 0, z: 1 };            // z: share of the shorter side the rim's radius fills / 0.46
  let W = 0, H = 0, dpr = 1, picked = -1, route = null, raf = 0, isOpen = false;
  // dust along the arms, made once (only looks)
  const dust = []; { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { const k = i % ARMS, rr = 0.08 + r() * 0.95, a = armAngle(k, rr) + (r() - 0.5) * 0.5 / Math.max(rr, 0.25); dust.push([Math.cos(a) * rr, Math.sin(a) * rr, r()]); } }
  const scale = () => Math.min(W, H) * 0.46 * cam.z;
  const at = (i) => { const s = gal.systems[i], k = scale(); return [W / 2 + (s.x - cam.x) * k, H / 2 + (s.y - cam.y) * k]; };
  const toG = (x, y) => { const k = scale(); return [cam.x + (x - W / 2) / k, cam.y + (y - H / 2) / k]; };
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = el.clientWidth || innerWidth; H = el.clientHeight || innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  const dot = (x, y, r, c, a = 1) => { cx.globalAlpha = a; cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); };
  // a soft glow per colour, drawn once: 400 gradients a frame made phones stutter
  const glows = {}; const glowOf = (c) => glows[c] ??= (() => { const g = document.createElement('canvas'); g.width = g.height = 64; const x = g.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, c); gr.addColorStop(1, 'transparent'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return g; })();
  function render(now = performance.now()) {
    const t = now / 1000, k = scale(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = 1; cx.fillStyle = C['night-900']; cx.fillRect(0, 0, W, H);
    const ox = W / 2 - cam.x * k, oy = H / 2 - cam.y * k;
    for (const [x, y, s] of dust) dot(ox + x * k, oy + y * k, 0.8 + s * 0.6, s > 0.7 ? '#cfd8ff' : C['dot-soft'], 0.08 + 0.12 * s);
    // the walls between the zones: rings of dots
    for (const b of BARRIERS) { const n = Math.round(90 + b.r * 260); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.02 * (b.r < 0.3 ? -1 : 1); dot(ox + Math.cos(a) * b.r * k, oy + Math.sin(a) * b.r * k, 1.3, WALL_COLOUR[b.id], 0.25 + 0.3 * Math.sin(a * 7 + t) ** 2); } }
    // lanes
    const onRoute = new Set(); if (route) for (let i = 1; i < route.length; i++) onRoute.add(Math.min(route[i - 1], route[i]) * 1000 + Math.max(route[i - 1], route[i]));
    for (const [i, j] of gal.lanes) { const a = gal.systems[i], b = gal.systems[j], ax = ox + a.x * k, ay = oy + a.y * k, bx = ox + b.x * k, by = oy + b.y * k;
      if ((ax < -40 && bx < -40) || (ax > W + 40 && bx > W + 40) || (ay < -40 && by < -40) || (ay > H + 40 && by > H + 40)) continue;
      const lit = onRoute.has(i * 1000 + j), n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (lit ? 6 : 9)));
      for (let q = 1; q < n; q++) dot(ax + (bx - ax) * q / n, ay + (by - ay) * q / n, lit ? 1.7 : 0.9, lit ? C.dot : C['rim-strong'], lit ? 0.9 : 0.4); }
    // systems
    const big = Math.max(1, Math.min(2.4, k / 260));
    for (const s of gal.systems) { const x = ox + s.x * k, y = oy + s.y * k; if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      const c = STAR_COLOUR[s.star], r = (s.heart ? 5 : s.star === 'blue' ? 2.6 : s.star === 'red' ? 1.8 : 2.2) * big;
      cx.globalAlpha = 0.25; cx.drawImage(glowOf(c), x - r * 4, y - r * 4, r * 8, r * 8);
      dot(x, y, r, c, 1); if (s.star === 'twin') dot(x + r * 1.4, y - r * 0.6, r * 0.7, c, 0.9);
      if (s.special) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.6; dot(x + Math.cos(a) * r * 2.4, y + Math.sin(a) * r * 2.4, 0.9, C['mood-amber'], 0.8); }
      if (s.home != null) { const tc = TEAMS[s.home].color; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - t; dot(x + Math.cos(a) * (8 + 2 * big), y + Math.sin(a) * (8 + 2 * big), s.id === home ? 1.8 : 1.2, tc, s.id === home ? 1 : 0.6); } }
      if (s.id === picked) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + t * 1.5; dot(x + Math.cos(a) * (13 + 2 * big), y + Math.sin(a) * (13 + 2 * big), 1.6, C.dot, 1); } }
    cx.globalAlpha = 1; cx.font = `400 ${12}px ${BRAND.font.text}`; cx.textAlign = 'center';
    const [hx, hy] = at(home); cx.fillStyle = TEAMS[team].color; cx.fillText('You', hx, hy - 16 - 2 * big);
    if (picked >= 0) { const [px, py] = at(picked); cx.fillStyle = C.ink; cx.fillText(gal.systems[picked].name, px, py + 24 + 2 * big); }
    if (k > 700) { cx.fillStyle = C['ink-muted']; cx.font = `400 10px ${BRAND.font.text}`; for (const s of gal.systems) { if (s.id === picked) continue; const [x, y] = at(s.id); if (x > 0 && x < W && y > 0 && y < H) cx.fillText(s.name, x, y + 16); } }
  }
  // one loop while open; a resize draws at once, so the cleared canvas never shows (it flickered on phones)
  function draw(now) { render(now); if (isOpen) raf = requestAnimationFrame(draw); }
  function pick(i) {
    picked = i; route = null; if (i < 0) { card.hidden = true; return; }
    const s = gal.systems[i], bits = [STARS[s.star].name, LAYOUTS[s.layout].name.toLowerCase(), ZONE_NAME[s.zone]];
    if (s.special) bits.push(SPECIALS[s.special].name); if (s.heart) bits.splice(0, 3, 'The middle of the galaxy', 'the core'); else if (s.landing) bits.push('landing on the rift');
    card.querySelector('.name').textContent = s.name + (s.id === home ? ' · your home' : s.home != null ? ` · ${TEAMS[s.home].name}'s home` : '');
    card.querySelector('.what').textContent = bits.join(' · ');
    const p = gal.path(home, i); card.querySelector('.lanes').textContent = i === home ? 'You start here.' : `${p.length - 1} lane${p.length === 2 ? '' : 's'} from home · ${gal.near[i].length} lanes out`;
    card.querySelector('.gRoute').hidden = i === home; card.hidden = false;
  }
  // input: drag to pan, pinch or wheel to zoom, tap to pick
  const pts = new Map(); let moved = 0, pinch0 = null;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; } });
  cv.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch0) { const [a, b] = [...pts.values()]; cam.z = Math.max(0.8, Math.min(8, pinch0.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1, pinch0.d))); moved = 99; return; }
    moved += Math.abs(dx) + Math.abs(dy); const k = scale(); cam.x -= dx / k; cam.y -= dy / k; clampCam(); });
  const up = (e) => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (pts.size < 2) pinch0 = null; if (!p || moved > 8) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 24 * 24;
    for (const s of gal.systems) { const [sx, sy] = at(s.id), d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; best = s.id; } } pick(best); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
  cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(), [gx, gy] = toG(e.clientX - r.left, e.clientY - r.top);
    cam.z = Math.max(0.8, Math.min(8, cam.z * Math.exp(-e.deltaY * 0.0015))); const [nx, ny] = toG(e.clientX - r.left, e.clientY - r.top); cam.x += gx - nx; cam.y += gy - ny; clampCam(); }, { passive: false });
  const clampCam = () => { cam.x = Math.max(-1.1, Math.min(1.1, cam.x)); cam.y = Math.max(-1.1, Math.min(1.1, cam.y)); };
  el.querySelector('.gClose').onclick = () => { api.close(); onClose?.(); };
  el.querySelector('.gHome').onclick = () => { const s = gal.systems[home]; cam.x = s.x; cam.y = s.y; cam.z = Math.max(cam.z, 2.5); pick(home); };
  el.querySelector('.gVisit').onclick = () => { if (picked >= 0) onVisit?.(gal.systems[picked]); };
  el.querySelector('.gRoute').onclick = () => { if (picked >= 0) route = gal.path(home, picked); };
  addEventListener('resize', () => { if (isOpen) { size(); render(); } });
  const api = {
    version(t) { el.querySelector('.ver').textContent = t; },
    el, cam, get isOpen() { return isOpen; }, get picked() { return picked; }, get route() { return route; }, home, at, pick,
    open(id = -1) { el.hidden = false; isOpen = true; size(); cancelAnimationFrame(raf); pick(id); draw(); },
    close() { el.hidden = true; isOpen = false; cancelAnimationFrame(raf); },
  };
  return api;
}
