// The film look (docs/engine.md, "The film look"): what makes a drawn scene look filmed. The scene is drawn into a picture of bright
// light, then: what lies behind the focus goes soft, with lamps as round discs of light (bokeh); what is bright spreads a wide glow;
// and the whole is developed like film: highlights roll off, a tint in the shadows, darker corners, a little grain.
//
//   const film = createFilm(stage, { focus, reach, blur, glow, from, light, dark, grain, shade, lean })
//     lean: true: for a phone: light in half the memory (11 bits a colour, no see-through) and two samples a pixel instead of four. Its graphics chip works on small tiles, and what does not fit in one it draws in more rounds
//     film.draw()                 instead of stage.draw(): give the scene a background, the canvas is not see-through
//     film.set({ focus: 9 })      any of them, at any time:
//        focus   how far off everything is still sharp (world units from the eye), reach: how much further until it is as soft as it gets
//        blur    how soft that is: the radius of a disc, as a share of the picture's height
//        glow    how strong the glow is, from: how bright a thing must be to have one
//        tint    the light's colour as the film sees it [r, g, b], pale: how much of its colour a bright spot loses, as film does
//        light   the exposure; dark: how much darker the corners; grain: how much grain; shade: a tint for the shadows [r, g, b]
//     film.on = false             the plain picture (still developed), to compare
//     film.dispose()
// Only what is BEHIND the focus goes soft: a thing in front of it stays sharp (nothing needed that yet).
// The soft picture and the glow are worked out at half the size and less, so they cost a phone little. Light is picked softly and from all
// pixels, so that a thin bright line does not flash (docs/engine.md, "Nothing flickers" has the story).
import * as THREE from 'three';

const TAPS = 28, STEPS = 6; // points in a disc of blur; how often the glow is halved
export const FILM = { focus: 10, reach: 14, blur: 0.012, glow: 0.12, from: 1, light: 1, tint: [1, 1, 1], pale: 0, dark: 0.35, grain: 0.035, shade: [0, 0, 0] };

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// light that is no number (a shader that divided by nothing, one pixel in one frame): spread by the glow it would black out half the picture
const BROKEN = 'bool broken(vec3 c) { return isnan(c.r) || isnan(c.g) || isnan(c.b); }';
const HALF = `${BROKEN} uniform sampler2D tPic; uniform highp sampler2D tDepth; uniform vec2 uPixel, uEye; uniform float uFocus, uReach; varying vec2 vUv;
  float soft(vec2 at) { float d = texture2D(tDepth, at).x, z = uEye.x * uEye.y / (uEye.y - d * (uEye.y - uEye.x)); return smoothstep(uFocus, uFocus + uReach, z); }
  void main() { // four pixels into one, each with how soft it is to be; a very bright one counts less, so it does not flash
    vec3 sum = vec3(0.0); float all = 0.0, least = 1.0;
    for (int i = 0; i < 4; i++) { vec2 at = vUv + uPixel * (vec2(float(i % 2), float(i / 2)) - 0.5);
      vec3 c = texture2D(tPic, at).rgb; least = min(least, soft(at)); if (broken(c)) continue; c = clamp(c, 0.0, 40.0); float k = 1.0 / (1.0 + max(c.r, max(c.g, c.b))); sum += c * k; all += k; }
    gl_FragColor = vec4(sum / max(all, 1e-4), least); }`;
const DISC = `uniform sampler2D tPic; uniform vec2 uRound; varying vec2 vUv;
  void main() { // points on a sunflower's spiral; one that is sharper than it lies far takes no part, so nobody's outline smears into what is behind
    vec4 mid = texture2D(tPic, vUv); vec3 sum = mid.rgb; float all = 1.0;
    if (mid.a > 0.01) { vec2 far = uRound * mid.a; vec4 c; float k;
${Array.from({ length: TAPS - 1 }, (_, n) => { const r = Math.sqrt((n + 1) / TAPS), a = (n + 1) * 2.39996, f = (x) => x.toFixed(6); return `c = texture2D(tPic, vUv + vec2(${f(Math.cos(a) * r)}, ${f(Math.sin(a) * r)}) * far); k = smoothstep(${f(r - 0.3)}, ${f(r)}, c.a / mid.a) * step(0.01, c.a); sum += c.rgb * k; all += k;`; }).join('\n')} }
    gl_FragColor = vec4(sum / all, mid.a); }`;
