// Your own character model from Sogni, in one go (docs/model-kit.md, "A character of your own"):
//
//   node character.mjs --help      says how to use it (HELP below)
//
// It makes two pictures, you pick one, and it becomes a 3D model (.glb, no skeleton) with a page to turn it around in.
// Needs Node 22 or newer. This file and join.mjs beside it are enough: the first run fetches Sogni's own library into ~/.sogni-character.
// The key comes from SOGNI_API_KEY, else it asks and does not save it. Everything runs on the subscription, so no
// Spark is spent: when the subscription does not cover a job, the job fails.
const LIB = '@sogni-ai/sogni-client', LIB_VERSION = '5.112.0', VIEWER = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js';
// minutes: `again` until another job is started beside one that does not answer (single jobs hang on the slow network
// while a new one is there in a minute or two), `limit` until it gives up
const WAIT = { fast: { again: 2, limit: 10 }, relaxed: { again: 4, limit: 25 } }, MODEL_AGAIN = 7, GRACE = 1.5;
/** The name this program signs in with: the same one every run, since Sogni refuses an address with too many different
 *  ones a day (4061). Only one program at a time per name: a second one beside it gets its own with SOGNI_APP_ID. */
export const appId = (tool) => globalThis.process?.env?.SOGNI_APP_ID || `pointella-${tool}`;
/** Sogni's picture models that fit, the first is the usual one: only ones that both networks have and that need no paid
 *  Spark. `slow`: its own id on the slow network. The 3D step has no choice: Sogni makes models with Pixal3D only, from one picture or from four sides (`--views`). */
export const MODELS = {
  picture: [
    { name: 'qwen', id: 'qwen_image_edit_2511_fp8_lightning', slow: 'qwen_image_edit_2511_lightning_8bit', steps: 4, guidance: 1, about: 'Qwen Image Edit Lightning, quick (the usual one)' },
    { name: 'qwen-best', id: 'qwen_image_edit_2511_fp8', steps: 20, guidance: 4, about: 'Qwen Image Edit, all its steps: slower, finer' },
    { name: 'krea', id: 'krea2_identity_edit_v2', steps: 8, guidance: 1, about: 'Krea 2 Identity Edit: made to keep a person while the pose changes' },
    { name: 'flux', id: 'flux3_image_klein_sd_int8_convrot', steps: 16, guidance: 1, about: 'FLUX 3 Klein' },
    { name: 'db-krea', id: 'dark_beast_krea2_fp8', steps: 16, guidance: 1, about: 'Dark Beast KREA 2' }],
  words: [
    { name: 'zimage', id: 'z_image_turbo_bf16', steps: 8, guidance: 1, about: 'Z-Image Turbo, quick (the usual one)' },
    { name: 'zimage-best', id: 'z_image_bf16', steps: 25, guidance: 4, about: 'Z-Image, all its steps: slower, finer' },
    { name: 'krea', id: 'krea2_turbo_fp8_scaled', down: true, steps: 8, guidance: 1, about: 'Krea 2 Turbo' },
    { name: 'qwen', id: 'qwen_image_2512_fp8_lightning', steps: 4, guidance: 1, about: 'Qwen Image Lightning' },
    { name: 'flux', id: 'flux3_image_klein_sd_int8_convrot', steps: 16, guidance: 1, about: 'FLUX 3 Klein' },
    { name: 'db-krea', id: 'dark_beast_krea2_fp8', steps: 16, guidance: 1, about: 'Dark Beast KREA 2' }] };
/** The quality settings as named sets, one name for the whole way from picture to model (`--pipeline`, here and in sogni.mjs).
 *  Another purpose is another entry. `picture`: which picture models it starts with; `model`: Pixal3D's settings, at most
 *  700 000 triangles and 4096 / 2048 / 1024 (colour, normals, shadows in the folds);
 *  `head`: a second, large picture of the head is laid onto the model's face (join.mjs). */
export const PIPELINES = {
  default: { about: 'our usual settings, for the game: quick, about 20 MB', picture: { picture: 'qwen', words: 'zimage' }, model: { shapeResolution: 1536, meshTargetFaces: 300000, textureSize: 2048, normalMapSize: 1024, ambientOcclusionSize: 512 } },
  high: { about: 'everything at its best and a sharp head, for renders and close-ups: slower, about 65 MB', head: true, picture: { picture: 'qwen-best', words: 'zimage' }, model: { shapeResolution: 1536, meshTargetFaces: 700000, textureSize: 4096, normalMapSize: 2048, ambientOcclusionSize: 1024 } } };
