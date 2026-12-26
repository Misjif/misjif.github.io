# 4. The lock screen

Release **3.3**, with [the icon and the opening](3-icon-and-opening.md) (see [the order](README.md#the-order)).

<img src="pictures/screens/lock-screen-morning.jpg" width="200" alt="Lock screen in the morning"> <img src="pictures/screens/lock-screen-nap.jpg" width="200" alt="Lock screen during the nap, in the snow"> <img src="pictures/screens/lock-screen-evening.jpg" width="200" alt="Lock screen in the evening"> <img src="pictures/screens/lock-screen-night.jpg" width="200" alt="Lock screen at night">

**Contents:** [What you get](#what-you-get) · [How it reads](#how-it-reads) · [Where the fence is](#where-the-fence-is) · [Steps](#steps) · [Where it will differ from the drawing](#where-it-will-differ-from-the-drawing) · [Tests](#tests) · [Done when](#done-when)

## What you get

The farm sky wallpaper already moves with the real hour and weather. With this, **the farm's fence is your day**: a lantern stands where now is, the stretch when you're out is lit, the nap is violet. Only you know what it means: there are no words on it, so nobody who picks up your phone can read your plans from it.

The countdown before you leave is already in 3.0 as a notification. It stays, and the drawing shows both together.

The drawing: [board 54](pictures/rest/54-the-lock-screen.jpg).

## How it reads

| | |
|---|---|
| The left end of the fence | 7 AM |
| The right end | 7 PM |
| The lantern | Now. Before 7 AM it isn't there; after 7 PM neither |
| A lit, white stretch | You're out: from leaving to home |
| Violet | The nap |
| A thin light line from the lantern to the right | The daylight that's left |
| Nothing lit | Nothing planned |
| Dark | After bed: the fence is only a fence |

Her shifts aren't on it. They'd take most of the fence most days, and they're on the widget and in Our week.

## Where the fence is

The twelve paintings (`assets/wall/*.webp`) are all 1080 × 2340 with the same fence. Its top rail:

| At | From the top |
|---|---|
| The left edge | 1939 |
| The middle | 1907 |
| The right edge | about 1929, with an oak's trunk in front of it at 990 to 1010 |

- The day goes from 3% to 97% of the width. A curve through those three points is close enough; the lit line is 13 wide and covers the rail.
- `SkyWallpaper` crops each painting to fill the screen, and Home screens may show it wider and slide it. Use the same crop for the fence, so it stays on the rail at any size.
- The trunk: light in front of it would look wrong. Either skip 985 to 1015, or paint the trunk again over the light (a small cut-out from each painting, about 10 KB each). Try the first; it's a gap of 3%.

## Steps

### L1. The data
- [ ] `widgetmodel.js`: a new `day` in the model, `{d, S: [[from, to, 'out' | 'nap']], dark}` for today and tomorrow, from the same code as the hill (`groundOf`). Nothing with a name in it. `EventsWidget` already keeps the model on the phone, and `SkyWallpaper` already reads it for the sky.
- [ ] Our plans' changes redraw it (`toWidget` already runs then).

### L2. The drawing
- [ ] [`Fence.java` is written](drawings/start/Fence.java), and tried on the app's own paintings ([picture](drawings/start/tried-pictures.jpg)). `SkyWallpaper` calls it after the scene and before rain or snow, so weather falls in front of it. It needs `coverX0` kept beside `coverS` and `coverY0` in `cover()`.
- [ ] The daylight left: white, 6 wide, 50%. Out: white, 13 wide, with a dark edge (20 wide, `#101C3C` at 45%, or it's lost on snow) over a soft 36 wide at 22%. The nap: `#B9ADFA`, the same. Each starts and ends 5 minutes inside its time, so two that touch stay two.
- [ ] The lantern: a glow 130 in radius (`#FFF0C8` 95% in the middle, `#FFDD94` 55% at 22%, `#FFD27A` 17% at 55%, then nothing), and a small lantern shape on the rail, 29 wide (`#FFF3D0`, edge `#3A2A12`). Numbers here are in the painting's own pixels.
- [ ] By day the glow is halved, or it looks like a mistake in bright sky. In snow and at dusk it's at full.
- [ ] **It costs no battery:** the fence is drawn into the scene's own picture and only redrawn when a minute has moved it by a pixel (every 45 seconds at most, so once a minute). The 12 frames a second stay for the clouds.

### L3. The switch
- [ ] In Look, under Farm sky wallpaper: "Your day on the fence", new `S.prefs.wfence`, on. "A lantern for now, light for when you're out, violet for the nap. No words."
- [ ] Where it shows: on the lock screen only, or on the Home screen too. From Android 14 the wallpaper can ask which one it's on (`getWallpaperFlags` in [Android's own list](https://developer.android.com/reference/android/service/wallpaper/WallpaperService.Engine)), so the switch gets a second line, "On the Home screen, too" (off: the widget says the same there). On Android 11 to 13 it's on both or neither.

### L4. The notification over it
- [ ] The countdown keeps its look. Check it doesn't cover the fence with one message, and that the fence shows again under two.

## Where it will differ from the drawing

- The clock on his lock screen is his phone's own, with its own size and place. The drawing's clock is a stand-in.
- The lantern moves once a minute, not smoothly.

## Tests

- [ ] *On the rail:* for each of the twelve paintings, a picture with a full day on it, looked at closely, at 1080 × 2340, 1080 × 2400 and 1440 × 3120.
- [ ] *What's lit:* a plan from 10 to 11:30 and a nap from 12:30: the pixels at those places are light and violet, and dark after bed.
- [ ] *Changes:* a plan moved in the app moves on the fence within a minute; put off, it goes.
- [ ] *Switch off:* the wallpaper is exactly 3.0's.
- [ ] *Nothing readable:* the model kept for it has no title, place or name.
- [ ] *Battery:* frames drawn per minute with it on and off, the same.

## Done when

- One look at a locked phone says how long until you go, or that nothing's planned.
- Someone else sees a farm with a lantern.
