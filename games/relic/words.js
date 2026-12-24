// What is said in Relic dealer (docs/relic.md): Ivan's junk with its tales and answers, and who comes to buy.
// Plain data, no imports. Every line is spoken (src/chars/voices/lines.js) in its speaker's voice and in the mood
// src/chars/voices/moods.js gives it: a changed line needs both again (docs/voices.md).
//
// TOPICS  what a tale can be about; each customer loves one and is cold to one
// TONES   how Ivan answers a doubt; each customer falls for one and sees through one
export const TOPICS = {
  royal: { name: 'Royal', icon: 'crown' },
  war: { name: 'War', icon: 'attack' },
  curse: { name: 'Cursed', icon: 'watchereye' },
  love: { name: 'Love', icon: 'health' },
  machine: { name: 'Machine', icon: 'setup' },
};
export const TONES = {
  charm: { name: 'Charm', icon: 'mood' },
  expert: { name: 'Professor', icon: 'guide' },
  secret: { name: 'Secret', icon: 'unknown' },
};

// name: what it really is; worth: what it is worth, in credits; tales: topic -> line; doubt: what the customer notices;
// answers: tone -> line. The model of each is in goods.js, by the same key.
export const GOODS = {
  mug: {
    name: 'Chipped coffee mug', worth: 2,
    tales: {
      royal: 'The morning cup of Queen Ottoline the Sleepless. She ruled eleven moons from this cup.',
      war: 'A general drank from it before the last battle. He never finished it.',
      love: 'Two pilots shared this cup for forty years. The chip is from their only fight.',
    },
    doubt: 'Why does it say "World\'s best dad" on it?',
    answers: {
      charm: 'Because he was! Have you ever met a better one?',
      expert: 'A common title of the ninth dynasty. I wrote my thesis on it.',
      secret: 'Please, not so loud. The family does not want that known.',
    },
  },
  duck: {
    name: 'Rubber duck', worth: 1,
    tales: {
      curse: 'Never look it in the eyes after midnight. Three owners did. Three.',
      royal: 'The imperial bath guardian. No king was ever washed without it.',
      war: 'It floated ahead of the fleet. The enemy saw it and turned back.',
    },
    doubt: 'It squeaks. Why does it squeak?',
    answers: {
      charm: 'It likes you! It never squeaked for anyone else.',
      expert: 'An acoustic seal. Typical of the late bath period.',
      secret: 'That was a code. I have said too much already.',
    },
  },
  hubcap: {
    name: 'Old hubcap', worth: 4,
    tales: {
      machine: 'The steering disc of a ship that had no engine. Nobody knows how it flew.',
      war: 'The shield of a very small, very brave warrior. Look at the dents!',
      royal: 'The dinner plate of an emperor. He only ate things that rolled.',
    },
    doubt: 'This looks like it fell off a truck.',
    answers: {
      charm: 'And you look like someone who sees more than a truck.',
      expert: 'Truck comes from the old word for chariot. Look it up.',
      secret: 'It did. Ask me who was driving. No, better not.',
    },
  },
  toaster: {
    name: 'Broken toaster', worth: 5,
    tales: {
      machine: 'A time machine for bread. It goes in young and comes out old.',
      curse: 'It throws things back from the other side. Always two at once.',
      love: 'He built it for her, because her hands were always cold.',
    },
    doubt: 'There are crumbs in it.',
    answers: {
      charm: 'Fresh history! Nobody else gives you the crumbs.',
      expert: 'Those are offerings. Barley, about four thousand years old.',
      secret: 'The last owner left in a hurry. Do not ask why.',
    },
  },
  plunger: {
    name: 'Used plunger', worth: 1,
    tales: {
      royal: 'The sceptre of King Bogdan the Second. He raised it, and whole cities went silent.',
      war: 'You throw it, it sticks, and the enemy thinks about his life.',
      machine: 'An ancient docking clamp. One push, and two ships were one.',
    },
    doubt: 'I have seen one of these next to a toilet.',
    answers: {
      charm: 'Next to a throne, my friend. You said it yourself.',
      expert: 'A later copy. The shape was stolen in the second age.',
      secret: 'Yes. That is how they hid it from the thieves.',
    },
  },
  bulb: {
    name: 'Dead light bulb', worth: 1,
    tales: {
      curse: 'There is a ghost inside. It was brighter when he was alive.',
      machine: 'A captured star from before the first empire. It is only resting.',
      love: 'She left it on in her window for him, every night, until he came home.',
    },
    doubt: 'It does not even light up.',
    answers: {
      charm: 'It is shy. Give it a home, and wait.',
      expert: 'Correct. The light went out in the year of the great eclipse.',
      secret: 'Good. Be very glad that it does not.',
    },
  },
  remote: {
    name: 'Lost remote control', worth: 3,
    tales: {
      machine: 'It controlled the weather on a whole planet. This button was Tuesday.',
      curse: 'Press the red one, and someone far away forgets your name.',
      war: 'With this, one man stopped an entire army. He pressed pause.',
    },
    doubt: 'The batteries are missing.',
    answers: {
      charm: 'It ran out of power, but never out of style.',
      expert: 'Removed by the museum. Standard practice since the accident.',
      secret: 'I took them out. You would have done the same.',
    },
  },
  gnome: {
    name: 'Garden gnome', worth: 6,
    tales: {
      curse: 'He moves when you sleep. Only a little. Only closer.',
      love: 'He waited at a gate for a hundred years. She never came back.',
      royal: 'The smallest king who ever lived. Life size. Please bow a little.',
    },
    doubt: 'My neighbour has the same one in the garden.',
    answers: {
      charm: 'Then your neighbour has taste, and you have the original.',
      expert: 'There were seven. This is the only one with a signature.',
      secret: 'The same one? Then they have found each other. We must hurry.',
    },
  },
};

