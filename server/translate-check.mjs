// Does Microsoft take our key? (docs/lms/translate.md) Asks for two short lines through the server's own code
// (lms/translate.js). GitHub runs it with the repo's secrets (.github/workflows/translate-check.yml); it never prints them.
import { createTranslate } from './lms/translate.js';

const key = (process.env.TRANSLATE_KEY ?? '').replace(/\s/g, ''), region = (process.env.TRANSLATE_REGION ?? '').replace(/\s/g, '').toLowerCase();
if (!key || !region) { console.log(`TRANSLATE_KEY ${key ? 'is there' : 'is missing'}, TRANSLATE_REGION ${region ? 'is there' : 'is missing'}`); process.exit(1); }
if (!/^[a-z0-9]+$/.test(region) || !/^[A-Za-z0-9]{20,200}$/.test(key)) { console.log('the key or the region does not look right'); process.exit(1); }
const tr = createTranslate({ key, region, log: (l) => console.log(l) });
for (const [text, to] of [['Hallo zusammen, wer kommt mit?', 'en'], ['Attack the pirates with me', 'de']]) {
  tr.heard(text); const x = await tr.ask(text, to);
  if (!x?.text) { console.log(`no translation to ${to}`); process.exitCode = 1; break; }
  console.log(`ok   ${x.from} to ${to}: ${x.text}`);
}
