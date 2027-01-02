// Checks for one character resource (its folder src/chars/cast/models/<id>/): its files
// load and hold what the engine core needs (src/chars/sample.js, skin.js).
// Used by tests/test-res-chars.html for every character in the list.
import * as THREE from 'three';
import { loadGlb, dotsOf } from '../src/chars/sample.js';
import { loadViews, viewColour, bindToSkin, restOf, poseBones, skinDots } from '../src/chars/skin.js';
import { RIGGED, filesOf } from '../src/chars/cast/rigged.js';

const S = 10; // the engine's world units: the model x10, front turned to +z
const place = (scene) => { const g = new THREE.Group(); g.add(scene); scene.rotation.y = -Math.PI / 2; g.scale.setScalar(S); g.updateMatrixWorld(true); return g; };
const BONES = ['Hip', 'Spine02', 'Head', 'L_Upperarm', 'R_Upperarm', 'L_Hand', 'R_Hand', 'L_Thigh', 'R_Thigh', 'L_Foot', 'R_Foot'];

// One character of src/chars/cast/rigged.js by its id: its files (filesOf) are
// the rigged model, the shape (the model the face lines and views were measured
// on), the clean mesh for lines (optional), the four views and the face lines.
export async function checkCharacter(t, id) {
  const f = filesOf(id), base = (p) => p.split('/').pop();
  const res = { name: RIGGED[id].title, muzzle: !!RIGGED[id].muzzle, rigged: base(f.rigged), shape: base(f.shape), low: f.lines && base(f.lines), views: f.views, face: f.face, path: { [base(f.rigged)]: f.rigged, [base(f.shape)]: f.shape, ...(f.lines ? { [base(f.lines)]: f.lines } : {}) } };
  const { check, section } = t;
  section(`${res.name}: files`);
  const load = async (name) => { try { return await loadGlb(res.path[name]); } catch (e) { return null; } };
  const rigged = await load(res.rigged), shape = res.shape === res.rigged ? rigged : await load(res.shape);
  check(`${res.rigged} loads`, !!rigged);
  check(`${res.shape} loads`, !!shape);
  if (!rigged || !shape) return;
  let mesh = null, tris = 0; rigged.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  shape.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  check(`${res.rigged} is rigged`, !!mesh);
  if (!mesh) return;
  const names = new Set(mesh.skeleton.bones.map((b) => b.name));
  check(`its skeleton has the bones the moves use (${mesh.skeleton.bones.length} bones)`, BONES.every((n) => names.has(n)), BONES.filter((n) => !names.has(n)).join(' '));
  t.note(`${res.shape}: ${Math.round(tris)} triangles`);
  { let bare = 0; rigged.traverse((o) => { if (o.isMesh && !o.geometry.attributes.normal) bare++; }); check(`${res.rigged} has normals (without them the talking frame's Model view is black)`, !bare); }
  if (f.worn) await worn(f.worn, names, '');
  // her other looks: each with its own body and skeleton, and pieces that hang on it
  for (const look of Object.keys(RIGGED[id].looks ?? {})) { const l = filesOf(id, undefined, look), get = async (p) => { try { return await loadGlb(p); } catch (e) { return null; } }, own = await get(l.rigged), body = await get(l.texture); let m = null, n = 0;
    own?.traverse((o) => { if (o.isSkinnedMesh && !m) m = o; }); body?.traverse((o) => { if (o.isMesh) n++; });
    check(`look ${look}: its body and its skeleton load`, !!m && n > 0 && BONES.every((b) => m.skeleton.bones.some((x) => x.name === b))); if (m && l.worn) await worn(l.worn, new Set(m.skeleton.bones.map((b) => b.name)), `look ${look}: `);
    if (m && l.phone) { await worn(l.phone, new Set(m.skeleton.bones.map((b) => b.name)), `look ${look}, on a phone: `); await lighter(l, `look ${look}: `); } }
  // a phone version (bake-worn.mjs) is the same piece: it hangs on the same points and bones, fills the same space, in far fewer triangles
  async function lighter(l, what) { const of = async (u) => { const s = await loadGlb(u), box = new THREE.Box3().setFromObject(s); let n = 0, folds = false; s.traverse((o) => { if (o.isMesh) { n += o.geometry.index.count / 3; folds ||= !!o.material.normalMap; } }); return { n, folds, box, hangs: JSON.stringify([s.userData.swing, s.userData.bones]) }; };
    check(`${what}as many pieces on a phone`, l.phone.length === l.worn.length); for (const [i, u] of l.phone.entries()) { if (u === l.worn[i]) continue; const a = await of(l.worn[i]), b = await of(u), size = a.box.getSize(new THREE.Vector3()).length(), off = Math.max(a.box.min.distanceTo(b.box.min), a.box.max.distanceTo(b.box.max)) / size;
      check(`${what}${base(u)} is ${base(l.worn[i])} in a quarter of its triangles at most, in the same place, on the same points`, b.n < a.n / 4 && off < 0.02 && a.hangs === b.hangs && (b.folds || b.n < 4000), `${Math.round(b.n)} for ${Math.round(a.n)}, off by ${(off * 100).toFixed(2)} %`); } }
  // a piece hangs on her bones, on its own points, or on those of another piece she wears with it (Future's pleats: one edge goes with the skirt's cloth)
  async function worn(urls, bones, what) { const all = await Promise.all(urls.map((u) => loadGlb(u).then((s) => s.userData ?? {}, () => ({})))), own = all.flatMap((D) => D.swing ? [`${D.swing.name}_`] : []);
    all.forEach((D, i) => check(`${what}${base(urls[i])} loads, with the bones it hangs on`, !!D.swing && D.bones?.length > 0 && D.bones.every((n) => bones.has(n) || own.some((p) => n.startsWith(p))), D.bones?.join(' '))); }

  section(`${res.name}: placed`);
  const G = place(shape), R = place(rigged), box = new THREE.Box3().setFromObject(G), size = box.getSize(new THREE.Vector3());
  check('stands upright: taller than wide and deep', size.y > size.x && size.y > size.z, size.toArray().map((x) => x.toFixed(2)).join(' '));
  check('about 10 units tall (the model 1 unit, x10)', size.y > 9 && size.y < 11, size.y.toFixed(2));
  const rbox = new THREE.Box3().setFromObject(R), rsize = rbox.getSize(new THREE.Vector3());
  check('the rigged model has the same height as the shape (within 3%)', Math.abs(rsize.y / size.y - 1) < 0.03, (rsize.y / size.y).toFixed(3));
  if (res.low) {
    const low = await load(res.low);
    check(`${res.low} loads`, !!low);
    if (low) { const ls = new THREE.Box3().setFromObject(place(low)).getSize(new THREE.Vector3());
      check('the clean low poly has the high poly\'s size (within 3% each way: thin hanging parts come out a little thicker)', ['x', 'y', 'z'].every((a) => Math.abs(ls[a] / size[a] - 1) < 0.03), ls.toArray().map((x) => x.toFixed(2)).join(' ') + ' of ' + size.toArray().map((x) => x.toFixed(2)).join(' ')); }
  }

  section(`${res.name}: views`);
  let views = null;
  try { views = await loadViews(res.views); } catch (e) { /* checked below */ }
  check('the four view pictures load (front, left, back, right)', !!views);
  if (views) {
    for (const k of ['front', 'left', 'back', 'right']) { const v = views[k]; check(`${k}: the figure fills most of the picture's height`, (v.y1 - v.y0) / v.h > 0.6, `${v.y1 - v.y0} of ${v.h}`); }
    const f = views.front, aspect = (f.x1 - f.x0) / (f.y1 - f.y0), maspect = size.x / size.y;
    check('front picture and model have the same width to height (within 25%)', Math.abs(aspect / maspect - 1) < 0.25, `${aspect.toFixed(2)} vs ${maspect.toFixed(2)}`);
  }

  if (res.face) {
    section(`${res.name}: face`);
    let F = null; try { F = await (await fetch(res.face)).json(); } catch (e) { /* checked below */ }
    check('the face lines file reads', !!F);
    if (F) {
      const rc = new THREE.Raycaster(); rc.set(new THREE.Vector3(F.nose[0], F.nose[1], 50), new THREE.Vector3(0, 0, -1));
      const hit = rc.intersectObject(G, true)[0];
      check('a ray from the front at the nose hits the model', !!hit);
      if (hit) {
        const z = F.nose[2] ?? hit.point.z;
        check('the nose is on the front of the head (the model faces +z)', z > (box.min.z + box.max.z) / 2, z.toFixed(2));
        check('the nose is high up (top fifth)', F.nose[1] > box.max.y - size.y * 0.2, F.nose[1].toFixed(2));
        if (views) { const c = viewColour(views, box, [F.nose[0], F.nose[1], hit.point.z], [0, 0, 1]); if (res.muzzle) check('the front view shows the dark nose of a muzzle there', c[0] + c[1] + c[2] < 0.6, c.map((x) => x.toFixed(2)).join(' ')); else if (RIGGED[id].undead) check('the front view shows dead skin at the nose (grey, no colour of the clothes)', Math.max(...c) - Math.min(...c) < 0.25, c.map((x) => x.toFixed(2)).join(' ')); else check('the front view shows skin at the nose (warm)', c[0] > c[2] + 0.05, c.map((x) => x.toFixed(2)).join(' ')); }
      }
      const pts = F.lines.flatMap((l) => l.pts).concat(F.irises);
      { const r = res.muzzle ? 0.7 : 0.5; // a muzzle's face is bigger round its nose
        check(`${F.lines.length} lines and ${F.irises.length} irises, all within ${r} of the nose`, F.lines.length >= 8 && F.irises.length === 2 && pts.every(([u, v]) => Math.abs(u) < r && Math.abs(v) < r)); }
    }
  }

  section(`${res.name}: dots move with the skeleton`);
  const L = dotsOf(R, { density: 60, paint: () => ({ c: [1, 1, 1] }) }), n = L.pos.length / 3;
  check('dots sampled on the rigged model', n > 1000, n);
  const bound = bindToSkin(mesh, L.pos, L.dir);
  let sums = true; for (let d = 0; d < n; d++) { const s = bound.weight[d * 4] + bound.weight[d * 4 + 1] + bound.weight[d * 4 + 2] + bound.weight[d * 4 + 3]; if (Math.abs(s - 1) > 0.02) sums = false; }
  check('every dot is tied to bones whose weights add up to 1', sums);
  const rest = restOf(mesh.skeleton.bones), pos = new Float32Array(n * 3), dir = new Float32Array(n * 3);
  const far = (a) => { let m = 0; for (let i = 0; i < a.length; i += 3) m = Math.max(m, Math.hypot(a[i] - L.pos[i], a[i + 1] - L.pos[i + 1], a[i + 2] - L.pos[i + 2])); return m; };
  poseBones(rest, {}); skinDots(mesh, bound, pos, dir);
  check('at rest every dot stays where it was sampled', far(pos) < 0.01, far(pos).toFixed(4));
  const top = rbox.max.y, h = rsize.y, moved = (keep) => { let m = 0; for (let i = 0; i < n; i++) if (keep(L.pos[i * 3 + 1])) m = Math.max(m, Math.hypot(pos[i * 3] - L.pos[i * 3], pos[i * 3 + 1] - L.pos[i * 3 + 1], pos[i * 3 + 2] - L.pos[i * 3 + 2])); return m; };
  poseBones(rest, { Head: [[0, 1, 0, 0.6]] }); skinDots(mesh, bound, pos, dir);
  const head = moved((y) => y > top - h * 0.06), feet = moved((y) => y < rbox.min.y + h * 0.1);
  check('turning the head moves the dots on top of the head', head > 0.1, head.toFixed(3));
  check('and leaves the feet where they were', feet < 0.01, feet.toFixed(4));
  poseBones(rest, { Hip: [[0, 1, 0, 0.5]] }); skinDots(mesh, bound, pos, dir);
  check('turning the hips moves the whole body', moved((y) => y > top - h * 0.06) > 0.1 && moved((y) => y < rbox.min.y + h * 0.1) > 0.05);
  let unit = true; for (let i = 0; i < n; i++) if (Math.abs(Math.hypot(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]) - 1) > 0.01) unit = false;
  check('the dots\' directions turn along and stay one long', unit);
  poseBones(rest, {}); skinDots(mesh, bound, pos, dir);
  check('back at rest, every dot is home again', far(pos) < 0.01, far(pos).toFixed(4));
}

