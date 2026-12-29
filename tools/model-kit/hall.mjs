// The Wing halls' pieces made light for the game (docs/lms/wings.md): from tools/blender/hall.py's full models to one small file
// a piece and two pictures all of them share, drawn by games/lms/hall-models.js with no 3D library.
//
//   PW_MODULES=<folder>/node_modules node tools/model-kit/hall.mjs <folder with the .glb files> src/builds/hall [piece ...]
//   PW_MODULES=<folder>/node_modules node tools/model-kit/hall.mjs --looks <hall.py's textures> src/builds/hall
//
// The folder needs @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp (as for finish.mjs).
//
// <piece>.bin, little-endian: Uint32 "HAL1", corners, far and near mesh's lengths (in indices), length of the words; the words (JSON:
// size, the length of 32767; uv, that of the texture's places; how much of each mesh's end is glass; parts: a moving part's name and
// where it stands); the corners, 20 bytes each: Int16 x, y, z (y up, z away: glTF's turned round), Int16 material, Int16 u, v, Int8
// normal, Int8 part, Uint8 r, g, b, 0; then the near and the far triangles as Uint16.
// colours.webp, relief.webp: squares one above the other: steel, gold, tech, skin, onyx (relief: slope across, up, how smooth);
// colours has after them a light's pattern, the whirl, the tech's windows.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PIECES, moveOf } from '../../games/lms/hall-models.js';

