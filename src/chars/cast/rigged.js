// All rigged characters, one entry each (docs/characters.md, "Models made with
// Tripo"). Adding a character: its folder models/<id>/ (README.md, source/,
// views/ with front, left, back, right .jpg and face.json, its models), then an entry here; the rigged
// characters page and the Resources tests pick it up.
//   shape   the model the dots sit on (the high poly)
//   rigged  the same model with its skeleton
//   lines   the clean mesh the highlight lines come from (null: the shape);
//           angle, minLen: how sharp and long an edge must be to get a line
//   texture the textured model (Phex textured the high poly on the Tripo website):
//           drawn as it is with only the highlight dots on top (build-textured.js)
//   tune    the textured model's face settings, its file models/<id>/face.js (src/chars/face-tune.js): where the lips, eyes,
//           brows and chin are, how it shows each mood; set in the Face tool (games/face.html). The face lines are for
//           the dots' model and miss the textured one by a little. texFace below: its marks
//   made    what built its model, for the page's credit line, when it was not Tripo
//   tint    the page's two sky colours
//   muzzle  an animal's face: a dark nose at the front of a longer muzzle (the resource checks allow for it)
//   draftFace its face is not ready to talk (a first guess, or a muzzle the face rig does not fit yet): not in the
//           talking frame (games/talk.html) until they are measured on it
//   undead  grey, cold skin (the resource checks expect warm skin at the nose otherwise)
//   guest   not one of the fighters in Brawl and on the fight page (Brawl's roster is ten and Random)
//   twist   soft sleeves or gloves: the turn of the hand runs up the forearm (src/chars/twist.js). Not for hard arm guards,
//           which would wind like cloth
//   worn    pieces it always wears over its textured model, files in its folder (Future's curls and jewels); its dots have them in the shape.
//           It wears no gear then: gear is measured on a body with nothing on it
//   phone   (with a look) the same pieces as worn, in the same order, in an eighth of the triangles (bake-worn.mjs): a film on a phone
//   day     (a look) true: what it wears wherever it is not dressed for something (`dayLook`)
//   party   (a look) true: what it wears to a celebration (`partyLook`)
//   small   (a look) true: it has a small model as well, models/<id>/<look>/small.glb (bake-small.mjs <id>:<look>): body and clothes in one piece
//   bars    (with worn, or a look) the round bars its clothes and hair keep out of, worn.js BODY when it has none
//   first   (a look) the Characters page shows this look first (Phex on Ivan's cape, 2026-12-30: "yes"); so do the fights (`firstLook`, "smooth"); the game and the scenes keep the other
//   stiff   its hands hold things and its cape hangs on its arms: it does not fight (games/fight.html), and
//           the page's moves are greyed for it (Ivan's first model, until 2026-12-23; nobody now)
import mechanic from './models/mechanic/face.js';
import captain from './models/captain/face.js';
import raider from './models/raider/face.js';
import punkMan from './models/punk-man/face.js';
import punkWoman from './models/punk-woman/face.js'; import punkWomanCoat from './models/punk-woman/coat/face.js';
import femmeFatale from './models/femme-fatale/face.js';
import femmeFataleCoat from './models/femme-fatale/coat/face.js';
import delindaCoat from './models/delinda/coat/face.js';
import mechanicCoat from './models/mechanic/coat/face.js';
import polarBear from './models/polar-bear/face.js';
import delinda from './models/delinda/face.js';
import future from './models/future/face.js';
import doge from './models/doge/face.js';
import grimm from './models/grimm/face.js';
import echo from './models/echo/face.js';
import viktor from './models/viktor/face.js';
import rivet from './models/rivet/face.js';
import warrior from './models/warrior/face.js';
import warriorCoat from './models/warrior/coat/face.js';

// what Ivan's clothes and hair can't go through (worn.js BODY is Vesper's): measured on his skeleton, armour and all
const gownBars = [...['L', 'R'].flatMap((S) => [{ from: `${S}_Thigh`, to: `${S}_Calf`, r: 0.64, r2: 0.46, for: 'coat' }, { from: `${S}_Calf`, to: `${S}_Foot`, r: 0.46, r2: 0.36, for: 'coat' }, { from: `${S}_Clavicle`, to: `${S}_Upperarm`, r: 0.42, r2: 0.42, for: 'hair' }, { from: `${S}_Upperarm`, to: `${S}_Forearm`, r: 0.36, r2: 0.3, for: 'hair' }]),
  { from: 'Hip', to: 'Spine02', r: 0.62, r2: 0.6, for: 'coat' }, { from: 'Hip', to: 'Spine02', r: 0.72, r2: 0.78, for: 'hair' }, { from: 'Spine02', to: 'Head', r: 0.78, r2: 0.42, for: 'hair' }];
