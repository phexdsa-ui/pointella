// The files our films load by names made at run time (models, moves, voices, sounds), from the repo's top; * stands for a name. The Films app is packed from it
// (android/tools/game-apps.mjs), and tests/test-films.html and test-new-year-play.html hold it against what the films really ask for. No DOM: Node reads it.
import { RIGGED, SMALL, SMALL_TOO, filesOf } from '../chars/cast/rigged.js';
import { lineKey } from '../chars/voice.js';
import { FILMS } from './shots.js';

const people = Object.keys(RIGGED).filter((id) => RIGGED[id].texture), M = (id) => `src/chars/cast/models/${id}`;
export function filmFiles() {
  const lines = Object.values(FILMS).flatMap((F) => F.shots.flatMap((s) => s.lines ?? [])), looks = (id) => [null, ...Object.keys(RIGGED[id].looks ?? {})].flatMap((l) => { const f = filesOf(id, '', l); return [f.texture, f.rigged, f.lines, ...(f.worn ?? []), ...(f.phone ?? []), ...(l && f.small ? [f.small] : []), l ? f.face : `${M(id)}/views/face.json`]; });
  return [...new Set(['media/films/*.mp3', 'src/chars/moves/*.bin', 'src/ships/game/*.bin', 'src/ships/game/*.webp', 'src/ships/models/regal-cruiser/regal-cruiser.glb', 'src/ships/models/regal-cruiser/regal-cruiser-low.glb', 'src/builds/models/station/*.glb', 'src/story/concert/models/*.glb', 'src/story/concert/models/musicians/*.glb',
    ...people.flatMap(looks), ...[...SMALL, ...SMALL_TOO].map((id) => `${M(id)}/${id}-small.glb`), ...lines.flatMap(([, id, text]) => [`src/chars/voices/${id}/mouth.json`, `src/chars/voices/${id}/${lineKey(text)}.ogg`])])];
}
// a file the films asked for that is not among them
export const notNeeded = (asked) => { const list = filmFiles().map((g) => new RegExp(`^${g.replace(/[.+]/g, '\\$&').replaceAll('*', '[^/]*')}$`)); return asked.filter((f) => /\.(glb|bin|webp|png|jpg|mp3|ogg|json)$/.test(f) && !list.some((r) => r.test(f))); };
