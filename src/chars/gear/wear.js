// Puts gear and colours (gear.js) on a textured character (docs/gear.md).
//   const outfit = createOutfit(c, who)   c: what buildTextured returns, still at rest and unmoved
//     await outfit.set({ gear: ['visor', 'jet'], scheme: 'ember', glow: 'sky' })   (cleanOutfit's shape)
//     outfit.worn       the pieces on the body now: { id: THREE.Object3D }
//     outfit.scale(k)   the dots' size on screen, as the highlights' uScale
//     outfit.glowOf()   the glow's colour now (linear r, g, b)
//     outfit.dispose()
// A piece is stiff: it hangs on one bone and follows every move. Where it goes and how big it is comes
// from the body itself, measured once at rest, plus the character's nudge (FIT).
// The colours: the character's map (models/<id>/paint.png, red suit, green trim) tells the shader which
// spots take the new colour; each keeps its own light and dark against the part's middle (PAINT).
import * as THREE from 'three';
import { loadGlb } from '../sample.js';
import { filesOf } from '../cast/rigged.js';
import { highlightMaterial } from '../cast/build-textured.js';
import { GEAR, FIT, SCHEMES, GLOWS, canDress, cleanOutfit } from './gear.js';
import { PAINT } from './paint.js';

const HOLD = { head: 'Head', back: 'Spine02' }; // the bone a slot hangs on

function measure(c) {
  const bones = Object.fromEntries(c.mesh.skeleton.bones.map((b) => [b.name, b])), at = (n) => bones[n].getWorldPosition(new THREE.Vector3());
  const P = c.model.geometry.attributes.position, M = c.model.matrixWorld, v = new THREE.Vector3(), pts = new Float32Array(P.count * 3);
  c.model.updateMatrixWorld(true);
  for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).applyMatrix4(M).toArray(pts, i * 3);
  const range = (keep, axis) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < pts.length; i += 3) if (keep(pts[i], pts[i + 1], pts[i + 2])) { lo = Math.min(lo, pts[i + axis]); hi = Math.max(hi, pts[i + axis]); } return [lo, hi]; };
  const [nx, ny, nz] = c.nose, eye = ny + (c.R.texFace?.eye ?? 0.27);
  const [left, right] = range((x, y, z) => Math.abs(y - eye) < 0.05 && Math.abs(x - nx) < 0.9 && z > nz - 0.75, 0);
  const width = Math.min(right - left, 1), mid = right - left > 1 ? nx : (left + right) / 2; // loose hair beside the face is not face
  return {
    bones, range, spine: at('Spine02'), shoulders: at('L_Upperarm').distanceTo(at('R_Upperarm')),
    face: { x: mid, y: eye, width, front: range((x, y) => Math.abs(y - eye) < 0.06 && Math.abs(x - mid) < width * 0.3, 2)[1] },
  };
}

// The visor: a band of see-through glass round the eyes with three rows of dots, no picture and no file.
function dotVisor(body, glow) {
  const { width } = body.face, g = new THREE.Group(), r = width * 0.56, tall = width * 0.17, arc = 1.25;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tall, 40, 1, true, -arc, arc * 2), new THREE.MeshStandardMaterial({ color: 0x0a0e1f, metalness: 0.4, roughness: 0.15, side: THREE.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false }));
  const pos = [], N = 27;
  for (let row = -1; row <= 1; row++) for (let i = 0; i < N; i++) { const a = ((i + (row ? 0.5 : 0)) / (N - 0.5) * 2 - 1) * arc * 0.98; pos.push(Math.sin(a) * r * 1.015, row * tall * 0.34, Math.cos(a) * r * 1.015); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
  const mat = highlightMaterial(); mat.uniforms.uSize.value = width * 0.055;
  const dots = new THREE.Points(geo, mat); dots.frustumCulled = false;
  g.add(glass, dots); g.position.set(body.face.x, body.face.y, body.face.front - r * 0.93);
  const shine = () => { const a = geo.attributes.aCol; for (let i = 0; i < a.count; i++) a.setXYZ(i, glow.value.r * 1.3, glow.value.g * 1.3, glow.value.b * 1.3); a.needsUpdate = true; };
  shine();
  return { object: g, shine, uScale: mat.uniforms.uScale };
}

