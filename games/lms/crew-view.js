// Last Man Standing: the crew's stories on the screen (docs/lms/crew.md): the card on which Future, your ship's AI, says who wants to talk, and
// the Crew page: who told you how much (their friend level), a chapter told or told again. You go to them and talk: inside your mothership
// (inside-door.js shows who waits) or here. Rules: tales.js, the stories: src/story/crew-stories.js.
//
//   const cv = createCrewView({ before, host, ready, online, ask, voice, store })
//     ready()       you are in Chill with nothing over the map: somebody may speak up
//     online()      a server is there; ask(have, tell) sends what this phone knows to it, tell: is it the day's first time?
//     go()          the card's key: into the mothership, to them; who is not aboard in 3D (Jade: not in SMALL) talks on the Crew page instead
//     voice()       src/chars/voice.js, or null
//   cv.tick()       now and then (ui.js): the first time a day it asks who tells something
//   cv.take(m)      the server's answer { kept, tales, fresh }
//   cv.open(who) / cv.close() / cv.isOpen / cv.tell(who, n) / cv.telling   the page; a chapter
//   cv.tales, cv.news   what is known; who wants to talk to you      cv.talk(who)  you went to them: they tell what they wanted to
import { CREW_STORIES, TELLERS } from '../../src/story/crew-stories.js';
import { futureCall } from '../../src/story/future-calls.js';
import { cleanTales, mergeTales, contactToday, talkedTo, dayOf, levelOf, waiting } from './tales.js';
import { drawPortrait, CAST, PW, PH } from './cast-dots.js';
import { SMALL } from '../../src/chars/cast/rigged.js';
import { createWindow, keepTouches } from '../../ui/window.js';
import { t as txt } from '../../ui/text.js';

export const TALES_KEY = 'lms.tales';
const AI = 'future'; // who brings the word
const aboard = (id) => SMALL.includes(id);   // they stand in the rooms (src/station/people.js)
const GAP_MS = 700, READ_MS = (s) => 1400 + s.length * 45;   // between two lines; how long one without a voice stays before the next

