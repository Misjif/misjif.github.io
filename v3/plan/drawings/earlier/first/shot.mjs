// node shot.mjs file.html out.png [w] [h] [dpr] [selector]
import { chromium } from 'playwright'; import path from 'node:path';
const [f, out, w = 448, h = 998, d = 2, sel] = process.argv.slice(2); const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +d });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('  ' + m.text())); await p.goto('file://' + path.resolve(f)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
if (sel) await p.locator(sel).first().screenshot({ path: out }); else await p.screenshot({ path: out, fullPage: h === 'full' }); await b.close();
