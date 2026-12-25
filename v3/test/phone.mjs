// Uses the app on an emulated phone with real touches through Android, and a look into the page (test build only).
// The phone has no internet here: the test build fetches a stand-in for the sites (test/mock.mjs) with made-up events.
// 3.0: rewritten for the new pages, step for step: everything 2.13.2's test checked is still here (same steps, same functions), in the
// new places. ONLY=words runs just the steps it names (test/lib.mjs).
import { FAKE, OUT, PKG, MAIN, BASE, LAB, N, adb, sh, wait, is, yes, skip, shot, screen, js, attach, bye, until, text, count, has, body, at, tap, key, top, start, ensure, back, home, tab, clean, step, ui, findAll, find, tapWords, ask, loaded, seen, prefs, model, lab } from './lib.mjs';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import zlib from 'node:zlib';
const seenSrc = async () => (await seen()).filter(x => x.startsWith('bluegrass-studio.test/calendar.ics')).length;   // 2.6: his own source, asked for
const openSettings = async () => { await tab('today', 700); await tap('.top [data-act=info]', .5, .5, 800); if (!(await until('FE.S.info === true', 2500))) { console.log('note: the first tap on Settings opened nothing'); await tap('.top [data-act=info]', .5, .5, 1000); } };
const cal0 = () => (sh('content query --uri content://com.android.calendar/calendars --projection _id:account_name').match(/_id=(\d+), account_name=test/) ?? [])[1];
const event = async (title, a, b) => { if (FAKE) { (await import(process.env.FAKE)).P.calPut({ title, begin: a, end: b }); return true; } sh(`content insert --uri content://com.android.calendar/events --bind calendar_id:i:${cal0()} --bind title:s:${title.replace(/ /g, '\\ ')} --bind dtstart:l:${a} --bind dtend:l:${b} --bind eventTimezone:s:America/New_York`); return sh('content query --uri content://com.android.calendar/events --projection title').includes(title); };
const wday = async (d, ms = 900) => { await js(`FE.ACTS.wday({ dataset: { d: '${d}' } })`); await wait(ms); };
const PERMS = ['android.permission.ACCESS_BACKGROUND_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.CAMERA', 'android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS', 'android.permission.POST_PROMOTED_NOTIFICATIONS', 'android.permission.READ_CALENDAR', 'android.permission.READ_SYNC_SETTINGS', 'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.WRITE_CALENDAR', 'com.android.alarm.permission.SET_ALARM'];

adb('install', '-r', 'app/build/outputs/apk/debug/app-debug.apk');
if (!FAKE) {
  const perms = sh(`dumpsys package ${PKG} | grep -A24 -i "requested permissions" | grep -o -E "[a-z.]*permission\\.[A-Z_]+" | sort -u || true`).split('\n').filter(Boolean);
  is('asks for the internet, the calendar (to read it, and to add the plans he commits to), the phone’s alarms, the camera for pairing, notifications for the morning brief and leaving (a Live Update on Android 16), and location to ask how an outing was once he has left (the network state, the alarms, seeing whether calendar sync is on, and 2.13: keeping the Gmail check after a restart, which Android grants with the app), nothing else', perms, PERMS);
  console.log(sh('dumpsys webviewupdate | grep -i "current webview"'));
}

await step('first start', async () => {
  sh('logcat -c'); const o = await start(); console.log(o.match(/TotalTime: \d+/)?.[0]); await attach();
  yes('the events load from the stand-in sites', await loaded());
  // 1.15: the tips start by themselves on Home; the very first is the “?” at the top, and points at it (2.7.2)
  yes('the tips start on Home: ' + await text('#tour .tipw h2'), await until('!!document.querySelector("#tour .tipw")', 9000)); await shot('00-tips');
  const q0 = await js('(() => { const s = document.querySelector("#tour .tipr")?.getBoundingClientRect(), b = document.querySelector("#view .qb")?.getBoundingClientRect(); return !!s && !!b && s.left <= b.left && s.right >= b.right && s.top <= b.top && s.bottom >= b.bottom; })()');
  yes('2.7.2: the first tip is the “?” at the top, pointed at: ' + await text('#tour .tipw h2'), await text('#tour .tipw h2') === 'Tips for any page' && q0 === true);
  await tap('#tour [data-act=toff]', .5, .5, 900); yes('…and “Turn off tips” turns them off', await js('!document.querySelector("#tour") && FE.S.tips.on === false'));
  await shot('01-home', 1500);
  console.log('room', await js('FamilyAndroid.room()'), '| screen', await js('[innerWidth, innerHeight, devicePixelRatio].join(" x ")'), '| ' + await js('navigator.userAgent'));
  yes('knows the bar at the top', +(await js('FamilyAndroid.room()')).split(',')[0] > 10);
  is('version', await js('FamilyAndroid.version()'), '3.0');
  console.log('events', await js('FE.S.events.length'), '| library', await js('FE.S.events.filter(r => r.src === "L").length'), '| first', await js('JSON.stringify(FE.S.events[0])'));
  yes('the library keeps only events for children and families', await js('!FE.S.events.some(r => /Adult Book Talk/.test(r.title))') && await js('FE.S.events.some(r => /Library Baby Time/.test(r.title))'));
  yes('the forecast is in: ' + await text('.hh .wx'), await js('!!FE.S.wx && FE.S.wx.days.length === 16') && /\d°/.test(await text('.hh .wx') ?? ''));
  yes('2.1: the painted sky is on Home, at full size', await until('(() => { const i = document.querySelector("#view .psky .sky-img"); return !!i && i.complete && i.naturalWidth === 1344; })()', 6000));
  yes('3.0: the day on the hill under it: ' + await js('[...document.querySelectorAll("#view .gr .gm")].map(e => e.textContent).join(" · ")'), await js('!!document.querySelector("#view .gr > svg") && document.querySelectorAll("#view .gr .gm").length >= 1'));
  yes('the week ahead, a day each with its best thing', await count('#view .st.dy') >= 5);
  yes('a day trip to another town is kept apart', await js('FE.S.events.some(r => r.town === "Georgetown")') && !/Holiday Festival/.test(await text('#view .deck') ?? ''));
  const hosts = [...new Set((await seen()).map(x => x.split('/')[0]).filter(h => h !== '_seen'))].sort();
  is('fetched only its own sites, through the stand-in', hosts.filter(h => h !== 'overpass-api.de'), ['api.open-meteo.com', 'en.wikipedia.org', 'lexfun4kids.com', 'lexpublib.libnet.info']);
}, true);

await step('only its own sites', async () => {
  const other = await ask('https://example.com/', 90001), plain = await ask('http://lexfun4kids.com/local-events/', 90002), own = await ask('https://lexfun4kids.com/local-events/', 90003);
  is('another site is refused', [other[0], /not one of/.test(other[1])], [0, true]);
  is('plain http is refused', [plain[0], /not one of/.test(plain[1])], [0, true]);
  is('its own site answers', own[0], 200);
});

// 3.0: the calendar is the setup's first step (and in Settings); Android asks, and what clashes moves out of the day into its own list
await step('the calendar', async () => {
  is('not asked yet', await js('FamilyAndroid.calendarState()'), 'ask');
  yes('Home offers the two minutes of setup', await has('#view [data-act=setup]'));
  // a made-up appointment tomorrow morning, in a calendar on the phone itself
  let made = false;
  try {
    sh(`content insert --uri "content://com.android.calendar/calendars?caller_is_syncadapter=true&account_name=test&account_type=LOCAL" --bind account_name:s:test --bind account_type:s:LOCAL --bind name:s:Test --bind calendar_displayName:s:Test --bind calendar_color:i:-16776961 --bind calendar_access_level:i:700 --bind ownerAccount:s:test --bind visible:i:1 --bind sync_events:i:1`);
    const [a, b] = await js('[D.msOf(D.dayOf(Date.now()) + 1, 570), D.msOf(D.dayOf(Date.now()) + 1, 810)]'); made = await event('Test appointment', a, b);
  } catch (e) { console.log('(could not add a calendar entry from the shell: ' + String(e.message).split('\n')[0] + ')'); }
  yes('a made-up calendar entry on the phone (the clash checks need it)', made);
  await tap('#view [data-act=setup]', .5, .5, 1200); yes('the setup’s first step is the calendar: ' + await text('#panel h1'), await has('#panel [data-act=askcal]')); await shot('02-setup-calendar');
  await tap('#panel [data-act=askcal]', .5, .5, 1500);
  if (!FAKE) {   // (2.12.3's first run: the emulator took the tap as a long press, so no question came; once more if Android hasn't asked)
    if (!find(ui(), /^(Allow|ALLOW)$/)) { await js('getSelection()?.removeAllRanges()'); await tap('#panel [data-act=askcal]', .5, .5, 1500); }
    await shot('02b-calendar-question'); await tapWords(/^(Allow|ALLOW)$/, 2500);
  }
  is('Android said yes', await js('FamilyAndroid.calendarState()'), 'granted');
  is('…to read it, and to add the plans he commits to (1.16)', await js('FamilyAndroid.calWrite()'), 'granted');
  yes('the calendar is read', await until('!!FE.S.cal', 10000));
  console.log('calendar entries read: ' + await js('FE.S.cal && FE.S.cal.n') + ' | the setup now: ' + await text('#panel h1'));
  await tab('today'); const d1 = await js('D.dayOf(Date.now()) + 1');
  await tap(`#view [data-act=wday][data-d="${d1}"]`, .5, .5, 1200); is('a tap on tomorrow opens the day', await js('FE.S.sel'), d1); await shot('03-tomorrow');
  // 2.7.1: the clouds keep their own place and size, not the rain's; 2.8: two layers, a far thin one and a nearer one
  const cl = await js('[...document.querySelectorAll(".psky .drift")].map(d => { const s = getComputedStyle(d); return [d.className, s.top, s.backgroundSize, s.backgroundRepeat].join(" | "); }).join(" / ") || "no clouds"');
  yes('2.7.1: tomorrow’s clouds keep their own place and size, not the rain’s: ' + cl, /^drift far [\w ]*\| [1-9][\d.]*px \| 437px 92px \|[^/]*\/ drift near [\w ]*\| [1-9][\d.]*px \| 607px 128px \|/.test(cl));
  if (made) {
    const w = await text('[data-act=hlist][data-k=clash]'); yes('tomorrow, the appointment moves events into their own list: ' + w, /\d/.test(w ?? ''));
    await tap('[data-act=hlist][data-k=clash]', .5, .5, 1100); await shot('04-clashes');
    yes('a clash names the appointment', /Test appointment/.test(await body())); await back();
  }
  await back(); is('Back goes to today', await js('FE.S.sel'), null);
});

