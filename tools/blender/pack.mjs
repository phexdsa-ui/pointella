// A model from Blender made small (docs/blender.md): packed points, WebP pictures.
//   PW_MODULES=<folder>/node_modules node tools/blender/pack.mjs <in.glb> <out.glb> [picture px, 2048]
//   … pack.mjs --lines <in.glb> <out.glb>     only its shape, for the highlights
// The folder needs @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp (as for tools/model-kit/finish.mjs).
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const NM = process.env.PW_MODULES, args = process.argv.slice(2), LINES = args[0] === '--lines'; if (LINES) args.shift();
const [IN, OUT, PX = 2048] = args;
if (!NM || !OUT) { console.error('Usage: PW_MODULES=<folder>/node_modules node tools/blender/pack.mjs [--lines] <in.glb> <out.glb> [px]'); process.exit(2); }
const need = createRequire(join(NM, 'x.js')), load = (n) => import(pathToFileURL(need.resolve(n)).href);
const [{ NodeIO }, { ALL_EXTENSIONS }, { textureCompress, weld, prune, meshopt }, { MeshoptEncoder, MeshoptDecoder }] = await Promise.all(['@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'meshoptimizer'].map(load));
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), d = await io.read(IN);
if (LINES) {
  for (const m of d.getRoot().listMaterials()) m.dispose();
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('TEXCOORD_0', null);
}
await d.transform(weld(), prune(), ...(LINES ? [] : [textureCompress({ encoder: need('sharp'), targetFormat: 'webp', quality: 88, resize: [+PX, +PX] })]), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(OUT, d); console.log(OUT, (statSync(OUT).size / 1e6).toFixed(1), 'MB');
