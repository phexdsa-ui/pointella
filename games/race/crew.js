// Gate Racer: who can fly (docs/gate-racer.md). No picture and no DOM: the server lines people up with it too (meet.js).
export const PLACES = 6;   // ships in a race
export const COLOURS = Object.freeze([['Mint', '#5ef0a0'], ['Rose', '#ff4fa3'], ['Amber', '#ffd166'], ['Lilac', '#b388eb'], ['Sky', '#4fd1ff'], ['Coral', '#ff7b54']]);
// the computer's pilots: skill: how well they hit the gates, daring: how often they take a rift, pace: how fast their ship is by itself
export const PILOTS = Object.freeze([{ name: 'Nyx', skill: 0.93, daring: 0.6, pace: 1 }, { name: 'Spike', skill: 0.89, daring: 0.8, pace: 1 }, { name: 'Ivan', skill: 0.88, daring: 0.2, pace: 0.985 }, { name: 'Nova', skill: 0.86, daring: 0.4, pace: 0.98 }, { name: 'Bärchen', skill: 0.82, daring: 0.5, pace: 0.965 }, { name: 'Marek', skill: 0.84, daring: 0.3, pace: 0.97 }]);
export const SHIPS = Object.freeze(['orb', 'gravity', 'terran', 'alien', 'dice', 'thorn', 'dusk', 'aexes', 'reef', 'regal', 'relic']);   // fleets of games/lms/fleets.js
