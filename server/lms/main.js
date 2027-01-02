// The Last Man Standing server: WebSockets on /lms, /health, and the game's
// own page so a browser can play against this computer with nothing else set up.
//
//   cd server && npm ci && npm start          then open http://localhost:8080
//   PORT=8080                                 the port
//   HOST=0.0.0.0                              also for other devices on the network (default: this computer only)
//   MAX_SEATS=200                             motherships over all matches, for a slow machine (default 400)
//   SEAL_KEY=...                              the same secret before and after a restart: running matches
//                                             go on (match.js, "the takeover"); none: they end
//   ORIGINS=https://a.example,https://b.example   pages elsewhere that may connect
//   GALAXY_SEED=1                             the chill galaxy's seed (0: no galaxy)
//   EXPLORE=0                                 the galaxy's exploration phase off: jumps only along lanes, for energy
//   DATA_DIR=/home/lms/data                   where the server keeps the players and the galaxy (disk.js, docs/lms/people.md); ':memory:'
//                                             for a try-out that ends with the server; none: no recovery codes
//   TRANSLATE_KEY=... TRANSLATE_REGION=...    Microsoft Translator's key and region (translate.js, docs/lms/translate.md); none: phones translate themselves
//   LEADERS=Ann #4821,Bob #1234               who may order a rally's attack, besides the testers (docs/lms/flags.md)
//   TESTER_CODE=1234                          the code that makes a phone a tester (docs/lms/testers.md); /reports?code=... lists their reports, /players?code=... the players of each day
//
// The matches are in match.js.

import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
import { createLobby } from './match.js';
import { createSeal } from './seal.js';
import { openDisk } from './disk.js';
import { GOOGLE_CLIENT } from './google.js';
import { createVerify } from './google-token.js';
import { createTranslate } from './translate.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const ORIGINS = ['https://phexdsa-ui.github.io', 'https://appassets.androidplatform.net', 'pointella://lms'];   // the last: the iPad app (docs/ipad-app.md)
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const SERVED = /^\/(?:(?:games|ui|src|media\/fonts|media\/music)\/(?:[\w-]+\/)*[\w.-]+|test-errors\.js|version\.js)$/;   // no folder may start with a dot
const STEP_MS = 100;
const ALIVE_MS = 15000;
const MAX_TEXT = 4096;          // bytes from a phone, but for the copy of its match
const MAX_COPY = 2 << 20;
const MAX_BEHIND = 4 << 20;     // bytes waiting for one phone: it is gone or far too slow

export async function startServer({ port = 8080, host = '127.0.0.1', origins = ORIGINS, maxSeats, sealKey, galaxy = 1, explore = true, testerCode, leaders = [], dataDir = null, googleClient = GOOGLE_CLIENT, translateKey = '', translateRegion = '', log = (line) => console.log(line) } = {}) {
  // a disk that does not open must not keep the game from running: it goes on as it did without one
  let disk = null;
  if (dataDir) try { disk = await openDisk(dataDir); } catch (e) { log(`[disk] nothing is kept: ${e.message}`); }
  const backup = () => { try { if (disk?.backup()) log('[disk] backup made'); } catch (e) { log(`[disk] no backup: ${e.message}`); } };
  backup();
  const backups = setInterval(backup, 3600000); backups.unref();
  const translate = translateKey ? createTranslate({ key: translateKey, region: translateRegion, disk, log }) : null;
  if (translate) log('[translate] on');
  const lobby = createLobby({ translate, maxSeats, galaxy, explore, log, disk, leaders, hash: (s) => createHash('sha256').update(s).digest('hex'), ...(googleClient && { google: { client: googleClient, verify: createVerify({ client: googleClient }) } }), ...(testerCode !== undefined && { testerCode }), ...createSeal(sealKey) });
  const http = createServer((req, res) => {
    const path = req.url.split('?')[0];
    const end = (code, type, body) => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
    if (path === '/health') return end(200, 'application/json', JSON.stringify(lobby.stats()));
    if (path === '/reports') {   // the testers' bug reports, newest first (docs/lms/testers.md)
      const list = lobby.reportsFor(new URL(req.url, 'http://x').searchParams.get('code') ?? '');
      return list ? end(200, 'application/json', JSON.stringify(list, null, 1)) : end(403, 'text/plain', 'the tester code, please: /reports?code=...');
    }
    if (path === '/players') {   // how many play, day by day (counts.js, docs/lms/testers.md)
      const got = lobby.playersFor(new URL(req.url, 'http://x').searchParams.get('code') ?? '');
      return got ? end(200, 'application/json', JSON.stringify(got, null, 1)) : end(403, 'text/plain', 'the tester code, please: /players?code=...');
    }
    if (path === '/') { res.writeHead(302, { location: '/games/lms.html?online' }); return res.end(); }
    const file = join(ROOT, path);
    if (!SERVED.test(path) || !statSync(file, { throwIfNoEntry: false })?.isFile()) return end(404, 'text/plain', 'not found');
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });

  const own = (req) => { try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; } };
  const wss = new WebSocketServer({ server: http, path: '/lms', maxPayload: MAX_COPY, perMessageDeflate: { threshold: 1024 },
    verifyClient: ({ req }) => own(req) || origins.includes(req.headers.origin) });
  wss.on('connection', (ws) => {
    const c = lobby.connect((text) => {
      if (ws.bufferedAmount > MAX_BEHIND) ws.terminate();
      else if (ws.readyState === ws.OPEN) ws.send(text);
    });
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('message', (data) => { if (data.length > MAX_TEXT && !c.asked) ws.terminate(); else c.message(String(data)); });
    ws.on('close', () => c.close());
    ws.on('error', () => ws.terminate());
  });

  let last = performance.now();
  const clock = setInterval(() => { const now = performance.now(); lobby.step((now - last) / 1000); last = now; }, STEP_MS);
  const pings = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) ws.terminate(); else { ws.alive = false; ws.ping(); } } }, ALIVE_MS);

  return new Promise((resolve, reject) => {
    http.once('error', reject);
    http.listen(port, host, () => resolve({
      lobby, port: http.address().port,
      // told to stop: the phones get their matches and go to the next server
      async handover() {
        clearInterval(clock);
        lobby.handover();
        for (const ws of wss.clients) ws.close(1012);   // after what is still being sent
        for (let i = 0; i < 50 && wss.clients.size; i++) await new Promise((r) => setTimeout(r, 100));
        await this.close();
      },
      close() { clearInterval(clock); clearInterval(pings); clearInterval(backups); for (const ws of wss.clients) ws.terminate(); wss.close(); return new Promise((r) => { http.close(() => { try { disk?.close(); } catch { /* closed already */ } r(); }); http.closeAllConnections(); }); },
    }));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const extra = (process.env.ORIGINS ?? '').split(',').filter(Boolean);
  const host = process.env.HOST || '127.0.0.1';
  const s = await startServer({ port: Number(process.env.PORT) || 8080, host, origins: [...ORIGINS, ...extra], maxSeats: Number(process.env.MAX_SEATS) || undefined, sealKey: process.env.SEAL_KEY,
    galaxy: process.env.GALAXY_SEED === undefined ? 1 : Number(process.env.GALAXY_SEED) || 0, explore: process.env.EXPLORE !== '0', testerCode: process.env.TESTER_CODE || undefined, dataDir: process.env.DATA_DIR || null,
    leaders: (process.env.LEADERS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    translateKey: process.env.TRANSLATE_KEY || '', translateRegion: process.env.TRANSLATE_REGION || '' });
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, async () => { await s.handover(); process.exit(0); });
  console.log(`Last Man Standing on http://${host}:${s.port}`);
}
