// The orbit camera of the characters' pages: createView({ nose, yaw, camera: { target, pitch, dist, whole } }).
const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

// Orbit camera round a target; the bust fills the screen's short side. camera.whole: no closer than its height needs, on a
// nearly square screen too (a standing figure keeps its feet).
export function createView(cast) {
  const c = cast.camera ?? {}, nose = cast.nose;
  const view = {
    yaw: cast.yaw ?? 0, pitch: c.pitch ?? 0.1, dist: c.dist ?? 12, fov: 30 * Math.PI / 180,
    target: (c.target ?? [0, -0.6, -1]).map((x, i) => x + nose[i]),
    viewProjection: new Float32Array(16), position: [0, 0, 0], focal: 1,
    update(w, h) {
      const cp = Math.cos(view.pitch), T = view.target;
      const e = [T[0] + view.dist * Math.sin(view.yaw) * cp, T[1] + view.dist * Math.sin(view.pitch), T[2] + view.dist * Math.cos(view.yaw) * cp];
      view.position = e;
      const f = norm(sub(T, e)), s = norm(cross(f, [0, 1, 0])), u = cross(s, f);
      const V = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot3(s, e), -dot3(u, e), dot3(f, e), 1];
      const fovY = w > h ? view.fov : 2 * Math.atan(Math.tan(view.fov / 2) * Math.min(1.5, Math.max(c.whole ? 1 : 0, (h / w) * 0.66)));
      const t = 1 / Math.tan(fovY / 2), a = w / h, n = 0.5, fa = 200;
      const P = [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        let sum = 0; for (let k = 0; k < 4; k++) sum += P[k * 4 + j] * V[i * 4 + k];
        view.viewProjection[i * 4 + j] = sum;
      }
      view.focal = (t * h) / 2;
    },
  };
  return view;
}
