plugins {
    id("com.android.application")
}

// The web page and the face code, copied from the repo into the app, so the
// overlay works offline and shows exactly this commit.
val webDir = layout.buildDirectory.dir("generated/web")
// MediaPipe (face tracking, for Me in the menu) is fetched by the workflow
// into android/mediapipe/ (see .github/workflows/android-overlay.yml); a build
// without it still works, only Me then has nothing to load.
val copyWeb by tasks.registering(Sync::class) {
    from(rootProject.file("..")) {
        // Every page and script of the repo, wherever it lives, so moving files
        // into folders needs no change here: the floater (overlay.html) and the
        // singer (tests/test-sing.html, opened by Singer in the menu) and what they import.
        include("**/*.html", "**/*.js", "ui/*.css", "games/lms/*.css", "src/**", "media/**/*.mp3", "media/fonts/*.ttf", "media/icons/*.png")
        // Packs' own folders (packs/<id>/...) are downloaded add-ons, not in the APK.
        // packs/list.js stays: the floater imports it. ("packs/*/**" also matched
        // packs/list.js, so the floater did not load: Phex 2026-12-13; the
        // workflow's "Check the app's pages" step now catches a missing file.)
        exclude("**/.gitkeep", "android/**", "docs/**", ".github/**", "node_modules/**", "packs/*/**/*")
        // The 3D models (characters, ships, buildings, gear: over 200 MB) are for the site's pages and Last Man
        // Standing's own app; no page this app opens loads one. tests/check-lists.mjs holds both to that: a page
        // of the app that needs a model takes its folder out of here.
        exclude("src/**/models/**", "src/ships/game/**")
        // The characters (their voices, two of them as dots) and the game's music are for the same pages (docs/resources.md).
        exclude("src/chars/**", "media/music/**")
    }
    from(rootProject.file("mediapipe/package")) {
        include("vision_bundle.mjs", "wasm/vision_wasm_internal.*")
        rename("vision_bundle.mjs", "vision_bundle.js")
        into("mediapipe")
    }
    from(rootProject.file("mediapipe")) {
        include("face_landmarker.task")
        into("mediapipe")
    }
    // The AI voice filter for Listen (VoiceModel.java), fetched by the
    // workflow into android/models/; without it Listen uses the light filter.
    // three.js and cannon-es for the dice table, served offline in place of
    // jsdelivr (WebAssets.vendorAsset); fetched by tools/fetch-vendor.sh.
    from(rootProject.file("vendor")) {
        into("vendor")
    }
    from(rootProject.file("models")) {
        include("vocals.onnx")
        into("models")
    }
    includeEmptyDirs = false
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
    val release = System.getenv("POINTELLA_RELEASE") ?: "app"
    inputs.files(File(tools, "res-bundles.mjs"), File(tools, "split-res.mjs"), File(tools, "web-set.mjs"))
    inputs.files(fileTree(projectDir) { exclude("build/**") }, fileTree(rootProject.file("shell")) { exclude("build/**") })
    inputs.property("build", build)
    inputs.property("release", release)
    outputs.dir(resOut)
    outputs.dir(webOut)
    doLast {
        val web = File(webDir.get().asFile, "web").path
        for (args in listOf(
            listOf("split-res.mjs", "app", web, resOut.get().asFile.path),
            listOf("web-set.mjs", "app", web, webOut.get().asFile.path, "$build", release),
        )) {
            val run = ProcessBuilder(listOf("node", File(tools, args[0]).path) + args.drop(1)).redirectErrorStream(true).start()
            val said = run.inputStream.bufferedReader().readText()
            println(said.trim())
            if (run.waitFor() != 0) throw GradleException("${args[0]}: $said")
        }
    }
}

android {
    namespace = "com.phex.dotface"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phex.dotface"
        minSdk = 26
        targetSdk = 35
        // Phones only: ONNX Runtime's native code for the other ABIs would only add size.
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a") }
        // The repo was re-created on 2026-12-08 and its run numbers restarted,
        // so add 10000: Android refuses an update with a lower versionCode
        // than the installed app (it says the package is invalid).
        versionCode = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    // A fixed debug key (android/debug.keystore, the standard public debug
    // password), so a new build installs over the old one.
    signingConfigs {
        getByName("debug") {
            storeFile = rootProject.file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    androidResources {
        noCompress += listOf("wasm", "task", "mp3", "onnx")
    }

    sourceSets {
        getByName("main") {
            assets.srcDir(layout.buildDirectory.dir("generated/web").get().asFile)
        }
    }

    // IShell.aidl: the shell helper the Tools ring runs through Shizuku.
    buildFeatures { aidl = true }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

tasks.named("preBuild") { dependsOn(copyWeb) }

dependencies {
    implementation(project(":shell"))
    implementation("androidx.webkit:webkit:1.12.1")
    // Runs the AI voice filter (VoiceModel.java).
    implementation("com.microsoft.onnxruntime:onnxruntime-android:1.20.0")
    // Tools › Switch account: ADB shell commands through Shizuku (no root).
    implementation("dev.rikka.shizuku:api:13.1.5")
    // JVM unit tests for plain Java logic (src/test, run by the workflow).
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303") // Android's org.json is a stub in JVM tests
    // On-device text reading for the IG event helper (model from Play services, small APK).
    implementation("com.google.android.gms:play-services-mlkit-text-recognition:19.0.1")
    implementation("dev.rikka.shizuku:provider:13.1.5")
}
