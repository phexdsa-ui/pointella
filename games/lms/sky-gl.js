// Last Man Standing: what lies behind the star system on the map, on its GPU canvas (gl-dots.js) under all the dots: star dust, a nebula, a
// river of stars (src/engine/space.js). What a system has: skyOf in system-looks.js. docs/lms/star-system.md, "The space behind it".
//
//   const s = skyPainter(gl)       its shaders are made in the background
//   s.set(look)                    what to show (skyLook of system-looks.js), or null for the plain night
//   s.draw(W, H, { x, y, z }, t)   under everything, over the night: the map's view (x, y: shares of the map's radius, z: its radius in device px), seconds
//   s.wanted                       it has something to show and this phone can
//   s.shown                        how far it is there, 0..1: it comes slowly once its picture is made
//
// The clouds cost far too much for every frame, so they are painted once into one picture, a few strips a frame (a phone shows no stutter), and
// a frame only lays that picture down with sharp stars on it. It lies far away: it moves less than the map, and grows less when you zoom.
import { NOISE } from '../../src/engine/worlds.js';
import { DOTTED, SPACE, SPACES, STARS } from '../../src/engine/space.js';

export const SIDE = 2048, STRIPS = 64, FAR = 0.25, GROW = 0.35;   // the picture; the pieces it is made in; how much of the map's way it goes along; how much of a zoom
const HEAD = `#version 300 es
precision highp float; precision highp int;
`, VS = `${HEAD}in vec2 corner; out vec2 uv; void main() { uv = corner; gl_Position = vec4(corner, 0.0, 1.0); }`;
const MAKE = `${HEAD}${NOISE}${SPACE} in vec2 uv; out vec4 o; uniform vec4 what, form; uniform vec3 a, b;   // what: kind, seed, size, turn
void main() { float t = what.w * 6.2831853; vec2 q = mat2(cos(t), -sin(t), sin(t), cos(t)) * uv / what.z; vec3 p = vec3(q * 3.0, 0.0) + vec3(fract(what.y * 0.618) * 40.0, fract(what.y * 0.414) * 40.0, fract(what.y * 0.732) * 40.0); if (what.x > 1.5 && what.x < 2.5) p = vec3(q * 2.0, what.y * 3.1);
  o = vec4(sqrt(min(space(p, what.x, a, b, form), 1.0)), 1.0); }`;   // as its root: dark colours keep their steps
const SHOW = `${HEAD}${NOISE}${STARS}${DOTTED} in vec2 uv; out vec4 o; uniform sampler2D sheet; uniform vec4 at; uniform vec4 how; uniform vec2 more;   // more: dots, stars; at: the middle, half the screen in the picture's half; how: much, shown, seconds, a dot of the screen
void main() { vec2 q = uv * at.zw + at.xy; vec3 c = texture(sheet, q * 0.5 + 0.5).rgb; c *= c;
  if (more.x > 0.0) { float n = 120.0; vec2 g = q * n; g.x += step(0.5, fract(floor(g.y) * 0.5)) * 0.5; vec2 cell = floor(g), mid = cell + 0.5; mid.x -= step(0.5, fract(cell.y * 0.5)) * 0.5; vec3 k = texture(sheet, mid / n * 0.5 + 0.5).rgb; k *= k; c = mix(c, dotted(c, k, length(g - cell - 0.5), how.w * n * 0.7), more.x); }
  c *= how.x; vec3 s = starsAt(q * 26.0, how.w * 26.0, how.z) * 0.8 + starsAt(q * 11.0 + 40.0 + at.xy * 2.0, how.w * 11.0, how.z);
  c += s * more.y * (1.0 - 0.5 * min(1.0, max(c.r, max(c.g, c.b)) * 2.0)); c += (hash(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 255.0;   // so that no steps show in the dark
  o = vec4(max(c, 0.0) * how.y, 0.0); }`;   // added to the night

export function skyPainter(gl) {
  const later = gl.getExtension('KHR_parallel_shader_compile'), quad = gl.createBuffer();
  const made = [[VS, MAKE], [VS, SHOW]].map(([v, f]) => { const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.bindAttribLocation(p, 0, 'corner'); gl.linkProgram(p); return { p, parts }; });
  let state = 0, U = null, vao = null, tex = null, fb = null, want = null, done = 0, last = 0;   // state: 0 being made, 1 there, -1 this phone can't; done: strips of the picture that are painted
  function ready() {
    if (state || gl.isContextLost()) return state > 0; if (later && made.some(({ p }) => !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR))) return false;
    for (const { p, parts } of made) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('sky:', gl.getProgramInfoLog(p), ...parts.map((s) => gl.getShaderInfoLog(s))); state = -1; return false; }
    U = made.map(({ p }) => new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(p, k)) }));
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SIDE, SIDE);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); state = 1; return true;
  }
  function paint(n) {   // the next strips of the picture
    const h = SIDE / STRIPS, k = Math.min(STRIPS - done, n); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SIDE, SIDE); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, done * h, SIDE, k * h); gl.disable(gl.BLEND);
    gl.useProgram(made[0].p); gl.uniform4f(U[0].what, SPACES[want.kind].n, want.seed, want.size, want.turn); gl.uniform4f(U[0].form, ...want.form); gl.uniform3f(U[0].a, ...want.a); gl.uniform3f(U[0].b, ...want.b); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); done += k;
  }
  const s = {
    shown: 0, get wanted() { return !!want && state >= 0; }, get ready() { return state > 0 && !!want && done === STRIPS; },
    set(sky) { if (sky && !Object.hasOwn(SPACES, sky.kind)) sky = null; if (JSON.stringify(sky) === JSON.stringify(want)) return; const again = !sky || !want || ['kind', 'seed', 'a', 'b', 'form', 'size', 'turn'].some((k) => String(sky[k]) !== String(want[k])); want = sky; if (again) { done = 0; s.shown = 0; } },
    draw(W, H, view, t) {
      const gap = Math.min(0.1, Math.max(0, t - last)); last = t; if (!want || !ready()) return;
      if (done < STRIPS) { paint(1); gl.viewport(0, 0, W, H); if (done < STRIPS) return; } s.shown = Math.min(1, s.shown + gap / 1.2);
      const whole = Math.min(W, H) / 2, k = 1.46 / Math.max(W, H) / (Math.max(1, view.z / whole) ** GROW);   // the screen and the way it goes stay inside the picture
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex); gl.activeTexture(gl.TEXTURE0); gl.useProgram(made[1].p); gl.uniform1i(U[1].sheet, 3);
      gl.uniform4f(U[1].at, view.x * FAR, -view.y * FAR, W / 2 * k, H / 2 * k); gl.uniform4f(U[1].how, want.much, s.shown, t % 3600, k); gl.uniform2f(U[1].more, want.dots, want.stars); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
  return s;
}
