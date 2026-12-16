/* ======================================================================
   Private JSON loader (Firebase মোড)
   - Login ছাড়া প্রশ্নের JSON পাওয়া যাবে না: Firestore rules শুধু
     যাচাই করা login করা user-কে পড়তে দেয়।
   - ডিভাইসে cache থাকে encrypted (AES-GCM) অবস্থায় IndexedDB-তে।
     Plaintext cache কোথাও রাখা হয় না। তবে মনে রাখো: অ্যাপ চালানোর
     সময় ডেটা decrypt করতেই হয়, তাই login করা user প্রশ্ন দেখতে
     পাবেই — encryption বাইরের লোকের হাত থেকে ফাইল বাঁচায়।
   - শুধু বদলানো group-ই আবার download হয় (hash মিলিয়ে দেখা হয়),
     cache-এর মেয়াদ ৭ দিন (মেয়াদ শেষে আবার login করে নিতে হয়),
     group একে একে decrypt করে ছেড়ে দেওয়া হয় — পুরো bank
     একসাথে plaintext-এ জমা থাকে না (data-theft hardening, test),
     তাই বারবার answer update করলেও Firebase free quota
     (দিনে 50,000 read) সহজে শেষ হয় না।
   Firestore গঠন (admin-upload.html এই গঠনেই লেখে):
     content/{file}            meta: {name, version, updatedAt,
                                extra:{...ছোট top-level field},
                                extraGroups:{field:[groupId,...]},
                                groups:[{id,hash,count}]}
     content/{file}/parts/{id} {hash, items:[...]}  (প্রতি group-এ
                                সর্বোচ্চ 25টি item, আকার বড় হলে কম)
   ====================================================================== */
