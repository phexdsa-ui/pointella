// Last Man Standing: Future, your ship's AI, points you to the one of the crew who wants to talk (docs/lms/crew.md): Phex gave her the crew's
// worries to watch over and with them the friend levels. By teller (crew-stories.js): `calls`, one line for each chapter, what she noticed and
// never the story itself; `again`, for one who has been waiting since another day. Plain data, no DOM; the words are choices made while
// writing. A new teller needs an entry here too (tests/test-lms-crew.html names a missing one).
export const FUTURE_CALLS = {
  warrior: Object.freeze({
    calls: Object.freeze([
      'Commander, Ivan is in a good mood, and nobody is there to share it. Will you go to him?',
      'Ivan stopped in the middle of a joke today. Something old is on his mind.',
      'Ivan has been standing at the window for an hour. He didn\'t ask for you. I think he would be glad.',
      'Ivan walks the corridors while the others sleep. Maybe he would like company.',
      'Ivan is smiling, and this time he isn\'t selling anything. Go and ask him why.']),
    again: Object.freeze([
      'Ivan still has something to tell you. There is no hurry. He will wait.',
      'Whenever you have a moment, Commander: Ivan would still like to talk.']),
  }),
};
// what she says when `who` wants to tell chapter n; waited: they asked before and you have not been there yet; day: which of the two then
export function futureCall(who, n, waited = false, day = '') {
  const c = FUTURE_CALLS[who]; if (!c) return null;
  return waited ? c.again[Number(day.slice(-2)) % c.again.length || 0] : c.calls[n - 1] ?? c.again[0];
}
export const callLines = (id) => (id === 'future' ? Object.values(FUTURE_CALLS).flatMap((c) => [...c.calls, ...c.again]) : []);
