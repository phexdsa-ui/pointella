// Doge's face: written by the Face tool (games/face.html). What each part means: src/chars/face-tune.js
export default {
  marks: {
    seamLine: [[-0.5, -0.17], [-0.4, -0.22], [-0.22, -0.26], [-0.01, -0.225], [0.18, -0.273], [0.3, -0.272], [0.4, -0.235], [0.5, -0.17]],
    chin: -0.53,
    eye: 0.42,
    brow: 0.66,
    chinFade: 0,
    depth: 1.15,
    eyes: [[-0.28, 0.377, -0.51, 0.436, 0.497, 0.333], [0.26, 0.36, 0.528, 0.42, 0.5, 0.333]],
  },
  moods: {
    joy: {smile: 0.85, jawOpen: 0.05, eyeSquint: 0.25},
    sadness: {smile: -1, browInnerUp: 1, eyeClose: 0.3, lipPress: 0.4},
    anger: {smile: -1, browFurrow: 1, eyeSquint: 0.7, lipPress: 0.8, eyeClose: 0.2},
    fear: {strength: 0.42, smile: -1, jawOpen: 0.86, eyeWide: 1, lipPress: 1},
  },
  talk: {
    jaw: 0.8,
    lips: 0.6,
  },
};
