// Last Man Standing: letters between you and another player, in one chain under their name (docs/lms/mail.md, "One chain a player";
// people-view.js opens it, server/lms/chains.js keeps it). Phex: "it needs to be in one chain under the players name".
//
//   const chains = createChainList({ page, ask, say, twice, key, text, pills, ago, colorOf, onPerson, show, onList, dress, doc })   as group-list.js
//   chains.take(m)          the server's 'chains': { list, who, got }: a letter came into the chain of who
//   chains.got(m)           its 'chain': { who, chain, before }
//   chains.rows()           the list as buttons, each with data-at; chains.open(who, name); chains.at, chains.unread, chains.left(), chains.clear(), chains.tick()
// Names and texts come from people: they only ever go in as text.
import { t as txt } from '../../ui/text.js';

export function createChainList({ page, ask, say, twice, key, text, pills, ago, colorOf, onPerson, show, onList, dress = () => {}, doc = document }) {
  let list = [], at = null, name = '', chain = null;
  const el = (tag, cls, ...kids) => { const n = doc.createElement(tag); n.className = cls; n.append(...kids); return n; };
  const tile = (who, team) => { const n = el('span', 'pt-mood'); n.dataset.ini = [...who][0]?.toUpperCase() ?? ''; n.style.color = colorOf(team) || 'var(--dot-soft)'; return n; };
  const title = el('b', 'gl-name'), lines = el('div', 'lines gl-lines'), input = doc.createElement('textarea'), write = doc.createElement('form');
  const who = key('friend', txt('Player'), txt('Friend, block, report'), () => onPerson(at, name)), del = key('takedown', txt('Delete'), txt('Delete your copy of these letters'), () => twice(`chain ${at}`, txt('Tap again: your copy of all these letters goes, theirs stays'), () => { const was = at; at = null; chain = null; show('mail'); ask({ t: 'chains', do: 'del', who: was }); }), 'danger');
  input.maxLength = 500; input.rows = 1; input.setAttribute('aria-label', txt('Your message')); input.placeholder = txt('Your message');
  const send = key('say', txt('Send'), txt('Send'), () => {}, 'main'); send.type = 'submit'; write.className = 'gl-write'; write.append(input, send);
  page.append(el('div', 'gl-head', key('back', txt('Back'), txt('Back to the mail'), () => show('mail'), 'gl-back'), title, who, del), lines, write);
  write.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value.trim(); if (t && at) ask({ t: 'mail', do: 'send', who: at, text: t }); });
  const low = () => lines.scrollHeight - lines.scrollTop - lines.clientHeight < 30, down = () => { lines.scrollTop = lines.scrollHeight; };
  let stay = true; lines.addEventListener('scroll', () => { if (lines.clientHeight) stay = low(); });
  const older = key('time', txt('Older letters'), txt('Older letters'), () => ask({ t: 'chains', do: 'open', who: at, before: chain.lines[0].n }), 'cl-older');
  function row(x) {
    const said = text('span', 'tx', x.text), when = text('i', '', ago((Date.now() - x.at) / 1000)); when.dataset.at = x.at;
    pills(said); if (!x.me) dress(said, x.text, pills, () => { if (stay) down(); });
    if (x.re) said.prepend(text('small', 'cl-re', x.re));
    return el('div', x.me ? 'msg mine' : 'msg', when, tile(x.me ? '' : chain.name, chain.team), el('span', '', text('b', 'who', x.me ? txt('You') : chain.name), said));
  }
  function draw() {
    title.textContent = chain?.left ? txt('Someone who left') : chain?.name ?? name; title.style.color = colorOf(chain?.team ?? null) || '';
    write.hidden = who.hidden = !!chain?.left;
    lines.replaceChildren(...(chain === null ? [text('p', 'pp-about', txt('Looking…'))] : chain.lines.length ? [...(chain.more ? [older] : []), ...chain.lines.map(row)] : [text('p', 'pp-about', txt('Nothing said yet.'))]));
  }
  const root = page.closest('#people'), v = doc.defaultView?.visualViewport;   // a phone's keyboard lies over the page: it ends above it
  const lift = () => { const under = v && doc.activeElement === input ? doc.defaultView.innerHeight - v.height - v.offsetTop : 0, end = low(); if (root) root.style.bottom = under > 1 ? `${Math.round(under)}px` : ''; if (end) down(); };
  for (const e of ['focus', 'blur']) input.addEventListener(e, lift);
  v?.addEventListener('resize', lift);

  const api = {
    get unread() { return list.reduce((s, c) => s + c.unread, 0); },
    get at() { return at; },
    rows: () => list.map((c) => {
      const b = el('button', `pp-who pp-item${c.unread ? ' new' : ''}${c.who === at ? ' on' : ''}`, tile(c.left ? '?' : c.name, c.team), text('b', '', c.left ? txt('Someone who left') : c.name), text('small', '', ago((Date.now() - c.last.at) / 1000)));
      b.type = 'button'; b.dataset.who = c.who; b.dataset.at = c.last.at; if (c.unread) b.append(text('span', 'gl-n', String(Math.min(99, c.unread))));
      b.append(text('span', 'pp-first', c.last.me ? txt('You: {text}', { text: c.last.text.replace(/\s+/g, ' ') }) : c.last.text.replace(/\s+/g, ' '))); b.addEventListener('click', () => api.open(c.who, c.name)); return b;
    }),
    open(id, called = '') { if (at !== id) input.value = ''; at = id; name = called; chain = null; draw(); show('chain'); onList(); ask({ t: 'chains', do: 'open', who: id }); },
    take(m) {
      if (m.kept === false) return;
      list = m.list ?? list; onList();
      if (m.who === at && at !== null && m.who !== undefined && !page.hidden && !root?.hidden) ask({ t: 'chains', do: 'open', who: at });
    },
    got(m) {
      if (m.who !== at) return;
      if (m.before !== null && m.before !== undefined && chain && m.chain) { const was = lines.scrollHeight; chain = { ...m.chain, lines: [...m.chain.lines, ...chain.lines] }; draw(); lines.scrollTop += lines.scrollHeight - was; return; }
      chain = m.chain ?? { name, team: null, left: false, lines: [], more: false }; draw(); down();
    },
    sent(id) { if (id === at) { input.value = ''; say(''); } },
    left() { at = null; chain = null; },
    tick() { for (const i of lines.querySelectorAll('i[data-at]')) i.textContent = ago((Date.now() - Number(i.dataset.at)) / 1000); },
    clear() { list = []; at = null; chain = null; },
  };
  return api;
}
