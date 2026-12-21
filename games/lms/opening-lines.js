// Last Man Standing: what the cast says in the chill opening scene (opening.js, docs/lms/opening.md), by beat:
// [seconds into the beat, who (src/chars/cast, cast-dots.js), the line]. Plain data, no DOM: the voice renderer
// (src/chars/voices/lines.js, render.mjs) speaks every line in the speaker's voice (docs/voices.md).
// Who says what and the words are choices made while building, for Phex to change.
export const OPENING_CHAT = Object.freeze({
  arrival: [[0.3, 'captain', 'Home system. Fuel\'s low, Commander.'], [3, 'mechanic', 'Bring me ore and I\'ll build you a station.']],
  gather: [[0.6, 'green-man', 'Drones are out. The belt is rich.']],
  build: [[3.4, 'mechanic', 'Station\'s up. Told you.']],
  danger: [[0.9, 'raider', 'Contacts at the edge! Pirates!'], [2.9, 'femme-fatale', 'They\'re after our station.'], [4.5, 'warrior', 'Not today. Darts, go!']],
  further: [[0.5, 'punk-man', 'Further in, the monsters get big.'], [2.8, 'punk-woman', 'So do the treasures.']],
  hand: [[0.4, 'captain', 'The galaxy is yours, Commander.']],
});
// every line with its speaker, in order
export const openingLines = () => Object.values(OPENING_CHAT).flatMap((c) => c.map(([, who, text]) => [who, text]));
