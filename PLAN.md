# Lexington Family Events: build plan and handoff

The living plan for the work the owner asked for on 21 December 2026. Anyone (another Claude, a person) can pick it up from this branch. **After every release, update the Status table and "Next".**

This repository is public. Never write a family member's name, an address, a birth date or the signing key into it. The app keeps names and personal settings on the phone, in its own storage.

## Status

| Version | Checkpoint | State | APK |
|---|---|---|---|
| 1.2 | 1. Her work days, Back through pages, clock on the widget | Released 21 Dec 2026 (87 of 87 phone checks) | [family-events-v1.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.2) |
| 1.3 | 2. Plan tab: each work day's family window on a two-handle slider | Released 21 Dec 2026 (93 of 93) | [family-events-v1.3](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.3) |
| 1.4 | 3. Book ahead | Released 21 Dec 2026 (all phone checks passed on the second run; the first run's one failure was the test's own widget check) | [family-events-v1.4](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.4) |
| 1.5 | 4–6. You and the little one, widget catch-up, This week (shipped together to save build cycles) | Released 21 Dec 2026 (115 of 115; the first run's 6 failures were all in the checks. Fixes found on the way: the little one's folds start closed, a Family / little one tap holds for that day only, a backing behind the status bar once a page scrolls) | [family-events-v1.5](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.5) |
| 1.6 | 7. Fit for a little one, how active, widget filter | Released 21 Dec 2026 (124 of 124; the first run's 2 failures showed "all ages welcome" letting the test's hike through, fixed in the app) | [family-events-v1.6](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.6) |
| 1.7 | 8. The widget's filters, stars, activity | Released 21 Dec 2026 (128 of 128; the first run showed the closed filter panel staying on top, because a redraw keeps what it doesn't hide; fixed) | [family-events-v1.7](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.7) |
| 1.8 | 9, step 1. Pair phones (a QR code, the same in both apps), her iPhone web app | Released 21 Dec 2026 (129 of 129). Her web app is live at https://misjif.github.io/family-events/. Built before the `FE_FIREBASE` secret was in, so pairing says it turns on with the next setup step: once it's in, rebuild as 1.8.1 (same code) | [family-events-v1.8](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.8) |
| 1.9 | 9, step 2. Ask each other about an event: Yes, No or a message, live both ways | Released 21 Dec 2026 (129 of 129; her web app updated). Pairing still waits for the `FE_FIREBASE` secret | [family-events-v1.9](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.9) |
| 1.10 | 10. Book ahead by urgency: red, yellow, green, blue by when spots run out, learned sell-outs, sort | Released 21 Dec 2026 (134 of 134; her web app updated). After it: "Santa Breakfast" now matches the meals-with-Santa rule (its reason said "Visits with characters"); ships with the next build | [family-events-v1.10](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.10) |
| 1.11 | 11. A calmer widget: the time, the weather now and the three picks; see-through background | Released 21 Dec 2026 (134 of 134; the test's screenshots `14c-widget-4x3`, `14-widget-large-and-wide`, `16-widget-small-and-tall` show each size) | [family-events-v1.11](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.11) |
| 1.11.1 | 11. The weather opens Pixel Weather; the temperature now refreshes itself | Released 21 Dec 2026 (136 of 136; the test phone has no Pixel Weather, so its tap opened the Google app's weather search, the fallback) | [family-events-v1.11.1](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.11.1) |
| 1.12 | 12. Weekly check-in, rest weekends (Keep it empty), Plan my Saturday, nudges | Released 21 Dec 2026 (152 of 152; her web app updated). On the test phone a Thursday-style nudge came, and its "Keep it empty" marked the rest weekend with the app closed | [family-events-v1.12](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.12) |
| 1.13 | 13. Outing day: the outing card and screen (pack, get ready, go, there, after), leave by, the widget's day line, rain switch, ratings | Released 21 Dec 2026 (157 of 157; her web app updated). On the test phone the widget's day line read "Leave in 1 h 30 min" and its tap opened the outing. The first build stopped on a Java name clash (`out` was taken in `draw`); renamed `trip` | [family-events-v1.13](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.13) |
| 1.14 | 14. I've got this: an owner on each plan, plans shared one node each, her app's Plans card with progress, small wins | Released 21 Dec 2026 (159 of 159; her web app updated). Paired, her app sees the plan, takes it, and his phone shows it's hers (local check: the test phone can't pair until the `FE_FIREBASE` secret is in) | [family-events-v1.14](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.14) |
| 1.15 | 15. Guided tour: floating tips on each screen, on by default; Skip these, Turn off tips, the round "?", About's switch and Play the tour again | Released 21 Dec 2026 (169 of 169; her web app updated). On the test phone the tour started by itself on the first start, and Play the tour again, Next, Back, Android's Back, the round "?" and Skip these all worked. The first run (165 of 167) found Android's Back leaving the app with a tip up on Today, since the page hadn't told Android to send Back to it; fixed in `deep()` | [family-events-v1.15](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.15) |
| 1.16 | 16. Her days off nudge (widget and Today), the widget's date opens Nori, committed plans go into his calendar | Released 21 Dec 2026 (180 of 180; her web app updated). On the test phone a plan went into the phone's calendar and came out again with Not going; the widget showed the nudge beside the picks and was blank again after Keep them all free; the date opened Google Calendar (no Nori on the test phone) | [family-events-v1.16](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.16) |
| 1.17 | 17. How was it? only once he has left (location during a planned outing), 1 to 10 and three questions, what they teach the picks | Released 22 Dec 2026 (187 of 187; her web app updated). On the test phone: seen at the place after the start, nothing asked; then away, a notification and Today's card; the answer kept (given places through the test build's hook, since the test phone has no internet for the geocoder). The first build's lint flagged the last-known-place call (fixed before the test); the first phone run (184 of 187) found leaving before the end kept the outing card up, so Today never asked (fixed: once he has left, the outing is over for him); the second (186 of 187) only an old step's tap landing during a redraw (the step now waits and retries) | [family-events-v1.17](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.17) |
| 1.18 | 18. Polishing and error-checking pass (no new features): fixes found by linting, a sweep of every screen at tricky times and dates, and an audit of the tests themselves | Released 21 Dec 2026 (188 of 188; her web app updated). On the test phone the outing step ran (no skip), the made-up calendar entry was there for the clash checks, and the 2-wide widget showed the time, the weather icon and "40°" whole. Android lint went from 46 warnings to 13 (the rest are expected: API 31 attributes, the WebView's JavaScript, two layout suggestions RemoteViews can't take) | [family-events-v1.18](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.18) |
| 1.19 | 19. Drive-through lights on her work days' evenings (both sides of Today), the public holiday lights no calendar lists, and a search that finds what's typed | Released 21 Dec 2026 (190 of 190; her web app updated). On the test phone "show puppet" (any order) and "pupet" (a slip) found the puppet show, the outing step ran (no skip), and the widget's list showed the lights rows (Light Up Lex beside the stand-in sites' drive). Locally, find-test.mjs 23 of 23 | [family-events-v1.19](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.19) |
| 1.20 | 20. Southern Lights goes to the Campground Entrance (3785 Campground Road) and is left out on Christmas Day | Released 22 Dec 2026 (190 of 190; her web app updated). The first phone run (189 of 190) found the test's own stand-in library answering only blocks that start on today; fixed in `test/mock.mjs` | [family-events-v1.20](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v1.20) |
| 2.0 | 2.0, batch 1: the code in parts, four tabs (Now, Find, Our week, Ideas), three looks, depth, Settings, the Time setting, Learn the app, Plan the week | Released 22 Dec 2026 (199 of 199; her web app updated). The first phone run (198 of 199) found only the test's own Learn the app check reading the ring's number; fixed in the test and rerun on the same APK | [family-events-v2.0](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.0) |
| 2.1 | 2.0, batch 2: the painted sky on Now, Next up, Today at a glance, the low-energy day, the event page as drawn, Share it or Invite them, the outing on one screen, the day-of check, Plan B for weather, How was it notes | Released 22 Dec 2026 (202 of 202, and the release check 8 of 8; her web app updated). The first phone run (184 of 194) found Plan it's menu staying open behind the event page after a choice (fixed: a choice closes it) and checks still reading 2.0's screens; the first release check found a second set of tips waiting after Back closed one, so Back didn't leave the app (fixed: Back rests that screen's tips) | [family-events-v2.1](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.1) |
| 2.2 | 2.0, batch 3: Our week day by day, Decide (two picks around the nap), the morning brief and Leave in 15 minutes, the lock screen countdown (Directions, +10 min), Running late, the moving farm-sky wallpaper, rest and wins, the nap-trip if-thens | Released 22 Dec 2026 (207 of 207, and the release check 8 of 8; her web app updated). The first phone run (206 of 207) failed only its own countdown check, which looked for the title as `android.title=Malibu Jack’s` while dumpsys writes `android.title=String (Malibu Jack’s)`. Its screenshot also showed the countdown's times 5 hours off: Countdown.java and SkyWallpaper.java used the phone's time zone (the test phone runs on UTC). Both now use Lexington's, like the rest of the app. |
| 2.3 | 2.0, batch 4: places in Find's search, the season's picks, Add from a link (the Share menu, the page's event data, two show times with the nap marked), Someday, nap-smart day trips, the map in Find | Released 22 Dec 2026 (221 of 221, release check 8 of 8; her web app updated). The first phone run (220 of 221) failed only its own places check: the explore step had left "pupet" in the search box, so it typed "pupetmuseum". |
| 2.4 | The little one's details sealed on the phone and out of pairing; Settings, The widget (its spots, and what the date, time and weather open); which source stopped working; app icon shortcuts; What the app knows; the sharing app's title for pages that hide theirs | Released 22 Dec 2026 (234 of 234, release check 8 of 8; her web app updated). The first build's phone run failed 2 of 234: its storage check took any "Test" in the settings for his details (an event title has it), and a widget tap on a light show opened the app but not the event (`targetOf` took only `K:` and `L:` ids; now also `G:` and `U:`). |
| 2.5 | Next up, search bar and Pick for me widgets; the painted sky behind the big widget; Nothing planned on every size; the two-minute setup; Our year with photos kept off backups | Released 22 Dec 2026 (240 of 240, release check 8 of 8; her web app updated). Two builds before it failed only the new size check: a 4 × 1 shorter than 80 dp fell back to the narrow compact layout (the size map now starts at 40 high), and a 2 × 1 or 2 × 2 has no room for a bar, so a gold chip by the time holds the nudge there (on two lines when narrow). |
| 2.6 | His own event sources: Settings, Event sources, Add a source (calendar feeds with their repeats, a page's event data, The Events Calendar, Squarespace and Localist feeds), read with every refresh and in the background; one event from two sources shows once, with "Also on"; only kids and family events; which source stopped working | Released 22 Dec 2026 (254 of 254, release check 8 of 8; her web app updated). The first phone run (250 of 252) failed only in the new test code: it opened the event without a Back step, so its third Back left the app; and the background job doesn't refresh events under 3 hours old, so the test now ages them first. | [family-events-v2.6](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.6) |
| 2.7 | Polishing and error pass (no new features; 22 Dec 15:47): drive-through light shows, his sources on a time budget, the kids default in Add a source, the widget's sky shade, whole-word short titles, the deals page, her app's words before pairing, the offline note, 1.x leftovers removed, tests that check for real | Released 22 Dec 2026 (264 of 264, release check 8 of 8; her web app updated). See "2.7: polishing and error pass" below | [family-events-v2.7](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.7) |
| 2.7.1 | Fixes after 2.7 (22 Dec 18:12 and 19:02): the line across the painted sky on rainy and overcast days, quick taps on days fading from the wrong sky, and with big text the leave line on Now's card and the widget's day line; the big-text step now looks for words out of their box, and a check keeps the clouds' own place and size | Released 22 Dec 2026 (271 of 271, release check 8 of 8; her web app updated). See "Found after 2.7" | [family-events-v2.7.1](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.7.1) |
| 2.7.2 | The "?" at the top of every screen (22 Dec 19:54: "at the top of each screen, as a static tutorial/tips enabler ... could click it off at any point ... lowkey but noticable ... the tutorial on first use/install should point that feature out as the very first tip"): always there, tips on or off; plays that screen's tips; stays lit over the shade so a second tap stops them; the first tip on a new install points at it. With big text on a narrow phone, Now's date takes the short month and the leave line goes under the countdown; the words-out-of-their-box check now measures the words themselves | Released 22 Dec 2026 (280 of 280, release check 8 of 8; her web app updated) | [family-events-v2.7.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.7.2) |
| 2.8 | Your plans, and a sky that moves (22 Dec 20:49): a list of every plan from today on, by month, from Our week and Now (open its page, make a maybe a yes, Get ready, Not going with a second tap); the real sun and moon for Lexington, moving with the clock, the moon in its phase and turned toward the sun; two layers of cloud at their own speeds; the lock screen wallpaper the same | Released 22 Dec 2026 (294 of 294, release check 8 of 8; her web app updated). The first run had 3 failures, all in the test: the cloud check still looked for one layer, and once a tap on Settings opened nothing (not seen again; that tap now tries twice and logs what the first met) | [family-events-v2.8](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.8) |
| 2.9 | One build for every detail page (22 Dec 21:10): Entry and Directions side by side under every title (Entry opens the page to book, the organizer's own when the listing gives it, or says there's nothing to book); Did you get tickets? after the booking page, and Plan it adds the booking step; Good to know in kinds (a timeline, tiles, rules); places built like events (Weather and Where always, Hours, Plan it and Invite at the bottom); passes sold online count as booking; the moon and sun stay below the status bar | Released 23 Dec 2026 (327 of 327, release check 8 of 8; her web app updated). Before release, a 360-wide big-text look found a place's Directions tile pushed past the screen's edge; fixed, and the big-text step now checks that nothing sticks out past the edge | [family-events-v2.9](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.9) |
| 2.10 | Every page in the same few questions (22 Dec 22:59): the answers first (six tiles: does it fit, or is it open; when to leave; ages; how busy; how active; the weather; each a tap to its part), then the same four parts on every event and place (When, Where, What to expect, About), each part's heading its answer, the why folded away (kept open or shut), Your plan as its own part once planned, and each fact said once | Released 23 Dec 2026 (333 of 333, release check 8 of 8; her web app updated). The first phone run (308 of 323) found two new class names already in use: `.wrow` (Our week's work-day rows) and `.fold` (the day folds), so Our week's sliders broke; renamed `dwrow` and `dfold`. The next run's one failure was the test's: Find shows 160 cards at most, and after midnight there were more than 160 free events, so the check now counts the list itself | [family-events-v2.10](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.10) |
| 2.11 | Plans, easier (23 Dec 06:46, 07:13, 07:15): Plans is a tab of its own (beside Our week); Not going from a planned page's bar (its arrow: off the plans and off his calendar, and it says so); On your calendar opens the entry's day until the entry has reached Google (Google Calendar said "The requested event was not found"), the app asks for the upload right away, and an entry deleted in the calendar goes back in with a tap; the widget keeps the date and its Nori tap beside an outing | Released 23 Dec 2026 (340 of 340, release check 8 of 8; her web app updated). On the way: a test that read which app was on top stopped a whole step when one look came back empty (now looked at twice, never stopping), the test's Free check counted cards that stop at 160, the old check for four tabs, and a race where the first-time tour could start a moment before the "?" was put back after a redraw (the tour now places the "?" first) | [family-events-v2.11](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.11) |
| 2.12 | Tickets and booking with each plan (sealed on his phone; the box on every plan; the viewer at full brightness), the steps past leaving (parked, then in, the tickets coming up), parking from OpenStreetMap and downtown's meters, Your apps (directions in Waze and the rest), the widget's email under a cover, two quick taps to swap a pick, calendar adds and removals sent to Google at once (23 Dec 08:29, 08:52) | Released 23 Dec 2026 (370 of 370 with 1 skipped: the test phone wouldn't hand a shared picture to the app, so that path is for his phone; release check 8 of 8; her web app updated). The first two phone runs found the two quick taps arriving too late (see 2.12), covered emails still readable by TalkBack, the test's own typing, and the new permission missing from the checks | [family-events-v2.12](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.12) |
| 2.12.1 | The widget's email, fixed (23 Dec 12:22 and 12:47): its switch also on The widget page and the email app's page; the swipe cover as a list of two pages each exactly the list's height, the list sized from the widget's own size inside the box (2.12's cover was 14 dp taller than its box, so it slid; a first try with a stack of cards showed the emails' card peeking out behind the cover); which emails show, said in Settings; each email's own link from its alert after the app was closed | Released 23 Dec 2026 (378 of 378 with 1 skipped; release check 8 of 8; the swipe checked at 4 × 2 and 4 × 3: inside the box, a whole page each way, nothing of the emails there while covered) | [family-events-v2.12.1](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.12.1) |
| 2.12.2 | The Today scene left clear, and the widget's email cover on its own (23 Dec 14:32): the weather under the date, the high and low under the temperature, how it feels, the rain chance and sunset in one quiet line (four chips covered the painted house); the email cover there with no email too (2.12.1 drew it only over emails: no swipe, no tap, no eye), clear like the widget's background | Released 23 Dec 2026 (393 of 393 with 1 skipped; release check 8 of 8; the cover opened and closed twice each way with no email; the Today hero checked locally from 320 to 533 px wide, nothing on the house) | [family-events-v2.12.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.12.2) |
| 2.12.3 | The widget's email, checked step by step (23 Dec 15:44: emails never showed): Settings, The widget's email, Check it (listening and since when, alerts from any app since, his email app's alerts now and the last ones' shapes and fates, kept, saving, a test email end to end); Android asked to listen again when the app opens; more alert shapes; kept in memory if saving fails; StrongBox fallback | Released 23 Dec 2026 (400 of 400 with 1 skipped; release check 8 of 8; on the test phone: the check read listening, alerts seen and kept, saving works; a long-text alert kept; the test email reached the widget and came off; the listener stopped with `requestUnbind` and started again with Restart) | [family-events-v2.12.3](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.12.3) |
| 2.13 | Sign in with Google for the widget's email (Gmail's headers only, from Gmail itself; every 15 minutes, on open and on a Gmail alert; sign out takes it back), tours from Google Maps routes (the whole route in one tap in Google Maps, stop by stop in Waze), and Add from a link with the link in a box, read when asked, saying why a page won't open (23 Dec 20:02 to 20:20) | Released 23 Dec 2026 (419 of 419 with 1 skipped; release check 8 of 8; her web app updated). On the test phone Google's real sign-in sheet opened (no account there, so its add-account screen, then Back: "Sign-in was cancelled"); made-up Gmail replies reached the widget with Notification access off; a route's short link became 4 stops; directions opened Google Maps. Sign-in on his phone works once the one-time Google registration below is done | [family-events-v2.13](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.13) |
| 2.13.1 | Two wrong facts and seven bugs (24 Dec 14:44): the library's holidays, downtown's meters; false alarms on the morning's check, Get tickets after it, tours picked in Decide, invitations in Plans, plans with no set time, the countdown's Directions in Waze, reminders after the phone restarts. A new signing key, so it goes on as a fresh install | Released 24 Dec 2026 (448 of 448 with 1 skipped; release check 8 of 8; her web app updated), the first signed on GitHub (`[sign]`). On the test phone the reminders were back 51 seconds after a real restart began, with the app not opened, and the countdown's Directions opened the stand-in for Waze with Waze's own address. The first phone run (435 of 438) failed only in the test's own look for that button in the open shade (see Tests under 2.13.1), and the shade it left open tripped the next step | [family-events-v2.13.1](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.13.1) |
| 2.13.2 | Ten bugs in how it looks, found by photographing every screen and every kind of event in all three looks (24 Dec 18:32; "Yes fix the bugs", 19:49): when to book in Light and Phone colors, the first card under the sky, the words on snow, sunrise and sunset, the nap's times in setup, the row of days, Find's season chips and its line of more, the icon on a pick, a calendar file's apostrophe, "I've got this" and the plus in getting ready | Released 24 Dec 2026 (442 of 442; release check 8 of 8; her web app updated). The tickets step (18 checks) was skipped on the test phone: it needs a pretend outing later the same day, and it was past 9:30 PM. It passed here on the stand-in phone with the same code, and nothing it covers changed. Each of the 13 new checks fails on 2.13.1's code | [family-events-v2.13.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v2.13.2) |
| 3.0 | The whole app, redone, in its own folder `v3/` (25 Dec 14:41), with the way back to 2.13.2 posted beside it. See "3.0: the whole app, redone" below | Released 25 Dec 2026 (509 of 509 with 1 skipped: the test phone wouldn’t hand a shared picture to the app; release check 18 of 18, with 2.13.2 as it was posted, 3.0 over it and the way back over that; her web app left on 2.13.2 until he says). The signed run before it (498 of 499) failed only in the test: the page had already noticed the calendar entry he deletes there and offered "Put it back" before the test looked for "On your calendar". The same evening, turning the phone on its side cut the paintings short, and a long calendar name in "It clashes with ..." ran off the page: both fixed, with a step of their own | [family-events-v3.0](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.0) |
| 3.1 | The options menu (25 Dec 20:48: "it's gotten a bit populated with options … it needs to be less confusing"; 26 Dec 12:02: "let's get back to version 3.0 prep"): one screen with the family on the hill, a page for each of them, five rows that say how they're set, what needs him on top with its fix, a switch for every notification with a pause and quiet hours, Find a setting, holding something to change it, one day's own nap, Not for us, how far, ages and activity. See "3.1: the options menu" below | Released 26 Dec 2026 (597 of 597 with 1 skipped: the test phone wouldn’t hand a shared picture to the app; release check 18 of 18, with 2.13.2 as it was posted, 3.1 over it and the way back over that; her web app left on 2.13.2 until he says) | [family-events-v3.1](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.1) |
| 3.2 | The widget, three ways (25 Dec 20:48: "don't omit functionality, keep the email integration and privacy shutter, also keep the other shortcuts"; 26 Dec 17:51: "Yes go ahead, give the options a widget choice"): the hill, the line and the dial, his pick for each widget; the emails behind a drawn shutter, with light when something new has come; the next alarm; directions in a tap; its page in Settings shows the real widget | Released 26 Dec 2026 (646 checks on the test phone, and 18 on the signed file) | [family-events-v3.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.2) |
| 3.6 | 3.3 to 3.6 in one update from 3.2 (27 Dec: "fix the bugs you found, and also all the other problems … up to 3.5 or 3.6 … then we can do some error checking/testing/polishing"; 27 Dec: parking, his own spots, his own leave time). Fixes: 3.2's bugs and the reviews' problems (backup off, exact alarms for leaving, the summer hour on added events, Decide's buttons under each pick, the event page's bar that hid the end of the page, and more; see v3/plan/README.md). New: the email cover's five looks (Frost, Plain, Curtain, Night, Slats), the cover and the five buttons as small widgets, your day on the lock screen's fence, Leave at in the icon's menu, two columns on its side, a clock with your day on the counter, invitations that look like one, calendar entries that say when to leave, links that open the app, calendars near you to try, What's new and Learn the app as a line with How do I, leave at another time (the car on the morning's line; the time he sets stays his), parking baked into every plan (10-parking.md) and his own spots. The original icon kept; no opening animation yet (his call) | Released 27 Dec 2026, 7:41 PM (658 of 658 with 1 skipped, in 37 minutes of the phone test; release check 18 of 18). The test was brought in step first (450 of 450 on the stand-in phone), and one bug found on the way: a plan made within 3 hours of leaving never got its lot, so Directions skipped it | [family-events-v3.6](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.6) |
| 3.7 | Free and Paid parking with the most he'll pay, and a Cost/benefit card only when it matters (27 Dec: "the best/nearest/safest Free … and Paid parking suggestion … price points … a cost/benefit/analysis between two chosen spots … only pops up when it's relevant"); Going · Maybe · Not going on every plan, one tap with Undo, kept in Changed your mind? until its day (27 Dec: "a much better more fluid and less confusing way of cancelling an event"); the trip back to 2.13.2 ends (his choice: to go back, uninstall and install 2.13.2's own release); the countdown's 24-hour times as 00:21; the phone test steady at any hour (quiet hours, midnight, the day of the week) | Released 28 Dec 2026, 2:12 AM (637 of 637 with 2 skipped). Four runs first: the test failed at night for reasons of the clock, not the app, and found the countdown's 0:21 | [family-events-v3.7](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.7) |
| 3.8 | Plan a day, any day he picks, with only what really works that day (28 Dec: "Change Plan my Saturday to be able to be any day of the week … so no ineligible events show up on the set day"); How it started, the safety net after his report that 3.6 wouldn't start: each start step on its own, the app always opens, About says what happened with Copy for Claude, a watchdog with Start again at 40 s, and the widget's refresh gives way while the app starts. The phone test: a pinned clock (a Thursday, 9:30 AM), [retest <sha>] for failed steps only, the restart only when its code changed, fewer widget pictures | Released 28 Dec 2026, 7:36 AM (654 of 654 with 2 skipped). Its first run found Start again waiting behind a busy page; fixed | [family-events-v3.8](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.8) |
| 3.9 | 3.8.1's start fix and the colors and type from the review, in one update (28 Dec: "Don't post 3.8.1 just 3.9 if it has all the same fixes"). The fix, from his How it started (28 Dec, 7:56 AM: "failed: paint: TypeError: Cannot read properties of null (reading '0') at distM"): parking for a place on the hand-checked list whose point wasn't known yet measured from nowhere and threw, which stopped every paint since 3.6; such a lot now shows with the walk not known, and nothing in parking can stop a screen. The look (28 Dec: "make the color changes and underline changes as advised by the experts … Also consider bold and italicized"): one meaning per color (coral needs you, mint good news, tan her shift), deeper colors in Light, underlines only on what can be tapped, sized in em and dotted for why, faded words in lighter ink instead of see-through, one bold phrase and no italics or capitals for emphasis; the rules and their sources in v3/plan/11-color-and-type.md. The results step's git calls now end instead of hanging | Released 28 Dec 2026, 9:59 AM (655 of 655 with 2 skipped; the phone test took 37 minutes, 3.8's 39.5). The new phone-test step and the tools/park check both fail on 3.8's code with his exact error. 3.8.1 was never posted: its run hung an hour in the results step, and he chose 3.9 | [family-events-v3.9](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.9) |
| 3.10 | A polish of the whole app (28 Dec: "do a UI polishing pass, look at for excess wording, look for missing conveniences, look at text format as well as how UI elements are organized"), and Home's picks ("it only ever shows two ... surely there are more available"): up to eight, a mix that takes turns; it had stopped at two because one of each kind was allowed and six library branches in a row used up its nine tries. The farm stands above the curved line on every page with the sky, the line itself unchanged; the widget's high and low beside the temperature, off the house; the widget's email strip without its box and Open button, the whole strip opening it, its words at 37% of the way across, all five covers kept; parking, Ideas and plans say each thing once, and Cost/benefit shows only what differs; pull down for the newest; Start over in Find. Fixed: a lower-case month under Near, the When to leave panel's spacing, Bold text pushing the widget's dates into the names | Released 28 Dec 2026, 2:52 PM (671 of 671 with 2 skipped; its first run found "quiet" still on nearly every row of Ideas) | [family-events-v3.10](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.10) |
| 3.11 | Her work days and days off, and Our month (29 Dec: her work days "to be more apparent, and not something I have to discover alone, through text"; "the ability to see up to 4 weeks out"; and of three ways it was drawn, "perhaps the different styles ... can all be included somehow? I like it all"). Our week keeps its layout: every day's second line opens with her, in one spot (`herDay`), where a day kept free used to hide her shift; days off share a lit panel and have a white house on the hill; the sentence at the top names them. Our month (`month.js`) is the other side of the same tab, by a button with its name on it: a calendar, a hill for each week, or only her days off, opening the way it was left; a day tapped opens right there. A day is off only when her schedule says so (`dayOff`); after her last shift it's "not out yet". Her days off page and the list of all her work days moved into it | Released 29 Dec 2026, 5:20 PM (728 of 728 with 2 skipped) | [family-events-v3.11](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.11) |
| 3.12 | Home, four ways, and one bar of three (29 Dec: "Go with your pick, and implement the other three you drew as well"; "The stuff under "everything else" can go away, just make sure their functionality ... still is inside the app"; "The "plan a day" and "keep today empty" can stay, just make them better and not shoved at the bottom"). `homes.js`: the week on one hill with a day opened under it (the default), Tidy, One screen, Boxes, picked in Settings, Look; Plan a day, Low energy and Empty today in one bar right under Plan it; her shift first on every day, kept free or not; the same pick at the top and in the week; Later in order; Kids eat free in Find, on its day. | Released 29 Dec 2026, 8:50 PM (760 passed, 0 failed, 2 skipped) | [family-events-v3.12](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.12) |
| 3.13 | A low-energy day that is a shorter day, an empty day that looks empty, and a better Plan a day (29 Dec: "improve on it and what it does ... The functionality behind it should be improved upon big time"; "Sounds good, pull the trigger on all of it"). `low.js`: Home turns into the day until help comes, with One easy outing, Stay in or Bare minimum, about 25 ideas for home by age that say what the grown-up does, a plan kept or moved with one tap, and a text ready for the phone's own share screen; two other ways (one idea at a time, a countdown) in Settings, Look. Easy means close, sitting down, not busy and nothing to book (`easyGo`). Reminders rest on a low or an empty day (`quietDay`). Plan a day has the week's hill on top and Change one thing (`WANTS`). | Released 29 Dec 2026, 10:04 PM (804 passed, 0 failed, 2 skipped) | [family-events-v3.13](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.13) |
| 3.14 | Four repairs from the polish review of 29 Dec (31 Dec: "Ok sounds great go ahead"): What's new has its words again (3.13's rows had none, so the page was blank), the big map's close button and place card are over the map (`#fmap` keeps its own layers), one count for the week on every page (`thingsIn` counts each thing once), and a place closed that day leads with its next open day (`nextGood`, `placeBar`) instead of Invite. | Released 31 Dec 2026, 1:31 PM (813 passed, 0 failed, 2 skipped; one check that looked before a slow first start had drawn was rerun) | [family-events-v3.14](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.14) |
| 3.15 | Any plan, any day, any time (31 Dec: "add any plan I want to any day at any time I want"; "I want to be able to adjust times on the fly!"). `when.js`: one sheet, opened from any plan's time, from Another time beside Plan it, and from Add a plan on every day. Drag either end, 15 minutes at a time, type it, or pick a day; it says when to leave, when you're home and what's in the way, and never stops him. His own plans are `src: 'invite'` with `me: 1` (`home: 1` at home); an event or a place at his own time has `tm: 1`. Undo after every plan and swap (`planPut`, `swapUndo`). It replaced the old invitation panel. | Built 31 Dec 2026, out inside 3.16 | [family-events-v3.15](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.15) |
| 3.16 | His calendar heard at once, and the first inspection of the basics (31 Dec: "if I remove an event from my calendar it doesn't refresh in the app, even when I hit the refresh button"; "cancelled events don't go away immediately"): `CalWrite.look` and `calFollow` (a plan's entry he deletes is Not going, one he moves moves the plan, both with Undo), a ContentObserver while the app is open and a content job (`RefreshJob` 4) while it's closed, refresh reads the calendar first and asks Google for its newest, the widget's refresh is expedited, what's called off isn't picked for that day again (`offThat`), Not going folds away on Plans, cancelled listings leave the lists, Undo gives back exactly what was there (`PLWAS`). `test/live.mjs` ([live]) reads the real sites. Booking and tickets are one stop (`tixStopOf`), the camera takes a paper ticket, Google Wallet honestly. Tickets you can rely on (31 Dec: "the whole save my ticket feature kinda sucks … It needs some MAJOR TLC, so look up how experts advise to make it reliable and actually work then do it"). `tickets.js`, `tixscan.js`, `Sealed.java`: only a key goes through the security chip, never a picture; several at once, with progress; a shared one kept before any question; its QR code found and shown alone, large; two fingers for the rest; one page for all of them; Remove with Undo; every failure says why. | Released 31 Dec 2026, 9:24 PM (commit 72812a2, checked again at acd5cd2) | [family-events-v3.16](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.16) |

**Next:** from the polish review of 29 Dec (his private list), not asked for yet: one page to plan a day instead of four, one page for a planned outing instead of two, clearer names for Find and Ideas. And the options menu, if the owner wants it: a comparison made on 28 Dec suggests keeping the hill, a sixth row, and no page over 15 options (not agreed to yet). Before that: 3.9 opened and ran fine on his phone (he said so on 28 Dec; the cause of 3.6 to 3.8 not starting was found by How it started: parking measured from a place with no point). Done since: the color and underline review, applied in 3.9; and why `[retest <commit>]` ran the whole test on its first use (8dd7966): `test/phone.sh` runs from `v3/`, so `git ls-tree` looked for `v3/runs/` on the results branch; fixed with `--full-tree`, not yet used on GitHub. Next, if he wants them: the test on three emulators at once (about 15 minutes a run instead of 37), and a look at the checks that lean on the date. Everything still to do, in one list: `v3/plan/README.md`, "What's left". Still his: the parking picks and the walk with the little one, her iPhone app, Gmail's registration, the Firebase setup.

## 2.0: the build

Asked for on 22 Dec 2026: 07:13 "Do the Southern lights fix, incorporate all the ideas and do the moving lock screen wallpaper"; 07:15 "move forward with the entire 2.0 push, don't do a release for every single feature … releases after like 5-10 changes (basically in batches)".

**How it ships.** In batches of 5 to 10 changes. Each batch is a release: build, sign, one phone test, her web app updated. Internal builds in between are fine when they catch bugs early, but no release per feature. Nothing from 1.x stops working along the way, and every batch adds its tour tips in both apps.

**Where the list comes from.** The canvas "Family Events 2.0 think tank" (the owner's claude.ai artifact, board "Yes for 2.0: the build list"), with his answers of 22 Dec:
- All twelve drawn ideas are in.
- Ideas stays its own tab, so there are four tabs: Now · Find · Our week · Ideas. The canvas drew three.
- The painted look (from his Gemini picture) goes app-wide.
- The moving lock screen wallpaper is in.

**Defaults for what was still open** (each one has a Settings switch):
- **Pencil it in** is off until he turns it on, because it could feel pushy. When it's on, Thursday's open weekend gets the top pick penciled in, says why, and undoes with one tap. Pencil it in is also one of Plan it's choices.
- **The morning brief** comes at 8 AM, when quiet hours end. Quiet hours stay 9 PM to 8 AM, as in 1.x.
- **An ask he opens but doesn't answer:** its pop-up comes back the next time the app opens, until it's answered.
- **The steps** go in order.

**The eight rules for every screen** (from the proposal):
1. One screen, one job, one big button. It's the only yellow on the screen.
2. Show time, don't state it: "Leave in 25 min" and a shrinking ring.
3. Two good options beat twenty. The full list is a tap away.
4. The app remembers, so you don't have to: every plan has its if-then steps.
5. Quiet by default: one morning brief, and only time-critical things (leave now) interrupt.
6. Same thing, same place: tabs never move, and a status always has the same color and the same word.
7. Kind words, no guilt: no streaks to lose, and a weekend kept free is a win.
8. Always say why.

| Version | Batch | State |
|---|---|---|
| 2.0 | 1. Foundation: the new look, four tabs, Settings | Released 22 Dec |
| 2.1 | 2. Now and plans | Released 22 Dec |
| 2.2 | 3. Our week, the lock screen, the wallpaper, the brief | Released 22 Dec |
| 2.3 | 4. Find and Ideas, events from links | Released 22 Dec |
| 2.4 | The little one's details sealed (22 Dec 10:15), and batch 6's first part: the widget page and its taps (items 10, 11), which source stopped working (9), the app icon shortcuts (5), What the app knows (7) | Released 22 Dec |
| 2.5 | Batch 6's second part: the extra widgets (1), the nudge on every size (2), the painted sky behind them (3), the two-minute setup (4), Our year (6), the smarter tour (8) | Released 22 Dec. Next up, the search bar and Pick for me widgets (`SmallWidgets.java`; the test's `WidgetLab` takes `next:`, `search:` and `pick:` sizes), the striped Nothing planned bar on every size (`w_offbar`), the painted sky behind the big widget (`EventsWidget.sky`, Settings switch `wsky`), the two-minute setup (`setupView`), Our year (`year.js`; photos in `Photos.java`, never backed up), tips for each |
| 2.6 | 7. His own event sources | Released 22 Dec. See "Built (2.6)" under batch 7 |
| 2.7 | A polishing and error pass (22 Dec 15:47: "Hold off on that, do a full polishing and error pass now") | Released 22 Dec |
| later | 5. Together: it needs the Firebase setup first (section 9); after the Gemini art phase (22 Dec 15:47) | |

### Batch 1 (2.0): foundation
1. The code split into parts, so each screen can change on its own (see "Files in 2.0").
2. Four tabs that never move: Now, Find, Our week, Ideas.
   - Today becomes Now; Explore becomes Find.
   - Plan, Saved and Book ahead go into Our week; the weekly check-in becomes Plan the week, inside Our week.
   - About becomes Settings.
3. Three looks in Settings: Dark (the default), Light, and Phone colors. Phone colors uses his wallpaper's colors on Android 12 and later; on her iPhone it's a warm default.
4. Depth in every look: layered tones, soft gradients and shading, glass cards. Yellow only for the one main button on a screen.
5. Settings, with these parts:
   - Look and Time;
   - Lock screen clock (a pointer to the phone's own setting);
   - the switches;
   - Learn the app;
   - Help and family (her shifts, the little one, daycare);
   - Your data.
6. The Time setting: like the phone (the default), 12-hour or 24-hour. It's used everywhere the app shows a time: both apps, the widget and notifications.
7. The new tour's base:
   - tips tied to features, each shown when its feature first matters;
   - Learn the app in Settings, with progress for each part, Resume and Start over;
   - tips-when-new, on or off.
8. Her app from the same code: same screens and tour. Only the words flip ("Ask" with his name, "your shift").

### Batch 2 (2.1): Now and plans
1. **The painted sky at the top of Now.**
   - Paintings for sunrise, day, sunset and night, in clear, cloudy, rain and snow, picked by the clock and the weather and faded into each other.
   - On top: slow drifting clouds, rain, snow, twinkling stars, and the moon crossing at night. All motion stops when the phone asks for less.
   - The temperature, feels like, high and low, rain chance and sunset stay.
2. **Next up:** the live leave-by countdown, and Plan it (its arrow offers calendar only, pencil in, or ask her). Also Ask her and Another idea.
3. **Today at a glance:** her shift, nap, plans and bedtime, with now marked.
   - Low-energy day (idea 4): one switch, only short, close, from-the-car or at-home ideas. It turns off by itself that night.
4. **The event page as drawn:** the answer first, then the facts, then the details. Plan it and Add to calendar merge.
5. **Share and invite on every event and place:** Share it or Invite them.
   - Each sends a plain text, a calendar file, and a details page that needs no app.
   - The details page lives on the GitHub Pages site. The event rides inside the link after the #, so nothing is stored and GitHub never sees it.
6. **Outing:** the ring timer, if-then steps, "Running late" (moves it all) and We're leaving.
7. **Day-of check (idea 1):** the morning of a plan, the app reads the event's page again and flags what changed: closed, sold out, a different entrance.
8. **Plan B for weather (idea 2):** when rain or cold threatens an outdoor plan, indoor swaps at the same time.
9. **How was it, your own notes (idea 6):** a rating, quick taps (stroller, changing table, parking) and a note, shown first next time.

### Batch 3 (2.2): Our week, the lock screen, the wallpaper, the brief
1. **Our week on one screen:** her shifts, daycare, plans, and open times with two ideas each. Saved and Book ahead are inside it.
2. **Plan the week:** the 5-minute check-in, one step at a time, with no streaks.
3. **Decide:** two good options with the why, Pick for me, Ask her, Pencil it in.
4. **Rest on purpose** counts as a plan (as in 1.12) and shows as a win.
5. **Move it, not cancel (idea 3):** one tap moves a plan to another good night of its run, and tells her.
6. **Traditions (idea 7):** a favorite comes back the next year with its rating, before it opens.
7. **The lock screen countdown:** a live countdown with steps (Android 16 Live Updates; older phones get a normal notification).
8. **The moving lock screen wallpaper:** the painted farm sky as a live wallpaper, with the same time, weather and moving parts as Now. It runs slow and light on the battery, and Settings has "Set as wallpaper".
9. **One morning brief a day** (8 AM by default): the day's plan, the weather and what needs him. The 1.x nudges fold into it, and only leave-by interrupts.

### Batch 4 (2.3): Find and Ideas
1. **One search for events and places**, with days ("christmas eve") and plain words: 1.19's search, now over places too.
2. **Map and list.** A Map button in Find shows the same results as pins, one pin per place with what is on there (his phone; her app keeps the list). The map is Leaflet (vendor/, BSD license, loaded the first time the map opens) over OpenStreetMap's tiles, under its tile policy: the phone fetches them through `Sites.tile` as the app (its own User-Agent, no Referer), 2 at a time, only what shows, and keeps each a week or longer (`cache/tiles`, trimmed past 40 MB). The © OpenStreetMap contributors credit stays on the map. Addresses become points once, through the phone's Geocoder (`A.geocode`), kept in `geo`. Test builds take both from the stand-in.
3. **Seasonal packs:** lights, pumpkins, egg hunts, splash pads.
4. **The Ideas tab**, restyled, with its picks and places. 2.0's batch 1 already gave it the new look (the painted picks, the day row, sections); 2.3 adds its places to Find's search and map.
5. **Events from links:**
   - Family Events is in the phone's Share menu. The phone reads the page (name, dates and times, place, ages, price), and he fixes anything it missed.
   - When a page lists two show times, he picks one, and the one that fits nap is marked.
   - Pages that hide their dates ask for them.
6. **On her iPhone:** Add from a link in Find (copy, then Paste).
7. **Someday list (idea 9):** links with no date yet wait there, and come back when they fit.
8. **Nap-smart day trips (idea 5):** the drive is timed so the nap happens in the car.

### Batch 5 (2.7, after the Firebase setup): together
0. **The little one's details never cross** (22 Dec 10:15): from 2.4 the feed carries none of them, and pairing never will. If her app needs them, they go by QR code, screen to camera, and her copy is locked with a key kept in Safari (not a security chip: iPhones don't give web apps one).
1. **Asks both ways:** "find us something", and a one-tap yes.
2. **She asks:** a pop-up that stays until he opens it, on any screen. It opens the event, with a quiet Yes, No or "Message her about it" box at the bottom.
3. **Shared links:** events either of them adds from a link show on both phones.
4. **Event cards in messages:** a link in their in-app messages turns into an event card.
5. **Notifications on her iPhone.**
6. **Both calendars,** sharing only what fits.
7. **Backup and restore (idea 11):** ratings, notes, Our year and settings, to her phone or to a file, every night.

What needs the owner first: the `FE_FIREBASE` secret (for pairing), then the steps in section 9 below (Blaze, `FE_VAPID`, `FE_ANDROID`, the Cloud Shell deploy). Each part is built and tested locally either way, and turns on when its setup is in.

### 2.4: the little one's details sealed, and batch 6's first part (built 22 Dec)
- **Sealed details** (`Vault.java`): `prefs.kid` never sits in the page's storage on his phone. `store.get/set('prefs')` (core.js) hand it to `FamilyAndroid.vaultGet/vaultSet`, which keep it in `noBackupFilesDir/child.sealed`, AES-256-GCM under the Keystore key `fe-child-v1` (StrongBox when the phone has it). Older settings move there on the first start; a vault that can't be opened ("!") is never written over. The background run reads it only. The feed to her app carries none of it (`feedOf`).
- **The widget, explained** (`widgettaps.js`, `Taps.java`): Settings, The widget: a drawing with 7 numbered spots, and his pick of what the date, the time and the weather open (the usual, this app, or any launcher app; calendars, clocks and weather apps first, by Android's calendar and alarm intents and by name). Icons come from `/appicon/<package>.png` (`Sites.asset`). The manifest's `<queries>` lists launcher apps for this.
- **Which source stopped working** (`noteHealth`, `healthWords` in core.js): no answer, or pages that changed (a parse error or a 404); the library counts as failed when every week of its calendar failed. Kept as `health`; Settings, Updated shows each source's state.
- **App icon shortcuts** (`res/xml/shortcuts.xml`): Pick for me (Decide for the next open stretch), Leave now (today's outing), Plan the week (the check-in), Add from a link (reads a copied link with `FamilyAndroid.paste`).
- **What the app knows** (`knowsView`): what it keeps and where, with Forget his details, Forget the map's places, and Clear everything (a second tap; `FamilyAndroid.forgetAll` clears the vault and the app's data, like Android's Clear storage).
- **Smaller things:** the sharing app's title fills in for a page that hides its own (Facebook's login wall); the Map button steps aside while typing; a widget tap on a light show (`G:`) or his own link (`U:`) opens it (it took only `K:` and `L:` before).
- **Found by bringing the pairing test up to 2.x:** since 2.1 the ask box showed only after reopening the event (it now redraws when an ask appears or goes), and since 2.0 Unpair called a page that no longer existed (`infoView`).

### Batch 6 (2.4 and 2.5): widgets, setup, polish
1. **The extra widgets:** Next up, This week, Pick for me, and the search bar.
2. **The Nothing planned nudge on every widget size:** striped, a little annoying on purpose, and gone once her days off are planned or kept free. A Settings switch, on.
3. **Widgets with the app's depth:** the painted sky behind them, see-through, changing with the time and the weather. It stays still, because Android widgets can't animate. A Settings switch, on.
4. **Two-minute setup:** four questions, like "Are these her shifts?".
5. **App icon shortcuts (idea 10):** Pick for me, Leave now, Plan the week, Add from a link.
6. **Our year scrapbook (idea 8):** each outing's date, rating, a photo and a note, kept on the phone.
7. **What the app knows (idea 12):** everything it keeps, where it lives, and a button to clear it.
8. **The smarter tour** covering every feature, and a final polish pass.
9. **Say which source stopped working** (the owner asked, 22 Dec 09:55, how the app keeps finding events). Today a reader that breaks after a site redesign shows "Lex Fun 4 Kids didn't answer", and a broken library reader shows nothing. Each source should get its own clear note: didn't answer, or its pages changed.
10. **He picks what each part of the widget opens** (22 Dec 10:08 and 10:12, "add those features to batch 6"): the date, the clock, the weather and the rest each get "When tapped, open…" in Settings. The popular apps that are on the phone come first (calendars: Google Calendar, Nori, Skylight and others; clocks; weather apps such as The Weather Channel, WeatherBug, AccuWeather), then any app on the phone (a `<queries>` entry for launcher apps lets the app list them). Apple Calendar has no Android app, so that choice opens iCloud's calendar site.
11. **The tour teaches the widget:** what each spot on it opens, and where to change it.

### Batch 7 (2.6): his own event sources (22 Dec 10:12)
1. **Add a source** in Settings: he pastes a site's events page. The app reads it only in ways that need no reader written for that site: a calendar feed (an iCal or "Subscribe" link), the events data built into its pages (schema.org Event, as Google reads it; `links.js` already reads it for one event), or a common website event system's own feed. Before adding, it shows what it found. If it can read none of these, it says so, and Add from a link still works one event at a time.
2. **Each source is read on every refresh**, like the two built in, 6 weeks ahead, and gets the same health note (batch 6, item 9).
3. **No doubles across sources:** two listings are one event when they start at the same time (to the minute; for all-day events, the same day) at the same place: the same address, the same point on the map (within about 150 m, from `geo`), or the same place name once tidied. Titles only break a tie. The fuller listing is kept, and its page says "Also on" the other site.
4. **His sources go to her app** with the events (once paired), and can be taken off again.

**Built (2.6):**
- `feeds.js` (pure, joins `D`): the readers. iCalendar (`icsItems`: unfolding, TZID including Windows names like "Eastern Standard Time", UTC, all-day spans, RRULE daily/weekly/monthly/yearly with INTERVAL, COUNT, UNTIL, BYDAY with ordinals, BYMONTHDAY, BYMONTH and BYSETPOS (`ruleDays`), EXDATE, RDATE, moved dates by RECURRENCE-ID, STATUS:CANCELLED). Schema.org JSON-LD (`ldItems`: @graph, ItemList, subEvent, Place and PostalAddress, geo, offers, typicalAgeRange; cancelled, postponed and online-only left out; a list page's next pages by rel=next). The Events Calendar's REST feed (`tecItems`, from the page's `api.w.org` link), Squarespace's `?format=json` and Localist's `/api/2/events`.
- Finding a page's events (`findSource`): webcal is https; a Google Calendar link or embed becomes its public `basic.ics` (a private one says so); a Meetup group's `/events/ical/`. Then the page itself: a calendar file it answers with, a known JSON feed, or a page searched for calendar links (`<link type="text/calendar">`, Subscribe links; many links of one shape are each event's own file and aren't tried), its event system (The Events Calendar, Events Manager's `/events.ics`, Squarespace, Localist, Tockify) and its own event data. The reading with the most events in the next six weeks wins. A feed that reads with nothing ahead still makes a source (seasonal ones post later). Facebook, Instagram and the like say they can't be read; the two built-in sites say they're built in.
- His rows (`sourceRows`): `src: 'H'`, `sid`, ids `H:<source>:<event>:<day>` (the widget's tap check takes H), one a day it happens (several-day ones on each day), `from` is the source's name, no pictures (the page's picture rules allow only known hosts). Grown-ups-only events (by title or ages) never come in. "Only kids and family events" (`kids`) keeps what says it's for them; it starts on when fewer than 80% do.
- `sources.js`: Settings, Event sources (the two built in and his own: state, events, Its page, Remove with a second tap, the switch), Add a source (Paste, Find its events, the name, how many and how many are already in the app, marked "Already in the app"), `readMine` (three at a time with each refresh, also in the background job; a source whose page changed is looked for again from its page once a day, on the screen), up to 12. Add from a link offers a page of three or more events (or one with a calendar link) as a source (`manyOf`, `lksrc`).
- One event from two sources (`D.twins`, run in `fresh` by `dedupe`, core.js): the same start (all-day: the same day), the same place (street addresses compared as words, "West Short Street" = "W Short St"; else points within 150 m; else the place's name, also one name inside the other), and **the titles share a word** ("Story Time" and "Storytime" do). The last part is a guard the owner didn't ask for: without it, two different things at a big place at the same minute (a mall, the Horse Park) would hide one. When one listing could be either of two, the closer title wins. The first source's listing stays (library, Lex Fun 4 Kids, lights guide, his links, his sources in order), takes the other's address, point, words and end time if it lacks them, and lists it under "Also on" on its page; `S.twinOf` sends a plan's or a star's old id to it. `tidy` now merges exact twins within one source only.
- Health: his sources share `S.health` (`H:<id>`); Event sources shows "No answer" or "Page changed"; Now says so only after most of a day (20 hours).
- `Feeds.java`: a calendar file over 1 MB loses its past one-off events before the page reads it (repeating ones stay). `Sites.fetchSource`: any https site he added, redirects on https only, `readSource` on both bridges. Test builds send `*.test` to the stand-in (`test/mock.mjs`: `bluegrass-studio.test`).
- Tests: `fe-local/feeds-test.mjs` (the readers and twins, 49 checks), `src-test.mjs` (the screens), `src-mock.mjs` (the phone step against the stand-in); the phone step 'his own event sources' (typed address, the twin, Back), and the background job reads his source.

### 2.7: polishing and error pass (22 Dec 15:47)

What was checked:
- **Static:** ESLint over all the page's parts joined in `index.html`'s order (the scripts share one scope, so names are checked across parts): no undefined names; the only two "redeclared" names are `length` and `find`, which also exist on `window` (harmless); unused code found and removed. Android lint: 0 errors; its 24 warnings are version-gated widget attributes, the WebView's JavaScript (needed) and RemoteViews layout notes. Escaping: every place outside text is drawn goes through `esc()`; the page's script policy blocks injected scripts; links open only if they're https (`MainActivity.open`).
- **Every screen:** `fe-local/sweep2.mjs` opens every tab, sheet and state (each kind of event, every place, Settings and its pages, Event sources and Add a source, links, the check-in's steps, Decide, her days off, the outing, How was it, the child's details) at 13 moments: Tuesday 9:00 with everything set up, Monday 9:30, Saturday 7:00 and 20:00, Sunday 23:50, Monday 0:05, Christmas Day, a 360 × 640 phone, the Light look, a first start offline, New Year's 0:30, the 2027 spring-forward day, and her web app. It looks for page errors, the page running wider than the screen, words cut off or shortened with "…" in buttons and chips, and "undefined", "NaN", "null", "Invalid Date" or "Infinity" anywhere, including spoken labels. It notes a screen that doesn't open (its first version didn't pass what to open, so the pictures showed the screen under it: found by looking at them).
- **Pictures** of every screen (local) and the phone test's, widgets included. **Big text** on the phone (130%, new phone step): no screen runs wider than the phone, and the widgets keep the time and the weather (but see "Found after 2.7").
- **The tests themselves:** two checks that could never fail (`|| true`, in `find-test` and `src-test`) now check for real; three taps on the widget that were skipped quietly when their target was missing now fail; the background refresh's "new events" compares with the app's own last refresh, not a placeholder.

Fixed:
- The lights guide's shows (Fire Station #20, Light Up Lex) said "Indoors" on their page and had no Drive-thru tag: drive-throughs are now known by their row (`r.drive`) too, in the chips, the card, the tips, Decide's reasons, the crowd's words and how active ("You stay in your car").
- His sources on a time budget (`readMine`, `SRCTIME`): 25 seconds each in the background job (which has 100 in all) and 60 with the app open; none starts after 45 or 120; out of time keeps its events, isn't a problem, and is read next time. The phone's network threads went from 4 to 8, so a slow site can't hold up the built-in ones.
- Add a source: "Only kids and family events" started on even when it hid every event, and then said "Nothing coming up yet". Now it starts on only if it keeps some; when it hides all, it says why.
- The widget's painted sky: the shade behind the words is deeper (35% at the top, 50% in the middle, 72% at the bottom; was 20/40/70) and the text shadows stronger. The Gemini art keeps these.
- Long titles in the share card and the calendar file were cut mid-word ("…drive-t"): `shortTitle` ends on a whole word, at a colon if there is one.
- The "Kids eat free" deals listing had a full event page (fits, directions, how busy): it has a short page of its own now.
- Her app before pairing: event pages said "Too far ahead to check" for today's events (now "Not checked yet": once paired, his phone checks what fits), and Our week said "Nothing open" beside "a quiet day" (now "Nothing planned"; a work day's title is capitalized).
- A first start offline said "these are the events from before" (it had only the built-in light shows): now "Check the connection and try again".
- The link sheet's warning box was narrower than the fields under it.
- Removed: the 1.x Today outing bar, the old "Going?" box and tips box (replaced in 2.0, never drawn), their styles, the 1.x tab indicator and badge styles, and a few unused values. The widget spacer is marked as meant (a plain View isn't allowed in a widget).

Known limits of the checks: the sweep runs in Chromium, not Android's WebView (the phone test covers the main screens on Android); her iPhone web app is checked in Chromium, not Safari; the saved test data has no forecast, so the weather boxes show "No forecast yet" locally (the phone test's stand-in has a forecast).

Found after 2.7 (fixed in 2.7.1 unless it says otherwise):
- Now's main card: "Leave 9 AM · there by 9:30 AM" runs past the card's edge to the screen's edge with 130% text. The big-text check missed it: it measures the page's width, and text spilling out of its card doesn't widen the page. Fixed: its two halves take two lines when they don't fit, and the big-text step now checks every screen for words that run out of their box (`SPILL` in test/phone.mjs).
- The round "?" (`#tipq`, this screen's tips) is fixed 14 px from the left, over where the cards' text starts, so while tips are on it covers the start of whatever is under it (the T of "Today", the weather icon on an event page), at any text size. No check looks for one thing covering another. **Fixed in 2.7.2** (the owner chose the top of each screen): see the tour's notes below.
- The large widget's date line shortens "Winter break" to "Wi…" with 130% text (the check looks only for the time and the weather). Fixed: with the phone's text at 115% or more, the weather shows only its high and low.
- **Fixed in 2.7.1:** a hard line across the painted sky on rainy and overcast days (the owner's screenshots, 22 Dec 18:12). Their moving clouds had the class `drift rain`, and the falling rain's rule `.psky .rain` caught them too (same weight, later in app.css): `inset: 0` moved them to the very top (not 6% down), 320 px tiles repeating both ways replaced the 711 × 150 strip, and they moved by the rain's keyframes, so the 150 px band cut the tiled clouds off in a straight line. Every future day shows a daytime sky, so every rainy or overcast future day had it; tonight's sky uses `drift night` and didn't. Now `drift overcast`. Checked at his phone's size (`fe-local/seam-test.mjs`, 533 × 1187 at 2.52): the step at 150 px is gone. The tests had looked at words, never at the painting.
- **Fixed in 2.7.1:** two quick taps on days (inside the 2.6 s fade): `keepSky` took the old sky's first picture, which was the one still fading out from the tap before, so the new fade started from a picture two taps back. It takes the picture on top now.
- The test phone runs with Android's animations off (`disable-animations: true` in the workflow), so the app shows no motion there (`prefers-reduced-motion`). A check that needs motion fails there: 2.7.1's first run did, and its clouds check now looks at their place and size instead.

### 2.8: Your plans, and a sky that moves (22 Dec 20:49)
- **Your plans** (`plans.js`: `upPlans`, `plansBar`, `planTile`, `plansView`, `openPlans`; `S.info === 'plans'`): every plan from today on, a tile each, under month headings. A tile: the date (weekday, day, that day's weather), the title, hours and place, tags (Penciled in, who has it, Booked, In your calendar); a tap opens its event or place page (a place on its day); his phone adds Make it a yes (a maybe) or Get ready (within 7 days), and Not going with a second tap ("Tap again to take it off", 5 s). The bar ("Your plans · N") sits on Our week and, quieter, on Now under Next up. Tips `p-plans` and `l-plans`; the "?" plays them.
- **The sun and the moon** (`sky.js`: `skyAt(ms)`, standard low-precision formulas for Lexington, 38.04 N 84.5 W): the sun by day (a glow through cloud when the sky is closed), the moon in its phase (its lit side turned toward the sun) at night, pale by day under an open sky; both move every 15 s (and at once when the app comes back), sink behind the far ridge, and hide below 3° under the horizon. Another day's sky shows 1 PM. Checked against known values: 22 Dec 2026, sunrise 7:55 at azimuth about 60° east of south, noon sun 28.5° high, sunset 17:23; moon 97–99% lit before the full moon on the 24th; 21 Jun noon sun 75°.
- **Clouds:** two layers, a high thin one (494 × 104 tiles, 420 s a loop) and a nearer one (711 × 150, 150 s); faster under a cloud deck; their own classes (`drift far|near` + tone), never `rain`.
- **The lock screen wallpaper** (`SkyWallpaper.java`): the same sun, moon (phase, clip, turn) and two cloud layers, drawn behind the ridge line.
- **Motion off:** the app stills all motion with the phone's Remove animations (reduced motion); the wallpaper stills its motion with Battery Saver on or animations off. The test phone has animations off, so its checks look at place and size, not motion.
- **Known limits:** the sun or moon is cut at a straight line at the far ridge, not the hills' shapes (layered Gemini art fixes this); a low sun can sit behind the weather pills; a high moon can sit behind the date or the top buttons. 2.9: it no longer goes up under the status bar.

### 2.9: one build for every detail page (22 Dec 21:10)
Asked for: buttons move or change by kind of page (a giant Directions on one, a small one on the side of another; Weather and Where boxes on some, not others): "one format across the board"; an entry button always left of Directions (tickets, reservations, sign-up, or that none is needed), that opens the page to book, tied to Plan it both ways; Good to know redesigned so it isn't a wall of text, everything kept, app-wide.

What the audit found (2.8): Directions came in four forms (a full-width button when Ask her wasn't there, half-width beside it, a small button inside a place's address row, the gold main button in a place's bottom bar) plus the Where box; Weather and Where on events always, on places only outdoors and open; cost as a chip on events, a fact row on places; "Sign-up needed" a chip that did nothing (the booking buttons lived only in Our week's Book ahead); Save twice on places (the star and the bottom bar); Plan it at the bottom on events, inside the page on places; a place's Website in its bottom bar, an event's page in its source row; Good to know a flat list of similar lines.

The build (`detail.js`, `event.js` `sheetView`, `places.js` `ideaSheet` and `placeBar`, `plans.js` `placePlanBox`), the same on events, places and deals:
1. The picture with Back, ?, Share and Save (Save only here). The kind, the title, the date line (an event's day and time; a place's open-or-not, colored), a place's one-line lead.
2. **Entry | Directions**, two equal tiles. Entry (`entryOfEv`, `entryOfPlace`): Get tickets / Sign up / Book ahead (gold; opens the page to book: the organizer's own page when the listing gives it, `siteOf` reads "Event Website" on Lex Fun 4 Kids' event page, his sources' `offers.url`, `website`, `ticket_url`; else the event's page), Sign-up opens (date), Booked, Full or Sign-up closed (the page, for a waitlist), Pay at the door (the cost), Just show up / Free entry / No sign-up needed (says so, in the same place; a dashed tile that isn't a button), Admission (a place's website). A line under the row says why to book or a place's own words on getting in. Directions: the place's short name (and the drive, for a day trip). A deal: Today's deals, and Directions off (at each restaurant).
3. **Going?**: does it fit (a place: open then?), when to leave, the plan. Ask her is here now (paired).
4. Weather and Where, on every page (inside: "the weather won't matter much"); a place's Hours.
5. The small facts, in the same order: ages, inside or out, then its own.
6. **Good to know** (`knowBox`): kinds, each drawn its own way: Timing (a timeline with the event's start and end where tips have times: get there early, dark, the lights at their best), Bring (tiles), Getting there (a bar list), For little ones, Rules (marks for no, welcome, required), What's there, and the fine print under a line. A place's sentences are sorted by what they say (`PTIP`). Booking moved to Entry, the weather's warning (and a drier day) to Weather then: each said once.
7. How busy, How active, the details, where it's from (a place: the app's own guide and its Website).
8. The bottom bar: Plan it (its arrow: Calendar only, Pencil it in, Ask her; a place: Pencil it in) and Invite; planned, On your calendar and Invite.

**Booking and planning, tied both ways:** opening the page to book remembers it (`S.bookTry`); back on that page, "Did you get tickets?" (Yes: plan it too / Not yet); yes marks it booked (Our week's Book ahead and the outing's steps already use that) and plans it. Planning one that needs booking adds "Next: get the tickets" to its plan, with the button and "I booked it", until it's booked.

Checks added in 2.9: the phone's "entry and directions, on every page" step (tickets from the organizer's page on the stand-in site, the booking question, the step after Plan it, a sign-up that opens later, nothing to book, a place's row, Good to know's timeline), and in the big-text step, nothing past the screen's edge (`OFF`: any box beyond the edge that isn't inside a sideways scroller). The light shows from the guide list "Lights Under Louisville" with its passes sold online only; it now counts as booking (Get tickets, and in Book ahead).

### 2.10: every page in the same few questions (22 Dec 22:59)
Asked for: not just Good to know but the other parts of an event's page need regrouping: look at what information an event has, how it's displayed, grouped and organized, and what the best experts say.

What the audit found (full-length pictures of seven kinds of page in 2.9: tickets, a library sign-up, a free one today, a light show, a planned one, two places): the time of an event was in five or six places (the date line, Going?, Leave, Good to know's timeline, Other dates, Hours), the place in four, "is it right for us" scattered (ages in the facts, how busy and how active far down, the weather in a box of its own), every box looked the same, up to three paragraphs of fine print, and four to five screens a page.

What the experts say (and what it changed):
- Nielsen Norman Group, progressive disclosure (nngroup.com/articles/progressive-disclosure): show the most important things first, the rest on request; key on mobile. → The six answers first; the why and a place's story folded.
- NN/g, inverted pyramid (/inverted-pyramid) and layer-cake scanning (/layer-cake-pattern-scanning): front-load the answer; descriptive headings are how people scan. → Each part's heading is its answer ("Busy · low activity · 46°").
- NN/g, accordions on mobile (/mobile-accordions) and Baymard Institute (avoid horizontal tabs; collapsed sections need telling titles): → Folds titled with what's inside ("Why busy, and how it's estimated"), no tabs.
- NN/g, Gestalt proximity, common region and similarity (/gestalt-proximity, /common-region, /gestalt-similarity): things that belong together sit together, in one container, and one kind of thing looks the same everywhere. → Four parts, each one card; a kind of row looks the same on every page.

The build (`detail.js`: `atGlance`, `dsec`, `dfold` with `S.det`, `kTime`, `kList`, `kTiles`, `kRules`, `kGroup`, `crowdRow`, `actRowX`, `wxRowX`, `whyLess`, `mostlySaid`, `dropSaid`, `DETAIL_ACTS.jump`; `event.js` `fitText`, `fitRow`, `sheetView`; `places.js` `ideaSheet`), the same on events and places:
1. The picture, the kind, the title, the date line, and Entry | Directions (2.9).
2. **At a glance**: six tiles (`.atg`), three across or two with big text. An event: Fits?, Leave (or When), Ages, Crowd, Activity, Weather. A place: Open?, Leave (or Time there), Ages, Crowd, Activity, Weather. A tap scrolls the page itself to its part (not `scrollIntoView`, which can also shift the sheet near the page's end).
3. **Your plan** (only once planned): penciled or planned, its steps, the booking step, I've got this, Move it, Get ready, Not going.
4. **When**: does it fit (the heading; the reason under it), the times on one timeline (Leave home, get there early, it starts, it ends), other dates; a place: a good time around the nap or the nap-smart drive, its Hours, the quietest times.
5. **Where**: the address, a tap for directions (city and zip dropped), getting there and parking, the place's own story folded.
6. **What to expect**: who it's for (one ages tag), how busy (its reasons folded), how active, the weather, Bring, For little ones, Rules.
7. **About**: its own words (the first sentence as the heading, Read more), what's there, a place's events soon, where it's from, the fine print.

Each fact once: the drive time only in Where's heading (no extra row); the why under Entry drops the tile's own words; a place's when-tips that the Hours already say are dropped (`mostlySaid`), and an entry tip's clause already said goes (`dropSaid`); "times can change" isn't added when the event's own words say it.

Lesson: a new class name must not already be in use. `.wrow` and `.fold` were, and the new rules changed Our week's work-day rows and the day folds. Before naming a class, search `app.css` and every `.js` file for it.

Checks added in 2.10: the six answers and the four parts in order (event and place), the crowd's reasons folded, a tile's tap reaching its part (or the page's end), a fold opening and staying open after a repaint, When's timeline, and big text on When and What to expect with the why open. The test's Free check counts Find's list (the cards stop at 160).

Known limits: near the end of a short page a tile's tap can't bring its part to the top (the page ends first); a place's About has no heading of its own (its one-line lead is under the title).

### 2.11: plans, easier (23 Dec 06:46, 07:13, 07:15)
1. **On your calendar said "The requested event was not found"** (Google Calendar's own message). The button opened the entry by the phone's number for it (`content://com.android.calendar/events/<id>`), and Google Calendar only knows an entry once it has reached Google (it then has a sync id). `CalWrite.view` now looks first: no sync id yet, it opens the calendar on that day and hour (`content://com.android.calendar/time/<ms>`; an all-day entry at noon of its date); with one, the entry itself, with its start and end. `CalWrite.add` asks for the upload at once (`ContentResolver.requestSync`, expedited, keeping to his sync settings). An entry deleted in the calendar app comes back "gone", and the tap puts it back in (`toCal`) and opens that. The phone test's calendar never syncs, so it checks the day path, and a deleted entry coming back.
2. **Not going, easy** ("a somewhat easy way to cancel the event and remove it from my Google calendar"): a planned page's bar (`plannedBar` in `detail.js`, for events and places) is On your calendar (or Planned, or Make it a yes for a maybe) with an arrow, as Plan it has; the arrow's menu has Not going (Take it off for a maybe), which says what it takes off. Every way off (the bar, Your plan, the Plans tab) goes through `dropPlan`, which takes the calendar entry too and says so.
3. **Plans is a tab** ("where is the easy access tab where it banks all planned events"): the 2.8 list was a sheet opened from bars on Now and Our week, and he didn't find it. Now `plansPage` is the fifth tab, beside Our week (`TABS` in `shell.js`); Now's bar opens it, Our week's bar is gone (the tip there points at the tab). Her app has no Plans tab: his plans reach her on Now, and her app keeps none of its own. Five tabs fit a 360-wide phone with big text: narrower tabs under 430 px, and the open tab's name gives way (…) before the bar would run off the screen.
4. **The widget's date stays beside an outing** ("I still want to see date and time and for it to open my preferred calendar app"): an outing today used to take the date's line (and its tap). Now the date keeps its line and its tap (Nori, or his pick in Settings), and the outing sits beside it in gold with its own tap (`title2` and `trip` in `w_head.xml`); on a narrow widget, the short date ("Wed 23") and just when to leave; the weather words give way to the high and low.

Local checks: the sweep's her-app moment serves a built copy of her app (`fe-local/dist-web`), which was left from 2.9, so it didn't check 2.10's pages in her app. Rebuild it before each sweep (`node web/build.mjs /home/claude/fe-local/dist-web`); it passes on 2.11.

### 2.12: tickets, parking, your apps, the widget's email (23 Dec 08:29, 08:52)
1. **Tickets and booking, tied to the plan** ("save/bank/store any purchased tickets, reservations, booking information inside the app itself, tied to the trip that's planned, and is part of the step by step day of action plan"). `tix.js`: `S.tix = { [plan id]: { t, d, L: [ticket] } }`, a ticket `{ k: pic | pdf | code | app | link, w: ticket | res | park, who, n, c, app, url, id, p }`. Sealed on his phone only (his answer: "Only on my phone"): `Sealed.java` keeps named files in `noBackup/sealed`, AES-GCM with a key in the Android Keystore (`fe-seal-v1`), read through `sealRead('tix')`/`sealWrite`; `Tix.java` keeps the pictures in `noBackup/tix/<id>-<page>.sealed` (a PDF as up to 6 pages drawn by `PdfRenderer`, 1500 px wide), served to the page at `tix/<id>-<n>` with no-store. Pictures come from the photo picker, a file (`tixPick`), or the Share menu (an `image/*` or `application/pdf` SEND, then "Save to which plan?"). The 1.13 `conf` field becomes a confirmation number once (`tixMigrate`); entries go 60 days after their day (`tixTidy`); a plan taken off keeps its tickets, so planning it again brings them back. Her app has none of it.
2. **The pros' advice, built in** (researched 23 Dec): one place for everything before the day (TripIt's way); tickets whose code changes every few seconds (Ticketmaster SafeTix, AXS) only scan in their app, so a screenshot won't do: they're "in an app" (`k: 'app'`, the app picked from `Taps.apps('tix')`), opened by `openApp`, with a step 15 minutes before leaving to open them once while there's signal; at the door, one ticket a screen in a swipe strip (`tixShowView`), the screen at full brightness and kept on (`bright(true)`, back off whenever the viewer isn't showing: `tixBright` runs on every paint, `deep()` and `closeSheet`); the confirmation number as a backup; "The phone charged" in the packing list.
3. **The box on every plan** ("a little info box in each plans bubble that shows if tickets/reservations/booking/etc has been confirmed and stored"): `tixBox` in the Plans tab's tiles and in Your plan: saved (green, what kinds), needed and none saved (gold: a sign-up, paid entry or a place that charges, `tixNeed`), or not needed (he can say so: `tixNo`). Saving one marks the plan booked.
4. **The steps after leaving** ("we're leaving, then navigate there ... then when it's on the step of us having parked and the next step is walking to the entrance ... it pops up"): `outSteps` adds park (`pl.parked`) and walk in (`pl.inside`) after out the door, not for drive-through shows; the outing's boxes follow the day (`phase`: before, driving with Parking first, parked with the tickets first); the bar goes We're leaving → We've parked (and Directions) → We're in (and Show the tickets). We've parked opens the tickets by itself (`opark` → `openTix(id, 'in')`: tickets and reservations first, parking passes last; at the park step passes first).
5. **Parking** ("closest parking that's likely open and if I'll need a parking pass or change for a parking meter"): `parkBox`. The place's point (`destOf`: the event's or place's address through the geocoder, kept in `geo`) goes to OpenStreetMap's Overpass API (`overpass-api.de`, in `Sites.SITES`; asked by the place's point, never his location; kept a month in `park`): `amenity=parking` within 800 m, minus private, permit and staff lots, ranked by distance, open then (`ohOpen` reads the simple `opening_hours` kinds), free, garages, size; the top three with walking time. Pick one (`pl.lot`) and We're leaving drives there. Downtown (a box around the meter area) it adds LEXPARK's rules: meters Monday to Friday 9 AM to 7 PM, free on weekends and city holidays; card, coins or PayByPhone (2.12 had Monday to Saturday till 9 PM; put right in 2.13.1). A parking pass saved as a ticket shows here. "Where we parked" (`pl.spot`) is kept on the plan.
6. **Your apps** (Settings; "a preferred GPS app ... email app/account ... alarm/clock app ... calendar app"): `appsRows` uses the 2.4 picks (`Taps.java`: `date`, `clock`, `wx`, and now `gps`, `mail`, `tix`). Directions everywhere (`dir`, `idir`, `nxdir`, We're leaving, parking) go through `navTo` → `Nav.java`: Waze gets `https://waze.com/ul?...&navigate=yes`, Google Maps `google.navigation:`, any other maps app `geo:`; no pick, Google Maps on the web as before.
7. **The widget's email** ("the most recent 1-3 emails ... a privacy shutter ... swipe down gesture, or tap, or subtle button at the bottom right corner ... opens the email inside the actual email app"). No sign-in (his answer: "New-mail alerts"): `MailListener.java` is a notification listener that reads only his email app's alerts (Gmail unless he picks another; one account if he picks one): who from, the subject's first line, when, the newest three, sealed (`Sealed`, "mail"), never the body; off forgets them. Android asks for Notification access; sideloaded apps first need App info, ⋮, Allow restricted settings (Settings says so, with buttons to both pages). On the widget (`drawMail`, `w_mail.xml`): beside the second and third picks (the first pick goes across the width: `picks1`, `prow`), under a cover that opens his way (`how`: a tap on it; the corner eye; or a list whose first row is the cover, swiped up, Android 12 on) and comes back after 1, 5 or 15 minutes (`auto`, an inexact alarm → `TICK`). A tap on an email opens it through the alert's own link while the phone has it (`MailOpen.java`), else the email app. With the emails on, the days-off nudge goes to the bar along the bottom.
8. **Two quick taps swap a pick** ("instead of having a circular arrow refresh button ... (to prevent accidental swipes) but still keep the tap to open"): widgets take taps but no sideways swipes, so it's two taps within a second (his answer: "less forgiving time window = intentional"). The arrow's spot at a pick's right (`pnext`) takes the taps (`SWAP`: the second within 1000 ms on the same pick swaps it, as the old arrow did); the first shows "Again" for a second (`phint`). The pick itself still opens it.
9. **Calendar adds and removals at once** (08:52: "it should be immediately"). The app always wrote to the phone's calendar the moment he tapped (`toCal`, `fromCal`, both synchronous); what lagged was the phone passing it on to Google, and so to Google Calendar and Nori. Before, only an add asked for the upload; a removal waited for Android's own sync, which holds a change back about 30 seconds and longer after many changes in a row (as in testing). Now every add, change and removal asks for an upload-only sync, expedited and past any back-off, keeping to his Auto-sync setting (`CalWrite.sendSoon`). Running late and swaps change the entry in place (`CalWrite.update`, `reCal`, `swapPlan`: one change to send, never two entries for a while). Your plan says where the entry is (`calState`: on its way to Google, in your Google Calendar, or gone with "Put it back in"), checked again a few times after a change. Settings picks which calendar plans go into (`calpick`; before, the first Google account's own calendar, now in a steady order) and warns when Auto-sync is off for it (`READ_SYNC_SETTINGS`). Nori reads Google's copy, so it shows a plan once Google has it, on Nori's own schedule.

What the phone test found: (1) the second of two quick taps arrived after its second. Android hands an app its broadcasts one at a time, so a receiver held open (`goAsync`, to take "Again" away later) held the second tap back, and so did the first tap's own redraw. Now the first tap only notes its time, "Again" is drawn 150 ms later on the main thread, and the time spent redrawing in between doesn't count (`swapBusy`; the log showed the second tap 12 ms after the first). (2) Under the cover the emails were still in the screen's tree, so TalkBack could read them: now they're hidden (`mrows` invisible) while covered. (3) The test's own taps: a field that takes the keyboard by itself mustn't be tapped as the keyboard comes up (the tap typed a "g"). (4) `READ_SYNC_SETTINGS` joins the permission lists in `phone.mjs` and `release.mjs`. A picture shared from another app couldn't be handed to the app on the test phone (the shell's MediaStore picture with a URI grant), so that path, and the photo picker's, are checked on his phone.

**2.12.1** (released the same day, as a fix): the owner couldn't find the email's switch, then saw "No new email", a box that slid a little, and a swipe that didn't work. (1) The switch is now also on The widget page and the email app's page (below). (2) Only new-mail alerts from the moment it's on can show (his choice of "New-mail alerts" over signing in): Settings now says so, and which Gmail setting decides which. (3) The swipe cover: widgets take no gestures but a collection's own scrolling, so it stays a `ListView`, now of two pages (`w_mailcov`, `w_mailcard`) whose height, and the list's, is set to `swipeHeight` (the widget's exact size from `OPTION_APPWIDGET_SIZES`, the layout's 26 dp of padding and margins, the head's 68.3 dp × his font scale, the striped bar's 32 dp, two thirds for the box, less 6 and 4 dp), centered in the box; `overScrollMode` never. The phone test measures it in the screen's tree at 4 × 2 and 4 × 3 (`mlist`, `mcrow`, `mcard`, `mail`). A `StackView` was tried first: it draws the card behind offset up and to the side, so the emails peeked out from under the cover. On the tallest size, a tap. (4) `MailOpen` finds an email's link from its alert (`MailListener.linkOf`) after the app was closed. Also: the release check waits for the page before Back (a fresh install's first start once stalled 10 s on the test phone).

**In 2.12.1** (23 Dec 12:22: he looked for the widget's email on The widget page, set the email app to Gmail in Your apps, and saw nothing on the widget, because its switch was off on its own page): the switch is now also on The widget page (`wtapsView`, "Your emails on it", and item 8 of the list) and on the email app's page; turning it on anywhere goes on to Android's OK when that's still needed (`mailon`). The list on The widget page also tells of the picks' two quick taps.

**2.12.2** (released the same day): the owner (14:32, two screenshots) saw the Today page's weather chips covering the painted scene's lit house ("what's the point of having a lil house with Christmas lights if data just covers it?"). On the widget, he asked for the email cover to look like the background it covers. He also found it opened only once, and only after switching its option, and that the corner's eye never showed.

(1) **Today.** Where the house lands depends on the width. The picture is `object-fit: cover` at 50% 26%, in a box 118 px taller than the hero. On a 366 px hero, its lights start 273 px down from 320 to 449 px wide, and 300 px down at 533 px. Now:
- The weather follows the date: `.hero-wx` takes the `margin-bottom: auto` that `.hero-top` had, so the room below is the scene's.
- The high and low sit under the temperature (`.hilo`). On another day only the low shows, since the big number is that day's high.
- One wrapping line (`.wxmore`) holds the rest: how it feels (only when that differs from the temperature as shown), the rain chance (only when the sky's words don't already give it; "Cloudy, 87% chance of rain" also had a chip of 87%), and "Sunset 5:23 PM" (the chip said only "5:23 PM").
- Under 375 px wide, the temperature and its icon are smaller.

Sunset went on the weather's line, not beside the weekday: below about 450 px there's no room there beside the three buttons, and her iPhone is narrower. It didn't go above the temperature either, because the extra row pushes the words down into the house on narrower phones.

Checked locally with `fe-local/hero-check.mjs`, which works out the house's box from the picture and tests it against every word in the hero. It ran at 320, 360, 375, 412 and 533 px, on a clear day, at night, on another day and on a day without a note. Nothing sits on the house except at 320 px, where the last line touches the roof's edge.

(2) **The cover.** 2.12.1 drew it only once an email had come: `covered = !open && count > 0`, the eye only with `count > 0`, and the swipe list's second page only with emails. So with none there was nothing to open, and what the owner saw "work once" was the redraw after switching the option. Now:
- It's there whenever Android's switch is on, whatever has come.
- With no email it says "No new email yet", and a tap on that opens the email app (`mailApp`).
- It's clear (`w_mailcover` is gone), with the picks' text shadow on its words.
- The emails show on the glass box (`w_mailbg`), which the swipe list's second page now uses too (the `w_mailcard` drawable is gone).

The phone test opens and closes it twice each way with no email. What the phone test found: on a 4 × 2 the box has only about 70 dp for its words beside the eye, so "No new email yet" was cut short. It now wraps onto two lines, with no second line under it (`setMaxLines`, set on every draw because the host reuses a row's views). Also, the first run failed a place's check because it ran late in the day: when no visit fits before closing, the page offers "Plan it for tomorrow" instead of the plan group. The check now takes either.

**2.12.3** (released the same day): the owner (15:44): "the email on the widget STILL does not work, I've gotten multiple emails and they never show despite all options being enabled ... Usually when apps sync email accounts they ask you to sign in". The phone test had always passed because its alerts were the test phone's own (`cmd notification post`), never Gmail's, on a phone with no StrongBox, the listener granted by `cmd` and never updated over.

What the trace found:

1. Every step could fail without a word: not listening, Gmail not alerting, the alert's shape, the account, saving. Nothing on the phone could tell which.
2. Gmail alerts only for the Primary inbox out of the box (Google's help: with notifications on, "you only get notifications about messages in the Primary category"). Promotions, Social and Updates arrive silently and can never reach the widget.
3. Android can stop a notification listener (an update installed over it, the app stopped) and not start it again. Nothing asked it to.
4. Saving used a StrongBox key whenever the phone has the chip. Only `StrongBoxUnavailableException` fell back, so any other failure to make or use the key meant nothing was ever saved, silently.

A sign-in instead (the Gmail API) would need Google's restricted-scope review with a security assessment, or, in Testing, a new sign-in every 7 days, so the alerts stay the way in.

Now:

- **The check** (`MailListener.check`, `mailCheckView`, Settings, The widget's email, Check it) shows:
  - on, Android's OK, listening (since `onListenerConnected`, or stopped since `onListenerDisconnected`)
  - alerts from any app since then (a count in memory, nothing else about them)
  - his email app's alerts showing now (read again, so any missed are taken)
  - the last 10 of his email app's alerts, each with its shape (`shapeOf`: style, which parts it has, summary or group, category) and what became of it (`note`: kept, summary, another account, no sender, ongoing, a call, not saved). Never who it's from, the subject or the words. The same alert read again moves up instead of adding a line.
  - how many are kept
  - saving, from a sealed probe file written and read back, with `Sealed.lastError()` if it fails
  - a verdict at the top that names the step where it stops and what to do there, with buttons: Restart listening, Notification access, and Gmail's own notification page in Android (`mailAppAlerts`)
- **The test email** (`MailListener.test`): an alert from this app on its own channel ("Email check"), shaped like Gmail's (sender, subject, account line, long text) and marked `MAILTEST`. It's the one alert of its own the listener takes, and it goes on the widget marked `t` until a real email takes its place or Remove the test (`testClear`). If this app can't post alerts, it's put in directly and the check says that tested only saving and the widget.
- **Listening again** (`relisten`): `requestRebind` when the app opens and it isn't listening. The check's Restart then turns the listener component off and on if asking didn't start it within 2.5 s. Notification access stays on.
- **More shapes**: the sender from the title, else the big title or the conversation's; the subject from the text, else the long text's first line, a list's first line or the last message. A group's summary is taken only when it has no list and no other alerts of its group showing. Calls are skipped. The same sender and subject replaces the older item.
- **Kept in memory too** (`mem`): `state` reads it first, so the widget shows the emails while the app runs even if sealing fails.
- **Sealed**: any StrongBox failure falls back to the ordinary hardware. A key that can't seal is made again without StrongBox while nothing is sealed under it yet, and the error is kept for the check.

The phone test now:
- reads the check (listening, seen, kept, saving)
- posts a long-text alert (the shape Gmail's take)
- sends the test email and removes it
- stops the listener with `requestUnbind` (`mailUnbind`, there only for the test) and starts it again with Restart
- opens the check page

What the phone test found:

1. Reading the alerts again (the check does, and so does Android starting the listener) took the test off the widget, because "a real email takes the test's place". It also moved re-read alerts to the top of the log. Now only a newly posted email replaces the test, and a re-read adds nothing to the log.
2. The emulator once took a tap on Allow calendar as a long press. That selected the button's words and no question came. Buttons no longer select their words on a long press (`user-select: none`), and the calendar step taps again if Android hasn't asked.
3. The newest alert in the log can be Android's own summary of an app's alerts. Android groups them from two on; this one was skipped, as a summary should be. The test had expected the newest to be kept.

Local checks: `fe-local/tix-check.mjs` (a phone stand-in with the sealed store, the pickers, brightness, the calendar's states and a made-up Overpass reply) runs the tickets page, the viewer, the outing's three phases, parking, Settings and the calendar line, at 533 and 360 px wide with no spill. The sweep (13 moments) finds no problems.

### 2.13: Gmail sign-in, tours, and Add from a link that says what happened (23 Dec 20:02 to 20:20)

What the owner asked:
- 18:44 and 20:02: the test email reached the widget, "but it's not a real email ... Look at what pros say", then "I just go to settings and sign into my Gmail from there, with no other steps?", so that others can try the app too
- 20:08: "the add from a link button seems broken, I clicked it, and all it did was nothing at all. It didn't even let me try and paste the link I had copied. Just seemed to auto fail" (a Facebook link, with "The page didn't answer").
- 20:12 and 20:15: a Christmas light tour from a Facebook post "as an event ... Complete with the full gps route that I can open in Waze", with the post's Google Maps route link.
- 20:20: Waze can't take several stops from one link, so "keep the full route as a one click Google maps link".

#### Gmail sign-in (GmailSync.java)

Email apps sign in and read the mailbox; notification readers see only what Gmail alerts for. So the widget's email can now come from Gmail itself:
- **Sign in**: Settings, The widget's email, Sign in with Google. Google's own sheet (AuthorizationClient, `play-services-auth` 22.0.0), for Gmail's narrowest read scope, `gmail.metadata` (labels and headers, never an email's words). No password passes through the app, and nothing in the app is secret: Google knows the app by its package name and signing certificate.
- **Read**: `messages?labelIds=INBOX&maxResults=15`, then each message's From and Subject (`format=metadata`), the newest three kept (Primary unless he picks the whole inbox: Social, Promotions, Updates and Forums are skipped by their labels). Already-read messages aren't asked for again (a sealed cache, `gmcache`). They go into the same sealed store as the alerts' emails (`MailListener.putGmail`), so the widget draws them the same way, with Notification access off.
- **When**: a job every 15 minutes or so (`setPersisted`, so `RECEIVE_BOOT_COMPLETED` is new in the manifest), when the app opens (if the last check was over 2 minutes ago), Check now, and at once when Gmail posts an alert (if Notification access is on, `MailListener` calls `GmailSync.soon` instead of reading the alert).
- **Errors in words** (`GMWHY` in tix.js): `unregistered` (Google's DEVELOPER_ERROR: the one-time registration isn't done, or doesn't match the signing key), `cancel`, `denied` (the Gmail box unticked), `net`, `gms`, `again` (Google wants him to sign in again: the widget then says "Sign in to Gmail again" and a tap opens the settings), `apioff` (the Gmail API not enabled in the Cloud project), `busy`, `google`, `shape`.
- **Sign out** revokes the access at Google (`revokeAccess`) and forgets the emails and the cache.
- **The check** shows Gmail's own state when signed in: signed in as, the last check and its result, which emails, instant updates on or off.
- `gmailFake` (test builds only; a release build answers `{"ran":"release"}`) runs made-up Gmail replies through the same steps for the phone test.

**The one-time Google registration (the owner does this once, under his Google account; nobody else ever does it):**
1. console.cloud.google.com: a new project, "Family Events".
2. APIs & Services, Library: Gmail API, Enable.
3. Google Auth Platform: get started as **External**; then Audience, **Publish app** (In production). Not Testing (sign-ins lapse after 7 days), and not Personal mode (only the account that made it could ever sign in, so nobody else).
4. Data access: add the scope `https://www.googleapis.com/auth/gmail.metadata`.
5. Clients, Create client, **Android**: package `app.blackmoor.familyevents`, SHA-1 `76:4C:2F:96:1F:9E:7C:9B:10:9E:15:C1:4E:97:EA:BE:BD:75:3F:84` (the release certificate's public fingerprint, for the key since 2.13.1; its SHA-256 is the 76:A3:… one under Build, test, sign, release).

The app needs nothing from this (no client ID in it), so it can be done before or after an update. Until it's done, Sign in says "Google doesn't know this app yet". Unverified, everyone sees Google's "hasn't verified this app" screen before Allow, and at most 100 new users can sign in. Google's review removes that; it needs a privacy policy page and a verified website and can take months. The security assessment Google requires for restricted scopes applies only when the data is stored on or sent to servers, and here it stays on each phone.

Earlier in this plan (2.12.3) a sign-in was ruled out as needing a security assessment, or a new sign-in every 7 days. Both were wrong for this app: no assessment while the data stays on the phone, and the 7 days apply only to Testing status.

#### Tours (links.js, event.js)

- A Google Maps route has its stops in its address (`/maps/dir/A/B/…`) and their spots in its data (`!3d<lat>!4d<lng>` for each stop, in order). `routeOf` reads them; the API form (`api=1&origin&waypoints&destination`) too. A short link (`maps.app.goo.gl`) is followed by `Sites.fetchLinkInfo` only to its `Location`: the Google page itself is never fetched (`why: route`). A route that ends where it starts is a loop: the last stop goes, and the event ends "back where you start".
- The form shows the stops in order, each renamable (`#lk-stop-i`), and each removable while there are more than two. Where becomes "Starts at" (the first stop).
- The event (`S.mine`, `src: 'U'`) keeps `stops` (name, address or query, spot, note), `loop`, and `route` (the link he gave). Someday keeps them too, and "Pick a day" opens the saved route as it was (`openSaved`), without reading it again.
- The event page's **The route** (`tourBox`): **Whole route in Google Maps** (gold, one tap: the route's own link, or one made from the stops, up to ten points); **Stop by stop in Waze** (his directions app, `navTo` with the stop's spot), which remembers the next stop (`TOUR` in storage) and has Start over; each stop opens on its own too.
- A light tour can have many stops and end back at the start. He adds it by sharing or pasting his route's link (its addresses stay on his phone, never in this repository).

#### Add from a link (links.js, Sites.java)

- Find's Add from a link now opens the sheet with **the link in a box** (the copied link put in, if there is one) and nothing read until **Read it**. 2.3 to 2.12 read the copied link at once and, when that failed, showed only "The page didn't answer" with no way to see, change or try the link. `prompt()` is gone too (a WebView without a prompt handler returns nothing).
- `readLink` answers with what happened (`Sites.fetchLinkInfo`): where it ended, after how many redirects, and why it stopped: `login` (a sign-in page: Facebook's, Instagram's, Google's accounts, any `/login` or `/checkpoint` path), `route`, `http` (the site's status), `loop` (more than 7 redirects), `big`, `net`. A page that arrives but is a sign-in wall (a password box or login form, a bland title, no dates) counts as `login` too.
- The sheet says it in words ("Facebook asked to sign in", "lexfun4kids.com wouldn't share the page", "No answer from …"), with a small line of the facts for passing on, and **Try again**. The box stays editable after a read, with Read this link.
- Facebook shows most posts and events only to people signed in, so a Facebook link mostly ends at Facebook asked to sign in: fill in the form, or share the event's own Google Maps link.

#### Tests and what they found

The phone test, new:
- Add from a link: the box first, nothing read; a link typed in and Read it; a link ending on Facebook's sign-in page (the stand-in's 302); a 403; a route's short link (made-up stops) read as 4 stops ending at the start; renamed, added; its page with the route, the whole route as the route's own link; Stop by stop, then Next is the renamed second stop.
- Gmail: Sign in with Google comes before the alerts; Google's real sheet on the test phone (no account, not registered) answers, the app stays and the page says why; made-up replies: the newest three of Primary with Notification access off, headers only, nothing asked twice, the whole inbox, the API off said in words on the check and Working once it's back; Sign out forgets it all.

Local checks: `fe-local/s213-shots.mjs` (a phone stand-in with Gmail's states, the clipboard and the new readLink answers) draws the email settings (not signed in, Google doesn't know the app, signed in), the check (API off, working), Add from a link (empty, copied link, Facebook, no answer, the owner's route) and the tour's page before and after two stops, at 533 px, with nothing spilling over.

The APK grew from 2.76 MB to 8.6 MB: Google Play services' sign-in library and what it brings. Shrinking it (R8) would need keep rules for every `@JavascriptInterface` method first.

### 2.13.1: two wrong facts, seven bugs, and a new signing key (24 Dec 2026)

Another Claude session took over. Before going on it read all the code and this plan twice and ran every screen, and found 2 wrong facts, 7 bugs and about 15 small things. The owner (24 Dec 14:44): the 2 facts and the 7 bugs are 2.13.1, the small ones go in the next batch, "so make each fix prove itself in the phone test".

**The facts**
1. **The library's holidays** (`ideas.js`, `LIB`). Only Christmas Eve and Christmas were there, so every branch looked open on New Year's Day, and open till 7 PM on New Year's Eve. The library's own list (lexpublib.org/holidays-closures, read 24 Dec 2026, through November 2027): closed New Year's Day, MLK Day, Easter, Memorial Day, Juneteenth, July 4, Labor Day, Thanksgiving, Christmas Eve and Christmas; closing at 5 PM on New Year's Eve and the day before Thanksgiving. A place's closed days (`x`) can now name a holiday that moves (`NAMED`, worked out by `D.holidaysOf`), and `early` holds the days it closes early, each with the minute ("closes early" beside the hours).
2. **Downtown's meters** (`tix.js`, `meterNote`). 2.12 had Monday to Saturday, 9 AM to 9 PM. LexPark's own page (lexpark.org, Rates & Hours, changed 21 Sep 2026, read 24 Dec): Monday to Friday, 9 AM to 7 PM; free on weekends and the city's holidays (Christmas Eve and the day after Thanksgiving are two of them, New Year's Eve isn't); the lot at 168 N Upper St charges at all hours. The note now says why it's free then: a Saturday, a city holiday, after 7 PM.

**The bugs**
1. **False alarms on the morning's check** (`dayof.js`). It read everything on the event's page. Every event page on Lex Fun 4 Kids ends with a line that events can be cancelled, and lists other posts and events beside it, so every plan from there said "Changed". Only the event's own words count now (`D.ownWords`: its calendar file's title and description, the page's title, and the page's own block, Date/Time to Categories). `badNews` also tells more rules from news: "until sold out", "no tickets needed", "sold out last year".
2. **Get tickets went to the listing after that check.** The check kept its own copy of what a page says, without the organizer's ticket page (2.9). `aboutFrom` (core.js) is now the one place that reads it, for the weekly read and the morning's check; a page that doesn't answer, or doesn't say, takes nothing away.
3. **A tour kept in Someday and picked in Decide lost its stops and its route** (`decPlan`; `tourOf` in links.js holds a tour's own parts).
4. **Invitations in Plans** (from Plan the week) said "Not in the listings anymore" and didn't open. Now they say "Invitation, answer by …", and a tap opens the outing (when to leave, what to pack).
5. **A plan with no set time** said "11:59 – 6 PM" and "On now" on Next up. Now "No set time" and "Any time".
6. **The lock screen countdown's Directions** always opened Google Maps on the web. They go through `Nav.java` now, so Waze for him, and a countdown that's showing follows a new pick at once (`Taps.set` → `Countdown.again`).
7. **Reminders after the phone restarts.** Android forgets every app's alarms then (a system update overnight, say), so the morning brief, Leave in 15 minutes, the countdown and How was it's look stayed off until the app opened, or the widget's next refresh, up to about 4 hours later. `Restart.java` (BOOT_COMPLETED; the permission was there since 2.13) puts back what each was last given, with no page and no connection. A brief that came due while the phone was off, or restarted and not unlocked, comes then (up to 3 hours late, once).

**The key.** Changed once, on purpose, on 24 Dec 2026: the owner had a new one made for every version from now on, and installs 2.13.1 fresh (Android won't put it over 2.13; the app's data on the phone goes). Its fingerprints are in three places: the workflow's check, step 3 under Build, test, sign, release, and step 5 of the Gmail registration.

**Tests.** Each fix has its own check in the phone test. The ones on the page were run here on both versions first, and 2.13 fails them; the two that need Android (the countdown's Directions, the restart) could run only on the test phone. The stand-in event pages are laid out like the real site's now (its closing line, other posts and events beside the event, words in scripts), and `/_say` adds what an organizer says today. For Waze, which the test phone doesn't have, `test/standin.sh` makes an app with no code of its own under Waze's name for Android, which takes Waze's addresses. The reminders are checked with a real restart of the test phone, the last thing the test does, with the app not opened. The countdown's button is looked for at the time to leave, with the other notifications cleared: a clock counting down in the open shade never holds still for `uiautomator`, and what it writes then is the last look's.

**The next batch: the small ones** (5 to 10 of them a release, as always)
1. Our week's day icons are rounded squares, not circles (`.wico` is in app.css twice; `.pack` was too, fixed in 2.13.2). On a plan's day, Next up's chip sits right on the title. With big text on a narrow phone, Next up's "1 of 3" stacks, and on an outing with no set time "Today" runs into the ring's car.
2. A free place never says Free on Next up (places have `cost: 0`, not `free`).
3. "Dress for the cold." on a warm day with a chance of rain (places.js).
4. ~~A dot instead of a plus on "Add them".~~ Done in 2.13.2.
5. The outing doesn't see a booking made on the event's page (`bookedOf` looks up by event, not by series).
6. The 24-hour setting isn't followed by the work-day window's ticks, the busy bars, the small Next up widget and the countdown.
7. Our week, Plans and Ideas come back as Now after Android closes the app in the background (`MainActivity` takes only `today`, `explore` and `saved`).
8. Old tab names in the words (Explore, About, Today, Plan tab), and the reminders card still tells 1.12's nudges.
9. What the app knows leaves out the tickets, the widget's emails, location and his links. Clear everything doesn't take Gmail's access back at Google (Sign out does).
10. No tips for what came in 2.12 and 2.13.
11. An invitation on Now's weekend card opens Plan the week, not its outing.
12. The morning's check says "Checked their page … Still on" for events whose page it doesn't read (the library's, his sources', his links').
13. A place's page on a day it's closed still says when to leave, and offers Plan it (the children's museum on a Monday). Shaker Village shows Tuesdays open January to March; it was closed Mondays and Tuesdays then in 2024, 2025 and 2026. March 19, 2027 may be a make-up day at school, not a day off.
14. On Android 12 the widget's swipe cover would crash (`EventsWidget`: `getParcelableArrayList` with a type needs Android 13; lint's one error).
15. For when pairing is on: the ask box shows only once the event is opened again (together.js), "undefined" on Settings after Unpair (shell.js), and her app says the plain window for drive-throughs (feed.js).
16. The README still tells 1.x's files and permissions.
17. Android folds an app's notifications together, so with the morning brief or How was it still there, the countdown's buttons are two taps away on a phone without Live Updates (seen on the test phone, Android 16). Look on his phone first; a group of its own may do it.
18. The phone test skips its tickets step (18 checks) after about 9:30 PM, since it plans an outing for later the same day. Set the test phone's clock to a morning first.

### 2.13.2: ten bugs in how it looks (24 Dec 2026)

The owner (24 Dec 18:32) asked for a full look at every screen and every kind of event. All of them were photographed in Dark, Light and Phone colors and measured, and ten things were plainly broken. The rest of what that look found is about design, and waits for his choice of a new look.

1. **When to book** ("Opens Jan 3", "Book by Monday") was pale green or amber on white in Light and Phone colors. The words take the dark ink of their kind there (`UBAND.*.ink`, `uInk` in week.js; `--ui` in app.css).
2. **The first card under the sky** lost its top edge on any day but today, and so did the notice when the sites don't answer: the painting lay over it (`.hero.painted ~ *`).
3. **The date and the weather** faded into bright clouds in snow, at sunrise and at sunset. Only a daytime sky takes dark words now (`skyTone` in sky.js), and those skies are a little deeper behind the words alone, an oval shade that stops above the farm. Measured on 32 skies at three moments and five widths: 48 lines under 4.5 to 1 before, none now.
4. **Setup's nap times** were the browser's own bare boxes.
5. **The row of days** started at the screen's edge, not in line with the cards (`scroll-padding`).
6. **Find's season chips** had no room at their sides (`.pack` was in app.css twice; the list of things to pack is `ul.pack` now).
7. **Find's "more on other days"** started at the screen's edge.
8. **The icon beside a pick's reason** ("Likely quiet now") didn't show in Light and Phone colors.
9. **A shared calendar file's name** lost its apostrophe, and "&" and arrows too (`icsName` in send.js, `Files.java`).
10. **Getting ready:** "I've got this" ran into the drive time, and "Add them" had a dot in place of its plus (`add` in icons.js).

**Tests.** 13 checks, a step of its own ("ten bugs in how it looks"), one of them reading the phone's own screenshot for how the words stand out from the sky. One of 2.13.1's checks ("no set time" on Now) held only before 6 PM; in the evening it reads the outing's page.

### 3.0: the whole app, redone (25 Dec 2026)

The owner (25 Dec 14:41): "let's do a total app overhaul and call this 3.0 save it into a different folder on GitHub so if I want to go back back I can". Five looks were drawn first (pictures only). He chose the one called Thread: one line on every page, everything on it in order, and color only where it means something. While it was being built (14:48) he asked that the paintings and the work on color, tone, shading and gradients not get lost: they are the ground the design stands on, and the rules are written down in [v3/DESIGN.md](v3/DESIGN.md).

**Where it is.** The folder `v3/` on this branch: its own `app/`, `test/`, `tools/`, `web/` and `DESIGN.md`. The repository's root is still 2.13.2, as it was. Work on 3.x happens in `v3/`; the root changes only if 2.13.2 itself needs a fix.

**Going back.** Each 3.x release posts two files: `family-events.apk`, and `back-to-2.13.2.apk`, which is the root's app built again with a version code one higher (a phone only takes a higher one). Both are signed with the same key and have the same app id, so either goes over the other and nothing is cleared. 3.0 is code 60 and its way back 61, 3.0.1 is 62 and 63, and so on. To come forward again after going back, a new 3.x with a higher code is needed. What the phone keeps stays readable by both: 3.0 only adds (`prefs.bed`, `prefs.home`, a plan's `packX` for things he added to the packing list, a rating's `said`). The phone test does the whole trip: 2.13.2 with everything filled in, 3.0 over it, changes there, 2.13.2 over that, and 3.0 once more; nothing may be lost.

**What changed.** Every page was built again, with everything 2.13.2 could do. In short:

- **Home** is the day as a hill you walk over: the dot is now, plans are bold, the nap violet, her shift tan. Under it one answer ("Leave in 50 minutes. You're home an hour before the nap."), then the rest of the day in order, the best thing for each day ahead, and what's worth knowing later. A tap on the hill shows how much of the day is left. Low on energy: one easy thing, and then it stops.
- **An event** opens on its painting and a sentence that answers (does it fit, when to leave, when you're home), how you get in and how you get there, then how it would go from leaving home to the nap. **A place** is the same page.
- **Find** is a sentence whose words can be changed ("Anything this week for all three of you"), sorted best first, by day, nearest or by kind. Each thing is listed once, with all its dates. What's typed is understood ("free tonight", "quiet Saturday morning").
- **Our week** lays each day down, 8 AM to 8 PM. **Plans** says what's next and what it still needs. **Ideas** is the road from home, nearest to farthest.
- **The outing** is one line from packing to the nap, and it moves along as you go: drive, park, in, home.
- **The widget** is the same hill, painting and answer, in every size. The notifications say the same words.
- **New:** where home is (a part of town, never an address) for real drive times, bedtime, things of his own on the packing list, Undo where something is taken away, places and picks kept clear of the calendar's busy times, seven new paintings (party, horses, nature, a day trip, shops, indoor play, the park) and a cloudy sky.

**The parts** (`v3/app/src/main/assets/`; each file's first lines say what it's for). `ui.js`: the pieces every page is made of and which painting goes with what. `visit.js`: what going would look like, and the answer in a sentence. `home.js`, `event.js`, `places.js`, `find.js`, `map.js`, `week.js`, `plans.js`, `decide.js`, `outing.js`, `after.js`, `tix.js`, `links.js`, `sources.js`, `settings.js`, `year.js`, `send.js`, `together.js`, `tour.js`: the pages. `widgetmodel.js`: what the widget says; `EventsWidget.java` and `Hill.java` draw it. `tools/paint/`: the paintings, as programs (`art.py` makes them all).

**Testing it.** `.github/workflows/family-events-3.yml` runs on every push that touches `v3/`; results land on the branch `family-events-android-3-out`. Words in the commit message: `[build only]`; `[look]` (pictures of the widget, the notifications and a few pages, no checks); `[only: words|words]` (just the steps of the phone test whose names match; never with `[sign]`); `[sign]` (signs, checks the signed app and the way back, and posts the release if everything passes); `[retest <commit>]` (3.8: only the steps that failed in that commit's run, with the first start and the steps they lean on, when the app's code is the same; the rest count as they passed there, so with `[sign]` it can post the release; anything unclear runs the whole test); `[her phone]` (with `[sign]`: her iPhone app moves to this version too). The checks: `test/phone.mjs`, its helpers in `test/lib.mjs`, the stand-in sites in `test/mock.mjs`, the signed app in `test/release.mjs`.

**Her iPhone app** (and the page a shared event opens) stay on 2.13.2 until the owner says otherwise.

**Found and fixed on the way** (things 2.13.2 does too are marked •): picks that clashed with the calendar •; a park suggested minutes before dark •; the same event 9 minutes away on one page and 20 on another; the tabs gone after Android's Back left the big map; a plan with no address given a guessed drive •; tomorrow's easy pick not saying it was tomorrow's; dark status bar signs over a painting in Light.

**Since 3.0, and out with 3.1** (their step in the phone test is "the small leftovers"). What was left of the small ones listed under 2.13.1:

1. Closed by Android in the background, the app comes back on Our week, Plans or Ideas, not on Now (`MainActivity`).
2. A plan taken off and put back still knows it's booked (`bookedOf` goes by series, as the event's page does).
3. The countdown and the small widgets follow the app's own Time setting (`EventsWidget.h24`).
4. The morning's check says "checked their page" only where it read one. For the library and his own sources: "still on their list".
5. What the app knows covers the widget's emails, what he added from links, where home is, and location as it really is.
6. Clear everything takes Gmail's access back at Google first (`GmailSync.giveBack`, 8 seconds at most).
7. Shaker Village in winter: Wednesday to Sunday from early January to late March, as in 2024, 2025 and 2026. Its 2027 dates weren't posted on 25 Dec 2026: look again in January.
8. March 19, 2027 is "Maybe no school": off, unless the district uses it to make up a snow day.

Still open from that list: tips for saved tickets, parking and the emails' cover (10; they come with the new widget); the countdown's buttons folded under the app's other notifications on a phone without Live Updates (17; look on his phone first); the test's tickets step when it's late in the evening (18).

**What's next, planned in full: [v3/plan/](v3/plan/README.md).** The owner, 25 Dec 20:48, asked for the options menu, the widget and every other untouched area to be drawn; at 22:19, for all of it to be saved here "with a very detailed action plan on how to implement all of it". That folder has every picture drawn for 3.0 and since (178), 3.0's own screens to compare with, a page of steps for each part, the order of the releases, the code behind the drawings with starting code for the hard pieces, the research, and how the look came about. In short:

- **[The options menu](v3/plan/1-options.md)** (3.1, released): one screen. The family on the hill, each with a page of what's theirs; five rows; a search that understands "too many alerts"; a problem on top with its fix; holding something changes it where it is. A new option goes inside a page, so the front never grows.
- **[The widget](v3/plan/2-widget.md)** (3.2): the hill, the line and the dial, his to choose, **each with everything today's does**: alarms, calendar, weather, directions, Our week, what's next, the rows, the list, and the emails under a shutter that lets light through when something new has come.
- **[The icon and the opening](v3/plan/3-icon-and-opening.md)** and **[the lock screen](v3/plan/4-lock-screen.md)** (3.3), **[on its side and on the counter](v3/plan/5-on-its-side.md)** (3.4), **[learning the app](v3/plan/6-learning.md)** and **[what other people see](v3/plan/7-what-others-see.md)** (3.5).
- **[Everything else still open](v3/plan/8-everything-else.md)**, gathered from this file: her iPhone app on 3.x, the Google registration, the two phones together, paintings, any town, the small leftovers, the facts to look up by hand.

Work on any of it starts there, and its boxes are ticked there.

### 3.1: the options menu (26 Dec 2026)

Built from [v3/plan/1-options.md](v3/plan/1-options.md); what came out differently is there under "As built". The rules for adding an option are in [v3/DESIGN.md](v3/DESIGN.md), "Settings".

- **`options.js`** has all of it: the list every option lives in (`OPTS`), what each one means for the rest of the app, the front page, the pages, Find a setting, and holding. A new option is one line there plus its own code. `settings.js` keeps Learn the app, About and the setup's form.
- **What's kept, all of it new and optional** (2.13.2 and 3.0 ignore it): in `prefs`: `ages`, `active`, `carnap`, `win`, `duo`, `calput`, `pause`, `brief`, `briefAt`, `leave`, `lead`, `rate`, `plan7`, `open6`, `quiet`, `still`, `far`, `hadCal`, `hadLoc`; stores of their own: `napon` (one day's nap), `hid` (Not for us), `optlog` (changed last), `verAt` (when this phone got each version, for New), `srcAt` (when each source last answered). With none of it set, the app picks what 3.0 picked.
- **Android's side:** `channel`, `channelOpen`, `quiet`, `buzz` and `placed` in `MainActivity.java`; the quiet hours in `Nudge.java`, for what comes with the app closed.
- **Fixed on the way:** a refresh that finished took half-typed text and a drag with it; ages listed in groups were read by the first group only; "How was it?" could come at night with the app closed; on its side, lists didn't line up with their headings.
- **Since 3.1, on the branch and not released:** on an event that doesn't fit, the line about a better day could show only a dot; it says the time now.

### 3.2: the widget (26 Dec 2026)

Part 2 of [the 3.x plan](v3/plan/2-widget.md), with what came out differently under "As built". In short:

- **Three designs, one set of pieces** (`Designs.java`): the header, what comes first, the rows, the shutter, the tall list. Each design only says where they go. The choice is kept per widget (`design:<id>` in the widget's preferences); a widget from before 3.2 becomes the hill by itself, and a new one starts with his last pick.
- **The shutter** (`Shutter.java`) is a picture with real words over it. `seenAt` in the email preferences says what he has seen; what came later is new. A covered widget still has no email word in it anywhere, and the phone test looks.
- **The line's stops** are worked out by the page (`widgetStops`), each with when it shows from and to, so the phone drops what's over between refreshes.
- **Directions** (`EventsWidget.drive`) go through `Nav.java` like everywhere else. Home is only ever Waze's own.
- **Stored, new:** `S.prefs.walarm`, `wopen`, `woff`; `wdes`; on the phone `design`, `design:<id>`, and `seenAt` and `who` with the emails. 2.13.2 ignores all of them.
- **Tests.** A step of its own ("the widget's three designs"): each design at two sizes with everything on it, the shutter opened and shut, the next alarm set with the phone's clock app, the picture and the pick in Settings, press and hold. The email steps now check the light: two new, seen, none new.

### After 2.0 (the owner's questions, 22 Dec)
- **Art from Gemini (09:36):** once everything else is done, Claude writes one detailed prompt (with a guide picture) per piece; the owner brings back the picture; Claude cuts it up, cleans it and wires it in. No words in the art; plain backgrounds to key out; layers animated in code.
- **Any town (09:49; once called 3.0, before 3.0 became the redesign):** a first-run setup (places, permissions, pairing by QR, the children's birth dates kept only on the phone and encrypted, kinds of outings, a radius in miles or drive minutes). The hard part is events anywhere: library calendar systems that many towns share, city calendar feeds, Ticketmaster's free event lookup, OpenStreetMap places and Add from a link, with fewer events in smaller towns. Apps installed from outside Google Play will need a registered developer from 2027 (a free hobbyist account covers a few phones).
- **Widget taps and emails (10:08):** choosing what each widget part opens went into batch 6 (items 10 and 11). Emails on the widget: Gmail lets no other app read mail, so it takes Google sign-in with a read-mail permission, which Google treats as restricted (fine for the owner alone with an "unverified app" warning; other people need Google's review first). A Claude widget with his Gmail connection is the quick route. A cover is a tap away; sliding it like a garage door would need testing, since widgets have only a few built-in effects.
- **How events keep coming (09:55):** the app reads its two sources live on every refresh, 6 weeks ahead, so it doesn't need Claude to stay full. What goes stale by hand: the school calendar (2026–27), this year's light shows, the places' hours. A site redesign needs its reader fixed (batch 6, item 9 makes that visible).

### Honest limits (from the canvas)
- **Her iPhone and the Share menu:** Apple doesn't let Home Screen web apps into the Share menu, so she copies a link, then taps Paste.
- **Hidden dates:** some pages hide their dates from apps, so the app asks for them.
- **Firebase:** anything that crosses phones waits on its setup.
- **Event pages:** the phone reads them itself, like 1.x. Nothing goes through GitHub.
- **The lock screen clock:** the big clock is the phone's own. One line or two, and 24-hour, are set in Wallpaper & style → Lock screen → Clock, and Date & time. The app's own times follow its Time setting.
- **Motion:** widgets can't animate. The wallpaper and Now can.

### Files in 2.0
The page's script is in parts (batch 1). They're classic scripts that share one scope, loaded in order by `index.html`: a top-level `const` in one is seen by the others, so two parts can't use the same name (Our week's view is `ourWeekView`, because `weekView` is Now's This week). Nothing may `return` at the top of a part (the start's background branch is an `else`). Her web app's build copies whatever `index.html` loads, plus `fonts/` and `sky/` (`web/build.mjs`), and its offline list is filled in from the same (`web/sw.js`).

| Part | What it holds |
|---|---|
| `core.js` | the state `S`, the store, the phone's bridge, his calendar, loading the sites, words and cards |
| `look.js` | the three looks (`applyLook`, Phone colors from `FamilyAndroid.palette()`) and the Time setting (`applyClock` → `D.setClock`) |
| `sky.js` | the painted sky at the top of Now (`paintedSky`, `keepSky`): the pictures in `sky/`, made by `tools/paint/` |
| `now.js` | Now (1.x Today): the day, This week, him and the little one, how active; the hero's weather (2.12.2: under the date, the scene below left clear) |
| `next.js` | Next up (`nextCard`), Today at a glance (`glance`), the low-energy day (`lowCard`), Pencil it in (`NEXT_ACTS`) |
| `decide.js` | 2.2: Decide (`optionsFor`, `decideView`), Our week's days (`weekDays`, `openOf`), Move it (`move`), traditions (`tradCard`) |
| `dayof.js` | the day-of check (`dayOfRun`, `dayOfBox`): the morning of a plan, its page read again |
| `find.js` | Find (1.x Explore) and the search; 2.3: places in the search (`placeHits`), the season's picks (`PACKS`) |
| `map.js` | 2.3: the map in Find (`mapPaint`, `mapRefresh`, the pins' card `mapCard`), addresses to points (`whereOf`, `geoRun`, kept in `geo`). Leaflet is in `vendor/` (BSD license, its file beside it), loaded when the map first opens |
| `week.js` | Our week (`ourWeekView`): Saved, Book ahead, her work days |
| `places.js` | the Ideas tab |
| `event.js` | an event in full, as drawn (`sheetView`, `fitAnswer`, the bar `evBar` with Plan it's arrow) |
| `send.js` | Share it or Invite them (`sendSheet`): the words, the calendar file (`icsOf`), the link to the details page (`sendLink`) |
| `links.js` | 2.3: Add from a link (`openLink`, `readPage`: the page's event data, else its words; `linkView`, `lkSave`), the Someday list (`somedayPart`). 2.6: a page of many events offers itself as a source (`manyOf`). 2.13: the link box (`openEnter`, `lkRead`, `clipLink`), why a page won't open (`lkWhy`, `loginWall`), tours (`routeOf`, `lkRoute`, `openSaved`, the event page's route `tourBox`, `tourMaps`, `TOUR`) |
| `feeds.js` | 2.6: his own sources' readers (iCalendar with repeats, JSON-LD, The Events Calendar, Squarespace, Localist), finding a page's events (`findSource`), his rows (`sourceRows`), one event from two sources (`twins`). Pure; loaded right after `data.js` and joins `D` |
| `sources.js` | 2.6: Settings, Event sources and Add a source (`srcsView`, `srcAddView`, `SRC_ACTS`), reading them with each refresh (`readMine`) |
| `together.js` | pairing and asks |
| `plans.js` | plans, Plan my day, Plan the week (1.x check-in), the morning brief and the nudges (`briefOf`, `nudgesOf`) |
| `outing.js` | the outing on one screen (`outingView`: the ring, the steps and their if-thens, Running late, We're leaving), Plan B (`planB`), I've got this |
| `tour.js` | the tour (`TIPS`) |
| `after.js` | plans into his calendar, her days off, How was it |
| `feed.js` | what his phone hands her app, and her app's side |
| `widgetmodel.js` | what the widget shows |
| `tix.js` | 2.12: tickets and booking (`S.tix`, sealed: `tixView`, the viewer `tixShowView`, the plan box `tixBox`), parking (`parkBox`, Overpass, `meterNote`), directions in his app (`navTo`), Settings' Your apps (`appsRows`), the widget's email (`mailSetView`), which calendar (`calPickView`), `TIX_ACTS`; the email check (2.12.3: `mailCheckView`, `MAILWHY`); Gmail sign-in (2.13: `gmailBox`, `GMWHY`, `FEnative.gmail`) |
| `settings.js` | Settings and Learn the app (`PARTS`, `SET_ACTS`) |
| `shell.js` | painting, the tabs (`TABS`), Back, taps (`ACTS`), the start |

- The tabs keep their 1.x keys, so links from the widget, nudges and Back keep working: `today` is Now, `explore` is Find, `plan` is Our week, `ideas` is Ideas. `#saved` opens Our week.
- Settings is `S.info === true` (1.x About), Learn the app `S.info === 'learn'`.
- Colors are variables in `app.css`: `--accent` (what's selected), `--main1`/`--main2`/`--onMain` (the one main button), `--w` and `--deep` (the overlay and backing colors, as RGB, so they flip in the light looks). `html[data-look=light|phone]` sets each look; a part that sits on its own colors (the sky at the top of Now, an event's banner, the picks, the tiles) keeps light words.
- The display face is Space Grotesk (`fonts/`, SIL Open Font License); body text stays Roboto.
- Native: `MainActivity`'s bridge adds `palette()`, `is24()`, `look(k)` (the status bar's signs and the window's color) and `system('wallpaper')`; `RefreshJob`'s adds `is24()`. The widget's clock follows the model's `clk`.
- 2.1 native: `shareFile(subject, text, name, body)` shares the words with the calendar file, through `Files.java`, a provider that isn't exported and hands the file read-only to the app picked; `copy(text)` is the send sheet's Copy.
- The details page a shared event opens is `web/e/` (built into her web app's folder, so it lives at `https://misjif.github.io/family-events/e/`). The event rides in the link after the `#` as base64url JSON: `t` title, `b`/`f` start and end (ms), `a` all day, `w` where, `n` the place it's at, `d` address, `c` cost, `g` ages, `x` a tip, `u` its page, `r` a drive-through, `l`/`y` when they leave and get there (an invite), `h` 24-hour. The page makes its own calendar file and fetches nothing. Her service worker leaves `e/` to the browser.
- 2.2 native: `Countdown.java` (the countdown to leaving: a quiet notification from an hour before, with the next step, Directions and "+10 min"; on Android 16 a Live Update, promoted, with the steps on a `ProgressStyle` bar; the page sets it with `countdown(json)` and takes a "+10" back with `takeLate()`). `SkyWallpaper.java` (the moving wallpaper: `assets/wall/`, painted by `tools/paint/wall.py`, with the clouds, stars, moon, rain and snow of `assets/sky/` moving over it; it reads the weather and sunrise/sunset from the widget's model; ~12 frames a second, 24 in rain or snow, none when unseen, one a minute in Battery Saver or with animations off). Settings' Moving wallpaper calls `setWallpaper()`, Android's own preview. The app asks for `POST_PROMOTED_NOTIFICATIONS` (a normal permission) for the Live Update.
- 2.13 native: `GmailSync.java` (a JobService: Sign in with Google through `AuthorizationClient`, the checks, sign out, `gmailFake` for test builds), `play-services-auth` 22.0.0 in `app/build.gradle.kts` (the app's first library), `RECEIVE_BOOT_COMPLETED` for the persisted check; `MailListener` hands Gmail's alerts to `GmailSync.soon` when signed in and keeps Gmail's list with `putGmail`/`dropGmail`; `EventsWidget.drawMail` shows the emails when signed in or allowed, and "Sign in to Gmail again" when Google asks; `Sites.fetchLinkInfo` replaces `fetchLink` and says what happened (route, login, http, loop, big, net); the bridge adds `gmailState`, `gmailSignIn`, `gmailSync`, `gmailWhich`, `gmailSignOut`, `gmailFake`.
- 2.13.1 native: `Restart.java` (after the phone restarts: `Nudge.again`, `Countdown.again`, `Leave.schedule`); the countdown's Directions go through `Nav.java`.
- Plans can carry `maybe` (penciled in: kept out of the calendar until Make it a yes), `late` (Running late's minutes, for an event; a place's plan moves its own times), `gone` (We're leaving) and `swapped` (Plan B's swap, the old title).

## What the owner asked for, in short

- Her shifts are in his Google Calendar (entries like "Name work"). **Her work days are not whole-day blocks.** On those days family events are *iffy* (yellow) inside a window, **3:00 to 5:30 PM** by default. Outside the window: red, never suggested.
- **He moves the window per day** (a slider) in its own area of the app; events move in and out of iffy live, like a filter.
- **Book ahead:** events that need a sign-up or tickets, and by when, tied to her monthly schedule (the schedule arrives a month at a time; past it, "schedule not out yet").
- **A page for him and the little one:** baby and toddler things during her shifts.
- **The widget** must keep up with every app feature, look like the Claude widget it was copied from, show the time, temperature and forecast, open the phone's alarms from the time, and open the app from everything else.
- **Back swipe** goes to the previous page, never straight out of the app.
- **Weekly picks** (last): a "This week" section always at the top of Today and on the widget, with three picks, each with its own refresh: one family event to book ahead, one outing or day trip for him and the little one (any day that week), and one non-event place from Ideas on one of her days off.
- **Fit for a little one** (21 Dec, after 1.5): a hike isn't a good suggestion with one. Rethink what qualifies as family-friendly.
- **A physical activity gauge** (21 Dec): how active each event or place is (a hike high, a library storytime low), placed where it helps most.
- **The widget catches up with the Claude widget** (21 Dec): all its filters, stars, and the activity level on rows. Its daily refresh task was turned off at his request.
- **Her iPhone, and shared picks** (21 Dec): she picks an event and his phone gets a notification within seconds; he answers yes, no, or with a message; the answer goes back to her; once approved, it is on both Google calendars. And the same the other way. See checkpoint 9.
- **Keep testing lean:** catch errors, but one emulator run per release, and checks only for new parts.
- **2.0** (22 Dec): build the whole Yes list from the canvas, released in batches of 5 to 10 changes (see "2.0: the build").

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

### 4. You and the little one (1.5): released

- A switch at the top of Today: **Family | [name] & me**. On her work days, before the family window starts, it opens on that side by itself; he can flip it, and the flip holds for that day only.
- That side: baby and toddler events (`r.tots`, or library ages "Baby (0-18 months)" / "Toddler (18-36 months)"). Rank the age group he is in now first, from his birth month; mark the other group.
- Fit for the two of them: his own calendar still clashes; her shifts don't matter; **daycare days and hours** (set on the phone) take those hours out, and so does the evening.
- Ideas on that side: places with `tots: true`, no day trips on daycare days.
- Setup card the first time (on the phone only): his name, birth month and year, daycare days and hours.
- Widget: on her work days, a "[name] & me" head with those rows before the iffy family rows.

### 5. Widget match-up (1.5): released

- Put the app's widget next to the Claude widget (`family-4`, the published Claude widget) and close the gaps that RemoteViews allows: same colors and sections. Its filters (All, Weekend, Free, Ages 0 to 3), if they fit. Every app feature: work days, iffy and out, Book ahead, the little one's rows. Time, temperature and forecast at the top.
- Full test sweep, notes, README.
- Not done: the filters (see Next).

### 6. Weekly picks (1.5): released

- A **This week** section, always first on Today and on the widget, with three cards:
  1. **Book ahead:** the top Book ahead item this week (or soonest deadline), on her days off.
  2. **[Name] & me outing:** a day trip or outing for him and the little one, on a day that week that isn't a daycare day (Ideas `tots`, or a baby/toddler event).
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

### 9. Her iPhone and shared picks (decided 21 Dec; step 1 is 1.8)

- **Her app is a Home Screen web app** made from this app's own screens, so no Apple membership: https://misjif.github.io/family-events/ (Safari, Share, Add to Home Screen).
  - `web/build.mjs` makes it from `app/src/main/assets`: it sets `FE_WEB`, adds the manifest, icons, `sw.js` (quick starts) and `web.css` (the iPhone's safe areas).
  - CI publishes it to `family-events/` on `main` after each release posts.
- **A new Firebase project, "Family Events"**, not Repair HQ's, so their data and rules stay apart: Realtime Database (US) and Anonymous sign-in.
  - Its web config is the repository secret `FE_FIREBASE` (the `firebaseConfig = {…}` block from the console). CI writes it to `fe-config.js` for both apps (`web/config.mjs`); without it, pairing stays off.
  - That config is public by nature: every web page that uses Firebase serves it. The database rules and the pairing key keep the data private.
- **Pairing by QR code, the same in both apps** (About → Pair phones): Show my code, or Scan a code with the camera inside the app. Google sign-in can't run in an Android WebView, hence the key.
  - The code is `FAMEV1:` and a 40-character random key (30 bytes, base64url), kept by both phones in localStorage (`fe.pair.key`).
  - Data lives at `fe/<key>`: `members/<device id> = {name, kind: android|web, at}` and `feed = {at, by, json}`.
  - The database rules (Realtime Database → Rules):
    ```json
    {"rules":{".read":false,".write":false,"fe":{"$pair":{".read":"auth != null && $pair.length >= 40",".write":"auth != null && $pair.length >= 40"}}}}
    ```
- **The feed.** His phone can read the event sites and his calendar; her browser can't. So his phone publishes all that her app shows (`feedOf`):
  - the events from today on, their details and booking notes, places, his family-time windows and the child settings;
  - each event's fit mark, only when iffy, out or a clash (with the window and the reason), and her work-day dates. Never calendar titles or times.
  - It publishes on start, after each refresh and from the widget's background refresh (`shareNow`), only when something changed. About 77 KB with the 200 events of a normal week.
- **Her app** listens to the feed (`startFeed`, `applyFeed`), keeps it for offline starts (`feedMeta`), and gets the weather itself. What only his phone can do is hidden there: calendar access, the Family / little one switch, the sliders. Her Plan shows her work days, to read.
- **Step 2 (1.9): asks.** One ask per event, either way, at `fe/<key>/asks/<event id>` (the id made safe for a key: `Pair.safe`). The newest ask or answer wins.
  - The ask holds `{by, name, at, ev (a copy of the event), state: asked|yes|no|said}`. An answer adds `{reply, rby, rname, rat}`, and `seen/<device id>` marks when the asker saw it.
  - The event page's ask box (`askBox`) shows one of three things: Ask, Waiting (with Take it back), or the answer (with Ask again). The other phone gets Yes, No and Message (`askmsg`, Enter sends), and can change its answer later. A yes offers Add to calendar on both sides.
  - Today's Asks card (`asksCard`) lists what needs this phone: an unanswered ask, or an answer not yet seen. Saved lists every ask. The listener (`watchAsks`) redraws the open ask box, or Today and Saved. The asker removes asks for past days (`tidyAsks`).
  - Tested locally with two pages (his app, her web build) and a stand-in for Firebase: pairing by the QR picture, the feed, an ask, a message back, ask again, a yes, seen marks, unpairing. The phone test can't reach Firebase (no internet), so it checks only that nothing breaks.
- **Step 3 (2.0): notifications and both calendars.** The owner chose Firebase pay-as-you-go (Blaze, with a budget alert; the free quotas cover two people).
  - **Sending:** a Cloud Function on `fe/{key}/asks/{id}` sends through FCM.
    - A new ask goes to the other phones in `members`; an answer goes to the asker.
    - Tokens live at `fe/{key}/push/{device id} = {token, kind}`.
  - **Her app (web push):** iOS 16.4 and later, Home Screen only. The permission is asked from a tap (a "Turn on notifications" button in About and on the welcome screen).
    - `getToken` uses the VAPID key and `sw.js`.
    - `sw.js` handles `push` itself: on iOS every push has to show a notification. It also handles `notificationclick`, which opens `#open=<event id>`.
  - **His app (native FCM):** the Firebase Android SDK and google-services.json, written by CI from a secret. A `FirebaseMessagingService` shows the notification, and a tap opens the event (the same deep link as the widget).
  - **Deploying the function:** a deploy from CI needs a service account with many roles (Cloud Functions Admin, Service Account User, Cloud Build Editor, Storage Admin, Service Usage Consumer, API Keys Viewer). That's too much setup, and too strong a key to keep in GitHub. The plan instead:
    - The owner deploys once from Google Cloud Shell, as the project's owner: a few commands to paste (`firebase login --no-localhost`, then `firebase deploy --only functions`) from `functions/` in this branch.
    - The function rarely changes, so this is a one-time step.
  - **Both calendars:** a yes adds the event to his Google Calendar with her as a guest (WRITE_CALENDAR, her address kept on his phone only), so Google puts it on hers.
  - **The owner's setup for this step:**
    - Blaze, with a budget alert.
    - The Web Push key: Cloud Messaging → Web Push certificates, public key → secret `FE_VAPID`.
    - An Android app in the project for `app.blackmoor.familyevents`: google-services.json → secret `FE_ANDROID`.
    - The Cloud Shell deploy.

### Why 12 to 15 exist (21 Dec 16:25 to 16:49)

So that planning the family's time is easier, and shared.

Research behind the design:
- Household thought work has four jobs: anticipating needs, finding options, deciding, and monitoring (Daminger, *American Sociological Review* 2019).
- Help works best at the moment it's needed, where it's needed: what to do, how much time is left, and why it's worth it.

So the app takes over the anticipating and the monitoring:
- one weekly moment to notice (12);
- one screen on the day to follow through (13);
- one button that makes his part visible to her (14);
- a guided tour that teaches it all (15).

Limits on all of it: at most 2 nudges a day, quiet hours (9 PM to 8 AM), every part skippable, no new settings to set up.

### 12. Weekly check-in, rest weekends, Plan my Saturday (1.12)

- **Plans:** `S.plans` holds what the family is actually going to, as opposed to Saved (just interested).
  - Each plan is `{id, src: ev|idea|invite, ref, day, start, end, title, place, kind, at, st: {booked, packed, done}}`.
  - Plans come from:
    - "Plan it" on an event or place page;
    - approving "Plan my Saturday";
    - an ask answered yes;
    - an invitation added in the check-in.
- **This weekend card** (Today, top): the coming Saturday and Sunday. It is one of three things:
  - its plans;
  - "Rest weekend, on purpose ✓" (`S.rest[saturday] = {at}`, with Undo);
  - "This weekend is open", with **Plan my Saturday** and **Keep it empty**.
  A rest weekend counts as planned.
- **Plan my Saturday:** one tap builds a plan for the open day (Saturday, else Sunday). The pick is the best event or place that:
  - fits the family (fit, not too hard for a little one);
  - leaves nap time free (default 12:30–2:30; morning, else after the nap);
  - suits the energy picked;
  - has the lowest hassle.
  It comes with a rain backup (an indoor option near the same time) when it's outdoors or rain is likely. Buttons: Plan it, Another, Keep it empty.
- **Hassle score** (Easy, Some hassle, Big outing): booking needed, drive (day trips), crowds, a nap conflict, cost. The energy question (Low, OK, Good) limits Plan my Saturday: Low means Easy only.
- **Weekly check-in** (`S.info = 'checkin'`, one step a screen, progress dots, every step skippable):
  1. *Your week:* the next 7 days, each marked with her work days, holidays and school breaks, plans and invitations. "+ Something we're invited to" (what, day, time, RSVP by) makes an invite plan with an RSVP reminder.
  2. *Book now:* the red and yellow Book ahead items (up to 3), with Tickets, Booked and Skip.
  3. *This weekend:* the card above, with the energy question.
  4. *Something for her*: an event or place that matches "Things she loves" (a short list he types once, kept on his phone). With no list, it offers to start one.
  5. *Send it:* a short summary goes to her app when paired (`feed.week`, shown on her Today as "The week ahead" until that week ends), or else to the share sheet. Then "Week planned ✓", with a streak of weeks planned (rest weekends count).
  Shown on Today as "Weekly check-in · 5 min" from Sunday until it's done that week. It's also reachable from the Plan tab.
- **Nudges (his phone, Android):**
  - The app works out the next week's nudges (`nudgesOf`) and hands them over with `FamilyAndroid.nudges(json)`. The `Nudge` receiver sets them with AlarmManager (`setAndAllowWhileIdle`, no exact-alarm permission) and posts them on the "Plans" channel (POST_NOTIFICATIONS, asked once from the check-in or Today).
  - The nudges:
    - Sunday 7 PM: the check-in, if not done;
    - Thursday 7 PM: an open weekend, with the actions "Plan it" and "Keep it empty". The second marks the rest without opening the app (prefs `rest`, taken with `FamilyAndroid.takeRest()`).
  - Quiet hours and the 2-a-day cap apply in `nudgesOf`.
  - Her phone's nudges come with step 3 of 9.

### 16. Her days off, Nori, plans into his calendar (1.16; 21 Dec 18:30)

- **A nudge on the widget, beside the picks** (the space at the right of the three picks, which he circled): when none of her days off in the next 10 days has a plan or is kept free on purpose. It stays until he plans something on one of them, or keeps time free on purpose; then that space is blank again, as if nothing were there. The same nudge is a bar on Today, and both open "Her days off": each day off in the next 10 days, with "Plan something" (one pick for that day, as Plan my Saturday does) and "Keep it free", and "Keep them all free".
  - Her days off: from her work days in his calendar (when he has marked her shifts); without them, weekends and holidays. Today counts until 6 PM.
  - Kept free on purpose: `S.off[day]`, and the weekend's rest (`S.rest[saturday]`) counts for both its days.
- **The widget's date opens Nori** (a family calendar app, "Nori - Family AI", `ai.domusnext.nori`). It has no known link to its calendar screen, so a tap opens the app. Without Nori: the Google Calendar app, else this app. On an outing's day the line is the outing, and a tap opens the outing (as in 13).
- **Plans go into his own calendar** the moment he commits: Plan it (event, place, Plan my Saturday, her days off), a yes to her ask, an invitation, Booked. "Not going after all" and the rain switch take the entry back out. The calendar is his Google account's main one (`CalWrite.target`). WRITE_CALENDAR is asked along with reading it; where reading is already allowed, Android grants writing without asking. The app's own reading of his calendar skips its own entries (their ids, `CalWrite.ours`), so a plan never shows as a clash with itself. Plans made before 1.16 go in once it can write. Nori syncs Google Calendar, so with that sync on, the plans show in Nori too.

### 17. "How was it?" only after he leaves (1.17; 21 Dec 18:30)

- No time-based asks any more (the evening nudge and Today's card go). The app asks only when he has been at a planned outing after it started, and then left.
- How: from an outing's start until 3 hours after its end, every 10 minutes or so (a non-exact alarm), the phone's location is checked against the place (Android's own geocoder turns the address into a point; 250 m around it, more for parks). Seen there after the start, then away: a notification, "How was it?", and a card on Today until it's answered.
- Location "all the time" is needed for this with the app closed: asked once, with a line on why, when he first plans an outing. Without it, the app never asks.
- Built: `Leave.java` (the app hands over today's and tomorrow's outings with `FamilyAndroid.leave`, Android geocodes each address once and checks with `setAndAllowWhileIdle` alarms; `takeLeft` hands the app what he left). The test build has `leaveCheckAt(lat, lng)` and `leaveState()` for the phone test. A plan carries `left` (when he left) and `score`; `toRate` only lists plans with `left`.
- The answer: 1 to 10, then a few quick questions: how it was for the little one (loved it, fine, not yet for them), how busy (quieter, as expected, busier), go again (yes, maybe, no). Kept in `S.history`. They count: the score ranks picks (7 and up is liked), "not yet for them" keeps it out of the picks for now, "busier" or "quieter" moves that event's crowd estimate, "go again" brings it back as a tradition.

### 19. Drive-through lights and a better search (1.19; 21 Dec 20:45)

He found no drive-through Christmas lights on Christmas Eve. Southern Lights was in the feed every night (Lex Fun 4 Kids: nightly through Dec 31, closed Christmas Day only), but on her work days it was "out" (the family window ends 5:30 PM, "too close to bedtime"), Today opens on his and the little one's side on her future work days (which only lists baby and toddler events), and the search needed the exact words in order ("christmas lights" never matched "Southern Lights", "holiday lights").

- **Drive-throughs** (`isDrive`: "drive-thru/through/in", "from your car", "Southern Lights", or their details saying so; marked as `r.drive` by `markDrive` in `fresh`): on her work days `fitOf` lets them run 90 minutes past the window (before bed) and asks for half an hour of it, and 45 minutes free in his calendar instead of 90. The iffy line then says "from the car before bed" (`car` in the fit, only when it fits because of that). `kidFit` lets them in (start by 7 PM): "From the car: fine before bed, even in pajamas".
- **Holiday lights** (`D.holidayLights`, source `G`, added by `addLights` at start and at each refresh, never counting as the sites answering): Light Up Lex (Ashland Avenue Baptist Church, Dec 1 to 31, 6 to 10 PM, free, 89.5 FM) and the Fire Station #20 show (from 5:30 PM daily through Dec 31, free, 91.1 FM), from Lex Fun 4 Kids' Holiday Lights Guide; Lights Under Louisville (Nov 13 to Jan 2, 9 AM to 10 PM, Christmas Day 5:30 PM; car passes bought online) as a day trip. Private homes stay on the guide. **Update the dates each November** (`LIGHTS` in data.js).
- **Search** (`D.finder`, `D.hayOf`, `D.whenOf`; `hayFor` caches each event's words): every typed word must turn up, in any order, as a word, a word's start or end, singular or plural, a listed other name (`ALSO`), or with one slip (two in long words) when no event has the word at all. Small words (`STOP`) don't count. A day in it ("christmas eve", "tonight", "saturday", "dec 26", "12/26") picks the day, shown as a chip. With no event having every word, the ones with the most are shown, and it says so; matches on other days or behind filters get a "N more" button (`qwide`).
- Tests: `find-test.mjs` (local, 23 checks: the rule on her work day with a made-up shift, both sides of Today on Christmas Eve, the lights rows, the searches); the phone test adds "show puppet" (any order) and "pupet" (a slip).

### 18. Polishing and error-checking pass (1.18; 21 Dec 20:08)

What was checked: ESLint over the page's scripts and Android lint (both in CI); a sweep of every screen at eight tricky moments (Monday 9:30, Saturday 7:00 and 20:00, Sunday 23:50, Monday 0:05, Friday 17:30 with a calendar, no events at all, the 2027 spring-forward day) for page errors, cut-off text and sideways overflow; the time math across DST, midnight and minutes past 1440; pictures of every screen and the widget; and the tests themselves.

Fixed:
- A planned event already in his calendar showed "Add to calendar", which would add it twice. It now shows "On your calendar" and opens that entry (`calOpen`, which opens only entries the app made: `CalWrite.view`).
- "Going?" and "Planned" now say the plan goes into his calendar.
- Today's date wrapped onto two lines on every phone width: the weekday moved up ("Today · Wednesday"), the date stays on one line.
- The check-in's week showed the same "Winter break" chip on all seven days: now once, on its first day there, with when school is back.
- The location card repeated on every planned event: "Not now" puts it away (`prefs.locNo`); About's Location box stays.
- A plan the calendar wouldn't take was retried at every repaint: now once a session (`calTried`), and again when writing is allowed.
- The 2-wide widget cut off the temperature: the time (26sp), the temperature (22sp) and the weather icon (22dp, Android 12 and newer; hidden on Android 11) are smaller there.
- Lint: an unused helper, a name that hid `cap()`, a bare `FEnative`, an always-true version check, 13 unused drawables, 14 unused colors and 2 unused strings removed; the widget's spacer and two images whose words are set in code are marked as meant.
- Tests: the days-off test had a check that could never fail (`|| true`); it checks for real now. The phone test's outing step quietly did nothing after 9:55 PM; it now runs until 10:55 PM and says SKIPPED (counted in the last line) after that. The made-up calendar entry is a check of its own, so the clash checks can't be skipped without a failure.

Known limits of the tests: the "How was it?" location path is checked through the test build's `leaveCheckAt` hook, not real GPS; her iPhone web app is tested in Chromium, not Safari's WebKit.

### 13. Outing day (1.13)

- On a plan's day, Today opens with the outing card: "Today: <name> · <time> · Leave by <time> (in 1 h 20 min)". It opens the outing screen (`S.info = 'outing'`), which shows one step at a time:
  - Pack: a list built from the kind, the weather, the time of day and a toddler's needs, with checkboxes. All checked marks it packed.
  - Get ready: starts 30 minutes before leaving, with a countdown.
  - Go: directions, and parking notes.
  - There: tickets and the "what to expect" notes.
  - After: two taps.
- **Leave by** = start − drive − 10 minutes (getting a little one into the car). Drive: 20 minutes in Lexington by default, a place's own `drive` for day trips, and a town table for events out of town.
- **What to expect:** indoors or out, how busy, how active, plus his own notes per place (`S.notes[placeKey]`), kept for next time.
- **Tickets:** a link and a confirmation note on the plan.
- **Rain backup:** if rain becomes likely at its time, a banner offers to switch to the backup.
- **Widget:** on the day, the head's day line becomes "Leave in 25 min · <name>", then "Time to leave", then "On now", and a tap opens the outing. Built as the day line, not a new row (the 4 × 3 has no height to spare), and in minutes, not a ticking Chronometer (calmer, as asked for in 11). `EventsWidget.tick` redraws it with a non-waking RTC alarm: when the minute changes in the last hour before leaving, every 5 minutes before that, then at the start and the end.
- **Nudges:**
  - the morning of (8 AM, or 2 hours before leaving if that's later, skipped when that's within 45 minutes of leaving): "Today: <name>", leave by;
  - 15 minutes before leaving;
  - the evening of (7:30 PM, when it ended by 6:30): "How was <name>?" with "Liked it" and "Not really" on the notification (`Nudge` RATE, taken with `FamilyAndroid.takeRates()`).
  - The two a day are picked by what matters most: leaving 1, the check-in and an RSVP 2, the morning of and an open weekend 3, how was it 4. The rest of a day's nudges wait in the app (an unrated outing asks on Today for two days).
- **After the outing** (the evening of, 7:30 PM): "How was <name>?" Two taps (liked it, do it again) go into `S.history`. Liked places rank higher in the picks, and last year's outings come back as traditions in the check-in.

### 14. "I've got this" (1.14)

- A button on any plan. He claims it, and it shows his name. On her side (her app, paired) it shows progress: Planned, Booked (if it needs booking), Packed, Done. The progress comes from Book ahead, the packing list and the outing's end.
- Plans are shared at `fe/<key>/plans/<id>` (title, day, time, place, owner, status), with no calendar entries. Her app lists them on Today ("This weekend") and can claim one too.
- The weekly summary from the check-in rides in the feed (`feed.week`, since 1.12) and shows on her Today. Push to her phone comes with step 3 of 9.
- Built: `pair.js` `planPut` / `planDrop` / `claim` / `plans` at `fe/<key>/plans/<safe id>`: `{id, t, day, s, e, place, need, b, p, d, own}`. His phone writes all but `own` (`syncPlans`, from `paint`, only what changed); either phone writes `own` (`{id, name}`, or null to hand it back). His phone drops nodes for plans it no longer has.
- Small wins: the check-in streak, and "N outings this month".

### 15. Guided tour (1.15)

- Floating bubbles point at each feature (a dimmed page with a lit spot), with Back, Next, "Skip these" and "Turn off tips".
- On by default. The switch is in About ("Show tips"), along with "Replay the tour".
- Each screen's tips show the first time it opens (Today, Explore, Ideas, Plan, Saved, an event page, the check-in, an outing, About). A floating "?" replays that screen's tips while tips are on.
- Tips for new features show once after an update.
- Her app gets its own tips (pairing, asks, plans).
- Written as a table (`TIPS`: screen, target selector, title, text) so each new feature adds its tip.
- Built: `TIPS` rows `{id, s: screen, q: what it points at, w: 'his' | 'web' (one app only), t, x}`, in the order they show. `S.tips = {on, seen: {id: 1}}` (store `tips`). A MutationObserver on `#view` and `#panel` starts a screen's unseen tips 0.8 s after it settles, and moves a tip when a redraw moves its target. A tip whose target isn't on the screen waits for a time it is (the outing card's tip, on the first outing day). Android's Back closes a tip first. 2.7.2: the "?" is `.qbtn`, placed by `tipQ()` into the current screen's top bar (`QAT`: Now's `.hero-acts`, the title of Find, Our week and Ideas, the `.bar2` over an event or a place, else the sheet's `.info-top`), on every screen that has tips, whether tips are on or off; it plays that screen's tips (`tipq`, without the "?" tip itself), and while a tour runs a lit copy (`#tour .tq`) sits over the shade where it is (at the top, if its bar scrolled away), so a second tap stops them. The tip `q-help` (first in `TIPS`) points at it on a first start. 32 px with a 44 px target (an `::after`); `fitDate()` gives Now's date the short month if the "?" leaves it too little room. (It was `#tipq`, floating bottom left over the cards, until 2.7.1.) About has `#tipsbox` ("Show tips", "Play the tour again"). Her app shows tips once paired (its welcome screen explains pairing itself).
- Tests: the phone test checks the tour starts on its first start, then turns tips off so its taps reach the page, and checks the tour in its own last step. The local tests turn tips off with `localStorage['fe1.tips']`, and `fe-local/tour-test.mjs` checks the tour. The release test presses Back twice when a tip is up.

### 11. A calmer widget (21 Dec 15:26): 1.11, and 1.11.1

**1.11.1 (15:58): a tap on the weather opens the Pixel weather app.**
- `EventsWidget.weather()` opens Pixel Weather (`com.google.android.apps.weather`, its launch intent). Without it, a search for "weather" (the Google app shows the forecast). Without that, the app. The manifest's `<queries>` lets the app see both.
- The weather tap no longer refreshes, so the temperature now keeps itself fresh instead:
  - `onUpdate` (every 30 minutes) asks for `RefreshJob` job 3 when `now.at` is over 40 minutes old;
  - job 3 is one request to Open-Meteo's current weather (no page), then `EventsWidget.setNow`.
  - A reading over 3 hours old isn't shown as "now"; the head shows the day's high and says "High".
- The app's model now carries `now.at`.
- The `REFRESH` action stays for old widgets, but nothing on the widget sends it anymore. The test now brings on the background refresh with old data in the model.


He asked for less clutter at the widget's size (4 × 3). Keep the time, the weather and the temperature now, and the three picks. Make the background more see-through. Keep the taps.

What the guidance says, and what follows:

- **Android's widget quality tiers:**
  - "content is cropped" makes a widget low quality, and his was, at the bottom;
  - "Rearrange the layout to show more content as the widget grows. Don't scale text and icons linearly";
  - 48 dp touch targets, enough contrast, the system's corner radius.
- **Apple's guidelines** (they hold on Android too): a widget stays glanceable and focused, and a bigger size adds information rather than stretching a small one.

The design:

- **The head (`w_head.xml`, shared):**
  - the time (42 sp, light) and the temperature now (36 sp, light) with its sky icon;
  - under them, one quiet line: the day (and a holiday or school break), and the weather with high and low.
  - Taps: the time opens the alarms, the weather refreshes (dimmed while it runs, said in its label), elsewhere it opens the app.
- **The picks (`w_pick.xml`):**
  - a small tinted mark, the name, and one colored line: Book ahead's urgency words and day in its urgency color; the other two show their label and day;
  - a quiet refresh glyph (44 dp target) when there's another idea.
  - They share the remaining height (weight), so nothing is cut off, even when a launcher draws the widget shorter than it reports, or with a larger font.
- **Sizes:**
  - COMPACT (under 180 dp): the head only, and a 4 × 1 shows the time and weather alone;
  - STRIP (wide, from 180) and TALL (narrow, 280): the picks in one line each (`w_pick1.xml`);
  - CARDS (wide, from 300, which covers 4 × 3) and TALLW (narrow, 400): two lines each;
  - FULL (wide, from 560, about 4 × 5): `w_root.xml` adds the day's events (always today now), with their filter chip and stars, on the faintest panel.
- **The background:** about 62% to 74% opaque, so the wallpaper shows (`w_bg_top` and `w_bg_deep`), with the system corner on Android 12 and later (`drawable-v31/w_bg.xml`). Soft text shadows keep the words clear.
- **Removed:** the row of days and its arrows (the widget always shows today; the app has every day), the four tip cards, the round refresh button, the nested panels. The model still carries `days` and `tips`.

### 10. Book ahead by urgency (21 Dec 13:34): 1.10

Built as planned below. Where it lives:

- **`data.js`:** `urgencyOf` (bands, leads, chances, reasons), `LEADS` (the seed table) and `SCARCE` (wording that means spots go fast). `learnBook` (history by series, and by title when the title has 3 words or more) and `histOf`.
  - Each lead is scaled by how sure the sell-out is (`.5 + .5 × chance`), by how busy the day looks, and by 1.15 on weekends.
  - The seed table's sources: local listings saying "Santa Trains do sell out" (Bluegrass Railroad Museum on Lex Fun 4 Kids), Keeneland Kids Club holiday events marked sold out in 2023 and 2024 (Macaroni KID Lexington), and breakfasts with Santa with "limited seats". The day counts are estimates.
- **`app.js`:** `UBAND` (names, meanings, colors), `uColor` (deep to light by score), `urgWords`, `bookSort` / `bookGroups`, and `learnBook` (called from `fresh()`, his phone only). This week's book pick ranks by band and score and carries its color (`u`) to the widget, where `EventsWidget` tints the pick's icon and label.
- **Her app** gets `hist` in the feed.
- **Tested:** locally with the saved listings and made-up events (all four bands, sort, learning). On the test phone with the mock (Santa breakfast red, LEGO club yellow, sort, two rules).

The plan as written:

What he asked for:

- The Book ahead list (Plan tab) in four colored sections, most urgent first:
  - **Red:** book now or you may miss it (act within 0–2 days);
  - **Yellow:** book in the next 3–6 days;
  - **Green:** in the next 1–2 weeks (7–20 days, so nothing falls between green and blue);
  - **Blue:** no rush, 3 weeks or more (21 days and up).
- The time to act is not the event's date. It's when spots usually run out, which the date only influences.
  - An event 4 weeks away is red if it usually sells out a month ahead.
  - An event today is blue if it rarely sells out.

The model, in `data.js` next to `bookOf`. Each event gets a book-by day: the day its spots usually run out (its lead before the event). Days left = book-by minus today, and the bands use days left. An event that rarely runs out has no real book-by, so it's blue ("Rarely sells out"), even on its own day. The lead and the chance of running out come from:

- **What the pages say now:**
  - Full, sold out or waitlist: it goes to a gray "Full or closed" section with the waitlist or next date.
  - "Few left", "limited", "selling fast": red.
  - Library sign-up: open, closed, or opening on a day. It's red on the opening day and the day before, because spots go fast.
  - Seats left, where a page shows them.
- **The kind of event:** shows, Santa breakfasts, tea parties, trains, the Nutcracker (`RUSH`) have long leads. Free library programs that need a sign-up fill in days. Drop-ins never run out.
- **How popular:** the crowd estimate (day, hour, school break, holidays, weather), the price, and a small room or venue.
- **History, learned by the app:** at each refresh it saves what it sees. When a series (other dates of the same event, or last year's) showed full or sold out, it notes how many days ahead. That lead is used for the series' next dates, and next year.
  - A short researched table seeds well-known local events (holiday trains, breakfasts with Santa, children's theater). Each value has its source and is marked as an estimate.
- **Each card says why**, for example "Sold out 3 weeks ahead last year", "The library opens sign-up Tue at 9 AM; spots go fast", or "Rarely sells out".

The look:

- **Sections:** each of the four has its color, its name, a count and its meaning in a line.
- **Gradient within a section:** the most urgent card comes first, with its "Book by…" line and edge mark in the deepest shade; less urgent ones are lighter.
- **Kind colors stay:** the date leaf and the kind pill keep the event's own colors. Urgency shows in the left edge, the "Book by" line and the section heads.
- **Words too:** urgency never rides on color alone. Every section and card says it in words, and every color keeps 4.5 to 1 against the card.
- **Sort:** Most urgent first (the default), Least urgent first, or By event date (each card keeps its color). The choice is kept in prefs.
- **Booked and Skip** stay as they are.

Keeping it current:

- Urgency is worked out again at every drawing from the newest data. So each refresh re-sorts and re-colors: the app's own refresh, and the widget's in the background. Events have their own curves, and a "few left" or a new sign-up date moves a card at once.
- The history is saved at each refresh.
- Her app gets the history in the feed (`feedOf`), so both phones show the same colors.
- The widget's Book ahead pick (This week) takes the reddest one and shows its color.

Tests: a few made-up cases in `test/mock.mjs`, checked in `test/phone.mjs`:

- red 4 weeks out, because it sells out a month ahead;
- blue on its own day, because it rarely sells out;
- a library sign-up that opens tomorrow (red);
- a series whose lead was learned from an earlier sell-out.

Plus a look at the screenshot.

## Build, test, sign, release

Branch `family-events-android`; results land on `family-events-android-out`; releases are tagged `family-events-v<version>`.

1. Bump `versionCode` and `versionName` in `app/build.gradle.kts`, `version` in `res/values/strings.xml`, the version in `test/phone.mjs` and `test/release.mjs`. Write `test/notes.md` (the release notes).
2. `git rm dist/family-events.apk`, commit with **`[build only]`** in the message, push. CI builds the unsigned APK only (no emulator).
3. Get `build/unsigned.apk` from the `family-events-android-out` branch. Then `mkdir -p dist` (the `git rm` removed it) and sign: `python3 tools/sign_pem.py unsigned.apk dist/family-events.apk family-events-signing-key-2.pem`. The certificate's SHA-256 must be `76:A3:7C:F7:EE:46:03:6D:14:31:32:0A:F7:BE:E7:BB:9F:64:9F:3B:1E:15:5D:28:0C:CF:3B:4F:CA:D4:3C:6D`.
4. `python3 test/same.py unsigned.apk dist/family-events.apk` must say "same contents". Commit only `dist/family-events.apk` as "Signed APK x.y" and push. CI checks the signature, runs the phone test (`test/phone.mjs` against `test/mock.mjs`) and the signed APK's own test once, and posts the release if all pass.
5. Check the results: `phone/test.txt` on the out branch must end "0 failed". `gh release view` (GraphQL) is blocked in Claude's workspace; use `gh api repos/Misjif/misjif.github.io/releases/tags/family-events-v<version>`.

**Signing in CI instead (`[sign]`, added 24 Dec 2026).** Once the owner has put the key file's whole text (both parts: the private key and the certificate) into the repository secret `FE_SIGNING_KEY` (Settings, Secrets and variables, Actions), steps 2 to 4 become one push: after step 1, `git rm dist/family-events.apk` (if it's there) and commit with `[sign]` in the message. CI builds, signs the build with `tools/sign_pem.py` and the secret, and stops if the certificate's SHA-256 isn't the one in step 3. Then it checks, runs the phone test and posts the release as above. On this route the signed APK is under Releases, and `dist/` stays empty in the repository. `build/signing.txt` on the out branch says what happened. A key whose lines a phone's copy ran together is put right (`whole` in `tools/sign_pem.py`), and one with a part missing is named. `[sign]` with `[build only]` signs and checks, with no phone test and no release. A `[sign]` commit without the secret stops at that step and says so. `[tested <commit>]` works with `[sign]` too: to run the phone test first and release later (2.13.1), push the commit without `[sign]` (with the old APK gone from `dist/`, or its check stops the run), then, once its test has passed, an empty commit `[sign] [tested <that commit>]`; changes to notes (`*.md`) in between don't count. Nobody asks for the key in chat once the secret is in.

Notes:

- **The signing key is never in this repository.** The owner has the file (`family-events-signing-key-2.pem`). A new session asks him to attach it, unless the secret `FE_SIGNING_KEY` is in (above). Sign every version with that same key, or Android won't install it over the old one. **The key was changed once, on purpose, on 24 Dec 2026, for 2.13.1 (a fresh install). From now on, never change it again**, and never ask for the old one (versions up to 2.13 were signed with it).
- A signed commit whose message says `[tested <commit>]` reuses that commit's passed phone test when the code is the same (`test/phone.sh`).
- 3.8: `[retest <commit>]` runs again only the steps that failed in that commit's run (its results stay on the results branch as `runs/<commit>.txt`, the last 15), when the app's code is the same (the test and notes may differ). The phone's clock is pinned to 9:30 AM on the coming Thursday in Lexington (`test/clock.sh`), and the restart step runs only when `Restart.java`, `Nudge.java`, `Countdown.java`, `Leave.java` or the manifest's receivers changed since the last release (`test/phone.sh`); after a restart the pinned clock goes back on as soon as the phone answers. A partial run (`[only: …]`, `[retest …]`) has Android allow notifications and location at its start, which the full test allows in the weekly check-in and in How was it (`test/lib.mjs`).
- Pushes queue, they don't cancel (`cancel-in-progress: false`).
- The widget (1.11): the head and picks at most sizes; the day's events only from 560 dp high. The phone test holds it at 374 × 600 (the list, filters, stars), 374 × 419 and 374 × 326 (4 × 3, calm), and 179 wide (narrow).
- The widget's redraws reuse the views on screen (same layout): a part shown in one drawing stays shown unless the next one hides it. Set each part's visibility on every draw, both ways.
- Her web app: after a release posts, CI builds it (`node web/build.mjs`) and pushes `family-events/` to `main`. The test phone has no internet, so the build checks their Firebase project instead (`web/check-firebase.mjs`: an anonymous sign-in, a write and a delete under a made-up key, and that nobody can list the pairs). The result is `build/pairing.txt` on the out branch. It doesn't fail the build: it checks their setup, not the app.
- `fb.js` and `qr.js` are bundles from `web/vendor/`; see the README to rebuild them.
- `git worktree add` needs a commit that exists locally (`git fetch` of one branch may not update `origin/…`): use the commit's hash.
- On her work days, Today opens on the little one's side; a check that needs the family view taps `.seg.mode [data-m=family]` first.
- The phone's screen dump writes `&` as `&amp;`; `findAll` in `test/phone.mjs` decodes it.
- On a 4 × 4 widget (374 × 419 dp), This week takes about a third: the day's list shows its head and a row or two, and scrolls. Rows below that (her work day's head) are checked in `model()`.
- A commit that changes only PLAN.md or other notes carries `[skip ci]`, so it starts no build or phone test.
- Never change the app id `app.blackmoor.familyevents`.
