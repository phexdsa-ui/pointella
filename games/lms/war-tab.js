// Last Man Standing: the War tab of the Overview (Phex: "we also need war tabs there. ongoing battles for wing and team seperated";
// docs/lms/hud.md, "The Overview"). Which fights there are: fights.js, warOf; from other systems the server says it.
//
//   const war = createWarTab(ui, { here, place })   here(): this system or null; place(sys): its short name
//     war.groups()     for overview.js: Wing, Team (those without anyone of your Wing), PvE (all fights with monsters: yours, your Wing's, the
//                      team's); no Wing group outside the galaxy
//     war.tick(now, open)   asks the server: every 2 s while its tab is open, else every 10 s
import { warOf } from './fights.js';
import { TEAMS, MONSTERS } from './rules.js';
import { inLang, t as txt } from '../../ui/text.js';

const OPEN = 2000, SHUT = 10000;
export function createWarTab(ui, { here, place }) {
  let asked = -1e9, of = null;
  const old = (n, now) => !n.fought || now - n.fought.at > SHUT * 2.5;   // a server that never answers: what this phone sees itself
  function rows(list) {
    return list.map((f) => {
      const names = [...(f.me ? [txt('You')] : []), ...f.who].slice(0, 2), more = f.n - names.length, who = names.join(', ') + (more > 0 ? ` +${more}` : '');
      const foe = f.mon ? inLang(MONSTERS[f.mon]?.name ?? '') : f.foe || TEAMS[f.ft]?.name || '', far = f.sys != null && f.sys !== here(), text = txt('{who} against {foe}', { who, foe });
      return { id: `w${f.sys ?? ''}_${f.key}`, icon: null, text: far ? `${place(f.sys)}: ${text}` : text, left: null, key: txt('Go'), ki: far ? 'galaxy' : 'pin', at: far ? place(f.sys) : '',
        bits: [...(f.siege ? [{ i: 'defend' }] : []), { t: who, c: TEAMS[ui.g.P(ui.ME).team].color }, { i: 'attack' }, ...(f.mon ? [{ i: 'monster' }] : []), { t: foe, c: TEAMS[f.ft]?.color ?? 'var(--mood-coral)' }],
        vs: { own: String(f.own), their: f.mon ? `${f.their}%` : String(f.their), k: f.mon ? 1 - f.their / 100 : f.own / Math.max(1, f.own + f.their), a: TEAMS[ui.g.P(ui.ME).team].color, b: TEAMS[f.ft]?.color ?? '' }, act: far ? { place: { sys: f.sys, x: f.x, y: f.y } } : { go: { x: f.x, y: f.y } } };
    });
  }
  return {
    tick(now, open) {
      const n = ui.net; if (!n || n.sys == null) return;
      if (of !== n) { of = n; asked = -1e9; }
      if (now - asked < (open ? OPEN : SHUT)) return; asked = now; n.fights();
    },
    groups() {
      const me = ui.g.P(ui.ME); if (!me) return [];
      const n = ui.net?.sys != null ? ui.net : null, said = n && !old(n, performance.now()) ? n.fought : null;
      const list = said ? said.list : warOf(ui.g, me.team, { me: ui.ME });
      const wing = { title: txt('Wing'), sub: 'wing', none: said?.winged ? txt('No battles right now') : txt('Join a Wing to see its battles here'), rows: rows(list.filter((f) => f.wing && !f.mon)) };
      const team = { title: txt('Team'), sub: 'team', none: txt('No battles right now'), rows: rows(list.filter((f) => !f.wing && !f.mon)) };
      const pve = { title: txt('PvE'), sub: 'pve', ic: 'monster', none: txt('No monster fights right now'), rows: rows(list.filter((f) => f.mon).sort((a, b) => b.me - a.me || b.wing - a.wing)) };
      return here() === null ? [team, pve] : [wing, team, pve];
    },
  };
}
