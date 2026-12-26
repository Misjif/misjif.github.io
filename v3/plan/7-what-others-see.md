# 7. What other people see

Release **3.5**, with [learning the app](6-learning.md) (see [the order](README.md#the-order)).

<img src="pictures/screens/invitation-in-a-text.jpg" width="240" alt="An invitation in a text message"> <img src="pictures/screens/plan-in-a-calendar.jpg" width="240" alt="A plan in a calendar app"> <img src="pictures/screens/settings-on-her-iphone.jpg" width="240" alt="Settings in her iPhone app">

**Contents:** [What you get](#what-you-get) · [An invitation in a text](#an-invitation-in-a-text) · [A plan in the calendar](#a-plan-in-the-calendar) · [Steps](#steps) · [Tests](#tests) · [Done when](#done-when)

The drawing: [board 57](pictures/rest/57-what-other-people-see.jpg). Her Settings page is in [part 1, S13](1-options.md#s13-her-iphone-app).

## What you get

- **An invitation that looks like one.** In a text it shows a painting that fits the event and "Come with us", instead of the app's name.
- **A plan in the calendar that helps you leave.** It says "Leave at 10:45", reminds you then, says where the tickets are, and opens in the app with a tap.

## An invitation in a text

Today `web/e/index.html` is one page for every event: the event travels after the `#` in the link, so nobody's server ever sees it. That's worth keeping. It also means the app that draws the preview can't know which event it is, because that part of a link is never sent.

**So the picture says what kind of thing it is, and the message says the rest:**

| Part | Where it comes from |
|---|---|
| "Noon Year's Eve Party, Thursday at 11 AM. We leave at 10:45." | The message's own words (`sendWords`), as now |
| The painting, "Come with us", "From Family Events" | A small page for that kind of event |

The drawing shows the day and time inside the preview, too. That would need the event in a part of the link a server can see. Not worth it.

- One page per painting (there are 17: `storytime`, `shows`, `holiday`, `make`, `moving`, `family`, `drive`, `museum`, `train`, `party`, `park` and so on): `e/party/`, each a copy of `e/index.html` with its own three lines at the top: title "Come with us", its picture, and a sentence that's true of all of them ("An outing in Lexington").
- Links already sent keep working: `e/` stays.
- Links become `…/family-events/e/party/#…`.

## A plan in the calendar

`CalWrite.java` writes the plan's name, its place, and "Planned in Lexington Family Events" with its web page. It also tells Android it belongs to this app, but nothing answers when a calendar app asks to open it.

| | Today | New |
|---|---|---|
| Notes | "Planned in Lexington Family Events", the web page | "Leave at 10:45. The tickets are in Family Events.", the web page |
| Reminder | None | At the time to leave |
| A tap on "Open in Family Events" | Nothing | The plan's page |

- **"The tickets are in Family Events"** only when there are tickets, and never the tickets themselves or their numbers: a calendar can be shared, and his plans can go to a calendar she sees.
- **One reminder, not two.** If the app's own "Time to leave" is on, his phone would ring twice. So the calendar's reminder is written only when that is off, or when the plan goes to a calendar she sees too. The page says which: "The calendar reminds you" or "The app reminds you".

## Steps

### O1. Pictures for the previews
- [ ] `web/e/pics/<kind>.jpg`: each painting (`assets/art/*.webp`) cut to 1200 × 630, under 300 KB, with a soft dark foot and the small icon. Made by a script kept in `tools/`, so new paintings get theirs.
- [ ] `web/build.mjs` writes `e/<kind>/index.html` for each kind in `ART` that an event can have, from `e/index.html`, with `og:title`, `og:description`, `og:image` (the full address), `og:image:width` and `height`, `twitter:card` = `summary_large_image`. Its files (`e.js`, `e.css`) are asked for one folder up.
- [ ] `sendLink` in `send.js` puts the kind in the address (it already sends it inside, as `p`).
- [ ] The page itself doesn't change: it reads the event from after the `#`, as now.
- [ ] Try it for real before release: a text to himself in the app he uses and in hers. Previews are kept by those apps, so test with a fresh link each time.

### O2. Links that open the app
- [ ] On his own phone, a Family Events link opens in the app, not the browser. An intent filter for `https://misjif.github.io/family-events/e/` with `autoVerify`, handled like a shared link.
- [ ] That needs this app added to the site's `/.well-known/assetlinks.json` on `main`: the app's id and its key's SHA-256. **The file already has two other apps' entries. Add one, change nothing else.**
- [ ] Off if he'd rather have the browser: Android's own setting for the app.

### O3. The calendar entry
- [ ] `CalWrite`: the new notes, from the page (`toCal` in `after.js` already sends the plan; add `lv` and `tix`). When tickets are added or the time changes, the entry is written again.
- [ ] The reminder: a row in `CalendarContract.Reminders`, method alert, minutes = start minus leaving. Replaced, not added, each time.
- [ ] An activity filter for `android.provider.calendar.action.HANDLE_CUSTOM_EVENT` with `vnd.android.cursor.item/event`. The address is already written (`fe-plan://` and the plan's id): open that plan. A plan that's gone: "That plan isn't here any more", and Our week for its day.
- [ ] Whether a calendar app shows that button is up to it. Look in Google Calendar and in Nori on his phone.
- [ ] Plans already in the calendar get their new notes the next time they change, not all at once.

## Tests

- [ ] *Each kind's page* exists, has its picture, and opens the event from its link; `e/#…` still does.
- [ ] *The link in the message* has the event only after the `#`.
- [ ] *The calendar entry* on the test phone has the notes, one reminder at the right minute, and none when the app's own is on; moved with the plan; gone with it.
- [ ] *Open from the calendar* (the same message the calendar app sends) opens the plan.
- [ ] *A private thing never crosses:* the entry and the message have no ticket number, no name of the little one, no part of town.

## Done when

- Someone who gets the link knows it's an invitation before they tap it.
- With the app never opened that day, the calendar still gets them out the door on time.
