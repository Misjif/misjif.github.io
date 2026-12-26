// Uses the app on an emulated phone: real touches through Android, and a look into the page (test build only).
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const OUT = process.env.OUT ?? 'out', PKG = 'app.blackmoor.repairhq', MAIN = PKG + '/.MainActivity', FB = 'http://127.0.0.1:9333', ROOM = 'bm-emulator-test-1';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => adb('shell', c), wait = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const is = (what, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { ok++; console.log('ok  ', what); } else { bad++; console.log('FAIL', what, '\n   got ', g?.slice(0, 400), '\n   want', w?.slice(0, 400)); } }, yes = (w, v) => is(w, !!v, true);
const shot = async (name, ms = 900) => { await wait(ms); fs.writeFileSync(`${OUT}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); };
let ws, n = 0; const open = new Map();
const attach = async () => { ws?.close(); for (let i = 0; i < 60; i++) { try { const pid = sh('pidof ' + PKG).split(' ')[0]; adb('forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + pid); const list = await (await fetch('http://127.0.0.1:9222/json')).json(), page = list.find(x => x.type === 'page' && x.url.includes('index.html')); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl.replace('localhost', '127.0.0.1')); await new Promise((y, z) => { ws.onopen = y; ws.onerror = z; }); ws.onmessage = e => { const m = JSON.parse(e.data); open.get(m.id)?.(m); open.delete(m.id); }; if (await js('typeof RHQAndroid') === 'object' && await js('!!document.querySelector("#view .mast")')) return; } } catch {} await wait(500); } throw new Error('the page did not come up'); };
const js = async expression => { const id = ++n, m = await new Promise((y, z) => { open.set(id, y); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); setTimeout(() => z(new Error('no answer: ' + expression.slice(0, 80))), 15000); }); if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400)); return m.result?.result?.value; };
const text = q => js(`document.querySelector(${JSON.stringify(q)})?.innerText.replace(/\\s+/g,' ').trim() ?? null`), hash = () => js('location.hash');
const st = async () => JSON.parse(await js(`localStorage.getItem('blackmoor-repairs-v1') || '{}'`));
const sheetOpen = () => js(`!document.getElementById('sheetRoot').hidden`);
// a real touch: the page starts at the corner of the screen; things under the bars are first scrolled into view
const at = async (q, fx = .5, fy = .5) => { const r = await js(`(()=>{const e=document.querySelector(${JSON.stringify(q)});if(!e)return null;const a=e.getBoundingClientRect();const fixed=!!e.closest('.navbar,.topbar,#toast,.camov,.sheet-head,.sheet-foot');if(!fixed&&(a.top<150||a.bottom>innerHeight-120))e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,devicePixelRatio]})()`); if (!r) throw new Error('not there: ' + q); await wait(250); return [Math.round((r[0] + r[2] * fx) * r[4]), Math.round((r[1] + r[3] * fy) * r[4])]; };
const tap = async (q, fx, fy, ms = 700) => { const [x, y] = await at(q, fx, fy); await wait(120); sh(`input tap ${x} ${y}`); await wait(ms); }, key = async (k, ms = 900) => { sh('input keyevent ' + k); await wait(ms); };
const top = () => (sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"').match(/ ([\w.]+\/[\w.$]+)/) ?? [])[1] ?? '';
const start = async (args = `-n ${MAIN}`) => { const o = sh('am start -W ' + args); await wait(1500); return o; };
const ensure = async () => { if (top() !== MAIN) { await start(); await attach(); return; } try { await Promise.race([js('1'), new Promise((y, z) => setTimeout(() => z(new Error('slow')), 3000))]); } catch { await attach(); } };
const step = async (name, f, first = false) => { try { if (!first) await ensure(); await f(); } catch (e) { bad++; console.log('FAIL', name, 'stopped:', String(e.message ?? e).slice(0, 500)); await shot('stopped-' + name.replace(/\W+/g, '-')).catch(() => {}); } };
// Android's own screens (permission question, file pickers): found by their words
const ui = () => { try { sh('uiautomator dump /sdcard/ui.xml'); return sh('cat /sdcard/ui.xml'); } catch { return ''; } };
const find = (xml, re) => { for (const m of xml.matchAll(/<node [^>]*>/g)) { const t = (m[0].match(/ text="([^"]*)"/) ?? [])[1] ?? '', d = (m[0].match(/ content-desc="([^"]*)"/) ?? [])[1] ?? ''; if (re.test(t) || re.test(d)) { const b = m[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (b) return { t: t || d, x: (+b[1] + +b[3]) >> 1, y: (+b[2] + +b[4]) >> 1 }; } } return null; };
let dumps = 0; const keepDump = xml => { try { fs.writeFileSync(`${OUT}/ui-${++dumps}.xml`, xml); } catch {} };
const tapWords = async (re, ms = 1500) => { let xml = ''; for (let i = 0; i < 12; i++) { xml = ui(); const f = find(xml, re); if (f) { sh(`input tap ${f.x} ${f.y}`); await wait(ms); return f; } await wait(800); } keepDump(xml); throw new Error('no ' + re + ' on the screen'); };
// a file or photo in one of Android's pickers: tap its name, then its picture if the picker is still there
const pickIn = async re => { const f = await tapWords(re, 2500); if (top() === MAIN) return f.t; keepDump(ui()); sh(`input tap ${f.x} ${Math.max(200, f.y - 160)}`); await wait(2500); if (top() === MAIN) return f.t + ' (by its picture)'; keepDump(ui()); throw new Error('the picker stayed open after tapping ' + f.t); };
const unfocus = async () => { await js('document.activeElement && document.activeElement.blur && document.activeElement.blur(), 1'); await wait(800); };
const fb = async (path, body) => (await fetch(FB + path, body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) })).json().catch(() => null);
const goBoxes = async () => { await goTab('house'); await tap('[data-seg=boxes]', .5, .5, 900); yes('House > Boxes', await js(`view.houseSeg === 'boxes' && !!document.querySelector('#boxq')`)); };
const goTab = async t => { if (await sheetOpen()) { await js('document.activeElement && document.activeElement.blur && document.activeElement.blur(), 1'); await wait(600); await key('BACK', 1000); } await tap(`.nb[data-tab=${t}]`); is('tab ' + t, await hash(), '#' + t); };

adb('install', '-r', 'app/build/outputs/apk/debug/app-debug.apk');
const perms = sh(`dumpsys package ${PKG} | grep -A6 -i "requested permissions" | grep -o "android.permission.[A-Z_]*" | sort -u || true`).split('\n').filter(Boolean);
is('asks for internet and the camera, nothing else', perms, ['android.permission.CAMERA', 'android.permission.INTERNET']);
console.log(sh('dumpsys webviewupdate | grep -i "current webview"'));

await step('first start', async () => {
  sh('logcat -c'); const o = await start(); console.log(o.match(/TotalTime: \d+/)?.[0]); await attach(); await shot('01-first-start');
  yes('Today greets: ' + await text('.mast h1'), /^Good (morning|afternoon|evening)/.test(await text('.mast h1')));
  console.log('room', await js('RHQAndroid.room()'), '| screen', await js('[innerWidth, innerHeight, devicePixelRatio].join(" x ")'), '| ' + await js('navigator.userAgent'));
  yes('knows the bar at the top', +(await js('RHQAndroid.room()')).split(',')[0] > 10);
  is('the page moved below the status bar', await js(`getComputedStyle(document.documentElement).getPropertyValue('--safe-t').trim() !== '0px'`), true);
  is('no service worker inside the app', await js('navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(r => r.length) : 0'), 0);
  is('fonts are in', await js('document.fonts.ready.then(() => document.fonts.check(\'16px "Atkinson Next"\') && document.fonts.check(\'20px Fraunces\'))'), true);
  is('version', await js('RHQAndroid.version()'), '3.2');
}, true);

await step('saved data', async () => {
  const seed = fs.readFileSync('test/seed.json', 'utf8');
  await js(`localStorage.setItem('blackmoor-repairs-v1', ${JSON.stringify(seed)}); location.reload(); 1`); await wait(2000); await attach();
  await goTab('repairs'); yes('repairs count: ' + await text('.mast h1'), (await text('.mast h1')).includes('17 of 51')); await shot('02-repairs');
});

await step('a sheet and Back', async () => {
  await tap('.row [data-act=openrep][data-id=s2]', .5, .5, 1200); yes('sheet opens', await sheetOpen()); await shot('03-repair-sheet');
  await js(`document.querySelector('#sheetScroll').scrollTop = 900`); await shot('04-repair-sheet-scrolled', 400);
  await key('BACK', 1200); is('Back closes the sheet', [await sheetOpen(), await hash()], [false, '#repairs']);
  await key('BACK', 1000); is('Back goes to Today', await hash(), '#today');
  await key('BACK', 1500); yes('Back on Today leaves the app: ' + top(), top() !== MAIN);
  await start(); await attach(); is('back where it was', await hash(), '#today');
});

await step('check-off and undo', async () => {
  const id = await js(`document.querySelector('#view .row [data-act=updone]').dataset.id`);
  await tap(`#view .row [data-act=updone][data-id=${id}]`, .5, .5, 900); yes('checked: ' + id, (await st()).up?.[id]); await shot('05-checked-off', 100);
  yes('Undo shows', await js(`!!document.querySelector('#toast.show .tbtn')`)); await tap('#toast .tbtn', .5, .5, 1000);
  is('Undo puts it back', (await st()).up?.[id] ?? null, null);
});

