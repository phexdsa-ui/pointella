// Calls to Discord's HTTP API, one at a time, waiting when Discord says so.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export class DiscordError extends Error {
  constructor(status, text) { super(`${status} ${text}`); this.status = status; }
}

export function createRest({ token, api = 'https://discord.com/api/v10', wait = pause }) {
  let line = Promise.resolve();
  async function send(method, path, body) {
    for (let n = 1; ; n++) {
      let res;
      try {
        res = await fetch(api + path, {
          method,
          headers: {
            authorization: `Bot ${token}`,
            'user-agent': 'DiscordBot (https://github.com/phexdsa-ui/pointella, 1)',
            ...(body ? { 'content-type': 'application/json' } : {}),
          },
          body: body && JSON.stringify(body),
          signal: AbortSignal.timeout(20000),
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
    get: (p) => call('GET', p), post: (p, b) => call('POST', p, b), patch: (p, b) => call('PATCH', p, b), put: (p, b) => call('PUT', p, b),
    // answers to taps have 3 seconds and a limit of their own: past the line
    now: (method, p, b) => send(method, p, b),
  };
}
