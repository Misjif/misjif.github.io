# 9. How we got here

Four looks were drawn before 3.0 was built, and each left something in it. Every picture is kept, so nothing has to be drawn twice, and so a later "remember the one with the ticket?" has an answer.

| | Look | Drawn | In a word | What became of it |
|---|---|---|---|---|
| 1 | [The first look](#1-the-first-look) | 24 Dec, evening | Orderly | Its order stayed |
| 2 | [Patchwork](#2-patchwork) | 24 Dec, late evening | Every fact its own shape and color | Saved as its own idea |
| 3 | [Quilt](#3-quilt) | 24 Dec, night | The middle of the two | Saved as the middle route |
| 4 | [Thread](#4-thread) | 25 Dec, morning to afternoon | One line, in order | **Built as 3.0** |
| 5 | [The untouched areas](#5-the-untouched-areas) | 25 Dec, evening | The same line, everywhere else | [This plan](README.md) |

## Where it started

Asked for on 24 Dec 18:32: "take a full polishing pass of the app, every single screen of the app should be screenshoted and compared … Look for inconsistencies across the UI design, amateur moves, ways to make the layout and presentation of information better … leave no stone unturned".

All of 2.13.1's screens were photographed in three looks and measured: 30 text sizes, 9 weights, 24 kinds of corner, 44 text colors, and 33 boxes on one event's page. What was wrong is in [`research/audit-of-2.13.md`](research/audit-of-2.13.md); ten things that were simply broken were fixed in 2.13.2. What designers and studies say is in [`research/`](research): [other apps](research/comparable-apps.md), [the studies](research/evidence.md), [leading designers](research/master-designers.md), [Google's and Apple's guides](research/platform-guides.md).

## 1. The first look

[Fourteen boards](pictures/looks/first), from [an event, today and new](pictures/looks/first/01-event-page-today-and-new.jpg) to [what it's made of](pictures/looks/first/14-what-it-is-made-of.jpg).

- **The idea:** calm order. 33 boxes down to 8, six text sizes, three weights, four corners, six text colors. One picture per kind of event, painted in the farm's own style. The same few parts on every page: the answer, a line of the day, two buttons, rows.
- **Four colors with a job:** Lantern (the next step), Clear (yes), Barn (no, or something's missing), Nap.
- **Two bolder versions** were drawn beside it: [the poster and the path](pictures/looks/first/13-the-other-option.jpg). The path, a day read top to bottom, is where Thread came from in the end.
- **What the owner said** (24 Dec 19:49): some functions seemed lost instead of better shown, and some color was lost and made alike. He asked for information "broken up in intelligent ways", with boxes at different sizes "according to the type of information inside the boxes".
- **What 3.0 kept:** a painting for every kind of event, the numbers above (six sizes), color with a job, the painted sky at every hour.

## 2. Patchwork

[Twelve boards](pictures/looks/patchwork). Start with [what each shape means](pictures/looks/patchwork/01-what-each-shape-means.jpg).

- **The idea:** find a fact by its shape, before reading. Leaving is a round clock, getting in is a ticket, the place is a map with a pin, the crowd is an arch that fills with people, the little one is a ruler of ages. The answer is a wide patch in green, amber or coral. What matters most that day gets bigger: twenty minutes before leaving, the clock takes over.
- **Why it could work:** in one test on phones with 96 people, the right item was found in about 14 seconds when each kind had its own color and icon, and 22 with words alone ([Nielsen Norman Group](https://www.nngroup.com/articles/visual-indicators-differentiators/)). Icons in a few different sizes were found again 22 to 32% faster in two small studies ([Aziz and Uddin](https://cs.uwaterloo.ca/~dvogel/gi2026/papers/1079a.pdf)).
- **What it costs:** more to look at, and each shape drawn three times (his app, her iPhone, the widget). It had a switch, Calm: softer color, nothing tilted.
- **What the owner said** (24 Dec 22:36): save it "as its own seperate idea", then "take it back a little".
- **What 3.0 kept:** the ticket and the clock as things you know at sight (the tickets page, the dial), size for what matters now, and numbering every fact on the old page to prove none was lost ([event](pictures/looks/patchwork/02-event-page-today-and-new.jpg), [Home](pictures/looks/patchwork/03-home-today-and-new.jpg)).

## 3. Quilt

[Sixteen boards](pictures/looks/quilt). Start with [one event in all three looks](pictures/looks/quilt/01-event-page-in-all-three-looks.jpg).

- **The idea:** the first look's order with Patchwork's pictures. Every fact has a fixed place: the ticket left, the map right, the little one under the ticket, the crowd under the map. One loud piece, the answer. The boxes differ in width inside straight outside edges.
- **Measured,** the same six screens in each: how much of the screen was a color other than navy came to 3% in the first look, 24% in Quilt, 40% in Patchwork. An event's page was 1.3, 1.6 and 1.9 screens long.
- **Three strengths of color** ([board 9](pictures/looks/quilt/09-one-page-three-strengths.jpg)): quiet, middle, strong. Nothing moves, only the color changes, so it isn't learned again.
- **Why the middle:** in a test with 165 people, finding something took 4.2 seconds on simple sites and 7.3 on the busiest, even for people who like busy sites ([the study](https://par.nsf.gov/servlets/purl/10329924)).
- **What the owner said** (25 Dec 10:45): save it as the middle route, then start over from the app as it was: "small changes BIG impact".
- **What 3.0 kept:** a fixed order on every page, the week as one 8-to-8 line so naps stack up, the pages it was first to draw (day trips, a closed day, the drive there). The three strengths are still [an idea](8-everything-else.md#i-ideas-kept-from-the-earlier-looks).

## 4. Thread

[Forty-two boards](pictures/thread), in three rounds: [1 to 18](pictures/thread/01-one-event-today-and-new.jpg) the case for it, [19 to 32](pictures/thread/20-home-at-the-same-moment.jpg) Home, Find and the rest, [33 to 42](pictures/thread/33-the-first-start.jpg) what was still missing.

**What had been wrong all along:** the app sorted facts by kind (When, Where, What to expect, About), but you use them in order: book, leave, get there, go in, home for the nap. The three looks before had only changed the wrapping. Thread sorts by when you need it, on one thin line, so the boxes can go.

**Five small changes** ([board 3](pictures/thread/03-five-small-changes.jpg)):

1. **Say it once.** How busy it would be was on the old page five times.
2. **Put it in order.** The weather sits by "Leave home", the crowd by the place.
3. **Let go of the boxes.** Only what you can press has a shape.
4. **Line it up.** Times in one column, words in the next, on every page.
5. **Answer first.** "Thursday at 11 AM. You're free, and it ends right as the nap starts."

**The same event, counted the same way in each** ([board 18](pictures/thread/18-four-looks-at-one-event.jpg)):

| | Screens long | Words | Boxes | Text sizes |
|---|---|---|---|---|
| 2.13.2 | 2.1 | 210 | 14 | 12 |
| Patchwork | 1.9 | 177 | 8 | 8 |
| Quilt | 1.6 | 171 | 8 | 8 |
| Thread | 1.1 | 115 | 0 | 6 |

**What it borrowed from the best:**

| Who | What they do | In 3.0 |
|---|---|---|
| [Flighty](https://developer.apple.com/news/?id=970ncww4) | A line per flight, like an airport board, that changes with the stage of the trip | A line per stop; Home goes from Plan it to "Leave in 20 minutes" by itself |
| [Linear](https://linear.app/now/behind-the-latest-design-refresh) | Fewer dividers, smaller icons, softer color, so nothing shouts without a reason | No dividers, small gray icons |
| [Oura](https://ouraring.com/blog/hi/new-app-design/) | Today opens with one big thing | Home opens with one good idea |
| [Things](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/) | Space and bold type do the sorting | The same |
| [Apple's designers](https://developer.apple.com/videos/play/wwdc2025/359/) | List everything, then remove, rename and group | How the five changes were made |
| [Google's research](https://research.google/pubs/usability-hasnt-peaked-exploring-how-expressive-design-overcomes-the-usability-plateau/) | Eyes found the right thing 33% faster when size and color marked what mattered | The answer is the biggest sentence; one gold button |
| [Jakob Nielsen](https://www.uxtigers.com/post/card-pattern) | Cards are for browsing, tables for comparing | Pictures only where you browse; "this one or that one" is a table |
| [Refactoring UI](https://www.refactoringui.com/previews/labels-are-a-last-resort) | A label on every fact makes them all look equally important | "Usually busy, so be a little early", not "Crowd: Busy" |

**The other ways to show it.** The owner asked (25 Dec 12:32) whether boxes and threads are all there is. Six ways lead the field, and 3.0 uses each where it's strongest:

| Way | Good for | In 3.0 |
|---|---|---|
| The line | Things that happen in order | An event, a day, an outing |
| The landscape | The shape of a whole day at a glance | [The hill on Home](pictures/thread/21-how-home-works.jpg) |
| The dial | How much is left | [Tap the hill](pictures/thread/23-the-day-as-a-dial.jpg) |
| One at a time | Choosing on a tired day | [Low on energy, Decide](pictures/thread/24-one-at-a-time.jpg) |
| The sentence | Saying what you want | [Find](pictures/thread/26-find-by-asking.jpg) |
| The sorted list | Browsing many | [Find, sorted four ways](pictures/thread/25-find-sorted-four-ways.jpg), 67 rows that were 26 different things, each now listed once |

Boxes stayed where they help: a picture to browse by.

**What to watch for,** said before it was built, and worth asking him now that it is:

- [ ] Do kinds of events need more color? The small gray icons can carry it without a box.
- [ ] Does he find what's behind the underlined words?
- [ ] Are the sentences ever wrong? Then they should say less.
- [ ] Do the paintings repeat too much? Seven were added since; more are in [part 8](8-everything-else.md#d-paintings).
- [ ] Changing the day in Find takes one more tap than it did. Does he miss it?

**And while it was being built** (25 Dec 14:48): "Don't lose the high quality (ish) artwork, and don't let the work I did to help you understand color variation, tones, gradients, shading, etc. … get lost". That's why [`DESIGN.md`](../DESIGN.md) has the color work written down, painting by painting.

## 5. The untouched areas

[Fifteen boards](pictures), 43 to 57: [the options menu](1-options.md), [the widget](2-widget.md), [the icon and the opening](3-icon-and-opening.md), [the lock screen](4-lock-screen.md), [on its side](5-on-its-side.md), [learning the app](6-learning.md), [what other people see](7-what-others-see.md). They're what this plan is for.
