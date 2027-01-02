// What each 3D page may cost (docs/engine.md, "What a page costs"), read by tests/test-speed.html.
//   calls      draw calls a frame
//   triangles  thousands a frame
//   points     thousands of dots a frame
//   sent       kB of models and pictures handed to the graphics card a frame: what a script moves dot by dot shows here
//   memory     MB on the graphics card: pictures, models and what is drawn into
//   code       ms of script a frame, on a machine as fast as the one it was measured on; only a rough guard (see the page)
// The numbers are what was measured; the test allows SLACK more. Over it, first try to make the change cheaper; when it is worth
// its price, put the new number here in the same pull request and say why in it. A page that got cheaper: lower its number.
export const SLACK = 1.2;
export const PAGES = [
  { id: 'brawl', calls: 11, triangles: 699, points: 26.5, sent: 152.8, memory: 105, code: 1.8 },
  { id: 'characters', calls: 5, triangles: 386, points: 4.4, sent: 6.4, memory: 70, code: 0.9 }, // 18 MB of it the studio's light: the shadow's picture and what leather and metal mirror
  { id: 'racer', calls: 18, triangles: 91, points: 24.6, sent: 30.4, memory: 33, code: 0.9 },
  { id: 'relic', calls: 332, triangles: 582, points: 22.6, sent: 25.6, memory: 106, code: 3.6 }, // Ivan in skirt, cape and long hair (phone versions): 21 kB is where their guide points are, 31 MB their pictures and his newer body's
  { id: 'ships', calls: 2, triangles: 300, points: 8.4, sent: 0, memory: 23, code: 0.5 },
  { id: 'monsters', calls: 1, triangles: 300, points: 0, sent: 0, memory: 31, code: 0.5 },
  { id: 'buildings', calls: 40, triangles: 298, points: 73, sent: 0, memory: 51, code: 0.5 }, // built by code: one part in many places, tiling plates with relief and shine (its triangles are a ninth of what they were)
  { id: 'face', calls: 2, triangles: 340, points: 0, sent: 4.1, memory: 59, code: 0.9 },
  { id: 'designer', calls: 8, triangles: 371, points: 6.7, sent: 6.4, memory: 46, code: 1.4 },
  { id: 'shipyard', calls: 20, triangles: 31, points: 26.1, sent: 0, memory: 28, code: 0.6 },
  { id: 'galaxy', calls: 11, triangles: 0, points: 61, sent: 0, memory: 2, code: 0.4 }, // the sky, the mist, distant galaxies and what lies in the void are six calls more
  { id: 'galaxy-real', calls: 13, triangles: 2, points: 41.9, sent: 24, memory: 15, code: 0.8 }, // close, in Realistic: the baked sky (12 MB), and where the planets are, sent as they go round
  { id: 'galaxy-neon', calls: 16, triangles: 3, points: 43, sent: 24, memory: 15, code: 0.8 }, // the same in Neon: the floor, and the stars, suns and planets once more in it
  { id: 'galaxy-tact', calls: 11, triangles: 1, points: 17, sent: 1, memory: 13, code: 1 }, // the tactical map in an island: two boards of slabs over the baked sky
  { id: 'interior', calls: 212, triangles: 384, points: 62.9, sent: 57.1, memory: 79, code: 4.7 }, // with its crew of ten (test-station-crew.html)
  { id: 'systems', calls: 6, triangles: 82, points: 6.2, sent: 0, memory: 18, code: 1 }, // 16 MB of it the space behind the system, painted once into a picture of 2048 x 2048 (docs/engine.md)
  { id: 'talk', calls: 3, triangles: 340, points: 7.4, sent: 4.1, memory: 70, code: 0.9 },
  { id: 'fight', calls: 10, triangles: 699, points: 26.5, sent: 12.8, memory: 95, code: 1.8 },
  { id: 'scene', calls: 16, triangles: 688, points: 59.4, sent: 0, memory: 218, code: 1.8 }, // the Vault is a real model: its plates' pictures (43 MB), their lights and the beams
  { id: 'pirates', calls: 24, triangles: 705, points: 0.1, sent: 12.4, memory: 107, code: 1.5 }, // Grimm twice, once for his own shadow; what the film look draws into
  { id: 'film', calls: 81, triangles: 493, points: 2.6, sent: 88.7, memory: 426, code: 3.2 }, // the boarding in the opening film: people on the deck, fleets behind them; all sets of the film are in memory; Ivan in moving clothes is 31 MB of it, and twice 21 kB
  { id: 'intro', calls: 42, triangles: 735, points: 0.3, sent: 50.8, memory: 288, code: 3.3 }, // the pirates' story in its fight: two whole characters (Ivan in moving clothes: 21 kB, 61 MB with the small coats), four small ones, the hall; the station, the planet and the ships of its other chapters are in memory too
  { id: 'dice', calls: 74, triangles: 12, points: 0, sent: 44.8, memory: 32, code: 2.7 },
];
