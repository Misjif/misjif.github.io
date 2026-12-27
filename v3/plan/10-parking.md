# Parking, baked into Family Events: instructions for Claude

You're picking up the app at `Misjif/misjif.github.io`, branch `family-events-android`, folder `v3`. This page asks for one feature: parking that's part of every plan, without extra steps for the owner. It was written on 27 December 2026 against commit `b7ae0f0`, so line numbers may have moved. There's nothing private in it. It can go in the repo as `v3/plan/10-parking.md`.

**When:** 3.6. On 27 December he asked for it to be built right after 3.3 to 3.5, and for all of them to go out together after one testing and polishing pass, so it shares that release and its phone test.

**Done before the build (27 Dec):** P2. Real answers for 17 venues are in `v3/tools/park/answers/` (asked once from the build machine by `v3/tools/park/ask.mjs` on a commit that said `[parking answers]`). The hand-checked facts for P4 were read from the venues' own pages, the city's and LEXPARK's on 27 Dec.

**Read first:** `v3/plan/README.md` (the rules for a release), `v3/DESIGN.md`, and the parking code: `tix.js` from "PARKING NEAR A PLAN" to `lotName`, `parkpick` in the same file, and `lotOf`, `lotRows`, `parkMore` and `outingView` in `outing.js`.

## What the owner should notice

He taps Plan it, and parking is handled. The event page says where he'd park and how far the walk is. The leave time already counts it. On the day, Directions goes to the lot. He's never asked a question he didn't ask for.

## What he added on 27 December

In his words: *"I need to be able to change my departure time when leaving for an event if I want to, figure out a thematic and streamlined way to implement that feature."* And: *"getting information on the best place to park doesn't really work, but I also want the ability to link my own parking gps coordinates/addresses."*

- **Leave at another time.** Built in 3.5: tap the Leave home time on an outing or a planned event, and slide the car along the morning's line, with the drive, the start and the nap drawn on it. For 3.6: the time he picks is his. Parking, traffic or a new lot never move it, and Reset gives back the app's own time. The line shows the walk from the lot after the drive.
- **His own spot.** In Where to park: paste a map link or the coordinates, type an address, or use where the phone is now (only on the phone, never sent anywhere). Give it a name if he likes. It's kept for that place for good, comes first next time, and beats every source (rule 6). Directions go there, and the walk is counted from there. A short link (maps.app.goo.gl) can't be opened without a new site, which needs his yes, so the app says how to copy the coordinates instead.

## The rule above all the others

**A wrong lot is worse than no lot.** A family that's sent to the wrong place misses the start. So:

1. Every fact on screen has a source and a date behind it. If there's no source, the app says it doesn't know.
2. The app never says "Free" unless a source says so. "Fee unknown" is a fine answer.
3. The app never claims open spaces. No live source was found for Lexington.
4. Directions go to a lot by themselves only when the app is sure of it (see "How sure"). Otherwise they go to the event, and the lot is one tap away.
5. If parking can't be found, the plan, its leave time and its reminders work exactly as they do today.
6. The owner's word beats every source, for good.

## What's there now, and what's wrong with it

Parking shows only on the outing page, after planning, when he opens Get ready. The app asks OpenStreetMap (Overpass) for `amenity=parking` within 800 m of the place, scores what it gets, and shows three.

| Problem | Where | Why it matters |
|---|---|---|
| The venue's own lot loses. `access=customers` adds 250 m, so an own lot 40 m away scores 290 and a public one 200 m away scores 200. | `parkPicks` | It's usually the right answer. |
| Another shop's customer lot is allowed. | `parkPicks` | He could be towed. |
| `out body center 60` cuts the list at 60. Overpass sorts by type and then id, not by distance. | `parkAsk` | In a dense area the closest lot can be missing. Not counted yet: check downtown. |
| Overpass can answer 200 with a `remark` (such as a timeout) and only part of the list. | `parkAsk` | A partial list looks complete, and is kept for 30 days. |
| Distance is a straight line, at an adult's pace (80 m a minute). | `distM`, `walkWords` | A lot across a highway looks close, and a small child is slower. |
| Directions go to the middle of the lot or garage. | `at` from `center` | The middle of a garage may be on the wrong street. |
| The leave time is the drive plus a flat 10 minutes, wherever he parks. | `leaveOf` in `outing.js`, and separately `pack = 10` in `visitOf` in `visit.js` | An 8-minute walk makes them late. |
| Lots are looked up only when the outing page opens. | `parkLoad` in `outingView` | No signal on the day means no parking. |
| Invitations are looked up too. A friend's home becomes a point sent to a public server. | `destOf`, `parkLoad` | It's private. Stop this. |
| "Easy parking" and "Hard to park" are saved but change nothing. | `after.js`, `S.taps` (`pk`) | He already told the app the answer. |