await step('call a pro', async () => {
  await goTab('house'); await tap('[data-seg=pros]'); await shot('06-pros');
  await tap('#view a.icbtn.call', .5, .5, 2500); const t = top(); console.log('after the call button:', t); yes('the dialer opens: ' + t, t && t !== MAIN); await shot('07-dialer');
  await key('BACK', 800); if (top() !== MAIN) await key('BACK', 800); if (top() !== MAIN) { await start(); }
});

await step('a video link opens the browser', async () => {
  await goTab('upkeep'); await tap('#view .row [data-act=openup][data-id=um1].row-main', .5, .5, 1200);
  const browser = !/No activity/i.test(sh('pm resolve-activity --brief -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d https://www.youtube.com/'));
  await tap('#sheetScroll a.lnk', .5, .5, 4000);
  if (browser) { yes('browser: ' + top(), top() && top() !== MAIN); await start(); await attach(); } else { console.log('(this phone has no browser)'); is('no browser: the app stays', top(), MAIN); }
  yes('the sheet is still open in the app', await sheetOpen()); await key('BACK', 1000);
});

await step('sync with the other phone', async () => {
  const seed = JSON.parse(fs.readFileSync('test/seed.json', 'utf8')), other = { done: { ...seed.done, s8: '2026-12-01T17:00:00.000Z' }, up: seed.up, pk: seed.pk, boxes: seed.boxes, bn: 'From the other phone: gutter guards in March.', bnMod: '2026-12-01T12:00:00.000Z', tomb: {} };
  await fetch(`${FB}/_seed?at=/${ROOM}/state`, { method: 'POST', body: JSON.stringify(other) });
  await js(`localStorage.setItem('blackmoor-sync-cfg', JSON.stringify({ on: true, url: '${FB}', code: '${ROOM}' })); location.reload(); 1`); await wait(2500); await attach();
  let s = {}; for (let i = 0; i < 20 && !(s = await st()).done?.s8; i++) await wait(500);
  yes('pulled the other phone\'s repair', s.done?.s8); is('and its note', s.bn, other.bn);
  yes('chip says live: ' + await text('#syncChip'), /Live|Synced/.test(await text('#syncChip'))); await shot('08-synced');
  await goTab('repairs'); await tap('.row [data-act=repdone][data-id=w2]', .5, .5, 800);
  let db; for (let i = 0; i < 24 && !(db = await (await fetch(FB + '/_db')).json())[ROOM]?.state?.done?.w2; i++) await wait(500);
  yes('this phone\'s check-off reached the database', db[ROOM]?.state?.done?.w2);
  const log = await (await fetch(FB + '/_log')).json(); yes('live stream is open', log.some(l => l.sse));
  await fetch(`${FB}/_seed?at=/${ROOM}/state/up/uy11`, { method: 'POST', body: JSON.stringify('2026-12-18T21:00:00.000Z') });
  for (let i = 0; i < 20 && !(s = await st()).up?.uy11; i++) await wait(500);
  yes('a change on the other phone arrives live', s.up?.uy11);
});

