// What is wrong with a character of the Character designer, in words (docs/designer.md). What goes through the body only the page's Check all can see.
//
//   node tools/studio/check-character.mjs <file.json>     what the page would leave out or put right; exit code 1 when something is wrong
//   node tools/studio/check-character.mjs --tale <who>    their story as the game has it, and the rules for a line (src/story/tale.js)
//   node tools/studio/check-character.mjs --brief [who]   who there is, or what one of them can wear, the suits, the glows, the limits
import { readFileSync } from 'node:fs';
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { canDress, canWear, GEAR, gearFor, GLOWS, SCHEMES, SLOT_TABS } from '../../src/chars/gear/gear.js';
import { LIMITS, tidyArms, tidyFit } from '../../src/chars/gear/fits-file.js';
import { briefTale, checkTale, madeTale, taleOf } from '../../src/story/tale.js';
import { readCharacter } from '../../src/chars/gear/character-file.js';

const [path, who] = process.argv.slice(2), stop = (text) => { console.error(text); process.exit(2); }, cast = Object.keys(RIGGED).filter((id) => RIGGED[id].texture && canDress(id)), names = (T) => Object.entries(T).map(([id, x]) => `${id} (${x.name})`).join(', ');
if (!path) stop('Which file? node tools/studio/check-character.mjs <file.json>, or --brief [who]');
if (path === '--tale') { if (!Object.hasOwn(RIGGED, who ?? '')) stop(`Nobody is called "${who}"`); console.log(briefTale(who, madeTale(who))); } else if (path === '--brief') {
  if (who && !cast.includes(who)) stop(`Nobody is called "${who}". There are: ${cast.join(', ')}`);
  console.log(who ? `${RIGGED[who].title} (base.who "${who}") can wear, one piece a place:\n${gearFor(who).map((id) => `  ${id}: ${GEAR[id].name}, ${String(SLOT_TABS[GEAR[id].slot][0]).toLowerCase()}`).join('\n')}` : `Who there is (base.who): ${cast.map((id) => `${id} (${RIGGED[id].title})`).join(', ')}. --brief <who> lists what one can wear.`);
  console.log(`character.scheme, the suit: ${names(SCHEMES)}\ncharacter.glow, its lights: ${names(GLOWS)}\ncharacter.fits.<piece>: { move: [left, up, forward], turn: [nod, swing, lean], size }, only where it is not as made. 1 of move is 18 cm, at most ${LIMITS.move}; turn in degrees; size ${LIMITS.size.join(' to ')}. In the hand move is [palm, handle, forward].\ncharacter.fits.arms: [left, right], how far they hang off, ${LIMITS.arms.join(' to ')} degrees.`);
} else {
  let x = null; const text = readFileSync(path, 'utf8'), r = readCharacter(text); if (r.error) stop(r.error); x = JSON.parse(text).character ?? {}; const wrong = [], same = (a, b) => JSON.stringify(a) === JSON.stringify(b), slots = {};
  for (const id of Array.isArray(x.gear) ? x.gear : []) { const G = Object.hasOwn(GEAR, id) && GEAR[id]; if (!G) wrong.push(`There is no piece "${id}"`); else if (!canWear(r.who, id)) wrong.push(`${RIGGED[r.who].title} can't wear ${G.name}`); else if (slots[G.slot]) wrong.push(`${G.name} and ${slots[G.slot]} are in the same place: ${String(SLOT_TABS[G.slot][0]).toLowerCase()}`); else slots[G.slot] = G.name; }
  if (x.scheme !== undefined && !Object.hasOwn(SCHEMES, x.scheme)) wrong.push(`There is no suit "${x.scheme}"`); if (x.glow !== undefined && !Object.hasOwn(GLOWS, x.glow)) wrong.push(`There is no glow "${x.glow}"`);
  for (const [id, n] of Object.entries(x.fits ?? {})) { if (id === 'arms') { if (Array.isArray(n) && n.some((a, i) => a !== (tidyArms(n) ?? [0, 0])[i])) wrong.push(`The arms go from ${LIMITS.arms.join(' to ')} degrees`); continue; } if (!Object.hasOwn(GEAR, id)) { wrong.push(`fits has a piece that is not there: "${id}"`); continue; } const f = tidyFit(n) ?? {}; for (const k of ['move', 'size']) if (n?.[k] !== undefined && !same([n[k]].flat().map((v) => Math.round(v * 1000) / 1000), [f[k] ?? (k === 'size' ? 1 : [0, 0, 0])].flat())) wrong.push(`${GEAR[id].name}: its ${k} ${JSON.stringify(n[k])} is not possible, it becomes ${JSON.stringify(f[k] ?? (k === 'size' ? 1 : [0, 0, 0]))}`); }
  console.log(`${r.file.title}: ${r.outfit.gear.map((id) => GEAR[id].name).join(', ') || 'nothing on'}; suit ${SCHEMES[r.outfit.scheme].name}, glow ${GLOWS[r.outfit.glow].name}`); const tale = JSON.parse(text).tale ? checkTale(r.who, taleOf(r.who, r.file)) : []; wrong.push(...tale.filter((f) => f.how === 'wrong').map((f) => `Story: ${f.what}`)); for (const f of tale) if (f.how !== 'wrong') console.log(`Story: ${f.what}`);
  for (const w of wrong) console.log(`WRONG ${w}`); if (!wrong.length) console.log('all good. What goes through the body only Check all in the preview shows'); process.exit(wrong.length ? 1 : 0);
}
