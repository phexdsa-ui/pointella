// All rigged characters, one entry each (docs/characters.md, "Models made with
// Tripo"). Adding a character: its folder models/<id>/ (README.md, source/,
// views/ with front, left, back, right .jpg and face.json, its models), then an entry here; the rigged
// characters page and the Resources tests pick it up.
//   shape   the model the dots sit on (the high poly)
//   rigged  the same model with its skeleton
//   lines   the clean mesh the highlight lines come from (null: the shape);
//           angle, minLen: how sharp and long an edge must be to get a line
//   texture the textured model (Phex textured the high poly on the Tripo website):
//           drawn as it is with only the highlight dots on top (build-textured.js)
//   texFace where the textured model's face is, under its nose (its mouth's seam, corners, chin, eyes,
//           brows, the mouth's middle off the nose: face-rig.js faceOf; measured on a front picture with
//           a grid, straight on without perspective: seamLine and eyes too; the face lines are for the dots' model and miss it by a little)
//   tint    the page's two sky colours
//   muzzle  an animal's face: a dark nose at the front of a longer muzzle (the resource checks allow for it)
//   draftFace its face is not ready to talk (a first guess, or a muzzle the face rig does not fit yet): not in the
//           talking frame (games/talk.html) until they are measured on it
//   stiff   its hands hold things and its cape hangs on its arms: it does not fight (games/fight.html), and
//           the page's fight moves are left out for it (Phex: "Ivan has the arm problem")
export const RIGGED = {
  'green-man': { title: 'Jade', shape: 'green-man-high.glb', rigged: 'green-man.glb', lines: null, angle: 0.45, minLen: 0.6, tint: ['40,200,140', '60,120,230'] },
  mechanic: { title: 'Nova', texture: 'mechanic-tex.glb', texFace: { seamLine: [[-0.142, -0.1], [-0.08, -0.097], [0, -0.093], [0.08, -0.093], [0.142, -0.086]], chin: -0.3, eye: 0.27, brow: 0.38, eyes: [[0.1, 0.248, 0.28, 0.285, 0.302, 0.238]] }, shape: 'mechanic-high.glb', rigged: 'mechanic.glb', lines: 'mechanic-low.glb', angle: 1.0, minLen: 2, tint: ['60,110,230', '160,80,220'] },
  captain: { title: 'Marek', texture: 'captain-tex.glb', texFace: { seamLine: [[-0.155, -0.108], [-0.08, -0.116], [0, -0.12], [0.08, -0.117], [0.15, -0.106]], chin: -0.35, eye: 0.3, brow: 0.4, chinFade: 0.03, eyes: [[0.107, 0.273, 0.29, 0.305, 0.323, 0.274]] }, shape: 'captain-high.glb', rigged: 'captain.glb', lines: 'captain-low.glb', angle: 0.8, minLen: 1.5, tint: ['40,140,150', '60,90,200'] },
  raider: { title: 'Rook', texture: 'raider-tex.glb', texFace: { seamLine: [[-0.155, -0.113], [-0.08, -0.108], [-0.03, -0.102], [0, -0.107], [0.04, -0.102], [0.09, -0.107], [0.155, -0.107]], chin: -0.35, eye: 0.29, brow: 0.4, chinFade: 0.03, jawWidth: 0.24, eyes: [[0.11, 0.27, 0.3, 0.3, 0.315, 0.262]] }, shape: 'raider-high.glb', rigged: 'raider.glb', lines: 'raider-low.glb', angle: 1.0, minLen: 2, tint: ['40,190,190', '90,110,220'] },
  'punk-man': { title: 'Spike', texture: 'punk-man-tex.glb', texFace: { seamLine: [[-0.17, -0.15], [-0.08, -0.147], [0, -0.145], [0.07, -0.138], [0.165, -0.13]], chin: -0.42, eye: 0.275, brow: 0.355, chinFade: 0.03, eyes: [[0.108, 0.257, 0.287, 0.287, 0.297, 0.252]] }, shape: 'punk-man-high.glb', rigged: 'punk-man.glb', lines: 'punk-man-low.glb', angle: 1.0, minLen: 2, tint: ['50,100,230', '40,190,170'] },
  'punk-woman': { title: 'Nyx', texture: 'punk-woman-tex.glb', texFace: { seamLine: [[-0.15, -0.127], [-0.08, -0.135], [0, -0.143], [0.08, -0.134], [0.15, -0.13]], chin: -0.36, eye: 0.28, brow: 0.385, eyes: [[0.104, 0.272, 0.285, 0.286, 0.312, 0.247]] }, shape: 'punk-woman-high.glb', rigged: 'punk-woman.glb', lines: 'punk-woman-low.glb', angle: 1.0, minLen: 2, tint: ['220,50,170', '90,60,200'] },
  'femme-fatale': { title: 'Vesper', texture: 'femme-fatale-tex.glb', texFace: { seamLine: [[-0.155, -0.105], [-0.11, -0.122], [-0.06, -0.117], [0, -0.12], [0.06, -0.112], [0.11, -0.113], [0.135, -0.118]], chin: -0.34, eye: 0.28, brow: 0.39, eyes: [[0.11, 0.245, 0.285, 0.29, 0.312, 0.258]] }, shape: 'femme-fatale-high.glb', rigged: 'femme-fatale.glb', lines: 'femme-fatale-low.glb', angle: 1.0, minLen: 2, tint: ['190,40,60', '200,150,60'] },
  'polar-bear': { title: 'Bärchen', muzzle: true, texture: 'polar-bear-tex.glb', texFace: { seamLine: [[-0.25, -0.222], [-0.16, -0.234], [-0.08, -0.224], [0, -0.208], [0.08, -0.222], [0.16, -0.234], [0.25, -0.22]], chin: -0.44, eye: 0.54, brow: 0.65, chinFade: 0, depth: 0.75, eyes: [[0.235, 0.506, 0.42, 0.543, 0.594, 0.5]] }, shape: 'polar-bear-high.glb', rigged: 'polar-bear.glb', lines: 'polar-bear-low.glb', angle: 1.0, minLen: 2, tint: ['120,200,230', '40,170,170'] },
  delinda: { title: 'Delinda', texture: 'delinda-tex.glb', texFace: { seam: -0.123, corner: 0.15, chin: -0.34, eye: 0.265, brow: 0.38, cx: 0, chinFade: 0, jawWidth: 0.26 }, shape: 'delinda-high.glb', rigged: 'delinda.glb', lines: 'delinda-low.glb', angle: 1.0, minLen: 2, tint: ['40,150,150', '200,160,70'] },
  warrior: { title: 'Ivan', stiff: true, texture: 'warrior-tex.glb', texFace: { seamLine: [[-0.14, -0.066], [-0.06, -0.062], [0.02, -0.06], [0.08, -0.047], [0.15, -0.036]], chin: -0.27, eye: 0.31, brow: 0.36, eyes: [[-0.075, 0.305, -0.275, 0.293, 0.321, 0.272], [0.05, 0.315, 0.235, 0.35, 0.355, 0.304]] }, shape: 'warrior-high.glb', rigged: 'warrior.glb', lines: 'warrior-low.glb', angle: 1.0, minLen: 2, tint: ['200,150,60', '120,60,200'] },
};

// Where a character's files are, from a page at depth `base` ('../' from games/ or tests/).
export const filesOf = (id, base = '../') => {
  const R = RIGGED[id], m = `${base}src/chars/cast/models/${id}`, v = `${m}/views`; // one folder a character: README, source/, views/, its models
  return { texture: R.texture && `${m}/${R.texture}`, shape: `${m}/${R.shape}`, rigged: `${m}/${R.rigged}`, lines: R.lines && `${m}/${R.lines}`, views: v, face: `${v}/face.json`, paint: `${m}/paint.png` };
};
