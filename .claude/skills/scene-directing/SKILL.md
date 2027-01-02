---
name: "scene-directing"
description: "Direct a scene, intro or trailer for Pointella, rendered live in our engine: story, shots, cuts on the beat, sound, checks. Use when Phex wants a scene, trailer or intro."
---

# Direct a scene

Read `docs/opening-film.md` and `docs/intro.md` in the pointella repo first. They say how our films are built; this says how to direct one. Where they differ, the docs win.

## 1. The idea, before any code

- Say the story in one sentence: who wants what, what goes wrong, how it is different at the end. If that does not work, the film will not either.
- Pick one person or one ship the viewer stays with. A picture with everything in it has nobody to follow.
- When Phex sends an example, learn how it tells: how long shots hold, when it gets quiet, what it leaves out. Never copy its look, its cards or its ending (Phex: "you copied the style a bit too much"). Never name it in the repo.
- Whales are a key feature of Last Man Standing: they belong at the start and the end of its films.

## 2. The arc

- Quiet, something is wrong, it breaks loose, the worst moment, the quiet after it.
- Calm scenes stay calm (Phex: "not so busy in calm scenes"): one thing in the picture, a slow camera, ten beats and more.
- The world tells the story: a display on the station, an alarm, numbers that fall. No text cards over blurred pictures, no black pauses.
- After a fight comes an after-raid, not a horror film: lamps flicker and fail, sparks, smoke, people get up.
- An open end is fine when it is the start of a story.

## 3. The shot list

- Write it in `src/story/shots.js`, in beats of 90 a minute, so that cuts and blows land on the music.
- For each shot: what the viewer learns, who is in it, the camera's one move, how many beats. Take out a shot that teaches nothing new.
- Long shots at the start and end, down to one beat at the peak. Change the size of the picture from cut to cut: wide, close, wide.
- When two places fight at once, cut between them, and keep left and right the same for each side.

## 4. Build it

- Use the scenes, people and moves that are there before making new ones.
- Every picture follows from the film's time alone. Nothing is kept from the picture before, so it can be jumped about in, recorded and tested.
- Nothing is loaded before the person taps, and there is always a Skip.
- No paid generation without showing Phex the price first.

## 5. The sound

- One file a film, made for exactly this cut: voices, blows, alarms, music. The film follows the sound's clock.
- Loudness follows the arc: calm scenes about 10 dB below the battle. Measure it every few seconds.
- A changed shot list needs its sound made again: `tools/film/score.py`.
- Claude cannot hear it. Say so and ask Phex to listen.

## 6. Look at it before Phex does

1. Stills of every shot, two or three for long ones, on one sheet (`tools/film/film.mjs`). Check: who is in the picture, is it too dark or too bright, does anything stand in the way, do letters fit.
2. Fix, and draw only the changed shots again.
3. Run `tests/test-film.html`. Who must be seen is in its `SEEN` list.
4. Send Phex the film with the story in a few sentences, what was not heard or not tried on a phone, and one question.

For a video, also look at the finished file at three pictures a second or more, not only at stills: a camera flew through the ship between two of them, and hair that jumps shows only in motion.

### What somebody holds, blows or plays

In the concert film Phex found four of these after the film was called done: the trumpets beside the mouth, the horn too, Ivan's beater on top of the glove, Vesper's baton beside it. Stills of whole shots hid them all.

- When one is wrong, look at every other held thing in the film at once, not only at the one Phex named.
- Look at the hand alone, large and sharp, from the front and from the side, in each pose the film has: lowered, half up, at the note.
- Look at the light models and at the full ones: they differ. A wide coat turns the arm out after the pose (`src/chars/arm-room.js`), so what a hand holds is laid there after the cloth's step, or it stays where the hand was.
- Place it from the body, never by a guessed distance: a stick goes through the middle of the closed finger bones and out at the thumb's side, a mouthpiece sits at `lips`.
- Measure it in the test, on the bones as they are drawn: how far is the stick from the hollow of the hand, its tip from what it strikes.
- The video and the playable film are two things. Say which of them a fix is in, and that an open page or app shows the old one until it is loaded again.

## 7. Before it goes to a phone

Phex got the New Year film at one picture every three seconds, after all tests had passed. What was missing (the how is in `docs/engine.md`, "What runs where"):

1. Time it the way it is played, not with `?still=1`: a still lets cloth run up and draws everybody, so it hides some costs and invents others.
2. Time the first picture of every shot by itself. An average hides a cut that stands still.
3. Count the graphics memory first (`stage.cost`): 414 MB is what the lighter version takes, 900 MB hung Phex's phone. One character in whole clothes at most; offer a lighter version and the full one.
4. Count the triangles of the fullest shot, and who they belong to. Small figures at the back were the dearest thing in the picture.
5. A part that goes on for ever keeps its clock running. Set back, it takes every dance with it; its music is a file of its own that loops.
6. Hats, sticks and the like: look at each kind of character alone, close up, from the front, the side and behind.
7. Ask Phex for a picture with `?fps=1`: it says how fast it runs, what the processor takes and how sharp it is drawn.

Then docs and tests in the same pull request.
