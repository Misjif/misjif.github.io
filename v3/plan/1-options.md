# 1. The options menu

**Released as 3.1 on 26 Dec 2026.** What came out differently is under [As built](#as-built) (see [the order](README.md#the-order)). Asked for on 25 Dec 20:48: "what about the options menu? It needs an overhaul as well, it's gotten a bit populated with options and may end up having even more options, it needs to be less confusing."

<img src="pictures/screens/settings-front.jpg" width="32%" alt="The new Settings page: the family on the hill, five rows, a search field"> <img src="pictures/screens/settings-needs-you.jpg" width="32%" alt="The same page when something needs him"> <img src="pictures/screens/settings-a-year-later.jpg" width="32%" alt="The same page with twice as many options">

**Contents:** [What you get](#what-you-get) · [The drawings](#the-drawings) · [Why this one](#why-this-one) · [The rules](#the-rules) · [Where every option goes](#where-every-option-goes) · [The pages](#the-pages) · [Steps](#steps) · [Where the app will differ from the drawings](#where-the-app-will-differ-from-the-drawings) · [Tests](#tests) · [As built](#as-built) · [Done when](#done-when)

## What you get

- **One screen.** The three of you stand on the hill, and each of you has a page. Five rows hold everything about the app. Three links and "Find a setting" sit at the bottom.
- **Each option lives in one place,** on the page of the person or thing it's about.
- **Every row says what it's set to,** so most of the time you don't have to open it.
- **A problem comes to the top by itself,** with the button that fixes it.
- **"Find a setting" understands you.** Two letters are enough, or say what's bugging you: "too many alerts".
- **Hold something to change it.** Press and hold the nap or the weather, on any page.
- **Room for more.** A new option goes inside a page. The front never gets longer.

## The drawings

| Board | What it shows |
|---|---|
| [43](pictures/options/43-options-three-ways-in.jpg) | Three ways in: by who it's about (the suggestion), by the time of day, in a few sentences |
| [44](pictures/options/44-options-today-and-new.jpg) | 2.13.2's menu, the new one, and the new one when something breaks |
| [45](pictures/options/45-a-page-for-each-of-you.jpg) | A page each: Sam, Anna, You (made-up names) |
| [46](pictures/options/46-five-pages-for-the-app.jpg) | Notifications, The widget, Look, Where events come from, Privacy |
| [47](pictures/options/47-finding-an-option.jpg) | Finding an option, and changing one right where it is |
| [48](pictures/options/48-room-for-more-options.jpg) | A year of ideas later: the same five rows |

Every screen by itself is in [`pictures/screens/`](pictures/screens) (`settings-*`, `find-*`, `hold-*`). The code that draws them, with 3.0's own pieces, is [`drawings/opts.js`](drawings/opts.js), and its styles are in [`drawings/m5.css`](drawings/m5.css). Most pages can be moved into the app almost as they are.

**If the owner picks another way in:** only the front page changes (S3). The option list, the pages, finding, holding and the tests stay the same. The drawings' `b-front` (by the time of day) is one line of stops; `c-front` (in a few sentences) is six stops of words, each underlined word opening the same panel or page as its row.

## Why this one

| | 2.13.2 | 3.0 now | This |
|---|---|---|---|
| Length | 3.7 screens | 2 screens | 1 screen |
| Things to press on it | 31 | 21 rows, the look, Refresh | 4 circles, 5 rows, 3 links, 1 field |
| Sections | 13 | 6 | none |

- **People remember who a thing is about** more easily than which heading a designer filed it under. "Sam's nap" is Sam's. "Anna's shifts" are Anna's.
- **Android's own advice** is the same: a screen with more than 10 to 15 items can overwhelm, show what each is set to now, and a setting needed in two places gets one page linked from both ([Settings guidelines](https://source.android.com/docs/core/settings/settings-guidelines)). Past 15 items, group them into sub-screens, keep options near what they change, and give deep menus a search ([Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings)).
- **Notifications on a line** borrows from Slack's rebuild, which found people couldn't predict what they'd get until it was laid out plainly ([How Slack rebuilt notifications](https://slack.engineering/how-slack-rebuilt-notifications/)).
- **Fewer, better defaults** beat more switches, but a setting someone needs isn't a failure ([Settings are not a design failure](https://linear.app/blog/settings-are-not-a-design-failure)).

**Why not the other two.** By the time of day is good for the things that happen at a time, but half the options don't, so it ends in a second list anyway. In a few sentences is the nicest to read and the hardest to grow: ten more options make it a page of text.

## The rules

A new option has to follow these. They go into [`../DESIGN.md`](../DESIGN.md) with S1.

1. **The front page never grows.** Up to five people, five rows, three links, one search field. Anything new goes inside a page.
2. **One home for each option.** Finding it, holding something, and a link from another page all lead to the same one. No second copy of a switch.
3. **A row says what it's set to,** in words: "At 8, and when it's time to leave", not "Notifications: on".
4. **Words say what happens,** never how it's built: "Anna's days off, while one has nothing planned", not "offNudge".
5. **Right without touching it.** Every option has a default that suits most days. If most people would change it, the default is wrong.
6. **Problems come up, options stay down.** What needs him shows on the front page by itself, and nowhere else shouts.
7. **Two taps to anything.** Front, page, option.
8. **His stays his.** What's locked on his phone never shows on hers.

## Where every option goes

Everything in 3.0's Settings has a place here. **New** means the option doesn't exist yet and needs its own work; the rest only move. "Kept in" is where the app keeps it today, or the new name to use. New names go only into `S.prefs` or a new store, so 2.13.2 still reads everything (the way back).

**Sam** (the little one's page; his circle shows his name's first letter)

| Option | Control | Kept in | State |
|---|---|---|---|
| Nap | Drag either end on the hill, or tap a time | `S.prefs.nap` | Moves from `kidView` |
| Bedtime | Tap the time | `S.prefs.bed` | Moves |
| Daycare days and hours | Chips, and a row for the hours | `S.prefs.kid` (`care`: days, from, to) | Moves |
| Name and birth month | One row, opens the form | `S.prefs.kid` (locked by `Vault.java`) | Moves. Not in the drawing, see below |
| Ages that suit him | A row, opens two ends to drag | new `S.prefs.ages` = [from, to] in years, or nothing: worked out from his birth month | **New** |
| How active | Low / Low or medium / Anything | new `S.prefs.active` = 1, 2 or 3; nothing: by his age, as now (`D.babyHard`, `D.actOf`) | **New** |
| Naps in the car | Switch | new `S.prefs.carnap`; on by default, as now | **New** |
| Just that day's nap | From holding the nap (S12) | new store `napon` = {day: [from, to]} | **New** |

**Anna** (her page)

| Option | Control | Kept in | State |
|---|---|---|---|
| Her shifts | A row, opens the entries it found (`shiftBody`) | `S.prefs.shift` | Moves from "work days" |
| All three of you | A row, opens two ends to drag: when the family's hours start and end on a day she works | new `S.prefs.win`; nothing: `D.WIN`, 3 to 5:30 PM, as now. Each day can still be moved in Our week (`winOf`) | **New** default |
| While she works | Switch: suggest things for the two of you | new `S.prefs.duo`; on, as now (`modeOf`) | **New** |
| Her days off | Switch: say so while one has nothing planned | `S.prefs.offNudge` | Moves from "Tips and nudges" |
| What she likes | A row, opens the chips from Plan the week | `S.prefs.herfav` | Moves (it's only in Plan the week today) |
| Her phone | Link it; once linked: what she sees, Stop sharing | `pairsView`, `unpair` | Moves from "phone" |
| What she can change | A row | with [Together](8-everything-else.md#c-the-two-phones-together) | Later |

**You**

| Option | Control | Kept in | State |
|---|---|---|---|
| Your calendar | A row, opens which one (`calpick`) | on the phone (`CalWrite.java`), `S.calState` | Moves |
| Plans go in it | Switch | new `S.prefs.calput`; on, as now once Android allows it (`toCal`, `calWrite`) | **New** switch |
| Home | A row, opens the part of town (`PANELS.homeset`) | `S.prefs.home` | Moves |
| Location | A row, opens the panel (`PANELS.loc`) | Android's own, `S.prefs.locNo` | Moves |
| Your apps: directions, email, date, time, weather | Five tiles, each opens its list (`wtapForView`) | `Taps.java` (`gps`, `mail`, `date`, `clock`, `wx`) | Moves from "Your apps" |
| Changed your mind? | The last row, only when there's something to undo (`undoList`) | – | Moves |

"Our year" leaves Settings: it already has its row on Plans.

**Notifications**

| Option | Control | Kept in | State |
|---|---|---|---|
| Pause them all | Today / This week / Until I say | new `S.prefs.pause` = the time it ends, or -1 | **New** |
| Morning brief | Switch; its time is a tap away | new `S.prefs.brief` (off = false), new `S.prefs.briefAt`; `BRIEF` is 8 AM | **New** switch |
| Time to leave | Switch; 10, 15 or 30 minutes before | new `S.prefs.leave`, new `S.prefs.lead` (15) | **New** switch |
| How was it? | Switch | new `S.prefs.rate` | **New** switch |
| Anna asks, or answers | Switch, only once her phone is linked | new `S.prefs.asks` | **New**, needs [Together](8-everything-else.md#c-the-two-phones-together) for a real notification |
| Plan the week | Switch: Sunday | new `S.prefs.plan7` | **New** switch (inside the brief today) |
| An open weekend | Switch: Thursday | new `S.prefs.open6` | **New** switch (inside the brief today) |
| Quiet until 8 | Tap to change both ends | new `S.prefs.quiet` = [1260, 480] | **New** |

**The widget:** its own page, in [part 2](2-widget.md#w9-its-page-tap-a-part-to-change-it). Until 3.2, the row opens 3.0's two pages joined into one (S9).

**Look**

| Option | Control | Kept in | State |
|---|---|---|---|
| Dark, Light, Phone colors | Three pictures of Home | `S.prefs.look` | Moves |
| Time | Like the phone / 12-hour / 24-hour | `S.prefs.clock` | Moves |
| Temperature | °F / °C | `S.prefs.unit` | Moves |
| The sky on Home | Moving / Still | new `S.prefs.still` | **New** |
| Farm sky wallpaper | Opens Android's own preview (`wallset`) | – | Moves |
| The lock screen's clock | A pointer to the phone's own setting (`lockclock`) | – | Moves. Not in the drawing, see below |

**Where events come from**

| Option | Control | Kept in | State |
|---|---|---|---|
| Each source: when it last answered, how many events | A stop on the line, opens its page | `S.health`, `S.at`, `S.srcs` | Moves from "Event sources" and "Up to date" |
| Refresh | The round button at the top | `refresh` | Moves |
| Add another | The gold button (`srcAddView`) | `S.srcs` | Moves |
| Hidden | A row: things he said no to for good, each with Show it again | new store `hid` = {series: {t, at}} | **New** |
| How far | A row: 20, 30, 45 minutes, an hour, any | new `S.prefs.far` in minutes, or nothing | **New** |

**Privacy:** What the app knows, as a line, then Clear (the little one's details, the map's places, everything). All of it exists (`knowsView`, `PANELS.wipe`).

**The three links:** Learn the app (its switch for tips, and "Do the two-minute setup again"), What's new ([part 6](6-learning.md)), About 3.x (`aboutView`: sources, how crowds are guessed, the version).

## The pages

Sizes are for a phone 448 wide, the size everything was drawn at. All of it uses `ui.js`'s pieces and the six text sizes in [`../DESIGN.md`](../DESIGN.md).

**The front.** The farm's sky and hill, 288 high (`ground`, `hillOf(288, 30)`), with "Settings" and one sentence on it. The sentence is "Everything's working.", "One thing needs you." or "Three things need you."
- **The circles** are 54 across with a 3-point ring, standing on the hill's line: their centers are 21 above it, at 15, 39, 63 and 86% of the width (five people: evenly spaced). The little one is violet, she's tan, he's white, anyone else mint, Add is an outline. Under each: the name (16, semibold), then one thing that's true now (13): "Nap 12:30", "Works Sunday" or "Off today", "Downtown".
- **The rows** (`U.rows`, 20 apart, starting 34 under the hill): an icon, a name, what it's set to. Icons: `bell`, `widget`, `palette`, `web`, `lock`.
- **The links** are 34 under the rows, 24 apart. **The field** sits in the bar at the bottom (`U.bar`), where a thumb is.

What each row says, and what it's made from:

| Row | Says | From |
|---|---|---|
| Notifications | "At 8, and when it's time to leave" · "Only when it's time to leave" · "Paused until Monday" · "Android has them off" | the switches, `A.notifyState()` |
| The widget | "The hill, and three emails, covered" · "The hill. **Emails stopped**" · "Not on your Home screen yet" | `mailNow()`, the design, how many are placed |
| Look | "Dark, 12-hour, °F" | `lookNow()`, `clock24()`, `S.prefs.unit` |
| Where events come from | "Three sources, all working" · "**The library isn't answering**" | `S.srcs`, `S.health` |
| Privacy | "It all stays on this phone" · "Shared with Anna's iPhone" | `paired` |

**A page for each person** has the same sky with a different line on the hill: his day (up, nap, bed), her week (her shifts in tan), his drives (home, 10, 20, 30, 45 minutes).

**The five pages** have no sky (`U.plain`): a name, a sentence, then rows or a line. Notifications and Where events come from are lines, because they happen in an order.

## Steps

Each step ends with the app working. Tick them off here as they're done.

### S1. The list of options

Start from [`drawings/start/options.js`](drawings/start/options.js): the list, the search, the holding and what needs him are worked out there, and were tried on 3.0's own code.

- [x] A new part, `options.js`, after `settings.js` in `index.html`. One table, `OPTS`, with every option once:

```js
const OPTS = [
  // id · pg: its page · h: its name · p: what it does (words or a function) · t: 'sw' switch, 'seg' a few to pick from, 'go' opens a page or a panel
  // get · set · v: what it's set to, in words · f: other words people use for it · w: 'his' or 'web' (one app only) · on: when it shows · n: the version it came in
  { id: 'brief', pg: 'notif', h: 'Morning brief', p: 'Only when something needs you.', t: 'sw', get: () => S.prefs.brief !== false, set: on => { S.prefs.brief = on; }, f: 'summary daily 8 alert notification', w: 'his', n: '3.1' },
  { id: 'wsky', pg: 'widget', h: 'The painted sky', p: 'On the widget, for the hour and the weather.', t: 'sw', get: () => S.prefs.wsky !== false, set: on => { S.prefs.wsky = on; }, f: 'background picture farm', w: 'his' },
  { id: 'gps', pg: 'you', h: 'Directions', p: 'What they open in.', t: 'go', go: () => ACTS.wtapfor({ dataset: { k: 'gps' } }), v: () => appNow('gps'), f: 'maps waze navigation drive', w: 'his' },
];
```

- [x] Four helpers: `optRow(id)` (a row with its control), `optSet(id, value)` (sets it, saves `prefs`, remembers it in the new store `optlog`, then `fresh()`, `toWidget()`, `toNudges()`, `toCountdown()` and `share()`, and repaints), `optsOf(page)`, `optVal(id)`.
- [x] Every row in Settings is drawn with `optRow`. So an option is added by adding one line to `OPTS`, and it's on its page, in Find a setting, and in "You changed these last", without anything else. `n` marks it New for its first two weeks.
- [x] A check that runs in the test: every id is used once, every option has a page, a name and something in `f`, and every page can be reached from the front.
- [x] The rules above into [`../DESIGN.md`](../DESIGN.md).

*Files:* new `options.js`, `index.html`, `settings.js`. *Names are shared by all parts:* run a check for doubles before every push (each file is a classic script in one scope).

### S2. The pages it needs
- [x] In `shell.js`, `PAGES` gets `sam`, `anna`, `you`, `notif`, `widget`, `look`, `from`, `priv`, `optfind` (built as `kid`, `her`, `you`, `notif`, `wtaps`, `look`, `srcs`, `knows`, `optfind`: the widget, notifications and tips already used four of those names). The old names stay as doors to the new pages, because the widget, notifications, tips and older links use them: `kid` → `sam`, `works` and `shiftfind` → `anna`, `nudges` → `notif`, `times` → `look`, `srcs` → `from`, `knows` → `priv`, `apps` → `you`, `wtaps` and the email page → `widget`.
- [x] `S.info === true` stays the front page. `openInfo` is unchanged, so the round button on Home and the first tips keep working.
- [x] Back goes from an option to its page, then the front, then Home (`H`, `remember`, `back`).

### S3. The front page
- [x] `settingsView` becomes the drawing's `a-front`: `famHill(people, title, sentence)` for the sky and the circles (from `fam5` in `drawings/opts.js`), then the five rows, the links and the field.
- [x] Who's on the hill, in this order: the little one (or "Your little one" before there's a name), her, him, Add. Her circle says "Works Sunday", "Off today" or "Off until Monday" from `S.cal.work`; his says the part of town (`homeName()`); the little one's says "Nap 12:30", or "In bed by 7" in the evening.
- [x] **Add** shows only while there's something it can do. In 3.1 that's one thing: link her phone. Later: a second little one, a grandparent, a sitter ([ideas](8-everything-else.md#h-more-options-later)).
- [x] The five rows' words come from one function each, so they're never out of date.
- [x] Styles moved from `m5.css`: `.pp5`, `.pl5`, `.opt5`, `.foot5`, `.find5`, `.new5`, renamed to plain names.

### S4. What needs you
- [x] One function, `needsOf()`, returns what's wrong, most important first. The front page says how many, shows the first one with its button (the drawing's `a-need`), and the others under "And two more".

| What | How the app knows | It says | The button |
|---|---|---|---|
| Gmail signed him out | `mailNow().gmail.need` | "Gmail signed you out. So the widget's emails stopped at 8:40." | Sign in (`gmailin`) |
| The email alerts stopped | `mailNow().access` false, or `listening` false, while emails are on | "Android stopped the email alerts." | Turn on (`mailaccess`) |
| A source stopped | `S.health`, for a day or more | "The library hasn't answered since Thursday. You're seeing what it had then." | See why (its page) |
| Notifications are off in Android | `A.notifyState()` isn't `granted`, and a plan needs one | "Android has notifications off, so nothing can say when to leave." | Allow |
| The calendar isn't read any more | `S.calState` isn't `granted`, and it once was (new `S.prefs.hadCal`) | "The app can't see your calendar, so it can't tell what fits." | Connect (`askcal`) |
| A plan didn't reach the calendar | `calWrite()` false with a plan waiting | "Two plans aren't in your calendar yet." | Allow |
| Location was turned off | `locState()` isn't `granted`, and it once was (new `S.prefs.hadLoc`) | "It can't ask how an outing went." | Turn on (`locon`) |

- [x] The row it belongs to says it too, in coral: "The hill. Emails stopped".
- [x] The round button on Home that opens Settings gets a small coral dot while something needs him.
- [x] Nothing here is ever a notification. It waits on the page.

### S5. Sam's page
- [x] The hill is his day. Two white handles on the nap (30 across, 48 to touch) follow the finger, snap to 5 minutes, and show the time over them (`napG5` in the drawings). The times under the page are buttons for anyone who can't drag, and TalkBack gets each handle as a slider.
- [x] Saved when the finger lifts, with Undo in the message. No Save button (`kidsave` goes): the other fields save as they change, too.
- [x] Rows for the nap, bedtime, daycare, ages, how active, naps in the car, and his name and birth month.
- [x] `ages`, `active` and `carnap` reach the picks: `hardFor` and `forWho` (ages and activity) and `visitOf` (`v.nap === 'car'`). With none of them set, nothing changes from today.
- [x] The lock note stays: "This page is locked on your phone. It never goes to Anna's."

### S6. Anna's page
- [x] The hill is her week: seven days, her shifts in tan, today's dot.
- [x] Rows for her shifts, all three of you, while she works, her days off, what she likes. "All three of you" changes the default for every day she works; a day he moved by hand in Our week keeps his times.
- [x] Her phone: "Linked" and what goes to it, or "Not linked" with Link it. Stop sharing asks twice, as now.

### S7. Your page
- [x] The hill is his drives: home, then 10, 20, 30 and 45 minutes.
- [x] Rows for the calendar, plans go in it, home, location. The five apps as tiles with each app's real icon (`appicon/`), not the drawn ones, once he has picked one.
- [x] With "Plans go in it" off, `toCal` does nothing and new plans say "Not in your calendar". Plans already there stay.

### S8. Notifications
- [x] The page is a day's line (`a-notif`): 8 AM the brief, 15 minutes before the leaving one, after an outing the question, any time her asks, Sunday the week, Thursday the weekend, 9 PM quiet.
- [x] Today there's one switch, "A nudge to plan the week", and it's really Android's own permission for all of them. It says "Sunday evening", but that nudge comes at 8 in the morning, inside the brief. The new rows say when each one really comes.
- [x] `nudgesOf` and `briefOf` read the switches, the times, the quiet hours and the pause. The two-a-day limit stays, whatever is on. "Leave in 15 minutes" says his number.
- [x] Off for "Time to leave" also clears the lock screen's countdown (`countdownOf` returns nothing). Off for "How was it?" also stops the location look (`outingsOut` returns nothing).
- [x] Paused: nothing is set at all, and the front page says until when. It ends by itself.
- [x] If Android has notifications off, the page starts with that and one button. If he turned one of the app's channels off in Android, that row says "Off in Android" and opens it there.

### S9. The other four pages
- [x] **The widget:** 3.0's `wtapsView` and `mailSetView` joined into one page. The new design comes in 3.2.
- [x] **Look:** three pictures of Home, one in each look, half as wide as they're high, the one in use ringed. They're small pictures made from the app itself by the drawing board, kept with the app (about 20 KB each). Then time, temperature, the sky, the wallpaper, the lock screen's clock.
- [x] **Where events come from:** each source on the line with when it last answered and how many events it has. A tap opens the source: its page, its events, Stop using it (his own). Refresh at the top right. Then Hidden and How far.
- [x] **Hidden:** the arrow by Plan it gets "Not for us". It hides that event and its other dates for good, with Undo, and `live()` leaves it out. Find still shows it when he searches for its name, marked "You hid this".
- [x] **How far:** the picks and Find's lists leave out anything farther (`minsToEv`, `minsToPl`). Searching still finds it. Day trips keep their own place.
- [x] **Privacy:** `knowsView` as a line, then Clear.

### S10. Find a setting
- [x] The field on the front opens the page `optfind` with the keyboard up. Before anything is typed: the last three he changed (from `optlog`), then four things people say.
- [x] Matching: every word typed has to start a word in the option's name, its words, its page or its `f`. Names first, then the rest, eight at most. The matched letters are mint. It's instant and never leaves the phone.
- [x] Each result shows its page's name and **its own control**: a switch can be flipped right there.
- [x] A second small table, `WRONG`, turns what's bugging him into an answer and the options that fix it. To start with:

| He types something like | It says | And shows |
|---|---|---|
| too many alerts, notifications, stop bugging me | "You get two a day at most. You can go lower." | Only when it's time to leave, Morning brief, An open weekend, Quiet until |
| too bright, too dark, hard to read | "There are three looks. Bigger text is in Android's own settings, and the app follows it." | Look, The sky on Home |
| wrong drive times | "They start where you say home is." | Home, Directions |
| hide my email, people can see my email | "Your emails stay under the cover until you open it." | Emails on the widget, Cover them again after, Just who |
| the nap is wrong | "Hold the nap on any page to change just that day." | Nap, Naps in the car |
| too old for him, too young | "It goes by his birth month." | Ages that suit him, How active |
| not interested, never show this | "Open it, tap the arrow, then Not for us." | Hidden |
| she can't see it, share | "Her phone has to be linked." | Her phone |
| widget stopped, not updating | what's really wrong, from `needsOf()`, or "It's up to date." | The widget, Where events come from |
| wrong calendar | "Pick the one you use." | Your calendar, Plans go in it |
| too far | "Tell it how far you'd drive." | How far, Home |
| start over, delete everything | "Your calendar keeps what's in it." | Clear everything |

- [x] Nothing found: "Nothing called that. These might be close", with the three nearest, and a link to Learn the app.

### S11. The words on the front stay true
- [x] A test opens Settings with each option in each state and compares the row's words with the state.

### S12. Hold something to change it
- [x] Press and hold for 450 ms without moving more than 8 points: a short buzz, and the panel for that thing comes up (`openPnl`). The tap that follows is swallowed. Scrolling cancels it.
- [x] What can be held, marked in the pages with `data-hold`:

| Hold | It opens |
|---|---|
| The nap, on any hill or line | The nap for that day: drag it, "Just Thursday" or "Every day", and a link to Sam's page |
| The weather on Home | What it opens, °F or °C, the painted sky, and All of Look |
| Bed, on the hill | Bedtime |
| "Leave home" on an event's line | Home, and what directions open in |
| Her shift, on a line | That day's shift, and a link to Anna's page |
| An event or a place in a list | Star it, Plan it, Not for us (the star was drawn this way for 3.0 and isn't in it yet) |

- [x] "Just that day" needs the nap to depend on the day: `NAP()` becomes `NAP(day)`, which looks in `napon` first. It's called 18 times in 8 files: `plans.js` 5, `week.js` 3, `decide.js`, `home.js`, `outing.js` and `visit.js` 2 each, `places.js` and `widgettaps.js` 1. Each caller knows its day. Days that have passed are dropped.
- [x] Everything a hold can do has another way that isn't a hold: the page itself, or the panel a tap opens.

### S13. Her iPhone app
- [x] The same front page with hers: You, his phone, Add; then Notifications, What you see, Look, On your Home Screen, Privacy (`her-opt` in the drawings, [picture](pictures/screens/settings-on-her-iphone.jpg)). `w: 'his'` options never appear, and nothing of the little one's.
- [x] It ships to her only when the owner says her app moves to 3.x ([how](8-everything-else.md#a-her-iphone-app-on-3x)).

### S14. Tips, light, big text, words
- [x] Tips: the three for Settings now (`a-look3`, `a-srcs3`, `a-widget3`) become: the family on the hill, Find a setting, hold something to change it.
- [x] Look at every new page in Dark, Light and Phone colors, at 360 and 448 wide, and with the phone's text at 130%: names on the hill may wrap to two lines but never touch each other.
- [x] TalkBack: each circle says "Sam, nap 12:30. Opens his page"; each switch says its name and whether it's on.

## Where the app will differ from the drawings

- **Sam's name and birth month** aren't in the drawing. They get a row on his page.
- **"All three of you, 4 to 7"** is a sample. The app's real default is 3 to 5:30 PM.
- **Thursday at 5 PM** for the open weekend: today it's part of Thursday's 8 AM brief. It gets its own time only if the brief is off; otherwise it stays in the brief, so the day has one message, not two.
- **"World clock" and "Timer"** under The time opens: Android has a way to open the alarms and the timers directly, but not the world clock. That tile opens the Clock app.
- **The lock screen's clock** keeps its pointer, at the bottom of Look.
- **Counts per source** ("142 events") are from the last refresh, which is one time for all of them today (`S.at`). Each source gets its own time with S9.

## Tests

New steps in the phone test (`test/phone.mjs`):
- [x] *Settings, the front:* one screen (nothing to scroll at 448 × 998), the right circles, each row's words, each row opens its page, Back.
- [x] *Every option:* for each line of `OPTS`: it's on its page, it changes, it survives a restart of the app, and Find finds it by its name and by one word of `f`.
- [x] *What needs you:* each of the seven, made to happen with the stand-ins, shows on the front with its button, and goes away once fixed. (On the emulated phone, a source that stopped; all seven on the stand-in.)
- [x] *The nap, dragged,* and just one day's nap: the event page's sentence for that day changes, the next day's doesn't.
- [x] *Notifications:* with each switch off, the alarms Android holds (`dumpsys alarm`) no longer have it; paused, there are none; two a day at most with everything on.
- [x] *Hidden and How far:* gone from Home, Find and the widget; found by searching; back with Show it again.
- [x] *There and back:* 3.1 with all of it set, `back-to-2.13.2.apk` over it, 3.1 again: nothing lost.

Steps that change because rows moved: *refresh and the info page*, *how it looks, measured*, *the widget page, shortcuts, what the app knows*, *his own event sources*, *the widget’s email* (both), *the countdown’s Directions, in his directions app* and *the tips*. They use `[data-act=look]`, `[data-act=clock]`, `[data-act=wtaps]`, `[data-act=srcs]`, `[data-act=mailset]`, `[data-act=nudges]`, `[data-act=pairs]`, `[data-act=knows]`. Keep those names on the new rows where they still make sense, and the steps change least.

## As built

- **Pages kept their old names** where they had one (`kid`, `srcs`, `knows`, `wtaps`), so nothing that links to them had to change. `apps`, `times` and `nudges` are doors to You, Look and Notifications.
- **"Anna asks, or answers"** has no switch yet. It comes with a real notification for it, in [Together](8-everything-else.md#c-the-two-phones-together). So does sending her phone what was hidden with "Not for us" (`S.hid`).
- **Her iPhone app** has the same front with You, his phone, Look and Privacy. "What you see" and "On your Home Screen" wait for [her app on 3.x](8-everything-else.md#a-her-iphone-app-on-3x).
- **New** is on the nine options that are new among older ones (ages, how active, naps in the car, all three of you, while she works, plans go in it, the sky moves, hidden, how far). Notifications has none: every row there is new. A phone that starts with 3.1 has no tags.
- **The widget's row** says "Not on your Home screen yet" when none is placed (`placed()` in `MainActivity.java`), and its page then starts with how to add it. Android's own "add it" pop-up stays in [part 2](2-widget.md).
- **A source that just stopped** turns its row coral right away, but only comes to the top after a day. Until then the front says "Nothing needs you."
- **The brief off:** Sunday's and Thursday's messages come by themselves at 5 PM.
- **"How was it?"** never comes in the quiet hours now, even with the app closed (`Nudge.quiet`).
- **Found on the way, in 3.0:** a refresh that finished took half-typed text and a drag with it (`handsOn`, `shell.js`); ages listed in groups were read by the first group only (`agesIn`, `detail.js`); on its side, lists stood 24 left of their headings.

## Done when

- Settings is one screen on his phone, and everything in the tables above is on it or one page behind it.
- Someone who has never seen it finds the nap, the emails' cover and Waze in under 10 seconds each.
- Adding an option takes one line in `OPTS` and its own code, nothing else.
- The phone test passes, and so does the trip to 2.13.2 and back.
