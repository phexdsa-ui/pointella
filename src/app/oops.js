// 😵 Errors on the floater as Pointella's own red speech bubble (Phex
// 2026-12-10), instead of test-errors.js's raw red box, which a small
// floater window cut off ("ERROR (this page did not run as ..."). The box's
// details stay: a tap on the bubble opens them, × closes it.
//
// test-errors.js hands every error to window.pageErrorBubble(text) once this
// is set up, and an error from before (its box) moves into the bubble. A call
// from the app that throws (OverlayService.js wraps each one) comes as
// appCallFailed(error, code): without that the WebView only says "Script
// error." for it. Every error also goes to the app (Android.pageError).
//
//   const oops = createOops({ el, app });
//   oops.say(text)  oops.shown  oops.texts  oops.hide()
//   oops.onChange((shown) => {})   it came or went (the update bubble gives way)

const MAX = 6; // errors kept in the details

export function createOops({ el, app = globalThis.Android, win = globalThis } = {}) {
  const texts = [];
  const watchers = [];
  const changed = (on) => { for (const w of watchers) { try { w(on); } catch { /* not ours */ } } };
  el.innerHTML = '<div class="oo-head"><span class="oo-face">😵</span><span class="oo-say"></span></div>'
    + '<pre class="oo-more" hidden></pre><button type="button" class="oo-x" aria-label="Close">×</button>';
  el.setAttribute('role', 'alert');
  const say = el.querySelector('.oo-say');
  const more = el.querySelector('.oo-more');

  function render() {
    say.textContent = texts.length > 1
      ? `I tripped over ${texts.length} errors. Tap for details.`
      : 'I tripped over an error. Tap for details.';
    more.textContent = texts.join('\n\n');
  }

  function add(text, tell = true) {
    const t = String(text ?? '').trim() || 'Unknown error';
    if (texts.includes(t)) return;
    texts.push(t);
    if (texts.length > MAX) texts.shift();
    if (tell) { try { app?.pageError?.(t); } catch { /* no app */ } }
    render();
    const was = el.classList.contains('show');
    el.classList.add('show');
    if (!was) changed(true);
  }

  function hide() {
    const was = el.classList.contains('show');
    el.classList.remove('show');
    more.hidden = true;
    texts.length = 0;
    if (was) changed(false);
  }

  el.addEventListener('click', (e) => {
    if (e.target.closest('.oo-x')) { hide(); return; }
    more.hidden = !more.hidden;
  });
  // The bubble's touches are its own, not taps on the face.
  for (const type of ['pointerdown', 'touchstart']) el.addEventListener(type, (e) => e.stopPropagation());

  // From now on test-errors.js hands errors over (it already told the app).
  win.pageErrorBubble = (text) => add(text, false);
  win.appCallFailed = (err, code) => add(`${err?.message ?? err}\n  in the app's call: ${code}${err?.stack ? `\n${err.stack}` : ''}`);
  // An error from before (test-errors.js's box) moves into the bubble.
  // Only the real errors (test-errors.js keeps them in __pageErrors): a
  // slow-load note is not one.
  win.document?.querySelector('[data-test-errors-box]')?.remove();
  for (const l of win.__pageErrors ?? []) add(l, false);

  return {
    say: (text) => add(text),
    hide,
    onChange(fn) { watchers.push(fn); if (el.classList.contains('show')) fn(true); },
    get shown() { return el.classList.contains('show'); },
    get texts() { return texts.slice(); },
  };
}