const NM = process.env.PW_MODULES, looks = process.argv[2] === '--looks', [FROM, OUT, ...ONLY] = process.argv.slice(looks ? 3 : 2);
if (!NM || !FROM || !OUT) { console.error('Usage: PW_MODULES=<folder>/node_modules node tools/model-kit/hall.mjs [--looks] <from> <to> [piece ...]'); process.exit(2); }
const need = createRequire(join(NM, 'x.js')), load = (n) => import(pathToFileURL(need.resolve(n)).href), sharp = need('sharp');
mkdirSync(OUT, { recursive: true });
if (looks) {
  const PX = 512, raw = (n) => sharp(readFileSync(join(FROM, `${n}.png`))).removeAlpha().toColourspace('srgb').resize(PX, PX).raw().toBuffer();
  const strip = async (list, name, quality) => { const all = Buffer.concat(list); await sharp(all, { raw: { width: PX, height: PX * list.length, channels: 3 } }).webp({ quality }).toFile(join(OUT, name)); };
  const S = ['steelw', 'goldw', 'tech', 'flesh', 'onyx'];
  await strip(await Promise.all([...S, 'core-e', 'swirl-e', 'tech-e'].map(raw)), 'colours.webp', 84);
  await strip(await Promise.all(S.map(async (n) => { const [a, r] = await Promise.all([raw(`${n}-n`), raw(`${n}-r`)]), o = Buffer.alloc(a.length); for (let i = 0; i < a.length; i += 3) { o[i] = a[i]; o[i + 1] = a[i + 1]; o[i + 2] = 255 - r[i + 1]; } return o; })), 'relief.webp', 88);
  process.exit(0);
}
const [{ NodeIO }, { ALL_EXTENSIONS }, { dequantize, weld }, { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier }] = await Promise.all(['@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'meshoptimizer'].map(load));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const SKIN = new Set(['heart-eye', 'heart-maw', 'heart-abyss', 'work-garden', 'work-ringworld', 'trophy-banner', 'trophy-wreck']);   // their paint is skin or ground, the others' onyx
const material = (n, id) => ({ hull: 0, gold: 1, tech: 2, paint: SKIN.has(id) ? 3 : 4, core: 5, swirl: 6, lilac: 7, teal: 8, rose: 9, ember: id === 'trophy-wreck' ? 10 : 9, lamp: 11 })[n];
const NEAR = { heart: 22000, work: 9000, trophy: 7000 }, FAR = 2600;
for (const id of ONLY.length ? ONLY : PIECES) {
  const d = await io.read(join(FROM, `${id}.glb`)); await d.transform(dequantize(), weld());
  const V = [], tris = [], parts = [{ name: '', at: [0, 0, 0], up: [0, 1, 0], out: [1, 0, 0] }], round = (a) => a.map((v) => +v.toFixed(4)), turned = (x, y, z) => round([x, y, -z]), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  for (const n of d.getRoot().listNodes()) {
    if (!n.getMesh()) continue;
    const M = n.getWorldMatrix(), name = n.getName(), mv = moveOf(id, name); let part = 0;
    if (mv) { const same = mv.world ? parts.findIndex((p) => p.move === mv) : -1; part = same > 0 ? same : parts.push({ name, move: mv, at: turned(M[12], M[13], M[14]), up: turned(...unit([M[4], M[5], M[6]])), out: turned(...unit([M[0], M[1], M[2]])) }) - 1; }
    const flip = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[4] * (M[1] * M[10] - M[2] * M[9]) + M[8] * (M[1] * M[6] - M[2] * M[5]) < 0;
    for (const p of n.getMesh().listPrimitives()) {
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), C = p.getAttribute('COLOR_0'), m = material(p.getMaterial().getName(), id), first = V.length, a = [], b = [], u = [], c = [];
      if (m == null) throw new Error(`${id}: no material ${p.getMaterial().getName()}`);
      for (let i = 0; i < P.getCount(); i++) {
        P.getElement(i, a); N.getElement(i, b); U.getElement(i, u); if (C) C.getElement(i, c); else c.splice(0, 3, 1, 1, 1);
        const q = [0, 1, 2].map((r) => M[r] * a[0] + M[4 + r] * a[1] + M[8 + r] * a[2] + M[12 + r]), s = unit([0, 1, 2].map((r) => M[r] * b[0] + M[4 + r] * b[1] + M[8 + r] * b[2]));
        V.push([q[0], q[1], -q[2], s[0], s[1], -s[2], u[0], u[1], c[0], c[1], c[2], m, part]);
      }
      const I = p.getIndices().getArray(); for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]].map((k) => k + first); tris.push(...(flip ? t.reverse() : t)); }
      // a place on the picture near 0, so that its numbers stay small
      const lo = [0, 1].map((k) => Math.floor(V.slice(first).reduce((x, v) => Math.min(x, v[6 + k]), 1e9))); for (let i = first; i < V.length; i++) { V[i][6] -= lo[0]; V[i][7] -= lo[1]; }
    }
  }
  if (parts.length > 16) throw new Error(`${id}: ${parts.length} parts, more than 16`);
  if (id === 'heart-eye') for (const v of V) for (const k of [0, 3]) [v[k], v[k + 2]] = [-v[k] * 0.45 + v[k + 2] * 0.893, -v[k] * 0.893 - v[k + 2] * 0.45];   // it looks at you
  // the middle of what stands still at 0, as built; the longest reach 1
  const size = V.reduce((x, v) => Math.max(x, Math.hypot(v[0], v[1], v[2])), 0); for (const v of V) for (let k = 0; k < 3; k++) v[k] /= size; for (const p of parts) p.at = round(p.at.map((x) => x / size));
  const pos = new Float32Array(V.flatMap((v) => v.slice(0, 3))), attrs = new Float32Array(V.flatMap((v) => v.slice(3, 11)));
  const full = Uint32Array.from(tris), thin = (from, n, err, flags) => (from.length <= n * 3 ? from : MeshoptSimplifier.simplifyWithAttributes(from, pos, 3, attrs, 8, [0.25, 0.25, 0.25, 0.004, 0.004, 0.1, 0.1, 0.1], null, n * 3, err, flags)[0]);
  const most = id === 'heart-clock' ? 44000 : NEAR[id.split('-')[0]]; let near = thin(full, most, 0.004, []); if (near.length > most * 3.3) near = thin(near, most, 0.012, ['Permissive']); if (near.length > most * 4) near = thin(near, most, 0.012, ['Permissive', 'Prune']);   // small pieces (a gear's teeth) go last
  const far = thin(near, FAR, id === 'work-garden' ? 0.05 : 0.2, ['Permissive', 'Prune']);
  const last = (l) => { const o = [], g = []; for (let i = 0; i < l.length; i += 3) (V[l[i]][11] === 7 ? g : o).push(l[i], l[i + 1], l[i + 2]); return [[...o, ...g], g.length]; }, [a, ag] = last(near), [b, bg] = last(far);
  const map = new Map(), order = []; for (const l of [a, b]) for (const i of l) if (!map.has(i)) { map.set(i, order.length); order.push(i); }
  if (order.length > 65535) throw new Error(`${id}: ${order.length} corners, more than 65535`);
  const uv = order.reduce((x, i) => Math.max(x, Math.abs(V[i][6]), Math.abs(V[i][7])), 0.001), q = (v, m) => Math.max(-m, Math.min(m, Math.round(v * m)));
  let words = JSON.stringify({ size: 1, uv: +uv.toFixed(5), nearGlass: ag, farGlass: bg, parts: parts.map(({ move, ...p }) => p) }); while (Buffer.byteLength(words) % 4) words += ' ';
  const head = Buffer.from(words), buf = Buffer.alloc(20 + head.length + order.length * 20 + (a.length + b.length) * 2); let at = 20 + head.length;
  buf.write('HAL1', 0, 'latin1'); [order.length, b.length, a.length, head.length].forEach((v, i) => buf.writeUInt32LE(v, 4 + i * 4)); head.copy(buf, 20);
  for (const i of order) {
    const v = V[i]; for (let k = 0; k < 3; k++) buf.writeInt16LE(q(v[k], 32767), at + k * 2); buf.writeInt16LE(v[11], at + 6); for (let k = 0; k < 2; k++) buf.writeInt16LE(q(v[6 + k] / uv, 32767), at + 8 + k * 2);
    for (let k = 0; k < 3; k++) { buf.writeInt8(q(v[3 + k], 127), at + 12 + k); buf.writeUInt8(Math.max(0, Math.min(255, Math.round(v[8 + k] * 255))), at + 16 + k); } buf.writeInt8(v[12], at + 15); at += 20;
  }
  for (const i of [...a, ...b]) { buf.writeUInt16LE(map.get(i), at); at += 2; }
  writeFileSync(join(OUT, `${id}.bin`), buf); console.log(id, `${full.length / 3} triangles → ${a.length / 3}, ${b.length / 3}, ${order.length} corners, ${parts.length - 1} moving, ${Math.round(buf.length / 1024)} KB, ${size.toFixed(2)} wide`);
}
