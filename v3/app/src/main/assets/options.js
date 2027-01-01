'use strict';
// Lexington Family Events 3.1: SETTINGS. Every option is in one list (OPTS), and the pages are drawn from it: the front (the family on the hill,
// five rows, and a field that finds any option), a page for each of you, and the pages about the app. What needs you comes up by itself.
// To add an option: one line in OPTS, and its id on its page. The rules are in v3/DESIGN.md, "Options".
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

// ---------- WHAT EACH OPTION MEANS FOR THE REST OF THE APP. With nothing set, all of it is as it was in 3.0 ----------
S.napon = store.get('napon', {});   // just that day's nap: { day: [from, to] }
S.hid = store.get('hid', {});   // not for us: { an event's series, or i|a place: { t: its name, at } }
const agesSet = () => (Array.isArray(S.prefs.ages) && S.prefs.ages.length === 2 ? S.prefs.ages : null), agesNow = () => agesSet() ?? (m => (m == null ? [0, 3] : [Math.max(0, Math.floor(m / 12)), Math.max(0, Math.floor(m / 12)) + 2]))(monthsOld(today()));
const actSet = () => ([1, 2, 3].includes(S.prefs.active) ? S.prefs.active : 0), MOVES = ['', '', 'some moving around', 'a lot of moving around'];
const carNap = () => S.prefs.carnap !== false, famWin = () => S.prefs.win ?? D.WIN, tooFar = m => !!S.prefs.far && m > S.prefs.far;
// what's too much, or for other ages: by the little one's age (babyHard, data.js), unless you said it yourself
const suits = (n, ages, by) => {   // by: the reason the app gives by itself
  const A2 = agesSet(), ac = actSet(), byAge = /^for /.test(by), sp = A2 && agesOf(ages);
  if (A2 ? sp && (sp[0] > A2[1] || sp[1] < A2[0]) : byAge) return !A2 ? by : sp[1] < A2[0] ? 'for younger ones, ages ' + sp[0] + ' to ' + sp[1] : sp[1] >= 18 ? 'for ages ' + sp[0] + ' and up' : sp[0] === sp[1] ? 'for ages ' + sp[0] + ' only' : 'for ages ' + sp[0] + ' to ' + sp[1];
  return ac ? (n > ac ? MOVES[n] : '') : byAge ? '' : by;
};
const hardFor = r => { const ab = aboutOf(r), by = little() ? D.babyHard(r, ab) : ''; return agesSet() || actSet() ? suits(D.actOf(r, ab).n, ab?.agesLong || ab?.ages, by) : by; };
const hardP = p => { const by = little() ? p.hard ?? '' : ''; return agesSet() || actSet() ? suits(p.act?.[0] ?? 2, p.ages, by) : by; };
const hidP = p => !!S.hid['i|' + p.id], hidEv = r => !!S.hid[D.seriesOf(r)], placesOn = () => (Object.keys(S.hid).some(k => k.startsWith('i|')) ? IDS.LIST.filter(p => !hidP(p)) : IDS.LIST);
const farP = p => p.c !== 'trip' && tooFar(minsToPl(p)), farEv = r => !r.town && tooFar(minsToEv(r)) || (!!r.town && !!S.prefs.far && S.prefs.far < 45 && tooFar(minsToEv(r)));
// what the picks depend on, for the sums that are kept until something changes (next.js, now.js)
const optKey = () => [JSON.stringify([S.prefs.ages, S.prefs.active, S.prefs.carnap, S.prefs.win, S.prefs.duo, S.prefs.far]), Object.keys(S.hid).length, JSON.stringify(S.napon)].join('~');
// notifications: quiet hours, the pause, and when the brief comes
const quietOf = () => (Array.isArray(S.prefs.quiet) && S.prefs.quiet.length === 2 ? S.prefs.quiet : [1260, 480]), isQuiet = m => { const [a, b] = quietOf(); return a > b ? m >= a || m < b : m >= a && m < b; };
const pauseEnd = () => { const p = S.prefs.pause; return !p ? 0 : p === -1 ? Infinity : p > now() ? p : 0; };   // 0: not paused
const briefAt = () => { const m = S.prefs.briefAt ?? BRIEF; return isQuiet(m) ? quietOf()[1] : m; }, leadMin = () => ([10, 15, 30].includes(S.prefs.lead) ? S.prefs.lead : 15);
const nOn = k => S.prefs[k] !== false;   // each kind of notification is on until it's turned off

