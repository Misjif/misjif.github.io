// Pictures only, no checks: the widget in its sizes and states, the small ones, the notifications, and a few pages as the phone draws them.
// Runs instead of the phone test on a commit that says [look].
import { adb, sh, js, wait, shot, key, tap, lab, tab, clean, start, attach, loaded, ensure, ui, OUT, PKG, step, back } from './lib.mjs'; import fs from 'node:fs';
adb('install', '-r', 'app/build/outputs/apk/debug/app-debug.apk');
await step('open', async () => { await start(); await attach(); console.log('loaded', await loaded()); await js('FE.S.tips.on = false; FE.ACTS.toff?.({ dataset: {} })').catch(() => {}); await tab('today', 2500); await shot('a1-home');
  for (const p of ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'POST_NOTIFICATIONS', 'READ_CALENDAR', 'WRITE_CALENDAR']) sh(`pm grant ${PKG} android.permission.${p} 2>&1 || true`);
  for (const [t, n] of [['explore', 'a2-find'], ['plan', 'a3-week'], ['plans', 'a4-plans'], ['ideas', 'a5-ideas']]) { await tab(t, 1500); await shot(n); }
  await js('FE.openSheet(FE.S.events.find(r => !r.deal && r.day > FE.today() && r.start >= 0).id)'); await wait(1500); await shot('a6-event'); await back(); }, true);
await step('widgets', async () => {
  console.log('grantbind:', sh(`appwidget grantbind --package ${PKG} --user 0 2>&1; true`) || 'done');
  await key('HOME', 800);
  const see = async (n, sizes) => { await lab(sizes, 2500); await shot(n, 300); fs.writeFileSync(`${OUT}/${n}.xml`, ui()); };
  await see('b1-374x600', '374x600'); await see('b2-374x419-326', '374x419,374x326'); await see('b3-374x204-70', '374x204,374x204,374x70'); await see('b4-179', '179x204,179x419'); await see('b5-small', 'next:179x204,search:374x70,pick:179x70,374x130'); await see('b5b-more', '374x170,374x240,179x300');
  // something planned today, and the week ahead
  await ensure(); await js(`(() => { const t = FE.today(), c = Math.floor((Date.now() - D.msOf(t, 0)) / 60000), s = Math.min(1290, Math.ceil((c + 75) / 15) * 15), p = FE.ideas.LIST.find(p => p.id === 'childrens'), id = 'idea|' + p.id + '|' + t; FE.S.plans[id] = { id, src: 'idea', ref: p.id, day: t, start: s, end: s + 90, title: p.n, place: p.area || '', cat: p.c, at: Date.now(), st: {} };
    const r = FE.S.events.filter(r => !r.deal && r.start >= 0 && r.day > t + 1); for (const x of [r[0], r[Math.floor(r.length / 2)]]) FE.ACTS.plan({ dataset: { id: x.id } }); FE.paint(); })()`); await wait(2500); await shot('a7-home-planned');
  await key('HOME', 800); await see('b6-plan-374x419-326', '374x419,374x326'); await see('b7-plan-374x204-70', '374x204,374x70,374x130'); await see('b8-plan-179', '179x204,179x419,next:179x204'); await see('b9-plan-374x600', '374x600');
  // the emails, under their cover and open
  await ensure(); sh(`cmd notification allow_listener ${PKG}/${PKG}.MailListener`); await wait(800); await js('FamilyAndroid.widgetTap("mail", "com.android.shell"); FamilyAndroid.mailSet(JSON.stringify({ on: true, n: 3, how: "tap", auto: 0 }))'); await wait(500);
  for (const [tag, from, subj] of [['fe1', 'Ann Smith', 'Lunch on Friday?'], ['fe2', 'Library', 'Your hold is ready to pick up'], ['fe3', 'School office', 'Early pickup Friday']]) { sh(`cmd notification post -t '${from}' ${tag} '${subj}'`); await wait(700); }
  await key('HOME', 800); await see('c1-mail-covered', '374x419,374x326'); const m = /content-desc="Emails, covered[^"]*"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(ui()); if (m) { sh(`input tap ${(+m[1] + +m[3]) >> 1} ${(+m[2] + +m[4]) >> 1}`); await wait(2000); } await shot('c2-mail-open');
  await see('c3-mail-open-204', '374x204,374x204'); await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "swipe" }))'); await wait(500); await key('HOME', 800); await see('c4-mail-swipe', '374x326,374x204'); { let k = 0; for (const m of ui().matchAll(/resource-id="[^"]*:id\/mlist"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)) { const [x0, y0, x1, y1] = m.slice(1).map(Number); sh(`input swipe ${(x0 + x1) >> 1} ${y1 - 8} ${(x0 + x1) >> 1} ${y0 - (y1 - y0)} 150`); await wait(1200); k++; } console.log('swiped', k); await shot('c4b-mail-swiped'); } await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ how: "corner" }))'); await wait(500); await key('HOME', 800); await see('c5-mail-corner', '374x326,374x204');
  await ensure(); await js('FamilyAndroid.mailSet(JSON.stringify({ on: false }))'); sh(`cmd notification disallow_listener ${PKG}/${PKG}.MailListener`);
});
await step('notifications', async () => {
  await ensure(); const open = async n => { sh('cmd statusbar expand-notifications'); await wait(2200); await shot(n, 200); sh('cmd statusbar collapse'); await wait(900); };
  sh('cmd statusbar expand-notifications'); await wait(1500); const all = /text="Clear all"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/i.exec(ui()); if (all) sh(`input tap ${(+all[1] + +all[3]) >> 1} ${(+all[2] + +all[4]) >> 1}`); await wait(1200); sh('cmd statusbar collapse'); await wait(800);
  await js(`FamilyAndroid.countdown(JSON.stringify({ id: 'x', title: 'Little Leapers', leave: Date.now() + 25 * 60000, start: Date.now() + 45 * 60000, moves: false, where: '100 Example Way, Lexington, KY 40507', steps: [{ at: Date.now() - 20 * 60000, w: 'Pack the bag' }, { at: Date.now() + 12 * 60000, w: 'Coats on' }] }))`); await wait(1500); await open('d1-countdown');
  await js('FamilyAndroid.countdown("null")'); await wait(500);
  await js(`FamilyAndroid.nudges(JSON.stringify([{ k: 'blook', at: Date.now() + 3000, title: 'Little Leapers today', text: 'Leave at 9:30 AM. The packing list is ready. 46° and cloudy, so take coats.', page: 'today' }, { k: 'ollook', at: Date.now() + 5000, title: 'Leave in 15 minutes', text: 'Little Leapers, 20 minutes away. Coats at 9:25.', page: 'outing' }, { k: 'slook', at: Date.now() + 7000, title: 'How was today?', text: 'Stories, a park, or a show: what did you do?', page: 'today' }]))`); await wait(14000); await open('d2-nudges');
  fs.writeFileSync(`${OUT}/notes.txt`, sh('dumpsys notification --noredact | grep -E "android.title=|android.text=|android.bigText=" || true'));
});
await step('the looks', async () => { await ensure(); await clean(); for (const k of ['light', 'phone', 'dark']) { await js(`FE.ACTS.look({ dataset: { k: '${k}' } })`); await tab('today', 1500); await shot('e-' + k + '-home'); await js('FE.openSheet(FE.S.events.find(r => !r.deal && r.day > FE.today() && r.start >= 0).id)'); await wait(1300); await shot('e-' + k + '-event'); await back(); } });
fs.writeFileSync(`${OUT}/logcat.txt`, sh('logcat -d -t 2500') + '\n'); process.exit(0);
