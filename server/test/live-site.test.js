// The released game inside the published site (server/live-site.sh).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

test('the live game is complete under /lms/, and main\'s page sends players there', () => {
  const home = join(tmpdir(), 'pointella-unittest');
  mkdirSync(home, { recursive: true });
  const site = mkdtempSync(join(home, 'site-'));
  try {
    mkdirSync(join(site, 'games'));
    cpSync(join(ROOT, 'games/lms.html'), join(site, 'games/lms.html'));
    execFileSync('bash', [join(ROOT, 'server/live-site.sh'), 'HEAD', site], { cwd: ROOT });
    // every file the page loads is there
    const seen = new Set(), missing = [];
    const walk = (file) => {
      if (seen.has(file)) return;
      seen.add(file);
      if (!existsSync(file)) { missing.push(file.slice(site.length)); return; }
      const text = readFileSync(file, 'utf8');
      const found = file.endsWith('.html') ? [...text.matchAll(/(?:src|href)="([^"#:]+\.(?:js|css))"/g)] : file.endsWith('.js') ? [...text.matchAll(/(?:from|import)\s*\(?'(\.[^']+)'/g)] : [];
      for (const [, to] of found) walk(join(dirname(file), to));
    };
    walk(join(site, 'lms/games/lms.html'));
    assert.deepEqual(missing, []);
    assert.ok(seen.size > 12, `${seen.size} files`);
    // its letters and its music: the fonts the style sheet names, the tracks the player knows
    const css = readFileSync(join(site, 'lms/ui/brand.css'), 'utf8');
    const fonts = [...css.matchAll(/url\('\.\.\/(media\/fonts\/[^']+)'\)/g)].map(([, f]) => f);
    const tracks = [...readFileSync(join(site, 'lms/src/audio/music.js'), 'utf8').matchAll(/file: '([^']+)'/g)].map(([, f]) => `media/music/${f}`);
    assert.ok(fonts.length >= 2 && tracks.length >= 3, `${fonts.length} fonts, ${tracks.length} tracks`);
    assert.deepEqual([...fonts, ...tracks].filter((f) => !existsSync(join(site, 'lms', f))), []);
    // the films' sound (docs/opening-film.md)
    const films = [...readFileSync(join(site, 'lms/src/story/shots.js'), 'utf8').match(/export const FILMS = \{[\s\S]*/)[0].matchAll(/^  (\w+): \{/gm)].map(([, f]) => `media/films/${f}.mp3`);
    assert.ok(films.length >= 3, `${films.length} films`);
    assert.deepEqual(films.filter((f) => !existsSync(join(site, 'lms', f))), []);
    assert.match(readFileSync(join(site, 'lms/index.html'), 'utf8'), /location\.replace\('games\/lms\.html'/);
    assert.ok(!existsSync(join(site, 'lms/server')), 'only the game');
    // who is sent on
    const code = readFileSync(join(site, 'games/lms.html'), 'utf8').match(/<script>(if \(top === self.*?)<\/script>/)[1];
    const goes = (search, framed = false) => { let to = null; const self = {}; new Function('top', 'self', 'location', code)(framed ? {} : self, self, { search, replace: (u) => { to = u; } }); return to; };
    assert.equal(goes(''), '../lms/');
    assert.equal(goes('?seed=4'), '../lms/?seed=4');
    for (const s of ['?test', '?test&setup', '?seed=4&test', '?dev', '?online', '?server=wss://x.example/lms', '?galaxy', '?galaxy&v=2']) assert.equal(goes(s), null, s);
    assert.equal(goes('', true), null, 'a test page that frames it');
    assert.doesNotMatch(readFileSync(join(site, 'lms/games/lms.html'), 'utf8'), /top === self/);
  } finally { rmSync(site, { recursive: true, force: true }); }
});
