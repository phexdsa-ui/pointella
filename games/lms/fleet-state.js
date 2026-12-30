// Last Man Standing: what a fleet does right now, in one word and one icon (Phex, 2026-12-25: "sidebar showing own fleet
// state. also those flying (docked, joining, flying home, idle icon)"). Used by the fleets at the map's right edge (ui.js)
// and by the sidebar over a fight in 3D (fight-page.js). No DOM, no rule of its own. docs/lms/hud.md, "What a fleet does".
//
//   fleetState(g, f)    { key, word, icon, eta }   key: one of FLEET_STATES; eta: seconds until it is there, or null
//   fleetAct(g, f)      the one thing to do with it right now (Phex: "speedup or retreat of that single fleet. those options are exclusive"):
//                       { id: 'boost' | 'retreat', icon, word, wait, on } or null; wait: seconds until it can again; on: it is speeding
//   ACT_GUARD_MS        a slot that has just changed what it does takes no tap for so long: a Speed tapped as the fleet arrives is no Retreat

import { t as txt } from '../../ui/text.js';
export const ACT_GUARD_MS = 450;
export const FLEET_STATES = Object.freeze({
  docked: { word: txt('Docked'), icon: 'docked' }, idle: { word: txt('Idle'), icon: 'waiting' }, flying: { word: txt('Flying'), icon: 'send' },
  joining: { word: txt('Joining'), icon: 'joining' }, homing: { word: txt('Flying home'), icon: 'homing' }, fighting: { word: txt('Fighting'), icon: 'attack' },
  retreating: { word: txt('Retreating'), icon: 'retreat' }, rallying: { word: txt('Flying to the rally'), icon: 'fl-rally' }, rally: { word: txt('At the rally'), icon: 'fl-rally' }, mining: { word: txt('Mining'), icon: 'dig' }, lost: { word: txt('No ships'), icon: 'wait' },
});
const JOINS = new Set(['battle', 'monster', 'ms']);

export function fleetState(g, f) {
  const o = f.order, own = o?.kind === 'ms' && !g.hostile(f.owner, o.id);   // to a teammate's mothership: only flying
  const key = f.ships <= 0 ? 'lost' : f.retreat > 0 ? 'retreating' : f.battle || f.state === 'monster' || f.state === 'battle' ? 'fighting' : f.state === 'home' ? 'docked'
    : f.rally != null ? (f.state === 'move' ? 'rallying' : 'rally')   // Phex: "the fleets are at place in the rally. that is not idle"
    : f.state === 'mine' ? 'mining' : f.state !== 'move' ? 'idle' : o?.kind === 'home' ? 'homing' : JOINS.has(o?.kind) && !own ? 'joining' : 'flying';
  return { key, ...FLEET_STATES[key], eta: f.state === 'move' && !f.battle ? g.eta(f) : null };
}

export function fleetAct(g, f) {
  const { key } = fleetState(g, f);
  if (key === 'fighting') return { id: 'retreat', icon: 'retreat', word: txt('Retreat'), wait: 0, on: false };
  if (key === 'flying' || key === 'joining' || key === 'homing' || key === 'rallying') return { id: 'boost', icon: 'boost', word: txt('Speed up'), wait: Math.max(0, Math.ceil(f.boostReady - g.T)), on: g.T < f.boostUntil };
  return null;
}

/** A fleet's number as one to five dots on its button's left rim, like on a die (Phex picked "dots on the rim"): idx counts from 0, anything else shows none. */
export const fleetPips = (idx) => (idx >= 0 && idx < 5 ? Array.from({ length: idx + 1 }, (_, j) => `<i style="--a:${(idx / 2 - j) * 18}deg"></i>`).join('') : '');
