# Comparable apps: how event, trip and day apps present information

**[Read]**: page opened in this task, through a summarising reader. **[Extract]**: only the search extract seen. **[Unchecked]**: prior knowledge, not verified. Month-only blog dates come from the search tool's page age. All five web calls used, 24 Dec 2026.

## How does Flighty decide what to show, and why does it look that way?

### Takeaway
Flighty keeps the one fact you need now on screen without a tap, and takes its row layout from airport boards. The stated reason is stress: travellers shouldn't have to remember or calculate.

### Cited Findings
- **Minutes to act, always visible.** Reassurance, for founder Ryan Jones, comes from facts that stay put, such as a seat number or the minutes left to reach the gate. His aim is an app that feels "boringly obvious". *Borrow:* make `Leave in 40 min` the largest text on home. [Read] — [Behind the Design: Flighty, Apple Developer, 5 June 2023](https://developer.apple.com/news/?id=970ncww4)
- **One line per item.** The row format copies terminal signage, which Jones trusts because some 50 years of use have settled what matters. *Borrow:* one row per event, same fields, same order: time, name, place, status. [Read] — [Apple](https://developer.apple.com/news/?id=970ncww4)
- **Ready for lost signal.** Going offline is planned for: a progress bar and counter take over before takeoff, and the smallest version is just a ring. *Borrow:* keep address, tickets, steps and countdown working offline. [Read] — [Apple](https://developer.apple.com/news/?id=970ncww4)
- **Trouble is the real test.** Disruption is where Jones expects the app to prove itself. *Borrow:* design each screen's running-late, rained-out and sold-out versions. [Read] — [Apple](https://developer.apple.com/news/?id=970ncww4)
- **Family can follow.** Relatives without the app can still see a flight's path and arrival time, which helps with pickups. *Borrow:* share leave and arrival times by ordinary message. [Read] — [Apple](https://developer.apple.com/news/?id=970ncww4)
- **Many sketches first.** Concept work runs to 20 ideas, and some that sound bad turn out well. *Borrow:* sketch many home screens first. [Read] — [Apple](https://developer.apple.com/news/?id=970ncww4)
- **States by trip phase.** An independent guide counts 15 context-aware states and says colour-coded status spares people from interpreting raw data. Apple's article doesn't confirm the count. *Borrow:* change the lead fact with the phase of the outing. [Extract] — [Flighty: Data Visualization Done Right, Blake Crosley, undated](https://blakecrosley.com/guides/design/flighty) and its [Chinese edition](https://blakecrosley.com/zh-Hans/guides/design/flighty)
- **Award.** The 2023 prize was for Interaction; ease of reading and control earned it, as reported. [Extract] — [Blake Crosley](https://blakecrosley.com/guides/design/flighty), [Flighty wins Apple Design Award, Travel Daily News, undated](https://www.traveldailynews.com/technology/flighty-wins-apple-design-award/)

### Inferences
- Possible home lead by phase. Days ahead: date, weather, tickets. Night before: packing. Morning: leave-by countdown. On the way: directions, parking. There: next step.

### Gaps
- Apple's article doesn't cover typography, colour or detailed layout. [Unchecked]: a live map on top, flights in a sheet below, each row led by a countdown, on-time and late in green and red.
- Unopened lead: [Q&A with Jones, Cirium, 23 Aug 2023](https://www.cirium.com/?p=52137).

## How are event pages and event lists ordered?

### Takeaway
Airbnb's is the only event page I could source, through an unofficial summary. Photos lead, a booking card follows, then a fixed run of sections. Phones pin the action to the bottom.

### Cited Findings
- **Action before detail.** Booking comes second, on a card overlapping the edge-to-edge photos; amenities, reviews, map, host and small print wait below. *Borrow:* photo, what, when, where and action before any description. [Read] — [Airbnb design system, opendesigner.io (unofficial), 2026](https://opendesigner.io/design-systems/airbnb)
- **Button pinned low on phones.** Scrolling never loses the action, because a Reserve bar along the bottom edge replaces the desktop side panel. *Borrow:* one bottom bar, one main button, directions beside it. [Read] — [opendesigner.io](https://opendesigner.io/design-systems/airbnb)
- **One skeleton, many types.** A single page template serves both rooms and experiences, the latter with more photos and denser cards. *Borrow:* the same order for every event type; change only photo, facts and label. [Extract] — [opendesigner.io](https://opendesigner.io/design-systems/airbnb)
- **Colour is rationed.** Near-black on white does most of the work; coral is saved for the main button, search, the active tab and the odd price or heart. *Borrow:* one accent that always means tap here. [Read] — [opendesigner.io](https://opendesigner.io/design-systems/airbnb)
- **Few shapes and sizes.** Repetition holds the look together: two photo ratios (4:3, 16:9), 14–20px corners, one typeface from 8px to 28px. *Borrow:* one ratio, radius and typeface, but nothing near 8px. [Read] — [opendesigner.io](https://opendesigner.io/design-systems/airbnb)
- **Create button.** Partiful and Luma disagree: middle of a three-tab bottom bar versus top of the screen. *Borrow:* the bottom, for one-handed reach (my view). [Extract] — [Design Critique: Partiful, Pratt Institute, Feb 2025](https://ixd.prattsi.org/2025/02/design-critique-partiful/), [Design Critique: Luma, Pratt Institute, Feb 2026](https://ixd.prattsi.org/2026/02/luma-design-critique/)

### Inferences
- Suggested event page: photo; title; date and time; place; fact rows for cost, ages, how busy and weather; description; map; organiser; small print.
- Box only what people act on, so the one raised card stands out.

### Gaps
- Nothing found on dividers versus boxes, text order in list cards, or the event pages of Apple Invites, Luma, Partiful, Eventbrite, Fever or DICE.
- Unopened lead on Airbnb's reasons: [interview with Hiroki Asai, Domus, 16 May 2025](https://www.domusweb.it/en/news/gallery/2025/05/16/airbnb-experience-app-design.html).
- [Unchecked] layouts:
  - Airbnb on phones: unboxed sections split by hairlines; fact rows with an icon, a bold line and a grey line; price left and button right in the bottom bar.
  - Luma lists: events under a day label, each with time, title, host, place and a small square image.
  - Apple Invites: one full-bleed image behind title, date and place; weather and directions on the page.
  - Eventbrite, DICE, Fever: price and ticket button pinned to the bottom.

## How do timelines and "today" views show time, gaps and what's next?

### Takeaway
Popular planners draw the day as a line, so empty time shows as clearly as busy time. My sources are comparison blogs, at least one by a rival app maker; they cover what is on screen, not why.

### Cited Findings
- **Gaps are information.** Two separate reviews credit Structured's vertical day line with showing how full a day is. One, for parents, uses the half hour between pickup and dinner as its example. *Borrow:* print the gap, as in `45 min free` or `20 min drive`. [Extract] — [23 best planner apps in 2026, 2sync, Oct 2026](https://2sync.com/blog/best-planner-apps), [Day to Day Planner App: 9 Best Picks, RemindHer, Nov 2026](https://remindher.app/day-to-day-planner-app/)
- **Time left as a shape.** Tiimo pairs icon-led, colour-coded blocks with a circular countdown. *Borrow:* a ring plus minutes for leave-by; each step gets an icon, a time and a length. [Extract] — [The best gentle planner apps in 2026, CapyPlan, Oct 2026](https://www.capyplan.app/blog/best-gentle-planner-apps)
- **Fixed and flexible kept apart.** Things 3's calendar items head its Today screen, and tonight's to-dos don't mix with the day's. *Borrow:* timed tickets first, anytime stops next, evening separate. [Extract] — [The Best Daily Planner Apps in 2026, Flourish, Nov 2026](https://www.flourishdaily.io/blog/best-daily-planner-apps-2026)
- **Slipped steps stay.** Neither Tiimo nor Structured hides a missed item; Structured's paid tier can also re-plan it. *Borrow:* a `Running late` button that shifts the rest of the day. [Extract] — [CapyPlan](https://www.capyplan.app/blog/best-gentle-planner-apps)

### Inferences
- Flighty and Tiimo both use a ring for time passing, so it suits the outing countdown.

### Gaps
- No designer interviews surfaced for Structured, Tiimo or Things, and nothing on Citymapper, Apple Sports, Google Calendar or Tripsy.
- I found no support for one [blog's](https://sparkdayapp.com/blog/best-daily-planner-apps) claim that Structured won an Apple Design Award.
- [Unchecked]: Citymapper's GO mode shows one step at a time, arrival time in view. Apple Sports makes the score the largest text. Google Calendar's schedule puts weekday and date in a left column.

## Which patterns recur?

### Takeaway
Only two patterns have support from two apps: one lead element, and a ring for time passing.

### Cited Findings

| Pattern | Seen in | Evidence |
|---|---|---|
| One lead element | Flighty (time to act), Airbnb (photos) | [Apple](https://developer.apple.com/news/?id=970ncww4), [opendesigner.io](https://opendesigner.io/design-systems/airbnb) |
| Ring for time passing | Flighty (flight's length), Tiimo (countdown) | [Apple](https://developer.apple.com/news/?id=970ncww4), [CapyPlan](https://www.capyplan.app/blog/best-gentle-planner-apps) |
| Bottom action bar, one accent | Airbnb | [opendesigner.io](https://opendesigner.io/design-systems/airbnb) |
| Live status outside the app | Flighty | [Apple](https://developer.apple.com/news/?id=970ncww4) |
| Hairlines, icon-and-text rows, big dates | Airbnb, Luma, Things | [Unchecked] |

### Inferences
- Airbnb rations colour; Flighty uses it for status. Do both: one accent for actions; green, amber and red for live status only, always beside a word.

### Gaps
- The grouping is mine, not a source's.

## Is there published reasoning or testing?

### Takeaway
Flighty has published reasoning. I found no test results from any team.

### Cited Findings
- **Stress is the brief.** Jones starts from how tense travel gets. *Borrow:* remove whatever a screen makes a parent remember or calculate. [Read] — [Apple](https://developer.apple.com/news/?id=970ncww4)
- **Built with its users.** The people it is for had a hand in Tiimo, the 2025 iPhone App of the Year. *Borrow:* try screens with a parent in a hurry. [Extract] — [RemindHer](https://remindher.app/day-to-day-planner-app/)

### Gaps
- Nothing found on one-handed use or families.
- [Unchecked] lead, verify before citing: Google's 2025 Material 3 Expressive research found that bigger, bolder key buttons were spotted faster.
