// Last Man Standing: the buttons' icons, made of dots (Phex: "can you design
// some pointella style buttons in general? those simple icons dont fit";
// Phex picked look B, "Constellation", from the mock canvas).
//
// Every icon is a shape drawn into a small mask and read back as dots: bigger
// dots along the shape's edge with a light running round them, and a soft
// sprinkle inside so the shape reads at a glance. Dots instead of lines.
//
//   dotIcon(button, 'teleport')  puts a <canvas class="di"> in the button (its
//                                text glyph goes), sets data-icon; again with
//                                another key just changes the icon, with the
//                                same key does nothing (fine to call every frame)
//   SHAPES                       the icons: key -> { name, col, draw, moves }
//
// One loop draws every icon on the page at 15 frames a second, and skips the
// ones that are hidden. A disabled or .used button draws its icon dim.
import { BRAND } from '../../ui/brand.js';

const TAU = Math.PI * 2;
const B = BRAND.color;
const C = { dot: B.dot, soft: B['dot-soft'], mute: B['ink-muted'], rose: B['mood-rose'], coral: B['mood-coral'], amber: B['mood-amber'],
  mint: B['mood-mint'], sky: B['mood-sky'], peri: B['mood-peri'], lilac: B['mood-lilac'] };
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---------- the shapes, on a 100 x 100 box, white on clear; t in seconds for the ones that move ----------
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const ring = (g, x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const arrowHead = (g, x, y, a, s) => { poly(g, [[x + Math.cos(a) * s, y + Math.sin(a) * s], [x + Math.cos(a + 2.4) * s, y + Math.sin(a + 2.4) * s], [x + Math.cos(a - 2.4) * s, y + Math.sin(a - 2.4) * s]]); g.fill(); };
const hexagon = (g, r, turn = -Math.PI / 2) => poly(g, [...Array(6)].map((_, i) => [50 + Math.cos(i * TAU / 6 + turn) * r, 50 + Math.sin(i * TAU / 6 + turn) * r]));

export const SHAPES = {
  galaxy: { name: 'Galaxy', col: C.lilac, moves: true, draw(g, t) {   // four spiral arms round a bright middle (the chill galaxy)
    g.lineWidth = 8; g.lineCap = 'round';
    for (let k = 0; k < 4; k++) { g.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, a = k * TAU / 4 + u * 2.6 + t * .4, r = 6 + u * 36; const x = 50 + Math.cos(a) * r, y = 50 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.beginPath(); g.arc(50, 50, 10, 0, TAU); g.fill(); } },
  system: { name: 'Star system', col: C.amber, moves: true, draw(g, t) {   // a sun, a tilted orbit and its planet (back from the galaxy)
    g.lineWidth = 6; g.beginPath(); g.ellipse(50, 50, 40, 16, -0.35, 0, TAU); g.stroke();
    g.beginPath(); g.arc(50, 50, 15, 0, TAU); g.fill();
    const a = t * 1.3, x = 50 + Math.cos(a) * 40 * Math.cos(-0.35) - Math.sin(a) * 16 * Math.sin(-0.35), y = 50 + Math.cos(a) * 40 * Math.sin(-0.35) + Math.sin(a) * 16 * Math.cos(-0.35);
    g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); } },
  teleport: { name: 'Teleport', col: C.sky, moves: true, draw(g, t) {   // a spiral that turns
    g.lineWidth = 9; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= 80; i++) { const k = i / 80, a = k * TAU * 2.1 - t * 2.2, r = 6 + k * 34; const x = 50 + Math.cos(a) * r, y = 50 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke(); } },
  build: { name: 'Build', col: C.amber, draw(g) {   // a hammer over a dot of a structure
    g.save(); g.translate(50, 50); g.rotate(-0.7); g.fillRect(-6, -10, 12, 50); g.fillRect(-24, -30, 48, 20); g.restore();
    g.beginPath(); g.arc(24, 78, 12, 0, TAU); g.fill(); } },
  shield: { name: 'Shield', col: C.sky, draw(g) {
    poly(g, [[50, 10], [84, 22], [80, 58], [50, 90], [20, 58], [16, 22]]); g.fill();
    g.globalCompositeOperation = 'destination-out'; poly(g, [[50, 24], [71, 31], [68, 55], [50, 75], [32, 55], [29, 31]]); g.fill();
    g.globalCompositeOperation = 'source-over'; g.fillRect(45, 34, 10, 30); g.fillRect(35, 44, 30, 10); } },
  breaker: { name: 'Shieldbreaker', col: C.coral, moves: true, draw(g, t) {   // a shield bursting in two
    const o = 3 + Math.max(0, Math.sin(t * 2)) * 6;
    g.save(); g.translate(-o, 0); poly(g, [[50, 10], [44, 30], [54, 44], [42, 60], [50, 90], [20, 58], [16, 22]]); g.fill(); g.restore();
    g.save(); g.translate(o, 0); poly(g, [[50, 10], [84, 22], [80, 58], [50, 90], [58, 62], [46, 44], [56, 30]]); g.fill(); g.restore(); } },
  fortify: { name: 'Fortify', col: C.mint, draw(g) {
    hexagon(g, 40); g.fill(); g.globalCompositeOperation = 'destination-out'; hexagon(g, 28); g.fill(); g.globalCompositeOperation = 'source-over'; hexagon(g, 16); g.fill(); } },
  double: { name: '2x points', col: C.amber, draw(g) {
    g.font = '900 74px Bungee, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2', 64, 54);
    g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, 36); g.lineTo(34, 58); g.moveTo(34, 36); g.lineTo(14, 58); g.stroke(); } },
  help: { name: 'Ask for help', col: C.rose, moves: true, draw(g, t) {   // a horn sending out waves
    poly(g, [[16, 40], [30, 40], [62, 20], [62, 80], [30, 60], [16, 60]]); g.fill(); g.fillRect(28, 60, 10, 18);
    g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < 2; i++) { const r = 10 + ((t * 18 + i * 12) % 24); g.globalAlpha = 1 - (r - 10) / 24; g.beginPath(); g.arc(62, 50, r, -0.7, 0.7); g.stroke(); }
    g.globalAlpha = 1; } },
  whole: { name: 'Whole map', col: C.soft, draw(g) {
    ring(g, 50, 50, 36, 7);
    g.lineWidth = 5; g.beginPath(); g.ellipse(50, 50, 16, 36, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(14, 50); g.lineTo(86, 50); g.stroke(); } },
  me: { name: 'You', col: C.dot, draw(g) {   // a head and shoulders
    g.beginPath(); g.arc(50, 34, 18, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(50, 84, 32, 24, 0, Math.PI, TAU); g.fill(); } },
  station: { name: 'My station', col: C.dot, moves: true, draw(g, t) {   // your mothership, its moon going round
    g.beginPath(); g.arc(50, 50, 18, 0, TAU); g.fill();
    g.lineWidth = 5; g.beginPath(); g.ellipse(50, 50, 38, 14, -0.4, 0, TAU); g.stroke();
    const a = t * 1.6, x = 50 + Math.cos(a) * 38, y = 50 + Math.sin(a) * 14, c = Math.cos(-0.4), s = Math.sin(-0.4);
    g.beginPath(); g.arc(50 + (x - 50) * c - (y - 50) * s, 50 + (x - 50) * s + (y - 50) * c, 7, 0, TAU); g.fill(); } },
  target: { name: 'Last ask', col: C.amber, moves: true, draw(g, t) {
    const p = 1 + Math.sin(t * 3) * 0.06; ring(g, 50, 50, 36 * p, 7); ring(g, 50, 50, 21 * p, 7);
    g.beginPath(); g.arc(50, 50, 7, 0, TAU); g.fill(); } },
  full: { name: 'Fullscreen', col: C.soft, moves: true, draw(g, t) {
    const o = 4 + Math.sin(t * 2) * 3; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = 50 + sx * (30 + o), y = 50 + sy * (30 + o); g.beginPath(); g.moveTo(x - sx * 18, y); g.lineTo(x, y); g.lineTo(x, y - sy * 18); g.stroke(); } } },
  all: { name: 'All fleets', col: C.dot, draw(g) {
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; g.beginPath(); g.arc(50 + Math.cos(a) * 28, 50 + Math.sin(a) * 28, 11, 0, TAU); g.fill(); }
    g.beginPath(); g.arc(50, 50, 7, 0, TAU); g.fill(); } },
  boost: { name: 'Speed up', col: C.amber, draw(g) { poly(g, [[58, 8], [22, 56], [46, 56], [38, 92], [78, 40], [54, 40], [64, 8]]); g.fill(); } },
  home: { name: 'Home', col: C.mint, draw(g) {
    poly(g, [[50, 12], [88, 46], [76, 46], [76, 86], [24, 86], [24, 46], [12, 46]]); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.fillRect(42, 60, 16, 26); g.globalCompositeOperation = 'source-over'; } },
  retreat: { name: 'Retreat', col: C.lilac, draw(g) {
    g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.arc(52, 56, 28, Math.PI + 0.35, 0.35, false); g.stroke();
    arrowHead(g, 24, 58, Math.PI / 2 + 0.1, 18); } },
  send: { name: 'Send', col: C.dot, moves: true, draw(g, t) {   // an arrow flying up and right
    const o = Math.sin(t * 3) * 4;
    g.save(); g.translate(o, -o); poly(g, [[86, 14], [70, 70], [54, 54], [36, 86], [28, 78], [46, 46], [30, 30]]); g.fill(); g.restore(); } },
  group: { name: 'In the group', col: C.dot, draw(g) {
    g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(18, 52); g.lineTo(40, 74); g.lineTo(82, 28); g.stroke(); } },
  ungroup: { name: 'Not in the group', col: C.mute, draw(g) { ring(g, 50, 50, 30, 9); } },
  // the structures you build (the build ring, Phex picked C: "spawn ring, show preview, select on the ring")
  'st-station': { name: 'Station', col: C.sky, draw(g) { ring(g, 50, 50, 34, 9); g.beginPath(); g.arc(50, 50, 12, 0, TAU); g.fill();
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; g.save(); g.translate(50, 50); g.rotate(a); g.fillRect(10, -4, 24, 8); g.restore(); } } },
  'st-solar': { name: 'Solar array', col: C.amber, draw(g) { g.fillRect(8, 34, 32, 32); g.fillRect(60, 34, 32, 32); g.fillRect(38, 46, 24, 8); g.beginPath(); g.arc(50, 50, 10, 0, TAU); g.fill(); } },
  'st-reactor': { name: 'Gas reactor', col: C.coral, moves: true, draw(g, t) { g.lineWidth = 7;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(50, 50, 40, 14, k * Math.PI / 3 + t * 0.4, 0, TAU); g.stroke(); }
    g.beginPath(); g.arc(50, 50, 10, 0, TAU); g.fill(); } },
  'st-turret': { name: 'Turret', col: C.rose, draw(g) { g.beginPath(); g.arc(50, 70, 26, Math.PI, 0); g.fill(); g.fillRect(20, 70, 60, 12);
    g.save(); g.translate(50, 58); g.rotate(-Math.PI / 4); g.fillRect(-6, -48, 12, 44); g.restore(); } },
  'st-drill': { name: 'Drill', col: C.amber, draw(g) { g.fillRect(22, 10, 56, 14); poly(g, [[30, 28], [70, 28], [50, 92]]); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 5; g.beginPath(); g.moveTo(36, 44); g.lineTo(64, 38); g.moveTo(40, 62); g.lineTo(60, 56); g.stroke(); g.globalCompositeOperation = 'source-over'; } },
  'st-portal': { name: 'Warp portal', col: C.lilac, moves: true, draw(g, t) { g.lineWidth = 10; g.beginPath(); g.ellipse(50, 50, 40, 26, 0, 0, TAU); g.stroke();
    for (let k = 0; k < 3; k++) { const a = t * 1.6 + k * TAU / 3; g.beginPath(); g.arc(50 + Math.cos(a) * 18, 50 + Math.sin(a) * 10, 5, 0, TAU); g.fill(); } } },
  'st-shipyard': { name: 'Shipyard', col: C.mint, draw(g) { g.fillRect(10, 24, 80, 10); g.fillRect(10, 66, 80, 10); g.fillRect(10, 24, 10, 52);
    poly(g, [[34, 50], [80, 38], [72, 50], [80, 62]]); g.fill(); } },
  // the veil anchor (galaxy walls): a mast with a pennant over a ring of three feet
  'st-anchor': { name: 'Veil anchor', col: C.sky, draw(g) { g.fillRect(45, 12, 10, 66); poly(g, [[55, 14], [88, 26], [55, 38]]); g.fill();
    ring(g, 50, 80, 30, 8); } },
  // the core's ancient structures (ancients.js)
  'st-gateway': { name: 'Ancient gate', col: C.lilac, draw(g) { ring(g, 50, 50, 36, 10); g.fillRect(28, 20, 10, 60); g.fillRect(62, 20, 10, 60); g.fillRect(20, 16, 60, 10); } },
  'st-forge': { name: 'Ancient forge', col: C.rose ?? C.coral, draw(g) { poly(g, [[14, 56], [86, 56], [74, 74], [26, 74]]); g.fill(); g.fillRect(40, 74, 20, 14); poly(g, [[30, 52], [50, 18], [70, 52]]); g.fill(); } },
  'st-beacon': { name: 'Ancient beacon', col: C.amber, draw(g) { g.fillRect(44, 40, 12, 50); poly(g, [[30, 90], [70, 90], [56, 76], [44, 76]]); g.fill(); g.beginPath(); g.arc(50, 28, 12, 0, TAU); g.fill(); ring(g, 50, 28, 26, 5); } },
  'st-bastion': { name: 'Ancient bastion', col: C.mint, draw(g) { g.beginPath(); g.arc(50, 64, 34, Math.PI, 0); g.fill(); g.fillRect(16, 64, 68, 14); g.fillRect(46, 12, 8, 22); g.fillRect(24, 22, 8, 18); g.fillRect(68, 22, 8, 18); } },
  // the galaxy's side board (galaxy-view.js): what a system holds, as pictures (Phex: "lots of text and no serious info with visuals")
  monster: { name: 'Monsters', col: C.coral, draw(g) {   // a horned round head
    g.beginPath(); g.arc(50, 56, 32, 0, TAU); g.fill(); poly(g, [[26, 34], [16, 8], [42, 26]]); g.fill(); poly(g, [[74, 34], [84, 8], [58, 26]]); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(38, 52, 7, 0, TAU); g.fill(); g.beginPath(); g.arc(62, 52, 7, 0, TAU); g.fill();
    poly(g, [[32, 68], [68, 68], [62, 78], [56, 71], [50, 78], [44, 71], [38, 78]]); g.fill(); g.globalCompositeOperation = 'source-over'; } },
  pirates: { name: 'Pirates', col: C.rose, draw(g) {   // a skull over crossed bones
    g.save(); g.translate(50, 70); for (const a of [0.62, -0.62]) { g.save(); g.rotate(a); g.fillRect(-40, -5, 80, 10); g.restore(); } g.restore();
    g.beginPath(); g.arc(50, 38, 26, 0, TAU); g.fill(); g.fillRect(37, 50, 26, 18);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(40, 38, 7, 0, TAU); g.fill(); g.beginPath(); g.arc(60, 38, 7, 0, TAU); g.fill();
    g.fillRect(45, 58, 3, 10); g.fillRect(52, 58, 3, 10); g.globalCompositeOperation = 'source-over'; } },
  gate: { name: 'Gate in a wall', col: C.sky, draw(g) {   // a ring round a system with a gap: the gate
    g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(50, 50, 34, -Math.PI / 2 + 0.6, Math.PI * 1.5 - 0.6); g.stroke();
    g.beginPath(); g.arc(50, 50, 10, 0, TAU); g.fill(); } },
  // over a structure that can't be built: not allowed (here, or no room left), or wait (every convoy is out)
  nope: { name: 'Not allowed', col: C.coral, draw(g) { ring(g, 50, 50, 36, 12); g.save(); g.translate(50, 50); g.rotate(-Math.PI / 4); g.fillRect(-40, -6, 80, 12); g.restore(); } },
  wait: { name: 'Wait', col: C.amber, draw(g) { poly(g, [[22, 10], [78, 10], [50, 50]]); g.fill(); poly(g, [[50, 50], [78, 90], [22, 90]]); g.fill(); g.fillRect(16, 6, 68, 8); g.fillRect(16, 86, 68, 8); } },
  photo: { name: 'Take a photo', col: C.sky, draw(g) { poly(g, [[12, 30], [34, 30], [40, 18], [60, 18], [66, 30], [88, 30], [88, 82], [12, 82]]); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(50, 56, 19, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(50, 56, 10, 0, TAU); g.fill(); } },
  pick: { name: 'A picture from the phone', col: C.lilac, draw(g) { g.lineWidth = 8; g.strokeRect(12, 18, 76, 64);
    poly(g, [[16, 78], [40, 48], [56, 66], [66, 56], [84, 78]]); g.fill(); g.beginPath(); g.arc(68, 36, 8, 0, TAU); g.fill(); } },
  nopic: { name: 'No picture', col: C.mute, draw(g) { g.lineWidth = 8; g.strokeRect(12, 18, 76, 64);
    g.save(); g.translate(50, 50); g.rotate(-Math.PI / 4); g.fillRect(-46, -5, 92, 10); g.restore(); } },
  share: { name: 'Share the link', col: C.mint, draw(g) { for (const [x, y] of [[26, 50], [72, 24], [72, 76]]) { g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); }
    for (let i = 1; i < 4; i++) for (const ty of [24, 76]) { const u = i / 4; g.beginPath(); g.arc(26 + (72 - 26) * u, 50 + (ty - 50) * u, 3.5, 0, TAU); g.fill(); } } },
  menu: { name: 'Menu', col: C.soft, draw(g) { for (const y of [22, 46, 70]) g.fillRect(16, y, 68, 10); } },
  close: { name: 'Close', col: C.mute, draw(g) {
    g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, 26); g.lineTo(74, 74); g.moveTo(74, 26); g.lineTo(26, 74); g.stroke(); } },
  // the counters at the top (Phex picked B, gauge rings)
  ships: { name: 'Ships in reserve', col: C.soft, draw(g) { poly(g, [[34, 14], [58, 62], [34, 50], [10, 62]]); g.fill(); poly(g, [[66, 38], [90, 86], [66, 74], [42, 86]]); g.fill(); } },
  treasure: { name: 'Treasures', col: C.amber, draw(g) {
    poly(g, [...Array(10)].map((_, i) => { const a = i * TAU / 10 - Math.PI / 2, r = i % 2 ? 18 : 44; return [50 + Math.cos(a) * r, 52 + Math.sin(a) * r]; })); g.fill(); } },
  ore: { name: 'Ore', col: C.amber, draw(g) { poly(g, [[44, 10], [84, 30], [88, 70], [56, 90], [16, 76], [12, 36]]); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 6; g.beginPath(); g.moveTo(44, 10); g.lineTo(50, 50); g.lineTo(88, 70); g.moveTo(50, 50); g.lineTo(16, 76); g.stroke(); g.globalCompositeOperation = 'source-over'; } },
  ice: { name: 'Ice', col: C.sky, draw(g) { g.lineWidth = 10; g.lineCap = 'round'; g.beginPath();
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.moveTo(50 - Math.cos(a) * 40, 50 - Math.sin(a) * 40); g.lineTo(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40); }
    g.stroke(); g.beginPath(); g.arc(50, 50, 12, 0, TAU); g.fill(); } },
  gas: { name: 'Gas', col: C.lilac, moves: true, draw(g, t) {
    for (const [x, y, r, k] of [[34, 56, 22, 0], [58, 44, 24, 1], [66, 66, 18, 2], [44, 72, 16, 3]]) { g.beginPath(); g.arc(x + Math.sin(t * 0.8 + k) * 3, y + Math.cos(t * 0.7 + k) * 3, r, 0, TAU); g.fill(); } } },
  energy: { name: 'Energy', col: C.coral, draw(g) { poly(g, [[60, 6], [22, 56], [48, 56], [38, 94], [80, 40], [54, 40]]); g.fill(); } },
  crystal: { name: 'Crystal', col: C.mint, draw(g) { poly(g, [[50, 6], [80, 34], [50, 94], [20, 34]]); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 5; g.beginPath(); g.moveTo(20, 34); g.lineTo(80, 34); g.moveTo(50, 6); g.lineTo(50, 94); g.stroke(); g.globalCompositeOperation = 'source-over'; } },
  antimatter: { name: 'Antimatter', col: C.rose, moves: true, draw(g, t) { g.beginPath(); g.arc(50, 50, 12, 0, TAU); g.fill();
    g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.save(); g.translate(50, 50); g.rotate(k * Math.PI / 3 + t * 0.6); g.beginPath(); g.ellipse(0, 0, 40, 14, 0, 0, TAU); g.stroke(); g.restore(); } } },
  dart: { name: 'Darts', col: C.mint, draw(g) { poly(g, [[50, 10], [82, 86], [50, 68], [18, 86]]); g.fill(); } },
  lance: { name: 'Lances', col: C.coral, draw(g) { poly(g, [[50, 6], [64, 60], [50, 94], [36, 60]]); g.fill(); g.fillRect(26, 58, 48, 8); } },
  ward: { name: 'Wards', col: C.lilac, draw(g) {
    hexagon(g, 38, 0); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(50, 50, 22, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
    g.beginPath(); g.arc(50, 50, 10, 0, TAU); g.fill(); } },
};

