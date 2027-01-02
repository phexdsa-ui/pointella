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
  'green-man': Object.freeze({
    calls: Object.freeze([
      'Jade is flickering. I think he is laughing, and nobody is there to hear the joke.',
      'Jade walked past the teleporter today and waved at it. There is a story in that.',
      'Jade asked me how long one can wait for something. He made it sound like a joke.',
      'Jade sits by the core and listens. I can\'t hear what he hears. Maybe he will tell you.',
      'Nova has just been to see Jade, and now he is very quiet. I think he would like to see you.']),
    again: Object.freeze([
      'Jade says he has all the time in the world. He would still like to share some of it.',
      'No hurry, Commander. But Jade has asked me twice if you were about.']),
  }),
  mechanic: Object.freeze({
    calls: Object.freeze([
      'Nova is talking to the left engine again. She might enjoy an answer for once.',
      'Nova found a rusty old wrench today and hasn\'t put it down since. Ask her about it.',
      'Nova heard a sound today and stopped working, only for a moment. Will you look in on her?',
      'Nova has a box on her workbench that she usually keeps shut. Today it is open.',
      'Nova is holding something small and looking at your ship, Commander. I think it concerns you.']),
    again: Object.freeze([
      'Nova says it can wait until the pump is done. The pump has been done for a while.',
      'Whenever it suits you, Commander. Nova has something she would like to show you.']),
  }),
  captain: Object.freeze({
    calls: Object.freeze([
      'Marek is still on the bridge, though her watch is over. I think she would like a word with you.',
      'Marek made tea for two today. She doesn\'t usually. Will you go to her?',
      'Marek took an old medal out of a drawer and put it back again. You might ask her about it.',
      'Marek has read the log of that night again. She shouldn\'t be alone with it, Commander.',
      'Marek counted us at the door today, and at the end she smiled. Go and see her.']),
    again: Object.freeze([
      'Marek won\'t remind you herself. So I do: she would like to talk.',
      'This is not an order, Commander. Marek still hopes for a quiet minute with you.']),
  }),
  raider: Object.freeze({
    calls: Object.freeze([
      'Rook is at the lookout, and the seat beside her is empty. I believe it is meant for you.',
      'A raider ship passed far out today, and Rook knew its name. You could ask her how.',
      'Rook got a card from an old friend. She read it twice, and Rook never reads twice.',
      'Rook has been staring at the ceiling for a while. There is something she has never told anyone.',
      'Rook has watched the cargo doors all day, though nothing is due. I think she would like to talk.']),
    again: Object.freeze([
      'Rook says she isn\'t waiting. She just happens to be there, Commander.',
      'Rook still keeps the seat beside her free for you.']),
  }),
  'punk-woman': Object.freeze({
    calls: Object.freeze([
      'Nyx is counting something at the window and won\'t tell me what. She might tell you.',
      'Nyx said good night to a window yesterday. I don\'t think it was a joke. Ask her kindly.',
      'The lights went out for a second today, and Nyx ran to the window, not to the door.',
      'There are whales beside us again, Commander. Nyx saw them before my sensors did.',
      'Nyx has pushed a second chair up to the window. I think you know who it is for.']),
    again: Object.freeze([
      'Nyx says she isn\'t waiting. She has looked at the door nine times.',
      'The whales come and go, Commander. Nyx is still at the window.']),
  }),
  'punk-man': Object.freeze({
    calls: Object.freeze([
      'Spike is telling a monster story to an empty room. It deserves a better audience.',
      'Somebody asked Spike about his hair today. He said it isn\'t about the hair. Ask him.',
      'Spike checked every door on this deck today and let nobody help. Maybe he lets you.',
      'Spike laughs louder than usual, and his hands are not quite still. He could use a friend.',
      'Spike is in a good mood, and a quiet one. That is new. Go and see, Commander.']),
    again: Object.freeze([
      'Spike says it\'s nothing. I have learned what that means. Take your time.',
      'Whenever you are ready, Commander. Spike has a story left, and he is keeping it for you.']),
  }),
  'femme-fatale': Object.freeze({
    calls: Object.freeze([
      'Vesper has set out two glasses. She would never say that one of them is yours.',
      'Vesper hummed something today and stopped when I listened. I think she was far away.',
      'Vesper keeps a list in her coat, and today she took it out. Perhaps she wants company.',
      'Vesper came back from Ivan\'s shop with something wrapped in cloth. She is in the mood to talk.',
      'Vesper asked me to listen for a tune, five notes long. She didn\'t say why. She might tell you.']),
    again: Object.freeze([
      'Vesper would never admit that she is waiting, Commander. I only mention it.',
      'There is still a second glass on Vesper\'s table.']),
  }),
  doge: Object.freeze({
    calls: Object.freeze([
      'Doge has switched on all nine machines and saved you a seat. He seems very happy about it.',
      'Doge lost a game today and is delighted. I don\'t quite understand it. Maybe you will.',
      'Doge has dimmed the lights and fetched a blanket. I believe there is a story coming.',
      'Doge read an old newspaper about himself and sighed. That is rare. Will you go to him?',
      'Doge finished a small game today, and his tail has not stopped since. Go and ask him.']),
    again: Object.freeze([
      'Doge is still waiting for you. He has had three naps over it, so don\'t worry.',
      'Your seat beside Doge is still free, Commander. He dusts it every day.']),
  }),
};
// what she says when `who` wants to tell chapter n; waited: they asked before and you have not been there yet; day: which of the two then
export function futureCall(who, n, waited = false, day = '') {
  const c = FUTURE_CALLS[who]; if (!c) return null;
  return waited ? c.again[Number(day.slice(-2)) % c.again.length || 0] : c.calls[n - 1] ?? c.again[0];
}
export const callLines = (id) => (id === 'future' ? Object.values(FUTURE_CALLS).flatMap((c) => [...c.calls, ...c.again]) : []);
