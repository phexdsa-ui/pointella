// Every dot icon in one list: Last Man Standing's, and the start page's and viewers' (group Pages)
// (docs/icons.md; Phex: "some icons are seriously colorless and simple. we need
// a global list of all", "game only. but it needs also icons in texts, tabs, ...
// to be consistant"). Look "Constellation", which Phex picked from the mock canvas.
//
// An icon is two to four parts, each in its own colour. A part is drawn into a
// small mask and read back as dots: bigger dots along its edge with a light
// running round them, a soft sprinkle inside. Later parts cut their dots out of
// earlier ones, so an accent sits in its body.
//
//   dotIcon(button, 'teleport')  puts a <canvas class="di"> in the button (its
//                                text glyph goes), sets data-icon; again with
//                                another key just changes the icon, with the
//                                same key does nothing (fine to call every frame)
//   dotIcons(root)               every <i class="ti" data-ic="ore"> under root
//                                gets its icon: icons inside a line of text
//   ti('ore'), res('ore', 24)    the HTML for an icon in text; a resource as its
//                                icon and number in its colour (Phex: "resources
//                                got a color + icon. that should also match all texts")
//   SHAPES                       the icons: key -> { name, group, use, col, parts, moves, loop }
//                                loop: a moving icon's length in s, after which it looks the same again
//
// One loop draws every icon on the page at 15 frames a second, and skips the
// ones that are hidden. A disabled or .used button draws its icon dim.
import { BRAND } from './brand.js';

const TAU = Math.PI * 2;
const B = BRAND.color;
const COL = { dot: B.dot, soft: B['dot-soft'], ink: B.ink, rose: B['mood-rose'], coral: B['mood-coral'], amber: B['mood-amber'],
  mint: B['mood-mint'], sky: B['mood-sky'], peri: B['mood-peri'], lilac: B['mood-lilac'], bad: B.bad, steel: B['ink-muted'], team: B['mood-mint'] };
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---------- drawing helpers on a 100 x 100 box, white on clear ----------
const D = (g) => ({
  g,
  c(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); },
  o(x, y, r, w = 8) { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); },
  a(x, y, r, a0, a1, w = 8) { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); },
  e(x, y, rx, ry, rot = 0, w = 7) { g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.stroke(); },
  p(pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); },
  l(pts, w = 8) { g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); },
  r(x, y, w, h) { g.fillRect(x, y, w, h); },
  rr(x, y, w, h, rad) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, rad); else g.rect(x, y, w, h); g.fill(); },
  hex(x, y, r, turn = -Math.PI / 2) { this.p([...Array(6)].map((_, i) => [x + Math.cos(i * TAU / 6 + turn) * r, y + Math.sin(i * TAU / 6 + turn) * r])); },
  star(x, y, r1, r2, n = 5, turn = -Math.PI / 2) { this.p([...Array(n * 2)].map((_, i) => { const r = i % 2 ? r2 : r1, a = i * Math.PI / n + turn; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; })); },
  arrow(x, y, a, s) { this.p([[x + Math.cos(a) * s, y + Math.sin(a) * s], [x + Math.cos(a + 2.4) * s, y + Math.sin(a + 2.4) * s], [x + Math.cos(a - 2.4) * s, y + Math.sin(a - 2.4) * s]]); },
});
const I = (group, name, use, parts, o = {}) => ({ group, name, use, parts, col: COL[parts[0][0]], moves: !!o.moves, loop: o.loop ?? 0, was: o.was || '' });
const person = (d, x, y, s) => { d.c(x, y - 14 * s, 10 * s); d.p([[x - 18 * s, y + 22 * s], [x - 14 * s, y + 2 * s], [x, y - 2 * s], [x + 14 * s, y + 2 * s], [x + 18 * s, y + 22 * s]]); };

