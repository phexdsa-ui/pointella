// Gear and colours for a character who is drawn in dots (docs/gear.md): Jade, who has no textured model ("a permanent
// state of failsafe recovery"). The same pieces (pieces.js), turned into dots that ride on the same bones, and the
// colours laid on the dots themselves. Same calls as createOutfit in wear.js, which uses this one for such a c.
//   c.dots, c.bound and c.draw are replaced with every change: read them fresh each frame.
import * as THREE from 'three';
import { dotsOf, reseed } from '../sample.js';
import { createRenderer } from '../render.js';
import { LIGHT } from '../cast/build-rigged.js';
import { GEAR, SCHEMES, GLOWS, cleanOutfit } from './gear.js';
import { measure, makePiece, over } from './pieces.js';
import { createClear } from './clear.js';

const DENSITY = 420; // dots per unit of area: a piece is smaller than a body, which has 180
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const blend = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
// which of his dots are suit and which trim: the trousers; boots, gloves and the harness on his bare chest
function partOf(bone, [r, g, b]) {
  const mx = Math.max(r, g, b), s = mx ? (mx - Math.min(r, g, b)) / mx : 0;
  if (g > r * 1.25 && g > b * 0.9 && s > 0.3) return null; // the glowing veins
  if (/Hip|Pelvis|Thigh|Calf/.test(bone)) return 'suit';
  if (/Foot|Toe/.test(bone)) return 'trim';
  return /Spine|Waist|Clavicle|Hand|Forearm/.test(bone) && s < 0.28 ? 'trim' : null;
}
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map((x) => x / 255); };

// a piece, placed on the body at rest, as dots: { pos, dir, col, kind } and for each the part it came from
function sample(m, G, glow) {
  const L = { pos: [], dir: [], col: [], kind: [], part: [] }, ink = rgb(glow);
  m.parts.forEach((p, n) => {
    p.object.updateMatrixWorld(true); reseed(11 + n);
    const put = []; // glass and veils would hide what is behind them: only the rest gives dots
    p.object.traverse((o) => { if (o.isMesh && o.material.depthWrite) put.push(o); });
    const D = { pos: [], dir: [], col: [], kind: [] };
    for (const o of put) {
      const e = o.material.emissive, shines = o.material.isMeshBasicMaterial || (e && o.material.emissiveIntensity > 0.5 && lum(e.r, e.g, e.b) > 0.05 && !o.material.map);
      const own = [o.material.color.r, o.material.color.g, o.material.color.b].map((x) => x ** (1 / 2.2));
      const got = dotsOf(o, { density: DENSITY, paint: (_, __, { tex }) => {
        if (shines) return { c: own, kind: 2 };
        if (!tex) return { c: own.map((x) => x * 1.2 + 0.06) };
        const c = tex.slice(0, 3);
        if (G.all) return { c: ink.map((x) => x * (0.1 + lum(...c) * 0.45)), kind: 2 };
        if (G.lamp === 'white' && Math.min(...c) > 0.7) return { c: [0.4, 0.24, 0.07], kind: 2 };
        if (G.lamp === 'glass' && lum(...c) > 0.42) return { c: ink.map((x) => x * 0.35), kind: 2 };
        if (G.model && !G.lamp && c[2] - c[0] > 0.2) return { c: ink, kind: 2 };
        return { c: c.map((x) => Math.min(1, x * 1.4 + 0.05)) };
      } });
      for (const k of ['pos', 'dir', 'col', 'kind']) for (const x of got[k]) D[k].push(x);
    }
    const v = new THREE.Vector3();
    p.object.traverse((o) => { if (!o.isPoints) return; const P = o.geometry.attributes.position, C = o.geometry.attributes.aCol; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); D.pos.push(v.x, v.y, v.z); D.dir.push(0, 0, 1); D.col.push(...[C.getX(i), C.getY(i), C.getZ(i)].map((x) => Math.min(1, x) ** (1 / 2.2))); D.kind.push(2, 0); } });
    for (const k of ['pos', 'dir', 'col', 'kind']) for (const x of D[k]) L[k].push(x);
    for (let i = 0; i < D.pos.length / 3; i++) L.part.push(n);
  });
  return L;
}

