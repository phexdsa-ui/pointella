// Signs the lists of what the apps download as code: each app's set of pages and
// scripts (web-set.mjs) and the packs' catalog (build-packs.py). The app checks
// the signature with the public key in WebSet.java before it reads a list
// (docs/resources.md, "The key").
//
//   WEB_SIGN_KEY=<EC P-256 private key, PEM> node android/tools/sign-sets.mjs <file> [<file> ...]
//
// Writes <file>.sig (base64). Without the key it signs nothing and says so: the
// workflow then publishes no sets, and the apps take whole APKs.
import { createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const JAVA = new URL('../shell/src/main/java/com/phex/dotface/WebSet.java', import.meta.url);
export const appKey = (java = readFileSync(JAVA, 'utf8')) => /KEY = "([^"]+)"/.exec(java)?.[1];

export function signFile(file, pem, want = appKey()) {
  const key = createPrivateKey(pem), pub = createPublicKey(key).export({ type: 'spki', format: 'der' }).toString('base64');
  if (pub !== want) throw new Error('WEB_SIGN_KEY is not the key the apps know (KEY in WebSet.java)');
  writeFileSync(`${file}.sig`, sign('sha256', readFileSync(file), key).toString('base64'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pem = process.env.WEB_SIGN_KEY?.trim();
  if (!pem) console.log('::warning::no WEB_SIGN_KEY secret: nothing signed, no sets go out (docs/resources.md)');
  else for (const f of process.argv.slice(2)) { signFile(f, pem); console.log(`signed ${f}`); }
}