export function createCrewView({ before, host = document.body, ready = () => false, online = () => false, ask = () => {}, go = () => {}, voice = () => null, onChange = () => {}, onTalked = () => {}, store = globalThis.localStorage, today = () => dayOf(), rand = () => Math.random() } = {}) {
  const doc = host.ownerDocument, view = doc.defaultView;
  const win = createWindow({ id: 'crew', before, doc, html: `<div class="cw-in pt-panel">
  <div class="cw-top"><i class="ti" data-ic="team"></i><b class="cw-title">Crew</b><button class="pt-key cw-close" data-ic="close" title="Close" aria-label="Close"></button></div>
  <div class="cw-body"><div class="cw-list"></div><div class="cw-side"><div class="cw-who"><canvas></canvas><div><b class="nm"></b><span class="lv"></span><span class="cw-dots" aria-hidden="true"></span></div></div><div class="cw-chapters"></div>
    <div class="cw-lines" aria-live="polite"></div><div class="cw-keys"><button class="pt-btn cw-back" type="button">Back</button><button class="pt-btn primary cw-next" type="button"></button></div></div></div>
</div>` });
  const { el, $, tag } = win; win.icons();
  const card = tag('section', 'pt-panel'); card.id = 'taleCard'; card.hidden = true; card.setAttribute('aria-live', 'polite'); keepTouches(card);
  card.innerHTML = '<div class="tc-pic"><canvas class="tc-ai"></canvas><canvas class="tc-who"></canvas></div><div><b></b><span></span></div><div class="tc-keys"><button class="pt-btn primary" id="taleGo" type="button"></button><button class="pt-btn" id="taleLater" type="button"></button></div>';
  host.append(card);
  const read = () => { try { return cleanTales(JSON.parse(store.getItem(TALES_KEY))); } catch { return cleanTales(null); } }, keep = () => { try { store.setItem(TALES_KEY, JSON.stringify(tales)); } catch { /* private mode: until the game closes */ } onChange(); };
  let tales = read(), asked = '', open = false, who = TELLERS[0], telling = null, offer = null, call = '', spoken = null, spoke = 0, said = null, turn = 0, timer = 0, raf = 0;
  const title = (id, n) => txt(CREW_STORIES[id][n - 1].title), name = (id) => CAST[id].name;

  // ---------- once a day ----------
  // before: who waited already when the day began; Future speaks of them another way
  function arrive(fresh, before = []) { keep(); if (open) fill(); if (fresh && !telling) { offer = fresh; showCard(before.includes(fresh)); } }
  function contact() { const before = waiting(tales); arrive(contactToday(tales, today(), rand), before); }
  function showCard(waited) {
    quiet(); call = futureCall(offer, levelOf(tales, offer) + 1, waited, today()) ?? ''; card.hidden = false;
    card.querySelector('b').textContent = CAST[AI].name; card.querySelector('b').style.color = CAST[AI].tint; card.querySelector('span').textContent = call ? txt(call) : txt('{name} wants to talk to you', { name: name(offer) });
    $id('taleGo').textContent = aboard(offer) ? txt('Go inside') : txt('Talk'); $id('taleLater').textContent = txt('Later'); draw();
    const mine = ++spoke; if (call) Promise.resolve(voice()?.play(AI, call)).then((l) => { if (mine !== spoke) { l?.stop(); return; } spoken = l ?? null; if (spoken) speak(); }).catch(() => {});
  }
  function speak() { if (!spoken) return; const talks = !spoken.done(); face(card.querySelector('.tc-ai'), AI, talks ? 1 : 0, talks ? spoken.level() : null); if (talks) view.requestAnimationFrame(speak); else spoken = null; }
  const quiet = () => { spoke++; spoken?.stop?.(); spoken = null; };
  const $id = (id) => card.querySelector(`#${id}`), shut = () => { quiet(); offer = null; card.hidden = true; };
  $id('taleGo').addEventListener('click', () => { const id = offer; shut(); if (aboard(id)) go(); else api.talk(id); });
  $id('taleLater').addEventListener('click', shut);

  // ---------- the page ----------
  function dots(box, id) { box.replaceChildren(...CREW_STORIES[id].map((c, i) => tag('i', i < levelOf(tales, id) ? 'on' : ''))); }
  function fill() {
    $('.cw-list').hidden = TELLERS.length < 2;
    $('.cw-list').replaceChildren(...TELLERS.map((id) => { const b = tag('button', `cw-it${id === who ? ' on' : ''}`); b.type = 'button'; b.dataset.who = id; b.setAttribute('aria-pressed', String(id === who)); const c = doc.createElement('canvas'); c.dataset.who = id; const d = tag('span', 'cw-dots'); dots(d, id);
      b.append(c, tag('span', 'nm', name(id)), d); if (waiting(tales).includes(id)) b.append(tag('i', 'new')); b.addEventListener('click', () => { hush(); who = id; fill(); }); return b; }));
    { const list = $('.cw-list'), on = list.querySelector('.cw-it.on'); if (on && list.clientHeight) list.scrollTop = Math.max(0, on.offsetTop - list.offsetTop + on.offsetHeight - list.clientHeight + 4); }   // on a low screen the list rolls: who is shown stays in sight
    const n = levelOf(tales, who), all = CREW_STORIES[who].length, side = $('.cw-side'); side.dataset.on = telling ? 'tell' : 'list'; side.querySelector('canvas').dataset.who = who;
    $('.cw-who .nm').textContent = name(who); $('.cw-who .nm').style.color = CAST[who].tint; $('.lv').textContent = telling ? title(who, telling.n) : n ? txt('Friend level {n} of {all}', { n, all }) : txt('Has not told you anything yet'); dots($('.cw-who .cw-dots'), who);
    $('.cw-chapters').hidden = !!telling; $('.cw-lines').hidden = $('.cw-keys').hidden = !telling;
    $('.cw-chapters').replaceChildren(...CREW_STORIES[who].map((c, i) => {
      const told = i < n, now = !told && i < (tales.called[who] ?? 0), r = tag(told || now ? 'button' : 'div', `cw-ch${told ? ' on' : now ? ' now' : ''}`); if (told || now) { r.type = 'button'; r.addEventListener('click', () => api.tell(who, i + 1)); }
      r.append(tag('i', 'no', String(i + 1)), tag('span', 'nm', told ? txt(c.title) : now ? txt('Wants to talk to you') : txt('Not told yet')));
      if (told || now) r.append(tag('span', 'do', told ? txt('Listen again') : txt('Talk'))); return r; }));
    draw();
  }

  // ---------- a chapter ----------
  function hush() { turn++; view.clearTimeout(timer); said?.stop?.(); said = null; telling = null; }
  function say() {
    const { n } = telling, lines = CREW_STORIES[who][n - 1].lines, i = telling.i, mine = ++turn, from = performance.now();
    view.clearTimeout(timer); said?.stop?.(); said = null; telling.since = from; telling.wait = READ_MS(lines[i]);
    const p = tag('p', '', txt(lines[i])), log = $('.cw-lines'); for (const x of log.children) x.classList.add('old'); log.append(p); log.scrollTop = log.scrollHeight;
    $('.cw-next').textContent = i < lines.length - 1 ? txt('Next') : txt('Done');
    if (i === lines.length - 1) { talkedTo(tales, who, n, today()); keep(); dots($('.cw-who .cw-dots'), who); if (online()) ask(tales, false); onTalked(); }
    // the next line comes by itself: when the voice is through, else after time to read; the last one stays
    const on = () => { if (mine !== turn) return; if (said ? !said.done() : performance.now() - from < telling.wait) { timer = view.setTimeout(on, 100); return; } if (i < lines.length - 1) timer = view.setTimeout(() => mine === turn && api.next(), GAP_MS); };
    Promise.resolve(voice()?.play(who, lines[i])).then((l) => { if (mine !== turn) { l?.stop(); return; } said = l ?? null; }).catch(() => {}).then(on);
  }
  $('.cw-next').addEventListener('click', () => api.next()); $('.cw-lines').addEventListener('click', () => { if (telling && telling.i < CREW_STORIES[who][telling.n - 1].lines.length - 1) api.next(); });
  $('.cw-back').addEventListener('click', () => { hush(); fill(); });
  $('.cw-close').addEventListener('click', () => api.close());
  el.addEventListener('click', (e) => { if (e.target === el) api.close(); });
  view.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) api.close(); });
  view.addEventListener('resize', () => draw());

  // the portraits in dots: still, only who speaks moves
  function face(c, id, talk = 0, level = null) { const w = c.clientWidth, d = Math.min(2, view.devicePixelRatio || 1); if (!w) return; const h = w * PH / PW; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); drawPortrait(g, id, 0, 0, w, performance.now() / 1000, talk, level); }
  function draw() { if (offer) { face(card.querySelector('.tc-ai'), AI); face(card.querySelector('.tc-who'), offer); } if (open) for (const c of el.querySelectorAll('canvas')) if (c.dataset.who) face(c, c.dataset.who); }
  function frame() { raf = 0; if (!open || !telling) return; const talks = said ? !said.done() : performance.now() - telling.since < Math.min(telling.wait, 2600); face($('.cw-who canvas'), who, talks ? 1 : 0, said && talks ? said.level() : null); raf = view.requestAnimationFrame(frame); }

  const api = {
    tick() {
      if (!ready() || telling) return; const key = `${today()} ${online() ? 'on' : 'off'}`; if (key === asked) return; asked = key;
      if (online()) ask(tales, true); else contact();
    },
    take(m) { if (!m.kept) { contact(); return; } const before = waiting(tales); tales = mergeTales(cleanTales(m.tales), tales); arrive(CREW_STORIES[m.fresh] ? m.fresh : null, before); },
    forget() { tales = cleanTales(null); asked = ''; shut(); try { store.removeItem(TALES_KEY); } catch { /* private mode */ } onChange(); },
    open(id = waiting(tales)[0] ?? who) { if (CREW_STORIES[id]) who = id; hush(); shut(); open = true; el.hidden = false; fill(); },
    close() { hush(); open = false; el.hidden = true; },
    tell(id, n) { if (!(n >= 1 && n <= (tales.called[id] ?? 0))) return; hush(); who = id; telling = { n, i: 0 }; $('.cw-lines').replaceChildren(); fill(); say(); if (!raf) frame(); },
    talk(id) { if (!waiting(tales).includes(id)) return; api.open(id); api.tell(id, levelOf(tales, id) + 1); },
    next() { if (!telling) return; if (telling.i < CREW_STORIES[who][telling.n - 1].lines.length - 1) { telling.i++; say(); } else { hush(); fill(); } },
    get tales() { return tales; }, get news() { return waiting(tales); }, get isOpen() { return open; }, get telling() { return telling && { who, n: telling.n, i: telling.i }; }, get offer() { return offer; }, get call() { return offer && call; }, get speaking() { return !!spoken; }, el, card,
  };
  return api;
}
