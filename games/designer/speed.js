// The Character designer's Speed (docs/designer.md, "Speed"; Phex: "a test identifying detail render times would also be useful",
// "probably belongs to the character tool too"): how long this device takes for a picture of the character, and what of it each part costs.
//   const S = createSpeed({ page, engine })        page: where its panel lies over everything
//     await S.run({ title, c, step })              c: the character on show, step(i): the move goes on by one picture. Opens the panel with the result, returns it:
//                                                  { whole, cpu, cloth, steps, parts: [{ name, ms, triangles }] }, ms a picture; steps: small steps of cloth a picture
//     S.close(), S.open                            S.onClose = fn
import { createCosts, hide } from '../../src/engine/costs.js';

export const MOST_STEPS = 5; // of cloth, a picture (docs/engine.md, "What runs where")
const NAMES = { coat: 'Coat', skirt: 'Skirt', cape: 'Cape', hair: 'Hair', ponytail: 'Ponytail' }, ms = (x) => `${x.toFixed(1)} ms`, trianglesOf = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }); return Math.round(n); };

export function createSpeed({ page, engine }) {
  const box = document.createElement('div'), panel = document.createElement('div'); box.id = 'speeds'; box.hidden = true; panel.className = 'pt-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Speed'); box.append(panel); page.append(box);
  const line = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  const S = { onClose: null, who: null /* measured last: tests */, get open() { return !box.hidden; }, close() { if (box.hidden) return; box.hidden = true; S.onClose?.(); },
    async run({ title, c, step, n = navigator.webdriver ? 3 : 15 }) {
      const { three } = engine, C = createCosts(three, (i) => { step(i); engine.draw(); }), W = c.worn, parts = [], put = W && C.time(W, 'step', 'cloth'), rest = () => new Promise((r) => setTimeout(r));
      S.who = c;
      try {
        C.row(3); C.clear(); const was = W?.swing.ticks ?? 0, { whole, cpu } = C.row(n), r = { whole, cpu, cloth: (C.spent.cloth ?? 0) / n, steps: ((W?.swing.ticks ?? 0) - was) / n, parts };
        const pieces = [['Body', c.model.parent.children.filter((o) => o.isSkinnedMesh && o !== c.mesh && !W?.meshes.includes(o)) /* with the face, a piece of its own; c.mesh only lends its bones */], ...(W?.meshes ?? []).map((m) => [NAMES[m.name] ?? m.name, [m]])], gear = Object.keys(c.outfit?.worn ?? {}).flatMap((id) => c.outfit.partsOf(id)); if (gear.length) pieces.push(['Gear', gear]);
        for (const [name, all] of pieces) { await rest(); parts.push({ name, ms: C.without(hide(...all), n), triangles: all.reduce((s, o) => s + trianglesOf(o), 0) }); }
        if (three.shadowMap.enabled) { await rest(); parts.push({ name: 'Shadows', ms: C.without(() => { const auto = three.shadowMap.autoUpdate; three.shadowMap.autoUpdate = false; return () => { three.shadowMap.autoUpdate = auto; }; }, n), triangles: 0 }); }
        parts.sort((a, b) => b.ms - a.ms); show(title, r, !!W); return r;
      } finally { put?.(); }
    } };
  function show(title, r, cloth) {
    const list = document.createElement('dl'), row = (name, value, more = '', bad = false) => { const v = line('dd', value, bad ? 'bad' : ''); if (more) v.append(line('small', more)); list.append(line('dt', name), v); };
    row('A picture', ms(r.whole), `${Math.min(999, Math.round(1000 / r.whole))} a second`); row('Processor', ms(r.cpu), cloth ? `cloth ${ms(r.cloth)}` : ''); if (cloth) row('Steps of cloth', r.steps.toFixed(1), `${MOST_STEPS} at most`, r.steps > MOST_STEPS + 0.01);
    for (const p of r.parts) row(p.name, ms(p.ms), p.triangles ? `${p.triangles < 1000 ? p.triangles : `${Math.round(p.triangles / 1000)} 000`} triangles` : '');
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'pt-btn'; ok.id = 'speed-ok'; ok.textContent = 'Close'; ok.onclick = S.close; panel.replaceChildren(line('h2', `Speed: ${title}`), line('p', 'On this device, alone in the picture'), list, ok); box.hidden = false;
  }
  box.addEventListener('pointerdown', (e) => { if (e.target === box) S.close(); });
  return S;
}
