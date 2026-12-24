// The row of dots a page shows while it loads (docs/engine.md, "Loading").
//   const step = createLoader({ dots, msg })   two elements of the page: the row, the line of text
//   await step(0.4, 'The ships')               0 to 1, and what is loading; the page paints before the next piece of work
//   await breath()                             only lets the page paint
export const DOTS = 12;
export const breath = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

export function createLoader({ dots, msg, count = DOTS }) {
  dots.replaceChildren(...Array.from({ length: count }, () => document.createElement('i')));
  return (at, text) => {
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < Math.round(at * count)));
    msg.textContent = text;
    return breath();
  };
}
