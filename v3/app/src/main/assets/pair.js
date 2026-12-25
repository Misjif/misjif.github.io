// PAIRING AND SHARING. His phone (this Android app) and her iPhone (the same app as a Home Screen web app) share one private place in
// their own Firebase project: fe/<key>. The key is a long random secret that passes between the two phones only as a QR code, in person;
// the database rules let a signed-in phone read or write fe/<key> only if it knows the key (and never list the keys).
// Nothing here works until the project's address is in fe-config.js, which the build makes from the repository's secret FE_FIREBASE.
(function (root) {
  'use strict';
  const CFG = root.FE_FIREBASE || null, PREFIX = 'FAMEV1:';
  const rand = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('fe.pair.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { if (v == null) localStorage.removeItem('fe.pair.' + k); else localStorage.setItem('fe.pair.' + k, JSON.stringify(v)); } catch (e) { } },
  };
  let me = ls.get('me', null);
  if (!me || !me.id) { me = { id: rand(9), name: '' }; ls.set('me', me); }
  let db = null, opening = null, stream = null, timer = 0;
  const FB = () => root.FB;
  const open = () => opening || (opening = (async () => {
    if (!CFG || !FB()) throw new Error('pairing isn’t set up yet');
    const app = FB().initializeApp(CFG);
    await FB().signInAnonymously(FB().getAuth(app));
    db = FB().getDatabase(app);
    return db;
  })().catch(e => { opening = null; throw e; }));
  const key = () => ls.get('key', null);
  const at = p => FB().ref(db, 'fe/' + key() + (p ? '/' + p : ''));

  const Pair = {
    ready: !!CFG,
    key, paired: () => !!key(), me: () => me,
    name(n) { if (n != null) { me.name = String(n).trim().slice(0, 30); ls.set('me', me); } return me.name; },
    // this phone's code: its key (made now if it has none) as a QR picture
    code() { let k = key(); if (!k) { k = rand(30); ls.set('key', k); } return PREFIX + k; },
    svg(text) { const q = root.QR.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); },
    // the other phone's code: its key becomes this phone's
    join(text) {
      const t = String(text || '').trim();
      if (!t.startsWith(PREFIX)) return false;
      const k = t.slice(PREFIX.length);
      if (!/^[\w-]{40,}$/.test(k)) return false;
      ls.set('key', k);
      return true;
    },
    forget() { ls.set('key', null); ls.set('since', null); },
    since: () => ls.get('since', null),
    // hello in the shared place: a name and the kind of phone (android or web), so the other one sees who joined
    async hello(kind) {
      await open();
      await FB().set(at('members/' + me.id), { name: me.name || '', kind, at: FB().serverTimestamp() });
      if (!ls.get('since', null)) ls.set('since', Date.now());
    },
    // leave it: this phone's hello goes, then its key
    async leave() { try { await open(); await FB().remove(at('members/' + me.id)); } catch (e) { } Pair.forget(); },
    // who is in the shared place, as it changes (returns a function that stops listening)
    async members(cb) { await open(); return FB().onValue(at('members'), s => cb(s.val() || {})); },
    // his phone hands over what it knows (one text, so the event ids need no care); her app listens
    async publish(feed) { await open(); await FB().set(at('feed'), { at: FB().serverTimestamp(), by: me.id, json: JSON.stringify(feed) }); },
    async listen(cb) {
      await open();
      return FB().onValue(at('feed'), s => { const v = s.val(); if (v && v.json) { try { cb(JSON.parse(v.json), v.at); } catch (e) { } } });
    },
    // asking each other: one ask per event, either way, under the event's id made safe for a key. The newest ask or answer wins
    safe: id => String(id).replace(/[.#$\[\]\/%]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()),
    async ask(ev) { await open(); await FB().set(at('asks/' + Pair.safe(ev.id)), { by: me.id, name: me.name || '', at: FB().serverTimestamp(), ev: JSON.parse(JSON.stringify(ev)), state: 'asked' }); },
    async answer(id, state, text) { await open(); await FB().update(at('asks/' + Pair.safe(id)), { state, reply: String(text || '').slice(0, 300), rby: me.id, rname: me.name || '', rat: FB().serverTimestamp() }); },
    async seen(id) { await open(); await FB().set(at('asks/' + Pair.safe(id) + '/seen/' + me.id), FB().serverTimestamp()); },
    async drop(id) { await open(); await FB().remove(at('asks/' + Pair.safe(id))); },
    async asks(cb) { await open(); return FB().onValue(at('asks'), s => cb(s.val() || {})); },
    // 1.14: the plans, one node each (no calendar entries). His phone writes them; either phone takes one ("I've got this")
    async planPut(p) { await open(); await FB().update(at('plans/' + Pair.safe(p.id)), p); },
    async planDrop(id) { await open(); await FB().remove(at('plans/' + Pair.safe(id))); },
    async claim(id, own) { await open(); await FB().update(at('plans/' + Pair.safe(id)), { own: own ?? null }); },
    async plans(cb) { await open(); return FB().onValue(at('plans'), s => cb(s.val() || {})); },
    // the back camera, read a few times a second until a pairing code shows up
    async scan(video, done) {
      Pair.stop();
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      video.setAttribute('playsinline', '');
      video.muted = true;
      video.srcObject = stream;
      await video.play();
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
      const look = () => {
        if (!stream) return;
        const w = video.videoWidth, h = video.videoHeight;
        if (w && h) {
          const s = Math.min(1, 720 / Math.max(w, h));
          c.width = Math.round(w * s); c.height = Math.round(h * s);
          g.drawImage(video, 0, 0, c.width, c.height);
          const hit = root.QR.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
          if (hit && hit.data.startsWith(PREFIX)) { Pair.stop(); done(hit.data); return; }
        }
        timer = setTimeout(look, 160);
      };
      look();
    },
    stop() { clearTimeout(timer); if (stream) { for (const t of stream.getTracks()) t.stop(); stream = null; } },
  };
  root.Pair = Pair;
})(window);
