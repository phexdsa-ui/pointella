# The New Year's concert

`games/film.html?film=concert`: 2:46, played live by our engine like the other [films](opening-film.md). Our characters are an orchestra in a golden hall, on New Year's night.

Phex, 2026-12-31: "2nd project. new years orchester film. vienna philhamonica style. high quality pointrlla ingame film". About Ivan, said of the [New Year film](new-year-film.md) the same day:
"he can stand aside. but surely not shy". *Everything else on this page is a choice made while building.* The style is a Viennese New Year's concert; no real orchestra's name, hall or logo is in it.

## The story

A ship carries a concert hall down a blue river of stars, whales beside it. The orchestra tunes and Future tries her harp, Vesper lifts her baton, Bärchen's horn begins the waltz. High at the back stands Ivan with a triangle: "Ninety-six bars
of rest. And then... me." The waltz grows, whales turn above the glass ceiling, the clock nears twelve, and everything stops: the whole hall waits for Ivan. Ivan opens his eyes, Vesper nods, he lifts the triangle and plays the one
note. A wave of light runs through the hall, the bell strikes, Future's harp sweeps up into the waltz, fireworks. Then she steps to the front: "Happy New Year, everybody!" The march, everybody claps along, she beside Vesper, and the palace sails on: Happy New Year 2027.

Ivan is calm, proud and dead serious, never the joke. Future has a part of her own (Phex missed her in the first pictures): `queen`, `harp`, `sweep`, `wish`, `queenclaps`. Vesper conducts, Delinda leads the violins, Bärchen plays the horn, Doge the snare drum.

## How it should look

Phex, 2026-12-31, on what to make better: "I just want to know which kinds of scene paths we should enhance with really high quality assets", then "You can start building them"; about the room "The gold of the Viennese, so should be shiny" and
"Look at some real shot from Vienna", with a photo of a golden concert hall, which is the model for our room: golden women carry the balcony, white muses rest on the gables over the doors, a coffered golden ceiling (ours opens to the stars), crystal
chandeliers, silver organ pipes in a white temple front with golden columns. Four musicians in evening dress (Phex chose them on a card) sit in the front row and in about half of the seats behind; the crew plays between them. *Which seats, and everything built, are choices.*

## The parts (`src/story/concert/`)

