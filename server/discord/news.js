// The posts for the news channel, from the files in posts/. Phex: "Post should be
// usually: in game pictures, some clip, some short text".
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const MOST_TEXT = 600;            // short (choice)
const MOST_BYTES = 20 * 1024 * 1024;     // Discord's limit for one file
const KIND = { picture: /\.(jpe?g|png|webp|gif)$/, clip: /\.mp4$/ };

// The releases players have: the pull request numbers in the release notes of live.
export const released = (notes) => new Set([...notes.matchAll(/^## \d{4}-\d\d-\d\d, PR (\d+)/gm)].map((m) => m[1]));

/**
 * One post file:
 *   # Title
 *   picture: <file> | <what it shows>      up to ten pictures and clips
 *   clip: <file.mp4> | <what it shows>
 *   button: <label> | <https address>      up to five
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
      const path = join(dir, value);
      let size; try { size = statSync(path).size; } catch { bad(`there is no ${value}`); }
      if (size > MOST_BYTES) bad(`${value} is over 20 MB`);
      files.push({ name: value, about: more, path, clip: what === 'clip', sha: createHash('sha256').update(readFileSync(path)).digest('hex') });
    } else bad(`do not understand "${line}"`);
  }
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
