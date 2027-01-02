// What a person says about one of our films in the studio, in words (docs/studio.md, "A film in it").
//
//   node tools/studio/check-film.mjs <file.json>       every shot with a mark, a note or a turned camera, and where it stands in the shot list
//   node tools/studio/check-film.mjs --brief <film>    its shots by number, and what the file can say about one
import { readFileSync } from 'node:fs';
import { FILMS } from '../../src/story/shots.js';
import { MARKS, checkFilm, clock, isFilm, readFilm, shotsOf } from '../../src/story/film-file.js';

const [path, film] = process.argv.slice(2), stop = (text) => { console.error(text); process.exit(2); }, LIST = (id) => ({ newyear: 'NEWYEAR in src/story/party/shots.js', concert: 'CONCERT in src/story/concert/shots.js' }[id] ?? `${{ opening: 'SHOTS', pirates: 'PIRATES', battle: 'BATTLE' }[id]} in src/story/shots.js`), say = (s) => `${s.n}  ${clock(s.from)}, ${s.secs.toFixed(1)} s  ${s.title} (${s.is})${s.says.map((t) => `  "${t}"`).join('')}`;
if (!path) stop('Which file? node tools/studio/check-film.mjs <file.json>, or --brief <film>');
if (path === '--brief') {
  if (!isFilm(film)) stop(`Which film? ${Object.keys(FILMS).join(', ')}`);
  console.log(`${FILMS[film].title}: ${LIST(film)}, counted from 0.\n${shotsOf(film).map(say).join('\n')}
film.shots.<number>: { at, is, mark, note, turn }: at and is as above (second, what it shows); mark ${Object.entries(MARKS).map(([k, w]) => `"${k}" ${w}`).join(', ')}; note: a sentence;
  turn [yaw -2 to 2, pitch -2 to 2, nearer 1 to 1.8]: the shot's camera turned a little, [0, 0, 1] is as it is. To give it to everybody, put turn: [...] into that shot of the list.
A shot's length and place are fixed in the film's sound (media/films/${film}.mp3): changing them means making the sound again (docs/opening-film.md).`);
} else {
  const r = readFilm(readFileSync(path, 'utf8')); if (r.error) stop(r.error); const all = shotsOf(r.film), on = all.filter((s) => r.content.shots[s.n]), finds = checkFilm(r.film, r.content);
  console.log(`${r.file.title}: ${on.length} of ${all.length} shots have something said about them. The list: ${LIST(r.film)}, counted from 0${r.file.story ? `\nAbout the whole film: ${r.file.story}` : ''}`);
  for (const s of on) { const x = r.content.shots[s.n]; console.log(`${say(s)}${x.mark ? `\n     ${MARKS[x.mark]}` : ''}${x.note ? `\n     ${x.note}` : ''}${x.turn ? `\n     turn: [${x.turn.join(', ')}]` : ''}`); }
  for (const f of finds.filter((f) => /another shot/.test(f.what))) console.log(`LOOK ${f.what}`);
}
