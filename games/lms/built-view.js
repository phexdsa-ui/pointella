// Last Man Standing: the 🏗 page, what you and your team built (docs/lms/built.md; Phex: "plan an
// overview of built things in galaxy ... attributes, nice visuals of the structure. clear arrangement
// of systems, navigation quick links to view live"). Step 1: the system you are in, offline and online.
//
//   const bv = createBuiltView({ before, game, me, onLook })
//   bv.open() / bv.close() / bv.isOpen / bv.tick(t)   tick: every frame while open
//   bv.show(id)                                       a structure's page; bv.list() back to the list
//   bv.who = 'mine' | 'team'                          the tabs (Phex: "switchable between own and team", "opens on mine")
//
// Icons and numbers only on the page (Phex: "lesser texts. icons. numbers only"); the words of a structure
// are in its sideboard (ⓘ): on its side at the right, upright the bottom half (Phex: "think upright the
// sideboard becomes bottom half?"). Tabs and keys, no pills (Phex: "serious tab design").
import { BRAND } from '../../ui/brand.js';
import { STRUCT, REPAIR } from './build.js';
import { TEAMS } from './rules.js';
import { KIND_COLOUR } from './build-view.js';
import { structModel, drawStruct } from './struct-art.js';
import { dotIcons, ti, res } from './icons.js';

const C = BRAND.color, TAU = Math.PI * 2;
const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// what mending costs now (the same sum as build.js repairCost)
function repairCost(s) {
  const K = STRUCT[s.kind], miss = Math.max(0, K.hp - s.hp) / K.hp;
  return Object.fromEntries(Object.entries(K.cost).map(([k, n]) => [k, Math.max(1, Math.ceil(n * REPAIR.share * miss))]));
}
const n1 = (x) => (Math.round(x * 10) / 10).toString();
const hrs = (s) => (s >= 3600 ? `${n1(s / 3600)} h` : `${Math.round(s / 60)} min`);

// what a kind does, in numbers: [icon key, number, its word]; its words only in the sideboard
export function statsOf(s, g = null) {
  const K = STRUCT[s.kind], out = [['health', `${Math.ceil(s.hp)}/${K.hp}`, 'health']];
  if (K.range) out.push(['range', K.range, 'fire range'], ['damage', `${K.dps}/s`, 'damage a second']);
  if (K.energy) out.push(['energy', `+${K.energy}/s`, 'energy a second']);
  if (K.burn) out.push(['gas', `−${K.burn}/s`, 'gas it burns a second']);
  if (K.near) out.push(['reach', K.near, 'mining reach'], ['dig', `${K.rate}/s`, 'digs a second'], ['store', `${Math.floor(s.store ?? 0)}/${K.store}`, 'in its store']);
  if (K.jump) out.push(['jump', K.jump, 'energy a jump']);
  if (K.cmd) out.push(['command', `+${K.cmd}`, 'command']);
  if (K.log) out.push(['logistics', `+${K.log}`, 'logistics']);
  if (K.gate || s.kind === 'gateway') out.push(['opens', s.kind === 'gateway' ? 'rift' : 'veil', s.kind === 'gateway' ? 'opens the gravity rift' : 'opens the ion veil']);
  if (K.make) out.push(['antimatter', `+${K.make}/s`, 'antimatter a second']);
  if (K.fix && !s.built && s.fixAt && g) out.push(['time', hrs(Math.max(0, s.fixAt - g.T)), 'until repaired']);
  return out;
}

