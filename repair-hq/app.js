/* Repair HQ — v3. A new face on the same saved data and the same sync format as v21–v23,
   so phones still on the old version keep syncing with this one. */
"use strict";
const D = window.RHQ;
const CATS = D.cats, PROS = D.pros, ITEMS = D.items, UP_CATS = D.upCats, UPKEEP = D.upkeep, UPMETA = D.upmeta, DEFANCHOR = D.defAnchor, PACK = D.pack;

/* ============ basics ============ */
/* the Android app hands the page what only a phone can do (saving a file, Back, the screen's edges); on the website this is null */
const APP = window.RHQAndroid || null;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = s => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
const ic = (n, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const DAY = 864e5;
const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SEASON = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "fall", "fall", "fall", "winter"];
const SEASONEMOJI = { spring: "🌷", summer: "☀️", fall: "🍂", winter: "❄️" };
const YT = q => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, w, p) => n + " " + (n === 1 ? w : (p || w + "s"));
const fmtDate = iso => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/* color families: every category, cadence and zone keeps one hue everywhere */
const FAM = { safety: "red", water: "blue", systems: "amber", plumb: "teal", doors: "violet", cosmetic: "green", um: "gold", uq: "blue", us: "teal", uy: "orange", u2: "violet", u5: "green" };
const ZFAM = ["gold", "blue", "violet", "green", "orange"];
const ONMAST = { red: "#FF9A8F", blue: "#8EC3F5", amber: "#F2C063", teal: "#6FD9CC", violet: "#C2A6F5", green: "#8FD69D", gold: "#F0CC7A", orange: "#F5A56E" };
const kv3 = fam => `--k:var(--${fam});--k-ink:var(--${fam}-ink);--k-tint:var(--${fam}-tint);--k-on-mast:${ONMAST[fam]}`;
const catOf = it => CATS.find(c => c.id === it.cat);
const upCatOf = it => UP_CATS.find(c => c.id === it.cat);
const DIFF = { e: ["e", "Easy DIY"], m: ["m", "Doable DIY"], p: ["p", "Call a pro"] };
const CADNAME = { um: "Monthly", uq: "Quarterly", us: "Twice a year", uy: "Yearly", u2: "Every 2–3 yrs", u5: "Every 4–5 yrs" };

/* ============ storage (same keys as every earlier version) ============ */
const KEY = "blackmoor-repairs-v1";
const UIKEY = "blackmoor-ui-v3";        /* this phone only: theme, last tab */
let state = { done: {}, up: {}, tab: "fix" };
let ui = { theme: "auto", tab: "today" };
const kv = {
  async get(k) { try { if (window.storage) { const r = await window.storage.get(k, false); return r && r.value ? r.value : null; } } catch (e) { }
    try { return localStorage.getItem(k); } catch (e) { } return null; },
  async set(k, v) { try { if (window.storage) { await window.storage.set(k, v, false); return true; } } catch (e) { }
    try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  async del(k) { try { if (window.storage) { await window.storage.delete(k, false); return; } } catch (e) { }
    try { localStorage.removeItem(k); } catch (e) { } }
};
function fixState() {
  state.done = state.done || {}; state.up = state.up || {}; state.bn = state.bn ?? ""; state.seen = state.seen || {}; state.pk = state.pk || {};
  state.boxes = state.boxes || {}; state.tomb = state.tomb || {}; state.bnMod = state.bnMod || ""; if (!state.install) state.install = new Date().toISOString();
  learnRooms();
}
/* Two rooms used to be saved under another label. This page doesn't hold that label: it reads it off what is
   already saved (this phone, the other phone, a backup) and keeps using it, so old ticks and boxes stay put. */
const LIL = ["little", "littlestor"], LILR = LIL.map(id => roomById(id));
function learnRooms() {
  const known = new Set(LIL.concat(PACK.flatMap(z => z.rooms.map(r => r.id)))), n = {};
  const look = id => { if (!id || known.has(id)) return; const b = id.replace(/stor$/, ""); n[b] = (n[b] || 0) + 1; };
  Object.keys(state.pk).forEach(k => look(k.split(":")[0]));
  Object.keys(state.tomb).forEach(k => { if (k.startsWith("pk:")) look(k.split(":")[1]); });
  Object.values(state.boxes).forEach(b => look(b && b.r));
  const base = Object.keys(n).sort((x, y) => n[y] - n[x])[0];
  if (base) { LILR[0].id = base; LILR[1].id = base + "stor"; }
  if (LILR[0].id === LIL[0]) return false;
  let moved = false; const now = new Date().toISOString();   /* ticked here before the older label turned up: move it over */
  LIL.forEach((from, i) => { const to = LILR[i].id;
    Object.keys(state.pk).forEach(k => { if (!k.startsWith(from + ":")) return; const t = to + k.slice(from.length);
      state.pk[t] = tmax(state.pk[t], state.pk[k]); delete state.pk[k]; state.tomb["pk:" + k] = now; moved = true; });
    Object.values(state.boxes).forEach(b => { if (b && b.r === from) { b.r = to; b.mod = now; moved = true; } }); });
  return moved;
}
async function save() { await kv.set(KEY, JSON.stringify(state)); schedulePush(); }
function saveUi() { try { localStorage.setItem(UIKEY, JSON.stringify(ui)); } catch (e) { } }
function loadUi() { try { Object.assign(ui, JSON.parse(localStorage.getItem(UIKEY) || "{}")); } catch (e) { } }

/* ============ upkeep timing (unchanged rules) ============ */
function anchorsOf(it) { return it.anchor || DEFANCHOR[it.id] || null; }
function nextAnchor(months, from) { const n = from || new Date(); for (let k = 0; k < 24; k++) { const d = new Date(n.getFullYear(), n.getMonth() + k, 15); if (months.includes(d.getMonth()) && d > n) return d; } return n; }
/* when this item next needs doing: from the last check-off, and never off-season; never logged → spread out from the first use */
function dueOf(it) {
  const last = state.up[it.id], a = anchorsOf(it);
  if (last) { const byInt = new Date(new Date(last).getTime() + it.int * DAY); if (a) { const byAnc = nextAnchor(a, new Date(byInt.getTime() - 15 * DAY)); return byInt > byAnc ? byInt : byAnc; } return byInt; }
  const base = new Date(state.install || Date.now());
  if (a) return nextAnchor(a, base);
  if (it.int <= 92) return base;
  return new Date(base.getTime() + Math.min(it.int, 182) * DAY);
}
function isTodo(it) { return dueOf(it) <= new Date(); }
/* up to date = nothing needed this month; "ticking" = done before and its timer is running */
function upToDate(it) { return !dueThisMonthOrEarlier(it); }
function ticking(it) { return !!state.up[it.id] && upToDate(it); }
function endOfThisMonth() { const n = new Date(); return new Date(n.getFullYear(), n.getMonth() + 1, 0, 23, 59, 59); }
function dueThisMonthOrEarlier(it) { return dueOf(it) <= endOfThisMonth(); }
/* behind = first put on the list in an earlier month and still not handled */
function isOverdue(it) { const s = (state.seen || {})[it.id]; if (!s) return false; const [sy, sm] = s.split("-").map(Number); const n = new Date(); return sy < n.getFullYear() || (sy === n.getFullYear() && sm < n.getMonth()); }
function fmtIn(d) { const days = Math.ceil((d - new Date()) / DAY); if (days <= 0) return "now"; if (days === 1) return "tomorrow"; if (days < 60) return "in " + days + " days"; const mo = Math.round(days / 30); return "in " + mo + " mo"; }
function upStatus(it) {
  const due = dueOf(it), now = new Date(), eom = endOfThisMonth();
  if (due <= eom) {
    if (isOverdue(it)) return { k: "behind", t: "Behind", i: "triangle-alert" };
    return { k: "due", t: due <= now ? "Due now" : "Due " + MN[due.getMonth()] + " " + due.getDate(), i: "clock" };
  }
  const when = MN[due.getMonth()] + (due.getFullYear() !== now.getFullYear() ? " '" + String(due.getFullYear()).slice(2) : "");
  return state.up[it.id] ? { k: "ok", t: "Next " + when, i: "circle-check-big" } : { k: "soon", t: "First " + when, i: "calendar" };
}
/* the month's single do-list: carried over, monthly checks, then the season's bigger jobs */
function monthPlan() {
  const n = new Date(), mo = n.getMonth(), mk = n.getFullYear() + "-" + mo;
  const active = UPKEEP.filter(dueThisMonthOrEarlier);
  let changed = false;
  active.forEach(it => { if (!state.seen[it.id]) { state.seen[it.id] = mk; changed = true; } });
  if (changed) save();
  const behind = active.filter(isOverdue).sort((a, b) => dueOf(a) - dueOf(b));
  const nowd = active.filter(i => !isOverdue(i));
  const monthly = nowd.filter(i => i.cat === "um"), bigger = nowd.filter(i => i.cat !== "um").sort((a, b) => a.int - b.int);
  const doneThis = Object.keys(state.up).filter(id => { if (!UPKEEP.some(u => u.id === id)) return false; const d = new Date(state.up[id]); return d.getMonth() === mo && d.getFullYear() === n.getFullYear(); }).length;
  const rows = behind.length + monthly.length + bigger.length, denom = rows + doneThis;
  const nextMo = (mo + 1) % 12;
  const soon = UPKEEP.filter(it => { const a = anchorsOf(it); return a && a.includes(nextMo) && !dueThisMonthOrEarlier(it) && it.cat !== "um"; });
  return { behind, monthly, bigger, doneThis, rows, denom, pct: denom ? Math.round(doneThis / denom * 100) : 100, soon, mo, nextMo, season: SEASON[mo] };
}
let holdSyncUntil = 0;
const snap = keys => keys.map(([m, k]) => [m, k, state[m][k]]);
function offerUndo(msg, before) {
  holdSyncUntil = Date.now() + 6500;
  toast(msg, () => { before.forEach(([m, k, v]) => { if (v === undefined) delete state[m][k]; else state[m][k] = v; }); holdSyncUntil = 0; save(); render(); toast("↩ Undone"); });
}
function completeUp(id, e) { const b = snap([["up", id], ["seen", id]]); state.up[id] = new Date().toISOString(); delete state.seen[id]; save(); if (e) confetti(e); render(); const it = UPKEEP.find(i => i.id === id); offerUndo("✓ Done — next due " + (it ? dueOf(it).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "later"), b); }
function skipUp(id) { const b = snap([["up", id], ["seen", id]]); state.up[id] = new Date().toISOString(); delete state.seen[id]; save(); render(); offerUndo("👍 Skipped this round", b); }
function undoUp(id) { delete state.up[id]; state.tomb["up:" + id] = new Date().toISOString(); save(); render(); toast("↩ Back on the list"); }

/* ============ repairs ============ */
const MILESTONES = [[1, "First one banked. Momentum unlocked ⚡"], [5, "Five down — the house is starting to notice 🔧"], [10, "Double digits! 💪"]];
function pctMsg(p) { if (p >= 100) return "🏆 PUNCH LIST: DEFEATED. Go enjoy your house."; if (p >= 75) return "75% — the punch list fears you."; if (p >= 50) return "HALFWAY. The hard part was starting."; if (p >= 25) return "A quarter cleared. Quietly crushing it."; return null; }
function complete(id, e) {
  if (state.done[id]) return;
  const before = ITEMS.filter(i => state.done[i.id]).length, b = snap([["done", id]]);
  state.done[id] = new Date().toISOString(); save(); if (e) confetti(e);
  const after = before + 1, pct = Math.round(after / ITEMS.length * 100), prev = Math.round(before / ITEMS.length * 100);
  let msg = null; for (const [m, t] of MILESTONES) if (after === m) msg = t;
  for (const th of [100, 75, 50, 25]) if (pct >= th && prev < th) { msg = pctMsg(th); break; }
  render(); offerUndo(msg || "✓ Banked", b);
}
function restore(id) { delete state.done[id]; state.tomb["done:" + id] = new Date().toISOString(); save(); render(); toast("↩ Back on the list — no judgment."); }
function passFilter(it, f) { if (f === "quick") return !!it.quick; if (f === "diy") return it.diff === "e" || it.diff === "m"; if (f === "pro") return it.diff === "p"; return true; }

/* ============ packing & boxes ============ */
function roomById(id) { let f = null; PACK.forEach(z => z.rooms.forEach(r => { if (r.id === id) f = r; })); return f; }
function zoneIdx(id) { let f = 0; PACK.forEach((z, i) => z.rooms.forEach(r => { if (r.id === id) f = i; })); return f; }
function roomStats(r) { const t = r.items.length; let d = 0; for (let i = 0; i < t; i++) if (state.pk[r.id + ":" + i]) d++; return { t, d, pct: t ? Math.round(d / t * 100) : 0 }; }
function boxesOf(roomId) { return Object.entries(state.boxes).filter(([, b]) => b.r === roomId).sort((a, b) => (a[1].ts || "").localeCompare(b[1].ts || "")); }
function packDone(k, e) { const b = snap([["pk", k]]); state.pk[k] = new Date().toISOString(); save(); if (e) confetti(e); render(); const r = roomById(k.split(":")[0]); offerUndo(r && roomStats(r).pct === 100 ? "🎉 " + r.n + " is fully packed!" : "✓ Packed", b); }
function packUndo(k) { delete state.pk[k]; state.tomb["pk:" + k] = new Date().toISOString(); save(); render(); toast("↩ Back on the list — no harm done"); }

/* ============ photos: IndexedDB with a localStorage fallback (same database as before) ============ */
const photoCache = {};
let _idb = null, _idbTried = false;
function openIDB() {
  if (_idb) return Promise.resolve(_idb);
  if (_idbTried && !_idb) return Promise.resolve(null);
  return new Promise(res => {
    _idbTried = true;
    try { if (!self.indexedDB) { res(null); return; }
      const rq = indexedDB.open("blackmoor-photos", 1);
      rq.onupgradeneeded = () => { try { rq.result.createObjectStore("photos"); } catch (e) { } };
      rq.onsuccess = () => { _idb = rq.result; res(_idb); }; rq.onerror = () => res(null);
      setTimeout(() => res(_idb || null), 3000);
    } catch (e) { res(null); }
  });
}
function idbOp(mode, fn) {
  return openIDB().then(db => { if (!db) return null; return new Promise(res => { try { const tx = db.transaction("photos", mode), st = tx.objectStore("photos"), rq = fn(st); rq.onsuccess = () => res(rq.result === undefined ? true : rq.result); rq.onerror = () => res(null); } catch (e) { res(null); } }); });
}
async function photoGet(id) { const v = await idbOp("readonly", st => st.get(id)); if (v && typeof v === "string") return v; return await kv.get("bx-" + id); }
async function photoPut(id, data) { const ok = await idbOp("readwrite", st => st.put(data, id)); if (ok) return true; return await kv.set("bx-" + id, data); }
async function photoDel(id) { await idbOp("readwrite", st => st.delete(id)); await kv.del("bx-" + id); }
async function migratePhotos() {
  try { const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf("bx-") === 0) keys.push(k); }
    for (const k of keys) { const v = localStorage.getItem(k); if (v && (await idbOp("readwrite", st => st.put(v, k.slice(3))))) localStorage.removeItem(k); }
  } catch (e) { }
}
async function storageInfo() {
  try { if (navigator.storage && navigator.storage.persist && navigator.storage.persisted) { if (!(await navigator.storage.persisted())) await navigator.storage.persist(); }
    if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); if (e && e.quota) return { used: e.usage || 0, quota: e.quota }; }
  } catch (e) { }
  return null;
}
const fmtMB = b => b >= 1073741824 ? (b / 1073741824).toFixed(1) + " GB" : Math.round(b / 1048576) + " MB";
function compressImage(file, maxDim = 900, q = .62) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => { const img = new Image();
      img.onload = () => { let w = img.width, h = img.height;
        if (w >= h && w > maxDim) { h = Math.round(h * maxDim / w); w = maxDim; } else if (h > w && h > maxDim) { w = Math.round(w * maxDim / h); h = maxDim; }
        const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        try { res(c.toDataURL("image/jpeg", q)); } catch (e) { rej(e); } };
      img.onerror = () => rej(new Error("bad image")); img.src = fr.result; };
    fr.onerror = () => rej(new Error("read fail")); fr.readAsDataURL(file);
  });
}
let pendingRoom = null;
async function addBoxPhoto(file, room) {
  toast("📷 Processing photo…");
  let data; try { data = await compressImage(file); } catch (e) { toast("Couldn't read that image"); return; }
  await saveBoxPhoto(data, room);
}
async function saveBoxPhoto(data, room) {
  const id = "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  if (!(await photoPut(id, data))) { toast("⚠ Storage full — delete some box photos"); return; }
  photoCache[id] = data;
  const r = roomById(room), n = boxesOf(room).length + 1, now = new Date().toISOString();
  state.boxes[id] = { r: room, lbl: (r ? r.n : "Box") + " — Box " + n, items: [], ts: now, mod: now };
  if (sync.on) pushPhoto(id, data);
  save(); render();
  setTimeout(() => { const el = document.getElementById("bx-" + id); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); const inp = document.getElementById("ii-" + id); if (inp) inp.focus({ preventScroll: true }); }, 120);
  toast("📦 Box added — list what's inside");
}
async function delBox(id) {
  if (!state.boxes[id]) return;
  delete state.boxes[id]; delete photoCache[id]; state.tomb["boxes:" + id] = new Date().toISOString();
  await photoDel(id); if (sync.on) tfetch(fbUrl("photos/" + id), { method: "DELETE" }).catch(() => { });
  save(); render(); toast("🗑️ Box deleted");
}
function addItemToBox(id) {
  const inp = document.getElementById("ii-" + id); if (!inp) return; const val = inp.value.trim(); const b = state.boxes[id];
  if (!val || !b) { inp.focus(); return; }
  b.items.push(val); b.mod = new Date().toISOString(); save();
  const list = document.getElementById("items-" + id);
  if (list) { const none = list.querySelector(".none"); if (none) none.remove(); list.insertAdjacentHTML("beforeend", boxItemHTML(id, b.items.length - 1, val)); }
  const c = document.getElementById("cnt-" + id); if (c) c.textContent = plural(b.items.length, "item") + " logged";
  inp.value = ""; inp.focus();
}
async function hydratePhotos() {
  for (const img of document.querySelectorAll("img[data-bx]")) {
    const id = img.dataset.bx; if (img.getAttribute("src")) continue;
    if (photoCache[id]) { img.src = photoCache[id]; img.alt = img.dataset.alt || ""; continue; }
    let v = await photoGet(id);
    if (!v && sync.on) { v = await pullPhoto(id); if (v) { photoCache[id] = v; photoPut(id, v); } }
    if (v) { photoCache[id] = v; img.src = v; img.alt = img.dataset.alt || ""; }
    else img.replaceWith(Object.assign(document.createElement("div"), { className: "noimg", textContent: sync.on ? "Photo not downloaded yet" : "Photo unavailable on this phone" }));
  }
}
/* in-app camera; the photo picker is always there as a second way */
let camStream = null, camFacing = "environment", camRoom = null;
async function openCamera(room) {
  camRoom = room;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast("Camera isn't available here — use Choose photo"); return; }
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: camFacing } }, audio: false }); }
  catch (err) { toast(err && err.name === "NotAllowedError" ? "Camera permission denied — use Choose photo" : "Camera blocked — use Choose photo"); return; }
  const ov = document.createElement("div"); ov.className = "camov"; ov.id = "camov";
  ov.innerHTML = `<video id="camvid" playsinline autoplay muted></video><div class="camtip">Frame the open box, then tap the shutter</div>
    <div class="camctl"><button class="camx" data-act="camclose">Cancel</button><button class="camshot" data-act="camshot" aria-label="Take photo"></button><button class="camx" data-act="camflip">Flip</button></div>`;
  document.body.appendChild(ov); const v = $("#camvid"); v.srcObject = camStream; v.play().catch(() => { }); tellDeep();
}
function closeCamera() { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; } const ov = $("#camov"); if (ov) ov.remove(); tellDeep(); }
async function flipCamera() {
  camFacing = camFacing === "environment" ? "user" : "environment"; if (camStream) camStream.getTracks().forEach(t => t.stop());
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: camFacing } }, audio: false }); const v = $("#camvid"); if (v) { v.srcObject = camStream; v.play().catch(() => { }); } } catch (e) { toast("Couldn't switch camera"); }
}
async function shootCamera() {
  const v = $("#camvid"); if (!v) return; const w = v.videoWidth, h = v.videoHeight;
  if (!w || !h) { toast("Camera still warming up — try again"); return; }
  let cw = w, ch = h; const M = 900; if (cw >= ch && cw > M) { ch = Math.round(ch * M / cw); cw = M; } else if (ch > cw && ch > M) { cw = Math.round(cw * M / ch); ch = M; }
  const c = document.createElement("canvas"); c.width = cw; c.height = ch; c.getContext("2d").drawImage(v, 0, 0, cw, ch);
  let data; try { data = c.toDataURL("image/jpeg", .62); } catch (e) { toast("Couldn't capture the photo"); closeCamera(); return; }
  const room = camRoom; closeCamera(); await saveBoxPhoto(data, room);
}

