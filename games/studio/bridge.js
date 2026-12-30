// The studio's line to the program on the PC (tools/studio/start.mjs): the console's terminal, the open piece as a file, Claude's mock-ups.
// On the site and in an app there is none: bridge.on stays false and the page works without it.
//   connect({ onOut(bytes), onState('running'|'ended'), onPiece(text), onMocks([{ id, text }]), onLost() }) -> bridge or null
//     bridge.keys(text)   .size(cols, rows)   .start()   .now(text)   .piece(text) -> null, or what Claude wrote in the meantime   .away() mock-ups put away
const KEY = 'pointella.studio.key';
export async function connect(on) {
  let ask = (...a) => fetch(...a), key = new URLSearchParams(location.hash.slice(1)).get('key');
  try { if (key) { sessionStorage.setItem(KEY, key); history.replaceState(null, '', location.pathname + location.search); } else key = sessionStorage.getItem(KEY); } catch { /* no storage: until the page is loaded again */ }
  try { if (parent !== window && parent.fakeStudio) { ask = parent.fakeStudio; key = 'test'; } } catch { /* another site's frame */ } // tests/test-studio.html
  if (!key) return null;
  const post = (what, body = '') => ask(`/studio-api/${what}`, { method: 'POST', body, headers: { 'x-studio-key': key } }), bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  let typed = '', sending = null; const send = async () => { while (typed) { const t = typed; typed = ''; try { await post('keys', t); } catch { /* the stream says that the line is gone */ } } sending = null; }; // one after the other, so letters keep their order
  let r = null; try { r = await ask('/studio-api/stream', { headers: { 'x-studio-key': key } }); } catch { return null; } if (!r.ok || !r.body) return null;
  (async () => {
    const reader = r.body.getReader(), text = new TextDecoder(); let line = '';
    try { for (;;) { const { done, value } = await reader.read(); if (done) break; line += text.decode(value, { stream: true }); const all = line.split('\n'); line = all.pop(); for (const l of all) { if (!l) continue; const m = JSON.parse(l); if (m.out) on.onOut(bytes(m.out)); if (m.state) on.onState(m.state); if (m.piece) on.onPiece(m.piece); if (m.mocks) on.onMocks(m.mocks); } } } catch { /* the program was closed */ }
    on.onLost();
  })();
  return { keys(t) { typed += t; sending ??= send(); }, size: (cols, rows) => post('size', JSON.stringify({ cols, rows })).catch(() => {}), start: () => post('start').catch(() => {}), now: (t) => post('now', t).catch(() => {}), away: () => post('mocks-away').catch(() => {}),
    async piece(t) { try { const a = await post('piece', t); return a.status === 409 ? (await a.json()).piece : null; } catch { return null; } } };
}
