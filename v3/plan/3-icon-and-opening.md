# 3. The icon and the opening

Release **3.3**, with [the lock screen](4-lock-screen.md) (see [the order](README.md#the-order)).

<img src="pictures/screens/opening-1.jpg" width="32%" alt="The opening: a white line that is also a house, with a light in it"> <img src="pictures/screens/opening-2.jpg" width="32%" alt="The line stretching into the day's hill"> <img src="pictures/screens/icon-held.jpg" width="32%" alt="What comes up when you hold the icon">

**Contents:** [What you get](#what-you-get) · [The icon](#the-icon) · [The opening](#the-opening) · [Holding the icon](#holding-the-icon) · [Steps](#steps) · [Tests](#tests) · [Done when](#done-when)

## What you get

- **An icon that is the app.** One white line is the hill, and the house on it, with a light in the window. Today's icon is still 2.13's painting.
- **It follows your wallpaper's colors** if you have themed icons turned on.
- **It opens by becoming your day.** The light comes on, the line stretches into today's hill, and the light becomes the dot that says now.
- **Hold the icon** for the one thing you'd want: "Leave at 10, Storytime at Joseph-Beth", with a plan today.

The drawing: [board 53](pictures/rest/53-the-icon-and-the-opening.jpg), which also has the two other icons (the hill, home again).

## The icon

Suggested: **One line**. The files are ready in [`drawings/icon/`](drawings/icon): the three ideas as SVG, and the suggested one as Android's own drawings in [`android/`](drawings/icon/android).

| | |
|---|---|
| Box | 108 × 108. A launcher shows the middle 72 and cuts it to its own shape; everything that matters is in the middle 66 |
| Sky | `#101C50` at the top, `#3D5DB4` at 56%, `#E8A886` at 78% |
| Ground | `#0A1D2A` under the line |
| The line | White, 5.6 wide, round ends: `M-4 79 Q14 71 33 70 V51.5 L54 33.5 75 51.5 V70 Q94 71 112 79`. In the Android file it runs 20 past each edge, so no gap shows when the Home screen tilts it |
| The light | `#FFC34D`, 7 in radius, at 54, 60, with a glow of 30 (`#FFD98A`) |
| One color | The same line and light, the ground at 22%, for themed icons |

**If he picks another:** the hill or home again need their own `android/` files; the rest of this page stays the same.

## The opening

Android 12 and later draws the first moment itself: a background color, and one picture that may move for up to a second. The app takes over from there ([how it works](https://developer.android.com/develop/ui/views/launch/splash-screen)).

1. **0 to 0.7 seconds, Android's part:** the app's blue (`@color/start`, `#0F2737`), the line, and the light coming on. That's `drawings/icon/android/start_icon.xml`.
2. **When the page is ready, the app's part, 0.45 seconds:** the line widens and drops into today's hill, the house folds down into it, the light slides to where now is, and the sky fades in.
3. **Home.**

**It never makes you wait.** Home shows as soon as it's ready. If the page is ready before the light has finished, the rest is skipped.

**Not every time:** only when the app is opened fresh from its icon. Opened from a notification, the widget, a shortcut or a shared link, it goes straight to that page. With animations turned off in Android, or Battery Saver on, it cuts straight to Home.

## Holding the icon

Four at most: that's what most Home screens show ([Android's page](https://developer.android.com/guide/topics/ui/shortcuts/managing-shortcuts)).

| Today | New |
|---|---|
| Pick for me, Get ready to leave, Plan the week, Add from a link | **The day's plan first,** when there's one: "Leave at 10", "Storytime at Joseph-Beth". Then Pick for me, Plan the week, Add from a link |

It says the time to leave and not "in 50 minutes" as drawn, because Android limits how often a shortcut may be rewritten, and a wrong number is worse than none.

## Steps

### I1. The icon
- [ ] Copy `drawings/icon/android/ic_launcher_*.xml` into `res/drawable/`, and `icon.xml` over `res/mipmap-anydpi/icon.xml`. Gradients like these work on every phone the app does (Android 11 and later, `minSdk 30`), so there's nothing to fall back to.
- [ ] Delete `res/mipmap-xxxhdpi/ic_bg.png`, `ic_fg.png`, `ic_mono.png` once nothing uses them (`values-v31/themes.xml` does until I2).
- [ ] The notifications' small pictures (`wi_car`, `wi_sunset`, `wi_mail`) stay: they say what the message is about. Where Android shows the app's own icon beside a message, the new one comes by itself.
- [ ] The web page's and her iPhone app's icons (`web/icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`) from the same drawing: full square, no rounded corners, no see-through parts. Hers changes on her Home Screen only when she adds it again; say so in the notes.
- [ ] Look at it at 48 points on the test phone, over a light and a dark wallpaper, round and square, themed on and off.

### I2. The opening
- [ ] `res/drawable/start_icon.xml` from `drawings/icon/android/`; in `values-v31/themes.xml`, `windowSplashScreenAnimatedIcon` = `@drawable/start_icon`, `windowSplashScreenAnimationDuration` = 700.
- [ ] `MainActivity`: nothing to change about when it ends. It already keeps the first picture until the page calls `ready()`, for 4 seconds at most (the `OnPreDrawListener` in `onCreate`). On Android 12 and later, `getSplashScreen().setOnExitAnimationListener` fades it for 120 ms, so there's no jump to the app's own part.
- [ ] The app's part, in the page: the last lines of `shell.js` ask `A.first()` where to go. Empty means the icon, or coming back; add `A.fresh()`, true only for a new start from the launcher (`onCreate` with no saved state and Android's `MAIN` action). Then: an SVG over Home with the same line, whose points move from the house to the hill's own (`hillOf`), 450 ms, easing out, then it's removed. Home is already drawn under it, and a touch at any moment ends it. [It's written](drawings/start/opening.js), and here are [five moments of it](drawings/start/tried-opening.jpg).
- [ ] Android 11: no picture before the app, only the start color, then the app's part.
- [ ] Time to Home, measured on the test phone before and after, five times each: it may not get slower.

### I3. Holding the icon
- [ ] New in `EventsWidget`'s update (it already has the next plan): `ShortcutManager.setDynamicShortcuts` with one, "Leave at 10", only when there's a plan today that hasn't been left for. Its long name has the plan. It opens Get ready (`page: outing`).
- [ ] It's changed only when the plan or its time changes, never on a timer. `isRateLimitingActive()` true: leave it and try at the next update.
- [ ] `res/xml/shortcuts.xml` keeps pick, week and link; `leave` moves to the one above.
- [ ] After the plan, or when it's put off, the shortcut goes.

## Tests

- [ ] *The icon* is the new one, plain and themed (a picture of the app drawer in each).
- [ ] *Opening from the icon* ends on Home; from a notification, the widget, a shortcut and a shared link, on that page, with no opening over it.
- [ ] *With animations off,* no opening.
- [ ] *Holding the icon:* with a plan today the first line is its time to leave and it opens Get ready; with none, three lines.
- [ ] *From 3.2 to 3.3* the shortcuts he pinned to his Home screen still open.

## Done when

- The icon, the opening and Home are the same picture in three moments.
- Opening the app takes no longer than it did in 3.0.
