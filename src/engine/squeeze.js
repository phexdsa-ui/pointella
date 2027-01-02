// Pictures that stay compressed on the graphics card: a quarter of the memory (docs/engine.md, "Compressed pictures").
// They come as small JPEG or WebP files, as ever; the graphics card itself packs them once, on arrival, block by block:
// each 4 x 4 pixels become 16 bytes, two colours and how much of each every pixel has (3 bits in ASTC, which phones read; 4 in
// BC7, which PCs read). A card that knows neither keeps the plain picture.
//
//   await squeeze(root)            every picture of the model's materials, replaced in place; call it when nothing reads their pixels
//                                  any more (dots taken from a picture), and before they are first drawn
//   await pack(texture)            one: a THREE.CompressedTexture, or the same texture where it can't be packed
//   canSqueeze()                   'astc', 'bc7' or null
//   ?squeeze=off in the page's address leaves them all as they are, ?squeeze=bc7 takes the other kind where the card knows both (to compare)
// What is not packed: pictures under 128 px, with see-through parts, or with sides that are no multiple of 4.
import * as THREE from 'three';

const SMALL = 128, REST = 4000; // REST: ms without work until the packer's own graphics memory is given back
const VERT = '#version 300 es\nvoid main() { gl_Position = vec4(vec2[3](vec2(-1), vec2(3, -1), vec2(-1, 3))[gl_VertexID], 0, 1); }';
// The two colours: the ends of the block along its main direction (from its own spread), then set once more to fit the steps
// the pixels took (least squares).
const FRAG = (kind) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D pic; uniform int level; uniform bool srgb; out uvec4 block;
const float TOP = ${kind === 'astc' ? '7.0' : '15.0'};
vec3 px[16]; uint word[4];
void put(int at, int n, uint v) { int w = at >> 5, s = at & 31; word[w] |= v << s; if (s + n > 32) word[w + 1] |= v >> (32 - s); }
uint turned(uint v, int n) { uint r = 0u; for (int i = 0; i < n; i++) r |= ((v >> i) & 1u) << (n - 1 - i); return r; }
vec3 toS(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float share(vec3 p, vec3 a, vec3 b) { vec3 d = b - a; float l = dot(d, d); return l < 1e-9 ? 0.0 : floor(clamp(dot(p - a, d) / l, 0.0, 1.0) * TOP + 0.5) / TOP; }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) * 4, most = textureSize(pic, level) - 1; vec3 mid = vec3(0);
  for (int i = 0; i < 16; i++) { vec3 c = texelFetch(pic, min(at + ivec2(i & 3, i >> 2), most), level).rgb; px[i] = srgb ? toS(c) : c; mid += px[i]; }
  mid /= 16.0;
  vec3 xx = vec3(0), xy = vec3(0); // the spread: rr gg bb, rg rb gb
  for (int i = 0; i < 16; i++) { vec3 d = px[i] - mid; xx += d * d; xy += vec3(d.r * d.g, d.r * d.b, d.g * d.b); }
  mat3 m = mat3(xx.x, xy.x, xy.y, xy.x, xx.y, xy.z, xy.y, xy.z, xx.z);
  vec3 way = xx.x > xx.y ? (xx.x > xx.z ? m[0] : m[2]) : (xx.y > xx.z ? m[1] : m[2]);
  for (int i = 0; i < 4; i++) { vec3 n = m * way; float l = max(abs(n.x), max(abs(n.y), abs(n.z))); if (l < 1e-12) break; way = n / l; }
  float len = dot(way, way); way = len < 1e-12 ? vec3(0) : way / sqrt(len);
  float lo = 1e9, hi = -1e9; for (int i = 0; i < 16; i++) { float t = dot(px[i] - mid, way); lo = min(lo, t); hi = max(hi, t); }
  vec3 a = clamp(mid + way * lo, 0.0, 1.0), b = clamp(mid + way * hi, 0.0, 1.0);
  for (int pass = 0; pass < 1; pass++) {
    float aa = 0.0, ab = 0.0, bb = 0.0; vec3 pa = vec3(0), pb = vec3(0);
    for (int i = 0; i < 16; i++) { float t = share(px[i], a, b), s = 1.0 - t; aa += s * s; ab += s * t; bb += t * t; pa += px[i] * s; pb += px[i] * t; }
    float det = aa * bb - ab * ab; if (det < 1e-4) break;
    a = clamp((pa * bb - pb * ab) / det, 0.0, 1.0); b = clamp((pb * aa - pa * ab) / det, 0.0, 1.0);
  }
  word[0] = word[1] = word[2] = word[3] = 0u;
