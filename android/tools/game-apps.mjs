// The mini-games and tools that are Android apps of their own (docs/game-apps.md), one entry each, and what goes into each app.
// A new one: its entry here, its folder android/games/src/<id>/ (dice.xml, its icons), its flavour in
// android/games/build.gradle.kts; tests/check-lists.mjs names what is missing. The workflow builds and publishes whatever is listed here.
//
//   GAME_APPS[id]   { name, page, release, apk, files, bundles, stay, about, module, tool }
//     pages     more pages the first one links to
//     module    its Android module when it is not a flavour of android/games
//     files     what the page loads by a name built at run time, from the repo's top (* inside a folder): models, pictures, sounds.
//               Its scripts, style sheets and fonts are found by themselves: appFiles follows every import
//     bundles   which of them leave the APK and are downloaded once (res-bundles.mjs says how an entry reads)
//     stay      many small files (voices) that stay in the APK and out of the sets that update it (web-set.mjs)
//     about     what it is; first: what the first start does, both for the release's text
//     tool      a tool, not a game (docs/game-apps.md, "The tools")
//   appFiles(root, id)  -> every file of that app, from the repo's top
//
//   node android/tools/game-apps.mjs <id> <repo> <web dir>    copies them there (run by the build)
//   node android/tools/game-apps.mjs add <id,id> <repo> <web dir>   adds what they load to another app's web folder (Last Man Standing's fairs)
//   node android/tools/game-apps.mjs list                     the flavours of android/games, a line each for the workflow:
//                                                             id, release, apk, page, name, text (with tabs between)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkWeb } from './check-web.mjs';
import { RIGGED, SMALL, dayLook, firstLook, filesOf, smallFiles } from '../../src/chars/cast/rigged.js';
import { FLEETS } from '../../games/lms/fleets.js';
import { SHIPS } from '../../src/ships/ships.js';
import { TALK_LINES } from '../../src/chars/talk.js';
import { FIRST, DEALER, PEOPLE, relicLines } from '../../games/relic/words.js';
import { crewLines, TELLERS } from '../../src/story/crew-stories.js';
import { callLines } from '../../src/story/future-calls.js';
import { hasVoice, lineKey } from '../../src/chars/voice.js';
import { filmFiles } from '../../src/story/film-needs.js';

