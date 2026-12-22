**Lexington Family Events 1.18: polish and fixes.** It installs over 1.17 and keeps everything. No new features. This version fixes what a full check of the app turned up.

- **No more double calendar entries.** A planned event that's already in your calendar now says "On your calendar", and a tap opens that entry. Before, it said "Add to calendar", which would have added it a second time.
- **"Going?" says where the plan goes.** Planning an event puts it on Today, in the weekly check-in and in your calendar, and the card now says so.
- **Today's date fits on one line.** The weekday moved up beside "Today".
- **A calmer check-in week.** A school break shows once, with the day school is back, instead of on all seven days.
- **The location card can be put away.** "Not now" hides it on planned events. About → Location can still turn it on.
- **The 2-wide widget shows the whole temperature.** The time, temperature and weather icon are a little smaller at that size, so nothing is cut off.
- **Behind the scenes:** if your calendar won't take a plan, the app tries once per session instead of on every screen redraw. Unused images and colors are gone. Three tests that could pass without really checking (one that could never fail, and two that could skip quietly) now check for real or report the skip.
