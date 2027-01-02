// The tools that talk to other services, with those services made up (docs/tools.md): video clips and music from Sogni are sent once and
// fetched once, a refused one is said; the YouTube upload has its own test, run from here too.
//   node tests/tools-test.mjs        needs python3 and curl; no browser, no key. GitHub: .github/workflows/checks.yml
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), T = mkdtempSync(join(tmpdir(), 'tools-'));
let count = 0, failed = 0; const check = (n, ok, more = '') => { count++; if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}${ok ? '' : `\n     ${more}`}`); };
const srv = createServer((q, r) => r.end('media ' + q.url)); await new Promise((o) => srv.listen(0, '127.0.0.1', o));

// a made-up client: writes down what it is asked, refuses the prompt "no"
const fake = join(T, 'node_modules/@sogni-ai/sogni-client'); mkdirSync(fake, { recursive: true });
writeFileSync(join(fake, 'package.json'), '{"name":"@sogni-ai/sogni-client","type":"module","main":"i.js"}');
writeFileSync(join(fake, 'i.js'), `import { appendFileSync } from 'node:fs'; let n = 0; const log = (o) => appendFileSync(process.env.LOG, JSON.stringify(o) + '\\n');
export const SogniClient = { createInstance: async (o) => { log({ open: o.network ?? 'none', socket: !o.disableSocket }); return { projects: { waitForModels: async () => {},
  create: async (p) => { log({ create: { ...p, referenceImage: p.referenceImage?.length } }); return { id: p.type + n++, waitForCompletion: () => p.positivePrompt === 'no' ? Promise.reject(new Error('refused')) : new Promise(() => {}) }; },
  getResult: async (id) => ({ status: 'done', jobs: [{ url: process.env.AT + '/' + id }] }) } }; } };`);
writeFileSync(join(T, 'first.png'), 'picture'); const out = join(T, 'out'), log = join(T, 'log');
writeFileSync(join(T, 'jobs.json'), JSON.stringify({ fly: { model: 'm', first: join(T, 'first.png'), prompt: 'It flies' }, song: { music: 'Calm', secs: 60, bpm: 84, key: 'F major' }, bad: { model: 'm', first: join(T, 'first.png'), prompt: 'no' } }));
const run = (...a) => new Promise((o) => { writeFileSync(log, ''); let s = ''; const env = { PATH: process.env.PATH, SOGNI_API_KEY: 'k', LOG: log, AT: `http://127.0.0.1:${srv.address().port}` };
  const p = spawn(process.execPath, [join(ROOT, 'tools/model-kit/sogni-clips.mjs'), '--modules', join(T, 'node_modules'), ...a], { env }); p.stdout.on('data', (d) => (s += d)); p.stderr.on('data', (d) => (s += d)); p.on('close', (code) => o({ code, s, log: readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) })); });
let r = await run('send', join(T, 'jobs.json'), out); const made = r.log.filter((l) => l.create).map((l) => l.create);
check('Sogni: a clip and music are sent, on the subscription and the slow network', made.length === 3 && made.every((p) => p.billingMode === 'subscription') && r.log[0]?.open === 'relaxed' && made[0].referenceImage === 7 && made[1].type === 'audio' && made[1].duration === 60, r.s);
check('a refused one is said, and the run ends with 1', r.code === 1 && /bad FAILED refused/.test(r.s), r.s);
r = await run('send', join(T, 'jobs.json'), out); check('sent again: only the refused one', r.log.filter((l) => l.create).length === 1, r.s);
r = await run('get', out); check('fetched without a connection, as mp4 and mp3', r.code === 0 && r.log[0]?.socket === false && readFileSync(join(out, 'fly.mp4'), 'utf8').startsWith('media') && existsSync(join(out, 'song.mp3')), r.s);

