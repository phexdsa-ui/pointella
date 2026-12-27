// The OVH server's scripts (docs/lms-vps.md): they parse, and the game, the
// deploy and the release workflow all name the same server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');

test('the setup and deploy scripts parse', () => {
  for (const p of ['server/vps-setup.sh', 'server/vps-deploy.sh']) execFileSync('bash', ['-n', new URL(p, ROOT).pathname]);
});

test('the game, the deploy and the release workflow name the same server', () => {
  const url = read('games/lms/server-url.js').match(/export const SERVER_URL = '(wss:\/\/([\d-]+)\.sslip\.io\/lms)'/);
  assert.ok(url, 'SERVER_URL is the OVH server');
  const ip = url[2].replaceAll('-', '.');
  assert.match(read('server/vps-deploy.sh'), new RegExp(`HOST=\\$\\{2:-${ip.replaceAll('.', '\\.')}\\}`));
  const live = read('.github/workflows/live.yml');
  assert.match(live, new RegExp(`echo '${ip.replaceAll('.', '\\.')} ssh-ed25519 [A-Za-z0-9+/]+'`), 'the host key is pinned');
  assert.match(live, /vps-deploy\.sh HEAD/);
});
