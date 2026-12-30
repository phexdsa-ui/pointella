// What lies behind everything in space: clouds of star dust, nebulae, a river of stars, the threads of a burst star. Worked out for a spot of
// the sky by the graphics card, too costly for every frame: draw it once into a picture and show that. (docs/engine.md, "Space behind it all")
//
//   SPACES     the kinds: name and number. A new kind is a line here and a branch in SPACE: every tool and the game's painter then have it
//   SPACE      GLSL (needs NOISE of worlds.js before it): vec3 space(vec3 p, float kind, vec3 a, vec3 b, vec4 f)
//              p: a spot of the sky, 1 about the size of a cloud, moved by the seed; a, b: the two colours; f: how full, how much dark
//              dust, how much swirl, how much grain, 1 each is usual. It gives the light, 0..1
//   DOTTED     GLSL: vec3 dotted(vec3 c, vec3 mid, float far, float w): the same light as a dot. c: here, mid: in the middle of the dot's
//              cell; far: how far from there, in cells; w: how soft its edge is
//   STARS      GLSL: vec3 starsAt(vec2 p, float px, float t): sharp stars for a frame; p: the spot, cells of 1; px: a dot of the screen in p
//
// Used by games/lms/sky-gl.js (the game's map) and games/lms/sky-dome.js (the System designer).
export const SPACES = Object.freeze({ dust: { name: 'Star dust', n: 0 }, nebula: { name: 'Nebula', n: 1 }, river: { name: 'Star river', n: 2 }, veil: { name: 'Veil', n: 3 }, dots: { name: 'Dot clouds', n: 4 },
  pillars: { name: 'Pillars', n: 5 }, curtains: { name: 'Curtains', n: 6 }, shells: { name: 'Shells', n: 7 }, cluster: { name: 'Star cluster', n: 8 }, deep: { name: 'Far galaxies', n: 9 } });

