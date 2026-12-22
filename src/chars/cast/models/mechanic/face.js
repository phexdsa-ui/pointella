// Nova's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.15, -0.083], [-0.08, -0.088], [0, -0.091], [0.08, -0.089], [0.138, -0.081]],
    chin: -0.3,
    eye: 0.27,
    brow: 0.38,
    eyes: [[0.107, 0.246, 0.272, 0.262, 0.289, 0.228], [-0.105, 0.246, -0.272, 0.262, 0.291, 0.226]],
  },
  moods: {
    joy: {smile: 0.75},
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
};