// the apps' big files, with a made-up GitHub: a folder a release, which refuses more than CAP files as the real one does
const gh = join(T, 'gh'), bin = join(T, 'bin'), big = join(T, 'big'); for (const d of [gh, bin, big]) mkdirSync(d);
writeFileSync(join(bin, 'gh'), `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2), at = (t) => process.env.GH + '/' + t, die = (s) => { console.error(s); process.exit(1); };
if (a[0] === 'api') { const tag = a[1].match(/tags\\/(.+)$/)?.[1]; if (process.env.DOWN) die('HTTP 502');
  if (tag) fs.existsSync(at(tag)) ? console.log(tag) : die('gh: Not Found (HTTP 404)');
  else { const [, t, p] = a[1].match(/releases\\/([^/]+)\\/assets.*page=(\\d+)$/); console.log(fs.readdirSync(at(t)).slice((p - 1) * 100, p * 100).map((f) => f + ' ' + fs.statSync(at(t) + '/' + f).size).join('\\n')); }
} else if (a[1] === 'create') fs.mkdirSync(at(a[2]));
else { if (fs.readdirSync(at(a[2])).length >= +process.env.CAP) die('HTTP 422'); fs.copyFileSync(a[3], at(a[2]) + '/' + a[3].split('/').pop()); }`, { mode: 0o755 });
const up = (env = {}) => { const p = spawnSync('bash', [join(ROOT, 'android/tools/upload-res.sh'), big], { encoding: 'utf8', env: { PATH: `${bin}:${process.env.PATH}`, GH: gh, CAP: 1000, RES_FULL: 150, ...env } }); return { code: p.status, s: p.stdout + p.stderr }; };
const held = (t) => (existsSync(join(gh, t)) ? readdirSync(join(gh, t)) : []);
mkdirSync(join(gh, 'res')); for (let i = 0; i < 148; i++) writeFileSync(join(gh, 'res', `old${i}`), 'o');
for (const n of ['a', 'b', 'c', 'd']) writeFileSync(join(big, n), n); writeFileSync(join(big, 'old3'), 'o');
let u = up({ DOWN: 1 }); check('big files: no list from GitHub, nothing is sent and no app goes out', u.code !== 0 && held('res').length === 148, u.s);
u = up(); check('a full release: what no longer fits goes into the next one', u.code === 0 && held('res').length === 150 && held('res-2').join() === 'c,d', u.s);
u = up(); check('sent again: nothing, both releases count', u.code === 0 && /^0 uploaded, 152 files/m.test(u.s), u.s);
writeFileSync(join(big, 'e'), 'e'); u = up({ CAP: 1 }); check('a refused file stops the build', u.code === 1 && /missing in the releases: e/.test(u.s), u.s);
const tagsOf = (f, re) => readFileSync(join(ROOT, f), 'utf8').match(re)[1].match(/res-\d+/g).join();
check('the app looks in the same releases as the upload fills', tagsOf('android/tools/upload-res.sh', /^tags=\((.*)\)/m) === tagsOf('android/shell/src/main/java/com/phex/dotface/ResFiles.java', /TAGS = \{(.*?)\}/));
// a sky shaped in the System designer, for the players: only the sky of the file, under the system's seed
const { wrap, write } = await import('../src/studio/file.js'), { buildGalaxy } = await import('../games/lms/galaxy.js'), { systemFrom } = await import('../games/lms/system-design.js');
const gal = buildGalaxy(1), shaped = { ...systemFrom(gal, 7), sky: { kind: 'pillars', seed: 5, hue: 0.4, dark: 0.9, junk: 'x' } }, sysFile = join(T, 'sys.json'), skies = join(T, 'skies.mjs');
const putSky = (content, ...a) => { writeFileSync(sysFile, write(wrap('system', content, { id: 's', title: 'Seven', base: { seed: 1, system: 7 } }))); const p = spawnSync(process.execPath, [join(ROOT, 'tools/studio/put-sky.mjs'), ...a, sysFile], { encoding: 'utf8', env: { ...process.env, PUT_SKY_TO: skies } }); return { code: p.status, s: p.stdout + p.stderr }; };
let k = putSky(shaped); const own = (await import(skies)).OWN_SKIES[gal.systems[7].seed];
check('a shaped sky goes to the players under its system\'s seed, and nothing else of the file', k.code === 0 && own?.kind === 'pillars' && own.seed === 5 && own.hue === 0.4 && own.dark === 0.9 && !('junk' in own), k.s + JSON.stringify(own));
k = putSky(shaped, '--out'); check('taken out again: the game\'s own', k.code === 0 && !readFileSync(skies, 'utf8').includes(`${gal.systems[7].seed}:`), k.s);
// a story written in the Character designer, into the game's files: the same again changes nothing, one line changes only what belongs to it
{ const P = await import('../tools/story-put.mjs'), { madeTale } = await import('../src/story/tale.js'), { CREW_STORIES } = await import('../src/story/crew-stories.js'), { FUTURE_CALLS } = await import('../src/story/future-calls.js'), file = (f) => readFileSync(join(ROOT, f), 'utf8');
  const story = file('src/story/crew-stories.js'), call = file('src/story/future-calls.js'), core = file('src/story/crew-cores.js'), mood = file('src/chars/voices/moods.js'), app = file('android/lms/build.gradle.kts'), ENDS = ['  ].map(Object.freeze)),', '  }),'];
  const odd = Object.keys(CREW_STORIES).filter((id) => { const x = madeTale(id); return P.putEntry(story, id, P.storyText(id, x), ENDS[0]) !== story || P.putEntry(call, id, P.callText(id, x), ENDS[1]) !== call || P.putCore(core, id, x.core) !== core; });
  check('a story put in as it is leaves the files as they are, the app\'s lists of voices too', !odd.length && P.putVoices(app, CREW_STORIES, FUTURE_CALLS) === app, odd.join());
  const load = async (text, name) => { const f = join(T, name); writeFileSync(f, text); return import(f); }, x = madeTale('delinda'); x.chapters = [{ title: 'It\'s home', call: 'Look.', lines: [{ text: 'I\'m here \\ now.', mood: 'joy' }] }]; x.again = ['No hurry.'];
  const S = await load(P.putEntry(story, 'delinda', P.storyText('delinda', x), ENDS[0]), 'a.mjs'), C = await load(P.putEntry(call, 'delinda', P.callText('delinda', x), ENDS[1]), 'b.mjs'); check('somebody new comes last, quotes and all', S.TELLERS.at(-1) === 'delinda' && S.CREW_STORIES.delinda[0].title === 'It\'s home' && S.CREW_STORIES.delinda[0].lines[0] === 'I\'m here \\ now.' && C.futureCall('delinda', 1) === 'Look.' && S.TELLERS.length === Object.keys(CREW_STORIES).length + 1);
  const [a, b] = CREW_STORIES.mechanic[0].lines, M = (await load(P.putMoods(mood, new Map([[a, 'joy'], [b, 'joy']]), new Map([['New one', 'fear'], [b, 'anger']]), new Set()), 'c.mjs')).LINE_MOODS; check('moods: a line that is gone goes, a new one comes, the rest stays', !(a in M) && M['New one'] === 'fear' && M[b] === 'anger' && Object.keys(M).length === Object.keys((await import('../src/chars/voices/moods.js')).LINE_MOODS).length);
  const f = join(T, 'nova.json'), y = madeTale('mechanic'), put = () => { writeFileSync(f, JSON.stringify({ kind: 'pointella-character', form: 1, base: { who: 'mechanic' }, character: {}, tale: y })); return spawnSync(process.execPath, [join(ROOT, 'tools/story-put.mjs'), '--check', f], { encoding: 'utf8' }); };
  y.chapters[0].lines[0].text = 'A new line.'; let z = put(); check('it says what is left to record and to translate', z.status === 0 && /1 lines to record, 1 texts to translate/.test(z.stdout), z.stdout + z.stderr); y.chapters[0].title = ''; z = put(); check('a story with something missing is not put in', z.status === 1 && /WRONG.*no title/.test(z.stdout), z.stdout + z.stderr); }
srv.close(); rmSync(T, { recursive: true, force: true });

const y = spawnSync('python3', [join(ROOT, 'tools/youtube/test-upload.py')], { encoding: 'utf8' }); check('YouTube: the upload against a made-up YouTube', y.status === 0, y.stdout + y.stderr);
console.log(`${count} checks, ${failed ? `${failed} FAILED` : 'all passed'}`); process.exitCode = failed ? 1 : 0;