// ---------- THE LIST ----------
// id · pg its page · h its name · p what it does (words, or a function) · t: 'sw' a switch, 'go' opens something, 'seg' a few to pick from, on its page
// get · set · act and d, what a tap on it does (nothing: its page) · v what it's set to, in words · f other words people use for it
// w 'his' or 'web', one app only · on when it's there · find: only in Find a setting · n the version it came in (New, for two weeks)
const sayWin = ([a, b]) => cap(span0(a, b)), petName = () => kidName() || 'your little one', herNm = () => herName() || askName() || '', appD = k => ({ act: 'wtapfor', d: { k }, v: () => appNow(k), t: 'go', w: 'his', pg: 'you' });
const OPTS = [
  { id: 'nap', pg: 'kid', h: 'Nap', p: 'Drag either end, on the hill', t: 'go', v: () => cap(span0(...NAP())), f: 'sleep asleep rest time', w: 'his', on: () => little() },
  { id: 'bed', pg: 'kid', h: 'Bedtime', p: '', t: 'go', v: () => hmS(BED()), f: 'sleep night bed time', w: 'his' },
  { id: 'care', pg: 'kid', h: 'Daycare', p: 'Its days and hours', t: 'go', v: () => { const c = S.prefs.kid?.care; return c?.days?.length ? cap(plur(c.days.length, 'day')) : 'None'; }, f: 'preschool school nursery days hours', w: 'his' },
  { id: 'kidname', pg: 'kid', h: 'Name and birth month', p: 'For the ages, and what to pack', t: 'go', act: 'kidname', v: () => kidName() || 'Add it', f: 'birthday born old child baby son daughter details', w: 'his' },
  { id: 'ages', pg: 'kid', n: '3.1', h: 'Ages', p: () => (agesSet() ? 'You set these' : S.prefs.kid?.born ? 'From the birth month' : 'For a little one'), t: 'go', act: 'agesp', v: () => agesNow().join(' to '), f: 'age years old young too older younger', w: 'his' },
  { id: 'active', pg: 'kid', n: '3.1', h: 'How active', p: () => ['Hikes, sports and climbing are left out', 'Anything on your feet is left out', 'High is left out of the picks', 'Nothing’s left out for that'][actSet()], t: 'go', act: 'activep', v: () => ['By age', 'Low', 'Low or medium', 'Anything'][actSet()], f: 'activity energy running jumping sports hike climbing calm', w: 'his' },
  { id: 'carnap', pg: 'kid', n: '3.1', h: 'Naps in the car', p: 'For day trips', t: 'sw', get: carNap, set: on => { if (on) delete S.prefs.carnap; else S.prefs.carnap = false; }, f: 'sleep drive trip', w: 'his', on: () => little() },

  { id: 'shift', pg: 'her', h: 'Her shifts', p: () => (S.prefs.shift ? 'Entries that start with “' + S.prefs.shift + '”' : 'The app can find them in your calendar'), t: 'go', act: () => (S.prefs.shift ? 'shiftsee' : S.calState === 'granted' ? 'shiftfind' : 'askcal'), v: () => (S.prefs.shift ? (n => (n ? cap(nw(n)) + ' this week' : 'None this week'))(workDays().filter(d => d < today() + 7).length) : 'Not marked'), f: 'work schedule job days calendar hours', w: 'his' },
  { id: 'win', pg: 'her', n: '3.1', h: () => cap(allSay()), p: 'When you can all go out, on a day she works', t: 'go', act: 'winp', v: () => sayWin(famWin()), f: 'family window time evening home after work together iffy', w: 'his' },
  { id: 'duo', pg: 'her', n: '3.1', h: 'While she works', p: () => 'Suggest things for you and ' + (kidName() || 'the little one'), t: 'sw', get: () => S.prefs.duo !== false, set: on => { if (on) delete S.prefs.duo; else S.prefs.duo = false; }, f: 'two of you alone shift picks', w: 'his' },
  { id: 'offnudge', pg: 'her', h: 'Her days off', p: 'Say so while one has nothing planned', t: 'sw', get: () => S.prefs.offNudge !== false, set: on => { S.prefs.offNudge = on; }, f: 'free open day nothing planned remind widget nudge', w: 'his' },
  { id: 'herfav', pg: 'her', h: 'What she likes', p: 'For Plan the week', t: 'go', act: 'herfavp', v: () => (L => (!L.length ? 'Add some' : L.length < 3 ? cap(L.join(', ')) : cap(plur(L.length, 'thing'))))(S.prefs.herfav ?? []), f: 'favorites likes loves brunch music gardens list', w: 'his' },
  { id: 'pair', pg: 'her', h: () => (WEB ? 'His phone' : 'Her phone'), p: 'Share picks, plans and answers', t: 'go', act: 'pairs', v: () => (linked() ? 'Linked' : 'Not linked'), f: 'link iphone share sharing sync partner qr code ask see', on: () => !!P },

  { id: 'cal', pg: 'you', h: 'Your calendar', p: 'To see what fits. It’s never sent', t: 'go', act: () => (S.calState === 'granted' ? 'calpick' : 'askcal'), v: () => (S.calState === 'granted' ? (calWrite() && String(A?.calName?.() ?? '').split('@')[0]) || 'Connected' : 'Not connected'), f: 'google nori schedule connect which wrong account', w: 'his' },
  { id: 'calput', pg: 'you', n: '3.1', h: 'Plans go in it', p: 'And come off when you’re not going', t: 'sw', get: () => S.prefs.calput !== false, set: on => { if (on) { delete S.prefs.calput; calTried.clear(); } else S.prefs.calput = false; }, f: 'calendar add entries google nori wrong', w: 'his', on: () => S.calState === 'granted' },
  { id: 'home', pg: 'you', h: 'Home', p: 'Where every drive starts', t: 'go', act: 'homeset', v: () => homeName() || 'Downtown', f: 'house address area town drive minutes far distance leave' },
  { id: 'parkmax', pg: 'you', n: '3.7', h: 'Most I’ll pay to park', p: 'Spots that cost more aren’t suggested', t: 'go', act: 'parkmaxp', v: () => parkMaxSay(), f: 'parking price cost money cheap free paid garage lot spend budget limit dollars', w: 'his' },
  { id: 'parkwalk', pg: 'you', n: '3.7', h: () => 'Longest walk with ' + kidOr(), p: 'From where you park', t: 'go', act: 'parkwalkp', v: () => parkWalk() + ' minutes', f: 'parking walk far distance stroller minutes little one', w: 'his', on: () => little() },
  { id: 'loc', pg: 'you', h: 'Location', p: 'To ask how it went, once you’ve left', t: 'go', act: 'locp', v: () => ({ granted: 'Outings only', fg: 'One more step' }[locState()] ?? 'Off'), f: 'gps where am i track place', w: 'his', on: () => locState() !== 'none' },
  { ...appD('gps'), id: 'gps', h: 'Directions', p: 'What they open in', f: 'maps waze google navigation drive app parking' },
  { ...appD('mail'), id: 'mail', h: 'Email opens in', p: 'A tap on one, on the widget', f: 'gmail outlook app inbox' },
  { ...appD('date'), id: 'date', h: 'The date opens', p: 'On the widget', f: 'calendar nori google app tap' },
  { ...appD('clock'), id: 'clock', h: 'The time opens', p: 'On the widget', f: 'clock alarm alarms timer app tap' },
  { ...appD('wx'), id: 'wx', h: 'The weather opens', p: 'On the widget', f: 'forecast pixel weather app tap' },
  { id: 'undo', pg: 'you', h: 'Changed your mind?', p: 'The way back from everything', t: 'go', act: 'undo', v: () => '', f: 'undo back restore removed deleted mistake', w: 'his', on: () => undoList().length > 0 },

  { id: 'pause', pg: 'notif', h: 'Pause them all', p: 'For today, this week, or until you say', t: 'go', v: () => pauseSay() || 'Not paused', f: 'notifications alerts stop off mute silence vacation snooze', w: 'his' },
  { id: 'onlyleave', pg: 'notif', find: 1, h: 'Only when it’s time to leave', p: 'Nothing else comes', t: 'sw', get: () => nOn('leave') && NKINDS.every(k => k === 'leave' || !nOn(k)), set: on => { for (const k of NKINDS) if (on ? k !== 'leave' : true) S.prefs[k] = !on; S.prefs.leave = true; }, f: 'notifications alerts fewer less quiet', w: 'his' },
  { id: 'brief', pg: 'notif', h: 'Morning brief', p: 'Only when something needs you', t: 'sw', get: () => nOn('brief'), set: on => { S.prefs.brief = on; }, f: 'notification alert daily summary eight morning', w: 'his' },
  { id: 'leave', pg: 'notif', h: 'Time to leave', p: 'On the lock screen, with directions', t: 'sw', get: () => nOn('leave'), set: on => { S.prefs.leave = on; }, f: 'notification alert go out late countdown minutes before remind lock', w: 'his' },
  { id: 'rate', pg: 'notif', h: 'How was it?', p: 'Once you’ve left', t: 'sw', get: () => nOn('rate'), set: on => { S.prefs.rate = on; }, f: 'notification alert rating rate after ask score', w: 'his', on: () => locState() !== 'none' },
  { id: 'plan7', pg: 'notif', h: 'Plan the week', p: 'If it isn’t planned yet', t: 'sw', get: () => nOn('plan7'), set: on => { S.prefs.plan7 = on; }, f: 'notification alert sunday remind weekly', w: 'his' },
  { id: 'open6', pg: 'notif', h: 'An open weekend', p: 'If nothing’s planned by then', t: 'sw', get: () => nOn('open6'), set: on => { S.prefs.open6 = on; }, f: 'notification alert thursday saturday sunday free remind', w: 'his' },
  { id: 'quiet', pg: 'notif', h: () => 'Quiet until ' + hmB(quietOf()[1]), p: 'Nothing comes, whatever it is', t: 'go', act: 'quietp', v: () => span0(...quietOf()), f: 'notifications alerts night silent hours sleep mute do not disturb', w: 'his' },

  { id: 'mailon', pg: 'wtaps', find: 1, h: 'Emails on the widget', p: 'Your newest, behind the shutter', t: 'sw', get: () => !!mailNow().on, set: on => { if (on !== !!mailNow().on) ACTS.mailon({ dataset: {} }); }, f: 'gmail inbox show hide', w: 'his' },
  { id: 'mailset', pg: 'wtaps', h: 'Emails', p: 'Your newest, behind the shutter', t: 'go', act: 'mailset', v: () => { const m = mailNow(); return m.on ? cap(nw(m.n ?? 3)) : 'Off'; }, f: 'gmail inbox how many sign in account', w: 'his' },
  { id: 'wshut', pg: 'wtaps', n: '3.3', h: 'The shutter’s look', p: 'What covers your emails', t: 'go', act: 'wshutp', v: () => wshutName(), f: 'cover shutter look background texture plain bars frost glass curtain night stars slats', w: 'his', on: () => !!mailNow().on },
  { id: 'mailauto', pg: 'wtaps', find: 1, h: 'Emails shut again after', p: '', t: 'go', act: 'mailset', v: () => ({ 0: 'Never', 1: '1 minute' }[mailNow().auto ?? 1] ?? (mailNow().auto ?? 1) + ' minutes'), f: 'hide private privacy shutter close', w: 'his', on: () => !!mailNow().on },
  { id: 'wdesign', pg: 'wtaps', find: 1, h: 'The widget’s design', p: 'The hill, the line or the dial', t: 'go', act: 'wtaps', v: () => wdName(), f: 'look style layout which three dial clock timeline change', w: 'his', n: '3.2' },
  { id: 'walarm', pg: 'wtaps', h: 'Next alarm', p: 'Beside the time', t: 'sw', get: () => S.prefs.walarm !== false, set: on => { S.prefs.walarm = on; }, f: 'wake clock morning widget', w: 'his', n: '3.2' },
  { id: 'wopen', pg: 'wtaps', h: 'Something open now', p: 'Somewhere to go right away', t: 'sw', get: () => S.prefs.wopen !== false, set: on => { S.prefs.wopen = on; }, f: 'place library park row widget', w: 'his', n: '3.2' },
  { id: 'woff', pg: 'wtaps', h: 'Her days off', p: 'While one has nothing planned', t: 'sw', get: () => S.prefs.woff !== false && S.prefs.offNudge !== false, set: on => { S.prefs.woff = on; if (on) S.prefs.offNudge = true; }, f: 'free open day nothing planned widget', w: 'his', n: '3.2' },
  { id: 'mailwho', pg: 'wtaps', find: 1, h: 'What an open email shows', p: 'Who and what about, or just who', t: 'go', act: 'mailset', v: () => (mailNow().who ? 'Just who' : 'Who and what about'), f: 'subject private privacy shutter widget', w: 'his', n: '3.2', on: () => !!mailNow().on },
  { id: 'wsky', pg: 'wtaps', h: 'The painted sky', p: 'For the hour and the weather. It holds still', t: 'sw', get: () => S.prefs.wsky !== false, set: on => { S.prefs.wsky = on; }, f: 'background picture farm widget', w: 'his' },

  { id: 'look', pg: 'look', h: 'Dark, light or phone colors', p: '', t: 'seg', v: () => LOOKS.find(x => x[0] === lookNow())[1], f: 'theme color colour night bright mode wallpaper green' },
  { id: 'homes', pg: 'look', n: '3.12', h: 'Home', p: 'What’s under the pick on Now', t: 'seg', v: () => HSTYLES.find(([k]) => k === homeKind())[1], f: 'layout style week hill tidy one screen boxes list now arrange look different', w: 'his' },
  { id: 'lowstyle', pg: 'look', n: '3.13', h: 'A low-energy day', p: 'What Now turns into, just for that day', t: 'seg', v: () => LOWSTYLES.find(([k]) => k === lowStyle())[1], f: 'low energy tired easy day shorter day one at a time countdown rest', w: 'his' },
  { id: 'time', pg: 'look', h: 'Time', p: '', t: 'seg', v: () => (clockMode() === 'auto' ? 'Like the phone' : clockMode() + '-hour'), f: 'clock 12 24 hour military am pm' },
  { id: 'unit', pg: 'look', h: 'Temperature', p: '', t: 'seg', v: () => (S.prefs.unit === 'C' ? '°C' : '°F'), f: 'degrees fahrenheit celsius weather f c' },
  { id: 'still', pg: 'look', n: '3.1', h: 'The sky moves', p: 'Clouds drift and rain falls, on Home', t: 'sw', get: () => S.prefs.still !== true, set: on => { if (on) delete S.prefs.still; else S.prefs.still = true; calmSky(); }, f: 'animation motion still moving clouds dizzy' },
  { id: 'wall', pg: 'look', h: 'Farm sky wallpaper', p: 'For your lock screen', t: 'go', act: 'wallset', v: () => '', f: 'background picture lock home screen moving', w: 'his' },
  { id: 'wfence', pg: 'look', n: '3.3', h: 'Your day on the fence', p: 'A lantern for now, light for when you’re out, violet for the nap. No words.', t: 'sw', get: () => S.prefs.wfence !== false, set: on => { if (on) delete S.prefs.wfence; else S.prefs.wfence = false; }, f: 'lock screen wallpaper fence lantern day', w: 'his' },
  // …and Home too: Android 14 and later can tell the two apart (before that it's both or neither, so it isn't offered when the phone says it's 11 to 13)
  { id: 'wfenceHome', pg: 'look', n: '3.3', h: 'On the Home screen, too', p: 'The widget says the same there', t: 'sw', get: () => S.prefs.wfenceHome === true, set: on => { if (on) S.prefs.wfenceHome = true; else delete S.prefs.wfenceHome; }, f: 'lock screen wallpaper fence lantern home', w: 'his', on: () => S.prefs.wfence !== false && !(v => v >= 11 && v < 14)(+(/Android (\d+)/.exec(navigator.userAgent ?? '')?.[1] ?? 0)) },
  { id: 'lockclock', pg: 'look', h: 'The lock screen’s clock', p: 'The phone’s own. Wallpaper and style, Lock screen, Clock', t: 'go', act: 'lockclock', v: () => '', f: 'big one line two lines size', w: 'his' },
  { id: 'dreamset', pg: 'look', n: '3.4', h: 'On the counter, while it charges', p: 'In Android’s Screen saver settings, pick Family Events', t: 'go', act: 'dreamset', v: () => '', f: 'screen saver screensaver clock dock charging stand kitchen bedside night', w: 'his' },
  { id: 'dream', pg: 'look', n: '3.4', h: 'Say what’s next on it', p: 'It shows while the phone is locked', t: 'sw', get: () => S.prefs.dream === true, set: on => { if (on) S.prefs.dream = true; else delete S.prefs.dream; }, f: 'screen saver private locked plan leave counter', w: 'his' },

  { id: 'srcs', pg: 'srcs', find: 1, h: 'Your sources', p: 'Where the events are read from', t: 'go', v: () => cap(nw(2 + S.srcs.length)), f: 'library lex fun website calendar feed updated last', w: 'his' },
  { id: 'srcadd', pg: 'srcs', find: 1, h: 'Add a source', p: 'A place’s own calendar or events page', t: 'go', act: 'srcadd', v: () => '', f: 'website calendar link ics feed new more events', w: 'his' },
  { id: 'refresh', pg: 'srcs', find: 1, h: 'Get the newest events', p: () => 'Last ' + (S.at ? agoWords(S.at) : 'never'), t: 'go', act: 'refresh', v: () => '', f: 'refresh update reload check' },
  { id: 'hidden', pg: 'srcs', n: '3.1', h: 'Hidden', p: 'Things you said no to for good', t: 'go', act: 'hidden', v: () => String(Object.keys(S.hid).length || 'None'), f: 'not for us interested never show again remove block', w: 'his' },
  { id: 'far', pg: 'srcs', n: '3.1', h: 'How far', p: 'Farther ones only show up when you search', t: 'go', act: 'farp', v: () => (S.prefs.far ? (S.prefs.far === 60 ? 'An hour' : S.prefs.far + ' minutes') : 'Any'), f: 'distance drive minutes away near close too', w: 'his' },

  { id: 'knows', pg: 'knows', find: 1, h: 'What the app knows', p: 'And where each thing is kept', t: 'go', v: () => '', f: 'privacy data emails kept stored secret safe photos tickets calendar' },
  { id: 'forgetkid', pg: 'knows', h: () => (kidName() ? kidName() + '’s details' : 'The little one’s details'), p: 'Name, birth month and daycare', t: 'go', act: 'forgetkid', v: () => '', f: 'clear delete forget erase', w: 'his', on: () => !!S.prefs.kid },
  { id: 'forgetmap', pg: 'knows', h: 'The map’s places', p: 'They’re looked up again', t: 'go', act: 'forgetmap', v: () => '', f: 'clear delete forget erase pins', w: 'his', on: () => Object.keys(GEO).some(k => GEO[k][0]) },
  { id: 'wipe', pg: 'knows', h: 'Everything', p: 'Asks you first', t: 'go', act: 'forgetask', v: () => '', f: 'clear delete forget erase reset start over', w: 'his' },

  { id: 'tips', pg: 'learn', h: 'Tips when something is new', p: 'Each shows once. The ? plays them any time', t: 'sw', get: () => !!S.tips.on, set: on => { S.tips.on = on; saveTips(); }, f: 'help tour learn hints' },
  { id: 'setup', pg: 'learn', h: 'The two-minute setup again', p: 'Calendar, her shifts, the little one, the nap', t: 'go', act: 'setup', v: () => '', f: 'start over begin questions', w: 'his' },
  { id: 'about', pg: 'about', find: 1, h: 'About the app', p: 'Sources, how crowds are guessed, the version', t: 'go', v: () => String(A?.version?.() ?? 'web'), f: 'version number crowds busy guess' },
];
const NKINDS = ['brief', 'leave', 'rate', 'plan7', 'open6'];   // the notifications, each with a switch of its own
const OPTPG = { kid: () => kidName() || 'Your little one', her: () => herNm() || 'Her', you: () => 'You', notif: () => 'Notifications', wtaps: () => 'The widget', look: () => 'Look', srcs: () => 'Where events come from', knows: () => 'Privacy', learn: () => 'Learn the app', about: () => 'About' };
const OPT = new Map(OPTS.map(o => [o.id, o])), wordsIn = x => (typeof x === 'function' ? x() : x ?? '');
const optThere = o => o.w !== (WEB ? 'his' : 'web') && (!o.on || !!o.on()), optsOf = pg => OPTS.filter(o => (!pg || (o.pg === pg && !o.find)) && optThere(o)), optVal = id => { const o = OPT.get(id); return o.t === 'sw' ? (o.get() ? 'On' : 'Off') : String(wordsIn(o.v)); };
S.verAt = store.get('verAt', {});   // when this phone first had each version, for the New tag. A phone that starts with one has nothing new on it: 1, long ago
const verNow = () => String(A?.version?.() ?? '').split('.').slice(0, 2).join('.');   // 3.5, not 3.5.1: what's new goes by these
if (!BG) { const v = verNow(); if (v && !S.verAt[v]) { S.verAt[v] = S.at || S.prefs.setup ? now() : 1; store.set('verAt', S.verAt); } }
const verN = v => { const [a, b] = String(v).split('.'); return a * 1000 + (+b || 0); };
const optNew = o => { if (!o.n) return false; const at = Object.entries(S.verAt).filter(([v]) => verN(v) >= verN(o.n)).map(([, t]) => t).sort((a, b) => a - b)[0]; return at > 0 && now() - at < 14 * DAYMS; };   // 3.2: skipped a version? what was new in that one is new to you, too
// a row, with its own control: a switch, or what it's set to and the way to it
const optRow = (id, { h = '', p = null, v = null, x = '' } = {}) => {
  const o = OPT.get(id); if (!o || !optThere(o)) return ''; const nm = wordsIn(o.h), hd = (h || esc(nm)) + (optNew(o) ? ' <span class="nwt">New</span>' : ''), sub = p ?? esc(wordsIn(o.p));
  return '<div class="opt" data-opt="' + id + '">' + (o.t === 'sw' ? U.row(hd, sub, { r: U.sw(o.get(), 'optsw', { id }, nm), x }) : U.row(hd, sub, { act: o.act ? wordsIn(o.act) : 'optgo', d: o.act ? o.d : { id }, v: v ?? esc(wordsIn(o.v)), x })) + '</div>';
};
const optRows = ids => U.rows(ids.map(id => optRow(id)).filter(Boolean));
// one way to change any of them: kept, remembered for "You changed these last", and everything that shows it is told
const optLog = id => store.set('optlog', [id, ...store.get('optlog', []).filter(x => x !== id)].slice(0, 6));
const optKept = id => { if (id) optLog(id); store.set('prefs', S.prefs); fresh(); if (S.cal) S.cal.w0 = famWin(); icrowds.clear(); paint(); share(); };
const optSet = (id, v) => { const o = OPT.get(id); if (!o?.set) return; o.set(v); optKept(id); };

