// Three keys of light beneath a room: the room to the left, out to the whole ship, the room to the right (docs/interior-designer.md,
// "From room to room"). They are drawn in the scene in the signs' own dots and glass, so they glow like them; the page lays real buttons over them.
//
//   const keys = createHoloKeys({ scene })
//     keys.set({ left: 'bridge', right: 'refinery', out: 'hangar' })   which room's sign each one wears; out: the room whose colour the middle one has
//     keys.press('left' | 'out' | 'right' | null)                      a finger is on it
//     keys.update(cam, dt, seconds, { shown, at: { left: [x, y], out, right }, half, w, h, far, scale })   px on the page: the middle of each glass, half a glass
import * as THREE from 'three';
import { ROOMS } from './rooms.js';
import { SHAPES, cloudOf, pane } from './signs.js';

const TAU = Math.PI * 2, SIDES = ['left', 'out', 'right'], WHITE = new THREE.Color('#eaf4ff'), LEAN = 0.34;
export const order = Object.keys(ROOMS).sort((a, b) => turnOf(a) - turnOf(b)); // round the lift; the next one lies to the right for who looks out from it
function turnOf(id) { return (ROOMS[id].ang + TAU) % TAU; }
export function beside(room, isOpen = () => true) { // the open rooms next to it, both ways round
  const from = order.indexOf(room), go = (by) => { for (let k = 1; k < order.length; k++) { const id = order[(from + by * k + order.length * k) % order.length]; if (isOpen(id)) return id; } return null; };
  return { left: go(-1), right: go(1) };
}
const ship = (add) => { for (let k = 0; k < 34; k++) { const a = k / 34 * TAU; add(Math.cos(a), Math.sin(a)); } for (let q = 0; q < 5; q++) for (let k = 0; k < 7; k++) { const a = q / 5 * TAU + Math.PI / 2, b = k / 7 * TAU; add(Math.cos(a) * 0.6 + Math.cos(b) * 0.17, Math.sin(a) * 0.6 + Math.sin(b) * 0.17); } add(0, 0); }; // the ship from above, five rooms in it

export function createHoloKeys({ scene }) {
  const group = new THREE.Group(), all = {}, base = { uScale: { value: 700 }, uTime: { value: 0 } }; let on = null, wears = ''; group.visible = false; scene.add(group);
  for (const side of SIDES) {
    const u = { ...base, uShow: { value: 0 }, uSize: { value: 0.1 } }, uGlass = { value: 0 }, uSmall = { ...u, uSize: { value: 0.1 } }, box = new THREE.Group(), col = new THREE.Color(), white = new THREE.Color(), icons = {}, way = side === 'left' ? -1 : side === 'right' ? 1 : 0, frame = [], foot = [];
    // measured in half a glass
    for (let k = 0; k <= 10; k++) frame.push([-1 + k / 5, -1, 0, 0.8]); for (const a of [-1, 1]) for (let k = 0; k < 4; k++) frame.push([a * (1 - k * 0.17), 1, 0, 0.75], [a, 1 - k * 0.17, 0, 0.75]);
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; foot.push([Math.cos(a) * 0.62, -1.36 + Math.sin(a) * 0.13, 0, 0.6]); } for (const x of [-1, 0, 1]) for (let k = 0; k < 4; k++) foot.push([x * (0.5 + 0.1 * k), -1.3 + k * 0.08, 0, 0.35]);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pane(col, { uShow: uGlass })); box.add(glass, cloudOf(frame, col, u), cloudOf(foot, col, uSmall));
    const drawn = (shape) => { const p = []; shape((x, y) => p.push([x * 0.62, y * 0.62, 0, 1])); const c = cloudOf(p, white, uSmall); box.add(c); return c; };
    if (way) for (const id of order) icons[id] = drawn(SHAPES[id]); else icons.ship = drawn(ship);
    const arrows = []; if (way) for (let q = 0; q < 2; q++) { const p = []; for (let k = -3; k <= 3; k++) p.push([way * (1.62 - Math.abs(k) * 0.11 + q * 0.34), k * 0.13, 0, 1]); const v = { ...u, uShow: { value: 0 } }, c = cloudOf(p, col, v); box.add(c); arrows.push(v); }
    box.traverse((o) => { if (o.material) { o.material.depthTest = false; o.renderOrder += 20; o.frustumCulled = false; } }); group.add(box); all[side] = { way, u, uGlass, uSmall, box, col, white, icons, arrows, press: 0, there: true };
  }
  const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), eye = new THREE.Vector3(); let show = 0;
  return {
    group, all, get show() { return show; },
    set({ left, right, out }) {
      const now = `${left} ${out} ${right}`; if (now === wears) return; wears = now;
      for (const side of SIDES) { const K = all[side], id = side === 'left' ? left : side === 'right' ? right : out; K.there = !!id; if (!id) continue; K.col.set(ROOMS[id].paint.light); K.white.copy(K.col).lerp(WHITE, 0.55); if (K.way) for (const n in K.icons) K.icons[n].visible = n === id; }
    },
    press(side) { on = side; if (side) all[side].press = 1; },
    update(cam, dt, seconds, { shown, at, half, w, h, far, scale }) {
      show += ((shown ? 1 : 0) - show) * (1 - Math.exp(-dt * (shown ? 5 : 14))); group.visible = show > 0.02; if (!group.visible) return; base.uScale.value = scale; base.uTime.value = seconds;
      const per = 2 * far * Math.tan(cam.fov * Math.PI / 360) / h; cam.matrixWorld.extractBasis(x, y, z); eye.setFromMatrixPosition(cam.matrixWorld);
      for (const side of SIDES) {
        const K = all[side]; K.press += ((on === side ? 1 : 0) - K.press) * (1 - Math.exp(-dt * 9)); K.box.visible = K.there; if (!K.there) continue; const s = half * per * (1 + 0.1 * K.press), rise = Math.min(1, show * 1.15);
        K.box.position.copy(eye).addScaledVector(z, -far).addScaledVector(x, (at[side][0] - w / 2) * per).addScaledVector(y, (h / 2 - at[side][1] - (1 - rise) * 18) * per); K.box.quaternion.copy(cam.quaternion); K.box.rotateY(-K.way * LEAN); K.box.scale.set(s, s * (0.35 + 0.65 * rise), s);
        K.u.uShow.value = show * (1 + 0.9 * K.press); K.uSmall.uShow.value = K.u.uShow.value; K.uGlass.value = K.u.uShow.value * 0.6; K.u.uSize.value = 3.4 * per; K.uSmall.uSize.value = 2.6 * per;
        K.arrows.forEach((v, q) => { v.uShow.value = K.u.uShow.value * (0.35 + 0.75 * Math.max(0, Math.sin(seconds * 2.6 - q * 1.1)) ** 2); }); // the light runs the way it goes
      }
    },
  };
}