// The lights painted on a piece (clearly blue on grey steel) shine in the glow colour. A ship's teamPaint
// wants them bright; a piece's thin lines are too dark for it.
function lights(material, glow) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow;
    sh.fragmentShader = 'uniform vec3 uGlow; float isLight = 0.0;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n isLight = smoothstep(0.05, 0.16, diffuseColor.b - diffuseColor.r); diffuseColor.rgb = mix(diffuseColor.rgb, uGlow, isLight);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uGlow * isLight * 1.2;');
  };
  material.customProgramCacheKey = () => 'gear-lights';
}

// A piece for the back, as its file has it: upright, its flat side to +z, centred, 1 wide.
async function onBack(id, who, body, glow) {
  const G = GEAR[id], F = FIT[who]?.back ?? {}, g = new THREE.Group(), model = await loadGlb(new URL(`./models/${G.model}`, import.meta.url).href);
  g.add(model); g.scale.setScalar(body.shoulders * G.size * (F.size ?? 1)); g.updateMatrixWorld(true);
  model.traverse((o) => { if (o.isMesh) lights(o.material, glow); });
  const s = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()), y = body.spine.y + (F.up ?? 0), x = body.spine.x;
  const [back] = body.range((px, py) => Math.abs(px - x) < s.x * 0.3 && Math.abs(py - y) < s.y * 0.4, 2); // also over what is on the back already
  g.position.set(x, y, back - s.z / 2 + G.sink - (F.out ?? 0));
  return { object: g };
}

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

export function createOutfit(c, who) {
  if (!canDress(who)) return null;
  const body = measure(c), glow = { value: new THREE.Color() }, worn = {}, made = {}, dots = {}, col = c.highlights.geometry.attributes.aCol, own = Float32Array.from(col.array);
  let U = null, asked = 0, gone = false;
  const free = (o) => o.traverse((x) => { x.geometry?.dispose(); for (const m of [x.material].flat()) { m?.map?.dispose(); m?.dispose(); } });
  const O = {
    worn, body, outfit: cleanOutfit(who, null),
    async set(next) {
      const mine = ++asked, o = cleanOutfit(who, next), S = SCHEMES[o.scheme], hex = GLOWS[o.glow].dot ?? S.glow;
      if (S.suit && !U) { const T = await new THREE.TextureLoader().loadAsync(filesOf(who, new URL('../../../', import.meta.url).href).paint); T.flipY = false; T.anisotropy = 4; T.generateMipmaps = true; if (gone) { T.dispose(); return; } if (!U) { U = paintable(c.model.material, who); U.uPaint.value = T; } }
      await Promise.all(o.gear.map((id) => (made[id] ??= (GEAR[id].model ? onBack(id, who, body, glow) : Promise.resolve(dotVisor(body, glow))).catch((e) => { delete made[id]; throw e; }))));
      if (gone || mine !== asked) return; // a later choice is on its way
      if (U) { U.uDress.value.setScalar(S.suit ? 1 : 0); if (S.suit) { U.uSuit.value.set(S.suit); U.uTrim.value.set(S.trim); } }
      glow.value.set(hex ?? '#6bbfff');
      for (let i = 0; i < col.array.length; i += 3) for (let k = 0; k < 3; k++) col.array[i + k] = hex ? own[i + 2] * [glow.value.r, glow.value.g, glow.value.b][k] : own[i + k];
      col.needsUpdate = true;
      for (const id of Object.keys(worn)) if (!o.gear.includes(id)) { worn[id].removeFromParent(); delete worn[id]; }
      for (const id of o.gear) { const m = await made[id]; m.shine?.(); if (!worn[id]) { hang(m.object, HOLD[GEAR[id].slot]); worn[id] = m.object; dots[id] = m.uScale; } }
      O.outfit = o;
    },
    scale(k) { for (const id of Object.keys(worn)) if (dots[id]) dots[id].value = k; },
    glowOf: () => [glow.value.r, glow.value.g, glow.value.b],
    dispose() { gone = true; for (const p of Object.values(made)) p.then((m) => { m.object.removeFromParent(); free(m.object); }, () => {}); U?.uPaint.value?.dispose(); },
  };
  // onto a bone in whatever pose it is in: the piece was placed on the body at rest
  const rest = Object.fromEntries(Object.values(HOLD).map((n) => [n, body.bones[n].matrixWorld.clone().invert()]));
  function hang(o, bone) {
    if (!o.userData.fit) { o.updateMatrix(); o.userData.fit = rest[bone].clone().multiply(o.matrix); }
    o.userData.fit.decompose(o.position, o.quaternion, o.scale); body.bones[bone].add(o); o.updateMatrixWorld(true);
  }
  return O;
}