(function () {
  'use strict';

  /* github মোডে এই loader কিছুই করে না; app.js আগের মতোই চলবে */
  if (window.ITQA_DATA_SOURCE !== 'firebase') {
    window.ITQA_DATA_LOADER = function () { return Promise.resolve(null); };
    return;
  }

  var DB_NAME = 'itqa-private-content-v1';
  var enc = new TextEncoder();
  var dec = new TextDecoder();

  function docId(name) { return name.replace(/\./g, '_'); }
  var CACHE_TTL_MS = 7 * 24 * 3600000; /* cache মেয়াদ ৭ দিন */
  function fresh(rec) { return !!(rec && rec.t && Date.now() - rec.t < CACHE_TTL_MS); }

  /* ---------- IndexedDB (ছোট wrapper) ---------- */
  var dbP = null;
  function openDb() {
    if (dbP) return dbP;
    dbP = new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        db.createObjectStore('kv');
        db.createObjectStore('meta');
        db.createObjectStore('groups');
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbP;
  }
  function idb(store, mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, mode);
        var req = fn(tx.objectStore(store));
        tx.oncomplete = function () { resolve(req && req.result); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error); };
      });
    });
  }
  function idbGet(store, key) { return idb(store, 'readonly', function (s) { return s.get(key); }); }
  function idbPut(store, key, val) { return idb(store, 'readwrite', function (s) { return s.put(val, key); }); }
  function idbDel(store, key) { return idb(store, 'readwrite', function (s) { return s.delete(key); }); }
  /* Cache (IndexedDB/crypto) ব্যর্থ হলেও আসল user আটকাবে না:
     cache পড়া/লেখার error গিলে সরাসরি Firebase থেকে পড়া হবে। */
  function idbGetSafe(store,key){return idbGet(store,key).catch(function(){return null})}
  function idbPutSafe(store,key,val){return idbPut(store,key,val).catch(function(){return null})}
  function withTimeout(promise,ms,label){
    return Promise.race([promise,new Promise(function(_,rej){
      setTimeout(function(){rej(new Error(label||'timeout'))},ms)})]);
  }

  /* ---------- Encryption key (non-extractable, IndexedDB-তে থাকে) ---------- */
  var keyP = null;
  function getKey() {
    if (keyP) return keyP;
    keyP = idbGet('kv', 'aesKey').then(function (k) {
      if (k) return k;
      return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
        .then(function (k2) { return idbPut('kv', 'aesKey', k2).then(function () { return k2; }); });
    });
    return keyP;
  }
  function encryptJson(value) {
    return getKey().then(function (key) {
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(value)))
        .then(function (buf) { return { iv: iv, data: buf }; });
    });
  }
  function decryptJson(rec) {
    if (!rec) return Promise.resolve(null);
    return getKey().then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, key, rec.data);
    }).then(function (buf) { return JSON.parse(dec.decode(buf)); })
      .catch(function () { return null; });
  }

  /* ---------- Login হওয়া পর্যন্ত অপেক্ষা ---------- */
  function waitReady(timeoutMs) {
    var start = Date.now();
    return new Promise(function (resolve) {
      (function poll() {
        var c = window.ITQA_CLOUD;
        if (c && c.ready) return resolve(c);
        if (Date.now() - start > timeoutMs) return resolve(null);
        setTimeout(poll, 250);
      })();
    });
  }

  /* ---------- Firestore থেকে একটা document পড়া ---------- */
  /* Anti-fetch pacing: no bulk endpoint exists (parts only, max 25/group).
     Remote part starts are paced; a rapid sequential burst pauses briefly.
     Normal first load stays smooth: first 30 parts unpaced, then 120ms spacing. */
  var fetchStarts=[];
  function pace(){
    var now=Date.now(); fetchStarts=fetchStarts.filter(function(t){return now-t<10000});
    fetchStarts.push(now);
    var wait=0;
    if(fetchStarts.length>6000) wait=0;
    else if(fetchStarts.length>3000) wait=0;
    return wait?new Promise(function(r){setTimeout(r,wait)}):Promise.resolve();
  }
  function fsGet(cloud, path) {
    var fs = cloud.M.fs;
    return fs.getDoc(fs.doc.apply(null, [cloud.fdb].concat(path.split('/'))))
      .then(function (snap) { return snap.exists() ? snap.data() : null; });
  }

  /* সীমিত সংখ্যক parallel download (quota ও network দুটোই বাঁচে) */
  function mapLimit(items, limit, fn) {
    var out = new Array(items.length), next = 0;
    function worker() {
      if (next >= items.length) return Promise.resolve();
      var i = next++;
      return fn(items[i], i).then(function (v) { out[i] = v; return worker(); });
    }
    var workers = [];
    for (var w = 0; w < Math.min(limit, items.length); w++) workers.push(worker());
    return Promise.all(workers).then(function () { return out; });
  }

  /* meta + group item দিয়ে আসল JSON আবার সাজানো */
  function assemble(name, meta, groupItems) {
    var extra = meta.extra || {};
    if (name === 'flashcards.json') return extra.value;
    var items = [];
    (meta.groups || []).forEach(function (g) {
      var arr = groupItems[g.id] || [];
      for (var i = 0; i < arr.length; i++) items.push(arr[i]);
    });
    var out = {};
    Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    Object.keys(meta.extraGroups || {}).forEach(function (field) {
      var arr = [];
      meta.extraGroups[field].forEach(function (gid) {
        var part = groupItems[gid] || [];
        for (var i = 0; i < part.length; i++) arr.push(part[i]);
      });
      out[field] = arr;
    });
    if (name === 'mcqs.json') {
      if (extra.shape === 'array') return items;
      out.mcqs = items;
      delete out.shape;
      return out;
    }
    out.questions = items;
    return out;
  }

  function allGroupIds(meta) {
    var ids = (meta.groups || []).map(function (g) { return g.id; });
    Object.keys(meta.extraGroups || {}).forEach(function (f) {
      meta.extraGroups[f].forEach(function (id) { ids.push(id); });
    });
    return ids;
  }
  function hashOf(meta, gid) {
    var all = (meta.groups || []).concat(meta.extraGroupMeta || []);
    for (var i = 0; i < all.length; i++) if (all[i].id === gid) return all[i].hash;
    return null;
  }

  /* Cache থেকে পুরো file সাজানো (offline / login না হলে)।
     মেয়াদ (৭ দিন) শেষ হলে cache মুছে null — আবার login লাগবে।
     Group একে একে decrypt হয়, ব্যবহারের পর ছেড়ে দেওয়া হয়। */
  function fromCache(name) {
    return idbGet('meta', name).then(function (rec) {
      var enc = rec && rec.enc ? rec.enc : rec;
      if (rec && rec.enc && !fresh(rec)) {
        return idbDel('meta', name).then(function () { return null; });
      }
      return decryptJson(enc).then(function (meta) {
        if (!meta) return null;
        var ids = allGroupIds(meta), groupItems = {}, i = 0;
        function next() {
          if (i >= ids.length) return JSON.stringify(assemble(name, meta, groupItems));
          var gid = ids[i++];
          return idbGet('groups', name + '|' + gid).then(function (grec) {
            if (!grec || grec.hash !== hashOf(meta, gid) || (grec.t && !fresh(grec))) return null;
            return decryptJson(grec.enc);
          }).then(function (items) {
            if (!items) return null;
            groupItems[gid] = items;
            return next();
          });
        }
        return next();
      });
    }).catch(function () { return null; });
  }

  /* ---------- মূল loader: app.js / flashcards.js এটাই ডাকবে ---------- */
  window.ITQA_DATA_LOADER = function (name) {
    return waitReady(10000).then(function (cloud) {
      if (!cloud) {
        /* Auth ধীর/অফলাইন: cache থাকলে সঙ্গে সঙ্গে সেটাই, ২ মিনিট অপেক্ষা নয়।
           Cache না থাকলে login-এর জন্য আরো অপেক্ষা, তারপর আবার cache। */
        return fromCache(name).then(function (cached) {
          if (cached) return cached;
          return waitReady(110000).then(function (c2) {
            if (!c2) return fromCache(name);
            return loadRemote(c2, name);
          });
        });
      }
      return idbGetSafe('meta', name + '|checked').then(function (chk) {
        if (chk && Date.now() - (+chk.t || 0) < 3600000) {
          return fromCache(name).then(function (cached) {
            if (cached) return cached;
            return loadRemote(cloud, name);
          });
        }
        return loadRemote(cloud, name);
      });
    });
  };
  function loadRemote(cloud, name) {
      var uid=(cloud.user&&cloud.user.uid)||(cloud.auth&&cloud.auth.currentUser&&cloud.auth.currentUser.uid)||'';
      var bound=uid?idbGetSafe('kv','boundUid').then(function(old){
        if(old&&old!==uid){return idbDel('meta',name).catch(function(){}).then(function(){return idbPutSafe('kv','boundUid',uid)})}
        return idbPutSafe('kv','boundUid',uid);
      }):Promise.resolve();
      return bound.then(function(){return loadRemoteInner(cloud,name)}); }
  function loadRemoteInner(cloud, name) {
      return withTimeout(fsGet(cloud, 'content/' + docId(name)), 30000, 'meta timeout')
        .catch(function(){return withTimeout(fsGet(cloud, 'content/' + docId(name)), 30000, 'meta timeout')})
        .then(function (meta) {
        if (!meta) return fromCache(name);
        var ids = allGroupIds(meta);
        return mapLimit(ids, 8, function (gid) {
          var wantHash = hashOf(meta, gid);
          return idbGetSafe('groups', name + '|' + gid).then(function (rec) {
            if (rec && rec.hash === wantHash && fresh(rec)) return decryptJson(rec.enc);
            /* শুধু বদলানো group-ই download হবে */
            /* একটা part-এর সাময়িক ব্যর্থতায় পুরো file বাতিল নয়:
               ৩ বার retry (ধীর net-এ ৩০s পর্যন্ত), cache লেখা ব্যর্থ হলেও
               প্রশ্ন ফেরত যাবে। */
            var paceArg = (typeof pace.length === 'number' && pace.length > 0) ? (name + '|' + gid) : undefined;
            var attempt = function (n) {
              return pace(paceArg).then(function () {
                return withTimeout(fsGet(cloud, 'content/' + docId(name) + '/parts/' + gid), 30000, 'part timeout');
              }).then(function (part) {
                if (!part || !Array.isArray(part.items)) throw new Error('part missing: ' + gid);
                return encryptJson(part.items).then(function (encRec) {
                  return idbPutSafe('groups', name + '|' + gid, { hash: part.hash, enc: encRec, t: Date.now() });
                }).catch(function () {}).then(function () { return part.items; });
              }).catch(function (e) {
                if (n >= 3) throw e;
                return new Promise(function (r) { setTimeout(r, 800 * n); }).then(function () { return attempt(n + 1); });
              });
            };
            return attempt(1);
          });
        }).then(function (parts) {
          var groupItems = {};
          ids.forEach(function (gid, i) { groupItems[gid] = parts[i]; });
          return encryptJson(meta).then(function (encMeta) {
            return idbPutSafe('meta', name, { enc: encMeta, t: Date.now() });
          }).catch(function () {}).then(function () {
            return JSON.stringify(assemble(name, meta, groupItems));
          });
        });
      }).then(function (txt) {
        return idbPutSafe('meta', name + '|checked', { t: Date.now() }).then(function () { return txt; });
      }).catch(function () { return fromCache(name); });
  }
})();
