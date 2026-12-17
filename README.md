# Little Milestones

218 small steps from birth to kindergarten, 2 or 3 a day. The app runs in the browser, installs like any other app, and works with no internet.

**Open it:** https://misjif.github.io/little-milestones/

## On your phone

1. Open the address in Chrome.
2. Tap the 3 dots, then **Install app**.
3. It opens full screen from then on.

## Your data

- Birthday, levels and notes stay on the phone. Nothing is sent anywhere, and there are no accounts, ads or trackers.
- **Age > Backup** copies everything as a code. Paste it into another copy to move it.
- The home screen widget opens the app with its levels behind the `#` of the address. A browser never sends that part to a server, and the app removes it from the address right away.

## Files

Everything is in `little-milestones/`: `index.html` is the whole app, `sw.js` keeps it on the phone, `manifest.webmanifest` and the icons make it installable, `lexend.woff2` is the font.

To update it, replace the files. The phone loads the new version the next time the app is open with internet, and shows it at the start after that.

## Credits

- Milestones: [Pathways.org](https://pathways.org) and the [CDC](https://www.cdc.gov/act-early/), in short form. Not affiliated with either.
- The ideas and reasons were written for this app with Claude's help. No doctor has checked them. This is general information, not medical advice and no medical test.
- Icons: [Phosphor](https://phosphoricons.com) (MIT). Font: Lexend (SIL Open Font License). See `little-milestones/LICENSES.txt`.