/* ============ cloud sync — Firebase Realtime Database, same rooms and merge as v15–v23 ============ */
const SCFG = "blackmoor-sync-cfg";
let sync = { on: false, url: "", code: "", busy: false, busyAt: 0, last: 0, err: "" };
let syncTimer = null, pushTimer = null, applyingRemote = false;
async function loadSync() { try { const raw = await kv.get(SCFG); if (raw) Object.assign(sync, JSON.parse(raw)); } catch (e) { } }
async function saveSyncCfg() { await kv.set(SCFG, JSON.stringify({ on: sync.on, url: sync.url, code: sync.code })); }
function normalizeDbUrl(raw) {
  let u = (raw || "").trim(); if (!u) return { err: "Paste the database address first." };
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  let p; try { p = new URL(u); } catch (e) { return { err: "That doesn't look like a web address." }; }
  const host = p.hostname.toLowerCase();
  if (host.indexOf("console.firebase.google.com") >= 0) return { err: "That's the Firebase console address from your browser's address bar. You need the one shown INSIDE the Data tab — it ends in firebaseio.com or firebasedatabase.app." };
  if (!/(firebaseio\.com|firebasedatabase\.app)$/.test(host)) return { err: "Expected an address ending in firebaseio.com or firebasedatabase.app. Copy the one shown inside the Data tab." };
  return { url: "https://" + p.hostname };
}
function fbBase() { let u = (sync.url || "").trim().replace(/\/+$/, ""); if (u && !/^https?:\/\//.test(u)) u = "https://" + u; return u; }
function fbUrl(path) { return fbBase() + "/" + encodeURIComponent((sync.code || "").trim()) + "/" + path + ".json"; }
function canon(o) { if (o === null || typeof o !== "object") return o; if (Array.isArray(o)) return o.map(canon); const out = {}; Object.keys(o).sort().forEach(k => { out[k] = canon(o[k]); }); return out; }
const cstr = o => JSON.stringify(canon(o));
const tmax = (a, b) => !a ? b : (!b ? a : (a > b ? a : b));
/* merge two states without either side clobbering the other (unchanged) */
function mergeState(L, R) {
  const out = {}, tomb = Object.assign({}, R.tomb || {});
  for (const k in (L.tomb || {})) tomb[k] = tmax(tomb[k], L.tomb[k]);
  out.tomb = tomb;
  for (const m of ["done", "up", "pk"]) {
    const a = L[m] || {}, b = R[m] || {}, o = {};
    new Set(Object.keys(a).concat(Object.keys(b))).forEach(k => { const v = tmax(a[k], b[k]); if (!v) return; const t = tomb[m + ":" + k]; if (t && t > v) return; o[k] = v; });
    out[m] = o;
  }
  const ba = L.boxes || {}, bb = R.boxes || {}, bo = {};
  new Set(Object.keys(ba).concat(Object.keys(bb))).forEach(id => { const x = ba[id], y = bb[id];
    const pick = !x ? y : (!y ? x : (((x.mod || x.ts || "") >= (y.mod || y.ts || "")) ? x : y)); if (!pick) return;
    const t = tomb["boxes:" + id]; if (t && t > (pick.mod || pick.ts || "")) return; bo[id] = pick; });
  out.boxes = bo;
  if ((R.bnMod || "") > (L.bnMod || "")) { out.bn = R.bn || ""; out.bnMod = R.bnMod || ""; } else { out.bn = L.bn || ""; out.bnMod = L.bnMod || ""; }
  return out;
}
function localShare() { return { done: state.done || {}, up: state.up || {}, pk: state.pk || {}, boxes: state.boxes || {}, bn: state.bn || "", bnMod: state.bnMod || "", tomb: state.tomb || {} }; }
/* fetch with a hard timeout — a hung request must never jam sync (v23) */
async function tfetch(url, opts, ms) {
  ms = ms || 15000; let ac = null, to = null; const o = Object.assign({}, opts || {});
  try { if (typeof AbortController !== "undefined") { ac = new AbortController(); o.signal = ac.signal; to = setTimeout(() => { try { ac.abort(); } catch (e) { } }, ms); } } catch (e) { }
  try { return await fetch(url, o); } finally { if (to) clearTimeout(to); }
}
async function pushPhoto(id, dataUrl) { if (!sync.on) return; try { await tfetch(fbUrl("photos/" + id), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dataUrl) }, 30000); } catch (e) { } }
async function pullPhoto(id) {
  if (!sync.on) return null;
  try { const r = await tfetch(fbUrl("photos/" + id), { cache: "no-store" }, 20000); if (!r.ok) return null; const v = await r.json(); return (typeof v === "string" && v.startsWith("data:")) ? v : null; } catch (e) { return null; }
}
let es = null, esOpen = false, lastPushAt = 0, echoT = null;
function startStream() {
  stopStream(); if (!sync.on || !fbBase() || !(sync.code || "").trim() || typeof EventSource === "undefined") return;
  try {
    es = new EventSource(fbUrl("state"));
    es.onopen = () => { esOpen = true; paintSync(); };
    const onMsg = () => { if (applyingRemote) return; if (Date.now() - lastPushAt < 2500) { clearTimeout(echoT); echoT = setTimeout(syncNow, 3000); return; } syncNow(); };
    es.addEventListener("put", onMsg); es.addEventListener("patch", onMsg);
    es.onerror = () => { esOpen = false; paintSync(); };
  } catch (e) { es = null; esOpen = false; }
}
function stopStream() { esOpen = false; if (es) { try { es.close(); } catch (e) { } es = null; } }
async function syncNow() {
  if (!sync.on || !fbBase() || !(sync.code || "").trim()) return;
  if (Date.now() < holdSyncUntil) { clearTimeout(pushTimer); pushTimer = setTimeout(syncNow, holdSyncUntil - Date.now() + 150); return; }   /* an Undo is still on screen */
  if (sync.busy) { if (Date.now() - (sync.busyAt || 0) < 30000) return; sync.busy = false; }   /* a dead request can't hold the lock */
  sync.busy = true; sync.busyAt = Date.now(); paintSync();
  try {
    const res = await tfetch(fbUrl("state"), { cache: "no-store" });
    if (!res.ok) throw new Error("read failed (" + res.status + ")");
    const remote = (await res.json()) || {};
    const local = localShare(), merged = mergeState(local, remote);
    const localStr = cstr(local), mergedStr = cstr(merged), remoteStr = cstr(remote);
    if (remoteStr !== mergedStr) {
      const p = await tfetch(fbUrl("state"), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(merged) });
      if (!p.ok) throw new Error("write failed (" + p.status + ")");
      lastPushAt = Date.now();
    }
    if (localStr !== mergedStr) {
      Object.assign(state, { done: merged.done, up: merged.up, pk: merged.pk, boxes: merged.boxes, bn: merged.bn, bnMod: merged.bnMod, tomb: merged.tomb });
      const moved = learnRooms();
      applyingRemote = true; await kv.set(KEY, JSON.stringify(state)); applyingRemote = false;
      render({ keepScroll: true, fromSync: true }); if (moved) schedulePush();
    }
    sync.err = ""; sync.last = Date.now();
  } catch (e) {
    let m = (e && e.message) || "sync failed";
    if (/abort/i.test(m)) m = "Connection timed out — will retry.";
    else if (/failed to fetch|networkerror|load failed|network request failed/i.test(m)) m = "Can't reach the database. Check that you're online and the address is right.";
    else if (/401|403|permission/i.test(m)) m = "Database refused the request — publish the Rules step in Firebase.";
    sync.err = m;
  } finally { sync.busy = false; paintSync(); }
}
async function testConnection() {
  toast("Testing…");
  if (!fbBase() || !(sync.code || "").trim()) { sync.err = "Enter the address and room code first."; paintSync(); return; }
  try {
    const w = await tfetch(fbUrl("_test"), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Date.now()) }, 12000);
    if (w.status === 401 || w.status === 403) { sync.err = "Firebase refused this room code. Either the Rules step wasn't published, or your rules name a DIFFERENT room code than the one entered here."; paintSync(); return; }
    if (!w.ok) { sync.err = "Write failed (" + w.status + ")."; paintSync(); return; }
    const r = await tfetch(fbUrl("_test"), { cache: "no-store" }, 12000);
    if (!r.ok) { sync.err = "Wrote OK but read failed (" + r.status + ")."; paintSync(); return; }
    await r.json(); sync.err = ""; paintSync(); toast("✅ This phone can read and write. Room: " + sync.code);
  } catch (e) { const m = (e && e.message) || ""; sync.err = /abort/i.test(m) ? "Timed out — no answer from Firebase. Check the connection." : "Can't reach the database. Check the address and that you're online."; paintSync(); }
}
function schedulePush() { if (!sync.on || applyingRemote) return; clearTimeout(pushTimer); pushTimer = setTimeout(syncNow, 1500); }
function startSyncLoop() {
  clearInterval(syncTimer);
  if (sync.on) { syncTimer = setInterval(() => { if (!document.hidden) syncNow(); }, 60000); startStream(); syncNow(); } else stopStream();
  paintSync();
}
function syncLabel() {
  if (!sync.on) return { cls: "", short: "Sync off", long: "Sync is off — this phone only" };
  if (sync.busy) return { cls: "busy", short: "Syncing", long: "Syncing…" };
  if (sync.err) return { cls: "err", short: "Sync issue", long: "Sync problem: " + sync.err };
  const ago = sync.last ? fmtAgo(sync.last) : "not yet";
  return { cls: "on", short: esOpen ? "Live" : "Synced", long: (esOpen ? "Live" : "Synced " + ago) + " · room " + (sync.code || "—") };
}
function fmtAgo(ts) { const s = Math.round((Date.now() - ts) / 1000); if (s < 10) return "just now"; if (s < 60) return s + "s ago"; if (s < 3600) return Math.round(s / 60) + "m ago"; return Math.round(s / 3600) + "h ago"; }
function paintSync() {
  const L = syncLabel(), chip = $("#syncChip");
  if (chip) { chip.className = "sync-chip " + L.cls; chip.innerHTML = `<span class="dot"></span>${L.short}`; chip.setAttribute("aria-label", L.long); }
  if (sheet && sheet.kind === "sync") { const st = $("#syncState"); if (st) st.innerHTML = syncStateHTML(); }
}

/* ============ view state ============ */
const TABS = ["today", "upkeep", "repairs", "insights", "house"];
const TABINFO = { today: ["Today", "sun"], upkeep: ["Upkeep", "repeat"], repairs: ["Repairs", "wrench"], insights: ["Insights", "chart-spline"], house: ["House", "house"] };
let tab = "today";
const view = { repF: "all", repCat: null, upF: "all", upSeg: "schedule", houseSeg: "info", boxQ: "" };
let sheet = null;          /* {kind, id} — one sheet at a time */

