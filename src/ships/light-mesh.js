// The light models' file (src/ships/game/<id>.bin, made by tools/model-kit/game.mjs, its layout there): read once here, for
// the game's map (games/lms/ship-art.js, plain WebGL2) and for three.js (Brawl's ships, the 3D view of a battle).
//   readLight(buffer, id)         { corners, mesh: Uint8Array (16 bytes a corner), index: Uint16Array, lods: [{ from, n }] three of them }
//   lightGeometry(THREE, s, lod)  a THREE.BufferGeometry: nose to +z, up +y, one long; aGlow is 1 at its engines (THREE is
//                                 handed in: the map must not load three.js)

export function readLight(buffer, id = '') {
  const h = new Uint32Array(buffer, 0, 5);
  if (h[0] !== 0x31504853) throw new Error(`${id ? `${id}: ` : ''}not a ship mesh`);
  const corners = h[1], at = 20 + corners * 16, lods = []; let from = 0;
  for (const n of [h[2], h[3], h[4]]) { lods.push({ from, n }); from += n; }
  return { corners, mesh: new Uint8Array(buffer, 20, corners * 16), index: new Uint16Array(buffer, at, from), lods };
}

export function lightGeometry(THREE, s, lod = 0) {
  const n = s.corners, at = s.mesh.byteOffset, buf = s.mesh.buffer, { from, n: many } = s.lods[lod];
  const raw = new Int16Array(buf, at, n * 8), uv = new Uint16Array(buf, at, n * 8), nb = new Int8Array(buf, at, n * 16);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tex = new Float32Array(n * 2), glow = new Float32Array(n);
  for (let i = 0; i < n; i++) { // nose +x, right +z there; here the nose is +z
    pos[i * 3] = -raw[i * 8 + 2] / 65534; pos[i * 3 + 1] = raw[i * 8 + 1] / 65534; pos[i * 3 + 2] = raw[i * 8] / 65534; glow[i] = raw[i * 8 + 3] > 0 ? 1 : 0;
    tex[i * 2] = uv[i * 8 + 4] / 65535; tex[i * 2 + 1] = uv[i * 8 + 5] / 65535;
    nor[i * 3] = -nb[i * 16 + 14] / 127; nor[i * 3 + 1] = nb[i * 16 + 13] / 127; nor[i * 3 + 2] = nb[i * 16 + 12] / 127;
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', tex, 2], ['aGlow', glow, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, size));
  g.setIndex(new THREE.BufferAttribute(s.index.slice(from, from + many), 1)); g.computeBoundingSphere();
  return g;
}
