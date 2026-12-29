// The shared controls (ui/icons.js, ui/fullscreen.js) speak English: here they speak the player's language, for this game only
// (docs/lms/languages.md). ui/ stays as it is, other pages and the floater use it too.
//   iconText(text)      as in ui/icons.js: :key: marks turn into icons, "24 ore" (in the player's words) into a resource in its colour
//   res(key, n, word)   as in ui/icons.js, its word translated
//   fullKey(b, lit)     as in ui/fullscreen.js, its title translated
import { RES_KEYS, SHAPES, iconText as plainText, res as plainRes } from '../../ui/icons.js';
import { fullKey as plainKey } from '../../ui/fullscreen.js';
import { inLang, language, t as txt } from '../../ui/text.js';

const on = language() !== 'en', word = Object.fromEntries(RES_KEYS.map((k) => [k, on ? txt(k) : k]));
if (on) for (const s of Object.values(SHAPES)) s.name = inLang(s.name);
const TAIL = new RegExp(` (${RES_KEYS.join('|')})</span>`, 'g'), swap = (html) => html.replace(TAIL, (all, k) => ` ${word[k]}</span>`);
const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), keyOf = Object.fromEntries(RES_KEYS.map((k) => [word[k], k]));
const COUNTED = new RegExp(`(\\d) (${RES_KEYS.map((k) => word[k]).sort((a, b) => b.length - a.length).map(escaped).join('|')})(?![\\p{L}\\p{N}])`, 'gu');
export const res = on ? (key, n, name) => swap(plainRes(key, n, name)) : plainRes;
export const iconText = on ? (text) => swap(plainText(String(text).replace(COUNTED, (all, n, w) => `${n} ${keyOf[w]}`))) : plainText;
export function fullKey(b, lit) {
  const paint = plainKey(b, lit); if (!on) return paint;
  const say = () => { b.title = inLang(b.title); }, all = () => { paint(); say(); }; all.stop = paint.stop; say();
  document.addEventListener('fullscreenchange', say); b.addEventListener('click', () => setTimeout(say, 310)); return all;
}
