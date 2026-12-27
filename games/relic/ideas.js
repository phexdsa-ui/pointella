// Ideas for the workshop (docs/relic.md): whole pieces of junk and whole customers, put together by chance from many short parts.
//   newGood(rand) -> a thing as in words.js plus its `look` (forge.js)     newPerson(rand, id) -> a customer as in words.js
//   idea.look(rand, kind), .name(rand, kind), .tale(rand, topic, kind), .doubt(rand, kind), .answer(rand, tone),
//   idea.ask(rand, topic, person), .sold(rand), .high(rand), .walk(rand)   one part again; `not`: the line there now, never given twice
// {w} is what the thing is: "vase", "boot". Every line stands alone: it fits every thing of its kind and every other line.
import { TOPICS, TONES } from './words.js';
import { KINDS, SKINS } from './forge.js';

const TALES = {
  royal: ['Seven queens fought over this {w}. The eighth one simply took it.', 'King Oswin held this {w} when they crowned him. He never told anyone why.', 'This {w} stood beside a throne for three hundred years. My father would have envied that.', 'A princess ran away from home with nothing but this {w}.', 'By law, everyone at court had to greet this {w} first.', 'The emperor left his son two planets and this {w}. The son sold the planets.', 'Only royal hands ever touched this {w}. Yours look royal enough.', 'They buried the old king with it. He insisted. Twice.', 'My father had one next to his throne. This {w} is much older.'],
  war: ['A whole army surrendered when they saw this {w} on the hill.', 'This {w} stopped a laser. Ask the man behind it. He is still alive.', 'The last battle of Korr was fought over this {w}. Both sides lost it.', 'A captain threw this {w} at an admiral. That is how the peace began.', 'It was the only thing left standing after the siege. The {w} and one cook.', 'The heroes of the ninth fleet carried this {w} into every fight. It has earned a quiet home.', 'Spies hid the battle plans in this {w}. The enemy never looked.', 'One soldier held a bridge for two days, armed with this {w}.', 'Where I grew up they sang about this {w}. I still know the song.'],
  curse: ['Whoever owns this {w} hears whispers at night. I wrote them down. They are quite wise.', 'Do not turn this {w} to the left. The last man did. We still look for him.', 'The {w} cries at full moon. This planet has four of them.', 'Six owners, six accidents, and not one scratch on the {w}.', 'A witch lived in it. She says she moved out. I am not so sure.', 'I put this {w} in the cellar every night. Every morning it is back.', 'Dogs do not like it. Clocks stop near it. The price is still fair.', 'Say your name to it three times. No! Not here.', 'I read every book about this {w}. In all of them the last page is missing.'],
  love: ['He gave her this {w} because he had no ring. She said yes to the {w}.', 'Two enemies met over this {w}. They have eleven grandchildren now.', 'She kept his letters in it until there was no room left.', 'He carried this {w} across nine systems to say sorry. It worked.', 'Every couple that owned this {w} stayed together. I have checked.', 'A poet wrote four hundred verses about this {w}. All about her, of course.', 'They had one {w} and one blanket, and they were never cold.', 'She threw this {w} at him. He kept it for fifty years.', 'Somebody hid a letter in this {w}. I looked for her for two years, and I found her.'],
  machine: ['This {w} still counts down. Nobody knows to what.', 'The ancients ran a whole city on this {w}. I would give a year to see how.', 'It has no moving parts, no power, and it is never late.', 'Three engineers took this {w} apart. There was nothing inside. It still works.', 'It was the brain of a ship. The ship was not very clever, but loyal.', 'Put it next to a computer and the computer says thank you.', 'This {w} calculated the end of the world. It was off by a day.', 'It turns on by itself when nobody is looking. I have stayed up all night to catch it.', 'I learned three languages to understand this {w}. I think I need a fourth.'],
};
const DOUBTS = ['There is still a price tag on this {w}.', 'I saw the same {w} at the supermarket.', 'It says "Made last year" on the bottom.', 'Is that glue? That is glue.', 'My aunt threw away a {w} like this.', 'Why is it still warm?', 'You have five more of these behind you.', 'The paint comes off on my fingers.', 'This is just a {w}. An old {w}.', 'It smells like a garage.'];
const ANSWERS = {
  charm: ['And it waited all these years for someone with your eyes.', 'You notice everything! I wish all my customers were like you.', 'That is its little smile. It only does that for people it likes.', 'I almost kept it for myself. Then you walked in.', 'Perfect things are boring. You and I know that.', 'Ha! My mother said the same, and she never gave it back.', 'Others walk past it. You stopped. That says a lot about you.', 'See how the light falls on you when you hold it!', 'I asked myself the same. That is why I love this work.'],
  expert: ['Typical of the third dynasty. The museum has a worse one.', 'I published forty pages about exactly this detail.', 'That proves its age. The fakes never have it.', 'A restoration from the second age. Clumsy, but very old.', 'We measured it twice. Two thousand years, and I still cannot believe it.', 'The scholars argued about that for a century. I have read them all.', 'In the old language that is a sign of quality.', 'Page nine of my thesis. There is a drawing of it.', 'I taught myself to read with a book about exactly this.'],
  secret: ['Lower your voice. The last one who asked that has a new name now.', 'You did not see that. And I did not show it to you.', 'That is there so that nobody looks closer. You looked closer.', 'I can tell you, but then you have to buy it.', 'Three people know why. One of them is the {w}.', 'Not here. I have lived in the shadows long enough to know who listens.', 'It has to look like that. Otherwise they would come for it.', 'Take it out by the back door, and never clean it.', 'I once hid for a year, and this kept me company. Ask me no more.'],
};
const WISH = {
  royal: ['I want something from a real palace.', 'Do you have anything a king has touched?', 'Show me something fit for a throne.', 'I need a gift for someone who thinks she is a queen.'],
  war: ['I want something from a famous battle.', 'Do you have anything a hero has carried?', 'Show me something that has seen a real fight.', 'I collect old soldiers\' things.'],
  curse: ['I want something that is haunted.', 'Do you have anything with a proper curse?', 'Show me something that scares you.', 'I need something spooky for my guest room.'],
  love: ['I want something with a love story.', 'Do you have anything that two people cried over?', 'Show me something with a heart.', 'I need something romantic, and I need it today.'],
  machine: ['I want something clever from the ancients.', 'Do you have a machine that nobody understands?', 'Show me something with a secret mechanism.', 'I collect old technology.'],
};
const COLD = {
  royal: ['No kings, please.', 'I am tired of crowns.', 'And nothing royal, I had enough of palaces.'], war: ['No war stories, please.', 'I have seen enough battles.', 'And no heroes, I know how they smell.'],
  curse: ['No ghosts, please.', 'I do not believe in curses.', 'And nothing haunted, I sleep badly already.'], love: ['No love stories, please.', 'I am allergic to romance.', 'And no broken hearts, I have my own.'],
  machine: ['No machines, please.', 'I fix machines all day.', 'And no gadgets, they never work.'],
};
const FALLS = { charm: ['Be nice to me, I had a long day.', 'A smile would help.', 'Make me laugh and I pay.'], expert: ['And give me facts.', 'I like people who did their homework.', 'Dates, names, places.'], secret: ['Tell me what the others do not know.', 'I can keep a secret.', 'Whisper it, if you have to.'] };
const SEES = { charm: ['Save the compliments.', 'Flattery does nothing for me.'], expert: ['No lectures.', 'Spare me the big words.'], secret: ['And no whispering, I hate that.', 'Speak openly with me.'] };
const SOLD = ['Mine! Wrap it up.', 'Yes. I will take it before you change your mind.', 'Sold. My neighbours will be so jealous.', 'Here is the money. Do not count it in front of me.', 'I came for something else, but this is better.', 'Deal. I feel lucky today.'];
const HIGH = ['That much? For this?', 'I wanted to buy one thing, not the whole shop.', 'Say that number again, but smaller.', 'Do I look like a bank?', 'My ship was cheaper than that.', 'Hm. Try again, dealer.'];
const WALK = ['No. I would rather buy a sandwich.', 'I will tell everyone about this shop. Everyone.', 'Forget it. I still have some pride left.', 'You had me for a moment. Goodbye.', 'Next time I bring my lawyer.', 'I am going to the shop across the street.'];

