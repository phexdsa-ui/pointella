// Training (docs/brawl.md, "Training"): each move is shown first, with the finger that makes it, then it is yours to copy.
// Phex: "moves need an explanation (preview + imitate) training mode. guided or selectable".
//   const c = createCoach({ learned: [ids], put })   put(event, i): input for fighter i of the bout, for what the rival does
//     .start(id, guided, loop) show this one; guided: the next one follows once it has worked; loop: shown again and again, for the list
//     .step(dt, me)            seconds of the fight -> what the page does now: null | 'setup' (both back to their places) | 'good'
//                              | 'end' (guided, all of them done)
//     .saw(e)                  what happened in the bout (rules.js tick)
//     .stuck(e)                what a finger said (gestures.js), to tell a slide from a swipe
//     .skip()  .watch()  .touch()   the next one; show it again; a touch while it is shown: your turn now
//     .lesson  .stage ('show' | 'try' | 'good')  .fingers (the shown ones, now: [{ id, down, x, y }])  .note (what went wrong)  .learned
// A path is [seconds, forward, down] in dots of the screen, from where the finger lands.
const tap = (t) => [[t, 0, 0], [t + 0.07, 1, 1]], swipe = (t, f, d) => [[t, 0, 0], [t + 0.13, f, d]], turn = (t, a, b) => [[t, 0, 0], [t + 0.12, ...a], [t + 0.26, ...b]];
// a bow of a circle 72 dots wide: from this angle to that one (0: at the rival's side, quarter turns go down first)
const bow = (t, secs, from, to) => { const at = (k) => { const a = (from + (to - from) * k) * Math.PI / 2; return [36 * Math.cos(a), 36 * Math.sin(a)]; }, [x, y] = at(0), n = 24; return Array.from({ length: n + 1 }, (_, i) => { const [f, d] = at(i / n); return [t + secs * i / n, f - x, d - y]; }); };
const slide = (t, f, d, secs) => [[t, 0, 0], [t + 0.18, 0, 0], [t + 0.3, f, d], [t + secs, f, d]];
// group; how: one line; show: the fingers' paths; want: what has to happen, in this order; gap: how far away the rival stands (0: near
// enough); charge: in the bar; foe: what the rival does, [every so many seconds, event]; flick: lifted at once, else it is a slide;
// stay: s until the ships of a hyper are gone; speed: of the shown one
export const LESSONS = [
  { id: 'walk', title: 'Walk', group: 'Move', how: 'Slide to the rival and stay there', show: [slide(0.3, 62, 0, 1.3)], want: ['walk'], gap: 5 },
  { id: 'jump', title: 'Jump', group: 'Move', how: 'Swipe up. Slanted, you jump that way', show: [swipe(0.3, 0, -80)], want: ['jump'] },
  { id: 'duck', title: 'Duck', group: 'Move', how: 'Slide down and stay there', show: [slide(0.3, 0, 62, 1.2)], want: ['duck'] },
  { id: 'step', title: 'Sidestep', group: 'Move', how: 'Rest a moment, then nudge up or down and lift', show: [[[0.3, 0, 0], [0.6, 0, 0], [0.67, 0, -42]]], want: ['step'] },
  { id: 'dash', title: 'Dash back', group: 'Move', how: 'Swipe away from the rival', show: [swipe(0.3, -80, 0)], want: ['dash'], flick: true },
  { id: 'roll', title: 'Roll', group: 'Move', how: 'To the rival, then down: under the blow and past them', show: [turn(0.3, [66, 0], [66, 66])], want: ['roll'], flick: true },
  { id: 'hits', title: 'Three hits', group: 'Hit', how: 'Tap, tap, tap: jab, cross, hook', show: [tap(0.3), tap(0.55), tap(0.82)], want: ['hit:jab', 'hit:cross', 'hit:hook'] },
  { id: 'kick', title: 'Kick', group: 'Hit', how: 'Swipe to the rival', show: [swipe(0.3, 80, 0)], want: ['hit:kick'], flick: true },
  { id: 'sweep', title: 'Sweep', group: 'Hit', how: 'Swipe down', show: [swipe(0.3, 0, 80)], want: ['hit:sweep'], flick: true },
  { id: 'throw', title: 'Throw', group: 'Hit', how: 'Away, then back to the rival: no block helps', show: [turn(0.3, [-60, 0], [30, 0])], want: ['hit:throw'], flick: true },
  { id: 'launcher', title: 'Launcher', group: 'Hit', how: 'Down, then up: the rival goes up in the air', show: [turn(0.3, [0, 60], [0, -30])], want: ['hit:launcher'], flick: true },
  { id: 'special', title: 'Flying kick', group: 'Hit', how: 'Down, then to the rival', show: [turn(0.3, [0, 62], [72, 62])], want: ['hit:special'], gap: 3, flick: true },
  { id: 'low', title: 'Low punch', group: 'Hit', how: 'Stay down in a duck and tap with a second finger', show: [slide(0.3, 0, 62, 1.6), tap(1.1).map(([t, x, y]) => [t, x + 130, y])], want: ['hit:duckJab'] },
  { id: 'block', title: 'Block', group: 'Defend', how: 'Rest a finger while the rival hits', show: [[[0.2, 0, 0], [2.4, 0, 0]]], want: ['block'], foe: [1, { type: 'tap' }] },
  { id: 'blockLow', title: 'Low block', group: 'Defend', how: 'Slide down and stay: only that stops a sweep', show: [slide(0.2, 0, 62, 2.4)], want: ['block:sweep'], foe: [1.2, { type: 'swipe', dir: 'd', power: 0.7, lean: 0 }] },
  { id: 'break', title: 'Break a throw', group: 'Defend', how: 'When the rival grabs you: swipe away at once', show: [swipe(1.31, -80, 0)], want: ['broke'], foe: [1.2, { type: 'turn', from: 'b', to: 'f' }], speed: 0.45, flick: true },
  { id: 'airHits', title: 'Air hits', group: 'Air', how: 'Swipe up, then tap, tap in the air', show: [swipe(0.3, 0, -80), tap(0.62), tap(0.84)], want: ['hit:airJab', 'hit:airHook'] },
  { id: 'airKick', title: 'Air kick', group: 'Air', how: 'Up, then on to the rival, without lifting', show: [turn(0.3, [0, -62], [72, -62])], want: ['hit:airKick'], flick: true },
  { id: 'airRise', title: 'Rising kick', group: 'Air', how: 'Swipe up, then up again: it lifts the rival', show: [swipe(0.3, 0, -80), swipe(0.6, 0, -80)], want: ['hit:airRise'], flick: true },
  { id: 'dive', title: 'Dive kick', group: 'Air', how: 'Swipe up, then down', show: [swipe(0.3, 0, -80), swipe(0.68, 0, 80)], want: ['hit:dive'], flick: true },
  { id: 'chase', title: 'Up and after', group: 'Air', how: 'Launcher, swipe up after the rival, tap, tap', show: [turn(0.3, [0, 60], [0, -30]), swipe(0.86, 0, -80), tap(1.18), tap(1.42)], want: ['hit:launcher', 'hit:airJab', 'hit:airHook'], flick: true },
  { id: 'hyper', title: 'Hyper', group: 'Hyper', how: 'Half a circle, one charge', show: [bow(0.3, 0.45, 2, 0)], want: ['hyper:1'], gap: 2, charge: 1, stay: 2.2 },
  { id: 'ultra', title: 'Ultra hyper', group: 'Hyper', how: 'A full circle, with a full bar', show: [bow(0.3, 0.75, 3, -1)], want: ['hyper:3'], gap: 2, charge: 3, stay: 3.2 },
];
export const GROUPS = [...new Set(LESSONS.map((l) => l.group))];
export const lessonOf = (id) => LESSONS.find((l) => l.id === id);
export const lengthOf = (l) => Math.max(...l.show.map((p) => p.at(-1)[0]));
// where a shown finger is at that second: null before it lands and after it lifted
export function fingerAt(path, t) {
  if (t < path[0][0] || t > path.at(-1)[0]) return null;
  let i = 1; while (path[i][0] < t) i++; const [a, b] = [path[i - 1], path[i]], u = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1; return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}
