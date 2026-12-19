// Stamps the site about to be published with its build (ui/stamp.js,
// docs/fresh-files.md): every relative script, module and style URL in the
// pages and scripts gets ?v=<build>. Run by the Pages workflow on the copy it
// publishes, never on the repo:
//
//   node tests/stamp-site.mjs <site folder> <build>
//
// Prints what it stamped, then "ok"/"FAIL" checks; exits 1 when a static
// import was left without the build.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { stampText, unstamped } from '../ui/stamp.js';

const [site, build] = process.argv.slice(2);
if (!site || !/^\d+$/.test(build || '')) {
  console.error('usage: node tests/stamp-site.mjs <site folder> <build number>');
  process.exit(2);
}
// Not served code: the app's sources, the online server, installs.
const SKIP = new Set(['.git', 'node_modules', 'android', 'server']);

function* files(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (/\.(m?js|html)$/.test(e.name)) yield p;
  }
}

let stamped = 0, urls = 0;
const left = [];
for (const file of files(site)) {
  const before = readFileSync(file, 'utf8');
  const { text, count } = stampText(before, build, file.endsWith('.html') ? 'html' : 'js');
  if (count) { writeFileSync(file, text); stamped++; urls += count; }
  for (const u of unstamped(text)) left.push(`${relative(site, file)}: ${u}`);
}
console.log(`stamped ${urls} URLs in ${stamped} files with ?v=${build}`);
console.log(`${left.length ? 'FAIL' : 'ok  '} every static import carries the build${left.length ? `\n     ${left.join('\n     ')}` : ''}`);
const version = readFileSync(join(site, 'version.js'), 'utf8');
const sameBuild = new RegExp(`build: ${build}\\b`).test(version);
console.log(`${sameBuild ? 'ok  ' : 'FAIL'} version.js says build ${build}`);
process.exit(left.length || !sameBuild ? 1 : 0);
