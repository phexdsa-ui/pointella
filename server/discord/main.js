// Starts the bot on the server: DISCORD_TOKEN from the env file, what it remembers
// in DATA_DIR, the release notes beside it (server/discord-deploy.sh puts them there).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { startBot } from './bot.js';
import { LAYOUT } from './layout.js';
import { filePost, releasePost } from './news.js';

const here = (p) => new URL(p, import.meta.url);
const news = [];
if (existsSync(here('release-notes.md'))) news.push(releasePost(readFileSync(here('release-notes.md'), 'utf8')));
if (existsSync(here('posts/'))) for (const f of readdirSync(here('posts/')).filter((n) => n.endsWith('.md')).sort()) news.push(filePost(f, readFileSync(here(`posts/${f}`), 'utf8')));

const quit = (why) => { console.error(why); process.exit(78); }; // 78: do not start again by itself (discord.service)
if (!process.env.DISCORD_TOKEN) quit('no DISCORD_TOKEN');
try {
  await startBot({ token: process.env.DISCORD_TOKEN, dir: process.env.DATA_DIR || '.', layout: LAYOUT, news: news.filter(Boolean), api: process.env.DISCORD_API, onFatal: quit });
} catch (e) {
  if (e.status === 401) quit('Discord does not take the token');
  throw e;
}
