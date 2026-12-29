// A tool's desk (docs/studio.md, "The desk"): taking back, keeping on the device, files in and out, copying. The same for every studio tool;
// what a file holds is each tool's own (src/studio/file.js).
//
//   createUndos(60)            the steps to take back: a list that forgets its oldest. push(step), pop(), length = 0 empties it
//   recall(key, {})            what is kept on the device under that key, or the second one: nothing there, or no storage
//   store(key, what)           keeps it; null or {} takes it away. false when the device keeps nothing
//   saveText(name, text)       a file for the downloads; returns its name
//   await copyText(text)       true, or false: the browser does not let the page copy (tell people CANT_COPY)
//   onFile(input, take)        take(text, name) for a file picked with that <input type="file">; the same one can be picked again
//   fileError(name, error)     'my.json: this file is for the ship tool'
export const CANT_COPY = 'This browser does not let the page copy. Use Save.';

export function createUndos(most = 60) {
  const steps = [], add = steps.push;
  Object.defineProperty(steps, 'push', { value(...x) { add.apply(steps, x); if (steps.length > most) steps.splice(0, steps.length - most); return steps.length; } });
  return steps;
}

export function recall(key, none = null) { try { return JSON.parse(localStorage.getItem(key)) ?? none; } catch { return none; } }
export function store(key, what) {
  try { if (what == null || (typeof what === 'object' && !Object.keys(what).length)) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(what)); return true; } catch { return false; } // no storage: the page still works
}

export function saveText(name, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return name;
}
export async function copyText(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
export function onFile(input, take) { input.addEventListener('change', async () => { const f = input.files[0]; input.value = ''; if (f) await take(await f.text(), f.name); }); }
export const fileError = (name, error) => `${name}: ${error[0].toLowerCase()}${error.slice(1)}`;
