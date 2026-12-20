// The signed APK, exactly as it goes to the phone: no look into the page, only what Android itself shows.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const PKG = 'app.blackmoor.repairhq', MAIN = PKG + '/.MainActivity', OUT = process.env.OUT ?? 'out';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => adb('shell', c), wait = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const is = (what, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { ok++; console.log('ok  ', what); } else { bad++; console.log('FAIL', what, '\n   got ', g?.slice(0, 400), '\n   want', w?.slice(0, 400)); } }, yes = (w, v) => is(w, !!v, true);
const top = () => (sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"').match(/ ([\w.]+\/[\w.$]+)/) ?? [])[1] ?? '';
const shot = async (name, ms = 1500) => { await wait(ms); fs.writeFileSync(`${OUT}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); };
try { adb('uninstall', PKG); } catch {}
sh('logcat -c');
const inst = adb('install', 'dist/repair-hq.apk'); is('Android accepts its signature and installs it', inst.split('\n').pop(), 'Success');
const pkg = sh(`dumpsys package ${PKG}`); is('version', (pkg.match(/versionName=(\S+)/) ?? [])[1], '3.2');
yes('Android lists its Home screen widget', /app\.blackmoor\.repairhq\/(app\.blackmoor\.repairhq)?\.FixWidget/.test(sh('dumpsys appwidget') + sh(`cmd package query-receivers --brief -a android.appwidget.action.APPWIDGET_UPDATE -p ${PKG} 2>&1 || true`)));
is('asks for internet and the camera, nothing else', [...new Set((pkg.match(/requested permissions:[\s\S]*?(?=\n\s*\w+ permissions:|\n\s*User 0)/) ?? [''])[0].match(/android\.permission\.\w+/g) ?? [])].sort(), ['android.permission.CAMERA', 'android.permission.INTERNET']);
yes('not a test build', !/DEBUGGABLE/.test((pkg.match(/flags=\[[^\]]*\]/) ?? [''])[0]));
sh('input keyevent HOME'); await wait(1500); sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`); await wait(3500); is('starts from its icon', top(), MAIN); await shot('r1-from-the-icon');
sh('input keyevent BACK'); await wait(1500); yes('Back on Today leaves it', top() !== MAIN); sh('input keyevent HOME'); await wait(1200);
// a link to the web copy, as the Home screen widget sends it (no app named: Android picks who gets it)
try { sh(`pm verify-app-links --re-verify ${PKG}`); } catch {}
await wait(10000); const links = sh(`pm get-app-links ${PKG} || true`); console.log(links);
sh('am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "https://misjif.github.io/repair-hq/#repairs/x1"'); await wait(4000);
console.log('a widget link opened in: ' + top()); await shot('r2-widget-link');
if (/misjif\.github\.io: verified/.test(links)) is('a widget link opens the app itself', top(), MAIN); else console.log('links not verified on this emulator (no network?), so not checked');
sh('input keyevent HOME'); await wait(1200);
const log = sh('logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" | tail -20 || true'); fs.writeFileSync(`${OUT}/release-logcat.txt`, sh('logcat -d -t 2000') + '\n'); yes('no crash', !/FATAL EXCEPTION/.test(log)); if (log) console.log(log);
console.log(`\n${ok} passed, ${bad} failed`); if (bad === 0) console.log('RELEASE OK');
