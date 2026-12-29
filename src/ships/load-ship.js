// A ship ready to draw with three.js (docs/ships.md): its textured model as it
// is, LEN long, nose to +z, centred, with Pointella's glowing dot highlights
// along the clean mesh's sharp edges on top. Used by the ships page
// (games/ships.html) and the story scene (games/scene.html).
//   dotsMaterial()            the highlights' material: soft round glowing dots,
//                             added up, a slow light running along them
//                             (uniforms uTime, uSize, uScale = drawing height in px)
//   dotsMaterial(size, { team })  with team ({ value: THREE.Color }, linear): the highlights
//                             take the team colour
//   loadShip(id, material, { step, len, full })   full: the full model instead of the light copy (entries with `full`)
//     returns { root, model, dots, textured, lines, size }
//   loadModel(entry, { model, lines }, material, { step, len })   the same for a model of another
//                             list (the buildings, src/builds/builds.js); entry: title, turn, angle, minLen, same
//   teamPaint(material, team) a model's glowing parts (bright and bluish in its texture) in the
//                             team colour; the rest of the hull keeps the ship's own colour
//   mirror(ship, env)         a ship whose file says what is metal (finish.mjs --maps) mirrors env, a prepared
//                             surroundings texture (three's PMREMGenerator; polished fleets: studio.js); others stay as they are. Before teamShip
//   teamShip(ship, team, highlights)  one more of a loaded ship in a team's colours (its own
//                             materials, so ships of two teams can differ): { root, dots };
//                             { paint: false }: only the highlights take it (the warp portal's swirl keeps its colours)
import * as THREE from 'three';
import { loadGlb, edgeLines } from '../chars/sample.js';
import { squeeze } from '../engine/squeeze.js';
import { SHIPS, shipFiles } from './ships.js';