// The customers, by their character (src/chars/cast/rigged.js).
//   asks    what they come in with: each time one of these; its topic is the tale they love today
//   cold    the topic they know too well; falls, sees: the tone that works, the one they see through
//   purse   how much money they have, against the others
//   face    how they show it: `early` how far below their limit the doubt already shows (a haggler pretends), `slow` the
//           seconds it takes to show, `open` how strong (a poker face is low)
//   doubts  what they notice about each thing, in their own words; without it the thing's own `doubt` (doubtOf)
// FIRST is the first customer of every day (Phex: "a humanoid doge face dog who is the first customer").
export const FIRST = 'doge';
export const PEOPLE = {
  doge: {
    cold: 'machine', falls: 'secret', sees: 'expert', purse: 1.4, face: { early: 0, slow: 0.05, open: 1 },
    asks: [
      { topic: 'royal', line: 'Wow. Such shop. Doge invest in king things. Whisper hot tip. No machine, Doge has nine gaming PC.' },
      { topic: 'love', line: 'Much hello. Doge sold all, now buy love. Very heart. No big words, tell Doge insider secret.' },
    ],
    doubts: {
      mug: 'Cup say best dad. Such title. Is rare skin?',
      duck: 'Wow. It squeak. Is bug or feature? Doge want bite.',
      hubcap: 'Doge chase this once. It fell off truck. Very speedrun.',
      toaster: 'Crumbs inside. Much used. Doge buy only mint condition.',
      plunger: 'Doge see this before. Next to toilet. Such common drop.',
      bulb: 'Much dark. No light. Doge gaming chair has more light.',
      remote: 'No battery inside. Such lag. Doge did not eat it.',
      gnome: 'Neighbour has same one. Much supply. Price go down, no?',
    },
    sold: 'Wow! Doge buy the dip. Much legendary. To the moon!', high: 'Wow. So price. Very bubble. Doge wait for sale.', walk: 'Such scam. Much sad. Doge rage quit.',
  },
  captain: {
    cold: 'war', falls: 'expert', sees: 'charm', purse: 1.15, face: { early: 0.04, slow: 0.35, open: 0.75 },
    asks: [
      { topic: 'royal', line: 'Ten minutes, dealer. A gift for the Admiral, and she adores kings and queens. Facts only, please.' },
      { topic: 'curse', line: 'My crew wants something with magic in it, for luck. I want dates and places. And no war stories, I was there.' },
    ],
    sold: 'Agreed. Pack it up, dealer.', high: 'That is more than a frigate costs. Try again.', walk: 'I know a swindle when I see one. Good day.',
  },
  mechanic: {
    cold: 'machine', falls: 'charm', sees: 'expert', purse: 0.8, face: { early: 0, slow: 0.1, open: 1 },
    asks: [
      { topic: 'love', line: 'Hey! I am invited to a wedding and I have no present. Something sweet? And please, no lecture.' },
      { topic: 'royal', line: 'I always wanted to own one thing that a queen has touched. Just no engines, I fix those all day.' },
    ],
    sold: 'Deal! Oh, I love it already.', high: 'Whoa, that much? Come on, I work for a living.', walk: 'Nah. I can build one of these in an hour.',
  },
  raider: {
    cold: 'curse', falls: 'secret', sees: 'expert', purse: 1.1, face: { early: 0.05, slow: 0.4, open: 0.7 },
    asks: [
      { topic: 'war', line: 'I collect things that were in a real fight. Skip the school lesson. Tell me what you are not supposed to tell.' },
      { topic: 'machine', line: 'I hear the ancients built machines nobody understands. And no curses, I have robbed enough tombs.' },
    ],
    sold: 'Done. I was never here.', high: 'I usually take things for free, you know.', walk: 'Keep it. I will be back when you are asleep.',
  },
  'punk-man': {
    cold: 'royal', falls: 'charm', sees: 'expert', purse: 0.75, face: { early: 0, slow: 0.05, open: 1 },
    asks: [
      { topic: 'war', line: 'Oi! Got anything from the rebellion? Make me laugh and I might even pay.' },
      { topic: 'machine', line: 'I need a mad old machine for the stage. No crowns, no kings, and no homework!' },
    ],
    sold: 'Ha! Mine! You are mental, mate, I love it.', high: 'You what? Is it made of gold?', walk: 'Do I look like a tourist? I\'m off.',
  },
  'punk-woman': {
    cold: 'love', falls: 'expert', sees: 'charm', purse: 0.85, face: { early: 0.1, slow: 0.15, open: 0.9 },
    asks: [
      { topic: 'curse', line: 'Show me something haunted. And put that smile away, it does nothing for me.' },
      { topic: 'royal', line: 'I want something a king cried over. Spare me the love stories, professor. Give me proof.' },
    ],
    sold: 'Fine. Take my money before I think about it.', high: 'Cute. Now tell me the real price.', walk: 'Wow. I have read better lies on a lunch menu.',
  },
  'femme-fatale': {
    cold: 'machine', falls: 'secret', sees: 'charm', purse: 1.5, face: { early: 0.16, slow: 0.45, open: 0.6 },
    asks: [
      { topic: 'royal', line: 'Good evening, Ivan. I only own what queens have owned. Whisper it to me.' },
      { topic: 'love', line: 'Surprise me, darling. Something with a broken heart in it. And please, no machines.' },
    ],
    sold: 'Sold, darling. You almost had me blushing.', high: 'Careful, Ivan. I can count.', walk: 'What a pity. You used to be better at this.',
  },
  delinda: {
    cold: 'royal', falls: 'charm', sees: 'secret', purse: 1.4, face: { early: 0.03, slow: 0.2, open: 0.8 },
    asks: [
      { topic: 'love', line: 'I grew up with crowns, so please, no crowns. Is there anything here that somebody truly loved?' },
      { topic: 'machine', line: 'Show me something clever, from people who built things. And be open with me. I feel it when someone hides something.' },
    ],
    sold: 'I will take it. It feels right.', high: 'You are nervous about that number. I can feel it.', walk: 'You do not believe a word of it yourself. Goodbye.',
  },
  'polar-bear': {
    cold: 'machine', falls: 'expert', sees: 'secret', purse: 0.95, face: { early: 0, slow: 0.2, open: 1 },
    asks: [
      { topic: 'love', line: 'Hello, little dealer. I am looking for something with a heart. Explain it to me properly, I have time.' },
      { topic: 'war', line: 'My grandfather loved the old heroes. I want something of theirs. No machines, please. I build those myself.' },
    ],
    sold: 'Good! I will carry it home very gently.', high: 'Hmm. For that I can buy a whole workshop.', walk: 'No. My mother warned me about dealers like you.',
  },
};

// Ivan, between the deals
export const IVAN = {
  open: 'Come in, come in! Everything here is older than it looks.',
  silent: 'Well. You see. It is, hm.',
  sold: 'A pleasure. No returns.',
  best: 'Ha! For that I could buy the whole dump.',
  lost: 'Too much. It is always the last ten credits.',
  close: 'A good day. Tomorrow we sell the packaging.',
};
export const DEALER = 'warrior';

/** What this customer notices about that thing */
export const doubtOf = (who, good) => PEOPLE[who].doubts?.[good] ?? GOODS[good].doubt;

/** Every line, by who says it: { warrior: [...], captain: [...], ... } */
export function relicLines() {
  const out = { [DEALER]: Object.values(IVAN) };
  for (const g of Object.values(GOODS)) out[DEALER].push(...Object.values(g.tales), ...Object.values(g.answers));
  for (const [id, p] of Object.entries(PEOPLE)) out[id] = [...p.asks.map((a) => a.line), p.sold, p.high, p.walk, ...Object.keys(GOODS).map((g) => doubtOf(id, g))];
  return out;
}
