// Our films put together (docs/opening-film.md): the station's halls and people (intro/), the fleets, whales and monsters (battle/), a shot list.
//   const film = await createStory(stage, { film, step })      film: 'opening', 'pirates', 'battle', 'newyear' or 'concert' (FILMS in shots.js); only what it needs is loaded
//     .cut        { shots, secs, hits, show(t, faces) } (shots.js)      .draw()   the picture as it stands, with the film look
//     .people     everybody in it (intro/people.js), if there are any      .view({ set, id }, at, faces, change)   one scene
// Everything follows from the film's time: played, jumped about in or recorded picture by picture, it is the same film.
import * as THREE from 'three';
import { createFilm } from '../engine/film.js';
import { createIntro } from './intro/film.js';
import { createLights } from './intro/kit.js';
import { CAST } from './intro/people.js';
import { createArmada } from './battle/armada.js';
import { cutOf, FILMS } from './shots.js';

const GUESTS = [['captain', { jaw: true }], ['delinda', { small: true }], ['mechanic', { small: true }], ['polar-bear', { small: true }]]; // who is only in the opening

// light: what a phone gets. more (with light): the step in between, everybody whole but in fewer triangles and smaller pictures (docs/new-year-film.md, "Three sizes")
export async function createStory(stage, { film: name = 'opening', dots, light = false, more = false, step = async () => {} } = {}) {
  const { shots, needs } = FILMS[name], both = needs.length > 1; let intro = null, armada = null; stage.scene.background = new THREE.Color(0, 0, 0);
  if (needs.includes('party')) { // the New Year film: one set of its own (party/party.js)
    const { createParty } = await import('./party/party.js'), film = createFilm(stage, { lean: light }), party = await createParty(stage, { film, dots, light, more: light && more, step }), S = { name, party, people: party.people, intro: null, armada: null, film, draw() { film.draw(); }, set clock(t) { party.clock = t; }, view: (c, at, faces, change) => party.view(c, at, faces, change) }; S.cut = cutOf(S, shots, {}, FILMS[name].beat); return S;
  }
  if (needs.includes('concert')) { // the New Year's concert (concert/concert.js): it stands in the party's place, the page asks both the same things
    const { createConcert } = await import('./concert/concert.js'), film = createFilm(stage, { lean: light }), party = await createConcert(stage, { film, light, step }), S = { name, party, people: party.people, intro: null, armada: null, film, draw() { film.draw(); }, set clock(t) { party.clock = t; }, view: (c, at, faces, change) => party.view(c, at, faces, change) }; S.cut = cutOf(S, shots, {}, FILMS[name].beat); return S;
  }
  if (needs.includes('intro')) intro = await createIntro(stage, { cast: both ? [...CAST, ...GUESTS] : CAST, step: (a, text) => step(a * (both ? 0.7 : 1), text) });
  const film = intro?.film ?? createFilm(stage, {});
  if (needs.includes('armada')) { armada = await createArmada(stage, { people: both ? intro.people : null, lights: intro?.lights ?? createLights(stage.scene), film, step: (a) => step(both ? 0.7 + a * 0.3 : a, 'The fleets') }); if (both) armada.hide(); }
  const S = { name, people: intro?.people ?? null, intro, armada, film, draw() { film.draw(); }, set clock(t) { if (intro) intro.sets.hall.clock = t; if (armada) armada.clock = t; },
    view(c, at, faces = {}, change = null) { const out = c.set === 'battle'; (out ? intro : armada)?.hide(); const v = (out ? armada : intro).view(c, at, faces, change); if (out && faces.captain) S.people?.who.captain?.c.face?.set(faces.captain); return v; } };
  const F = { ...armada?.FACTS }; if (intro) { intro.view({ set: 'hall', id: 'fight' }, 0); const { hits, told } = intro.sets.hall.chapters.fight; Object.assign(F, { hits, last: told.back(told[2].last) }); }
  S.cut = cutOf(S, shots, F); return S;
}
