// Uses the app on an emulated phone with real touches through Android, and a look into the page (test build only).
// The phone has no internet here: the test build fetches a stand-in for the sites (test/mock.mjs) with made-up events.
// 3.0: rewritten for the new pages, step for step: everything 2.13.2's test checked is still here (same steps, same functions), in the
// new places. ONLY=words runs just the steps it names (test/lib.mjs).
import { CLOCK, FAKE, OUT, PKG, MAIN, BASE, LAB, N, adb, sh, wait, is, yes, skip, shot, screen, js, attach, bye, until, text, count, has, body, at, tap, key, top, start, ensure, back, home, tab, clean, step, ui, findAll, find, tapWords, ask, loaded, seen, prefs, model, lab, cdp } from './lib.mjs';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import zlib from 'node:zlib';
const seenSrc = async () => (await seen()).filter(x => x.startsWith('bluegrass-studio.test/calendar.ics')).length;   // 2.6: his own source, asked for
const openSettings = async () => { await tab('today', 700); await tap('.top [data-act=info]', .5, .5, 800); if (!(await until('FE.S.info === true', 2500))) { console.log('note: the first tap on Settings opened nothing'); await tap('.top [data-act=info]', .5, .5, 1000); } };
const cal0 = () => (sh('content query --uri content://com.android.calendar/calendars --projection _id:account_name').match(/_id=(\d+), account_name=test/) ?? [])[1];
const event = async (title, a, b) => { if (FAKE) { (await import(process.env.FAKE)).P.calPut({ title, begin: a, end: b }); return true; } sh(`content insert --uri content://com.android.calendar/events --bind calendar_id:i:${cal0()} --bind title:s:${title.replace(/ /g, '\\ ')} --bind dtstart:l:${a} --bind dtend:l:${b} --bind eventTimezone:s:America/New_York`); return sh('content query --uri content://com.android.calendar/events --projection title').includes(title); };
const wday = async (d, ms = 900) => { await js(`FE.ACTS.wday({ dataset: { d: '${d}' } })`); await wait(ms); };
const PERMS = ['android.permission.ACCESS_BACKGROUND_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.CAMERA', 'android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS', 'android.permission.POST_PROMOTED_NOTIFICATIONS', 'android.permission.READ_CALENDAR', 'android.permission.READ_SYNC_SETTINGS', 'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.USE_EXACT_ALARM', 'android.permission.WRITE_CALENDAR', 'com.android.alarm.permission.SET_ALARM'];
// what the screen shows, by its pixels: how light a color is, and how far two are apart (used by how it looks, measured, and by Our week's lit days)
const pixels = async rows => { const b = await screen(), D = []; let p = 8, w = 0, h = 0, c = 0; while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8); if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); c = b[p + 17]; } else if (t === 'IDAT') D.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const k = c === 6 ? 4 : 3, s = w * k, raw = zlib.inflateSync(Buffer.concat(D)), H = Math.min(h, rows), o = Buffer.alloc(H * s);
  for (let y = 0; y < H; y++) { const f = raw[y * (s + 1)]; for (let x = 0; x < s; x++) { const a = x >= k ? o[y * s + x - k] : 0, u = y ? o[(y - 1) * s + x] : 0, q = x >= k && y ? o[(y - 1) * s + x - k] : 0, e = a + u - q, pa = Math.abs(e - a), pb = Math.abs(e - u), pc = Math.abs(e - q); o[y * s + x] = raw[y * (s + 1) + 1 + x] + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : q) : 0); } }
  return { w, h: H, at: (x, y) => [o[y * s + x * k], o[y * s + x * k + 1], o[y * s + x * k + 2]] }; };
const LUM = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, RATIO = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);

adb('install', '-r', 'app/build/outputs/apk/debug/app-debug.apk');
if (!FAKE) {
  const perms = sh(`dumpsys package ${PKG} | grep -A24 -i "requested permissions" | grep -o -E "[a-z.]*permission\\.[A-Z_]+" | sort -u || true`).split('\n').filter(Boolean);
  is('asks for the internet, the calendar (to read it, and to add the plans he commits to), the phone’s alarms, the camera for pairing, notifications for the morning brief and leaving (a Live Update on Android 16), and location to ask how an outing was once he has left (the network state, the alarms, seeing whether calendar sync is on, and 2.13: keeping the Gmail check after a restart, which Android grants with the app), nothing else', perms, PERMS);
  yes('3.4: the screen saver is in it, for Android’s screen saver settings to list', /app\.blackmoor\.familyevents\/(app\.blackmoor\.familyevents)?\.DayDream\b/.test(sh(`dumpsys package ${PKG} | grep -A2 "android.service.dreams.DreamService:" || true`) + sh(`cmd package query-services --brief -a android.service.dreams.DreamService -p ${PKG} 2>&1 || true`)));
  console.log(sh('dumpsys webviewupdate | grep -i "current webview"'));
}

await step('first start', async () => {
  sh('logcat -c'); const o = await start(); console.log(o.match(/TotalTime: \d+/)?.[0]); await attach();
  yes('the events load from the stand-in sites', await loaded());
  // 1.15: the tips start by themselves on Home; the very first is the “?” at the top, and points at it (2.7.2)
  console.log(await js('BOOT.text()'));   // 3.11: how the first start went, so a line on Home that it hit a snag can be explained (once of nine first starts, never again)
  yes('the tips start on Home: ' + await text('#tour .tipw h2'), await until('!!document.querySelector("#tour .tipw")', 9000)); await shot('00-tips');
  const q0 = await until('(() => { const s = document.querySelector("#tour .tipr")?.getBoundingClientRect(), b = document.querySelector("#view .qb")?.getBoundingClientRect(); return !!s && !!b && s.left <= b.left && s.right >= b.right && s.top <= b.top && s.bottom >= b.bottom; })()', 6000);   // 3.14: on a slow first start the page was still drawing when this looked, so it waits for the ring to settle
  yes('2.7.2: the first tip is the “?” at the top, pointed at: ' + await text('#tour .tipw h2'), await text('#tour .tipw h2') === 'Tips for any page' && q0 === true);
  is('3.0: only a few come by themselves', await js('tour.L.length'), 4); await tap('#tour [data-act=toff]', .5, .5, 900); yes('…and “Turn off tips” turns them off', await js('!document.querySelector("#tour") && FE.S.tips.on === false'));
  await shot('01-home', 1500);
  console.log('room', await js('FamilyAndroid.room()'), '| screen', await js('[innerWidth, innerHeight, devicePixelRatio].join(" x ")'), '| ' + await js('navigator.userAgent'));
  yes('knows the bar at the top', +(await js('FamilyAndroid.room()')).split(',')[0] > 10);
  is('version', await js('FamilyAndroid.version()'), '3.16');
  console.log('events', await js('FE.S.events.length'), '| library', await js('FE.S.events.filter(r => r.src === "L").length'), '| first', await js('JSON.stringify(FE.S.events[0])'));
  yes('the library keeps only events for children and families', await js('!FE.S.events.some(r => /Adult Book Talk/.test(r.title))') && await js('FE.S.events.some(r => /Library Baby Time/.test(r.title))'));
  yes('the forecast is in: ' + await text('.hh .wx'), await js('!!FE.S.wx && FE.S.wx.days.length === 16') && /\d°/.test(await text('.hh .wx') ?? ''));
  yes('2.1: the painted sky is on Home, at full size', await until('(() => { const i = document.querySelector("#view .psky .sky-img"); return !!i && i.complete && i.naturalWidth === 1344; })()', 6000));
  yes('3.0: the day on the hill under it: ' + await js('[...document.querySelectorAll("#view .gr .gm")].map(e => e.textContent).join(" · ")'), await js('!!document.querySelector("#view .gr > svg") && document.querySelectorAll("#view .gr .gm").length >= 1'));
  is('the week ahead on one line, seven days (3.12: it was a list)', await count('#view .hhl [data-act=hday]'), 7);
  yes('a day trip to another town is kept apart', await js('FE.S.events.some(r => r.town === "Georgetown")') && !/Holiday Festival/.test(await text('#view .deck') ?? ''));
  const hosts = [...new Set((await seen()).map(x => x.split('/')[0]).filter(h => h !== '_seen'))].sort();
  // geo is the stand-in for the phone's own Geocoder, not a site
  is('fetched only its own sites, through the stand-in', hosts.filter(h => h !== 'overpass-api.de' && h !== 'geo'), ['api.open-meteo.com', 'en.wikipedia.org', 'lexfun4kids.com', 'lexpublib.libnet.info']);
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
  await tap(`#view .hhl [data-d="${d1}"]`, .5, .5, 1000); yes('3.12: a tap on tomorrow opens it right there: ' + await text('#hday h3'), /^Tomorrow/.test(await text('#hday h3') ?? '')); await wday(d1, 1200); is('…and its own page', await js('FE.S.sel'), d1); await shot('03-tomorrow');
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
  for (const d of [d3, d4]) { const [a, b] = await js(`[D.msOf(${d}, 420), D.msOf(${d}, 960)]`); await event('Test work - Days', a, b); }
  await tab('today', 500); await js('FE.readCalendar().then(() => FE.paint())'); await wait(1200);
  is('the app finds what may be her shifts', await js('FE.S.cal && FE.S.cal.guess && [FE.S.cal.guess.key, FE.S.cal.guess.n]'), ['Test work', 2]);
  await tap('#view [data-act=setup]', .5, .5, 1000); if (await has('#panel [data-act=askcal]') || !(await has('#panel [data-act=shiftyes]'))) await tap('#panel [data-act=sunext]', .5, .5, 1000);
  yes('…and asks, in the setup’s second step: ' + await text('#panel h1'), /shifts\?$/.test(await text('#panel h1') ?? '') && /7 AM to 4 PM/.test(await body())); await shot('04b-her-shifts-question');
  await tap('#panel [data-act=shiftyes]', .5, .5, 1500);
  is('marked, in the phone’s settings only', await js('FE.S.prefs.shift'), 'Test work');
  is('two work days', await js('Object.keys(FE.S.cal.work).map(Number).sort()'), [d3, d4]);
  await tab('today'); is('the week marks them', await js('[...document.querySelectorAll("#view .hhl .work")].map(e => +e.dataset.d)'), [d3, d4]);
  const fits = d => js(`FE.S.events.filter(r => r.day === ${d} && !r.deal).map(r => r.title + ': ' + D.fitOf(r, FE.S.cal).s)`);
  const four = await fits(d4); console.log('in four days:', four);
  yes('the LEGO club at 4 PM is iffy', four.some(x => /^LEGO Build Club: iffy$/.test(x)));
  yes('the morning baby time is out', four.some(x => /^Library Baby Time: out$/.test(x)));
  yes('the evening lights are out (bedtime)', await js(`FE.S.events.some(r => r.day === ${d4} && /Winter Lights/.test(r.title) && D.fitOf(r, FE.S.cal).why === 'bed')`));
  yes('in three days, nothing is a plain open', (await fits(d3)).every(x => /: (out|iffy|clash)$/.test(x)));
  await wday(d4, 1200);
  const kid = await body(); yes('her work day: her shift on the line, until 3, and the two of you first', /Test works/.test(kid) && /Test’s home Family time until 5:30 PM/.test(kid) && /Best for the two of you/.test(kid)); await shot('04c-her-work-day');
  await tap('#view [data-act=who]', .5, .5, 800); yes('who it’s for, a tap away: ' + await text('#pnl'), await has('#pnl [data-act=mode][data-m=family]'));
  await tap('#pnl [data-act=mode][data-m=family]', .5, .5, 1000); const fam = await body();
  yes('the whole family: the club she’s only just home for says so', /LEGO Build Club/.test(fam) && !/Library Baby Time 10/.test(fam.split('All ')[0].split('Your ')[1] ?? '')); await shot('04c2-the-whole-family');
  await tap('[data-act=hlist][data-k=out]', .5, .5, 1100); yes('the rest in a list of its own, with why: ' + await text('#panel h1'), await text('#panel h1') === 'Outside family time' && /Library Baby Time/.test(await body())); await shot('04d-not-for-the-family');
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
  await tap('#tabs [data-tab=plan]', .5, .5, 1000); is('Our week', await js('location.hash'), '#plan'); await shot('07-our-week', 2600);
  await tap('#view [data-act=saved]', .5, .5, 1000); yes('it is there, under Saved: ' + (await body()).slice(0, 120), await has(`#panel [data-act=open][data-id=${I}]`)); await shot('07b-saved');
  await back(); await back(); is('Back goes to Now', await js('location.hash'), '#today');
});

// 3.0: Find is a sentence (Anything · this week · for all of you), three ways to change it, and four ways to sort
await step('explore', async () => {
  await tap('#tabs [data-tab=explore]', .5, .5, 1200); is('the Find tab', await js('location.hash'), '#explore'); await shot('08-find');
  yes('it says what it’s showing: ' + await text('#fsay') + ' · ' + await text('#fcount'), /this week/.test(await text('#fsay') ?? '') && /\w+ things?/.test(await text('#fcount') ?? ''));
  { const n = await js('String(thingsIn(FE.today(), FE.today() + 6))'); await tab('today', 700); const a = (await text('#view [data-act=allweek]') ?? '').replace(/\D/g, ''); await tap('#view [data-act=allweek]', .5, .5, 1000); const b = (await text('#fcount') ?? '').split(' ')[0]; is('3.14: Now and Find count the same week the same', [a, +n > 12 ? b : n], [n, n]); await js('FE.S.fsort = "best", FE.ACTS.fover?.({ dataset: {} })'); await wait(400); }
  await tap('#fsay [data-act=fwhen]', .5, .5, 800); await tap('#pnl [data-act=when][data-w=all]', .5, .5, 800); await js('FE.S.pnl && FE.back()'); await wait(400); const every = await js('exploreList().length');
  await tap('#fsay [data-act=fwho]', .5, .5, 800); await tap('#pnl [data-act=flag][data-k=free]', .5, .5, 700); await shot('08b-find-filters'); await js('FE.S.pnl && FE.back()'); await wait(500);
  const free = await js('exploreList().length'); console.log('any day', every, '| free', free); yes('Free narrows the list, and the sentence says so: ' + await text('#fsay'), free > 0 && free < every && /free/.test(await text('#fsay') ?? ''));
  await js('FE.ACTS.fclear?.({ dataset: {} })'); await wait(500);
  for (const [k, w] of [['day', 'Day'], ['near', 'Near'], ['kind', 'Kind'], ['best', 'Best']]) { await tap(`#fseg [data-act=fsort][data-k=${k}]`, .5, .5, 900); yes('sorted by ' + w, await js(`FE.S.fsort === '${k}'`) && await count(k === 'kind' ? '#results [data-act=findlike], #results [data-act=fkind], #results button' : '#results [data-act=open]') > 0); if (k !== 'best') await shot('08c-find-' + k); if (k === 'near') { const low = (await text('#results') ?? '').match(/\b(january|february|march \d|april|may \d|june|july|august|september|october|november|december)\b/); yes('3.10: …its months start with a capital' + (low ? ': ' + low[0] : ''), !low); } }
  yes('3.10: Start over is there once anything’s changed, and one tap is everything this week again', await count('#fcount [data-act=fover]') === 1 && (await tap('#fcount [data-act=fover]', .5, .5, 900), /this week/.test(await text('#fsay') ?? '')) && await count('#fcount [data-act=fover]') === 0); await js('FE.ACTS.when({ dataset: { w: "all" } })'); await js('FE.S.pnl && FE.back()'); await wait(400);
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
  yes('2.3: the map shows its pictures', FAKE || await until('document.querySelectorAll(".leaflet-tile-loaded").length > 0', 25000));
  yes('…and pins, as the Geocoder answers', await until('document.querySelectorAll("#fmap .lpin .pn").length > 1', 40000)); await wait(2500); await shot('25c-map');
  const onTop = q => js(`(() => { const e = document.querySelector(${JSON.stringify(q)}); if (!e) return 'not there'; const r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return x && (e === x || e.contains(x)) ? 'on top' : 'under ' + (x?.className || x?.id || x?.tagName); })()`);   // 3.14: what's really under a finger there
  is('3.14: the map’s close button is on top of the map', await onTop('.bmap .top button'), 'on top');
  const heads = await (await fetch(BASE + '/_tiles')).json();
  if (!FAKE) { yes('2.3: the tiles are asked for by the app’s own name, with no Referer (' + heads.length + ': ' + (heads[0]?.ua ?? '') + ')', heads.length > 0 && heads.every(h => /^LexFamilyEvents\/[\d.]+ \(Android app; \+https:\/\/github\.com\/Misjif\/misjif\.github\.io\)$/.test(h.ua) && !h.ref)); yes('…kept on the phone', /\.png/.test(sh(`run-as ${PKG} find cache/tiles -name '*.png' | head -3 || true`))); }
  await js(`(() => { const L = [...document.querySelectorAll('#fmap .lpin')].filter(e => /^\\d+$/.test(e.innerText.trim())); (L.find(e => +e.innerText === 2) ?? L[0]).setAttribute('data-test', 'pin2'); })()`); await tap('#fmap [data-test=pin2]', .5, .5, 1400); const card = await text('#fmcard'); yes('a pin’s card: ' + card, !!card && await has('#fmcard [data-act=open], #fmcard [data-act=wplace]')); for (let i = 3; i < 9 && !await has('#fmcard [data-act=open]'); i++) { await js(`mapPick(FM.gs[${i - 1}]?.k ?? FM.gs[0].k)`); await wait(500); } await shot('25d-map-card'); is('3.14: …and so is the pin’s card', await onTop('#fmcard [data-act=open]'), 'on top');
  await tap('#fmcard [data-act=open]', .5, .5, 1500); yes('…its event opens', await js('!!FE.S.open'));
  await back(); yes('Back: the map again', await js('!!document.querySelector("#fmap .leaflet-container, #fmap.leaflet-container, .leaflet-container") && FE.S.fmap === true')); await back(); if (await js('FE.S.fmap')) await back(); yes('Back again: the list', await js('!FE.S.fmap && !!document.querySelector("#fseg")'));
  await js('FE.ACTS.fsort({ dataset: { k: "best" } })'); await tap('#tabs [data-tab=today]', .5, .5, 1000);
});