// ---------- WHAT NEEDS YOU, the most important first. It waits here; none of it is ever a notification ----------
const linked = () => !!(P?.ready && P.paired()) && others().length > 0;
const badSrcs = (h = 0) => Object.keys(S.health).filter(k => srcLabel(k) && now() - S.health[k].bad > h * HOUR);
const noteHad = () => { if (WEB || BG) return; let n = 0; if (S.cal && !S.prefs.hadCal) { S.prefs.hadCal = 1; n++; } if (locState() === 'granted' && !S.prefs.hadLoc) { S.prefs.hadLoc = 1; n++; } if (n) store.set('prefs', S.prefs); };
const needsOf = () => {
  if (WEB || !A) return []; const L = [], m = mailNow(), gm = m.gmail ?? {}, t = today(), add = (k, pg, h, p, b, act, d = null) => L.push({ k, pg, h, p, b, act, d });
  if (m.on && gm.need) add('gmail', 'wtaps', 'Gmail signed you out', 'So the widget’s emails stopped' + (gm.at ? ' ' + (D.dayOf(gm.at) === t ? 'at ' + hmS(D.clockOf(gm.at)) : 'on ' + wdLong(D.dayOf(gm.at))) : '') + '.', 'Sign in', 'gmailin');
  else if (m.on && !gm.in && (m.access ? m.listening === false : m.access === false)) add('mail', 'wtaps', 'Android stopped the email alerts', 'So the widget can’t show new ones.', 'Turn on', 'mailaccess');
  for (const k of badSrcs(24)) { const d = D.dayOf(S.health[k].bad); add('src', 'srcs', srcLabel(k) + ' hasn’t answered since ' + (t - d < 7 ? wdLong(d) : monDay(d)), 'You’re seeing what it had then.', 'See why', 'srcone', { k }); }
  if (A.notifyState && A.notifyState() !== 'granted' && nOn('leave') && Object.values(S.plans).some(p => p.day >= t && !p.maybe && p.start >= 0)) add('notif', 'notif', 'Android has notifications off', 'So nothing can say when to leave.', 'Allow', 'notifyon');
  if (S.calState !== 'granted' && S.prefs.hadCal) add('cal', 'you', 'The app can’t see your calendar', 'So it can’t tell what fits.', 'Connect', 'askcal');
  else if (S.calState === 'granted' && S.prefs.calput !== false && !calWrite() && A.calWrite) { const n = Object.values(S.plans).filter(p => p.day >= t && !p.cal && !p.maybe).length; if (n) add('put', 'you', cap(plur(n, 'plan')) + (n === 1 ? ' isn’t' : ' aren’t') + ' in your calendar', 'Android has to say yes first.', 'Allow', 'calask'); }
  if (S.prefs.hadLoc && !['granted', 'none'].includes(locState()) && nOn('rate') && !S.prefs.locNo) add('loc', 'you', 'Location is off', 'So it can’t ask how an outing went.', 'Turn on', 'locon');
  return L;
};
const needRow = o => '<div class="needs">' + ic('alert') + '<div><h3>' + esc(o.h) + '</h3><p>' + esc(o.p) + '</p></div>' + U.sm(o.b, o.act, o.d) + '</div>';

// ---------- THE FRONT ----------
const tallH = H => H + (textZoom() > 1.1 ? 42 : 0);   // big text: the sentence takes another line, so the hill sits lower
const skyHead = (h, p, { H = tallH(268), sag = 30, l = 'left', back = true, ...o } = {}) => {   // a page's name and one sentence, on the sky over the farm; what's on the hill's line is the page's own
  const w = skyNow(today()); return { art: skyArt(w.phase, w.kind), html: ground({ H, sag, inner: paintedSky({ phase: w.phase, kind: w.kind, day: today(), H }), veil: /^(snow|cloud)/.test(skyFile(w.phase, w.kind)) ? 'sn' : 'pt', ...o, head: U.top([U.help()], { l }) + '<div class="hh wide back"><h1>' + esc(h) + '</h1><p class="isay">' + p + '</p></div>' + (o.head ?? '') }) };
};
const famOf = () => {
  const t = today(), L = [], kn = kidName(), nap = NAP(t), hn = herNm();
  if (WEB) { L.push({ k: 'me', l: P?.name?.()?.charAt(0) ?? '', i: 'home', n: 'You', s: homeName() || 'Downtown', act: 'optpg', d: { k: 'you' } }); if (P && (linked() || partner())) L.push({ k: 'work', l: (askName() || 'H').charAt(0), n: askName() || 'Him', s: linked() ? 'Linked' : 'Not linked', act: 'pairs' }); else if (P?.ready) L.push({ k: 'add', i: 'add', n: 'Add', s: 'his phone', act: 'pairs' }); return L; }
  L.push({ k: 'nap', l: kn.charAt(0), i: 'smile', n: kn || 'Little one', s: little() && clock() < nap[1] ? 'Nap ' + hm0(nap[0]) : 'Bed ' + hmB(BED()), act: 'optpg', d: { k: 'kid' } });
  const wk = S.prefs.shift && S.cal ? workDays().find(d => d < t + 7) : null; L.push({ k: 'work', l: hn.charAt(0), i: 'brief', n: hn || 'Her', s: !S.prefs.shift ? 'No shifts yet' : wk == null ? (dayUnk(t) ? 'Not out yet' : dayUnk(t + 6) ? 'Off today' : 'Off this week') : wk === t ? 'Works today' : wk === t + 1 ? 'Works tomorrow' : 'Works ' + wdLong(wk), act: 'optpg', d: { k: 'her' } });
  L.push({ k: 'me', l: P?.name?.()?.charAt(0) ?? '', i: 'home', n: 'You', s: homeName() || 'Downtown', act: 'optpg', d: { k: 'you' } });
  if (P?.ready && !linked()) L.push({ k: 'add', i: 'add', n: 'Add', s: 'her phone', act: 'pairs' });
  return L;
};
const famHill = (L, h, p) => {
  const z = textZoom(), H = 288, sag = 30, W = gW(), C = hillOf(H, sag, W), n = L.length, X = i => W * (n === 4 ? [.15, .39, .63, .86][i] : (i + .5) / n), room = Math.floor(W / Math.max(3, n)) - 8, g = skyHead(h, p, { H, sag }); let low = 0;
  const who = L.map((o, i) => { const x = Math.max(room / 2 + 2, Math.min(W - room / 2 - 2, X(i))), y = C.y(X(i)), two = (o.s.length * 6.9 * z > room ? 2 : 1); low = Math.max(low, y + 15 + 22 * z + 18 * z * two); return '<button class="fp ' + o.k + '" style="left:' + f1(x - room / 2) + 'px;top:' + f1(y - 48) + 'px;width:' + room + 'px"' + U.act(o.act, o.d) + ' aria-label="' + esc(o.n + (o.s ? ', ' + o.s : '')) + '"><i>' + (o.l ? '<b>' + esc(o.l.toUpperCase()) + '</b>' : ic(o.i)) + '</i><span><b>' + esc(o.n) + '</b>' + esc(o.s) + '</span></button>'; }).join('');
  return { art: g.art, html: '<div class="fam" style="padding-bottom:' + Math.max(34, Math.round(low - H - 34 + 24)) + 'px">' + g.html + who + '</div>' };
};
const pauseSay = () => { const p = pauseEnd(); if (!p) return ''; if (p === Infinity) return 'Paused until you say'; const d = D.dayOf(p), t = today(), m = D.clockOf(p); return 'Paused until ' + (d === t ? hmS(m) : d === t + 1 ? (m <= 720 ? 'tomorrow' : 'tomorrow at ' + hmS(m)) : d < t + 7 ? wdLong(d) : monDay(d)); };
// what each row on the front says: what it's set to, in words. Never "on"
const notifSay = () => {
  if (A?.notifyState && A.notifyState() !== 'granted') return U.N('Android has them off'); const p = pauseSay(); if (p) return esc(p);
  const b = nOn('brief'), l = nOn('leave'), more = nOn('plan7') || nOn('open6') || (nOn('rate') && locState() === 'granted'), at = hmN(briefAt());
  return esc(b && l ? 'At ' + at + ', and when it’s time to leave' : l ? (more ? 'When it’s time to leave, and a few more' : 'Only when it’s time to leave') : b ? (more ? 'At ' + at + ', when something needs you' : 'Only at ' + at + ', when something needs you') : more ? 'A few, now and then' : 'None of them');
};
const noWidget = () => A?.placed?.() === 0;
const widgetSay = () => { const m = mailNow(), bad = needsOf().some(o => o.k === 'gmail' || o.k === 'mail'), n = m.n ?? 3; return noWidget() ? 'Not on your Home screen yet' : esc(wdName()) + (bad ? '. ' + U.N('Emails stopped') : m.on ? ', and ' + plur(n, 'email') + ', shut' : ', no emails'); };
const lookSay = () => esc(LOOKS.find(x => x[0] === lookNow())[1] + ', ' + (clock24() ? '24-hour' : '12-hour') + ', °' + (S.prefs.unit === 'C' ? 'C' : 'F'));
const fromSay = () => { const bad = badSrcs(), n = 2 + S.srcs.length; return bad.length ? U.N(esc(bad.length === 1 ? srcLabel(bad[0]) + ' isn’t answering' : cap(nw(bad.length)) + ' of ' + nw(n) + ' aren’t answering')) : esc(cap(plur(n, 'source')) + ', all working'); };
const privSay = () => esc(linked() ? 'Shared with ' + theirPhone() + (WEB ? '' : ', and nowhere else') : 'It all stays on this phone');
const FRONT = [['notif', 'bell', notifSay, 'his'], ['wtaps', 'widget', widgetSay, 'his'], ['look', 'palette', lookSay], ['srcs', 'web', fromSay, 'his'], ['knows', 'lock', privSay]];
const settingsView = () => {
  noteHad(); const N = needsOf(), g = famHill(famOf(), 'Settings', !N.length ? (badSrcs().length ? 'Nothing needs you.' : 'Everything’s working.') : esc(N.length === 1 ? 'One thing needs you.' : cap(nw(N.length)) + ' things need you.')), more = N.length - 1;
  const need = N.length ? '<div class="in" id="needs" style="margin-top:-4px">' + (S.needAll ? N : N.slice(0, 1)).map(needRow).join('') + (more > 0 && !S.needAll ? '<p class="links">' + U.a('And ' + nw(more) + ' more', 'needall') + '</p>' : '') + '</div>' : '';
  return U.page(g.html + need + '<div class="in" id="fives" style="margin-top:' + (N.length ? 26 : 34) + 'px">' + U.rows(FRONT.filter(r => !(WEB && r[3] === 'his')).map(([k, i, say]) => U.row(esc(OPTPG[k]()), say(), { act: 'optpg', d: { k }, i })), 'fives') + '</div>' +
    '<p class="in lnks">' + [['Learn the app', 'learn'], ['What’s new', 'whatsnew'], [A?.version?.() ? 'About ' + A.version() : 'About the app', 'about']].map(([w, a]) => U.a(esc(w), a)).join('') + '</p>' +
    U.bar('<button class="fld fndb" data-act="optfind">' + ic('search') + '<span>Find a setting</span></button>'), { art: g.art, cls: 'barred' });
};

// ---------- TIMES AND ENDS YOU SET. tm: a time that opens the phone's own clock. duo: two ends to drag ----------
const hhmmOf = v => { const x = /^(\d\d):(\d\d)/.exec(v ?? ''); return x ? +x[1] * 60 + +x[2] : null; };
const tm = (k, m, words, label) => '<span class="tm"><u>' + esc(words) + '</u><input type="time" data-tm="' + k + '" value="' + hhmm(m % 1440) + '" aria-label="' + esc(label) + '"></span>';
const TMSET = {   // [the option, what it does with the minutes (false: it can't be that)]
  nap0: ['nap', m => napSet(m, NAP()[1])], nap1: ['nap', m => napSet(NAP()[0], m)], bed: ['bed', m => (m >= 960 && m <= 1410 ? (S.prefs.bed = m, true) : 'Bedtime can be from 4 to 11:30 PM')],
  care0: ['care', m => careSet({ from: m })], care1: ['care', m => careSet({ to: m })],
  brief: ['brief', m => { if (isQuiet(m)) return 'It’s quiet then. Change the quiet hours first'; if (m === BRIEF) delete S.prefs.briefAt; else S.prefs.briefAt = m; return true; }],
};
const napSet = (a, b) => { if (b - a < 30) return 'A nap is at least half an hour'; if (b - a > 240 || a < G7 || b > G19) return 'It has to be between 7 AM and 7 PM, four hours at most'; S.prefs.nap = [a, b]; return true; };
const kidHas = () => (S.prefs.kid ??= { name: '', born: '', care: { days: [], from: 480, to: 1020 } }), careSet = o => { const k = kidHas(), c = { days: [], from: 480, to: 1020, ...k.care, ...o }; if (c.to - c.from < 60) return 'That’s under an hour'; k.care = c; return true; };
if (!BG) document.addEventListener('change', e => { const k = e.target.dataset?.tm; if (!k || !TMSET[k]) return; const m = hhmmOf(e.target.value), [id, f] = TMSET[k]; if (m == null) { paintSheet(); return; } const r = f(m); if (r !== true) { toast(String(r)); paintSheet(); if (S.pnl) paintPnl(); return; } optKept(id); });
// the ends of a stretch: ages, the hours you're all free, the quiet hours
const DUO = {
  ages: { min: 0, max: 12, step: 1, gap: 0, tone: 'nap', get: agesNow, say: (a, b) => (a === b ? 'Age ' + a : a + ' to ' + b), ends: ['0', '12'], la: 'Youngest', lb: 'Oldest', set: (a, b) => { S.prefs.ages = [a, b]; } },
  win: { min: LO, max: HI, step: 15, gap: 60, tone: 'yes', get: famWin, say: (a, b) => sayWin([a, b]), ends: () => [hmS(LO), hmS(HI)], la: 'From', lb: 'Until', set: (a, b) => { if (a === D.WIN[0] && b === D.WIN[1]) delete S.prefs.win; else S.prefs.win = [a, b]; } },
  quiet: { min: 1080, max: 2160, step: 30, gap: 240, tone: 'nap', get: () => { const [a, b] = quietOf(); return [a, b + 1440]; }, say: (a, b) => hmS(a) + ' to ' + hmS(b % 1440), ends: () => [hmS(1080), 'noon'], la: 'Quiet from', lb: 'Quiet until', lim: (a, b) => [Math.min(a, 1410), Math.max(b, 1440)], set: (a, b) => { if (a === 1260 && b === 1920) delete S.prefs.quiet; else S.prefs.quiet = [a, b - 1440]; } },
};
const duoAt = (q, m) => (m - q.min) / (q.max - q.min), duoX = (q, m) => 'calc(7px + (100% - 14px) * ' + duoAt(q, m).toFixed(4) + ')';
const duoBar = (q, a, b) => 'left:' + (duoAt(q, a) * 100).toFixed(2) + '%;width:' + ((duoAt(q, b) - duoAt(q, a)) * 100).toFixed(2) + '%';
const duoSlide = k => { const q = DUO[k], [a, b] = q.get(), [e0, e1] = wordsIn(q.ends), r = (c, m, l) => '<input type="range" class="' + c + '" min="' + q.min + '" max="' + q.max + '" step="' + q.step + '" value="' + m + '" aria-label="' + esc(l) + '"' + (c === 'sa' && duoAt(q, m) > .5 ? ' style="z-index:3"' : '') + '><em class="' + (c === 'sa' ? 'ea' : 'eb') + '" style="left:' + duoX(q, m) + '"></em>';
  return '<div class="duo" data-k="' + k + '"><div class="big" aria-live="polite">' + esc(q.say(a, b)) + '</div><div class="slide"><div class="hl"><i class="sg-' + q.tone + '" style="' + duoBar(q, a, b) + '"></i></div>' + r('sa', a, q.la) + r('sb', b, q.lb) + '</div><div class="winh" aria-hidden="true"><span>' + esc(e0) + '</span><span>' + esc(e1) + '</span></div></div>'; };