// ---------- a shape read back as dots ----------
const MASK = 64, CELL = 5;
let mk = null, mg = null;
const still = new Map();   // key -> dots, for the shapes that don't move
function dotsOf(key, t) {
  const shape = SHAPES[key];
  if (!shape.moves && still.has(key)) return still.get(key);
  if (!mk) { mk = document.createElement('canvas'); mk.width = mk.height = MASK; mg = mk.getContext('2d', { willReadFrequently: true }); }
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, MASK, MASK);
  mg.setTransform(MASK / 100, 0, 0, MASK / 100, 0, 0);
  mg.fillStyle = mg.strokeStyle = '#fff'; mg.globalAlpha = 1; mg.globalCompositeOperation = 'source-over';
  shape.draw(mg, t);
  const d = mg.getImageData(0, 0, MASK, MASK).data, a = (i, j) => d[(j * MASK + i) * 4 + 3] / 255;
  const edge = [], inside = [], taken = new Set();
  for (let j = 1; j < MASK - 1; j++) for (let i = 1; i < MASK - 1; i++) {
    if (a(i, j) < 0.5) continue;
    if (a(i - 1, j) >= 0.5 && a(i + 1, j) >= 0.5 && a(i, j - 1) >= 0.5 && a(i, j + 1) >= 0.5) continue;
    const k = `${Math.floor(i / CELL)},${Math.floor(j / CELL)}`;
    if (taken.has(k)) continue;
    taken.add(k); edge.push([i / MASK - 0.5, j / MASK - 0.5]);
  }
  for (let j = 2; j < MASK; j += CELL) for (let i = 2; i < MASK; i += CELL) if (a(i, j) >= 0.6) inside.push([i / MASK - 0.5, j / MASK - 0.5]);
  const out = { edge, inside };
  if (!shape.moves) still.set(key, out);
  return out;
}

