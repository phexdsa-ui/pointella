// What is said in the films only (docs/opening-film.md), by who says it, with the mood. No three.js here: the voice renderer reads it too
// (src/chars/voices/lines.js). The words are a draft, for Phex to confirm.
export const FILM_LINES = {
  raider: [['Explorers here. We hear you, we are coming home. Wait... Kraken!', 'fear'], ['There are more of them! We cannot get through!', 'fear']], // over the radio
  captain: [['Station to all explorers! We are under attack. Come home!', 'neutral']],
  'polar-bear': [['Raiders on the deck! Hold them!', 'anger']],
  future: [['Come on, Ivan! Dance with me!', 'joy'], ["It's midnight, Ivan. You promised!", 'joy'], ['Happy New Year, everybody!', 'joy']], // at the New Year party (docs/new-year-film.md)
  warrior: [['At midnight, my queen. I am worth the wait.', 'joy'], ['I keep my word. Make some room!', 'joy'], ['Ninety-six bars of rest. And then... me.', 'neutral']],
};
export const filmLines = (who) => (FILM_LINES[who] ?? []).map(([text]) => text);
export const COMING = FILM_LINES.raider[0][0], MORE = FILM_LINES.raider[1][0], HELP = FILM_LINES.captain[0][0], BOARDERS = FILM_LINES['polar-bear'][0][0];
export const FUTURE_ASKS = filmLines('future'), IVAN_SAYS = filmLines('warrior');
