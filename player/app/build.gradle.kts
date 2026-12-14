plugins { id("com.android.application") }

android {
    namespace = "app.lampan.player"
    compileSdk = 37
    defaultConfig {
        applicationId = "app.lampan.player"
        minSdk = 26
        targetSdk = 35
        // player/VERSION: one up whenever the player changes; published on GitHub as player-N, which the Settings button installs
        versionCode = rootProject.file("VERSION").readText().trim().toInt()
        versionName = "1.$versionCode"
        ndk { abiFilters += listOf("armeabi-v7a", "arm64-v8a") }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // personal use: the Mac's own debug key
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    buildFeatures { buildConfig = true }
    packaging { jniLibs.useLegacyPackaging = false }
}

dependencies {
    val media3 = "1.11.1"
    implementation("androidx.media3:media3-exoplayer:$media3")
    implementation("androidx.media3:media3-exoplayer-hls:$media3")
    implementation("androidx.media3:media3-exoplayer-dash:$media3")
    implementation("androidx.media3:media3-datasource-okhttp:$media3")
    implementation("androidx.media3:media3-ui:$media3")
    implementation("androidx.media3:media3-effect:$media3")
    // DTS, DTS-HD, TrueHD, E-AC3… in software where the TV has no decoder of its own (GPL-3.0)
    implementation("io.github.anilbeesetti:nextlib-media3ext:1.11.1-0.19.0")
    implementation("androidx.core:core-ktx:1.19.1")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
