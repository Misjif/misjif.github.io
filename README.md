# Lexington Family Events for Android

Family events in Lexington, Kentucky, as a real Android app: Lex Fun 4 Kids and the Lexington Public Library's events for children, six weeks ahead, with the forecast, the phone's own calendar (what fits), the school calendar, and an estimate of how busy each event will be. Its Ideas tab adds family-friendly places to go any day, with their hours, seasons and a busy estimate. Every screen lies inside the APK. It asks for the internet and the calendar (read only, after Android's own question), nothing else. It also has the network state and the phone's alarms, which Android grants with the app without asking: the widget's refresh in the background waits for a connection, and the widget's clock opens the Clock app's alarms.

**Get it:** `family-events.apk` under [Releases](https://github.com/Misjif/misjif.github.io/releases) (tag `family-events-v…`).

**Work in progress:** [PLAN.md](PLAN.md) has the plan, its status and how to build, sign and release, for whoever continues.

**3.0** (the whole app, redone) lives in its own folder, [`v3/`](v3), with the rules of its look in [v3/DESIGN.md](v3/DESIGN.md). The rest of this repository is 2.13.2, kept as it was, to go back to: each 3.x release also posts `back-to-2.13.2.apk`, which goes over 3.x without clearing anything. See [PLAN.md](PLAN.md), 3.0.

## What is where

| Path | What it is |
|---|---|
| `v3/` | 3.0: `app/`, `test/`, `tools/` and `web/`, laid out as below, and `DESIGN.md`. `tools/paint/` makes its paintings. Built and tested by `.github/workflows/family-events-3.yml`, results on the branch `family-events-android-3-out` |
| `app/src/main/assets/` | The app's screens. `data.js`: the sources and what the app works out from them (calendar fit, weather risk, crowd estimate, school days, holidays). `ideas.js`: the places of the Ideas tab (hours, seasons, holiday closures, prices, checked December 2026) and their open status, busy estimate and picks for the day. `app.js`: the screens. `icons.js`: icons, the sky's glyphs, the hills. `app.css`: the look. `pair.js`: pairing two phones and the shared place, over `fb.js` (Firebase) and `qr.js` (QR codes). `fe-config.js`: the Firebase project's address, written by the build |
| `app/src/main/java/` | What only the phone can do: fetch the four sites, read the calendar, fill in a new calendar event, share, open links and maps, Back, the screen's edges. `EventsWidget`: the Home screen widget. `RefreshJob`: the widget's refresh in the background, with the app's own page and no screen |
| `app/src/main/res/` | Icon, start picture, theme, and the widget's layouts and pictures (`wi_*` and `ws_*` are made from `icons.js` by `test/vectors.mjs`) |
| `app/src/debug/` | Test build only: may fetch from a stand-in for the sites on the test machine; `WidgetLab` holds the widget at chosen sizes for the test |
| `web/` | Her iPhone app: `build.mjs` makes the Home Screen web app from the assets (with `web.js`, `web.css`, the manifest, icons and `sw.js`); `config.mjs` writes `fe-config.js` from the secret `FE_FIREBASE`; `vendor/` holds what `fb.js` and `qr.js` are made from |
| `test/mock.mjs` | The stand-in sites, with made-up events dated from the day of the test |
| `test/phone.mjs` | Uses the app on an emulated phone with no internet, with real touches |
| `test/standin.sh` | Makes the test phone's stand-in for Waze: an app with no code, under Waze's name for Android, so the test sees what Directions opens |
| `.github/workflows/family-events.yml` | Builds and tests on every push to `family-events-android`. Results go to the branch `family-events-android-out` |
| `tools/sign_pem.py` | Signs an APK (schemes v2 and v3) with the key file, which is never in this repository. On a commit that says `[sign]`, CI signs with it, from the secret `FE_SIGNING_KEY` |
| `dist/` | The signed APK. Each build checks its signature with Android's own tool, checks that it is the same app as the source, installs it on the emulated phone, and posts it under Releases |

## Staying current

- **The app** reads the phone's calendar (Google Calendar included, as the phone keeps it) each time it opens and every 5 minutes while open. It gets new events and weather when they are over 3 hours old or from another day, and always on its refresh button.
- **The widget** (1.11, calm): the time and the temperature now, the day and the weather in one line, and this week's three picks, over a see-through background. A tap on the time opens the alarms, on the weather refreshes, elsewhere opens the app. From about 4 × 5 it adds the day's events, with their filter and stars. See [PLAN.md](PLAN.md), 11.
- **The widget** gets its news from the app. On its own, every 4 hours or so, it refreshes in the background with the app's page and no screen, as Android allows. Every half hour it checks for a new day or a change in the calendar and refreshes when it finds one. Its refresh button always gets new events and weather and reads the calendar again. The refresh waits for a connection.

## Her work days

His calendar holds her shifts. Once he confirms which entries they are (the app suggests a repeating title with a work word, and keeps his answer in its settings on the phone, never in this code), each day with a shift gets a family window: 3:00 to 5:30 PM. Events with an hour inside it (all of it, if shorter) are iffy, in yellow; earlier ones are during her shift and later ones too close to bedtime, in red, and never suggested. His own entries still clash as before. He moves any day's window in the Plan tab (two handles, 10 AM to 8 PM in 15-minute steps), or from Today's Adjust; the app keeps it on the phone by day. `data.js` (`shiftGuess`, `shiftDays`, `fitOf`) works it out; `app.js` draws the Plan tab.

## Book ahead

`data.js` `bookOf` decides what needs a sign-up or tickets: the library's sign-up flag or words like "registration required", "tickets", "sold out", "limited space", and paid shows and holiday events. For library events, the app reads the event's own page (`regOf`) for when sign-up opens and whether it's full; the other site posts neither, so its "book by" dates are estimates with their reasons. The Plan tab lists them, soonest first, with what he booked or skipped kept on the phone.

## Fit for a little one, and how active

The family has a little one, so hikes, races, climbing, skating, sports, workouts and programs only for older children aren't suggested. On Today they wait in a folded "Better when … older" section, each with its reason; Explore and Ideas still list them, marked. It follows the child's birth month kept on the phone (from age 4 the rules relax). `data.js` `babyHard` and `actOf` decide; each Ideas place has its own `act` and, where it applies, `hard`. Every card has a Low / Medium / High activity tag, and each event's and place's page a "How active" box. See [PLAN.md](PLAN.md), checkpoint 7.

## Book ahead by urgency

Plan → Book ahead is in four colored sections: red (book within 2 days), yellow (3–6 days), green (7–20) and blue (21 or more, or it rarely sells out), with full or closed ones last. The color comes from when spots usually run out, not the event's date: the event's own words, its kind, how busy the day looks, library sign-up dates, and what the app has seen sell out before (`data.js` `urgencyOf`, `learnBook`). Within a section, deeper is more urgent. A switch sorts by urgency, by date, or least urgent first. See [PLAN.md](PLAN.md), checkpoint 10.

## Two phones: pairing and her iPhone app

His phone (this app) and her iPhone (the same screens as a Home Screen web app, https://misjif.github.io/family-events/) pair once, in person: About → Pair phones, then Show my code on one and Scan a code on the other. The code holds a long random key; both phones keep it, and only phones that know it can read or write their shared place in their own Firebase project (see the rules in [PLAN.md](PLAN.md), checkpoint 9). His phone hands over the events and what fits the family; her app shows them, with its own weather. Either phone can ask the other about an event (Yes, No or a message, live both ways); Today shows what needs an answer. Notifications come in 2.0.

## Rebuilding the bundles

`fb.js` and `qr.js` are made once, with Node, from the entries in `web/vendor/` (the versions are in each file's first line):

```
cd web/vendor && npm install --no-save esbuild@0.28.2 firebase@13.5.1 jsqr@1.4.0 qrcode-generator@2.0.4
npx esbuild fb-entry.js --bundle --minify --format=iife --global-name=FB --outfile=../../app/src/main/assets/fb.js
npx esbuild qr-entry.js --bundle --minify --format=iife --global-name=QR --outfile=../../app/src/main/assets/qr.js
```

Then put each file's first line (what it is, its license) back.

## Rules

- Never change the app id `app.blackmoor.familyevents`, and sign each version with the same key. Otherwise Android won't update the installed app. The key was changed once, on purpose, on 24 Dec 2026, for 2.13.1 (a fresh install). From now on, never change it again.
- Never put the signing key into this repository. It is public. The key lives only in the repository's secret `FE_SIGNING_KEY` (if set) and with Brian.
- The app fetches from four sites only: lexfun4kids.com, lexpublib.libnet.info, api.open-meteo.com and en.wikipedia.org. Pictures come from those sites and Wikimedia. Once paired, it also talks to their own Firebase project.
- The calendar's entries never leave the phone. Once paired, only each event's fit and her work-day dates go to the shared place.
- The activity level is an estimate from the title, the place and the description.
- The crowd gauge is an estimate. These events publish no attendance numbers, and the app says so where it shows one.
