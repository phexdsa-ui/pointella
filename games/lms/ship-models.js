// Last Man Standing: the light ship models (src/ships/game/, ship-art.js) in three.js, for the 3D fight (fight-3d.js) and the 3D view of a
// star system (system-3d.js). Each model is drawn once for all its ships, their engines and lights in the team's colour.
//
//   const m = createShipModels(scene, { shade })   shade: { uniforms, glsl } of system-space.js: what lies in a planet's shadow is dark; without it all is lit
//   m.begin()                    a new frame: nothing is in it yet
//   m.put(k, lod, at, dir, roll, len, tint, wash, beast)   ship number k (ship-art.js; -1: a plain crystal until its model is there) at `at`,
//                                its nose along dir, len long; lod 0, 1, 2, 'tiny', 'bow', 'stern', 'h0', 'h1'; tint: its team's colour,
//                                wash: how much of it lies on the hull, -1: it keeps its own lights; beast: its key in BEASTS, it moves
//   m.flush()                    all of them are in: call it before the picture is drawn
//   m.modelOf(k, lod, beast), m.roomFor(model, n), m.models   for who fills a model's places by hand
//   m.bendOf                     a beast's key -> { value: Vector4 }, y: how far through its movement it is
import * as THREE from 'three';
import { lightGeometry } from '../../src/ships/light-mesh.js';
import { BEASTS, movedGLSL } from '../../src/beasts/beasts.js';
import { highShip, shipArt } from './ship-art.js';

const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(0, 0, 1);

