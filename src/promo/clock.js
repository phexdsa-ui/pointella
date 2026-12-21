// The page's clock, for the promo player (games/promo.html, docs/promo.md). A plain script,
// loaded first (after test-errors.js) by every page that plays in the promo. Without ?clock in
// the URL it does nothing.
//
// ?clock=hold: the page loads with its time stopped. Frames still draw (loading goes on),
// but performance.now() and the time a requestAnimationFrame callback gets stand still until
// the player calls window.__clock.go(), at the cut. So a shot starts at its own beginning,
// however long it waited behind the shot before it.
// ?clock (or ?clock=run): the same hooks, time running.
//
// window.__clock: now(), hold(), go(), step(seconds) (moves a held clock on: frame-exact
// recording later), mode ('hold' or 'run'). Date.now() and timers are left alone.
(function () {
  const q = new URLSearchParams(location.search);
  if (!q.has('clock') || window.__clock) return;
  const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
  let mode = q.get('clock') === 'hold' ? 'hold' : 'run', shown = real(), base = shown;
  const now = () => (mode === 'run' ? shown + real() - base : shown);
  performance.now = now;
  window.requestAnimationFrame = (cb) => raf(() => cb(now()));
  window.__clock = {
    get mode() { return mode; },
    now,
    hold() { if (mode === 'run') { shown = now(); mode = 'hold'; } },
    go() { if (mode === 'hold') { base = real(); mode = 'run'; } },
    step(s) { this.hold(); shown += s * 1000; },
  };
})();