export function dotsMaterial(size = 3.4, { team = null } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSize: { value: size }, uScale: { value: 400 }, ...(team ? { uTeam: team } : {}) },
    vertexShader: `uniform float uTime, uSize, uScale;${team ? ' uniform vec3 uTeam;' : ''} attribute vec3 aCol; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float run = 0.75 + 0.25 * sin(uTime * 2.0 - (position.x + position.z) * 0.8);
        vCol = ${team ? 'mix(aCol, uTeam * 1.5 + 0.15, 0.85)' : 'aCol'} * run; gl_PointSize = max(2.0, uSize * uScale * 0.05 / -mv.z); }`,
    fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * exp(-d * 3.0); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`, // alpha by brightness: faint dots must not darken what is behind the canvas
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export const loadShip = (id, material, { full = false, ...opts } = {}) => {
  const S = SHIPS[id], f = shipFiles(id);
  return full && f.full ? loadModel({ ...S, title: `full ${S.title}, ${S.full} MB` }, { ...f, model: f.full }, material, opts) : loadModel(S, f, material, opts);
};

// Gives a loaded ship's graphics memory back (a full one takes well over 100 MB). Its copies (teamShip) must be gone.
export function dropShip(ship) {
  ship.root.traverse((o) => {
    o.geometry?.dispose();
    if (o.isMesh) { for (const v of Object.values(o.material)) if (v?.isTexture && v !== o.material.envMap) { v.dispose(); v.image?.close?.(); } o.material.dispose(); }
  });
}

// What a ship is made of: { faces, texture (its width in px) }
export function shipDetail(ship) {
  let faces = 0, texture = 0;
  ship.model.traverse((o) => { if (!o.isMesh) return; faces += (o.geometry.index ?? o.geometry.attributes.position).count / 3; texture = Math.max(texture, o.material?.map?.image?.width ?? 0); });
  return { faces, texture };
}

export async function loadModel(S, f, material, { step = async () => {}, len = 10, plain = false } = {}) { // plain: its pictures stay readable, not packed (tests, baking)
  await step(0.1, `Downloading the ${S.title}…`);
  const [model, lines] = await Promise.all([loadGlb(f.model), loadGlb(f.lines)]);
  if (!plain) await squeeze(model); await step(0.6, 'Drawing the highlights…');
  const group = new THREE.Group(); group.add(model); model.rotation.y = S.turn ?? Math.PI / 2; // the nose (the pointed end; Tripo's "front" was the tail) to +z
  const b0 = new THREE.Box3().setFromObject(group), s = len / Math.max(...b0.getSize(new THREE.Vector3()).toArray());
  group.scale.setScalar(s); group.position.copy(b0.getCenter(new THREE.Vector3()).multiplyScalar(-s)); group.updateMatrixWorld(true);
  const lg = new THREE.Group(); lg.add(lines); lines.rotation.y = S.turn ?? Math.PI / 2; lg.updateMatrixWorld(true);
  if (S.same) { lg.scale.copy(group.scale); lg.position.copy(group.position); lg.updateMatrixWorld(true); } else { const a = new THREE.Box3().setFromObject(lg), b = new THREE.Box3().setFromObject(group), k = b.getSize(new THREE.Vector3()).y / a.getSize(new THREE.Vector3()).y;
    lg.scale.setScalar(k); lg.position.copy(b.getCenter(new THREE.Vector3()).sub(a.getCenter(new THREE.Vector3()).multiplyScalar(k))); lg.updateMatrixWorld(true); }
  const E = edgeLines(lg, { angle: S.angle, minLen: S.minLen, smooth: 4, spacing: 0.035, line: () => [0.55, 0.85, 1.4] });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(E.pos, 3)); geo.setAttribute('aCol', new THREE.Float32BufferAttribute(E.col, 3));
  const dots = new THREE.Points(geo, material);
  const root = new THREE.Group(); root.add(group, dots);
  let textured = false; model.traverse((o) => { if (o.isMesh && o.material?.map) textured = true; });
  return { root, model: group, dots, textured, code: !!S.code, lines: E.pos.length / 3, size: new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3()) };
}

export function teamPaint(material, team) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTeam = team;
    sh.fragmentShader = 'uniform vec3 uTeam;\nfloat teamGlow = 0.0;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.3, 0.59, 0.11));
          teamGlow = smoothstep(0.42, 0.7, lum) * smoothstep(0.02, 0.1, c.b - c.r); // only the bright glowing parts, not the teal hull
          diffuseColor.rgb = mix(c, uTeam * (0.4 + lum), teamGlow); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uTeam * teamGlow * 1.3;');
  };
  material.needsUpdate = true;
}

// A ship whose file says what is metal (finish.mjs --maps) mirrors env; the others stay as they are.
export function mirror(ship, env, strength = 0.45) {
  let metal = false;
  ship.model.traverse((o) => { if (!o.isMesh || !o.material?.metalnessMap) return; metal = true; o.material.envMap = env; o.material.envMapIntensity = strength; o.material.needsUpdate = true; });
  return metal;
}

// ship: { model, dots } as loadShip gives them; highlights: a team dotsMaterial whose uniforms are shared
// a line of light of a model built by code (tools/blender/kit.py TEAL): it has no picture, all of it is the team's
function teamLine(material, team) {
  material.onBeforeCompile = (sh) => { sh.uniforms.uTeam = team; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTeam;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = uTeam * 1.1;'); };
  material.customProgramCacheKey = () => 'team-line';
}
// the ice blue lamps and rings of a ship built by code (the Gravity fleet's): as bright as they are, in the team's colour
function teamLight(material, team) {
  material.onBeforeCompile = (sh) => { sh.uniforms.uTeam = team; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTeam;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = uTeam * max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b));'); };
  material.customProgramCacheKey = () => 'team-light';
}
export function teamShip(ship, team, highlights, { paint = true } = {}) {
  const group = ship.model.clone(true);
  if (paint) group.traverse((o) => { if (o.isMesh && o.material?.name === 'teal') { o.material = o.material.clone(); teamLine(o.material, team); } else if (o.isMesh && ship.code && o.material?.name === 'core') { o.material = o.material.clone(); teamLight(o.material, team); } else if (o.isMesh && o.material?.map) { o.material = o.material.clone(); teamPaint(o.material, team); } });
  const g = ship.dots.geometry, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', g.attributes.position); geo.setAttribute('aCol', g.attributes.aCol);
  const mat = highlights.clone(); mat.uniforms = { ...highlights.uniforms, uTeam: team };
  const dots = new THREE.Points(geo, mat);
  const root = new THREE.Group(); root.add(group, dots);
  return { root, dots };
}