/* ============ shared pieces ============ */
const short = s => String(s || "").split(/\s*[;·]\s*|\s+\(|,\s+/)[0].trim();
function chipsFor(it, opt = {}) {
  const d = DIFF[it.diff], out = [], t = s => opt.short ? short(s) : s;
  if (opt.status) { const s = opt.status; out.push(`<span class="chip ${s.k}">${ic(s.i, "sm")}<span>${s.t}</span></span>`); }
  out.push(`<span class="chip"><span class="dif ${d[0]}"></span><span>${d[1]}</span></span>`);
  if (it.time) out.push(`<span class="chip">${ic("clock", "sm")}<span>${esc(t(it.time))}</span></span>`);
  if (opt.cost && it.cost) out.push(`<span class="chip">${ic("wallet", "sm")}<span>${esc(t(it.cost))}</span></span>`);
  if (opt.cad) out.push(`<span class="chip k">${ic("repeat", "sm")}<span>${CADNAME[it.cat]}</span></span>`);
  if (opt.season) { const a = anchorsOf(it); if (a && it.cat !== "um" && it.cat !== "uq") { const s = SEASON[a[0]]; out.push(`<span class="chip"><span>${SEASONEMOJI[s]} ${s}</span></span>`); } }
  if (it.quick) out.push(`<span class="chip qw">${ic("zap", "sm")}<span>Quick win</span></span>`);
  return out.join("");
}
const QW = `<span class="chip qw">${"__ZAP__"}<span>Quick win</span></span>`;
function metaFor(it, opt = {}) {
  const d = DIFF[it.diff], parts = [];
  if (!opt.upkeep || it.diff !== "e") parts.push(`<span class="dif ${d[0]}"></span>${d[1]}`);
  if (it.time) parts.push(esc(short(it.time)));
  if (opt.cost && it.cost) parts.push(esc(short(it.cost)));
  if (opt.cad) parts.push(CADNAME[it.cat]);
  return `<span class="meta">${parts.map(x => `<span>${x}</span>`).join('<span class="sep" aria-hidden="true">·</span>')}</span>` + (it.quick ? QW.replace("__ZAP__", ic("zap", "sm")) : "");
}
function upRow(it, opt = {}) {
  const st = upStatus(it), on = ticking(it);
  return `<div class="row" style="${kv3(FAM[it.cat])}">
    <button class="chk${on ? " on" : ""}" data-act="${on ? "openup" : "updone"}" data-id="${it.id}" aria-label="${on ? "Done, up to date — details for " : "Mark done: "}${esc(it.title)}"><i>${ic("check")}</i></button>
    <button class="row-main" data-act="openup" data-id="${it.id}"><span class="row-t">${esc(it.title)}</span><span class="row-m"><span class="chip ${st.k}">${ic(st.i, "sm")}<span>${st.t}</span></span>${metaFor(it, { upkeep: true, cad: opt.cad })}</span></button>
    ${ic("chevron-right", "chev")}
  </div>`;
}
function repRow(it) {
  return `<div class="row" style="${kv3(FAM[it.cat])}">
    <button class="chk" data-act="repdone" data-id="${it.id}" aria-label="Mark done: ${esc(it.title)}"><i>${ic("check")}</i></button>
    <button class="row-main" data-act="openrep" data-id="${it.id}"><span class="row-t">${it.title}</span><span class="row-m">${metaFor(it, { cost: true })}</span></button>
    ${ic("chevron-right", "chev")}
  </div>`;
}
const firstSentence = s => { const t = plain(s); const m = t.match(/^.*?[.!?](\s|$)/); return (m ? m[0] : t).trim(); };
function mast(inner, cls = "") { return `<header class="mast ${cls}">${inner}</header>`; }
function bar(p) { return `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`; }
function ring(p, big, small) {
  const C = 2 * Math.PI * 46;
  return `<div class="ring" role="img" aria-label="${big} ${small}"><svg viewBox="0 0 112 112"><circle class="trk" cx="56" cy="56" r="46" fill="none" stroke-width="11"/><circle class="val" cx="56" cy="56" r="46" fill="none" stroke-width="11" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p / 100)}"/></svg><div class="lbl"><b>${big}</b><span>${small}</span></div></div>`;
}
function phoneOf(s) { const m = String(s).match(/\((\d{3})\)\s?(\d{3})[-\s]?(\d{4})/); return m ? "+1" + m[1] + m[2] + m[3] : null; }
function lookupUrl(name, note) { const q = String(note).match(/'([^']+)'/); return "https://www.google.com/search?q=" + encodeURIComponent(q ? q[1] : name + " Lexington KY"); }
function proRows(key) {
  const pr = PROS[key]; if (!pr) return "";
  return pr.list.map(([name, note]) => { const tel = phoneOf(note);
    return `<div class="pro"><div class="who"><b>${esc(name)}</b><span>${esc(note)}</span></div>
      ${tel ? `<a class="icbtn call" href="tel:${tel}" aria-label="Call ${esc(name)}">${ic("phone")}</a>` : ""}
      <a class="icbtn plain" href="${lookupUrl(name, note)}" target="_blank" rel="noopener" aria-label="Look up ${esc(name)}">${ic("search")}</a></div>`; }).join("");
}
const PRONOTE = "From well-reviewed listings, July 2026 — verify current reviews and licensing, and get 2–3 quotes for bigger jobs.";

/* ============ views ============ */
function greet() { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; }
function nextRepair(f = "all", cat = null) { return ITEMS.find(i => !state.done[i.id] && passFilter(i, f) && (!cat || i.cat === cat)); }
function viewToday() {
  const P = monthPlan(), n = new Date(), okN = UPKEEP.filter(upToDate).length, repDone = ITEMS.filter(i => state.done[i.id]).length;
  const head = P.behind.length ? `${plural(P.behind.length, "job")} carried over` : P.rows ? `${plural(P.rows, "job")} for ${MONTH[P.mo]}` : `All caught up for ${MONTH[P.mo]}`;
  let h = mast(`<div class="eyebrow">${n.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })} · ${SEASONEMOJI[P.season]} ${cap(P.season)}</div>
    <h1>${greet()}. ${head}.</h1><p class="lede">${esc(D.street)}</p>
    <div class="mstats">
      <button class="mstat${P.behind.length ? " warn" : ""}" data-go="upkeep"><b class="num">${P.doneThis}/${P.denom}</b><span>done this month</span>${bar(P.pct)}</button>
      <button class="mstat" data-go="upkeep"><b class="num">${okN}/${UPKEEP.length}</b><span>routines up to date</span>${bar(okN / UPKEEP.length * 100)}</button>
      <button class="mstat" data-go="repairs"><b class="num">${repDone}/${ITEMS.length}</b><span>repairs done</span>${bar(repDone / ITEMS.length * 100)}</button>
    </div>`);
  h += `<div class="body">`;
  /* one next step, always */
  const nu = P.behind[0] || P.monthly[0] || P.bigger[0];
  if (nu) { const c = upCatOf(nu), fam = FAM[nu.cat];
    h += `<div class="hero" style="${kv3(fam)}"><div class="kick">${ic("target")}Next up · ${P.behind[0] ? "carried over" : esc(c.name)}</div><h3>${esc(nu.title)}</h3><p>${esc(firstSentence(nu.what))}</p>
      <div class="row-m" style="margin:0 0 14px">${chipsFor(nu, { status: upStatus(nu), short: true })}</div>
      <div class="acts"><button class="btn primary" data-act="openup" data-id="${nu.id}">${ic("book-open")}Show me how</button><button class="btn tonal" data-act="updone" data-id="${nu.id}">${ic("check")}Done</button></div></div>`;
  } else { const r = nextRepair();
    if (r) h += `<div class="hero" style="${kv3(FAM[r.cat])}"><div class="kick">${ic("target")}Next up · ${esc(catOf(r).name)}</div><h3>${r.title}</h3><p>${esc(firstSentence(r.what))}</p>
      <div class="row-m" style="margin:0 0 14px">${chipsFor(r, { cost: true, short: true })}</div>
      <div class="acts"><button class="btn primary" data-act="openrep" data-id="${r.id}">${ic("book-open")}Show me how</button><button class="btn tonal" data-act="repdone" data-id="${r.id}">${ic("check")}Done</button></div></div>`;
    else h += `<div class="hero" style="${kv3("green")}"><div class="kick">${ic("trophy")}All clear</div><h3>Every routine is up to date and every repair is banked.</h3><p>Nothing needs you right now. Enjoy the house.</p></div>`;
  }
  /* the month */
  h += `<div class="sec-h"><h2>${MONTH[P.mo]} upkeep</h2><span class="aside num">${P.doneThis} of ${P.denom} done</span></div>`;
  h += `<div class="card list"><div class="mprog"><div class="gbar" style="${kv3("gold")}"><i style="width:${P.pct}%"></i></div><span class="num">${P.pct}%</span></div>`;
  if (P.behind.length) h += `<div class="subh behind">${ic("triangle-alert", "sm")}Behind — carried from earlier</div>` + P.behind.map(i => upRow(i)).join("");
  if (P.monthly.length) h += `<div class="subh">${ic("repeat", "sm")}This month's monthly checks</div>` + P.monthly.map(i => upRow(i)).join("");
  if (P.bigger.length) h += `<div class="subh">${SEASONEMOJI[P.season]} Time for these now</div>` + P.bigger.map(i => upRow(i, { cad: true })).join("");
  if (!P.rows) h += `<div class="empty"><b>🎉 Everything for ${MONTH[P.mo]} is handled.</b>Enjoy the house.</div>`;
  if (P.soon.length) { const ns = SEASON[P.nextMo]; h += `<p class="look">${ic("lightbulb")}<span><b>Heads-up for ${MONTH[P.nextMo]}:</b> ${esc(P.soon.slice(0, 3).map(i => i.title.replace(/\s*\([^)]*\)/, "").toLowerCase()).join(", "))} — ${SEASONEMOJI[ns]} on your list next month.</span></p>`; }
  h += `</div>`;
  /* coming up */
  h += `<div class="sec-h"><h2>Coming up</h2><button class="aside" data-go="upkeep" data-seg="timeline" style="color:var(--brand-text)">Full timeline</button></div>${radar(6, 4)}`;
  /* repairs pulse */
  const r = nextRepair();
  h += `<div class="sec-h"><h2>Repairs</h2><span class="aside num">${repDone} of ${ITEMS.length} banked</span></div>`;
  h += r ? `<div class="card list">${repRow(r)}<button class="setrow" data-go="repairs"><span class="si">${ic("list-checks")}</span><span class="w"><b>All ${ITEMS.length - repDone} open repairs</b><span>By priority, with quick-win and DIY filters</span></span>${ic("chevron-right", "chev")}</button></div>`
    : `<div class="card"><div class="empty"><b>🏆 The punch list is beaten.</b>Every inspection item is banked.</div></div>`;
  /* quick access */
  h += `<div class="sec-h"><h2>Quick access</h2></div><div class="quick">
    <button class="qbtn" style="${kv3("red")}" data-go="house" data-seg="info"><span class="qi">${ic("siren")}</span><span>Shutoffs<small>Water, gas, power</small></span></button>
    <button class="qbtn" style="${kv3("teal")}" data-go="house" data-seg="pros"><span class="qi">${ic("phone")}</span><span>Call a pro<small>${Object.keys(PROS).length} trades</small></span></button>
    <button class="qbtn" style="${kv3("gold")}" data-go="house" data-seg="boxes"><span class="qi">${ic("package-search")}</span><span>Find a box<small>${plural(Object.keys(state.boxes).length, "box", "boxes")}</small></span></button></div>`;
  return h + `</div>`;
}
/* where the seasonal and yearly jobs fall in the coming months */
function radar(months, cap) {
  const n = new Date(), y0 = n.getFullYear(), m0 = n.getMonth();
  const cols = [...Array(months)].map((_, k) => ({ k, d: new Date(y0, m0 + k, 1), its: [] }));
  for (const it of UPKEEP) { if (it.cat === "um" || it.cat === "uq") continue; const due = dueOf(it); let i = (due.getFullYear() - y0) * 12 + (due.getMonth() - m0); if (i < 0) i = 0; if (i >= months) continue; cols[i].its.push(it); }
  return `<div class="radar">${cols.map(c => { const show = cap && c.its.length > cap ? c.its.slice(0, cap - 1) : c.its, more = c.its.length - show.length;
    return `<div class="rcol${c.k === 0 ? " now" : ""}"><div class="m"><span>${MN[c.d.getMonth()]} '${String(c.d.getFullYear()).slice(2)}</span><span>${c.k === 0 ? "now" : SEASONEMOJI[SEASON[c.d.getMonth()]]}</span></div>
    ${c.its.length ? show.map(it => `<button class="rchip" style="${kv3(FAM[it.cat])}" data-act="openup" data-id="${it.id}"><span class="rt">${esc(it.title)}</span></button>`).join("") + (more ? `<button class="rchip more" data-go="upkeep" data-seg="timeline">+${more} more</button>` : "") : `<div class="clear">Clear ✓</div>`}</div>`; }).join("")}</div>`;
}
function viewUpkeep() {
  const P = monthPlan(), ok = UPKEEP.filter(upToDate).length;
  let h = mast(`<div class="eyebrow">Home upkeep · ${UPKEEP.length} routines</div><h1>${P.rows ? `${plural(P.rows, "job")} due in ${MONTH[P.mo]}` : `Everything's up to date`}</h1>
    <p class="lede">Check a job off and its timer starts. It comes back on its own when it's due — and never out of season.</p>
    <div class="mstats"><div class="mstat${P.behind.length ? " warn" : ""}"><b class="num">${P.behind.length}</b><span>behind</span></div><div class="mstat"><b class="num">${P.rows - P.behind.length}</b><span>due this month</span></div><div class="mstat"><b class="num">${ok}</b><span>up to date</span></div></div>`);
  h += `<div class="body"><div class="seg" role="group" aria-label="Upkeep view">${[["schedule", "Routines", "list-checks"], ["timeline", "Timeline", "calendar-range"], ["history", "History", "history"]].map(([k, t, i]) => `<button data-seg="${k}" aria-pressed="${view.upSeg === k}">${ic(i, "sm")}${t}</button>`).join("")}</div>`;
  if (view.upSeg === "timeline") {
    h += `<p class="note">The seasonal, yearly and multi-year jobs, in the month each one comes due. Monthly and quarterly checks repeat all year, so they stay off this map.</p>${radar(12, 0)}`;
  } else if (view.upSeg === "history") {
    const log = UPKEEP.filter(i => state.up[i.id]).sort((a, b) => state.up[b.id].localeCompare(state.up[a.id]));
    h += `<p class="note">Every routine you've logged, most recent first. Checked one off by mistake? Undo puts it back on the list.</p>`;
    h += log.length ? `<div class="card list">${log.map(i => { const due = dueOf(i), dueNow = !upToDate(i); return `<div class="row" style="${kv3(FAM[i.cat])}"><button class="row-main" data-act="openup" data-id="${i.id}" style="padding-left:14px"><span class="row-t">${esc(i.title)}</span><span class="row-m"><span class="chip ok">${ic("circle-check-big", "sm")}<span>Done ${fmtDate(state.up[i.id])}</span></span><span class="chip ${dueNow ? upStatus(i).k : ""}">${ic("hourglass", "sm")}<span>${dueNow ? upStatus(i).t : "Next " + due.toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span></span></span></button><button class="btn ghost sm" data-act="upundo" data-id="${i.id}">Undo</button></div>`; }).join("")}</div>`
      : `<div class="card"><div class="empty"><b>Nothing logged yet.</b>Check a job off and it lands here with its next due date.</div></div>`;
  } else {
    const F = [["all", "All", UPKEEP.length], ["quick", "Quick wins", UPKEEP.filter(i => i.quick).length], ["diy", "DIY", UPKEEP.filter(i => i.diff !== "p").length], ["pro", "Pro jobs", UPKEEP.filter(i => i.diff === "p").length]];
    h += `<div class="filters" role="group" aria-label="Filter">${F.map(([k, t, n]) => `<button class="fchip" data-uf="${k}" aria-pressed="${view.upF === k}">${t} <span class="n">${n}</span></button>`).join("")}</div>`;
    const byDue = (a, b) => dueOf(a) - dueOf(b);
    for (const c of UP_CATS) {
      const all = UPKEEP.filter(i => i.cat === c.id), its = all.filter(i => passFilter(i, view.upF)); if (!its.length) continue;
      const due = its.filter(i => !upToDate(i)).sort(byDue), rest = its.filter(upToDate).sort(byDue), k = all.filter(upToDate).length;
      h += `<div class="card list" style="${kv3(FAM[c.id])};margin-top:12px"><div class="ghead"><span class="gi">${c.icon}</span><span class="gt"><h3>${esc(c.name)}</h3><span class="gs num">${k} of ${all.length} up to date</span></span></div>
        <p class="gwhy">${c.why}</p><div class="gbar"><i style="width:${Math.round(k / all.length * 100)}%"></i></div>
        ${due.length ? due.map(i => upRow(i)).join("") : `<div class="allgood">${ic("circle-check-big", "sm")}Nothing due here this month</div>`}
        ${rest.length ? `<details class="sub"${due.length ? "" : " open"}><summary>${ic("calendar-check", "sm")}<span>${rest.length} up to date <small>· next ${MN[dueOf(rest[0]).getMonth()]} '${String(dueOf(rest[0]).getFullYear()).slice(2)}</small></span>${ic("chevron-down", "chev")}</summary>${rest.map(i => upRow(i)).join("")}</details>` : ""}</div>`;
    }
  }
  return h + `</div>`;
}
function viewRepairs() {
  const done = ITEMS.filter(i => state.done[i.id]), pct = Math.round(done.length / ITEMS.length * 100);
  const fromChats = ITEMS.filter(i => i.src).length;
  let h = mast(`<div class="eyebrow">Repairs · From the inspection report${fromChats ? " + " + fromChats + " from your chats" : ""}</div>
    <div class="mast-row">${ring(pct, pct + "%", "done")}<div class="side"><h1 style="margin-top:0" class="num">${done.length} of ${ITEMS.length} banked</h1><p class="lede">${D.heroNote.replace(/ Tap any bubble[\s\S]*$/, "")}</p></div></div>
    <div class="tiles" role="group" aria-label="Category">${CATS.map(c => { const t = ITEMS.filter(i => i.cat === c.id), d = t.filter(i => state.done[i.id]).length;
      return `<button class="tile" style="${kv3(FAM[c.id])}" data-cat="${c.id}" aria-pressed="${view.repCat === c.id}"><span class="e">${c.icon}</span><b class="num">${d}/${t.length}</b><small>${esc(c.name.split(/[,&]/)[0].trim())}</small><div class="bar"><i style="width:${Math.round(d / t.length * 100)}%"></i></div></button>`; }).join("")}</div>`);
  const left = ITEMS.filter(i => !state.done[i.id] && (!view.repCat || i.cat === view.repCat));
  const F = [["all", "All", left.length], ["quick", "Quick wins", left.filter(i => i.quick).length], ["diy", "DIY-friendly", left.filter(i => i.diff !== "p").length], ["pro", "Pro jobs", left.filter(i => i.diff === "p").length]];
  h += `<div class="body"><div class="filters" role="group" aria-label="Filter">${F.map(([k, t, n]) => `<button class="fchip" data-rf="${k}" aria-pressed="${view.repF === k}">${t} <span class="n">${n}</span></button>`).join("")}${view.repCat ? `<button class="fchip" data-cat="" aria-pressed="false">${ic("x", "sm")}All categories</button>` : ""}</div>`;
  const nx = nextRepair(view.repF, view.repCat);
  if (nx) h += `<div class="hero" style="${kv3(FAM[nx.cat])}"><div class="kick">${ic("target")}Next up · ${esc(catOf(nx).name)}</div><h3>${nx.title}</h3><p>${esc(firstSentence(nx.why))}</p>
    <div class="row-m" style="margin:0 0 14px">${chipsFor(nx, { cost: true })}</div><div class="acts"><button class="btn primary" data-act="openrep" data-id="${nx.id}">${ic("book-open")}Open the playbook</button><button class="btn tonal" data-act="repdone" data-id="${nx.id}">${ic("check")}Done</button></div></div>`;
  for (const c of CATS) {
    if (view.repCat && c.id !== view.repCat) continue;
    const all = ITEMS.filter(i => i.cat === c.id), d = all.filter(i => state.done[i.id]).length, its = all.filter(i => !state.done[i.id] && passFilter(i, view.repF));
    if (!its.length && view.repF !== "all" && d < all.length) continue;
    h += `<div class="card list" style="${kv3(FAM[c.id])};margin-top:12px"><div class="ghead"><span class="gi">${c.icon}</span><span class="gt"><h3>${esc(c.name)}</h3><span class="gs num">${d} of ${all.length} done</span></span></div>
      <p class="gwhy">${c.why}</p><div class="gbar"><i style="width:${Math.round(d / all.length * 100)}%"></i></div>
      ${its.length ? its.map(repRow).join("") : `<div class="empty">${d === all.length ? "<b>Category cleared. 🏅</b>" : "Nothing matches this filter here."}</div>`}</div>`;
  }
  const vault = done.slice().sort((a, b) => state.done[b.id].localeCompare(state.done[a.id]));
  h += `<details class="fold" style="margin-top:16px"${vault.length ? "" : " "}><summary>${ic("trophy")}Completed <span class="chip ok num">${vault.length}</span>${ic("chevron-down", "chev")}</summary><div class="fold-in">
    ${vault.length ? vault.map(i => `<div class="row" style="${kv3(FAM[i.cat])}"><button class="row-main" data-act="openrep" data-id="${i.id}"><span class="row-t">${i.title}</span><span class="row-m"><span class="chip ok">${ic("circle-check-big", "sm")}${fmtDate(state.done[i.id])}</span></span></button><button class="btn ghost sm" data-act="represtore" data-id="${i.id}">Restore</button></div>`).join("") : `<div class="empty">Nothing banked yet. The first one always feels the best.</div>`}</div></details>`;
  h += `<p class="foot">${D.footer}</p>`;
  return h + `</div>`;
}
const HOUSECARDS = () => {
  const byT = t => D.cheat.concat(D.binder).find(c => c.t.indexOf(t) >= 0);
  return { shut: byT("Emergency shutoffs"), systems: [byT("HVAC map"), byT("Water heater"), byT("Pumps"), byT("Ages & spec")], care: [byT("Maintenance rhythm"), byT("Paint & finishes"), byT("Warranties"), byT("Repair history")], seller: byT("Ask the seller") };
};
function infoCard(c, fam, cls = "") {
  if (!c) return ""; const m = c.t.match(/^(\S+)\s+(.*)$/);
  return `<div class="card card-pad info ${cls}" style="${kv3(fam)}"><h3><span class="e">${m ? m[1] : ""}</span>${m ? m[2] : c.t}</h3><ul>${c.li.map(l => `<li>${l}</li>`).join("")}</ul></div>`;
}
function viewHouse() {
  const parts = (D.address || "").split(" · ");
  let h = mast(`<div class="eyebrow">Your house</div><h1>${esc(parts[0] || "")}</h1><p class="lede">${esc(parts.slice(1).join(" · "))}</p>`);
  h += `<div class="body"><div class="seg s5" role="group" aria-label="House section">${[["info", "Info", "house"], ["boxes", "Boxes", "package"], ["pros", "Pros", "phone"], ["notes", "Notes", "notebook-pen"], ["settings", "Settings", "settings"]].map(([k, t, i]) => `<button data-seg="${k}" aria-pressed="${view.houseSeg === k}">${ic(i, "sm")}${t}</button>`).join("")}</div>`;
  const H = HOUSECARDS();
  if (view.houseSeg === "boxes") {
    h += boxesBody();
  } else if (view.houseSeg === "pros") {
    h += `<p class="note">Every trade the repairs and upkeep point to, in one place. A green phone button calls; the magnifier looks a company up for reviews, hours and its number. The copy button puts that trade's open repairs in a message, ready for a quote.</p>`;
    const icon = { electric: "zap", plumb: "droplets", hvac: "fan", handy: "hammer", garage: "warehouse", chimney: "flame", insul: "layers", land: "trees", carp: "ruler", glass: "app-window" };
    for (const [k, p] of Object.entries(PROS)) { const jobs = ITEMS.filter(i => i.pros === k && !state.done[i.id]);
      h += `<div class="card list" style="margin-top:12px"><div class="ghead" style="${kv3("teal")}"><span class="gi" style="color:var(--teal-ink)">${ic(icon[k] || "wrench")}</span><span class="gt"><h3>${esc(cap(p.type))}</h3><span class="gs">${plural(p.list.length, "option")}${jobs.length ? " · " + plural(jobs.length, "open repair") : ""}</span></span></div>${proRows(k)}
        ${jobs.length ? `<button class="setrow" data-act="copyjobs" data-id="${k}"><span class="si">${ic("clipboard-copy")}</span><span class="w"><b>Copy ${jobs.length === 1 ? "this repair" : "these " + jobs.length + " repairs"} for a quote</b><span>${esc(jobs.slice(0, 2).map(j => plain(j.title)).join(" · "))}${jobs.length > 2 ? " · …" : ""}</span></span></button>` : ""}</div>`; }
    h += `<p class="foot">${PRONOTE}</p>`;
  } else if (view.houseSeg === "notes") {
    h += `<div class="card card-pad"><label class="field"><span>House notes — saves as you type</span><textarea class="input" id="bn" rows="10" placeholder="Paint codes, model numbers, roof year, warranty dates, seller answers…">${esc(state.bn || "")}</textarea></label>
      <p class="fine">${sync.on ? "Shared with the other phone through sync." : "Turn on sync in Settings to share these with the other phone."}${state.bnMod ? " Last edited " + fmtDate(state.bnMod) + "." : ""}</p></div>`;
  } else if (view.houseSeg === "settings") {
    const L = syncLabel();
    h += `<div class="card list">
      <button class="setrow" data-act="opensync"><span class="si">${ic(sync.on ? "cloud" : "cloud-off")}</span><span class="w"><b>Sync with another phone</b><span>${esc(L.long)}</span></span>${ic("chevron-right", "chev")}</button>
      <div class="setrow" style="display:block"><div style="display:flex;align-items:center;gap:12px"><span class="si">${ic("sun-moon")}</span><span class="w"><b>Appearance</b><span>Follows your phone unless you pick one</span></span></div>
        <div class="seg" style="margin:12px 0 0" role="group" aria-label="Appearance">${[["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([k, t]) => `<button data-theme-set="${k}" aria-pressed="${ui.theme === k}">${t}</button>`).join("")}</div></div>
      <button class="setrow" data-act="export"><span class="si">${ic("download")}</span><span class="w"><b>Save a backup file</b><span>Checkmarks, timers, boxes, notes and photos</span></span>${ic("chevron-right", "chev")}</button>
      <label class="setrow" for="importIn" style="cursor:pointer"><span class="si">${ic("upload")}</span><span class="w"><b>Restore from a backup file</b><span>Merges in — nothing here gets overwritten</span></span>${ic("chevron-right", "chev")}</label>
      <div class="setrow"><span class="si">${ic("hard-drive")}</span><span class="w"><b>Photo storage</b><span id="storeline">Checking…</span></span></div>
    </div><p class="foot">${D.footer}</p><p class="foot">Repair HQ · ${APP ? "Android app " + esc(APP.version()) + " · works offline" : "version 3 · works offline once opened"}.</p>`;
  } else {
    h += `<div class="sec-h"><h2>In an emergency</h2></div>${infoCard(H.shut, "red", "alert")}`;
    h += `<div class="sec-h"><h2>Systems</h2></div>${infoCard(H.systems[0], "blue")}${infoCard(H.systems[1], "orange")}${infoCard(H.systems[2], "teal")}${infoCard(H.systems[3], "slate")}`;
    h += `<div class="sec-h"><h2>Care & records</h2></div>${infoCard(H.care[0], "gold")}${infoCard(H.care[1], "violet")}${infoCard(H.care[2], "green")}${infoCard(H.care[3], "slate")}`;
    if (H.seller) h += `<details class="fold" style="margin-top:22px"><summary>${ic("mail")}From closing: ${esc(H.seller.t.replace(/^\S+\s+/, ""))}${ic("chevron-down", "chev")}</summary><div class="fold-in info" style="${kv3("slate")}"><ul>${H.seller.li.map(l => `<li>${l}</li>`).join("")}</ul></div></details>`;
  }
  return h + `</div>`;
}
function boxIndex() {
  const rows = [];
  Object.entries(state.boxes).forEach(([id, b]) => { const r = roomById(b.r); (b.items || []).forEach(it => rows.push({ n: it, id, b, r })); });
  rows.sort((a, b) => a.n.toLowerCase().localeCompare(b.n.toLowerCase(), undefined, { numeric: true }));
  return rows;
}
/* the moving boxes now live under House: the move is done, but "which box has the waffle iron?" still comes up */
function boxesBody() {
  const nBox = Object.keys(state.boxes).length, idx = boxIndex(); let T = 0, Dn = 0; PACK.forEach(z => z.rooms.forEach(r => { const s = roomStats(r); T += s.t; Dn += s.d; }));
  let h = `<p class="note"><b class="num">${plural(nBox, "box", "boxes")} · ${plural(idx.length, "item")} logged.</b> Search what's inside any box, then tap it to see its photo. Packing lists: ${Dn} of ${T} done.</p>
    <div class="search" style="margin:0 0 12px">${ic("search")}<input class="input" id="boxq" type="search" placeholder="Search everything you've packed…" value="${esc(view.boxQ)}" autocomplete="off" aria-label="Search the boxes"></div>
    <div id="boxResults">${boxResults()}</div>`;
  const order = []; PACK.forEach(z => z.rooms.forEach(r => order.push(r.id)));
  const all = Object.entries(state.boxes).sort((a, b) => (order.indexOf(a[1].r) - order.indexOf(b[1].r)) || (a[1].ts || "").localeCompare(b[1].ts || ""));
  if (all.length) h += `<div class="sec-h"><h2>Every box</h2><span class="aside num">${all.length}</span></div><div class="bgrid">${all.map(([id, b]) => { const r = roomById(b.r);
    return `<button class="bcell" data-act="openbox" data-id="${id}" style="${kv3(ZFAM[zoneIdx(b.r)])}"><img data-bx="${id}" alt=""><span class="t"><b>${esc(b.lbl)}</b><span>${b.items && b.items.length ? esc(b.items.join(", ")) : "Nothing listed yet"}</span></span>${r ? `<span class="rm">${r.icon}</span>` : ""}</button>`; }).join("")}</div>`;
  else h += `<div class="card" style="margin-top:4px"><div class="empty"><b>No boxes yet.</b>Open a room below, photograph a box before you seal it, then list what went in.</div></div>`;
  h += `<div class="sec-h"><h2>Packing by room</h2><span class="aside num">${Dn} of ${T}</span></div>`;
  h += `<details class="fold">${""}<summary>${ic("lightbulb")}How to pack a room fast${ic("chevron-down", "chev")}</summary><div class="fold-in">${D.packIntro.map(p => `<p class="tip-p">${p}</p>`).join("")}</div></details>`;
  PACK.forEach((z, zi) => {
    let zt = 0, zd = 0, zb = 0; z.rooms.forEach(r => { const s = roomStats(r); zt += s.t; zd += s.d; zb += boxesOf(r.id).length; });
    const doneZ = zd === zt;
    h += `<details class="fold zone" style="${kv3(ZFAM[zi])};margin-top:12px"${doneZ ? "" : " open"}><summary><span class="e">${z.icon}</span><span class="zt"><b>${esc(z.z)}</b><small class="num">${doneZ ? "All packed ✓" : zd + " of " + zt + " packed"}${zb ? " · " + plural(zb, "box", "boxes") : ""}</small></span>${ic("chevron-down", "chev")}</summary>
      ${z.rooms.map(r => { const s = roomStats(r), nb = boxesOf(r.id).length;
        return `<div class="row"><button class="row-main" data-act="openroom" data-id="${r.id}" style="padding-left:12px"><span class="row-t">${r.icon} ${esc(r.n)}</span><span class="row-m"><span class="chip ${s.pct === 100 ? "ok" : ""}">${s.pct === 100 ? ic("circle-check-big", "sm") + "<span>Packed</span>" : "<span>" + s.d + " of " + s.t + " packed</span>"}</span>${nb ? `<span class="chip">${ic("package", "sm")}<span>${plural(nb, "box", "boxes")}</span></span>` : ""}</span>${s.pct < 100 ? `<span class="room-bar"><i style="width:${s.pct}%"></i></span>` : ""}</button>${ic("chevron-right", "chev")}</div>`; }).join("")}</details>`;
  });
  return h;
}
function boxResults() {
  const q = view.boxQ.trim().toLowerCase(); if (!q) return "";
  const hits = boxIndex().filter(x => (x.n + " " + (x.r ? x.r.n : "") + " " + x.b.lbl).toLowerCase().includes(q));
  const mk = s => esc(s).replace(new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
  return `<div class="card list">${hits.length ? hits.slice(0, 80).map(x => `<button class="hit" data-act="openbox" data-id="${x.id}" style="${kv3(ZFAM[zoneIdx(x.b.r)])}"><span class="e">${x.r ? x.r.icon : "📦"}</span><span class="w"><b>${mk(x.n)}</b><span>${esc(x.b.lbl)}${x.r ? " · " + esc(x.r.n) : ""}</span></span>${ic("chevron-right", "chev")}</button>`).join("")
    : `<div class="empty"><b>No match for “${esc(view.boxQ)}”.</b>${Object.keys(state.boxes).length ? "Try another word — it searches items, box labels and rooms." : "No boxes photographed yet."}</div>`}</div>`;
}

/* ============ insights: dark data panels with hand-drawn SVG charts ============ */
const GZ = { panel: "#0A1020", ink2: "#8B97AB", cyan: "#38BDF8", pink: "#F472B6", amber: "#FBBF24", green: "#34D399", violet: "#A78BFA", rose: "#FB7185", teal: "#2DD4BF" };
const GCAT = { safety: GZ.rose, water: GZ.cyan, systems: GZ.amber, plumb: GZ.teal, doors: GZ.violet, cosmetic: GZ.green };
const CATSHORT = { safety: "Safety", water: "Water", systems: "Systems", plumb: "Plumbing", doors: "Doors", cosmetic: "Cosmetic" };
const GDIF = [["e", "Easy DIY", GZ.green, "easy DIY"], ["m", "Doable DIY", GZ.amber, "doable DIY"], ["p", "Call a pro", GZ.rose, "for a pro"]];
const GCAD = [["uq", "Quarterly", GZ.cyan], ["us", "Twice a year", GZ.pink], ["uy", "Yearly", GZ.violet], ["u25", "Every 2–5 yrs", GZ.green]];
const CH = {};   /* the charts on screen, drawn once the page knows how wide it is */
const money = v => v >= 9950 ? "$" + Math.round(v / 1000) + "k" : v >= 1000 ? "$" + (v / 1000).toFixed(1).replace(/\.0$/, "") + "k" : "$" + Math.round(v);
const moneyR = (a, b) => a === b ? money(a) : money(a) + "–" + money(b).slice(1);
const hrs = m => m < 60 ? Math.round(m) + " min" : (m < 600 ? Math.round(m / 6) / 10 : Math.round(m / 60)) + " h";
const usd = n => "$" + Math.round(n).toLocaleString("en-US");
function gsec(t, aside) { return `<div class="gsec"><h2>${t}</h2>${aside ? `<span>${aside}</span>` : ""}</div>`; }
function gtile(label, value, c, sub) { return `<div class="gtile" style="--c:${c}"><span class="gl">${label}</span><b class="gv${String(value).length > 7 ? " long" : ""}">${value}</b>${sub ? `<span class="gs">${sub}</span>` : ""}<i class="gd"></i></div>`; }
function gtable(head, rows) { return `<table><thead><tr>${head.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`; }
function gpanel(id, title, sub, legend, spec, table) {
  CH[id] = spec;
  return `<section class="gpanel"><header><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ""}${legend && legend.length ? `<div class="glegend">${legend.map(([n, c, dash]) => `<span>${dash ? `<i class="dash" style="border-top-color:${c}"></i>` : `<i style="background:${c}"></i>`}${n}</span>`).join("")}</div>` : ""}</header>
    <div class="gchart" data-ch="${id}" style="height:${spec.h}px" role="img" aria-label="${esc(spec.aria)}"></div>${table ? `<details class="gtable"><summary>${ic("table", "sm")}Show the numbers</summary>${table}</details>` : ""}</section>`;
}
function monthTicks(t0, t1, max = 4) {
  const out = [], d = new Date(t0); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() + 1);
  while (d.getTime() <= t1) { out.push(d.getTime()); d.setMonth(d.getMonth() + 1); }
  const step = Math.ceil(out.length / max), yrs = new Date(t0).getFullYear() !== new Date(t1).getFullYear();
  return out.filter((_, i) => i % step === 0).map(t => { const x = new Date(t); return [t, MN[x.getMonth()] + (yrs && (x.getMonth() === 0 || t === out[0]) ? " '" + String(x.getFullYear()).slice(2) : "")]; });
}
/* the seasonal jobs over the next 12 months, as if each is done the month it comes due */
function upkeepYear(months = 12) {
  const n = new Date(), y0 = n.getFullYear(), m0 = n.getMonth(), end = new Date(y0, m0 + months, 1);
  const cols = [...Array(months)].map((_, k) => ({ d: new Date(y0, m0 + k, 1), its: [] }));
  for (const it of UPKEEP) {
    if (it.cat === "um") continue;
    let d = dueOf(it), g = 0; if (d < n) d = n;
    while (d < end && g++ < 24) {
      const i = (d.getFullYear() - y0) * 12 + d.getMonth() - m0; if (i >= 0 && i < months) cols[i].its.push(it);
      const a = anchorsOf(it), byInt = new Date(d.getTime() + it.int * DAY);
      d = a ? (x => byInt > x ? byInt : x)(nextAnchor(a, new Date(byInt.getTime() - 15 * DAY))) : byInt;
    }
  }
  return cols;
}
const cadOf = it => it.cat === "u2" || it.cat === "u5" ? "u25" : it.cat;
function panelBanked() {
  const N = ITEMS.length, now = Date.now(), ev = ITEMS.filter(i => state.done[i.id]).map(i => [new Date(state.done[i.id]).getTime(), i]).sort((a, b) => a[0] - b[0]);
  const t0 = Math.min(new Date(state.install || now).getTime(), ev.length ? ev[0][0] : now, now - 21 * DAY);
  const pts = [[t0, 0]]; ev.forEach(([t], k) => pts.push([t, k + 1])); pts.push([now, ev.length]);
  let x1 = now, proj = null, pace = "";
  if (ev.length >= 3 && ev.length < N && now - t0 >= 14 * DAY) {
    const rate = ev.length / ((now - t0) / DAY), fin = now + (N - ev.length) / rate * DAY, when = new Date(fin).toLocaleDateString(undefined, { month: "short", year: "numeric" });
    pace = `At your pace so far — about ${(rate * 7).toFixed(1)} a week — the list is done around ${when}.`;
    if (fin - now < 540 * DAY) { proj = { pts: [[now, ev.length], [fin, N]], when }; x1 = fin; }
  }
  const Y = { lo: 0, ...gnice(0, N, 4) }, two = !!proj;
  const snaps = ev.map(([t, it], k) => ({ x: t, ys: two ? [k + 1, null] : [k + 1], html: `<b>${fmtDate(new Date(t).toISOString())}</b><br>#${k + 1} · ${esc(plain(it.title))}` }));
  snaps.push({ x: now, ys: two ? [ev.length, ev.length] : [ev.length], html: `<b>Today</b><br>${ev.length} of ${N} banked` });
  if (proj) snaps.push({ x: proj.pts[1][0], ys: [null, N], html: `<b>${proj.when}</b><br>All ${N} done, at this pace` });
  const series = [{ c: GZ.cyan, pts, curve: "step", end: true }]; if (proj) series.push({ c: GZ.amber, pts: proj.pts, dash: true, end: true });
  const byMo = {}; ev.forEach(([t]) => { const d = new Date(t), k = d.getFullYear() * 12 + d.getMonth(); byMo[k] = (byMo[k] || 0) + 1; });
  let run = 0; const rows = Object.keys(byMo).sort((a, b) => a - b).map(k => { run += byMo[k]; return [MN[k % 12] + " " + Math.floor(k / 12), byMo[k], run]; });
  return gpanel("banked", "Repairs banked over time", ev.length ? pace || `${ev.length} of ${N} banked so far.` : "Bank your first repair and this line starts to climb.",
    proj ? [["Banked", GZ.cyan], ["Your pace", GZ.amber, true]] : null,
    { kind: "line", h: 190, x0: t0, x1, xT: monthTicks(t0, x1), yLo: Y.lo, yHi: Y.hi, yT: Y.t, yF: v => v, series, snaps, aria: `Repairs banked over time: ${ev.length} of ${N} so far.${pace ? " " + pace : ""}` },
    rows.length ? gtable(["Month", "Banked", "Running total"], rows) : "");
}
function panelLeft(open) {
  const rows = CATS.map(c => { const its = open.filter(i => i.cat === c.id), n = k => its.filter(i => i.diff === k).length; let a = 0;
    const segs = GDIF.map(([k, , col]) => { const s = { a, b: a + n(k), c: col }; a = s.b; return s; }).filter(s => s.b > s.a);
    return { label: CATSHORT[c.id], segs, val: its.length ? String(its.length) : "✓ clear", n: its.length,
      html: `<b>${esc(c.name)}</b><br>${its.length ? GDIF.filter(([k]) => n(k)).map(([k, , col, low]) => `<span class="k" style="background:${col}"></span>${n(k)} ${low}`).join("<br>") : "Nothing left here"}` }; });
  return gpanel("left", "What's left, by area", `${plural(open.length, "open repair")}, split by who can do them.`, GDIF.map(([, nm, c]) => [nm, c]),
    { kind: "hbars", rows, h: 6 + rows.length * 34 + 22, fmt: v => v, aria: "Open repairs by area: " + rows.map(r => r.label + " " + r.n).join(", ") },
    gtable(["Area", ...GDIF.map(x => x[1]), "Open"], CATS.map(c => { const its = open.filter(i => i.cat === c.id); return [CATSHORT[c.id], ...GDIF.map(([k]) => its.filter(i => i.diff === k).length), its.length]; })));
}
function panelCost(open, lo, hi) {
  const rows = CATS.map(c => { const its = open.filter(i => i.cat === c.id), a = its.reduce((s, i) => s + i.usd[0], 0), b = its.reduce((s, i) => s + i.usd[1], 0), col = GCAT[c.id];
    const top = its.slice().sort((x, y) => y.usd[1] - x.usd[1]).filter(i => i.usd[1] > 0).slice(0, 3);
    return { label: CATSHORT[c.id], segs: [{ a: 0, b: a, c: col }, { a, b, c: col, o: .38 }].filter(s => s.b > s.a), val: its.length ? (b ? moneyR(a, b) : "$0") : "✓ clear", n: b, lo: a, hi: b,
      html: `<b>${esc(c.name)}</b> · ${b ? moneyR(a, b) : "$0"}${top.map(i => `<br>${esc(plain(i.title))} — ${moneyR(i.usd[0], i.usd[1])}`).join("")}` }; });
  return gpanel("cost", "Cost to finish, by area", `About ${moneyR(lo, hi)} for everything still open. Solid bar = the low estimate; faded part = how high it could run.`, null,
    { kind: "hbars", rows, h: 6 + rows.length * 34 + 22, fmt: money, aria: `Cost to finish by area, about ${moneyR(lo, hi)} in all.` },
    gtable(["Area", "Low", "High"], rows.map(r => [r.label, money(r.lo), money(r.hi)])));
}
function panelYear(cols) {
  const stacks = GCAD.map(([k, , c]) => ({ c, v: cols.map(col => col.its.filter(it => cadOf(it) === k).length) })), nMon = UPKEEP.filter(i => i.cat === "um").length;
  const html = cols.map(col => `<b>${MONTH[col.d.getMonth()]} ${col.d.getFullYear()}</b>${col.its.length ? col.its.slice(0, 6).map(it => `<br><span class="k" style="background:${GCAD.find(g => g[0] === cadOf(it))[2]}"></span>${esc(it.title.replace(/\s*\([^)]*\)\s*$/, ""))}`).join("") + (col.its.length > 6 ? `<br>+ ${col.its.length - 6} more` : "") : "<br>Just the monthly checks"}`);
  return gpanel("year", "Upkeep jobs coming due, next 12 months", `Seasonal and yearly jobs by the month they're due. The ${nMon} monthly checks come on top, every month.`, GCAD.map(([, nm, c]) => [nm, c]),
    { kind: "bars", h: 190, cats: cols.map(c => MN[c.d.getMonth()]), stacks, html, aria: "Upkeep jobs by month: " + cols.map(c => MN[c.d.getMonth()] + " " + c.its.length).join(", ") },
    gtable(["Month", "Jobs", "Which"], cols.map(c => [MN[c.d.getMonth()] + " '" + String(c.d.getFullYear()).slice(2), c.its.length, `<span class="w">${esc(c.its.map(it => it.title.replace(/\s*\([^)]*\)\s*$/, "")).join(", ")) || "—"}</span>`])));
}
function panelTemps(C) {
  const pts = a => a.map((v, i) => [i, v]), Y = gnice(20, 90, 4);
  return gpanel("temps", "Lexington temperatures through the year", "Average daily high and low, 1991–2020. Below the dashed line, water in pipes and hoses can freeze.", [["High", GZ.pink], ["Low", GZ.cyan], ["32°F freezing", GZ.amber, true]],
    { kind: "line", h: 200, x0: 0, x1: 11, xT: [0, 3, 6, 9].map(i => [i, MN[i]]).concat([[11, "Dec"]]), yLo: Y.lo, yHi: Y.hi, yT: Y.t, yF: v => v + "°",
      refs: [{ y: 32, c: GZ.amber }], series: [{ c: GZ.pink, pts: pts(C.hi), curve: "smooth" }, { c: GZ.cyan, pts: pts(C.lo), curve: "smooth" }],
      snaps: C.hi.map((v, i) => ({ x: i, ys: [v, C.lo[i]], html: `<b>${MONTH[i]}</b><br><span class="k" style="background:${GZ.pink}"></span>High ${Math.round(v)}°F<br><span class="k" style="background:${GZ.cyan}"></span>Low ${Math.round(C.lo[i])}°F` })),
      aria: `Average highs run from ${Math.round(Math.min(...C.hi))}°F in January to ${Math.round(Math.max(...C.hi))}°F in July; lows dip below freezing from December to February.` },
    gtable(["Month", "High °F", "Low °F"], C.hi.map((v, i) => [MN[i], v.toFixed(1), C.lo[i].toFixed(1)])));
}
function panelRain(C) {
  return gpanel("rain", "Rain and melted snow by month", `Average inches, 1991–2020 — ${C.yr.pr.toFixed(1)} in a year, with ${C.yr.sn} inches of snow.`, null,
    { kind: "bars", h: 160, cats: MN.slice(), stacks: [{ c: GZ.cyan, v: C.pr }], yF: v => v + "″",
      html: C.pr.map((v, i) => `<b>${MONTH[i]}</b><br>${v.toFixed(2)} in of rain + melted snow${C.sn[i] ? `<br>${C.sn[i]} in of snowfall` : ""}`), aria: `Monthly rain and melted snow, wettest in May at ${Math.max(...C.pr)} inches.` },
    gtable(["Month", "Rain + melt (in)", "Snowfall (in)"], C.pr.map((v, i) => [MN[i], v.toFixed(2), C.sn[i].toFixed(1)])));
}
function panelZip(A) {
  const k = A.years.length - 1, ix = a => a.map((v, i) => [A.years[i], Math.round(v / a[0] * 1000) / 10]), hp = Math.round((A.home[k] / A.home[0] - 1) * 100), ip = Math.round((A.income[k] / A.income[0] - 1) * 100);
  const Y = gnice(90, Math.max(A.home[k] / A.home[0], A.income[k] / A.income[0]) * 100, 4);
  return gpanel("zip", `Home values vs. incomes in your ZIP code`, `Both start at 100 in ${A.years[0]}. Home values are up ${hp}%; household incomes are up ${ip}%.`, [["Median home value", GZ.cyan], ["Median household income", GZ.pink]],
    { kind: "line", h: 200, x0: A.years[0], x1: A.years[k], xT: [A.years[0], 2015, 2019, A.years[k]].map(y => [y, "'" + String(y).slice(2)]), yLo: Y.lo, yHi: Y.hi, yT: Y.t, yF: v => v,
      mr: 46, series: [{ c: GZ.cyan, pts: ix(A.home), end: true, label: "+" + hp + "%" }, { c: GZ.pink, pts: ix(A.income), end: true, label: "+" + ip + "%" }],
      snaps: A.years.map((y, i) => ({ x: y, ys: [A.home[i] / A.home[0] * 100, A.income[i] / A.income[0] * 100], html: `<b>${y}</b><br><span class="k" style="background:${GZ.cyan}"></span>Home ${usd(A.home[i])}<br><span class="k" style="background:${GZ.pink}"></span>Income ${usd(A.income[i])}` })),
      aria: `From ${A.years[0]} to ${A.years[k]}, median home value rose ${hp}% and median household income rose ${ip}% in your ZIP code.` },
    gtable(["Year", "Home value", "Income"], A.years.map((y, i) => [y, usd(A.home[i]), usd(A.income[i])])));
}
function viewInsights() {
  for (const k in CH) delete CH[k];
  const open = ITEMS.filter(i => !state.done[i.id]), doneN = ITEMS.length - open.length, pct = Math.round(doneN / ITEMS.length * 100);
  const lo = open.reduce((a, i) => a + i.usd[0], 0), hi = open.reduce((a, i) => a + i.usd[1], 0), mins = open.reduce((a, i) => a + i.mins, 0);
  const A = D.area, C = A.clim, cols = upkeepYear(12), busy = cols.reduce((b, c) => c.its.length > b.its.length ? c : b, cols[0]), okN = UPKEEP.filter(upToDate).length, P = monthPlan(), k = A.years.length - 1;
  let h = mast(`<div class="eyebrow">Insights · ${esc(D.street.split(" · ")[0])}</div><h1>${pct}% of repairs banked</h1><p class="lede">Your progress, what's left, the year of upkeep ahead, and the weather and neighborhood around the house.</p>`);
  h += `<div class="body">${gsec("Repairs", doneN + " of " + ITEMS.length + " banked")}
    <div class="gtiles">${gtile("Open", open.length, GZ.cyan, "of " + ITEMS.length)}${gtile("Banked", doneN, GZ.green, pct + "% done")}${gtile("To finish", hi ? moneyR(lo, hi) : "$0", GZ.amber, "parts + pros, est.")}${gtile("DIY time", mins ? "~" + hrs(mins) : "0", GZ.violet, "hands-on, est.")}${gtile("Quick wins", open.filter(i => i.quick).length, GZ.pink, "short jobs left")}${gtile("Pro jobs", open.filter(i => i.diff === "p").length, GZ.rose, "need a pro")}</div>
    ${panelBanked()}${panelLeft(open)}${panelCost(open, lo, hi)}
    ${gsec("Upkeep", okN + " of " + UPKEEP.length + " up to date")}
    <div class="gtiles n4">${gtile("Up to date", okN, GZ.green, "of " + UPKEEP.length + " routines")}${gtile("Due now", P.rows, P.behind.length ? GZ.rose : GZ.amber, P.behind.length ? P.behind.length + " carried over" : "in " + MONTH[P.mo])}${gtile("Busiest month", MN[busy.d.getMonth()], GZ.pink, plural(busy.its.length, "seasonal job"))}${gtile("Next 12 months", cols.reduce((a, c) => a + c.its.length, 0), GZ.cyan, "seasonal jobs")}</div>
    ${panelYear(cols)}
    ${gsec("Weather", "Lexington · 1991–2020")}
    <div class="gtiles n4">${gtile("Freezing nights", "~" + Math.round(C.yr.frz), GZ.cyan, "a year at 32°F or less")}${gtile("90°F days", "~" + Math.round(C.yr.hot), GZ.pink, "a year, mostly Jun–Sep")}${gtile("Rain + melt", C.yr.pr.toFixed(1) + " in", GZ.violet, "a year")}${gtile("Snowfall", C.yr.sn + " in", GZ.green, "a year, mostly Dec–Feb")}</div>
    ${panelTemps(C)}${panelRain(C)}
    ${gsec("Your neighborhood", "by ZIP code")}
    <div class="gtiles n4">${gtile("Median home", money(A.home[k]), GZ.cyan, "value, " + A.years[k])}${gtile("Household income", money(A.income[k]), GZ.pink, "median, " + A.years[k])}${gtile("People", A.pop[k].toLocaleString("en-US"), GZ.violet, "+" + Math.round((A.pop[k] / A.pop[0] - 1) * 100) + "% since " + A.years[0])}${gtile("Homeowners", A.own + "%", GZ.amber, "of homes, owned")}</div>
    ${panelZip(A)}
    ${gsec("Know your area", "risks + costs")}
    <div class="gfacts">${A.facts.map(f => `<div class="gfact" style="--c:${GZ[f.c]}"><div class="top"><span class="fi">${ic(f.icon)}</span><span class="ft"><b>${esc(f.t)}</b><span>${esc(f.v)}</span></span></div><p>${esc(f.b)}</p>
      ${f.up.length || f.tel ? `<div class="acts">${f.up.map(id => UPKEEP.find(u => u.id === id)).filter(Boolean).map(u => `<button class="gchip" data-act="openup" data-id="${u.id}">${ic("repeat", "sm")}<span>${esc(u.title.replace(/\s*\([^)]*\)\s*$/, ""))}</span></button>`).join("")}${f.tel ? `<a class="gchip" href="tel:${f.tel[1]}" aria-label="Call the ${esc(f.tel[0])}">${ic("phone", "sm")}<span>${esc(f.tel[2])}</span></a>` : ""}</div>` : ""}</div>`).join("")}</div>
    <details class="gtable gsrc"><summary>${ic("link", "sm")}Sources (${A.sources.length})</summary>${A.sources.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${ic("external-link", "sm")}<span>${esc(t)}</span></a>`).join("")}</details>
    <p class="foot">Costs and hands-on times are ballpark figures from each repair's playbook (DIY path for DIY jobs, the pro's price for pro jobs). Weather: National Weather Service normals for Lexington, 1991–2020. Neighborhood: U.S. Census American Community Survey 5-year estimates, ending ${A.years[k]}.</p>`;
  return h + `</div>`;
}
/* ---- drawing: plain SVG at the panel's real pixel width, so text stays crisp and the right size ---- */
const gsc = (d0, d1, r0, r1) => v => r0 + (v - d0) * (r1 - r0) / ((d1 - d0) || 1);
function gnice(lo, hi, n = 4) {
  if (hi <= lo) hi = lo + 1;
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag, st = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
  const a = Math.floor(lo / st + 1e-9) * st, b = Math.ceil(hi / st - 1e-9) * st, t = [];
  for (let v = a; v <= b + st / 2; v += st) t.push(+v.toFixed(6));
  return { lo: a, hi: b, t };
}
const rr = v => Math.round(v * 10) / 10;
function gpath(P, curve) {
  if (curve === "step") return P.map(([x, y], i) => i ? `H${rr(x)}V${rr(y)}` : `M${rr(x)} ${rr(y)}`).join("");
  if (curve !== "smooth" || P.length < 3) return P.map(([x, y], i) => (i ? "L" : "M") + rr(x) + " " + rr(y)).join("");
  /* monotone cubic: a smooth line that never overshoots the real values */
  const n = P.length, dx = [], s = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; s[i] = (P[i + 1][1] - P[i][1]) / dx[i]; }
  m[0] = s[0]; m[n - 1] = s[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (!s[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / s[i], b = m[i + 1] / s[i], q = a * a + b * b; if (q > 9) { const t = 3 / Math.sqrt(q); m[i] = t * a * s[i]; m[i + 1] = t * b * s[i]; } }
  let d = `M${rr(P[0][0])} ${rr(P[0][1])}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${rr(P[i][0] + h)} ${rr(P[i][1] + m[i] * h)} ${rr(P[i + 1][0] - h)} ${rr(P[i + 1][1] - m[i + 1] * h)} ${rr(P[i + 1][0])} ${rr(P[i + 1][1])}`; }
  return d;
}
const gsvg = (W, H, inner) => `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${inner}</svg><div class="gtip" hidden></div>`;
function drawLine(el, S) {
  const W = el.clientWidth, H = S.h, m = { l: 34, r: S.mr || 16, t: 10, b: 24 }, X = gsc(S.x0, S.x1, m.l, W - m.r), Y = gsc(S.yLo, S.yHi, H - m.b, m.t);
  let g = S.yT.map(v => `<line class="gg" x1="${m.l}" x2="${W - m.r}" y1="${rr(Y(v))}" y2="${rr(Y(v))}"/><text class="gt" x="${m.l - 7}" y="${rr(Y(v)) + 4}" text-anchor="end">${S.yF(v)}</text>`).join("");
  g += S.xT.map(([x, lab], i) => `<line class="gg" y1="${m.t}" y2="${H - m.b}" x1="${rr(X(x))}" x2="${rr(X(x))}"/><text class="gt" x="${rr(X(x))}" y="${H - 6}" text-anchor="${i === S.xT.length - 1 && X(x) > W - m.r - 14 ? "end" : "middle"}">${lab}</text>`).join("");
  (S.refs || []).forEach(r => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${rr(Y(r.y))}" y2="${rr(Y(r.y))}" stroke="${r.c}" stroke-width="1.5" stroke-dasharray="5 4"/>`; });
  S.series.forEach(s => { const P = s.pts.map(([x, y]) => [X(x), Y(y)]);
    g += `<path d="${gpath(P, s.curve)}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${s.dash ? ' stroke-dasharray="5 4"' : ""}/>`;
    if (s.end) { const [ex, ey] = P[P.length - 1]; g += `<circle cx="${rr(ex)}" cy="${rr(ey)}" r="4.5" fill="${s.c}" stroke="${GZ.panel}" stroke-width="2"/>`;
      if (s.label) g += `<text class="gt gl2" x="${rr(ex + 9)}" y="${rr(ey + 4)}" fill="${s.c}">${s.label}</text>`; } });
  g += `<g class="xh" style="display:none"><line y1="${m.t}" y2="${H - m.b}" stroke="${GZ.ink2}" stroke-dasharray="3 3"/>${S.series.map(s => `<circle r="4.5" fill="${s.c}" stroke="${GZ.panel}" stroke-width="2"/>`).join("")}</g>`;
  el.innerHTML = gsvg(W, H, g);
  el._g = { kind: "line", n: S.snaps.length, px: S.snaps.map(s => X(s.x)), ys: S.snaps.map(s => s.ys.map(y => y == null ? null : Y(y))), html: S.snaps.map(s => s.html), top: m.t };
}
function drawBars(el, S) {
  const W = el.clientWidth, H = S.h, m = { l: 30, r: 6, t: 10, b: 24 }, n = S.cats.length, tot = S.cats.map((_, i) => S.stacks.reduce((a, s) => a + (s.v[i] || 0), 0));
  const N = gnice(0, Math.max(1, ...tot), 4), Y = gsc(0, N.hi, H - m.b, m.t), bw = (W - m.l - m.r) / n, w = Math.max(6, Math.min(22, bw * .58)), every = bw < 25 ? 2 : 1;
  let g = N.t.map(v => `<line class="gg" x1="${m.l}" x2="${W - m.r}" y1="${rr(Y(v))}" y2="${rr(Y(v))}"/><text class="gt" x="${m.l - 7}" y="${rr(Y(v)) + 4}" text-anchor="end">${S.yF ? S.yF(v) : v}</text>`).join("");
  for (let i = 0; i < n; i++) {
    const cx = m.l + (i + .5) * bw; let y0 = 0;
    g += `<rect class="ghit" data-i="${i}" x="${rr(m.l + i * bw)}" y="${m.t}" width="${rr(bw)}" height="${H - m.b - m.t}" rx="6"/>`;
    S.stacks.forEach((s, k) => { const v = s.v[i] || 0; if (!v) return; const top = S.stacks.slice(k + 1).every(o => !(o.v[i] || 0)), yA = Y(y0 + v), yB = Y(y0) - (y0 ? 2 : 0);
      g += `<rect x="${rr(cx - w / 2)}" y="${rr(yA)}" width="${rr(w)}" height="${rr(Math.max(1, yB - yA))}" rx="${top ? 3 : 1}" fill="${s.c}"/>`; y0 += v; });
    if (i % every === 0) g += `<text class="gt" x="${rr(cx)}" y="${H - 6}" text-anchor="middle">${S.cats[i]}</text>`;
  }
  el.innerHTML = gsvg(W, H, g);
  el._g = { kind: "bars", n, px: S.cats.map((_, i) => m.l + (i + .5) * bw), x0: m.l, bw, html: S.html, top: m.t };
}
function drawHBars(el, S) {
  const W = el.clientWidth, rh = 34, lw = 74, vw = W < 340 ? 70 : 84, m = { l: lw, r: vw, t: 6, b: 22 }, rows = S.rows, H = m.t + m.b + rows.length * rh;
  const N = gnice(0, Math.max(1, ...rows.map(r => r.segs.length ? r.segs[r.segs.length - 1].b : 0)), 3), X = gsc(0, N.hi, m.l, W - m.r);
  let g = N.t.map(v => `<line class="gg" x1="${rr(X(v))}" x2="${rr(X(v))}" y1="${m.t}" y2="${H - m.b}"/><text class="gt" x="${rr(X(v))}" y="${H - 6}" text-anchor="middle">${S.fmt(v)}</text>`).join("");
  rows.forEach((r, i) => { const yc = m.t + i * rh + rh / 2;
    g += `<rect class="ghit" data-i="${i}" x="0" y="${m.t + i * rh}" width="${W}" height="${rh}" rx="6"/><text class="gt gl1" x="0" y="${yc + 4}">${r.label}</text>`;
    r.segs.forEach((s, k) => { const xa = X(s.a) + (k && !s.o ? 1 : 0), xb = X(s.b) - (k < r.segs.length - 1 && !r.segs[k + 1].o ? 1 : 0);
      g += `<rect x="${rr(xa)}" y="${yc - 6}" width="${rr(Math.max(1.5, xb - xa))}" height="12" rx="3" fill="${s.c}"${s.o ? ` fill-opacity="${s.o}"` : ""}/>`; });
    const end = r.segs.length ? X(r.segs[r.segs.length - 1].b) : m.l;
    g += `<text class="gt gv2" x="${rr(end + 8)}" y="${yc + 4}">${r.val}</text>`; });
  el.innerHTML = gsvg(W, H, g);
  el._g = { kind: "hbars", n: rows.length, px: rows.map(r => r.segs.length ? (X(r.segs[0].a) + X(r.segs[r.segs.length - 1].b)) / 2 : m.l), rowY: rows.map((_, i) => m.t + i * rh), rh, t: m.t, html: rows.map(r => r.html) };
}
function paintCharts() {
  document.querySelectorAll(".gchart[data-ch]").forEach(el => { const S = CH[el.dataset.ch]; if (!S || !el.clientWidth) return;
    try { ({ line: drawLine, bars: drawBars, hbars: drawHBars })[S.kind](el, S); } catch (err) { el.textContent = ""; } });
}
let gOn = null;
function gtip(el, i) {
  if (gOn && (gOn !== el || i == null)) { const t = gOn.querySelector(".gtip"); if (t) t.hidden = true; gOn.querySelectorAll(".xh").forEach(x => x.style.display = "none"); gOn.querySelectorAll(".ghit.on").forEach(x => x.classList.remove("on")); gOn = null; }
  if (!el || i == null || !el._g || i < 0 || i >= el._g.n) return;
  const G = el._g, tip = el.querySelector(".gtip"); gOn = el; tip.innerHTML = G.html[i]; tip.hidden = false;
  let px = G.px[i];
  if (G.kind === "line") { const xh = el.querySelector(".xh"), ln = xh.querySelector("line"); xh.style.display = ""; ln.setAttribute("x1", px); ln.setAttribute("x2", px);
    xh.querySelectorAll("circle").forEach((c, k) => { const y = G.ys[i][k]; c.style.display = y == null ? "none" : ""; if (y != null) { c.setAttribute("cx", px); c.setAttribute("cy", y); } }); }
  else { el.querySelectorAll(".ghit.on").forEach(x => x.classList.remove("on")); const hb = el.querySelector(`.ghit[data-i="${i}"]`); if (hb) hb.classList.add("on"); }
  const W = el.clientWidth, w = tip.offsetWidth, th = tip.offsetHeight;
  let left = G.kind === "hbars" ? px - w / 2 : (px > W / 2 ? px - w - 14 : px + 14);
  tip.style.left = Math.max(0, Math.min(W - w, left)) + "px";
  tip.style.top = (G.kind === "hbars" ? (G.rowY[i] - th - 2 >= -6 ? G.rowY[i] - th - 2 : G.rowY[i] + G.rh + 2) : 0) + "px";
}
function gpoint(e) {
  const el = e.target && e.target.closest ? e.target.closest(".gchart") : null;
  if (!el || !el._g) { if (gOn) gtip(null); return; }
  const G = el._g, r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (G.kind === "line") { let b = 0; G.px.forEach((p, i) => { if (Math.abs(p - x) < Math.abs(G.px[b] - x)) b = i; }); gtip(el, b); }
  else if (G.kind === "bars") gtip(el, Math.floor((x - G.x0) / G.bw));
  else gtip(el, Math.floor((y - G.t) / G.rh));
}
document.addEventListener("pointerdown", gpoint);
document.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || (gOn && e.buttons)) gpoint(e); });
(() => { let w0 = 0, t = null; const re = () => { const w = document.documentElement.clientWidth; if (w === w0) return; w0 = w; clearTimeout(t); t = setTimeout(() => { if (tab === "insights") { gtip(null); paintCharts(); } }, 120); };
  if (window.ResizeObserver) new ResizeObserver(re).observe(document.documentElement); else window.addEventListener("resize", re); })();

