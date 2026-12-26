# 6. Learning the app

Release **3.5**, with [what other people see](7-what-others-see.md) (see [the order](README.md#the-order)). Two small parts of it come earlier: the page What's new is opened from Settings' links, so 3.1 brings a first version of it, and each release adds its own tips.

<img src="pictures/screens/whats-new.jpg" width="32%" alt="What's new in 3.0"> <img src="pictures/screens/learn-the-app.jpg" width="32%" alt="Learn the app, as a line with where you stopped"> <img src="pictures/screens/learn-ask.jpg" width="32%" alt="Asking how to do something">

**Contents:** [What you get](#what-you-get) · [The drawings](#the-drawings) · [Today](#today) · [Steps](#steps) · [Tests](#tests) · [Done when](#done-when)

## What you get

- **What's new, once.** After an update, one page with the few things that changed, each with a picture. "Show me the first one" takes you to it. It never comes back by itself.
- **Learn the app as a line,** with where you stopped. Seven short tours; done ones fold up.
- **Ask it.** "How do I move a plan" answers in a sentence, and Show me points at the button on the real page.

## The drawings

[Board 56](pictures/rest/56-learning-the-app.jpg). Today's pages: [Learn the app](pictures/now/learn-the-app.jpg), [a tip](pictures/now/a-tip.jpg).

## Today

`tour.js` has everything the tips need: `TIPS` (each with an id, where it shows, what it points at, its words), `PARTS` (seven tours that open the right page and play its tips), `goPart` and `playPart`. What's missing is a way in that doesn't feel like homework.

## Steps

### N1. What's new
- [ ] A table, `NEWS`, newest first: `{ v: '3.1', d: '2027-01-10', say: 'Five things.', L: [{ pic: 'museum', h: 'Settings is one page', p: 'Tap one of you, or a row.', go: 'settings' }] }`. Five things at most per version, in his words, not a list of fixes.
- [ ] The page `news`: the newest version's things, each with its painting (`U.pic`) and a tap that opens it, then "Before that" with the older versions, folded.
- [ ] It opens by itself once, the first time the app is opened after an update (`store 'seenv'` against `A.version()`), and never over a page a notification or the widget opened. Skipping it counts as seen.
- [ ] A new install never sees it.
- [ ] It has 3.0's own five things to begin with, from the drawing.
- [ ] The release notes on GitHub are made from the same table, so there's one text to write.

### N2. Learn the app, as a line
- [ ] `learnView`: the hill with seven dots, the done ones white, "You're here" on the next. Under it the seven tours as stops: its name, what it shows, how many tips, and Start, Go on or Again.
- [ ] Where he stopped is kept (`S.tips.at` = [part, tip]); Go on starts there.
- [ ] "Tips on new pages" (the switch, from Settings) and "Do the two-minute setup again" are at the bottom.

### N3. Ask it
- [ ] A table, `HOWTO`: `{ q: ['move a plan', 'change the time', 'different time'], a: 'Open the plan, then tap its time.', x: 'It moves in your calendar, too.', go: … , at: '.st [data-act=ptime]' }`. About 40 to start, taken from the tips, the setup, and the things he has asked.
- [ ] Matching on the phone, the same way as Find a setting ([part 1, S10](1-options.md#s10-find-a-setting)): small words out ("how do I"), each word has to start a word in the question. Nothing is sent anywhere.
- [ ] The answer is one sentence. **Show me** opens the real page and puts one tip's ring on the real button (`playPart`'s own way of pointing). With nothing to show it on (no plan to move yet), it says so: "You'll see it once you have a plan."
- [ ] Settings turn up here too ("where's the nap"), with their own control.
- [ ] No answer: the three nearest, then "Nothing about that yet", and the words are kept on the phone in About, so he can tell Claude what was missing.
- [ ] A test goes through every row: its page opens and the thing it points at is there. So an answer can't go stale when a page changes.

### N4. The tips that are missing
From 3.0's own leftovers:
- [ ] The tickets he saved, on the plan's page.
- [ ] Where he parked, on the outing day.
- [ ] The emails' cover, on the widget's page (with 3.2, this becomes the shutter's tip).
- [ ] 3.1's tips are in [part 1, S14](1-options.md#s14-tips-light-big-text-words).

### N5. An empty page teaches
- [ ] Go through every page with nothing on it (no plans, no saved ideas, no ratings, no tickets, no sources of his own, a day with no events) and check that each says what goes there and has the one button that puts something there. Most do since 3.0. List the ones that don't, and fix them here.

## Tests

- [ ] *What's new:* after updating, once; not after a second start; not on a new install; not over a page a notification opened.
- [ ] *Every row of `NEWS`, `HOWTO` and `TIPS`* opens its page and finds its target, in both looks.
- [ ] *Go on* starts at the right tip after closing the app.
- [ ] *Three questions typed three ways each* give the same answer.

## Done when

- He can find out how to do anything in the app without asking Claude.
