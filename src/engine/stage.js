// The engine's 3D view (docs/engine.md): one place that starts three.js, fits it to its element, runs the frames, gives a
// slow phone fewer pixels and brings the picture back when the phone threw the graphics memory away.
//
//   const stage = createStage({ canvas, host, scene, cam, onSize, onFrame, onBack })
//     canvas    drawn on; host: the element it fills (its size is followed)
//     scene     yours, or a new one; cam: a perspective camera, its aspect is kept right
//     pixels    a dot of the screen has this many each way, fixed (a page's ?px=); left out: the screen's own, 2 at most, and
//               fewer on a slow phone, never under `least` (0.8)
//     rise      true: the pixels come back when it has run fast for some seconds (pace.js)
//     quiet     says nothing while the picture is lost (a page's second view, or one the page can do without for a while)
//     options   more for THREE.WebGLRenderer
//     onSize(w, h, pixels)   after every change of size or pixels: what depends on them (dots' uScale)
//     onFrame(now, gap)      every frame, ms; not while the picture is lost, and the time it was gone is not in the gap
//     onLost(), onBack()     the graphics memory went, and is there again. three.js sends models and textures again by itself;
//                            what the page once drew into a texture (surroundings, shadows drawn once) it draws again in onBack
//   stage.three, .scene, .cam, .width, .height, .lost
//   stage.pixels                     read, or set: a second view follows the first one's (in its onSize)
//   stage.fit()                      the first size, from then on it follows the host; call it once what onSize uses is there
//   stage.start()  stage.stop()      the frames (start fits too)
//   stage.draw(scene, cam)           the scene as it is now; another scene or camera when given (a page with two looks)
//   stage.judge(gap, work)           this frame counts for the speed control (not while loading, in a menu, in slow motion); work: ms of it that the page's own code took, if it knows
//   stage.size()                     again, after something else changed the canvas' size (a picture taken)
//   stage.cost                       what the last frame asked of the graphics card, and what lies in its memory (meter.js)
//   stage.dispose()
//   window.__stages                  every view of the page, for tests/test-speed.html
import * as THREE from 'three';
import { createPace } from './pace.js';
import { createMeter } from './meter.js';

export const MOST = 2, LEAST = 0.8;
const WAIT = 400, LONG = 6000; // ms without a picture until it says so, and until it offers to load the page again

export function createStage({ canvas, host = canvas.parentElement, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400), pixels = null, least = LEAST, rise = false, quiet = false, options = {}, onSize, onFrame, onLost, onBack, reload = () => location.reload() } = {}) {
  const three = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', ...options });
  three.outputColorSpace = THREE.SRGBColorSpace;
  const meter = createMeter(three), all = (globalThis.__stages ??= new Set());
  const fixed = Number(pixels) > 0, pace = createPace({ rise });
  let px = Math.max(0.5, Math.min(MOST, fixed ? Number(pixels) : globalThis.devicePixelRatio || 1));
  const best = px; let w = 0, h = 0, raf = 0, last = 0, lost = false, note = null, timers = [], drawn = null;

  function size() {
    if (!w || !h) return;
    three.setPixelRatio(px); three.setSize(w, h, false);
    if (cam.isPerspectiveCamera) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
    onSize?.(w, h, px);
    if (drawn && !lost) three.render(...drawn); // a new size empties the canvas: without this an empty frame flashes up (Phex, 2026-12-28: "something is flickering")
  }
  const measure = () => { if (host.clientWidth === w && host.clientHeight === h) return; w = host.clientWidth; h = host.clientHeight; size(); };

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (lost || three.getContext().isContextLost()) { // the word that it is lost comes a moment later
      last = 0; return; }
    const gap = last ? now - last : 0; last = now;
    const t0 = performance.now();
    onFrame?.(now, gap); meter.frame(performance.now() - t0);
  }

  // what a person sees meanwhile: nothing for a moment, then a word, then a key that loads the page again
  function tell(on) {
    timers.forEach(clearTimeout); timers = []; note?.remove(); note = null;
    if (!on || quiet) return;
    timers.push(setTimeout(() => {
      note = document.createElement('div'); note.className = 'pt-panel'; note.dataset.engine = 'lost'; note.setAttribute('role', 'status');
      note.style.cssText = 'position:fixed;z-index:9;left:50%;top:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);display:flex;flex-direction:column;align-items:center;gap:12px;padding:14px 20px;text-align:center';
      note.append(Object.assign(document.createElement('span'), { textContent: 'The picture is coming back…' })); document.body.append(note);
    }, WAIT), setTimeout(() => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pt-btn', textContent: 'Load again', onclick: reload });
      note.firstChild.textContent = 'The phone needed the memory for something else.'; note.append(b);
    }, LONG));
  }
  const ground = { color: new THREE.Color(), alpha: 0 }; // three.js forgets its clear colour with the memory
  const gone = (e) => { e.preventDefault(); if (lost) return; lost = true; drawn = null; /* given back, the page's next frame draws: here it would hold up everybody's clock */ three.getClearColor(ground.color); ground.alpha = three.getClearAlpha(); meter.clear(); tell(true); onLost?.(); };
  const back = () => { if (!lost) return; lost = false; last = 0; tell(false); three.setClearColor(ground.color, ground.alpha); size(); onBack?.(); };
  // three.js listens too, and first (it was made above): when back() runs it is ready to draw
  canvas.addEventListener('webglcontextlost', gone); canvas.addEventListener('webglcontextrestored', back);

  const eye = new ResizeObserver(measure);
  const stage = {
    three, scene, cam,
    get width() { return w; }, get height() { return h; }, get pixels() { return px; }, set pixels(k) { if (k !== px) { px = k; size(); } }, get lost() { return lost; },
    fit() { eye.observe(host); measure(); },
    start() { stage.fit(); if (!raf) { last = 0; raf = requestAnimationFrame(loop); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    draw(world = scene, eyes = cam) { if (lost) return; drawn = [world, eyes]; three.render(world, eyes); },
    judge(gap, work = 0) {
      if (fixed) return;
      const k = pace.step(gap, work, { low: px <= least, high: px >= best });
      if (k < 1 && k && px > least) { px = Math.max(least, px * k); size(); } else if (k > 1 && px < best) { px = Math.min(best, px * k); size(); }
    },
    size, get cost() { return { ...meter.last, ...meter.memory }; },
    dispose() {
      stage.stop(); drawn = null; eye.disconnect(); tell(false);
      canvas.removeEventListener('webglcontextlost', gone); canvas.removeEventListener('webglcontextrestored', back);
      three.dispose(); all.delete(stage);
    },
  };
  all.add(stage);
  return stage;
}
