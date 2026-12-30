// The app froze or crashed the last time (docs/app-updates.md, "When an app stops"): a panel over the start that offers Android's own
// record of it to be shared. Only in the app, once for each stop; nothing is sent by itself.
//   askLastStop({ app, doc })   the panel, or null when there is nothing to say
import { t as txt } from '../../ui/text.js';

export function askLastStop({ app = window.Android, doc = document } = {}) {
  let report = ''; try { report = app?.lastStop?.() ?? ''; } catch { /* an app from before it */ }
  if (!report) return null;
  const el = doc.createElement('div'), keys = doc.createElement('div'); el.id = 'lastStop'; el.className = 'pt-panel'; el.setAttribute('role', 'alertdialog');
  const line = (tag, text) => { const n = doc.createElement(tag); n.textContent = text; el.append(n); return n; };
  el.setAttribute('aria-label', line('h3', txt('The game stopped the last time')).textContent);
  line('p', txt('Your phone wrote down why. Share it and we can fix it. It says what the app was doing and what phone it is, nothing about you.'));
  keys.className = 'keys'; el.append(keys);
  const key = (cls, text, run) => { const b = doc.createElement('button'); b.type = 'button'; b.className = `pt-btn ${cls}`; b.textContent = text; b.addEventListener('click', run); keys.append(b); };
  const done = () => { app.lastStopSeen?.(); el.remove(); };
  key('no', txt('Not now'), done);
  key('primary', txt('Share'), () => { app.share?.('Last Man Standing', report); done(); });
  doc.body.append(el); return el;
}
