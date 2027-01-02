// Last Man Standing: the chill galaxy, step 3 (docs/lms/galaxy.md): what a system's zone and special
// change in its world. No DOM: the server and the page both use it.
//
//   const play = playOf(system)   a system of buildGalaxy (zone, special), or null: the plain chill world
//   play.monHp, play.monDps       monsters tougher, harder hitting (times)
//   play.monN                     more monsters (times)
//   play.pirates                  raids come this many times as often; 0: none
//   play.raidN                    pirates more in each raid
//   play.deposits                 extra deposits: { crystal: 2, ore: 3, ... }
//
// Phex's plan (the doc "Chill galaxy plan"): rim safe, no pirates; the outer arms as today's chill world;
// the inner arms pirates 2x, monsters 1.5x, crystal; the core antimatter, battles (step 4). The numbers
// are my picks (choice), for Phex to confirm.

import { t as txt } from '../../ui/text.js';
export const ZONE_PLAY = Object.freeze({
  rim: Object.freeze({ monHp: 1, monDps: 1, monN: 1, pirates: 0, raidN: 0, deposits: {} }),
  outer: Object.freeze({ monHp: 1, monDps: 1, monN: 1, pirates: 1, raidN: 0, deposits: {} }),
  inner: Object.freeze({ monHp: 1.5, monDps: 1.5, monN: 1, pirates: 2, raidN: 0, deposits: { crystal: 2 } }),
  // each team's wilds: the same dangers as a battle zone, less to gain (Phex: "but less rewarding"; choice: 1 crystal, no prizes)
  wild: Object.freeze({ monHp: 1.5, monDps: 1.5, monN: 1, pirates: 2, raidN: 0, deposits: { crystal: 1 } }),
  core: Object.freeze({ monHp: 2, monDps: 2, monN: 1.25, pirates: 2, raidN: 1, deposits: { crystal: 2, antimatter: 2 } }),
});

// a team's Aerie (galaxy.js, layout 5): a calm place behind home for the stations to come; no monsters, no pirates,
// no rare deposits (choice: nothing to fight there, the Merc dock is why you go). The Wing hall places and the own-hall
// system (layout 6, docs/lms/wings.md step 3) play the same: halls are for showing, not for fighting (choice)
export const AERIE_PLAY = Object.freeze({ monHp: 1, monDps: 1, monN: 0, pirates: 0, raidN: 0, deposits: {} });

// the specials (about 1 in 10 systems) in play (choice: what each does)
export const SPECIAL_PLAY = Object.freeze({
  haven: { about: txt('raids twice as often, one pirate more each'), pirates: 2, raidN: 1 },
  nest: { about: txt('half as many monsters again'), monN: 1.5 },
  graveyard: { about: txt('wrecks to salvage: three more ore deposits'), deposits: { ore: 3 } },
  comets: { about: txt('comet ice: two more ice deposits and one of energy'), deposits: { ice: 2, energy: 1 } },
  ruin: { about: txt('an ancient cache: one crystal deposit, even out on the rim'), deposits: { crystal: 1 } },
  wormhole: { about: txt('nothing yet (a free way out comes with the portals)') },
});

// one line for the galaxy map: what this system holds in store (choice: the words)
export function dangerOf(s) {
  const p = playOf(s); if (!p) return '';
  const out = [];
  if (s.aerie != null) return txt('calm: no monsters, no pirates · the Merc dock');
  if (s.hall != null) return txt('calm: no monsters, no pirates · Wing hall place {hall}', { hall: s.hall });
  if (s.own != null) return txt('calm: no monsters, no pirates · your Wing\'s own hall');
  if (s.fair != null) return txt('calm: no monsters, no pirates, nobody fights or builds here');
  if (!p.pirates) out.push(txt('safe: no pirates'));
  if (p.monHp > 1) out.push(txt('monsters {monHp}x', { monHp: p.monHp }));
  if (p.monN > 1) out.push(txt('{monN}% more monsters', { monN: Math.round(p.monN * 100 - 100) }));
  if (p.pirates > 1) out.push(txt('pirates {pirates}x', { pirates: p.pirates }));
  const rare = ['crystal', 'antimatter'].filter((k) => p.deposits[k]);
  if (rare.length) out.push(rare.join(txt(' and ')));
  return out.join(' · ');
}

// a system of a fair (fairs.js) is as calm as an Aerie: nobody fights, nothing attacks (choice: "neutral and calm")
export function playOf(s) {
  if (!s) return null;
  const z = s.aerie != null || s.hall != null || s.own != null || s.fair != null ? AERIE_PLAY : ZONE_PLAY[s.zone] ?? ZONE_PLAY.outer, sp = s.special ? SPECIAL_PLAY[s.special] : null;
  const play = { zone: s.zone, special: s.special ?? null, monHp: z.monHp, monDps: z.monDps, monN: z.monN, pirates: z.pirates, raidN: z.raidN, deposits: { ...z.deposits } };
  if (sp) {
    if (sp.monN) play.monN *= sp.monN;
    if (sp.pirates && play.pirates) play.pirates *= sp.pirates;   // a haven on the rim stays quiet (there is none: galaxy.js)
    if (sp.raidN) play.raidN += sp.raidN;
    for (const [k, n] of Object.entries(sp.deposits ?? {})) play.deposits[k] = (play.deposits[k] ?? 0) + n;
  }
  return play;
}
