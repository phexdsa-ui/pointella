// A mood as a small face of dots: brows, eyes and mouth in the mood's colour. Where a line gets its mood: the scene editor and the Character
// designer's Story.   moodFace(canvas, 'joy')
import { BRAND } from './brand.js';

const MOOD = { neutral: '--ink-muted', joy: '--mood-amber', sadness: '--mood-peri', anger: '--mood-coral', surprise: '--mood-sky', fear: '--mood-lilac' };

export function moodFace(cv, id) { // a face of dots: brows, eyes, mouth as the mood has them
  cv.width = cv.height = 120; const g = cv.getContext('2d'), css = getComputedStyle(document.documentElement), dot = (x, y, r = 4) => { g.beginPath(); g.arc(x, y, r * 1.3, 0, 7); g.fill(); }; g.fillStyle = css.getPropertyValue(MOOD[id]).trim() || BRAND.color.dot;
  const M = { neutral: [0, 0, 6], joy: [14, -3, 6], sadness: [-11, 7, 5], anger: [-7, -8, 5], surprise: [null, -9, 8], fear: [-5, 6, 7] }[id]; // the mouth's bend, the brows' slant, the eyes
  for (const s of [-1, 1]) { dot(60 + s * 20, 52, M[2]); for (let k = 0; k < 4; k++) dot(60 + s * (11 + k * 7), 32 + (id === 'surprise' ? -4 : 0) - (k - 1.5) * -M[1] * 0.5, 2.6); }
  if (M[0] === null) for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; dot(60 + Math.cos(a) * 10, 84 + Math.sin(a) * 12, 3); } else for (let k = -4; k <= 4; k++) dot(60 + k * 6, 82 + M[0] * (1 - (k / 4) ** 2) - M[0] / 2, 3.2);
}
