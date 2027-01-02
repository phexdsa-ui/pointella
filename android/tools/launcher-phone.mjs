// Pointella Launcher in an emulated phone (docs/launcher.md, "Tests"): installs the APK, gets packs from their real releases with taps on the
// page, starts each, goes back with the phone's own key, restarts without internet. Run by GitHub (android-overlay.yml, job "phone").
//   node android/tools/launcher-phone.mjs <launcher.apk> <folder for pictures> [key ...]
// key: a tile of the start screen (lms, dice/crosses ...). Needs adb with one phone or emulator; the app must be a debug build (its pages can be read then).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [apk, out, ...only] = process.argv.slice(2), APP = 'com.phex.pointella.launcher', PORT = 9333;
// a game, dice, two tools, a film. Not Brawl: an emulated phone has no graphics card, and its two fighters take the whole phone down
const KEYS = only.length ? only : ['lms', 'dice/crosses', 'systems', 'lips', 'films/opening'];
mkdirSync(out, { recursive: true });
const run = (a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8, timeout: 90000 }).trim(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...a) => { try { return run(a); } catch (e) { if (!/closed|offline|no devices/.test(String(e.stderr))) throw e; run(['wait-for-device']); return run(a); } }; // a busy phone drops the line now and then
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${!ok && more ? ` (${more})` : ''}`); };
async function until(f, s) { for (const end = Date.now() + s * 1000; Date.now() < end; await wait(700)) { try { const v = await f(); if (v) return v; } catch { /* not there yet */ } } return null; }
const shot = (name) => { try { writeFileSync(join(out, `${name}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); } catch { /* a picture less */ } };

// the app's pages, read through Android's own developer door
async function pages() {
  const pid = adb('shell', 'pidof', APP); if (!pid) return [];
  adb('forward', `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid.split(' ')[0]}`);
  return (await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(5000) })).json()).filter((p) => p.type === 'page');
}
async function js(p, code) {
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  try {
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no door')); setTimeout(() => no(new Error('slow')), 8000); });
    const answer = new Promise((ok, no) => { ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id === 1) ok(m.result); }; setTimeout(() => no(new Error('slow')), 20000); });
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, returnByValue: true } }));
    const r = await answer; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value;
  } finally { ws.close(); }
}
const homeOf = async () => (await pages()).find((p) => p.url.includes('/games/ipad.html'));
// a game's own page, by its pack's address (PackActivity.host): the page of one that was left can stay in Android's list for a while
const gameOf = async (key) => { const id = key.split('/')[0], host = `${id === 'lms' ? '' : `${id}.`}appassets.androidplatform.net`; return (await pages()).find((p) => p.url.startsWith(`https://${host}/`) && !p.url.includes('/games/ipad.html')); };
// whose screen it is right now
const front = () => adb('shell', 'dumpsys', 'activity', 'activities').match(/ResumedActivity[:=].*?([\w.]+\/[\w.]+)/)?.[1].split('.').pop() ?? '';
const home = async (code) => js(await homeOf(), code);
const text = (id) => home(`document.getElementById('${id}').textContent`);
const begin = () => adb('shell', 'am', 'start', '-W', '-n', `${APP}/com.phex.dotface.HomeActivity`);
const tap = (sel) => home(`document.querySelector(${JSON.stringify(sel)}).click()`);
const pick = async (key) => { // its tab first
  for (const tab of await home(`[...document.querySelectorAll('#tabs [data-tab]')].map((t) => t.dataset.tab)`)) {
    await tap(`[data-tab="${tab}"]`); if (await home(`!!document.querySelector('.tile[data-key="${key}"]')`)) { await tap(`.tile[data-key="${key}"]`); return true; }
  } return false;
};

// a phone that has just started: its first look at the internet can fail, and it asks again only much later
const online = () => /&VALIDATED/.test(adb('shell', 'dumpsys', 'connectivity'));
for (let n = 0; n < 4 && !await until(online, 40); n++) { adb('shell', 'svc', 'wifi', 'disable'); await wait(3000); adb('shell', 'svc', 'wifi', 'enable'); }
if (!await until(online, 10)) { console.log('FAIL this phone has no internet, so nothing was tried'); process.exit(1); }
adb('install', '-r', '-g', apk); adb('logcat', '-c');
adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); // Android's own "Viewing full screen" panel lies over the app and takes the first Back
begin();
check('the start screen runs', await until(() => home('window.__started === true'), 90));
await wait(3000); shot('start');
for (const key of KEYS) {
  const name = key.replace('/', '-');
  if (!await pick(key)) { check(`${key} is on it`, false); continue; }
  if (!await home(`!document.getElementById('gone').hidden`)) {
    await tap('#main'); await until(() => home(`document.getElementById('rail').hidden && (!document.getElementById('gone').hidden || document.getElementById('said').classList.contains('bad'))`), 240);
    const got = await home(`!document.getElementById('gone').hidden`); check(`${key}: downloaded, signature and files right`, got, await text('said')); if (!got) continue;
  }
  await tap('#main');
  const game = await until(() => front() === 'PackActivity' && gameOf(key), 30); check(`${key}: opens`, game); if (!game) continue;
  const runs = await until(async () => js(await gameOf(key), 'window.__started === true'), 120); check(`${key}: its page runs`, runs, game.url); await wait(6000); shot(name);
  let backs = 0; do { adb('shell', 'input', 'keyevent', '4'); backs++; } while (!await until(() => front() !== 'PackActivity', 5) && backs < 3); // a page may use Back for itself first
  check(`${key}: Back leads to the start screen (pressed ${backs}x)`, await until(() => front() === 'HomeActivity', 5) && await until(() => home('!document.hidden'), 10), front());
  if (front() !== 'HomeActivity') begin(); await wait(1500);
}
// without internet, from cold
adb('shell', 'svc', 'wifi', 'disable'); adb('shell', 'svc', 'data', 'disable'); adb('shell', 'am', 'force-stop', APP); await wait(2000); begin();
check('without internet: the start screen runs', await until(() => home('window.__started === true'), 60));
const here = KEYS.find((k) => k.startsWith('dice')) ?? KEYS[0];
if (await pick(here)) { await tap('#main'); check(`without internet: ${here} plays`, await until(async () => front() === 'PackActivity' && js(await gameOf(here), 'window.__started === true'), 90)); await wait(3000); shot('offline'); }
adb('shell', 'svc', 'wifi', 'enable'); adb('shell', 'svc', 'data', 'enable');
writeFileSync(join(out, 'log.txt'), adb('logcat', '-d', '-t', '4000'));
const crash = adb('logcat', '-d', '-b', 'crash'); check('nothing crashed', !crash.includes(APP), crash.slice(0, 1500));
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
