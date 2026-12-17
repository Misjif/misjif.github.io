// the signed APK, exactly as it goes to the phone: no look into the page, only what Android itself shows
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const PKG = 'app.little.milestones', MAIN = PKG + '/.MainActivity', OUT = process.env.OUT ?? 'out';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => adb('shell', c), wait = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const is = (what, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { ok++; console.log('ok  ', what); } else { bad++; console.log('FAIL', what, '\n   got ', g?.slice(0, 400), '\n   want', w?.slice(0, 400)); } }, yes = (w, v) => is(w, !!v, true);
const top = () => (sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"').match(/ ([\w.]+\/[\w.$]+)/) ?? [])[1] ?? '';
const shot = async (name, ms = 1500) => { await wait(ms); fs.writeFileSync(`${OUT}/${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); };
try { adb('uninstall', PKG); } catch {}
sh('logcat -c');
const inst = adb('install', 'dist/little-milestones.apk'); is('Android accepts its signature and installs it', inst.split('\n').pop(), 'Success');
const pkg = sh(`dumpsys package ${PKG}`); is('version', (pkg.match(/versionName=(\S+)/) ?? [])[1], '1.0'); is('asks for no permission', (pkg.match(/requested permissions:[\s\S]*?(?=\n\s*\w+ permissions:|\n\s*User 0)/) ?? [''])[0].match(/android\.permission\.\w+/g) ?? [], []);
yes('not a test build', !/DEBUGGABLE/.test((pkg.match(/flags=\[[^\]]*\]/) ?? [''])[0]));
// the widget's link: Android checks on its own whether misjif.github.io allows this app
let links = ''; sh(`pm verify-app-links --re-verify ${PKG}`); for (let i = 0; i < 30; i++) { await wait(2000); links = sh(`pm get-app-links ${PKG}`); if (/misjif\.github\.io: (verified|1024|none|legacy_failure)/.test(links) && !/: none/.test(links)) break; }
console.log(links); const verified = /misjif\.github\.io: verified/.test(links); console.log(verified ? 'APP LINK VERIFIED' : 'APP LINK NOT VERIFIED');
const o = sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://misjif.github.io/little-milestones/#w1_20788_p_18.1__15.98a07'`); await wait(2500); console.log(o.split('\n').filter(x => /Status|Activity|TotalTime/.test(x)).join(' | '));
if (verified) is('the widget’s link opens the app, with no question', top(), MAIN); await shot('r1-from-the-widget-link');
sh('input keyevent HOME'); await wait(1500); sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`); await wait(2500); is('starts from its icon', top(), MAIN); await shot('r2-from-the-icon');
sh('input keyevent BACK'); await wait(1500); sh('input keyevent HOME'); await wait(1200);
const log = sh('logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime" | tail -20 || true'); fs.writeFileSync(`${OUT}/release-logcat.txt`, sh('logcat -d -t 2000') + '\n'); yes('no crash', !/FATAL EXCEPTION/.test(log)); if (log) console.log(log);
console.log(`\n${ok} passed, ${bad} failed`); if (bad === 0) console.log('RELEASE OK');