// 3.0: Ideas is a line from home, nearest and best first; a place's page is the same answer and line as an event's
await step('ideas: places to go any day', async () => {
  await tap('#tabs [data-tab=ideas]', .5, .5, 1500); is('the Ideas tab', await js('location.hash'), '#ideas'); await shot('08d-ideas');
  yes('3.10: the farm stands above the curved line: ' + await js('Math.round((g => 260 - g.y - .7 * g.h)(skyGeo(412, 260)))') + ' px of it', await js('(g => 260 - g.y - .7 * g.h)(skyGeo(412, 260))') >= 45);
  { const rows = JSON.parse(await js('JSON.stringify([...document.querySelectorAll("#view ol.th li")].slice(0, 8).map(e => e.innerText))')), q = rows.filter(t => /quiet/i.test(t)).length; yes('3.10: “quiet” isn’t said on row after row: ' + q + ' of ' + rows.length + ' · ' + (await text('#view .in > .s') ?? ''), rows.length > 0 && q <= rows.length * .7); }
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
  yes('back from the page: “Did you get tickets?”', await until('!!document.querySelector("#bookask")', 6000)); await shot('32-did-you-get-tickets');
  yes('3.16: …with Yes, save them beside Yes: ' + await text('#bookask'), await has('#bookask [data-sv]')); await tap('#bookask [data-act=bkyes]:not([data-sv])', .5, .5, 1300);
  { const s = () => js('[...document.querySelectorAll("#panel .th .st")].find(e => e.querySelector("[data-act=tix]"))?.innerText.replace(/\\s+/g, " ") ?? ""'); yes('3.16: booked, the same place on the line asks for the tickets: ' + await s(), /Save your tickets/.test(await s())); await shot('32b-save-your-tickets'); await tap('#panel .th [data-act=tix]', .5, .5, 1100); yes('…one tap, and it’s their page', await js('FE.S.info === "tix"')); await shot('32c-ways-to-save'); await tap('#panel [data-act=tixadd][data-k=app]', .5, .5, 900); if (await has('#panel [data-act=tixadd][data-k=wallet]')) await tap('#panel [data-act=tixadd][data-k=wallet]', .5, .5, 800); else { await js('(S.tixForm = "wallet", paintSheet())'); await wait(600); } yes('3.16: Google Wallet: what it can’t do, and what works', /doesn’t let another app open one ticket/.test(await body())); await shot('32d-from-google-wallet'); await js('FE.back()'); await wait(700); }
  yes('…yes marks it booked and plans it too', await js(`(() => { const r = FE.S.events.find(x => x.id === ${S1}); return FE.S.book[D.seriesOf(r)]?.s === "booked" && Object.values(FE.S.plans).some(p => p.ref === r.id && p.st?.booked); })()`));
  yes('…and the page says so: ' + await pair() + ' · ' + await text('#panel .say'), /booking|booked|tickets?/i.test(await pair()) && /You’re going/.test(await text('#panel .say') ?? ''));
  const undo = `(() => { const r = FE.S.events.find(x => x.id === ${S1}); delete FE.S.book[D.seriesOf(r)]; FE.S.bookTry = null; for (const [k, p] of Object.entries(FE.S.plans)) if (p.ref === r.id) planBack(k); FE.paint(); })()`;   // 3.7: undone, as if never planned (Not going would keep it, booked)
  await js(undo); await wait(700);   // as it was, for the book-ahead step
  if (!(await js('!!FE.S.open'))) await open(`FE.openSheet(${S1})`); await tap('#panel .bar [data-act=plan]', .5, .5, 1300); await js('FE.S.pnl && FE.back()');
  yes('planned first: its next step is the tickets, with the button: ' + await js('document.querySelector("#panel .dot")?.closest(".st")?.innerText.replace(/\\s+/g, " ")'), /Get the tickets/.test(await js('document.querySelector("#panel .dot")?.closest(".st")?.innerText') ?? '') && await has('#panel .st [data-act=entry], #panel .two [data-act=entry]'));
  await js(undo); await wait(500);
  // a sign-up that opens later, and nothing to book: each says so in the same place (that one not a button)
  const lego = await js('(() => { const t = D.dayOf(Date.now()); return FE.S.events.find(r => /^LEGO/.test(r.title) && r.day === t + 4)?.id ?? null; })()');
  if (lego) { await open(`FE.openSheet(${JSON.stringify(lego)})`); const w = await body(); yes('a sign-up that opens later says when: ' + (w.match(/Now .{0,120}|9:00 .{0,60}/) ?? [w.slice(0, 200)])[0], /9:00 \w+ \d+ Sign.up opens|opens .{0,40}9 AM/i.test(w)); await shot('31b-sign-up-opens-later'); }
  await open(`FE.openSheet(FE.S.events.find(r => /^Test Storytime/.test(r.title) && r.day > FE.today()).id)`); t = await pair(); yes('nothing to book says so, in the same place, not a button: ' + t, /^(DIV|SPAN) Free, just show up \| BUTTON Directions/.test(t));
  // 3.14: a place that's shut that day: the gold button plans the next day it works (or shows one like it that's open), and lands on that day
  { const s = JSON.parse(await js(`JSON.stringify((() => { for (let d = FE.today(); d < FE.today() + 7; d++) for (const p of placesOn()) if (statusWords(p, d).k === 'shut' && nextGood(p, d) && !S.plans[planIdOf('idea', p.id, d)]) return { id: p.id, d }; return null; })())`));
    yes('3.14: a place that’s shut one of these days', !!s); if (s) { await js(`(S.iday = ${s.d}, openIdea('${s.id}'))`); await wait(900); await shot('27g-place-shut'); const bar = await text('#panel .bar'); yes('…its gold button plans the next day it works: ' + bar, /Plan (tomorrow|\w+day)/.test(await text('#panel .bar .sp') ?? ''));
      await tap('#panel .bar .sp > .btn', .5, .5, 1000); yes('…and the page is on that day, planned: ' + await text('#panel .say'), await js(`S.iday > ${s.d} && !!S.plans[planIdOf('idea', '${s.id}', S.iday)]`) && /Get ready/.test(await text('#panel .bar') ?? '')); await shot('27h-place-shut-planned'); await js(`planBack(planIdOf("idea", "${s.id}", S.iday))`); await js('for (let i = 0; i < 4 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back()'); await wait(500); } }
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
await step('you and the little one', async () => {
  const d4 = await js('D.dayOf(Date.now()) + 4'); await tab('today', 500); await wday(d4, 1000); if (!/You two/.test(await text('#view [data-act=who]') ?? '')) await js(`FE.ACTS.mode({ dataset: { m: 'kid', d: '${d4}' } })`);
  await tap('#view [data-act=who]', .5, .5, 900); await tap('#pnl [data-act=kidset]', .5, .5, 1200); yes('his details have a page', await js('FE.S.info === "kid" && !!document.querySelector("#panel .gr svg")')); await shot('12e0-his-details'); await tap('#panel [data-act=kidname]', .5, .5, 1000); yes('…with his name and birth month in a panel', await has('#pnl #kname'));
  const born = await js('(() => { const P = D.partsOf(D.dayOf(Date.now()) - 365); return [String(P.month).padStart(2, "0"), String(P.year)]; })()');
  await js(`(() => { document.getElementById('kname').value = 'Test'; document.getElementById('kmon').value = '${born[0]}'; document.getElementById('kyear').value = '${born[1]}'; })()`);
  await tap('#pnl [data-act=kidkeep]', .5, .5, 1200); is('kept on the phone', await js('FE.S.prefs.kid && [FE.S.prefs.kid.name, FE.S.prefs.kid.born]'), ['Test', born[1] + '-' + born[0]]);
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
  await openSettings(); await tap('#fives [data-k=wtaps]', .5, .5, 1200);
  is('2.4: the widget page: how it looks now, and what each spot opens', [await has('#panel .wgr1 img, #panel .wgp .wgb .big'), await count('#panel .sec [data-act=wtapfor]')], [true, 4]); await shot('26a-widget-page');
  // 3.3: the cover over the emails has five looks: the one picked here is what the widget is handed (with the emails on the widget)
  await js('FamilyAndroid.mailSet(JSON.stringify({ on: true })); FE.paint()'); await wait(800); await tap('#panel [data-opt=wshut] .row, #panel [data-opt=wshut]', .5, .5, 900); await tap('#pnl [data-act=wshutset][data-v=night]', .5, .5, 1500);
  const shut = FAKE ? JSON.parse(await js('window.__widget ?? "null"'))?.shut : model()?.shut; is('3.3: the cover’s look, Night, picked here, is what the widget is handed', shut, 'night');
  await js('FE.ACTS.wshutset({ dataset: { v: "frost" } }); FamilyAndroid.mailSet(JSON.stringify({ on: false })); FE.paint()'); await wait(600);
  await tap('#panel [data-act=wtapfor][data-k=wx]', .5, .5, 1200); if (await has('#panel [data-act=wtapall]')) await tap('#panel [data-act=wtapall]', .5, .5, 1200);
  if (!FAKE) yes('…the weather’s picker shows the phone’s apps, with their icons', await until('[...document.querySelectorAll("#panel img.appi")].some(i => i.complete && i.naturalWidth > 0)', 10000)); await shot('26b-widget-picker'); await back(); await back();
  await tap('#fives [data-k=knows]', .5, .5, 1000); const k = await body(); yes('2.4: Privacy lists what it keeps, and how to clear it', ['Events and places', 'Plans, ratings and notes', 'Your calendar', 'Tickets and photos', 'The map'].every(x => k.includes(x)) && await has('#panel [data-act=forgetask]')); await shot('26c-knows');
  await tap('#panel [data-act=forgetask]', .5, .5, 900); yes('…clearing everything asks first: ' + await text('#pnl h2'), /Clear everything\?/.test(await text('#pnl') ?? '') && await has('#pnl [data-act=forgetall]')); await back(); await back(); await back();
  if (FAKE) return;
  sh(`am start -n ${MAIN} -a app.blackmoor.familyevents.SHORTCUT --es page checkin`); await wait(1500); is('2.4: the Plan the week shortcut opens it', await js('FE.S.info'), 'checkin'); await back();
  sh(`am start -n ${MAIN} -a app.blackmoor.familyevents.SHORTCUT --es page pick`); await wait(1500);
  yes('…Pick for me opens Decide for the next open stretch (or says it’s all planned)', await js('FE.S.info === "decide" || /all planned/.test(document.getElementById("toast")?.textContent ?? "")')); await shot('26d-shortcut-pick'); await back();
  // 3.3: "Leave now" became the day's own "Leave at 10" (id leavenow, set by the widget's update), there only while today's plan is ahead
  const sc = sh(`dumpsys shortcut | grep -ioE 'id=(pick|leavenow|leave|week|link)[,} ]' | sort -u || true`), on = k => new RegExp('id=' + k + '[,} ]', 'i').test(sc), ahead = await js('(() => { const n = Date.now(); return FE.widgetModel().lead.some(o => o.k === "plan" && o.d === FE.today() && o.lv > 0 && n < Math.max(o.st, o.lv)); })()');
  yes('…and the app icon offers Pick for me, Plan the week and Add from a link, and Leave at only while today’s plan is ahead (' + (ahead ? 'one is' : 'none is') + '): ' + sc.trim().split(/\s+/).join(' '), ['pick', 'week', 'link'].every(on) && !on('leave') && on('leavenow') === ahead);
});

// 3.0: Home gives one answer with two more behind it; Another moves on without losing the first
await step('three picks, one at a time', async () => {
  await tab('today'); const n = await count('#deck > *'); yes('3.10: four to eight picks at the top of Home, one in view (it was two or three): ' + n, n >= 4 && n <= 8); await shot('12f-three-picks');
  const mix = JSON.parse(await js(`JSON.stringify((() => { const t = FE.today(), o = [], same = x => (x.r ? D.seriesOf(x.r) : x.p.id); for (let d = t; d < t + 7; d++) { const all = dayRank(d).out.length, L = picksFor(d, 8), k = new Set(L.map(x => (x.r ? 'e' + x.r.kind : x.p.c))); o.push({ all, n: L.length, twice: new Set(L.map(same)).size !== L.length, kinds: k.size, ev: L.some(x => x.r), can: dayRank(d).out.some(x => x.r && x.s >= 16), top: same(picksFor(d, 1)[0] ?? { p: { id: '-' } }) }); } return o; })())`));
  yes('3.10: all week, when ten things or more fit a day, its picks are at least six, of three kinds or more, none twice, an event among them when one fits: ' + mix.map(o => o.n + ' of ' + o.all + ', ' + o.kinds + ' kinds').join(' | '), mix.some(o => o.all >= 10) && mix.every(o => !o.twice && (o.all < 10 || (o.n >= 6 && o.kinds >= 3)) && (!o.can || o.ev || o.n < 5)));
  yes('3.10: …and what was first on Home counts less the next days (12, 8, 4), and the picks take turns: ' + new Set(mix.map(o => o.top)).size + ' different firsts in seven days', await js(`(() => { const t = FE.today(), a = picksFor(t + 1, 1)[0]; if (!a) return false; const k = sameAs(a), at = d => dayRank(t + 1).out.find(o => sameAs(o) === k).s, was = S.led; S.led = {}; const s0 = at(); S.led = { [k]: t }; const s1 = at(); S.led = { [k]: t - 2 }; const s3 = at(); S.led = was; return Math.round(s0 - s1) === 12 && Math.round(s0 - s3) === 4; })()`) && new Set(mix.map(o => o.top)).size >= 3);
  // run late in the evening, Home is about tomorrow until he asks for today (tab() in lib.mjs asks, so everything else here works at any hour)
  if (await js('clock() >= Math.max(BED() + 30, 1200) && !outingNow()')) { await js('(() => { FE.S.nightx = null; FE.paint(); })()'); await wait(500); yes('3.0: after bedtime, Home is about tomorrow: ' + await text('#view .in .k'), /Before you go to bed/.test(await body())); await shot('12f0-after-bedtime'); await tab('today'); }
  if (n > 1) { const h0 = await text('#view .big'); await tap('#view [data-act=nxanother]', .5, .5, 1100); const h1 = await text('#view .big'); yes('Another shows the next: ' + h0 + ' → ' + h1, !!h1 && h1 !== h0);
    for (let i = 1; i < n; i++) await tap('#view [data-act=nxanother]', .5, .5, 1000); is('…and round to the first again', await text('#view .big'), h0); }
  await tap('#view [data-act=dial]', .5, .5, 1100); yes('3.0: a tap on the hill says how much of the day is left: ' + (await body()).slice(0, 140), await has('.dial .mid')); await shot('12f2-the-dial'); await back();
});

// 3.12 (asked for 29 Dec: "Go with your pick, and implement the other three you drew as well"; "The stuff under "everything else" can go away,
// just make sure their functionality ... still is inside the app"; "The "plan a day" and "keep today empty" can stay, just make them better and
// not shoved at the bottom"): Home four ways, the three buttons right under the pick in all of them, her shift on every day, and one answer
await step('home, four ways', async () => {
  await js('FE.S.tips.on ? (FE.ACTS.toff({ dataset: {} }), 1) : 0'); await clean(); const t = await js('FE.today()'), was = await js('JSON.stringify(FE.S.off)'); await js(`(() => { for (const k of Object.keys(FE.S.off)) delete FE.S.off[k]; FE.S.off[${t + 3}] = { at: 1 }; FE.S.off[${t + 4}] = { at: 1 }; FE.S.hday = null; delete FE.S.prefs.hstyle; FE.paint(); })()`); await tab('today', 1200);
  is('it opens as the week on a hill', [await js('homeKind()'), await count('#view .hhl [data-act=hday]')], ['hill', 7]); await shot('60-home-hill'); await js('scrollTo(0, 620)'); await shot('60b-home-hill-down', 500);
  yes('the open day’s light is behind its number, not beside it', await js('(() => { const b = document.querySelector("#view .hhl .on"), r = b.getBoundingClientRect(), c = getComputedStyle(b, "::before"), w = parseFloat(c.width); return Math.abs(parseFloat(c.left) + parseFloat(c.marginLeft) - (/matrix/.test(c.transform) ? w / 2 : 0) + w / 2 - r.width / 2) < 2; })()'));
  // the days she works that are kept free say so, in words and on the line; after her last shift nothing is called off
  const lab = JSON.parse(await js('JSON.stringify([...document.querySelectorAll("#view .hhl button")].map(e => [+e.dataset.d - FE.today(), e.getAttribute("aria-label"), e.className]))'));
  yes('each day on the line says what she does: ' + lab.map(x => x[1]).join(' | '), lab.every(([i, l, c]) => ([3, 4].includes(i) ? /works/.test(l) && /kept free/.test(l) && /work/.test(c) : i > 4 ? /aren’t out yet/.test(l) && /unk/.test(c) : !/works/.test(l))));
  await tap(`#view .hhl [data-d="${t + 3}"]`, .5, .5, 1000); yes('a work day kept free, opened, says her shift first: ' + await text('#hday'), /kept free Test works 7 to 4\./.test(await text('#hday') ?? '') && await has('#hday [data-act=ounfree]')); await shot('60c-kept-free-day');
  yes('the first words name her days off, then what’s kept free: ' + await text('#view .wks') + ' · ' + await text('#view .wks.s'), /^Test’s off /.test(await text('#view .wks') ?? '') && /^Kept free: /.test(await text('#view .wks.s') ?? ''));
  await tap(`#view .hhl [data-d="${t + 2}"]`, .5, .5, 1000); if (await has('#hday [data-act=hplan]')) { const h = await text('#hday h3'); await tap('#hday [data-act=hplan]', .5, .5, 1300); yes('Plan that day opens its page, with the same idea first: ' + h + ' → ' + await text('#view .big'), h.includes(await text('#view .big'))); await back(); }
  // one answer: the day the pick at the top is for has that pick
  yes('the week gives the day at the top the same answer', await js(`(() => { const o = picksFor(${t + 1}, 1)[0], h = FE.S.htop; if (!o) return true; FE.S.htop = o; const e = weekBest(${t + 1}, 6)[0]; FE.S.htop = h; return e.top === true && e.o.key === o.key; })()`));
  yes('Later is in the order it happens', await js('(L => L.every((o, i) => !i || o.d > L[i - 1].d || (o.d === L[i - 1].d && o.m >= L[i - 1].m)))(laterItems(FE.today() + 7))'));
  // the four, picked where they're picked, each with the three buttons right under the pick's own, and nothing off the side
  for (const [k, name] of [['tidy', 'Tidy'], ['one', 'One screen'], ['boxes', 'Boxes'], ['hill', 'The hill']]) {
    await openSettings(); await tap('#panel [data-act=optpg][data-k=look]', .5, .4, 1000); await tap(`#homes [data-v=${k}]`, .5, .4, 1000); if (k === 'tidy') { await shot('61-look-homes'); is('Look shows all four', await count('#homes svg'), 4); } await tab('today', 1200);
    const o = JSON.parse(await js(`JSON.stringify((() => { const W = innerWidth, r = e => e?.getBoundingClientRect(), g = r(document.querySelector('#view .btn.go')), b = [...document.querySelectorAll('#view .b3 button')], B = b.map(r), off = [...document.querySelectorAll('#view :is(button, .bx, h3, .big, p)')].filter(e => { const q = r(e); return q.width && !e.closest('.deck, .gr') && !e.matches('.hit') && (q.right > W + 1 || q.left < -1); }).length; return { k: homeKind(), acts: b.map(e => e.dataset.act), gap: Math.round(B[0].top - g.bottom), tall: B.every(q => q.height >= 44 && q.width >= 80), off, screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), else: /Everything else|Make it easy|Low on energy\?/.test(document.querySelector('#view').innerText), her: !!document.querySelector('#view [data-act=offdays]') }; })())`));
    yes(name + ': the three buttons are right under the pick’s, big enough, and nothing is off the side: ' + JSON.stringify(o), o.k === k && o.acts.join() === 'mysat,oneone,ofree' && o.gap >= 6 && o.gap <= 40 && o.tall && !o.off && !o.else && o.her);
    if (k === 'one') { const n = await js(`(() => { const u = FE.S.prefs.setup; FE.S.prefs.setup = 'done'; FE.paint(); const n = +(document.documentElement.scrollHeight / innerHeight).toFixed(2); if (u == null) delete FE.S.prefs.setup; else FE.S.prefs.setup = u; return n; })()`); yes('…and One screen is one screen: ' + n, n <= 1.02); await js('FE.paint()'); }
    if (k === 'tidy') { const L = JSON.parse(await js('JSON.stringify([...document.querySelectorAll("#view .st.dy")].map(e => e.innerText.replace(/\\s+/g, " ")))')); yes('…and in Tidy’s list the days kept free share a row and say her shift: ' + L.join(' | '), L.some(x => /Kept free, on purpose/.test(x) && /Test works both days\./.test(x)) && L.some(x => /Test’s off\./.test(x))); }
    await shot('62-home-' + k); await js('scrollTo(0, 640)'); await shot('62b-home-' + k + '-down', 500); await js('scrollTo(0, 0)');
    if (k === 'one') { await tap('#view [data-act=hmore]', .5, .5, 1000); is('…with the rest of the week a tap away', await count('#view .hhl [data-act=hday]'), 7); await tap('#view [data-act=nxanother]', .5, .5, 1000); await js('FE.S.hmore = false; FE.S.nextI = 0; FE.paint()'); }
  }
  // the light look and big paintings: one picture each
  for (const k of ['hill', 'boxes', 'one', 'tidy']) { await js(`FE.S.prefs.hstyle = '${k}'; FE.ACTS.look({ dataset: { k: 'light' } }); scrollTo(0, 0)`); await shot('63-light-' + k, 1000); await js('scrollTo(0, 640)'); await shot('63b-light-' + k + '-down', 500); } await js('delete FE.S.prefs.hstyle; FE.ACTS.look({ dataset: { k: "dark" } }); scrollTo(0, 0)');
  // Empty today, there and back
  await tap('#view .b3 [data-act=ofree]', .5, .5, 1200); yes('3.13: Empty today empties Home: ' + await text('#empty'), await js(`keptFree(${t})`) && /^Today’s empty, on purpose/.test(await text('#empty') ?? '') && !await has('#view .deck') && !await has('#view [data-act=mysat]') && !await has('#view .hhl')); await shot('65-empty-day');
  yes('…and nothing reminds you of anything that day', await js(`quietDay(${t}) && briefOf(${t}) === null && !nudgesOf().some(x => D.dayOf(x.at) === ${t})`)); await tap('#view [data-act=ounfree]', .5, .5, 1000); yes('…and Plan something after all brings it back', !await js(`keptFree(${t})`) && await has('#view .deck'));
  // Kids eat free, the one thing under Everything else that was nowhere else
  const dd = await js('FE.S.events.find(r => r.deal && /eat/i.test(r.title) && r.day >= FE.today())?.day ?? null'); if (dd != null) { await js(`FE.ACTS.allday({ dataset: { d: '${dd}' } })`); await wait(1000); yes('Kids eat free is in Find, on its day: ' + await text('#deals'), /Kids eat free/.test(await text('#deals') ?? '')); await tap('#deals [data-act=open]', .5, .5, 1000); yes('…and opens', await js('!!find(FE.S.open)?.deal')); await shot('64-kids-eat-free'); await back(); } else skip('no Kids eat free in the stand-in');
  await js(`(() => { for (const k of Object.keys(FE.S.off)) delete FE.S.off[k]; Object.assign(FE.S.off, JSON.parse(${JSON.stringify(was)})); store.set('off', FE.S.off); resetFind(); FE.paint(); })()`); await tab('today', 400);
});

// 3.13 (asked for 29 Dec: "I do want to keep the "low energy" functionality, so improve on it and what it does"; "Sounds good, pull the trigger
// on all of it"): Home is a shorter day until tomorrow, three ways; easy means easy; ideas for home suit the age; nothing is ever sent by the app
await step('a low-energy day, three ways', async () => {
  await js('FE.S.tips.on ? (FE.ACTS.toff({ dataset: {} }), 1) : 0'); await clean(); const t = await js('FE.today()'), keep = await js('JSON.stringify({ o: FE.S.off, p: FE.S.plans, kid: FE.S.prefs.kid ?? null })');
  await js(`(() => { for (const k of Object.keys(FE.S.off)) delete FE.S.off[k]; for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; delete FE.S.prefs.lowstyle; FE.S.prefs.kid = { ...(FE.S.prefs.kid ?? {}), born: D.partsOf(${t} - 480).year + '-' + String(D.partsOf(${t} - 480).month).padStart(2, '0') }; FE.paint(); })()`); await tab('today', 1000);
  await tap('#view .b3 [data-act=oneone]', .5, .5, 1300);
  yes('one tap, and Home is a shorter day: ' + await text('#view .lowt') + ' · ' + await text('#view .big'), await js('lowOn() && !FE.S.info') && /Low energy, just for today/.test(await text('#view .lowt') ?? '') && /^(Just until|An hour|Two|.* to bedtime|That’s the day)/.test(await text('#view .big') ?? '')); await shot('66-low-stay-in');
  is('it starts at Stay in, with nothing to answer first', await text('#view .seg [aria-pressed=true]'), 'Stay in');
  yes('no pick, no week and no button to choose how it looks: the page is only the day', !await has('#view .deck') && !await has('#view .hhl') && !await has('#view .b3') && !await has('#view [data-act=lowstyle]') && !/Settings, Look|One at a time|A countdown/.test(await text('#view')));
  yes('one idea, and what you’d be doing: ' + await text('#lowi'), /You: (lying|sitting) down\./.test(await text('#lowi') ?? '') && await has('#lowi [data-act=lowgo]')); const a = await text('#lowi h3'); await tap('#lowi [data-act=lownext]', .5, .5, 800); yes('…Another is another one: ' + a + ' → ' + await text('#lowi h3'), a !== await text('#lowi h3'));
  await tap('#lowi [data-act=lowgo]', .5, .5, 800); yes('…and We’re doing it says that’s enough: ' + await text('#lowi'), /That’s enough for now\./.test(await text('#lowi') ?? '') && !await has('#lowi [data-act=lowgo]'));
  // the ideas suit the age, at every age; those for lying down hold nothing small, hot, wet, high or to eat
  const ages = JSON.parse(await js(`JSON.stringify([[8, 10], [14, 10], [16, 18], [30, 10], [60, 10], [null, 10]].map(([m, h]) => { const P = D.partsOf(${t}), was = FE.S.prefs.kid, y = P.year * 12 + P.month - 1 - (m ?? 0); FE.S.prefs.kid = { born: m == null ? undefined : Math.floor(y / 12) + '-' + String(y % 12 + 1).padStart(2, '0') }; const L = homeIdeas(), n = monthsOld(${t}); FE.S.prefs.kid = was; return { m, n: L.length, ok: L.every(o => o.id === 'rest' || o.id === 'warm' || o.id === 'nothing' || (n == null ? o.a <= 18 : n >= o.a && n < o.b)), movie: L.some(o => o.id === 'movie') }; }))`));
  yes('ideas for home go by age, and no movie before two and a half: ' + ages.map(o => (o.m ?? 'no age') + ': ' + o.n).join(', '), ages.every(o => o.n >= 3 && o.ok && (!o.movie || o.m >= 30)));
  const risky = JSON.parse(await js('JSON.stringify(HOMEIDEAS.filter(o => /water|bath|cook|oven|stove|climb|bead|coin|marble|button|balloon|string|small|grape|snack/i.test(o.n + " " + o.say)).map(o => o.n))')); is('…and none has anything small, wet, hot or high', risky, []);
  // more and less
  await tap('#view .seg [data-v=out]', .5, .5, 1000); const out = JSON.parse(await js(`JSON.stringify(easyOuts().map(o => { const v = visitOfPick(o); return { n: titleOf(o), dr: v.dr, act: o.r ? D.actOf(o.r, aboutOf(o.r)).n : o.p.act[0], book: !!(o.r && bookSoon(o.r)), crowd: o.r ? crowd(o.r).level : 0 }; }))`));
  yes('One easy outing is close, sitting down, not busy and nothing to book: ' + (out.map(o => o.n + ' ' + o.dr + ' min').join(', ') || 'nothing today: ' + await text('#lowi')), out.every(o => o.dr <= 20 && o.act <= 1 && !o.book && o.crowd <= 1) && (out.length ? await has('#lowi [data-act=lowout]') : /Staying in counts|A drive for the nap/.test(await text('#lowi') ?? ''))); await shot('66b-low-outing');
  await tap('#view .seg [data-v=min]', .5, .5, 1000); yes('Bare minimum: the day in a few lines, and no ideas: ' + (await text('#view .th')), !await has('#lowi') && await count('#view .th li') <= 5 && /No ideas and no reminders until tomorrow/.test(await text('#view'))); await shot('66c-low-minimum');
  yes('nothing reminds you of anything today', await js(`quietDay(${t}) && !nudgesOf().some(x => D.dayOf(x.at) === ${t} && !/^Leave in/.test(x.title))`));
  // asking for help: the words, and the share screen's own; the app itself sends nothing
  await tap('#view .seg [data-v=in]', .5, .5, 900); const say = await text('#view .bxa p'); const sent = await js("askWords('in')"); yes('the text is ready: ' + say, !!say && say.includes(sent)); if (!FAKE) { await tap('#view .bxa', .5, .5, 2500); const top = sh('dumpsys activity activities | grep -m1 -i "ResumedActivity"'); yes('…and it opens the phone’s own share screen: ' + top.trim().slice(0, 120), /chooser|resolver|intentresolver/i.test(top)); await key('BACK', 1200); if (!/familyevents/.test(sh('dumpsys activity activities | grep -m1 -i "ResumedActivity"'))) await key('BACK', 1200); }
  // a plan already made: keep it, or move it
  const pid = await js(`(() => { const p = placesOn().find(p => placeDay(p, ${t} + 1, false)); const q = planOfPlace(p, ${t}, 1000, 1060); addPlan(q); FE.S.lowd = null; FE.paint(); return q.id; })()`); await wait(700);
  yes('a plan you’ve made is asked about once: ' + await text('#lowpl'), await has('#lowpl [data-act=lowkeep]') && /Today, still at/.test(await text('#lowpl') ?? '')); await shot('66d-low-with-a-plan');
  await tap('#lowpl [data-act=lowkeep]', .5, .5, 900); yes('…Keep it: ' + await text('#lowpl'), /Keeping it\./.test(await text('#lowpl') ?? '') && !await has('#lowpl [data-act=lowkeep]')); await js('FE.S.lowd = null; FE.paint()'); await wait(500);
  if (await has('#lowpl [data-act=lowmove]')) { await tap('#lowpl [data-act=lowmove]', .5, .5, 1200); yes('…Move it moves it to a later day: ' + await js('Object.values(FE.S.plans).map(p => p.day - FE.today()).join()'), await js(`Object.values(FE.S.plans).length === 1 && Object.values(FE.S.plans)[0].day > ${t}`)); } else skip('nowhere to move it this week'); await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; savePlans(); FE.paint()');
  // the two other ways, picked in Settings and nowhere else
  for (const [v, pic] of [['ideas', '67-low-one-at-a-time'], ['count', '67b-low-countdown']]) {
    await openSettings(); await tap('#panel [data-act=optpg][data-k=look]', .5, .4, 1000); await tap(`#lowstyle [data-v=${v}]`, .5, .5, 900); if (v === 'ideas') await shot('67c-look-low'); await tab('today', 1200); await shot(pic);
    if (v === 'ideas') { yes('One at a time: ' + await text('#view .lowt + .in h1'), /One of three/.test(await text('#view'))); for (let i = 0; i < 3; i++) await tap('#view [data-act=lownext]', .5, .5, 700); yes('…and after three, it stops: ' + await text('#view .lowt + .in h1'), /That’s all three/.test(await text('#view')) && !await has('#view [data-act=lownext]')); }
    else { yes('A countdown: only how long is left: ' + await text('.dial .mid'), /until/.test(await text('.dial .mid') ?? '') && !await has('#lowi')); await tap('#view [data-act=lowidea]', .5, .5, 900); yes('…with one easy idea, only when asked for', await has('#lowi')); }
  }
  await js('FE.ACTS.lowstyle({ dataset: { v: "day" } }); FE.ACTS.look({ dataset: { k: "light" } })'); await shot('68-low-light', 1000); await js('FE.ACTS.look({ dataset: { k: "dark" } })');
  const wide = await js('[...document.querySelectorAll("#view :is(button, .bx, h3, .big, p)")].filter(e => { const q = e.getBoundingClientRect(); return q.width && !e.closest(".gr") && !e.matches(".hit") && (q.right > innerWidth + 1 || q.left < -1); }).length'); is('nothing is off the side', wide, 0);
  await tap('#view .lowt [data-act=lowday]', .5, .5, 1200); yes('Turn off brings everything back', !await js('lowOn()') && await has('#view .b3') && await has('#view .hhl'));
  await js(`(() => { const k = JSON.parse(${JSON.stringify(keep)}); Object.assign(FE.S.off, k.o); Object.assign(FE.S.plans, k.p); if (k.kid) FE.S.prefs.kid = k.kid; else delete FE.S.prefs.kid; delete FE.S.prefs.lowstyle; store.set('off', FE.S.off); store.set('prefs', FE.S.prefs); savePlans(); FE.paint(); })()`); await tab('today', 400);
});

// 3.11 (asked for 29 Dec: her work days are to be "more apparent, and not something I have to discover alone, through text"): each day's
// second line opens with her, in one spot, whatever else the day holds; her days off are lit and have a house on the hill; and a day after
// her last shift isn't called off. The two made-up shifts are in three and four days (her work days, above)
await step('our week: her work days and days off', async () => {
  await clean(); await js('FE.readCalendar().then(() => FE.paint())'); await wait(900); const t = await js('FE.today()'), d3 = t + 3, d4 = t + 4;
  // one of them kept free, the other with a plan: both used to hide her shift
  await js(`(() => { FE.S.off[${d3}] = { at: Date.now() }; const r = FE.S.events.find(r => r.day === ${d4} && !r.deal && r.start >= 0 && r.start < 1100); addPlan(planOfEvent(r)); FE.paint(); })()`); await tab('plan', 1000);
  const R = JSON.parse(await js(`JSON.stringify([...document.querySelectorAll('#view .wd')].slice(0, 7).map(e => { const b = e.getBoundingClientRect(), p = e.querySelector('h3 + p'), i = e.querySelector('.hi')?.getBoundingClientRect(), q = p?.getBoundingClientRect(); return { h: e.querySelector('h3').innerText, p: (p?.innerText ?? '').replace(/\\s+/g, ' ').trim(), x: i && Math.round(i.left + i.width / 2 - b.left), y: i && Math.round(i.top + i.height / 2 - q.top), lit: [...document.querySelectorAll('#view .dlit')].indexOf(e.closest('.dlit')), hit: Math.round(e.querySelector('.hit').getBoundingClientRect().height) }; }))`)), say = R.map(o => o.p);
  yes('a work day kept free says her shift: ' + R[3].h + ' / ' + say[3], /Kept free/.test(R[3].h) && /^Test works 7 to 4\./.test(say[3])); yes('…and one with a plan says it first: ' + R[4].h + ' / ' + say[4], !/Open|until/.test(R[4].h) && /^Test works 7 to 4\. /.test(say[4]));
  yes('every day’s second line opens with her: ' + say.map(x => x.slice(0, 24)).join(' | '), say.slice(0, 3).every(x => /^Test’s off\./.test(x)) && /^Test’s shifts aren’t out yet\./.test(say[5]) && /^Not out yet\./.test(say[6]));
  is('…beside a small picture, in the same spot every day', [new Set(R.map(o => o.x)).size, Math.max(...R.map(o => o.y)) - Math.min(...R.map(o => o.y)) <= 1, R.every(o => o.y >= 6 && o.y <= 16)], [1, true, true]);
  is('her days off share one lit panel, and nothing else is lit', R.map(o => o.lit), [0, 0, 0, -1, -1, -1, -1]);
  const G = JSON.parse(await js(`JSON.stringify((() => { const g = document.querySelector('#view .gr'), hs = [...g.querySelectorAll('.hs')].map(e => e.getBoundingClientRect()), W = innerWidth, b = (r => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })), mb = document.querySelector('#view .mb').getBoundingClientRect(), q = document.querySelector('#view .qb').getBoundingClientRect(), n = document.createRange(); n.selectNodeContents(document.querySelector('#view .hh h1')); const h = n.getBoundingClientRect(); return { hs: hs.map(r => Math.round(r.left + r.width / 2)), dots: g.querySelectorAll('svg path[stroke-dasharray]').length, say: document.querySelector('#view .isay').innerText, mb: document.querySelector('#view .mb').innerText.trim(), clear: [mb.right <= q.left, h.right <= mb.left, Math.abs(mb.top - q.top) < 1, mb.height >= 44, q.right <= W], order: hs.every((r, i) => !i || r.left > hs[i - 1].right) }; })())`));
  yes('a house on the hill for each day off after today, and dots where her schedule isn’t out: ' + G.hs.join(', '), G.hs.length === 2 && G.order && G.dots === 1); yes('the sentence at the top names them: ' + G.say, /Test’s off today, Friday and Saturday\.$/.test(G.say.replace(/\s+/g, ' ')));
  is('the Month button beside the ?, clear of the name', [G.mb, ...G.clear], ['Month', true, true, true, true, true]); await shot('12m-our-week-311', 2600);
  // lit is lit: the panel stands out from the page beside it, in every look
  const lit = async () => { const b = JSON.parse(await js(`JSON.stringify((() => { const a = document.querySelector('#view .dlit').getBoundingClientRect(), w = [...document.querySelectorAll('#view .wd')][3].getBoundingClientRect(), k = devicePixelRatio; return [[20, a.top + 60], [20, w.top + 60], [4, a.top + 60]].map(p => p.map(v => Math.round(v * k))); })())`)), P = await pixels(Math.max(...b.map(q => q[1])) + 6); return b.map(([x, y]) => LUM(P.at(x, y))); };
  for (const k of ['dark', 'light', 'phone']) { await js(`FE.ACTS.look({ dataset: { k: '${k}' } })`); await js('document.querySelector("#view .hrsl").scrollIntoView({ block: "center" })'); await wait(900); const [a, b, c] = await lit(); yes(`a day off is brighter than a work day, and than the page beside it (${k}): ` + [a, b, c].map(v => v.toFixed(3)).join(', '), a > b + .012 && a > c + .012); await shot('12m-lit-' + k, 100); }
  await js('FE.ACTS.look({ dataset: { k: "dark" } })'); await js(`delete FE.S.off[${d3}]; saveOff()`); await clean();
});

// 3.11: OUR MONTH ("the ability to see up to 4 weeks out, not just 1 week"), the three ways it was drawn, all in it ("I like it all")
await step('our month', async () => {
  await clean(); await js('FE.readCalendar(); delete FE.S.prefs.mstyle; store.set("prefs", FE.S.prefs)'); await tab('plan', 900); const t = await js('FE.today()'), d3 = t + 3, h1 = () => text('#view h1');
  await tap('#view [data-act=month]', .5, .5, 1100); is('a tap on Month: Our month, a calendar first', [await h1(), await js('location.hash'), await count('#view .mg')], ['Our month', '#plan', 1]); await shot('12n-month-calendar', 2600);
  const C = JSON.parse(await js(`JSON.stringify([...document.querySelectorAll('#view .md[data-d]')].map(e => { const r = e.getBoundingClientRect(), u = e.querySelector('u')?.getBoundingClientRect(); return { d: +e.dataset.d - FE.today(), k: ['work', 'off', 'unk'].find(k => e.classList.contains(k)) ?? '', w: (e.querySelector('s')?.innerText ?? '').replace(/\\s+/g, ' '), hs: !!e.querySelector('.hs'), l: Math.round(r.left), b: Math.round(r.right), h: Math.round(r.height), u: u ? [Math.round(u.left - r.left), Math.round(r.right - u.right)] : null, say: e.getAttribute('aria-label') }; }))`)), by = new Map(C.map(o => [o.d, o]));
  yes('four weeks from today, and the rest of the last row: ' + C.length + ' days', by.has(0) && by.has(27) && !by.has(-1) && C.length < 35); yes('Sunday to Saturday, each day of the week under itself', C.every(o => !by.has(o.d + 7) || by.get(o.d + 7).l === o.l) && C.every(o => o.l >= 0 && o.b <= 9999) && await js(`document.querySelector('#view .mg > i').innerText`) === 'Sun');
  is('her two work days, with the hours', C.filter(o => o.k === 'work').map(o => [o.d, o.w]), [[3, '7 to 4'], [4, '7 to 4']]); is('off is only what her schedule says: today and the next two', C.filter(o => o.k === 'off').map(o => o.d), [0, 1, 2]);
  yes('…and every day after her last shift is “not out yet”, never off: ' + by.get(20).say, C.filter(o => o.d > 4).every(o => o.k === 'unk' && !o.hs && /shifts aren’t out yet/.test(o.say))); yes('every day is easy to hit', C.every(o => o.b - o.l >= 44 && o.h >= 44));
  yes('the sentence: ' + await text('#view .isay'), /^Three days off\. Today through Saturday\.$/.test(await text('#view .isay')));
  // a day tapped opens under the calendar, on the screen, with its hours and what can be done
  await tap(`#view .md[data-d="${d3}"]`, .5, .5, 1200); const day = await text('#mday'); yes('a work day, opened: ' + day, /Test works 7 to 4\./.test(day) && /Family time/.test(day)); yes('…on the screen, over the tabs', await js(`(() => { const r = document.querySelector('#mday .wd').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight - 130; })()`)); await shot('12n-month-day');
  await tap('#mday [data-act=whours]', .5, .5, 900); yes('…its family time, to drag', await has(`#pnl .win[data-d="${d3}"]`)); await back(); is('Back keeps the month and its day', [await h1(), await js('FE.S.mday')], ['Our month', d3]);
  await tap(`#view .md[data-d="${t + 20}"]`, .5, .5, 1200); const far = await text('#mday'); yes('three weeks out: ' + far, /Test’s shifts aren’t out yet\./.test(far) && !/off\b/.test(far)); await tap('#mday [data-act=oplan]', .5, .5, 1500);
  if (await has('#mday [data-act=oook]')) { await shot('12n-month-plan'); await tap('#mday [data-act=oook]', .5, .5, 1300); yes('Plan something, then Plan it: ' + await text('#mday h3'), await js(`plansOn(${t + 20}).length`) === 1 && await has(`#view .md[data-d="${t + 20}"] .pd:not(.so)`)); } else yes('…or it says nothing fits: ' + await text('#mday'), /Nothing fits/.test(await text('#mday')));
  await tap(`#view .md[data-d="${t + 1}"]`, .5, .5, 1000); await tap('#mday [data-act=ofree]', .5, .5, 1000); yes('Keep it free, right there: ' + await text('#mday'), await js(`keptFree(${t + 1})`) && /Test’s off\./.test(await text('#mday')) && await has('#mday [data-act=ounfree]')); await tap('#mday [data-act=ounfree]', .5, .5, 900); is('…and planned after all', await js(`keptFree(${t + 1})`), false);
  await tap('#mday .hit', .5, .15, 1200); is('its row opens the whole day', await js('[FE.S.tab, FE.S.sel - FE.today()]'), ['today', 1]); await back(); is('Back: the month again, at that day', [await h1(), await js('FE.S.mday - FE.today()')], ['Our month', 1]);
  // the switch: hills
  await tap('#view .seg [data-v=hills]', .5, .5, 1000); is('Hills: one for each of four weeks, seven days on each', [await count('#view .mhl'), await count('#view .mhl [data-act=mday]'), await count('#view .mg')], [4, 28, 0]); yes('…each says how it stands: ' + (await js(`[...document.querySelectorAll('#view .mhh')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' | ')`)), /This week Shifts out through Monday \| .* Not out yet/.test(await js(`[...document.querySelectorAll('#view .mhh')].map(e => e.innerText.replace(/\\s+/g, ' ')).join(' | ')`))); await shot('12n-month-hills');
  const on = JSON.parse(await js(`JSON.stringify([...document.querySelectorAll('#view .mhl')].slice(0, 1).flatMap(h => { const s = h.querySelector('svg').getBoundingClientRect(), p = h.querySelector('path'), m = p.getScreenCTM(), n = p.getTotalLength(), L = Array.from({ length: 141 }, (_, i) => { const q = p.getPointAtLength(n * i / 140); return [q.x * m.a + m.e, q.y * m.d + m.f]; }); return [...h.querySelectorAll('.hs, em')].map(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, c = L.reduce((a, q) => (Math.abs(q[0] - x) < Math.abs(a[0] - x) ? q : a)); return Math.round(Math.abs(c[1] - y)); }); }))`)); yes('the houses and the dot sit on the line: off by ' + on.join(', ') + ' px', on.length === 3 && on.every(v => v <= 2));
  await tap(`#view .mhl [data-d="${d3}"]`, .5, .7, 1200); yes('a day tapped opens right under its hill, hours and all: ' + await text('#mday'), /Test works 7 to 4\./.test(await text('#mday')) && await js(`document.querySelector('#mday').closest('.mdc').previousElementSibling.contains(document.querySelector('#view .mhl [data-d="${d3}"]'))`)); await shot('12n-month-hills-day'); await tap(`#view .mhl [data-d="${d3}"]`, .5, .7, 900); is('…and a second tap closes it', await count('#mday'), 0);
  // the switch: days off
  await tap('#view .seg [data-v=days]', .5, .5, 1000); const L = await js(`[...document.querySelectorAll('#view .ms')].map(e => e.querySelector('p, h3').innerText.replace(/\\s+/g, ' '))`); yes('Days off: ' + L.join(' | '), /^Today .+ to Sat/.test(await text('#view .ms.off h3')) && /Works two days/.test(await text('#view .ms.work')) && /Shifts aren’t out yet/.test(await text('#view .ms.unk'))); await shot('12n-month-days');
  await tap('#view .ms.off [data-act=mopen]', .4, .5, 900); is('a stretch opens to its days', await count('#view .msd .wd'), 3); await tap('#view .ms.work [data-act=mopen]', .4, .5, 900); is('…and a stretch of work to its hours, each to change', await count('#view .ms.work [data-act=whours]'), 2); await shot('12n-month-days-open');
  await tap('#view .ms.off [data-act=mopen]', .4, .5, 900); await tap('#view [data-act=orun]', .5, .5, 1000); yes('Keep them free: ' + await text('#toast'), await js(`[0, 1, 2].every(i => keptFree(FE.today() + i))`)); await tap('#toast button', .5, .5, 900); yes('…and Undo', await js(`[0, 1, 2].every(i => !keptFree(FE.today() + i))`));
  // it opens the way it was left, and her days off from Home don't change that
  await tap('#view .seg [data-v=hills]', .5, .5, 900); await tap('#view [data-act=mweek]', .5, .5, 900); is('Week: Our week again', await h1(), 'Our week'); if (!FAKE) { await wait(4000); sh(`am force-stop ${PKG}`); await start(); await attach(); await loaded(); await tab('plan', 900); }
  await tap('#view [data-act=month]', .5, .5, 1000); is('it opens the way it was left, after the app was closed too', [await h1(), await count('#view .mhl')], ['Our month', 4]); await back(); is('Back: Our week', await h1(), 'Our week'); await back(); is('Back: Now', await js('FE.S.tab'), 'today');
  await js('FE.ACTS.offdays({ dataset: {} })'); await wait(800); is('her days off, asked for from Home: only them, and Our month still opens as hills', [await count('#view .mls'), await js('FE.S.prefs.mstyle')], [1, 'hills']);
  for (const k of ['light', 'phone']) { await js(`FE.ACTS.look({ dataset: { k: '${k}' } })`); for (const v of ['cal', 'hills', 'days']) { await js(`FE.ACTS.mstyle({ dataset: { v: '${v}' } }); scrollTo(0, 0)`); await shot('12o-' + k + '-' + v, 2600); } } await js('FE.ACTS.look({ dataset: { k: "dark" } }); delete FE.S.prefs.mstyle; store.set("prefs", FE.S.prefs)'); await clean(); await tab('today', 300);
});

// 2.2: Our week, day by day; "two ideas" on an open stretch opens Decide
await step('our week, day by day', async () => {
  await tap('#tabs [data-tab=plan]', .5, .5, 1000); is('2.2: Our week has the week’s seven days', await js('new Set([...document.querySelectorAll("#view .wd [data-act=wday]")].map(e => e.dataset.d)).size'), 7); await shot('12k-our-week', 2600);
  if (await has('#view .wd [data-act=decide]')) { await tap('#view .wd [data-act=decide]', .5, .5, 1500); yes('“Two ideas” opens Decide: ' + await text('#panel h1'), await count('#panel [data-act=decpick]') >= 1); await shot('12l-decide'); await back(); }
  else console.log('no open stretch left this week to try “two ideas” on');
  await tap('#tabs [data-tab=today]', .5, .5, 1000);
});

// 1.12: planning the week, a day (planned, or empty on purpose), and a nudge's "Keep it empty" with the app closed
await step('the weekly check-in and this weekend', async () => {
  await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; for (const k of Object.keys(FE.S.rest)) delete FE.S.rest[k]; FE.S.wkplan = null; FE.S.checkin.last = 0; FE.paint()'); await tab('today');
  const off0 = await js('(() => { const o = JSON.stringify(FE.S.off); for (const k of Object.keys(FE.S.off)) delete FE.S.off[k]; FE.paint(); return o; })()');   // days kept free by the steps before, back at the end
  // 3.8: Plan a day (it was Plan my Saturday, on Home only from Thursday to Sunday) is there every day: one outing on the day he picks
  yes('Home has Plan a day, whatever the day: ' + await text('#view .b3'), /^Plan a day/.test(await text('#view [data-act=mysat]') ?? '')); await tab('plan', 900); yes('…and Our week has Plan the week (3.12: only there)', await has('#view [data-act=checkin]')); await tab('today', 700);
  await tap('#view [data-act=mysat]', .5, .5, 1200);
  const ch = JSON.parse(await js('JSON.stringify([...document.querySelectorAll("#panel .hhl [data-act=wkday]")].map(e => [+e.dataset.d - FE.today(), e.getAttribute("aria-label"), e.classList.contains("on")]))'));
  yes('3.8: it opens on a day, with today and the six after it to pick (3.13: on the week’s hill): ' + ch.map(c => (c[2] ? '*' : '') + c[1]).join(' | '), ch.length === 7 && ch.filter(c => c[2]).length === 1 && ch.every((c, i) => c[0] === i));
  const prop = await text('#wkp .big'); yes('…and proposes one for it: ' + await text('#wkp .k') + ', ' + prop, !!prop && (await has('#panel [data-act=wkok]') || /^Nothing/.test(prop))); await shot('12g-plan-a-day');
  // a weekday: what it proposes, and all it would propose after that (Another), is on that day and can be done then
  const wkd = await js('(() => { const t = FE.today(); for (let i = 2; i < 7; i++) { const d = t + i, w = D.partsOf(d).weekday; if (w >= 1 && w <= 5 && dayOpen(d)) return d; } return null; })()');
  await tap(`#panel .hhl [data-d="${wkd}"]`, .5, .5, 1200);
  const all = JSON.parse(await js(`JSON.stringify((d => { const L = [], skip = []; for (let i = 0; i < 60; i++) { const o = planMyDay(d, 'good', skip, true); if (!o) break; L.push(o); skip.push(o.key); } return { shown: FE.S.wkplan?.d === d ? FE.S.wkplan.key ?? null : 'another day', L: L.map(o => o.r ? { k: o.key, ev: o.r.title, on: o.r.day === d && !visitOf({ r: o.r }).over } : { k: o.key, pl: o.p.n, on: o.day === d && ['open', 'daily', 'unknown'].includes(IDS.statusOf(o.p, d, o.start, S.wx).k) }) }; })(${wkd}))`));
  yes('3.8: a weekday (' + await text('#wkp .k') + ') proposes only what’s on that day: ' + all.L.filter(o => o.ev).length + ' events and ' + all.L.filter(o => o.pl).length + ' places in turn, from ' + await text('#wkp .big'), all.L.length > 0 && all.L.every(o => o.on) && all.L.some(o => o.k === all.shown));
  if (all.L.length > 1) { await tap('#panel [data-act=wkmore]', .5, .5, 1000); yes('…Another stays on that day: ' + await text('#wkp .big'), await js(`FE.S.wkplan?.d === ${wkd} && FE.S.wkplan.key === ${JSON.stringify(all.L[1].k)}`)); }
  // a place closed that day (its weekly hours, its season, a holiday) never comes up on it, on any of the seven days
  const shut = JSON.parse(await js(`JSON.stringify((() => { const t = FE.today(), n = { closed: 0, hit: [] }; for (let d = t; d < t + 7; d++) { const no = new Set(placesOn().filter(p => (s => ['shut', 'season'].includes(s.k) || s.hol)(IDS.statusOf(p, d, null, S.wx))).map(p => p.id)), skip = []; n.closed += no.size; for (let i = 0; i < 60; i++) { const o = planMyDay(d, 'good', skip, true); if (!o) break; if (o.p && (no.has(o.p.id) || !['open', 'daily', 'unknown'].includes(IDS.statusOf(o.p, d, o.start, S.wx).k))) n.hit.push(o.p.n + ', ' + wdShort(d)); skip.push(o.key); } } return n; })())`));
  yes('3.8: a place closed that day never comes up (' + shut.closed + ' closed on one of the week’s days)' + (shut.hit.length ? ': ' + shut.hit.join(' · ') : ''), shut.closed > 0 && !shut.hit.length);
  // 3.13: Change one thing: each switch really narrows it, and says so when nothing's left
  for (const [k, ok] of [['in', '!o.outd'], ['nap', 'o.start >= NAP(o.day)[1]'], ['short', '(v => v.hm - v.lv <= 150)(visitOfPick(o))']]) { if (!await has(`#panel [data-act=wkwant][data-v=${k}]`)) { skip('Plan a day, ' + k + ': not offered'); continue; } await tap(`#panel [data-act=wkwant][data-v=${k}]`, .5, .5, 1000); yes('3.13: ' + await text(`#panel [data-act=wkwant][data-v=${k}]`) + ': ' + await text('#wkp .big'), await js(`(o => o.none ? !!document.querySelector('#panel [data-act=wkclear], #panel .bar [data-act=wkday]') : ${ok})(FE.S.wkplan)`)); if (k === 'in') await shot('12g3-change-one-thing'); await tap(`#panel [data-act=wkwant][data-v=${k}]`, .5, .5, 900); }
  // a day where nothing can be done (here, a nap all day long): it says so plainly, and offers the next day that has something
  await js(`(() => { FE.S.napon[${wkd}] = [420, 1260]; FE.paint(); })()`); await tap(`#panel .hhl [data-d="${wkd}"]`, .5, .5, 1200);
  const none = JSON.parse(await js(`JSON.stringify({ h1: document.querySelector('#wkp .big')?.innerText, say: document.querySelector('#wkp .say')?.innerText, go: +document.querySelector('#panel .bar [data-act=wkday]')?.dataset.d, next: dayNext(${wkd}) })`));
  yes('3.8: a day with nothing that fits says so, and offers the next: ' + none.h1 + '. ' + none.say, none.h1 === 'Nothing fits' && none.next != null && none.go === none.next && /There’s one/.test(none.say ?? '')); await shot('12g1-nothing-fits');
  await tap('#panel .bar [data-act=wkday]', .5, .5, 1200); yes('…and Try takes it there: ' + await text('#wkp .k') + ', ' + await text('#wkp .big'), await js(`FE.S.wkplan?.d === ${none.next} && !FE.S.wkplan.none && !!document.querySelector('#panel [data-act=wkok]')`));
  await js(`(() => { delete FE.S.napon[${wkd}]; FE.paint(); })()`);
  // Plan it plans that day; Keep it empty keeps a weekday free on purpose (S.off), and an open weekend rests whole (S.rest), as before
  await tap(`#panel .hhl [data-d="${wkd}"]`, .5, .5, 1000); await tap('#panel [data-act=wkok]', .5, .5, 1000); yes('Plan it: planned for that day', await js(`(L => L.length === 1 && L[0].day === ${wkd})(Object.values(FE.S.plans))`));
  await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; FE.S.wkplan = null; FE.paint()'); await tab('today');
  await tap('#view [data-act=mysat]', .5, .5, 1200); await tap(`#panel .hhl [data-d="${wkd}"]`, .5, .5, 1000); await tap('#panel [data-act=wkrest]', .5, .5, 1000); yes('Keep it empty, on a weekday: that day, kept free on purpose', await js(`!!FE.S.off[${wkd}] && !Object.keys(FE.S.rest).length`)); await shot('12g2-rest');
  const satD = await js('(() => { const t = FE.today(); for (let d = t; d < t + 7; d++) if (D.partsOf(d).weekday === 6) return d; return null; })()');
  await tap('#view [data-act=mysat]', .5, .5, 1200); await tap(`#panel .hhl [data-d="${satD}"]`, .5, .5, 1000); await tap('#panel [data-act=wkrest]', .5, .5, 1000); yes('…and on Saturday, the weekend: a rest weekend, on purpose', await js(`!!FE.S.rest[${satD}]`));
  await js(`(() => { for (const k of Object.keys(FE.S.rest)) delete FE.S.rest[k]; for (const k of Object.keys(FE.S.off)) delete FE.S.off[k]; Object.assign(FE.S.off, JSON.parse(${JSON.stringify(off0)})); store.set('off', FE.S.off); FE.S.wkplan = null; savePlans(); FE.paint(); })()`); await tab('plan');
  await tap('#view [data-act=checkin]', .5, .5, 1000); is('Plan the week opens on its first step', await text('#panel h1'), 'Your week');
  for (const want of [/^Book now$/, /energy/, /^Something for /, /^Send it/]) { await tap('#panel [data-act=cinext]', .5, .5, 800); const h = await text('#panel h1'); yes('next: ' + h, want.test(h ?? '')); }
  await shot('12h-checkin-send');
  if (!FAKE) {
    const sw = '#panel .sw[role=switch], #panel [data-act=notifyon]'; if (await has(sw) && await js('FamilyAndroid.notifyState() !== "granted"')) { await tap(sw, .5, .5, 2000); await tapWords(/^allow$/i, 1500); }
    yes('Android asks once, and the nudges may come', await until('FamilyAndroid.notifyState() === "granted"', 8000)); await js('FE.S.prefs.nudge !== undefined');
  }
  await tap('#panel [data-act=cidone]', .5, .5, 900); yes('Done: ' + await text('#panel h1'), /the week/i.test(await text('#panel h1') ?? '')); await shot('12h2-that-is-the-week');
  await tab('plan', 900); yes('Our week says it’s done for this week (3.12: it was on Home): ' + await text('#view [data-act=checkin]'), await js('document.getElementById("sheet").hidden') && /Look at the week again|Done for this week/.test(await text('#view [data-act=checkin]') ?? ''));
  if (FAKE) return;
  const set = +sh('dumpsys alarm | grep -c "familyevents.NUDGE" || true'); yes('the nudges are set with Android’s alarms: ' + set, set >= 1);
  const sat = await js('(() => { const t = D.dayOf(Date.now()), w = D.partsOf(t).weekday; return w === 6 ? t : t + 6 - w; })()');
  await js(`FamilyAndroid.nudges(JSON.stringify([{ k: 'test-wk', at: Date.now() + 5000, title: 'This weekend is open', text: 'Plan something, or keep it empty on purpose.', page: 'weekend', rest: ${sat} }]))`);
  // 3.7: its alarm is an ordinary one, which Android may hold back a little: wait for the notification itself, up to a minute and a half
  await key('HOME', 1000); let up = false; for (let i = 0; i < 30 && !(up = /This weekend is open/.test(sh('dumpsys notification --noredact | grep -E "android.title=" || true'))); i++) await wait(3000);
  if (!up) console.log('   (no notification: ' + sh(`run-as ${PKG} cat shared_prefs/nudges.xml 2>/dev/null | grep -E "quiet|last|posted" || true`).replace(/\s+/g, ' ').slice(0, 300) + ')');
  sh('cmd statusbar expand-notifications'); await wait(1500);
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
  // 3.10: a pull down from the top does the same, and a short one doesn't
  { await tab('ideas', 700); const w = await js('innerWidth'), r = await js('devicePixelRatio'), pull = async to => { sh(`input swipe ${Math.round(w * .3 * r)} ${Math.round(150 * r)} ${Math.round(w * .3 * r)} ${Math.round(to * r)} 600`); await wait(500); }, was = await js('FE.S.at');
    await pull(190); await wait(1500); yes('3.10: a small pull down does nothing', await js('FE.S.at') === was && !(await js('FE.S.loading'))); await pull(560); yes('…a long one gets the newest, from any tab', await until(`FE.S.loading || FE.S.at > ${was}`, 4000) && await until(`!FE.S.loading && FE.S.at > ${was}`, 30000)); await until("!document.querySelector('#pull.spin')", 4000); await tab('today', 500); }
  await openSettings(); await shot('13-settings'); is('Settings', await text('#panel h1'), 'Settings');
  // 2.0: the three looks and the Time setting
  await tap('#fives [data-k=look]', .5, .5, 1000); yes('3.1: three pictures of Home to pick from', await until('[...document.querySelectorAll("#looks img")].filter(i => i.complete && i.naturalWidth > 100).length === 3', 5000));
  await tap('#panel [data-act=look][data-k=light]', .5, .5, 900); is('the Light look', await js('document.documentElement.dataset.look'), 'light'); await shot('13c-light');
  await tap('#panel [data-act=look][data-k=phone]', .5, .5, 900); is('Phone colors', await js('document.documentElement.dataset.look'), 'phone');
  if (!FAKE) yes('…from the wallpaper (Android 12 and later): ' + await js('getComputedStyle(document.documentElement).getPropertyValue("--go2")'), await js('!!JSON.parse(FamilyAndroid.palette() || "null")?.a1?.["600"]') && await js('getComputedStyle(document.documentElement).getPropertyValue("--go2").trim() !== "#FFC34D"'));
  await shot('13d-phone-colors'); await tap('#panel [data-act=look][data-k=dark]', .5, .5, 900); is('back to Dark', await js('document.documentElement.dataset.look'), 'dark');
  await tap('#panel [data-act=clock][data-k="24"]', .5, .5, 700); is('24-hour times', await js('D.hm(1050)'), '17:30');
  await tap('#panel [data-act=clock][data-k="12"]', .5, .5, 700); is('12-hour times', await js('D.hm(1050)'), '5:30 PM');
  await tap('#panel [data-act=clock][data-k=auto]', .5, .5, 700); is('like the phone', await js('D.hm(1050)'), await js('FamilyAndroid.is24() ? "17:30" : "5:30 PM"')); await back();
  // 1.8: linking with her phone. This phone has no internet, so the shared place can't answer here (the build checks it: build/pairing.txt)
  await tap('#panel .fp.work', .5, .3, 1000); yes('3.1: her page: ' + await text('#panel .hh'), await js('FE.S.info === "her"')); await shot('13e-her-page');
  yes('Settings has her phone: ' + await text('#panel [data-act=pairs]'), /link/i.test(await text('#panel [data-act=pairs]') ?? '')); await tap('#panel [data-act=pairs]', .5, .5, 1000); await shot('13b0-pairs');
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
  await openSettings(); await tap('#fives [data-k=srcs]', .5, .5, 1000); const w0 = await body();
  yes('2.6: Settings, Where events come from: the two built in, with what each has', /Lex Fun 4 Kids.*\d+/.test(w0) && /library.*\d+/i.test(w0)); await shot('28a-sources');
  await tap('#panel [data-act=srcadd]', .5, .5, 1200); await tap('#sa-url', .5, .5, 900); sh("input text 'https://bluegrass-studio.test/events/'"); await wait(900); is('the address, typed', await js('document.querySelector("#sa-url").value'), 'https://bluegrass-studio.test/events/');
  await js('document.activeElement?.blur()'); await wait(700); await tap('#panel [data-act=saread]', .5, .5, 1000);
  yes('…the page is read, and its Subscribe link is its calendar', await until('FE.S.sa?.state === "found"', 30000) && await js('FE.S.sa.found.kind === "ics" && FE.S.sa.found.feed === "https://bluegrass-studio.test/calendar.ics" && document.querySelector("#sa-name").value === "Bluegrass Dance Studio"'));
  yes('…mostly for little ones, but not all: “only kids and family events” starts on', await js('FE.S.sa.kids === true') && !/Trivia/.test(await body())); await shot('28b-source-found');
  await tap('#panel [data-act=sakids]', .5, .5, 800); const w1 = await body(); yes('turned off: the Science Saturdays too, both already in the app: ' + (w1.match(/[^.]*already in the app[^.]*/i) ?? ['-'])[0], await js('FE.S.sa.kids === false') && /already in the app/i.test(w1) && /Science Saturday/.test(w1)); await shot('28c-source-all');
  await tap('#panel [data-act=sasave]', .5, .5, 1500); yes('Add: back on Where events come from, with it', await until('FE.S.srcs.length === 1 && FE.S.info === "srcs"', 8000) && /Bluegrass Dance Studio/.test(await body())); await shot('28d-source-added');
  const sci = await js('JSON.stringify(FE.S.events.filter(r => /Science Saturday/.test(r.title)).map(r => [r.src, r.id, (r.also ?? []).map(x => x.n).join()]))');
  yes('one event from two sources: each Science Saturday once, Lex Fun 4 Kids’, also on the studio’s: ' + sci, await js('(() => { const L = FE.S.events.filter(r => /Science Saturday/.test(r.title)); return L.length === 2 && L.every(r => r.src === "K" && r.also?.some(x => x.n === "Bluegrass Dance Studio")); })()'));
  yes('its dance party, five Saturdays, never the trivia night', await js('FE.S.events.filter(r => r.src === "H" && r.title === "Toddler Dance Party").length === 5 && !FE.S.events.some(r => /Trivia/.test(r.title))'));
  yes('the phone asked the studio’s site for the page and its calendar, and nothing else there', (await seen()).filter(x => x.startsWith('bluegrass-studio.test')).every(x => /^bluegrass-studio\.test\/(events\/|calendar\.ics)$/.test(x)) && (await seenSrc()) >= 1);
  await js('FE.ACTS.open({ dataset: { id: FE.S.events.find(r => /Science Saturday/.test(r.title)).id } })'); await wait(1200);
  yes('its page says where it’s from: ' + await text('#panel .src'), /Lex Fun 4 Kids/.test(await text('#panel .src') ?? '') && /Bluegrass Dance Studio/.test(await text('#panel .src') ?? '')); await js('document.querySelector("#panel .src").scrollIntoView({ block: "center" })'); await shot('28e-also-on');
  await back(); is('Back: Where events come from', await js('FE.S.info'), 'srcs');
  // 3.1: each source has a page of its own, with what's next from it, its switch, and the way out
  const own = await js('"H:" + FE.S.srcs[0].id'); await tap(`#panel [data-act=srcone][data-k="${own}"]`, .5, .5, 1100); const w2 = await body(); yes('3.1: its page: how many, when it last answered, and what’s next: ' + w2.slice(0, 90), /Bluegrass Dance Studio/.test(w2) && /events?, six weeks ahead\. It answered/.test(w2) && /Next from it/.test(w2) && /Toddler Dance Party/.test(w2) && await has('#panel [data-act=srckids]') && await has('#panel [data-act=srcdrop]')); await shot('28f-source-page');
  await tap('#panel [data-act=srcdrop]', .5, .5, 700); yes('…removing it asks once more', await js('FE.S.srcs.length === 1') && /Tap again/.test(await body())); await back(); is('…and Back leaves it', await js('[FE.S.info, FE.S.srcs.length].join()'), 'srcs,1'); await back(); is('Back: Settings', await js('FE.S.info'), true); await back(); yes('Back: closed', await js('document.getElementById("sheet").hidden'));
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
  await lab('179x204,179x419'); await shot('16-widget-small-and-tall'); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-small.xml`, xml); yes('small sizes show the day and the answer too', findAll(xml, /^[A-Z][a-z]{2}(, [A-Z][a-z]{2})? \d{1,2}$/).length >= 2 && findAll(xml, LEAD).length >= 2);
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
    await event('Evening plans', a[0], a[1]); await lab('374x419', 1500); yes('…and the widget learns it: Winter Lights Drive moves to the clashes', await (async () => { for (let i = 0; i < 40 && !lights(); i++) await wait(1000); if (!lights()) await job(); return lights(); })()); await lab('374x419', 1500); await shot('18-widget-after-calendar-change');   // 3.16: by itself, or by the refresh that's asked for
  } catch (e) { yes('calendar change: ' + String(e.message).split('\n')[0], false); }
  // 3.16: a plan's entry deleted there with the app closed: Android wakes the app's own watch (no half hour to wait), and the widget drops the plan
  if (!FAKE) try {
    await start(); await attach(); const t = await js(`(() => { const d = today(), p = { id: planIdOf('invite', 'calendar-watch', d), src: 'invite', me: 1, ref: null, day: d, start: 1290, end: 1350, title: 'Calendar watch', place: '', said: 'yes' }; addPlan(p); toWidget(); return S.plans[p.id].cal; })()`); await key('HOME', 2500);
    const has1 = () => JSON.stringify(model() ?? {}).includes('Calendar watch'), had = has1(); console.log('the calendar watch is set: ' + /#u?\d*a?\d*\/4\b|\/4:|jobId=4/.test(sh(`dumpsys jobscheduler ${PKG} || true`))); sh(`content delete --uri content://com.android.calendar/events/${t}`); let gone = false; const t0 = Date.now(); for (let i = 0; i < 90 && !gone; i++) { await wait(1000); gone = !has1(); }
    yes('3.16: deleted in his calendar with the app closed, a plan leaves the widget by itself (' + Math.round((Date.now() - t0) / 1000) + ' s' + (had ? '' : ', but it was never there') + ')', had && gone); if (had && !gone) console.log(sh(`dumpsys jobscheduler ${PKG} | grep -A12 -E 'JOB .*/(2|4)[ :]' | head -50 || true`)); await start(); await attach(); yes('…and the app, when it opens, has it as Not going', await until(`Object.values(FE.S.plansOff).some(p => p.title === 'Calendar watch')`, 10000)); await js(`(() => { for (const k in FE.S.plansOff) if (FE.S.plansOff[k].title === 'Calendar watch') delete FE.S.plansOff[k]; savePlans(); })()`); await key('HOME', 800);
  } catch (e) { yes('the calendar watch: ' + String(e.message).split('\n')[0], false); }
  console.log(sh(`dumpsys jobscheduler | grep -A3 "${PKG}" | head -20 || true`)); await key('HOME', 800);
});

// 3.2: THE THREE DESIGNS, each with all of it: the time, the date, the weather, the day, what comes first, the emails under the shutter, directions; the next
// alarm; and his pick, in Settings, for the one that's placed next
await step('the widget’s three designs', async () => {
  if (FAKE) return skip('the widget’s three designs: only on Android');
  await ensure(); await tab('today', 300); await js(`(() => { for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; const t = D.dayOf(Date.now()), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), p = FE.ideas.LIST.find(p => p.io === 'in' && !p.drive), id = 'idea|' + p.id + '|' + t; if (c < 1290) FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: c + 80, end: Math.min(1439, c + 140), title: p.n, place: p.area, cat: p.c, at: Date.now(), st: {} }; FE.paint(); })()`);
  await js('FamilyAndroid.mailSet(JSON.stringify({ on: true, n: 3, how: "tap", auto: 1 }))'); sh(`cmd notification allow_listener ${PKG}/${PKG}.MailListener`); await wait(2000); const TIME = /^\d{1,2}:\d{2}$/, DATE = /Opens your family calendar\.$/, SHUT = /^Emails, covered\. .*Tap to show them\.$/, NOW = await js('JSON.stringify({ lead: FE.widgetModel().lead[0], stops: Object.values(FE.widgetModel().stops)[0]?.length, dirs: FE.widgetModel().dirs.length })'); console.log('handed over: ' + NOW.slice(0, 600));
  sh('am start -a android.intent.action.SET_ALARM --ei android.intent.extra.alarm.HOUR 6 --ei android.intent.extra.alarm.MINUTES 30 --ez android.intent.extra.alarm.SKIP_UI true 2>&1; true'); await wait(3500); const clocks = /Next alarm clock information:[\s\S]{0,400}?triggerTime|mNextAlarmClock/.test(sh('dumpsys alarm | grep -i -A6 "next alarm clock" || true')), nextA = sh('settings get system next_alarm_formatted').trim(); console.log('the phone’s next alarm: ' + nextA);
  // 3.8: each design at one size, and at its second only where the layout is its own: the hill at 374 × 419 (its short form is opened and
  // shut twice in the widget's email, at 374 × 204); the line at 374 × 204, its own layout (its tall one is drawn for Settings, below); the
  // dial at both (short, the emails take the place of its side, and the five buttons go)
  for (const [d, size] of [['hill', '374x419'], ['line', '374x204'], ['dial', '374x419'], ['dial', '374x204']]) {
    await key('HOME', 700); await lab(d + ':' + size, 2200); let xml = ui(); if (size === '374x419' || d === 'line') fs.writeFileSync(`${OUT}/ui-design-${d}.xml`, xml); await shot('60-' + d + '-' + size); const n = re => findAll(xml, re).length, say = 'the ' + d + ', ' + size.replace('x', ' × ') + ': ';
    yes('3.2: ' + say + 'the time, the date and the weather', n(TIME) >= 1 && n(DATE) >= 1 && n(WX) >= 1); yes('…the day, and a tap on it is there: ' + (d === 'line' ? findAll(xml, /Opens it\.$/).slice(0, 4).map(x => x.t.slice(0, 40)).join(' | ') : ''), d === 'line' ? n(/^\d{1,2}:\d{2}, .+Opens it\.$/) >= (size === '374x419' ? 2 : 1) : n(/Opens Our week\.$/) === 1); if (d !== 'line') yes('…what comes first: ' + findAll(xml, LEAD)[0]?.t, n(LEAD) >= 1);
    yes('…the emails, covered, and none of their words', n(SHUT) === 1 && n(/^Email from /) === 0); if (d === 'dial' || (d === 'line' && !n(/Tomorrow/))) yes('…directions', n(/^Directions( to |\.)/) >= 1);
    // 3.10: his words, 28 Dec: no box, no big Open; the words nearer the middle, and not in it
    const cv = findAll(xml, SHUT)[0]; is('3.10: …no “Open” on the cover', findAll(xml, /^Open$/).filter(o => cv && o.b[1] >= cv.b[1] && o.b[3] <= cv.b[3]).length, 0);
    if (d === 'hill') { const wd = findAll(xml, /^(No new email|\d+ new)$/).find(o => cv && o.b[1] >= cv.b[1] && o.b[3] <= cv.b[3]), mid = cv && wd ? ((wd.b[0] + wd.b[2]) / 2 - cv.b[0]) / (cv.b[2] - cv.b[0]) : 0; yes('3.10: …its words sit a little left of the middle: ' + (wd?.t ?? 'not found') + ', at ' + Math.round(100 * mid) + '%', mid > .3 && mid < .47); }
    const s = findAll(xml, SHUT)[0]; if (s) { sh(`input tap ${s.x} ${s.y}`); await wait(2000); xml = ui(); yes('…a tap opens the shutter', n(SHUT) === 0 && n(/^(No new email yet|Email from )/) >= 1 && n(/^Cover the emails$/) >= 1); await shot('60-' + d + '-' + size + '-open'); const e = findAll(xml, /^Cover the emails$/)[0]; if (e) { sh(`input tap ${e.x} ${e.y}`); await wait(2000); xml = ui(); yes('…and the eye shuts it', n(SHUT) === 1 && n(/^Email from /) === 0); } }
  }
  await key('HOME', 700); await lab('hill:374x419', 2000); const al = findAll(ui(), /^(Next alarm )?6:30( [A-Z][a-z]{2})?$/)[0]; if (!nextA || nextA === 'null') skip('the next alarm: this phone’s clock app didn’t set one'); else yes('3.2: the next alarm, beside the time: ' + al?.t, !!al);
  if (al) { sh(`input tap ${al.x} ${al.y}`); await wait(2500); const app = top(); yes('…and a tap on it opens the alarms: ' + app, !!app && !/familyevents|launcher/i.test(app)); }
  await key('HOME', 700); await lab('dial:374x640,line:179x419', 2200); await shot('60-tall-and-narrow'); await key('HOME', 700); await lab('dial:179x204,dial:179x204,line:374x82', 2200); await shot('60-small-ones');
  // his pick, in Settings: a picture of the real one, each part outlined, and the next one placed starts with it
  await ensure(); await js("openInfo(); openPage('wtaps')"); await wait(2500); yes('3.2: Settings, The widget: a real picture of it, with its parts to tap', await until("document.querySelector('#panel .wgr1 img')?.naturalWidth > 600", 8000) && await js("document.querySelectorAll('#panel .wgh').length") >= 4); await shot('61-settings-hill');
  for (const d of ['line', 'dial']) { await tap(`#panel [data-act=wdset][data-d=${d}]`, .5, .5, 2200); yes(`…the ${d}, picked: its picture, too`, await js(`document.querySelector('#panel [data-act=wdset][data-d=${d}]')?.classList.contains('on') || document.querySelector('#panel [data-act=wdset][data-d=${d}]')?.getAttribute('aria-pressed') === 'true' || document.querySelector('#panel [data-act=wdset][data-d=${d}]')?.getAttribute('aria-checked') === 'true'`) && await js("document.querySelector('#panel .wgr1 img')?.naturalWidth > 600")); await shot('61-settings-' + d); }
  await key('HOME', 700); await lab('374x419', 2200); yes('…and the next one placed is the dial', findAll(ui(), /^Your day around the clock\. Opens Our week\.$/).length === 1); await ensure(); await js("FamilyAndroid.widgetDesign(0, 'hill')"); await key('HOME', 700); await lab('374x419', 2200); yes('…or the hill again', findAll(ui(), /^Your day on a line\. Opens Our week\.$/).length === 1);
  sh(`am start -n ${PKG}/.MainActivity --es page wtaps -a app.blackmoor.familyevents.OPEN 2>&1; true`); await wait(2500); await attach(); yes('3.2: a press and hold on the widget opens its settings here', await until("FE.S.info === 'wtaps'", 8000));
  await js("FamilyAndroid.mailSet(JSON.stringify({ on: false })); for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; FE.paint()"); sh(`cmd notification disallow_listener ${PKG}/${PKG}.MailListener`); await tab('today', 400); await key('HOME', 800);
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
  await back(); if (FAKE) { await js(`planBack(${P})`); return; }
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
  await tap('#panel .rsvp [data-v=no]', .5, .5, 900); yes('3.7: Not going, one tap, with a way back: ' + await text('#toast'), await js(`!Object.values(FE.S.plans).some(p => p.ref === ${JSON.stringify(id)})`) && /^Not going.*Undo$/.test(await text('#toast') ?? '')); await js(`for (const [k, o] of Object.entries(FE.S.plansOff)) if (o.ref === ${JSON.stringify(id)}) delete FE.S.plansOff[k]; savePlans()`); await tab('today', 400);
});

// 1.16: a plan goes into his calendar, and comes out again with Not going (3.7: and back with Going after all); the app's own reading of his calendar skips it
await step('plans go into his calendar', async () => {
  const id = await js('(() => { const t = D.dayOf(Date.now()); return FE.S.events.find(r => !r.deal && r.day > t + 1 && r.start >= 0 && r.end - r.start < 180)?.id; })()'), I = JSON.stringify(id); await js(`FE.openSheet(${I})`); await wait(900);
  if (await has('#panel .bar [data-act=plan]')) await tap('#panel .bar [data-act=plan]', .5, .5, 1500);
  const calId = () => js(`(() => { const p = Object.values(FE.S.plans).find(p => p.ref === ${I}); return p ? String(p.cal || '') : ''; })()`), rowOf = c => c && !FAKE ? sh(`content query --uri content://com.android.calendar/events --projection _id:title:deleted --where "_id=${c}"`) : '', title = await js(`FE.S.events.find(r => r.id === ${I}).title`);
  const cal = await calId(), row = rowOf(cal); yes('Plan it puts it in his calendar: ' + row.trim().slice(0, 140), !!cal && (FAKE || row.includes('title=' + title) && /deleted=0/.test(row)));
  // 2.12: its page says where the entry is (this phone's test calendar is its own, with nothing to send)
  is('2.12: where its entry is', await js(`FamilyAndroid.calState(${JSON.stringify(cal)})`), 'local'); const done = () => js('[...document.querySelectorAll("#panel .th .st")].find(e => e.querySelector("[data-act=calopen]"))?.innerText.replace(/\\s+/g, " ") ?? ""');
  yes('…and its line says it: ' + await done(), /Planned.*your calendar/.test(await done()));
  // 2.10.1: Google's calendar app says "The requested event was not found" for an entry that hasn't reached Google yet, so a tap there
  // opens its day until then (this phone's calendar never syncs: no sync id, so always its day)
  const reopen = async () => { await home(); if (await js(`document.getElementById("sheet").hidden || FE.S.open !== ${I}`)) { await js(`FE.openSheet(${I})`); await wait(900); } };
  is('2.10.1: “your calendar” opens its day, while the entry hasn’t reached Google', await js(`FamilyAndroid.calOpen(${JSON.stringify(cal)})`), 'day'); await wait(2500); console.log('the calendar opens: ' + top()); await reopen();
  if (!FAKE) {
    // 3.16: deleted in his calendar app, with this one open: Not going here by itself (no refresh pressed), said with Undo, which puts it back in both
    sh(`content delete --uri content://com.android.calendar/events/${cal}`); const t0 = Date.now(), went = await until(`!Object.values(FE.S.plans).some(p => p.ref === ${I}) && Object.values(FE.S.plansOff).some(p => p.ref === ${I})`, 10000);
    yes('3.16: deleted in his calendar, it’s Not going here by itself (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s): ' + await text('#toast'), went && /came off your calendar.*Undo$/.test(await text('#toast') ?? '')); await shot('13-deleted-in-his-calendar', 100);
    await tap('#toast [data-act=toastdo]', .5, .5, 1500); const cal2 = await calId(), row2 = rowOf(cal2); yes('…and Undo puts it back, here and in his calendar: ' + row2.trim().slice(0, 120), !!cal2 && cal2 !== cal && row2.includes('title=' + title) && /deleted=0/.test(row2));
    // dragged an hour later there: the plan goes along, and Undo brings both back
    const plan = () => js(`(p => p && [p.start, p.end, p.cals?.[0], p.cals?.[1], p.tm ?? 0])(Object.values(FE.S.plans).find(p => p.ref === ${I}))`), a = await plan();
    sh(`content update --uri content://com.android.calendar/events/${cal2} --bind dtstart:l:${a[2] + 3600000} --bind dtend:l:${a[3] + 3600000}`); const moved = await until(`Object.values(FE.S.plans).find(p => p.ref === ${I})?.start === ${a[0] + 60}`, 10000);
    yes('3.16: moved an hour in his calendar, the plan goes along: ' + await text('#toast'), moved && /as in your calendar.*Undo$/.test(await text('#toast') ?? '')); await shot('13-moved-in-his-calendar', 100);
    await tap('#toast [data-act=toastdo]', .5, .5, 1500); const b = await plan(), at = +(sh(`content query --uri content://com.android.calendar/events/${await calId()} --projection dtstart`).match(/dtstart=(\d+)/)?.[1] ?? 0); is('…and Undo brings its time back, here and there', [b[0], at], [a[0], a[2]]);
  }
  await js('FE.readCalendar()'); await wait(800); yes('…and the app’s own reading of his calendar skips it (no clash with itself)', await js(`D.fitOf(FE.S.events.find(r => r.id === ${I}), FE.S.cal).s !== 'clash'`));
  // 3.7: Going, Maybe, Not going, on the line where its page says it's planned. Not going is one tap with no question, kept apart, with Undo
  const P = JSON.stringify(await js(`Object.values(FE.S.plans).find(p => p.ref === ${I}).id`)), had = await calId();
  is('3.7: its page has Going, Maybe and Not going, Going on (and no Not going after all under it)', [await text('#panel .rsvp'), await text('#panel .rsvp .on'), await has('#panel [data-act=unplan]')], ['Going Maybe Not going', 'Going', false]); await shot('13a-going-maybe-not-going');
  await tap('#panel .rsvp [data-v=no]', .5, .5, 1200); const said = await text('#toast');
  yes('3.7: Not going is one tap: off his calendar, kept apart, and said in one line with Undo: ' + said, /^Not going\. Off your calendar.*Undo$/.test(said ?? '') && !(await calId()) && await js(`!!FE.S.plansOff[${P}]?.offAt && !FE.S.plans[${P}]`)); await shot('13b-not-going');
  if (!FAKE) { const left = sh(`content query --uri content://com.android.calendar/events --projection _id --where "_id=${had} AND deleted=0"`); yes('Not going takes it out of his calendar again', !/_id=/.test(left)); }
  const nx = JSON.parse(await js(`JSON.stringify([...['offtix', 'offday', 'offin'].map(k => !!document.querySelector('#panel [data-act=' + k + ']')), (o => outdoorPlan(o) && rainLikely(o))(FE.S.plansOff[${P}])])`));
  yes('3.7: its page says Not going and offers Going after all; a next step only when one applies (no tickets, not a place: indoors only if rain is likely outside): ' + await text('#panel .say') + ' · ' + nx, /Not going\./.test(await text('#panel .say') ?? '') && /^Going after all$/.test(await text('#panel .bar [data-act=plan]') ?? '') && !nx[0] && !nx[1] && nx[2] === nx[3]);
  await tap('#toast [data-act=toastdo]', .5, .5, 1500); const again = await calId(); yes('3.0: Undo puts it back, in the plans and the calendar', !!again && (FAKE || /deleted=0/.test(rowOf(again))) && await js(`!FE.S.plansOff[${P}]`));
  // 3.7: called off, it waits in Changed your mind? (Our week), and Going after all brings it back with its calendar entry
  await tap('#panel .rsvp [data-v=no]', .5, .5, 1200); await tab('plan', 900); await tap('#view [data-act=undo]', .5, .5, 1300); const goBack = '#panel [data-act=rsvp][data-v=yes][data-p=' + P + ']', line = await js(`document.querySelector(${JSON.stringify(goBack)})?.closest('.st')?.innerText.replace(/\\s+/g, ' ') ?? ''`); await shot('13c-changed-your-mind');
  await tap(goBack, .5, .5, 1500); const cal3 = await calId(); yes('3.7: kept in Changed your mind?, and Going after all brings it back with its calendar entry: ' + line + ' · ' + await text('#toast'), /Not going, for .+Going after all/.test(line) && !!cal3 && (FAKE || /deleted=0/.test(rowOf(cal3))) && await js(`!!FE.S.plans[${P}] && !FE.S.plansOff[${P}]`) && /^You’re going/.test(await text('#toast') ?? ''));
  await js(`planBack(${P})`); await wait(600); await tab('today', 400);
});

// 2.8: Your plans: every plan from today on. 2.11: a tab of its own. 3.0: the next one large, the rest on the line; a tap opens its page;
// a maybe becomes Going; Not going is one tap (3.7)
await step('your plans', async () => {
  await tab('today', 500);
  // two of its own: one planned, one penciled in (both taken off again at the end)
  const ids = JSON.parse(await js('(() => { const t = D.dayOf(Date.now()), free = FE.S.events.filter(x => !x.deal && x.start >= 0 && x.day > t + 2 && !Object.values(FE.S.plans).some(p => p.ref === x.id)), a = free[0], b = free[free.length - 1]; if (!a || !b || a === b) return "null"; FE.ACTS.plan({ dataset: { id: a.id } }); FE.ACTS.pencil({ dataset: { id: b.id, d: String(b.day) } }); const P = Object.values(FE.S.plans); return JSON.stringify({ a: a.id, pa: P.find(p => p.ref === a.id)?.id, pb: P.find(p => p.ref === b.id)?.id }); })()'));
  is('2.11: Plans is a tab, beside Our week', await js('[...document.querySelectorAll("#tabs .tab")].map(b => b.dataset.tab).join(",")'), 'today,explore,plan,plans,ideas');
  await tap('#tabs [data-tab=plans]', .5, .5, 1300); const w = await body(), n = await js('Object.values(FE.S.plans).filter(p => p.day >= FE.today()).length');
  yes('2.8: every plan, the next one first: ' + await text('#view .isay'), !!ids?.pa && !!ids?.pb && /Next, /.test(w) && /A maybe/.test(w) && await has('#view .qb')); await shot('30-your-plans');
  await tap('#view [data-act=open]', .5, .5, 1500); yes('…a tap opens its page', await js('!!FE.S.open')); await key('BACK', 1200); yes('…and Back returns to the list', await js('FE.S.tab === "plans" && !FE.S.open'));
  // 3.7: each plan has Going, Maybe and Not going right on the list: a maybe becomes Going there, and Not going is one tap, with Undo
  const P = JSON.stringify(ids.pb), seg = v => '#view .rsvp [data-act=rsvp][data-p=' + P + '][data-v=' + v + ']';
  await tap(seg('yes'), .5, .5, 1200); yes('…a maybe becomes Going, right there: ' + await text('#toast'), await js(`!!FE.S.plans[${P}] && !FE.S.plans[${P}].maybe`)); await shot('30b-plans-going');
  const n3 = [await js(`[...document.querySelectorAll('#view .rsvp')].filter(e => !e.closest('.st.off')).length`), await js('Object.values(FE.S.plans).filter(p => p.day >= FE.today() && offOk(p)).length')]; await tap(seg('no'), .5, .5, 1200); const said = await text('#toast');
  yes('3.7: every plan has the three words (' + n3.join(' of ') + '), and Not going is one tap, never a second, with Undo: ' + said, n3[0] === n3[1] && await js(`!FE.S.plans[${P}] && !!FE.S.plansOff[${P}]`) && /^Not going.*Undo$/.test(said ?? '') && !(await has('#view .rsvp [data-p=' + P + ']'))); yes('3.16: it leaves the page at once, to one closed line at the end: ' + await text('#view [data-act=offopen]'), /Not going/.test(await text('#view [data-act=offopen]') ?? '')); await shot('30c-plans-not-going'); await js('ACTS.offopen()'); await wait(300); yes('…which opens, with the way back', await has(seg('no') + '.on')); await js('ACTS.offopen()'); await wait(200);
  await tap('#toast [data-act=toastdo]', .5, .5, 1200); yes('…and Undo brings it back', await js(`!!FE.S.plans[${P}] && !FE.S.plansOff[${P}]`));
  await js(`planBack(${JSON.stringify(ids.pa)}); planBack(${P})`); await wait(500); await tab('today', 500);
});

// 3.15: ANY PLAN, ANY DAY, ANY TIME, and its time changed on the fly (his ask, 31 Dec). One sheet does it all: his own plan from Now, an
// event at the time he'll really go, dragged, typed and undone; and everything that shows the plan follows, his calendar too
await step('any plan, any day, any time', async () => {
  await clean(); await js('FE.S.tips.on ? (FE.ACTS.toff({ dataset: {} }), 1) : 0'); await tab('today', 900);
  const cals = () => (FAKE ? '' : sh('content query --uri content://com.android.calendar/events --projection title:dtstart:dtend --where "deleted=0"')), T = await js('FE.today()'), put = (id, v, ev = 'change') => js(`(() => { const e = document.getElementById('${id}'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('${ev}', { bubbles: true })); })()`), own = () => js('JSON.stringify(Object.values(FE.S.plans).filter(p => /^Pizza/.test(p.title)).map(p => [p.day - FE.today(), p.start, p.end]))');
  await tap('#view [data-act=planown]', .5, .5, 900); yes('Now has Add a plan, and it opens the sheet: ' + await text('#pnl h2'), await text('#pnl h2') === 'Add a plan'); await shot('30d-add-a-plan');
  await put('invw', 'Arboretum', 'input'); await wait(300); yes('typing finds the app’s own places: ' + await text('#wnhit'), /The Arboretum/.test(await text('#wnhit') ?? ''));
  await put('invw', 'Pizza with Grandpa', 'input'); await tap(`#pnl [data-act=wnday][data-d="${T + 4}"]`, .5, .5, 700); is('…what’s typed stays when a day is picked', await js('document.getElementById("invw").value'), 'Pizza with Grandpa');
  await put('invt', '17:10'); await put('invt2', '18:25'); await wait(300); const say = await text('#wnsay'); yes('any time, to the minute, and it says what that means: ' + await text('#wnbig') + ' · ' + say, await text('#wnbig') === '5:10 to 6:25 PM' && /Leave at/.test(say) && /home by/.test(say)); await shot('30e-any-time');
  await tap('#pnl .foot .go', .5, .5, 1200); is('…planned, on that day, at that time', await own(), JSON.stringify([[4, 1030, 1105]])); yes('…and it says so, with Undo: ' + await text('#toast'), /^Planned: .*Undo$/.test(await text('#toast') ?? ''));
  if (!FAKE && await js('calWrite()')) yes('…and it’s in his calendar', /Pizza with Grandpa/.test(cals()));
  await tab('plans', 900); yes('…and in Plans', /Pizza with Grandpa/.test(await body())); await js(`FE.ACTS.invite({ dataset: { p: Object.values(FE.S.plans).find(p => /^Pizza/.test(p.title)).id } })`); await wait(1100); yes('its page says it’s his own plan: ' + await text('#panel .k'), /Your own plan/.test(await text('#panel .k') ?? '')); await shot('30f-own-plan');
  await tap('#panel .say [data-act=retime]', .4, .5, 900); await tap('#pnl [data-act=wnmv][data-m="15"]', .5, .5, 400); await tap(`#pnl [data-act=wnday][data-d="${T + 9}"]`, .5, .5, 700); await tap('#pnl .foot .go', .5, .5, 1200);
  is('a tap on its time, and it’s later, on another day', await own(), JSON.stringify([[9, 1045, 1120]])); if (!FAKE && await js('calWrite()')) is('…in his calendar once, not twice', (cals().match(/Pizza with Grandpa/g) ?? []).length, 1);
  await tap('#toast [data-act=toastdo]', .5, .5, 1000); is('…and Undo puts it back', await own(), JSON.stringify([[4, 1030, 1105]])); await clean();
  // an event, at the time he'll really go
  const r = JSON.parse(await js('JSON.stringify((r => r && { id: r.id, day: r.day, s: r.start, e: r.end })(FE.S.events.find(r => !r.deal && r.day > FE.today() + 1 && r.start >= 600 && r.end - r.start >= 45 && r.end - r.start < 150 && !/drive/i.test(r.title)) ?? null))')); if (!r) { skip('an event at another time: none fits'); return; }
  const P = `FE.S.plans[planIdOf('ev', ${JSON.stringify(r.id)}, ${r.day})]`; await js(`FE.openSheet(${JSON.stringify(r.id)})`); await wait(1000);
  if (await has('#panel .bar [data-act=planhow]')) { await tap('#panel .bar [data-act=planhow]', .5, .5, 800); yes('Plan it’s arrow has Another time', await has('#pnl [data-act=whennew]')); await shot('30g-plan-it-menu'); await tap('#pnl [data-act=whennew]', .4, .5, 900); } else { await js(`FE.ACTS.whennew({ dataset: { k: 'ev', id: ${JSON.stringify(r.id)}, d: '${r.day}' } })`); await wait(700); }
  yes('it says when it’s on: ' + await text('#pnl .sheet > .s'), /It’s /.test(await text('#pnl .sheet > .s') ?? '')); const [ex, ey] = await at('#pnl .ea', .5, .5), wide = await js('document.querySelector("#pnl .slide").getBoundingClientRect().width * devicePixelRatio'); sh(`input swipe ${ex} ${ey} ${Math.round(ex + wide * 110 / 960)} ${ey} 900`); await wait(900);   // far enough to be a drag: the page takes a finger's first 15 dots for a tap, and 40 minutes is just that
  const a = await js('FE.S.pnl.a'); if (a === r.s) console.log('under the finger: ' + await js(`(e => e && e.tagName + '.' + e.className)(document.elementFromPoint(${ex} / devicePixelRatio, ${ey} / devicePixelRatio))`)); yes('dragging its start moves it (' + r.s + ' to ' + a + '): ' + await text('#wnsay'), a > r.s && a < r.s + 125 && /miss the first/.test(await text('#wnsay') ?? '')); await shot('30h-dragged');
  await tap('#pnl .foot .go', .5, .5, 1200); is('…and that’s when he’s going', await js(`JSON.stringify([${P}?.start, ${P}?.tm])`), JSON.stringify([a, 1])); yes('…its page says his time, and keeps its own: ' + await text('#panel .say'), (await text('#panel .say') ?? '').includes(await js(`hmS(${a}).replace(/\u00a0/g, ' ')`)) || (await text('#panel .say') ?? '').replace(/\u00a0/g, ' ').includes(await js(`hmS(${a}).replace(/\u00a0/g, ' ')`))); await shot('30i-his-time');
  await tap('#panel .say [data-act=retime]', .4, .5, 900); await tap('#pnl [data-act=wnreset]', .5, .5, 500); await tap('#pnl .foot .go', .5, .5, 1000); is('Its own time puts it back to when it starts', await js(`JSON.stringify([${P}?.start, ${P}?.tm ?? 0])`), JSON.stringify([r.s, 0])); await clean();
  // at home, and with no set time: nothing to leave for
  await js(`FE.ACTS.planown({ dataset: { d: '${T}' } })`); await wait(700); await put('invw', 'Board games', 'input'); await tap('#pnl [data-act=wnhome]', .5, .5, 700); await put('invt', '20:00'); await put('invt2', '21:00'); await tap('#pnl .foot .go', .5, .5, 1000); await tab('today', 900);
  yes('at home there’s no leaving: ' + await text('#view .say'), /Board games/.test(await body()) && !/Leave at 8/.test(await body())); await shot('30j-at-home-today'); await clean();
  // in Light, too
  await js(`(FE.S.prefs.look = 'light', applyLook(), FE.paint())`); await js(`FE.ACTS.planown({ dataset: { d: '${T + 1}' } })`); await wait(900); await shot('30k-add-a-plan-light'); await js(`(closePnl(), delete FE.S.prefs.look, applyLook(), store.set('prefs', FE.S.prefs), FE.paint())`); await clean();
});

// 3.6: LEAVE AT ANOTHER TIME (his ask, 27 Dec): the Leave home time on a plan's outing opens the car on the morning's line. Slid earlier,
// the time is his, and the plan, Home and the widget all say it; Reset gives back the app's own
await step('leave at another time', async () => {
  await clean(); const P = JSON.stringify(await js(`(() => { const r = FE.S.events.find(r => /^Test Storytime/.test(r.title) && r.day === FE.today() + 1); if (!r) return null; addPlan(planOfEvent(r)); FE.paint(); return planIdOf('ev', r.id, r.day); })()`));
  if (P === 'null') return skip('leave at another time: no storytime tomorrow');
  const widgetLv = async () => { await wait(1500); const m = FAKE ? JSON.parse(await js('window.__widget ?? "null"')) : model(); return (m?.lead ?? []).find(o => o.pg === JSON.parse(P))?.lv ?? null; };
  await js(`FE.ACTS.outing({ dataset: { p: ${P} } })`); await wait(1200); const own = await js(`leaveAt(FE.S.plans[${P}])`);
  await tap('#panel [data-act=oleave]', .5, .5, 1000); await at('#pnl #lvr'); await shot('31a-leave-at'); is('3.10: its title doesn’t say the time’s own words', await text('#pnl h2'), 'When to leave');
  const xy = JSON.parse(await js(`JSON.stringify((() => { const i = document.querySelector('#pnl #lvr'), r = i.getBoundingClientRect(), x = m => (r.left + 22 + (r.width - 44) * (m - i.min) / (i.max - i.min)) * devicePixelRatio; return [x(${own}), x(${own} - 30), (r.top + r.height / 2) * devicePixelRatio].map(Math.round); })())`));
  sh(`input swipe ${xy[0]} ${xy[2]} ${xy[1]} ${xy[2]} 700`); await wait(1500);
  const lv = await js(`FE.S.plans[${P}].leave ?? null`), want = JSON.parse(await js(`JSON.stringify([leaveAt(FE.S.plans[${P}]), ('Leave at ' + hmS(${lv ?? 0})).replace(/\\s+/g, ' '), D.msOf(FE.today() + 1, ${lv ?? 0})])`));
  await tab('today', 300); await wday(String(await js('FE.today() + 1'))); const home1 = await text('#view .say');
  is('3.6: the car slid half an hour earlier (' + own + ' → ' + lv + '): the time is his, and the plan, Home and the widget say it: ' + home1, [lv != null && Math.abs(lv - (own - 30)) <= 5, want[0] === lv, !!home1?.includes(want[1]), await widgetLv() === want[2]], [true, true, true, true]);
  await js(`FE.ACTS.outing({ dataset: { p: ${P} } })`); await wait(1000); await tap('#panel [data-act=oleave]', .5, .5, 1000); await tap('#pnl [data-act=lvusual]', .5, .5, 1200);
  const back0 = JSON.parse(await js(`JSON.stringify((p => [p.leave ?? null, leaveAt(p) === leaveOf(p), D.msOf(p.day, leaveOf(p))])(FE.S.plans[${P}]))`));
  is('…and Reset gives back the app’s own time, the widget’s too', [back0[0], back0[1], await widgetLv() === back0[2]], [null, true, true]);
  await clean();
});

// 2.12: TICKETS AND BOOKING, sealed on the phone: a confirmation number and a link; the viewer at full brightness; Running late moving the
// calendar entry in place; the outing's steps past leaving (parking from OpenStreetMap, the stand-in's here), the tickets coming up once
// parked; a screenshot shared to the app
await step('tickets, parking and the walk in', async () => {
  await tab('today', 500); const plan = await js(`(() => { const t = D.dayOf(Date.now()), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), s = Math.ceil((c + 90) / 15) * 15; if (s > 1380) return null; const p = FE.ideas.LIST.find(p => p.io === 'in' && !p.drive && p.cost && !/^free/i.test(p.cost)); if (!p) return null; const id = 'idea|' + p.id + '|' + t; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: s, end: s + 90, title: p.n, place: p.area || '', cat: p.c, at: Date.now(), st: {} }; FE.paint(); return id; })()`);
  if (!plan) return skip('tickets: no time left today for an outing (after 11 PM)'); const P = JSON.stringify(plan);
  await js(`FE.ACTS.calback({ dataset: { p: ${P} } })`); await wait(700); const calOf = () => js(`String(FE.S.plans[${P}].cal || '')`), at0 = c => c && !FAKE ? +((sh(`content query --uri content://com.android.calendar/events --projection dtstart --where "_id=${c}"`).match(/dtstart=(\d+)/) ?? [])[1] ?? 0) : 0;
  const c1 = await calOf(), n1 = at0(c1); await js(`FE.ACTS.olate({ dataset: { p: ${P} } })`); await wait(700); const c2 = await calOf(), n2 = at0(c2);
  yes('2.12: Running late moves its calendar entry in place (the same one, 10 minutes later): ' + c1 + ' → ' + c2 + ', ' + (n2 - n1) / 60000 + ' min', !!c1 && c1 === c2 && (FAKE || n2 - n1 === 600000));
  await js(`FE.ACTS.outing({ dataset: { p: ${P} } })`); await wait(1000); yes('the outing says none are saved yet, with the way to add them: ' + await text('#panel [data-act=tix]'), /No tickets saved yet|None saved yet/.test(await body())); await tap('#panel [data-act=tix]', .5, .5, 1100); yes('…a tap opens Tickets', await js('FE.S.info === "tix"') && await has('#panel [data-act=tixadd]')); await shot('31-tickets');
  // the field takes the keyboard by itself (a tap on it as the keyboard comes up would land on a key)
  const typeIn = async (id, words) => { if (!await until(`document.activeElement?.id === ${JSON.stringify(id)}`, 3000)) await tap('#' + id, .5, .5, 800); await wait(500); sh('input text ' + words); await wait(600); await js('document.activeElement?.blur()'); await wait(700); };
  await tap('#panel [data-act=tixadd][data-k=code]', .5, .5, 1200); await typeIn('tixc', 'ABC12345'); await tap('[data-act=tixsave][data-k=code]', .5, .5, 1000);
  // 3.16: what it is, and whose, after it's saved, and whenever
  await tap('#panel [data-act=tixed]', .5, .5, 1000); await tap('#pnl [data-act=tixw][data-w=res]', .5, .5, 600); await shot('31a2-change-a-ticket'); await tap('#pnl [data-act=tixedok]', .5, .5, 900);
  yes('3.16: what a ticket is can be changed after it’s saved: ' + await text('#panel .tixr'), /^Reservation/.test(await text('#panel .tixr') ?? ''));
  await tap('#panel [data-act=tixadd][data-k=link]', .5, .5, 1200); await typeIn('tixu', "'https://example.com/tickets/42'"); await tap('[data-act=tixsave][data-k=link]', .5, .5, 1000);
  const sealed = await js('FamilyAndroid.sealRead("tix")') ?? '', loose = await js('Object.keys(localStorage).some(k => (localStorage.getItem(k) || "").includes("ABC12345"))');
  yes('a confirmation number and a link, sealed on the phone (none in the page’s storage): ' + await js(`(FE.S.tix[${P}]?.L ?? []).map(t => t.k + '/' + t.w).join(', ')`), /ABC12345/.test(sealed) && /example\.com\/tickets\/42/.test(sealed) && !loose); yes('…the first one marks it booked', await js(`!!FE.S.plans[${P}].st.booked`)); await shot('31b-tickets-saved');
  await tap('#panel .bar [data-act=tixshow]', .5, .5, 1300); const tn = () => text('#panel .tv-n, .tshow .tfoot, .tshow');
  yes('the viewer: a ticket a screen, the screen all the way up: ' + (await tn() ?? '').slice(0, 80), await js('FE.S.info === "tixshow" && !!document.querySelector(".tshow .code") && FamilyAndroid.isBright()')); await shot('31c-ticket-viewer');
  await tap('[data-act=tixstep][data-d="1"]', .5, .5, 1000); yes('…Next goes to the next one', await js('(() => { const s = document.querySelector(".tstrip"); return !s || s.scrollLeft > 40; })()')); await back(); yes('…and Back turns the screen down again', await js('!FamilyAndroid.isBright() && FE.S.info === "tix"')); await tab('today', 400);
  // the outing: steps past leaving, parking near the place (asked by the place's point), the tickets once parked
  await js(`FE.ACTS.outing({ dataset: { p: ${P} } })`); await wait(1500); const steps = await js('[...document.querySelectorAll("#panel .th .st")].map(l => l.innerText.replace(/\\s+/g, " ")).join(" | ")');
  yes('the outing’s line goes on past leaving: park, then inside with the tickets: ' + steps, /Park/.test(steps) && /ticket/i.test(steps)); yes('…with the closest place to park', await until('/Closest|walk/.test(document.getElementById("panel").innerText)', 15000)); await shot('31d-outing-parking');
  const lots = () => js('[...document.querySelectorAll("#pnl [data-act=parkpick]")].map(b => b.closest(".lots > div")?.querySelector("h3")?.textContent).join(", ")');
  await tap('#panel [data-act=lots]', .5, .5, 1000); is('…the closest anyone can use, the private lot and the store’s left out', await lots(), 'Free Lot, Test Garage'); await shot('31d2-lots');
  // 3.8: what OpenStreetMap's answer gives (the lot the outing leads with), not the words of the question; asked politely: each once, 20 a day at most
  const asked = (await seen()).filter(x => x.startsWith('overpass-api.de/')), park = (await body()).match(/Park at [^.·]{0,40}/)?.[0] ?? '';
  yes('…asked of OpenStreetMap each once, 20 a day at most (' + asked.length + '), and the outing parks at the closest lot anyone can use: ' + park, asked.length >= 1 && asked.length <= 20 && new Set(asked).size === asked.length && /^Park at Free Lot\b/.test(park));
  // 3.7: Free and Paid, each led by its best; the most he'll pay (Free only leaves the garage out, and says so); the cost/benefit card by
  // itself when the garage is the closer one (moved on this phone only, then put back)
  const after = t => js(`(l => l?.nextElementSibling?.querySelector('h3')?.textContent ?? '')([...document.querySelectorAll('#pnl .lab')].find(e => e.textContent === ${JSON.stringify(t)}))`), limit = () => js('document.querySelector("#pnl [data-act=parkmaxp]")?.parentElement?.textContent ?? ""');
  yes('3.7: Where to park has Free and Paid, each led by its best: Free ' + await after('Free') + ', Paid ' + await after('Paid') + ' · ' + await limit(), await after('Free') === 'Free Lot' && await after('Paid') === 'Test Garage' && /Most you’ll pay: No limit/.test(await limit()));
  const once = (await text('#pnl .lots') ?? '').replace(/\s+/g, ' '); yes('3.10: each spot’s line says only what its heading doesn’t: ' + once.slice(0, 140), !!once && !/Nothing busy to cross|\bFree\.|Paid, price/.test(once));
  await tap('#pnl [data-act=parkmaxp]', .5, .5, 1000); await tap('#pnl [data-act=parkmaxset][data-v="0"]', .5, .5, 1400); const only = await lots(), line = await limit(); await shot('31d2b-free-only');
  await tap('#pnl [data-act=parkmaxp]', .5, .5, 1000); await tap('#pnl [data-act=parkmaxset][data-v="-1"]', .5, .5, 1400);
  yes('3.7: Most you’ll pay, Free only: the garage is left out, and the line says so (' + only + ' · ' + line + '); No limit brings it back: ' + await lots(), only === 'Free Lot' && /^Free only: one paid spot is left out/.test(line) && await lots() === 'Free Lot, Test Garage' && await js('FE.S.prefs.parkMax === undefined && FE.S.pnl?.k === "lots"'));
  const K = JSON.stringify(await js(`parkKey(FE.destOf(FE.S.plans[${P}]).at)`));
  await js(`(() => { const a = PARK2[${K}], v = FE.destOf(FE.S.plans[${P}]).at; window.__p2 = JSON.stringify(a); a.L = a.L.map(x => x.n === 'Test Garage' ? { ...x, at: [+(v[0] + .0003).toFixed(5), v[1]] } : x.n === 'Free Lot' ? { ...x, at: [+(v[0] + .003).toFixed(5), v[1]] } : x); S.parkV++; paintPnl(); })()`); await wait(700);
  const weigh = await js('[...document.querySelectorAll("#pnl .vs")].at(-1)?.nextElementSibling?.textContent ?? ""'); await js('document.querySelector("#pnl .vs")?.scrollIntoView({ block: "center" })'); await wait(400); await shot('31d2c-cost-benefit');
  yes('3.7: the garage closer (on this phone only): the cost/benefit card comes up by itself, in place, and weighs them: ' + weigh, await js('document.querySelectorAll("#pnl .vs").length') >= 4 && /Cost\/benefit/.test(await text('#pnl .sheet') ?? '') && /^Test Garage saves \d+ minutes on foot, \d+ each way, but its price isn’t known\./.test(weigh));
  const twins = await js('[...document.querySelectorAll("#pnl .vs")].map(e => [...e.querySelectorAll("b")].map(b => b.textContent)).filter(b => b.length === 2 && b[0] === b[1]).map(b => b[0]).join(", ")'), both = await js('[...document.querySelectorAll("#pnl .m")].map(e => e.textContent).find(t => t.startsWith("Both: ")) ?? ""'); yes('3.10: …only what differs is side by side, and what’s the same is said once under it: ' + both, !twins && !!both);
  await js(`(() => { PARK2[${K}] = JSON.parse(window.__p2); S.parkV++; paintPnl(); })()`); await wait(600);
  // 3.6: Not this one never comes up again for the place; his own spot, from coordinates pasted in, is the plan's lot from then on
  await tap('#pnl [data-act=parkno]', .5, .5, 1200); const left = await lots(); yes('3.6: Not this one: the first lot is gone from the place’s list for good, the next one stays: ' + left, left === 'Test Garage' && await js(`PARKME.x.some(y => y.n === 'Free Lot')`));
  const spot = await js(`(v => [+(v[0] + .0009).toFixed(5), +(v[1] - .0012).toFixed(5)])(FE.destOf(FE.S.plans[${P}]).at)`);
  await tap('#pnl [data-act=spotadd]', .5, .5, 1000); await typeIn('spotq', spot.join(',')); await tap('#pnl [data-act=spotfind]', .5, .5, 1000); await shot('31d3-own-spot'); await tap('#pnl [data-act=spotkeep]', .5, .5, 1200);
  yes('3.6: his own spot, pasted as coordinates, is the plan’s lot: ' + await js(`JSON.stringify(FE.S.plans[${P}].lot ?? null)`), await js(`(k => !!k && !k.auto && k.at[0] === ${spot[0]} && k.at[1] === ${spot[1]})(FE.S.plans[${P}].lot)`) && /Park at your spot/i.test(await body()));
  // 3.6: Directions go to the lot until We've parked, then to the door (in his directions app: on the test phone, the stand-in for Waze)
  if (!FAKE) { try { adb('install', '-r', process.env.WAZE ?? 'out/waze.apk'); } catch (e) { console.log('the stand-in for Waze: ' + String(e.message).slice(0, 200)); } await js('FamilyAndroid.widgetTap("gps", "com.waze")'); }
  const went = async () => { if (FAKE) { const o = JSON.parse(await js('window.__opened ?? "{}"')); return o.ll ? 'll=' + o.ll.map(v => (+v).toFixed(6)).join(',') : 'q=' + (o.q ?? ''); } const d = sh('dumpsys activity activities | grep -o -m1 -E "dat=https://waze.com/ul[^ ]+" || true').match(/[?&](ll|q)=([^&]+)/); return d ? d[1] + '=' + decodeURIComponent(d[2]) : ''; }, toSpot = 'll=' + spot.map(v => v.toFixed(6)).join(',');
  await js('window.__opened = null'); await tap('#panel [data-act=ogo]', .5, .5, 2500); const w1 = await went(); console.log('We’re leaving opens: ' + top()); await home(); yes('on the way: the bar says We’ve parked: ' + await text('#panel .bar'), await has('#panel .bar [data-act=opark]')); await shot('31e-outing-driving');
  await js('window.__opened = null'); await tap('#panel .bar [data-act=odir]', .5, .5, 2500); const w2 = await went(); await home();
  is('3.6: We’re leaving, and Directions on the way, go to his spot: ' + w1, [w1, w2], [toSpot, toSpot]);
  await tap('#panel .bar [data-act=opark]', .5, .5, 1600); yes('parked: the tickets come up, the screen all the way up', await js('FE.S.info === "tixshow" && FamilyAndroid.isBright()')); await shot('31f-tickets-at-the-door');
  await back(); yes('…Back is the outing, saying We’re in', await js('FE.S.info === "outing" && !FamilyAndroid.isBright()') && await has('#panel .bar [data-act=oin]')); await tap('#panel .bar [data-act=oin]', .5, .5, 1000); yes('…and in', await js(`!!FE.S.plans[${P}].inside`)); await shot('31f2-inside');
  await js(`window.__opened = null; FE.ACTS.odir({ dataset: { p: ${P} } })`); await wait(2500); const w3 = await went(), door = await js(`goesTo(FE.S.plans[${P}])`); await home();
  yes('3.6: …and once parked, Directions go to the door: ' + w3, !!door && w3 === 'q=' + door);
  if (!FAKE) { await js('FamilyAndroid.widgetTap("gps", "")'); try { adb('uninstall', 'com.waze'); } catch {} }
  // 3.16: THE WHOLE WAY WITH REAL PICTURES: three made-up ones (one code; two codes, one of them light on dark; no code at all), shared from
  // another app, kept before any question, found again, opened at the door with the code large, bigger with two fingers, removed and put back,
  // and one locked the way 3.15 did it still opening
  if (!FAKE) {
    let can = false; try { adb('install', '-r', 'out/sharer.apk'); can = true; } catch (e) { console.log('the stand-in that shares: ' + String(e.message).slice(0, 300)); }
    const share = (files, type = 'image/png') => sh(`am start -W -n app.test.sharer/.S --es files "${files}" --es type "${type}" --es testBase ${BASE}`);
    const head = f => { try { return sh(`run-as ${PKG} xxd -p -l 4 no_backup/${f}`).trim(); } catch { return ''; } }, inbox = () => js('tixIn().length'), sealedNow = () => js('FamilyAndroid.sealRead("tix")'), why = () => js('JSON.stringify([S.info, S.tixErr ?? [], tixIn().length, FamilyAndroid.sealRead("tix").length])');
    yes('3.16: the stand-in that shares tickets is on the test phone', can);
    if (can) {
      share('one.png'); const got = await until('FE.S.info === "tixin" && tixIn().length === 1 && !S.tixBusy', 12000); await wait(600); await shot('31g-save-to-which-plan'); const id1 = await js('tixIn()[0]?.id ?? ""'); if (!got) console.log('   ' + await why());
      yes('3.16: a screenshot shared from another app is kept, sealed, before anything is asked', got && !!id1 && (await sealedNow()).includes(id1) && head(`tix/${id1}-0.sealed`) === '46455332');
      await back(); yes('…so Back loses nothing', await inbox() === 1 && await js('FE.S.info !== "tixin"'));
      share('one.png,two.png'); const two = await until('FE.S.info === "tixin" && tixIn().length === 3 && !S.tixBusy', 15000); await wait(500); await shot('31g2-two-at-once'); yes('…several shared at once are all kept: ' + await text('#panel h1') + ' ' + await text('#panel .say'), two && /they for/.test(await text('#panel h1') ?? ''));
      await tap('#panel [data-act=tixlater]', .5, .5, 1000); await tab('plans', 900); await tap('#view [data-act=tixs]', .5, .5, 1200); await until('tixIn().every(t => t.qs)', 20000); await wait(500); await shot('31i-all-tickets'); yes('…and wait in Tickets, on Plans: ' + (await body()).slice(0, 160), /Not with a plan yet/.test(await body()) && await count('#panel .tixr') === 3);
      await tap('#panel .tixr:nth-child(2) [data-act=tixed]', .5, .5, 1000); await tap('#pnl [data-act=tixdrop]', .5, .5, 700); const one = await inbox(); await shot('31i2-removed-undo'); await tap('#toast [data-act=toastdo]', .5, .5, 900); yes('…Remove is one tap, and Undo puts it back (' + one + ', then ' + await inbox() + ')', one === 2 && await inbox() === 3);
      await tap('#panel .tixr:nth-child(2) [data-act=tixed]', .5, .5, 1000); await tap('#pnl [data-act=tixdrop]', .5, .5, 3000);
      await js('S.tixSel = [...tixIn()]; openPage("tixin")'); await wait(700); await tap('#panel [data-act=tixinto][data-p=' + P + ']', .5, .5, 1500); yes('…and go with the plan he picks: ' + await js(`(FE.S.tix[${P}]?.L ?? []).map(t => t.k).join(', ')`), await js(`(FE.S.tix[${P}]?.L ?? []).filter(t => t.k === "pic").length`) === 2 && await inbox() === 0); await shot('31g3-with-the-plan');
      // at the door: the codes, found, one a screen; what's on the phone's own screen is read the way a scanner would (at three sizes, as the app does: this reader misses a clear code at one size now and then)
      await js(`FE.ACTS.tixshow({ dataset: { p: ${P}, i: 2 } })`); await until('document.querySelectorAll(".tqr.ok").length === 3', 9000); await wait(1200); await shot('31c2-its-code-at-the-door');
      const readScreen = async () => js(`new Promise(ok => { const i = new Image(); i.onload = () => { let r = null; for (const z of [1, .75, .5]) { const c = document.createElement('canvas'); c.width = Math.round(i.width * z); c.height = Math.round(i.height * z); const g = c.getContext('2d'); g.drawImage(i, 0, 0, c.width, c.height); r ??= QR.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' }); } ok(r?.data ?? ''); }; i.onerror = () => ok('no picture'); i.src = 'data:image/png;base64,${(await screen()).toString('base64')}'; })`);
      const reads = [await readScreen()]; for (let k = 0; k < 2; k++) { await tap('[data-act=tixstep][data-d="1"]', .5, .5, 1400); reads.push(await readScreen()); } await shot('31c3-a-dark-code-turned-light');
      is('3.16: each code by itself, large, a screen each, and the phone’s own screen reads as the ticket it is', reads, ['TEST-TICKET-1', 'TEST-TICKET-2', 'TEST-TICKET-3']);
      const share0 = await js('document.querySelector(".tqc").getBoundingClientRect().width / innerWidth'); yes('…most of the way across the screen: ' + Math.round(share0 * 100) + '%', share0 > .7);
      const same = await js('(() => { const a = document.querySelector(".tstrip"); FE.paint(); FE.paint(); return a === document.querySelector(".tstrip"); })()'); yes('…and not drawn again when something changes behind it', same);
      // a PDF of two pages, each with a code, and one shared while the app is closed
      await back(); share('two-pages.pdf', 'application/pdf'); await until('FE.S.info === "tixin" && tixIn().length === 1 && !S.tixBusy', 15000); await until('tixIn().every(t => t.qs)', 30000); await wait(400); await shot('31g4-a-pdf');
      yes('3.16: a PDF of two pages is kept, and each page’s code is found: ' + await js('JSON.stringify(tixIn().map(t => [t.k, t.p, (t.q ?? []).map(c => c[0])]))'), await js('JSON.stringify(tixIn().map(t => [t.k, t.p, (t.q ?? []).map(c => c[0])]))') === '[["pdf",2,[0,1]]]');
      await js(`FE.ACTS.tixshow({ dataset: { p: 'in', i: 0 } })`); await until('document.querySelectorAll(".tqr.ok").length === 2', 9000); await wait(900); const pdf = [await readScreen()]; await tap('[data-act=tixstep][data-d="1"]', .5, .5, 1400); pdf.push(await readScreen()); is('…and both read off the phone’s own screen', pdf, ['TEST-PDF-1', 'TEST-PDF-2']); await shot('31c5-a-pdfs-code');
      sh(`am force-stop ${PKG}`); await wait(800); share('none.png'); await wait(2500); await attach(); const cold = await until('window.FE && FE.S.info === "tixin" && tixIn().length === 2 && !S.tixBusy', 40000); if (!cold) console.log('   ' + await why());
      yes('3.16: one shared while the app was closed is kept too, and the app opens on it', cold); await loaded(); await until('tixIn().every(t => t.qs)', 30000); await wait(500); await shot('31g5-shared-while-closed');
      // a picture with no code in it: as wide as the screen, bigger with two fingers, and kept that way
      const plain = await js('tixIn().findIndex(t => !t.q)'); await js(`FE.ACTS.tixshow({ dataset: { p: 'in', i: ${plain} } })`); await wait(1500); await js(`tixGo(tixFaces(tixOrder('in')).findIndex(x => x.i === ${plain}))`); await wait(900);
      const F = await js('(() => { const e = [...document.querySelectorAll(".tpaper")].find(e => { const r = e.getBoundingClientRect(); return r.left >= -2 && r.left < 20; }), r = e.getBoundingClientRect(); e.id = "pinched"; return [r.left + r.width / 2, r.top + r.height / 2, r.width]; })()'), touch = (type, d) => cdp('Input.dispatchTouchEvent', { type, touchPoints: d == null ? [] : [{ x: F[0] - d, y: F[1], id: 1 }, { x: F[0] + d, y: F[1], id: 2 }] });
      await touch('touchStart', 40); for (let d = 50; d <= 110; d += 10) { await touch('touchMove', d); await wait(30); } await touch('touchEnd'); await wait(500); const z = await js('+document.getElementById("pinched").dataset.z || 1');
      if (z === 1) skip('two fingers: the test phone’s page wouldn’t take a two-finger touch'); else yes('3.16: two fingers make a picture bigger (' + z.toFixed(2) + ' times), with Keep it like this under it', z > 1.8 && await js('getComputedStyle(document.querySelector("#pinched + .tmore .tz1")).display !== "none"')); await shot('31c4-bigger');
      if (z > 1) { await js('document.querySelector("#pinched + .tmore [data-act=tixkeep]").click()'); await wait(700); yes('…and it opens that way from then on', await js(`!!tixIn()[${plain}].v`)); }
      await back(); await tab('today', 400);
      // from before 3.16: a list and a picture locked the slow way still open after the update, and change over by themselves
      const idA = await js(`FE.S.tix[${P}].L.find(t => t.k === 'pic').id`), old = await js(`FamilyAndroid.sealOldTest('tix') && FamilyAndroid.sealOldTest('${idA}-0')`), h0 = [head('sealed/tix.sealed'), head(`tix/${idA}-0.sealed`)];
      sh(`am force-stop ${PKG}`); await start(); await attach(); await loaded(); const nA = await js(`tixOf(${P}).length`), opens = () => js(`new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth); i.onerror = () => ok(0); i.src = 'tix/${idA}-0?r=' + Date.now(); })`), w0 = await opens();
      await wait(9000); const h1 = [head('sealed/tix.sealed'), head(`tix/${idA}-0.sealed`)], w9 = await opens();
      yes('3.16: tickets locked the way 3.15 did it still open after the update (' + nA + ' of them), and are changed over by themselves: ' + h0 + ' → ' + h1, old && h0.every(h => h && h !== '46455332') && nA === 4 && w0 === 1080 && h1.every(h => h === '46455332') && w9 === 1080);
      const ms = await js(`(async () => { const t = performance.now(); await opens0(); return Math.round(performance.now() - t); async function opens0() { const r = await fetch('tix/${idA}-0?t=1'); await r.arrayBuffer(); } })()`); console.log('   one opens in ' + ms + ' ms (this test phone has no security chip to be slow, so it says nothing about his)');
      // the phone's own picker opens, and picking nothing says nothing. Two of the made-up tickets go into the phone's pictures for it first
      try { execFileSync('node', [new URL('pictures.mjs', import.meta.url).pathname, 'out/pics']); for (const n of ['one', 'two']) { adb('push', `out/pics/${n}.png`, `/sdcard/Pictures/${n}.png`); sh(`am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/${n}.png`); sh(`content call --uri content://media/ --method scan_file --arg /storage/emulated/0/Pictures/${n}.png 2>&1 || true`); } await wait(2500); } catch (e) { console.log('pictures for the picker: ' + String(e.message).slice(0, 200)); }
      await js(`FE.ACTS.tix({ dataset: { p: ${P} } })`); await wait(900); await tap('#panel [data-act=tixadd][data-k=pic]', .5, .5, 4000); const picker = top(); await shot('31j-picker'); const seenPics = findAll(ui(), /photo taken|Photo|Media/i).slice(0, 12); console.log('   picker: ' + picker + ' ' + JSON.stringify(seenPics.map(x => x.t).slice(0, 5)));
      const pics = seenPics.filter(x => /taken/i.test(x.t)); if (pics.length >= 2) { for (const x of pics.slice(0, 2)) { sh(`input tap ${x.x} ${x.y}`); await wait(900); } await shot('31j2-two-picked'); const add = findAll(ui(), /^(Add|Done)( \(?\d+\)?)?$/i)[0]; if (add) { sh(`input tap ${add.x} ${add.y}`); await wait(2500); } }
      const more = await until(`tixOf(${P}).length === 6 && !S.tixBusy`, 8000); if (more) { yes('3.16: two picked at once in the phone’s own picker are both saved: ' + await text('#toast'), true); await wait(800); await shot('31j3-both-saved'); await js(`(() => { S.tix[${P}].L.splice(4); tixSave(); })()`); }
      else { await home(); skip('picking two at once: the picker’s pictures couldn’t be tapped from here'); yes('…picking nothing says nothing', !/No ticket/.test(await text('#toast') ?? '')); }
      // 3.16: a picture from a new phone's camera, 48 million dots: made smaller, not turned away, and its code still found
      await js('(() => { delete S.tix.in; tixSave(); })()'); share('big.png'); await wait(1500); const big = await until('tixIn().length === 1 && !S.tixBusy', 30000), bid = big ? await js('tixIn()[0].id') : ''; yes('3.16: a picture of 8,000 by 6,000 is saved', big);
      if (big) { yes('…small enough to show, with its code found', await js(`new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth); i.onerror = () => ok(0); i.src = 'tix/${bid}-0?r=1'; })`) === 4000 && await until('(tixIn()[0]?.q?.length ?? 0) === 1', 40000)); await shot('31k-a-big-picture'); }
      // 3.16: Take a picture: the phone's own camera, and what it took is saved with the plan
      try {
        await home(); await tab('today', 400); await js(`FE.ACTS.tix({ dataset: { p: ${P} } })`); await wait(900); const n0 = await js(`tixOf(${P}).length`); await tap('#panel [data-act=tixadd][data-k=cam]', .5, .5, 2500); const ask = findAll(ui(), /^(While using the app|Only this time)$/i)[0]; if (ask) { sh(`input tap ${ask.x} ${ask.y}`); await wait(3500); }
        for (let i = 0; i < 3; i++) { const b = findAll(ui(), /^(Next|Got it|Deny|Continue|Skip)$/i)[0]; if (!b) break; sh(`input tap ${b.x} ${b.y}`); await wait(1500); } const cam = top(); await shot('31l-the-camera'); console.log('   the camera: ' + cam);
        if (!cam || cam === MAIN) { skip('taking a picture: no camera app opened here (' + cam + ')'); }
        else { await key('CAMERA', 5000); const done = findAll(ui(), /^(Done|OK|Accept|Use photo|✓)$/i)[0]; if (done) { sh(`input tap ${done.x} ${done.y}`); await wait(3000); } const got = await until(`tixOf(${P}).length === ${n0 + 1} && !S.tixBusy`, 15000); if (got) { yes('3.16: a picture taken with the camera is saved with the plan', true); await shot('31l2-taken'); yes('…and the camera’s own copy is gone', !/camera\.jpg/.test(sh(`run-as ${PKG} ls cache/share 2>&1 || true`))); await js(`(() => { S.tix[${P}].L.splice(${n0}); tixSave(); })()`); } else { await shot('31l2-not-taken'); await home(); skip('taking a picture: this test phone’s camera app couldn’t be worked from here'); } }
      } catch (e) { await home(); skip('taking a picture: ' + String(e.message).split('\n')[0]); }
      await js('(() => { delete S.tix.in; delete S.tix.bin; tixSave(); })()'); await tab('today', 400); try { adb('uninstall', 'app.test.sharer'); } catch { }
    }
  }
  // 3.7: once he's left there's no Not going on its page (the outing ends as it always has). Taken off anyway (the test tidying up), its
  // tickets stay, and its page's one next step is their money back (tickets first, before another day), which opens them
  await tab('today', 400); await js(`FE.S.iday = FE.today(); FE.openIdea(FE.S.plans[${P}].ref)`); await wait(1000); yes('3.7: once he’s left, its page has no Not going', await js(`FE.S.idea === FE.S.plans[${P}].ref`) && await has('#panel .th .st') && !(await has('#panel .rsvp')));
  await js(`FE.ACTS.unplan({ dataset: { p: ${P} } })`); await wait(800); const said = await text('#toast'), nx = await js(`document.querySelector('#panel [data-act=offtix]')?.closest('.st')?.innerText.replace(/\\s+/g, ' ') ?? ''`), day2 = await has('#panel [data-act=offday]'); await shot('31h-called-off-with-tickets');
  if (nx) await tap('#panel [data-act=offtix]', .5, .5, 1200);
  yes('taken off: its tickets stay, and its page’s next step is their money back, which opens them: ' + said + ' · ' + nx, /tickets kept/i.test(said ?? '') && await js(`(FE.S.tix[${P}]?.L ?? []).length >= 2`) && /money back/.test(nx) && !day2 && await js('FE.S.info === "tix"') && /money back/.test(await text('#panel .say') ?? '') && await count('#panel [data-act=tixshow]') >= 1);
  await js(`delete FE.S.plansOff[${P}]; savePlans()`); await tab('today', 400);
});

// 3.8.1 (28 Dec, his phone: 3.6 and 3.7 didn't draw; his How it started showed parking throwing for a place on the hand-checked list whose
// point wasn't known yet). An event at the Central Library, with no point: its page and Home draw, its Park stop is there, and nothing throws
await step('parking for a place with no point yet', async () => {
  const r = await js(`(() => { const errs = []; const on = e => errs.push(String(e.message ?? e.reason?.message ?? e.reason)); addEventListener('error', on); addEventListener('unhandledrejection', on);
    const t = FE.today(), base = FE.S.events.find(r => !r.deal && r.start >= 0 && r.day > t && !isCar({ r })) ?? FE.S.events[0], ev = { ...base, id: 'T:central-no-point', title: 'Toddler Time (test)', place: 'Central Library', town: '', lat: undefined, lon: undefined, geo: undefined, about: undefined };
    FE.S.events.push(ev); const v0 = venueOf({ r: ev }); for (const q of [v0.q, whereOf(ev) || '']) if (q) delete GEO[geoKey(q)];   // its point not known yet, as on his phone
    for (const x of PARKAT.find(e => e.m.test('Central Library'))?.lots ?? []) if (x.a) GEO[geoKey(x.a)] = [38.0458, -84.4962, Date.now()];   // while its lot's address is known: then 3.6 to 3.8 measured from nowhere and threw
    const vat = venueOf({ r: ev }).at; let c = null, why = ''; try { c = parkPickOf({ r: ev }); } catch (e) { why = e.message; }
    let painted = false; try { FE.paint(); painted = true; } catch (e) { why ||= e.message; }
    try { FE.openSheet(ev.id); } catch (e) { why ||= e.message; }
    return JSON.stringify({ why, st: c?.st ?? null, vat, painted, errs }); })()`);
  await wait(1200); const o = JSON.parse(r), page = await body();
  yes('3.8.1: an event at the Central Library with no point yet: parking is worked out without an error, and the page draws: ' + JSON.stringify(o).slice(0, 160), o.vat == null && !o.why && o.painted && o.st !== 'err' && o.st !== 'car' && !o.errs.length && /Toddler Time/.test(page));
  await js('for (let i = 0; i < 4 && (FE.S.open || FE.S.info); i++) FE.back(); FE.S.events = FE.S.events.filter(r => r.id !== "T:central-no-point"); FE.paint()');
});

// 2.5: the small widgets beside the big one: Next up, the search bar (Find, ready to type) and Pick for me (Decide)
await step('the small widgets', async () => {
  if (FAKE) return skip('the small widgets: only on Android');
  await key('HOME', 800); await lab('next:179x204,search:374x70,pick:179x70', 2000);
  const xml = ui(); fs.writeFileSync(`${OUT}/ui-small-widgets.xml`, xml); await shot('27-small-widgets');
  const bar = findAll(xml, /^Search, or say what you want$/)[0], pick = findAll(xml, /^One tap: the app picks/)[0];
  yes('2.5: Next up shows: ' + (findAll(xml, /^Next up: /)[0]?.t ?? ''), findAll(xml, /^Next up/).length >= 1); yes('…the search bar', !!bar); yes('…and Pick for me', !!pick);
  const wl = sh('dumpsys appwidget') + sh(`cmd package query-receivers --brief -a android.appwidget.action.APPWIDGET_UPDATE -p ${PKG} 2>&1 || true`), listed = k => new RegExp('app\\.blackmoor\\.familyevents/(app\\.blackmoor\\.familyevents)?\\.SmallWidgets\\$' + k + '\\b').test(wl);
  yes('3.3: the email shutter (2×2) and the five buttons (4×1) are in the phone’s list of widgets too', listed('Shut') && listed('Five'));
  if (bar) { sh(`input tap ${bar.x} ${bar.y}`); await wait(2500); await attach(); yes('the search bar opens Find, ready to type', await until('FE.S.tab === "explore" && document.activeElement?.id === "q"', 8000)); await shot('27a-find-ready'); await key('BACK', 600); }
  await key('HOME', 800); await lab('next:179x204,search:374x70,pick:179x70', 1500); const p2 = findAll(ui(), /^One tap: the app picks/)[0];
  if (p2) { sh(`input tap ${p2.x} ${p2.y}`); await wait(2500); await attach(); yes('Pick for me opens Decide (or says it’s all planned)', await until('FE.S.info === "decide" || /all planned/.test(document.getElementById("toast")?.textContent ?? "")', 8000)); await back(); } else yes('…Pick for me, there to tap', false);
  await key('HOME', 800);
});

// 1.16: her days off: nothing planned, so a nudge on the widget (a row, a few gold words, or an icon, as there's room) and on Home, until
// he plans one or keeps time free. The widget's date opens Nori (here: no Nori or Google Calendar on the test phone, so the app)
await step('her days off, on the widget', async () => {
  await tab('today', 300); await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; for (const k of Object.keys(FE.S.rest)) delete FE.S.rest[k]; for (const k of Object.keys(FE.S.off)) delete FE.S.off[k]; for (const k of ["plans", "rest", "off"]) localStorage.setItem("fe1." + k, "{}"); FE.paint()'); await wait(600);
  const L = await js('JSON.stringify(FE.widgetModel().off)'); yes('nothing planned on her days off: the widget is handed the nudge ' + L, L !== 'null'); yes('…and Home names them, a tap from all of them: ' + await text('#view [data-act=offdays]'), /^Test’s off /.test(await text('#view [data-act=offdays]') ?? ''));
  const OFF = /^Nothing planned on .+Opens them/;
  if (!FAKE) {
    await wait(1500); await key('HOME', 1000); await lab('374x204', 1500); let xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-days-off.xml`, xml); yes('the widget shows it: ' + findAll(xml, OFF)[0]?.t, !!findAll(xml, OFF)[0]); await shot('22-widget-days-off');
    await key('HOME', 800); await lab('374x70,179x204,374x326', 1500); const n3 = findAll(ui(), OFF).length; yes('2.5: …and on the other sizes: 4 × 1, 2 × 2 and 4 × 3 (' + n3 + ')', n3 >= 3); await shot('22a-widget-bars');
    await key('HOME', 800); await lab('374x204', 1500); xml = ui(); const date = findAll(xml, /Opens your family calendar\.$/)[0];
    if (date) { sh(`input tap ${date.x} ${date.y}`); await wait(2500); const app = top(); yes('a tap on the date opens Nori (without it Google Calendar, else the app): ' + app, !!app && !/launcher|WidgetLab/i.test(app)); await key('HOME', 1000); await lab('374x204', 1500); xml = ui(); } else yes('the date opens the family calendar', false);
    const n2 = findAll(xml, OFF)[0]; if (n2) { sh(`input tap ${n2.x} ${n2.y}`); await wait(2500); await attach(); yes('a tap on it opens her days off (3.11: on Our month)', await until('FE.S.mon && FE.S.mlook === "days" && !!document.querySelector("#view .ms.off")', 8000)); await shot('22b-days-off'); } else yes('…the days-off nudge, there to tap', false);
  } else { await tap('#view [data-act=offdays]', .5, .5, 1000); is('a tap opens her days off', await js('[FE.S.mon, FE.S.mlook]'), [true, 'days']); }
  await tap(await has('#view [data-act=oallfree]') ? '#view [data-act=oallfree]' : '#view .ms.off [data-act=orun]', .5, .5, 1200); yes('Keep them free: the nudge is gone', await js('FE.widgetModel().off === null')); await tab('today', 400);
  if (!FAKE) { await wait(1500); await key('HOME', 1000); await lab('374x204', 1500); yes('…and from the widget too', findAll(ui(), OFF).length === 0); await shot('22c-widget-no-nudge'); await key('HOME', 800); }
});

// 2.12: THE WIDGET'S EMAIL: his email app's new-mail alerts, under a cover (the shell's own alerts stand in: the test phone has no Gmail).
// Only who it's from and the subject, sealed; off forgets them. 3.0: on a short widget the emails take the answer's place while they're open
await step('the widget’s email', async () => {
  if (FAKE) return skip('the widget’s email: only on Android');
  await tab('today', 500); sh(`cmd notification allow_listener ${PKG}/${PKG}.MailListener`); await wait(1000);
  is('the email app: the shell, standing in for Gmail', await js('FamilyAndroid.widgetTap("mail", "com.android.shell")'), true); await js('FamilyAndroid.mailSet(JSON.stringify({ on: true, n: 3, how: "tap", auto: 1 }))'); await wait(1000);
  // 2.12.2: the cover works on its own, with no email yet, every time (asked for: "its function needs to be solely tied to itself, not to any emails"): each way, open and closed twice
  let xml; const empty = x => !!findAll(x, /^No new email yet/)[0], tapOn = async re => { const f = findAll(xml, re)[0]; if (f) { sh(`input tap ${f.x} ${f.y}`); await wait(2000); xml = ui(); } return !!f; };
  await key('HOME', 800); await lab('374x204', 2200); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-mail-empty.xml`, xml);
  yes('no email yet: the cover is there anyway, and nothing under it shows', !!findAll(xml, /^Emails, covered\. .*Tap to show them\.$/)[0] && !empty(xml)); await shot('32a-widget-email-empty-covered');
  for (const round of [1, 2]) {
    yes(`…a tap opens it (${round} of 2): “No new email yet”`, await tapOn(/^Emails, covered\. .*Tap to show them\.$/) && empty(xml) && !!findAll(xml, /^Cover the emails$/)[0]); if (round === 1) await shot('32a-widget-email-empty-shown');
    yes(`…and the eye covers it again (${round} of 2)`, await tapOn(/^Cover the emails$/) && !!findAll(xml, /^Emails, covered\. .*Tap to show them\.$/)[0] && !empty(xml));
  }
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "corner" }))'); await wait(500); await key('HOME', 800); await lab('374x326', 2200); xml = ui();
  yes('the corner way, no email yet: the eye is there', !!findAll(xml, /^Show the emails$/)[0] && !!findAll(xml, /^Emails, covered\. .*The corner button shows them\.$/)[0] && !empty(xml));
  for (const round of [1, 2]) { yes(`…the eye opens it (${round} of 2)`, await tapOn(/^Show the emails$/) && empty(xml) && !!findAll(xml, /^Cover the emails$/)[0]); yes(`…and covers it again (${round} of 2)`, await tapOn(/^Cover the emails$/) && !!findAll(xml, /^Show the emails$/)[0] && !empty(xml)); }
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "swipe" }))'); await wait(500); await key('HOME', 800); await lab('374x204', 2200); xml = ui();
  const boxOf = (x, id) => { const m = new RegExp('resource-id="[^"]*:id/' + id + '"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"').exec(x); return m ? m.slice(1).map(Number) : null; };
  const slide = async up => { const L = boxOf(xml, 'mlist'); if (L) { const x = (L[0] + L[2]) >> 1, h = L[3] - L[1]; sh(up ? `input swipe ${x} ${L[3] - 8} ${x} ${L[1] - h} 150` : `input swipe ${x} ${L[1] + 8} ${x} ${L[3] + h} 150`); await wait(1800); xml = ui(); } return !!L; };
  yes('the swipe way, no email yet: the cover is there', !!findAll(xml, /^Emails, covered\. .*Swipe up to show them\.$/)[0] && !empty(xml));
  for (const round of [1, 2]) {
    yes(`…a swipe up shows “No new email yet” (${round} of 2)`, await slide(true) && empty(xml) && !findAll(xml, /^Emails, covered\./)[0]); if (round === 1) await shot('32a-widget-email-empty-swiped');
    yes(`…and a swipe down covers it (${round} of 2)`, await slide(false) && !!findAll(xml, /^Emails, covered\. .*Swipe up to show them\.$/)[0] && !empty(xml));
  }
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "tap" }))'); await wait(800);
  for (const [tag, from, subj] of [['fe1', 'Anna', 'Lunch on Friday?'], ['fe2', 'Library', 'Your hold is ready']]) { sh(`cmd notification post -t '${from}' ${tag} '${subj}'`); await wait(900); }
  const st = JSON.parse(await js('FamilyAndroid.mailState()')); yes('Notification access on, and the alerts kept: ' + JSON.stringify({ access: st.access, count: st.count }), st.access === true && st.count >= 2);
  yes('…none of it in the page’s storage', await js('!Object.keys(localStorage).some(k => (localStorage.getItem(k) || "").includes("Lunch on Friday"))'));
  await openSettings(); await tap('#fives [data-k=wtaps]', .5, .5, 1000); await tap('#panel [data-act=mailset]', .5, .5, 1000); yes('Settings, The widget, Emails: on, and allowed', await js('document.querySelector("#panel .sw[role=switch]")?.getAttribute("aria-checked") === "true"') && /allowed|working|on\b/i.test(await body())); await shot('32-widget-email-settings');
  await key('HOME', 800); await lab('374x326', 2200); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-mail.xml`, xml);
  yes('3.2: two are new: the light is on behind the shutter', !!findAll(xml, /^Emails, covered\. Two new\. /)[0]); yes('the widget: the emails with the rest, covered', !!findAll(xml, /^Emails, covered\. .*Tap to show them\.$/)[0] && !findAll(xml, /^Email from Anna/)[0] && findAll(xml, /^Book ahead: /).length >= 1); await shot('32b-widget-email-covered');
  await tapOn(/^Emails, covered\. .*Tap to show them\.$/); yes('…a tap shows them, the newest first', !!findAll(xml, /^Email from Library: Your hold is ready\. Opens it\.$/)[0] && !!findAll(xml, /^Email from Anna: Lunch on Friday\?\. Opens it\.$/)[0] && findAll(xml, /^Email from Library/)[0].y < findAll(xml, /^Email from Ann/)[0].y); await shot('32c-widget-email-shown');
  yes('…and the corner button covers them again', await tapOn(/^Cover the emails$/) && !!findAll(xml, /^Emails, covered\. .*Tap to show them\.$/)[0]);
  yes('3.2: …and now that he’s seen them, none are new: the light is out', !!findAll(xml, /^Emails, covered\. None new\. /)[0] && !findAll(xml, /\bAnna\b/)[0]);
  // 2.12.1: the swipe shutter: a list of two pages (the cover, the emails), each exactly as tall as the list: a swipe up slides the cover
  // away, down slides it back, and nothing of the emails is there while it's covered. 3.0: on a 4 × 2 the answer is on the cover
  for (const size of ['374x204', '374x326']) {
    await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "swipe" }))'); await wait(500); await key('HOME', 800); await lab(size, 2200); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-mail-swipe-${size}.xml`, xml);
    const list = boxOf(xml, 'mlist'), cov = boxOf(xml, 'mcrow') ?? boxOf(xml, 'shut'); yes(`swipe at ${size}: the cover fills the list: ` + JSON.stringify({ list, cov }), !!list && !!cov && Math.abs(cov[1] - list[1]) <= 2 && Math.abs(cov[3] - list[3]) <= 2 && list[3] - list[1] >= 34 * 3);
    yes('…covered: nothing of the emails is there', !!findAll(xml, /^Emails, covered\. .*Swipe up to show them\.$/)[0] && !findAll(xml, /^Email from /)[0]); if (size === '374x204') { yes('3.0: …and the answer is there with it: ' + findAll(xml, LEAD)[0]?.t, !!findAll(xml, LEAD)[0]); await shot('32d-widget-email-swipe-covered'); }
    await slide(true); const card = boxOf(xml, 'mopen'), list2 = boxOf(xml, 'mlist'); yes('…a swipe up slides it to the emails, a whole page: ' + JSON.stringify({ card, list2 }), !!findAll(xml, /^Email from Library: Your hold is ready\. Opens it\.$/)[0] && !!card && !!list2 && Math.abs(card[1] - list2[1]) <= 2 && Math.abs(card[3] - list2[3]) <= 2); if (size === '374x204') await shot('32e-widget-email-swipe-shown');
    await slide(false); yes('…and a swipe down slides the cover back', !!findAll(xml, /^Emails, covered\. .*Swipe up to show them\.$/)[0] && !findAll(xml, /^Email from /)[0]);
    if (size === '374x204') { const a = findAll(xml, LEAD)[0]; if (a) { sh(`input tap ${a.x} ${a.y}`); await wait(3000); await attach(); is('3.0: a tap on the answer there opens the app', top(), MAIN); await tab('today', 300); } }
  }
  // 2.12.3: THE CHECK: what the phone says, step by step; a long-text alert (the shape Gmail's take); the test email end to end; and Android
  // stopping the listener, which the check shows and Restart undoes
  await ensure(); let chk = JSON.parse(await js('FamilyAndroid.mailCheck()'));
  yes('the check: on, allowed, listening, saving works, alerts seen and kept: ' + JSON.stringify({ l: chk.listening, any: chk.any, mine: chk.mine, count: chk.count, shown: chk.shown, save: chk.saveOk, whys: (chk.log ?? []).map(o => o.why).join(',') }), chk.on && chk.access && chk.listening && chk.saveOk && chk.mine >= 2 && chk.count >= 2 && (chk.log ?? []).filter(o => o.why === 'kept').length >= 2 && (chk.log ?? []).every(o => o.why === 'kept' || o.why === 'summary'));
  // (the newest can be Android's own summary of the shell's alerts, which it groups once there are two: skipped, as a summary should be)
  sh(`cmd notification post -S bigtext -t 'School office' fe3 'Early pickup Friday'`); await wait(1500); chk = JSON.parse(await js('FamilyAndroid.mailCheck()')); yes('…a long-text alert (the shape Gmail’s take) is kept too: ' + (chk.log?.[0]?.shape ?? '-'), chk.log?.[0]?.why === 'kept' && /BigText/.test(chk.log?.[0]?.shape ?? ''));
  const how = await js('FamilyAndroid.mailTest()'); await wait(3500); chk = JSON.parse(await js('FamilyAndroid.mailCheck()')); yes('…the test email (' + how + ') reaches the widget', /^(posted|direct)$/.test(how) && chk.testIn === true && (chk.log ?? []).some(o => o.why === 'test'));
  await js('FamilyAndroid.mailTestClear()'); await wait(800); yes('…and Remove the test takes it off', JSON.parse(await js('FamilyAndroid.mailCheck()')).testIn === false);
  await js('FamilyAndroid.mailUnbind()'); await wait(2500); yes('Android stopping the listener shows in the check', JSON.parse(await js('FamilyAndroid.mailCheck()')).listening === false);
  await js('FamilyAndroid.mailRelisten()'); await wait(7000); yes('…and Restart listening starts it again', JSON.parse(await js('FamilyAndroid.mailCheck()')).listening === true);
  await tab('today', 300); await js('FE.ACTS.mailcheck({ dataset: {} })'); await wait(1500); const ptxt = await body(); yes('the check page says it’s working: ' + ptxt.slice(0, 200), /\b(\d+|one|two|three) emails? (is|are) on|Working/i.test(ptxt) && /Listening|since/i.test(ptxt)); await shot('32f-email-check');
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ on: false }))'); await wait(600); const st2 = JSON.parse(await js('FamilyAndroid.mailState()')); yes('off: the widget’s emails are forgotten', st2.on === false && st2.count === 0);
  sh(`cmd notification disallow_listener ${PKG}/${PKG}.MailListener`); await js('FamilyAndroid.widgetTap("mail", "")'); await tab('today', 400);
});

