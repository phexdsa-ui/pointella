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
// answers: tone -> line; look: its shape and colours (forge.js), or its own model in goods.js by the same key.
export const GOODS = {
  mug: {
    name: 'Chipped coffee mug', worth: 2,
    tales: {
      royal: 'Queen Ottoline drank from this every morning. She ruled eleven moons, and she washed it herself.',
      war: 'A general drank from it before the last battle. He never finished it.',
      love: 'Two pilots shared this cup for forty years. The chip is from their only fight.',
    },
    doubt: 'Why does it say "World\'s best dad" on it?',
    answers: {
      charm: 'Because he was! I hope somebody says that about me one day.',
      expert: 'A title of the ninth dynasty. I taught myself their language to read it.',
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
      expert: 'An acoustic seal. I spent a whole winter reading about those.',
      secret: 'That is a warning signal. I once had to live by sounds like that.',
    },
  },
  hubcap: {
    name: 'Old hubcap', worth: 4,
    tales: {
      machine: 'The steering disc of a ship that had no engine. Nobody knows how it flew.',
      war: 'Where I grew up, a boy got a shield like this before he got a name. Look at the dents!',
      royal: 'The dinner plate of an emperor. One ray for every province he ruled.',
    },
    doubt: 'This looks like it fell off a truck.',
    answers: {
      charm: 'And you look like someone who sees more than a truck.',
      expert: 'Truck comes from the old word for chariot. I looked it up myself.',
      secret: 'It was hidden under one for thirty years. Do not ask by whom.',
    },
  },
  toaster: {
    name: 'Broken toaster', worth: 5,
    tales: {
      machine: 'The bread priests built it. Fire without a flame, and I still want to know how.',
      curse: 'It throws things back from the other side. Always two at once.',
      love: 'He built it for her, because her hands were always cold.',
    },
    doubt: 'There are crumbs in it.',
    answers: {
      charm: 'Somebody had breakfast with history. How often can you say that?',
      expert: 'Those are offerings. Barley, about four thousand years old.',
      secret: 'The last owner left in a hurry. Do not ask why.',
    },
  },
  plunger: {
    name: 'Used plunger', worth: 1,
    tales: {
      royal: 'The sceptre of King Bogdan the Second. My father was a king, and his was not half as fine.',
      war: 'A boarding weapon of the old fleet. One throw, and no door stayed shut.',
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
      curse: 'There is a ghost inside. On quiet nights you can hear him breathe.',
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
      machine: 'It controlled the weather on a whole planet. This button was the spring rain.',
      curse: 'Press the red one, and someone far away forgets your name.',
      war: 'With this, one man stopped an entire army. Not a single shot was fired.',
    },
    doubt: 'The batteries are missing.',
    answers: {
      charm: 'Power you can buy anywhere. Style is harder to find.',
      expert: 'Removed by the museum. Standard practice since the accident.',
      secret: 'I took them out. I have seen what it does with them.',
    },
  },
  gnome: {
    name: 'Garden gnome', worth: 6,
    tales: {
      curse: 'He moves when you sleep. Only a little. Only closer.',
      love: 'He waited at a gate for a hundred years. She never came back.',
      royal: 'The smallest king who ever lived. My father was a tall one, and he would have bowed.',
    },
    doubt: 'My neighbour has the same one in the garden.',
    answers: {
      charm: 'Then your neighbour has taste, and you have the original.',
      expert: 'There were seven. I have looked for them for years, and only this one is signed.',
      secret: 'The same one? Then they have found each other. We must hurry.',
    },
  },
  teapot: {
    name: 'Leaking teapot', worth: 3, look: { kind: 'teapot', a: '#c9553f', b: '#f3e9d2', skin: 'shiny', tall: 0.5, wide: 0.5, dirt: 0.3 },
    tales: {
      royal: 'Two kings made peace over this teapot. The tea was terrible. The peace was not.',
      love: 'She poured him tea from it every evening, and he never told her that it leaks.',
      curse: 'It is never quite empty. I tried to find out why. Now I let it rest.',
    },
    doubt: 'It drips. It is dripping right now.',
    answers: {
      charm: 'It is only happy to see you. Put a cup under it.',
      expert: 'That is how they measured time. One drop, one breath. I have tested it.',
      secret: 'It marks the way. Follow the drops one day, but not alone.',
    },
  },
  clock: {
    name: 'Stopped alarm clock', worth: 4, look: { kind: 'clock', a: '#d9483b', b: '#c7a24a', skin: 'shiny', tall: 0.5, wide: 0.5, dirt: 0.25 },
    tales: {
      machine: 'It counted the days on a ship that flew for three hundred years.',
      love: 'He stopped it the moment she said yes. He never wound it again.',
      war: 'It woke a whole garrison one minute too late. That minute made history.',
    },
    doubt: 'It has stopped. It says ten past ten.',
    answers: {
      charm: 'Twice a day it is right. How many people can say that?',
      expert: 'Ten past ten. The hour when the old empire fell. I can show you the page.',
      secret: 'Do not wind it. The last owner did, and he lost a whole week.',
    },
  },
  cactus: {
    name: 'Plastic cactus', worth: 2, look: { kind: 'cactus', a: '#3f8f4f', b: '#b5623a', skin: 'dull', tall: 0.6, wide: 0.5, dirt: 0.1 },
    tales: {
      royal: 'It stood in the desert palace of Queen Samira. She talked to it every morning.',
      curse: 'It has not grown in two hundred years. It has not died either. Think about that.',
      love: 'He gave it to her when he went away. She watered it until he came back.',
    },
    doubt: 'It is made of plastic.',
    answers: {
      charm: 'And it will still be green when we are both old. I like that about it.',
      expert: 'They had lost all their plants, so they made one. I find that very moving.',
      secret: 'That is what I wrote in the export papers. Say the same at customs.',
    },
  },
  cone: {
    name: 'Traffic cone', worth: 3, look: { kind: 'cone', a: '#ff6a1f', b: '#f3e9d2', skin: 'dull', tall: 0.5, wide: 0.4, dirt: 0.35 },
    tales: {
      royal: 'The crown of the road kings. Where it stood, everybody had to stop.',
      war: 'One of these held back a whole column of tanks. Nobody dared to drive past it.',
      machine: 'A signal horn of the giants. I am still learning how to play it.',
    },
    doubt: 'There is a road missing one of these.',
    answers: {
      charm: 'Then the road had good taste. But it looks much better next to you.',
      expert: 'The roads came later. They copied the shape from the temples.',
      secret: 'I know. That is why we are talking so quietly.',
    },
  },
  globe: {
    name: 'Airport snow globe', worth: 2, look: { kind: 'globe', a: '#7a2f4a', b: '#3f8f4f', skin: 'shiny', tall: 0.5, wide: 0.5, dirt: 0 },
    tales: {
      machine: 'The smallest weather machine ever built. Shake it, and somewhere it snows.',
      curse: 'Look closely at night. There are footprints in the snow.',
      love: 'She had never seen snow, so he brought her some.',
    },
    doubt: 'It says "Greetings from the airport".',
    answers: {
      charm: 'And greetings to you! It is a polite piece. So is its dealer.',
      expert: 'Airport is an old word for a harbour of the gods. I read that in the original.',
      secret: 'That is its cover. Nobody ever searches a souvenir.',
    },
  },
  trophy: {
    name: 'Bowling trophy', worth: 5, look: { kind: 'trophy', a: '#d9b045', b: '#3a2618', skin: 'metal', tall: 0.55, wide: 0.45, dirt: 0.2 },
    tales: {
      royal: 'The wedding cup of the house of Orlan. Three queens drank from it.',
      war: 'They gave it to the last one standing at the siege of Korr. She was the cook.',
      love: 'He won it for her, and she kept it next to her bed all her life.',
    },
    doubt: 'It says "Bowling, second place".',
    answers: {
      charm: 'The winner went home. The second one came back and tried again. I like that one.',
      expert: 'Bowling was a ritual with ten pillars. The second place was for the priest.',
      secret: 'The first place was stolen long ago. So now this one is the first.',
    },
  },
  flamingo: {
    name: 'Plastic garden flamingo', worth: 4, look: { kind: 'flamingo', a: '#ff6f9f', b: '#ffd9a0', skin: 'shiny', tall: 0.5, wide: 0.5, dirt: 0.15 },
    tales: {
      royal: 'Queen Samira kept forty of these. This one was her favourite.',
      love: 'They stay together for life. This one is still waiting, so be kind to it.',
      curse: 'Put it in your garden at night. In the morning it looks the other way.',
    },
    doubt: 'It is standing on two bits of wire.',
    answers: {
      charm: 'And still it stands straighter than I do. I am working on it.',
      expert: 'Very fine legs. That is how you tell the early period from the late one.',
      secret: 'Under the paint it is solid coral. Please do not scratch it in here.',
    },
  },
  disco: {
    name: 'Disco ball with bald spots', worth: 5, look: { kind: 'disco', a: '#dfe8f5', b: '#3a3444', skin: 'metal', tall: 0.5, wide: 0.5, dirt: 0 },
    tales: {
      machine: 'A star map for pilots. Light it, and every dot on the wall is a sun.',
      war: 'The moons of Korr blinded a whole fleet with it. One lamp was enough.',
      royal: 'A king of the house of Orlan hung it over his throne, to sit under the stars.',
    },
    doubt: 'Some of the little mirrors are missing.',
    answers: {
      charm: 'They went to people who needed a little light. The rest is for you.',
      expert: 'Each gap is a star that went out. Somebody kept this map up to date.',
      secret: 'Each one opened a door. I know where two of the doors are.',
    },
  },
  chicken: {
    name: 'Rubber chicken', worth: 2, look: { kind: 'chicken', a: '#f3c94a', b: '#d8382f', skin: 'shiny', tall: 0.5, wide: 0.5, dirt: 0.12 },
    tales: {
      royal: 'It sat at the table of a king. It was the only guest who never flattered him.',
      war: 'They threw it over the wall to show that they still had food. The enemy went home.',
      curse: 'It screams when somebody lies. It has been very quiet today.',
    },
    doubt: 'It is a rubber chicken.',
    answers: {
      charm: 'You have a sharp eye! Most people need a minute to see it.',
      expert: 'The last bird of its kind. They all looked this surprised.',
      secret: 'Rubber on the outside. What is inside, we should not discuss here.',
    },
  },
  lava: {
    name: 'Lava lamp', worth: 4, look: { kind: 'lava', a: '#ff5a2a', b: '#b9bfcc', skin: 'metal', tall: 0.55, wide: 0.5, dirt: 0 },
    tales: {
      machine: 'The oldest computer I know. It thinks slowly, but it is never wrong.',
      curse: 'Something lives in it. It is friendly. It only wants to look at people.',
      love: 'They watched it on their first evening, and both forgot to go home.',
    },
    doubt: 'It has a power cord.',
    answers: {
      charm: 'Then it will keep you warm on a cold evening. I envy it a little.',
      expert: 'The cord came later, from people who feared the dark. A fine repair.',
      secret: 'Never switch it off. I did it once, and the neighbours still ask me.',
    },
  },
  umbrella: {
    name: 'Broken umbrella', worth: 3, look: { kind: 'umbrella', a: '#c23a4b', b: '#f1e4c8', skin: 'dull', tall: 0.5, wide: 0.5, dirt: 0.2 },
    tales: {
      war: 'A whole company stood under it in the iron rain, and nobody got wet.',
      royal: 'It was carried over three kings, one after the other. It outlived them all.',
      love: 'He held it over her and got wet himself. He did that for fifty years.',
    },
    doubt: 'It has a hole in it.',
    answers: {
      charm: 'So that you can still see the stars. I would have built it like that.',
      expert: 'That is the smoke hole. I was born under a roof just like it.',
      secret: 'Look through it at noon on midsummer day. Then call me, nobody else.',
    },
  },
  meter: {
    name: 'Parking meter', worth: 6, look: { kind: 'meter', a: '#5b7fa6', b: '#2a2f3a', skin: 'dull', tall: 0.55, wide: 0.45, dirt: 0.3 },
    tales: {
      machine: 'You give it a coin, and it gives you time. I have studied it for months.',
      curse: 'When it reaches zero, somebody has to go. So I always keep it fed.',
      war: 'It guarded the gates of Vell. Whole armies turned round to look for change.',
    },
    doubt: 'It says that my time is up.',
    answers: {
      charm: 'It says that to everybody. With you I would gladly pay for another hour.',
      expert: 'An old prayer. It reminds us to learn something new every day.',
      secret: 'It means the others. You still have time, if you decide today.',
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
      teapot: 'It drip. Much leak. Doge not do that since puppy.',
      clock: 'Clock say ten past ten. All day. Very lag.',
      cactus: 'Is plastic. Such fake plant. Doge lick it already.',
      cone: 'Road miss this. Doge see many at construction. So common.',
      globe: 'It say hello from airport. Wow. Such gift shop.',
      trophy: 'Second place? Doge only invest in number one.',
      flamingo: 'Pink bird not move. Doge bark at it. Much patience.',
      disco: 'Shiny ball! Doge want chase. Wait. Is asset or toy?',
      chicken: 'Doge had same one. Much scream. Doge bury it in garden.',
      lava: 'Blob go up. Blob go down. Same as Doge portfolio.',
      umbrella: 'Umbrella has hole. Water come in. Doge hate bath.',
      meter: 'Pole from street. Doge has long history with pole.',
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

// Ivan, between the deals: several lines for each moment, one by chance (ivanSays). Who he is (Phex): charming and quick, the second
// son of a barbarian king, sold as a slave, escaped, taught himself everything; he plans for investments and training and always
// wants to learn. With customers he is warm and curious; alone he thinks of his savings and the next lesson. He never laughs at anyone.
export const IVAN = {
  open: ['Come in, come in! Everything here is older than it looks.', 'Come in, come in! Ask me anything. I love a good question.', 'Welcome, my friend! Take your time. Every piece here has a story.'],
  silent: ['A good question. You see, I am still learning too.', 'Hm. Nobody has ever asked me that. I will look it up tonight.'],
  sold: ['Well done, Ivan. Half for the savings, half for books.', 'Good. That pays for the next course.', 'A little more, and I can invest in a second shop.'],
  best: ['Now that is an investment! Tomorrow I book the pilot training.', 'Ha! That is a whole year of lessons. Thank you, my friend.'],
  lost: ['My mistake. And what did I learn? Listen longer.', 'A pity. Next time I ask for less and smile more.'],
  close: ['A good day. Tomorrow we sell the packaging.', 'The shop is closed. One more chapter before I sleep.'],
};
export const DEALER = 'warrior';

const lately = {};
/** One of Ivan's lines for a moment (open, silent, sold, best, lost, close), never the same twice in a row */
export function ivanSays(moment, rand = Math.random) { const left = IVAN[moment].filter((l) => l !== lately[moment]); return (lately[moment] = left[Math.floor(rand() * left.length)]); }

/** What this customer notices about that thing */
export const doubtOf = (who, good) => PEOPLE[who].doubts?.[good] ?? GOODS[good].doubt;

/** Every line, by who says it: { warrior: [...], captain: [...], ... } */
export function relicLines() {
  const out = { [DEALER]: Object.values(IVAN).flat() };
  for (const g of Object.values(GOODS)) out[DEALER].push(...Object.values(g.tales), ...Object.values(g.answers));
  for (const [id, p] of Object.entries(PEOPLE)) out[id] = [...p.asks.map((a) => a.line), p.sold, p.high, p.walk, ...Object.keys(GOODS).map((g) => doubtOf(id, g))];
  return out;
}
