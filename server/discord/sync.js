// Compares the server with layout.js and makes it the same. Nothing is ever
// deleted, and what the layout does not name stays as it is.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { BOT_HERE, WRITE, bits } from './perms.js';

const TYPE = { text: 0, voice: 2, category: 4, forum: 15 };
const TRIGGER = { keywords: 1, spam: 3, preset: 4, mentions: 5 };
const short = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

// Does `have` hold everything `want` says? What Discord adds on top is no difference.
export function covers(have, want) {
  if (Array.isArray(want)) return Array.isArray(have) && have.length === want.length && want.every((w, i) => covers(have[i], w));
  if (want && typeof want === 'object') return !!have && Object.keys(want).every((k) => covers(have[k], want[k]));
  return (have ?? null) === (want ?? null);
}

/**
 * What is to do on this server, as steps { text, run }.
 * keep: what we remember of it, { ids: { key: id }, posts: { key: { id, hash } }, drafts: the same for the preview }; the steps fill it.
 */
export async function planSync({ rest, guildId, me, layout, news = [], keep }) {
  const G = `/guilds/${guildId}`;
  const [guild, channels, roles, rules] = [await rest.get(G), await rest.get(`${G}/channels`), await rest.get(`${G}/roles`), await rest.get(`${G}/auto-moderation/rules`)];
  const steps = [];
  const step = (text, run) => steps.push({ text, run });
  const id = (key) => keep.ids[key] || `(${key})`; // in brackets: made by an earlier step

  // Finds a thing by what we remember, else by its name; remembers it. Each is taken once.
  const taken = new Set();
  const find = (list, key, names, fits = () => true) => {
    const it = list.find((x) => x.id === keep.ids[key]) || names.map((n) => list.find((x) => same(x.name, n) && fits(x) && !taken.has(x.id)
      && !Object.entries(keep.ids).some(([k, v]) => v === x.id && k !== key))).find(Boolean);
    if (it) { keep.ids[key] = it.id; taken.add(it.id); } else delete keep.ids[key];
    return it;
  };
  // Makes it, or changes only what differs. want() is asked again when it runs: by then the ids are known.
  const settle = (what, key, have, want, path, one = `${path}/${have?.id}`) => {
    if (!have) return step(`Make ${what}`, async () => { keep.ids[key] = (await rest.post(path, want())).id; });
    const differs = () => Object.fromEntries(Object.entries(want()).filter(([k, v]) => k !== 'type' && k !== 'trigger_type' && !covers(have[k], v)));
    const now = Object.keys(differs());
    if (now.length) step(`Change ${what}: ${now.join(', ').replaceAll('_', ' ')}`, () => rest.patch(one, differs()));
  };

  const nameFor = (x, have) => (x.renamed && have ? have.name : x.name);

  // roles
  const everyone = roles.find((r) => r.id === guildId);
  const never = bits(layout.everyoneNever);
  if (BigInt(everyone.permissions) & never) {
    step(`Take from everyone: ${layout.everyoneNever.join(', ').toLowerCase().replaceAll('_', ' ')}`,
      () => rest.patch(`${G}/roles/${guildId}`, { permissions: String(BigInt(everyone.permissions) & ~never) }));
  }
  for (const r of layout.roles) {
    const have = find(roles, r.key, [r.name], (x) => !x.managed && x.id !== guildId);
    settle(`the role ${r.name}`, r.key, have, () => ({ name: nameFor(r, have), permissions: String(bits(r.can || [])), color: r.color || 0, hoist: !!r.hoist, mentionable: false }), `${G}/roles`);
  }

  // channels
  const overwrites = (c, have) => {
    const own = [];
    const bot = { id: me, type: 1, allow: String(bits(BOT_HERE)), deny: '0' };
    if (c.access === 'read') own.push({ id: guildId, type: 0, allow: '0', deny: String(bits(WRITE)) }, bot);
    const who = c.access === 'staff' ? 'mod' : ['open', 'read', undefined].includes(c.access) ? null : c.access; // the one role that sees it
    if (who) own.push({ id: guildId, type: 0, allow: '0', deny: String(bits(['VIEW_CHANNEL'])) }, { id: id(who), type: 0, allow: String(bits(['VIEW_CHANNEL'])), deny: '0' }, bot);
    const now = have?.permission_overwrites || [];
    if (own.every((o) => now.some((n) => n.id === o.id && String(n.allow) === o.allow && String(n.deny) === o.deny))) return now;
    return [...now.filter((n) => !own.some((o) => o.id === n.id)).map(({ id: i, type, allow, deny }) => ({ id: i, type, allow, deny })), ...own];
  };
  layout.channels.forEach((c, position) => {
    const type = TYPE[c.type];
    // 5: a text channel made an announcement channel by hand stays one
    const have = find(channels, c.key, [c.name, ...(c.was || [])], (x) => x.type === type || (type === 0 && x.type === 5));
    const label = c.type === 'category' ? `the group ${c.name}` : c.type === 'voice' ? `the voice channel ${c.name}` : `#${c.name}`;
    settle(label, c.key, have, () => ({
      name: nameFor(c, have), type,
      ...(have ? {} : { position }), // the order is set once; moving things by hand is fine
      ...(c.in ? { parent_id: id(c.in) } : {}),
      ...(type === 0 || type === 15 ? { topic: c.topic || '', rate_limit_per_user: c.slow || 0 } : {}),
      ...(type === 2 ? { user_limit: c.limit || 0 } : {}),
      permission_overwrites: overwrites(c, have),
    }), `${G}/channels`, `/channels/${have?.id}`);
  });

  // the server's own settings
  settle('the server settings', 'server', guild, () => ({ ...layout.server, system_channel_id: id(layout.greet) }), G, G);

  // the server's picture, when its file changed; one set by hand after that stays
  if (layout.icon) {
    const png = readFileSync(new URL(layout.icon, import.meta.url)), sha = createHash('sha256').update(png).digest('hex');
    if (keep.icon !== sha) step('Change the server picture', async () => { await rest.patch(G, { icon: `data:image/png;base64,${png.toString('base64')}` }); keep.icon = sha; });
  }

  // AutoMod: of all kinds but keywords a server has only one, so an existing one is taken over
  for (const a of layout.automod) {
    const type = TRIGGER[a.on];
    const have = find(rules, a.key, [a.name], (x) => x.trigger_type === type) || (type !== 1 && rules.find((x) => x.trigger_type === type));
    if (have) keep.ids[a.key] = have.id;
    settle(`the AutoMod rule ${a.name}`, a.key, have, () => ({
      name: a.name, event_type: 1, trigger_type: type, enabled: true, exempt_roles: a.exempt.map(id),
      ...(type === 1 ? { trigger_metadata: { keyword_filter: a.words } } : {}),
      ...(type === 4 ? { trigger_metadata: { presets: a.presets } } : {}),
      ...(type === 5 ? { trigger_metadata: { mention_total_limit: a.limit } } : {}),
      actions: [
        { type: 1, ...(a.say ? { metadata: { custom_message: a.say } } : {}) },
        { type: 2, metadata: { channel_id: id('alerts') } },
        ...(a.timeout ? [{ type: 3, metadata: { duration_seconds: a.timeout } }] : []),
      ],
    }), `${G}/auto-moderation/rules`);
  }

  // fixed posts, kept as written
  const recent = {};
  const own = async (channel) => (recent[channel] ??= (await rest.get(`/channels/${channel}/messages?limit=100`)).filter((m) => m.author.id === me));
  const titled = (list, p) => list.find((m) => m.embeds?.[0]?.title === p.title || m.content?.startsWith(`# ${p.title}\n`));
  const nameOf = (key) => layout.channels.find((c) => c.key === key).name;
  for (const p of layout.posts) {
    const mine = keep.ids[p.in] ? await own(keep.ids[p.in]) : [];
    const old = mine.find((m) => m.id === keep.posts[p.key]?.id) || titled(mine, p);
    if (old && keep.posts[p.key]?.hash === hashOf(p, layout, id)) continue;
    step(`${old ? 'Edit' : 'Post'} "${p.title}" in #${nameOf(p.in)}`, async () => {
      const at = `/channels/${keep.ids[p.in]}/messages`, body = message(p, layout, id);
      const m = old ? await rest.patch(`${at}/${old.id}`, body, p.files) : await rest.post(at, body, p.files);
      keep.posts[p.key] = { id: m.id, hash: hashOf(p, layout, id) };
    });
  }

  // news: shown to the staff first, with a button that publishes them. One deleted there by hand stays away until its file changes.
  for (const p of news) {
    const hash = hashOf(p, layout, id), body = message(p, layout, id);
    if (!keep.posts[p.key] && keep.ids[layout.news]) {
      const m = titled(await own(keep.ids[layout.news]), p);
      if (m) keep.posts[p.key] = { id: m.id, hash: m.content?.startsWith(body.content) && (m.attachments || []).length === p.files.length ? hash : '' };
    }
    if (!keep.drafts[p.key] && keep.ids[layout.preview]) {
      const m = titled(await own(keep.ids[layout.preview]), p);
      if (m) keep.drafts[p.key] = { id: m.id, hash: '' };
    }
    if (keep.posts[p.key]?.hash === hash || keep.drafts[p.key]?.hash === hash) continue;
    step(`Show "${p.title}" in #${nameOf(layout.preview)}`, async () => {
      const at = `/channels/${keep.ids[layout.preview]}/messages`, now = hashOf(p, layout, id);
      const draft = { ...message(p, layout, id) };
      draft.components = [...draft.components, publishRow({ label: keep.posts[p.key] ? 'Change it in the news' : 'Publish', custom_id: `publish:${now}` })];
      let m;
      try { m = keep.drafts[p.key] && await rest.patch(`${at}/${keep.drafts[p.key].id}`, draft, p.files); } catch (e) { if (e.status !== 404) throw e; }
      m ||= await rest.post(at, draft, p.files);
      keep.drafts[p.key] = { id: m.id, hash: now };
    });
  }

  const known = new Set(Object.values(keep.ids));
  const others = channels.filter((c) => !known.has(c.id)).map((c) => c.name);
  return { steps, others, hash: short(steps.map((s) => s.text).join('\n')) };
}

