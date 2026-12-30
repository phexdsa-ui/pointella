// Last Man Standing: the group chats on the People page's Mail tab (docs/lms/mail.md, "Groups"; people-view.js opens it).
// Phex: "one button to open group chat which opens a chat in the mail function".
//
//   const groups = createGroupList({ page, form, ask, say, twice, key, text, pills, ago, friends, colorOf, onPerson, show, onList, dress, doc })
//     page, form            the elements of one group's chat, and of making or changing one
//     ask(m)                a message to the server, { t: 'groups', do, ... }; show('group' | 'group-form' | 'mail') turns the page
//     onList()              the list changed: draw it again
//   groups.take(m)          the server's 'groups': { list, wing, done, g, said }
//   groups.got(m)           its 'group': { g, group }; groups.line(m) its 'groupline': { g, line }: the group's name when you should hear of it, else null
//   groups.rows()           the list as buttons; groups.open(g); groups.make(); groups.start(): from the chat: the list, or a new one
//   groups.unread, groups.at (the group shown, or null), groups.left() the page turned away, groups.clear() somebody else plays now
// Names and texts come from people: they only ever go in as text.

import { t as txt } from '../../ui/text.js';
const PEOPLE = 50;

export function createGroupList({ page, form, ask, say, twice, key, text, pills, ago, friends, colorOf, onPerson, show, onList, dress = () => {}, doc = document }) {
  let list = null, wing = [], at = null, group = null, picked = new Set(), editing = null, wanted = false;   // list: null until the server said; group: the open one whole; editing: the group being changed, null: a new one; wanted: start() waits for the list
  const el = (tag, cls, ...kids) => { const n = doc.createElement(tag); n.className = cls; n.append(...kids); return n; };
  const tile = (name, team) => { const n = el('span', 'pt-mood'); n.dataset.ini = [...name][0]?.toUpperCase() ?? ''; n.style.color = colorOf(team) || 'var(--dot-soft)'; return n; };

  // ---------- one group's chat ----------
  const title = el('b', 'gl-name'), count = el('span', 'gl-no'), lines = el('div', 'lines gl-lines'), input = doc.createElement('input'), write = doc.createElement('form');
  const back = key('back', txt('Back'), txt('Back to the mail'), () => show('mail'), 'gl-back'), setup = key('setup', txt('Settings'), txt('Name, people, leave'), () => edit(group));
  input.maxLength = 300; input.placeholder = txt('To the group'); input.setAttribute('aria-label', txt('To the group')); input.autocomplete = 'off'; input.enterKeyHint = 'send';
  const send = key('say', txt('Send'), txt('Send'), () => {}, 'main'); send.type = 'submit'; write.className = 'gl-write'; write.append(input, send);
  page.append(el('div', 'gl-head', back, title, count, setup), lines, write);
  write.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value.trim(); if (t && ask({ t: 'groups', do: 'say', g: at, text: t }) !== false) { input.value = ''; say(''); } });
  const low = () => lines.scrollHeight - lines.scrollTop - lines.clientHeight < 30, down = () => { lines.scrollTop = lines.scrollHeight; };
  function row(x) {
    const name = el(x.who && !x.me ? 'button' : 'b', 'who', x.me ? txt('You') : x.name), said = text('span', 'tx', x.text);
    if (x.who && !x.me) { name.type = 'button'; name.title = txt('{name}: friend, block, report', { name: x.name }); name.addEventListener('click', () => onPerson(x.who, x.name)); }
    pills(said); if (!x.me) dress(said, x.text, pills, () => { if (stay) down(); });
    const when = text('i', '', ago((Date.now() - x.at) / 1000)); when.dataset.at = x.at;
    return el('div', x.me ? 'msg mine' : 'msg', when, tile(x.name, x.team), el('span', '', name, said));
  }
  let stay = true; lines.addEventListener('scroll', () => { if (lines.clientHeight) stay = low(); });   // at the newest line: a translated one that needs more room keeps it there
  function draw() {
    if (!group) { title.textContent = list?.find((g) => g.id === at)?.name ?? ''; count.textContent = ''; lines.replaceChildren(text('p', 'pp-about', txt('Looking…'))); return; }
    title.textContent = group.name; count.textContent = `${group.people.length} ${group.people.length === 1 ? 'person' : 'people'}`;
    lines.replaceChildren(...(group.lines.length ? group.lines.map(row) : [text('p', 'pp-about', txt('Nothing said yet.'))])); down();
  }
  // a phone's keyboard lies over the page: the page ends above it
  const root = page.closest('#people'), v = doc.defaultView?.visualViewport;
  const lift = () => { const under = v && doc.activeElement === input ? doc.defaultView.innerHeight - v.height - v.offsetTop : 0, end = low(); if (root) root.style.bottom = under > 1 ? `${Math.round(under)}px` : ''; if (end) down(); };
  for (const e of ['focus', 'blur']) input.addEventListener(e, lift);
  v?.addEventListener('resize', lift);

  // ---------- a new group, or another name and other people ----------
  function drawForm() {
    const g = editing, head = !g || g.head, inside = new Map((g?.people ?? []).filter((p) => !p.me).map((p) => [p.id, p]));
    const near = [...friends().map((p) => [p.id, p]), ...wing.map((p) => [p.id, p])], fr = new Set(friends().map((p) => p.id));
    const parts = [[txt('Friends'), friends()], [txt('Your Wing'), wing.filter((p) => !fr.has(p.id))], [txt('Also in it'), [...inside.values()].filter((p) => !near.some(([id]) => id === p.id))]].filter(([, l]) => l.length);
    const name = form.querySelector('input')?.value ?? g?.name ?? '';
    const field = doc.createElement('input'); field.maxLength = 24; field.value = name; field.placeholder = txt('Name of the group'); field.setAttribute('aria-label', txt('Name of the group')); field.autocomplete = 'off'; field.enterKeyHint = 'done';
    const n = el('span', 'gl-no'), number = () => { n.textContent = txt('{n} of {n2}', { n: picked.size + 1, n2: PEOPLE }); };
    const who = (p) => {
      const b = el('button', 'gl-pick', tile(p.name, p.team), text('b', '', p.name), text('span', 'gl-no', `#${p.no}`)), on = () => { b.classList.toggle('on', picked.has(p.id)); b.setAttribute('aria-pressed', String(picked.has(p.id))); };
      b.type = 'button'; b.dataset.who = p.id; on();
      b.addEventListener('click', () => { if (picked.has(p.id)) picked.delete(p.id); else if (picked.size + 1 >= PEOPLE) { say(txt('At most {n} people in a group', { n: PEOPLE })); return; } else picked.add(p.id); on(); number(); });
      return b;
    };
    number();
    const top = head ? [el('div', 'gl-head', text('b', 'gl-name', g ? txt('Change the group') : txt('New group')), n), field] : [el('div', 'gl-head', text('b', 'gl-name', g.name), text('span', 'gl-no', txt('{n} people', { n: g.people.length })))];
    const body = head
      ? (parts.length ? parts.flatMap(([t, l]) => [text('h3', '', t), el('div', 'gl-picks', ...l.map(who))]) : [text('p', 'pp-about', txt('You can ask in friends and people of your Wing. Find friends on the Friends tab first.'))])
      : [el('div', 'gl-picks', ...g.people.map((p) => { const b = el('button', 'gl-pick', tile(p.name, p.team), text('b', '', p.me ? txt('You') : p.name), text('span', 'gl-no', `#${p.no}`)); b.type = 'button'; if (!p.me) b.addEventListener('click', () => onPerson(p.id, p.name)); return b; }))];
    const keys = el('div', 'pp-keys', key('back', txt('Back'), txt('Back'), () => show(g ? 'group' : 'mail')));
    if (g) keys.append(key('takedown', txt('Leave'), txt('Leave this group'), () => twice(`leave ${g.id}`, txt('Tap again to leave the group'), () => { at = null; group = null; show('mail'); ask({ t: 'groups', do: 'leave', g: g.id }); }), 'danger'));
    if (head) keys.append(key('ok', g ? txt('Save') : txt('Make the group'), g ? txt('Save the name and the people') : txt('Make the group'), () => {
      if (!field.value.trim()) { say(txt('Give the group a name')); return; }
      if (!g && !picked.size) { say(txt('Tick someone first')); return; }
      say(''); ask({ t: 'groups', ...(g ? { do: 'set', g: g.id } : { do: 'make' }), name: field.value.trim(), who: [...picked] });
    }, 'main'));
    form.replaceChildren(...top, el('div', 'gl-body', ...body), keys);
  }
  function edit(g) { if (g === undefined || (g === null && at !== null)) return; editing = g; picked = new Set((g?.people ?? []).filter((p) => !p.me).map((p) => p.id)); form.replaceChildren(); drawForm(); show('group-form'); }

  const api = {
    get unread() { return (list ?? []).reduce((s, g) => s + g.unread, 0); },
    get at() { return at; },
    get empty() { return !list?.length; },
    rows: () => (list ?? []).map((g) => {
      const i = el('i', 'ti'), b = el('button', `pp-who pp-item${g.unread ? ' new' : ''}${g.id === at ? ' on' : ''}`, i, text('b', '', g.name), text('small', '', g.last ? ago((Date.now() - g.last.at) / 1000) : txt('{n} people', { n: g.n })));
      i.dataset.ic = 'people'; b.type = 'button'; b.dataset.g = g.id; if (g.unread) b.append(text('span', 'gl-n', String(Math.min(99, g.unread))));
      b.append(text('span', 'pp-first', g.last ? `${g.last.name}: ${g.last.text}` : txt('Nothing said yet'))); b.addEventListener('click', () => api.open(g.id)); return b;
    }),
    open(g) { at = g; group = null; input.value = ''; draw(); show('group'); onList(); ask({ t: 'groups', do: 'open', g }); },
    make() { at = null; group = null; edit(null); ask({ t: 'groups' }); },
    start() { if (list) { if (!list.length) api.make(); } else wanted = true; },
    take(m) {
      if (m.kept === false) return;
      list = m.list ?? list; wing = m.wing ?? wing; onList();
      if (at !== null && !list.some((g) => g.id === at)) { const here = !page.hidden || (!form.hidden && editing); at = null; group = null; if (here) { show('mail'); say(txt('You are not in that group any more')); } }
      if (wanted) { wanted = false; api.start(); }
      if ((m.done === 'make' || m.done === 'set') && !form.hidden) { at = m.g; group = null; draw(); show('group'); onList(); }
      else if (!form.hidden && !editing) drawForm();   // your Wing came in
      if (m.said) say(m.said);
    },
    got(m) { if (m.g !== at) return; group = m.group; if (group) draw(); },
    line(m) {
      const g = list?.find((x) => x.id === m.g), x = m.line, seen = m.g === at && !page.hidden && !root?.hidden, first = !!g && !g.unread;
      if (g) { g.last = { name: x.me ? txt('You') : x.name, text: x.text, at: x.at }; if (!x.me && !seen) g.unread++; list = [g, ...list.filter((y) => y !== g)]; onList(); }
      if (m.g === at && group) { const end = low() || x.me; if (!group.lines.length) lines.replaceChildren(); group.lines.push(x); lines.append(row(x)); if (end) down(); }
      if (seen && !x.me) ask({ t: 'groups', do: 'seen', g: m.g });
      return !x.me && !seen && first ? g.name : null;
    },
    left() { at = null; group = null; input.value = ''; },
    tick() { for (const i of lines.querySelectorAll('i[data-at]')) i.textContent = ago((Date.now() - Number(i.dataset.at)) / 1000); },
    clear() { list = null; wing = []; at = null; group = null; wanted = false; },
  };
  return api;
}
