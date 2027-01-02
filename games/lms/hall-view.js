// Last Man Standing: the hall editor (docs/lms/wings.md, step 2). Phex: "i want variance. customization".
// A night page over the game: the hall turning on the left (upright: on top), the parts on the right
// (upright: below) in tabs: a preset to start from, heart, frame, works, trophies, paint, sky. Keys for
// back, ↶ undo, ↻ roll and build (what it costs). Icons and numbers; the tabs are short words like the plan's mock.
//
//   const hv = createHallView({ before, onBuild, wing, onHangar })   onHangar(): the Hangar key (hangar-view.js)
//     onBuild(recipe) -> { ok, why }   build it (offline: kept on the phone; the Wing bank pays in step 3)
//     wing() -> { name, tag, crest, level, members, on } | null   your Wing, for the top line and the limits
//   hv.open({ recipe, built, tier, level, earned, preview, owned, treasures, onAnalyse, onTake, speed })
//     preview: tier keys I to IV to try every size; owned: the Wing looks (treasure.js) whose pieces it offers;
//     treasures { monster: n }: the OPEN tab, a tap analyses one at the heart: onAnalyse(kind) -> loot id, or { why } when not here,
//     or a promise of one (online: the server draws it)
//     (drawn when it starts), onTake(kind, id) when the bar is full; closing stops it, the treasure stays
//   hv.close() / hv.isOpen / hv.recipe / hv.tab / hv.show(tab) / hv.tick(t)
//
// Offline (?hall) is a preview (choice while building): every tier, every trophy to try, building is free and
// kept in localStorage (lms.hall). Works go to the frame's slots in order: dragging them is not built yet.
import { HEARTS, FRAMES, WORKS, TROPHIES, PAINT, METALS, LIGHTS, DUSTS, NEBULAS, PRESETS, PRESET_IDS, COST,
  worksMax, trophyMax, locked, cleanRecipe, rollRecipe, costOf, packRecipe, ownsPiece } from './hall.js';
import { hallModel, pieceModel, stale } from './hall-art.js';
import { drawHall } from './hall-models.js';
import { lootOf, RARITY, SURE } from './treasure.js';
import { drawJunk } from './junk-art.js';
import { longTag } from './wings.js';
import { MONSTERS } from './rules.js';
import { drawMonster, drawTreasure } from './monsters.js';
import { BRAND } from '../../ui/brand.js';
import { ART_PAL } from './struct-art.js';
import { crestCanvas } from './crest.js';
import { dotIcons, ti } from '../../ui/icons.js';
import { short, span, t as txt, inLang, lower } from '../../ui/text.js';
import { createWindow } from '../../ui/window.js';

const TABS = ['open', 'preset', 'heart', 'frame', 'works', 'trophy', 'paint', 'sky'];
const TAB_WORD = { open: txt('OPEN'), preset: txt('START'), heart: txt('HEART'), frame: txt('FRAME'), works: txt('WORKS'), trophy: txt('TROPHY'), paint: txt('PAINT'), sky: txt('SKY') };
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
const LEVEL_OF_TIER = [1, 1, 3, 6, 9];
const css = (k) => `rgb(${(ART_PAL[k] ?? [110, 118, 140]).join(',')})`;

const presets = new Map();
const presetModel = (id) => (presets.has(id) && !stale(presets.get(id)) ? presets.get(id) : presets.set(id, hallModel({ ...PRESETS[id], trophies: [] }, { tier: 2, members: 6, on: 6 })).get(id));

