// The fighters' pictures of Brawl's select screen (games/brawl/art/<id>-stand.webp and -ready.webp, docs/brawl.md "The select
// screen"), taken from the game's own models: 3D is loaded only for the two who fight (5 MB each), the pictures are there at once.
//
//   PW_MODULES=<folder>/node_modules node tools/brawl-art.mjs [id ...]
//
// PW_MODULES as for tests/run-all.mjs. Run it again for a new or changed character. All have the same frame: the feet at the
// same height, the hips in the middle, so a big one is big in the picture too. They look to the right; the page mirrors the rival.
import { createRequire } from 'node:module';
import { readFileSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

// who: the pose once picked: a clip and how far into it (src/chars/moves)
export const READY = { mechanic: ['taunt', 0.3], captain: ['salute', 0.4], raider: ['highKick', 0.45], 'punk-man': ['taunt', 0.8], 'punk-woman': ['melee', 0.4], 'femme-fatale': ['grumpy', 0.4], 'polar-bear': ['taunt', 0.8], delinda: ['joy', 0.6], warrior: ['joy', 0.6] };
const REPO = fileURLToPath(new URL('../', import.meta.url)), OUT = join(REPO, 'games/brawl/art'), NM = process.env.PW_MODULES, W = 600, H = 660;
if (!NM || !existsSync(join(NM, 'playwright'))) { console.error('Set PW_MODULES to a node_modules folder with playwright and three (see tests/run-all.mjs).'); process.exit(2); }
const { chromium } = createRequire(join(NM, 'x.js'))('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf' };
const file = (route, f) => (existsSync(f) && !statSync(f).isDirectory() ? route.fulfill({ status: 200, headers: { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*' }, body: readFileSync(f) }) : route.fulfill({ status: 404, body: '' }));
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(READY)) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage();
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()), m = u.pathname.match(/^\/npm\/three@[^/]+\/(.*)/); return u.host === 'pt.test' ? file(r, join(REPO, decodeURIComponent(u.pathname))) : m ? file(r, join(NM, 'three', m[1])) : r.abort(); });
  await page.goto(`http://pt.test/games/brawl.html?px=1&voice=0&gear=0&rival=train&a=${id}&b=${id === 'captain' ? 'raider' : 'captain'}`);
  await page.waitForFunction(() => window.__brawl && !__brawl.loading && __brawl.bodies.length === 2, null, { timeout: 120000 });
  const got = await page.evaluate(async ([poses, w, h]) => {
    const S = window.__brawl, B = S.bodies[0], A = B.c.actor, { clip } = await import('/src/chars/moves/play.js'); S.hold = true;
    for (const o of S.scene.children) if (o !== B.c.place && !o.isLight && !o.children.some((k) => k.isLight)) o.visible = false;
    S.scene.traverse((o) => { if (o.isLight) o.intensity *= 1.35; }); // on their own they may be brighter than in the ring
    S.cam.fov = 16; S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); S.cam.position.set(0.5, 6.4, 43); S.cam.lookAt(0.5, 6.1, 0);
    return poses.map(([name, part]) => {
      B.motion.go(name, { from: part * clip(name).secs, stiff: 400, speed: 0 }); let pose; for (let i = 0; i < 30; i++) pose = B.motion.step(1 / 60);
      const P = B.c.place, turn = 0.75; Object.assign(B.pos, { x: 0, y: 0, z: 0, face: turn }); P.rotation.y = turn; P.scale.setScalar(B.size); P.position.set(0, 0, 0); P.updateMatrixWorld(true);
      A.apply(pose, { fist: /salute|grumpy|joy/.test(name) ? 0.3 : 1 });
      P.position.set(-B.spot('Hip')[0], 0.5 - A.floor * B.size - Math.min(0.6, B.spot('L_Foot')[1], B.spot('R_Foot')[1]), 0); P.updateMatrixWorld(true); if (B.c.highlights.visible) B.c.update();
      S.three.render(S.scene, S.cam); return S.three.domElement.toDataURL('image/webp', 0.86);
    });
  }, [[['guard', 0], READY[id]], W, H]);
  got.forEach((d, i) => writeFileSync(join(OUT, `${id}-${i ? 'ready' : 'stand'}.webp`), Buffer.from(d.split(',')[1], 'base64')));
  console.log(id, got.map((d) => `${Math.round(d.length * 0.75 / 1024)} KB`).join(' ')); await ctx.close();
}
await browser.close();
