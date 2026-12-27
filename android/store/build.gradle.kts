plugins {
    id("com.android.application")
}

// Pointella Assets (docs/assets-app.md; Phex, 2026-12-26: "cant we have simply an asset app?"): keeps the big files once for all our
// apps, which read them from here (AssetsProvider; their side is SharedRes in android/shell). Its one page, games/assets.html, shows
// what is kept. It has no big files of its own. Released from main by .github/workflows/android-overlay.yml.
val tools = rootProject.file("tools")

fun node(vararg args: String) {
    val run = ProcessBuilder(listOf("node", File(tools, args[0]).path) + args.drop(1)).redirectErrorStream(true).start()
    val said = run.inputStream.bufferedReader().readText()
    println(said.trim())
    if (run.waitFor() != 0) throw GradleException("${args[0]}: $said")
}

val copyWeb by tasks.registering {
    val made = layout.buildDirectory.get().asFile
    // a try-out build (docs/resources.md, "Trying it on a phone"): the set is one build newer than its own APK
    val ahead = (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
    val build = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (if (ahead > 0) ahead + 1 else 0)
    val release = System.getenv("POINTELLA_RELEASE") ?: "assets"
    outputs.upToDateWhen { false } // its files are found while it runs
    doLast {
        val web = File(made, "generated/web/web").path
        node("game-apps.mjs", "store", rootProject.file("..").path, web)
        node("web-set.mjs", "store", web, File(made, "web-out").path, "$build", release)
    }
}

android {
    namespace = "com.phex.pointella.assets"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phex.pointella.assets" // SharedRes.APP
        minSdk = 26
        targetSdk = 35
        // Same numbering as Pointella (android/app), so all the apps say the same build.
        versionCode = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
        versionName = "0.1." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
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
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303") // Android's org.json is a stub in JVM tests
}
