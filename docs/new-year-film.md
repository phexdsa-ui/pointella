# The New Year film

`games/film.html?film=newyear`: 1:56, played live by our engine like the other [films](opening-film.md), and then the viewer's own to play. Also a video.

Phex, 2026-12-30: "We take the idea of the new fun planet, which is parked aside, create a ship landing, our characters getting out of the ship and seeing a glorious fun planet and
party, New Year's party, fireworks, all that stuff". "The party must feel alive. We need dancing ... Be creative, make it real fun." "It's clear I want to have it all implemented in the engine."
"I think we can end it with a player taking control of a dancer" (asked which one: "ivan"). And special effects "like in the discotheques where the light is moving through".

## The story

A small ship and two whales on the way to a planet that shines. The crew lands, comes down the ramp, looks up: a big wheel, a coaster, a stage, everybody dances, the pirates too. Ivan stands
aside, hands on his hips, smiling, head and foot on the beat: he likes it there. Future, the Aerie's queen, comes over and holds out her hand: "Come on, Ivan! Dance with me!" He bows his head: "At midnight, my queen. I am worth the wait." Ten to go: she raises her arms, and the lights that fly from her horn are the ten in
the sky; he counts with them. Midnight: 2027 in fireworks, the whales fly through them, and she reminds him: "It's midnight, Ivan. You promised!" "I keep my word. Make some room!" He looks left, looks right, and dances, she beside him. Then everybody does the same steps, our dot
face winks from the sky, the planet from space with fireworks all over it. And back to the floor: "Your turn".

Nova, Delinda and Nyx wear their New Year looks (`coat` in `rigged.js`). At midnight Vesper and Nova clap hands.

Future's part is Phex's ("i would like to see her asking and motivating a skeptical Ivan to dance"), and "the dance with me line is fine". **Ivan is never shy or sulky** (Phex, on the first version, where he said "I do not dance" and pouted: "ridiculous", "he can stand aside. but surely not shy"): he is charming and sure of himself, so he
chooses when. He stands with his chest out: bent over with his hands together he looked shy whatever his face did. The other words, and that she counts midnight in, are choices made while building. The words are in `src/story/film-lines.js`, their voices in
`src/chars/voices/`; only the mouth follows the voice (`P` in `games/film.html`), the rest of the face is the scene's. She wears her gown (`gown` in `rigged.js`), a little darker than elsewhere: the party's light burned its folds away.

Who is where and what they dance are choices made while building.

## The parts (`src/story/party/`)

| File | What |
| --- | --- |
| `shots.js` | the shot list, in beats of 120 a minute (half a second), and `MARKS`: when the music drops, the count starts, midnight, Ivan's solo, the viewer's turn |
| `party.js` | the scenes, who stands where and dances what, the camera, the ship and its ramp, the planet from space |
| `fest.js` | the fairground: floor of dots with a mirror, stage with its screen of dots, wheel, coaster, flying ships, gates of the four attractions, dice, town, terrace |
| `disco.js` | the moving light: twelve heads that turn, their light in drifting smoke and where it lands (floor, guests, stars), sheets and lines of laser |
| `lamps.js` | lamps that run with the beat, words of dots, beams, paper |
| `fireworks.js` | every spark's way is known from its start, so any second can be drawn; `shape` stands as dots: 2027, our face (the dots of `games/dice-head.js`) |
| `crowd.js` | 230 guests: the characters' small models, their dances worked out once into a texture, drawn by the graphics chip |
| `player.js` | the end: the dancer a player steers, and the hand that plays him in the film |