const pipelines = () => Object.entries(PIPELINES).map(([k, p]) => `${k.padEnd(9)} ${p.about}`);
/** A model by its name or its number in the list; nothing typed is the usual one, undefined when there is none like it. */
export const findModel = (list, s) => (s ? list.find((m, i) => m.name === s.toLowerCase() || String(i + 1) === s) : list[0]);
const listed = (list) => list.map((m, i) => `  ${i + 1}  ${m.name.padEnd(12)} ${m.about}`).join('\n');

const FACE = 'Head straight and level. Neutral, relaxed face, eyes open looking straight ahead with clearly visible irises, lips slightly parted. Hair clear of the eyes and mouth, nothing in front of the mouth or chin.';
const GROUND = 'Plain light grey background, soft even studio light, no cast shadows, no props, no text, sharp focus.';
const ARMS = 'arms straight and held out from the body at about 45 degrees, palms facing the thighs, fingers relaxed and apart,';
// Krea from words raises the arms to the camera with that; this in turn makes Z-Image put the hands on the hips (2026-12-22)
const ARMS_DOWN = 'both arms hang down, straight and relaxed, held a little away from the sides, with a clear gap between arms and body; the hands hang beside the thighs and touch nothing, palms facing the thighs, fingers relaxed and apart; the arms are not raised, not bent and do not reach forward;';
const BODY = (arms) => `standing in an A-pose, facing the camera directly: ${arms} feet shoulder-width apart. ${FACE} The whole body in frame from the hair to the soles, with margin all round. ${GROUND}`;
// framed as the head is cut out of the whole picture
const BUST = `close-up of the head, the neck and the tops of both shoulders with the whole collar, seen exactly from the front, the whole head with all of its hair in frame, with margin above it. ${FACE} ${GROUND}`;
const HEAD = `close-up of the head and neck only, seen exactly from the front, the whole head with all of its hair in frame, with margin all round. ${FACE} ${GROUND}`;

// "3D character" made cartoon figures: words get a photo look, unless they name a look themselves; a picture keeps its own
const LOOK = /cartoon|anime|comic|pixar|toon|chibi|styli[sz]ed|low.?poly|clay|painted|drawn|drawing|\bstyle\b|realis/i, PHOTO = ' Photorealistic studio photograph of a real person, natural skin, realistic proportions.';

/** What --help says, and what comes before the first question when nothing was typed. */
export const HELP = `Make your own character model with Sogni.

  node character.mjs photo.jpg                       from a picture (.png, .jpg, .webp)
  node character.mjs "an old sea captain, red coat"  from a description
  node character.mjs                                 it asks

Options:
  --change "blue jacket"  what should be different from the picture
  --pipeline <name>       the quality, all settings in one name:
${pipelines().map((l) => `                            ${l}`).join('\n')}
  --model <name>          which model makes the pictures
  --models                list those models and stop
  --views                 makes the left, back and right side too, and the model from all four
  --continue <folder>     builds the model from the pictures picked there with --views
  --head                  only the head: a better face for close-ups
  --as-is                 the picture is ready (A-pose, plain ground): straight to 3D
  --fast                  pictures and model on Sogni's fast network, as long as the day's share lasts
                          (else the slow one makes all but a model from four sides, which it can't)
  --slow                  never the fast network, not for four sides either
  --out <folder>          where the files go (else sogni-characters in your home folder)
  --help                  this text

When it asks which picture: its number, r = new ones, m = another model, q = stop, or type what to change.
Look at the arms before you pick: they should hang down, a little away from the body.
It uses your Sogni subscription only, never Spark.
`;