// 3.0: her shifts are the setup's second step (Settings and Our week can find them too); her day shows the two of you first, the whole
// family a tap away, and what her shift rules out is a list of its own
await step('her work days', async () => {
  // two made-up shifts, in three and four days, 7 AM to 4 PM, named the way his calendar names hers
  const t = await js('D.dayOf(Date.now())'), d3 = t + 3, d4 = t + 4;
  for (const d of [d3, d4]) { const [a, b] = await js(`[D.msOf(${d}, 420), D.msOf(${d}, 960)]`); await event('Test work - Rounder', a, b); }
  await tab('today', 500); await js('FE.readCalendar().then(() => FE.paint())'); await wait(1200);
  is('the app finds what may be her shifts', await js('FE.S.cal && FE.S.cal.guess && [FE.S.cal.guess.key, FE.S.cal.guess.n]'), ['Test work', 2]);
  await tap('#view [data-act=setup]', .5, .5, 1000); if (await has('#panel [data-act=askcal]') || !(await has('#panel [data-act=shiftyes]'))) await tap('#panel [data-act=sunext]', .5, .5, 1000);
  yes('…and asks, in the setup’s second step: ' + await text('#panel h1'), /shifts\?$/.test(await text('#panel h1') ?? '') && /7 AM to 4 PM/.test(await body())); await shot('04b-her-shifts-question');
  await tap('#panel [data-act=shiftyes]', .5, .5, 1500);
  is('marked, in the phone’s settings only', await js('FE.S.prefs.shift'), 'Test work');
  is('two work days', await js('Object.keys(FE.S.cal.work).map(Number).sort()'), [d3, d4]);
  await tab('today'); is('the week marks them', await js('[...document.querySelectorAll("#view .st.dy.work [data-act=wday]")].map(e => +e.dataset.d)'), [d3, d4]);
  const fits = d => js(`FE.S.events.filter(r => r.day === ${d} && !r.deal).map(r => r.title + ': ' + D.fitOf(r, FE.S.cal).s)`);
  const four = await fits(d4); console.log('in four days:', four);
  yes('the LEGO club at 4 PM is iffy', four.some(x => /^LEGO Build Club: iffy$/.test(x)));
  yes('the morning baby time is out', four.some(x => /^Library Baby Time: out$/.test(x)));
  yes('the evening lights are out (bedtime)', await js(`FE.S.events.some(r => r.day === ${d4} && /Winter Lights/.test(r.title) && D.fitOf(r, FE.S.cal).why === 'bed')`));
  yes('in three days, nothing is a plain open', (await fits(d3)).every(x => /: (out|iffy|clash)$/.test(x)));
  await tap(`#view [data-act=wday][data-d="${d4}"]`, .5, .5, 1200);
  const kid = await body(); yes('her work day: her shift on the line, until 3, and the two of you first', /Test works/.test(kid) && /Test’s home Family time until 5:30 PM/.test(kid) && /Best for the two of you/.test(kid)); await shot('04c-her-work-day');
  await tap('#view [data-act=who]', .5, .5, 800); yes('who it’s for, a tap away: ' + await text('#pnl'), await has('#pnl [data-act=mode][data-m=family]'));
  await tap('#pnl [data-act=mode][data-m=family]', .5, .5, 1000); const fam = await body();
  yes('the whole family: the club she’s only just home for says so', /LEGO Build Club/.test(fam) && !/Library Baby Time 10/.test(fam.split('All ')[0].split('Your ')[1] ?? '')); await shot('04c2-the-whole-family');
  await tap('[data-act=hlist][data-k=out]', .5, .5, 1100); yes('the rest in a list of its own, with why: ' + await text('#panel h1'), /shift$/.test(await text('#panel h1') ?? '') && /Library Baby Time/.test(await body())); await shot('04d-not-for-the-family');
  await back(); await back(); is('Back goes to today', await js('FE.S.sel'), null);
});

// 3.0: an event is the answer in a sentence, then the visit on a line: when to leave, the place, the thing itself, home, the nap
await step('an event in full', async () => {
  await tab('today'); const id = await js(`FE.S.events.find(r => /^Test Storytime/.test(r.title) && r.day > FE.today() && D.fitOf(r, FE.S.cal).s === 'open')?.id`);
  await js(`document.querySelector('#view [data-act=open][data-id=${JSON.stringify(id)}]') || FE.ACTS.wday({ dataset: { d: String(FE.S.events.find(r => r.id === ${JSON.stringify(id)}).day) } })`); await wait(800);
  await tap(`#view [data-act=open][data-id=${JSON.stringify(id)}]`, .5, .4, 1500);
  yes('a tap opens it', await js(`FE.S.open === ${JSON.stringify(id)} && !document.getElementById("sheet").hidden`)); await shot('05-event', 800);
  await until('!document.querySelector(".skel, .e-wait")', 8000); await wait(500);
  const say = await text('#panel .say'); yes('3.0: the answer first, in a sentence: ' + say, /at \d{1,2}(:\d\d)? (AM|PM)\./.test(say ?? '') && await js('["#panel h1 + .say b", "#panel .say b"].some(q => document.querySelector(q))'));
  yes('…tickets (or that there are none) and Directions right under it', await count('#panel .two > *') === 2 && await has('#panel .two [data-act=dir]'));
  const L = JSON.parse(await js('JSON.stringify([...document.querySelectorAll("#panel .th .st")].map(e => [e.querySelector(".t").innerText.replace(/\\s+/g, " "), e.querySelector("h3, h4")?.innerText ?? ""]))'));
  yes('…then the visit on one line, in order: ' + L.map(x => x.join(' ')).join(' · '), L.length >= 4 && /Leave home|and leave/.test(L.map(x => x[1]).join(' ')) && L.some(x => /Maple Street/.test(x[1])) && await has('#panel .st.on h4'));
  yes('…with who it’s for and how active, in words: ' + await text('#panel .st.on'), /low activity/.test(await text('#panel .st.on') ?? ''));
  yes('…and one gold button at the bottom, with its arrow', await count('#panel .bar .btn.go') >= 1 && await has('#panel .bar [data-act=planhow]') && await has('#panel .bar [data-act=sendopen]'));
  await tap('#panel [data-act=crowdp]', .5, .5, 900); yes('a tap on the crowd opens its why: ' + await text('#pnl h2'), await js('!!FE.S.pnl') && /guess/i.test(await text('#pnl') ?? '')); await shot('05b-event-crowd', 300);
  await js('FE.paint()'); await wait(400); yes('…and it stays open after a repaint', await js('!!FE.S.pnl')); await back(); yes('Back closes it, not the page', await js(`!FE.S.pnl && FE.S.open === ${JSON.stringify(id)}`));
  await tap('#panel [data-act=wxp]', .5, .5, 900); yes('…the weather hour by hour too: ' + await text('#pnl h2'), await js('!!FE.S.pnl')); await back();
  await tap('#panel [data-act=wherep]', .5, .5, 900); yes('…and the place: ' + await text('#pnl h2'), /Maple Street/.test(await text('#pnl') ?? '')); await back();
  await js('document.getElementById("panel").scrollTop = 900'); await shot('06-event-lower', 600);
  await back(); yes('Back closes it', await js('document.getElementById("sheet").hidden')); await tab('today', 400);
});

await step('save one', async () => {
  const id = await js(`FE.S.events.find(r => /^Test Storytime/.test(r.title) && r.day > FE.today())?.id`), I = JSON.stringify(id);
  await js(`FE.openSheet(${I})`); await wait(900); await tap('#panel [data-act=save]', .5, .5, 900); yes('saved: ' + id, await js(`!!FE.S.saved[${I}]`)); await back();
  // 2.0: tabs that never move; 2.11: five, with Plans beside Our week. 3.0: Saved is a page from Our week
  is('five tabs', await js('[...document.querySelectorAll("#tabs .tab")].map(t => t.getAttribute("aria-label").split(",")[0])'), ['Now', 'Find', 'Our week', 'Plans', 'Ideas']);
  await tap('#tabs [data-tab=plan]', .5, .5, 1000); is('Our week', await js('location.hash'), '#plan'); await shot('07-our-week');
  await tap('#view [data-act=saved]', .5, .5, 1000); yes('it is there, under Saved: ' + (await body()).slice(0, 120), await has(`#panel [data-act=open][data-id=${I}]`)); await shot('07b-saved');
  await back(); await back(); is('Back goes to Now', await js('location.hash'), '#today');
});

// 3.0: Find is a sentence (Anything · this week · for all of you), three ways to change it, and four ways to sort
await step('explore', async () => {
  await tap('#tabs [data-tab=explore]', .5, .5, 1200); is('the Find tab', await js('location.hash'), '#explore'); await shot('08-find');
  yes('it says what it’s showing: ' + await text('#fsay') + ' · ' + await text('#fcount'), /this week/.test(await text('#fsay') ?? '') && /\w+ things?/.test(await text('#fcount') ?? ''));
  await tap('#fsay [data-act=fwhen]', .5, .5, 800); await tap('#pnl [data-act=when][data-w=all]', .5, .5, 800); await js('FE.S.pnl && FE.back()'); await wait(400); const every = await js('exploreList().length');
  await tap('#fsay [data-act=fwho]', .5, .5, 800); await tap('#pnl [data-act=flag][data-k=free]', .5, .5, 700); await shot('08b-find-filters'); await js('FE.S.pnl && FE.back()'); await wait(500);
  const free = await js('exploreList().length'); console.log('any day', every, '| free', free); yes('Free narrows the list, and the sentence says so: ' + await text('#fsay'), free > 0 && free < every && /free/.test(await text('#fsay') ?? ''));
  await js('FE.ACTS.fclear?.({ dataset: {} })'); await wait(500);
  for (const [k, w] of [['day', 'Day'], ['near', 'Near'], ['kind', 'Kind'], ['best', 'Best']]) { await tap(`#fseg [data-act=fsort][data-k=${k}]`, .5, .5, 900); yes('sorted by ' + w, await js(`FE.S.fsort === '${k}'`) && await count(k === 'kind' ? '#results [data-act=findlike], #results [data-act=fkind], #results button' : '#results [data-act=open]') > 0); if (k !== 'best') await shot('08c-find-' + k); }
  const names = () => js('[...new Set([...document.querySelectorAll("#results [data-act=open]")].map(e => find(e.dataset.id)?.title).filter(Boolean))]');
  await js('scrollTo(0, 0)'); await tap('#q', .5, .5, 900); sh('input text puppet'); await wait(1400); await shot('09-search');
  const t = await names(); console.log('found', t); yes('the search finds the puppet show', t.length >= 1 && t.every(x => /puppet/i.test(x)));
  // 1.19: words in any order, and a slip of the keys
  const findAs = async words => { await tap('[data-act=clearq]', .5, .5, 500); await tap('#q', .5, .5, 700); sh('input text ' + words); await wait(1400); return names(); };
  const t2 = await findAs('show%spuppet'); yes('any order: “show puppet” finds it too (' + t2.length + ')', t.length >= 1 && t.every(x => t2.includes(x)));
  const t3 = await findAs('pupet'); yes('a slip of the keys: “pupet” finds it too (' + t3.length + ')', t.length >= 1 && t.every(x => t3.includes(x)));
  const t4 = await findAs('free%stomorrow'); yes('said in words, “free tomorrow”: ' + await text('#fsay'), /free/i.test(await text('#fsay') ?? '') && /tomorrow/.test(await text('#fsay') ?? '') && t4.length > 0);
  await key('BACK', 800); for (let i = 0; i < 3 && await js('location.hash') === '#explore'; i++) await back();
  is('Back goes to Now', await js('location.hash'), '#today');
});

