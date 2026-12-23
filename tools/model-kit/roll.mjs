// roll.mjs <in.glb> <out.glb> <degrees>: rolls a finished model about its own long axis (z), for one whose mirror plane finish.mjs took wrong
// (many spikes), in its points, so the page measures it right; prints where most of it spreads, seen from the front. KIT=<node_modules>
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const req = createRequire(process.env.KIT + '/x.js'), load = async (n) => import(pathToFileURL(req.resolve(n)));
const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions'), { quantize } = await load('@gltf-transform/functions'), { MeshoptDecoder, MeshoptEncoder } = await load('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, out, deg] = process.argv.slice(2), d = await io.read(src), scene = d.getRoot().listScenes()[0], node = d.getRoot().listNodes().find((n) => n.getMesh());
const spread = () => { const P = node.getMesh().listPrimitives()[0].getAttribute('POSITION'), m = node.getWorldMatrix(), v = []; let a = 0, b = 0, c = 0, far = 0;
  for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); const x = m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], y = m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], r = x * x + y * y; if (r < 0.03) continue; far++; a += x * x; b += x * y; c += y * y; }
  return `${far} points far out, along ${(Math.atan2(2 * b, a - c) * 90 / Math.PI).toFixed(1)} degrees`; };
console.log('before', spread());
const t = +deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), m = node.getWorldMatrix(), v = [], prim = node.getMesh().listPrimitives()[0];
// as decimals: turned in place, the packed whole numbers of the normals all became 0 and the ship black
for (const name of ['POSITION', 'NORMAL']) {
  const A = prim.getAttribute(name), out = new Float32Array(A.getCount() * 3), w = name === 'POSITION' ? 1 : 0;
  for (let i = 0; i < A.getCount(); i++) {
    A.getElement(i, v); const p = [0, 1, 2].map((k) => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k] * w), q = [c * p[0] - s * p[1], s * p[0] + c * p[1], p[2]], l = w ? 1 : Math.hypot(...q) || 1;
    for (let k = 0; k < 3; k++) out[i * 3 + k] = q[k] / l;
  }
  A.setNormalized(false).setArray(out);
}
for (const n of scene.listChildren()) scene.removeChild(n);
node.getParentNode()?.removeChild(node); scene.addChild(node); node.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
await d.transform(quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
console.log('after', spread()); await io.write(out, d);