const publishRow = (button) => ({ type: 1, components: [{ type: 2, style: 3, ...button }] });
const hashOf = (p, layout, id) => short(JSON.stringify([message(p, layout, id), ...(p.files || []).map((f) => f.sha)]));

/**
 * The yes to a preview: puts exactly what it shows into the news and rings the News role, once a post.
 * Returns what to tell the one who tapped.
 */
export async function publish({ rest, layout, news, keep, hash }) {
  const id = (key) => keep.ids[key];
  const p = news.find((n) => hashOf(n, layout, id) === hash);
  if (!p) return 'This preview is out of date. A newer one is in this channel, or comes within the hour.';
  if (p.waits) return 'Players do not have this release yet. Tap again after the release.';
  const old = keep.posts[p.key], done = `"${p.title}" is in <#${id(layout.news)}>.`;
  if (old?.hash === hash) return done;
  const at = `/channels/${id(layout.news)}/messages`, body = message(p, layout, id);
  let m;
  try { m = old && await rest.patch(`${at}/${old.id}`, body, p.files); } catch (e) { if (e.status !== 404) throw e; }
  if (!m) {
    const ring = id('news');
    m = await rest.post(at, { ...body, content: `${body.content}\n<@&${ring}>`, allowed_mentions: { roles: [ring] } }, p.files);
  }
  keep.posts[p.key] = { id: m.id, hash };
  // the button goes off; if that fails the post is out all the same
  await rest.patch(`/channels/${id(layout.preview)}/messages/${keep.drafts[p.key]?.id}`, { components: [...body.components, publishRow({ label: 'Published', custom_id: 'published', disabled: true })] }).catch(() => {});
  return done;
}

