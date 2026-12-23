// Nova's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.153, -0.197], [-0.08, -0.191], [0, -0.189], [0.08, -0.189], [0.146, -0.185]],
    chin: -0.42,
    jawWidth: 0.26,
    eye: 0.205,
    brow: 0.32,
    eyes: [[0.115, 0.193, 0.285, 0.205, 0.236, 0.159], [-0.135, 0.193, -0.303, 0.202, 0.236, 0.159]],
  },
  moods: {
    joy: {smile: 0.75},
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
};
