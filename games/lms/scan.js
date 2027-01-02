// Last Man Standing: scanning a planet or moon (docs/lms/planets.md, "Scanning"; Chill only, no drawing). It takes exploration points, once
// for each of them and each player (Phex: "scanning should be personal"), and always brings something. What it finds comes from the game's
// own chance, so the server and every phone find the same.
//
//   SCAN                     { ep: its cost, xp, finds: [[share, kind, how many]] }
//   installScan(g, { ev })   g.scan(pid, k): body k of the system; event 'scanned' { pid, k, find: { kind, n, key } }
//        kind: a resource into your bank | 'treasure' (key: whose) | 'junk' (key: which; it is kept with your looks, so not by the rules) |
//        'chart' (an old star chart: n exploration points)
//   cleanScans(list)         which bodies of this system somebody scanned, from a copy: p.scanned, a list of their numbers
import { BACK } from './points.js';
import { t as txt } from '../../ui/text.js';

export const SCAN = Object.freeze({ ep: 2, xp: 30, finds: Object.freeze([[0.5, 'own', 80], [0.15, 'crystal', 15], [0.15, 'junk', 1], [0.1, 'chart', 4], [0.1, 'treasure', 1]].map(Object.freeze)) });   // all but ep are choices
// the keys of treasure.js JUNK: written out, as that file brings all gear along and the battle simulator's app loads the rules (server/test/scan.test.js compares them)
export const JUNK_KEYS = Object.freeze(['mug', 'duck', 'hubcap', 'toaster', 'plunger', 'bulb', 'remote', 'gnome', 'teapot', 'clock', 'cactus', 'cone', 'globe', 'trophy', 'flamingo', 'disco', 'chicken', 'lava', 'umbrella', 'meter']);
export const SCANS_MAX = 64;
export const cleanScans = (a) => (Array.isArray(a) ? [...new Set(a)].filter((k) => Number.isInteger(k) && k >= 0 && k < 1000).slice(0, SCANS_MAX) : []);
export const canScan = (o) => o?.kind === 'planet' || o?.kind === 'moon';

export function installScan(g, { ev }) {
  const plain = ['ore', 'ice', 'gas', 'energy'], one = (list) => list[Math.min(list.length - 1, Math.floor(g.rand() * list.length))];
  g.scan = (pid, k) => {
    const p = g.P(pid), no = (why) => ({ ok: false, why });
    if (!p?.pts || p.away) return no(txt('not here'));
    if (!canScan(g.sys?.bodies[k])) return no(txt('only a planet or a moon'));
    if (p.scanned.includes(k)) return no(txt('You have scanned it already'));
    if (p.pts.ep < SCAN.ep) return no(txt('Scanning takes {n} exploration points, you have {have}. One more comes every hour', { n: SCAN.ep, have: p.pts.ep }));
    p.pts.ep -= SCAN.ep; p.scanned = [...p.scanned, k];
    let u = g.rand(), [, kind, n] = SCAN.finds[0]; for (const [share, q, m] of SCAN.finds) { if (u < share) { kind = q; n = m; break; } u -= share; }
    const find = { kind, n };
    if (kind === 'own') { const d = g.deposits.filter((q) => q.on === k && plain.includes(q.kind)); find.kind = d.length ? one(d).kind : one(plain); }
    if (kind === 'treasure') { const m = g.monsters.find((q) => q.on === k) ?? (g.monsters.length ? one(g.monsters) : { kind: 'wyrm' }); find.key = m.kind; p.treasures += n; p.found = { ...p.found, [m.kind]: (p.found[m.kind] ?? 0) + n }; }
    else if (kind === 'junk') find.key = one(JUNK_KEYS);
    else if (kind === 'chart') p.pts.ep = Math.max(p.pts.ep, Math.min(BACK.full, p.pts.ep + n));
    else p[find.kind] = (p[find.kind] ?? 0) + n;
    const at = g.sys.at(k); ev({ type: 'scanned', pid, team: p.team, k, find, x: at.x, y: at.y });
    return { ok: true, find };
  };
}