let boxesBefore = 0;
await step('camera', async () => {
  boxesBefore = Object.keys((await st()).boxes || {}).length;
  await goBoxes(); await tap('#view [data-act=openroom][data-id=garage]', .5, .5, 1200); await shot('09-room');
  await tap('#sheetScroll [data-act=camera]', .5, .5, 2500);
  const q = find(ui(), /While using the app|Only this time|^Allow$/i); if (q) { await shot('10-camera-question'); console.log('Android asks:', q.t); await tapWords(/While using the app|^Allow$/i, 3000); }
  yes('the camera is open', await js(`!!document.getElementById('camov')`)); await wait(2500);
  console.log('camera picture', await js(`(v => v ? v.videoWidth + 'x' + v.videoHeight : 'none')(document.getElementById('camvid'))`)); await shot('11-camera');
  await tap('.camshot', .5, .5, 2500);
  const s = await st(), ids = Object.keys(s.boxes || {}); is('a box was added', ids.length, boxesBefore + 1);
  const id = ids.find(k => s.boxes[k].r === 'garage' && !/^b[a-z]\d$/.test(k)); yes('its photo is saved', id && await js(`photoGet('${id}').then(v => !!v && v.startsWith('data:image/jpeg'))`)); await shot('12-box-from-camera');
});

