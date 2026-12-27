// A frame counter for a phone: a small touch field top left ("60 fps"); a tap opens the details, another closes them.
// Last Man Standing shows it with ?fps, Brawl, Gate Racer and the battle simulator always. Twice a second:
//   58 fps · 17 ms (95% 24)          frames a second, frame interval median and 95th percentile
//   rules 1.2 · map 6.0 · gpu 0.4     ms a frame for each part the loop times (fps.add)
//   gpu on · 9,200 dots · Adreno 740  the map's GPU dots (gl-dots.js), how many, the GPU's name
//   map: rift 3.1 · ms 2.0 · rocks 1.2  the map's biggest parts, ms a frame on average (view.parts)
//   slowest 228 ms: rift 210 · ...     the slowest frame of the half second, its map parts (catches a spike)
//   slowest 24 ms                      without map parts: the longest frame of the last two seconds
//   build 497                         the site's build these files are from (docs/fresh-files.md); "local copy" elsewhere, or what the page says (build)
// createFps({ info: () => '', into, open, build }): build: a text in place of that line's, for a page in an app; into: an element it goes in (else it is fixed in the corner); open: with details
//   fps.pause()    what runs stops for a while (a menu): the time until the next frame does not count
// docs/lms/performance.md says how to read it.
import { buildOf } from './fresh.js';

const BUILD = buildOf(import.meta.url) ? `build ${buildOf(import.meta.url)}` : 'local copy';
const CORNER = 'position:fixed;left:max(4px,env(safe-area-inset-left));top:max(4px,env(safe-area-inset-top));z-index:2147483000;max-width:calc(100% - 8px);';
const STYLE = 'display:block;box-sizing:border-box;min-width:58px;min-height:32px;margin:0;padding:6px 10px;border:1px solid var(--rim,#2a3a66);border-radius:16px;text-align:left;'
  + 'font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;color:var(--ink,#eaf0ff);background:rgba(5,7,15,.72);white-space:pre;overflow:hidden;cursor:pointer;pointer-events:auto;touch-action:manipulation';

export function gpuName(gl) {
  if (!gl) return '';
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 48);
}

export function createFps({ info = () => '', into = null, open = false, build = BUILD } = {}) {
  const el = document.createElement('button'); el.type = 'button'; el.id = 'fps'; el.style.cssText = (into ? '' : CORNER) + STYLE; (into ?? document.body).append(el);
  let rate = '… fps', more = '', recent = [];
  const show = () => { el.textContent = fps.open && more ? `${rate}${more}` : rate; el.setAttribute('aria-expanded', String(fps.open)); el.setAttribute('aria-label', `${rate}, ${fps.open ? 'hide' : 'show'} details`); };
  let gaps = [], parts = new Map(), frames = 0, last = 0, shown = 0, mapSum = new Map(), worst = null, paused = false;
  const fps = {
    el, open,
    add(name, ms) { parts.set(name, (parts.get(name) ?? 0) + ms); },
    // the map's parts of one frame (view.parts) and how long that frame's map took
    map(m, ms) {
      if (!m) return;
      for (const [k, v] of m) mapSum.set(k, (mapSum.get(k) ?? 0) + v);
      if (!worst || ms > worst.ms) worst = { ms, parts: [...m] };
    },
    pause() { paused = true; },
    // once a frame, with the rAF time
    frame(now) {
      if (paused) { paused = false; gaps = []; recent = []; parts = new Map(); frames = 0; last = shown = now; return; }
      if (last) gaps.push(now - last);
      last = now; frames++;
      if (now - shown < 500) return;
      const secs = (now - shown) / 1000; shown = now;
      if (gaps.length) {
        rate = `${Math.round(gaps.length / secs)} fps`; const s = gaps.slice().sort((a, b) => a - b), at = (q) => s[Math.min(s.length - 1, Math.floor(s.length * q))];
        const line = [...parts].map(([k, v]) => `${k} ${(v / frames).toFixed(1)}`).join(' · ');
        recent = [...recent.slice(-3), gaps];
        const top = (l, f) => l.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${f(v)}`).join(' · ');
        const ms = mapSum.size ? `\nmap: ${top([...mapSum], (v) => (v / frames).toFixed(1))}` : '';
        const slow = worst ? `\nslowest ${worst.ms.toFixed(0)} ms: ${top(worst.parts, (v) => v.toFixed(0))}`  : `\nslowest ${Math.max(...recent.flat()).toFixed(0)} ms`;
        more = ` · ${at(0.5).toFixed(0)} ms (95% ${at(0.95).toFixed(0)})\n${line}${info() ? `\n${info()}` : ''}${ms}${slow}\n${build}`; show();
      }
      gaps = []; parts = new Map(); frames = 0; mapSum = new Map(); worst = null;
    },
  };
  el.onclick = () => { fps.open = !fps.open; show(); };
  show(); return fps;
}
