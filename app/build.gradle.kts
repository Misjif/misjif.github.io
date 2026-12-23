plugins { id("com.android.application") }

android {
    namespace = "app.blackmoor.familyevents"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.blackmoor.familyevents"   // never change: Android updates an installed app only under the same id and key
        minSdk = 30
        targetSdk = 36
        versionCode = 45
        versionName = "2.10.1"                                // also in res/values/strings.xml
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildTypes { release { isMinifyEnabled = false } }
    dependenciesInfo { includeInApk = false; includeInBundle = false }
    lint { abortOnError = false; textReport = true; checkReleaseBuilds = false }
}