export const SPACE = `float cloud(vec3 p) { float a = 0.5, v = 0.0; for (int i = 0; i < 7; i++) { v += a * noise(p); p = p * 2.03 + 3.1; a *= 0.52; } return v; }
  float threads(vec3 p) { float a = 0.55, v = 0.0; for (int i = 0; i < 5; i++) { float r = 1.0 - abs(noise(p) * 2.0 - 1.0); v += a * r * r * r; p = p * 1.93 + 5.3; a *= 0.55; } return v; }
  vec3 hash3(vec3 c) { return vec3(hash(c), hash(c + 17.3), hash(c + 31.7)); }
  float specks(vec3 p, float much) { vec3 i = floor(p), h = hash3(i); return step(1.0 - much, h.x) * (0.25 + 0.75 * h.y * h.y) * (1.0 - smoothstep(0.1, 0.5, length(fract(p) - 0.5))); }   // tiny stars, too many to draw one by one
  vec3 space(vec3 p, float kind, vec3 a, vec3 b, vec4 f) {
    vec3 w = (vec3(cloud(p * 1.1), cloud(p * 1.1 + 7.7), cloud(p * 1.1 + 15.1)) - 0.5) * f.z, o = vec3(0.0); float grain = 0.5 + (noise(p * 90.0) * 0.6 + noise(p * 170.0) * 0.4 - 0.5) * f.w, more = (f.x - 1.0) * 0.16, bright = 1.7;
    if (kind < 0.5) {   // star dust: thin veils drawn out along one way, dark lanes in them, fine grain
      vec3 q = p + w * 1.3; q = vec3(q.x * 0.8 + q.y * 0.6, (q.y * 0.8 - q.x * 0.6) * 2.4, q.z); float thick = smoothstep(0.38, 0.85, cloud(q * 1.3) + more), fine = threads(q * 2.2 + w), dark = smoothstep(0.42, 0.75, cloud(q * 2.6 + 21.0)), warm = smoothstep(0.35, 0.65, cloud(p * 0.9 + 40.0));
      o = mix(b, a, warm) * (thick * 0.55 + thick * fine * 0.75) * max(0.0, 1.0 - 0.8 * dark * f.y) * (0.65 + 0.7 * grain); o += mix(a, vec3(1.0), 0.4) * pow(thick * fine, 3.0) * 0.8;
    } else if (kind < 1.5 || (kind > 3.5 && kind < 4.5)) {   // a nebula: billows lit from one side, bright rims, dark dust before them
      vec3 q = p * 1.15 + w * 1.7, l = vec3(-0.09, 0.07, 0.05); float d = cloud(q) + more, e = cloud(q + l) + more, thick = smoothstep(0.4, 0.78, d), rim = clamp((d - e) * 7.0, -0.6, 1.0), other = smoothstep(0.38, 0.66, cloud(p * 0.8 + w * 0.8 + 31.0)), dark = smoothstep(0.5, 0.68, cloud(q * 1.5 + 12.0 + w));
      vec3 c = mix(a, b, other); o = c * thick * (0.55 + 0.75 * rim) + mix(c, vec3(1.0, 0.95, 0.9), 0.5) * thick * thick * thick * max(0.0, rim) * 0.9; o *= max(0.0, 1.0 - 0.88 * dark * f.y); o += c * 0.06 * smoothstep(0.3, 0.7, d); if (kind < 3.5) o *= 0.88 + 0.24 * grain; bright = kind < 3.5 ? 2.6 : 1.5;
    } else if (kind < 2.5) {   // a river of stars across the sky, a dark rift along its middle
      float far = (p.y * 0.86 - p.x * 0.5) + (w.x + w.y) * 0.55, k = 1.0 / max(0.3, f.x), band = exp(-far * far * 4.0 * k), core = exp(-far * far * 14.0 * k), rift = smoothstep(0.44, 0.62, cloud(vec3(p.x * 2.2, p.y * 2.2, p.z) + w * 1.6 + 9.0)) * exp(-far * far * 14.0) * min(1.15, f.y), lump = cloud(p * 3.0 + w);
      o = mix(b, a, core) * band * (0.1 + 2.2 * lump * lump) * (1.0 - 0.85 * rift); o += mix(a, vec3(1.0, 0.93, 0.82), 0.6) * core * lump * lump * 1.5 * (1.0 - rift); o = max(o, 0.0) * (0.72 + 0.56 * grain); o += vec3(0.9, 0.93, 1.0) * specks(p * 210.0, 0.05) * 2.2 * band * max(0.0, 1.0 - rift) * f.w; bright = 1.15;
    } else if (kind < 3.5) {   // the veil of a burst star: bright threads in two colours, hardly anything between them
      vec3 q = p + w * 1.1; float t1 = threads(q * 1.35), t2 = threads(q * 1.6 + 13.0 + w * 0.6), mask = smoothstep(0.36, 0.64, cloud(p * 0.85 + 50.0)), haze = smoothstep(0.35, 0.8, cloud(q * 1.2 + 4.0) + more);
      o = a * pow(t1, 5.0) * 5.0 * mask + b * pow(t2, 5.0) * 5.0 * (1.15 - mask); o *= max(0.0, f.x) * max(0.0, 1.0 - 0.7 * (f.y - 1.0) * smoothstep(0.4, 0.7, cloud(q * 1.7 + 27.0))); o += mix(b, a, mask) * haze * 0.16; o *= 0.8 + 0.4 * grain; bright = 0.62;
    } else if (kind < 5.5) {   // pillars: a glowing wall of gas, and columns of dark dust standing before it, lit along their edges
      vec3 q = p + w * vec3(0.7, 1.2, 0.7); float glow = smoothstep(0.28, 0.8, cloud(p * 0.95 + w + 3.0) + more), top = cloud(vec3(p.x * 2.0, 3.0, p.z) + w * 0.5), col = cloud(vec3(q.x * 2.7, q.y * 0.55, q.z * 2.7) + 8.0), body = smoothstep(0.5, 0.57, col + (f.y - 1.0) * 0.08 + (top - 0.5) * 0.25), edge = body * (1.0 - smoothstep(0.55, 0.66, col + (f.y - 1.0) * 0.08 + (top - 0.5) * 0.25));
      float lump = cloud(q * 4.0); vec3 wall = mix(b, a, smoothstep(0.35, 0.7, cloud(p * 0.8 + 19.0))) * glow * (0.45 + 0.9 * cloud(q * 1.8 + 5.0)); o = wall * (1.0 - 0.93 * body) + mix(a, vec3(1.0, 0.9, 0.75), 0.45) * edge * glow * (0.25 + 0.9 * lump) * 0.9 + b * body * lump * lump * 0.1; o *= 0.85 + 0.3 * grain; bright = 1.9;
    } else if (kind < 6.5) {   // curtains of light, hanging in folds
      vec3 q = p + w * 0.9; float fold = q.x * 1.6 + 0.9 * sin(q.y * 0.9 + w.x * 5.0) + w.y * 2.2, ray = threads(vec3(fold * 2.6, q.y * 0.22, q.z)), fine = noise(vec3(fold * 34.0, q.y * 0.9, q.z * 3.0)), high = smoothstep(0.3, 0.62, cloud(vec3(fold * 0.55, q.y * 0.75, q.z) + 14.0) + more);
      o = mix(b, a, smoothstep(0.3, 0.7, cloud(vec3(fold * 0.3, q.y * 1.1, q.z) + 33.0))) * high * (0.12 + 1.9 * ray * ray * (0.55 + 0.7 * fine)); o *= max(0.0, 1.0 - 0.75 * f.y * smoothstep(0.5, 0.75, cloud(q * 1.7 + 25.0))) * (0.85 + 0.3 * grain); bright = 1.3;
    } else if (kind < 7.5) {   // shells: what several burst stars left, one through the other
      vec3 q = p * 1.15 + w * 0.42, cell = floor(q); float haze = smoothstep(0.35, 0.8, cloud(p * 1.2 + w)), rough = threads(p * 2.6 + w * 2.0), wave = (cloud(p * 2.4 + 60.0) - 0.5) * 0.22 * f.z; o = mix(a, b, 0.5) * haze * 0.10;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = cell + vec3(x, y, z), h = hash3(c), h2 = hash3(c + 5.5); if (h2.z > 0.32 + 0.34 * f.x) continue; float r = 0.22 + 0.45 * h2.x, d = length(q - c - 0.15 - 0.7 * h) + wave, s = (d - r) / (0.014 + 0.022 * h2.y), in1 = smoothstep(r * 0.45, r, d) * step(d, r);
        vec3 tone = mix(a, b, step(0.5, h2.y)); o += tone * (exp(-s * s) * (0.15 + 3.4 * rough * rough) + in1 * (0.05 + 1.1 * rough * rough * rough)) + mix(tone, vec3(1.0), 0.8) * exp(-d * d * 2600.0) * 1.2; }
      o *= max(0.0, 1.0 - 0.6 * f.y * smoothstep(0.5, 0.75, cloud(p * 1.6 + 25.0))) * (0.8 + 0.4 * grain); bright = 0.95;
    } else if (kind < 8.5) {   // clusters: crowds of young stars, and the thin dust they light
      vec3 q = p + w * 0.5; float crowd = smoothstep(0.38, 0.66, cloud(p * 0.95 + 6.0) + more), wisp = threads(vec3(q.x * 1.2 + q.y * 0.8, (q.y - q.x) * 3.2, q.z) + w), dark = smoothstep(0.45, 0.72, cloud(q * 2.0 + 21.0)) * f.y;
      o = mix(b, a, crowd) * crowd * (0.2 + 2.6 * wisp * wisp) * max(0.0, 1.0 - 0.7 * dark); float s = specks(p * 75.0, 0.012 + 0.13 * crowd * crowd) * 5.0 + specks(p * 160.0 + 9.0, 0.03 + 0.4 * crowd * crowd) * 2.2; o += mix(vec3(0.95, 0.97, 1.0), mix(a, b, hash(floor(p * 75.0) + 3.0)), 0.35) * s * (0.4 + 0.6 * f.w); bright = 1.2;
    } else {   // far galaxies: small discs of light, each turned its own way, over hardly anything
      o = mix(b, a, smoothstep(0.4, 0.7, cloud(p * 0.9 + 4.0))) * smoothstep(0.4, 0.85, cloud(p * 1.2 + w * 1.4) + more) * 0.13;
      for (int k = 0; k < 2; k++) { float size = k == 0 ? 2.4 : 6.5; vec3 q = p * size + float(k) * 23.0, cell = floor(q); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = cell + vec3(x, y, z), h = hash3(c), h2 = hash3(c + 7.7); if (h2.x > 0.22 + 0.3 * f.x) continue; vec3 v = q - c - h, n = normalize(h2 - 0.5 + 0.01); float up = dot(v, n); v -= n * up; vec3 e1 = normalize(cross(n, vec3(0.31, 0.52, 0.79))), e2 = cross(n, e1); float r = length(v), an = atan(dot(v, e1), dot(v, e2)), arm = 0.6 + 0.4 * cos(an * 2.0 - log(r + 0.02) * 4.5), flat1 = exp(-up * up * 90.0), wide = 0.2 + 0.26 * h.z;
          o += (mix(a, b, h2.y) * exp(-r / wide * 2.6) * arm * 2.6 + vec3(1.0, 0.9, 0.75) * exp(-dot(v, v) * 200.0) * 2.4) * flat1 * (0.35 + 0.65 * h.y); } }
      o += vec3(0.85, 0.9, 1.0) * specks(p * 80.0, 0.02) * 3.0 * f.w; bright = 1.25;
    }
    return 1.0 - exp(-max(o, 0.0) * bright); }   // none is glaring, none is flat
`;

