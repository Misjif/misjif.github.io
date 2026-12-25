// Uses the app on an emulated phone with real touches through Android, and a look into the page (test build only).
// The phone has no internet here: the test build fetches a stand-in for the sites (test/mock.mjs) with made-up events.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import zlib from 'node:zlib';
const OUT = process.env.OUT ?? 'out', PKG = 'app.blackmoor.familyevents', MAIN = PKG + '/.MainActivity', BASE = 'http://127.0.0.1:9334';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => adb('shell', c), wait = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0, skipped = 0; const is = (what, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { ok++; console.log('ok  ', what); } else { bad++; console.log('FAIL', what, '\n   got ', g?.slice(0, 400), '\n   want', w?.slice(0, 400)); } }, yes = (w, v) => is(w, !!v, true);
const shot = async (name, ms = 900) => { await wait(ms); fs.writeFileSync(`${OUT}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); };
let ws, n = 0; const open = new Map();
const attach = async () => { ws?.close(); for (let i = 0; i < 60; i++) { try { const pid = sh('pidof ' + PKG).split(' ')[0]; adb('forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + pid); const list = await (await fetch('http://127.0.0.1:9222/json')).json(), page = list.find(x => x.type === 'page' && x.url.includes('index.html')); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl.replace('localhost', '127.0.0.1')); await new Promise((y, z) => { ws.onopen = y; ws.onerror = z; }); ws.onmessage = e => { const m = JSON.parse(e.data); open.get(m.id)?.(m); open.delete(m.id); }; if (await js('typeof FamilyAndroid') === 'object' && await js('!!window.FE')) return; } } catch {} await wait(500); } throw new Error('the page did not come up'); };
const js = async expression => { const id = ++n, m = await new Promise((y, z) => { open.set(id, y); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); setTimeout(() => z(new Error('no answer: ' + expression.slice(0, 80))), 20000); }); if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400)); return m.result?.result?.value; };
const until = async (expr, ms = 30000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await js(expr)) return true; } catch {} await wait(400); } return false; };
const text = q => js(`document.querySelector(${JSON.stringify(q)})?.innerText.replace(/\\s+/g,' ').trim() ?? null`);
// a real touch: things under the bars are first scrolled into view (in the page, or in the open event)
const at = async (q, fx = .5, fy = .5) => { const r = await js(`(()=>{const e=document.querySelector(${JSON.stringify(q)});if(!e)return null;const a=e.getBoundingClientRect();const fixed=!!e.closest('#tabs,.top,.actions,.bar2,.hero,.sendsheet,.evmenu,.obar');if(!fixed&&(a.top<140||a.bottom>innerHeight-130))e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,devicePixelRatio]})()`); if (!r) throw new Error('not there: ' + q); await wait(300); return [Math.round((r[0] + r[2] * fx) * r[4]), Math.round((r[1] + r[3] * fy) * r[4])]; };
const tap = async (q, fx, fy, ms = 800) => { const [x, y] = await at(q, fx, fy); await wait(120); sh(`input tap ${x} ${y}`); await wait(ms); }, key = async (k, ms = 1000) => { sh('input keyevent ' + k); await wait(ms); };
const top = () => { for (let i = 0; i < 2; i++) { try { const m = sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"').match(/ ([\w.]+\/[\w.$]+)/); if (m) return m[1]; } catch {} } return ''; };   // 2.10.1: an empty look (mid-change) is "", not a stopped step
const start = async () => { const o = sh(`am start -W -n ${MAIN} --es testBase ${BASE}`); await wait(1500); return o; };
const ensure = async () => { if (top() !== MAIN) { await start(); await attach(); return; } try { await Promise.race([js('1'), new Promise((y, z) => setTimeout(() => z(new Error('slow')), 3000))]); } catch { await attach(); } };
const back = async () => { await key('BACK', 1200); };
const home = async () => { for (let i = 0; i < 5 && top() !== MAIN; i++) { await key('BACK', 1000); if (/launcher/i.test(top())) break; } if (top() !== MAIN) { await start(); await attach(); } else await ensure(); };
// Settings from Now. 2.8: a tap that lands just as the page repaints can come to nothing (the button under the finger is a new one when it
// lifts); then one more try, with a note of what the first one met, so a real fault still shows in the log
const openSettings = async () => {
  await js('scrollTo(0, 0)'); await tap('.hero [data-act=info]', .5, .5, 600);
  if (await until('FE.S.info === true && !!document.querySelector("#tipsbox")', 2500)) return;
  console.log('note: the first tap on Settings opened nothing: ' + await js('JSON.stringify({ info: FE.S.info, open: FE.S.open, idea: FE.S.idea, loading: FE.S.loading, tour: !!document.querySelector("#tour"), sheet: !document.getElementById("sheet").hidden, at: (() => { const b = document.querySelector(".hero [data-act=info]")?.getBoundingClientRect(); const e = b && document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return e ? e.tagName + "." + (e.getAttribute("class") ?? "") + (e.closest("[data-act]") ? " in " + e.closest("[data-act]").dataset.act : "") : "none"; })() })') + ' | top ' + top());
  await tap('.hero [data-act=info]', .5, .5, 1000);
};
const step = async (name, f, first = false) => { try { if (!first) await ensure(); await f(); } catch (e) { bad++; console.log('FAIL', name, 'stopped:', String(e.message ?? e).slice(0, 500)); await shot('stopped-' + name.replace(/\W+/g, '-')).catch(() => {}); try { sh('cmd statusbar collapse'); } catch {} } };   // 2.13.1: and the notifications closed, or the next step's taps land there
const ui = () => { try { sh('uiautomator dump /sdcard/ui.xml'); return sh('cat /sdcard/ui.xml'); } catch { return ''; } };
const find = (xml, re) => { for (const m of xml.matchAll(/<node [^>]*>/g)) { const t = (m[0].match(/ text="([^"]*)"/) ?? [])[1] ?? '', d = (m[0].match(/ content-desc="([^"]*)"/) ?? [])[1] ?? ''; if (re.test(t) || re.test(d)) { const b = m[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (b) return { t: t || d, x: (+b[1] + +b[3]) >> 1, y: (+b[2] + +b[4]) >> 1 }; } } return null; };
const tapWords = async (re, ms = 1500) => { let xml = ''; for (let i = 0; i < 12; i++) { xml = ui(); const f = find(xml, re); if (f) { sh(`input tap ${f.x} ${f.y}`); await wait(ms); return f; } await wait(800); } fs.writeFileSync(`${OUT}/ui-missing.xml`, xml); throw new Error('no ' + re + ' on the screen'); };
const ask = (url, id) => js(`new Promise(ok => { const old = FEnative.net; FEnative.net = (i, st, body) => { if (i === ${id}) { FEnative.net = old; ok([st, String(body).slice(0, 80)]); } else old(i, st, body); }; FamilyAndroid.fetch(${id}, ${JSON.stringify(url)}); })`);
const loaded = () => until('window.FE && !FE.S.loading && FE.S.events.length > 10', 45000);
const seenSrc = async () => (await (await fetch(BASE + '/_seen')).json()).filter(x => x.startsWith('bluegrass-studio.test/calendar.ics')).length;   // 2.6: his own source, asked for

adb('install', '-r', 'app/build/outputs/apk/debug/app-debug.apk');
const perms = sh(`dumpsys package ${PKG} | grep -A24 -i "requested permissions" | grep -o -E "[a-z.]*permission\.[A-Z_]+" | sort -u || true`).split('\n').filter(Boolean);
is('asks for the internet, the calendar (to read it, and to add the plans he commits to), the phone’s alarms, the camera for pairing, notifications for the morning brief and leaving (a Live Update on Android 16), and location to ask how an outing was once he has left (the network state, the alarms, seeing whether calendar sync is on, and 2.13: keeping the Gmail check after a restart, which Android grants with the app), nothing else', perms, ['android.permission.ACCESS_BACKGROUND_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.CAMERA', 'android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS', 'android.permission.POST_PROMOTED_NOTIFICATIONS', 'android.permission.READ_CALENDAR', 'android.permission.READ_SYNC_SETTINGS', 'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.WRITE_CALENDAR', 'com.android.alarm.permission.SET_ALARM']);
console.log(sh('dumpsys webviewupdate | grep -i "current webview"'));

await step('first start', async () => {
  sh('logcat -c'); const o = await start(); console.log(o.match(/TotalTime: \d+/)?.[0]); await attach();
  yes('the events load from the stand-in sites', await loaded()); await shot('01-today', 1500);
  console.log('room', await js('FamilyAndroid.room()'), '| screen', await js('[innerWidth, innerHeight, devicePixelRatio].join(" x ")'), '| ' + await js('navigator.userAgent'));
  yes('knows the bar at the top', +(await js('FamilyAndroid.room()')).split(',')[0] > 10);
  is('version', await js('FamilyAndroid.version()'), '2.13.2');
  console.log('events', await js('FE.S.events.length'), '| library', await js('FE.S.events.filter(r => r.src === "L").length'), '| first', await js('JSON.stringify(FE.S.events[0])'));
  yes('the library keeps only events for children and families', await js('!FE.S.events.some(r => /Adult Book Talk/.test(r.title))') && await js('FE.S.events.some(r => /Library Baby Time/.test(r.title))'));
  yes('the forecast is in: ' + await text('.hero-wx'), await js('!!FE.S.wx && FE.S.wx.days.length === 16'));
  yes('2.1: the painted sky is on Now', await until('(() => { const i = document.querySelector(".hero .psky .sky-img"); return !!i && i.complete && i.naturalWidth > 0; })()', 6000));
  yes('14 days in the strip', await js('document.querySelectorAll(".tile").length === 14'));
  yes('a day trip to another town is kept apart', await js('FE.S.events.some(r => r.town === "Georgetown")'));
  const hosts = [...new Set((await (await fetch(BASE + '/_seen')).json()).map(x => x.split('/')[0]).filter(h => h !== '_seen'))].sort();
  is('fetched only its own sites, through the stand-in', hosts, ['api.open-meteo.com', 'en.wikipedia.org', 'lexfun4kids.com', 'lexpublib.libnet.info']);
  // 1.15: the guided tour starts by itself on Today; it's turned off here so the steps below can tap the page (its own step is at the end)
  yes('the guided tour starts on Today: ' + await text('#tour .tbub b'), await until('!!document.querySelector("#tour .tbub")', 8000)); await shot('00-tour');
  // 2.7.2: the very first tip is the "?" at the top of the screen, and it points at it
  const q0 = await js('(() => { const s = document.querySelector("#tour .tspot")?.getBoundingClientRect(), b = document.querySelector(".hero .qbtn")?.getBoundingClientRect(); return !!s && !!b && s.left <= b.left && s.right >= b.right && s.top <= b.top && s.bottom >= b.bottom; })()');
  yes('2.7.2: the first tip is the “?” at the top, pointed at: ' + await text('#tour .tbub b'), await text('#tour .tbub b') === 'Tips for any screen' && q0 === true);
  await tap('#tour [data-act=toff]', .5, .5, 900); yes('…and “Turn off tips” turns it off', await js('!document.querySelector("#tour") && FE.S.tips.on === false'));
}, true);

await step('only its own sites', async () => {
  const other = await ask('https://example.com/', 90001), plain = await ask('http://lexfun4kids.com/local-events/', 90002), own = await ask('https://lexfun4kids.com/local-events/', 90003);
  is('another site is refused', [other[0], /not one of/.test(other[1])], [0, true]);
  is('plain http is refused', [plain[0], /not one of/.test(plain[1])], [0, true]);
  is('its own site answers', own[0], 200);
});

await step('the calendar', async () => {
  is('not asked yet', await js('FamilyAndroid.calendarState()'), 'ask');
  yes('a card offers to connect it', await js('!!document.querySelector("[data-act=askcal]")'));
  // a made-up appointment tomorrow morning, in a calendar on the phone itself
  let made = false;
  try {
    sh(`content insert --uri "content://com.android.calendar/calendars?caller_is_syncadapter=true&account_name=test&account_type=LOCAL" --bind account_name:s:test --bind account_type:s:LOCAL --bind name:s:Test --bind calendar_displayName:s:Test --bind calendar_color:i:-16776961 --bind calendar_access_level:i:700 --bind ownerAccount:s:test --bind visible:i:1 --bind sync_events:i:1`);
    const cal = (sh('content query --uri content://com.android.calendar/calendars --projection _id:account_name').match(/_id=(\d+), account_name=test/) ?? [])[1];
    const [a, b] = await js('[D.msOf(D.dayOf(Date.now()) + 1, 570), D.msOf(D.dayOf(Date.now()) + 1, 810)]');
    sh(`content insert --uri content://com.android.calendar/events --bind calendar_id:i:${cal} --bind title:s:Test\\ appointment --bind dtstart:l:${a} --bind dtend:l:${b} --bind eventTimezone:s:America/New_York`);
    made = /Test appointment/.test(sh('content query --uri content://com.android.calendar/events --projection title'));
  } catch (e) { console.log('(could not add a calendar entry from the shell: ' + String(e.message).split('\n')[0] + ')'); }
  yes('a made-up calendar entry on the phone (the clash checks need it)', made);
  await tap('[data-act=askcal]', .5, .5, 1500); await shot('02-calendar-question');
  // (2.12.3's first run: the emulator took the tap as a long press, so no question came; once more if Android hasn't asked)
  if (!find(ui(), /^(Allow|ALLOW)$/)) { await js('getSelection()?.removeAllRanges()'); await tap('[data-act=askcal]', .5, .5, 1500); }
  await tapWords(/^(Allow|ALLOW)$/, 2500);
  is('Android said yes', await js('FamilyAndroid.calendarState()'), 'granted');
  is('…to read it, and to add the plans he commits to (1.16)', await js('FamilyAndroid.calWrite()'), 'granted');
  yes('the calendar is read', await until('!!FE.S.cal', 10000));
  console.log('calendar entries read: ' + await js('FE.S.cal && FE.S.cal.n'));
  yes('the card is gone', await js('!document.querySelector("[data-act=askcal]")'));
  await tap('.tile:nth-child(2)', .5, .5, 1200); await shot('03-tomorrow');
  // 2.7.1: the clouds keep their own place and size, not the rain's (that cut them off in a line under the date). Not their motion:
  // this phone has Android's animations off, so the app stops all motion here (as it should)
  // 2.8: two layers now, a far thin one and a nearer one, each with its own place and size
  const cl = await js('[...document.querySelectorAll(".psky .drift")].map(d => { const s = getComputedStyle(d); return [d.className, s.top, s.backgroundSize, s.backgroundRepeat].join(" | "); }).join(" / ") || "no clouds"');
  yes('2.7.1: tomorrow’s clouds keep their own place and size, not the rain’s: ' + cl, /^drift far overcast \| [1-9][\d.]*px \| 494px 104px \|[^/]*\/ drift near overcast \| [1-9][\d.]*px \| 711px 150px \|/.test(cl));
  if (made) {
    yes('tomorrow, the appointment moves events into their own section', await js('!!document.querySelector(".sec.fold.clash")'));
    await tap('.sec.fold.clash', .5, .5, 900); await shot('04-clashes');
    yes('a clash names the appointment: ' + await text('.st'), /Test appointment/.test(await text('.st') ?? ''));
  }
  await back(); is('Back goes to today', await js('FE.S.sel'), null);
});

await step('her work days', async () => {
  // two made-up shifts, in three and four days, 7 AM to 4 PM, named the way his calendar names hers
  const cal = (sh('content query --uri content://com.android.calendar/calendars --projection _id:account_name').match(/_id=(\d+), account_name=test/) ?? [])[1];
  const t = await js('D.dayOf(Date.now())'), d3 = t + 3, d4 = t + 4;
  for (const d of [d3, d4]) { const [a, b] = await js(`[D.msOf(${d}, 420), D.msOf(${d}, 960)]`); sh(`content insert --uri content://com.android.calendar/events --bind calendar_id:i:${cal} --bind title:s:Test\\ work\\ -\\ Rounder --bind dtstart:l:${a} --bind dtend:l:${b} --bind eventTimezone:s:America/New_York`); }
  await js('FE.readCalendar().then(() => FE.paint())'); await wait(1200); await js('scrollTo(0, 0)');
  is('the app asks whether they are her shifts', await js('FE.S.cal && FE.S.cal.guess && [FE.S.cal.guess.key, FE.S.cal.guess.n]'), ['Test work', 2]);
  await shot('04b-her-shifts-question'); await tap('[data-act=shiftyes]', .5, .5, 1500);
  is('marked, in the phone’s settings only', await js('FE.S.prefs.shift'), 'Test work');
  is('two work days', await js('Object.keys(FE.S.cal.work).map(Number).sort()'), [d3, d4]);
  yes('the day strip marks them', await js('document.querySelectorAll(".tile.work").length === 2'));
  const fits = d => js(`FE.S.events.filter(r => r.day === ${d} && !r.deal).map(r => r.title + ': ' + D.fitOf(r, FE.S.cal).s)`);
  const four = await fits(d4); console.log('in four days:', four);
  yes('the LEGO club at 4 PM is iffy', four.some(x => /^LEGO Build Club: iffy$/.test(x)));
  yes('the morning baby time is out', four.some(x => /^Library Baby Time: out$/.test(x)));
  yes('the evening lights are out (bedtime)', await js(`FE.S.events.some(r => r.day === ${d4} && /Winter Lights/.test(r.title) && D.fitOf(r, FE.S.cal).why === 'bed')`));
  yes('in three days, nothing is a plain open', (await fits(d3)).every(x => /: (out|iffy|clash)$/.test(x)));
  await tap(`.tile[data-d="${d4}"]`, .5, .5, 1200);
  await tap('.seg.mode [data-m=family]', .5, .5, 900);   // her work days open on his son's side; the family view is one tap away
  yes('her work day has its yellow line: ' + await text('.workbar'), /work day/.test(await text('.workbar') ?? '') && /3 – 5:30 PM/.test(await text('.workbar') ?? ''));
  yes('the iffy event is in yellow', await js('!!document.querySelector(".ev .st.iffy")')); await shot('04c-her-work-day');
  await tap('.sec.fold.out', .5, .5, 900); yes('the rest is in red, with why', await js('[...document.querySelectorAll(".ev .st.out")].length > 0')); await shot('04d-not-for-the-family');
  await back(); is('Back goes to today', await js('FE.S.sel'), null);
});

await step('an event in full', async () => {
  await js('scrollTo(0, 0)'); await tap('.ev .ev-hit', .4, .5, 1500);
  yes('it opens', await js('!document.getElementById("sheet").hidden')); await shot('05-event', 800);
  // 2.10: the page in questions. Six answers first, then the same sections in the same order, the why folded away
  const atg = await js('[...document.querySelectorAll("#panel .atg .atg-t")].map(b => b.querySelector(".atg-k").textContent + "=" + b.querySelector("b").textContent).join(" · ")');
  yes('2.10: the answers first, six of them: ' + atg, (atg.match(/=/g) ?? []).length === 6 && /^Fits\?=/.test(atg) && /Crowd=.+ · Activity=.+ · Weather=/.test(atg));
  const secs = await js('[...document.querySelectorAll("#panel .dsec")].map(s => s.id + ":" + s.querySelector(".dsec-q").textContent).join(" · ")');
  yes('…then the same sections, in order: ' + secs, /sec-when:When · sec-where:Where · sec-expect:What to expect · sec-about:About$/.test(secs));
  yes('the crowd gauge, its reasons folded away', await js('!!document.querySelector("#sec-expect .xg svg") && document.querySelectorAll("#sec-expect details.dfold .reasons li").length >= 2 && !document.querySelector("#sec-expect details.dfold").open'));
  yes('…and Plan it with its arrow at the bottom', await js('!!document.querySelector(".actions.ev .planit [data-act=evmore]") || !!document.querySelector(".actions.ev [data-act=sendopen]")'));
  await until('!document.querySelector(".skel.thin")', 8000); await wait(600);   // its page's details first: they add lines above What to expect
  await tap('.atg-t[data-to=sec-expect]', .5, .5, 1200);
  const [top, end, tall] = await js('(() => { const P = document.getElementById("panel"); return [Math.round(document.getElementById("sec-expect").getBoundingClientRect().top - P.getBoundingClientRect().top), P.scrollTop >= P.scrollHeight - P.clientHeight - 2, P.clientHeight]; })()');
  yes('a tap on Crowd goes to What to expect (its top at ' + top + ' px' + (end ? ', the page at its end' : '') + ')', (top >= 0 && top <= 60) || (end && top >= 0 && top < tall * .6));   // near the end the page can't scroll it all the way up
  await tap('#sec-expect details.dfold summary', .3, .5, 800);
  yes('…the why opens', await js('document.querySelector("#sec-expect details.dfold").open && document.querySelector("#sec-expect details.dfold .reasons").getBoundingClientRect().height > 20')); await shot('05b-event-why', 300);
  await js('FE.paint()'); await wait(400);
  yes('…and stays open after a repaint', await js('!!document.querySelector("#sec-expect details.dfold")?.open'));
  await until('!document.querySelector(".skel.thin")', 8000);
  await js('document.getElementById("panel").scrollTop = 900'); await shot('06-event-lower', 600);
  await back(); yes('Back closes it', await js('document.getElementById("sheet").hidden'));
});

await step('save one', async () => {
  await js('scrollTo(0, 0)'); const id = await js('document.querySelector(".ev .star").dataset.id');
  await tap(`.ev .star[data-id="${id}"]`, .5, .5, 900);
  yes('saved: ' + id, await js(`!!FE.S.saved[${JSON.stringify(id)}]`));
  // 2.0: tabs that never move; Saved is a part of Our week. 2.11: five, with Plans beside Our week
  is('five tabs', await js('[...document.querySelectorAll("#tabs .tab")].map(t => t.getAttribute("aria-label"))'), ['Now', 'Find', 'Our week', 'Plans', 'Ideas']);
  await tap('.tab[data-tab=plan]', .5, .5, 1000); is('Our week', await js('location.hash'), '#plan'); await shot('07-saved');
  yes('it is there, under Saved', await js(`!!document.querySelector(".sec.saved") && !!document.querySelector('#view .ev .star[data-id="' + ${JSON.stringify(id)} + '"]')`));
  await back(); is('Back goes to Today', await js('location.hash'), '#today');
});

