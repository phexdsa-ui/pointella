// Face parameters (src/face/params.js, the same ones the dot face uses) ->
// the character renderer's pose (render.js). Pure, so tests can check it.

// R = Ry(yaw) * Rx(pitch) * Rz(roll), column-major for WebGL.
// +yaw turns the face toward +x (the viewer's right), +pitch nods it down.
export function headMatrix(yaw, pitch, roll) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
  const Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]];
  const Rx = [[1, 0, 0], [0, cx, -sx], [0, sx, cx]];
  const Rz = [[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]];
  const mul = (A, B) => A.map((row, i) => [0, 1, 2].map((j) => row[0] * B[0][j] + row[1] * B[1][j] + row[2] * B[2][j]));
  const R = mul(mul(Ry, Rx), Rz);
  return [R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]];
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// p: resolved face parameters. cast: the baked cast's meta (nose, pivot).
// breath: 0..1 from the page's clock.
export function poseFrom(p, cast, breath = 0) {
  const nose = cast.nose, pv = cast.pivot ?? [0, -1, -0.75];
  return {
    jaw: clamp(p.jawOpen ?? 0, 0, 1),
    blink: clamp((p.eyeClose ?? 0) - (p.eyeWide ?? 0) * 0.3, 0, 1),
    brow: clamp((p.browRaise ?? 0) * 1.3 + (p.browInnerUp ?? 0) * 0.6 - (p.browFurrow ?? 0), -1, 1.5),
    smile: clamp(p.smile ?? 0, -1, 1),
    gaze: [clamp(p.gazeX ?? 0, -1, 1), clamp(p.gazeY ?? 0, -1, 1)],
    breath,
    lidDrop: cast.lidDrop ?? 0.07,
    headR: headMatrix(p.headYaw ?? 0, p.headPitch ?? 0, p.headRoll ?? 0),
    pivot: [nose[0] + pv[0], nose[1] + pv[1], nose[2] + pv[2]],
  };
}
