// Every 3D model of the repo as a see-through picture, for the cards page (docs/cards.md, "Making them again"):
//   PW_MODULES=<folder>/node_modules node tools/cards/render.mjs <out folder> [only: kind or kind/id,...]
// Reads the repo's own lists, so a new ship, building, character or piece comes along by itself; the seven fleets with full models are lit as
// fleets.json says. Pictures already in the out folder are kept: delete one (or name it in `only`) to draw it again. No GPU needed.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const [, , OUT, only = ''] = process.argv, NM = process.env.PW_MODULES, HERE = dirname(fileURLToPath(import.meta.url)), REPO = join(HERE, '../..'), want = only.split(',').filter(Boolean);
if (!OUT || !NM) { console.error('See the top of this file.'); process.exit(1); }
const { chromium } = createRequire(join(resolve(NM), 'x.js'))('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
export const TEAM = { gravity: 'mint', terran: 'rose', dice: 'amber', alien: 'lilac', rim: 'amber' };
const VIEW = JSON.parse(readFileSync(join(HERE, 'views.json'), 'utf8')); // kind/id -> { yaw, pitch }
const FLEETS = JSON.parse(readFileSync(join(HERE, 'fleets.json'), 'utf8')), ROLES = JSON.parse(readFileSync(join(HERE, 'words.json'), 'utf8')).roles;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const serve = async (p) => {
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url()), f = u.pathname === '/__render.html' ? join(HERE, 'render.html') : u.host === 'pt.test' ? join(REPO, decodeURIComponent(u.pathname)) : u.pathname.startsWith('/npm/') ? join(NM, u.pathname.slice(5).replace(/^(@[^/]+\/)?([^/@]+)@[^/]+/, '$1$2')) : null;
    if (!f || !existsSync(f) || statSync(f).isDirectory()) return r.fulfill({ status: 404, body: 'nf' });
    return r.fulfill({ status: 200, headers: { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' }, body: readFileSync(f) });
  });
  p.on('pageerror', (e) => console.log('ERR', e.message)); return p;
};
const open = async () => serve(await b.newPage({ viewport: { width: 300, height: 700 } }));
const first = await open(); await first.goto('http://pt.test/__render.html'); await first.waitForFunction('window.ready');
const list = await first.evaluate('list()'); writeFileSync(join(OUT, 'list.json'), JSON.stringify(list, null, 1));
const jobs = []; let bt = 0; const names = ['mint', 'rose', 'amber', 'lilac'];
for (const [f, G] of Object.entries(FLEETS)) for (const role of ROLES) {
  const key = `fleet/${f}-${role}`; if (want.length ? !(want.includes('fleet') || want.includes(key) || want.includes(`fleet/${f}`)) : existsSync(join(OUT, `fleet-${f}-${role}.png`))) continue;
  jobs.push(['fleet', `${f}-${role}`, { file: G.file.replaceAll('{}', role), G, ...VIEW[key] }]);
}
for (const kind of ['char', 'ship', 'beast', 'build', 'gear']) for (const e of list[kind]) {
  if (Object.values(FLEETS).some((G) => G.set === (e.look ?? e.set))) continue; // drawn above
  const o = { ...(kind === 'char' ? { yaw: .3 } : kind === 'build' ? { team: names[bt++ % 4], yaw: .75, pitch: .32 } : kind === 'beast' ? {} : kind === 'ship' ? { team: TEAM[e.look ?? e.set] } : { yaw: .5, pitch: .2 }), ...VIEW[`${kind}/${e.id}`] };
  const key = `${kind}/${e.id}`; if (want.length ? want.includes(kind) || want.includes(key) : !existsSync(join(OUT, `${kind}-${e.id}.png`))) jobs.push([kind, e.id, o]);
}
for (const id of ['heroine', 'hero']) if (want.length ? want.includes('dots') : !existsSync(join(OUT, `dots-${id}.png`))) jobs.push(['dots', id]); // the two busts in dots
await Promise.all([first, await open(), await open()].map(async (p, i) => {
  if (i) { await p.goto('http://pt.test/__render.html'); await p.waitForFunction('window.ready'); }
  for (let j; (j = jobs.shift());) {
    const [kind, id, o] = j, t = Date.now(), file = join(OUT, `${kind}-${id}.png`);
    try {
      if (kind === 'dots') {
        const q = await (await b.newContext({ viewport: { width: 460, height: 560 }, deviceScaleFactor: 2 })).newPage(); await serve(q); await q.goto(`http://pt.test/games/characters.html?mute&cast=${id}`); await q.waitForFunction('window.charsReady', null, { timeout: 120000 });
        await q.addStyleTag({ content: '#sky,.vw-top,.vw-dock,#line,#msg{visibility:hidden!important} html,body{background:transparent!important}' }); await q.waitForTimeout(6000);
        await q.screenshot({ path: file, omitBackground: true, timeout: 120000 }); await q.close();
      } else writeFileSync(file, Buffer.from((await p.evaluate(([k, i2, o2]) => shoot(k, i2, o2), [kind, id, o])).split(',')[1], 'base64'));
      if (kind === 'fleet') { await p.goto('http://pt.test/__render.html'); await p.waitForFunction('window.ready'); } // 4K textures: let them go
      console.log(kind, id, ((Date.now() - t) / 1000).toFixed(1) + 's');
    } catch (e) { console.log('FAILED', kind, id, e.message.split('\n')[0]); }
  }
}));
await b.close();
