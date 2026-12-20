// Last Man Standing: the hall editor (docs/lms/wings.md, step 2). Phex: "i want variance. customization".
// A night page over the game: the hall turning on the left (upright: on top), the parts on the right
// (upright: below) in tabs: a preset to start from, heart, frame, works, trophies, paint, sky. Keys for
// back, ↶ undo, ↻ roll and build (what it costs). Icons and numbers; the tabs are short words like the plan's mock.
//
//   const hv = createHallView({ before, onBuild, wing })
//     onBuild(recipe) -> { ok, why }   build it (offline: kept on the phone; the Wing bank pays in step 3)
//     wing() -> { name, tag, crest, level, members, on } | null   your Wing, for the top line and the limits
//   hv.open({ recipe, built, tier, level, earned, preview })   preview: tier keys I to IV to try every size
//   hv.close() / hv.isOpen / hv.recipe / hv.tab / hv.show(tab) / hv.tick(t)
//
// Offline (?hall) is a preview (choice while building): every tier, every trophy to try, building is free and
// kept in localStorage (lms.hall). Works go to the frame's slots in order: dragging them is not built yet.
import { HEARTS, FRAMES, WORKS, TROPHIES, PAINT, METALS, LIGHTS, DUSTS, NEBULAS, PRESETS, PRESET_IDS, COST,
  worksMax, trophyMax, locked, cleanRecipe, rollRecipe, costOf, packRecipe } from './hall.js';
import { hallModel, pieceModel } from './hall-art.js';
import { drawStruct, ART_PAL } from './struct-art.js';
import { crestCanvas } from './crest.js';
import { dotIcons, ti } from './icons.js';

const TABS = ['preset', 'heart', 'frame', 'works', 'trophy', 'paint', 'sky'];
const TAB_WORD = { preset: 'START', heart: 'HEART', frame: 'FRAME', works: 'WORKS', trophy: 'TROPHY', paint: 'PAINT', sky: 'SKY' };
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
const LEVEL_OF_TIER = [1, 1, 3, 6, 9];
const css = (k) => `rgb(${(ART_PAL[k] ?? [110, 118, 140]).join(',')})`;
const hrs = (s) => (s >= 3600 ? `${Math.round(s / 360) / 10}h` : `${Math.round(s / 60)}m`);
const kOre = (n) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : `${n}`);

const presets = new Map();
const presetModel = (id) => presets.get(id) ?? presets.set(id, hallModel({ ...PRESETS[id], trophies: [] }, { tier: 2, members: 6, on: 6 })).get(id);

