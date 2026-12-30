// A 3 x 3 card for every fleet (docs/cards.md): PW_MODULES=<folder>/node_modules node tools/cards/fleet-cards.mjs <pictures folder> <out folder>
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(join(resolve(process.env.PW_MODULES), 'x.js'))('playwright'), [, , IMG, OUT] = process.argv, HERE = dirname(fileURLToPath(import.meta.url)), REPO = join(HERE, '../..'), json = (f) => readFileSync(join(IMG, f), 'utf8');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1050, height: 1000 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.route('**/*', (r) => {
  const u = new URL(r.request().url()).pathname, f = u === '/__c.html' ? join(HERE, 'fleet-cards.html') : u.startsWith('/__img/') ? join(IMG, 'cut', u.slice(7)) : join(REPO, u);
  return existsSync(f) ? r.fulfill({ contentType: { '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }[extname(f)], body: readFileSync(f) }) : r.fulfill({ status: 404 });
});
await p.addInitScript(`window.DATA={list:${json('list.json')},shapes:${json('cut/shapes.json')},words:${readFileSync(join(HERE, 'words.json'), 'utf8')}}`);
await p.goto('http://pt.test/__c.html'); await p.evaluate('window.done.then(()=>1)'); console.log('cut words:', await p.evaluate('wide()'));
for (const s of await p.$$('section')) await s.screenshot({ path: join(OUT, await s.getAttribute('id') + '.jpg'), type: 'jpeg', quality: 86 }); await b.close();
