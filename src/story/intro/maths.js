// The films' small sums, without three.js: the shot lists (../shots.js) are read in Node too, and by a page before anything is loaded. kit.js hands them on.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const span = (t, a, b) => ease((t - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const mix3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
export const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const hold = (t, k = 1) => [(Math.sin(t * 0.83) + Math.sin(t * 1.71 + 1)) * 0.05 * k, (Math.sin(t * 0.97 + 2) + Math.sin(t * 2.03)) * 0.04 * k]; // a camera held by hand
