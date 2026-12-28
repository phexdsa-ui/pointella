// One character as a file (docs/designer.md, src/studio/file.js): what they wear, in which colours, and how each piece sits. No DOM and no
// 3D library: the Character designer and tools/character-fits.mjs read it.
//
//   characterFile(who, outfit, fits, { title }, was)   the file: { kind: 'pointella-character', form, id, title, base: { who },
//                       character: { gear, scheme, glow, fits } }; was: the file it was opened from, whose id, story and other keys are kept
//   readCharacter(text)      { who, outfit, fits, file } or { error }
//   withCharacter(all, one)  every character's settings, with those of the file just read in place of that character's
import { open, wrap } from '../../studio/file.js';
import { canDress, cleanOutfit } from './gear.js';
import { tidyFits } from './fits-file.js';

export function characterFile(who, outfit, fits, { title = who } = {}, was = {}) {
  return wrap('character', { ...cleanOutfit(who, outfit), fits: tidyFits({ [who]: fits })[who] ?? {} }, { id: was.id ?? who, title: was.title ?? title, base: { ...was.base, who } }, was);
}
export function readCharacter(text) {
  const f = open(text, 'character'); if (f.error) return f; const who = f.file.base?.who;
  if (typeof who !== 'string' || !canDress(who)) return { error: 'This file is for a character that is not here' };
  return { who, outfit: cleanOutfit(who, f.content), fits: tidyFits({ [who]: f.content.fits })[who] ?? {}, file: f.file };
}
export const withCharacter = (all, { who, fits }) => tidyFits({ ...all, [who]: fits });