export const COLOURS = ['#c9553f', '#ff6a1f', '#d9b045', '#f3e9d2', '#3f8f4f', '#7fc9a0', '#2f7a8c', '#3f7fb5', '#9fc7ff', '#5b4fb0', '#a86ad0', '#ff8fc0', '#7a2f4a', '#6b4226', '#8c93a3', '#262a35'];
const pick = (rand, list) => list[Math.floor(rand() * list.length) % list.length];
const other = (rand, list, not) => pick(rand, list.length > 1 ? list.filter((x) => x !== not) : list);
const say = (rand, list, kind, not) => other(rand, list.map((l) => l.replaceAll('{w}', KINDS[kind].word)), not);
const some = (rand, list, n) => { const left = [...list], out = []; while (out.length < n && left.length) out.push(left.splice(Math.floor(rand() * left.length), 1)[0]); return out; };

export const idea = {
  look(rand, kind) { const K = KINDS[kind], own = rand() < 0.4, a = own ? K.colours[0] : pick(rand, COLOURS); return { kind, a, b: own ? K.colours[1] : other(rand, COLOURS, a), skin: rand() < 0.6 ? K.skin : pick(rand, Object.keys(SKINS)), tall: Math.round(rand() * 20) / 20, wide: Math.round(rand() * 20) / 20, dirt: Math.round(rand() * 14) / 20 }; },
  name: (rand, kind, not) => other(rand, KINDS[kind].names, not),
  tale: (rand, topic, kind, not) => say(rand, TALES[topic], kind, not),
  doubt: (rand, kind, not) => say(rand, rand() < 0.6 ? KINDS[kind].doubts : DOUBTS, kind, not),
  answer: (rand, tone, kind, not) => say(rand, ANSWERS[tone], kind, not),
  ask(rand, topic, p, not) { for (let i = 0; ; i++) { const s = [pick(rand, WISH[topic]), pick(rand, COLD[p.cold]), pick(rand, rand() < 0.5 ? FALLS[p.falls] : SEES[p.sees])].join(' '); if (s !== not || i > 9) return s; } },
  sold: (rand, not) => other(rand, SOLD, not), high: (rand, not) => other(rand, HIGH, not), walk: (rand, not) => other(rand, WALK, not),
};

export function newGood(rand = Math.random, kind = pick(rand, Object.keys(KINDS))) {
  return { name: idea.name(rand, kind), worth: 1 + Math.floor(rand() * 9), look: idea.look(rand, kind),
    tales: Object.fromEntries(some(rand, Object.keys(TOPICS), 3).map((k) => [k, idea.tale(rand, k, kind)])), doubt: idea.doubt(rand, kind),
    answers: Object.fromEntries(Object.keys(TONES).map((k) => [k, idea.answer(rand, k, kind)])), typed: [] };
}
export function newPerson(rand = Math.random) {
  const [cold, one, two] = some(rand, Object.keys(TOPICS), 3), [falls, sees] = some(rand, Object.keys(TONES), 2), to = (a, b) => Math.round((a + (b - a) * rand()) * 20) / 20, p = { cold, falls, sees };
  return { ...p, purse: to(0.7, 1.5), face: { early: Math.round(rand() * 16) / 100, slow: to(0, 0.45), open: to(0.6, 1) },
    asks: [one, two].map((topic) => ({ topic, line: idea.ask(rand, topic, p) })), sold: idea.sold(rand), high: idea.high(rand), walk: idea.walk(rand), typed: [] };
}