// 2.3: Find over places, the season's pick, a link shared into the app from another app, and the map (tiles and pins from the stand-in)
await step('find: places, a shared link, the map', async () => {
  await tap('#tabs [data-tab=explore]', .5, .5, 1000);
  if (await js('FE.S.q')) await tap('[data-act=clearq]', .5, .5, 800);   // the last search is still in the box
  await tap('#q', .5, .5, 800); sh('input text museum'); await wait(1400);
  const pl = await js('[...document.querySelectorAll("#results [data-act=wplace]")].map(e => ideaById(e.dataset.id)?.n)'); yes('2.3: a search finds places too: ' + pl.join(', '), pl.length >= 1); await shot('25a-find-places');
  await tap('[data-act=clearq]', .5, .5, 600); await key('BACK', 800); if (await js('location.hash') !== '#explore') await tap('#tabs [data-tab=explore]', .5, .5, 1000);
  if (await js('!!seasonPack?.() || (typeof PACKS !== "undefined" && packsNow?.().length > 0)').catch(() => false)) console.log('a seasonal pick is on');
  await tap('#fsay [data-act=fwhat]', .5, .5, 900); const packs = await count('#pnl [data-act=pack]');
  if (packs) { await tap('#pnl [data-act=pack]', .5, .5, 900); yes('2.3: the season’s pick narrows Find: ' + await text('#fsay'), await js('FE.S.pack != null')); await js('FE.S.pnl && FE.back(); FE.ACTS.fclear?.({ dataset: {} }); FE.S.pack = null; FE.paint()'); await wait(500); } else { console.log('no seasonal pick this month'); await back(); }
  sh(`am start -n ${MAIN} -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Look at this: https://lexfun4kids.com/events/the-nutcracker-jr/'`);
  yes('2.3: a link shared to the app opens Add from a link, read from the page', await until('FE.S.info === "link" && FE.S.lk?.state === "read"', 25000) && await js('document.querySelector("#lk-title")?.value') === 'The Nutcracker Jr.');
  await shot('25b-link'); await tap('#panel [data-act=lkadd]', .5, .5, 1800);
  yes('Add it: the new event’s page: ' + await text('#panel h1'), await js('!!FE.S.open && FE.S.open.startsWith("U:")') && /Nutcracker/.test(await text('#panel h1') ?? ''));
  await back(); yes('…and Back to Find', await js('document.getElementById("sheet").hidden && location.hash === "#explore"'));
  // 2.13: Add from a link from Find: the box first, nothing read until Read it; the reasons a page won't open, in words; and a Google Maps
  // route's link becomes a tour (the Christmas light tour "as an event", "the full gps route", "as a one click Google maps link")
  await js('scrollTo(0, 0)'); await tap('#view [data-act=lkpaste]', .5, .5, 1200);
  yes('2.13: Add from a link opens the box, and reads nothing yet', await js('FE.S.info === "link" && FE.S.lk?.state === "enter" && !!document.querySelector("#lk-url") && !!document.querySelector("#panel [data-act=lkgo]") && !document.querySelector("#lk-title")')); await shot('25d-link-enter');
  await tap('#lk-url', .5, .5, 700); sh(`input text 'https://lexfun4kids.com/events/the-nutcracker-jr/'`); await wait(900); await js('document.activeElement?.blur()'); await wait(700);   // the keyboard down: its button is under it
  await tap('#panel [data-act=lkgo]', .5, .5, 900);
  yes('…a link typed in, then Read it: read', await until('FE.S.lk?.state === "read"', 25000) && await js('document.querySelector("#lk-title")?.value') === 'The Nutcracker Jr.');
  const lkTry = async u => { await js('for (let i = 0; i < 6 && (FE.S.pnl || FE.S.info || FE.S.open); i++) FE.back(); FE.ACTS.lkpaste({ dataset: {} })'); await wait(800); await js(`document.querySelector('#lk-url').value = ${JSON.stringify(u)}`); await tap('#panel [data-act=lkgo]', .5, .5, 900); await until('FE.S.lk?.state === "failed" || FE.S.lk?.state === "read"', 30000); await wait(500); return JSON.parse(await js('JSON.stringify({ st: FE.S.lk.state, why: FE.S.lk.why, words: document.getElementById("panel").innerText.replace(/\\s+/g, " ") })')); };
  let lw = await lkTry('https://lexfun4kids.com/fe-test/wall');
  yes('…a link that lands on Facebook’s sign-in page says so, with a way to try again: ' + lw.words.slice(0, 200), lw.st === 'failed' && lw.why === 'login' && /Facebook/.test(lw.words) && /sign.?in/i.test(lw.words) && await has('#panel [data-act=lkgo], #panel [data-act=lkagain], #panel [data-act=lkpaste]')); await shot('25e-link-login');
  lw = await lkTry('https://lexfun4kids.com/fe-test/gone');
  yes('…a refusal gives the site’s answer: ' + lw.words.slice(0, 200), lw.st === 'failed' && lw.why === 'http' && /lexfun4kids\.com/.test(lw.words) && /403/.test(lw.words));
  lw = await lkTry('https://lexfun4kids.com/fe-test/route');
  const rt = JSON.parse(await js('JSON.stringify({ st: FE.S.lk.state, loop: FE.S.lk.got?.loop, names: (FE.S.lk.got?.stops ?? []).map(s => s.n), ll: (FE.S.lk.got?.stops ?? []).map(s => s.ll) })'));
  is('…a Google Maps route’s short link: its stops in order, with their spots, ending where it starts', [rt.st, rt.loop, rt.names, rt.ll[1]], ['read', true, ['Example Cocoa & Cream (Main)', '100 Example Way', 'Example Park on the Branch', '200 Sample Rd'], [38.02, -84.49]]); await shot('25f-link-route');
  await js(`(() => { document.querySelector('#lk-stop-1').value = 'The fire station'; document.querySelector('#lk-title').value = 'Light tour'; document.querySelector('#lk-date').value = D.isoOf(D.dayOf(Date.now()) + 2); })()`);
  await tap('#panel [data-act=lkadd]', .5, .5, 1800);
  const tv = JSON.parse(await js('JSON.stringify((() => { const r = find(FE.S.open); return { title: r?.title, s1: r?.stops?.[1]?.n, n: r?.stops?.length, loop: r?.loop, stops: document.querySelectorAll("#panel .th .st").length, main: document.querySelector("#panel [data-act=tourmaps]")?.textContent ?? "", maps: r ? tourMaps(r) : "" }; })())'));
  yes('…added as a tour: the route on its page, the renamed stop kept, and the whole route in one tap is the route’s own link: ' + JSON.stringify(tv), tv.title === 'Light tour' && tv.n === 4 && tv.s1 === 'The fire station' && tv.loop === true && tv.stops >= 5 && !!tv.main && tv.maps === 'https://lexfun4kids.com/fe-test/route'); await shot('25g-tour-page');
  const tourId = await js('FE.S.open'), T = JSON.stringify(tourId);
  await tap('#panel [data-act=tourgo]', .5, .5, 3000); console.log('the first stop’s directions open: ' + top()); await home();
  await js(`(() => { if (FE.S.open !== ${T}) { for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); openSheet(${T}); } })()`); await wait(1200);
  const tp = JSON.parse(await js(`JSON.stringify({ at: TOUR[${T}], next: [...document.querySelectorAll("#panel [data-act=tourgo]")].map(e => e.innerText).join(" ") + " " + (document.querySelector("#panel .st .dot, #panel .st.now")?.closest(".st")?.innerText ?? "") })`)); yes('…stop by stop: after the first, the renamed second is next: ' + JSON.stringify(tp), tp.at === 1 && /The fire station/.test(tp.next));
  await js(`(() => { delete FE.S.mine[${T}]; delete TOUR[${T}]; store.set('tour', TOUR); saveMine(); addMine(); })()`);   // the test's tour goes again
  await tab('explore', 700); await tap('#fseg [data-act=fsort][data-k=near]', .5, .5, 1000); await tap('#view [data-act=fmap]', .5, .5, 1500);
  yes('2.3: the map shows its pictures', await until('document.querySelectorAll(".leaflet-tile-loaded").length > 0', 25000));
  yes('…and pins, as the Geocoder answers', await until('document.querySelectorAll("#fmap .fmp").length > 0', 40000)); await wait(2500); await shot('25c-map');
  const heads = await (await fetch(BASE + '/_tiles')).json();
  if (!FAKE) { yes('2.3: the tiles are asked for by the app’s own name, with no Referer (' + heads.length + ': ' + (heads[0]?.ua ?? '') + ')', heads.length > 0 && heads.every(h => /^LexFamilyEvents\/[\d.]+ \(Android app; \+https:\/\/github\.com\/Misjif\/misjif\.github\.io\)$/.test(h.ua) && !h.ref)); yes('…kept on the phone', /\.png/.test(sh(`run-as ${PKG} find cache/tiles -name '*.png' | head -3 || true`))); }
  await tap('#fmap .fmp', .5, .5, 1400); const card = await text('.fmcard, #fmcard'); yes('a pin’s card: ' + card, !!card && await has('.fmcard [data-act=open], #fmcard [data-act=open]')); await shot('25d-map-card');
  await tap('.fmcard [data-act=open], #fmcard [data-act=open]', .5, .3, 1500); yes('…its event opens', await js('!!FE.S.open'));
  await back(); yes('Back: the map again', await js('!!document.querySelector("#fmap .leaflet-container, #fmap.leaflet-container, .leaflet-container") && FE.S.fmap === true')); await back(); if (await js('FE.S.fmap')) await back(); yes('Back again: the list', await js('!FE.S.fmap && !!document.querySelector("#fseg")'));
  await js('FE.ACTS.fsort({ dataset: { k: "best" } })'); await tap('#tabs [data-tab=today]', .5, .5, 1000);
});

// 3.0: Ideas is a line from home, nearest and best first; a place's page is the same answer and line as an event's
await step('ideas: places to go any day', async () => {
  await tap('#tabs [data-tab=ideas]', .5, .5, 1500); is('the Ideas tab', await js('location.hash'), '#ideas'); await shot('08d-ideas');
  yes('it says what it’s showing: ' + await text('#view .isay'), /open/.test(await text('#view .isay') ?? '') && await count('#view [data-act=idea], #view [data-act=wplace]') >= 1);
  for (const k of ['near', 'quiet', 'late', 'kind']) { await tap(`#view [data-act=isort][data-k=${k}]`, .5, .5, 800); yes('sorted: ' + k, await js(`FE.S.isort === '${k}'`)); }
  const L = await js('[...document.querySelectorAll("#view [data-act=ikind]")].map(e => e.innerText.replace(/\\s+/g, " "))'); await shot('08e-ideas-by-kind');
  yes('every kind of place, all 39 of them: ' + L.join(' | '), L.length >= 7 && /39 places/.test(await body()));
  await tap('#view [data-act=ikind][data-k=library]', .5, .5, 1000); is('Libraries: the six branches', await js('IDS.LIST.filter(p => p.c === "library").length'), 6);
  await js('FE.S.ishut = true; FE.S.imore = true; FE.paint()'); await wait(600); is('…each on the line', await js('new Set([...document.querySelectorAll("#view [data-act=idea], #view [data-act=wplace]")].map(e => e.dataset.id)).size'), 6);
  const id = await js('document.querySelector("#view .th [data-act=idea], #view .th [data-act=wplace], #view [data-act=idea], #view [data-act=wplace]").dataset.id'), I = JSON.stringify(id), name = await js(`ideaById(${I}).n`);
  await tap(`#view [data-act=idea][data-id=${I}], #view [data-act=wplace][data-id=${I}]`, .4, .5, 1400); yes('a place in full: ' + await text('#panel h1'), await js(`FE.S.idea === ${I}`) && await text('#panel h1') === name);
  yes('its hours, and the answer: ' + await text('#panel .say'), /open|closed|closing|check/i.test(await text('#panel .say') ?? ''));
  yes('directions to it, beside its price (2.9: as on an event)', await has('#panel .two [data-act=idir]') && await count('#panel .two > *') === 2); await shot('08c-idea');
  await tap('#panel [data-act=isave]', .5, .5, 900); yes('saved', await js(`!!FE.S.ideas[${I}]`)); await back(); yes('Back closes it', await js('document.getElementById("sheet").hidden'));
  await js('FE.S.icat = "all"; FE.S.isort = "best"; FE.S.ishut = FE.S.imore = false; FE.paint()'); await tap('#tabs [data-tab=plan]', .5, .5, 1000); await tap('#view [data-act=saved]', .5, .5, 1000);
  yes('the place is in Saved', await has(`#panel [data-act=idea][data-id=${I}], #panel [data-act=wplace][data-id=${I}]`)); await js(`FE.ACTS.isave({ dataset: { id: ${I} } })`); await wait(700); yes('and leaves it again', await js(`!FE.S.ideas[${I}]`));
  await back(); await back(); is('Back goes to the page before: Ideas', await js('location.hash'), '#ideas'); await back(); is('…then to Now', await js('location.hash'), '#today');
});