/* ============ sheets ============ */
function sheetHead(kick, title, chips, fam) { return `<div class="sheet-head" style="${fam ? kv3(fam) : ""}"><div class="grab"></div><button class="x" data-act="close" aria-label="Close">${ic("x")}</button><div class="kick">${kick}</div><h2 id="sheetTitle">${title}</h2>${chips ? `<div class="row-m">${chips}</div>` : ""}</div>`; }
function learnLinks(list) { return `<div class="links">${list.map(([t, u]) => `<a class="lnk" href="${u}" target="_blank" rel="noopener">${ic("circle-play")}<span>${esc(t)}</span>${ic("external-link", "go")}</a>`).join("")}<a class="lnk book" href="https://www.familyhandyman.com" target="_blank" rel="noopener">${ic("book-open")}<span>Written guides — FamilyHandyman.com</span>${ic("external-link", "go")}</a></div>`; }
function prosBlock(key, label) { const pr = PROS[key]; if (!pr) return ""; return `<div class="blk"><h4>${ic("phone")}${label} (${esc(pr.type)})</h4><div class="card list">${proRows(key)}</div><p class="fine">${PRONOTE}</p></div>`; }
function repSheet(id) {
  const it = ITEMS.find(i => i.id === id); if (!it) return null; const c = catOf(it), fam = FAM[it.cat], done = state.done[id];
  const learn = (it.learn || []).filter(l => l[1]);
  const body = `${it.src ? `<div class="blk"><div class="callout" style="${kv3("slate")};display:flex;gap:10px;align-items:center">${ic("message-circle")}<span>Not in the inspection report — added ${esc(it.src.replace(/^From/, "from"))}.</span></div></div>` : ""}
    <div class="blk"><h4>${ic("map-pin")}Where</h4><p class="dim">${it.loc}</p></div>
    <div class="blk"><h4>${ic("search")}What's going on</h4><p>${it.what}</p></div>
    <div class="blk"><h4>${ic("lightbulb")}Why it matters</h4><div class="callout">${it.why}</div></div>
    <div class="blk"><h4>${ic("hammer")}DIY playbook</h4><ol class="steps">${it.steps.map(s => `<li>${s}</li>`).join("")}</ol></div>
    ${learn.length ? `<div class="blk"><h4>${ic("circle-play")}Learn it</h4>${learnLinks(learn)}</div>` : ""}
    ${it.pro && it.pro !== "—" ? `<div class="blk"><h4>${ic("hard-hat")}When to call a pro</h4><p class="dim">${it.pro}</p></div>` : ""}
    ${prosBlock(it.pros, "Lexington pros")}
    ${done ? `<p class="fine">Banked ${fmtDate(done)}.</p>` : ""}`;
  return { fam, head: sheetHead(`<span class="e">${c.icon}</span>${esc(c.name)} · ${esc(it.src || it.code)}`, it.title, (done ? `<span class="chip ok">${ic("circle-check-big", "sm")}Done</span>` : "") + chipsFor(it, { cost: true }), fam), body,
    foot: done ? `<button class="btn ghost" data-act="represtore" data-id="${id}">${ic("undo-2")}Restore to the list</button>` : `<button class="btn primary" data-act="repdone" data-id="${id}">${ic("check")}Done — bank it</button>` };
}
function upSheet(id) {
  const it = UPKEEP.find(i => i.id === id); if (!it) return null; const c = upCatOf(it), fam = FAM[it.cat], meta = UPMETA[it.id], last = state.up[id], st = upStatus(it), due = dueOf(it);
  const body = `<div class="blk"><h4>${ic("lightbulb")}What & why</h4><p>${it.what}</p></div>
    <div class="blk"><h4>${ic("hammer")}How</h4><ol class="steps">${it.steps.map(s => `<li>${s}</li>`).join("")}</ol></div>
    ${meta && meta.yt ? `<div class="blk"><h4>${ic("circle-play")}Learn it</h4>${learnLinks(meta.yt.map(([t, q]) => [t, YT(q)]))}</div>` : ""}
    ${meta ? prosBlock(meta.pros, "Rather not DIY? Lexington pros") : ""}
    <div class="blk"><h4>${ic("history")}Timer</h4><p class="dim">${last ? "Last done " + fmtDate(last) + ". " : "Never logged — the first check-off starts this timer. "}${isTodo(it) ? "It's due now." : "Next due " + fmtIn(due) + " (" + due.toLocaleDateString(undefined, { month: "long", year: "numeric" }) + ")."}</p>
    ${last ? `<button class="btn ghost sm" style="margin-top:10px" data-act="upundo" data-id="${id}">${ic("undo-2", "sm")}Undo the last check-off</button>` : ""}</div>`;
  const todo = dueThisMonthOrEarlier(it);
  return { fam, head: sheetHead(`<span class="e">${c.icon}</span>${esc(c.name)}`, esc(it.title), chipsFor(it, { status: st, season: true }), fam), body,
    foot: `${todo ? `<button class="btn ghost" data-act="upskip" data-id="${id}">${ic("skip-forward")}Not needed</button>` : ""}<button class="btn primary" data-act="updone" data-id="${id}">${ic("check")}${todo ? "Done — start the timer" : last ? "Did it again today" : "Already did it — start the timer"}</button>` };
}
function boxItemHTML(id, i, t) { return `<div class="bx-item"><span>${esc(t)}</span><button class="icbtn plain" data-act="delitem" data-id="${id}" data-i="${i}" aria-label="Remove ${esc(t)}">${ic("x", "sm")}</button></div>`; }
function boxCard(id, b) {
  return `<div class="bx" id="bx-${id}"><div class="bx-top"><input class="input" value="${esc(b.lbl)}" data-bxlbl="${id}" aria-label="Box label"><time>${b.ts ? fmtDate(b.ts) : ""}</time><button class="icbtn plain" data-act="delbox" data-id="${id}" aria-label="Delete this box">${ic("trash-2")}</button></div>
    <img data-bx="${id}" data-alt="Photo of ${esc(b.lbl)}" alt=""><div class="bx-items"><div id="items-${id}">${(b.items || []).length ? b.items.map((t, i) => boxItemHTML(id, i, t)).join("") : `<div class="none fine">Nothing listed yet.</div>`}</div>
    <div class="bx-add"><input class="input" id="ii-${id}" placeholder="What went in? e.g. microwave" autocomplete="off" data-additem="${id}"><button class="btn tonal sm" data-act="additem" data-id="${id}">Add</button></div>
    <p class="fine" id="cnt-${id}">${plural((b.items || []).length, "item")} logged</p></div></div>`;
}
function roomSheet(id) {
  const r = roomById(id); if (!r) return null; const zi = zoneIdx(id), fam = ZFAM[zi], s = roomStats(r), bs = boxesOf(id);
  const idx = r.items.map((it, i) => ({ it, i })), todo = idx.filter(x => !state.pk[id + ":" + x.i]), done = idx.filter(x => state.pk[id + ":" + x.i]).sort((a, b) => state.pk[id + ":" + b.i].localeCompare(state.pk[id + ":" + a.i]));
  const body = `<details class="fold"><summary>${ic("toolbox")}Supplies for this room${ic("chevron-down", "chev")}</summary><div class="fold-in info" style="${kv3(fam)}"><ul>${r.sup.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></details>
    <div class="sec-h"><h2>To pack</h2><span class="aside num">${s.d}/${s.t}</span></div>
    <div class="card list">${todo.length ? todo.map(x => `<div class="row" style="${kv3(fam)}"><button class="chk" data-act="pkdone" data-id="${id}:${x.i}" aria-label="Mark packed: ${esc(x.it[0])}"><i>${ic("check")}</i></button><div class="row-main" style="cursor:default"><span class="row-t">${esc(x.it[0])}</span>${x.it[1] ? `<span class="fine" style="display:block;margin-top:4px;font-size:14px;color:var(--ink-2)">${esc(x.it[1])}</span>` : ""}</div></div>`).join("") : `<div class="empty"><b>🎉 Every item in ${esc(r.n)} is packed.</b></div>`}</div>
    ${done.length ? `<details class="fold"><summary>${ic("circle-check-big")}Done in this room <span class="chip ok num">${done.length}</span>${ic("chevron-down", "chev")}</summary><div class="fold-in">${done.map(x => `<div class="row" style="${kv3(fam)}"><div class="row-main" style="cursor:default"><span class="row-t">${esc(x.it[0])}</span></div><button class="btn ghost sm" data-act="pkundo" data-id="${id}:${x.i}">Undo</button></div>`).join("")}</div></details>` : ""}
    <div class="sec-h"><h2>Boxes from this room</h2><span class="aside num">${bs.length} · ${Object.keys(state.boxes).length} in all</span></div>
    <div class="two"><button class="btn primary" data-act="camera" data-id="${id}">${ic("camera")}Take photo</button><label class="btn tonal" for="photoIn" data-room="${id}" style="cursor:pointer">${ic("image")}Choose photo</label></div>
    ${bs.length ? bs.map(([bid, b]) => boxCard(bid, b)).join("") : `<p class="note" style="margin-top:12px">No boxes yet — photograph a box before you seal it, then list what went in.</p>`}`;
  return { fam, head: sheetHead(`<span class="e">${PACK[zi].icon}</span>${esc(PACK[zi].z)}`, `${r.icon} ${esc(r.n)}`, `<span class="chip ${s.pct === 100 ? "ok" : ""}">${s.d}/${s.t} packed</span><span class="chip">${plural(bs.length, "box", "boxes")}</span>`, fam), body, foot: "" };
}
function syncStateHTML() { const L = syncLabel(); return `<div class="callout" style="${kv3(sync.err ? "red" : sync.on ? "green" : "slate")};display:flex;gap:10px;align-items:center">${ic(sync.err ? "triangle-alert" : sync.on ? "cloud" : "cloud-off")}<span>${esc(L.long)}</span></div>`; }
function syncSheet() {
  const body = `<div class="blk" id="syncState">${syncStateHTML()}</div>
    <p class="dim" style="margin:0 0 14px;color:var(--ink-2)">Both phones enter the <b>same two values</b>. Checkmarks, box lists, notes and photos then flow both ways — neither phone overwrites the other's progress.</p>
    <label class="field"><span>Firebase database address</span><input class="input" id="syncurl" placeholder="https://yourproject-default-rtdb.firebaseio.com" value="${esc(sync.url)}" autocomplete="off" spellcheck="false" inputmode="url"></label>
    <label class="field"><span>Shared room code</span><input class="input" id="synccode" placeholder="at least 12 characters" value="${esc(sync.code)}" autocomplete="off" spellcheck="false"></label>
    <div class="two" style="margin-bottom:10px"><button class="btn ghost" data-act="gencode">${ic("dices")}Make a code</button><button class="btn primary" data-act="syncsave">${sync.on ? "Save" : "Turn on sync"}</button></div>
    <div class="two"><button class="btn tonal" data-act="syncnow">${ic("refresh-cw")}Sync now</button><button class="btn tonal" data-act="synctest">${ic("stethoscope")}Test connection</button></div>
    ${sync.on ? `<button class="btn warn block" style="margin-top:10px" data-act="syncoff">${ic("cloud-off")}Turn off sync</button>` : ""}
    <details class="fold" style="margin-top:18px"><summary>${ic("info")}First-time setup (once, about 10 minutes)${ic("chevron-down", "chev")}</summary><div class="fold-in">
      <p class="tip-p"><b>1.</b> Go to console.firebase.google.com → Create a project (Analytics off).</p>
      <p class="tip-p"><b>2.</b> Build → Realtime Database → Create Database → <b>Locked mode</b>.</p>
      <p class="tip-p"><b>3.</b> Rules tab → replace everything with this, then Publish:</p>
      <pre class="rules">{
  "rules": {
    "$room": {
      ".read": "$room.length >= 12",
      ".write": "$room.length >= 12"
    }
  }
}</pre>
      <p class="tip-p"><b>4.</b> Data tab → copy the address at the top (it ends in firebaseio.com).</p>
      <p class="tip-p"><b>5.</b> First phone: paste it, tap <b>Make a code</b>, then <b>Turn on sync</b>. Second phone: the same address and the same code.</p>
      <p class="fine">Photos sync too — each phone pulls the ones it doesn't have. Everything lives under the room code, so keep it unguessable.</p></div></details>`;
  return { fam: "teal", head: sheetHead(`${ic("cloud", "sm")}Sync`, "Sync with another phone", "", "teal"), body, foot: "" };
}
/* search across everything */
function searchSheet() {
  const body = `<div class="search" style="margin-bottom:14px">${ic("search")}<input class="input" id="gq" type="search" placeholder="Repairs, upkeep, boxes, pros, house facts…" autocomplete="off" value="${esc(view.gq || "")}" aria-label="Search everything"></div><div id="gres">${searchResults()}</div>`;
  return { fam: "gold", head: sheetHead(`${ic("search", "sm")}Search`, "Find anything", "", "gold"), body, foot: "" };
}
function searchResults() {
  const q = (view.gq || "").trim().toLowerCase();
  if (q.length < 2) return `<p class="note">Type at least two letters. It looks through all ${ITEMS.length} repairs, ${UPKEEP.length} upkeep jobs, your box lists, the pros and the house facts.</p>`;
  const has = s => plain(s).toLowerCase().includes(q), out = [];
  const grp = (t, rows) => { if (rows.length) out.push(`<div class="sec-h"><h2>${t}</h2><span class="aside num">${rows.length}</span></div><div class="card list">${rows.slice(0, 12).join("")}</div>`); };
  grp("Repairs", ITEMS.filter(i => has(i.title) || has(i.what) || has(i.loc) || has(catOf(i).name)).map(i => `<button class="hit" data-act="openrep" data-id="${i.id}" style="${kv3(FAM[i.cat])}"><span class="e">${catOf(i).icon}</span><span class="w"><b>${plain(i.title)}</b><span>${esc(catOf(i).name)}${state.done[i.id] ? " · done" : ""}</span></span></button>`));
  grp("Upkeep", UPKEEP.filter(i => has(i.title) || has(i.what)).map(i => `<button class="hit" data-act="openup" data-id="${i.id}" style="${kv3(FAM[i.cat])}"><span class="e">${upCatOf(i).icon}</span><span class="w"><b>${esc(i.title)}</b><span>${CADNAME[i.cat]} · ${upStatus(i).t}</span></span></button>`));
  grp("In the boxes", boxIndex().filter(x => has(x.n) || has(x.b.lbl)).map(x => `<button class="hit" data-act="openbox" data-id="${x.id}" style="${kv3(ZFAM[zoneIdx(x.b.r)])}"><span class="e">${x.r ? x.r.icon : "📦"}</span><span class="w"><b>${esc(x.n)}</b><span>${esc(x.b.lbl)}</span></span></button>`));
  const pros = []; Object.entries(PROS).forEach(([k, p]) => p.list.forEach(([n, note]) => { if (has(n) || has(note) || has(p.type)) pros.push(`<div class="pro"><div class="who"><b>${esc(n)}</b><span>${esc(cap(p.type))} · ${esc(note)}</span></div>${phoneOf(note) ? `<a class="icbtn call" href="tel:${phoneOf(note)}" aria-label="Call ${esc(n)}">${ic("phone")}</a>` : ""}</div>`); }));
  grp("Pros", pros);
  const facts = []; D.cheat.concat(D.binder).forEach(c => c.li.forEach(l => { if (has(l)) facts.push(`<button class="hit" data-go="house" data-seg="info"><span class="e">${c.t.split(" ")[0]}</span><span class="w"><b>${plain(l)}</b><span>${esc(c.t.replace(/^\S+\s+/, ""))}</span></span></button>`); }));
  grp("House facts", facts);
  return out.length ? out.join("") : `<div class="card"><div class="empty"><b>Nothing found for “${esc(view.gq)}”.</b>Try a different word.</div></div>`;
}
function buildSheet() {
  if (!sheet) return null;
  if (sheet.kind === "rep") return repSheet(sheet.id);
  if (sheet.kind === "up") return upSheet(sheet.id);
  if (sheet.kind === "room") return roomSheet(sheet.id);
  if (sheet.kind === "sync") return syncSheet();
  if (sheet.kind === "search") return searchSheet();
  return null;
}
function renderSheet(keep) {
  const root = $("#sheetRoot"), S = buildSheet();
  if (!S) { if (!root.hidden) closeSheet(); return; }
  const sc = $("#sheetScroll"), y = keep && sc ? sc.scrollTop : 0;
  $("#sheetHead").innerHTML = S.head; $("#sheetScroll").innerHTML = S.body;
  const f = $("#sheetFoot"); f.innerHTML = S.foot || ""; f.hidden = !S.foot;
  root.hidden = false; document.body.style.overflow = "hidden";
  if (keep) $("#sheetScroll").scrollTop = y; else $("#sheetScroll").scrollTop = 0;
  if (sheet.kind === "room") hydratePhotos();
}
function openSheet(kind, id, extra) {
  const was = !!sheet; sheet = { kind, id };
  const root = $("#sheetRoot"); root.querySelector(".sheet").classList.remove("closing"); root.querySelector(".scrim").classList.remove("closing");
  renderSheet(false);
  if (!was) { try { history.pushState({ sheet: true }, "", location.hash || "#" + tab); } catch (e) { } }
  lastFocus = document.activeElement;
  tellDeep();
  setTimeout(() => { if (kind === "search") { const g = $("#gq"); if (g) g.focus(); } else { const x = $("#sheetRoot .sheet"); if (x) x.focus({ preventScroll: true }); } if (extra) extra(); }, 60);
}
let lastFocus = null, closing = false;
function closeSheet() { if (!sheet) return; if (history.state && history.state.sheet) { history.back(); return; } finishClose(); }
function finishClose() {
  if (!sheet || closing) return; closing = true;
  const root = $("#sheetRoot"), sh = root.querySelector(".sheet"), sc = root.querySelector(".scrim");
  sh.classList.add("closing"); sc.classList.add("closing");
  setTimeout(() => { root.hidden = true; sh.classList.remove("closing"); sc.classList.remove("closing"); sheet = null; closing = false; document.body.style.overflow = ""; tellDeep(); if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { } if (reloadWhenFree) location.reload(); }, 190);
}
window.addEventListener("popstate", () => { if (sheet) finishClose(); });