- **Everything follows from the film's time**; only cloth is worked out step by step, and gets a moment to settle after a jump. Ivan's hair is far firmer here than on the Characters page (`party.js`; Phex: "hairs need fixing"): softer, it slid round his neck, jumped to the other side and frayed where he turned his head.
- **Confetti** shrinks away within 9 units of the camera (`createConfetti`): a piece right before the lens hid a face.
- **On the ramp** each foot stands on the ground under it and tips with the slope, the body as high as the lower foot needs it (`tread`, for whoever has `ground` in a scene; Phex: "feet are sinking too deep in the floor"): with one height for the whole body they stood up to 1.8 units in it.
- **Guests**: only who can be in the picture is drawn, whole when nearer than 40 units, else with a sixth of the triangles; in the floor's mirror always so. Their bones are worked out once a picture by the graphics card, a row a guest in a small picture (`bend` in `crowd.js`), and each corner takes its four from there: before, every one of up to a million corners worked them out anew. `gap: [x, z, r]` in a scene or shot keeps a circle free of them.
- **No strobe**: light swells on the beat, twice a second at most, so that nobody's eyes or health suffer.
- **A phone** (`light`, `?light=1`) has only Ivan and Future whole, because they act with each other close up; everybody else is their small model (without the New Year look), so the two close-ups of Vesper and Nova stand further back there (`at` in `shots.js`). The guests are simpler, every other one is in the floor's mirror, the two are not, and only his cape and skirt throw a shadow. With five whole characters Phex's phone hung when they came out of the ship (2026-12-30: "gets stuck ... after the ship is landing"): 900 MB on the graphics card and two million triangles of them in one picture. Future is made lighter there before she is first drawn: her triangles joined in cells of 0.028 (`thin` in `src/engine/coarser.js`), her largest picture at half size (`halve` in `src/engine/squeeze.js`). Ivan too, in cells of 0.022, all but his hair, which got speckled in his close-up: Phex's phone (2026-12-31) spent 37 of 78 ms a picture on the two when they stand near. What stands still in the fairground is one piece for each stuff (`fest.js`), 70 drawings less in the picture and in the mirror. After that the two were still 34 of 83 ms: on a phone a cell of the simpler models may now be 3.4 dots wide (1.3 elsewhere; `coarse` in `party.js`), with one step more in between, so side by side they are 400 000 triangles instead of 760 000. Compared at full size it looks the same; in Ivan's own close-up he keeps all he has. Since 2027-01-02 their cloth and hair are phone versions ([characters.md](characters.md#cloth-and-hair-for-a-phone)): 78 000 triangles instead of 255 000 side by side, and their folds come from a picture; joined up further only when the two are far off, in the mirror and in shadows. `test-new-year-play.html` keeps it all under 550 MB (before Future: 450).
- **Two ways to start** (Phex: "make it 2 start buttons. 1 max detail and one reduced characters"): "Max detail" and "Lighter characters", each with its megabytes. A phone has the lighter one first, a computer the full one.
  What is loaded stays; the other one starts the page anew (`choices` in `games/film.html`). Max detail needs about 1.7 GB on the graphics card (measured 2027-01-02: 910 MB of pictures, 750 MB of models), more than a phone gives; what happens then: [films.md](films.md), "Too much for the device".
- **Three sizes** (Phex, 2027-01-02, after max detail was too much for the phone: "yes an intermediate one would be interesting probably"). Measured that day, on the graphics card and as download:
  lighter characters 446 MB and 46 MB (Ivan and Future whole), **More detail** 700 MB and 69 MB (the six in New Year clothes whole), max detail 1650 MB and 152 MB (all fourteen). In More detail the six wear the phone's cloth and hair
  (`phone` in `rigged.js`; Nova's curls stay whole, in fewer triangles they turn to shreds), their bodies have fewer triangles (`CELL` in `party.js`; not Nova's, her neck got specks) and their pictures are at most 2048 wide.
  The cameras go as close as in max detail. Choice while building, not confirmed by Phex: no third button, on a phone or tablet "More detail" stands where a computer has "Max detail"; `?light=more` and `?light=max` ask for one
  anywhere. `tests/test-new-year-more.html` checks it. Not tried on a phone or iPad yet.
- **In the floor's mirror** the small stars are as simple as the guests there; it is blurred, nobody sees it.
- **How fast it runs**: [engine.md](engine.md), "What runs where". `?fps=1` shows it while it plays, `tests/test-film-speed.html` what each detail costs.
- **"Lights, camera…"** draws every shot once, as it starts, and keeps how the clothes hang there: so no cut stalls ([engine.md](engine.md), "What runs where").
- **Hats and glow sticks** are placed from the skeleton's own binding and the head's own corners (`crown` in `crowd.js`; Phex: "the hats are still total off"): measured on the model as it is put up, they floated beside the heads.
- A dance keeps its beat by `DANCES` in `crowd.js`: how many beats one round of the move takes.

## Your turn

The camera goes behind Ivan; a stick and four dances (Bounce, Spin, Salsa, Moonwalk) appear. In the film a written hand plays (`handAt`). The first touch takes over, and if nobody touches it, the end of the shot
does. A dance tapped on the beat (a quarter of a beat to both sides) makes the combo grow, a rocket goes up and the guests jump; beside it the combo starts again. The music goes round until Skip.

The clock never goes back there (Phex: "the sound loop at the end is not smooth and resets dancing all the time"): the shot stays (`cut.stay`), everybody's dance goes on, the fireworks come again after 42 seconds. The music is a file of its
own, `media/films/newyear-round.mp3` (32 s, sixteen bars, made by `tools/film/round.py`), played by the browser's sound engine, which joins it without a gap; the film's file fades out under it.

Straight to it: *Dance as Ivan* on the films' shelf ([films.md](films.md)), `film.html?film=newyear&start=play&from=dance`. Then he is in your hands at once.

## The sound

The recorded video ends with the logo's own film (8 s, seen only there): it goes dark and lights up again, so the last shot is long enough for it to stand still, and the score takes the end of the logo's sound (`logo-sound.wav` in the project files).

`media/films/newyear.mp3`: `tools/film/newyear-score.py` lays the music over the film's marks (quiet and far away before the reveal, its first drop there, its break for the count, its second drop at midnight) and adds
the landing, whales, fireworks where they open, and a crowd made of voices. The music was made with Sogni (`ace_step_1.5_xl_turbo`, 120 beats a minute, F major: "Joyful nu-disco funk party anthem. Funky rhythm
guitar, bouncing disco octave bass, four on the floor kick, handclaps, cheeky brass section, sparkling strings and a catchy whistle-like synth hook"). A changed shot list needs its sound made again; what is said is laid in from the shots' `lines`, and the music steps back under it.

Tests: `tests/test-new-year.html`, its parts one by one in `tests/test-new-year-smooth.html`, and its end played with touches: `tests/test-new-year-play.html`. Pictures and video: `tools/film/film.mjs stills|video newyear`.