// 2.9: Entry opens the page to book (the organizer's own, when the listing gives it); back from it, "Did you get tickets?"
await step('entry and directions, on every page', async () => {
  yes('the library’s sign-up pages were read', await until('Object.keys(FE.S.reg).length >= 2', 30000));
  const open = async q => { await js(`(() => { for (let i = 0; i < 6 && (FE.S.pnl || FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); ${q} })()`); await wait(900); await until('!document.querySelector(".e-wait")', 8000); };   // an event's listing read first
  const pair = () => js('[...document.querySelectorAll("#panel .two > *")].map(e => e.tagName + " " + e.innerText.replace(/\\s+/g, " ").trim()).join(" | ")');
  const S1 = JSON.stringify(await js('FE.S.events.find(r => /^Santa Breakfast/.test(r.title))?.id'));
  await open(`FE.openSheet(${S1})`);
  yes('its page was read: the organizer’s own page', await until(`!!FE.S.about[D.seriesOf(FE.S.events.find(r => r.id === ${S1}))]?.tix`, 12000)); await js('FE.paint()'); await wait(500);
  let t = await pair(); yes('2.9: Tickets, left of Directions, with the price: ' + t, /^BUTTON Tickets \$15.* \| BUTTON Directions/.test(t)); await shot('31-entry-tickets');
  is('…opening the organizer’s own page, not the listing', await js('document.querySelector("#panel .two [data-act=entry]").dataset.u'), 'https://santa-tickets.test/breakfast');
  yes('…with why to book first on its line: ' + await text('#panel .st .dot') + ' ' + await js('document.querySelector("#panel .dot")?.closest(".st")?.innerText.replace(/\\s+/g, " ")'), /Book today.*sells? out/i.test(await js('document.querySelector("#panel .dot")?.closest(".st")?.innerText.replace(/\\s+/g, " ")') ?? ''));
  await tap('#panel .two [data-act=entry]', .5, .5, 3000); console.log('tickets open: ' + top()); await home(); if (FAKE) await js('FEnative.resume()');
  yes('back from the page: “Did you get tickets?”', await until('!!document.querySelector("[data-act=bkyes]")', 6000)); await shot('32-did-you-get-tickets');
  await tap('[data-act=bkyes]', .5, .5, 1300);
  yes('…yes marks it booked and plans it too', await js(`(() => { const r = FE.S.events.find(x => x.id === ${S1}); return FE.S.book[D.seriesOf(r)]?.s === "booked" && Object.values(FE.S.plans).some(p => p.ref === r.id && p.st?.booked); })()`));
  yes('…and the page says so: ' + await pair() + ' · ' + await text('#panel .say'), /Booked|tickets?/i.test(await pair()) && /You’re going/.test(await text('#panel .say') ?? ''));
  const undo = `(() => { const r = FE.S.events.find(x => x.id === ${S1}); delete FE.S.book[D.seriesOf(r)]; FE.S.bookTry = null; for (const [k, p] of Object.entries(FE.S.plans)) if (p.ref === r.id) FE.ACTS.unplan({ dataset: { p: k } }); FE.paint(); })()`;
  await js(undo); await wait(700);   // as it was, for the book-ahead step
  if (!(await js('!!FE.S.open'))) await open(`FE.openSheet(${S1})`); await tap('#panel .bar [data-act=plan]', .5, .5, 1300); await js('FE.S.pnl && FE.back()');
  yes('planned first: its next step is the tickets, with the button: ' + await js('document.querySelector("#panel .dot")?.closest(".st")?.innerText.replace(/\\s+/g, " ")'), /Get the tickets/.test(await js('document.querySelector("#panel .dot")?.closest(".st")?.innerText') ?? '') && await has('#panel .st [data-act=entry], #panel .two [data-act=entry]'));
  await js(undo); await wait(500);
  // a sign-up that opens later, and nothing to book: each says so in the same place (that one not a button)
  const lego = await js('(() => { const t = D.dayOf(Date.now()); return FE.S.events.find(r => /^LEGO/.test(r.title) && r.day === t + 4)?.id ?? null; })()');
  if (lego) { await open(`FE.openSheet(${JSON.stringify(lego)})`); const w = await body(); yes('a sign-up that opens later says when: ' + (w.match(/Now .{0,120}|9:00 .{0,60}/) ?? [w.slice(0, 200)])[0], /9:00 \w+ \d+ Sign.up opens|opens .{0,40}9 AM/i.test(w)); await shot('31b-sign-up-opens-later'); }
  await open(`FE.openSheet(FE.S.events.find(r => /^Test Storytime/.test(r.title) && r.day > FE.today()).id)`); t = await pair(); yes('nothing to book says so, in the same place, not a button: ' + t, /^(DIV|SPAN) Free, just show up \| BUTTON Directions/.test(t));
  // a place: the same row, the same answer first, Plan it and Invite at the bottom
  await open('FE.openIdea("lib-central")'); t = await pair(); yes('a place has the same row: ' + t, /^(DIV|SPAN) Free.* \| BUTTON Directions/.test(t));
  yes('…the same answer first, and the same bar: ' + await text('#panel .bar'), await has('#panel .say') && await has('#panel .bar [data-act=sendopen]') && await count('#panel .bar .btn.go') >= 1 && !(await has('#panel .bar [data-act=idir]'))); await shot('33-place-same-build');
  // the light drive: the dark, then when to leave, on the line
  await open(`FE.openSheet(FE.S.events.find(r => /^Winter Lights Drive/.test(r.title) && r.day === D.dayOf(Date.now()) + 2).id)`); const kt = await js('[...document.querySelectorAll("#panel .th .st")].map(l => l.innerText.replace(/\\s+/g, " ")).join(" · ")');
  yes('the light drive’s times on the line, with the dark: ' + kt.slice(0, 300), /Sunset/.test(kt) && /Leave home/.test(kt)); await shot('34-the-line'); await tab('today', 500);
});

// 3.0: Our week says how each day is; her work days' family time is dragged right there (this week's first one open, the rest a tap away)
await step('plan: her work days’ family time', async () => {
  await tap('#tabs [data-tab=plan]', .5, .5, 1000); is('Our week', await js('location.hash'), '#plan'); await shot('12b-plan');
  is('a row for each of her work days', await js('[...new Set([...document.querySelectorAll("#view .win[data-d], #view [data-act=whours][data-d]")].map(e => +e.dataset.d))].length'), 2);
  const d4 = await js('D.dayOf(Date.now()) + 4'), lego = `D.fitOf(FE.S.events.find(r => r.day === ${d4} && /LEGO Build Club/.test(r.title)), FE.S.cal).s`;
  if (!(await has(`#view .win[data-d="${d4}"] .rb2, #view .win[data-d="${d4}"]`))) { await tap(`#view [data-act=whours][data-d="${d4}"]`, .5, .5, 900); }
  // a real drag of the end handle, 5:30 PM toward 4:15 PM: the LEGO club (4 to 5 PM) no longer fits an hour, and turns red
  const box = `(document.querySelector('#pnl .win[data-d="${d4}"]') ?? document.querySelector('.win[data-d="${d4}"]'))`, before = await js(`FE.S.wins[${d4}] ?? null`);
  const [x1, x2, y] = await js(`(() => { const w = ${box}; w.scrollIntoView({ block: 'center' }); const hs = [...w.querySelectorAll('[data-h], .hd1, .hdl, i.h, b.h, span.h')].map(e => e.getBoundingClientRect()).filter(r => r.width).sort((a, b) => a.x - b.x), t = w.querySelector('.wtrk, .trk, .win-t') ?? w, r = t.getBoundingClientRect(), k = devicePixelRatio, per = r.width / 600, h = hs.length ? hs[hs.length - 1] : null, x = h ? h.x + h.width / 2 : r.x + (1050 - 600) * per; return [x, x - 75 * per, h ? h.y + h.height / 2 : r.y + r.height / 2].map(v => Math.round(v * k)); })()`);
  await wait(400); sh(`input swipe ${x1} ${y} ${x2} ${y} 700`); await wait(1400);
  const w = await js(`FE.S.wins[${d4}] ?? null`); yes('the handle moved: ' + JSON.stringify([before, w]), w && w[0] === 900 && w[1] < 1020);
  is('the LEGO club turns red', await js(lego), 'out'); await shot('12c-plan-moved');
  await js(`(document.querySelector('#pnl [data-act=wreset]') ?? document.querySelector('[data-act=wreset][data-d="${d4}"]') ?? document.querySelector('[data-act=wreset]')).click()`); await wait(800); is('Reset: iffy again', await js(lego), 'iffy');
  if (await js('!!FE.S.pnl')) await back(); await back(); is('Back goes to Now', await js('location.hash'), '#today');
});

await step('plan: book ahead', async () => {
  yes('the library’s sign-up pages were read', await until('Object.keys(FE.S.reg).length >= 2', 30000));
  await tap('#tabs [data-tab=plan]', .5, .5, 1000); await js('document.querySelector("#view [data-act=bookall]") || FE.S.bfold'); yes('Our week has the first few to book', await count('#view [data-act=bskip]') >= 1);
  if (await has('#view [data-act=bookall]')) await tap('#view [data-act=bookall]', .5, .5, 1000); else await js('FE.ACTS.bookall({ dataset: {} })'); await wait(700);
  const cards = () => js('[...document.querySelectorAll("#panel .th .st")].filter(e => e.querySelector("[data-act=bskip]")).map(e => (e.querySelector("h3")?.innerText ?? "") + " | " + e.querySelector(".t").innerText.replace(/\\s+/g, " ") + " | " + (e.querySelector("p")?.innerText ?? ""))');
  let c = await cards(); console.log('book ahead:', c);
  yes('the Santa breakfast: book today', c.some(x => /^Santa Breakfast \| (Today|Now|Tomorrow)/.test(x)));
  // 1.10: in sections by how urgent (when spots run out, not the date)
  const heads = () => js('[...document.querySelectorAll("#panel .hd h2")].map(h => h.innerText)'); let hs = await heads(); console.log('sections:', hs);
  yes('Book now comes first, with the Santa breakfast', hs[0] === 'Book now' && /^Santa Breakfast/.test(c[0] ?? '') || c.slice(0, 3).some(x => /^Santa/.test(x)));
  yes('the LEGO club, whose sign-up opens in 3 days, is in Book this week', hs.includes('Book this week') && c.some(x => /^LEGO/.test(x)));
  await tap('#panel [data-act=bsort][data-v=calm]', .5, .5, 700); hs = await heads(); yes('No rush first turns the sections around: ' + hs.join(', '), hs[0] !== 'Book now');
  await tap('#panel [data-act=bsort][data-v=date]', .5, .5, 700); yes('By date: one list, no sections', !(await heads()).some(h => /^Book (now|this week)/.test(h)) && (await cards()).length === c.length);
  await tap('#panel [data-act=bsort][data-v=urgent]', .5, .5, 700); await shot('12e-urgency');
  const u = await js('(() => { const t = D.dayOf(Date.now()), n = Date.now(), r = (x, text, hist) => D.urgencyOf({ src: "K", kind: 3, start: 600, end: 690, place: "Test Studio", free: false, cost: "$10", id: "K:x:" + x.day, ...x }, { text }, null, t, n, hist, 1)?.band;' +
    ' return [r({ title: "Open Art Studio", day: t, free: true, cost: "" }, "Please register so we have enough supplies."), r({ title: "Gingerbread House Workshop For Families", day: t + 25 }, "Tickets online.", { "t|gingerbread house workshop for families": { lead: 30, y: 2000 } })].join(); })()');
  is('a same-day drop-in is no rush; a series that sold out a month ahead last year is red', u, 'blue,red');
  yes('the LEGO club: its full date passed over for the one whose sign-up opens at 9 AM', c.some(x => /^LEGO Build Club \| \w+ 9 AM \|/.test(x) || /^LEGO Build Club.*opens/i.test(x)) && !c.some(x => /LEGO.*Full/.test(x)));
  yes('…with Remind me', await has('#panel [data-act=remind]')); await shot('12d-book-ahead');
  const santaK = await js('D.seriesOf(FE.S.events.find(r => /^Santa Breakfast/.test(r.title)))');   // 2.9: its own (paid light shows that sell passes online are on the list too)
  await tap('#panel [data-act=bskip][data-k=' + JSON.stringify(santaK) + ']', .5, .5, 900); yes('Skip takes it off the list', !(await cards()).some(x => /Santa/.test(x)));
  yes('…and there’s a way back: ' + await text('#toast'), /Skipped Undo/.test(await text('#toast') ?? '')); await tap('#toast [data-act=toastdo]', .5, .5, 900); yes('…that brings it back', (await cards()).some(x => /Santa/.test(x)));
  await js(`document.querySelector('#panel [data-act=booked][data-id=' + JSON.stringify(FE.S.events.find(r => /^Santa Breakfast/.test(r.title)).id) + ']').scrollIntoView({ block: 'center' })`); await tap('#panel [data-act=booked][data-id=' + JSON.stringify(await js('FE.S.events.find(r => /^Santa Breakfast/.test(r.title)).id')) + ']', .5, .5, 2500); console.log('Booked opens: ' + top()); await home();
  yes('Booked marks it, and plans it', await js('Object.values(FE.S.book).filter(b => b.s === "booked").length === 1 && Object.values(FE.S.plans).some(p => /Santa/.test(p.title) && p.st?.booked)'));
  await tab('today', 500); is('back on Now', await js('location.hash'), '#today');
});

