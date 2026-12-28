// The posts for the news channel, from the files in posts/. Phex: "Post should be
// usually: in game pictures, some clip, some short text".
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

// Every post leads to our videos: one with no film of its own gets the channel.
export const CHANNEL = 'https://www.youtube.com/channel/UCFHsCZSxYjP7vvJbd9Q7y2g';
const FILM = /^https:\/\/(www\.youtube\.com|youtu\.be)\//;

export const MOST_TEXT = 600;            // short (choice)
const MOST_BYTES = 20 * 1024 * 1024;     // Discord's limit for one file
const KIND = { picture: /\.(jpe?g|png|webp|gif)$/, clip: /\.mp4$/ };

// The releases players have: the pull request numbers in the release notes of live.
export const released = (notes) => new Set([...notes.matchAll(/^## \d{4}-\d\d-\d\d, PR (\d+)/gm)].map((m) => m[1]));

// A picture or clip of a post, as Discord gets it: { name, about, path, clip, sha }.
export function fileFor(dir, name, about) {
  const path = join(dir, name);
  let size; try { size = statSync(path).size; } catch { throw new Error(`there is no ${name}`); }
  if (size > MOST_BYTES) throw new Error(`${name} is over 20 MB`);
  return { name, about, path, clip: KIND.clip.test(name), sha: createHash('sha256').update(readFileSync(path)).digest('hex') };
}

/**
 * One post file:
 *   # Title
 *   picture: <file> | <what it shows>      up to ten pictures and clips
 *   clip: <file.mp4> | <what it shows>
 *   button: <label> | <https address>      up to five, one of them the film on YouTube; without one the channel is added
 *   (empty line)
 *   Short text.
 */
export function readPost(dir, name) {
  const bad = (why) => { throw new Error(`posts/${name}: ${why}`); };
  const m = readFileSync(join(dir, name), 'utf8').replace(/\r/g, '').match(/^# (.+)\n((?:\w+: .+\n)*)\n([\s\S]+)$/);
  if (!m) bad('needs "# Title", lines like "picture: ...", an empty line and a text');
  const [title, text] = [m[1].trim(), m[3].trim()];
  if (title.length > 100) bad('the title is longer than 100');
  if (!text || text.length > MOST_TEXT) bad(`the text has ${text.length} letters, 1 to ${MOST_TEXT} are fine`);
  const files = [], links = [];
  for (const line of m[2].split('\n').filter(Boolean)) {
    const [, what, value, more] = line.match(/^(\w+): ([^|]+?)(?: \| (.+))?$/) || [];
    if (what === 'button' && /^https:\/\/\S+$/.test(more)) links.push([value, more]);
    else if (KIND[what]?.test(value) && /^[\w.-]+$/.test(value) && more) {
      try { files.push(fileFor(dir, value, more)); } catch (e) { bad(e.message); }
    } else bad(`do not understand "${line}"`);
  }
  if (!links.some(([, url]) => FILM.test(url))) links.push(['Our videos on YouTube', CHANNEL]);
  if (files.length > 10 || links.length > 5) bad('too many files or buttons');
  const key = name.replace(/\.md$/, '');
  if (/^release-/.test(key) && (!files.some((f) => f.clip) || !files.some((f) => !f.clip))) bad('a release has pictures and a clip');
  return { key, title, text, files, links };
}

// Every post. release-<number>.md can be looked at, but waits until players have that release.
export function allPosts(dir, notes) {
  const out = released(notes);
  return readdirSync(dir).filter((n) => n.endsWith('.md')).sort()
    .map((n) => { const pr = n.match(/^release-(\d+)\.md$/)?.[1]; return { ...readPost(dir, n), waits: !!pr && !out.has(pr) }; });
}