if (!BG) {
  document.addEventListener('input', e => {
    const box = e.target.closest?.('.duo'); if (!box) return; const q = DUO[box.dataset.k], A0 = box.querySelector('.sa'), B0 = box.querySelector('.sb'), first = e.target === A0; let a = +A0.value, b = +B0.value;
    if (b - a < q.gap) { if (first) a = b - q.gap; else b = a + q.gap; } if (q.lim) [a, b] = q.lim(a, b); A0.value = a; B0.value = b; A0.style.zIndex = duoAt(q, a) > .5 ? 3 : ''; box.dataset.a = a; box.dataset.b = b;
    box.querySelector('.big').textContent = q.say(a, b); box.querySelector('.hl > i').style.cssText = duoBar(q, a, b); box.querySelector('.ea').style.left = duoX(q, a); box.querySelector('.eb').style.left = duoX(q, b);
  });
  document.addEventListener('change', e => { const box = e.target.closest?.('.duo'); if (!box || box.dataset.a == null) return; DUO[box.dataset.k].set(+box.dataset.a, +box.dataset.b); optKept(box.dataset.k); });
}

// ---------- THE LITTLE ONE'S PAGE: the day on the hill, with the nap to drag on it ----------
const kidSay = ([a, b]) => (little() ? 'Naps ' + span0(a, b) + ', and in bed by ' + hmN(BED()) + '.' : 'In bed by ' + hmN(BED()) + '.');
const kidHill = (v, say = kidSay(v)) => {
  const [a, b] = v, H = tallH(288), sag = 30, W = gW(), C = hillOf(H, sag, W), e = gE() - 22, top = H - 38 - 22, kid = little(), z = textZoom(), wide = 60 * z, xa = gX(a), xb = gX(b), sh = Math.max(0, wide - (xb - xa)) / 2, bub = (m, x, c) => '<span class="hb ' + c + '" style="left:' + f1(Math.max(wide / 2 + 6, Math.min(W - wide / 2 - 6, x))) + 'px;top:' + f1(C.y(gX(m)) - 34 - 20 * z) + 'px">' + hm0(m) + '</span>';
  const g = skyHead(kidName() || 'Your little one', esc(say), { H, sag, S: kid ? [[a, b, 'nap']] : [], marks: [...(kid ? [[(a + b) / 2, 'Nap', 'c', 'z', 9]] : []), [G7, D.hm(G7).replace(':00', ''), 'l', '', 3], [Math.min(G19, BED()), 'Bed ' + hmB(BED()), 'r', 'z', 4]] });
  return { art: g.art, html: !kid ? g.html : '<div class="hdrag">' + g.html + bub(a, xa - sh, 'h0') + bub(b, xb + sh, 'h1') + '<div class="slide naph" style="left:' + e + 'px;right:' + e + 'px;top:' + f1(top) + 'px">' + [['sa', a, 'Nap starts'], ['sb', b, 'Nap ends']].map(([c, m, l]) => '<input type="range" class="' + c + '" min="' + G7 + '" max="' + G19 + '" step="5" value="' + m + '" aria-label="' + l + '" aria-valuetext="' + D.hm(m) + '">').join('') + [['ea', a], ['eb', b]].map(([k, m]) => '<em class="' + k + '" style="left:' + f1(gX(m) - e) + 'px;top:' + f1(C.y(gX(m)) - top - 11) + 'px"></em>').join('') + '</div></div>' };
};
if (!BG) {   // under the finger only the drawing changes, so the drag goes on; it's kept when the finger lifts, with a way back
  document.addEventListener('input', e => {
    const box = e.target.closest?.('.hdrag'); if (!box || !/^s[ab]$/.test(e.target.className)) return; const A0 = box.querySelector('.sa'), B0 = box.querySelector('.sb'); let a = +A0.value, b = +B0.value; const first = e.target === A0;
    if (b - a < 30) { if (first) a = b - 30; else b = a + 30; } if (b - a > 240) { if (first) b = a + 240; else a = b - 240; } A0.value = a; B0.value = b; box.dataset.v = a + ',' + b;
    const tmp = document.createElement('div'); tmp.innerHTML = kidHill([a, b]).html; const o = box.querySelector('.gr'), n = tmp.querySelector('.gr'); o.querySelector(':scope > svg').replaceWith(n.querySelector(':scope > svg')); o.querySelectorAll('.gm').forEach(x => x.remove()); n.querySelectorAll('.gm').forEach(x => o.append(x)); o.querySelector('.isay').textContent = n.querySelector('.isay').textContent;
    for (const k of ['.ea', '.eb', '.hb.h0', '.hb.h1']) { const p = box.querySelector(k), q = tmp.querySelector(k); p.style.left = q.style.left; p.style.top = q.style.top; if (k.startsWith('.hb')) p.textContent = q.textContent; }
  });
  document.addEventListener('change', e => { const box = e.target.closest?.('.hdrag'); if (!box?.dataset.v) return; const was = S.prefs.nap ?? null, [a, b] = box.dataset.v.split(',').map(Number); S.prefs.nap = [a, b]; optKept('nap'); toast('Nap from ' + span0(a, b), 'Undo', () => { if (was) S.prefs.nap = was; else delete S.prefs.nap; optKept(''); }); });
}
const kidLock = () => U.note('Locked on this phone. Never backed up or sent, not even to ' + esc(hers()) + ' phone.', 'lock');
const kidView = () => {
  const [a, b] = NAP(), g = kidHill([a, b]), c = S.prefs.kid?.care ?? { days: [], from: 480, to: 1020 }, line = (id, h, r) => '<div class="opt" data-opt="' + id + '"><div class="row"><div><h3>' + h + '</h3></div><div class="v tms">' + r + '</div></div></div>', kid = little();
  return U.page([g.html + (kid ? '<div class="in" style="margin-top:14px"><p class="s">Drag either end of the nap, or tap a time.</p></div>' : ''), '<div class="in" style="margin-top:' + (kid ? 18 : 28) + 'px">' + U.rows([kid ? line('nap', 'Nap', tm('nap0', a, hm0(a), 'Nap starts') + ' to ' + tm('nap1', b, hmS(b), 'Nap ends')) : '', line('bed', 'Bedtime', tm('bed', BED(), hmS(BED()), 'Bedtime'))]) + '</div>' +
    '<section class="in sec opt" data-opt="care">' + U.hd('Daycare') + U.chs([[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri']].map(([w, l]) => U.ch(l, 'careday', { w }, { on: !!c.days?.includes(w) }))).replace('class="chs"', 'class="chs wk5"') + (c.days?.length ? '<div style="margin-top:12px"><div class="row"><div><h3>Hours</h3></div><div class="v tms">' + tm('care0', c.from ?? 480, hmS(c.from ?? 480), 'Daycare starts') + ' to ' + tm('care1', c.to ?? 1020, hmS(c.to ?? 1020), 'Daycare ends') + '</div></div></div>' : '') + '</section>' +
    U.sec('What suits ' + esc(petName()), optRows(['ages', 'active', 'carnap'])) + '<div class="in" style="margin-top:34px">' + optRows(['kidname']) + '<div style="margin-top:26px">' + kidLock() + '</div></div>'], { art: g.art });
};
PANELS.kidname = () => { const k = S.prefs.kid ?? {}, y = D.partsOf(today()).year, born = /^\d{4}-\d{2}$/.test(k.born ?? '') ? k.born : ''; return U.hd('Name and birth month') + '<div style="margin-top:-8px">' + U.inp('Name', '<input id="kname" class="opt" maxlength="24" autocomplete="off" value="' + esc(k.name ?? '') + '" placeholder="First name">') + U.inp('Born', '<span class="pair"><select id="kmon" aria-label="Birth month">' + (born ? '' : timeOpt('', 'Month', true)) + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => timeOpt(String(i + 1).padStart(2, '0'), m, !!born && +born.slice(5) === i + 1)).join('') + '</select><select id="kyear" aria-label="Birth year">' + [...new Set([...Array.from({ length: 12 }, (_, i) => y - i), ...(born ? [+born.slice(0, 4)] : [])])].sort((a, b) => b - a).map(v => timeOpt(v, v, born ? +born.slice(0, 4) === v : v === y - 1)).join('') + '</select></span>') + '</div><div style="margin-top:20px">' + kidLock() + '</div><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Save', 'kidkeep', null, { i: 'check' }) + '</div>'; };
PANELS.ages = () => U.hd('Ages that suit ' + esc(petName())) + duoSlide('ages') + '<p class="s" style="margin-top:12px">What’s for other ages is left out of the picks. Find still lists it, and says why.</p><div class="foot">' + (agesSet() ? U.btn('Go by the birth month', 'agesauto') : '') + U.gold('Done', 'pnlx', null, { i: 'check' }) + '</div>';
PANELS.active = () => U.hd('How active?') + U.rows([[0, 'By age', 'While they’re little: no hikes, sports or climbing'], [1, 'Low', 'Sitting, stories, shows'], [2, 'Low or medium', 'Walking around and playtime, too'], [3, 'Anything', 'Nothing’s left out for being active']].map(([v, h, p]) => choice(h, p, 'activeset', { v }, actSet() === v ? 'check' : '')));

// ---------- HER PAGE: her week on the hill, the days that depend on it, and her phone ----------
const herView = () => {
  const t = today(), nm = herNm(), W7 = workDays().filter(d => d < t + 7), wd = d => (d === t ? 'today' : d === t + 1 ? 'tomorrow' : wdLong(d)), days = Array.from({ length: 7 }, (_, i) => t + i), at = Math.max(.12, Math.min(.88, clock() / 1440)), on = linked(), m0 = on ? others()[0] : null;
  const say = S.calState !== 'granted' ? 'Her shifts come from your calendar.' : !S.prefs.shift ? 'The app can find her shifts in your calendar.' : W7.length ? 'Works ' + andList(W7.map(wd)) + '.' : dayUnk(t) ? 'Her shifts aren’t out yet.' : dayUnk(t + 6) ? 'Off through ' + wd(lastShift()) + '.' : 'Off all week.';   // 3.11: only what her schedule says
  const g = skyHead(nm || 'Her', esc(say), { scale: [0, 7], S: W7.map(d => [d - t + .06, d - t + .94, 'work']), marks: days.map((d, i) => [i + .5, wdShort(d), 'c', W7.includes(d) ? 'w' : dayOff(d) ? 'b' : '', 7 - i]), houses: days.filter((d, i) => i && dayOff(d)).map(d => [d - t + .5]), unk: days.some(dayUnk) ? days.find(dayUnk) - t : null, at });
  const ph = !P?.ready ? [U.row('Not linked', 'It needs a one-time setup first', { act: 'pairs' })] : on ? [U.row(U.Y('Linked'), 'She sees your plans and what fits. Never ' + (kidName() ? esc(kidName()) + '’s' : 'the little one’s') + ' details', { act: 'pairs' }), U.row(S.unpair ? U.N('Tap again to stop sharing') : 'Stop sharing', 'This phone stops sharing. Ask ' + esc(herNm() || 'her') + ' to tap Stop sharing on hers, too', { act: 'unpair', r: '' })] : [U.row('Not linked', 'Ask each other about events, and see who’s got what', { act: 'pairs', v: 'Link it' })];
  return U.page([g.html, '<div class="in" style="margin-top:26px">' + optRows(['shift', 'win', 'duo', 'offnudge', 'herfav']) + '</div><section class="in sec opt" data-opt="pair">' + U.hd('Her phone', on ? esc((m0.name ? m0.name + '’s ' : 'Her ') + (m0.kind === 'web' ? 'iPhone' : 'phone')) : '') + U.rows(ph) + '</section>'], { art: g.art });
};
PANELS.win = () => U.hd('When ' + esc(allSay()) + ' can go out') + '<p class="s" style="margin:-8px 0 16px">On a day she works. You can still move one day by itself, in Our week.</p>' + duoSlide('win') + '<div class="foot">' + (S.prefs.win ? U.btn('Back to ' + esc(span0(...D.WIN)), 'winauto') : '') + U.gold('Done', 'pnlx', null, { i: 'check' }) + '</div>';
PANELS.herfav = () => U.hd('What she likes') + '<label class="fld">' + ic('star') + '<input id="hfav" type="text" maxlength="200" value="' + esc((S.prefs.herfav ?? []).join(', ')) + '" placeholder="Brunch, live music, gardens" aria-label="Things she likes, with commas between" enterkeyhint="done" autocomplete="off"></label><p class="s" style="margin-top:14px">Put commas between them. Plan the week finds her one of these on a day off.</p><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Save', 'hfavset', null, { i: 'check' }) + '</div>';
const shiftSeeView = () => { const L = workDays().slice(0, 6).map(d => { const x = S.cal?.work?.[d] ?? {}; return { t: esc(d === today() ? 'Today' : wdShort(d)), t2: esc(monDay(d)), i: 'brief', h: esc(x.t ?? 'Work'), p: x.s == null ? 'All day' : esc(hr1(x.s) + ' to ' + hr1(Math.min(1439, x.e))), c: 'work' }; }), n = workDays().length;
  return U.plain('Her shifts', (L.length ? U.line(endLast(L), 'margin-top:30px') : '<div class="in" style="margin-top:28px"><p class="para">None in the next six weeks of your calendar.</p></div>') + '<div class="in" style="margin-top:34px">' + U.rows([n ? U.row('All ' + (n > 1 ? nw(n) + ' of them' : 'of it'), 'With when you’re all free on each', { act: 'works' }) : '', U.row('Pick other entries', 'If these aren’t hers', { act: 'shiftfind2' }), U.row('Stop marking them', 'Every day counts as open again', { act: 'shiftoff2' })]) + '</div>', { say: 'Entries that start with “' + esc(S.prefs.shift) + '”.' }); };