// draw one icon filling a w x w box at (x, y) = its middle; dim for a button that can't be used now
export function drawIcon(g, key, x, y, w, t, dim = false) {
  const shape = SHAPES[key];
  if (!shape) return;
  const col = hex(shape.col), { edge, inside } = dotsOf(key, t), R = w / 1.5;
  for (const [u, v] of inside) { g.fillStyle = rgba(col, dim ? 0.08 : 0.22); g.beginPath(); g.arc(x + u * w, y + v * w, R * 0.03, 0, TAU); g.fill(); }
  const glowR = R * 0.13;
  for (const [u, v] of edge) {
    const run = Math.pow(Math.max(0, Math.sin(Math.atan2(v, u) - t * 2.5)), 12);   // the light running round
    const a = dim ? 0.3 : 0.68 + 0.32 * run, px = x + u * w, py = y + v * w;
    if (!dim) {
      const gr = g.createRadialGradient(px, py, 0, px, py, glowR); gr.addColorStop(0, rgba(col, 0.35 * a)); gr.addColorStop(1, rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(px, py, glowR, 0, TAU); g.fill();
    }
    g.fillStyle = rgba(mix(col, [255, 255, 255], run * 0.7), a); g.beginPath(); g.arc(px, py, R * (0.06 + 0.025 * run), 0, TAU); g.fill();
  }
}

// ---------- icons on buttons ----------
// Only icons on screen are drawn each tick (Phex: "chat open slows down extreme": every line of an
// open chat had a 🎯 icon, eighty of them redrawn with a layout read each, 17 -> 96 ms a frame).
// An IntersectionObserver keeps `seen`: hidden ones and ones scrolled out of a list stay still.
const live = new Set(), seen = new Set();
const watch = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => {
  const t = now();
  for (const e of es) { if (e.isIntersecting) { seen.add(e.target); draw(e.target, t); } else seen.delete(e.target); }
}) : null;
export function dotIcon(el, key) {
  if (!SHAPES[key]) throw new Error(`no dot icon "${key}"`);
  let cv = el.querySelector(':scope > canvas.di');
  if (cv && el.dataset.icon === key && cv.dataset.icon === key && live.has(cv)) return cv;   // the same icon: nothing to do (cheap every frame)
  if (!cv) {
    for (const n of [...el.childNodes]) if (n.nodeType === 3 && n.textContent.trim()) n.remove();   // the old text glyph goes
    cv = document.createElement('canvas'); cv.className = 'di'; cv.setAttribute('aria-hidden', 'true');
    el.prepend(cv);
  }
  el.dataset.icon = key; cv.dataset.icon = key;
  if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.title || SHAPES[key].name);
  if (!live.has(cv)) { live.add(cv); if (watch) watch.observe(cv); else seen.add(cv); }
  start();
  draw(cv, now());
  return cv;
}
// a sign drawn over el's icon, or none: dotSign(el, 'nope' | 'wait' | null). Cheap when nothing changes.
export function dotSign(el, sign) {
  const cv = el.querySelector(':scope > canvas.di'); if (!cv) return;
  const v = sign || '';
  if ((cv.dataset.sign || '') === v) return;
  if (v) cv.dataset.sign = v; else delete cv.dataset.sign;
  el.dataset.sign = v;
  draw(cv, now());
}
const now = () => performance.now() / 1000;
function draw(cv, t) {
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return false;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const b = cv.parentElement, sign = cv.dataset.sign, dim = !!(b && (b.disabled || b.classList.contains('used'))) || sign === 'nope';
  drawIcon(g, cv.dataset.icon, w / 2, h / 2, Math.min(w, h), t, dim);
  // a sign over the icon, in the same canvas (Phex: "the forbidden signs are flickering. guess icons need to be
  // rendered joined"): a second canvas shown and hidden on its own missed frames
  if (sign && SHAPES[sign]) drawIcon(g, sign, w / 2, h / 2, Math.min(w, h) * 1.08, t);
  return true;
}
let raf = 0, last = 0;
function start() { if (!raf) raf = requestAnimationFrame(tick); }
function tick(ms) {
  raf = 0;
  if (ms - last >= 66) {          // 15 a second is plenty for a light going round
    last = ms;
    const t = ms / 1000;
    for (const cv of live) if (!cv.isConnected) { live.delete(cv); seen.delete(cv); watch?.unobserve(cv); }
    if (!document.hidden) for (const cv of seen) draw(cv, t);
  }
  if (live.size) start();
}
export const __icons = { live, seen, dotsOf };