| File | What |
| --- | --- |
| `notes.js` | made by `tools/film/concert-score.py`, never by hand: every note's second and length, every beat, the film's marks |
| `score.js` | from those: where a bow, a slide or a drumstick is at any second, where the bar is for Vesper, when hands clap |
| `shots.js` | the shot list; every cut lies on a bar or a mark of the music, so it follows when the score changes |
| `instruments.js`, `carved.js` | eighteen instruments built here by code; the harp, the horn and the drums with all their carving and valves |
| `parts.js`, `palace.js`, `models/` | the palace outside, the golden room, the statues, the musicians: files, made as [models/README.md](../src/story/concert/models/README.md) says; each part of palace and room is drawn once for all its places |
| `musicians.js` | the four musicians, extras who are not in `rigged.js` (`buildTextured({ own })`); they keep their own clothes |
| `players.js` | how somebody holds an instrument, worked out from their own body; the orchestra and the guests, bent by the graphics chip |
| `hall.js`, `room.js` | the hall (its measures: `PLAN`; the room's parts are built to them), stage, flowers, chandeliers, the clock of dots; the gold it is mirrored in |
| `concert.js` | the scenes, the camera, light, whales, ship, fireworks |

- **What one hears is what one sees**: a section moves only when it has a note. `partOf(section, second)` gives how far the bow is and whether it plays or rests; down and up strokes take turns, a long note takes the whole bow.
- **Holding an instrument** (`hold`): both hands are brought to their places by `reach` in `src/chars/moves/play.js`, which takes a list, and for each hand where the elbow, the fingers and the palm point. An arm too short for its bow (`held`): the bow's end comes to the hand and the bow lies aslant, still over the same spot of the strings; `grips` keeps how far hand and bow are apart, for the test.
- **At the lips** (Phex, 2026-12-31, about the trumpets: "they are not at the mouth", and Bärchen's horn): `buildTextured` gives `lips`, where a face's lips meet, from
  its marks (`face.js`; a musician's in `musicians.js`). `hold` puts the mouthpiece there, and who is blowing does not turn the head to look round (`uBlow`). `blown` keeps how far off it is, for the test.
- **Ivan's beater** (Phex, 2026-12-31: "you messed up ivans stick"): it lay on top of the glove, along the fingers, and went through the triangle at the note. Now it lies across the fist and out at the thumb's side (`GRIP`:
  where a closed fist holds a rod), also while Ivan waits with lowered hands (`rest2`), and its tip comes up from below against the lower bar. The first video on YouTube still has the old one.
- **Vesper's baton** (Phex, 2026-12-31: "its still wrong in the first scene", then "fix it"): it lay beside her glove at rest and on top of her fist when she conducted. Now it goes aslant through the hollow of the closed hand and out
  between thumb and first finger (`gripOf`, `HOLLOW` in `concert.js`), and the hand turns for it. It is laid there after her coat has turned the arm out (`arm-room.js`), or it hangs beside the glove. The triangle hangs straight down by its closed corner, its open one is below. The videos made before this still have the old ones.
- **Nobody's hands jump** (Phex, 2026-12-31, on the phone: "Vesper's arms are flickering"). A beat has corners; `softly` takes the mean of a fifth of a second round each moment, and `near` never stretches an arm quite straight, where an elbow snaps.
- **The harp** (Phex: "make the harp play, the fingers really smooth"): `harpAt` in `score.js` shares the strings out of `notes.js` between her hands, three or four each in turn, and gives each finger its own pull; `fist` in `play.js` takes the five fingers one by one.
- **The orchestra and the guests** are the characters' small models in evening dress (painted on by the shader: tails with a white shirt, or a gown's colour). A picture holds twelve moments of each way to play, and the chip picks.
  Whole when nearer than 44 units (22 on a phone), else light.
- **Vesper turns round** to the guests in the march (`facing`), as is the custom, and conducts their clapping: soft, then loud.
- **Vesper's sleeves** (`hollow`): her coat came with a flat lid at each wrist; it is darkened, so one looks into the sleeve.
- **No strobe**, as in the New Year film.
- **A phone** (`light`): only Ivan and Future are whole, as at the party; everybody else is their small model (Delinda in the ball gown, Vesper in the long coat), with fewer guests drawn whole, less confetti, and the lean light of the party film (engine.md). The room, palace, statues and musicians come in their `-low` files, and from outside the stars, the statues and the walls under the balcony are not drawn. The test holds it to 550 MB of graphics memory and 2.5 million triangles a picture.
- **Hair and cloth hang from a quiet pose first** (`calmed`): how they first hang is remembered, and a film that began with raised arms had Future's hair over her face.

## Your note

Phex (2026-12-31): "can we add in the app version an interaction point. Ivans Triangle. you can look around and hit it". Played live, the film stops with Ivan's beater raised: clock and sound stand still, the crew
breathes and blinks. A drag turns the head all the way round, from Ivan to the orchestra, Vesper and the guests, and it stays where one leaves it. Dots ring the triangle; looking away, an arrow of dots says where it is.
A tap on it (Enter on a keyboard) plays on from the blow, with the film's own sound. A tap beside it shows the keys and makes the ring jump.

It is `src/story/strike.js`, for any shot with `hit: [stop, go]` in its list. Choices, not confirmed by Phex: after 12 seconds without a touch Ivan plays it alone, so nobody is stuck; the words "Look around, then hit
the triangle". A recorded video (`still=1`) and the studio (`start=hold`) never stop there.

## The sound

`media/films/concert.mp3`: `tools/film/concert-score.py`. The notes of "An der schönen blauen Donau" (Johann Strauss the son, 1867, shortened) and the "Radetzky-Marsch" (Johann Strauss the father, 1848) are written out in the
script; both are long free. They are played by the free sound font MuseScore General (MIT) in a hall worked out there, with applause, whales, fireworks and Ivan's voice. No recording of anybody is in it. How to run it: at its top. Changing
the tempo or the bars changes `notes.js`, and picture and cuts follow.

Tests: `tests/test-concert.html`. Pictures and video: `tools/film/film.mjs stills|video concert`.
