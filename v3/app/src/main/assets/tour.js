'use strict';
// Lexington Family Events 3.0: the guided tour. The first time a page opens, its tips play: the page goes dark, one thing stays lit, and a
// line leads from it to a few words. On by default. Settings turns them off; the ? at the top of each page plays its tips any time.
// Each tip has its own id, so a new feature's tip shows once after an update. To add one: a row here (page, what it points at, title, words)
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
const TIPS = [
  { id: 'new-3', s: 'today', q: '#pkt, #view .deck + .in, #view .big', w: 'his', up: 1, t: 'This is ' + (A?.version?.() ?? '3.2'), x: 'Everything you had is still here. Each page starts with the answer, and the rest hangs on one line, in the order you need it.' },   // only where 2.x was before
  { id: 'q-help3', s: 'today', q: '#view .qb', t: 'Tips for any page', x: 'Tap the ? at the top of a page for a short tour of it. Tap it again to stop.' },
  // his phone
  { id: 'n-hill', s: 'today', q: '#view .gr .hit', t: 'Your day, on a hill', x: 'The dot is now. Plans are the bold parts, the nap is violet and her shift is tan. Tap it to see what’s left of the day.' },
  { id: 'n-pick', s: 'today', q: '#deck', w: 'his', t: 'One good idea', x: 'Swipe it for two more. The words under it say when to leave, and if you’re home before the nap.' },
  { id: 'n-plan', s: 'today', q: '#pkb .sp', w: 'his', t: 'Plan it', x: 'The one gold button. It goes in your plans and your calendar. The arrow has more ways, like a maybe.' },
  { id: 'n-rate', s: 'today', q: '#hrw', w: 'his', t: 'How was it?', x: 'One drag after an outing. What you liked comes up more, and favorites come back next year.' },
  { id: 'n-asks', s: 'today', q: '#view [data-act=ayes]', t: 'A question for you', x: 'When one of you asks about an event, it waits here until it’s answered.' },
  { id: 'h-week3', s: 'today', q: '#view .wknote', w: 'web', t: 'The week ahead', x: 'His weekly summary lands here.' },
  { id: 'h-plans3', s: 'today', q: '#view .herp', w: 'web', t: 'What’s planned', x: 'Who’s got it, and how far along it is. “I’ve got this” takes one.' },
  { id: 'n-line', s: 'today', q: '#view ol.th .st', t: 'The rest of it, in order', x: 'Top to bottom is how the day goes. Tap anything for all about it.' },
  { id: 'n-who', s: 'today', q: '#view [data-act=who]', w: 'his', t: 'Who’s going', x: 'All of you, or just you and your little one. What fits changes with it.' },
  { id: 'n-low1', s: 'today', q: '#view .lowb .bxa', w: 'his', t: 'Ask for help', x: 'The words are ready. It opens your share screen, and nothing goes until you send it.' },   // 3.13
  { id: 'n-bar', s: 'today', q: '#view .b3', w: 'his', t: 'Or something else', x: 'Plan a day picks one for you. Low energy asks less of you, just for today. Empty keeps a day free, on purpose.' },   // 3.12: it was three rows at the foot of the page
  { id: 'n-hill7', s: 'today', q: '#view .hhl', w: 'his', t: 'Your week, on one line', x: 'Tan is her shift, and a white house is her day off. Tap a day, and it opens underneath.' },
  { id: 'n-week', s: 'today', q: '#view [data-act=allweek]', t: 'Everything this week', x: 'All of it, by day, in Find.' },
  { id: 'n-tabs', s: 'today', q: '#tabs', t: 'Tabs that never move', x: 'Now, everything there is, your week, your plans, and places to go any day.' },
  { id: 'n-set', s: 'today', q: '#view [data-act=info]', t: 'Settings', x: 'A page for each of you, and one for each part of the app. A coral dot here means something needs you.' },
  { id: 'n-hold', s: 'today', q: '#view .st.nap[data-hold], #view .hz[data-hold=nap]', w: 'his', t: 'Hold the nap to move it', x: 'Press and hold it, here or on any page, for just that day or every day. Hold the weather or an event, too.' },
  // Find
  { id: 'e-say', s: 'explore', q: '#q', t: 'Say what you want', x: 'Type it your way: “quiet Saturday morning”, “trains”, “free tonight”. Any order works.' },
  { id: 'e-ask3', s: 'explore', q: '#fsay', t: 'Or change the sentence', x: 'Tap an underlined word to change what, when, or who for.' },
  { id: 'e-seg', s: 'explore', q: '#fseg .seg', t: 'Four ways to sort it', x: 'Best first, by day, nearest first, or by kind. Each thing is listed once, with all its dates.' },
  { id: 'e-link3', s: 'explore', q: '[data-act=lkpaste]', w: 'his', t: 'Add from a link', x: 'Found one somewhere else? Share its page to Family Events, or copy its link and tap here. The app reads it for you.' },
  { id: 'h-link3', s: 'explore', q: '[data-act=lkpaste]', w: 'web', t: 'Add from a link', x: 'Copy a link and tap here. His phone reads it, and it shows up for you both.' },
  // Ideas
  { id: 'i-say', s: 'ideas', q: '.isay', t: 'Places, any day', x: 'Tap an underlined word to change where, when, or who for.' },
  { id: 'i-seg', s: 'ideas', q: '#view .seg', t: 'Sort them your way', x: 'The best for right now, the nearest, the quietest, the last to close, or by kind.' },
  { id: 'i-hill', s: 'ideas', q: '#view .gr svg', t: 'The road from home', x: 'Each dot is a place, by how many minutes away. Settings says where home is.' },
  { id: 'i-map3', s: 'ideas', q: '[data-act=ideamap]', w: 'his', t: 'On a map', x: 'The same places as pins.' },
  // Our week
  { id: 'p-weekw', s: 'plan', q: '#view .wd', w: 'web', t: 'Each day, lying down', x: '8 AM to 8 PM: the plans in bold, your shift in tan. What’s left is open.' },
  { id: 'p-week', s: 'plan', q: '#view .wd', w: 'his', t: 'Each day, lying down', x: '8 AM to 8 PM: your plans in bold, the nap in violet, her shift in tan. A lit day is her day off.' },
  { id: 'p-month', s: 'plan', q: '#view [data-act=month]', w: 'his', t: 'Four weeks ahead', x: 'Our month has her work days and days off, as far as her schedule is out.' },   // 3.11
  { id: 'p-ideas', s: 'plan', q: '#view [data-act=decide]', w: 'his', t: 'An open stretch', x: 'Tap it for two good ideas, side by side.' },
  { id: 'p-ci3', s: 'plan', q: '#view [data-act=checkin]', w: 'his', t: 'Plan the week', x: 'Five minutes, one step at a time, and a summary to send her.' },
  { id: 'p-book3', s: 'plan', q: '#view [data-act=bsortp]', t: 'Book ahead', x: 'What needs a ticket or a sign-up, soonest to run out first.' },
  { id: 'p-win', s: 'plan', q: '#view .win', w: 'his', t: 'When you’re all free', x: 'On her work days, drag the ends to when all of you could go out.' },
  { id: 'p-saved', s: 'plan', q: '#view [data-act=saved]', t: 'Saved for later', x: 'Everything you starred, and links with no date yet.' },
  // Plans
  { id: 'l-next', s: 'plans', q: '#view .big', t: 'What’s next', x: 'When to leave, and what’s still to pack or book.' },
  { id: 'l-rsvp3', s: 'plans', q: '#view .rsvp', w: 'his', t: 'Going, Maybe, Not going', x: 'One tap on any plan. Not going takes it off your calendar and keeps the tickets. Undo, or Going, brings it back.' },   // 3.7
  { id: 'l-edit', s: 'plans', q: '#view [data-act=pedit]', w: 'his', t: 'Change them', x: 'Get ready, or move one to another day. Your calendar follows.' },
  { id: 'l-add', s: 'plans', q: '#view [data-act=planadd]', w: 'his', t: 'Add your own', x: 'Anything, on any day, at any time. An invitation or a link works, too.' },
  // an event
  { id: 'v-say', s: 'event', q: '#panel .say', t: 'The answer first', x: 'When it is, if it fits, and the one thing to know. Green works, coral needs a second look.' },
  { id: 'v-two', s: 'event', q: '#panel .two', t: 'Getting in, and getting there', x: 'How you get in on the left, directions on the right. Every page has them here.' },
  { id: 'v-line', s: 'event', q: '#panel ol.th', t: 'How it would go', x: 'From leaving home to the nap. Tap underlined words, like the crowd or the weather, for why.' },
  { id: 'v-src', s: 'event', q: '#panel .src', t: 'Straight from the source', x: 'Where it’s listed. On a plan’s day the app reads that page again, and says so if something changed.' },
  { id: 'v-move3', s: 'event', q: '#panel .dt[data-act=move]', w: 'his', t: 'Move it, not cancel', x: 'Another day of its run, in one tap. Your calendar follows.' },
  { id: 'v-ask3', s: 'event', q: '#panel [data-act=ask]', t: 'Ask each other', x: 'A quick question about this one. The answer is yes, no, or a message.' },
  { id: 'v-send3', s: 'event', q: '#panel .bar [data-act=sendopen]', t: 'Invite them', x: 'A text with when you’re leaving, and a page with the details. They don’t need the app.' },
  { id: 'v-plan3', s: 'event', q: '#panel .bar .sp', w: 'his', t: 'Plan it', x: 'It goes in your plans and your calendar. The arrow has more ways.' },
  { id: 'v-tix3', s: 'event', q: '#panel [data-act=tixin], #panel .rows [data-act=tix]', w: 'his', t: 'Your tickets, with the plan', x: 'Save a photo, a PDF or the number here once. At the door it opens bright, even with no signal.' },   // 3.5: once it's planned
  { id: 'v-rsvp3', s: 'event', q: '#panel .rsvp', w: 'his', t: 'Going, Maybe, Not going', x: 'Not going is one tap: off your calendar, tickets kept. Undo brings it back.' },   // 3.7: once it's planned
  // a place
  { id: 'd-say', s: 'idea', q: '#panel .say', t: 'Is it a good day for it?', x: 'If it’s open, how busy it gets, and when to go.' },
  { id: 'd-day', s: 'idea', q: '#panel .dts', t: 'Another day?', x: 'Tap one, and the visit moves to it.' },
  { id: 'd-line', s: 'idea', q: '#panel ol.th', w: 'his', t: 'A good time to go', x: 'Around the nap, and when it’s quietest. For a longer drive, the nap can happen in the car.' },
  // the rest
  { id: 'd-two3', s: 'decide', q: '#panel .vs.head', t: 'This one, or that one', x: 'Only what’s different is listed. Pick one, or let the app pick.' },
  { id: 'c-step', s: 'checkin', q: '#panel .steps, #panel .dds', t: 'One step at a time', x: 'Five short steps. Skip any of them with Next.' },
  { id: 'y-day', s: 'mysat', q: '#panel .dts', w: 'his', t: 'Pick the day', x: 'Today, tomorrow or later this week. Only what really works that day comes up.' },   // 3.8: Plan a day (it was Plan my Saturday)
  { id: 'o-say', s: 'outing', q: '#panel .in .say', t: 'Leave on time', x: 'It counts down to leaving, and moves along with you: drive, park, in, home.' },
  { id: 'o-pack', s: 'outing', q: '#panel [data-act=opack]', w: 'his', t: 'Check things off', x: 'For your little one’s age and the weather. Tap what’s in the bag.' },
  { id: 'o-leave', s: 'outing', q: '#panel [data-act=oleave]', w: 'his', t: 'Leave at another time', x: 'Tap the time to leave earlier or later.' },
  { id: 'o-late3', s: 'outing', q: '#panel [data-act=olate]', w: 'his', t: 'Running late?', x: 'One tap moves everything 10 minutes.' },
  { id: 'o-park4', s: 'outing', q: '#panel [data-act=lots], #panel [data-act=spotset], #panel .bar [data-act=opark]', w: 'his', t: 'Where to park', x: 'The walk from the lot is in the time to leave. Tap Park for the best free and paid spots, what each costs, or your own spot. Once there, We’ve parked.' },   // 3.7: o-park3 before Free and Paid
  // Our month (3.11; her days off were a page of their own before)
  { id: 'm-look', s: 'month', q: '#view .seg', w: 'his', t: 'Three ways to see it', x: 'A calendar, a hill for each week, or only her days off. It opens the way you left it.' },
  { id: 'm-day', s: 'month', q: '#view [data-act=mday].off, #view [data-act=mday].on', w: 'his', t: 'Tap any day', x: 'It opens right here, hours and all. Dots mean her schedule isn’t out that far.' },
  { id: 'f-days3', s: 'month', q: '#view [data-act=oplan]', w: 'his', t: 'Plan one, or keep it free', x: '“Plan something” finds one outing. “Keep it free” says it’s open on purpose, and the reminder goes.' },
  { id: 'r-ten3', s: 'rate', q: '#panel .slide', w: 'his', t: 'One drag, 1 to 10', x: 'Then a few quick taps for next time. What you liked comes up more, and busier or quieter moves the guess.' },
  { id: 'a-fam', s: 'settings', q: '#panel .fam .fp', t: 'Sorted by who it’s about', x: WEB ? 'Tap one of you. What’s set shows right under the name.' : 'Tap one of you: the nap, her shifts, your calendar. What’s set shows right under the name.' },
  { id: 'a-rows', s: 'settings', q: '#fives', t: 'And the app itself', x: 'Each row says how it’s set, so most days you won’t have to open it.' },
  { id: 'a-find', s: 'settings', q: '#panel .fndb', t: 'Find a setting', x: 'Two letters are enough. Or say what’s bugging you, like “too many alerts”.' },
  { id: 'a-learn', s: 'settings', q: '#panel [data-act=learn]', t: 'All the tips, any time', x: 'Learn the app plays them again, a page at a time.' },
  { id: 'k-nap', s: 'kid', q: '#panel .hdrag', w: 'his', t: 'Drag the nap', x: 'Either end, right on the hill. It’s kept when you let go, and everything else works around it.' },
  { id: 'k-suit', s: 'kid', q: '#panel [data-opt=ages]', w: 'his', t: 'What suits them', x: 'It goes by the birth month, until you say otherwise.' },
  { id: 'hr-week', s: 'her', q: '#panel .gr svg', w: 'his', t: 'Her week, on the hill', x: 'Her shifts are the tan parts. Plans for all of you go around them.' },
  { id: 'u-apps', s: 'you', q: '#panel .apt', w: 'his', t: 'What things open in', x: 'Tap one to pick another app for it, here and on the widget.' },
  { id: 'u-home', s: 'you', q: '#panel [data-opt=home]', t: 'Where drives start', x: 'Just the part of town. The minutes to everything go from there.' },
  { id: 'nt-line', s: 'notif', q: '#panel ol.th', w: 'his', t: 'When each one comes', x: 'Each has a switch of its own. Two a day at most, whatever is on.' },
  { id: 'nt-pause', s: 'notif', q: '#panel [data-opt=pause]', w: 'his', t: 'A break from all of them', x: 'For today, this week, or until you say.' },
  { id: 'lk-three', s: 'look', q: '#looks', t: 'Three looks', x: 'Dark, light, or your wallpaper’s color. The app changes as you tap.' },
  { id: 'lk-homes', s: 'look', q: '#homes', w: 'his', t: 'Four ways to see Now', x: 'The sky and the pick stay. What’s under them changes.' },   // 3.12
  { id: 'lk-day3', s: 'look', q: '#panel [data-opt=dreamset]', w: 'his', t: 'Your day, on the counter', x: 'Stand the phone up while it charges: a clock with your day. Pick Family Events in Android’s screen saver settings.' },
  { id: 's-line', s: 'srcs', q: '#panel ol.th', w: 'his', t: 'When each one last answered', x: 'Tap one for what’s next from it, or to stop using one of yours.' },
  { id: 's-add3', s: 'srcs', q: '#panel .bar .go', w: 'his', t: 'Add your own', x: 'Paste a place’s calendar link or events page. It’s read with the rest, and nothing shows twice.' },
  { id: 's-near3', s: 'srcadd', q: '#panel [data-act=sanear]', w: 'his', t: 'Calendars near you', x: 'Tap one to try it. You see its events before anything is added.' },
  { id: 'pv-line', s: 'knows', q: '#panel ol.th', t: 'What’s kept, and where', x: 'Each line says where it is, and if it ever leaves this phone. Clearing it is at the bottom.' },
  { id: 'y-year3', s: 'year', q: '#panel ol.th .st', w: 'his', t: 'Your outings, kept', x: 'How each one went, and your note. Photos stay on this phone only.' },
  { id: 'w-pic', s: 'wtaps', q: '#panel .wgp', w: 'his', t: 'Your widget, right now', x: 'It says what Now says. Each part opens something, and you pick the apps.' },
  { id: 'w-shut3', s: 'wtaps', q: '#panel [data-opt=wshut]', w: 'his', t: 'A cover for your emails', x: 'Frost, Plain, Curtain, Night or Slats. A warm light comes on behind it when something new comes.' },
  { id: 'l-parts3', s: 'learn', q: '#parts', t: 'A tour for every part', x: 'Each one plays where it is. Go on starts where you stopped.' },
  { id: 'l-ask3', s: 'learn', q: '#panel .bar .fndb', t: 'Ask how', x: 'Type what you want to do. Show me points at the button.' },
];
let tour = null, tourT = 0;
const saveTips = () => store.set('tips', S.tips);
// the phone had the app before 3.0: it has seen tips that aren't here any more (the three that went with 3.1 don't say that)
const upgraded = () => Object.keys(S.tips.seen ?? {}).some(k => !TIPS.some(t => t.id === k) && !['a-look3', 'a-srcs3', 'a-widget3'].includes(k));
const tipOK = t => (!t.w || (t.w === 'web') === WEB) && (!t.up || upgraded());
const TIPPAGES = ['checkin', 'mysat', 'outing', 'decide', 'rate', 'learn', 'wtaps', 'year', 'srcs', 'srcadd', 'kid', 'her', 'you', 'notif', 'look', 'knows'];
const screenNow = () => (S.info === true ? 'settings' : S.info ? (TIPPAGES.includes(S.info) ? S.info : null) : S.idea ? 'idea' : S.open ? 'event' : S.tab === 'plan' && S.mon ? 'month' : S.tab);
const shown = q => { for (const e of document.querySelectorAll(q)) { const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4) return e; } return null; };
const tipsHere = all => { const s = screenNow(); return s ? TIPS.filter(t => t.s === s && tipOK(t) && (all || !S.tips.seen[t.id]) && shown(t.q)) : []; };
const tipsAllowed = () => !BG && !(WEB && !P?.paired());
let tourAll = false, tourNap = null, tourPart = null;   // Back on a tip rests the tour for that page, so the next Back can leave the app. tourPart: one of Learn the app's tours, about to play ({ k, from })
// from one tip on: this screen's tips from it (or from the next one here), in the table's order
const tipsFrom = (L, id) => { const n = id ? TIPS.findIndex(t => t.id === id) : -1, i = n < 0 ? -1 : L.findIndex(t => TIPS.indexOf(t) >= n); return i > 0 ? L.slice(i) : L; };
const maybeTour = () => { if (tourNap && tourNap !== screenNow()) tourNap = null; if (!S.tips.on || tour || tourNap || S.pnl || !tipsAllowed()) return; clearTimeout(tourT); tourT = setTimeout(() => { if (tour || S.pnl || !S.tips.on || !tipsAllowed()) return; 
  // by themselves only a page's first few come, and only once: the ? and Learn the app (tourAll) have all of them. One of Learn the app's tours plays all of its page's, seen or not, from where he stopped
  const pt = tourPart; tourPart = null; const L = pt ? tipsFrom(tipsHere(true), pt.from) : tipsHere(false).filter(t => tourAll || !S.tips.had?.[t.id]), all = tourAll; tourAll = false; if (!L.length) { if (pt) toast('Nothing to point at here just now'); return; }
  if (!all || pt) { S.tips.had ??= {}; for (const t of L) S.tips.had[t.id] = 1; saveTips(); } startTour(all ? L : L.slice(0, L[0].up ? 5 : 4), pt?.k); }, 900); };   // a tour's tips don't come again by themselves: Go on has them