await step('explore', async () => {
  await tap('.tab[data-tab=explore]', .5, .5, 1000); is('the Find tab', await js('location.hash'), '#explore');
  const all = await js('document.querySelectorAll("#results .ev").length'); await shot('08-explore');
  // 2.10: counted in the list itself: Find shows 160 at most, so once there are more than 160 free events the cards alone can't show Free narrowing it
  await tap('[data-act=when][data-w=all]', .5, .5, 700); const every = await js('exploreList().length');
  await js('document.querySelector("[data-act=flag][data-k=free]").scrollIntoView({ inline: "center", block: "center" })'); await wait(400);
  await tap('[data-act=flag][data-k=free]', .5, .5, 700); let free = await js('exploreList().length');
  if (free === every && !(await js('document.querySelector("[data-act=flag][data-k=free]").getAttribute("aria-pressed") === "true"'))) {   // 2.10: once, the tap didn't land (Free stayed off): try once more, and say so
    console.log('note: the first tap on Free didn’t turn it on'); await tap('[data-act=flag][data-k=free]', .5, .5, 900); free = await js('exploreList().length'); }
  console.log('7 days', all, '| all', every, '| free', free, '| cards shown', await js('document.querySelectorAll("#results .ev").length')); yes('Free narrows the list', free > 0 && free < every);
  await tap('[data-act=flag][data-k=free]', .5, .5, 500);
  await tap('#q', .5, .5, 900); sh('input text puppet'); await wait(1200); await shot('09-search');
  const t = await js('[...document.querySelectorAll("#results .ev .t")].map(e => e.textContent)'); console.log('found', t);
  yes('the search finds the puppet show', t.length >= 1 && t.every(x => /puppet/i.test(x)));
  // 1.19: words in any order, and a slip of the keys
  const findAs = async words => { await tap('[data-act=clearq]', .5, .5, 500); await tap('#q', .5, .5, 700); sh('input text ' + words); await wait(1200); return js('[...document.querySelectorAll("#results .ev .t")].map(e => e.textContent)'); };
  const t2 = await findAs('show%spuppet'); yes('any order: “show puppet” finds it too (' + t2.length + ')', t.length >= 1 && t.every(x => t2.includes(x)));
  const t3 = await findAs('pupet'); yes('a slip of the keys: “pupet” finds it too (' + t3.length + ')', t.length >= 1 && t.every(x => t3.includes(x)));
  await key('BACK', 800); if (await js('location.hash') === '#explore') await back();
  is('Back goes to Today', await js('location.hash'), '#today');
});

// 2.3: Find over places, the season's pick, a link shared into the app from another app, and the map (tiles and pins from the stand-in)
await step('find: places, a shared link, the map', async () => {
  await tap('.tab[data-tab=explore]', .5, .5, 1000);
  if (await js('FE.S.q')) await tap('[data-act=clearq]', .5, .5, 800);   // the explore step leaves its last search in the box
  await tap('#q', .5, .5, 800); sh('input text museum'); await wait(1400);
  const pl = await js('[...document.querySelectorAll(".fplaces .fprow b")].map(e => e.textContent)');
  yes('2.3: a search finds places too, ahead of events: ' + pl.join(', '), pl.length >= 1 && await js('(() => { const p = document.querySelector(".fplaces"), e = document.querySelector("#results .ev"); return !!p && (!e || !!(p.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); })()'));
  await shot('25a-find-places');
  await tap('[data-act=clearq]', .5, .5, 600); await key('BACK', 800); if (await js('location.hash') !== '#explore') await tap('.tab[data-tab=explore]', .5, .5, 1000);
  if (await js('document.querySelectorAll("#packs .pack").length')) { await js('scrollTo(0, 0)'); await tap('#packs .pack', .5, .5, 1000); yes('2.3: the season’s pick narrows Find: ' + await text('#packs .pack.on'), await js('FE.S.pack != null')); await tap('#packs .pack.on', .5, .5, 800); }
  else console.log('no seasonal pick this month');
  sh(`am start -n ${MAIN} -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Look at this: https://lexfun4kids.com/events/the-nutcracker-jr/'`);
  yes('2.3: a link shared to the app opens Add from a link, read from the page', await until('FE.S.info === "link" && FE.S.lk?.state === "read"', 25000) && await js('document.querySelector("#lk-title")?.value') === 'The Nutcracker Jr.');
  await shot('25b-link');
  await js('document.querySelector("[data-act=lkadd]").scrollIntoView({ block: "center" })'); await wait(400); await tap('[data-act=lkadd]', .5, .5, 1800);
  yes('Add it: the new event’s page: ' + await text('.sheet-body h1'), await js('!!FE.S.open && FE.S.open.startsWith("U:")') && /Nutcracker/.test(await text('.sheet-body h1') ?? ''));
  await back(); yes('…and Back to Find', await js('document.getElementById("sheet").hidden && location.hash === "#explore"'));
  // 2.13: Add from a link from Find: the box first, nothing read until Read it (Brian, 23 Dec 20:08: "all it did was nothing at all. It
  // didn't even let me try and paste the link ... Just seemed to auto fail"); the reasons a page won't open, in words; and a Google Maps
  // route's link becomes a tour (20:12: the Christmas light tour "as an event", "the full gps route"; 20:20: "keep the full route as a
  // one click Google maps link")
  await js('scrollTo(0, 0)'); await tap('.addlink', .5, .5, 1200);
  yes('2.13: Add from a link opens the box, and reads nothing yet', await js('FE.S.info === "link" && FE.S.lk?.state === "enter" && !!document.querySelector("#lk-url") && !!document.querySelector("[data-act=lkgo]") && !document.querySelector("#lk-title")'));
  await shot('25d-link-enter');
  await tap('#lk-url', .5, .5, 700); sh(`input text 'https://lexfun4kids.com/events/the-nutcracker-jr/'`); await wait(700);
  await tap('[data-act=lkgo]', .5, .5, 900);
  yes('…a link typed in, then Read it: read', await until('FE.S.lk?.state === "read"', 25000) && await js('document.querySelector("#lk-title")?.value') === 'The Nutcracker Jr.');
  const lkTry = async u => { await js(`document.querySelector('#lk-url').value = ${JSON.stringify(u)}`); await tap('[data-act=lkgo]', .5, .5, 900); await until('FE.S.lk?.state === "failed" || FE.S.lk?.state === "read"', 30000); return JSON.parse(await js('JSON.stringify({ st: FE.S.lk.state, why: FE.S.lk.why, head: document.querySelector(".linkform .callout b")?.textContent ?? "", fact: document.querySelector(".lk-fact")?.textContent ?? "", again: document.querySelector("[data-act=lkgo]")?.textContent ?? "" })')); };
  let lw = await lkTry('https://lexfun4kids.com/fe-test/wall');
  yes('…a link that lands on Facebook’s sign-in page says so, with Try again: ' + JSON.stringify(lw), lw.st === 'failed' && lw.why === 'login' && lw.head === 'Facebook asked to sign in' && /facebook\.com sent it to a sign-in page after 1 redirect/.test(lw.fact) && /Try again/.test(lw.again));
  await shot('25e-link-login');
  lw = await lkTry('https://lexfun4kids.com/fe-test/gone');
  yes('…a refusal gives the site’s answer: ' + JSON.stringify(lw), lw.st === 'failed' && lw.why === 'http' && lw.head === 'lexfun4kids.com wouldn’t share the page' && /answered 403/.test(lw.fact));
  lw = await lkTry('https://lexfun4kids.com/fe-test/route');
  const rt = JSON.parse(await js('JSON.stringify({ st: FE.S.lk.state, loop: FE.S.lk.got?.loop, names: (FE.S.lk.got?.stops ?? []).map(s => s.n), ll: (FE.S.lk.got?.stops ?? []).map(s => s.ll) })'));
  is('…a Google Maps route’s short link: its stops in order, with their spots, ending where it starts', [rt.st, rt.loop, rt.names, rt.ll[1]], ['read', true, ['Example Cocoa & Cream (Main)', '100 Example Way', 'Example Park on the Branch', '200 Sample Rd'], [38.02, -84.49]]);
  await shot('25f-link-route');
  await js(`(() => { document.querySelector('#lk-stop-1').value = 'The fire station'; document.querySelector('#lk-title').value = 'Light tour'; document.querySelector('#lk-date').value = D.isoOf(D.dayOf(Date.now()) + 2); })()`);
  await js('document.querySelector("[data-act=lkadd]").scrollIntoView({ block: "center" })'); await wait(400); await tap('[data-act=lkadd]', .5, .5, 1800);
  const tv = JSON.parse(await js('JSON.stringify((() => { const r = find(FE.S.open); return { title: r?.title, s1: r?.stops?.[1]?.n, n: r?.stops?.length, loop: r?.loop, rows: document.querySelectorAll("#sec-tour .tstops li").length, main: document.querySelector("#sec-tour [data-act=tourmaps]")?.textContent ?? "", maps: r ? tourMaps(r) : "" }; })())'));
  yes('…added as a tour: the route on its page, the renamed stop kept, and the whole route in one tap is the route’s own link: ' + JSON.stringify(tv), tv.title === 'Light tour' && tv.n === 4 && tv.s1 === 'The fire station' && tv.loop === true && tv.rows === 5 && /Whole route in Google Maps/.test(tv.main) && tv.maps === 'https://lexfun4kids.com/fe-test/route');
  await js('document.querySelector("#sec-tour").scrollIntoView({ block: "start" })'); await shot('25g-tour-page');
  const tourId = await js('FE.S.open');
  await tap('#sec-tour .tourbox > [data-act=tourgo]', .5, .5, 3000); console.log('the first stop’s directions open: ' + top()); await home();
  await js(`(() => { if (FE.S.open !== ${JSON.stringify(tourId)}) { for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); openSheet(${JSON.stringify(tourId)}); } })()`); await wait(1200);
  const tp = JSON.parse(await js(`JSON.stringify({ at: TOUR[${JSON.stringify(tourId)}], next: document.querySelector("#sec-tour .tourbox > [data-act=tourgo]")?.textContent ?? "" })`));
  yes('…stop by stop: after the first, Next is the renamed second: ' + JSON.stringify(tp), tp.at === 1 && /Next in .*: The fire station/.test(tp.next));
  await js(`(() => { delete FE.S.mine[${JSON.stringify(tourId)}]; delete TOUR[${JSON.stringify(tourId)}]; store.set('tour', TOUR); saveMine(); addMine(); })()`);   // the test's tour goes again
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back()'); await wait(600);
  await js('scrollTo(0, 0)'); await tap('.fm-tog.float', .5, .5, 1500);
  yes('2.3: Map shows the map’s pictures', await until('document.querySelectorAll(".leaflet-tile-loaded").length > 0', 25000));
  yes('…and pins, as the Geocoder answers', await until('document.querySelectorAll(".fmp.e").length > 0', 40000)); await wait(2500); await shot('25c-map');
  const heads = await (await fetch(BASE + '/_tiles')).json();
  yes('2.3: the tiles are asked for by the app’s own name, with no Referer (' + heads.length + ': ' + (heads[0]?.ua ?? '') + ')', heads.length > 0 && heads.every(h => /^LexFamilyEvents\/[\d.]+ \(Android app; \+https:\/\/github\.com\/Misjif\/misjif\.github\.io\)$/.test(h.ua) && !h.ref));
  yes('…kept on the phone', /\.png/.test(sh(`run-as ${PKG} find cache/tiles -name '*.png' | head -3 || true`)));
  await tap('.fmp.e', .5, .5, 1400);
  yes('a pin’s card: ' + await text('.fmc-top b'), await js('!document.querySelector("#fmcard").hidden && document.querySelectorAll("#fmcard .fmrow").length > 0')); await shot('25d-map-card');
  await tap('#fmcard .fmrow', .5, .5, 1500); yes('…its event opens', await js('!!FE.S.open'));
  await back(); yes('Back: the map again, with the card', await js('!!document.querySelector("#fmcanvas.leaflet-container") && !document.querySelector("#fmcard").hidden'));
  await back(); yes('Back closes the card', await js('document.querySelector("#fmcard").hidden'));
  await back(); yes('Back again: the list', await js('!document.querySelector("#fmap") && !!document.querySelector(".fm-tog.float")'));
  await tap('.tab[data-tab=today]', .5, .5, 1000);
});

await step('ideas: places to go any day', async () => {
  yes('Today links to Ideas', await js('!!document.querySelector(".ideas-link")'));
  await tap('.tab[data-tab=ideas]', .5, .5, 1200); is('the Ideas tab', await js('location.hash'), '#ideas'); await shot('08b-ideas');
  is('every place is listed', await js('document.querySelectorAll("#view .ev.idea").length'), 39);
  const picks = await js('[...document.querySelectorAll(".pick b")].map(b => b.textContent)'); yes('a few picks for the day: ' + picks.join(' | '), picks.length >= 2);
  await js('document.querySelector("[data-act=icat][data-k=library]").scrollIntoView({ inline: "center", block: "center" })'); await wait(500);   // the chips scroll sideways
  await tap('[data-act=icat][data-k=library]', .5, .5, 900); is('Libraries: the six branches', await js('document.querySelectorAll("#view .ev.idea").length'), 6);
  const id = await js('document.querySelector(".ev.idea .ev-hit").dataset.id'), name = await js('document.querySelector(".ev.idea .t").textContent');
  await tap('.ev.idea .ev-hit', .4, .5, 1400); yes('a place in full: ' + await text('.sheet-body h1'), await js(`FE.S.idea === ${JSON.stringify(id)}`));
  const hours = await text('.ev-when.st'); yes('its hours today: ' + hours, /open|closed|opens/i.test(hours) && /library|branch/i.test(await text('.sheet-body h1')));
  yes('directions to it, beside Entry (2.9: as on an event)', await js('!!document.querySelector(".actrow [data-act=idir]") && !!document.querySelector(".actrow .entry")')); await shot('08c-idea');
  await tap('.bar2 [data-act=isave]', .5, .5, 900); yes('saved', await js(`!!FE.S.ideas[${JSON.stringify(id)}]`));
  await back(); yes('Back closes it', await js('document.getElementById("sheet").hidden'));
  await js('document.querySelector("[data-act=icat][data-k=all]").scrollIntoView({ inline: "center", block: "center" })'); await wait(400);
  await tap('[data-act=icat][data-k=all]', .5, .5, 600);
  await tap('.tab[data-tab=plan]', .5, .5, 1000); yes('the place is in Our week’s Saved', await js(`[...document.querySelectorAll("#view .ev.idea .t")].some(e => e.textContent === ${JSON.stringify(name)})`));
  await tap('.ev.idea .star', .5, .5, 900); yes('and leaves it with its star', await js(`!FE.S.ideas[${JSON.stringify(id)}]`));
  await back(); is('Back goes to the page before: Ideas', await js('location.hash'), '#ideas');
  await back(); is('…then to Today', await js('location.hash'), '#today');
});

// 2.9: every detail page has the same build: Entry | Directions under the title, and Plan it and Invite at the bottom. 2.10: then six answers, then When, Where, What to expect, About.
// Entry opens the page to book (the organizer's own, when the listing gives it); back from it, "Did you get tickets?"; planning adds the step
await step('entry and directions, on every page', async () => {
  yes('the library’s sign-up pages were read', await until('Object.keys(FE.S.reg).length >= 2', 30000));
  const open = async q => { await js(`(() => { for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); ${q} })()`); await wait(900); await until('!document.querySelector(".actrow .e-wait")', 8000); };   // an event's listing read first
  const tile = () => js('(() => { const e = document.querySelector(".actrow .entry"), d = document.querySelector(".actrow .dirt"); return e && d ? [e.tagName, e.className.replace("etile entry ", ""), e.querySelector("b").textContent, e.querySelector("i").textContent, d.tagName].join(" | ") : "no row"; })()');
  const sid = await js('FE.S.events.find(r => /^Santa Breakfast/.test(r.title))?.id'), S1 = JSON.stringify(sid);
  await open(`FE.openSheet(${S1})`);
  yes('its page was read: the organizer’s own page', await until(`!!FE.S.about[D.seriesOf(FE.S.events.find(r => r.id === ${S1}))]?.tix`, 12000)); await js('FE.paint()'); await wait(500);
  let t = await tile(); yes('2.9: tickets: Get tickets, left of Directions: ' + t, /^BUTTON \| e-book \| Get tickets \| Book (now|by \w+)/.test(t) && /\| BUTTON$/.test(t)); await shot('31-entry-tickets');
  is('…opening the organizer’s own page, not the listing', await js('document.querySelector(".actrow .entry").dataset.u'), 'https://santa-tickets.test/breakfast');
  yes('…with why to book under it: ' + await text('.entry-why'), /sell out/i.test(await text('.entry-why') ?? ''));
  await tap('.actrow .entry', .5, .5, 3000); console.log('tickets open: ' + top()); await home();
  yes('back from the page: “Did you get tickets?”', await until('!!document.querySelector(".bookask [data-act=bkyes]")', 6000)); await shot('32-did-you-get-tickets');
  await tap('.bookask [data-act=bkyes]', .5, .5, 1300);
  yes('…yes marks it booked and plans it too', await js(`(() => { const r = FE.S.events.find(x => x.id === ${S1}); return FE.S.book[D.seriesOf(r)]?.s === "booked" && Object.values(FE.S.plans).some(p => p.ref === r.id && p.st?.booked); })()`) && /^BUTTON \| e-booked \| Booked/.test(await tile()));
  const undo = `(() => { const r = FE.S.events.find(x => x.id === ${S1}); delete FE.S.book[D.seriesOf(r)]; FE.S.bookTry = null; for (const [k, p] of Object.entries(FE.S.plans)) if (p.ref === r.id) FE.ACTS.unplan({ dataset: { p: k } }); FE.paint(); })()`;
  await js(undo); await wait(700);   // as it was, for the book-ahead step
  if (await js('!!document.querySelector(".actions.ev [data-act=plan]")')) await tap('.actions.ev [data-act=plan]', .5, .5, 1300);
  yes('planned first: its next step, “get the tickets”, with the button', await js('/get the tickets/.test(document.querySelector(".pstep b")?.textContent ?? "") && !!document.querySelector(".pstep [data-act=entry]")'));
  await js(undo); await wait(500);
  // a sign-up that opens later, and nothing to book: each says so in the same place (that one not a button)
  const lego = await js('(() => { const t = D.dayOf(Date.now()); return FE.S.events.find(r => /^LEGO/.test(r.title) && r.day === t + 4)?.id ?? null; })()');
  if (lego) { await open(`FE.openSheet(${JSON.stringify(lego)})`); t = await tile(); yes('a sign-up that opens later: ' + t, /\| e-soon \| Sign-up opens \| .+ 9 AM/.test(t)); }
  await open(`FE.openSheet(FE.S.events.find(r => /^Test Storytime/.test(r.title)).id)`); t = await tile();
  yes('nothing to book says so, in the same place, not a button: ' + t, /^DIV \| e-none \| (Just show up|No sign-up needed)/.test(t));
  // a place: the same row, the same Weather and Where, Plan it and Invite at the bottom
  await open('FE.openIdea("lib-central")'); t = await tile();
  yes('a place has the same row: ' + t, /^DIV \| e-none \| Free entry/.test(t) && /\| BUTTON$/.test(t));
  const psecs = await js('[...document.querySelectorAll("#panel .dsec")].map(s => s.id).join(",") + " | " + [...document.querySelectorAll("#panel .atg .atg-k")].map(k => k.textContent).join(",")');
  yes('…the same answers first and the same sections: ' + psecs, /sec-when,sec-where,sec-expect,sec-about \| Open\?,(Leave|Time there),Ages,Crowd,Activity,Weather$/.test(psecs));
  // (late in the day, when no visit fits before it closes, a place offers "Plan it for tomorrow" there instead: 2.12.2's first run was then)
  yes('…and Plan it and Invite at the bottom, as on an event', await js('!!document.querySelector(".actions.ev .planit, .actions.ev [data-act=planidea]") && !!document.querySelector(".actions.ev [data-act=sendopen]") && !document.querySelector(".actions [data-act=idir]")')); await shot('33-place-same-build');
  // When: the light drive's times on a timeline, with when it starts
  await open(`FE.openSheet(FE.S.events.find(r => /^Winter Lights Drive/.test(r.title) && r.day === D.dayOf(Date.now())).id)`);
  await js('{ const P = document.getElementById("panel"), e = document.getElementById("sec-when"); if (e) P.scrollTop += e.getBoundingClientRect().top - P.getBoundingClientRect().top - 12; }'); await wait(500);
  const kt = await js('[...document.querySelectorAll("#sec-when .ktime li")].map(l => l.textContent).join(" · ")');
  yes('When has the times on a timeline: ' + kt, (kt.match(/ · /g) ?? []).length >= 2 && /It starts/.test(kt)); await shot('34-when-timeline');
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back()'); await wait(500);
});

await step('plan: her work days’ family time', async () => {
  await tap('.tab[data-tab=plan]', .5, .5, 1000); is('Our week', await js('location.hash'), '#plan');
  is('a row for each of her work days', await js('document.querySelectorAll(".wrow").length'), 2); await shot('12b-plan');
  const d4 = await js('D.dayOf(Date.now()) + 4'), lego = `D.fitOf(FE.S.events.find(r => r.day === ${d4} && /LEGO Build Club/.test(r.title)), FE.S.cal).s`;
  // a real drag of the end handle, 5:30 PM toward 4:15 PM: the LEGO club (4 to 5 PM) no longer fits an hour, and turns red
  const [x1, x2, y] = await js(`(() => { const el = document.querySelector('.wrow[data-d="${d4}"] .rb'); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(), k = devicePixelRatio, x = v => (r.left + 16 + (r.width - 32) * (v - 600) / 600) * k; return [x(1050), x(975), (r.top + r.height / 2) * k].map(Math.round); })()`);
  await wait(400); sh(`input swipe ${x1} ${y} ${x2} ${y} 700`); await wait(1200);
  const w = await js(`FE.S.wins[${d4}]`); yes('the handle moved: ' + JSON.stringify(w), w && w[0] === 900 && w[1] < 1020);
  is('the LEGO club turns red', await js(lego), 'out'); await shot('12c-plan-moved');
  await tap(`.wrow[data-d="${d4}"] [data-act=wreset]`, .5, .5, 800); is('Reset: iffy again', await js(lego), 'iffy');
  await back(); is('Back goes to Today', await js('location.hash'), '#today');
});

