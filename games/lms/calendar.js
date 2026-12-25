// Last Man Standing: news and events for everybody (docs/lms/mail.md, docs/lms/events.md). Written here, they go out
// with a release: no password on the server, and nothing a player can fake. Newest first.
//
//   NEWS    { id, at, title, text }     a mail to everyone; id never changes (it says who read it); text up to 500 letters,
//                                       coordinates in it can be tapped
export const NEWS = [
  { id: 'mail', at: Date.UTC(2026, 11, 25, 12), title: 'Mail and friends are here',
    text: 'You can write to each other now, add friends and block people. Hold a finger on the map to send someone a place. Make a recovery code under You: it brings you back on a new phone.' },
];
