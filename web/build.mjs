// Builds her iPhone web app from the Android app's own screens: node web/build.mjs <out folder>
// Same files, plus: web.js (sets FE_WEB), web.css (the phone's safe areas), the manifest and icons (full screen, its own icon),
// sw.js (quick starts), and fe-config.js from the environment (FE_FIREBASE), as the Android build makes it.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const OUT = process.argv[2] ?? 'dist-web', A = 'app/src/main/assets', W = 'web';
const version = (fs.readFileSync('app/build.gradle.kts', 'utf8').match(/versionName = "([^"]+)"/) ?? [])[1] ?? 'dev';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const f of ['app.css', 'app.js', 'data.js', 'ideas.js', 'icons.js', 'fb.js', 'qr.js', 'pair.js']) fs.copyFileSync(path.join(A, f), path.join(OUT, f));
for (const f of ['web.js', 'web.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png']) fs.copyFileSync(path.join(W, f), path.join(OUT, f));
fs.writeFileSync(path.join(OUT, 'sw.js'), fs.readFileSync(path.join(W, 'sw.js'), 'utf8').replace('fe-web-VERSION', 'fe-web-' + version));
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
