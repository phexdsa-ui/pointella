// Last Man Standing: the chill galaxy, step 4b: battles in the battle zones (docs/lms/galaxy.md › Battles).
// No DOM: the server and the page both use it.
//
//   WAR                       the numbers
//   warZoneOf(system)         'inner' | 'core' | null: where people fight each other
//   createWar(g, { system, ev, holder })   a chill game in a galaxy system: g.war
//     war.zone                'inner' | 'core' | null
//     war.prize               { holder, by, t } in a prize system, else null: holder the team that holds it (-1 none),
//                             by the team taking it, t how long it has been alone there
//     war.log                 [{ T, kind: 'down' | 'prize', team, by }]: for the server (war score, sending home)
//     war.lost(p, n)          n of p's ships (as places in the reserve, RULES.size: a Dart is half of one) lost to another team: back home later in a battle zone, gone in the core
//     war.down(p, byTeam)     p's mothership beaten by another team
//     war.step(dt)            prize taking, ships coming back
//     war.save() / war.load(s)
//   prizeBoost(n)             the mining a team gets for n prizes held (1 + 0.1 n)
//
// Phex picked "4b: battles in the battle zones" and, on lost ships, "Back home after 10 minutes" (the core:
// gone for good, Phex earlier). The numbers Phex saw before the build: take a prize alone in 3 minutes,
// +10% mining a prize, war score +1 an hour a prize, +5 a mothership beaten, x2 in the core.

export const WAR = Object.freeze({
  prizeS: 180,         // a team alone in a prize system this long takes it
  comebackS: 600,      // ships lost to another team in a battle zone come back home after this long
  prizeBoost: 0.1,     // mining, for each prize the team holds
  scoreHour: 1,        // war score an hour, for each prize held
  scoreDown: 5,        // war score for an enemy mothership beaten in a battle zone
  coreX: 2,            // ... in the core, twice
});

export const warZoneOf = (s) => (s && (s.zone === 'inner' || s.zone === 'core') ? s.zone : null);
export const prizeBoost = (n) => 1 + WAR.prizeBoost * Math.max(0, n | 0);

export function createWar(g, { system = null, ev = () => {}, holder = -1 } = {}) {
  const zone = warZoneOf(system);
  const war = {
    zone,
    prize: system?.prize ? { holder, by: -1, t: 0 } : null,
    log: [],
    lost(p, n) {
      if (zone !== 'inner' || !p || n <= 0) return;
      (p.comeback ??= []).push([n, g.T + WAR.comebackS * (g.factor?.(p, 'comeback') ?? 1)]);
    },
    down(p, by) { if (zone && p) war.log.push({ T: g.T, kind: 'down', team: p.team, by, pid: p.id }); },
    step(dt) {
      // lost ships come home (wherever their person is now: the carry takes the time left along)
      for (const p of g.players) {
        if (!p.comeback?.length) continue;
        const due = p.comeback.filter(([, at]) => at <= g.T);
        if (!due.length) continue;
        const n = due.reduce((k, [m]) => k + m, 0);
        p.comeback = p.comeback.filter(([, at]) => at > g.T);
        p.reserve += n;
        ev({ type: 'comeback', pid: p.id, team: p.team, n, x: p.x, y: p.y });
      }
      const pz = war.prize;
      if (!pz) return;
      const here = new Set(g.players.filter((p) => !p.away && !p.defeated && !(p.merc && p.merc.owner >= 0)).map((p) => p.team));
      if (here.size === 0 || (here.size === 1 && here.has(pz.holder))) { pz.by = -1; pz.t = 0; return; }
      if (here.size > 1) return;   // more than one team: the clock stops
      const t = [...here][0];
      if (pz.by !== t) { pz.by = t; pz.t = 0; }
      pz.t += dt;
      if (pz.t >= WAR.prizeS) {
        pz.holder = t; pz.by = -1; pz.t = 0;
        war.log.push({ T: g.T, kind: 'prize', team: t });
        ev({ type: 'prize', team: t });
      }
    },
    save: () => ({ prize: war.prize && { ...war.prize }, log: war.log.slice(-50).map((e) => ({ ...e })) }),
    load(s) {
      if (!s) return;
      if (war.prize && s.prize) Object.assign(war.prize, s.prize);
      war.log = (s.log ?? []).map((e) => ({ ...e }));
    },
  };
  return war;
}