export function createShipModels(scene, { shade = null } = {}) {
  const models = new Map();
  const bendOf = new Map(Object.keys(BEASTS).map((id) => [id, { value: new THREE.Vector4(BEASTS[id].bend, 0, BEASTS[id].by, 0) }]));
  function material(map, beast, half = 0) {   // half: 1 the bow, -1 the stern of a ship that breaks in two
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.2, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { inTeam(s); if (shade) {   // the hull goes dark, its engines and lights stay
      Object.assign(s.uniforms, shade.uniforms);
      s.vertexShader = `varying float vShade; ${shade.glsl}\n${s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n vShade = shadeAt((instanceMatrix * vec4(transformed, 1.0)).xyz);`)}`;
      s.fragmentShader = `varying float vShade;\n${s.fragmentShader.replace('#include <opaque_fragment>', ` outgoingLight = totalEmissiveRadiance + (outgoingLight - totalEmissiveRadiance) * (0.3 + 0.7 * vShade);\n#include <opaque_fragment>`)}`;
    } };
    const inTeam = (s) => {   // engines and lights in the team's colour, as the map draws them (ship-art.js)
      if (beast) s.uniforms.uBend = bendOf.get(beast);
      s.vertexShader = `attribute float aGlow; attribute vec4 aTint; varying float vGlow; varying vec4 vTint;\n${beast ? `uniform vec4 uBend;\n${movedGLSL}` : ''}\n${s.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n vGlow = aGlow; vTint = aTint;${beast ? ' { vec3 q = moved(vec3(position.z, position.y, -position.x) * 2.0, uBend) * 0.5; transformed = vec3(-q.z, q.y, q.x); }' : ''}`)}`;
      s.fragmentShader = `varying float vGlow; varying vec4 vTint; float lit = 0.0;\n${s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>\n { vec3 c = pow(diffuseColor.rgb, vec3(0.4545)); float lum = dot(c, vec3(0.3, 0.59, 0.11)); lit = max(vGlow, smoothstep(0.42, 0.7, lum) * smoothstep(0.07, 0.19, c.b - c.r)) * step(0.0, vTint.a);
          diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb * (dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 1.5 + 0.04), max(0.0, vTint.a)); diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb * 0.5, lit); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vTint.rgb * lit * 1.7;')}`;
      if (half) { s.vertexShader = `varying vec3 vCut;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCut = position;')}`; s.fragmentShader = `varying vec3 vCut;\n${s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n float jag = (vCut.z + 0.03 * sin(vCut.x * 47.0) + 0.022 * sin(vCut.y * 61.0 + vCut.x * 23.0)) * ${half.toFixed(1)}; if (jag < 0.0) discard;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, 0.42, 0.1) * pow(1.0 - smoothstep(0.0, 0.055, jag), 2.0) * 1.6;')}`; }
    };
    m.customProgramCacheKey = () => `${beast ? 'fight-beast' : half ? `fight-half${half}` : 'fight-ship'}${shade ? ' shade' : ''}`;
    return m;
  }
  const crystal = new THREE.OctahedronGeometry(0.5, 0).scale(0.45, 0.3, 1);   // a ship whose model is not there (yet)
  crystal.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(crystal.attributes.position.count), 1));
  const skins = new Map();   // the finer ones: one texture for both meshes
  const skin = (picture) => { const map = new THREE.Texture(picture); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; return map; };
  // lod 0, 1, 2: the light model; 'bow', 'stern': half of it; 'tiny': a few triangles in the side's colour; 'h0', 'h1': the finer one
  function modelOf(k, lod, beast) {
    const key = k < 0 ? -1 : lod === 'tiny' ? -2 : k * 8 + (lod === 'h0' ? 3 : lod === 'h1' ? 4 : lod === 'bow' ? 5 : lod === 'stern' ? 6 : lod); let q = models.get(key);
    if (!q) {
      let map = null, geo = crystal;
      if (lod === 'tiny') geo = crystal;   // one for all: at a few px nobody can tell the ships apart
      else if (k >= 0 && (lod === 'bow' || lod === 'stern')) { const s = shipArt.ships[k]; geo = lightGeometry(THREE, s, 0); map = [0, 1, 2].map((l) => models.get(k * 8 + l)?.mat.map).find(Boolean) ?? skin(s.picture); }
      else if (k >= 0 && typeof lod === 'string') { const s = highShip(k); geo = lightGeometry(THREE, s, Number(lod[1])); map = skins.get(k) ?? skin(s.picture); skins.set(k, map); }
      else if (k >= 0) { const s = shipArt.ships[k]; geo = lightGeometry(THREE, s, lod); map = skin(s.picture); }
      const mat = material(map, beast, lod === 'bow' ? 1 : lod === 'stern' ? -1 : 0); if (lod === 'tiny') mat.color.set('#777777');   // as dark as the models look from there
      models.set(key, q = { geo, mat, mesh: null, n: 0, room: 0 });
    }
    return q;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = new THREE.Vector3();
  function roomFor(q, more) {
    if (q.n + more > q.room) {   // more of them than there is room for
      const was = q.mesh, room = Math.max(8, q.room * 2, q.n + more), geo = q.geo.clone(); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4));
      q.mesh = new THREE.InstancedMesh(geo, q.mat, room); q.mesh.frustumCulled = false;
      if (was) { q.mesh.instanceMatrix.array.set(was.instanceMatrix.array); geo.attributes.aTint.array.set(was.geometry.attributes.aTint.array); scene.remove(was); was.geometry.dispose(); was.dispose(); }
      scene.add(q.mesh); q.room = room;
    }
  }
  function put(k, lod, at, dir, roll, len, tint, wash, beast = null) {
    const q = modelOf(k, lod, beast); roomFor(q, 1);
    M.lookAt(dir, S.set(0, 0, 0), UP); Q.setFromRotationMatrix(M); if (roll) Q.multiply(R.setFromAxisAngle(AHEAD, roll));
    q.mesh.setMatrixAt(q.n, M.compose(at, Q, S.setScalar(len)));
    const a = q.mesh.geometry.attributes.aTint.array, o = q.n * 4; a[o] = tint.r; a[o + 1] = tint.g; a[o + 2] = tint.b; a[o + 3] = wash; q.n++;
  }
  return {
    models, bendOf, modelOf, roomFor, put, begin() { for (const q of models.values()) q.n = 0; },
    flush() { for (const q of models.values()) if (q.mesh) { q.mesh.count = q.n; q.mesh.instanceMatrix.needsUpdate = true; q.mesh.geometry.attributes.aTint.needsUpdate = true; } },
  };
}
