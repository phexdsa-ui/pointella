// Starts the bot on the server: DISCORD_TOKEN from the env file, what it remembers
// in DATA_DIR, the release notes beside it (server/discord-deploy.sh puts them there).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startBot } from './bot.js';
import { LAYOUT } from './layout.js';
import { allPosts } from './news.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const news = allPosts(here('posts'), readFileSync(here('release-notes.md'), 'utf8'));

const quit = (why) => { console.error(why); process.exit(78); }; // 78: do not start again by itself (discord.service)
if (!process.env.DISCORD_TOKEN) quit('no DISCORD_TOKEN');
try {
  await startBot({ token: process.env.DISCORD_TOKEN, dir: process.env.DATA_DIR || '.', layout: LAYOUT, news, api: process.env.DISCORD_API, onFatal: quit });
} catch (e) {
  if (e.status === 401) quit('Discord does not take the token');
  throw e;
}
