// Video clips and music from Sogni (docs/model-kit.md, "Clips and music"; sogni.mjs makes pictures and models). On the subscription and the slow
// network; NET=fast only when Phex says so. Sending lets go of the connection, fetching needs none, so nothing is lost when a run stops.
//
//   node tools/model-kit/sogni-clips.mjs --modules <node_modules> send <jobs.json> <out folder>     what is not sent yet (sent.json there says)
//   node tools/model-kit/sogni-clips.mjs --modules <node_modules> get <out folder>                  the finished ones, as <name>.mp4 / .mp3
//
// jobs.json: { name: job }, a job is one of
//   { model, first: <picture>, last?: <picture>, audio?: <sound>, prompt, frames?: 124, w?: 1344, h?: 768, seed? }     a clip from its first picture
//   { model, video: <clip>, res }                                                                                      a clip made larger
//   { music: <words>, secs, bpm, key: "A minor", lyrics?: "[Instrumental]", model?, steps? }                            music (cut a loop: tools/music/loop.py)
// The key: SOGNI_API_KEY. The node_modules needs @sogni-ai/sogni-client and https-proxy-agent (as for sogni.mjs).
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), at = args.indexOf('--modules'), nm = at < 0 ? process.env.PW_MODULES : args.splice(at, 2)[1], [what, a, b] = args, out = what === 'get' ? a : b;
if (!nm || !['send', 'get'].includes(what) || !out || !process.env.SOGNI_API_KEY) { console.error('See the top of this file (and SOGNI_API_KEY has to be set).'); process.exit(1); }
const req = createRequire(join(resolve(nm), 'x.js')), https = createRequire(import.meta.url)('node:https');
if (process.env.HTTPS_PROXY) { // the client's web socket does not know the proxy
  const { HttpsProxyAgent } = req('https-proxy-agent'), agent = new HttpsProxyAgent(process.env.HTTPS_PROXY, { ALPNProtocols: ['http/1.1'] });
  for (const k of ['get', 'request']) { const real = https[k]; https[k] = (o, ...x) => real.call(https, typeof o === 'object' && !(o instanceof URL) ? { ...o, agent, createConnection: undefined } : o, ...x); }
}
const { SogniClient } = await import(pathToFileURL(req.resolve('@sogni-ai/sogni-client')));
const LOG = join(out, 'sent.json'); mkdirSync(out, { recursive: true });
const sent = existsSync(LOG) ? JSON.parse(readFileSync(LOG, 'utf8')) : {}, auth = { apiKey: process.env.SOGNI_API_KEY, logLevel: 'error' };

const make = (j) => j.music ? { type: 'audio', modelId: j.model ?? 'ace_step_1.5_xl_turbo', outputFormat: 'mp3', duration: j.secs, steps: j.steps ?? 8, bpm: j.bpm, keyscale: j.key, timesignature: '4', lyrics: j.lyrics ?? '[Instrumental]', positivePrompt: j.music }
  : j.video ? { type: 'video', modelId: j.model, referenceVideo: readFileSync(j.video), upscaleResolution: j.res, outputFormat: 'mp4' }
    : { type: 'video', modelId: j.model, frames: j.frames ?? 124, positivePrompt: j.prompt, sizePreset: 'custom', width: j.w ?? 1344, height: j.h ?? 768, referenceImage: readFileSync(j.first), outputFormat: 'mp4',
      ...(j.last ? { referenceImageEnd: readFileSync(j.last) } : {}), ...(j.audio ? { referenceAudio: readFileSync(j.audio) } : {}), ...(j.seed ? { seed: j.seed } : {}) };

let bad = 0; const trouble = (n, e) => { bad++; console.log(n, 'FAILED', e?.message ?? JSON.stringify(e)); };
if (what === 'send') {
  const jobs = JSON.parse(readFileSync(a, 'utf8')), s = await SogniClient.createInstance({ appId: process.env.SOGNI_APP_ID || 'pointella-clips', network: process.env.NET ?? 'relaxed', ...auth }); await s.projects.waitForModels();
  for (const [n, j] of Object.entries(jobs)) if (!sent[n]) try {
    const p = await s.projects.create({ tokenType: 'spark', billingMode: 'subscription', numberOfMedia: 1, ...make(j) }); let no; p.waitForCompletion().catch((e) => { no = e; });
    await new Promise((r) => setTimeout(r, 4000)); if (no) throw no; // refused at once
    sent[n] = { id: p.id, ext: j.music ? 'mp3' : 'mp4' }; writeFileSync(LOG, JSON.stringify(sent, null, 1)); console.log('sent', n);
  } catch (e) { trouble(n, e); }
} else {
  const s = await SogniClient.createInstance({ disableSocket: true, ...auth });
  for (const [n, { id, ext }] of Object.entries(sent)) { const f = join(out, `${n}.${ext}`); if (!existsSync(f)) try {
    const r = await s.projects.getResult(id), u = r.jobs?.find((q) => q.url)?.url; if (!u) { console.log(n, r.status); continue; }
    const x = await fetch(u); if (!x.ok) throw new Error(`download ${x.status}`); writeFileSync(f, Buffer.from(await x.arrayBuffer())); console.log('saved', f);
  } catch (e) { trouble(n, e); } }
}
process.exit(bad ? 1 : 0);
