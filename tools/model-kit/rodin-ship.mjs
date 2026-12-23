// A ship from Hyper3D Rodin's website made into the files the repo wants (docs/ships.md, "Made with Rodin"):
//
//   PW_MODULES=<folder>/node_modules node tools/model-kit/rodin-ship.mjs <base_basic_pbr.glb> <texture_emissive.png> <ship id> <out folder>
//
// Export there: GLB, 4K, PBR. The zip has the lights in a file of their own (texture_emissive.png): they go into the colour here.
// Writes <id>.glb (300 000 faces, 2K), <id>-low.glb (20 000 faces, no texture, for the highlights) and full/<id>.glb
// (700 000 faces, 4K; for models-full/ships/). Colour, metal and relief all stay.
// The folder needs @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp (as for finish.mjs).
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const NM = process.env.PW_MODULES, [IN, LIGHTS, ID, OUT] = process.argv.slice(2);
if (!NM || !OUT) { console.error('Usage: PW_MODULES=<folder>/node_modules node tools/model-kit/rodin-ship.mjs <base_basic_pbr.glb> <texture_emissive.png> <ship id> <out folder>'); process.exit(2); }
const need = createRequire(join(NM, 'x.js')), load = (n) => import(pathToFileURL(need.resolve(n)).href);
const [{ NodeIO }, { ALL_EXTENSIONS }, { weld, simplify, meshopt, prune, textureCompress }, { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier }] =
  await Promise.all(['@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'meshoptimizer'].map(load));
const sharp = need('sharp');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const facesOf = (d) => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);

// The lights painted into the colour as bright ice blue: that is what the page turns into the team's colour (teamPaint in load-ship.js).
const ICE = [165, 225, 255];
async function lit(colour) {
  const { data, info } = await sharp(colour).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const light = await sharp(LIGHTS).removeAlpha().resize(info.width, info.height).raw().toBuffer();
  for (let i = 0; i < data.length; i += 3) {
    const k = Math.min(1, Math.max(light[i], light[i + 1], light[i + 2]) / 110); // a lamp is full on from under half its light, its halo fades
    if (k > 0.05) for (let j = 0; j < 3; j++) data[i + j] = Math.round(data[i + j] + (ICE[j] - data[i + j]) * k);
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png({ compressionLevel: 3 }).toBuffer();
}

async function make(file, faces, px) {
  const d = await io.read(IN), root = d.getRoot();
  if (px) {
    for (const m of root.listMaterials()) { const t = m.getBaseColorTexture(); t.setImage(await lit(t.getImage())).setMimeType('image/png'); }
  } else for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { p.setMaterial(null); for (const s of p.listSemantics()) if (s !== 'POSITION') p.setAttribute(s, null); } // one point a place, so no edge is a seam
  await d.transform(prune(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: faces / facesOf(d), error: px ? 0.002 : 0.02 }), prune());
  if (px) await d.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [px, px], quality: 88 }));
  await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(file, d);
  console.log(file, facesOf(d), 'faces', (statSync(file).size / 1e6).toFixed(1), 'MB');
}
mkdirSync(join(OUT, 'full'), { recursive: true });
await make(join(OUT, `${ID}.glb`), 300000, 2048);
await make(join(OUT, `${ID}-low.glb`), 20000, 0);
await make(join(OUT, 'full', `${ID}.glb`), 700000, 4096);
