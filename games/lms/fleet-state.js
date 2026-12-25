// Last Man Standing: what a fleet does right now, in one word and one icon (Phex, 2026-12-25: "sidebar showing own fleet
// state. also those flying (docked, joining, flying home, idle icon)"). Used by the fleets at the map's right edge (ui.js)
// and by the sidebar over a fight in 3D (fight-page.js). No DOM, no rule of its own. docs/lms/hud.md, "What a fleet does".
//
//   fleetState(g, f)    { key, word, icon, eta }   key: one of FLEET_STATES; eta: seconds until it is there, or null

export const FLEET_STATES = Object.freeze({
  docked: { word: 'Docked', icon: 'docked' }, idle: { word: 'Idle', icon: 'waiting' }, flying: { word: 'Flying', icon: 'send' },
  joining: { word: 'Joining', icon: 'joining' }, homing: { word: 'Flying home', icon: 'homing' }, fighting: { word: 'Fighting', icon: 'attack' },
  retreating: { word: 'Retreating', icon: 'retreat' }, mining: { word: 'Mining', icon: 'dig' }, lost: { word: 'No ships', icon: 'wait' },
});
const JOINS = new Set(['battle', 'monster', 'ms']);

export function fleetState(g, f) {
  const o = f.order, own = o?.kind === 'ms' && !g.hostile(f.owner, o.id);   // to a teammate's mothership: only flying
  const key = f.ships <= 0 ? 'lost' : f.retreat > 0 ? 'retreating' : f.battle || f.state === 'monster' || f.state === 'battle' ? 'fighting' : f.state === 'home' ? 'docked'
    : f.state === 'mine' ? 'mining' : f.state !== 'move' ? 'idle' : o?.kind === 'home' ? 'homing' : JOINS.has(o?.kind) && !own ? 'joining' : 'flying';
  return { key, ...FLEET_STATES[key], eta: f.state === 'move' && !f.battle ? g.eta(f) : null };
}
