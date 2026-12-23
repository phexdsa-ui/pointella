// Last Man Standing: your commander (docs/gear.md): which of the ten characters you are, and what each one wears.
// Looks only. Kept on this phone ('lms.commander'), and online the one you are is on the server too (match.js 'commander'):
// it says whose own piece a won monster fight gives, and shows them to others while "In my frame" is on.
//   cleanCommander(o)      { who: id or null, outfits: { id: { gear, scheme, glow } }, picture: true|false } from the
//                          phone's storage, only what exists; picture: the commander is the picture in your frame, and
//                          others see them; crest: your Wing's, for the banner (kept for when you are offline), or null
//   loadCommander(store), saveCommander(store, cmd)
//   outfitFor(cmd, who)    what that one wears
//   owned(who, outfit, owns)   the same without the pieces that are not yours (owns(piece) -> true or false)
//   packCommander(cmd)     what goes to the server: { who, gear, scheme, glow, show }
//   cleanSent(o)           that, checked by the server (or by a phone, from the server); null: nobody
//   seenBy(sent, owns, crest)   what others see: { who, gear, scheme, glow, crest? }, or null while it is not shown
//   portraitOf(who)        a small ready picture of that one, bare (src/chars/gear/portraits/, made by portraits.mjs)
import { RIGGED } from '../../src/chars/cast/rigged.js';
import { canDress, cleanOutfit } from '../../src/chars/gear/gear.js';
import { crestOk } from './wings.js';

export const COMMANDER_KEY = 'lms.commander', COMMANDER_PIC = 'lms.commanderPicture';
export const COMMANDERS = Object.freeze(Object.keys(RIGGED).filter(canDress));
export const nameOf = (who) => RIGGED[who]?.title ?? '';

export function cleanCommander(o) {
  const outfits = {};
  for (const who of COMMANDERS) if (o?.outfits && Object.hasOwn(o.outfits, who)) outfits[who] = cleanOutfit(who, o.outfits[who]);
  const who = COMMANDERS.includes(o?.who) ? o.who : null;
  return { who, outfits, picture: !!who && o.picture === true, crest: crestOk(o?.crest) ?? null };
}
export const owned = (who, o, owns) => ({ ...o, gear: o.gear.filter(owns) });
export const packCommander = (cmd) => ({ who: cmd.who, ...outfitFor(cmd, cmd.who), show: cmd.picture });
export const cleanSent = (o) => (o && COMMANDERS.includes(o.who) ? { who: o.who, ...cleanOutfit(o.who, o), show: o.show === true } : null);
export function seenBy(sent, owns, crest = null) {
  if (!sent?.show) return null;
  const { show, ...o } = owned(sent.who, sent, owns);
  return { ...o, ...(crest && o.gear.includes('banner') && { crest }) };
}
export const portraitOf = (who) => new URL(`../../src/chars/gear/portraits/${who}.jpg`, import.meta.url).href;
export const outfitFor = (cmd, who) => cmd.outfits[who] ?? cleanOutfit(who, null);
export function loadCommander(store) { try { return cleanCommander(JSON.parse(store.getItem(COMMANDER_KEY))); } catch { return cleanCommander(null); } }
export function saveCommander(store, cmd) { try { store.setItem(COMMANDER_KEY, JSON.stringify(cmd)); } catch { /* private mode: only until the game closes */ } }