// ---------- the list (the same as docs/icons.md) ----------
export const SHAPES = {
  // ---- the HUD and moving round ----
  aerie: I('Move round', 'The Aerie', "your team's harbour (docs/lms/mercs.md): the Aerie disc", [['steel', (d) => { d.p([[14, 62], [86, 62], [68, 80], [32, 80]]); d.l([[50, 80], [50, 94]], 9); }], ['lilac', (d) => d.a(50, 60, 30, Math.PI, TAU, 9)], ['amber', (d) => d.l([[50, 30], [50, 8]], 6)], ['rose', (d) => d.p([[53, 6], [78, 14], [53, 23]])], ['mint', (d) => d.c(50, 50, 8)]]),
  galaxy: I('Move round', 'Galaxy', '🌌 in a system', [['lilac', (d, t) => { for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = k * TAU / 4 + u * 2.6 + t * .4, r = 12 + u * 34; pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]); } d.l(pts, 7); } }], ['amber', (d) => d.c(50, 50, 12)], ['ink', (d) => d.c(50, 50, 5)]], { moves: true, loop: TAU / 4 / 0.4 }),
  system: I('Move round', 'Star system', '🌌 on the galaxy map', [['peri', (d) => d.e(50, 50, 42, 16, -0.35, 6)], ['amber', (d) => d.c(50, 50, 16)], ['sky', (d, t) => d.c(50 + Math.cos(t) * 40, 50 + Math.sin(t) * 16 - Math.cos(t) * 14, 8)]], { moves: true, loop: TAU }),
  built: I('Move round', 'Built', '🏗 the built page', [['steel', (d) => { d.l([[18, 88], [18, 16], [84, 16]], 7); d.l([[18, 30], [32, 16]], 5); d.l([[72, 16], [72, 40]], 4); }], ['amber', (d) => { d.r(58, 40, 28, 22); }], ['sky', (d) => { d.r(30, 64, 54, 24); }]], { was: '🏗 emoji' }),
  whole: I('Move round', 'Whole map', 'zoom out to all', [['soft', (d) => { d.l([[12, 32], [12, 12], [32, 12]], 7); d.l([[68, 12], [88, 12], [88, 32]], 7); d.l([[88, 68], [88, 88], [68, 88]], 7); d.l([[32, 88], [12, 88], [12, 68]], 7); }], ['amber', (d) => d.c(50, 50, 12)], ['peri', (d) => d.e(50, 50, 28, 12, 0, 5)]], { was: 'one pale colour' }),
  grid: I('Move round', 'Map grid', 'the galaxy map\'s sectors and borders', [['peri', (d) => { d.p([[50, 6], [90, 28], [90, 72], [50, 94], [10, 72], [10, 28]]); d.g.globalCompositeOperation = 'destination-out'; d.p([[50, 17], [80, 34], [80, 66], [50, 83], [20, 66], [20, 34]]); d.g.globalCompositeOperation = 'source-over'; }], ['soft', (d) => { for (const [x, y] of [[50, 17], [80, 66], [20, 66]]) d.l([[50, 50], [x, y]], 6); }], ['amber', (d) => { d.c(36, 40, 6); d.c(64, 40, 6); d.c(50, 68, 6); }]]),
  me: I('Move round', 'You', 'camera to your mothership', [['dot', (d) => d.c(50, 50, 26)], ['ink', (d) => d.c(42, 42, 8)], ['team', (d) => d.o(50, 50, 40, 6)]]),
  station: I('Move round', 'My station', '🛰', [['dot', (d) => d.c(50, 50, 20)], ['steel', (d, t) => d.e(50, 50, 40, 14, -0.3 + Math.sin(t) * .05, 6)], ['mint', (d, t) => d.c(50 + Math.cos(t * 1.3) * 40, 50 + Math.sin(t * 1.3) * 14, 7)]], { moves: true, loop: TAU * 10, was: '🛰 emoji' }),
  inside: I('Move round', 'Inside', 'your mothership\'s rooms', [['peri', (d) => d.o(50, 50, 43, 6)], ['sky', (d) => { for (const k of [1, 2, 3, 4]) { const a = -TAU / 4 + k * TAU / 5; d.c(50 + Math.cos(a) * 25, 50 + Math.sin(a) * 25, 8); } }], ['amber', (d) => d.c(50, 25, 9)], ['ink', (d) => d.c(50, 50, 6)]]),
  pin: I('Move round', 'Go there', 'the camera to a spot of the map (the Overview\'s keys)', [['sky', (d) => { d.c(50, 36, 30); d.p([[23, 50], [77, 50], [50, 96]]); }], ['ink', (d) => d.c(50, 36, 12)]]),
  place: I('Move round', 'Keep a place', 'the coordinates\' card', [['steel', (d) => d.l([[28, 94], [28, 8]], 8)], ['rose', (d) => d.p([[34, 12], [88, 30], [34, 52]])], ['amber', (d) => d.c(28, 94, 6)]]),
  // flags on the map (docs/lms/flags.md): one shape, each kind its colour
  flag: I('Flags', 'Flag', 'the ring with all kinds', [['steel', (d) => d.l([[24, 95], [24, 8]], 8)], ['soft', (d) => d.p([[32, 10], [90, 22], [78, 38], [90, 56], [32, 56]])], ['ink', (d) => d.c(54, 33, 7)]]),
  'fl-own': I('Flags', 'Mine', 'only you see it', [['steel', (d) => d.l([[24, 95], [24, 8]], 8)], ['mint', (d) => d.p([[32, 10], [90, 22], [78, 38], [90, 56], [32, 56]])], ['ink', (d) => d.c(54, 33, 8)]]),
  'fl-event': I('Flags', 'Event', 'starts at a time', [['steel', (d) => d.l([[24, 95], [24, 8]], 8)], ['amber', (d) => d.p([[32, 10], [90, 22], [78, 38], [90, 56], [32, 56]])], ['ink', (d) => { d.o(56, 34, 12, 5); d.l([[56, 34], [56, 27]], 4); }]]),
  'fl-tp': I('Flags', 'Teleport here', 'a numbered place', [['sky', (d) => { d.a(50, 54, 34, -0.6, 2.2, 8); d.a(50, 54, 34, 2.6, 5.3, 8); }], ['steel', (d) => d.l([[42, 72], [42, 22]], 7)], ['ink', (d) => d.p([[46, 22], [76, 34], [46, 46]])]]),
  'fl-prime': I('Flags', 'Primary target', 'all on this one', [['bad', (d) => d.o(50, 50, 34, 8)], ['amber', (d) => d.star(50, 50, 20, 9, 4)], ['ink', (d) => { d.l([[50, 2], [50, 18]], 6); d.l([[50, 82], [50, 98]], 6); d.l([[2, 50], [18, 50]], 6); d.l([[82, 50], [98, 50]], 6); }]]),
  'fl-rally': I('Flags', 'Rally', 'fleets gather here and attack in one formation', [['steel', (d) => d.l([[22, 94], [22, 6]], 8)], ['lilac', (d) => d.p([[32, 8], [94, 34], [32, 60]])], ['ink', (d) => d.l([[42, 22], [56, 34], [42, 46]], 6)]]),
  partner: I('Flags', 'Partner Wing', 'the Wing you keep pinned', [['amber', (d) => d.star(50, 54, 46, 20)], ['ink', (d) => d.c(50, 54, 9)]]),
  leader: I('Flags', 'Rally leader', 'the badge of who may order a rally\'s attack', [['lilac', (d) => d.p([[50, 4], [90, 24], [84, 66], [50, 96], [16, 66], [10, 24]])], ['amber', (d) => d.star(50, 46, 28, 12, 5)]]),
  'fl-defend': I('Flags', 'Defend', 'hold this', [['dot', (d) => d.p([[50, 8], [86, 22], [82, 60], [50, 92], [18, 60], [14, 22]])], ['ink', (d) => d.l([[36, 48], [48, 60], [68, 36]], 8)]]),
  target: I('Move round', 'Go there', '🎯 a place in chat or a list', [['rose', (d) => { d.o(50, 50, 36, 7); d.o(50, 50, 18, 7); }], ['amber', (d) => d.c(50, 50, 7)], ['ink', (d) => { d.l([[50, 4], [50, 20]], 5); d.l([[50, 80], [50, 96]], 5); d.l([[4, 50], [20, 50]], 5); d.l([[80, 50], [96, 50]], 5); }]], { was: '🎯 emoji' }),
  full: I('Move round', 'Fullscreen', '⛶', [['sky', (d) => { d.l([[14, 36], [14, 14], [36, 14]], 8); d.l([[64, 86], [86, 86], [86, 64]], 8); }], ['soft', (d) => { d.l([[64, 14], [86, 14], [86, 36]], 8); d.l([[36, 86], [14, 86], [14, 64]], 8); }], ['ink', (d) => d.c(50, 50, 6)]], { was: 'one pale colour' }),
  alone: I('Move round', 'On its own', 'a page in a tab of its own', [['soft', (d) => d.l([[44, 20], [16, 20], [16, 84], [80, 84], [80, 56]], 8)], ['sky', (d) => { d.l([[48, 52], [84, 16]], 8); d.l([[60, 14], [86, 14], [86, 40]], 8); }]]),
  all: I('Move round', 'All fleets', 'select every fleet', [['dot', (d) => { d.c(30, 34, 12); d.c(70, 34, 12); d.c(50, 70, 12); }], ['mint', (d) => d.o(50, 50, 42, 5)], ['ink', (d) => { d.c(30, 34, 4); d.c(70, 34, 4); d.c(50, 70, 4); }]]),
  home: I('Move round', 'Home', '⌂ your home', [['mint', (d) => { d.l([[10, 50], [50, 14], [90, 50]], 9); d.l([[22, 44], [22, 86], [78, 86], [78, 44]], 8); }], ['amber', (d) => d.r(42, 58, 16, 28)]], { was: '⌂ glyph' }),
  menu: I('Move round', 'Menu', '☰', [['soft', (d) => { d.l([[18, 28], [82, 28]], 9); d.l([[18, 72], [82, 72]], 9); }], ['dot', (d) => d.l([[18, 50], [82, 50]], 9)], ['amber', (d) => d.c(82, 28, 8)]], { was: 'one pale colour' }),
  close: I('Move round', 'Close', '✕', [['coral', (d) => { d.l([[24, 24], [76, 76]], 10); }], ['rose', (d) => d.l([[76, 24], [24, 76]], 10)], ['ink', (d) => d.c(50, 50, 7)]], { was: 'grey' }),
  back: I('Move round', 'Back', '‹ and ‹ previous', [['soft', (d) => d.l([[62, 16], [30, 50], [62, 84]], 11)], ['dot', (d) => d.c(30, 50, 8)]]),
  next: I('Move round', 'Next', '› open, next', [['soft', (d) => d.l([[38, 16], [70, 50], [38, 84]], 11)], ['dot', (d) => d.c(70, 50, 8)]]),
  more: I('Move round', 'Open the list', '▾ other systems', [['soft', (d) => d.l([[16, 36], [50, 70], [84, 36]], 11)], ['dot', (d) => d.c(50, 70, 8)]]),
  info: I('Move round', 'About it', 'ⓘ the sideboard', [['sky', (d) => d.o(50, 50, 38, 7)], ['ink', (d) => { d.r(44, 42, 12, 32); }], ['amber', (d) => d.c(50, 28, 7)]]),
  search: I('Move round', 'Find', 'find a system', [['soft', (d) => d.o(42, 42, 26, 8)], ['amber', (d) => d.l([[62, 62], [86, 86]], 12)], ['ink', (d) => d.c(34, 34, 6)]]),
  lock: I('Move round', 'Locked', 'the camera of a fight stays yours', [['steel', (d) => d.a(50, 40, 20, -Math.PI, 0, 9)], ['amber', (d) => d.rr(20, 42, 60, 46, 10)], ['ink', (d) => { d.c(50, 60, 7); d.l([[50, 62], [50, 74]], 7); }]]),
  above: I('Move round', 'Flat', 'a fight straight from above', [['steel', (d) => d.l([[14, 14], [86, 14], [86, 86], [14, 86], [14, 14]], 7)], ['sky', (d) => { d.c(36, 38, 8); d.c(34, 64, 8); }], ['rose', (d) => { d.c(66, 34, 8); d.c(68, 60, 8); }]]),
  share: I('Move round', 'Share the link', '🔗', [['mint', (d) => { d.o(30, 64, 16, 8); d.o(70, 36, 16, 8); }], ['sky', (d) => d.l([[38, 56], [62, 44]], 8)]], { was: '🔗 emoji' }),
  // ---- fleet commands ----
  teleport: I('Fleets', 'Teleport', 'jump a fleet', [['sky', (d, t) => { for (let k = 0; k < 3; k++) d.a(50, 50, 16 + k * 12, t * 2 + k, t * 2 + k + 3.6, 6); }], ['ink', (d) => d.c(50, 50, 9)]], { moves: true, loop: TAU / 2 }),
  boost: I('Fleets', 'Speed up', '', [['amber', (d) => { d.p([[20, 20], [52, 50], [20, 80], [32, 50]]); d.p([[52, 20], [84, 50], [52, 80], [64, 50]]); }], ['coral', (d) => d.l([[6, 50], [22, 50]], 6)]]),
  retreat: I('Fleets', 'Retreat', '', [['lilac', (d) => { d.a(56, 54, 28, -Math.PI * .9, Math.PI * .5, 9); }], ['ink', (d) => d.arrow(26, 38, Math.PI * .55, 20)]]),
  send: I('Fleets', 'Send', '', [['dot', (d) => d.p([[12, 50], [88, 16], [66, 88], [52, 58]])], ['ink', (d) => d.p([[52, 58], [88, 16], [44, 52]])]]),
  form: I('Fleets', 'Together', 'fleets flying in formation', [['mint', (d) => d.c(82, 50, 10)], ['dot', (d) => { d.c(54, 30, 9); d.c(54, 70, 9); d.c(26, 12, 9); d.c(26, 88, 9); }], ['soft', (d) => { d.l([[82, 50], [54, 30], [26, 12]], 3); d.l([[82, 50], [54, 70], [26, 88]], 3); }]]),
  away: I('Fleets', 'Break away', 'out of the formation', [['coral', (d) => { d.l([[14, 86], [74, 26]], 9); d.arrow(80, 20, -0.8, 17); }], ['dot', (d) => { d.c(20, 38, 8); d.c(62, 82, 8); }]]),
  group: I('Fleets', 'In the group', '', [['dot', (d) => { d.c(34, 50, 16); d.c(66, 50, 16); }], ['mint', (d) => d.e(50, 50, 44, 30, 0, 6)]]),
  ungroup: I('Fleets', 'Not in the group', '', [['peri', (d) => { d.c(26, 50, 14); d.c(74, 50, 14); }], ['coral', (d) => d.l([[50, 14], [50, 86]], 6)]], { was: 'grey' }),
  shield: I('Fleets', 'Shield', '', [['sky', (d) => d.p([[50, 8], [86, 22], [82, 60], [50, 92], [18, 60], [14, 22]])], ['ink', (d) => d.p([[50, 22], [72, 30], [70, 54], [50, 76]])]]),
  breaker: I('Fleets', 'Shieldbreaker', '', [['sky', (d) => { d.p([[46, 8], [14, 22], [18, 60], [46, 92], [40, 60], [50, 44], [40, 28]]); }], ['coral', (d) => d.p([[56, 8], [86, 22], [82, 60], [56, 92], [62, 62], [52, 44], [62, 28]])], ['amber', (d) => d.c(51, 44, 6)]]),
  fortify: I('Fleets', 'Fortify', '', [['mint', (d) => { d.r(14, 40, 72, 48); d.r(14, 22, 14, 18); d.r(43, 22, 14, 18); d.r(72, 22, 14, 18); }], ['amber', (d) => d.r(42, 60, 16, 28)]]),
  double: I('Fleets', '2x points', '', [['amber', (d) => d.star(50, 50, 42, 18)], ['coral', (d) => d.star(50, 50, 20, 9)]]),
  help: I('Fleets', 'Ask for help', '📣', [['rose', (d) => d.p([[12, 40], [56, 16], [56, 84], [12, 60]])], ['amber', (d, t) => { d.a(56, 50, 20 + Math.sin(t * 4) * 2, -0.7, 0.7, 6); d.a(56, 50, 34 + Math.sin(t * 4) * 2, -0.6, 0.6, 6); }]], { moves: true, loop: TAU / 4, was: '📣 emoji' }),
  attack: I('Fleets', 'Attack', '⚔', [['coral', (d) => { d.l([[16, 16], [80, 80]], 8); }], ['amber', (d) => d.l([[84, 16], [20, 80]], 8)], ['ink', (d) => { d.l([[64, 80], [80, 64]], 6); d.l([[20, 64], [36, 80]], 6); }]], { was: '⚔ emoji' }),
  docked: I('Fleets', 'Docked', 'a fleet at its mothership', [['steel', (d) => { d.l([[14, 44], [14, 86], [86, 86], [86, 44]], 11); }], ['mint', (d) => d.p([[50, 8], [72, 66], [50, 54], [28, 66]])]]),
  joining: I('Fleets', 'Joining', 'on its way into a fight', [['dot', (d) => d.p([[6, 24], [44, 50], [6, 76], [18, 50]])], ['coral', (d) => d.star(70, 50, 28, 12, 6)]]),
  homing: I('Fleets', 'Flying home', 'on its way home', [['mint', (d) => { d.p([[62, 14], [96, 46], [28, 46]]); d.r(40, 46, 44, 38); }], ['dot', (d) => d.p([[4, 48], [32, 66], [4, 84], [12, 66]])]]),
  waiting: I('Fleets', 'Idle', 'a fleet that waits for an order', [['soft', (d) => d.rr(22, 18, 20, 64, 8)], ['dot', (d) => d.rr(58, 18, 20, 64, 8)]]),
  // ---- acting on structures ----
  build: I('Structures', 'Build', '🛠', [['amber', (d) => { d.l([[20, 80], [56, 44]], 12); }], ['steel', (d) => d.a(66, 34, 20, 2.3, 7.5, 9)], ['ink', (d) => d.c(20, 80, 6)]], { was: '🛠 emoji' }),
  map: I('Structures', 'Show on map', 'camera on a structure', [['dot', (d) => { d.o(50, 50, 34, 7); }], ['ink', (d) => d.c(50, 50, 10)], ['sky', (d) => { d.l([[50, 4], [50, 22]], 6); d.l([[50, 78], [50, 96]], 6); d.l([[4, 50], [22, 50]], 6); d.l([[78, 50], [96, 50]], 6); }]]),
  repair: I('Structures', 'Repair', '', [['steel', (d) => { d.l([[18, 82], [54, 46]], 11); d.a(64, 36, 18, 2.4, 7.4, 9); }], ['mint', (d) => { d.r(70, 70, 22, 6); d.r(78, 62, 6, 22); }]]),
  defend: I('Structures', 'Defend', 'send idle fleets', [['dot', (d) => d.p([[50, 8], [86, 22], [82, 60], [50, 92], [18, 60], [14, 22]])], ['mint', (d) => { d.r(44, 28, 12, 44); d.r(30, 42, 40, 12); }]]),
  upgrade: I('Structures', 'Upgrade', '', [['amber', (d) => { d.l([[18, 56], [50, 24], [82, 56]], 10); }], ['coral', (d) => d.l([[18, 84], [50, 52], [82, 84]], 10)], ['ink', (d) => d.c(50, 12, 6)]]),
  takedown: I('Structures', 'Take down', '', [['bad', (d) => { d.p([[24, 30], [76, 30], [70, 90], [30, 90]]); }], ['steel', (d) => { d.r(14, 18, 72, 8); d.r(40, 8, 20, 10); }], ['amber', (d) => d.c(50, 60, 9)]]),
  watch: I('Structures', 'Watch live', '👁 another system', [['sky', (d) => { d.g.beginPath(); d.g.moveTo(6, 50); d.g.quadraticCurveTo(50, 6, 94, 50); d.g.quadraticCurveTo(50, 94, 6, 50); d.g.fill(); }], ['dot', (d) => d.c(50, 50, 18)], ['ink', (d) => d.c(44, 44, 6)]]),
  jump: I('Structures', 'Jump there', 'travel to a system', [['lilac', (d) => d.l([[14, 86], [70, 30]], 9)], ['amber', (d) => d.arrow(74, 26, -Math.PI / 4, 24)], ['sky', (d) => { d.c(20, 70, 5); d.c(30, 82, 4); }]]),
  // ---- resources (the game's resource colours) ----
  ore: I('Resources', 'Ore', '', [['amber', (d) => d.p([[44, 10], [84, 30], [88, 70], [56, 90], [16, 76], [12, 36]])], ['coral', (d) => d.p([[44, 10], [50, 50], [12, 36]])], ['ink', (d) => d.c(60, 40, 6)]]),
  ice: I('Resources', 'Ice', '', [['sky', (d) => { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; d.l([[50 - Math.cos(a) * 40, 50 - Math.sin(a) * 40], [50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40]], 9); } }], ['ink', (d) => d.hex(50, 50, 12)]]),
  gas: I('Resources', 'Gas', '', [['lilac', (d, t) => { d.c(36, 56, 24 + Math.sin(t * 2) * 2); d.c(62, 44, 22 - Math.sin(t * 2) * 2); }], ['peri', (d) => d.c(60, 70, 12)]], { moves: true, loop: TAU / 2 }),
  energy: I('Resources', 'Energy', '⚡', [['coral', (d) => d.p([[58, 6], [22, 56], [46, 56], [38, 94], [80, 40], [54, 40]])], ['amber', (d) => d.p([[58, 6], [46, 40], [54, 40]])]], { was: '⚡ emoji' }),
  crystal: I('Resources', 'Crystal', '', [['mint', (d) => d.p([[50, 6], [78, 36], [50, 94], [22, 36]])], ['ink', (d) => d.p([[50, 6], [50, 94], [22, 36]])]]),
  antimatter: I('Resources', 'Antimatter', '', [['rose', (d, t) => { d.e(50, 50, 40, 14, t, 6); d.e(50, 50, 40, 14, t + 2.1, 6); }], ['ink', (d) => d.c(50, 50, 12)]], { moves: true, loop: TAU / 2 }),
  treasure: I('Resources', 'Treasures', '✦', [['amber', (d) => d.star(50, 50, 42, 14, 4)], ['ink', (d) => d.c(50, 50, 8)]], { was: '✦ glyph' }),
  ships: I('Resources', 'Ships in reserve', '', [['dot', (d) => { d.p([[20, 30], [44, 40], [20, 50]]); d.p([[44, 56], [68, 66], [44, 76]]); }], ['mint', (d) => d.p([[56, 18], [86, 32], [56, 46]])]], { was: 'one pale colour' }),
  // ---- fleet kinds ----
  dart: I('Fleets', 'Darts', '', [['mint', (d) => d.p([[12, 80], [88, 20], [40, 88]])], ['ink', (d) => d.c(76, 30, 6)]]),
  lance: I('Fleets', 'Lances', '', [['coral', (d) => { d.l([[14, 86], [78, 22]], 10); }], ['amber', (d) => d.arrow(82, 18, -Math.PI / 4, 18)]]),
  ward: I('Fleets', 'Wards', '', [['lilac', (d) => d.hex(50, 50, 38)], ['sky', (d) => d.hex(50, 50, 18)]]),
  // ---- the structures (kind colours) ----
  'st-station': I('Structures', 'Station', '', [['sky', (d) => d.hex(50, 50, 24)], ['steel', (d) => d.e(50, 50, 44, 14, -0.2, 6)], ['team', (d) => d.c(50, 10, 7)]]),
  'st-solar': I('Structures', 'Solar array', '', [['sky', (d) => { d.r(6, 34, 34, 32); d.r(60, 34, 34, 32); }], ['amber', (d) => d.c(50, 50, 12)], ['steel', (d) => d.r(40, 48, 20, 4)]]),
  'st-reactor': I('Structures', 'Gas reactor', '', [['steel', (d) => d.e(50, 54, 40, 16, 0, 9)], ['coral', (d) => d.c(50, 54, 12)], ['lilac', (d) => { d.c(14, 82, 8); d.c(86, 82, 8); }]]),
  'st-turret': I('Structures', 'Turret', '', [['steel', (d) => { d.p([[20, 88], [80, 88], [70, 64], [30, 64]]); d.r(36, 46, 28, 20); }], ['rose', (d) => { d.l([[56, 52], [88, 22]], 6); d.l([[62, 58], [94, 28]], 6); }], ['amber', (d) => d.c(92, 20, 5)]]),
  'st-drill': I('Structures', 'Drill', '', [['steel', (d) => { d.l([[26, 70], [50, 8], [74, 70]], 6); d.l([[34, 48], [66, 48]], 4); }], ['amber', (d) => d.p([[42, 70], [58, 70], [50, 96]])], ['coral', (d) => d.c(50, 8, 6)]]),
  'st-portal': I('Structures', 'Warp portal', '', [['lilac', (d) => d.e(50, 50, 38, 42, 0, 10)], ['ink', (d, t) => d.a(50, 50, 18, t * 3, t * 3 + 4, 6)]], { moves: true, loop: TAU / 3 }),
  'st-shipyard': I('Structures', 'Shipyard', '', [['steel', (d) => { d.l([[10, 88], [10, 14], [90, 14], [90, 88]], 6); }], ['mint', (d) => d.p([[24, 58], [70, 46], [80, 58], [70, 70]])], ['amber', (d) => d.c(50, 30, 6)]]),
  'st-anchor': I('Structures', 'Veil anchor', '', [['steel', (d) => d.l([[34, 92], [50, 10], [66, 92]], 6)], ['sky', (d) => { d.e(50, 50, 30, 8, 0, 5); d.e(50, 72, 38, 9, 0, 5); }], ['ink', (d) => d.c(50, 10, 8)]]),
  'st-gateway': I('Structures', 'Ancient gate', '', [['team', (d) => d.a(50, 50, 38, -Math.PI / 2, Math.PI * .75, 12)], ['steel', (d) => d.a(50, 50, 38, Math.PI * .75, Math.PI * 1.5, 12)], ['rose', (d, t) => d.a(50, 50, 16, t * 2, t * 2 + 4.5, 7)]], { moves: true, loop: TAU / 2 }),
  'st-forge': I('Structures', 'Ancient forge', '', [['steel', (d) => { d.r(10, 76, 80, 16); d.r(24, 62, 52, 14); }], ['rose', (d) => d.c(50, 34, 16)], ['ink', (d) => d.c(50, 34, 6)]]),
  'st-beacon': I('Structures', 'Ancient beacon', '', [['steel', (d) => d.p([[38, 94], [44, 30], [56, 30], [62, 94]])], ['amber', (d) => d.p([[50, 22], [96, 6], [96, 40]])], ['ink', (d) => d.c(50, 22, 8)]]),
  'st-bastion': I('Structures', 'Ancient bastion', '', [['steel', (d) => { d.r(8, 72, 84, 20); }], ['mint', (d) => d.a(50, 72, 32, Math.PI, TAU, 7)], ['ink', (d) => { d.l([[30, 64], [14, 30]], 6); d.l([[70, 64], [86, 30]], 6); }]]),
  'st-network': I('Structures', 'Suppression network', '', [['steel', (d) => { d.l([[16, 92], [22, 30]], 7); d.l([[84, 92], [78, 30]], 7); }], ['sky', (d) => { d.c(22, 20, 8); d.c(78, 20, 8); }], ['rose', (d) => d.c(50, 58, 17)]]),
  'st-rig': I('Structures', 'Deep mining rig', '', [['steel', (d) => { d.l([[12, 92], [34, 10], [56, 92]], 6); d.r(66, 40, 24, 52); }], ['amber', (d) => d.l([[34, 40], [28, 54], [40, 66], [28, 78], [34, 92]], 6)]]),
  'st-dock': I('Structures', 'Orbital dock', '', [['steel', (d) => { d.e(50, 34, 42, 18, 0, 8); d.r(45, 34, 10, 58); }], ['amber', (d) => { d.c(12, 34, 6); d.c(88, 34, 6); }], ['sky', (d) => d.c(50, 14, 7)]]),
  'st-grid': I('Structures', 'Defence grid', '', [['steel', (d) => { d.p([[8, 92], [92, 92], [74, 64], [26, 64]]); d.a(50, 62, 20, Math.PI, TAU, 9); }], ['rose', (d) => d.l([[60, 46], [90, 24]], 7)], ['sky', (d) => d.a(50, 64, 42, Math.PI * 1.08, Math.PI * 1.6, 5)]]),
  // ---- numbers' icons ----
  health: I('Numbers', 'Health', '', [['rose', (d) => d.p([[50, 88], [12, 50], [12, 28], [30, 14], [50, 28], [70, 14], [88, 28], [88, 50]])], ['ink', (d) => d.c(32, 32, 7)]]),
  range: I('Numbers', 'Fire range', '', [['rose', (d) => { d.a(14, 86, 34, -Math.PI / 2, 0, 7); }], ['coral', (d) => d.a(14, 86, 62, -Math.PI / 2, 0, 7)], ['ink', (d) => d.c(14, 86, 9)]]),
  damage: I('Numbers', 'Damage a second', '', [['coral', (d) => d.star(50, 50, 44, 18, 8)], ['amber', (d) => d.c(50, 50, 12)]]),
  reach: I('Numbers', 'Mining reach', '', [['amber', (d) => d.o(50, 50, 38, 6)], ['steel', (d) => d.l([[50, 50], [88, 50]], 6)], ['ink', (d) => d.c(50, 50, 8)]]),
  dig: I('Numbers', 'Digs a second', '', [['steel', (d) => d.l([[50, 28], [50, 92]], 8)], ['amber', (d) => d.a(50, 52, 40, -2.6, -0.55, 10)]]),
  store: I('Numbers', 'Store', '', [['steel', (d) => { d.l([[16, 20], [16, 88], [84, 88], [84, 20]], 7); }], ['amber', (d) => d.r(24, 50, 52, 32)]]),
  command: I('Numbers', 'Command', '', [['steel', (d) => d.l([[20, 94], [20, 8]], 7)], ['dot', (d) => d.p([[24, 10], [84, 10], [70, 30], [84, 50], [24, 50]])], ['amber', (d) => d.c(20, 8, 6)]]),
  logistics: I('Numbers', 'Logistics', '', [['amber', (d) => d.p([[10, 30], [50, 10], [90, 30], [50, 50]])], ['coral', (d) => d.p([[10, 30], [50, 50], [50, 92], [10, 72]])], ['steel', (d) => d.p([[90, 30], [50, 50], [50, 92], [90, 72]])]]),
  time: I('Numbers', 'Time', 'repair time, ago', [['soft', (d) => d.o(50, 50, 38, 7)], ['amber', (d) => { d.l([[50, 24], [50, 50], [68, 62]], 7); }], ['ink', (d) => d.c(50, 50, 6)]]),
  opens: I('Numbers', 'Opens', 'a wall or the rift', [['lilac', (d) => d.o(50, 50, 38, 9)], ['sky', (d) => d.l([[50, 4], [50, 96]], 6)]]),
  people: I('Numbers', 'People here', '', [['dot', (d) => { person(d, 30, 56, .9); person(d, 70, 56, .9); }], ['mint', (d) => person(d, 50, 50, 1.1)]]),
  mine: I('Numbers', 'Mine', 'the Mine tab', [['team', (d) => person(d, 50, 52, 1.5)], ['ink', (d) => d.c(46, 26, 5)]]),
  team: I('Numbers', 'Team', 'the Team tab', [['dot', (d) => { person(d, 24, 58, .9); person(d, 76, 58, .9); }], ['team', (d) => person(d, 50, 50, 1.2)]]),
  wing: I('Numbers', 'Wing', 'your Wing (docs/lms/wings.md): the Wing page, the Wing tab', [['sky', (d) => { for (const k of [-1, 1]) { d.p([[50 + k * 6, 56], [50 + k * 44, 22], [50 + k * 40, 36], [50 + k * 46, 40], [50 + k * 36, 52], [50 + k * 40, 58], [50 + k * 26, 66]]); } }], ['ink', (d) => d.c(50, 58, 9)]]),
  mp: I('Numbers', 'Mission points', 'for missions (docs/lms/profile.md)', [['rose', (d) => d.o(50, 50, 36, 8)], ['ink', (d) => { d.l([[50, 4], [50, 24]], 7); d.l([[50, 76], [50, 96]], 7); d.l([[4, 50], [24, 50]], 7); d.l([[76, 50], [96, 50]], 7); }], ['amber', (d) => d.star(50, 50, 21, 9, 5)]]),
  ep: I('Numbers', 'Exploration points', 'for discovering and scanning', [['peri', (d) => d.o(50, 50, 41, 7)], ['ink', (d) => d.p([[72, 24], [58, 58], [50, 50]])], ['sky', (d) => { d.p([[72, 24], [42, 42], [50, 50]]); d.p([[28, 76], [58, 58], [42, 42]]); }]]),
  tp: I('Numbers', 'Team points', 'out of events', [['mint', (d) => { d.p([[50, 6], [88, 30], [88, 48], [50, 24], [12, 48], [12, 30]]); d.p([[50, 38], [88, 62], [88, 80], [50, 56], [12, 80], [12, 62]]); }], ['ink', (d) => d.c(50, 84, 9)]]),
  power: I('Numbers', 'Power', 'how strong you are, one number', [['coral', (d) => d.p([[50, 4], [92, 50], [50, 96], [8, 50]])], ['amber', (d) => d.p([[50, 24], [75, 50], [50, 76], [25, 50]])], ['ink', (d) => d.c(50, 50, 9)]]),
  hall: I('Numbers', 'Hall', 'your Wing\'s hall (docs/lms/wings.md): the hall key, the editor', [['steel', (d) => { d.e(50, 54, 44, 14, -0.25, 6); }], ['amber', (d) => d.c(50, 50, 15)], ['sky', (d, t) => d.c(50 + Math.cos(t) * 42, 54 + Math.sin(t) * 13 - Math.cos(t) * 10, 8)]], { moves: true, loop: TAU }),
  undo: I('Numbers', 'Undo', '↶ the step before (the hall editor)', [['soft', (d) => d.a(54, 56, 28, 3.6, 7.6, 9)], ['dot', (d) => d.arrow(26, 40, 2.2, 18)]], { was: '↶ glyph' }),
  roll: I('Numbers', 'Roll', '↻ a whole new one drawn by chance (the hall editor)', [['steel', (d) => d.rr(18, 18, 64, 64, 14)], ['ink', (d) => { d.c(34, 34, 7); d.c(50, 50, 7); d.c(66, 66, 7); }]], { was: '↻ glyph' }),
  count: I('Numbers', 'Built', 'how many', [['sky', (d) => d.p([[10, 30], [50, 10], [90, 30], [50, 50]])], ['dot', (d) => d.p([[10, 30], [50, 50], [50, 92], [10, 72]])], ['steel', (d) => d.p([[90, 30], [50, 50], [50, 92], [90, 72]])]]),
  lanes: I('Numbers', 'Lanes', '', [['peri', (d) => d.l([[14, 80], [50, 24], [86, 66]], 5)], ['ink', (d) => { d.c(14, 80, 9); d.c(50, 24, 9); }], ['amber', (d) => d.c(86, 66, 9)]]),
  orbit: I('Numbers', 'Orbit', '', [['peri', (d) => d.e(50, 50, 42, 20, 0, 5)], ['amber', (d) => d.c(50, 50, 12)], ['sky', (d) => d.c(92, 50, 7)]]),
  // ---- states ----
  alert: I('States', 'Under attack', '', [['rose', (d) => d.p([[50, 8], [94, 88], [6, 88]])], ['ink', (d) => { d.r(45, 36, 10, 26); d.c(50, 74, 6); }]]),
  nope: I('States', 'Not allowed', '', [['coral', (d) => d.o(50, 50, 36, 11)], ['bad', (d) => d.l([[24, 76], [76, 24]], 11)]]),
  wait: I('States', 'Wait', '⏳', [['amber', (d) => { d.p([[22, 10], [78, 10], [50, 50]]); }], ['coral', (d) => d.p([[50, 50], [78, 90], [22, 90]])], ['ink', (d) => { d.r(18, 6, 64, 6); d.r(18, 88, 64, 6); }]], { was: '⏳ emoji' }),
  ok: I('States', 'Done', '✓', [['mint', (d) => d.l([[16, 52], [40, 76], [86, 26]], 12)], ['ink', (d) => d.c(40, 76, 6)]], { was: '✓ glyph' }),
  // ---- bonuses on the map and flagships ----
  heal: I('Bonuses', 'Repair bonus', '♥ hull +80', [['rose', (d) => { d.c(34, 38, 20); d.c(66, 38, 20); d.p([[15, 46], [85, 46], [50, 88]]); }], ['ink', (d) => d.c(32, 34, 6)]], { was: '♥ glyph' }),
  recharge: I('Bonuses', 'Recharge', '↻ skills ready', [['sky', (d, t) => { const a = t * 1.5; d.a(50, 50, 32, a, a + 4.8, 10); d.arrow(50 + Math.cos(a + 4.8) * 32, 50 + Math.sin(a + 4.8) * 32, a + 4.8 + Math.PI / 2, 16); }], ['amber', (d) => d.c(50, 50, 10)]], { moves: true, loop: TAU / 1.5, was: '↻ glyph' }),
  overcharge: I('Bonuses', 'Overcharge', '✦ hits 1.5x', [['coral', (d) => d.star(50, 50, 44, 12, 4)], ['amber', (d) => d.p([[56, 22], [36, 54], [50, 54], [42, 80], [66, 44], [52, 44]])]], { was: '✦ glyph (same as treasures)' }),
  modifier: I('Bonuses', 'Second modifier', '✧ a flagship for 90 s', [['lilac', (d) => d.star(42, 56, 34, 9, 4)], ['mint', (d) => d.star(76, 24, 16, 5, 4)]], { was: '✧ glyph' }),
  shift: I('Bonuses', 'Shifter', '⇄ flagship', [['sky', (d) => { d.l([[14, 36], [74, 36]], 9); d.arrow(80, 36, 0, 16); }], ['coral', (d) => { d.l([[86, 66], [26, 66]], 9); d.arrow(20, 66, Math.PI, 16); }]], { was: '⇄ glyph' }),
  pierce: I('Bonuses', 'Piercer', '➹ flagship', [['amber', (d) => { d.l([[14, 86], [70, 30]], 9); d.arrow(78, 22, -Math.PI / 4, 20); }], ['steel', (d) => { d.l([[14, 70], [26, 86]], 6); d.l([[24, 64], [36, 76]], 6); }], ['ink', (d) => d.c(78, 22, 5)]], { was: '➹ glyph' }),
  guard: I('Bonuses', 'Bulwark', '⬣ flagship', [['steel', (d) => d.hex(50, 50, 44, 0)], ['mint', (d) => d.hex(50, 50, 24, 0)], ['ink', (d) => d.c(50, 50, 7)]], { was: '⬣ glyph' }),
  jam: I('Bonuses', 'Jammer', '≋ flagship', [['lilac', (d, t) => { for (let k = 0; k < 3; k++) d.l([...Array(13)].map((_, i) => [10 + i * 6.6, 28 + k * 22 + Math.sin(i * 1.1 + t * 4 + k) * 6]), 7); }], ['rose', (d) => d.c(84, 18, 8)]], { moves: true, loop: TAU / 4, was: '≋ glyph' }),
  burst: I('Bonuses', 'Burster', '✺ flagship', [['coral', (d) => d.star(50, 50, 46, 20, 10)], ['amber', (d) => d.c(50, 50, 18)], ['ink', (d) => d.c(50, 50, 7)]], { was: '✺ glyph' }),
  host: I('Bonuses', 'Host', '★ who made the match', [['amber', (d) => d.p([[12, 76], [16, 30], [34, 52], [50, 20], [66, 52], [84, 30], [88, 76]])], ['rose', (d) => { d.c(50, 62, 7); }], ['coral', (d) => d.r(12, 78, 76, 10)]], { was: '★ glyph' }),
  // ---- places and dangers (galaxy board, guide, chat lines) ----
  monster: I('Places', 'Monster', 'a lair guard, a boss', [['rose', (d) => { d.c(50, 50, 38); }], ['ink', (d) => { d.c(36, 42, 8); d.c(64, 42, 8); }], ['amber', (d) => d.p([[30, 62], [36, 74], [42, 62], [50, 74], [58, 62], [64, 74], [70, 62]])]]),
  whale: I('Places', 'Space whale', 'peaceful, swims round the sun', [['sky', (d) => { d.p([[8, 48], [16, 32], [36, 24], [56, 30], [74, 46], [84, 50], [74, 62], [54, 70], [28, 70], [12, 62]]); d.p([[76, 50], [90, 28], [98, 32], [92, 50], [98, 66], [88, 70]]); }], ['ink', (d) => d.p([[14, 60], [30, 66], [50, 66], [40, 74], [22, 72]])], ['mint', (d) => { d.c(26, 44, 5); d.p([[38, 62], [54, 62], [48, 88]]); }]]),
  pirates: I('Places', 'Pirates', 'raids', [['coral', (d) => d.p([[10, 50], [70, 22], [90, 50], [70, 78]])], ['ink', (d) => { d.c(62, 50, 9); }], ['bad', (d) => d.l([[20, 30], [36, 50], [20, 70]], 6)]]),
  danger: I('Places', 'Danger', 'how hard a zone is', [['amber', (d) => d.p([[50, 6], [70, 40], [62, 40], [82, 92], [18, 92], [38, 40], [30, 40]])], ['rose', (d) => d.p([[50, 46], [64, 92], [36, 92]])]]),
  planet: I('Places', 'Planet', 'planets of a system', [['sky', (d) => d.c(50, 50, 28)], ['amber', (d) => d.e(50, 50, 46, 12, -0.4, 7)], ['ink', (d) => d.c(40, 40, 6)]]),
  belt: I('Places', 'Belt', 'an asteroid belt', [['steel', (d) => { for (let i = 0; i < 14; i++) { const a = i * TAU / 14; d.c(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 18, 5 + (i % 3) * 2); } }], ['amber', (d) => d.c(50, 50, 12)]]),
  nebula: I('Places', 'Nebula', 'a cloud in a system', [['lilac', (d) => { d.c(34, 56, 24); d.c(58, 44, 28); d.c(74, 62, 18); }], ['rose', (d) => { d.c(46, 60, 10); d.c(66, 48, 8); }]]),
  ruin: I('Places', 'Ruin', 'an ancient ruin', [['lilac', (d) => { d.r(14, 30, 16, 60); d.r(70, 46, 16, 44); d.l([[22, 30], [50, 14], [66, 24]], 9); }], ['amber', (d) => d.c(50, 66, 10)]]),
  gate: I('Places', 'Veil gate', 'a wall to cross inward', [['sky', (d) => { d.a(50, 62, 34, Math.PI, 0, 12); d.r(10, 60, 12, 30); d.r(78, 60, 12, 30); }], ['ink', (d, t) => d.c(50, 62 - Math.abs(Math.sin(t * 2)) * 16, 7)]], { moves: true, loop: TAU / 4 }),
  warden: I('Places', 'Warden gate', 'its watcher', [['amber', (d) => { d.a(50, 62, 34, Math.PI, 0, 12); d.r(10, 60, 12, 30); d.r(78, 60, 12, 30); }], ['rose', (d) => d.e(50, 56, 16, 9, 0, 6)], ['ink', (d) => d.c(50, 56, 5)]]),
  rift: I('Places', 'Rift', 'the way into the core', [['rose', (d, t) => { for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, a = k * Math.PI + u * 4 - t * 2, r = 6 + u * 38; pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r * .7]); } d.l(pts, 7); } }], ['lilac', (d) => d.c(50, 50, 10)]], { moves: true, loop: TAU / 4 }),
  zone: I('Places', 'Zone', 'rim, outer, inner, core', [['peri', (d) => d.o(50, 50, 42, 5)], ['lilac', (d) => d.o(50, 50, 28, 6)], ['rose', (d) => d.c(50, 50, 12)]]),
  unknown: I('Places', 'Not found yet', 'a system no one saw', [['steel', (d) => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; d.c(50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36, 5); } }], ['ink', (d) => { d.a(50, 40, 12, Math.PI, 0.6, 8); d.l([[56, 48], [50, 58]], 8); d.c(50, 72, 6); }]], { was: 'grey dots' }),
  online: I('Places', 'Online', 'the galaxy server', [['sky', (d) => { d.o(50, 50, 38, 7); d.e(50, 50, 16, 38, 0, 6); d.l([[12, 50], [88, 50]], 6); }], ['mint', (d, t) => d.c(80, 20, 8 + Math.sin(t * 3) * 2)]], { moves: true, loop: TAU / 3 }),
  offline: I('Places', 'Offline', 'waking the server', [['amber', (d, t) => { for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t; d.c(50 + Math.cos(a) * 38, 50 + Math.sin(a) * 38, 5); } }], ['bad', (d) => d.l([[30, 30], [70, 70]], 9)]], { moves: true, loop: TAU / 10, was: 'dotted ring only' }),
  // ---- menu tabs and chat ----
  setup: I('Menu tabs', 'Setup', 'the menu tab', [['steel', (d) => d.star(50, 50, 44, 34, 8, 0)], ['dot', (d) => d.c(50, 50, 22)], ['ink', (d) => d.c(50, 50, 9)]], { was: 'word only' }),
  play: I('Menu tabs', 'How to play', 'the menu tab', [['amber', (d) => { d.rr(8, 20, 40, 62, 6); d.rr(52, 20, 40, 62, 6); }], ['ink', (d) => { d.r(16, 34, 24, 5); d.r(16, 48, 20, 5); d.r(60, 34, 24, 5); d.r(60, 48, 18, 5); }], ['coral', (d) => d.p([[46, 14], [54, 14], [54, 88], [46, 88]])]], { was: 'word only' }),
  helpq: I('Menu tabs', 'Help', 'the menu tab, ?', [['dot', (d) => { d.c(50, 46, 40); d.p([[26, 74], [20, 94], [46, 82]]); }], ['ink', (d) => { d.a(50, 36, 14, Math.PI, 0.7, 9); d.l([[58, 46], [50, 56]], 9); d.c(50, 70, 6); }]], { was: '? glyph' }),
  guide: I('Menu tabs', 'Guide', 'the menu tab', [['lilac', (d) => d.o(50, 50, 40, 8)], ['amber', (d) => d.p([[50, 14], [60, 50], [40, 50]])], ['rose', (d) => d.p([[50, 86], [60, 50], [40, 50]])], ['ink', (d) => d.c(50, 50, 6)]], { was: 'word only' }),
  chat: I('Menu tabs', 'Chat', 'open the chat', [['dot', (d) => { d.rr(8, 14, 84, 56, 22); d.p([[24, 64], [18, 90], [46, 66]]); }], ['ink', (d) => { d.c(30, 42, 7); d.c(50, 42, 7); d.c(70, 42, 7); }]], { was: 'word only' }),
  match: I('Menu tabs', 'Match chat', 'the Match tab: everyone', [['peri', (d) => { person(d, 22, 60, .75); person(d, 78, 60, .75); person(d, 50, 64, .75); }], ['amber', (d) => { d.rr(26, 6, 48, 28, 12); d.p([[40, 30], [36, 42], [52, 32]]); }]], { was: 'word only' }),
  translate: I('Menu tabs', 'Translate', 'what others write, in your language', [['dot', (d) => { d.rr(4, 8, 58, 46, 12); d.p([[16, 48], [12, 70], [36, 52]]); }], ['ink', (d) => { d.l([[20, 44], [33, 18], [46, 44]], 6); d.l([[25, 36], [41, 36]], 5); }], ['mint', (d) => { d.rr(42, 46, 54, 40, 12); d.p([[84, 80], [90, 98], [66, 84]]); }], ['ink', (d) => { d.l([[54, 60], [84, 60]], 5); d.l([[54, 73], [74, 73]], 5); }]]),
  say: I('Menu tabs', 'Send a line', 'Send in the chat', [['dot', (d) => d.p([[8, 46], [92, 12], [62, 90], [48, 56]])], ['ink', (d) => d.p([[48, 56], [92, 12], [56, 60]])]], { was: 'word only' }),
  unread: I('Menu tabs', 'New lines', 'a count on a tab', [['rose', (d) => d.c(50, 50, 34)], ['ink', (d) => d.c(50, 50, 10)]]),
  // ---- your picture ----
  photo: I('You', 'Take a photo', '📷', [['sky', (d) => d.rr(8, 28, 84, 58, 12)], ['ink', (d) => d.c(50, 57, 18)], ['dot', (d) => d.c(50, 57, 10)]], { was: '📷 emoji' }),
  pick: I('You', 'A picture from the phone', '🖼', [['lilac', (d) => d.rr(10, 16, 80, 68, 10)], ['mint', (d) => d.p([[16, 78], [42, 46], [62, 66], [72, 56], [86, 78]])], ['amber', (d) => d.c(70, 34, 8)]], { was: '🖼 emoji' }),
  date: I('You', 'Events', 'the events', [['peri', (d) => d.rr(10, 16, 80, 74, 12)], ['amber', (d) => { d.r(24, 6, 10, 18); d.r(66, 6, 10, 18); }], ['ink', (d) => { d.c(32, 52, 6); d.c(52, 52, 6); d.c(72, 52, 6); d.c(32, 72, 6); }], ['rose', (d) => d.c(54, 73, 9)]]),
  mail: I('You', 'Mail', 'the mail', [['dot', (d) => d.rr(8, 24, 84, 56, 10)], ['ink', (d) => d.l([[14, 32], [50, 58], [86, 32]], 7)], ['rose', (d) => d.c(84, 22, 11)]]),
  friend: I('You', 'Friends', 'the People page, add a friend', [['dot', (d) => person(d, 36, 54, 1.4)], ['mint', (d) => person(d, 72, 62, 1)], ['rose', (d) => { d.c(66, 18, 8); d.c(80, 18, 8); d.p([[59, 22], [87, 22], [73, 38]]); }]]),
  blocked: I('You', 'Blocked', 'the blacklist, block someone', [['steel', (d) => person(d, 50, 54, 1.2)], ['bad', (d) => { d.o(50, 50, 40, 8); d.l([[23, 77], [77, 23]], 8); }]]),
  fit: I('You', 'Move your picture', 'which part of it shows', [['soft', (d) => { d.l([[12, 32], [12, 12], [32, 12]], 7); d.l([[68, 12], [88, 12], [88, 32]], 7); d.l([[88, 68], [88, 88], [68, 88]], 7); d.l([[32, 88], [12, 88], [12, 68]], 7); }], ['sky', (d) => { d.l([[50, 28], [50, 72]], 8); d.l([[28, 50], [72, 50]], 8); }], ['ink', (d) => d.c(50, 50, 7)]]),
  nopic: I('You', 'No picture', '', [['peri', (d) => person(d, 50, 54, 1.5)], ['coral', (d) => d.l([[14, 86], [86, 14]], 7)]], { was: 'grey' }),
  // testers (docs/lms/testers.md): the badge, and their bug report
  tester: I('You', 'Tester', 'the tester badge, the Tester tab', [['amber', (d) => { d.p([[30, 56], [20, 94], [38, 84], [46, 96], [48, 60]]); d.p([[70, 56], [80, 94], [62, 84], [54, 96], [52, 60]]); }], ['sky', (d) => d.star(50, 40, 38, 30, 10)], ['ink', (d) => d.l([[34, 40], [46, 52], [66, 28]], 8)]]),
  merc: I('You', 'Mercs', 'your rented crews (docs/lms/mercs.md): the merc disc, the Mercs page', [['team', (d) => d.c(50, 50, 22)], ['steel', (d) => d.o(50, 50, 40, 6)], ['amber', (d) => { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU - TAU / 4; d.c(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40, 7); } }]]),
  'merc-dock': I('You', 'Merc dock', 'the dock in your Aerie (docs/lms/mercs.md): the Dock tab of the Mercs page', [['steel', (d) => { d.l([[10, 62], [90, 62]], 7); for (const x of [26, 50, 74]) d.l([[x, 62], [x, 40]], 4); }], ['sky', (d) => { for (const x of [26, 50, 74]) d.c(x, 32, 10); }], ['amber', (d) => { for (const x of [26, 50, 74]) d.c(x, 82, 5); }]]),
  bug: I('You', 'Report a bug', 'a tester\'s report', [['coral', (d) => { d.g.beginPath(); d.g.ellipse(50, 58, 24, 32, 0, 0, TAU); d.g.fill(); }], ['ink', (d) => { d.l([[12, 40], [30, 48]], 6); d.l([[88, 40], [70, 48]], 6); d.l([[10, 66], [28, 64]], 6); d.l([[90, 66], [72, 64]], 6); d.l([[16, 92], [32, 80]], 6); d.l([[84, 92], [68, 80]], 6); d.l([[50, 34], [50, 88]], 4); }], ['amber', (d) => { d.c(50, 22, 12); d.l([[42, 14], [34, 4]], 5); d.l([[58, 14], [66, 4]], 5); }]]),
  // ---- the start page and the viewer pages (index.html, games/ships.html ...; Phex: "use icons for the more modern ones") ----
  models: I('Pages', 'Resources', 'the Resources tab: ships, characters, scenes', [['sky', (d) => d.p([[50, 8], [88, 28], [50, 48], [12, 28]])], ['dot', (d) => d.p([[12, 34], [46, 53], [46, 94], [12, 74]])], ['lilac', (d) => d.p([[88, 34], [54, 53], [54, 94], [88, 74]])]]),
  news: I('Pages', 'News', 'the News tab', [['steel', (d) => d.rr(12, 14, 76, 74, 8)], ['amber', (d) => d.r(22, 26, 26, 26)], ['ink', (d) => { d.l([[58, 30], [78, 30]], 6); d.l([[58, 46], [78, 46]], 6); d.l([[24, 64], [78, 64]], 6); d.l([[24, 77], [64, 77]], 6); }]]),
  games: I('Pages', 'Games', 'the Games tab', [['peri', (d) => { d.rr(8, 30, 84, 42, 21); d.c(22, 66, 14); d.c(78, 66, 14); }], ['ink', (d) => { d.l([[22, 50], [42, 50]], 7); d.l([[32, 40], [32, 60]], 7); }], ['rose', (d) => d.c(66, 56, 6)], ['amber', (d) => d.c(76, 44, 6)]]),
  film: I('Pages', 'Clips and pictures', 'the Watch tab', [['steel', (d) => d.rr(8, 18, 84, 64, 10)], ['ink', (d) => { for (const x of [20, 40, 60, 80]) { d.r(x - 5, 23, 9, 8); d.r(x - 5, 69, 9, 8); } }], ['coral', (d) => d.p([[40, 36], [66, 50], [40, 64]])]]),
  face: I('Pages', 'The face', 'the Face tab', [['soft', (d) => d.e(50, 50, 32, 42, 0, 7)], ['sky', (d) => { d.c(37, 44, 6); d.c(63, 44, 6); }], ['rose', (d) => d.a(50, 58, 14, 0.4, Math.PI - 0.4, 6)]]),
  tests: I('Pages', 'Tests', 'the Tests tab', [['steel', (d) => d.l([[38, 10], [38, 38], [14, 84], [86, 84], [62, 38], [62, 10]], 7)], ['mint', (d) => d.p([[34, 56], [66, 56], [78, 79], [22, 79]])], ['ink', (d) => d.l([[30, 10], [70, 10]], 7)]]),
  core: I('Pages', 'Core', 'the Core tests', [['steel', (d) => { for (const q of [30, 50, 70]) { d.l([[q, 6], [q, 94]], 5); d.l([[6, q], [94, q]], 5); } }], ['dot', (d) => d.rr(20, 20, 60, 60, 8)], ['amber', (d) => d.r(38, 38, 24, 24)]]),
  die: I('Pages', 'Dice', 'the dice fleet, dice games', [['ink', (d) => d.rr(14, 14, 72, 72, 14)], ['rose', (d) => { d.c(32, 32, 8); d.c(68, 68, 8); }], ['dot', (d) => d.c(50, 50, 8)]]),
  phone: I('Pages', 'Android app', 'an app to download', [['steel', (d) => d.rr(26, 6, 48, 88, 10)], ['dot', (d) => d.r(33, 18, 34, 56)], ['ink', (d) => d.c(50, 84, 5)]]),
  glow: I('Pages', 'Highlights', 'the glowing highlights on or off', [['mint', (d) => d.star(46, 54, 40, 13, 4)], ['amber', (d) => d.star(78, 22, 18, 6, 4)]]),
  turn: I('Pages', 'Turn', 'it turns by itself', [['steel', (d) => d.r(44, 22, 12, 44)], ['sky', (d) => d.a(50, 58, 36, -0.5, Math.PI + 0.2, 8)], ['amber', (d) => d.arrow(82, 38, -1.9, 16)]]),
  tour: I('Pages', 'Play all', 'one after the other', [['dot', (d) => d.p([[10, 16], [54, 50], [10, 84]])], ['amber', (d) => d.p([[52, 16], [92, 50], [52, 84]])]]),
  sound: I('Pages', 'Sound', 'voices on or off', [['soft', (d) => d.p([[8, 36], [26, 36], [48, 14], [48, 86], [26, 64], [8, 64]])], ['mint', (d) => d.a(48, 50, 20, -0.9, 0.9, 7)], ['sky', (d) => d.a(48, 50, 38, -0.9, 0.9, 7)]]),
  music: I('Pages', 'Music', 'music on or off', [['sky', (d) => { d.l([[34, 74], [34, 20]], 8); d.l([[80, 64], [80, 12]], 8); }], ['dot', (d) => d.l([[34, 22], [80, 14]], 13)], ['rose', (d) => { d.c(24, 76, 14); d.c(70, 66, 14); }]]),
  mic: I('Pages', 'Your voice', 'the microphone', [['rose', (d) => d.rr(36, 8, 28, 50, 14)], ['steel', (d) => { d.a(50, 46, 28, 0.1, Math.PI - 0.1, 7); d.l([[50, 74], [50, 90]], 7); d.l([[32, 91], [68, 91]], 7); }]]),
  gunslinger: I('Pages', 'Gunslinger', 'draws, spins and holsters a revolver', [['sky', (d) => { d.r(8, 26, 66, 11); d.r(38, 26, 24, 22); }], ['amber', (d) => { d.r(64, 34, 16, 20); d.r(72, 50, 16, 34); }], ['peri', (d) => { d.r(44, 54, 6, 14); d.r(44, 64, 20, 6); }]]),
  greentest: I('Pages', 'Green test', 'the body in flat green under what is worn', [['peri', (d) => { d.r(12, 22, 26, 66); d.r(62, 22, 26, 66); }], ['mint', (d) => { d.c(50, 18, 13); d.r(41, 34, 18, 54); }]]),
  textured: I('Pages', 'Textured', 'the model with its texture', [['coral', (d) => d.c(50, 50, 40)], ['amber', (d) => d.e(42, 40, 20, 14, -0.6, 8)], ['ink', (d) => d.c(36, 32, 6)]]),
  asdots: I('Pages', 'Dots', 'drawn in dots', [['dot', (d) => { for (const x of [18, 50, 82]) for (const y of [18, 50, 82]) if ((x + y) % 64 === 36) d.c(x, y, 10); }], ['sky', (d) => { for (const x of [18, 50, 82]) for (const y of [18, 50, 82]) if ((x + y) % 64 !== 36) d.c(x, y, 9); }]]),
  mesh: I('Pages', 'Model', 'the plain model', [['steel', (d) => { d.l([[50, 8], [88, 34], [74, 88], [26, 88], [12, 34], [50, 8]], 6); d.l([[50, 8], [50, 54]], 5); d.l([[12, 34], [50, 54], [88, 34]], 5); d.l([[26, 88], [50, 54], [74, 88]], 5); }], ['peri', (d) => d.c(50, 54, 9)]]),
  closeup: I('Pages', 'Close', 'the face up close', [['soft', (d) => { d.l([[10, 30], [10, 10], [30, 10]], 7); d.l([[70, 10], [90, 10], [90, 30]], 7); d.l([[90, 70], [90, 90], [70, 90]], 7); d.l([[30, 90], [10, 90], [10, 70]], 7); }], ['amber', (d) => d.e(50, 50, 18, 24, 0, 7)]]),
  parts: I('Pages', 'Moving parts', 'what moves, in colours', [['sky', (d) => d.a(50, 44, 34, Math.PI, TAU, 10)], ['amber', (d) => d.l([[32, 52], [68, 52]], 9)], ['coral', (d) => d.a(50, 54, 32, 0.35, Math.PI - 0.35, 10)]]),
  idle: I('Pages', 'Idle', 'standing', [['sky', (d) => d.c(50, 18, 12)], ['dot', (d) => { d.rr(34, 34, 32, 34, 8); d.r(36, 66, 11, 28); d.r(53, 66, 11, 28); }]]),
  look: I('Pages', 'Look around', 'looking around', [['ink', (d) => d.e(50, 50, 42, 24, 0, 7)], ['sky', (d) => d.c(50, 50, 15)], ['dot', (d) => d.c(50, 50, 6)]]),
  axe: I('Pages', 'Axe', 'the Aexes fleet', [['steel', (d) => d.l([[50, 12], [50, 90]], 9)], ['rose', (d) => { for (const s of [-1, 1]) d.p([[50 + s * 6, 34], [50 + s * 26, 14], [50 + s * 40, 22], [50 + s * 45, 38], [50 + s * 40, 56], [50 + s * 26, 64], [50 + s * 6, 44]]); }]]),
  jelly: I('Pages', 'Jellyfish', 'the Reef fleet', [['lilac', (d) => { d.a(50, 46, 26, Math.PI, TAU, 26); d.r(12, 44, 76, 9); }], ['sky', (d) => { for (const [x, y] of [[24, 84], [41, 95], [59, 95], [76, 84]]) d.l([[x, 60], [x, y]], 8); }]]),
  relic: I('Pages', 'Relic', 'the Relic fleet', [['amber', (d) => { for (const k of [-1, 1]) d.p([[50 + k * 5, 90], [50 + k * 30, 74], [50 + k * 42, 50], [50 + k * 34, 26], [50 + k * 12, 8], [50 + k * 22, 32], [50 + k * 25, 52], [50 + k * 18, 70]]); }], ['dot', (d) => d.c(50, 50, 14)]]),
  swing: I('Pages', 'Swing', 'a swing of the weapon', [['steel', (d) => d.l([[34, 66], [88, 12]], 11)], ['amber', (d) => { d.l([[22, 54], [46, 78]], 8); d.l([[30, 70], [12, 88]], 9); }]]),
  walk: I('Pages', 'Walk', 'walking', [['sky', (d) => d.c(54, 14, 11)], ['dot', (d) => { d.l([[52, 32], [48, 58]], 15); d.l([[48, 60], [68, 74], [66, 94]], 10); d.l([[48, 60], [36, 76], [18, 88]], 10); }], ['soft', (d) => d.l([[54, 36], [74, 50]], 8)]]),
  race: I('Pages', 'Race', 'Gate Racer, and its fair (docs/lms/fairs.md)', [['steel', (d) => d.l([[20, 8], [20, 94]], 8)], ['ink', (d) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) d.r(27 + i * 16, 12 + j * 16, 15, 15); }], ['dot', (d) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) d.r(27 + i * 16, 12 + j * 16, 15, 15); }]]),
  punch: I('Pages', 'Punch', 'a punch', [['amber', (d) => d.rr(44, 30, 38, 40, 12)], ['dot', (d) => d.rr(6, 38, 36, 24, 6)], ['coral', (d) => { d.l([[90, 22], [97, 14]], 6); d.l([[92, 50], [99, 50]], 6); d.l([[90, 78], [97, 86]], 6); }]]),
  kick: I('Pages', 'Kick', 'a kick', [['dot', (d) => { d.l([[34, 34], [40, 58], [36, 94]], 11); d.l([[40, 58], [82, 32]], 11); }], ['sky', (d) => d.c(28, 16, 11)], ['amber', (d) => d.l([[82, 34], [90, 16]], 10)]]),
  block: I('Pages', 'Block', 'a block', [['dot', (d) => { d.l([[34, 92], [30, 56], [42, 20]], 13); d.l([[68, 92], [70, 56], [58, 20]], 13); }], ['sky', (d) => { d.c(42, 18, 10); d.c(58, 18, 10); }]]),
  moves: I('Pages', 'Moves', 'more moves to try', [['dot', (d) => { d.l([[50, 36], [50, 60]], 13); d.l([[50, 60], [34, 92]], 10); d.l([[50, 60], [66, 92]], 10); }], ['sky', (d) => d.c(50, 18, 11)], ['amber', (d) => { d.a(50, 46, 40, -0.6, 0.6, 7); d.a(50, 46, 40, Math.PI - 0.6, Math.PI + 0.6, 7); }]]),
  dance: I('Pages', 'Dance', 'dancing', [['lilac', (d) => { d.l([[46, 36], [54, 60]], 13); d.l([[54, 60], [36, 74], [44, 94]], 10); d.l([[54, 60], [76, 90]], 10); }], ['sky', (d) => d.c(44, 18, 11)], ['amber', (d) => { d.l([[48, 40], [78, 20]], 8); d.l([[46, 40], [20, 54]], 8); }]]),
  sport: I('Pages', 'Sport', 'jumps and throws', [['mint', (d) => { d.l([[44, 42], [40, 64]], 13); d.l([[40, 64], [18, 80]], 10); d.l([[40, 64], [62, 78], [56, 94]], 10); }], ['sky', (d) => d.c(48, 24, 11)], ['coral', (d) => d.c(82, 20, 11)], ['soft', (d) => d.l([[46, 46], [72, 34]], 8)]]),
  gethit: I('Pages', 'Get hit', 'taking a blow', [['sky', (d) => d.c(40, 48, 26)], ['coral', (d) => d.star(76, 34, 22, 9, 6)]]),
  fall: I('Pages', 'Fall', 'falling down', [['dot', (d) => { d.rr(32, 66, 52, 16, 7); }], ['sky', (d) => d.c(18, 72, 11)], ['amber', (d) => { d.a(50, 62, 40, -2.4, -0.9, 7); d.arrow(26, 34, 2.4, 12); }]]),
  outfit: I('Pages', 'Outfit', 'gear and colours', [['dot', (d) => d.p([[30, 14], [70, 14], [94, 34], [82, 52], [72, 44], [72, 88], [28, 88], [28, 44], [18, 52], [6, 34]])], ['amber', (d) => d.l([[40, 14], [50, 26], [60, 14]], 7)], ['rose', (d) => d.c(60, 48, 7)]]),
  paint: I('Pages', 'Colours', 'colours of a suit', [['soft', (d) => { d.c(46, 52, 38); }], ['rose', (d) => d.c(32, 38, 9)], ['amber', (d) => d.c(58, 32, 9)], ['mint', (d) => d.c(30, 64, 9)]]),
  visor: I('Pages', 'Dot visor', 'gear for the eyes', [['steel', (d) => d.p([[4, 32], [96, 32], [92, 62], [66, 70], [50, 60], [34, 70], [8, 62]])], ['sky', (d) => { for (const x of [22, 36, 50, 64, 78]) d.c(x, 47, 5); }]]),
  jetpack: I('Pages', 'Jetpack', 'gear for the back', [['steel', (d) => { d.rr(16, 10, 26, 54, 12); d.rr(58, 10, 26, 54, 12); }], ['sky', (d) => d.l([[42, 36], [58, 36]], 9)], ['amber', (d) => { d.p([[19, 68], [39, 68], [29, 94]]); d.p([[61, 68], [81, 68], [71, 94]]); }]]),
  amp: I('Pages', 'Loudmouth', 'Spike\'s amp', [['steel', (d) => d.rr(12, 10, 76, 80, 8)], ['dot', (d) => d.l([[24, 24], [76, 24]], 8)], ['ink', (d) => { d.o(33, 60, 13, 6); d.o(67, 60, 13, 6); }]]),
  crown: I('Pages', 'Crystal crown', 'gear for the head', [['sky', (d) => { d.p([[40, 66], [50, 8], [60, 66]]); d.p([[14, 66], [14, 32], [32, 66]]); d.p([[86, 66], [86, 32], [68, 66]]); }], ['peri', (d) => { d.p([[28, 66], [32, 22], [42, 66]]); d.p([[72, 66], [68, 22], [58, 66]]); }], ['steel', (d) => d.rr(10, 72, 80, 14, 7)]]),
  steelpad: I('Pages', 'Steel pads', 'gear for the shoulders', [['steel', (d) => d.p([[8, 74], [10, 48], [26, 26], [50, 18], [74, 26], [90, 48], [92, 74], [72, 64], [50, 60], [28, 64]])], ['sky', (d) => d.l([[12, 70], [30, 58], [50, 54], [70, 58], [88, 70]], 6)]]),
  scalepad: I('Pages', 'Scale pads', 'gear for the shoulders', [['mint', (d) => d.p([[8, 74], [10, 48], [26, 26], [50, 18], [74, 26], [90, 48], [92, 74], [72, 64], [50, 60], [28, 64]])], ['amber', (d) => { d.p([[18, 34], [12, 6], [34, 24]]); d.p([[82, 34], [88, 6], [66, 24]]); }]]),
  jawpad: I('Pages', 'Jaw pads', 'gear for the shoulders', [['coral', (d) => d.p([[8, 74], [10, 48], [26, 26], [50, 18], [74, 26], [90, 48], [92, 74], [72, 64], [50, 60], [28, 64]])], ['ink', (d) => { for (const x of [16, 33, 50, 67, 84]) { const y = 62 + Math.abs(x - 50) * .22; d.p([[x - 8, y], [x + 8, y], [x, y + 26]]); } }]]),
  krakenarms: I('Pages', 'Kraken arms', 'gear for the back', [['lilac', (d) => { d.l([[40, 54], [20, 56], [10, 36], [20, 16], [32, 24]], 10); d.l([[60, 54], [80, 56], [90, 36], [80, 16], [68, 24]], 10); d.l([[42, 64], [26, 74], [12, 88]], 9); d.l([[58, 64], [74, 74], [88, 88]], 9); }], ['steel', (d) => d.c(50, 58, 17)]]),
  wingbanner: I('Pages', 'Wing banner', 'gear for the back', [['steel', (d) => d.l([[22, 94], [22, 8]], 7)], ['dot', (d) => d.p([[30, 12], [86, 12], [86, 80], [58, 66], [30, 80]])], ['amber', (d) => d.c(58, 38, 10)]]),
  lightblade: I('Pages', 'Light blade', 'gear for the hand', [['rose', (d) => d.l([[40, 60], [90, 10]], 12)], ['steel', (d) => { d.l([[26, 54], [46, 74]], 8); d.l([[34, 66], [12, 88]], 11); }]]),
  scan: I('Structures', 'Scan', 'scan a planet or a moon (docs/lms/planets.md)', [['peri', (d) => d.c(50, 50, 21)], ['sky', (d) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = 50 + x * 42, Y = 50 + y * 42; d.p([[X, Y], [X - x * 27, Y], [X - x * 27, Y - y * 9], [X - x * 9, Y - y * 9], [X - x * 9, Y - y * 27], [X, Y - y * 27]]); } }], ['ink', (d) => d.p([[14, 46], [86, 46], [86, 54], [14, 54]])]]),
  junk: I('Pages', 'Junk', 'what is worth nothing out of a treasure (docs/lms/depot.md)', [['amber', (d) => { d.c(62, 30, 20); d.p([[8, 48], [26, 58], [88, 52], [84, 78], [66, 90], [32, 90], [14, 76]]); }], ['coral', (d) => d.p([[80, 26], [98, 34], [80, 42]])], ['ink', (d) => d.c(66, 26, 5)]]),
  lantern: I('Pages', 'Lantern', 'gear for the hand', [['steel', (d) => { d.o(50, 22, 14, 6); d.rr(28, 34, 44, 9, 4); d.rr(24, 84, 52, 10, 4); }], ['amber', (d) => d.rr(30, 46, 40, 35, 14)]]),
  watchereye: I('Pages', 'Watcher\'s eye', 'gear that flies beside you', [['steel', (d) => d.c(50, 50, 40)], ['coral', (d) => d.c(56, 50, 24)], ['ink', (d) => d.c(59, 50, 9)]]),
  hivedrone: I('Pages', 'Hive drone', 'gear that flies beside you', [['soft', (d) => { d.p([[44, 42], [8, 14], [4, 32]]); d.p([[56, 42], [92, 14], [96, 32]]); }], ['steel', (d) => d.rr(24, 36, 52, 44, 21)], ['amber', (d) => d.c(50, 58, 12)]]),
  torque: I('Pages', 'Big Torque', 'Nova\'s wrench', [['steel', (d) => { d.l([[28, 72], [70, 30]], 14); d.a(78, 22, 14, -.2, 4.2, 10); d.a(20, 80, 14, 2.9, 7.3, 10); }], ['sky', (d) => d.l([[38, 62], [60, 40]], 5)]]),
  boards: I('Pages', 'Admiral\'s boards', 'Marek\'s epaulettes', [['amber', (d) => { d.rr(10, 22, 80, 28, 13); for (const x of [16, 30, 44, 58, 72, 84]) d.l([[x, 56], [x, 84]], 7); }], ['coral', (d) => d.c(72, 36, 8)]]),
  farsight: I('Pages', 'Farsight', 'Rook\'s lens', [['steel', (d) => { d.o(38, 52, 27, 10); d.l([[66, 46], [94, 38]], 8); }], ['mint', (d) => d.c(38, 52, 17)]]),
  spikes: I('Pages', 'Keep Away', 'Nyx\'s spiked pads', [['ink', (d) => { for (const a of [-2.95, -2.35, -1.57, -.79, -.19]) { const c = Math.cos(a), s = Math.sin(a); d.p([[50 + c * 48, 66 + s * 58], [50 + c * 26 - s * 8, 66 + s * 26 + c * 8], [50 + c * 26 + s * 8, 66 + s * 26 - c * 8]]); } }], ['rose', (d) => d.p([[20, 82], [24, 58], [38, 44], [62, 44], [76, 58], [80, 82]])]]),
  lastword: I('Pages', 'Last Word', 'Vesper\'s gun', [['steel', (d) => d.rr(4, 28, 62, 12, 5)], ['amber', (d) => d.rr(44, 26, 40, 22, 6)], ['coral', (d) => d.p([[66, 50], [86, 46], [96, 84], [76, 88]])]]),
  barrel: I('Pages', 'Honigfass', 'Bärchen\'s honey barrel', [['coral', (d) => d.p([[28, 8], [72, 8], [84, 50], [72, 92], [28, 92], [16, 50]])], ['steel', (d) => { d.l([[24, 24], [76, 24]], 7); d.l([[24, 76], [76, 76]], 7); }], ['amber', (d) => d.c(50, 50, 15)]]),
  mindcrown: I('Pages', 'Mindcrown', 'Delinda\'s floating crystals', [['lilac', (d) => { for (const [x, y] of [[50, 16], [16, 44], [84, 44]]) d.p([[x, y - 15], [x + 8, y], [x, y + 15], [x - 8, y]]); }], ['sky', (d) => { for (const [x, y] of [[28, 24], [72, 24]]) d.p([[x, y - 13], [x + 7, y], [x, y + 13], [x - 7, y]]); }], ['ink', (d) => { d.c(50, 58, 15); d.p([[24, 96], [32, 78], [68, 78], [76, 96]]); }]]),
  sunburst: I('Pages', 'Sunburst', 'Ivan\'s halo', [['amber', (d) => { d.o(50, 50, 27, 7); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; d.l([[50 + Math.cos(a) * 38, 50 + Math.sin(a) * 38], [50 + Math.cos(a) * 46, 50 + Math.sin(a) * 46]], 6); } }], ['ink', (d) => d.c(50, 50, 13)]]),
  failsafe: I('Pages', 'Failsafe cell', 'Jade\'s cracked battery', [['steel', (d) => { d.rr(24, 6, 52, 14, 6); d.rr(24, 80, 52, 14, 6); }], ['mint', (d) => d.rr(28, 24, 44, 52, 10)], ['ink', (d) => d.l([[56, 26], [44, 44], [56, 54], [46, 74]], 6)]]),
  tothemoon: I('Pages', 'To the Moon', 'Doge\'s rising chart', [['mint', (d) => { d.rr(8, 62, 14, 28, 4); d.rr(50, 38, 14, 40, 4); }], ['coral', (d) => d.rr(29, 56, 14, 26, 4)], ['amber', (d) => d.c(78, 22, 16)]]),
  santahat: I('Pages', 'Santa hat', 'gear for the head', [['coral', (d) => d.p([[16, 68], [26, 34], [48, 14], [72, 18], [88, 44], [70, 38], [82, 68]])], ['ink', (d) => { d.rr(8, 68, 82, 18, 9); d.c(88, 50, 10); }]]),
  firpad: I('Pages', 'Fir pads', 'gear for the shoulders', [['mint', (d) => d.p([[4, 80], [18, 62], [10, 58], [28, 42], [22, 36], [50, 14], [78, 36], [72, 42], [90, 58], [82, 62], [96, 80]])], ['coral', (d) => { d.c(36, 62, 8); d.c(66, 66, 8); }], ['amber', (d) => d.c(51, 40, 7)]]),
  giftsack: I('Pages', 'Sack of presents', 'gear for the back', [['amber', (d) => d.p([[34, 42], [66, 42], [88, 72], [78, 94], [22, 94], [12, 72]])], ['coral', (d) => d.rr(24, 8, 26, 26, 4)], ['mint', (d) => d.rr(54, 14, 22, 20, 4)], ['ink', (d) => d.l([[28, 40], [72, 40]], 8)]]),
  candycane: I('Pages', 'Candy cane', 'gear for the hand', [['ink', (d) => { d.a(56, 32, 20, Math.PI, TAU, 14); d.l([[36, 32], [36, 92]], 14); }], ['coral', (d) => { d.l([[30, 84], [42, 74]], 8); d.l([[30, 62], [42, 52]], 8); d.l([[30, 40], [42, 30]], 8); d.l([[54, 6], [58, 18]], 8); d.l([[70, 28], [82, 32]], 8); }]]),
  reindeer: I('Pages', 'Little reindeer', 'gear that flies beside you', [['amber', (d) => { d.p([[30, 44], [70, 44], [66, 78], [50, 92], [34, 78]]); d.l([[36, 42], [22, 26], [24, 8]], 6); d.l([[64, 42], [78, 26], [76, 8]], 6); d.l([[24, 28], [8, 22]], 5); d.l([[76, 28], [92, 22]], 5); }], ['ink', (d) => { d.c(41, 57, 5); d.c(59, 57, 5); }], ['coral', (d) => d.c(50, 78, 10)]]),
  hear: I('Pages', 'Play', 'play or stop a line', [['dot', (d) => d.p([[22, 12], [86, 50], [22, 88]])], ['amber', (d) => d.c(38, 50, 9)]]),
  slow: I('Pages', 'Slow', 'at half the speed', [['soft', (d) => d.a(50, 62, 36, Math.PI, TAU, 9)], ['amber', (d) => { d.l([[50, 62], [28, 46]], 8); d.c(50, 62, 9); }]]),
  around: I('Pages', 'Around here', 'only this sound and what is next to it', [['amber', (d) => d.rr(38, 24, 24, 52, 8)], ['sky', (d) => { d.l([[24, 18], [10, 18], [10, 82], [24, 82]], 8); d.l([[76, 18], [90, 18], [90, 82], [76, 82]], 8); }]]),
  split: I('Pages', 'Split', 'one block becomes two', [['sky', (d) => d.rr(6, 28, 34, 44, 8)], ['amber', (d) => d.rr(60, 28, 34, 44, 8)], ['ink', (d) => { d.c(50, 16, 5); d.c(50, 39, 5); d.c(50, 61, 5); d.c(50, 84, 5); }]]),
  pause: I('Pages', 'Pause', 'the battle stands still', [['amber', (d) => d.rr(24, 18, 18, 64, 7)], ['sky', (d) => d.rr(58, 18, 18, 64, 7)]]),
  from: I('Pages', 'Start', 'a shot starts here', [['mint', (d) => d.rr(14, 14, 13, 72, 6)], ['sky', (d) => { d.l([[42, 50], [84, 50]], 10); d.l([[66, 30], [86, 50], [66, 70]], 10); }]]),
  till: I('Pages', 'End', 'a shot ends here', [['coral', (d) => d.rr(73, 14, 13, 72, 6)], ['sky', (d) => { d.l([[14, 50], [56, 50]], 10); d.l([[38, 30], [58, 50], [38, 70]], 10); }]]),
  plus: I('Pages', 'New', 'an empty one', [['mint', (d) => { d.l([[50, 18], [50, 82]], 12); d.l([[18, 50], [82, 50]], 12); }], ['ink', (d) => d.c(50, 50, 7)]]),
  minus: I('Pages', 'Less', 'smaller', [['coral', (d) => d.l([[18, 50], [82, 50]], 12)], ['ink', (d) => d.c(50, 50, 7)]]),
  takeout: I('Pages', 'Remove', 'a block goes', [['steel', (d) => { d.rr(4, 34, 22, 32, 6); d.rr(74, 34, 22, 32, 6); }], ['coral', (d) => { d.l([[38, 38], [62, 62]], 9); d.l([[62, 38], [38, 62]], 9); }]]),
  mouth: I('Pages', 'Mouth', 'the mouth (the Face tool)', [['rose', (d) => d.e(50, 52, 42, 26, 0)], ['ink', (d) => d.r(26, 38, 48, 10)], ['coral', (d) => d.e(50, 64, 18, 8, 0)]]),
  reset: I('Pages', 'Reset', 'back to how it was', [['peri', (d) => d.a(50, 52, 32, -1.1, 3.9, 9)], ['amber', (d) => d.arrow(64, 20, 0.5, 18)], ['ink', (d) => d.c(50, 52, 8)]]),
  save: I('Pages', 'Save', 'a file to keep', [['steel', (d) => d.l([[14, 62], [14, 88], [86, 88], [86, 62]], 9)], ['mint', (d) => { d.l([[50, 10], [50, 50]], 11); d.p([[28, 42], [72, 42], [50, 70]]); }]]),
  copy: I('Pages', 'Copy', 'its text, to paste', [['steel', (d) => d.rr(12, 10, 52, 62, 8)], ['sky', (d) => d.rr(34, 28, 54, 64, 8)], ['ink', (d) => { d.l([[46, 48], [76, 48]], 6); d.l([[46, 62], [76, 62]], 6); d.l([[46, 76], [64, 76]], 6); }]]),
  mood: I('Pages', 'Mood', 'the mood', [['amber', (d) => d.o(50, 50, 40, 7)], ['ink', (d) => { d.c(36, 42, 6); d.c(64, 42, 6); }], ['rose', (d) => d.a(50, 54, 18, 0.3, Math.PI - 0.3, 7)]]),
  credit: I('Pages', 'Credits', 'money: the sign before a sum', [['amber', (d) => { d.a(54, 50, 30, 0.8, TAU - 0.8, 12); d.l([[54, 9], [54, 20]], 10); d.l([[54, 80], [54, 91]], 10); }], ['rose', (d) => d.c(55, 50, 11)]]),
  raise: I('Pages', 'Raise', 'a price up', [['coral', (d) => d.l([[20, 84], [50, 56], [80, 84]], 12)], ['amber', (d) => d.l([[14, 52], [50, 18], [86, 52]], 14)]]),
  lower: I('Pages', 'Lower', 'a price down', [['peri', (d) => d.l([[20, 16], [50, 44], [80, 16]], 12)], ['sky', (d) => d.l([[14, 48], [50, 82], [86, 48]], 14)]]),
};

