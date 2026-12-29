// Which language the game speaks (docs/lms/languages.md): the player's own choice, else the phone's, else English. A plain script in the
// page's head, after its style sheets: the language's texts are there before any other file of the game runs. ?lang=de tries one without keeping it.
// Test pages and our films stay in English unless they ask for one.
(() => {
  const NAMES = { en: 'English', de: 'Deutsch', fr: 'Français', pl: 'Polski', ru: 'Русский', ko: '한국어', vi: 'Tiếng Việt' }, KEY = 'lms.language';
  const own = Object.keys(NAMES), known = (l) => { const s = String(l ?? '').toLowerCase().split(/[-_]/)[0]; return own.includes(s) ? s : null; };
  const q = new URLSearchParams(location.search), asked = known(q.get('lang'));
  let kept = null, test = q.has('test') || !!window.__clock;
  try { kept = known(localStorage.getItem(KEY)); } catch { /* private mode: the phone's language */ }
  try { test ||= /\/tests\//.test(parent.location.pathname) || /\/tests\//.test(location.pathname); } catch { /* inside a page of somebody else */ }
  const phone = (navigator.languages?.length ? navigator.languages : [navigator.language]).map(known).find(Boolean) ?? 'en';   // the first of the phone's languages we have
  const id = asked ?? (test ? 'en' : kept ?? phone);
  window.POINTELLA_LANGUAGE = { id, names: NAMES, choose(l) { try { localStorage.setItem(KEY, l); } catch { /* it holds until the page closes */ } } };
  document.documentElement.lang = id;
  if (id === 'en') return;
  const src = document.currentScript.src, at = src.indexOf('pick.js');
  const letters = { pl: 'latin', vi: 'latin', ru: 'ru', ko: 'ko' }[id];   // the letters the brand's two fonts do not have
  if (letters) document.write(`<link rel="stylesheet" href="${src.slice(0, at)}letters-${letters}.css${src.slice(at + 7)}">`);
  document.write(`<script src="${src.slice(0, at)}${id}.js${src.slice(at + 7)}"><\/script>`);   // with the build's ?v= of this file (docs/fresh-files.md)
})();
