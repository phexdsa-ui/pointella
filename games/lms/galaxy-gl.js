// The galaxy map's sectors on the GPU (docs/lms/galaxy.md, "Drawn on the GPU"): what galaxy-tactical.js draws with 2D paths where there is no
// WebGL2. Phex's phone mixed up the browser's own 2D shapes: a sector's ground or a glow stood in a wrong place for a frame, or was missing.
//
//   const paint = sectorPainter(gl)            on the context of the map's dots (gl-dots.js), between its begin() and end()
//     paint(cut, i, v, { a, grid, close, inks, from, to, W, H })
//                                              sector i of a cut map (galaxy-tactical.js): v: the view, a: how strong, grid: with the systems'
//                                              borders, close: as rows of dots, inks: one or two colours [r, g, b] (0..1), from, to: where the
//                                              second takes over, in the galaxy's units; W, H: the canvas in pixels
//
// Every shape is made once and stays on the GPU: a frame sends a few numbers for each sector.
const TAU = Math.PI * 2, FLOATS = 6, FINE = 3;   // FINE: pieces of an arc, as in outlines() (galaxy-sectors.js)
const FILL = 0, EDGE = 1, LINE = 2, SKIN = 3;

const VS = `#version 300 es
precision highp float; precision highp int;
in vec2 p; in vec2 n; in vec2 e;   // a point (galaxy units), where it is pushed to, what it tells the pixel
uniform mat3x2 view; uniform vec2 size, from, to; uniform float px, dpr, grain; uniform int kind;
out vec2 uv; out float mixed; flat out float half_;
void main() {
  vec2 at = view * vec3(p, 1.0), turn = mat2(view) * n / px;
  float w = kind == ${EDGE} ? 5.0 * dpr : kind == ${LINE} ? 2.0 * dpr : 0.0;
  half_ = grain * px * 0.5;
  if (kind == ${SKIN}) w = half_ + 1.0;
  at += turn * w;
  uv = kind == ${LINE} ? vec2(e.x * px + sign(e.x - 1e-9) * w, e.y * w) : e * w;
  vec2 d = to - from; mixed = dot(d, d) > 0.0 ? clamp((dot(p - from, d) / dot(d, d) - 0.2) / 0.6, 0.0, 1.0) : 0.0;
  gl_Position = vec4(at.x / size.x * 2.0 - 1.0, 1.0 - at.y / size.y * 2.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float; precision highp int;
in vec2 uv; in float mixed; flat in float half_;
uniform vec3 ink, ink2; uniform float a, dpr; uniform int kind, dotted;
out vec4 o;
float line(float w) { return clamp(w * dpr * 0.5 - abs(uv.y) + 0.5, 0.0, 1.0); }
void main() {
  float s = 1.0;
  if (kind == ${EDGE}) s = 1.0 - (1.0 - 0.1 * line(8.0)) * (1.0 - 0.2 * line(4.5)) * (1.0 - 0.95 * line(1.7));
  else if (kind == ${LINE}) { float gap = 4.6 * dpr; s = dotted == 1 ? clamp(dpr - length(vec2(uv.x - gap * max(0.0, round(uv.x / gap)), uv.y)) + 0.5, 0.0, 1.0) : uv.x < 0.0 ? 0.0 : line(1.0); }
  else if (kind == ${SKIN}) { vec2 d = clamp(half_ - abs(uv) + 0.5, 0.0, min(1.0, half_ * 2.0)); s = d.x * d.y; }
  s *= a; if (s <= 0.002) discard;
  o = vec4(mix(ink, ink2, mixed) * s, s);
}`;

// a closed way as a band: every corner is pushed out along its mitre, so neighbours share it and nothing is painted twice
function band(out, loop) {
  const pts = loop.filter((p, i) => { const q = loop[(i + 1) % loop.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9; }), N = pts.length; if (N < 3) return;
  const side = pts.map((p, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(q[1] - r[1]) / l, (r[0] - q[0]) / l]; }, [ux, uy] = n(a, p), [vx, vy] = n(p, b), k = Math.max(0.35, 1 + ux * vx + uy * vy); return [(ux + vx) / k, (uy + vy) / k]; });
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, c = (k, s) => out.push(pts[k][0], pts[k][1], side[k][0] * s, side[k][1] * s, 0, s); c(i, 1); c(i, -1); c(j, 1); c(j, 1); c(i, -1); c(j, -1); }
}

