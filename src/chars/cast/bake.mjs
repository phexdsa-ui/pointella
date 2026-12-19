// Bakes a character for the app: node src/chars/cast/bake.mjs heroine --three <dir>
// Runs bake.html in headless Chromium (Playwright), serving the repo from disk
// and three.js from <dir> (an npm install of three@0.170.0, its package folder),
// and writes src/chars/cast/<name>.js. Needs playwright.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--')) ?? 'heroine';
const three = args[args.indexOf('--three') + 1];
const density = args.includes('--density') ? args[args.indexOf('--density') + 1] : '1100';
if (!args.includes('--three') || !fs.existsSync(path.join(three, 'build/three.module.js'))) {
  console.error('usage: node src/chars/cast/bake.mjs <cast> --three <path to node_modules/three>');
  process.exit(1);
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary' };
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.route('**/*', (r) => {
  const u = new URL(r.request().url());
  let f = null;
  if (u.host === 'cdn.jsdelivr.net' && u.pathname.startsWith('/npm/three@0.170.0/')) f = path.join(three, u.pathname.slice('/npm/three@0.170.0/'.length));
  else if (u.host === 'repo.test') f = path.join(repo, decodeURIComponent(u.pathname));
  if (!f || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
  r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] ?? 'application/octet-stream' });
});
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(`http://repo.test/src/chars/cast/bake.html?cast=${name}&density=${density}`);
await page.waitForFunction(() => window.result, null, { timeout: 300000 });
const { pack } = await page.evaluate(() => window.result);
console.log(await page.textContent('#out'));
await browser.close();

const def = (await import(path.join(here, `${name}.def.js`))).default;
const keep = ['name', 'title', 'credit', 'camera', 'size', 'yaw', 'tint', 'nose', 'light', 'pivot', 'say', 'pitch', 'mouthV'];
const meta = Object.fromEntries(keep.filter((k) => k in def).map((k) => [k, def[k]]));
const out = `// The ${name}, baked by bake.mjs from ${name}.def.js and ${def.model}. Do not edit:
// bake again. ${pack.count} dots. Model: "${def.credit.title}" by ${def.credit.by}, ${def.credit.licence}
// (${def.credit.url}).
export default ${JSON.stringify({ ...meta, pack: { count: pack.count, min: pack.min, max: pack.max } })};
export const data = '${pack.data}';
`;
fs.writeFileSync(path.join(here, `${name}.js`), out);
console.log(`wrote src/chars/cast/${name}.js, ${(out.length / 1e6).toFixed(2)} MB`);
