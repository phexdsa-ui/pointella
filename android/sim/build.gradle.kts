plugins {
    id("com.android.application")
}

// The battle simulator on its own (games/battle-sim.html, docs/lms/battles.md; Phex, 2026-12-25: "pack the simulator in a
// standalone apk"): two to four fleets fight in 3D by Last Man Standing's rules, in the shell's full-screen page
// (DiceActivity, which opens R.string.dice_page and offers newer builds of R.string.dice_release). Pages and scripts are
// in the APK, the ships download once (docs/resources.md); then it plays offline. Released as "battle-sim" from main
// by .github/workflows/android-overlay.yml.
val webDir = layout.buildDirectory.dir("generated/web")
val copyWeb by tasks.registering(Sync::class) {
    from(rootProject.file("..")) {
        include("games/battle-sim.html", "games/sim/*.js", "games/studio/battle.js", "src/studio/file.js", "games/lms/factions/*.webp", "test-errors.js", "version.js",
                "ui/brand.css", "ui/brand.js", "ui/ring.js", "ui/desk.js", "ui/fps.js", "ui/fresh.js", "media/fonts/*.ttf", "media/sounds/*.mp3")
        // the game's rules, the 3D view of a fight and what they load; tests/check-lists.mjs says when one is missing
        include("games/lms/ancients.js", "games/lms/battle-fx.js", "games/lms/build.js", "games/lms/economy.js", "games/lms/fight-3d.js", "games/lms/fight-camera.js", "games/lms/ship-models.js", "games/lms/fight-extra.js", "games/lms/fight-sound.js", "games/lms/fight-fx.js", "games/lms/fight-groups.js",
                "games/lms/fight-page.js", "games/lms/fight-rings.js", "games/lms/fight-victory.js", "games/lms/fights.js", "games/lms/fleet-state.js", "games/lms/fleets.js", "ui/fullscreen.js", "games/lms/galaxy.js", "games/lms/guard.js", "games/lms/wings.js",
                "games/lms/gauges.js", "games/lms/hud.css", "games/lms/hud.js", "ui/icons.js", "ui/text.js", "games/lms/words.js", "ui/window.js", "games/lms/looks.js", "games/lms/mercs.js",
                "games/lms/formation.js", "games/lms/marks.js", "games/lms/monsters.js", "games/lms/pirates.js", "games/lms/places.js", "games/lms/rally.js", "games/lms/repair.js", "games/lms/rift.js", "games/lms/ring.js",
                "games/lms/belt-shapes.js", "games/lms/fairs.js", "games/lms/levels.js", "games/lms/scan.js", "games/lms/jobs.js", "games/lms/feed.js", "games/lms/points.js", "games/lms/ranks.js", "games/lms/staff.js", "games/lms/fittings.js", "games/lms/flagships.js", "games/lms/rules.js", "games/lms/ship-art.js", "games/lms/shots.js", "games/lms/own-skies.js", "games/lms/system-looks.js", "games/lms/system-plan.js", "games/lms/system.js", "games/lms/travel.js",
                "games/lms/walls.js", "games/lms/war.js", "games/lms/zones.js", "src/beasts/beasts.js", "src/engine/*.js", "src/core/rng.js", "src/core/paint2d.js",
                "src/res/keep.js", "src/res/steady.js", "src/ships/light-mesh.js")
        // the update bubble, shared with the other apps
        include("games/dice-update.js", "src/app/update-notice.js", "src/app/update-scan.js", "ui/update-bubble.css")
        // the light ships of all twelve factions (games/lms/fleets.js); no buildings, monsters or whales.
        // tools/split-res.mjs takes them out of the APK again: downloaded once, at the first start
        include("src/ships/game/gravity-*", "src/ships/game/flag-*", "src/ships/game/dice-*", "src/ships/game/alien-*", "src/ships/game/orb-*", "src/ships/game/reef-*", "src/ships/game/aexes-*", "src/ships/game/thorn-*", "src/ships/game/regal-*", "src/ships/game/relic-*", "src/ships/game/dusk-*",
                "src/ships/game/mothership.*", "src/ships/game/destroyer.*", "src/ships/game/cruiser.*", "src/ships/game/dart.*", "src/ships/game/slim-destroyer.*", "src/ships/game/heavy-cruiser.*", "src/ships/game-high/*") // game-high: Quality: High, each when it is asked for
    }
    // three.js (the fight's 3D view), served offline in place of jsdelivr (WebAssets.vendorAsset); fetched by tools/fetch-vendor.sh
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
    val release = System.getenv("POINTELLA_RELEASE") ?: "battle-sim"
    inputs.files(File(tools, "res-bundles.mjs"), File(tools, "split-res.mjs"), File(tools, "web-set.mjs"))
    inputs.files(fileTree(projectDir) { exclude("build/**") }, fileTree(rootProject.file("shell")) { exclude("build/**") })
    inputs.property("build", build)
    inputs.property("release", release)
    outputs.dir(resOut)
    outputs.dir(webOut)
    doLast {
        val web = File(webDir.get().asFile, "web").path
        // which build these pages are, for the fps details (games/sim/main.js); before the set is made, so an update carries its own number
        File(web, "version.js").writeText("export const VERSION = { build: $build, app: true };\n")
        for (args in listOf(
            listOf("split-res.mjs", "sim", web, resOut.get().asFile.path),
            listOf("web-set.mjs", "sim", web, webOut.get().asFile.path, "$build", release),
        )) {
            val run = ProcessBuilder(listOf("node", File(tools, args[0]).path) + args.drop(1)).redirectErrorStream(true).start()
            val said = run.inputStream.bufferedReader().readText()
            println(said.trim())
            if (run.waitFor() != 0) throw GradleException("${args[0]}: $said")
        }
    }
}

android {
    namespace = "com.phex.pointella.sim"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phex.pointella.sim"
        minSdk = 26
        targetSdk = 35
        // One numbering for all the apps here.
        versionCode = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
        manifestPlaceholders["appLabel"] = "Pointella Battle"
    }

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
}
