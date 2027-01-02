plugins {
    id("com.android.application")
}

// Last Man Standing on its own (games/lms.html): the fleet game against bots,
// in the shell's full-screen page (DiceActivity, which opens R.string.dice_page
// and offers newer builds of R.string.dice_release). Everything is in the APK,
// so it plays offline. Released as "lms" by .github/workflows/android-overlay.yml.
val webDir = layout.buildDirectory.dir("generated/web")
val copyWeb by tasks.registering(Sync::class) {
    from(rootProject.file("..")) {
        include("games/lms.html", "games/lms/*.js", "games/lms/*.css", "games/lms/lang/*.js", "games/lms/lang/*.css", "games/lms/factions/*.webp", "games/lms/junk.webp", "games/galaxy-designer/scene.js", "games/galaxy-designer/deep.js", "games/playfield.js", "test-errors.js",
                "ui/brand.js", "ui/icons.js", "ui/text.js", "ui/window.js", "ui/fullscreen.js", "ui/ring.js", "ui/desk.js", "ui/fps.js", "version.js", "ui/brand.css", "media/fonts/*.ttf", "media/fonts/*.woff2",
                "src/promo/clock.js") // the promo player's clock (docs/promo.md): does nothing without ?clock
        // the update bubble, shared with the dice apps and Pointella's floater
        include("games/dice-update.js", "src/app/update-notice.js", "src/app/update-scan.js", "ui/update-bubble.css", "ui/fresh.js")
        // the music (docs/music.md): the game's three loops; the fight's is not played here; tests/test-music.html checks this list
        include("media/sounds/*.mp3") // the sounds of the battle simulator's 3D fight (games/lms/fight-sound.js)
        include("src/audio/music.js", "src/res/*.js", "media/music/chill.mp3", "media/music/boss.mp3", "media/music/rift.mp3")
        // the chill opening scene's voices (docs/lms/opening.md, docs/voices.md): the player and only the speakers' own
        // lines (games/lms/opening-lines.js; file names by lineKey); tests/test-lms-opening.html checks this list
        include("src/chars/voice.js", "src/chars/visemes.js", "src/chars/voices/index.js",
                "src/chars/voices/captain/ea4da251.ogg", "src/chars/voices/mechanic/b55adb4c.ogg", "src/chars/voices/green-man/6264827a.ogg",
                "src/chars/voices/mechanic/52dfffd0.ogg", "src/chars/voices/raider/2d12dd63.ogg", "src/chars/voices/femme-fatale/96ccccb1.ogg",
                "src/chars/voices/warrior/5a12ad9a.ogg", "src/chars/voices/punk-man/d6e8ce76.ogg", "src/chars/voices/punk-woman/fde415f9.ogg",
                "src/chars/voices/captain/31fdaf2c.ogg")
        // the start's, repairing your ship (src/story/repair-lines.js, docs/lms/repair-start.md); tests/test-lms-repair.html checks this list
        include("src/story/repair-lines.js", "src/chars/voices/captain/90214d4f.ogg", "src/chars/voices/captain/b5115cea.ogg", "src/chars/voices/green-man/d5ac6610.ogg", "src/chars/voices/mechanic/67677816.ogg",
                "src/chars/voices/mechanic/78636d42.ogg", "src/chars/voices/punk-woman/6b4856c3.ogg", "src/chars/voices/raider/73583dba.ogg")
        // the crew's stories (src/story/crew-stories.js, docs/lms/crew.md); tests/test-lms-crew.html checks this list
        include("src/story/crew-stories.js",
                "src/chars/voices/warrior/4bf9f926.ogg", "src/chars/voices/warrior/00efcbff.ogg", "src/chars/voices/warrior/6f15a956.ogg", "src/chars/voices/warrior/d85f799d.ogg", "src/chars/voices/warrior/95c82bc2.ogg",
                "src/chars/voices/warrior/b19503e2.ogg", "src/chars/voices/warrior/f14324bb.ogg", "src/chars/voices/warrior/e1443fc3.ogg", "src/chars/voices/warrior/8b138aaa.ogg", "src/chars/voices/warrior/681f6e93.ogg",
                "src/chars/voices/warrior/fc26ab88.ogg", "src/chars/voices/warrior/5e4217dd.ogg", "src/chars/voices/warrior/5c88491c.ogg", "src/chars/voices/warrior/73009eec.ogg", "src/chars/voices/warrior/9a1764fb.ogg",
                "src/chars/voices/warrior/b98f61ba.ogg", "src/chars/voices/warrior/eaae6181.ogg", "src/chars/voices/warrior/134021fa.ogg", "src/chars/voices/warrior/45034708.ogg", "src/chars/voices/warrior/616ab0d3.ogg",
                "src/chars/voices/warrior/dc581649.ogg", "src/chars/voices/warrior/9d8fac9c.ogg", "src/chars/voices/warrior/adf31bb5.ogg", "src/chars/voices/warrior/c95d1330.ogg", "src/chars/voices/warrior/67185ab7.ogg",
                "src/chars/voices/warrior/d31a5e92.ogg", "src/chars/voices/warrior/0c29e30c.ogg", "src/chars/voices/warrior/56af9a6b.ogg", "src/chars/voices/warrior/7383ec5d.ogg", "src/chars/voices/warrior/90860f21.ogg",
                "src/chars/voices/green-man/93a4193d.ogg", "src/chars/voices/green-man/1164a538.ogg", "src/chars/voices/green-man/2bb459c7.ogg", "src/chars/voices/green-man/2b5241cb.ogg", "src/chars/voices/green-man/2236a307.ogg",
                "src/chars/voices/green-man/d70bb037.ogg", "src/chars/voices/green-man/6c822761.ogg", "src/chars/voices/green-man/dbd780d6.ogg", "src/chars/voices/green-man/0292adc2.ogg", "src/chars/voices/green-man/7945c31b.ogg",
                "src/chars/voices/green-man/cefd05aa.ogg", "src/chars/voices/green-man/299121ba.ogg", "src/chars/voices/green-man/486c7ee1.ogg", "src/chars/voices/green-man/b0e268ef.ogg", "src/chars/voices/green-man/4dc5c070.ogg",
                "src/chars/voices/green-man/980ab410.ogg", "src/chars/voices/green-man/24dcc738.ogg", "src/chars/voices/green-man/c2762fe6.ogg", "src/chars/voices/green-man/7fd3abb7.ogg", "src/chars/voices/green-man/a7e6df91.ogg",
                "src/chars/voices/green-man/c1737fb6.ogg", "src/chars/voices/green-man/8b45df60.ogg", "src/chars/voices/green-man/892a71ba.ogg", "src/chars/voices/green-man/cc0e1caa.ogg", "src/chars/voices/green-man/b47f2eb9.ogg",
                "src/chars/voices/mechanic/42617b55.ogg", "src/chars/voices/mechanic/6e7c606b.ogg", "src/chars/voices/mechanic/81ec2b49.ogg", "src/chars/voices/mechanic/3a5419b9.ogg", "src/chars/voices/mechanic/b2183fd6.ogg",
                "src/chars/voices/mechanic/8677c09d.ogg", "src/chars/voices/mechanic/e1890a79.ogg", "src/chars/voices/mechanic/d6c8a1ed.ogg", "src/chars/voices/mechanic/6e9513fa.ogg", "src/chars/voices/mechanic/d9e5e0ab.ogg",
                "src/chars/voices/mechanic/68267557.ogg", "src/chars/voices/mechanic/f178581a.ogg", "src/chars/voices/mechanic/187551d0.ogg", "src/chars/voices/mechanic/3346b4c5.ogg", "src/chars/voices/mechanic/3b19a25f.ogg",
                "src/chars/voices/mechanic/4a5c289f.ogg", "src/chars/voices/mechanic/e56d0eeb.ogg", "src/chars/voices/mechanic/25ebace9.ogg", "src/chars/voices/mechanic/e1ccda71.ogg", "src/chars/voices/mechanic/d6ea3137.ogg",
                "src/chars/voices/mechanic/81a72b34.ogg", "src/chars/voices/mechanic/5fccf0cc.ogg", "src/chars/voices/mechanic/0fd606a4.ogg", "src/chars/voices/mechanic/8c341283.ogg", "src/chars/voices/mechanic/ef461cd4.ogg",
                "src/chars/voices/captain/56aa03d4.ogg", "src/chars/voices/captain/2f165b9f.ogg", "src/chars/voices/captain/8b20d1bb.ogg", "src/chars/voices/captain/f02f1240.ogg", "src/chars/voices/captain/1b1d900a.ogg",
                "src/chars/voices/captain/61962b9c.ogg", "src/chars/voices/captain/85160639.ogg", "src/chars/voices/captain/f97c68b4.ogg", "src/chars/voices/captain/5dfa84a4.ogg", "src/chars/voices/captain/ba56e96d.ogg",
                "src/chars/voices/captain/fe4f78e6.ogg", "src/chars/voices/captain/0f2b3774.ogg", "src/chars/voices/captain/1bbaa8da.ogg", "src/chars/voices/captain/1d58a742.ogg", "src/chars/voices/captain/e09e8d94.ogg",
                "src/chars/voices/captain/b263b708.ogg", "src/chars/voices/captain/28286917.ogg", "src/chars/voices/captain/6eeb23a7.ogg", "src/chars/voices/captain/e6246c0f.ogg", "src/chars/voices/captain/70888a3a.ogg",
                "src/chars/voices/captain/d53098a2.ogg", "src/chars/voices/captain/cdaa20b8.ogg", "src/chars/voices/captain/c5d87c29.ogg", "src/chars/voices/captain/1ad66ff3.ogg", "src/chars/voices/captain/30599cd4.ogg",
                "src/chars/voices/raider/e75e2c2c.ogg", "src/chars/voices/raider/fbd6cdee.ogg", "src/chars/voices/raider/7f22ce44.ogg", "src/chars/voices/raider/0aa2166f.ogg", "src/chars/voices/raider/c947138c.ogg",
                "src/chars/voices/raider/07594e53.ogg", "src/chars/voices/raider/e5ebf77d.ogg", "src/chars/voices/raider/097e2949.ogg", "src/chars/voices/raider/9e72b09b.ogg", "src/chars/voices/raider/d7269112.ogg",
                "src/chars/voices/raider/d50c0958.ogg", "src/chars/voices/raider/4a9e02e5.ogg", "src/chars/voices/raider/4ae64c4f.ogg", "src/chars/voices/raider/0283caa3.ogg", "src/chars/voices/raider/a9eaa256.ogg",
                "src/chars/voices/raider/41cc9c49.ogg", "src/chars/voices/raider/1f3baa5c.ogg", "src/chars/voices/raider/0442eb7c.ogg", "src/chars/voices/raider/976f8388.ogg", "src/chars/voices/raider/3db6d606.ogg",
                "src/chars/voices/raider/2411d9da.ogg", "src/chars/voices/raider/028fd91f.ogg", "src/chars/voices/raider/7c3d1a66.ogg", "src/chars/voices/raider/4827d937.ogg", "src/chars/voices/raider/2b6c1d62.ogg",
                "src/chars/voices/punk-woman/31ab5249.ogg", "src/chars/voices/punk-woman/7272a0b9.ogg", "src/chars/voices/punk-woman/6446688d.ogg", "src/chars/voices/punk-woman/9fbb6c4b.ogg", "src/chars/voices/punk-woman/392dfebe.ogg",
                "src/chars/voices/punk-woman/aa9fdab0.ogg", "src/chars/voices/punk-woman/391d2ac5.ogg", "src/chars/voices/punk-woman/70ad670e.ogg", "src/chars/voices/punk-woman/747d7e19.ogg", "src/chars/voices/punk-woman/4691f956.ogg",
                "src/chars/voices/punk-woman/4f4e35e2.ogg", "src/chars/voices/punk-woman/0b61c286.ogg", "src/chars/voices/punk-woman/effbcd23.ogg", "src/chars/voices/punk-woman/680803a4.ogg", "src/chars/voices/punk-woman/dc22dfb1.ogg",
                "src/chars/voices/punk-woman/5bc1ff3d.ogg", "src/chars/voices/punk-woman/641634f9.ogg", "src/chars/voices/punk-woman/c9fb5a56.ogg", "src/chars/voices/punk-woman/1cec2fe8.ogg", "src/chars/voices/punk-woman/dbab1bd5.ogg",
                "src/chars/voices/punk-woman/58bcb5bf.ogg", "src/chars/voices/punk-woman/30d41139.ogg", "src/chars/voices/punk-woman/75949350.ogg", "src/chars/voices/punk-woman/8ca4271b.ogg", "src/chars/voices/punk-woman/a007d653.ogg",
                "src/chars/voices/punk-man/79633883.ogg", "src/chars/voices/punk-man/910cd0a2.ogg", "src/chars/voices/punk-man/a1a42e0e.ogg", "src/chars/voices/punk-man/1141b4e6.ogg", "src/chars/voices/punk-man/53f1e43e.ogg",
                "src/chars/voices/punk-man/4422a3f7.ogg", "src/chars/voices/punk-man/e338e965.ogg", "src/chars/voices/punk-man/eff415b9.ogg", "src/chars/voices/punk-man/a9d68682.ogg", "src/chars/voices/punk-man/9ed1cdf5.ogg",
                "src/chars/voices/punk-man/b68633bf.ogg", "src/chars/voices/punk-man/b58f7665.ogg", "src/chars/voices/punk-man/fa1398f5.ogg", "src/chars/voices/punk-man/8dbc260f.ogg", "src/chars/voices/punk-man/7c0a5554.ogg",
                "src/chars/voices/punk-man/a00f24e6.ogg", "src/chars/voices/punk-man/66e84e2b.ogg", "src/chars/voices/punk-man/4f9fa369.ogg", "src/chars/voices/punk-man/03fb336c.ogg", "src/chars/voices/punk-man/052ab8cc.ogg",
                "src/chars/voices/punk-man/b1ea1a86.ogg", "src/chars/voices/punk-man/764fe5f2.ogg", "src/chars/voices/punk-man/d13319c0.ogg", "src/chars/voices/punk-man/b831067c.ogg", "src/chars/voices/punk-man/7e8efa2d.ogg",
                "src/chars/voices/femme-fatale/9f8c0244.ogg", "src/chars/voices/femme-fatale/e3584e0e.ogg", "src/chars/voices/femme-fatale/d160135f.ogg", "src/chars/voices/femme-fatale/3677314c.ogg", "src/chars/voices/femme-fatale/e6a77884.ogg",
                "src/chars/voices/femme-fatale/22bb9d50.ogg", "src/chars/voices/femme-fatale/198087fc.ogg", "src/chars/voices/femme-fatale/b85d39f8.ogg", "src/chars/voices/femme-fatale/9c2c3c82.ogg", "src/chars/voices/femme-fatale/d94b6e32.ogg",
                "src/chars/voices/femme-fatale/5eabb475.ogg", "src/chars/voices/femme-fatale/fddcd5b2.ogg", "src/chars/voices/femme-fatale/1934dd4a.ogg", "src/chars/voices/femme-fatale/3c130d33.ogg", "src/chars/voices/femme-fatale/8cbd885c.ogg",
                "src/chars/voices/femme-fatale/81cc3fd1.ogg", "src/chars/voices/femme-fatale/9cabf436.ogg", "src/chars/voices/femme-fatale/08ae1704.ogg", "src/chars/voices/femme-fatale/8937da89.ogg", "src/chars/voices/femme-fatale/139ced8b.ogg",
                "src/chars/voices/femme-fatale/07d39d9d.ogg", "src/chars/voices/femme-fatale/d5184e32.ogg", "src/chars/voices/femme-fatale/d5985940.ogg", "src/chars/voices/femme-fatale/3ce92fac.ogg", "src/chars/voices/femme-fatale/58fd056e.ogg",
                "src/chars/voices/doge/00256a0e.ogg", "src/chars/voices/doge/c949af68.ogg", "src/chars/voices/doge/ce0094a1.ogg", "src/chars/voices/doge/e1e75663.ogg", "src/chars/voices/doge/56520691.ogg",
                "src/chars/voices/doge/5ae35f23.ogg", "src/chars/voices/doge/c4c62b18.ogg", "src/chars/voices/doge/7abb6125.ogg", "src/chars/voices/doge/7c2c7495.ogg", "src/chars/voices/doge/729cb674.ogg",
                "src/chars/voices/doge/6123cb2b.ogg", "src/chars/voices/doge/81b80052.ogg", "src/chars/voices/doge/7628324a.ogg", "src/chars/voices/doge/a1fbe57c.ogg", "src/chars/voices/doge/a25477db.ogg",
                "src/chars/voices/doge/ab9e95f4.ogg", "src/chars/voices/doge/94752b9e.ogg", "src/chars/voices/doge/31c9ceea.ogg", "src/chars/voices/doge/0617c68a.ogg", "src/chars/voices/doge/53870bc0.ogg",
                "src/chars/voices/doge/0ddc27b8.ogg", "src/chars/voices/doge/3591bf53.ogg", "src/chars/voices/doge/2f0995d7.ogg", "src/chars/voices/doge/9d9133da.ogg", "src/chars/voices/doge/20804061.ogg")
        // Future's word on who of them wants to talk (src/story/future-calls.js); the same test
        include("src/story/future-calls.js",
                "src/chars/voices/future/c23c3477.ogg", "src/chars/voices/future/c98fdccb.ogg", "src/chars/voices/future/c1b2240b.ogg", "src/chars/voices/future/62873705.ogg", "src/chars/voices/future/65a839e2.ogg",
                "src/chars/voices/future/9f0050bd.ogg", "src/chars/voices/future/cafb41ec.ogg", "src/chars/voices/future/58b2aa5d.ogg", "src/chars/voices/future/0dae0ddf.ogg", "src/chars/voices/future/73d30aee.ogg",
                "src/chars/voices/future/930d1a11.ogg", "src/chars/voices/future/06d1440c.ogg", "src/chars/voices/future/0d87144e.ogg", "src/chars/voices/future/e72b062f.ogg", "src/chars/voices/future/7c25cf53.ogg",
                "src/chars/voices/future/476e382a.ogg", "src/chars/voices/future/136de0e5.ogg", "src/chars/voices/future/5d3c8474.ogg", "src/chars/voices/future/52784d0b.ogg", "src/chars/voices/future/9e91abe8.ogg",
                "src/chars/voices/future/4b5add54.ogg", "src/chars/voices/future/0c4304f2.ogg", "src/chars/voices/future/fe9b4c99.ogg", "src/chars/voices/future/49c20608.ogg", "src/chars/voices/future/949c231f.ogg",
                "src/chars/voices/future/07f39d2b.ogg", "src/chars/voices/future/72d07d76.ogg", "src/chars/voices/future/dbe05b27.ogg", "src/chars/voices/future/b053dadf.ogg", "src/chars/voices/future/e5d58753.ogg",
                "src/chars/voices/future/e81ef997.ogg", "src/chars/voices/future/b8b713b3.ogg", "src/chars/voices/future/2df0bec7.ogg", "src/chars/voices/future/fbad3277.ogg", "src/chars/voices/future/862ff291.ogg",
                "src/chars/voices/future/c51c8941.ogg", "src/chars/voices/future/3efcf010.ogg", "src/chars/voices/future/1dcb4b4c.ogg", "src/chars/voices/future/7f0530a8.ogg", "src/chars/voices/future/3a155c7b.ogg",
                "src/chars/voices/future/b438ba88.ogg", "src/chars/voices/future/4d48d206.ogg", "src/chars/voices/future/95773ebf.ogg", "src/chars/voices/future/8ac63a98.ogg", "src/chars/voices/future/0d9eb850.ogg",
                "src/chars/voices/future/7d9ea35d.ogg", "src/chars/voices/future/698c5866.ogg", "src/chars/voices/future/df88c921.ogg", "src/chars/voices/future/61ec4c9e.ogg", "src/chars/voices/future/7c934994.ogg",
                "src/chars/voices/future/14e3fab9.ogg", "src/chars/voices/future/e124e28f.ogg", "src/chars/voices/future/643fc3a7.ogg", "src/chars/voices/future/0ddeb207.ogg", "src/chars/voices/future/e27b88d4.ogg",
                "src/chars/voices/future/331f1c78.ogg", "src/chars/voices/future/5944a792.ogg", "src/chars/voices/future/b4aca98a.ogg", "src/chars/voices/future/36e3ab14.ogg", "src/chars/voices/future/83180393.ogg",
                "src/chars/voices/future/1eb0e9e6.ogg", "src/chars/voices/future/211ebaed.ogg", "src/chars/voices/future/a55d749c.ogg")
        // the Hangar's commander (games/lms/commander-view.js, docs/gear.md): all characters and what they wear
        include("src/chars/gear/*.js", "src/chars/gear/models/*.glb", "src/chars/gear/portraits/*.jpg", "src/chars/cast/models/*/paint.png", "src/chars/view.js", "src/chars/moves/play.js", "src/chars/moves/clips.js", "src/chars/moves/bones.js",
                "src/chars/cast/models/delinda/delinda-tex.glb", "src/chars/cast/models/delinda/delinda.glb", "src/chars/cast/models/delinda/delinda-low.glb", "src/chars/cast/models/delinda/views/face.json",
                "src/chars/cast/models/polar-bear/polar-bear-tex.glb", "src/chars/cast/models/polar-bear/polar-bear.glb", "src/chars/cast/models/polar-bear/polar-bear-low.glb", "src/chars/cast/models/polar-bear/views/face.json",
                "src/chars/cast/models/doge/doge-tex.glb", "src/chars/cast/models/doge/doge.glb", "src/chars/cast/models/doge/doge-low.glb", "src/chars/cast/models/doge/views/face.json",
                "src/chars/cast/models/green-man/green-man-high.glb", "src/chars/cast/models/green-man/green-man.glb", "src/chars/cast/models/green-man/views/face.json", "src/chars/cast/models/green-man/views/*.jpg")
        // Brawl, opened from the Aerie (games/lms/brawl-door.js, docs/brawl.md); its fighters, gear and ships are in the lists around this one
        include("games/brawl.html", "games/game-app.js", "games/brawl/*.js", "games/brawl/art/*.webp", "src/story/fight.js", "src/story/arena.js", "src/story/thuds.js", "src/engine/*.js", "ui/viewer.js",
                "src/chars/moves/load-more.js", "src/chars/moves/more.js", "src/chars/moves/more.bin", "src/chars/moves/made.js", "src/chars/moves/made.bin",
                "src/chars/cast/models/warrior/coat/body.glb", "src/chars/cast/models/warrior/coat/body-rigged.glb", "src/chars/cast/models/warrior/coat/body-low.glb", "src/chars/cast/models/warrior/coat/skirt.glb", "src/chars/cast/models/warrior/coat/cape.glb", "src/chars/cast/models/warrior/coat/hair.glb", "src/chars/cast/models/warrior/coat/views/face.json")
        // the games of the fairs (games/lms/fair-doors.js, docs/lms/fairs.md): their pages; their ships and voices are added below, by tools/game-apps.mjs
        include("games/race.html", "games/race/*.js", "games/relic.html", "games/relic-workshop.html", "games/relic/*.js", "games/kit.js", "games/dice.html", "games/dice-head.js", "games/head-shapes.js", "games/dice-fx.js", "media/icons/*.png", "src/ships/studio.js")
        // our films, played live over the game (games/lms/story-door.js, docs/opening-film.md); tests/test-film.html checks this list
        include("games/film.html", "src/ships/pieces.js", "media/films/*.mp3", "src/story/film.js", "src/story/film-lines.js", "src/story/shots.js", "src/story/signs.js", "src/story/holo.js", "src/story/look.js", "src/story/strike.js", "src/station/*.js", "src/story/intro/*.js", "src/story/battle/*.js", "src/story/party/shots.js", "src/story/concert/shots.js", "src/story/concert/score.js", "src/story/concert/notes.js",
                "src/builds/builds.js", "src/builds/models/station/station.glb", "src/builds/models/station/station-low.glb",
                "src/chars/voices/captain/7863f27f.ogg", "src/chars/voices/captain/cc18a652.ogg", "src/chars/voices/raider/c3b4282a.ogg", "src/chars/voices/raider/bdbc7aa1.ogg", "src/chars/voices/polar-bear/65efc65d.ogg", "src/chars/voices/echo/2eace55b.ogg", "src/chars/voices/grimm/f3327734.ogg",
                "src/chars/voices/captain/mouth.json", "src/chars/voices/raider/mouth.json", "src/chars/voices/polar-bear/mouth.json", "src/chars/voices/echo/mouth.json", "src/chars/voices/grimm/mouth.json",
                "src/chars/cast/models/delinda/delinda-small.glb", "src/chars/cast/models/mechanic/mechanic-small.glb", "src/chars/cast/models/polar-bear/polar-bear-small.glb", "src/chars/cast/models/punk-man/punk-man-small.glb", "src/chars/cast/models/punk-woman/punk-woman-small.glb",
                "src/chars/cast/models/grimm/grimm.glb", "src/chars/cast/models/grimm/grimm-low.glb", "src/chars/cast/models/grimm/grimm-tex.glb", "src/chars/cast/models/echo/echo.glb", "src/chars/cast/models/echo/echo-low.glb", "src/chars/cast/models/echo/echo-small.glb", "src/chars/cast/models/viktor/viktor.glb", "src/chars/cast/models/viktor/viktor-low.glb", "src/chars/cast/models/viktor/viktor-small.glb", "src/chars/cast/models/rivet/rivet.glb", "src/chars/cast/models/rivet/rivet-low.glb", "src/chars/cast/models/rivet/rivet-small.glb",
                "src/chars/cast/models/grimm/views/face.json", "src/chars/cast/models/echo/views/face.json", "src/chars/cast/models/viktor/views/face.json", "src/chars/cast/models/rivet/views/face.json")
        // the battle simulator, opened from the Aerie (games/lms/sim-door.js, docs/lms/battles.md)
        include("games/battle-sim.html", "games/sim/*.js", "games/studio/battle.js", "src/studio/file.js", "src/ships/game-high/*")
        // your mothership's rooms (games/lms/inside-door.js, docs/lms/inside.md) and the crew's small models
        include("games/interior-designer.html", "games/studio/interior.js", "src/station/*.js", "ui/level-track.js", "ui/workshop.js", "ui/viewer.css", "ui/workshop.css",
                "src/chars/cast/models/captain/captain-small.glb", "src/chars/cast/models/mechanic/mechanic-small.glb", "src/chars/cast/models/raider/raider-small.glb",
                "src/chars/cast/models/femme-fatale/femme-fatale-small.glb", "src/chars/cast/models/warrior/warrior-small.glb", "src/chars/cast/models/delinda/delinda-small.glb",
                "src/chars/cast/models/punk-man/punk-man-small.glb", "src/chars/cast/models/punk-woman/punk-woman-small.glb", "src/chars/cast/models/polar-bear/polar-bear-small.glb",
                "src/chars/cast/models/doge/doge-small.glb",
                // three of them in their coats and the cape (rigged.js dayLook)
                "src/chars/cast/models/femme-fatale/coat/small.glb", "src/chars/cast/models/femme-fatale/coat/body-rigged.glb", "src/chars/cast/models/femme-fatale/coat/body-low.glb", "src/chars/cast/models/femme-fatale/coat/views/face.json", "src/chars/cast/models/punk-woman/coat/small.glb", "src/chars/cast/models/punk-woman/coat/body-rigged.glb", "src/chars/cast/models/punk-woman/coat/body-low.glb", "src/chars/cast/models/punk-woman/coat/views/face.json", "src/chars/cast/models/warrior/coat/small.glb", "src/chars/cast/models/warrior/coat/body-rigged.glb", "src/chars/cast/models/warrior/coat/body-low.glb", "src/chars/cast/models/warrior/coat/views/face.json")
        // the opening's live 3D (games/lms/opening-3d.js, docs/lms/opening.md): its code, the speakers' textured models
        // and the four new ships it flies (SHIPS_3D); tests/test-lms-opening.html checks this list
        include("src/chars/cast/build-textured.js", "src/chars/cast/build-rigged.js", "src/chars/cast/rigged.js", "src/chars/cast/models/*/face.js", "src/chars/cast/models/*/coat/face.js", "src/chars/face-tune.js", "src/chars/face-rig.js",
                "src/chars/render.js", "src/chars/sample.js", "src/chars/skin.js", "src/chars/twist.js", "src/chars/swing.js", "src/chars/swing-core.js", "src/chars/backstop.js", "src/chars/bars.js", "src/chars/arm-room.js", "src/chars/worn.js", "src/chars/talk.js", "src/chars/voices/moods.js",
                "src/face/regions.js", "src/face/regions/*.js", "src/face/rig/jaw.js", "src/face/rig/deformers/*.js", "src/plugins/presets.js",
                "src/core/rng.js", "src/core/paint2d.js", "src/ships/load-ship.js", "src/ships/light-mesh.js", "src/ships/ships.js", "src/ships/game/*", "src/builds/hall/*", "src/beasts/beasts.js", // the ships, buildings and beasts on the map (docs/lms/model-ships.md)
                "src/chars/cast/models/captain/captain-tex.glb", "src/chars/cast/models/captain/captain.glb", "src/chars/cast/models/captain/captain-low.glb", "src/chars/cast/models/captain/views/face.json",
                "src/chars/cast/models/mechanic/mechanic-tex.glb", "src/chars/cast/models/mechanic/mechanic.glb", "src/chars/cast/models/mechanic/mechanic-low.glb", "src/chars/cast/models/mechanic/views/face.json",
                "src/chars/cast/models/raider/raider-tex.glb", "src/chars/cast/models/raider/raider.glb", "src/chars/cast/models/raider/raider-low.glb", "src/chars/cast/models/raider/views/face.json",
                "src/chars/cast/models/femme-fatale/femme-fatale-tex.glb", "src/chars/cast/models/femme-fatale/femme-fatale.glb", "src/chars/cast/models/femme-fatale/femme-fatale-low.glb", "src/chars/cast/models/femme-fatale/views/face.json",
                "src/chars/cast/models/warrior/warrior-tex.glb", "src/chars/cast/models/warrior/warrior.glb", "src/chars/cast/models/warrior/warrior-low.glb", "src/chars/cast/models/warrior/views/face.json",
                "src/chars/cast/models/punk-man/punk-man-tex.glb", "src/chars/cast/models/punk-man/punk-man.glb", "src/chars/cast/models/punk-man/punk-man-low.glb", "src/chars/cast/models/punk-man/views/face.json",
                "src/chars/cast/models/punk-woman/punk-woman-tex.glb", "src/chars/cast/models/punk-woman/punk-woman.glb", "src/chars/cast/models/punk-woman/punk-woman-low.glb", "src/chars/cast/models/punk-woman/views/face.json",
                "src/ships/models/cruiser/cruiser.glb", "src/ships/models/cruiser/cruiser-low.glb", "src/ships/models/alien-destroyer/alien-destroyer.glb", "src/ships/models/alien-destroyer/alien-destroyer-low.glb", "src/ships/models/alien-dart/alien-dart.glb", "src/ships/models/alien-dart/alien-dart-low.glb", "src/ships/models/dart/dart.glb", "src/ships/models/dart/dart-low.glb")
    }
    // three.js (the opening's live 3D), served offline in place of jsdelivr (WebAssets.vendorAsset); fetched by tools/fetch-vendor.sh
    from(rootProject.file("vendor")) {
        into("vendor")
    }
    into(webDir.map { it.dir("web") })
    // The big files leave the APK (docs/resources.md): each goes to build/res-out under its hash, for the release
    // "res", and res-list.json in the APK says which file has which hash.
    val tools = rootProject.file("tools")
    val resOut = layout.buildDirectory.dir("res-out")
    // The pages and scripts as one set, for an update without a new APK (tools/web-set.mjs): build/web-out.
    val webOut = layout.buildDirectory.dir("web-out")
    // a try-out build (docs/resources.md, "Trying it on a phone"): the set is one build newer than its own APK
    val ahead = (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
    val build = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (if (ahead > 0) ahead + 1 else 0)
    val release = System.getenv("POINTELLA_RELEASE") ?: "lms"
    inputs.files(File(tools, "game-apps.mjs"), File(tools, "res-bundles.mjs"), File(tools, "split-res.mjs"), File(tools, "web-set.mjs"))
    inputs.files(fileTree(projectDir) { exclude("build/**") }, fileTree(rootProject.file("shell")) { exclude("build/**") })
    inputs.property("build", build)
    inputs.property("release", release)
    outputs.dir(resOut)
    outputs.dir(webOut)
    doLast {
        val web = File(webDir.get().asFile, "web").path
        for (args in listOf(
            listOf("game-apps.mjs", "add", "race,relic", rootProject.file("..").path, web), // the fairs' games: what they load by name
            listOf("split-res.mjs", "lms", web, resOut.get().asFile.path),
            listOf("web-set.mjs", "lms", web, webOut.get().asFile.path, "$build", release),
        )) {
            val run = ProcessBuilder(listOf("node", File(tools, args[0]).path) + args.drop(1)).redirectErrorStream(true).start()
            val said = run.inputStream.bufferedReader().readText()
            println(said.trim())
            if (run.waitFor() != 0) throw GradleException("${args[0]}: $said")
        }
    }
}

android {
    namespace = "com.phex.pointella.lms"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phex.pointella.lms"
        minSdk = 26
        targetSdk = 35
        // One numbering for all the apps here.
        versionCode = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
        manifestPlaceholders["appLabel"] = "Last Man Standing"
        // The phone's translator (ML Kit below) brings 12 to 17 MB of code for each kind of processor: only those of phones.
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") }
    }
    packaging { jniLibs { useLegacyPackaging = true } }   // packed in the APK (14 MB instead of 30), unpacked by the install

    // Pointella's key (android/debug.keystore): updates install over the old build.
    signingConfigs {
        getByName("debug") {
            storeFile = rootProject.file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    sourceSets {
        getByName("main") {
            assets.srcDir(layout.buildDirectory.dir("generated/web").get().asFile)
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

tasks.named("preBuild") { dependsOn(copyWeb) }

dependencies {
    implementation(project(":shell"))
    // chat lines translated on the phone (PhoneTranslate, docs/lms/translate.md); languages are fetched when needed
    implementation("com.google.mlkit:translate:17.0.3")
    implementation("com.google.mlkit:language-id:17.0.6")
}
