// DRAW A SCREEN with 3.0's own pieces, before it's built:  node draw.mjs 'a-front|w3' [out folder]
// The names are the keys of M5 in opts.js (settings), widgets.js and more.js. LOOK=dark|light|phone, DPR=1 to 3, AT='2026-12-26T09:10:00-05:00'.
// It opens the real app (../../app/src/main/assets) on a stand-in phone, adds the drawings to it, and saves NAME.png, and NAME-full.png for a
// page taller than the screen. It says so when something runs off the side. Needs Node and Playwright with Chromium: if it isn't installed
// here, say where it is with PLAYWRIGHT=/path/to/playwright/index.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { serve, phone } from './phone.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '../../app/src/main/assets'), re = new RegExp(process.argv[2] ?? '.'), OUT = path.resolve(process.argv[3] ?? 'out'), look = process.env.LOOK ?? 'dark', dpr = +(process.env.DPR ?? 2), port = 23000 + process.pid % 6000;
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const WWW = fs.mkdtempSync(path.join(os.tmpdir(), 'draw-')); fs.cpSync(APP, WWW, { recursive: true }); fs.mkdirSync(WWW + '/m5'); for (const f of fs.readdirSync(HERE + '/img')) fs.copyFileSync(path.join(HERE, 'img', f), WWW + '/m5/' + f); fs.mkdirSync(OUT, { recursive: true });
const srv = serve(WWW, port), browser = await chromium.launch(), bad = [], P = await phone({ browser, port, dpr, look, at: process.env.AT ?? '2026-12-26T09:10:00-05:00' }), pg = P.page; pg.on('pageerror', e => bad.push(e.message));
await pg.addStyleTag({ content: fs.readFileSync(HERE + '/m5.css', 'utf8') });
for (const f of ['base.js', 'opts.js', 'widgets.js', 'more.js']) { fs.copyFileSync(path.join(HERE, f), WWW + '/m5/' + f); await pg.addScriptTag({ url: `http://127.0.0.1:${port}/m5/${f}` }); }
for (const n of (await pg.evaluate(() => Object.keys(M5))).filter(n => re.test(n))) {
  const o = await pg.evaluate(n => { const { f, over, after, ...o } = M5[n]; return o; }, n), W = o.W ?? 448, H = o.H ?? 998, out = path.join(OUT, n + (look === 'dark' ? '' : '-' + look));
  await pg.setViewportSize({ width: W, height: H }); await pg.evaluate(n => m5show(n), n); await pg.waitForTimeout(o.wait ?? 380); await pg.evaluate(() => document.fonts.ready); await pg.screenshot({ path: out + '.png' });
  const h = await pg.evaluate(() => m5tall()); if (h > H + 16 && !o.short) { await pg.setViewportSize({ width: W, height: Math.min(4200, h) }); await pg.waitForTimeout(250); await pg.screenshot({ path: out + '-full.png' }); await pg.setViewportSize({ width: W, height: H }); }
  const over = await pg.evaluate(() => m5over()); console.log(n, W + 'x' + H, h > H ? 'tall ' + h : '', over.length ? 'OVER ' + over.join(' | ') : '');
}
if (bad.length) console.log('ERRORS', [...new Set(bad)].join('\n')); await browser.close(); srv.close(); fs.rmSync(WWW, { recursive: true, force: true }); process.exit(0);
