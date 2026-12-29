// Last Man Standing: the loading screen before the start screen (docs/lms/start-screen.md, "Loading first"; Phex: "start
// screen stutters. needs a loading first"). #boot is in lms.html itself, so it is there before any code is. It goes when
// everything is loaded AND the page behind it runs smoothly: what is drawn the first time (pictures decoded, models on the
// graphics card) stutters under it, not after it.
//   bootScreen(el, { parts, progress, settled, still }) -> { on, done, skip() }
//     parts      promises to wait for (one that fails counts as there: the page has its own way without it)
//     progress   () => ({ n, of }), for the bar
//     settled    called once all parts are there: the page may draw itself from then on (loaded says so too)
//     still      () => false: nothing to wait for any more (a game has started)
//     skipS, limitS   other seconds than SKIP_S and LIMIT_S, for the tests
//     done       settles with 'ready', 'skipped', 'late' (LIMIT_S) or 'gone' (still)
import { t as txt } from '../../ui/text.js';
export const DOTS = 24, SKIP_S = 5, LIMIT_S = 30;   // the key to go on without the rest, and going on by itself, after these seconds (choice)
const SMOOTH_MS = 40, SMOOTH_N = 6, WARM_S = 2.5;   // so many frames in a row no slower than this, or as long as this at most (choice)

export function bootScreen(el, { parts = [], progress = () => ({ n: 0, of: 0 }), settled = () => {}, still = () => true, skipS = SKIP_S, limitS = LIMIT_S } = {}) {
  const bar = el.querySelector('.bt-bar'), say = el.querySelector('em'), key = el.querySelector('button');
  bar.replaceChildren(...Array.from({ length: DOTS }, () => document.createElement('i')));
  let end, from = performance.now(), was = 0, smooth = 0, warmAt = 0, shown = 0;
  const me = { on: true, loaded: false, progress, skip: () => finish('skipped') };
  me.done = new Promise((r) => { end = r; });
  function finish(how) {
    if (!me.on) return;
    me.on = false; me.how = how; el.classList.add('off'); setTimeout(() => { el.hidden = true; }, 350); end(how);
  }
  key.addEventListener('click', me.skip);
  Promise.allSettled(parts).then(() => { if (!me.on) return; me.loaded = true; settled(); });
  (function frame(now) {
    if (!me.on) return;
    if (!still()) return finish('gone');
    now ??= performance.now();
    const s = (now - from) / 1000, { n, of } = progress();
    shown = Math.max(shown, me.loaded ? 1 : of ? Math.min(0.96, n / of) : 0);   // never back
    [...bar.children].forEach((d, i) => d.classList.toggle('on', i < Math.round(shown * DOTS)));
    say.textContent = me.loaded ? txt('Almost there') : of ? txt('Loading the fleets · {n} of {of}', { n, of }) : txt('Loading');
    if (s > skipS) key.hidden = false;
    if (me.loaded) {
      warmAt ||= now; smooth = was && now - was <= SMOOTH_MS ? smooth + 1 : 0;
      if (smooth >= SMOOTH_N || now - warmAt > WARM_S * 1000) return finish('ready');
    } else if (s > limitS) return finish('late');
    was = now; requestAnimationFrame(frame);
  })();
  return me;
}
