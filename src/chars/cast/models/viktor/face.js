// Viktor's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.114, -0.161], [-0.057, -0.166], [0.01, -0.167], [0.081, -0.168], [0.172, -0.177]],
    chin: -0.49,
    jawWidth: 0.26,
    eye: 0.216,
    brow: 0.265,
    eyes: [[-0.134, 0.206, -0.254, 0.204, 0.24, 0.18], [0.13, 0.216, 0.244, 0.214, 0.244, 0.191]],
  },
  moods: {
    joy: {smile: 0.75},
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
};