// A post as Discord wants it: <#key> becomes the channel, links and role buttons go under it.
function message(p, layout, id) {
  const buttons = [
    ...(p.links || []).map(([label, url]) => ({ type: 2, style: 5, label, url })),
    ...(p.roleButtons ? layout.roles.filter((r) => r.self).map((r) => ({ type: 2, style: 2, label: r.name, custom_id: `role:${r.key}`, emoji: { name: r.emoji } })) : []),
  ];
  const text = p.text.trim().replace(/<#([a-z][\w-]*)>/g, (_, k) => `<#${id(k)}>`);
  return {
    // fixed posts stand in a frame; news and posts with pictures are open, so that these show big under the text
    ...(p.files ? { content: `# ${p.title}\n${text}`, embeds: [], attachments: p.files.map((f, i) => ({ id: i, filename: f.name, description: f.about })) }
      : { embeds: [{ title: p.title, description: text, color: 0x5cc8ff }] }),
    components: buttons.length ? [{ type: 1, components: buttons }] : [],
    allowed_mentions: { parse: [] },
  };
}

// Runs the steps in order. One that fails is told and the others go on.
export async function runSteps(steps) {
  const done = [], failed = [];
  for (const s of steps) {
    try { await s.run(); done.push(s.text); } catch (e) {
      failed.push(`${s.text}: ${e.message}`);
      if (e.status === 401) break;
    }
  }
  return { done, failed };
}
