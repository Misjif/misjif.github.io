plugins { id("com.android.application") }

android {
    namespace = "app.blackmoor.repairhq"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.blackmoor.repairhq"   // never change: Android updates an installed app only under the same id and key
        minSdk = 30
        targetSdk = 36
        versionCode = 30
        versionName = "3.0"                         // also in res/values/strings.xml
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildTypes { release { isMinifyEnabled = false } }
    dependenciesInfo { includeInApk = false; includeInBundle = false }
    lint { abortOnError = false; textReport = true; checkReleaseBuilds = false }
}