/** What was typed, sorted out. `error` says what is wrong with it. */
export function readArgs(argv) {
  const o = { input: '', change: '', out: '', continue: '', head: false, asIs: false, slow: false, fast: false, model: '', pipeline: 'default', views: false, models: false, help: false, error: '' }, words = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--head') o.head = true; else if (a === '--views') o.views = true; else if (a === '--as-is') o.asIs = true; else if (a === '--slow') o.slow = true; else if (a === '--fast') o.fast = true; else if (a === '--models') o.models = true; else if (a === '--help' || a === '-h') o.help = true;
    else if (a === '--change' || a === '--out' || a === '--continue' || a === '--model' || a === '--pipeline') { if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) o.error = `${a} needs something after it`; else o[a.slice(2)] = argv[++i]; }
    else if (a.startsWith('--')) o.error = `I don't know ${a}`; else words.push(a);
  }
  if (o.slow && o.fast) o.error ||= '--slow or --fast, not both';
  if (o.views && o.head) o.error ||= '--views is for a whole body, not for --head';
  if (o.views && o.model.toLowerCase() === 'db-krea') o.error ||= '--views does not go with db-krea';
  o.input = words.join(' ').trim(); if (o.continue && (o.input || o.head || o.asIs || o.views)) o.error ||= '--continue takes the pictures from its folder: only --slow or --fast goes with it'; return o;
}
export const isPicture = (s) => /\.(png|jpe?g|webp)$/i.test(s);

/** The question to Sogni for the pictures. `picture`: the bytes, or null for a character from words. */
export function askPictures({ picture, words = '', change = '', head = false, bust = false, net = 'fast', model = '' }) {
  const m = findModel(picture ? MODELS.picture : MODELS.words, model);
  const size = head || bust ? { width: 1024, height: 1024 } : { width: 1024, height: 1536 }, pose = bust ? BUST : head ? HEAD : BODY(m.down ? ARMS_DOWN : ARMS);
  const but = change ? ` Change only this: ${change.trim().replace(/\.$/, '')}.` : '', common = { ...size, sizePreset: 'custom', numberOfMedia: 1, modelId: (net === 'relaxed' && m.slow) || m.id, steps: m.steps, guidance: m.guidance };
  if (!picture) return { ...common, positivePrompt: `${words.trim().replace(/\.$/, '')}, one single person, ${pose}${LOOK.test(`${words} ${change}`) ? '' : PHOTO}${but}` };
  return { ...common, contextImages: [picture], positivePrompt: `The same person as in picture 1, with exactly the same face, hair, build, clothes, gear and colours and in the same style as picture 1, ${pose}${but}` };
}
/** The other three sides, by the name Pixal3D gives them: the person's own left and right, not the viewer's. */
export const VIEWS = { left: 'turned a quarter so that the camera sees exactly the left side of the body: a pure profile, the nose points to the left edge of the picture, only the left ear and the left arm are in front',
  back: 'seen exactly from behind: the back of the head with all of the hair, the back, the heels; the face is not visible',
  right: 'turned a quarter so that the camera sees exactly the right side of the body: a pure profile, the nose points to the right edge of the picture, only the right ear and the right arm are in front' };
/** The question to Sogni for one of these sides of the picked picture. */
export function askView({ picture, side, change = '', net = 'fast', model = '' }) {
  const { contextImages, positivePrompt, ...rest } = askPictures({ picture, net, model });
  return { ...rest, contextImages, positivePrompt: `The same person as in picture 1, ${VIEWS[side]}. Exactly the same face, hair, build, clothes, gear and colours. The same standing pose as in picture 1, the arms and legs are not moved. The camera is at the same height and the same distance: the person is exactly as tall in the picture as in picture 1, the whole body from the hair to the soles. ${GROUND}${change ? ` Change only this: ${change.trim().replace(/\.$/, '')}.` : ''}` };
}
/** The question to Sogni for the model, with the settings of a pipeline. With `views` { left, back, right } it is made from all four sides. */
export const askModel = (picture, pipeline = 'default', views = null) => ({ modelId: views ? 'pixal3d_multiview_int8_i23d' : 'pixal3d_int8_i23d', startingImage: picture, ...(views && { leftViewImage: views.left, backViewImage: views.back, rightViewImage: views.right }), positivePrompt: '', numberOfMedia: 1, ...PIPELINES[pipeline].model });

/** Does this run set a sharp head on the body? Not on a body made with db-krea. */
export const sharpHead = (pipeline, model) => !!PIPELINES[pipeline].head && model !== 'db-krea';
/** A run with a sharp head or with four views keeps Sogni's content filter on for all its jobs: a likeness this close is not for unfiltered pictures. */
export const filtered = (question, pipeline, model, views = false) => (views || sharpHead(pipeline, model) ? { ...question, disableNSFWFilter: false } : question);

