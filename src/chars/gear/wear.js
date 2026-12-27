// Puts gear and colours (gear.js) on a character (docs/gear.md).
//   const outfit = createOutfit(c, who, { crest })   c: what buildTextured (or, for a character in dots, buildRigged)
//                                                    returns, still at rest and unmoved; crest: the Wing's, for the banner
//                                                    root: a group that carries the body about (games/brawl.html), still
//                                                    in the middle; without it the body is not moved or turned
//     await outfit.set({ gear: ['visor', 'jet'], scheme: 'ember', glow: 'sky' })   (cleanOutfit's shape)
//     outfit.refit(id, n)   a worn piece put off its own place by n (fit.js), in whatever pose (the Character designer)
//     outfit.worn       the pieces on the body now: { id: THREE.Object3D }, a pair by its left one
//                                                    ground: the ground's height in the world, when the body can sink
//                                                    against it (ducking in Brawl)
//     await outfit.piece(id)   a piece made and not put on: { parts, shine(), scale(k) } (pieces.js), for a picture of it
//     outfit.partsOf(id)    its objects (a pair: left, right)
//     outfit.tick(t)    after every pose: keeps what the hand holds out of the body (clear.js), then what hangs, floats
//                       or goes along with an arm
//     outfit.clear      that keeper
//     outfit.grips      true: something is in the right hand, the fingers must close (actor.grip)
//     outfit.scale(k)   the dots' size on screen, as the highlights' uScale
//     outfit.over       how far what is worn stands over the head, at rest (a hat): room for the picture
//     outfit.glowOf()   the glow's colour now (linear r, g, b)
//     outfit.dispose()
// A piece is stiff: it hangs on one bone and follows every move. pieces.js makes it and says where it goes.
// The colours: the character's map (models/<id>/paint.png, red suit, green trim) tells the shader which
// spots take the new colour; each keeps its own light and dark against the part's middle (PAINT).
import * as THREE from 'three';
import { filesOf } from '../cast/rigged.js';
import { steady } from '../../res/steady.js';
import { GEAR, SCHEMES, GLOWS, canDress, cleanOutfit } from './gear.js';
import { measure, makePiece, over } from './pieces.js';
import { dotOutfit } from './dots.js';
import { PAINT } from './paint.js';
import { createClear } from './clear.js';

