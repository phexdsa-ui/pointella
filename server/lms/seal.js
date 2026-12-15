// The sealed copy of a running match that phones keep for the server
// (match.js, "the takeover"): packed and encrypted with the server's key, so a
// phone can neither read it (it holds everybody's tokens) nor change it.
//
//   const { seal, unseal } = createSeal(process.env.SEAL_KEY);
//   seal(object) -> text      unseal(text) -> object, or null: not ours, or changed
//
// The old server and the new one need the same key. Without one a random key
// is used, and copies are worthless after a restart.

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';

const MAX_BYTES = 16 << 20;

export function createSeal(secret) {
  const key = secret ? createHash('sha256').update(secret).digest() : randomBytes(32);
  return {
    seal(o) {
      const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key, iv);
      const body = Buffer.concat([c.update(deflateRawSync(JSON.stringify(o), { level: 3 })), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
    },
    unseal(text) {
      try {
        const b = Buffer.from(text, 'base64'), d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12));
        d.setAuthTag(b.subarray(12, 28));
        return JSON.parse(inflateRawSync(Buffer.concat([d.update(b.subarray(28)), d.final()]), { maxOutputLength: MAX_BYTES }));
      } catch { return null; }
    },
  };
}
