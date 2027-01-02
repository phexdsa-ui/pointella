// Last Man Standing: the flags on the map, drawn and planted (docs/lms/flags.md; the rules' part is marks.js).
//
//   drawFlag(ctx, sx, sy, f, t)      one flag of dots at a spot of the screen, its cloth waving; f: { kind, icon, n, name, time: ['7:40', '.28'],
//                                    line, sub, counts: [[icon, '2'], …], on (a ring round what it stands on, its radius in px), ghost }
//   flagBox(sx, sy, f)               where its cloth is: what a tap takes hold of
//   const fl = createFlags(ui, { kept, here, partner })     the Flag key's ring, the see-through flag to drag, the event's time, a planted flag's ring
//     fl.open(w)      the ring with the kinds round a spot of the map (the Flag key: the middle of what you see)
//     fl.list(now)    the flags you see, as drawFlag wants them, with x, y on the map
//     fl.shown()      the same as they are drawn: those of one kind that stand close are one, { many: [flags] }, and words only where there is room
//     fl.tap(sx, sy)  true: that was a flag, its ring is open; the second tap on it does what the flag is for
//     fl.grab / drag / drop(e)   the see-through flag under the finger
//     fl.draw(ctx, S, z, t)  fl.frame(t)  fl.close()  fl.groups()  for the Overview, by who set them  fl.full()  the words when 30 are kept
import { BRAND } from '../../ui/brand.js';
import { drawIcon, dotIcons, ti } from '../../ui/icons.js';
import { race, clock, timeOfDay, t as txt, tn as txn, language } from '../../ui/text.js';
import { createAimRing } from './aim-ring.js';
import { insets } from './hud.js';
import { MARK_EVENTS, MARK_EACH, EVENT_AHEAD } from './marks.js';
import { KEEP_MAX, xyText } from './places.js';
import { longTag, FLEDGE_TAG } from './wings.js';

const C = BRAND.color, TAU = Math.PI * 2, BG = 'Bungee, Fredoka, system-ui', FR = 'Fredoka, system-ui';
export const FLAG_COLOUR = Object.freeze({ own: C['mood-mint'], event: C['mood-amber'], tp: C['mood-sky'], rally: C['mood-lilac'], prime: C.bad, defend: C.dot });
export const FLAG_KINDS = ['own', 'event', 'rally', 'tp', 'defend', 'prime'];
const ICON = { own: 'place', prime: 'attack', defend: 'defend', rally: 'attack' };
const NAME = { own: () => txt('My flag'), event: () => txt('Event'), rally: () => txt('Rally'), tp: () => txt('Teleport here'), prime: () => txt('Primary target'), defend: () => txt('Defend') };
const SHORT = { own: () => txt('My flag'), event: () => txt('Event'), rally: () => txt('Rally'), tp: () => txt('Teleport'), prime: () => txt('Target'), defend: () => txt('Defend') };
const POLE = 54, COLS = 11, ROWS = 7, STEP = 4.1, ON_R = 46, FOOT = 22;   // FOOT: px round its foot that are the flag's too, when it stands on nothing (choice)

function ring(x, sx, sy, r, colour, n, size, spin, a = 1) {
  x.globalAlpha = a; x.fillStyle = colour; x.beginPath();
  for (let k = 0; k < n; k++) { const q = k / n * TAU + spin, px = sx + Math.cos(q) * r, py = sy + Math.sin(q) * r, s = size * (k % 3 ? 0.75 : 1.2); x.moveTo(px + s, py); x.arc(px, py, s, 0, 7); }
  x.fill();
}
function label(x, s, px, py, font, colour, align = 'center') {
  x.font = font; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4;
  x.strokeStyle = 'rgba(5,7,15,.9)'; x.strokeText(s, px, py); x.fillStyle = colour; x.fillText(s, px, py);
}
const footOf = (sy, f) => sy - (f.on ? f.on + 6 : 0);
export function flagBox(sx, sy, f) { const y = footOf(sy, f); return { left: sx - 6, right: sx + 5 + COLS * STEP + 6, top: y - POLE - 6, bottom: y - POLE + ROWS * STEP + 10 }; }

