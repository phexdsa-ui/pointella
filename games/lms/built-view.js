// Last Man Standing: the 🏗 page, what you and your team built (docs/lms/built.md; Phex: "plan an
// overview of built things in galaxy ... attributes, nice visuals of the structure. clear arrangement
// of systems, navigation quick links to view live"). Step 1: the system you are in, offline and online.
// Step 3: online in the galaxy, the bar opens the sheet of your team's other systems (from the server's
// 'built' message, net.built(sys)); a tap on one shows it the same way, with Jump to go there.
//
//   const bv = createBuiltView({ before, game, me, onLook, onAct, ask, galaxy, here, onJump })
//   onClose()  its ✕ (default: just shut); full screen over the HUD, title and ✕ at the top (Phex)
//   onWatch(sys, s)  👁 Watch (step 4): that system live without moving (watch-view.js)
//   onMend()  🔧 Repair all: everything of yours that is worn (own-things.md)
//   ask(sys)  ask the server for the team's systems and sys's structures; online(): in the galaxy online
//   bv.take(m)  the server's answer
//   bv.open() / bv.close() / bv.isOpen / bv.tick(t)   tick: every frame while open
//   bv.show(id)                                       a structure's page; bv.list() back to the list
//   bv.who = 'mine' | 'team'                          the tabs (Phex: "switchable between own and team", "opens on mine")
//
// Icons and numbers only on the page (Phex: "lesser texts. icons. numbers only"); the words of a structure
// are in its sideboard (ⓘ): on its side at the right, upright the bottom half (Phex: "think upright the
// sideboard becomes bottom half?"). Tabs and keys, no pills (Phex: "serious tab design").
import { BRAND } from '../../ui/brand.js';
import { STRUCT, REPAIR, DECAY, kOf, levels, upCost, paidOf, statOf, mendCost, ownKind, worn, lastsFor, decayOf } from './build.js';
import { TEAMS } from './rules.js';
import { KIND_COLOUR, WORN_COLOUR } from './build-view.js';
import { structModel, drawStruct } from './struct-art.js';
import { dotIcons, ti } from '../../ui/icons.js';
import { res } from './words.js';
import { planOf } from './system-plan.js';
import { glDots } from './gl-dots.js';
import { esc, span, t as txt } from '../../ui/text.js';
import { createWindow } from '../../ui/window.js';

const C = BRAND.color, TAU = Math.PI * 2;
const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const MEND_UNDER = 0.95;   // Repair all leaves alone what is as good as new, as the server does (match.js)
const n1 = (x) => (Math.round(x * 10) / 10).toString();

// what a kind does, in numbers: [icon key, number, its word]; its words only in the sideboard
export function statsOf(s, g = null) {
  const K = kOf(s), out = [['health', `${Math.ceil(s.hp)}/${K.hp}`, txt('health')]];
  if (s.built && Number.isFinite(lastsFor(s))) out.push(['time', span(Math.max(60, lastsFor(s))), txt('until it falls apart: repair it before')]);
  const half = worn(s) === 'fine' ? 1 : DECAY.half, num = (x) => String(Math.round(x * half * 100) / 100);   // under half its health: half speed
  if (K.range) out.push(['range', K.range, txt('fire range')], ['damage', `${num(K.dps)}/s`, txt('damage a second')]);
  if (K.energy) out.push(['energy', `+${num(K.energy)}/s`, txt('energy a second')]);
  if (K.burn) out.push(['gas', `−${num(K.burn)}/s`, txt('gas it burns a second')]);
  if (K.near) out.push(['reach', K.near, txt('mining reach')], ['dig', `${num(K.rate)}/s`, txt('digs a second')], ['store', `${Math.floor(s.store ?? 0)}/${K.store}`, txt('in its store')]);
  if (K.jump) out.push(['jump', K.jump, txt('energy a jump')]);
  if (K.cmd) out.push(['command', `+${K.cmd}`, txt('command')]);
  if (K.log) out.push(['logistics', `+${K.log}`, txt('logistics')]);
  if (K.gate || s.kind === 'gateway') out.push(['opens', s.kind === 'gateway' ? txt('rift') : txt('veil'), s.kind === 'gateway' ? txt('opens the gravity rift') : txt('opens the ion veil')]);
  if (K.make) out.push(['antimatter', `+${K.make}/s`, txt('antimatter a second')]);
  if (K.depMax) { const i = Math.min(3, s.lv ?? 1) - 1; out.push(['store', `×${K.depMax[i]}`, txt('deposits on its planet hold this much more')], ['dig', `×${K.depFill[i]}`, txt('and fill again this much faster')]); }
  if (s.kind === 'dock') out.push(['logistics', txt('dock'), (s.lv ?? 1) >= 3 ? txt('your fleets unload here, get lost ships back, and it is a warp portal') : (s.lv ?? 1) >= 2 ? txt('your fleets unload here and get lost ships back') : txt('your fleets unload here and mine on')]);
  if (K.power) out.push(['energy', `−${K.power}/s`, s.dark ? txt('team energy a second: none left, it is dark') : txt('team energy a second')]);
  if (K.fix && !s.built && s.fixAt && g) out.push(['time', span(Math.max(0, s.fixAt - g.T)), txt('until repaired')]);
  if (levels(s.kind) > 1) out.push(['upgrade', `${s.lv ?? 1}/${levels(s.kind)}`, s.up ? txt('level, the next on its way') : txt('level')]);   // levels.md
  return out;
}