// ---------- YOUR PAGE: the calendar, where drives start, and what things open in ----------
const APPT = [['gps', 'Directions', 'go', '#2D7FBF', 'com.google.android.apps.maps'], ['mail', 'Email', 'mail', '#B0514E', 'com.google.android.gm'], ['date', 'Date', 'calendar', '#2F6FB5', ''], ['clock', 'Time', 'clock', '#47527F', ''], ['wx', 'Weather', 'sun', '#2F86A6', '']];
const appTiles = () => { const t = wtapsNow(); return '<div class="apt">' + APPT.map(([k, w, i, c, u]) => { const p = t[k]?.p || u, n = appNow(k).replace(/^Your (.)/, (_, q) => q.toUpperCase()); return '<button' + U.act('wtapfor', { k }) + ' aria-label="' + esc(w + ' opens ' + n + '. Change it') + '"><i style="--ac:' + c + '">' + ic(p === 'app' ? 'sunset' : i) + (p && p !== 'app' ? '<img src="appicon/' + encodeURIComponent(p) + '.png" alt="">' : '') + '</i><b>' + esc(w) + '</b><span>' + esc(n) + '</span></button>'; }).join('') + '</div>'; };
const youView = () => {
  const c = S.calState === 'granted' ? (calWrite() && String(A?.calName?.() ?? '').split('@')[0]) || '' : '', say = (S.calState === 'granted' ? (c && c.length < 18 ? 'The ' + c + ' calendar, and drives' : 'Your calendar, and drives') : WEB ? 'Drives' : 'No calendar yet. Drives') + ' that start ' + (homeName() ? 'in ' + homeName() : 'downtown') + '.';
  const g = skyHead('You', esc(say), { scale: [0, 45], pts: [[1.6, 'ink'], [10, 'gh'], [20, 'gh'], [30, 'gh'], [43.4, 'gh']], marks: [[1.6, homeName() || 'Home', 'l', '', 9], [10, '10 min', 'c', '', 4], [20, '20', 'c', '', 3], [30, '30', 'c', '', 3], [43.4, '45', 'r', '', 2]] });
  return U.page([g.html, '<div class="in" style="margin-top:26px">' + optRows(['cal', 'calput', 'home', 'parkmax', 'parkwalk', 'loc']) + '</div>' + (WEB ? '' : U.sec('Your apps', '<p class="s" style="margin:-10px 0 18px">What things open in, here and on the widget.</p>' + appTiles())) + (undoList().length && !WEB ? '<div class="in" style="margin-top:36px">' + optRows(['undo']) + '</div>' : '')], { art: g.art });
};

// ---------- NOTIFICATIONS: on a day's line, where each one would turn up ----------
const chanOff = k => { try { return A?.channel?.(k === 'leave' ? 'leave' : 'plans') === 'off'; } catch { return false; } };
const notifView = () => {
  const off = A?.notifyState && A.notifyState() !== 'granted', pz = pauseSay(), b = nOn('brief'), at = briefAt(), [q0, q1] = quietOf(), ap = m => D.hm(m).replace(/^.* /, ''), sw = id => U.sw(OPT.get(id).get(), 'optsw', { id }, wordsIn(OPT.get(id).h)), own = m => esc(clock24() ? hm0(m) : hmB(m) + ' ' + ap(m)), aoff = k => (chanOff(k) ? U.N('Off in Android.') + ' ' + U.a('Turn it on there', 'chanopen', { k }) : '');
  const st = (id, o) => (optThere(OPT.get(id)) ? { p: aoff(id) || esc(wordsIn(OPT.get(id).p)) + '.', h: '<span data-opt="' + id + '">' + esc(wordsIn(OPT.get(id).h)) + '</span>', r: sw(id), ...o, c: (OPT.get(id).get() ? '' : 'offs ') + (o.c ?? '') } : null);
  const L = [st('brief', { t: b ? tm('brief', at, hm0(at), 'The brief’s time') : hm0(at), t2: clock24() ? '' : ap(at), i: 'sun' }), st('leave', { t: leadMin() + ' min', t2: 'before', i: 'car', x: nOn('leave') ? '<div class="chs" style="margin:10px 0 6px">' + [10, 15, 30].map(m => U.ch(String(m), 'leadset', { m }, { on: leadMin() === m, label: m + ' minutes before' })).join('') + '</div>' : '' }), st('rate', { t: 'After', i: 'star', ...(nOn('rate') && locState() !== 'granted' ? { p: 'It needs location, only during an outing. ' + U.a('Allow it', 'locp') } : {}) }),
    st('plan7', { t: 'Sun', t2: own(b ? at : 1020), i: 'calendar', p: b ? 'In the brief, if it isn’t planned yet.' : 'If it isn’t planned yet.' }), st('open6', { t: 'Thu', t2: own(b ? at : 1020), i: 'sparkle', p: b ? 'In the brief, if nothing’s planned by then.' : 'If nothing’s planned by then.' }),
    { t: hm0(q0), t2: clock24() ? '' : ap(q0), i: 'moon', h: '<span data-opt="quiet">Quiet until ' + hmB(q1) + '</span>', p: 'Nothing comes, whatever it is.', c: 'nap end', open: ['quietp', null], label: 'Quiet from ' + hmS(q0) + ' to ' + hmS(q1) + '. Change it', r: ic('right') }].filter(Boolean);
  return U.plain('Notifications', (off ? '<div class="in" style="margin-top:24px">' + needRow({ h: 'Android has them all off', p: 'So nothing below can come.', b: 'Allow', act: 'notifyon' }) + '</div>' : '') + '<div class="in opt" data-opt="pause" style="margin-top:26px">' + (pz ? '<div class="row"><div><h3>' + esc(pz) + '</h3><p>Nothing comes until then.</p></div>' + U.sm('Start again', 'pauseset', { v: 0 }) + '</div>' : '<h3>Pause them all</h3><div class="chs" style="margin-top:12px">' + [['day', 'Today'], ['week', 'This week'], ['-1', 'Until I say']].map(([v, w]) => U.ch(w, 'pauseset', { v })).join('') + '</div>') + '</div><div' + (pz || off ? ' class="dimmed"' : '') + ' style="margin-top:32px">' + U.line(L) + '</div>', { say: U.B('Two a day at most,') + ' and none at night.' });
};
PANELS.quiet = () => U.hd('Quiet hours') + duoSlide('quiet') + '<p class="s" style="margin-top:12px">What would have come then waits in the app. A brief set inside them comes when they end.</p><div class="foot">' + (S.prefs.quiet ? U.btn('Back to 9 to 8', 'quietauto') : '') + U.gold('Done', 'pnlx', null, { i: 'check' }) + '</div>';

// ---------- LOOK: three real pictures of Home to pick from ----------
const lookView = () => U.plain('Look', '<div class="in opt" data-opt="look" id="looks"><div class="lks" role="group" aria-label="Look">' + LOOKS.map(([k, w]) => '<button class="' + (lookNow() === k ? 'on' : '') + '" aria-pressed="' + (lookNow() === k) + '"' + U.act('look', { k }) + '><span><img src="looks/' + k + '.webp" alt=""></span><b>' + (lookNow() === k ? ic('check') : '') + esc(w) + '</b></button>').join('') + '</div></div>' + homesPick() + (WEB ? '' : '<div class="in">' + lowPick() + '</div>') +
  '<div class="in" style="margin-top:34px"><div class="opt" data-opt="time"><p class="lab">Time</p>' + U.seg(CLOCKS.map(([k, n]) => [k, k === 'auto' ? 'Like the phone' : n, k === 'auto' ? (phone24() ? '17:10' : '5:10 PM') : k === '24' ? '17:10' : '5:10 PM']), clockMode(), 'clock', { key: 'k', tall: true, label: 'Time' }) + '</div><div class="opt" data-opt="unit" style="margin-top:24px"><p class="lab">Temperature</p>' + U.seg([['F', '°F'], ['C', '°C']], S.prefs.unit === 'C' ? 'C' : 'F', 'unit', { key: 'u', label: 'Temperature' }) + '</div></div>' +
  '<div class="in" style="margin-top:32px">' + optRow('still') + (WEB ? '<p class="s" style="margin-top:24px">The big clock on your Lock Screen is the iPhone’s own: press and hold the Lock Screen, then Customize.</p>' : '<div style="height:16px"></div>' + U.rows([optThere(OPT.get('wall')) ? '<div class="opt" data-opt="wall">' + U.row('Farm sky wallpaper', 'For your lock screen', { act: 'wallset', pic: '<img class="pt" src="sky/dusk-cloudy.webp" alt="" style="--x:50%;--y:78%;--z:1.1">' }) + '</div>' : '', optRow('wfence'), optRow('wfenceHome'), optRow('lockclock'), optRow('dreamset'), optRow('dream')])) + '</div>', { say: 'Everywhere the app shows' + (WEB ? '.' : ', and on the widget.') });
const calmSky = () => document.documentElement.classList.toggle('calm', S.prefs.still === true);
if (!BG) calmSky();

// ---------- HIDDEN, AND HOW FAR ----------
const hideIt = (k, t, what) => { S.hid[k] = { t, at: now() }; store.set('hid', S.hid); fresh(); closePnl(); toast(what + ' won’t come up again', 'Undo', () => unhide(k)); };
const unhide = k => { delete S.hid[k]; store.set('hid', S.hid); fresh(); paint(); };
const hiddenView = () => { const L = Object.entries(S.hid).sort((a, b) => b[1].at - a[1].at); return U.plain('Hidden', '<div class="in" style="margin-top:28px">' + (L.length ? U.rows(L.map(([k, o]) => U.row(esc(o.t), 'Hidden ' + esc(agoWords(o.at)), { r: U.sm('Show it again', 'unhide', { k }, { label: 'Show ' + o.t + ' again' }) }))) : '<p class="para">Nothing yet. When something isn’t for you, open it, tap the arrow by Plan it, then Not for us.</p>') + '</div>', { say: L.length ? 'They’re out of Home, Find and the widget. Searching for one by name still finds it.' : '' }); };
PANELS.far = () => U.hd('How far would you drive?') + U.rows([[0, 'Any distance', ''], [20, '20 minutes', ''], [30, '30 minutes', ''], [45, '45 minutes', ''], [60, 'An hour', '']].map(([v, h, p]) => choice(h, p, 'farset', { v }, (S.prefs.far || 0) === v ? 'check' : ''))) + '<p class="s" style="margin-top:16px">Farther ones only show up when you search. Day trips keep their own place in Ideas.</p>';

