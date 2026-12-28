plugins { id("com.android.application") }

android {
    namespace = "app.blackmoor.familyevents"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.blackmoor.familyevents"   // never change: Android updates an installed app only under the same id and key
        minSdk = 30
        targetSdk = 36
        versionCode = 72
        versionName = "3.8.1"                                 // also in res/values/strings.xml
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildTypes { release { isMinifyEnabled = false } }
    dependenciesInfo { includeInApk = false; includeInBundle = false }
    lint { abortOnError = false; textReport = true; checkReleaseBuilds = false }
}

dependencies {
    // 2.13: Google's own sign-in sheet for the widget's email (AuthorizationClient: Gmail's read-only headers, gmail.metadata).
    // Nothing secret goes in the app: Google knows it by its package name and signing certificate (PLAN.md, Gmail sign-in)
    implementation("com.google.android.gms:play-services-auth:22.0.0")
}