export function createBuiltView({ before, game, me, onLook, onAct = () => ({ ok: false }), isHome = () => false, sysName = () => '', doc = document }) {
  const el = doc.createElement('div'); el.id = 'built'; el.hidden = true;
  el.innerHTML = `<div class="bv-in">
  <div class="bv-list">
    <div class="bv-bar pt-panel"><i class="ti" data-ic="system"></i><b class="bv-name"></b><span class="bv-home"></span><span class="bv-people"></span></div>
    <nav class="pt-tabs bv-tabs" role="tablist"><button class="pt-tab on" role="tab" data-who="mine" data-ic="mine" title="Mine: what you built" aria-selected="true"><b></b></button><button class="pt-tab" role="tab" data-who="team" data-ic="team" title="Team: what your team built here" aria-selected="false"><b></b></button></nav>
    <div class="bv-sum"></div>
    <div class="bv-split"><canvas class="bv-map" title="Your structures in this system: tap one"></canvas>
    <div class="bv-rows"></div>
    <p class="bv-none" hidden><i class="ti big" data-ic="build"></i></p></div>
  </div>
  <div class="bv-one" hidden>
    <div class="bv-top"><button class="pt-key bv-back" data-ic="menu" title="Back to the list" aria-label="Back to the list"></button><b class="bv-oname"></b><button class="pt-key bv-prev" data-ic="back" title="The one before" aria-label="The one before"></button><span class="bv-of"></span><button class="pt-key bv-next" data-ic="next" title="The next one" aria-label="The next one"></button><button class="pt-key bv-info" data-ic="info" title="About it" aria-label="About it"></button></div>
    <div class="bv-body"><canvas class="bv-art" title="Drag to turn it"></canvas><div class="bv-side pt-panel" hidden></div></div>
    <div class="bv-stats"></div>
    <div class="bv-keys"><button class="pt-key main bv-look" data-ic="map" title="Show on map: the camera on it" aria-label="Show on map"></button><button class="pt-key bv-act" data-act="repair" data-ic="repair" title="Repair: it mends in 20 s, you pay by the damage" aria-label="Repair"><span></span></button><button class="pt-key bv-act" data-act="defend" data-ic="defend" title="Defend: your fleets at home fly to it" aria-label="Defend"><span></span></button><button class="pt-key danger bv-act" data-act="takeDown" data-ic="takedown" title="Take down: half its cost back. Tap twice" aria-label="Take down"><span></span></button></div>
  </div>
</div>`;
  before.parentNode.insertBefore(el, before);
  const $ = (s) => el.querySelector(s);
  const put = (n, html) => { if (n.dataset.html !== html) { n.dataset.html = html; n.innerHTML = html; dotIcons(n); } };
  dotIcons(el);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  let open = false, who = 'mine', one = null, sig = '', yaw = 0, dragX = null, sideOn = false;
  const g = () => game(), ME = () => me();
  const mineOf = () => { const G = g(), p = G.P(ME()); return (G.structs ?? []).filter((s) => s.team === p.team && (who === 'team' || s.owner === ME())); };
  const kinds = (list) => [...new Set(list.map((s) => s.kind))].sort((a, b) => Object.keys(STRUCT).indexOf(a) - Object.keys(STRUCT).indexOf(b));
  // a structure losing health is being hit: a rose glow for 3 s (seen here, from its health)
  const lastHp = new Map(), hitAt = new Map();
  function watchHits() { const G = g(); for (const s of G.structs ?? []) { const was = lastHp.get(s.id); if (was != null && s.hp < was - 0.01) hitAt.set(s.id, G.T); lastHp.set(s.id, s.hp); } }
  const isHit = (s) => hitAt.has(s.id) && g().T - hitAt.get(s.id) < 3;
  const teamRgb = () => rgb(TEAMS[g().P(ME()).team]?.color ?? C['mood-mint']);

  // ---------- the list: the bar, the tabs, the small map, a row a kind ----------
  function list() {
    one = null; $('.bv-one').hidden = true; $('.bv-list').hidden = false; sig = ''; fill();
  }
  function healthDots(s) {
    const K = STRUCT[s.kind], f = s.hp / K.hp, hit = isHit(s);
    const col = !s.built ? C['ink-muted'] : s.rep > 0 ? C['mood-lilac'] : hit ? C['mood-rose'] : f < 0.5 ? C['mood-amber'] : C['mood-mint'];
    return `<i class="bv-hp${hit ? ' hit' : ''}" style="--c:${col};--f:${Math.max(0.08, f).toFixed(2)}" title="${Math.ceil(s.hp)} of ${K.hp}"></i>`;
  }
  function fill() {
    const G = g(), p = G.P(ME()), all = (G.structs ?? []).filter((s) => s.team === p.team), mine = all.filter((s) => s.owner === ME());
    $('.bv-name').textContent = sysName() || 'Chill world';
    put($('.bv-home'), isHome() ? ti('home') : '');
    const people = G.players.filter((q) => q.team === p.team && !q.bot && !q.away).length;
    put($('.bv-people'), `${ti('people')}${people}`);
    const [tm, tt] = el.querySelectorAll('.bv-tabs .pt-tab');
    tm.querySelector('b').textContent = mine.length; tt.querySelector('b').textContent = all.length;
    for (const b of [tm, tt]) { const on = b.dataset.who === who; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    const shown = who === 'mine' ? mine : all, energy = shown.filter((s) => s.built).reduce((n, s) => n + (STRUCT[s.kind].energy ?? 0), 0);
    put($('.bv-sum'), `<span title="Built here">${ti('count')}${shown.length}</span>${energy ? res('energy', `+${n1(energy)}/s`) : ''}`);
    const ks = kinds(shown), now = ks.map((k) => `${k}:${shown.filter((s) => s.kind === k).length}`).join() + who;
    $('.bv-none').hidden = shown.length > 0;
    if (now !== sig) {
      sig = now;
      $('.bv-rows').innerHTML = ks.map((k) => {
        const n = shown.filter((s) => s.kind === k).length, st = statsOf(shown.find((s) => s.kind === k), G).slice(1, 3);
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
    if (G.sys) {
      for (const b of G.sys.bodies) if (b.kind === 'planet') for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; dot(cx + Math.cos(a) * b.orb * k, cy + Math.sin(a) * b.orb * k, 0.8, C['ink-muted'], 0.35); }
      dot(cx, cy, Math.max(4, G.sys.sun.r * k), C['mood-amber'], 0.9);
      G.sys.bodies.forEach((b, i) => { if (b.kind !== 'planet') return; const q = G.sys.at(i); dot(cx + q.x * k, cy + q.y * k, 2.5, C['mood-sky'], 0.8); });
    }
    const p = G.P(ME()), team = TEAMS[p.team]?.color ?? C['mood-mint'];
    marks = [];
    for (const s of G.structs ?? []) {
      if (s.team !== p.team) continue;
      const mine = s.owner === ME(), on = who === 'team' || mine, sx = cx + s.x * k, sy = cy + s.y * k;
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dot(sx + Math.cos(a) * 6, sy + Math.sin(a) * 6, 1, team, on ? 0.9 : 0.3); }
      dot(sx, sy, 3.2, KIND_COLOUR[s.kind] ?? C.dot, on ? 1 : 0.35);
      if (isHit(s)) dot(sx, sy, 9, C['mood-rose'], 0.3);
      if (on) marks.push({ s, x: sx, y: sy });
    }
    dot(cx + p.x * k, cy + p.y * k, 3, C.ink, 0.9);
    x.globalAlpha = 1;
  }

  // ---------- a structure's page ----------
  function show(id) {
    const s = (g().structs ?? []).find((q) => q.id === id); if (!s) return list();
    one = id; $('.bv-list').hidden = true; $('.bv-one').hidden = false; yaw = 0.6;
    page();
  }
  function page() {
    const G = g(), s = (G.structs ?? []).find((q) => q.id === one); if (!s) return list();
    const K = STRUCT[s.kind], shown = mineOf(), i = shown.findIndex((q) => q.id === one);
    put($('.bv-oname'), `${ti(`st-${s.kind}`)}<span>${esc(K.name)}</span>`);
    $('.bv-of').textContent = shown.length > 1 ? `${i + 1}/${shown.length}` : '';
    $('.bv-prev').hidden = $('.bv-next').hidden = shown.length < 2;
    put($('.bv-stats'), statsOf(s, G).map(([ic, v, w]) => `<span title="${esc(w)}">${ti(ic)}<b>${esc(v)}</b></span>`).join('') + (s.built ? '' : `<span title="On its way: a convoy brings what it costs">${ti('wait')}</span>`) + `<span class="bv-hps">${healthDots(s)}</span>`);
    keys(s);
    side();
  }
  // the keys: each with what it costs or does, in numbers (Phex: "icons. numbers only")
  let armed = 0;
  function keys(s) {
    const G = g(), K = STRUCT[s.kind], mine = s.owner === ME(), hurt = s.built && s.hp < K.hp - 0.5;
    const [rep, def, td] = ['repair', 'defend', 'takeDown'].map((a) => el.querySelector(`.bv-act[data-act="${a}"]`));
    const cost = repairCost(s), home = G.fleets.filter((f) => f.owner === ME() && f.state === 'home' && f.ships > 0).length;
    put(rep.querySelector('span'), hurt ? Object.entries(cost).slice(0, 2).map(([k, n]) => res(k, n)).join('') : '');
    rep.disabled = !hurt || s.rep > 0; rep.classList.toggle('busy', s.rep > 0);
    put(def.querySelector('span'), `${home}`); def.disabled = !home;
    td.hidden = !mine || !!K.ruin;
    put(td.querySelector('span'), res('ore', `+${Math.floor((K.cost.ore ?? 0) * REPAIR.back)}`));
    td.classList.toggle('armed', armed > G.T);
  }
  // the sideboard: the words (icon + word, resources in their colour)
  function side() {
    const b = $('.bv-side'); b.hidden = !sideOn; el.classList.toggle('side-on', sideOn); $('.bv-info').classList.toggle('on', sideOn);
    if (!sideOn || one == null) return;
    const G = g(), s = (G.structs ?? []).find((q) => q.id === one); if (!s) return;
    const K = STRUCT[s.kind], by = G.P(s.owner), team = TEAMS[s.team]?.color;
    put(b, `<h3>${ti(`st-${s.kind}`)}${esc(K.name)}</h3><p>${esc(K.about)}.</p>
      <p class="bv-by">${ti('build')}<b style="color:${team}">${s.owner === ME() ? 'You' : esc(by?.name ?? 'a teammate')}</b>${s.built ? '' : ` · ${ti('wait')}on its way`}</p>
      <ul>${statsOf(s, G).map(([ic, v, w]) => `<li>${ti(ic)}<b>${esc(v)}</b> ${esc(w)}</li>`).join('')}</ul>
      <p class="bv-cost">${ti('ore')}cost ${Object.entries(K.cost).map(([k, n]) => res(k, n, true)).join(' ')}</p>
      <p>${ti('map')}<b>Show on map</b>: the camera on it.</p>
      <p>${ti('repair')}<b>Repair</b>: it mends in ${REPAIR.s} s; you pay by the damage, up to half its cost${s.built && s.hp < K.hp - 0.5 ? `: now ${Object.entries(repairCost(s)).map(([k, n]) => res(k, n, true)).join(' ')}` : ''}.</p>
      <p>${ti('defend')}<b>Defend</b>: your fleets at home fly to it.</p>
      ${s.owner === ME() && !K.ruin ? `<p>${ti('takedown')}<b>Take down</b> (tap twice): it goes, half its cost back: ${Object.entries(K.cost).map(([k, n]) => res(k, Math.floor(n * REPAIR.back), true)).join(' ')}.</p>` : ''}
      ${s.since != null ? `<p>${ti('time')}built ${hrs(Math.max(60, G.T - s.since))} ago</p>` : ''}`);
  }
  function step(d) { const shown = mineOf(); if (shown.length < 2) return; const i = shown.findIndex((q) => q.id === one); show(shown[(i + d + shown.length) % shown.length].id); }
  function art(t) {
    const c = $('.bv-art'), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const d = Math.min(2, doc.defaultView.devicePixelRatio || 1);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const x = c.getContext('2d'), s = (g().structs ?? []).find((q) => q.id === one); if (!s) return;
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    if (dragX == null) yaw += 0.006;
    const K = STRUCT[s.kind];
    drawStruct(x, structModel(s.kind), w, h, t, { yaw, zoom: 1.05, team: teamRgb(), fix: K.ruin ? (s.built ? 1 : 0.25) : null });
  }

  // ---------- taps ----------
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
  $('.bv-look').addEventListener('click', () => { const s = (g().structs ?? []).find((q) => q.id === one); if (!s) return; api.close(); onLook?.(s.x, s.y, s); });
  for (const b of el.querySelectorAll('.bv-act')) b.addEventListener('click', () => {
    const s = (g().structs ?? []).find((q) => q.id === one); if (!s) return;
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
    open() { open = true; el.hidden = false; doc.body.dataset.built = ''; who = 'mine'; sideOn = false; list(); },
    close() { open = false; el.hidden = true; delete doc.body.dataset.built; one = null; },
    show, list,
    // the box between the HUD's parts: right of the camera discs, under the avatar and the minimap, over the chat line
    place(box) { const s = $('.bv-in').style; s.left = `${box.left}px`; s.top = `${box.top}px`; s.right = `${box.right}px`; s.bottom = `${box.bottom}px`; },
    tick(t) {
      if (!open) return;
      watchHits();
      if (one != null) { art(t); if (t - lastFill > 0.5) { lastFill = t; page(); } }
      else if (t - lastFill > 0.5) { lastFill = t; fill(); }
    },
    el,
  };
  return api;
}