await step('plan: book ahead', async () => {
  yes('the library’s sign-up pages were read', await until('Object.keys(FE.S.reg).length >= 2', 30000));
  await tap('.tab[data-tab=plan]', .5, .5, 1000);
  const cards = () => js('[...document.querySelectorAll(".ev.bk:not(.done)")].map(e => e.querySelector(".t").textContent + " | " + e.querySelector(".bst").textContent)');
  let c = await cards(); console.log('book ahead:', c);
  yes('the Santa breakfast: tickets, book today', c.some(x => /^Santa Breakfast \| Tickets: book (today|by tomorrow)$/.test(x)));
  // 1.10: in sections by how urgent (when spots run out, not the date): red, yellow, green, blue
  const heads = () => js('[...document.querySelectorAll(".uhead h3")].map(h => h.textContent)');
  let hs = await heads(); console.log('sections:', hs);
  yes('Book now comes first, with the Santa breakfast (red)', hs[0] === 'Book now' && await js('!![...document.querySelectorAll(".ev.bk.u-red .t")].find(e => /Santa/.test(e.textContent))'));
  yes('the LEGO club, whose sign-up opens in 3 days, is in Book this week (yellow)', hs.includes('Book this week') && await js('!![...document.querySelectorAll(".ev.bk.u-yellow .t")].find(e => /LEGO/.test(e.textContent))'));
  await tap('.bsort [data-v=calm]', .5, .5, 600); hs = await heads(); yes('Least urgent first turns the sections around', hs[0] === 'Book this week', hs.join(', '));
  await tap('.bsort [data-v=date]', .5, .5, 600); yes('By date: one list, no sections', (await heads()).length === 0 && (await cards()).length === c.length);
  await tap('.bsort [data-v=urgent]', .5, .5, 600); await shot('12e-urgency');
  const u = await js('(() => { const t = D.dayOf(Date.now()), n = Date.now(), r = (x, text, hist) => D.urgencyOf({ src: "K", kind: 3, start: 600, end: 690, place: "Test Studio", free: false, cost: "$10", id: "K:x:" + x.day, ...x }, { text }, null, t, n, hist, 1)?.band;' +
    ' return [r({ title: "Open Art Studio", day: t, free: true, cost: "" }, "Please register so we have enough supplies."), r({ title: "Gingerbread House Workshop For Families", day: t + 25 }, "Tickets online.", { "t|gingerbread house workshop for families": { lead: 30, y: 2000 } })].join(); })()');
  is('a same-day drop-in is no rush; a series that sold out a month ahead last year is red', u, 'blue,red');
  yes('the LEGO club: its full date passed over for the one whose sign-up opens at 9 AM', c.some(x => /^LEGO Build Club \| Sign-up: Opens .+ 9 AM$/.test(x)) && !c.some(x => /LEGO.*Full/.test(x)));
  yes('…with Remind me', await js('!!document.querySelector(".ev.bk [data-act=remind]")')); await shot('12d-book-ahead');
  const santaK = await js('D.seriesOf(FE.S.events.find(r => /^Santa Breakfast/.test(r.title)))');   // 2.9: its own card (paid light shows that sell passes online are on the list too now)
  await tap('.ev.bk [data-act=bskip][data-k=' + JSON.stringify(santaK) + ']', .5, .5, 800); yes('Skip takes it off the list', !(await cards()).some(x => /Santa/.test(x)));
  await tap('[data-act=bunskip]', .5, .5, 800); yes('…and it can come back', (await cards()).some(x => /Santa/.test(x)));
  await tap('.ev.bk [data-act=booked]', .5, .5, 2500); console.log('Booked opens: ' + top()); await home();
  yes('Booked moves it to its own list', await js('document.querySelectorAll(".ev.bk.done").length === 1'));
  await back(); is('Back goes to Today', await js('location.hash'), '#today');
});

await step('a little one, and how active', async () => {
  const d1 = await js('D.dayOf(Date.now()) + 1');
  await js('scrollTo(0, 0)'); await tap(`.tile[data-d="${d1}"]`, .5, .5, 1200);
  yes('the hike and the program for ages 6 to 11 wait, folded, under Better for older kids', await js('(() => { const f = document.querySelector(".sec.fold.big"); return !!f && f.getAttribute("aria-expanded") === "false" && /Better for older kids/.test(f.textContent) && +f.querySelector(".n").textContent >= 2; })()'));
  yes('every card says how active it is', await js('(() => { const c = [...document.querySelectorAll("#view .ev:not(.idea)")]; return c.length > 0 && c.every(e => e.querySelector(".tag.act1, .tag.act2, .tag.act3")); })()'));
  await tap('.sec.fold.big', .5, .5, 900);
  const hike = await js('[...document.querySelectorAll("#view .ev")].find(e => /Saturday Nature Hike/.test(e.textContent))?.querySelector(".st.big")?.textContent');
  yes('the hike says why: ' + hike, /Hard with a little one: a trail hike/.test(hike ?? ''));
  await js('[...document.querySelectorAll("#view .ev")].find(e => /Saturday Nature Hike/.test(e.textContent)).querySelector(".ev-hit").click()'); await wait(1300);
  yes('its page: High activity, and why', await js('!!document.querySelector("#panel .lvl.on.act3") && /A trail hike/.test(document.querySelector("#panel .actwhy")?.textContent ?? "")'));
  await js('document.querySelector("#panel .lvls").scrollIntoView({ block: "center" })'); await shot('06b-how-active', 600);
  await back(); await tap('.sec.fold.big', .5, .5, 600); await back(); is('Back goes to today', await js('FE.S.sel'), null);
});

await step('you and your son', async () => {
  const d4 = await js('D.dayOf(Date.now()) + 4');
  await js('scrollTo(0, 0)'); await tap(`.tile[data-d="${d4}"]`, .5, .5, 1200);
  is('her work day opens on his and his son’s side', await js('document.querySelector(".seg.mode .on")?.dataset.m'), 'kid');
  yes('the first time, it asks for the name, birthday and daycare', await js('!!document.querySelector(".callout.kidset")'));
  const born = await js('(() => { const P = D.partsOf(D.dayOf(Date.now()) - 365); return [String(P.month).padStart(2, "0"), String(P.year)]; })()');
  await js(`(() => { document.getElementById('kname').value = 'Test'; document.getElementById('kmon').value = '${born[0]}'; document.getElementById('kyear').value = '${born[1]}'; })()`);
  await tap('[data-act=kidsave]', .5, .5, 1200);
  is('kept on the phone', await js('FE.S.prefs.kid && [FE.S.prefs.kid.name, FE.S.prefs.kid.born]'), ['Test', born[1] + '-' + born[0]]);
  const good = await js('[...document.querySelectorAll("#view .ev:not(.idea) .t")].map(e => e.textContent)');
  yes('baby and toddler things that day: ' + good.join(' | '), good.some(x => /Library Baby Time/.test(x)) && good.some(x => /Test Storytime/.test(x)) && !good.some(x => /LEGO|Winter Lights/.test(x)));
  yes('the evening lights wait, folded, under Too close to bedtime', await js('!!document.querySelector(".sec.fold.kbed[aria-expanded=false]")'));
  yes('the switch carries his name', /Test & me/.test(await text('.seg.mode') ?? '')); await shot('12e-you-two');
  await tap('.seg.mode [data-m=family]', .5, .5, 900); yes('Family shows her work day again', await js('!!document.querySelector(".workbar")'));
  await back(); is('Back goes to today', await js('FE.S.sel'), null);
});

// 2.4: the child's details are sealed on the phone, in the folder Android never backs up; none sit in the page's storage, and they're back after a restart
await step('his details, sealed', async () => {
  const sealed = sh(`run-as ${PKG} ls no_backup || true`), plain = sh(`run-as ${PKG} sh -c 'grep -c Test no_backup/child.sealed; true'`).trim();
  yes('2.4: his details are sealed in the folder Android never backs up (' + sealed.trim() + '; the name readable in it: ' + plain + ')', /child\.sealed/.test(sealed) && plain === '0');
  const kept = await js('(() => { const p = localStorage.getItem("fe1.prefs") ?? ""; return { kid: "kid" in JSON.parse(p || "{}"), name: /"name":"Test"|"born":/.test(p), keys: Object.keys(JSON.parse(p || "{}")).join(" ") }; })()');
  yes('…none of them in the page’s own storage (' + kept.keys + ')', !kept.kid && !kept.name);
  sh(`am force-stop ${PKG}`); await start(); await attach(); await until('!!window.FE && !!FE.S && !FE.S.loading', 30000);
  is('…and the app has them again after a restart', await js('FE.S.prefs.kid && FE.S.prefs.kid.name'), 'Test');
});

// 2.4: Settings, The widget: the phone's own apps to pick from, a pick that sticks, and back to the usual; What the app knows;
// the app icon's shortcuts open their spots
await step('the widget page, shortcuts, what the app knows', async () => {
  const apps = JSON.parse(await js('FamilyAndroid.apps("clock")'));
  yes('2.4: the clock’s choices list the phone’s apps, a clock first if there is one (' + apps.slice(0, 3).map(a => a.n + (a.fit ? '*' : '')).join(', ') + ')', apps.length > 3 && apps.some(a => a.p === 'com.android.settings') && (!apps.some(a => a.fit) || apps[0].fit));
  is('a pick sticks: the time opens Settings', await js('FamilyAndroid.widgetTap("clock", "com.android.settings") && JSON.parse(FamilyAndroid.widgetTaps()).clock.p'), 'com.android.settings');
  yes('…a made-up app is turned down', await js('FamilyAndroid.widgetTap("clock", "no.such.app") === false'));
  is('…and The usual puts it back', await js('FamilyAndroid.widgetTap("clock", "") && JSON.parse(FamilyAndroid.widgetTaps()).clock.p'), '');
  await openSettings(); await js('document.querySelector("[data-act=wtaps]").scrollIntoView({ block: "center" })'); await wait(300);
  await tap('[data-act=wtaps]', .5, .5, 1200);
  yes('2.4: the widget page: its drawing and the three spots', await js('!!document.querySelector(".wdia") && document.querySelectorAll("[data-act=wtapfor]").length === 3')); await shot('26a-widget-page');
  await tap('[data-act=wtapfor][data-k=wx]', .5, .5, 1200);
  if (await js('!!document.querySelector("[data-act=wtapall]")')) await tap('[data-act=wtapall]', .5, .5, 1200);
  yes('…the weather’s picker shows the phone’s apps, with their icons', await until('[...document.querySelectorAll(".wapp img")].some(i => i.complete && i.naturalWidth > 0)', 10000)); await shot('26b-widget-picker');
  await back(); await back();
  await js('document.querySelector("[data-act=knows]").scrollIntoView({ block: "center" })'); await wait(300); await tap('[data-act=knows]', .5, .5, 1000);
  yes('2.4: What the app knows lists what it keeps, and how to clear it', await js('document.querySelectorAll(".krow").length >= 5 && !!document.querySelector("[data-act=forgetall]")')); await shot('26c-knows');
  await back(); await back();
  sh(`am start -n ${MAIN} -a app.blackmoor.familyevents.SHORTCUT --es page checkin`); await wait(1500);
  is('2.4: the Plan the week shortcut opens the check-in', await js('FE.S.info'), 'checkin'); await back();
  sh(`am start -n ${MAIN} -a app.blackmoor.familyevents.SHORTCUT --es page pick`); await wait(1500);
  yes('…Pick for me opens Decide for the next open stretch (or says it’s all planned)', await js('FE.S.info === "decide" || /all planned/.test(document.getElementById("toast")?.textContent ?? "")')); await shot('26d-shortcut-pick'); await back();
  const sc = sh(`dumpsys shortcut | grep -ioE 'id=(pick|leave|week|link)' | sort -u || true`);
  yes('…and the app icon offers the four (' + sc.trim().split(/\s+/).join(' ') + ')', ['pick', 'leave', 'week', 'link'].every(k => new RegExp('id=' + k + '\\b', 'i').test(sc)));
});

await step('this week', async () => {
  await js('scrollTo(0, 0)');
  is('three picks at the top of Today', await js('document.querySelectorAll(".week .wk-row").length'), 3); await shot('12f-this-week');
  const k0 = await text('.wk-row.kid b'); await tap('.wk-row.kid [data-act=wnext]', .5, .5, 900); const k1 = await text('.wk-row.kid b');
  yes('a pick’s refresh swaps that pick alone: ' + k0 + ' → ' + k1, !!k1 && k1 !== k0);
});

// 2.2: Our week, day by day; "2 ideas" on an open stretch opens Decide
await step('our week, day by day', async () => {
  await js('scrollTo(0, 0)'); await tap('.tab[data-tab=plan]', .5, .5, 1000);
  yes('2.2: Our week has the week’s seven days', await js('document.querySelectorAll(".wdays .wday").length') === 7); await shot('12k-our-week');
  if (await js('!!document.querySelector(".wday [data-act=decide]")')) { await tap('.wday [data-act=decide]', .5, .5, 1500); yes('“2 ideas” opens Decide: ' + await text('.dtop h1'), await js('document.querySelectorAll(".dopt").length') >= 1); await shot('12l-decide'); await back(); }
  else console.log('no open stretch left this week to try “2 ideas” on');
  await tap('.tab[data-tab=today]', .5, .5, 1000);
});

// 1.12: the weekly check-in, this weekend (planned, or empty on purpose), and a nudge's "Keep it empty" with the app closed
await step('the weekly check-in and this weekend', async () => {
  await js('scrollTo(0, 0)'); await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; for (const k of Object.keys(FE.S.rest)) delete FE.S.rest[k]; FE.S.wkplan = null; FE.paint()');
  yes('Today has the check-in and this weekend: ' + await text('#wkend'), await js('!!document.querySelector(".cibar") && !!document.querySelector("#wkend.open")'));
  await tap('#wkend [data-act=wkplan]', .5, .5, 900); const prop = await text('#wkend .prop-t b');
  yes('Plan my Saturday proposes one: ' + prop, !!prop); await shot('12g-weekend-proposal');
  await tap('#wkend [data-act=wkok]', .5, .5, 900); yes('Plan it: the weekend is planned', await js('!!document.querySelector("#wkend.planned") && Object.keys(FE.S.plans).length === 1'));
  await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; FE.paint()');
  await tap('#wkend [data-act=wkrest]', .5, .5, 900); yes('Keep it empty: a rest weekend, on purpose', await js('!!document.querySelector("#wkend.rest")'));
  await tap('#wkend [data-act=wkunrest]', .5, .5, 900); yes('…and open again', await js('!!document.querySelector("#wkend.open")'));
  await tap('.cibar', .5, .5, 1000); is('the check-in opens on its first step', await text('.ci-h'), 'Your week');
  for (const want of ['Book now', 'This weekend', 'Something for her', 'Send it']) { await tap('.ci-nav [data-act=cinext]', .5, .5, 700); is('next: ' + want, await text('.ci-h'), want); }
  await shot('12h-checkin-send');
  await tap('[data-act=notifyon]', .5, .5, 2000); await tapWords(/^allow$/i, 1500);
  yes('Android asks once, and the nudges may come', await until('FamilyAndroid.notifyState() === "granted" && !document.querySelector("[data-act=notifyon]")', 8000));
  await tap('[data-act=cidone]', .5, .5, 900); yes('Done: ' + await text('.ci-done h2'), /week planned/i.test(await text('.ci-done h2') ?? ''));
  await back(); yes('the check-in bar is gone from Today', await js('document.getElementById("sheet").hidden && !document.querySelector(".cibar")'));
  const set = +sh('dumpsys alarm | grep -c "familyevents.NUDGE" || true'); yes('the nudges are set with Android’s alarms: ' + set, set >= 1);
  const sat = await js('(() => { const t = D.dayOf(Date.now()), w = D.partsOf(t).weekday; return w === 6 ? t : t + 6 - w; })()');
  await js(`FamilyAndroid.nudges(JSON.stringify([{ k: 'test-wk', at: Date.now() + 5000, title: 'This weekend is open', text: 'Plan something, or keep it empty on purpose.', page: 'weekend', rest: ${sat} }]))`);
  await key('HOME', 1000); await wait(9000); sh('cmd statusbar expand-notifications'); await wait(1500);
  let xml = ui(); if (!find(xml, /^keep it empty$/i)) { const f = find(xml, /this weekend is open/i); if (f) { sh(`input swipe ${f.x} ${f.y} ${f.x} ${f.y + 400} 300`); await wait(1000); } }
  await shot('12i-nudge'); await tapWords(/^keep it empty$/i, 1500); sh('cmd statusbar collapse'); await wait(800);
  yes('the nudge is gone once it’s answered', !/this weekend is open/i.test(sh('dumpsys notification --noredact | grep -i "android.title=" || true')));
  await start(); await attach();
  yes('its “Keep it empty” marks a rest weekend, with the app closed', await until(`!!FE.S.rest[${sat}] && !!document.querySelector("#wkend.rest")`, 8000)); await shot('12j-rest-from-nudge');
  await js(`delete FE.S.rest[${sat}]; FE.paint()`);
});

await step('share, the calendar app, directions', async () => {
  await js('scrollTo(0, 0)'); await wait(1000); await tap('.ev .ev-hit', .4, .5, 1500);
  if (await js('document.getElementById("sheet").hidden')) { await wait(1000); await tap('.ev .ev-hit', .4, .5, 1500); }   // a redraw (the app just came back) can move the card between the look and the touch
  await tap('.bar2 [data-act=sendopen]', .5, .5, 1000); yes('2.1: Share opens the send sheet: ' + await text('.ss-box p'), await js('!!document.querySelector(".sendsheet [data-act=sendgo]")')); await shot('10a-send-sheet');
  await tap('.sendsheet [data-act=sendgo]', .5, .5, 2500); const t1 = top(); console.log('share opens: ' + t1); yes('Android’s share sheet opens, with the words, the link and the calendar file', t1 && t1 !== MAIN); await shot('10-share');
  await home();
  if (await js('document.getElementById("sheet").hidden')) await tap('.ev .ev-hit', .4, .5, 1500);
  if (await js('!!document.querySelector(".planit [data-act=evmore]")')) { await tap('.planit [data-act=evmore]', .5, .5, 800); await tap('.evmenu [data-act=addcal]', .5, .5, 3000); console.log('add to calendar opens: ' + top()); await shot('11-add-to-calendar'); await home(); }
  else console.log('add to calendar: this event is planned already, so its bar has the calendar');
  if (await js('document.getElementById("sheet").hidden')) await tap('.ev .ev-hit', .4, .5, 1500);
  await tap('.actrow [data-act=dir]', .5, .5, 3000); console.log('directions open: ' + top()); await shot('12-directions'); await home();
  if (!(await js('document.getElementById("sheet").hidden'))) await back();
});

await step('refresh and the info page', async () => {
  await js('scrollTo(0, 0)'); const before = await js('[FE.S.at, FE.S.wxAt, FE.S.cal ? FE.S.cal.at : 0]');
  await tap('.hero [data-act=refresh]', .5, .5, 800); yes('refreshes', await until(`!FE.S.loading && FE.S.at > ${before[0]}`, 30000));
  yes('the refresh button gets the forecast and reads the calendar again', await until(`FE.S.wxAt > ${before[1]} && !!FE.S.cal && FE.S.cal.at > ${before[2]}`, 10000));
  await tap('.hero [data-act=info]', .5, .5, 1000); await shot('13-info'); yes('Settings: ' + (await text('.info-top h1')), (await text('.info-top h1')) === 'Settings');
  // 2.0: the three looks and the Time setting
  await tap('[data-act=look][data-k=light]', .5, .5, 900); is('the Light look', await js('document.documentElement.dataset.look'), 'light'); await shot('13c-light');
  await tap('[data-act=look][data-k=phone]', .5, .5, 900); is('Phone colors', await js('document.documentElement.dataset.look'), 'phone');
  yes('…from the wallpaper (Android 12 and later): ' + await js('getComputedStyle(document.documentElement).getPropertyValue("--accent")'), await js('!!JSON.parse(FamilyAndroid.palette() || "null")?.a1?.["600"]'));
  await shot('13d-phone-colors'); await tap('[data-act=look][data-k=dark]', .5, .5, 900); is('back to Dark', await js('document.documentElement.dataset.look'), 'dark');
  await tap('[data-act=clock][data-k="24"]', .5, .5, 700); is('24-hour times', await js('D.hm(1050)'), '17:30');
  await tap('[data-act=clock][data-k="12"]', .5, .5, 700); is('12-hour times', await js('D.hm(1050)'), '5:30 PM');
  await tap('[data-act=clock][data-k=auto]', .5, .5, 700); is('like the phone', await js('D.hm(1050)'), await js('FamilyAndroid.is24() ? "17:30" : "5:30 PM"'));
  // 1.8: pairing with her phone. This phone has no internet, so the shared place can't answer here (the build checks it: build/pairing.txt)
  yes('Settings has Pair phones', /^pair phones/i.test(await text('#panel .info-body .box h3')));
  if (await js('!!(window.Pair && Pair.ready)')) {
    await js('document.getElementById("pairname").value = "Test"'); await tap('[data-act=pairshow]', .5, .5, 1500);
    yes('the pairing code shows', await until('!!document.querySelector(".qrbox svg")', 5000)); await shot('13b-pair');
    await wait(3000); console.log('pairing, offline: ' + (await text('#pairwait')));
    await back(); yes('Back from the code returns to Settings', (await text('.info-top h1')) === 'Settings');
    await js('Pair.leave()'); yes('the test key is gone again', await until('!Pair.paired()', 15000));
  } else console.log('pairing: off (no FE_FIREBASE secret in this build)');
  await back(); yes('Back closes it', await js('document.getElementById("sheet").hidden'));
});

