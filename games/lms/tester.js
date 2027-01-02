// Last Man Standing: testers (docs/lms/testers.md). Phex: "Before we release I need a testers badge. That
// shall be connected to people with a code. We keep it simple for now 1234. Guess i dont need to explain
// what a tester needs to be able to do".
//
// A person types the code once (the tester disc round the avatar frame); this phone keeps it and from then on
// wears the badge: on the frame's name pill, and online beside the name in the chat and in who is in. Online
// the server checks the code again on every connection (TESTER_CODE on the server; this file's code for a
// game without a server). A tester gets the Tester tab in the menu:
//   - Report a bug: a note plus what the page knows (version, build, server, mode, system, time, where you
//     are, the last errors); online it goes to the server (GET /reports?code=...), and it is copied too
//   - game speed x1 x2 x4 x8, a full bank, a damage modifier x1 x2 x5 x10 for your fleets and mothership
//     (Phex: "i would add a damage modifier or a call bot aid option") and Call bot aid (every bot on your
//     team sends its free fleets to you), in a game of your own (online the server keeps the game)
//   - the other version: the preview (main, dev server) from the released game, and back
//   - online, how many play: now, and for the last seven days the most at once and all who were active (server/lms/counts.js)
//   - an info line, and Take the badge off
//
//   isTester()            this phone has the code
//   unlock(code)          true: the code is right (this file's), kept; online the server says again (net.js)
//   forget()              the badge off
//   reportText({ note, ... })   the text of a report
//   createTesterTab({ ... })    the Tester tab's wiring (ui.js)
import { MERC, MERC_NAMES } from './mercs.js';
import { xyText } from './places.js';
import { t as txt, tn as txn } from '../../ui/text.js';

export const TESTER_CODE = '1234';   // Phex: "We keep it simple for now 1234"
export const TESTER_KEY = 'lms.tester';
export const SPEEDS = [1, 2, 4, 8];
export const DAMAGES = [1, 2, 5, 10];
export const NOTE_MAX = 1000;
export const REPORT_MAX = 3000;      // the server takes up to this much of one report
export const FILL = { ore: 2000, ice: 1000, gas: 600, energy: 2000, crystal: 100, antimatter: 50 };

export const testerCode = () => { try { return localStorage.getItem(TESTER_KEY) || ''; } catch { return ''; } };
export const isTester = () => !!testerCode();
export function unlock(code) {
  const c = String(code ?? '').trim();
  if (c !== TESTER_CODE) return false;
  try { localStorage.setItem(TESTER_KEY, c); } catch { /* private mode: only for this page */ }
  return true;
}
// Call bot aid: every bot on your team sends its fleets that are free (not fighting, not retreating) to you:
// into your mothership's fight, else to your mothership. The number of fleets sent; 0: no bot could.
const RULES_FLEETS = 5;
export function callBotAid(g, me) {
  const p = g.P(me); if (!p || g.over || g.phase !== 'play') return 0;
  const fight = g.battles.find((b) => b.ms === me), to = fight ? { kind: 'battle', id: fight.id } : { kind: 'ms', id: me };
  let n = 0;
  for (const b of g.players) {
    if (!b.bot || b.team !== p.team || b.id === me || b.defeated || b.away) continue;
    const free = b.fleets.filter((f) => f.ships > 0 && !f.battle && !(f.retreat > 0)).map((f) => f.id);
    if (free.length && g.send(b.id, free, to).ok) n += free.length;
  }
  // chill: your ready merc crews come on an Aid mission (docs/lms/mercs.md)
  for (const c of g.merc?.crews[me] ?? []) if (g.merc.state(c) === 'ready' && g.callMerc(me, c.id, 'aid').ok) n += RULES_FLEETS;
  return n;
}
export function forget() { try { localStorage.removeItem(TESTER_KEY); } catch { /* private mode */ } }

