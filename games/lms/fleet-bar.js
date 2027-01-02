// The fleet sidebar and a fleet's ring: tap a disc to look at a fleet, hold or swipe for a group, the ring gives its orders.
// A part of the game's page (ui.js): ui is what the page shares with its parts (ui.g the game, ui.ME you, ui.view the map, ...).
import { fleetsNow } from './repair.js';
import { TYPES, TYPE_IDS, RULES, FLAGS } from './rules.js';
import { dotIcon } from '../../ui/icons.js';
import { ringDisc, addHalo, keepOn, drawHalo, FLEET_HALO } from './ring.js';
import { fleetState, fleetAct, fleetPips, ACT_GUARD_MS } from './fleet-state.js';
import { t as txt, inLang, tn as txn } from '../../ui/text.js';

export function createFleetBar(ui) {
  const { $ } = ui;
  // ---------- the sidebar ----------
  let swipe = null;
  function buildSide() {
    const side = $('side');
    side.querySelectorAll('.row').forEach((r) => r.remove());
    for (const f of ui.g.P(ui.ME).fleets) {
      const row = document.createElement('div');
      row.className = 'row';
      row.dataset.fid = f.id;
      row.innerHTML = `<button class="pt-disc fa" hidden><small></small></button><button class="fl" data-fid="${f.id}"><span class="no">${fleetPips(f.idx)}</span><span class="ic"></span><span class="n"></span><span class="fg"></span><span class="st"></span></button>`;
      side.append(row);
      const disc = row.querySelector('.fl');
      row.querySelector('.fa').addEventListener('click', (e) => fleetDo(f.id, e.currentTarget));
      let held = null;
      // Phex (2026-12-20): "single tap on fleet: select or unselect / double tap: select this fleet only / long tap:
      // focus view on fleet. show menu / single or double tap while ring is open, close the ring and perform the
      // action / long tap while ring is open sends the fleet home or retreats when in combat"
      // Phex (2026-12-22): "double tap on an already selected fleet (side bar) should toggle to select all"
      disc.addEventListener('pointerdown', (e) => {
        held = setTimeout(() => { held = 'done'; if (ringFid !== null) { closeRing(); homeOrRetreat(f); } else { focusFleet(f); openRing(f); } }, DISC_HOLD_MS);
        swipe = { y: e.clientY, x: e.clientX, from: f, on: null, seen: new Set() };
      });
      let lastUp = 0, toAll = false;   // toAll: what a double tap does, settled before its first tap changes the group
      const up = () => {
        const swiped = swipe?.on !== null && swipe?.on !== undefined;
        swipe = null;
        if (held === 'done') { held = null; return; }
        clearTimeout(held); held = null;
        if (swiped) return;
        const now = performance.now();
        closeRing();
        if (now - lastUp < DISC_DOUBLE_MS) { lastUp = 0; if (toAll) { selectAll(); ui.hint(txt('All {n} selected: tap the map', { n: ui.view.selected.size }), 1600); } else selectOnly(f); return; }
        lastUp = now;
        toAll = ui.view.selected.has(f.id) && !allSelected();
        toggle(f);
        if (!ui.view.selected.has(f.id)) ui.hint(ui.view.selected.size ? txt('Fleet {n} left the group · {n2} selected', { n: f.idx + 1, n2: ui.view.selected.size }) : txt('None selected'), 1400);
      };
      disc.addEventListener('pointermove', (e) => {
        // a swipe along the sidebar selects a group: every disc the finger crosses
        // (unselects them when it starts on a selected one)
        if (!swipe) return;
        if (swipe.on === null && Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) > 12) {
          clearTimeout(held); held = null;
          swipe.on = !ui.view.selected.has(swipe.from.id);
          closeRing();
        }
        if (swipe.on === null) return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#side .fl');
        const fl = el && ui.g.F(Number(el.dataset.fid));
        for (const x of [swipe.from, fl]) {
          if (!x || swipe.seen.has(x.id)) continue;
          swipe.seen.add(x.id);
          if (swipe.on) ui.view.selected.add(x.id); else ui.view.selected.delete(x.id);
        }
        ui.hint(ui.view.selected.size ? txt('{n} selected: tap the map', { n: ui.view.selected.size }) : txt('None selected'), 1600);
        updateSide();
      });
      disc.addEventListener('pointerup', up);
      disc.addEventListener('pointercancel', () => { clearTimeout(held); held = null; swipe = null; });
      disc.addEventListener('click', (e) => e.preventDefault());
    }
    updateSide();
  }
  const DISC_HOLD_MS = 550, DISC_DOUBLE_MS = 350;
  // only this fleet in the group (a double tap on its disc)
  function selectOnly(f) {
    ui.view.selected.clear(); ui.view.selected.add(f.id);
    closeRing(); updateSide();
    ui.hint(txt('Only fleet {n}', { n: f.idx + 1 }), 1400);
  }
  // a long tap on a disc while a ring is open: that fleet home, or out of its fight
  function homeOrRetreat(f) {
    if (f.battle) { const r = ui.g.retreat(ui.ME, f.id); ui.hint(r.ok ? txt('Fleet {n} retreats: home in {retreatS} s', { n: f.idx + 1, retreatS: RULES.retreatS }) : txt('Fleet {n}: {why}', { n: f.idx + 1, why: inLang(r.why) })); }
    else if (f.state === 'home') ui.hint(txt('Fleet {n} is home', { n: f.idx + 1 }), 1400);
    else { const r = ui.g.send(ui.ME, [f.id], { kind: 'home' }); ui.hint(r.ok ? txt('Fleet {n}: coming home', { n: f.idx + 1 }) : txt('Fleet {n}: {why}', { n: f.idx + 1, why: inLang(r.why) })); }
    updateSide();
  }
  // speed up these fleets, the ones that fly
  function boostFleets(list) {
    const flying = list.filter((f) => f.state === 'move' || f.state === 'hold');
    if (!flying.length) { ui.hint(txt('Speed up: no fleet is flying')); return 0; }
    const ok = flying.filter((f) => ui.g.boost(ui.ME, f.id).ok);
    if (ok.length) ui.hint(ok.length === 1 ? txt('Fleet {n}: speed up', { n: ok[0].idx + 1 }) : txt('{n} fleets speed up', { n: ok.length }));
    else { const f = flying[0]; ui.hint(txt('Speed up ready in {boostReady} s', { boostReady: Math.ceil(f.boostReady - ui.g.T) })); }
    updateSide();
    return ok.length;
  }
  // ⌂ under All: the selected fleets (or every one out) fly home (Phex: "fleets need also return to base buttons")
  $('homeAll').addEventListener('click', () => {
    const mine = ui.g.P(ui.ME).fleets, list = (ui.view.selected.size ? mine.filter((f) => ui.view.selected.has(f.id)) : mine).filter((f) => f.state !== 'home');
    if (!list.length) { ui.hint(txt('Every fleet is home')); return; }
    const r = ui.g.send(ui.ME, list.map((f) => f.id), { kind: 'home' });
    ui.hint(r.ok ? txn(r.sent, '{n} fleet coming home', '{n} fleets coming home') : r.why);
    updateSide();
  });
  // Together: your own formation flight, for every order (formation.js); this phone remembers it
  const FORM_KEY = 'lms.together';
  let formGame = null;   // the game this phone's choice was given to
  function formShow() {
    const p = ui.g.P(ui.ME), b = $('formAll');
    if (formGame !== ui.g && ui.g.phase === 'play' && p && !p.away) { formGame = ui.g; let on = false; try { on = localStorage.getItem(FORM_KEY) === '1'; } catch { /* private mode */ } if (on && !p.together) ui.g.together(ui.ME, true); }
    const on = !!p?.together; if (b.classList.contains('lit') !== on) { b.classList.toggle('lit', on); b.setAttribute('aria-pressed', String(on)); }
  }
  $('formAll').addEventListener('click', () => {
    const on = !ui.g.P(ui.ME).together, r = ui.g.together(ui.ME, on); if (!r.ok) { ui.hint(r.why); return; }
    try { localStorage.setItem(FORM_KEY, on ? '1' : '0'); } catch { /* private mode */ }
    ui.hint(on ? txt('Together: your fleets fly in formation') : txt('Each fleet flies at its own speed')); formShow();
  });
  $('boostAll').addEventListener('click', () => {
    const mine = ui.g.P(ui.ME).fleets;
    boostFleets(ui.view.selected.size ? mine.filter((f) => ui.view.selected.has(f.id)) : mine);
  });

  function toggle(f) {
    if (ui.view.selected.has(f.id)) ui.view.selected.delete(f.id); else ui.view.selected.add(f.id);
    if (ui.view.selected.size) ui.hint(txt('{n} selected: tap the map', { n: ui.view.selected.size }), 1600);
    updateSide();
  }
  function updateSide() {
    formShow();
    for (const f of ui.g.P(ui.ME).fleets) {
      const row = document.querySelector(`#side .row[data-fid="${f.id}"]`);
      if (!row) continue;
      const disc = row.querySelector('.fl');
      disc.classList.toggle('sel', ui.view.selected.has(f.id));
      disc.classList.toggle('empty', f.ships <= 0);
      disc.dataset.state = f.retreat > 0 ? 'retreat' : f.battle ? 'battle' : f.state;
      const ic = disc.querySelector('.ic');
      dotIcon(ic, f.type);
      disc.querySelector('.n').textContent = f.ships;
      disc.classList.toggle('fast', ui.g.T < f.boostUntil);
      const now = fleetState(ui.g, f), st = disc.querySelector('.st'), word = f.retreat > 0 ? txt('retreat {retreat} s', { retreat: f.retreat.toFixed(1) }) : f.state === 'monster' ? txt('fighting a monster') : now.word.toLowerCase();
      if (st.dataset.k !== now.key) { st.dataset.k = now.key; dotIcon(st, now.icon); }
      const flag = FLAGS[f.flag], fg = disc.querySelector('.fg'); fg.hidden = !flag; if (flag) dotIcon(fg, f.flag);
      disc.title = (flag ? txt('Fleet {n}: {ships} {name}, {name2} flagship, {word}', { n: f.idx + 1, ships: f.ships, name: TYPES[f.type].name, name2: flag.name, word }) : txt('Fleet {n}: {ships} {name}, {word}', { n: f.idx + 1, ships: f.ships, name: TYPES[f.type].name, word }));
      showAct(row.querySelector('.fa'), f);
    }
    $('all').classList.toggle('on', allSelected());
  }
  // the slot beside each fleet: Speed while it flies, Retreat while it fights, empty else (fleet-state.js)
  function showAct(b, f) {
    const a = fleetAct(ui.g, f), id = a?.id ?? '';
    if ((b.dataset.act ?? '') !== id) { b.dataset.act = id; b.dataset.since = performance.now(); b.hidden = !a; if (a) { dotIcon(b, a.icon); b.title = txt('{word}: fleet {n}', { word: a.word, n: f.idx + 1 }); b.setAttribute('aria-label', b.title); } }
    if (!a) return;
    b.classList.toggle('lit', a.on); b.classList.toggle('wait', a.wait > 0);
    const n = b.querySelector('small'), s = a.wait > 0 ? String(a.wait) : ''; if (n.textContent !== s) n.textContent = s;
  }
  function fleetDo(id, b) {
    const f = ui.g.F(id), a = f && fleetAct(ui.g, f); if (!a || a.id !== b.dataset.act || performance.now() - Number(b.dataset.since) < ACT_GUARD_MS) return;
    if (a.id === 'boost') { boostFleets([f]); return; }
    const r = ui.g.retreat(ui.ME, id); ui.hint(r.ok ? txt('Fleet {n} retreats: home in {retreatS} s', { n: f.idx + 1, retreatS: RULES.retreatS }) : txt('Fleet {n}: {why}', { n: f.idx + 1, why: inLang(r.why) })); updateSide();
  }
  // every fleet with ships is in the group
  function allSelected() {
    const mine = fleetsNow(ui.g.P(ui.ME));
    return mine.length > 0 && mine.filter((f) => f.ships > 0).every((f) => ui.view.selected.has(f.id));
  }
  // Phex: "all fleets should be preselected": a new game starts with every fleet in the group
  function selectAll() {
    ui.view.selected.clear();
    for (const f of fleetsNow(ui.g.P(ui.ME))) if (f.ships > 0) ui.view.selected.add(f.id);
    updateSide();
  }
  $('all').addEventListener('click', () => {
    const can = fleetsNow(ui.g.P(ui.ME)).filter((f) => f.ships > 0 && !f.battle && f.retreat <= 0);
    const allOn = can.length && can.every((f) => ui.view.selected.has(f.id));
    ui.view.selected.clear();
    if (!allOn) for (const f of can) ui.view.selected.add(f.id);
    ui.hint(allOn ? txt('None selected') : txt('{n} selected: tap the map', { n: ui.view.selected.size }), 1600);
    updateSide();
  });

  // ---------- a fleet's ring (Phex: "can they get on click pointella style ring menus?") ----------
  // Tap a fleet (its disc on the right, or the fleet on the map): the view goes
  // to it and the brand's discs open round it on a halo of drifting dots:
  // ✓ in the group (or not), 🎯 send just this one (then tap the map), ⌂ fly
  // home, ⤺ retreat, ⚡ speed up, and at home the next ship type. A tap on the
  // map closes it (and still gives the order). ✕ closes it too.
  const RING_R = FLEET_HALO.r, OUTER_R = 128;   // hud.css #fring: --R, --R2
  let ringFid = null, typesOpen = false;
  // the outer ring of ship types, fanned out round the type disc; the fleet's own type lit
  function toggleTypes(f) {
    const box = $('fring');
    box.querySelectorAll('.outer').forEach((b) => b.remove());
    typesOpen = !typesOpen;
    if (!typesOpen) return;
    const tb = box.querySelector('[data-id="type"]');
    const a0 = Math.atan2(Number(tb.style.getPropertyValue('--y')), Number(tb.style.getPropertyValue('--x')));
    TYPE_IDS.forEach((id, i) => {
      const a = a0 + (i - (TYPE_IDS.length - 1) / 2) * 0.44;
      const b = ringDisc(i, TYPE_IDS.length, { a, cls: 'outer', step: 30 });
      b.dataset.type = id; b.title = `${TYPES[id].name}: ${TYPES[id].about}`;
      b.innerHTML = `<span>${TYPES[id].name}</span>`;
      b.classList.toggle('on', id === f.type);
      dotIcon(b, id);
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const fl = ui.g.F(ringFid);
        if (fl && fl.type !== id) {
          const r = ui.g.setType(ui.ME, fl.id, id);
          ui.hint(r.ok ? txt('Fleet {n}: {name} · {about}', { n: fl.idx + 1, name: TYPES[id].name, about: TYPES[id].about }) : txt('Fleet {n}: {why}', { n: fl.idx + 1, why: inLang(r.why) }), 3200);
          updateSide();
        }
        toggleTypes(fl);
        updateRing();
      });
      box.append(b);
    });
  }
  function focusFleet(f) {
    ui.view.cam.x = f.x; ui.view.cam.y = f.y;
    ui.view.cam.z = Math.max(ui.view.cam.z, Math.min(ui.view.size.W, ui.view.size.H) / 1100);
    ui.clampCam();
  }
  function ringItems(f) {
    const flying = f.state === 'move' || f.state === 'hold';
    return [
      { id: 'sel', icon: ui.view.selected.has(f.id) ? 'group' : 'ungroup', label: ui.view.selected.has(f.id) ? txt('In group') : txt('Group'), on: ui.view.selected.has(f.id),
        run: () => { toggle(f); } },
      { id: 'send', icon: 'send', label: txt('Send'), off: f.ships <= 0 || f.retreat > 0 || f.state === 'battle',
        run: () => { ui.view.selected.clear(); ui.view.selected.add(f.id); updateSide(); ui.hint(txt('Fleet {n}: tap the map', { n: f.idx + 1 }), 1600); closeRing(); } },
      { id: 'home', icon: 'home', label: txt('Home'), off: f.state === 'home' || f.retreat > 0 || f.state === 'battle',
        run: () => { const r = ui.g.send(ui.ME, [f.id], { kind: 'home' }); ui.hint(r.ok ? txt('Fleet {n}: coming home', { n: f.idx + 1 }) : txt('Fleet {n}: {why}', { n: f.idx + 1, why: inLang(r.why) })); updateSide(); } },
      { id: 'ret', icon: 'retreat', label: txt('Retreat'), off: f.state === 'home' || f.retreat > 0,
        run: () => { const r = ui.g.retreat(ui.ME, f.id); ui.hint(r.ok ? txt('Fleet {n} retreats: home in {retreatS} s', { n: f.idx + 1, retreatS: RULES.retreatS }) : txt('Fleet {n}: {why}', { n: f.idx + 1, why: inLang(r.why) })); updateSide(); } },
      { id: 'boost', icon: 'boost', label: ui.g.T < f.boostReady && flying ? `${Math.ceil(f.boostReady - ui.g.T)} s` : txt('Speed'), off: !flying || ui.g.T < f.boostReady,
        run: () => boostFleets([f]) },
      // Phex: "the fleet type toggle is confusing - show the actual selection there and
      // when clicking do a pointella style outer ring"
      { id: 'type', icon: f.type, label: TYPES[f.type].name, off: f.state !== 'home' || !!f.battle, on: typesOpen,
        run: () => toggleTypes(f) },
      { id: 'close', icon: 'close', label: txt('Close'), run: () => closeRing() },
    ];
  }
  function openRing(f) {
    ui.fightPage.close(); ui.closeAim();
    ringFid = f.id; typesOpen = false;
    const box = $('fring');
    box.replaceChildren();
    addHalo(box);
    const mid = document.createElement('div'); mid.className = 'mid'; box.append(mid);
    const items = ringItems(f);
    items.forEach((it, i) => {
      const b = ringDisc(i, items.length);
      b.dataset.id = it.id;
      b.innerHTML = '<span></span>';
      b.addEventListener('click', (e) => { e.stopPropagation(); const now = ringItems(ui.g.F(ringFid)).find((x) => x.id === it.id); if (now && !now.off) now.run(); updateRing(); });
      box.append(b);
    });
    box.hidden = false;
    updateRing();
  }
  function closeRing() { ringFid = null; typesOpen = false; $('fring').hidden = true; $('fring').replaceChildren(); }
  function updateRing(t = 0) {
    if (ringFid === null) return;
    const f = ui.g.F(ringFid), box = $('fring');
    if (!f || ui.g.over) { closeRing(); return; }
    for (const it of ringItems(f)) {
      const b = box.querySelector(`[data-id="${it.id}"]`);
      if (!b) continue;
      dotIcon(b, it.icon);
      b.querySelector('span').textContent = it.label;
      b.disabled = !!it.off; b.classList.toggle('on', !!it.on);
    }
    box.querySelector('.mid').textContent = String(f.idx + 1);
    // round the fleet, kept on the screen
    if (typesOpen && (f.state !== 'home' || f.battle)) toggleTypes(f);
    keepOn(box, ui.view.toScreen(f.x, f.y, 46), { all: (typesOpen ? OUTER_R : RING_R) + 34, right: 70 });   // clear of the fleets
    // the halo: a dark disc with dots drifting round, like the floater's
    drawHalo(box.querySelector('.halo'), t, FLEET_HALO);
  }

  return {
    buildSide, boostFleets, toggle, updateSide, selectAll, openRing, closeRing, updateRing, get ringFid() { return ringFid; },
  };
}
