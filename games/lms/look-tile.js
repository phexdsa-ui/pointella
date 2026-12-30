// Last Man Standing: one look out of a treasure (treasure.js) alone on a tile, for the Hangar and the Depot.
//   drawLook(g, w, h, look, t, { color, fleet })   color: your team's, hex; fleet: the ships you fly (fleets.js)
import { drawMothership, drawFlagship } from './looks.js';
import { drawMsDeco, drawCrown, drawTrail, drawGlow } from './deco.js';
import { pieceModel } from './hall-art.js';
import { drawHall } from './hall-models.js';

export function drawLook(g, w, h, L, t, { color: tc, fleet }) {
  const x = w / 2, y = h / 2;
  if (L.slot === 'mothership') { drawMothership(g, x, y, 14, t, tc, { fleet: fleet }); drawMsDeco(g, x, y, 14, t, { [L.part]: L.col }); }
  else if (L.slot === 'flagship') { drawFlagship(g, x, y + 6, 6, tc, -Math.PI / 2, 'guard', t, { fleet: fleet }); drawCrown(g, x, y + 6, 6, -Math.PI / 2, t, L.col); }
  else if (L.slot === 'fleet') { for (let i = 0; i < 3; i++) { const sx = x - 18 + i * 18, sy = y + (i % 2) * 8; if (L.part === 'glow') drawGlow(g, sx, sy, 6, 0, L.col); else drawTrail(g, sx, sy, 6, 0, t, L.col, i); g.fillStyle = tc; g.beginPath(); g.arc(sx, sy, 2.6, 0, Math.PI * 2); g.fill(); } }
  else { const m = pieceModel(L.part === 'heart' ? 'heart' : 'dust', L.id.replace(/^(heart|dust)-/, ''), { a: L.col, b: 'ink' }); drawHall(g, m, w, h, t, { yaw: 0.6, pitch: 0.4, zoom: 1.2, dot: 0.8 }); }
}
