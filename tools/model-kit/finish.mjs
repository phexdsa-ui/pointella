// From a generated model to the files the repo wants (docs/model-kit.md):
//
//   node tools/model-kit/finish.mjs --modules <node_modules> <raw.glb> <out folder>/<id> [--kind ship|front|round]
//        [--gain auto|1.4] [--engines "x,y;x,y" --r 0.03] [--cut "x < -0.1 && y < -0.05"] [--white] [--ember 0.62,34] [--violet 1.1,1.2] [--crimson] [--skin '{"mean":0.25}'] [--turn "[x, z, -y]"] [--mirror -0.03] [--press -0.055] [--maps] [--flip] [--picture source.png]
//        [--tip 60]
//
// Stands the model up (geometry.mjs), keeps only its colour, brightens it, compresses it: <id>.glb, and the same mesh
// at about 20 000 faces for the highlights: <id>-low.glb. Prints what it found and writes it to <id>.kit.json (not for
// the repo). Look at the result with look.mjs before it goes in.
//   --kind     ship (default): a long hull with a left and a right. front: stands, with a left and a right. round: stands.
//   --gain     how much brighter; auto brings the texture's mean to the light of the ones Phex has seen, 1 to 1.7
//   --engines  middles of the engine nozzles seen from behind, --r their radius (look.mjs draws the back with a grid):
//              a glowing disc goes on the floor of each; a third number is that one's own radius
//   --cut      faces whose middle this is true for go (x across, y up, z to the front, in the placed model)
//   --white    bright grey becomes neutral, so the team colour (which takes bright, bluish spots) leaves it alone
//   --ember    a black hull with red light in its gaps: the hull that much of its light, the red lifted to a glow; with --white pale bone stays pale
//              (instead of --gain); after the comma how red it must be to glow, 34 unless said (a picture whose light spills: 100)
//   --violet   dark steel with violet light in its seams: how much light the hull keeps, its contrast, then if needed how strong a violet
//              glows (0.28), how much redder than green (4), from what brightness white glows too (0: never); see geometry.mjs
//   --crimson  red armour, black paint, bare steel: the red and the steel of every ship brought to the same light (geometry.mjs)
//   --skin     dark pewter with a violet and teal sheen and aqua lights, its settings as JSON (skin.mjs); parts of the ship can be
//              named by place (x across, y up, z to the front): "keep" their own colours, "pearl", a "spot" or "seams" that shine
//   --turn     a turn this program did not find: the new x, y, z of a point, an expression
//   --bend     the same for the points only: a crooked tail straightened
//   --mirror   only the side x above this is kept, and doubled: for a model that came out lopsided
//   --press    legs or a tail the generator made up: pressed flat to this height (and, after a comma, this far back), so no hole as with --cut
//   --maps     keeps the metal and the relief Sogni makes too (bigger file, real depth; the metal at half the size, it is the heaviest and shows least); with --ember or --violet the light shines
//   --texture, --faces  no more than this, 2048 and 300000 (a model of the high pipeline comes with 4096 and 700000)
//   --tip      leans it back by so many degrees at the end: its front looks up (a mouth, an eye seen from above)
//   --flip     turned round: the nose was at the far end
// <node_modules>, outside the repo: npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { crimson, cross, double, ember, endsOf, frameOf, nozzleFloor, place, press, unit, violet } from './geometry.mjs';
import { pewter, pewterMetal, placeMap } from './skin.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args.splice(i, 2)[1] : d; }, flag = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 && !!args.splice(i, 1); };
const NM = opt('modules'), KIND = opt('kind', 'ship'), GAIN = opt('gain', 'auto'), ENGINES = opt('engines', ''), R = +opt('r', 0.03), CUT = opt('cut', ''), PICTURE = opt('picture'), TEXTURE = +opt('texture', 2048), FACES = +opt('faces', 300000), [EMBER, RED] = opt('ember', '0').split(',').map(Number), [VIOLET, ...HOW] = opt('violet', '0').split(',').map(Number), PRESS = opt('press', ''), SKIN = opt('skin'), TURN = opt('turn'), BEND = opt('bend'), MIRROR = opt('mirror'), WHITE = flag('white'), MAPS = flag('maps'), FLIP = flag('flip'), CRIMSON = flag('crimson');
const TIP = +opt('tip', 0) * Math.PI / 180;
const [RAW, OUT] = args;
if (!NM || !RAW || !OUT || !['ship', 'front', 'round'].includes(KIND)) { console.error('usage: node tools/model-kit/finish.mjs --modules <node_modules> <raw.glb> <out folder>/<id> [--kind ship|front|round] ... (see the top of this file)'); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(join(NM, 'x.js')).resolve(name))); return name === 'sharp' ? x.default : x; };
const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { prune, dedup, weld, simplify, meshopt, flatten, join: joinMeshes } = await load('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await load('meshoptimizer'), sharp = await load('sharp');
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const ID = basename(OUT), said = { id: ID, kind: KIND };
const d = await io.read(RAW); await d.transform(flatten(), joinMeshes());
const prims = d.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
const points = () => { const out = []; const v = []; for (const p of prims) { const A = p.getAttribute('POSITION'); for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); out.push(v[0], v[1], v[2]); } } return Float64Array.from(out); };
function faces() {
  const out = [], a = [], b = [], c = [];
  for (const p of prims) { const A = p.getAttribute('POSITION'), I = p.getIndices().getArray();
    for (let i = 0; i < I.length; i += 3) { A.getElement(I[i], a); A.getElement(I[i + 1], b); A.getElement(I[i + 2], c); const n = cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])), l = Math.hypot(...n); if (l > 0) out.push([...unit(n), l]); } }
  return out;
}

