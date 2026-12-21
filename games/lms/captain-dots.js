// Last Man Standing: the captain who talks in the chill opening scene (opening.js), as a portrait of dots.
// The dots are the captain's own picture (src/chars/cast/models/captain/views/front.jpg, the head cropped at
// 440,40 to 600,232 and sampled 30 x 36), kept here as colours so the game and its app need no picture file.
// The white ground is left out; the mouth's dots part a little while the captain talks.
//
//   drawCaptain(ctx, x, y, w, t, talk)   the portrait w wide (its height is w * 36 / 30), x, y its top left;
//                                         talk 0..1: how much the mouth moves
//   CAPTAIN                               { id, name, w, h, mouth }

export const CAPTAIN = Object.freeze({
  id: 'captain', name: 'Marek',   // Phex 2026-12-21: the navy captain is Marek
  w: 30, h: 36, mouth: Object.freeze({ x0: 11, x1: 19, y0: 21, y1: 24 }),
});
const RGB = '/v7+/v7+/v7+/v7+/v7+/v7+/Pz8////////9fLvlHZvcUU7e0pAfk1ChVFHeEY9f1xUvK6p/////////v39/////v///v/+/////v///v///v7+/v7+/f/+/f7+/v7+/v7+/v7+/v7+/Pz8////7enox7+8moB6VyohVCYfWioje0g+klxPiFBEZi8nTx4Vg2Nb7ebk/////P38/v///v/+/////////////////v7+/v/+/v/+/v7+/v7+/v7+/fz9////va+uQCMhQhkRXzIrRR4YMQ8LLg0IQRgTYzIrgEpAfUY8Zy8nSBEJZT857enm/////P38/////////v///v///////v7+/v/+/////v7+/v7+/fz8////w7m2Kw0KLAoGXC0lWDEqNhURHQYCGAUCHwUDKwsGRxwWZzYtcTcsYCkeSBQLe1hT9vLw/v7+/v7+/v7+/f///v///////v7+/v7+/////v///v39/v39+Pf1XkA+JgYCNhIOTCEaRSIbLA4KIQUAIQUBGgIAEQAACAAAJA4LXzEoWiQZTh0WUh8bm4J8+vr4/v7+/v79/v///////v///v7+/v7+/////////Pz7////vrGtPxsWLg4LJgkHNhANSiEZYTkrdkc4ZjkqWDAlUSsgRikgHggFIAcGRSAZUiAWTiAZXzUx3tfT/////f37///9///+/////v7+/v7+//7//f79/v7+9/XzdFdTTiokNBUSIAMBTiYcpHdk1quS4rie27KZ1q6V3LKb3LGbvpJ7WTUmGgEBORQPWCcfVykkq5aR/////fz8/v/9///+/////v7+/v7+/v7++/v7////x725RiUfVTAsHgIASCUapnhj0KOK3bSc4ryk5sOr6cex7M+97NLA78663auSZTgrEgAAQx8XZzUsa0lF8vHv/////v3+/////v7+/v7+/v7+/v39+vr6////no2KSyYhLRQRKQ4Lk21avJF5w5V816yT37ae4r2k5sOt68267tTD69C95cGqypmAOxoSFgMCZDUsXzcx1M3M/////f38/v7+/v7+/v7+/v7+/v7++vr6////n46MLhANFAUEUDYwtZKCuI52wJN606aO3rKa4Lmg5L+n6su27NK+68264L2l4bqeqn5pIgkGPh4WXTMsu7Kx/////Pz8//7+/v7+/v7+/v7+/v7++/v6////tKupLRcUKxYVYEZAvqCTvZR90KKK2K2V37ae4Lqj5MCo6sq07tbD8NbC7cqy4byj4sGsbEpAMxMQWDk15eHf/////f38/////v7+/v7+/v7+/v7++/v6////uLOxPykoKhYUeGNeyq6ko3xosIpyyKCI2a2V3bSb37mg472m58Su0rGdupaEv5mD6My7k3lwQB4aUTcz5OPi/////f39/v7+/v7+/v7+/v7+/v7++/v7////vbm2KRcWJxQSqJiTtJmNg1xJdE49XjkrflZFx5qC2q2U0KKKgVZEZD0wlmxcwZyJ4cq6ppOLJwsISTIu6+vr/////v3+/////////v/+/v7+/v7+/f79////8e/vTDk3LxoYxLStm35zTS8iSDAlXD4xZj8vnnJe3LOctIdvbT8sWjovXkY6e1lK1LWkvaieJggHkHp2/////P38/v7+/v/+//7+/v///v/+/v7+/f39////6+blVDMvUzs1x7WrfFtOSzMnVkQ5gmhakm9dk2tV3bmj1KiUqn1ocVZKZlVMgl9Swp2Mz7erWTUuso6D/////f39/v/+/v7+/v7+/////////v7+/f39////7uvpcUk/e1pQw7CmrIZ2mnFepX1pyKOPy6WRonZh2rCa4bum4cGvz6yZzKiU2Lag4L+qz7Snk2hY17an/////v79/f7+/v7+/v7+/v7+/v7+/v7+/f7+/Pz9////kXNndk5DyLOpt5B8yZyF1KqT3begwpuEn3Fc26+X3bae5ci27NHB6c2+5MSw37ul17ans4Vy7N7U/////f38/v7+/v7+/v7+/v7+/v7+/v7+/v7++/z8////wq+pflVIuKCUp3toxZF61qeR3K+ZsYRupnVj6b6o58Cn3rql7M6/6cm34Lai2K2a1LKg0qya+PPw/////v39/v7+/v7+/v7+/v7+/v7+/v7+/v7+/f79////9fHujmhdoIN2nHNlqHFcyJR/1KONoG9dd0w9rX5ruIt21KqW4rql4rah1aKN0qaUzaSS2b2x/v7+/v7+/v/+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v79////z8O+q5GJoH9wlGRSs35oxZN8m25abEUznGtXv5SC4bum3K+W16WMzZuF0KmW0bar8uvl/v7//v7+/v///v///v7+/v7+/////v7+/v7+/v7+/v7+/v7+/Pz8////3dTPo4N1mW9dn29Ys4Ztt4pyxpeD4LGd8Mq36MSv3LCYzp+Fz6KL06+d9PLu/////f39/v7+/v7+/////v7+/////////v7+/v7+/v7+/f/+/f/+/fz9/v395+LfpIZ7nHdlmm9YkGRQd0c6eD82k1hLl1xSrHZnxJJ60qSL1ayW17qr+fn3//7+/v79/v7+/v7+/v7+/////v7+/v7+/v7+/f/+/v7+/f/+/f/+/P79/f7/+vn4rJWMnHhmnnRfjmJNbjszj05KqmVfp2VdqGtfw5F706eN1KyW28rB/////f79/v7+/v7+/////v///////v7+/v7+/v7+/v7+/v7+/v7+/f/+/f/+/Pv8////0sfBknFgkWhVmm1Vm2pUj1hGoWdWwIl11qSM1KuOzKGIxKKT7ejl/////f39/v7+/v7+/////v/+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/f/+/f/+/vz8//////34mHxtiWRSm3JcsYZsxpyB2bSc48Co4rmh2rObu5R81L2y/////f39/v7+/v7+/v7+/////v/+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/f39/v797O3sdXJvmoBxiGhUjGhVmG5ZwZN806aQ1aqUzKSPs495x6OMsp6Tq6yt/////f39/v7+/////////v///v///v7+/f7+/v7+/v7+/v7+/v7+/v7++/v6////paioAAAAh2xegWJPc1NAcUw6cko4fVRBgllEl3FasYty4b+oj3tsGiAh8PHy/////f39/////////////v///v7+/f7+/v7+/v7+/v7+/v7+/v7++/v6/v7+lpudLjAuTjQmaEk4Zkg3aUk2Yj8saEUxkGxVuJV6yqeN4LmbhnNmPUpR0NTW/f39+/v7/v7+/////v///v7+/v7+/f/+/v7+/f39/Pz8+/v7/v7+////9fb3f4SGSFJVLi8sSjUpYUEwZEMxe1dBmnZcu5d8yqeM1bCUnIp6UmFjXG92pKqv/////////P39/Pv8/P39/v7+/v7+/v/+/v7+////////////+/z729zcjo+SaG1wPUhLHSkuKC8vblE+elZBkm5VtpF3xaCG2LKXrpJ+NUhNQVlhYnJ4eYSIvsDB7u7u/////////////v7++/v7/Pz8/f39+fn50tLTk5OVVVZYMTI1Nzg9VFpfKjY5GCcrJi80gWJNn3lfpoJovpl/y6eN0qyRaVVGK0VLN1FYVGhuZ3R6OzxCT01SfHx/s7S24OHi////////////////XFteODc9JSQpJCMmJCUnJCUpKC4zIiwxGSkvKjQ0jGpTuJJ1vJR7w56DzaiNv5l/QzUpMUtRPVheSWJnRE5UOjg+NDY6MTI2MzU5SkxPb3FznJ2fzc3O8/P0MC80NDI4NDM3NTQ2KSgsJSswJDI4GikvGScrMTo9nXdeyaaMyqWKxZuDy6SLuZZ+QDIkNVBUPlhhPlVdOkhPNzk/ODk8PT5BPT1COzxANzg8NjY6Pj1CV1hcOjk+QD9DPjxBMjQ7MD1ENk1VLUZPKD1GIDE2ND5BuJeA5MCl3r+n1a2T1KmN1rCXV0xBNUpRQ1pfS2BnR19mQFRaOEJHODk/Pz9DQkRHQkNHQUJHPT5DOjtAPDtAOTpAND5FM0lQN1JZOVNbLkVOK0FJMEhQM0pRTlhak4h8zrWh1rafsJqJf4F7UGFmTmRrV2txTmRrQ1xjQ11kRF1jPlJXO0RJQEJHRUZJRUZKSktQTE1SMzxENUpQN1JYM01VOFBYOlJZMUlQLURMMklRO1FZOlNcMElQUl9gaXN1TF9mRl5mU2hvVWhvUGZtSGFnQltiRF1kRV1kR2FnSGFnQVNZPEVKRkdMSkxRWVxg';

