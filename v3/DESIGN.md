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
- **One pick on the screen, up to eight behind it, then stop** (three until 3.10; his words: "surely there are more available"). A mix, not the top of a list: `mixOf` in `next.js`. Things that score the same take turns by the half day (`turnOf`), and what was first lately counts less for three days (`ledLess`). No endless lists on Home.

### Her work days and days off (3.11)
"I just need her work days to be more apparent, and not something I have to discover alone, through text."

- **Her day comes first, in one spot.** Every day's second line opens with it (`herDay`, week.js), whatever else the day holds: a small
  briefcase and her hours in tan, a white house and "off" in bold ink, or a dotted ring and "not out yet". Never only a color: a picture and words too.
- **A day off is lit.** `.dlit` is the one panel that isn't something to press: it's her day off, and nothing else gets one. Days off in a
  row share it. A white house (`.hs`) is a day off everywhere: a row, the hill, the calendar.
- **Never guess a day off.** `dayOff` is a day with no shift that comes before her last one in the calendar; after that it's `dayUnk`, "not
  out yet", drawn as dots. While her shifts aren't marked, weekends and holidays stand in, and the page says so.
- **Our week stays seven days in the same layout.** Farther out is Our month (month.js), the other side of the same tab, by the button with
  its name on it. Its three looks (calendar, hills, days off) show the same days and the same facts, and it opens the way it was left.

### Home, four ways (3.12)

- Home answers one question: what now? The sky, its line and one pick are the same in all four; only what's under them changes. The week on a hill is the default, then Tidy (a list), One screen (nothing to scroll) and Boxes. The choice is in Settings, Look, beside the colors, and the two never depend on each other.
- One bar of three sits right under Plan it: Plan a day, Low energy, Empty today (tomorrow after 5 PM). They're the other answers to "what now?", so they never move down the page.
- In every layout her shift comes first on a day, whatever else it holds, and a day after her last known shift says "not out yet".
- One answer: the day the top pick is for shows that same pick in the week.
- Filters don't live on Home. A group of things that don't fit is on that day's own page and in Find.

### A low day, and an empty one (3.13)

- **Nothing to answer first.** One tap and Home is a shorter day. It starts at Stay in, and slides up or down. It ends by itself.
- **A finish line on top.** How long until help, the nap or bedtime, whichever is the next real relief.
- **Each idea says what the grown-up does:** lying down or sitting down. One for lying down is safe with a tired adult beside a toddler: nothing small, hot, wet or high, and nothing to eat.
- **It stops.** No score, no count of low days, no guilt, nothing about screens, and no reminders until tomorrow.
- **Asking for help is one tap, and never automatic.** The words open the phone's own share screen. They never say why.
- **How a low day looks is picked in Settings, Look, and nowhere else.** The low day itself never offers a choice of layouts.
- **An empty day really is empty:** the sky, the shape of the day, and the way back.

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

Why each rule below, with its sources: [`plan/11-color-and-type.md`](plan/11-color-and-type.md) (3.9).

### Bold, italics, capitals
- **Bold is for the one phrase a sentence is about:** the answer first ("You can make it,"), or a key fact ("Closed Mondays."). One bold or
  colored lead a sentence. Bold is semibold, 600. Never bold to sound stronger.
