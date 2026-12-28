# Fresh files

The published site always loads the files of one build. Phex asked: "if you
think files are stale from cache, the startup needs hashes and ensure the
loaded files are right or? is there a standard way to do that?" The standard
way is cache busting: every file URL carries its version, so a new build is a
new set of URLs.

## How it works

- **Stamp at deploy.** The Pages workflow (`.github/workflows/pages.yml`),
  after writing `version.js`, runs `node tests/stamp-site.mjs . <build>` on the
  copy it publishes. `ui/stamp.js` gives every relative script, module and
  style URL `?v=<build>`: `import … from './rules.js'`, `export … from`,
  `import './side.js'`, `import('./x.js')`, `` import(`../cast/${name}.js`) ``,
  `new URL('./brand.css', import.meta.url)`, and in pages `<script src>` and
  `<link href>`. Bare names from an import map (`three`), other sites, URLs
  that already have a query (`version.js?t=…`), page links, pictures, sounds
  and fonts stay as they are. The step fails the deploy if a static import is
  left without the build. The released Last Man Standing under `/lms/` is
  stamped the same way.
- **The build number, not a content hash** (a choice made while building):
  the workflow already numbers every build, the number is what the start
  screens show, and the pages need no list of hashes. A new build fetches
  every code file once, also those that did not change; they are small.
- **The repo stays plain.** The app, Acode on the phone and local runs load
  the plain names; nothing there changes.
- **Each file carries its build.** On the site, `ui/fresh.js` reads the build
  from its own URL (that is the build the page was made with), fetches
  `version.js` past every cache for the build that is out, and looks at every
  loaded file's `?v=`. A page or a file of another build means the page came
  from an old cached copy.
- **What the person sees.** The start page (beside the build under the name)
  and the Last Man Standing start screen (beside the version) and its game's
  top bar (for `?galaxy`, `?chill` and `?match`, which skip the start screen;
  Phex: "we got a direct start into galaxy ... maybe add it there too?") show a
  small pill, **Old files · reload** (amber mood dot, the blue glow of a
  control, `.pt-fresh` in `ui/brand.css`). A tap reloads the page: the browser
  asks for the page again and the new page names the new files. On the newest
  build, on a local copy, or offline, nothing shows.

GitHub Pages lets a browser keep a file for 10 minutes before it asks again
(`Cache-Control: max-age=600`), so an old copy can show for up to 10 minutes
after a build; the pill covers that, and no new and old files mix any more.

## Not stamped (yet)

- Pages: links between pages stay plain; a stale page is what the pill tells.
- Dice and Tower have no version line, so no pill; their files are stamped.
- A pack's game (`packs/<id>/<entry>`) is loaded from a URL built at run
  time, so it is not stamped; its own imports are. Pictures, voices and
  fonts follow Pages' 10 minutes. 3D models and music are kept by their hash
  ([resources.md](resources.md)).

## Rules for new code

- Import code with a literal relative path (`'./x.js'`, `'../ui/y.js'`) or a
  template that ends in `.js`, so the stamp finds it. A path built some other
  way is loaded unstamped; never load the same file both ways in one page
  (it would run twice).
- A file that adds something to the page as it loads looks first whether it is there. In the minutes after a new build a page still kept from the
  old one asks for its files by the old number, gets the new ones, and those ask for theirs by the new number: a file both ask for runs twice.
- Checks: `tests/test-fresh.html`.
