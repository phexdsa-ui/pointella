// Google's answer, checked (docs/lms/google.md): is this ID token really from Google, for us, for this very sign-in and
// still fresh? As in https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
//
//   const verify = createVerify({ client, get, now })   client: our client id; get: fetch, for the tests
//   await verify(credential, nonce)    Google's number for the person ('sub'), null when anything is wrong;
//                                      throws when Google's keys can't be had
// Name, email and picture may be in the token too: they are not looked at and go nowhere.

import { createPublicKey, verify as check } from 'node:crypto';

const KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
const FROM = ['https://accounts.google.com', 'accounts.google.com'];
const LATE = 60;              // seconds our clock may differ from Google's
const AGAIN_MS = 60000;       // a key we don't know: ask Google again at most this often
const WAIT_MS = 5000;

const part = (s) => { try { return JSON.parse(Buffer.from(s, 'base64url').toString('utf8')); } catch { return null; } };

export function createVerify({ client, get = fetch, now = () => Date.now() }) {
  let keys = new Map(), till = 0, asked = -Infinity, asking = null;
  async function load() {
    asked = now();
    const r = await get(KEYS, { signal: AbortSignal.timeout(WAIT_MS) });
    if (!r.ok) throw new Error(`Google's keys: ${r.status}`);
    const list = (await r.json()).keys;
    if (!Array.isArray(list) || !list.length) throw new Error('Google\'s keys: none');
    keys = new Map(list.filter((k) => k.kty === 'RSA').map((k) => [k.kid, createPublicKey({ key: k, format: 'jwk' })]));
    till = now() + 1000 * Number(/max-age=(\d+)/.exec(r.headers.get('cache-control') ?? '')?.[1] ?? 3600);
  }
  async function keyOf(kid) {
    if (now() >= till || (!keys.has(kid) && now() - asked > AGAIN_MS)) await (asking ??= load().finally(() => { asking = null; }));
    return keys.get(kid) ?? null;
  }
  return async function verify(credential, nonce) {
    const parts = String(credential).split('.');
    if (parts.length !== 3) return null;
    const head = part(parts[0]), body = part(parts[1]);
    if (head?.alg !== 'RS256' || typeof head.kid !== 'string' || !body) return null;
    const key = await keyOf(head.kid);
    if (!key || !check('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), key, Buffer.from(parts[2], 'base64url'))) return null;
    const s = now() / 1000;
    if (!FROM.includes(body.iss) || body.aud !== client || !nonce || body.nonce !== nonce) return null;
    if (!(body.exp > s - LATE) || !(body.iat < s + LATE)) return null;
    return typeof body.sub === 'string' && /^[\w-]{1,255}$/.test(body.sub) ? body.sub : null;
  };
}