## Where the answer comes from, best first

Take the first that has an answer. Keep the source and date with every fact.

1. **The owner.** A lot he picked or used here before and didn't call hard, or one he added. A lot he marked "Not this one" never comes back for this venue.
2. **The organizer's own words,** from the event's description. Find the sentences that give parking advice and show the best one word for word, short. If it names a lot the app knows, pick that lot. This is pattern matching, no AI. Beware of sentences that mention a parking lot without giving advice ("held in the parking lot of", "opened on an old parking lot").
3. **A hand-checked list of venues** (new). See the next section. This does the most for reliability.
4. **The venue's own lot** on OpenStreetMap.
5. **Public lots** on OpenStreetMap, by total minutes.
6. **Nothing.** Say so plainly: "No parking found on the map. Look for signs near the entrance."

### The hand-checked list

Most events repeat at the same few dozen places. Count the venues in the app's own event list over six weeks, put them in order, and check the top 30 by hand, plus the places in `ideas.js` that need it. For each: the lot to use, the point where a car turns in, free or paid, the usual price, a warning if there's a trap, the page it came from and the date.

```js
// PARKAT: where to park at the places events come back to. Each fact from the page in src, read on the date in on
{ m: /pattern for the venue/i, lots: [{ n: 'Name', at: [lat, lon], go: [lat, lon] /* where a car turns in */, own: true,
    fee: 'free' /* or 'paid', or '' when nobody says */, price: '', ev: false /* event prices differ */, note: '', src: 'https://…', on: '2026-12-27' }] }
```

- Use the venue's own page, the city's or LEXPARK's. If they don't say, leave the field empty. Never fill a gap from memory or from a parking-reservation site's snippet.
- Six months after `on`, a price shows with its month ("$10 a day in Dec 2026"). After a year it doesn't show, only "Paid".
- Add the list to the yearly fact check in `v3/plan/8-everything-else.md`.