// ---------- WHAT'S NEW (3.5): a few things a version, in his words, newest first, each with a painting; the release notes can be made from these
// rows, so there's one text to write. go and at: where a tap takes him and what it points at, as Show me does (showMe, settings.js)
const NEWS = [
  { v: '3.16', d: '2026-12-31', say: 'Your calendar is heard at once, and tickets are made over: quick to save, and large at the door. A new way to plan is right below, in 3.15.', L: [   // asked for 31 Dec: "the whole save my ticket feature kinda sucks … It needs some MAJOR TLC"; "if I remove an event from my calendar it doesn't refresh in the app"; "saving a picture doesn't work at all"
    { pic: 'nature', h: 'Your calendar is heard at once', p: 'Delete a plan in Google Calendar and it’s Not going here, with Undo. Move it there, and it moves here.', w: 'his' },
    { pic: 'train', h: 'Refresh means refresh', p: 'It reads your calendar first and asks Google for the newest. Before, it waited for every event site.', w: 'his' },
    { pic: 'party', h: 'Not going really goes', p: 'It folds away at the end of Plans, and isn’t picked for that day again. Cancelled events leave the lists, and a plan for one says so.', go: 'plans', w: 'his' },
    { pic: 'storytime', h: 'Pictures save in a moment', p: 'Each one used to go through the phone’s security chip, which is slow. Big photos work too, and you can take a picture of a paper ticket.', w: 'his' },
    { pic: 'shows', h: 'Book it, then save it', p: 'One spot on an event’s page: their page, then I have them, then the ticket, one tap from the door.', w: 'his' },
    { pic: 'shop', h: 'From Google Wallet, honestly', p: 'Google doesn’t let another app open one ticket in it. So a screenshot brings it here, in three steps.', w: 'his' },
    { pic: 'family', h: 'Its code by itself, large', p: 'The app finds the QR code in a screenshot or a PDF and shows only that, on white. Two fingers make a picture bigger.', w: 'his' },
    { pic: 'museum', h: 'Tickets, all in one place', p: 'On Plans: what’s coming up, what’s not with a plan yet, and what still needs one. Remove has Undo.', go: 'plans', at: '#view [data-act=tixs]', w: 'his' },
  ] },
  { v: '3.15', d: '2026-12-31', say: 'Plan anything, on any day, at any time, and change the time whenever you like.', L: [   // asked for 31 Dec: "add any plan I want to any day at any time I want", "I want to be able to adjust times on the fly!"
    { pic: 'family', h: 'Tap a plan’s time to change it', p: 'Drag either end, tap 15 minutes earlier or later, or pick another day. Undo puts it back.', go: 'aplan', at: '#panel [data-act=retime]', no: 'once something’s planned', w: 'his' },
    { pic: 'make', h: 'Add a plan, any day', p: 'Type anything, pick the day and the time. It’s on Now, on every day of Our week and Our month, and at the top of Plans.', go: 'plans', at: '#view [data-act=planadd]', w: 'his' },
    { pic: 'nature', h: 'It says what a time means', p: 'When you’d leave, when you’re home, and what’s in the way: the nap, her shift, your calendar. It never stops you.', w: 'his' },
    { pic: 'storytime', h: 'Another time, before you plan it', p: 'The arrow beside Plan it has it, with the times the app would pick.', go: 'event', at: '#panel [data-act=planhow]', w: 'his' },
    { pic: 'museum', h: 'Undo, after every plan', p: 'However you planned it, or swapped it.', w: 'his' },
  ] },
  { v: '3.14', d: '2026-12-31', say: 'Four repairs. This page was blank in 3.13, so what came in it is right below.', L: [   // asked for 31 Dec: "Ok sounds great go ahead", to the four repairs
    { pic: 'nature', h: 'The big map has its buttons back', p: 'The close button, and the card for the pin you tap. They were hidden under the map.', go: 'explore', at: '#fseg', w: 'his' },
    { pic: 'family', h: 'One count for the week', p: 'Now, Plans and Find say the same number, with each thing counted once.', go: 'today', at: '#view [data-act=allweek]' },
    { pic: 'museum', h: 'Closed today? Plan the next day', p: 'A closed place’s gold button plans the next day it’s open. It used to say Invite.', go: 'ideas', at: '#view .in > .s', w: 'his' },
  ] },
  { v: '3.13', d: '2026-12-29', say: 'A low-energy day is a shorter day now, an empty day looks empty, and Plan a day starts with her days off.', L: [   // asked for 29 Dec: "improve on it and what it does", and "just make them better"
    { pic: 'nature', h: 'A shorter day', p: 'Tap Low energy, and Now says how long until you have help, with one easy idea and the rest of the day in a few lines. It’s off again tomorrow.', go: 'today', at: '#view .b3 [data-act=oneone]', w: 'his' },
    { pic: 'make', h: 'Ideas for home that ask little of you', p: 'About 25, by age. Each one says if you’d be sitting or lying down.', go: 'today', at: '#view .b3 [data-act=oneone]', w: 'his' },
    { pic: 'park', h: 'More, or less', p: 'One easy outing, Stay in, or Bare minimum. A plan you’ve made can stay, or move to another day with one tap.', w: 'his' },
    { pic: 'family', h: 'A text, ready to send', p: 'Asking for help is one tap. It opens your share screen, and nothing goes until you send it.', w: 'his' },
    { pic: 'moving', h: 'Two other ways to do it', p: 'One idea at a time, or only a countdown. Pick it in Settings, Look.', go: 'look', at: '#lowstyle', w: 'his' },
    { pic: 'storytime', h: 'An empty day looks empty', p: 'Keep today empty, and Now stops offering things until tomorrow. So do the reminders.', w: 'his' },
    { pic: 'museum', h: 'Plan a day, with her shifts', p: 'The week’s on top. If nothing fits today, it opens on her next day off. Not quite right? Tap Closer, Indoors, Shorter or After the nap.', go: 'today', at: '#view [data-act=mysat]', w: 'his' },
  ] },
  { v: '3.12', d: '2026-12-29', say: 'Now has four looks, your week on one line, and three buttons where you can reach them.', L: [   // asked for 29 Dec: "Go with your pick, and implement the other three you drew as well"
    { pic: 'family', h: 'Your week, on one line', p: 'Her shifts, her days off and what you kept free, at a glance. Tap a day, and it opens underneath.', go: 'today', at: '#view .hhl', w: 'his' },
    { pic: 'make', h: 'Four ways to see Now', p: 'The hill, Tidy, One screen or Boxes. Pick one in Look; it goes with any of the colors.', go: 'look', at: '#homes', w: 'his' },
    { pic: 'nature', h: 'Three buttons, right under Plan it', p: 'Plan a day, Low energy, and Empty today. They were at the very bottom.', go: 'today', at: '#view .b3', w: 'his' },   // "just make them better and not shoved at the bottom"
    { pic: 'storytime', h: 'One answer for tomorrow', p: 'The pick at the top and the week say the same thing now, and the big line says which day it’s for.', go: 'today', at: '#view .big', w: 'his' },
    { pic: 'shop', h: 'Kids eat free is in Find', p: 'Under the day’s list, as Dinner out. The rest of Everything else was already there, so it left Now.', go: 'explore', at: '#deals', no: 'on a day with a deal', w: 'his' },
  ] },
  { v: '3.11', d: '2026-12-29', say: 'Her days off stand out in Our week, and Our month looks four weeks ahead.', L: [   // asked for 29 Dec: her work days to be "more apparent, and not something I have to discover alone, through text", and "the ability to see up to 4 weeks out"
    { pic: 'family', h: 'Her days off are lit', p: 'In Our week, a day off has its own bright panel and a white house, on the hill too. Every work day says her hours in the same spot, kept free or not.', go: 'plan', at: '#view .wd', w: 'his' },
    { pic: 'trip', h: 'Our month', p: 'Tap Month at the top of Our week. Four weeks of her shifts and days off, with your plans.', go: 'plan', at: '#view [data-act=month]', w: 'his' },
    { pic: 'make', h: 'Three ways to see it', p: 'A calendar, a hill for each week, or only her days off. It opens the way you left it.', go: 'month', at: '#view .seg', w: 'his' },   // "perhaps the different styles can all be included somehow? I like it all"
    { pic: 'nature', h: 'Tap any day', p: 'It opens right there: her hours, your calendar, Plan something and Keep it free.', go: 'month', at: '#view .md.on', w: 'his' },
    { pic: 'storytime', h: 'It never guesses a day off', p: 'After her last shift in your calendar, a day says “not out yet”. Before, any day with no shift counted as off.', go: 'month', at: '#view .seg', w: 'his' },
  ] },
  { v: '3.10', d: '2026-12-28', say: 'More to pick from on Home, the farm back in view, and a cleaner cover for your emails.', L: [   // his words, 28 Dec: "do a UI polishing pass ... excess wording ... missing conveniences"; the art "kinda covered up by the UI"; "remove the border line box ... and remove the giant open button"
    { pic: 'horse', h: 'Up to eight picks on Home', p: 'It was two or three. They take turns: a new mix each morning and after the nap, with an event early on when one fits.', go: 'today', at: '#deck' },   // "it only ever shows two "events" or ideas or the library as ideas, surely there are more available"
    { pic: 'make', h: 'The farm, back in view', p: 'The whole farmhouse stands above the curved line now, in the app and on the widget. It was hidden up to its roof.', go: 'today', at: '#view .gr' },
    { pic: 'storytime', h: 'A cleaner cover for your emails', p: 'On the widget: no box, no Open button. Tap anywhere on it.', go: 'wtaps', at: '#panel [data-opt=wshut]', w: 'his' },
    { pic: 'trip', h: 'Pull down for the newest', p: 'From the top of any tab.', go: 'today', at: '.top [data-act=refresh]', w: 'his' },
    { pic: 'family', h: 'Start over, in Find', p: 'One tap, and it’s everything this week again.', go: 'explore', at: '#fsay' },
    { pic: 'nature', h: 'Said once', p: 'Parking, Ideas and your plans lost the words that repeated.', go: 'ideas', at: '#view .in > .s' },
  ] },
  { v: '3.9', d: '2026-12-28', say: 'Colors that mean one thing each, and underlines you can see.', L: [   // his words, 28 Dec: "make the color changes and underline changes as advised by the experts" (v3/plan/11-color-and-type.md)
    { pic: 'make', h: 'Colors that mean one thing each', p: 'Coral only when something needs you: do it today, it won’t work, or something broke. Green only for good news. What’s past is a lighter gray that still reads.', go: 'plan', at: '#view .wd', w: 'his' },
    { pic: 'storytime', h: 'Underlines you can see', p: 'Every word you can tap is underlined, and the line grows with your text size. A dotted line means a tap tells you why: the weather, or how busy it gets.', go: 'event', at: '#panel ol.th', w: 'his' },
  ] },
  { v: '3.8', d: '2026-12-28', say: 'Plan a day, any day you pick, and the app says what happened if it ever has trouble starting.', L: [   // his words, 28 Dec: "Change Plan my Saturday to be able to be any day of the week"
    { pic: 'holiday', h: 'Plan a day', p: 'Any day this week, not only Saturday. Pick it at the top, and only what really works that day comes up: open, outside her shift, around the nap.', go: 'today', at: '#view [data-act=mysat]', w: 'his' },
    { pic: 'drive', h: 'How it started', p: 'If the app ever has trouble starting, it opens anyway and says what happened, in About. Copy for Claude gives me the details.', go: 'about', at: '#panel [data-act=started]', w: 'his' },   // 28 Dec: "3.6 doesn't boot or is extremely slow"
  ] },
  { v: '3.7', d: '2026-12-27', say: 'Free or paid parking, what it costs, and when a closer spot is worth it.', L: [   // his words, 27 Dec: "the best/nearest/safest "Free" Parking suggestion, and the best/nearest/safest "Paid" parking suggestion"
    { pic: 'trip', h: 'Free and Paid parking', p: 'Where to park shows the best free spot and the best paid one: the walk, what it costs for your visit, and any busy street on the way.', go: 'outing', at: '#panel [data-act=lots]', no: 'once you have a plan', w: 'his' },
    { pic: 'shop', h: 'What you’re willing to spend', p: 'Set the most you’ll pay to park, or Free only. Spots that cost more aren’t suggested.', go: 'opt:parkmax', w: 'his' },
    { pic: 'museum', h: 'Cost/benefit', p: 'When a closer spot costs more, the two side by side, and what each minute saved costs. Or tap Compare with… on any two.', go: 'outing', at: '#panel [data-act=lots]', no: 'once you have a plan', w: 'his' },
    { pic: 'party', h: 'Going, Maybe, Not going', p: 'On every plan, one tap. Not going takes it off your calendar and keeps the tickets; Undo or Going brings it back.', go: 'plans', at: '#view .rsvp', no: 'once you have a plan', w: 'his' },   // 27 Dec: "a much better more fluid and less confusing way of cancelling an event"
  ] },
  { v: '3.6', d: '2026-12-27', say: 'Six things since 3.2. Everything you had is still here.', L: [   // 3.3 to 3.6 go out as one update
    { pic: 'trip', h: 'Parking, part of every plan', p: 'Where to park and the walk are on the plan, and the time to leave counts them.', go: 'outing', at: '#panel [data-act=lots]', no: 'once you have a plan', w: 'his' },
    { pic: 'shop', h: 'Your own parking spot', p: 'Paste a map link or the coordinates, or use where you are. It comes first next time.', go: 'outing', at: '#panel [data-act=lots]', no: 'once you have a plan', w: 'his' },
    { pic: 'drive', h: 'Leave at another time', p: 'Tap the Leave home time and slide the car. The time you pick stays yours.', go: 'outing', at: '#panel [data-act=oleave]', no: 'once you have a plan', w: 'his' },
    { pic: 'holiday', h: 'Your day, in more places', p: 'On the lock screen’s fence, on the counter while the phone charges, and on its side in two columns.', go: 'look', at: '#panel [data-opt=dreamset]', w: 'his' },
    { pic: 'shows', h: 'A cover with five looks', p: 'Frost, Plain, Curtain, Night or Slats, over the emails on the widget. And two small widgets: the cover, and five buttons.', go: 'wtaps', at: '#panel [data-opt=wshut]', no: 'once your emails are on the widget', w: 'his' },
    { pic: 'party', h: 'Invitations that look like one', p: 'When you share. Links open the app, and calendar entries say when to leave.', go: 'event', at: '#panel .bar [data-act=sendopen]' },
  ] },
  { v: '3.2', d: '2026-12-26', say: 'Three designs for the widget, and a shutter over your emails.', L: [
    { i: 'widget', h: 'Three designs for the widget', p: 'The hill, the line or the dial. Press and hold it to pick, or pick here.', go: 'wtaps', w: 'his' },
    { i: 'mail', h: 'A shutter over your emails', p: 'A warm light comes on behind it when something new comes.', go: 'mailset', w: 'his' },
    { i: 'alarm', h: 'Your next alarm, beside the time', p: 'On the widget, so you know it’s set.', go: 'opt:walarm', w: 'his' },
    { i: 'go', h: 'Directions in one tap', p: 'From the widget, to what’s next, in the app you pick.', go: 'wtaps', at: '#panel [data-opt=gps]', w: 'his' },
    { i: 'phone', h: 'Settings shows your real widget', p: 'Tap a part of it to change what it opens.', go: 'wtaps', w: 'his' },
  ] },
  { v: '3.1', d: '2026-12-26', say: 'Settings, sorted by who each thing is about.', L: [
    { i: 'smile', h: 'A page for each of you', p: 'The nap, her shifts, your calendar: what’s about a person is on their page.', go: 'kid', w: 'his' },
    { i: 'bell', h: 'Every notification has its own switch', p: 'And a pause, and quiet hours you set.', go: 'notif', w: 'his' },
    { i: 'search', h: 'Find a setting', p: 'Two letters are enough. Or say what’s bugging you.', go: 'optfind' },
    { i: 'moon', h: 'Hold the nap to move it', p: 'On any page, for just that day or every day.', w: 'his' },
    { i: 'eyeoff', h: 'Not for us', p: 'Something that isn’t for you never comes up again.', go: 'hidden', w: 'his' },
  ] },
];
const newsOn = n => n.L.map((o, i) => ({ ...o, n: i })).filter(o => o.w !== (WEB ? 'his' : 'web'));   // its things for this phone, each with its place in the table
const newsView = () => {
  const N = NEWS.filter(n => newsOn(n).length), top = N[0]; if (!top) return U.plain('What’s new', '<div class="in" style="margin-top:28px">' + U.note('Nothing new here yet.', 'check') + '</div>');
  const L = newsOn(top), old = N.slice(1).map(n => U.row(esc(n.v), esc(n.say), { act: 'newsold', d: { v: n.v }, v: esc(monDay(D.dayOf(n.d))), r: S.newsOpen === n.v ? 'up' : 'down', label: n.v + ', ' + n.say + (S.newsOpen === n.v ? '. Fold it' : '. Unfold it') }) +
    (S.newsOpen !== n.v ? '' : U.line(endLast(newsOn(n).map(o => ({ i: o.i, h: esc(o.h), p: esc(o.p), open: o.go ? ['newsgo', { v: n.v, i: o.n }] : null, r: o.go ? ic('right') : '', label: o.h }))), 'margin:6px 0 14px').replace('<ol class="th"', '<ol class="th nt"')));
  return U.plain('What’s new in ' + esc(top.v), '<div class="in" style="margin-top:30px">' + U.rows(L.map(o => U.row(esc(o.h), esc(o.p), { act: o.go ? 'newsgo' : '', d: { v: top.v, i: o.n }, pic: U.pic(o.pic), label: o.go ? o.h + '. Show me' : '' }))) + '</div>' +
    (old.length ? U.sec('Before that', U.rows(old)) : ''), { say: esc(top.say), b: L[0].go ? U.gold('Show me the first one', 'newsgo', { v: top.v, i: L[0].n }) : '' });
};
// it opens by itself once: the first time the app is opened after an update, never on a new install, and never over a page a notification,
// the widget or a link opened (that waits for the next time). Seen as soon as it shows, so closing it counts. verAt says an update came; seenv, the newest seen
const newsDue = () => {
  const v = verNow(), n = NEWS[0]; if (BG || WEB || !v || verN(n.v) > verN(v) || !(S.verAt[v] > 1)) return false;
  const had = Object.keys(S.verAt).some(k => k !== v) || Object.keys(S.tips.seen ?? {}).length > 0 || !!S.prefs.setup;   // a widget's refresh before the first start doesn't make a new install an update
  return had && verN(store.get('seenv', '0')) < verN(n.v);
};
const newsAuto = () => { if (!newsDue()) return; store.set('seenv', NEWS[0].v); S.newsOpen = null; openPage('news'); };

