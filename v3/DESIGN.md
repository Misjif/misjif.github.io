# How 3.x looks, and why

The rules behind every screen of Lexington Family Events 3.0. The code that carries them out is `app/src/main/assets/app.css` (colors,
type, shapes), `ui.js` (the pieces every page is built from) and `tools/paint/` (the paintings). If a change breaks a rule here, change
the rule on purpose or change the change.

## The idea: one line
Everything a page says hangs on one thin line, in the order you need it: the time on the left, the line, the words. On a day the line is
hours; in the week, days; near home, minutes away; on a place's page, its hours. You read down it and act. Nothing sits in a box just to
be in a box: space, size and the line do the grouping.

- **A shape means you can press it.** Filled and rounded = a button. Underlined = a link in a sentence. Anything else is only words.
- **One main button a screen**, in gold. Everything else is quiet.
- **Say the answer first**, in a sentence: "Leave in 50 minutes. You're home an hour before the nap." The facts come after it.
- **Each thing is listed once** on a page.
- **Three picks, then stop.** No endless lists on Home.

## Type
Inter for reading, Inter Display (the same letters, drawn for large sizes) for headlines. Six sizes only:

| Size / line | Where |
|---|---|
| 34/38 | A page's name |
| 27/32 | The answer: a pick's name, "Leave in 20 minutes" |
| 20/28 | The sentence that answers, section names |
| 17/22 | A thing's name in a list |
| 15/21 | Everything else |
| 13/18 | Labels under numbers and on the ground line. Nothing smaller |

(The number in the middle of the dial is 40.) Numbers in a column are tabular. Lines break where the sentence does (`text-wrap`). Bigger
text in the phone's settings makes everything bigger, and the columns give way before the words do.

## Space
One left edge, 24. Columns: 56 for the time, 40 for the line, the rest for words. 44 between sections, 16 to 24 inside one. Everything
you can press is at least 44 tall.

## Color

### The painting gives the page its color
Each kind of event and place has its own painting, and each painting has one hue (`--h`) and how strong it is (`--c`). The page behind it
is that hue, deep, and it fades down the page, so no two kinds of page feel the same and nothing is flat gray or black:

`oklch(.262 c h)` at the top → `oklch(.232 c h)` at 260 px → `oklch(.172 .03 h)` at 1040 px

| Painting | Hue | Strength | | Painting | Hue | Strength |
|---|---|---|---|---|---|---|
| storytime | 262 | .040 | | party | 292 | .062 |
| shows | 324 | .055 | | horse | 225 | .036 |
| holiday | 205 | .040 | | nature | 178 | .040 |
| make | 245 | .036 | | trip | 278 | .044 |
| moving | 215 | .042 | | shop | 276 | .050 |
| family | 340 | .042 | | play | 356 | .044 |
| drive | 285 | .060 | | park | 238 | .042 |
| sled | 237 | .045 | | the day sky | 240 | .042 |
| museum | 200 | .038 | | dawn and dusk | 294 | .045 |
| train | 352 | .034 | | night 272 .050, snow 243 .050, rain 228 .050 | | |

### Layers, by lightness, never by outlines
In oklch the same step looks the same in every hue. Page .17 to .26, a panel .27, a fill is white at 10% (pressed, 17%), the line is
white at 22%, a hairline 10%. Grays carry a little of the page's hue; a neutral gray next to a tinted page looks dirty.

### Color with a meaning, used only for it, always beside words
| Color | Dark | Light | Means |
|---|---|---|---|
| mint `--yes` | #8CE5BD | #07704A | it works: you'll make it, it fits, it's free that hour |
| coral `--need` | #FFA98C | #B23A0B | it needs you: now, book today, a clash |
| violet `--nap` | #B9ADFA | #6450C8 | sleep: the nap, bedtime |
| tan `--work` | #DDA577 | #94530F | her shift |
| gold `--gold` | #FFC34D | #FFC34D | the one main button, and a star that's on |

On dark they are pale and a little washed, because strong colors buzz on a dark page; on light they are deep. All are at least 4.5 to 1
against their page, and never carry the message alone (color-blind eyes, a phone in the sun).

### Light comes from above
What stands up catches light on top and falls into shade below, as in the paintings:

- **Gold button**: `#FFD071` → `#FFC34D` → `#F9B23C`, top to bottom: lighter and yellower above, deeper and more orange below (light shifts
  toward yellow, shade away from it), a hairline of light along its top edge, and a soft gold shadow under it.
- **Fills**: white 13% at the top to 8% at the bottom, with a hairline of light.
- **Panels** rise out of the page: lighter at the top edge, with a shadow in the page's own hue. No shadow is ever plain black.
- **The nap, the shift, an outing** on a line: a soft gradient along it and a faint glow, so they read as time passing, not as bars.
- **Now** is a dot with a halo. It is the only thing on the line that glows by itself.
- **Gold is the light in the windows.** The house in the sky has lit windows; the main button is that color. That's why there's one.

### Pictures
Paintings are made at three times a phone's width (1344 px) and never enlarged. A painting is whole: it fades into the page at the
bottom, and the words on it sit on its darkest part, with a soft veil under them so they stay readable over a cloud. In lists they are
small, with rounded corners. Skies are deep at the top on purpose, so one light text color reads on every one. In each: warm lights
against a cool field, three depths of trees and hills (each paler and nearer the sky's color), and one thing to look at.

The sky on Home moves: the sun and moon are where they really are over Lexington, clouds drift, rain falls, stars twinkle. When the phone
asks for less motion, it all holds still.

## The three looks
**Dark** is the default. **Light** is the same page turned to day: the same hues at .925 to .974 lightness, deep ink, deep meaning colors.
**Phone colors** takes the wallpaper's own palette for the page, the ink and the main button; the paintings and the meaning colors stay.

## Words
Plain and kind. Whole sentences where a sentence helps. No guilt, no streaks, no exclamation marks. "Kept free, on purpose" counts.

## Settings
Every option is one line in `OPTS` (`options.js`): its name, what it does, its page, how it's read and set, and other words people use for
it. From that line come its row, its place in Find a setting, and "You changed these last". A new one gets `n`, the version it came in, and
says New for two weeks on a phone that had the app before. The rules for adding one:

1. **The front never grows.** Up to five people, five rows, three links, one field. Anything new goes inside a page.
2. **One home for each option.** Finding it, holding something and a link from another page all lead to that one. No second copy.
3. **A row says what it's set to,** in words: "At 8, and when it's time to leave", never "Notifications: on".
4. **Words say what happens,** never how it's built.
5. **Right without touching it.** If most people would change it, the default is wrong.
6. **Problems come up, options stay down.** What needs you is on the front by itself, with the button that fixes it. None of it is ever a
   notification.
7. **Two taps to anything:** front, page, option.
8. **What's locked on one phone never shows on the other.**

Press and hold the nap, the weather, bedtime, "Leave home" or anything in a list to change it right there. A hold is a shortcut: each thing
it does has another way that isn't one.

## The widget (3.2)

- The same dark page (`w_panel`), ink, soft and gold as the app at night, in every look. Gold is for the one thing to do: directions when it's time to go, an empty day off, signing in.
- The slats are the page's own blue (hue 240). Warm light means new mail and nothing else.
- Large type grows with the phone's text size only so far (`hi`): the time and the weather to 1.15, labels to 1.5. Rows go before words get cut.
- What goes first when it's small: the third row, the second, the high and low, the day's name. Never the time, the weather, what's next, the shutter.
- Something to press is 48 points, even where it looks smaller.