const PICK = `uniform sampler2D tPic; uniform vec2 uPixel; uniform float uFrom; varying vec2 vUv;
  void main() { vec3 sum = vec3(0.0); float all = 0.0;
    for (int i = 0; i < 4; i++) { vec3 c = texture2D(tPic, vUv + uPixel * (vec2(float(i % 2), float(i / 2)) * 2.0 - 1.0)).rgb; float k = 1.0 / (1.0 + max(c.r, max(c.g, c.b))); sum += c * k; all += k; }
    vec3 c = sum / all; float v = max(c.r, max(c.g, c.b)), knee = uFrom * 0.6, s = clamp(v - uFrom + knee, 0.0, 2.0 * knee);
    gl_FragColor = vec4(c * max(s * s / (4.0 * knee + 1e-4), v - uFrom) / max(v, 1e-4), 1.0); }`;
const DOWN = `uniform sampler2D tPic; uniform vec2 uPixel; varying vec2 vUv;
  void main() { vec3 c = texture2D(tPic, vUv).rgb * 4.0; for (int i = 0; i < 4; i++) c += texture2D(tPic, vUv + uPixel * (vec2(float(i % 2), float(i / 2)) * 2.0 - 1.0)).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }`;
const UP = `uniform sampler2D tPic; uniform vec2 uPixel; uniform float uPart; varying vec2 vUv;
  void main() { vec3 c = texture2D(tPic, vUv).rgb * 4.0;
    for (int i = 0; i < 4; i++) { vec2 d = vec2(float(i % 2), float(i / 2)) * 2.0 - 1.0; c += texture2D(tPic, vUv + uPixel * d).rgb; c += texture2D(tPic, vUv + uPixel * (i < 2 ? vec2(d.x, 0.0) : vec2(0.0, d.x))).rgb * 2.0; }
    gl_FragColor = vec4(c / 16.0 * uPart, 1.0); }`;
const DEVELOP = `${BROKEN} uniform sampler2D tPic, tSoft, tGlow; uniform float uGlow, uLight, uDark, uWide, uOn; uniform vec3 uShade, uTint; uniform float uPale; varying vec2 vUv;
  vec3 aces(vec3 v) { v = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v;
    v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
    return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * v, 0.0, 1.0); }
  void main() {
    vec3 c = texture2D(tPic, vUv).rgb; if (broken(c)) c = uOn > 0.5 ? texture2D(tSoft, vUv).rgb : vec3(0.0); c = min(c, vec3(1000.0));
    if (uOn > 0.5) { vec4 s = texture2D(tSoft, vUv); c = mix(c, s.rgb, smoothstep(0.02, 0.2, s.a)); c += texture2D(tGlow, vUv).rgb * uGlow; }
    if (uOn > 0.5) { vec2 q = (vUv - 0.5) * vec2(min(1.0, uWide), 1.0); c *= 1.0 - uDark * smoothstep(0.1, 0.75, length(q) * 1.25); c += uShade; }
    c = aces(c * uTint * uLight / 0.6); float v = dot(c, vec3(0.3, 0.55, 0.15)); c = mix(c, vec3(v) * mix(vec3(1.0), uTint, 0.5), uPale * smoothstep(0.02, 0.6, v)); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
    gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); }`;
// the last step, on the developed picture: edges are smoothed along their own direction, then the grain. The four samples a pixel has are mixed as bright light, before
// it is developed: beside a lamp the brightest one wins and the edge was a stair again (Phex: "looks a bit sharp in edges")
const SMOOTH = `uniform sampler2D tPic; uniform vec2 uPixel; uniform float uGrain, uTime, uOn; varying vec2 vUv;
  float noise(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    vec4 m = texture2D(tPic, vUv); float a = texture2D(tPic, vUv + uPixel * vec2(-1.0, -1.0)).a, b = texture2D(tPic, vUv + uPixel * vec2(1.0, -1.0)).a, d = texture2D(tPic, vUv + uPixel * vec2(-1.0, 1.0)).a, e = texture2D(tPic, vUv + uPixel).a;
    float lo = min(m.a, min(min(a, b), min(d, e))), hi = max(m.a, max(max(a, b), max(d, e))); vec3 c = m.rgb;
    if (hi - lo > max(0.03, hi * 0.1)) {
      vec2 way = vec2((d + e) - (a + b), (a + d) - (b + e)); float k = 1.0 / (min(abs(way.x), abs(way.y)) + max((a + b + d + e) * 0.03, 0.008)); way = clamp(way * k, -8.0, 8.0) * uPixel;
      vec4 s = 0.5 * (texture2D(tPic, vUv - way / 6.0) + texture2D(tPic, vUv + way / 6.0)), l = s * 0.5 + 0.25 * (texture2D(tPic, vUv - way * 0.5) + texture2D(tPic, vUv + way * 0.5)); c = l.a < lo || l.a > hi ? s.rgb : l.rgb; }
    if (uOn > 0.5) c += (noise(gl_FragCoord.xy + fract(uTime) * 911.0) - 0.5) * uGrain;
    gl_FragColor = vec4(c, 1.0); }`;