// ---------- a part read back as dots ----------
const MASK = 64, CELL = 5, cache = new Map();
let mk = null, mg = null;
function alpha(fn, t) {
  if (!mk) { mk = document.createElement('canvas'); mk.width = mk.height = MASK; mg = mk.getContext('2d', { willReadFrequently: true }); }
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, MASK, MASK); mg.setTransform(MASK / 100, 0, 0, MASK / 100, 0, 0);
  mg.fillStyle = mg.strokeStyle = '#fff'; mg.globalAlpha = 1; mg.globalCompositeOperation = 'source-over';
  fn(D(mg), t);
  const d = mg.getImageData(0, 0, MASK, MASK).data, out = new Float32Array(MASK * MASK);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] / 255;
  return out;
}
// key -> [{ col, edge, inside }] per part; a moving icon is read 15 times a second of its loop, once:
// the frames repeat (without a loop it would be read again 15 times a second, forever)
export const frameOf = (ic, t) => {
  if (!ic.moves) return 0;
  if (!ic.loop) return Math.round(t * 15) / 15;
  const n = Math.max(1, Math.round(ic.loop * 15));
  return ((Math.round(t * 15) % n + n) % n) * ic.loop / n;
};
function dotsOf(key, t) {
  const ic = SHAPES[key], tk = frameOf(ic, t), ck = key + '|' + tk;
  if (cache.has(ck)) return cache.get(ck);
  const masks = ic.parts.map(([, fn]) => alpha(fn, tk));
  const parts = masks.map((m, p) => {
    const on = (i, j) => { const k = j * MASK + i; if (m[k] < 0.5) return false; for (let q = p + 1; q < masks.length; q++) if (masks[q][k] >= 0.5) return false; return true; };
    const edge = [], inside = [], taken = new Set();
    for (let j = 1; j < MASK - 1; j++) for (let i = 1; i < MASK - 1; i++) {
      if (!on(i, j)) continue;
      if (on(i - 1, j) && on(i + 1, j) && on(i, j - 1) && on(i, j + 1)) continue;
      const k = `${Math.floor(i / CELL)},${Math.floor(j / CELL)}`; if (taken.has(k)) continue; taken.add(k); edge.push([i / MASK - 0.5, j / MASK - 0.5]);
    }
    for (let j = 2; j < MASK; j += CELL) for (let i = 2; i < MASK; i += CELL) if (on(i, j)) inside.push([i / MASK - 0.5, j / MASK - 0.5]);
    return { col: hex(COL[ic.parts[p][0]]), edge, inside };
  });
  if (cache.size > 3000) { for (const k of cache.keys()) if (!k.endsWith('|0')) cache.delete(k); }   // the loops' frames: about 1,600
  cache.set(ck, parts);
  return parts;
}