/* ============ render ============ */
function renderNav() {
  const P = monthPlan();
  $("#navbar").innerHTML = `<div class="navbar-in">${TABS.map(t => { const [label, icon] = TABINFO[t];
    const badge = t === "upkeep" && P.rows ? `<span class="badge${P.behind.length ? "" : " due"}" aria-hidden="true">${P.rows}</span>` : "";
    return `<button class="nb" data-tab="${t}" ${t === tab ? 'aria-current="page"' : ""} aria-label="${label}${t === "upkeep" && P.rows ? ", " + P.rows + " due" : ""}"><span class="pill">${ic(icon)}</span>${label}${badge}</button>`; }).join("")}</div>`;
}
let pendingRender = false;
function render(opt = {}) {
  tellWidget();
  const fa = document.activeElement;
  if (opt.fromSync && fa && fa.closest && fa.closest("#view") && /^(INPUT|TEXTAREA)$/.test(fa.tagName) && fa.id !== "boxq") { renderNav(); paintSync(); tellDeep(); pendingRender = true; return; }
  pendingRender = false;
  const y = window.scrollY;
  renderNav(); paintSync();
  const fn = { today: viewToday, upkeep: viewUpkeep, repairs: viewRepairs, insights: viewInsights, house: viewHouse }[tab];
  const onBoxes = tab === "house" && view.houseSeg === "boxes";
  const active = document.activeElement, keepBox = onBoxes && active && active.id === "boxq", caret = keepBox ? active.selectionStart : 0;
  gOn = null;
  const v = $("#view"); v.innerHTML = fn(); v.dataset.view = tab;
  if (tab === "insights") paintCharts();
  if (keepBox) { const b = $("#boxq"); b.focus(); try { b.setSelectionRange(caret, caret); } catch (e) { } }
  if (opt.keepScroll !== false) window.scrollTo(0, opt.top ? 0 : y);
  if (tab === "house" && view.houseSeg === "settings") paintStorage();
  if (onBoxes) hydratePhotos();
  tellDeep();
  if (sheet && !opt.noSheet) { const ae = document.activeElement, typing = ae && $("#sheetRoot").contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName); if (!typing || opt.forceSheet) renderSheet(true); }
}
async function paintStorage() { const el = $("#storeline"); if (!el) return; const s = await storageInfo(); if (!s) { el.textContent = "Not reported by this browser"; return; } const room = Math.max(0, Math.floor((s.quota - s.used) / (110 * 1024))); el.textContent = fmtMB(s.used) + " used of " + fmtMB(s.quota) + " — room for about " + (room > 999 ? "1000+" : room) + " more box photos"; }
function go(t, opt = {}) {
  if (!TABS.includes(t)) t = "today"; tab = t; ui.tab = t; saveUi();
  try { history.replaceState(history.state, "", "#" + t); } catch (e) { }
  render({ top: true }); window.scrollTo(0, 0);
}
/* links into the app: #repairs/p2 and #upkeep/um1 open that item (the Home screen widget uses these); #boxes is a House section now */
function parseHash(h) {
  let s = String(h || "").replace(/^#/, ""); try { s = decodeURIComponent(s); } catch (e) { }
  const [t, id] = s.split("/");
  if (t === "boxes") return { tab: "house", seg: "boxes" };
  return TABS.includes(t) ? { tab: t, id: id || null } : null;
}
function routeTo(h) {
  const r = parseHash(h); if (!r) return false;
  if (r.seg) view.houseSeg = r.seg;
  const kind = r.tab === "repairs" && ITEMS.some(i => i.id === r.id) ? "rep" : r.tab === "upkeep" && UPKEEP.some(i => i.id === r.id) ? "up" : null;
  if (sheet) { $("#sheetRoot").hidden = true; sheet = null; closing = false; document.body.style.overflow = ""; }
  go(r.tab);
  if (kind) openSheet(kind, r.id);
  return true;
}
window.addEventListener("hashchange", () => { if (/\/web$/.test(location.hash)) dropApp(); routeTo(location.hash); });
/* A tap on the Home screen widget (#repairs/p2, #upkeep/um1) that lands in an Android browser goes on to the Repair HQ app, once this page works.
   If the app isn't installed, the browser comes back with "/web" on the end, and this page shows that item. Read before the first route changes the address. */
const APPLINK = (() => { const m = /^#(repairs|upkeep)\/([a-z0-9]{1,12})$/.exec(location.hash), ua = navigator.userAgent;
  if (!m || location.hostname !== "misjif.github.io" || !/Android/i.test(ua) || /\bwv\b/.test(ua) || window.RHQAndroid) return null;
  return "intent://" + location.host + location.pathname + location.hash + "#Intent;scheme=https;package=app.blackmoor.repairhq;S.browser_fallback_url=" + encodeURIComponent(location.origin + location.pathname + location.hash + "/web") + ";end"; })();
/* where the browser wants a tap before it opens another app, this bar is that tap */
function offerApp() {
  if (!APPLINK || $("#openApp")) return;
  const b = document.createElement("div"); b.id = "openApp"; b.className = "openapp";
  b.innerHTML = `<a href="${esc(APPLINK)}">${ic("smartphone")}<span>Open in the Repair HQ app</span></a><button data-act="closeapp" aria-label="Stay in the browser">${ic("x")}</button>`;
  document.body.appendChild(b); document.body.classList.add("openapp-on");   /* an open sheet starts under the bar */
}
function dropApp() { const b = $("#openApp"); if (b) b.remove(); document.body.classList.remove("openapp-on"); }
window.rhqOpen = h => { routeTo(h); tellDeep(); };

/* ============ feedback ============ */
let toastT;
function toast(t, undo) {
  const el = $("#toast"); el.innerHTML = `<span>${esc(t)}</span>` + (undo ? `<button class="tbtn" type="button">Undo</button>` : "");
  if (undo) el.querySelector(".tbtn").onclick = () => { clearTimeout(toastT); el.classList.remove("show"); undo(); };
  el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), undo ? 6000 : 2600);
}
function confetti(e) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const x = e.clientX || innerWidth / 2, y = e.clientY || 200, colors = ["#E2B45E", "#1A5C55", "#4CC7BB", "#D2453B", "#2479C9", "#8456D6", "#3E9650"];
  for (let i = 0; i < 22; i++) {
    const p = document.createElement("div"); p.className = "cf"; p.style.background = colors[i % colors.length]; p.style.left = x + "px"; p.style.top = y + "px"; document.body.appendChild(p);
    const a = Math.random() * Math.PI * 2, v = 5 + Math.random() * 7, vx = Math.cos(a) * v; let px = x, py = y, vy = Math.sin(a) * v - 5, t = 0;
    const iv = setInterval(() => { t++; px += vx; vy += .5; py += vy; p.style.left = px + "px"; p.style.top = py + "px"; p.style.opacity = 1 - t / 38; p.style.transform = `rotate(${t * 18}deg)`; if (t > 38) { p.remove(); clearInterval(iv); } }, 16);
  }
}

