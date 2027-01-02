// Who each of the crew is at heart, in a few words: what they value, what they want for others, what they never do (docs/lms/crew.md). By teller
// (src/chars/cast ids), as in crew-stories.js. Every line they say should fit it. Phex agreed to the eight on 2027-01-02; Ivan's `who` is Phex's own
// story, the rest of his is a choice. Written by tools/story-put.mjs from what was saved in the Character designer's Story tab. Plain data.
export const CREW_CORES = {
  warrior: Object.freeze({ who: 'A charming man with wit. Second son of a barbarian king, sold as a slave, escaped, taught himself, doctor of archaeology. Lives from selling junk for good money', values: 'Learning something new, always. Freedom, because he knows what it is to be owned', brings: 'Others see that where they come from does not decide what they can become', never: 'Laughs at a customer, calls his goods junk, asks for pity, puts a price on a person' }),
  'green-man': Object.freeze({ who: 'A pilot who stays in dots, because the teleporter ran out of energy halfway', values: 'Lightness, whatever happens', brings: 'Others stop waiting to be complete', never: 'Complains about being dots' }),
  mechanic: Object.freeze({ who: 'The ship\'s mechanic', values: 'Things that are cared for', brings: 'Nothing and nobody is given up too early', never: 'Calls something scrap before she has looked' }),
  captain: Object.freeze({ who: 'The captain, who calls the player Commander', values: 'Responsibility', brings: 'Everybody comes home', never: 'Blames her crew for her order' }),
  raider: Object.freeze({ who: 'The lookout, a raider by trade', values: 'A given word', brings: 'Others are warned in time', never: 'Breaks a promise, even to an enemy' }),
  'punk-man': Object.freeze({ who: 'Talks about monsters getting bigger, and is afraid of them', values: 'Standing beside each other', brings: 'Others dare, although they are afraid', never: 'Lets somebody else go first' }),
  'punk-woman': Object.freeze({ who: 'Notices what others miss', values: 'Attention for quiet things', brings: 'Others look twice', never: 'Laughs at what somebody noticed' }),
  'femme-fatale': Object.freeze({ who: 'The richest customer in Ivan\'s shop', values: 'Memory and beauty', brings: 'What was lost finds its way home', never: 'Says what something meant to her' }),
  doge: Object.freeze({ who: 'Gamer and big investor', values: 'Play and luck', brings: 'Others take money less seriously', never: 'Pretends he had a plan' }),
};