// 1. stand it up
const F = frameOf(points(), KIND === 'ship' ? [] : faces(), KIND);
if (FLIP) { F.l = F.l.map((v) => -v); F.n = F.n.map((v) => -v); }
said.mirrorError = F.error && +F.error.toFixed(4); said.pitch = F.pitch; said.notes = F.notes;
if (TIP) { const c = Math.cos(TIP), s = Math.sin(TIP), u = F.u, l = F.l; /* front (l) towards up (u) */ F.u = u.map((v, i) => v * c + l[i] * s); F.l = l.map((v, i) => v * c - u[i] * s); }
if (F.error > 0.015) said.notes.push('left and right do not match well: check that it stands straight');
const still = { ...F, c: [0, 0, 0] };
for (const p of prims) {
  for (const s of ['POSITION', 'NORMAL']) { const A = p.getAttribute(s), v = []; if (A) for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); A.setElement(i, place(s === 'POSITION' ? F : still, v)); } }
  p.setAttribute('TANGENT', null);
}

for (const [how, kinds] of [[TURN, ['POSITION', 'NORMAL']], [BEND, ['POSITION']]]) if (how) {
  const to = new Function('x', 'y', 'z', `return (${how})`), v = [];
  for (const p of prims) for (const k of kinds) { const A = p.getAttribute(k); if (A) for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); A.setElement(i, to(...v)); } }
}
if (MIRROR) for (const p of prims) {
  const kinds = p.listSemantics(), r = double(Object.fromEntries(kinds.map((k) => [k, p.getAttribute(k).getArray()])), p.getIndices().getArray(), +MIRROR);
  for (const k of kinds) p.getAttribute(k).setArray(r.at[k]); p.getIndices().setArray(r.I);
}

// 2. what the generator made up goes
if (CUT) {
  const goes = new Function('x', 'y', 'z', `return (${CUT})`); let gone = 0;
  for (const p of prims) { const I = p.getIndices(), a = I.getArray(), A = p.getAttribute('POSITION'), v = [], keep = [];
    for (let i = 0; i < a.length; i += 3) { const m = [0, 0, 0]; for (let k = 0; k < 3; k++) { A.getElement(a[i + k], v); for (let j = 0; j < 3; j++) m[j] += v[j] / 3; } if (goes(...m)) gone++; else keep.push(a[i], a[i + 1], a[i + 2]); }
    I.setArray(new Uint32Array(keep)); }
  said.cutFaces = gone;
}
if (PRESS) { const [y, z] = PRESS.split(',').map((v) => (v === '' ? undefined : +v)); said.pressed = 0;
  for (const p of prims) { const A = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), a = A.getArray(), n = N?.getArray(); said.pressed += press(a, n, y, z); A.setArray(a); if (N) N.setArray(n); } }
