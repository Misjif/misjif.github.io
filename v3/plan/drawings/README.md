# The drawing board

Draws a screen **before it's built**, with the app's own pieces: it opens the real app on a stand-in phone in a browser, adds the drawing, and saves a picture. What you see uses 3.0's real type, colors, sky, hill, line and buttons, so moving a drawing into the app is mostly moving code.

## Draw something

It needs Node and Playwright with Chromium. If Playwright isn't installed here, say where it is.

```sh
cd v3/plan/drawings
node draw.mjs 'a-front|w3'              # two screens, into out/
node draw.mjs '^lk-' ../somewhere       # the lock screens, somewhere else
LOOK=light DPR=3 node draw.mjs 'a-sam'  # in the light look, at a phone's sharpness
PLAYWRIGHT=/path/to/playwright/index.mjs node draw.mjs '.'   # all of them, about half a minute
```

Each one is saved as `NAME.png`, and as `NAME-full.png` when it's taller than the screen. It says `OVER` when something runs off the side.

## What's here

| File | What's in it |
|---|---|
| `opts.js` | The options menu: `a-front`, `a-need`, `a-sam`, `a-anna`, `a-you`, `a-notif`, `a-look`, `a-src`, `a-priv`, `a-find0` to `a-find2`, `a-hold`, `a-hold2`, `a-later`, `a-later2`, and the other two ways in, `b-front`, `c-front` |
| `widgets.js` | The widget: `w1` (hill), `w2` (line), `w3` (dial), each also `-open`; `w1-tall`, `w2-out`, `w2-eve`, `w2-night`, `w-small`; the shutter `sh-none`, `sh-new`, `sh-tilt`, `sh-open`; its pages `a-mail`, `a-widget` |
| `more.js` | The icon `ic-line`, `ic-hill`, `ic-house`, `ic-press`; the opening `op-1` to `op-3`; the lock screen `lk-am`, `lk-nap`, `lk-eve`, `lk-night`; on its side `sd-home`, `sd-event`, `sd-stand`; learning `ln-new`, `ln-learn`, `ln-ask`; what others see `ot-text`, `ot-cal`, `her-opt` |
| `m5.css` | Their styles, with the exact sizes and colors |
| `base.js` | What they share, and `m5show(name)`, which puts one on the screen |
| `phone.mjs`, `world.mjs` | The stand-in phone: everything Android would answer, and a made-up week of events. All names are samples |
| [`start/`](start) | Starting code for the trickiest pieces: the option list and its search, holding, the opening, the shutter, the dial, the fence. Each was tried; none is in the app |
| `icon/` | The three icons as SVG, and the suggested one as Android's own files (`icon/android/`): behind, in front, one color, and the opening with the light coming on. Checked as pictures against the drawing; not compiled yet |
| `earlier/` | The code behind the four looks before this ([how we got here](../9-how-we-got-here.md)): the first, Patchwork, Quilt, Thread. **For reference: it doesn't run from here** (it needs fonts and pictures that aren't in this folder) |

## Add a drawing

1. In the file it belongs to, add `M5['a-name'] = { f: () => U.plain('Its title', U.sec('A heading', U.rows([...])), { say: 'One sentence.' }) };`. The pieces are in [`ui.js`](../../app/src/main/assets/ui.js); the rules are in [`DESIGN.md`](../../DESIGN.md).
2. Its size is a phone's, 448 × 998. Add `W` and `H` for another, `free: 1` for something that isn't a page of the app.
3. Draw it in all three looks, and look at it before showing it to anyone.

Keep names made up: Sam, Anna, "B", Grandma. This folder is public.
