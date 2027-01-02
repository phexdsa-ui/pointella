// The intro as one film (docs/intro.md): the sets, the people and the script (cut.js) put together. No DOM: the page gives the stage and draws the words.
//   const intro = await createIntro(stage, { step })
//     .show(t, params)    the whole picture at second t of the film; params: { grimm, warrior } their faces (src/chars/talk.js); -> { c (the chapter), at (seconds into it), shot }
//     .draw()             as it stands, with the film look      .film  (src/engine/film.js)
//     .secs, .chapters    its length, its chapters (with .from)
//     .hits(a, b)         blows and bangs between two moments of the film: [{ kind, power }]
//     .warm()             draws every chapter once, so nothing has to be made ready at a cut      .again()  after lost graphics memory
// Everything follows from t: played, jumped about in or recorded picture by picture, it is the same film.
import * as THREE from 'three';
import { createFilm } from '../../engine/film.js';
import { createSurroundings } from '../../engine/surroundings.js';
import { chapters } from './cut.js';
import { createFlashes, createLights, createSparks, SCALE } from './kit.js';
import { createPeople } from './people.js';
import { createHall } from './hall.js';
import { createSpace } from './space.js';

export async function createIntro(stage, { step = async () => {}, cast } = {}) {
  const { scene, cam, three } = stage, around = createSurroundings(stage), all = chapters(), secs = all.at(-1).from + all.at(-1).secs;
  scene.background = new THREE.Color(0, 0, 0); three.shadowMap.enabled = true; three.shadowMap.type = THREE.PCFSoftShadowMap;
  const lights = createLights(scene), sparks = createSparks(scene), flashes = createFlashes(scene, 26);
  const room = () => { const s = new THREE.Scene(), box = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    s.background = new THREE.Color(0.03, 0.02, 0.022); box([1, 0.6, 0.32], 8, 7, 6, 6, 3, 4, 0.1); box([1, 0.08, 0.03], 8, -9, 1, 3, 0.1, 5, 3); box([1, 0.35, 0.1], 5, 0, 9, -5, 12, 0.1, 3); box([0.12, 0.2, 0.8], 1.2, -3, -8, 5, 6, 0.1, 5); s.dispose = () => s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return s; };
  const mirror = around.get('hall', room, 0.03); scene.environment = mirror; scene.environmentIntensity = 0.6;
  const space = await createSpace({ stage, scene, lights, sparks, flashes, step: (a, text) => step(a * 0.3, text) });
  const people = await createPeople(scene, { around: mirror, cast, step: (a, text) => step(0.3 + a * 0.62, text) });
  const hall = createHall({ scene, people, lights, sparks, flashes }), sets = { hall, space };
  const film = createFilm(stage, {}), look = new THREE.Vector3(), size = new THREE.Vector2(); let now = null, last = null, clock = null;
  const intro = {
    film, chapters: all, secs, people, sets, lights,
    hide() { now?.leave?.(); for (const s of Object.values(sets)) s.show(false); sparks.mesh.visible = false; flashes.show([], cam); now = null; }, get last() { return last; },
    show(t, faces = {}) {
      t = Math.max(0, Math.min(secs - 1e-4, t)); const c = all.findLast((x) => t >= x.from); return intro.view(c, t - c.from, faces);
    },
    view(c, at, faces = {}, change = null) { // chapter c { id, set } at its second `at`; change(v, people): another camera or film for it (trailer.js)
      const S = sets[c.set], C = S.chapters[c.id]; let cut = false;
      sparks.mesh.visible = true; if (now !== C) { now?.leave?.(); for (const s of Object.values(sets)) s.show(s === S); C.enter(); now = C; cut = true; }
      const time = (c.from ?? 0) + at, gone = clock === null ? -1 : time - clock, jump = gone < 0 || gone > 0.25; clock = time; let v = C.at(at, faces.grimm); if (c.set === 'hall' && (gone || cut)) people.swing(jump || cut ? null : gone, jump); if (change) v = { ...v, ...change(v, people) }; const wide = stage.width / Math.max(1, stage.height), tan = Math.tan(v.fov * Math.PI / 360);
      cam.near = c.set === 'hall' ? 0.4 : 1; cam.far = c.set === 'hall' ? 150 : 2400; cam.fov = Math.min(84, 2 * Math.atan(tan * Math.max(1, Math.min(2.1, 1.5 / wide))) * 180 / Math.PI); // an upright picture sees more above and below, so that the sides stay in it
      cam.updateProjectionMatrix(); cam.position.set(...v.eye); cam.lookAt(look.set(...v.look)); cam.updateMatrixWorld(); three.getDrawingBufferSize(size); SCALE.value = size.y / (2 * Math.tan(cam.fov * Math.PI / 360));
      sparks.show(at); S.flash(cam); film.set({ ...v.film, focus: v.focus });
      for (const id of ['grimm', 'warrior']) if (faces[id] && c.set === 'hall') people.who[id].c.face?.set(faces[id]);
      last = { c, at, shot: v }; return last;
    },
    draw() { film.draw(); },
    hits(a, b) { const out = []; for (const c of all) for (const h of sets[c.set].chapters[c.id].hits) if (c.from + h.t > a && c.from + h.t <= b) out.push(h); return out; },
    async warm(each = async () => {}) { for (const [i, c] of all.entries()) { intro.show(c.from + c.secs * 0.6); film.draw(); await each((i + 1) / all.length); } },
    again() { around.again(); space.again(); },
  };
  await step(0.93, 'Lights'); return intro;
}
