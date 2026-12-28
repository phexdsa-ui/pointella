// Discord's permission bits by name (docs.discord.com, Permissions), as far as we use them.
const BIT = {
  KICK_MEMBERS: 1, BAN_MEMBERS: 2, MANAGE_CHANNELS: 4, MANAGE_GUILD: 5, VIEW_AUDIT_LOG: 7, VIEW_CHANNEL: 10, SEND_MESSAGES: 11,
  MANAGE_MESSAGES: 13, EMBED_LINKS: 14, ATTACH_FILES: 15, READ_MESSAGE_HISTORY: 16, MENTION_EVERYONE: 17, MUTE_MEMBERS: 22, MOVE_MEMBERS: 24,
  MANAGE_ROLES: 28, MANAGE_THREADS: 34, CREATE_PUBLIC_THREADS: 35, CREATE_PRIVATE_THREADS: 36, SEND_MESSAGES_IN_THREADS: 38,
  MODERATE_MEMBERS: 40, PIN_MESSAGES: 51,
};
export const bits = (names) => names.reduce((sum, n) => {
  if (!(n in BIT)) throw new Error(`no such permission: ${n}`);
  return sum | (1n << BigInt(BIT[n]));
}, 0n);

export const WRITE = ['SEND_MESSAGES', 'SEND_MESSAGES_IN_THREADS', 'CREATE_PUBLIC_THREADS', 'CREATE_PRIVATE_THREADS'];
export const BOT_HERE = ['VIEW_CHANNEL', 'SEND_MESSAGES', 'EMBED_LINKS', 'READ_MESSAGE_HISTORY'];

// What the bot asks for when it is added: what it does itself, and what it hands
// to the Moderator role (Discord lets a bot give only what it has). Not Administrator.
export const botNeeds = (layout) => bits([...new Set(['MANAGE_CHANNELS', 'MANAGE_GUILD', 'MANAGE_ROLES', 'MENTION_EVERYONE', 'MODERATE_MEMBERS', 'ATTACH_FILES',
  ...BOT_HERE, ...WRITE, ...layout.everyoneNever, ...layout.roles.flatMap((r) => r.can || [])])]);
