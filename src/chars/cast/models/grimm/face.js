// Grimm's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.168, -0.212], [-0.13, -0.201], [-0.07, -0.184], [0, -0.18], [0.081, -0.179], [0.15, -0.19], [0.2, -0.203]],
    chin: -0.66,
    jawWidth: 0.32,
    eye: 0.232,
    brow: 0.29,
    eyes: [[-0.112, 0.222, -0.258, 0.218, 0.26, 0.193], [0.108, 0.224, 0.282, 0.23, 0.264, 0.203]],
  },
  moods: {
    joy: {smile: 0.75},
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
};
