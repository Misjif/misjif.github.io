# Little Milestones for Android

The app as a real Android app: every screen lies inside the APK, the values are kept in a file of its own, and it has no permission at all, not even internet.

**Get it:** the newest `little-milestones.apk` is under [Releases](https://github.com/Misjif/misjif.github.io/releases).

## What is where

| Path | What it is |
|---|---|
| `app/src/main/assets/` | The app's screens in one file. Made from the same source as the website on `main` |
| `app/src/main/java/` | What only the phone can do: saving, haptics, Back, sharing, the widget's link |
| `app/src/main/res/` | Icon, start picture, backup rules, long-press shortcuts |
| `test/phone.mjs` | Uses the app on an emulated phone, with real touches |
| `.github/workflows/app.yml` | Builds and tests on every push to `android`, on an emulated phone. Results go to the branch `android-out` |
| `dist/` | The signed APK. Each build checks its signature with Android's own tool, checks that it is the same app as the source, installs it on the emulated phone, and posts it under Releases |

## Rules

- Never change the app id `app.little.milestones`, and sign each version with the same key. Otherwise Android won't update the installed app.
- Never put the signing key into this repository. It is public.
- The widget opens `https://misjif.github.io/little-milestones/#…`. Android hands that address to the app because `.well-known/assetlinks.json` on `main` names the app and its key.