const startTour = (L, part = null) => { tour = { L, i: 0, part }; showTip(); deep(); };   // deep: Android's Back comes to the page while a tip is up
const endTour = () => { tour = null; $('#tour')?.remove(); deep(); };
const showTip = () => {
  if (!tour) return;
  const t = tour.L[tour.i], e = shown(t.q);
  if (!e) { tour.L.splice(tour.i, 1); if (!tour.L.length) endTour(); else { tour.i = Math.min(tour.i, tour.L.length - 1); showTip(); } return; }
  if (!t.ask) { S.tips.seen[t.id] = 1; if (tour.part && tour.part === partHere()) S.tips.at = [tour.part, t.id]; saveTips(); }   // 3.5: where he is on Learn the app's line; Show me's ring isn't a tip of its own
  if (!e.closest('#tabs, .top, .bar')) e.scrollIntoView({ block: 'center' }); else if (e.closest('.top') && e.getBoundingClientRect().top < 24) (SHEET.hidden ? window : PANEL).scrollTo(0, 0);   // the buttons at the top went up with the page
  requestAnimationFrame(() => requestAnimationFrame(() => drawTip(t, e)));
};
// the lit thing, a line from it, and the words at its other end: under it when it's in the upper part of the screen, over it otherwise
const drawTip = (t, e) => {
  if (!tour) return;
  const r = e.getBoundingClientRect(), W = innerWidth, H0 = innerHeight, pad = r.width < 60 ? 5 : 8, tabs = !!e.closest('#tabs'), n = tour.L.length, i = tour.i;
  const x = Math.max(6, r.left - pad), y = Math.max(6, r.top - pad), w = Math.min(W - 6, r.right + pad) - x, h = Math.min(tabs ? H0 : H0 - 6, r.bottom + pad, y + H0 * .42) - y, below = y + h / 2 < H0 * .5, cx = Math.max(34, Math.min(W - 34, x + w / 2)), rad = Math.min(h / 2, e.closest('.pt, .deck') || h > 90 ? 28 : 24);
  const len = Math.min(64, Math.max(28, below ? H0 - y - h - 300 : y - 330)), P0 = below ? 'top:' + Math.round(y + h + len + 16) + 'px' : 'bottom:' + Math.round(H0 - y + len + 16) + 'px';
  let el = $('#tour'); if (!el) { el = document.createElement('div'); el.id = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.append(el); }
  el.setAttribute('aria-label', 'Tip: ' + t.t); const root = SHEET.hidden ? document.documentElement : SHEET; el.style.setProperty('--h', root.style.getPropertyValue('--h') || 250);
  el.innerHTML = '<div class="tipd"' + U.act('tnext') + '></div><div class="tipr" style="left:' + f1(x) + 'px;top:' + f1(y) + 'px;width:' + f1(w) + 'px;height:' + f1(h) + 'px;border-radius:' + f1(rad) + 'px"></div><i class="tipl" style="left:' + f1(cx - 1) + 'px;top:' + f1(below ? y + h + 10 : y - 10 - len) + 'px;height:' + f1(len) + 'px"></i>' +
    '<div class="tipw' + (below ? '' : ' up') + '" style="' + P0 + '"><h2>' + esc(t.t) + '</h2><p class="say">' + esc(t.x) + '</p><div class="hrow">' + (n > 1 ? U.btn('Skip these', 'tskip', null, { c: 'w1' }) : '') + U.gold(i < n - 1 ? 'Next' : 'Got it', 'tnext', null, { c: 'w1' }) + (n > 1 ? '<small>' + (i + 1) + ' of ' + n + '</small>' : '') + '</div><p class="links">' + (i ? U.a('Back one', 'tback') : '') + (t.ask ? '' : U.a('Turn off tips', 'toff')) + '</p></div>';
};
