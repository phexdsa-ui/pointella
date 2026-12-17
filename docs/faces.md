# Built-in faces

The shapes the dots take without a camera picture, in
[`src/face/faces.js`](../src/face/faces.js), chosen with the faces plugin
([`src/plugins/faces.js`](../src/plugins/faces.js)): the floater's You ring,
the singer's Face choice, and `tests/test-faces.html` (its live view takes
`?face=rugged&yaw=0.5&mood=joy`).

| Face | What it is |
| --- | --- |
| Neutral 🙂 | The face as it was first drawn. The default. |
| Male 👨 | Wider, squarer jaw, lower brows over a ridge, bigger nose, thinner lips. |
| Female 👩 | Narrower, shorter lower face, higher arched brows, smaller nose, fuller lips and cheeks. |
| Rugged 🧔 | The striking man. |
| Fierce 👩‍🎤 | The striking woman. |
| Elder 👴 | Longer nose, thinner lips, hollow cheeks, sagging jaw. |
| Mine ⭐ | One shape moulded in Dot sculpt, kept on the phone. |

A face is anchor shifts (named points of the face map, mirrored left to
right), optional `bands` that narrow or widen a whole stretch (the jaw), and
optional `look`: face parameters held on top of every mood while the face is
chosen, for what a shape cannot show. The look is dropped while your own face
(a capture) is set, and comes back when it goes. No place may move farther
than a captured person may (`config.person.limit`).

## Rugged and Fierce

Phex asked for "real hot and tough looking man and woman" with the dot face
engine (2026-12-17). Choices made while building, for Phex to confirm:

- Two new faces next to Male and Female, not a change to them, so the plain
  ones stay as they are.
- Names and icons: Rugged 🧔 and Fierce 👩‍🎤.
- Rugged: the male differences pushed further: a wide, square jaw with a
  square, forward chin, low, straight, heavy brows (the eyes look deep set),
  a strong straight nose, firm lips, sharp cheekbones over hollows. Look:
  cheekbones 0.8, squint 0.45, furrow 0.25, lip press 0.2 (a set jaw, a hard
  look).
- Fierce: high sculpted cheekbones, a narrow V jaw with a small clear chin,
  high arched brows with lifted tails, cat-eye corners, a small straight
  nose, full lips. Look: cheekbones 1 (high, 0.5), squint 0.25 (a level,
  knowing look).
- Tuned by eye on headless renders, front and turned, not on a phone.
