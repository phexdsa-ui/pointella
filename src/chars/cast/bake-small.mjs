// Small models of the rigged characters, for places with many people at once (docs/characters.md, "Small models"):
//   node src/chars/cast/bake-small.mjs --modules <node_modules> [id ...] [id:look ...]        no id: everyone in SMALL and SMALL_TOO, and each look with `small` (rigged.js)
// A look needs PW_MODULES=<folder>/node_modules too (playwright and three 0.170), as for tests/run-all.mjs: a browser puts its clothes on.
// Takes models/<id>/<id>-tex.glb and writes models/<id>/<id>-small.glb: the same shape and place with about 12000 triangles and a
// picture of 1024 pixels, a tenth of the download. The large models' pictures lie in thousands of scraps, which fewer triangles would
// smear, so the small one gets a picture of its own, coloured from the large one's surface. No bones in it: buildTextured ties it to the skeleton like the large one.
// <node_modules>, outside the repo: npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { RIGGED, SMALL, SMALL_TOO } from './rigged.js';

const FACES = 12000, WORN = 11000 /* with clothes */, PIXELS = 1024, APART = 0.06 /* a cloth's two sides are drawn apart by so much each (a person is 10 tall): in big triangles one would come through the other */, REPO = fileURLToPath(new URL('../../../', import.meta.url));
const args = process.argv.slice(2), m = args.indexOf('--modules'), NM = m < 0 ? null : args.splice(m, 2)[1];
if (!NM) { console.error('usage: node src/chars/cast/bake-small.mjs --modules <node_modules> [id ...]'); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(join(NM, 'x.js')).resolve(name))); return name === 'sharp' ? x.default : x; };
const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions'), { dequantize, meshopt, prune } = await load('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await load('meshoptimizer'), sharp = await load('sharp');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

