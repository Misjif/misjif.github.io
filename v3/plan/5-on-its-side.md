# 5. On its side, and on the counter

Release **3.4** (see [the order](README.md#the-order)).

<img src="pictures/screens/sideways-home.jpg" width="420" alt="Home with the phone on its side"> <img src="pictures/screens/on-the-counter.jpg" width="420" alt="The phone standing on the counter, charging">

**Contents:** [What you get](#what-you-get) · [On its side](#on-its-side) · [On the counter](#on-the-counter) · [Steps](#steps) · [Tests](#tests) · [Done when](#done-when)

## What you get

- **Turned sideways, the app uses the width.** The picture and the answer on the left, the line on the right, so you see both at once. Today it's the upright page with wide margins.
- **Standing and charging, it's a clock with your day on it.** Large time, "Leave in 50 minutes", the weather, and the whole day on the hill. Made for the kitchen counter.

The drawing: [board 55](pictures/rest/55-on-its-side.jpg). Today's: [Home](pictures/now/sideways-home.jpg), [an event](pictures/now/sideways-event.jpg).

## On its side

On his phone that's 998 × 448.

| Part | Size |
|---|---|
| The left side | 470 wide, stays still: the picture (208 to 236 high), the answer under it, the two buttons |
| The right side | The rest: the line, or the rows, and it scrolls |
| The tabs | A column at the right edge, 52 wide, 48 to touch each |
| Around the camera hole and the edges | Already handled: `MainActivity` keeps the page clear of the left and right edges, and tells it how high the bars are (`--safe-t`, `--safe-b`) |

**Which pages:** Home, an event, a place, a plan, a person's page, Our week: anything with a picture and a line. Settings, forms and lists stay one column, 560 wide in the middle, with the tabs in the same column at the right.

**Panels** come from the right side and are 470 wide, as tall as the screen, instead of from the bottom.

## On the counter

Android has a place for this: the screen saver, which shows while the phone charges or sits in a dock ([Android's page](https://developer.android.com/reference/android/service/dreams/DreamService)).

| Part | Size |
|---|---|
| The sky and the hill | 356 of 448 high, the day's stretches and their words at 17 |
| The time | 150, semibold, top left; the day and date under it at 23 |
| What's next | Top right: 36 over 43, then 20 over 29 |
| The weather | 20, with its painted sun |

- **At night** (after bed until 6 AM) it goes to the clock alone, dim and in a warm gray, so it can stand by the bed.
- **Nothing burns in:** everything moves by a few points every minute.
- **Upright** it's the same, stacked: the clock, what's next, the hill along the bottom.
- **Private:** it's shown while the phone is locked, so it says what's next only if he turns that on. Off (as it comes): the time, the weather and the hill's shapes. That choice is in the screen saver's own settings and in Look.

## Steps

### T1. Two columns
- [ ] In `app.css`, a block for `@media (orientation: landscape) and (max-height: 540px)`: `.pg` becomes two columns for pages marked `split`. Today there's one rule for wide screens (`@media (min-width: 640px)`); it stays for tablets.
- [ ] `U.page` (in `ui.js`) takes a page as one piece of HTML today. Let it take two, `U.page([left, right], …)`: upright it joins them, so nothing changes; on its side each goes in its own column.
- [ ] Then give it two in each of these, cut right after the answer and its buttons: Home (`home.js`, five places), an event (`event.js`), a place (`places.js`), a plan and tomorrow (`plans.js`), Our week (`week.js`), the outing day (`outing.js`, `after.js`), a person (`options.js`, from 3.1). A page that still gives one piece stays one column.
- [ ] `gW()` gives the left column's width (470) on its side, so the sky and the hill are drawn for it. It redraws when the phone turns, as it does now. The scroll place on the right is kept.
- [ ] The tab bar as a column, `U.bar`'s buttons at the bottom of the left side.
- [ ] Panels from the right (`.pnl`).
- [ ] With the keyboard up there are 150 points left: Find shows only the field and its first two results.

### T2. The screen saver
- [ ] `DayDream.java`, a `DreamService`: a plain Android view, not the app's page, so it's light. The hill from `Hill.java` (it already draws at any size), the sky from `SkyWallpaper`'s paintings, two `TextClock`s, what's next from the widget's model.
- [ ] In the manifest: a service with `BIND_DREAM_SERVICE`, the `android.service.dreams.DreamService` action, and a `res/xml` file naming its settings page (Look).
- [ ] `setInteractive(true)`: a tap on what's next opens the app at that page (after unlocking); a tap anywhere else wakes the phone, as usual.
- [ ] Redrawn once a minute. "Leave in 50 minutes" counts by the minute, then "Leave now".
- [ ] In Look: "On the counter, while it charges", which opens Android's own screen saver settings (`Settings.ACTION_DREAM_SETTINGS`), because only he can choose it there. One line says what to pick.
- [ ] Its switch, "Say what's next on it", new `S.prefs.dream` (off).

## Tests

- [ ] *Turned:* each of the split pages at 998 × 448 and 800 × 360: the answer and the buttons are on the screen without scrolling, nothing runs off, Back works, and turned back it's where it was. This replaces today's step *the phone turned on its side*.
- [ ] *A panel, sideways:* opens, scrolls to its button, closes.
- [ ] *The screen saver:* started on the test phone (`cmd dreams start-dreaming`, with it chosen), a picture by day, in the evening and at night; the plan's words are absent with the switch off.
- [ ] *Big text* at 130%, sideways.

## Done when

- Sideways, every page shows its answer and its button without scrolling.
- On the counter, the time can be read from across the kitchen.