/** The answer to "which one?": { pick }, { again, change }, { models }, { stop }, or {} when it says nothing. */
export function readChoice(text, count) {
  const s = text.trim(), n = Number(s);
  if (!s) return {}; if (/^(q|quit|stop)$/i.test(s)) return { stop: true }; if (/^(m|model)$/i.test(s)) return { models: true }; if (/^(r|again)$/i.test(s)) return { again: true, change: '' };
  if (/^\d+$/.test(s)) return n >= 1 && n <= count ? { pick: n - 1 } : {};
  return { again: true, change: s };
}
/** A failure in plain words. `slow`: worth another try on the slow network. */
export function explain(e) {
  const code = e?.code ?? e?.payload?.errorCode ?? e?.originalCode, m = String(e?.message ?? e);
  if (code === 4028 || /too many accounts/i.test(m)) return { text: 'Sogni says too many programs use this account right now. Close the others, or wait a minute, and start again.', slow: false };
  if (code === 4078) return { text: 'the subscription does not cover this job. Nothing was charged.', slow: true };
  if (code === 4080) return { text: 'the subscription\'s renewal payment is still open at Sogni. Nothing was charged.', slow: false };
  if (code === 4079) return { text: 'too many jobs are running on the subscription already. Try again when they are done.', slow: false };
  if (code === 4021 || e?.status === 401 || e?.status === 403 || /api.?key|unauthori[sz]ed/i.test(m)) return { text: `Sogni did not accept the key (${m}).`, slow: false };
  if (/fair.?use/i.test(m)) return { text: 'today\'s share of the fast network is used up.', slow: true }; // Sogni's own words offer to pay with Spark here
  return { text: m, slow: true };
}
/** Is it a whole .glb with a body and its colours in it? { ok, why, triangles, pictures } */
export function checkModel(bytes) {
  const no = (why) => ({ ok: false, why, triangles: 0, pictures: 0 }), v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) return no('it is not a .glb file');
  if (v.getUint32(8, true) !== bytes.byteLength) return no('a part of it is missing');
  let g; try { g = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + v.getUint32(12, true)))); } catch { return no('its contents cannot be read'); }
  const triangles = (g.meshes ?? []).flatMap((m) => m.primitives).reduce((n, p) => n + (g.accessors?.[p.indices ?? p.attributes.POSITION]?.count ?? 0) / 3, 0), pictures = g.images?.length ?? 0;
  if (!triangles) return no('there is no body in it'); if (!pictures) return no('it has no colours');
  return { ok: true, why: '', triangles: Math.round(triangles), pictures };
}
/** Several jobs for the same thing, some of which may hang: `start()` gives { done: a promise, cancel }. Takes the first `want`
 *  answers. A new job goes beside the silent ones each `again` ms, at most `extra` of them. With one answer in, the rest
 *  gets `grace` ms more. Fails when every job failed, or when nothing came in `limit` ms. */