const P = points(); if (KIND === 'ship') said.ends = endsOf(P);

if (SKIN) for (const m of d.getRoot().listMaterials()) {
  const how = JSON.parse(SKIN), t = m.getBaseColorTexture(), shine = m.getMetallicRoughnessTexture(); if (!t) continue;
  const repaint = async (x, paint) => { const { data, info } = await sharp(x.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }); paint(data, info); x.setImage(new Uint8Array(await sharp(data, { raw: info }).png({ compressionLevel: 1 }).toBuffer())).setMimeType('image/png'); };
  const map = placeMap(prims.filter((p) => p.getMaterial() === m).map((p) => ({ P: p.getAttribute('POSITION').getArray(), U: p.getAttribute('TEXCOORD_0').getArray(), I: p.getIndices().getArray() })), how);
  await repaint(t, (c, { width, height }) => { said.skin = pewter(c, width, height, map, how); }); if (shine) await repaint(shine, pewterMetal);
}

// 3. only the colour, brighter; with --maps the relief and the metal too
for (const m of d.getRoot().listMaterials()) {
  m.setOcclusionTexture(null).setEmissiveTexture(null);
  if (!MAPS) m.setNormalTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.9);
  else for (const [x, size] of [[m.getNormalTexture(), TEXTURE], [m.getMetallicRoughnessTexture(), TEXTURE / 2]]) if (x) x.setImage(new Uint8Array(await sharp(x.getImage()).removeAlpha().resize(size, size, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer())).setMimeType('image/jpeg');
  const t = m.getBaseColorTexture(); if (!t) continue;
  const flat = sharp(await sharp(t.getImage()).removeAlpha().resize(TEXTURE, TEXTURE, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 1 }).toBuffer()), px = await flat.clone().raw().toBuffer(); let sum = 0, n = 0;
  for (let i = 0; i < px.length; i += 3) { const l = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; if (l > 4) { sum += l; n++; } } // the unused black between the parts does not count
  const light = sum / n, gain = EMBER || VIOLET || CRIMSON || SKIN ? 1 : GAIN === 'auto' ? Math.max(1, Math.min(1.7, 92 / light)) : +GAIN; said.light = Math.round(light); said.gain = +gain.toFixed(2);
  const q = await flat.linear(gain, 0).raw().toBuffer({ resolveWithObject: true }), c = q.data;
  if (VIOLET) { const [contrast, from, lean, white] = HOW, glow = new Uint8Array(c.length); said.glowing = +violet(c, VIOLET, { contrast, from, lean, white, glow }).toFixed(3);
    if (MAPS) m.setEmissiveTexture(d.createTexture('violet').setImage(new Uint8Array(await sharp(glow, { raw: q.info }).resize(1024).jpeg({ quality: 85 }).toBuffer())).setMimeType('image/jpeg')).setEmissiveFactor([1, 1, 1]); }
  if (EMBER) { const glow = new Uint8Array(c.length); said.glowing = +ember(c, EMBER, { from: RED, bone: WHITE, glow }).toFixed(3);
    if (MAPS) m.setEmissiveTexture(d.createTexture('ember').setImage(new Uint8Array(await sharp(glow, { raw: q.info }).resize(1024).jpeg({ quality: 85 }).toBuffer())).setMimeType('image/jpeg')).setEmissiveFactor([0.6, 0.6, 0.6]); }
  if (CRIMSON) { const did = crimson(c); said.red = +did.red.toFixed(2); said.steel = +did.steel.toFixed(2); }
  if (WHITE) for (let i = 0; i < c.length; i += 3) { const hi = Math.max(c[i], c[i + 1], c[i + 2]), lo = Math.min(c[i], c[i + 1], c[i + 2]); if (hi > 120 && (hi - lo) / hi < 0.3) { c[i] = c[i + 1]; c[i + 2] = Math.min(c[i + 2], c[i + 1]); } }
  t.setImage(new Uint8Array(await sharp(c, { raw: q.info }).jpeg({ quality: MAPS ? 90 : 80 }).toBuffer())).setMimeType('image/jpeg');
}