// A look with clothes (`<id>:<look>`): body, coat, hair put on by buildTextured itself in a headless browser, and brought back as one piece. What swings on
// bones of its own there hangs on the body's here: hair on the head and the chest, a cape on the back, a coat below the hips on the legs, soft from one to the other.
async function dressed(id, look) {
  const PW = process.env.PW_MODULES; if (!PW) throw new Error('a look needs PW_MODULES=<folder>/node_modules with playwright and three');
  const { chromium } = createRequire(join(PW, 'x.js'))('playwright'), types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
  const page = '<script type="importmap">{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script>';
  const server = createServer((q, a) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/repo/tests/x.html') return a.writeHead(200, { 'content-type': 'text/html' }).end(page); const file = normalize(u.startsWith('/nm/') ? join(PW, u.slice(4)) : join(REPO, u.slice(6))); if (!fs.existsSync(file)) return a.writeHead(404).end(); a.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); fs.createReadStream(file).pipe(a); });
  await new Promise((f) => server.listen(0, '127.0.0.1', f)); const b = await chromium.launch(), p = await b.newPage(), bytes = [];
  try {
    await p.exposeFunction('take', (t) => { bytes.push(Buffer.from(t, 'base64')); }); await p.goto(`http://127.0.0.1:${server.address().port}/repo/tests/x.html`);
    const about = await p.evaluate(async ([id, look]) => {
      const THREE = await import('three'), { buildTextured } = await import('/repo/src/chars/cast/build-textured.js'), { createActor, poseAt } = await import('/repo/src/chars/moves/play.js'), { loadMore } = await import('/repo/src/chars/moves/load-more.js'), c = await buildTextured(new THREE.Scene(), id, { look, plain: true });
      const send = async (x) => { const u = new Uint8Array(x.buffer, x.byteOffset, x.byteLength), M = 3 << 20; for (let i = 0; i < u.length; i += M) { let t = ''; const part = u.subarray(i, i + M); for (let k = 0; k < part.length; k += 8192) t += String.fromCharCode(...part.subarray(k, k + 8192)); await window.take(btoa(t)); } return u.length; };
      c.mesh.parent.updateMatrixWorld(true); const bones = c.mesh.skeleton.bones.map((x) => x.name), own = bones.filter((x) => !/_\d+_\d+$/.test(x)), no = (x) => own.indexOf(x), at = (x) => new THREE.Vector3().setFromMatrixPosition(c.mesh.skeleton.bones[bones.indexOf(x)].matrixWorld);
      const hip = at('L_Thigh').y, knee = at('L_Calf').y, foot = at('L_Foot').y, chest = at('Spine02').y, chin = at('Head').y, wide = Math.abs(at('L_Thigh').x), soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      // what holds a swinging piece here, by where it is at rest
      const hold = (kind, v) => {
        if (kind === 'hair' || kind === 'ponytail') { const k = soft(chin, chest, v.y); return [[no('Head'), 1 - k], [no('Spine02'), k]]; }
        if (kind === 'cape') { const k = soft(chest, hip, v.y); return [[no('Spine02'), 1 - k], [no('Hip'), k]]; }
        const leg = 0.8 * soft(hip + 0.3, (hip + knee) / 2, v.y), calf = leg * 0.6 * soft(knee + 0.4, (knee + foot) / 2, v.y), left = soft(-wide, wide, v.x), up = soft(hip, chest, v.y);
        return leg > 0 ? [[no('Hip'), 1 - leg], [no('L_Thigh'), (leg - calf) * left], [no('R_Thigh'), (leg - calf) * (1 - left)], [no(left > 0.5 ? 'L_Calf' : 'R_Calf'), calf]] : [[no('Hip'), 1 - up], [no('Spine02'), up]];
      };
      const parts = [];
      // the cloth as it hangs on someone who stands still, not as it was modelled: three seconds of standing, then taken back into the pose of the model by the bones that hold it here
      await loadMore(); const actor = createActor(c), still = poseAt('calm', 0); still.hip[0] = still.hip[2] = 0; for (let i = 0; i < 180; i++) { actor.apply(still, {}); c.update({ dt: 1 / 60, move: 'calm' }); }
      const sk = c.mesh.skeleton, now = sk.bones.map((b, i) => b.matrixWorld.clone().multiply(sk.boneInverses[i])), bind = c.mesh.bindMatrix, mix = (list) => { const M = new THREE.Matrix4(); M.elements.fill(0); for (const [b, w] of list) if (w) now[b].elements.forEach((e, i) => { M.elements[i] += e * w; }); return M.multiply(bind); };
      const all4 = (G, i) => [0, 1, 2, 3].map((k) => [G.attributes.skinIndex.getComponent(i, k), G.attributes.skinWeight.getComponent(i, k)]), full = own.map((x) => bones.indexOf(x)), turn3 = new THREE.Matrix3();
      for (const m of [c.model, ...c.worn.meshes]) {
        const G = m.geometry, n = G.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), v = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), worn = m !== c.model;
        for (let i = 0; i < n; i++) {
          v.fromBufferAttribute(G.attributes.normal, i).applyMatrix3(turn).normalize().toArray(N, i * 3); v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(P, i * 3); U[i * 2] = G.attributes.uv.getX(i); U[i * 2 + 1] = G.attributes.uv.getY(i);
          const all = new Map(), add = (b, w) => all.set(b, (all.get(b) ?? 0) + w); let loose = 0, kind = ''; for (let k = 0; k < 4; k++) { const w = G.attributes.skinWeight.getComponent(i, k), b = bones[G.attributes.skinIndex.getComponent(i, k)]; if (!w) continue; if (no(b) >= 0) add(no(b), w); else { loose += w; kind = b.replace(/_\d+_\d+$/, ''); } }
          if (loose) for (const [b, w] of hold(kind, v)) add(b, w * loose); const four = [...all].sort((a, b) => b[1] - a[1]).slice(0, 4), t = four.reduce((s, x) => s + x[1], 0) || 1; four.forEach(([b, w], k) => { J[i * 4 + k] = b; W[i * 4 + k] = w / t; });
          if (loose) { const M = mix(four.map(([b, w]) => [full[b], w / t])).invert().premultiply(m.matrixWorld).multiply(mix(all4(G, i))); v.fromBufferAttribute(G.attributes.position, i).applyMatrix4(M).toArray(P, i * 3); v.fromBufferAttribute(G.attributes.normal, i).applyMatrix3(turn3.setFromMatrix4(M)).normalize().toArray(N, i * 3); }
        }
        const I = Uint32Array.from(G.index ? G.index.array : { length: n }, (x, i) => (G.index ? x : i)), pic = m.material.map.image, k = Math.min(1, 2048 / pic.width), cv = new OffscreenCanvas(Math.round(pic.width * k), Math.round(pic.height * k)), g = cv.getContext('2d'); g.drawImage(pic, 0, 0, cv.width, cv.height);
        const sizes = []; for (const x of [P, N, U, J, W, I, new Uint8Array(await (await cv.convertToBlob()).arrayBuffer())]) sizes.push(await send(x)); parts.push({ n, sizes, both: m.name === 'coat' && !m.userData.inside, tint: m.material.color.toArray() });
      }
      const body = new THREE.Box3().setFromObject(c.mesh), lowest = body.getCenter(new THREE.Vector3()); return { bones: own, frame: c.frame, mid: lowest.toArray(), parts };
    }, [id, look]);
    const all = Buffer.concat(bytes); let o = 0; const next = (len) => { const x = all.subarray(o, o + len); o += len; return new Uint8Array(x).buffer; };
    for (const q of about.parts) [q.P, q.N, q.U, q.J, q.W, q.I, q.pic] = q.sizes.map((len, i) => { const x = next(len); return new [Float32Array, Float32Array, Float32Array, Uint16Array, Float32Array, Uint32Array, Uint8Array][i](x); });
    return about;
  } finally { await b.close(); server.close(); }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const LOOKS = Object.entries(RIGGED).flatMap(([id, R]) => Object.entries(R.looks ?? {}).filter(([, L]) => L.small).map(([look]) => `${id}:${look}`));
