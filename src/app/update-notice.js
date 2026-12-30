// ⬇️ A newer Pointella: the floater says so in a speech bubble (app only).
//
// The app checks the repo's "app" release now and then (Updater.check in
// android/.../Updater.java, from OverlayService) and tells the page through
// dotface.update({ latest, mine }) (versionCodes; builds are versionCode - 10000).
// When latest is newer the face looks up and a comic bubble at the top of
// the face says "A new Pointella is out (build N). Tap here to update":
//   tap on the bubble   Android.update() (Updater.run: download, install)
//   × in its corner      not for this build again (a newer one asks again)
//   left alone           it stays (Phex 2026-12-13: until another bubble
//                        replaces it). cover(true) hides it while another
//                        bubble (the red error one) has the spot; cover(false)
//                        brings it back if it still has something to say.
// It waits while the menu, a game or game mode is on (then taps are not the
// page's): retry() then shows it once that is over, if it was held back.
//
// While the update runs the app tells each step (Updater.step, through
// dotface.updating): progress({ stage, build, pct, text }). The same bubble
// then says how it goes, with a row of dots in the face's blue:
//   check     "Getting build N…"          the dots wave
//   download  "Downloading build N · 42%" the dots fill (pct -1: they wave)
//   install   "Installing build N…"       the dots wave; Android asks next
//   ask       text (allow installing apps first), tap to try again
//   fail      red: "Update failed: why. Tap to try again"
//   uptodate  the bubble goes
// While it runs there is no ×, and a tap does nothing.
//
// Packs come down the same way (Phex 2026-12-14): Packs.install tells each
// step with { pack: id, title } added, and the bubble names the pack:
//   check / download / install   "Getting Herd Guard…", "Downloading Herd Guard · 42%", ...
//   ready                         "Herd Guard is ready, in Games": tap or × closes it
//   fail                          red, tap tries again (Android.packInstall(id))
//
//   const notice = createUpdateNotice({ el, app, busy: () => bool, react: (mood) => {}, step: (step|null) => {} });
//   step: each step as it comes (the face's scan, src/app/update-scan.js)
//   name (text, or a function giving it), skipKey: the standalone apps (Pointella Dice, Pointella Tower; games/dice-update.js)
//   use the same bubble with their own name and their own × memory.
//   The look is ui/update-bubble.css (class ub, added here); the page places it.
//   notice.receive({ latest, mine });  notice.progress(step);  notice.retry();
//   notice.cover(on);  notice.shown;  notice.pending;  notice.stage

export const BUILD_OFFSET = 10000; // versionCode = build + 10000 (fresh repo, 2026-12-08)
export const SKIP_KEY = 'pointella:update:skip'; // the build the person said × to
const SHOW_MS = 0; // stays (0); tests may give a time
export const DOTS = 10; // the progress row
export const STALE_MS = 180000; // on its way but no word from the app this long: back to the offer
export const NARROW_PX = 200; // a face window narrower than this gets the short words

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const buildOf = (code) => Math.max(0, Number(code) - BUILD_OFFSET);