- **A list row's key words** (its time) are ink at 500 (`.kw`): between its name and the rest, without a color.
- **No italics,** anywhere (`em` and `i` are upright): on a screen, and more so with dyslexia, they're harder to read. A quote is in quotation marks.
- **No ALL CAPS** for reading, and **sentence case** for everything the app writes. Inter keeps its own spacing: a little tighter as it grows.
- **No strikethrough** (screen readers don't say it): say what changed in words.
- **A search match is bold ink,** never a color and never a box.

### Underlines
- **Underlined means you can tap it, and nothing else is ever underlined.** Every tap in a sentence has its line, the temperature too.
- **Solid** when a tap goes somewhere or does something; **dotted** (`.a.why`) when it says why: the weather, the crowd.
- The line grows with the text: `max(1px, .07em)` thick and `.26em` below (dotted `max(1.5px, .1em)`, `.3em`), in mute. Where it's the only
  sign, it's 3 to 1 or more against the page: Find's sentence is ink at 42% (Light 65%), coral 62% (78%), mint 50% (78%).
- Focus is a 2 px ring in ink; on a painting it's white, with a dark halo.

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
Each color has one job, and it's always bold and said in words too (color-blind eyes, a phone in the sun).

| Color | Dark | Light | Means, and only this |
|---|---|---|---|
| mint `--yes` | #8CE5BD | #006742 | good news: it works, it fits, you'll make it, it's done, it's on, a yes |
| coral `--need` | #FFA98C | #A83000 | it needs you: do it now or by a deadline; this won't work; something broke or will be lost (every second tap) |
| violet `--nap` | #B9ADFA | #5C47BE | sleep: the nap, bedtime |
| tan `--work` | #C19469 | #562B02 | her shift, wherever it's said |
| gold `--gold` | #FFC34D | #FFC34D (a star that's on: #A06C00) | the one main button, and a star that's on |

- **Plain facts are bold ink,** never a meaning color: "Closed Mondays", "Anna said no", the time to leave, "You gave it 8 of 10".
- **Color only on what differs.** In a list, the rows that work are ink; only a row that won't work (or her shift) has a color. One colored
  phrase a sentence: if two would be, the one that needs you. A stack of deadlines is coral once, the first with its dot. A name is never
  colored. About a tenth of a screen in a meaning color is plenty.
- **New, a search match, a time in a list** aren't news that something works: New is ink on the quiet fill, a match bold ink. A switch
  that's on is mint, as on a phone.
- **One coral for "needs you" dots:** the tab's, Settings' round button's and the line's are all `--need`.
- **Past, off or paused is a step lighter in ink:** ink to soft, soft to mute, a meaning color to soft. Never see-through words; icons and
  the line may fade. (Past days in a month are inactive, and may.)
- **Tan sits a step darker than coral,** so the two differ for color-blind eyes too: lightness is what they go by.

On dark they are pale and a little washed, because strong colors buzz on a dark page; on light they are deep, a step deeper than they
need to be for the sun, and never on a fill. All are at least 4.5 to 1 against their page (Light, 5.3), and never carry the message alone.
When the phone asks for more contrast, soft words come almost to ink.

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
small, with rounded corners. Skies are deep at the top on purpose, so one light text color reads on every one, and when the real sun
sits behind the words at the top it's drawn veiled, as through cloud (3.9). The curved line never hides what the picture is of (3.10): the
farm stands above it, house, hill and fence (`SKYUP` in `sky.js`), and on the widget no words stand over the house. In each: warm lights
against a cool field, three depths of trees and hills (each paler and nearer the sky's color), and one thing to look at.

The sky on Home moves: the sun and moon are where they really are over Lexington, clouds drift, rain falls, stars twinkle. When the phone
asks for less motion, it all holds still.

## The three looks
**Dark** is the default. **Light** is the same page turned to day: the same hues at .925 to .974 lightness, deep ink, deep meaning colors.
**Phone colors** takes the wallpaper's own palette for the page, the ink and the main button; the paintings and the meaning colors stay.

## Words
Plain and kind. Whole sentences where a sentence helps. No guilt, no streaks, no exclamation marks. "Kept free, on purpose" counts.

Say it once (3.10): not "Free" under a heading that says Free, not the same word on every row (the count above says it, and only a row that
differs says so), not what isn't there ("nothing busy to cross"). When two things stand side by side, show only what differs, and what's the
same once under them. Links after a line of facts get their own line.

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
- The email strip has no box and no button (3.10, his words): the cover is the picture, and the whole strip opens it. Its words sit with their middle at 37% of the way across, over a soft shade, never in the middle.
- On a wide hill the high and low stand beside the temperature, small, so nothing covers the house (3.10).
- Large type grows with the phone's text size only so far (`hi`): the time and the weather to 1.15, labels to 1.5. Rows go before words get cut.
- What goes first when it's small: the third row, the second, the high and low, the day's name. Never the time, the weather, what's next, the shutter.
- Something to press is 48 points, even where it looks smaller.

## Any plan, any time (3.15)

- One sheet (`when.js`) for the time of anything: an event, a place, an invitation, a plan of his own. It opens from the time itself, underlined, wherever the plan shows.
- Decided on the merits: a separate planner page would be a fifth place that plans a day, and he has a calendar; a time setting on each page would leave out his own plans and differ page to page.
- It tells, and never stops: when to leave, when you're home, and what's in the way (the nap, her shift, his calendar, a closed door). A time he picked is never moved by the app.
- Save is a button, and Undo comes after. The listing's own time is one tap away.
- An address he types is somebody's home as often as not: the map is asked how far only when he taps Work out the drive.
- A line with two ends: the end nearest the finger moves (`ui.js`), and it's easy to catch a little above or below the line.

## His calendar, both ways (3.16)

- The app's own entries are his to change: deleted there is Not going here, moved there moves here, each said once with Undo. What can't be told (the calendar is off the phone, or still being read in) changes nothing.
- Never put back what he took out. Already on the way: the outing goes on, only its entry is gone.
- A refresh he presses reads his calendar before any site.
- Something called off isn't offered again for that day. Find still has it.
- A change in his calendar reaches the widget with no signal too (`RefreshJob.calendarNow`): it's read on the phone.

## Tickets (3.16)

- Kept first, asked second. A file handed to the app is sealed and on a list before any question; what it is, whose, and which plan come after, whenever he likes. Back never loses one.
- At the door, only the code: found by the app, alone, large, on white, a code a screen, as bright as the phone goes. The whole picture is a tap away. What has no QR code shows as wide as the screen, bigger with two fingers.
- The security chip holds a key, never a picture. Nothing is deleted because a lock won't open: it's tried again, then said, then set aside only if he starts again.
- Say what's happening (Saving 2 of 3) and what went wrong, with what to do instead. Picking nothing isn't a mistake, so it says nothing.
- Undo, not "are you sure". What's removed is really gone a day later.
- A page of tickets that hasn't changed isn't drawn again.
