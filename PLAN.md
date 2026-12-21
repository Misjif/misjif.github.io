# Lexington Family Events: build plan and handoff

The living plan for the work Brian asked for on 21 December 2026. Anyone (another Claude, a person) can pick it up from this branch. **After every release, update the Status table and "Next".**

This repository is public. Never write a family member's name, an address, a birth date or the signing key into it. The app keeps names and personal settings on the phone, in its own storage.

## Status

| Version | Checkpoint | State | APK |
|---|---|---|---|
| 1.2 | 1. Her work days, Back through pages, clock on the widget | Released 21 Dec 2026 (87 of 87 phone checks) | [family-events-v1.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.2) |
| 1.3 | 2. Plan tab: each work day's family window on a two-handle slider | Released 21 Dec 2026 (93 of 93) | [family-events-v1.3](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.3) |
| 1.4 | 3. Book ahead | Released 21 Dec 2026 (all phone checks passed on the second run; the first run's one failure was the test's own widget check) | [family-events-v1.4](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.4) |
| 1.5 | 4–6. You and his son, widget catch-up, This week (shipped together to save build cycles) | Released 21 Dec 2026 (115 of 115; the first run's 6 failures were all in the checks. Fixes found on the way: his son's folds start closed, a Family / son tap holds for that day only, a backing behind the status bar once a page scrolls) | [family-events-v1.5](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.5) |
| 1.6 | 7. Fit for a little one, how active, widget filter | Released 21 Dec 2026 (124 of 124; the first run's 2 failures showed "all ages welcome" letting the test's hike through, fixed in the app) | [family-events-v1.6](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.6) |
| 1.7 | 8. The widget's filters, stars, activity | Released 21 Dec 2026 (128 of 128; the first run showed the closed filter panel staying on top, because a redraw keeps what it doesn't hide; fixed) | [family-events-v1.7](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.7) |

**Next** (Brian, 21 Dec 12:32): the iPhone web app for his wife, full screen with no address bar, its own icon, feeling like a real app, with real push notifications both ways (see 9). It installs like Repair HQ does on her phone (Safari, Add to Home Screen); no Apple membership. Still open: card-free notifications, or Firebase's Blaze plan.

## What Brian asked for, in short

- His wife's shifts are in his Google Calendar (entries like "Name work – Rounder", about 7 AM to 4 PM; the shift can run to 7 PM, but she is often home by 3 to 4:30). **Her work days are not whole-day blocks.** On those days family events are *iffy* (yellow) inside a window, **3:00 to 5:30 PM** by default: their son goes to bed around 6 to 6:30, so later is too late; earlier she is at work. Outside the window: red, never suggested.
- **He moves the window per day** (a slider) in its own area of the app; events move in and out of iffy live, like a filter.
- **Book ahead:** events that need a sign-up or tickets, and by when, tied to her monthly schedule (the schedule arrives a month at a time; past it, "schedule not out yet").
- **A page for him and their son** (under 2): baby and toddler things during her shifts. He is a stay-at-home parent with a freer schedule.
- **The widget** must keep up with every app feature, look like the Claude widget it was copied from, show the time, temperature and forecast, open the phone's alarms from the time, and open the app from everything else.
- **Back swipe** goes to the previous page, never straight out of the app.
- **Weekly picks** (last): a "This week" section always at the top of Today and on the widget, with three picks, each with its own refresh: one family event to book ahead, one outing or day trip for him and their son (any day that week), and one non-event place from Ideas on one of her days off.
- **Fit for a 16-month-old** (21 Dec, after 1.5): a hike isn't a good suggestion with a baby. Rethink what qualifies as family-friendly for a toddler.
- **A physical activity gauge** (21 Dec): how active each event or place is (a hike high, a library storytime low), placed where it helps most.
- **The widget catches up with the Claude widget** (21 Dec): all its filters, stars, and the activity level on rows. Its daily refresh task was turned off at his request.
- **His wife's iPhone, and shared picks** (21 Dec): she picks an event and his phone gets a notification within seconds; he answers yes, no, or with a message; the answer goes back to her; once approved, it is on both Google calendars. And the same the other way. See checkpoint 9.
- **Keep testing lean:** catch errors, but one emulator run per release, and checks only for new parts.

## How it works now

Everything the user sees is in `app/src/main/assets/` (a WebView app; Java only for what only the phone can do).

- `data.js`: the sources, and what the app works out.
  - `shiftGuess` / `shiftTest` / `shiftDays`: her shifts in his calendar. He confirms once which repeating title they are; the title's lead words (e.g. "Name work") are kept in `S.prefs.shift` on the phone.
  - `fitOf(event, cal)` → `open` | `iffy` | `out` (why: `shift` or `bed`) | `clash` | `?`. On a work day, an event needs an hour inside the window (all of it, if shorter) to be iffy; his own entries are then checked inside the window. `WIN = [900, 1050]` (minutes).
  - `regOf(html)`: a library event's own page → when sign-up opens, full, closed (only the part before "Upcoming Events").
  - `bookOf(event, about, reg, today, now)` → `{ how: 'Sign-up' | 'Tickets', state: 'open' | 'soon' | 'full' | 'closed', by: day, opens, risk, why }`.
