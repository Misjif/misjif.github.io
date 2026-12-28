# Lexington Family Events for Android

What there is to do with kids in Lexington, Kentucky, as a real Android app: Lex Fun 4 Kids and the Lexington Public Library's events for children, six weeks ahead, family-friendly places for any day, and any event page or calendar feed you add yourself. It says whether something fits: your calendar, the nap, bedtime, work days, the weather, the drive, and how busy it's likely to be.

**Get it:** `family-events.apk` under [Releases](https://github.com/Misjif/misjif.github.io/releases) (tags `family-events-v…`).

**Going back:** uninstall 3.x and install 2.13.2 from [its release](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.13.2). Uninstalling clears what the app saved, so 2.13 starts fresh. (Until 3.6, each release also posted `back-to-2.13.2.apk`, which kept everything.)

**What's coming:** [v3/plan](v3/plan/README.md) has every part planned step by step, with its pictures: the options menu, the widget, the icon, the lock screen, and the rest.

**For whoever continues:** start with [getting up to speed](v3/plan/README.md#before-you-start-getting-up-to-speed-without-reading-everything): what to read first, and what not to. [PLAN.md](PLAN.md) has the history, the status, and how to build, sign and release. [v3/DESIGN.md](v3/DESIGN.md) has the rules of how 3.0 looks.

## What is where

3.x, the whole app redone, lives in [`v3/`](v3), and work goes on there. The rest of the branch is 2.13.2, kept as it was.

| In `v3/` | What it is |
|---|---|
| `app/src/main/assets/` | The app's pages: classic scripts that share one scope, loaded in order by `index.html`. `data.js` (the sources, and what the app works out from them), `feeds.js` (sources you add), `ideas.js` (the places), `visit.js` (what going would look like, and the answer in a sentence), `ui.js` (the pieces every page is made of), `app.css` (the look), then a file a page. Each file's first lines say what it's for |
| `app/src/main/assets/art`, `sky`, `wall` | The paintings, made by the programs in `tools/paint/` |
| `app/src/main/java/` | What only the phone can do: fetch the sites, the calendar, notifications, the widgets, the wallpaper, tickets and photos kept sealed. Each class says what it's for |
| `app/src/debug/` | The test build only: it may read from the stand-in sites, and `WidgetLab` holds the widgets at chosen sizes |
| `web/` | The iPhone app (the same pages as a Home Screen web app), and the page a shared event opens |
| `test/` | `phone.mjs` uses the app on an emulated phone, with real touches, against `mock.mjs`, the stand-in sites with made-up events. `release.mjs` checks the signed app and the way back to 2.13.2. `notes.md` is the release's notes |
| `tools/` | `sign_pem.py` signs an APK, `paint/` makes the paintings |
| `plan/` | What's next: the steps, every picture and mockup, the drawing board, the research. A change there builds nothing |

`.github/workflows/family-events-3.yml` builds and tests every push that touches `v3/`; its results land on the branch `family-events-android-3-out`. (`family-events.yml` does the same for 2.13.2, on `family-events-android-out`.)

## What it asks for, and why

Android asks before each of these, the first time it's needed, and the app works without them.

- **Calendar:** to see what fits, and to add the plans you commit to. What's on it never leaves the phone.
- **Notifications:** the morning brief, when to leave, and one question about an outing afterwards.
- **Location, all the time:** only during a planned outing, to ask how it went once you've left. It never leaves the phone.
- **Camera:** only to scan the other phone's code when linking two phones.
- **Gmail, or notification access:** only if you put your newest emails on the widget. It keeps who they're from and their subjects, sealed on the phone, never what they say.

It fetches from four sites (lexfun4kids.com, lexpublib.libnet.info, api.open-meteo.com and en.wikipedia.org), Wikimedia for pictures, OpenStreetMap for the map and parking, and the sources you add yourself. Once two phones are linked, they share a place of their own that only those two can open.

## Staying current

- The app reads the calendar each time it opens, and every few minutes while it's open. Events and weather are read again when they're over 3 hours old, and always with the refresh button.
- The widget is refreshed in the background about every 4 hours, and sooner when the day or the calendar changes. Android decides exactly when.
- The places' hours, the school year and each season's light shows are kept by hand in `ideas.js` and `data.js`, with the date they were checked.

## What's a guess

- **How busy:** nobody publishes how many come, so it's worked out from the day, the hour, school breaks, the weather, the price and what kind of event it is. The app says so.
- **How active, and who it's for:** from the title, the place and the description.
- **When to book by:** the library says when sign-up opens and whether it's full. For the rest it's an estimate, with its reason.

## Rebuilding the bundles

`fb.js` and `qr.js` are made once, with Node, from the entries in `v3/web/vendor/` (the versions are in each file's first line):

```
cd v3/web/vendor && npm install --no-save esbuild@0.28.2 firebase@13.5.1 jsqr@1.4.0 qrcode-generator@2.0.4
npx esbuild fb-entry.js --bundle --minify --format=iife --global-name=FB --outfile=../../app/src/main/assets/fb.js
npx esbuild qr-entry.js --bundle --minify --format=iife --global-name=QR --outfile=../../app/src/main/assets/qr.js
```

Then put each file's first line (what it is, its license) back.

## Rules

- Never change the app id `app.blackmoor.familyevents`, and sign every version with the same key. Otherwise Android won't update the installed app. The key was changed once, on purpose, on 24 Dec 2026, for 2.13.1. From now on, never change it again.
- Never put the signing key into this repository, which is public. It lives only in the repository's secret `FE_SIGNING_KEY` and with the owner.
- Never write a family member's name, an address or a birth date into it either.
- The calendar's entries never leave the phone. Once linked, only plans, answers, what fits and her work-day dates go to the shared place. The little one's details never do.
- What the app guesses, it says is a guess.