export function createHallView({ before, onBuild = () => ({ ok: true }), wing = () => null, doc = document }) {
  const el = doc.createElement('div'); el.id = 'hall'; el.hidden = true;
  el.innerHTML = `<div class="hl-view">
    <canvas class="hl-art" title="Drag to turn it"></canvas>
    <div class="hl-top"><span class="hl-crest"></span><b class="hl-name"></b><span class="hl-tier"></span></div>
    <div class="hl-tiers" hidden>${[1, 2, 3, 4].map((t) => `<button class="pt-key" data-tier="${t}" title="See it as tier ${ROMAN[t]}" aria-label="Tier ${ROMAN[t]}">${ROMAN[t]}</button>`).join('')}</div>
    <div class="hl-keys hl-left"><button class="pt-key hl-close" data-ic="back" title="Back" aria-label="Back"></button><button class="pt-key hl-undo" data-ic="undo" title="Undo" aria-label="Undo"></button><button class="pt-key hl-roll" data-ic="roll" title="A whole new hall by chance" aria-label="Roll a new hall"></button></div>
    <div class="hl-keys hl-right"><button class="pt-key main hl-build" title="Build it" aria-label="Build it"><i class="ti" data-ic="build"></i><span class="hl-cost"></span></button></div>
  </div>
  <div class="hl-side pt-panel">
    <nav class="pt-tabs hl-tabs" role="tablist">${TABS.map((t) => `<button class="pt-tab" role="tab" data-tab="${t}">${TAB_WORD[t]}</button>`).join('')}</nav>
    <div class="hl-pane"><div class="hl-placed" hidden></div><div class="hl-opts"></div><div class="hl-sws"></div></div>
    <p class="hl-why" aria-live="polite"></p>
  </div>`;
  before.parentNode.insertBefore(el, before);
  const $ = (s) => el.querySelector(s);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  dotIcons(el);

  let open = false, tab = 'preset', recipe = null, built = null, tier = 1, level = 1, earned = [], preview = false, undo = [], seed = 1, model = null, why = '';
  let yaw = 0.6, pitch = 0.42, drag = null, spin = 0;
  const limits = () => ({ tier, level, earned });
  const say = (s) => { why = s; $('.hl-why').textContent = s; };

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
  $('.hl-build').addEventListener('click', () => {
    if (built && packRecipe(built) === packRecipe(recipe)) return;
    const res = onBuild(recipe) ?? { ok: true };
    if (!res.ok) { say(res.why ?? 'Not now'); return; }
    built = recipe; say(''); fill();
  });
  for (const b of el.querySelectorAll('.hl-tiers .pt-key')) b.addEventListener('click', () => {
    tier = Number(b.dataset.tier); level = LEVEL_OF_TIER[tier]; model = null;
    recipe = cleanRecipe(recipe, limits()); fill();
  });
  for (const b of el.querySelectorAll('.hl-tabs .pt-tab')) b.addEventListener('click', () => show(b.dataset.tab));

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
    if (lock) b.insertAdjacentHTML('beforeend', `<span class="lab lock">LV ${lock}</span>`);
    else if (cost != null) b.insertAdjacentHTML('beforeend', `<span class="lab">${ti('ore')}${kOre(cost)}</span>`);
    if (count != null) b.insertAdjacentHTML('beforeend', `<span class="cnt">${count}</span>`);
    b.addEventListener('click', () => { if (lock) { say(`Your Wing needs level ${lock}`); return; } onTap(); });
    tiles.push({ cv, model: kind === 'preset' ? presetModel(key) : pieceModel(kind, key, recipe), zoom: kind === 'preset' ? 1.2 : kind === 'frame' ? 0.8 : 1.35, live: kind === 'light' });
    return b;
  }
  function swatch(key, on, title, onTap) {
    const b = doc.createElement('button'); b.className = `hl-sw${on ? ' on' : ''}${key === 'none' ? ' none' : ''}`; b.dataset.key = key; b.title = title; b.setAttribute('aria-label', title);
    if (key !== 'none') b.style.setProperty('--c', css(key));
    b.addEventListener('click', onTap); return b;
  }
  const swRow = (label, list, cur, fn, word) => { const r = doc.createElement('div'); r.className = 'hl-swrow'; r.innerHTML = `<span class="hl-swl">${label}</span>`; for (const k of list) r.append(swatch(k, cur === k, `${word}: ${k}`, () => fn(k))); return r; };

  function fillPane() {
    tiles.length = 0;
    const opts = $('.hl-opts'), sws = $('.hl-sws'), placed = $('.hl-placed');
    opts.replaceChildren(); sws.replaceChildren(); placed.replaceChildren(); placed.hidden = tab !== 'works';
    const R = recipe;
    if (tab === 'preset') for (const id of PRESET_IDS) opts.append(tile('preset', id, { title: `Start from: ${id}`, onTap: () => set({ ...PRESETS[id], trophies: R.trophies }) }));
    if (tab === 'heart') for (const h of HEARTS) opts.append(tile('heart', h, { on: R.heart === h, lock: locked(h, level), cost: built?.heart === h ? null : COST.heart.ore, title: `Heart: ${h}`, onTap: () => set({ ...R, heart: h }) }));
    if (tab === 'frame') for (const f of FRAMES) opts.append(tile('frame', f, { on: R.frame === f, cost: built?.frame === f ? null : COST.frame.ore, title: `Frame: ${f}`, onTap: () => set({ ...R, frame: f }) }));
    if (tab === 'works') {
      const max = worksMax(tier);
      R.works.forEach((w, i) => { const b = doc.createElement('button'); b.className = 'hl-chip'; b.dataset.i = i; b.dataset.key = w; b.title = `Take away: ${w}`; b.setAttribute('aria-label', b.title);
        const cv = doc.createElement('canvas'); b.append(cv); tiles.push({ cv, model: pieceModel('work', w, R), zoom: 1.4 });
        b.addEventListener('click', () => set({ ...R, works: R.works.filter((_, j) => j !== i) })); placed.append(b); });
      for (let i = R.works.length; i < max; i++) { const s = doc.createElement('span'); s.className = 'hl-chip empty'; placed.append(s); }
      for (const w of WORKS) opts.append(tile('work', w, { lock: locked(w, level), cost: COST.work[w], count: R.works.filter((x) => x === w).length || null, title: `Add: ${w}`,
        onTap: () => { if (R.works.length >= max) { say(tier < 4 ? `${max} works on a tier ${ROMAN[tier]} hall` : 'Every slot is taken'); return; } set({ ...R, works: [...R.works, w] }); } }));
    }
    if (tab === 'trophy') {
      const max = trophyMax(tier);
      if (!earned.length) opts.insertAdjacentHTML('beforeend', `<p class="hl-none"><i class="ti big" data-ic="treasure"></i></p>`);
      for (const t of TROPHIES) { const have = earned.filter((x) => x === t).length; if (!have) continue; const up = R.trophies.filter((x) => x === t).length;
        opts.append(tile('trophy', t, { on: up > 0, count: `${up}/${have}`, title: `Trophy: ${t}`,
          onTap: () => { if (up < have && R.trophies.length < max) set({ ...R, trophies: [...R.trophies, t] }); else { const i = R.trophies.lastIndexOf(t); if (i >= 0) set({ ...R, trophies: R.trophies.filter((_, j) => j !== i) }); else say(`${max} trophies on a tier ${ROMAN[tier]} hall`); } } })); }
    }
    if (tab === 'paint') {
      sws.append(swRow('A', PAINT, R.a, (k) => set({ ...R, a: k }), 'Colour A'), swRow('B', PAINT, R.b, (k) => set({ ...R, b: k }), 'Colour B'), swRow(ti('build'), METALS, R.metal, (k) => set({ ...R, metal: k }), 'Metal'));
      for (const l of LIGHTS) opts.append(tile('light', l, { on: R.lights === l, title: `Lights: ${l}`, onTap: () => set({ ...R, lights: l }) }));
    }
    if (tab === 'sky') {
      for (const d of DUSTS) opts.append(tile('dust', d, { on: R.dust === d, title: `Dust: ${d}`, onTap: () => set({ ...R, dust: d }) }));
      sws.append(swRow(ti('nebula'), NEBULAS, R.nebula, (k) => set({ ...R, nebula: k }), 'Nebula'));
    }
    dotIcons(el);
    for (const t of tiles) { const r = t.cv.getBoundingClientRect(); t.w = Math.max(40, Math.round(r.width || 100)); t.h = Math.max(30, Math.round(r.height || 64)); t.cv.width = t.w * 2; t.cv.height = t.h * 2; drawTile(t, 2.2); }
  }
  function drawTile(t, time) { const g = t.cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, t.w, t.h); drawStruct(g, t.model, t.w, t.h, time, { yaw: 0.6, pitch: 0.4, zoom: t.zoom, dot: 0.8, team: ART_PAL.mint }); }

  function fill() {
    if (!recipe) return;
    const w = wing();
    const top = $('.hl-crest'); top.replaceChildren(); if (w?.crest) top.append(crestCanvas(w.crest, 30)); else top.innerHTML = ti('hall');
    $('.hl-name').textContent = w ? `[${w.tag}] ${w.name}` : '';
    $('.hl-tier').innerHTML = `<span class="k">${ROMAN[tier]}</span>${ti('people')}${w?.members ?? 8}`;
    $('.hl-tiers').hidden = !preview;
    for (const b of el.querySelectorAll('.hl-tiers .pt-key')) b.classList.toggle('main', Number(b.dataset.tier) === tier);
    for (const b of el.querySelectorAll('.hl-tabs .pt-tab')) { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }
    $('.hl-undo').disabled = !undo.length;
    const same = built && packRecipe(built) === packRecipe(recipe), c = costOf(built, recipe);
    $('.hl-build').disabled = !!same;
    $('.hl-cost').innerHTML = same ? ti('ok') : c.ore ? `${ti('ore')}${kOre(c.ore)} ${ti('time')}${hrs(c.s)}` : ti('ok');
    dotIcons(el);
    fillPane();
  }
  function show(t) { tab = TABS.includes(t) ? t : 'preset'; say(''); fill(); }

  // ---------- the hall, drawn every frame while open ----------
  function tick(t) {
    if (!open) return;
    const r = art.getBoundingClientRect(), W = Math.round(r.width), Hh = Math.round(r.height); if (!W || !Hh) return;
    if (art.width !== W * 2 || art.height !== Hh * 2) { art.width = W * 2; art.height = Hh * 2; }
    const w = wing();
    if (!model) model = hallModel(recipe, { tier, members: w?.members ?? 8, on: w?.on ?? 6 });
    if (!drag) yaw += 0.004;
    const g = art.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, Hh);
    drawStruct(g, model, W, Hh, t, { yaw, pitch, zoom: 0.95, dy: 0.02, team: ART_PAL.mint });
    for (const x of tiles) if (x.live) drawTile(x, t);   // the lights' keys show how they light
  }
  let raf = 0; const loop = (now) => { tick(now / 1000); raf = open ? requestAnimationFrame(loop) : 0; };

  const api = {
    open({ recipe: r = null, built: bt = null, tier: tr = 1, level: lv = null, earned: ea = [], preview: pv = false } = {}) {
      tier = Math.max(1, Math.min(4, tr | 0)); level = lv ?? LEVEL_OF_TIER[tier]; earned = [...ea]; preview = !!pv;
      built = bt ? cleanRecipe(bt, limits()) : null;
      recipe = cleanRecipe(r ?? built ?? { ...PRESETS.bastion, trophies: [] }, limits());
      undo = []; model = null; open = true; el.hidden = false; document.body.dataset.hall = '';
      seed = (Date.now() % 100000) + 1; tab = built ? 'heart' : 'preset'; say(''); fill();
      if (!raf) raf = requestAnimationFrame(loop);
    },
    close() { open = false; el.hidden = true; delete document.body.dataset.hall; },
    get isOpen() { return open; }, get recipe() { return recipe; }, get built() { return built; }, get tab() { return tab; }, get tier() { return tier; }, get why() { return why; },
    get model() { return model; },
    show, tick, el,
  };
  return api;
}
