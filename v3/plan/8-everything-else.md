# 8. Everything else that's still open

Everything we've talked about that isn't built, other than the seven parts drawn on 25 December. Each says what it is, what it waits on, and how to do it. Most of these were written down earlier in [`PLAN.md`](../../PLAN.md); this page has them in one place, brought up to 3.0.

| | What | Waits on |
|---|---|---|
| [A](#a-her-iphone-app-on-3x) | Her iPhone app on 3.x | **The owner says when** |
| [B](#b-gmail-on-the-widget-the-one-time-registration) | Gmail on the widget: the one-time registration | **The owner, five steps** |
| [C](#c-the-two-phones-together) | The two phones, together | **The owner, a Firebase setup** |
| [D](#d-paintings) | Paintings | The owner, if he wants to make them |
| [E](#e-any-town) | Any town | Everything before it |
| [F](#f-small-things-still-open) | Small things still open | Nothing, or his phone |
| [G](#g-facts-to-check-by-hand) | Facts to check by hand | The date |
| [H](#h-more-options-later) | More options, later | [Part 1](1-options.md) |
| [I](#i-ideas-kept-from-the-earlier-looks) | Ideas kept from the earlier looks | The owner picks |

## A. Her iPhone app on 3.x

It's made from the same pages as his (`v3/web/build.mjs`) and stays on 2.13.2 until the owner says. **Nothing moves it by itself.**

- [ ] The owner says go.
- [ ] Before that: build it here (`node v3/web/build.mjs`), open it at an iPhone's sizes (375 × 667, 390 × 844, 430 × 932), in the three looks, paired with a stand-in, and go through every page. What only his phone can do must be hidden, not broken: the widget, notifications, his calendar, tickets, his sources.
- [ ] A commit with `[sign] [her phone]`. The workflow then writes `family-events/` on `main`, and `e/` with it.
- [ ] **`main` belongs to other apps, too** (`little-milestones`, `repair-hq`, a shared `.well-known`). Write only inside `family-events/`.
- [ ] Her app keeps a copy for offline (`sw.js`), so the new one shows at the second opening. Check that what she has kept (`localStorage`) is read by the new one.
- [ ] A way back: the 2.13.2 build of her app, kept as a file on the release, and one command to put it back.
- [ ] Order: do it with or after 3.1, so she gets the new Settings once.

## B. Gmail on the widget: the one-time registration

The app's part is done since 2.13. Google has to know the app before "Sign in with Google" works. Only the owner can do this, once, and nobody else ever has to.

- [ ] console.cloud.google.com: a new project, "Family Events".
- [ ] APIs & Services, Library: Gmail API, Enable.
- [ ] Google Auth Platform: get started as **External**, then Audience, **Publish app** (In production). Not Testing: sign-ins there end after 7 days.
- [ ] Data access: add `https://www.googleapis.com/auth/gmail.metadata`.
- [ ] Clients, Create client, **Android**: package `app.blackmoor.familyevents`, SHA-1 `76:4C:2F:96:1F:9E:7C:9B:10:9E:15:C1:4E:97:EA:BE:BD:75:3F:84` (the public fingerprint of the app's key; it isn't a secret).
- [ ] On his phone: Settings, The widget, Emails, Sign in with Google. "Google hasn't verified this app" is expected: Advanced, then Go to Family Events.
- [ ] He says what Settings shows afterwards. If it isn't "Signed in", the words there say which step is missing (`GMWHY` in `tix.js`).

Until then the widget's emails come from the phone's own notifications, as now.

## C. The two phones, together

What it adds: she can ask him for something and he can answer in one tap; both see events the other adds; her phone gets notifications; a plan reaches both calendars. The full design is in `PLAN.md`: "Batch 5: together" and "9. Her iPhone and shared picks".

**First, the owner's setup** (about 30 minutes, in the order that makes each step useful by itself):

- [ ] The Firebase project "Family Events": Realtime Database (US), Anonymous sign-in, the rules from section 9. Its web config becomes the repository secret `FE_FIREBASE`. **That alone turns on pairing,** asks and shared plans while both apps are open.
- [ ] Blaze, with a budget alert (two people stay inside what's free).
- [ ] Web Push certificate's public key → secret `FE_VAPID`.
- [ ] An Android app in the project, `google-services.json` → secret `FE_ANDROID`.
- [ ] One deploy from Google Cloud Shell: `firebase deploy --only functions`. The function itself (`functions/`, about 60 lines: a new ask goes to the other phone, an answer to the asker) isn't written yet; Claude writes it first, and gives him the lines to paste.

**Then the app's part,** one release of 5 to 10:

1. [ ] Asks both ways: "Find us something for Saturday", and a one-tap yes.
2. [ ] Hers comes up on his phone and stays until he opens it, on any page. It opens the event with a quiet Yes, No, or a message at the bottom.
3. [ ] Events either adds from a link show on both.
4. [ ] A link in their messages becomes the event's card.
5. [ ] Notifications on her iPhone. An iPhone allows them only for the app on her Home Screen, and only after she taps a button for it.
6. [ ] Both calendars: his entry gets her as a guest; her address stays on his phone.
7. [ ] A copy of ratings, notes, Our year and settings every night, to her phone or a file. **Never** the little one's details, tickets or emails.
8. [ ] In the new Settings: her page gets "What she can change", Notifications gets "Anna asks, or answers" ([part 1](1-options.md)).

**The rule that doesn't bend: the little one's details never cross.** Not in the feed, an ask, a plan, a backup or a picture.

## D. Paintings

3.0's paintings are made by programs (`v3/tools/paint/art.py` makes them all), so they can be changed one at a time. Two ways to go further:

- [ ] **His from Gemini,** if he makes them: the farm at four times of day (13 pieces, written as a page in his chat). They replace the ones in `assets/sky/` and `assets/wall/` one for one: same file names, same sizes, plain backgrounds that can be cut out, no words in them, and the fence and oak where they are now, because the lock screen's day line will sit on the rail ([part 4](4-lock-screen.md#where-the-fence-is)).
- [ ] **More kinds of events,** by program: a pool, a game to watch, a class or craft, food. Today those share a painting with something close (`artOf` in `ui.js`).
- [ ] Each new painting also gets its color (`ART`), its picture for invitations ([part 7](7-what-others-see.md)), and a look in Light.

## E. Any town

So a family anywhere could use it. It comes last: it changes where everything gets its facts.

- [ ] First start: the town, permissions, pairing, birth dates kept only on the phone and locked, kinds of outings, how far.
- [ ] Events: library calendar systems that many towns share, city calendar feeds, Ticketmaster's free lookup, places from OpenStreetMap, and Add from a link. Smaller towns will have fewer.
- [ ] What's written by hand for Lexington today (`ideas.js`'s places and hours, the holiday lists, meters, school days) moves behind one "town" file, so another town is another file.
- [ ] Android will ask for a registered developer for apps from outside Google Play in more countries over 2027. A free account covers a few phones. Check what applies before sharing it with anyone.
- [ ] A name and an icon that aren't Lexington's.

## F. Small things still open

- [ ] **Tips** for the tickets he saved, where he parked, and the emails' cover: [part 6, N4](6-learning.md#n4-the-tips-that-are-missing).
- [ ] **The countdown's buttons** can fold away when the app has other notifications up, on a phone without Live Updates. Look on his phone first.
- [ ] **The tickets step of the phone test** is skipped after 9:30 PM, because it needs an outing later the same day. Give the test phone a fixed clock instead of the real one.
- [ ] **Sharing a screenshot into the app** (a ticket) can't be tested on the test phone. The owner tries it once: share a picture, pick Family Events.
- [ ] **3.0's eight small fixes** are on the branch and ship with 3.1. They're listed in `PLAN.md` under "Since 3.0".

## G. Facts to check by hand

The app reads events by itself. These are written into it, so someone has to look:

| When | What | Where in the code |
|---|---|---|
| January 2027 | Shaker Village's winter hours (2027's dates weren't posted on 25 Dec 2026) | `ideas.js` |
| Early January 2027 | Whether the Transit Center garage moved to the higher prices (LEXPARK's Rates & Hours page) | `tix.js`, PARKAT |
| Spring 2027 | The school calendar for 2027–28; whether March 19 was a school day | `data.js` |
| Every August | The library's holiday list for the next year (in through November 2027) | `data.js` |
| Every October | The light shows: dates, prices, days off | `data.js` |
| Twice a year | The hours of the places in Ideas; downtown's meters and garages | `ideas.js`, `tix.js` |
| Every December | Where to park at the places events come back to: every lot, price and warning, from the venue's, the city's or LEXPARK's own page, with the date it was read (plan 10-parking.md) | `tix.js`, PARKAT |
| When a source goes quiet | Its page has probably changed. Settings says which one | `data.js`, `feeds.js` |

## H. More options, later

[Board 48](pictures/options/48-room-for-more-options.jpg) shows a year of them, and the front page stays the same length. None is promised; each needs his yes. Where it would live:

| On | Options |
|---|---|
| A new person | A second little one (their own nap, bedtime, ages), a grandparent (what to send them, drives from their house), a sitter (their hours, and dates for two) |
| Notifications | Library books due, snow days, a reminder to pack the night before |
| The widget | On a watch, a tablet on the wall |
| Look | Bigger text, less motion, his own photos in the sky, three strengths of color |
| Where events come from | Library cards, the school's calendar, a friend's list |
| Privacy | A copy in his own Drive, a lock on the app |

Some of these are bigger than an option. **A second little one** touches everything that asks about the nap (`NAP`, `little`, `forWho`, `hardFor`), so it's a release of its own.

## I. Ideas kept from the earlier looks

Good ideas from the looks that weren't chosen, which don't fight with 3.0 ([how we got here](9-how-we-got-here.md)):

- [ ] **Three strengths of color** in Look: calm, as it is, bright. Quilt worked these out: how much color each has, not which.
- [ ] **A photo of where you parked,** on the outing day, gone by itself the next morning.
- [ ] **Your favorites in Our year,** the places you gave 9 or 10, with Go again.
- [ ] **Compare two** side by side: the same line for each, one under the other. Decide shows two already; this would work from any list.
- [ ] **A press on any fact shows where it came from:** its page, when it was read, or that it's a guess.
