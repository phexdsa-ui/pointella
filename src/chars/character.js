// A character in dots: a baked cast (src/chars/cast/*.js) brought to life on
// a canvas. Runs on the same core and face parameters as the dot face, so the
// same commands work: expression:set / expression:mix / expression:mood for
// moods, lipsync:mic / lipsync:play for the mouth to follow a voice, plus
// life:say for talking (life.js). See docs/characters.md.
//
//   const c = createCharacter({ canvas, cast, data });
//   c.say('Ready when you are.');      talk (and speak with the phone's voice)
//   c.mood('joy');                     any preset in src/plugins/presets.js
//   c.view.yaw += 0.1;                 the orbit camera (yaw, pitch, dist)
//   c.hold({ jawOpen: 1 });            fixed parameters over everything; hold(null)
//   c.dispose();

import { createCore } from '../core/core.js';
import { PARAMS } from '../face/params.js';
import expression from '../plugins/expression.js';
import lipsync from '../plugins/lipsync.js';
import life, { WORD } from './life.js';
import { decode } from './pack.js';
import { createRenderer } from './render.js';
import { poseFrom } from './pose.js';

const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

// Orbit camera round a target; the bust fills the screen's short side.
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
      const fovY = w > h ? view.fov : 2 * Math.atan(Math.tan(view.fov / 2) * Math.min(1.5, (h / w) * 0.66));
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

export function createCharacter({ canvas, cast, data, seed, voice = true, gl: given = null } = {}) {
  const gl = given ?? canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error('This browser has no WebGL2.');
  const dots = decode({ ...cast.pack, data });
  const draw = createRenderer(gl, dots, { light: cast.light, size: cast.size ?? 0.022 });
  const view = createView(cast);
  const core = createCore({ schema: PARAMS, seed });
  core.use(expression);
  core.use(lipsync);
  core.use(life);
  // hold(params): fixed face parameters over everything (stills, tests); hold(null) lets go
  let held = null;
  core.use({ name: 'hold', layer: { priority: 99, mode: 'override' }, params(out) { for (const k in out) delete out[k]; if (held) Object.assign(out, held); } });
  let pose = null, frames = 0, line = 0;
  core.use({
    name: 'chars-render',
    render() {
      const t = core.time.now;
      pose = poseFrom(core.layers.values, cast, Math.sin(t * 1.4) * 0.5 + 0.5);
      view.update(gl.drawingBufferWidth, gl.drawingBufferHeight);
      draw(view, pose, t);
      frames++;
    },
  });

  // the phone's own voice, if it has one; the mouth talks until the voice ends
  function speak(text) {
    if (!voice || typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return false;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.pitch = cast.pitch ?? 1;
      u.onend = () => core.events.emit('life:hush');
      u.onerror = () => core.events.emit('life:hush');
      speechSynthesis.speak(u);
      return true;
    } catch { return false; }
  }

  return {
    core, view, gl,
    get pose() { return pose; },
    get frames() { return frames; },
    get count() { return dots.count; },
    // text: what to say; none = the cast's next line
    say(text) {
      const said = text ?? cast.say?.[line++ % cast.say.length] ?? '';
      const words = said.trim().split(/\s+/).length;
      // with a voice, talk a little longer than the words and stop when it ends
      core.events.emit('life:say', { text: said, seconds: words * WORD + 0.3 });
      if (speak(said)) core.events.emit('life:say', { text: said, seconds: words * 0.5 + 1.5 });
      return said;
    },
    hold(params) { held = params ? { ...params } : null; },
    mood(name, intensity = 1) { core.events.emit('expression:set', { name, intensity }); },
    start() { core.start(); return this; },
    stop() { core.stop(); return this; },
    dispose() {
      core.dispose();
      try { if (voice && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch { /* fine */ }
    },
  };
}
