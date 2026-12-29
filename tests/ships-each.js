// The checks every ship of the ships page gets, for a part of the list (test-ships-fleets.html: the fleets' ships,
// test-ships-flagships.html: the flagships, each in PARTS pages), so no page takes too long. test-ships.html checks the page itself.
import { createChecks, tap, drag, until, wait, frameErrors } from './test-touch.js';
import { share } from './parts.js';
import { SHIPS } from '../src/ships/ships.js';
import { dotsMaterial, loadShip, mirror } from '../src/ships/load-ship.js';
import * as THREE from 'three';

// The fleets' ships (flags: false) and the flagships (true), each shared out over PARTS pages of about the same length
export const PARTS = 3;
export function shipPart(flags, part) {
  const ids = Object.keys(SHIPS).filter((id) => !!SHIPS[id].flag === flags), at = (k) => Math.round(ids.length * k / PARTS);
  return ids.slice(at(part - 1), at(part));
}

// ids: the ships to go through; the page (games/ships.html) plays in the frame #stage, the checks go to #out
export async function checkEachShip(all) {
  const ids = share(all); // on GitHub a page runs in parts (parts.js)
  const t = createChecks(document.getElementById('out')), { check, section } = t;
  const frame = document.getElementById('stage');
  const s = () => frame.contentWindow.__ships, d = () => frame.contentDocument;
  try {
    section('the nose leads');
    // the shared loader turns every ship nose to +z: the pointed end (the reference sheets' front,
    // nose on; the engines glow at the back). It once turned them tail first.
    for (const id of ids) {
      const sh = await loadShip(id, dotsMaterial()); sh.root.updateMatrixWorld(true);
      const pts = []; sh.model.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position, v = new (sh.root.position.constructor)(); for (let i = 0; i < P.count; i += 7) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pts.push([v.x, v.z]); } });
      const z0 = Math.min(...pts.map((p) => p[1])), z1 = Math.max(...pts.map((p) => p[1])), L = z1 - z0;
      const width = (keep) => { const xs = pts.filter((p) => keep(p[1])).map((p) => p[0]); return Math.max(...xs) - Math.min(...xs); };
      const front = width((z) => z > z1 - L * 0.15), back = width((z) => z < z0 + L * 0.15);
      const kind = SHIPS[id].front ?? 'narrow', got = `front ${front.toFixed(2)}, back ${back.toFixed(2)}`;
      if (kind === 'narrow') check(`${SHIPS[id].title}: the narrow, pointed end is at the front (+z), the wide end at the back`, front < back, got);
      else if (kind === 'wide') check(`${SHIPS[id].title}: the wide head (jaw, prongs) is at the front (+z), the thin tail at the back`, front > back, got);
      else check(`${SHIPS[id].title}: about as wide at both ends (within 10%): no pointed nose to check`, Math.abs(front / back - 1) < 0.1, got);
    }

    section('relief, shine and own light');
    { // a ship finished with --maps has them, an older one stays as it was
      const mat = (sh) => { let m = null; sh.model.traverse((o) => { if (o.isMesh && o.material?.map) m ??= o.material; }); return m; }, env = new THREE.Texture();
      for (const id of ids.filter((x) => /^(thorn|dusk)-/.test(x))) {
        const sh = await loadShip(id, dotsMaterial(), { plain: true }), m = mat(sh);
        check(`${SHIPS[id].title}: its file has relief, shine and its own light`, !!m.normalMap && !!m.metalnessMap && !!m.emissiveMap);
        check('... and it mirrors the surroundings', mirror(sh, env) && m.envMap === env);
      }
      for (const id of ids.filter((x) => x.startsWith('orb-'))) { // their only light is the team's: the page colours it from the texture
        const sh = await loadShip(id, dotsMaterial(), { plain: true }), m = mat(sh);
        check(`${SHIPS[id].title}: its file has relief and shine`, !!m.normalMap && !!m.metalnessMap && !m.emissiveMap);
        check('... and it mirrors the surroundings', mirror(sh, env) && m.envMap === env);
        const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(m.map.image, 1840, 1072, 160, 160, 0, 0, 8, 8); const [R, G, B] = g.getImageData(4, 4, 1, 1).data; let lit = 0;
        sh.model.traverse((o) => { if (!o.isMesh) return; const uv = o.geometry.attributes.uv, w = m.map.image.width, t = o.material.map, v = new THREE.Vector2(); for (let i = 0; i < uv.count; i++) { v.fromBufferAttribute(uv, i); t.updateMatrix(); v.applyMatrix3(t.matrix); if (v.x * w > 1792 && v.y * w > 1024 && v.y * w < 1280) lit++; } });
        check('... and it has lights the team colour takes (bright, bluish)', B > 200 && B - R > 25 && lit > 20, `${R},${G},${B}, ${lit} corners lit`);
      }
      for (const id of ids.filter((x) => x.startsWith('dice-'))) { // built in Blender: tiling plates with relief and shine, brass, fire in the engines; its light copy lies as it does
        const sh = await loadShip(id, dotsMaterial(), { plain: true }), m = mat(sh), names = new Set(), box = new THREE.Box3().setFromObject(sh.model); let faces = 0;
        sh.model.traverse((o) => { if (o.isMesh) { names.add(o.material.name); faces += o.geometry.index.count / 3; } });
        check(`${SHIPS[id].title}: its file has relief and shine, brass and fire`, SHIPS[id].code && !!m.normalMap && !!m.metalnessMap && names.has('gold') && names.has('ember'), [...names].join());
        check('... and it mirrors the surroundings', mirror(sh, env) && m.envMap === env);
        const p = sh.dots.geometry.attributes.position, v = new THREE.Vector3(), wide = box.clone().expandByScalar(0.08); let out = 0; for (let i = 0; i < p.count; i++) if (!wide.containsPoint(v.fromBufferAttribute(p, i))) out++;
        check('... its highlights lie on it', out === 0, `${out} of ${p.count} outside`);
      }
      for (const id of ids.filter((x) => x.startsWith('aexes-'))) { // red hull, neutral steel: only the engines may take the team colour
        const sh = await loadShip(id, dotsMaterial(), { plain: true }), m = mat(sh);
        check(`${SHIPS[id].title}: its file has relief and shine`, !!m.normalMap && !!m.metalnessMap);
        check('... and it mirrors the surroundings', mirror(sh, env) && m.envMap === env);
        const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.drawImage(m.map.image, 0, 0, 256, 256); const p = g.getImageData(0, 0, 256, 256).data; let red = 0, blue = 0;
        for (let i = 0; i < p.length; i += 4) { if (p[i] > 60 && p[i] > 2 * p[i + 1]) red++; if (p[i + 2] > 110 && p[i + 2] - p[i] > 12) blue++; }
        check('... its hull is red (the destroyer, mostly bare steel, the least), and no spot of it takes the team colour', red > 4000 && blue < 20, `${red} red, ${blue} bluish of 65536`);
        let lamps = 0; sh.model.traverse((o) => { if (o.isMesh && o.material?.name === 'engine-glow') lamps++; }); check('... its engines glow', lamps === 1, lamps);
      }
      for (const id of ids.filter((x) => x.startsWith('reef-'))) { // dark pewter; its aqua lights take the team colour, its plates, pearl and glass do not
        const sh = await loadShip(id, dotsMaterial(), { plain: true }), m = mat(sh);
        check(`${SHIPS[id].title}: its file has relief and shine`, !!m.normalMap && !!m.metalnessMap);
        check('... and it mirrors the surroundings', mirror(sh, env) && m.envMap === env);
        const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.drawImage(m.map.image, 0, 0, 512, 512); const p = g.getImageData(0, 0, 512, 512).data; let lit = 0, wrong = 0, dark = 0, n = 0;
        for (let i = 0; i < p.length; i += 4) { const [r, gr, b] = [p[i], p[i + 1], p[i + 2]], l = 0.3 * r + 0.59 * gr + 0.11 * b; if (l < 6) continue; n++; if (l < 120) dark++; if (l > 178 && b - r > 12) { if (gr - r > 40) lit++; else wrong++; } }
        let lamps = 0; sh.model.traverse((o) => { if (o.isMesh && o.material?.name === 'engine-glow') lamps++; });
        check('... it has aqua lights or lit engines', lit > 60 || lamps === 1, `${lit} lit, ${lamps} engines`);
        check('... and no plate, pearl or glass takes the team colour', wrong < n * 0.004, `${wrong} of ${n}`);
        check('... its hull is dark', dark > n * 0.5, `${dark} of ${n}`);
      }
      for (const id of ids.filter((x) => x.startsWith('regal-'))) { // white hull and real gold: the white takes no team colour, the gold is metal
        const sh = await loadShip(id, dotsMaterial(), { plain: true }), m = mat(sh);
        check(`${SHIPS[id].title}: its file has relief and shine`, !!m.normalMap && !!m.metalnessMap);
        check('... and it mirrors the surroundings', mirror(sh, env) && m.envMap === env);
        const px = (tex) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.drawImage(tex.image, 0, 0, 256, 256); return g.getImageData(0, 0, 256, 256).data; }, p = px(m.map), q = px(m.metalnessMap); let white = 0, blue = 0, gold = 0, metal = 0;
        for (let i = 0; i < p.length; i += 4) { const hi = Math.max(p[i], p[i + 1], p[i + 2]), lo = Math.min(p[i], p[i + 1], p[i + 2]); if (hi > 150 && hi - lo < 25) white++; if (hi > 110 && p[i + 2] - p[i] > 25) blue++; if (p[i] > 150 && p[i] - p[i + 2] > 70) { gold++; if (q[i + 2] > 128) metal++; } }
        check('... its hull is white with gold, and the gold is metal', white > 12000 && gold > 400 && metal > gold * 0.8, `${white} white, ${gold} gold, ${metal} of it metal, of 65536`);
        if (!['regal-shift', 'regal-burst'].includes(id)) check('... no spot of the hull takes the team colour', blue < 60, `${blue} bluish of 65536`); // those two have a blue crystal, too dark to take the team colour
        let lamps = 0; sh.model.traverse((o) => { if (o.isMesh && o.material?.name === 'engine-glow') lamps++; });
        if (id === 'regal-shift') check('... no nozzles, but a blue crystal', blue > 300 && lamps === 0, `${blue} bluish`); else check('... its engines glow', lamps === 1, lamps);
      }
      for (const id of ids.filter((x) => x.startsWith('relic-'))) { // bronze hull; its lamps are its only light, and they are the team's
        const sh = await loadShip(id, dotsMaterial(), { plain: true }), m = mat(sh); let lamps = null; sh.model.traverse((o) => { if (o.isMesh && o.material?.name === 'lamps') lamps = o.material; });
        check(`${SHIPS[id].title}: its file has relief and shine, and no light of its own`, !!m.normalMap && !!m.metalnessMap && !m.emissiveMap && !lamps?.emissiveMap);
        check('... and it mirrors the surroundings', mirror(sh, env) && m.envMap === env);
        const share = (map, is) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.drawImage(map.image, 0, 0, 256, 256); const p = g.getImageData(0, 0, 256, 256).data; let n = 0; for (let i = 0; i < p.length; i += 4) if (is(p[i], p[i + 1], p[i + 2])) n++; return n / 65536; };
        const warm = share(m.map, (r, g, b) => r > 50 && r > 1.4 * b), light = lamps ? share(lamps.map, (r, g, b) => b > 200 && b - r > 40) : 0;
        check('... its hull is bronze', warm > 0.15, warm.toFixed(2));
        check('... and it has lamps the team colour takes (bright, bluish)', light > 0.15, light.toFixed(2));
      }
      const old = await loadShip('frigate', dotsMaterial()); check('a ship without them looks as before', !mirror(old, env) && !mat(old).envMap);
    }

    section('the page');
    frame.src = `../games/ships.html?ship=${ids[0]}`;
    check(`the ${SHIPS[ids[0]].title} loads first`, await until(() => s()?.ship === ids[0], 90000), s()?.error);
    for (const id of ids) {
      const S = SHIPS[id];
      section(S.title);
      const started = performance.now();
      if (s().ship !== id) await tap(d().querySelector(`#fleet [data-ship="${id}"]`));
      check(`tap ${S.title}: it loads`, await until(() => s().ship === id, 90000), s().error);
      check('in under 15 s here', (performance.now() - started) / 1000 < 15, ((performance.now() - started) / 1000).toFixed(1));
      const pill = d().querySelector(`#fleet [data-ship="${id}"]`).getBoundingClientRect();
      check('its pill is in view', pill.left >= 0 && pill.right <= frame.clientWidth + 1, `${pill.left.toFixed(0)}..${pill.right.toFixed(0)}`);
      check('with its texture', s().textured);
      check('and glowing dot highlights along its edges', s().lines > 300, s().lines);
      check('the progress showed its steps and went away', ['Downloading', 'highlights', 'Ready'].every((w) => s().steps.some((x) => x.includes(w))) && d().getElementById('load').hidden);
      const f0 = s().frames; check('drawn frame after frame', await until(() => s().frames > f0 + 5, 20000));
      let y0 = s().yaw; const f1 = s().frames; await until(() => s().frames > f1 + 10, 20000); // ten frames, however slow the machine (each frame is at most 0.1 s of turning)
      check('it turns by itself', s().yaw - y0 > 0.01, (s().yaw - y0).toFixed(3));
      await tap(d().getElementById('spin'));
      y0 = s().yaw; await wait(500); check('tap Turn: it holds still', Math.abs(s().yaw - y0) < 1e-6 && !d().getElementById('spin').classList.contains('on'));
      await drag(d().getElementById('gl'), { x: 100, y: 320 }, { x: 260, y: 320 });
      check('a drag turns it', Math.abs(s().yaw - y0) > 0.5, (s().yaw - y0).toFixed(2));
      await tap(d().getElementById('spin')); check('tap Turn again: it turns again', s().spin && d().getElementById('spin').classList.contains('on'));
      await tap(d().getElementById('lights')); check('tap Highlights: the dots go', !s().highlights && !d().getElementById('lights').classList.contains('on'));
      await tap(d().getElementById('lights')); check('tap Highlights again: they are back', s().highlights);
    }
    const errors = frameErrors(frame);
    check('no errors in the page', errors.length === 0, errors.join(' | '));
  } catch (e) { check('the checks ran to the end', false, e.message); }
  t.done();
}
