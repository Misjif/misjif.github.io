// The Firebase project's web config, from the environment (the repository secret FE_FIREBASE: the `firebaseConfig = { … }` block
// copied from the Firebase console), as a script both apps load: fe-config.js. Without it, pairing stays off (null).
// node web/config.mjs > app/src/main/assets/fe-config.js
const raw = process.env.FE_FIREBASE ?? '', cfg = {};
for (const m of raw.matchAll(/(\w+)\s*:\s*["']([^"']+)["']/g)) cfg[m[1]] = m[2];
const ok = ['apiKey', 'projectId', 'appId', 'databaseURL'].every(k => cfg[k]);
if (raw.trim() && !ok) console.error('FE_FIREBASE is missing ' + ['apiKey', 'projectId', 'appId', 'databaseURL'].filter(k => !cfg[k]).join(', ') + ': pairing stays off. Copy the whole firebaseConfig block after the database exists.');
const keep = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
process.stdout.write('// Made by the build from the repository secret FE_FIREBASE (the Firebase project\'s web config). Without it, pairing stays off.\nwindow.FE_FIREBASE = ' + (ok ? JSON.stringify(Object.fromEntries(keep.filter(k => cfg[k]).map(k => [k, cfg[k]]))) : 'null') + ';\n');
