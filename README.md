# Little Milestones

218 small steps from birth to kindergarten, 2 or 3 a day. The app runs in the browser, installs like any other app, and works with no internet.

**Open it:** https://misjif.github.io/little-milestones/

## On your phone

**As an Android app (best):** get the newest `little-milestones.apk` from [Releases](https://github.com/Misjif/misjif.github.io/releases). Everything is inside, and it has no internet permission. Its source is on the branch `android`.

**Without the APK:** open the address in Chrome, tap the 3 dots, then **Install app**.

The two keep their own levels. **Age > Backup** moves them from one to the other.

## Your data

- Birthday, levels and notes stay on the phone. Nothing is sent anywhere, and there are no accounts, ads or trackers.
- **Age > Backup** copies everything as a code. Paste it into another copy to move it.
- The home screen widget opens the app with its levels behind the `#` of the address. A browser never sends that part to a server, and the app removes it from the address right away.

## Files

Everything is in `little-milestones/`: `index.html` is the whole app, `sw.js` keeps it on the phone, `manifest.webmanifest` and the icons make it installable, `lexend.woff2` is the font.

`.well-known/assetlinks.json` lets the Android app open the widget's link.

To update it, replace the files. The phone loads the new version the next time the app is open with internet, and shows it at the start after that.

## Credits

- Milestones: [Pathways.org](https://pathways.org) and the [CDC](https://www.cdc.gov/act-early/), in short form. Not affiliated with either.
- The ideas and reasons were written for this app with Claude's help. No doctor has checked them. This is general information, not medical advice and no medical test.
- Icons: [Phosphor](https://phosphoricons.com) (MIT). Font: Lexend (SIL Open Font License). See `little-milestones/LICENSES.txt`.

---

# Blackmoor Repair HQ

The house app: repairs from the Whalen inspection, upkeep routines on timers, moving boxes with photos, and the house's facts and pros. Version 3 is a redesign of the app in the Repair-HQ repositories. It reads the same saved data, and it syncs with phones still on the old version.

**Open it:** https://misjif.github.io/repair-hq/

- **Android app:** `repair-hq.apk` under [Releases](https://github.com/Misjif/misjif.github.io/releases/tag/repair-hq-v3.0). It keeps its own copy of the data, so turn on Sync with the same address and room code, or restore a backup file. Its source is on the branch `repair-hq-android`.
- **Without the APK:** open the address in Chrome, tap the 3 dots, then **Install app**.
- **Sync:** House > Settings > Sync with another phone. It takes the same Firebase address and room code as before.
- **Backup:** House > Settings > Save a backup file. One file holds checkmarks, timers, boxes, notes and photos.

Everything is in `repair-hq/`: `app.js` is the app, `data.js` holds the repairs, routines, rooms and pros, `app.css` the look, `sw.js` keeps it on the phone, and the manifest and icons make it installable. Font and icon credits are in `LICENSES.txt`.
