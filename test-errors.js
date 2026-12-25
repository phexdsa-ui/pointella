// Shows load and script errors on the page itself, for browsers without a
// console (phones). Include it as a plain script before the page's module:
//   <script src="test-errors.js"></script>
// Plain script on purpose: it must run even when a module fails to load.
//
// On pages with a <pre id="out"> log it also loads ui/out-console.js, which
// shows the log in a short scroll box with a summary and a close button.
//
// It also catches a page that hangs without an error: if the page has not
// finished loading after STALL_AFTER seconds, it fetches the page's modules
// and everything they import, one by one, and reports any file that fails
// or never answers. A page that was only slow loses the box once it loads.
// A picture the connection dropped is asked for again after 1 and 4 seconds, and
// only reported when that fails too (one the server does not have: at once).
// A page whose script was dropped cannot ask for it again: it loads once more by itself, as soon as the site answers.
// Errors also go to the app, if there is one: Android.pageError(text) (the
// floater) or PointellaErrors.pageError(text) (the floater's spot marker).

(function () {
  const HERE = document.currentScript?.src || location.href;
  // seconds before a page that is still loading counts as stuck (data-stall on the script tag: tests)
  const STALL_AFTER = Number(document.currentScript?.dataset.stall) || 8;
  const FILE_TIMEOUT = 6; // seconds to wait for one file while checking
  let box = null; // the bubble (div[data-test-errors-box]); its <pre data-test-errors> holds the text
  let log = null;
  let real = false; // an error in the box, not only a slow load
  const seen = new Set();
  // Every real error, for a page that takes over later (src/app/oops.js).
  const errors = (window.__pageErrors = []);

  // stall: only the slow-load notes; they go again once the page has loaded
  // (a phone busy with a game can take more than STALL_AFTER s: Phex saw the
  // box stay over the floater with nothing wrong).
  function show(text, stall = false) {
    if (seen.has(text)) return;
    seen.add(text);
    if (!stall) {
      errors.push(text);
      // The app (or the floater's marker) gets it too: a small window cuts the box off.
      try { (window.Android?.pageError ? window.Android : window.PointellaErrors)?.pageError?.(text); } catch { /* no app */ }
      // A page with its own way to say it (the floater's red speech bubble, src/app/oops.js).
      if (typeof window.pageErrorBubble === 'function') { window.pageErrorBubble(text); return; }
      real = true;
    } else if (typeof window.pageErrorBubble === 'function') {
      return; // slow is not an error: a page with its own bubble shows no box for it
    }
    if (!box) makeBox();
    log.textContent += '\n\n' + text;
  }

  // Phex 2026-12-13: over a game the raw box ran out of the small floater
  // window ("ERROR (this page did not run as ..."). Now it is the face's red
  // speech bubble (docs/brand.md: bad, always with words), kept inside the
  // window: a short line, tap for the details (open at once on a big page), × closes.
  // The <pre> keeps the full text ("ERROR (...)" first): the start page's Run
  // reads it (tests/judge.js), and so does the floater's own bubble.
  function makeBox() {
    const big = innerWidth >= 480 && innerHeight >= 360;
    box = document.createElement('div');
    box.dataset.testErrorsBox = '';
    box.setAttribute('role', 'alert');
    box.style.cssText =
      'position:fixed;left:6px;right:6px;top:6px;z-index:99999;box-sizing:border-box;' +
      'max-height:calc(100vh - 12px);overflow:auto;padding:8px 30px 8px 10px;border-radius:16px;' +
      'background:#ff6b6b;color:#0b1626;border:2px solid #0b1626;box-shadow:0 10px 30px rgba(0,0,0,.55);' +
      "font:500 13px/1.3 'Fredoka',system-ui,sans-serif;pointer-events:auto;cursor:pointer;";
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;gap:6px;align-items:center;';
    head.innerHTML = '<span style="font-size:18px">😵</span><span data-say>I tripped over an error. Tap for details.</span>';
    log = document.createElement('pre');
    log.dataset.testErrors = '';
    log.hidden = !big;
    log.style.cssText = 'margin:6px 0 0;font:11px/1.3 monospace;white-space:pre-wrap;word-break:break-word;';
    log.textContent = 'ERROR (this page did not run as intended)';
    const x = document.createElement('button');
    x.type = 'button';
    x.textContent = '×';
    x.setAttribute('aria-label', 'Close');
    x.style.cssText = 'position:absolute;right:4px;top:4px;width:22px;height:22px;padding:0;border:0;' +
      "border-radius:50%;background:#0b1626;color:#ff6b6b;font:600 15px/22px 'Fredoka',system-ui,sans-serif;cursor:pointer;";
    box.append(head, log, x);
    box.addEventListener('click', (e) => {
      if (e.target === x) { box.remove(); box = null; return; } // a later error opens a new one
      log.hidden = !log.hidden;
    });
    // Its touches are its own, not taps on the page under it (the face).
    for (const type of ['pointerdown', 'touchstart']) box.addEventListener(type, (e) => e.stopPropagation());
    (document.body ?? document.documentElement).append(box);
  }

  const here = (url) => String(url ?? '').replace(location.origin + '/', '');

  // Files the browser could not fetch (404 and the like), where it says so.
  function failedFiles() {
    return performance.getEntriesByType('resource')
      .filter((e) => e.responseStatus >= 400)
      .map((e) => `  ${here(e.name)} (HTTP ${e.responseStatus})`);
  }

  const AGAIN = [1000, 4000], tries = new WeakMap(); // ms until a dropped picture is asked for again
  // true: it is on its way again. Not for a picture the server answered with an error, one made on the page, or one already taken away.
  function again(img) {
    const url = img.src, n = tries.get(img) ?? 0;
    if (!/^https?:/.test(url) || n >= AGAIN.length) return false;
    if (performance.getEntriesByName(url).some((e) => e.responseStatus >= 400)) return false;
    tries.set(img, n + 1);
    setTimeout(() => { if (img.isConnected && img.src === url) img.src = url; }, AGAIN[n]); // the page put another one there: leave it
    return true;
  }

  // One new start for this page in half a minute, and only when the site answers: never a loop, never the browser's own "no connection" page.
  async function startAgain() {
    const key = `pt-again:${location.pathname}`, now = Date.now();
    try { if (now - Number(sessionStorage.getItem(key) ?? 0) < 30000) return false; sessionStorage.setItem(key, now); } catch { return false; }
    for (const ms of AGAIN) {
      await new Promise((r) => setTimeout(r, ms));
      if (!(await fetchText(HERE)).problem) { location.reload(); return true; }
    }
    return false;
  }

  window.addEventListener('error', async (e) => {
    const el = e.target;
    if (el && el !== window && (el.tagName === 'SCRIPT' || el.tagName === 'LINK')) {
      // A module, or one of the files it imports, could not be fetched.
      const failed = failedFiles();
      if (el.tagName === 'SCRIPT' && !failed.length && await startAgain()) return;
      show(`Could not load ${here(el.src || el.href) || 'the page script'} or a file it imports.` +
        (failed.length ? `\nFiles that failed:\n${failed.join('\n')}` :
          '\nCheck that every file under src/ is present and saved.'));
      return;
    }
    // A song or a video that did not load is the page's to report; any other element is reported here.
    if (el && el !== window && el.tagName) {
      if (el.tagName === 'IMG' && again(el)) return;
      if (!['AUDIO', 'VIDEO', 'SOURCE'].includes(el.tagName)) show(`Could not load ${here(el.src || el.href) || el.tagName.toLowerCase()}`);
      return;
    }
    // Syntax errors (a half-pasted file) and uncaught errors, with the file.
    const where = e.filename ? `\n  in ${here(e.filename)} line ${e.lineno}:${e.colno}` : '';
    show(`${e.message || e.error}${where}`);
  }, true);

  // ---------- a page that never finishes loading ----------

  const IMPORT = /(?:^|[\s;])(?:import|export)\s+(?:[^'";=()]*?\sfrom\s*)?['"]([^'"]+)['"]/g;
  const COMMENT = /\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*$/gm;

  async function fetchText(url) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), FILE_TIMEOUT * 1000);
    try {
      const res = await fetch(url, { cache: 'no-store', signal: stop.signal });
      if (!res.ok) return { problem: `HTTP ${res.status}` };
      return { text: await res.text() };
    } catch (err) {
      return { problem: stop.signal.aborted ? `no answer after ${FILE_TIMEOUT} s` : `could not fetch (${err.message})` };
    } finally {
      clearTimeout(timer);
    }
  }

  // Walks the static imports of the page's modules, one file at a time.
  async function findStuckFiles() {
    const queue = [];
    for (const s of document.querySelectorAll('script[type=module]')) {
      if (s.src) queue.push(s.src);
      else queue.push({ url: location.href, text: s.textContent });
    }
    const seen = new Set();
    const problems = [];
    let checked = 0;
    while (queue.length) {
      const item = queue.shift();
      let url = typeof item === 'string' ? item : item.url;
      let text = typeof item === 'string' ? null : item.text;
      if (text === null) {
        if (seen.has(url) || new URL(url).origin !== location.origin) continue;
        seen.add(url);
        checked++;
        const got = await fetchText(url);
        if (got.problem) {
          problems.push(`  ${here(url)}: ${got.problem}`);
          continue;
        }
        text = got.text;
      }
      for (const m of text.replace(COMMENT, '$1').matchAll(IMPORT)) queue.push(new URL(m[1], url).href);
    }
    return { problems, checked };
  }

  function watchForStall() {
    setTimeout(async () => {
      if (document.readyState === 'complete' || box) return;
      show(`The page is still loading after ${STALL_AFTER} s. Checking its files...`, true);
      // Only slow after all: the notes go once it has loaded, unless a real error came.
      window.addEventListener('load', clearStall, { once: true });
      const { problems, checked } = await findStuckFiles();
      if (document.readyState === 'complete') {
        clearStall();
      } else if (problems.length) {
        show(`These files failed or never answered:\n${problems.join('\n')}`);
      } else {
        show(`All ${checked} files load fine one at a time. The server may be stalling when ` +
          'the browser asks for many files at once, or the browser is using an old cached copy: ' +
          'close the tab and open the page again.', true);
      }
    }, STALL_AFTER * 1000);
  }

  function clearStall() {
    if (real || !box) return;
    box.remove();
    box = null;
    for (const t of [...seen]) if (!errors.includes(t)) seen.delete(t);
  }
  // Started at once: a stuck module also holds back DOMContentLoaded.
  watchForStall();

  // ---------- the #out log as a short scroll box ----------

  function tidyLog() {
    if (!document.getElementById('out')) return;
    import(new URL('ui/out-console.js', HERE).href)
      .then((m) => m.mountOutConsole())
      .catch(() => {}); // the plain log still works without it
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tidyLog);
  else tidyLog();

  window.addEventListener('unhandledrejection', (e) => {
    const err = e.reason;
    show(`Uncaught (in promise): ${err?.stack || err?.message || err}`);
  });
})();