const painted = new WeakSet();
function paintable(material, who) {
  const U = { uPaint: { value: null }, uSuit: { value: new THREE.Color() }, uTrim: { value: new THREE.Color() }, uDress: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector2(PAINT[who].suit, PAINT[who].trim) } };
  if (painted.has(material)) throw new Error('this character has an outfit already');
  painted.add(material);
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform sampler2D uPaint; uniform vec3 uSuit, uTrim; uniform vec2 uDress, uMid;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 on = texture2D(uPaint, vMapUv).rg * uDress; float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec2 k = pow(max(vec2(l) / uMid, 0.0), vec2(0.75));
        diffuseColor.rgb = mix(diffuseColor.rgb, min(uSuit * k.x, 1.0), on.r); diffuseColor.rgb = mix(diffuseColor.rgb, min(uTrim * k.y, 1.0), on.g); }`);
  };
  material.customProgramCacheKey = () => 'dressed'; material.needsUpdate = true;
  return U;
}

export function createOutfit(c, who, { crest = null, root = null, ground = null } = {}) {
  if (!canDress(who)) return null;
  if (!c.model) return dotOutfit(c, who, { crest });
  const body = measure(c), glow = { value: new THREE.Color('#6bbfff') }, worn = {}, made = {}, on = {}, col = c.highlights.geometry.attributes.aCol, own = Float32Array.from(col.array);
  if (root) body.root = root;
  const clear = createClear(c.mesh, body.root, { ground });
  let U = null, asked = 0, gone = false;
  const free = (o) => o.traverse((x) => { x.geometry?.dispose(); for (const m of [x.material].flat()) { m?.map?.dispose(); m?.dispose(); } });
  const make = (id) => made[id] ??= makePiece(id, who, body, glow, { crest }).then((m) => Object.assign(m, { over: over(m, body) })).catch((e) => { delete made[id]; throw e; });
  const O = {
    worn, body, clear, outfit: cleanOutfit(who, null), over: 0,
    async set(next) {
      const mine = ++asked, o = cleanOutfit(who, next), S = SCHEMES[o.scheme], hex = GLOWS[o.glow].dot ?? S.glow;
      if (S.suit && !U) { const T = await steady(() => new THREE.TextureLoader().loadAsync(filesOf(who, new URL('../../../', import.meta.url).href).paint)); T.flipY = false; T.anisotropy = 4; T.generateMipmaps = true; if (gone) { T.dispose(); return; } if (!U) { U = paintable(c.model.material, who); U.uPaint.value = T; } }
      await Promise.all(o.gear.map(make));
      if (gone || mine !== asked) return; // a later choice is on its way
      if (U) { U.uDress.value.setScalar(S.suit ? 1 : 0); if (S.suit) { U.uSuit.value.set(S.suit); U.uTrim.value.set(S.trim); } }
      glow.value.set(hex ?? '#6bbfff');
      for (let i = 0; i < col.array.length; i += 3) for (let k = 0; k < 3; k++) col.array[i + k] = hex ? own[i + 2] * [glow.value.r, glow.value.g, glow.value.b][k] : own[i + k];
      col.needsUpdate = true;
      for (const id of Object.keys(worn)) if (!o.gear.includes(id)) { for (const p of on[id].parts) p.object.removeFromParent(); delete worn[id]; delete on[id]; if (GEAR[id].slot === 'hand') clear.hold(null); }
      for (const id of o.gear) { const m = await made[id]; m.shine(); if (!worn[id]) { for (const p of m.parts) hang(p); if (GEAR[id].slot === 'hand') hold(m.parts[0]); worn[id] = m.parts[0].object; on[id] = m; } }
      O.over = Math.max(0, ...o.gear.map((id) => on[id].over)); O.outfit = o;
    },
    refit(id, n) {
      const m = on[id]; if (!m) return;
      for (const p of m.parts) { p.object.removeFromParent(); for (const k of ['fit', 'up', 'at', 'turn']) delete p[k]; }
      m.fit(n); m.over = over(m, body); for (const p of m.parts) hang(p); if (GEAR[id].slot === 'hand') hold(m.parts[0]);
      O.over = Math.max(0, ...Object.values(on).map((x) => x.over));
    },
    piece: make,
    partsOf: (id) => on[id]?.parts.map((p) => p.object) ?? [],
    get grips() { return O.outfit.gear.some((id) => worn[id] && GEAR[id].slot === 'hand'); },
    tick(t) { clear.tick(t); for (const m of Object.values(on)) { m.tick(t); for (const p of m.parts) follow(p, t); } },
    scale(k) { for (const m of Object.values(on)) m.scale(k); },
    glowOf: () => [glow.value.r, glow.value.g, glow.value.b],
    dispose() { gone = true; for (const p of Object.values(made)) p.then((m) => { for (const q of m.parts) { q.object.removeFromParent(); free(q.object); } }, () => {}); U?.uPaint.value?.dispose(); },
  };
  // onto a bone in whatever pose it is in: the piece was placed on the body at rest
  const rest = Object.fromEntries(Object.entries(body.bones).map(([n, b]) => [n, b.matrixWorld.clone()])), turnOf = (m) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(m));
  const fist = body.hand.at.clone().applyMatrix4(rest.R_Hand.clone().invert()), hold = (p) => clear.hold(p.object, p.fit, { up: p.up, at: fist });
  function hang(p) {
    const o = p.object;
    if (p.float) { p.at ??= o.position.clone().sub(new THREE.Vector3().setFromMatrixPosition(rest.Spine02)); p.turn ??= o.rotation.y; body.root.add(o); return; }
    if (!p.fit) {
      o.updateMatrix(); const inv = rest[p.bone].clone().invert(); p.fit = inv.clone().multiply(o.matrix);
      if (p.hang) p.up = turnOf(rest[p.bone]).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(p.fit)));
      if (p.soft) { const [joint, arm] = p.soft; p.pin = joint.clone().applyMatrix4(inv); p.arm0 = turnOf(inv.clone().multiply(rest[arm])).invert(); }
    }
    p.fit.decompose(o.position, o.quaternion, o.scale); body.bones[p.bone].add(o); p.pos = o.position.clone(); p.quat = o.quaternion.clone(); o.updateMatrixWorld(true);
  }
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), none = new THREE.Quaternion(), v = new THREE.Vector3();
  function follow(p, t) {
    const o = p.object;
    if (p.float) { v.setFromMatrixPosition(body.bones.Spine02.matrixWorld); body.root.worldToLocal(v).add(p.at); v.y = Math.max(v.y, body.spine.y * 0.4 + p.at.y); o.position.set(v.x + Math.sin(t * 0.7) * 0.08, v.y + Math.sin(t * 1.7) * 0.12, v.z); o.rotation.y = p.turn + Math.sin(t * 0.5) * 0.25; return; }
    if (p.hang) { o.quaternion.copy(turnOf(body.bones[p.bone].matrixWorld)).invert().multiply(turnOf(body.root.matrixWorld)).multiply(p.up); return; }
    if (!p.soft) return;
    // half of what the arm has turned against the shoulder since the rest pose, about the arm's joint
    m4.copy(body.bones[p.bone].matrixWorld).invert().multiply(body.bones[p.soft[1]].matrixWorld);
    q2.copy(turnOf(m4)).multiply(p.arm0); q.copy(none).slerp(q2, 0.5);
    o.position.copy(p.pos).sub(p.pin).applyQuaternion(q).add(p.pin); o.quaternion.copy(q).multiply(p.quat);
  }
  return O;
}
