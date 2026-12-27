// Builds her iPhone web app from the Android app's own screens: node web/build.mjs <out folder>
// Same files, plus: web.js (sets FE_WEB), web.css (the phone's safe areas), the manifest and icons (full screen, its own icon),
// sw.js (quick starts), and fe-config.js from the environment (FE_FIREBASE), as the Android build makes it.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const OUT = process.argv[2] ?? 'dist-web', A = 'app/src/main/assets', W = 'web';
const version = (fs.readFileSync('app/build.gradle.kts', 'utf8').match(/versionName = "([^"]+)"/) ?? [])[1] ?? 'dev';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
// 2.0: the app is in parts, so the files come from index.html itself (every script and style sheet, and the sky's pictures)
const page = fs.readFileSync(path.join(A, 'index.html'), 'utf8'), OWN = [...page.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))"/g)].map(m => m[1]).filter(f => f !== 'fe-config.js');
for (const f of OWN) { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.copyFileSync(path.join(A, f), path.join(OUT, f)); }
// and the folders the style sheet and the sky use: the fonts, the painted sky's pictures, the paintings, and the three looks (3.1)
const SKY = ['fonts', 'sky', 'art', 'looks'].filter(d => fs.existsSync(path.join(A, d))).flatMap(d => fs.readdirSync(path.join(A, d)).filter(f => !/\.txt$/.test(f)).map(f => d + '/' + f));
for (const f of SKY) { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.copyFileSync(path.join(A, f), path.join(OUT, f)); }
// 2.1: the page a shared event opens (e/): its own three files. 3.5: and everything it uses, inside e/ (its fonts, the paintings and the
// four skies), so e/ alone can go to main on a signed release while her app stays as it is (the workflow's e/ step); the pictures a
// text message shows (e/pics/, made by tools/paint/previews.py); and a copy of the page for each painting (e/party/ and so on), with
// that picture and "Come with us". Those copies ask for e.js and e.css one folder up. Links already sent (e/#…) keep their page
const SITE = 'https://misjif.github.io/family-events/', E = path.join(OUT, 'e');
const put = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
for (const f of ['index.html', 'e.js', 'e.css']) put(path.join(W, 'e', f), path.join(E, f));
for (const f of ['inter-400', 'inter-500', 'inter-600', 'display-700']) put(path.join(A, 'fonts', f + '.woff2'), path.join(E, 'fonts', f + '.woff2'));
for (const f of ['dawn', 'day', 'dusk', 'night']) put(path.join(A, 'sky', f + '-cloudy.webp'), path.join(E, 'sky', f + '-cloudy.webp'));
const eTmpl = fs.readFileSync(path.join(W, 'e', 'index.html'), 'utf8'), KINDS = fs.readdirSync(path.join(A, 'art')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
for (const k of KINDS) {
  const pic = path.join(W, 'e', 'pics', k + '.jpg');
  if (!fs.existsSync(pic)) throw new Error('e/pics/' + k + '.jpg is missing: python3 tools/paint/previews.py makes the picture for each painting');
  put(path.join(A, 'art', k + '.webp'), path.join(E, 'art', k + '.webp')); put(pic, path.join(E, 'pics', k + '.jpg'));
  let p = eTmpl; const sw = (a, b) => { if (!p.includes(a)) throw new Error('e/index.html changed: ' + a); p = p.replace(a, b); };
  sw('<title>An event, from Family Events</title>', '<title>Come with us</title>');
  sw('<meta property="og:title" content="An event, from Family Events">', '<meta property="og:title" content="Come with us">');
  sw('<meta property="og:description" content="The details, directions and a way to add it to your calendar. No app needed.">', '<meta property="og:description" content="An outing in Lexington">');
  sw('<meta property="og:image" content="' + SITE + 'e/pics/family.jpg">', '<meta property="og:image" content="' + SITE + 'e/pics/' + k + '.jpg">');
  sw('<link rel="stylesheet" href="e.css">', '<link rel="stylesheet" href="../e.css">'); sw('<script src="e.js"></script>', '<script src="../e.js"></script>');
  fs.mkdirSync(path.join(E, k), { recursive: true }); fs.writeFileSync(path.join(E, k, 'index.html'), p);
}
if (!KINDS.includes('family')) throw new Error('e/index.html shows the family painting, and there is none');
for (const f of ['web.js', 'web.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png']) fs.copyFileSync(path.join(W, f), path.join(OUT, f));
fs.writeFileSync(path.join(OUT, 'sw.js'), fs.readFileSync(path.join(W, 'sw.js'), 'utf8').replace('fe-web-VERSION', 'fe-web-' + version).replace("'FILES'", OWN.concat(SKY, ['web.css', 'web.js', 'fe-config.js']).map(f => JSON.stringify(f)).join(', ')));
fs.writeFileSync(path.join(OUT, 'fe-config.js'), execFileSync(process.execPath, [path.join(W, 'config.mjs')], { encoding: 'utf8' }));
let h = fs.readFileSync(path.join(A, 'index.html'), 'utf8');
const swap = (a, b) => { if (!h.includes(a)) throw new Error('index.html changed: ' + a); h = h.replace(a, b); };
swap('<title>Lexington Family Events</title>', '<title>Family Events</title>\n<link rel="manifest" href="manifest.webmanifest">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Family Events">\n<meta name="theme-color" content="#0E1633">\n<meta name="format-detection" content="telephone=no">\n<link rel="apple-touch-icon" href="icon-180.png">');
swap('<link rel="stylesheet" href="app.css">', '<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="web.css">');
swap('<script src="fe-config.js"></script>', '<script src="web.js"></script>\n<script src="fe-config.js"></script>');
// her browser reaches the forecast itself (the phone app asks it through Android); and the service worker and manifest are its own
swap("connect-src 'self'", "connect-src 'self' https://api.open-meteo.com");
swap("default-src 'self';", "default-src 'self'; manifest-src 'self'; worker-src 'self';");
swap('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">');
fs.writeFileSync(path.join(OUT, 'index.html'), h);
fs.writeFileSync(path.join(OUT, 'version.txt'), version + '\n');
console.log('her web app ' + version + ' → ' + OUT + ' (' + fs.readdirSync(OUT).length + ' files)');