// Future's curls keep off her shoulder plates, her arms and her back, her short skirt off her thighs
const futureBars = [...gownBars.filter((x) => x.for === 'hair'), ...['L', 'R'].map((S) => ({ from: `${S}_Thigh`, to: `${S}_Calf`, r: 0.48, r2: 0.42, for: 'coat' }))];
// her gown's hanging sleeves keep off forearms, hips and legs
const queenBars = [...gownBars, ...['L', 'R'].flatMap((S) => [{ from: `${S}_Forearm`, to: `${S}_Hand`, r: 0.26, r2: 0.2, for: `sleeve${S}` }, { from: 'Hip', to: 'Spine02', r: 0.8, r2: 0.7, for: `sleeve${S}` }, { from: `${S}_Thigh`, to: `${S}_Calf`, r: 0.8, r2: 0.9, for: `sleeve${S}` }])];
const ivanBars = [...['L', 'R'].flatMap((S) => [{ from: `${S}_Thigh`, to: `${S}_Calf`, r: 0.66, r2: 0.52, for: 'coat' }, { from: `${S}_Calf`, to: `${S}_Foot`, r: 0.56, r2: 0.44, for: 'coat' }]),
  { from: 'Hip', to: 'Spine02', r: 0.72, r2: 0.8, for: 'coat' }, ...['L', 'R'].flatMap((S) => [{ from: `${S}_Thigh`, to: `${S}_Calf`, r: 0.95, r2: 0.8, for: 'cape' }, { from: `${S}_Calf`, to: `${S}_Foot`, r: 0.7, r2: 0.5, for: 'cape' }, { from: `${S}_Upperarm`, to: `${S}_Forearm`, r: 0.58, r2: 0.48, for: 'cape', way: [0, 0, -1] }, { from: `${S}_Forearm`, to: `${S}_Hand`, r: 0.5, r2: 0.36, for: 'cape', way: [0, 0, -1] }]), { from: 'Hip', to: 'Spine02', r: 1.5, r2: 1.3, for: 'cape' }, // the cape hangs outside the skirt
  { from: 'Spine02', to: 'NeckTwist01', r: 0.6, r2: 0.36, for: 'hair' }, { from: 'NeckTwist01', to: 'Head', r: 0.34, r2: 0.4, for: 'hair' }];

