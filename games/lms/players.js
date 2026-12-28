// The players this phone has played as on one server (docs/lms/google.md, "Switch player"), so that a tap switches between them.
// Each is kept with its key, in localStorage like the key in use: whoever holds the phone can play as any of them.
//
//   const players = createPlayers(host, storage)
//   players.note(who, token)      who = { id, name, no }: this key opens that player; the same player's older key is replaced
//   players.others(token)         [{ id, name, no }] all but the one in use, the last played first; never their keys
//   players.pick(id, token)       the key to play with next (token: the one in use, to come back to), null: not known
//   players.arrived(who, token)   at every welcome. null: fine; { token, name }: the picked key opens nothing any more (signed out from
//                                 another phone, or deleted): that player is taken off the list, go back to this one
//   players.forget(id), players.gone(token)
const MOST = 8;

export function createPlayers(host, storage) {
  const KEY = `lms.players.${host}`;
  const read = () => { try { const x = JSON.parse(storage.getItem(KEY)); return Array.isArray(x?.list) ? x : { list: [] }; } catch { return { list: [] }; } };
  const write = (x) => { try { storage.setItem(KEY, JSON.stringify(x)); } catch { /* full, or a private window: no list */ } };
  const api = {
    note(who, token) {
      if (!who?.id || !token) return;
      const x = read(), was = x.list[0];
      if (was?.id === who.id && was.token === token && was.name === who.name) return;
      x.list = [{ id: who.id, name: who.name, no: who.no, token }, ...x.list.filter((p) => p.id !== who.id && p.token !== token)].slice(0, MOST); write(x);
    },
    others: (token) => read().list.filter((p) => p.token !== token).map(({ id, name, no }) => ({ id, name, no })),
    pick(id, token) {
      const x = read(), p = x.list.find((q) => q.id === id); if (!p) return null;
      write({ ...x, want: id, back: token }); return p.token;
    },
    arrived(who, token) {
      const x = read(); if (!x.want) { api.note(who, token); return null; }
      const { want, back, list } = x;
      if (who?.id === want) { write({ list }); api.note(who, token); return null; }
      write({ list: list.filter((p) => p.id !== want) });
      return { token: back, name: list.find((p) => p.token === back)?.name ?? '' };
    },
    forget(id) { const x = read(); write({ ...x, list: x.list.filter((p) => p.id !== id) }); },
    gone(token) { const x = read(); write({ ...x, list: x.list.filter((p) => p.token !== token) }); },
  };
  return api;
}
