// Packs for the Swift tests (ios/PointellaTests), made by the very tools that make the real ones, signed with a key of their own:
//   node ios/tools/test-packs.mjs <out dir>
// build-5 and build-6: a good pack and its update; bad: one whose bundle is not what its list says. key.txt: the public half.
import { createPublicKey, generateKeyPairSync } from 'node:crypto';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { signFile } from '../../android/tools/sign-sets.mjs';
import { splitRes } from '../../android/tools/split-res.mjs';
import { webSet } from '../../android/tools/web-set.mjs';

const out = process.argv[2]; if (!out) { console.error('usage: node test-packs.mjs <out dir>'); process.exit(2); }
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
const key = createPublicKey(privateKey).export({ type: 'spki', format: 'der' }).toString('base64');
writeFileSync(join(out, 'key.txt'), key);
const PAGE = `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.js"}}</script>
<script type="module" src="toy/main.js"></script>`;
const MAIN = `import { THREE } from 'three'; import { word } from './word.js';
window.got = { three: THREE, word, origin: location.origin };
window.__started = true;`;
for (const [build, word] of [[5, 'five'], [6, 'six']]) {
  const web = join(out, `web-${build}`), dir = join(out, `build-${build}`), put = (f, t) => { mkdirSync(join(web, f, '..'), { recursive: true }); writeFileSync(join(web, f), t); };
  put('games/toy.html', PAGE); put('games/toy/main.js', MAIN); put('games/toy/word.js', `export const word = '${word}';`); put('games/toy/none.js', '');
  put('games/toy/worker.js', 'self.onmessage = (e) => self.postMessage(e.data + 1);');
  put('vendor/npm/three@0.170.0/build/three.js', 'export const THREE = 3;');
  put('media/big.bin', Buffer.alloc(1_200_000, build)); // over 1 MB: "stay"
  put('models/a.glb', 'model a'); put('models/b.glb', 'model b'); put('each/c.glb', 'model c'); put('each/d.glb', 'model d');
  for (let i = 0; i < 40; i++) put(`voices/${i}.ogg`, `voice ${i}`); // many small ones that are not in the bundle
  splitRes([{ id: 'models', files: ['models/*.glb'] }, { id: 'each', each: true, files: ['each/*.glb'] }], web, join(dir, 'res'));
  webSet({ app: 'toy', web, out: join(dir, 'set'), build, tag: 'toy', native: 'x', keep: [/^voices\//] });
  signFile(join(dir, 'set/web-toy.json'), pem, key);
  rmSync(join(dir, 'big.bin'), { force: true }); cpSync(join(web, 'media/big.bin'), join(dir, 'big.bin')); cpSync(join(web, 'voices'), join(dir, 'voices'), { recursive: true });
  rmSync(web, { recursive: true });
}
cpSync(join(out, 'build-6'), join(out, 'bad'), { recursive: true });
cpSync(join(out, 'build-5/set/web-toy.bin'), join(out, 'bad/set/web-toy.bin'));
// the app's own page as a download: a good one and one that never says that it runs, both far newer than any app
for (const [dir, runs] of [['home', true], ['home-bad', false]]) {
  const web = join(out, 'web-home'); mkdirSync(join(web, 'games'), { recursive: true });
  writeFileSync(join(web, 'games/ipad.html'), `<!doctype html><meta charset="utf-8"><title>fresh ${dir}</title>${runs ? '<script>window.__started = true</script>' : ''}`);
  webSet({ app: 'home', web, out: join(out, dir), build: 999999, tag: 'ipad', native: '1', keep: [] }); signFile(join(out, dir, 'web-home.json'), pem, key); rmSync(web, { recursive: true });
}
writeFileSync(join(out, 'packs.json'), JSON.stringify({ v: 1, kind: 'ios-packs', core: 9, build: 9, tabs: [{ id: 'games', title: 'Games', go: 'Play' }], packs: [{ id: 'toy', extra: 'said', items: [{ id: 'two', title: 'Two', page: 'games/toy.html?n=2' }], app: 'toy', title: 'Toy', text: 't', page: 'games/toy.html', release: 'toy', branch: 'live' }] }));
signFile(join(out, 'packs.json'), pem, key);
