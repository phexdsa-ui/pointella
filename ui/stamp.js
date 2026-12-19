// Cache busting for the published site (docs/fresh-files.md). The Pages
// workflow (tests/stamp-site.mjs) runs stampText over every .js, .mjs and
// .html file before it publishes, so each relative script, module and style
// URL carries the build: './rules.js' becomes './rules.js?v=231'. A new build
// is then a new set of URLs, and a browser can't mix a cached old file into
// a new page. ui/fresh.js reads the number back to tell a page with old files.
//
// The repo copy stays unstamped: the app, Acode on the phone and local runs
// load the plain names. Pure string work, no Node or DOM, so the test page
// (tests/test-fresh.html) runs it in the browser too.

// A relative path to code: './x.js', '../ui/brand.css', not 'three' or
// 'https://...', and not one that already has a ?query or #hash.
const REL = String.raw`\.\.?\/[^'"\`?#\s]*?\.(?:m?js|css)`;
const RULES = [
  // import x from './x.js'; export { y } from '../y.js'; import './side.js';
  new RegExp(String.raw`(\b(?:from|import)\s*)(['"])(${REL})\2`, 'g'),
  // import('./x.js'), import(\`../cast/\${name}.js\`)
  new RegExp(String.raw`(\bimport\(\s*)(['"\`])(${REL})\2`, 'g'),
  // new URL('./brand.css', import.meta.url), new URL('./worklet.js', import.meta.url)
  new RegExp(String.raw`(\bnew URL\(\s*)(['"\`])(${REL})\2(?=\s*,\s*import\.meta\.url)`, 'g'),
];
// <script src="x.js">, <link rel="stylesheet" href="../ui/brand.css">: relative
// to the page, so a plain name counts too ('test-errors.js').
const TAG = /(<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*)(["'])([^"'?#:\s]+\.(?:m?js|css))\2/gi;

// The text with every code URL in it stamped with build; kind 'html' also
// does the tags. Returns { text, count }.
export function stampText(text, build, kind = 'js') {
  const v = `?v=${build}`;
  let count = 0;
  const add = (m, before, q, url) => { count++; return `${before}${q}${url}${v}${q}`; };
  for (const re of RULES) text = text.replace(re, add);
  if (kind === 'html') text = text.replace(TAG, (m, before, q, url) => (url.startsWith('/') ? m : add(m, before, q, url)));
  return { text, count };
}

// Relative code URLs a stamped text still has without ?v= (for the checks
// after stamping): static imports and new URL(..., import.meta.url) only, as
// those are the ones stampText must always catch.
export function unstamped(text) {
  const left = [];
  for (const re of [RULES[0], RULES[2]]) for (const m of text.matchAll(re)) left.push(m[3]);
  return left;
}
