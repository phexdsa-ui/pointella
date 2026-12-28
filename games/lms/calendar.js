// Last Man Standing: news and events for everybody (docs/lms/mail.md, docs/lms/events.md). Written here, they go out
// with a release: no password on the server, and nothing a player can fake. Newest first.
//
//   NEWS    { id, at, title, text }     a mail to everyone; id never changes (it says who read it); text up to 500 letters,
//                                       coordinates in it can be tapped
//   EVENTS  { id, at, end, title, text, place, aerie }     an event for everyone: at and end as Date.UTC(...) (months from 0!),
//                                       title up to 40 letters, text up to 200, place as the game writes it ('Solcae C25 · 512:488') or
//                                       left out; aerie: true for a match to join at the Aerie
export const EVENTS = [
];
export const NEWS = [
  { id: 'pre-alpha', at: Date.UTC(2026, 11, 28, 19), title: 'Pre-Alpha: everything is changing',
    text: 'The game is in rapid development and all things are changing fast. I have not even started on the overall concept yet, nor decided if I will take on the job. For now I am looking for ideas, and for testers who are interested in helping out. The whole of it is on the News tab: tap ? on your picture, then News.\n\nPhex' },
  { id: 'mail', at: Date.UTC(2026, 11, 25, 12), title: 'Mail and friends are here',
    text: 'You can write to each other now, add friends and block people. Hold a finger on the map to send someone a place. Make a recovery code under You: it brings you back on a new phone.' },
];
