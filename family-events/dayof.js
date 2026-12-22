'use strict';
// Lexington Family Events 2.0: the day-of check.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

// DAY-OF CHECK (idea 1, 2.0 batch 2). The morning of a plan (from 6 AM), and for Now's Next up, the app reads the event's own page again and
// says what changed: no longer listed, cancelled or closed, sold out or full, and where to go in. Once a day for each event, at most three
// a day; the answers are kept in S.dayof (store 'dayof') as { day, at, ok, notes }. Her app gets them through the event's own page
const DAYOF_BAD = /\b(cancel+ed|postponed|closed (today|tonight|for the day)|sold[- ]out|no (more )?tickets|at capacity|rescheduled|weather (closure|cancellation))\b/i;
const IFWORDS = /\b(if|in case|may|might|could|will be|would be|subject to|in the event|policy|refunds?)\b/i;   // "in case of rain, it will be cancelled" is a rule, not news
const badNews = text => { for (const s of String(text ?? '').split(/(?<=[.!?\n])\s+/)) { const m = DAYOF_BAD.exec(s); if (m && !IFWORDS.test(s)) return m[0].toLowerCase(); } return ''; };
S.dayof = store.get('dayof', {});
const dayOfOf = r => { const k = r && S.dayof[r.id]; return k && k.day === today() ? k : null; };
let dayOfBusy = false;
const dayOfRun = async () => {
  if (WEB || BG || dayOfBusy || clock() < 360) return;
  const t = today(), want = [];
  for (const p of plansOn(t)) if (p.src === 'ev' && !p.maybe) want.push(find(p.ref) ?? { id: p.ref, title: p.title, day: t, gone: true });
  const nx = nextList()[0]; if (nx?.r && nx.r.day === t) want.push(nx.r);
  const L = [...new Map(want.filter(r => r && !dayOfOf(r)).map(r => [r.id, r])).values()].slice(0, 3);
  if (!L.length) return;
  dayOfBusy = true;
  try {
    for (const r of L) {
      const notes = []; let ok = true;
      if (r.gone || !S.events.some(e => e.id === r.id)) { notes.push('It isn’t listed for today any more. Check its page before you go.'); ok = false; }
      else if (r.src === 'K' && !r.deal) {
        try {
          const [ics, page] = await Promise.allSettled([get(D.PAGE + r.slug + '/ical/'), get(D.PAGE + r.slug + '/')]);
          if (ics.status === 'fulfilled') { const a = D.icalOf(ics.value); a.cost = page.status === 'fulfilled' && page.value ? D.costOf(page.value) : (aboutOf(r)?.cost ?? ''); a.at = now(); S.about[D.seriesOf(r)] = a; }
          const words = (ics.status === 'fulfilled' ? aboutOf(r)?.text ?? '' : '') + ' ' + (page.status === 'fulfilled' ? D.plain?.(page.value) ?? '' : '');
          const bad = badNews(words);
          if (bad) { notes.push('Their page now says “' + bad + '”. Check it before you go.'); ok = false; }
          if (ics.status !== 'fulfilled' && page.status !== 'fulfilled') { notes.push('Their page didn’t answer this morning.'); ok = null; }
        } catch { notes.push('Their page didn’t answer this morning.'); ok = null; }
      }
      const kn = D.knownOf(r);
      if (kn) notes.push('Use the ' + kn.where.split(',')[0] + ', ' + kn.addr.replace(/, Lexington, KY \d{5}$/, '') + '. Directions go there.');
      S.dayof[r.id] = { day: t, at: now(), ok, notes };
    }
    for (const k in S.dayof) if (S.dayof[k].day < t - 2) delete S.dayof[k];
    store.set('dayof', S.dayof); store.set('about', S.about); paint();
  } finally { dayOfBusy = false; }
};
// on the event's page: what the morning's check found
const dayOfBox = r => {
  const k = dayOfOf(r); if (!k) return '';
  const [cls, i, w] = k.ok === null ? ['z', 'refresh', 'Couldn’t check'] : k.ok ? ['g', 'check', 'Still on'] : ['r', 'alert', 'Changed'];
  return '<div class="box dayof' + (k.ok === false ? ' bad' : '') + '"><div class="do-h">' + ic('refresh') + '<b>' + (k.ok === null ? 'Tried' : 'Checked') + ' their page at ' + esc(D.hm(D.clockOf(k.at))) + '</b><span class="chip2 ' + cls + '">' + ic(i) + w + '</span></div>' +
    (k.notes.length ? '<ul>' + k.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '<p>Nothing changed since you planned it.</p>') + '</div>';
};
