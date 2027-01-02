plugins {
    id("com.android.application")
}

// The mini-games and the tools as apps of their own (docs/game-apps.md; Phex, 2026-12-25: "can you make the mini games standalone
// APKs", 2026-12-28: "each serious tool needs an APK"): one flavour a game or tool, each its page in the shell's full-screen page (DiceActivity, for a tool ToolActivity, which opens
// R.string.dice_page and offers newer builds of R.string.dice_release). Which files a game needs is found from its page
// (tools/game-apps.mjs), not listed here, so a new import in a game never needs a new APK. The big files download once
// (docs/resources.md); then it plays offline. Released from main by .github/workflows/android-overlay.yml.
val games = mapOf("brawl" to "Pointella Brawl", "race" to "Pointella Racer", "relic" to "Relic Dealer",
    // the tools
    "ship" to "Ship Designer", "character" to "Character Designer", "galaxy" to "Galaxy Designer", "system" to "System Designer",
    "interior" to "Interior Designer", "scene" to "Scene Editor", "face" to "Face Tool", "lips" to "Lip Tool", "films" to "Pointella Films")
val plays = setOf("brawl", "race", "relic") // the games; a tool also saves files and uses what was copied (ToolActivity)
val tools = rootProject.file("tools")

fun node(vararg args: String) {
    val run = ProcessBuilder(listOf("node", File(tools, args[0]).path) + args.drop(1)).redirectErrorStream(true).start()
    val said = run.inputStream.bufferedReader().readText()
    println(said.trim())
    if (run.waitFor() != 0) throw GradleException("${args[0]}: $said")
}

val copyGames = games.keys.map { game ->
    tasks.register("copyWeb" + game.replaceFirstChar { it.uppercase() }) {
        val made = layout.buildDirectory.get().asFile
        // a try-out build (docs/resources.md, "Trying it on a phone"): the set is one build newer than its own APK
        val ahead = (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
        val build = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (if (ahead > 0) ahead + 1 else 0)
        val names = file("src/$game/res/values/dice.xml").readText()
        val release = System.getenv("POINTELLA_RELEASE") ?: Regex("name=\"dice_release\"[^>]*>([^<]+)<").find(names)!!.groupValues[1]
        outputs.upToDateWhen { false } // its files are found while it runs
        doLast {
            val web = File(made, "generated/$game/web").path
            node("game-apps.mjs", game, rootProject.file("..").path, web)
            node("split-res.mjs", game, web, File(made, "res-out/$game").path)
            node("web-set.mjs", game, web, File(made, "web-out/$game").path, "$build", release)
        }
    }
}

android {
    namespace = "com.phex.pointella.games"
    compileSdk = 35

    defaultConfig {
        minSdk = 26
        targetSdk = 35
        // One numbering for all the apps here.
        versionCode = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    // Each flavour's src/<game>/res has its page, its release (values/dice.xml) and its icons.
    flavorDimensions += "game"
    productFlavors {
        for ((game, label) in games) create(game) {
            dimension = "game"
            applicationId = "com.phex.pointella.$game"
            manifestPlaceholders["appLabel"] = label
            manifestPlaceholders["screen"] = if (game in plays) "DiceActivity" else "ToolActivity"
        }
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
        for (game in games.keys) getByName(game) {
            assets.srcDir(layout.buildDirectory.dir("generated/$game").get().asFile)
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

tasks.named("preBuild") { dependsOn(copyGames) }

dependencies {
    implementation(project(":shell"))
}
