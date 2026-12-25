'use strict';
// Lexington Family Events 2.0: The guided tour.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// GUIDED TOUR (1.15): floating bubbles that point at each feature (the page dims, the feature stays lit), the first time each screen
// opens. On by default. Settings turns them off; the "?" at the top of each screen plays its tips any time (2.7.2). Each tip has its own id,
// so a new feature's tip shows once after an update. To add one: a row here (screen, what it points at, title, words)
const TIPS = [
  // 2.7.2: the very first tip, on a first start: the "?" itself
  { id: 'q-help', s: 'today', q: '.hero .qbtn', t: 'Tips for any screen', x: 'Tap ? at the top of any screen for a short tour of it. Tap it again, or Skip these, to stop at any point.' },
  // his phone
  { id: 't-strip', s: 'today', q: '.strip', t: 'Two weeks at a glance', x: 'Each day shows its weather. Tap a day to see what’s on then.' },
  // her app (the iPhone web app): his plans and his week, near the top of her Today
  { id: 'h-week', s: 'today', q: '.weeknote', w: 'web', t: 'The week ahead', x: 'His weekly summary lands here.' },
  { id: 'h-plans', s: 'today', q: '.herplans', w: 'web', t: 'His plans', x: 'What’s planned, who’s got it, and how far along it is. “I’ve got this” takes one.' },
  { id: 't-next', s: 'today', q: '.nx', w: 'his', t: 'Next up', x: 'The one next thing: what, why it’s a good pick, and when to leave. Plan it is the one yellow button, and its arrow has more ways. On a plan’s day it’s that plan, with Get ready.' },
  { id: 't-glance', s: 'today', q: '.glance', w: 'his', t: 'Today at a glance', x: 'Her shift, the nap, your plans and bedtime on one line, with now marked. The switch makes it a low-energy day: only easy ideas, and it turns off by itself tonight.' },
  { id: 't-rate', s: 'today', q: '#rate', w: 'his', t: 'How was it?', x: 'Two taps after an outing. Liked places come up more, and favorites come back next year.' },
  { id: 't-off', s: 'today', q: '.offbar', w: 'his', t: 'Her days off', x: 'Nothing is planned on her days off in the next 10 days. This stays, here and on the widget, until you plan one or keep time free on purpose.' },
  { id: 't-ci', s: 'today', q: '.cibar', w: 'his', t: 'Plan the week', x: 'About 5 minutes, one step at a time: your week, what to book, this weekend, and a summary to send her.' },
  { id: 't-trad', s: 'today', q: '.trad2', t: 'A favorite is back', x: 'Something you loved last year, back in the listings, with how you rated it.' },
  { id: 't-wk', s: 'today', q: '#wkend', w: 'his', t: 'This weekend', x: '“Plan my Saturday” picks one outing that works around the nap. Or keep it empty, on purpose: a rest weekend counts as planned.' },
  { id: 't-asks', s: 'today', q: '.asks', t: 'Questions between you', x: 'When one of you asks about an event, it waits here until it’s answered.' },
  { id: 't-week', s: 'today', q: '.week', w: 'his', t: 'This week’s picks', x: 'Something to book, something for you and your little one, and a family day out. The round arrow swaps one.' },
  { id: 't-ev', s: 'today', q: '.ev', t: 'Events', x: 'Each card says if it fits the family’s day, how busy and how active it is. Tap one for everything about it.' },
  { id: 't-tabs2', s: 'today', q: '#tabs', t: 'Four tabs that never move', x: 'Now (today and what’s next), Find (every event, and search), Our week (plans, Saved, Book ahead and her work days) and Ideas (places to go any day).' },
  { id: 't-set', s: 'today', q: '.hero [data-act=info]', t: 'Settings', x: 'The looks, the time, pairing, the family’s details, and Learn the app, which plays any part of this tour again.' },
  { id: 'e-find', s: 'explore', q: '.search', t: 'Find anything', x: 'Type it your way: “christmas lights”, “drive thru”, “storytime Saturday”. Any order works.' },
  { id: 'e-flags', s: 'explore', q: '#flags', t: 'Narrow it down', x: 'Free, ages 0 to 3, fits your calendar, less crowded, indoors and more. Tap again to undo.' },
  { id: 'e-packs', s: 'explore', q: '#packs', t: 'The season’s picks', x: 'One tap shows this time of year’s favorites, like the lights or Santa, events and places together.' },
  { id: 'e-places', s: 'explore', q: '.fplaces', t: 'Places too', x: 'Parks, museums and play spots that match come first, with whether they’re open.' },
  { id: 'e-link', s: 'explore', q: '.addlink', w: 'his', t: 'Add from a link', x: 'Found an event somewhere else? Share its page to Family Events from any app, or copy the link and tap here. It reads the date, time and place for you.' },
  { id: 'h-link', s: 'explore', q: '.addlink', w: 'web', t: 'Add from a link', x: 'Found an event somewhere else? Copy its link and tap here. His phone reads it, and it shows up for you both.' },
  { id: 'e-map', s: 'explore', q: '.fm-tog.float', w: 'his', t: 'On a map', x: 'The same events and places as pins. Tap a pin to see what’s on there.' },
  { id: 'e-pins', s: 'explore', q: '#fmap', w: 'his', t: 'One pin per place', x: 'A number means several events there. Tap a pin for the list; pinch or use + and − to zoom. Back returns to the list.' },
  { id: 'i-day', s: 'ideas', q: '.iseg', t: 'Pick a day', x: 'Places that are open and suit that day’s weather and time.' },
  { id: 'i-picks', s: 'ideas', q: '.picks', t: 'The best three', x: 'Ranked for the weather, the hour and a little one. Tap one for hours, prices and tips.' },
  { id: 'p-plans', s: 'plan', q: '#tabs [data-tab=plans]', t: 'Your plans, a tab of its own', x: 'Every planned event and place, by month. Open one, or take it off: Not going takes it off your calendar too.' },
  { id: 'p-days', s: 'plan', q: '.wdays', t: 'The week, day by day', x: 'Her shifts, daycare, your plans and the open stretches, from 8 AM to 8 PM. “2 ideas” on an open stretch shows two good ones.' },
  { id: 'p-ci', s: 'plan', q: '.cibar', w: 'his', t: 'The check-in, any time', x: 'It’s here too, even after it’s done for the week.' },
  { id: 'p-some', s: 'plan', q: '.srow2', t: 'Someday', x: 'Links with no date yet wait here. “Pick a day” brings one back once you know.' },
  { id: 'p-book', s: 'plan', q: '.sec.book', t: 'Book ahead', x: 'What needs tickets or a sign-up, by how soon spots run out: red first, then yellow, green and blue.' },
  { id: 's-saved2', s: 'plan', q: '.sec.saved', t: 'Saved', x: 'Everything you starred, on the app or the widget. Your questions to each other sit just above it.' },
  { id: 'l-plans', s: 'plans', q: '.ptile', t: 'Every plan, by month', x: 'Tap one for its page: move it, hand it off, or take it off. A maybe becomes a yes right here.' },
  { id: 'v-entry', s: 'event', q: '.actrow', t: 'Getting in, and getting there', x: 'Left: how you get in. Tickets or a sign-up open the page where you book; if there’s nothing to book, it says so. Right: directions. Every page has them here.' },
  { id: 'v-ans', s: 'event', q: '.atg', t: 'The answers first', x: 'Does it fit, when to leave, ages, the crowd, how active, the weather. Tap one for the rest, below: When, Where, What to expect, About.' },
  { id: 'v-fold', s: 'event', q: '.dfold', t: 'The why, folded away', x: 'A line like this opens the reasons behind an estimate, or a place’s story. It stays the way you left it.' },
  { id: 'v-planit', s: 'event', q: '.planit', w: 'his', t: 'Plan it', x: 'It goes on Now, in Our week and in your calendar. The arrow has Calendar only, and Pencil it in for a maybe.' },
  { id: 'v-dayof', s: 'event', q: '.dayof', w: 'his', t: 'Checked this morning', x: 'On a plan’s day the app reads the event’s page again and says what changed: closed, sold out, a different entrance.' },
  { id: 'v-move', s: 'event', q: '.movebox', w: 'his', t: 'Move it, not cancel', x: 'Another good night of its run, in one tap. The plan and its calendar entry move together.' },
  { id: 'v-notes', s: 'event', q: '.mynotes', t: 'Your notes', x: 'What you said last time comes first: the 1 to 10, the quick taps and your note.' },
  { id: 'v-ask', s: 'event', q: '#askbox', t: 'Ask each other', x: 'A quick question about this event. The answer is Yes, No, or a message.' },
  { id: 'v-send', s: 'event', q: '.actions.ev [data-act=sendopen]', t: 'Invite them', x: 'A text with when you’re leaving, a calendar file, and a link to a page with the details. They don’t need the app. Share, at the top, sends it without the invite.' },
  { id: 'd-entry', s: 'idea', q: '.actrow', t: 'The same as an event', x: 'Getting in on the left (free, admission, or book ahead), directions on the right. Plan it and Invite are at the bottom.' },
  { id: 'd-plan', s: 'idea', q: '#sec-when', w: 'his', t: 'Going?', x: 'A good time around the nap, its hours and the quietest times. Plan it is at the bottom, as on an event.' },
  { id: 'd-trip', s: 'idea', q: '.planbox.trip', w: 'his', t: 'A longer drive', x: 'Time it so the nap happens in the car: on the way there, or on the way home.' },
  { id: 'd-two', s: 'decide', q: '.dopt', t: 'Two good options', x: 'Each one says why. Pick one, let the app pick, or pencil the first one in as a maybe. “Two more” shows the next two.' },
  { id: 'c-steps', s: 'checkin', q: '.ci .dots', t: 'One step at a time', x: 'Five short steps. Skip any of them with Next.' },
  { id: 'o-ring', s: 'outing', q: '.out .oring-w', t: 'Leave on time', x: 'The ring counts down to leaving. Under it are the steps with their times, and what to do if plans change.' },
  { id: 'o-planb', s: 'outing', q: '.out .planb', t: 'Plan B', x: 'Rain or real cold on an outdoor plan brings indoor swaps at the same time. One tap swaps.' },
  { id: 'o-late', s: 'outing', q: '.out .obar', w: 'his', t: 'Running late?', x: 'One tap moves leaving and every step 10 minutes. We’re leaving opens directions.' },
  { id: 'f-days', s: 'offdays', q: '.offl', w: 'his', t: 'Plan one, or keep it free', x: '“Plan something” picks one outing for that day. “Keep it free” says the day is open on purpose. Either one clears the reminder.' },
  { id: 'r-taps', s: 'rate', q: '.rtaps', w: 'his', t: 'For next time', x: 'Stroller, changing table, parking, and a note. They show first on its page next time.' },
  { id: 'r-ten', s: 'rate', q: '.ten', w: 'his', t: 'How was it?', x: '1 to 10, then three quick questions. What you liked comes up more, “busier” or “quieter” moves its crowd estimate, and “not yet for them” keeps it out of the picks for now.' },
  { id: 'a-look', s: 'settings', q: '.looks', t: 'Three looks', x: 'Dark, Light, or your phone’s own colors. The time can follow your phone, or be 12-hour or 24-hour.' },
  { id: 'a-wall', s: 'settings', q: '[data-act=wallset]', w: 'his', t: 'A moving wallpaper', x: 'The farm sky for your lock screen, with the hour and the weather: clouds drift, stars twinkle, and the moon crosses the night.' },
  { id: 'a-tips2', s: 'settings', q: '#tipsbox', t: 'These tips', x: 'Turn off the tips that pop up on their own. The ? at the top of each screen still plays them, and Learn the app plays any part.' },
  { id: 'a-srcs', s: 'settings', q: '[data-act=srcs]', w: 'his', t: 'Event sources', x: 'Where the events come from and how each one is doing. Add a place’s own calendar or events page here.' },
  { id: 's-add', s: 'srcs', q: '.srcadd', w: 'his', t: 'Add your own', x: 'Paste a place’s calendar link or events page. It’s read every few hours with the rest, and an event two sources list shows once.' },
  { id: 'a-widget', s: 'settings', q: '[data-act=wtaps]', w: 'his', t: 'Your widget, explained', x: 'What each spot on the Home screen widget does, and your pick of what the date, the time and the weather open.' },
  { id: 'y-year', s: 'year', q: '.yr', w: 'his', t: 'Your outings, kept', x: 'Each one you rated, with how it went and your note. Add a photo or two: they stay on this phone only, never backed up or sent.' },
  { id: 'w-spots', s: 'wtaps', q: '.wdia', w: 'his', t: 'Each spot does something', x: 'The numbers match the lists below. Tap the date, the time or the weather to pick the app it opens: your calendar, clock or weather app.' },
  { id: 'l-parts', s: 'learn', q: '.parts', t: 'A tour for every part', x: 'Tap one to see its tips again. Resume picks up where you left off.' },
];
let tour = null, tourT = 0;
const saveTips = () => store.set('tips', S.tips);
const tipOK = t => !t.w || (t.w === 'web') === WEB;
const screenNow = () => S.info === 'pair' ? null : S.info === 'checkin' ? 'checkin' : S.info === 'outing' ? 'outing' : S.info === 'decide' ? 'decide' : S.info === 'link' ? 'link' : S.info === 'offdays' ? 'offdays' : S.info === 'rate' ? 'rate' : S.info === 'learn' ? 'learn' : S.info === 'wtaps' ? 'wtaps' : S.info === 'year' ? 'year' : S.info === 'srcs' ? 'srcs' : S.info === 'wtapfor' || S.info === 'knows' || S.info === 'setup' || S.info === 'srcadd' || ['tix', 'tixshow', 'tixin', 'mailset', 'mailcheck', 'calpick'].includes(S.info) ? null : S.info ? 'settings' : S.idea ? 'idea' : S.open ? 'event' : S.tab;
const shown = q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? e : null; };
const tipsHere = all => { const s = screenNow(); return s ? TIPS.filter(t => t.s === s && tipOK(t) && (all || !S.tips.seen[t.id]) && shown(t.q)) : []; };
const tipsAllowed = () => !BG && !(WEB && !P?.paired());
let tourNap = null;   // 2.1: Back on a tip rests the tour for that screen, so the next Back can leave the app
const maybeTour = () => { if (tourNap && tourNap !== screenNow()) tourNap = null; if (!S.tips.on || tour || tourNap || !tipsAllowed()) return; clearTimeout(tourT); tourT = setTimeout(() => { if (tour || !S.tips.on || !tipsAllowed()) return; tipQ(); const L = tipsHere(false); if (L.length) startTour(L); }, 800); };   // 2.11: the "?" first (a redraw just before could have taken it), so its own tip isn't skipped
const startTour = L => { tour = { L, i: 0 }; showTip(); tipQ(); deep(); };   // deep: Android's Back comes to the page while a tip is up
const endTour = () => { tour = null; $('#tour')?.remove(); tipQ(); deep(); };
const showTip = () => {
  if (!tour) return;
  const t = tour.L[tour.i], e = shown(t.q);
  if (!e) { tour.L.splice(tour.i, 1); if (!tour.L.length) endTour(); else { tour.i = Math.min(tour.i, tour.L.length - 1); showTip(); } return; }
  S.tips.seen[t.id] = 1; saveTips();
  if (!e.closest('#tabs')) e.scrollIntoView({ block: 'center' });
  requestAnimationFrame(() => requestAnimationFrame(() => drawTip(t, e)));
};
const drawTip = (t, e) => {
  if (!tour) return;
  const r = e.getBoundingClientRect(), W = innerWidth, H0 = innerHeight, pad = 6;
  const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(W - 8, r.right + pad) - x, h = Math.min(H0 - 4, r.bottom + pad) - y;
  const below = y + h + 230 < H0 || y < H0 / 2, ax = Math.round(Math.min(W - 44, Math.max(28, x + w / 2)));
  let el = $('#tour');
  if (!el) { el = document.createElement('div'); el.id = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
  el.setAttribute('aria-label', 'Tip: ' + t.t);
  const n = tour.L.length, i = tour.i, qb = qBtn(), qr = qb && qb.getBoundingClientRect(), t0 = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 24) + 6;
  el.innerHTML = '<div class="tspot" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"></div>' +
    '<div class="tbub ' + (below ? 'below' : 'above') + '" style="' + (below ? 'top:' + Math.min(H0 - 230, y + h + 14) : 'bottom:' + Math.max(12, H0 - y + 14)) + 'px;--ax:' + ax + 'px">' +
    '<b>' + esc(t.t) + '</b><p>' + esc(t.x) + '</p><div class="tnav"><span>' + (n > 1 ? (i + 1) + ' of ' + n : '') + '</span>' + (i > 0 ? '<button class="btn glass sm" data-act="tback">Back</button>' : '') + '<button class="btn gold sm" data-act="tnext">' + (i < n - 1 ? 'Next' : 'Got it') + '</button></div>' +
    '<div class="tmore"><button data-act="tskip">Skip these</button><button data-act="toff">Turn off tips</button></div></div>' +
    // 2.7.2: the "?" stays lit above the shade while its tips play (at the top, if its bar has scrolled away): a second tap stops them
    (qr && qr.width ? '<button class="qbtn on tq" data-act="tipq" aria-label="Stop the tips" style="left:' + Math.round(qr.left) + 'px;top:' + Math.round(Math.max(t0, qr.top)) + 'px">?</button>' : '');
};
// 2.7.2: the "?" at the top of each screen that has tips, tips on or off (Brian, 22 Dec 19:54: "at the top of each screen, as a static
// tutorial/tips enabler"). It plays that screen's tips; a second tap, or Skip these, stops them. Small and quiet: a gold mark on glass.
// Where it sits: with Now's round buttons, at the end of the title on Find, Our week and Ideas, in the bar over an event or a place,
// and at the end of every other page's top bar (it was a round button floating over the cards, bottom left)
const QAT = { today: ['.hero-acts', 'prepend'], explore: ['.top h1', 'append'], plan: ['.page-top h1', 'append'], plans: ['.page-top h1', 'append'], ideas: ['.page-top h1', 'append'], event: ['#panel .bar2 .grow', 'after'], idea: ['#panel .bar2 .grow', 'after'] };
const qAt = () => { const s = tipsAllowed() ? screenNow() : null; if (!s || !TIPS.some(t => t.s === s && tipOK(t))) return null; const [q, how] = QAT[s] ?? ['#panel .info-top', 'append'], el = document.querySelector(q); return el ? { el, how } : null; };
const qBtn = () => { const a = qAt(), b = a && (a.how === 'after' ? a.el.nextElementSibling : a.el.querySelector(':scope > .qbtn')); return b?.classList.contains('qbtn') ? b : null; };
const tipQ = () => {
  const a = qAt(); if (!a) return;
  let b = qBtn();
  if (!b) { b = document.createElement('button'); b.className = 'qbtn'; b.dataset.act = 'tipq'; b.textContent = '?'; a.el[a.how](b); }
  const on = !!tour; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Stop the tips' : 'Tips for this screen');
  fitDate();
};
// with big text on a narrow phone the "?" beside Now's buttons leaves too little room for "December 22": rather than break onto
// two lines, the date takes the short month ("Dec 22"). Measured again on every paint and turn of the phone
const fitDate = () => {
  const d = document.querySelector('.hero .date'); if (!d) return;
  const full = d.dataset.full ?? (d.dataset.full = d.textContent); d.textContent = full;
  if (d.getBoundingClientRect().height > parseFloat(getComputedStyle(d).lineHeight) * 1.5) d.textContent = full.replace(/^([A-Z][a-z]{2})[a-z]+ (\d{1,2})$/, '$1 $2');
};