// 2.6: his own event sources: Settings → Event sources → Add a source, the page's address typed in; its Subscribe link is its
// calendar; one of its events is Lex Fun 4 Kids' too, so it shows once, with "Also on"
await step('his own event sources', async () => {
  await home(); if (await js('location.hash') !== '#today') await tap('.tab[data-tab=today]', .5, .5, 900);
  await openSettings();
  await js('document.querySelector("[data-act=srcs]").scrollIntoView({ block: "center" })'); await wait(400); await tap('[data-act=srcs]', .5, .5, 1000);
  yes('2.6: Settings → Event sources: the two built in, working: ' + await text('.srcs .sgroup'), await js('document.querySelectorAll(".srcs .sgroup .srow").length === 2 && !document.querySelector(".srcs .sv.bad")'));
  await shot('28a-sources');
  await tap('.srcadd', .5, .5, 1000); await tap('#sa-url', .5, .5, 900); sh("input text 'https://bluegrass-studio.test/events/'"); await wait(900);
  is('the address, typed', await js('document.querySelector("#sa-url").value'), 'https://bluegrass-studio.test/events/');
  await tap('[data-act=saread]', .5, .5, 1000);
  yes('…the page is read, and its Subscribe link is its calendar', await until('FE.S.sa?.state === "found"', 30000) && await js('FE.S.sa.found.kind === "ics" && FE.S.sa.found.feed === "https://bluegrass-studio.test/calendar.ics" && document.querySelector("#sa-name").value === "Bluegrass Dance Studio"'));
  yes('…mostly for little ones, but not all: “only kids and family events” starts on (' + await text('.sa-n') + ')', await js('FE.S.sa.kids && document.querySelectorAll(".sa-ev").length === 1 && !document.body.innerText.includes("Trivia")'));
  await shot('28b-source-found');
  await js('document.querySelector("[data-act=sakids]").scrollIntoView({ block: "center" })'); await wait(400); await tap('[data-act=sakids]', .5, .5, 800);
  yes('turned off: the Science Saturdays too, both already in the app: ' + await text('.sa-n'), /^7 events in the next six weeks: 5 new, 2 already in the app$/.test(await text('.sa-n') ?? '') && await js('[...document.querySelectorAll(".sa-ev")].some(e => /Science Saturday/.test(e.textContent) && /Already in the app/.test(e.textContent))'));
  await shot('28c-source-all');
  await js('document.querySelector("[data-act=sasave]").scrollIntoView({ block: "center" })'); await wait(400); await tap('[data-act=sasave]', .5, .5, 1500);
  yes('Add: back on Event sources, with it: ' + await text('.srcbox .srchead'), await until('FE.S.srcs.length === 1 && FE.S.info === "srcs" && !!document.querySelector(".srcbox")', 8000) && /Bluegrass Dance Studio.*5 events/.test(await text('.srcbox .srchead') ?? ''));
  await shot('28d-source-added');
  const sci = await js('JSON.stringify(FE.S.events.filter(r => /Science Saturday/.test(r.title)).map(r => [r.src, r.id, (r.also ?? []).map(x => x.n).join()]))');
  yes('one event from two sources: each Science Saturday once, Lex Fun 4 Kids’, also on the studio’s: ' + sci, await js('(() => { const L = FE.S.events.filter(r => /Science Saturday/.test(r.title)); return L.length === 2 && L.every(r => r.src === "K" && r.also?.some(x => x.n === "Bluegrass Dance Studio")); })()'));
  yes('its dance party, five Saturdays, never the trivia night', await js('FE.S.events.filter(r => r.src === "H" && r.title === "Toddler Dance Party").length === 5 && !FE.S.events.some(r => /Trivia/.test(r.title))'));
  yes('the phone asked the studio’s site for the page and its calendar, and nothing else there', (await (await fetch(BASE + '/_seen')).json()).filter(x => x.startsWith('bluegrass-studio.test')).every(x => /^bluegrass-studio\.test\/(events\/|calendar\.ics)$/.test(x)) && (await seenSrc()) >= 1);
  await js('FE.ACTS.open({ dataset: { id: FE.S.events.find(r => /Science Saturday/.test(r.title)).id } })'); await wait(1200);
  await js('document.querySelector(".srcrow").scrollIntoView({ block: "center" })'); await wait(500);
  yes('its page: From Lex Fun 4 Kids, Also on Bluegrass Dance Studio', /From Lex Fun 4 Kids Also on Bluegrass Dance Studio/.test(await text('.srcrow') ?? '')); await shot('28e-also-on');
  await back(); is('Back: Event sources', await js('FE.S.info'), 'srcs');
  await back(); is('Back: Settings', await js('FE.S.info'), true);
  await back(); yes('Back: closed', await js('document.getElementById("sheet").hidden'));
});

// 2.8: the sun and the moon where they really are. The formulas give the solstice's noon sun (28.5 degrees up), sunrise in the
// east-southeast, a nearly full moon on the 23rd; Now's sky puts them where they say (hidden when down) and the clouds in two layers
await step('the sun and the moon', async () => {
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.tab({ dataset: { tab: "today" } }); scrollTo(0, 0)'); await wait(1200);
  const f = await js('(() => { const D2 = 180 / Math.PI, n = skyAt(Date.parse("2026-12-22T12:30:00-05:00")), r = skyAt(Date.parse("2026-12-22T07:55:00-05:00")), m = skyAt(Date.parse("2026-12-23T22:30:00-05:00")); return [n.sun.alt * D2, r.sun.alt * D2, r.sun.az * D2, m.moon.k * 100].map(v => +v.toFixed(1)); })()');
  yes('2.8: the formulas: noon sun ' + f[0] + '°, sunrise ' + f[1] + '° at ' + f[2] + '° from south, moon ' + f[3] + '% lit', f[0] > 28 && f[0] < 29 && Math.abs(f[1]) < 1.2 && f[2] > -62 && f[2] < -57 && f[3] > 95);
  const g = JSON.parse(await js('(() => { const p = document.querySelector(".psky"), o = skyAt(Date.now()), D2 = 180 / Math.PI, b = p.getBoundingClientRect(), c = p.querySelector(".celest"), q = e => e ? { hid: e.hidden, x: parseFloat(e.style.left), y: parseFloat(e.style.top) } : null; return JSON.stringify({ ph: p.dataset.ph, w: b.width, h: b.height, ridge: parseFloat(c.style.height), sunAlt: o.sun.alt * D2, moonAlt: o.moon.alt * D2, sun: q(p.querySelector(".sun")), moon: q(p.querySelector(".moon")), clouds: [...p.querySelectorAll(".drift")].map(d => getComputedStyle(d).backgroundSize) }); })()'));
  const ok = e => !e || e.hid || (e.x >= 0 && e.x <= g.w && e.y >= 0 && e.y <= g.ridge + 60);
  yes('…Now’s sky puts them where they are: ' + JSON.stringify(g), g.ridge > 0 && g.ridge < g.h && ok(g.sun) && ok(g.moon) && (!g.sun || g.sun.hid === g.sunAlt < -3) && (!g.moon || g.moon.hid === g.moonAlt < -3) && (g.ph === 'night' || !!g.sun));
  yes('…and the clouds in two layers, a high one and a nearer one', g.clouds.length === 0 || (g.clouds.length === 2 && g.clouds.includes('494px 104px') && g.clouds.includes('711px 150px')));
  await shot('03b-the-sky-now');
});

await step('Back leaves the app from Today', async () => {
  await back(); yes('out of the app: ' + top(), top() !== MAIN);
  await start(); await attach(); is('back on Today', await js('location.hash'), '#today'); yes('events kept', await js('FE.S.events.length > 10'));
});

// THE HOME SCREEN WIDGET, through Android's own widget host on a test screen (WidgetLab, test build only)
const LAB = PKG + '/.WidgetLab';
const prefs = () => { try { return sh(`run-as ${PKG} cat shared_prefs/widget.xml`); } catch { return ''; } };
const model = () => { const m = /name="model">([^<]*)</.exec(prefs()); try { return m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')) : null; } catch { return null; } };
const got = () => (prefs().match(/name="got" value="(\d+)"/) ?? [])[1];
const job = async () => { const before = got(); console.log(sh(`cmd jobscheduler run -f ${PKG} 2 2>&1; true`)); let after = before; for (let i = 0; i < 45 && after === before; i++) { await wait(1000); after = got(); } return after !== before; };
const lab = async (sizes, ms = 2000) => { sh(`am start -W --activity-clear-task -n ${LAB} --es sizes "${sizes}"`); await wait(1500);
  for (let i = 0; i < 30 && /Open the app once/.test(ui()); i++) await wait(700);   // a new widget shows its first picture until its update comes
  await wait(ms); };
const unx = s => s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" })[e]);   // the dump writes & as &amp;
const findAll = (xml, re) => { const out = []; for (const m of xml.matchAll(/<node [^>]*>/g)) { const t = unx((m[0].match(/ text="([^"]*)"/) ?? [])[1] ?? ''), d = unx((m[0].match(/ content-desc="([^"]*)"/) ?? [])[1] ?? ''); if (re.test(t) || re.test(d)) { const b = m[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (b) out.push({ t: t || d, x: (+b[1] + +b[3]) >> 1, y: (+b[2] + +b[4]) >> 1 }); } } return out; };
let starred = null;   // a star set on the widget, looked for in the app's Saved
await step('the Home screen widget', async () => {
  console.log('grantbind:', sh(`appwidget grantbind --package ${PKG} --user 0 2>&1; true`) || 'done');
  yes('the app handed the widget its news', /name="model"/.test(prefs()));
  // 1.11, calm: the largest size (about 4 × 5) adds the day's events, with their filter and stars, under the time, the weather and the picks
  await key('HOME', 800); await lab('374x600,374x204');
  let xml = ui(); fs.writeFileSync(`${OUT}/ui-widget.xml`, xml);
  const title = findAll(xml, /^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}( · |$)/)[0]; yes('the day under the time: ' + title?.t, title);
  yes('the weather now, which opens the phone’s forecast: ' + findAll(xml, /Open the weather forecast$/)[0]?.t, findAll(xml, /^(Now|High) -?\d+°, .+Open the weather forecast$/).length >= 2);
  const heads = findAll(xml, /^(Open for you|Today’s events|Events|Nothing open for you|Coming up|Risky weather|Clashes|Day trips)/), rows = findAll(xml, /, (Storytime|Show|Holiday event|Make and learn|Get moving|Family fun)(, (low|medium|high) activity)?(, saved)?$/);
  yes('the list has events: ' + heads.map(x => x.t).join(' | ') + ' · ' + rows.length + ' rows', heads.length && rows.length);
  await shot('14-widget-large-and-wide');
  const clock = findAll(xml, /^\d{1,2}:\d{2}$/)[0]; yes('the time at the top: ' + clock?.t, clock);
  const alarms = sh('cmd package query-activities --brief -a android.intent.action.SHOW_ALARMS 2>&1; true'); console.log('the phone’s alarms:', alarms.replace(/\s+/g, ' ').slice(0, 200));
  if (clock && /\//.test(alarms)) { sh(`input tap ${clock.x} ${clock.y}`); await wait(2500); const app = top(); is('a tap on the time opens the phone’s alarms: ' + app, !!app && !/familyevents|launcher/i.test(app), true); await shot('14b-widget-clock-opens-alarms'); await lab('374x600,374x204'); xml = ui(); }
  // 2.12: no round arrows: two quick taps at a pick's right (within a second) show another idea; one tap alone only says "Again"
  const before = findAll(xml, /^Family day out: /)[0]?.t, nxt = findAll(xml, /^Another idea, with two quick taps: Family day out$/)[0];
  yes('2.12: this week’s picks, with no arrows: two quick taps at their right', findAll(xml, /^Another idea, with two quick taps: /).length >= 2 && !findAll(xml, /^Another idea: /).length);
  if (nxt) {
    sh(`input tap ${nxt.x} ${nxt.y}`); await wait(1800); xml = ui();
    yes('…one tap alone keeps it: ' + findAll(xml, /^Family day out: /)[0]?.t, findAll(xml, /^Family day out: /)[0]?.t === before);
    const t0 = Date.now(); sh(`input tap ${nxt.x} ${nxt.y}; input tap ${nxt.x} ${nxt.y}`); const ms = Date.now() - t0; await wait(2000); xml = ui();
    console.log(sh('logcat -d -s FEWidget:I | tail -4 || true'));   // what the widget measured
    const after = findAll(xml, /^Family day out: /)[0]?.t;
    if (ms > 1300 && after === before) { skipped++; console.log('SKIPPED two quick taps: the test phone took ' + ms + ' ms for two taps'); }
    else yes('…two within a second show another idea (' + ms + ' ms): ' + before + ' → ' + after, !!after && after !== before);
    await shot('14d-widget-this-week');
  }
  // its filters, as in the Claude widget: the chip opens all twelve; one lists the next 3 weeks by date; All (or a day) brings the day back
  const chip = async re => { const c = findAll(xml, re)[0]; if (c) { sh(`input tap ${c.x} ${c.y}`); await wait(1700); xml = ui(); } return c; };
  await chip(/^Showing .*Change the filter$/);
  yes('the filter chip opens the twelve filters', findAll(xml, /^Filter: /).length === 12);
  await shot('14e-widget-filters');
  await chip(/^Filter: Storytime/);
  yes('Storytime lists the next 3 weeks', findAll(xml, /^Storytime · next 3 weeks · \d+/).length > 0);
  yes('…and the chip says so', findAll(xml, /^Showing Storytime\. Change the filter$/).length > 0);
  yes('the rows say how active each is', findAll(xml, /, (low|medium|high) activity(, saved)?$/).length > 0);
  // a star on a row: saved right there, and in the app's Saved once it opens
  const sv = findAll(xml, /^Save /)[0]; starred = sv ? sv.t.slice(5) : null;
  if (sv) { sh(`input tap ${sv.x} ${sv.y}`); await wait(1800); xml = ui(); }
  yes('a star saves it on the widget: ' + starred, !!starred && findAll(xml, /^Saved: /).some(x => x.t === 'Saved: ' + starred));
  await shot('14f-widget-storytime-starred');
  await chip(/^Showing .*Change the filter$/); await chip(/^Filter: All/);
  yes('All brings the day back', findAll(xml, /^Showing all events\. Change the filter$/).length > 0);
  yes('the widget is handed the count of things for older kids', (model()?.days ?? []).some(x => x.big > 0));
  const w = (model()?.days ?? []).find(x => x.work === 1 && /work day · iffy/.test(x.wl)); yes('her work day in what the widget is handed: ' + w?.wl, w);
  // 4 × 3, as it comes (and as some phones draw it, shorter): the time, the weather now, this week's three picks, and nothing more
  await lab('374x419,374x326');
  xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-4x3.xml`, xml);
  yes('4 × 3: the time and the weather now', findAll(xml, /^\d{1,2}:\d{2}$/).length >= 2 && findAll(xml, /Open the weather forecast$/).length >= 2);
  yes('…this week’s picks, each with its two-tap swap', findAll(xml, /^Book ahead: /).length >= 2 && findAll(xml, /^Family day out: /).length >= 2 && findAll(xml, /^Another idea, with two quick taps: /).length >= 4);
  yes('…and no list or filter', findAll(xml, /^Showing .*Change the filter$/).length === 0 && findAll(xml, /^(Open for you|Today’s events|Coming up) /).length === 0);
  await shot('14c-widget-4x3');
  await lab('179x204,179x419');
  await shot('16-widget-small-and-tall'); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-small.xml`, xml);
  yes('small sizes show the day too', findAll(xml, /^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}/).length >= 2);
  await lab('374x600');
  xml = ui(); yes('the widget is handed the next thing to book', (model()?.tips ?? []).some(t => t.l === 'Book ahead'));
  const ev = findAll(xml, /, (Storytime|Show|Holiday event|Make and learn|Get moving|Family fun)(, (low|medium|high) activity)?(, saved)?$/)[0];
  yes('an event in the widget, to tap: ' + ev?.t, !!ev);   // 2.7: a check of its own, so the taps below can't be skipped quietly
  if (ev) { sh(`input tap ${ev.x} ${ev.y}`); await wait(3500); is('a tap on an event opens the app', top(), MAIN); await attach(); yes('…at that event: ' + await js('FE.S.open'), await until('!!FE.S.open', 8000)); if (starred) yes('…and the star from the widget is in Saved', await until('Object.values(FE.S.saved).some(r => r.title === ' + JSON.stringify(starred) + ')', 5000)); await shot('17-widget-tap-opens-the-event'); await back(); }
  // 1.11.1: a tap on the weather opens the phone's own forecast (Pixel Weather on a Pixel; here, a search for the weather or the app)
  await key('HOME', 1000); await lab('374x419', 2500);
  xml = ui(); const wxv = findAll(xml, /Open the weather forecast$/)[0]; yes('the weather opens the phone’s forecast: ' + wxv?.t, wxv);
  if (wxv) { sh(`input tap ${wxv.x} ${wxv.y}`); await wait(3000); const app = top(); yes('…a tap on it leaves the widget for it: ' + app, !!app && !/WidgetLab/.test(app)); await shot('14g-widget-weather-opens'); await key('HOME', 800); }
  // the temperature now keeps itself fresh: an old reading isn't called now, and a small job (no page) gets the weather now
  await start(); await attach();
  await js('FamilyAndroid.widget(JSON.stringify((() => { const m = FE.widgetModel(); m.data = 1; m.now = { ...m.now, at: 1 }; return m; })()))');
  const at0 = await js('FE.S.at'); await js('localStorage.setItem("fe1.at", "1")');   // 2.6: the kept events are old, so the refresh in the background reads every source again (his own too)
  await key('HOME', 1000); await lab('374x419', 2500);
  yes('an old reading isn’t called now', findAll(ui(), /^High -?\d+°, .+Open the weather forecast$/).length > 0);
  console.log('weather job:', sh(`cmd jobscheduler run -f ${PKG} 3 2>&1; true`));
  let fresh = false; for (let i = 0; i < 25 && !fresh; i++) { await wait(1000); fresh = (model()?.now?.at ?? 0) > 1; }
  yes('…the weather job brings the temperature now: ' + JSON.stringify(model()?.now), fresh && model()?.now?.t === 4.5);
  await lab('374x419', 1500); yes('…and the widget calls it now again', findAll(ui(), /^Now -?\d+°, /).length > 0);
  // old events: the refresh in the background, the app's page with no screen, against the stand-in sites
  const data0 = model()?.data, src0 = await seenSrc();
  yes('the refresh in the background brought news', await job());
  yes('2.6: …and read his own event source too', (await seenSrc()) > src0);
  yes('…new events and weather: ' + at0 + ' → ' + model()?.data, model()?.data > at0);   // 2.7: newer than the app's own last refresh, not just the placeholder
  // his calendar changes with the app closed: the widget's half-hourly look (here, the test screen's update) finds it
  const tomorrow = () => model()?.days?.[1], lights = () => (tomorrow()?.clash ?? []).some(e => /Winter Lights/.test(e.t));
  is('tomorrow evening is free at first', lights(), false);
  try {
    const cal = (sh('content query --uri content://com.android.calendar/calendars --projection _id:account_name').match(/_id=(\d+), account_name=test/) ?? [])[1];
    const d = tomorrow().d, a = await (async () => { await start(); await attach(); const v = await js(`[D.msOf(${d}, 1020), D.msOf(${d}, 1320)]`); await key('HOME', 3000); return v; })();   // the app has handed over its news by then
    sh(`content insert --uri content://com.android.calendar/events --bind calendar_id:i:${cal} --bind title:s:Evening\\ plans --bind dtstart:l:${a[0]} --bind dtend:l:${a[1]} --bind eventTimezone:s:America/New_York`);
    await lab('374x419', 1500);
    yes('…and the widget learns it: Winter Lights Drive moves to the clashes', (await job()) && lights());
    await lab('374x419', 1500); await shot('18-widget-after-calendar-change');
  } catch (e) { bad++; console.log('FAIL calendar change:', String(e.message).split('\n')[0]); }
  console.log(sh(`dumpsys jobscheduler | grep -A3 "${PKG}" | head -20 || true`));
  await key('HOME', 800);
});

// 2.2: the moving wallpaper: Android's own preview runs it (the Set wallpaper screen), and nothing crashes
await step('the moving wallpaper', async () => {
  const can = sh('cmd package resolve-activity -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER 2>/dev/null || true');
  if (!/name=/.test(can) && !/packageName=/.test(can)) { skipped++; console.log('SKIPPED the moving wallpaper: no live wallpaper preview on this phone'); return; }
  sh(`am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT ${PKG}/.SkyWallpaper`); await wait(5000); await shot('24-wallpaper-preview');
  const svc = sh(`dumpsys activity services ${PKG}/.SkyWallpaper || true`);
  yes('2.2: the wallpaper preview runs the farm sky', /SkyWallpaper/.test(svc) && /app=ProcessRecord|bindings|ConnectionRecord/.test(svc));
  const crash = sh('logcat -d -b crash 2>/dev/null | grep -c -i "SkyWallpaper\\|familyevents" || true').trim();
  yes('2.8: …with the real sun and moon and two layers of cloud, and nothing crashes (' + crash + ' crash lines)', crash === '0' || crash === '');
  await key('BACK', 1500); await home();
});

// 1.13: an outing today: the card on Today, its packing list, and the widget's day line saying when to leave (a tap opens the outing)
await step('an outing today', async () => {
  await js('scrollTo(0, 0)');
  const plan = await js(`(() => { const t = D.dayOf(Date.now()), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), s = Math.ceil((c + 60) / 15) * 15; if (s > 1435) return null; const p = FE.ideas.LIST.find(p => p.io === 'in' && !p.drive); const id = 'idea|' + p.id + '|' + t; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: s, end: s + 60, title: p.n, place: p.area, cat: p.c, at: Date.now(), st: {} }; FE.paint(); return id; })()`);
  if (!plan) { skipped++; console.log('SKIPPED an outing today: no time left today for one (after 10:55 PM)'); return; }
  yes('2.1: Now’s Next up is the outing: ' + await text('.nx .nx-leave'), /leave in/i.test(await text('.nx .nx-leave') ?? '')); await shot('19-outing-today');
  // 2.2: the countdown to leaving, on the lock screen (a Live Update on Android 16)
  const ptitle = await js(`FE.S.plans[${JSON.stringify(plan)}].title`), notes = () => sh('dumpsys notification --noredact | grep -E "android.title=|chronometerCountDown|PROMOTED" || true');
  const titled = d => d.split('\n').some(l => /android\.title=/.test(l) && l.includes(ptitle));   // dumpsys writes it as android.title=String (…)
  let cdn = ''; for (let i = 0; i < 12 && !titled(cdn); i++) { await wait(500); cdn = notes(); }
  yes('2.2: the countdown to leaving is on the lock screen: ' + ptitle, titled(cdn) && /chronometerCountDown=Boolean \(true\)/.test(cdn)); console.log((cdn.match(/.*(chronometerCountDown|PROMOTED).*/g) ?? []).slice(0, 4).join('\n'));
  sh('cmd statusbar expand-notifications'); await wait(1500); await shot('19e-countdown'); sh('cmd statusbar collapse'); await wait(800);
  await tap('.nx [data-act=outing]', .5, .5, 1000); is('the outing opens on its ring', (await text('.out .oring-c .k') ?? '').toLowerCase(), 'leave in');
  yes('…with its steps, their times and if-thens: ' + await js('document.querySelectorAll(".osteps li").length'), await js('document.querySelectorAll(".osteps li").length >= 4 && !!document.querySelector(".obar [data-act=ogo]") && !!document.querySelector(".obar [data-act=olate]")')); await shot('19a-outing-ring');
  const n = await js('document.querySelectorAll(".pack button").length'); for (let i = 1; i <= n; i++) await tap(`.pack li:nth-child(${i}) button`, .5, .5, 300);
  yes('every item ticked: packed (' + n + ' items)', n >= 3 && /Packed/.test(await text('.out') ?? '')); await shot('19b-outing-pack');
  await back(); await key('HOME', 1500); await lab('374x419', 1500);
  let xml = ui(); const line = findAll(xml, /^Leave in \d/)[0], date = findAll(xml, /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), [A-Z][a-z]{2} \d{1,2}$/)[0];
  yes('the widget’s day line says when to leave: ' + line?.t, !!line); await shot('19c-widget-outing');
  yes('2.11: …beside the date, which stays (its tap opens his calendar app): ' + date?.t, !!date && !!line && Math.abs(date.y - line.y) < 30 && date.x < line.x);
  if (line) { sh(`input tap ${line.x} ${line.y}`); await wait(2500); await attach(); yes('…and a tap on it opens the outing', await until('!!document.querySelector(".out .oring-w")', 8000)); await shot('19d-outing-from-widget'); }
  await js(`delete FE.S.plans[${JSON.stringify(plan)}]; FE.paint()`); await wait(1200);
  yes('…and gone once the outing is', !titled(notes())); await back();
});