export function createUpdateNotice({ el, words = () => {}, app = globalThis.Android, busy = () => false, react = () => {}, step: onStep = () => {}, ms = SHOW_MS, name: appName = 'Pointella', skipKey = SKIP_KEY } = {}) {
  let latest = 0;
  let mine = 0;
  let timer = 0;
  let shown = false;
  let missed = false; // held back while busy: retry() shows it
  let covered = false; // another bubble has the spot
  let step = null; // the update's last step while one runs or failed: { stage, build, pct, text }
  let stale = 0;
  // No word from the app for a long while (it was stopped, it never answered):
  // the bubble offers the update again instead of waving for ever.
  const watch = () => {
    clearTimeout(stale);
    if (!running()) return;
    stale = setTimeout(() => { step = null; onStep(null); if (!show()) hide(); }, STALE_MS);
  };

  const skipped = () => { try { return Number(localStorage.getItem(skipKey)) || 0; } catch { return 0; } };
  const pending = () => latest > mine && mine > 0 && latest !== skipped();
  const running = () => !!step && ['check', 'download', 'install'].includes(step.stage);
  const what = () => (step?.pack ? (step.title || step.pack) : `build ${step?.build || buildOf(latest)}`);

  el.innerHTML = '<span class="ub-text"></span><span class="ub-dots" aria-hidden="true">'
    + Array.from({ length: DOTS }, (_, i) => `<i style="--i:${i}"></i>`).join('')
    + '</span><button type="button" class="ub-x" aria-label="Not now">×</button>';
  el.setAttribute('role', 'status');
  el.classList.add('ub');
  const text = el.querySelector('.ub-text');
  const dots = [...el.querySelectorAll('.ub-dots i')];
  const x = el.querySelector('.ub-x');

  const narrow = () => (el.parentElement?.clientWidth || innerWidth) < NARROW_PX;

  function hide() {
    clearTimeout(timer);
    shown = false;
    el.classList.remove('show');
  }

  // The words and dots for what there is to say now; false: nothing.
  function render() {
    const small = narrow();
    el.classList.toggle('narrow', small);
    const s = step;
    const n = s?.build || buildOf(latest);
    el.classList.toggle('busy', running());
    el.classList.toggle('bad', s?.stage === 'fail');
    const wave = running() && !(s.stage === 'download' && s.pct >= 0);
    el.classList.toggle('wave', wave);
    const filled = running() && !wave ? Math.round((Math.min(100, s.pct) / 100) * DOTS) : 0;
    dots.forEach((d, i) => d.classList.toggle('on', i < filled));
    el.classList.toggle('done', s?.stage === 'ready');
    const name = s?.pack ? esc(what()) : `build ${n}`;
    if (s?.stage === 'check') {
      text.innerHTML = small ? '<b>Getting…</b>' : `<b>Getting ${name}…</b>`;
    } else if (s?.stage === 'download') {
      const pct = s.pct >= 0 ? ` · ${s.pct}%` : '';
      text.innerHTML = small ? `<b>${s.pack ? 'Getting' : `Build ${n}`}</b>${pct}` : `<b>Downloading ${name}</b>${pct}`;
    } else if (s?.stage === 'install') {
      text.innerHTML = small ? '<b>Installing…</b>' : `<b>Installing ${name}…</b>`;
    } else if (s?.stage === 'ready') {
      text.innerHTML = small ? `<b>${name}</b> ✓` : `<b>${name} is ready</b>, in Games`;
    } else if (s?.stage === 'fail') {
      const head = s.pack ? `${name} failed` : 'Update failed';
      text.innerHTML = small ? '<b>Failed</b> · tap' : `<b>${head}</b>: <span class="ub-why"></span>. Tap to try again`;
      const why = text.querySelector('.ub-why');
      if (why) why.textContent = String(s.text || 'no idea why').replace(/[.\s]+$/, '');
    } else if (s?.stage === 'ask') {
      text.textContent = small ? 'Allow, then tap' : (s.text || 'Tap here to update');
    } else if (pending()) {
      text.innerHTML = small
        ? `<b>New build ${buildOf(latest)}</b> · tap`
        : `<b>A new ${esc(typeof appName === 'function' ? appName() : appName)} is out</b> (build ${buildOf(latest)}). Tap here to update`;
    } else {
      return false;
    }
    return true;
  }

  function show() {
    if (!step && !pending()) return false;
    if (!step && busy()) { missed = true; return false; }
    missed = false;
    if (!render()) return false;
    words(text);
    if (covered) { shown = false; el.classList.remove('show'); return true; }
    el.classList.add('show');
    if (!shown) react();
    shown = true;
    clearTimeout(timer);
    if (ms > 0 && !step) timer = setTimeout(hide, ms);
    return true;
  }

  // Taps: the bubble's own, never the face's kick or the menu's close.
  const stop = (e) => e.stopPropagation();
  el.addEventListener('pointerdown', stop);
  el.addEventListener('pointerup', (e) => {
    e.stopPropagation();
    if (!shown || running()) return; // on its way: nothing to tap
    if (step?.pack && (step.stage === 'ready' || e.target.closest('.ub-x'))) {
      // A pack's news: tap or × closes it; an update on offer comes back.
      step = null;
      onStep(null);
      if (!show()) hide();
      return;
    }
    if (e.target.closest('.ub-x')) {
      try { localStorage.setItem(skipKey, String(latest)); } catch { /* no storage */ }
      step = null;
      hide();
      return;
    }
    if (step?.pack) { // failed: try again
      const { pack, title } = step;
      step = { stage: 'check', pack, title, pct: -1 };
      onStep(step);
      watch();
      show();
      app?.packInstall?.(pack);
      return;
    }
    // At once, before the app's first word: the dots start.
    step = { stage: 'check', build: buildOf(latest) || step?.build || 0, pct: -1 };
    onStep(step);
    watch();
    show();
    app?.update?.();
  });
  x.addEventListener('click', stop);

  return {
    receive(message) {
      latest = Number(message?.latest) || 0;
      mine = Number(message?.mine) || 0;
      if (running()) return; // the update says how it goes
      if (!['fail', 'ask', 'ready'].includes(step?.stage)) step = null;
      if (step || pending()) show(); else { step = null; hide(); }
    },
    progress(message) {
      const stage = String(message?.stage || '');
      if (stage === 'uptodate') { step = null; latest = 0; onStep(null); hide(); return; }
      const pack = message?.pack ? String(message.pack) : '';
      if (!['check', 'download', 'install', 'ask', 'fail', ...(pack ? ['ready'] : [])].includes(stage)) return;
      if (!pack && step?.pack && running()) return; // a pack is on its way: the app's own news waits
      const was = step?.stage;
      step = {
        stage,
        build: pack ? 0 : Number(message?.build) || step?.build || buildOf(latest),
        pct: Number.isFinite(Number(message?.pct)) ? Number(message.pct) : -1,
        text: message?.text,
        ...(pack ? { pack, title: String(message?.title || pack) } : {}),
      };
      onStep(stage === 'ready' ? null : step);
      watch();
      if (stage === 'fail' && was !== 'fail') react('sad');
      if (stage === 'ready') react('joy');
      show();
    },
    cover(on) {
      covered = !!on;
      if (covered) hide(); else show();
    },
    retry() { return missed ? show() : false; },
    hide() { step = running() ? step : null; hide(); },
    get shown() { return shown; },
    get pending() { return pending(); },
    get stage() { return step?.stage ?? null; },
    get pack() { return step?.pack ?? null; },
    get text() { return text.textContent; },
  };
}