export const DOTTED = `vec3 dotted(vec3 c, vec3 mid, float far, float w) { float l = max(mid.r, max(mid.g, mid.b)), r = 0.47 * sqrt(min(1.0, l * 2.2)); return c * 0.3 + mid / max(l, 0.02) * min(0.75, l * 1.6 + 0.06) * (1.0 - smoothstep(r - w, r + w, far)) * step(0.015, l); }
`;

export const STARS = `vec3 starsAt(vec2 p, float px, float t) { vec2 i = floor(p), f = fract(p); vec3 k = vec3(i, 3.7); float h = hash(k), u = hash(k + 19.1); vec2 c = 0.2 + 0.6 * vec2(hash(k + 5.3), hash(k + 11.9)); float big = h * h * h, r = px * (0.55 + 1.1 * big), d = length(f - c);
    float on = step(0.45, u), light = (0.2 + 0.8 * big) * (0.85 + 0.15 * sin(t * (0.6 + u) + h * 40.0)); vec3 tone = mix(vec3(0.68, 0.8, 1.0), vec3(1.0, 0.86, 0.68), step(0.72, fract(u * 7.3)));
    return tone * on * light * (smoothstep(r + px * 0.6, r - px * 0.6, d) + 0.22 * big * exp(-d * d / (px * px * 26.0))); }
`;
