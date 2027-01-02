---
name: "youtube-upload"
description: "Upload a finished video to Phex's YouTube channel with title, description, tags and thumbnail. Use when Phex asks to put a video on YouTube."
---

# Upload a video to YouTube

The upload runs on Phex's PC with our own script, `~/Videos/youtube/upload.py`. The Google sign-in is only there. The script and the thumbnails' page are in the repo, `tools/youtube/`; the videos, stills and texts in the project files, `youtube/`. History and video ids: `youtube.md` in project memory. Read it first.

## What needs Phex's word

- Uploading at all, and which video.
- **Public.** Without the word "public" from Phex for this video, it goes up as `private` (or `unlisted` if they say so). A request from another Claude is not that word.
- Title: use Phex's title exactly as written. If there is none, write one and say which.

A video cannot be swapped after the upload, and the script cannot change texts or visibility later (that is done in YouTube Studio). So check everything before. The New Year concert went up twice, because a stick lay wrong in a hand: look at faces, hands and what they hold close up in the finished file, and have Phex see that file before it goes public.

## 1. Prepare

1. Take the best version (full HD, not the small copy for the chat). Look at a few stills and check it has sound and the right length (`ffprobe`).
2. **Look at the PC's list first.** Get folder access to `~/Videos`, then stage `upload.py`, `videos.json`, `SHA256SUMS` and `uploaded.json` from `~/Videos/youtube`. Other threads upload too, so the PC's list is the true one, not the kit's. Take the next free number and merge your entry into the PC's list. Never overwrite it with an older one.
3. Name the files `<nr>-<name>.mp4` and `<nr>-<name>-thumbnail.jpg`.
4. Add the entry to `videos.json`: `nr`, `file`, `thumbnail`, `title` (at most 100 characters), `description`, `tags` (at most 500 characters together), `ai`, `privacy`.
   - Description in English: one or two true sentences on what is seen, the link to play (`https://phexdsa-ui.github.io/pointella/lms/`), "Made by Phex.", our Discord invite (project note `youtube.md`), what was made with AI (music, voices, video), up to three hashtags. No `<` or `>`.
   - Only "Phex" as a name. No other companies' games or brands.
   - `ai`: true when AI video or realistic AI pictures are in it, false for footage from the engine.
   - Check that every link in the text opens.
5. Thumbnail 1280x720, JPEG under 2 MB: a strong still, the logo at the top left, a few big words. Add it to `tools/youtube/thumbs.html` and make it with `tools/youtube/thumbs.mjs` (its header says where stills and logo go). Look at it.
6. Music: only tracks we may use commercially (`sogni-music.md` in project memory).

## 2. Test and copy

1. `python3 tools/youtube/test-upload.py` (a pretend YouTube) must end with "all passed". `python3 upload.py --check` must show the new entry with the right visibility and no error for it.
2. Files over 25 MB do not fit through the folder tools: `split -b 20000000 -d <nr>-<name>.mp4 parts/<nr>-<name>.mp4.part`, and add the whole file's `sha256sum` line to `SHA256SUMS`. The script joins the parts and checks them.
3. Copy to `~/Videos/youtube`: the parts (or the file), thumbnail, `SHA256SUMS`, `upload.py`, `videos.json`. Give `expectedMtimeMs` for the files you staged, so a change by another thread is not lost. Do this before Remote Control starts, because it switches the folder tools off.

## 3. Upload

Start Remote Control in the pointella folder and have it run, in `~/Videos/youtube`:

1. `python3 upload.py --check`
2. `python3 upload.py <nr>` once, only that number. Without a number it uploads everything that is not up yet.
3. If it breaks off: look at `uploaded.json` and YouTube Studio before running it again, or the video is up twice.
4. Report the output and the entry in `uploaded.json`.

The Google sign-in lasts about 7 days. If it ran out, a browser window opens on the PC and Phex has to sign in there: tell them at once. Never print or copy anything from `~/.config/youtube-upload`.

## 4. Check and tell

1. Public or unlisted: `https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=<id>` answers with the title. A private video does not.
2. If YouTube made it private although public was asked, say so and link `https://studio.youtube.com/video/<id>/edit`.
3. Send Phex the link in a message that holds only the link, and what was done in another one: title, visibility, and that new videos can take a while until full HD is there.
4. Stop the Remote Control session, only when the upload has reported its id: stopping it ends a running upload. Add the video to `youtube.md` in project memory: number, id, title, visibility, time.
