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
};
export const TELLERS = Object.keys(CREW_STORIES);
export const crewLines = (who) => (CREW_STORIES[who] ?? []).flatMap((c) => c.lines);
