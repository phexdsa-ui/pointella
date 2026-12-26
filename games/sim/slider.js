// The battle simulator's slider (docs/lms/battles.md, "The simulator"): a row of dots that fills up to a lit ball, with fixed
// points on it that catch the ball and whose words can be tapped. Its looks are in games/battle-sim.html (.sl, .mk).
//
//   const s = createSlider({ label, marks, at, of, onInput })
//     marks: [{ v, top?, word }]   the fixed points: a value, a number over the word (or none)
//     at(v): 0..1, where a value is; of(p): the value there
//     onInput(v)                   the person moved it, or tapped a word
//   s.el, s.words                  the slider; the words under it (null without marks), to be put where they belong
//   s.set(v)                       shows a value; past the end the ball stays at the end
//   logScale(max)                  { at, of } for 1..max: the same way for twice as many everywhere
const CATCH = 0.014;   // how near a fixed point catches the ball

export const logScale = (max) => ({ at: (v) => Math.log(Math.max(1, v)) / Math.log(max), of: (p) => Math.round(max ** p) });

export function createSlider({ label, marks = [], at, of, onInput }) {
  const el = document.createElement('div'), input = document.createElement('input'); el.className = 'sl';
  el.innerHTML = `<i class="f"></i>${marks.map((m) => `<i class="k" style="left:${at(m.v) * 100}%"></i>`).join('')}`;
  Object.assign(input, { type: 'range', min: 0, max: 1000, step: 1 }); input.setAttribute('aria-label', label); el.append(input);
  let words = null;
  if (marks.length) {
    words = document.createElement('div'); words.className = 'mk';
    for (const m of marks) {
      const b = document.createElement('button'); b.style.left = `${at(m.v) * 100}%`; b.dataset.v = m.v;
      b.innerHTML = `${m.top == null ? '' : `<b>${m.top}</b>`}<span>${m.word}</span>`; b.addEventListener('click', () => onInput(m.v)); words.append(b);
    }
  }
  input.addEventListener('input', () => { const p = input.value / 1000, near = marks.find((m) => Math.abs(at(m.v) - p) <= CATCH); onInput(near ? near.v : of(p)); });
  const set = (v) => {
    const p = Math.max(0, Math.min(1, at(v))); el.style.setProperty('--p', p); input.setAttribute('aria-valuetext', v);
    // while a finger drags it the ball is where the finger is; a fixed point pulls only the filling
    if (Math.abs(input.value / 1000 - p) > CATCH + 0.001 || !input.matches(':active')) input.value = Math.round(p * 1000);
    for (const b of words?.children ?? []) b.classList.toggle('on', Number(b.dataset.v) === v);
  };
  return { el, words, input, set };
}