- `app.js`: the screens.
  - `S.wins`: per-day windows he moved (`{ day: [from, to] }`, stored as `fe1.wins`).
  - `S.book`: booked or skipped event series. `S.reg`: library sign-up pages read (a day old at most).
  - `dayModel(day)` sorts a day into open / iffy / risky / clash / out / trips / coming.
  - `planView`: Book ahead, Days to ask off, Booked, then her work days with `winRow` sliders.
  - `H`, `remember`, `restore`, `back`: the Back history. Today is the start; its tab clears the history.
  - `widgetModel()`: the widget's data (`days[].work`, `wl`, `iffy`, `out`; `tips` incl. `Book ahead` with `o` = event id).
- `ideas.js`: the Ideas places; `scoreOf` / `picks` take the work-day window (no day trips then).
- `java/.../EventsWidget.java`: the RemoteViews widget. The clock (`TextClock`) opens `AlarmClock.ACTION_SHOW_ALARMS` (permission `SET_ALARM`, granted with the app). Narrow sizes put the day in the weather line. Yellow `IFFY` head and rows; red count head.

## The remaining checkpoints

### 3. Book ahead (1.4): released

Library sign-up pages are fetched for events whose text or flag asks for sign-up (`bookDetails`, 10 a run, a day apart). Paid Lex Fun 4 Kids events get their details fetched (14 a run, a week apart). The list skips booked, skipped, out and clashing dates, and a full date gives way to the series' next one. A new month of shifts (`S.prefs.knownTo` moves on) shows a heads-up on Today and Plan. **Days to ask off** = must-book events past her last known shift. The widget's largest size shows the next thing to book.

### 4. You and his son (1.5): released