/* ============ theme ============ */
const mq = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() { const dark = ui.theme === "dark" || (ui.theme === "auto" && mq.matches); document.documentElement.dataset.theme = dark ? "dark" : "light"; if (APP) try { APP.bars(dark); } catch (e) { } }
mq.addEventListener ? mq.addEventListener("change", applyTheme) : mq.addListener(applyTheme);

/* ============ backup ============ */
async function exportBackup() {
  toast("Preparing backup…");
  const photos = {}; for (const id of Object.keys(state.boxes)) { const v = photoCache[id] || await photoGet(id); if (v) photos[id] = v; }
  const data = { app: "blackmoor-repair-hq", v: 3, exported: new Date().toISOString(), state: { ...localShare(), seen: state.seen, install: state.install }, photos };
  const name = "repair-hq-backup-" + new Date().toISOString().slice(0, 10) + ".json", text = JSON.stringify(data);
  backupPhotos = Object.keys(photos).length;
  if (APP) { APP.saveFile(name, text); return; }   /* Android asks where to keep it, then calls rhqSaved */
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  rhqSaved(true);
}
let backupPhotos = 0;
window.rhqSaved = ok => toast(ok ? "💾 Backup saved — " + plural(backupPhotos, "photo") + " inside" : "Backup not saved");
async function importBackup(file) {
  let data; try { data = JSON.parse(await file.text()); } catch (e) { toast("That file isn't a backup from this app"); return; }
  const inc = data && data.state; if (!inc || typeof inc !== "object") { toast("That file isn't a backup from this app"); return; }
  const merged = mergeState(localShare(), inc);
  Object.assign(state, { done: merged.done, up: merged.up, pk: merged.pk, boxes: merged.boxes, bn: merged.bn, bnMod: merged.bnMod, tomb: merged.tomb }); learnRooms();
  if (inc.install && (!state.install || inc.install < state.install)) state.install = inc.install;
  let n = 0; for (const [id, v] of Object.entries(data.photos || {})) { if (typeof v === "string" && v.startsWith("data:image/") && state.boxes[id] && !(await photoGet(id))) { if (await photoPut(id, v)) { photoCache[id] = v; n++; if (sync.on) pushPhoto(id, v); } } }
  await save(); render(); toast("✓ Backup merged in" + (n ? " · " + plural(n, "photo") + " added" : ""));
}

