// 3.7: his phone, as it was updated: the real 3.2, then the real 3.6 over it, each started cold with and without the moving farm wallpaper,
// timed, with the frames Android skipped and how busy the app is on the Home screen. Only adb (release builds have no look into the page).
// Run by phone.sh on a commit that says [repro].
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const PKG = 'app.blackmoor.familyevents', OUT = process.env.OUT ?? 'out/phone';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => { try { return adb('shell', c); } catch (e) { return String(e.stdout ?? ''); } }, wait = ms => new Promise(r => setTimeout(r, ms));
const ui = () => sh('uiautomator dump /sdcard/r.xml >/dev/null 2>&1; cat /sdcard/r.xml 2>/dev/null; true');
const shot = n => { try { fs.writeFileSync(`${OUT}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); } catch { } };
const log = m => { console.log(m); fs.appendFileSync(`${OUT}/repro.txt`, m + '\n'); };
const tapText = async re => { for (let i = 0; i < 8; i++) { const x = ui(); for (const m of x.matchAll(/<node [^>]*>/g)) { const t = (m[0].match(/ text="([^"]*)"/) ?? [])[1] ?? '', d = (m[0].match(/ content-desc="([^"]*)"/) ?? [])[1] ?? '', b = (m[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/) ?? []).slice(1).map(Number); if ((re.test(t) || re.test(d)) && b.length === 4) { sh(`input tap ${(b[0] + b[2]) >> 1} ${(b[1] + b[3]) >> 1}`); await wait(1500); return t || d; } } await wait(1000); } return ''; };
const up = async s => { const t0 = Date.now(); while (Date.now() - t0 < s * 1000) { const x = ui(); if (/Our week|Plans|Ideas|Find/.test(x) && /familyevents/.test(x)) return Date.now() - t0; await wait(1000); } return -1; };
const skipped = () => { const L = sh('logcat -d | grep -E "Skipped [0-9]+ frames" | grep -E " ' + pidOf() + ' " || true').match(/Skipped (\d+) frames/g) ?? []; return L.map(x => +x.match(/\d+/)[0]); };
const pidOf = () => sh(`pidof ${PKG}`).split(' ')[0] || 'none';
const busy = async () => { const p = pidOf(); if (p === 'none') return 'not running'; const a = sh(`cat /proc/${p}/stat`).split(' '), t1 = +a[13] + +a[14]; await wait(10000); const b = sh(`cat /proc/${p}/stat`).split(' '), t2 = +b[13] + +b[14]; return Math.round((t2 - t1) / 10) + '% of one core over 10 s'; };   // clock ticks are 1/100 s
const cold = async (label, n = 2) => { for (let i = 1; i <= n; i++) { sh(`am force-stop ${PKG}`); await wait(1500); sh('logcat -c'); sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`); const ms = await up(90); await wait(3000); const s = skipped(); log(`${label}, cold start ${i}: ${ms < 0 ? 'NOT UP in 90 s' : ms + ' ms'}; skipped frames: ${s.length ? s.join(', ') : 'none'}`); shot(`r-${label.replace(/\W+/g, '-')}-${i}`); } };
const homeBusy = async label => { sh('input keyevent HOME'); await wait(4000); log(`${label}, on the Home screen: the app uses ${await busy()}`); };
const setWall = async () => { sh(`am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT ${PKG}/.SkyWallpaper`); await wait(5000); const a = await tapText(/^Set wallpaper$|^Set$/i), b = await tapText(/home (screen )?and lock screen|both/i); sh('input keyevent HOME'); await wait(4000); log('moving wallpaper set: ' + a + ' / ' + b + ' → ' + /SkyWallpaper/.test(sh('dumpsys wallpaper | grep -i -E "component|SkyWallpaper" || true'))); };
fs.mkdirSync(OUT, { recursive: true });
try { adb('uninstall', PKG); } catch { }
log('install 3.2: ' + adb('install', 'out/v32.apk').split('\n').pop());
for (const p of ['POST_NOTIFICATIONS', 'READ_CALENDAR', 'WRITE_CALENDAR', 'ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION']) sh(`pm grant ${PKG} android.permission.${p}`);
sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`); log('3.2 first start ever: ' + await up(90) + ' ms'); await wait(5000);
await cold('3.2, no moving wallpaper'); await homeBusy('3.2, no moving wallpaper');
await setWall(); await homeBusy('3.2 with the moving wallpaper'); await cold('3.2 with the moving wallpaper');
log('install 3.6 over it: ' + adb('install', '-r', 'out/v36.apk').split('\n').pop()); await wait(3000);
await homeBusy('3.6 with the moving wallpaper'); await cold('3.6 with the moving wallpaper', 3);
const lc = sh('logcat -d -b all'); fs.writeFileSync(`${OUT}/repro-logcat.txt`, lc);
log('crashes: ' + ((sh('logcat -d -b crash 2>/dev/null | head -80') || 'none').slice(0, 3000)));
log('not responding: ' + ((lc.match(/ANR in [^\n]+/g) ?? []).join(' | ') || 'none'));
log('gfx: ' + sh(`dumpsys gfxinfo ${PKG} | grep -E "Total frames|Janky|90th|95th|99th" || true`).replace(/\n/g, ' | '));
