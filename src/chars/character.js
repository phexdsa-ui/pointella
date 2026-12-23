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
import { createView } from './view.js';

export { createView };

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