export const RIGGED = {
  'green-man': { title: 'Jade', shape: 'green-man-high.glb', rigged: 'green-man.glb', lines: null, angle: 0.45, minLen: 0.6, tint: ['40,200,140', '60,120,230'] },
  mechanic: { title: 'Nova', made: 'Rodin', texture: 'mechanic-tex.glb', tune: mechanic, shape: 'mechanic-high.glb', rigged: 'mechanic.glb', lines: 'mechanic-low.glb', angle: 1.0, minLen: 2, tint: ['60,110,230', '160,80,220'],
    looks: { coat: { title: 'New Year', party: true, small: true, made: 'Tripo', texture: 'body.glb', rigged: 'body-rigged.glb', lines: 'body-low.glb', worn: ['coat.glb', 'hair.glb'], arms: { free: [0.12, 0.34] }, tune: mechanicCoat } } },
  captain: { title: 'Marek', texture: 'captain-tex.glb', tune: captain, shape: 'captain-high.glb', rigged: 'captain.glb', lines: 'captain-low.glb', angle: 0.8, minLen: 1.5, tint: ['40,140,150', '60,90,200'] },
  raider: { title: 'Rook', texture: 'raider-tex.glb', tune: raider, shape: 'raider-high.glb', rigged: 'raider.glb', lines: 'raider-low.glb', angle: 1.0, minLen: 2, tint: ['40,190,190', '90,110,220'] },
  'punk-man': { title: 'Spike', texture: 'punk-man-tex.glb', tune: punkMan, shape: 'punk-man-high.glb', rigged: 'punk-man.glb', lines: 'punk-man-low.glb', angle: 1.0, minLen: 2, tint: ['50,100,230', '40,190,170'] },
  'punk-woman': { title: 'Nyx', texture: 'punk-woman-tex.glb', tune: punkWoman, shape: 'punk-woman-high.glb', rigged: 'punk-woman.glb', lines: 'punk-woman-low.glb', angle: 1.0, minLen: 2, tint: ['220,50,170', '90,60,200'],
    looks: { coat: { title: 'Leather', first: true, day: true, small: true, made: 'Tripo', texture: 'body.glb', rigged: 'body-rigged.glb', lines: 'body-low.glb', worn: ['coat.glb'], phone: ['coat-phone.glb'], arms: { free: [0.12, 0.34] }, soft: 0.12, tune: punkWomanCoat } } },
  'femme-fatale': { title: 'Vesper', texture: 'femme-fatale-tex.glb', tune: femmeFatale, shape: 'femme-fatale-high.glb', rigged: 'femme-fatale.glb', lines: 'femme-fatale-low.glb', angle: 1.0, minLen: 2, twist: true, tint: ['190,40,60', '200,150,60'],
    looks: { coat: { title: 'Long coat', first: true, day: true, small: true, made: 'Rodin', texture: 'body.glb', rigged: 'body-rigged.glb', lines: 'body-low.glb', worn: ['coat.glb', 'hair.glb'], phone: ['coat-phone.glb', 'hair-phone.glb'], gun: true, arms: { free: [0.12, 0.34] }, tune: femmeFataleCoat } } },
  'polar-bear': { title: 'Bärchen', muzzle: true, texture: 'polar-bear-tex.glb', tune: polarBear, shape: 'polar-bear-high.glb', rigged: 'polar-bear.glb', lines: 'polar-bear-low.glb', angle: 1.0, minLen: 2, tint: ['120,200,230', '40,170,170'] },
  delinda: { title: 'Delinda', texture: 'delinda-tex.glb', tune: delinda, shape: 'delinda-high.glb', rigged: 'delinda.glb', lines: 'delinda-low.glb', angle: 1.0, minLen: 2, tint: ['40,150,150', '200,160,70'],
    looks: { coat: { title: 'Ball gown', party: true, small: true, made: 'Tripo', texture: 'body.glb', rigged: 'body-rigged.glb', lines: 'body-low.glb', worn: ['skirt.glb', 'hair.glb'], bars: gownBars, soft: 0.12, tune: delindaCoat } } },
  doge: { title: 'Doge', made: 'Rodin', muzzle: true, texture: 'doge-tex.glb', tune: doge, shape: 'doge-high.glb', rigged: 'doge.glb', lines: 'doge-low.glb', angle: 1.0, minLen: 2, tint: ['230,170,60', '50,110,190'] },
  // the Aerie's queen, an AI. Her curls and jewels are pieces she always wears (`worn`); `guest` for now: no colour map, so no gear, and Brawl's roster is full
  // `below`: the pieces from the waist down, left away where only her head and shoulders show
  future: { title: 'Future', made: 'Tripo', guest: true, texture: 'future-tex.glb', tune: future, shape: 'future-high.glb', rigged: 'future.glb', lines: 'future-low.glb', worn: ['hair.glb', 'jewels.glb', 'belt.glb', 'skirt.glb', 'pleats.glb'], below: ['belt.glb', 'skirt.glb', 'pleats.glb'], bars: futureBars, soft: 0.12, angle: 1.0, minLen: 2, tint: ['120,200,240', '220,180,90'],
    looks: { coat: { title: 'Peace', made: 'Tripo', texture: 'body.glb', rigged: 'body-rigged.glb', lines: 'body-low.glb', worn: ['../hair.glb', '../jewels.glb', 'skirt.glb'], bars: gownBars, soft: 0.12, tune: future },
      gown: { title: 'Queen', made: 'Tripo', texture: 'body.glb', rigged: 'body-rigged.glb', lines: 'body-low.glb', worn: ['../hair.glb', '../jewels.glb', 'skirt.glb', 'sleeve-l.glb', 'sleeve-r.glb'], phone: ['hair-phone.glb', '../jewels.glb', 'skirt-phone.glb', 'sleeve-l-phone.glb', 'sleeve-r-phone.glb'], bars: queenBars, soft: 0.12, tune: future } } },
  // the space raiders (docs/characters.md, "The space raiders")
  echo: { title: 'Echo', made: 'Rodin', guest: true, undead: true, texture: 'echo-tex.glb', tune: echo, shape: 'echo-high.glb', rigged: 'echo.glb', lines: 'echo-low.glb', angle: 1.0, minLen: 2, tint: ['130,200,40', '90,110,140'] },
  viktor: { title: 'Viktor', made: 'Rodin', guest: true, undead: true, texture: 'viktor-tex.glb', tune: viktor, shape: 'viktor-high.glb', rigged: 'viktor.glb', lines: 'viktor-low.glb', angle: 1.0, minLen: 2, tint: ['210,50,45', '110,90,140'] },
  rivet: { title: 'Rivet', made: 'Rodin', guest: true, undead: true, texture: 'rivet-tex.glb', tune: rivet, shape: 'rivet-high.glb', rigged: 'rivet.glb', lines: 'rivet-low.glb', angle: 1.0, minLen: 2, tint: ['120,70,200', '200,80,50'] },
  grimm: { title: 'Grimm', made: 'Rodin', guest: true, undead: true, texture: 'grimm-tex.glb', tune: grimm, shape: 'grimm-high.glb', rigged: 'grimm.glb', lines: 'grimm-low.glb', angle: 1.0, minLen: 2, tint: ['220,170,40', '90,100,130'] },
  warrior: { title: 'Ivan', walk: 'proud', made: 'Rodin', texture: 'warrior-tex.glb', tune: warrior, shape: 'warrior-high.glb', rigged: 'warrior.glb', lines: 'warrior-low.glb', angle: 1.0, minLen: 2, tint: ['200,150,60', '120,60,200'],
    looks: { coat: { title: 'Cape', first: true, day: true, small: true, made: 'Tripo', texture: 'body.glb', rigged: 'body-rigged.glb', lines: 'body-low.glb', worn: ['skirt.glb', 'cape.glb', 'hair.glb'], phone: ['skirt-phone.glb', 'cape-phone.glb', 'hair-phone.glb'], bars: ivanBars, tune: warriorCoat } } },
};
// who has a small model too, models/<id>/<id>-small.glb (bake-small.mjs), for places with many people at once: the station's crew
// (src/station/people.js). Jade has no picture to shrink, he is made of dots; the space raiders are not of the crew.
// SMALL_TOO: a small model as well, but not of the crew: the pirates, seen from some way off in the live shot (src/story/pirates.js) and the intro (src/story/intro/).
export const SMALL = ['captain', 'mechanic', 'raider', 'femme-fatale', 'warrior', 'delinda', 'punk-man', 'punk-woman', 'polar-bear', 'doge'];
export const SMALL_TOO = ['echo', 'viktor', 'grimm', 'rivet'];
for (const R of Object.values(RIGGED)) for (const X of [R, ...Object.values(R.looks ?? {})]) if (X.tune) X.texFace = X.tune.marks;
// Another look of a character (docs/characters.md, "What swings"): its own models in models/<id>/<look>/, `worn` the pieces put on
// over them (src/chars/worn.js), `arms` how far off the coat they hang, left and right (arm-room.js; Phex: "right arm a bit more off"). Everything it does not name is the character's own.
// the look someone comes in by themselves, for buildTextured({ look }); plain: false when they wear gear or colours, which only fit the other one
export const firstLook = (id, plain = true) => (plain && RIGGED[id].looks?.coat?.first ? 'coat' : null);
// what someone wears on an ordinary day, where no gear or colours are put on them: the ship's rooms, the stories, a talk (docs/characters.md, "Who wears what where"; Phex: "integrate the new models everywhere where they should be")
export const dayLook = (id) => Object.keys(RIGGED[id].looks ?? {}).find((l) => RIGGED[id].looks[l].day) ?? null;
// what someone wears to a celebration: the look with `party`, else the one of an ordinary day.
export const partyLook = (id) => Object.keys(RIGGED[id].looks ?? {}).find((l) => RIGGED[id].looks[l].party) ?? dayLook(id);
// the small model and what goes with it, as someone stands among the crew: everything a place with many people loads of them
export const smallFiles = (id, base = '') => { const f = filesOf(id, base, dayLook(id)); return [f.small, f.rigged, f.lines, f.face]; };
export const lookOf = (id, look) => { const R = RIGGED[id], L = look && R.looks?.[look]; return L ? { ...R, ...L, title: R.title, looks: R.looks, look } : R; };

