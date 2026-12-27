// The paint of a designed ship (docs/ship-designer.md). All parts share one texture (shapes.js TILE), so an area is a region of
// it: the hull plates, the dark belly, the bare metal, the red stripes and the lights. A colour takes the place of the area's
// own and keeps its seams, wear and dirt. The page does it while it draws (GLSL), the tool that writes the finished model does
// it once in the texture (tint): the same sum, in linear light.
//   paintGlsl       areaOf(uv) and painted(colour, uv), for uniforms uPaint[5] (linear) and uPainted[5] (0 or 1)
//   tint(rgb, area, to)   rgb and to linear, 0..1; new numbers
//   areaAt(x, y)          of a place in TILE's units (2048 wide): its number in AREAS, or -1 (lit windows, black holes)
import { TILE } from './shapes.js';

export const AREAS = ['plates', 'belly', 'metal', 'stripes', 'light'];
export const OWN = ['#707581', '#24272c', '#44474d', '#825044', '#d7eeff']; // what each looks like unpainted: where the sliders start
export const LUM = [0.173, 0.02, 0.065, 0.094, 0.823]; // each area's mean brightness in the texture, linear (measured on the orb cruiser's)

const SPREAD = 0.55; // how much of the texture's light and dark a painted area keeps: all of it would leave a light colour blotchy
const inside = ([X, Y, W, H], x, y) => x >= X && x < X + W && y >= Y && y < Y + H;
export function areaAt(x, y) {
  if (y < 1024) return x < 1024 ? 0 : 1;
  return inside(TILE.red, x, y) ? 3 : inside(TILE.glow, x, y) ? 4 : inside(TILE.city, x, y) || inside(TILE.dark, x, y) ? -1 : 2;
}
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
export function tint(c, area, to) {
  const k = (lum(c) / LUM[area]) ** (1 - (1 - SPREAD) * Math.min(1, lum(to) * 3)), w = area === 3 ? Math.min(1, Math.max(0, (c[0] - c[2]) / (c[0] + 0.001) * 1.6)) : 1; // of the stripes only what is red: the bare metal in them stays
  return c.map((v, i) => v + (to[i] * k - v) * w);
}

const box = ([X, Y, W, H]) => `(p.x >= ${X}.0 && p.x < ${X + W}.0 && p.y >= ${Y}.0 && p.y < ${Y + H}.0)`;
export const paintGlsl = `
uniform vec3 uPaint[5]; uniform float uPainted[5];
int areaOf(vec2 uv) { vec2 p = uv * 2048.0; if (p.y < 1024.0) return p.x < 1024.0 ? 0 : 1; return ${box(TILE.red)} ? 3 : ${box(TILE.glow)} ? 4 : ${box(TILE.city)} || ${box(TILE.dark)} ? -1 : 2; }
vec3 painted(vec3 c, vec2 uv) {
  int a = areaOf(uv); if (a < 0 || uPainted[a] < 0.5) return c;
  const float L[5] = float[5](${LUM.map((v) => v.toFixed(3)).join(', ')}); const vec3 by = vec3(0.3, 0.59, 0.11);
  float k = pow(dot(c, by) / L[a], 1.0 - ${(1 - SPREAD).toFixed(2)} * min(1.0, dot(uPaint[a], by) * 3.0)), w = a == 3 ? clamp((c.r - c.b) / (c.r + 0.001) * 1.6, 0.0, 1.0) : 1.0;
  return mix(c, uPaint[a] * k, w);
}`;

export const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
export const srgb = (v) => { v = Math.min(1, Math.max(0, v)); return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055; };