// what a report says: the tester's note first, then what the page knows
export function reportText({ note = '', version = '', page = '', server = '', state = '', g = null, seed = null, me = -1, sys = null, sysName = '', errors = [], screen = '' }) {
  const p = g?.P?.(me), where = p && Number.isFinite(p.x) ? xyText(p.x, p.y) : '';
  const lines = [
    'Last Man Standing · tester report',
    `Note: ${String(note).trim().slice(0, NOTE_MAX) || '(none)'}`,
    `Version: ${version || '?'}`,
    `Page: ${page}`,
    `Server: ${server || 'none (a game of your own)'}${state ? ` · ${state}` : ''}`,
    g ? `Game: ${g.mode ?? 'battle'} · ${g.teamSize} a team · ${g.phase} · T ${Math.floor(g.T ?? 0)} s${seed !== null ? ` · seed ${seed}` : ''}${g.over ? ' · over' : ''}` : 'Game: none',
    sys !== null && sys !== undefined ? txt('System: {sysName} (#{sys})', { sysName: sysName || '?', sys }) : null,
    p ? `You: ${p.name} · team ${p.team} · seat ${me}${where ? ` · at ${where}` : ''}${p.defeated ? ' · beaten' : ''}` : null,
    screen ? `Screen: ${screen}` : null,
    `Time: ${new Date().toISOString()}`,
    errors.length ? `Errors (last ${Math.min(5, errors.length)}):\n${errors.slice(-5).map((e) => `  ${String(e).slice(0, 300)}`).join('\n')}` : 'Errors: none',
  ];
  return lines.filter((l) => l !== null).join('\n').slice(0, REPORT_MAX);
}

