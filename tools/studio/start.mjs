// The Pointella studio on a PC (docs/studio.md, "On the PC"): games/studio.html with the real Claude Code in its console.
//
//   node tools/studio/start.mjs [--port 4173] [--no-open] [-- what Claude Code is started with besides]
//
// It serves this repo to this computer only (127.0.0.1), runs `claude` in a terminal in the repo's folder, and passes on what the open piece
// is: the page writes it to .studio/piece.json, Claude changes it there, the page shows it. Claude Code is the person's own: they sign in to it
// themselves with their subscription, and nothing here sees that. A key for paid calls (ANTHROPIC_API_KEY) is kept from it, so it can't cost extra.
// Needs Node and, for the terminal, python3 (Linux, macOS). Nothing to install.
//   STUDIO_CLAUDE=<program>   another program in its place (the tests)
import { spawn } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = realpathSync(fileURLToPath(new URL('../../', import.meta.url))), args = process.argv.slice(2), dash = args.indexOf('--'), mine = dash < 0 ? args : args.slice(0, dash), more = dash < 0 ? [] : args.slice(dash + 1);
const PORT = mine.includes('--port') ? +mine[mine.indexOf('--port') + 1] : 4173, OPEN = !mine.includes('--no-open'), KEY = randomBytes(24).toString('base64url'), MOST = 4e6;
const DIR = process.env.STUDIO_DIR || join(ROOT, '.studio'), PIECE = join(DIR, 'piece.json'), NOW = join(DIR, 'now.txt'), MOCKS = join(DIR, 'mock-ups'), CLAUDE = process.env.STUDIO_CLAUDE || 'claude';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
mkdirSync(MOCKS, { recursive: true }); for (const f of [PIECE, NOW]) rmSync(f, { force: true }); clearMocks(); // each start is a new sitting; the work itself is kept by the page
function clearMocks() { for (const f of readdirSync(MOCKS)) if (f.endsWith('.json')) rmSync(join(MOCKS, f)); }
const read = (f) => { try { return readFileSync(f, 'utf8'); } catch { return null; } }, put = (f, text) => { writeFileSync(`${f}.new`, text); renameSync(`${f}.new`, f); };

// ---- who listens: one stream of lines to each open page
const pages = new Set(), tell = (what) => { const line = `${JSON.stringify(what)}\n`; for (const p of pages) p.write(line); };

// ---- the terminal with Claude Code in it
let term = null, size = [100, 24], printed = [], long = 0;
const frame = (what, body) => { const b = Buffer.from(body), h = Buffer.alloc(5); h.write(what); h.writeUInt32BE(b.length, 1); if (term) { term.stdin.write(h); term.stdin.write(b); } };
function print(b) { printed.push(b); long += b.length; while (long > 300000 && printed.length > 1) long -= printed.shift().length; tell({ out: b.toString('base64') }); }
function start() {
  if (term) return; const env = { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' }; for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT']) delete env[k];
  const told = JSON.stringify({ hooks: { UserPromptSubmit: [{ hooks: [{ type: 'command', command: `cat '${NOW.replaceAll("'", "'\\''")}' 2>/dev/null || true` }] }] } }); // what is open and picked goes with each message
  const with_ = process.env.STUDIO_CLAUDE ? more : ['--append-system-prompt', readFileSync(new URL('claude.md', import.meta.url), 'utf8'), '--settings', told, ...more];
  printed = []; long = 0; const me = term = spawn('python3', [fileURLToPath(new URL('terminal.py', import.meta.url)), ...size.map(String), CLAUDE, ...with_], { cwd: ROOT, env, stdio: ['pipe', 'pipe', 'pipe'] });
  me.stdin.on('error', () => {}); me.stdout.on('data', print); me.stderr.on('data', (b) => print(Buffer.from(String(b).replaceAll('\n', '\r\n'))));
  const over = (code, why) => { if (term !== me) return; term = null; if (why) print(Buffer.from(`${why}\r\n`)); tell({ state: 'ended', code }); };
  me.on('error', () => over(127, 'The console needs python3, on Linux or macOS.')); me.on('close', (code) => over(code, code === 127 ? 'Claude Code is not on this PC yet: https://code.claude.com/docs. Then start it again here.' : '')); tell({ state: 'running' });
}

