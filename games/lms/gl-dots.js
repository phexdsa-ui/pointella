// Last Man Standing: the map's dots on the GPU (WebGL2), docs/lms/performance.md "Dots on the GPU".
// The drawing code stays as it is: it draws on a stand-in for its 2D context. A filled path made
// only of whole circles in a plain colour (or a soft glow: a radial gradient from a colour to clear)
// becomes dots in one list, drawn in the order they came, in one instanced draw on a WebGL2 canvas
// under the map. Everything else (text, lines, pictures, other shapes) goes on to the real 2D
// canvas, which is cleared see-through every frame and lies on top: so it shows over all dots.
//
//   const gd = glDots(glCanvas)        null when WebGL2 is not there (then draw on 2D as before)
//   const c = gd.wrap(ctx2d)           the stand-in: give it to the drawing code instead of ctx2d
//   gd.begin(W, H, dpr, clearColour)   at the start of a frame (CSS px, '#rrggbb')
//   gd.end()                           draws the frame's dots
//   gd.off = true                      its canvas is put away (the system in 3D is there): all goes to the 2D context
//   gd.count                           dots drawn the last frame; gd.lost: the context went away
//   c.glGlow(x, y, r, [r, g, b], a)    a soft dot added on (like 'lighter'), for models drawn dot by dot (struct-art.js)
//   gd.setShips(painter)               the 3D ships (ship-art.js shipPainter): from then on c.glShip draws them
//   c.glShip(ship, x, y, half)         one, half its length, in its place among the dots; gd.pics: how many the last
//                                      frame; c.glShips(): they are there
//   gd.setFx(painter)                  the monsters' effects (fx-gl.js fxPainter): from then on c.glFx draws them
//   c.glFx(effect)                     one, in its place too; gd.fx: how many the last frame; c.glFxOn(): they are there
//   gd.setWorlds(painter)              suns, planets and rocks (world-gl.js worldPainter): once it is ready, c.glWorld and c.glRock draw them
//   c.glWorld({ x, y, r, ... })        one, in CSS px, in its place among the dots; c.glWorldsOn(): they are there; gd.worlds, gd.rocks: how many the last frame
//   c.glWay({ x, y, r, ky, ... })      what lies round a star (world-gl.js), where the painter has it; c.glMist(x, y, r, [r, g, b], a): a soft patch of colour
//   gd.aside(canvas2d, W, H, dpr, clear, draw)   a small picture of its own for a 2D canvas on the page, before begin(): draw() draws it on the stand-in. It is read
//                                      back without holding the phone up, so it is there some frames later: true when this call began one
//   gd.setSky(painter)                 what lies behind it all (sky-gl.js skyPainter); gd.sky.view = { x, y, z } each frame it shall show
//   c.glDot(x, y, r, [r, g, b, a])     a plain dot, for models drawn dot by dot (looks.js rocks); c.glOn(): the GPU is there
import { ROOM } from './ship-art.js';
import { program } from '../../src/engine/program.js';

const VS = `#version 300 es
in vec2 corner;            // the quad, -1..1
in vec4 dot;               // x, y (device px), radius (device px), soft (0: sharp, 1: glow, 2: a glow added on)
in vec4 colour;
uniform vec2 size;
out vec2 uv; out float rad; out float soft; out vec4 col;
void main() {
  float r = dot.z + 1.0;   // a pixel round it for the soft edge
  vec2 p = dot.xy + corner * r;
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0);
  uv = corner * r; rad = dot.z; soft = dot.w; col = colour;
}`;
const FS = `#version 300 es
precision highp float;     // distances in px: a phone's 16 bit floats can't square more than 255, and a wider glow was a square there
in vec2 uv; in float rad; in float soft; in vec4 col;
out vec4 o;
void main() {
  float d = length(uv);
  float a = clamp(rad - d + 0.5, 0.0, 1.0);
  if (soft > 1.5) {   // a glow added on (struct-art.js's sprite): white heart, its colour, fading out; alpha 0 adds
    float u = d / rad;
    vec3 c = mix(vec3(1.0), col.rgb, clamp(u / 0.18, 0.0, 1.0));
    float g = u < 0.18 ? 1.0 : u < 0.45 ? mix(1.0, 0.35, (u - 0.18) / 0.27) : mix(0.35, 0.0, (u - 0.45) / 0.55);
    g *= col.a * clamp(rad - d + 0.5, 0.0, 1.0);
    if (g <= 0.0) discard;
    o = vec4(c * g, 0.0);
    return;
  }
  if (soft > 0.5) a *= max(0.0, 1.0 - d / rad);
  if (a <= 0.0) discard;
  o = vec4(col.rgb * col.a * a, col.a * a);   // premultiplied
}`;

