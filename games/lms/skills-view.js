// The skills and what is built: the skill keys, the build ring at a spot, bringing resources home, fortify and double.
// A part of the game's page (ui.js): ui is what the page shares with its parts (ui.g the game, ui.ME you, ui.view the map, ...).
import { isStarter, priceOf } from './repair.js';
import { RULES } from './rules.js';
import { BRAND } from '../../ui/brand.js';
import { dotIcon, dotSign } from '../../ui/icons.js';
import { KIND_COLOUR, reachOf } from './build-view.js';
import { ringDisc, addHalo, keepOn, drawHalo, BUILD_HALO } from './ring.js';
import { STRUCT, STRUCT_IDS, teamPays, ownKind } from './build.js';
import { RIFT } from './rift.js';
import { DO_SKILL, SKILL_WAIT, hasUnique, restOf, uniquesOf } from './staff.js';
import { SKILL_ICON } from './staff-view.js';
import { nameOf } from './commander.js';
import { discLabel } from './hud.js';
import { t as txt, inLang, tn as txn } from '../../ui/text.js';

export function createSkills(ui) {
  const { $ } = ui;
  // ---------- skills ----------
  function setMode(m, text) {
    ui.mode = ui.mode === m ? null : m;
    ui.closeAim(); if (ui.mode !== 'teleport') ui.tpClose(); if (ui.mode !== 'flag' && ui.flags?.kind) ui.flags.close();
    document.querySelectorAll('#skills .pt-disc').forEach((b) => b.classList.toggle('on', b.id === `sk-${ui.mode}`));
    if (ui.mode) ui.hint(text, 0); else ui.unhint();
  }
  // chill: the build ring (Phex picked C: "got to be a touch, spawn ring, show preview, select on the ring. confirm to
  // build by pressing the element in the mid process"). 🛠, then touch the map: a ring of the structures opens round that
  // spot, each with its cost in dots; a pick shows it in the middle and its outline on the spot; pressing the middle
  // builds it (a convoy brings it: "to build you need to wait for a convoy"). A touch anywhere else folds it away.
  const BRING_R = BUILD_HALO.r, ABORT_DOWN = 44,   // ✕ sits under the ring: room for it under the screen's edge too
     RES_DOT = { ore: BRAND.color['mood-amber'], ice: BRAND.color['mood-sky'], gas: BRAND.color['mood-lilac'], energy: BRAND.color['mood-coral'], crystal: BRAND.color['mood-mint'], antimatter: BRAND.color['mood-rose'] ?? BRAND.color['mood-coral'] };
  let buildKind = null, buildAt = null;
  const payer = (kind) => (teamPays(kind) ? ui.g.eco.bank(ui.g.P(ui.ME)) : ui.g.P(ui.ME));
  const costOf = (kind) => priceOf(ui.g.P(ui.ME), kind, STRUCT[kind].cost), first = (kind) => isStarter(ui.g.P(ui.ME), kind);   // the start's first solar array (repair.js): cheaper, beside the limits
  const canPay = (kind) => Object.entries(costOf(kind)).every(([r, n]) => (payer(kind)[r] ?? 0) >= n);
  // what a structure here would meet: go, short (red costs), nope (not allowed: the spot, the one station, no room
  // left) or wait (every convoy and drone is out); why says it in words for the hint
  function buildState(k) {
    const L = ui.g.bld.room(ui.ME, k), own = ownKind(k), spot = buildAt ? ui.g.bld.spot(ui.ME, k, buildAt.x, buildAt.y).why : null;
    if (spot) return { s: 'nope', why: txt('Not here: {why}', { why: spot }) };
    if (!first(k) && L.cmdUsed >= L.cmd) return { s: 'nope', why: own ? txt('Your command is full: {cmdUsed} of {cmd} structures of your own', { cmdUsed: L.cmdUsed, cmd: L.cmd }) : txt('Command full: {cmdUsed} of {cmd} structures', { cmdUsed: L.cmdUsed, cmd: L.cmd }) };
    if (!first(k) && !(ui.g.P(ui.ME).staff?.arm > 0) && L.logUsed >= L.log) return { s: 'wait', why: txt('Wait: {logUsed} of {log} convoys and drones are out', { logUsed: L.logUsed, log: L.log }) };
    if (!canPay(k)) return { s: 'short', why: txt('Not enough to pay for it') };
    return { s: 'go', why: '' };
  }
  // a touch on another control folds it away (Phex: "when clicking elsewhere it doesnt collapse and gets
  // displaced due to scrolling"); that touch does nothing else. A touch on the map moves the spot there, 🛠 stays
  // on and the pick stays (Phex: "keep the build button selected and move the building spot when clicking
  // elsewhere and add an abort button at bottom"): ✕ under the ring folds it
  let swallowTap = false;
  document.addEventListener('pointerdown', (e) => {
    const box = $('bring');
    if (box.hidden || box.contains(e.target) || e.target.closest?.('#sk-build') || e.target === $('map')) return;
    closeBuild(); ui.unhint(); swallowTap = true;
  }, true);
  document.addEventListener('pointerup', () => setTimeout(() => { swallowTap = false; }, 0), true);
  function closeBuild() { foldBuild(); buildKind = null; if (ui.mode === 'build') setMode('build'); }
  // a drag or pinch on the map folds the ring, so it never slides off its spot; 🛠 stays on and the pick stays: the
  // next touch opens it there (choice)
  function foldBuild() { buildAt = null; ui.view.plan = null; $('bring').hidden = true; $('bring').replaceChildren(); }
  $('sk-build').addEventListener('click', () => {
    if (ui.mode === 'build') { closeBuild(); ui.unhint(); return; }
    ui.closeRing();
    const L = ui.g.bld.own(ui.ME);
    setMode('build', txt('Build: touch where it goes (your command {cmdUsed}/{cmd}, logistics {logUsed}/{log})', { cmdUsed: L.cmdUsed, cmd: L.cmd, logUsed: L.logUsed, log: L.log }));
  });
  function openBuild(w) {
    buildAt = { x: w.x, y: w.y };
    ui.view.cam.x = w.x; ui.view.cam.y = w.y; ui.clampCam();   // the spot to the middle, so the ring fits (Phex: "you can simple recenter on a build click")
    const box = $('bring');
    if (!box.hidden) { updateBuild(); return; }   // already open: it moves to the new spot, the pick stays
    box.replaceChildren();
    addHalo(box);
    // a kind that needs a gate system (the veil anchor) shows only there; an ancient one only where its ruin is
    const kinds = STRUCT_IDS.filter((k) => !STRUCT[k].planet && (!STRUCT[k].gate || STRUCT[k].gate === ui.g.gate) && (!STRUCT[k].ruin || ui.g.ruins?.some((r) => r.kind === k)));   // planet structures: from the planet card
    kinds.forEach((k, i) => {
      const K = STRUCT[k], b = ringDisc(i, kinds.length);
      b.dataset.kind = k; b.title = `${K.name}: ${K.about}${K.one ? txt(' (the team bank pays)') : ''}`;
      b.style.setProperty('--k', KIND_COLOUR[k]);
      const c = document.createElement('span'); c.className = 'cost'; b.append(c);
      dotIcon(b, `st-${k}`);
      b.addEventListener('click', (e) => {
        e.stopPropagation(); buildKind = k;
        const re = reachOf(k);
        if (re) {   // its whole range on the screen: zoom out round the spot if it doesn't fit (never in)
          const { W, H } = ui.view.size, fit = (Math.min(W, H) / 2 - 24) / re.r;
          if (ui.view.cam.z > fit) { ui.view.cam.z = Math.max(ui.view.minZ(), fit); ui.view.cam.x = buildAt.x; ui.view.cam.y = buildAt.y; ui.clampCam(); }
        }
        updateBuild();
        const st = buildState(k);
        ui.hint(`${K.name}: ${K.about}${re ? ` (${re.word} ${re.r})` : ''}${st.why ? `. ${st.why}` : ''}`, 3200);
      });
      box.append(b);
    });
    const abort = document.createElement('button'); abort.className = 'pt-disc abort'; abort.title = txt('Stop building');
    dotIcon(abort, 'close');
    abort.addEventListener('click', (e) => { e.stopPropagation(); closeBuild(); ui.unhint(); });
    box.append(abort);
    if (hasUnique(ui.g.P(ui.ME), 'thirdarm')) {   // Third arm beside it (Phex: "construction also has a button"): the next two things need no convoy of their own
      const two = document.createElement('button'); two.className = 'pt-disc two'; two.append('×2', document.createElement('small'));
      two.addEventListener('click', (e) => { e.stopPropagation(); const r = ui.g.crew(ui.ME, { do: 'use', id: 'thirdarm', fid: null }); ui.hint(r.ok ? txt('Third arm: the next two things you build need no logistics') : txt('Third arm: {why}', { why: inLang(r.why) }), 3000); updateBuild(); });
      box.append(two);
    }
    const mid = document.createElement('button'); mid.className = 'pt-disc mid';
    mid.title = txt('Pick a structure on the ring, then press here to build it');
    mid.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!buildKind) { ui.hint(txt('Pick a structure on the ring first'), 1800); return; }
      const kind = buildKind, st = buildState(kind);
      if (st.s !== 'go') { ui.hint(`${STRUCT[kind].name}: ${st.why}`, 2600); return; }
      const r = ui.g.build(ui.ME, kind, buildAt.x, buildAt.y);
      ui.hint(r.ok ? txt('{name}: a convoy is on its way{more}', { name: STRUCT[kind].name, more: STRUCT[kind].fix ? txt(', then the repair takes {fix} h', { fix: Math.round(STRUCT[kind].fix / 3600) }) : '' }) : `${STRUCT[kind].name}: ${r.why}`, 2600);
      if (r.ok) closeBuild();
    });
    box.append(mid);
    box.hidden = false;
    updateBuild();
  }
  function updateBuild(t = performance.now() / 1000) {
    const box = $('bring');
    if (!buildAt || box.hidden) return;
    if (ui.g.over || ui.mode !== 'build') { closeBuild(); return; }
    const team = ui.g.P(ui.ME).team;
    for (const b of box.querySelectorAll('.pt-disc[data-kind]')) {
      const k = b.dataset.kind, from = payer(k), c = b.querySelector('.cost');
      // Phex: "resource + red costs what we miss / green costs if all is fine": all there, every number green; else
      // what you have in its resource's colour, what you miss red
      const all = canPay(k);
      const h = Object.entries(costOf(k)).map(([r, n]) => { const have = (from[r] ?? 0) >= n;
        return `<b class="${all ? 'ok' : have ? 'has' : 'no'}"${!all && have ? ` style="color:${RES_DOT[r]}"` : ''}><i style="background:${RES_DOT[r]}"></i>${n}</b>`; }).join('');
      if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
      // every disc carries its own state (Phex: "the forbidden signs are not shown"): ⊘ where it can't go here (or your
      // team has its station), ⏳ while every convoy is out
      const taken = STRUCT[k].one && ui.g.structs.some((s) => s.team === team && s.kind === k), ds = taken ? 'nope' : buildState(k).s;
      b.classList.toggle('short', ds === 'short'); b.classList.toggle('on', k === buildKind); b.classList.toggle('nope', ds === 'nope'); b.classList.toggle('wait', ds === 'wait');
      dotSign(b, ds === 'nope' || ds === 'wait' ? ds : null);
    }
    const two = box.querySelector('.two');
    if (two) {
      const S = ui.g.P(ui.ME).staff, left = S?.wait.skills.thirdarm ?? 0, on = S?.arm > 0, t2 = on ? `${S.arm}x` : left > 0 ? short(left) : '';
      two.classList.toggle('live', on); two.classList.toggle('used', !on && left > 0); two.title = on ? txn(S.arm, 'Third arm: {n} more thing without logistics', 'Third arm: {n} more things without logistics') : txt('Third arm: the next two things you build need no logistics');
      if (two.lastChild.textContent !== t2) two.lastChild.textContent = t2;
    }
    const mid = box.querySelector('.mid'), st = buildKind ? buildState(buildKind) : null;
    if (buildKind && mid.dataset.icon !== `st-${buildKind}`) { dotIcon(mid, `st-${buildKind}`); mid.style.setProperty('--k', KIND_COLOUR[buildKind]); }
    if (buildKind) dotSign(mid, st?.s === 'wait' || st?.s === 'nope' ? st.s : null);   // drawn into the icon itself
    for (const s of ['go', 'short', 'nope', 'wait']) mid.classList.toggle(s, st?.s === s);
    const why = st?.s === 'nope';
    // its range of effect round the spot, on the map (Phex: "when placing mines and turrets alike, its necessary to see
    // their range of effect"): a ruin's kind sits on its ruin, a drill shows the deposit it would take
    const re = buildKind && reachOf(buildKind), sp = re ? ui.g.bld.spot(ui.ME, buildKind, buildAt.x, buildAt.y) : null;
    ui.view.plan = re ? { kind: buildKind, x: sp.ruin?.x ?? buildAt.x, y: sp.ruin?.y ?? buildAt.y, team, bad: why, dep: sp.dep ?? null } : null;
    // round the spot, kept on the screen
    const p = ui.view.toScreen(buildAt.x, buildAt.y), at = keepOn(box, p, { all: BRING_R + 40, bottom: ABORT_DOWN });
    // the halo: a dark disc with drifting dots, and the picked structure's outline on the spot (red where it can't go)
    const outline = buildKind && ((x, S) => {
      const r = Math.max(12, STRUCT[buildKind].r * ui.view.cam.z), cx = S / 2 + (p.x - at.x), cy = S / 2 + (p.y - at.y);
      x.fillStyle = why ? BRAND.color['mood-coral'] : KIND_COLOUR[buildKind];
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + t * 0.6; x.globalAlpha = 0.45 + 0.4 * ((i + Math.floor(t * 6)) % 4 === 0); x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.8, 0, 7); x.fill(); }
      // a range small enough to sit under the halo shows on it too, not dimmed by it
      const rr = re && re.r * ui.view.cam.z, q = ui.view.plan && ui.view.toScreen(ui.view.plan.x, ui.view.plan.y);
      if (rr && rr < S / 2) {
        const n = Math.max(16, Math.round(Math.PI * 2 * rr / 11)), qx = S / 2 + (q.x - at.x), qy = S / 2 + (q.y - at.y);
        x.globalAlpha = 0.85;
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t * 0.08; x.beginPath(); x.arc(qx + Math.cos(a) * rr, qy + Math.sin(a) * rr, i % 4 === 0 ? 2.2 : 1.5, 0, 7); x.fill(); }
      }
    });
    drawHalo(box.querySelector('.halo'), t, { ...BUILD_HALO, under: outline || null });
  }
  $('sk-teleport').addEventListener('click', () => {
    const p = ui.g.P(ui.ME);
    if (p.tpTo) { ui.g.cancelTeleport(ui.ME); ui.hint(txt('Teleport stopped'), 1600); return; }   // tapping 🌀 while it charges stops it too
    if (ui.g.T < p.tpReady) { ui.hint(txt('Teleport ready in {tpReady} s', { tpReady: Math.ceil(p.tpReady - ui.g.T) })); return; }
    if (ui.g.rift) { setMode('teleport', txt('Tap an anchor your team holds, or your HQ section, or hold to see where it lands: the jump takes its time')); return; }
    if (ui.mode === 'teleport') { setMode(null); return; }
    ui.tpOpen(ui.tpStart());
  });
  $('sk-shield').addEventListener('click', () => { const r = ui.g.shield(ui.ME); ui.hint(r.ok ? txt('Shield up for {shieldS} s: it drops when you start an attack', { shieldS: RULES.shieldS }) : txt('Shield: {why}', { why: inLang(r.why) }), 3000); });
  // Phex: "shield breaker probably is best a click target and use on target (confirm on tap) ... the selection button is annoying":
  // tap a shielded enemy mothership and ✸ comes up on it; tap ✸ to break the shield. The ✸ in the skills only shows its recharge.
  $('sk-breaker').addEventListener('click', () => {
    const p = ui.g.P(ui.ME);
    ui.hint(ui.g.T < p.breakerReady ? txt('Shieldbreaker ready in {breakerReady} s', { breakerReady: Math.ceil(p.breakerReady - ui.g.T) }) : txt('Shieldbreaker: tap a shielded enemy mothership, then :breaker: on it'), 2600);
  });
  let brkPid = null;
  function openBrk(t) { brkPid = t.id; $('brk').hidden = false; updateBrk(); ui.hint(txt('{name} has a shield: tap :breaker: to break it', { name: t.name }), 2200); }
  function closeBrk() { brkPid = null; $('brk').hidden = true; }
  function updateBrk() {
    if (brkPid === null) return;
    const t = ui.g.P(brkPid), me = ui.g.P(ui.ME);
    if (!t || !t.shieldOn || t.defeated || ui.g.over) { closeBrk(); return; }
    const left = Math.max(0, me.breakerReady - ui.g.T), b = $('brk'), p = ui.view.toScreen(t.x, t.y, 0);
    b.disabled = left > 0;
    b.querySelector('span').textContent = left > 0 ? `${Math.ceil(left)} s` : txt('Break');
    b.style.left = `${Math.round(p.x)}px`; b.style.top = `${Math.round(p.y - Math.max(46, RULES.msR * ui.view.cam.z + 34))}px`;
  }
  $('brk').addEventListener('click', (e) => {
    e.stopPropagation();
    const t = brkPid === null ? null : ui.g.P(brkPid);
    const r = t ? ui.g.breaker(ui.ME, t.id) : { ok: false, why: txt('no target') };
    ui.hint(r.ok ? txt('{name}\'s shield is down', { name: t.name }) : txt('Shieldbreaker: {why}', { why: inLang(r.why) }));
    if (r.ok) closeBrk(); else updateBrk();
    updateSkills();
  });
  const useFortify = () => { const r = ui.g.fortify(ui.ME); ui.hint(r.ok ? txt('Fortify: your fleets take half the damage for {fortifyS} s', { fortifyS: RULES.fortifyS }) : txt('Fortify: {why}', { why: inLang(r.why) }), 3000); updateSkills(); };
  $('sk-fortify').addEventListener('click', useFortify);
  const useDouble = () => { const r = ui.g.double(ui.ME); ui.hint(r.ok ? (r.now ? txn(r.now, '2x points in your {n} fight', '2x points in your {n} fights') : txt('2x points in your next fight')) : `2x: ${r.why}`, 3000); updateSkills(); };
  $('sk-double').addEventListener('click', useDouble);
  // ---------- the crew's skills you tap (staff.js): beside Fortify, here and in a fight's keys (Phex: "we got already placed for active
  // combat skills"). Each is there while somebody in charge or in a seat has it. One target: it goes there at once; more: you tap one
  const short = (s) => (s >= 3600 ? `${Math.ceil(s / 3600)} h` : s > 99 ? `${Math.ceil(s / 60)} m` : `${Math.ceil(s)} s`);
  const crewSkills = () => { const p = ui.g.P(ui.ME); return p?.staff && !p.away ? uniquesOf(p).filter((u) => u.tap && u.id !== 'thirdarm') : []; };
  const skillAims = (id) => ui.g.fleets.filter((f) => f.ships > 0 && (id === 'loudmouth' ? f.owner === ui.ME && f.state === 'monster' : f.battle && ui.g.hostile(f.owner, ui.ME) && ui.g.P(ui.ME).fleets.some((q) => q.battle === f.battle)));
  const skillUsed = (id) => (id === 'charm' ? skillAims(id).length > 0 && skillAims(id).every((f) => ui.g.B(f.battle)?.charm?.includes(ui.ME)) : false);
  const wordOf = (u) => (u.id === 'plug' ? txt('Plug') : u.name);   // under its key: one short word
  const skillLeft = (id) => ui.g.P(ui.ME).staff.wait.skills[id] ?? 0;
  const SKILL_SAY = { charm: (f) => txt('Charm: {name} holds its fire for {n} s', { name: fleetName(f), n: DO_SKILL.charm }), plug: (f) => txt('Pull the plug: {name} has no effect for {n} s', { name: fleetName(f), n: DO_SKILL.plug }), loudmouth: (f) => txt('Loudmouth: the monster turns to {name}', { name: fleetName(f) }) };
  const fleetName = (f) => (f.owner === ui.ME ? txt('your fleet {n}', { n: f.idx + 1 }) : txt('{who}\'s fleet {n}', { who: ui.g.P(f.owner).name, n: f.idx + 1 }));
  function skillAt(id, f) {
    const r = ui.g.crew(ui.ME, { do: 'use', id, fid: f.id }), u = crewSkills().find((q) => q.id === id);
    ui.hint(r.ok ? SKILL_SAY[id](f) : `${u?.name ?? ''}: ${inLang(r.why)}`, 2600); if (r.ok && ui.mode === `u-${id}`) setMode(ui.mode); if (r.ok) ui.hint(SKILL_SAY[id](f), 2600); updateSkills(); return r;
  }
  function useSkill(id, aims = skillAims(id)) {
    const u = crewSkills().find((q) => q.id === id); if (!u) return; if (ui.mode === `u-${id}`) { setMode(ui.mode); return; }
    if (skillLeft(id) > 0) { ui.hint(txt('{name}: ready again in {left}', { name: u.name, left: short(skillLeft(id)) }), 2400); return; }
    if (!aims.length) { ui.hint(id === 'loudmouth' ? txt('{name}: works while a fleet of yours fights a monster', { name: u.name }) : txt('{name}: works while you fight an enemy fleet', { name: u.name }), 2800); return; }
    if (aims.length === 1) { skillAt(id, aims[0]); return; }
    setMode(`u-${id}`, id === 'loudmouth' ? txt('{name}: tap the fleet of yours the monster shall go for', { name: u.name }) : txt('{name}: tap an enemy fleet in your fight', { name: u.name }));
  }
  // in a fight's own keys: the fleet with the most ships on the other side there (for Loudmouth: of yours), so nothing has to be aimed in 3D (choice)
  const skillHere = (id) => { const k = ui.fightPage?.key ?? '', n = Number(k.slice(1)), all = skillAims(id).filter((f) => (id === 'loudmouth' ? f.mon === n : f.battle === n)); return all.length ? [all.reduce((a, f) => (f.ships > a.ships ? f : a))] : []; };
  const skillItems = () => crewSkills().map((u) => { const left = skillLeft(u.id), off = left > 0 || skillUsed(u.id); return { id: u.id, icon: SKILL_ICON[u.id], label: wordOf(u), title: `${u.name} (${nameOf(u.who)}): ${u.about}`, n: off ? 0 : 1, note: left > 0 ? short(left) : skillUsed(u.id) ? '0x' : '1x', run: () => useSkill(u.id, skillHere(u.id)) }; });
  function crewKeys() {
    const list = crewSkills(), box = $('skills'), at = $('sk-double');
    for (const b of [...box.querySelectorAll('.uq')]) if (!list.some((u) => `sk-u-${u.id}` === b.id)) { if (ui.mode === b.id.slice(3)) setMode(ui.mode); b.remove(); }
    for (const u of list) {
      let b = $(`sk-u-${u.id}`);
      if (!b) { b = document.createElement('button'); b.className = 'pt-disc uq'; b.id = `sk-u-${u.id}`; dotIcon(b, SKILL_ICON[u.id]); b.append(document.createElement('small')); discLabel(b, wordOf(u)); b.addEventListener('click', () => useSkill(u.id)); at.before(b); }
      const left = skillLeft(u.id), n = left > 0 ? short(left) : skillUsed(u.id) ? '0x' : '', s = b.querySelector('small'); b.title = `${u.name} (${nameOf(u.who)}): ${u.about}`;
      if (s.textContent !== n) s.textContent = n; b.classList.toggle('ready', !n && skillAims(u.id).length > 0);
      b.style.background = left > 0 ? `conic-gradient(rgba(5,7,15,.7) ${Math.min(1, left / restOf(ui.g.P(ui.ME), u.id))}turn, var(--night-600) 0)` : '';
    }
  }
  // the same in a fight in 3D (fight-page.js); 2x only where there are points
  const fightItems = () => { const p = ui.g.P(ui.ME); return [{ id: 'fortify', icon: 'fortify', label: txt('Fortify'), title: $('sk-fortify').title, n: p.fortifyN, left: p.fortifyUntil - ui.g.T, total: RULES.fortifyS, run: useFortify },
    ...(ui.g.mode === 'chill' || ui.g.rift ? [] : [{ id: 'double', icon: 'double', label: txt('Double'), title: $('sk-double').title, n: p.doubleN, live: !!p.double, run: useDouble }]), ...skillItems()]; };
  // the flags' ring opens in the middle of what you see; with room, beside your mothership when that is there
  function flagStart() {
    const W = innerWidth, H = innerHeight, m = ui.view.toScreen(ui.g.P(ui.ME).x, ui.g.P(ui.ME).y), near = Math.hypot(m.x - W / 2, m.y - H / 2) < 130;
    return ui.view.toWorld(W / 2 + (near && W > H && W >= 800 ? 150 : 0), H / 2 + (near && H >= W && H >= 800 ? 160 : 0));
  }
  $('sk-flag').addEventListener('click', () => { if (ui.flags.isOpen) ui.flags.close(); else ui.flags.open(flagStart()); });
  $('sk-help').addEventListener('click', () => setMode('help', txt('Tap your mothership (defend me) or a target (attack there)')));
  let wide = false;
  $('sk-view').addEventListener('click', () => { if (ui.fightPage.isOpen) { ui.toMap(); wide = false; } wide = !wide; if (wide) ui.view.fit(); else ui.focusHome(); });

  function updateSkills() {
    const p = ui.g.P(ui.ME); crewKeys();
    const cd = (id, ready, total) => {
      const b = $(id), left = Math.max(0, ready - ui.g.T);
      b.querySelector('small').textContent = left > 0 ? Math.ceil(left) : '';
      b.style.background = left > 0 ? `conic-gradient(rgba(5,7,15,.7) ${left / total}turn, var(--night-600) 0)` : '';
    };
    cd('sk-teleport', p.tpReady, ui.g.rift ? RIFT.tpCd : RULES.teleportCd);
    cd('sk-breaker', p.breakerReady, RULES.breakerCd);
    if (p.shieldOn) { $('sk-shield').querySelector('small').textContent = Math.ceil(p.shieldUntil - ui.g.T); $('sk-shield').style.background = ''; } else cd('sk-shield', p.shieldReady, RULES.shieldCd);
    $('sk-shield').classList.toggle('live', p.shieldOn);
    $('sk-fortify').classList.toggle('used', p.fortifyN <= 0 && ui.g.T >= p.fortifyUntil);
    $('sk-fortify').classList.toggle('live', ui.g.T < p.fortifyUntil);
    // Phex: "fortify icon needs a gold fill when activated and fill has to decrease to
    // indicate how long it's active"
    const fortLeft = Math.min(RULES.fortifyS, Math.max(0, p.fortifyUntil - ui.g.T));
    $('sk-fortify').style.setProperty('--fill', (fortLeft / RULES.fortifyS).toFixed(3));
    $('sk-fortify').querySelector('small').textContent = fortLeft > 0 ? `${Math.min(RULES.fortifyS, Math.ceil(fortLeft - 1e-6))} s` : `${p.fortifyN}x`;
    $('sk-double').classList.toggle('used', p.doubleN <= 0 && !p.double);
    $('sk-double').classList.toggle('live', !!p.double);
    $('sk-double').querySelector('small').textContent = `${p.doubleN}x`;
    const fl = ui.g.fleets.filter((f) => f.owner === ui.ME && (f.state === 'move' || f.state === 'hold'));
    $('boostAll').disabled = !fl.length;
  }

  return {
    setMode, foldBuild, openBuild, updateBuild, openBrk, closeBrk, updateBrk, fightItems, updateSkills, skillAims, skillAt, useSkill,
    get swallowTap() { return swallowTap; }, set swallowTap(v) { swallowTap = v; }, get brkPid() { return brkPid; }, get buildKind() { return buildKind; },
  };
}