// draw one icon filling a w x w box at (x, y) = its middle; dim for a button that can't be used now.
// Dots of one colour go in one path and one fill (was a fill a dot and a gradient a glow: about 700 fills
// and 200 gradients a frame for the HUD); the light running round is taken in eighths so dots share colours,
// and each glow is two see-through discs under the dots.
const glows = new Map(), dots = new Map();
const put = (m, style, x, y, r) => { let l = m.get(style); if (!l) m.set(style, (l = [])); l.push(x, y, r); };
const fillAll = (g, m) => { for (const [style, l] of m) { if (!l.length) continue; g.fillStyle = style; g.beginPath(); for (let i = 0; i < l.length; i += 3) { g.moveTo(l[i] + l[i + 2], l[i + 1]); g.arc(l[i], l[i + 1], l[i + 2], 0, TAU); } g.fill(); l.length = 0; } };
// part: 'all' (the default), 'base' (everything with no light running: kept as a picture, below) or 'run'
// (only the edge dots the light is on now, drawn over the base)
// turn: where the light is, in radians (else it follows t)
export function drawIcon(g, key, x, y, w, t, dim = false, part = 'all', turn = t * 2.5) {
  if (!SHAPES[key]) return;
  const R = w / 1.5, glow = !dim && w > 20;
  for (const { col, edge, inside } of dotsOf(key, t)) {
    if (part !== 'run') for (const [u, v] of inside) put(dots, rgba(col, dim ? 0.08 : 0.3), x + u * w, y + v * w, R * 0.035);
    for (const [u, v] of edge) {
      const run = part === 'base' ? 0 : Math.round(8 * Math.pow(Math.max(0, Math.sin(Math.atan2(v, u) - turn)), 12)) / 8;   // the light running round
      if (part === 'run' && !run) continue;
      const a = dim ? 0.3 : 0.86 + 0.14 * run, px = x + u * w, py = y + v * w;   // a bit less see-through than drawn one by one: overlapping dots in one path no longer add up
      if (glow) { put(glows, rgba(col, 0.1 * a), px, py, R * 0.14); put(glows, rgba(col, 0.16 * a), px, py, R * 0.085); }
      put(dots, rgba(mix(col, [255, 255, 255], run * 0.7), a), px, py, R * (0.065 + 0.025 * run));
    }
  }
  fillAll(g, glows); fillAll(g, dots);
  if (glows.size + dots.size > 500) { glows.clear(); dots.clear(); }
}