// ---------- many of them (docs/lms/flags.md, "Many players") ----------
export const NEAR = 58;   // px between two feet: closer, and two flags of a kind are one (choice)
// px: { sx, sy } on each flag. One near any of a bunch belongs to it, so a row or a block of places is one flag; it hangs on the zoom alone, never on where you look
export function bundle(flags, keep = () => false) {
  const out = [];
  for (const f of flags) {
    const near = keep(f) ? [] : out.filter((q) => q.kind === f.kind && !q.alone && q.of.some((o) => Math.hypot(o.sx - f.sx, o.sy - f.sy) < NEAR));
    if (!near.length) { out.push({ kind: f.kind, of: [f], alone: keep(f) }); continue; }
    near[0].of.push(f);
    for (const q of near.slice(1)) { near[0].of.push(...q.of); out.splice(out.indexOf(q), 1); }   // it joins two bunches
  }
  const mid = (of, k) => of.reduce((n, q) => n + q[k], 0) / of.length;
  return out.map(({ kind, of }) => (of.length === 1 ? of[0] : { kind, many: of, on: 0, name: SHORT[kind](), sub: kind === 'tp' ? txt('{n} free', { n: of.filter((q) => q.free).length }) : '', x: mid(of, 'x'), y: mid(of, 'y'), sx: mid(of, 'sx'), sy: mid(of, 'sy') }));
}
// which words have room: the more pressing flag speaks first, and says all of it, else its time (a rally: its counts), else nothing
const FIRST = ['rally', 'prime', 'defend', 'event', 'tp', 'own'], hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
export function roomFor(flags, keep = () => false) {
  const cloth = flags.map((f) => flagBox(f.sx, f.sy, f)), taken = [], wide = (s, px) => (s ? String(s).length * px : 0);
  const free = (box, me) => !taken.some((q) => hits(q, box)) && !cloth.some((q, i) => i !== me && hits(q, box));
  const order = flags.map((f, i) => i).sort((a, b) => keep(flags[b]) - keep(flags[a]) || FIRST.indexOf(flags[a].kind) - FIRST.indexOf(flags[b].kind) || a - b), out = [...flags];
  for (const i of order) {
    const f = flags[i], mid = f.sx + 5 + COLS * STEP / 2, top = cloth[i].top, box = (q) => { const w = Math.max(q.counts ? 96 : 0, wide(q.line, 6.2), q.time ? wide(q.time.join(''), 10) : 0, wide(q.name, 7.2)) / 2, h = (q.counts ? 18 : 0) + (q.line ? 15 : 0) + (q.time ? 16 : 0) + (q.name ? 16 : 0); return { left: mid - w, right: mid + w, top: top - h, bottom: top }; };
    const less = { ...f, name: '', line: '', time: f.counts ? null : f.time }, say = keep(f) ? f : [f, less].find((q) => free(box(q), i)) ?? { ...less, time: null, counts: null };
    if (say.name || say.time || say.counts || say.line) taken.push(box(say));
    const w = wide(f.sub, 6.5) / 2, foot = { left: f.sx - w, right: f.sx + w, top: f.sy + 22, bottom: f.sy + 38 }, under = f.sub && (keep(f) || free(foot, i)); if (under) taken.push(foot);
    out[i] = { ...say, sub: under ? f.sub : '' };
  }
  return out;
}

export function drawFlag(x, sx, sy, f, t) {
  const c = FLAG_COLOUR[f.kind], a = f.ghost ? 0.75 : 1, foot = footOf(sy, f);
  if (f.on) ring(x, sx, sy, f.on, c, 28, 2.2, t * (f.kind === 'prime' ? -0.4 : 0.25), a);
  else ring(x, sx, sy, 17, c, 20, 1.7, t * 0.5, a);
  if (f.kind === 'prime' && f.on) {   // it closes in, and four marks of a sight
    const u = (t * 0.8) % 1; ring(x, sx, sy, f.on * (1.5 - 0.5 * u), c, 26, 1.6, 0, a * u * 0.8);
    x.globalAlpha = a; x.fillStyle = C.ink; x.beginPath();
    for (let q = 0; q < 4; q++) for (let j = 0; j < 3; j++) { const px = sx + Math.cos(q * TAU / 4) * (f.on + 6 + j * 5), py = sy + Math.sin(q * TAU / 4) * (f.on + 6 + j * 5); x.moveTo(px + 1.9, py); x.arc(px, py, 1.9, 0, 7); }
    x.fill();
  }
  x.globalAlpha = a; x.fillStyle = '#b9c6e8'; x.beginPath();
  for (let j = 0; j <= POLE / 4; j++) { x.moveTo(sx + 1.7, foot - j * 4); x.arc(sx, foot - j * 4, 1.7, 0, 7); }
  x.fill(); x.fillStyle = c;
  for (let i = 0; i < COLS; i++) {   // the cloth, a wave running out from the pole
    const w = Math.sin(t * 4 - i * 0.62), px = sx + 5 + i * STEP;
    x.globalAlpha = a * (0.81 + 0.19 * w); x.beginPath();
    for (let j = 0; j < ROWS; j++) { if (f.kind === 'rally' ? Math.abs(j - 3) > 3.4 * (1 - i / COLS) + 0.2 : i > COLS - 3 && Math.abs(j - 3) < i - (COLS - 3)) continue; const py = foot - POLE + 3 + j * STEP + w * (i / COLS) * 3.2, r = 1.7 + 0.25 * w; x.moveTo(px + r, py); x.arc(px, py, r, 0, 7); }
    x.fill();
  }
  x.globalAlpha = a;
  const cx = sx + 5 + (f.kind === 'rally' ? 3 : 4.6) * STEP, cy = foot - POLE + 3 + 3 * STEP + Math.sin(t * 4 - 3) * 1.2;
  if (f.n != null) label(x, String(f.n), cx, cy + 1, `400 19px ${BG}`, '#fff');
  else { x.fillStyle = 'rgba(5,7,15,.72)'; x.beginPath(); x.arc(cx, cy, 10.5, 0, 7); x.fill(); drawIcon(x, f.icon ?? ICON[f.kind], cx, cy, 17, t); }
  if (f.many) {   // how many they are, a disc at the cloth's corner
    const px = sx + 5 + COLS * STEP, py = foot - POLE + 2; x.fillStyle = C['night-900']; x.beginPath(); x.arc(px, py, 11, 0, 7); x.fill(); x.lineWidth = 1.6; x.strokeStyle = c; x.stroke(); label(x, String(f.many.length), px, py + 1, `400 13px ${BG}`, '#fff');
  }
  const mid = sx + COLS * STEP / 2; let y = foot - POLE - 10;
  if (f.counts) {   // a rally: how many players, how many fleets in their place of all that come
    x.font = `400 13px ${BG}`; const ws = f.counts.map(([, s]) => 20 + x.measureText(s).width), all = ws.reduce((p, q) => p + q, 0) + 10 * (ws.length - 1); let px = mid - all / 2;
    f.counts.forEach(([ic, s], k) => { x.fillStyle = 'rgba(5,7,15,.72)'; x.beginPath(); x.arc(px + 8, y, 10, 0, 7); x.fill(); drawIcon(x, ic, px + 8, y, 17, t); label(x, s, px + 20, y + 0.5, `400 13px ${BG}`, C.ink, 'left'); px += ws[k] + 10; }); y -= 18;
  }
  if (f.line) { label(x, f.line, mid, y, `500 12px ${FR}`, C.ink); y -= 15; }
  if (f.time) {
    const [m, h] = f.time; x.font = `400 15px ${BG}`; const w = x.measureText(m).width, l = mid - (w + (h ? 20 : 0)) / 2;
    label(x, m, l, y, `400 15px ${BG}`, '#fff', 'left'); if (h) label(x, h, l + w + 1, y + 1.5, `400 10.5px ${BG}`, C['mood-amber'], 'left'); y -= 16;
  }
  if (f.name) label(x, f.name, mid, y, `500 13px ${FR}`, c);
  if (f.sub) label(x, f.sub, sx, sy + 30, `500 12px ${FR}`, C.ink);
  x.globalAlpha = 1;
}

