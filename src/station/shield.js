// The shield round the ship (level 13; docs/interior-designer.md, "The shield"): off most of the time, and when it comes up you see it grow until it closes.
import * as THREE from 'three';

// a dome cut into six-sided cells: every corner of a fine ball is the middle of one, `aWho` says which corner is near, aMid / aLuck are the three cells' heights and dice
export function domeGeometry(radius, high, detail = 13) {
  const ball = new THREE.IcosahedronGeometry(1, detail), P = ball.attributes.position, keep = { p: [], who: [], mid: [], luck: [] }, luck = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < P.count; i += 3) {
    const v = [0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)].map((x) => Math.round(x * 1e4) / 1e4)); if (Math.max(...v.map((q) => q[1])) < 0) continue;
    v.forEach((q, k) => { keep.p.push(q[0] * radius, q[1] * high, q[2] * radius); keep.who.push(+(k === 0), +(k === 1), +(k === 2)); keep.mid.push(...v.map((c) => c[1])); keep.luck.push(...v.map((c) => luck(...c))); });
  }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', keep.p], ['aWho', keep.who], ['aMid', keep.mid], ['aLuck', keep.luck]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); ball.dispose(); return g;
}

export function createShield({ radius, high, kind = 0, colour = '#5ef0d0' }) {
  const u = { uGrow: { value: 0 }, uTime: { value: 0 }, uKind: { value: kind }, uCol: { value: new THREE.Color(colour) }, uHigh: { value: high } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aWho, aMid, aLuck; varying vec3 vWho, vMid, vLuck, vUnit, vN, vTo; uniform float uHigh;
      void main() { vWho = aWho; vMid = aMid; vLuck = aLuck; vUnit = vec3(position.x, position.y / uHigh * ${radius.toFixed(2)}, position.z) / ${radius.toFixed(2)}; vec4 w = modelMatrix * vec4(position, 1.0); vTo = cameraPosition - w.xyz; vN = normalize(vec3(position.x, position.y * ${(radius * radius).toFixed(2)} / (uHigh * uHigh), position.z)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uGrow, uTime; uniform int uKind; uniform vec3 uCol; varying vec3 vWho, vMid, vLuck, vUnit, vN, vTo;
      void main() {
        if (vUnit.y < 0.0) discard;
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vTo))), 2.5), full = smoothstep(0.95, 1.1, uGrow), lit = 0.0, white = 0.0, y = clamp(vUnit.y, 0.0, 1.0), a = atan(vUnit.z, vUnit.x);
        if (uKind == 0) { // cells: they snap in one by one from the rim to the top
          float big = max(vWho.x, max(vWho.y, vWho.z)), small = min(vWho.x, min(vWho.y, vWho.z)), next = 1.0 - big - small, gap = big - next; vec3 one = step(vec3(big - 1e-5), vWho); float mid = dot(one, vMid) / dot(one, vec3(1.0)), luck = dot(one, vLuck) / dot(one, vec3(1.0));
          float t = uGrow * 1.35 - mid - luck * 0.22, on = smoothstep(0.0, 0.05, t), fresh = on * (1.0 - smoothstep(0.03, 0.3, t)), w = fwidth(gap); float edge = 1.0 - smoothstep(0.06, 0.06 + w * 1.5, gap);
          float wave = pow(0.5 + 0.5 * sin(mid * 9.0 - uTime * 1.6), 12.0); lit = on * (edge * (0.2 + 0.35 * rim + 0.18 * wave) + 0.025 + 0.13 * rim + 0.06 * luck * luck) + fresh * (0.32 + 0.6 * edge); white = fresh * 0.55;
        } else if (uKind == 1) { // threads: strings of dots wind up from the rim, both ways, and tie at the top
          float up = asin(y) / 1.5708, front = uGrow * 1.12; for (int k = 0; k < 2; k++) { float way = k == 0 ? 1.0 : -1.0, n = 26.0, q = (a + way * up * 2.4) / 6.28318 * n, id = floor(q), late = 0.12 * fract(sin(id * 91.7 + float(k) * 7.0) * 437.5), t = front - up - late * (1.0 - uGrow); float d = abs(fract(q) - 0.5), wide = fwidth(q), line = 1.0 - smoothstep(0.03, 0.03 + wide * 1.6, d); float bead = 0.5 + 0.5 * sin(up * 210.0 - way * uTime * 3.0); lit += line * step(0.0, t) * (0.12 + 0.38 * bead * bead) * (1.0 - 0.75 * smoothstep(0.75, 1.0, up)); float head = exp(-max(t, 0.0) * 26.0) * step(0.0, t) * (1.0 - full); lit += line * head * 1.8; white += line * head * 0.7; }
          lit += step(up, front) * 0.12 * rim;
        } else { // water of light: the lift's beam hits the top and it pours down to the rim
          float down = 1.0 - asin(y) / 1.5708, front = uGrow * 1.1, wob = 0.035 * sin(a * 9.0 + uTime * 2.0) + 0.02 * sin(a * 23.0 - uTime * 3.0), t = front - down + wob * (1.0 - full); float on = step(0.0, t), head = on * exp(-t * 20.0) * (1.0 - full); float n = floor(120.0 * max(0.12, sin(down * 1.5708))), row = down * 64.0; vec2 c = vec2(fract(a / 6.28318 * n) - 0.5, fract(row) - 0.5); float r = length(c), aa = fwidth(row); n = 0.0; float dot_ = 1.0 - smoothstep(0.2, 0.2 + aa * 1.4, r); float ring = pow(0.5 + 0.5 * sin(floor(row) / 64.0 * 34.0 - uTime * 2.2), 5.0);
          lit = on * (dot_ * (0.10 + 0.55 * ring + 0.3 * rim) + 0.02 + 0.12 * rim) + head * (0.5 + dot_ * 0.6); white = head * 0.5;
        }
        lit += 0.7 * smoothstep(0.02, 0.0, y) * smoothstep(0.0, 0.05, uGrow);
        float flash = smoothstep(0.98, 1.02, uGrow) * (1.0 - smoothstep(1.02, 1.3, uGrow)); lit *= mix(1.0, 0.42, smoothstep(1.02, 1.3, uGrow)) * (1.0 + 0.9 * flash); // it closes with a flash, then stands calm: the rooms stay easy to see
        gl_FragColor = vec4(mix(uCol, vec3(0.85, 1.0, 1.0), clamp(white, 0.0, 1.0)) * lit, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(domeGeometry(radius, high), m); mesh.renderOrder = 5; mesh.position.y = -0.4;
  return { mesh, u, set(grow, seconds) { u.uGrow.value = grow; u.uTime.value = seconds; mesh.visible = grow > 0; } };
}