await step('choose a photo', async () => {
  adb('push', 'test/box.jpg', '/sdcard/Pictures/box.jpg'); try { sh('content call --uri content://media --method scan_volume --arg external_primary'); } catch {} await wait(1500);
  if (!(await sheetOpen())) { await goBoxes(); await tap('#view [data-act=openroom][data-id=garage]', .5, .5, 1200); }
  await unfocus(); const before = Object.keys((await st()).boxes || {}).length;
  const r = await js(`JSON.stringify(document.querySelector('#sheetScroll label.btn.tonal').getBoundingClientRect())`); console.log('Choose photo at', r);
  await tap('#sheetScroll label.btn.tonal', .5, .5, 3500); const t = top(); console.log('picker:', t); yes('a picker opens: ' + t, t && t !== MAIN); await shot('13-photo-picker');
  const got = await pickIn(/Photo taken|box\.jpg/i); console.log('picked', got); is('back in the app', top(), MAIN); await ensure(); await wait(2000);
  const s2 = await st(); is('the photo became a box', Object.keys(s2.boxes || {}).length, before + 1); await shot('14-box-from-gallery');
  await key('BACK', 1000);
});

await step('backup file', async () => {
  await goTab('house'); await tap('[data-seg=settings]'); await tap('[data-act=export]', .5, .5, 3500); await shot('14b-save-backup');
  const saved = await tapWords(/^SAVE$|^Save$/i, 3000); console.log('tapped', saved); is('back in the app', top(), MAIN); await ensure();
  yes('says saved: ' + await text('#toast'), /Backup saved/.test(await text('#toast') ?? ''));
  const files = sh('ls /sdcard/Download/ || true'); yes('file in Downloads: ' + files.replace(/\s+/g, ' '), /repair-hq-backup-.*\.json/.test(files));
  await tap('label.setrow', .5, .5, 3500); await shot('15-open-backup');
  console.log('opened', await pickIn(/^repair-hq-backup-.*\.json$/)); is('back in the app', top(), MAIN); await ensure();
  let said = ''; for (let i = 0; i < 20 && !/merged|isn't a backup/.test(said = await text('#toast') ?? ''); i++) await wait(500);   // reading a file with photos takes a moment
  yes('restore merged: ' + said, /merged/.test(said));
});

await step('keyboard', async () => {
  await goTab('house'); await tap('[data-seg=notes]'); await tap('#bn', .5, .3, 1800);
  let r = ''; for (let i = 0; i < 16 && (r = (await js('RHQAndroid.room()')).split(',')[2]) !== '1'; i++) await wait(500); is('told the page', r, '1');
  is('the tab bar steps aside', await js(`getComputedStyle(document.getElementById('navbar')).display`), 'none');
  await js(`(e => { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); })(document.getElementById('bn'))`); await wait(300);
  sh('input text Gutter%sguards%sin%sMarch'); await wait(1500); is('typed', await js(`document.getElementById('bn').value`), 'Gutter guards in March'); await shot('16-keyboard');
  await key('BACK', 1200); is('Back closes the keyboard first', [await hash(), (await js('RHQAndroid.room()')).split(',')[2]], ['#house', '0']);
  await wait(1000); is('the note is saved', (await st()).bn, 'Gutter guards in March');
});

await step('kept after a stop', async () => {
  const was = await st(); sh('am force-stop ' + PKG); await start(); await attach();
  const now = await st(); is('everything is back', [Object.keys(now.done).length, Object.keys(now.boxes).length, now.bn], [Object.keys(was.done).length, Object.keys(was.boxes).length, was.bn]);
  await goTab('today'); await shot('17-today');
});

await step('insights', async () => {
  await goTab('insights'); await wait(800);
  is('all 7 charts drawn', await js(`document.querySelectorAll('#view .gchart svg').length`), 7); await shot('16b-insights');
  is('its own letters are in', await js(`document.fonts.ready.then(() => document.fonts.check('12px "Atkinson Mono"'))`), true);
  await tap('[data-ch=temps]', .62, .35, 900); yes('a tap on a chart shows its numbers: ' + await text('[data-ch=temps] .gtip'), /High \d+°F/.test(await text('[data-ch=temps] .gtip') ?? '')); await shot('16c-insights-tap');
  await tap('[data-act=openup][data-id=u25]', .5, .5, 1200); yes('a risk opens its routine', await js(`sheet && sheet.id === 'u25'`)); await key('BACK', 1200);
  is('Back closes it, stays on Insights', [await sheetOpen(), await hash()], [false, '#insights']);
});

await step('links into the app', async () => {
  const link = at => start(`-a android.intent.action.VIEW -d "https://misjif.github.io/repair-hq/#${at}" -n ${MAIN}`);
  await link('repairs/x1'); await attach(); await wait(800);
  is('a link opens that repair while the app runs', await js(`[tab, sheet && sheet.id]`), ['repairs', 'x1']); await shot('17a-link-repair');
  await link('upkeep/uq4'); await wait(1200);
  is('a second link switches to that routine', await js(`[tab, sheet && sheet.id]`), ['upkeep', 'uq4']);
  await key('BACK', 1200); is('Back closes it, stays on Upkeep', [await sheetOpen(), await hash()], [false, '#upkeep']);
  sh('am force-stop ' + PKG); await wait(800);
  await link('repairs/s6'); await attach(); await wait(1500);
  is('a link starts the app on that repair', await js(`[tab, sheet && sheet.id]`), ['repairs', 's6']); await shot('17b-link-cold-start');
  await link('repairs/%22);alert(1)//'); await wait(1200); is('a strange link just opens the app', await js(`typeof tab`), 'string');
  console.log(sh(`pm get-app-links ${PKG} || true`));
});

// THE HOME SCREEN WIDGET, through Android's own widget host on a test screen (WidgetLab, test build only)
const LAB = PKG + '/.WidgetLab';
const prefs = () => { try { return sh(`run-as ${PKG} cat shared_prefs/widget.xml`); } catch { return ''; } };
const pref = k => { const m = prefs().match(new RegExp(`<string name="${k}">([^<]*)</string>`)); return m ? m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : null; };
const lab = async (sizes, ms = 2500) => { sh(`am start -W --activity-clear-task -n ${LAB} --es sizes "${sizes}"`); await wait(1500);
  for (let i = 0; i < 30 && /Fix of the Day, loading/.test(ui()); i++) await wait(700); await wait(ms); };
const findAll = (xml, re) => { const out = []; for (const m of xml.matchAll(/<node [^>]*>/g)) { const t = (m[0].match(/ text="([^"]*)"/) ?? [])[1] ?? '', d = (m[0].match(/ content-desc="([^"]*)"/) ?? [])[1] ?? ''; if (re.test(t) || re.test(d)) { const b = m[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/); if (b) out.push({ t: t || d, x: (+b[1] + +b[3]) >> 1, y: (+b[2] + +b[4]) >> 1 }); } } return out; };
const rx = s => new RegExp('^(' + s.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&amp;')).join('|') + ')$');
const CAT = JSON.parse(fs.readFileSync('app/src/main/res/raw/fix_catalog.json', 'utf8'));
const checkAll = async tag => { sh(`am start -W --activity-clear-task -n ${LAB} --es mode check --es tag ${tag}`); let rep = '';
  for (let i = 0; i < 180 && !/problems/.test(rep); i++) { await wait(1000); try { rep = sh(`run-as ${PKG} cat files/widget-check-${tag}.txt`); } catch { } }
  fs.writeFileSync(`${OUT}/widget-check-${tag}.txt`, rep + '\n'); console.log(rep.split('\n').slice(0, 25).join('\n')); return rep; };

await step('home screen widget', async () => {
  console.log('grantbind:', sh(`appwidget grantbind --package ${PKG} --user 0 2>&1; true`) || 'done');
  sh('am force-stop ' + PKG); try { sh(`run-as ${PKG} rm -f shared_prefs/widget.xml`); } catch { }
  await lab('374x419'); console.log(sh('logcat -d -s WidgetLab:I WidgetLab:W | tail -2'));
  yes('before the app has run, the widget asks for one start', find(ui(), /Open Repair HQ once/)); await shot('24a-widget-before-the-app');
  await start(); await attach(); let snap = null; for (let i = 0; i < 20 && !(snap = pref('snap')); i++) await wait(500);
  const s0 = await st(), told = JSON.parse(snap || '{"done":{}}');
  yes('the app told the widget what is done: ' + Object.keys(told.done).length, Object.keys(s0.done).length > 0 && Object.keys(s0.done).every(id => told.done[id] === s0.done[id]));
  const rep = await checkAll('normal'); is('every job at every size fits', (rep.match(/; (\d+) problems/) ?? [])[1], '0');
  await key('HOME', 800); await lab('374x419,374x204,179x204,130x160');
  let xml = ui(); const rf = find(xml, /^Refresh the weather$/); yes('the weather has its refresh', rf);
  if (rf) { sh(`input tap ${rf.x} ${rf.y}`); let got = null; for (let i = 0; i < 20 && !(got = find(ui(), /°[FC]/)); i++) await wait(1000); yes('refresh brings the weather: ' + got?.t, got); }
  await shot('24-widget-day'); xml = ui(); keepDump(xml); const md = find(xml, /^Mark done$/); yes('the fix shows with Mark done', md);
  sh(`input tap ${md.x} ${md.y}`); await wait(2500); xml = ui();
  yes('a tap ticks it: Done today', find(xml, /^Done today$/)); await shot('25-widget-ticked');
  const id = JSON.parse(pref('pin') || '{}').fix; yes('the tick waits for the app: ' + id, id && JSON.parse(pref('ticks') || '{}')['f:' + id]?.on === true);
  await start(); await attach(); let s1 = {}; for (let i = 0; i < 16 && !(s1 = await st()).done?.[id]; i++) await wait(500);
  yes('the app took the widget\'s tick in: ' + id, s1.done?.[id]);
  let ticks = ''; for (let i = 0; i < 16 && (ticks = pref('ticks')) !== '{}'; i++) await wait(500); is('the widget has nothing left to tell the app', ticks, '{}');
  await js(`restore('${id}'), 1`); await wait(1500);
  await lab('374x419'); xml = ui(); yes('undone in the app: open on the widget again', find(xml, /^Mark done$/));
  const fx = CAT.fix.find(x => x.id === id), title = find(xml, rx([fx.name, fx.tag])); yes('the fix shows by name: ' + title?.t, title);
  sh(`input tap ${title.x} ${title.y}`); await wait(3500);
  is('a tap on the fix opens the app itself', top(), MAIN); await attach(); await wait(800);
  is('at that repair', await js(`[tab, sheet && sheet.id]`), ['repairs', id]); await shot('26-widget-opens-the-repair'); await key('BACK', 1000);
  await lab('374x419'); xml = ui(); const nx = find(xml, /^Show another easy fix$/); sh(`input tap ${nx.x} ${nx.y}`); await wait(2500);
  const id2 = JSON.parse(pref('pin') || '{}').fix; yes('another one: ' + id2, id2 && id2 !== id && find(ui(), rx([CAT.fix.find(x => x.id === id2).name, CAT.fix.find(x => x.id === id2).tag])));
  const ticksUp = findAll(ui(), /^Mark done: /); yes('the upkeep job has its tick', ticksUp.length >= 2);
  const upName = ticksUp[1].t.replace(/^Mark done: /, ''), up = CAT.up.find(u => u.name.replace(/&/g, '&amp;') === upName); yes('upkeep job: ' + up?.id, up);
  sh(`input tap ${ticksUp[1].x} ${ticksUp[1].y}`); await wait(2500); await shot('27-widget-upkeep-ticked');
  yes('upkeep ticked on the widget', JSON.parse(pref('ticks') || '{}')['u:' + up.id]?.on === true);
  await start(); await attach(); let s2 = {}; for (let i = 0; i < 16 && !(s2 = await st()).up?.[up.id]; i++) await wait(500);
  yes('the app took the upkeep tick in', s2.up?.[up.id] && new Date(s2.up[up.id]).toDateString() === new Date().toDateString());
  await key('HOME', 800); await lab('179x419,130x300,374x110,280x204'); await shot('28-widget-sizes');
  sh('cmd uimode night yes'); await wait(2500); await lab('374x419,374x204,179x204,130x160'); await shot('29-widget-night');
  sh('cmd uimode night no'); await wait(2500);
  sh('settings put system font_scale 1.3'); await wait(2500);
  const rep2 = await checkAll('large-letters'); is('larger letters: every job at every size fits', (rep2.match(/; (\d+) problems/) ?? [])[1], '0');
  await lab('374x419,374x204,179x204,130x160'); await shot('30-widget-large-letters');
  sh('settings put system font_scale 1.0'); await wait(2000); await key('HOME', 800);
  console.log(sh('logcat -d -s FixWidget:W | tail -8') || '(the widget logged no warnings)');
});

await step('dark', async () => {
  sh('cmd uimode night yes'); await wait(3000); await attach(); is('dark colors', await js('document.documentElement.dataset.theme'), 'dark'); await shot('18-dark-today');
  await goBoxes(); await shot('19-dark-boxes'); await goTab('insights'); await shot('19b-dark-insights'); await goTab('repairs'); await tap('.row [data-act=openrep][data-id=w3]', .5, .5, 1200); await shot('20-dark-sheet'); await key('BACK', 1000);
  sh('cmd uimode night no'); await wait(3000); await attach();
});

await step('larger letters', async () => {
  sh('settings put system font_scale 1.3'); await wait(3000); await attach();
  for (const t of ['today', 'upkeep', 'repairs', 'insights', 'house']) { await goTab(t); yes(t + ': nothing sticks out', await js('document.documentElement.scrollWidth <= innerWidth')); }
  await goBoxes(); yes('boxes: nothing sticks out', await js('document.documentElement.scrollWidth <= innerWidth'));
  await goTab('today'); await shot('21-large-letters'); sh('settings put system font_scale 1.0'); await wait(2500);
});

await step('3 buttons at the foot', async () => {
  sh('cmd overlay enable-exclusive com.android.internal.systemui.navbar.threebutton'); await wait(3000); await start(); await attach();
  const room = await js('RHQAndroid.room()'); console.log('room', room); yes('knows the bar at the foot', +room.split(',')[1] > 30); await shot('22-three-buttons');
  sh('cmd overlay enable-exclusive com.android.internal.systemui.navbar.gestural'); await wait(2500);
});

await step('home screen', async () => { await key('HOME', 2000); sh('input swipe 672 2600 672 700 250'); await wait(1500); await shot('23-app-list'); await key('HOME'); });

const crash = sh('logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime|chromium.*(ERROR|Uncaught)" | tail -20 || true'); fs.writeFileSync(`${OUT}/logcat.txt`, sh('logcat -d -t 3000') + '\n'); console.log(crash ? 'LOG\n' + crash : 'no crash in the log'); yes('no crash', !/FATAL EXCEPTION/.test(crash));
console.log(`\n${ok} passed, ${bad} failed`); process.exit(0);
