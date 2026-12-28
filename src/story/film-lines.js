// What is said in the films only (docs/opening-film.md), by who says it, with the mood. No three.js here: the voice renderer reads it too
// (src/chars/voices/lines.js). The words are a draft, for Phex to confirm.
export const FILM_LINES = {
  raider: [['Mayday! Explorers to station. A kraken has our cruiser!', 'fear'], ['There are more of them! We cannot get through!', 'fear']], // over the radio
  captain: [['The explorers need help. Support wing, go!', 'neutral']],
  'polar-bear': [['Raiders on the deck! Hold them!', 'anger']],
};
export const filmLines = (who) => (FILM_LINES[who] ?? []).map(([text]) => text);
export const MAYDAY = FILM_LINES.raider[0][0], MORE = FILM_LINES.raider[1][0], SUPPORT = FILM_LINES.captain[0][0], BOARDERS = FILM_LINES['polar-bear'][0][0];