// 4. a glowing disc on the floor of each engine nozzle (the picture shows the ship from the front, so they are dark)
if (ENGINES) {
  const at = ENGINES.split(';').map((s) => s.split(',').map(Number)), z = at.map(([x, y, own = R]) => nozzleFloor(P, x, y, own)); said.engines = at.map((e, i) => [...e, z[i] && +z[i].toFixed(3)]);
  const lost = z.findIndex((v) => v == null); if (lost >= 0) { console.error(`no part of the model at engine ${at[lost]}: read its middle off the back view (look.mjs)`); process.exit(1); }
  const glow = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><radialGradient id="a"><stop offset="0" stop-color="#d8fffb"/><stop offset=".45" stop-color="#6ff5ec"/><stop offset=".85" stop-color="#2fd6cf"/><stop offset="1" stop-color="#0d5a5c"/></radialGradient><rect width="64" height="64" fill="url(#a)"/></svg>')).jpeg({ quality: 90 }).toBuffer();
  const root = d.getRoot(), buf = root.listBuffers()[0], K = 40, pos = [], nor = [], uv = [], idx = [];
  at.forEach(([x, y, r = R], c) => { const o = pos.length / 3; pos.push(x, y, z[c]); nor.push(0, 0, -1); uv.push(0.5, 0.5);
    for (let i = 0; i < K; i++) { const a = i / K * 2 * Math.PI; pos.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z[c]); nor.push(0, 0, -1); uv.push(0.5 + 0.49 * Math.cos(a), 0.5 + 0.49 * Math.sin(a)); idx.push(o, o + 1 + (i + 1) % K, o + 1 + i); } });
  const acc = (type, a) => d.createAccessor().setType(type).setArray(a).setBuffer(buf);
  const mat = d.createMaterial('engine-glow').setMetallicFactor(0).setRoughnessFactor(0.9).setBaseColorTexture(d.createTexture('glow').setImage(new Uint8Array(glow)).setMimeType('image/jpeg'));
  root.listMeshes()[0].addPrimitive(d.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array(idx))).setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', new Float32Array(nor))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(uv))));
}

// 5. the two files
const count = () => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
fs.mkdirSync(dirname(OUT), { recursive: true });
await d.transform(prune(), dedup(), weld(), ...(count() > FACES * 1.05 ? [simplify({ simplifier: MeshoptSimplifier, ratio: FACES / count(), error: 0.001 })] : []), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); said.faces = count();
await io.write(`${OUT}.glb`, d); said.mb = +(fs.statSync(`${OUT}.glb`).size / 1e6).toFixed(2);
for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { if (p.getMaterial()?.getName() === 'engine-glow') { m.removePrimitive(p); continue; } p.setMaterial(null); for (const s of p.listSemantics()) if (s !== 'POSITION') p.setAttribute(s, null); }
await d.transform(prune(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, 20000 / count()), error: 0.02 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); said.lowFaces = count();
await io.write(`${OUT}-low.glb`, d);
if (PICTURE) { fs.mkdirSync(join(dirname(OUT), 'source'), { recursive: true }); await sharp(PICTURE).flatten({ background: '#fff' }).jpeg({ quality: 90 }).toFile(join(dirname(OUT), 'source/picture.jpg')); }
fs.writeFileSync(`${OUT}.kit.json`, JSON.stringify(said, null, 1)); console.log(JSON.stringify(said, null, 1));