// The Tester tab. Everything it needs from the page comes in as functions, so it stays the page's state.
//   $                 getElementById
//   hint(text, ms)    a pill
//   info()            { g, me, net, server, version, released, sysName }
//   setSpeed(v)       the game's speed (offline)
//   onChange()        the badge went on or off: show it
export function createTesterTab({ $, hint, info, setSpeed, onChange = () => {}, location: loc = location, nav = navigator, win = window }) {
  let speed = 1;
  const tab = () => document.querySelector('#tabs [data-tab="tester"]');
  const offline = () => !info().net;
  function showSpeed() {
    const off = !offline();
    if (off && speed !== 1) { speed = 1; setSpeed(1); }
    for (const b of $('tsSpeed').children) { b.classList.toggle('on', Number(b.dataset.x) === speed); b.disabled = off; }
    $('tsFill').disabled = off || !info().g?.banks;
    const g = info().g, dmg = g?.testDmg?.[info().me] ?? 1;
    for (const b of $('tsDmg').children) { b.classList.toggle('on', Number(b.dataset.x) === dmg); b.disabled = off; }
    $('tsAid').disabled = off || !(g?.players.some((q) => q.bot && !q.away && q.team === g.P(info().me)?.team && q.id !== info().me) || (g?.merc?.crews[info().me] ?? []).some((c) => g.merc.state(c) === 'ready'));
    $('tsMerc').disabled = off || !g?.merc || (g.merc.crews[info().me] ?? []).length >= MERC.crews;
    $('tsOwn').hidden = !off;
  }
  for (const x of SPEEDS) {
    const b = document.createElement('button');
    b.className = 'pt-chip'; b.dataset.x = String(x); b.textContent = `×${x}`; b.title = x === 1 ? txt('The game at its own speed') : txt('The game {n} times as fast', { n: x });
    b.addEventListener('click', () => { if (!offline()) return; speed = x; setSpeed(x); showSpeed(); hint(x === 1 ? txt('Normal speed') : txt('The game runs {n}x as fast', { n: x }), 1800); });
    $('tsSpeed').append(b);
  }
  // the damage modifier: what your fleets and your mothership's guns do, on fleets, motherships and monsters
  for (const x of DAMAGES) {
    const b = document.createElement('button');
    b.className = 'pt-chip'; b.dataset.x = String(x); b.textContent = `×${x}`; b.title = x === 1 ? txt('Your damage as the game has it') : txt('Your fleets do {n} times the damage', { n: x });
    b.addEventListener('click', () => {
      const { g, me } = info(); if (!offline() || !g?.testDmg) return;
      if (x === 1) delete g.testDmg[me]; else g.testDmg[me] = x;
      showSpeed(); hint(x === 1 ? txt('Normal damage') : txt('Your fleets do {n}x the damage', { n: x }), 1800);
    });
    $('tsDmg').append(b);
  }
  $('tsAid').addEventListener('click', () => {
    const { g, me } = info(); if (!offline() || !g) return;
    const n = callBotAid(g, me);
    hint(n ? txn(n, 'Bot aid: {n} fleet on the way to you', 'Bot aid: {n} fleets on the way to you') : txt('No bot on your team has a free fleet'), 2400);
  });
  // a test merc: a Veteran crew for an hour, free, without the Merc dock (docs/lms/mercs.md)
  $('tsMerc').addEventListener('click', () => {
    const { g, me } = info(); if (!offline() || !g?.merc) return;
    const have = new Set((g.merc.crews[me] ?? []).map((c) => c.name)), name = MERC_NAMES.find((n) => !have.has(n));
    const r = g.rentMerc(me, { test: true, name, rank: 'veteran', hours: 1 });
    hint(r.ok ? txt('{name} is yours for an hour: your frame, the merc disc', { name }) : r.why, 2400); showSpeed();
  });
  // a full bank: your own and your team's (the economy, chill and the galaxy)
  $('tsFill').addEventListener('click', () => {
    const { g, me } = info(); if (!offline() || !g?.banks) return;
    const p = g.P(me), bank = g.banks[p.team];
    for (const [k, n] of Object.entries(FILL)) { if (k in p) p[k] = Math.max(p[k] ?? 0, n); if (bank && k in bank) bank[k] = Math.max(bank[k] ?? 0, n); }
    hint(txt('Your bank and your team\'s are full'), 2000);
  });
  const text = () => {
    const { g, me, net, server, version, sysName, seed } = info();
    return reportText({ note: $('tsNote').value, version, page: loc.href, server, seed: net ? null : seed ?? null, state: net ? net.status?.state ?? '' : server ? 'not in a match' : '',
      g, me, sys: net?.sys ?? null, sysName, errors: win.__pageErrors ?? [], screen: `${win.innerWidth}x${win.innerHeight} @${win.devicePixelRatio || 1} · ${nav.userAgent}` });
  };
  async function copy(t) {
    try { if (nav.share) { await nav.share({ title: txt('Last Man Standing tester report'), text: t }); return txt('shared'); } } catch { /* closed or refused: copy instead */ }
    try { await nav.clipboard.writeText(t); return txt('copied'); } catch { return ''; }
  }
  // Send: online to the server (and copied, to keep), offline shared or copied
  $('tsSend').addEventListener('click', async () => {
    const t = text(), { net } = info();
    const sent = !!net?.report?.(t);
    const how = sent ? '' : await copy(t);
    hint(sent ? txt('Report sent to the server: thank you') : how ? txt('No server: the report is {how}, send it to Phex', { how }) : txt('The report could not be sent or copied'), 3000);
    $('tsSay').textContent = sent ? txt('Sent. It is also in the server\'s log.') : how ? txt('Not online: the report is {how}.', { how }) : txt('Could not send or copy it.');
    if (sent || how) $('tsNote').value = '';
  });
  $('tsCopy').addEventListener('click', async () => { const how = await copy(text()); hint(how ? txt('The report is {how}', { how }) : txt('This browser would not copy it'), 2200); });
  // the other version: from the released game the preview (main's newest, on the dev server), else the released one
  const PREVIEW = 'https://phexdsa-ui.github.io/pointella/games/lms.html?dev';
  const RELEASED_PAGE = 'https://phexdsa-ui.github.io/pointella/lms/games/lms.html';
  $('tsOther').addEventListener('click', () => { const to = info().released ? PREVIEW : RELEASED_PAGE; try { loc.href = to; } catch { hint(to, 5000); } });
  $('tsOff').addEventListener('click', () => { forget(); speed = 1; setSpeed(1); const { g, me } = info(); if (g?.testDmg) delete g.testDmg[me]; info().net?.tester?.(''); show(); onChange(false); hint(txt('Tester badge off'), 2000); });
  // how many play (online only): asked for when the tab opens, drawn when the answer comes
  function numbers({ now = 0, days = [] }) {
    const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString(document.documentElement.lang || undefined, { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
    $('tsNow').textContent = txn(now, '{n} player online now', '{n} players online now');
    const row = (cells, tag) => { const tr = document.createElement('tr'); for (const c of cells) { const x = document.createElement(tag); x.textContent = c; tr.append(x); } return tr; };
    $('tsDays').querySelector('table').replaceChildren(row([txt('Day'), txt('Most at once'), txt('Active')], 'th'), ...days.map((d) => row([day(d.day), d.most, d.active], 'td')));
    $('tsDays').hidden = false;
  }
  function show() {
    const on = isTester(), t = tab();
    if (t) t.hidden = !on;
    if (!on) return;
    const { released, server, version } = info();
    $('tsOther').hidden = !!win.Android || /appassets/.test(loc.host);   // the app's WebView stays on its own pages
    $('tsOther').textContent = released ? txt('Play the preview (newest)') : txt('Play the released game');
    $('tsInfo').textContent = `${version || '?'} · ${server ? new URL(server).host : txt('no server')}`;
    showSpeed();
    if (!info().net?.numbers?.()) $('tsDays').hidden = true;
  }
  return { show, numbers, get speed() { return speed; }, text };
}
