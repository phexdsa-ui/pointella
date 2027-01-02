// The Discord bot (docs/discord-server.md) against a pretend Discord: it sets up a
// new server, waits for a yes on one with people, repairs, posts, hands out roles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocketServer } from 'ws';
import { pages, playersText, startBot } from '../discord/bot.js';
import { ALPHA } from '../../games/lms/news-tab.js';
import { LAYOUT } from '../discord/layout.js';
import { CHANNEL, allPosts, readPost } from '../discord/news.js';
import { bits, botNeeds } from '../discord/perms.js';
import { TOOLS } from '../discord/tools.js';
import { createRest } from '../discord/rest.js';

const ROOT = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
const TOKEN = 'fake-token';
const OWNER = '100', ME = '200', GUILD = '300';
const until = async (what, fn, ms = 8000) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 15))) { const v = await fn(); if (v) return v; }
  assert.fail(`never came: ${what}`);
};

// A pretend Discord with one server on it, as Discord makes a new one.
async function fakeDiscord({ members = 2, owner = OWNER } = {}) {
  let next = 1000;
  const id = () => String(++next);
  const d = {
    calls: [], answers: [], limitOnce: '', fail: null, identified: 0, resumed: 0, member: new Set(),
    guild: { id: GUILD, name: 'Ours', owner_id: owner, member_count: members, verification_level: 0, explicit_content_filter: 0, default_message_notifications: 0, system_channel_id: null },
    roles: [{ id: GUILD, name: '@everyone', permissions: String(bits(['VIEW_CHANNEL', 'SEND_MESSAGES', 'MENTION_EVERYONE'])), position: 0 },
      { id: '201', name: 'Pointella', permissions: String(botNeeds(LAYOUT)), managed: true, position: 1 }],
    channels: [], rules: [], messages: {}, commands: [],
  };
  const text = id();
  d.channels.push({ id: text, type: 4, name: 'Text Channels', permission_overwrites: [] }, { id: '401', type: 0, name: 'general', parent_id: text, topic: null, rate_limit_per_user: 0, permission_overwrites: [] },
    { id: '402', type: 2, name: 'General', user_limit: 0, permission_overwrites: [] });
  const make = (list, more = {}) => (b) => { const it = { id: id(), ...more, ...b }; list.push(it); return it; };
  const change = (list) => (b, i) => { const it = list.find((x) => x.id === i); return it ? Object.assign(it, b) : 404; };
  const routes = [
    ['GET', /^\/oauth2\/applications\/@me$/, () => ({ id: '900', owner: { id: OWNER } })],
    ['GET', /^\/users\/@me$/, () => ({ id: ME })],
    ['GET', /^\/gateway\/bot$/, () => ({ url: d.ws })],
    ['PUT', /^\/applications\/900\/guilds\/\d+\/commands$/, (b) => (d.commands = b)],
    ['GET', /^\/guilds\/\d+$/, () => d.guild],
    ['PATCH', /^\/guilds\/\d+$/, (b) => Object.assign(d.guild, b)],
    ['GET', /^\/guilds\/\d+\/channels$/, () => d.channels],
    ['POST', /^\/guilds\/\d+\/channels$/, (b) => make(d.channels, { permission_overwrites: [] })(b)],
    ['PATCH', /^\/channels\/(\d+)$/, (b, i) => change(d.channels)(b, i)],
    ['GET', /^\/guilds\/\d+\/roles$/, () => d.roles],
    ['POST', /^\/guilds\/\d+\/roles$/, (b) => make(d.roles)(b)],
    ['PATCH', /^\/guilds\/\d+\/roles\/(\d+)$/, (b, i) => change(d.roles)(b, i)],
    ['GET', /^\/guilds\/\d+\/auto-moderation\/rules$/, () => d.rules],
    // Discord fills in what was left out
    ['POST', /^\/guilds\/\d+\/auto-moderation\/rules$/, (b) => make(d.rules)({ exempt_channels: [], ...b, actions: b.actions.map((a) => ({ metadata: {}, ...a })) })],
    ['PATCH', /^\/guilds\/\d+\/auto-moderation\/rules\/(\d+)$/, (b, i) => change(d.rules)(b, i)],
    ['GET', /^\/channels\/(\d+)\/messages\?limit=100$/, (_, i) => [...(d.messages[i] || [])].reverse()],
    ['POST', /^\/channels\/(\d+)\/messages$/, (b, i) => { const m = { id: id(), author: { id: ME }, ...b }; (d.messages[i] ||= []).push(m); return m; }],
    ['PATCH', /^\/channels\/(\d+)\/messages\/(\d+)$/, (b, i, m) => change(d.messages[i] || [])(b, m)],
    ['PUT', /^\/guilds\/\d+\/members\/\d+\/roles\/(\d+)$/, (_, r) => { d.member.add(r); return null; }],
    ['DELETE', /^\/guilds\/\d+\/members\/\d+\/roles\/(\d+)$/, (_, r) => { d.member.delete(r); return null; }],
    ['POST', /^\/interactions\/(\d+)\/tok\/callback$/, (b) => { d.answers.push(b); return null; }],
    ['PATCH', /^\/webhooks\/900\/tok\/messages\/@original$/, (b) => { d.answers.push(b); return {}; }],
  ];
  const http = createServer(async (req, res) => {
    const parts = []; for await (const c of req) parts.push(c);
    let raw = String(Buffer.concat(parts)), files = [];
    if (/^multipart/.test(req.headers['content-type'] || '')) {
      const form = await new Response(Buffer.concat(parts), { headers: { 'content-type': req.headers['content-type'] } }).formData();
      raw = form.get('payload_json');
      files = [...form].filter(([k]) => k.startsWith('files[')).map(([k, f]) => ({ at: k, name: f.name, type: f.type, size: f.size }));
    }
    const path = req.url.replace(/^\/api/, '');
    d.calls.push(`${req.method} ${path}`);
    const say = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(body == null ? undefined : JSON.stringify(body)); };
    if (req.headers.authorization !== `Bot ${TOKEN}`) return say(401, { message: '401: Unauthorized' });
    if (d.limitOnce && path.includes(d.limitOnce)) { d.limitOnce = ''; return say(429, { retry_after: 0.01 }); }
    const body = raw ? JSON.parse(raw) : undefined;
    if (files.length) body.files = files;
    if (d.fail?.(req.method, path, body)) return say(403, { message: 'Missing Permissions' });
    for (const [m, re, fn] of routes) {
      const hit = m === req.method && path.match(re);
      if (!hit) continue;
      const out = fn(body, ...hit.slice(1));
      return out === 404 ? say(404, { message: 'Unknown' }) : out === null ? say(204) : say(200, out);
    }
    say(404, { message: `the pretend Discord has no ${req.method} ${path}` });
  });
  const wss = new WebSocketServer({ server: http });
  wss.on('connection', (ws) => {
    d.line = ws;
    ws.send(JSON.stringify({ op: 10, d: { heartbeat_interval: 40000 } }));
    ws.on('message', (raw) => {
      const m = JSON.parse(raw);
      if (m.op === 6) { d.resumed++; return ws.send(JSON.stringify({ op: 0, s: 9, t: 'RESUMED', d: {} })); }
      if (m.op !== 2) return;
      d.identified++;
      if (m.d.token !== TOKEN) return ws.close(4004);
      ws.send(JSON.stringify({ op: 0, s: 1, t: 'READY', d: { session_id: 's', resume_gateway_url: d.ws } }));
      ws.send(JSON.stringify({ op: 0, s: 2, t: 'GUILD_CREATE', d: d.guild }));
    });
  });
  await new Promise((r) => http.listen(0, '127.0.0.1', r));
  d.ws = `ws://127.0.0.1:${http.address().port}`;
  d.api = `http://127.0.0.1:${http.address().port}/api`;
  d.stop = () => { for (const c of wss.clients) c.terminate(); http.close(); http.closeAllConnections(); };
  d.tap = (data, user = OWNER) => d.line.send(JSON.stringify({ op: 0, s: 5, t: 'INTERACTION_CREATE', d: { id: '1', token: 'tok', guild_id: GUILD, data, member: { user: { id: user }, roles: [...d.member] } } }));
  d.channel = (name) => d.channels.find((c) => c.name === name);
  d.posts = (name) => d.messages[d.channel(name)?.id] || [];
  d.writes = () => d.calls.filter((c) => !c.startsWith('GET') && !c.includes('/commands'));
  return d;
}

