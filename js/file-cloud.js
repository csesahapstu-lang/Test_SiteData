/* ======================================================================
   রিপোর্ট ফাইল ক্লাউড সিঙ্ক (Firestore-এ base64 টুকরো করে; Spark প্ল্যানে চলে)
   - ফাইল তৈরি হলে ক্লাউডে আপলোড; ডিলিট করলে লোকাল + ক্লাউড দুই জায়গা থেকেই মোছে
   - নতুন ডিভাইসে লগইন করলে ক্লাউড থেকে নেমে আসে; অন্য ডিভাইস/অ্যাডমিন মুছলে এখানেও মোছে
   - সীমা: প্রতি ইউজারে সর্বোচ্চ ১০টি ফাইল, লোকালে ৩০ দিন ও ক্লাউডে ৭ দিন পর অটো-মোছা, প্রতিটি সর্বোচ্চ ৩ MB
   - ৭ দিনের পুরনো ফাইল ক্লাউড থেকে সরে, লোকালে থাকে (অন্য ডিভাইসে লাগলে ডাটা মাইগ্রেশন)
   ====================================================================== */
(function () {
  'use strict';
  if (!window.FS) return;
  var FS = window.FS, add0 = FS.add, del0 = FS.del, clr0 = FS.clear;
  var DAY = 864e5, KEEP_DAYS = 30, CLOUD_DAYS = 7, MAX_FILES = 10, MAX_BYTES = 3 * 1048576, PART = 700000;
  var PK = 'fq_pending', SK = 'fq_seen';     // 'itqa' দিয়ে শুরু নয়, তাই এই দুটো কী নিজে সিঙ্ক হয় না
  function C() { return window.ITQA_CLOUD; }
  function ready() { var c = C(); return !!(c && c.ready); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function log(ev, d) { try { if (ready()) C().log(ev, d); } catch (e) {} }
  var Q = Promise.resolve();
  function enq(fn) { var p = Q.then(fn); Q = p.catch(function () {}); return p; }

  function fcol() { var c = C(); return c.M.fs.collection(c.fdb, 'users', c.uid, 'files'); }
  function pcol(id) { var c = C(); return c.M.fs.collection(c.fdb, 'users', c.uid, 'files', id, 'parts'); }
  function fdoc(id) { var c = C(); return c.M.fs.doc(c.fdb, 'users', c.uid, 'files', id); }
  function pdoc(id, i) { var c = C(); return c.M.fs.doc(c.fdb, 'users', c.uid, 'files', id, 'parts', String(i)); }
  function fid(name) { return C().enc(name).slice(0, 150); }
  /* read বাঁচানো: files collection-এ listener নয়, একটা ছোট meta doc */
  function mref() { var c = C(); return c.M.fs.doc(c.fdb, 'users', c.uid, 'meta', 'files'); }
  function myDev() { try { return localStorage.getItem('itqa_sync_dev') || ''; } catch (e) { return ''; } }
  /* meta doc-এ ফাইলের তালিকা (manifest) থাকে: ছোট বদলে পুরো files
     collection না টেনে শুধু বদলানো ফাইলের টুকরোগুলোই নামে।
     filesT !== t হলে manifest পুরোনো (পুরোনো code লিখেছে) → একবার list টানা হয়। */
  var MK = 'fq_manifest';
  function manGet() { var m = jget(MK, null); return (m && m.files && typeof m.files === 'object') ? m : null; }
  function manSet(files, t) { jset(MK, { t: t || 0, files: files || {} }); }
  var bumpT = null;
  function bumpMeta() {
    clearTimeout(bumpT);
    bumpT = setTimeout(function () {
      if (!ready()) return;
      var t = Date.now(), m = manGet();
      var payload = { t: t, dev: myDev() };
      if (m) { payload.files = m.files; payload.filesT = t; manSet(m.files, t); }
      C().M.fs.setDoc(mref(), payload, { merge: true }).catch(function () {});
    }, 1500);
  }

  function toB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); res(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function fromB64(b64, type) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n), i;
    for (i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: type || 'application/octet-stream' });
  }

  /* ---------- ক্লাউড অপারেশন ---------- */
  async function cdel(id) {                       // একটি ফাইলের মেটা + সব টুকরো একসাথে মোছা
    var c = C(), fs = c.M.fs, m = manGet(), name = null, known = null, k;
    if (m) for (k in m.files) if (m.files[k].id === id) { name = k; known = m.files[k]; break; }
    var b = fs.writeBatch(c.fdb), i;
    b.delete(fdoc(id));
    if (known && known.n) { for (i = 0; i < known.n; i++) b.delete(pdoc(id, i)); }   // টুকরোর সংখ্যা জানা থাকলে list টানতে হয় না
    else { var snap = await fs.getDocs(pcol(id)); snap.forEach(function (d) { b.delete(d.ref); }); }
    await b.commit();
    if (m && name) { delete m.files[name]; manSet(m.files, m.t); }
    bumpMeta();
  }
  async function cdelAll() {
    var m = manGet(), ids = [], k;
    if (m && Object.keys(m.files).length) { for (k in m.files) ids.push(m.files[k].id); }
    else { var snap = await C().M.fs.getDocs(fcol()); snap.forEach(function (d) { ids.push(d.id); }); }
    for (var i = 0; i < ids.length; i++) await cdel(ids[i]);
    manSet({}, (manGet() || {}).t || 0); bumpMeta();
  }
  async function upload(blob, name, type) {
    var c = C(), fs = c.M.fs, id = fid(name), b64 = await toB64(blob), parts = [], i;
    for (i = 0; i < b64.length; i += PART) parts.push(b64.slice(i, i + PART));
    var m0 = manGet(), knownN = (m0 && m0.files[name]) ? m0.files[name].n : 0, extra = [];
    if (knownN) { for (i = parts.length; i < knownN; i++) extra.push(pdoc(id, i)); }
    else { var old = await fs.getDocs(pcol(id)); old.forEach(function (d) { if (+d.id >= parts.length) extra.push(d.ref); }); }
    for (i = 0; i < parts.length; i += 4) {
      var b = fs.writeBatch(c.fdb);
      parts.slice(i, i + 4).forEach(function (v, j) { b.set(pdoc(id, i + j), { i: i + j, v: v }); });
      await b.commit();
    }
    var ts = Date.now(), b2 = fs.writeBatch(c.fdb);
    b2.set(fdoc(id), { name: name, type: type || '', size: blob.size || 0, ts: ts, n: parts.length });
    extra.forEach(function (r) { b2.delete(r); });
    await b2.commit();
    var m = manGet() || { t: 0, files: {} };
    m.files[name] = { id: id, name: name, type: type || '', size: blob.size || 0, ts: ts, n: parts.length };
    manSet(m.files, m.t);
    bumpMeta();
    return ts;
  }
  async function download(R) {
    var snap = await C().M.fs.getDocs(pcol(R.id)), a = [], s = '', i;
    snap.forEach(function (d) { var x = d.data(); a[+x.i] = x.v; });
    for (i = 0; i < (R.n || a.length); i++) { if (typeof a[i] !== 'string') throw new Error('part missing'); s += a[i]; }
    return fromB64(s, R.type);
  }
  async function localTs(name) { var a = await FS.list(), i; for (i = 0; i < a.length; i++) if (a[i].name === name) return a[i].ts; return 0; }

  /* ---------- অপেক্ষমাণ মোছা (অফলাইনে মুছলে পরে ক্লাউড থেকেও যাবে) ---------- */
  function addPend(name) { var p = jget(PK, {}); p.names = p.names || []; if (name === true) p.all = true; else if (p.names.indexOf(name) < 0) p.names.push(name); jset(PK, p); }
  function donePend(name) { var p = jget(PK, {}); if (name === true) delete p.all; else p.names = (p.names || []).filter(function (x) { return x !== name; }); if (p.all || (p.names && p.names.length)) jset(PK, p); else localStorage.removeItem(PK); }

  /* ---------- সিঙ্ক ---------- */
  var lastSyncRun = 0;
  async function syncRun(manFiles, manT) {
    if (!ready()) return;
    if (!manFiles && Date.now() - lastSyncRun < 60000) return;
    lastSyncRun = Date.now();
    var c = C(), fs = c.M.fs, pend = jget(PK, {}), seen = jget(SK, {}), now = Date.now(), i, n;
    if (pend.all) { await cdelAll(); donePend(true); }
    for (i = 0; i < (pend.names || []).length; i++) { await cdel(fid(pend.names[i])); donePend(pend.names[i]); }
    /* ফাইলের তালিকা: manifest থাকলে collection টানা হয় না (০ read),
       না থাকলে/পুরোনো হলে একবার list টেনে manifest বসানো হয় */
    var cloud = null;
    if (manFiles && typeof manFiles === 'object') { cloud = manFiles; manSet(cloud, manT || 0); }
    else {
      var cached = manGet(), metaOk = false;
      try {
        var ms = await fs.getDoc(mref());
        if (ms.exists()) {
          var md = ms.data() || {};
          if (md.files && typeof md.files === 'object' && md.filesT && md.filesT === md.t) { cloud = md.files; manSet(cloud, md.t); metaOk = true; }
          else if (cached && md.t && cached.t >= md.t) { cloud = cached.files; metaOk = true; }
        } else if (cached) { cloud = cached.files; metaOk = true; }
      } catch (e) {}
      if (!metaOk) {
        var snap = await fs.getDocs(fcol()); cloud = {};
        snap.forEach(function (d) { var x = d.data(); if (x && typeof x.name === 'string') cloud[x.name] = { id: d.id, name: x.name, type: x.type, size: x.size, ts: +x.ts || 0, n: x.n }; });
        manSet(cloud, (cached || {}).t || 0); bumpMeta();
      }
    }
    var loc = {}; (await FS.list()).forEach(function (r) { loc[r.name] = r; });

    // রিটেনশন: ৩০ দিন পার বা ১০টির বেশি হলে পুরনোগুলো দুই জায়গা থেকেই মোছা
    var all = {}, k; for (k in loc) all[k] = 1; for (k in cloud) all[k] = 1;
    var list = Object.keys(all).map(function (nm) { return { n: nm, ts: (loc[nm] ? loc[nm].ts : cloud[nm].ts) || 0 }; }).sort(function (a, b) { return b.ts - a.ts; });
    for (i = 0; i < list.length; i++) {
      n = list[i].n;
      if (now - list[i].ts > KEEP_DAYS * DAY || i >= MAX_FILES) {
        if (cloud[n]) { await cdel(cloud[n].id); delete cloud[n]; }
        if (loc[n]) { await del0.call(FS, loc[n].id); delete loc[n]; }
        delete seen[n];
      }
    }

    var names = {}; for (k in loc) names[k] = 1; for (k in cloud) names[k] = 1;
    var keys = Object.keys(names);
    for (i = 0; i < keys.length; i++) {
      n = keys[i]; var L = loc[n], R = cloud[n], rec = seen[n], act = '';
      if (L && R) {
        var lc = !rec || L.ts !== rec.l, cc = !rec || R.ts !== rec.c;
        if (lc && !cc) act = 'up'; else if (cc && !lc) act = 'down'; else if (lc && cc) act = L.ts >= R.ts ? 'up' : 'down';
      } else if (L && !R) {
        if (rec && L.ts === rec.l) act = (now - L.ts > CLOUD_DAYS * DAY) ? '' : 'rm';   // ৭ দিনের পুরনো হলে মেয়াদ-শেষ ধরে লোকালে রাখা; নইলে অন্য ডিভাইস/অ্যাডমিন মুছেছে → এখানেও মুছবে
        else act = 'up';
      } else act = 'down';
      if (act === 'up' && L && now - (L.ts || 0) > CLOUD_DAYS * DAY) act = '';          // ৭ দিনের পুরনো ফাইল ক্লাউডে তোলা হয় না
      try {
        if (act === 'up') {
          if ((L.size || (L.blob && L.blob.size) || 0) > MAX_BYTES) continue;
          var ts = await upload(L.blob, n, L.type); seen[n] = { c: ts, l: L.ts };
        } else if (act === 'down') {
          var blob = await download(R); await add0.call(FS, blob, n, R.type, R.ts);
          seen[n] = { c: R.ts, l: await localTs(n) };
        } else if (act === 'rm') { await del0.call(FS, L.id); delete seen[n]; }
      } catch (e) {}
    }
    // ক্লাউডে ৭ দিনের বেশি পুরনো ফাইল মোছা (ওপরে নতুন ডিভাইস আগে নামিয়ে নিয়েছে; লোকাল ফাইল অক্ষুণ্ণ)
    for (k in cloud) { if (now - (cloud[k].ts || 0) > CLOUD_DAYS * DAY) { try { await cdel(cloud[k].id); } catch (e) {} } }
    jset(SK, seen);
  }

  /* ---------- FS-এ হুক ---------- */
  FS.add = function (blob, name, type) {
    var p = add0.apply(this, arguments); name = String(name || 'file');
    if (!FS._mute && blob && (blob.size || 0) <= MAX_BYTES) {
      Promise.resolve(p).then(function () {
        if (!ready()) return;
        return enq(async function () {
          var ts = await upload(blob, name, type || blob.type || ''), seen = jget(SK, {});
          seen[name] = { c: ts, l: await localTs(name) }; jset(SK, seen);
          log('file_upload', name + ' (' + Math.round((blob.size || 0) / 1024) + ' KB)');
        });
      }).catch(function () {});
    }
    return p;
  };
  FS.del = function (id) {
    var self = this;
    return FS.list().then(function (a) { var r = a.filter(function (x) { return x.id === id; })[0]; return r && r.name; }, function () { return null; })
      .then(function (nm) {
        return del0.call(self, id).then(function (res) {
          if (nm) {
            var seen = jget(SK, {}); delete seen[nm]; jset(SK, seen);
            addPend(nm); log('file_delete', nm);
            if (ready()) enq(function () { return cdel(fid(nm)); }).then(function () { donePend(nm); }, function () {});
          }
          return res;
        });
      });
  };
  FS.clear = function () {
    var self = this;
    return FS.count().then(function (n) { return n || 0; }, function () { return 0; }).then(function (cnt) {
      return clr0.call(self).then(function (res) {
        jset(SK, {}); addPend(true); log('file_clear', cnt + ' ফাইল');
        if (ready()) enq(cdelAll).then(function () { donePend(true); }, function () {});
        return res;
      });
    });
  };

  /* ---------- লাইভ লিসেনার: অন্য ডিভাইস/অ্যাডমিনের পরিবর্তন সাথে সাথে ---------- */
  var unsub = null, deb = null;
  function watch() {
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    if (!ready()) return;
    var first = true;
    unsub = C().M.fs.onSnapshot(mref(), function (snap) {
      if (first) { first = false; return; }
      if (!snap.exists() || (snap.data() || {}).dev === myDev()) return;
      var md = snap.data() || {};
      var man = (md.files && typeof md.files === 'object' && md.filesT === md.t) ? md.files : null;
      clearTimeout(deb); deb = setTimeout(function () { enq(function () { return syncRun(man, md.t); }).catch(function () {}); }, 1500);
    }, function () {});
  }
  window.addEventListener('itqa-auth', function () { watch(); if (ready()) enq(syncRun).catch(function () {}); });
  window.addEventListener('online', function () { enq(syncRun).catch(function () {}); });
  window.FSsync = {
    run: function () { return enq(syncRun); },
    wipeLocal: async function () { var n = 0; try { n = await FS.count(); } catch (e) {} await clr0.call(FS); jset(SK, {}); localStorage.removeItem(PK); return n; }
  };
})();
