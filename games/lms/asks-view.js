// Help asks from your team: the cards, the arrows at the screen's edge that lead there, and the Overview tab with all that runs.
// A part of the game's page (ui.js): ui is what the page shares with its parts (ui.g the game, ui.ME you, ui.view the map, ...).
import { RULES } from './rules.js';
import { teamColor } from './view.js';
import { drawMothership, TEAM_LOOKS } from './looks.js';
import { dotIcon, dotIcons } from '../../ui/icons.js';
import { createOverview, overviewRows } from './overview.js';
import { createWarTab } from './war-tab.js';
import { shortText } from './places.js';
import { far, inLang, t as txt } from '../../ui/text.js';

export function createAsks(ui) {
  const { $ } = ui;
  // ---------- help asks from your team ----------
  // A teammate's help ask (Phex: "a small icon representing the attacked guy. 1 icon
  // to snap view there and showing distance after clicking and marking him"): the
  // mothership at stake drawn small (the asker's when they are attacked, the enemy's
  // nearest the spot for an attack), a 🛡 or ⚔ badge, and 🎯: tap it to look there
  // and mark him (amber rings and a dotted trail on the map); the ask then shows how
  // far he is from your mothership. Tap 🎯 again to let go. Fleets go there the
  // usual way: select them, tap him on the map.
  const ASK_S = 10, MARK_S = 45;
  const askShown = new Map();   // pid -> when its last ask chip came
  function atStake(h) {
    if (h.kind === 'defend') return ui.g.P(h.from);
    let best = null, bd = Infinity;
    for (const p of ui.g.players) if (ui.g.hostile(p.id, h.from)) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = p; } }
    return best ?? ui.g.P(h.from);
  }
  function markAsk(el, pid) {
    const on = ui.view.target?.pid === pid && el.classList.contains('marked');
    for (const a of $('asks').querySelectorAll('.ask.marked')) a.classList.remove('marked');
    if (on) { ui.view.target = null; el.remove(); return; }
    const p = ui.g.P(pid);
    ui.view.target = { pid };
    el.classList.add('marked'); el.dataset.until = String(ui.g.T + MARK_S);
    ui.view.cam.x = p.x; ui.view.cam.y = p.y;
    ui.view.cam.z = Math.max(ui.view.cam.z, Math.min(ui.view.size.W, ui.view.size.H) / 1400);
    ui.clampCam();
  }
  function updateAsks() {
    for (const h of ui.g.helps) {
      if (ui.seenHelp.has(h.id)) continue;
      ui.seenHelp.add(h.id);
      if (h.from === ui.ME || h.team !== ui.g.P(ui.ME).team) continue;
      const p = atStake(h);
      if (ui.g.T - (askShown.get(p.id) ?? -1e9) < 30) continue;   // the same mothership asked a moment ago: no new chip
      askShown.set(p.id, ui.g.T);
      for (const old of [...$('asks').children]) if (old.dataset.pid === String(p.id) && !old.classList.contains('marked')) old.remove();   // one ask per mothership
      while ($('asks').children.length >= 3) ($('asks').querySelector('.ask:not(.marked)') ?? $('asks').firstElementChild).remove();   // a big team asks a lot: the newest three
      const el = document.createElement('div');
      el.className = 'ask';
      el.dataset.pid = String(p.id); el.dataset.kind = h.kind; el.dataset.until = String(ui.g.T + ASK_S);
      el.title = `${ui.g.P(h.from).name}: ${h.kind === 'defend' ? txt('help, we are attacked!') : txt('attack with us!')}`;
      el.innerHTML = `<span class="who"><canvas width="44" height="44"></canvas><b data-ic="${h.kind === 'defend' ? 'defend' : 'attack'}"></b></span><button class="pt-disc look" title="${txt('Look there and mark him')}"></button><span class="far"></span>`;
      dotIcon(el.querySelector('.look'), 'target'); dotIcons(el);
      el.querySelector('.look').addEventListener('click', () => markAsk(el, p.id));
      $('asks').append(el);
    }
    // keep them alive: a picture of the mothership, the distance once marked, gone when their time is up
    const me = ui.g.P(ui.ME), dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const el of [...$('asks').children]) {
      const p = ui.g.P(Number(el.dataset.pid));
      if (!p || ui.g.T > Number(el.dataset.until) || (el.classList.contains('marked') && ui.view.target?.pid !== p.id)) {
        if (ui.view.target?.pid === p?.id && el.classList.contains('marked')) ui.view.target = null;
        el.remove(); continue;
      }
      const c = el.querySelector('canvas'), x = c.getContext('2d'), w = 22;
      if (c.width !== Math.round(w * dpr)) { c.width = c.height = Math.round(w * dpr); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, w);
      drawMothership(x, w / 2, w / 2, 6, ui.g.T, teamColor(p.team), { look: TEAM_LOOKS[p.team], hull: p.hull / RULES.hull, state: p.defeated ? 'burn' : 'ok', fleet: ui.fleetOf(p.id) });
      el.querySelector('.far').textContent = el.classList.contains('marked') ? far(Math.hypot(p.x - me.x, p.y - me.y)) : '';
    }
  }

  // ---------- the Overview: all that runs, from the tab on the left edge (overview.js) ----------
  const war = createWarTab(ui, { here: () => ui.hereSys(), place: (sys) => shortText(ui.sysInfo(sys)) });
  const overview = createOverview({
    tab: $('ovTab'), panel: $('overview'), veil: $('ovVeil'), all: () => ui.g.mode === 'chill',
    rows: () => overviewRows(ui.g, ui.ME, { missions: ui.missions.groups(), flags: ui.flags.groups(), war: war.groups(), asks: [...$('asks').children].reverse().map((el) => ({ id: el.dataset.pid, icon: el.dataset.kind === 'defend' ? 'defend' : 'attack', text: el.title, name: ui.g.P(Number(el.dataset.pid))?.name, left: Number(el.dataset.until) - ui.g.T })) }),
    act(a) {
      if (a.go) lookThere(a.go.x, a.go.y, a.go.wide);
      else if (a.missions) ui.missionsView.open();
      else if (a.place) ui.goPlace(a.place);
      else if (a.boost != null) { ui.boostFleets([ui.g.F(a.boost)]); return false; }   // the panel stays: there may be more to speed up
      else if (a.pick) { ui.closeRing(); ui.view.selected.clear(); for (const id of a.pick) ui.view.selected.add(id); ui.updateSide(); ui.hint(txt('{n} selected: tap the map', { n: a.pick.length }), 2600); }
      else if (a.ask != null) { const el = $('asks').querySelector(`.ask[data-pid="${a.ask}"]`); if (el && !el.classList.contains('marked')) markAsk(el, Number(a.ask)); }
      else if (a.mercs) ui.mercToggle(true);
      else if (a.skill === 'thirdarm') { const r = ui.g.crew(ui.ME, { do: 'use', id: 'thirdarm', fid: null }); ui.hint(r.ok ? txt('Third arm: the next two things you build need no logistics') : inLang(r.why), 3000); return false; }
      else if (a.skill) ui.skills.useSkill(a.skill);
    },
  });
  function lookThere(x, y, wide = 0) { ui.view.cam.x = x; ui.view.cam.y = y; ui.view.cam.z = Math.max(ui.view.cam.z, Math.min(ui.view.size.W, ui.view.size.H) / 1100); if (wide) ui.view.cam.z = Math.min(ui.view.cam.z, 0.6 * Math.min(ui.view.size.W, ui.view.size.H) / wide); ui.clampCam(); }

  return {
    askShown, updateAsks, overview, war,
  };
}
