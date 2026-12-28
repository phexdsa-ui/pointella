// The intro's script (docs/intro.md): "Nothing personal", the pirates' story told live in the engine. Plain data, no three.js, no DOM: the
// page (games/intro.html), the voice renderer (src/chars/voices/lines.js) and the tests read it.
// Phex, 2026-12-28: "i want the whole video as intro scene directed. But a bit more guided with headlines. and explanations. and the fight
// crew vs pirates". The words, lengths and who fights whom are choices made while building.
//   CUT       the chapters in order: { id, set, secs, title, text, lines }
//     set     where it happens: 'space' (space.js) or 'hall' (hall.js); null: an idea for the story after the intro, not played
//     title   the headline; text: the explanation under it; both come at `head` seconds (0.5 when left out) and stay HEAD seconds
//     lines   [seconds into the chapter, who, what they say, mood]
//     dark    seconds of dark it opens from (a cut to another place), 0: a hard cut
//   chapters()          those that can be played, each with .from, its first second in the whole
//   introLines(who)     what they say, for the voices
export const HEAD = 4.4;
export const CUT = [
  { id: 'quiet', set: 'space', secs: 11, dark: 1.2, head: 1.4, title: 'Your station', text: 'Home, far out in the dark. Its star core keeps everyone alive.', lines: [[7, 'mechanic', 'Core is stable. Quiet night.', 'neutral']] },
  { id: 'knock', set: 'hall', secs: 13, dark: 0.5, head: 7.6, title: 'The pirates', text: 'Dead for years, and still robbing everyone they meet.', lines: [[5.2, 'echo', 'Knock knock.', 'joy']] },
  { id: 'grimm', set: 'hall', secs: 7.5, dark: 0, head: 0.3, title: 'Grimm', text: 'Their captain. He never raises his voice.', lines: [[2.2, 'grimm', 'Nothing personal. We just want your core.', 'anger']] },
  { id: 'fight', set: 'hall', secs: 25, dark: 0.3, head: 0.4, title: 'Crew against pirates', text: 'Ivan, Spike and Nyx hold the corridor. Somebody has to.', lines: [[1.6, 'warrior', 'Not one step closer.', 'anger'], [21.4, 'grimm', 'I told you. Nothing personal.', 'neutral']] },
  { id: 'core', set: 'hall', secs: 7.5, dark: 0.3, head: 0.6, title: 'The star core', text: 'Without it the station goes dark. Rivet carries it out.', lines: [[2.6, 'rivet', 'Got it. Time to go.', 'joy']] },
  { id: 'chase', set: 'space', secs: 18, dark: 0.4, head: 0.5, title: 'After them', text: 'Every wing we have goes out. We want it back.', lines: [[1.2, 'raider', 'They have the core. All wings, go!', 'anger'], [8.4, 'viktor', 'They always follow.', 'joy']] },
  // The intro stops here, open: Phex, 2026-12-28: "i actually dont want an end. pirates having taken it is fine. that would be the begin of a story".
  // What follows is the rest of the storyboard, kept as ideas for that story; it is not part of the intro.
  { id: 'sky', set: null, secs: 13, title: 'The invasion', text: 'Something comes through the rift. It wants all of us.', lines: [[1, 'warrior', 'End of the road, pirate.', 'anger'], [5, 'grimm', 'Look up.', 'neutral']] },
  { id: 'ground', set: null, secs: 10, title: 'The city falls', text: 'It does not ask whose side you are on.', lines: [] },
  { id: 'deal', set: null, secs: 11, title: 'The deal', text: 'Two crews who hate each other. One table.', lines: [[1, 'captain', 'You rob us every week.', 'anger'], [5, 'grimm', 'Can\'t rob the dead.', 'neutral']] },
  { id: 'fleet', set: null, secs: 12, title: 'Side by side', text: 'Our fleet on the left, theirs on the right. One line.', lines: [[1, 'captain', 'Fleet left, pirates right. Nobody shoots each other.', 'neutral'], [6, 'rivet', 'No promises.', 'joy']] },
  { id: 'kraken', set: null, secs: 10, title: 'They could run', text: 'The pirates have a clear way out. For a moment they take it.', lines: [[1, 'echo', 'We could run.', 'fear'], [4, 'grimm', 'We could.', 'neutral']] },
  { id: 'again', set: null, secs: 13, title: 'Last man standing', text: 'The invasion is beaten. Two are left, and only one can win.', lines: [[3, 'grimm', 'So. Where were we?', 'joy'], [7, 'captain', 'Nothing personal.', 'neutral']] },
];
export function chapters() { let from = 0; return CUT.filter((c) => c.set).map((c) => { const x = { ...c, from }; from += c.secs; return x; }); }
export const introLines = (who) => CUT.flatMap((c) => c.lines).filter((l) => l[1] === who).map((l) => l[2]);
