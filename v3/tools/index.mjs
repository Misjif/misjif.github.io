// A map of the code, for whoever picks the app up next: every top-level name in each file, with its line, in the order the page
// loads them. Reading this costs a small part of reading the code itself; then read only the files the next step touches.
//   node v3/tools/index.mjs > /tmp/code-index.md
import { readFileSync, readdirSync } from 'node:fs';
const V3 = new URL('..', import.meta.url).pathname, A = V3 + 'app/src/main/assets/', J = V3 + 'app/src/main/java/app/blackmoor/familyevents/';
const SKIP = new Set(['fb.js', 'qr.js', 'fe-config.js']);   // bundles and a file the build writes
const say = L => (L.slice(0, 8).map(l => l.replace(/^\s*(\/\/|\/\*\*|\*)\s?/, '')).find(l => /^[A-Z0-9]/.test(l) && !/^(One of the app|Lexington Family Events \d)/.test(l) && !/^'use strict'/.test(l)) ?? '').slice(0, 150);
const out = ['# Code index (made by v3/tools/index.mjs: run it again rather than trusting an old copy)', '',
  'Page scripts share one scope, so a name is defined once across all of them. To find what a button does, search for `name:` in the *_ACTS tables (shell.js spreads them into ACTS); panels are `PANELS.name`; pages are in `PAGES` (shell.js).', ''];
// the page, in the order index.html loads it
const order = [...readFileSync(A + 'index.html', 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !SKIP.has(f) && !f.startsWith('vendor/'));
out.push('## The page (v3/app/src/main/assets), in load order', '');
for (const f of order) {
  const L = readFileSync(A + f, 'utf8').split('\n'), names = [];
  L.forEach((l, i) => {
    let m = /^(?:export\s+)?(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/.exec(l);
    if (m) { names.push(m[1] + ':' + (i + 1)); return; }
    m = /^(PANELS|PAGES|ACTS|S)\.([A-Za-z_$][\w$]*)\s*=/.exec(l); if (m) names.push(m[1] + '.' + m[2] + ':' + (i + 1));
  });
  out.push('**' + f + '** (' + L.length + ' lines). ' + say(L), '', names.join(', ') || '(nothing at the top)', '');
}
out.push('Also: app.css (the look; its first lines list the color tokens), index.html (the security policy and load order).', '');
// the phone side
out.push('## The phone side (v3/app/src/main/java/app/blackmoor/familyevents)', '');
for (const f of readdirSync(J).filter(f => f.endsWith('.java')).sort()) {
  const L = readFileSync(J + f, 'utf8').split('\n'), names = [];
  L.forEach((l, i) => {
    let m = /^\s{4}(?:(?:public|private|protected|static|final|abstract)\s+)*(?:class|interface|enum)\s+(\w+)/.exec(l);
    if (m) { names.push('class ' + m[1] + ':' + (i + 1)); return; }
    m = /^\s{4,8}(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:public|private|protected|static|final|synchronized|native|abstract)\s+)+(?:<[^>]+>\s+)?[\w<>\[\],.? ]+?\s+(\w+)\s*\([^;]*$/.exec(l);
    if (m && !/^(if|for|while|switch|return|new|catch)$/.test(m[1])) names.push(m[1] + ':' + (i + 1));
  });
  const d = L.findIndex(l => /^\s{0,4}\/\*\*/.test(l)), about = d < 0 ? '' : (L[d].replace(/^\s*\/\*\*\s?/, '').replace(/\*\/\s*$/, '') || (L[d + 1] ?? '').replace(/^\s*\*\s?/, '')).slice(0, 150);
  out.push('**' + f + '** (' + L.length + ' lines). ' + about, '', names.join(', '), '');
}
console.log(out.join('\n'));
