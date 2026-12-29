// What everything drawn as dots on a flat canvas needs: the map, its worlds, monsters, buildings and signs.
//   TAU
//   H(s)               a rough number 0 to 1 that is always the same for s (where a dot sits, how it flickers); rows of random numbers: rng.js
//   hex('#5b8cff')     [91, 140, 255]      mix(a, b, k)   between two of those      rgba(c, a)   'rgba(91,140,255,0.5)', a held between 0 and 1
//   dotP(g, x, y, r)   one more dot in the path      dot(g, x, y, r, c, a)   one dot, drawn      glow(g, x, y, r, c, a)   a soft light
//   fib(n)             n points spread evenly over a ball
export const TAU = Math.PI * 2;
export const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const hex = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a))})`;
export const dotP = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
export function dot(g, x, y, r, c, a = 1) { g.fillStyle = rgba(c, a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
export function glow(g, x, y, r, c, a) {
  if (!(r > 0)) return;
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0));
  g.fillStyle = q; g.beginPath(); dotP(g, x, y, r); g.fill();
}
export const fib = (n) => { const out = []; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; out.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return out; };
