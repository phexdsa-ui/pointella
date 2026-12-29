// The tools people can try, in the server's group "Test section": each has a
// channel for its state and link, and one to talk about it. A new tool is one
// entry here; its state changes here, in the pull request that changes the tool,
// and the bot rewrites the post without ringing anyone (docs/discord-server.md).
//
// `pictures` ([file in posts/, what it shows], up to ten) stand under the state: the text is then at most 2000 letters.
// `name` is the channel for talk, `<name>-state` the one with the post. `key` never changes.

import { fileURLToPath } from 'node:url';
import { fileFor } from './news.js';

const POSTS = fileURLToPath(new URL('./posts', import.meta.url));
const GAMES = 'https://phexdsa-ui.github.io/pointella/games/';

export const TOOLS = [
  { key: 'interior', name: 'interior-designer', title: 'Interior designer', link: `${GAMES}interior-designer.html`, asOf: '2026-12-29',
    what: 'Furnish the inside of a space station.',
    works: ['Five rooms to fly into', '23 things to place, turn, size and paint', '15 levels: rooms open one by one, and a shield closes at the top', 'A crew of ten that walks about', 'In Last Man Standing: your own rooms, with Inside at the bottom. They open with your ship\'s level, earned in Chill'],
    open: ['Last Man Standing\'s app: the rooms are not tried there on a phone yet.'] },
  { key: 'login', name: 'google-login', title: 'Google login', link: 'https://phexdsa-ui.github.io/pointella/lms/', asOf: '2026-12-28, build 603',
    what: 'Keep your player in Last Man Standing on every phone. Tap your name on the start screen, then **Sign in**. The pictures show each step.',
    works: ['Sign in with Google and be the same player on every phone', 'A player for each Google account, and one tap to switch between those used on your phone',
      'One tap from the browser back to the Android app', 'We keep only the number of your Google account: no name, no email'],
    open: ['"Back to the game" needs the newest app. If nothing happens, type the number from the page into the game, and tell us which browser you use.', 'Never show that number to anybody, also not in a picture here.'],
    pictures: [
      ['google-login-1.jpg', 'Tap Sign in: your browser opens'],
      ['google-login-2.jpg', 'Pick a Google account'],
      ['google-login-3.jpg', 'Google asks, then you go on'],
      ['google-login-4.jpg', 'One tap back to the game'],
      ['google-login-5.jpg', 'Your player is saved with Google'],
      ['google-login-6.jpg', 'Another Google account: a new player'],
      ['google-login-7.jpg', 'Switch players with one tap'],
    ] },
];

export const toolChannels = (group) => TOOLS.flatMap((t) => [
  { key: `${t.key}-state`, name: `${t.name}-state`, type: 'text', in: group, access: 'read', topic: `Where the ${t.title} stands, and its link.` },
  { key: `${t.key}-talk`, name: t.name, type: 'text', in: group, topic: `Tried the ${t.title}? Say what works, what does not and what is missing.` },
]);

const list = (lines) => lines.map((l) => `- ${l}`).join('\n');
export const toolPosts = () => TOOLS.map((t) => ({
  key: `p-${t.key}`, in: `${t.key}-state`, title: t.title,
  text: `${t.what}\n\n**Works**\n${list(t.works)}\n\n**Still open**\n${list(t.open)}\n\nTell us what you think in <#${t.key}-talk>.\n\nAs of ${t.asOf}.`,
  links: [['Try it', t.link]],
  ...(t.pictures ? { files: t.pictures.map(([name, about]) => fileFor(POSTS, name, about)) } : {}),
}));
