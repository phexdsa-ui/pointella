// A mini-game's or a tool's page as an Android app of its own (docs/game-apps.md; android/games): what the page needs there and
// nowhere else. In a browser, and inside Last Man Standing (its Aerie opens Brawl in a frame), it does nothing.
//   gameApp({ busy })   call it once, when the page runs. busy(): true while a game goes on; the bubble waits until it is over
//     - tells the app that these pages run (WebSet.java goes back to the APK's own ones without it)
//     - takes the full screen key away: the app has the whole screen already
//     - shows the bubble when a newer build is out (games/dice-update.js, loaded only then); a tap on it updates
//   toolApp()           the same for a tool (docs/game-apps.md, "The tools"). The bubble waits while a sheet, a plan or a ring is open, and:
//     - Save puts the file into the phone's downloads, Copy and Paste use the phone's clipboard, Open shows every file: a page in an
//       app has no downloads, may not read what was copied, and Android's picker knows no ".json" (window.Tool: ToolActivity.java)
//     - a link to a page this app does not have opens it on the site, in the phone's browser
const SITE = 'https://phexdsa-ui.github.io/pointella/';
const LOOK = `html.in-app :is([data-ic="full"], #fullscreen) { display: none !important; }
#upd { position: fixed; z-index: 9; left: max(12px, var(--in-l, 0px)); top: calc(max(8px, var(--in-t, 0px)) + 58px); width: max-content; max-width: min(300px, calc(100vw - 24px)); }
#upd.later { display: none; }
html.in-tool #upd { max-width: min(300px, calc(100vw - 138px)); }`; // a tool may have its small map at the right

export function toolApp({ win = window } = {}) {
  const page = win.document.querySelector('.vw'), app = gameApp({ busy: () => page.matches('.open, .plan, .ringed'), win });
  if (!app) return null;
  win.document.documentElement.classList.add('in-tool');
  if (win.Tool) toolFiles(win);
  win.document.addEventListener('click', async (e) => {
    const a = e.target.closest?.('a[href]'), here = new URL('../', import.meta.url).href;
    if (!a || a.download || !a.href.startsWith(here) || e.defaultPrevented) return;
    e.preventDefault(); const to = a.href, there = await win.fetch(to).then((r) => r.ok, () => false);
    if (there) win.location.href = to; else win.Android.openOutside(SITE + to.slice(here.length));
  });
  return app;
}

function toolFiles(win) {
  const link = win.HTMLAnchorElement.prototype, field = win.HTMLInputElement.prototype, follow = link.click, press = field.click;
  link.click = function click() {
    if (!this.download || !this.href.startsWith('blob:')) return follow.call(this);
    const name = this.download; win.fetch(this.href).then((r) => r.text()).then((text) => win.Tool.save(name, text));
  };
  field.click = function click() { if (this.type === 'file') this.removeAttribute('accept'); return press.call(this); };
  Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => win.Tool.copy(String(t)), readText: async () => win.Tool.pasted() } });
}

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
