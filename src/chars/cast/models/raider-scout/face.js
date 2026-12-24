// The scout's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.155, -0.183], [-0.075, -0.188], [0.01, -0.197], [0.08, -0.189], [0.165, -0.18]],
    chin: -0.45,
    jawWidth: 0.26,
    eye: 0.195,
    brow: 0.27,
    eyes: [[-0.112, 0.189, -0.278, 0.192, 0.214, 0.171], [0.118, 0.189, 0.284, 0.192, 0.214, 0.171]],
  },
  moods: {
    joy: {smile: 0.75},
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
};
