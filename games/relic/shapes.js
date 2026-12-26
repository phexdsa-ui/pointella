// The simple shapes Ivan's junk is built from (goods.js: the eight things that come with the game; forge.js: the made ones).
//   std(colour, more) a material; lathe(points, material) a turned shape; ball, rod, slab (a box with round edges)
//   put(mesh, x, y, z, rx, ry, rz) places one; drawn(w, h, paint) a painted texture
import * as THREE from 'three';

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
export const lathe = (pts, m, n = 40) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), m);
export const ball = (r, m, x, y, z, s = [1, 1, 1]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); b.position.set(x, y, z); b.scale.set(...s); return b; };
export const rod = (a, b, h, m, x, y, z, n = 24) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, n), m); c.position.set(x, y, z); return c; };
// a box with round edges: a round shape pushed out, its edges bevelled
export function slab(w, h, d, r, m, b = 0.06) {
  const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; r = Math.min(r, x, y);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -(d - 2 * b) / 2);
  return new THREE.Mesh(g, m);
}
export const put = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
export function drawn(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
