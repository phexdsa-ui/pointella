// A baked character: every dot of it in one small string, so the app loads a
// character without three.js, the model or any sampling.
//
// Per dot, 17 bytes, each field in its own run:
//   pos  3 x int16  place, over the box [min, max]
//   dir  3 x int8   normal (surface dots) or strand direction (hair), x127
//   col  3 x uint8  colour, 0..2 (lines may glow brighter than 1)
//   kind 1 x uint8  0 surface, 1 hair, 2 light, 3 highlight line
//   rig  4 x int8   jaw x100, lids x40, brow x100, head x127 (see sample.js rigWeights)
// The bytes are base64. encode() runs at bake time, decode() in the app.

const FIELDS = 17;

const toB64 = (bytes) => {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b64) => {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const s = atob(b64), out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// L: { pos, dir, col, kind ([kind, sway] pairs), rig } plain arrays.
export function encode(L) {
  const n = L.pos.length / 3;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const v = L.pos[i * 3 + a]; if (v < min[a]) min[a] = v; if (v > max[a]) max[a] = v; }
  const buf = new ArrayBuffer(n * FIELDS);
  const pos = new Int16Array(buf, 0, n * 3);
  const dir = new Int8Array(buf, n * 6, n * 3);
  const col = new Uint8Array(buf, n * 9, n * 3);
  const kind = new Uint8Array(buf, n * 12, n);
  const rig = new Int8Array(buf, n * 13, n * 4);
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < 3; a++) {
      const span = max[a] - min[a] || 1;
      pos[i * 3 + a] = Math.round(((L.pos[i * 3 + a] - min[a]) / span) * 65535 - 32768);
      dir[i * 3 + a] = Math.round(clamp(L.dir[i * 3 + a], -1, 1) * 127);
      col[i * 3 + a] = Math.round(clamp(L.col[i * 3 + a] / 2, 0, 1) * 255);
    }
    kind[i] = L.kind[i * 2];
    const r = L.rig.slice(i * 4, i * 4 + 4);
    rig[i * 4] = Math.round(clamp(r[0] * 100, -127, 127));
    rig[i * 4 + 1] = Math.round(clamp(r[1] * 40, -127, 127));
    rig[i * 4 + 2] = Math.round(clamp(r[2] * 100, -127, 127));
    rig[i * 4 + 3] = Math.round(clamp(r[3] * 127, 0, 127));
  }
  return { count: n, min, max, data: toB64(new Uint8Array(buf)) };
}

// -> Float32Arrays ready for the renderer: pos (3), dir (3), col (3), kind (2), rig (4) per dot.
export function decode(pack) {
  const n = pack.count, bytes = fromB64(pack.data);
  if (bytes.length !== n * FIELDS) throw new Error(`character pack: ${bytes.length} bytes for ${n} dots`);
  const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
  const pos = new Int16Array(buf, 0, n * 3), dir = new Int8Array(buf, n * 6, n * 3), col = new Uint8Array(buf, n * 9, n * 3);
  const kind = new Uint8Array(buf, n * 12, n), rig = new Int8Array(buf, n * 13, n * 4);
  const out = { count: n, pos: new Float32Array(n * 3), dir: new Float32Array(n * 3), col: new Float32Array(n * 3), kind: new Float32Array(n * 2), rig: new Float32Array(n * 4) };
  const { min, max } = pack;
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < 3; a++) {
      out.pos[i * 3 + a] = min[a] + ((pos[i * 3 + a] + 32768) / 65535) * (max[a] - min[a]);
      out.dir[i * 3 + a] = dir[i * 3 + a] / 127;
      out.col[i * 3 + a] = (col[i * 3 + a] / 255) * 2;
    }
    out.kind[i * 2] = kind[i];
    out.rig[i * 4] = rig[i * 4] / 100;
    out.rig[i * 4 + 1] = rig[i * 4 + 1] / 40;
    out.rig[i * 4 + 2] = rig[i * 4 + 2] / 100;
    out.rig[i * 4 + 3] = rig[i * 4 + 3] / 127;
  }
  return out;
}
