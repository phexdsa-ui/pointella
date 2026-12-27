// Last Man Standing: signing in with Google (docs/lms/google.md). One Google account opens one player, and a player
// has one. Nothing of Node's in here: main.js passes in how Google's answer is checked (google-token.js).
//
//   const signs = createSignIn({ people, client, verify, tell, now })
//     verify(credential, nonce)   Google's number for the person ('sub'), null: not a good answer; throws: can't be checked now
//     tell(token, message)        to that player's game, if it is connected
//   signs.state(token)            for 'me': { linked, waiting } (waiting: the page has a number to type)
//   signs.act(token, m)           the game asks. m.do:
//     start { ticket }            the game made a ticket and opens games/lms-signin.html#<ticket> in the browser
//     code { code }               the number that page shows: connects this player, or { found, saved } when the Google
//                                 account already plays as somebody else
//                                 account already plays as somebody else, or { found: null } when this player has another account
//                                 and nobody plays with this one (switching players)
//     take                        then: { token }, this phone plays as that person, or as a new one with that account
//     off                         disconnect
//   signs.page(m, say)            the sign-in page asks: { ticket }, then { ticket, credential }
//
// Why the number: a link to the page can be sent to anybody. Without it, whoever sent the link would get the player of
// whoever signed in there. The number only shows where the person signed in, so only they can finish it.

// Google's id for our sign-in: no secret, it is in every page that has the button. Empty: switched off
export const GOOGLE_CLIENT = '340198948828-ajtv3fjea51qql9tmhv3vgafbfblf50l.apps.googleusercontent.com';

export const SIGN = { ms: 10 * 60000, codes: 5, checks: 5, most: 2000 };
const OVER = 'This sign-in is over. Go back to the game and tap Google again';

const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
function digits() { let v; do v = crypto.getRandomValues(new Uint32Array(1))[0]; while (v >= 4294000000); return String(v % 1000000).padStart(6, '0'); }

export function createSignIn({ people, client, verify, tell = () => {}, now = () => Date.now() }) {
  const tickets = new Map(), mine = new Map();   // ticket -> { token, nonce, till, checks, tries, sub, code, right }; token -> its ticket
  const drop = (id) => { const t = tickets.get(id); if (!t) return; tickets.delete(id); if (mine.get(t.token) === id) mine.delete(t.token); };
  const live = (id) => { const t = tickets.get(id); if (t && t.till <= now()) { drop(id); return null; } return t ?? null; };
  const sweep = () => { for (const [id, t] of tickets) if (t.till <= now()) drop(id); };

  // the number was right: whose Google account is it?
  function settle(token, t) {
    const owner = people.byGoogle(t.sub);
    if (owner && owner !== token) { const p = people.of(token), c = people.card(owner); t.right = true; return { found: { name: c.name, no: c.no }, saved: !!(p?.code || p?.google) }; }
    const has = people.of(token)?.google;
    if (!owner && has && has !== t.sub) { t.right = t.neu = true; return { found: null, saved: true }; }
    const r = people.bind(token, t.sub);
    drop(mine.get(token));
    return r.ok ? {} : { why: r.why };
  }

  return {
    state(token) { const t = live(mine.get(token)); return { linked: !!people.of(token)?.google, waiting: !!t?.code && !t.right }; },
    act(token, m) {
      if (m.do === 'start') {
        if (typeof m.ticket !== 'string' || !/^[0-9a-f]{32}$/.test(m.ticket) || tickets.has(m.ticket)) return { why: 'Try again' };
        sweep(); drop(mine.get(token));
        if (tickets.size >= SIGN.most) return { why: 'Too many people sign in right now: try again in a few minutes' };
        people.touch(token);
        tickets.set(m.ticket, { token, nonce: hex(16), till: now() + SIGN.ms, checks: 0, tries: 0, sub: null, code: null, right: false });
        mine.set(token, m.ticket);
        return {};
      }
      if (m.do === 'off') { people.unbind(token); return {}; }
      const id = mine.get(token), t = live(id);
      if (!t?.code) return { why: OVER };
      if (m.do === 'take') {
        let owner = t.right && people.byGoogle(t.sub);
        if (!owner && t.neu) { owner = hex(16); people.bind(owner, t.sub); }   // a new player, with this account from the start
        if (!owner) return { why: OVER };
        drop(id); return { token: owner };
      }
      if (m.do !== 'code') return { why: '?' };
      if (String(m.code ?? '').replace(/\D/g, '') === t.code) return settle(token, t);
      if (++t.tries >= SIGN.codes) { drop(id); return { why: 'That number was wrong too often. Tap Google again' }; }
      return { why: 'That number is not right' };
    },
    async page(m, say) {
      const no = (why) => say({ t: 'signin', why });
      const t = typeof m.ticket === 'string' ? live(m.ticket) : null;
      if (!t || t.sub || !people.of(t.token)) { no(OVER); return; }
      if (m.credential === undefined) { const c = people.card(t.token); say({ t: 'signin', name: c.name, no: c.no, nonce: t.nonce, client }); return; }
      if (typeof m.credential !== 'string' || t.checks >= SIGN.checks) { no(OVER); return; }
      t.checks++;
      let sub = null;
      try { sub = await verify(m.credential, t.nonce); } catch { no('Google can\'t be asked right now: try again in a minute'); return; }
      if (live(m.ticket) !== t || t.sub) { no(OVER); return; }   // while Google was asked: another answer came, or the time ran out
      if (!sub) { no('Google did not confirm that: go back to the game and try again'); return; }
      t.sub = sub; t.code = digits();
      say({ t: 'signin', code: t.code });
      tell(t.token, { t: 'google', waiting: true });
    },
  };
}