/* ============ events ============ */
let photoRoom = null;
document.addEventListener("click", e => {
  const t = e.target;
  const pl = t.closest("label[for=photoIn]"); if (pl) { photoRoom = pl.dataset.room; return; }
  const nb = t.closest("[data-tab]"); if (nb) { if (sheet) finishClose(); go(nb.dataset.tab); return; }
  const g = t.closest("[data-go]"); if (g) { if (g.dataset.seg) { if (g.dataset.go === "house") view.houseSeg = g.dataset.seg; if (g.dataset.go === "upkeep") view.upSeg = g.dataset.seg; } if (sheet) { history.state && history.state.sheet ? history.back() : finishClose(); setTimeout(() => go(g.dataset.go), 220); } else go(g.dataset.go); return; }
  const sg = t.closest("[data-seg]"); if (sg && !sg.dataset.go) { if (tab === "upkeep") view.upSeg = sg.dataset.seg; else view.houseSeg = sg.dataset.seg; render(); return; }
  const uf = t.closest("[data-uf]"); if (uf) { view.upF = uf.dataset.uf; render(); return; }
  const rf = t.closest("[data-rf]"); if (rf) { view.repF = rf.dataset.rf; render(); return; }
  const ct = t.closest("[data-cat]"); if (ct) { const c = ct.dataset.cat || null; view.repCat = view.repCat === c ? null : c; render(); return; }
  const th = t.closest("[data-theme-set]"); if (th) { ui.theme = th.dataset.themeSet; saveUi(); applyTheme(); render(); return; }
  const a = t.closest("[data-act]"); if (!a) return;
  const id = a.dataset.id, act = a.dataset.act;
  switch (act) {
    case "close": closeSheet(); break;
    case "openrep": openSheet("rep", id); break;
    case "openup": openSheet("up", id); break;
    case "openroom": openSheet("room", id); break;
    case "openbox": { const b = state.boxes[id]; if (b) openSheet("room", b.r, () => { const el = document.getElementById("bx-" + id); if (el) { el.scrollIntoView({ block: "center" }); el.style.outline = "3px solid var(--brass)"; setTimeout(() => el.style.outline = "", 2200); } }); break; }
    case "opensync": openSheet("sync"); break;
    case "search": openSheet("search"); break;
    case "repdone": e.stopPropagation(); complete(id, e); break;
    case "represtore": restore(id); break;
    case "updone": completeUp(id, e); break;
    case "upskip": skipUp(id); break;
    case "upundo": undoUp(id); break;
    case "pkdone": packDone(id, e); break;
    case "pkundo": packUndo(id); break;
    case "camera": openCamera(id); break;
    case "camclose": closeCamera(); break;
    case "camshot": shootCamera(); break;
    case "camflip": flipCamera(); break;
    case "additem": addItemToBox(id); break;
    case "delitem": { const b = state.boxes[id]; if (b) { b.items.splice(+a.dataset.i, 1); b.mod = new Date().toISOString(); save(); render({ forceSheet: true }); } break; }
    case "delbox": if (a.classList.contains("del-armed")) delBox(id); else { document.querySelectorAll(".del-armed").forEach(x => { x.classList.remove("del-armed"); x.innerHTML = ic("trash-2"); }); a.classList.add("del-armed"); a.textContent = "Delete?"; setTimeout(() => { if (a.classList.contains("del-armed")) { a.classList.remove("del-armed"); a.innerHTML = ic("trash-2"); } }, 4000); } break;
    case "gencode": { const A = "abcdefghijkmnpqrstuvwxyz23456789"; let c = "bm-"; try { const r = new Uint8Array(14); crypto.getRandomValues(r); for (let i = 0; i < r.length; i++) c += A[r[i] % A.length]; } catch (err) { for (let i = 0; i < 14; i++) c += A[Math.floor(Math.random() * A.length)]; } const f = $("#synccode"); if (f) f.value = c; break; }
    case "syncsave": { const u = $("#syncurl"), c = $("#synccode"), chk = normalizeDbUrl(u ? u.value : "");
      if (chk.err) { sync.err = chk.err; paintSync(); toast("Check the database address"); break; }
      const code = c ? c.value.trim() : ""; if (!code) { toast("A room code is needed too"); break; }
      if (code.length < 12) { sync.err = "Room code must be at least 12 characters — tap Make a code."; paintSync(); break; }
      sync.url = chk.url; sync.code = code; sync.on = true; sync.err = ""; saveSyncCfg(); startSyncLoop(); toast("☁️ Sync on — pulling the shared list"); renderSheet(true); break; }
    case "syncnow": syncNow(); toast("⟳ Syncing…"); break;
    case "synctest": { const u = $("#syncurl"), c = $("#synccode"); if (!sync.on && u && c) { const chk = normalizeDbUrl(u.value); if (!chk.err) { sync.url = chk.url; sync.code = c.value.trim(); } } testConnection(); break; }
    case "syncoff": sync.on = false; clearInterval(syncTimer); stopStream(); saveSyncCfg(); paintSync(); renderSheet(true); toast("Sync off — this phone only"); break;
    case "export": exportBackup(); break;
    case "closeapp": dropApp(); break;
    case "copyjobs": { const p = PROS[id], jobs = ITEMS.filter(i => i.pros === id && !state.done[i.id]); if (!p || !jobs.length) break;
      const txt = `Hi — I'd like a quote for ${jobs.length === 1 ? "this job" : "these " + jobs.length + " jobs"} at my house in ${D.street}:\n` + jobs.map((j, n) => `${n + 1}. ${plain(j.title)} — ${plain(j.loc)}`).join("\n");
      copyText(txt).then(ok => toast(ok ? "📋 Copied " + plural(jobs.length, "repair") + " — paste it into a text or email" : "This phone wouldn't copy — try again")); break; }
  }
});
async function copyText(t) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); return true; } } catch (e) { }
  try { const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:-1000px;opacity:0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e) { return false; }
}
let bnT, bxT;
document.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "bn") { state.bn = t.value; state.bnMod = new Date().toISOString(); clearTimeout(bnT); bnT = setTimeout(save, 800); return; }
  if (t.dataset && t.dataset.bxlbl) { const b = state.boxes[t.dataset.bxlbl]; if (b) { b.lbl = t.value; b.mod = new Date().toISOString(); clearTimeout(bxT); bxT = setTimeout(save, 700); } return; }
  if (t.id === "boxq") { view.boxQ = t.value; $("#boxResults").innerHTML = boxResults(); return; }
  if (t.id === "gq") { view.gq = t.value; $("#gres").innerHTML = searchResults(); return; }
});
document.addEventListener("focusout", e => { if (pendingRender && e.target.closest && e.target.closest("#view")) setTimeout(() => { if (pendingRender) render({ keepScroll: true }); }, 0); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if ($("#camov")) { closeCamera(); return; } if (sheet) { closeSheet(); return; } }
  const t = e.target; if (t && t.dataset && t.dataset.additem && e.key === "Enter") { e.preventDefault(); addItemToBox(t.dataset.additem); }
});
document.addEventListener("change", e => {
  const t = e.target; if (!t || !t.dataset) return;
  /* the two file fields sit outside the screens, so a redraw while a picker is open (the app coming back, a sync) can't lose the file */
  if (t.id === "photoIn") { const f = t.files && t.files[0], room = photoRoom || (sheet && sheet.kind === "room" ? sheet.id : null); t.value = ""; if (f && room) addBoxPhoto(f, room); return; }
  if (t.id === "importIn") { const f = t.files && t.files[0]; t.value = ""; if (f) importBackup(f); }
});
document.addEventListener("paste", e => {
  if (!sheet || sheet.kind !== "room") return; const items = e.clipboardData && e.clipboardData.items; if (!items) return;
  for (const it of items) if (it.type && /^image\//.test(it.type)) { const f = it.getAsFile(); if (f) { e.preventDefault(); addBoxPhoto(f, sheet.id); return; } }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { stopStream(); if (reloadWhenFree) location.reload(); return; }
  if (sync.on) { startStream(); syncNow(); }
  render({ noSheet: true });            /* a new day or month may have started */
  if (swReg) swReg.update().catch(() => { });
});
/* another tab of this site (the old app, say) changed the same saved data */
window.addEventListener("storage", e => { if (e.key === KEY && e.newValue) { try { state = JSON.parse(e.newValue); fixState(); render({ noSheet: false }); } catch (err) { } } });
/* a swipe down on the sheet's top closes it */
(() => { let y0 = null; document.addEventListener("touchstart", e => { const h = e.target.closest && e.target.closest(".sheet-head"); y0 = h ? e.touches[0].clientY : null; }, { passive: true });
  document.addEventListener("touchend", e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 70) closeSheet(); y0 = null; }, { passive: true }); })();