**LEXPARK, to start with** (from https://lexpark.org/rates-hours/, read 27 Dec 2026; read it again before you use it):

| Garage | Usual price | Notes |
|---|---|---|
| 350 West Short (Victorian Square), 350 W Short St | $3 for 30 minutes, $4 for an hour, $8 for 2, $12 for 3, $16 for 4, then $19 | Event and evening prices are "as posted" |
| Helix on Main, 156 E Main St | The same | The same |
| Courthouse, 105 Barr St | The same | The same |
| Transit Center, 150 E Vine St | $1 each half hour, $10 a day | **Likely changing in January 2027.** A news report on the April 2026 proposal (https://lexingtonky.news/?p=191016) had this garage moving to the higher prices then. Check whether it did |

All four are open 24 hours, and take cards only during events. The surface lot at 168 N Upper St charges at all hours, holidays included. The street meters are already right in `meterNote`: Monday to Friday, 9 AM to 7 PM, free on weekends and the listed holidays.

## Choosing between lots

Work in minutes, not in adjusted meters, so the reason can be said in a sentence.

**Leave out:**

- `access` of private, no, permit, residents, employees or delivery
- closed at any time from arrival to the event's end, not only 10 minutes before the start
- customers-only lots that belong to somewhere else
- more than a 15-minute walk, or 10 with a little one
- anything he marked "Not this one"

**The venue's own lot** is `customers` (or untagged), and one of these holds: its name or operator matches the venue, or it's within 120 m of the door with no other shop, church or restaurant closer to it. If you can't tell whose it is, show it as "Customer lot: check the sign" and never pick it automatically.

**Order the rest** by `walk + time to park + 5 if paid + 1 if the fee is unknown`. The 5 means free parking is worth five more minutes of walking. Ask the owner whether that's right.

**Walking time:** straight line × 1.3, at 80 m a minute, or 60 with a little one, rounded up. If the straight line from the lot to the door crosses a motorway, a trunk road or a railway, don't pick the lot automatically, and say "across the highway" or "across the tracks".

**Time to park:** 2 minutes for a lot, 4 for a garage or the street, and 3 more when the app's own estimate says busy (`crowdOf`, level 2 or 3).

### How sure

| Level | When | What the app does |
|---|---|---|
| Sure | Sources 1 to 3, or an own lot that matches by name | Picks it. Directions go there |
| Likely | An own lot by closeness, or a public lot tagged `access=yes` or with a name, with no crossing | Picks it. Directions go there. The words say "likely" |
| Not sure | Anything else | Shows it as "Closest on the map". Directions go to the event |

## Time: one function, used everywhere

Write one function that both the event page and the plan call, for example `accessOf(o, day)`, giving `{ lot, sure, park, walk, extra, from, on }`, where

`extra = max(0, park + walk − 3)`

The flat 10 minutes already covers a lot by the door, so most plans don't move. For a 10:30 storytime, a 15-minute drive and an 8-minute walk from a lot: 10:30 − 15 − 10 − 7, rounded down to five, is 9:55. Today it says 10:05.

- `leaveOf` (`outing.js`) and `visitOf` (`visit.js`) each have their own copy of the sum today. Both must use the new one, or the time before planning and after it won't agree. That's an existing rule of the app.
- Coming home gets the walk back too.
- Everything that shows or acts on a leave time then follows. Check each: `event.js`, `places.js`, `home.js`, `week.js`, `plans.js` (reminders), `widgetmodel.js`, `after.js` (calendar entries and `toLeave`), `send.js`, `map.js`, `decide.js`, and in Java `Leave.java`, `Countdown.java`, `Nudge.java`, `EventsWidget.java`.
- **Never move a leave time behind his back.** From 3 hours before leaving, the picked lot is frozen. If it changes the time by 5 minutes or more before that, the plan says so, and the reminder and the calendar entry are moved, not doubled.

## Asking the map

Not run yet: the map server wouldn't answer from the session that wrote this. Try it by hand first.

```
[out:json][timeout:25];
nwr["amenity"="parking"](around:900,LAT,LON);out tags center qt 400;
node["amenity"="parking_entrance"](around:900,LAT,LON);out body qt 200;
way["highway"~"^(motorway|trunk)$"](around:900,LAT,LON);out geom qt 100;
way["railway"="rail"](around:900,LAT,LON);out geom qt 50;
```

- Sort by distance on the phone. If the number of lots reaches the cap, ask again within 400 m.
- A `remark`, a page that isn't JSON, or a missing `elements` is a failure. Don't keep it.
- Use the `parking_entrance` that belongs to the garage for directions, and otherwise the center.
- Read also `fee:conditional`, `charge`, `maxstay`, `operator`, `surface` and `capacity:disabled`. If `maxstay` is shorter than the visit, leave the lot out.
- **Be a good guest.** The server is run by volunteers, and its page asks apps that use it regularly to stay under 100 requests a day and to name themselves. Send the app's own name, as the map tiles already do in `Sites.java`, not the browser's. One request at a time, at most 20 a day. After a 429 or a 504, wait at least 30 seconds, then an hour.
- **When:** when an event's page has been open for a second, when something is planned, and in the background for plans in the next week. Ask by venue, not by event.
- **Keep** each answer: fresh for 30 days, and still used for up to 180 days when the server doesn't answer. Put the picked lot inside the plan, so the day works with no signal.
- Round the point to 4 decimals. Never send his location, and never look up an invitation by itself: offer "Look for parking near it", and do it only when he taps.
- This stays on `overpass-api.de`, which is already allowed. A new site, such as one for walking routes, needs the owner's yes.

## What he sees

Follow `DESIGN.md`: a stop on the line, no new boxes, one gold button a screen.

- **Event page,** a stop between leaving and the event: "Park at the Transit Center Garage. 4 minutes' walk. $1 each half hour, more for some events." A tap opens Where to park.
- **Plan it:** no new question. The message after it says "Planned. Park at …, 4 minutes' walk", with Change.
- **Where to park:** the pick and why ("Closest that's free"), two others, "Not this one", "I'll park somewhere else" (he types it), and "Look again". The source and date sit at the bottom, in small type.
- **The day:** Leave home, Park, Walk in, the event, Walk back, Home. Directions goes to the lot until We've parked, then to the door.
- **Afterward:** no new question. "Easy parking" keeps this lot first here. "Hard to park" moves it down. If he parked somewhere else, that place is offered next time.

| Case | Words |
|---|---|
| Looking | Finding parking… |
| Fee not known | Fee unknown. Check the sign |
| Customer lot, owner not known | Customer lot: check the sign |
| Nothing close | No parking found on the map. Look for signs near the entrance |
| Server down, nothing kept | Couldn't check parking. Look again |
| Old answer in use | From October |
| Drive-through event | Nothing. You stay in the car |
| Another event in the app close by at the same time | Busier than usual: something else is on nearby |

An event with no start time shows the lot, and no leave time, as now.

## Kept on the phone

- The app must go back to 2.13.2 and forward again. Only add keys. Put the new lookups under a new key and leave `park` as it is, because 2.13.2 reads it.
- `pl.lot` keeps `{ n, at }`. New fields go beside them: `auto`, `sure`, `walk`, `from`, `on`. If `auto` isn't set, he picked it, and nothing may change it.
- His history of lots stays on the phone. It isn't in the shared feed, invitations or anything on GitHub.

## Tests

Each new check has to fail on the version before this one.

**A list of right answers.** Save real map answers for about 15 venues once, politely, from the build machine. Write down the right lot for each by looking at the venue's own page. Suggested: the Central Library, two branch libraries, the Children's Museum, Living Arts & Science Center, Rupp Arena, the Opera House, the Kentucky Theatre, Joseph-Beth, Malibu Jack's, the Arboretum, Gatton Park, Legends Field, the Louisville Zoo and the Kentucky Science Center. Show the owner the list: he'll know which ones are wrong.

**Checks**

- [ ] The own lot at 40 m beats the public one at 200 m
- [ ] Another shop's customer lot is never offered as a pick
- [ ] Private, permit, closed and too-far lots never show
- [ ] A lot that closes during the event is left out
- [ ] With 300 lots in the answer, the closest is still found
- [ ] An answer with a `remark`, an HTML error page, an empty list, a 429 and no network: the right words, the plan and its times as before, nothing bad kept
- [ ] Across a highway: shown, never picked
- [ ] "Free" appears only when the data says so. Go through every venue in the list
- [ ] The organizer's sentence is found in ten real descriptions, and not in ten that only mention a parking lot
- [ ] The leave time is the same on the event page, the plan, the week, Home, the widget, the lock screen, the calendar entry and the reminder
- [ ] A plan with a lot by the door keeps today's leave time
- [ ] His own pick survives a refresh, a new answer, a restart and an update
- [ ] "Not this one" never comes back
- [ ] The lot changes 4 hours before: one reminder, at the new time. 2 hours before: nothing moves
- [ ] An invitation sends nothing until he taps
- [ ] Drive-through shows, all-day events, events in other towns, a plan past midnight, a holiday downtown
- [ ] With no signal on the day, the lot and its directions still work
- [ ] To 2.13.2 and back, with the plans and the picks intact
- [ ] Dark, Light, Phone colors, 360 and 448 wide, large text

## Order of work

- [ ] **P1.** Fix the lookup: the query, the failures, the keeping, the app's name, no invitations
- [ ] **P2.** Save the real answers and write the list of right answers
- [ ] **P3.** The new choice and how sure it is, tested against that list
- [ ] **P4.** The hand-checked venues and LEXPARK's prices
- [ ] **P5.** One function for the times, everywhere
- [ ] **P6.** The event page, Plan it, Where to park, and the day's line
- [ ] **P7.** What he tells it: used before, Easy or Hard, Not this one, somewhere else
- [ ] **P8.** The whole phone test, the release, then this page's boxes, `PLAN.md` and `DESIGN.md`

After P3, show the owner the list of venues with the app's pick for each, before building any screen. If the picks are wrong, nothing after that matters.

## Done when

- Every venue in the list gets the right lot, or honestly says it isn't sure. No wrong lot is ever picked automatically.
- Nothing on screen lacks a source.
- All the checks pass on the test phone.
- The owner has used it on three real outings and says the lot, the walk and the leave time were right.

## Ask the owner, once, before P3

1. How many more minutes would you walk to park for free? (5 is assumed.)
2. What's the longest walk you'd want with the little one? (10 minutes is assumed.)

## Not in this release

Live open spaces (no source), paying or reserving inside the app, Google's or any paid parking data, turn-by-turn walking, and parking on her iPhone app.