await step('a little one, and how active', async () => {
  const d1 = await js('D.dayOf(Date.now()) + 1'); await tab('today', 500); await wday(d1, 1000);
  const big = await text('#view [data-act=hlist][data-k=big]'); yes('the hike and the program for ages 6 to 11 wait in a list of their own: ' + big, /older/.test(big ?? '') && +(big.match(/\d+/) ?? [0])[0] >= 2);
    await tap('#view [data-act=hlist][data-k=big]', .5, .5, 1000); yes('the hike is there, and says why', /Saturday Nature Hike/.test(await body())); await shot('06a-when-hes-older');
  const hid = await js(`FE.S.events.find(r => /Saturday Nature Hike/.test(r.title) && r.day === ${d1}).id`); await tap(`#panel [data-act=open][data-id=${JSON.stringify(hid)}]`, .5, .4, 1300);
  const w = await body(); yes('its page: too much for a little one, high activity, and why: ' + await text('#panel .say'), /(Too much|Not yet) for/.test(w) && /high activity/i.test(w) && /trail hike/i.test(w)); await shot('06b-how-active', 600);
  await back(); await back();
  await wday(d1 + 1, 1000); const l2 = await js('[...document.querySelectorAll("#view .th .st")].filter(e => e.querySelector("[data-act=open]")).map(e => e.innerText.replace(/\\s+/g, " "))'); yes('a day’s events say how active they are: ' + l2.join(' | '), l2.length > 0 && l2.filter(x => /(low|medium|high) activity/i.test(x)).length >= Math.min(2, l2.length));
  await tap('#tabs [data-tab=today]', .5, .5, 900); is('3.0: from another day’s page, Now goes back to today', await js('FE.S.sel'), null);
});

// 3.0: the little one's own page (Settings, and Who's going?): name, birth month, nap, bedtime, daycare
await step('you and your son', async () => {
  const d4 = await js('D.dayOf(Date.now()) + 4'); await tab('today', 500); await wday(d4, 1000); if (!/You two/.test(await text('#view [data-act=who]') ?? '')) await js(`FE.ACTS.mode({ dataset: { m: 'kid', d: '${d4}' } })`);
  await tap('#view [data-act=who]', .5, .5, 900); await tap('#pnl [data-act=kidopen]', .5, .5, 1200); yes('his details have a page', await js('FE.S.info === "kid" && !!document.getElementById("kname")')); await shot('12e0-his-details');
  const born = await js('(() => { const P = D.partsOf(D.dayOf(Date.now()) - 365); return [String(P.month).padStart(2, "0"), String(P.year)]; })()');
  await js(`(() => { document.getElementById('kname').value = 'Test'; document.getElementById('kmon').value = '${born[0]}'; document.getElementById('kyear').value = '${born[1]}'; })()`);
  await tap('#panel [data-act=kidsave]', .5, .5, 1200); is('kept on the phone', await js('FE.S.prefs.kid && [FE.S.prefs.kid.name, FE.S.prefs.kid.born]'), ['Test', born[1] + '-' + born[0]]);
  await tab('today', 400); await wday(d4, 1000); const w = await body();
  yes('baby and toddler things that day', /Library Baby Time/.test(w) && /Test Storytime/.test(w) && !/LEGO Build Club/.test(w.split('All ')[0]));
  yes('the evening lights wait under Too close to bedtime: ' + await text('#view [data-act=hlist][data-k=bed]'), await has('#view [data-act=hlist][data-k=bed]'));
  yes('his name is on it: ' + await text('#view [data-act=who]') + ' · ' + w.match(/Best for .{0,30}/)?.[0], /Test/.test(await text('#view [data-act=who]') + w.slice(0, 400))); await shot('12e-you-two');
  await tap('#view [data-act=who]', .5, .5, 800); await tap('#pnl [data-act=mode][data-m=family]', .5, .5, 900); yes('Family shows the whole day again', /LEGO Build Club/.test(await body()));
  await back(); is('Back goes to today', await js('FE.S.sel'), null);
});

// 2.4: the child's details are sealed on the phone, in the folder Android never backs up; none sit in the page's storage, and they're back after a restart
await step('his details, sealed', async () => {
  if (FAKE) return skip('his details, sealed: only on Android');
  const sealed = sh(`run-as ${PKG} ls no_backup || true`), plain = sh(`run-as ${PKG} sh -c 'grep -c Test no_backup/child.sealed; true'`).trim();
  yes('2.4: his details are sealed in the folder Android never backs up (' + sealed.trim() + '; the name readable in it: ' + plain + ')', /child\.sealed/.test(sealed) && plain === '0');
  const kept = await js('(() => { const p = localStorage.getItem("fe1.prefs") ?? ""; return { kid: "kid" in JSON.parse(p || "{}"), name: /"name":"Test"|"born":/.test(p), keys: Object.keys(JSON.parse(p || "{}")).join(" ") }; })()');
  yes('…none of them in the page’s own storage (' + kept.keys + ')', !kept.kid && !kept.name);
  sh(`am force-stop ${PKG}`); await start(); await attach(); await until('!!window.FE && !!FE.S && !FE.S.loading', 30000);
  is('…and the app has them again after a restart', await js('FE.S.prefs.kid && FE.S.prefs.kid.name'), 'Test');
});

// 2.4: Settings, The widget: the phone's own apps to pick from, a pick that sticks, and back to the usual; What the app knows; the app icon's shortcuts
await step('the widget page, shortcuts, what the app knows', async () => {
  if (!FAKE) {
    const apps = JSON.parse(await js('FamilyAndroid.apps("clock")'));
    yes('2.4: the clock’s choices list the phone’s apps, a clock first if there is one (' + apps.slice(0, 3).map(a => a.n + (a.fit ? '*' : '')).join(', ') + ')', apps.length > 3 && apps.some(a => a.p === 'com.android.settings') && (!apps.some(a => a.fit) || apps[0].fit));
    is('a pick sticks: the time opens Settings', await js('FamilyAndroid.widgetTap("clock", "com.android.settings") && JSON.parse(FamilyAndroid.widgetTaps()).clock.p'), 'com.android.settings');
    yes('…a made-up app is turned down', await js('FamilyAndroid.widgetTap("clock", "no.such.app") === false'));
    is('…and The usual puts it back', await js('FamilyAndroid.widgetTap("clock", "") && JSON.parse(FamilyAndroid.widgetTaps()).clock.p'), '');
  }
  await openSettings(); await tap('#panel [data-act=wtaps]', .5, .5, 1200);
  yes('2.4: the widget page: how it looks now, and what each spot opens: ' + await text('.wgp .wgb'), await has('.wgp .wgb .big') && await count('#panel [data-act=wtapfor]') === 3); await shot('26a-widget-page');
  await tap('#panel [data-act=wtapfor][data-k=wx]', .5, .5, 1200); if (await has('#panel [data-act=wtapall]')) await tap('#panel [data-act=wtapall]', .5, .5, 1200);
  if (!FAKE) yes('…the weather’s picker shows the phone’s apps, with their icons', await until('[...document.querySelectorAll("#panel img.appi")].some(i => i.complete && i.naturalWidth > 0)', 10000)); await shot('26b-widget-picker'); await back(); await back();
  await tap('#panel [data-act=knows]', .5, .5, 1000); const k = await body(); yes('2.4: What the app knows lists what it keeps, and how to clear it', ['Events and places', 'Your plans, ratings and notes', 'Your calendar', 'Tickets', 'The map'].every(x => k.includes(x)) && await has('#panel [data-act=forgetask]')); await shot('26c-knows');
  await tap('#panel [data-act=forgetask]', .5, .5, 900); yes('…clearing everything asks first: ' + await text('#pnl h2'), /Clear everything\?/.test(await text('#pnl') ?? '') && await has('#pnl [data-act=forgetall]')); await back(); await back(); await back();
  if (FAKE) return;
  sh(`am start -n ${MAIN} -a app.blackmoor.familyevents.SHORTCUT --es page checkin`); await wait(1500); is('2.4: the Plan the week shortcut opens it', await js('FE.S.info'), 'checkin'); await back();
  sh(`am start -n ${MAIN} -a app.blackmoor.familyevents.SHORTCUT --es page pick`); await wait(1500);
  yes('…Pick for me opens Decide for the next open stretch (or says it’s all planned)', await js('FE.S.info === "decide" || /all planned/.test(document.getElementById("toast")?.textContent ?? "")')); await shot('26d-shortcut-pick'); await back();
  const sc = sh(`dumpsys shortcut | grep -ioE 'id=(pick|leave|week|link)' | sort -u || true`);
  yes('…and the app icon offers the four (' + sc.trim().split(/\s+/).join(' ') + ')', ['pick', 'leave', 'week', 'link'].every(k => new RegExp('id=' + k + '\\b', 'i').test(sc)));
});

// 3.0: Home gives one answer with two more behind it; Another moves on without losing the first
await step('three picks, one at a time', async () => {
  await tab('today'); const n = await count('#deck > *'); yes('three picks at the top of Home, one in view: ' + n, n >= 1 && n <= 3); await shot('12f-three-picks');
  if (n > 1) { const h0 = await text('#view .big'); await tap('#view [data-act=nxanother]', .5, .5, 1100); const h1 = await text('#view .big'); yes('Another shows the next: ' + h0 + ' → ' + h1, !!h1 && h1 !== h0);
    for (let i = 1; i < n; i++) await tap('#view [data-act=nxanother]', .5, .5, 1000); is('…and round to the first again', await text('#view .big'), h0); }
  await tap('#view [data-act=dial]', .5, .5, 1100); yes('3.0: a tap on the hill says how much of the day is left: ' + (await body()).slice(0, 140), await has('.dial .mid')); await shot('12f2-the-dial'); await back();
  await js('FE.ACTS.oneone({ dataset: {} })'); await wait(1000); yes('3.0: one at a time: ' + (await body()).slice(0, 120), /Easy pick one of/.test(await body())); await shot('12f3-one-at-a-time'); await back(); if (await js('!!FE.S.info')) await back();
});

// 2.2: Our week, day by day; "two ideas" on an open stretch opens Decide
await step('our week, day by day', async () => {
  await tap('#tabs [data-tab=plan]', .5, .5, 1000); is('2.2: Our week has the week’s seven days', await js('new Set([...document.querySelectorAll("#view .wd [data-act=wday]")].map(e => e.dataset.d)).size'), 7); await shot('12k-our-week');
  if (await has('#view .wd [data-act=decide]')) { await tap('#view .wd [data-act=decide]', .5, .5, 1500); yes('“Two ideas” opens Decide: ' + await text('#panel h1'), await count('#panel [data-act=decpick]') >= 1); await shot('12l-decide'); await back(); }
  else console.log('no open stretch left this week to try “two ideas” on');
  await tap('#tabs [data-tab=today]', .5, .5, 1000);
});

