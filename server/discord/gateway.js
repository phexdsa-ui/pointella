// The open line to Discord: tells us when we join a server and when someone taps
// a button. Node's own WebSocket, no library.
const FATAL = { 4004: 'the token is wrong', 4010: 'invalid shard', 4011: 'sharding needed', 4012: 'old API version', 4013: 'invalid intents', 4014: 'intents not allowed' };
const GUILDS = 1;

export function createGateway({ token, url, onEvent, onFatal, log = () => {}, backoff = 5000 }) {
  let ws, beat, stable, retry, seq = null, session = null, acked = true, stopped = false, delay = backoff;
  const send = (op, d) => ws.readyState === 1 && ws.send(JSON.stringify({ op, d }));

  function open() {
    const me = (ws = new WebSocket(`${session?.url || url}/?v=10&encoding=json`));
    let over = false;
    // A dead line may never send its close event, so whoever notices first ends it here.
    const end = (code) => {
      if (over) return;
      over = true;
      clearInterval(beat); clearTimeout(stable);
      try { me.close(4000); } catch { /* it is closed */ }
      if (stopped) return;
      if (FATAL[code]) return onFatal(FATAL[code]);
      if (code === 4007 || code === 4009) session = null;
      log(`line closed (${code}), again in ${Math.round(delay / 1000)} s`);
      retry = setTimeout(open, delay);
      // Discord allows 1000 new sessions a day, so a line that keeps failing waits longer and longer
      delay = Math.min(delay * 2, 300000);
    };
    me.onclose = (e) => end(e.code);
    me.onerror = () => {};
    me.onmessage = (e) => {
      if (over) return;
      const m = JSON.parse(e.data);
      if (m.s != null) seq = m.s;
      if (m.op === 10) {
        acked = true;
        const pulse = () => { if (!acked) return end(0); acked = false; send(1, seq); };
        beat = setInterval(pulse, m.d.heartbeat_interval);
        if (session) send(6, { token, session_id: session.id, seq });
        else seq = null, send(2, { token, intents: GUILDS, properties: { os: 'linux', browser: 'pointella', device: 'pointella' } });
      } else if (m.op === 11) acked = true;
      else if (m.op === 1) send(1, seq);
      else if (m.op === 7) end(0);
      else if (m.op === 9) { if (!m.d) session = null; end(0); }
      else if (m.op === 0) {
        if (m.t === 'READY') session = { id: m.d.session_id, url: m.d.resume_gateway_url };
        if (m.t === 'READY' || m.t === 'RESUMED') stable = setTimeout(() => { delay = backoff; }, 600000);
        onEvent(m.t, m.d);
      }
    };
  }
  open();
  return { stop() { stopped = true; clearTimeout(retry); clearInterval(beat); clearTimeout(stable); ws.close(1000); } };
}
