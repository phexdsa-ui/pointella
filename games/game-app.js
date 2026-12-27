// A mini-game's page as an Android app of its own (docs/game-apps.md; android/games): what the page needs there and
// nowhere else. In a browser, and inside Last Man Standing (its Aerie opens Brawl in a frame), it does nothing.
//   gameApp({ busy })   call it once, when the page runs. busy(): true while a game goes on; the bubble waits until it is over
//     - tells the app that these pages run (WebSet.java goes back to the APK's own ones without it)
//     - takes the full screen key away: the app has the whole screen already
//     - shows the bubble when a newer build is out (games/dice-update.js, loaded only then); a tap on it updates
const LOOK = `html.in-app [data-ic="full"] { display: none !important; }
#upd { position: fixed; z-index: 9; left: max(12px, var(--in-l, 0px)); top: calc(max(8px, var(--in-t, 0px)) + 58px); width: max-content; max-width: min(300px, calc(100vw - 24px)); }
#upd.later { display: none; }`;

export function gameApp({ busy = () => false, win = window } = {}) {
  if (!win.Android || win.top !== win && !win.__asApp) return null; // a test's frame says __asApp
  const doc = win.document;
  doc.documentElement.classList.add('in-app');
  doc.head.append(Object.assign(doc.createElement('style'), { textContent: LOOK }));
  let loading = null;
  const bubble = () => (loading ??= (async () => {
    doc.head.append(Object.assign(doc.createElement('link'), { rel: 'stylesheet', href: new URL('../ui/update-bubble.css', import.meta.url).href }));
    const el = doc.body.appendChild(Object.assign(doc.createElement('div'), { id: 'upd', className: 'ub up' })), wait = () => el.classList.toggle('later', !!busy());
    wait(); win.setInterval(wait, 400);
    const { startDiceUpdate } = await import('./dice-update.js');
    return startDiceUpdate({ el, win }); // it takes over the two below and reads what they kept
  })().catch((e) => { loading = null; throw e; }));
  win.diceUpdate = (m) => { win.__diceUpdate = m; return bubble(); };
  win.diceUpdating = (s) => { win.__diceUpdating = s; return bubble(); };
  if (win.__diceUpdate || win.__diceUpdating) bubble();
  win.__started = true;
  return { bubble };
}
