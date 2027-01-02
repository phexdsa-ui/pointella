// Last Man Standing: the planet card (docs/lms/planets.md; Phex: "in general i wish to be able to
// select the planet"). A tap on a planet or moon with no fleet selected selects it: a turning ring of
// dots round it on the map (drawSelected) and this card. Step 1: what it is, its guard, its deposits,
// and two keys: Fight the guard, Mine (your fleets at home go). Step 2: who holds it, its suppression network
// (health, power), and Build network once its guard is beaten (the team bank pays: Phex).
//
//   const pc = createPlanetCard({ before, game, me, onAct, onClose, onShare })   onAct(act, k) -> { ok, why, ... }; onClose: ✕;
//                                                              onShare(x, y): its coordinates tapped (docs/lms/coordinates.md)
//   pc.open(k) / pc.close() / pc.isOpen / pc.k / pc.tick()     tick: a few times a second while open
//   bodyAt(g, x, y, slack)                                     the planet or moon at a map spot (or -1)
//   drawSelected(ctx, g, k, S, z, t, swept)                    the ring of dots round body k; swept: seconds since a scan of it began
//   onFind(e): what your scan found (scan.js, event 'scanned')
//   cardOf(g, k, me)                                           what the card shows (for tests)
import { BRAND } from '../../ui/brand.js';
import { MONSTERS, TEAMS } from './rules.js';
import { STRUCT, PLANET_UP, upCost, levels } from './build.js';
import { dotIcons, ti } from '../../ui/icons.js';
import { res } from './words.js';
import { xyText } from './places.js';
import { clock, esc, t as txt, translate } from '../../ui/text.js';
import { SCAN } from './scan.js';
import { JUNK } from './treasure.js';

const C = BRAND.color, TAU = Math.PI * 2;
// the body colours of the map (looks), for the card's orb
const LOOK = { coral: C['mood-coral'], mint: C['mood-mint'], sky: C['mood-sky'], amber: C['mood-amber'], lilac: C['mood-lilac'], rose: C['mood-rose'], ink: C['ink-muted'] };

// the planet or moon under a spot: the nearest whose disc (plus slack) holds it; the sun, the comet
// and belt rocks are not selectable (choice)
export function bodyAt(g, x, y, slack = 0) {
  const sys = g.sys; if (!sys) return -1;
  let best = -1, bd = Infinity;
  sys.bodies.forEach((o, k) => {
    if (o.kind !== 'planet' && o.kind !== 'moon') return;
    const p = sys.at(k), d = Math.hypot(p.x - x, p.y - y);
    if (d < o.r + slack && d - o.r < bd) { bd = d - o.r; best = k; }
  });
  return best;
}

// what the card shows: name, kind, its guard, its deposits, what you can do
export function cardOf(g, k, me) {
  const o = g.sys?.bodies[k]; if (!o) return null;
  const m = g.monsters.find((q) => q.on === k);
  const guard = m ? { kind: m.kind, name: MONSTERS[m.kind]?.name ?? m.kind, alive: m.alive, f: m.alive ? Math.max(0, m.hp / g.monHp(m.kind, m)) : 0, back: m.alive ? 0 : Math.max(0, m.back - g.T), id: m.id } : null;
  const deps = (g.deposits ?? []).filter((d) => d.on === k).map((d) => ({ id: d.id, kind: d.kind, amt: Math.floor(d.amt), max: d.max, rate: d.rate ?? 0 }));
  const home = g.fleets.filter((f) => f.owner === me && f.state === 'home' && f.ships > 0).length;
  const ns = (g.structs ?? []).find((s) => s.kind === 'network' && s.on === k);
  const net = ns ? { id: ns.id, team: ns.team, built: !!ns.built, hp: ns.hp, max: STRUCT.network.hp, dark: !!ns.dark } : null;
  const team = g.P(me)?.team, bank = g.banks?.[team];
  const canNet = !!guard && !guard.alive && !net && !!g.bld;
  const short = canNet ? Object.entries(STRUCT.network.cost).filter(([r, n]) => (bank?.[r] ?? 0) < n).map(([r]) => r) : [];
  // the planet upgrades (step 3): on a planet your team holds, each built or not, its level, what the next costs
  const ups = net?.built && net.team === team ? PLANET_UP.map((kind) => {
    const s = (g.structs ?? []).find((q) => q.kind === kind && q.on === k);
    const cost = !s ? STRUCT[kind].cost : s.built && !s.up ? upCost(kind, s.lv ?? 1) : null;
    return { kind, id: s?.id ?? null, built: !!s?.built, lv: s?.lv ?? (s ? 1 : 0), up: s?.up ?? null, wait: !!s && (!s.built || !!s.up), top: !!s && (s.lv ?? 1) >= levels(kind), cost, short: cost ? Object.entries(cost).filter(([r, n]) => (bank?.[r] ?? 0) < n).map(([r]) => r) : [] };
  }) : [];
  const p = g.P(me), scan = p?.scanned && !p.away ? { done: p.scanned.includes(k), cost: SCAN.ep, have: Math.floor(p.pts.ep) } : null;
  return { scan, k, name: o.name, kind: o.kind, look: o.look, guard, deps, home, net, held: net?.built ? net.team : null, mine: net?.team === team, canNet, short, ups };
}

