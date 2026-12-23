// The character renderer: lit glowing dots in 3D (WebGL2, no three.js).
//   surface dots  diffuse + specular + rim light
//   hair          strand light (Kajiya-Kay) along the strand direction
//   lights        glow on their own, a slow shimmer
//   lines         highlight lines that brighten where light catches the edge
// What hides what: a first pass draws the surface dots as bigger, invisible
// discs a little inside the surface (depth only), so no mesh is needed.
// The rig moves dots in the vertex shader (see sample.js rigWeights): jaw,
// lids, brows, mouth corners, gaze, head turn round the neck, breathing.

const RIG = `
uniform float uJaw, uBlink, uBrow, uSmile, uBreath, uLidDrop; uniform vec2 uGaze;
uniform mat3 uHeadR; uniform vec3 uPivot;
vec3 rigged(vec3 p, vec4 r) {
  p.y -= uJaw * 0.12 * r.x;
  if (r.y > 0.5 && r.y < 1.5) p.y -= uBlink * uLidDrop * r.y;
  if (r.y < -0.5) p.xy += uGaze * vec2(0.022, 0.016);
  if (r.y > 1.9) p.y += uSmile * 0.045 * (r.y - 2.0);
  p.y += uBrow * 0.035 * r.z;
  p.y += uBreath * 0.02;
  return mix(p, uPivot + uHeadR * (p - uPivot), r.w);
}`;

const VS = `#version 300 es
in vec3 aPos; in vec3 aDir; in vec3 aCol; in vec2 aKind; in vec4 aRig;
uniform mat4 uVP; uniform float uFocal, uTime, uSize;
uniform vec3 uEye, uKey0, uRim, uKeyCol, uRimCol;
${RIG}
out vec3 vCol; out float vGlow;
void main() {
  float kind = aKind.x;
  vec3 p = rigged(aPos, aRig);
  vec3 dir = mix(aDir, uHeadR * aDir, aRig.w);
  vec3 V = normalize(uEye - p);
  float sw = sin(uTime * 0.35) * 0.35;
  vec3 uKey = normalize(vec3(uKey0.x * cos(sw) - uKey0.z * sin(sw), uKey0.y, uKey0.x * sin(sw) + uKey0.z * cos(sw)));
  vec3 c;
  if (kind < 0.5) {
    vec3 N = normalize(dir);
    float d = max(dot(N, uKey), 0.0);
    vec3 H = normalize(uKey + V);
    float s = pow(max(dot(N, H), 0.0), 36.0);
    float r = pow(1.0 - max(dot(N, V), 0.0), 2.5) * max(dot(N, uRim) + 0.4, 0.0);
    c = aCol * (0.22 + 1.25 * pow(d, 1.2)) * uKeyCol + uKeyCol * s * 0.4 + uRimCol * r * 0.9;
  } else if (kind < 1.5) {
    vec3 T = normalize(dir);
    float tl = dot(T, uKey);
    float d = sqrt(max(1.0 - tl * tl, 0.0));
    vec3 H = normalize(uKey + V);
    float th = dot(T, H);
    float s1 = pow(sqrt(max(1.0 - th * th, 0.0)), 90.0);
    vec3 H2 = normalize(uKey + V + vec3(0.0, 0.25, 0.0));
    float th2 = dot(T, H2);
    float s2 = pow(sqrt(max(1.0 - th2 * th2, 0.0)), 30.0);
    vec3 HR = normalize(uRim + V);
    float tr = dot(T, HR);
    float sr = pow(sqrt(max(1.0 - tr * tr, 0.0)), 40.0);
    c = 0.5 * (aCol * (0.18 + 0.7 * d) * uKeyCol + uKeyCol * s1 * 0.5 + aCol * s2 * 0.9 + uRimCol * sr * 0.6);
  } else if (kind < 2.5) {
    c = aCol * (0.85 + 0.15 * sin(uTime * 3.0 + p.x * 20.0));
  } else {
    vec3 N = normalize(dir);
    float k = max(dot(N, uKey), 0.0), r = pow(1.0 - abs(dot(N, V)), 1.5);
    float run = 0.75 + 0.25 * sin(uTime * 2.0 - (p.y + p.x) * 6.0);
    c = aCol * (0.35 + 0.8 * k + 0.6 * r) * run;
  }
  vCol = c * (aRig.y < -0.5 ? 1.0 - uBlink : 1.0);
  vGlow = kind > 2.5 ? 2.0 : kind > 1.5 ? 1.0 : 0.0;
  gl_Position = uVP * vec4(p, 1.0);
  gl_PointSize = max(1.0, uSize * (kind > 2.5 ? 1.25 : kind > 1.5 ? 1.6 : 1.0) * uFocal / gl_Position.w);
}`;
const FS = `#version 300 es
precision mediump float;
in vec3 vCol; in float vGlow; out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0) discard;
  float a = exp(-d * (vGlow > 1.5 ? 3.0 : vGlow > 0.5 ? 2.5 : 4.0));
  float g = vGlow > 1.5 ? 1.0 : 0.9;
  o = vec4(vCol * a * g, a * g);
}`;
// depth splats: surface and hair dots only, pushed away from the eye, so a
// dot never hides itself but does hide what is behind its surface
const DVS = `#version 300 es
in vec3 aPos; in vec2 aKind; in vec4 aRig;
uniform mat4 uVP; uniform float uFocal, uSize, uInset; uniform vec3 uEye;
${RIG}
void main() {
  vec3 p = rigged(aPos, aRig);
  p += normalize(p - uEye) * uInset;
  gl_Position = aKind.x < 1.5 ? uVP * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = max(1.0, uSize * 2.6 * uFocal / gl_Position.w);
}`;
const DFS = `#version 300 es
precision mediump float; out vec4 o;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; if (dot(q, q) > 1.0) discard; o = vec4(0.0); }`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

