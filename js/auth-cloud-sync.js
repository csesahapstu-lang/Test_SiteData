/* ======================================================================
   Account + Cloud Sync (Firebase)
   - ইমেইল + পাসওয়ার্ড রেজিস্ট্রেশন, Gmail-এ যাওয়া ভেরিফিকেশন লিংকে ক্লিক করে নিশ্চিত করা
   - অ্যাপের সব localStorage ডেটা (itqa_*) Firestore-এ সিঙ্ক হয়
   - লোকাল ডেটা মুছে গেলে লগইন করলেই অনলাইন থেকে ফিরে আসে
   ====================================================================== */
(function () {
  'use strict';
  var CFG = window.ITQA_FIREBASE || {};
  var gate = document.getElementById('authGate');
  if (!CFG.apiKey) { if (gate) gate.remove(); return; }   // কনফিগ না থাকলে অ্যাপ আগের মতোই চলবে

  /* ---------------- localStorage wrapper ---------------- */
  var LS = window.localStorage, SP = Storage.prototype;
  var rawSet = SP.setItem, rawRem = SP.removeItem, rawGet = SP.getItem;
  var META_KEY = 'itqa_sync_meta', LAST_KEY = 'itqa_auth_last', DEV_KEY = 'itqa_sync_dev';
  // এই কী-গুলো সিঙ্ক হয় না: অ্যাডমিনের বড় কনটেন্ট ডিবি, ক্যাশ ও সিঙ্ক নিজের মেটা
  var DENY = { itqa_adm_lock: 1, itqa_adm: 1, itqa_db: 1, itqa_db_backup: 1, itqa_sync_meta: 1, itqa_auth_last: 1, itqa_sync_dev: 1, itqa_daily: 1, turingFlashcards_cache_v1: 1 };
  function syncable(k) { return typeof k === 'string' && !DENY[k] && (k.indexOf('itqa') === 0 || k === 'turing\u0046\u006c\u0061\u0073\u0068\u0063\u0061\u0072\u0064\u0073_v1'); }
  function lget(k) { try { return rawGet.call(LS, k); } catch (e) { return null; } }
  function lset(k, v) { rawSet.call(LS, k, v); }
  function lrem(k) { rawRem.call(LS, k); }

  function readMeta() {
    try {
      var m = JSON.parse(lget(META_KEY) || 'null');
      if (m && typeof m === 'object') { m.mod = m.mod || {}; m.dirty = m.dirty || {}; m.del = m.del || {}; return m; }
    } catch (e) {}
    return { uid: null, mod: {}, dirty: {}, del: {} };
  }
  var META = readMeta();
  function saveMeta() { try { lset(META_KEY, JSON.stringify(META)); } catch (e) {} }

  var DEV = lget(DEV_KEY);
  if (!DEV) { DEV = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); try { lset(DEV_KEY, DEV); } catch (e) {} }

  var st = { armed: false, uid: null, email: '', status: 'idle', offline: false };
  var lastPushed = {};   // key -> শেষ পাঠানো মান
  var remoteN = (META.rn && typeof META.rn === 'object') ? META.rn : {};   // key -> রিমোটে কয়টি chunk আছে (pull বাদ গেলেও মনে থাকে)
  var lastRemote = {};   // key -> { v, t } (শেষ pull-এর ক্লাউড অবস্থা)
  var DAYMS = 864e5;
  var mig = { cands: [], busy: false, serving: false, recv: null, unsub: null };
  function RT() { return window.ITQA_RETAIN; }
  /* ক্লাউডে যাবে কেবল ৭ দিনের (নেক্সট রিড ৩০ দিনের) মধ্যের অংশ; পুরনো অংশ শুধু লোকালে থাকে */
  function cview(k, v) { try { var r = RT(); if (r && r.cloudView) return r.cloudView(k, v, META.mod[k]); } catch (e) {} return v; }
  function mback(k, l, rv) { try { var r = RT(); if (r && r.mergeBack) return r.mergeBack(k, l, rv); } catch (e) {} return rv; }

  SP.setItem = function (k, v) {
    var old = null, live = this === LS && st.armed && syncable(k);
    if (live) { try { old = rawGet.call(this, k); } catch (e) {} }
    rawSet.call(this, k, v);
    if (live) {
      META.mod[k] = Date.now(); META.dirty[k] = 1; delete META.del[k]; saveMeta();
      schedule(old !== null && String(v).length < old.length);   // ডেটা কমলে (ক্লিয়ার/মোছা) প্রায় সাথে সাথেই সার্ভারে যায়
    }
  };
  SP.removeItem = function (k) {
    rawRem.call(this, k);
    if (this === LS && st.armed && syncable(k)) {
      META.del[k] = Date.now(); META.dirty[k] = 1; saveMeta(); schedule(true);
    }
  };

  function wipeLocal() {
    var ks = [], i, k;
    for (i = 0; i < LS.length; i++) { k = LS.key(i); if (syncable(k)) ks.push(k); }
    ks.forEach(function (x) { lrem(x); });
  }
  function localKeys() {
    var ks = [], i, k;
    for (i = 0; i < LS.length; i++) { k = LS.key(i); if (syncable(k)) ks.push(k); }
    return ks;
  }

  /* ---------------- helpers ---------------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function mergeJSON(local, remote) {            // প্রথমবার লগইনে লোকাল + রিমোট ডেটা মেশানো (রিমোট অগ্রাধিকার)
    if (isObj(local) && isObj(remote)) {
      var o = {}, k;
      for (k in local) o[k] = local[k];
      for (k in remote) o[k] = (k in local) ? mergeJSON(local[k], remote[k]) : remote[k];
      return o;
    }
    return remote;
  }
  function encKey(k) { return k.replace(/[^A-Za-z0-9_\-]/g, '_'); }
  var CHUNK = 250000;
  function splitChunks(v) {
    var out = [], i = 0, e;
    if (!v.length) return [''];
    while (i < v.length) {
      e = Math.min(v.length, i + CHUNK);
      if (e < v.length) { var c = v.charCodeAt(e - 1); if (c >= 0xD800 && c <= 0xDBFF) e--; }   // surrogate pair ভাঙা যাবে না
      out.push(v.slice(i, e)); i = e;
    }
    return out;
  }
  function canReload() { try { var n = +(sessionStorage.getItem('itqa_rl') || 0); if (n >= 2) return false; sessionStorage.setItem('itqa_rl', String(n + 1)); } catch (e) {} return true; }
  function clearReloadGuard() { try { sessionStorage.removeItem('itqa_rl'); } catch (e) {} }

  /* ---------------- Firebase handles (লোড হলে ভরে) ---------------- */
  var M = null, auth = null, fdb = null;
  function col() { return M.fs.collection(fdb, 'users', st.uid, 'data'); }
  /* ---- read বাঁচানো: পুরো collection-এ real-time listener নয়, একটা ছোট meta doc ----
     data বদলালে meta-র t বদলায়; অন্য ডিভাইস শুধু এই ১টা doc শোনে (১ read),
     আর login-এ meta না বদলালে পুরো collection pull-ই হয় না। */
  function syncMetaRef() { return M.fs.doc(fdb, 'users', st.uid, 'meta', 'sync'); }
  var bumpTmr = null, bumpDev = null, pendingMetaKeys = {};
  /* meta doc-এ প্রতিটি key-র {t,n,del} তালিকা (manifest) থাকে, যাতে অন্য
     ডিভাইস শুধু বদলানো key-টুকুই টানে, পুরো collection নয়। */
  function bumpSyncMeta(dev, key, entry) {
    bumpDev = dev || DEV;
    if (key && entry) pendingMetaKeys[key] = entry;
    clearTimeout(bumpTmr);
    bumpTmr = setTimeout(function () {
      if (!M || !st.uid || st.offline) return;
      var t = Date.now(); META.metaT = t; saveMeta();
      var payload = { t: t, dev: bumpDev };
      if (Object.keys(pendingMetaKeys).length) { payload.keys = pendingMetaKeys; pendingMetaKeys = {}; }
      M.fs.setDoc(syncMetaRef(), payload, { merge: true }).catch(function () {});
    }, 1500);
  }
  /* অ্যাক্টিভিটি লগ + ইউজার প্রোফাইল (অ্যাডমিন প্যানেলের জন্য) */
  function logEv(ev, d) {
    try {
      if (!M || !st.uid || st.offline) return Promise.resolve();
      return M.fs.addDoc(M.fs.collection(fdb, 'users', st.uid, 'logs'), { t: Date.now(), ev: ev, d: String(d == null ? '' : d).slice(0, 200), dev: DEV }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }
  var lastTouch = 0;
  function touchProfile(force) {
    try {
      var n = Date.now(); if (!M || !st.uid || st.offline || (!force && n - lastTouch < 300000)) return;
      lastTouch = n;
      var o = { email: st.email, lastSeen: n }; if (st.joined) o.joined = st.joined;
      M.fs.setDoc(M.fs.doc(fdb, 'users', st.uid), o, { merge: true }).catch(function () {});
    } catch (e) {}
  }

  /* ---------------- UI: status / account row / banner / toast ---------------- */
  var STAT_TXT = { idle: '☁️', ok: '☁️ সিঙ্ক হয়েছে', syncing: '☁️ সিঙ্ক হচ্ছে…', err: '⚠️ সিঙ্ক ব্যর্থ', off: '📴 অফলাইন' };
  function setStatus(s) { st.status = s; renderAcct(); }
  function renderAcct() {
    var row = $('acctRow'); if (!row) return;
    var show = !!(st.uid || st.offline);
    row.hidden = !show; if (!show) return;
    var mail = $('acctMail'); if (mail) mail.textContent = st.email || '';
    var p = Object.keys(META.dirty).length;
    var s = $('acctStat');
    if (s) s.textContent = (STAT_TXT[st.status] || '') + (p && st.status !== 'syncing' && st.status !== 'ok' ? ' (' + p + ' পেন্ডিং)' : '');
    var mbt = $('acctMig'); if (mbt) mbt.hidden = !(mig.cands && mig.cands.length && st.uid && !st.offline);   // ডাটা মাইগ্রেশন শুধু দরকার হলেই দেখা যায়
  }
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'agtoast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 2600);
    setTimeout(function () { t.remove(); }, 3200);
  }
  function banner() {
    if ($('agBanner')) return;
    var b = document.createElement('div'); b.id = 'agBanner'; b.className = 'agbanner';
    b.innerHTML = '<span>অন্য ডিভাইসে ডেটা আপডেট হয়েছে।</span><button type="button" id="agBannerGo">এখনই আপডেট</button><button type="button" id="agBannerX" aria-label="বন্ধ">✕</button>';
    document.body.appendChild(b);
    $('agBannerGo').onclick = function () { syncNow(true); };
    $('agBannerX').onclick = function () { b.remove(); };
  }
  function confirmBox(msg, okText, fn) {
    if (typeof window.appConfirm === 'function') { window.appConfirm(msg, okText, fn); return; }
    if (window.confirm(msg)) fn();
  }

  /* ---------------- push (লোকাল → ক্লাউড) ---------------- */
  var tmr = null, firstDirtyAt = 0, flushing = false, again = false;
  function schedule(fast) {
    if (!st.uid || !M) { renderAcct(); return; }
    var now = Date.now(); if (!firstDirtyAt) firstDirtyAt = now;
    clearTimeout(tmr);
    tmr = setTimeout(flush, fast ? 800 : Math.min(10000, Math.max(0, firstDirtyAt + 45000 - now)));   // ১০ সেকেন্ড থামলে বা সর্বোচ্চ ৪৫ সেকেন্ডে একবার
    renderAcct();
  }
  async function putRemote(k, v, tOver, devOver) {
    var parts = splitChunks(v), base = encKey(k), t = tOver || META.mod[k] || Date.now();
    var b = M.fs.writeBatch(fdb), i;
    for (i = 0; i < parts.length; i++) {
      b.set(M.fs.doc(fdb, 'users', st.uid, 'data', i ? base + '~' + i : base), { k: k, i: i, n: parts.length, v: parts[i], t: t, dev: devOver || DEV });
    }
    for (i = parts.length; i < (remoteN[k] || 1); i++) b.delete(M.fs.doc(fdb, 'users', st.uid, 'data', base + '~' + i));
    await b.commit();
    remoteN[k] = parts.length; (META.base = META.base || {})[k] = t;
    if (t > (META.pullT || 0)) META.pullT = t;
    bumpSyncMeta(devOver || DEV, k, { t: t, n: parts.length, dev: devOver || DEV });
  }
  async function delRemote(k) {
    var base = encKey(k), b = M.fs.writeBatch(fdb), n = Math.max(remoteN[k] || 1, 1), i;
    for (i = 0; i < n; i++) b.delete(M.fs.doc(fdb, 'users', st.uid, 'data', i ? base + '~' + i : base));
    await b.commit();
    delete remoteN[k];
    var t = Date.now(); (META.base = META.base || {})[k] = t;
    bumpSyncMeta(DEV, k, { t: t, n: 0, del: 1, dev: DEV });
  }
  var CONF = {}; var remoteBumpT = 0, confGap = true; /* অন্য ডিভাইসের meta bump না এলে flush-এ conflict-check read নয় */
  function jparse(v) { try { return JSON.parse(v); } catch (e) { return null; } }
  function isConf(k, x, l) { return !MIG_PREF.test(k) && META.dirty[k] && META.base && META.base[k] && x.t !== META.base[k] && x.dev !== DEV && x.dev !== 'sys' && l !== null && x.v !== l && x.v !== cview(k, l); }
  async function remoteConf(k) {
    var ref = function (i) { return M.fs.doc(fdb, 'users', st.uid, 'data', encKey(k) + (i ? '~' + i : '')); };
    var d = await M.fs.getDoc(ref(0)); if (!d.exists()) return false;
    var x = d.data(), v = x.v, i; remoteN[k] = x.n || 1;
    for (i = 1; i < remoteN[k]; i++) v += (await M.fs.getDoc(ref(i))).data().v;
    var r = { v: v, t: x.t, dev: x.dev };
    if (!isConf(k, r, lget(k))) return false;
    CONF[k] = r; return true;
  }
  function mix(r, l) {
    if (Array.isArray(r) && Array.isArray(l)) { var seen = {}; return l.concat(r).filter(function (x) { var j = JSON.stringify(x); return seen[j] ? false : (seen[j] = true); }); }
    if (isObj(r) && isObj(l)) { var o = {}, k; for (k in r) o[k] = r[k]; for (k in l) o[k] = k in r ? mix(r[k], l[k]) : l[k]; return o; }
    return l;
  }
  function showConf() {
    var k = Object.keys(CONF)[0], old = $('cfBox'); if (old) old.remove(); if (!k) return;
    var r = CONF[k], l = lget(k) || '', a = jparse(l), b = jparse(r.v);
    var names = { itqa: 'পড়ার অগ্রগতি/স্টার/রিভিশন', itqa_reminisce: 'Reminisce', itqa_mcqdone: 'MCQ অগ্রগতি', itqa_mcqstar: 'MCQ স্টার', itqa_nr: 'Next Read', itqa_mcq_local: 'MCQ সম্পাদনা' };
    var size = function (o) { if (!o || typeof o !== 'object') return '?'; return Object.keys(o).reduce(function (n, x) { var v = o[x]; return n + (v && typeof v === 'object' ? Object.keys(v).length : 1); }, 0); };
    var w = document.createElement('div'); w.id = 'cfBox';
    w.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    var c = document.createElement('div'); c.style.cssText = 'background:#fff;color:#111;border-radius:12px;padding:16px;max-width:420px;white-space:pre-line';
    c.textContent = 'সিঙ্ক দ্বন্দ্ব: ' + (names[k] || k) + '\nএই ডিভাইস: ' + size(a) + 'টি তথ্য, ' + new Date(META.mod[k]).toLocaleString('bn-BD') + '\nক্লাউড (অন্য ডিভাইস): ' + size(b) + 'টি তথ্য, ' + new Date(r.t).toLocaleString('bn-BD') + '\nমেশালে একই ঘরে এই ডিভাইসের মান থাকবে; আগে মুছে ফেলা চিহ্ন ফিরে আসতে পারে।\n';
    var btn = function (t, fn) { var e = document.createElement('button'); e.textContent = t; e.style.cssText = 'display:block;width:100%;margin-top:8px;padding:10px'; e.onclick = fn; c.appendChild(e); };
    var done = function (mode) {
      try {
        if (typeof stopAllTimers === 'function') stopAllTimers();
        var cur = lget(k);
        if (mode === 'cloud') { lset(k, mback(k, cur, r.v)); lastPushed[k] = r.v; META.mod[k] = r.t; delete META.dirty[k]; }
        else { if (mode === 'mix') lset(k, JSON.stringify(mix(b, jparse(cur)))); delete lastPushed[k]; META.mod[k] = Date.now(); META.dirty[k] = 1; }
      } catch (e) { toast('সেভ করা যায়নি; কিছু বদলায়নি'); return; }
      META.base[k] = r.t; delete CONF[k]; saveMeta(); w.remove();
      if (Object.keys(CONF).length) showConf(); else if (mode === 'local') flush(); else location.reload();
    };
    btn('এই ডিভাইসেরটি রাখুন', function () { done('local'); });
    btn('ক্লাউডেরটি রাখুন', function () { done('cloud'); });
    if (a && b && (k !== 'itqa_reminisce' || a.date === b.date)) btn('দুটি মেশান', function () { done('mix'); });
    btn('পরে ঠিক করব', function () { w.remove(); });
    w.appendChild(c); document.body.appendChild(w);
  }

  async function flush() {
    if (!st.uid || !M) return;
    if (flushing) { again = true; return; }
    META.base = META.base || {};
    var keys = Object.keys(META.dirty).filter(function (k) { return !CONF[k]; }); if (!keys.length) { setStatus(st.offline ? 'off' : 'ok'); return; }
    flushing = true; firstDirtyAt = 0; clearTimeout(tmr); setStatus('syncing');
    var failed = false;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      try {
        var v = lget(k), cv = v === null ? null : cview(k, v);
        if (v === null) { await delRemote(k); delete lastPushed[k]; }
        else if (cv === null) { if (remoteN[k]) await delRemote(k); delete lastPushed[k]; }   // পুরোটাই ৭ দিনের পুরনো → ক্লাউডে রাখা হবে না
        else if (lastPushed[k] !== cv) { if ((confGap || remoteBumpT > ((META.base || {})[k] || 0) || !(META.base || {})[k]) && await remoteConf(k)) { showConf(); continue; } await putRemote(k, cv); lastPushed[k] = cv; }
        if (lget(k) === v) delete META.dirty[k];          // পাঠানোর মাঝে মান বদলালে dirty থেকে যাবে
      } catch (e) { failed = true; break; }
    }
    saveMeta(); flushing = false; confGap = false;
    if (failed) { setStatus('err'); clearTimeout(tmr); tmr = setTimeout(flush, 30000); return; }
    setStatus('ok'); touchProfile(false);
    if (again || Object.keys(META.dirty).some(function (k) { return !CONF[k]; })) { again = false; schedule(); }
  }

  /* ---------------- অ্যাডমিন ডেটা-মোছা নির্দেশ (users/{uid}/admin/purge) ---------------- */
  async function checkPurge(remote, first) {
    var d;
    try { d = await M.fs.getDoc(M.fs.doc(fdb, 'users', st.uid, 'admin', 'purge')); } catch (e) { return false; }
    if (!d.exists()) return false;
    var x = d.data() || {}, t = +x.t || 0;
    if (!(t > (META.purged || 0))) return false;
    META.purged = t;
    if (first) return false;                      // নতুন ডিভাইস: ক্লাউড আগেই মোছা হয়েছে
    var ks = {}; (Array.isArray(x.keys) ? x.keys : []).forEach(function (k) { ks[k] = 1; });
    if (x.all === true) { localKeys().forEach(function (k) { ks[k] = 1; }); Object.keys(remote).forEach(function (k) { ks[k] = 1; }); }
    var did = false, list = Object.keys(ks), i, k;
    if (x.files === true || x.all === true) { try { if (window.FSsync && await window.FSsync.wipeLocal()) did = true; } catch (e) {} }
    for (i = 0; i < list.length; i++) {
      k = list[i]; if (!syncable(k)) continue;
      if (lget(k) !== null) { lrem(k); did = true; }
      delete META.mod[k]; delete META.dirty[k]; delete META.del[k]; delete lastPushed[k];
      if (remote[k] || remoteN[k]) { try { await delRemote(k); } catch (e) {} delete remote[k]; }
    }
    saveMeta();
    return did;
  }

  /* ---------------- pull (ক্লাউড → লোকাল) ---------------- */
  /* একটা key-র সব chunk doc-id দিয়ে আনা (শুধু বদলানো key-র জন্য) */
  async function fetchKey(k, n) {
    var base = encKey(k), v = '', i, d, x = null;
    for (i = 0; i < Math.max(n || 1, 1); i++) {
      d = await M.fs.getDoc(M.fs.doc(fdb, 'users', st.uid, 'data', i ? base + '~' + i : base));
      if (!d.exists()) return null;
      x = d.data(); if (typeof x.v !== 'string') return null;
      v += x.v;
      if (i === 0 && (x.n || 1) !== (n || 1)) n = x.n || 1;
    }
    return { v: v, t: x.t, dev: x.dev, n: n || 1 };
  }

  async function pull(force) {
    var metaT = 0, manifest = null;
    try {
      var ms = await M.fs.getDoc(syncMetaRef());
      if (ms.exists()) { var md = ms.data() || {}; metaT = +md.t || 0; if (md.keys && typeof md.keys === 'object') manifest = md.keys; }
    } catch (e) {}
    META.base = META.base || {};
    var baseMax = 0; Object.keys(META.base).forEach(function (k) { if (META.base[k] > baseMax) baseMax = META.base[k]; });
    if (!META.pullT && baseMax) META.pullT = baseMax;
    /* কিছু বদলায়নি + শেষ যাচাই ২৪ ঘণ্টার মধ্যে: শুধু ওই ১টা meta read-ই খরচ।
       ২৪ ঘণ্টা পরেও পুরো collection নয় — নিচে শুধু বদলানো doc-গুলোই query হয়,
       যাতে পুরোনো code (meta না বদলে লেখা) থেকেও পরিবর্তন ধরা পড়ে। */
    if (!force && META.uid === st.uid && metaT && (META.metaT || 0) >= metaT && Date.now() - (META.lastPullAt || 0) < DAYMS) return false;

    var first = !META.uid || META.uid !== st.uid;
    /* প্রথমবার / এই ডিভাইসে কোনো ভিত্তি নেই: তখনই কেবল পুরোটা টানা হয়।
       এরপর থেকে ছোট বদলে শুধু বদলানো key-র doc-টুকুই আসে। */
    var full = first || (!META.pullT && !Object.keys(META.base).length);
    var remote = {}, maxT = META.pullT || 0;
    if (full) {
      var snap = await M.fs.getDocs(col());
      var parts = {};
      snap.forEach(function (d) {
        var x = d.data(); if (!x || typeof x.k !== 'string') return;
        var p = parts[x.k] || (parts[x.k] = { n: x.n || 1, t: 0, c: {} });
        p.c[x.i || 0] = x.v; p.n = x.n || 1; if ((x.t || 0) > p.t) p.t = x.t; p.dev = x.dev;
      });
      remoteN = {};
      Object.keys(parts).forEach(function (k) {
        var p = parts[k], s = '', ok = true, i;
        for (i = 0; i < p.n; i++) { if (typeof p.c[i] !== 'string') { ok = false; break; } s += p.c[i]; }
        remoteN[k] = p.n;
        if (ok && syncable(k)) { remote[k] = { v: s, t: p.t, dev: p.dev, n: p.n }; if (p.t > maxT) maxT = p.t; }
      });
      lastRemote = remote;
    } else {
      /* incremental: শেষ pull-এর পর বদলানো doc-গুলোই শুধু query-তে আসে */
      var qs = await M.fs.getDocs(M.fs.query(col(), M.fs.where('t', '>', META.pullT || 0)));
      var qp = {};
      qs.forEach(function (d) {
        var x = d.data(); if (!x || typeof x.k !== 'string') return;
        var p = qp[x.k] || (qp[x.k] = { n: x.n || 1, t: 0, c: {} });
        p.c[x.i || 0] = x.v; p.n = x.n || 1; if ((x.t || 0) > p.t) p.t = x.t; p.dev = x.dev;
      });
      var qkeys = Object.keys(qp), qi;
      for (qi = 0; qi < qkeys.length; qi++) {
        var qk = qkeys[qi], qp2 = qp[qk], qs2 = '', qok = true, qj;
        for (qj = 0; qj < qp2.n; qj++) { if (typeof qp2.c[qj] !== 'string') { qok = false; break; } qs2 += qp2.c[qj]; }
        if (!qok) { var fk = await fetchKey(qk, qp2.n); if (fk) { remote[qk] = fk; } }
        else if (syncable(qk)) remote[qk] = { v: qs2, t: qp2.t, dev: qp2.dev, n: qp2.n };
        if (remote[qk]) { remoteN[qk] = remote[qk].n; lastRemote[qk] = remote[qk]; if (remote[qk].t > maxT) maxT = remote[qk].t; }
      }
      /* manifest অনুযায়ী মোছা হয়েছে, বা ঘড়ির সময়ের গরমিলে query-তে আসেনি:
         শুধু সেই key-টুকুই আলাদা করে আনা/মোছা হয় */
      if (manifest) {
        var mkeys = Object.keys(manifest), mi;
        for (mi = 0; mi < mkeys.length; mi++) {
          var mk = mkeys[mi], me = manifest[mk] || {};
          if (!syncable(mk) || remote[mk] || me.t === META.base[mk]) continue;
          if (me.del) { remote[mk] = { del: true, t: me.t, dev: me.dev }; if (me.t > maxT) maxT = me.t; continue; }
          var got = await fetchKey(mk, me.n || 1);
          if (got) { remote[mk] = got; remoteN[mk] = got.n; lastRemote[mk] = got; if (got.t > maxT) maxT = got.t; }
        }
      }
    }

    if (META.uid && META.uid !== st.uid) {         // অন্য অ্যাকাউন্টের ডেটা এই ডিভাইসে থাকলে মুছে ফেলা
      wipeLocal(); META = { uid: null, mod: {}, dirty: {}, del: {}, base: {} }; lastPushed = {}; first = true;
    }
    var changed = false;
    META.uid = st.uid;
    if (await checkPurge(remote, first)) changed = true;

    var all = {}; Object.keys(remote).forEach(function (k) { all[k] = 1; });
    if (full) localKeys().forEach(function (k) { all[k] = 1; });
    else localKeys().forEach(function (k) { if (!META.base[k] && !(manifest && manifest[k])) all[k] = 1; });   // শুধু একেবারে নতুন লোকাল key
    Object.keys(all).forEach(function (k) {
      var r = remote[k], l = lget(k);
      META.base = META.base || {};
      if (r && r.del) {                            // অন্য ডিভাইসে মোছা হয়েছে
        if (META.dirty[k] && (META.mod[k] || 0) > r.t) return;   // লোকালের নতুন লেখা থাকবে, আবার উঠবে
        if (l !== null) { lrem(k); changed = true; }
        delete META.mod[k]; delete META.dirty[k]; delete META.del[k]; delete lastPushed[k]; delete remoteN[k];
        META.base[k] = r.t;
        return;
      }
      if (r && isConf(k, r, l)) { CONF[k] = r; return; }
      if (r) META.base[k] = r.t;
      if (r && l === null) {
        if (META.del[k] && META.del[k] > r.t) { META.dirty[k] = 1; }          // অফলাইনে মোছা হয়েছিল → ক্লাউড থেকেও মুছবে
        else { lset(k, r.v); lastPushed[k] = r.v; META.mod[k] = r.t; delete META.del[k]; changed = true; }
      } else if (r && l !== null) {
        if (l === r.v || cview(k, l) === r.v) { lastPushed[k] = r.v; META.mod[k] = META.mod[k] || r.t; }
        else {
          var lm = META.mod[k] || 0;
          if (first && !lm) {
            var merged = null;
            try { var a = JSON.parse(l), b = JSON.parse(r.v); if (isObj(a) && isObj(b)) merged = JSON.stringify(mergeJSON(a, b)); } catch (e) {}
            if (merged !== null) { if (merged !== l) { lset(k, merged); changed = true; } META.mod[k] = Date.now(); META.dirty[k] = 1; }
            else { lset(k, r.v); lastPushed[k] = r.v; META.mod[k] = r.t; changed = true; }
          } else if (lm > r.t) { META.dirty[k] = 1; }                         // লোকাল নতুন → ক্লাউডে যাবে
          else {                                                              // ক্লাউড নতুন → নেওয়া হবে, তবে লোকালের ৭ দিনের পুরনো আইটেম হারাবে না
            var nv = mback(k, l, r.v);
            if (nv !== l) { lset(k, nv); changed = true; }
            lastPushed[k] = r.v; META.mod[k] = r.t;
          }
        }
      } else if (!r && l !== null) {
        if (cview(k, l) !== null) { META.dirty[k] = 1; META.mod[k] = META.mod[k] || Date.now(); }   // ক্লাউডে নেই → আপলোড (৭ দিনের পুরনো হলে নয়)
      }
    });
    META.metaT = Math.max(META.metaT || 0, metaT); META.lastPullAt = Date.now(); META.rn = remoteN;
    if (maxT > (META.pullT || 0)) META.pullT = maxT;
    saveMeta();
    if (!metaT) bumpSyncMeta(DEV);
    else if (full) {                               // manifest না থাকলে একবার বসিয়ে দেওয়া হয়, পরের বার থেকে incremental
      var seed = {}, need = false;
      Object.keys(remote).forEach(function (k) { if (!manifest || !manifest[k] || manifest[k].t !== remote[k].t) { seed[k] = { t: remote[k].t, n: remote[k].n || 1, dev: remote[k].dev || DEV }; need = true; } });
      if (need) M.fs.setDoc(syncMetaRef(), { t: metaT, keys: seed }, { merge: true }).catch(function () {});
    }
    if (Object.keys(CONF).length) setTimeout(showConf, 0);
    return changed;
  }

  /* ---------------- live listener (অন্য ডিভাইসের পরিবর্তন) ---------------- */
  var unsub = null, unsubP = null;
  function listen() {
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    var firstSnap = true;
    unsub = M.fs.onSnapshot(syncMetaRef(), function (snap) {
      if (firstSnap) { firstSnap = false; return; }
      if (!snap.exists()) return;
      var x = snap.data() || {}, t = +x.t || 0;
      if (!t || t <= (META.metaT || 0) || x.dev === DEV) return;
      if (x.dev === 'sys') { META.metaT = t; saveMeta(); return; }   // মেয়াদ-ছাঁটাই, ব্যানার নয়
      remoteBumpT = t;
      banner();
    }, function () {});
    if (unsubP) { try { unsubP(); } catch (e) {} unsubP = null; }
    unsubP = M.fs.onSnapshot(M.fs.doc(fdb, 'users', st.uid, 'admin', 'purge'), function (snap) {
      if (!snap.exists() || !((+snap.data().t || 0) > (META.purged || 0))) return;
      purgeNow();
    }, function () {});
  }
  async function purgeNow() {                       // অ্যাডমিন ডেটা মুছলে এই ডিভাইস থেকেও সাথে সাথে মুছে রিলোড
    try {
      clearTimeout(tmr);
      var ch = await pull(true);
      if (ch && canReload()) { location.reload(); return; }
      clearReloadGuard(); setStatus('ok');
    } catch (e) {}
  }

  async function syncNow(forceReload) {
    if (!st.uid || !M) return;
    setStatus('syncing');
    try {
      await flush();
      var changed = await pull(true);
      if (changed && !Object.keys(CONF).length && canReload()) { location.reload(); return; }
      clearReloadGuard();
      await flush(); setStatus('ok');
      trimCloud().catch(function () {});
      if (!forceReload && !Object.keys(CONF).length) toast('✓ সবকিছু আপ-টু-ডেট');
      var b = $('agBanner'); if (b) b.remove();
    } catch (e) { setStatus(navigator.onLine ? 'err' : 'off'); toast('সিঙ্ক করা যায়নি'); }
  }


  /* ======================================================================
     ক্লাউড ছাঁটাই (৭ দিনের বেশি পুরনো অংশ ক্লাউড থেকে মোছা; লোকাল অক্ষুণ্ণ) + ডাটা মাইগ্রেশন
     - ছাঁটাই: যেকোনো লগইন করা ডিভাইস সিঙ্কের সময় ক্লাউডের মেয়াদোত্তীর্ণ অংশ মুছে দেয়
     - মাইগ্রেশন: নতুন ডিভাইসে ৭ দিনের পরের ডেটা না থাকলে ও অন্য ডিভাইসে থাকলে, ইউজারের সম্মতিতে
       ওই ডিভাইস (অ্যাপ খোলা থাকলে) অস্থায়ী টুকরো করে ক্লাউডে রাখে, এই ডিভাইস নামিয়ে নিয়ে টুকরোগুলো মুছে দেয়
     ====================================================================== */
  var MIG_PREF = /^itqa_(lang|theme|font|fsize|style2|rem_order|nr_sort|nr_on|wpart|mpart|wsec)$/;   // শুধু সেটিংস: এগুলোর জন্য আলাদা করে মাইগ্রেশন প্রম্পট আসে না
  function devLabel() {
    var ua = navigator.userAgent || '';
    var os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Device';
    var br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    return os + ' · ' + br;
  }
  function blobB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var x = String(r.result); res(x.slice(x.indexOf(',') + 1)); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function b64Blob(b64, type) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n), i;
    for (i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: type || 'application/octet-stream' });
  }

  /* ---- ক্লাউড ছাঁটাই ---- */
  async function trimCloud() {
    if (!M || !st.uid || st.offline || !RT() || !RT().cloudView) return;
    var ks = Object.keys(lastRemote), i, k, r, ev;
    for (i = 0; i < ks.length; i++) {
      k = ks[i]; r = lastRemote[k]; if (!r || !syncable(k)) continue;
      ev = RT().cloudView(k, r.v, r.t);
      if (ev === r.v) continue;
      try {
        if (ev === null) { await delRemote(k); delete lastPushed[k]; delete lastRemote[k]; }
        else { await putRemote(k, ev, r.t, 'sys'); lastRemote[k] = { v: ev, t: r.t }; lastPushed[k] = ev; }
      } catch (e) { break; }
    }
  }

  /* ---- এই ডিভাইসে যা আছে অথচ ক্লাউডে নেই ---- */
  function oldKeys() {
    var out = [], r = RT();
    if (!r) return out;
    localKeys().forEach(function (k) {
      if (r.tracked(k) || k === r.TKEY) return;
      var v = lget(k); if (v !== null && cview(k, v) === null) out.push(k);
    });
    return out;
  }
  async function oldFiles() {
    var out = [];
    try { if (!window.FS) return out; var a = await window.FS.list(), now = Date.now(); a.forEach(function (f) { if (now - (f.ts || 0) > DAYMS * ((RT() && RT().cloudDays) || 7)) out.push(f); }); } catch (e) {}
    return out;
  }
  function encIds(ids) { var o = {}; Object.keys(ids || {}).forEach(function (n) { o[n.replace(/\./g, '~')] = ids[n]; }); return o; }
  function decIds(ids) { var o = {}; Object.keys(ids || {}).forEach(function (n) { o[n.replace(/~/g, '.')] = ids[n]; }); return o; }

  async function publishInv() {
    if (!M || !st.uid || st.offline || !RT() || !RT().oldIds) return;
    try {
      var ids = RT().oldIds(), keys = oldKeys(), files = await oldFiles(), n = 0, maxTs = 0;
      Object.keys(ids).forEach(function (a) { n += ids[a].length; });
      var mk = keys.filter(function (k) { return !MIG_PREF.test(k); });
      files.forEach(function (f) { if ((f.ts || 0) > maxTs) maxTs = f.ts; });
      var ref = M.fs.doc(fdb, 'users', st.uid, 'devices', DEV);
      if (!n && !mk.length && !files.length) { await M.fs.deleteDoc(ref); return; }
      var sig0 = n + '-' + mk.length + '-' + files.length + '-' + maxTs;
      try { if (localStorage.getItem('itqa_inv_sig') === sig0) return; } catch (e) {}
      var d = { label: devLabel(), t: Date.now(), sig: sig0,
        cnt: { items: n, keys: mk.length, files: files.length }, keys: mk.slice(0, 100), files: files.map(function (f) { return f.name; }).slice(0, 200), ids: encIds(ids) };
      if (JSON.stringify(d).length > 700000) { d.ids = {}; d.noids = true; }
      await M.fs.setDoc(ref, d);
      try { localStorage.setItem('itqa_inv_sig', sig0); } catch (e) {}
    } catch (e) {}
  }
  async function missingOf(x) {
    var c = 0, r = RT(); if (!r) return 0;
    if (x.noids) c += (x.cnt && x.cnt.items) || 0; else c += r.missingIds(x.ids || {});
    (x.keys || []).forEach(function (k) { if (lget(k) === null) c++; });
    var have = {};
    try { if (window.FS) (await window.FS.list()).forEach(function (f) { have[f.name] = 1; }); } catch (e) {}
    (x.files || []).forEach(function (nm) { if (!have[nm]) c++; });
    return c;
  }

  /* ---- ডাটা মাইগ্রেশন চালু হওয়ার শর্ত যাচাই ---- */
  async function checkMig(manual) {
    if (!M || !st.uid || st.offline || mig.busy) return;
    if (!manual) { try { if (Date.now() - (+localStorage.getItem('itqa_mig_check') || 0) < DAYMS) return; localStorage.setItem('itqa_mig_check', String(Date.now())); } catch (e) {} }
    try {
      var snap = await M.fs.getDocs(M.fs.collection(fdb, 'users', st.uid, 'devices')), docs = [], list = [], i;
      snap.forEach(function (d) { if (d.id !== DEV) docs.push({ id: d.id, x: d.data() || {} }); });
      for (i = 0; i < docs.length; i++) {
        var x = docs[i].x; x.ids = decIds(x.ids);
        var m = await missingOf(x);
        if (m > 0) list.push({ id: docs[i].id, x: x, miss: m });
      }
      list.sort(function (a, b) { return b.miss - a.miss; });
      mig.cands = list; renderAcct();
      if (!list.length) return;
      var c = list[0], seen = META.migSeen || {};
      if (manual || seen[c.id] !== c.x.sig) migPrompt(c);
    } catch (e) {}
  }
  function postLogin() {
    setTimeout(async function () { try { await trimCloud(); await publishInv(); await checkMig(false); } catch (e) {} }, 3500);
  }
  setInterval(function () {
    if (st.uid && !st.offline && M && !mig.busy) trimCloud().then(publishInv).then(function () { return checkMig(false); }).catch(function () {});
  }, 3 * 3600 * 1000);

  /* ---- UI ---- */
  var BTN = 'border:0;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;cursor:pointer;';
  var BTN_P = BTN + 'background:var(--grad,#4f46e5);color:#fff;';
  var BTN_G = BTN + 'background:transparent;color:var(--mut,#666);border:1px solid var(--border,#ddd);';
  function ovClose() { var o = $('agMig'); if (o) o.remove(); }
  function ovOpen(html) {
    ovClose();
    var o = document.createElement('div'); o.id = 'agMig'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    o.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147482500;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    o.innerHTML = '<div style="background:var(--card,#fff);color:var(--fg,#111);border:1px solid var(--border,#ddd);border-radius:16px;padding:18px;max-width:420px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.35);font-size:14px;line-height:1.6">' + html + '</div>';
    document.body.appendChild(o); return o;
  }
  function migProgress(text, cancel) {
    ovOpen('<h3 style="margin:0 0 8px">📦 ডাটা মাইগ্রেশন</h3><p style="margin:0 0 12px">' + esc(text) + '</p>' +
      (cancel ? '<div style="display:flex;justify-content:flex-end"><button type="button" id="agMigCancel" style="' + BTN_G + '">বাতিল</button></div>' : ''));
    var c = $('agMigCancel'); if (c) c.onclick = cancelMig;
  }
  function migPrompt(c) {
    var x = c.x, cn = x.cnt || {}, parts = [];
    if (cn.items) parts.push(cn.items + 'টি পড়া/মার্ক আইটেম');
    if (cn.keys) parts.push(cn.keys + 'টি ডেটা সেট');
    if (cn.files) parts.push(cn.files + 'টি ফাইল');
    ovOpen('<h3 style="margin:0 0 8px">📦 ডাটা মাইগ্রেশন</h3>' +
      '<p style="margin:0 0 12px">ক্লাউডে ডেটা সর্বোচ্চ ৭ দিন থাকে। আপনার অন্য ডিভাইসে (<b>' + esc(x.label || 'অন্য ডিভাইস') + '</b>) ৭ দিনের বেশি পুরনো ডেটা এখনো সংরক্ষিত আছে' + (parts.length ? ' — ' + esc(parts.join(', ')) : '') + '। সেগুলো এই ডিভাইসে আনতে চান?</p>' +
      '<p style="margin:0 0 12px;font-size:12.5px;color:var(--mut,#666)">ওই ডিভাইসে অ্যাপ খোলা ও লগইন করা থাকলে ডেটা নিজে থেকেই চলে আসবে।</p>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" id="agMigNo" style="' + BTN_G + '">এখন না</button><button type="button" id="agMigYes" style="' + BTN_P + '">হ্যাঁ, মাইগ্রেট করুন</button></div>');
    $('agMigNo').onclick = function () { META.migSeen = META.migSeen || {}; META.migSeen[c.id] = x.sig; saveMeta(); ovClose(); };
    $('agMigYes').onclick = function () { startMig(c); };
  }
  function reqRef() { return M.fs.doc(fdb, 'users', st.uid, 'mig', 'req'); }
  async function cancelMig() {
    try { await M.fs.deleteDoc(reqRef()); } catch (e) {}
    mig.busy = false; mig.recv = null; ovClose();
  }

  /* ---- গ্রহণকারী ডিভাইস (B) ---- */
  async function startMig(c) {
    if (mig.busy) return; mig.busy = true;
    migProgress('অন্য ডিভাইসে অনুরোধ পাঠানো হচ্ছে…', true);
    try {
      await M.fs.setDoc(reqRef(), { rid: 'r' + Date.now().toString(36), from: c.id, to: DEV, state: 'pending', t: Date.now(), label: devLabel(), sig: c.x.sig || '' });
      logEv('migrate_request', c.x.label || c.id);
    } catch (e) { mig.busy = false; ovClose(); toast('মাইগ্রেশন শুরু করা যায়নি'); }
  }
  async function recvMig(q) {
    if (q.state === 'pending' || q.state === 'sending') {
      if (Date.now() - (+q.t || 0) > DAYMS) { try { await M.fs.deleteDoc(reqRef()); } catch (e) {} return; }
      mig.busy = true;
      migProgress(q.state === 'sending' ? 'ডেটা আসছে, একটু অপেক্ষা করুন…' : 'ওই ডিভাইসের অপেক্ষায়… সেখানে অ্যাপ খোলা ও লগইন থাকলে ডেটা নিজে থেকেই আসবে। এই পর্দা বন্ধ করলেও অনুরোধ জমা থাকবে।', true);
      return;
    }
    if (q.state === 'error') { mig.busy = false; ovClose(); toast('মাইগ্রেশন সম্পন্ন হয়নি'); try { await M.fs.deleteDoc(reqRef()); } catch (e) {} return; }
    if (q.state !== 'ready' || mig.recv === q.rid) return;
    mig.recv = q.rid; mig.busy = true; migProgress('ডেটা নামানো হচ্ছে…', false);
    try {
      var snap = await M.fs.getDocs(M.fs.collection(fdb, 'users', st.uid, 'mig')), arr = [], refs = [], s = '', i;
      snap.forEach(function (d) { var x = d.data(); if (x && x.rid === q.rid && typeof x.i === 'number') { arr[x.i] = x.v; refs.push(d.ref); } });
      for (i = 0; i < (q.n || arr.length); i++) { if (typeof arr[i] !== 'string') throw new Error('part missing'); s += arr[i]; }
      var got = await applyPack(JSON.parse(s));
      for (i = 0; i < refs.length; i += 400) { var b = M.fs.writeBatch(fdb); refs.slice(i, i + 400).forEach(function (r) { b.delete(r); }); await b.commit(); }
      try { await M.fs.deleteDoc(reqRef()); } catch (e) {}
      META.migSeen = META.migSeen || {}; META.migSeen[q.from] = q.sig || ''; saveMeta();
      logEv('migrate_done', got + ' আইটেম');
      mig.busy = false; ovClose(); toast('✓ ডাটা মাইগ্রেশন সম্পন্ন (' + got + ')');
      if (got > 0 && canReload()) { setTimeout(function () { location.reload(); }, 900); } else clearReloadGuard();
    } catch (e) {
      mig.busy = false; mig.recv = null; ovClose(); toast('ডেটা নামানো যায়নি, আবার চেষ্টা করুন');
      try { await M.fs.deleteDoc(reqRef()); } catch (x) {}
    }
  }
  async function applyPack(pack) {
    var r = RT(), n = 0;
    Object.keys(pack.kv || {}).forEach(function (k) {
      if (!syncable(k) || (r && (r.tracked(k) || k === r.TKEY))) return;
      var e = pack.kv[k], cur = lget(k);
      if (!e || typeof e.v !== 'string') return;
      if (cur === null) { lset(k, e.v); META.mod[k] = e.m || 1; n++; }          // সময় পুরনোই থাকে, তাই ক্লাউডে আবার উঠবে না
      else { try { var a = JSON.parse(e.v), b = JSON.parse(cur); if (isObj(a) && isObj(b)) { var mg = JSON.stringify(mergeJSON(a, b)); if (mg !== cur) { lset(k, mg); n++; } } } catch (x) {} }
    });
    if (r && pack.items) n += r.importOld(pack.items, pack.ttl);
    saveMeta();
    var fl = pack.files || [];
    if (fl.length && window.FS) {
      var had = {}, i;
      try { (await window.FS.list()).forEach(function (f) { had[f.name] = 1; }); } catch (e) {}
      window.FS._mute = 1;                                                       // মাইগ্রেট করা পুরনো ফাইল আবার ক্লাউডে উঠবে না
      try {
        for (i = 0; i < fl.length; i++) {
          if (had[fl[i].name]) continue;
          await window.FS.add(b64Blob(fl[i].b64, fl[i].type), fl[i].name, fl[i].type, fl[i].ts); n++;
        }
      } finally { window.FS._mute = 0; }
    }
    return n;
  }

  /* ---- পাঠানোর ডিভাইস (A): অ্যাপ খোলা থাকলে অনুরোধ নিজে থেকেই পূরণ করে ---- */
  async function serveMig(q) {
    if (mig.serving || !st.uid || st.offline) return;
    mig.serving = true;
    try {
      toast('📦 অন্য ডিভাইসে ডেটা পাঠানো হচ্ছে…');
      await M.fs.setDoc(reqRef(), { state: 'sending' }, { merge: true });
      var ex = RT().exportOld(), pack = { v: 1, items: ex.items, ttl: ex.ttl, kv: {}, files: [] }, total = 0, i;
      oldKeys().forEach(function (k) { pack.kv[k] = { v: lget(k), m: META.mod[k] || 0 }; });
      var fl = await oldFiles(); fl.sort(function (a, b) { return (a.size || 0) - (b.size || 0); });
      for (i = 0; i < fl.length; i++) {
        if (total + (fl[i].size || 0) > 15 * 1048576) continue;
        pack.files.push({ name: fl[i].name, type: fl[i].type || '', ts: fl[i].ts || 0, b64: await blobB64(fl[i].blob) }); total += fl[i].size || 0;
      }
      var parts = splitChunks(JSON.stringify(pack));
      for (i = 0; i < parts.length; i += 4) {
        var b = M.fs.writeBatch(fdb), base = i;
        parts.slice(i, i + 4).forEach(function (v, j) { b.set(M.fs.doc(fdb, 'users', st.uid, 'mig', q.rid + '~' + (base + j)), { rid: q.rid, i: base + j, v: v }); });
        await b.commit();
      }
      await M.fs.setDoc(reqRef(), { state: 'ready', n: parts.length }, { merge: true });
    } catch (e) {
      try { await M.fs.setDoc(reqRef(), { state: 'error' }, { merge: true }); } catch (x) {}
    }
    mig.serving = false;
  }
  function listenMig() {
    if (mig.unsub) { try { mig.unsub(); } catch (e) {} mig.unsub = null; }
    mig.unsub = M.fs.onSnapshot(reqRef(), function (snap) {
      if (!snap.exists()) { if (mig.busy && !mig.serving) { mig.busy = false; mig.recv = null; ovClose(); } return; }
      var q = snap.data() || {};
      if (q.from === DEV && q.state === 'pending') serveMig(q);
      else if (q.to === DEV) recvMig(q);
    }, function () {});
  }

  /* ---------------- gate UI ---------------- */
  var flow = { email: '', sent: undefined };
  var resendLeft = 0, resendTimer = null;
  function showGate(on) { if (!gate) return; gate.style.display = on ? 'flex' : 'none'; document.documentElement.classList.toggle('ag-lock', on); }
  function body(html) { var b = $('agBody'); if (b) b.innerHTML = html; }
  function splash(text, extra) {
    showGate(true);
    body('<div class="agsplash"><div class="agspin"></div><p>' + esc(text) + '</p>' + (extra || '') + '</div>');
  }
  function msg(t, ok) { var m = $('agMsg'); if (!m) return; m.className = 'agmsg' + (t ? (ok ? ' ok' : ' bad') : ''); m.textContent = t || ''; }
  function setBusy(b, label) { var g = $('agGo'); if (!g) return; g.disabled = !!b; if (label) g.textContent = label; }
  function authErr(e) {
    if (!navigator.onLine) return 'ইন্টারনেট সংযোগ নেই। সংযোগ চালু করে আবার চেষ্টা করুন।';
    switch (String((e && e.code) || '')) {
      case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found': case 'auth/invalid-login-credentials':
        return 'ইমেইল বা পাসওয়ার্ড ভুল।';
      case 'auth/email-already-in-use': return 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন।';
      case 'auth/weak-password': return 'পাসওয়ার্ড দুর্বল। কমপক্ষে ৮ অক্ষর দিন।';
      case 'auth/invalid-email': return 'সঠিক ইমেইল ঠিকানা দিন।';
      case 'auth/too-many-requests': return 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।';
      case 'auth/user-disabled': return 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।';
      case 'auth/network-request-failed': return 'ইন্টারনেট সংযোগ নেই।';
      default: return 'কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।';
    }
  }
  var EYE = '<button type="button" class="ageye" tabindex="-1" aria-label="পাসওয়ার্ড দেখান">👁</button>';
  function bindEyes() {
    var eyes = gate.querySelectorAll('.ageye');
    for (var i = 0; i < eyes.length; i++) eyes[i].onclick = function () { var inp = this.parentNode.querySelector('input'); inp.type = inp.type === 'password' ? 'text' : 'password'; };
  }
  function bindLinks(map) { Object.keys(map).forEach(function (id) { var e = $(id); if (e) e.onclick = map[id]; }); }
  function submitOf(fn) { var f = gate.querySelector('form'); if (f) f.onsubmit = function (ev) { ev.preventDefault(); fn(); }; }

  function viewLogin(note) {
    try { if (window.__tsp) window.__tsp.login(); } catch (e) {}
    showGate(true); clearInterval(resendTimer);
    body('<h2>🔐 লগইন</h2><p class="agsub">আপনার অ্যাকাউন্টে ঢুকুন</p>' +
      '<form novalidate><label>ইমেইল<input id="agEmail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@gmail.com" value="' + esc(flow.email) + '"></label>' +
      '<label>পাসওয়ার্ড<span class="agpw"><input id="agPw" type="password" autocomplete="current-password" placeholder="••••••••">' + EYE + '</span></label>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="submit">লগইন</button></form>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agToReg">নতুন অ্যাকাউন্ট খুলুন</button><button type="button" class="aglink" id="agToForgot">পাসওয়ার্ড ভুলে গেছেন?</button></div>');
    bindEyes();
    bindLinks({ agToReg: function () { viewReg(); }, agToForgot: function () { viewForgot(); } });
    submitOf(doLogin);
    if (note) msg(note, true);
  }
  async function doLogin() {
    var email = $('agEmail').value.trim().toLowerCase(), pw = $('agPw').value;
    if (!email || !pw) { msg('ইমেইল ও পাসওয়ার্ড দিন।'); return; }
    flow.email = email; msg(''); setBusy(true, 'অপেক্ষা করুন…');
    try { await M.auth.signInWithEmailAndPassword(auth, email, pw); }   // সফল হলে onAuthStateChanged বাকি কাজ করবে
    catch (e) { setBusy(false, 'লগইন'); msg(authErr(e)); }
  }

  function viewReg() {
    clearInterval(resendTimer);
    body('<h2>✉️ নতুন অ্যাকাউন্ট</h2><p class="agsub">ইমেইল ও পাসওয়ার্ড দিন। আপনার ইমেইলে একটি ভেরিফিকেশন লিংক যাবে</p>' +
      '<form novalidate><label>ইমেইল (Gmail)<input id="agEmail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@gmail.com" value="' + esc(flow.email) + '"></label>' +
      '<label>পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)<span class="agpw"><input id="agPw" type="password" autocomplete="new-password" placeholder="••••••••">' + EYE + '</span></label>' +
      '<label>পাসওয়ার্ড আবার<span class="agpw"><input id="agPw2" type="password" autocomplete="new-password" placeholder="••••••••">' + EYE + '</span></label>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="submit">অ্যাকাউন্ট তৈরি করুন</button></form>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agBack">← লগইনে ফিরে যান</button></div>');
    bindEyes(); bindLinks({ agBack: function () { viewLogin(); } }); submitOf(doRegister);
  }
  async function doRegister() {
    var email = $('agEmail').value.trim().toLowerCase(), p1 = $('agPw').value, p2 = $('agPw2').value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg('সঠিক ইমেইল ঠিকানা দিন।'); return; }
    if (p1.length < 8) { msg('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'); return; }
    if (p1 !== p2) { msg('দুটি পাসওয়ার্ড মিলছে না।'); return; }
    flow.email = email; msg(''); setBusy(true, 'অপেক্ষা করুন…');
    try {
      var cred = await M.auth.createUserWithEmailAndPassword(auth, email, p1);
      try { await M.auth.sendEmailVerification(cred.user); flow.sent = true; } catch (e) { flow.sent = false; }
      if ($('agResend')) msg(flow.sent ? 'লিংক পাঠানো হয়েছে।' : 'লিংক পাঠানো যায়নি। "লিংক আবার পাঠান" চাপুন।', flow.sent);
      // এরপর onAuthStateChanged ভেরিফিকেশন পর্দা দেখাবে
    } catch (e) { setBusy(false, 'অ্যাকাউন্ট তৈরি করুন'); msg(authErr(e)); }
  }

  var pollTimer = null;
  function stopPoll() { clearInterval(pollTimer); pollTimer = null; }
  async function checkVerified(u, manual) {
    try {
      await u.reload();
      if (u.emailVerified) {
        stopPoll(); clearInterval(resendTimer);
        try { await u.getIdToken(true); } catch (e) {}     // নতুন টোকেনে email_verified=true থাকবে
        onUser(auth.currentUser || u); return true;
      }
      if (manual) msg('এখনো যাচাই হয়নি। ইমেইলের লিংকে ক্লিক করে আবার চাপুন।');
    } catch (e) { if (manual) msg(authErr(e)); }
    return false;
  }
  function viewVerify(u) {
    try { if (window.__tsp) window.__tsp.login(); } catch (e) {}
    showGate(true);
    body('<h2>📩 ইমেইল যাচাই করুন</h2><p class="agsub"><b>' + esc(u.email || flow.email) + '</b> ঠিকানায় একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করুন (স্প্যাম ফোল্ডারও দেখুন), তারপর নিচের বাটন চাপুন।</p>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="button">আমি যাচাই করেছি</button>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agResend">লিংক আবার পাঠান</button><button type="button" class="aglink" id="agOut">অন্য ইমেইল / লগআউট</button></div>');
    $('agGo').onclick = async function () { setBusy(true); await checkVerified(u, true); setBusy(false); };
    bindLinks({
      agResend: async function () {
        if (resendLeft > 0) return;
        try { await M.auth.sendEmailVerification(u); msg('নতুন লিংক পাঠানো হয়েছে।', true); startResendTimer(); }
        catch (e) { msg(authErr(e)); }
      },
      agOut: function () { stopPoll(); M.auth.signOut(auth); }
    });
    startResendTimer();
    if (flow.sent === false) msg('লিংক পাঠানো যায়নি। "লিংক আবার পাঠান" চাপুন।');
    else if (flow.sent) msg('লিংক পাঠানো হয়েছে।', true);
    flow.sent = undefined;
    stopPoll(); pollTimer = setInterval(function () { checkVerified(u, false); }, 4000);   // যাচাই হলেই নিজে এগিয়ে যায়
  }
  function startResendTimer() {
    clearInterval(resendTimer); resendLeft = 60;
    function tick() {
      var b = $('agResend'); if (!b) { clearInterval(resendTimer); return; }
      if (resendLeft > 0) { b.textContent = 'লিংক আবার পাঠান (' + resendLeft + ')'; resendLeft--; }
      else { b.textContent = 'লিংক আবার পাঠান'; clearInterval(resendTimer); }
    }
    tick(); resendTimer = setInterval(tick, 1000);
  }

  function viewForgot() {
    body('<h2>🔑 পাসওয়ার্ড রিসেট</h2><p class="agsub">ইমেইল দিন, পাসওয়ার্ড বদলানোর লিংক পাঠানো হবে</p>' +
      '<form novalidate><label>ইমেইল<input id="agEmail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@gmail.com" value="' + esc(flow.email) + '"></label>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="submit">লিংক পাঠান</button></form>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agBack">← লগইনে ফিরে যান</button></div>');
    bindLinks({ agBack: function () { viewLogin(); } }); submitOf(doForgot);
  }
  async function doForgot() {
    var email = $('agEmail').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg('সঠিক ইমেইল ঠিকানা দিন।'); return; }
    flow.email = email; msg(''); setBusy(true, 'পাঠানো হচ্ছে…');
    try { await M.auth.sendPasswordResetEmail(auth, email); viewLogin('পাসওয়ার্ড রিসেটের লিংক ইমেইলে পাঠানো হয়েছে (অ্যাকাউন্ট থাকলে)। লিংক থেকে নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'); }
    catch (e) { setBusy(false, 'লিংক পাঠান'); msg(authErr(e)); }
  }

  /* ---------------- auth state ---------------- */
  var booted = false;
  async function onUser(u) {
    st.joined = Date.parse((u.metadata && u.metadata.creationTime) || '') || 0;
    if (!u.emailVerified) { st.uid = null; st.armed = false; viewVerify(u); return; }
    stopPoll(); st.uid = u.uid; st.email = u.email || ''; clearInterval(resendTimer);
    splash('ডেটা সিঙ্ক হচ্ছে…');
    var changed = false;
    try { changed = await pull(); }
    catch (e) {
      if (META.uid === u.uid) { st.offline = true; }                         // এই ডিভাইসে আগে সিঙ্ক হয়েছে → অফলাইনেই চলবে
      else {
        try { if (window.__tsp) window.__tsp.fail(); } catch (e) {}
        splash('ডেটা আনা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।',
          '<div class="agrow"><button class="agbtn" id="agRetry" type="button">আবার চেষ্টা</button><button class="agbtn ghost" id="agOut" type="button">লগআউট</button></div>');
        bindLinks({ agRetry: function () { onUser(u); }, agOut: function () { M.auth.signOut(auth).then(function () { location.reload(); }); } });
        return;
      }
    }
    if (changed && canReload()) { location.reload(); return; }
    if (!changed) clearReloadGuard();
    st.armed = true; window.__turingAuthed = true;
    try { lset(LAST_KEY, JSON.stringify({ uid: u.uid, email: st.email })); } catch (e) {}
    showGate(false); renderAcct();
    try { if (window.__tsp) window.__tsp.auth(); } catch (e) {}
    if (!st.offline) { listen(); listenMig(); flush(); logEv('login'); touchProfile(true); postLogin(); } else setStatus('off');
    try { window.dispatchEvent(new Event('itqa-auth')); } catch (e) {}
    if (st.offline) toast('অফলাইন মোড — ইন্টারনেট এলে সিঙ্ক হবে');
  }
  function onNoUser() {
    stopPoll(); st.armed = false; st.uid = null; st.offline = false; st.email = '';
    pendingMetaKeys = {}; clearTimeout(bumpTmr);
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    if (unsubP) { try { unsubP(); } catch (e) {} unsubP = null; }
    if (mig.unsub) { try { mig.unsub(); } catch (e) {} mig.unsub = null; }
    mig.cands = []; mig.busy = false; ovClose();
    try { window.dispatchEvent(new Event('itqa-auth')); } catch (e) {}
    renderAcct(); viewLogin();
  }

  /* ---------------- logout ---------------- */
  async function logout() {
    setStatus('syncing'); try { await flush(); } catch (e) {}
    var left = Object.keys(META.dirty).length;
    var go = async function () {
      try { await logEv('logout'); } catch (e) {}
      try { await M.fs.deleteDoc(M.fs.doc(fdb, 'users', st.uid, 'devices', DEV)); } catch (e) {}   // এই ডিভাইসের লোকাল ডেটা মুছে যাচ্ছে, তাই মাইগ্রেশন তালিকা থেকেও সরানো
      try { await M.auth.signOut(auth); } catch (e) {}
      wipeLocal(); lrem(META_KEY); lrem(LAST_KEY); try { sessionStorage.clear(); } catch (e) {}
      location.reload();
    };
    if (left) confirmBox(left + 'টি পরিবর্তন এখনো ক্লাউডে সিঙ্ক হয়নি। এখন লগআউট করলে সেগুলো হারিয়ে যাবে। তবুও লগআউট করবেন?', 'লগআউট', go);
    else go();
  }

  /* ---------------- DOM bits ---------------- */
  function bindDom() {
    var logo = document.querySelector('.applogo'), ag = $('agLogo');
    if (logo && ag) ag.src = logo.src;
    var o = $('acctOut'); if (o) o.onclick = function () { if (M) logout(); };
    var s = $('acctSync'); if (s) s.onclick = function () { syncNow(false); };
    if (s && !$('acctMig')) {
      var mb = document.createElement('button'); mb.type = 'button'; mb.className = s.className; mb.id = 'acctMig'; mb.hidden = true; mb.textContent = '📦 ডাটা মাইগ্রেশন';
      mb.onclick = function () { if (mig.cands[0]) migPrompt(mig.cands[0]); else checkMig(true); };
      s.parentNode.insertBefore(mb, s.nextSibling);
    }
    renderAcct();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindDom); else bindDom();

  window.addEventListener('online', function () { if (!M) boot(); else if (st.uid) { st.offline = false; flush(); } });
  window.addEventListener('offline', function () { confGap = true; if (st.uid) setStatus('off'); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && st.uid) flush(); });
  window.addEventListener('pagehide', function () { if (st.uid) flush(); });
  setInterval(function () { if (st.uid && Object.keys(META.dirty).length && !flushing) flush(); }, 60000);

  /* ---------------- boot ---------------- */
  var importer = window.__itqaImport || function (u) { return import(u); };
  async function boot() {
    if (booted) return; 
    var V = '10.14.1', B = 'https://www.gstatic.com/firebasejs/' + V + '/';
    try {
      var r = await Promise.all([importer(B + 'firebase-app.js'), importer(B + 'firebase-auth.js'), importer(B + 'firebase-firestore.js')]);
      M = { app: r[0], auth: r[1], fs: r[2] };
    } catch (e) {
      // SDK লোড হয়নি (সম্ভবত অফলাইন)
      var last = null; try { last = JSON.parse(lget(LAST_KEY) || 'null'); } catch (x) {}
      if (last && last.uid && META.uid === last.uid) {
        st.armed = true; st.offline = true; st.uid = null; window.__turingAuthed = true; st.email = last.email || '';
        showGate(false); setStatus('off'); try { if (window.__tsp) window.__tsp.auth(); } catch (e) {} try { window.dispatchEvent(new Event('itqa-auth')); } catch (e) {} toast('অফলাইন মোড — ইন্টারনেট এলে সিঙ্ক হবে');
      } else {
        showGate(true);
        try { if (window.__tsp) window.__tsp.fail(); } catch (e) {}
        body('<div class="agsplash"><p>📴 প্রথমবার লগইনের জন্য ইন্টারনেট সংযোগ দরকার।</p><div class="agrow"><button class="agbtn" id="agReload" type="button">আবার চেষ্টা</button></div></div>');
        bindLinks({ agReload: function () { location.reload(); } });
      }
      return;
    }
    booted = true; st.offline = false;
    var app = M.app.initializeApp(CFG);
    auth = M.auth.getAuth(app); fdb = M.fs.getFirestore(app);
    M.auth.onAuthStateChanged(auth, function (u) { if (u) onUser(u); else onNoUser(); });
  }
  window.ITQA_CLOUD = {
    get ready() { return !!(M && st.uid && !st.offline); },
    get M() { return M; }, get fdb() { return fdb; },
    get uid() { return st.uid; }, get email() { return st.email; },
    get auth() { return auth; }, get user() { return auth ? auth.currentUser : null; },
    log: logEv, enc: encKey, migrate: function () { return checkMig(true); }
  };
  boot();
})();