// what a scan found, for the card and a screen reader
export const findText = (f) => (f.kind === 'treasure' ? txt('a treasure') : f.kind === 'junk' ? JUNK[`junk-${f.key}`]?.name ?? '' : f.kind === 'chart' ? txt('an old star chart: {n} exploration points', { n: f.n }) : `${f.n} ${txt(f.kind)}`);
const findHtml = (f) => (f.kind === 'treasure' ? `${ti('treasure')}<b>${esc(txt('a treasure'))}</b>` : f.kind === 'junk' ? `${ti('junk')}<b>${esc(findText(f))}</b>` : f.kind === 'chart' ? `${ti('ep')}<b>+${f.n} · ${esc(txt('an old star chart'))}</b>` : res(f.kind, `+${f.n}`));

// swept: seconds since a scan of it began, or null: a ring of light runs over it
const SWEEP = 1.6;
export function drawSelected(ctx, g, k, S, z, t, swept = null) {
  const o = g.sys?.bodies[k]; if (!o) return;
  const p = g.sys.at(k), [x, y] = S(p.x, p.y), r = Math.max(14, o.r * z) + 12, n = 28;
  ctx.save(); ctx.fillStyle = C.dot; ctx.shadowColor = C.dot; ctx.shadowBlur = 8;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + t * 0.6, big = i % 7 === 0;
    ctx.globalAlpha = big ? 1 : 0.55; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, big ? 3 : 1.8, 0, TAU); ctx.fill();
  }
  if (swept !== null && swept < SWEEP) {
    const f = swept / SWEEP, R = Math.max(14, o.r * z), h = Math.cos(f * Math.PI) * R, w = Math.sqrt(Math.max(0, R * R - h * h)); ctx.fillStyle = C['mood-sky']; ctx.shadowColor = C['mood-sky'];
    for (let i = 0; i <= 16; i++) { const u = i / 8 - 1; for (let q = 0; q < 3; q++) { ctx.globalAlpha = (1 - q * 0.33) * 0.95; ctx.beginPath(); ctx.arc(x + u * w, y - h + Math.sign(0.5 - f) * -q * R * 0.09 + Math.sqrt(1 - u * u) * R * 0.12, Math.max(1.3, R * 0.035), 0, TAU); ctx.fill(); } }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ctx.globalAlpha = (1 - f) * 0.8; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * (1 + f), y + Math.sin(a) * r * (1 + f), 1.8, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

export function createPlanetCard({ before, game, me, onFind = () => {}, onAct = () => ({ ok: false }), onClose = () => {}, onShare = () => {}, doc = document }) {
  const el = doc.createElement('div'); el.id = 'planet'; el.className = 'pt-panel'; el.hidden = true;
  el.innerHTML = `<div class="pc-top"><i class="pc-orb"></i><b class="pc-name"></b><button class="at pc-at" title="Put where it is now in the chat"></button><span class="pc-kind"></span><button class="pt-key pc-close" data-ic="close" title="Close" aria-label="Close"></button></div>
    <div class="pc-guard"></div>
    <div class="pc-held"></div>
    <div class="pc-deps"></div>
    <div class="pc-ups"></div>
    <div class="pc-find" role="status" hidden></div>
    <div class="pc-keys"><button class="pt-key pc-act pc-scan" data-act="scan" data-ic="scan"><span></span></button><button class="pt-key main pc-act" data-act="fight" data-ic="attack" title="Fight the guard: your fleets at home go" aria-label="Fight the guard"><span></span></button><button class="pt-key pc-act" data-act="mine" data-ic="dig" title="Mine here: your fleets at home go" aria-label="Mine"><span></span></button><button class="pt-key main pc-act" data-act="network" data-ic="build" title="Build a suppression network: the team bank pays; its convoy must land before the guard wakes" aria-label="Build network"><span></span></button></div>`;
  translate(el);
  before.parentNode.insertBefore(el, before);
  dotIcons(el);
  const $ = (s) => el.querySelector(s), g = () => game(), ME = () => me();
  const put = (n, html) => { if (n.dataset.html !== html) { n.dataset.html = html; n.innerHTML = html; dotIcons(n); } };
  let k = -1, on = null, seen = new WeakSet();   // the game its finds are of, the events looked at
  const finds = new Map();   // what your scans found here, as long as you are here
  function read() {
    const q = g(), fresh = q === on; if (!fresh) { on = q; finds.clear(); seen = new WeakSet(); }
    for (const e of q.events) if (e.type === 'scanned' && !seen.has(e)) { seen.add(e); if (fresh && e.pid === ME()) { finds.set(e.k, e.find); onFind(e); } }
  }

  function fill() {
    read();
    const c = cardOf(g(), k, ME()); if (!c) { api.close(); return; }
    $('.pc-orb').style.setProperty('--c', LOOK[c.look] ?? C.dot);
    $('.pc-name').textContent = c.name;
    const at = g().sys.at(k); $('.pc-at').textContent = xyText(at.x, at.y);   // it goes round the sun: where it is now
    put($('.pc-kind'), ti('planet'));
    $('.pc-kind').title = c.kind === 'moon' ? txt('Moon') : txt('Planet');
    const gd = c.guard;
    put($('.pc-guard'), !gd ? `<span class="pc-free" title="${txt('No guard')}">${ti('monster')}${ti('ok')}</span>`
      : gd.alive ? `<span title="${esc(txt('{name} guards it', { name: gd.name }))}">${ti('monster')}<b>${esc(gd.name)}</b></span><i class="pc-hp" style="--f:${Math.max(0.06, gd.f).toFixed(2)}" title="${Math.round(gd.f * 100)}% ${txt('health')}"></i>`
        : `<span title="${esc(txt('{name} is beaten', { name: gd.name }))}">${ti('monster')}<b>${esc(gd.name)}</b></span><span class="pc-back" title="${txt('Back in')}">${ti('time')}<b>${clock(gd.back)}</b></span>`);
    put($('.pc-deps'), c.deps.length ? c.deps.map((d) => `<span class="pc-dep" title="${txt('{what}: {n} of {max}', { what: txt(d.kind), n: d.amt, max: d.max })}">${res(d.kind, `${d.amt}/${d.max}`)}</span>`).join('') : `<span class="pc-none" title="${txt('Nothing to mine')}">${ti('dig')}0</span>`);
    const nt = c.net, tc = nt ? TEAMS[nt.team]?.color ?? C.dot : null;
    put($('.pc-held'), !nt ? '' : `<span class="pc-net${nt.dark ? ' dark' : ''}" title="${nt.built ? (c.mine ? (nt.dark ? txt('Held by your team: its suppression network has no power') : txt('Held by your team: its suppression network')) : (nt.dark ? txt('Held by another team: its suppression network has no power') : txt('Held by another team: its suppression network'))) : txt('A suppression network on its way')}">${ti(c.mine ? 'team' : 'danger')}<i class="pc-team" style="--c:${tc}"></i>${nt.built ? `${ti('health')}<b>${Math.ceil(nt.hp)}/${nt.max}</b>${nt.dark ? ti('alert') : res('energy', `−${STRUCT.network.power}/s`)}` : ti('wait')}</span>`);
    $('.pc-held').hidden = !nt;
    const UPI = { rig: 'dig', dock: 'logistics', grid: 'defend' };
    put($('.pc-ups'), c.ups.map((u) => `<button class="pt-key pc-up${u.wait ? ' busy' : ''}" data-kind="${u.kind}" data-ic="${UPI[u.kind]}" ${u.wait || u.top || u.short.length ? 'disabled' : ''} title="${esc(STRUCT[u.kind].name)}: ${esc(STRUCT[u.kind].about)}${u.short.length ? txt(' (the team bank needs more {list})', { list: u.short.map((x) => txt(x)).join(', ') }) : ''}" aria-label="${esc(STRUCT[u.kind].name)}"><b>${u.lv ? `${u.lv}/3` : '+'}</b><span>${u.wait ? ti('wait') : u.cost ? Object.entries(u.cost).slice(0, 2).map(([r, n]) => res(r, n)).join('') : ti('ok')}</span></button>`).join(''));
    $('.pc-ups').hidden = !c.ups.length;
    const scan = $('.pc-scan'), sc = c.scan; scan.hidden = !sc || sc.done; if (sc) { put(scan.querySelector('span'), `${ti('ep')}${sc.cost}`); scan.disabled = sc.have < sc.cost; scan.title = scan.disabled ? txt('Scanning takes {n} exploration points, you have {have}. One more comes every hour', { n: sc.cost, have: sc.have }) : txt('Scan it: once, and it always brings something'); scan.setAttribute('aria-label', scan.title); }
    const f = finds.get(k); $('.pc-find').hidden = !f && !sc?.done; put($('.pc-find'), f ? `<span title="${esc(txt('Your scan found {what}', { what: findText(f) }))}">${ti('ok')}${findHtml(f)}</span>` : `<span class="old" title="${txt('You have scanned it already')}">${ti('ep')}${ti('ok')}</span>`);
    const [fight, mine, netk] = el.querySelectorAll('.pc-act:not(.pc-scan)');
    netk.hidden = !c.canNet;
    put(netk.querySelector('span'), Object.entries(STRUCT.network.cost).slice(0, 2).map(([r, n]) => res(r, n)).join(''));
    netk.disabled = c.short.length > 0; netk.title = c.short.length ? txt('Build network: the team bank needs more {list}', { list: c.short.map((x) => txt(x)).join(', ') }) : txt('Build a suppression network: the team bank pays; its convoy must land before the guard wakes');
    fight.hidden = !gd?.alive;
    put(fight.querySelector('span'), `${c.home}`); fight.disabled = !c.home;
    mine.hidden = !c.deps.some((d) => d.amt > 0);
    put(mine.querySelector('span'), `${c.home}`); mine.disabled = !c.home;
  }

  const api = {
    get isOpen() { return !el.hidden; },
    get k() { return k; },
    open(n) { k = n; el.hidden = false; doc.body.dataset.planet = ''; fill(); },
    close() { k = -1; el.hidden = true; delete doc.body.dataset.planet; },
    read,   // each frame: events do not stay
    tick() { if (!el.hidden) fill(); },
    el,
  };
  $('.pc-at').addEventListener('click', () => { if (k >= 0) { const at = g().sys.at(k); onShare(at.x, at.y); } });
  $('.pc-close').addEventListener('click', () => { api.close(); onClose(); });
  for (const b of el.querySelectorAll('.pc-act')) b.addEventListener('click', () => { if (k >= 0) { onAct(b.dataset.act, k); fill(); } });
  // a planet upgrade: build it, or its next level (step 3)
  $('.pc-ups').addEventListener('click', (e) => { const b = e.target.closest('.pc-up'); if (!b || b.disabled || k < 0) return; onAct('up', k, b.dataset.kind); fill(); });
  return api;
}
