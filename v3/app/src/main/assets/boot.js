'use strict';
// 3.8: HOW IT STARTED. His report after the update from 3.2 to 3.6: the app didn't open, or took very long, from the icon and the widget
// alike, and nothing on the phone could say why. This part loads first and writes every start down (startLog): how long from here, the
// page's first script, to ready (when the phone lets its start picture go), each step that took over 200 ms, and each one that failed,
// by name, with its message and the top of its stack. The last 5 starts are kept, and the last 10 errors that came after them. A step that
// fails no longer stops the ones after it (BOOT.step: core.js, tix.js, look.js, shell.js), and a page that still can't show anything says
// so itself, with Start again and Copy for Claude. Settings, About, How it started shows it all, with what the phone saw (Starts.java).
// Only names of steps, times and messages go in: never an event, a name or a place.
const BOOT = (() => {
  const K = 'fe1.startLog', t0 = performance.now(), bg = /^#bg/.test(location.hash), AA = () => window.FamilyAndroid ?? null;
  let test = '', reached = false, down = false;
  // the phone test's hook, for one start only: 'throw:<a step>' makes that step fail, 'noready' never tells the phone it's ready. It comes
  // with the start from the phone (test builds), or is kept in the page (the stand-in, which loads the page again rather than restarting)
  if (!bg) try { test = String(AA()?.startTest?.() ?? ''); const t = localStorage.getItem('fe1.startTest'); if (t != null) { localStorage.removeItem('fe1.startTest'); test ||= String(JSON.parse(t) ?? ''); } } catch { }
  const read = () => { let v = null; try { v = JSON.parse(localStorage.getItem(K) ?? 'null'); } catch { } v = v && typeof v === 'object' && !Array.isArray(v) ? v : {}; if (!Array.isArray(v.starts)) v.starts = []; if (!Array.isArray(v.errors)) v.errors = []; return v; };
  const write = v => { try { localStorage.setItem(K, JSON.stringify(v)); } catch { } };
  const me = bg ? null : { at: Date.now(), ver: '', pre: Math.round(t0), ms: null, slow: [], fail: [] };   // pre: from the page's start to this script
  if (me) try { me.ver = String(AA()?.version?.() ?? ''); } catch { }
  // nothing of his: links, sites, emails and quoted text out of a message; the stack's top as code names and file:line
  const scrub = s => String(s).replace(/\b(?:https?|webcal):\/\/[^\s'"<>)]+/gi, '<link>').replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '<email>').replace(/\b(?:[a-z0-9-]{2,}\.)+(?:com|org|net|edu|gov|info|io|us)\b/gi, '<site>').replace(/"[^"]{3,}"/g, '"…"');
  const say = e => scrub(e instanceof Error ? e.name + ': ' + e.message : typeof e === 'string' ? e : (() => { try { return JSON.stringify(e); } catch { return String(e); } })()).slice(0, 160);
  const topOf = e => String(e?.stack ?? '').split('\n').filter(l => /^\s*at /.test(l) && !/boot\.js:/.test(l)).slice(0, 3).map(l => l.trim().slice(3).replace(/\(?(?:[a-z]+:\/\/[^/\s)]+\/)?([\w.-]+\.js):(\d+):(\d+)\)?/, '$1:$2:$3').slice(0, 70)).join(' < ');
  const save = () => { if (!me) return; const L = read(); L.starts = [...L.starts.filter(s => s?.at !== me.at), me].slice(-5); write(L); };
  if (me) save();   // at once, so a start that never gets to ready is still written down
  // a step that failed: in this start's record while it starts, and with the errors that came after once it's ready (the same one again counts up)
  const fail = (step, e, where = '') => {
    const msg = say(e), at = where || topOf(e);
    try { console.log('start: ' + step + ': ' + msg + (at ? ' (' + at + ')' : '')); } catch { }
    if (me && !reached) { if (me.fail.length < 8) me.fail.push({ step, msg, at }); save(); return; }
    const L = read(), x = L.errors.at(-1);
    if (x && x.step === step && x.msg === msg) { x.n = (x.n ?? 1) + 1; x.last = Date.now(); } else L.errors.push({ at: Date.now(), step, msg, where: at, ...(bg ? { bg: 1 } : {}) });
    L.errors = L.errors.slice(-10); write(L);
  };
  // each step on its own: one that throws is written down and the next goes on; or is what it gives then. Over 200 ms is written down too
  const step = (name, f, or) => {
    const t = performance.now();
    try { if (test === 'throw:' + name) throw new Error('made to fail, for the test'); return f(); }
    catch (e) { fail(name, e); return or; }
    finally { const ms = performance.now() - t; if (me && !reached && ms > 200) me.slow.push([name, Math.round(ms)]); }
  };
  const lap = name => { const ms = performance.now() - t0; if (me && !reached && ms > 200) me.slow.push([name, Math.round(ms)]); };   // the scripts themselves, up to here
  addEventListener('error', e => { if (e instanceof ErrorEvent) fail(e.filename ? String(e.filename).split('/').pop() : 'error', e.error ?? e.message, e.filename ? String(e.filename).split('/').pop() + ':' + e.lineno + ':' + e.colno : ''); });
  addEventListener('unhandledrejection', e => fail('promise', e.reason));
  // ready: the time is kept, and the phone told. If nothing at all shows, the page says so itself
  const ready = () => {
    if (reached || !me) return;
    const shows = !!document.getElementById('view')?.childElementCount;
    if (!shows) fail('start', new Error('nothing showed'));
    me.ms = Math.round(performance.now() - t0); reached = true; save();
    if (!shows) { stuck(); return; }
    if (test !== 'noready') try { AA()?.ready?.(); } catch { }
  };
  // the start failed before ready (a part that didn't load leaves names the rest need): the page's own words, Start again and Copy for Claude
  const stuck = () => {
    if (down) return; down = true;
    const v = document.getElementById('view'); if (!v) return;
    v.innerHTML = '<div style="padding:calc(var(--safe-t, 24px) + 110px) 28px 40px"><h1 style="font-size:26px;line-height:32px;margin:0">Family Events is having trouble starting.</h1><p style="margin:14px 0 0;color:var(--soft, #B4BACE)">Start again, or copy what happened and send it to Claude.</p><div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px"><button class="btn go" id="bootagain" type="button"><span>Start again</span></button><button class="btn" id="bootcopy" type="button"><span>Copy for Claude</span></button></div></div>';
    document.getElementById('bootagain').onclick = () => location.reload();
    document.getElementById('bootcopy').onclick = e => { const t = text(); try { if (AA()?.copy) AA().copy(t); else navigator.clipboard?.writeText(t).catch(() => { }); } catch { } e.currentTarget.querySelector('span').textContent = 'Copied'; };
    try { AA()?.ready?.(); } catch { }   // the start picture goes: this is what shows
  };
  document.addEventListener('DOMContentLoaded', () => { if (me && !reached) { fail('start', new Error('the page stopped before it was ready')); stuck(); } });
  const phone = () => { try { const j = AA()?.startInfo?.(); return j ? JSON.parse(j) : null; } catch { return null; } };
  // did the start before get to ready? By the phone's own record of its screens when there is one: the WebView writes this page's storage
  // to disk late (a minute or more when it writes often), so a ready written just before Android ends the app can be lost, and the page's
  // record alone would say it never got there. Its time: when that start began
  const before = () => { const sc = phone()?.screens; if (Array.isArray(sc)) { const x = sc.at(-2); return x && x.ready == null ? x.at : 0; } const p = read().starts.at(-2); return p && p.ms == null ? p.at : 0; };
  // Home's quiet line, once: this start had a problem, or the one before never got to ready
  const snag = () => { try { const L = read(), cur = L.starts.at(-1), x = cur?.fail?.length ? cur.at : before(); if (!x || x <= (L.told ?? 0)) return false; L.told = x; write(L); return true; } catch { return false; } };
  const clear = () => { write({ starts: me ? [me] : [], errors: [], told: me?.at ?? 0 }); try { AA()?.startInfoClear?.(); } catch { } };
  // FOR CLAUDE: the version, the phone's Android and WebView, the page's starts and errors, and the phone's own records, as plain lines
  const tm = ms => { if (!ms) return '?'; const d = new Date(ms), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };
  const sec = ms => (ms / 1000).toFixed(1) + ' s', mem = g => (g.free != null ? '; ' + g.free + ' of ' + g.total + ' MB free' + (g.low ? ', low' : '') : '');
  const text = () => {
    const L = read(), ph = phone(), v = (() => { try { return AA() ? String(AA().version?.() ?? '?') : 'web'; } catch { return me?.ver || '?'; } })();
    const out = ['Family Events ' + v + (ph ? ' on Android ' + ph.android + ' (SDK ' + ph.sdk + ')' + (ph.webview ? ', WebView ' + ph.webview : '') : AA() ? '' : ' (her web app)') + ', copied ' + tm(Date.now()), '', 'The page’s starts, newest first (from its first script to ready):'];
    for (const s of [...L.starts].reverse()) out.push('- ' + tm(s.at) + (s.ver ? ' (' + s.ver + ')' : '') + ': ' + (s.ms != null ? 'ready in ' + sec(s.ms) : me && s.at === me.at ? (down ? 'didn’t get to ready' : 'still starting') : 'no ready saved (see the phone’s screens)') + (s.pre ? ', ' + s.pre + ' ms before its first script' : '') + (s.slow?.length ? '; slow: ' + s.slow.map(([n, ms]) => n + ' ' + ms + ' ms').join(', ') : '') + (s.fail ?? []).map(f => '; failed: ' + f.step + ': ' + f.msg + (f.at ? ' at ' + f.at : '')).join(''));
    if (L.errors.length) { out.push('', 'Errors after starting, newest first:'); for (const e of [...L.errors].reverse()) out.push('- ' + tm(e.at) + (e.bg ? ' (the widget’s refresh)' : '') + ': ' + e.step + ': ' + e.msg + (e.where ? ' at ' + e.where : '') + (e.n > 1 ? ' (' + e.n + ' times, the last ' + tm(e.last) + ')' : '')); }
    if (ph) {
      out.push('', 'The phone, each screen, newest first (made, then how long until its page said ready):');
      for (const s of [...(ph.screens ?? [])].reverse()) out.push('- ' + tm(s.at) + ', from ' + (s.from || '?') + ': ' + (s.ready != null ? 'ready after ' + sec(s.ready) : 'never ready') + (s.late ? '; not ready after 20 s' : '') + (s.unresp != null ? '; its page stopped answering after ' + sec(s.unresp) : '') + (s.box != null ? '; the trouble message showed after ' + sec(s.box) : '') + (s.gone ?? []).map(g => '; its renderer went after ' + sec(g.after ?? 0) + ' (' + (g.crash ? 'crashed' : 'killed, priority ' + g.prio) + mem(g) + ')').join('') + (s.closed ? '; the app closed: its renderer went twice in a minute' : ''));
      for (const g of ph.bg ?? []) out.push('- the widget’s refresh lost its renderer ' + tm(g.at) + ' (' + (g.crash ? 'crashed' : 'killed, priority ' + g.prio) + mem(g) + ')');
      if (ph.crashes?.length) { out.push('', 'The app’s own crashes, newest first:'); for (const c of [...ph.crashes].reverse()) out.push('- ' + tm(c.at) + ' (' + c.thread + '): ' + String(c.stack ?? '').replace(/\n\s*/g, ' | ')); }
      if (ph.exits?.length) { out.push('', 'Why Android last ended the app, newest first:'); for (const x of ph.exits) out.push('- ' + tm(x.at) + ': ' + x.why + (x.front ? ', in front' : '') + (x.say ? ': ' + x.say : '')); }
      if (ph.mem) out.push('', 'Memory now' + mem(ph.mem).replace(/^;/, ':'));
    }
    return out.join('\n');
  };
  return { step, lap, fail, ready, snag, before, log: read, phone, clear, text, stuck, get reached() { return reached; } };
})();
