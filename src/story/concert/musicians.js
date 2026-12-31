// The four musicians in evening dress near the cameras of the concert film (docs/concert-film.md): extras, not of the crew, so they are not in rigged.js. Their files are models/musicians/README.md's.
//   musician(id, { light })     what buildTextured({ own }) wants; light: the lighter model, for a phone
const at = (f) => new URL(`./models/musicians/${f}.glb`, import.meta.url).href;
export const MUSICIANS = ['grey', 'red', 'dark', 'black'], isMusician = (who) => MUSICIANS.includes(who);
export const musician = (id, { light = false } = {}) => ({ R: { title: 'A musician', angle: 1.0, minLen: 2 }, files: { texture: at(light ? `${id}-low` : id), rigged: at(`${id}-bones`) }, face: { nose: [0, 3.95], lip: id === 'grey' ? -0.17 : -0.09 } });
