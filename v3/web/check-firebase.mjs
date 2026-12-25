// Checks the Firebase project behind pairing, from the build machine (the test phone has no internet): an anonymous sign-in,
// a write and a delete under a made-up pairing key, and that the list of all pairs stays closed. Prints what it finds, never
// the config itself. It doesn't fail the build: it checks their setup, not the app.   node web/check-firebase.mjs
const raw = process.env.FE_FIREBASE ?? '', cfg = {};
for (const m of raw.matchAll(/(\w+)\s*:\s*["']([^"']+)["']/g)) cfg[m[1]] = m[2];
const say = t => console.log('firebase: ' + t);
if (!cfg.apiKey || !cfg.databaseURL) { say('no config (FE_FIREBASE is missing apiKey or databaseURL)'); process.exit(0); }
const db = cfg.databaseURL.replace(/\/+$/, ''), key = [...crypto.getRandomValues(new Uint8Array(40))].map(b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[b & 63]).join('');
const call = async (url, o = {}) => { try { const r = await fetch(url, o); return { st: r.status, body: (await r.text()).slice(0, 300) }; } catch (e) { return { st: 0, body: e.message }; } };
const why = b => { try { const j = JSON.parse(b); return j.error?.message ?? j.error ?? b; } catch { return b; } };

const up = await call('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + encodeURIComponent(cfg.apiKey), { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"returnSecureToken":true}' });
if (up.st !== 200) {
  const m = String(why(up.body));
  say('anonymous sign-in failed (' + up.st + ' ' + m + ')' + (/ADMIN_ONLY|OPERATION_NOT_ALLOWED/.test(m) ? ': turn on Anonymous under Authentication → Sign-in method' : /CONFIGURATION_NOT_FOUND/.test(m) ? ': open Authentication once and press Get started' : /API key/i.test(m) ? ': check the apiKey in FE_FIREBASE' : ''));
  process.exit(0);
}
const token = JSON.parse(up.body).idToken, auth = '?auth=' + encodeURIComponent(token);
say('anonymous sign-in works');
const put = await call(db + '/fe/' + key + '/members/check.json' + auth, { method: 'PUT', body: JSON.stringify({ name: 'check', kind: 'ci', at: { '.sv': 'timestamp' } }) });
say(put.st === 200 ? 'a phone with a key can write its place' : 'writing failed (' + put.st + ' ' + why(put.body) + ')' + (put.st === 401 ? ': the database rules from the plan are not in yet' : put.st === 404 ? ': check the databaseURL (create the Realtime Database first, then copy the config again)' : ''));
const list = await call(db + '/fe.json' + auth);
say(list.st === 401 ? 'the list of all pairs stays closed' : list.st === 200 ? 'WARNING: a signed-in phone can list every pair: put in the rules from the plan' : 'listing gave ' + list.st);
const anon = await call(db + '/fe/' + key + '.json');
say(anon.st === 401 ? 'without a sign-in, nothing is readable' : anon.st === 200 ? 'WARNING: readable without a sign-in: put in the rules from the plan' : 'reading without a sign-in gave ' + anon.st);
const del = await call(db + '/fe/' + key + '.json' + auth, { method: 'DELETE' });
if (put.st === 200) say(del.st === 200 ? 'the check removed what it wrote' : 'could not remove the check (' + del.st + ')');
say(put.st === 200 && list.st === 401 && anon.st === 401 ? 'ready' : 'not ready yet');
