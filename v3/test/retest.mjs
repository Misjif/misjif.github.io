// 3.8: [retest <commit>] (phone.sh): the steps that failed in that commit's run, run again by themselves, and the two runs counted together.
//   node test/retest.mjs only EARLIER.txt            the pattern for ONLY (lib.mjs): the failed steps, and the steps before them that later
//                                                    ones lean on. Nothing, and exit 1, if it isn't clear (a failure outside the steps, no
//                                                    count at the end, a count that doesn't match, or nothing failed)
//   node test/retest.mjs merge EARLIER.txt NOW.txt SHA  test.txt: this run's checks for the steps it ran (and the first start, the crash check),
//                                                    the earlier run's for the rest, in the test's order, and "N passed, M failed" for all of it
import fs from 'node:fs';
const LEAN = ['the calendar', 'her work days', 'the weekly check-in and this weekend', 'his own event sources', 'how was it, once he has left'];   // the calendar's
// setup, her work days, notifications allowed (the check-in), his own sources, location allowed (how was it): later steps lean on them
const HEAD = /^· (.+)$/, TIME = /^  \(\d+ s/, END = /^(\d+) passed, (\d+) failed|^partial run \(/;
const parse = text => {   // the lines before the first step, each step's (its name, to its time), the lines between and after, and the count
  const r = { pre: [], steps: [], rest: [], end: null }; let cur = null;
  for (const l of text.replace(/\r/g, '').split('\n')) {
    const h = HEAD.exec(l);
    if (h) { cur = { name: h[1], lines: [l] }; r.steps.push(cur); }
    else if (cur) { cur.lines.push(l); if (TIME.test(l)) cur = null; }
    else if (END.test(l)) r.end = l;
    else (r.steps.length ? r.rest : r.pre).push(l);
  }
  return r;
};
const fails = L => L.filter(l => /^FAIL/.test(l)).length, oks = L => L.filter(l => /^ok  /.test(l)).length, skips = L => L.filter(l => /^SKIPPED/.test(l)).length;
const esc = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const [what, a, b, sha] = process.argv.slice(2);
if (what === 'only') {
  const e = parse(fs.readFileSync(a, 'utf8')), m = /^(\d+) passed, (\d+) failed/.exec(e.end ?? ''), bad = e.steps.filter(s => fails(s.lines));
  const all = [...e.pre, ...e.rest, ...e.steps.flatMap(s => s.lines)];
  if (!m || fails([...e.pre, ...e.rest]) || fails(all) !== +m[2] || !bad.length) process.exit(1);
  const last = e.steps.indexOf(bad.at(-1)), names = e.steps.filter((s, i) => bad.includes(s) || (LEAN.includes(s.name) && i < last)).map(s => s.name);
  console.log('^(?:' + names.map(esc).join('|') + ')$');
} else if (what === 'merge') {
  const e = parse(fs.readFileSync(a, 'utf8')), n = parse(fs.readFileSync(b, 'utf8')), ran = new Map(n.steps.map(s => [s.name, s])), out = [];
  const kept = e.steps.filter(s => !ran.has(s.name)), short = String(sha).slice(0, 7);
  out.push(`A retest of ${short}: the app's code is the same as there. This run's steps: ${n.steps.map(s => s.name).join(' · ')}.`,
    `The other ${kept.length} steps are as they passed in ${short} (their times say so).`, '', ...n.pre);
  for (const s of e.steps) out.push(...(ran.get(s.name)?.lines ?? s.lines.map(l => TIME.test(l) ? l.replace(/\)$/, `, in ${short})`) : l)));
  for (const s of n.steps) if (!e.steps.some(x => x.name === s.name)) out.push(...s.lines);
  out.push(...n.rest);
  if (!n.end) out.push('', 'This run stopped before its count: not counted as passed.', `${oks(out)} passed, ${fails(out) + 1} failed`);
  else { const k = skips(out); out.push('', `${oks(out)} passed, ${fails(out)} failed` + (k ? `, ${k} skipped` : '')); }
  console.log(out.join('\n'));
} else { console.log('node test/retest.mjs only EARLIER.txt | merge EARLIER.txt NOW.txt SHA'); process.exit(2); }
