// The concert's palace from outside (docs/concert-film.md): built by script in Blender (tools/blender/palace.py), its parts put round the hall here. In the hall's measures (hall.js).
//   const root = await createPalace({ mirror, light })     mirror: what gold and glass mirror; light: the phone's lighter parts
import { place, placed } from './parts.js';

const PI = Math.PI, WALL = 60, ENDS = [-98, 204], MID = 53, BAYS = 17, FREE = 5; // the walls outside, how many bays a long side has, how many of them its middle gable takes
const SHINE = { gold: 1.5, stone: 0.3, roof: 0.9 };
export function createPalace({ mirror, light = false }) {
  const from = ENDS[0] + 30, L = (ENDS[1] - 30 - from) / BAYS, Bay = [];
  for (let i = 0; i < BAYS; i++) if (Math.abs(i - (BAYS - 1) / 2) > FREE / 2) { const z = from + (i + 0.5) * L; Bay.push(place(WALL, 0, z, 0, L / 15), place(-WALL, 0, z, PI, L / 15)); }
  return placed('palace', { light }, { Bay, Tower: [place(58, 0, ENDS[1] - 12), place(58, 0, ENDS[0] + 12, PI / 2), place(-58, 0, ENDS[0] + 12, PI), place(-58, 0, ENDS[1] - 12, -PI / 2)], Portico: [place(0, 0, ENDS[1]), place(0, 0, ENDS[0], PI), place(WALL, 0, MID, PI / 2), place(-WALL, 0, MID, -PI / 2)], Foot: [place(0, 0, 0)], Roof: [place(0, 0, 0)] },
    (m) => { m.envMap = mirror; m.envMapIntensity = SHINE[m.name] ?? 0.3; if (m.name === 'glass') m.emissiveIntensity = 1.7; });
}