const NEWS = [{ key: 'release-1', title: 'Release one', text: 'Friends', files: [] }];
async function withBot(options, work) {
  const d = await fakeDiscord(options);
  const dir = mkdtempSync(join(tmpdir(), 'discord-'));
  const status = () => { try { return JSON.parse(readFileSync(join(dir, 'status.json'), 'utf8')); } catch { return {}; } };
  const bots = [];
  const start = async (more = {}) => { const b = await startBot({ token: TOKEN, dir, layout: LAYOUT, news: NEWS, api: d.api, backoff: 20, log: () => {}, ...more }); bots.push(b); return b; };
  try { await work({ d, dir, start, status }); } finally { await Promise.all(bots.map((b) => b.stop())); d.stop(); rmSync(dir, { recursive: true }); }
}
const ready = (status) => until('the server is set up', () => status().state === 'looking after the server');

test('the layout is whole: keys are used once, everything it names exists, Discord takes the sizes', () => {
  const keys = [...LAYOUT.roles, ...LAYOUT.channels, ...LAYOUT.automod, ...LAYOUT.posts].map((x) => x.key);
  assert.equal(new Set(keys).size, keys.length);
  const channels = new Map(LAYOUT.channels.map((c) => [c.key, c]));
  for (const c of LAYOUT.channels) {
    if (c.type === 'text' || c.type === 'forum') assert.match(c.name, /^[a-z0-9-]{1,100}$/);
    if (c.in) assert.ok(channels.get(c.in)?.type === 'category' && LAYOUT.channels.indexOf(channels.get(c.in)) < LAYOUT.channels.indexOf(c), `${c.key} comes after its group`);
    assert.ok([undefined, 'open', 'read', 'staff', ...LAYOUT.roles.map((r) => r.key)].includes(c.access));
    const group = channels.get(c.in)?.access;
    if (group) assert.equal(c.access, group, `${c.name} is hidden like its group`);
  }
  for (const k of [LAYOUT.greet, LAYOUT.log, LAYOUT.news, 'alerts']) assert.equal(channels.get(k)?.type, 'text');
  const alpha = LAYOUT.posts.find((p) => p.key === 'p-alpha');
  assert.ok(alpha.in === 'welcome' && alpha.title === ALPHA.title && ALPHA.parts.every(([h, t]) => alpha.text.includes(`**${h}**\n${t}\n`)), 'the Pre-Alpha text is the game\'s, word for word');
  for (const p of LAYOUT.posts) {
    assert.ok(channels.get(p.in) && p.text.length <= 4000);
    for (const [, k] of p.text.matchAll(/<#([^>]+)>/g)) assert.ok(channels.has(k), `<#${k}>`);
  }
  for (const a of LAYOUT.automod) assert.ok(!a.say || a.say.length <= 150);
  assert.ok(LAYOUT.roles.filter((r) => r.self).every((r) => !r.can && r.emoji), 'nobody gets rights with a button');
  assert.equal(botNeeds(LAYOUT) & 8n, 0n, 'the bot does not ask for Administrator');
});

test('a new server is set up at once, and a second look changes nothing', () => withBot({}, async ({ d, start, status, dir }) => {
  d.limitOnce = '/roles'; // told to wait: waits and goes on
  const bot = await start();
  await ready(status);
  assert.equal(status().failed, 0);
  assert.ok(!JSON.stringify(status()).includes('Ours'), 'the public log names no server');
  assert.match(status().invite, /client_id=900&scope=bot\+applications\.commands&permissions=\d+$/);

  for (const c of LAYOUT.channels) assert.equal(d.channels.filter((x) => x.name === c.name).length, 1, c.name);
  assert.equal(d.channel('general').id, '401', 'the channel that was there is used');
  assert.equal(d.channel('Lounge').id, '402');
  assert.equal(d.channel('general').parent_id, d.channel('Hangout').id);
  assert.equal(d.channel('rules').parent_id, d.channel('Start here').id);
  assert.equal(d.guild.system_channel_id, '401');
  const icon = Buffer.from(d.guild.icon.match(/^data:image\/png;base64,(.+)$/)[1], 'base64');
  assert.deepEqual([icon.toString('latin1', 1, 4), icon.readUInt32BE(16), icon.readUInt32BE(20)], ['PNG', 512, 512]);
  assert.equal(BigInt(d.roles[0].permissions) & bits(['MENTION_EVERYONE']), 0n);

  const lock = (name, who) => d.channel(name).permission_overwrites.find((o) => o.id === who);
  assert.equal(lock('rules', GUILD).deny, String(bits(['SEND_MESSAGES', 'SEND_MESSAGES_IN_THREADS', 'CREATE_PUBLIC_THREADS', 'CREATE_PRIVATE_THREADS'])));
  assert.equal(lock('staff-chat', GUILD).deny, String(bits(['VIEW_CHANNEL'])));
  assert.equal(lock('staff-chat', d.roles.find((r) => r.name === 'Moderator').id).allow, String(bits(['VIEW_CHANNEL'])));
  assert.ok(lock('bot-log', ME) && lock('rules', ME), 'the bot does not lock itself out');

  assert.deepEqual(d.rules.map((r) => r.trigger_type).sort(), [1, 3, 4, 5]);
  assert.ok(d.rules.every((r) => r.enabled && r.actions.some((a) => a.metadata?.channel_id === d.channel('alerts').id)));
  assert.ok(d.posts('welcome')[0].embeds[0].description.includes(`<#${d.channel('rules').id}>`));
  assert.equal(d.posts('pick-your-roles')[0].components[0].components.length, 3);
  assert.equal(d.posts('news').length, 0, 'news wait for a yes');
  assert.equal(d.posts('news-preview')[0].content, '# Release one\nFriends');
  await until('bot-log', () => d.posts('bot-log').length);
  await bot.look(GUILD); // it may write more than one message there

  const before = d.writes().length;
  await bot.look(GUILD);
  assert.deepEqual(d.writes().slice(before), []);
  assert.equal(statSync(join(dir, 'state.json')).mode & 0o77, 0);
}));

test('what was changed or deleted by hand comes back, what is not in the layout stays', () => withBot({}, async ({ d, start, status }) => {
  const bot = await start();
  await ready(status);
  d.channels.push({ id: '777', type: 0, name: 'phex-only', topic: 'mine', permission_overwrites: [] });
  d.channel('ideas').name = 'idea-box';
  d.guild.icon = 'by hand';
  d.channel('rules').permission_overwrites = [{ id: '5', type: 0, allow: '1024', deny: '0' }];
  d.channels.splice(d.channels.indexOf(d.channel('bugs')), 1);
  d.messages[d.channel('rules').id] = [];
  await bot.look(GUILD);
  assert.ok(d.channel('ideas') && !d.channel('idea-box') && d.channel('bugs'));
  assert.deepEqual(d.channel('rules').permission_overwrites.map((o) => o.id), ['5', GUILD, ME], 'someone else\'s lock stays');
  assert.equal(d.posts('rules').length, 1);
  assert.ok(d.posts('welcome')[0].embeds[0].description.includes(`<#${d.channel('bugs').id}>`), 'links follow the new channel');
  assert.equal(d.channel('phex-only').topic, 'mine');
  assert.equal(d.guild.icon, 'by hand', 'a picture set by hand stays');
  assert.ok(!d.calls.some((c) => c.startsWith('DELETE')));
}));

test('the test section: each tool has a channel to talk and one with its state and link, kept as written', () => withBot({}, async ({ d, start, status }) => {
  const bot = await start();
  await ready(status);
  assert.equal(status().failed, 0);
  for (const t of TOOLS) {
    const state = d.channel(`${t.name}-state`), talk = d.channel(t.name), group = d.channel('Test section').id;
    assert.deepEqual([state.parent_id, talk.parent_id], [group, group]);
    assert.ok(BigInt(state.permission_overwrites.find((o) => o.id === GUILD).deny) & bits(['SEND_MESSAGES']), 'only the bot writes the state');
    assert.deepEqual(talk.permission_overwrites, [], 'everyone talks');
    const [post, ...more] = d.posts(state.name);
    assert.equal(more.length, 0);
    assert.equal(post.components[0].components[0].url, t.link);
    readFileSync(new URL(t.link.split('/pointella/')[1].replace(/^lms\/$/, 'games/lms.html'), ROOT)); // the page is there; lms/ is the players' copy
    const words = t.pictures ? post.content : post.embeds[0].description;
    for (const said of [...t.works, ...t.open, t.asOf, `<#${talk.id}>`]) assert.ok(words.includes(said), said);
    if (!t.pictures) continue;
    assert.ok(words.length <= 2000 && t.pictures.length <= 10, 'Discord takes it');
    assert.deepEqual(post.attachments.map((a) => a.description), t.pictures.map(([, about]) => about));
    assert.deepEqual(post.files.map((f) => [f.name, f.type]), t.pictures.map(([name]) => [name, 'image/jpeg']), 'the pictures go along');
  }
  // nothing is sent again while nothing changed (what it did goes into #bot-log a moment after it says it is ready)
  await bot.look(GUILD); // looks run one after the other, so all of the first one's messages there are out
  const sent = d.writes().length;
  await bot.look(GUILD);
  assert.equal(d.writes().length, sent);
  // a new state changes the post in place, a new picture too
  const shown = LAYOUT.posts.find((x) => x.files), its = TOOLS.find((t) => `p-${t.key}` === shown.key), sha = shown.files[0].sha, first = d.posts(`${its.name}-state`)[0];
  delete first.files;
  try { shown.files[0].sha = 'new'; await bot.look(GUILD); } finally { shown.files[0].sha = sha; }
  assert.equal(first.files.length, its.pictures.length);
  assert.equal(d.posts(`${its.name}-state`).length, 1);
  const p = LAYOUT.posts.find((x) => x.key === `p-${TOOLS[0].key}`), was = p.text, at = `${TOOLS[0].name}-state`, id = d.posts(at)[0].id;
  try { p.text = `${was} New`; await bot.look(GUILD); } finally { p.text = was; }
  assert.deepEqual(d.posts(at).map((m) => [m.id, m.embeds[0].description.endsWith('New')]), [[id, true]]);
}));

test('the friends\' group: only the Friends role sees it, ideas are a forum, names given by hand stay', () => withBot({}, async ({ d, start, status }) => {
  // as on a server without Community, should Discord refuse a forum there: the rest is made, the forum follows
  let refuse = true;
  d.fail = (m, path, b) => refuse && m === 'POST' && b?.type === 15;
  const bot = await start();
  await until('set up but for the forum', () => status().failed === 1);
  assert.ok(d.channel('friends-chat') && !d.channel('friends-ideas'));
  refuse = false;
  await bot.look(GUILD);
  assert.equal(status().failed, 0);

  const role = d.roles.find((r) => r.name === 'Friends'), group = d.channel('Phex and friends');
  assert.equal(role.permissions, '0', 'opens the group, gives no rights');
  assert.ok(!LAYOUT.roles.find((r) => r.key === 'friend').self, 'nobody takes it with a button');
  assert.equal(d.channel('friends-ideas').type, 15);
  for (const c of [group, d.channel('friends-chat'), d.channel('friends-ideas')]) {
    const see = (who) => c.permission_overwrites.find((o) => o.id === who);
    if (c !== group) assert.equal(c.parent_id, group.id);
    assert.equal(see(GUILD).deny, String(bits(['VIEW_CHANNEL'])), c.name);
    assert.equal(see(role.id).allow, String(bits(['VIEW_CHANNEL'])));
    assert.ok(see(ME));
    assert.equal(c.permission_overwrites.length, 3, 'and nobody else');
  }

  group.name = 'By hand';
  role.name = 'Old crew';
  d.channel('friends-chat').name = 'elsewhere';
  const before = d.channels.length;
  await bot.look(GUILD);
  assert.deepEqual([group.name, role.name], ['By hand', 'Old crew']);
  assert.ok(d.channel('friends-chat'), 'other names are put back');
  assert.equal(d.channels.length, before);
}));

test('a server with people on it is changed only after its owner saw the plan', () => withBot({ members: 40 }, async ({ d, start, status }) => {
  await start();
  await until('it waits', () => status().state === 'waiting for /setup');
  assert.deepEqual(d.writes(), []);
  assert.equal(d.commands[0].name, 'setup');

  d.tap({ name: 'setup' }, '555');
  await until('no', () => d.answers.length === 1);
  assert.match(d.answers[0].data.content, /Only the owner/);
  d.tap({ custom_id: 'apply:whatever' }, '555');
  await until('no again', () => d.answers.length === 2);
  assert.equal(d.channels.length, 3);

  d.tap({ name: 'setup' });
  const plan = await until('the plan', () => d.answers.find((a) => a.components?.length));
  assert.match(plan.content, /Nothing gets deleted[\s\S]*Make the role Moderator/);
  assert.equal(d.channels.length, 3, 'looking changes nothing');

  const button = plan.components[0].components[0].custom_id;
  d.guild.verification_level = 2; // the server changes between the look and the tap
  d.answers.length = 0;
  d.tap({ custom_id: button });
  const again = await until('the new plan', () => d.answers.find((a) => a.components?.length));
  assert.match(again.content, /The plan changed/);
  assert.equal(d.channels.length, 3);

  d.tap({ custom_id: again.components[0].components[0].custom_id });
  await until('done', () => d.answers.find((a) => /^Done: \d+\. Failed: 0/.test(a.content)));
  assert.ok(d.channel('rules'));
}));

test('someone else\'s server is left alone', () => withBot({ owner: '666' }, async ({ d, start }) => {
  await start();
  await until('it is on', () => d.identified);
  d.tap({ name: 'setup' }, '666');
  await new Promise((r) => setTimeout(r, 150));
  assert.deepEqual(d.calls.filter((c) => !c.startsWith('GET')), []);
}));

test('a tap gives a role and takes it again, only one people may take', () => withBot({}, async ({ d, start, status }) => {
  await start();
  await ready(status);
  const role = d.roles.find((r) => r.name === 'News').id;
  d.tap({ custom_id: 'role:news' }, '555');
  await until('given', () => d.member.has(role) && d.answers.length === 2);
  d.tap({ custom_id: 'role:news' }, '555');
  await until('taken', () => !d.member.has(role) && d.answers.length === 4);
  d.tap({ custom_id: 'role:mod' }, '555');
  await until('refused', () => d.answers.length === 5);
  assert.equal(d.member.size, 0);
}));

// taps the button under a preview and waits for the answer
const button = (m) => m.components.at(-1).components[0];
const tapPublish = async (d, m, user = OWNER) => {
  const n = d.answers.length;
  d.tap({ custom_id: button(m).custom_id }, user);
  return until('the answer', () => d.answers.slice(n).find((a) => a.content || a.data?.content)).then((a) => a.content || a.data.content);
};

test('news: shown to the staff, published by the owner\'s tap, once, ringing the News role', () => withBot({}, async ({ d, start, status, dir }) => {
  const two = { key: 'post-two', title: 'Two', text: 'Hello <#lms>', files: [] };
  let bot = await start({ news: [two] });
  await ready(status);
  const m = d.posts('news-preview')[0], role = d.roles.find((r) => r.name === 'News').id;
  assert.equal(m.content, `# Two\nHello <#${d.channel('lms-chat').id}>`, 'the preview rings nobody');
  assert.equal(d.channel('news-preview').permission_overwrites.find((o) => o.id === GUILD).deny, String(bits(['VIEW_CHANNEL'])));
  assert.equal(button(m).label, 'Publish');
  assert.match(await tapPublish(d, m, '555'), /Only the owner/);
  assert.equal(d.posts('news').length, 0);

  assert.match(await tapPublish(d, m), /"Two" is in/);
  const out = d.posts('news')[0];
  assert.equal(out.content, `${m.content}\n<@&${role}>`);
  assert.deepEqual(out.allowed_mentions, { roles: [role] });
  assert.equal(button(m).disabled, true);
  d.tap({ custom_id: `publish:${JSON.parse(readFileSync(join(dir, 'state.json'), 'utf8'))[GUILD].posts['post-two'].hash}` }); // a second tap that was on its way
  await bot.look(GUILD);
  assert.deepEqual([d.posts('news').length, d.posts('news-preview').length], [1, 1]);
  await bot.stop();

  // a changed text is shown first, too, and then changes the post without ringing
  const old = { ...m, components: structuredClone(m.components) };
  bot = await start({ news: [{ ...two, text: 'Hello all' }] });
  await until('the new preview', () => m.content === '# Two\nHello all');
  assert.equal(out.content.includes('Hello all'), false);
  assert.equal(button(m).label, 'Change it in the news');
  assert.match(await tapPublish(d, { ...old, components: [{ components: [{ custom_id: 'publish:000000000000' }] }] }), /out of date/);
  await tapPublish(d, m);
  assert.deepEqual([d.posts('news').length, out.content], [1, '# Two\nHello all']);

  // deleted by hand: stays away
  d.posts('news').pop();
  await bot.look(GUILD); await bot.look(GUILD);
  assert.equal(d.posts('news').length, 0);
  await bot.stop();
}));

test('a preview deleted by hand is dropped; a release can be looked at before players have it, not published', () => withBot({}, async ({ d, start, status }) => {
  const p = { ...NEWS[0], waits: true };
  let bot = await start({ news: [p] });
  await ready(status);
  assert.match(await tapPublish(d, d.posts('news-preview')[0]), /do not have this release yet/);
  assert.equal(d.posts('news').length, 0);
  await bot.stop();
  bot = await start({ news: [{ ...p, waits: false }] });
  await until('it is back', () => d.identified === 2);
  await bot.look(GUILD);
  await tapPublish(d, d.posts('news-preview')[0]);
  assert.equal(d.posts('news').length, 1);
  await bot.stop();
  bot = await start({ news: [{ key: 'x', title: 'X', text: 'x', files: [] }] });
  await until('its preview', () => d.posts('news-preview').length === 2);
  await bot.look(GUILD);
  d.posts('news-preview').pop();
  await bot.look(GUILD);
  assert.equal(d.posts('news-preview').length, 1);
}));

test('what it remembers is lost: it finds its things by name and makes nothing twice', () => withBot({}, async ({ d, start, status, dir }) => {
  let bot = await start();
  await ready(status);
  await tapPublish(d, d.posts('news-preview')[0]);
  await bot.stop();
  rmSync(join(dir, 'state.json'));
  const count = () => [d.channels.length, d.roles.length, ...['news', 'news-preview', 'welcome'].map((c) => d.posts(c).length)];
  const before = count();
  bot = await start();
  await until('it is back', () => d.identified === 2);
  await bot.look(GUILD); await bot.look(GUILD);
  assert.deepEqual(count(), before);
}));

test('one thing that fails does not stop the rest, and is told once', () => withBot({}, async ({ d, start, status }) => {
  d.fail = (method, path, body) => method === 'POST' && body?.name === 'Moderator';
  const bot = await start();
  await ready(status);
  assert.ok(status().failed > 0);
  assert.ok(d.channel('rules') && d.posts('welcome').length);
  const told = () => d.posts('bot-log').filter((m) => m.content.includes('⚠️')).length;
  await bot.look(GUILD);
  const n = await until('told', told);
  await bot.look(GUILD); await bot.look(GUILD);
  assert.equal(told(), n);
  d.fail = null;
  await bot.look(GUILD);
  assert.equal(status().failed, 0);
  assert.ok(d.channel('staff-chat'));
}));

test('a cut line is taken up again; a wrong token ends it', () => withBot({}, async ({ d, start, status }) => {
  await start();
  await ready(status);
  d.line.close(1001);
  await until('resumed', () => d.resumed === 1);
  assert.equal(d.identified, 1);
  d.line.send(JSON.stringify({ op: 7 }));
  await until('resumed again', () => d.resumed === 2);
  const why = new Promise((r) => { start({ onFatal: r }).then(() => until('its line', () => d.identified === 2)).then(() => d.line.close(4004)); });
  assert.equal(await why, 'the token is wrong');
}));

test('a call that may have arrived is not sent twice', async () => {
  let hits = 0;
  const http = createServer((req, res) => { hits++; res.writeHead(502); res.end(); });
  await new Promise((r) => http.listen(0, '127.0.0.1', r));
  const rest = createRest({ token: 't', api: `http://127.0.0.1:${http.address().port}`, wait: async () => {} });
  await assert.rejects(rest.post('/x', {}), /502/);
  assert.equal(hits, 1);
  await assert.rejects(rest.get('/x'), /502/);
  assert.equal(hits, 5);
  http.close(); http.closeAllConnections();
});

// a folder of post files, as server/discord/posts/
const folder = (files) => { const dir = mkdtempSync(join(tmpdir(), 'posts-')); for (const [n, t] of Object.entries(files)) writeFileSync(join(dir, n), t); return dir; };

test('pictures, a clip and a short text are one message; an older post in the news is changed, not posted again', () => withBot({}, async ({ d, start, status }) => {
  const dir = folder({ 'a.jpg': 'one', 'b.mp4': 'clip', 'release-1.md': '# Release one\npicture: a.jpg | A fight\nclip: b.mp4 | It moves\nbutton: Play | https://x.test/\n\nShort.\n' });
  let bot = await start({ news: [] });
  await ready(status);
  await bot.stop();
  // as the first bot left it: in a frame, without pictures
  const old = { id: '9999', author: { id: ME }, embeds: [{ title: 'Release one', description: 'A long list' }] };
  d.messages[d.channel('news').id] = [old];
  bot = await start({ news: [readPost(dir, 'release-1.md')] });
  const m = await until('the preview', () => d.posts('news-preview')[0]);
  const whole = (x) => {
    assert.equal(x.content, '# Release one\nShort.');
    assert.deepEqual(x.embeds, []);
    assert.deepEqual(x.attachments, [{ id: 0, filename: 'a.jpg', description: 'A fight' }, { id: 1, filename: 'b.mp4', description: 'It moves' }]);
    assert.deepEqual(x.files, [{ at: 'files[0]', name: 'a.jpg', type: 'image/jpeg', size: 3 }, { at: 'files[1]', name: 'b.mp4', type: 'video/mp4', size: 4 }]);
    assert.equal(x.components[0].components[0].url, 'https://x.test/');
  };
  whole(m);
  await bot.look(GUILD);
  await tapPublish(d, m);
  whole(old);
  assert.equal(old.components.length, 1, 'no Publish button in the news');
  assert.equal(d.posts('news').length, 1);
  await bot.stop();
  // a changed picture is a new preview
  writeFileSync(join(dir, 'a.jpg'), 'better');
  bot = await start({ news: [readPost(dir, 'release-1.md')] });
  await until('the better picture', () => m.files[0].size === 6 && !button(m).disabled);
  assert.equal(old.files[0].size, 3);
  rmSync(dir, { recursive: true });
}));

test('post files: a release waits for its players and needs pictures and a clip, mistakes are named', () => {
  const ok = 'picture: a.jpg | A\nclip: b.mp4 | B\n';
  const dir = folder({ 'a.jpg': 'x', 'b.mp4': 'y', 'release-7.md': `# Seven\n${ok}\nText`, 'release-8.md': `# Eight\n${ok}\nText`, '2027-01-01-hi.md': '# Hi\n\nText\nmore\n' });
  assert.deepEqual(allPosts(dir, '## 2027-01-01, PR 7\n').map((p) => [p.key, p.waits]), [['2027-01-01-hi', false], ['release-7', false], ['release-8', true]]);
  assert.equal(readPost(dir, '2027-01-01-hi.md').text, 'Text\nmore');
  // the way to our videos: the story's own film, else the channel
  assert.deepEqual(readPost(dir, '2027-01-01-hi.md').links, [['Our videos on YouTube', CHANNEL]]);
  writeFileSync(join(dir, 'film.md'), '# F\nbutton: Watch the film | https://youtu.be/abc\n\nText');
  assert.deepEqual(readPost(dir, 'film.md').links, [['Watch the film', 'https://youtu.be/abc']]);
  rmSync(join(dir, 'film.md'));
  const wrong = { 'release-1.md': '# No clip\npicture: a.jpg | A\n\nText', 'no-title.md': 'Text', 'gone.md': '# A\npicture: c.jpg | C\n\nText', 'long.md': `# A\n\n${'x'.repeat(601)}`, 'out.md': '# A\npicture: ../a.jpg | A\n\nText', 'silent.md': '# A\npicture: a.jpg\n\nText' };
  for (const [n, t] of Object.entries(wrong)) { writeFileSync(join(dir, n), t); assert.throws(() => readPost(dir, n), new RegExp(n.replace('.', '\\.'))); }
  rmSync(dir, { recursive: true });
});

test('our own posts can be read, and the newest release has one', () => {
  const dir = new URL('server/discord/posts', ROOT).pathname, notes = read('docs/release-notes.md');
  const posts = allPosts(dir, notes);
  assert.ok(posts.some((p) => p.key === `release-${notes.match(/^## \d{4}-\d\d-\d\d, PR (\d+)/m)[1]}`), 'docs/discord-server.md, "News"');
  assert.deepEqual(pages(['a'.repeat(1500), 'b'.repeat(1500)]).map((x) => x.length), [1500, 1500]);
});

test('the deploy: the script parses, the server is the game\'s, the service keeps to its own folder and really starts', async () => {
  execFileSync('bash', ['-n', new URL('server/discord-deploy.sh', ROOT).pathname]);
  const host = (f) => read(f).match(/echo '([\d.]+ ssh-ed25519 \S+)'/)[1];
  assert.equal(host('.github/workflows/discord.yml'), host('.github/workflows/live.yml'));
  assert.ok(read('server/discord-deploy.sh').includes(`:-${host('.github/workflows/live.yml').split(' ')[0]}}`));

  // the service's own command line, with its folders in a temporary place
  const home = mkdtempSync(join(tmpdir(), 'discord-home-'));
  const d = await fakeDiscord();
  cpSync(new URL('server/discord', ROOT).pathname, join(home, 'discord/app'), { recursive: true });
  mkdirSync(join(home, 'discord/data'));
  writeFileSync(join(home, 'discord/app/release-notes.md'), read('docs/release-notes.md'));
  const args = read('server/discord/discord.service').match(/^ExecStart=\/opt\/node\/bin\/node (.+)$/m)[1].replaceAll('%h', home).split(' ');
  const run = (token) => spawn(process.execPath, args, { cwd: join(home, 'discord/app'), env: { ...process.env, DISCORD_TOKEN: token, DISCORD_API: d.api, DATA_DIR: join(home, 'discord/data') }, stdio: ['ignore', 'pipe', 'pipe'] });
  const p = run(TOKEN);
  let err = ''; p.stderr.on('data', (c) => (err += c));
  try {
    await until(`the bot is on ${err}`, () => { try { return /looking after/.test(readFileSync(join(home, 'discord/data/status.json'), 'utf8')); } catch { return false; } });
    const release = d.posts('news-preview').find((m) => m.content.startsWith('# Last Man Standing'));
    assert.ok(release?.files.some((f) => f.type === 'video/mp4'), 'the service may read and send the clip');
    assert.equal(await new Promise((r) => run('wrong').on('exit', r)), 78, 'a wrong token: stays off');
  } finally { const gone = new Promise((r) => p.on('exit', r)); if (p.exitCode === null && p.kill()) await gone; d.stop(); rmSync(home, { recursive: true, force: true }); }
});

test('/players: how many play, for the owner only, and said plainly when the game does not answer', () => withBot({}, async ({ d, start, status }) => {
  let game = async () => ({ now: 3, days: [{ day: '2027-01-02', most: 5, at: Date.UTC(2027, 0, 2, 18, 20), active: 12 }, { day: '2027-01-01', most: 0, at: null, active: 0 }] });
  await start({ players: () => game() });
  await ready(status);
  assert.ok(d.commands.some((c) => c.name === 'players' && c.default_member_permissions === '0'));
  d.tap({ name: 'players' }, '555');
  assert.match((await until('no', () => d.answers.find((a) => a.data?.content))).data.content, /Only the owner/);
  d.answers.length = 0; d.tap({ name: 'players' });
  const said = await until('the numbers', () => d.answers.find((a) => a.content));
  assert.equal(said.content.replace(/^(\w{3}),/gm, '$1'), '**Online now: 3**\nSat 2 Jan: **12** active, at most **5** at once (19:20)\nFri 1 Jan: **0** active, at most **0** at once');
  assert.equal(d.answers.find((a) => a.type === 5).data.flags, 64, 'only the one who asked sees it');
  game = async () => { throw Error('down'); };
  d.answers.length = 0; d.tap({ name: 'players' });
  assert.match((await until('the excuse', () => d.answers.find((a) => a.content))).content, /does not answer/);
  assert.ok(playersText({ now: 1, days: Array.from({ length: 30 }, () => ({ day: '2027-01-02', most: 1, at: 1, active: 1 })) }).split('\n').length === 15, 'two weeks at most');
}));
