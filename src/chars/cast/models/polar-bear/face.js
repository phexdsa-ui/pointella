// Bärchen's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.25, -0.222], [-0.16, -0.234], [-0.08, -0.224], [0, -0.208], [0.08, -0.222], [0.16, -0.234], [0.25, -0.22]],
    chin: -0.44,
    eye: 0.54,
    brow: 0.74,
    chinFade: 0,
    depth: 0.75,
    eyes: [[0.235, 0.506, 0.42, 0.543, 0.594, 0.5]],
  },
  moods: {
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
  talk: {
    lips: 0.6,
  },
};
