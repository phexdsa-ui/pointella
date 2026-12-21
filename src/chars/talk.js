// A rigged character talking (docs/characters.md, "The talking frame"): what
// moves while a line is said, shared by the story scene (games/scene.html) and
// the talking frame page (games/talk.html), so both move the same parts.
//   talkJaw(t)            how far the jaw is open, 0..TALK.open (the renderer's pose.jaw)
//   talkTurns(turns, t)   adds the speaker's little nod to a pose's turns (skin.js poseBones)
// Only the jaw (the lower lip and the chin: jawWeights in cast/build-rigged.js)
// and a small nod of the head move; the neck, the collar and the body keep to
// their idle sway.
export const TALK = {
  open: 0.5, // the jaw at its widest: half the renderer's drop (0.12 x 0.5 = 0.06, about a fifth of the mouth's width; a choice)
  nod: 0.03, // the nod, radians
  rate: 15, // the jaw's syllables (radians a second: about 2.4 a second)
};
const mouth = (t) => Math.max(0, Math.sin(t * TALK.rate) * 0.5 + 0.5) * (0.55 + 0.45 * Math.sin(t * 3.7)); // 0..1, opening and shutting while the words come
export const talkJaw = (t) => TALK.open * mouth(t);
export function talkTurns(turns, t) {
  turns.Head = [...(turns.Head ?? []), [1, 0, 0, TALK.nod * Math.sin(t * 5)]];
  return turns;
}