// Where a character's files are, from a page at depth `base` ('../' from games/ or tests/).
export const filesOf = (id, base = '../', look = null) => {
  if (look && RIGGED[id].looks?.[look]) { const L = lookOf(id, look), own = RIGGED[id].looks[look], at = `${base}src/chars/cast/models/${id}/${look}`, all = (L) => L?.map((x) => (x.startsWith('../') ? `${base}src/chars/cast/models/${id}/${x.slice(3)}` : `${at}/${x}`)); return { texture: `${at}/${L.texture}`, rigged: `${at}/${L.rigged}`, lines: `${at}/${L.lines}`, small: own.small ? `${at}/small.glb` : null, worn: all(L.worn), ...(L.phone && { phone: all(L.phone) }), arms: L.arms, bars: L.bars, face: `${at}/views/face.json` }; }
  const R = RIGGED[id], m = `${base}src/chars/cast/models/${id}`, v = `${m}/views`; // one folder a character: README, source/, views/, its models
  return { texture: R.texture && `${m}/${R.texture}`, small: SMALL.includes(id) || SMALL_TOO.includes(id) ? `${m}/${id}-small.glb` : null, shape: `${m}/${R.shape}`, rigged: `${m}/${R.rigged}`, lines: R.lines && `${m}/${R.lines}`, ...(R.worn && { worn: R.worn.map((x) => `${m}/${x}`), arms: R.arms, bars: R.bars }), views: v, face: `${v}/face.json`, paint: `${m}/paint.png` };
};
