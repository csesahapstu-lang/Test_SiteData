/* ======================================================================
   অ্যাডমিন ক্লাউড প্যানেল: সব ইউজারের লগ দেখা + ডেটা মোছা (পাসওয়ার্ড/অ্যাকাউন্ট ছোঁয়া হয় না)
   নিরাপত্তা firestore.rules দিয়ে সার্ভারে আটকানো: শুধু যাচাই করা অ্যাডমিন ইমেইল পারে
   ====================================================================== */
(function () {
  'use strict';
  var ADM = (window.ITQA_ADMINS || []).map(function (x) { return String(x).toLowerCase(); });
  function C() { return window.ITQA_CLOUD; }
  function isAdm() { var c = C(); return !!(c && c.ready && c.email && ADM.indexOf(String(c.email).toLowerCase()) >= 0); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dt(ts) { if (!(+ts > 0)) return '—'; var d = new Date(+ts), p = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function mins(sec) { sec = Math.round(+sec || 0); return Math.floor(sec / 60) + 'মি ' + (sec % 60) + 'সে'; }
  function jp(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  function cnt(o) { return o && typeof o === 'object' ? Object.keys(o).length : 0; }
  /* অন্য user-এর পরিচয়: শুধু নাম/ছবি — Gmail কখনো দেখানো হয় না */
  function dispName(x) {
    var n = String((x && x.name) || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (n.length >= 2) return n;
    var p = String((x && x.email) || '').split('@')[0].replace(/[._\-+]+/g, ' ').replace(/[^A-Za-z\u0980-\u09FF ]/g, '').replace(/\s+/g, ' ').trim();
    p = p.split(' ').filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ').slice(0, 30).trim();
    return p.length >= 2 ? p : 'পরীক্ষার্থী';
  }
  function pres() { return window.ITQA_PRESENCE || null; }
  function ava(u) { var P = pres(); return P ? P.avatarHTML(u.name, u.photo, u.seen) : ''; }
  function ago(u) { var P = pres(); return P ? P.agoText(u.seen) : ('শেষ দেখা: ' + dt(u.seen)); }
  function cleanLog(d) { return String(d == null ? '' : d).replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '').replace(/[\s·—-]+$/, '').trim(); }
  function confirmBox(msg, ok, fn) { if (typeof window.appConfirm === 'function') window.appConfirm(msg, ok, fn); else if (window.confirm(msg)) fn(); }

  var css = document.createElement('style');
  css.textContent = '.admov{position:fixed;inset:0;z-index:2147482500;background:var(--bg);color:var(--fg);overflow:auto;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(24px + env(safe-area-inset-bottom,0px))}' +
    '.admov .ah{display:flex;align-items:center;gap:8px;margin-bottom:10px;position:sticky;top:0;background:var(--bg);padding:6px 0;z-index:1}.admov .ah b{flex:1;font-size:16px}' +
    '.admov button{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:10px;padding:7px 12px;font-size:13px}' +
    '.admov button.dg{color:var(--bad);border-color:var(--bad)}.admov button.pr{background:var(--acc);color:#fff;border-color:var(--acc)}' +
    '.admov .card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:11px 13px;margin:0 0 9px}.admov .card.tap{cursor:pointer}' +
    '.admov .m{color:var(--mut);font-size:12px;margin-top:2px}.admov h4{margin:14px 0 6px;font-size:13px;color:var(--mut)}' +
    '.admov .g{display:flex;flex-wrap:wrap;gap:6px}.admov .row{display:flex;justify-content:space-between;gap:8px;font-size:13px;padding:5px 0;border-bottom:1px solid var(--border)}.admov .row:last-child{border:0}' +
    '.admov .adm-user{display:flex;align-items:center;gap:10px}.admov .adm-who{min-width:0}' +
    '.admov .note{font-size:12px;color:var(--mut);background:var(--acc-soft);border-radius:10px;padding:8px 10px;margin:8px 0}';
  document.head.appendChild(css);

  var ov = null;
  function open() { if (ov) ov.remove(); ov = document.createElement('div'); ov.className = 'admov'; document.body.appendChild(ov); document.documentElement.style.overflow = 'hidden'; }
  function close() { if (ov) { ov.remove(); ov = null; } document.documentElement.style.overflow = ''; }
  function head(title, back) { return '<div class="ah">' + (back ? '<button type="button" id="adBack">←</button>' : '') + '<b>' + esc(title) + '</b><button type="button" id="adX">✕</button></div>'; }
  function wireHead(backFn) { var x = ov.querySelector('#adX'); if (x) x.onclick = close; var b = ov.querySelector('#adBack'); if (b && backFn) b.onclick = backFn; }
  function busy(t) { ov.innerHTML = head('অ্যাডমিন') + '<div class="note">' + esc(t) + '</div>'; wireHead(); }
  function fail(e) { ov.innerHTML = head('অ্যাডমিন') + '<div class="note" style="color:var(--bad)">লোড করা যায়নি: ' + esc((e && e.code) || (e && e.message) || e) + '<br>firestore.rules ঠিকমতো পাবলিশ হয়েছে কিনা দেখুন।</div>'; wireHead(); }

  /* ---------- ইউজার তালিকা ---------- */
  async function showList() {
    busy('ইউজার তালিকা আনা হচ্ছে…');
    try {
      var c = C(), fs = c.M.fs, snap = await fs.getDocs(fs.collection(c.fdb, 'users')), us = [], byUid = {};
      snap.forEach(function (d) { var x = d.data() || {}; var u = { uid: d.id, name: dispName(x), photo: (typeof x.photo === 'string' && x.photo.indexOf('data:image/') === 0) ? x.photo : '', seen: +x.lastSeen || 0, joined: +x.joined || 0 }; us.push(u); byUid[u.uid] = u; });
      /* public profile (নাম/ছবি/lastActive) মেলানো — rules publish না হলে আগের তথ্যই চলবে */
      try {
        var ps = await fs.getDocs(fs.collection(c.fdb, 'publicProfiles'));
        ps.forEach(function (d) {
          var x = d.data() || {}, u = byUid[d.id];
          if (!u) { u = { uid: d.id, name: dispName(x), photo: '', seen: 0, joined: 0 }; us.push(u); byUid[d.id] = u; }
          if (x.name) u.name = dispName(x);
          if (typeof x.photo === 'string' && x.photo.indexOf('data:image/') === 0) u.photo = x.photo;
          u.seen = Math.max(u.seen, +x.lastActive || 0);
          if (Array.isArray(x.badges)) u.badges = x.badges.slice(0, 3);
        });
      } catch (e) {}
      us.sort(function (a, b) { return b.seen - a.seen; });
      ov.innerHTML = head('👑 ইউজার (' + us.length + ')') +
        '<div class="note">শুধু সেই ইউজারদের দেখা যায় যারা এই আপডেটের পর অন্তত একবার লগইন করেছে।</div>' +
        '<div class="g" style="margin-bottom:10px"><button type="button" id="adRef">⟳ রিফ্রেশ</button></div>' +
        (us.length ? us.map(function (u, i) { return '<div class="card tap adm-user" data-i="' + i + '">' + ava(u) + '<span class="adm-who"><b>' + esc(u.name) + '</b>' + (window.ITQA_BADGES ? window.ITQA_BADGES.pillHTML(u.badges) : '') + '<div class="m">' + esc(ago(u)) + (u.seen ? ' · শেষ দেখা: ' + dt(u.seen) : '') + (u.joined ? ' · যোগ: ' + dt(u.joined).slice(0, 10) : '') + '</div></span></div>'; }).join('') : '<div class="card">কোনো ইউজার পাওয়া যায়নি।</div>');
      wireHead();
      ov.querySelector('#adRef').onclick = showList;
      Array.prototype.forEach.call(ov.querySelectorAll('.card.tap'), function (el) { el.onclick = function () { showUser(us[+el.getAttribute('data-i')]); }; });
    } catch (e) { fail(e); }
  }

  /* ---------- ইউজারের বিস্তারিত ---------- */
  var GROUPS = [
    { id: 'marks', label: 'স্টার/রিভিশন/রিড মার্ক', keys: ['itqa'] },
    { id: 'nr', label: 'নেক্সট রিড', keys: ['itqa_nr', 'itqa_nr_on'] },
    { id: 'mcq', label: 'MCQ স্টার ও ফলাফল', keys: ['itqa_mcqstar', 'itqa_mcqdone'] },
    { id: 'rem', label: 'Reminisce', keys: ['itqa_reminisce'] },
    { id: 'dtd', label: 'Day by day', keys: ['itqa_dtd', 'itqa_dtd_full'] },
    { id: 'exam', label: 'এক্সাম রিপোর্ট', keys: ['itqa_sa_reports', 'itqa_sa_tokens', 'itqa_sa_active'] },
    { id: 'files', label: 'রিপোর্ট ফাইল', keys: [], files: true },
    { id: 'bin', label: 'রিসাইকেল বিন', keys: ['itqa_bin'] },
    { id: 'logs', label: 'অ্যাক্টিভিটি লগ', keys: [], logs: true }
  ];
  var EVN = { login: 'লগইন', logout: 'লগআউট', file_delete: 'ফাইল মুছেছে', file_clear: 'সব ফাইল মুছেছে', csv_export: 'CSV এক্সপোর্ট', file_upload: 'ফাইল আপলোড', admin_delete: 'অ্যাডমিন ডেটা মুছেছে' };

  async function loadUser(uid) {
    var c = C(), fs = c.M.fs, parts = {}, data = {};
    var snap = await fs.getDocs(fs.collection(c.fdb, 'users', uid, 'data'));
    snap.forEach(function (d) { var x = d.data(); if (!x || typeof x.k !== 'string') return; var p = parts[x.k] || (parts[x.k] = { n: x.n || 1, c: {} }); p.c[x.i || 0] = x.v; p.n = x.n || 1; });
    Object.keys(parts).forEach(function (k) { var p = parts[k], s = '', i; for (i = 0; i < p.n; i++) s += (typeof p.c[i] === 'string' ? p.c[i] : ''); data[k] = s; });
    var lg = await fs.getDocs(fs.query(fs.collection(c.fdb, 'users', uid, 'logs'), fs.orderBy('t', 'desc'), fs.limit(60))), logs = [];
    lg.forEach(function (d) { logs.push(d.data()); });
    var fl = await fs.getDocs(fs.collection(c.fdb, 'users', uid, 'files')), files = [];
    fl.forEach(function (d) { var x = d.data() || {}; files.push({ id: d.id, name: x.name || d.id, size: +x.size || 0, ts: +x.ts || 0 }); });
    files.sort(function (a, b) { return b.ts - a.ts; });
    return { data: data, logs: logs, files: files };
  }

  async function showUser(u) {
    busy(u.name + ' — ডেটা আনা হচ্ছে…');
    try {
      var r = await loadUser(u.uid), D = r.data, marks = jp(D.itqa) || {}, rem = jp(D.itqa_reminisce) || {}, full = jp(D.itqa_dtd_full) || {}, ex = jp(D.itqa_sa_reports) || [];
      var remN = Array.isArray(rem.entries) ? rem.entries.length : 0, remT = (rem.entries || []).reduce(function (a, e) { return a + (+e.seconds || 0); }, 0);
      var days = Object.keys(full).sort().reverse();
      var h = head(u.name, true) + '<div class="adm-user" style="margin-bottom:8px">' + ava(u) + '<span class="adm-who"><b>' + esc(u.name) + '</b>' + (window.ITQA_BADGES ? window.ITQA_BADGES.pillHTML(u.badges) : '') + '<div class="m">' + esc(ago(u)) + (u.seen ? ' · শেষ দেখা: ' + dt(u.seen) : '') + '</div></span></div>';
      h += '<h4>সারসংক্ষেপ</h4><div class="card">' +
        [['স্টার', cnt(marks.star)], ['রিভিশন', cnt(marks.rev)], ['পড়া', cnt(marks.read)], ['নেক্সট রিড', cnt(jp(D.itqa_nr))], ['MCQ স্টার', cnt(jp(D.itqa_mcqstar))], ['MCQ উত্তর', cnt(jp(D.itqa_mcqdone))], ['এক্সাম রিপোর্ট', Array.isArray(ex) ? ex.length : 0]]
          .map(function (x) { return '<div class="row"><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>';
      h += '<h4>Reminisce (' + esc(rem.date || '—') + ')</h4><div class="card"><div class="row"><span>সেশন</span><b>' + remN + '</b></div><div class="row"><span>মোট সময়</span><b>' + mins(remT) + '</b></div></div>';
      h += '<h4>Day by day লগ</h4><div class="card">' + (days.length ? days.map(function (d) { var a = full[d] || []; return '<div class="row"><span>' + esc(d) + '</span><b>' + a.length + ' সেশন · ' + mins(a.reduce(function (s, e) { return s + (+e.seconds || 0); }, 0)) + '</b></div>'; }).join('') : '<span class="m">কিছু নেই</span>') + '</div>';
      h += '<h4>এক্সাম রিপোর্ট</h4><div class="card">' + (Array.isArray(ex) && ex.length ? ex.slice().sort(function (a, b) { return b.ts - a.ts; }).map(function (e) { return '<div class="row"><span>' + dt(e.ts) + ' · লেভেল ' + ((e.lv | 0) + 1) + ' · ' + (e.n || '') + ' প্রশ্ন</span><b style="color:' + (e.passed ? 'var(--ok)' : 'var(--bad)') + '">' + (e.score != null ? e.score : '') + '/' + (e.total != null ? e.total : '') + '</b></div>'; }).join('') : '<span class="m">কিছু নেই</span>') + '</div>';
      h += '<h4>রিপোর্ট ফাইল (' + r.files.length + ')</h4><div class="card">' + (r.files.length ? r.files.map(function (f) { return '<div class="row"><span style="min-width:0;overflow-wrap:anywhere">' + esc(f.name) + '<div class="m">' + Math.round(f.size / 1024) + ' KB · ' + dt(f.ts) + '</div></span><button type="button" class="dg" data-f="' + esc(f.id) + '" data-n="' + esc(f.name) + '">✕</button></div>'; }).join('') : '<span class="m">কিছু নেই</span>') + '</div>';
      h += '<h4>অ্যাক্টিভিটি লগ (সর্বশেষ ' + r.logs.length + 'টি)</h4><div class="card">' + (r.logs.length ? r.logs.map(function (l) { return '<div class="row"><span>' + dt(l.t) + '</span><span style="text-align:right">' + esc(EVN[l.ev] || l.ev) + (cleanLog(l.d) ? ' <span class="m">' + esc(cleanLog(l.d)) + '</span>' : '') + '</span></div>'; }).join('') : '<span class="m">কিছু নেই</span>') + '</div>';
      h += '<h4>ডেটা মুছুন</h4><div class="note">এতে ইউজারের পাসওয়ার্ড বা অ্যাকাউন্ট মোছে না। মুছলে ইউজারের ডিভাইস থেকেও ডেটা মুছে যাবে।</div><div class="g">' +
        GROUPS.map(function (g) { return '<button type="button" class="dg" data-g="' + g.id + '">🗑 ' + esc(g.label) + '</button>'; }).join('') +
        '<button type="button" class="dg" data-g="all">🗑 সব ডেটা + ফাইল (লগ বাদে)</button></div>';
      ov.innerHTML = h; wireHead(showList);
      Array.prototype.forEach.call(ov.querySelectorAll('button[data-f]'), function (b) {
        b.onclick = function () {
          confirmBox('“' + b.getAttribute('data-n') + '” ফাইলটি মুছে ফেলবেন?', 'মুছুন', async function () {
            try { await delFile(u.uid, b.getAttribute('data-f')); await C().M.fs.addDoc(C().M.fs.collection(C().fdb, 'users', u.uid, 'logs'), { t: Date.now(), ev: 'admin_delete', d: 'ফাইল ' + b.getAttribute('data-n'), dev: 'admin' }); showUser(u); } catch (e) { fail(e); }
          });
        };
      });
      Array.prototype.forEach.call(ov.querySelectorAll('button[data-g]'), function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-g'), g = id === 'all' ? { id: 'all', label: 'সব ডেটা + ফাইল (লগ বাদে)', all: true } : GROUPS.filter(function (x) { return x.id === id; })[0];
          confirmBox(u.name + ' — “' + g.label + '” স্থায়ীভাবে মুছে ফেলবেন? পাসওয়ার্ড মুছবে না।', 'মুছুন', function () { doDelete(u, g); });
        };
      });
    } catch (e) { fail(e); }
  }

  /* ---------- মোছা ---------- */
  async function delAll(coll) {            // কালেকশনের সব ডকুমেন্ট ৪০০টি করে ব্যাচে মোছা
    var c = C(), fs = c.M.fs, snap = await fs.getDocs(coll), docs = [];
    snap.forEach(function (d) { docs.push(d.ref); });
    for (var i = 0; i < docs.length; i += 400) { var b = fs.writeBatch(c.fdb); docs.slice(i, i + 400).forEach(function (r) { b.delete(r); }); await b.commit(); }
  }
  async function delFile(uid, id) {         // ফাইলের মেটা + সব টুকরো
    var c = C(), fs = c.M.fs, snap = await fs.getDocs(fs.collection(c.fdb, 'users', uid, 'files', id, 'parts')), b = fs.writeBatch(c.fdb);
    b.delete(fs.doc(c.fdb, 'users', uid, 'files', id)); snap.forEach(function (d) { b.delete(d.ref); });
    await b.commit();
  }
  async function delFilesAll(uid) {
    var c = C(), snap = await c.M.fs.getDocs(c.M.fs.collection(c.fdb, 'users', uid, 'files')), ids = [];
    snap.forEach(function (d) { ids.push(d.id); });
    for (var i = 0; i < ids.length; i++) await delFile(uid, ids[i]);
  }
  async function doDelete(u, g) {
    busy('মুছে ফেলা হচ্ছে…');
    try {
      var c = C(), fs = c.M.fs, now = Date.now();
      if (g.logs) { await delAll(fs.collection(c.fdb, 'users', u.uid, 'logs')); }
      else {
        if (g.files || g.all) await delFilesAll(u.uid);
        var want = {}; (g.keys || []).forEach(function (k) { want[k] = 1; });
        var snap = await fs.getDocs(fs.collection(c.fdb, 'users', u.uid, 'data')), refs = [];
        snap.forEach(function (d) { var x = d.data(); if (x && typeof x.k === 'string' && (g.all || want[x.k])) refs.push(d.ref); });
        for (var i = 0; i < refs.length; i += 400) { var b = fs.writeBatch(c.fdb); refs.slice(i, i + 400).forEach(function (r) { b.delete(r); }); await b.commit(); }
        await fs.setDoc(fs.doc(c.fdb, 'users', u.uid, 'admin', 'purge'), { t: now, all: !!g.all, keys: g.all ? [] : g.keys, files: !!(g.files || g.all), by: 'admin' });
      }
      await fs.addDoc(fs.collection(c.fdb, 'users', u.uid, 'logs'), { t: now + 1, ev: 'admin_delete', d: g.label, dev: 'admin' });
      showUser(u);
    } catch (e) { fail(e); }
  }

  /* ---------- বাটন ---------- */
  function addBtn() {
    var row = document.getElementById('acctRow'), ref = document.getElementById('acctSync'), b = document.getElementById('acctAdm');
    if (!row || !ref) return;
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = ref.className; b.id = 'acctAdm'; b.textContent = '👑 ইউজার'; b.hidden = true; b.onclick = function () { if (!isAdm()) return; open(); showList(); }; ref.parentNode.insertBefore(b, ref); }
    b.hidden = !isAdm();
  }
  window.addEventListener('itqa-auth', function () { addBtn(); if (!isAdm()) close(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
  setInterval(addBtn, 4000);

})();
