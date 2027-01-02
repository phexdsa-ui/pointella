// The file every studio tool saves (docs/studio.md): the galaxy, a star system, a station's interior, a ship, a character and its face, a scene, a battle, camera samples, a film. No DOM, so Node reads it too.
//
//   { kind: 'pointella-interior', form: 1, id: 'home', title: 'Home', story: '…', base: {…}, interior: {…} }
//     kind    what it is; form: the version of this format; id: a slug that never changes, other files point to it
//     story   what people wrote about it; base: what it grew from, each tool its own (a seed, the galaxy a system is in)
//     the content is under the tool's own name. A change in it can say by: 'person' or 'ai'
//
//   wrap('interior', content, { id, title, story, base }, was)   the file; was: the file it was opened from, whose other keys are kept
//   open(text, 'interior')   { file, content } or { error }: a line to show. The text of a file, or the object
//   write(file)              its text
//   slug('My ship')          'my-ship'
//   finding(how, what, at)   what a tool's check() returns a list of: how 'wrong' (can't be used so) or 'look' (someone should look),
//                            what: a sentence, at: where, as the tool can show it
export const FORM = 1, TOOLS = ['galaxy', 'system', 'interior', 'ship', 'character', 'scene', 'face', 'battle', 'shots', 'film'];

const line = (x, most) => (typeof x === 'string' ? x.replace(/<[^>]*>|[<>]/g, '').trim().slice(0, most) : '');
export const slug = (x) => String(x ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'untitled';
export const finding = (how, what, at = null) => ({ how: how === 'wrong' ? 'wrong' : 'look', what, at });

export function wrap(tool, content, { id, title, story, base } = {}, was = {}) {
  if (!TOOLS.includes(tool)) throw new Error(`No such tool: ${tool}`);
  const name = line(title ?? was.title, 60) || 'Untitled', words = line(story ?? was.story, 4000), from = base ?? was.base;
  const head = { kind: `pointella-${tool}`, form: FORM, id: slug(id ?? was.id ?? name), title: name, ...(words ? { story: words } : {}), ...(from ? { base: from } : {}) };
  const other = Object.fromEntries(Object.entries(was).filter(([k]) => !(k in head) && k !== tool && k !== 'story' && k !== 'base'));
  return { ...head, ...other, [tool]: content };
}

export function open(text, tool) {
  let f = text;
  if (typeof text === 'string') try { f = JSON.parse(text); } catch { return { error: 'This is not a studio file' }; }
  if (!f || typeof f !== 'object' || Array.isArray(f)) return { error: 'This is not a studio file' };
  const is = TOOLS.find((t) => f.kind === `pointella-${t}`);
  if (!is) return { error: 'This is not a studio file' };
  if (tool && is !== tool) return { error: `This file is for the ${is} tool` };
  if (!(f.form >= 1)) return { error: 'This file does not say its version' };
  if (f.form > FORM) return { error: 'This file is from a newer version. Reload the page' };
  if (!f[is] || typeof f[is] !== 'object') return { error: 'There is nothing in this file' };
  return { file: wrap(is, f[is], {}, f), content: f[is] };
}

export const write = (file) => `${JSON.stringify(file, null, 1)}\n`;