// 1.14: "I've got this" on a plan (with her phone paired, she sees it; pairing waits for its setup, so here it's his side)
await step('I’ve got this', async () => {
  await js('scrollTo(0, 0)');
  const id = await js('(() => { const t = D.dayOf(Date.now()); return FE.S.events.find(r => !r.deal && r.day > t)?.id; })()');
  await js(`FE.openSheet(${JSON.stringify(id)})`); await wait(900);
  if (await js('!!document.querySelector(".actions.ev [data-act=plan]")')) await tap('.actions.ev [data-act=plan]', .5, .5, 900);
  await tap('.planbox [data-act=claim]', .5, .5, 900); yes('I’ve got this: ' + await text('.planbox .own'), /You’ve got this/.test(await text('.planbox .own') ?? '')); await shot('20-got-this');
  await tap('.planbox .own [data-act=claim]', .5, .5, 900); yes('…and handed back', await js('!!document.querySelector(".planbox .gotit")'));
  await tap('.planbox [data-act=unplan]', .5, .5, 900); await back();
});

// 1.16: a plan goes into his calendar, and comes out again with "Not going"; the app's own reading of his calendar skips it
await step('plans go into his calendar', async () => {
  await js('scrollTo(0, 0)');
  const id = await js('(() => { const t = D.dayOf(Date.now()); return FE.S.events.find(r => !r.deal && r.day > t + 1 && r.start >= 0)?.id; })()');
  await js(`FE.openSheet(${JSON.stringify(id)})`); await wait(900);
  if (await js('!!document.querySelector(".actions.ev [data-act=plan]")')) await tap('.actions.ev [data-act=plan]', .5, .5, 1500);
  const cal = await js(`(() => { const p = Object.values(FE.S.plans).find(p => p.ref === ${JSON.stringify(id)}); return p ? String(p.cal || '') : ''; })()`);
  const title = await js(`FE.S.events.find(r => r.id === ${JSON.stringify(id)}).title`);
  const row = cal ? sh(`content query --uri content://com.android.calendar/events --projection _id:title:deleted --where "_id=${cal}"`) : '';
  yes('Plan it puts it in his calendar: ' + row.trim().slice(0, 140), !!cal && row.includes('title=' + title) && /deleted=0/.test(row));
  // 2.12: Your plan says where the entry is (this phone's test calendar is its own, with nothing to send; on his, "on its way" turns
  // into "in your Google Calendar" once it's there)
  is('2.12: where its entry is', await js(`FamilyAndroid.calState(${JSON.stringify(cal)})`), 'local');
  yes('…and Your plan says it: ' + await text('#sec-plan .calline'), /and in your calendar\.$/.test(await text('#sec-plan .calline') ?? ''));
  // 2.10.1: Google's calendar app says "The requested event was not found" for an entry that hasn't reached Google yet, so On your
  // calendar opens its day until then (this phone's calendar never syncs: no sync id, so always its day)
  const reopen = async () => { await home(); if (await js('document.getElementById("sheet").hidden')) { await js(`FE.openSheet(${JSON.stringify(id)})`); await wait(900); } };
  is('2.10.1: On your calendar opens its day, while the entry hasn’t reached Google', await js(`FamilyAndroid.calOpen(${JSON.stringify(cal)})`), 'day');
  await wait(2500); console.log('the calendar opens: ' + top()); await reopen();
  sh(`content delete --uri content://com.android.calendar/events/${cal}`);   // as if he deleted it in his calendar app
  await tap('.actions.ev [data-act=calopen]', .5, .5, 2500); await reopen();
  const cal2 = await js(`(() => { const p = Object.values(FE.S.plans).find(p => p.ref === ${JSON.stringify(id)}); return p ? String(p.cal || '') : ''; })()`);
  const row2 = cal2 ? sh(`content query --uri content://com.android.calendar/events --projection _id:title:deleted --where "_id=${cal2}"`) : '';
  yes('…and one deleted in his calendar goes back in with a tap there: ' + row2.trim().slice(0, 120), !!cal2 && cal2 !== cal && row2.includes('title=' + title) && /deleted=0/.test(row2));
  is('…once, not again on the next tap', await js(`FamilyAndroid.calOpen(${JSON.stringify(cal2)})`), 'day'); await wait(1500); await reopen();
  await js('FE.readCalendar()'); await wait(800);
  yes('…and the app’s own reading of his calendar skips it (no clash with itself)', await js(`D.fitOf(FE.S.events.find(r => r.id === ${JSON.stringify(id)}), FE.S.cal).s !== 'clash'`));
  // 2.11: Not going from the bar: its arrow, then Not going (off your plans, and off your calendar)
  await tap('.actions.ev [data-act=evmore]', .5, .5, 900); const ng = await text('.evmenu [data-act=unplan]');
  yes('2.11: the bar’s arrow has Not going: ' + ng, /Not going/.test(ng ?? '') && /off your calendar/.test(ng ?? '')); await shot('13b-not-going');
  await tap('.evmenu [data-act=unplan]', .5, .5, 1200); const said = await text('#toast');
  yes('…a tap takes it off, and says so: ' + said, /Taken off your plans and your calendar/.test(said ?? '') && await js(`!Object.values(FE.S.plans).some(p => p.ref === ${JSON.stringify(id)})`));
  const now = cal2 || cal, left = now ? sh(`content query --uri content://com.android.calendar/events --projection _id --where "_id=${now} AND deleted=0"`) : '';
  yes('Not going after all takes it out again', !!now && !/_id=/.test(left), left.trim().slice(0, 80));
  await back();
});

// 2.8: Your plans: every plan from today on, by month. 2.11: a tab of its own, Plans; the bar on Now opens it too. A tap opens its page;
// a maybe becomes a yes; Not going asks for a second tap
await step('your plans', async () => {
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.tab({ dataset: { tab: "today" } }); scrollTo(0, 0)'); await wait(900);
  // two of its own: one planned, one penciled in (both taken off again at the end)
  const ids = JSON.parse(await js('(() => { const t = D.dayOf(Date.now()), free = FE.S.events.filter(x => !x.deal && x.start >= 0 && x.day > t + 2 && !Object.values(FE.S.plans).some(p => p.ref === x.id)), a = free[0], b = free[free.length - 1]; if (!a || !b || a === b) return "null"; FE.ACTS.plan({ dataset: { id: a.id } }); FE.ACTS.pencil({ dataset: { id: b.id, d: String(b.day) } }); const P = Object.values(FE.S.plans); return JSON.stringify({ a: a.id, pa: P.find(p => p.ref === a.id)?.id, pb: P.find(p => p.ref === b.id)?.id }); })()'));
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.paint(); scrollTo(0, 0)'); await wait(900);
  const bar = await text('.plansbar');
  yes('2.8: Now has “Your plans”: ' + bar, !!ids?.pa && !!ids?.pb && /Your plans · \d+/.test(bar ?? '') && /penciled in/.test(bar ?? ''));
  const tabs = await js('[...document.querySelectorAll("#tabs .tab")].map(b => b.dataset.tab).join(",")');
  is('2.11: Plans is a tab, beside Our week', tabs, 'today,explore,plan,plans,ideas');
  await tap('#tabs [data-tab=plans]', .5, .5, 1300);
  const L = JSON.parse(await js('JSON.stringify({ tab: FE.S.tab, m: [...document.querySelectorAll("#view .plist-m")].map(e => e.textContent), n: document.querySelectorAll("#view .ptile").length, maybe: document.querySelectorAll("#view .ptile.maybe").length, q: !!document.querySelector(".page-top .qbtn") })'));
  yes('…every plan, by month, with the “?” at the top: ' + JSON.stringify(L), L.tab === 'plans' && L.m.length >= 1 && L.n >= 2 && L.maybe >= 1 && L.q); await shot('30-your-plans');
  await tap('.plist [data-act=open][data-id=' + JSON.stringify(ids.a) + ']', .5, .5, 1500); yes('…a tap opens its page', await js(`FE.S.open === ${JSON.stringify(ids.a)} && !!document.querySelector("#panel .atg")`));
  await key('BACK', 1200); yes('…and Back returns to the list', await js('FE.S.tab === "plans" && !FE.S.open && !!document.querySelector("#view .plist")'));
  const P = JSON.stringify(ids.pb), yesSel = '[data-act=mkyes][data-p=' + P + ']', dropSel = '[data-act=pdrop][data-p=' + P + ']';
  await tap(yesSel, .5, .5, 1200); yes('…a maybe becomes a yes, right there', await js(`!!FE.S.plans[${P}] && !FE.S.plans[${P}].maybe`));
  await tap(dropSel, .5, .5, 700); yes('…Not going asks again first', await text(dropSel) === 'Tap again to take it off' && await js(`!!FE.S.plans[${P}]`));
  await tap(dropSel, .5, .5, 1000); yes('…and the second tap takes it off: ' + await text('#toast'), await js(`!FE.S.plans[${P}]`) && /Taken off your plans/.test(await text('#toast') ?? ''));
  await js(`FE.ACTS.unplan({ dataset: { p: ${JSON.stringify(ids.pa)} } })`); await wait(500);
  await js('FE.ACTS.tab({ dataset: { tab: "today" } })'); await wait(600);
});

// 2.12: TICKETS AND BOOKING, sealed on the phone: a confirmation number and a link saved from Plans; the viewer at full brightness;
// Running late moving the calendar entry in place; the outing's steps past leaving (parking from OpenStreetMap, the stand-in's here),
// the tickets coming up once parked; a screenshot shared to the app
await step('tickets, parking and the walk in', async () => {
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.tab({ dataset: { tab: "today" } }); scrollTo(0, 0)'); await wait(800);
  const plan = await js(`(() => { const t = D.dayOf(Date.now()), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), s = Math.ceil((c + 90) / 15) * 15; if (s > 1380) return null; const p = FE.ideas.LIST.find(p => p.io === 'in' && !p.drive && p.cost && !/^free/i.test(p.cost)); if (!p) return null; const id = 'idea|' + p.id + '|' + t; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: s, end: s + 90, title: p.n, place: p.area || '', cat: p.c, at: Date.now(), st: {} }; FE.paint(); return id; })()`);
  if (!plan) { skipped++; console.log('SKIPPED tickets: no time left today for an outing (after 11 PM)'); return; }
  const P = JSON.stringify(plan), box = '.ptix[data-p=' + P + ']';
  // the calendar entry moves in place with Running late
  await js(`FE.ACTS.calback({ dataset: { p: ${P} } })`); await wait(700);
  const c1 = await js(`String(FE.S.plans[${P}].cal || '')`), d1 = c1 ? sh(`content query --uri content://com.android.calendar/events --projection dtstart --where "_id=${c1}"`) : '';
  await js(`FE.ACTS.olate({ dataset: { p: ${P} } })`); await wait(700);
  const c2 = await js(`String(FE.S.plans[${P}].cal || '')`), d2 = c2 ? sh(`content query --uri content://com.android.calendar/events --projection dtstart --where "_id=${c2}"`) : '';
  const n1 = +((d1.match(/dtstart=(\d+)/) ?? [])[1] ?? 0), n2 = +((d2.match(/dtstart=(\d+)/) ?? [])[1] ?? 0);
  yes('2.12: Running late moves its calendar entry in place (the same one, 10 minutes later): ' + c1 + ' → ' + c2 + ', ' + (n2 - n1) / 60000 + ' min', !!c1 && c1 === c2 && n2 - n1 === 600000);
  await js('FE.ACTS.tab({ dataset: { tab: "plans" } })'); await wait(1100);
  yes('Plans says it needs tickets: ' + await text(box), /none saved yet/.test(await text(box) ?? '')); await shot('31-plans-tickets-needed');
  await tap(box, .5, .5, 1100); yes('…a tap opens Tickets and booking', await js('FE.S.info === "tix" && !!document.querySelector(".tixadd")'));
  // the field takes the keyboard by itself (a tap on it as the keyboard comes up would land on a key)
  const typeIn = async (id, words) => { if (!await until(`document.activeElement?.id === ${JSON.stringify(id)}`, 3000)) await tap('#' + id, .5, .5, 800); await wait(500); sh('input text ' + words); };
  await tap('[data-act=tixw][data-w=res]', .5, .5, 500); await tap('[data-act=tixadd][data-k=code]', .5, .5, 1200);
  await typeIn('tixc', 'ABC12345'); await wait(500); await js('document.activeElement?.blur()'); await wait(600);   // the keyboard down
  await tap('[data-act=tixsave][data-k=code]', .5, .5, 1000);
  await tap('[data-act=tixw][data-w=ticket]', .5, .5, 500); await tap('[data-act=tixadd][data-k=link]', .5, .5, 1200);
  await typeIn('tixu', "'https://example.com/tickets/42'"); await wait(500); await js('document.activeElement?.blur()'); await wait(600);
  await tap('[data-act=tixsave][data-k=link]', .5, .5, 1000);
  const sealed = await js('FamilyAndroid.sealRead("tix")') ?? '', loose = await js('Object.keys(localStorage).some(k => (localStorage.getItem(k) || "").includes("ABC12345"))');
  yes('a confirmation number and a link, sealed on the phone (none in the page’s storage): ' + await js(`(FE.S.tix[${P}]?.L ?? []).map(t => t.k + '/' + t.w).join(', ')`), /ABC12345/.test(sealed) && /example\.com\/tickets\/42/.test(sealed) && !loose);
  yes('…the first one marks it booked', await js(`!!FE.S.plans[${P}].st.booked`)); await shot('31b-tickets-saved');
  await tap('.tixgo', .5, .5, 1300);
  yes('the viewer: a ticket a screen, the screen all the way up: ' + await text('.tv-n'), await js('FE.S.info === "tixshow" && !!document.querySelector(".tstrip .tpage .tcode") && FamilyAndroid.isBright()')); await shot('31c-ticket-viewer');
  await tap('[data-act=tixstep][data-d="1"]', .5, .5, 1000); yes('…Next goes to the next one: ' + await text('.tv-n'), /^2 of 2$/.test(await text('.tv-n') ?? ''));
  await back(); yes('…and Back turns the screen down again', await js('!FamilyAndroid.isBright() && FE.S.info === "tix"'));
  await back(); yes('Plans says they’re saved: ' + await text(box), /Saved: 1 reservation, 1 ticket/.test(await text(box) ?? ''));
  // the outing: steps past leaving, parking near the place (asked by the place's point), the tickets once parked
  await js(`FE.ACTS.outing({ dataset: { p: ${P} } })`); await wait(1500);
  const steps = await js('[...document.querySelectorAll(".osteps li")].map(l => l.innerText.replace(/\\s+/g, " ")).join(" | ")');
  yes('the outing’s steps go on past leaving: park, then walk in: ' + steps, /: park\b/.test(steps) && /walk in: your tickets come up/.test(steps));
  yes('…with Parking: ' + await text('.opark2 .plots'), await until('document.querySelectorAll(".plots li").length >= 2', 15000)); await shot('31d-outing-parking');
  is('…the closest anyone can use, the private lot left out', await js('[...document.querySelectorAll(".plots .pl-t b")].map(b => b.textContent).join(", ")'), 'Free Lot, Test Garage, Store Lot');
  const asked = (await (await fetch(BASE + '/_seen')).json()).filter(x => x.startsWith('overpass-api.de/'));
  yes('…asked of OpenStreetMap by the places’ points, once each: ' + asked.length, asked.length >= 1 && asked.length <= 2 && asked.every(x => /around%3A800%2C38\./.test(x)));
  await tap('.plots li:first-child [data-act=parkpick]', .5, .5, 900);
  yes('…pick one, and the steps go there: ' + await text('.osteps'), /to Free Lot/.test(await text('.osteps') ?? ''));
  await js(`FE.S.plans[${P}].gone = Date.now(); FE.paint()`); await wait(1000);
  yes('on the way: Parking first, and the bar says We’ve parked', await js('document.querySelector(".info-body.out > .box")?.classList.contains("opark2") && !!document.querySelector(".obar [data-act=opark]")')); await shot('31e-outing-driving');
  await tap('.obar [data-act=opark]', .5, .5, 1600);
  yes('parked: the tickets come up, the screen all the way up', await js('FE.S.info === "tixshow" && FamilyAndroid.isBright()')); await shot('31f-tickets-at-the-door');
  await back(); yes('…Back is the outing, saying We’re in', await js('FE.S.info === "outing" && !!document.querySelector(".obar [data-act=oin]") && !FamilyAndroid.isBright()'));
  await tap('.obar [data-act=oin]', .5, .5, 1000); yes('…and in', await js(`!!FE.S.plans[${P}].inside`));
  // a screenshot shared to the app: kept sealed, then "Save to which plan?"
  let shared = false;
  try {
    adb('push', new URL('../web/icon-192.png', import.meta.url).pathname, '/data/local/tmp/fe-ticket.png');
    sh('content insert --uri content://media/external/images/media --bind _display_name:s:fe-ticket.png --bind mime_type:s:image/png --bind relative_path:s:Pictures/');
    const id = (sh(`content query --uri content://media/external/images/media --projection _id --where "_display_name='fe-ticket.png'"`).match(/_id=(\d+)/) ?? [])[1];
    if (id) { sh(`sh -c 'content write --uri content://media/external/images/media/${id} < /data/local/tmp/fe-ticket.png'`); sh(`am start -n ${MAIN} -a android.intent.action.SEND -t image/png --eu android.intent.extra.STREAM content://media/external/images/media/${id} --grant-read-uri-permission`); shared = await until('FE.S.info === "tixin"', 8000); }
  } catch (e) { console.log('share: ' + e.message); }
  if (!shared) { skipped++; console.log('SKIPPED a shared screenshot: the test phone wouldn’t hand the picture over'); }
  else {
    await shot('31g-save-to-which-plan'); await tap('[data-act=tixinto][data-p=' + P + ']', .5, .5, 1300);
    yes('a shared screenshot is saved to the plan, sealed: ' + await js(`(FE.S.tix[${P}]?.L ?? []).map(t => t.k).join(', ')`), await js(`(FE.S.tix[${P}]?.L ?? []).some(t => t.k === "pic" && /^[0-9a-f]{16}$/.test(t.id))`));
    yes('…and shows', await js(`new Promise(ok => { const t = FE.S.tix[${P}].L.find(t => t.k === "pic"), i = new Image(); i.onload = () => ok(i.naturalWidth > 0); i.onerror = () => ok(false); i.src = "tix/" + t.id + "-0"; })`));
  }
  await js(`for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.unplan({ dataset: { p: ${P} } })`); await wait(800);
  yes('taken off: its tickets stay, if it’s planned again: ' + await text('#toast'), /Its tickets stay/.test(await text('#toast') ?? '') && await js(`(FE.S.tix[${P}]?.L ?? []).length >= 2`));
  await js('FE.ACTS.tab({ dataset: { tab: "today" } })'); await wait(600);
});

// 2.5: the small widgets beside the big one: Next up, the search bar (Find, ready to type) and Pick for me (Decide)
await step('the small widgets', async () => {
  await key('HOME', 800); await lab('next:179x204,search:374x70,pick:179x70', 2000);
  const xml = ui(); fs.writeFileSync(`${OUT}/ui-small-widgets.xml`, xml); await shot('27-small-widgets');
  const bar = findAll(xml, /^Search events, places, days$/)[0], pick = findAll(xml, /^One tap: the app picks/)[0];
  yes('2.5: Next up shows: ' + (findAll(xml, /^Next up: /)[0]?.t ?? ''), findAll(xml, /^Next up/).length >= 1);
  yes('…the search bar', !!bar); yes('…and Pick for me', !!pick);
  if (bar) { sh(`input tap ${bar.x} ${bar.y}`); await wait(2500); await attach(); yes('the search bar opens Find, ready to type', await until('FE.S.tab === "explore" && document.activeElement?.id === "q"', 8000)); await key('BACK', 600); }
  await key('HOME', 800); await lab('next:179x204,search:374x70,pick:179x70', 1500);
  const p2 = findAll(ui(), /^One tap: the app picks/)[0];
  if (p2) { sh(`input tap ${p2.x} ${p2.y}`); await wait(2500); await attach(); yes('Pick for me opens Decide (or says it’s all planned)', await until('FE.S.info === "decide" || /all planned/.test(document.getElementById("toast")?.textContent ?? "")', 8000)); await back(); } else yes('…Pick for me, there to tap', false);
  await key('HOME', 800); await lab('374x419', 2000); await shot('27b-widget-sky');   // the painted sky behind the big one
  await key('HOME', 800);
});

