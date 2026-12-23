// Ivan's junk as 3D models, built from simple shapes (docs/relic.md): makeGood(key) -> a THREE.Group standing on y = 0,
// about 1.9 high or wide, in the world of the characters (10 units tall).
import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
const lathe = (pts, m, n = 40) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), m);
const ball = (r, m, x, y, z, s = [1, 1, 1]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); b.position.set(x, y, z); b.scale.set(...s); return b; };
const rod = (a, b, h, m, x, y, z, n = 24) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m); c.position.set(x, y, z); return c; };
// a box with round edges: a round shape pushed out, its edges bevelled
function slab(w, h, d, r, m, b = 0.06) {
  const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -(d - 2 * b) / 2);
  return new THREE.Mesh(g, m);
}
const put = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
function drawn(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

const MAKE = {
  mug(g) {
    const tex = drawn(1024, 256, (x, w, h) => {
      x.fillStyle = '#e9e2d2'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8402f'; x.fillRect(0, h * 0.86, w, h * 0.05); x.textAlign = 'center';
      for (const at of [w * 0.25, w * 0.75]) { x.font = '700 60px Fredoka, sans-serif'; x.fillText('WORLD\'S', at, 90); x.fillText('BEST DAD', at, 155); }
      x.strokeStyle = 'rgba(90,60,30,.35)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); let px = (i * 137) % w, py = 0; x.moveTo(px, py); while (py < 90) { px += ((i * 31 + py * 7) % 23) - 11; py += 14; x.lineTo(px, py); } x.stroke(); }
    });
    const m = std(0xffffff, { map: tex, roughness: 0.25 }), plain = std(0xe9e2d2, { roughness: 0.25 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 1.35, 48, 1, true), m); cup.position.y = 0.72;
    const inside = lathe([[0, 0.15], [0.53, 0.15], [0.56, 1.36]], std(0x7a5a3e, { side: THREE.DoubleSide, roughness: 0.6 }));
    const rim = put(new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.035, 12, 48), plain), 0, 1.39, 0, Math.PI / 2);
    const foot = lathe([[0, 0.02], [0.5, 0], [0.58, 0.06]], plain);
    const ear = put(new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.085, 14, 30, Math.PI * 1.15), plain), 0.6, 0.74, 0, 0, 0, -Math.PI * 0.575);
    const chip = ball(0.11, std(0x9b6b4a, { roughness: 0.9 }), 0.3, 1.41, 0.52, [1, 0.55, 0.7]);
    g.add(cup, inside, rim, foot, ear, chip);
  },
  duck(g) {
    const y = std(0xffc91f, { roughness: 0.3 }), o = std(0xff6a1f, { roughness: 0.35 }), k = std(0x10131c, { roughness: 0.1 }), w = std(0xffffff, { roughness: 0.1 });
    g.add(ball(0.78, y, 0, 0.62, -0.1, [0.95, 0.78, 1.12]), ball(0.52, y, 0, 1.42, 0.32), put(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 24), y), 0, 1, -0.88, -0.75));
    g.add(ball(0.2, o, 0, 1.38, 0.86, [1.2, 0.32, 1.1]), ball(0.17, o, 0, 1.29, 0.82, [1.1, 0.3, 1]));
    for (const s of [-1, 1]) g.add(ball(0.42, y, s * 0.66, 0.72, -0.18, [0.32, 0.62, 1]), ball(0.1, w, s * 0.21, 1.57, 0.76), ball(0.062, k, s * 0.23, 1.58, 0.84), ball(0.018, w, s * 0.215, 1.61, 0.897));
  },
  hubcap(g) {
    const steel = std(0xc3cbd8, { metalness: 1, roughness: 0.24, side: THREE.DoubleSide }), dark = std(0x2a2f3a, { metalness: 0.7, roughness: 0.5 }), rust = std(0x8a4a26, { roughness: 0.95 });
    const p = new THREE.Group(); p.add(lathe([[0, 0.3], [0.2, 0.3], [0.26, 0.2], [0.34, 0.14], [0.72, 0.2], [0.8, 0.12], [0.92, 0.14], [0.97, 0.04], [0.94, 0]], steel, 64));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; p.add(put(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 4, 10), dark), Math.cos(a) * 0.53, 0.165, Math.sin(a) * 0.53, 0, -a, Math.PI / 2)); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.add(rod(0.035, 0.035, 0.06, dark, Math.cos(a) * 0.27, 0.23, Math.sin(a) * 0.27, 6)); }
    for (const [a, r, s] of [[0.7, 0.86, 0.09], [2.6, 0.87, 0.07], [4.4, 0.7, 0.06]]) p.add(ball(s, rust, Math.cos(a) * r, 0.15, Math.sin(a) * r, [1.4, 0.25, 1]));
    p.rotation.x = Math.PI / 2 - 0.12; p.position.set(0, 0.98, 0); g.add(p, put(slab(0.9, 0.14, 0.5, 0.05, std(0x4a3020)), 0, 0.07, -0.05));
  },
  toaster(g) {
    const steel = std(0xd2d8e2, { metalness: 0.95, roughness: 0.2 }), black = std(0x15181f, { roughness: 0.4 }), bread = std(0xb9743a, { roughness: 0.95 }), crust = std(0x5e3216, { roughness: 1 });
    g.add(put(slab(1.7, 1.05, 0.95, 0.3, steel), 0, 0.68, 0), put(slab(1.75, 0.18, 1, 0.08, black), 0, 0.12, 0));
    for (const z of [-0.2, 0.2]) g.add(put(slab(1.2, 0.05, 0.2, 0.02, black, 0.02), 0, 1.2, z));
    g.add(put(slab(0.9, 0.7, 0.14, 0.2, crust, 0.03), 0, 1.38, 0.2, 0, 0, 0.05), put(slab(0.78, 0.58, 0.16, 0.16, bread, 0.02), 0, 1.38, 0.2, 0, 0, 0.05));
    g.add(put(slab(0.12, 0.12, 0.3, 0.04, black, 0.03), 0.92, 0.85, 0), put(rod(0.12, 0.12, 0.08, black, 0, 0, 0), -0.45, 0.45, 0.48, Math.PI / 2), put(slab(0.03, 0.1, 0.03, 0.01, steel, 0.005), -0.45, 0.48, 0.53));
    const cord = new THREE.CatmullRomCurve3([[-0.8, 0.12, -0.4], [-1.1, 0.06, -0.3], [-1.15, 0.05, 0.25], [-0.95, 0.05, 0.5]].map((p) => new THREE.Vector3(...p))); g.add(new THREE.Mesh(new THREE.TubeGeometry(cord, 24, 0.04, 8), black));
  },
  plunger(g) {
    const rubber = std(0xb3301f, { roughness: 0.5, side: THREE.DoubleSide }), wood = std(0xc08a4e, { roughness: 0.7 });
    g.add(lathe([[0.62, 0], [0.66, 0.05], [0.6, 0.12], [0.6, 0.2], [0.52, 0.42], [0.3, 0.6], [0.15, 0.66], [0.14, 0.84], [0, 0.84]], rubber), lathe([[0, 0.7], [0.075, 0.7], [0.085, 1.4], [0.07, 2.1], [0.09, 2.16], [0.08, 2.24], [0, 2.27]], wood, 20));
  },
  bulb(g) {
    const glass = new THREE.MeshStandardMaterial({ color: 0xbfd0e6, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }), brass = std(0xb08d4a, { metalness: 0.9, roughness: 0.35 }), dark = std(0x23262e, { roughness: 0.5 }), wire = std(0x6b625a, { metalness: 0.8, roughness: 0.4 });
    const p = new THREE.Group();
    p.add(lathe([[0, 1.9], [0.3, 1.84], [0.52, 1.66], [0.62, 1.38], [0.56, 1.1], [0.38, 0.84], [0.27, 0.62], [0.26, 0.5]], glass), lathe([[0, 0.02], [0.1, 0.02], [0.14, 0.09]], dark));
    p.add(rod(0.26, 0.24, 0.42, brass, 0, 0.3, 0)); for (let i = 0; i < 4; i++) p.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.03, 8, 30), brass), 0, 0.16 + i * 0.1, 0, Math.PI / 2 + 0.06));
    p.add(rod(0.05, 0.09, 0.5, std(0x9fb0c4, { roughness: 0.2 }), 0, 0.72, 0)); for (const s of [-1, 1]) p.add(put(rod(0.014, 0.014, 0.42, wire, 0, 0, 0, 6), s * 0.12, 1.12, 0, 0, 0, -s * 0.5));
    p.add(put(rod(0.012, 0.012, 0.2, wire, 0, 0, 0, 6), -0.13, 1.28, 0, 0, 0, 1.2)); // the broken thread
    g.add(p, put(lathe([[0, 0], [0.42, 0], [0.44, 0.08], [0.3, 0.14], [0.28, 0.2], [0, 0.2]], std(0x4a3020)), 0, 0, 0)); p.position.y = 0.12;
  },
  remote(g) {
    const body = std(0x23272f, { roughness: 0.45 }), grey = std(0x8e97a6, { roughness: 0.5 }), red = std(0xe02a2a, { roughness: 0.3 }), p = new THREE.Group();
    p.add(slab(0.66, 1.9, 0.24, 0.16, body)); p.add(put(rod(0.075, 0.075, 0.08, red, 0, 0, 0), -0.18, 0.76, 0.12, Math.PI / 2));
    const colours = [0x3f8cff, 0x5ef0a0, 0xffd166]; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) if (r !== 2 || c !== 1) p.add(put(slab(0.13, 0.1, 0.08, 0.03, r === 3 ? std(colours[c], { roughness: 0.4 }) : grey, 0.02), (c - 1) * 0.18, 0.02 - r * 0.17, 0.12)); // one key is lost
    p.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 10, 28), grey), 0, 0.42, 0.12), put(slab(0.16, 0.5, 0.03, 0.04, std(0xc9b58a, { roughness: 0.9 }), 0.01), 0.1, -0.72, 0.125, 0, 0, 1.35)); // and it is taped
    p.rotation.x = -0.18; p.position.y = 1.06; g.add(p, put(slab(0.8, 0.16, 0.6, 0.05, std(0x4a3020)), 0, 0.08, 0.05));
  },
  gnome(g) {
    const red = std(0xd23324, { roughness: 0.5 }), blue = std(0x2f5fb8, { roughness: 0.6 }), skin = std(0xeeb58c, { roughness: 0.6 }), white = std(0xf1eee6, { roughness: 0.8 }), boot = std(0x3a2618, { roughness: 0.7 }), k = std(0x10131c, { roughness: 0.2 });
    g.add(lathe([[0, 0.12], [0.5, 0.14], [0.56, 0.4], [0.48, 0.8], [0.3, 1.02], [0, 1.05]], blue), put(new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.055, 10, 36), boot), 0, 0.45, 0, Math.PI / 2), put(slab(0.2, 0.16, 0.06, 0.03, std(0xe0b040, { metalness: 0.8, roughness: 0.3 }), 0.02), 0, 0.45, 0.57));
    g.add(ball(0.33, skin, 0, 1.2, 0.02), lathe([[0.4, 1.33], [0.42, 1.38], [0.34, 1.5], [0.2, 1.9], [0.08, 2.22], [0, 2.3]], red), ball(0.095, skin, 0, 1.17, 0.36));
    g.add(ball(0.32, white, 0, 0.94, 0.24, [0.95, 1.15, 0.6]), ball(0.12, white, -0.1, 1.09, 0.34, [1.1, 0.5, 0.6]), ball(0.12, white, 0.1, 1.09, 0.34, [1.1, 0.5, 0.6]));
    for (const s of [-1, 1]) g.add(ball(0.2, boot, s * 0.22, 0.12, 0.16, [0.9, 0.62, 1.4]), ball(0.038, k, s * 0.12, 1.26, 0.31), put(new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.4, 6, 14), blue), s * 0.52, 0.76, 0.1, -0.5, 0, s * 0.35), ball(0.12, skin, s * 0.56, 0.52, 0.26));
  },
};
export const MODELS = Object.keys(MAKE);
export function makeGood(key) { const g = new THREE.Group(); MAKE[key](g); g.name = key; return g; }
export function dropGood(g) { g.removeFromParent(); g.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
