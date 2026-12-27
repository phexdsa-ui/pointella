plugins {
    id("com.android.application")
}

// The dice apps: the dice table (games/dice.html) on its own, starting on
// one game (see productFlavors), with three.js and cannon-es inside so it works
// offline. Released as "dice" by .github/workflows/android-overlay.yml.
val webDir = layout.buildDirectory.dir("generated/web")
val copyWeb by tasks.registering(Sync::class) {
    from(rootProject.file("..")) {
        include("games/dice.html", "games/dice-head.js", "games/head-shapes.js", "games/dice-fx.js", "games/playfield.js", "games/lms/fullscreen.js", "src/engine/*.js", "test-errors.js", "media/fonts/*.ttf", "media/icons/*.png")
        // the update bubble and the face's scan, shared with Pointella's floater
        include("games/dice-update.js", "src/app/update-notice.js", "src/app/update-scan.js",
                "ui/brand.js", "ui/update-bubble.css")
    }
    from(rootProject.file("vendor")) {
        into("vendor")
    }
    into(webDir.map { it.dir("web") })
}

android {
    namespace = "com.phex.pointella.dice"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phex.pointella.dice"
        minSdk = 26
        targetSdk = 35
        // Same numbering as Pointella (android/app), so both say the same build.
        versionCode = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    // One APK per table preset, all the same page (games/dice.html?game=<id>):
    // crosses = Phex's original game (Pointella Dice, release "dice"),
    // tower = the tower table (Pointella Tower, release "dice-tower").
    // Each flavour's src/<flavour>/res/values/dice.xml names its page and release.
    flavorDimensions += "table"
    productFlavors {
        create("crosses") {
            dimension = "table"
            manifestPlaceholders["appLabel"] = "Pointella Dice"
        }
        create("tower") {
            dimension = "table"
            applicationIdSuffix = ".tower"
            manifestPlaceholders["appLabel"] = "Pointella Tower"
        }
    }

    // Pointella's key (android/debug.keystore): updates install over the old
    // build, and the two apps can trust each other later on.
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
