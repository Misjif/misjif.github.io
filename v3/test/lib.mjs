// What the phone test and the looks share: the emulated phone through adb, and a look into the page (test build only). With FAKE=<file>
// that file stands in for the phone (a browser on this computer), to try the steps that live in the page before a run on Android.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
// 3.8: THE PINNED CLOCK. phone.sh sets the phone to 9:30 in the morning, Lexington time, on the coming Thursday, and says how far that is
// from this computer's clock (FE_CLOCK_OFF, in ms). The stand-in sites (mock.mjs) and this side of the test go by the same clock, so every
// run sees the same hour and weekday: no quiet hours, no midnight, always a Thursday. A restart reads the computer's time, so the restart
// step puts the pinned clock back on (test/clock.sh)
export const CLOCK = { off: Number(process.env.FE_CLOCK_OFF) || 0 };
if (CLOCK.off) { const D0 = Date, now0 = D0.now; globalThis.Date = class extends D0 { constructor(...a) { a.length ? super(...a) : super(now0() + CLOCK.off); } static now() { return now0() + CLOCK.off; } }; }
export const OUT = process.env.OUT ?? 'out', PKG = 'app.blackmoor.familyevents', MAIN = PKG + '/.MainActivity', LAB = PKG + '/.WidgetLab', BASE = 'http://127.0.0.1:9334';
const fake = process.env.FAKE ? await import(process.env.FAKE) : null;
export const FAKE = !!fake;
export const adb = fake ? fake.adb : (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 }).trim(), sh = c => adb('shell', c), wait = fake ? fake.wait : ms => new Promise(r => setTimeout(r, ms));
export const N = { ok: 0, bad: 0, skipped: 0 };
export const is = (what, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { N.ok++; console.log('ok  ', what); } else { N.bad++; console.log('FAIL', what, '\n   got ', g?.slice(0, 400), '\n   want', w?.slice(0, 400)); } }, yes = (w, v) => is(w, !!v, true);
export const skip = why => { N.skipped++; console.log('SKIPPED ' + why); };
export const screen = fake ? fake.screen : async () => execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 });
export const shot = async (name, ms = 900) => { await wait(ms); fs.writeFileSync(`${OUT}/${name}.png`, await screen()); };
let ws, n = 0; const open = new Map();
const raw = async expression => { const id = ++n, m = await new Promise((y, z) => { open.set(id, y); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); setTimeout(() => z(new Error('no answer: ' + expression.slice(0, 80))), 20000); }); if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400)); return m.result?.result?.value; };
export const js = fake ? fake.js : raw;
// 3.16: a touch adb can't make (two fingers), through the page's own debugger; null when the WebView won't
export const cdp = (method, params) => fake ? null : new Promise(y => { const id = ++n; open.set(id, y); ws.send(JSON.stringify({ id, method, params })); setTimeout(() => y(null), 5000); });
export const attach = fake ? fake.attach : async () => { ws?.close(); for (let i = 0; i < 60; i++) { try { const pid = sh('pidof ' + PKG).split(' ')[0]; adb('forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + pid); const list = await (await fetch('http://127.0.0.1:9222/json')).json(), page = list.find(x => x.type === 'page' && x.url.includes('index.html')); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl.replace('localhost', '127.0.0.1')); await new Promise((y, z) => { ws.onopen = y; ws.onerror = z; }); ws.onmessage = e => { const m = JSON.parse(e.data); open.get(m.id)?.(m); open.delete(m.id); }; if (await js('typeof FamilyAndroid') === 'object' && await js('!!window.FE')) return; } } catch {} await wait(500); } throw new Error('the page did not come up'); };
export const bye = () => { ws?.close(); fake?.bye?.(); };
export const until = async (expr, ms = 30000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await js(expr)) return true; } catch {} await wait(400); } return false; };
export const text = q => js(`document.querySelector(${JSON.stringify(q)})?.innerText.replace(/\\s+/g,' ').trim() ?? null`), count = q => js(`document.querySelectorAll(${JSON.stringify(q)}).length`), has = q => js(`!!document.querySelector(${JSON.stringify(q)})`);
export const body = () => js('(document.getElementById("sheet").hidden ? document.getElementById("view") : document.getElementById("panel")).innerText.replace(/\\s+/g, " ")');
// a real touch, on what's showing: a thing under the bars is first scrolled into view (in the page, or in the page open over it)
export const at = async (q, fx = .5, fy = .5) => { const r = await js(`(()=>{const L=[...document.querySelectorAll(${JSON.stringify(q)})],on=x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0;},e=L.find(on);if(!e)return null;const fixed=!!e.closest('#tabs,.bar,.top,#tour,#pnl .b,#toast');const a=e.getBoundingClientRect();if(!fixed&&(a.top<130||a.bottom>innerHeight-130))e.scrollIntoView({block:'center',inline:'nearest'});const c=e.getBoundingClientRect();if(c.left<0||c.right>innerWidth)e.scrollIntoView({block:'nearest',inline:'center'});const b=getComputedStyle(e).display==='inline'?e.getClientRects()[0]:e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,devicePixelRatio]})()`); if (!r) throw new Error('not there: ' + q); await wait(300);
  for (let i = 0; i < 16 && await js(`(e => !!e?.closest('#toast') && !${JSON.stringify(q)}.includes('toast'))(document.elementFromPoint(${r[0] + r[2] * fx}, ${r[1] + r[3] * fy}))`); i++) await wait(500);   // a message over it: it goes by itself
  return [Math.round((r[0] + r[2] * fx) * r[4]), Math.round((r[1] + r[3] * fy) * r[4])]; };
export const tap = async (q, fx, fy, ms = 800) => { const [x, y] = await at(q, fx, fy); await wait(120); sh(`input tap ${x} ${y}`); await wait(ms); }, key = async (k, ms = 1000) => { sh('input keyevent ' + k); await wait(ms); };
export const top = () => { for (let i = 0; i < 2; i++) { try { const m = sh('dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"').match(/ ([\w.]+\/[\w.$]+)/); if (m) return m[1]; } catch {} } return ''; };   // an empty look (mid-change) is "", not a stopped step
export const start = async () => { const o = sh(`am start -W -n ${MAIN} --es testBase ${BASE}`); await wait(1500); return o; };
export const ensure = async () => { if (top() !== MAIN) { await start(); await attach(); return; } try { await Promise.race([js('1'), new Promise((y, z) => setTimeout(() => z(new Error('slow')), 3000))]); } catch { await attach(); } };
export const back = async () => { await key('BACK', 1200); };
export const home = async () => { for (let i = 0; i < 5 && top() !== MAIN; i++) { await key('BACK', 1000); if (/launcher/i.test(top())) break; } if (top() !== MAIN) { await start(); await attach(); } else await ensure(); };
// every page over the tabs closed, then a tab, at its top
export const tab = async (t = 'today', ms = 900) => { await js(`(() => { for (let i = 0; i < 8 && (FE.S.pnl || FE.S.open || FE.S.info || FE.S.idea); i++) FE.back(); FE.S.sel = null; FE.S.nightx = FE.today(); FE.ACTS.tab({ dataset: { tab: ${JSON.stringify(t)} } }); FE.paint(); scrollTo(0, 0); })()`); await wait(ms); };
// and with nothing planned (3.7: and nothing called off)
export const clean = async () => { await js('(() => { for (let i = 0; i < 8 && (FE.S.pnl || FE.S.open || FE.S.info || FE.S.idea || FE.S.fmap); i++) FE.back(); FE.S.sel = null; for (const k of Object.keys(FE.S.plans)) typeof planBack === "function" ? planBack(k) : FE.ACTS.unplan({ dataset: { p: k } }); if (FE.S.plansOff) { FE.S.plansOff = {}; store.set("plansOff", {}); } const qa = (D.clockOf(Date.now()) + 720) % 1440; FE.S.prefs.quiet = [qa, (qa + 1) % 1440]; store.set("prefs", FE.S.prefs); FE.ACTS.tab({ dataset: { tab: "today" } }); FE.paint(); scrollTo(0, 0); })()'); await wait(900); };   // 3.7: quiet hours 12 hours from now, so a run at night isn't held by them
// ONLY=regex runs just the steps it names (and the first start), for a quick look at one thing
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
// 3.7: before each step, the quiet hours are put 12 hours from now (and so reach Android), so a run at night isn't held by them; a step
// about quiet hours sets its own
// 3.8: a partial run (ONLY, and [retest]) has Android allow notifications and location before its first step after the first start: the full
// test allows them through Android's own screens in the weekly check-in and in How was it, which a partial run may not run
let allowed = !ONLY || FAKE; const allow = () => { allowed = true; for (const p of ['POST_NOTIFICATIONS', 'ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION']) { try { sh(`pm grant ${PKG} android.permission.${p} 2>&1 || true`); } catch {} } console.log('(a partial run: notifications and location allowed)'); };
export const step = async (name, f, first = false) => { if (ONLY && !first && !ONLY.test(name)) return; const t = performance.now(); console.log('· ' + name); try { if (!first) { if (!allowed) allow(); await ensure(); await js('(() => { const qa = (D.clockOf(Date.now()) + 720) % 1440, q = [qa, (qa + 1) % 1440]; if (JSON.stringify(FE.S.prefs.quiet) !== JSON.stringify(q)) { FE.S.prefs.quiet = q; store.set("prefs", FE.S.prefs); FE.paint(); } return 1; })()').catch(() => 0); } await f(); } catch (e) { N.bad++; console.log('FAIL', name, 'stopped:', String(e.message ?? e).slice(0, 500)); await shot('stopped-' + name.replace(/\W+/g, '-')).catch(() => {}); try { sh('cmd statusbar collapse'); } catch {} } console.log('  (' + Math.round((performance.now() - t) / 1000) + ' s)'); };   // the notifications closed too, or the next step's taps land there
// what's on the screen outside the page: the widget, the notifications, other apps
export const ui = () => { try { sh('uiautomator dump /sdcard/ui.xml'); return sh('cat /sdcard/ui.xml'); } catch { return ''; } };
const unx = s => s.replace(/&(amp|lt|gt|quot|apos|#39|#10);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", '#10': '\n' })[e]);   // the dump writes & as &amp;
export const findAll = (xml, re) => { const out = []; for (const m of xml.matchAll(/<node [^>]*>/g)) { const t = unx((m[0].match(/ text="([^"]*)"/) ?? [])[1] ?? ''), d = unx((m[0].match(/ content-desc="([^"]*)"/) ?? [])[1] ?? ''); if (re.test(t) || re.test(d)) { const b = m[0].match(/bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"/); if (b) out.push({ t: re.test(t) ? t : d, x: (+b[1] + +b[3]) >> 1, y: (+b[2] + +b[4]) >> 1, b: b.slice(1).map(Number) }); } } return out; }, find = (xml, re) => findAll(xml, re)[0] ?? null;
export const tapWords = async (re, ms = 1500) => { let xml = ''; for (let i = 0; i < 12; i++) { xml = ui(); const f = find(xml, re); if (f) { sh(`input tap ${f.x} ${f.y}`); await wait(ms); return f; } await wait(800); } fs.writeFileSync(`${OUT}/ui-missing.xml`, xml); throw new Error('no ' + re + ' on the screen'); };
export const ask = (url, id) => js(`new Promise(ok => { const old = FEnative.net; FEnative.net = (i, st, body) => { if (i === ${id}) { FEnative.net = old; ok([st, String(body).slice(0, 80)]); } else old(i, st, body); }; FamilyAndroid.fetch(${id}, ${JSON.stringify(url)}); })`);
export const loaded = () => until('window.FE && !FE.S.loading && FE.S.events.length > 10', 45000);
export const seen = async () => (await (await fetch(BASE + '/_seen')).json());
// THE WIDGET, through Android's own widget host on a test screen (WidgetLab, test build only)
export const prefs = () => { try { return sh(`run-as ${PKG} cat shared_prefs/widget.xml`); } catch { return ''; } };
export const model = () => { const m = /name="model">([^<]*)</.exec(prefs()); try { return m ? JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')) : null; } catch { return null; } };
export const lab = async (sizes, ms = 2000) => { sh(`am start -W --activity-clear-task -n ${LAB} --es sizes "${sizes}"`); await wait(1500);
  for (let i = 0; i < 30 && /Open the app once/.test(ui()); i++) await wait(700);   // a new widget shows its first picture until its update comes
  await wait(ms); };
