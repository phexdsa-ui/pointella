// Echo's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.114, -0.203], [-0.075, -0.2], [0, -0.199], [0.081, -0.199], [0.172, -0.191]],
    chin: -0.51,
    jawWidth: 0.25,
    eye: 0.202,
    brow: 0.295,
    eyes: [[-0.098, 0.188, -0.25, 0.188, 0.231, 0.163], [0.125, 0.192, 0.27, 0.193, 0.231, 0.16]],
  },
  moods: {
    joy: {smile: 0.75},
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
};