const TOP = join(dirname(fileURLToPath(import.meta.url)), '../..');
const FLAGS = ['shift', 'pierce', 'guard', 'jam', 'burst'];
const person = (id) => { const R = RIGGED[id], at = `src/chars/cast/models/${id}`; return [R.texture, R.rigged, R.lines, ...(R.worn ?? [])].filter(Boolean).map((f) => `${at}/${f}`).concat(`${at}/views/face.json`); };
const cape = (id) => { const look = firstLook(id); if (!look) return []; const f = filesOf(id, '', look); return [f.texture, f.rigged, f.lines, ...(f.phone ?? f.worn), f.face]; }; // the look someone fights in when they wear no gear
const near = (id) => { const look = dayLook(id); if (!look) return person(id); const f = filesOf(id, '', look); return [f.texture, f.rigged, f.lines, ...(f.phone ?? f.worn), f.face]; }; // who stands close by in a talk, a scene or at the stall, in what they wear on an ordinary day
const light = (id) => [`src/ships/game/${id}.bin`, `src/ships/game/${id}.webp`];
const fighters = Object.keys(RIGGED).filter((id) => RIGGED[id].texture && !RIGGED[id].stiff && !RIGGED[id].guest); // as IDS in games/brawl.html
export const darts = Object.values(FLEETS).map((f) => f.fleet[0]);
const along = [...readFileSync(new URL('../../games/race/view.js', import.meta.url), 'utf8').matchAll(/\{ id: '([\w-]+)', s: /g)].map((m) => m[1]); // what stands along the track
const sellers = [...new Set([DEALER, FIRST, ...Object.keys(PEOPLE)])], lines = relicLines(); // only what they say in this game, not every line they have
const said = (id) => [`src/chars/voices/${id}/mouth.json`, ...[...new Set(lines[id] ?? [])].filter((t) => hasVoice(id, t)).map((t) => `src/chars/voices/${id}/${lineKey(t)}.ogg`)];

const voiced = (id, texts) => texts.filter((t) => hasVoice(id, t)).map((t) => `src/chars/voices/${id}/${lineKey(t)}.ogg`);
const textured = Object.keys(RIGGED).filter((id) => RIGGED[id].texture), dressed = textured.filter((id) => !RIGGED[id].stiff && !RIGGED[id].guest); // who the Character designer has: canDress in src/chars/gear/gear.js
const clothes = (id) => Object.keys(RIGGED[id].looks ?? {}).flatMap((look) => { const f = filesOf(id, '', look); return [f.texture, f.rigged, f.lines, ...f.worn, f.face]; }); // the look with a cape or a coat, whose buffers it shows
const hull = (id) => [`src/ships/models/${id}/${SHIPS[id].model}`, `src/ships/models/${id}/${SHIPS[id].lines}`];
const PEOPLE_EACH = { id: 'people', title: 'the character', each: true, files: ['src/chars/cast/models/*/*.glb', 'src/chars/cast/models/*/coat/*.glb', 'src/chars/cast/models/*/paint.png'] };

export const GAME_APPS = {
  brawl: {
    name: 'Pointella Brawl', page: 'games/brawl.html', release: 'brawl', apk: 'pointella-brawl.apk',
    about: 'The fighting game: ten fighters, eleven fleets for the hypers.', first: 'The first start downloads the fighters and ships once (110 MB), then it plays offline.',
    files: ['games/brawl/art/*.webp', 'src/chars/gear/models/*.glb', 'src/chars/moves/*.bin',
      ...fighters.flatMap((id) => [...person(id), ...cape(id), `src/chars/cast/models/${id}/paint.png`, `src/chars/gear/portraits/${id}.jpg`]),
      ...Object.values(FLEETS).flatMap((f) => [f.ms, ...f.fleet, ...FLAGS.map((x) => `${f.flags}-${x}`)]).flatMap(light)],
    bundles: [
      { id: 'fighters', title: 'the fighters', files: ['src/chars/cast/models/*/*.glb', 'src/chars/cast/models/*/coat/*.glb', 'src/chars/cast/models/*/gown/*.glb', 'src/chars/moves/*.bin'] },
      { id: 'gear', title: '', files: ['src/chars/gear/models/*.glb', 'src/chars/cast/models/*/paint.png'] },
      { id: 'ships', title: '', files: ['src/ships/game/*'] },
    ],
  },
  race: {
    name: 'Pointella Racer', page: 'games/race.html', release: 'gate-racer', apk: 'pointella-racer.apk',
    about: 'Gate Racer: six ships, three laps, gates that push and rifts to shorter ways.', first: 'The first start downloads the ships once (79 MB), then it plays offline.',
    files: ['media/music/rift.mp3', ...[...darts, ...along].flatMap(light), ...darts.flatMap((id) => [`src/ships/models/${id}/${id}.glb`, `src/ships/models/${id}/${id}-low.glb`])],
    bundles: [
      { id: 'ships', title: 'the ships', files: ['src/ships/game/*', 'src/ships/models/*/*.glb'] },
      { id: 'music', title: '', files: ['media/music/*.mp3'] },
    ],
  },
  relic: {
    name: 'Relic Dealer', page: 'games/relic.html', pages: ['games/relic-workshop.html'], release: 'relic-dealer', apk: 'pointella-relic.apk',
    about: 'Ivan sells junk as ancient treasure: bluff your customers through the day.', first: 'The first start downloads the characters once (58 MB), then it plays offline.',
    files: ['media/music/chill.mp3', 'src/chars/moves/*.bin', ...sellers.flatMap((id) => [...near(id), ...said(id)])],
    bundles: [
      { id: 'people', title: 'Ivan and his customers', files: ['src/chars/cast/models/*/*.glb', 'src/chars/cast/models/*/coat/*.glb', 'src/chars/moves/*.bin'] },
      { id: 'music', title: '', files: ['media/music/*.mp3'] },
    ],
  },
  // ---- the tools ----
  ship: {
    name: 'Ship Designer', page: 'games/ship-designer.html', release: 'ship-designer', apk: 'pointella-ship-designer.apk', tool: true,
    about: 'Build a ship from parts that snap together, shape and paint it, fly it and let it fight.', first: 'It works offline after the first start; a rival ship downloads once, when you fight it.',
    files: Object.keys(SHIPS).filter((id) => SHIPS[id].set !== 'flagship').flatMap(hull), // RIVALS in the page
    bundles: [
      { id: 'skin', title: 'the ships\' texture', files: hull('orb-cruiser') },
      { id: 'rivals', title: '', each: true, files: ['src/ships/models/*/*.glb'] },
    ],
  },
  character: {
    name: 'Character Designer', page: 'games/designer.html', release: 'character-designer', apk: 'pointella-character-designer.apk', tool: true,
    about: 'Put gear on a character, drag it into place, let every move show where something goes through the body, and write their story.', first: 'A character downloads once, when you open it, then it works offline.',
    files: ['src/chars/gear/models/*.glb', 'src/chars/gear/portraits/*.jpg', 'src/chars/moves/*.bin', ...TELLERS.flatMap((id) => voiced(id, crewLines(id))), ...voiced('future', callLines('future')), ...dressed.flatMap((id) => [...person(id), ...clothes(id), `src/chars/cast/models/${id}/paint.png`])],
    bundles: [PEOPLE_EACH, { id: 'clothes', title: 'the clothes', each: true, files: ['src/chars/cast/models/*/coat/*.glb', 'src/chars/cast/models/*/gown/*.glb'] }, { id: 'gear', title: '', files: ['src/chars/gear/models/*.glb', 'src/chars/moves/*.bin'] }], stay: ['src/chars/voices/*/*.ogg'],
  },
  galaxy: { // with the System designer, which its key Inside opens
    name: 'Galaxy Designer', page: 'games/galaxy-designer.html', pages: ['games/system-designer.html'], release: 'galaxy-designer', apk: 'pointella-galaxy-designer.apk', tool: true,
    about: 'Shape the galaxy of Last Man Standing: move systems, grow new arms, fill the void, write their stories.', first: 'It works offline.', files: [], bundles: [],
  },
  system: {
    name: 'System Designer', page: 'games/system-designer.html', release: 'system-designer', apk: 'pointella-system-designer.apk', tool: true,
    about: 'Open a star system of Last Man Standing, move its planets, put in moons, mines and monsters, and give it a story.', first: 'It works offline.', files: [], bundles: [],
  },
  interior: {
    name: 'Interior Designer', page: 'games/interior-designer.html', release: 'interior-designer', apk: 'pointella-interior-designer.apk', tool: true,
    about: 'Furnish a station: rooms in 3D, things to place, turn and paint, and what opens at each level.', first: 'The first start downloads the crew once (13 MB), then it works offline.',
    files: ['src/chars/moves/*.bin', ...SMALL.flatMap((id) => smallFiles(id))],
    bundles: [{ id: 'crew', title: 'the crew', files: ['src/chars/cast/models/*/*.glb', 'src/chars/cast/models/*/coat/*.glb', 'src/chars/moves/*.bin'] }],
  },
  scene: { // the scene itself plays in a frame
    name: 'Scene Editor', page: 'games/scene-editor.html', pages: ['games/scene.html'], release: 'scene-editor', apk: 'pointella-scene-editor.apk', tool: true,
    about: 'Write what two people say, pick who they are, their moods and the ships behind them, and play it.', first: 'People and ships download once, when a scene first has them, then it works offline.',
    files: ['src/builds/models/vault/vault-light.glb', 'src/builds/models/vault/vault-low.glb', ...['solar', 'drill', 'station', 'turret', 'reactor', 'shipyard', 'dock', 'portal', 'grid', 'network'].map((id) => `src/builds/models/${id}/${id}-low.glb`), 'src/chars/gear/portraits/*.jpg', 'src/chars/voices/*/mouth.json', 'src/chars/voices/*/*.ogg', ...textured.flatMap(near), ...Object.keys(SHIPS).flatMap((id) => [...hull(id), ...light(id).filter((f) => existsSync(join(TOP, f)))]), // two ships have no light picture: the page draws a sign for them
      ...Object.keys(RIGGED).filter((id) => !RIGGED[id].texture).flatMap((id) => [RIGGED[id].shape, RIGGED[id].rigged, 'views/face.json', ...['front', 'left', 'back', 'right'].map((v) => `views/${v}.jpg`)].map((f) => `src/chars/cast/models/${id}/${f}`))], // Jade, in dots
    bundles: [PEOPLE_EACH, { id: 'ships', title: '', each: true, files: ['src/ships/models/*/*.glb', 'src/builds/models/vault/*.glb'] }, { id: 'plans', title: '', files: ['src/builds/models/*/*-low.glb'] }, { id: 'pictures', title: '', files: ['src/ships/game/*'] }],
    stay: ['src/chars/voices/*/*.ogg'],
  },
  face: {
    name: 'Face Tool', page: 'games/face.html', release: 'face-tool', apk: 'pointella-face-tool.apk', tool: true,
    about: 'Drag a character\'s eyes, lips and chin into place, set how strong each mood is, and hear it talk.', first: 'A character downloads once, when you open it, then it works offline.',
    files: ['src/chars/gear/portraits/*.jpg', ...textured.flatMap((id) => [...person(id), `src/chars/voices/${id}/mouth.json`, ...voiced(id, TALK_LINES)])],
    bundles: [PEOPLE_EACH], stay: ['src/chars/voices/*/*.ogg'],
  },
  lips: {
    name: 'Lip Tool', page: 'games/lips.html', release: 'lip-tool', apk: 'pointella-lip-tool.apk', tool: true,
    about: 'Play a character\'s line, find the sound where the mouth looks wrong, and fix its shape by hand.', first: 'A character downloads once, when you open it, then it works offline.',
    files: textured.flatMap((id) => [...person(id), `src/chars/voices/${id}/mouth.json`, `src/chars/voices/${id}/*.ogg`]),
    bundles: [PEOPLE_EACH], stay: ['src/chars/voices/*/*.ogg'],
  },
  films: { // each film plays in a frame of film.html
    name: 'Pointella Films', page: 'games/films.html', pages: ['games/film.html'], release: 'films', apk: 'pointella-films.apk', tool: true,
    about: 'Our films, played live by the engine: the New Year party, the New Year\'s concert, the opening, the first battle, the pirates. And you can dance as Ivan yourself.', first: 'A film downloads once, when you first watch it (4 to 135 MB), then it plays offline.',
    files: ['games/films.json', 'thumbs/films/*.webp', ...filmFiles()],
    bundles: [{ id: 'people', title: '', each: true, files: ['src/chars/cast/models/*/*.glb', 'src/chars/cast/models/*/*/*.glb'] }, { id: 'ships', title: '', each: true, files: ['src/ships/game/*', 'src/ships/models/*/*.glb', 'src/builds/models/*/*.glb'] }, { id: 'hall', title: '', each: true, files: ['src/story/concert/models/*.glb', 'src/story/concert/models/*/*.glb'] }, { id: 'sound', title: '', each: true, files: ['media/films/*.mp3', 'src/chars/moves/*.bin'] }],
  },
  // no game: Pointella Assets keeps the big files once for all our apps (docs/assets-app.md). An Android module of its own
  store: {
    name: 'Pointella Assets', page: 'games/assets.html', release: 'assets', apk: 'pointella-assets.apk', module: 'store',
    about: 'Keeps the models and music of our apps, once for all of them.', files: [], bundles: [],
  },
};

const ALWAYS = ['ui/update-bubble.css']; // the update bubble's look (games/game-app.js adds it when it is needed)

// style sheets of a page, and the fonts and pictures they name
function styles(root, page) {
  const out = new Set(), at = (f, rel) => posix.join(posix.dirname(f), rel.split(/[?#]/)[0]);
  const css = (f) => { if (out.has(f)) return; out.add(f); for (const m of readFileSync(join(root, f), 'utf8').matchAll(/url\(\s*['"]?(\.[^'")]+)['"]?\s*\)/g)) out.add(at(f, m[1])); };
  for (const m of readFileSync(join(root, page), 'utf8').matchAll(/<link\b[^>]*\bhref=["']([^"':]+\.css)["']/g)) css(at(page, m[1]));
  for (const f of ALWAYS) css(f);
  return [...out];
}

export function appFiles(root, id) {
  const A = GAME_APPS[id], pages = [A.page, ...(A.pages ?? [])], { missing, files } = checkWeb(root, pages);
  if (missing.length) throw new Error(`${id}: ${missing.map((m) => `${m.file} (wanted by ${m.by})`).join(', ')}`);
  const named = A.files.flatMap((f) => {
    if (!f.includes('*')) return [f];
    if (posix.dirname(f).includes('*')) { // one folder for every character: src/chars/voices/*/mouth.json
      const [up, down] = f.split('/*/'), all = readdirSync(join(root, up), { withFileTypes: true }).filter((e) => e.isDirectory()).flatMap((e) => (down.includes('*') ? readdirSync(join(root, up, e.name)).filter((n) => n.endsWith(down.slice(1))) : [down]).map((n) => `${up}/${e.name}/${n}`));
      return all.filter((x) => existsSync(join(root, x)));
    }
    const dir = posix.dirname(f), [a, b] = posix.basename(f).split('*'), hit = readdirSync(join(root, dir)).filter((n) => n.startsWith(a) && n.endsWith(b));
    if (!hit.length) throw new Error(`${id}: nothing is ${f}`);
    return hit.map((n) => `${dir}/${n}`);
  });
  const all = [...new Set([...pages, ...files, ...pages.flatMap((p) => styles(root, p)), ...named])].sort(), gone = all.filter((f) => !existsSync(join(root, f)));
  if (gone.length) throw new Error(`${id}: not in the repo: ${gone.join(', ')}`);
  return all;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [id, root = TOP, web] = process.argv.slice(2);
  if (id === 'list') { for (const [k, A] of Object.entries(GAME_APPS)) if (!A.module) console.log([k, A.release, A.apk, A.page, A.name, `${A.about} ${A.first}`].join('\t')); process.exit(0); }
  if (id === 'add') {
    const [, ids, from, to] = process.argv.slice(2), files = [...new Set(ids.split(',').flatMap((x) => appFiles(from, x)))].filter((f) => !existsSync(join(to, f)));
    for (const f of files) cpSync(join(from, f), join(to, f)); console.log(`${ids}: ${files.length} files added`); process.exit(0);
  }
  if (!GAME_APPS[id] || !web) { console.error(`usage: node game-apps.mjs <${Object.keys(GAME_APPS).join('|')}> <repo> <web dir>`); process.exit(2); }
  rmSync(web, { recursive: true, force: true }); mkdirSync(web, { recursive: true });
  const files = appFiles(root, id);
  for (const f of files) cpSync(join(root, f), join(web, f));
  if (existsSync(join(root, 'android/vendor'))) cpSync(join(root, 'android/vendor'), join(web, 'vendor'), { recursive: true }); // three.js, offline (fetch-vendor.sh)
  console.log(`${GAME_APPS[id].name}: ${files.length} files`);
}
