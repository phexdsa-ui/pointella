// Films the battle simulator frame by frame, at Max, without its controls, with the fight's own sound (docs/lms/battles.md, "The battle film"):
//   PW_MODULES=<folder>/node_modules node tools/battle-film/film.mjs <shot> <out folder> stills <second,second,...>
//   PW_MODULES=<folder>/node_modules node tools/battle-film/film.mjs <shot> <out folder> rec      every frame and <shot>.pcm; cut.py makes the film
// The shots and their cameras: shots.mjs. W, H, Q (picture quality) by env.
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync, mkdirSync, writeFileSync } from 'node:fs'; import { dirname, join, extname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
import { SHOTS } from './shots.mjs';
const NM = process.env.PW_MODULES, R = join(dirname(fileURLToPath(import.meta.url)), '../..'), W = +(process.env.W || 1920), H = +(process.env.H || 1080), Q = +(process.env.Q || 0.92), FPS = 30;
const { chromium } = createRequire(join(resolve(NM), 'x.js'))('playwright'); const [,, name, out, mode = 'rec', times = ''] = process.argv, shot = SHOTS[name]; if (!shot || !out) { console.error('See the top of this file. Shots: ' + Object.keys(SHOTS).join(' ')); process.exit(1); } mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = createServer((q, s) => { const f = join(R, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!existsSync(f) || statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': T[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 600)));
await p.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.hostname === 'localhost') return r.continue(); if (u.host === 'cdn.jsdelivr.net') return r.fulfill({ headers: { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' }, body: readFileSync(NM + u.pathname.replace('/npm', '').replace(/@[\d.]+/, '')) }); return r.abort(); });
await p.addInitScript(({ seed, secs }) => {
  let a = seed; window.__seed = (n) => { a = n; }; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  Element.prototype.requestFullscreen = () => Promise.reject(new Error('no'));
  // the fight's own sounds, into a buffer of the shot's length: its clock is the film's
  const timeout = window.setTimeout; window.setTimeout = (f, ms, ...x) => (timeout(f, ms, ...x)); const off = new OfflineAudioContext(2, 48000 * (secs + 3), 48000); window.__snd = { off, t: 0 };
  window.AudioContext = function () { return new Proxy(off, { get: (o, k) => (k === 'currentTime' ? window.__snd.t : k === 'state' ? 'running' : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) }); };
  Object.defineProperty(navigator, 'userActivation', { value: undefined });
}, { seed: shot.seed ?? 1, secs: shot.secs });
await p.goto(`http://localhost:${srv.address().port}/games/battle-sim.html?test&seed=${shot.seed ?? 1}`); await p.waitForFunction(() => window.__sim);
await p.evaluate((s) => {
  localStorage.setItem('lms-fight-touch', '1'); const S = window.__sim; for (let i = 2; i < s.sides.length; i++) document.querySelector('.slot.add').click();
  s.sides.forEach((q, i) => { Object.assign(S.sides[i], { whole: true, mix: 'mixed', flag: 'mix' }, q); const n = q.fleets, k = Math.ceil(n / 3); S.sides[i].n = q.n ?? { dart: k, lance: k, ward: n - 2 * k }; delete S.sides[i].fleets; });
  S.fx.amount = 1; S.fx.off = []; S.paint(); document.querySelector('#optKey').click(); const r = document.querySelector('#fine input'); r.value = s.fine ?? 1000; r.dispatchEvent(new Event('input')); document.querySelector('#optKey').click();
  S.hold = true; const raf = window.requestAnimationFrame; window.__stop = () => { window.requestAnimationFrame = () => 0; }; S.start();
}, { ...shot, cam: null, begin: null, until: null });
await p.waitForFunction(() => window.__sim.fp.f3 && !window.__sim.fp.el.querySelector('.fp-wait').textContent); 
// all is loaded: the fight begins anew with its frames counted, so the same shot is the same each time
await p.evaluate(async (seed) => { let q = []; window.requestAnimationFrame = (f) => q.push(f); await new Promise((r) => setTimeout(r, 300)); q = []; window.__seed(seed); window.__sim.start(); let t = 1000; for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 15)); const w = q; q = []; for (const f of w) f(t += 16); } window.requestAnimationFrame = () => 0; window.__seed(seed); }, shot.seed ?? 1);
// the finer ships and all the factions' models are here before the first frame
const warm = (d) => p.evaluate((d) => { const S = window.__sim, f3 = S.fp.f3; f3.stage.draw = () => {}; S.fp.frame(d, S.b.g.events.splice(0), 0); }, d); for (let i = 0; i < 3; i++) await warm(0.01);
await p.waitForLoadState('networkidle'); await p.waitForTimeout(1500); await warm(0.01); await p.waitForLoadState('networkidle');
await p.addScriptTag({ content: `window.__shot = ${shot.cam.toString()}; window.__begin = ${(shot.begin ?? (() => {})).toString()}; window.__until = ${(shot.until ?? (() => true)).toString()};` });
console.log(name, await p.evaluate(async (s) => {
  const S = window.__sim, f3 = S.fp.f3, cam = f3.stage.cam, V = cam.position.constructor, v = (x = 0, y = 0, z = 0) => new V(x, y, z), g = S.b.g; for (const q of g.players) g.testDmg[q.id] = 1 / (s.hp ?? 6);
  document.querySelectorAll('#fight > *').forEach((e) => { if (!e.querySelector?.('canvas') && e.tagName !== 'CANVAS') e.style.visibility = 'hidden'; }); f3.camera.auto = false; f3.camera.move = () => {}; f3.extra.sound.hum(0);
  const X = { S, f3, g, cam, v, extra: f3.extra, sky: f3.extra.sky, mem: {}, t: 0, spots: [], sp: (id) => X.spots.find((q) => q.fid === id), F: (id) => g.F(id), sunA: () => Math.atan2(X.sky.sun.z, X.sky.sun.x), planetA: () => Math.atan2(X.sky.planet.z, X.sky.planet.x),
    // a spot that follows softly   from: angle round it (rad), up: height angle, far
    soft: (key, to, rate = 4) => { const m = X.mem[key] ??= to.clone(); m.lerp(to, 1 - Math.exp(-(X.dt || 0) * rate)); return m; },
    round: (at, a, up, far) => v(at.x + Math.cos(a) * Math.cos(up) * far, at.y + Math.sin(up) * far, at.z + Math.sin(a) * Math.cos(up) * far),
    put: (at, look, fov = 40, roll = 0) => { if (!look) { look = at; } const sh = X.shake ?? 0; cam.position.copy(at); cam.up.set(0, 1, 0); cam.lookAt(look); if (roll) cam.rotateZ(roll); if (sh > 0.001) { cam.rotateX(Math.sin(X.t * 53) * sh * 0.02); cam.rotateY(Math.cos(X.t * 61) * sh * 0.02); } if (cam.fov !== fov) { cam.fov = fov; } cam.near = 0.3; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); },
    ease: (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, mix: (a, b, k) => a + (b - a) * k };
  const play = f3.extra.sound.play; let quiet = true; f3.extra.sound.play = function (kind, at) { const far = cam.position.distanceTo(at); X.log?.push([kind, +X.t.toFixed(2)]); if (!quiet && kind === 'big' && far < 140) X.shake = Math.max(X.shake ?? 0, 1.2 / (1 + far / 25)); return quiet ? false : play.call(this, kind, at); };
  const hum = f3.extra.sound.hum; f3.extra.sound.hum = (n) => (quiet ? 0 : hum(n));
  const draw = Object.getPrototypeOf(f3.stage).draw; let D = null; f3.stage.draw = () => { if (X.pic) f3.stage.three.render(f3.stage.scene, cam); };
  X.step = (dt, rules = true) => { X.dt = dt; X.shake = (X.shake ?? 0) * Math.exp(-dt * 2.6); if (rules) { X.bank = (X.bank ?? 0) + dt; for (; X.bank >= 0.05; X.bank -= 0.05) g && S.b.step(0.05); } X.spots = f3.spots(); if (!quiet) window.__shot(X.t, X); S.fp.frame(dt, S.b.g.events.splice(0), 0); };
  window.X = X; X.spots = f3.spots(); X.put(v(0, 40, 90), v());
  if (s.jump) f3.extra.show({ reach: Math.max(...X.spots.map((q) => Math.hypot(q.bx, q.bz))) + 10, yaw: s.yaw ?? 0.6 });
  play.call(f3.extra.sound, 'shot', cam.position); await f3.extra.sound.ready; window.__seed(s.seed ?? 1);
  let t = 0; X.pic = false; for (; t < (s.pre ?? 0) - 1e-6; t += 1 / 30) X.step(1 / 30); for (; !window.__until(X) && t < 200; t += 1 / 30) X.step(1 / 30);
  X.spots = f3.spots(); window.__begin(X); X.t = 0; X.dt = 0; X.log = []; window.__shot(0, X);
  window.__frame = (dt, pic) => { quiet = false; X.pic = pic; window.__snd.t = X.t; X.step(dt * (window.__slow?.(X.t) ?? s.speed ?? 1)); X.t += dt; return pic ? f3.stage.three.domElement.toDataURL('image/jpeg', pic) : null; };
  return JSON.stringify({ at: t.toFixed(1), ships: f3.state.ships, high: f3.state.high, kinds: f3.state.kinds, sky: X.sky.has, size: [f3.stage.three.domElement.width, f3.stage.three.domElement.height], mem: Object.keys(X.mem) });
}, { ...shot, cam: null, begin: null, until: null }));
const want = mode === 'stills' ? new Set(times.split(',').map((t) => Math.round(t * FPS))) : null, N = want ? Math.max(...want) + 1 : Math.round(shot.secs * FPS), t0 = Date.now();
for (let i = 0; i < N; i++) { const pic = !want || want.has(i), d = await p.evaluate(([dt, q]) => window.__frame(dt, q), [1 / FPS, pic ? Q : 0]); if (pic) writeFileSync(`${out}/${name}-${String(i).padStart(4, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
console.log(name, N, 'frames', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(await p.evaluate(() => { const c = {}; for (const [k] of X.log) c[k] = (c[k] ?? 0) + 1; return [c, X.log.filter(([k]) => k === 'big' || k === 'jump').slice(0, 12), X.f3.state.ships]; })));
if (!want) { const w = await p.evaluate(async () => { const a = await window.__snd.off.startRendering(), L = a.getChannelData(0), R = a.getChannelData(1), o = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); writeFileSync(`${out}/${name}.pcm`, Buffer.from(w, 'base64')); }
await b.close(); srv.close(); process.exit(0);