export function sectorPainter(gl) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const U = Object.fromEntries(['view', 'size', 'from', 'to', 'px', 'dpr', 'grain', 'kind', 'ink', 'ink2', 'a', 'dotted'].map((k) => [k, gl.getUniformLocation(prog, k)])), made = new Map();
  function build({ map, parts, size }) {
    const { rings, spokes, step, mid, cells } = map, all = [], at = (r, s) => [mid[0] + Math.cos(s / spokes * TAU) * r * step, mid[1] + Math.sin(s / spokes * TAU) * r * step];
    const spans = parts.map((p, k) => { const spans = [], span = (fill) => { const from = all.length / FLOATS; fill(); spans.push([from, all.length / FLOATS - from]); }, flat = (...q) => { for (const [x, y] of q) all.push(x, y, 0, 0, 0, 0); };
      span(() => { for (let r = 0; r < rings; r++) for (let s = 0; s < spokes; s++) if (cells[r * spokes + s] === k) for (let f = 0; f < FINE; f++) { const a = s + f / FINE, b = s + (f + 1) / FINE; flat(at(r, a), at(r + 1, a), at(r + 1, b)); if (r) flat(at(r, a), at(r + 1, b), at(r, b)); } });
      span(() => { for (const l of p.loops) band(all, l); });
      span(() => { const q = p.runs; for (let i = 0; i < q.length; i += 4) { const dx = q[i + 2] - q[i], dy = q[i + 3] - q[i + 1], l = Math.hypot(dx, dy); if (!l) continue; const u = dx / l, w = dy / l, c = (end, s) => all.push(q[i + end * 2], q[i + 1 + end * 2], -w * s + (end ? u : -u), u * s + (end ? w : -w), end * l, s); c(0, 1); c(0, -1); c(1, 1); c(1, 1); c(0, -1); c(1, -1); } });
      span(() => { for (let i = 0; i < p.skin.length; i += 2) for (const [s, t] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) all.push(p.skin[i], p.skin[i + 1], s, t, s, t); });
      return spans; });
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STATIC_DRAW);
    ['p', 'n', 'e'].forEach((name, i) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, FLOATS * 4, i * 8); });
    return { vao, spans, size };
  }
  return (cut, i, v, { a, grid, close, inks, from = [0, 0], to = from, W, H }) => {
    let m = made.get(cut); if (!m) made.set(cut, m = build(cut));
    const k = v.k * v.dpr, draw = (kind, alpha) => { const [first, n] = m.spans[i][kind]; if (!n || alpha < 0.004) return; gl.uniform1i(U.kind, kind); gl.uniform1f(U.a, alpha); gl.drawArrays(gl.TRIANGLES, first, n); };
    gl.useProgram(prog); gl.bindVertexArray(m.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniformMatrix3x2fv(U.view, false, [k * v.sc, k * v.ss, -k * v.ss, k * v.sc, v.dpr * v.ox, v.dpr * v.oy]);
    gl.uniform2f(U.size, W, H); gl.uniform2f(U.from, ...from); gl.uniform2f(U.to, ...to); gl.uniform1f(U.px, k); gl.uniform1f(U.dpr, v.dpr); gl.uniform1f(U.grain, m.size); gl.uniform3f(U.ink, ...inks[0]); gl.uniform3f(U.ink2, ...(inks[1] ?? inks[0])); gl.uniform1i(U.dotted, close ? 1 : 0);
    draw(FILL, 0.13 * a); draw(SKIN, (close ? 0.3 : 0.26) * a * Math.max(0, Math.min(1, (9 - v.z) / 4))); if (grid) draw(LINE, (close ? 0.95 : 0.8) * a); draw(EDGE, a);
  };
}