export function dotOutfit(c, who, { crest = null } = {}) {
  const body = measure(c), glow = { value: new THREE.Color('#6bbfff') }, worn = {}, made = {}, bones = c.mesh.skeleton.bones, ix = Object.fromEntries(bones.map((b, i) => [b.name, i])), still = bones.findIndex((b) => !b.parent?.isBone);
  const clear = createClear(c.mesh, null), restHand = c.mesh.skeleton.bones.find((b) => b.name === 'R_Hand').matrixWorld.clone().invert();
  const B0 = c.bound, D0 = { ...c.dots, col: Float32Array.from(c.dots.col) }, n0 = B0.count;
  const boneOf = (i) => { let k = 0; for (let j = 1; j < 4; j++) if (B0.weight[i * 4 + j] > B0.weight[i * 4 + k]) k = j; return bones[B0.index[i * 4 + k]].name; };
  const isLine = (i) => D0.kind[i * 2] === 2, part = Array.from({ length: n0 }, (_, i) => (isLine(i) ? null : partOf(boneOf(i), D0.col.subarray(i * 3, i * 3 + 3))));
  const mid = { suit: 0, trim: 0 }, n = { suit: 0, trim: 0 }; part.forEach((p, i) => { if (p) { mid[p] += lum(...D0.col.subarray(i * 3, i * 3 + 3)); n[p]++; } }); for (const p of ['suit', 'trim']) mid[p] /= n[p] || 1;
  const toLocal = c.mesh.matrixWorld.clone().invert(), turnLocal = new THREE.Matrix3().setFromMatrix4(toLocal), v = new THREE.Vector3(); // the bound dots lie in the mesh's own space (skin.js bindToSkin)
  let asked = 0, gone = false; const first = c.draw;
  const O = {
    worn, body, clear, outfit: cleanOutfit(who, null), over: 0, parts: n,
    async set(next) {
      const mine = ++asked, o = cleanOutfit(who, next), S = SCHEMES[o.scheme], hex = GLOWS[o.glow].dot ?? S.glow;
      const all = await Promise.all(o.gear.map((id) => (made[id] ??= makePiece(id, who, body, glow, { crest }).then((m) => Object.assign(m, { over: over(m, body) })).catch((e) => { delete made[id]; throw e; }))));
      if (gone || mine !== asked) return;
      glow.value.set(hex ?? '#6bbfff');
      const L = all.map((m, k) => { m.shine(); m.tick(0); return sample(m, GEAR[o.gear[k]], hex ?? '#6bbfff'); }), count = n0 + L.reduce((s, l) => s + l.part.length, 0);
      const D = { count, pos: new Float32Array(count * 3), dir: new Float32Array(count * 3), col: new Float32Array(count * 3), kind: new Float32Array(count * 2), rig: new Float32Array(count * 4) };
      const B = { ...B0, count, rest: new Float32Array(count * 3), restDir: new Float32Array(count * 3), index: new B0.index.constructor(count * 4), weight: new Float32Array(count * 4) };
      for (const [to, from] of [[D.col, D0.col], [D.kind, D0.kind], [D.rig, D0.rig], [B.rest, B0.rest], [B.restDir, B0.restDir], [B.index, B0.index], [B.weight, B0.weight]]) to.set(from);
      const ink = hex && rgb(hex), to = S.suit && { suit: rgb(S.suit), trim: rgb(S.trim) };
      for (let i = 0; i < n0; i++) {
        const at = i * 3, own = [D0.col[at], D0.col[at + 1], D0.col[at + 2]];
        if (ink && isLine(i)) D.col.set(ink.map((x) => x * own[2]), at);
        else if (to && part[i]) { const l = Math.max(0.6, (lum(...own) / mid[part[i]]) ** 0.75) * 1.9; D.col.set(blend(own, to[part[i]].map((x) => Math.min(1, x * l)), 0.92), at); }
      }
      let at = n0;
      L.forEach((l, k) => {
        D.col.set(l.col, at * 3); D.kind.set(l.kind, at * 2); 
        for (let i = 0; i < l.pos.length; i += 3) { v.fromArray(l.pos, i).applyMatrix4(toLocal).toArray(B.rest, at * 3 + i); v.fromArray(l.dir, i).applyMatrix3(turnLocal).normalize().toArray(B.restDir, at * 3 + i); }
        l.part.forEach((p, i) => { const q = all[k].parts[p], j = (at + i) * 4; if (q.soft) { B.index.set([ix[q.bone], ix[q.soft[1]], 0, 0], j); B.weight.set([0.5, 0.5, 0, 0], j); } else { B.index.set([q.float ? still : ix[q.bone], 0, 0, 0], j); B.weight[j] = 1; } });
        at += l.part.length;
      });
      const draw = createRenderer(c.gl, D, { light: LIGHT, size: 0.05 }); if (c.draw !== first) c.draw.dispose();
      Object.assign(c, { dots: D, bound: B, draw });
      for (const id of Object.keys(worn)) delete worn[id];
      o.gear.forEach((id, k) => { worn[id] = all[k].parts[0].object; });
      const h = o.gear.findIndex((id) => GEAR[id].slot === 'hand'), held = h < 0 ? null : all[h].parts[0].object; clear.hold(held, held && restHand.clone().multiply(held.matrixWorld)); // the lantern is stiff on him
      O.over = Math.max(0, ...all.map((m) => m.over)); O.outfit = o;
    },
    get grips() { return O.outfit.gear.some((id) => GEAR[id].slot === 'hand'); },
    tick(t) { clear.tick(t); }, scale() {},
    glowOf: () => [glow.value.r, glow.value.g, glow.value.b],
    dispose() { gone = true; if (c.draw !== first) c.draw.dispose(); },
  };
  return O;
}
