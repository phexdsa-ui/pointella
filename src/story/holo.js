// The mothership as a hologram over our films (docs/opening-film.md): the station of the Interior designer, seen from above with its rooms under
// the honeycomb shield (Phex: "this mothership view from the interior designer. you can color it blue/red"). The real model of src/station/,
// drawn off the screen and coloured anew: blue what is ours, red what is lost.
//   const holo = await createHolo(stage)      the film's stage: it borrows its renderer and leaves the picture as it was to be drawn next
//     .draw(g, { x, y, r, t, state, turn })         live, r: half its width in px      state: as signs.plan
//     .small(g, { x, y, r, state })           the one in the corner: a picture made once for each state, so it costs a film's frame nothing
//     .ready({ r, state })                    makes that picture: call it before the film's own is drawn, or its corner stays black for a frame
//     .spot(a, d, h)                          where a place of the deck lies in the last picture drawn: [x, y] in px. a: its angle, d: 0 the lift, 1 the rim
import * as THREE from 'three';
import { createSurroundings } from '../engine/surroundings.js';
import { INTERIORS } from '../station/interiors.js';
import { RIM, ROOMS, tidyInterior } from '../station/rooms.js';
import { createSigns } from '../station/signs.js';
import { createStation, lightStation, stationSurroundings } from '../station/view.js';

export const DOOR = ROOMS.hangar.ang; // they come in through the hangar
const FOV = 38, PITCH = 0.8, YAW = Math.PI / 2 - DOOR + 0.42, TALL = 0.76; // the hangar in front, a little to the left; the picture's height to its width
const SPAN = 1.24; // the picture's half width, in the ship's

const GRADE = `uniform sampler2D uPic; uniform mat4 uBack; uniform vec3 uEye; uniform float uSpread, uNoise, uCore, uDoor, uTime, uPower, uSmall; varying vec2 at;
  void main() {
    vec3 c = min(texture2D(uPic, at).rgb, vec3(1.6)), soft = min((textureLod(uPic, at, 3.0).rgb + textureLod(uPic, at, 4.5).rgb) * 0.5, vec3(1.5));
    vec4 far = uBack * vec4(at * 2.0 - 1.0, 1.0, 1.0); vec3 way = far.xyz / far.w - uEye, p = uEye - way * uEye.y / min(way.y, -1e-4); // the deck behind this pixel: its sector says whose it is
    float a = abs(mod(atan(p.z, p.x) - uDoor + 9.42478, 6.28319) - 3.14159) / 3.14159 * 12.0, away = length(p.xz) / ${RIM.toFixed(1)};
    float lost = (1.0 - smoothstep(uSpread - 0.25, uSpread + 0.25, a)) * step(0.01, uSpread) * smoothstep(0.24, 0.32, away), warn = (1.0 - smoothstep(1.3, 2.2, a)) * uNoise * smoothstep(0.3, 0.4, away), dead = 1.0 - smoothstep(0.24, 0.32, away);
    float l = dot(c, vec3(0.3, 0.45, 0.25)) * 1.25 + 0.12 * max(c.r, max(c.g, c.b)), s = dot(soft, vec3(0.33)), k = pow(l, 0.72) * (1.0 - uSmall * 0.12) + s * mix(0.42, 0.2, uSmall);
    vec3 ours = mix(vec3(0.05, 0.26, 0.9), vec3(0.5, 0.78, 1.0), smoothstep(0.15, 0.8, k)), gone = mix(vec3(0.95, 0.09, 0.07), vec3(1.0, 0.55, 0.42), smoothstep(0.3, 1.0, k)), take = mix(vec3(1.0, 0.55, 0.1), vec3(1.0, 0.85, 0.5), smoothstep(0.2, 0.9, k));
    float beat = 0.82 + 0.18 * sin(uTime * 9.42), red = max(lost, dead * (1.0 - uCore)); vec3 ink = mix(mix(ours, take, warn), gone, red);
    vec3 o = ink * k * mix(1.0, 1.25 * beat, max(red, warn)) + vec3(1.0) * smoothstep(0.85, 1.7, k) * 0.45;
    o *= uPower * (0.94 + 0.06 * sin(gl_FragCoord.y * 1.6 - uTime * 7.0) * (1.0 - uSmall)); gl_FragColor = vec4(o, 1.0);
  }`;

