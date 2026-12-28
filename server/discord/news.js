// What goes into the news channel: the newest release (docs/release-notes.md as
// it is on live) and the files in posts/.
const NOTES = 'https://github.com/phexdsa-ui/pointella/blob/live/docs/release-notes.md';
const PLAY = 'https://phexdsa-ui.github.io/pointella/lms/';
const MOST = 14;

// The newest release as a post: its bold leads as a list. Null when there is none.
export function releasePost(notes) {
  const m = notes.match(/^## (\d{4}-\d\d-\d\d), PR (\d+)[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m);
  if (!m) return null;
  const [, day, pr, body] = m;
  const leads = [...body.replace(/\n +/g, ' ').matchAll(/^- \*\*(.+?)\*\*/gm)].map((l) => l[1].replace(/[.:]$/, ''));
  if (!leads.length) return null;
  const list = leads.slice(0, MOST).map((l) => `• ${l}`);
  if (leads.length > MOST) list.push(`and ${leads.length - MOST} more.`);
  const date = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return {
    key: `release-${pr}`, title: `Last Man Standing: what is new, ${date}`, text: list.join('\n'),
    links: [['Play', PLAY], ['Read all of it', `${NOTES}#${day}-pr-${pr}`]],
  };
}

// posts/<date>-<subject>.md: the first line is "# Title", the rest the text.
export function filePost(name, source) {
  const m = source.replace(/\r/g, '').match(/^# (.+)\n([\s\S]+)$/);
  if (!m || !m[2].trim()) throw new Error(`${name}: needs "# Title" and a text under it`);
  if (m[1].length > 200 || m[2].trim().length > 4000) throw new Error(`${name}: too long for Discord (200 for the title, 4000 for the text)`);
  return { key: `post-${name.replace(/\.md$/, '')}`, title: m[1].trim(), text: m[2].trim() };
}
