// What our Discord server looks like: roles, channels, rules, fixed posts.
// The bot keeps the server like this (docs/discord-server.md). Change it here,
// merge, and the server follows. What is not in here the bot never touches.
//
// `key` is how the bot remembers a thing: change a name freely, never a key.
// `renamed`: its name is only the first one; one given by hand on the server stays.
// `was`: names a new Discord server starts with, taken over instead of made twice.

import { CHANNEL } from './news.js';
import { toolChannels, toolPosts } from './tools.js';

const PLAY = 'https://phexdsa-ui.github.io/pointella/lms/';
const APP = 'https://github.com/phexdsa-ui/pointella/releases/download/lms/pointella-lms.apk';
const SITE = 'https://phexdsa-ui.github.io/';

export const LAYOUT = {
  server: {
    verification_level: 2,            // registered on Discord for more than 5 minutes
    explicit_content_filter: 2,       // pictures of everyone are scanned
    default_message_notifications: 1, // only mentions ring
  },

  icon: './icon.png', // 512 x 512

  // what nobody but Phex may do, though Discord lets everyone at first
  everyoneNever: ['MENTION_EVERYONE'],

  // self: people take it themselves with a button. Moderators are picked by Phex, by hand.
  roles: [
    { key: 'mod', name: 'Moderator', color: 0x5cc8ff, hoist: true, can: ['KICK_MEMBERS', 'BAN_MEMBERS', 'MODERATE_MEMBERS',
      'MANAGE_MESSAGES', 'PIN_MESSAGES', 'MANAGE_THREADS', 'MUTE_MEMBERS', 'MOVE_MEMBERS', 'VIEW_AUDIT_LOG'] },
    { key: 'friend', name: 'Friends', color: 0xffc857, hoist: true, renamed: true }, // given by Phex, by hand; opens the friends' group
    { key: 'news', name: 'News', self: true, emoji: '📣' },
    { key: 'team', name: 'Looking for a team', self: true, emoji: '🚀' },
    { key: 'tester', name: 'Tester', self: true, emoji: '🧪' },
  ],

  // access: 'open' everyone writes, 'read' everyone reads, 'staff' only moderators see it,
  // else the key of a role: only who has that role sees it, and writes there
  channels: [
    { key: 'c-start', name: 'Start here', type: 'category' },
    { key: 'welcome', name: 'welcome', type: 'text', in: 'c-start', access: 'read', topic: 'What this place is.' },
    { key: 'rules', name: 'rules', type: 'text', in: 'c-start', access: 'read', topic: 'Short, and they count for everyone.' },
    { key: 'pick', name: 'pick-your-roles', type: 'text', in: 'c-start', access: 'read', topic: 'Tap a button to get a role, tap again to lose it.' },
    { key: 'newsroom', name: 'news', type: 'text', in: 'c-start', access: 'read', topic: 'New releases and what is coming.' },

    { key: 'c-lms', name: 'Last Man Standing', type: 'category' },
    { key: 'lms', name: 'lms-chat', type: 'text', in: 'c-lms', topic: 'Talk about the game.' },
    { key: 'find', name: 'find-a-team', type: 'text', in: 'c-lms', slow: 30, topic: 'Say when you play and which mode: Chill, Battle or Breach.' },
    { key: 'help', name: 'help', type: 'text', in: 'c-lms', topic: 'Stuck? Ask here.' },

    { key: 'c-make', name: 'Help us make it better', type: 'category' },
    { key: 'bugs', name: 'bugs', type: 'text', in: 'c-make', topic: 'What happened, what you expected, which phone and browser. A picture helps.' },
    { key: 'ideas', name: 'ideas', type: 'text', in: 'c-make', topic: 'One idea a message, so people can react to it.' },

    { key: 'c-test', name: 'Test section', type: 'category' },
    ...toolChannels('c-test'),

    { key: 'c-talk', name: 'Hangout', type: 'category', was: ['Text Channels', 'Textkanäle'] },
    { key: 'general', name: 'general', type: 'text', in: 'c-talk', was: ['allgemein'], topic: 'Everything else.' },
    { key: 'pictures', name: 'pictures-and-clips', type: 'text', in: 'c-talk', topic: 'Your best fights and finds.' },

    { key: 'c-friends', name: 'Phex and friends', type: 'category', access: 'friend', renamed: true },
    { key: 'friends', name: 'friends-chat', type: 'text', in: 'c-friends', access: 'friend', topic: 'Just us.' },
    { key: 'friends-ideas', name: 'friends-ideas', type: 'forum', in: 'c-friends', access: 'friend', topic: 'One post an idea. Talk about it inside the post.' },

    { key: 'c-voice', name: 'Voice', type: 'category', was: ['Voice Channels', 'Sprachkanäle'] },
    { key: 'lounge', name: 'Lounge', type: 'voice', in: 'c-voice', was: ['General', 'Allgemein'] },
    { key: 'squad1', name: 'Squad 1', type: 'voice', in: 'c-voice', limit: 5 },
    { key: 'squad2', name: 'Squad 2', type: 'voice', in: 'c-voice', limit: 5 },

    { key: 'c-staff', name: 'Staff', type: 'category', access: 'staff' },
    { key: 'staff', name: 'staff-chat', type: 'text', in: 'c-staff', access: 'staff', topic: 'Moderators only.' },
    { key: 'alerts', name: 'alerts', type: 'text', in: 'c-staff', access: 'staff', topic: 'Messages Discord blocked, with who wrote them.' },
    { key: 'preview', name: 'news-preview', type: 'text', in: 'c-staff', access: 'staff', topic: 'News before anyone sees them. Phex taps Publish; delete a preview to drop it.' },
    { key: 'botlog', name: 'bot-log', type: 'text', in: 'c-staff', access: 'staff', topic: 'What the bot changed on this server.' },
  ],

  // where Discord greets people who join, where the bot writes what it did, where news wait for a yes and where they go
  greet: 'general',
  log: 'botlog',
  preview: 'preview',
  news: 'newsroom',

  // Discord's own AutoMod does these around the clock, also when the bot is off.
  // `exempt` roles are left alone; so is everyone who may manage the server.
  automod: [
    { key: 'spam', name: 'Spam', on: 'spam', exempt: ['mod'] },
    { key: 'words', name: 'Slurs and sexual content', on: 'preset', presets: [2, 3], exempt: ['mod'] },
    { key: 'mentions', name: 'Too many mentions', on: 'mentions', limit: 6, timeout: 600, exempt: ['mod'] },
    { key: 'invites', name: 'Invites to other servers', on: 'keywords', exempt: ['mod'],
      words: ['*discord.gg/*', '*discord.com/invite/*', '*discordapp.com/invite/*'],
      say: 'Please ask a moderator before you post an invite to another server.' },
  ],

  // fixed posts, kept as written here; the title is what the bot finds them by
  posts: [
    { key: 'p-welcome', in: 'welcome', title: 'Welcome', text: `
This is the place for **Last Man Standing**, a space fleet game that runs in your browser, and for everything else Phex makes.

**New here?** Read <#rules>, then pick what you want to hear about in <#pick>.
**Want to play with others?** Say so in <#find>.
**Found a bug or have an idea?** <#bugs> and <#ideas> are read.`,
      links: [['Play in the browser', PLAY], ['Android app', APP], ['All projects', SITE], ['Our videos on YouTube', CHANNEL]] },
    // Phex's own words, the same as in the game (ALPHA in games/lms/news-tab.js; a server test compares them)
    { key: 'p-alpha', in: 'welcome', title: 'Pre-Alpha: everything is changing', text: `
**Where we are**
The game is in rapid development and all things are changing fast. We are in a Pre-Alpha stage. I have not even started on the overall concept yet, nor decided if I will take on the job.

**The goal**
A 4X strategy and MMO base-building game, away from the pay-to-win trash.

**What may come**
For sure it will contain progress. At some point, when I take on the real network stack, it may be split in two: a free-to-play offline story game, and an online hosted version with clear controls of how far the player base can drift apart.

**Who I am looking for**
For now: people with ideas, and testers who are interested in helping out.

**If money ever comes into it**
If this project ever enters a monetization phase, you can be sure: my heart was and always will be with the small players. Giving casuals a way to play in peace. Letting people catch up easily. Making everyone feel useful in organised teams, just because of their skills and attendance.

**And the big guys**
They get serious options to influence the game too, but my path is serious customization. The money would shape the game, in the form of assets that are bought and integrated: full custom fleet designs, and designing your own Wing ("Alliance / Team") systems. To ensure some quality, those would come with AI-based drafting help and real designers in the loop, who handle the full workflow and make the results a real unique experience.

Phex

Ideas go into <#ideas>, what is broken into <#bugs>.` },
    { key: 'p-rules', in: 'rules', title: 'Rules', text: `
1. **Be kind.** No insults, no hate, no harassment. Losing a fleet is no excuse.
2. **Keep it clean.** Nothing sexual, nothing cruel.
3. **No spam and no ads.** Ask a moderator before you post an invite to another server.
4. **Play fair.** Tell us about an exploit in <#bugs> instead of using it.
5. **Keep private things private**, yours and those of others.
6. **Moderators have the last word.** They can delete messages, time people out and ban them.

Discord's own rules count here too.` },
    { key: 'p-pick', in: 'pick', title: 'Pick your roles', text: `
Tap to get a role, tap again to lose it.

📣 **News** rings when there is a new release.
🚀 **Looking for a team** shows others you want to play together.
🧪 **Tester** is for those who like to try things before they are finished.`,
      roleButtons: true },
    ...toolPosts(),
  ],
};
