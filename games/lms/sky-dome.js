// The space behind a star system in the System designer (src/engine/space.js, system-space.js): a dome round the eye. It is painted once: at
// once small, so that a finger on a dial sees it change, then the large one in strips, one a frame. The picture holds every direction (an
// octahedron laid flat, straight down in its middle).
//
//   const sky = createDome()         sky.mesh: put it in the scene
//   sky.set(look)                    skyLook of system-looks.js
//   sky.paint(three)                 every frame before it is drawn; sky.done: all of it is there
//   sky.picture(three, look, px)     a piece of one as a canvas, for a shelf
import * as THREE from 'three';
import { NOISE } from '../../src/engine/worlds.js';
import { DOTTED, SPACE, SPACES } from '../../src/engine/space.js';

const SMALL_SKY = 320, SIDE = 2048, STRIPS = 32, AT = 'vec3 at = vec3(fract(uWhat.y * 0.618), fract(uWhat.y * 0.414), fract(uWhat.y * 0.732)) * 40.0;';
export function createDome() {
  const U = { uWhat: { value: new THREE.Vector4() }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uForm: { value: new THREE.Vector4() }, uFlat: { value: 0 } }, show = { sheet: { value: null }, uMuch: { value: 0 }, uDots: { value: 0 }, uTurn: { value: 0 } };
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene(), pane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 q; uniform vec4 uWhat, uForm; uniform vec3 uA, uB; uniform float uFlat; ${NOISE}${SPACE}${DOTTED}
      void main() { ${AT} if (uWhat.x > 1.5 && uWhat.x < 2.5) at = vec3(0.0, 0.0, uWhat.y * 3.1); vec3 c;
        if (uFlat > 0.5) { vec2 g = q * 11.0; c = space(vec3(q * 1.25 / uWhat.w, 0.0) + at, uWhat.x, uA, uB, uForm); if (uFlat > 1.5) c = dotted(c, space(vec3((floor(g) + 0.5) / 11.0 * 1.25 / uWhat.w, 0.0) + at, uWhat.x, uA, uB, uForm), length(fract(g) - 0.5), 0.09); c *= uWhat.z; vec2 s = floor(q * 30.0); c += step(0.965, hash(vec3(s, 2.0))) * (1.0 - smoothstep(0.1, 0.35, length(fract(q * 30.0) - 0.5))); gl_FragColor = vec4(min(c, 1.0), 1.0); return; }
        vec3 d = vec3(q.x, abs(q.x) + abs(q.y) - 1.0, q.y); if (d.y > 0.0) d.xz = (1.0 - abs(d.zx)) * vec2(q.x < 0.0 ? -1.0 : 1.0, q.y < 0.0 ? -1.0 : 1.0); d = normalize(d); gl_FragColor = vec4(sqrt(space(d.xzy * 2.9 / uWhat.w + at, uWhat.x, uA, uB, uForm)), 1.0); }` })); scene.add(pane); pane.frustumCulled = false;
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ uniforms: show, side: THREE.BackSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec3 d; uniform float uTurn; void main() { float t = uTurn * 6.2831853; d = position; d.xz = mat2(cos(t), sin(t), -sin(t), cos(t)) * d.xz; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform sampler2D sheet; uniform float uMuch, uDots; const float PI = 3.14159265; ${DOTTED} float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 at(vec3 v) { v /= abs(v.x) + abs(v.y) + abs(v.z); vec2 q = v.y > 0.0 ? (1.0 - abs(v.zx)) * vec2(v.x < 0.0 ? -1.0 : 1.0, v.z < 0.0 ? -1.0 : 1.0) : v.xz; vec3 c = texture2D(sheet, q * 0.5 + 0.5).rgb; return c * c; }
      void main() { vec3 n = normalize(d), c = at(n);
        if (uDots > 0.0) { float rows = 330.0, lat = asin(clamp(n.y, -1.0, 1.0)) / PI + 0.5, row = min(floor(lat * rows), rows - 1.0), turn = ((row + 0.5) / rows - 0.5) * PI, cells = max(4.0, floor(2.0 * rows * cos(turn))), lon = (atan(n.z, n.x) / (2.0 * PI) + 0.5) * cells + mod(row, 2.0) * 0.5, w = clamp(fwidth(lat * rows), 0.02, 0.5) * 0.7, a = ((floor(lon) + 0.5 - mod(row, 2.0) * 0.5) / cells - 0.5) * 2.0 * PI;
          vec3 k = at(vec3(cos(a) * cos(turn), sin(turn), sin(a) * cos(turn))); c = mix(c, dotted(c, k, length(vec2(fract(lon) - 0.5, fract(lat * rows) - 0.5)), w), uDots); }
        gl_FragColor = vec4(max(c * uMuch + (hash2(gl_FragCoord.xy) - 0.5) / 255.0, 0.0), 0.0); }` })); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.visible = false;
  const sheet = (px) => new THREE.WebGLRenderTarget(px, px, { depthBuffer: false }), small = sheet(SMALL_SKY), large = sheet(SIDE); let want = null, is = '', done = -1, heard = null;   // done: -1 nothing yet, else strips of the large one
  const load = (look, flatly) => { U.uWhat.value.set(SPACES[look.kind].n, look.seed, look.much, look.size); U.uForm.value.set(...look.form); U.uA.value.set(...look.a); U.uB.value.set(...look.b); U.uFlat.value = flatly ? (look.dots > 0.5 ? 2 : 1) : 0; };
  function into(three, target, from = 0, n = 0) { const was = three.getRenderTarget(), auto = three.autoClear; three.autoClear = false; target.scissorTest = !!n; if (n) target.scissor.set(0, from, target.width, n); three.setRenderTarget(target); three.render(scene, flat); three.setRenderTarget(was); three.autoClear = auto; }
  return {
    mesh, get done() { return done === STRIPS; }, get look() { return want; },
    set(look) { want = look; show.uMuch.value = look.much; show.uDots.value = look.dots; show.uTurn.value = look.turn; mesh.visible = look.much > 0; const now = JSON.stringify([look.kind, look.seed, look.a, look.b, look.form, look.size]); if (now !== is) { is = now; done = -1; } },
    paint(three) {
      if (heard !== three) { heard = three; three.domElement.addEventListener('webglcontextrestored', () => { done = -1; }); } if (!want || !mesh.visible || done === STRIPS) return; load(want, false);
      if (done < 0) { into(three, small); show.sheet.value = small.texture; done = 0; return; } const h = SIDE / STRIPS; into(three, large, done * h, h); if (++done === STRIPS) show.sheet.value = large.texture;
    },
    // a piece of one as a canvas, for the shelf
    picture(three, look, px) { const t = sheet(px), d = new Uint8Array(px * px * 4), c = document.createElement('canvas'); c.width = c.height = px; load(look, true); into(three, t); three.readRenderTargetPixels(t, 0, 0, px, px, d); t.dispose(); const g = c.getContext('2d'), im = g.createImageData(px, px); for (let y = 0; y < px; y++) im.data.set(d.subarray((px - 1 - y) * px * 4, (px - y) * px * 4), y * px * 4); g.putImageData(im, 0, 0); return c; },
  };
}
