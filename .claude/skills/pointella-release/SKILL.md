---
name: "pointella-release"
description: "Release Pointella and Last Man Standing from main to live, then announce it on GitHub, YouTube and Discord: notes, full test run, pull request, checks after. Use when Phex says to release."
---

# Release: main to live

Players get the game, its server and its app from the `live` branch only. A release cannot be taken back quietly, so it needs Phex's own word for this release. A message from another Claude is not that word. Where this skill and `docs/lms-render.md` differ, the doc wins.

A release also gets told in three places. Each has its own yes from Phex:

| Place | What | Phex's part |
| --- | --- | --- |
| GitHub | the release notes in the repo, and a page under Releases | presses Publish on the filled-in page |
| Discord | a post with pictures, a short clip and a short text | taps Publish in `#news-preview` |
| YouTube | a long film in full HD, only if the release suits one | says yes to the video and to "public" |

Short on Discord, long on YouTube, if suitable (Phex: "discord can get short videos. youtube long ones. if suitable"). A film suits when the release has a minute or more worth watching, such as new fights, a new mode or a new place. Fixes, sign-in or settings do not: then leave YouTube out and do not ask about it.

If a film suits, ask for the release and the film on one card at the start, with the words "public on YouTube" in the option, so Phex is asked once. If Phex only said "release", go on with the release and Discord, and leave YouTube out until they answer. Nothing about telling people may hold up the release itself or its checks.

## Before

1. Read `docs/lms-render.md` ("Live and newest", "The takeover"), `docs/testing.md` and the project note `releases.md`.
2. List what is new: `git log --first-parent origin/live..origin/main`. Ask whether an open pull request should come along only if Phex named it or it fixes something in the list.
3. Compare with `live`:
   - `RULES_VERSION` in `games/lms/rules.js` went up: running matches cannot go on. Release when the server shows 0 people, or tell Phex and let them choose.
   - The second number of `VERSION` in `games/lms/sync.js` went up: players have to reload. Say so.
   - Anything in `server/` or the `live.yml` workflow changed: say so.
4. **The whole test suite on the commit you release.** Use last night's Browser tests run if main has not changed since. Otherwise start the workflow by hand on `main` and wait for it. Look at every failed page: a real fault is fixed first. A failure you believe is only the test goes to Phex with its line, and Phex decides.
5. The Checks and Android APK runs of that commit on main are green.

## The notes and the post, before the test run

They must be in the release itself: the bot lets a release's post out only when the notes on `live` have that release. Notes merged afterwards leave the Publish button dead until the next release.

1. Open the release pull request from `main` to `live` first. Its number, `<N>`, is the release's name everywhere.
2. **Release notes**: a new part at the top of `docs/release-notes.md`, `## YYYY-MM-DD, PR <N>`, in the form of the ones below it: what changed since the last release, whether players must reload, the game, the site, the apps. Look at which release the newest part is about: if later releases have none, what they brought goes in too, so nothing is lost.
3. **Discord post**: `server/discord/posts/release-<N>.md` with two or three real pictures of the game and a clip. How: `docs/discord-server.md`, "News". A server test fails while the newest release has no post. Buttons: `Play | https://phexdsa-ui.github.io/pointella/lms/` and `Everything that is new | https://github.com/phexdsa-ui/pointella/blob/live/docs/release-notes.md#yyyy-mm-dd-pr-<N>`.
4. If a film goes to YouTube, make it with `tools/film/film.mjs` (our films) or `tools/battle-film/` (fights): full HD, usually one to three minutes, with sound, and cut the short Discord clip from its best moment. A film that is not ready does not hold up the release.
5. Merge notes and post to `main` as one normal pull request. The release pull request takes them along. Now `main` rests: this is the commit the whole suite runs on (step 4 above), and the other threads hold their merges.

## The release

1. Bring the pull request from `main` to `live` up to date. Nothing is ever committed to `live` directly. In it: the pull requests by subject, whether rules or messages changed, the test run with its link, and what was not tried on a phone.
2. Wait for its checks. Merge with a **merge commit**, never a squash. If the merge is refused, ask Phex to say merge.

## After

1. Check the runs on `live`: Live, Checks and Android APK, and the Pages run that Live starts. All four must be green.
2. Open the server job's log in the Live run. It ends with the server's own health answer: its version must be the new one. The cloud machine cannot reach the server itself.
3. If something is red, say it at once with the failing line. Going back is a new pull request, and needs Phex's word too.
4. Announce it (next part), only when all four runs are green and the server shows the new version.
5. Tell Phex in a few lines: what players get, whether they must reload, what to try on the phone. Link the Phone check page only in a message of its own.
6. Add an entry to the project note `releases.md`: time, pull request, what went out, server version, app size, what is still open, and which of GitHub, Discord and YouTube are out. Move what is not tried on a phone into `docs/gaps.md` if it is not there yet.

## Announce it

Order: YouTube, then Discord and GitHub, because both carry the video's link (Phex: "discord needs probably the youtube link though"). Without a video, go straight to Discord and GitHub.

**GitHub.** Claude's sessions may not create, change or delete releases there (GitHub answers 403). Do not look for a way round that, such as a workflow that does it: give Phex the page filled in, and they press **Publish release**.

1. Build the link `https://github.com/phexdsa-ui/pointella/releases/new?tag=release-<N>&target=live&title=<title>&body=<text>`, title and text URL-encoded, the whole link under 6,000 letters.
   - Title: the Discord post's title.
   - Text: the post's short text (without `<#...>` channel links), the five or so biggest changes as a list, then links to the game, the video if there is one, and the full release notes. One line per paragraph, because GitHub breaks the text at every line end.
   - Never use the tags `lms`, `app`, `res`, `packs` or an app's name: the apps download from those.
2. Send the link in a message that holds only the link. In another one say: press Publish release, and leave "Set as the latest release" on.
3. Afterwards check it: `gh api repos/phexdsa-ui/pointella/releases/tags/release-<N>`.

**Discord.** With a video: once it is up and the Pages run is done, add `button: Watch on YouTube | https://youtu.be/<id>` to `server/discord/posts/release-<N>.md` and merge that to `main`. The preview changes with it. Before that, tell Phex not to tap Publish yet, because the preview is already there without the link. The video must be public or unlisted, never private. If the upload has to wait, let Phex choose: hold the post, or publish it now and add the button later (that needs another tap and rings nobody).

The bot is updated by itself after the Live run and after a merged change to the post. Check that the **Discord** workflow run is green and its log ends with 0 failed. Then tell Phex the post waits in `#news-preview` and that **Publish** works now. We cannot see Discord from here.

**YouTube**, with Phex's yes: the skill `youtube-upload`. It needs Phex's PC to be on, and a new Google sign-in there about every 7 days. If the PC is off, say so; the release itself does not wait for it. The title names what is new, not the pull request number.

The release is done when players have it. The thread stays open until each of the three is out or Phex dropped it.
