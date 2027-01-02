// The crew of a station: our own characters, walking about and sitting in the captains' chairs (docs/interior-designer.md, "The crew").
//
//   const C = createPeople({ root, around, still })      root: the station's group; around: what polished things mirror
//     warm(objects): what is new gets its shaders ready before it is shown (view.js)
//     await C.load(step)            fetches them one after the other (small models, src/chars/cast/rigged.js SMALL); each is there once it is ready
//     C.set(interior, level)        the captains take the chairs that are open, the lowest level first; the others walk (walks.js)
//     C.update(dt, shown)           every frame; shown: { hall, bridge, ... } 0..1, how much of each room is there
//     C.call(ids)                   who wants to talk to you (docs/lms/crew.md): loaded first, and about even without a chair
//     C.scale(px)                   the drawing's height in px over 2 tan(half the view angle)      C.around(texture)
//     C.list                        [{ id, title, sits, there, group, at }]    C.dots()  who is where, for the small map      C.ready, C.error, C.away = true: nobody to be seen
import * as THREE from 'three';
import { RIGGED, SMALL, dayLook } from '../chars/cast/rigged.js';
import { buildTextured } from '../chars/cast/build-textured.js';
import { createActor, mixPose, poseAt, clip } from '../chars/moves/play.js';
import { loadMore } from '../chars/moves/load-more.js';
import { LEVELS, captainsAt } from './rooms.js';
import { PARTS } from './parts.js';
import { createWalks, inShip } from './walks.js';

// how tall each stands here (metres), how it walks, half its width, and what it does when it stands (a choice)
const HOW = {
  captain: { tall: 1.86 }, mechanic: { tall: 1.7 }, raider: { tall: 1.84 }, 'femme-fatale': { tall: 1.76, walk: 'elegant' }, warrior: { tall: 1.92, walk: 'proud' },
  delinda: { tall: 1.74, walk: 'elegant' }, 'punk-man': { tall: 1.85 }, 'punk-woman': { tall: 1.72 }, 'polar-bear': { tall: 2.15, wide: 0.44 }, doge: { tall: 1.6, wide: 0.34 },
};
const STANDS = { desk: ['calm', 'scratch', 'breathe'], machine: ['calm', 'lookout'], dock: ['lookout', 'calm'], extra: ['breathe', 'calm'], view: ['lookout', 'calm'], stand: ['calm'] };
const SIZE = 0.016; // of a highlight's dot, metres
export const CAPTAINS = 5; // the first five have the chairs; more chairs, and those who walk sit down too

const GENTLE = 6; // ms a frame for putting one of them together, while the station is on the screen (Phex, 2026-12-28: "it just stutters at start a bit")

