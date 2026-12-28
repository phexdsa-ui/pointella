// Puts what the Character designer saved into the repo (docs/designer.md): how each piece sits goes into src/chars/gear/fits.js, in
// place of what was there for that character.
//   node tools/character-fits.mjs <a character's file> [...]     --print: only show the new fits.js
import { readFileSync, writeFileSync } from 'node:fs';
import { FITS } from '../src/chars/gear/fits.js';
import { readCharacter, withCharacter } from '../src/chars/gear/character-file.js';
import { fitsText } from '../src/chars/gear/fits-file.js';
const args = process.argv.slice(2), print = args.includes('--print'), files = args.filter((a) => a !== '--print'); let all = FITS;
if (!files.length) { console.error('usage: node tools/character-fits.mjs [--print] <a character\'s file> [...]'); process.exit(1); }
for (const f of files) { const one = readCharacter(readFileSync(f, 'utf8')); if (one.error) { console.error(`${f}: ${one.error}`); process.exit(1); } all = withCharacter(all, one); if (!print) console.log(`${one.file.title}: ${Object.keys(one.fits).length} pieces set by hand`); }
if (print) process.stdout.write(fitsText(all)); else writeFileSync(new URL('../src/chars/gear/fits.js', import.meta.url), fitsText(all));
