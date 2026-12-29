// The coat thrown back behind the holster: where each point of its right half hangs (Phex, with a yellow line drawn from her belt over the gun to her
// hip: "it needs to go to the full backside and fold. the yellow line as top", and it stays there till the end of the scene). Every row goes from its
// place at the waist round her hip to the back, along that line, and what is left of it hangs down there in folds, one beside the other.
// { from, rows }: rows from the middle of her back to the right front edge, each from the waist down, as seen from the hip bone (a tenth of a world unit)
const WAIST = [[-0.14, -0.63], [-0.43, -0.6], [-0.73, -0.5], [-0.96, -0.27], [-1.06, 0.03], [-1, 0.37], [-0.81, 0.62], [-0.56, 0.78], [-0.47, 1]]; // where the rows hang: x, z
const LONG = 0.69, POINTS = 7, RAD = Math.PI / 180; // from point to point
const HIPS = { x: 1.22, z: 1.0, at: 0.05 };          // how wide the coat lies round her
const LINE = [[0, 0.05], [30, 0.12], [75, 0.27], [105, 0.2], [140, -0.12], [180, -0.4]]; // the yellow line: at an angle (0: in front of her, 90: at her right side, 180: behind her), how high
const FOLD = { last: 176, step: 2.6, deep: 0.3, layer: 0.03 }; // where the rows hang down: the first one, how much further to her right the next, how deep a fold is, how much further out each lies

const high = (deg) => { let i = 0; while (i < LINE.length - 2 && deg > LINE[i + 1][0]) i++; const [a, y] = LINE[i], [b, z] = LINE[i + 1]; return y + (z - y) * Math.max(0, Math.min(1, (deg - a) / (b - a))); };
function row([x, z], n) {
  const from = Math.atan2(-x / HIPS.x, (z - HIPS.at) / HIPS.z) / RAD, to = Math.max(from, FOLD.last - n * FOLD.step), out = 1 + n * FOLD.layer, end = n % 2 ? FOLD.deep : 0, path = [[x, 0.05, z]];
  const at = (k) => { const a = from + (to - from) * k, w = 1 + (out - 1) * Math.min(1, k * 2) + end * k * k * k; return [-Math.sin(a * RAD) * HIPS.x * w, high(a) - (high(from) - 0.05) * Math.max(0, 1 - k * 3), Math.cos(a * RAD) * HIPS.z * w + HIPS.at]; };
  if (to - from > 4) for (let k = 0.04; k < 1.001; k += 0.04) path.push(at(k)); const [ex, ey, ez] = path.at(-1), l = Math.hypot(ex, ez) || 1; path.push([ex + ex / l * 0.5, ey - 5, ez + ez / l * 0.9]); // down, a little outwards
  const points = [path[0]]; let need = LONG; for (let i = 1; i < path.length && points.length < POINTS; i++) { let a = path[i - 1]; const b = path[i]; for (;;) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (d < need || points.length >= POINTS) { need -= d; break; } a = a.map((v, k) => v + (b[k] - v) * need / d); points.push(a); need = LONG; } }
  return points.map((p) => p.map((v) => v / 10));
}
export const BACK = { from: 9, rows: WAIST.map(row) };
