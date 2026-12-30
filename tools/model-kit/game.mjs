// A ship made light for Last Man Standing's map (docs/lms/model-ships.md): two files, drawn by games/lms/ship-art.js
// with no 3D library.
//   <id>.bin    the mesh, three times: near, middle, far (the same corners, fewer and fewer triangles)
//   <id>.webp   its texture
//   <id>-relief.webp   a beast's, or a building's with a light copy of its own (entry's map): its fine relief (its normal map: r across, g up) and its shine (b), as wide as the texture
//
//   PW_MODULES=<folder>/node_modules node tools/model-kit/game.mjs <out folder> <texture px> <ship id> [<ship id> ...]
//   e.g. … game.mjs src/ships/game 1024 rift-anchor-0 rift-anchor-1 rift-anchor-2 rift-anchor-3      a building's levels (levels in its entry): a mesh each, one picture
//        … game.mjs src/ships/game 1024 mothership gravity-mothership dice-mothership alien-mothership
//        … game.mjs src/ships/game 512 flag-shift alien-shift …   under 1024 px: a flagship, with lighter meshes
//        … game.mjs src/ships/game 256 dart alien-dart …         under 512 px: a fleet's ship, lighter still
//        … game.mjs src/ships/game 512 station turret …         a building (src/builds/builds.js) with a finer near mesh
//        … game.mjs src/ships/game 1024 kraken whale …         a beast (src/beasts/beasts.js), finished with --maps
//
//        … game.mjs --high src/ships/game-high 1024 dart flag-shift …   the finer ones for the 3D fight's the Details slider
//                                                       (docs/lms/battles.md): for flagships and fleets' ships
//
// The folder needs @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp (as for finish.mjs).
//
// The mesh file, little-endian: Uint32 "SHP1", corners, then the three triangle lists' lengths (in indices); a corner is
// 16 bytes: Int16 x, y, z (nose +x, up +y, right-hand side +z; 32767 = half the ship's longest side), Int16 1 on an
// engine's glow, else 0, Uint16 u, v,
// Int8 normal x, y, z, 0; then the lists as Uint16, near first.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SHIPS } from '../../src/ships/ships.js';
import { BUILDS } from '../../src/builds/builds.js';
import { BEASTS } from '../../src/beasts/beasts.js';