// light in 11 bits a colour, where the graphics card can draw into it: half the memory of half floats
export function leanLight(three) { return three.extensions.has('EXT_color_buffer_float') ? { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' } : { type: THREE.HalfFloatType }; }

export function createFilm(stage, { lean = false, ...given } = {}) {
  const { three } = stage, O = { ...FILM, ...given }, size = new THREE.Vector2();
  const half = { type: THREE.HalfFloatType, depthBuffer: false }, target = (o = half) => new THREE.WebGLRenderTarget(1, 1, o);
  const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType), thin = lean ? leanLight(three) : { type: THREE.HalfFloatType }, picture = target({ ...thin, samples: lean ? 2 : 4, depthTexture: depth });
  const small = target(), soft = target(), glow = Array.from({ length: STEPS }, () => target({ ...thin, depthBuffer: false })), done = target({ depthBuffer: false });
  const pass = (fragmentShader, uniforms, more) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, ...more });
  const px = () => new THREE.Vector2(1, 1);
  const P = {
    half: pass(HALF, { tPic: picture.texture, tDepth: depth, uPixel: px(), uEye: px(), uFocus: 1, uReach: 1 }), disc: pass(DISC, { tPic: small.texture, uRound: px() }),
    pick: pass(PICK, { tPic: soft.texture, uPixel: px(), uFrom: 1 }), down: pass(DOWN, { tPic: null, uPixel: px() }),
    up: pass(UP, { tPic: null, uPixel: px(), uPart: 1 }, { blending: THREE.AdditiveBlending, transparent: true }),
    develop: pass(DEVELOP, { tPic: picture.texture, tSoft: soft.texture, tGlow: glow[0].texture, uGlow: 0, uLight: 1, uDark: 0, uWide: 1, uOn: 1, uShade: new THREE.Vector3(), uTint: new THREE.Vector3(1, 1, 1), uPale: 0 }),
    smooth: pass(SMOOTH, { tPic: done.texture, uPixel: px(), uGrain: 0, uTime: 0, uOn: 1 }),
  };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), room = new THREE.Scene(), eye = new THREE.Camera(); sheet.frustumCulled = false; room.add(sheet);
  let w = 0, h = 0;
  const run = (m, to) => { sheet.material = m; three.setRenderTarget(to); three.render(room, eye); };
  function fit() {
    three.getDrawingBufferSize(size); if (size.x === w && size.y === h) return; w = size.x; h = size.y;
    const of = (k) => [Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))];
    picture.setSize(w, h); done.setSize(w, h); small.setSize(...of(2)); soft.setSize(...of(2)); glow.forEach((g, i) => g.setSize(...of(4 << i)));
  }
  const film = {
    on: true, options: O, set(more) { Object.assign(O, more); },
    draw(scene = stage.scene, cam = stage.cam) {
      if (stage.lost) return; fit();
      const clears = three.autoClear, U = (m) => P[m].uniforms;
      three.setRenderTarget(picture); three.render(scene, cam);
      if (film.on) {
        U('half').uPixel.value.set(1 / w, 1 / h); U('half').uEye.value.set(cam.near, cam.far); U('half').uFocus.value = O.focus; U('half').uReach.value = O.reach; run(P.half, small);
        U('disc').uRound.value.set(O.blur * h / w, O.blur); run(P.disc, soft);
        U('pick').uPixel.value.set(0.5 / small.width, 0.5 / small.height); U('pick').uFrom.value = O.from; run(P.pick, glow[0]);
        for (let i = 1; i < STEPS; i++) { U('down').tPic.value = glow[i - 1].texture; U('down').uPixel.value.set(1 / glow[i - 1].width, 1 / glow[i - 1].height); run(P.down, glow[i]); }
        three.autoClear = false; // each step is added to the finer one under it
        for (let i = STEPS - 1; i > 0; i--) { U('up').tPic.value = glow[i].texture; U('up').uPixel.value.set(1 / glow[i].width, 1 / glow[i].height); U('up').uPart.value = 0.9; run(P.up, glow[i - 1]); }
        three.autoClear = clears;
      }
      const D = U('develop'); D.uGlow.value = O.glow; D.uLight.value = O.light; D.uDark.value = O.dark; D.uWide.value = w / h; D.uOn.value = film.on ? 1 : 0; D.uShade.value.set(...O.shade); D.uTint.value.set(...O.tint); D.uPale.value = O.pale;
      run(P.develop, done); const Z = U('smooth'); Z.uPixel.value.set(1 / w, 1 / h); Z.uGrain.value = O.grain; Z.uTime.value = performance.now() / 1000; Z.uOn.value = D.uOn.value; run(P.smooth, null);
    },
    dispose() { for (const m of Object.values(P)) m.dispose(); for (const t of [picture, small, soft, done, ...glow]) t.dispose(); depth.dispose(); sheet.geometry.dispose(); },
  };
  return film;
}