// 1.12: planning the week, my Saturday (planned, or empty on purpose), and a nudge's "Keep it empty" with the app closed
await step('the weekly check-in and this weekend', async () => {
  await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; for (const k of Object.keys(FE.S.rest)) delete FE.S.rest[k]; FE.S.wkplan = null; FE.S.checkin.last = 0; FE.paint()'); await tab('today');
  yes('Home has Plan the week and Plan my Saturday: ' + await text('#view [data-act=mysat]') + ' · ' + await text('#view [data-act=checkin]'), await has('#view [data-act=mysat]') && await has('#view [data-act=checkin]'));
  await tap('#view [data-act=mysat]', .5, .5, 1200); const prop = await text('#panel h1'); yes('Plan my Saturday proposes one: ' + prop, !!prop && await has('#panel [data-act=wkok]')); await shot('12g-weekend-proposal');
  await tap('#panel [data-act=wkok]', .5, .5, 1000); yes('Plan it: the weekend is planned', await js('Object.keys(FE.S.plans).length === 1'));
  await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; FE.S.wkplan = null'); await tab('today');
  await tap('#view [data-act=mysat]', .5, .5, 1200); await tap('#panel [data-act=wkrest]', .5, .5, 1000); yes('Keep it empty: a rest weekend, on purpose', await js('Object.keys(FE.S.rest).length === 1')); await shot('12g2-rest');
  await js('for (const k of Object.keys(FE.S.rest)) delete FE.S.rest[k]; FE.S.wkplan = null; FE.paint()'); await tab('today');
  await tap('#view [data-act=checkin]', .5, .5, 1000); is('Plan the week opens on its first step', await text('#panel h1'), 'Your week');
  for (const want of [/^Book now$/, /energy/, /^Something for /, /^Send it/]) { await tap('#panel [data-act=cinext]', .5, .5, 800); const h = await text('#panel h1'); yes('next: ' + h, want.test(h ?? '')); }
  await shot('12h-checkin-send');
  if (!FAKE) {
    const sw = '#panel .sw[role=switch], #panel [data-act=notifyon]'; if (await has(sw) && await js('FamilyAndroid.notifyState() !== "granted"')) { await tap(sw, .5, .5, 2000); await tapWords(/^allow$/i, 1500); }
    yes('Android asks once, and the nudges may come', await until('FamilyAndroid.notifyState() === "granted"', 8000)); await js('FE.S.prefs.nudge !== undefined');
  }
  await tap('#panel [data-act=cidone]', .5, .5, 900); yes('Done: ' + await text('#panel h1'), /the week/i.test(await text('#panel h1') ?? '')); await shot('12h2-that-is-the-week');
  await tab('today'); yes('Home says it’s done for this week: ' + await text('#view [data-act=checkin]'), await js('document.getElementById("sheet").hidden') && /Done for this week/.test(await text('#view [data-act=checkin]') ?? ''));
  if (FAKE) return;
  const set = +sh('dumpsys alarm | grep -c "familyevents.NUDGE" || true'); yes('the nudges are set with Android’s alarms: ' + set, set >= 1);
  const sat = await js('(() => { const t = D.dayOf(Date.now()), w = D.partsOf(t).weekday; return w === 6 ? t : t + 6 - w; })()');
  await js(`FamilyAndroid.nudges(JSON.stringify([{ k: 'test-wk', at: Date.now() + 5000, title: 'This weekend is open', text: 'Plan something, or keep it empty on purpose.', page: 'weekend', rest: ${sat} }]))`);
  await key('HOME', 1000); await wait(9000); sh('cmd statusbar expand-notifications'); await wait(1500);
  let xml = ui(); if (!find(xml, /^keep it empty$/i)) { const f = find(xml, /this weekend is open/i); if (f) { sh(`input swipe ${f.x} ${f.y} ${f.x} ${f.y + 400} 300`); await wait(1000); } }
  await shot('12i-nudge'); await tapWords(/^keep it empty$/i, 1500); sh('cmd statusbar collapse'); await wait(800);
  yes('the nudge is gone once it’s answered', !/this weekend is open/i.test(sh('dumpsys notification --noredact | grep -i "android.title=" || true')));
  await start(); await attach();
  yes('its “Keep it empty” marks a rest weekend, with the app closed', await until(`!!FE.S.rest[${sat}]`, 8000)); await shot('12j-rest-from-nudge');
  await js(`delete FE.S.rest[${sat}]; FE.paint()`);
});

// 3.0: Share it and Invite them are a page: what goes in the bubble, with a link and a calendar file if wanted
await step('share, the calendar app, directions', async () => {
  const id = JSON.stringify(await js(`FE.S.events.find(r => /^Test Storytime/.test(r.title) && r.day > FE.today() + 1)?.id`)), open = async () => { await js(`(() => { for (let i = 0; i < 6 && (FE.S.pnl || FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.openSheet(${id}); })()`); await wait(1000); };
  await open(); await tap('#panel .top [data-act=sendopen]', .5, .5, 1000); yes('2.1: Share opens its page, with the words that go: ' + (await body()).slice(0, 160), await js('FE.S.info === "send"') && await has('#panel [data-act=sendgo]') && /Test Storytime/.test(await body())); await shot('10a-send');
  await tap('#panel [data-act=sendgo]', .5, .5, 2500); const t1 = top(); console.log('share opens: ' + t1); if (!FAKE) yes('Android’s share sheet opens, with the words, the link and the calendar file', t1 && t1 !== MAIN); await shot('10-share');
  await home(); await open(); await tap('#panel .bar [data-act=planhow]', .5, .5, 900); yes('more ways to plan it: ' + await text('#pnl'), await js('!!FE.S.pnl') && await has('#pnl [data-act=addcal]')); await shot('11a-more-ways');
  await tap('#pnl [data-act=addcal]', .5, .5, 3000); console.log('add to calendar opens: ' + top()); await shot('11-add-to-calendar'); await home();
  await open(); await tap('#panel .two [data-act=dir]', .5, .5, 3000); console.log('directions open: ' + top()); await shot('12-directions'); await home(); await tab('today', 500);
});

await step('refresh and the info page', async () => {
  await tab('today'); const before = await js('[FE.S.at, FE.S.wxAt, FE.S.cal ? FE.S.cal.at : 0]');
  await tap('.top [data-act=refresh]', .5, .5, 800); yes('refreshes', await until(`!FE.S.loading && FE.S.at > ${before[0]}`, 30000));
  yes('the refresh button gets the forecast and reads the calendar again', await until(`FE.S.wxAt > ${before[1]} && !!FE.S.cal && FE.S.cal.at > ${before[2]}`, 10000));
  await openSettings(); await shot('13-settings'); is('Settings', await text('#panel h1'), 'Settings');
  // 2.0: the three looks and the Time setting
  await tap('#panel [data-act=look][data-k=light]', .5, .5, 900); is('the Light look', await js('document.documentElement.dataset.look'), 'light'); await shot('13c-light');
  await tap('#panel [data-act=look][data-k=phone]', .5, .5, 900); is('Phone colors', await js('document.documentElement.dataset.look'), 'phone');
  if (!FAKE) yes('…from the wallpaper (Android 12 and later): ' + await js('getComputedStyle(document.documentElement).getPropertyValue("--go2")'), await js('!!JSON.parse(FamilyAndroid.palette() || "null")?.a1?.["600"]') && await js('getComputedStyle(document.documentElement).getPropertyValue("--go2").trim() !== "#FFC34D"'));
  await shot('13d-phone-colors'); await tap('#panel [data-act=look][data-k=dark]', .5, .5, 900); is('back to Dark', await js('document.documentElement.dataset.look'), 'dark');
  await tap('#panel [data-act=times]', .5, .5, 900); await shot('13e-times');
  await tap('#panel [data-act=clock][data-k="24"]', .5, .5, 700); is('24-hour times', await js('D.hm(1050)'), '17:30');
  await tap('#panel [data-act=clock][data-k="12"]', .5, .5, 700); is('12-hour times', await js('D.hm(1050)'), '5:30 PM');
  await tap('#panel [data-act=clock][data-k=auto]', .5, .5, 700); is('like the phone', await js('D.hm(1050)'), await js('FamilyAndroid.is24() ? "17:30" : "5:30 PM"')); await back();
  // 1.8: linking with her phone. This phone has no internet, so the shared place can't answer here (the build checks it: build/pairing.txt)
  yes('Settings has her phone: ' + await text('#panel [data-act=pairs]'), /phone/i.test(await text('#panel [data-act=pairs]') ?? '')); await tap('#panel [data-act=pairs]', .5, .5, 1000); await shot('13b0-pairs');
  if (await js('!!(window.Pair && Pair.ready)')) {
    await js('document.getElementById("pairname") && (document.getElementById("pairname").value = "Test")'); await tap('#panel [data-act=pairshow]', .5, .5, 1500);
    yes('the pairing code shows', await until('!!document.querySelector("#panel .qrbox svg, #panel svg.qr, #panel .qr svg, #panel svg")', 5000)); await shot('13b-pair');
    await wait(3000); console.log('pairing, offline: ' + (await text('#pairwait')));
    await back(); yes('Back from the code', await js('FE.S.info !== "pair"')); await js('Pair.leave()'); yes('the test key is gone again', await until('!Pair.paired()', 15000));
  } else console.log('pairing: off (no FE_FIREBASE secret in this build)');
  await tab('today', 500); yes('closed', await js('document.getElementById("sheet").hidden'));
});

// 2.6: his own event sources: Settings → Event sources, the page's address typed in; its Subscribe link is its calendar; one of its
// events is Lex Fun 4 Kids' too, so it shows once, with "Also on"
await step('his own event sources', async () => {
  await openSettings(); await tap('#panel [data-act=srcs]', .5, .5, 1000); const w0 = await body();
  yes('2.6: Settings → Event sources: the two built in, with what each has', /Lex Fun 4 Kids.*\d+/.test(w0) && /library.*\d+/i.test(w0)); await shot('28a-sources');
  await tap('#sa-url', .5, .5, 900); sh("input text 'https://bluegrass-studio.test/events/'"); await wait(900); is('the address, typed', await js('document.querySelector("#sa-url").value'), 'https://bluegrass-studio.test/events/');
  await js('document.activeElement?.blur()'); await wait(700); await tap('#panel [data-act=saread]', .5, .5, 1000);
  yes('…the page is read, and its Subscribe link is its calendar', await until('FE.S.sa?.state === "found"', 30000) && await js('FE.S.sa.found.kind === "ics" && FE.S.sa.found.feed === "https://bluegrass-studio.test/calendar.ics" && document.querySelector("#sa-name").value === "Bluegrass Dance Studio"'));
  yes('…mostly for little ones, but not all: “only kids and family events” starts on', await js('FE.S.sa.kids === true') && !/Trivia/.test(await body())); await shot('28b-source-found');
  await tap('#panel [data-act=sakids]', .5, .5, 800); const w1 = await body(); yes('turned off: the Science Saturdays too, both already in the app: ' + (w1.match(/[^.]*already in the app[^.]*/i) ?? ['-'])[0], await js('FE.S.sa.kids === false') && /already in the app/i.test(w1) && /Science Saturday/.test(w1)); await shot('28c-source-all');
  await tap('#panel [data-act=sasave]', .5, .5, 1500); yes('Add: back on Event sources, with it', await until('FE.S.srcs.length === 1 && FE.S.info === "srcs"', 8000) && /Bluegrass Dance Studio/.test(await body())); await shot('28d-source-added');
  const sci = await js('JSON.stringify(FE.S.events.filter(r => /Science Saturday/.test(r.title)).map(r => [r.src, r.id, (r.also ?? []).map(x => x.n).join()]))');
  yes('one event from two sources: each Science Saturday once, Lex Fun 4 Kids’, also on the studio’s: ' + sci, await js('(() => { const L = FE.S.events.filter(r => /Science Saturday/.test(r.title)); return L.length === 2 && L.every(r => r.src === "K" && r.also?.some(x => x.n === "Bluegrass Dance Studio")); })()'));
  yes('its dance party, five Saturdays, never the trivia night', await js('FE.S.events.filter(r => r.src === "H" && r.title === "Toddler Dance Party").length === 5 && !FE.S.events.some(r => /Trivia/.test(r.title))'));
  yes('the phone asked the studio’s site for the page and its calendar, and nothing else there', (await seen()).filter(x => x.startsWith('bluegrass-studio.test')).every(x => /^bluegrass-studio\.test\/(events\/|calendar\.ics)$/.test(x)) && (await seenSrc()) >= 1);
  await js('FE.ACTS.open({ dataset: { id: FE.S.events.find(r => /Science Saturday/.test(r.title)).id } })'); await wait(1200);
  yes('its page says where it’s from: ' + await text('#panel .src'), /Lex Fun 4 Kids/.test(await text('#panel .src') ?? '') && /Bluegrass Dance Studio/.test(await text('#panel .src') ?? '')); await js('document.querySelector("#panel .src").scrollIntoView({ block: "center" })'); await shot('28e-also-on');
  await back(); is('Back: Event sources', await js('FE.S.info'), 'srcs'); await back(); is('Back: Settings', await js('FE.S.info'), true); await back(); yes('Back: closed', await js('document.getElementById("sheet").hidden'));
});