// Gear hanging beside a hand stays where it is when that arm goes up: the shape's points inside `where` (world units from
// the model's middle, seen from the front) are tied to the skeleton as the page does it, then `bone` turns by a radian.
export async function checkGearStays(t, id, where, bone) {
  const f = filesOf(id), R = place(await loadGlb(f.rigged)), G = place(await loadGlb(f.shape)), v = new THREE.Vector3(), pos = [], dir = [];
  const mid = new THREE.Box3().setFromObject(G).getCenter(new THREE.Vector3()), inside = (x, [a, b]) => x >= a && x <= b;
  let mesh = null; R.traverse((o) => { if (o.isSkinnedMesh && !mesh) mesh = o; });
  G.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, turn = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (!inside(v.x - mid.x, where.x) || !inside(v.y - mid.y, where.y)) continue; pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(turn).normalize(); dir.push(v.x, v.y, v.z); } });
  const p0 = new Float32Array(pos), n = pos.length / 3, out = new Float32Array(n * 3), bound = bindToSkin(mesh, p0, new Float32Array(dir)), rest = restOf(mesh.skeleton.bones);
  poseBones(rest, { [bone]: [[0, 0, 1, -1]] }); skinDots(mesh, bound, out, new Float32Array(n * 3));
  let gone = 0; for (let i = 0; i < n * 3; i += 3) if (Math.hypot(out[i] - p0[i], out[i + 1] - p0[i + 1], out[i + 2] - p0[i + 2]) > 0.3) gone++;
  poseBones(rest, {});
  t.section(`${RIGGED[id].title}: gear by the hand`);
  t.check('with the arm up the gear stays on the thigh', n > 500 && gone / n < 0.002, `${gone} of ${n} points went with the arm`);
}
