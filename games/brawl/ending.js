// The end of a whole fight (docs/brawl.md, "The end of a fight"): the winner poses; then, after a win, the next rival, after a loss
// "Continue?" with a count from 9. No buttons: a tap goes on, a swipe goes to the select screen.
//   const e = createEnding({ lost })
//   e.stage         'pose' | 'count' | 'over' (nobody tapped: game over); e.left: what the count shows
//   e.step(secs)    a bit further; -> 'count' (each time the count changes, the first time too), 'over', 'menu' (time to leave) or null
//   e.tap()         -> 'next' (won: the next rival), 'again' (the same fight once more), 'count' (on to the count) or null (too early)
//   e.swipe()       -> 'menu' or null (too early)
export const ENDING = { deaf: 0.8, pose: 5, from: 9, beat: 1, over: 2 }; // seconds: no touch counts yet (the last blows are still
// being swiped); the pose after a loss, before the count; one number; "Game over"
export function createEnding({ lost }) {
  let t = 0;
  const go = (stage) => { E.stage = stage; t = 0; return stage; };
  const E = {
    stage: 'pose', left: ENDING.from, lost,
    step(secs) {
      t += secs;
      if (E.stage === 'pose') return lost && t >= ENDING.pose ? go('count') : null;
      if (E.stage === 'over') return t >= ENDING.over ? 'menu' : null;
      if (t < ENDING.beat) return null;
      if (E.left === 0) return go('over');
      t -= ENDING.beat; E.left--; return 'count';
    },
    tap() {
      if (E.stage === 'over') return 'menu';
      if (E.stage === 'count') return t < 0.25 && E.left === ENDING.from ? null : 'again';
      return t < ENDING.deaf ? null : lost ? go('count') : 'next';
    },
    swipe: () => (E.stage === 'pose' && t < ENDING.deaf ? null : 'menu'),
  };
  return E;
}
// how each of them poses on the select screen (its pictures: tools/brawl-art.mjs) and as the winner: [move, how far into it (0..1)]
export const POSES = { mechanic: ['taunt', 0.3], captain: ['salute', 0.4], raider: ['highKick', 0.45], 'punk-man': ['taunt', 0.8], 'punk-woman': ['melee', 0.4], 'femme-fatale': ['grumpy', 0.4], 'polar-bear': ['taunt', 0.8], delinda: ['joy', 0.6], warrior: ['joy', 0.6], doge: ['grumpy', 0.4] };
export const WINS = { ...POSES, raider: ['taunt', 0.3], doge: ['joy', 0.6] }; // seen from so near, Rook's kick has an arm before the face
// with something in the hand the arms stay away from the face: a blade would lie across it
export const poseOf = (id, grips, poses = POSES) => { const p = poses[id] ?? ['joy', 0.6]; return grips && /taunt|salute|grumpy/.test(p[0]) ? ['joy', 0.6] : p; };
export const openHand = (move) => /salute|grumpy|joy/.test(move);
// where the camera goes, on a wide and on an upright screen: how far away, how far above the chest it looks, how high it stands, how far
// to the side (the winner on the right, the words on the left); turn: off the side view of the two, upright more so both fit
export const SHOTS = {
  pose: { wide: { dist: 14.5, lift: 0.9, tilt: -0.16, side: -4.6 }, tall: { dist: 26, lift: -2.6, tilt: -0.1, side: 0 } },
  count: { wide: { dist: 21, lift: 3.6, tilt: 0.02, side: -4, turn: -0.35 }, tall: { dist: 38, lift: 6, tilt: 0.06, side: 0, turn: -0.8 } },
};
