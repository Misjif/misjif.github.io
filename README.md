# Repair HQ for Android

The house app as a real Android app: every screen lies inside the APK. It asks for internet (sync with the other phone through Firebase) and the camera (box photos), nothing else.

**Get it:** `repair-hq.apk` under [Releases](https://github.com/Misjif/misjif.github.io/releases) (tag `repair-hq-v…`).

## What is where

| Path | What it is |
|---|---|
| `app/src/main/assets/` | The app's screens: the same files as `repair-hq/` on `main` |
| `app/src/main/java/` | What only the phone can do: Back, the screen's edges, saving and opening a backup, photos, the camera, calling, links |
| `app/src/main/res/` | Icon, start picture, theme |
| `app/src/debug/` | Test build only: may talk to a stand-in database on the test machine |
| `test/phone.mjs` | Uses the app on an emulated phone with real touches, including sync against a stand-in database |
| `.github/workflows/repair-hq.yml` | Builds and tests on every push to `repair-hq-android`. Results go to the branch `repair-hq-android-out` |
| `dist/` | The signed APK, when a new version is on its way. Each build checks its signature with Android's own tool, checks that it is the same app as the source, installs it on the emulated phone, and posts it under Releases |

## Rules

- Never change the app id `app.blackmoor.repairhq`, and sign each version with the same key. Otherwise Android won't update the installed app.
- Never put the signing key into this repository. It is public.
- The app keeps its own copy of the data, apart from the website's. Sync or a backup file moves it.
