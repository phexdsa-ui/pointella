// The shield round the ship (level 13; docs/interior-designer.md, "The shield"): off most of the time, and when it comes up you see it grow until it closes.
import * as THREE from 'three';

// Phex 2026-12-28: "not active all the time, but a fancy animation where it activates and you see it grow till done"
export const UP = 2.4, STAND = 6, DOWN = 1.1; // seconds: it grows, stands, opens again
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2), back = (y) => (y < 0.5 ? Math.sqrt(y / 2) : 1 - Math.sqrt((1 - y) / 2));
// how far it is: 0 off, 1 just closed, up to 1.35 while its flash calms down
export const growth = (t) => (t === null || t <= 0 ? 0 : t < UP ? ease(t / UP) : t < UP + STAND ? Math.min(1.35, 1 + (t - UP) * 0.45) : t < UP + STAND + DOWN ? 1 - (t - UP - STAND) / DOWN : 0);

// a dome cut into six-sided cells: every corner of a fine ball is the middle of one, `aWho` says which corner is near, aMid / aLuck are the three cells' heights and dice
export function domeGeometry(radius, high, detail = 13) {
  const ball = new THREE.IcosahedronGeometry(1, detail), P = ball.attributes.position, keep = { p: [], who: [], mid: [], luck: [] }, luck = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < P.count; i += 3) {
    const v = [0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)].map((x) => Math.round(x * 1e4) / 1e4)); if (Math.max(...v.map((q) => q[1])) < 0) continue;
    v.forEach((q, k) => { keep.p.push(q[0] * radius, q[1] * high, q[2] * radius); keep.who.push(+(k === 0), +(k === 1), +(k === 2)); keep.mid.push(...v.map((c) => c[1])); keep.luck.push(...v.map((c) => luck(...c))); });
  }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', keep.p], ['aWho', keep.who], ['aMid', keep.mid], ['aLuck', keep.luck]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); ball.dispose(); return g;
}

export function createShield({ radius, high, colour = '#5ef0d0' }) {
  const u = { uGrow: { value: 0 }, uShown: { value: 1 }, uTime: { value: 0 }, uCol: { value: new THREE.Color(colour) }, uHigh: { value: high } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aWho, aMid, aLuck; varying vec3 vWho, vMid, vLuck, vUnit, vN, vTo; uniform float uHigh;
      void main() { vWho = aWho; vMid = aMid; vLuck = aLuck; vUnit = vec3(position.x, position.y / uHigh * ${radius.toFixed(2)}, position.z) / ${radius.toFixed(2)}; vec4 w = modelMatrix * vec4(position, 1.0); vTo = cameraPosition - w.xyz; vN = normalize(vec3(position.x, position.y * ${(radius * radius).toFixed(2)} / (uHigh * uHigh), position.z)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uGrow, uShown, uTime; uniform vec3 uCol; varying vec3 vWho, vMid, vLuck, vUnit, vN, vTo;
      void main() {
        if (vUnit.y < 0.0) discard;
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vTo))), 2.5), lit = 0.0, white = 0.0, y = clamp(vUnit.y, 0.0, 1.0);
        // cells: they snap in one by one from the rim to the top
        float big = max(vWho.x, max(vWho.y, vWho.z)), small = min(vWho.x, min(vWho.y, vWho.z)), next = 1.0 - big - small, gap = big - next; vec3 one = step(vec3(big - 1e-5), vWho); float mid = dot(one, vMid) / dot(one, vec3(1.0)), luck = dot(one, vLuck) / dot(one, vec3(1.0));
        float t = uGrow * 1.35 - mid - luck * 0.22, on = smoothstep(0.0, 0.05, t), fresh = on * (1.0 - smoothstep(0.03, 0.3, t)), w = fwidth(gap); float edge = 1.0 - smoothstep(0.06, 0.06 + w * 1.5, gap);
        float wave = pow(0.5 + 0.5 * sin(mid * 9.0 - uTime * 1.6), 12.0); lit = on * (edge * (0.2 + 0.35 * rim + 0.18 * wave) + 0.025 + 0.13 * rim + 0.06 * luck * luck) + fresh * (0.32 + 0.6 * edge); white = fresh * 0.55;
        lit += 0.7 * smoothstep(0.02, 0.0, y) * smoothstep(0.0, 0.05, uGrow);
        float flash = smoothstep(0.98, 1.02, uGrow) * (1.0 - smoothstep(1.02, 1.3, uGrow)); lit *= mix(1.0, 0.42, smoothstep(1.02, 1.3, uGrow)) * (1.0 + 0.9 * flash); // it closes with a flash, then stands calm: the rooms stay easy to see
        gl_FragColor = vec4(mix(uCol, vec3(0.85, 1.0, 1.0), clamp(white, 0.0, 1.0)) * lit * uShown, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(domeGeometry(radius, high), m); mesh.renderOrder = 5; mesh.position.y = -0.4; mesh.visible = false;
  let since = null; // seconds since it was called up; null: it is off
  return {
    mesh, get on() { return since !== null; }, get grown() { return u.uGrow.value; }, get closed() { return u.uGrow.value >= 1; },
    raise() { if (since === null) since = 0; else if (since > UP) since = since < UP + STAND ? UP : UP * back(1 - (since - UP - STAND) / DOWN); }, // called again: it stands longer, or grows on from where it is
    drop() { since = null; u.uGrow.value = 0; mesh.visible = false; },
    paint(c) { u.uCol.value.set(c); },
    update(dt, seconds, shown) {
      if (since !== null) { since += dt; if (since > UP + STAND + DOWN) since = null; }
      u.uTime.value = seconds; u.uShown.value = shown; u.uGrow.value = growth(since); mesh.visible = u.uGrow.value > 0 && shown > 0.01;
    },
  };
}