export function createPeople({ root, around = null, still = false, seed = 7, warm = async () => {} }) {
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, list = [], v = new THREE.Vector3();
  let interior = null, level = LEVELS, clock = 0, focal = 400, walks = null, walkers = [], asked = null, tick = 0, called = [];
  function thin(points, least = 2600, k = 0.3) { // of the highlights made for close by, what is wanted from across a room: fewer and softer
    const G = points.geometry, n = G.attributes.position.count, by = Math.max(1, Math.floor(n / least)), count = Math.floor(n / by), out = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(G.attributes)) { const z = a.itemSize, to = new a.array.constructor(count * z); for (let i = 0; i < count; i++) for (let c = 0; c < z; c++) to[i * z + c] = a.array[i * by * z + c] * (name === 'aCol' ? k : 1); out.setAttribute(name, new THREE.BufferAttribute(to, z)); }
    G.dispose(); points.geometry = out;
  }
  function add(id, c) {
    thin(c.highlights);
    const how = HOW[id], outer = new THREE.Group(), k = how.tall / c.h, actor = createActor(c), body = c.mesh; let top = body; while (top.parent && top.parent !== c.home) top = top.parent;
    outer.scale.setScalar(k); outer.add(top); root.add(outer, c.highlights); outer.visible = c.highlights.visible = false;
    const m = c.model.material; m.envMap = around; m.envMapIntensity = 0.9; m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.16; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, -1.2);'); }; // the small picture is made of tiles: a little sharper, so their borders do not show
    // a dark station: they keep some light of their own
    c.highlights.material.uniforms.uSize.value = SIZE; c.highlights.material.uniforms.uScale.value = focal;
    list.push({ id, title: RIGGED[id].title, c, k, actor, group: outer, ground: actor.floor * k, tall: how.tall, walk: how.walk ?? 'stroll', wide: how.wide ?? 0.3, shift: rnd() * 9, sits: null, there: false, at: null, stood: null, pose: null });
  }
  const walksAbout = (P, n) => n >= CAPTAINS || called.includes(P.id); // a captain without a chair is not aboard, but one who wants to talk to you is
  function deal() { // who has a chair, and who walks
    if (!interior || !list.length) return; const chairs = captainsAt(interior, level), order = SMALL.map((id) => list.find((P) => P.id === id));
    order.forEach((P, n) => { if (P) { P.sits = chairs[n] ?? null; P.there = !!P.sits || walksAbout(P, n); } });
    const go = order.filter((P, n) => P && !P.sits && walksAbout(P, n)); if (go.length !== walkers.length || go.some((P, n) => P !== walkers[n])) { const before = walks; walkers = go; walks = createWalks(go.map((P) => ({ id: P.id, wide: P.wide, speed: pace(P) })), { rnd }); before?.who.forEach((o) => { const p = walks.who.find((q) => q.id === o.id); if (p) Object.assign(p, { spot: o.spot, plan: o.plan, until: o.until }); }); walks.set(before ? { rooms: Object.fromEntries(Object.keys(interior.rooms).map((id) => [id, interior.rooms[id]])) } : interior, level, clock); }
    walks?.set(interior, level, clock);
  }
  const pace = (P) => { const w = clip(P.walk); return w.stride * P.actor.leg * P.k / w.secs; };
  const step = (P, way) => { const w = clip(P.walk), n = way / (w.stride * P.actor.leg * P.k), p = poseAt(P.walk, (n % 1) * w.secs * 0.9999); p.hip[2] -= (n % 1) * w.stride; return p; }; // the feet stay where they touch the ground
  function stand(P, kind, t) { if (P.stood?.kind !== kind) { const L = STANDS[kind] ?? STANDS.stand; P.stood = { kind, move: L[Math.floor(rnd() * L.length)] }; } const p = poseAt(P.stood.move, t + P.shift); p.hip[0] = p.hip[2] = 0; return p; }
  // on a seat: its hips on the cushion, its feet on the floor where they reach it
  function sit(P, t, move, [x, y, z], yaw, k, from) {
    const p = poseAt(move, t + P.shift); p.hip[0] = p.hip[2] = 0; const q = k < 1 ? mixPose(from, p, k) : p; P.actor.apply(q, { fist: 0.25 });
    P.low ??= (() => { P.actor.apply(p, {}); const L = P.actor.spot('L_Thigh'), R = P.actor.spot('R_Thigh'), at = [(L.x + R.x) / 2, (L.y + R.y) / 2 - P.actor.leg * 0.17, (L.z + R.z) / 2]; P.actor.apply(q, { fist: 0.25 }); return at; })(); // under its thighs
    const up = y - (P.low[1] * P.k - P.ground); if (Math.abs(up) > 0.01) { const drop = -up / P.k * k; P.actor.apply(q, { fist: 0.25, feet: drop < 0 ? { L: [0, drop, 0], R: [0, drop, 0] } : null }); }
    P.group.position.set(x, up * k - P.ground, z); P.group.rotation.y = yaw;
  }
  const C = {
    list, ready: false, away: false, pieces: {}, /* how long the pieces of work were, ms (tests) */ error: null, get walks() { return walks; }, get clock() { return clock; },
    load(onStep = () => {}) {
      asked ??= (async () => {
        await loadMore();
        for (const [n, id] of [...SMALL].sort((a, b) => called.includes(b) - called.includes(a)).entries()) { onStep(n / SMALL.length); const home = new THREE.Group(), c = await buildTextured(home, id, { small: true, look: dayLook(id), gentle: GENTLE, pieces: C.pieces }); c.home = home; add(id, c); await warm([c.model, c.highlights]); deal(); await new Promise((r) => setTimeout(r, 30)); }
        C.ready = true; onStep(1);
      })().catch((e) => { asked = null; C.error = String(e?.message ?? e); });
      return asked;
    },
    call(ids) { if (ids.join() === called.join()) return; called = ids; deal(); },
    set(x, l) { interior = x; level = l; deal(); },
    scale(px) { focal = px; for (const P of list) P.c.highlights.material.uniforms.uScale.value = px; },
    around(tex) { around = tex; for (const P of list) P.c.model.material.envMap = tex; },
    update(dt, shown) {
      if (!interior || !list.length) return; if (!still) clock += dt; tick++; if (walks && !still) walks.think(clock); const whole = Object.values(shown).every((x) => x > 0.99);
      list.forEach((P, n) => {
        let k = 0, at = null, place = null; const w = walkers.indexOf(P);
        if (P.sits) { place = interior.rooms[P.sits.room].items[P.sits.i]; k = place ? shown[P.sits.room] : 0; } else if (P.there && w >= 0) { at = walks.at(w, clock); if (at) k = at.room ? shown[at.room] : shown.hall * at.out + shown[at.near] * (1 - at.out); }
        P.at = at; const on = k > 0.02 && !C.away; P.group.visible = P.c.highlights.visible = on; if (!on) return;
        const m = P.c.model.material; if (m.transparent !== k < 0.99) { m.transparent = k < 0.99; m.needsUpdate = true; } m.opacity = k; P.c.highlights.material.uniforms.uSize.value = SIZE * k;
        if (whole && P.posed && (tick + n) % 2) return; P.posed = true; // the whole ship: everybody is small, every second picture will do
        if (place) { const s = PARTS[place.part].seat, a = (place.turn ?? 0) * Math.PI / 180, z = place.size ?? 1, q = [place.at[0] + (s[0] * Math.cos(a) + s[2] * Math.sin(a)) * z, place.at[1] + (s[2] * Math.cos(a) - s[0] * Math.sin(a)) * z], [x0, z0] = inShip(P.sits.room, q), [x1, z1] = inShip(P.sits.room, [q[0] + Math.cos(a), q[1] - Math.sin(a)]); sit(P, clock, 'sitLong', [x0, s[1] * z, z0], Math.atan2(x1 - x0, z1 - z0), 1); }
        else if (at.sat > 0) sit(P, clock, 'sitLong', [at.x, at.y, at.z], at.yaw, at.sat, stand(P, 'sit', clock));
        else { const kind = at.spot?.kind ?? P.stood?.kind ?? 'stand', p = at.go <= 0 ? stand(P, kind, clock) : at.go >= 1 ? step(P, at.way) : mixPose(stand(P, kind, clock), step(P, at.way), at.go); P.actor.apply(p, { fist: 0.25 }); P.group.position.set(at.x, -P.ground, at.z); P.group.rotation.y = at.yaw; }
        P.group.updateMatrixWorld(true); P.c.update();
      });
    },
    dots: () => list.filter((P) => P.there && (P.sits || P.at)).map((P) => (P.sits ? P.group.position : v.set(P.at.x, 0, P.at.z)).toArray()),
    dispose() { for (const P of list) { P.group.removeFromParent(); P.c.highlights.removeFromParent(); P.c.highlights.geometry.dispose(); P.c.highlights.material.dispose(); P.c.model.material.map?.dispose(); P.c.model.material.dispose(); P.c.dispose(); } list.length = 0; },
  };
  return C;
}