${kind === 'astc' ? `
  // ASTC 4 x 4: weights 4 x 4 of 3 bits (mode 0x53), one pair, two plain colours of 8 bits a channel; the weights stand mirrored at the end
  uvec3 A = uvec3(a * 255.0 + 0.5), B = uvec3(b * 255.0 + 0.5);
  if (A.r + A.g + A.b > B.r + B.g + B.b) { uvec3 q = A; A = B; B = q; } // the darker one first, else the reader swaps blue
  a = vec3(A) / 255.0; b = vec3(B) / 255.0;
  put(0, 11, 0x53u); put(13, 4, 8u);
  put(17, 8, A.r); put(25, 8, B.r); put(33, 8, A.g); put(41, 8, B.g); put(49, 8, A.b); put(57, 8, B.b);
  for (int i = 0; i < 16; i++) put(125 - i * 3, 3, turned(uint(share(px[i], a, b) * TOP + 0.5), 3));` : `
  // BC7 mode 6: two colours of 7 bits and one shared lowest bit, 4 bits a pixel; the first pixel's highest bit is left out, so it must be 0
  uvec4 A = uvec4(uvec3(a * 127.0 + 0.25), 127u), B = uvec4(uvec3(b * 127.0 + 0.25), 127u); // lowest bit 1: opaque
  a = vec3(A.rgb * 2u + 1u) / 255.0; b = vec3(B.rgb * 2u + 1u) / 255.0;
  if (share(px[0], a, b) >= 0.5) { uvec4 q = A; A = B; B = q; vec3 c = a; a = b; b = c; }
  put(0, 7, 64u);
  put(7, 7, A.r); put(14, 7, B.r); put(21, 7, A.g); put(28, 7, B.g); put(35, 7, A.b); put(42, 7, B.b); put(49, 7, A.a); put(56, 7, B.a);
  put(63, 1, 1u); put(64, 1, 1u);
  put(65, 3, min(uint(share(px[0], a, b) * TOP + 0.5), 7u));
  for (int i = 1; i < 16; i++) put(64 + i * 4, 4, uint(share(px[i], a, b) * TOP + 0.5));`}
  block = uvec4(word[0], word[1], word[2], word[3]);
}`;

const ASKED = new URLSearchParams(globalThis.location?.search).get('squeeze');
let kind, box = null, idle = 0, turn = Promise.resolve();
function make() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const which = ASKED !== 'bc7' && gl.getExtension('WEBGL_compressed_texture_astc') ? 'astc' : gl.getExtension('EXT_texture_compression_bptc') ? 'bc7' : null;
  return { gl, which, run: null };
}
function ready() {
  clearTimeout(idle); if (box && !box.gl.isContextLost()) return box;
  box = make(); if (!box?.which) return box;
  const { gl } = box, prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG(box.which)]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('squeeze:', gl.getProgramInfoLog(prog)); box.which = null; return box; }
  gl.useProgram(prog); box.level = gl.getUniformLocation(prog, 'level'); box.srgb = gl.getUniformLocation(prog, 'srgb'); return box;
}
const rest = () => { clearTimeout(idle); idle = setTimeout(() => { box?.gl.getExtension('WEBGL_lose_context')?.loseContext(); box = null; }, REST); };

export function canSqueeze() {
  if (kind === undefined) { if (ASKED === 'off') kind = null; else { kind = ready()?.which ?? null; if (box) rest(); } }
  return kind;
}

const FORMAT = { astc: THREE.RGBA_ASTC_4x4_Format, bc7: THREE.RGBA_BPTC_Format };
const worth = (t) => { const i = t?.image, w = i?.width, h = i?.height; return t?.isTexture && !t.isCompressedTexture && !t.isDataTexture && !t.isRenderTargetTexture && w >= SMALL && h >= SMALL && w % 4 === 0 && h % 4 === 0; };

async function packed(tex) {
  const b = ready(); if (!b?.which) return null;
  const { gl } = b, w = tex.image.width, h = tex.image.height, srgb = tex.colorSpace === THREE.SRGBColorSpace, levels = tex.generateMipmaps ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
  if (Math.max(w, h) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return null;
  const from = gl.createTexture(), to = gl.createTexture(), frame = gl.createFramebuffer(), buf = gl.createBuffer(), sizes = [];
  let all = 0; for (let l = 0; l < levels; l++) { const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l), bw = Math.ceil(lw / 4), bh = Math.ceil(lh / 4); sizes.push({ lw, lh, bw, bh, at: all }); all += bw * bh * 16; }
  gl.bindTexture(gl.TEXTURE_2D, from);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, tex.flipY); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texStorage2D(gl.TEXTURE_2D, levels, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, tex.image);
  if (levels > 1) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, to); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, sizes[0].bw, sizes[0].bh); gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, all, gl.STREAM_READ); gl.uniform1i(b.srgb, srgb ? 1 : 0);
  for (let l = 0; l < levels; l++) { const { bw, bh, at } = sizes[l]; gl.viewport(0, 0, bw, bh); gl.uniform1i(b.level, l); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, bw, bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, at); }
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  let s = gl.TIMEOUT_EXPIRED; // the page goes on meanwhile
  for (const until = performance.now() + 8000; s === gl.TIMEOUT_EXPIRED && performance.now() < until && !gl.isContextLost();) { await new Promise((r) => setTimeout(r, 2)); s = gl.clientWaitSync(fence, 0, 0); }
  const ok = !gl.isContextLost() && (s === gl.ALREADY_SIGNALED || s === gl.CONDITION_SATISFIED), data = new Uint8Array(ok ? all : 0);
  if (ok) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, data); }
  gl.deleteSync(fence); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(buf); gl.deleteFramebuffer(frame); gl.deleteTexture(from); gl.deleteTexture(to);
  if (!ok || gl.getError()) return null;
  return sizes.map(({ lw, lh, bw, bh, at }) => ({ data: data.subarray(at, at + bw * bh * 16), width: lw, height: lh }));
}

// Copies of a picture (GLTFLoader's clones for another use) share its pixels: packed once for each colour space
const done = new WeakMap();
export function pack(tex) {
  if (!worth(tex) || !canSqueeze()) return Promise.resolve(tex);
  const known = done.get(tex.source) ?? new Map(), key = `${tex.colorSpace}|${tex.flipY}|${tex.generateMipmaps}`; done.set(tex.source, known);
  if (!known.has(key)) { const work = turn.then(() => packed(tex)).catch(() => null).finally(rest); known.set(key, work); turn = work; } // one after the other: never two pictures' worth of plain memory
  return known.get(key).then((maps) => {
    if (!maps) return tex;
    const c = new THREE.CompressedTexture(maps, maps[0].width, maps[0].height, FORMAT[kind], THREE.UnsignedByteType, tex.mapping, tex.wrapS, tex.wrapT, tex.magFilter, tex.minFilter, tex.anisotropy, tex.colorSpace);
    c.name = tex.name; c.channel = tex.channel; c.offset.copy(tex.offset); c.repeat.copy(tex.repeat); c.center.copy(tex.center); c.rotation = tex.rotation; c.userData = tex.userData; c.needsUpdate = true;
    return c;
  });
}

const SLOTS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'specularMap'];
export async function squeeze(root) {
  if (!canSqueeze()) return root;
  const mats = new Set(), mine = new Map(), olds = new Set();
  root.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMaterial) mats.add(m); });
  for (const m of mats) for (const k of SLOTS) { const t = m[k]; if (!worth(t) || (k === 'map' && (m.transparent || m.alphaTest > 0))) continue; if (!mine.has(t)) mine.set(t, pack(t)); }
  for (const m of mats) for (const k of SLOTS) { const t = m[k]; if (!mine.has(t)) continue; const c = await mine.get(t); if (c !== t) { m[k] = c; olds.add(t); } }
  const kept = new Set(); for (const m of mats) for (const k of SLOTS) if (m[k]?.source) kept.add(m[k].source);
  for (const t of olds) { t.dispose(); if (!kept.has(t.source)) t.image?.close?.(); } // the plain pixels go too, from the phone's own memory
  return root;
}

// the packed pictures of 4096 under `root` without their largest size, before they are drawn for the first time: a quarter of the memory, for a phone
export function halve(root, from = 4096) {
  const seen = new Set(); let n = 0; root.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMaterial) for (const k of SLOTS) if (m[k]) seen.add(m[k]); });
  for (const t of seen) if (t.isCompressedTexture && t.mipmaps.length > 1 && t.mipmaps[0].width >= from) { t.mipmaps = t.mipmaps.slice(1).map((m) => ({ ...m, data: m.data.slice() })); /* copied, or the large one stays in the page's memory */ t.image = { width: t.mipmaps[0].width, height: t.mipmaps[0].height }; t.needsUpdate = true; n++; }
  return n;
}