/* ============ updates ============ */
let swReg = null, reloadWhenFree = false;
if (!APP && "serviceWorker" in navigator && window.isSecureContext) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then(r => { swReg = r; }).catch(() => { });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!had) return; if (sheet || $("#camov")) reloadWhenFree = true; else location.reload(); });
}

/* ============ Android ============ */
/* deep = Back has something to do inside the app: close the camera or a sheet, or go back to Today */
function tellDeep() { if (APP) try { APP.deep(!!sheet || !!$("#camov") || tab !== "today"); } catch (e) { } }
/* THE HOME SCREEN WIDGET (Android app only). The widget's own ticks come in here, by the same rules as a tap in the app,
   and the widget hears what is done after each change, so both always show the same. Whichever came later wins. */
let widgetSaid = "", widgetTook = 0;
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
function widgetTicks() {
  if (!APP || !APP.widgetTicks) return false;
  let got = null; try { got = JSON.parse(APP.widgetTicks() || "null"); } catch (e) { }
  if (!got || !Array.isArray(got.ticks)) return false;
  let changed = false;
  for (const t of got.ticks) {
    const id = String(t && t.id || ""), when = Date.parse(t && t.at), at = new Date(isNaN(when) ? Date.now() : Math.min(when, Date.now())).toISOString();
    if (t.k === "f" && ITEMS.some(i => i.id === id)) {
      if (t.on && !state.done[id] && !(state.tomb["done:" + id] > at)) { state.done[id] = at; changed = true; }
      else if (!t.on && state.done[id] && state.done[id] < at) { delete state.done[id]; state.tomb["done:" + id] = at; changed = true; }
    } else if (t.k === "u" && UPKEEP.some(i => i.id === id)) {
      if (t.on && !(state.up[id] >= at) && !(state.tomb["up:" + id] > at)) { state.up[id] = at; delete state.seen[id]; changed = true; }
      else if (!t.on && state.up[id] && state.up[id] < at && sameDay(state.up[id], at)) { delete state.up[id]; state.tomb["up:" + id] = at; changed = true; }
    }
  }
  widgetTook = Math.max(widgetTook, +got.seq || 0);
  return changed;
}
function tellWidget() {
  if (!APP || !APP.widgetState) return;
  const said = JSON.stringify({ done: state.done || {}, up: state.up || {}, took: widgetTook });
  if (said === widgetSaid) return;
  widgetSaid = said; try { APP.widgetState(said); } catch (e) { }
}
window.rhqWidgetSync = async () => { if (widgetTicks()) { await save(); render({ keepScroll: true }); } else tellWidget(); };
window.rhqBack = () => { if ($("#camov")) closeCamera(); else if (sheet) closeSheet(); else if (tab !== "today") go("today"); tellDeep(); };
/* the bars at the top and foot of the screen, in dp, and 1 while the keyboard is open */
window.onroom = s => { const [t, b, typing] = String(s).split(",").map(Number), r = document.documentElement;
  r.style.setProperty("--safe-t", (t || 0) + "px"); r.style.setProperty("--safe-b", (b || 0) + "px"); r.classList.toggle("typing", typing === 1); };
if (APP) try { onroom(APP.room()); } catch (e) { }

/* ============ start ============ */
(async function boot() {
  loadUi(); applyTheme();
  const raw = await kv.get(KEY); if (raw) { try { state = JSON.parse(raw); } catch (e) { } }
  fixState();
  await loadSync(); migratePhotos();
  if (widgetTicks()) await save();   /* ticks made on the Home screen widget while the app was closed */
  try { history.replaceState({}, "", location.hash || "#today"); } catch (e) { }
  if (!routeTo(location.hash)) go("today");
  if (APPLINK) { offerApp(); setTimeout(() => { try { location.replace(APPLINK); } catch (e) { } }, 50); }
  if (APP) try { APP.ready(); } catch (e) { }
  startSyncLoop();
  setInterval(() => { if (!document.hidden && !sheet) render({ noSheet: true }); }, 10 * 60000);
})();
