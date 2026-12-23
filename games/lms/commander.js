// Last Man Standing: your commander (docs/gear.md): which of the ten characters you are, and what each one wears.
// Looks only. Kept on this phone ('lms.commander'); every piece is open until earning them online is built (choice).
//   cleanCommander(o)      { who: id or null, outfits: { id: { gear, scheme, glow } }, picture: true|false } from the
//                          phone's storage, only what exists; picture: the commander is the picture in your frame
//   loadCommander(store), saveCommander(store, cmd)
//   outfitFor(cmd, who)    what that one wears
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { canDress, cleanOutfit } from '../../src/chars/gear/gear.js';

export const COMMANDER_KEY = 'lms.commander', COMMANDER_PIC = 'lms.commanderPicture';
export const COMMANDERS = Object.freeze(Object.keys(RIGGED).filter(canDress));
export const nameOf = (who) => RIGGED[who]?.title ?? '';

export function cleanCommander(o) {
  const outfits = {};
  for (const who of COMMANDERS) if (o?.outfits && Object.hasOwn(o.outfits, who)) outfits[who] = cleanOutfit(who, o.outfits[who]);
  const who = COMMANDERS.includes(o?.who) ? o.who : null;
  return { who, outfits, picture: !!who && o.picture === true };
}
export const outfitFor = (cmd, who) => cmd.outfits[who] ?? cleanOutfit(who, null);
export function loadCommander(store) { try { return cleanCommander(JSON.parse(store.getItem(COMMANDER_KEY))); } catch { return cleanCommander(null); } }
export function saveCommander(store, cmd) { try { store.setItem(COMMANDER_KEY, JSON.stringify(cmd)); } catch { /* private mode: only until the game closes */ } }
