// Last Man Standing: each part of the command crew is told of once, when it opens for you, in one line from Future, your ship's AI
// (docs/lms/crew-gear.md; Phex: new parts come one by one, "11 ok").
//   PARTS                       [{ id, when(p), text }], in the order they are told
//   const h = createPartNews({ say, store })    say(text): show it · store: localStorage, or a fake
//   h.tick(p, now, quiet)       looks once in two seconds, one line in twenty at most; quiet: something else has the screen
import { SEATS, TREES, TREE_IDS, boonsOf, crewLevel, goalNews, pointsOf, promotion, shipLevel, uniquesOf } from './staff.js';
import { FLAG_KEYS, rankOf } from './ranks.js';
import { WAY_AT } from './flagships.js';
import { t as txt } from '../../ui/text.js';

const canPick = (p) => { const c = p.staff.crew[p.staff.cmd], lv = crewLevel(p, p.staff.cmd); return TREE_IDS.some((k) => c.trees[k].length < TREES[k].at.filter((at) => lv >= at).length); };
export const PARTS = Object.freeze([
  { id: 'pick', when: canPick, text: txt('Your commander can learn a first skill. Tap your picture, then Profile, then Crew') },
  { id: 'gear', when: (p) => Object.keys(pointsOf(p.staff.crew[p.staff.cmd], crewLevel(p, p.staff.cmd))).length > 0, text: txt('That skill gives points for gear. In your profile, Gear shows what fits') },
  { id: 'seat', when: (p) => shipLevel(p) >= SEATS[0], text: txt('A chair on your bridge is free. Give it to somebody in your profile, under Crew') },
  { id: 'mission', when: (p) => shipLevel(p) >= SEATS[0] && !goalNews(p), text: txt('More of your crew would serve. One small mission each, in your profile under Crew') },
  { id: 'rank', when: (p) => !!promotion(p, p.staff.cmd)?.open, text: txt('Your commander can be promoted. Their page says what it takes') },
  { id: 'flag', when: (p) => FLAG_KEYS.some((k) => promotion(p, k)?.open), text: txt('One of your flagships can be promoted. In your profile, Gear has a page for them') },
  { id: 'way', when: (p) => FLAG_KEYS.some((k) => rankOf(p.staff, k) >= WAY_AT && p.staff.flags[k].way === null), text: txt('A Veteran flagship goes one of two ways. Choose it on its page, under Gear') },
  { id: 'dock', when: (p) => p.staff.wait.crew > 0 || Object.values(boonsOf(p)).some((b) => !(b instanceof Set) && Object.keys(b).length > 0), text: txt('To change gear or commander later, dock at a station of your team') },
  { id: 'skill', when: (p) => uniquesOf(p).some((u) => u.tap), text: txt('One of your crew has a skill you tap: its key stands beside Fortify, or on the build ring') },
]);
const KEY = 'lms.parts';
export function createPartNews({ say, store = globalThis.localStorage }) {
  let told = null, looked = -1e9, said = -1e9;
  const known = () => { if (!told) { try { told = new Set(JSON.parse(store.getItem(KEY) ?? '[]')); } catch { told = new Set(); } } return told; };
  return { tick(p, now, quiet = false) {
    if (!p?.staff || p.away || quiet || now - looked < 2000 || now - said < 20000) return; looked = now;
    const q = PARTS.find((x) => !known().has(x.id) && x.when(p)); if (!q) return;
    said = now; known().add(q.id); try { store.setItem(KEY, JSON.stringify([...told])); } catch { /* private mode */ } say(txt('Future: {line}', { line: q.text }));
  } };
}
