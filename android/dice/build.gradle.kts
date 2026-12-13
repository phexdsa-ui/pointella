plugins {
    id("com.android.application")
}

// The dice app: the dice table (games/dice.html) on its own, starting on
// Phex's original game, with three.js and cannon-es inside so it works
// offline. Released as "dice" by .github/workflows/android-overlay.yml.
val webDir = layout.buildDirectory.dir("generated/web")
val copyWeb by tasks.registering(Sync::class) {
    from(rootProject.file("..")) {
        include("games/dice.html", "games/dice-head.js", "test-errors.js", "media/fonts/*.ttf")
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
