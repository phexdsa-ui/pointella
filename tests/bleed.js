// The green test (docs/characters.md, "What swings"; Phex: "could we do a green color model test"): the body in bright green, the
// clothes in plain violet (inside: dark blue), no light, no pictures. Green where cloth should be is the body coming through.
//   const B = createBleed(three)
//     .look(scene, cam, { body, cloth, skip, w, h })   body, cloth: skinned meshes; skip: bone names that may touch the cloth (hands)
//        -> { bad, cloth, picture }   bad: pixels where the body lies in front of the cloth's outer side, but hardly (NEAR): it has come
//           through. cloth: pixels of cloth. picture: a canvas, the bad ones in red with a ring round each spot
import * as THREE from 'three';

const ARMS = /Forearm|Elbow|Hand|Thumb|Index|Mid|Ring|Pinky/, DEEP = 0.7; // an arm that is further behind the coat is on her other side
const NEAR = 0.45; // world units (she is 10 tall): further in front of the coat it is an arm or a leg that stands there rightly

const material = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uSkip: { value: new Float32Array(256) }, uKeep: { value: 0 } },
  vertexShader: `#include <skinning_pars_vertex>
    uniform float uSkip[256]; varying float vDeep, vSkip;
    void main() { vSkip = 0.0; for (int k = 0; k < 4; k++) vSkip += skinWeight[k] * uSkip[int(skinIndex[k])];
      #include <skinbase_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vDeep = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float vDeep, vSkip; uniform float uKeep; void main() { if ((uKeep > 0.5 && uKeep < 1.5 && vSkip < 0.5) || (uKeep > 1.5 && vSkip > 0.05)) discard; float d = clamp(vDeep / 64.0, 0.0, 0.9999) * 255.0; gl_FragColor = vec4(floor(d) / 255.0, fract(d), gl_FrontFacing ? 1.0 : 0.5, vSkip > 0.3 ? 0.5 : 1.0); }`,
});

export function createBleed(three) {
  const plain = material(), stopped = new Map(), of = (o) => { const s = o.userData.stop; if (!s) return plain; if (!stopped.has(s)) stopped.set(s, s.into(material())); return stopped.get(s); }; // cloth with a stop behind it (src/chars/backstop.js) keeps it
  function pass(scene, cam, show, skip, w, h, keep = 0) { // keep 1: only what hangs on the bones `skip`, 2: only the rest
    const bones = show[0].skeleton.bones; for (const M of new Set(show.map(of))) { M.uniforms.uKeep.value = keep; M.uniforms.uSkip.value.fill(0); bones.forEach((b, i) => { if (skip?.test(b.name) && i < 256) M.uniforms.uSkip.value[i] = 1; }); }
    const was = [], on = new Set(show); scene.traverse((o) => { if (o.isMesh || o.isPoints) { was.push([o, o.visible, o.material]); if (on.has(o)) { o.visible = true; o.material = of(o); } else o.visible = false; } });
    const T = new THREE.WebGLRenderTarget(w, h), bg = scene.background, env = three.shadowMap.enabled, clear = three.getClearColor(new THREE.Color()).clone(), alpha = three.getClearAlpha(), px = new Uint8Array(w * h * 4);
    scene.background = null; three.shadowMap.enabled = false; three.setClearColor(0, 0); three.setRenderTarget(T); three.clear(); three.render(scene, cam); three.readRenderTargetPixels(T, 0, 0, w, h, px);
    three.setRenderTarget(null); three.setClearColor(clear, alpha); three.shadowMap.enabled = env; scene.background = bg; T.dispose(); for (const [o, v, m] of was) { o.visible = v; o.material = m; }
    return px;
  }
  return { look(scene, cam, { body, cloth, skip = /Hand|Thumb|Index|Mid|Ring|Pinky/, w = 500, h = 800 }) {
    const A = pass(scene, cam, body, skip, w, h), B = pass(scene, cam, cloth, null, w, h), deep = (P, i) => (P[i] + P[i + 1] / 255) / 255 * 64, bad = [], cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), im = g.createImageData(w, h); let n = 0;
    for (let i = 0; i < w * h; i++) { const k = i * 4, x = i % w, y = h - 1 - Math.floor(i / w), t = (y * w + x) * 4, a = A[k + 3] ? deep(A, k) : 1e3, b = B[k + 3] ? deep(B, k) : 1e3; let c = [16, 18, 32];
      if (a < b) { c = A[k + 3] < 200 ? [30, 120, 60] : [40, 255, 90]; if (b < 1e3 && b - a < NEAR && B[k + 2] > 200 && A[k + 3] > 200) { c = [255, 30, 30]; bad.push([x, y]); } } else if (b < 1e3) { c = B[k + 2] > 200 ? [150, 90, 235] : [45, 40, 110]; } if (b < 1e3) n++;
      im.data.set([...c, 255], t); }
    g.putImageData(im, 0, 0); const done = []; g.strokeStyle = '#ffffff'; g.lineWidth = 2; for (const [x, y] of bad) if (!done.some(([u, v]) => Math.hypot(u - x, v - y) < 26)) { done.push([x, y]); g.beginPath(); g.arc(x, y, 18, 0, 7); g.stroke(); }
    return { bad: bad.length, cloth: n, spots: done.length, picture: cv };
  },
  // forearms and hands against the coat's body (Phex: "her arms swing through the coat"): pixels where one lies just behind the coat's outer side.
  // -> { bad, arms, picture }   arms: pixels of forearms and hands; the bad ones red
  arms(scene, cam, { body, cloth, w = 500, h = 800 }) {
    const A = pass(scene, cam, [...body, ...cloth], ARMS, w, h, 1), B = pass(scene, cam, cloth, ARMS, w, h, 2), deep = (P, i) => (P[i] + P[i + 1] / 255) / 255 * 64, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); let bad = 0, n = 0;
    for (let i = 0; i < w * h; i++) { const k = i * 4, t = ((h - 1 - Math.floor(i / w)) * w + i % w) * 4, a = A[k + 3] ? deep(A, k) : 0, b = B[k + 3] ? deep(B, k) : 0; let c = [16, 18, 32]; if (a) n++; if (b) c = B[k + 2] > 200 ? [150, 90, 235] : [45, 40, 110]; if (a && (!b || a < b)) c = [255, 200, 60]; else if (a && B[k + 2] > 200 && a - b < DEEP) { c = [255, 30, 30]; bad++; } im.data.set([...c, 255], t); }
    g.putImageData(im, 0, 0); return { bad, arms: n, picture: cv };
  } };
}
