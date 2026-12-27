// What the maths of a battle costs, for the fps details (Phex, 2026-12-27: "math is a detail of the FPS tab?", "split it between pool
// handled and single handled"). A pool's step is far shorter than a phone's clock can tell, so it is a mean over the last LAST steps.
//
//   createCost() -> { add(all, pools), all, pools, single }   add: once a step, the ms of the whole step and of its pools; the others:
//                   ms a step lately. single: what goes fleet by fleet: all of today's rules; with the pools, who goes home and the
//                   ships of each fleet for the screen
//   costText(cost) -> the two lines
const LAST = 100;   // 5 s of a fight

export function createCost() {
  let n = 0, all = 0, pools = 0;
  return {
    add(a, p = 0) { n = Math.min(LAST, n + 1); all += (a - all) / n; pools += (p - pools) / n; },
    get all() { return all; }, get pools() { return pools; }, get single() { return Math.max(0, all - pools); },
  };
}
export const costText = (c) => `maths ${c.all.toFixed(3)} ms a step\npools ${c.pools.toFixed(3)} · single ${c.single.toFixed(3)}`;