// ---------- icons in text ----------
export const RES_KEYS = ['ore', 'ice', 'gas', 'energy', 'crystal', 'antimatter'];
// the map's bonuses and loose items by icon key (Phex: "some icons are seriously colorless and simple"): drawn as
// coloured dot icons on the map too, no glyphs; a flagship modifier's key is its id (shift, pierce, guard, jam, burst)
export const BONUS_ICON = Object.freeze({ ships: 'ships', repair: 'heal', recharge: 'recharge', overcharge: 'overcharge', fortify: 'fortify', double: 'double', mod: 'modifier' });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// an icon inside a line of text
export const ti = (key) => `<i class="ti" data-ic="${key}" aria-label="${esc(SHAPES[key]?.name || key)}"></i>`;
// a resource: its icon, the number and (in a description) the word, all in its colour
export function res(key, n, word = false) {
  const num = n == null ? '' : (typeof n === 'number' ? (Math.round(n * 10) / 10) : n);
  return `<span class="tr" style="color:${SHAPES[key].col}">${ti(key)}${num}${word ? `${num === '' ? '' : ' '}${key}` : ''}</span>`;
}
// every element with data-ic under root gets its icon (an <i class="ti"> in text, a tab, a key)
export function dotIcons(root) {
  for (const el of root.querySelectorAll('[data-ic]')) if (SHAPES[el.dataset.ic]) dotIcon(el, el.dataset.ic);
}
// text with :key: marks turned into icons, and "24 ore" into a resource in its colour (the HTML is escaped first)
export function iconText(text) {
  return esc(text)
    .replace(/:([a-z][a-z0-9-]*):/g, (m, k) => (SHAPES[k] ? ti(k) : m))
    .replace(/(\+?-?\d+(?:\.\d+)?)\s+(ore|ice|gas|energy|crystal|antimatter)\b/g, (m, n, k) => res(k, n, true));
}