export function createHallView({ before, onBuild = () => ({ ok: true }), wing = () => null, onHangar = () => {}, doc = document }) {
  const win = createWindow({ id: 'hall', before, doc, say: '.hl-why', tabs: '.hl-tabs', html: `<div class="hl-view">
    <canvas class="hl-art" title="Drag to turn it"></canvas>
    <div class="hl-top"><span class="hl-crest"></span><b class="hl-name"></b><span class="hl-tier"></span></div>
    <div class="hl-tiers" hidden>${[1, 2, 3, 4].map((t) => `<button class="pt-key" data-tier="${t}" title="${txt('See it as tier {tier}', { tier: ROMAN[t] })}" aria-label="${txt('Tier {tier}', { tier: ROMAN[t] })}">${ROMAN[t]}</button>`).join('')}</div>
    <div class="hl-keys hl-left"><button class="pt-key hl-close" data-ic="back" title="Back" aria-label="Back"></button><button class="pt-key hl-hangar" data-ic="treasure" title="Hangar: wear your looks" aria-label="Hangar"></button><button class="pt-key hl-undo" data-ic="undo" title="Undo" aria-label="Undo"></button><button class="pt-key hl-roll" data-ic="roll" title="A whole new hall by chance" aria-label="Roll a new hall"></button></div>
    <div class="hl-keys hl-right"><button class="pt-key main hl-build" title="Build it" aria-label="Build it"><i class="ti" data-ic="build"></i><span class="hl-cost"></span></button></div>
  </div>
  <div class="hl-side pt-panel">
    <nav class="pt-tabs hl-tabs" role="tablist">${TABS.map((t) => `<button class="pt-tab" role="tab" data-tab="${t}">${TAB_WORD[t]}${t === 'open' ? '<b></b>' : ''}</button>`).join('')}</nav>
    <div class="hl-pane"><div class="hl-placed" hidden></div><div class="hl-opts"></div><div class="hl-sws"></div></div>
    <p class="hl-why" aria-live="polite"></p>
  </div>` });
  const { el, $ } = win;

  let open = false, tab = 'preset', recipe = null, built = null, tier = 1, level = 1, earned = [], preview = false, undo = [], seed = 1, model = null, why = '';
  let yaw = 0.6, pitch = 0.42, drag = null, spin = 0;
  let owned = [], treasures = {}, onAnalyse = null, onTake = () => {}, speed = 1, job = null, reveal = null, waiting = false;
  const limits = () => ({ tier, level, earned, owned });
  const say = (s) => { why = s; win.say(s); };

  // ---------- changing the recipe (every change can be undone) ----------
  function set(next, keepWhy = false) {
    const r = cleanRecipe(next, limits());
    if (packRecipe(r) === packRecipe(recipe)) { fill(); return false; }
    undo.push(recipe); if (undo.length > 60) undo.shift();
    recipe = r; model = null; if (!keepWhy) say('');
    fill(); return true;
  }
  $('.hl-undo').addEventListener('click', () => { if (!undo.length) return; recipe = undo.pop(); model = null; say(''); fill(); });
  $('.hl-roll').addEventListener('click', () => { seed = (seed * 48271 + 11) % 2147483647; set(rollRecipe(seed, limits())); });
  $('.hl-close').addEventListener('click', () => api.close());
  $('.hl-hangar').addEventListener('click', () => onHangar());
  $('.hl-build').addEventListener('click', () => {
    if (built && packRecipe(built) === packRecipe(recipe)) return;
    const res = onBuild(recipe) ?? { ok: true };
    if (!res.ok) { say(res.why ? inLang(res.why) : txt('Not now')); return; }
    built = recipe; say(''); fill();
  });
  for (const b of el.querySelectorAll('.hl-tiers .pt-key')) b.addEventListener('click', () => {
    tier = Number(b.dataset.tier); level = LEVEL_OF_TIER[tier]; model = null;
    recipe = cleanRecipe(recipe, limits()); fill();
  });
  win.onTab(show);

  // ---------- turning it by drag ----------
  const art = $('.hl-art');
  art.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; art.setPointerCapture?.(e.pointerId); });
  art.addEventListener('pointermove', (e) => { if (!drag) return; yaw = drag.yaw - (e.clientX - drag.x) / 160; pitch = Math.max(-0.2, Math.min(1.3, drag.pitch + (e.clientY - drag.y) / 200)); });
  const up = () => { drag = null; };
  art.addEventListener('pointerup', up); art.addEventListener('pointercancel', up);

  // ---------- the option keys ----------
  const tiles = [];   // { canvas, model } drawn again when the tab or the paint changes
  function tile(kind, key, { on = false, lock = 0, cost = null, count = null, title = key, onTap }) {
    const b = doc.createElement('button'); b.className = `hl-opt${on ? ' on' : ''}${lock ? ' locked' : ''}`; b.dataset.key = key; b.title = title; b.setAttribute('aria-label', title);
    const cv = doc.createElement('canvas'); b.append(cv);
    if (lock) b.insertAdjacentHTML('beforeend', `<span class="lab lock">${txt('LV {n}', { n: lock })}</span>`);
    else if (cost != null) b.insertAdjacentHTML('beforeend', `<span class="lab">${ti('ore')}${short(cost)}</span>`);
    if (count != null) b.insertAdjacentHTML('beforeend', `<span class="cnt">${count}</span>`);
    b.addEventListener('click', () => { if (lock) { say(txt('Your Wing needs level {lock}', { lock })); return; } onTap(); });
    tiles.push({ cv, make: () => (kind === 'preset' ? presetModel(key) : pieceModel(kind, key, recipe)), zoom: kind === 'preset' ? 1.2 : kind === 'frame' ? 0.8 : 1.35, live: kind === 'light' });
    return b;
  }
  function swatch(key, on, title, onTap) {
    const b = doc.createElement('button'); b.className = `hl-sw${on ? ' on' : ''}${key === 'none' ? ' none' : ''}`; b.dataset.key = key; b.title = title; b.setAttribute('aria-label', title);
    if (key !== 'none') b.style.setProperty('--c', css(key));
    b.addEventListener('click', onTap); return b;
  }
  const swRow = (label, list, cur, fn, word) => { const r = doc.createElement('div'); r.className = 'hl-swrow'; r.innerHTML = `<span class="hl-swl">${label}</span>`; for (const k of list) r.append(swatch(k, cur === k, `${word}: ${txt(k)}`, () => fn(k))); return r; };

  const trTiles = [];
  function fillPane() {
    tiles.length = 0; trTiles.length = 0;
    const opts = $('.hl-opts'), sws = $('.hl-sws'), placed = $('.hl-placed');
    opts.replaceChildren(); sws.replaceChildren(); placed.replaceChildren(); placed.hidden = tab !== 'works';
    const R = recipe;
    if (tab === 'open') {   // your treasures, by the monster they came from: a tap analyses one at the hall's heart
      const kinds = Object.keys(treasures).filter((k) => treasures[k] > 0);
      if (!kinds.length) opts.insertAdjacentHTML('beforeend', `<p class="hl-none"><i class="ti big" data-ic="treasure"></i></p>`);
      for (const k of kinds) { const b = doc.createElement('button'); b.className = `hl-opt hl-tr${job?.kind === k ? ' on' : ''}`; b.dataset.key = k; b.title = SURE[k] ?? txt('Analyse a treasure of the {k}', { k: lower(MONSTERS[k].name) }); if (SURE[k]) b.style.borderColor = BRAND.color[RARITY[k].col]; b.setAttribute('aria-label', b.title);
        const cv = doc.createElement('canvas'); b.append(cv); b.insertAdjacentHTML('beforeend', `<span class="cnt">×${treasures[k]}</span>`);
        b.addEventListener('click', () => analyse(k)); opts.append(b); trTiles.push({ cv, kind: k }); }
    }
    if (tab === 'preset') for (const id of PRESET_IDS) opts.append(tile('preset', id, { title: txt('Start from: {id}', { id: txt(id) }), onTap: () => set({ ...PRESETS[id], trophies: R.trophies }) }));
    if (tab === 'heart') for (const h of HEARTS.filter((k) => ownsPiece(k, owned))) opts.append(tile('heart', h, { on: R.heart === h, lock: locked(h, level), cost: built?.heart === h ? null : COST.heart.ore, title: txt('Heart: {h}', { h: txt(h) }), onTap: () => set({ ...R, heart: h }) }));
    if (tab === 'frame') for (const f of FRAMES) opts.append(tile('frame', f, { on: R.frame === f, cost: built?.frame === f ? null : COST.frame.ore, title: txt('Frame: {f}', { f: txt(f) }), onTap: () => set({ ...R, frame: f }) }));
    if (tab === 'works') {
      const max = worksMax(tier);
      R.works.forEach((w, i) => { const b = doc.createElement('button'); b.className = 'hl-chip'; b.dataset.i = i; b.dataset.key = w; b.title = txt('Take away: {w}', { w: txt(w) }); b.setAttribute('aria-label', b.title);
        const cv = doc.createElement('canvas'); b.append(cv); tiles.push({ cv, make: () => pieceModel('work', w, R), zoom: 1.4 });
        b.addEventListener('click', () => set({ ...R, works: R.works.filter((_, j) => j !== i) })); placed.append(b); });
      for (let i = R.works.length; i < max; i++) { const s = doc.createElement('span'); s.className = 'hl-chip empty'; placed.append(s); }
      for (const w of WORKS) opts.append(tile('work', w, { lock: locked(w, level), cost: COST.work[w], count: R.works.filter((x) => x === w).length || null, title: txt('Add: {w}', { w: txt(w) }),
        onTap: () => { if (R.works.length >= max) { say(tier < 4 ? txt('{max} works on a tier {tier} hall', { max, tier: ROMAN[tier] }) : txt('Every slot is taken')); return; } set({ ...R, works: [...R.works, w] }); } }));
    }
    if (tab === 'trophy') {
      const max = trophyMax(tier);
      if (!earned.length) opts.insertAdjacentHTML('beforeend', `<p class="hl-none"><i class="ti big" data-ic="treasure"></i></p>`);
      for (const t of TROPHIES) { const have = earned.filter((x) => x === t).length; if (!have) continue; const up = R.trophies.filter((x) => x === t).length;
        opts.append(tile('trophy', t, { on: up > 0, count: `${up}/${have}`, title: txt('Trophy: {t}', { t: txt(t) }),
          onTap: () => { if (up < have && R.trophies.length < max) set({ ...R, trophies: [...R.trophies, t] }); else { const i = R.trophies.lastIndexOf(t); if (i >= 0) set({ ...R, trophies: R.trophies.filter((_, j) => j !== i) }); else say(txt('{max} trophies on a tier {tier} hall', { max, tier: ROMAN[tier] })); } } })); }
    }
    if (tab === 'paint') {
      sws.append(swRow('A', PAINT, R.a, (k) => set({ ...R, a: k }), txt('Colour A')), swRow('B', PAINT, R.b, (k) => set({ ...R, b: k }), txt('Colour B')), swRow(ti('build'), METALS, R.metal, (k) => set({ ...R, metal: k }), txt('Metal')));
      for (const l of LIGHTS) opts.append(tile('light', l, { on: R.lights === l, title: txt('Lights: {l}', { l: txt(l) }), onTap: () => set({ ...R, lights: l }) }));
    }
    if (tab === 'sky') {
      for (const d of DUSTS.filter((k) => ownsPiece(k, owned))) opts.append(tile('dust', d, { on: R.dust === d, title: txt('Dust: {d}', { d: txt(d) }), onTap: () => set({ ...R, dust: d }) }));
      sws.append(swRow(ti('nebula'), NEBULAS, R.nebula, (k) => set({ ...R, nebula: k }), txt('Nebula')));
    }
    dotIcons(el);
    for (const t of trTiles) { const r = t.cv.getBoundingClientRect(), w = Math.max(40, Math.round(r.width || 100)), h = Math.max(30, Math.round(r.height || 64)); t.cv.width = w * 2; t.cv.height = h * 2; const g = t.cv.getContext('2d'); g.scale(2, 2); if (!SURE[t.kind]) drawMonster(g, t.kind, w / 2, h / 2, Math.min(w, h) * 0.22, 1.5); drawTreasure(g, w / 2, h / 2, Math.min(w, h) * (SURE[t.kind] ? 0.2 : 0.12), 1.5); }
    for (const t of tiles) { const r = t.cv.getBoundingClientRect(); t.w = Math.max(40, Math.round(r.width || 100)); t.h = Math.max(30, Math.round(r.height || 64)); t.cv.width = t.w * 2; t.cv.height = t.h * 2; drawTile(t, 2.2); }
  }
  function drawTile(t, time) { if (!t.model || stale(t.model)) t.model = t.make(); const g = t.cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, t.w, t.h); drawHall(g, t.model, t.w, t.h, time, { yaw: 0.6, pitch: 0.4, zoom: t.zoom, dot: 0.8, team: ART_PAL.mint }); }

  function fill() {
    if (!recipe) return;
    const w = wing();
    const top = $('.hl-crest'); top.replaceChildren(); if (w?.crest) top.append(crestCanvas(w.crest, 30)); else top.innerHTML = ti('hall');
    $('.hl-name').textContent = w ? `[${longTag(w.team, w.tag)}] ${w.name}` : '';
    $('.hl-tier').innerHTML = `<span class="k">${ROMAN[tier]}</span>${ti('people')}${w?.members ?? 8}`;
    $('.hl-tiers').hidden = !preview;
    for (const b of el.querySelectorAll('.hl-tiers .pt-key')) b.classList.toggle('main', Number(b.dataset.tier) === tier);
    win.mark(tab);
    const nTr = Object.values(treasures).reduce((a, n) => a + n, 0), ot = el.querySelector('.hl-tabs [data-tab="open"]');
    ot.hidden = !onAnalyse; ot.querySelector('b').textContent = nTr ? `${nTr}` : '';
    $('.hl-undo').disabled = !undo.length;
    const same = built && packRecipe(built) === packRecipe(recipe), c = costOf(built, recipe);
    $('.hl-build').disabled = !!same;
    $('.hl-cost').innerHTML = same ? ti('ok') : c.ore ? `${ti('ore')}${short(c.ore)} ${ti('time')}${span(c.s, { tight: true })}` : ti('ok');
    dotIcons(el);
    fillPane();
  }
  function show(t) { tab = TABS.includes(t) ? t : 'preset'; say(''); fill(); }

  // ---------- analysing a treasure at the heart (Phex: "treasures open in the wings main structure") ----------
  // the loot is drawn when it starts (onAnalyse), taken only when the bar is full (onTake): leaving stops it
  function analyse(kind) {
    if (job) { say(txt('One at a time')); return; }
    if (!(treasures[kind] > 0)) return;
    if (waiting) return;
    const got = onAnalyse?.(kind);
    // online the server draws it (step 4b): an answer that comes later
    if (got && typeof got.then === 'function') { waiting = true; say('…'); got.then((r) => { waiting = false; if (open) start(kind, r); }); return; }
    start(kind, got);
  }
  function start(kind, got) {
    const id = typeof got === 'string' ? got : null; if (!id || !lootOf(id)) { say(got?.why ? inLang(got.why) : txt('Not here')); return; }
    job = { kind, id, t0: performance.now(), ms: RARITY[lootOf(id).rarity].s * 1000 * speed }; reveal = null; say(''); fill();
  }
  function finish() {
    const j = job; job = null; treasures[j.kind]--; onTake(j.kind, j.id);
    reveal = { id: j.id, t0: performance.now() }; say(`${lootOf(j.id).name} · ${txt(lootOf(j.id).rarity)}`); fill();
  }
  function drawJob(g, W, Hh, t) {
    const cx = W / 2, cy = Hh * 0.52;
    if (job) {
      const u = Math.min(1, (performance.now() - job.t0) / job.ms);
      // the beam: dots rising into the heart, the treasure turning in it
      for (let i = 0; i < 40; i++) { const k = (t * 0.8 + i / 40) % 1; g.fillStyle = `rgba(255,209,102,${0.8 * (1 - k)})`; g.beginPath(); g.arc(cx + Math.sin(i * 2.3 + t * 3) * 10 * (1 - k), Hh * 0.95 - k * (Hh * 0.95 - cy), 1.6, 0, Math.PI * 2); g.fill(); }
      drawTreasure(g, cx, cy + Math.sin(t * 2) * 3, 10, t);
      // the bar, dots filling
      const n = 24; for (let i = 0; i < n; i++) { g.fillStyle = i / n < u ? '#ffd166' : 'rgba(143,186,255,.25)'; g.beginPath(); g.arc(cx - n * 4 + i * 8, Hh * 0.12, 2.6, 0, Math.PI * 2); g.fill(); }
      if (u >= 1) finish();
    } else if (reveal) {
      const u = (performance.now() - reveal.t0) / 2500; if (u > 1) { reveal = null; return; }
      const L = lootOf(reveal.id), col = BRAND.color[RARITY[L.rarity].col] ?? '#fff';
      for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2 + i, d = 10 + u * 120 * (0.4 + 0.6 * ((i * 37) % 10) / 10); g.fillStyle = col; g.globalAlpha = 1 - u; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.2, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 1;
      if (L.key) { const s = Math.min(W, Hh) * 0.3 * Math.min(1, 0.4 + u * 3); drawJunk(g, L.key, cx - s / 2, cy - s / 2, s); }   // junk shows itself; a look shows in the Hangar
    }
  }

  // ---------- the hall, drawn every frame while open ----------
  function tick(t) {
    if (!open) return;
    const r = art.getBoundingClientRect(), W = Math.round(r.width), Hh = Math.round(r.height); if (!W || !Hh) return;
    if (art.width !== W * 2 || art.height !== Hh * 2) { art.width = W * 2; art.height = Hh * 2; }
    const w = wing();
    if (!model || stale(model)) model = hallModel(recipe, { tier, members: w?.members ?? 8, on: w?.on ?? 6 });
    if (!drag) yaw += 0.004;
    const g = art.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, Hh);
    drawHall(g, model, W, Hh, t, { yaw, pitch, zoom: 0.95, dy: 0.02, team: ART_PAL.mint });
    drawJob(g, W, Hh, t);
    for (const x of tiles) if (x.live || stale(x.model)) drawTile(x, x.live ? t : 2.2);   // the lights' keys show how they light
  }
  let raf = 0; const loop = (now) => { tick(now / 1000); raf = open ? requestAnimationFrame(loop) : 0; };

  const api = {
    open({ recipe: r = null, built: bt = null, tier: tr = 1, level: lv = null, earned: ea = [], preview: pv = false, owned: ow = [], treasures: tre = null, onAnalyse: an = null, onTake: tk = () => {}, speed: sp = 1 } = {}) {
      tier = Math.max(1, Math.min(4, tr | 0)); level = lv ?? LEVEL_OF_TIER[tier]; earned = [...ea]; preview = !!pv;
      owned = [...ow]; treasures = { ...(tre ?? {}) }; onAnalyse = an; onTake = tk; speed = sp; job = null; reveal = null;
      built = bt ? cleanRecipe(bt, limits()) : null;
      recipe = cleanRecipe(r ?? built ?? { ...PRESETS.bastion, trophies: [] }, limits());
      undo = []; model = null; open = true; el.hidden = false; document.body.dataset.hall = '';
      seed = (Date.now() % 100000) + 1; tab = onAnalyse && Object.values(treasures).some((n) => n > 0) ? 'open' : built ? 'heart' : 'preset'; say(''); fill();
      if (!raf) raf = requestAnimationFrame(loop);
    },
    close() { open = false; job = null; reveal = null; waiting = false; el.hidden = true; delete document.body.dataset.hall; },   // leaving stops an analysis: the treasure stays
    get isOpen() { return open; }, get recipe() { return recipe; }, get built() { return built; }, get tab() { return tab; }, get tier() { return tier; }, get why() { return why; },
    get model() { return model; }, get job() { return job; }, get treasures() { return treasures; },
    setOwned(o) { owned = [...o]; if (open) fill(); },
    show, tick, el,
  };
  return api;
}
