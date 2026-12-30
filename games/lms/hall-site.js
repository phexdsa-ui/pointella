// Last Man Standing: a Wing hall standing in its system (docs/lms/wings.md step 3). The hall places and the
// own-hall system (galaxy.js layout 6) show the hall the server names (net.hall); this is where it stands and how
// the game's map draws it. Only a look: nothing in the rules knows of it.
//
//   hallSpot(g)                  { x, y, r } where the hall stands in this system (world units)
//   hallSite(hall)               { hall, model } the model made once for that hall (null: none)
//   drawHallSite(ctx, g, site, v)  v: { S(x, y) -> [sx, sy], z, t }: the model up close, a gold dot far out, its tag
//   nearHall(g, x, y)            true when a point (your mothership) is at the hall's heart: where treasures are analysed

import { hallModel, stale } from './hall-art.js';
import { drawHall } from './hall-models.js';
import { unpackRecipe, hallSpot, nearHall } from './hall.js';
import { longTag } from './wings.js';
import { TEAMS } from './rules.js';
import { BRAND } from '../../ui/brand.js';
import { hex as rgbOf } from '../../src/core/paint2d.js';


export { hallSpot, nearHall };   // (in hall.js: the server checks them too)

let last = null;
export function hallSite(hall) {
  if (!hall?.recipe) return null;
  const key = `${hall.recipe}|${hall.tier}|${hall.n}`;
  if (last?.key !== key || stale(last.model)) last = { key, hall, model: hallModel(unpackRecipe(hall.recipe), { tier: Math.max(1, hall.tier | 0), members: hall.n, on: hall.n }) };
  return { hall, model: last.model };
}

export function drawHallSite(ctx, g, site, { S, z, t }) {
  if (!site) return;
  const s = hallSpot(g), [sx, sy] = S(s.x, s.y), r = s.r * z, team = rgbOf(TEAMS[site.hall.team]?.color ?? BRAND.color.dot);
  if (sx < -r * 2 || sy < -r * 2 || sx > ctx.canvas.width + r * 2 || sy > ctx.canvas.height + r * 2) return;
  if (r > 18) {
    const w = r * 2.4;
    ctx.save(); ctx.translate(sx - w / 2, sy - w / 2);
    drawHall(ctx, site.model, w, w, t, { pitch: 0.42, zoom: 0.95, step: r > 120 ? 1 : r > 60 ? 2 : 3, team, dot: Math.max(0.8, w / 320) });
    ctx.restore();
  } else { ctx.fillStyle = BRAND.color['mood-amber']; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, r * 0.4), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
  // its tag under it, in the face's blue (a label of the UI over the art)
  ctx.save(); ctx.font = `400 ${Math.round(Math.max(11, Math.min(16, r * 0.12)))}px ${BRAND.font.display}`; ctx.textAlign = 'center';
  ctx.fillStyle = BRAND.color['dot-soft']; ctx.globalAlpha = 0.9; ctx.fillText(`[${longTag(site.hall.team, site.hall.tag)}]`, sx, sy + Math.max(r * 1.15, 14) + 12); ctx.restore();
}