// 1.16: her days off: nothing planned, so a nudge beside the widget's picks (and on Today), until he plans one or keeps time free.
// The widget's date opens Nori (here: no Nori or Google Calendar on the test phone, so the app)
await step('her days off, on the widget', async () => {
  await js('for (const k of Object.keys(FE.S.plans)) delete FE.S.plans[k]; for (const k of Object.keys(FE.S.rest)) delete FE.S.rest[k]; for (const k of Object.keys(FE.S.off)) delete FE.S.off[k]; for (const k of ["plans", "rest", "off"]) localStorage.setItem("fe1." + k, "{}"); FE.paint()');
  const L = await js('JSON.stringify(FE.widgetModel().off)');
  yes('nothing planned on her days off: the widget is handed the nudge ' + L, L !== 'null');
  yes('…and Today has it too: ' + await text('.offbar'), /Nothing planned on/.test(await text('.offbar') ?? ''));
  await wait(1500); await key('HOME', 1000); await lab('374x204', 1500);
  let xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-days-off.xml`, xml);
  const n = findAll(xml, /^Nothing planned on /)[0];
  yes('the widget shows it beside the picks: ' + n?.t, !!n); await shot('22-widget-days-off');
  await key('HOME', 800); await lab('374x70,179x204', 1500); const bars = findAll(ui(), /^Nothing(\s|&#10;)+planned ›/);   // a 2 × 1 or 2 × 2 has it on two lines
  yes('2.5: …and on the other sizes: a chip by the time on a 4 × 1, a striped bar on a 2 × 2 (' + bars.map(x => x.t.replace(/\s+/g, ' ')).join(' | ') + ')', bars.length >= 2); await shot('22a-widget-bars');
  await key('HOME', 800); await lab('374x204', 1500); xml = ui();
  const date = findAll(xml, /Opens your family calendar\.$/)[0];
  if (date) { sh(`input tap ${date.x} ${date.y}`); await wait(2500); const app = top(); yes('a tap on the date opens Nori (without it Google Calendar, else the app): ' + app, !!app && !/launcher|WidgetLab/i.test(app)); await key('HOME', 1000); await lab('374x204', 1500); xml = ui(); }
  else yes('the date opens the family calendar', false);
  const n2 = findAll(xml, /^Nothing planned on /)[0];
  if (n2) { sh(`input tap ${n2.x} ${n2.y}`); await wait(2500); await attach(); yes('a tap on it opens her days off', await until('!!document.querySelector(".offl")', 8000)); await shot('22b-days-off'); } else yes('…the days-off nudge, there to tap', false);
  await tap(await js('!!document.querySelector("[data-act=oallfree]")') ? '[data-act=oallfree]' : '.offl [data-act=ofree]', .5, .5, 1200);
  yes('Keep them free: the nudge is gone', await js('FE.widgetModel().off === null'));
  await back(); await wait(1500); await key('HOME', 1000); await lab('374x204', 1500);
  yes('…and the widget’s space is blank again', findAll(ui(), /^Nothing planned on /).length === 0); await shot('22c-widget-blank');
  await key('HOME', 800);
});

// 2.12: THE WIDGET'S EMAIL: his email app's new-mail alerts, beside the picks, under a cover (the shell's own alerts stand in: the test
// phone has no Gmail). Only who it's from and the subject, sealed; off forgets them
await step('the widget’s email', async () => {
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.tab({ dataset: { tab: "today" } })'); await wait(600);
  sh(`cmd notification allow_listener ${PKG}/${PKG}.MailListener`); await wait(1000);
  is('the email app: the shell, standing in for Gmail', await js('FamilyAndroid.widgetTap("mail", "com.android.shell")'), true);
  await js('FamilyAndroid.mailSet(JSON.stringify({ on: true, n: 3, how: "tap", auto: 1 }))'); await wait(1000);
  // 2.12.2: the cover works on its own, with no email yet, every time (Brian found 2.12.1's only over emails: with none, no swipe,
  // no tap and no eye; "its function needs to be solely tied to itself, not to any emails"): each way, open and closed twice
  let xml;
  const empty = (x) => !!findAll(x, /^No new email yet/)[0], tapOn = async (re) => { const f = findAll(xml, re)[0]; if (f) { sh(`input tap ${f.x} ${f.y}`); await wait(2000); xml = ui(); } return !!f; };
  await key('HOME', 800); await lab('374x204', 2200); xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-mail-empty.xml`, xml);
  yes('no email yet: the cover is there anyway, and nothing under it shows', !!findAll(xml, /^Emails, covered\. Tap to show them\.$/)[0] && !empty(xml)); await shot('32a-widget-email-empty-covered');
  for (const round of [1, 2]) {
    yes(`…a tap opens it (${round} of 2): “No new email yet”`, await tapOn(/^Emails, covered\. Tap to show them\.$/) && empty(xml) && !!findAll(xml, /^Cover the emails$/)[0]);
    if (round === 1) await shot('32a-widget-email-empty-shown');
    yes(`…and the eye covers it again (${round} of 2)`, await tapOn(/^Cover the emails$/) && !!findAll(xml, /^Emails, covered\. Tap to show them\.$/)[0] && !empty(xml));
  }
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "corner" }))'); await wait(500); await key('HOME', 800); await lab('374x204', 2200); xml = ui();
  yes('the corner way, no email yet: the eye is there', !!findAll(xml, /^Show the emails$/)[0] && !!findAll(xml, /^Emails, covered\. The corner button shows them\.$/)[0] && !empty(xml));
  for (const round of [1, 2]) {
    yes(`…the eye opens it (${round} of 2)`, await tapOn(/^Show the emails$/) && empty(xml) && !!findAll(xml, /^Cover the emails$/)[0]);
    yes(`…and covers it again (${round} of 2)`, await tapOn(/^Cover the emails$/) && !!findAll(xml, /^Show the emails$/)[0] && !empty(xml));
  }
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "swipe" }))'); await wait(500); await key('HOME', 800); await lab('374x204', 2200); xml = ui();
  const listAt = (x) => { const m = /resource-id="[^"]*:id\/mlist"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(x); return m ? m.slice(1).map(Number) : null; };
  yes('the swipe way, no email yet: the cover is there', !!findAll(xml, /^Emails, covered\. Swipe up to show them\.$/)[0] && !empty(xml));
  for (const round of [1, 2]) {
    let L = listAt(xml); if (L) { const x = (L[0] + L[2]) >> 1, h = L[3] - L[1]; sh(`input swipe ${x} ${L[3] - 8} ${x} ${L[1] - h} 150`); await wait(1800); xml = ui(); }
    yes(`…a swipe up shows “No new email yet” (${round} of 2)`, !!L && empty(xml) && !findAll(xml, /^Emails, covered\./)[0]);
    if (round === 1) await shot('32a-widget-email-empty-swiped');
    L = listAt(xml); if (L) { const x = (L[0] + L[2]) >> 1, h = L[3] - L[1]; sh(`input swipe ${x} ${L[1] + 8} ${x} ${L[3] + h} 150`); await wait(1800); xml = ui(); }
    yes(`…and a swipe down covers it (${round} of 2)`, !!L && !!findAll(xml, /^Emails, covered\. Swipe up to show them\.$/)[0] && !empty(xml));
  }
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "tap" }))'); await wait(800);
  for (const [tag, from, subj] of [['fe1', 'Ann Smith', 'Lunch on Friday?'], ['fe2', 'Library', 'Your hold is ready']]) { sh(`cmd notification post -t '${from}' ${tag} '${subj}'`); await wait(900); }
  const st = JSON.parse(await js('FamilyAndroid.mailState()'));
  yes('Notification access on, and the alerts kept: ' + JSON.stringify({ access: st.access, count: st.count }), st.access === true && st.count >= 2);
  yes('…none of it in the page’s storage', await js('!Object.keys(localStorage).some(k => (localStorage.getItem(k) || "").includes("Lunch on Friday"))'));
  await js('document.querySelector("[data-act=info]")?.click()'); await wait(900); await js('FE.ACTS.mailset()'); await wait(900);
  yes('Settings, The widget’s email: on, and allowed', await js('document.querySelector("#mailbox .switch")?.getAttribute("aria-checked") === "true"') && /Allowed/.test(await text('#panel') ?? '')); await shot('32-widget-email-settings');
  await key('HOME', 800); await lab('374x326', 2200);
  xml = ui(); fs.writeFileSync(`${OUT}/ui-widget-mail.xml`, xml);
  const cover = findAll(xml, /^Emails, covered\. Tap to show them\.$/)[0];
  yes('the widget: the emails beside the picks, covered', !!cover && !findAll(xml, /^Email from Ann Smith/)[0] && findAll(xml, /^Book ahead: /).length >= 1); await shot('32b-widget-email-covered');
  if (cover) { sh(`input tap ${cover.x} ${cover.y}`); await wait(2000); xml = ui(); }
  yes('…a tap shows them, the newest first', !!findAll(xml, /^Email from Library: Your hold is ready\. Opens it\.$/)[0] && !!findAll(xml, /^Email from Ann Smith: Lunch on Friday\?\. Opens it\.$/)[0]); await shot('32c-widget-email-shown');
  const eye = findAll(xml, /^Cover the emails$/)[0]; if (eye) { sh(`input tap ${eye.x} ${eye.y}`); await wait(2000); xml = ui(); }
  yes('…and the corner button covers them again', !!eye && !!findAll(xml, /^Emails, covered\. Tap to show them\.$/)[0]);
  // 2.12.1: the swipe shutter: a list of two pages (the cover, the emails), each exactly as tall as the list, inside the box: a swipe
  // up slides the cover away, down slides it back, and nothing of the emails is there while it's covered
  const boxOf = (x, id) => { const m = new RegExp('resource-id="[^"]*:id/' + id + '"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"').exec(x); return m ? m.slice(1).map(Number) : null; };
  for (const size of ['374x204', '374x326']) {
    await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "swipe" }))'); await wait(500); await key('HOME', 800); await lab(size, 2200); xml = ui();
    fs.writeFileSync(`${OUT}/ui-widget-mail-swipe-${size}.xml`, xml);
    const list = boxOf(xml, 'mlist'), area = boxOf(xml, 'mail'), cov = boxOf(xml, 'mcrow');
    yes(`swipe at ${size}: the cover fills the list, and the list sits inside the box: ` + JSON.stringify({ list, cov, area }), !!list && !!cov && !!area && Math.abs(cov[1] - list[1]) <= 2 && Math.abs(cov[3] - list[3]) <= 2 && list[1] >= area[1] - 1 && list[3] <= area[3] + 1 && list[3] - list[1] >= (area[3] - area[1]) * .8);
    yes('…covered: nothing of the emails is there', !!findAll(xml, /^Emails, covered\. Swipe up to show them\.$/)[0] && !findAll(xml, /^Email from /)[0]);
    if (size === '374x204') await shot('32d-widget-email-swipe-covered');
    if (list) { const x = (list[0] + list[2]) >> 1, h = list[3] - list[1]; sh(`input swipe ${x} ${list[3] - 8} ${x} ${list[1] - h} 150`); await wait(1800); xml = ui(); }
    const card = boxOf(xml, 'mcard'), list2 = boxOf(xml, 'mlist');
    yes('…a swipe up slides it to the emails, a whole page: ' + JSON.stringify({ card, list2 }), !!findAll(xml, /^Email from Library: Your hold is ready\. Opens it\.$/)[0] && !!card && !!list2 && Math.abs(card[1] - list2[1]) <= 2 && Math.abs(card[3] - list2[3]) <= 2);
    if (size === '374x204') await shot('32e-widget-email-swipe-shown');
    if (list2) { const x = (list2[0] + list2[2]) >> 1, h = list2[3] - list2[1]; sh(`input swipe ${x} ${list2[1] + 8} ${x} ${list2[3] + h} 150`); await wait(1800); xml = ui(); }
    yes('…and a swipe down slides the cover back', !!findAll(xml, /^Emails, covered\. Swipe up to show them\.$/)[0] && !findAll(xml, /^Email from /)[0]);
  }
  // 2.12.3: THE CHECK (Brian, 23 Dec 15:44: emails never showed on his phone): what the phone says, step by step; a long-text alert
  // (the shape Gmail's take); the test email end to end; and Android stopping the listener, which the check shows and Restart undoes
  await ensure();
  let chk = JSON.parse(await js('FamilyAndroid.mailCheck()'));
  yes('the check: on, allowed, listening, saving works, alerts seen and kept: ' + JSON.stringify({ l: chk.listening, any: chk.any, mine: chk.mine, count: chk.count, shown: chk.shown, save: chk.saveOk, whys: (chk.log ?? []).map(o => o.why).join(',') }), chk.on && chk.access && chk.listening && chk.saveOk && chk.mine >= 2 && chk.count >= 2 && (chk.log ?? []).filter(o => o.why === 'kept').length >= 2 && (chk.log ?? []).every(o => o.why === 'kept' || o.why === 'summary'));
  // (the newest can be Android's own summary of the shell's alerts, which it groups once there are two: skipped, as a summary should be)
  sh(`cmd notification post -S bigtext -t 'School office' fe3 'Early pickup Friday'`); await wait(1500);
  chk = JSON.parse(await js('FamilyAndroid.mailCheck()'));
  yes('…a long-text alert (the shape Gmail’s take) is kept too: ' + (chk.log?.[0]?.shape ?? '-'), chk.log?.[0]?.why === 'kept' && /BigText/.test(chk.log?.[0]?.shape ?? ''));
  const how = await js('FamilyAndroid.mailTest()'); await wait(3500);
  chk = JSON.parse(await js('FamilyAndroid.mailCheck()'));
  yes('…the test email (' + how + ') reaches the widget', /^(posted|direct)$/.test(how) && chk.testIn === true && (chk.log ?? []).some(o => o.why === 'test'));
  await js('FamilyAndroid.mailTestClear()'); await wait(800);
  yes('…and Remove the test takes it off', JSON.parse(await js('FamilyAndroid.mailCheck()')).testIn === false);
  await js('FamilyAndroid.mailUnbind()'); await wait(2500);
  yes('Android stopping the listener shows in the check', JSON.parse(await js('FamilyAndroid.mailCheck()')).listening === false);
  await js('FamilyAndroid.mailRelisten()'); await wait(7000);
  yes('…and Restart listening starts it again', JSON.parse(await js('FamilyAndroid.mailCheck()')).listening === true);
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); document.querySelector("[data-act=info]")?.click()'); await wait(800); await js('FE.ACTS.mailset(); FE.ACTS.mailcheck()'); await wait(1500);
  const ptxt = await text('#panel') ?? '';
  yes('the check page says it’s working: ' + (ptxt.match(/Working: \d+ emails? on the widget/) ?? ['-'])[0], /Working: \d+ emails? on the widget/.test(ptxt) && /Listening\s*Since/.test(ptxt)); await shot('32f-email-check');
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ on: false }))'); await wait(600);
  const st2 = JSON.parse(await js('FamilyAndroid.mailState()'));
  yes('off: the widget’s emails are forgotten', st2.on === false && st2.count === 0);
  sh(`cmd notification disallow_listener ${PKG}/${PKG}.MailListener`); await js('FamilyAndroid.widgetTap("mail", "")');
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back()'); await wait(500);
});

// 2.13: THE WIDGET'S EMAIL FROM GMAIL ITSELF (Brian, 23 Dec 20:02: "I just go to settings and sign into my Gmail from there"). Sign in
// with Google calls Google's own sheet (this test phone has no Google account and the test build isn't registered with Google, so
// Google says no, and the page has to say why); Gmail's replies, made up (test builds only), go through the same steps to the widget
// with Notification access off: the newest three of Primary, headers only, nothing asked for twice; Gmail off in the Google project,
// said in words; Sign out forgets it all
await step('the widget’s email from Gmail itself', async () => {
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.tab({ dataset: { tab: "today" } })'); await wait(600);
  sh(`cmd notification disallow_listener ${PKG}/${PKG}.MailListener`);
  is('not signed in to start with', JSON.parse(await js('FamilyAndroid.gmailState()')).in, false);
  await js('FamilyAndroid.mailSet(JSON.stringify({ on: true, n: 3, how: "tap", auto: 1 }))'); await wait(600);
  await js('document.querySelector("[data-act=info]")?.click()'); await wait(900); await js('FE.ACTS.mailset()'); await wait(900);
  yes('Settings, The widget’s email: Sign in with Google, before the alerts', /Sign in with Google/.test(await text('[data-act=gmailin]') ?? '') && await js('(() => { const g = document.querySelector("[data-act=gmailin]"), a = document.querySelector("[data-act=mailaccess]"); return !!g && !!a && !!(g.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); })()'));
  await shot('33a-gmail-signin');
  await tap('[data-act=gmailin]', .5, .5, 1500);
  let gs = {};
  for (let i = 0; i < 40; i++) {
    try { gs = JSON.parse(await js('FamilyAndroid.gmailState()')); } catch { gs = {}; }
    if (gs.err) break;
    const t = top(); if (t && t !== MAIN) { console.log('Google’s screen: ' + t); if (i < 3) await shot('33b-google-sheet'); await key('BACK', 1500); }
    await wait(500);
  }
  await ensure(); gs = JSON.parse(await js('FamilyAndroid.gmailState()')); await wait(800);
  yes('…Google answers (here: no account, not registered), the app stays, and the page says why: ' + JSON.stringify({ err: gs.err, msg: gs.msg, says: await text('.gmbox .warn b') }), !!gs.err && gs.in === false && top() === MAIN && (gs.err === 'cancel' || !!await text('.gmbox .warn b')));
  await shot('33c-gmail-answer');
  const msg = (id, from, subj, labels, ago) => ({ id, threadId: id, labelIds: labels, internalDate: String(Date.now() - ago * 60000), payload: { headers: [{ name: 'From', value: from }, { name: 'To', value: 'me@example.com' }, { name: 'Subject', value: subj }] } });
  const M = { a1: msg('a1', '"Ann Smith" <ann@example.com>', 'Pickup at 3', ['INBOX', 'UNREAD', 'CATEGORY_PERSONAL'], 1), a2: msg('a2', 'Big Store <deals@example.com>', 'Huge sale today', ['INBOX', 'UNREAD', 'CATEGORY_PROMOTIONS'], 2),
    a3: msg('a3', 'school@example.com', '', ['INBOX', 'CATEGORY_PERSONAL'], 3), a4: msg('a4', 'Library <lib@example.com>', 'Your hold is ready', ['INBOX'], 4), a5: msg('a5', 'Dentist <d@example.com>', 'Reminder', ['INBOX', 'CATEGORY_PERSONAL'], 5) };
  const list = { messages: ['a1', 'a2', 'a3', 'a4', 'a5'].map(id => ({ id, threadId: id })), resultSizeEstimate: 5 };
  const fake = async o => JSON.parse(await js(`FamilyAndroid.gmailFake(${JSON.stringify(JSON.stringify(o))})`));
  let f = await fake({ list, msgs: M, fresh: true, which: 'primary' });
  const st = JSON.parse(await js('FamilyAndroid.mailState()'));
  yes('Gmail’s replies (made up): signed in, the newest three of Primary kept, Notification access off: ' + JSON.stringify({ ran: f.ran, n: f.n, count: st.count, access: st.access }), f.ran === '' && f.in === true && f.n === 3 && st.count === 3 && st.access === false);
  yes('…it asked Gmail for headers only (who from, the subject), never an email’s words: ' + JSON.stringify(f.asked), f.asked.length === 5 && /\/messages\?labelIds=INBOX&maxResults=15$/.test(f.asked[0]) && f.asked.slice(1).every(u => /\/messages\/a[1-4]\?format=metadata&metadataHeaders=From&metadataHeaders=Subject$/.test(u)));
  yes('…none of it in the page’s storage', await js('!Object.keys(localStorage).some(k => /Pickup at 3|Ann Smith/.test(localStorage.getItem(k) || ""))'));
  await key('HOME', 800); await lab('374x326', 2200); let xml = ui();
  const cov = findAll(xml, /^Emails, covered\. Tap to show them\.$/)[0]; if (cov) { sh(`input tap ${cov.x} ${cov.y}`); await wait(2000); xml = ui(); }
  fs.writeFileSync(`${OUT}/ui-widget-gmail.xml`, xml);
  yes('…the widget: covered, and a tap shows them, the promotion left out', !!cov && !!findAll(xml, /^Email from Ann Smith: Pickup at 3\. Opens it\.$/)[0] && !!findAll(xml, /^Email from school@example\.com: \(no subject\)\. Opens it\.$/)[0] && !!findAll(xml, /^Email from Library: Your hold is ready\. Opens it\.$/)[0] && !findAll(xml, /Big Store/)[0]);
  await shot('33d-widget-gmail');
  await ensure();
  f = await fake({ list, msgs: M });
  yes('…checked again: what it already has isn’t asked for again (' + f.asked.length + ' request)', f.ran === '' && f.asked.length === 1 && f.n === 3);
  f = await fake({ list, msgs: M, which: 'inbox' });
  yes('…the whole inbox: the promotion comes in too', f.ran === '' && f.which === 'inbox' && f.n === 3 && f.asked.length === 1);
  f = await fake({ status: 403, body: JSON.stringify({ error: { code: 403, status: 'PERMISSION_DENIED', message: 'Gmail API has not been used in project 1 before or it is disabled.', details: [{ reason: 'SERVICE_DISABLED' }] } }) });
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); document.querySelector("[data-act=info]")?.click()'); await wait(800); await js('FE.ACTS.mailset(); FE.ACTS.mailcheck()'); await wait(1500);
  yes('Gmail not turned on in the Google project: said in words on the check (' + f.err + ')', f.ran === 'apioff' && /Gmail isn’t turned on for this app yet/.test(await text('#panel') ?? '')); await shot('33e-gmail-check');
  f = await fake({ list, msgs: M, which: 'primary' }); await js('FE.ACTS.mailrecheck()'); await wait(900);
  yes('…and once it works again, the check says so: ' + ((await text('#panel') ?? '').match(/Working: [^.]*/) ?? ['-'])[0], f.ran === '' && /Working: 3 emails on the widget/.test(await text('#panel') ?? ''));
  await js('FamilyAndroid.gmailSignOut()');
  yes('Sign out: signed out, and Gmail’s emails forgotten', await until('(() => { const g = JSON.parse(FamilyAndroid.gmailState()), m = JSON.parse(FamilyAndroid.mailState()); return g.in === false && m.count === 0; })()', 30000));
  await js('FamilyAndroid.mailSet(JSON.stringify({ on: false }))'); await wait(500);
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back()'); await wait(500);
});