// 2.13: THE WIDGET'S EMAIL FROM GMAIL ITSELF. Sign in with Google calls Google's own sheet (this test phone has no Google account and the
// test build isn't registered with Google, so Google says no, and the page has to say why); Gmail's replies, made up (test builds only),
// go through the same steps to the widget with Notification access off: the newest three of Primary, headers only, nothing asked for twice;
// Gmail off in the Google project, said in words; Sign out forgets it all
await step('the widget’s email from Gmail itself', async () => {
  if (FAKE) return skip('Gmail itself: only on Android');
  await tab('today', 500); sh(`cmd notification disallow_listener ${PKG}/${PKG}.MailListener`); is('not signed in to start with', JSON.parse(await js('FamilyAndroid.gmailState()')).in, false);
  await js('FamilyAndroid.mailSet(JSON.stringify({ on: true, n: 3, how: "tap", auto: 1 }))'); await wait(600); await js('FE.ACTS.mailset({ dataset: {} })'); await wait(1000);
  yes('Settings, The widget’s email: Sign in with Google, before the alerts: ' + await text('#panel [data-act=gmailin]'), /Gmail.*Sign in/.test(await text('#panel [data-act=gmailin]') ?? '') && await js('(() => { const g = document.querySelector("#panel [data-act=gmailin]"), a = document.querySelector("#panel [data-act=mailaccess]"); return !!g && !!a && !!(g.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); })()')); await shot('33a-gmail-signin');
  await tap('#panel [data-act=gmailin]', .5, .5, 1500); let gs = {};
  for (let i = 0; i < 40; i++) { try { gs = JSON.parse(await js('FamilyAndroid.gmailState()')); } catch { gs = {}; } if (gs.err) break; const t = top(); if (t && t !== MAIN) { console.log('Google’s screen: ' + t); if (i < 3) await shot('33b-google-sheet'); await key('BACK', 1500); } await wait(500); }
  await ensure(); gs = JSON.parse(await js('FamilyAndroid.gmailState()')); await wait(800); const gsay = await body();
  yes('…Google answers (here: no account, not registered), the app stays, and the page says why: ' + JSON.stringify({ err: gs.err, msg: gs.msg }) + ' ' + gsay.slice(0, 260), !!gs.err && gs.in === false && top() === MAIN && (gs.err === 'cancel' || /Google|Gmail/.test(gsay))); await shot('33c-gmail-answer');
  const msg = (id, from, subj, labels, ago) => ({ id, threadId: id, labelIds: labels, internalDate: String(Date.now() - ago * 60000), payload: { headers: [{ name: 'From', value: from }, { name: 'To', value: 'me@example.com' }, { name: 'Subject', value: subj }] } });
  const M = { a1: msg('a1', '"Anna" <anna@example.com>', 'Pickup at 3', ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL'], 1), a2: msg('a2', 'Big Store <deals@example.com>', 'Huge sale today', ['INBOX', 'UNREAD', 'CATEGORY_PROMOTIONS'], 2), a3: msg('a3', 'school@example.com', '', ['INBOX', 'CATEGORY_PERSONAL'], 3), a4: msg('a4', 'Library <lib@example.com>', 'Your hold is ready', ['INBOX'], 4), a5: msg('a5', 'Dentist <d@example.com>', 'Reminder', ['INBOX', 'CATEGORY_PERSONAL'], 5) };
  const list = { messages: ['a1', 'a2', 'a3', 'a4', 'a5'].map(id => ({ id, threadId: id })), resultSizeEstimate: 5 }, fake = async o => JSON.parse(await js(`FamilyAndroid.gmailFake(${JSON.stringify(JSON.stringify(o))})`));
  let f = await fake({ list, msgs: M, fresh: true, which: 'primary' }); const st = JSON.parse(await js('FamilyAndroid.mailState()'));
  yes('Gmail’s replies (made up): signed in, the newest three of Primary kept, Notification access off: ' + JSON.stringify({ ran: f.ran, n: f.n, count: st.count, access: st.access }), f.ran === '' && f.in === true && f.n === 3 && st.count === 3 && st.access === false);
  // 3.8: what it asked for, not how many times: lists (only ids), and of an email only who it's from and its subject
  const headers = u => /\/messages\?/.test(u) ? !/format=/.test(u) : /\/messages\/\w+\?format=metadata(&metadataHeaders=(From|Subject))+$/.test(u);
  yes('…it asked Gmail for lists and headers only (who from and the subject), never an email’s words: ' + JSON.stringify(f.asked), f.asked.some(u => /\/messages\/a1\?/.test(u)) && f.asked.every(headers));
  yes('…none of it in the page’s storage', await js('!Object.keys(localStorage).some(k => /Pickup at 3|\\bAnna\\b/.test(localStorage.getItem(k) || ""))'));
  await key('HOME', 800); await lab('374x326', 2200); let xml = ui(); const cov = findAll(xml, /^Emails, covered\. .*Tap to show them\.$/)[0]; if (cov) { sh(`input tap ${cov.x} ${cov.y}`); await wait(2000); xml = ui(); } fs.writeFileSync(`${OUT}/ui-widget-gmail.xml`, xml);
  yes('…the widget: covered, and a tap shows them, the promotion left out', !!cov && !!findAll(xml, /^Email from Anna: Pickup at 3\. Opens it\.$/)[0] && !!findAll(xml, /^Email from school@example\.com: \(no subject\)\. Opens it\.$/)[0] && !!findAll(xml, /^Email from Library: Your hold is ready\. Opens it\.$/)[0] && !findAll(xml, /Big Store/)[0]); await shot('33d-widget-gmail');
  yes('3.8: …and only the unread one is new: the ones read in Gmail don’t light the shutter: ' + cov?.t, /^Emails, covered\. One new\. /.test(cov?.t ?? ''));
  await ensure(); f = await fake({ list, msgs: M }); yes('…checked again: the same three, headers only', f.ran === '' && f.n === 3 && JSON.parse(await js('FamilyAndroid.mailState()')).count === 3 && f.asked.every(headers));
  f = await fake({ list, msgs: M, which: 'inbox' }); yes('…the whole inbox, picked: the newest three of it', f.ran === '' && f.which === 'inbox' && f.n === 3);
  f = await fake({ status: 403, body: JSON.stringify({ error: { code: 403, status: 'PERMISSION_DENIED', message: 'Gmail API has not been used in project 1 before or it is disabled.', details: [{ reason: 'SERVICE_DISABLED' }] } }) });
  await tab('today', 300); await js('FE.ACTS.mailcheck({ dataset: {} })'); await wait(1500); const c1 = await body(); yes('Gmail not turned on in the Google project: said in words on the check (' + f.err + '): ' + c1.slice(0, 200), f.ran === 'apioff' && /Gmail.*(isn’t|not) turned on/i.test(c1)); await shot('33e-gmail-check');
  f = await fake({ list, msgs: M, which: 'primary' }); await js('FE.ACTS.mailrecheck({ dataset: {} })'); await wait(900); const c2 = await body(); yes('…and once it works again, the check says so: ' + c2.slice(0, 160), f.ran === '' && /(three|3) emails/i.test(c2));
  await js('FamilyAndroid.gmailSignOut()'); yes('Sign out: signed out, and Gmail’s emails forgotten', await until('(() => { const g = JSON.parse(FamilyAndroid.gmailState()), m = JSON.parse(FamilyAndroid.mailState()); return g.in === false && m.count === 0; })()', 30000));
  await js('FamilyAndroid.mailSet(JSON.stringify({ on: false }))'); await wait(500); await tab('today', 400);
});

// 1.17: "How was it?" only once he has left: at the place after it started, then away. The looks here are given places (the test build's
// hook), since the test phone has no internet for the geocoder to find the place. 3.0: Home asks, a drag from 1 to 10, then a few quick taps
await step('how was it, once he has left', async () => {
  if (!FAKE) { for (const p of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION']) sh(`pm grant ${PKG} android.permission.${p} 2>&1 || true`); is('location, all the time', await js('FamilyAndroid.locState()'), 'granted'); }
  await tab('today', 400); const plan = await js(`(() => { const t = D.dayOf(Date.now()), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), p = FE.ideas.LIST.find(p => p.io === 'in' && !p.drive), id = 'idea|' + p.id + '|' + t; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: Math.max(0, c - 30), end: Math.min(1439, c + 30), title: p.n, place: p.area, cat: p.c, at: Date.now(), st: {} }; FE.paint(); return id; })()`), P = JSON.stringify(plan); await wait(1000);
  if (!FAKE) {
    const st = () => js('FamilyAndroid.leaveState()').then(j => JSON.parse(j)); yes('the outing went to Android to watch', ((await st()).list ?? []).some(x => x.id === plan));
    await js(`FamilyAndroid.leave(JSON.stringify(JSON.parse(FamilyAndroid.leaveState()).list.map(x => x.id === ${P} ? Object.assign(x, { lat: 38.0406, lng: -84.5037 }) : x)))`); await js('FamilyAndroid.leaveCheckAt(38.0407, -84.5036)'); await wait(600);
    yes('there: seen at the place after it started', !!(await st())['there:' + plan]); yes('…and nothing asked while he is there', !(await st())['done:' + plan] && !(await has('#view [data-act=rateit], #view .slide')));
    await js('FamilyAndroid.leaveCheckAt(38.10, -84.40)'); await wait(1500); yes('away: a notification asks how it was', !!(await st())['done:' + plan] && /How was /.test(sh('dumpsys notification --noredact | grep -i "android.title=" || true'))); sh('cmd statusbar expand-notifications'); await wait(1500); await shot('23a-how-was-it'); sh('cmd statusbar collapse'); await wait(600);
    await js('FEnative.resume()'); await wait(1200);
  } else { await js(`FE.S.plans[${P}].left = Date.now() - 60000; FE.S.plans[${P}].start -= 60; FE.S.plans[${P}].end = Math.max(1, FE.S.plans[${P}].end - 61); FE.paint()`); await wait(600); }
  yes('…and Home asks too: ' + await text('#view .big'), await until('/How was/.test(document.querySelector("#view .big")?.textContent ?? "")', 6000)); await shot('23-rate-on-home');
  await js(`openRate(${P})`); await wait(900); yes('its page: one drag, 1 to 10: ' + await text('#panel h1'), await has('#panel .slide')); const box = await js('(() => { const r = document.querySelector("#panel .slide").getBoundingClientRect(), k = devicePixelRatio; return [r.x * k, (r.y + r.height / 2) * k, r.width * k]; })()');
  sh(`input swipe ${Math.round(box[0] + box[2] * .2)} ${Math.round(box[1])} ${Math.round(box[0] + box[2] * .78)} ${Math.round(box[1])} 500`); await wait(900); const sc = await js('FE.S.rate?.score ?? null'); yes('…dragged: ' + sc + ' of 10', sc >= 6 && sc <= 10); await shot('23b-rate');
  await js(`(() => { FE.S.rate.score = 8; paintSheet(); })()`); await wait(400); await tap('#panel [data-act=rpick][data-k=busy][data-v=more]', .5, .5, 500); await tap('#panel [data-act=rpick][data-k=again][data-v=yes]', .5, .5, 500); await tap('#panel [data-act=rsave]', .5, .5, 1000);
  const h = await js(`JSON.stringify(FE.S.history['i|' + ${P}.split('|')[1]])`); yes('kept: 8 of 10, busier, go again: ' + h, /"score":8/.test(h) && /"busy":"more"/.test(h) && /"again":true/.test(h)); await js(`delete FE.S.plans[${P}]; FE.paint()`); await tab('today', 400);
});

// 2.13.1: TWO WRONG FACTS AND SEVEN BUGS, each proving itself here; and 2.13.2's ten in how it looks, as they apply to the new pages
await step('the library’s holidays and the meters’ hours', async () => {
  await clean();
  // the library's own list (lexpublib.org/holidays-closures), by date, so this holds on any day it runs
  const lib = JSON.parse(await js('JSON.stringify([[2026, 12, 31], [2027, 1, 1], [2027, 1, 2], [2027, 1, 18], [2027, 11, 24], [2027, 11, 25]].map(a => { const d = D.dayAt(...a), s = FE.ideas.statusOf(FE.ideas.LIST.find(p => p.id === "lib-central"), d, null, null); return D.isoOf(d) + ": " + (s.k === "open" ? D.span(s.a, s.b) : s.k); }))'));
  is('2.13.1: the library closes at 5 on New Year’s Eve and the day before Thanksgiving, and is shut on New Year’s Day, MLK Day and Thanksgiving', lib, ['2026-12-31: 9:30 AM – 5 PM', '2027-01-01: shut', '2027-01-02: 9:30 AM – 5 PM', '2027-01-18: shut', '2027-11-24: 9:30 AM – 5 PM', '2027-11-25: shut']);
  const eve = await js('D.dayAt(2026, 12, 31)'), t = await js('FE.today()');
  if (eve > t && eve <= t + 7) { await js(`FE.S.iday = ${eve}; FE.openIdea('lib-central')`); await wait(1000); const w = await body(); yes('…and its page says so for New Year’s Eve', /9:30 to 5\b/.test(w)); await shot('35-library-new-years-eve'); await back(); await js('FE.S.iday = null; FE.paint()'); }
  // LexPark's own hours (lexpark.org, Rates & Hours): Monday to Friday, 9 AM to 7 PM, free on weekends and the city's holidays
  const m = JSON.parse(await js('JSON.stringify([[2027, 1, 5, 780, 870], [2027, 1, 5, 1170, 1260], [2027, 1, 2, 780, 870], [2026, 12, 24, 780, 870]].map(([y, mo, d, a, e]) => meterNote([38.0465, -84.497], { day: D.dayAt(y, mo, d), start: a, end: e })))'));
  yes('2.13.1: the downtown meters on a Tuesday at 1 PM: ' + m[0], /Monday to Friday, 9 AM to 7 PM/.test(m[0]) && !/free then/i.test(m[0])); yes('…free after 7 PM, on a Saturday and on Christmas Eve: ' + m.slice(1).join(' · '), /free/i.test(m[1]) && /Saturday|weekend/.test(m[2]) && /holiday/.test(m[3]));
  // on an outing downtown, next Saturday (the stand-in for the Geocoder puts addresses anywhere, so this one gets its real spot)
  await js(`(() => { const t = FE.today(), d = t + ((6 - D.partsOf(t).weekday + 7) % 7 || 7), p = FE.ideas.LIST.find(p => p.id === 'childrens'), id = 'idea|' + p.id + '|' + d; GEO[geoKey(FE.ideas.whereOf(p, d)?.a || p.addr)] = [38.0489, -84.5003, Date.now()]; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: d, start: 780, end: 870, title: p.n, place: p.area || '', cat: p.c, at: Date.now(), st: {} }; FE.ACTS.outing({ dataset: { p: id } }); })()`);
  await until('/Closest|walk/.test(document.getElementById("panel").innerText)', 15000); await tap('#panel [data-act=lots]', .5, .5, 1000); const pm = await text('#pnl'); yes('…and an outing downtown says it under Where to park: ' + (pm ?? '').slice(-220), /9 AM to 7 PM/.test(pm ?? '') && /Saturday|weekend/.test(pm ?? '')); await shot('35b-meters'); await clean();
});

// Every event's page on the real site ends with a line that events can be cancelled, and lists other posts and events beside it: 2.13 took
// those for this event's news, so each plan said Changed; and its tickets went to the listing from then on
await step('the morning’s check of a plan', async () => {
  await clean(); const id = await js('FE.S.events.find(r => /^Winter Lights Drive/.test(r.title) && r.day === FE.today())?.id ?? ""');
  if (!id || await js('D.clockOf(Date.now()) < 360') || await js(`(r => !!r && r.start >= 0 && D.clockOf(Date.now()) >= r.start - 30)(FE.S.events.find(r => r.id === ${JSON.stringify(id)}))`)) return skip('the morning’s check: it runs from 6 AM, for an event still to come today');
  const W = JSON.stringify(id), say = async words => { await fetch(BASE + '/_say?slug=winter-lights-drive&words=' + encodeURIComponent(words)); };   // what its organizer says today
  const page = async () => { await js(`for (let i = 0; i < 6 && (FE.S.pnl || FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.openSheet(${W})`); await wait(900); await until('!document.querySelector(".e-wait")', 8000); await wait(400); return JSON.parse(await js('JSON.stringify({ changed: /Their page changed/.test(document.getElementById("panel").innerText), why: [...document.querySelectorAll("#panel .th .st")].map(e => e.innerText.replace(/\\s+/g, " ")).find(x => /Their page changed/.test(x)) ?? "", src: document.querySelector("#panel .src")?.innerText.replace(/\\s+/g, " ") ?? "", tickets: document.querySelector("#panel .two [data-act=entry]")?.dataset.u ?? "" })')); };
  const check = async () => { await js(`delete FE.S.dayof[${W}]; FE.dayOfRun(); 0`); await until(`!!FE.S.dayof[${W}]`, 20000); return page(); };
  await page(); await until(`!!FE.S.about[D.seriesOf(FE.S.events.find(r => r.id === ${W}))]?.tix`, 12000); await js('FE.paint()'); let p = await page(); is('today’s event: Tickets opens the organizer’s own page', p.tickets, 'https://winter-lights.test/tickets');
  if (await has('#panel .bar [data-act=plan]')) await tap('#panel .bar [data-act=plan]', .5, .5, 1500); else await js(`FE.ACTS.plan({ dataset: { id: ${W} } })`);
  p = await check(); yes('2.13.1: planned, and its page is as it was (with the site’s own line on cancelling, and others’ news beside it): no change, checked today: ' + p.src, !p.changed && p.why === ''); is('2.13.1: …and Tickets still opens the organizer’s own page', p.tickets, 'https://winter-lights.test/tickets'); await shot('36-morning-check');
  await say('Tonight is SOLD OUT.'); p = await check(); yes('…once its own words say it sold out: ' + p.why, p.changed && /sold out/i.test(p.why)); await js('document.querySelector("#panel .dot")?.scrollIntoView({ block: "center" })'); await shot('36b-morning-check-sold-out');
  await say(''); p = await check(); yes('…and when they take that back, all’s well again', !p.changed); await js(`delete FE.S.dayof[${W}]`); await clean();
});

await step('a tour kept in Someday, picked in Decide', async () => {
  await clean(); await tab('explore'); await tap('#view [data-act=lkpaste]', .5, .5, 1200);
  await js(`document.querySelector('#lk-url').value = 'https://lexfun4kids.com/fe-test/route'`); await tap('#panel [data-act=lkgo]', .5, .5, 900); await until('FE.S.lk?.state === "read" || FE.S.lk?.state === "failed"', 30000); await wait(500);
  await js(`document.querySelector('#lk-title').value = 'Light tour'`); await tap('#panel [data-act=lksome]', .5, .5, 1300);
  is('a Google Maps route, kept in Someday with its stops', JSON.parse(await js('JSON.stringify(Object.values(FE.S.someday).map(s => [s.title, s.stops?.length ?? 0, !!s.loop]))')), [['Light tour', 4, true]]); await tab('plan', 700); await tap('#view [data-act=saved]', .5, .5, 1000); yes('…and in Saved', /Light tour/.test(await body())); await shot('37a-saved-someday'); await tab('today', 400);
  await js('FE.ACTS.decide({ dataset: { d: String(FE.today() + 6), a: "840", e: "990" } })'); await wait(1000);
  const at1 = await js('(async () => { for (let i = 0; i < 40; i++) { const k = decTwo().findIndex(o => o.sd); if (k >= 0) return k; const m = document.querySelector("#panel [data-act=decmore]"); if (!m) return -1; m.click(); await new Promise(z => setTimeout(z, 60)); } return -1; })()'); yes('Decide offers it for an open afternoon', at1 >= 0); await shot('37-decide-tour');
  await tap(`#panel [data-act=decpick][data-i="${at1}"]`, .5, .5, 1500);
  const m = JSON.parse(await js('JSON.stringify((() => { const r = Object.values(FE.S.mine).find(r => r.title === "Light tour"); return r ? { id: r.id, planned: Object.values(FE.S.plans).some(p => p.ref === r.id), stops: (r.stops ?? []).map(s => s.n), spot: r.stops?.[1]?.ll ?? null, loop: !!r.loop, someday: Object.keys(FE.S.someday).length } : {}; })())'));
  is('2.13.1: picked: planned, with its stops in order, their spots and the way back', { ...m, id: 0 }, { id: 0, planned: true, stops: ['Example Cocoa & Cream (Main)', '100 Example Way', 'Example Park on the Branch', '200 Sample Rd'], spot: [38.02, -84.49], loop: true, someday: 0 });
  await js(`FE.openSheet(${JSON.stringify(m.id)})`); await wait(1300); const w = await body(); yes('2.13.1: …and its page has the route: every stop on the line, and all of it in one tap', ['Example Cocoa', '100 Example Way', 'Example Park', '200 Sample Rd'].every(x => w.includes(x)) && await has('#panel [data-act=tourmaps]')); await shot('37b-tour-from-decide');
  await clean(); await js(`(() => { delete FE.S.mine[${JSON.stringify(m.id)}]; saveMine(); addMine(); FE.paint(); })()`);
});

await step('invitations, and a plan with no set time', async () => {
  await clean();
  // both added as he would: Plan the week, "Add something we're invited to"
  const invite = async (what, day, time, by = '', where = '') => { await tab('today', 300); await js('FE.ACTS.checkin({ dataset: {} })'); await wait(900); await tap('#panel [data-act=ciinv]', .5, .5, 900); await js(`(() => { const put = (id, v) => { const e = document.getElementById(id); e.value = v; }; put('invw', ${JSON.stringify(what)}); put('invd', D.isoOf(FE.today() + ${day})); put('invt', '${time}'); put('invp', ${JSON.stringify(where)}); put('invr', ${by === '' ? "''" : `D.isoOf(FE.today() + ${by})`}); })()`); if (what === 'Birthday party') await shot('38a-add-an-invitation'); await tap('#pnl [data-act=ciinvadd]', .5, .5, 1000); };
  await invite('Birthday party', 3, '14:00', 1, '12 Example Way, Lexington, KY 40502'); await invite('Gift swap', 0, ''); await tab('plans', 1100); const T = await body();
  yes('2.13.1: Plans says what each is, never that it’s gone from the listings: ' + T.slice(0, 400), /Birthday party/.test(T) && /Gift swap/.test(T) && !/Not in the listings/.test(T) && /Answer by/.test(T)); await shot('38-invitations');
  await js(`(document.querySelector('#view [data-act=invite][aria-label*="Birthday party"]') ?? [...document.querySelectorAll('#view [data-act=invite]')].find(e => (e.closest('.st')?.innerText ?? e.innerText).includes('Birthday party')) ?? [...document.querySelectorAll('#view [data-act=outing]')].find(e => (e.closest('.st')?.innerText ?? '').includes('Birthday party')))?.setAttribute('data-test', 'bp')`); await tap('#view [data-test=bp]', .4, .5, 1500);
  yes('2.13.1: …a tap opens it: ' + await text('#panel h1'), await text('#panel h1') === 'Birthday party' && await count('#panel .th .st') >= 3); await shot('38b-invitation-open');
  // 3.7: an invitation is answered with the same three words, on its line: none on until he answers; Maybe keeps it off the calendar,
  // Going puts it on (remember to tell them), Not going keeps it apart and its page says so; Undo brings back the answer
  const B0 = JSON.stringify(await js('Object.values(FE.S.plans).find(p => p.title === "Birthday party").id')), cw = await js('calWrite()'), st = () => js(`(p => p ? (p.maybe ? 'maybe' : p.said === 'yes' ? 'yes' : 'open') + (p.cal ? '+cal' : '') : FE.S.plansOff[${B0}] ? 'off' : 'gone')(FE.S.plans[${B0}])`), on = () => text('#panel .rsvp .on'), A3 = [[await text('#panel .rsvp'), await on(), await st()]];
  for (const v of ['maybe', 'yes', 'no']) { await tap('#panel .rsvp [data-v=' + v + ']', .5, .5, 1100); A3.push([await st(), v === 'no' ? /Not going\./.test(await text('#panel .say') ?? '') : await on(), (await text('#toast'))?.replace(/Undo$/, '').trim()]); }
  await tap('#toast [data-act=toastdo]', .5, .5, 1100); A3.push(await st()); const c = cw ? '+cal' : '';
  is('3.7: an invitation’s three states, then Undo: ' + JSON.stringify(A3), A3, [['Going Maybe Not going', null, 'open' + c], ['maybe', 'Maybe', 'A maybe' + (c ? '. Off your calendar for now' : ', for now')], ['yes' + c, 'Going', 'You’re going. Remember to tell them'], ['off', true, 'Not going' + (c ? '. Off your calendar' : '')], 'yes' + c]); await shot('38b1-invitation-answered');
  await back(); yes('…and Back returns to Plans', await js('FE.S.tab === "plans" && !FE.S.info')); await tab('today', 900);
  // 3.6: an invitation is someone's home: the map is asked nothing about it (not even where it is) until he taps Look for parking near it
  const B = JSON.stringify(await js('Object.values(FE.S.plans).find(p => p.title === "Birthday party").id')), ov = async () => (await seen()).filter(x => x.startsWith('overpass-api.de/'));
  await js(`FE.ACTS.outing({ dataset: { p: ${B} } })`); await wait(2500); const stop = await js('document.querySelector("#panel .st [data-act=lots], #panel [data-act=lots]")?.closest(".st")?.innerText.replace(/\\s+/g, " ") ?? ""');
  yes('3.6: an invitation’s Park stop asks the map nothing by itself: ' + stop, /someone’s home/.test(stop) && await js(`!(geoKey(FE.S.plans[${B}].place) in GEO)`));
  const o0 = (await ov()).length; await tap('#panel [data-act=lots]', .5, .5, 1000); await tap('#pnl [data-act=parkask]', .5, .5, 1000); for (let i = 0; i < 20 && (await ov()).length === o0; i++) await wait(500);
  const near = await js('[...document.querySelectorAll("#pnl [data-act=parkpick]")].map(b => b.closest(".lots > div")?.querySelector("h3")?.textContent).join(", ")');   // 3.8: the lots it brings, not the words of the question
  yes('…until he taps Look for parking near it: then it’s asked, and the lots near it come up: ' + near, (await ov()).length > o0 && /^Free Lot\b/.test(near)); await shot('38b2-invitation-parking'); await tab('today', 600);
  // 2.13.2: a plan with no set time is over at 6 PM, and Home moves on: a run in the evening looks at the outing's own page instead
  if (await js('clock() < 1078')) { const w = await text('#view'); yes('2.13.1: today’s, with no set time, on Home: any time today (2.13 had 11:59 – 6 PM, and On now): ' + await text('#view .big') + ' ' + await text('#view .say'), /Gift swap/.test(w) && /any time/i.test(w) && !/11:59/.test(w)); }
  else { await js('FE.ACTS.outing({ dataset: { p: Object.values(FE.S.plans).find(p => p.title === "Gift swap").id } })'); await wait(1000); const o = await body(); yes('2.13.1: today’s, with no set time (after 6 PM, on its own page): ' + o.slice(0, 160), /any time/i.test(o) && !/11:59/.test(o)); }
  await shot('38c-no-set-time'); await clean();
});

// 2.13.2: how it looks, measured on the page as drawn; the words over the painted skies against the phone's own screenshot
await step('how it looks, measured', async () => {
  await clean();
  // the ink of every look against its own page: words, softer words, and the colors with a meaning
  const inks = JSON.parse(await js(`(() => { const o = {}, was = FE.S.prefs.look, rgb = v => { const e = document.createElement('i'); e.style.color = v; document.querySelector('#view .pg').append(e); const c = getComputedStyle(e).color; e.remove(); const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); }; for (const k of ['dark', 'light', 'phone']) { FE.S.prefs.look = k; applyLook(); FE.paint(); o[k] = { pg: ['--pg', '--pt', '--pm'].map(v => rgb('var(' + v + ')')), ink: Object.fromEntries(['--ink', '--soft', '--mute', '--yes', '--need', '--nap', '--work'].map(v => [v, rgb('var(' + v + ')')])) }; } FE.S.prefs.look = was; applyLook(); FE.paint(); return JSON.stringify(o); })()`));
  const low = Object.entries(inks).flatMap(([k, { pg, ink }]) => Object.entries(ink).map(([n, c]) => [k + ' ' + n, Math.min(...pg.map(p => RATIO(LUM(p), LUM(c))))])).sort((a, b) => a[1] - b[1]); yes('3.0: in all three looks every ink reads on its page: the lowest ' + low.slice(0, 3).map(x => x[0] + ' ' + x[1].toFixed(1)).join(', '), low[0][1] >= 4.5);
  // the date and the weather on the brightest skies: the words taken away, what's behind each word on the screen, against the word's own color
  await js('window.__wx = JSON.stringify(FE.S.wx)');
  for (const [name, code, shift] of [['in snow', 73, null], ['at sunrise', 2, 'rise'], ['at sunset', 2, 'set'], ['under clouds', 3, null]]) {
    await js(`(() => { S.wx = JSON.parse(window.__wx); if (S.wx.now) S.wx.now.code = ${code}; const x = D.wxDay(S.wx, today()), c = clock(); if (x) { x.rise = ${shift === 'rise' ? 'c - 10' : 'Math.max(1, c - 300)'}; x.set = ${shift === 'set' ? 'c + 10' : 'c + 400'}; } fresh(); FE.paint(); scrollTo(0, 0); })()`); await wait(3000); const key1 = await js('document.querySelector("#view .psky").dataset.key'); await shot('41-sky-' + name.replace(/\W+/g, '-'), 100);
    const W = JSON.parse(await js(`(() => { const s = document.createElement('style'); s.id = 'nowords'; s.textContent = '.hh *, .hh { -webkit-text-fill-color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; }'; document.head.append(s); const w = document.createTreeWalker(document.querySelector('#view .hh'), NodeFilter.SHOW_TEXT), L = []; let n; while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const e = n.parentElement, g = document.createRange(); g.selectNodeContents(n); const r = g.getClientRects()[0], k = devicePixelRatio; if (r) L.push({ t: n.textContent.trim(), c: getComputedStyle(e).color.match(/[\\d.]+/g).map(Number), px: parseFloat(getComputedStyle(e).fontSize), r: [r.x * k, r.y * k, r.right * k, r.bottom * k].map(Math.round) }); } return JSON.stringify(L); })()`));
    await wait(500); const P = await pixels(Math.max(...W.map(w => w.r[3])) + 6); await js('document.getElementById("nowords").remove()');
    const got1 = W.map(w => { const a = w.c[3] ?? 1, V = []; for (let y = w.r[1]; y < Math.min(P.h, w.r[3]); y += 3) for (let x = Math.max(0, w.r[0]); x < Math.min(P.w, w.r[2]); x += 3) { const b = P.at(x, y); V.push(RATIO(LUM(b), LUM(w.c.slice(0, 3).map((v, i) => v * a + b[i] * (1 - a))))); } V.sort((x, y) => x - y); return { t: w.t, v: V[Math.floor(V.length * .1)] ?? 0, need: w.px >= 24 ? 3 : 4.5 }; }), worst = got1.slice().sort((x, y) => x.v / x.need - y.v / y.need)[0];
    yes('2.13.2: ' + name + ' (' + key1 + ') every word at the top reads: the faintest, “' + worst.t + '”, ' + worst.v.toFixed(1) + ' to 1', got1.length >= 4 && got1.every(x => x.v >= x.need));
  }
  await js('S.wx = JSON.parse(window.__wx); fresh(); FE.paint()');
  // the setup's nap times are boxes to type in; a shared calendar file keeps its apostrophe; getting ready: Add them has a plus
  await js('FE.ACTS.setup({ dataset: {} }); S.su = { step: 3 }; paintSheet()'); await wait(900); const nap = JSON.parse(await js('JSON.stringify(["su-nap0", "su-nap1"].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }))')); yes('2.13.2: the setup’s two nap times are easy to hit: ' + JSON.stringify(nap), nap.every(([w, h]) => w >= 72 && h >= 40)); await shot('41d-nap-times'); await clean();
  is('2.13.2: a shared calendar file’s name', JSON.parse(await js('JSON.stringify([icsName({ title: "Noon Year’s Eve Party" }), icsName({ title: "Mr. Fox\'s Arts & Crafts" })])')), ['Noon Year’s Eve Party.ics', 'Mr Fox’s Arts and Crafts.ics']);
  // 3.0: in Light, the phone's clock at the top is white over a painting and dark over a plain page
  await js('FE.ACTS.look({ dataset: { k: "light" } })'); await tab('today', 900); const t1 = await js('toneWas'); await shot('41g-light-home'); await js('FE.ACTS.info({ dataset: {} }); FE.ACTS.optpg({ dataset: { k: "notif" } })'); await wait(700); const t2 = await js('toneWas'); await shot('41h-light-settings'); await tab('today', 300); await js('FE.ACTS.look({ dataset: { k: "dark" } })'); is('3.0: in Light the phone’s clock is white over the painting, and dark over a plain page', [t1, t2], [true, false]);
});

// every painting and hill is drawn to the screen's width: turned, they're drawn again
await step('the phone turned on its side', async () => {
  await clean(); await tab('today', 900);
  const look = async () => JSON.parse(await js('JSON.stringify((() => { const W = document.documentElement.clientWidth, g = document.querySelector("#view .gr > svg").getBoundingClientRect(), p = [...document.querySelectorAll("#view .grp img")].map(e => e.getBoundingClientRect()); return [innerWidth > innerHeight, Math.abs(g.width - W) < 2, p.some(r => r.left <= 0 && r.right >= W)]; })())'));
  is('3.0: held upright, the sky and the hill reach both edges', await look(), [false, true, true]);
  // 3.4: on its side (998 x 448 on his phone) Home is two columns: the sky and the hill, the answer and its buttons on the left, all on the
  // screen without scrolling; the rest on the right; nothing off the side
  sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); await wait(3500);
  const side = JSON.parse(await js(`JSON.stringify((() => { const W = innerWidth, H = innerHeight, on = e => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.top >= 0 && r.bottom <= H + 1 && r.left >= 0 && r.right <= W + 1; }, l = document.querySelector('#view .pg.split > .pgl'), r = document.querySelector('#view .pg.split > .pgr'), b = [...document.querySelectorAll('#view .pgl .hrow .btn')], g = document.querySelector('#view .pgl .gr > svg'); return [W + ' x ' + H, [!!l && !!r && l.getBoundingClientRect().right <= r.getBoundingClientRect().left + 1, !!g && Math.abs(g.getBoundingClientRect().width - l.getBoundingClientRect().width) < 2, on(document.querySelector('#view .pgl .big')) && b.length > 0 && b.every(on), document.documentElement.scrollWidth <= W + 1]]; })())`));
  is('3.4: turned on its side (' + side[0] + '), Home is two columns: the sky and the hill, the answer and its buttons at the left, all on the screen; nothing off the side', side[1], [true, true, true, true]); await shot('34-turned');
  await js(`(() => { const r = FE.S.events.find(r => /^Noon Year/i.test(r.title) && r.day >= FE.today()) ?? FE.S.events[0]; FE.openSheet(r.id); })()`); await wait(1200); await shot('34b-turned-event');
  // 3.11: Our week and Our month there, too: the hill at the left, the days at the right, nothing off the side
  for (const [n, how] of [['Our week', 'FE.S.info = false; FE.ACTS.tab({ dataset: { tab: "plan" } })'], ['Our month', 'FE.ACTS.month()'], ['Our month’s hills', 'FE.ACTS.mstyle({ dataset: { v: "hills" } })'], ['her days off', 'FE.ACTS.mstyle({ dataset: { v: "days" } })']]) { if (n === 'Our week') await clean(); await js(how); await wait(1100); const o = JSON.parse(await js(`JSON.stringify((() => { const l = document.querySelector('#view .pg.split > .pgl')?.getBoundingClientRect(), r = document.querySelector('#view .pg.split > .pgr')?.getBoundingClientRect(), T = document.querySelector('#tabs').getBoundingClientRect(), out = [...document.querySelectorAll('#view .pgr :is(button, .dlit, .wd, h3, .seg)')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.matches('.hit') && (b.right > T.left + 1 || b.left < l.right - 13); }).length; return [!!l && !!r && l.right <= r.left + 1, out]; })())`)); is('3.11: on its side, ' + n + ' is two columns, nothing off the side', o, [true, 0]); await shot('34c-turned-' + n.replace(/\W+/g, '-').toLowerCase()); }
  await js('delete FE.S.prefs.mstyle; store.set("prefs", FE.S.prefs)');
  await clean(); await js('FE.ACTS.planown({ dataset: { d: String(FE.today() + 1) } })'); await wait(900); yes('3.15: Add a plan, on its side: its button is on the screen', await js('(r => r.top >= 0 && r.bottom <= innerHeight + 1)(document.querySelector("#pnl .foot .go").getBoundingClientRect())')); await shot('34c-turned-add-a-plan'); await js('closePnl()');
  // 3.13: a low day (all three ways), an empty one and Plan a day, there too
  await clean(); await tab('today', 900); for (const [n, how] of [['a low day', "FE.S.off = { ...FE.S.off }; delete FE.S.off[FE.today()]; for (const k of Object.keys(FE.S.plans)) if (FE.S.plans[k].day === FE.today()) delete FE.S.plans[k]; FE.ACTS.oneone()"], ['one at a time', "FE.ACTS.lowstyle({ dataset: { v: 'ideas' } })"], ['the countdown', "FE.ACTS.lowstyle({ dataset: { v: 'count' } })"], ['an empty day', "delete FE.S.prefs.lowstyle; FE.S.low = 0; FE.S.off[FE.today()] = { at: 1 }; FE.paint()"], ['Plan a day', "delete FE.S.off[FE.today()]; FE.paint(); FE.ACTS.mysat()"]]) { await js(how); await wait(1100); const o = JSON.parse(await js(`JSON.stringify((() => { const root = document.getElementById('sheet').hidden ? '#view' : '#panel', l = document.querySelector(root + ' .pg.split > .pgl')?.getBoundingClientRect(), r = document.querySelector(root + ' .pg.split > .pgr')?.getBoundingClientRect(), out = [...document.querySelectorAll(root + ' :is(button, .bx, h3, .big, .seg, p)')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.matches('.hit') && !e.closest('.gr') && (b.right > innerWidth + 1 || b.left < -1); }).length; return [!!l && !!r && l.right <= r.left + 1, out]; })())`)); is('3.13: on its side, ' + n + ' is two columns, nothing off the side', o, [true, 0]); if (n === 'the countdown') yes('…with the whole dial on the screen', await js('(r => r.top >= 0 && r.bottom <= innerHeight + 2)(document.querySelector("#view .dial").getBoundingClientRect())')); await shot('34d-turned-' + n.replace(/\W+/g, '-').toLowerCase()); }
  await js('delete FE.S.prefs.lowstyle; store.set("low", 0); store.set("prefs", FE.S.prefs); store.set("off", FE.S.off)');
  sh('settings put system user_rotation 0'); await wait(3500); await clean(); await tab('today', 900); is('…and upright again', await look(), [false, true, true]);
});

// 3.0.1: the small ones left over from 2.13.1's list, each proving itself
await step('the small leftovers', async () => {
  await clean();
  const bk = await js(`(() => { const r = FE.S.events.find(x => /^Santa Breakfast/.test(x.title)), k = D.seriesOf(r), was = FE.S.book[k], p = planOfEvent(r); delete FE.S.plans[p.id]; FE.ACTS.booked({ dataset: { id: r.id } }); delete FE.S.plans[p.id]; addPlan(p); const pl = FE.S.plans[p.id], out = [!!pl.st.booked, bookedOf(pl)]; delete FE.S.plans[p.id]; savePlans(); if (was) FE.S.book[k] = was; else delete FE.S.book[k]; store.set('book', FE.S.book); return out; })()`);
  is('booked, taken off the plans and planned again: the plan still knows it’s booked', bk, [false, true]);
  const w = await js(`(() => { const dc = { day: FE.today(), at: Date.now(), ok: true, notes: [] }, say = r => srcLine(r, dc).replace(/<[^>]+>/g, ''); return [say(FE.S.events.find(x => x.src === 'L')), say(FE.S.events.find(x => x.src === 'K' && !x.deal))]; })()`);
  yes('the morning’s check says it read a page only where it did: ' + w.join(' | '), /still on their list/.test(w[0]) && !/checked their page/i.test(w[0]) && /checked their page/.test(w[1]));
  is('Shaker Village, a Tuesday and a Wednesday in January', await js(`(() => { const p = IDEAS.LIST.find(x => x.id === 'shaker'), k = d => IDEAS.statusOf(p, Date.UTC(2027, 0, d) / 864e5, null, null).k; return [k(12), k(13) === 'shut']; })()`), ['shut', false]);
  is('March 19, 2027: off, unless it makes up a snow day', await js('[D.schoolOn(Date.UTC(2027, 2, 19) / 864e5).name, D.schoolOn(Date.UTC(2027, 2, 18) / 864e5).name]'), ['Maybe no school', 'School day']);
  await js('openPage("knows")'); await wait(900); const kn = await body(); yes('Privacy: the widget’s emails too, and nothing it says isn’t so', /Emails on the widget/.test(kn) && !/Your location isn’t used/.test(kn)); await shot('40-knows'); await back();
  if (FAKE) return;
  // the app's own Time setting on the countdown, whatever the phone's is
  await js('FE.ACTS.clock({ dataset: { k: "24" } })'); await js('share?.()'); await wait(1500);
  const at = await js(`(() => { const ms = Date.now() + 40 * 60000; FamilyAndroid.countdown(JSON.stringify({ id: 'test-24', title: 'Twenty-four hours', leave: ms, start: ms + 40 * 60000, moves: false, where: '100 Example Way, Lexington, KY 40507', steps: [] })); return D.hm(D.clockOf(ms)); })()`); await wait(2500);
  const cd = (sh('dumpsys notification --noredact | grep -E "android.title=" || true').match(/Leave at [^)]*/g) ?? []); yes('24-hour times on the countdown: ' + cd.join(', ') + ' (' + at + ')', cd.some(x => x.trim() === 'Leave at ' + at)); await js('FamilyAndroid.countdown("")'); await js('FE.ACTS.clock({ dataset: { k: "auto" } })');
  // Android closes the app in the background: it comes back on the page he was on
  await tab('ideas', 900); await key('HOME', 2500); const pid = sh('pidof ' + PKG + ' || true').split(' ')[0]; if (pid) sh(`run-as ${PKG} kill -9 ${pid} || true`); await wait(2000); await start(); await attach(); await loaded();
  is('closed by Android in the background, it comes back on Ideas', await js('FE.S.tab'), 'ideas'); await tab('today', 600);
});

// The countdown's Directions always opened Google Maps on the web. The test phone has no Waze, so a stand-in is installed for this step: an
// app with no code of its own, under Waze's name for Android, that takes Waze's addresses (standin.sh)
await step('the countdown’s Directions, in his directions app', async () => {
  if (FAKE) return skip('the countdown’s Directions: only on Android');
  await clean(); let ok1 = true; try { adb('install', '-r', process.env.WAZE ?? 'out/waze.apk'); } catch (e) { ok1 = false; console.log('the stand-in for Waze: ' + String(e.message).slice(0, 400)); } yes('a stand-in for Waze on the test phone', ok1);
  await js('FamilyAndroid.widgetTap("gps", "")');   // the countdown is showing already when he picks it: it has to follow
  // the notifications cleared first: Android folds an app's together, and the countdown's buttons with them. And it's time to leave: a clock
  // counting down in the open shade never holds still for the look at what's on the screen (uiautomator waits for that)
  let xml = ''; const look = async () => { for (let i = 0; i < 4; i++) { sh('rm -f /sdcard/ui.xml'); xml = ui(); if (xml) return xml; await wait(1000); } return xml; };
  sh('cmd statusbar expand-notifications'); await wait(2000); const all = find(await look(), /^clear all/i); if (all) { sh(`input tap ${all.x} ${all.y}`); await wait(2000); } sh('cmd statusbar collapse'); await wait(800);
  await js(`FamilyAndroid.countdown(JSON.stringify({ id: 'test-way', title: 'Way there', leave: Date.now() - 2 * 60000, start: Date.now() + 40 * 60000, moves: false, where: '100 Example Way, Lexington, KY 40507', steps: [] }))`); await wait(1500);
  is('his pick in Settings, Your apps: Waze', await js('FamilyAndroid.widgetTap("gps", "com.waze") && JSON.parse(FamilyAndroid.widgetTaps()).gps.p'), 'com.waze'); await wait(1000);
  console.log('what the buttons hold: ' + sh('dumpsys activity intents | grep -oE "requestIntent=act=android.intent.action.VIEW dat=.*" | sort | uniq -c || true').replace(/\s+/g, ' '));
  await key('HOME', 1200); sh('cmd statusbar expand-notifications'); await wait(2000);
  for (let i = 0; i < 3 && !find(await look(), /^directions$/i); i++) { const f = find(xml, /way there|time to leave/i), e = f && findAll(xml, /^expand$/i).sort((a, b) => Math.abs(a.y - f.y) - Math.abs(b.y - f.y))[0]; if (e) sh(`input tap ${e.x} ${e.y}`); else if (f) sh(`input swipe ${f.x} ${f.y} ${f.x} ${f.y + 400} 300`); await wait(1500); }   // folded: its arrow, the closest one to its title
  await shot('39-countdown-directions'); await tapWords(/^directions$/i, 3000); const app = top(), to = (sh('dumpsys activity activities | grep -o -m3 -E "act=android.intent.action.VIEW dat=[^ ]+ .*pkg=com.waze" || true').match(/dat=\S+/) ?? [''])[0];
  is('2.13.1: the countdown’s Directions opens Waze (' + to + ')', app, 'com.waze/android.app.Activity'); yes('…with Waze’s own address for the way there', /^dat=https:\/\/waze\.com\//.test(to));
  sh('cmd statusbar collapse'); await home(); await js('FamilyAndroid.widgetTap("gps", ""); FamilyAndroid.countdown("null")'); try { adb('uninstall', 'com.waze'); } catch {}
});

// 1.15: the tips, from Settings (2.0: Learn the app, Start over): play them again, Next, Back one, Android's Back, the round "?", Skip these
await step('the tips', async () => {
  await openSettings(); await tap('#panel [data-act=learn]', .5, .5, 1200); yes('Learn the app has the tips switch, off now', await js('[...document.querySelectorAll("#panel [role=switch]")].some(e => /tip/i.test(e.getAttribute("aria-label") ?? "") && e.getAttribute("aria-checked") === "false")')); await shot('20a-learn-the-switch'); const w = await body(); is('3.5: Learn the app is a line of seven tours, and the one you’re on goes on from where you stopped: ' + w.slice(0, 120), [await count('#parts [data-act=lpart]'), await count('#parts [data-act=lresume]')], [7, 1]); await shot('20b-learn');
  await tap('#panel [data-act=lstart]', .5, .5, 2500); const head = () => text('#tour .tipw h2'); yes('Start over plays them, all of the page’s: ' + await head(), await until('!!document.querySelector("#tour .tipw")', 6000) && await js('tour.L.length') > 5); await shot('21-tour');
  const first = await head(); await tap('#tour [data-act=tnext]', .5, .5, 900); const second = await head(); yes('Next: ' + second, !!second && second !== first); await shot('21b-tour-next'); await tap('#tour [data-act=tback]', .5, .5, 900); is('Back one', await head(), first);
  await key('BACK', 1200); yes('Android’s Back closes the tip and stays in the app', (FAKE || top() === MAIN) && await js('!document.querySelector("#tour")'));
  // 2.7.2: the "?" sits at the top of the page, tips on or off; it plays this page's tips; a second tap stops them
  const qp = await js('(() => { const b = document.querySelector("#view .qb"); if (!b) return "none"; return Math.round(b.getBoundingClientRect().top) + " of " + innerHeight; })()'); yes('the “?” is at the top of Home: ' + qp, /^\d+ of \d+$/.test(qp) && +qp.split(' ')[0] < +qp.split(' ')[2] * .2);
  await tap('#view .qb', .5, .5, 1500); yes('…and plays this page’s tips: ' + await head(), await until('!!document.querySelector("#tour .tipw")', 5000) && await head() !== 'Tips for any page'); await shot('21c-tips-from-the-q');
  await js('FE.ACTS.tipq?.({ dataset: {} })'); await wait(700); yes('a second tap on the “?” stops them', await js('!document.querySelector("#tour")')); await tap('#view .qb', .5, .5, 1500); await until('!!document.querySelector("#tour .tipw")', 5000); await tap('#tour [data-act=tskip]', .5, .5, 900); yes('Skip these', await js('!document.querySelector("#tour")')); await tab('today', 300);
});

// 2.7: big text. The phone's font size turned up to 130% (the page follows it up to 120%; the widgets follow it all the way): no page runs off
// the side, no words out of their box, and the widgets keep the time, the weather and the answer. The font size goes back afterwards
await step('big text', async () => {
  if (!FAKE) { sh('settings put system font_scale 1.3'); await wait(1500); sh(`am force-stop ${PKG}`); await start(); await attach(); yes('2.7, big text: the app starts and loads', await loaded()); }
  await js('FE.S.tips.on ? (FE.ACTS.toff({ dataset: {} }), 1) : 0');   // the step with the tips leaves them on, and this one looks at the pages
  const SPILL = '(() => { const out = [], root = document.getElementById("sheet").hidden ? document.getElementById("view") : document.getElementById("panel"), w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { if (!t.textContent.trim()) continue; let e = t.parentElement; while (e && getComputedStyle(e).display === "inline") e = e.parentElement; if (!e || !e.offsetParent || !e.clientWidth || getComputedStyle(e).overflowX !== "visible") continue; const b = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(t); for (const q of r.getClientRects()) if (q.width && (q.right > b.right + 3 || q.left < b.left - 3)) { out.push(t.textContent.trim().slice(0, 30)); break; } } return out.slice(0, 4).join(" | "); })()';
  const OFF = '(() => { const W = innerWidth, out = [], root = document.getElementById("sheet").hidden ? document.getElementById("view") : document.getElementById("panel"); for (const e of root.querySelectorAll("*")) { if (e.closest(".grp, .psky, svg, .pt, .hit, .wgs")) continue; const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || (r.right <= W + 1 && r.left >= -1)) continue; let p = e.parentElement, sc = false; while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (/auto|scroll|hidden|clip/.test(o) && p.id !== "panel" && p.id !== "sheet") { sc = true; break; } p = p.parentElement; } if (sc) continue; out.push((typeof e.className === "string" && e.className ? e.className : e.tagName) + " " + Math.round(r.left) + ".." + Math.round(r.right) + " of " + W); if (out.length > 3) break; } return out.join(" | "); })()';
  const fits = async (where, how, q = true) => { await js(how); await wait(900); const over = await js('Math.max(document.documentElement.scrollWidth, document.getElementById("sheet").hidden ? 0 : document.getElementById("panel").scrollWidth) - innerWidth'), off = await js(OFF), sp = await js(SPILL); yes('big text: ' + where + ' fits the screen’s width' + (off ? ': ' + off : ''), over <= 1 && !off); yes('2.7.1, big text: on ' + where + ' no words run out of their box' + (sp ? ': ' + sp : ''), !sp); if (q) yes('2.7.2, big text: on ' + where + ' the “?” is at the top', await js('(() => { const sh = document.getElementById("sheet"), b = (sh.hidden ? document.getElementById("view") : sh).querySelector(".qb"); if (!b) return false; const r = b.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight * .25 && r.right <= innerWidth; })()')); await shot('29-big-' + where.replace(/\W+/g, '-').toLowerCase(), 200); }, shut = 'for (let i = 0; i < 6 && (FE.S.pnl || FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); ';
  await fits('Home', shut + 'FE.S.sel = null; FE.ACTS.tab({ dataset: { tab: "today" } }); scrollTo(0, 0)'); for (const k of ['tidy', 'one', 'boxes']) await fits('Home, ' + k, `FE.S.prefs.hstyle = '${k}'; FE.paint(); scrollTo(0, 0)`); yes('…and it’s the one asked for: Boxes', await has('#view .bxp')); await js('delete FE.S.prefs.hstyle'); for (const [k, w] of [['day', 'a low day'], ['ideas', 'a low day, one at a time'], ['count', 'a low day, counted']]) await fits(w, `FE.S.prefs.lowstyle = '${k}'; FE.S.lowd = null; FE.S.low = FE.today(); FE.paint(); scrollTo(0, 0)`); await js('delete FE.S.prefs.lowstyle; FE.S.low = 0; FE.S.off[FE.today()] = { at: 1 }'); await fits('an empty day', 'FE.paint(); scrollTo(0, 0)'); await js('delete FE.S.off[FE.today()]'); await fits('Plan a day', 'FE.ACTS.mysat()'); await js(shut); await fits('another day', 'FE.ACTS.wday({ dataset: { d: String(FE.today() + 2) } })'); await fits('Find', 'FE.S.sel = null; FE.ACTS.tab({ dataset: { tab: "explore" } }); scrollTo(0, 0)'); await fits('Our week', 'FE.ACTS.tab({ dataset: { tab: "plan" } }); scrollTo(0, 0)'); for (const v of ['cal', 'hills', 'days']) await fits('Our month, ' + v, `if (!FE.S.mon) FE.ACTS.month(); FE.ACTS.mstyle({ dataset: { v: '${v}' } }); scrollTo(0, 0)`); await js('delete FE.S.prefs.mstyle; store.set("prefs", FE.S.prefs)'); await fits('Plans', 'FE.ACTS.tab({ dataset: { tab: "plans" } }); scrollTo(0, 0)'); await fits('Ideas', 'FE.ACTS.tab({ dataset: { tab: "ideas" } }); scrollTo(0, 0)');
  await fits('an event', 'FE.ACTS.open({ dataset: { id: FE.S.events.find(r => !r.deal && r.day > FE.today()).id } })'); await fits('tickets', shut + 'FE.openSheet(FE.S.events.find(r => /^Santa Breakfast/.test(r.title)).id)'); await fits('a place', shut + 'FE.openIdea("aviation")'); await fits('Settings', shut + 'FE.ACTS.info({ dataset: {} })'); await fits('Event sources', 'FE.ACTS.srcs({ dataset: {} })'); await fits('the check-in', shut + 'FE.ACTS.checkin({ dataset: {} })'); await fits('Add a plan', shut + 'FE.ACTS.planown({ dataset: { d: String(FE.today() + 1) } })', false); await js('closePnl()'); await fits('Decide', shut + 'FE.ACTS.decide({ dataset: { d: String(FE.today() + 2), a: "900", e: "1080" } })'); await tab('today', 300);
  if (FAKE) return;
  await key('HOME', 800); await lab('374x419,179x204', 2500); let xml = ui(); await shot('29-big-widgets'); yes('big text: the big and the small widget still show the time, the weather and the answer', findAll(xml, /^\d{1,2}:\d{2}$/).length >= 2 && findAll(xml, WX).length >= 2 && findAll(xml, LEAD).length >= 2);
  { const T = findAll(xml, /^\d{1,2}:\d{2}$/).filter(f => f.b[0] < 300).map(f => [f.t, +((f.b[2] - f.b[0]) / (f.b[3] - f.b[1])).toFixed(2)]); yes('3.0, big text: the time is whole on both, not cut at its end (how wide for its height): ' + JSON.stringify(T), T.length >= 2 && T.every(([t, r]) => r >= (t.length === 5 ? 2 : 1.55))); }
  await lab('next:179x204,search:374x70,pick:179x70', 2000); xml = ui(); await shot('29-big-small-widgets'); yes('big text: Next up, the search bar and Pick for me keep their words', findAll(xml, /^Next up/).length >= 1 && findAll(xml, /^Search events$/).length >= 1 && findAll(xml, /^One tap: the app picks/).length >= 1);
  sh('settings put system font_scale 1.0'); await wait(1000); await key('HOME', 600); sh(`am force-stop ${PKG}`);
});
// 3.1: SETTINGS. The front page and its words, every option on its page and in Find a setting, what needs you, the nap on the hill, each
// notification with a switch, Not for us and How far, and holding things. Nothing here is left changed behind it.
const page = async k => { await openSettings(); await tap(`#panel [data-act=optpg][data-k=${k}]`, .5, .4, 1000); }, sw = async (id, ms = 700) => { await tap(`#panel [data-opt=${id}] .sw, #panel .sw[data-id=${id}]`, .5, .5, ms); };
const hold = async (q, ms = 800) => { const [x, y] = await at(q, .3, .4); await wait(300); sh(`input swipe ${x} ${y} ${x} ${y} ${ms}`); await wait(ms + 900); };
const optsWere = async () => js('JSON.stringify(FE.S.prefs)'), optsBack = async j => { await js(`(() => { const was = JSON.parse(${JSON.stringify(j)}); for (const k of Object.keys(FE.S.prefs)) if (!(k in was)) delete FE.S.prefs[k]; Object.assign(FE.S.prefs, was); store.set('prefs', FE.S.prefs); fresh(); FE.paint(); })()`); await wait(400); };

const tipsOff = () => js('FE.S.tips.on ? (FE.ACTS.toff({ dataset: {} }), 1) : 0');   // the step with the tips leaves them on, and one that comes up takes the next tap

await step('settings: the front page', async () => { await tipsOff();
  // what steps before this one left (a source that didn't answer, location taken away again) isn't what this one is about
  await clean(); await js(`(() => { FE.S.health = {}; delete FE.S.prefs.hadLoc; delete FE.S.prefs.hadCal; store.set('prefs', FE.S.prefs); FE.paint(); })()`); await openSettings(); console.log('needs him now: ' + (await js('needsOf().map(o => o.k + ": " + o.h).join(" | ")') || 'nothing')); await shot('50-settings');
  const f = JSON.parse(await js('JSON.stringify({ fit: document.getElementById("panel").scrollHeight - innerHeight, who: [...document.querySelectorAll("#panel .fp")].map(e => e.innerText.replace(/\\s+/g, " ")), rows: [...document.querySelectorAll("#fives .row")].map(e => e.innerText.replace(/\\s+/g, " ")), links: [...document.querySelectorAll("#panel .lnks .a")].map(e => e.innerText) })'));
  yes('it’s one screen, with nothing to scroll (' + f.fit + ')', f.fit <= 2); yes('you’re all on the hill: ' + f.who.join(' | '), f.who.length >= 3 && f.who.some(x => /^You /.test(x)) && /Nap|Bed/.test(f.who[0]));
  is('five rows', f.rows.length, 5); yes('the widget’s row says so when none is on the Home screen (' + await js('A.placed?.() ?? 1') + ' there)', /Not on your Home screen yet/.test(f.rows[1]) === (await js('A.placed?.() ?? 1') === 0)); yes('…each says how it’s set, never just “on”: ' + f.rows.join(' | '), /time to leave/.test(f.rows[0]) && /°[FC]/.test(f.rows[2]) && /source/.test(f.rows[3]) && !f.rows.some(x => /\b(On|Off)$/.test(x))); yes('three links: ' + f.links.join(' | '), f.links.length === 3 && /^About \d+\.\d+(\.\d+)?$/.test(f.links[2]));
  for (const k of ['notif', 'wtaps', 'look', 'srcs', 'knows']) { await tap(`#fives [data-k=${k}]`, .5, .5, 800); const at1 = await js('FE.S.info'); await back(); is('“' + k + '” opens, and Back comes back', [at1, await js('FE.S.info')], [k, true]); }
  // the words stay true: each thing changed, and what the front says then
  const was = await optsWere(), say = async (code, i) => { await js(`(() => { ${code} store.set('prefs', FE.S.prefs); FE.paint(); })()`); await wait(250); return js(`document.querySelectorAll('#fives .row')[${i}].innerText.replace(/\\s+/g, ' ')`); };
  yes('without the brief: only when it’s time to leave', /Only when it’s time to leave/.test(await say('Object.assign(FE.S.prefs, { brief: false, plan7: false, open6: false, rate: false });', 0))); yes('paused: until when', /Paused until/.test(await say('FE.S.prefs.pause = -1;', 0)));
  yes('24-hour, °C, light', /Light, 24-hour, °C/.test(await say('Object.assign(FE.S.prefs, { look: "light", clock: "24", unit: "C" }); applyLook(); applyClock();', 2))); await shot('50b-settings-light');
  await optsBack(was); await js('applyLook(); applyClock(); FE.paint()'); await tab('today', 300);
});

// one list has every option: each is on its page (or only in Find), each switch works and is kept, and Find a setting finds each by its
// name and by another word people use for it
await step('settings: every option', async () => { await tipsOff();
  const was = await optsWere(); await openSettings();
  const bad = JSON.parse(await js(`JSON.stringify((() => { const L = optsOf(), out = [], ids = OPTS.map(o => o.id); if (new Set(ids).size !== ids.length) out.push('an id twice');
    for (const o of L) { const nm = String(typeof o.h === 'function' ? o.h() : o.h); if (!nm || !OPTPG[o.pg] || !o.f) { out.push(o.id + ': no name, page or words'); continue; } FE.S.info = o.pg; paintSheet(true); if (!o.find && !document.querySelector('#panel [data-opt="' + o.id + '"], #panel .apt [data-k="' + o.id + '"]')) out.push(o.id + ': not on ' + o.pg); if (!optFind(nm).includes(o.id)) out.push(o.id + ': not found by its name'); if (!o.f.split(' ').some(w => optFind(w).includes(o.id))) out.push(o.id + ': not found by any of its words'); }
    for (const w of WRONG) for (const x of w.ex) if (wrongFind(x) !== w) out.push('“' + x + '” isn’t understood'); for (const w of WRONG) for (const id of w.show) if (!OPT.has(id)) out.push('no option ' + id); FE.S.info = true; paintSheet(true); return [L.length, out]; })())`));
  is(bad[0] + ' options, each on its page, each found by its name and by another word', bad[1], []);
  // every switch, through its own row: flipped, kept in the phone's storage, and flipped back
  const swL = JSON.parse(await js('JSON.stringify(optsOf().filter(o => o.t === "sw" && !["mailon", "onlyleave"].includes(o.id)).map(o => [o.id, o.pg, o.get()]))')), off = [];
  for (const [id, pg, on] of swL) { await js(`FE.S.info = '${pg}'; paintSheet(true); FE.ACTS.optsw(document.querySelector('#panel .sw[data-id="${id}"]'))`); const a = await js(`[OPT.get('${id}').get(), document.querySelector('#panel .sw[data-id="${id}"]')?.getAttribute('aria-checked')].join()`); if (a !== [!on, String(!on)].join()) off.push(id + ' ' + a); await js(`FE.ACTS.optsw(document.querySelector('#panel .sw[data-id="${id}"]'))`); if (await js(`OPT.get('${id}').get()`) !== on) off.push(id + ' stayed'); }
  is(swL.length + ' switches each flip, show it, and flip back: ' + swL.map(x => x[0]).join(' '), off, []);
  // New: for two weeks after this phone got the version an option came in, and never on a phone that started with it
  const tags = async at => js(`(() => { const was = { ...FE.S.verAt }; FE.S.verAt = { '3.1': ${at} }; FE.S.info = 'srcs'; paintSheet(true); const n = document.querySelectorAll('#panel .nwt').length; FE.S.verAt = was; return n; })()`); is('New tags: right after an update, two weeks later, and on a phone that started with 3.1', [await tags('Date.now() - 864e5'), await tags('Date.now() - 15 * 864e5'), await tags('1')], [2, 0, 0]);
  // with real touches: one switch, then the app closed and opened again
  await page('her'); await sw('duo'); is('a real tap turns “While she works” off', await js('FE.S.prefs.duo'), false); await shot('51-her-page'); if (!FAKE) { sh(`am force-stop ${PKG}`); await start(); await attach(); await until('!!window.FE && !!FE.S && !FE.S.loading', 30000); is('…and it’s still off after the app was closed', await js('FE.S.prefs.duo'), false); }
  await optsBack(was); is('…and back on', await js('FE.S.prefs.duo ?? true'), true);
  // two ends to drag: when you're all free on a day she works, and back to how it came
  await page('her'); await tap('#panel [data-opt=win] .row', .5, .5, 900); const w0 = await js('JSON.stringify(famWin())'), dp = await js('devicePixelRatio'), q = JSON.parse(await js('JSON.stringify((r => [r.x + r.width / 2, r.y + r.height / 2])(document.querySelector("#pnl .duo .eb").getBoundingClientRect()))'));
  sh(`input swipe ${Math.round(q[0] * dp)} ${Math.round(q[1] * dp)} ${Math.round((q[0] + 45) * dp)} ${Math.round(q[1] * dp)} 800`); await wait(1300); const w1 = await js('JSON.stringify([famWin(), document.querySelector("#pnl .duo .big").innerText, winOf(FE.today() + 200)])'); yes('dragged later: ' + w0 + ' → ' + w1, JSON.parse(w1)[0][1] > JSON.parse(w0)[1] && JSON.parse(w1)[0][0] === JSON.parse(w0)[0] && JSON.stringify(JSON.parse(w1)[2]) === JSON.stringify(JSON.parse(w1)[0])); await shot('51a-all-three-of-you', 200);
  await tap('#pnl [data-act=winauto]', .5, .5, 800); is('…and back to how it came', await js('JSON.stringify([famWin(), FE.S.prefs.win ?? null])'), '[' + w0 + ',null]'); await tap('#pnl .foot .go', .5, .5, 700);
  // Find a setting: two letters, a switch flipped right there, and what's bugging you
  await openSettings(); await tap('#panel .fndb', .5, .5, 1200); is('Find a setting opens, ready to type', await js('[FE.S.info, document.activeElement?.id].join()'), 'optfind,ofq'); sh('input text na'); await wait(900); const r1 = await js('document.getElementById("ofres").innerText.replace(/\\s+/g, " ")'); yes('two letters find the nap: ' + r1.slice(0, 90), /^Nap /.test(r1) && /Naps in the car/.test(r1)); await shot('51b-find-two-letters');
  await js('document.activeElement?.blur()'); await tap('#ofres [data-opt=carnap] .sw', .5, .5, 800); is('a switch works right in the list, and what was typed stays', await js('[FE.S.prefs.carnap, document.getElementById("ofq").value].join()'), 'false,na'); await tap('#ofres [data-opt=carnap] .sw', .5, .5, 700);
  await tap('#ofx', .5, .5, 700); await tap('#ofres [data-act=ofsay]', .5, .5, 900); const r2 = await js('document.getElementById("ofres").innerText.replace(/\\s+/g, " ")'); yes('“Too many alerts” is answered: ' + r2.slice(0, 80), /two a day at most/i.test(r2) && /Only when it’s time to leave/.test(r2)); await shot('51c-find-too-many');
  await tap('#ofres [data-opt=onlyleave] .sw', .5, .5, 800); is('…and “Only when it’s time to leave” does just that', JSON.parse(await js('JSON.stringify(["brief", "leave", "rate", "plan7", "open6"].map(k => FE.S.prefs[k] !== false))')), [false, true, false, false, false]); await optsBack(was); await tab('today', 300);
});

await step('settings: what needs you', async () => { await tipsOff();
  const was = await js('JSON.stringify(FE.S.health)'); await clean();
  await js('FE.S.health = {}; FE.paint()'); await openSettings(); const calm = await text('#panel .hh .isay');
  await js(`FE.S.health = { L: { bad: Date.now() - 3 * 864e5, why: 'net' } }; FE.paint()`); await wait(400); const n = await js('needsOf().map(o => o.k).join()'), w = await text('#needs');
  yes('a source that hasn’t answered for days comes to the top, with its button: ' + w, /src/.test(n) && /hasn’t answered since/.test(await body())); yes('…and the front says so (it said “' + calm + '”): ' + await text('#panel .hh .isay'), /need/.test(await text('#panel .hh .isay') ?? '')); yes('…and so does its row, in coral', /isn’t answering/.test(await text('#fives [data-k=srcs]') ?? '') && await has('#fives [data-k=srcs] b.n')); await shot('52-needs-you');
  if (await has('#needs [data-act=needall]')) await tap('#needs [data-act=needall]', .5, .5, 700); await tap('#needs [data-act=srcone]', .5, .5, 1000); yes('its button opens that source, which says since when: ' + await text('#panel .say'), await js('FE.S.info') === 'srcone' && /No answer since/.test(await text('#panel .say') ?? '')); await shot('52b-the-library');
  await tab('today', 500); yes('the round Settings button has its dot', await has('#view .rb.need')); await js(`FE.S.health = {}; FE.paint()`); await wait(300); yes('…and the dot goes once it answers', await js('needsOf().length > 0 || !document.querySelector("#view .rb.need")'));
  await js(`FE.S.health = JSON.parse(${JSON.stringify(was)}); FE.paint()`);
});

await step('settings: the nap on the hill, and one day’s own', async () => { await tipsOff();
  const was = await optsWere(); await clean(); await page('kid'); await wait(900); const n0 = await js('JSON.stringify(NAP())'), dpr = await js('devicePixelRatio');   // 3.8: the page settled first, or the handle is measured mid-slide
  let h = JSON.parse(await js('JSON.stringify([".ea", ".eb"].map(q => { const r = document.querySelector("#panel .hdrag " + q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }))'));
  const swipe = () => sh(`input swipe ${Math.round(h[1][0] * dpr)} ${Math.round(h[1][1] * dpr)} ${Math.round((h[1][0] + 48) * dpr)} ${Math.round(h[1][1] * dpr)} 900`); swipe(); await wait(1600);
  if (await js('JSON.stringify(NAP())') === n0) { h = JSON.parse(await js('JSON.stringify([".ea", ".eb"].map(q => { const r = document.querySelector("#panel .hdrag " + q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }))')); swipe(); await wait(1600); }   // a touch lost by adb (it happens) gets one more
  const n1 = JSON.parse(await js('JSON.stringify(NAP())')), n00 = JSON.parse(n0); yes('the end of the nap follows the finger, and it’s kept: ' + n0 + ' → ' + JSON.stringify(n1), n1[0] === n00[0] && n1[1] > n00[1] + 20 && n1[1] % 5 === 0); await shot('53-nap-dragged', 200);
  yes('…with a way back', await has('#toast [data-act=toastdo]')); await tap('#toast [data-act=toastdo]', .5, .5, 800); is('Undo', await js('JSON.stringify(NAP())'), n0);
  // or by the clock: each time on the page opens the phone's own, and one that can't be is said and not kept
  const tm = async (k, v) => { await js(`(e => { e.value = '${v}'; e.dispatchEvent(new Event('change', { bubbles: true })); })(document.querySelector('#panel input[data-tm=${k}]'))`); await wait(350); };
  await tm('nap0', '13:05'); await tm('bed', '19:30'); is('a time set by the clock is kept', await js('JSON.stringify([NAP(), BED(), document.querySelector("#panel .hh .isay").textContent])'), JSON.stringify([[785, JSON.parse(n0)[1]], 1170, await js('kidSay(NAP())')])); await tm('nap1', '13:10'); is('…and a nap that can’t be isn’t', [await js('JSON.stringify(NAP())'), await js('/half an hour/.test(document.getElementById("toast")?.innerText ?? "")')], [JSON.stringify([785, JSON.parse(n0)[1]]), true]);
  if (!FAKE) { await tap('#panel input[data-tm=nap0]', .5, .5, 1800); const x = ui(); yes('a tap on a time opens the phone’s clock', findAll(x, /^(ok|set|cancel)$/i).length >= 2); await shot('53a-the-phones-clock', 200); await key('BACK', 900); }
  await js(`document.querySelector('#panel [data-act=careday][data-w="3"]').click()`); await wait(400); await tm('care1', '16:30'); is('daycare: a day and its hours', await js('JSON.stringify([FE.S.prefs.kid.care.days.includes(3), FE.S.prefs.kid.care.to])'), '[true,990]'); await optsBack(was); is('all of it back as it was', await js('JSON.stringify(NAP())'), n0);
  // held on Home: just that day
  await tab('today', 600); const d = await js('FE.today() + 1'); await wday(d, 1100); await hold('#view .hz[data-hold=nap], #view .st.nap[data-hold=nap]'); is('held on tomorrow’s page, the nap comes up, for just that day', await js('[FE.S.pnl?.k, FE.S.pnl?.d, FE.S.pnl?.one].join()'), 'napday,' + d + ',true'); await shot('53b-nap-held', 200);
  const e = JSON.parse(await js('JSON.stringify((r => [r.x + r.width / 2, r.y + r.height / 2])(document.querySelector("#pnl .napd .ea").getBoundingClientRect()))')); sh(`input swipe ${Math.round(e[0] * dpr)} ${Math.round(e[1] * dpr)} ${Math.round((e[0] - 40) * dpr)} ${Math.round(e[1] * dpr)} 800`); await wait(1400); yes('…its start moves, and the button says so: ' + await text('#pnl .foot .go'), /Move it/.test(await text('#pnl .foot .go') ?? '')); await tap('#pnl [data-act=napkeep]', .5, .5, 1000);
  const t = JSON.parse(await js(`JSON.stringify([NAP(${d}), NAP(${d} + 1), NAP()])`)); yes('tomorrow’s nap is its own, the day after’s isn’t: ' + JSON.stringify(t), t[0][0] < t[1][0] && JSON.stringify(t[1]) === n0 && JSON.stringify(t[2]) === n0); yes('…and tomorrow’s line and hill say it', (await body()).includes(await js(`hm0(NAP(${d})[0])`)));
  await hold('#view .hz[data-hold=nap], #view .st.nap[data-hold=nap]'); await tap('#pnl [data-act=napback]', .5, .5, 900); is('Back to the usual', await js(`JSON.stringify([NAP(${d}), Object.keys(FE.S.napon).length])`), '[' + n0 + ',0]');
  // the weather, an event, and a place
  await tab('today', 500); await hold('#view .wx'); is('the weather, held', await js('FE.S.pnl?.k'), 'wxhold'); await back(); await hold('#view .st [data-act=open], #deck [data-act=open]'); is('an event, held: star it, plan it, or not for us', await js('[FE.S.pnl?.k, FE.S.open].join()'), 'evhold,'); await shot('53c-event-held', 200); await back(); yes('a tap on it still opens it', await (async () => { await tap('#view .st [data-act=open], #deck [data-act=open]', .5, .4, 1200); return js('!!FE.S.open'); })()); await optsBack(was); await tab('today', 300);
});

await step('settings: every notification', async () => { await tipsOff();
  const was = await optsWere(); await clean(); const d = await js('FE.today() + 1');
  await js(`(() => { const d = ${d}, r = FE.S.events.find(r => r.day === d && !r.deal && r.start >= 570 && r.start <= 1080 && !r.town); FE.ACTS.plan({ dataset: { id: r.id } }); FE.S.checkin.last = null; Object.assign(FE.S.prefs, { quiet: undefined, pause: undefined }); FE.paint(); })()`); await wait(700);
  const list = async code => { if (code) await js(`(() => { ${code} store.set('prefs', FE.S.prefs); FE.paint(); })()`); await wait(300); return JSON.parse(await js('JSON.stringify(nudgesOf().map(n => ({ k: n.k, t: n.title, d: D.dayOf(n.at), m: D.clockOf(n.at) })))')); };
  const all = await list(); const per = {}; for (const n of all) per[n.d] = (per[n.d] ?? 0) + 1; yes('with everything on: ' + all.map(n => n.t + ' (' + Math.floor(n.m / 60) + ':' + String(n.m % 60).padStart(2, '0') + ')').join(', '), all.some(n => /^Leave in 15 minutes/.test(n.t)) && all.some(n => n.k[0] === 'b')); yes('…two a day at most, and none between 9 PM and 8 AM', Object.values(per).every(n => n <= 2) && all.every(n => n.m >= 480 && n.m < 1260));
  // the ones Android has waiting (its list of alarms, not what it remembers of those taken back)
  const held = () => { if (FAKE) return null; const d = sh('dumpsys alarm'), i = Math.max(0, d.search(/\d+ pending alarms:/i)), j = d.indexOf('Pending alarms per uid', i); return (d.slice(i, j < 0 ? undefined : j).match(/app\.blackmoor\.familyevents\.NUDGE/g) ?? []).length; }, h0 = held();
  yes('Time to leave: 30 minutes before', (await list('FE.S.prefs.lead = 30;')).some(n => /^Leave in 30 minutes/.test(n.t))); yes('…off: nothing about leaving', !(await list('FE.S.prefs.leave = false;')).some(n => /^Leave/.test(n.t))); is('…and no countdown on the lock screen', await js('countdownOf()'), null);
  const nb = await list('Object.assign(FE.S.prefs, { leave: true, brief: false });'); yes('the brief off: no brief, and Sunday’s and Thursday’s come by themselves at 5: ' + nb.map(n => n.t + ' ' + n.m).join(', '), !nb.some(n => n.k[0] === 'b') && nb.filter(n => n.k[0] === 's').every(n => n.m === 1020)); yes('…and those have switches, too', !(await list('Object.assign(FE.S.prefs, { plan7: false, open6: false });')).some(n => n.k[0] === 's'));
  yes('the brief at another time', (await list('Object.assign(FE.S.prefs, { brief: true, briefAt: 555 });')).filter(n => n.k[0] === 'b').every(n => n.m === 555)); yes('quiet until 10: it comes when the quiet ends', (await list('FE.S.prefs.quiet = [1260, 600];')).filter(n => n.k[0] === 'b').every(n => n.m === 600));
  is('How was it? off: where the phone is isn’t looked at', await js('(() => { FE.S.prefs.rate = false; const n = outingsOut().length; FE.S.prefs.rate = true; return n; })()'), 0);
  await optsBack(was); await page('notif'); await shot('54-notifications'); await tap('#panel [data-act=pauseset][data-v="-1"]', .5, .5, 900); is('paused: nothing is set at all', [await js('nudgesOf().length'), await js('countdownOf()'), await js('outingsOut().length')], [0, null, 0]); if (!FAKE) { await wait(1500); const h1 = held(); yes('…and Android holds none of them (' + h0 + ' → ' + h1 + ')', h0 > 0 && h1 === 0); } yes('…the page says so', /Paused until you say/.test(await body())); await shot('54b-paused');
  await tap('#panel [data-act=pauseset][data-v="0"]', .5, .5, 900); yes('Start again', await js('nudgesOf().length > 0'));
  // the quiet hours reach Android, for what comes with the app closed
  if (!FAKE) { await js('FE.S.prefs.quiet = [0, 1439]; FE.paint()'); await wait(700); await js('FamilyAndroid.leaveCheckAt ? 1 : 0'); yes('…and the quiet hours are known to Android', /name="quietFrom" value="0"/.test(sh(`run-as ${PKG} cat shared_prefs/nudges.xml`))); }
  await optsBack(was); await clean();
});

await step('settings: not for us, how far, ages and active', async () => { await tipsOff();
  const was = await optsWere(); await clean(); const id = await js(`FE.S.events.find(r => r.day === FE.today() + 1 && !r.deal && !r.town && r.src === 'K' && r.start >= 0).id`), nm = await js(`FE.S.events.find(r => r.id === ${JSON.stringify(id)}).title`), k = await js(`D.seriesOf(FE.S.events.find(r => r.id === ${JSON.stringify(id)}))`);
  await js(`FE.ACTS.open({ dataset: { id: ${JSON.stringify(id)} } })`); await wait(1200); is('3.2: no line on its page is only a dot', await js('[...document.querySelectorAll("#panel .st p")].filter(e => /^[.\\s]*$/.test(e.innerText) && e.innerText).length'), 0); await tap('#panel .bar [data-act=planhow]', .5, .5, 900); yes('the arrow by Plan it has Not for us', await has('#pnl [data-act=notforus]')); await shot('55-not-for-us', 200); await tap('#pnl [data-act=notforus]', .5, .5, 1300);
  is('“' + nm + '” is gone from what’s on, everywhere it’s picked from', await js(`[live().some(r => D.seriesOf(r) === ${JSON.stringify(k)}), JSON.stringify(widgetModel()).includes(${JSON.stringify(nm)}), !!FE.S.open].join()`), 'false,false,false');
  await tab('explore', 700); await js(`(() => { const q = document.getElementById('q'); q.value = ${JSON.stringify(nm)}; q.dispatchEvent(new Event('input', { bubbles: true })); })()`); await wait(1200); yes('…searching for it by name still finds it, and says why it was gone', /You hid this/.test(await body())); await shot('55b-found-hidden', 200); await js('FE.back()');
  await page('srcs'); yes('Settings counts it: ' + await text('#panel [data-opt=hidden]'), / 1$/.test(await text('#panel [data-opt=hidden]') ?? '')); await tap('#panel [data-opt=hidden] .row', .5, .5, 1000); await tap('#panel [data-act=unhide]', .5, .5, 900); is('Show it again brings it back', await js(`live().some(r => D.seriesOf(r) === ${JSON.stringify(k)}) && Object.keys(FE.S.hid).length === 0`), true);
  // how far: farther ones wait until you search; day trips keep their place
  const far = JSON.parse(await js(`(() => { const t = FE.today(), L = m => { if (m) FE.S.prefs.far = m; else delete FE.S.prefs.far; fresh(); return { ev: live().filter(r => !r.deal && farEv(r)).length, pl: placesOn().filter(p => farP(p)).length, trip: IDS.LIST.filter(p => p.c === 'trip' && farP(p)).length, find: FE.S.events.length }; }; const o = [L(0), L(20), L(10)]; delete FE.S.prefs.far; fresh(); return JSON.stringify(o); })()`)); yes('How far: any, 20 and 10 minutes leave out ' + far.map(x => x.ev + ' events and ' + x.pl + ' places').join('; '), far[0].ev === 0 && far[0].pl === 0 && far[2].pl > far[1].pl && far.every(x => x.trip === 0));
  // ages and activity: the picks follow what you said, over what the birth month says
  const age = JSON.parse(await js(`(() => { const L = FE.S.events.filter(r => r.day >= FE.today() && !r.deal), n = () => { fresh(); return L.filter(r => hardFor(r)).length; }, o = {}; o.byAge = n(); FE.S.prefs.active = 3; o.any = n(); FE.S.prefs.active = 1; o.low = n(); delete FE.S.prefs.active; FE.S.prefs.ages = [6, 11]; o.big = n(); o.young = L.filter(r => /^for younger/.test(hardFor(r))).length; delete FE.S.prefs.ages; o.back = n(); return JSON.stringify(o); })()`)); yes('How active and Ages change what’s left out: ' + JSON.stringify(age), age.low > age.any && age.big !== age.byAge && age.back === age.byAge);
  await optsBack(was); await tab('today', 300);
});

// two that 3.0 had: a refresh that finished took a half-typed note with it, and ages listed in groups were read by the first group only
await step('3.1: what you’re typing stays, and ages in groups', async () => { await tipsOff(); await clean();
  await js(`(() => { const r = FE.S.events.find(x => !x.deal && x.start >= 0 && x.day > FE.today()); FE.ACTS.plan({ dataset: { id: r.id } }); const p = Object.values(FE.S.plans).find(p => p.ref === r.id); FE.ACTS.outing({ dataset: { p: p.id } }); FE.ACTS.outnote({ dataset: { p: p.id } }); })()`); await wait(1000);
  await tap('#onote', .5, .5, 1000); sh('input text Half'); await wait(1000); await js('FE.paint()'); await wait(400); is('a half-typed note is still there when the events refresh', await js('[document.getElementById("onote")?.value, document.activeElement?.id].join()'), 'Half,onote'); await shot('56-half-typed', 200);
  await js('document.activeElement?.blur()'); await wait(500); is('…and nothing waits once you’re done', await js('typeof owed === "undefined" ? "3.0" : owed'), false); await clean();
  is('ages in groups are read as one span', JSON.parse(await js('JSON.stringify(["Preschool (3-5 years), Children (6-11 years)", "Babies (0-18 months), Toddlers (18-36 months)", "Children (6-11 years), Teens (12-17 years)", "Grades K-5", "Toddlers (18-36 months)"].map(agesOf))')), [[3, 11], [0, 3], [6, 17], [5, 11], [1, 3]]);
  await tab('today', 300);
});

// 3.8: HOW IT STARTED (boot.js, Starts.java). His 3.6 didn't open, or took very long. A step of the start made to fail (the test's hook, for
// one start) still lets the app show; About says which step, Home says so once, and its page has the starts, what the phone saw, and Copy
// for Claude, with nothing of his in it. The test's hook comes with the start (the WebView writes the page's storage to disk late, so a value
// it kept just before the app was stopped was lost); the stand-in has no restart: it loads the page again, with the hook in the page's storage
const coldStart = async (hook = '') => { if (FAKE) { if (hook) await js(`store.set('startTest', ${JSON.stringify(hook)})`); try { await js('setTimeout(() => location.reload(), 50), 1'); } catch {} await wait(2500); } else { sh(`am force-stop ${PKG}`); sh(`am start -W -n ${MAIN} --es testBase ${BASE}` + (hook ? ' --es startTest ' + hook : '')); await wait(1500); await attach(); } return await loaded(); };
await step('how it started: a step that fails', async () => { await tipsOff(); await clean();
  yes('a start whose tidyPlans throws still shows the app', await coldStart('throw:tidyPlans') && await has('#view .pg .psky'));
  const s = JSON.parse(await js('JSON.stringify(BOOT.log().starts.at(-1))'));
  yes('…gets to ready, and the step is written down: ' + JSON.stringify(s.fail), s.ms != null && s.ms < 60000 && s.fail.length === 1 && s.fail[0].step === 'tidyPlans');
  if (!FAKE) { const x = JSON.parse(await js('FamilyAndroid.startInfo()')).screens.at(-1); yes('the phone saw the screen made and ready: ' + JSON.stringify(x), x.ready > 0 && x.ready < 60000 && Math.abs(Date.now() - x.at) < 180000); }
  yes('Home says so once, in one quiet line: ' + await text('#snag'), await text('#snag') === 'The app hit a snag while starting. See what happened'); await js('document.getElementById("snag")?.scrollIntoView({ block: "center" })'); await shot('5r-snag-line');
  await tap('#snag [data-act=started]', .5, .5, 1100); is('…which opens How it started', await js('FE.S.info'), 'started');
  yes('it names the step: ' + await text('#panel .say'), /^Last start had a problem: tidyPlans: /.test(await text('#panel .say') ?? ''));
  yes('…with the last starts' + (FAKE ? '' : ' and what the phone saw') + ': ' + await js('[...document.querySelectorAll("#panel .sec .hd h2")].map(e => e.textContent).join(" | ")'), /The last starts/.test(await js('[...document.querySelectorAll("#panel .sec .hd h2")].map(e => e.textContent).join("|")')) && (FAKE || /What the phone saw/.test(await body())));
  await shot('5s-how-it-started');
  await js('window.__copied = ""'); await tap('#panel [data-act=startcopy]', .5, .5, 1200);
  const c = String(FAKE ? await js('window.__copied') : await js('FamilyAndroid.paste()'));
  yes('Copy for Claude: the version, the Android version and the log: ' + c.split('\n').slice(0, 4).join(' | ').slice(0, 300), new RegExp('^Family Events ' + (await js('FamilyAndroid.version()')).replace('.', '\\.') + ' on Android \\d').test(c) && /failed: tidyPlans: /.test(c) && /ready in \d/.test(c) && (FAKE || /The phone, each screen/.test(c)));
  const his = JSON.parse(await js('JSON.stringify([...new Set(FE.S.events.flatMap(r => [r.title, r.place]).concat(Object.values(FE.S.plans).map(p => p.title)))].filter(w => w && w.length > 5))'));
  yes('…and nothing of his: none of ' + his.length + ' titles and places, no site', his.length > 20 && !his.some(w => c.includes(w)) && !/lexfun4kids|libnet|https?:/.test(c));
  await back(); await openSettings(); await tap('#panel [data-act=about]', .5, .4, 1000);
  yes('About’s row says which step: ' + await text('#panel [data-act=started]'), /^How it started Last start had a problem: tidyPlans: /.test(await text('#panel [data-act=started]') ?? ''));
  await back(); await back();
  yes('the next start is a plain one', await coldStart() && await js('BOOT.log().starts.at(-1).fail.length === 0'));
  yes('…and Home doesn’t say it again', await has('#view .pg .psky') && !(await has('#snag')));
  await openSettings(); await tap('#panel [data-act=about]', .5, .4, 1000);
  yes('About: ' + await text('#panel [data-act=started]'), /^How it started Started in \d+\.\d seconds$/.test(await text('#panel [data-act=started]') ?? ''));
  await tap('#panel [data-act=started]', .5, .5, 1000); await tap('#panel [data-act=startclear]', .5, .5, 1000);
  yes('Clear these empties them, but for this start' + (FAKE ? '' : ', the phone’s too'), await js('BOOT.log().starts.length === 1 && BOOT.log().errors.length === 0') && (FAKE || JSON.parse(await js('FamilyAndroid.startInfo()')).screens.length === 0));
  await tab('today', 300);
});

// the page never says it's ready (the test's hook, for one start): after 20 s the phone writes it down and lets the start picture go; after
// 40 s a message over it, Wait or Start again. Start again loads the page again, and nothing of his is lost
await step('how it started: the phone’s watchdog', async () => { if (FAKE) { skip('the watchdog is the phone’s own (MainActivity)'); return; } await tipsOff();
  const his = 'JSON.stringify([FE.S.events.length > 10, Object.keys(FE.S.plans).sort(), Object.keys(FE.S.saved).sort(), Object.keys(FE.S.prefs).sort()])';
  const t0 = Date.now(); yes('the page shows as it is, though it never says it’s ready', await coldStart('noready')); const had = await js(his);
  const early = JSON.parse(await js('FamilyAndroid.startInfo()')).screens.at(-1);
  yes('…and before 20 s nothing is written down but the screen (' + Math.round((Date.now() - t0) / 1000) + ' s): ' + JSON.stringify(early), Date.now() - t0 > 19000 || (!early.late && early.ready == null));
  await until('JSON.parse(FamilyAndroid.startInfo()).screens.at(-1).late > 0', Math.max(1000, 32000 - (Date.now() - t0)));
  const x = JSON.parse(await js('FamilyAndroid.startInfo()')).screens.at(-1);
  yes('after 20 s the phone writes down that it isn’t ready (' + Math.round((Date.now() - t0) / 1000) + ' s): ' + JSON.stringify(x), x.late >= 19000 && x.ready == null);
  let f = null; while (Date.now() - t0 < 60000 && !(f = find(ui(), /having trouble starting/))) await wait(1000);
  yes('after 40 s a message over it (' + Math.round((Date.now() - t0) / 1000) + ' s): ' + (f?.t ?? 'none'), !!f && !!find(ui(), /^(Wait|WAIT)$/) && Date.now() - t0 > 39000); await shot('5t-trouble-starting');
  await tapWords(/^(Start again|START AGAIN)$/, 3000); await attach();
  yes('Start again loads the page again, and this time it’s ready', await loaded() && await until('JSON.parse(FamilyAndroid.startInfo()).screens.at(-1).ready > 0', 15000));
  const y = JSON.parse(await js('FamilyAndroid.startInfo()')).screens.at(-1);
  yes('…a screen of its own: ' + JSON.stringify(y), (y.from === 'again' || y.from === 'back') && y.ready > 0 && !find(ui(), /having trouble starting/));
  is('nothing of his was lost: his events, plans, saved and settings', await js(his), had);
  await tab('today', 300);
});

const log = FAKE ? '' : sh('logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" | tail -20 || true'); if (!FAKE) fs.writeFileSync(`${OUT}/logcat.txt`, sh('logcat -d -t 3000') + '\n');
yes('no crash', !/FATAL EXCEPTION/.test(log)); if (log) console.log(log);

// 2.13.1: AFTER THE PHONE RESTARTS. Android forgets every app's alarms then, and 2.13 waited for the app to be opened (or the widget's next
// refresh) to set its own again. So: a countdown to leaving, a look for whether he has left, "Leave in 15 minutes", and a morning brief that
// comes due while the phone is off; then a real restart, with the app not opened and no connection for the widget's refresh
await step('after the phone restarts', async () => {
  if (FAKE) return skip('a restart: only on Android');
  if (process.env.RESTART_SAME) return skip(process.env.RESTART_SAME);   // 3.8: phone.sh says so when what this guards is as it was at the last release
  await clean(); const alarms = () => [...new Set([...sh('dumpsys alarm').matchAll(/\*walarm\*:app\.blackmoor\.familyevents\.(NUDGE|COUNTDOWN|LEAVE_CHECK)\b/g)].map(m => m[1]))].sort(), notes = () => sh('dumpsys notification --noredact | grep -E "android.title=|android.text=" || true');
  await js(`(() => { const n = Date.now(), min = 60000; FamilyAndroid.countdown(JSON.stringify({ id: 'test-restart', title: 'Restart outing', leave: n + 45 * min, start: n + 75 * min, moves: false, where: 'Test Hall', steps: [] }));
    FamilyAndroid.leave(JSON.stringify([{ id: 'test-restart', t: 'Restart outing', a: 'Test Hall', r: 200, s: n + 120 * min, e: n + 180 * min, lat: 38.04, lng: -84.5 }]));
    FamilyAndroid.nudges(JSON.stringify([{ k: 'btest-restart', at: n + 40000, title: 'Restart outing today', text: 'It came due while the phone was off.', page: 'today' }, { k: 'oltest-restart', at: n + 120 * min, title: 'Leave in 15 minutes', text: 'Restart outing.', page: 'outing' }])); })()`);
  is('before: the countdown, the look for whether he has left, and the reminders are set', alarms(), ['COUNTDOWN', 'LEAVE_CHECK', 'NUDGE']);
  const quick = c => execFileSync('adb', ['shell', c], { encoding: 'utf8', timeout: 15000 }).trim(), ID = 'cat /proc/sys/kernel/random/boot_id 2>/dev/null || stat -c %Z /proc/1', boot = quick(ID), t0 = Date.now();   // which start of the phone this is
  await key('HOME', 500); bye(); try { execFileSync('adb', ['reboot'], { timeout: 30000 }); } catch (e) { console.log('adb reboot: ' + String(e.message).slice(0, 200)); }
  // 3.8: a restart reads the clock from the emulator's clock chip (the computer's time), so the pinned clock goes back on as soon as the phone
  // answers (test/clock.sh): what came due while it was off is due then, as on a phone that was off a while
  let up = false, miss = 0, pin = CLOCK.off ? '' : '-'; for (let i = 0; i < 200 && !up; i++) { await wait(3000); try { const [b, id] = quick('echo "$(getprop sys.boot_completed)/$(' + ID + ')"').split('/'); miss = 0; const fresh = !!id && id !== boot;
    if (fresh && !pin) { try { pin = (b === '1' ? 'once it had started, ' : 'while it started, ') + execFileSync('bash', ['test/clock.sh', String(Math.round(Date.now() / 1000))], { encoding: 'utf8', timeout: 240000 }).trim(); } catch (e) { pin = 'no: ' + String(e.stdout || e.message).trim().slice(0, 300); } continue; }
    up = b === '1' && fresh; } catch { if (++miss % 20 === 0) { try { adb('kill-server'); adb('start-server'); } catch {} } } }   // no answer for a minute: adb looks for the phone afresh
  yes('the phone restarted (' + Math.round((Date.now() - t0) / 1000) + ' s)', up); if (!up) return; if (pin !== '-') yes('3.8: …and the pinned clock is on again, ' + pin, !pin.startsWith('no'));
  let have = [], n = ''; for (let i = 0; i < 60 && !(have.length === 3 && /Restart outing today/.test(n)); i++) { await wait(3000); try { have = alarms(); n = notes(); } catch {} }
  console.log('after ' + Math.round((Date.now() - t0) / 1000) + ' s: ' + have.join(', ') + ' | ' + n.replace(/\s+/g, ' ')); is('2.13.1: they’re all back after the restart, with the app not opened', [have, top() === MAIN], [['COUNTDOWN', 'LEAVE_CHECK', 'NUDGE'], false]);
  yes('2.13.1: …the morning brief that came due while the phone was off comes now', /Restart outing today/.test(n)); yes('2.13.1: …and the countdown to leaving is on the lock screen again', /Leave at .+\)/.test(n) && /Restart outing, there by/.test(n));
  await wait(12000); sh('input keyevent KEYCODE_WAKEUP'); sh('wm dismiss-keyguard'); await wait(1500); sh('cmd statusbar expand-notifications'); await shot('40-after-a-restart', 3000); sh('cmd statusbar collapse'); await wait(800);   // for the picture: the phone settles first
  adb('reverse', 'tcp:9334', 'tcp:9334'); const again = sh('logcat -d | grep -A2 "FATAL EXCEPTION" | grep familyevents || true'); yes('…and no crash' + (again && ': ' + again), !again);
  await start(); await attach(); yes('…and the app opens as ever', await until('!!window.FE && !FE.S.loading && FE.S.events.length > 10', 45000)); await js('FamilyAndroid.countdown("null"); FamilyAndroid.nudges("[]"); FamilyAndroid.leave("[]")');
});

// AFTER AN UPDATE. 3.7: the trip to 2.13.2 and back is gone, by his choice (27 Dec: "if I want to go back I just delete 3.6 and download 2.13"),
// and with it the rebuilt 2.13.2 beside each release. What an update does inside the app is played here: the app's record says another version
// came before, and What's new hasn't been seen. It opens once by itself, before any tip; seen, it stays seen, and the next start is a plain one
await step('after an update, what’s new once', async () => {
  const fresh = async () => { if (FAKE) { try { await js('setTimeout(() => location.reload(), 50), 1'); } catch {} await wait(2500); } else { sh(`am force-stop ${PKG}`); await start(); await attach(); } return await loaded(); };   // the stand-in has no restart: it reloads the page
  const v = String(await js('FamilyAndroid.version()')).split('.').slice(0, 2).join('.');
  await js(`(() => { FE.S.verAt = { '3.6': Date.now() - 864e5, '${v}': Date.now() }; store.set('verAt', FE.S.verAt); store.set('seenv', '3.6'); FE.S.tips.on = true; store.set('tips', FE.S.tips); })()`); await wait(FAKE ? 300 : 6000);   // Android's WebView writes what's stored to disk a few seconds later; a force-stop before that loses it
  yes(v + ' starts and loads, as after an update', await fresh());
  yes('What’s new opens by itself, before any tip: ' + await text('#panel h1'), await until('FE.S.info === "news"', 9000) && await text('#panel h1') === 'What’s new in ' + v && !(await has('#tour .tipw')));
  await shot('45-whats-new');
  const rows = JSON.parse(await js('JSON.stringify([...document.querySelector("#panel .rows").children].map(e => [e.querySelector("h3")?.innerText ?? "", e.querySelector("p")?.innerText ?? ""]))')); yes('3.14: every row has its words: ' + rows.map(r => r[0]).join(' · '), rows.length > 0 && rows.every(r => r[0].length > 3 && r[1].length > 10));
  is('3.14: …and so has every version’s in the table', await js('JSON.stringify(NEWS.flatMap(n => n.L.filter(o => !o.h || !o.p || !(o.pic || o.i) || (o.go && typeof o.go !== "string")).map(o => n.v)))'), '[]');
  await tap('#panel [data-act=newsgo]', .5, .5, 1500); yes('3.14: a row takes him there', await js('FE.S.info !== "news"')); await js('typeof tour !== "undefined" && tour && endTour()'); if (await js('FE.S.info === "news"')) await back(); await js('for (let i = 0; i < 4 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back()'); await wait(400);
  is('…and seen, it stays seen', await js(`store.get('seenv', '')`), v);
  yes('the next start is a plain one, with no What’s new', await fresh() && await js('FE.S.info !== "news"'));
  await js('FE.S.tips.on ? (FE.ACTS.toff({ dataset: {} }), 1) : 0');
});

console.log(process.env.ONLY ? `\npartial run (${process.env.ONLY}): ${N.ok} ok, ${N.bad} not` : `\n${N.ok} passed, ${N.bad} failed` + (N.skipped ? `, ${N.skipped} skipped` : '')); bye(); process.exit(0);   // the open link to the page would keep the test running
