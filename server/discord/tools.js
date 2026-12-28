// The tools people can try, in the server's group "Test section": each has a
// channel for its state and link, and one to talk about it. A new tool is one
// entry here; its state changes here, in the pull request that changes the tool,
// and the bot rewrites the post without ringing anyone (docs/discord-server.md).
//
// `name` is the channel for talk, `<name>-state` the one with the post. `key` never changes.

const GAMES = 'https://phexdsa-ui.github.io/pointella/games/';

export const TOOLS = [
  { key: 'interior', name: 'interior-designer', title: 'Interior designer', link: `${GAMES}interior-designer.html`, asOf: '2026-12-28',
    what: 'Furnish the inside of a space station.',
    works: ['Five rooms to fly into', '23 things to place, turn, size and paint', '15 levels: rooms open one by one, and a shield closes at the top', 'A crew of ten that walks about'],
    open: ['In the newest Last Man Standing, not in the released game yet: your own rooms, with Inside under your own frame, for testers.', 'Everybody gets them with ship levels earned by playing. That is being worked on now.'] },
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
}));