export async function createHolo(stage) {
  const three = stage.three, scene = lightStation(new THREE.Scene()), cam = new THREE.PerspectiveCamera(FOV, 1 / TALL, 1, 400), around = createSurroundings(stage), kept = new Map();
  const station = createStation({ scene, around: around.get('station', stationSurroundings, 0) }), names = createSigns({ scene }); station.ghosts = false; station.set(tidyInterior(INTERIORS.home.interior)); // nobody aboard: the dots that move are the raiders
  await new Promise((r) => setTimeout(r)); station.update(1, 0);
  const shield = station.upgrades.shield, look = shield.mesh.material, hole = { value: new THREE.Vector4(Math.cos(DOOR) * 0.86, Math.sin(DOOR) * 0.86, 0, 0) }; look.uniforms.uHole = hole; // the breach: no cells there, and a ragged edge
  look.fragmentShader = look.fragmentShader.replace('uniform float uGrow', 'uniform vec4 uHole; uniform float uGrow').replace('gl_FragColor = vec4(mix', 'float open = distance(vUnit.xz, uHole.xy) + 0.12 * luck; if (open < uHole.z) discard; lit += 0.9 * step(0.001, uHole.z) * (1.0 - smoothstep(uHole.z, uHole.z + 0.09, open)); gl_FragColor = vec4(mix');
  const pic = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), u = { uPic: { value: pic.texture }, uBack: { value: new THREE.Matrix4() }, uEye: { value: cam.position }, uSpread: { value: 0 }, uNoise: { value: 0 }, uCore: { value: 1 }, uDoor: { value: DOOR }, uTime: { value: 0 }, uPower: { value: 1 }, uSmall: { value: 0 } };
  const flat = new THREE.Scene(), one = new THREE.Camera(); flat.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: GRADE, depthTest: false, depthWrite: false }))); flat.children[0].frustumCulled = false;
  const v = new THREE.Vector3(), place = { x: 0, y: 0, w: 1, h: 1 }, seat = (sway) => { const far = SPAN * RIM / Math.tan(FOV * Math.PI / 360) / (1 / TALL), yaw = YAW + sway; cam.position.set(Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH)).multiplyScalar(far * 1.08); cam.lookAt(0, 1.5, 0); cam.updateMatrixWorld(); u.uBack.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); };

  // drawn into a corner of the film's own canvas, taken from there at once; the film draws over it: so only before the film's picture (ready)
  function shoot(g, { x, y, r, t, state: s, small = false, turn = 0 }) {
    const el = three.domElement, px = three.getPixelRatio(), w = Math.floor(Math.min(r * 2, el.width, el.height / TALL)), h = Math.floor(w * TALL), W = small ? w * 2 : w, H = small ? h * 2 : h, spread = s.spread ?? 0, old = { target: three.getRenderTarget(), tone: three.toneMapping, auto: three.autoClear }, size = three.getSize(new THREE.Vector2());
    if (pic.width !== W || pic.height !== H) pic.setSize(W, H); seat(small ? 0 : 0.3 * Math.sin(t * 0.4) - turn); const scale = H / (2 * Math.tan(FOV * Math.PI / 360));
    station.scale(scale, small ? 1.5 : Math.max(1, w / 900)); station.update(1, t); names.update(cam, 1, t, { shown: !small, scale }); look.uniforms.uTime.value = t; look.uniforms.uGrow.value = Math.max(0, s.shield ?? 0.66); look.uniforms.uShown.value = 1; shield.mesh.visible = (s.shield ?? 0.66) > 0; hole.value.z = spread ? Math.min(0.5, 0.16 + spread * 0.028) : 0;
    Object.assign(u.uSpread, { value: spread }); u.uNoise.value = s.noise ? 1 : 0; u.uCore.value = s.core ?? 1; u.uTime.value = t; u.uPower.value = 1; u.uSmall.value = small ? 1 : 0;
    three.toneMapping = THREE.NoToneMapping; three.autoClear = true; three.setRenderTarget(pic); three.setClearColor(0, 1); three.render(scene, cam); three.setRenderTarget(null); three.setViewport(0, 0, w / px, h / px); three.setScissor(0, 0, w / px, h / px); // never the pixel ratio: that makes the canvas anew, smaller and empty (half a hologram on a phone)
    three.setScissorTest(true); three.render(flat, one); three.setScissorTest(false);
    g.drawImage(el, 0, el.height - h, w, h, x - r, y - r * TALL, r * 2, r * 2 * TALL);
    three.setViewport(0, 0, size.x, size.y); three.setRenderTarget(old.target); three.toneMapping = old.tone; three.autoClear = old.auto;
  }
  const clear = (c) => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 1], p[i + 2], 1); for (let k = 0; k < 3; k++) p[i + k] *= 255 / m; p[i + 3] = m; } g.putImageData(d, 0, 0); }; // dark is glass: the film shows through
  const lay = (g, f) => { const mode = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; f(); g.globalCompositeOperation = mode; }, now = (x, y, r) => Object.assign(place, { x, y, w: r, h: r * TALL });
  return {
    tall: TALL, station,
    draw(g, o) { lay(g, () => shoot(g, o)); now(o.x, o.y, o.r); },
    ready({ r, state: s }) {
      const w = Math.ceil(r * 2), key = [w, s.spread ?? 0, s.core ?? 1, !!s.noise, s.shield ?? 0.66].join(); if (!kept.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = Math.ceil(w * TALL); shoot(c.getContext('2d'), { x: w / 2, y: c.height / 2, r: w / 2, t: 1, state: s, small: true }); clear(c); kept.set(key, c); }
      return kept.get(key);
    },
    small(g, { x, y, r, state }) {
      const made = this.ready({ r, state }); seat(0); lay(g, () => g.drawImage(made, x - r, y - r * TALL, r * 2, r * 2 * TALL)); now(x, y, r);
    },
    spot(a, d, h = 1) { v.set(Math.cos(a) * d * RIM, h, Math.sin(a) * d * RIM).project(cam); return [place.x + v.x * place.w, place.y - v.y * place.h]; },
    again() { around.again([scene]); kept.clear(); },
  };
}
