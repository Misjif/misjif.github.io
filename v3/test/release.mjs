// The signed APK, exactly as it goes to the phone: no look into the page, only what Android itself shows. The phone has no internet here.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const PKG = 'app.blackmoor.familyevents', MAIN = PKG + '/.MainActivity', OUT = process.env.OUT ?? 'out';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => adb('shell', c), wait = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const is = (what, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { ok++; console.log('ok  ', what); } else { bad++; console.log('FAIL', what, '\n   got ', g?.slice(0, 400), '\n   want', w?.slice(0, 400)); } }, yes = (w, v) => is(w, !!v, true);
const top = () => (sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"').match(/ ([\w.]+\/[\w.$]+)/) ?? [])[1] ?? '';
const shot = async (name, ms = 1500) => { await wait(ms); fs.writeFileSync(`${OUT}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); };
try { adb('uninstall', PKG); } catch {}
sh('logcat -c');
const inst = adb('install', 'dist/family-events.apk'); is('Android accepts its signature and installs it', inst.split('\n').pop(), 'Success');
const pkg = sh(`dumpsys package ${PKG}`); is('version', (pkg.match(/versionName=(\S+)/) ?? [])[1], '3.6');
is('asks for the internet, the calendar (to read it, and to add the plans he commits to), the phone’s alarms, the camera for pairing, notifications for the morning brief and leaving (a Live Update on Android 16), and location to ask how an outing was once he has left (the network state, the alarms, seeing whether calendar sync is on, and 2.13: keeping the Gmail check after a restart, which Android grants with the app), nothing else', [...new Set((pkg.match(/requested permissions:[\s\S]*?(?=\n\s*\w+ permissions:|\n\s*User 0)/) ?? [''])[0].match(/[\w.]*permission\.[A-Z_]+/g) ?? [])].sort(), ['android.permission.ACCESS_BACKGROUND_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION', 'android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.CAMERA', 'android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS', 'android.permission.POST_PROMOTED_NOTIFICATIONS', 'android.permission.READ_CALENDAR', 'android.permission.READ_SYNC_SETTINGS', 'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.USE_EXACT_ALARM', 'android.permission.WRITE_CALENDAR', 'com.android.alarm.permission.SET_ALARM']);
yes('not a test build', !/DEBUGGABLE/.test((pkg.match(/flags=\[[^\]]*\]/) ?? [''])[0]));
yes('Android lists its Home screen widget', /app\.blackmoor\.familyevents\/(app\.blackmoor\.familyevents)?\.EventsWidget/.test(sh('dumpsys appwidget') + sh(`cmd package query-receivers --brief -a android.appwidget.action.APPWIDGET_UPDATE -p ${PKG} 2>&1 || true`)));
sh('input keyevent HOME'); await wait(1500); sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`); await wait(5000); is('starts from its icon', top(), MAIN);
// 2.12.1: the first start of a fresh install on the test phone can take a while (its main thread once stalled 10 s there, drawing the
// page in software), so wait for the page itself before pressing Back, up to 30 s
for (let i = 0; i < 12 && !/Our week/.test(sh('uiautomator dump /sdcard/r.xml >/dev/null 2>&1; cat /sdcard/r.xml 2>/dev/null; true')); i++) await wait(2500);
await shot('r1-from-the-icon-offline');
sh('input keyevent BACK'); await wait(1500); for (let i = 0; i < 2 && top() === MAIN; i++) { sh('input keyevent BACK'); await wait(1500); } yes('Back on Now leaves it (the first Back closes the tour’s tip, if one is up)', top() !== MAIN); sh('input keyevent HOME'); await wait(1200);
const log = sh('logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" | tail -20 || true'); fs.writeFileSync(`${OUT}/release-logcat.txt`, sh('logcat -d -t 2000') + '\n'); yes('no crash', !/FATAL EXCEPTION/.test(log)); if (log) console.log(log);
// THE WAY THERE AND BACK, as it goes on his phone: 2.13.2 as it was posted, 3.0 over it, and the way back over that, each by the same key and
// a higher version code, so Android takes them without clearing anything (what's kept inside is checked by the phone test's last step)
const WAS = 'out/was-2.13.2.apk', WAY = 'dist/back-to-2.13.2.apk', ver = () => { const p = sh(`dumpsys package ${PKG}`); return [(p.match(/versionName=(\S+)/) ?? [])[1], +(p.match(/versionCode=(\d+)/) ?? [])[1], (p.match(/firstInstallTime=(.+)/) ?? [])[1]?.trim()]; }, over = apk => { try { return adb('install', '-r', apk).split('\n').pop(); } catch (e) { return String(e.stderr ?? e.message).trim().slice(0, 300); } };
const opens = async what => { sh('logcat -c'); sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`); let up = false; for (let i = 0; i < 16 && !up; i++) { await wait(2500); up = /Our week/.test(sh('uiautomator dump /sdcard/r.xml >/dev/null 2>&1; cat /sdcard/r.xml 2>/dev/null; true')); } yes(what + ' opens, with no crash', up && !/FATAL EXCEPTION/.test(sh('logcat -d | grep "FATAL EXCEPTION" || true'))); await shot('r2-' + what.replace(/\W+/g, '-')); sh('input keyevent HOME'); await wait(800); };
yes('2.13.2 as posted, and its way back, are here', fs.existsSync(WAS) && fs.existsSync(WAY));
if (fs.existsSync(WAS) && fs.existsSync(WAY)) {
  adb('uninstall', PKG); is('2.13.2, as it was posted, installs', over(WAS), 'Success'); const a = ver(); is('…it is 2.13.2, code 52', a.slice(0, 2), ['2.13.2', 52]); await opens('2.13.2');
  is('3.6 goes over it', over('dist/family-events.apk'), 'Success'); const b = ver(); is('…it is 3.6, code 66, with nothing cleared', b, ['3.6', 66, a[2]]); await opens('3.6 over it');
  is('the way back goes over 3.6', over(WAY), 'Success'); const c = ver(); is('…it is 2.13.2 again, code 67, with nothing cleared', c, ['2.13.2', 67, a[2]]); await opens('2.13.2 again');
}
console.log(`\n${ok} passed, ${bad} failed`); if (bad === 0) console.log('RELEASE OK');
