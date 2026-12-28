// Calls to Discord's HTTP API, one at a time, waiting when Discord says so.
import { readFileSync } from 'node:fs';

const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp4: 'video/mp4' };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export class DiscordError extends Error {
  constructor(status, text) { super(`${status} ${text}`); this.status = status; }
}

export function createRest({ token, api = 'https://discord.com/api/v10', wait = pause }) {
  let line = Promise.resolve();
  async function send(method, path, body, files) {
    for (let n = 1; ; n++) {
      let res;
      try {
        // with files: a form of its own each time, the letter in payload_json (Discord, "Uploading Files")
        const form = files?.length ? new FormData() : null;
        if (form) {
          form.set('payload_json', JSON.stringify(body));
          files.forEach((f, i) => form.set(`files[${i}]`, new Blob([readFileSync(f.path)], { type: TYPES[f.name.split('.').pop()] }), f.name));
        }
        res = await fetch(api + path, {
          method,
          headers: {
            authorization: `Bot ${token}`,
            'user-agent': 'DiscordBot (https://github.com/phexdsa-ui/pointella, 1)',
            ...(body && !form ? { 'content-type': 'application/json' } : {}),
          },
          body: form || (body && JSON.stringify(body)),
          signal: AbortSignal.timeout(form ? 180000 : 20000),
        });
      } catch (e) {
        // a POST may have arrived: sending it again could make a thing twice
        if (n >= 4 || method === 'POST') throw e;
        await wait(n * 2000);
        continue;
      }
      if (res.status === 429 && n < 6) {
        const { retry_after = 5 } = await res.json().catch(() => ({}));
        await wait(Math.ceil(retry_after * 1000) + 100);
        continue;
      }
      if (res.status >= 500 && n < 4 && method !== 'POST') { await wait(n * 2000); continue; }
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new DiscordError(res.status, [e.message || 'no answer', e.errors && JSON.stringify(e.errors)].filter(Boolean).join(' ').slice(0, 400));
      }
      return res.status === 204 ? null : res.json();
    }
  }
  const call = (...args) => (line = line.catch(() => {}).then(() => send(...args)));
  return {
    get: (p) => call('GET', p), post: (p, b, f) => call('POST', p, b, f), patch: (p, b, f) => call('PATCH', p, b, f), put: (p, b) => call('PUT', p, b),
    // answers to taps have 3 seconds and a limit of their own: past the line
    now: (method, p, b) => send(method, p, b),
  };
}
