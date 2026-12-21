// Last Man Standing: a frame meter for a phone (?fps). Top left, lets touches through, twice a second:
//   58 fps · 17 ms (95% 24)          frames a second, frame interval median and 95th percentile
//   rules 1.2 · map 6.0 · gpu 0.4     ms a frame for each part the loop times (fps.add)
//   gpu on · 9,200 dots · Adreno 740  the map's GPU dots (gl-dots.js), how many, the GPU's name
//   map: rift 3.1 · ms 2.0 · rocks 1.2  the map's biggest parts, ms a frame on average (view.parts)
//   slowest 228 ms: rift 210 · ...     the slowest frame of the half second, its map parts (catches a spike)
// docs/lms/performance.md says how to read it.

const STYLE = 'position:fixed;left:4px;top:4px;z-index:2147483000;pointer-events:none;font:10px/1.3 ui-monospace,Menlo,Consolas,monospace;'
  + 'color:#cfe;background:rgba(0,0,0,.65);border-radius:4px;padding:3px 6px;white-space:pre;max-width:calc(100% - 8px);overflow:hidden';

export function gpuName(gl) {
  if (!gl) return '';
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 48);
}

export function createFps(doc = document, info = () => '') {
  const el = doc.createElement('pre'); el.id = 'fps'; el.style.cssText = STYLE; doc.body.append(el);
  let gaps = [], parts = new Map(), frames = 0, last = 0, shown = 0, mapSum = new Map(), worst = null;
  const fps = {
    el,
    add(name, ms) { parts.set(name, (parts.get(name) ?? 0) + ms); },
    // the map's parts of one frame (view.parts) and how long that frame's map took
    map(m, ms) {
      for (const [k, v] of m) mapSum.set(k, (mapSum.get(k) ?? 0) + v);
      if (!worst || ms > worst.ms) worst = { ms, parts: [...m] };
    },
    // once a frame, with the rAF time
    frame(now) {
      if (last) gaps.push(now - last);
      last = now; frames++;
      if (now - shown < 500) return;
      const secs = (now - shown) / 1000; shown = now;
      if (gaps.length) {
        const s = gaps.slice().sort((a, b) => a - b), at = (q) => s[Math.min(s.length - 1, Math.floor(s.length * q))];
        const line = [...parts].map(([k, v]) => `${k} ${(v / frames).toFixed(1)}`).join(' · ');
        const top = (l, f) => l.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${f(v)}`).join(' · ');
        const ms = mapSum.size ? `\nmap: ${top([...mapSum], (v) => (v / frames).toFixed(1))}` : '';
        const slow = worst ? `\nslowest ${worst.ms.toFixed(0)} ms: ${top(worst.parts, (v) => v.toFixed(0))}` : '';
        el.textContent = `${Math.round(gaps.length / secs)} fps · ${at(0.5).toFixed(0)} ms (95% ${at(0.95).toFixed(0)})\n${line}\n${info()}${ms}${slow}`;
      }
      gaps = []; parts = new Map(); frames = 0; mapSum = new Map(); worst = null;
    },
  };
  return fps;
}
