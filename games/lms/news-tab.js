// Last Man Standing: the Pre-Alpha notice and the News tab (docs/lms/news.md; Phex: "I need an ingame disclaimer and
// news, telling clearly: the game is in rapid development and all things are changing fast").
//
//   ALPHA       Phex's words, in one place: id (a new one shows the notice again to everybody), title, short (the notice),
//               parts [[heading, text], ...] (the whole of it, on the News tab), by. Only Phex changes what they promise.
//   createNews({ tab, notice, mark, news, read, keep, open }) -> { show(), ask(), unread }
//     tab, notice   the News tab's section and the notice's .screen; mark: the tab's key (class 'new' while something is unread)
//     news          calendar.js NEWS (its 'pre-alpha' mail is left out: the whole text stands above)
//     read, keep    what this phone has seen: read() -> { alpha, news }, keep(it)
//     open()        opens the News tab
//     show()        the tab opened: everything counts as read; ask(): the notice, once for each ALPHA.id; true when it came up
import { inLang, language, t as txt } from '../../ui/text.js';
export const ALPHA = {
  id: 'pre-alpha-1',
  title: txt('Pre-Alpha: everything is changing'),
  short: [
    txt('This game is in rapid development and all things are changing fast. I have not even started on the overall concept yet, nor decided if I will take on the job.'),
    txt('For now I am looking for ideas, and for testers who are interested in helping out.'),
  ],
  parts: [
    [txt('Where we are'), txt('The game is in rapid development and all things are changing fast. We are in a Pre-Alpha stage. I have not even started on the overall concept yet, nor decided if I will take on the job.')],
    [txt('The goal'), txt('A 4X strategy and MMO base-building game, away from the pay-to-win trash.')],
    [txt('What may come'), txt('For sure it will contain progress. At some point, when I take on the real network stack, it may be split in two: a free-to-play offline story game, and an online hosted version with clear controls of how far the player base can drift apart.')],
    [txt('Who I am looking for'), txt('For now: people with ideas, and testers who are interested in helping out.')],
    [txt('If money ever comes into it'), txt('If this project ever enters a monetization phase, you can be sure: my heart was and always will be with the small players. Giving casuals a way to play in peace. Letting people catch up easily. Making everyone feel useful in organised teams, just because of their skills and attendance.')],
    [txt('And the big guys'), txt('They get serious options to influence the game too, but my path is serious customization. The money would shape the game, in the form of assets that are bought and integrated: full custom fleet designs, and designing your own Wing ("Alliance / Team") systems. To ensure some quality, those would come with AI-based drafting help and real designers in the loop, who handle the full workflow and make the results a real unique experience.')],
  ],
  by: 'Phex',
};
export const IDEAS_URL = 'https://discord.gg/yaKgKQb494';   // Phex's invite to our Discord server (#ideas, #bugs)

export function createNews({ tab, notice, mark, news = [], read, keep, open }) {
  const doc = tab.ownerDocument, list = news.filter((x) => x.id !== 'pre-alpha' && x.at <= Date.now());
  const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const newest = list[0]?.id ?? '';
  let seen = { alpha: '', news: '', ...read() };
  const save = (more) => { seen = { ...seen, ...more }; keep(seen); paint(); };
  const paint = () => mark.classList.toggle('new', api.unread);

  const ideas = el('a', 'pt-key main', txt('Ideas and testing on Discord')); ideas.href = IDEAS_URL; ideas.target = '_blank'; ideas.rel = 'noopener';
  const col = el('div', 'col'), all = el('article', 'nw-card nw-alpha');
  all.append(el('h2', '', ALPHA.title), ...ALPHA.parts.flatMap(([h, text]) => [el('h3', '', h), el('p', '', text)]), el('p', 'nw-by', ALPHA.by), ideas);
  for (const x of list) {
    const c = el('article', 'nw-card'), when = el('time', '', new Date(x.at).toLocaleDateString(language() === 'en' ? [] : language(), { day: 'numeric', month: 'long', year: 'numeric' }));
    when.dateTime = new Date(x.at).toISOString(); c.append(el('h2', '', inLang(x.title)), when, el('p', '', inLang(x.text))); col.append(c);
  }
  const cols = el('div', 'cols'); cols.append(all, col); tab.replaceChildren(cols);

  const panel = el('div', 'pt-panel'), keys = el('div', 'nw-keys'), more = el('button', 'pt-btn', txt('Read it all')), ok = el('button', 'pt-btn game', txt('Got it'));
  more.type = ok.type = 'button'; keys.append(more, ok);
  panel.append(el('h1', '', ALPHA.title), ...ALPHA.short.map((s) => el('p', '', s)), el('p', 'nw-by', ALPHA.by), keys);
  panel.tabIndex = -1; panel.style.outline = 'none'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', ALPHA.title);
  notice.replaceChildren(panel);
  const close = () => { notice.hidden = true; save({ alpha: ALPHA.id }); };
  ok.addEventListener('click', close);
  more.addEventListener('click', () => { close(); open(); });

  const api = {
    get unread() { return seen.alpha !== ALPHA.id || (!!newest && seen.news !== newest); },
    show() { save({ alpha: ALPHA.id, news: newest }); },
    ask() { if (seen.alpha === ALPHA.id) return false; notice.hidden = false; panel.focus({ preventScroll: true }); return true; },
  };
  paint();
  return api;
}