// when an event starts: '16:05' today, 'Mon 16:05' on another day
export const startsAt = (at, now = Date.now()) => (new Date(at).toDateString() === new Date(now).toDateString() ? '' : `${new Date(at).toLocaleDateString(language(), { weekday: 'short' })} `) + timeOfDay(at);
// how an event stands: its three lines
export function eventLines(m, now = Date.now()) {
  if (now >= m.at) return { time: [txt('On now')], line: '' };
  return { time: [startsAt(m.at, now)], line: `${txt('{time} UTC', { time: timeOfDay(m.at, { utc: true }) })}, ${txt('in {time}', { time: clock((m.at - now) / 1000) })}` };
}

const RAD = Math.PI / 180, DAY = 1440, QUARTER = 15;
export function createFlags(ui, { kept, here, partner = null, now = Date.now, doc = document }) {
  const { $ } = ui, box = $('flring'), ringOf = createAimRing(box);
  let at = null, kind = null, picked = null, first = null, hold = null, what = 'meet', day = 0, min = 0, mine = [], game = null, seenT = -1, seenAt = 0;
  const me = () => ui.g.P(ui.ME), team = () => me()?.team;
  const own = () => { const sys = here(); if (sys !== null) return kept.list.filter((p) => p.sys === sys); if (game !== ui.g) { game = ui.g; mine = []; } return mine; };   // a battle's own flags end with it
  const left = (m) => { const t = performance.now(); if (seenT !== ui.g.T) { seenT = ui.g.T; seenAt = t; } return m.until - ui.g.T - Math.min(0.05, (t - seenAt) / 1000); };   // smooth between two ticks

  // ---------- what is there ----------
  const radius = (on) => Math.max(ON_R * 0.7, Math.min(90, (on.kind === 'fleet' || on.kind === 'pirate' ? 50 : on.kind === 'monster' ? 120 : 95) * ui.view.cam.z));
  function look(m) {
    const name = NAME[m.kind](), f = { id: m.id, kind: m.kind, x: m.x, y: m.y, on: m.on ? radius(m.on) : 0 };
    if (m.kind === 'event') return { ...f, icon: MARK_EVENTS[m.what].icon, name: MARK_EVENTS[m.what].name(), ...eventLines(m, now()) };
    if (m.kind === 'tp') return { ...f, n: m.n, free: m.who == null, sub: m.who == null ? txt('free') : m.who === ui.ME ? txt('You') : ui.g.P(m.who).name, time: race(left(m)) };
    if (m.kind === 'rally') { const n = ui.g.rallyCount(m); return { ...f, name, time: race(left(m)), counts: [['people', String(n.players)], ['ships', n.there < n.fleets ? `${n.there} / ${n.fleets}` : String(n.fleets)]] }; }   // Phex: "number of players + fleets"
    return { ...f, name, time: race(left(m)) };
  }
  const list = () => [...own().map((p) => ({ kind: 'own', x: p.x, y: p.y, name: p.name || '', own: p })), ...ui.g.marksFor(team(), now()).map(look)];
  const isPicked = (f) => !!picked && (f.own ? f.own === picked.own : f.id != null && f.id === picked.id);   // the one in hand stays itself
  const shown = () => roomFor(bundle(list().map((f) => { const s = ui.view.toScreen(f.x, f.y); return { ...f, sx: s.x, sy: s.y }; }), isPicked), isPicked);
  const NEAREST = 1.2;   // as near as a tap on several goes
  // a tap on several: near enough to see each. They stand on one spot: one after the other
  function spread(f) {
    const xs = f.many.map((q) => q.x), ys = f.many.map((q) => q.y), v = ui.view, wide = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1), z = Math.min(NEAREST, 0.5 * Math.min(v.size.W, v.size.H) / wide);
    if (z < v.cam.z * 1.15) { pick(f.many[0]); return; }
    close(); v.cam.x = (Math.min(...xs) + Math.max(...xs)) / 2; v.cam.y = (Math.min(...ys) + Math.max(...ys)) / 2; v.cam.z = z; ui.clampCam();
  }

  // ---------- planting ----------
  // what the see-through flag stands on: the nearest enemy, monster or pirate for a target, a mothership or structure of the team for Defend
  function under(w) {
    const g = ui.g, reach = Math.max(110, 34 / ui.view.cam.z), mates = kind === 'defend';
    const from = mates ? [['ms', g.players.filter((p) => p.team === team() && !p.away && !p.defeated)], ['struct', (g.structs ?? []).filter((s) => s.team === team())]]
      : [['ms', g.players.filter((p) => g.hostile(p.id, ui.ME) && !p.away && !p.defeated)], ['fleet', g.fleets.filter((f) => f.ships > 0 && f.state !== 'home' && g.hostile(f.owner, ui.ME))], ['monster', g.monsters.filter((m) => m.alive)], ['pirate', g.pirates ?? []]];
    let best = null, bd = reach;
    for (const [k, all] of from) for (const o of all) { const d = Math.hypot(o.x - w.x, o.y - w.y); if (d < bd) { bd = d; best = { kind: k, id: o.id, x: o.x, y: o.y }; } }
    return best;
  }
  const ghost = () => { const on = kind === 'prime' || kind === 'defend' ? under(at) : null; return { on, x: on?.x ?? at.x, y: on?.y ?? at.y }; };
  function when() { const d = new Date(now()); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, 0, min).getTime(); }
  function firstWhen() { const d = new Date(now()); day = 0; min = Math.ceil((d.getHours() * 60 + d.getMinutes() + 15) / 30) * 30; if (min >= DAY) { min -= DAY; day = 1; } }
  function open(w) {
    if (ui.mode) ui.setMode(null);
    ui.closeAim(); ui.closeRing(); ui.placeCard.close();
    kind = null; picked = null; at = { x: w.x, y: w.y };
    const chill = ui.g.mode === 'chill', kinds = FLAG_KINDS.filter((k) => k !== 'event' || chill), n = kinds.length + 1;
    ringOf.show('flags', [...kinds.map((k, i) => ({ id: k, icon: `fl-${k}`, word: SHORT[k](), a: -Math.PI / 2 + i / n * TAU, run: () => start(k) })), { id: 'close', icon: 'close', word: txt('Close'), a: -Math.PI / 2 + (n - 1) / n * TAU, run: close }]);
    frame(performance.now() / 1000);
  }
  const SAY = { own: () => txt('Only you see it. Drag it where you want it'), event: () => txt('Drag it where it starts, and set the time'), rally: () => txt('Fleets gather here for an attack. Drag it where you want it'), tp: () => txt('A place for one player. Drag it where you want it'), prime: () => txt('Drag it onto an enemy, a monster or a pirate'), defend: () => txt('Drag it onto a station, or anywhere') };
  const full = () => txt('{n} flags of your own is all this phone keeps: take one down', { n: KEEP_MAX }), ownFull = () => (here() === null ? own().length >= KEEP_MAX : kept.full);
  function start(k) {
    const why = k === 'own' ? (ownFull() ? full() : null) : k === 'defend' ? null : ui.g.mayPlant(ui.ME, k);   // said before the flag is dragged about; Defend may only renew one
    if (why) { close(); ui.hint(why, 2600); return; }
    kind = k; const w = at; ui.setMode('flag', SAY[k]()); at = w; kind = k;
    if (k === 'event') { const s = ui.view.toScreen(w.x, w.y); if (innerHeight > innerWidth && innerHeight < 720) at = ui.view.toWorld(s.x, Math.min(s.y, innerHeight / 2 - 50));   // room for the time under it
      firstWhen(); sheet.hidden = false; paint(); }
    frame(performance.now() / 1000);
  }
  function plant() {
    const s = ghost(); let r;
    if (kind === 'own') {
      const p = { sys: here(), x: s.x, y: s.y };
      if (p.sys === null) { own(); mine.push({ ...p, name: '' }); r = { ok: true }; } else r = kept.add(p) ? { ok: true } : { ok: false, why: txt('there is one already') };
    } else r = ui.g.plant(ui.ME, kind, s.x, s.y, kind === 'event' ? { at: when(), left: Math.round((when() - now()) / 1000), what } : { on: s.on && { kind: s.on.kind, id: s.on.id } });
    if (!r.ok) { ui.hint(r.why, 2600); return; }
    const k = kind; ui.setMode(null);
    ui.hint(k === 'rally' ? txt('The rally stands. Tap it to join') : k === 'own' ? txt('Your flag stands. Tap it to take it down') : txt('{flag}: your team sees it', { flag: NAME[k]() }), 2200);
  }
  function plantRing() {
    const s = ghost(), bad = kind === 'prime' && !s.on || kind === 'event' && when() < now() + 60000;
    ringOf.show('plant', [{ id: 'go', icon: 'ok', word: bad ? (kind === 'event' ? txt('Too early') : txt('Not here')) : txt('Plant it'), main: true, off: bad, a: 42 * RAD, run: plant }, { id: 'no', icon: 'close', word: txt('Cancel'), a: 138 * RAD, run: () => ui.setMode(null) }]);
  }

  // ---------- a planted one ----------
  const same = (f) => (f.own ? own().includes(f.own) : ui.g.marks.some((m) => m.id === f.id));
  function pick(f) { ui.closeAim(); ui.closeRing(); ui.placeCard.close(); if (ui.mode) ui.setMode(null); at = null; kind = null; picked = f; frame(performance.now() / 1000); }
  function pickedRing() {
    const m = ui.g.marks.find((q) => q.id === picked.id), items = [], fly = [...ui.view.selected].filter((id) => ui.g.F(id)?.ships > 0);
    const by = m && ui.g.P(m.by), down = !m || m.by === ui.ME || !by || by.away || by.bot || by.defeated;
    if (m?.kind === 'tp') {
      const taken = m.who != null && m.who !== ui.ME;
      items.push({ id: 'claim', icon: m.who === ui.ME ? 'ok' : 'fl-tp', word: m.who === ui.ME ? txt('Give it back') : taken ? ui.g.P(m.who).name : txt('Take it'), main: m.who !== ui.ME, off: taken, run: () => { const r = ui.g.claim(ui.ME, m.id); if (!r.ok) ui.hint(r.why); else if (r.on) ui.hint(txt('Place {n} is yours. Teleport brings you there', { n: m.n }), 2600); } });
      items.push({ id: 'jump', icon: 'teleport', word: txt('Teleport'), main: m.who === ui.ME, off: taken || !!me().tpTo, run: () => { close(); ui.tpOpen({ x: m.x, y: m.y }); } });
    }
    if (m?.kind === 'rally') {
      const inIt = m.in.some((i) => i.pid === ui.ME);
      items.push({ id: 'join', icon: 'form', word: m.attack ? txt('It starts') : inIt ? txt('Send the rest') : txt('Join'), main: !inIt, off: !!m.attack, run: () => { const r = ui.g.join(ui.ME, m.id); close(); ui.hint(r.ok ? txn(r.sent, '{n} fleet flies to the rally', '{n} fleets fly to the rally') : r.why, 2600); } });
      if (inIt) items.push({ id: 'quit', icon: 'away', word: txt('Leave'), run: () => { ui.g.quitRally(ui.ME); close(); ui.hint(txt('Out of the rally. Your fleets stay where they are')); } });
    } else if (m?.kind !== 'tp' || fly.length) {   // what the flag is for: Attack, Defend, else Fly there. Attack and Defend take all free fleets when none is picked (choice)
      const all = m?.kind === 'prime' || m?.kind === 'defend', go = fly.length || !all ? fly : me().fleets.filter((f) => f.ships > 0 && !f.battle && !(f.retreat > 0)).map((f) => f.id);
      items.push({ id: 'fly', icon: m?.kind === 'prime' ? 'attack' : m?.kind === 'defend' ? 'defend' : 'send', word: !go.length ? txt('No fleet picked') : m?.kind === 'prime' ? txt('Attack') : m?.kind === 'defend' ? txt('Defend') : txt('Fly there'), main: !items.length, off: !go.length, run: () => {
        const r = ui.g.send(ui.ME, go, m?.on && (m.kind === 'prime' || m.on.kind === 'ms') ? (m.on.id === ui.ME && m.on.kind === 'ms' ? { kind: 'home' } : { ...m.on }) : { kind: 'point', x: picked.x, y: picked.y }); close(); ui.hint(r.ok ? txn(r.sent, '{n} fleet on the way', '{n} fleets on the way') : r.why); } });
    }
    if (down) items.push({ id: 'down', icon: 'takedown', word: txt('Take down'), run: () => { if (picked.own) { if (picked.own.sys === null) mine = mine.filter((p) => p !== picked.own); else kept.drop(picked.own); } else { const r = ui.g.unplant(ui.ME, picked.id); if (!r.ok) ui.hint(r.why); } close(); } });
    items.push({ id: 'close', icon: 'close', word: txt('Close'), run: close });
    items.forEach((it, i) => { it.a = -Math.PI / 2 + i / items.length * TAU; });
    ringOf.show('flag', items); first = items.find((it) => it.main && !it.off) ?? null;
  }
  function tap(sx, sy) {
    const all = shown().reverse(), on = (f) => { const b = flagBox(f.sx, f.sy, f); return sx > b.left && sx < b.right && sy > b.top && sy < b.bottom || !f.on && Math.hypot(sx - f.sx, sy - f.sy) < FOOT; }, hit = all.find((f) => isPicked(f) && on(f)) ?? all.find(on);
    if (hit?.many) { spread(hit); return true; }
    // the second tap does what the flag is for (Phex: "if i tap a flag its default action should be clear matching the flag")
    if (hit && picked && (hit.own ? hit.own === picked.own : hit.id === picked.id)) { if (first) first.run(); return true; }
    if (hit) { pick(hit); return true; }
    if (picked || (at && !kind)) close();   // elsewhere: the ring shuts, the touch does its own job
    return false;
  }

  // ---------- an event's time ----------
  const sheet = doc.createElement('div'); sheet.id = 'flWhen'; sheet.className = 'pt-panel'; sheet.hidden = true;
  const row = (id, a, b) => `<div class="fw-row" data-row="${id}"><button class="pt-key" data-d="-1" aria-label="${a}">‹</button><b></b><button class="pt-key" data-d="1" aria-label="${b}">›</button></div>`;
  sheet.innerHTML = `${row('what', txt('Before'), txt('Next'))}<span class="fw-at">${txt('Starts at')}</span><div class="fw-two">${row('day', txt('A day earlier'), txt('A day later'))}${row('time', txt('Earlier'), txt('Later'))}</div><small></small>`;
  box.after(sheet);
  const IDS = Object.keys(MARK_EVENTS), part = (id) => sheet.querySelector(`[data-row="${id}"] b`), put = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  function step(id, d) {
    if (id === 'what') what = IDS[(IDS.indexOf(what) + d + IDS.length) % IDS.length];
    if (id === 'day') day = Math.max(0, Math.min(EVENT_AHEAD / 86400 - 1, day + d));
    if (id === 'time') min = (min + d * QUARTER + DAY) % DAY;
    paint();
  }
  function paint() {
    const w = part('what'); if (w.dataset.k !== what) { w.dataset.k = what; w.innerHTML = `${ti(MARK_EVENTS[what].icon)}<span></span>`; w.lastChild.textContent = MARK_EVENTS[what].name(); dotIcons(w); }
    const s = when(), t0 = now();
    put(part('day'), day === 0 ? txt('Today') : day === 1 ? txt('Tomorrow') : new Date(s).toLocaleDateString(language(), { weekday: 'short', day: 'numeric' })); put(part('time'), timeOfDay(s));
    put(sheet.querySelector('small'), s < t0 + 60000 ? txt('That time is over') : `${txt('{time} UTC', { time: timeOfDay(s, { utc: true }) })}, ${txt('in {time}', { time: clock((s - t0) / 1000) })}`);
  }
  let again = 0;   // a held key goes on
  const stop = () => { clearInterval(again); again = 0; };
  for (const b of sheet.querySelectorAll('button')) {
    const go = () => step(b.parentElement.dataset.row, Number(b.dataset.d));
    b.addEventListener('click', () => { if (b.dataset.held) delete b.dataset.held; else go(); });
    b.addEventListener('pointerdown', () => { stop(); delete b.dataset.held; const t0 = performance.now(); again = setInterval(() => { if (performance.now() - t0 > 450) { b.dataset.held = '1'; go(); } }, 110); });
    for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, stop);
  }
  function placeSheet(p) {   // on the free side of the flag, between what you do on the left and the fleets on the right
    const e = insets(doc), W = innerWidth, H = innerHeight, up = H > W, edge = (sel, side, no) => { const r = [...doc.querySelectorAll(sel)].map((q) => q.getBoundingClientRect()).filter((q) => q.width); return r.length ? (side === 'right' ? Math.max(...r.map((q) => q.right)) + 8 : Math.min(...r.map((q) => q.left)) - 8) : no; };
    const L = up ? edge('#skills .pt-disc, #skills .lms-lbl', 'right', e.left) : e.left, R = edge('#side .fl', 'left', W - e.right);
    sheet.classList.toggle('narrow', up && R - L < 300); sheet.style.width = `${Math.min(300, R - L)}px`;
    const w = sheet.offsetWidth, h = sheet.offsetHeight; let x = p.x - w / 2, y;
    if (up) y = p.y + 116; else { x = p.x < (L + R) / 2 ? p.x + 130 : p.x - 130 - w; y = p.y - h / 2; }
    if (up) y = p.y > H * 0.6 ? p.y - 116 - h : Math.min(y, H - e.bottom - 50 - h);
    sheet.style.transform = `translate(${Math.round(Math.max(L, Math.min(R - w, x)))}px, ${Math.round(Math.max(e.top, Math.min(H - e.bottom - h, y)))}px)`;
  }

  // ---------- every frame ----------
  function close() { at = null; kind = null; picked = null; hold = null; sheet.hidden = true; stop(); ringOf.close(); if (ui.mode === 'flag') ui.setMode(null); }
  function frame(t) {
    if (!at && !picked) return;
    if (ui.g.over || picked && !same(picked)) { close(); return; }
    if (picked) { const m = !picked.own && ui.g.marks.find((q) => q.id === picked.id); if (m) { picked.x = m.x; picked.y = m.y; } pickedRing(); } else if (kind) plantRing();
    const s = picked ?? (kind ? ghost() : at), p = ui.view.toScreen(s.x, s.y);
    if (!kind && (p.x < -60 || p.y < -60 || p.x > innerWidth + 60 || p.y > innerHeight + 60)) { close(); return; }
    ringOf.place(p); ringOf.frame(t);
    if (!sheet.hidden) { paint(); placeSheet(p); }
  }
  let calls = null;   // events whose start was said, or was over when we came
  function said() {
    const all = ui.g.marksFor(team(), now()).filter((m) => m.kind === 'event'), t = now();
    if (calls?.g !== ui.g) calls = { g: ui.g, ids: new Set(all.filter((m) => m.at <= t).map((m) => m.id)) };
    for (const m of all) if (m.at <= t && !calls.ids.has(m.id)) { calls.ids.add(m.id); ui.hint(txt('{name} starts now', { name: MARK_EVENTS[m.what].name() }), 5000); }
  }
  // ---------- the Overview's lines: who set them ----------
  const rallyWord = (m) => { const n = ui.g.rallyCount(m); return n.players ? `${NAME.rally()}, ${txn(n.players, '{n} player', '{n} players')}, ${txn(n.fleets, '{n} fleet', '{n} fleets')}` : NAME.rally(); };
  // the same in icons and numbers: an event its kind and time, a place its number, a rally its people and fleets, else the station it is on
  function signs(m, mine) {
    if (m.kind === 'event') return [{ i: MARK_EVENTS[m.what].icon }, { t: startsAt(m.at, now()) }];
    if (m.kind === 'tp') return [{ no: m.n }, ...(m.who == null ? [] : [{ i: 'people' }, { t: m.who === ui.ME ? txt('You') : ui.g.P(m.who).name }])];
    if (m.kind === 'rally') { const n = ui.g.rallyCount(m); return [{ i: 'people' }, { t: n.players }, { i: 'ships' }, { t: n.there < n.fleets ? `${n.there} / ${n.fleets}` : n.fleets }]; }
    const on = m.on?.kind === 'ms' ? ui.g.P(m.on.id) : null;   // a station: whose
    return on ? [{ i: 'inside' }, { t: on.id === ui.ME ? txt('You') : on.name }] : mine ? [{ t: NAME[m.kind]() }] : [];
  }
  function groups() {
    const list = ui.g.marksFor(team(), now()).slice().sort((a, b) => (b.kind === 'rally') - (a.kind === 'rally')), far = here() !== null;
    const line = (m) => {
      const p = ui.g.P(m.by), mine = m.by === ui.ME;
      const word = m.kind === 'event' ? `${MARK_EVENTS[m.what].name()} ${startsAt(m.at, now())}` : m.kind === 'tp' ? txt('Teleport place {n}', { n: m.n }) : m.kind === 'rally' ? rallyWord(m) : NAME[m.kind]();
      return { id: `k${m.id}`, tp: m.kind === 'tp' ? m : null, icon: `fl-${m.kind}`, text: mine || !p ? word : `${p.name}: ${word}`, bits: [...(mine || !p ? [] : [{ t: p.name }, ...(far && p.leader ? [{ i: 'leader' }] : [])]), ...signs(m, mine)], ki: 'pin', left: m.kind === 'event' ? Math.max(0, (m.at - now()) / 1000) : Math.max(0, m.until - ui.g.T), key: txt('Go'), act: { go: { x: m.x, y: m.y } } };
    };
    // several teleport places of a group are one line, however many they are
    const few = (rows, id) => {
      const tp = rows.filter((r) => r.tp); if (tp.length < 2) return rows;
      const free = tp.filter((r) => r.tp.who == null).length, xs = tp.map((r) => r.tp.x), ys = tp.map((r) => r.tp.y), lo = [Math.min(...xs), Math.min(...ys)], hi = [Math.max(...xs), Math.max(...ys)];
      const one = { id: `tp${id}`, icon: 'fl-tp', n: tp.length, text: txn(tp.length, '{n} teleport place, {free} free', '{n} teleport places, {free} free', { free }), bits: [{ i: 'people' }, { t: `${tp.length - free} / ${tp.length}` }], ki: 'pin', left: Math.min(...tp.map((r) => r.left)), key: txt('Go'), act: { go: { x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, wide: Math.max(hi[0] - lo[0], hi[1] - lo[1]) } } };
      return rows.map((r) => (r === tp[0] ? one : r)).filter((r) => !tp.includes(r));
    };
    const only = own(), n = far ? kept.list.length : only.length, mine = list.filter((m) => m.by === ui.ME).map(line), rest = list.filter((m) => m.by !== ui.ME);
    const you = { title: txt('Your flags'), word: txt('You'), icon: 'me', count: `${mine.length} / ${MARK_EACH}`, rows: mine };
    const quiet = { title: txt('Only you see these'), word: txt('Only you'), icon: 'fl-own', count: `${n} / ${KEEP_MAX}`, rows: only.map((p) => ({ id: `o${Math.round(p.x)}_${Math.round(p.y)}`, icon: 'fl-own', text: p.name || xyText(p.x, p.y), bits: [{ t: p.name || NAME.own() }], ki: 'pin', left: null, key: txt('Go'), act: { go: { x: p.x, y: p.y } }, idle: true })) };   // they wait, they don't run: not in the tab's number
    if (!far) return [you,
      { title: txt('Rally leaders\' flags'), word: txt('Leaders'), icon: 'leader', rows: few(rest.filter((m) => ui.g.P(m.by)?.leader).map(line), 'lead') },
      { title: txt('Your team\'s flags'), word: txt('Team'), icon: 'team', rows: few(rest.filter((m) => !ui.g.P(m.by)?.leader).map(line), 'team') }, quiet];
    // Chill: your Wing and the team apart, the team folded Wing by Wing with your partner Wing on top (Phex)
    const tagOf = (pid) => ui.net?.tags?.get(pid) ?? '', wings = ui.net?.wingState?.list ?? [], home = ui.net?.wingState?.mine?.tag || tagOf(ui.ME), by = new Map(), star = partner?.get();
    for (const m of rest) { const k = tagOf(m.by); if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
    const long = (tag) => longTag(team(), tag), mates = home ? by.get(home) ?? [] : []; if (home) by.delete(home);
    if (star && star.tag !== home && !by.has(star.tag)) by.set(star.tag, []);
    const none = (k) => !k || k === FLEDGE_TAG, pinned = (k) => !!star && k === star.tag, order = [...by].sort(([a, x], [b, y]) => pinned(b) - pinned(a) || none(a) - none(b) || y.length - x.length || a.localeCompare(b));
    return [{ ...you, sub: 'wing' }, { title: txt('Your Wing\'s flags'), word: home ? `[${long(home)}]` : '', icon: 'wing', rows: few(mates.map(line), 'wing'), sub: 'wing' }, { ...quiet, sub: 'wing' },
      { ghost: true, sub: 'wing', rows: [], none: home ? txt('Nothing here right now') : txt('Join a Wing to see its flags here') }, { ghost: true, sub: 'team', rows: [], none: txt('Nothing here right now') },
      ...order.map(([k, ms]) => { const w = wings.find((q) => q.tag === k); return { title: k ? `[${long(k)}]${w?.name ? ` ${w.npc ? txt(w.name) : w.name}` : ''}` : txt('No Wing'), fold: `w${k}`, open: pinned(k) || order.length === 1, keep: pinned(k), icon: k ? 'wing' : 'people', crest: w?.crest ?? null, kinds: [...new Set(ms.map((m) => `fl-${m.kind}`))], rows: few(ms.map(line), `w${k}`), sub: 'team',
        star: partner?.can(k) ? { on: pinned(k), go: () => partner.toggle(k), word: pinned(k) ? txt('[{tag}] is your partner Wing. Tap to unpin it', { tag: long(k) }) : txt('Pin [{tag}] as your partner Wing', { tag: long(k) }) } : null }; })];
  }
  return {
    open, close, tap, list, shown, frame, sheet,
    get isOpen() { return !!(at || picked); }, get holds() { return !!hold; }, get kind() { return kind; }, get spot() { return at; }, get ring() { return ringOf; },
    draw(ctx, t) {
      said();
      const W = innerWidth, H = innerHeight;
      for (const f of shown()) if (f.sx > -90 && f.sy > -40 && f.sx < W + 60 && f.sy < H + 130) drawFlag(ctx, f.sx, f.sy, f, t);
      if (at && kind) {
        const g = ghost(), s = ui.view.toScreen(g.x, g.y), e = kind === 'event' ? { icon: MARK_EVENTS[what].icon, name: MARK_EVENTS[what].name() } : {};
        let n; if (kind === 'tp') { n = 1; while (ui.g.marks.some((m) => m.team === team() && m.kind === 'tp' && m.n === n)) n++; }
        drawFlag(ctx, s.x, s.y, { kind, ghost: true, on: g.on ? radius(g.on) : 0, name: NAME[kind](), n, ...e }, t);
      }
    },
    // a finger on the see-through flag takes hold of it; a tap elsewhere puts it there
    grab(e) { if (ui.mode !== 'flag' || !at) return false; const g = ghost(), p = ui.view.toScreen(g.x, g.y), b = flagBox(p.x, p.y, { on: g.on ? radius(g.on) : 0 });
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 40 && !(e.clientX > b.left - 8 && e.clientX < b.right + 8 && e.clientY > b.top - 8 && e.clientY < p.y)) return false;
      hold = { dx: p.x - e.clientX, dy: p.y - e.clientY, x: e.clientX, y: e.clientY, moved: false }; return true; },
    drag(e) { if (!hold) return false; hold.moved ||= Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 6; if (hold.moved) at = ui.view.toWorld(e.clientX + hold.dx, e.clientY + hold.dy); return true; },
    drop() { const h = hold; hold = null; return !!h; },
    put(w) { at = { x: w.x, y: w.y }; },
    full, groups,
  };
}
export const FLAG_NAME = NAME;
