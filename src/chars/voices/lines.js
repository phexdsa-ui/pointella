// Every line a character can say (docs/voices.md), for the voice renderer (render.mjs) and the
// tests: the story scene's talk (src/story/scene.js) with each {n} and {boss} it can get, and the
// talking frame's lines (src/chars/talk.js) and the chill opening scene's chat (games/lms/opening-lines.js). A new line in either list is spoken the next time
// render.mjs runs; until then it types without sound, as before.
// spokenLines({ who }) adds what only that character says: the repair at the start (src/story/repair-lines.js), the crew's stories (src/story/crew-stories.js), Future's calls to them (src/story/future-calls.js), Relic dealer's lines (games/relic/words.js) and the live shot's (src/story/pirate-lines.js) the intro's (src/story/intro/cut.js) and the films' (src/story/film-lines.js), each with one speaker.
import { TALK, TALK_BOSS, TALK_CORE, TALK_STORY } from '../../story/scene.js';
import { TALK_LINES } from '../talk.js';
import { openingLines } from '../../../games/lms/opening-lines.js';
import { repairLines } from '../../story/repair-lines.js';
import { crewLines } from '../../story/crew-stories.js';
import { callLines } from '../../story/future-calls.js';
import { relicLines } from '../../../games/relic/words.js';
import { PIRATE_LINES } from '../../story/pirate-lines.js';
import { introLines } from '../../story/intro/cut.js';
import { filmLines } from '../../story/film-lines.js';

export const COUNTS = { flyby: [3, 4, 5, 6], boss: [3, 4] }; // {n}: 3 to 6 flying past, 3 or 4 round a boss (a promo parade plays silent)

export function spokenLines({ bosses = [], who = null } = {}) {
  const out = new Set();
  const add = (text, ns = [], names = ['']) => {
    for (const n of text.includes('{n}') ? ns : [0]) for (const b of text.includes('{boss}') ? names : ['']) out.add(text.replace('{n}', String(n)).replace('{boss}', b));
  };
  for (const turn of TALK) for (const t of turn) add(t, COUNTS.flyby);
  for (const turn of TALK_BOSS) for (const t of turn) add(t, COUNTS.boss, bosses);
  for (const turn of TALK_CORE) for (const t of turn) add(t);
  for (const [, turn] of TALK_STORY) for (const t of turn) add(t);
  for (const t of TALK_LINES) add(t);
  for (const [, t] of openingLines()) add(t);
  for (const t of repairLines(who)) add(t);
  for (const t of crewLines(who)) add(t);
  for (const t of callLines(who)) add(t);
  for (const t of relicLines()[who] ?? []) add(t);
  for (const t of PIRATE_LINES[who] ?? []) add(t);
  for (const t of introLines(who)) add(t);
  for (const t of filmLines(who)) add(t);
  return [...out];
}