// ---------- icons on buttons ----------
// Only icons on screen are drawn each tick (Phex: "chat open slows down extreme": every line of an
// open chat had a 🎯 icon, eighty of them redrawn with a layout read each, 17 -> 96 ms a frame).
// An IntersectionObserver keeps `seen`: hidden ones and ones scrolled out of a list stay still.
const live = new Set(), seen = new Set();
const watch = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => {
  const t = now();
  for (const e of es) { if (e.isIntersecting) { seen.add(e.target); draw(e.target, t, true); } else seen.delete(e.target); }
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
  if (!live.has(cv)) { live.add(cv); if (watch) watch.observe(cv); else seen.add(cv); sizer?.observe(cv); }
  start();
  draw(cv, now(), true);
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
// Each tick an icon is its base picture (all its dots and glows without the running light, kept per key,
// size, dim, sign and shape frame) and on it only the few edge dots the light is on now (Phex: "yes" to making
// the HUD's icons cheap: they drew about 1,000 dots and read every icon's size 15 times a second).
// The sizes come from a ResizeObserver, not a layout read a draw.
const bases = new Map(), size = new WeakMap();
const sizer = typeof ResizeObserver === 'function' ? new ResizeObserver((es) => { for (const e of es) size.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); }) : null;
const BASES_MAX = 400;
function baseOf(key, t, W, H, dpr, dim, sign) {
  const ic = SHAPES[key], sc = sign && SHAPES[sign], k = `${key}|${frameOf(ic, t)}|${sign || ''}|${sc ? frameOf(sc, t) : 0}|${W}x${H}|${dpr}|${dim ? 1 : 0}`;
  let c = bases.get(k);
  if (c) { bases.delete(k); bases.set(k, c); return c; }   // kept newest last: the oldest go first
  c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawIcon(g, key, W / 2, H / 2, Math.min(W, H), t, dim, 'base');
  if (sc) drawIcon(g, sign, W / 2, H / 2, Math.min(W, H) * 1.08, t, false, 'base');
  bases.set(k, c);
  if (bases.size > BASES_MAX) bases.delete(bases.keys().next().value);
  return c;
}
// One whole round of an icon, light and all, kept as pictures: each is drawn the first time it is due, after that an
// icon on a button is one copied picture a tick. A still icon's round is the light's (2.5 s); a moving one's is its loop,
// in which the light goes round a whole number of times, so the two end together. REELS_MAX: bytes of pictures; an icon
// that finds no room is put together each tick from its base and its lit dots, as one under a sign is.
const reels = new Map(), REELS_MAX = 24e6, LIGHT = TAU / 2.5; let reelBytes = 0;
export const roundOf = (ic) => { const len = (ic.moves && ic.loop) || LIGHT; return { len, n: Math.max(1, Math.round(len * 15)), turns: Math.max(1, Math.round(len / LIGHT)) }; };
function reelOf(key, W, H, dpr, dim, ms) {
  const ic = SHAPES[key]; if (ic.moves && !ic.loop) return null;
  const k = `${key}|${W}x${H}|${dpr}|${dim ? 1 : 0}`; let r = reels.get(k);
  if (!r) {
    const o = roundOf(ic), w = Math.round(W * dpr), h = Math.round(H * dpr), bytes = w * h * 4 * o.n;
    if (reelBytes + bytes > REELS_MAX) for (const [id, x] of reels) if (ms - x.used > 5000) { reels.delete(id); reelBytes -= x.bytes; } // not on screen any more
    if (reelBytes + bytes > REELS_MAX) return null;
    const cols = Math.min(o.n, Math.max(1, Math.floor(2048 / w))), c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(o.n / cols) * h;
    r = { ...o, key, W, H, w, h, dpr, dim, cols, c, g: c.getContext('2d', { willReadFrequently: true }), done: new Uint8Array(o.n), bytes, used: ms };
    reels.set(k, r); reelBytes += bytes;
  }
  r.used = ms; return r;
}
const frameAt = (r, t) => ((Math.floor(t / r.len * r.n) % r.n) + r.n) % r.n;
function still(r, i) { // picture i of the round, drawn if it is not there yet
  const x = i % r.cols * r.w, y = Math.floor(i / r.cols) * r.h;
  if (!r.done[i]) { r.done[i] = 1; r.g.setTransform(r.dpr, 0, 0, r.dpr, x, y); drawIcon(r.g, r.key, r.W / 2, r.H / 2, Math.min(r.W, r.H), i * r.len / r.n, r.dim, 'all', i / r.n * r.turns * TAU); }
  return [r.c, x, y, r.w, r.h, 0, 0, r.w, r.h];
}
function draw(cv, t, fresh = false) {
  let sz = size.get(cv);
  if (!sz || fresh) { sz = { w: cv.clientWidth, h: cv.clientHeight }; size.set(cv, sz); }
  const { w, h } = sz;
  if (!w || !h) return false;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext('2d'), b = cv.parentElement, sign = cv.dataset.sign, dim = !!(b && (b.disabled || b.classList.contains('used'))) || sign === 'nope';
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const reel = sign && SHAPES[sign] ? null : reelOf(cv.dataset.icon, w, h, dpr, dim, t * 1000);
  if (reel) { g.drawImage(...still(reel, frameAt(reel, t))); return true; }
  g.drawImage(baseOf(cv.dataset.icon, t, w, h, dpr, dim, sign && SHAPES[sign] ? sign : ''), 0, 0);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawIcon(g, cv.dataset.icon, w / 2, h / 2, Math.min(w, h), t, dim, 'run');
  // a sign over the icon, in the same canvas (Phex: "the forbidden signs are flickering. guess icons need to be
  // rendered joined"): a second canvas shown and hidden on its own missed frames
  if (sign && SHAPES[sign]) drawIcon(g, sign, w / 2, h / 2, Math.min(w, h) * 1.08, t, false, 'run');
  return true;
}
// Each icon 15 times a second, plenty for a light going round, but never all of them in one frame: they take
// turns, a few a frame (Brawl on a 120 Hz phone: seven icons at once were longer than the fight itself, and that
// frame came late, 15 times a second).
const EVERY = 1000 / 15;
let raf = 0, last = 0, swept = 0, owed = 0, spent = 0;
function start() { if (!raf) raf = requestAnimationFrame(tick); }
function tick(ms) {
  raf = 0; const t0 = performance.now();
  if (ms - swept >= EVERY) { swept = ms; for (const cv of live) if (!cv.isConnected) { live.delete(cv); seen.delete(cv); watch?.unobserve(cv); sizer?.unobserve(cv); } }
  owed = Math.min(seen.size, owed + seen.size * Math.max(0, ms - last) / EVERY); last = ms;
  const n = Math.floor(owed); owed -= n;
  if (n && !document.hidden) {
    const turn = []; for (const cv of seen) { if (turn.length === n) break; turn.push(cv); }
    for (const cv of turn) { draw(cv, ms / 1000); seen.delete(cv); seen.add(cv); } // to the back of the row
  }
  spent += performance.now() - t0;
  if (live.size) start();
}
// ms the icons took since the last ask (a page's frame counter shows it, ui/fps.js)
export function iconTime() { const ms = spent; spent = 0; return ms; }
export const __icons = { live, seen, dotsOf, COL, cache, bases, reels, still, reelOf, room: () => reelBytes };
