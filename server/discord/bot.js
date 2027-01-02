// The bot that sets up our Discord server and looks after it (docs/discord-server.md).
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createGateway } from './gateway.js';
import { botNeeds } from './perms.js';
import { createRest } from './rest.js';
import { planSync, publish, runSteps } from './sync.js';

const HOUR = 3600000;
const PRIVATE = 64; // only the one who asked sees the answer

export async function startBot({ token, dir, layout, news = [], api, every = HOUR, backoff, log = console.log, onFatal = () => {}, players = async () => { throw Error('no game server given'); } }) {
  const rest = createRest({ token, ...(api ? { api } : {}) });
  const file = join(dir, 'state.json');
  let state;
  try { state = JSON.parse(readFileSync(file, 'utf8')); } catch (e) {
    if (e.code !== 'ENOENT') throw e; // a broken file must not pass for a first start
    state = {};
  }
  const write = (name, data) => { writeFileSync(`${name}.new`, JSON.stringify(data, null, 1), { mode: 0o600 }); renameSync(`${name}.new`, name); };

  const app = await rest.get('/oauth2/applications/@me');
  const owner = app.team?.owner_user_id || app.owner.id;
  const me = (await rest.get('/users/@me')).id;
  const invite = `https://discord.com/oauth2/authorize?client_id=${app.id}&scope=bot+applications.commands&permissions=${botNeeds(layout)}`;

  // for the deploy's log, which is public: numbers only, no names
  const status = { state: 'waiting to be added to a server', changed: 0, failed: 0, invite };
  const tell = (s) => { Object.assign(status, s); write(join(dir, 'status.json'), status); };
  tell({});

  const guilds = new Map(); // ours: id -> { size }
  const keepOf = (id) => { const keep = (state[id] ??= { approved: false, ids: {}, posts: {} }); keep.drafts ??= {}; return keep; };
  const plan = (guildId, keep) => planSync({ rest, guildId, me, layout, news, keep });

  async function apply(guildId, { steps, others }) {
    const keep = keepOf(guildId);
    const { done, failed } = await runSteps(steps).finally(() => write(file, state));
    const first = !keep.settled;
    if (!failed.length) keep.settled = true;
    write(file, state); // before anything else: a restart from here on must know it
    tell({ state: 'looking after the server', changed: done.length, failed: failed.length });
    log(`${done.length} changed, ${failed.length} failed`);
    // the same trouble every hour is told once
    const said = JSON.stringify([done, failed]);
    if ((done.length || failed.length) && said !== keep.said && keep.ids[layout.log]) {
      const lines = [...done.map((t) => `✅ ${t}`), ...failed.map((t) => `⚠️ ${t}`),
        ...(first && others.length ? [`Not in our plan, left as they are: ${others.join(', ')}`] : [])];
      try {
        for (const content of pages(lines)) await rest.post(`/channels/${keep.ids[layout.log]}/messages`, { content, allowed_mentions: { parse: [] } });
      } catch (e) { log(`bot-log: ${e.message}`); }
    }
    keep.said = said;
    write(file, state);
    return { done, failed };
  }

  // One after the other, so an hourly look and a tap never make a thing twice.
  let line = Promise.resolve();
  const inLine = (work) => (line = line.then(work, work));
  const look = (guildId) => inLine(async () => {
    const guild = guilds.get(guildId), keep = keepOf(guildId);
    if (!guild) return;
    // A server with only its owner and the bot in it is new: set it up at once.
    // One with people on it is changed only after Phex saw the plan (/setup).
    if (!keep.approved && guild.size > 2) return tell({ state: 'waiting for /setup' });
    keep.approved = true;
    if (!keep.settled) tell({ state: 'setting up' });
    await apply(guildId, await plan(guildId, keep));
  }).catch((e) => { log(`look: ${e.message}`); tell({ state: `failed: ${e.status || 'no answer'}`, failed: 1 }); });

  const answer = (i, type, data) => rest.now('POST', `/interactions/${i.id}/${i.token}/callback`, { type, ...(data ? { data } : {}) });
  const follow = (i, data) => rest.now('PATCH', `/webhooks/${app.id}/${i.token}/messages/@original`, { allowed_mentions: { parse: [] }, ...data });

  async function onTap(i) {
    if (!guilds.has(i.guild_id)) return;
    const what = i.data.custom_id || `/${i.data.name}`;
    if (what.startsWith('role:')) {
      const role = layout.roles.find((r) => r.self && r.key === what.slice(5));
      const roleId = role && keepOf(i.guild_id).ids[role.key];
      if (!roleId) return answer(i, 4, { flags: PRIVATE, content: 'That role is gone. Tell a moderator, please.' });
      const has = i.member.roles.includes(roleId);
      await answer(i, 5, { flags: PRIVATE });
      try {
        await rest.now(has ? 'DELETE' : 'PUT', `/guilds/${i.guild_id}/members/${i.member.user.id}/roles/${roleId}`);
      } catch (e) {
        log(`role: ${e.message}`);
        return follow(i, { content: 'That did not work. Tell a moderator, please.' });
      }
      return follow(i, { content: has ? `${role.emoji} You no longer have **${role.name}**.` : `${role.emoji} You have **${role.name}** now.` });
    }
    if (!/^(\/setup$|\/players$|apply:|publish:)/.test(what)) return;
    if (i.member.user.id !== owner) return answer(i, 4, { flags: PRIVATE, content: 'Only the owner of this server can do that.' });
    if (what === '/players') {   // how many play the game, day by day: only Phex sees the answer
      await answer(i, 5, { flags: PRIVATE });
      let said;
      try { said = playersText(await players()); } catch (e) { log(`players: ${e.message}`); said = 'The game\'s server does not answer with its numbers. Try again in a minute.'; }
      return follow(i, { content: said });
    }
    if (what.startsWith('publish:')) {
      await answer(i, 5, { flags: PRIVATE });
      let said;
      try {
        said = await inLine(async () => {
          try { return await publish({ rest, layout, news, keep: keepOf(i.guild_id), hash: what.slice(8) }); } finally { write(file, state); }
        });
      } catch (e) { log(`publish: ${e.message}`); said = `That did not work: ${e.message}`.slice(0, 1900); }
      return follow(i, { content: said });
    }
    await answer(i, what === '/setup' ? 5 : 6, what === '/setup' ? { flags: PRIVATE } : undefined);
    try {
      await inLine(async () => {
        const keep = keepOf(i.guild_id);
        const p = await plan(i.guild_id, keep);
        const button = [{ type: 1, components: [{ type: 2, style: 1, label: 'Do it', custom_id: `apply:${p.hash}` }] }];
        if (what === `apply:${p.hash}`) {
          keep.approved = true;
          const { done, failed } = await apply(i.guild_id, p);
          return follow(i, { content: pages([`Done: ${done.length}. Failed: ${failed.length}.`, ...failed.map((f) => `⚠️ ${f}`)])[0], components: [] });
        }
        if (!p.steps.length) return follow(i, { content: 'The server is as planned. Nothing to do.', components: [] });
        const text = pages([what === '/setup' ? '**This would change.** Nothing gets deleted.' : '**The plan changed since you looked.** It is now:', ...p.steps.map((s) => `• ${s.text}`)]);
        return follow(i, { content: text[0] + (text.length > 1 ? '\n… and more like it' : ''), components: button });
      });
    } catch (e) {
      log(`setup: ${e.message}`);
      await follow(i, { content: `That did not work: ${e.message}`.slice(0, 1900), components: [] });
    }
  }

  async function onGuild(g) {
    if (g.unavailable) return;
    // only on servers of the bot's own owner; anywhere else it does nothing
    if (g.owner_id !== owner) return log('added to a server that is not ours: nothing done');
    guilds.set(g.id, { size: g.member_count });
    await rest.put(`/applications/${app.id}/guilds/${g.id}/commands`, [{ name: 'setup', type: 1, description: 'Show what the bot would change here, and do it', default_member_permissions: '0' },
      { name: 'players', type: 1, description: 'How many play the game, day by day', default_member_permissions: '0' }]);
    await look(g.id);
  }

  const { url } = await rest.get('/gateway/bot');
  const line2 = createGateway({ token, url, log, onFatal, ...(backoff ? { backoff } : {}), onEvent: (type, d) => {
    const work = { GUILD_CREATE: onGuild, INTERACTION_CREATE: onTap, GUILD_DELETE: async (g) => { if (!g.unavailable) guilds.delete(g.id); } }[type];
    work?.(d).catch((e) => log(`${type}: ${e.message}`));
  } });
  const clock = setInterval(() => { for (const id of guilds.keys()) look(id); }, every);
  return { look, stop() { clearInterval(clock); line2.stop(); return line.catch(() => {}); } };
}

// The answer to /players, from the game server's { now, days: [{ day, most, at, active }] } (server/lms/counts.js).
export function playersText({ now, days }, zone = 'Europe/Vienna') {
  const date = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const clock = (ms) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone });
  return pages([`**Online now: ${now}**`, ...days.slice(0, 14).map((d) => `${date(d.day)}: **${d.active}** active, at most **${d.most}** at once${d.most && d.at ? ` (${clock(d.at)})` : ''}`)])[0];
}

// Lines put together into messages Discord takes (2000 letters).
export function pages(lines) {
  const out = [''];
  for (const l of lines.map((x) => x.slice(0, 1900))) {
    if (out.at(-1).length + l.length > 1900) out.push('');
    out[out.length - 1] += `${out.at(-1) && '\n'}${l}`;
  }
  return out;
}
