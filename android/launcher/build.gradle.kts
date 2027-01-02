plugins {
    id("com.android.application")
}

// Pointella Launcher (docs/launcher.md; Phex, 2027-01-02: "can we have the same for android too. pointella launcher?"): all our games,
// films and tools behind one start screen, the iPad app's (games/ipad.html), from the same list (ios/packs.json). Each is the signed set of
// pages that its own app publishes, downloaded when it is wanted. Released from main by .github/workflows/android-overlay.yml.
val tools = rootProject.file("tools")

fun node(vararg args: String) {
    val run = ProcessBuilder(listOf("node", tools.resolve(args[0]).normalize().path) + args.drop(1)).redirectErrorStream(true).start()
    val said = run.inputStream.bufferedReader().readText()
    println(said.trim())
    if (run.waitFor() != 0) throw GradleException("${args[0]}: $said")
}

val copyWeb by tasks.registering {
    val made = layout.buildDirectory.get().asFile
    // a try-out build (docs/resources.md, "Trying it on a phone"): the set is one build newer than its own APK
    val ahead = (System.getenv("POINTELLA_AHEAD") ?: "0").toInt()
    val build = 10000 + (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt() + (if (ahead > 0) ahead + 1 else 0)
    val release = System.getenv("POINTELLA_RELEASE") ?: "launcher"
    outputs.upToDateWhen { false } // its files are found while it runs
    doLast {
        val web = File(made, "generated/web/web").path
        node("../../ios/tools/home.mjs", web, "$build") // the page, all it loads, the pictures and the list
        node("web-set.mjs", "launcher", web, File(made, "web-out").path, "$build", release)
    }
}

android {
    namespace = "com.phex.pointella.launcher"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.phex.pointella.launcher"
        minSdk = 26
        targetSdk = 35
        // One numbering for all the apps here.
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