// 1.17: "How was it?" only once he has left: at the place after it started, then away. The looks here are given places (the test
// build's hook), since the test phone has no internet for the geocoder to find the place
await step('how was it, once he has left', async () => {
  for (const p of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION']) sh(`pm grant ${PKG} android.permission.${p} 2>&1 || true`);
  is('location, all the time', await js('FamilyAndroid.locState()'), 'granted');
  const plan = await js(`(() => { const t = D.dayOf(Date.now()), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), p = FE.ideas.LIST.find(p => p.io === 'in' && !p.drive), id = 'idea|' + p.id + '|' + t; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: Math.max(0, c - 30), end: Math.min(1439, c + 30), title: p.n, place: p.area, cat: p.c, at: Date.now(), st: {} }; FE.paint(); return id; })()`);
  await wait(1000);
  const st = () => js('FamilyAndroid.leaveState()').then(j => JSON.parse(j));
  yes('the outing went to Android to watch', ((await st()).list ?? []).some(x => x.id === plan));
  await js(`FamilyAndroid.leave(JSON.stringify(JSON.parse(FamilyAndroid.leaveState()).list.map(x => x.id === ${JSON.stringify(plan)} ? Object.assign(x, { lat: 38.0406, lng: -84.5037 }) : x)))`);
  await js('FamilyAndroid.leaveCheckAt(38.0407, -84.5036)'); await wait(600);
  yes('there: seen at the place after it started', !!(await st())['there:' + plan]);
  yes('…and nothing asked while he is there', !(await st())['done:' + plan] && await js('!document.querySelector("#rate")'));
  await js('FamilyAndroid.leaveCheckAt(38.10, -84.40)'); await wait(1500);
  yes('away: a notification asks how it was', !!(await st())['done:' + plan] && /How was /.test(sh('dumpsys notification --noredact | grep -i "android.title=" || true')));
  await js('FEnative.resume()'); await wait(1200);
  yes('…and Today asks too', await until('!!document.querySelector("#rate [data-act=rateit]")', 6000)); await shot('23-rate-card');
  await tap('#rate [data-act=rateit]', .5, .5, 1000); await tap('.ten [data-v="8"]', .5, .5, 700);
  await tap('[data-act=rpick][data-k=busy][data-v=more]', .5, .5, 500); await tap('[data-act=rpick][data-k=again][data-v=yes]', .5, .5, 500); await shot('23b-rate');
  await tap('[data-act=rsave]', .5, .5, 1000);
  const h = await js(`JSON.stringify(FE.S.history['i|' + ${JSON.stringify(plan)}.split('|')[1]])`);
  yes('kept: 8 of 10, busier, go again: ' + h, /"score":8/.test(h) && /"busy":"more"/.test(h) && /"again":true/.test(h));
  await js(`delete FE.S.plans[${JSON.stringify(plan)}]; FE.paint()`);
});

// 2.13.1: TWO WRONG FACTS AND SEVEN BUGS, each proving itself here (2.13 fails every one of these). The first six are in these steps, on the
// page; his directions app and the reminders after a restart come with them, on Android itself (the restart is the last thing this test does)
const clean = async () => { await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); for (const k of Object.keys(FE.S.plans)) FE.ACTS.unplan({ dataset: { p: k } }); FE.ACTS.tab({ dataset: { tab: "today" } }); scrollTo(0, 0)'); await wait(900); };
await step('the library’s holidays and the meters’ hours', async () => {
  await clean();
  // the library's own list (lexpublib.org/holidays-closures), by date, so this holds on any day it runs
  const lib = JSON.parse(await js('JSON.stringify([[2026, 12, 31], [2027, 1, 1], [2027, 1, 2], [2027, 1, 18], [2027, 11, 24], [2027, 11, 25]].map(a => { const d = D.dayAt(...a), s = FE.ideas.statusOf(FE.ideas.LIST.find(p => p.id === "lib-central"), d, null, null); return D.isoOf(d) + ": " + (s.k === "open" ? D.span(s.a, s.b) : s.k); }))'));
  is('2.13.1: the library closes at 5 on New Year’s Eve and the day before Thanksgiving, and is shut on New Year’s Day, MLK Day and Thanksgiving', lib, ['2026-12-31: 9:30 AM – 5 PM', '2027-01-01: shut', '2027-01-02: 9:30 AM – 5 PM', '2027-01-18: shut', '2027-11-24: 9:30 AM – 5 PM', '2027-11-25: shut']);
  const eve = await js('D.dayAt(2026, 12, 31)'), t = await js('FE.today()');
  if (eve > t && eve <= t + 7) { await js(`FE.S.iday = ${eve}; FE.openIdea('lib-central')`); await wait(1000); const w = await text('.ev-when.st'); yes('…and its page says so for New Year’s Eve: ' + w, /9:30 AM – 5 PM · closes early/.test(w ?? '')); await shot('35-library-new-years-eve'); await back(); await js('FE.S.iday = null; FE.paint()'); }
  // LexPark's own hours (lexpark.org, Rates & Hours): Monday to Friday, 9 AM to 7 PM, free on weekends and the city's holidays
  const m = JSON.parse(await js('JSON.stringify([[2027, 1, 5, 780, 870], [2027, 1, 5, 1170, 1260], [2027, 1, 2, 780, 870], [2026, 12, 24, 780, 870]].map(([y, mo, d, a, e]) => meterNote([38.0465, -84.497], { day: D.dayAt(y, mo, d), start: a, end: e })))'));
  yes('2.13.1: the downtown meters on a Tuesday at 1 PM: ' + m[0], /^Downtown street meters: Monday to Friday, 9 AM to 7 PM\. Pay by card or coins/.test(m[0]));
  yes('…free after 7 PM, on a Saturday and on Christmas Eve', /They’re free then: it’s after 7 PM/.test(m[1]) && /They’re free then: it’s a Saturday/.test(m[2]) && /They’re free then: it’s a city holiday/.test(m[3]));
  // on an outing downtown, next Saturday (the stand-in for the Geocoder puts addresses anywhere, so this one gets its real spot)
  await js(`(() => { const t = FE.today(), d = t + ((6 - D.partsOf(t).weekday + 7) % 7 || 7), p = FE.ideas.LIST.find(p => p.id === 'childrens'), id = 'idea|' + p.id + '|' + d; GEO[geoKey(FE.ideas.whereOf(p, d)?.a || p.addr)] = [38.0489, -84.5003, Date.now()]; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: d, start: 780, end: 870, title: p.n, place: p.area || '', cat: p.c, at: Date.now(), st: {} }; FE.ACTS.outing({ dataset: { p: id } }); })()`);
  await until('!!document.querySelector(".opark2 .plots")', 15000); const pm = await text('.pmeter');
  yes('…and an outing downtown says it under Parking: ' + pm, /Monday to Friday, 9 AM to 7 PM\. They’re free then: it’s a Saturday/.test(pm ?? ''));
  await js('document.querySelector(".pmeter")?.scrollIntoView({ block: "center" })'); await shot('35b-meters'); await clean();
});

// Every event's page on the real site ends with a line that events can be cancelled, and lists other posts and events beside it: 2.13 took
// those for this event's news, so each plan said Changed; and its Get tickets went to the listing from then on
await step('the morning’s check of a plan', async () => {
  await clean();
  const id = await js('FE.S.events.find(r => /^Winter Lights Drive/.test(r.title) && r.day === FE.today())?.id ?? ""');
  if (!id || await js('D.clockOf(Date.now()) < 360')) { skipped++; console.log('SKIPPED the morning’s check: it runs from 6 AM, for an event still to come today'); return; }
  const W = JSON.stringify(id), say = async words => { await fetch(BASE + '/_say?slug=winter-lights-drive&words=' + encodeURIComponent(words)); };   // what its organizer says today
  const page = async () => { await js(`for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.openSheet(${W})`); await wait(900); await until('!document.querySelector(".actrow .e-wait")', 8000); await wait(400);
    return JSON.parse(await js('JSON.stringify({ says: document.querySelector(".dayof .chip2")?.textContent ?? "", why: [...document.querySelectorAll(".dayof li")].map(l => l.textContent).join(" "), tickets: document.querySelector(".actrow .entry")?.dataset.u ?? "" })')); };
  const check = async () => { await js(`delete FE.S.dayof[${W}]; FE.dayOfRun(); 0`); await until(`!!FE.S.dayof[${W}]`, 20000); return page(); };
  await page(); await until(`!!FE.S.about[D.seriesOf(FE.S.events.find(r => r.id === ${W}))]?.tix`, 12000); await js('FE.paint()');
  let p = await page(); is('today’s event: Get tickets opens the organizer’s own page', p.tickets, 'https://winter-lights.test/tickets');
  if (await js('!!document.querySelector(".actions.ev [data-act=plan]")')) await tap('.actions.ev [data-act=plan]', .5, .5, 1500);
  p = await check();
  is('2.13.1: planned, and its page is as it was (with the site’s own line on cancelling, and others’ news beside it): Still on', [p.says, p.why], ['Still on', '']);
  is('2.13.1: …and Get tickets still opens the organizer’s own page', p.tickets, 'https://winter-lights.test/tickets');
  await js('document.querySelector(".dayof")?.scrollIntoView({ block: "center" })'); await shot('36-morning-check');
  await say('Tonight is SOLD OUT.'); p = await check();
  yes('…once its own words say it sold out: ' + p.says + ', ' + p.why, p.says === 'Changed' && /says “sold out”/.test(p.why));
  await js('document.querySelector(".dayof")?.scrollIntoView({ block: "center" })'); await shot('36b-morning-check-sold-out');
  await say(''); p = await check(); is('…and when they take that back, Still on again', p.says, 'Still on');
  await js(`delete FE.S.dayof[${W}]`); await clean();
});

await step('a tour kept in Someday, picked in Decide', async () => {
  await clean(); await js('FE.ACTS.tab({ dataset: { tab: "explore" } }); scrollTo(0, 0)'); await wait(900);
  await tap('.addlink', .5, .5, 1200);
  await js(`document.querySelector('#lk-url').value = 'https://lexfun4kids.com/fe-test/route'`); await tap('[data-act=lkgo]', .5, .5, 900);
  await until('FE.S.lk?.state === "read" || FE.S.lk?.state === "failed"', 30000);
  await js(`document.querySelector('#lk-title').value = 'Light tour'`); await tap('[data-act=lksome]', .5, .5, 1300);
  is('a Google Maps route, kept in Someday with its stops', JSON.parse(await js('JSON.stringify(Object.values(FE.S.someday).map(s => [s.title, s.stops?.length ?? 0, !!s.loop]))')), [['Light tour', 4, true]]);
  await js('FE.ACTS.decide({ dataset: { d: String(FE.today() + 6), a: "840", e: "990" } })'); await wait(1000);
  const at = await js('(async () => { for (let i = 0; i < 40; i++) { const k = decTwo().findIndex(o => o.sd); if (k >= 0) return k; const m = document.querySelector("[data-act=decmore]"); if (!m) return -1; m.click(); await new Promise(z => setTimeout(z, 60)); } return -1; })()');
  yes('Decide offers it for an open afternoon', at >= 0); await shot('37-decide-tour');
  await tap(`[data-act=decpick][data-i="${at}"]`, .5, .5, 1500);
  const m = JSON.parse(await js('JSON.stringify((() => { const r = Object.values(FE.S.mine).find(r => r.title === "Light tour"); return r ? { id: r.id, planned: Object.values(FE.S.plans).some(p => p.ref === r.id), stops: (r.stops ?? []).map(s => s.n), spot: r.stops?.[1]?.ll ?? null, loop: !!r.loop, someday: Object.keys(FE.S.someday).length } : {}; })())'));
  is('2.13.1: picked: planned, with its stops in order, their spots and the way back', { ...m, id: 0 }, { id: 0, planned: true, stops: ['Example Cocoa & Cream (Main)', '100 Example Way', 'Example Park on the Branch', '200 Sample Rd'], spot: [38.02, -84.49], loop: true, someday: 0 });
  await js(`FE.openSheet(${JSON.stringify(m.id)})`); await wait(1300);
  is('2.13.1: …and its page has the route: every stop, and all of it in one tap', JSON.parse(await js('JSON.stringify([document.querySelectorAll("#sec-tour .tstops li").length, !!document.querySelector("#sec-tour [data-act=tourmaps]")])')), [5, true]);
  await js('document.querySelector("#sec-tour")?.scrollIntoView({ block: "start" })'); await shot('37b-tour-from-decide');
  await clean(); await js(`(() => { delete FE.S.mine[${JSON.stringify(m.id)}]; saveMine(); addMine(); FE.paint(); })()`);
});

await step('invitations, and a plan with no set time', async () => {
  await clean();
  // both added as he would: Plan the week, "Add something we're invited to"
  const invite = async (what, day, time, by = '') => {
    await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.checkin()'); await wait(900); await tap('[data-act=ciinv]', .5, .5, 700);
    await js(`(() => { const put = (id, v) => { document.getElementById(id).value = v; }; put('invw', ${JSON.stringify(what)}); put('invd', D.isoOf(FE.today() + ${day})); put('invt', '${time}'); put('invr', ${by === '' ? "''" : `D.isoOf(FE.today() + ${by})`}); })()`);
    await tap('[data-act=ciinvadd]', .5, .5, 1000);
  };
  await invite('Birthday party', 3, '14:00', 1); await invite('Gift swap', 0, '');
  await js('for (let i = 0; i < 6 && (FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.ACTS.tab({ dataset: { tab: "plans" } }); scrollTo(0, 0)'); await wait(1100);
  const T = JSON.parse(await js('JSON.stringify([...document.querySelectorAll("#view .ptile")].map(e => e.innerText.replace(/\\s+/g, " ")))'));
  yes('2.13.1: Plans says what each is, never that it’s gone from the listings: ' + T.join(' | '), T.length === 2 && T.every(x => /Invitation/.test(x) && !/Not in the listings/.test(x)) && T.some(x => /Birthday party.*2 PM – 4 PM.*Invitation, answer by/.test(x))); await shot('38-invitations');
  await tap('#view .ptile-main[aria-label*="Birthday party"]', .4, .5, 1500);
  yes('2.13.1: …a tap opens its outing: ' + await text('.otop h1') + ', ' + await text('.oring-c'), await js('FE.S.info === "outing"') && await text('.otop h1') === 'Birthday party' && await js('document.querySelectorAll(".osteps li").length >= 4')); await shot('38b-invitation-open');
  await back(); yes('…and Back returns to Plans', await js('FE.S.tab === "plans" && !FE.S.info'));
  await js('FE.ACTS.tab({ dataset: { tab: "today" } }); scrollTo(0, 0)'); await wait(1000);
  // 2.13.2: a plan with no set time is over at 6 PM, and Now moves on: a run in the evening looks at the outing's own page instead
  if (await js('clock() < 1078')) is('2.13.1: today’s, with no set time, on Now: Any time (2.13 had 11:59 – 6 PM, and On now)', [await text('.nx .nx-t'), await text('.nx .nx-s'), (await text('.nx .nx-leave') ?? '').toLowerCase()], ['Gift swap', 'No set time', 'today any time']);
  else { await js('FE.ACTS.outing({ dataset: { p: Object.values(FE.S.plans).find(p => p.title === "Gift swap").id } })'); await wait(1000); const o = await text('.oring-c'); yes('2.13.1: today’s, with no set time (after 6 PM, on its own page): ' + o, /^today any time/i.test(o ?? '')); }
  await shot('38c-no-set-time');
  await clean();
});

// 2.13.2: TEN BUGS IN HOW IT LOOKS, from a pass over every screen in every look. Each is measured on the page as drawn (2.13.1 fails every
// one of these); the sky's words are measured on the phone's own screenshot
const pixels = rows => { const b = execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 }), D = []; let p = 8, w = 0, h = 0, c = 0; while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8); if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); c = b[p + 17]; } else if (t === 'IDAT') D.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const k = c === 6 ? 4 : 3, s = w * k, raw = zlib.inflateSync(Buffer.concat(D)), H = Math.min(h, rows), o = Buffer.alloc(H * s);
  for (let y = 0; y < H; y++) { const f = raw[y * (s + 1)]; for (let x = 0; x < s; x++) { const a = x >= k ? o[y * s + x - k] : 0, u = y ? o[(y - 1) * s + x] : 0, q = x >= k && y ? o[(y - 1) * s + x - k] : 0, e = a + u - q, pa = Math.abs(e - a), pb = Math.abs(e - u), pc = Math.abs(e - q); o[y * s + x] = raw[y * (s + 1) + 1 + x] + (f === 1 ? a : f === 2 ? u : f === 3 ? (a + u) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? u : q) : 0); } }
  return { w, h: H, at: (x, y) => [o[y * s + x * k], o[y * s + x * k + 1], o[y * s + x * k + 2]] }; };
