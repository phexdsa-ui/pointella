# Music

Background loops for the games. Phex picked them by ear from two styles a track (2026-12-22):
"chill2 rift 1", then "boss 2, fight 1".

| Loop | Style | Length | Plays |
| --- | --- | --- | --- |
| `chill` | cosy lo-fi | 56 s | Last Man Standing, Chill |
| `boss` | heavy industrial synth | 90 s | Chill, while a fleet of yours fights a monster, and 8 s after |
| `rift` | tense synthwave | 61 s | Last Man Standing, Rift Breach |
| `fight` | fast punk rock | 80 s | the staged fight ([characters.md](characters.md), "A staged fight") until it is over |

**Battle has none yet**: no loop was asked for it.

## How it works

- `src/audio/music.js` is the player, `media/music/` the files. A page says what it wants
  (`music.play('chill')`, every frame if it likes) and the player fades from one to the next.
- **It starts on the first touch**, because a browser lets sound start only from one. It is silent on
  the start screen, after a game is over and while the page is hidden.
- **One switch for every page**, kept on the device (`localStorage` `pointella.music`): the note beside
  Start and beside Back to the game in Last Man Standing, the Music key on the fight page.
- **Under a voice it gets quieter** (the opening scene, the fighters' lines).
- `?music=0` leaves it out. The promo's held clock does too, and a test page (`?test`) is silent
  without `?music`.
- A file that does not load means no music; the game goes on, and it is tried again after 20 s.
- At most two loops stay decoded, since a minute takes about 20 MB of memory.

## No gap where it goes round

Each loop was cut between two bar lines that sound alike, and its end fades into what came just before
its start. An mp3 adds a little silence at both ends, so the file holds a quarter of a second more on
each side and the player goes round inside that (`LEAD`, `TRACKS` secs). The length has to be exact: a
few samples off is a different sound at the seam. `tests/test-music.html` compares both places.

## Adding or changing a loop

1. Make a loop that repeats exactly (a FLAC or WAV): a take of two minutes from Sogni (`tools/model-kit/sogni-clips.mjs`), cut with
   `tools/music/loop.py`; `tools/music/seam.py` says how the seam sounds against the track's own beats.
2. `python3 media/music/cut.py loop.flac media/music/<name>.mp3` sets its loudness (-16 LUFS), adds the
   quarter seconds and prints its length.
3. Put the length in `TRACKS`, and the file in `android/lms/build.gradle.kts` if Last Man Standing plays it.
4. Give it its source and terms in [media/LICENSE.md](../media/LICENSE.md).

## Choices made while building (Phex to confirm)

Music is on until switched off; how loud it is (35%, and about a third of that under a voice); the
1.2 s fades; that every monster in Chill brings the boss loop, not only the big ones; the 8 s after a fight.

## Tests

`tests/test-music.html`: the files' seams, the player with a made-up sound card, and both games with
simulated touches. How it sounds is for Phex to hear.
