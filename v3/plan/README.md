# The 3.0 plan: what's next, and how to build all of it

Every plan, picture and mockup for Lexington Family Events since 3.0 was first talked about, in one place, with steps for building each part. **Parts 1 to 7, 10 and 11 are built and released** (3.1 to 3.9), 3.10 is a polish of all of it, 3.11 added Our month, 3.12 gave Home four layouts, and 3.13 made the low-energy day a shorter day; the icon and the opening animation wait on him, and so does most of part 8. The newest version is [family-events-v3.13](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.13) (29 Dec 2026; 3.9 opened and ran fine on his phone). What's still to do, in one list: [What's left](#whats-left).

The owner asked for this on 25 December 2026, 22:19: "Save all of this, every talked about plan, photo, mockup, etc. to the 3.0 plan on GitHub with a very detailed action plan on how to implement all of it."

<img src="pictures/screens/settings-front.jpg" width="175" alt="The options menu"> <img src="pictures/screens/widget-dial.jpg" width="175" alt="The dial widget"> <img src="pictures/screens/lock-screen-morning.jpg" width="175" alt="The lock screen"> <img src="pictures/screens/icon-held.jpg" width="175" alt="Holding the icon">

**Contents:** [Getting up to speed](#before-you-start-getting-up-to-speed-without-reading-everything) · [The parts](#the-parts) · [The order](#the-order) · [What waits on the owner](#what-waits-on-the-owner) · [What he asked for](#what-he-asked-for) · [How to build a part](#how-to-build-a-part) · [The rules](#the-rules) · [What's in this folder](#whats-in-this-folder)

## Before you start: getting up to speed without reading everything

The app is about 1.4 MB of its own code, roughly three novels, and this plan and its history add most of another. Reading all of it costs millions of tokens and still doesn't fit in one mind: what's read first gets pushed out. (On 26 Dec 2026 nine helpers read every line at once: about 3 million tokens, for what the steps below give for a few percent of that.) A contractor taking over a house reads the blueprints and the punch list in full, and opens a wall only right before working on it. Do the same:

1. **Read these in full, in this order** (about 100,000 tokens): the handoff page you were given (`START-HERE.md`, outside the repo), PLAN.md's Status table and Next, this page, the part of the plan you're about to build, and [`../DESIGN.md`](../DESIGN.md). PLAN.md's older history only when a question sends you there.
2. **Check where things stand, without reading code:**
   - `gh api 'repos/Misjif/misjif.github.io/releases?per_page=3' --jq '.[].tag_name'`: the newest release.
   - `git log --oneline -5` on `family-events-android`: the branch should be that release, plus notes.
   - `git fetch --depth 1 origin family-events-android-3-out && git show FETCH_HEAD:phone/test.txt | tail -1`: the last phone test ("… passed, 0 failed").
3. **Map the code instead of reading it:** `node v3/tools/index.mjs` lists every top-level name in each file, with its line, in the order the page loads them (about 8,000 tokens). Each file's first lines say what it's for.
4. **Read code only for the step at hand,** in full, right before changing it. To find something, search for its name first.
5. **Let scripts check what scripts can.** The handoff's tools: `dup.sh` (a name defined twice), `scan.py` (private words), the stand-in phone (`t.sh 'step name'`), the widget drawn in seconds (`w.sh`). The phone test runs on GitHub. They cost nothing to run; read only their last lines.
6. **Don't rediscover what's known.** The newest version's entry in PLAN.md says what was fixed and what's still open. Add to it.
7. **Helpers only for separate, narrow jobs,** each given the exact files and the exact question, never "read everything".
8. **Before the chat ends:** tick the boxes here, update [What's left](#whats-left), PLAN.md's Status and Next, and the handoff page, so the next chat starts from there.
9. **When something goes wrong on his phone,** ask him first for Settings, About, **How it started**, **Copy for Claude** (since 3.8). It names the failing step, its error and its line. It found the bug that kept 3.6 to 3.8 from starting, which neither the stand-in phone nor the emulator showed.

## The parts

| | Part | In a sentence | Release |
|---|---|---|---|
| 1 | [**The options menu**](1-options.md) | One screen: the three of you, five rows, and a search that understands you | 3.1, out |
| 2 | [**The widget**](2-widget.md) | Three designs to choose from, the emails behind a real shutter, nothing lost | 3.2, out |
| 3 | [**The icon and the opening**](3-icon-and-opening.md) | An icon that is the app, and it opens by becoming your day | 3.3 |
| 4 | [**The lock screen**](4-lock-screen.md) | The farm's fence is your day, with a lantern for now and no words | 3.3 |
| 5 | [**On its side, on the counter**](5-on-its-side.md) | Two columns when turned; a clock with your day when it stands and charges | 3.4 |
| 6 | [**Learning the app**](6-learning.md) | What's new once, tours as a line, and "how do I…" | 3.5 |
| 7 | [**What other people see**](7-what-others-see.md) | Invitations that look like one, calendar entries that help you leave | 3.5 |
| 8 | [**Everything else still open**](8-everything-else.md) | Her iPhone app, Gmail's registration, the two phones together, paintings, any town, small things, facts to check | When each is ready |
| 9 | [**How we got here**](9-how-we-got-here.md) | The four looks before 3.0, why each was drawn, and what 3.0 kept | Done |
| 10 | [**Parking, baked in**](10-parking.md) | Where to park is part of every plan, with a source behind each fact; his own spots; leave at another time | 3.6 |
| 11 | [**Color and type**](11-color-and-type.md) | Colors that mean one thing each, underlines you can see, and when to use bold, from what the experts advise | 3.9 |

All 178 pictures, with what each shows: [**pictures**](pictures/README.md).

## The order

Five releases, each with 5 to 10 changes and one phone test, as the owner's rule says. After each one he lives with it for a few days before the next starts.

### 3.1: the options menu

**Out since 26 December 2026:** [family-events-v3.1](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.1). It went first because every later part adds options, and they need somewhere to go. [How, and what came out differently](1-options.md#as-built)

- [x] The front on one screen
- [x] A page for each of you
- [x] What needs you, on top, with its fix
- [x] Each notification with its own switch, a pause, quiet hours
- [x] Ages that suit him, how active, naps in the car
- [x] "Not for us", and how far you'd drive
- [x] Plans in the calendar or not; the sky still or moving
- [x] Find a setting
- [x] Hold something to change it, and one day's nap
- [x] The eight small fixes already on the branch

### 3.2: the widget

**Out since 26 December 2026:** [family-events-v3.2](https://github.com/Misjif/misjif.github.io/releases/tag/family-events-v3.2). It's what he sees most, and its page lives in the new menu. [How, and what came out differently](2-widget.md#as-built)

- [x] Three designs, a choice for each widget
- [x] The shutter, with light when there's new mail
- [x] The next alarm, beside the time
- [x] The line
- [x] The dial, with its five buttons
- [x] Every size, from one row high to tall. (The square shutter and the five buttons as widgets of their own are still to do: [what's left](2-widget.md#as-built))
- [x] Its page: tap a part to change it
- [x] Just who, for the emails

### 3.3: the icon, the opening, the lock screen

They're one picture, seen in different places. [How](3-icon-and-opening.md), and [the lock screen](4-lock-screen.md)

- [ ] The icon, in your wallpaper's colors too (not now: he kept the original icon, 27 Dec)
- [ ] The opening that becomes your day (not yet: his call, 27 Dec)
- [x] Holding the icon: when to leave
- [x] The day on the farm's fence
- [x] Its switch

### 3.4: on its side, on the counter

It touches every page's layout, so it goes in once the pages have stopped moving. [How](5-on-its-side.md)

- [x] Two columns
- [x] The tabs down the edge
- [x] Panels from the side
- [x] The clock with your day, while it charges
- [x] The same at night, dim

### 3.5: learning the app, and what other people see

Tips and answers point at real buttons, so they come after the buttons. [How](6-learning.md), and [what others see](7-what-others-see.md)

- [x] What's new, once
- [x] Learn the app as a line
- [x] "How do I…"
- [x] The missing tips
- [x] Every empty page says what goes there
- [x] Pictures on invitations
- [x] Shared links open in the app
- [x] Better words in the calendar
- [x] A reminder when it's time to leave
- [x] A plan opens from the calendar

### 3.6: everything since 3.2, in one update (released 27 Dec: 658 of 658)

He asked (27 Dec) for all of 3.3 to 3.5 to be built, then parking ([10-parking.md](10-parking.md)), his own parking spots and his own leave time, and for one testing and polishing pass before anything goes to his phone. So 3.3 to 3.6 go out together as **3.6** (version code 66, way back 67), and What's new has one entry, "since 3.2".

- [x] 3.2's bugs and the reviews' problems; his three screenshots (the event page's bar, Decide's buttons, the email cover's looks: Frost, Plain, Curtain, Night, Slats)
- [x] Calendars near you to try, on Add a source (seven; DiscoverLexKids' terms forbid use in another app, so it isn't one)
- [x] Leave at another time: the car on the morning's line, the time he sets stays his, and Reset
- [x] Parking P1 to P7, his own spots, and the real-map checks (`node v3/tools/park/check.mjs`: 14 of 14; 11 fail on 3.5's code)
- [ ] He checks the venue picks in [v3/tools/park/picks.md](../tools/park/picks.md) and answers the two parking numbers (5 and 10 assumed)
- [x] The testing and polishing pass, then the release (27 Dec: 658 of 658)

**What the phone test had to learn for 3.6** was done before its release; the list is in this page's git history.

### 3.7: Free and Paid parking, and Going · Maybe · Not going (released 28 Dec: 637 of 637)

- [x] The best Free and the best Paid spot, with the most he'll pay, and a Cost/benefit card only when it matters (27 Dec)
- [x] Going · Maybe · Not going on every plan: one tap, Undo, and Changed your mind? until its day (27 Dec: "a much better more fluid and less confusing way of cancelling an event")
- [x] The trip to 2.13.2 and back ends (his choice: going back is a fresh install of 2.13.2's own release)
- [x] The countdown's 24-hour times as 00:21; the phone test steady at any hour

### 3.8: Plan a day, and How it started (released 28 Dec: 654 of 654)

- [x] Plan a day: any day this week, with only what really works that day (28 Dec: "Change Plan my Saturday to be able to be any day of the week")
- [x] How it started: each start step on its own, the app always opens, About says what happened with Copy for Claude, a watchdog with Start again at 40 s
- [x] The phone test: a pinned clock (a Thursday, 9:30 AM), `[retest <commit>]`, the restart only when its code changed, fewer widget pictures

### 3.9: the start fix, and color and type (released 28 Dec: 655 of 655; 3.8.1 was folded into it, his choice)

- [x] The start fix from his How it started report: parking for a place whose map point wasn't known yet threw, and stopped every screen from drawing since 3.6
- [x] Colors that mean one thing each, deeper in Light, underlines only on what can be tapped, one bold phrase, no italics or capitals for emphasis ([part 11](11-color-and-type.md))

### 3.10: a polish of the whole app (released 28 Dec: 671 of 671)

His words, 28 Dec: "do a UI polishing pass, look at for excess wording, look for missing conveniences, look at text format as well as how UI elements are organized"; the art "is kinda covered up by the UI ... but don't remove the curved timeline"; the widget's emails: "remove the border line box ... and remove the giant "open" button, keep the themed images ... Offset the "no mail" message on the widget a little more, bringing it closer to center but not centered". And at 13:35: "it only ever shows two "events" or ideas or the library as ideas, surely there are more available".

- [x] Home's picks: up to eight, a mix that takes turns (it was two or three: one of each kind, and nine tries that six library branches in a row used up). Tomorrow's follow when little is left today
- [x] The farm stands above the curved line on Home, Our week, Plans and Ideas; on the widget the high and low moved off the house
- [x] The widget's email strip: no box, no Open, tap anywhere, words nearer the middle; all five covers kept
- [x] Each thing said once: parking, Ideas, a plan's calendar line; Cost/benefit shows only what differs
- [x] Pull down for the newest, on any tab; Start over, in Find
- [x] Fixed: a month in lower case under Near; the When to leave panel; Android's Bold text against the widget's names

### 3.11: her work days and days off, and Our month (released 29 Dec: 728 of 728)

Asked for on 29 Dec: "it's hard to tell what days off" she has; "I want the ability to see up to 4 weeks out, not just 1 week in 'our week' But don't mess up 'our week'"; "I just need her work days to be more apparent, and not something I have to discover alone, through text"; and of the three ways Our month was drawn, "perhaps the different styles you just now suggested can all be included somehow? I like it all."

- [x] Her shift said on every work day, kept free or not, plan or not (a day kept free hid it)
- [x] One fixed spot for her: the second line of every day opens with it, beside a small briefcase or house
- [x] Days off lit; days off in a row share one panel
- [x] A house on the hill for each day off, and the sentence at the top names them
- [x] Month, a button beside the ?, and Our month: four weeks as a calendar, Sunday to Saturday
- [x] A day tapped opens right there: her hours, family time, Plan something, Keep it free; days off by stretch
- [x] Never a guessed day off: after the last shift in the calendar, "not out yet"
- [x] The other two ways, by a switch that remembers: a hill for each week, and only her days off (which took in the days off page and the list of all work days)

The rules it goes by are in [`../DESIGN.md`](../DESIGN.md#her-work-days-and-days-off-311).

### 3.12: Home, four ways (released 29 Dec: 760 passed, 0 failed, 2 skipped)

- [x] The week on one hill, a day opened under it (the default), and Tidy, One screen and Boxes; the choice in Settings, Look, beside the colors
- [x] Plan a day, Low energy and Empty today (tomorrow after 5 PM) in one bar, right under Plan it, in all four
- [x] Her shift first on every day, kept free or not; her next days off in the week's first words; "not out yet" after her last shift
- [x] The top pick's day shows the same pick in the week
- [x] Everything else gone from Home: its groups are on each day's own page and in Find; Kids eat free is in Find, under Dinner out
- [x] Later in the order it happens

The rules it goes by are in [`../DESIGN.md`](../DESIGN.md#home-four-ways-312).

### 3.13: a low-energy day, an empty day, Plan a day (released 29 Dec 2026, 10:04 PM (804 passed, 0 failed, 2 skipped))

- [x] One tap and Home is a shorter day, with a finish line; nothing to answer first; off by itself tomorrow
- [x] One easy outing, Stay in, Bare minimum
- [x] About 25 ideas for home, by age, each saying if you'd be lying or sitting down; three for you during the nap
- [x] Easy counts the drive, the activity, the crowd and booking
- [x] A plan already made: keep it, or move it with one tap
- [x] A text for her, in the phone's own share screen; the app sends nothing
- [x] One at a time and A countdown, picked in Settings, Look
- [x] An empty day looks empty, and reminders rest (leaving and an answer due that day still come)
- [x] Plan a day: the week on top, her next day off first when nothing fits today, and Change one thing

- [ ] Paintings for the ideas at home: they use the ones the app has, so some don't match (a Ferris wheel over soft toys)

The rules it goes by are in [`../DESIGN.md`](../DESIGN.md#a-low-day-and-an-empty-one-313).

### 3.14: four repairs (released 31 Dec 2026, 1:31 PM (813 passed, 0 failed, 2 skipped; one check that looked before a slow first start had drawn was rerun))

- [x] What's new shows its words
- [x] The big map's buttons and card are over the map
- [x] One count for the week, each thing once
- [x] A closed place plans its next open day

### 3.15: any plan, any day, any time (built 31 Dec 2026, out inside 3.16)

- [x] One sheet for the time of anything planned: drag, tap, type, another day
- [x] Add a plan of his own on any day, at home or away, or an invitation
- [x] It says what a time means and what's in the way, and never stops him
- [x] The time carries through: leaving, reminders, the widget, his calendar
- [x] Undo after every plan and every swap

The rules it goes by are in [`../DESIGN.md`](../DESIGN.md#any-plan-any-time-315).

### 3.16: his calendar heard, tickets you can rely on (released 31 Dec 2026, 9:24 PM (commit 72812a2, checked again at acd5cd2))

- [x] A plan's entry deleted or moved in his calendar changes the plan, with Undo, at once
- [x] Refresh reads his calendar first, and asks Google for its newest; the widget's runs at once
- [x] What's called off isn't suggested for that day again, and folds away on Plans
- [x] Cancelled listings leave the lists; a plan for one says so
- [x] Booking, saving and showing a ticket are one stop on the event's page
- [x] A picture of a paper ticket, big photos, and an honest way in from Google Wallet
- [x] Pictures no longer go through the security chip; older ones change over by themselves
- [x] Several at once, with progress, and kept before any question
- [x] Each QR code found and shown alone, large, on white; the whole picture a tap away
- [x] Bigger with two fingers, and kept that way
- [x] All tickets on one page, with the ones that have no plan yet
- [x] Remove with Undo; every failure says why and what to do
- [ ] Bar codes that aren't QR codes (movie and airline tickets often have them) aren't found by themselves: they show whole, bigger with two fingers
- [ ] Not measured: how long saving takes on a phone with a real security chip

The rules it goes by are in [`../DESIGN.md`](../DESIGN.md#tickets-316).

### What's left

Checked against the code on 28 Dec 2026, after 3.9 (3.10 to 3.16 changed nothing in this list). **The step lists inside parts 3 to 7 and 10 weren't ticked one by one** when they were built (3.6 and 3.7): read those lists as how each part was meant to be built, not as what's missing. What's missing is here.

**His to decide or do** (nothing below waits for these, except where it says so):
- The parking picks for 17 venues in [`../tools/park/picks.md`](../tools/park/picks.md), and two numbers: how many minutes of walking free parking is worth (5 assumed) and the longest walk with the little one (10 assumed). Both are `PARKASK` in `tix.js`.
- The icon: he kept the original (27 Dec). The three drawn ones are on board 53 if he changes his mind. No opening animation until he says so.
- Gmail's one-time registration ([part 8, B](8-everything-else.md#b-gmail-on-the-widget-the-one-time-registration)); until then the widget's emails come from Android's alerts, which works.
- The Firebase setup, for the two phones together ([part 8, C](8-everything-else.md#c-the-two-phones-together)).
- When her iPhone app may move to 3.x (it's still 2.x; `[her phone]` only when he says).
- Privacy taps only his login can do: make the older public copies private, delete old releases whose text or files still have details, and decide whether to wipe the repo's old history after a private backup.

**Not built yet:**
- The widget ([part 2](2-widget.md#as-built)): the slats turning as the cover opens (no `ViewFlipper` yet); a countdown in the cover's foot ("0:48"); the line's "Leave home" counting down within the hour (only the small Next widget and the countdown notification use a `Chronometer`); real pictures in Android's widget list (they're layouts now, `previewLayout`); the three designs looked at over the twelve wallpapers on a phone.
- Parking ([part 10](10-parking.md)): a "busier than usual" note; the widget's background refresh looking up parking for the week's plans (today that runs only while the app is open); and trying the organizer's-sentence finder (`parkWords` in `tix.js`) on ten real event descriptions (its check uses made-up ones). What parking does today is the 26 checks of `node v3/tools/park/check.mjs`.
- [Part 8](8-everything-else.md): her iPhone app on 3.x, the two phones together, paintings (his Gemini pieces, more kinds of events), any town, and the small ideas at its end (three strengths of color, a photo of where you parked, favorites in Our year, compare two, a press on a fact shows its source).
- The facts to check again each year: hours, prices, school days, and the parking list (the Transit Center garage's prices were expected to change in January 2027).
- Part 9's "What to watch for" questions ([under Thread](9-how-we-got-here.md#4-thread)), to ask him once he's lived with the look.

**The phone test:**
- Three emulators at once would take a run from about 37 minutes to about 15. Offered to him on 28 Dec; not decided.
- `[retest <commit>]` ran the whole test on its first use (8dd7966): `test/phone.sh` runs from `v3/`, and `git ls-tree` read `runs/` from there, so it never found the earlier results. Fixed after 3.9 with `--full-tree`; not yet used on GitHub.
- A look at the checks that lean on the date: the pinned clock covers the hour and the day of the week, not every date (holidays, the turn of the year).
- A shared screenshot can't be handed to the app on the test phone (always skipped). He tries it once on his own.

### Then

Her iPhone app on 3.x, the two phones together, paintings, any town. Each waits on something from the owner. [What, and how](8-everything-else.md)

### Rules for the order

- **A part can move up** if he'd rather have it first. The one real tie: the widget's page (W9) needs the option list (S1), and holding the nap (S12) is best with the new Settings.
- **If a release grows past 10 changes, or drags, split it.** Good places: 3.1 without finding and holding (S10, S12), which then come as 3.1.1; 3.2 with only the hill, the shutter and the alarm (W1 to W4), the line and the dial as 3.2.1.
- **A bug on his phone goes first,** as its own small release, whatever is under way.
- **Version codes:** each release takes two (the second was for the way back to 2.13.2, which ended with 3.7; keep counting by two). 3.6 is 66, 3.7 68, 3.8 70, 3.8.1 72 (never posted), 3.9 74, 3.10 76, 3.11 78, 3.12 80, 3.13 82, 3.14 to 3.16 by one: 83 on, so **the next is 86**. (The app compares versions by number, so 3.10 comes after 3.9: `verN` in `options.js`.) The version is in `app/build.gradle.kts`, `res/values/strings.xml`, the test's `p1` part and `test/release.mjs`, `test/notes.md`, What's new (`NEWS` in `options.js`) and the stand-in phone's `fake.mjs`.

## What waits on the owner

**To choose, before anything is built.** The suggestion is what gets built if he says "go with yours".

- [x] The way into Settings: **by who it's about** (suggested, and built in 3.1), by the time of day, or in a few sentences. He can still have either of the other two: only the front page would change. [Board 43](pictures/options/43-options-three-ways-in.jpg)
- [x] The widget: **all three, to choose from** (suggested, and built in 3.2: "Yes go ahead, give the options a widget choice"). [Board 49](pictures/widget/49-three-widgets.jpg)
- [ ] The icon: **One line** (suggested), the hill, or home again. [Board 53](pictures/rest/53-the-icon-and-the-opening.jpg)

**To do, whenever he likes.** Nothing above waits for these.

- [x] Install 3.2, pick a widget, and say what's wrong or missing (done: that became 3.6 to 3.9).
- [ ] The one-time Google registration, so Gmail can feed the widget: [five steps](8-everything-else.md#b-gmail-on-the-widget-the-one-time-registration).
- [ ] Say when her iPhone app may move to 3.x: [how](8-everything-else.md#a-her-iphone-app-on-3x).
- [ ] The Firebase setup, for the two phones together: [the steps](8-everything-else.md#c-the-two-phones-together).

## What he asked for

In his words, so nobody has to guess later. The whole history before 3.0 is in [`PLAN.md`](../../PLAN.md).

| When | What |
|---|---|
| 24 Dec 18:32 | "take a full polishing pass of the app, every single screen … leave no stone unturned" |
| 24 Dec 19:49 | Some functionality "seemed lost rather than optimized to be presented in a better way", and color was lost. Break it up "in intelligent ways" |
| 25 Dec 10:45 | Start over from the app as it is: "small changes BIG impact" |
| 25 Dec 12:59 | "the main thing is the home page", then the events, the search, and the other main areas |
| 25 Dec 14:41 | "let's do a total app overhaul and call this 3.0 save it into a different folder on GitHub so if I want to go back back I can" |
| 25 Dec 14:48 | "Don't lose the high quality (ish) artwork", nor the work on color, tone, gradients and shading |
| 25 Dec 20:48 | The options menu "needs to be less confusing … and accommodate more future options too". The widget: "don't omit functionality, keep the email integration and privacy shutter, also keep the other shortcuts like calendar, alarm, weather, etc." And: "Any other untouched areas?" |
| 25 Dec 22:19 | Save all of it here, with a detailed plan |

What that comes down to: **nothing gets lost, the artwork stays, it's easy to take in, and he can always go back.**

## How to build a part

1. **Read** the part's page here, [`../DESIGN.md`](../DESIGN.md), and the files it names. Look at its pictures in `pictures/screens/` and at what's there now in `pictures/now/`.
2. **Check it's still true.** This plan was written against 3.0 on 25 December 2026. Names of functions may have moved.
3. **Draw what isn't drawn** with [the drawing board](drawings/README.md) and show him, before building anything that looks different from what he saw.
4. **Build it in steps.** Each step in a part ends with the app working. Commit after each with `[build only]` (about 4 minutes), and try it on the stand-in phone in a browser as you go.
5. **Write its test with it,** as steps in `test/phone.mjs`. Each new check has to fail on the version before.
6. **Look at it yourself** in Dark, Light and Phone colors, at 360 and 448 wide, with big text, upright and on its side.
7. **After an update:** the test plays one (the app's record says another version came before) and checks What's new opens once. The trip to 2.13.2 and back ended in 3.7, by his choice.
8. **Release:** `test/notes.md` (short, in his words), the version and code in `app/build.gradle.kts`, a commit with `[sign]`. It builds, signs, runs the phone test and the check of the signed app, and posts the release only if all of it passes (about 40 minutes: the phone test itself takes about 37).
9. **Afterwards,** in a push of its own with `[skip ci]`: tick the boxes here, and update the Status table and "Next" in `PLAN.md`.

**Words in a commit message:**

| Word | What happens |
|---|---|
| `[skip ci]` | No build. For notes and this folder |
| `[build only]` | Builds and checks the code. About 4 minutes |
| `[look]` | Pictures of the widget, notifications and a few pages from the test phone, no checks |
| `[only: words\|words]` | Only the phone test's steps whose names match. Never with `[sign]` |
| `[sign]` | The real thing |
| `[retest <commit>]` | Only the steps that failed in that commit's run, with the first start and the steps they lean on, if the app's code is the same. The rest count as they passed there, so with `[sign]` it can release. Anything unclear runs the whole test |
| `[tested <commit>]` | With `[sign]`: that commit's passed test counts, if the code is the same |
| `[her phone]` | With `[sign]`: her iPhone app moves to this version too. **Only when he says** |
| `[repro]` | Instead of the test: the real 3.2, the moving wallpaper, then the real 3.6 over it, as on his phone (`test/repro.mjs`) |
| `[parking answers]` | Also fetches the map's real parking answers again for `tools/park/answers` (`tools/park/ask.mjs`) |

Never push `PLAN.md`, a README or this folder in the same push as a `[sign]` commit. Builds wait for each other, and only the newest waiting one is kept, so don't push twice while one is waiting. To start a new one sooner, cancel the running one: `gh api -X POST repos/Misjif/misjif.github.io/actions/runs/<id>/cancel`.

**Where things are.** The app's pages: `../app/src/main/assets/`. What only the phone can do: `../app/src/main/java/`. The test: `../test/`. Its results land on the branch `family-events-android-3-out`. The map of every file is in [`README.md`](../../README.md) and in `PLAN.md` ("3.0: the whole app, redone").

**One trap to know.** The pages are plain scripts that share one scope. Two files can't use the same name at the top, and none may be called `top`. Check for doubles before every push.

## The rules

From the owner and from what we learned. They hold for every part.

- **This repository is public.** No family member's name, address, birth date or age, nothing else that's private about them, no key, no private link. Drawings and tests use made-up people (Sam, Anna, "Test").
- **Nothing gets lost.** Before a page is replaced, list what it does. Tick each off on the new one.
- **The key and the app's id never change** (`app.blackmoor.familyevents`), or the phone won't take the update.
- **Going back to 2.13** (since 3.7, his choice on 27 Dec): uninstall 3.x and install 2.13.2 from its own release (`family-events-v2.13.2`); it starts fresh, because uninstalling clears the app's data. Releases no longer rebuild 2.13.2 or post `back-to-2.13.2.apk`, the phone test no longer goes there and back, and what 3.x stores no longer has to stay readable by 2.13.2. Never delete that release: it's the save file.
- **The calendar's entries never leave the phone.** The little one's details never go to another one, not even hers.
- **If a start time can't be confirmed, write only what's confirmed.** What's a guess says so.
- **It never nags.** Two notifications a day at most, never at night, and a problem waits in Settings.
- **5 to 10 changes a release, one phone test each.**

## What's in this folder

| Where | What |
|---|---|
| `1-options.md` to `11-color-and-type.md` | The parts |
| [`pictures/`](pictures/README.md) | All 178 pictures, with an index |
| [`drawings/`](drawings/README.md) | The code behind the newest mockups. It runs, so new ones can be drawn with the app's own pieces. [Starting code](drawings/start) for the trickiest parts, the icon as SVG and as Android's files, and the earlier looks' code |
| [`research/`](research) | [What was wrong with 2.13's look](research/audit-of-2.13.md), and what other apps, studies, designers and the platform guides say |

**Left out on purpose,** because anyone can read this: a photo of a real Home screen, and links to private pages.
