# 2. The widget

Release **3.2**, out since 26 December 2026: [family-events-v3.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.2). [What came out differently](#as-built). Asked for on 25 Dec 20:48: "For the widget, don't omit functionality, keep the email integration and privacy shutter, also keep the other shortcuts like calendar, alarm, weather, etc. it's ok to revamp the look and what you did looks great, but do a couple more mockups for it."

<img src="pictures/screens/widget-hill.jpg" width="32%" alt="The hill widget"> <img src="pictures/screens/widget-line.jpg" width="32%" alt="The line widget"> <img src="pictures/screens/widget-dial.jpg" width="32%" alt="The dial widget">

**Contents:** [What you get](#what-you-get) · [The drawings](#the-drawings) · [Nothing gets lost](#nothing-gets-lost) · [What each part opens](#what-each-part-opens) · [The shutter](#the-shutter) · [Sizes and colors](#sizes-and-colors) · [Steps](#steps) · [What Android won't do](#what-android-wont-do) · [Tests](#tests) · [Done when](#done-when)

## What you get

- **Three widgets to choose from,** each with everything today's does. **The hill** (3.0's, finished), **the line** (the day hanging from the clock) and **the dial** (the clock inside the day, with five buttons that say what they open). You can have more than one, and each keeps its own choice.
- **The emails behind a real shutter.** Light shows between its slats when something new has come, so you know without reading anything. It opens your way (a tap, the corner or a swipe) and shuts itself.
- **Your next alarm** beside the time.
- **A page where you tap a part of the widget to change that part.**
- **Small ones** from the same pieces: a strip, a bar, a square dial, a square shutter, a row of buttons.

## The drawings

| Board | What it shows |
|---|---|
| [49](pictures/widget/49-three-widgets.jpg) | The hill, the line, the dial |
| [50](pictures/widget/50-the-privacy-shutter.jpg) | The shutter: nothing new, three new, turning, open; and its page |
| [51](pictures/widget/51-what-each-part-opens.jpg) | What each part opens, and the page that changes it |
| [52](pictures/widget/52-the-widget-all-day-and-every-size.jpg) | The same widget all day, tall, and every small size |

Single screens: [`pictures/screens/widget-*`](pictures/screens). Today's, photographed on the test phone: [`pictures/now/widget-*`](pictures/now). The drawings' code: [`drawings/widgets.js`](drawings/widgets.js).

## Nothing gets lost

Everything 3.0's widget does, and where it is in each of the three. This table is the checklist for the test.

| It does this today | The hill | The line | The dial |
|---|---|---|---|
| The time; tap: alarms (his pick of app) | top left | the "now" dot | inside the dial |
| The date; tap: his calendar | under the time | top left | under the time |
| The weather; tap: his weather app | top right | top right | top right |
| The painted sky for the hour and the weather, on or off | behind it | behind the top; the plan's own painting when there's one | inside the dial |
| The day on a line, her shift, the nap, the plan; tap: Our week | the hill | the stops | the ring |
| What's next in a sentence; tap: its page, or Get ready within the hour | under the hill | the stops | beside the dial |
| Plans, picks, something open now; two quick taps swap in another | three rows | after the plan's stops, when there's room | two rows |
| Her days off while nothing's planned | a row | a stop | a row |
| 1 to 3 newest emails, covered; opens by tap, corner or swipe; covers again after 1, 5 or 15 minutes, or never | the shutter | the shutter | the round Email button; the emails open over the rows |
| The cover's there with no email too | yes | yes | yes |
| Sign in to Gmail again, or turn the alerts on | on the shutter | on the shutter | on the button |
| Tall: a list with twelve filters and stars | yes | yes | yes |
| Refresh | tap and hold isn't possible in a widget, so its button stays in the tall one; the short ones refresh by themselves | same | same |
| Light or dark sky behind words, always readable | the darker wash behind the words | same | same |
| Kept right between refreshes: the phone drops what's over | yes | yes | yes |
| Small ones: Next up, Search, Pick for me | stay | stay | stay |

## What each part opens

The five spots are the same in every design: **the time** (alarms), **the date** (calendar), **the weather** (weather app), **the emails** (the email itself, or the email app), **directions** (his maps app). His picks are in `Taps.java` (`date`, `clock`, `wx`, `mail`, `gps`) and don't change.

New with this:
- **Directions** has its own button on the dial, and a gold round button on the line's "Leave home" stop, as on the countdown. It opens the next plan's place in his directions app (`Nav.java`). With no plan ahead, it says "Nothing to drive to yet" and opens Find's map.
- **The alarm beside the time** opens the same place as the time.
- A stop on the line opens what it's about: Get ready, the event, Sam's page for the nap, Our week for her shift.

## The shutter

What it is: slats over the emails, drawn, not a gray box. It says how many, never who.

| State | What you see | When |
|---|---|---|
| Nothing new | Dark slats. "No new email" | Every email came before he last opened it |
| New mail | Warm light between the slats. "3 new" and "Open" | An email's `at` is later than `seenAt` |
| Open | The slats folded at the top, up to three emails, how long until it shuts, and the eye that shuts it now | Until his minutes are up |
| Gmail wants him | "Sign in to Gmail again" in place of the count | `GmailSync.needsSignIn` |
| No access | "Email is off. Turn it on" | `MailListener.allowed` false and not signed in |

- [x] **"New" is a new idea for the widget.** Today it only counts. Keep a time, `seenAt`, in the widget's email settings (`MailListener.prefs`, beside `openAt`): set to now each time the emails are opened or shut. An email is new when its `at` is later. Opening the shutter sets it, so the light goes out. With the swipe, Android never tells the widget that he opened it, so there the light goes out when he taps an email or opens the app.
- [x] **Hidden for real:** as now, a covered widget has no email words in it at all, not even invisible ones. The test looks for them in what the Home screen was given.
- [x] **Just who:** a new choice in "Behind it", for the emails when they're open: who and what about, or just who.

## Sizes and colors

For a widget 408 × 456 on his phone (4 × 5 cells or so). Everything is drawn for the exact size it's shown at (`draw(c, model, id, today, w, h)`), so these are where things start.

| Part | Size |
|---|---|
| Corners | 34 outside, 18 for the shutter |
| The time | 40 over 42, semibold (the line: 50 over 56; the dial: 44) |
| The weather | 28 over 42, with its painted sun at 32 |
| The date, the high and low | 15, 14 |
| The alarm | 14, with its icon at 15 |
| What's next | 27 over 32 semibold, then 16 over 22 |
| Rows | 15 over 21: 50 for the day, the name, what it costs or asks |
| The shutter | 60 high on the hill, 58 on the line. Its two labels: 15 over 22, on a dark patch with 12 corners |
| Each email | 15 over 20 for who, 14 over 19 for what about, 13 for when |
| The dial | 98 from the middle to the ring; the ring is 11 wide, its track 4; it goes 292° from 7 AM to 7 PM, open at the bottom |
| The five buttons | 50 across, 23 icons, 13 for their names |
| Anything to press | 48 at least, even where it looks smaller |

**The shutter's colors,** worked out from the sky's own (`--h` is its hue): slats every 12.6 points, each going from light at its top edge to dark at its bottom (`oklch(.56 .04 h)`, `.43`, `.35`, `.27`, `.23`), 1.6 of gap. Behind them when there's new mail: a glow from `#FFF0CC` through `#FFCB6B` and `#D58A35` to `#5A3A1C`. Nothing new: `#15233c` to `#0b1528`. The time left: `#FFC862`.

## Steps

### W1. The pieces every design shares
- [x] In `EventsWidget.java`, split `draw` into parts that a design puts together: the header (time, alarm, date, weather), the answer, the rows, the emails, the tall list. Nothing looks different yet; the test passes as before.
- [x] `Design`: `hill`, `line`, `dial`, kept per widget in the preferences (`design:<id>`), and `hill` when there's none. When a widget is removed (`onDeleted`), its choice goes too.
- [x] The choice comes from the widget's page in Settings (W9), and from the widget itself when it's added: `android:configure` with `widgetFeatures="reconfigurable|configuration_optional"`, so Android offers it with press and hold too, and adding one never stops to ask ([how it works](https://developer.android.com/guide/topics/appwidgets/configuration); it's for Android 12 and later, so on Android 11 leave `configure` out: a second `res/xml` file in `xml-v31`).

### W2. The next alarm
- [x] `AlarmManager.getNextAlarmClock()`: when it's within 24 hours, "6:30" beside the time, or "6:30 Mon" when it's for another day. No permission is needed.
- [x] A receiver for `android.app.action.NEXT_ALARM_CLOCK_CHANGED` in the manifest redraws the widgets. It's one of the messages an app may still get this way ([the list](https://developer.android.com/guide/components/broadcast-exceptions)).
- [x] Switch: "Next alarm, beside the time", new `S.prefs.walarm` (on).
- [x] Some clock apps report timers or a bedtime as alarms. If it ever says something odd, the switch is there.

### W3. The shutter
- [x] `Shutter.java` draws it as a picture: slats, edge, light, at the widget's exact width (`Bitmap`, one per state, kept like `Hill`'s five). [It's written](drawings/start/Shutter.java); its picture is [here](drawings/start/tried-pictures.jpg). The words on it stay real text, in a layout over the picture, so TalkBack reads them and big text works.
- [x] `seenAt`, and the count of new ones (`Mail.fresh`), in `mailOf`.
- [x] Shut (`mailLines`' first branch) becomes the shutter row, 58 to 60 high, and 40 where there's no room for more. Open: a fold 13 high at the top, the emails, the foot.
- [x] The three ways to open stay as they are: a tap anywhere on it, only the eye in the corner, or a swipe (the two-page list in `mailSwipe`, whose first page is now the shutter). A tap while it's set to corner opens nothing and says so to TalkBack.
- [ ] **Turning:** try a `ViewFlipper` with three frames (shut, half turned, open) shown once when it opens. It's one of the views a widget may use. If his Home screen shows it badly, it opens at once; that's fine too.
- [ ] **The time left:** a `Chronometer` counting down ("0:48") in the foot. A shrinking bar would need a redraw every second, which Android doesn't allow for a widget; draw the bar only at each redraw, or leave it out.
- [x] When it shuts itself, the alarm that redraws it stays as it is (`recoverLater`, never wakes the phone).
- [x] The shutter's page (part of W9): the shutter as it'll look, then Opens with, Shuts again after, How many, Behind it, Where they come from, Not working?

### W4. The hill, finished
- [x] 3.0's hill with the new header (alarm), three rows, and the shutter along its foot. From 176 of sky down to where it is now on a short one.
- [x] Where there's no email connected at all and he turned emails off, the shutter goes and a fourth row takes its place.

### W5. The line
- [x] New in `widgetmodel.js`: each lead gets its stops, `s: [[minutes, icon, title, words, kind, go]]`, made by the same code as the event page's line (`visitOf`): Leave home, the event, Home, Nap or Bed. Once the day is done, tomorrow's, at the same moment Home changes over.
- [x] Layout `w_dayline.xml`: the painting at the top (310 high, fading into the widget's color), the date and the weather on it, the clock as the first stop, then up to four stops, then the shutter.
- [x] Each stop is a row (`w_stop.xml`): 53 for the time, 39 for the line and its icon, the words, and room for the round button. The line itself is a picture per row (solid for the event, violet for the nap, tan for her shift), so it joins up.
- [x] The painting is the event's own from `assets/art/*.webp`, cut to the widget's width and kept (one at a time). No plan: the sky, as on the hill.
- [x] Out: "Head back, in 23 minutes" first. Done for the day: tomorrow.
- [ ] **Within the hour,** the title of "Leave home" counts down with a `Chronometer`, as Next up does.

### W6. The dial
- [x] `Dial.java`: the ring and the face as one picture. [It's written](drawings/start/Dial.java). The day from 7 AM to 7 PM around 292°, open at the bottom; outing white, nap violet, her shift tan; the dot is now. The face is the painted sky, darkened behind the numbers. The time over it is a real `TextClock`, so it's never late.
- [x] The dot moves when the widget redraws: every 30 minutes, at each lead's own times, and whenever the app is used. Between those it can be up to half an hour behind the clock, so the dot has no number next to it.
- [x] Beside it: the weather, then what's next. Under it: two rows, then the five buttons (`w_five.xml`), each with its word under it. The Email button is a small round shutter, with a gold count when there's new mail.
- [x] Pressing Email opens the emails in place of the two rows. The buttons stay.

### W7. Every size
- [x] Each design is drawn for its exact size on Android 12 and later, as now. What drops out first, in this order: the third row, the second row, the high and low, the date's day name. The shutter, the time, the weather and what's next never drop.

| Size | What it is |
|---|---|
| 4 × 1 | The bar: time, date, weather, "10:00 Leave", a round shutter. 82 high |
| 4 × 2 | The strip: a low hill, what's next, a round shutter with the count. 200 high |
| 2 × 2 | The square dial, or the square shutter: "3 new, Open" |
| 4 × 1 | The five buttons alone |
| 4 × 3 to 4 × 5 | The three designs |
| Taller | The same, then "Also today": the list with its filter and stars |

- [ ] The square dial, the square shutter and the five buttons are new entries in Android's widget list (`SmallWidgets.java`, a `res/xml` file each, a preview picture each). Next up, Search and Pick for me stay.
- [ ] Previews in the widget list are pictures of the real thing, made on the test phone.

### W8. Light, phone colors, big text
- [x] The widget stays on its dark, painted ground in every look, as now. In Phone colors, gold takes the phone's accent.
- [x] Big text: at 130% the rows go from three to two and the shutter's "Open" goes, before anything is cut. At 200%, one row.
- [x] TalkBack reads: the time, the alarm, the date, the weather, what's next, each row, then "Emails, covered. Three new. Double tap to show them."

### W9. Its page: tap a part to change it
- [x] The page `widget` in Settings starts with **his widget, as it looks now** (from the app, `widgetPic`), and a gold ring around the part that's chosen. A tap on a part shows that part's choices under it: The time opens (Alarms, Timer, This app, Any app), The date opens, The weather opens, What's next, Emails.
- [x] Under it: Emails, Next alarm, her days off, Something open now, The painted sky, Which design (three pictures, half size).
- [x] With more than one widget on his Home screen, "Which design" shows each by its size: "The big one", "The small one".
- [x] No widget yet: the same page with "Put it on your Home screen" (Android's own pop-up, `requestPinAppWidget`).

New switches: `S.prefs.walarm` (next alarm), `S.prefs.wopen` (something open now), `S.prefs.woff` (her days off on the widget; today it follows `offNudge`). They go to the widget in the model, so it needs no other way to ask.

## What Android won't do

- **Widgets can use only certain views** ([the list](https://developer.android.com/reference/android/widget/RemoteViews)). That's why the hill, the dial and the shutter are pictures with real text over them, and why there's no real animation.
- **The pictures share one budget,** capped by the screen's size. Today's hill is held to 1200 pixels wide for that. The dial (196 points) and the shutter are small; the line's painting is the big one. Test the tall widget with emails open: that's the most at once.
- **It can't redraw every second.** Anything that ticks has to be a `TextClock` or a `Chronometer`.
- **A press and hold belongs to the Home screen,** so nothing in the widget can use it.
- **The world clock** can't be opened directly, only alarms and timers. That choice opens the Clock app.

What widgets are judged by, and this one should pass: [widget quality](https://developer.android.com/docs/quality-guidelines/widget-quality).

## Tests

- [x] *Nothing lost:* the table above, as steps, for each of the three designs. `WidgetLab.java` (the test build's own widget host) gets the designs and the new sizes.
- [x] *The shutter:* nothing new, new, open, shut by itself after a minute, shut early, each of the three ways to open, and that no email word is anywhere in a covered widget.
- [x] *New goes out:* an email arrives, light; opened and shut, no light; another arrives, light.
- [x] *The next alarm:* set with Android's own clock app on the test phone, shows; deleted, gone.
- [x] *All day:* at 9:10, 10:52, 4:41 and 9:36 PM the line shows what the drawings show.
- [x] *Each spot opens* the app he picked, with the stand-ins the test uses now.
- [x] *Memory:* the tallest size with three emails open, in each design, is drawn without Android refusing it.
- [x] *Updating:* a widget placed by 3.0 becomes the hill in 3.2 without being placed again.
- [ ] Look at each design over the twelve wallpapers.

## Done when

- The table under "Nothing gets lost" is ticked for all three designs, on the phone.
- He can switch designs without taking the widget off.
- With an email waiting, someone looking over his shoulder learns only that there is one.

## As built

3.2, 26 December 2026. The code: `Designs.java` (the three designs and the pieces they share), `Shutter.java`, `Dial.java`, `Hill.java` (the hill, and the line's painting), `EventsWidget.java` (what the widget says and what a tap does), `WidgetPick.java` (press and hold, then settings), `widgetmodel.js` (`widgetStops`: the day's stops; `widgetDirs`: where Directions goes), `widgettaps.js` (its page).

**Different from the drawings, and why**

- **The picture in Settings is the real widget.** The app draws it off screen with today in it (`EventsWidget.picture`), so what he picks is what he gets. The time, the date, the weather and the emails on it are outlined; a tap opens that part's own page. One picture and three words to switch it, not three pictures, so the page stays short.
- **Nothing ticks.** "In 50 minutes" is redrawn as the minutes change; there's no running countdown and no shrinking bar on an open shutter, only words ("Covers itself in a minute").
- **The shutter opens at once.** Turning slats (a `ViewFlipper`) weren't tried: it's an extra.
- **A round shutter opens with a tap,** whatever his pick for the wide one: it's too small to swipe, and it is its own corner.
- **Open on the dial,** the emails take the rows' place, and the buttons' too when all of them wouldn't fit otherwise. On a short dial they open beside the clock.
- **"Open" stays on a dark shutter,** so an older email can still be found.
- **What puts the light out:** opening the shutter, or tapping an email. With the swipe the widget can't tell he looked, so there it's only the tap. Reading an email in Gmail itself doesn't do it yet (see below).
- **Directions** have their own button on the line and on the dial, as drawn. The hill has none: a tap on what's next opens its page, which has them.
- **"Head back" has the gold button only with Waze,** which knows his home. The app never does.
- **In the evening** the high and low are tomorrow's, once what's next is tomorrow.
- **Two cells wide,** the line has too little room for its times, so it's drawn as the hill.

**Left for later** (none of it is missed by the three designs)

- [ ] The square shutter and the five buttons as widgets of their own, and pictures in Android's widget list. The pieces exist: `Designs.shutter`, `Designs.five`.
- [ ] An email read in Gmail puts the light out by itself. `GmailSync.run` keeps each email's unread mark from the first time it saw it; one more list call (`messages?labelIds=INBOX&labelIds=UNREAD`) would tell what's been read since. It only matters once he signs in to Gmail in the app.
- [ ] With the swipe: opening the app puts the light out too (`seenAt`, in `MainActivity`).
- [ ] The slats turning as it opens.
- [ ] Timer among the time's picks.
- [ ] The three designs looked at over the twelve wallpapers, on the phone.

**Tools:** the handoff of 26 December has a stand-in that draws the widget with this same Java in seconds, at any size and moment.
