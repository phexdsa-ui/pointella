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
        include("games/lms.html", "games/lms/*.js", "games/lms/*.css", "games/playfield.js", "test-errors.js",
                "ui/brand.js", "ui/brand.css", "media/fonts/*.ttf",
                "src/promo/clock.js") // the promo player's clock (docs/promo.md): does nothing without ?clock
        // the update bubble, shared with the dice apps and Pointella's floater
        include("games/dice-update.js", "src/app/update-notice.js", "src/app/update-scan.js", "ui/update-bubble.css", "ui/fresh.js")
        // the chill opening scene's voices (docs/lms/opening.md, docs/voices.md): the player and only the speakers' own
        // lines (games/lms/opening-lines.js; file names by lineKey); tests/test-lms-opening.html checks this list
        include("src/chars/voice.js", "src/chars/visemes.js", "src/chars/voices/index.js",
                "src/chars/voices/captain/ea4da251.ogg", "src/chars/voices/mechanic/b55adb4c.ogg", "src/chars/voices/green-man/6264827a.ogg",
                "src/chars/voices/mechanic/52dfffd0.ogg", "src/chars/voices/raider/2d12dd63.ogg", "src/chars/voices/femme-fatale/96ccccb1.ogg",
                "src/chars/voices/warrior/5a12ad9a.ogg", "src/chars/voices/punk-man/d6e8ce76.ogg", "src/chars/voices/punk-woman/fde415f9.ogg",
                "src/chars/voices/captain/31fdaf2c.ogg")
    }
    into(webDir.map { it.dir("web") })
}

android {
    namespace = "com.phex.pointella.lms"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phex.pointella.lms"
        minSdk = 26
        targetSdk = 35
        // Same numbering as Pointella (android/app), so all the apps say the same build.
        versionCode = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
        manifestPlaceholders["appLabel"] = "Last Man Standing"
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
