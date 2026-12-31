// Our films (games/film.html, docs/opening-film.md) as files, drawn picture by picture without a graphics card:
//   PW_MODULES=<folder>/node_modules node tools/film/film.mjs video  <opening|battle|pirates|newyear|concert> <out folder> [--workers 4] [--width 3840] [--shots 0,3] [--fps 24]
//        one small video a shot (one that is there already is kept, so it goes on where it stopped), then all with the film's sound: <out>/<film>.mp4
//   ... film.mjs stills <film> <out folder> [--width 1280] [--shots 0,3]     one picture of each shot, two of long ones, for a look by eye
//   ... film.mjs info   <film> <out.json>                                     its shots, blows and voices in seconds, for score.py
//   --gpu: drawn by the computer's graphics chip (Phex's PC has an Intel one), many times faster; the pictures look the same, compare one still first
// A worker takes about 2.7 GB of memory at 3840: four at most on Phex's PC. Needs ffmpeg (video).
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; };
const gpu = args.includes('--gpu') && !!args.splice(args.indexOf('--gpu'), 1), workers = opt('workers', '4'), wide = opt('width'), some = opt('shots'), rate = opt('fps', '24'), [mode, film, out] = args, mods = process.env.PW_MODULES, FPS = +rate, W = +(wide ?? (mode === 'video' ? 3840 : 1280)), H = W / 2;
if (!['video', 'stills', 'info'].includes(mode) || !['opening', 'battle', 'pirates', 'newyear', 'concert'].includes(film) || !out || !mods) { console.error('See the top of this file.'); process.exit(1); }
const { chromium } = createRequire(path.resolve(mods, 'x.js'))('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1'); await new Promise((o) => server.on('listening', o));
if (mode !== 'info') fs.mkdirSync(mode === 'video' ? path.join(out, 'shots') : out, { recursive: true });
async function open() {
  const b = await chromium.launch({ args: [...(gpu ? ['--use-angle=gl-egl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route('https://cdn.jsdelivr.net/npm/**', (r) => r.fulfill({ path: path.join(mods, new URL(r.request().url()).pathname.replace(/^\/npm\//, '').replace(/@[\d.]+\//, '/')), contentType: 'text/javascript' }));
  p.on('pageerror', (e) => { console.log('PAGE ERROR', e.message); process.exit(1); }); p.setDefaultTimeout(600000);
  await p.goto(`http://127.0.0.1:${server.address().port}/games/film.html?film=${film}&still=1&mute=1&px=1`); await p.waitForFunction(() => window.__cut?.ready || window.__cut?.error); const bad = await p.evaluate(() => __cut.error); if (bad) throw new Error(bad);
  return { b, p };
}
const first = await open(), info = await first.p.evaluate(() => ({ secs: __cut.cut.secs, from: __cut.cut.shots.map((s) => s.from) }));
if (mode === 'info') {
  fs.writeFileSync(out, JSON.stringify(await first.p.evaluate(async () => {
    const V = await import('/src/chars/voice.js'), voices = {};
    for (const s of __cut.cut.shots) for (const [, id, text, far] of s.lines ?? []) { const b = await (await fetch(V.voiceUrl(id, text, '/'))).arrayBuffer(); voices[text] = [(await new OfflineAudioContext(1, 48000, 48000).decodeAudioData(b)).duration, V.voiceUrl(id, text, ''), far]; }
    const blow = (h) => ({ t: h.t, n: h.n, kind: h.kind, power: h.power });
    return { secs: __cut.cut.secs, booms: __cut.intro.party?.BOOMS, shots: __cut.cut.shots.map(({ cam, ...s }) => s), deck: __cut.intro.armada?.sets.battle.chapters.deck?.hits.map(blow) ?? [], hits: __cut.cut.hits.map(blow), voices };
  }))); console.log(`${film}: ${info.secs.toFixed(2)} s, ${info.from.length} shots`); process.exit(0);
}
const only = some ? some.split(',').map(Number) : null;
if (mode === 'stills') {
  const shots = await first.p.evaluate(() => __cut.cut.shots.map((s) => ({ from: s.from, secs: s.secs, beats: s.beats, none: s.black && !s.logo })));
  for (const [i, s] of shots.entries()) if (!s.none && (!only || only.includes(i))) for (const k of s.beats > 3 ? [0.3, 0.85] : [0.55]) {
    await first.p.evaluate((t) => { for (let n = 0; n < 3; n++) __cut.paint(t, 0.05); }, s.from + s.secs * k); await first.p.screenshot({ path: path.join(out, `${String(i).padStart(2, '0')}-${k}.jpg`), type: 'jpeg', quality: 92, timeout: 600000 });
  }
  console.log('stills in', out); process.exit(0);
}
const at = [...info.from.map((s) => Math.ceil(s * FPS - 1e-6)), Math.round(info.secs * FPS)], file = (i) => path.join(out, 'shots', `${String(i).padStart(2, '0')}.mp4`);
const todo = info.from.map((_, i) => i).filter((i) => at[i + 1] > at[i] && !fs.existsSync(file(i)) && (!only || only.includes(i))).sort((a, b) => (at[b + 1] - at[b]) - (at[a + 1] - at[a]));
let done = 0; const all = todo.reduce((n, i) => n + at[i + 1] - at[i], 0), began = Date.now(); console.log(`${todo.length} shots, ${all} pictures to draw, ${workers} at once`);
async function work({ b, p }) {
  for (let i; (i = todo.shift()) !== undefined;) {
    await p.evaluate((t) => { for (let k = 0; k < 8; k++) __cut.paint(t, 0.12); }, at[i] / FPS); // the faces settle before the cut
    const tmp = file(i).replace('.mp4', '.part.mp4'), ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '2', '-g', String(FPS), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', tmp], { stdio: ['pipe', 'inherit', 'inherit'] }), end = new Promise((o) => ff.on('close', o));
    for (let f = at[i]; f < at[i + 1]; f++) { // a display canvas with nothing on it kept showing the last labels in turns: one unseen dot and two frames of waiting bring it up to date
      await p.evaluate(async ([t, dt]) => { __cut.paint(t, dt); const g = document.getElementById('sign').getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.01)'; g.fillRect(0, 0, 1, 1); for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame); }, [f / FPS, 1 / FPS]); const pic = await p.screenshot({ type: 'jpeg', quality: 96, timeout: 600000 }); if (!ff.stdin.write(pic)) await new Promise((o) => ff.stdin.once('drain', o)); done++; }
    ff.stdin.end(); if (await end) throw new Error(`ffmpeg failed on shot ${i}`); fs.renameSync(tmp, file(i));
    const m = (Date.now() - began) / 60000; console.log(`shot ${i} done, ${done}/${all} pictures, ${m.toFixed(1)} min, about ${(m / done * (all - done)).toFixed(0)} min left`);
  }
  await b.close();
}
await Promise.all([work(first), ...Array.from({ length: +workers - 1 }, async () => work(await open()))]); server.close();
if (!only) {
  const list = path.join(out, 'list.txt'); fs.writeFileSync(list, info.from.map((_, i) => i).filter((i) => at[i + 1] > at[i]).map((i) => `file '${path.resolve(file(i))}'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', path.join(root, `media/films/${film}.mp3`), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', path.join(out, `${film}.mp4`)], { stdio: 'inherit' }); console.log('joined:', path.join(out, `${film}.mp4`));
}
process.exit(0);