// 2.8: the sun and the moon where they really are. The formulas give the solstice's noon sun (28.5 degrees up), sunrise in the
// east-southeast, a nearly full moon on the 23rd; Home's sky puts them where they say (hidden when down) and the clouds in two layers
await step('the sun and the moon', async () => {
  await tab('today', 1200);
  const f = await js('(() => { const D2 = 180 / Math.PI, n = skyAt(Date.parse("2026-12-22T12:30:00-05:00")), r = skyAt(Date.parse("2026-12-22T07:55:00-05:00")), m = skyAt(Date.parse("2026-12-23T22:30:00-05:00")); return [n.sun.alt * D2, r.sun.alt * D2, r.sun.az * D2, m.moon.k * 100].map(v => +v.toFixed(1)); })()');
  yes('2.8: the formulas: noon sun ' + f[0] + '°, sunrise ' + f[1] + '° at ' + f[2] + '° from south, moon ' + f[3] + '% lit', f[0] > 28 && f[0] < 29 && Math.abs(f[1]) < 1.2 && f[2] > -62 && f[2] < -57 && f[3] > 95);
  const g = JSON.parse(await js('(() => { const p = document.querySelector("#view .psky"), o = skyAt(Date.now()), D2 = 180 / Math.PI, b = p.getBoundingClientRect(), c = p.querySelector(".celest"), q = e => e ? { hid: e.hidden, x: parseFloat(e.style.left), y: parseFloat(e.style.top) } : null; return JSON.stringify({ ph: p.dataset.ph, w: b.width, h: b.height, ridge: c.getBoundingClientRect().height, sunAlt: o.sun.alt * D2, moonAlt: o.moon.alt * D2, sun: q(p.querySelector(".sun")), moon: q(p.querySelector(".moon")), clouds: [...p.querySelectorAll(".drift")].map(d => getComputedStyle(d).backgroundSize) }); })()'));
  const ok = e => !e || e.hid || (e.x >= -20 && e.x <= g.w + 20 && e.y >= -20 && e.y <= g.ridge + 60);
  yes('…Home’s sky puts them where they are: ' + JSON.stringify(g), g.ridge > 0 && ok(g.sun) && ok(g.moon) && (!g.sun || g.sun.hid === g.sunAlt < -3) && (!g.moon || g.moon.hid === g.moonAlt < -3) && (g.ph === 'night' || !!g.sun));
  yes('…and the clouds in two layers, a high one and a nearer one', g.clouds.length === 0 || (g.clouds.length === 2 && g.clouds.includes('437px 92px') && g.clouds.includes('607px 128px')));
  await shot('03b-the-sky-now');
});

await step('Back leaves the app from Now', async () => {
  await tab('today'); await back(); if (!FAKE) yes('out of the app: ' + top(), top() !== MAIN);
  await start(); await attach(); is('back on Now', await js('location.hash'), '#today'); yes('events kept', await js('FE.S.events.length > 10'));
});

// THE HOME SCREEN WIDGET, through Android's own widget host on a test screen (WidgetLab, test build only). 3.0: it says what Home says: the
// day on the hill under the farm sky, the first answer in a line and a sentence, then the next things a row each
const got = () => (prefs().match(/name="got" value="(\d+)"/) ?? [])[1], job = async () => { const before = got(); console.log(sh(`cmd jobscheduler run -f ${PKG} 2 2>&1; true`)); let after = before; for (let i = 0; i < 45 && after === before; i++) { await wait(1000); after = got(); } return after !== before; };
const EV = /, (Storytime|Show|Holiday event|Make and learn|Get moving|Family fun)(, saved)?$/, WX = /Open the weather forecast$/, LEAD = /Opens (the outing|it|the app)\.$/;
let starred = null;   // a star set on the widget, looked for in the app's Saved
await step('the Home screen widget', async () => {
  if (FAKE) return skip('the Home screen widget: only on Android');
  console.log('grantbind:', sh(`appwidget grantbind --package ${PKG} --user 0 2>&1; true`) || 'done'); yes('the app handed the widget its news', /name="model"/.test(prefs()));
  await key('HOME', 800); await lab('374x600,374x204'); let xml = ui(); fs.writeFileSync(`${OUT}/ui-widget.xml`, xml);
  const title = findAll(xml, /^([A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}|[A-Z][a-z]+day, [A-Z][a-z]+ \d{1,2})(, |$)/)[0]; yes('the day under the time: ' + title?.t, title);
  yes('the weather now, which opens the phone’s forecast: ' + findAll(xml, WX)[0]?.t, findAll(xml, /^(Now|High) -?\d+°, .+Open the weather forecast$/).length >= 2);
  yes('3.0: the day as a line on the hill, on both', findAll(xml, /^Your day on a line\. Opens Our week\.$/).length === 2);
  const lead = findAll(xml, LEAD)[0]; yes('3.0: what comes first, in a line and a sentence: ' + lead?.t, !!lead);
  const rows = findAll(xml, EV); yes('the tall one lists the day’s events: ' + rows.length + ' rows', findAll(xml, /^Also today$/).length === 1 && rows.length); yes('…and how active each is', rows.some(x => /(low|medium|high) activity/.test(x.t))); await shot('14-widget-large-and-wide');
  const clock = findAll(xml, /^\d{1,2}:\d{2}$/)[0]; yes('the time at the top: ' + clock?.t, clock);
  const alarms = sh('cmd package query-activities --brief -a android.intent.action.SHOW_ALARMS 2>&1; true'); console.log('the phone’s alarms:', alarms.replace(/\s+/g, ' ').slice(0, 200));
  if (clock && /\//.test(alarms)) { sh(`input tap ${clock.x} ${clock.y}`); await wait(2500); const app = top(); is('a tap on the time opens the phone’s alarms: ' + app, !!app && !/familyevents|launcher/i.test(app), true); await shot('14b-widget-clock-opens-alarms'); await lab('374x600,374x204'); xml = ui(); }
  // 2.12: no round arrows: two quick taps at a pick's right (within a second) show another idea; one tap alone only says "Again"
  const nxt = findAll(xml, /^Another idea, with two quick taps: /)[0], label = nxt?.t.split(': ')[1] ?? '', lineOf = () => findAll(xml, new RegExp('^' + label.replace(/[^\w ]/g, '.') + ': '))[0]?.t, before = lineOf();
  yes('2.12: this week’s picks, with no arrows: two quick taps at their right (' + label + ')', !!nxt && !!before);
  if (nxt) {
    sh(`input tap ${nxt.x} ${nxt.y}`); await wait(1800); xml = ui(); yes('…one tap alone keeps it: ' + lineOf(), lineOf() === before);
    const t0 = Date.now(); sh(`input tap ${nxt.x} ${nxt.y}; input tap ${nxt.x} ${nxt.y}`); const ms = Date.now() - t0; await wait(2000); xml = ui(); console.log(sh('logcat -d -s FEWidget:I | tail -4 || true'));   // what the widget measured
    const after = lineOf(); if (ms > 1300 && after === before) skip('two quick taps: the test phone took ' + ms + ' ms for two taps'); else yes('…two within a second show another idea (' + ms + ' ms): ' + before + ' → ' + after, !!after && after !== before); await shot('14d-widget-this-week');
  }
  // its filters: the chip opens all twelve; one lists the next 3 weeks by date; All brings the day back
  const chip = async re => { const c = findAll(xml, re)[0]; if (c) { sh(`input tap ${c.x} ${c.y}`); await wait(1700); xml = ui(); } return c; };
  await chip(/^Showing .*Change the filter$/); is('the filter chip opens the twelve filters', findAll(xml, /^Filter: /).length, 12); await shot('14e-widget-filters');
  await chip(/^Filter: Storytime/); yes('Storytime lists the next 3 weeks', findAll(xml, /^The next three weeks$/).length > 0 && findAll(xml, /, Storytime(, saved)?$/).length > 0 && findAll(xml, EV).every(x => /, Storytime(, saved)?$/.test(x.t)));
  yes('…and the chip says so', findAll(xml, /^Showing Storytime\. Change the filter$/).length > 0);
  const sv = findAll(xml, /^Save /)[0]; starred = sv ? sv.t.slice(5) : null; if (sv) { sh(`input tap ${sv.x} ${sv.y}`); await wait(1800); xml = ui(); }
  yes('a star saves it on the widget: ' + starred, !!starred && findAll(xml, /^Saved: /).some(x => x.t === 'Saved: ' + starred)); await shot('14f-widget-storytime-starred');
  await chip(/^Showing .*Change the filter$/); await chip(/^Filter: All/); yes('All brings the day back', findAll(xml, /^Showing all events\. Change the filter$/).length > 0 && findAll(xml, /^Also today$/).length > 0);
  yes('the widget is handed the count of things for older kids', (model()?.days ?? []).some(x => x.big > 0)); const w = (model()?.days ?? []).find(x => x.work === 1 && /work day · iffy/.test(x.wl)); yes('her work day in what the widget is handed: ' + w?.wl, w);
  // 4 × 3, and as some phones draw it, shorter: the answer, then a row each for what's next, and no list
  await lab('374x419,374x326'); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-4x3.xml`, xml);
  yes('4 × 3: the time and the weather now', findAll(xml, /^\d{1,2}:\d{2}$/).length >= 2 && findAll(xml, WX).length >= 2);
  yes('…the first answer, and rows for what’s next, each pick with its two-tap swap', findAll(xml, LEAD).length >= 2 + 4 && findAll(xml, /^Book ahead: /).length >= 2 && findAll(xml, /^Another idea, with two quick taps: /).length >= 3); yes('…and no list or filter', findAll(xml, /^Showing .*Change the filter$/).length === 0 && findAll(xml, /^Also today$/).length === 0); await shot('14c-widget-4x3');
  await lab('179x204,179x419'); await shot('16-widget-small-and-tall'); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-small.xml`, xml); yes('small sizes show the day and the answer too', findAll(xml, /^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}/).length >= 2 && findAll(xml, LEAD).length >= 2);
  await lab('374x600'); xml = ui(); yes('the widget is handed the next thing to book', (model()?.tips ?? []).some(t => t.l === 'Book ahead'));
  const ev = findAll(xml, EV)[0]; yes('an event in the widget, to tap: ' + ev?.t, !!ev);
  if (ev) { sh(`input tap ${ev.x} ${ev.y}`); await wait(3500); is('a tap on an event opens the app', top(), MAIN); await attach(); yes('…at that event: ' + await js('FE.S.open'), await until('!!FE.S.open', 8000)); if (starred) yes('…and the star from the widget is in Saved', await until('Object.values(FE.S.saved).some(r => r.title === ' + JSON.stringify(starred) + ')', 5000)); await shot('17-widget-tap-opens-the-event'); await back(); }
  await key('HOME', 1000); await lab('374x419', 2500); xml = ui(); const hill = findAll(xml, /^Your day on a line/)[0]; if (hill) { sh(`input tap ${hill.x} ${hill.y}`); await wait(3000); await attach(); is('3.0: a tap on the hill opens Our week', await js('FE.S.tab'), 'plan'); await tab('today', 400); }
  // 1.11.1: a tap on the weather opens the phone's own forecast (Pixel Weather on a Pixel; here, a search for the weather or the app)
  await key('HOME', 1000); await lab('374x419', 2500); xml = ui(); const wxv = findAll(xml, WX)[0]; yes('the weather opens the phone’s forecast: ' + wxv?.t, wxv);
  if (wxv) { sh(`input tap ${wxv.x} ${wxv.y}`); await wait(3000); const app = top(); yes('…a tap on it leaves the widget for it: ' + app, !!app && !/WidgetLab/.test(app)); await shot('14g-widget-weather-opens'); await key('HOME', 800); }
  // the temperature now keeps itself fresh: an old reading isn't called now, and a small job (no page) gets the weather now
  await start(); await attach();
  await js('FamilyAndroid.widget(JSON.stringify((() => { const m = FE.widgetModel(); m.data = 1; m.now = { ...m.now, at: 1 }; return m; })()))'); const at0 = await js('FE.S.at'); await js('localStorage.setItem("fe1.at", "1")');   // 2.6: the kept events are old, so the refresh in the background reads every source again (his own too)
  await key('HOME', 1000); await lab('374x419', 2500); yes('an old reading isn’t called now', findAll(ui(), /^High -?\d+°, .+Open the weather forecast$/).length > 0);
  console.log('weather job:', sh(`cmd jobscheduler run -f ${PKG} 3 2>&1; true`)); let fresh = false; for (let i = 0; i < 25 && !fresh; i++) { await wait(1000); fresh = (model()?.now?.at ?? 0) > 1; }
  yes('…the weather job brings the temperature now: ' + JSON.stringify(model()?.now), fresh && model()?.now?.t === 4.5); await lab('374x419', 1500); yes('…and the widget calls it now again', findAll(ui(), /^Now -?\d+°, /).length > 0);
  // old events: the refresh in the background, the app's page with no screen, against the stand-in sites
  const src0 = await seenSrc(); yes('the refresh in the background brought news', await job()); yes('2.6: …and read his own event source too', (await seenSrc()) > src0); yes('…new events and weather: ' + at0 + ' → ' + model()?.data, model()?.data > at0);
  // his calendar changes with the app closed: the widget's half-hourly look (here, the test screen's update) finds it
  const tomorrow = () => model()?.days?.[1], lights = () => (tomorrow()?.clash ?? []).some(e => /Winter Lights/.test(e.t)); is('tomorrow evening is free at first', lights(), false);
  try {
    const d = tomorrow().d, a = await (async () => { await start(); await attach(); const v = await js(`[D.msOf(${d}, 1020), D.msOf(${d}, 1320)]`); await key('HOME', 3000); return v; })();   // the app has handed over its news by then
    await event('Evening plans', a[0], a[1]); await lab('374x419', 1500); yes('…and the widget learns it: Winter Lights Drive moves to the clashes', (await job()) && lights()); await lab('374x419', 1500); await shot('18-widget-after-calendar-change');
  } catch (e) { yes('calendar change: ' + String(e.message).split('\n')[0], false); }
  console.log(sh(`dumpsys jobscheduler | grep -A3 "${PKG}" | head -20 || true`)); await key('HOME', 800);
});