export function gather({ start, want, again, extra = 2, grace, limit, got = () => {} }) {
  return new Promise((done, fail) => {
    const files = [], jobs = new Set(), timers = []; let over = false, spare = extra, first = null;
    const end = (error) => { if (over) return; over = true; timers.forEach(clearTimeout); clearInterval(beat); for (const j of jobs) j.cancel(); if (files.length) done(files); else fail(error); };
    const add = () => {
      const j = start(); jobs.add(j);
      j.done.then((f) => { jobs.delete(j); if (over) return; files.push(f); got(files.length); if (files.length >= want) end(); else if (!jobs.size) end(); else if (files.length === 1) timers.push(setTimeout(end, grace)); },
        (e) => { jobs.delete(j); first ??= e; if (!over && !jobs.size) end(first); });
    };
    const beat = setInterval(() => { if (spare > 0) { spare--; add(); } }, again);
    timers.push(setTimeout(() => end(new Error(`no answer after ${Math.round(limit / 6e4)} minutes, the job was stuck`)), limit));
    for (let i = 0; i < want; i++) add();
  });
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** A page with the model inside it: opens with a double click, turns with a drag. */
export const viewPage = (name, glb64) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(name)}</title>
<style>html,body{margin:0;height:100%;background:#0b1020}model-viewer{width:100%;height:100%}</style>
<script type="module" src="${VIEWER}"></script>
<model-viewer camera-controls auto-rotate tone-mapping="neutral" exposure="1.2" alt="${esc(name)}" src="data:model/gltf-binary;base64,${glb64}"></model-viewer>
`;

async function main() {
  const [fs, os, path, { createInterface }, { spawn, spawnSync }, { createRequire }, { pathToFileURL }, zlib] = await Promise.all(['fs', 'os', 'path', 'readline', 'child_process', 'module', 'url', 'zlib'].map((m) => import(`node:${m}`)));
  const say = (s = '') => console.log(s), stop = (s) => { throw Object.assign(new Error(s), { plain: true }); };
  if (+process.versions.node.split('.')[0] < 22) stop(`This needs Node 22 or newer, here is ${process.versions.node}: https://nodejs.org`);
  const me = path.relative(process.cwd(), process.argv[1]);
  const o = readArgs(process.argv.slice(2)); if (o.help) { say(HELP); return; }
  if (o.error) stop(`${o.error}. All options: --help`);

  if (o.models) { say(`From a picture:\n${listed(MODELS.picture)}\n\nFrom words:\n${listed(MODELS.words)}\n\nUse one with --model <name>. The 3D step is always Pixal3D.`); return; }

  // one reader for all questions; `hidden` shows nothing of what is typed
  const ask = (q, hidden = false) => new Promise((done, fail) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY }); let got = false;
    rl.question(q, (a) => { got = true; rl.close(); if (hidden) say(); done(a.trim()); });
    if (hidden) rl._writeToOutput = () => {};
    rl.on('close', () => got || fail(Object.assign(new Error('Stopped.'), { plain: true })));
  });
  const show = (f) => { // open it in the computer's own program; without a screen the path has to do
    const [c, a] = process.platform === 'darwin' ? ['open', [f]] : process.platform === 'win32' ? ['explorer', [f]] : ['xdg-open', [f]];
    try { spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch { /* the path is printed */ }
  };

  // the pictures of an earlier run with --views, picked and waiting for the model
  let kept = null; if (o.continue) {
    const at = path.resolve(o.continue), get = (n) => { const f = path.join(at, `chosen${n}.png`); return fs.existsSync(f) ? fs.readFileSync(f) : null; };
    try { kept = JSON.parse(fs.readFileSync(path.join(at, 'ready.json'), 'utf8')); } catch { stop(`There are no picked pictures in ${at}. They come from a run with --views.`); }
    kept.dir = at; kept.front = get(''); kept.face = get('-head'); kept.views = Object.fromEntries(Object.keys(VIEWS).map((k) => [k, get(`-${k}`)]));
    if (!kept.front || Object.values(kept.views).some((b) => !b)) stop(`One of the pictures in ${at} is gone: chosen.png and one for ${Object.keys(VIEWS).join(', ')} are needed.`);
    o.pipeline = kept.pipeline; o.input = kept.name; o.views = true;
  }
  if (!Object.hasOwn(PIPELINES, o.pipeline)) stop(`There is no pipeline "${o.pipeline}". These are there:\n  ${pipelines().join('\n  ')}`);
  if (process.argv.length < 3) say(HELP);
  if (!o.input) o.input = (await ask('Path of a picture, or describe the character: ')).replace(/^(['"])(.*)\1$/, '$2');
  if (!o.input) stop('Without a picture or a description there is nothing to make.');
  const fromPicture = !kept && isPicture(o.input);
  if (fromPicture && !fs.existsSync(o.input)) stop(`There is no picture at ${o.input}`);
  if (!kept && !fromPicture && fs.existsSync(o.input)) stop('The picture has to be a .png, .jpg or .webp file.');
  if (o.asIs && !fromPicture) stop('--as-is needs a picture.');
  const list = fromPicture ? MODELS.picture : MODELS.words; const picks = PIPELINES[o.pipeline].picture; let model = findModel(list, o.model || picks[fromPicture ? 'picture' : 'words']);
  if (o.views && model?.name === 'db-krea') stop('--views does not go with db-krea.');
  if (!model) stop(`There is no picture model "${o.model}" for this. These fit:\n${listed(list)}`);
  const source = fromPicture ? fs.readFileSync(o.input) : null;
  const name = (fromPicture ? path.parse(o.input).name : o.input).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'character';
  const key = process.env.SOGNI_API_KEY || await ask('Your Sogni API key (it stays hidden and is not saved): ', true);
  if (!key) stop('Without a key Sogni does not answer.');

  const home = path.join(os.homedir(), '.sogni-character'), pkg = path.join(home, 'node_modules', ...LIB.split('/'), 'package.json');
  if (!fs.existsSync(pkg) || JSON.parse(fs.readFileSync(pkg, 'utf8')).version !== LIB_VERSION) {
    say('First run: fetching Sogni\'s library…'); fs.mkdirSync(home, { recursive: true });
    const r = spawnSync('npm', ['install', '--prefix', home, '--no-audit', '--no-fund', '--loglevel=error', '--no-update-notifier', `${LIB}@${LIB_VERSION}`], { stdio: 'inherit', shell: process.platform === 'win32', cwd: home });
    if (r.status !== 0) stop('Fetching the library did not work (see above). Is npm installed and the internet there?');
  }
  const { SogniClient } = await import(pathToFileURL(createRequire(path.join(home, 'x.js')).resolve(LIB)));

  const stamp = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 19).replace('T', '-').replaceAll(':', '');
  const dir = kept?.dir ?? path.resolve(o.out || path.join(os.homedir(), 'sogni-characters', `${name}-${stamp}`)); fs.mkdirSync(dir, { recursive: true });
  say(`Pipeline ${o.pipeline}: ${PIPELINES[o.pipeline].about}`);
  if (!o.fast) say('On Sogni\'s slow network, to save the day\'s fast share. Each step can take 5 to 10 minutes there, longer when there is a queue.');
  let net = o.fast ? 'fast' : 'relaxed', client = null;
  const leave = () => { try { client?.dispose(); } catch { /* it was gone already */ } client = null; };
  const once = async (label, question, want, quick) => {
    client ??= await SogniClient.createInstance({ appId: appId('character'), network: net, apiKey: key, logLevel: 'error' });
    const c = client, dropped = new Promise((_, no) => c.apiClient.on('disconnected', (d) => d?.code >= 4000 && no(Object.assign(new Error(d.reason), { code: d.code })))); dropped.catch(() => {}); // a refused key, one connection too many; the library mends other drops itself
    await Promise.race([c.projects.waitForModels(30000), dropped]);
    const t0 = Date.now(), secs = () => Math.round((Date.now() - t0) / 1000), tty = process.stdout.isTTY; let good = false, here = 0;
    const tick = setInterval(() => tty && process.stdout.write(`\r${label}… ${secs()} s${want > 1 && here ? `, ${here} is here` : ''} `), 1000);
    if (!tty) say(`${label}…`);
    const start = () => {
      let project, gone = false;
      const run = async () => {
        project = await c.projects.create({ type: 'image', tokenType: 'spark', disableNSFWFilter: true, billingMode: 'subscription', ...question(net) });
        if (gone) { project.cancel().catch(() => {}); throw new Error('not needed any more'); }
        const [url] = (await Promise.race([project.waitForCompletion(), dropped])).filter(Boolean);
        if (!url) throw new Error('nothing came back (Sogni\'s content filter may have held it back)');
        const r = await fetch(url); if (!r.ok) throw new Error(`the download failed (${r.status})`); return Buffer.from(await r.arrayBuffer());
      };
      return { done: run(), cancel: () => { gone = true; project?.cancel().catch(() => {}); } };
    };
    try {
      const w = WAIT[net], files = await gather({ start, want, again: (quick ? w.again : MODEL_AGAIN) * 6e4, extra: quick ? 2 : 1, grace: GRACE * 6e4, limit: w.limit * 6e4, got: (n) => { here = n; } });
      good = true; return files;
    } finally { clearInterval(tick); if (tty) process.stdout.write('\r\x1b[K'); say(`${label}: ${good ? 'done' : 'failed'} after ${secs()} s`); }
  };
  const make = async (label, question, want = 1, quick = want > 1, fastOnly = false) => {
    try { return await once(label, question, want, quick); } catch (e) {
      const why = explain(e); leave(); if (net === 'relaxed' || !why.slow || fastOnly) stop(`That did not work: ${why.text}`);
      say(`The fast network did not do it: ${why.text}\nTrying the slow one, still on the subscription. Each step can take 5 to 10 minutes there, longer when there is a queue.`); net = 'relaxed';
      try { return await once(label, question, want, quick); } catch (e2) { stop(`That did not work either: ${explain(e2).text}`); }
    }
  };

  let chosen = kept?.front ?? (o.asIs ? source : null), later = false, change = o.change;
  // two pictures, a question, and again until one is taken: its bytes, or null for stop, 'skip' for no head
  const choose = async ({ picture, bust = false, tag = 'picture' }) => {
    let but = bust ? '' : change, m = bust ? findModel(MODELS.picture, picks.picture) : model; const from = bust ? MODELS.picture.filter((x) => sharpHead(o.pipeline, x.name)) : o.views ? list.filter((x) => x.name !== 'db-krea') : list;
    for (let round = 1; ; round++) {
      const pics = await make(`Making two pictures${bust ? ' of the head' : ''} (${m.name})`, (n) => filtered(askPictures({ picture, words: o.input, change: but, head: o.head, bust, net: n, model: m.name }), o.pipeline, m.name, o.views), 2);
      const files = pics.map((b, i) => { const f = path.join(dir, `${tag}-${round}-${i + 1}.png`); fs.writeFileSync(f, b); return f; });
      files.forEach((f, i) => { say(`  ${i + 1}: ${f}`); show(f); });
      if (pics.length < 2) say('  The second one is late and was left out: r makes new ones.');
      leave(); // you may look for a long time: don't hold a connection meanwhile
      for (;;) {
        const a = await ask(`Which one becomes the ${bust ? 'head' : 'model'}? ${files.map((_, i) => i + 1).join(' or ')}, r = two new ones, m = another picture model, ${bust ? 's = skip the sharp head, ' : ''}q = stop, or type what to change: `);
        if (bust && /^(s|skip)$/i.test(a)) return 'skip';
        const c = readChoice(a, files.length);
        if (c.stop) { say(`The pictures stay in ${dir}`); return null; }
        if (c.pick !== undefined) { if (!bust) model = m; return pics[c.pick]; }
        if (c.models) {
          const n = findModel(from, await ask(`${listed(from)}\nWhich one? (Enter keeps ${m.name}) `) || m.name);
          if (!n) say('That is not in the list.'); else if (n === m) say(`Still ${m.name}.`); else { m = n; break; }
          continue;
        }
        if (c.again) { if (c.change) but = [but, c.change].filter(Boolean).join('; '); break; }
      }
    }
  };
  // the other three sides of the picked picture, looked at together: { left, back, right }, or null for stop, 'skip' for the one picture only
  const sides = async (picture) => {
    let m = findModel(MODELS.picture, fromPicture ? model.name : picks.picture), todo = Object.keys(VIEWS), but = ''; const have = {}, file = {}, from = MODELS.picture.filter((x) => x.name !== 'db-krea');
    for (let round = 1; ; round++) {
      for (const side of todo) { [have[side]] = await make(`Making the ${side} side (${m.name})`, (n) => filtered(askView({ picture, side, change: but, net: n, model: m.name }), o.pipeline, m.name, true), 1, true); file[side] = path.join(dir, `view-${side}-${round}.png`); fs.writeFileSync(file[side], have[side]); say(`  ${side}: ${file[side]}`); show(file[side]); }
      leave(); todo = [];
      while (!todo.length) {
        const a = (await ask('Do they fit together: same hair, clothes, pose and size? Enter = yes, left, back or right = that one again (add what to change), m = another picture model, s = only the front picture, q = stop: ')).trim(), [, side, rest] = a.match(/^(left|back|right)\b[\s:,]*(.*)$/i) ?? [];
        if (!a || /^(y|yes)$/i.test(a)) return have; if (/^(s|skip)$/i.test(a)) return 'skip'; if (/^(q|quit|stop)$/i.test(a)) { say(`The pictures stay in ${dir}`); return null; }
        if (side) { todo = [side.toLowerCase()]; but = rest; }
        else if (/^(m|model)$/i.test(a)) { const n = findModel(from, await ask(`${listed(from)}\nWhich one? (Enter keeps ${m.name}) `) || m.name); if (n) { m = n; say(`Now ${m.name}: type left, back or right.`); } else say('That is not in the list.'); }
      }
    }
  };
  try {
    chosen ??= await choose({ picture: source }); if (!chosen) return;
    let face = kept?.face ?? null, kit = face ? await import('./join.mjs').catch(() => null) : null; if (!kit) face = null;
    if (kept) { /* all picked already */ }
    else if (PIPELINES[o.pipeline].head && !o.head && !sharpHead(o.pipeline, model.name)) say(`No sharp head with ${model.name}: the body keeps its own.`);
    else if (PIPELINES[o.pipeline].head && !o.head) {
      kit = await import('./join.mjs').catch(() => null);
      if (!kit) say('join.mjs is not beside this file, so the body gets no sharp head.');
      else {
        let near = chosen; try { near = kit.cropHead(chosen, zlib); } catch { /* another kind of picture: Sogni gets the whole one */ }
        say('Now the head, large, from the picture you chose: it is laid onto the model\'s face. Take the one that looks most like it.');
        face = await choose({ picture: Buffer.from(near), bust: true, tag: 'head' }); if (!face) return; if (face === 'skip') face = null;
      }
    }
    let views = kept?.views ?? null; if (o.views && !kept) { say('Now the other three sides, from the picture you chose.'); views = await sides(chosen); if (!views) return; if (views === 'skip') views = null; }
    if (views && !kept) { // kept, so that the model can be made later
      for (const [n, b] of [['', chosen], ['-head', face], ...Object.entries(views).map(([k, b]) => [`-${k}`, b])]) if (b) fs.writeFileSync(path.join(dir, `chosen${n}.png`), b);
      fs.writeFileSync(path.join(dir, 'ready.json'), JSON.stringify({ name, pipeline: o.pipeline }));
    }
    // Sogni had the model for four sides on its fast network only (its own count of machines, 2026-12-23: 7 there, none on the slow one)
    if (views && !o.slow) { leave(); net = 'fast'; } else if (views) {
      if (!kept) { say(`\nYour pictures are ready. Sogni builds a model from four sides on its fast network only, so do this when that is back:\n  node ${me} --continue "${dir}"`); return; }
      say('The slow network has no model for four sides: this one is made from the front picture only.'); views = null;
    }
    later = !!views;
    const model3d = async (label, picture, file) => {
      const [glb] = await make(`${label}${views ? ' from four sides' : ''} (1 to 10 minutes)`, () => filtered(askModel(picture, o.pipeline, views), o.pipeline, model.name, o.views), 1, false, !!views); fs.writeFileSync(file, glb);
      const c = checkModel(glb); if (!c.ok) stop(`Sogni sent a model that is broken: ${c.why}.`); return glb;
    };
    const file = path.join(dir, `${name}${o.head ? '-head' : ''}.glb`), page = path.join(dir, 'look.html');
    let glb = await model3d('Making the 3D model', chosen, face ? path.join(dir, `${name}-body.glb`) : file);
    if (face) {
      let why = '';
      try { say('Laying the head picture onto the model…'); const r = kit.join(glb, face, chosen, zlib); if (r.off > kit.FITS) why = 'the head picture is not the same face as the body\'s'; else glb = Buffer.from(r.glb); } catch (e) { why = e.message; }
      if (why) say(`No sharp face this time: ${why}. You get the body with its own face.`);
      fs.writeFileSync(file, glb);
    }
    const c = checkModel(glb);
    fs.writeFileSync(page, viewPage(name, glb.toString('base64'))); show(page);
    say(`\nDone. The model is whole (${c.triangles.toLocaleString('en')} triangles, ${c.pictures} pictures on it) and opens in your browser.\n  model: ${file}\n  look:  ${page}`);
  } catch (e) {
    if (e.plain && later) e.message += `\nYour pictures are kept. To try the model again:\n  node ${me} --continue "${dir}"\nWith --slow behind it the model is made from the front picture only.`;
    else if (e.plain && chosen) { const f = path.join(dir, 'chosen.png'); fs.writeFileSync(f, chosen); e.message += `\nThe picture is kept. To try only the model again:\n  node ${me} --as-is${o.head ? ' --head' : ''} "${f}"`; }
    throw e;
  } finally { leave(); }
}

if (/character\.mjs$/.test(globalThis.process?.argv?.[1] ?? '')) main().then(() => process.exit(0), (e) => { console.error(e.plain ? e.message : e); process.exit(1); });
