// Compares the server with layout.js and makes it the same. Nothing is ever
// deleted, and what the layout does not name stays as it is.
import { createHash } from 'node:crypto';
import { BOT_HERE, WRITE, bits } from './perms.js';

const TYPE = { text: 0, voice: 2, category: 4 };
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
 * keep: what we remember of it, { ids: { key: id }, posts: { key: { id, hash } } }; the steps fill it.
 */
export async function planSync({ rest, guildId, me, layout, news = [], keep, quiet = false }) {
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

  // roles
  const everyone = roles.find((r) => r.id === guildId);
  const never = bits(layout.everyoneNever);
  if (BigInt(everyone.permissions) & never) {
    step(`Take from everyone: ${layout.everyoneNever.join(', ').toLowerCase().replaceAll('_', ' ')}`,
      () => rest.patch(`${G}/roles/${guildId}`, { permissions: String(BigInt(everyone.permissions) & ~never) }));
  }
  for (const r of layout.roles) {
    const have = find(roles, r.key, [r.name], (x) => !x.managed && x.id !== guildId);
    settle(`the role ${r.name}`, r.key, have, () => ({ name: r.name, permissions: String(bits(r.can || [])), color: r.color || 0, hoist: !!r.hoist, mentionable: false }), `${G}/roles`);
  }

  // channels
  const overwrites = (c, have) => {
    const own = [];
    const bot = { id: me, type: 1, allow: String(bits(BOT_HERE)), deny: '0' };
    if (c.access === 'read') own.push({ id: guildId, type: 0, allow: '0', deny: String(bits(WRITE)) }, bot);
    if (c.access === 'staff') own.push({ id: guildId, type: 0, allow: '0', deny: String(bits(['VIEW_CHANNEL'])) }, { id: id('mod'), type: 0, allow: String(bits(['VIEW_CHANNEL'])), deny: '0' }, bot);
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
      name: c.name, type,
      ...(have ? {} : { position }), // the order is set once; moving things by hand is fine
      ...(c.in ? { parent_id: id(c.in) } : {}),
      ...(type === 0 ? { topic: c.topic || '', rate_limit_per_user: c.slow || 0 } : {}),
      ...(type === 2 ? { user_limit: c.limit || 0 } : {}),
      permission_overwrites: overwrites(c, have),
    }), `${G}/channels`, `/channels/${have?.id}`);
  });

  // the server's own settings
  settle('the server settings', 'server', guild, () => ({ ...layout.server, system_channel_id: id(layout.greet) }), G, G);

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

  // posts: fixed ones are kept as written; news are posted once, edited when their text changes, and stay gone when deleted by hand
  const recent = {};
  const own = async (channel) => (recent[channel] ??= (await rest.get(`/channels/${channel}/messages?limit=100`)).filter((m) => m.author.id === me));
  const post = async (p, fixed) => {
    const where = keep.ids[p.in];
    const name = layout.channels.find((c) => c.key === p.in).name;
    const body = () => message(p, layout, id);
    const hash = () => short(JSON.stringify([body(), ...(p.files || []).map((f) => f.sha)]));
    let old = keep.posts[p.key];
    if (where && (fixed || !old)) {
      const mine = await own(where);
      const seen = mine.find((m) => m.id === old?.id) || mine.find((m) => m.embeds?.[0]?.title === p.title || m.content?.startsWith(`# ${p.title}\n`));
      if (seen && !old) old = keep.posts[p.key] = { id: seen.id, hash: '' };
      if (!seen && fixed) old = null;
    }
    if (old?.hash === hash()) return;
    step(`${old ? 'Edit' : 'Post'} "${p.title}" in #${name}`, async () => {
      const at = `/channels/${keep.ids[p.in]}/messages`;
      if (old) {
        try { await rest.patch(`${at}/${old.id}`, body(), p.files); } catch (e) { if (fixed || e.status !== 404) throw e; }
        keep.posts[p.key] = { id: old.id, hash: hash() };
        return;
      }
      const ring = !fixed && !quiet && keep.ids.news;
      const sent = await rest.post(at, ring ? { ...body(), content: `${body().content}\n<@&${ring}>`, allowed_mentions: { roles: [ring] } } : body(), p.files);
      keep.posts[p.key] = { id: sent.id, hash: hash() };
    });
  };
  for (const p of layout.posts) await post(p, true);
  for (const p of news) await post({ ...p, in: layout.news }, false);

  const known = new Set(Object.values(keep.ids));
  const others = channels.filter((c) => !known.has(c.id)).map((c) => c.name);
  return { steps, others, hash: short(steps.map((s) => s.text).join('\n')) };
}

// A post as Discord wants it: <#key> becomes the channel, links and role buttons go under it.
function message(p, layout, id) {
  const buttons = [
    ...(p.links || []).map(([label, url]) => ({ type: 2, style: 5, label, url })),
    ...(p.roleButtons ? layout.roles.filter((r) => r.self).map((r) => ({ type: 2, style: 2, label: r.name, custom_id: `role:${r.key}`, emoji: { name: r.emoji } })) : []),
  ];
  const text = p.text.trim().replace(/<#([a-z][\w-]*)>/g, (_, k) => `<#${id(k)}>`);
  return {
    // fixed posts stand in a frame; news are open, so that pictures and clips show big under the text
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