// 2.2: the moving wallpaper: Android's own preview runs it (the Set wallpaper screen), and nothing crashes
await step('the moving wallpaper', async () => {
  if (FAKE) return skip('the moving wallpaper: only on Android');
  const can = sh('cmd package resolve-activity -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER 2>/dev/null || true'); if (!/name=/.test(can) && !/packageName=/.test(can)) return skip('the moving wallpaper: no live wallpaper preview on this phone');
  sh(`am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT ${PKG}/.SkyWallpaper`); await wait(5000); await shot('24-wallpaper-preview');
  const svc = sh(`dumpsys activity services ${PKG}/.SkyWallpaper || true`); yes('2.2: the wallpaper preview runs the farm sky', /SkyWallpaper/.test(svc) && /app=ProcessRecord|bindings|ConnectionRecord/.test(svc));
  const crash = sh('logcat -d -b crash 2>/dev/null | grep -c -i "SkyWallpaper\\|familyevents" || true').trim(); yes('2.8: …with the real sun and moon and two layers of cloud, and nothing crashes (' + crash + ' crash lines)', crash === '0' || crash === '');
  await key('BACK', 1500); await home();
});

// 1.13: an outing today: Home's answer, its steps on the line, its packing list, and the widget saying when to leave (a tap opens the outing)
const planToday = (after = 60, len = 60, test = 'p.io === "in" && !p.drive') => js(`(() => { const t = D.dayOf(Date.now()), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), s = Math.ceil((c + ${after}) / 15) * 15; if (s > 1435) return null; const p = FE.ideas.LIST.find(p => ${test}); const id = 'idea|' + p.id + '|' + t; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: s, end: s + ${len}, title: p.n, place: p.area || '', cat: p.c, at: Date.now(), st: {} }; FE.paint(); return id; })()`);
await step('an outing today', async () => {
  await tab('today', 400); const plan = await planToday(); if (!plan) return skip('an outing today: no time left today for one (after 10:55 PM)'); await wait(700); const P = JSON.stringify(plan), ptitle = await js(`FE.S.plans[${P}].title`);
  yes('Home’s answer is the outing: ' + await text('#view .big') + ' ' + await text('#view .say'), /Leave in/i.test(await text('#view .big') ?? '') && await has('#view [data-act=outing]')); await shot('19-outing-today');
  // 2.2: the countdown to leaving, on the lock screen (a Live Update on Android 16)
  const notes = () => sh('dumpsys notification --noredact | grep -E "android.title=|android.text=|chronometerCountDown|PROMOTED" || true'), titled = d => d.split('\n').some(l => /android\.(title|text)=/.test(l) && l.includes(ptitle));
  if (!FAKE) {
    let cdn = ''; for (let i = 0; i < 12 && !titled(cdn); i++) { await wait(500); cdn = notes(); }
    yes('2.2: the countdown to leaving is on the lock screen: ' + (cdn.match(/title=String \((Leave[^)]*)\)/) ?? [])[1], titled(cdn) && /title=String \(Leave at /.test(cdn) && /chronometerCountDown=Boolean \(true\)/.test(cdn)); console.log((cdn.match(/.*(chronometerCountDown|PROMOTED).*/g) ?? []).slice(0, 4).join('\n'));
    sh('cmd statusbar expand-notifications'); await wait(1500); await shot('19e-countdown'); sh('cmd statusbar collapse'); await wait(800);
  } else yes('the countdown is handed over', /Leave|leave/.test(await js('window.__countdown ?? ""')));
  await tap('#view [data-act=outing]', .5, .5, 1000); yes('the outing opens on when to leave: ' + await text('#panel h1'), /^Leave in/.test(await text('#panel h1') ?? ''));
  yes('…with its steps on the line, and We’re leaving and 10 min late: ' + await count('#panel .th .st'), await count('#panel .th .st') >= 5 && await has('#panel .bar [data-act=ogo]') && await has('#panel .bar [data-act=olate]')); await shot('19a-outing');
  const n = await count('#panel [data-act=opack]'); for (let i = 0; i < n; i++) { await tap(`#panel [data-act=opack]:nth-of-type(${i + 1})`, .5, .5, 300).catch(async () => { await js(`document.querySelectorAll('#panel [data-act=opack]')[${i}]?.click()`); }); }
  const packed = await js(`Object.values(FE.S.plans[${P}].st?.pack ?? FE.S.plans[${P}].pack ?? {}).length + "|" + document.querySelectorAll('#panel [data-act=opack].on, #panel [data-act=opack][aria-pressed=true], #panel [data-act=opack][aria-checked=true]').length`); yes('every item ticked: packed (' + n + ' items, ' + packed + '): ' + await text('#panel .say'), n >= 3 && !/to pack/.test(await text('#panel .say') ?? 'to pack')); await shot('19b-outing-packed');
  await back(); if (FAKE) { await js(`FE.ACTS.unplan({ dataset: { p: ${P} } })`); return; }
  await key('HOME', 1500); await lab('374x419', 1500); let xml = ui(); const line = findAll(xml, /^Leave (in|at) .+Opens the outing\.$/)[0], date = findAll(xml, /Opens your family calendar\.$/)[0];
  yes('the widget says when to leave: ' + line?.t, !!line && line.t.includes(ptitle.slice(0, 12))); yes('2.11: …under the date, which stays (its tap opens his calendar app): ' + date?.t, !!date && !!line && date.y < line.y); await shot('19c-widget-outing');
  if (line) { sh(`input tap ${line.x} ${line.y}`); await wait(2500); await attach(); yes('…and a tap on it opens the outing', await until('FE.S.info === "outing"', 8000)); await shot('19d-outing-from-widget'); }
  await js(`delete FE.S.plans[${P}]; FE.paint()`); await wait(1200); yes('…and gone once the outing is', !titled(notes())); await tab('today', 400);
});

// 1.14: "I've got this" on a plan (with her phone linked, she sees it; linking waits for its setup, so here it's his side)
await step('I’ve got this', async () => {
  const id = await js('(() => { const t = D.dayOf(Date.now()); return FE.S.events.find(r => !r.deal && r.day > t + 1 && r.start >= 0)?.id; })()'); await js(`FE.openSheet(${JSON.stringify(id)})`); await wait(900);
  if (await has('#panel .bar [data-act=plan]')) await tap('#panel .bar [data-act=plan]', .5, .5, 1000);
  await tap('#panel [data-act=claim]', .5, .5, 900); yes('I’ve got this: ' + await text('#panel [data-act=claim]'), await js(`Object.values(FE.S.plans).some(p => p.ref === ${JSON.stringify(id)} && !!p.own)`)); await shot('20-got-this');
  await tap('#panel [data-act=claim]', .5, .5, 900); yes('…and handed back', await js(`!Object.values(FE.S.plans).some(p => p.ref === ${JSON.stringify(id)} && !!p.own)`));
  await tap('#panel [data-act=unplan]', .5, .5, 900); yes('Not going after all, with a way back: ' + await text('#toast'), await js(`!Object.values(FE.S.plans).some(p => p.ref === ${JSON.stringify(id)})`) && /Undo/.test(await text('#toast') ?? '')); await tab('today', 400);
});

const log = FAKE ? '' : sh('logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" | tail -20 || true'); if (!FAKE) fs.writeFileSync(`${OUT}/logcat.txt`, sh('logcat -d -t 3000') + '\n');
yes('no crash', !/FATAL EXCEPTION/.test(log)); if (log) console.log(log);

console.log(process.env.ONLY ? `\npartial run (${process.env.ONLY}): ${N.ok} ok, ${N.bad} not` : `\n${N.ok} passed, ${N.bad} failed` + (N.skipped ? `, ${N.skipped} skipped` : '')); bye(); process.exit(0);   // the open link to the page would keep the test running
