// What a page asks of the graphics card (docs/engine.md, "What a page costs"): counted, not timed, so it is the same on every
// machine and a test can compare it (tests/test-speed.html).
//
//   const meter = createMeter(three)     three: the WebGLRenderer, before it loaded anything
//   meter.frame(code)                    a frame is over; code: how long its script took, ms
//   meter.clear()                        the graphics memory is gone, and everything in it
//   meter.last → { calls, triangles, points, sent, code }   the last whole frame; sent: bytes of models and pictures handed over
//                                        in it (what moves by script is sent anew every frame, what the card moves is not)
//   meter.memory → { textures, targets, models }            bytes on the card now: pictures, what is drawn into, models
const BYTES = { // a pixel of each format, as the card keeps it
  R8: 1, RG8: 2, RGB8: 4, RGBA8: 4, SRGB8: 4, SRGB8_ALPHA8: 4, R16F: 2, RG16F: 4, RGBA16F: 8, R32F: 4, RG32F: 8, RGBA32F: 16, RGB9_E5: 4, R11F_G11F_B10F: 4,
  DEPTH_COMPONENT16: 2, DEPTH_COMPONENT24: 4, DEPTH_COMPONENT32F: 4, DEPTH24_STENCIL8: 4, DEPTH32F_STENCIL8: 8, RGBA: 4, RGB: 4,
};
// Compressed: bytes of a block of 4 x 4 pixels (ASTC 4x4, ETC2, S3TC, BPTC), by the number of the format
const BLOCK = { 0x93b0: 16, 0x93d0: 16, 0x9274: 8, 0x9275: 8, 0x9278: 16, 0x9279: 16, 0x83f0: 8, 0x83f1: 8, 0x83f3: 16, 0x8c4c: 8, 0x8c4d: 8, 0x8c4f: 16, 0x8e8c: 16, 0x8e8d: 16 };

export function createMeter(three) {
  const gl = three.getContext(), format = new Map(Object.entries(BYTES).map(([k, n]) => [gl[k], n]));
  const textures = new Map(), targets = new Map(), models = new Map();
  let sent = 0, last = { calls: 0, triangles: 0, points: 0, sent: 0, code: 0 };
  const size = (f, w, h) => (BLOCK[f] ? Math.ceil(w / 4) * Math.ceil(h / 4) * BLOCK[f] : w * h * (format.get(f) ?? 4));
  const sum = (m) => { let n = 0; for (const v of m.values()) n += v; return n; };
  const cube = (t) => t >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && t <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z;
  const bound = (t) => gl.getParameter(t === gl.TEXTURE_CUBE_MAP || cube(t) ? gl.TEXTURE_BINDING_CUBE_MAP : t === gl.TEXTURE_2D_ARRAY ? gl.TEXTURE_BINDING_2D_ARRAY : t === gl.TEXTURE_3D ? gl.TEXTURE_BINDING_3D : gl.TEXTURE_BINDING_2D);
  const after = (name, fn) => { const real = gl[name]; if (real) gl[name] = function (...a) { const r = real.apply(gl, a); fn(...a); return r; }; };
  const chain = (levels, f, w, h) => { let n = 0; for (let i = 0; i < levels; i++) n += size(f, Math.max(1, w >> i), Math.max(1, h >> i)); return n; };

  after('texStorage2D', (t, levels, f, w, h) => textures.set(bound(t), chain(levels, f, w, h) * (t === gl.TEXTURE_CUBE_MAP ? 6 : 1)));
  after('texStorage3D', (t, levels, f, w, h, d) => textures.set(bound(t), chain(levels, f, w, h) * d));
  // texImage2D(target, level, format, w, h, border, format, type, data) or (target, level, format, format, type, picture)
  after('texImage2D', (t, level, f, ...a) => {
    const pic = a.length < 5 ? a[2] : null, w = pic ? pic.naturalWidth ?? pic.videoWidth ?? pic.width : a[0], h = pic ? pic.naturalHeight ?? pic.videoHeight ?? pic.height : a[1], n = size(f, w, h), key = bound(t);
    if (!key) return;
    textures.set(key, level || (cube(t) && t !== gl.TEXTURE_CUBE_MAP_POSITIVE_X) ? (textures.get(key) ?? 0) + n : n); if (pic || a[5]) sent += n;
  });
  after('texSubImage2D', (t, level, x, y, ...a) => { const pic = a.length < 5 ? a[2] : null; sent += pic ? (pic.naturalWidth ?? pic.videoWidth ?? pic.width) * (pic.naturalHeight ?? pic.videoHeight ?? pic.height) * 4 : a[4]?.byteLength ?? 0; });
  after('compressedTexSubImage2D', (...a) => { sent += a[7]?.byteLength ?? 0; });
  after('deleteTexture', (x) => textures.delete(x));
  const store = (f, w, h, samples = 1) => targets.set(gl.getParameter(gl.RENDERBUFFER_BINDING), size(f, w, h) * Math.max(1, samples));
  after('renderbufferStorage', (t, f, w, h) => store(f, w, h));
  after('renderbufferStorageMultisample', (t, samples, f, w, h) => store(f, w, h, samples));
  after('deleteRenderbuffer', (x) => targets.delete(x));
  const holds = (t) => gl.getParameter(t === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : t === gl.UNIFORM_BUFFER ? gl.UNIFORM_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING);
  after('bufferData', (t, data) => { const n = data?.byteLength ?? data ?? 0; if (t === gl.PIXEL_PACK_BUFFER) return; models.set(holds(t), n); if (data?.byteLength) sent += n; });
  after('bufferSubData', (t, at, data, from = 0, length = 0) => { sent += length ? length * (data.BYTES_PER_ELEMENT ?? 1) : data.byteLength - from * (data.BYTES_PER_ELEMENT ?? 1); });
  after('deleteBuffer', (x) => models.delete(x));

  three.info.autoReset = false; // a page may draw several times a frame: all of it counts
  return {
    get last() { return last; },
    get memory() { return { textures: sum(textures), targets: sum(targets), models: sum(models) }; },
    frame(code) { const r = three.info.render; last = { calls: r.calls, triangles: r.triangles, points: r.points, sent, code }; sent = 0; three.info.reset(); },
    clear() { textures.clear(); targets.clear(); models.clear(); sent = 0; three.info.reset(); },
  };
}
