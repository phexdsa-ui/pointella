// Background music (docs/music.md): one loop at a time that goes round with no gap, fades between tracks, goes quiet
// while someone talks, and one Music switch kept on the device for every page.
//
//   const music = createMusic({ base: '../' });
//   music.play('chill')          wanted from now on (null: none); the same again changes nothing, so call it every frame
//   music.play('chill', { duck: true })   quieter, under a voice
//   music.on, music.set(bool)    the switch (localStorage pointella.music, on unless switched off)
//   music.unlock()               call it on a touch: a browser lets sound start only from one
//   music.state()                { on, want, track (what sounds now), level (0 to 1), loop: [from, to], error }
//   musicButton(button, music)   makes a button the switch: lit while on, aria-pressed, its title
//
// The loops go round inside their file (TRACKS secs, LEAD), because an mp3 has a little silence at both ends;
// media/music/cut.py writes the files and prints secs.

import { t } from '../../ui/text.js';
import { keepFetch } from '../res/keep.js';

export const LEAD = 0.25; // seconds of the loop's end that come before its start in the file
export const TRACKS = Object.freeze({
  chill: Object.freeze({ file: 'chill.mp3', secs: 56.470726 }),
  boss: Object.freeze({ file: 'boss.mp3', secs: 90.012109 }),
  rift: Object.freeze({ file: 'rift.mp3', secs: 61.090975 }),
  fight: Object.freeze({ file: 'fight.mp3', secs: 80.479116 }),
});
export const MUSIC = Object.freeze({ key: 'pointella.music', volume: 0.35, duck: 0.35, fade: 1.2, keep: 2, retry: 20 }); // choices: loudness, quieter under a voice, fade in s, tracks kept decoded, s before a failed load is tried again

const stored = (store) => { try { return store?.getItem(MUSIC.key) !== '0'; } catch { return true; } };

export function createMusic({ base = '../', allowed = true, store = (() => { try { return globalThis.localStorage; } catch { return null; } })(),
  Ctx = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  let ctx = null, on = stored(store), want = null, duck = false, now = null, error = null, idle = 0;
  const kept = new Map(); // track -> Promise<AudioBuffer>, the last MUSIC.keep used (a decoded minute is about 20 MB)
  const failed = new Map(); // track -> when its load failed
  const changed = new Set();
  const level = () => MUSIC.volume * (duck ? MUSIC.duck : 1);
  const hidden = () => !!globalThis.document?.hidden;

  function load(track) {
    const had = kept.get(track); kept.delete(track);
    const p = had ?? keepFetch(`${base}media/music/${TRACKS[track].file}`).then((r) => { if (!r.ok) throw new Error(`${TRACKS[track].file}: ${r.status}`); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b));
    kept.set(track, p);
    for (const k of kept.keys()) { if (kept.size <= MUSIC.keep) break; kept.delete(k); }
    return p;
  }
  const to = (gain, v, secs) => { const g = gain.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, secs / 3); };
  function fadeOut() {
    if (!now) return;
    const { src, gain } = now; now = null;
    if (src) { to(gain, 0, MUSIC.fade); src.stop(ctx.currentTime + MUSIC.fade * 2); src.onended = () => gain.disconnect(); }
  }
  // brings what sounds in line with what is wanted
  function follow() {
    if (!ctx) return;
    clearTimeout(idle);
    const t = on && allowed && !hidden() ? want : null;
    if (now?.track !== t) {
      fadeOut();
      if (t && !(performance.now() - (failed.get(t) ?? -Infinity) < MUSIC.retry * 1000)) begin(t);
    }
    if (t) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); }
    else idle = setTimeout(() => ctx.suspend?.().catch(() => {}), hidden() ? 0 : MUSIC.fade * 2000 + 200); // costs nothing while silent; at once when the page is left
  }
  function begin(track) {
    const mine = now = { track, src: null, gain: null };
    load(track).then((buffer) => {
      if (now !== mine) return; // something else is wanted by now
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buffer; src.loop = true; src.loopStart = LEAD; src.loopEnd = LEAD + TRACKS[track].secs;
      gain.gain.value = 0; src.connect(gain); gain.connect(ctx.destination); src.start(0, LEAD);
      mine.src = src; mine.gain = gain; error = null; to(gain, level(), MUSIC.fade);
    }).catch((e) => { kept.delete(track); failed.set(track, performance.now()); error = String(e?.message ?? e); if (now === mine) now = null; }); // no music then; the game goes on
  }
  const M = {
    get on() { return on; },
    set(v) {
      on = !!v; try { store?.setItem(MUSIC.key, on ? '1' : '0'); } catch { /* private mode */ }
      follow(); for (const f of changed) f(on);
    },
    onChange(f) { changed.add(f); f(on); },
    play(track, { duck: low = false } = {}) {
      const t = track && TRACKS[track] ? track : null;
      if (low !== duck) { duck = low; if (now?.gain) to(now.gain, level(), 0.4); }
      if (t !== want || (t && on && allowed && !now && failed.has(t) && ctx)) { want = t; follow(); }
    },
    unlock() {
      if (!allowed || !on || !Ctx) return;
      if (!ctx) { try { ctx = new Ctx(); } catch { return; } follow(); } else if (ctx.state === 'suspended' && want && !hidden()) ctx.resume().catch(() => {});
    },
    state: () => ({ on, want, track: now?.src ? now.track : null, level: now?.gain?.gain.value ?? 0, loop: now?.src ? [now.src.loopStart, now.src.loopEnd] : null, running: ctx?.state === 'running', error }),
  };
  globalThis.document?.addEventListener('visibilitychange', follow);
  return M;
}

export function musicButton(button, music) {
  button.addEventListener('click', () => { music.set(!music.on); music.unlock(); });
  music.onChange((on) => { button.classList.toggle('on', on); button.setAttribute('aria-pressed', String(on)); button.title = on ? t('Music is on: tap to switch it off') : t('Music is off: tap to switch it on'); button.setAttribute('aria-label', button.title); });
}