- A switch at the top of Today: **Family | [son's name] & me**. On her work days, before the family window starts, it opens on the son's side by itself; he can flip it, and the flip holds for that day only.
- Son's side: baby and toddler events (`r.tots`, or library ages "Baby (0-18 months)" / "Toddler (18-36 months)"). Rank the age group he is in now first, from his birth month; mark the other group.
- Fit for the two of them: his own calendar still clashes; her shifts don't matter; **daycare days and hours** (set on the phone; ask Brian for the hours) take those hours out; after 5:30 PM is too close to bedtime.
- Ideas on that side: places with `tots: true`, no day trips on daycare days.
- Setup card the first time (on the phone only): his name, birth month and year, daycare days and hours.
- Widget: on her work days, a "[name] & me" head with those rows before the iffy family rows.

### 5. Widget match-up (1.5): released

- Put the app's widget next to the Claude widget (`family-4`, the published Claude widget) and close the gaps that RemoteViews allows: same colors and sections. Its filters (All, Weekend, Free, Ages 0 to 3), if they fit. Every app feature: work days, iffy and out, Book ahead, son's rows. Time, temperature and forecast at the top.
- Full test sweep, notes, README.
- Not done: the filters (see Next).

### 6. Weekly picks (1.5): released

- A **This week** section, always first on Today and on the widget, with three cards:
  1. **Book ahead:** the top Book ahead item this week (or soonest deadline), on her days off.
  2. **[Son] & me outing:** a day trip or outing for him and their son, on a day that week that isn't a daycare day (Ideas `tots`, or a baby/toddler event).
  3. **Family place:** an Ideas place (not an event) on one of her days off that week, weather-aware.
- Each card has its own refresh button. It shows the next-best candidate, and remembers what he turned down that week (stored by week).

### 7. Fit for a little one, how active, widget filter (1.6): released

- `data.js`: `actOf(r, about)` gives `{ n: 1–3, why }`. The title decides first, then the place, then the event's own words; with no clue, its kind does. `babyHard(r, about)` gives a reason ("a trail hike", "for ages 6 to 11") or "".
  - It is never hard if the event is made for little ones: `r.tots`, its own words (baby, toddler, stroller, under 3…), or every listed age group being babies or toddlers. A list that includes toddlers among older groups doesn't count, and neither does "all ages welcome".
  - It is hard if every library group is older (Children, Tween, Teen, Adult), or for hikes, races, climbing, skating, sledding, biking, paddling, sports, workouts, or ages 4 and up.
- `ideas.js`: each place has `act: [n, why]` and, where hard, `hard: 'why'` (Raven Run, Hisle Farm, Natural Bridge, Sky Zone, Champs, the Ice Center). `scoreOf` / `picks` take `little`.
- `app.js`:
  - `little()` is true unless his birth month says 4 or older. `hardFor(r)` applies it.
  - `dayModel().big` holds the hard events, which are folded on Today as `bigTitle()`. They are left out of `coming`, `bookList`, `kidFit`, the weekly picks and the Ideas picks.
  - `actTag` and `actBox` draw the tag and the gauge. Explore's flag `easy` keeps only Low activity.
- Widget:
  - The chip `filt` sits on the weather line when wide. It cycles `filt.<id>` in prefs (all, free, tots) through `W_FILTER`. `live()` filters rows by `f` / `y`.
  - A folded `big` head opens the app at fold `big` (MainActivity accepts it).

### 8. The widget's filters, stars, activity (1.7): released

- The model gets `up`: the next 3 weeks by date (`live()`), with what fits the family plus anything saved. Each row has `d`, `tw` (day trip) and `wk` (Sat or Sun); every row has `ac` (activity 1–3) and `sv` (saved).
- `EventsWidget`:
  - The chip `filt` sends `W_PICK`, which opens the panel `picker` (12 chips `p0`–`p11`, over the list; This week hides while it is open). A chip sends `W_FILTER` with its index into `FKEY`.
  - Any filter but All lists `up` through `fits()`, with date leaves. `W_DAY` resets the filter to All.
- Stars:
  - The list's template opens `TapActivity` (no screen). A star's fill-in carries `star` and `on`; TapActivity saves it in prefs `stars` and redraws, and everything else it hands on to MainActivity unchanged.
  - The app takes the stars on start and resume (`FamilyAndroid.widgetStars()` → `takeWidgetStars`).
- Row marks: `ract` (wi_walk, tinted by level) and `star` (wi_star / wi_star_on, wide widgets on Android 12 and later). Spoken labels end with ", low activity" and ", saved".

### 9. His wife's iPhone and shared picks (proposed, waiting on Brian)

- **Her iPhone:** a Home Screen web app (free, like Repair HQ on her phone) or a real app through TestFlight, which needs Apple's Developer Program ($99 a year, in his name). For TestFlight: build and sign on GitHub's macOS runners; he creates the certificate and App Store Connect key and puts them in GitHub secrets himself.
- **Sync and notifications:** his Firebase project (the one Repair HQ syncs through), with Google sign-in for the two of them and rules that let only their two accounts in.
  - Sending notifications needs Cloud Functions, which means the Blaze plan with a card (free quotas apply), unless a card-free way is found.
  - Notifications on her phone: web push (iOS 16.4 and later, once the web app is on her Home Screen) or APNs (the real app).
- **Flow:** a pick sends a notification to the other phone. The tap opens the event with Yes, No, or a written message. A yes adds it to his Google Calendar with her as a guest, so it shows on both calendars.
- Nothing personal goes into this public repository: names, emails and keys stay in their accounts and on the phones.

## Build, test, sign, release

Branch `family-events-android`; results land on `family-events-android-out`; releases are tagged `family-events-v<version>`.

1. Bump `versionCode` and `versionName` in `app/build.gradle.kts`, `version` in `res/values/strings.xml`, the version in `test/phone.mjs` and `test/release.mjs`. Write `test/notes.md` (the release notes).
2. `git rm dist/family-events.apk`, commit with **`[build only]`** in the message, push. CI builds the unsigned APK only (no emulator).
3. Get `build/unsigned.apk` from the `family-events-android-out` branch. Then `mkdir -p dist` (the `git rm` removed it) and sign: `python3 tools/sign_pem.py unsigned.apk dist/family-events.apk family-events-signing-key.pem`. The certificate's SHA-256 must be `02:D9:09:68:99:6D:80:31:5F:40:46:98:30:C1:0E:3B:7E:9D:68:2A:AB:86:37:C4:7D:21:31:D2:18:F2:3F:CD`.
4. `python3 test/same.py unsigned.apk dist/family-events.apk` must say "same contents". Commit only `dist/family-events.apk` as "Signed APK x.y" and push. CI checks the signature, runs the phone test (`test/phone.mjs` against `test/mock.mjs`) and the signed APK's own test once, and posts the release if all pass.
5. Check the results: `phone/test.txt` on the out branch must end "0 failed". `gh release view` (GraphQL) is blocked in Claude's workspace; use `gh api repos/Misjif/misjif.github.io/releases/tags/family-events-v<version>`.

Notes:

- **The signing key is never in this repository.** Brian has the file. A new session asks him to attach it. Sign every version with that same key, or Android won't install it over the old one.
- A signed commit whose message says `[tested <commit>]` reuses that commit's passed phone test when the code is the same (`test/phone.sh`).
- Pushes queue, they don't cancel (`cancel-in-progress: false`).
- The widget's tip cards show from about 4 × 6 (560 dp); This week's picks from 4 × 4 (400 dp), or 2 × 4 when narrow. The phone test's widget is 374 × 419 dp: check the cards in what the app hands the widget (`model()`), not on its screen.
- The widget's redraws reuse the views on screen (same layout): a part shown in one drawing stays shown unless the next one hides it. Set each part's visibility on every draw, both ways.
- `git worktree add` needs a commit that exists locally (`git fetch` of one branch may not update `origin/…`): use the commit's hash.
- On her work days, Today opens on his son's side; a check that needs the family view taps `.seg.mode [data-m=family]` first.
- The phone's screen dump writes `&` as `&amp;`; `findAll` in `test/phone.mjs` decodes it.
- On a 4 × 4 widget (374 × 419 dp), This week takes about a third: the day's list shows its head and a row or two, and scrolls. Rows below that (her work day's head) are checked in `model()`.
- A commit that changes only PLAN.md or other notes carries `[skip ci]`, so it starts no build or phone test.
- Never change the app id `app.blackmoor.familyevents`.