export const STILL = { jaw: 0, blink: 0, brow: 0, smile: 0, breath: 0, gaze: [0, 0], lidDrop: 0.07, headR: [1, 0, 0, 0, 1, 0, 0, 0, 1], pivot: [0, 0, 0] };

// dots: decode() result. light: { key, rim, keyCol, rimCol }. Returns
// draw(camera, pose, time): camera { viewProjection, focal, position }.
export function createRenderer(gl, dots, { light, size = 0.022, inset = 0.06 }) {
  const prog = program(gl, VS, FS), dprog = program(gl, DVS, DFS);
  const buffers = [], moving = { aPos: [], aDir: [] }; // buffers of the dots' places and directions, for update()
  const vaos = [prog, dprog].map((pr) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    for (const [name, data, n] of [['aPos', dots.pos, 3], ['aDir', dots.dir, 3], ['aCol', dots.col, 3], ['aKind', dots.kind, 2], ['aRig', dots.rig, 4]]) {
      const loc = gl.getAttribLocation(pr, name);
      if (loc < 0) continue;
      const b = gl.createBuffer(); buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, moving[name] ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      moving[name]?.push(b);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
    }
    return vao;
  });
  gl.bindVertexArray(null);
  const n3 = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const loc = new Map();
  const U = (pr, name) => { const k = pr === prog ? name : 'd' + name; if (!loc.has(k)) loc.set(k, gl.getUniformLocation(pr, name)); return loc.get(k); };
  const rigUniforms = (pr, pose) => {
    gl.uniform1f(U(pr, 'uJaw'), pose.jaw); gl.uniform1f(U(pr, 'uBlink'), pose.blink); gl.uniform1f(U(pr, 'uBrow'), pose.brow);
    gl.uniform1f(U(pr, 'uSmile'), pose.smile); gl.uniform1f(U(pr, 'uBreath'), pose.breath); gl.uniform1f(U(pr, 'uLidDrop'), pose.lidDrop);
    gl.uniform2fv(U(pr, 'uGaze'), pose.gaze); gl.uniformMatrix3fv(U(pr, 'uHeadR'), false, pose.headR); gl.uniform3fv(U(pr, 'uPivot'), pose.pivot);
  };
  // Dots that move (a skeleton, src/chars/skin.js): new places and directions, same count.
  draw.update = (pos, dir) => {
    for (const [name, data] of [['aPos', pos], ['aDir', dir]]) for (const b of moving[name]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); }
  };
  draw.dispose = () => { for (const b of buffers) gl.deleteBuffer(b); for (const v of vaos) gl.deleteVertexArray(v); gl.deleteProgram(prog); gl.deleteProgram(dprog); };
  return draw;
  function draw(camera, pose = STILL, time = 0) {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
    // 1: depth splats
    gl.useProgram(dprog); gl.bindVertexArray(vaos[1]);
    gl.uniformMatrix4fv(U(dprog, 'uVP'), false, camera.viewProjection);
    gl.uniform1f(U(dprog, 'uFocal'), camera.focal); gl.uniform1f(U(dprog, 'uSize'), size); gl.uniform1f(U(dprog, 'uInset'), inset); gl.uniform3fv(U(dprog, 'uEye'), camera.position);
    rigUniforms(dprog, pose);
    gl.colorMask(false, false, false, false); gl.drawArrays(gl.POINTS, 0, dots.count); gl.colorMask(true, true, true, true);
    // 2: the dots, added up
    gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog); gl.bindVertexArray(vaos[0]);
    gl.uniformMatrix4fv(U(prog, 'uVP'), false, camera.viewProjection);
    gl.uniform1f(U(prog, 'uFocal'), camera.focal); gl.uniform1f(U(prog, 'uSize'), size);
    gl.uniform1f(U(prog, 'uTime'), time);
    gl.uniform3fv(U(prog, 'uEye'), camera.position);
    gl.uniform3fv(U(prog, 'uKey0'), n3(light.key)); gl.uniform3fv(U(prog, 'uRim'), n3(light.rim));
    gl.uniform3fv(U(prog, 'uKeyCol'), light.keyCol); gl.uniform3fv(U(prog, 'uRimCol'), light.rimCol);
    rigUniforms(prog, pose);
    gl.drawArrays(gl.POINTS, 0, dots.count);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  };
}