// The 3D ships: each frame ship-art.js draws them all on one sheet, then each square of it is laid in its ship's place.
const PIC_VS = `#version 300 es
in vec2 corner;
in vec4 place;             // x, y, half its square (device px), see-through
in vec4 cell;              // its square on the sheet
uniform vec2 size;
out vec2 uv; out float a;
void main() {
  vec2 p = place.xy + corner * place.z;
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0.0, 1.0);
  uv = mix(cell.xy, cell.zw, corner * 0.5 + 0.5); a = place.w;
}`;
const PIC_FS = `#version 300 es
precision highp float;
in vec2 uv; in float a;
uniform sampler2D sheet;
out vec4 o;
void main() { o = texture(sheet, uv) * a; }`;
const PIC = 8;       // floats a ship: x, y, half, see-through, its square

const STRIDE = 20;   // 4 floats + 4 bytes a dot
const TAU = Math.PI * 2;

// '#rgb', '#rrggbb', 'rgb()', 'rgba()' -> [r, g, b, a] (0..255, a 0..1); anything else null (drawn on 2D)
const COLOURS = new Map();
export function parseColour(s) {
  if (typeof s !== 'string') return null;
  let c = COLOURS.get(s);
  if (c !== undefined) return c;
  c = null;
  const t = s.trim();
  let m;
  if ((m = /^#([0-9a-f]{6})$/i.exec(t))) { const v = parseInt(m[1], 16); c = [v >> 16 & 255, v >> 8 & 255, v & 255, 1]; }
  else if ((m = /^#([0-9a-f]{3})$/i.exec(t))) { const v = m[1]; c = [0, 1, 2].map((i) => parseInt(v[i] + v[i], 16)).concat(1); }
  else if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(t))) c = [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
  if (COLOURS.size > 4000) COLOURS.clear();
  COLOURS.set(s, c);
  return c;
}

export function glDots(canvas) {
  if (canvas.__glDots) return canvas.__glDots;
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: true, alpha: false });
  if (!gl) return null;
  const prog = program(gl, VS, FS);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aCorner = gl.getAttribLocation(prog, 'corner'), aDot = gl.getAttribLocation(prog, 'dot'), aCol = gl.getAttribLocation(prog, 'colour');
  gl.enableVertexAttribArray(aCorner); gl.vertexAttribPointer(aCorner, 2, gl.FLOAT, false, 0, 0);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  gl.enableVertexAttribArray(aDot); gl.vertexAttribPointer(aDot, 4, gl.FLOAT, false, STRIDE, 0); gl.vertexAttribDivisor(aDot, 1);
  gl.enableVertexAttribArray(aCol); gl.vertexAttribPointer(aCol, 4, gl.UNSIGNED_BYTE, true, STRIDE, 16); gl.vertexAttribDivisor(aCol, 1);
  const uSize = gl.getUniformLocation(prog, 'size');
  let pic = null, pics = [], cuts = [];   // the ships' painter and program once setShips was called; this frame's ships; [dots before it, 'pic', 'fx', 'world' or 'rock', the first one] for each run of them
  let fxp = null, fxs = [], wp = null, worlds = [], rocks = [], ways = [], beside = false, reading = null;

  let buf = new ArrayBuffer(STRIDE * 8192), F = new Float32Array(buf), U = new Uint8Array(buf), n = 0, cap = 8192, bufBytes = 0;
  const grow = () => { const nb = new ArrayBuffer(buf.byteLength * 2); new Uint8Array(nb).set(U); buf = nb; F = new Float32Array(buf); U = new Uint8Array(buf); cap *= 2; };
  const put = (x, y, r, soft, c, a) => {
    if (n === cap) grow();
    const f = n * 5, u = f * 4 + 16;
    F[f] = x; F[f + 1] = y; F[f + 2] = r; F[f + 3] = soft;
    U[u] = c[0]; U[u + 1] = c[1]; U[u + 2] = c[2]; U[u + 3] = Math.max(0, Math.min(255, Math.round(c[3] * a * 255)));
    n++;
  };

  const gd = { gl, count: 0, pics: 0, fx: 0, worlds: 0, rocks: 0, lost: false, canvas };
  gd.setShips = (painter) => {
    if (pic || gd.lost) return;
    const p = program(gl, PIC_VS, PIC_FS);
    const va = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(va);
    const at = (name) => gl.getAttribLocation(p, name), ac = at('corner');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(ac); gl.vertexAttribPointer(ac, 2, gl.FLOAT, false, 0, 0);
    const per = [[at('place'), 4, 0], [at('cell'), 4, 16]];
    for (const [a] of per) { gl.enableVertexAttribArray(a); gl.vertexAttribDivisor(a, 1); }
    pic = { p, va, buffer, per, painter, size: gl.getUniformLocation(p, 'size') };
    gl.bindVertexArray(vao);
  };
  gd.setFx = (painter) => { if (!fxp && !gd.lost) fxp = painter; gl.bindVertexArray(vao); };
  gd.setWorlds = (make) => { if (!wp && !gd.lost) gd.worldArt = wp = make(gl); gl.bindVertexArray(vao); };
  gd.setSky = (make) => { if (!gd.sky && !gd.lost) gd.sky = make(gl); gl.bindVertexArray(vao); };
  const drawDots = (from, to) => {
    if (to <= from) return;
    gl.useProgram(prog); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.vertexAttribPointer(aDot, 4, gl.FLOAT, false, STRIDE, from * STRIDE); gl.vertexAttribPointer(aCol, 4, gl.UNSIGNED_BYTE, true, STRIDE, from * STRIDE + 16);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
  };
  const drawPics = (from, to) => {
    gl.useProgram(pic.p); gl.bindVertexArray(pic.va); gl.bindBuffer(gl.ARRAY_BUFFER, pic.buffer);
    for (const [a, len, off] of pic.per) gl.vertexAttribPointer(a, len, gl.FLOAT, false, PIC * 4, from * PIC * 4 + off);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gd.lost = true; });
  let W = 0, H = 0;
  gd.begin = (w, h, dpr, clear) => {
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    W = cw; H = ch; n = 0; pics = []; fxs = []; worlds = []; rocks = []; ways = []; cuts = [];
    const c = parseColour(clear) ?? [0, 0, 0, 1];
    gl.viewport(0, 0, cw, ch); gl.clearColor(c[0] / 255, c[1] / 255, c[2] / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  };
  gd.end = () => {
    if (!beside) { gd.count = n; gd.pics = pics.length; gd.fx = fxs.length; gd.worlds = worlds.length; gd.rocks = rocks.length; gd.ways = ways.length; }
    if (gd.sky?.view && !gd.lost) { gd.sky.draw(W, H, gd.sky.view, performance.now() / 1000); gd.sky.view = null; }
    if ((!n && !cuts.length) || gd.lost) return;
    let sheet = null;
    if (pics.length) { sheet = pic.painter.sheet(pics); gl.viewport(0, 0, W, H); }
    gl.useProgram(prog); gl.bindVertexArray(vao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform2f(uSize, W, H);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    if (buf.byteLength !== bufBytes) { gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); bufBytes = buf.byteLength; }
    if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, U, 0, n * STRIDE);
    if (!cuts.length) { drawDots(0, n); return; }
    if (fxs.length) fxp.load(fxs);
    if (worlds.length || rocks.length || ways.length) wp.load(worlds, rocks, W, H, performance.now(), ways, beside);
    // the ships and effects in their place: the dots before one, then it (and those right after it), then the dots after
    if (pics.length) {
      gl.bindBuffer(gl.ARRAY_BUFFER, pic.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pics.flatMap((s) => [s.x, s.y, s.half * ROOM, s.a, ...s.cell])), gl.DYNAMIC_DRAW);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sheet);
      gl.useProgram(pic.p); gl.uniform2f(pic.size, W, H);
    }
    let dots = 0;
    cuts.forEach(([d, what, from], i) => {
      drawDots(dots, d); dots = d;
      const next = cuts.slice(i + 1).find((c) => c[1] === what)?.[2];
      if (what === 'pic') drawPics(from, next ?? pics.length); else if (what === 'fx') fxp.draw(from, next ?? fxs.length, W, H); else if (what === 'way') wp.drawWays(from, next ?? ways.length); else if (what === 'world') wp.drawWorlds(from, next ?? worlds.length); else wp.drawRocks(from, next ?? rocks.length);
    });
    drawDots(dots, n);
  };

  // a picture for somewhere else: drawn into this canvas's corner, copied on the graphics card and fetched once it is there
  gd.aside = (c2, w, h, dpr, clear, draw) => {
    if (gd.lost) return false;
    if (reading) { const s = gl.clientWaitSync(reading.sync, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return false;
      const { buffer, W: pw, H: ph, c: to } = reading; gl.deleteSync(reading.sync); reading = null; const got = new Uint8Array(pw * ph * 4), img = new ImageData(pw, ph); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, got); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(buffer);
      for (let y = 0; y < ph; y++) img.data.set(got.subarray(y * pw * 4, (y + 1) * pw * 4), (ph - 1 - y) * pw * 4);   // it comes upside down
      if (s !== gl.WAIT_FAILED && to.canvas.width === pw && to.canvas.height === ph) to.putImageData(img, 0, 0); }
    if (!draw) return false;
    const pw = Math.min(canvas.width, Math.round(w * dpr)), ph = Math.min(canvas.height, Math.round(h * dpr)); if (!pw || !ph) return false;
    beside = true; gd.begin(canvas.width / dpr, canvas.height / dpr, dpr, clear); draw(); gd.end(); beside = false;
    const buffer = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.bufferData(gl.PIXEL_PACK_BUFFER, pw * ph * 4, gl.STREAM_READ); gl.readPixels(0, canvas.height - ph, pw, ph, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    reading = { sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), buffer, W: pw, H: ph, c: c2 }; gl.flush(); return true;
  };

  // the stand-in for a 2D context: forwards everything, keeps the path, and on fill() sends whole
  // circles in a plain colour (or a glow) to the dot list instead
  gd.wrap = (real) => {
    const w = {};
    const proto = Object.getPrototypeOf(real);
    for (const k of Object.getOwnPropertyNames(proto)) {
      const d = Object.getOwnPropertyDescriptor(proto, k);
      if (k === 'constructor') continue;
      if (typeof d.value === 'function') w[k] = (...a) => real[k](...a);
      else if (d.get) Object.defineProperty(w, k, { get: () => real[k], set: (v) => { real[k] = v; }, enumerable: true, configurable: true });
    }
    // State kept here too: reading or setting fillStyle on a 2D context parses a colour every time, which cost
    // more than the dots saved. fillStyle reaches the real context only before something is drawn there.
    let fs = real.fillStyle, fsReal = fs, ga = real.globalAlpha, plain = true, m = real.getTransform(), mDirty = false;
    const stack = [];
    const sync = () => { if (fs !== fsReal) { real.fillStyle = fs; fsReal = fs; } };
    Object.defineProperty(w, 'fillStyle', { get: () => fs, set: (v) => { fs = v; } });
    Object.defineProperty(w, 'globalAlpha', { get: () => ga, set: (v) => { if (v >= 0 && v <= 1) { ga = v; real.globalAlpha = v; } } });
    const blendSet = (k) => Object.defineProperty(w, k, { get: () => real[k], set: (v) => { real[k] = v; plain = real.globalCompositeOperation === 'source-over' && !real.shadowBlur; } });
    blendSet('globalCompositeOperation'); blendSet('shadowBlur');
    w.save = () => { stack.push([fs, ga, plain]); real.save(); };
    w.restore = () => { real.restore(); fsReal = real.fillStyle; const q = stack.pop(); if (q) [fs, ga, plain] = q; mDirty = true; };
    for (const k of ['setTransform', 'resetTransform', 'transform', 'translate', 'rotate', 'scale']) w[k] = (...a) => { real[k](...a); mDirty = true; };
    for (const k of ['fillText', 'fillRect']) w[k] = (...a) => { sync(); return real[k](...a); };
    // the path, flat: circles as x, y, r (whole ones only); any other op makes it a 2D path, kept to be drawn there
    let ops = [], circ = [], circles = true;
    const glowC = [0, 0, 0, 1];
    for (const k of ['lineTo', 'ellipse', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo']) w[k] = (...a) => { ops.push(k, a); circles = false; };
    w.moveTo = (x, y) => { ops.push('moveTo', [x, y]); };
    w.arc = (x, y, r, a0, a1, ccw) => { ops.push('arc', [x, y, r, a0, a1, ccw]); if (Math.abs(a1 - a0) >= 6.28) circ.push(x, y, r); else circles = false; };
    w.beginPath = () => { ops = []; circ = []; circles = true; };
    const replay = () => { real.beginPath(); for (let i = 0; i < ops.length; i += 2) real[ops[i]](...ops[i + 1]); };
    // a radial gradient that is a glow (one centre, from a colour to the same colour clear) is noted
    w.createRadialGradient = (x0, y0, r0, x1, y1, r1) => {
      const gr = real.createRadialGradient(x0, y0, r0, x1, y1, r1), stops = [];
      const add = gr.addColorStop.bind(gr);
      gr.addColorStop = (o, c) => { add(o, c); stops.push([o, c]); };
      Object.defineProperty(gr, '__glow', { get: () => {
        if (x0 !== x1 || y0 !== y1 || r0 !== 0 || stops.length !== 2 || stops[0][0] !== 0 || stops[1][0] !== 1) return null;
        const a = parseColour(stops[0][1]), b = parseColour(stops[1][1]);
        return a && b && b[3] === 0 ? { x: x0, y: y0, r: r1, c: a } : null;
      } });
      return gr;
    };
    const on2d = (a) => { sync(); replay(); return real.fill(...a); };
    w.fill = (...a) => {
      if (a.length || gd.lost || gd.off || !circles || !circ.length || !plain) return on2d(a);
      const glow = typeof fs === 'object' ? fs.__glow : null, c = glow ? glow.c : parseColour(fs);
      if (!c || (glow && (circ.length !== 3 || circ[0] !== glow.x || circ[1] !== glow.y))) return on2d(a);
      if (mDirty) { m = real.getTransform(); mDirty = false; }
      const sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      for (let i = 0; i < circ.length; i += 3) { const x = circ[i], y = circ[i + 1]; put(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, circ[i + 2] * sc, glow ? 1 : 0, c, ga); }
    };
    // a soft dot added on (like 'lighter'), in CSS px under the current transform: struct-art.js's models
    let gs = 1, gm = null;   // the transform's scale, worked out once per transform
    const run = (what, at) => { const c = cuts.at(-1); if (!c || c[0] !== n || c[1] !== what) cuts.push([n, what, at]); };
    w.glOn = () => !gd.lost && !gd.off;
    w.glShips = () => !!pic && !gd.lost && !gd.off;
    w.glShip = (ship, x, y, half) => {
      if (mDirty) { m = real.getTransform(); mDirty = false; }
      if (gm !== m) { gm = m; gs = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
      run('pic', pics.length);
      pics.push({ ...ship, x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, half: half * gs, a: ga });
    };
    w.glFxOn = () => !!fxp && !gd.lost && !gd.off;
    w.glFx = (e) => {
      if (mDirty) { m = real.getTransform(); mDirty = false; }
      if (gm !== m) { gm = m; gs = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
      const px = (x, y) => m.a * x + m.c * y + m.e, py = (x, y) => m.b * x + m.d * y + m.f, { x, y, x2 = x, y2 = y, cx = x, cy = y } = e;
      run('fx', fxs.length);
      fxs.push({ kind: e.kind, x: px(x, y), y: py(x, y), x2: px(x2, y2), y2: py(x2, y2), cx: px(cx, cy), cy: py(cx, cy), w: e.w * gs, f: e.f ?? 0, t: e.t ?? 0, a: (e.a ?? 1) * ga, seed: e.seed ?? 0, rgb: e.rgb, own: e.own ?? 0 });
    };
    w.glWorldsOn = () => !!wp && !gd.lost && !gd.off && wp.ready();
    const big = (what, list) => (o) => {
      if (mDirty) { m = real.getTransform(); mDirty = false; }
      if (gm !== m) { gm = m; gs = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
      const l = list(); run(what, l.length); l.push({ ...o, x: m.a * o.x + m.c * o.y + m.e, y: m.b * o.x + m.d * o.y + m.f, r: o.r * gs });
    };
    w.glWorld = big('world', () => worlds); w.glRock = big('rock', () => rocks); w.glWay = big('way', () => ways);
    w.glDot = (x, y, r, c) => {
      if (mDirty) { m = real.getTransform(); mDirty = false; }
      if (gm !== m) { gm = m; gs = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
      put(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * gs, 0, c, ga);
    };
    w.glGlow = (x, y, r, rgb, a) => {
      if (mDirty) { m = real.getTransform(); mDirty = false; }
      if (gm !== m) { gm = m; gs = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
      glowC[0] = rgb[0]; glowC[1] = rgb[1]; glowC[2] = rgb[2];
      put(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * gs, 2, glowC, a * ga);
    };
    w.glMist = (x, y, r, rgb, a) => {
      if (mDirty) { m = real.getTransform(); mDirty = false; }
      if (gm !== m) { gm = m; gs = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
      glowC[0] = rgb[0]; glowC[1] = rgb[1]; glowC[2] = rgb[2];
      put(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * gs, 1, glowC, a * ga);
    };
    for (const k of ['stroke', 'clip', 'isPointInPath', 'isPointInStroke']) w[k] = (...a) => { sync(); replay(); return real[k](...a); };
    w.__real = real;
    return w;
  };
  canvas.__glDots = gd;
  return gd;
}
