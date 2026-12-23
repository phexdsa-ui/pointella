// Pictures and models from Sogni (docs/model-kit.md):
//
//   node tools/model-kit/sogni.mjs --modules <node_modules> picture <out.png> "<what it shows>" [--size 1344x768] [--tries 2]
//   node tools/model-kit/sogni.mjs --modules <node_modules> edit <in.png> <out.png> "<what to change>"
//   node tools/model-kit/sogni.mjs --modules <node_modules> model <picture.png> <out.glb> [--pipeline high] [--faces 300000]
//   --pipeline: the quality as one name, default or high (PIPELINES in character.mjs); --faces changes only that number
//   ... --dry    only prints what it would ask for
//
// The key comes from the environment (SOGNI_API_KEY), never from a file or the command line. Everything is asked for
// on the subscription (billingMode), so no Spark is spent. At most 4 jobs and 2 of these programs at once: more clients
// are refused (4028). A picture takes seconds, a model 1 to 4 minutes.
// It signs in with the same name every run (appId in character.mjs); a second one at the same time needs another: SOGNI_APP_ID=<name>.
// <node_modules>, outside the repo: npm i @sogni-ai/sogni-client https-proxy-agent
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { PIPELINES, appId } from './character.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args.splice(i, 2)[1] : d; };
const dry = args.includes('--dry') && !!args.splice(args.indexOf('--dry'), 1), NM = opt('modules'), [W, H] = opt('size', '1344x768').split('x').map(Number), TRIES = +opt('tries', 2), PIPE = opt('pipeline', 'default');
if (!Object.hasOwn(PIPELINES, PIPE)) { console.error(`no pipeline "${PIPE}": ${Object.keys(PIPELINES).join(', ')}`); process.exit(1); }
const FACES = +opt('faces', PIPELINES[PIPE].model.meshTargetFaces);
const [what, ...rest] = args;
// what every picture needs so that a model can be made from it (docs/model-kit.md, "The picture")
const PLAIN = ' The whole object in frame with margin, three-quarter view from slightly above, plain light grey studio background, no shadow, soft even light, sharp focus, highly detailed game concept render, no flames, no exhaust, no text, no letters, no people.';
const jobs = {
  picture: ([out, words]) => ({ out, n: TRIES, ask: { modelId: 'z_image_turbo_bf16', positivePrompt: words + PLAIN, sizePreset: 'custom', width: W, height: H, steps: 8, guidance: 1 } }),
  edit: ([inp, out, words]) => ({ out, n: TRIES, ask: { modelId: 'qwen_image_edit_2511_fp8_lightning', contextImages: [fs.readFileSync(inp)], positivePrompt: words + PLAIN, sizePreset: 'custom', width: W, height: H, steps: 4, guidance: 1 } }),
  model: ([inp, out]) => ({ out, n: 1, ask: { modelId: 'pixal3d_int8_i23d', startingImage: fs.readFileSync(inp), positivePrompt: '', ...PIPELINES[PIPE].model, meshTargetFaces: FACES } }),
};
if (!jobs[what] || rest.length < (what === 'edit' ? 3 : 2) || (!dry && !NM)) { console.error('usage: node tools/model-kit/sogni.mjs --modules <node_modules> picture|edit|model ... (see the top of this file)'); process.exit(1); }
const J = jobs[what](rest);
if (dry) { console.log(JSON.stringify(J, (k, v) => (v?.type === 'Buffer' ? `<${v.data.length} bytes>` : v), 1)); process.exit(0); }
if (!process.env.SOGNI_API_KEY) { console.error('SOGNI_API_KEY is not set: Phex adds it to the environment\'s secrets.'); process.exit(1); }

const req = createRequire(join(NM, 'x.js'));
if (process.env.HTTPS_PROXY) { // a cloud session reaches the service through its proxy, its web socket too
  const { HttpsProxyAgent } = req('https-proxy-agent'), https = createRequire(import.meta.url)('https'), agent = new HttpsProxyAgent(process.env.HTTPS_PROXY, { ALPNProtocols: ['http/1.1'] });
  for (const k of ['get', 'request']) { const real = https[k]; https[k] = (o, ...x) => real.call(https, typeof o === 'object' && !(o instanceof URL) ? { ...o, agent, createConnection: undefined } : o, ...x); }
  if (!process.env.NODE_USE_ENV_PROXY) console.error('note: start node with NODE_USE_ENV_PROXY=1, so the downloads go through the proxy too');
}
const { SogniClient } = await import(pathToFileURL(req.resolve('@sogni-ai/sogni-client')));
const s = await SogniClient.createInstance({ appId: appId('model-kit'), network: 'fast', apiKey: process.env.SOGNI_API_KEY, logLevel: 'error' });
await s.projects.waitForModels();
const t0 = Date.now();
try {
  const p = await s.projects.create({ type: 'image', tokenType: 'spark', billingMode: 'subscription', numberOfMedia: J.n, ...J.ask }), urls = await p.waitForCompletion();
  for (let i = 0; i < urls.length; i++) {
    const r = await fetch(urls[i]); if (!r.ok) throw new Error(`download ${r.status}`);
    const f = urls.length > 1 ? J.out.replace(/(\.\w+)$/, `-${i + 1}$1`) : J.out; fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); console.log(f, `${Math.round((Date.now() - t0) / 1000)} s`);
  }
  process.exit(0);
} catch (e) { console.error('failed:', e?.message ?? JSON.stringify(e)); process.exit(1); }