// ---- the open piece and the mock-ups: looked at three times a second
let seen = null, shown = '[]', half = null;
const mocks = () => readdirSync(MOCKS).filter((f) => /^[\w-]+\.json$/.test(f)).sort().slice(0, 6).map((f) => ({ id: f.slice(0, -5), text: read(join(MOCKS, f)) })).filter((m) => { try { JSON.parse(m.text); return true; } catch { return false; } }); // half written: next time
setInterval(() => {
  const now = read(PIECE); if (now !== null && now !== seen) { let whole = true; try { JSON.parse(now); } catch { whole = false; } if (whole || half === now) { seen = now; half = null; tell({ piece: now }); } else half = now; } // not whole twice: it is broken, and the page says so
  const m = JSON.stringify(mocks()); if (m !== shown) { shown = m; tell({ mocks: JSON.parse(m) }); }
}, 330).unref();

// ---- what the page asks for
const same = (a) => { const x = Buffer.from(String(a ?? '')), y = Buffer.from(KEY); return x.length === y.length && timingSafeEqual(x, y); };
const body = (req) => new Promise((ok, no) => { const all = []; let n = 0; req.on('data', (b) => { n += b.length; if (n > MOST) { no(new Error('too large')); req.destroy(); } else all.push(b); }); req.on('end', () => ok(Buffer.concat(all))); req.on('error', no); });
async function api(req, res, what) {
  const say = (code, x) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(x)); };
  if (!same(req.headers['x-studio-key'])) return say(403, { error: 'Open the studio by the address its start prints' });
  if (what === 'stream' && req.method === 'GET') { res.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' }); res.write(`${JSON.stringify({ state: term ? 'running' : 'ended', out: Buffer.concat(printed).toString('base64'), mocks: mocks() })}\n`); pages.add(res); res.on('close', () => pages.delete(res)); return; }
  if (req.method !== 'POST') return say(405, { error: 'No such thing' }); const b = await body(req);
  if (what === 'keys') { frame('k', b); return say(200, {}); }
  if (what === 'size') { const n = JSON.parse(b); size = [n.cols, n.rows].map((x) => Math.max(2, Math.min(1000, Math.round(+x) || 80))); frame('s', size.join(' ')); return say(200, {}); }
  if (what === 'start') { start(); return say(200, {}); }
  if (what === 'now') { put(NOW, b); return say(200, {}); }
  if (what === 'piece') { const on = read(PIECE); if (on !== null && on !== seen) { seen = on; return say(409, { piece: on }); } seen = b.toString(); put(PIECE, seen); return say(200, {}); } // Claude wrote since: the page takes that first
  if (what === 'mocks-away') { clearMocks(); shown = '[]'; tell({ mocks: [] }); return say(200, {}); }
  return say(404, { error: 'No such thing' });
}
function file(req, res, path) {
  const none = () => { res.writeHead(404); res.end('not found'); }; if (path.split('/').some((p) => p.startsWith('.'))) return none(); let f = join(ROOT, path); // nothing hidden: .git, .studio
  try { f = realpathSync(f); if (!f.startsWith(ROOT + sep) || !statSync(f).isFile()) return none(); } catch { return none(); }
  const n = statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? ''), a = m ? +m[1] : 0, z = m && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (a > z && n) { res.writeHead(416); return res.end(); }
  res.writeHead(m ? 206 : 200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream', 'content-length': n ? z - a + 1 : 0, 'accept-ranges': 'bytes', 'cache-control': 'no-store', ...(m ? { 'content-range': `bytes ${a}-${z}/${n}` } : {}) }); if (!n || req.method === 'HEAD') return res.end(); createReadStream(f, { start: a, end: z }).pipe(res);
}
const server = createServer(async (req, res) => {
  const here = [`127.0.0.1:${server.address().port}`, `localhost:${server.address().port}`], from = req.headers.origin; // only a page of this very server: no other site, no other name for this computer
  if (!here.includes(req.headers.host) || (from && !here.some((h) => from === `http://${h}`))) { res.writeHead(403); return res.end('not from here'); }
  try { const path = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (path.startsWith('/studio-api/')) return await api(req, res, path.slice(12)); if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); } if (path === '/') { res.writeHead(302, { location: '/games/studio.html' }); return res.end(); } file(req, res, path); } catch { if (!res.headersSent) res.writeHead(400); res.end(); }
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken: is the studio open already? Another one: --port ${PORT + 1}` : e.message); process.exit(1); });
server.listen(PORT, '127.0.0.1', () => { const url = `http://127.0.0.1:${server.address().port}/games/studio.html#key=${KEY}`; console.log(`The studio is at ${url}\nClose it with Ctrl+C.`); if (OPEN) spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); });
const end = () => { term?.stdin.end(); process.exit(0); }; for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, end);
