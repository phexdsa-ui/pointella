// The start screen's choices: each fleet's type and flagship, your faction with its ships, how many a team.
// A part of the game's page (ui.js): ui is what the page shares with its parts (ui.g the game, ui.ME you, ui.view the map, ...).
import { mapFor, TYPES, TYPE_IDS, TEAMS, RULES, FLAGS, FLAG_IDS } from './rules.js';
import { teamColor } from './view.js';
import { drawFleetPreview, FLAG_COLOUR, drawMothership, drawFlagship, drawShipHD, TEAM_LOOKS } from './looks.js';
import { dotIcons, ti } from '../../ui/icons.js';
import { FLEETS, FLEET_ABOUT, TEAM_FLEETS, fleetPicture, savePicks } from './fleets.js';
import { fleetThere, shipArt } from './ship-art.js';
import { RIFT } from './rift.js';
import { t as txt } from '../../ui/text.js';

export function createSetup(ui) {
  const { $ } = ui;
  // ---------- the setup: each fleet's type and flagship ----------
  // Every row shows its fleet alive in a little tile (ships and flagship, hi-res);
  // the fleet last touched flies big in the preview. The type pill cycles; the
  // flagship pill opens a picker with all five flagships alive.
  let setupFocus = 0, pickFor = null;
  const tiles = [];   // { canvas, type(), flag(), big }
  function tile(canvas, type, flag) { tiles.push({ canvas, type, flag }); return canvas; }
  function buildSetup() {
    const box = $('setup');
    if (!box) return;
    box.replaceChildren();
    tiles.length = 0;
    for (const f of ui.g.P(ui.ME).fleets) {
      const row = document.createElement('div');
      row.className = 'srow';
      row.dataset.fid = f.id;
      row.innerHTML = `<canvas class="tile"></canvas><span class="no">${f.idx + 1}</span><button class="ty" title="${txt('Its ships: tap for the next type')}"></button><button class="fg" title="${txt('Its flagship: tap to pick one')}"></button>`;
      tile(row.querySelector('canvas'), () => f.type, () => f.flag);
      row.querySelector('canvas').addEventListener('click', () => { setupFocus = f.idx; updateSetup(); });
      row.querySelector('.ty').addEventListener('click', () => {
        ui.setFleet(f, TYPE_IDS[(TYPE_IDS.indexOf(f.type) + 1) % TYPE_IDS.length], f.flag);
        setupFocus = f.idx; updateSetup();
      });
      row.querySelector('.fg').addEventListener('click', () => { setupFocus = f.idx; updateSetup(); openPick(f); });
      box.append(row);
    }
    buildFactions();
    tiles.push({ canvas: $('hero'), stage: true });
    // the flagship picker
    const grid = $('pickGrid');
    grid.replaceChildren();
    for (const id of FLAG_IDS) {
      const b = document.createElement('button');
      b.className = 'pick';
      b.dataset.flag = id;
      b.innerHTML = `<canvas></canvas><b style="color:${FLAG_COLOUR[id]}">${ti(id)} ${FLAGS[id].name}</b><span>${FLAGS[id].about}</span>`; dotIcons(b);
      tile(b.querySelector('canvas'), () => (pickFor ? pickFor.type : 'dart'), () => id).pick = true;
      b.addEventListener('click', () => {
        if (pickFor) ui.setFleet(pickFor, pickFor.type, id);
        closePick();
      });
      grid.append(b);
    }
    updateSetup();
  }
  // ---------- your faction (docs/lms/start-screen.md; Phex: "faction selection and presented fleets") ----------
  // All twelve by colour, three each; picking one picks its colour's side too. In Breach only the two that play.
  function buildFactions() {
    if ($('factions').childElementCount) return;
    $('factions').append(...TEAMS.map((t) => {
      const isle = document.createElement('div'); isle.className = 'isle'; isle.dataset.team = t.id; isle.style.setProperty('--team', t.color);
      isle.innerHTML = `<b>${t.name}<i></i></b>`;
      for (const id of TEAM_FLEETS[t.id]) {
        const b = document.createElement('button'); b.className = 'fac'; b.dataset.team = t.id; b.dataset.fleet = id; b.setAttribute('role', 'radio'); b.title = `${FLEETS[id].name}: ${FLEET_ABOUT[id]}`;
        b.innerHTML = `<img alt="" src="lms/factions/${fleetPicture(t.id, id)}">${FLEETS[id].name}`;
        b.addEventListener('click', () => pickFaction(t.id, id));
        isle.append(b);
      }
      return isle;
    }));
  }
  function pickFaction(team, id) {
    ui.shipPicks[team] = id; savePicks(localStorage, ui.shipPicks);
    ui.takeSide(ui.g.mode, team);
    if (ui.net) { if (ui.g.P(ui.ME).team !== team) ui.net.team(team); else ui.net.tellShips?.(); showShips(); return; }   // in a room: the server moves you
    if (ui.g.P(ui.ME).team !== team) ui.newGame(ui.seedNow, true, ui.teamSize, ui.g.mode);
    updateSetup(); ui.updateTop(); ui.updateSkills(); ui.showLobby(true);
  }
  function showShips() {
    const team = ui.g.P(ui.ME).team, id = ui.shipPicks[team], col = teamColor(team);
    for (const isle of $('factions').children) isle.hidden = ui.g.mode === 'rift' && +isle.dataset.team > 1;
    for (const b of $('factions').querySelectorAll('.fac')) { const on = +b.dataset.team === team && b.dataset.fleet === id; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }
    $('stage').style.setProperty('--team', col);
    $('facName').textContent = `${FLEETS[id].name} · ${TEAMS[team].name}`;
    $('facAbout').textContent = FLEET_ABOUT[id];
  }
  // the stage: the mothership in the middle, your five fleets as they are picked flying round it, the last touched one ringed
  function drawStage(x, w, h, t) {
    const p = ui.g.P(ui.ME), col = teamColor(p.team), fleet = ui.myFleet(), cx = w / 2, cy = h * 0.42, R = Math.min(w * 0.17, h * 0.27);
    const at = p.fleets.map((f, i) => { const a = i / p.fleets.length * Math.PI * 2 - 0.9 + t * 0.07; return { f, a, x: cx + Math.cos(a) * w * 0.38, y: cy + Math.sin(a) * h * 0.27 }; }).sort((a, b) => a.y - b.y);
    const s = Math.max(5, Math.min(w, h) * 0.034);
    const one = ({ f, a, x: fx, y: fy }) => {
      const dir = Math.atan2(Math.cos(a) * h * 0.27, -Math.sin(a) * w * 0.38), c = Math.cos(dir), n = Math.sin(dir);
      if (f.idx === setupFocus) { x.fillStyle = ui.MC.dot; for (let i = 0; i < 26; i++) { const b = i / 26 * Math.PI * 2 + t * 0.3; x.beginPath(); x.arc(fx + Math.cos(b) * s * 5.6, fy + Math.sin(b) * s * 4, 1.1, 0, 7); x.fill(); } }
      for (const [i, lx, ly] of [[0, -3.4, -2.3], [1, -3.4, 2.3], [2, 0.6, -2.9], [3, 0.6, 2.9]]) drawShipHD(x, fx + (lx * c - ly * n) * s, fy + (lx * n + ly * c) * s, s * 0.85, col, dir, f.type, t, i, null, fleet);
      drawFlagship(x, fx, fy, s, col, dir, f.flag, t, { fleet });
    };
    at.filter((e) => e.y < cy).forEach(one);
    if (fleetThere(p.team, fleet) || !shipArt.ready) drawMothership(x, cx, cy, R, t, col, { fleet, look: TEAM_LOOKS[p.team], hull: 1 });
    else { x.fillStyle = col; for (let i = 0; i < 3; i++) { x.globalAlpha = 0.35 + 0.6 * Math.max(0, Math.sin(t * 4 - i)); x.beginPath(); x.arc(cx + (i - 1) * 14, cy, 3.5, 0, 7); x.fill(); } x.globalAlpha = 1; }   // running dots while it loads
    at.filter((e) => e.y >= cy).forEach(one);
  }
  // one of the three on its tile in the Hangar: its mothership, or running dots while it loads
  function drawShipTile(x, w, h, t, team, id) {
    const s = Math.min(w, h);
    if (fleetThere(team, id)) { drawMothership(x, w / 2, h / 2, s * 0.29, t, teamColor(team), { fleet: id }); return; }
    x.fillStyle = teamColor(team); for (let i = 0; i < 3; i++) { x.globalAlpha = 0.35 + 0.6 * Math.max(0, Math.sin(t * 4 - i)); x.beginPath(); x.arc(w / 2 + (i - 1) * 12, h / 2, 3, 0, 7); x.fill(); } x.globalAlpha = 1;
  }
  function openPick(f) {
    pickFor = f;
    $('pickTitle').textContent = txt('FLEET {n} · FLAGSHIP', { n: f.idx + 1 });
    for (const b of document.querySelectorAll('#pickGrid .pick')) b.classList.toggle('on', b.dataset.flag === f.flag);
    $('pick').hidden = false;
  }
  function closePick() { $('pick').hidden = true; pickFor = null; updateSetup(); }
  $('pick').addEventListener('click', (e) => { if (e.target === $('pick')) closePick(); });
  function updateSetup() {
    for (const f of ui.g.P(ui.ME).fleets) {
      const row = document.querySelector(`#setup .srow[data-fid="${f.id}"]`);
      if (!row) continue;
      row.querySelector('.ty').innerHTML = `${ti(f.type)}${TYPES[f.type].name}`; dotIcons(row.querySelector('.ty'));
      const fg = row.querySelector('.fg');
      fg.innerHTML = `${ti(f.flag)}${FLAGS[f.flag].name}`; dotIcons(fg);
      fg.style.color = FLAG_COLOUR[f.flag];
      row.classList.toggle('on', f.idx === setupFocus);
    }
    const f = ui.g.P(ui.ME).fleets[setupFocus];
    $('setupAbout').innerHTML = `<b>${txt('Fleet {n}', { n: f.idx + 1 })}:</b> ${TYPES[f.type].about} <b>${ti(f.flag)} ${FLAGS[f.flag].name}:</b> ${FLAGS[f.flag].about}`; dotIcons($('setupAbout'));
    showShips(); ui.updateSide();
  }
  // the tiles, drawn while the setup shows (every other frame: they are many dots)
  // what is scrolled out of the tab is not drawn: the five fleets' rows lie under the factions on a phone
  const outOfSight = (c) => { const tab = c.closest('.tab'); if (!tab) return false; const r = c.getBoundingClientRect(), v = tab.getBoundingClientRect(); return r.bottom <= v.top || r.top >= v.bottom; };
  let tileFrame = 0;
  function drawTiles(t) {
    if ($('start').hidden || (tileFrame++ & 1)) return;
    const col = teamColor(ui.g.P(ui.ME).team), dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const tl of tiles) {
      if (tl.pick && $('pick').hidden) continue;
      const c = tl.canvas, w = c.clientWidth, h = c.clientHeight;
      if (!w || !h || outOfSight(c)) continue;
      if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      const x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.fillStyle = '#05070f'; x.fillRect(0, 0, w, h);
      if (tl.stage) drawStage(x, w, h, t); else drawFleetPreview(x, w, h, t, tl.type(), tl.flag(), col, undefined, ui.myFleet());
    }
  }

  // ---------- how many a team (Phex: "player numbers per team choseable from 2 - 100 and the map size being adjusted accordingly") ----------
  const sizesFor = () => (ui.g.mode === 'rift' ? RIFT.sizes : ui.isOffline() ? TEAM_PRESETS : NET_SIZES);
  function showTeamSize() {
    const m = mapFor(ui.teamSize);
    presets(sizesFor(), ui.g.mode === 'rift' ? 2 : 4);
    for (const b of $('teamPresets').children) { const on = Number(b.dataset.n) === ui.teamSize; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }
    if (ui.g.mode === 'chill') { $('teamAbout').textContent = ''; return; }
    if (ui.g.rift) {   // Rift Breach: two teams, this match's drawn map (↻ draws another)
      const rm = ui.g.rift.map;
      $('teamAbout').textContent = txt('{n} motherships · {lanes} lanes · {n2} anchors · {gameS} min', { n: ui.teamSize * 2, lanes: rm.lanes, n2: rm.anchors.length, gameS: Math.round(ui.g.gameS / 60) });
      return;
    }
    $('teamAbout').textContent = txt('{n} motherships · map {R}k across{more} · {gameS} min', { n: ui.teamSize * 4, R: (m.R * 2 / 1000).toFixed(1), more: m.s !== 1 ? ` (×${(m.s).toFixed(1)})` : '', gameS: Math.round(m.gameS / 60) });
  }
  // the player picks (Phex: "nice player number bracket blibs", then "get rid of the slider and the 2"): more dots, bigger games
  const TEAM_PRESETS = [4, 10, 25, 50, 100], NET_SIZES = TEAM_PRESETS.filter((n) => n < 100);   // online not 100: more motherships than the server takes
  // the size picks of the mode: Battle's five, Rift Breach's three (two teams)
  function presets(list, teams) {
    const box = $('teamPresets');
    if (box.dataset.list === list.join()) return;
    box.dataset.list = list.join(); box.replaceChildren();
    list.forEach((n, i) => {
      const b = document.createElement('button');
      b.className = 'pt-chip'; b.dataset.n = String(n); b.title = txt('{n} a team, {n2} motherships', { n, n2: n * teams });
      b.innerHTML = `<span class="blips">${'<i></i>'.repeat(2 * (i + 1))}</span>${n}`;
      b.setAttribute('role', 'radio');
      b.addEventListener('click', () => setTeamSize(n));
      box.appendChild(b);
    });
  }
  // Rift Breach: another drawn map (a new seed), the same picks
  $('riftNew')?.addEventListener('click', () => {
    ui.newGame((Math.random() * 1e9) | 0, true, ui.teamSize, 'rift');
    updateSetup(); ui.updateTop(); ui.updateSkills(); showTeamSize();
    ui.view.fit();
  });
  // the games' tabs
  for (const b of $('modePicks').children) b.addEventListener('click', () => { if (!ui.net) setGameMode(b.dataset.mode); ui.showTab('setup'); });
  function setGameMode(gm) {
    if (gm === ui.g.mode) return;
    ui.newGame(ui.seedNow, true, gm === 'rift' ? ui.riftTeam : gm === 'battle' && !ui.isOffline() && !NET_SIZES.includes(ui.battleSize) ? ui.PLAY_TEAM : ui.battleSize, gm);
    updateSetup(); ui.updateTop(); ui.updateSkills(); ui.showLobby(true);
  }
  function setTeamSize(n) {
    n = Math.max(RULES.minTeam, Math.min(RULES.maxTeam, Math.round(n)));
    if (n === ui.teamSize) { showTeamSize(); return; }
    ui.newGame(ui.seedNow, true, n);
    updateSetup(); ui.updateTop(); ui.updateSkills();
    showTeamSize();
  }

  return {
    buildSetup, pickFaction, showShips, drawShipTile, closePick, updateSetup, drawTiles, sizesFor, showTeamSize, NET_SIZES, setTeamSize,
  };
}
