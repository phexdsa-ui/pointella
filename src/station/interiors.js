// The interiors to start from in the Interior designer (docs/interior-designer.md). Home is Phex's mock-up of 2026-12-17, made solid.
const deg = (a) => Math.round(a * 180 / Math.PI), two = (v) => Math.round(v * 100) / 100;
const look = (x, z, tx, tz) => deg(Math.atan2(-(tz - z), tx - x)); // the turn that looks from x, z to tx, tz
const put = (part, x, z, turn = 0, more = {}) => ({ part, at: [two(x), two(z)], turn, ...more });

// Five chairs on one arc round the table, all looking at it. The middle one is there from the start, the next ones open beside it,
// so at every level each captain has a chair and the row stays even.
export const CHAIR_LEVELS = [9, 3, 1, 6, 14];
const DESK_LEVELS = [9, 5, 1, 2, 12];
const TABLE = [-1, 0], chairs = (r = 3, step = 0.5) => CHAIR_LEVELS.map((level, k) => { const a = Math.PI + (k - 2) * step, x = TABLE[0] + Math.cos(a) * r, z = Math.sin(a) * r; return put('chair', x, z, look(x, z, ...TABLE), level > 1 ? { level } : {}); });
const desks = () => [-0.9, -0.45, 0, 0.45, 0.9].map((a, k) => { const x = Math.cos(a) * 5.6, z = Math.sin(a) * 5.6; return put('console', x, z, look(x, z, 0, 0), { ...(k === 2 ? { colour: '#ffb347' } : {}), ...(DESK_LEVELS[k] > 1 ? { level: DESK_LEVELS[k] } : {}) }); });

const bridge = { items: [put('holo', ...TABLE), ...chairs(), ...desks()] };
const hangar = { items: [put('dart', -2.9, -3.6), put('lance', 2.4, -3.7, 0, { level: 3 }), put('ward', 0.2, 3.7, 0, { level: 5 }), put('dart', 4.4, 3.7, 0, { level: 6 }), put('lance', -4.1, 3.7, 0, { level: 10 }), put('ward', 4.4, 0, 0, { level: 10, size: 0.9 }), put('crane', -0.2, -4.6, 0, { level: 6 })] };
const refinery = { items: [put('smelter', 0, 0), put('tank', -3, -3.6, 0, { colour: '#ffb347' }), put('tank', 3, -3.6), put('tank', -3, 3.6, 0, { colour: '#5ef0a0', level: 7 }), put('tank', 3, 3.6, 0, { colour: '#ff7a5c', level: 10 })] };
const engine = { items: [put('reactor', 0, 0), put('halo', 0, 0, 0, { level: 9 })] };
const observ = { items: [put('telescope', 0, 0, 0)] };

export const INTERIORS = {
  home: { title: 'Home', line: 'Five rooms as first drawn', interior: { rooms: { bridge, hangar, refinery, engine, observ }, hall: {} } },
  lived: { title: 'Lived in', line: 'With a corner to rest in', interior: { hall: { paint: { light: '#ffd166' } }, rooms: {
    bridge: { paint: { light: '#ffd166' }, items: [...bridge.items, put('plant', -4.1, -4.4), put('plant', -4.1, 4.4), put('sofa', 0.2, -5.6, look(0.2, -5.6, 0, 0), { colour: '#ff7a5c' }), put('sofa', 0.2, 5.6, look(0.2, 5.6, 0, 0), { colour: '#ff7a5c' })] },
    hangar: { items: [...hangar.items.filter((it) => it.part !== 'lance' || it.level < 10), put('crate', -4.9, 4.6, 45), put('crate', -3.2, 5.4, 0), put('locker', -6.2, -2.3)] },
    refinery: { items: [...refinery.items, put('battery', 0, -5.6, 270), put('screen', 6.4, 0, 180), put('lamp', 5.2, 1.6), put('lamp', 5.2, -1.6)] },
    engine: { items: [...engine.items, ...[-1, 1].flatMap((s) => [put('battery', 2.6, s * 6.2, s < 0 ? 270 : 90), put('battery', -2.6, s * 6.2, s < 0 ? 270 : 90)]), put('console', 6, 0, 180), put('bunk', -5.2, 4.4, 45)] },
    observ: { paint: { light: '#ff4fa3' }, items: [put('telescope', 1.2, 0), put('globe', -1.8, 3.4), put('table', -1.6, -3.4), put('sofa', 3.6, 4, look(3.6, 4, 1.2, 0)), put('plant', 4.6, -3.2), put('plant', 5.4, -1.8, 0, { size: 0.8 }), put('lamp', 1.4, -5.4)] } } } },
  bare: { title: 'Empty', line: 'Five rooms and one chair', interior: { rooms: { bridge: { items: [chairs()[2]] }, hangar: {}, refinery: {}, engine: {}, observ: {} }, hall: {} } },
};