for (const name of args.length ? args : [...SMALL, ...SMALL_TOO, ...LOOKS]) {
  const [id, look] = name.split(':'), dir = join(fileURLToPath(new URL('./models/', import.meta.url)), id, look ?? ''), d = await io.read(join(dir, look ? RIGGED[id].looks[look].texture : RIGGED[id].texture)), out = join(dir, look ? 'small.glb' : `${id}-small.glb`), on = look && await dressed(id, look);
  await d.transform(dequantize()); const prims = d.getRoot().listMeshes().flatMap((x) => x.listPrimitives()), p = prims[0]; if (prims.length !== 1) throw new Error(`${id}: ${prims.length} meshes, made for one`);
  const mat = p.getMaterial(), pic = mat.getBaseColorTexture(), get = (x) => new Float32Array(p.getAttribute(x).getArray()); let P, N, U, I, J, W, from = null;
  if (!on) { P = get('POSITION'); N = get('NORMAL'); U = get('TEXCOORD_0'); I = new Uint32Array(p.getIndices().getArray()); } else { // one behind the other
    const Q = on.parts, join = (T, key) => { const all = new T(Q.reduce((s, q) => s + q[key].length, 0)); let o = 0; for (const q of Q) { all.set(q[key], o); o += q[key].length; } return all; }; let o = 0; for (const q of Q) { q.from = o; for (let i = 0; i < q.I.length; i++) q.I[i] += o; o += q.n; }
    P = join(Float32Array, 'P'); N = join(Float32Array, 'N'); U = join(Float32Array, 'U'); J = join(Uint16Array, 'J'); W = join(Float32Array, 'W'); I = join(Uint32Array, 'I'); from = (i) => { let k = Q.length - 1; while (Q[k].from > i) k--; return k; };
  }
  const wrap = (v) => v - Math.floor(v), reads = await Promise.all((on ? on.parts.map((q) => [q.pic, q.tint]) : [[pic.getImage(), mat.getBaseColorFactor()]]).map(async ([x, tint]) => { const { data: px, info } = await sharp(x).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return (u, v) => { const o = (Math.min(info.height - 1, Math.floor(wrap(v) * info.height)) * info.width + Math.min(info.width - 1, Math.floor(wrap(u) * info.width))) * 3; return [px[o] * tint[0], px[o + 1] * tint[1], px[o + 2] * tint[2]]; }; }));
  const colour = (u, v, i) => reads[from ? from(i) : 0](u, v);
  // 1. what colour the surface has where: a point in each corner and in the middle of each triangle, in a grid of boxes
  const n = P.length / 3, faces = I.length / 3, lo = [Infinity, Infinity, Infinity], hi = lo.map((v) => -v); for (let i = 0; i < n * 3; i++) { const k = i % 3; lo[k] = Math.min(lo[k], P[i]); hi[k] = Math.max(hi[k], P[i]); }
  const spots = new Float32Array((n + faces) * 3), paint = new Uint8Array((n + faces) * 3), ways = new Float32Array((n + faces) * 3); spots.set(P); ways.set(N); for (let i = 0; i < n; i++) paint.set(colour(U[i * 2], U[i * 2 + 1], i), i * 3);
  for (let t = 0; t < faces; t++) { const [a, b, c] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], o = (n + t) * 3; for (let k = 0; k < 3; k++) { spots[o + k] = (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3; ways[o + k] = (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]) / 3; } paint.set(colour((U[a * 2] + U[b * 2] + U[c * 2]) / 3, (U[a * 2 + 1] + U[b * 2 + 1] + U[c * 2 + 1]) / 3, a), o); }
  const box = Math.max(...sub(hi, lo)) / 160, boxes = new Map(), boxOf = (x, y, z) => (Math.floor((x - lo[0]) / box) * 512 + Math.floor((y - lo[1]) / box)) * 512 + Math.floor((z - lo[2]) / box);
  for (let i = 0; i < n + faces; i++) { const k = boxOf(spots[i * 3], spots[i * 3 + 1], spots[i * 3 + 2]); if (!boxes.has(k)) boxes.set(k, []); boxes.get(k).push(i); }
  const AGREE = on ? 0.45 : 0, partOf = (i) => from(i < n ? i : I[(i - n) * 3]);
  const nearest = (q, way, part) => { let best = -1, far = Infinity; for (let r = 1; r < 6 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) for (const i of boxes.get(boxOf(q[0] + a * box, q[1] + b * box, q[2] + c * box)) ?? []) { const o = i * 3, l = (spots[o] - q[0]) ** 2 + (spots[o + 1] - q[1]) ** 2 + (spots[o + 2] - q[2]) ** 2; if (l < far && ways[o] * way[0] + ways[o + 1] * way[1] + ways[o + 2] * way[2] > AGREE * Math.hypot(...way) && (!from || partOf(i) === part)) { far = l; best = i; } } return best; }; // the side that looks the same way, of the same piece: not the lining of a coat, nor the skin under it
  // 2. fewer triangles: corners in one place count as one, whatever their place in the picture; form and colour borders are kept
  const same = new Map(), at = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]}`; if (!same.has(k)) same.set(k, i); at[i] = same.get(k); }
  const A = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { A[i * 6 + k] = N[i * 3 + k]; A[i * 6 + 3 + k] = paint[i * 3 + k] / 255; }
  const [left] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 6, [0.1, 0.1, 0.1, 0.12, 0.12, 0.12], null, (on ? WORN : FACES) * 3, 1, ['Permissive', 'Prune']), small = left.map((i) => at[i]), count = small.length / 3;
  const S = new Float32Array(n * 3); for (let t = 0; t < count; t++) { const v = [0, 1, 2].map((k) => small[t * 3 + k]), [a, b, c] = v.map((i) => P.subarray(i * 3, i * 3 + 3)), u = sub(b, a), w = sub(c, a), q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const i of v) for (let k = 0; k < 3; k++) S[i * 3 + k] += q[k]; } // soft light over the new form
  for (let i = 0; i < n; i++) { const l = Math.hypot(S[i * 3], S[i * 3 + 1], S[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) S[i * 3 + k] /= l; }
  // 3. a new picture: each two triangles a tile of their own, side by side with those near them, coloured from the surface
  const near = Array.from({ length: count }, (_, t) => { let key = 0; if (on) { const c = [0, 1, 2].map((k) => (paint[small[t * 3] * 3 + k] + paint[small[t * 3 + 1] * 3 + k] + paint[small[t * 3 + 2] * 3 + k]) / 3); key = from(small[t * 3]) * 3 + Math.floor(Math.max(...c) / 86); /* from afar a tile takes a little of those beside it: a white lining beside the blue outside drew white lines on it */ } for (let b = 9; b >= 0; b--) for (let k = 0; k < 3; k++) { const v = (P[small[t * 3] * 3 + k] + P[small[t * 3 + 1] * 3 + k] + P[small[t * 3 + 2] * 3 + k]) / 3; key = key * 2 + ((Math.floor((v - lo[k]) / (hi[k] - lo[k] + 1e-9) * 1023) >> b) & 1); } return [key, t]; }).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const side = Math.ceil(Math.sqrt(Math.ceil(count / 2))), tile = Math.floor(PIXELS / side), img = Buffer.alloc(PIXELS * PIXELS * 3), pos = new Float32Array(count * 9), nor = new Float32Array(count * 9), uv = new Float32Array(count * 6), jo = new Uint8Array(count * 12), we = new Float32Array(count * 12), inner = tile - 3;
  near.forEach((t, m) => {
    const cell = m >> 1, up = m & 1; let cx = cell % side, cy = Math.floor(cell / side); if (cy & 1) cx = side - 1 - cx; // rows there and back
    const v = [0, 1, 2].map((k) => small[t * 3 + k]), X = cx * tile, Y = cy * tile, spot = up ? [[inner + 1.5, inner + 1.5], [1.5 + 0.8, inner + 1.5], [inner + 1.5, 1.5 + 0.8]] : [[1, 1], [inner + 0.2, 1], [1, inner + 0.2]];
    v.forEach((i, k) => { pos.set(P.subarray(i * 3, i * 3 + 3).map((x, a) => x + (on && from(i) ? APART * S[i * 3 + a] : 0)), (m * 3 + k) * 3); nor.set(S.subarray(i * 3, i * 3 + 3), (m * 3 + k) * 3); if (on) { jo.set(J.subarray(i * 4, i * 4 + 4), (m * 3 + k) * 4); we.set(W.subarray(i * 4, i * 4 + 4), (m * 3 + k) * 4); } uv.set([(X + spot[k][0]) / PIXELS, (Y + spot[k][1]) / PIXELS], (m * 3 + k) * 2); });
    const [a, b, c] = spot, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), way = [0, 1, 2].map((k) => S[v[0] * 3 + k] + S[v[1] * 3 + k] + S[v[2] * 3 + k]);
    for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) {
      if ((x + y + 1 > tile) !== !!up) continue; // the tile's own half
      let g = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y + 0.5 - a[1])) / D, h = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / D; g = Math.max(0, Math.min(1, g)); h = Math.max(0, Math.min(1, h)); if (g + h > 1) { const s = g + h; g /= s; h /= s; }
      const q = [0, 1, 2].map((k) => P[v[0] * 3 + k] * (1 - g - h) + P[v[1] * 3 + k] * g + P[v[2] * 3 + k] * h), i = nearest(q, way, from?.(v[0])), o = ((Y + y) * PIXELS + X + x) * 3; if (i >= 0) for (let k = 0; k < 3; k++) img[o + k] = paint[i * 3 + k];
    }
  });
  const buffer = d.getRoot().listBuffers()[0], put = (name, type, array) => p.setAttribute(name, d.createAccessor().setType(type).setArray(array).setBuffer(buffer)); for (const name of p.listSemantics()) p.setAttribute(name, null);
  put('POSITION', 'VEC3', pos); put('NORMAL', 'VEC3', nor); put('TEXCOORD_0', 'VEC2', uv); if (on) { put('JOINTS_0', 'VEC4', jo); put('WEIGHTS_0', 'VEC4', we); mat.setDoubleSided(on.parts.some((q) => q.both)); /* a coat without an inside of its own */ d.getRoot().listScenes()[0].setExtras({ bones: on.bones, frame: on.frame, mid: on.mid }); for (const x of d.getRoot().listNodes()) x.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); } p.setIndices(d.createAccessor().setType('SCALAR').setArray(Uint32Array.from({ length: count * 3 }, (_, i) => i)).setBuffer(buffer));
  mat.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(0.75).setBaseColorFactor([1, 1, 1, 1]);
  pic.setImage(new Uint8Array(await sharp(img, { raw: { width: PIXELS, height: PIXELS, channels: 3 } }).webp({ quality: on ? 80 : 86 }).toBuffer())).setMimeType('image/webp');
  d.createExtension(ALL_EXTENSIONS.find((X) => X.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true);
  await d.transform(prune({ keepAttributes: true, keepExtras: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', ...(on && { quantizePosition: 14, quantizeWeight: 8 }) })); await io.write(out, d);
  console.log(name, `${faces} -> ${count} triangles,`, `${Math.round(fs.statSync(out).size / 1000)} kB`);
}
