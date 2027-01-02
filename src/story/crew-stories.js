// Last Man Standing: the background stories the crew tells, a chapter at a time (docs/lms/crew.md). By teller (src/chars/cast ids): the
// chapters in order, each { title, lines }. Plain data, no DOM: the voice renderer (src/chars/voices/lines.js) speaks every line in its
// speaker's voice, and the server only counts chapters (games/lms/tales.js). A new teller or chapter is an entry here, nothing else.
// Ivan's story is Phex's (docs/relic.md, "Ivan"); how it is told, the lamp, the light behind the hills and the school are choices made while
// writing. Who has no story here tells none: Delinda and Bärchen wait for Phex's own.
export const CREW_STORIES = {
  warrior: Object.freeze([
    { title: 'The dealer', lines: [
      'Commander. You have a minute? Good. I always have one for good company.',
      'People ask how I sell a rubber duck for the price of a fuel tank.',
      'Easy. I tell them a story, and I believe every word while I tell it.',
      'Half of what I earn, I put away. The other half goes into lessons.',
      'This month it is navigation. Last month it was how to bake bread.',
      'Who taught me to learn like that? Ha. That is a longer story. Another day.'] },
    { title: 'The second son', lines: [
      'You asked who taught me. First, who did not.',
      'My world was a colony once. Then the ships stopped coming, and it forgot everything.',
      'When I was born there were swords again, and kings. One of them was my father.',
      'I was his second son. The first one gets the crown. The second one gets a horse.',
      'I asked what the old signs on the walls said. Nobody could read them. Nobody minded.',
      'I minded. Then one night a light came down behind the hills, and I rode towards it.'] },
    { title: 'Sold', lines: [
      'That light behind the hills was a ship. They were not visitors.',
      'They took whoever came to look. I was a slave before I knew the word for it.',
      'I won\'t tell you all of it. You would only get angry, and it is long over.',
      'But every crate had a list, and every list had letters. I was on one of them. So I learned to read it.',
      'I made them laugh, I counted faster than their clerk, and soon I was worth more than the cargo.',
      'And someone who is worth a lot sees a lot. I waited for one open door, Commander.'] },
    { title: 'The raid', lines: [
      'It ended with a bang. Somebody raided the ship that carried me.',
      'Smoke, alarms, everybody shouting. And one door that nobody was watching.',
      'I took one thing with me, a small clay lamp from the cargo. No idea why.',
      'After that I lived in the shadows of a station. By day I slept, at night I read.',
      'Old manuals, newspapers, a cookbook. I read whatever people threw away.',
      'And then one page had a picture of my lamp. It said: four thousand years old.'] },
    { title: 'Doctor Ivan', lines: [
      'That lamp had a people, and a name, and a whole lost world behind it. Like me.',
      'So I knocked at a university. They asked for my papers. I gave them the lamp and talked for two hours.',
      'Nine years later they called me Doctor. Doctor of Archaeology. I still like how it sounds.',
      'Yes, a doctor who sells rubber ducks. But a man has to live, and ducks pay better than digging.',
      'You want to know what I save for? A school, on the world where I was born.',
      'With letters on every wall, and a place for every second son. Now you know me, Commander.'] },
  ].map(Object.freeze)),
  'green-man': Object.freeze([
    { title: 'Made of dots', lines: [
      'Hey, Commander. Don\'t squint. It\'s not your eyes, it\'s me.',
      'Everybody else comes in one piece. I come in a few thousand.',
      'The good side? I never need a haircut, and a draught goes right through me.',
      'Nova says I flicker when I laugh. So I laugh a lot. Free light show.',
      'How it happened? Bring a snack next time. It\'s a short story with a long pause in it.'] },
    { title: 'The day the power ran dry', lines: [
      'So. A routine jump, ship to station. I\'d done it a hundred times.',
      'I stepped in, I said something clever, and the teleporter ran out of energy halfway.',
      'It had to choose: lose me, or hold me. It held me. Good machine.',
      'It\'s called failsafe recovery. That means: please wait. So I\'m still on hold.',
      'The clever thing I said? Nobody remembers. That\'s the real tragedy.'] },
    { title: 'Halfway', lines: [
      'People ask if it hurts. No. It\'s like the second before you sneeze. All the time.',
      'At first I waited. For more power, for a better machine, for the rest of me.',
      'I didn\'t fly, I didn\'t call anyone. I thought, I\'ll start again when I\'m finished.',
      'Then one night a pilot was missing, and I was the only one awake. So I flew. In dots.',
      'Best landing of my life. Turns out nobody checks if the pilot is complete.'] },
    { title: 'What the dots hear', lines: [
      'I\'ll tell you something I don\'t tell everyone. I hear things.',
      'Between my dots there\'s room. And in that room, everything hums.',
      'The core hums low. Shields are more like rain. A ship in trouble goes quiet, just before.',
      'When the whales pass, every dot I have turns their way. That\'s not me. They do that.',
      'Could a whole man hear it? I think he\'d be too full of himself. I mean it literally.'] },
    { title: 'Whole', lines: [
      'Nova came to see me. She\'s worked it out. Enough power, one evening, and I\'m whole.',
      'She was so proud. And I sat there and listened to the ship. All that humming.',
      'I asked her: would I still hear it? She\'s honest, Nova. She said no.',
      'So I told her to put the power into your engines. She called me an idiot and hugged me. Mostly air.',
      'I\'m not waiting any more, Commander. This is the finished version. Looks good, doesn\'t it?'] },
  ].map(Object.freeze)),
  mechanic: Object.freeze([
    { title: 'Moods', lines: [
      'Mind the step, Commander. And don\'t kick that pump. She\'s sensitive today.',
      'Every engine has a mood. The left one is a morning person. The right one needs a kind word first.',
      'No, I\'m not joking. You listen, you put a hand on it, you feel what it wants.',
      'Most people only talk to a machine when it\'s broken. That\'s a bit late, don\'t you think?',
      'Where I learned that? Not in a school. Somewhere a lot more rusty.'] },
    { title: 'The wrecks', lines: [
      'I grew up in a ship graveyard. Hundreds of wrecks, and my aunt with one good wrench.',
      'People came and pointed. That one\'s scrap, and that one\'s scrap. My aunt never said a word.',
      'She crawled in with a lamp, and an hour later she came out with oil on her nose. Then she decided.',
      'Half of that scrap flew again. I was nine when I woke my first engine. I cried, it coughed.',
      'So, rule one. Nobody calls it scrap before I\'ve had a look. That goes for people, too.'] },
    { title: 'The Wren', lines: [
      'The first ship I had all to myself was a little freighter. The Wren. Old, loud, lovely.',
      'I looked after her for two years. I knew every sound she made. Then came one I didn\'t know.',
      'A crack, deep in the frame. I worked for three days and three nights. I tried everything twice.',
      'The crew got off, all of them. She held just long enough for that. Then she let go.',
      'I hadn\'t given up too early. I know that now. It took me a while, though.'] },
    { title: 'The box', lines: [
      'Here. This is my box. Careful, it\'s heavier than it looks.',
      'A valve, a switch, half a name plate. One piece from every ship I couldn\'t save.',
      'Jade thinks it\'s a sad box. It isn\'t. Look, this switch is from the Wren.',
      'When I build something new, I put one of them in. So they keep flying, you see?',
      'Eleven ships, and four of them are out there again, in a way. Ask me where the newest piece is from.'] },
    { title: 'The newest piece', lines: [
      'You want to know about the newest piece. I thought you would.',
      'It\'s from your ship, Commander. From the night they took the core. I picked it up off the floor.',
      'I thought that was the end. I already had the box open. Then one lamp came back on. Just one.',
      'So I closed the box and got my tools. And look at her now. She\'s flying.',
      'I still have the piece. I\'m not putting it back. It reminds me how close I was to being wrong.'] },
  ].map(Object.freeze)),
  captain: Object.freeze([
    { title: 'A heavy word', lines: [
      'Commander. Sit down, if you like. I\'d rather stand.',
      'You wonder why I call you that. You have a name. I know it. I use it in my reports.',
      'A name is who you are. Commander is what all of us out here are leaning on.',
      'I say it so that you hear it. It is a heavy word. I carried it before you.',
      'How I put it down is not a story for today. But you will hear it one day. From me.'] },
    { title: 'The Patience', lines: [
      'My first ship was called the Patience. Forty people, and a heater that never worked.',
      'I was young and I knew everything. I had the rules by heart, all two hundred pages.',
      'On my first night the old cook brought me tea and asked if I knew all forty names. I knew nine.',
      'By the end of that week I knew forty. And whose daughter was ill, and who was afraid of the dark.',
      'Since then I count. After every flight, at every door. Until the number is right.'] },
    { title: 'A good order', lines: [
      'Once I gave an order I was proud of. A moon, a storm, a station going down. Three hundred people on it.',
      'Headquarters said wait. I said go. We flew in blind, and we flew out overloaded.',
      'Three hundred people, and every one of my own. I counted twice, because I didn\'t believe it.',
      'They gave me a medal for it. I still think the pilots should have had it.',
      'But it taught me something dangerous, Commander. It taught me that I am right.'] },
    { title: 'Hold the line', lines: [
      'You were there that night. You know what you saw. You don\'t know what I said.',
      'The enemy jumped in with more than four hundred ships. We could still have run. There was time.',
      'I said: hold the line. I was sure our explorers would be back soon enough. I had been right before, you see.',
      'Three hundred ships held, because I told them to. When it was over, there was one.',
      'Nobody in this crew did anything wrong that night. It was my order. You should have that from me.'] },
    { title: 'The count', lines: [
      'You haven\'t asked what I would do differently. Thank you for that. I\'ll tell you anyway.',
      'I would ask. One question, aloud, on the bridge: does anybody see it another way?',
      'Somebody would have told me. I never gave them the second it takes.',
      'That is why you are the Commander now. And I stand beside you, and I say so when I disagree.',
      'And I still count, at every door. Bring everybody home, Commander. That is the whole job.'] },
  ].map(Object.freeze)),
  raider: Object.freeze([
    { title: 'What is missing', lines: [
      'Evening. Stand here, don\'t talk, look out there. What do you see?',
      'Stars. Aye, everybody says stars. I see three gaps where stars should be.',
      'One\'s a rock. One\'s dust. The third one has moved since you came in. It\'s only a trader, relax.',
      'A lookout doesn\'t look for ships. She looks for what\'s missing.',
      'You learn that from the other side. By being the gap. Don\'t look at me like that, you knew I was a raider.'] },
    { title: 'The high seat', lines: [
      'I was seventeen. My family had a small ship and a big debt. One day there was no ship, and still the debt.',
      'The raiders were the only ones hiring. They asked me two things: can you shoot, and can you keep quiet?',
      'I was a terrible shot. But I could sit in the dark for nine hours and tell you who was coming.',
      'So they gave me the high seat. They called me Rook, because I sat up there like one.',
      'Some of them were good people. Nobody tells you that about raiders. Bad work, and some good people.'] },
    { title: 'My word', lines: [
      'I brought one rule along, and I never broke it. What I say, I do.',
      'Sounds small. Try it on a raider ship. Everybody lies there, it\'s good manners.',
      'Once I told a freighter captain: open up, and nobody gets hurt. My own boss wanted it otherwise.',
      'I stood in that door until they had all left. He didn\'t speak to me for a month. Lovely month.',
      'That captain still sends me a card every year. A given word is the one thing nobody can raid.'] },
    { title: 'The back door', lines: [
      'There\'s one raid I never talk about. We thought that ship was carrying goods. It was carrying people.',
      'Smoke everywhere, alarms. I had the back door. My orders were that nobody gets through.',
      'Then somebody came out of the smoke. Thin, barefoot, holding a little clay lamp as if it was gold.',
      'He didn\'t see me. I looked at the ceiling. A very interesting ceiling. When I looked back, he was gone.',
      'I never learned his name. I hope he sold that lamp for a fortune. Or kept it.'] },
    { title: 'In time', lines: [
      'After that night I couldn\'t do it any more. I kept looking at crates and wondering who was inside.',
      'I told my boss I was leaving. To his face, because I\'d promised never to sneak off.',
      'Then I thought: what am I good at? Seeing it coming. And who needs that? The ones it\'s coming for.',
      'Marek asked me one question. Will you tell me the truth when it\'s ugly? I gave her my word.',
      'So when I shout contacts, Commander, you move. You\'ll get your warning in time. That\'s a promise.'] },
  ].map(Object.freeze)),
  'punk-woman': Object.freeze([
    { title: 'Forty-two', lines: [
      'Shh. Forty-one. Forty-two. Okay, now you can talk.',
      'Whales. I count whales. Everybody counts stars. Stars don\'t go anywhere, so what\'s the point?',
      'Forty-two since Monday. The small one with the torn fin has been by twice. I call him Patches.',
      'Nobody else saw the fin. Nobody ever does. You look once, you think you\'ve seen it, you go on.',
      'Look twice. That\'s my whole wisdom. When did I start? Ugh. I was tiny. Another time.'] },
    { title: 'The window', lines: [
      'Okay, so. When I was five, I used to talk to a window.',
      'We lived on a station at the edge of nothing. Mum worked nights. The window was always there.',
      'I told it everything. What I ate, who was mean. And one night, something out there in the dark blinked.',
      'I told the grown-ups. They said, that\'s nice, dear. You know that voice? I hate that voice.',
      'So when anyone on this ship sees something odd, I don\'t laugh. I get my boots and go and look.'] },
    { title: 'The night they came close', lines: [
      'I was eleven. The power went out on the whole station. No light, no heat. People were screaming.',
      'I went to my window. And there was an eye. As big as our door, and it looked right at me.',
      'They had put themselves all around us. Twelve of them, close together. Like you stand round somebody who\'s cold.',
      'And it got warm. I swear. For six hours they just stayed, until the lights came back.',
      'The report said: lucky, less heat lost than expected. Lucky! Not one of them had looked out of the window.'] },
    { title: 'They follow me', lines: [
      'I left home at sixteen. New station, new hair. First night, I look out. Patches.',
      'Okay, I thought, that\'s chance. Next station, next year. Patches, and his mum.',
      'Four ships, nine stations, one really bad band tour. They\'re always somewhere out there.',
      'After the big battle, when everything was dark, I knew they would come. And they\'d waited for us.',
      'I haven\'t told the others. They\'d say it\'s engine noise. Do me a favour. Look twice first.'] },
    { title: 'Look back', lines: [
      'You never asked what they want from me. Anybody else would have. So you get to know.',
      'For a while I thought I was special. Chosen, you know? I had the hair for it.',
      'But then I watched how they look. They look at everyone. At every window, at every ship.',
      'I\'m just the one who looked back. I think that\'s all they want. That somebody looks back.',
      'So, come on. There\'s room at the window. You take the left side. Forty-three.'] },
  ].map(Object.freeze)),
  'punk-man': Object.freeze([
    { title: 'The biggest one', lines: [
      'All right, boss? Want to hear about the biggest monster I ever met? Course you do.',
      'Teeth like towers. One eye, the size of this deck. Breath like my old flat.',
      'It opens its mouth, everyone goes quiet, and I say: mate, have a mint.',
      'True story. Well. The mint\'s true. I was shouting it from quite far away.',
      'Who went in first? Me. It\'s always me. No, don\'t ask why. Ask me how I got my name.'] },
    { title: 'The name', lines: [
      'Spike. You think it\'s the hair, right? Everyone thinks it\'s the hair.',
      'I was nine, and the smallest in the whole street. And there\'s this gang, and they\'ve got my best mate in a corner.',
      'I had a garden rake. Bit taller than me. I stood next to him and held it like I knew what I was doing.',
      'They laughed so hard, they forgot to hit us. One of them says: look at him, little spike. And off they went.',
      'The hair came later. Had to live up to it. But it started with standing next to somebody. Remember that bit.'] },
    { title: 'First in', lines: [
      'Every door, every cave, every dark hole with a noise in it. Who\'s first? Spike.',
      'Nyx says I\'m showing off. Marek says I\'m ruining the plan. Ivan says I\'ll end up as a rug.',
      'Fine by me. As long as I\'m in front, nobody else is.',
      'One time I wasn\'t. I stopped to tie my boot, and the lad behind me went in. He\'s got a metal leg now.',
      'He makes jokes about it. I bought boots without laces. So that\'s one reason. There\'s another one.'] },
    { title: 'The other reason', lines: [
      'Shut the door a sec, boss. Properly.',
      'I\'m scared of them. The monsters. And not just a bit. Knees, hands, the lot.',
      'If I go first, nobody sees my face, do they? They see my back. My back looks brilliant.',
      'I thought it would stop one day. It doesn\'t. You just learn to walk while you\'ve got it.',
      'If you ever feel like that, and you will, come and stand by me. I won\'t say a word. I\'ll know.'] },
    { title: 'Half a step behind', lines: [
      'Turns out somebody knew all along. Take a guess. Pink hair, big mouth.',
      'Nyx notices everything. She saw my hands two years ago, outside a nest. Never said a thing.',
      'She just started walking closer. Half a step behind me, on the left. I thought she was being lazy.',
      'So I asked her. She says: I can\'t stop you going first. But who said you have to go alone?',
      'So that\'s how it works, boss. You\'re allowed to shake. Just stand next to somebody while you do.'] },
  ].map(Object.freeze)),
  'femme-fatale': Object.freeze([
    { title: 'Never ask the price', lines: [
      'Ah, Commander. You are looking at my glass. Please, never ask me what something costs.',
      'If you ask, you think of the money, and then you no longer see the glass.',
      'Look. The edge is not even. Somebody made it by hand, two hundred years ago, and he was in a hurry.',
      'Perhaps he was in love. Perhaps he was only hungry. That is worth more than the price, no?',
      'Where did I learn to look? In a house. It had very many windows. That is enough for tonight.'] },
    { title: 'The house', lines: [
      'You came back. Then I will show you the house. Close your eyes, it exists only there.',
      'In the hall, a clock with a painted moon. On the stairs, eleven portraits, all of them with my nose.',
      'In the music room, a piano that was never in tune. In the kitchen, blue plates. The good ones, for every day.',
      'My grandmother said: beautiful things want to be used. A plate in a cupboard is only a secret.',
      'You wish to ask if I was happy there. You may ask me about the plates, Commander.'] },
    { title: 'Small white numbers', lines: [
      'One morning there were small white numbers on everything. On the clock. On the piano. On my bed.',
      'My father had signed a paper. He was a charming man, and he never read what he signed.',
      'By the evening it was all sold. Strangers carried it down the stairs, piece by piece, very politely.',
      'I was twelve. I stood at the door and wrote down who took what. Every name. Every number.',
      'I still have that list. Two hundred and six lines. Why does one write such a list? You tell me.'] },
    { title: 'Piece by piece', lines: [
      'They say that I buy without thinking. It is a very useful thing to have people say.',
      'Ivan calls me his best customer. He never asks why I look under every vase for a small white number.',
      'Yes. I buy it back. The clock was with a banker. One portrait hung in a casino. My poor great-uncle.',
      'The blue plates I won at cards, from a very rude man. One is chipped. I use it for breakfast.',
      'Two hundred and five lines are crossed out. Do not look at me so kindly. It is only a collection.'] },
    { title: 'Line forty', lines: [
      'One line is left. Number forty. It was not expensive. It had almost no price at all.',
      'A music box, with a bird that has lost a wing. It plays five notes, and then it has to think.',
      'The man who bought it gave a false name. I have looked on thirty worlds. I know the five notes by heart.',
      'What it was to me? It was line forty, Commander. That is what it was.',
      'But if you ever hear a box that stops after five notes, you will tell me, yes? I would come at any hour.'] },
  ].map(Object.freeze)),
  doge: Object.freeze([
    { title: 'Three rules', lines: [
      'Wow. Commander visit. Such honour. Please sit on beanbag.',
      'Everybody ask Doge for rules of investing. Doge has three rules. Very secret.',
      'Rule one. Buy what make tail wag. Rule two. Never look at price before breakfast.',
      'Rule three. If man in suit say sure thing, sniff him. Much sniff. Then go home.',
      'Is this a plan? No. Doge has no plan. People always laugh when Doge say this. Doge not joking.'] },
    { title: 'How Doge plays', lines: [
      'Commander want to play? Doge has nine machines. You take the blue one. It only crash on Tuesday.',
      'Doge play since puppy. First game was ball. Ball still very good game. Such graphics.',
      'Some people play to win. Much angry. Doge play to see what is behind next door.',
      'Doge is number nine thousand and four in the world. Very proud. So many friends above.',
      'In game, nobody ask what you have. They only ask: you join? Doge like that most.'] },
    { title: 'The click', lines: [
      'Now Doge tell about the click. Lights off. Make cosy.',
      'Doge was poor dog. One room, one machine, noodles every day. Also good noodles.',
      'One night, Doge want to buy little hat. Not for Doge. Hat for space ship, in game. Three coins.',
      'Doge click. Then Doge fall asleep on keyboard. Such warm keyboard.',
      'In the morning, phone ring. Man say: sir, you are very rich. Doge say: wrong number.'] },
    { title: 'The accident', lines: [
      'Doge never told anyone this. But Commander is friend, so Doge tell.',
      'Doge clicked wrong button. No hat. Doge bought part of tiny mine that nobody wanted.',
      'And while Doge sleep, mine find antimatter. Much boom. Good boom.',
      'Newspaper write: genius. Doge show newspaper to mum. Mum say: genius can take out the trash.',
      'So that is all. No genius. One nose on one key. And Doge never got the hat.'] },
    { title: 'Throw the ball', lines: [
      'What does Doge do with money? Doge thought about it very long. Two days. Also nap.',
      'First, Doge buy golden bowl. Water taste the same. Much disappointed. Museum has bowl now.',
      'Then Doge see: small people make lovely game, money run out, game never finished. So sad. So Doge send money. No name.',
      'And sometimes Doge play new game, and at the end it say: thank you, whoever you are. Tail go crazy.',
      'Money is only ball, Commander. No fun when you sit on it. You must throw. Oh, and one of them made the hat.'] },
  ].map(Object.freeze)),
};
export const TELLERS = Object.keys(CREW_STORIES);
export const crewLines = (who) => (CREW_STORIES[who] ?? []).flatMap((c) => c.lines);