const AFTER = 1.5, GOOD = 1.3, WRONG = 1.1, REPLAY = 3; // s the shown move has to end; s of "Good"; s until both are back after a wrong one; wrong ones until it is shown again
const NAMES = { jump: 'a jump', dash: 'a dash back', roll: 'a roll', step: 'a sidestep' };
export function createCoach({ learned = [], put = () => {}, nameOf = (move) => move } = {}) {
  const done = new Set(learned.filter(lessonOf)); let L = null, guided = false, loop = false, stage = 'show', at = 0, k = 0, wrong = 0, back = 0, foe = 0, kept = 0, slid = false, out = null, fell = null;
  const first = () => LESSONS.find((l) => !done.has(l.id)) ?? LESSONS[0];
  const go = (s) => { stage = s; at = 0; k = 0; back = 0; foe = 0; kept = 0; slid = false; if (s !== 'good') out = 'setup'; };
  const oops = (text) => { if (back) return; C.note = text; back = WRONG; if (++wrong >= REPLAY) { wrong = 0; fell = 'show'; } };
  const met = (key) => { if (L.want[k] !== key) return false; k++; C.note = ''; if (k === L.want.length) { done.add(L.id); go('good'); out = 'good'; } return true; };
  const C = {
    note: '', get lesson() { return L; }, get stage() { return stage; }, get guided() { return guided; }, get loop() { return loop; }, get learned() { return [...done]; }, get at() { return at; }, get done() { return k; },
    get speed() { return stage === 'show' ? L.speed ?? 0.65 : 1; },
    get fingers() { return stage !== 'show' ? [] : L.show.map((p, i) => { const q = fingerAt(p, at); return { id: `show${i}`, down: !!q, x: q?.[0] ?? 0, y: q?.[1] ?? 0 }; }); },
    start(id, all = false, again = false) { L = lessonOf(id) ?? first(); guided = all; loop = again; wrong = 0; C.note = ''; go('show'); },
    stop() { L = null; loop = false; },
    watch() { C.note = ''; go('show'); },
    touch() { if (L && !loop && stage === 'show') { go('try'); return true; } return false; },
    skip() { const i = LESSONS.indexOf(L) + 1; if (i >= LESSONS.length) { out = 'end'; return; } C.start(LESSONS[i].id, guided); },
    step(dt, me) {
      if (!L) return null; const say = out; out = null; if (say === 'end') { L = null; return say; } if (say) return say;
      at += dt;
      if (stage === 'good') { if (at >= (L.stay ?? GOOD)) { if (guided) { const next = LESSONS.slice(LESSONS.indexOf(L) + 1).find((l) => !done.has(l.id)) ?? LESSONS.find((l) => !done.has(l.id)); if (!next) { L = null; return 'end'; } C.start(next.id, true); } else go('try'); } return null; }
      if (L.foe && !back) { const [every, e] = L.foe, turn = Math.floor(at / every); if (turn > foe && (stage === 'try' || turn === 1)) { foe = turn; put({ ...e }, 1); } }
      if (stage === 'show') { if (at >= lengthOf(L) + (L.stay ?? AFTER)) go(loop ? 'show' : 'try'); return null; }
      if (back) { if ((back -= dt) <= 0) { back = 0; const s = fell ?? 'try'; fell = null; go(s); } return null; }
      // what lasts: walking there, staying down
      if (/walk|duck/.test(L.want[k])) { kept = (L.want[k] === 'walk' ? me.act === 'stand' && me.way > 0 : me.act === 'duck') ? kept + dt : 0; if (kept > 0.35) met(L.want[k]); }
      return null;
    },
    saw(e) {
      if (!L || stage !== 'try' || back) return;
      if (e.kind === 'hit' && e.who === 1) { if (!met(`hit:${e.move}`) && k && L.want.includes(`hit:${e.move}`)) oops('Too slow: the next one right after it'); }
      else if (e.kind === 'hit') { if (L.group === 'Defend') oops(L.id === 'blockLow' ? 'Not low enough: slide down and stay there' : 'That one hit you: again'); }
      else if (e.who !== 0) return;
      else if (e.kind === 'block') met(`block:${e.move}`) || met('block');
      else if (e.kind === 'broke') met('broke');
      else if (e.kind === 'hyper') { if (!met(`hyper:${e.level}`)) oops(L.group !== 'Hyper' ? 'That was half a circle, a hyper: only one corner here' : e.level === 1 ? 'That was half a circle: go all the way round' : 'That was a full circle: only half of it'); }
      else if (e.kind === 'empty') oops('The bar is empty: again');
      else if (e.kind === 'miss') oops('It did not reach the rival: again');
      else if (NAMES[e.kind]) { if (!met(e.kind) && !(e.kind === 'jump' && L.group === 'Air')) oops(`That was ${NAMES[e.kind]}`); }
      else if (e.kind === 'start' && !L.want.includes(`hit:${e.move}`)) oops(`That was ${nameOf(e.move)}`);
    },
    stuck(e) { // a swipe that stays where it ends is a slide
      if (!L || stage !== 'try' || back || e.type !== 'stick') return; if (e.on) { slid ||= !!(e.f || e.u); return; }
      if (slid && L.flick && !back) oops('That was a slide: lift the finger at the end of the swipe'); slid = false;
    },
  };
  return C;
}
