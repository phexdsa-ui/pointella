// Last Man Standing: your partner Wing, the one other Wing of your team you keep pinned (Phex: "a personal favorite partner wing should be
// selectable and be pinned at the top"; docs/lms/flags.md, "By Wing"). It is yours alone and kept on this phone.
//
//   const partner = createPartner(store, { wings })   store: localStorage or null; wings(): your team's Wings as the server lists them, [{ id, tag, name }]
//     partner.get()        { id, tag, name } or null: none picked, or that Wing is gone
//     partner.is(tag)      partner.toggle(tag)   picks that Wing instead of the one before, or none
import { TAG_KEPT } from './wings.js';
const KEY = 'lms.partner', HIDDEN = '????';   // HIDDEN: the tag of a Wing whose name was reported (wings.md): it could be any of them
export function createPartner(store, { wings = () => [] } = {}) {
  let p = null;
  try { const v = JSON.parse(store?.getItem(KEY) ?? 'null'); if (v && typeof v.tag === 'string') p = { id: Number.isInteger(v.id) ? v.id : null, tag: v.tag.slice(0, 4), name: typeof v.name === 'string' ? v.name.slice(0, 24) : '' }; } catch { /* nothing kept */ }
  const keep = () => { try { if (p) store?.setItem(KEY, JSON.stringify(p)); else store?.removeItem(KEY); } catch { /* full or private */ } };
  const api = {
    get() {
      if (!p) return null;
      const list = wings() ?? [], w = list.find((q) => (p.id != null ? q.id === p.id : q.tag === p.tag));
      if (!w) return list.length ? null : p;
      if (w.tag !== HIDDEN && (w.tag !== p.tag || w.name !== p.name || w.id !== p.id)) { p = { id: w.id, tag: w.tag, name: w.name }; keep(); }   // it changed its name
      return w.tag === HIDDEN ? null : p;
    },
    is: (tag) => !!tag && api.get()?.tag === tag,
    can: (tag) => !!tag && tag !== HIDDEN && !TAG_KEPT.has(tag),   // the Guard and the Fledglings are nobody's partner
    toggle(tag) {
      if (!api.can(tag)) return;
      if (api.is(tag)) p = null; else { const w = (wings() ?? []).find((q) => q.tag === tag); p = { id: w?.id ?? null, tag, name: w?.name ?? '' }; }
      keep();
    },
  };
  return api;
}
