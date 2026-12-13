plugins {
    id("com.android.library")
}

// What Pointella (android/app) and the game apps (android/dice) share: the
// page server (WebAssets), the brand (Brand, BrandToast, Toasts), the dice
// screen and the release check. Same Java package as the apps, so the
// classes stay package-private.
android {
    namespace = "com.phex.pointella.shell"
    compileSdk = 35

    defaultConfig {
        minSdk = 26
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303") // Android's org.json is a stub in JVM tests
}
