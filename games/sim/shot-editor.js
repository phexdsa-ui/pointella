// The battle simulator's camera sample editor (docs/lms/battles.md, "Camera samples"; Phex, 2026-12-27: "i guess we need an editor to
// make camera samples"). It lies over the running fight: the battle stands still, you fly the camera to where a shot starts and to where
// it ends, set how long it takes, try it on this fleet and on others, and save it. The cinematic view uses what is saved here
// (games/lms/shots.js says what a sample is). Kept on the device; Files: as text or a file, also back in (shots-file.js), and what is sent goes into the repo for everybody.
//
//   const e = createShotEditor({ fp, hint })
//     fp        the fight's page (games/lms/fight-page.js)     hint(text, ms)     a line on the screen
//   e.open()  e.close()  e.isOpen  e.still        still: the battle stands
//   e.tick()                                      every frame while it is open
//   e.list, e.draft                               the saved samples; the one on the table { kind, s, a, b }
//   e.put(list)                                   other samples (tests)
import { KINDS, SAVED, SECONDS, clean } from '../lms/shots.js';
import { dotIcon } from '../../ui/icons.js';
import { discLabel } from '../lms/hud.js';
import { createSlider } from './slider.js';
import { added, readShots, shotsFile } from './shots-file.js';
import { write } from '../../src/studio/file.js';

const KEEP = 'lms.sim.shots';