export function createBuiltView({ before, game, me, onLook, onAct = () => ({ ok: false }), onDock = () => {}, isHome = () => false, sysName = () => '', nameFor = (sys) => galaxy()?.systems[sys]?.name ?? '', ask = () => {}, online = () => false, galaxy = () => null, here = () => null, onJump = () => {}, onWatch = () => {}, onMend = () => {}, onClose = () => api.close(), gl = () => true, doc = document }) {
  const win = createWindow({ id: 'built', before, doc, html: `<div class="bv-in">
  <div class="bv-head">
    <b class="bv-title"><i class="ti" data-ic="built"></i><span>Buildings</span></b>
    <button class="bv-bar pt-panel" title="Your team's systems"><i class="ti" data-ic="system"></i><b class="bv-name"></b><span class="bv-home"></span><span class="bv-people"></span><i class="ti bv-more" data-ic="more"></i></button>
    <div class="bv-top bv-stop" hidden><button class="pt-key bv-sback" data-ic="back" title="Back" aria-label="Back"></button><label class="bv-search pt-panel"><i class="ti" data-ic="search"></i><input type="search" placeholder="" aria-label="Find a system"></label></div>
    <div class="bv-top bv-otop" hidden><button class="pt-key bv-back" data-ic="menu" title="Back to the list" aria-label="Back to the list"></button><b class="bv-oname"></b><button class="pt-key bv-prev" data-ic="back" title="The one before" aria-label="The one before"></button><span class="bv-of"></span><button class="pt-key bv-next" data-ic="next" title="The next one" aria-label="The next one"></button><button class="pt-key bv-info" data-ic="info" title="About it" aria-label="About it"></button></div>
    <button class="pt-key bv-close" data-ic="close" title="Close" aria-label="Close"></button>
  </div>
  <div class="bv-list">
    <div class="bv-line"><div class="bv-far" hidden><button class="pt-key main bv-watch" data-ic="watch" title="Watch it live, without moving" aria-label="Watch"></button><button class="pt-key bv-jump" data-ic="jump" title="Jump there" aria-label="Jump there"></button><button class="pt-key bv-here" data-ic="home" title="Back to the system you are in" aria-label="Back to where you are"></button></div>
    <nav class="pt-tabs bv-tabs" role="tablist"><button class="pt-tab on" role="tab" data-who="mine" data-ic="mine" title="Mine: what you built" aria-selected="true"><b></b></button><button class="pt-tab" role="tab" data-who="team" data-ic="team" title="Team: what your team built here" aria-selected="false"><b></b></button></nav>
    <button class="pt-key bv-mend" title="Repair everything of yours that is worn" aria-label="Repair all"><i class="ti" data-ic="repair"></i><b></b></button>
    <div class="bv-sum"></div></div>
    <div class="bv-split"><canvas class="bv-map" title="Your structures in this system: tap one"></canvas>
    <div class="bv-rows"></div>
    <p class="bv-none" hidden><i class="ti big" data-ic="build"></i></p></div>
  </div>
  <div class="bv-systems" hidden>
    <nav class="pt-tabs bv-stabs" role="tablist"><button class="pt-tab on" role="tab" data-f="all" data-ic="all" title="All your team's systems with something built"><b></b></button><button class="pt-tab" role="tab" data-f="need" data-ic="alert" title="Needs you: under attack or hurt"><b></b></button><button class="pt-tab" role="tab" data-f="mine" data-ic="mine" title="Where you built"><b></b></button></nav>
    <div class="bv-srows"></div>
    <p class="bv-swait" hidden><i class="ti big" data-ic="wait"></i></p>
  </div>
  <div class="bv-one" hidden>
    <div class="bv-body"><div class="bv-artbox"><canvas class="bv-artgl"></canvas><canvas class="bv-art" title="Drag to turn it"></canvas></div><div class="bv-side pt-panel" hidden></div></div>
    <div class="bv-stats"></div>
    <div class="bv-keys"><button class="pt-key bv-dock" data-ic="docked" hidden><span></span></button><button class="pt-key main bv-look" data-ic="map" title="Show on map: the camera on it" aria-label="Show on map"></button><button class="pt-key bv-act" data-act="repair" data-ic="repair" title="Repair: it mends in 20 s, you pay by the damage" aria-label="Repair"><span></span></button><button class="pt-key bv-act" data-act="defend" data-ic="defend" title="Defend: your fleets at home fly to it" aria-label="Defend"><span></span></button><button class="pt-key bv-act" data-act="upgrade" data-ic="upgrade" title="Upgrade: the next level, a convoy brings it" aria-label="Upgrade"><span></span></button><button class="pt-key danger bv-act" data-act="takeDown" data-ic="takedown" title="Take down: half its cost back. Tap twice" aria-label="Take down"><span></span></button><button class="pt-key main bv-watch" data-ic="watch" title="Watch it live, without moving" aria-label="Watch" hidden></button><button class="pt-key bv-jump" data-ic="jump" title="Jump there" aria-label="Jump there" hidden></button></div>
  </div>
</div>` });
  const { el, $ } = win;
  const put = (n, html) => { if (n.dataset.html !== html) { n.dataset.html = html; n.innerHTML = html; dotIcons(n); } };
  let open = false, who = 'mine', one = null, sig = '', yaw = 0, dragX = null, sideOn = false;
  const g = () => game(), ME = () => me();
  // what is shown: the system you are in (at null, from the game) or another of your team's (from the server)
  let at = null, data = null, sheet = false, filter = 'all', lastAsk = -1e9;
  const far = () => at != null;
  const teamOf = () => { if (far()) return data?.shown?.sys === at ? data.shown.structs : []; const G = g(), p = G.P(ME()); return (G.structs ?? []).filter((s) => s.team === p.team); };
  const isMine = (s) => (far() ? !!s.mine : s.owner === ME());
  const nowT = () => (far() ? data?.shown?.T ?? 0 : g().T);
  const mineOf = () => teamOf().filter((s) => who === 'team' || isMine(s));
  const byId = (id) => teamOf().find((q) => q.id === id) ?? (far() ? null : (g().structs ?? []).find((q) => q.id === id));
  const kinds = (list) => [...new Set(list.map((s) => s.kind))].sort((a, b) => Object.keys(STRUCT).indexOf(a) - Object.keys(STRUCT).indexOf(b));
  // a structure losing health is being hit: a rose glow for 3 s (seen here, from its health)
  const lastHp = new Map(), hitAt = new Map();
  function watchHits() { const G = g(); for (const s of G.structs ?? []) { const was = lastHp.get(s.id); if (was && s.hp < was[0] - 0.01 - decayOf(s, G.T - was[1]) * 1.1) hitAt.set(s.id, G.T); lastHp.set(s.id, [s.hp, G.T]); } }   // more than it wears down by itself
  const isHit = (s) => (far() ? !!s.hit : hitAt.has(s.id) && g().T - hitAt.get(s.id) < 3);
  const teamRgb = () => rgb(TEAMS[g().P(ME()).team]?.color ?? C['mood-mint']);

  // ---------- the list: the bar, the tabs, the small map, a row a kind ----------
  // which of the three is shown, each with its own part in the head (beside the title and ✕; upright under them)
  function face(f) {
    for (const [k, head] of [['list', '.bv-bar'], ['systems', '.bv-stop'], ['one', '.bv-otop']]) $(`.bv-${k}`).hidden = $(head).hidden = k !== f;
  }
  function list() {
    one = null; sheet = false; face('list'); sig = ''; fill();
  }
  function healthDots(s) {
    const K = kOf(s), f = s.hp / K.hp, hit = isHit(s);
    const col = !s.built ? C['ink-muted'] : s.rep > 0 ? WORN_COLOUR.rep : hit ? C['mood-rose'] : WORN_COLOUR[worn(s)];
    return `<i class="bv-hp${hit ? ' hit' : ''}" style="--c:${col};--f:${Math.max(0.08, f).toFixed(2)}" title="${txt('{n} of {max}', { n: Math.ceil(s.hp), max: K.hp })}"></i>`;
  }
  function fill() {
    const G = g(), p = G.P(ME()), all = teamOf(), mine = all.filter(isMine), gal = galaxy(), row = data?.systems?.find((r) => r.sys === at);
    $('.bv-name').textContent = far() ? nameFor(at) : sysName() || txt('Chill world');
    put($('.bv-home'), (far() ? gal?.homes?.[p.team] === at : isHome()) ? ti('home') : '');
    const people = far() ? row?.people ?? 0 : G.players.filter((q) => q.team === p.team && !q.bot && !q.away).length;
    $('.bv-bar').disabled = !online(); $('.bv-more').hidden = !online(); $('.bv-far').hidden = !far();
    put($('.bv-people'), `${ti('people')}${people}`);
    const [tm, tt] = el.querySelectorAll('.bv-tabs .pt-tab');
    tm.querySelector('b').textContent = mine.length; tt.querySelector('b').textContent = all.length;
    for (const b of [tm, tt]) { const on = b.dataset.who === who; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    const shown = who === 'mine' ? mine : all, energy = shown.filter((s) => s.built).reduce((n, s) => n + (kOf(s).energy ?? 0) * (worn(s) === 'fine' ? 1 : DECAY.half), 0);
    put($('.bv-sum'), `<span title="${txt('Built here')}">${ti('count')}${shown.length}</span>${energy ? res('energy', `+${n1(energy)}/s`) : ''}`);
    mendKey();
    const ks = kinds(shown), worst = (k) => shown.filter((s) => s.kind === k).sort((a, b) => lastsFor(a) - lastsFor(b))[0];   // the row tells of the one that falls apart first
    const now = ks.map((k) => `${k}:${shown.filter((s) => s.kind === k).length}:${Math.floor(Math.min(lastsFor(worst(k)), 1e7) / 360)}:${worn(worst(k))}`).join() + who + at;
    $('.bv-none').hidden = shown.length > 0;
    if (now !== sig) {
      sig = now;
      $('.bv-rows').innerHTML = ks.map((k) => {
        const n = shown.filter((s) => s.kind === k).length, st = statsOf(worst(k), { T: nowT() }).slice(1, 3);
        return `<button class="bv-row" data-kind="${k}" title="${esc(STRUCT[k].name)}"><canvas class="bv-still" data-kind="${k}"></canvas>
          <span class="bv-k"><i class="ti" data-ic="st-${k}"></i>${n > 1 ? `<b>×${n}</b>` : ''}</span>
          <span class="bv-st">${st.map(([ic, v, w]) => `<span title="${esc(w)}">${ti(ic)}${esc(v)}</span>`).join('')}</span>
          <span class="bv-hps"></span><i class="ti bv-go" data-ic="next"></i></button>`;
      }).join('');
      dotIcons($('.bv-rows')); stills();
    }
    for (const r of el.querySelectorAll('.bv-row')) r.querySelector('.bv-hps').innerHTML = shown.filter((s) => s.kind === r.dataset.kind).map(healthDots).join('');
    map();
  }
  // Repair all: how many of yours are worn here and in your other systems (the server counts those)
  const wornOf = (list) => list.filter((s) => isMine(s) && ownKind(s.kind) && s.built && !(s.rep > 0) && s.hp < kOf(s).hp * MEND_UNDER).length;
  function mendKey() {
    const b = $('.bv-mend'), G = g(), here = (G.structs ?? []).filter((s) => s.owner === ME() && ownKind(s.kind) && s.built && !(s.rep > 0) && s.hp < kOf(s).hp * MEND_UNDER).length;
    const n = online() && data?.worn != null ? Math.max(data.worn, here, far() ? wornOf(teamOf()) : 0) : here;
    b.hidden = n === 0; b.querySelector('b').textContent = n;
  }
  // the still pictures of the rows: drawn once (choice, for speed on a phone); the page's own model turns
  function stills() {
    for (const c of el.querySelectorAll('canvas.bv-still')) {
      const w = c.clientWidth || 52, h = c.clientHeight || 52, d = Math.min(2, doc.defaultView.devicePixelRatio || 1);
      c.width = Math.round(w * d); c.height = Math.round(h * d);
      const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
      drawStruct(x, structModel(c.dataset.kind), w, h, 2.2, { yaw: 0.7, step: 2, dot: 0.8, team: teamRgb() });
    }
  }
  // the small map: the system from above, every structure a dot in its kind's colour in a ring of your team's dots
  let marks = [];
  function map() {
    const c = $('.bv-map'), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const d = Math.min(2, doc.defaultView.devicePixelRatio || 1);
    if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const x = c.getContext('2d'), G = g(), R = G.R, k = (Math.min(w, h) / 2 - 8) / R, cx = w / 2, cy = h / 2;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    x.fillStyle = C['night-900']; x.fillRect(0, 0, w, h);
    const dot = (px, py, r, col, a = 1) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
    const plan = far() && galaxy()?.systems[at] ? planOf(galaxy().systems[at]) : null;
    if (plan) {
      for (const pl of plan.planets) { for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; dot(cx + Math.cos(a) * pl.orb * R * k, cy + Math.sin(a) * pl.orb * R * k, 0.8, C['ink-muted'], 0.35); } dot(cx + Math.cos(pl.a0) * pl.orb * R * k, cy + Math.sin(pl.a0) * pl.orb * R * k, 2.5, C['mood-sky'], 0.8); }
      dot(cx, cy, plan.heart ? 6 : 5, plan.heart ? C['night-950'] ?? '#000' : C['mood-amber'], 0.9);
    } else if (G.sys) {
      for (const b of G.sys.bodies) if (b.kind === 'planet') for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; dot(cx + Math.cos(a) * b.orb * k, cy + Math.sin(a) * b.orb * k, 0.8, C['ink-muted'], 0.35); }
      dot(cx, cy, Math.max(4, G.sys.sun.r * k), C['mood-amber'], 0.9);
      G.sys.bodies.forEach((b, i) => { if (b.kind !== 'planet') return; const q = G.sys.at(i); dot(cx + q.x * k, cy + q.y * k, 2.5, C['mood-sky'], 0.8); });
    }
    const p = G.P(ME()), team = TEAMS[p.team]?.color ?? C['mood-mint'];
    marks = [];
    for (const s of teamOf()) {
      const mine = isMine(s), on = who === 'team' || mine, sx = cx + s.x * k, sy = cy + s.y * k;
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dot(sx + Math.cos(a) * 6, sy + Math.sin(a) * 6, 1, team, on ? 0.9 : 0.3); }
      dot(sx, sy, 3.2, KIND_COLOUR[s.kind] ?? C.dot, on ? 1 : 0.35);
      if (isHit(s)) dot(sx, sy, 9, C['mood-rose'], 0.3);
      if (on) marks.push({ s, x: sx, y: sy });
    }
    if (!far()) dot(cx + p.x * k, cy + p.y * k, 3, C.ink, 0.9);
    x.globalAlpha = 1;
  }

  // ---------- a structure's page ----------
  function show(id) {
    const s = byId(id); if (!s) return list();
    one = id; face('one'); yaw = 0.6;
    page();
  }
  function page() {
    const G = g(), s = byId(one); if (!s) return list();
    const K = STRUCT[s.kind], shown = mineOf(), i = shown.findIndex((q) => q.id === one);
    put($('.bv-oname'), `${ti(`st-${s.kind}`)}<span>${esc(K.name)}</span>`);
    $('.bv-of').textContent = shown.length > 1 ? `${i + 1}/${shown.length}` : '';
    $('.bv-prev').hidden = $('.bv-next').hidden = shown.length < 2;
    put($('.bv-stats'), statsOf(s, { T: nowT() }).map(([ic, v, w]) => `<span title="${esc(w)}">${ti(ic)}<b>${esc(v)}</b></span>`).join('') + (s.built ? '' : `<span title="${txt('On its way: a convoy brings what it costs')}">${ti('wait')}</span>`) + `<span class="bv-hps">${healthDots(s)}</span>`);
    keys(s);
    side();
  }
  // the keys: each with what it costs or does, in numbers (Phex: "icons. numbers only")
  let armed = 0;
  function keys(s) {
    const G = g(), K = kOf(s), mine = isMine(s), hurt = s.built && s.hp < K.hp - 0.5, take = !far() && !!G.bld?.canTake(ME(), s);
    const [rep, def, td, upk] = ['repair', 'defend', 'takeDown', 'upgrade'].map((a) => el.querySelector(`.bv-act[data-act="${a}"]`));
    // another system: only Jump there (the actions are the rules of the system you are in)
    $('.bv-keys .bv-look').hidden = far(); $('.bv-keys .bv-jump').hidden = !far(); $('.bv-keys .bv-watch').hidden = !far();
    for (const b of [rep, def]) b.hidden = far();
    upk.hidden = far() || levels(s.kind) < 2;
    // your team's station: dock your mothership at it, and change commander, seats and gear there (staff.js)
    const me = G.P(ME()), dock = $('.bv-dock'); dock.hidden = far() || !me?.staff || s.kind !== 'station' || !s.built || s.team !== me.team;
    if (!dock.hidden) { const w = me.docked ? txt('Undock') : me.docking ? txt('Stop docking') : txt('Dock your mothership here: it takes a minute'); dock.title = w; dock.setAttribute('aria-label', w); put(dock.querySelector('span'), me.docked ? ti('ok') : me.docking ? `${Math.ceil(me.docking.left)} s` : ''); dock.classList.toggle('busy', !!me.docking); }
    if (far()) { td.hidden = true; return; }
    const lv = s.lv ?? 1, next = upCost(s.kind, lv);
    put(upk.querySelector('span'), s.up ? `${ti('wait')}${s.up}` : next ? Object.entries(next).slice(0, 2).map(([k, n]) => res(k, n)).join('') : `${lv}/${levels(s.kind)}`);
    upk.disabled = !s.built || !next || !!s.up; upk.classList.toggle('busy', !!s.up);
    const cost = mendCost(s), home = G.fleets.filter((f) => f.owner === ME() && f.state === 'home' && f.ships > 0).length;
    put(rep.querySelector('span'), hurt ? Object.entries(cost).slice(0, 2).map(([k, n]) => res(k, n)).join('') : '');
    rep.disabled = !hurt || s.rep > 0; rep.classList.toggle('take', take); rep.classList.toggle('busy', s.rep > 0);
    put(def.querySelector('span'), `${home}`); def.disabled = !home;
    td.hidden = !mine || !!K.ruin;
    put(td.querySelector('span'), res('ore', `+${Math.floor((paidOf(s.kind, s.lv).ore ?? 0) * REPAIR.back)}`));
    td.classList.toggle('armed', armed > G.T);
  }
  // the sideboard: the words (icon + word, resources in their colour)
  function side() {
    const b = $('.bv-side'); b.hidden = !sideOn; el.classList.toggle('side-on', sideOn); $('.bv-info').classList.toggle('on', sideOn);
    if (!sideOn || one == null) return;
    const G = g(), s = byId(one); if (!s) return;
    const K = kOf(s), by = far() ? null : G.P(s.owner), team = TEAMS[s.team ?? G.P(ME()).team]?.color;
    put(b, `<h3>${ti(`st-${s.kind}`)}${esc(K.name)}</h3><p>${esc(K.about)}.</p>
      <p class="bv-by">${ti('build')}<b style="color:${team}">${isMine(s) ? txt('You') : esc(by?.name ?? txt('a teammate'))}</b>${s.built ? '' : ` · ${ti('wait')}${txt('on its way')}`}</p>
      <ul>${statsOf(s, { T: nowT() }).map(([ic, v, w]) => `<li>${ti(ic)}<b>${esc(v)}</b> ${esc(w)}</li>`).join('')}</ul>
      <p class="bv-cost">${ti('ore')}${(s.lv ?? 1) > 1 ? txt('paid') : txt('cost')} ${Object.entries(paidOf(s.kind, s.lv)).map(([k, n]) => res(k, n, true)).join(' ')}</p>
      ${far() ? `<p>${ti('watch')}${txt('<b>Watch</b>: its system live, you stay where you are.')}</p><p>${ti('jump')}${txt('<b>Jump there</b>: to repair, defend or take it down, be in its system.')}</p>` : `<p>${ti('map')}${txt('<b>Show on map</b>: the camera on it.')}</p>
      <p>${ti('repair')}${txt('<b>Repair</b>: it mends in {s} s; you pay by the damage, up to half its cost', { s: REPAIR.s })}${s.built && s.hp < K.hp - 0.5 ? txt(': now {list}', { list: Object.entries(mendCost(s)).map(([k, n]) => res(k, n, true)).join(' ') }) : ''}.</p>
      ${!isMine(s) && ownKind(s.kind) && !s.starter ? `<p>${ti('mine')}${G.bld?.canTake(ME(), s) ? txt('<b>Save it, keep it</b>: repair it now and it is yours.') : txt('Under {n}% of its health, a teammate who repairs it takes it over.', { n: DECAY.take * 100 })}</p>` : ''}
      <p>${ti('defend')}${txt('<b>Defend</b>: your fleets at home fly to it.')}</p>
      ${upText(s)}
      ${isMine(s) && !K.ruin ? `<p>${ti('takedown')}${txt('<b>Take down</b> (tap twice): it goes, half of what was paid back:')} ${Object.entries(paidOf(s.kind, s.lv)).map(([k, n]) => res(k, Math.floor(n * REPAIR.back), true)).join(' ')}.</p>` : ''}`}
      ${s.since != null ? `<p>${ti('time')}${txt('built {time} ago', { time: span(Math.max(60, nowT() - s.since)) })}</p>` : ''}`);
  }
  // the sideboard's words on the next level: what it costs and what it adds
  function upText(s) {
    const n = levels(s.kind), lv = s.lv ?? 1;
    if (n < 2) return '';
    if (s.up) return `<p>${ti('upgrade')}${txt('<b>Level {n}</b> is on its way: a convoy brings it, it keeps working meanwhile.', { n: s.up })}</p>`;
    if (lv >= n) return `<p>${ti('upgrade')}${txt('<b>Top level</b> ({n} of {max}).', { n: lv, max: n })}</p>`;
    const a = kOf(s), b = statOf(s.kind, lv + 1), more = [];
    const n2 = (x) => String(Math.round(x * 100) / 100);
    for (const [k, ic, w, f] of [['hp', 'health', txt('health'), (x) => x], ['energy', 'energy', txt('energy a second'), n2], ['dps', 'damage', txt('damage a second'), n2], ['range', 'range', txt('fire range'), (x) => x], ['rate', 'dig', txt('digs a second'), n2], ['store', 'store', txt('store'), (x) => x], ['jump', 'jump', txt('energy a jump'), (x) => x], ['cmd', 'command', txt('command'), (x) => x], ['log', 'logistics', txt('logistics'), (x) => x]])
      if (a[k] != null && b[k] !== a[k]) more.push(`${ti(ic)}<b>${f(a[k])} → ${f(b[k])}</b> ${w}`);
    return `<p>${ti('upgrade')}${txt('<b>Upgrade</b> to level {n}: {cost}, a convoy brings it, it keeps working meanwhile.', { n: lv + 1, cost: Object.entries(upCost(s.kind, lv)).map(([k, v]) => res(k, v, true)).join(' ') })}</p><ul>${more.map((m) => `<li>${m}</li>`).join('')}</ul>`;
  }
  function step(d) { const shown = mineOf(); if (shown.length < 2) return; const i = shown.findIndex((q) => q.id === one); show(shown[(i + d + shown.length) % shown.length].id); }
  let gdArt, artCtx = null;
  function art(t) {
    const c = $('.bv-art'), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const d = Math.min(2, doc.defaultView.devicePixelRatio || 1);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const s = byId(one); if (!s) return;
    // its dots on the GPU (gl-dots.js), on a canvas under this one; gl() false (?gl=0) or no WebGL2: on 2D as before
    if (gdArt === undefined) gdArt = gl() ? glDots($('.bv-artgl')) : null;
    const on = !!gdArt && !gdArt.lost, x = on ? (artCtx ??= gdArt.wrap(c.getContext('2d'))) : c.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    if (on) gdArt.begin(w, h, d, '#050812');   // the page's night
    if (dragX == null) yaw += 0.006;
    const K = STRUCT[s.kind];
    drawStruct(x, structModel(s.kind), w, h, t, { yaw, zoom: 1.05, team: teamRgb(), fix: K.ruin ? (s.built ? 1 : 0.25) : null });
    if (on) gdArt.end();
    api.artGl = on;
  }

  // ---------- the sheet of your team's systems (online, step 3) ----------
  function systems() {
    one = null; sheet = true; face('systems');
    ask(at); lastAsk = performance.now(); sheetFill();
  }
  function sheetFill() {
    const gal = galaxy(), rows = data?.systems ?? [], hereId = here(), p = g().P(ME());
    const need = rows.filter((r) => r.hit || r.hurt), mineR = rows.filter((r) => r.mine);
    const [ta, tn, tm] = el.querySelectorAll('.bv-stabs .pt-tab');
    ta.querySelector('b').textContent = rows.length; tn.querySelector('b').textContent = need.length; tm.querySelector('b').textContent = mineR.length;
    for (const b of [ta, tn, tm]) { const on = b.dataset.f === filter; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    const q = $('.bv-search input').value.trim().toLowerCase();
    const shown = (filter === 'need' ? need : filter === 'mine' ? mineR : rows).filter((r) => !q || nameFor(r.sys).toLowerCase().includes(q));
    $('.bv-swait').hidden = !!data;
    put($('.bv-srows'), shown.map((r) => {
      const s = gal?.systems[r.sys], zc = { rim: C['mood-mint'], outer: C['mood-sky'], wild: C['mood-amber'], inner: C['mood-rose'], core: C['mood-lilac'] }[s?.zone] ?? C.dot;
      return `<button class="bv-sys${r.sys === at || (at == null && r.sys === hereId) ? ' on' : ''}" data-sys="${r.sys}" title="${esc(nameFor(r.sys))}">
        <i class="bv-star" style="--c:${zc}"></i><b class="bv-sname">${esc(nameFor(r.sys) || `#${r.sys}`)}</b>${r.sys === hereId ? ti('me') : ''}${gal?.homes?.[p.team] === r.sys ? ti('home') : ''}
        <span class="bv-snum">${r.hit ? `<span class="bv-alert" title="${txt('Under attack')}">${ti('alert')}${r.hit}</span>` : ''}${r.hurt ? `<span title="${txt('Hurt')}">${ti('repair')}${r.hurt}</span>` : ''}${r.people ? `<span title="${txt('Your team there')}">${ti('people')}${r.people}</span>` : ''}<span title="${txt('Built there')}">${ti('count')}${r.n}</span>${r.mine ? `<span title="${txt('Yours')}">${ti('mine')}${r.mine}</span>` : ''}</span></button>`;
    }).join(''));
  }

  // ---------- taps ----------
  $('.bv-bar').addEventListener('click', () => { if (online()) systems(); });
  $('.bv-close').addEventListener('click', () => onClose());
  $('.bv-mend').addEventListener('click', () => { onMend(); if (data) data.worn = null; if (online()) { ask(at); lastAsk = performance.now(); } mendKey(); });
  $('.bv-sback').addEventListener('click', list);
  for (const b of el.querySelectorAll('.bv-stabs .pt-tab')) b.addEventListener('click', () => { filter = b.dataset.f; sheetFill(); });
  $('.bv-search input').addEventListener('input', sheetFill);
  $('.bv-srows').addEventListener('click', (e) => {
    const r = e.target.closest('.bv-sys'); if (!r) return;
    const sys = Number(r.dataset.sys);
    at = sys === here() ? null : sys; list();
    if (far()) { ask(at); lastAsk = performance.now(); }
  });
  $('.bv-here').addEventListener('click', () => { at = null; list(); });
  for (const b of el.querySelectorAll('.bv-jump')) b.addEventListener('click', () => { if (far()) onJump(at); });
  // 👁 Watch (step 4): that system live, the camera on the structure shown, or on the first of the list
  for (const b of el.querySelectorAll('.bv-watch')) b.addEventListener('click', () => { if (far()) onWatch(at, byId(one) ?? mineOf()[0] ?? teamOf()[0] ?? null); });
  for (const b of el.querySelectorAll('.bv-tabs .pt-tab')) b.addEventListener('click', () => { who = b.dataset.who; sig = ''; fill(); });
  $('.bv-rows').addEventListener('click', (e) => { const r = e.target.closest('.bv-row'); if (!r) return; const s = mineOf().find((q) => q.kind === r.dataset.kind); if (s) show(s.id); });
  $('.bv-map').addEventListener('click', (e) => {
    const r = $('.bv-map').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 22; for (const m of marks) { const dd = Math.hypot(m.x - x, m.y - y); if (dd < bd) { bd = dd; best = m; } }
    if (best) show(best.s.id);
  });
  $('.bv-back').addEventListener('click', list);
  $('.bv-prev').addEventListener('click', () => step(-1));
  $('.bv-next').addEventListener('click', () => step(1));
  $('.bv-info').addEventListener('click', () => { sideOn = !sideOn; side(); });
  $('.bv-look').addEventListener('click', () => { const s = byId(one); if (!s) return; onClose(); onLook?.(s.x, s.y, s); });
  $('.bv-dock').addEventListener('click', () => { const s = byId(one); if (!s || far()) return; const p = g().P(ME()); onDock(p.docked || p.docking ? { do: 'undock' } : { do: 'dock', sid: s.id }); page(); });
  for (const b of el.querySelectorAll('.bv-act')) b.addEventListener('click', () => {
    const s = byId(one); if (!s || far()) return;
    if (b.dataset.act === 'takeDown' && armed <= g().T) { armed = g().T + 4; page(); onAct('arm', s); return; }   // tap twice: it can't be undone
    armed = 0;
    const r = onAct(b.dataset.act, s);
    if (b.dataset.act === 'takeDown' && r?.ok) list(); else page();
  });
  const artEl = $('.bv-art');
  artEl.addEventListener('pointerdown', (e) => { dragX = e.clientX; artEl.setPointerCapture?.(e.pointerId); });
  artEl.addEventListener('pointermove', (e) => { if (dragX == null) return; yaw += (e.clientX - dragX) * 0.012; dragX = e.clientX; });
  const up = () => { dragX = null; }; artEl.addEventListener('pointerup', up); artEl.addEventListener('pointercancel', up);

  let lastFill = 0;
  const api = {
    get isOpen() { return open; },
    get one() { return one; },
    get who() { return who; },
    get yaw() { return yaw; },
    get armed() { return armed > g().T; },
    set who(v) { who = v === 'team' ? 'team' : 'mine'; sig = ''; if (open) (one == null ? fill() : page()); },
    get at() { return at; },
    get sheet() { return sheet; },
    open() { open = true; el.hidden = false; doc.body.dataset.built = ''; who = 'mine'; sideOn = false; at = null; list(); if (online()) { ask(null); lastAsk = performance.now(); } },
    close() { open = false; el.hidden = true; delete doc.body.dataset.built; one = null; sheet = false; at = null; },
    systems,
    // the server's answer: the team's systems, and the one asked for
    take(m) {
      data = { worn: m.worn ?? null, systems: m.systems ?? [], shown: m.shown ?? (data?.shown?.sys === at ? data.shown : null) };
      if (!open) return;
      if (sheet) sheetFill(); else if (far()) { if (one != null) { if (byId(one)) page(); else list(); } else fill(); }
    },
    show, list,
    tick(t) {
      if (!open) return;
      watchHits();
      if (online() && (sheet || far()) && performance.now() - lastAsk > 5000) { lastAsk = performance.now(); ask(at); }   // every 5 s while open (choice)
      if (sheet) return;
      if (one != null) { art(t); if (t - lastFill > 0.5) { lastFill = t; page(); } }
      else if (t - lastFill > 0.5) { lastFill = t; fill(); }
    },
    el,
  };
  return api;
}