// ---------- FIND A SETTING: every word typed starts a word somewhere; its name counts most ----------
const plainW = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').split(/[^a-z0-9°]+/).filter(Boolean);
const SMALLW = new Set('a an and are at be can change do does for get how i in is it its me my of on or set so the to turn want when where with you your'.split(' '));
const optFind = q => {
  let W = plainW(q); const big = W.filter(w => !SMALLW.has(w)); if (big.length) W = big; if (W.join('').length < 2) return []; const hasW = (L, w) => L.some(x => x.startsWith(w));
  return optsOf().map(o => { const n = plainW(wordsIn(o.h)), f = plainW(o.f), p = plainW(wordsIn(o.p)).concat(plainW(OPTPG[o.pg]())); let s = n[0]?.startsWith(W[0]) ? 3 : 0; for (const w of W) { if (hasW(n, w)) s += 10; else if (hasW(f, w)) s += 5; else if (hasW(p, w)) s += 2; else return null; } return { o, s }; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 8).map(x => x.o.id);
};
// or you say what's wrong, and it answers. ex: what the test types
const WRONG = [
  { re: /she (cant|can t|doesnt|won t|wont)|her phone|share with/, a: 'Her phone has to be linked first.', show: ['pair'], ex: ['she can’t see it', 'share with her'] },
  { re: /(too many|stop|less|fewer|annoy|bug|enough|turn off).*(alert|notif|remind|ping|messag)|(alert|notif|remind)\w* off/, a: 'You get two a day at most.', b: 'You can go lower.', show: ['onlyleave', 'brief', 'open6', 'quiet', 'pause'], ex: ['too many alerts', 'stop the notifications', 'fewer reminders'] },
  { re: /too (bright|dark|light)|(hard|cant|can t) (to )?(read|see)\b|eyes|bigger (text|letters)|small (text|letters)/, a: 'There are three looks.', b: 'Bigger text is in Android’s own settings, and the app follows it.', show: ['look', 'still'], ex: ['too bright', 'hard to read', 'my eyes'] },
  { re: /(wrong|bad|off).*(drive|minute|distance|time to)|(drive|minutes) (is|are)? ?(wrong|off)/, a: 'They start where you say home is.', show: ['home', 'gps'], ex: ['wrong drive times', 'the minutes are wrong'] },
  { re: /(hide|see|show|private|privacy|people|read).*(mail|inbox)|(mail|inbox).*(hide|private|privacy|see|show)/, a: 'Your emails stay behind the shutter until you open it.', show: ['mailon', 'mailauto', 'mailset'], ex: ['hide my email', 'people can see my email'] },
  { re: /(wrong|late|early|bad|change).*nap|nap.*(wrong|late|early|moved|change|today)/, a: 'Hold the nap on any page to change just that day.', b: 'Or set it for every day.', show: ['nap', 'carnap'], ex: ['the nap is wrong', 'nap moved today'] },
  { re: /(too|not).*(old|young|big|little)|old enough|for older/, a: 'It goes by the birth month.', b: 'Or set the ages yourself.', show: ['ages', 'active'], ex: ['too old for him', 'too young'] },
  { re: /not interest|never show|dont (want|like)|hate|stop showing|not for us/, a: 'Open it, tap the arrow by Plan it, then Not for us.', b: 'Or press and hold it in any list.', show: ['hidden', 'far'], ex: ['not interested', 'never show this again'] },
  { re: /widget.*(stop|stuck|old|wrong|not|updat|empty)|not updat|(stop|stuck|old).*widget/, a: () => (n => (n ? n.h + '.' : 'It’s up to date.'))(needsOf().find(o => ['gmail', 'mail', 'src'].includes(o.k))), b: () => (S.at ? 'The events are from ' + agoWords(S.at) + '.' : ''), show: ['mailset', 'srcs', 'refresh'], ex: ['the widget stopped', 'widget not updating'] },
  { re: /(wrong|other|different).*calendar|calendar.*(wrong|other|different)/, a: 'Pick the one you use.', show: ['cal', 'calput'], ex: ['wrong calendar'] },
  { re: /too far|(long|far) (drive|away)|closer/, a: 'Say how far you’d drive.', show: ['far', 'home'], ex: ['too far', 'long drive'] },
  { re: /start over|delete (everything|it all|all)|reset|erase|clear everything/, a: 'Your calendar keeps what’s in it.', show: ['wipe', 'setup'], ex: ['start over', 'delete everything'] },
];
const wrongFind = q => { const s = plainW(q).join(' '); return s.length < 5 ? null : WRONG.find(w => w.re.test(s)) ?? null; };
const markIt = (h, q) => { const W = plainW(q).filter(w => !SMALLW.has(w) || plainW(q).length === 1); let out = esc(h); for (const w of W) { const m = new RegExp('(^|[^a-z0-9])(' + w.replace(/[^a-z0-9]/g, '.') + ')', 'i').exec(out.replace(/<[^>]*>|&[a-z#0-9]+;/gi, x => ' '.repeat(x.length))); if (m && w.length) { const i = m.index + m[1].length; out = out.slice(0, i) + '<mark>' + out.slice(i, i + w.length) + '</mark>' + out.slice(i + w.length); break; } } return out; };
const foundRow = (id, q) => { const o = OPT.get(id); return o ? optRow(id, { h: markIt(wordsIn(o.h), q), p: esc(OPTPG[o.pg]()) }) : ''; };
const foundIn = () => {
  const q = S.ofq ?? '', w = wrongFind(q), box = x => '<div class="in" style="margin-top:26px">' + x + '</div>';
  if (plainW(q).join('').length < 2) { const L = store.get('optlog', []).filter(id => OPT.has(id) && optThere(OPT.get(id))).slice(0, 3); return (L.length ? box(U.hd('You changed these last') + U.rows(L.map(id => foundRow(id, '')))) : '') + '<div class="in" style="margin-top:' + (L.length ? 34 : 26) + 'px">' + U.hd((L.length ? 'Or say' : 'Say') + ' what’s bugging you') + U.chs([['Too many alerts'], ['Too bright'], ['Wrong drive times'], ['Hide my email'], ['The nap is wrong'], ['Too far']].map(([t]) => U.ch(t, 'ofsay', { t }))) + '</div>'; }
  if (w) return box('<p class="say">' + U.B(wordsIn(w.a)) + (w.b ? ' ' + esc(wordsIn(w.b)) : '') + '</p><div style="height:20px"></div>' + U.rows(w.show.filter(id => optThere(OPT.get(id))).map(id => foundRow(id, ''))));
  const L = optFind(q); if (L.length) return box(U.rows(L.map(id => foundRow(id, q))));
  // nothing called that: the nearest by their first letters
  const W = plainW(q).filter(x => x.length > 2), near = optsOf().map(o => ({ o, s: Math.max(0, ...W.flatMap(x => plainW(wordsIn(o.h) + ' ' + o.f).map(y => { let n = 0; while (n < x.length && n < y.length && x[n] === y[n]) n++; return n / Math.max(4, x.length); }))) })).filter(x => x.s >= .5).sort((a, b) => b.s - a.s).slice(0, 3);
  return box('<p class="say">' + U.B('Nothing called that.') + (near.length ? ' These might be close.' : ' Try another word.') + '</p>' + (near.length ? '<div style="height:20px"></div>' + U.rows(near.map(x => foundRow(x.o.id, ''))) : '') + '<p class="links" style="margin-top:24px !important">' + U.a('Learn the app', 'learn') + '</p>');
};
const optFindView = () => { const w = skyNow(today()); return U.page('<div style="height:calc(var(--safe-t) + 10px)"></div><div class="in"><div class="hrow" style="align-items:center;gap:16px"><label class="fld" style="flex:1;min-width:0">' + ic('search') + '<input id="ofq" type="search" placeholder="Nap, email, quiet" value="' + esc(S.ofq ?? '') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Find a setting"><button class="rb" id="ofx" data-act="ofclear" aria-label="Clear it"' + (S.ofq ? '' : ' hidden') + '>' + ic('x') + '</button></label>' + U.a('Cancel', 'close') + '</div></div><div id="ofres" aria-live="polite">' + foundIn() + '</div>', { art: skyArt(w.phase, w.kind) }); };
if (!BG) document.addEventListener('input', e => { if (e.target.id !== 'ofq') return; S.ofq = e.target.value; $('#ofx').hidden = !S.ofq; $('#ofres').innerHTML = foundIn(); PANEL.scrollTop = 0; });

// ---------- HOLD SOMETHING TO CHANGE IT: anything with data-hold. The page itself, or the panel a tap opens, can do the same ----------
const HOLD = {
  nap: e => little() && !WEB && openPnl('napday', { d: +(e.dataset.d || today()), v: [...NAP(+(e.dataset.d || today()))], one: +(e.dataset.d || today()) >= today() }),
  wx: () => openPnl('wxhold'), bed: () => !WEB && ACTS.optgo({ dataset: { id: 'bed' } }), home: () => openPnl('homehold'),
  shift: e => !WEB && ACTS.whours({ dataset: { d: e.dataset.d } }), ev: e => openPnl('evhold', { id: e.dataset.id }), pl: e => openPnl('plhold', { id: e.dataset.id, d: e.dataset.d }),
};
let heldAt = null;   // an event or a place in any list opens with 'open', 'wplace' or 'idea', so they can all be held
const holdable = t => t?.closest?.('[data-hold], button[data-act=open], button[data-act=wplace], button[data-act=idea], button[data-act=pidea]') ?? null;
const letGo = () => { if (!heldAt) return; clearTimeout(heldAt.t); if (heldAt.on) { const h = heldAt; setTimeout(() => { if (heldAt === h) heldAt = null; }, 350); } else heldAt = null; };   // the tap that follows a hold comes within that
if (!BG) {
  addEventListener('pointerdown', e => {
    const el = e.isPrimary && !e.button ? holdable(e.target) : null; if (!el || e.target.closest('input, .sw, .slide')) { heldAt = null; return; }
    const h = heldAt = { x: e.clientX, y: e.clientY, on: false }; h.t = setTimeout(() => { if (heldAt !== h || !el.isConnected || S.pnl || tour) return; h.on = true; try { A?.buzz?.(); } catch { } HOLD[el.dataset.hold ?? (el.dataset.act === 'open' ? 'ev' : 'pl')]?.(el); }, 450);
  }, { passive: true });
  addEventListener('pointermove', e => { if (heldAt && !heldAt.on && Math.hypot(e.clientX - heldAt.x, e.clientY - heldAt.y) > 8) letGo(); }, { passive: true });
  addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); addEventListener('scroll', () => { if (heldAt && !heldAt.on) letGo(); }, { passive: true, capture: true });
  addEventListener('click', e => { if (heldAt?.on) { e.preventDefault(); e.stopImmediatePropagation(); heldAt = null; } }, true);
  addEventListener('contextmenu', e => { if (holdable(e.target)) e.preventDefault(); });
}
// the nap, for one day or for all of them
const napJust = (d, L) => { const t = today(); S.napon = Object.fromEntries(Object.entries({ ...S.napon, [d]: L }).filter(([k, v]) => +k >= t && v)); store.set('napon', S.napon); fresh(); paint(); };
const napLine = ([a, b]) => { const x = m => (Math.min(G19, Math.max(G7, m)) - G7) / (G19 - G7) * 100; return '<div class="hl"><i class="sg-nap" style="left:' + x(a).toFixed(2) + '%;width:' + (x(b) - x(a)).toFixed(2) + '%"></i></div>' + [['sa', a, 'Nap starts'], ['sb', b, 'Nap ends']].map(([c, m, l]) => '<input type="range" class="' + c + '" min="' + G7 + '" max="' + G19 + '" step="5" value="' + m + '" aria-label="' + l + '" aria-valuetext="' + D.hm(m) + '"><em class="' + (c === 'sa' ? 'ea' : 'eb') + '" style="left:calc(7px + (100% - 14px) * ' + (x(m) / 100).toFixed(4) + ')"></em>').join(''); };
PANELS.napday = o => {
  const t = today(), d = o.d, day = d === t ? 'today' : d === t + 1 ? 'tomorrow' : wdLong(d), was = NAP(d), same = o.v[0] === was[0] && o.v[1] === was[1], own = !!S.napon[d], pl = plansOn(d).filter(p => p.start >= 0 && !p.maybe).find(p => endOf(p) > was[0] - 15 && leaveAt(p) < was[1]);
  return U.hd('Nap', own ? '<button' + U.act('napback', { d }) + '>Back to the usual</button>' : '') + '<div class="napd" data-d="' + d + '"><div class="big z" aria-live="polite">' + esc(cap(span0(...o.v))) + '</div><div class="slide">' + napLine(o.v) + '</div><div class="winh" aria-hidden="true"><span>' + hmS(G7) + '</span><span>' + hmS(G19) + '</span></div></div>' + (o.one === undefined ? '' : U.seg([['1', d === t ? 'Just today' : 'Just ' + (d === t + 1 ? 'tomorrow' : wdLong(d))], ['0', 'Every day']], o.one ? '1' : '0', 'napone', { label: 'For which days' })) + (pl ? '<p class="s" style="margin-top:14px">' + esc(pl.title + ' ends at ' + hmS(endOf(pl)) + ', and home’s ' + driveOf(pl) + ' minutes away.') + '</p>' : '') +
    '<div class="foot">' + U.btn((kidName() ? esc(kidName()) + '’s page' : 'All of it'), 'optpg', { k: 'kid' }) + U.gold(same ? 'Keep it' : 'Move it', same ? 'pnlx' : 'napkeep', { d }, { i: 'check' }) + '</div>';
};
if (!BG) document.addEventListener('input', e => {
  const box = e.target.closest?.('.napd'); if (!box || S.pnl?.k !== 'napday') return; const A0 = box.querySelector('.sa'), B0 = box.querySelector('.sb'), first = e.target === A0; let a = +A0.value, b = +B0.value; if (b - a < 30) { if (first) a = b - 30; else b = a + 30; } if (b - a > 240) { if (first) b = a + 240; else a = b - 240; }
  A0.value = a; B0.value = b; S.pnl.v = [a, b]; const tmp = document.createElement('div'); tmp.innerHTML = napLine([a, b]); for (const k of ['.hl > i', '.ea', '.eb']) box.querySelector(k).style.cssText = tmp.querySelector(k).style.cssText; box.querySelector('.big').textContent = cap(span0(a, b));
  const was = NAP(S.pnl.d), g = document.querySelector('#pnl .foot .go'); if (g) { const same = a === was[0] && b === was[1]; g.dataset.act = same ? 'pnlx' : 'napkeep'; g.querySelector('span').textContent = same ? 'Keep it' : 'Move it'; }
});
PANELS.wxhold = () => U.hd('The weather') + U.rows([WEB ? '' : optRow('wx', { h: 'Opens', p: '' }), '<div class="row"><div><h3>Degrees</h3></div><div style="flex:none;width:132px">' + U.seg([['F', '°F'], ['C', '°C']], S.prefs.unit === 'C' ? 'C' : 'F', 'unit', { key: 'u', label: 'Degrees' }) + '</div></div>', optRow('still')]) + '<div class="foot">' + U.btn('All of Look', 'optpg', { k: 'look' }, { c: 'full' }) + '</div>';
PANELS.homehold = () => U.hd('Leaving home') + U.rows([optRow('home', { h: 'Drives start in', p: '' }), optRow('gps', { h: 'Directions open in', p: '' }), optRow('leave', { p: esc(leadMin() + ' minutes before, on the lock screen') })]) + '<div class="foot">' + U.btn('All of your page', 'optpg', { k: 'you' }, { c: 'full' }) + '</div>';
PANELS.evhold = ({ id }) => { const r = find(id); if (!r) return ''; const sv = !!S.saved[r.id]; return U.hd(esc(r.title)) + U.rows([choice(sv ? 'Take its star off' : 'Star it', sv ? '' : 'It waits in Our week', 'holdsave', { id }, 'star'), WEB ? '' : (p => (p ? (offOk(p) ? choice('Not going', 'Off your calendar. Undo brings it back', 'rsvp', { p: p.id, v: 'no' }, 'calx') : '') : offOf(planIdOf('ev', r.id, r.day)) ? choice('Going after all', 'Back in your plans and your calendar', 'rsvp', { p: planIdOf('ev', r.id, r.day), v: 'yes' }, 'check') : choice('Plan it', esc(dayW(r.day) + (r.start >= 0 ? ' at ' + hmS(r.start) : '')), 'planhow', { k: 'ev', id, d: r.day }, 'calplus')))(S.plans[planIdOf('ev', r.id, r.day)]), WEB ? '' : choice('Not for us', 'It never comes up again', 'notforus', { id }, 'eyeoff')]); };   // 3.7: Not going and Going after all, the plan's own words
const dayW = d => (d === today() ? 'Today' : d === today() + 1 ? 'Tomorrow' : shortDay(d));
PANELS.plhold = ({ id, d }) => { const p = ideaById(id); if (!p) return ''; const sv = !!S.ideas[p.id], day = +(d ?? ideaDay()), sl = WEB || hardP(p) ? null : slotFor(p, day, day === today() ? clock() + 30 : -1); return U.hd(esc(p.n)) + U.rows([choice(sv ? 'Take its star off' : 'Star it', sv ? '' : 'It waits in Our week', 'holdsave', { p: id }, 'star'), sl ? choice('Plan it', esc(dayW(day) + ' at ' + hmS(sl[0])), 'planhow', { k: 'idea', id, d: day, a: sl[0], e: sl[1] }, 'calplus') : '', WEB ? '' : choice('Not for us', 'It never comes up again', 'notforus', { p: id }, 'eyeoff')]); };

const flashOpt = id => { const e = PANEL.querySelector('[data-opt="' + id + '"]'); if (!e) return; const r = e.getBoundingClientRect(); if (r.top < 120 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: 'center' }); const q = e.closest('.st, .opt') ?? e; q.classList.add('lit'); setTimeout(() => q.classList.remove('lit'), 1600); };
const OPT_ACTS = {
  optpg: b => { closePnl(); openPage(b.dataset.k); }, optgo: b => { const o = OPT.get(b.dataset.id); if (!o) return; if (S.info !== o.pg) openPage(o.pg); flashOpt(o.id); },
  optsw: b => { const o = OPT.get(b.dataset.id); if (!o) return; optSet(o.id, !o.get()); if (S.info === 'optfind') $('#ofres').innerHTML = foundIn(); if (S.pnl) paintPnl(); },
  needall: () => { S.needAll = true; paintSheet(); }, whatsnew: () => { S.newsOpen = null; openPage('news'); }, hidden: () => openPage('hidden'),
  newsgo: b => { const o = NEWS.find(n => n.v === b.dataset.v)?.L[+b.dataset.i]; if (o?.go) showMe(o, o.h, o.p); }, newsold: b => { S.newsOpen = S.newsOpen === b.dataset.v ? null : b.dataset.v; paintSheet(); },
  optfind: () => { S.ofq = ''; openPage('optfind'); setTimeout(() => { $('#ofq')?.focus(); try { A?.showKeys?.(); } catch { } }, 120); }, ofclear: () => { S.ofq = ''; const e = $('#ofq'); if (e) { e.value = ''; e.focus(); } $('#ofx').hidden = true; $('#ofres').innerHTML = foundIn(); }, ofsay: b => { S.ofq = b.dataset.t; const e = $('#ofq'); if (e) e.value = S.ofq; $('#ofx').hidden = false; $('#ofres').innerHTML = foundIn(); },
  careday: b => { const w = +b.dataset.w, k = kidHas(), d = new Set(k.care?.days ?? []); d.has(w) ? d.delete(w) : d.add(w); careSet({ days: [...d].sort() }); optKept('care'); },
  kidname: () => openPnl('kidname'), kidkeep: () => { const k = kidHas(), n = ($('#kname')?.value ?? '').trim().slice(0, 24), m = $('#kmon')?.value ?? '', y = $('#kyear')?.value ?? ''; k.name = n; k.born = m ? y + '-' + m : ''; closePnl(); optKept('kidname'); toast('Saved on this phone, locked'); },
  agesp: () => openPnl('ages'), agesauto: () => { delete S.prefs.ages; optKept('ages'); paintPnl(); }, activep: () => openPnl('active'), activeset: b => { const v = +b.dataset.v; if (v) S.prefs.active = v; else delete S.prefs.active; closePnl(); optKept('active'); },
  winp: () => openPnl('win'), winauto: () => { delete S.prefs.win; optKept('win'); paintPnl(); }, herfavp: () => { openPnl('herfav'); setTimeout(() => $('#hfav')?.focus(), 200); }, hfavset: () => { S.prefs.herfav = ($('#hfav')?.value ?? '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 12); closePnl(); optKept('herfav'); },
  shiftsee: () => openPage('shiftsee'), shiftfind2: () => { S.shpick = true; openPage('shifts'); }, shiftoff2: () => { S.prefs.shift = ''; optKept('shift'); back(); readCalendar().then(() => { fresh(); paint(); toast('Work days are no longer marked'); }); },
  leadset: b => { const m = +b.dataset.m; if (m === 15) delete S.prefs.lead; else S.prefs.lead = m; optKept('leave'); }, quietp: () => openPnl('quiet'), quietauto: () => { delete S.prefs.quiet; optKept('quiet'); paintPnl(); },
  pauseset: b => { const v = b.dataset.v, t = today(), q1 = quietOf()[1]; if (v === '0') delete S.prefs.pause; else S.prefs.pause = v === '-1' ? -1 : v === 'day' ? D.msOf(t + 1, Math.min(q1, 720)) - 60000 : D.msOf(wkKey(t) + 7, Math.min(q1, 720)) - 60000; optKept('pause'); toast(v === '0' ? 'They’re back on' : pauseSay()); },
  chanopen: b => { try { A?.channelOpen?.(b.dataset.k === 'leave' ? 'leave' : 'plans'); } catch { } },
  farp: () => openPnl('far'), farset: b => { const v = +b.dataset.v; if (v) S.prefs.far = v; else delete S.prefs.far; closePnl(); optKept('far'); }, unhide: b => unhide(b.dataset.k),
  notforus: b => { const r = b.dataset.id ? find(b.dataset.id) : null, p = b.dataset.p ? ideaById(b.dataset.p) : null; if (r) { const was = S.open === r.id; hideIt(D.seriesOf(r), r.title, r.title); if (was) back(); else paint(); } else if (p) { const was = S.idea === p.id; hideIt('i|' + p.id, p.n, p.n); if (was) back(); else paint(); } },
  holdsave: b => { closePnl(); if (b.dataset.p) ACTS.isave({ dataset: { id: b.dataset.p } }); else ACTS.save({ dataset: { id: b.dataset.id } }); },
  napone: b => { S.pnl.one = b.dataset.v === '1'; paintPnl(); }, napback: b => { closePnl(); napJust(+b.dataset.d, null); toast('Back to the usual nap'); },
  napkeep: b => { const d = +b.dataset.d, [x, y] = S.pnl.v, one = S.pnl.one, was = S.napon[d] ?? null, all = S.prefs.nap ?? null; closePnl(); if (one) { napJust(d, [x, y]); toast('Nap from ' + span0(x, y) + ', just ' + (d === today() ? 'today' : wdLong(d)), 'Undo', () => napJust(d, was)); } else { S.prefs.nap = [x, y]; delete S.napon[d]; store.set('napon', S.napon); optKept('nap'); toast('Nap from ' + span0(x, y) + ', every day', 'Undo', () => { if (all) S.prefs.nap = all; else delete S.prefs.nap; optKept(''); }); } },
};