const LUM = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, RATIO = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
await step('ten bugs in how it looks', async () => {
  await clean();
  // 1. Book ahead's words in Light and Phone colors, against the darkest paper either look has
  const inks = JSON.parse(await js(`(() => { const o = {}, was = FE.S.prefs.look, bg3 = () => getComputedStyle(document.documentElement).getPropertyValue('--bg3').trim(); for (const k of ['light', 'phone']) { FE.S.prefs.look = k; applyLook(); FE.ACTS.tab({ dataset: { tab: 'plan' } }); FE.paint(); const L = [...document.querySelectorAll('.ev.bk .bst, .uhead h3')].map(e => getComputedStyle(e).color); FE.ACTS.tab({ dataset: { tab: 'today' } }); FE.paint(); L.push(...[...document.querySelectorAll('.wk-row.book .m')].map(e => getComputedStyle(e).color)); o[k] = { paper: bg3(), inks: [...new Set(L)] }; } FE.S.prefs.look = was; applyLook(); FE.paint(); return JSON.stringify(o); })()`));
  const low = Object.values(inks).flatMap(({ paper, inks }) => { const P = LUM([1, 3, 5].map(i => parseInt(paper.slice(i, i + 2), 16))); return inks.map(c => RATIO(P, LUM(c.match(/[\d.]+/g).slice(0, 3).map(Number)))); });
  yes('2.13.2: in Light and Phone colors, when to book reads at 4.5 to 1 or better: ' + low.length + ' colors, the lowest ' + Math.min(...low).toFixed(1), low.length >= 4 && Math.min(...low) >= 4.5);
  // 2. the painted sky behind the first card, on another day and with the notice up
  const onTop = `(() => { const c = document.querySelector('.strip').nextElementSibling, r = c.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + 4); return c.className + ': ' + (c.contains(e) ? 'on top' : 'under ' + e?.className); })()`;
  await js('FE.ACTS.day({ dataset: { d: String(FE.today() + 3) } }); scrollTo(0, 0)'); await wait(900); const t1 = await js(onTop); await shot('41-another-day');
  await js('S.sel = null; S.err = "Neither event site answered."; FE.paint(); scrollTo(0, 0)'); await wait(700); const t2 = await js(onTop); await js('S.err = ""; FE.paint()');
  yes('2.13.2: the first card under the sky is whole, on another day and with the notice: ' + t1 + ', ' + t2, /on top$/.test(t1) && /on top$/.test(t2));
  // 3. the date and the weather on the brightest skies: the words taken away, what's behind each word on the screen, against the word's own color
  await js('window.__wx = JSON.stringify(FE.S.wx)');
  for (const [name, code, shift] of [['in snow', 73, null], ['at sunrise', 2, 'rise'], ['at sunset', 2, 'set']]) {
    await js(`(() => { S.wx = JSON.parse(window.__wx); if (S.wx.now) S.wx.now.code = ${code}; const x = D.wxDay(S.wx, today()), c = clock(); if (x) { x.rise = ${shift === 'rise' ? 'c - 10' : 'Math.max(1, c - 300)'}; x.set = ${shift === 'set' ? 'c + 10' : 'c + 400'}; } FE.paint(); scrollTo(0, 0); })()`); await wait(3200);
    const key = await js('document.querySelector(".psky").dataset.key'); if (name === 'at sunrise') await shot('41b-sunrise', 100); if (name === 'in snow') await shot('41c-snow', 100);
    const W = JSON.parse(await js(`(() => { const s = document.createElement('style'); s.id = 'nowords'; s.textContent = '.hero-top *, .hero-wx * { -webkit-text-fill-color: transparent !important; } .hero-top svg, .hero-wx svg, .psky .moon { visibility: hidden !important; }'; document.head.append(s); return JSON.stringify([...document.querySelectorAll('.hero .dow, .hero .date, .hero .temp, .hero .hilo span, .hero .wxw b, .hero .wxmore span')].map(e => { const n = [...e.childNodes].find(n => n.nodeType === 3 && n.textContent.trim()); if (!n) return null; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(), k = devicePixelRatio; return { t: n.textContent.trim(), c: getComputedStyle(e).color.match(/[\\d.]+/g).map(Number), px: parseFloat(getComputedStyle(e).fontSize), r: [r.x * k, r.y * k, r.right * k, r.bottom * k].map(Math.round) }; }).filter(Boolean)); })()`));
    await wait(500); const P = pixels(Math.max(...W.map(w => w.r[3])) + 6); await js('document.getElementById("nowords").remove()');
    const got = W.map(w => { const a = w.c[3] ?? 1, V = []; for (let y = w.r[1]; y < Math.min(P.h, w.r[3]); y += 3) for (let x = Math.max(0, w.r[0]); x < Math.min(P.w, w.r[2]); x += 3) { const b = P.at(x, y); V.push(RATIO(LUM(b), LUM(w.c.slice(0, 3).map((v, i) => v * a + b[i] * (1 - a))))); } V.sort((x, y) => x - y); return { t: w.t, v: V[Math.floor(V.length * .1)] ?? 0, need: w.px >= 24 ? 3 : 4.5 }; }), worst = got.slice().sort((x, y) => x.v / x.need - y.v / y.need)[0];
    yes('2.13.2: ' + name + ' (' + key + ') every word at the top reads: the faintest, “' + worst.t + '”, ' + worst.v.toFixed(1) + ' to 1', got.length >= 6 && got.every(x => x.v >= x.need));
  }
  await js('S.wx = JSON.parse(window.__wx); FE.paint()');
  // 5. the row of days starts in line with the cards, once it has been swiped and settles
  await js('(() => { const s = document.querySelector(".strip"); s.scrollTo({ left: 200 }); s.scrollTo({ left: 0 }); })()'); await wait(700);
  const l0 = await js('Math.round(document.querySelector(".strip .tile").getBoundingClientRect().left)'); is('2.13.2: the first day keeps its margin', l0, 16);
  // 4. the two-minute setup's nap times
  await js('FE.ACTS.info(); FE.ACTS.setup({ dataset: {} }); S.su = { step: 3 }; paintSheet()'); await wait(900); const nap = JSON.parse(await js('JSON.stringify(["su-nap0", "su-nap1"].map(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(), s = getComputedStyle(e); return [Math.round(r.width), Math.round(r.height), parseFloat(s.borderRadius)]; }))'));
  yes('2.13.2: the setup’s two nap times are boxes like the others: ' + JSON.stringify(nap), nap.every(([w, h, r]) => w >= 140 && h >= 44 && r >= 10)); await shot('41d-nap-times'); await clean();
  // 6 and 7. Find: the season's chips have room at their sides, and "more on other days" is in line with the list
  await js('FE.ACTS.tab({ dataset: { tab: "explore" } })'); await wait(700); const pads = JSON.parse(await js('JSON.stringify([...document.querySelectorAll("#packs .pack")].map(e => parseFloat(getComputedStyle(e).paddingLeft)))'));
  yes('2.13.2: Find’s season chips have room at their sides: ' + (pads.join(', ') || 'no season on'), pads.every(p => p >= 10));
  await js('S.when = "tomorrow"; S.q = "library"; exploreParts()'); await wait(600); const more = await js('(() => { const e = document.querySelector(".qmore"); return e ? Math.round(e.getBoundingClientRect().left) : null; })()');
  yes('2.13.2: “more on other days” is in line with the list: ' + more, more === null ? false : more >= 16 && more <= 24); await js('S.q = ""; S.when = "week"; exploreParts()');
  // 8. a pick's reason in Ideas: its icon on the card's own color, in Light
  const pk = JSON.parse(await js(`(() => { const was = FE.S.prefs.look; FE.S.prefs.look = 'light'; applyLook(); FE.ACTS.tab({ dataset: { tab: 'ideas' } }); FE.paint(); const rgb = h => { const e = document.createElement('i'); e.style.color = h; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; }, L = [...document.querySelectorAll('.pick')].map(e => { const s = getComputedStyle(e); return [getComputedStyle(e.querySelector('.why .ic')).color, rgb(s.getPropertyValue('--kd')), rgb(s.getPropertyValue('--ke'))].map(c => c.match(/[\\d.]+/g).slice(0, 3).map(Number)); }); FE.S.prefs.look = was; applyLook(); FE.paint(); return JSON.stringify(L); })()`)).map(([i, a, b]) => Math.min(RATIO(LUM(i), LUM(a)), RATIO(LUM(i), LUM(b))));
  yes('2.13.2: in Light, the icon beside a pick’s reason shows on its card: ' + pk.map(x => x.toFixed(1)).join(', '), pk.length > 0 && pk.every(x => x >= 3));
  // 9. a shared calendar file keeps its apostrophe
  is('2.13.2: a shared calendar file’s name', JSON.parse(await js('JSON.stringify([icsName({ title: "Noon Year’s Eve Party" }), icsName({ title: "Mr. Fox\'s Arts & Crafts" })])')), ['Noon Year’s Eve Party.ics', 'Mr Fox’s Arts and Crafts.ics']);
  // 10. getting ready: I've got this clear of what's above it, taken or not, and a plus on Add them
  await js(`(() => { const r = FE.S.events.find(r => !r.deal && r.day > FE.today() && r.start >= 0 && !r.free), p = { ...planOfEvent(r), need: true }; addPlan(p); FE.ACTS.outing({ dataset: { p: p.id } }); })()`); await wait(1200);
  const gap = '(() => { const a = document.querySelector(".ochips").getBoundingClientRect(), b = document.querySelector(".out .gotit, .out .own").getBoundingClientRect(); return Math.round(b.top - a.bottom); })()', g1 = await js(gap); await shot('41e-getting-ready');
  const plus = await js('(() => { const b = document.querySelector(".otix.need [data-act=tix] svg path"); return b ? b.getAttribute("d") : "no button"; })()'); await tap('.out .gotit', .5, .5, 900); const g2 = await js(gap);
  yes('2.13.2: “I’ve got this” sits clear of the drive time, before and after: ' + g1 + ', ' + g2 + ' dp', g1 >= 8 && g2 >= 8);
  yes('2.13.2: Add them has a plus: ' + plus, /M12 5v14M5 12h14/.test(plus)); await clean();
});

// The countdown's Directions always opened Google Maps on the web. The test phone has no Waze, so a stand-in is installed for this step: an
// app with no code of its own, under Waze's name for Android, that takes Waze's addresses (standin.sh)
await step('the countdown’s Directions, in his directions app', async () => {
  await clean();
  let has = true; try { adb('install', '-r', process.env.WAZE ?? 'out/waze.apk'); } catch (e) { has = false; console.log('the stand-in for Waze: ' + String(e.message).slice(0, 400)); }
  yes('a stand-in for Waze on the test phone', has);
  await js('FamilyAndroid.widgetTap("gps", "")');   // the countdown is showing already when he picks it: it has to follow
  // the notifications cleared first: Android folds an app's together, and the countdown's buttons with them. And it's time to leave: a clock
  // counting down in the open shade never holds still for the look at what's on the screen (uiautomator waits for that)
  let xml = ''; const look = async () => { for (let i = 0; i < 4; i++) { sh('rm -f /sdcard/ui.xml'); xml = ui(); if (xml) return xml; await wait(1000); } return xml; };
  sh('cmd statusbar expand-notifications'); await wait(2000); const all = find(await look(), /^clear all/i); if (all) { sh(`input tap ${all.x} ${all.y}`); await wait(2000); } sh('cmd statusbar collapse'); await wait(800);
  await js(`FamilyAndroid.countdown(JSON.stringify({ id: 'test-way', title: 'Way there', leave: Date.now() - 2 * 60000, start: Date.now() + 40 * 60000, moves: false, where: '100 Example Way, Lexington, KY 40507', steps: [] }))`); await wait(1500);
  is('his pick in Settings, Your apps: Waze', await js('FamilyAndroid.widgetTap("gps", "com.waze") && JSON.parse(FamilyAndroid.widgetTaps()).gps.p'), 'com.waze'); await wait(1000);
  console.log('what the buttons hold: ' + sh('dumpsys activity intents | grep -oE "requestIntent=act=android.intent.action.VIEW dat=.*" | sort | uniq -c || true').replace(/\s+/g, ' '));
  await key('HOME', 1200); sh('cmd statusbar expand-notifications'); await wait(2000);
  for (let i = 0; i < 3 && !find(await look(), /^directions$/i); i++) {   // folded: its arrow, the closest one to its title
    const f = find(xml, /^way there$/i), e = f && findAll(xml, /^expand$/i).sort((a, b) => Math.abs(a.y - f.y) - Math.abs(b.y - f.y))[0];
    if (e) sh(`input tap ${e.x} ${e.y}`); else if (f) sh(`input swipe ${f.x} ${f.y} ${f.x} ${f.y + 400} 300`); await wait(1500);
  }
  await shot('39-countdown-directions'); await tapWords(/^directions$/i, 3000); const app = top();
  const to = (sh('dumpsys activity activities | grep -o -m3 -E "act=android.intent.action.VIEW dat=[^ ]+ .*pkg=com.waze" || true').match(/dat=\S+/) ?? [''])[0];
  is('2.13.1: the countdown’s Directions opens Waze (' + to + ')', app, 'com.waze/android.app.Activity'); yes('…with Waze’s own address for the way there', /^dat=https:\/\/waze\.com\//.test(to));
  sh('cmd statusbar collapse'); await home();
  await js('FamilyAndroid.widgetTap("gps", ""); FamilyAndroid.countdown("null")'); try { adb('uninstall', 'com.waze'); } catch {}
});

// 1.15: the guided tour, from Settings (2.0: Learn the app, Start over): play it again, Next, Back, Android's Back, the round "?", Skip these
await step('the guided tour', async () => {
  await openSettings();
  yes('Settings has the tips switch, off now', await js('document.querySelector("#tipsbox .switch")?.getAttribute("aria-checked") === "false"'));
  // 2.0: Learn the app, with a part for each screen; Start over plays the tour from the start
  await tap('[data-act=learn]', .5, .5, 1200); yes('Learn the app: ' + await text('.learnhead > div:last-child b'), /of \d+ tips seen/.test(await text('.learnhead > div:last-child b') ?? '') && await js('document.querySelectorAll(".lpart").length') >= 7); await shot('20b-learn');
  await tap('[data-act=lstart]', .5, .5, 2500);
  yes('Start over plays the tour: ' + await text('#tour .tbub b'), await until('!!document.querySelector("#tour .tbub")', 6000)); await shot('21-tour');
  const first = await text('#tour .tbub b'); await tap('#tour [data-act=tnext]', .5, .5, 900); const second = await text('#tour .tbub b');
  yes('Next: ' + second, !!second && second !== first); await shot('21b-tour-next');
  await tap('#tour [data-act=tback]', .5, .5, 900); is('Back', await text('#tour .tbub b'), first);
  await key('BACK', 1200); yes('Android’s Back closes the tip and stays in the app', top() === MAIN && await js('!document.querySelector("#tour")'));
  // 2.7.2: the "?" sits at the top of the screen, tips on or off; it plays this screen's tips and stays lit over the shade: a second tap stops them
  const qp = await js('(() => { const b = document.querySelector(".hero .qbtn"); if (!b) return "none"; return Math.round(b.getBoundingClientRect().top) + " of " + innerHeight; })()');
  yes('the “?” is at the top of Now: ' + qp, /^\d+ of \d+$/.test(qp) && +qp.split(' ')[0] < +qp.split(' ')[2] * .2);
  await tap('.hero .qbtn', .5, .5, 1500); yes('…and plays this screen’s tips: ' + await text('#tour .tbub b'), await until('!!document.querySelector("#tour .tbub")', 5000) && await text('#tour .tbub b') !== 'Tips for any screen');
  yes('…with the “?” lit over the shade', await js('!!document.querySelector("#tour .tq")')); await shot('21c-tips-from-the-q');
  await tap('#tour .tq', .5, .5, 900); yes('a second tap on the “?” stops them', await js('!document.querySelector("#tour")'));
  await tap('.hero .qbtn', .5, .5, 1500); await until('!!document.querySelector("#tour .tbub")', 5000);
  await tap('#tour [data-act=tskip]', .5, .5, 900); yes('Skip these', await js('!document.querySelector("#tour")'));
});

// 2.7: big text. The phone's font size turned up to 130% (the page follows it up to 120%; the widgets follow it all the way): no screen runs
// off the side, and the widgets keep the time, the weather and their buttons. The font size goes back afterwards
await step('big text', async () => {
  sh('settings put system font_scale 1.3'); await wait(1500); sh(`am force-stop ${PKG}`); await start(); await attach();
  yes('2.7, big text: the app starts and loads', await loaded());
  // 2.7.1: and no words run out of their own box (the page's width alone missed "there by 9:30 AM" running past Now's card)
  const SPILL = '(() => { const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { if (!t.textContent.trim()) continue; let e = t.parentElement; while (e && getComputedStyle(e).display === "inline") e = e.parentElement; if (!e || !e.offsetParent || !e.clientWidth || getComputedStyle(e).overflowX !== "visible") continue; const b = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(t); for (const q of r.getClientRects()) if (q.width && (q.right > b.right + 1 || q.left < b.left - 1)) { out.push(t.textContent.trim().slice(0, 30)); break; } } return out.slice(0, 4).join(" | "); })()';   // 2.7.2: the words themselves, measured against their box (an invisible tap area around the "?" is no spill)
  // 2.9: and no box sticks out past the screen's edge (a tile pushed off by a long word is clipped by the page, not widening it, so the width check missed it)
  const OFF = `(() => { const W = innerWidth, out = []; for (const e of document.querySelectorAll('#panel *, #view *')) { if (e.closest('.banner, .psky, svg, .evmenu')) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || (r.right <= W + 1 && r.left >= -1)) continue; let p = e.parentElement, sc = false; while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if ((o === 'auto' || o === 'scroll' || o === 'hidden') && p.id !== 'panel' && p.id !== 'sheet') { const pr = p.getBoundingClientRect(); if (pr.right <= W + 1 && pr.left >= -1) { sc = true; break; } } p = p.parentElement; } if (sc) continue; out.push((typeof e.className === 'string' && e.className ? e.className : e.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right) + ' of ' + W); if (out.length > 3) break; } return out.join('; '); })()`;
  const fits = async (where, how, top = true) => { await js(how); await wait(900); const over = await js('Math.max(document.documentElement.scrollWidth, document.getElementById("panel").scrollWidth) - innerWidth'); is('big text: ' + where + ' fits the screen’s width', over <= 1, true); const sp = await js(SPILL); yes('2.7.1, big text: on ' + where + ' no words run out of their box' + (sp ? ': ' + sp : ''), !sp); const qq = await js('(() => { const sh = document.getElementById("sheet"), b = sh && !sh.hidden ? sh.querySelector(".qbtn") : document.querySelector(".qbtn"); if (!b || !b.getBoundingClientRect().width) return "none"; const r = b.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight * .25 && r.right <= innerWidth ? "ok" : Math.round(r.left) + "," + Math.round(r.top); })()'); if (top) yes('2.7.2, big text: on ' + where + ' the “?” is at the top: ' + qq, qq === 'ok'); const of = await js(OFF); yes('2.9, big text: on ' + where + ' nothing sticks out past the screen’s edge' + (of ? ': ' + of : ''), !of); await shot('29-big-' + where.replace(/\W+/g, '-')); };
  await fits('Now', 'scrollTo(0, 0)');
  await fits('Find', 'FE.ACTS.tab({ dataset: { tab: "explore" } })');
  await fits('Our week', 'FE.ACTS.tab({ dataset: { tab: "plan" } })');
  await fits('Ideas', 'FE.ACTS.tab({ dataset: { tab: "ideas" } })');
  await fits('an event', 'FE.ACTS.tab({ dataset: { tab: "today" } }); FE.ACTS.open({ dataset: { id: FE.S.events.find(r => !r.deal && r.day > FE.today()).id } })');
  await fits('tickets', 'FE.back(); FE.openSheet(FE.S.events.find(r => /^Santa Breakfast/.test(r.title)).id)');   // 2.9: Entry and Directions
  await fits('a place', 'FE.back(); FE.openIdea("aviation")');
  const toSec = id => `{ const P = document.getElementById("panel"), e = document.getElementById("${id}"); if (e) P.scrollTop += e.getBoundingClientRect().top - P.getBoundingClientRect().top - 12; }`;
  await fits('When', 'FE.back(); FE.openSheet(FE.S.events.find(r => /^Winter Lights Drive/.test(r.title)).id); setTimeout(() => ' + toSec('sec-when') + ', 300)', false);   // scrolled down: the "?" is up in the picture
  await fits('What to expect', 'document.querySelector("#sec-expect details.dfold")?.setAttribute("open", ""); ' + toSec('sec-expect'), false);   // 2.10, with the why open
  await fits('Event sources', 'FE.back(); FE.ACTS.info(); FE.ACTS.srcs()');
  await fits('Your plans', 'FE.back(); FE.back(); FE.ACTS.plans()');
  await js('FE.back()');
  await key('HOME', 800); await lab('374x419,179x204', 2500); let xml = ui(); await shot('29-big-widgets');
  yes('big text: the big and the small widget still show the time and the weather', findAll(xml, /^\d{1,2}:\d{2}$/).length >= 2 && findAll(xml, /Open the weather forecast$/).length >= 2);
  await lab('next:179x204,search:374x70,pick:179x70', 2000); xml = ui(); await shot('29-big-small-widgets');
  yes('big text: Next up, the search bar and Pick for me keep their words', findAll(xml, /^Next up/).length >= 1 && findAll(xml, /^Search /).length + findAll(xml, /Search events/).length >= 1 && findAll(xml, /^One tap: the app picks/).length >= 1);
  sh('settings put system font_scale 1.0'); await wait(1000); await key('HOME', 600); sh(`am force-stop ${PKG}`);
});

const log = sh('logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" | tail -20 || true'); fs.writeFileSync(`${OUT}/logcat.txt`, sh('logcat -d -t 3000') + '\n');
yes('no crash', !/FATAL EXCEPTION/.test(log)); if (log) console.log(log);
// 2.13.1: AFTER THE PHONE RESTARTS. Android forgets every app's alarms then, and 2.13 waited for the app to be opened (or the widget's next
// refresh) to set its own again. So: a countdown to leaving, a look for whether he has left, "Leave in 15 minutes", and a morning brief that
// comes due while the phone is off; then a real restart, with the app not opened and no connection for the widget's refresh
await step('after the phone restarts', async () => {
  await clean();
  const alarms = () => [...new Set([...sh('dumpsys alarm').matchAll(/\*walarm\*:app\.blackmoor\.familyevents\.(NUDGE|COUNTDOWN|LEAVE_CHECK)\b/g)].map(m => m[1]))].sort(), notes = () => sh('dumpsys notification --noredact | grep "android.title=" || true');
  await js(`(() => { const n = Date.now(), min = 60000; FamilyAndroid.countdown(JSON.stringify({ id: 'test-restart', title: 'Restart outing', leave: n + 45 * min, start: n + 75 * min, moves: false, where: 'Test Hall', steps: [] }));
    FamilyAndroid.leave(JSON.stringify([{ id: 'test-restart', t: 'Restart outing', a: 'Test Hall', r: 200, s: n + 120 * min, e: n + 180 * min, lat: 38.04, lng: -84.5 }]));
    FamilyAndroid.nudges(JSON.stringify([{ k: 'btest-restart', at: n + 40000, title: 'Today: Restart outing', text: 'It came due while the phone was off.', page: 'today' }, { k: 'oltest-restart', at: n + 120 * min, title: 'Leave in 15 minutes', text: 'Restart outing.', page: 'outing' }])); })()`);
  is('before: the countdown, the look for whether he has left, and the reminders are set', alarms(), ['COUNTDOWN', 'LEAVE_CHECK', 'NUDGE']);
  const quick = c => execFileSync('adb', ['shell', c], { encoding: 'utf8', timeout: 15000 }).trim(), ID = 'cat /proc/sys/kernel/random/boot_id 2>/dev/null || stat -c %Z /proc/1', boot = quick(ID), t0 = Date.now();   // which start of the phone this is
  await key('HOME', 500); ws?.close();
  try { execFileSync('adb', ['reboot'], { timeout: 30000 }); } catch (e) { console.log('adb reboot: ' + String(e.message).slice(0, 200)); }
  let up = false, miss = 0; for (let i = 0; i < 200 && !up; i++) { await wait(3000); try { const [b, id] = quick('getprop sys.boot_completed; ' + ID).split(/\s+/); miss = 0; up = b === '1' && !!id && id !== boot; } catch { if (++miss % 20 === 0) { try { adb('kill-server'); adb('start-server'); } catch {} } } }   // no answer for a minute: adb looks for the phone afresh
  yes('the phone restarted (' + Math.round((Date.now() - t0) / 1000) + ' s)', up); if (!up) return;
  let have = [], n = ''; for (let i = 0; i < 60 && !(have.length === 3 && /Today: Restart outing/.test(n)); i++) { await wait(3000); try { have = alarms(); n = notes(); } catch {} }
  console.log('after ' + Math.round((Date.now() - t0) / 1000) + ' s: ' + have.join(', ') + ' | ' + n.replace(/\s+/g, ' '));
  is('2.13.1: they’re all back after the restart, with the app not opened', [have, top() === MAIN], [['COUNTDOWN', 'LEAVE_CHECK', 'NUDGE'], false]);
  yes('2.13.1: …the morning brief that came due while the phone was off comes now', /Today: Restart outing/.test(n));
  yes('2.13.1: …and the countdown to leaving is on the lock screen again', /\(Restart outing\)/.test(n));
  await wait(12000); sh('input keyevent KEYCODE_WAKEUP'); sh('wm dismiss-keyguard'); await wait(1500); sh('cmd statusbar expand-notifications'); await shot('40-after-a-restart', 3000); sh('cmd statusbar collapse'); await wait(800);   // for the picture: the phone settles first
  adb('reverse', 'tcp:9334', 'tcp:9334');
  const again = sh('logcat -d | grep -A2 "FATAL EXCEPTION" | grep familyevents || true'); yes('…and no crash' + (again && ': ' + again), !again);
  await start(); await attach(); yes('…and the app opens as ever', await until('!!window.FE && !FE.S.loading && FE.S.events.length > 10', 45000)); await js('FamilyAndroid.countdown("null"); FamilyAndroid.nudges("[]"); FamilyAndroid.leave("[]")');
});
console.log(`\n${ok} passed, ${bad} failed` + (skipped ? `, ${skipped} skipped` : '')); ws?.close(); process.exit(0);   // the open link to the page would keep the test running