export function createShotEditor({ fp, hint }) {
  let list = [], at = -1, draft = null, fid = null, still = true, trying = false, on = false;   // at: which saved one is on the table, -1: a new one
  try { const v = JSON.parse(localStorage.getItem(KEEP)); if (Array.isArray(v)) list = v.map(clean).filter(Boolean); } catch { /* none, or broken */ }
  const cam = () => fp.f3.camera, fresh = (kind = 'attack') => ({ kind, s: SECONDS.first, a: null, b: null }), full = () => !!(draft.a && draft.b), whole = () => draft.kind === 'wide';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), changed = () => (at < 0 ? !!(draft.a || draft.b) : !same(clean(draft), list[at]));
  const use = () => { if (fp.f3) cam().samples = [...SAVED, ...list]; };
  // Undo: how the list and the one on the table were before each change; the slider's moves in a row are one
  const undos = []; let last = '', lastT = 0;
  function remember(what) { const now = performance.now(); if (what === 'time' && last === what && now - lastT < 1500) { lastT = now; return; } last = what; lastT = now; undos.push(JSON.stringify({ list, at, draft })); if (undos.length > 40) undos.shift(); }
  function undo() { if (!undos.length) return; stop(); const was = JSON.parse(undos.pop()), other = !same(was.draft?.a, draft.a) || !same(was.draft?.b, draft.b); ({ list, at, draft } = was); last = ''; keep(); if (!whole() && fid == null) fid = cam().fits(draft.kind); cam().mark = whole() ? null : fid; const a = draft.a ?? draft.b; if (other && a) cam().peek({ ...draft, a, b: draft.b ?? a }, 0, fid); hint('One step back', 1200); paint(); }
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(list)); } catch { /* private mode */ } use(); };

  const el = document.createElement('div'); el.className = 'se'; el.hidden = true;
  el.innerHTML = '<div class="se-top"><button class="se-go" data-go="-1" aria-label="The one before">‹</button><b></b><button class="se-go" data-go="1" aria-label="The next one">›</button><small></small><button class="se-go se-undo" aria-label="Undo" title="Undo"></button></div><div class="se-row se-kinds" role="radiogroup" aria-label="When it fits"></div><div class="se-row se-fly"></div><div class="se-time"></div><div class="se-row se-file"></div><div class="se-row se-out" hidden></div><textarea class="se-text" aria-label="Paste the text here" placeholder="Paste the text here" hidden></textarea><input type="file" accept=".json,application/json" hidden>';
  fp.el.append(el);
  const $ = (s) => el.querySelector(s);
  function key(row, id, icon, word, title, run) { const b = document.createElement('button'); b.className = 'pt-disc'; b.dataset.se = id; b.title = title; dotIcon(b, icon); discLabel(b, word); b.addEventListener('click', () => { run(); paint(); }); $(row).append(b); return b; }
  for (const k of KINDS) key('.se-kinds', k.id, k.icon, k.word, k.about, () => {
    if (k.id === draft.kind) return; remember('kind'); const was = whole(); draft.kind = k.id; if (was !== whole()) draft.a = draft.b = null;   // seen from the middle or from a fleet: that does not carry over
    if (!whole() && fid == null) other();
  }).setAttribute('role', 'radio');
  key('.se-fly', 'still', 'pause', 'Pause', 'The battle stands still', () => { stop(); still = !still; });
  key('.se-fly', 'other', 'next', 'Other fleet', 'Another fleet it fits; you see it from the start of the sample', other);
  key('.se-fly', 'a', 'from', 'Start', 'The shot starts with what you see now', () => mark('a'));
  key('.se-fly', 'b', 'till', 'End', 'The shot ends with what you see now', () => mark('b'));
  key('.se-fly', 'try', 'hear', 'Try', 'Flies it, with the battle going on', () => (trying ? stop() : tryIt()));
  const time = createSlider({ label: 'Seconds', at: (v) => (v - SECONDS.min) / (SECONDS.max - SECONDS.min), of: (p) => Math.round(SECONDS.min + p * (SECONDS.max - SECONDS.min)), onInput: (v) => { if (v !== draft.s) remember('time'); draft.s = v; paint(); } });
  const secs = document.createElement('b'); $('.se-time').append(time.el, secs);
  key('.se-file', 'new', 'plus', 'New', 'An empty one', () => { remember('new'); load(-1); });
  key('.se-file', 'save', 'save', 'Save', 'Keeps it: the cinematic view uses it from now on', save);
  key('.se-file', 'del', 'takeout', 'Delete', 'This one goes', () => { if (at < 0) return; remember('del'); list.splice(at, 1); keep(); load(Math.min(at, list.length - 1)); hint('Deleted. Undo brings it back'); });
  key('.se-file', 'files', 'store', 'Files', 'All saved samples as text or a file, and back in', () => files(true));
  key('.se-file', 'close', 'ok', 'Finish', 'Back to the fight', () => close());
  key('.se-out', 'copy', 'copy', 'Copy', 'All saved samples as text, to paste in the chat', copy);
  key('.se-out', 'paste', 'plus', 'Paste', 'Samples from a copied text, beside yours', paste);
  if (!window.Android) {   // the app's pages have no downloads
    key('.se-out', 'down', 'save', 'To a file', 'All saved samples as a file', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([write(shotsFile(list))], { type: 'application/json' })); a.download = 'camera-samples.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); hint(`${a.download} is in your downloads`); });
    key('.se-out', 'up', 'takeout', 'Open', 'Samples from a file, beside yours', () => $('input[type=file]').click());
  }
  key('.se-out', 'back', 'back', 'Back', 'Back to the shot', () => files(false));
  function files(v) { $('.se-file').hidden = v; $('.se-out').hidden = !v; field(false); }
  function field(v) { $('.se-text').hidden = !v; $('.se-text').value = ''; el.classList.toggle('typing', v); if (v) $('.se-text').focus(); }
  function take(text) {   // those that are not there yet come behind the others, and the first of them is on the table
    const got = readShots(text); if (got.error) { hint(got.error, 3000); return false; } const all = added(list, got.list), n = all.length - list.length; if (!n) { hint('You have all of these already', 3000); return true; }
    remember('take'); const first = list.length; list = all; keep(); load(first); hint(`${n} ${n === 1 ? 'sample' : 'samples'} added. Undo takes ${n === 1 ? 'it' : 'them'} out again`, 4000); return true;
  }
  async function paste() { let text = ''; try { text = await navigator.clipboard.readText(); } catch { /* not every browser lets a page read it: then by hand */ } if (text && take(text)) { files(false); return; } field(true); }
  $('.se-text').addEventListener('input', (e) => { if (e.target.value.trim() && take(e.target.value)) files(false); });
  $('input[type=file]').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; const text = await f.text(); e.target.value = ''; if (take(text)) files(false); });
  $('.se-undo').append(document.createElement('i')); dotIcon($('.se-undo'), 'undo'); $('.se-undo').addEventListener('click', undo);
  for (const b of el.querySelectorAll('[data-go]')) b.addEventListener('click', () => { const n = list.length + 1, i = ((at < 0 ? list.length : at) + Number(b.dataset.go) + n) % n; load(i === list.length ? -1 : i); paint(); });
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());

  function mark(which) { stop(); const v = cam().record(draft.kind, fid); if (!v) { hint('Tap a fleet first'); return; } remember('mark'); draft[which] = v; hint(which === 'a' ? (draft.b ? 'Start set' : 'Start set. Now fly to where it ends') : (draft.a ? 'End set. Try it' : 'End set. Now fly to where it starts'), 2600); }
  function choose(id) { if (id == null || whole()) return; stop(); fid = id; cam().mark = id; paint(); }   // a tap on a fleet
  function other() {
    stop(); if (whole()) { if (draft.a) cam().peek(draft, 0); return; } let id = null; for (let i = 0; i < 8 && (id == null || id === fid); i++) id = cam().fits(draft.kind) ?? id;   // picked by chance: not the same one again
    if (id == null) { hint('No fleet is left'); return; }
    fid = id; cam().mark = id; if (draft.a ?? draft.b) cam().peek(full() ? draft : { ...draft, a: draft.a ?? draft.b, b: draft.a ?? draft.b }, 0, id); else { cam().follow(id); cam().follow(null); toIt(id); }
  }
  // a first look at a fleet: from behind it, with whom it shoots at in the picture
  const FIRST = { yaw: 0.2, pitch: 0.3, dist: 20, at: [-4, 0, 0] };
  function toIt(id) { cam().peek({ kind: 'attack', s: 9, a: FIRST, b: FIRST }, 0, id); }
  function load(i) { stop(); at = i; draft = i < 0 ? fresh(draft?.kind) : { ...list[i] }; if (i >= 0) { if (!whole() && fid == null) fid = cam().fits(draft.kind); cam().mark = whole() ? null : fid; if (!cam().peek(draft, 0, fid)) other(); } paint(); }
  function tryIt() { if (!full()) { hint('Set Start and End first'); return; } if (cam().play(draft, fid, () => { trying = false; still = true; paint(); })) { trying = true; still = false; } else hint('That fleet is gone, tap another'); }
  function stop() { if (!trying) return; trying = false; still = true; cam().setStyle('locked'); }
  function save() { const v = clean(draft); if (!v) { hint('Set Start and End first'); return; } remember('save'); if (at < 0) at = list.push(v) - 1; else list[at] = v; draft = { ...v }; keep(); const look = cam().seen(v); hint(`Saved. Cinematic shows it for ${KINDS.find((k) => k.id === v.kind).word}${look.of && look.free < look.of ? `. Other ships are in the way with ${look.of - look.free} of ${look.of} fleets` : ''}`, 4000); }
  async function copy() { if (!list.length) { hint('Nothing is saved yet'); return; } try { await navigator.clipboard.writeText(write(shotsFile(list))); hint(`${list.length} ${list.length === 1 ? 'sample' : 'samples'} copied: paste it in the chat, and everybody gets it`, 4000); } catch { hint('Copying is not allowed here', 3000); } }

  function paint() {
    if (!on) return; const lit = (id, v) => { const b = $(`[data-se="${id}"]`); b.classList.toggle('lit', v); b.setAttribute(KINDS.some((k) => k.id === id) ? 'aria-checked' : 'aria-pressed', v); return b; };
    $('.se-top b').textContent = at < 0 ? 'New shot' : `Shot ${at + 1} of ${list.length}`; $('.se-top small').textContent = changed() ? 'not saved' : at < 0 ? '' : 'saved';
    for (const k of KINDS) lit(k.id, k.id === draft.kind); { const b = lit('still', still && !trying); dotIcon(b, still && !trying ? 'hear' : 'pause'); discLabel(b, still && !trying ? 'Go on' : 'Pause'); } lit('a', !!draft.a); lit('b', !!draft.b);
    { const b = lit('try', trying); b.disabled = !full(); dotIcon(b, trying ? 'pause' : 'hear'); discLabel(b, trying ? 'Stop' : 'Try'); } el.classList.toggle('trying', trying); $('[data-se="other"]').disabled = whole(); $('[data-se="save"]').disabled = !full() || !changed(); $('[data-se="del"]').disabled = at < 0; $('[data-se="copy"]').disabled = !list.length; if ($('[data-se="down"]')) $('[data-se="down"]').disabled = !list.length; $('.se-undo').disabled = !undos.length; for (const b of el.querySelectorAll('[data-go]')) b.disabled = !list.length;
    time.set(draft.s); secs.textContent = `${draft.s} s`;
  }
  function open() {
    if (!fp.f3 || fp.over) return; on = true; still = true; trying = false; const c = cam(), was = c.subject; c.setStyle('locked'); draft ??= fresh(); files(false); if (at >= list.length) at = -1; el.hidden = false; fp.el.classList.add('cutting'); fp.onTap = choose;
    fid = was; if (fid == null && !whole()) fid = c.fits(draft.kind); c.mark = whole() ? null : fid; if (was == null && fid != null) { if (full()) c.peek(draft, 0, fid); else toIt(fid); } paint(); hint('Fly to where the shot starts, then tap Start', 4000);
  }
  function close() {
    if (!on) return; stop(); on = false; el.hidden = true; fp.el.classList.remove('cutting'); fp.onTap = null; if (fp.f3) { cam().mark = null; use(); if (!fp.over) cam().setStyle('cinema'); }
  }
  function tick() { if (!on) return; if (fp.over || !fp.isOpen) close(); }
  return { el, open, close, tick, use, get isOpen() { return on; }, get still() { return on && still && !trying; }, get trying() { return trying; }, get list() { return list; }, get draft() { return draft; }, get fid() { return fid; }, put(v) { list = v; at = -1; draft = null; undos.length = 0; keep(); } };
}
