/* ======================================================================
   ডেটা রিটেনশন (লোকাল + ক্লাউড একই নিয়মে)
   - স্টার / রিভিশন / দুর্বল / রিড / নেক্সট রিড / MCQ স্টার ও ফলাফল: প্রতিটি আইটেম শেষ পরিবর্তনের ৩০ দিন পর লোকাল থেকে মুছে যায়
   - ক্লাউড (Firestore): নেক্সট রিড বাদে বাকি সব ডেটা সর্বোচ্চ ৭ দিন থাকে; ৭ দিন পর শুধু ক্লাউড থেকে সরে, লোকালে ৩০ দিন থাকে
   - ৭ দিনের পরের ডেটা অন্য ডিভাইসে লাগলে "ডাটা মাইগ্রেশন" (authSync স্ক্রিপ্টে)
   - Reminisce: শুধু আজকের দিন; রাত ১২টায় Day by day-তে যায় (অ্যাপের নিজস্ব কোড), Day by day ৭ দিন
   - এক্সাম রিপোর্ট: সর্বোচ্চ ১০টি, নতুন হলে সবচেয়ে পুরনোটা বাদ
   - ইউজার CSV এক্সপোর্ট করতে পারে
   ====================================================================== */
(function () {
  'use strict';
  var LS = window.localStorage, SP = Storage.prototype;
  var rawSet = SP.setItem, rawRem = SP.removeItem, rawGet = SP.getItem;
  var DAY = 864e5, TTL_DAYS = 30, TKEY = 'itqa_ttl', MKEY = 'itqa_sync_meta';
  var CLOUD_DAYS = 7, NRK = { itqa_nr: 1, itqa_nr_on: 1, itqa_nr_sort: 1 };   // নেক্সট রিড ক্লাউডেও ৩০ দিন
  var FIELDS = ['read', 'star', 'rev', 'dis', 'rtag', 'time', 'lastRead'];
  var NAMES = FIELDS.map(function (f) { return 'itqa.' + f; }).concat(['itqa_nr', 'itqa_mcqstar', 'itqa_mcqdone']);
  function storeKey(n) { return n.indexOf('itqa.') === 0 ? 'itqa' : n; }
  function namesOf(k) { return NAMES.filter(function (n) { return storeKey(n) === k; }); }
  function tracked(k) { return k === 'itqa' || k === 'itqa_nr' || k === 'itqa_mcqstar' || k === 'itqa_mcqdone'; }
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function jparse(s) { try { var v = JSON.parse(s); return isObj(v) ? v : null; } catch (e) { return null; } }
  function jget(k) { var s = null; try { s = rawGet.call(LS, k); } catch (e) {} return jparse(s); }
  function bucketOf(n, whole) { if (!isObj(whole)) return {}; return n.indexOf('itqa.') === 0 ? (isObj(whole[n.slice(5)]) ? whole[n.slice(5)] : {}) : whole; }

  var TTL = jget(TKEY) || {};     // { bucket: { id: শেষ পরিবর্তনের সময় } }
  var SNAP = {};                  // bucket -> { id: JSON } (পরিবর্তন ধরার জন্য)

  function init() {
    var now = Date.now(), changed = false;
    NAMES.forEach(function (n) {
      var m = bucketOf(n, jget(storeKey(n))), t = TTL[n] = isObj(TTL[n]) ? TTL[n] : {}, s = SNAP[n] = {};
      Object.keys(m).forEach(function (id) {
        s[id] = JSON.stringify(m[id]);
        if (!(+t[id] > 0)) { t[id] = (n === 'itqa_nr' && m[id] && +m[id].t > 0) ? +m[id].t : now; changed = true; }
      });
      Object.keys(t).forEach(function (id) { if (!(id in m)) { delete t[id]; changed = true; } });
    });
    return changed;
  }

  /* মেয়াদ শেষ আইটেম মুছে ফেলা (অ্যাপ ডেটা পড়ার আগেই চলে) */
  function prune() {
    var now = Date.now(), cut = TTL_DAYS * DAY, touched = {}, whole = {};
    NAMES.forEach(function (n) {
      var k = storeKey(n), t = TTL[n] || {}, w = whole[k] || (whole[k] = jget(k)), m;
      if (!w) return;
      m = n.indexOf('itqa.') === 0 ? w[n.slice(5)] : w;
      if (!isObj(m)) return;
      Object.keys(t).forEach(function (id) {
        if (now - t[id] > cut) { delete m[id]; delete t[id]; delete SNAP[n][id]; touched[k] = 1; }
      });
    });
    Object.keys(touched).forEach(function (k) { rawSet.call(LS, k, JSON.stringify(whole[k])); });
    return Object.keys(touched);
  }

  function writeTTL(chain) { var v = JSON.stringify(TTL); if (chain) LS.setItem(TKEY, v); else rawSet.call(LS, TKEY, v); }
  function markMeta(keys) {      // লগইন করা ডিভাইসে: ক্লাউডে এই পরিবর্তন যাবে, পুরনো ডেটা ফিরে আসবে না
    try {
      var m = jparse(rawGet.call(LS, MKEY)); if (!m || !m.uid) return;
      var now = Date.now(); m.mod = m.mod || {}; m.dirty = m.dirty || {};
      keys.forEach(function (k) { m.mod[k] = now; m.dirty[k] = 1; if (m.del) delete m.del[k]; });
      rawSet.call(LS, MKEY, JSON.stringify(m));
    } catch (e) {}
  }

  var changed0 = init(), pruned = prune();
  if (changed0 || pruned.length) { writeTTL(false); markMeta(pruned.concat([TKEY])); }

  /* চলমান অবস্থায় প্রতিটি লেখায় নতুন/বদলানো আইটেমের সময় বসানো */
  var saveT = null;
  function saveSoon() { clearTimeout(saveT); saveT = setTimeout(function () { writeTTL(true); }, 600); }
  function onWrite(k, v) {
    var whole = jparse(v), now = Date.now(), dirty = false;
    namesOf(k).forEach(function (n) {
      var m = bucketOf(n, whole), t = TTL[n] = TTL[n] || {}, s = SNAP[n] = SNAP[n] || {}, ns = {};
      Object.keys(m).forEach(function (id) {
        var sv = JSON.stringify(m[id]); ns[id] = sv;
        if (s[id] !== sv || !(+t[id] > 0)) { t[id] = (s[id] === undefined && n === 'itqa_nr' && m[id] && +m[id].t > 0) ? +m[id].t : now; dirty = true; }
      });
      Object.keys(t).forEach(function (id) { if (!(id in m)) { delete t[id]; dirty = true; } });
      SNAP[n] = ns;
    });
    if (dirty) saveSoon();
  }
  SP.setItem = function (k, v) {
    rawSet.call(this, k, v);
    if (this === LS && tracked(k)) { try { onWrite(k, v); } catch (e) {} }
  };
  SP.removeItem = function (k) {
    rawRem.call(this, k);
    if (this === LS && tracked(k)) { try { onWrite(k, 'null'); } catch (e) {} }
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && saveT) { clearTimeout(saveT); saveT = null; writeTTL(true); } });
  window.addEventListener('pagehide', function () { if (saveT) { clearTimeout(saveT); saveT = null; writeTTL(true); } });

  /* ---------------- CSV এক্সপোর্ট ---------------- */
  function cell(v) { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function dstr(ts) { if (!(+ts > 0)) return ''; var d = new Date(+ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function exportCSV() {
    var wq = {}, mq = {};
    try { if (typeof DB !== 'undefined') DB.forEach(function (x) { wq[x.id] = x; }); } catch (e) {}
    try { if (typeof MCQ_DB !== 'undefined') MCQ_DB.forEach(function (x) { mq[x.id] = x; }); } catch (e) {}
    var rows = [['category', 'date', 'id', 'chapter', 'question', 'value']];
    function add(cat, date, id, bank, val) { var q = bank[id] || {}; rows.push([cat, date, id, q.chapter || '', q.q || '', val == null ? '' : val]); }
    var S = jget('itqa') || {};
    function each(n, f) { var m = bucketOf(n, n.indexOf('itqa.') === 0 ? S : jget(storeKey(n))), t = TTL[n] || {}; Object.keys(m).forEach(function (id) { f(id, m[id], dstr(t[id])); }); }
    each('itqa.star', function (id, v, d) { add('star', d, id, wq, v); });
    each('itqa.rev', function (id, v, d) { add('revision', d, id, wq, ((S.rtag || {})[id] || []).join('|')); });
    each('itqa.dis', function (id, v, d) { add('weak_dismissed', d, id, wq, ''); });
    each('itqa.read', function (id, v, d) { add('read', d, id, wq, (S.time || {})[id] || ''); });
    each('itqa_nr', function (id, v, d) { add('next_read', dstr(v && v.t) || d, id, mq, v && v.w); });
    each('itqa_mcqstar', function (id, v, d) { add('mcq_star', d, id, mq, v); });
    each('itqa_mcqdone', function (id, v, d) { add('mcq_result', d, id, mq, v === 1 ? 'correct' : v === 2 ? 'wrong' : 'skipped'); });
    var rem = jget('itqa_reminisce');
    if (rem && Array.isArray(rem.entries)) rem.entries.forEach(function (e) { if (e && e.id) add('reminisce_today', rem.date, e.id, wq, e.seconds); });
    var dtd = jget('itqa_dtd') || {};
    Object.keys(dtd).sort().forEach(function (day) { (dtd[day] || []).forEach(function (id) { add('day_by_day', day, id, wq, ''); }); });
    var rp = []; try { rp = JSON.parse(rawGet.call(LS, 'itqa_sa_reports') || '[]') || []; } catch (e) {}
    rp.forEach(function (r) { rows.push(['exam_report', dstr(r.ts), r.id || '', '', 'level ' + (r.lv + 1) + ', questions ' + r.n, (r.score != null ? r.score : '') + '/' + (r.total != null ? r.total : '') + (r.passed ? ' passed' : ' failed')]); });
    try { if (window.ITQA_CLOUD && window.ITQA_CLOUD.ready) window.ITQA_CLOUD.log('csv_export'); } catch (e) {}
    var csv = '\ufeff' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'itqa-data-' + dstr(Date.now()) + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function addBtn() {
    var row = document.getElementById('acctRow'), ref = document.getElementById('acctSync');
    if (!row || !ref || document.getElementById('acctCsv')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = ref.className; b.id = 'acctCsv'; b.textContent = '⬇ CSV';
    b.onclick = exportCSV; ref.parentNode.insertBefore(b, ref.nextSibling);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();

  /* ---------------- ক্লাউড রিটেনশন (ক্লাউডে ৭ দিন, নেক্সট রিড ৩০ দিন; লোকালে ৩০ দিন) ---------------- */
  function cdays(k) { return NRK[k] ? TTL_DAYS : CLOUD_DAYS; }
  /* ক্লাউডে যে অংশটুকু থাকবে (JSON স্ট্রিং); পুরোটাই মেয়াদোত্তীর্ণ হলে null */
  function cloudView(k, v, mod) {
    var now = Date.now(), o;
    if (typeof v !== 'string') return null;
    if (k === TKEY) {
      o = jparse(v); if (!o) return v;
      Object.keys(o).forEach(function (n) { if (!isObj(o[n])) return; Object.keys(o[n]).forEach(function (id) { if (now - o[n][id] > cdays(n) * DAY) delete o[n][id]; }); });
      return JSON.stringify(o);
    }
    if (tracked(k)) {
      o = jparse(v); if (!o) return v;
      namesOf(k).forEach(function (n) {
        var t = TTL[n] || {}, m = n.indexOf('itqa.') === 0 ? o[n.slice(5)] : o;
        if (!isObj(m)) return;
        Object.keys(m).forEach(function (id) { if (+t[id] > 0 && now - t[id] > cdays(n) * DAY) delete m[id]; });
      });
      return JSON.stringify(o);
    }
    return (+mod > 0 && now - mod > cdays(k) * DAY) ? null : v;
  }
  /* ক্লাউডের মান লোকালে বসানোর সময় লোকালের ক্লাউড-মেয়াদোত্তীর্ণ আইটেমগুলো ফিরিয়ে দেওয়া (যাতে হারিয়ে না যায়) */
  function mergeBack(k, l, rv) {
    var now = Date.now(), r, lo;
    if (k === TKEY) {
      r = jparse(rv); lo = jparse(l); if (!r || !lo) return rv;
      Object.keys(lo).forEach(function (n) {
        if (!isObj(lo[n])) return;
        Object.keys(lo[n]).forEach(function (id) {
          if (now - lo[n][id] > cdays(n) * DAY) { if (!isObj(r[n])) r[n] = {}; if (!(id in r[n])) r[n][id] = lo[n][id]; }
        });
      });
      return JSON.stringify(r);
    }
    if (tracked(k)) {
      r = jparse(rv); lo = jparse(l); if (!r || !lo) return rv;
      namesOf(k).forEach(function (n) {
        var t = TTL[n] || {}, lm = bucketOf(n, lo), rm, f;
        Object.keys(lm).forEach(function (id) {
          if (!(+t[id] > 0 && now - t[id] > cdays(n) * DAY)) return;
          if (n.indexOf('itqa.') === 0) { f = n.slice(5); if (!isObj(r[f])) r[f] = {}; rm = r[f]; } else rm = r;
          if (!(id in rm)) rm[id] = lm[id];
        });
      });
      return JSON.stringify(r);
    }
    return rv;
  }
  /* এই ডিভাইসে আছে কিন্তু ক্লাউডে আর নেই (৭ দিনের বেশি পুরনো) এমন আইটেমের আইডি */
  function oldIds() {
    var now = Date.now(), out = {};
    NAMES.forEach(function (n) {
      if (NRK[n]) return;
      var t = TTL[n] || {}, m = bucketOf(n, jget(storeKey(n))), a = [];
      Object.keys(m).forEach(function (id) { if (+t[id] > 0 && now - t[id] > CLOUD_DAYS * DAY) a.push(id); });
      if (a.length) out[n] = a;
    });
    return out;
  }
  function missingIds(ids) {
    var c = 0;
    Object.keys(ids || {}).forEach(function (n) { var m = bucketOf(n, jget(storeKey(n))); (ids[n] || []).forEach(function (id) { if (!(id in m)) c++; }); });
    return c;
  }
  function exportOld() {
    var now = Date.now(), out = { items: {}, ttl: {} };
    NAMES.forEach(function (n) {
      if (NRK[n]) return;
      var t = TTL[n] || {}, m = bucketOf(n, jget(storeKey(n)));
      Object.keys(m).forEach(function (id) {
        if (+t[id] > 0 && now - t[id] > CLOUD_DAYS * DAY) { (out.items[n] = out.items[n] || {})[id] = m[id]; (out.ttl[n] = out.ttl[n] || {})[id] = t[id]; }
      });
    });
    return out;
  }
  /* মাইগ্রেট করা আইটেম যোগ করা: এই ডিভাইসে যা আছে সেটাই অগ্রাধিকার পায়; পুরনো সময় (TTL) অক্ষুণ্ণ থাকে */
  function importOld(items, ttl) {
    var whole = {}, added = {}, cnt = 0;
    Object.keys(items || {}).forEach(function (n) {
      var k = storeKey(n), w, m, f;
      if (!whole[k]) whole[k] = jget(k) || {};
      w = whole[k];
      if (n.indexOf('itqa.') === 0) { f = n.slice(5); if (!isObj(w[f])) w[f] = {}; m = w[f]; } else m = w;
      Object.keys(items[n] || {}).forEach(function (id) { if (id in m) return; m[id] = items[n][id]; (added[n] = added[n] || []).push(id); cnt++; });
    });
    Object.keys(whole).forEach(function (k) { LS.setItem(k, JSON.stringify(whole[k])); });
    Object.keys(added).forEach(function (n) {
      var t = TTL[n] = TTL[n] || {};
      added[n].forEach(function (id) { var o = ttl && ttl[n] && +ttl[n][id]; if (o > 0) t[id] = o; });
    });
    writeTTL(true);
    return cnt;
  }
  window.ITQA_RETAIN = { prune: prune, exportCSV: exportCSV, days: TTL_DAYS, cloudDays: CLOUD_DAYS, cloudView: cloudView, mergeBack: mergeBack, oldIds: oldIds, missingIds: missingIds, exportOld: exportOld, importOld: importOld, tracked: tracked, TKEY: TKEY };
})();
