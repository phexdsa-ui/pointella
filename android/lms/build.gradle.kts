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
                "src/chars/voices/warrior/d31a5e92.ogg", "src/chars/voices/warrior/0c29e30c.ogg", "src/chars/voices/warrior/56af9a6b.ogg", "src/chars/voices/warrior/7383ec5d.ogg", "src/chars/voices/warrior/90860f21.ogg")
        // Future's word on who of them wants to talk (src/story/future-calls.js); the same test
        include("src/story/future-calls.js",
                "src/chars/voices/future/62873705.ogg", "src/chars/voices/future/65a839e2.ogg", "src/chars/voices/future/9f0050bd.ogg", "src/chars/voices/future/c1b2240b.ogg", "src/chars/voices/future/c23c3477.ogg", "src/chars/voices/future/c98fdccb.ogg", "src/chars/voices/future/cafb41ec.ogg")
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
                "src/chars/cast/models/doge/doge-small.glb")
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
