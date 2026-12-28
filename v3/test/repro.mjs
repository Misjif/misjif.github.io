// 3.7: his phone, as it was updated: the real 3.2 from its release, the moving wallpaper set, then the real 3.6 over it. Does it start?
// Only adb and what Android shows (release builds have no look into the page). Run by phone.sh on a commit that says [repro].
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const PKG = 'app.blackmoor.familyevents', OUT = process.env.OUT ?? 'out/phone';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => { try { return adb('shell', c); } catch (e) { return String(e.stdout ?? ''); } }, wait = ms => new Promise(r => setTimeout(r, ms));
const ui = () => sh('uiautomator dump /sdcard/r.xml >/dev/null 2>&1; cat /sdcard/r.xml 2>/dev/null; true');
const shot = n => { try { fs.writeFileSync(`${OUT}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 })); } catch { } };
const log = m => { console.log(m); fs.appendFileSync(`${OUT}/repro.txt`, m + '\n'); };
const tapText = async re => { for (let i = 0; i < 8; i++) { const x = ui(); for (const m of x.matchAll(/<node [^>]*>/g)) { const t = (m[0].match(/ text="([^"]*)"/) ?? [])[1] ?? '', d = (m[0].match(/ content-desc="([^"]*)"/) ?? [])[1] ?? '', b = (m[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/) ?? []).slice(1).map(Number); if ((re.test(t) || re.test(d)) && b.length === 4) { sh(`input tap ${(b[0] + b[2]) >> 1} ${(b[1] + b[3]) >> 1}`); await wait(1500); return t || d; } } await wait(1000); } return ''; };
const up = async s => { const t0 = Date.now(); while (Date.now() - t0 < s * 1000) { const x = ui(); if (/Our week|Plans|Ideas|Find/.test(x) && /familyevents/.test(x)) return Date.now() - t0; await wait(1500); } return -1; };
const open = () => sh(`monkey -p ${PKG} -c android.intent.category.LAUNCHER 1`);
fs.mkdirSync(OUT, { recursive: true });
try { adb('uninstall', PKG); } catch { }
sh('logcat -c'); log('install 3.2: ' + adb('install', 'out/v32.apk').split('\n').pop());
for (const p of ['POST_NOTIFICATIONS', 'READ_CALENDAR', 'WRITE_CALENDAR', 'ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION']) sh(`pm grant ${PKG} android.permission.${p}`);
open(); log('3.2 starts in ms: ' + await up(60)); await wait(4000); shot('r1-3.2');
sh(`am start -a android.service.wallpaper.CHANGE_LIVE_WALLPAPER --ecn android.service.wallpaper.extra.LIVE_WALLPAPER_COMPONENT ${PKG}/.SkyWallpaper`); await wait(5000);
log('wallpaper: ' + (await tapText(/^Set wallpaper$|^Set$/i)) + ' / ' + (await tapText(/home (screen )?and lock screen|both/i)));
sh('input keyevent HOME'); await wait(6000); log('wallpaper set: ' + /SkyWallpaper/.test(sh('dumpsys wallpaper | grep -i -E "component|SkyWallpaper" || true')));
shot('r2-home-3.2');
sh('logcat -c'); log('install 3.6 over it: ' + adb('install', '-r', 'out/v36.apk').split('\n').pop()); await wait(5000);
open(); const u1 = await up(90); log('3.6 first start in ms: ' + u1); shot('r3-3.6-first'); await wait(5000);
sh(`am force-stop ${PKG}`); await wait(1500); open(); log('3.6 second start in ms: ' + await up(60)); shot('r4-3.6-second');
sh('input keyevent HOME'); await wait(8000); open(); log('3.6 from Home again in ms: ' + await up(60)); shot('r5-3.6-third');
const lc = sh('logcat -d'); fs.writeFileSync(`${OUT}/repro-logcat.txt`, lc);
log('crashes: ' + ((lc.match(/FATAL EXCEPTION[\s\S]{0,700}/g) ?? []).slice(0, 2).join('\n---\n') || 'none'));
log('not responding: ' + ((lc.match(/ANR in [^\n]+/g) ?? []).join(' | ') || 'none'));
log('the app started this many times: ' + (lc.match(/Start proc \d+:app\.blackmoor\.familyevents/g) ?? []).length);
log('page errors: ' + ((lc.match(/[^\n]*(Uncaught|chromium: \[INFO:CONSOLE)[^\n]*/g) ?? []).slice(0, 12).join('\n') || 'none'));
log('skipped frames: ' + ((lc.match(/Skipped \d+ frames[^\n]*/g) ?? []).slice(0, 6).join(' | ') || 'none'));
log('crash buffer: ' + (sh('logcat -d -b crash 2>/dev/null | head -60') || 'empty').slice(0, 3000));