let dots = null;   // [x, y, r, g, b, mouth]
function decode() {
  const s = atob(RGB), out = [];
  for (let y = 0; y < CAPTAIN.h; y++) for (let x = 0; x < CAPTAIN.w; x++) {
    const i = (y * CAPTAIN.w + x) * 3, r = s.charCodeAt(i), g = s.charCodeAt(i + 1), b = s.charCodeAt(i + 2);
    if (Math.min(r, g, b) > 222 && Math.max(r, g, b) - Math.min(r, g, b) < 18) continue;   // the white ground
    const m = CAPTAIN.mouth, mouth = x >= m.x0 && x <= m.x1 && y >= m.y0 && y <= m.y1 ? (y >= (m.y0 + m.y1) / 2 ? 1 : -1) : 0;
    out.push([x, y, r, g, b, mouth]);
  }
  return out;
}

export function drawCaptain(ctx, x, y, w, t, talk = 0) {
  dots ??= decode();
  const c = w / CAPTAIN.w, open = talk * Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.4) * c * 0.9;
  for (const [dx, dy, r, g, b, m] of dots) {
    const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath(); ctx.arc(x + (dx + 0.5) * c, y + (dy + 0.5) * c + m * open * 0.5, c * (0.3 + 0.2 * lum), 0, Math.PI * 2); ctx.fill();
  }
}