const HIGH = process.argv.includes('--high'), NM = process.env.PW_MODULES, [OUT, PX, ...IDS] = process.argv.slice(2).filter((a) => a !== '--high'), REPO = fileURLToPath(new URL('../../', import.meta.url));
if (!NM || !(Number(PX) >= 64) || !IDS.length) { console.error('Usage: PW_MODULES=<folder>/node_modules node tools/model-kit/game.mjs <out folder> <texture px> <ship id> ...'); process.exit(2); }
const need = createRequire(join(NM, 'x.js')), load = (n) => import(pathToFileURL(need.resolve(n)).href);
const [{ NodeIO }, { ALL_EXTENSIONS }, { dequantize, flatten, weld }, { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier }] =
  await Promise.all(['@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'meshoptimizer'].map(load));
const sharp = need('sharp');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const SMALL = Number(PX) < 1024;   // a flagship, never large on screen: lighter, and its near mesh may cross seams too
const SHIP_LODS = HIGH ? [14000, 5000, 1400] : Number(PX) < 512 ? [2400, 700, 220] : SMALL ? [6000, 2400, 600] : [16000, 5000, 1200];   // triangles: near, middle, far (near, a mesh of many loose parts keeps more)

const BUILD_LODS = [10000, 4000, 1000];   // a building stands still and is looked at close up: finer
const MAP_LODS = [14000, 5000, 1400];   // a building with a light copy of its own (entry's map): near is that copy as it is
const BEAST_LODS = [20000, 6000, 1500];   // a beast bends: enough corners along its arms
mkdirSync(OUT, { recursive: true });
for (const id of IDS) {
  const [, whole, level] = id.match(/^(.+)-(\d)$/) ?? [], leave = BUILDS[whole]?.levels?.[level], home = leave ? whole : id;   // one level of a building: some of its parts, the picture of all
  const S = SHIPS[home] ?? BUILDS[home] ?? BEASTS[home], tall = !SHIPS[home], beast = Object.hasOwn(BEASTS, id), own = tall && !!S?.map, LODS = own ? MAP_LODS : beast ? BEAST_LODS : tall && SMALL ? BUILD_LODS : SHIP_LODS; if (!S) throw new Error(`no ship, building or beast ${id}`);
  const d = await io.read(join(REPO, beast ? 'src/beasts/models' : tall ? 'src/builds/models' : 'src/ships/models', home, S.map ?? S.model));
  await d.transform(dequantize(), flatten());
  if (leave) for (const n of d.getRoot().listNodes()) if (leave.some((x) => n.getName().startsWith(x))) n.dispose();
  weld()(d);
  const parts = [], places = [];   // a shape may stand in many places (tools/blender): each is put there on its own
  for (const n of d.getRoot().listNodes()) for (const p of n.getMesh()?.listPrimitives() ?? []) { parts.push(p); places.push(n.getWorldMatrix()); }
  const count = parts.reduce((t, p) => t + p.getAttribute('POSITION').getCount(), 0), glow = new Uint8Array(count);
  const P = new Float32Array(count * 3), N = new Float32Array(count * 3), U = new Float32Array(count * 2), all = []; let first = 0;
  for (const [k, p] of parts.entries()) {   // the engines' glowing discs (finish.mjs) have a texture of their own: here only a mark
    const M = places[k], put = (from, to, w) => { for (let i = 0; i < from.length; i += 3) { const v = [0, 1, 2].map((r) => M[r] * from[i] + M[4 + r] * from[i + 1] + M[8 + r] * from[i + 2] + w * M[12 + r]), l = w ? 1 : Math.hypot(...v) || 1; for (let r = 0; r < 3; r++) to[first * 3 + i + r] = v[r] / l; } };
    put(p.getAttribute('POSITION').getArray(), P, 1); put(p.getAttribute('NORMAL').getArray(), N, 0); U.set(p.getAttribute('TEXCOORD_0').getArray(), first * 2);
    const n = p.getAttribute('POSITION').getCount(); if (p.getMaterial()?.getName() === 'engine-glow') glow.fill(1, first, first + n);
    for (const i of p.getIndices().getArray()) all.push(first + i);
    first += n;
  }
  // the nose to +x, then the middle to 0 and the longest side to 1
  const a = (S.turn ?? Math.PI / 2) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i += 3) for (const [from, to] of [[P, pos], [N, nor]]) { to[i] = from[i] * c + from[i + 2] * s; to[i + 1] = from[i + 1]; to[i + 2] = -from[i] * s + from[i + 2] * c; }
  if (S.map && !tall) {   // a ship built by code (tools/blender) has its fire in its picture: what burns orange, teal or blue and looks astern is an engine
    const { data, info } = await sharp(Buffer.from(parts[0].getMaterial().getEmissiveTexture().getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < count; i++) { const at = (Math.min(info.height - 1, U[i * 2 + 1] * info.height | 0) * info.width + Math.min(info.width - 1, U[i * 2] * info.width | 0)) * 3; if (nor[i * 3] < -0.5 && (data[at] > 150 && data[at] > data[at + 2] * 1.6 || data[at + 1] > 130 && data[at + 1] > data[at] * 2)) glow[i] = 1; }
  }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
  const half = Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 2, mid = lo.map((v, i) => (v + hi[i]) / 2);
  const high = (hi[1] - lo[1]) / 2 > half * 0.7;   // a ship on legs (reef-mothership)
  let far = 0; if (tall || high) for (let i = 0; i < pos.length; i += 3) far = Math.max(far, Math.hypot(pos[i] - mid[0], pos[i + 1] - mid[1], pos[i + 2] - mid[2]));
  const unit = Math.max(half, far / 1.1);   // a building or a high ship leans out of its square with its corners: they count too
  for (let i = 0; i < pos.length; i++) pos[i] = (pos[i] - (lo[i % 3] + hi[i % 3]) / 2) / unit;
  const attrs = new Float32Array(count * 5); for (let i = 0; i < count; i++) { attrs.set(nor.subarray(i * 3, i * 3 + 3), i * 5); attrs[i * 5 + 3] = U[i * 2]; attrs[i * 5 + 4] = U[i * 2 + 1]; }
  let idx = Uint32Array.from(all); const full = idx.length / 3, lists = [], errs = [];
  for (const [i, n] of LODS.entries()) {
    let [o, e] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attrs, 5, [0.3, 0.3, 0.3, 0.8, 0.8], null, Math.min(n * 3, idx.length), (own ? [0, 0.03, 0.12] : Number(PX) < 512 ? [0.12, 0.2, 0.4] : [SMALL && !tall ? 0.045 : 0.02, 0.06, 0.2])[i], i || (SMALL && !tall) ? ['Permissive', 'Prune'] : []);   // near: never across a seam of the texture, which smears it
    if (!i && HIGH && o.length > 18000 * 3) [o, e] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attrs, 5, [0.3, 0.3, 0.3, 1.5, 1.5], null, 14000 * 3, 0.03, ['Permissive', 'Prune']);
    else if (!i && (beast || !SMALL ? o.length > 40000 * 3 : tall && o.length > 24000 * 3)) [o, e] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attrs, 5, [0.3, 0.3, 0.3, 1.5, 1.5], null, (beast || !SMALL ? 38000 : 16000) * 3, 0.03, ['Permissive']);   // too many small patches of texture for that: across them, but carefully
    idx = o; lists.push(o); errs.push(e.toFixed(3));
  }
  // only the corners still in use, in the order they are drawn
  const map = new Map(), order = []; for (const l of lists) for (const i of l) if (!map.has(i)) { map.set(i, order.length); order.push(i); }
  if (order.length > 65535) throw new Error(`${id}: ${order.length} corners, more than 65535`);
  const buf = Buffer.alloc(20 + order.length * 16 + lists.reduce((t, l) => t + l.length * 2, 0)); let at = 0;
  buf.write('SHP1', 0, 'latin1'); buf.writeUInt32LE(order.length, 4); lists.forEach((l, i) => buf.writeUInt32LE(l.length, 8 + i * 4)); at = 20;
  const q = (v, m) => Math.max(-m, Math.min(m, Math.round(v * m)));
  for (const i of order) {
    for (let j = 0; j < 3; j++) buf.writeInt16LE(q(pos[i * 3 + j], 32767), at + j * 2);
    buf.writeInt16LE(glow[i], at + 6);
    for (let j = 0; j < 2; j++) buf.writeUInt16LE(Math.round(Math.max(0, Math.min(1, U[i * 2 + j])) * 65535), at + 8 + j * 2);
    for (let j = 0; j < 3; j++) buf.writeInt8(q(nor[i * 3 + j], 127), at + 12 + j);
    at += 16;
  }
  for (const l of lists) for (const i of l) { buf.writeUInt16LE(map.get(i), at); at += 2; }
  writeFileSync(join(OUT, `${id}.bin`), buf);
  const skin = parts.find((p) => p.getMaterial()?.getName() !== 'engine-glow').getMaterial(), tex = skin.getBaseColorTexture();
  if (beast || own) {
    const px = Number(PX), raw = async (t) => (t ? sharp(Buffer.from(t.getImage())).removeAlpha().resize(px, px).raw().toBuffer() : null), [N3, MR, E] = await Promise.all([raw(skin.getNormalTexture()), raw(skin.getMetallicRoughnessTexture()), raw(skin.getEmissiveTexture())]);
    if (!N3 || !MR) throw new Error(`${id} has no relief: finish it with --maps`);
    const o = Buffer.alloc(px * px * (E ? 4 : 3)); for (let i = 0, j = 0; i < MR.length; i += 3, j += E ? 4 : 3) { o[j] = N3[i]; o[j + 1] = N3[i + 1]; o[j + 2] = Math.max(0, 255 - MR[i + 1]) * (0.5 + 0.5 * MR[i + 2] / 255); if (E) o[j + 3] = 255 - Math.min(255, Math.max(E[i], E[i + 1], E[i + 2]) * (S.map ? 2 : 1)) / 2; }   // finish.mjs --ember: what shines by itself
    await sharp(o, { raw: { width: px, height: px, channels: E ? 4 : 3 } }).webp({ quality: 85 }).toFile(join(OUT, `${home}-relief.webp`));
  }
  await sharp(Buffer.from(tex.getImage())).resize(Number(PX), Number(PX)).webp({ quality: 82 }).toFile(join(OUT, `${home}.webp`));
  console.log(id, `${full} triangles → ${lists.map((l) => l.length / 3).join(', ')} (off by ${errs.join(', ')}), ${order.length} corners, ${Math.round(buf.length / 1024)} KB + texture ${Math.round(statSync(join(OUT, `${home}.webp`)).size / 1024)} KB`);
}
