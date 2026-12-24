// The ships of a hyper (docs/brawl.md, "Ships"): any of the eleven fleets, all nine ships of it, from the light models
// Last Man Standing's map draws (src/ships/game/, 1.5 to 4 MB a fleet), here with three.js.
//   const f = await loadFleet('orb', tint)   -> { id, ships: { mothership, destroyer, cruiser, dart, shift, pierce, guard, jam, burst } }
//       each a THREE.Group, nose to +z, one long, its lights and highlights in tint ({ value: THREE.Color }, linear)
//   f.lines    the highlights' material (uniforms uTime, uScale); dropFleet(f) gives its graphics memory back
//   FLEET_IDS, DEFAULT_FLEET, lightOf(fleet, colour)    the colour of a fleet's lights: its own, or a team's (COLOURS)
import * as THREE from 'three';
import { FLEETS } from '../lms/fleets.js';
import { SHIP_TEAMS } from '../../src/ships/ships.js';
import { steady, steadyFetch } from '../../src/res/steady.js';
import { dotsMaterial } from '../../src/ships/load-ship.js';

export const DEFAULT_FLEET = 'orb'; // Phex: "especially Orb are in (must be a default)"
export const FLEET_IDS = [DEFAULT_FLEET, ...Object.keys(FLEETS).filter((id) => id !== DEFAULT_FLEET)];
export const fleetName = (id) => FLEETS[id].name;
export const FLEET_ICONS = { gravity: 'orbit', terran: 'ships', alien: 'monster', dice: 'die', thorn: 'spikes', dusk: 'wing', orb: 'planet', aexes: 'axe', reef: 'jelly', regal: 'treasure', relic: 'relic' }; // as on the ships page
// the light each fleet has by itself (choices, after its models)
const OWN = { gravity: '#4fd1ff', terran: '#5b9dff', alien: '#7dff6b', dice: '#ffd166', thorn: '#ff3b4e', dusk: '#b06bff', orb: '#7cf7d4', aexes: '#ff6a3d', reef: '#3fe0e0', regal: '#8fc4ff', relic: '#ffab3d' };
export const COLOURS = [{ id: 'own', name: 'Its own', color: null }, ...SHIP_TEAMS];
export const lightOf = (fleet, colour) => SHIP_TEAMS.find((t) => t.id === colour)?.color ?? OWN[fleet];

export const PARTS = ['mothership', 'destroyer', 'cruiser', 'dart', 'shift', 'pierce', 'guard', 'jam', 'burst'];
export const filesOf = (id) => { const F = FLEETS[id], [dart, destroyer, cruiser] = F.fleet; return Object.fromEntries(PARTS.map((p) => [p, { mothership: F.ms, dart, destroyer, cruiser }[p] ?? `${F.flags}-${p}`])); };

const at = (n) => new URL(`../../src/ships/game/${n}`, import.meta.url).href;
async function part(id, tint, lines, myTurn) {
  const [r, map] = await Promise.all([steadyFetch(at(`${id}.bin`)), steady(() => new THREE.TextureLoader().loadAsync(at(`${id}.webp`)))]);
  if (!r.ok) throw new Error(`${r.status} ${id}.bin`);
  const buf = await r.arrayBuffer(), done = await myTurn(); try { const h = new Uint32Array(buf, 0, 5); if (h[0] !== 0x31504853) throw new Error(`${id}: not a ship mesh`); // its layout: tools/model-kit/game.mjs
  const n = h[1], from = 20 + n * 16, near = new Uint16Array(buf, from, h[2]), far = new Uint16Array(buf, from + h[2] * 2, h[3]);
  const raw = new Int16Array(buf, 20, n * 8), uv = new Uint16Array(buf, 20, n * 8), nb = new Int8Array(buf, 20, n * 16), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tex = new Float32Array(n * 2), glow = new Float32Array(n);
  for (let i = 0; i < n; i++) { // nose +x, right +z there; here the nose is +z
    pos[i * 3] = -raw[i * 8 + 2] / 65534; pos[i * 3 + 1] = raw[i * 8 + 1] / 65534; pos[i * 3 + 2] = raw[i * 8] / 65534; glow[i] = raw[i * 8 + 3] > 0 ? 1 : 0;
    tex[i * 2] = uv[i * 8 + 4] / 65535; tex[i * 2 + 1] = uv[i * 8 + 5] / 65535;
    nor[i * 3] = -nb[i * 16 + 14] / 127; nor[i * 3 + 1] = nb[i * 16 + 13] / 127; nor[i * 3 + 2] = nb[i * 16 + 12] / 127;
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', tex, 2], ['aGlow', glow, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
  g.setIndex(new THREE.BufferAttribute(near, 1)); g.computeBoundingSphere();
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.15, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { // its lights, as the game's map draws them (ship-art.js)
    s.uniforms.uTint = tint;
    s.vertexShader = `attribute float aGlow; varying float vGlow;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow;')}`;
    s.fragmentShader = `uniform vec3 uTint; varying float vGlow; float lit = 0.0;\n${s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n { vec3 c = pow(diffuseColor.rgb, vec3(0.4545)); lit = max(vGlow, smoothstep(0.42, 0.7, dot(c, vec3(0.3, 0.59, 0.11))) * smoothstep(0.07, 0.19, c.b - c.r)); diffuseColor.rgb = mix(diffuseColor.rgb, uTint * 0.5, lit); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uTint * lit * 1.5;')}`;
  };
  // dots along its sharp edges, from the plainer mesh
  const plain = new THREE.BufferGeometry(); plain.setAttribute('position', g.attributes.position); plain.setIndex(new THREE.BufferAttribute(far, 1));
  const e = new THREE.EdgesGeometry(plain, 40).attributes.position.array, dots = [];
  for (let i = 0; i < e.length; i += 6) { const l = Math.hypot(e[i + 3] - e[i], e[i + 4] - e[i + 1], e[i + 5] - e[i + 2]); if (l < 0.02) continue; const k = Math.max(1, Math.round(l / 0.009)); for (let j = 0; j < k; j++) { const u = j / k; dots.push(e[i] + (e[i + 3] - e[i]) * u, e[i + 1] + (e[i + 4] - e[i + 1]) * u, e[i + 2] + (e[i + 5] - e[i + 2]) * u); } }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3)); dg.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(dots.length).fill(0.6), 3));
  const root = new THREE.Group(); root.name = id; root.add(new THREE.Mesh(g, m), new THREE.Points(dg, lines)); return root; } finally { done(); }
}

// lets the page draw a frame; also when it is not on the screen, where frames stop
export const breath = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); });
// step(0..1): how far it is. The files come together, the work on them one ship at a time
export async function loadFleet(id, tint, step = () => {}) {
  const lines = dotsMaterial(1, { team: tint }), files = filesOf(id), ships = {}; let turn = Promise.resolve(), n = 0;
  await Promise.all(PARTS.map((p) => { const got = part(files[p], tint, lines, () => { const mine = turn; let done; turn = new Promise((r) => { done = r; }); return mine.then(breath).then(() => done); }); return got.then((o) => { ships[p] = o; step(++n / PARTS.length); }); }));
  return { id, ships, lines };
}
export function dropFleet(f) {
  for (const s of Object.values(f.ships)) { s.removeFromParent(); s.traverse((o) => { o.geometry?.dispose(); if (o.isMesh) { o.material.map.dispose(); o.material.dispose(); } }); }
  f.lines.dispose();
}
