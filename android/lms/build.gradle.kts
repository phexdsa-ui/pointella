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
