/* ======================================================================
   User panel (নাম + ছবি)
   - Account / Sync প্যানেলে লগইন করা user-এর নাম, email ও ছবি
   - নাম/ছবি নিজের Firestore doc-এ (users/{uid}) থাকে: অন্য ডিভাইসেও
     একই নাম/ছবি, logout/login-এও থাকে। ছবি ছোট করে (সর্বোচ্চ 256px)
     রাখা হয়, যাতে quota/storage প্রায় খরচই না হয়।
   - দৈনিক পরীক্ষায় আলাদা নাম চাওয়া হয় না; এই profile-এর নামটাই
     পরীক্ষায় ও ড্যাশবোর্ডে দেখায় (window.ITQA_PROFILE.examName)।
   - অন্য user-রা শুধু নাম/ছবি/active অবস্থা দেখবে, Gmail কখনো নয়:
     publicProfiles/{uid}-তে শুধু {name, photo, lastActive} থাকে
     (email নেই), login করা user-রা পড়তে পারে, নিজে শুধু লিখতে পারে।
   - Active থাকলে সবুজ dot: page দেখা যাচ্ছে এমন অবস্থায় প্রতি
     ৯০ সেকেন্ডে একবার heartbeat (lastActive) লেখা হয়।
   ====================================================================== */
(function () {
  'use strict';
  var LS_KEY = 'turingProfile_v1';   // itqa_* নয়, তাই cloud sync-এ আবার ওঠে না
  var prof = { uid: '', name: '', photo: '', email: '', loaded: false, auto: false };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cloud() { var C = window.ITQA_CLOUD; return C && C.ready ? C : null; }
  function cleanName(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 30); }
  /* নাম বসানো না থাকলে email থেকে ভদ্র একটা নাম বানানো হয়,
     যাতে পরীক্ষা কখনো নামের জন্য আটকে না যায় (2–30 অক্ষর, rules-এর শর্ত) */
  function fallbackName(email) {
    var p = String(email || '').split('@')[0].replace(/[._\-+]+/g, ' ').replace(/[^A-Za-z\u0980-\u09FF ]/g, '').replace(/\s+/g, ' ').trim();
    p = p.split(' ').filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ').slice(0, 30).trim();
    return p.length >= 2 ? p : 'পরীক্ষার্থী';
  }
  /* নাম set না থাকলে Gmail-এর prefix থেকে automatic নাম (পরে edit করা যাবে);
     prefix থেকে নাম না হলে Anonymous + uid-র ছোট অংশ, যাতে \u006d\u0065\u006e\u0074\u0069\u006f\u006e কাজ করে */
  function autoName(email, uid) {
    var n = fallbackName(email);
    if (n === 'পরীক্ষার্থী') n = 'Anonymous ' + String(uid || '').slice(0, 4);
    return cleanName(n);
  }
  function examName() {
    var n = cleanName(prof.name);
    if (n.length >= 2) return n;
    try { n = cleanName(localStorage.getItem('itqa_daily_name')); } catch (e) { n = ''; }
    if (n.length >= 2) return n;
    var em = prof.email;
    if (!em) { try { em = (JSON.parse(localStorage.getItem('itqa_auth_last')) || {}).email || ''; } catch (e) {} }
    return fallbackName(em);
  }
  function initials() {
    var n = examName(), parts = n.split(' ').filter(Boolean);
    return ((parts[0] || 'T').charAt(0) + (parts[1] ? parts[1].charAt(0) : '')).toUpperCase();
  }
  function cacheSave() {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ uid: prof.uid, name: prof.name, photo: prof.photo, email: prof.email })); } catch (e) {}
  }
  function cacheLoad(uid) {
    try {
      var c = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (c && c.uid === uid) { prof.name = c.name || ''; prof.photo = c.photo || ''; prof.email = c.email || prof.email; }
    } catch (e) {}
  }
  /* ---------------- public profile + presence ---------------- */
  var ACTIVE_MS = 300000;               /* ৩ মিনিটের মধ্যে heartbeat = active */
  var BEAT_MS = 150000, lastBeat = 0, beatIv = null, beatFull = false;
  function isActive(ts) { ts = +ts || 0; var n = Date.now(); return ts > 0 && n - ts < ACTIVE_MS && ts - n < 60000; }
  function agoText(ts) {
    ts = +ts || 0; if (!ts) return 'কখনো active ছিল না';
    if (isActive(ts)) return 'এখনই অ্যাক্টিভ';
    var m = Math.max(1, Math.round((Date.now() - ts) / 60000));
    if (m < 60) return m + ' মিনিট আগে অ্যাক্টিভ ছিল';
    var h = Math.round(m / 60); if (h < 24) return h + ' ঘণ্টা আগে অ্যাক্টিভ ছিল';
    return Math.round(h / 24) + ' দিন আগে অ্যাক্টিভ ছিল';
  }
  function initialsOf(name) {
    var parts = String(name || '').split(' ').filter(Boolean);
    return ((parts[0] || 'T').charAt(0) + (parts[1] ? parts[1].charAt(0) : '')).toUpperCase();
  }
  /* অন্য user-এর avatar: ছবি/আদ্যক্ষর + active হলে সবুজ dot (email কখনো নয়) */
  function avatarHTML(name, photo, ts) {
    var on = isActive(ts);
    return '<span class="pres-ava" title="' + esc(agoText(ts)) + '" aria-label="' + esc(name) + ' — ' + esc(agoText(ts)) + '">' +
      (photo ? '<img alt="" src="' + esc(photo) + '">' : esc(initialsOf(name))) +
      (on ? '<span class="pres-dot" aria-hidden="true"></span>' : '') + '</span>';
  }
  var pubCache = {};                    /* uid -> {t, v} ; ৬০ সেকেন্ড cache, বারবার read নয় */
  function fetchPublic(C, uids) {
    var out = {}, want = [], now = Date.now();
    (uids || []).forEach(function (u) {
      if (!u || out[u] !== undefined) return;
      var c = pubCache[u];
      if (c && now - c.t < 180000) out[u] = c.v; else { out[u] = null; want.push(u); }
    });
    if (!C || !want.length) return Promise.resolve(out);
    return Promise.all(want.map(function (u) {
      return C.M.fs.getDoc(C.M.fs.doc(C.fdb, 'publicProfiles', u)).then(function (s) {
        var x = (s && s.exists && s.exists()) ? (s.data() || {}) : null;
        var v = x ? { name: cleanName(x.name), photo: (typeof x.photo === 'string' && x.photo.indexOf('data:image/') === 0) ? x.photo : '', lastActive: +x.lastActive || 0, \u0062\u0061\u0064\u0067\u0065s: Array.isArray(x.\u0062\u0061\u0064\u0067\u0065s) ? x.\u0062\u0061\u0064\u0067\u0065s.slice(0, 3) : [], \u0073\u0074\u0072\u0065\u0061\u006b: +x.\u0073\u0074\u0072\u0065\u0061\u006b || 0, room: x.room || '', todayCount: +x.todayCount || 0 } : null;
        pubCache[u] = { t: Date.now(), v: v }; out[u] = v;
      }).catch(function () { pubCache[u] = { t: Date.now(), v: null }; });
    })).then(function () { return out; });
  }
  /* নিজের public profile + heartbeat: একবারে একটাই write।
     rules publish না হলে পুরনো users/{uid}.lastSeen-এ লেখা হয়,
     যাতে admin তালিকায় active অবস্থা তবু ঠিক থাকে। */
  function beat(force) {
    var C = cloud(); if (!C || C.uid !== prof.uid) return;
    var now = Date.now();
    if (!force && now - lastBeat < BEAT_MS) return;
    if (document.visibilityState && document.visibilityState !== 'visible' && !force) return;
    lastBeat = now;
    var payload = (force || !beatFull) ? { name: examName(), photo: prof.photo || '', lastActive: now } : { lastActive: now }; beatFull = true;
    C.M.fs.setDoc(C.M.fs.doc(C.fdb, 'publicProfiles', C.uid), payload, { merge: true })
      .catch(function () {
        C.M.fs.setDoc(C.M.fs.doc(C.fdb, 'users', C.uid), { lastSeen: now }, { merge: true }).catch(function () {});
      });
  }
  function startBeat() {
    if (beatIv) return;
    beatIv = setInterval(function () { beat(false); }, BEAT_MS);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') beat(false);
    });
  }
  window.ITQA_PRESENCE = { isActive: isActive, agoText: agoText, avatarHTML: avatarHTML, fetch: fetchPublic, ACTIVE_MS: ACTIVE_MS };

  function announce() {
    try { window.dispatchEvent(new Event('itqa-profile')); } catch (e) {}
  }

  /* ---------------- panel UI ---------------- */
  function buildPanel() {
    var host = $('sp-account');
    if (!host || $('upPanel')) return;
    var d = document.createElement('div');
    d.id = 'upPanel'; d.className = 'up-panel'; d.hidden = true;
    d.innerHTML =
      '<div class="up-head">' +
        '<span class="up-ava" id="upAva"></span>' +
        '<span class="up-who"><b id="upNameShow"></b><small id="upMail"></small></span>' +
      '</div>' +
      '<label class="up-lab">আপনার নাম (অন্য user-রা এই নামটাই দেখবে, আপনার Gmail দেখবে না)' +
        '<input id="upName" type="text" maxlength="30" autocomplete="name" placeholder="আপনার নাম লিখুন"></label>' +
      '<div class="up-row">' +
        '<button type="button" class="o" id="upSave">নাম সেভ করুন</button>' +
        '<label class="o up-file">📷 ছবি যোগ / বদলান<input id="upPhoto" type="file" accept="image/*" hidden></label>' +
        '<button type="button" class="o dg" id="upPhotoDel" hidden>ছবি মুছুন</button>' +
      '</div>' +
      '<div class="up-msg" id="upAuto" hidden>ℹ️ এই নামটা আপনার Gmail থেকে automatic বসানো হয়েছে — চাইলে উপরে বদলে নাম সেভ করুন।</div>' +
      '<div class="up-msg" id="upMsg" role="status"></div>';
    host.appendChild(d);
    $('upSave').onclick = saveName;
    $('upName').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveName(); } });
    $('upPhoto').addEventListener('change', onPhoto);
    $('upPhotoDel').onclick = removePhoto;
  }
  function msg(t, ok) {
    var m = $('upMsg'); if (!m) return;
    m.textContent = t || ''; m.className = 'up-msg' + (t ? (ok ? ' ok' : ' bad') : '');
  }
  function render() {
    buildPanel();
    var d = $('upPanel'); if (!d) return;
    var C = window.ITQA_CLOUD;
    var show = !!(C && (C.uid || prof.uid));
    d.hidden = !show; if (!show) return;
    var ava = $('upAva');
    if (prof.photo) ava.innerHTML = '<img alt="" src="' + esc(prof.photo) + '">';
    else ava.textContent = initials();
    $('upNameShow').textContent = examName();
    $('upMail').textContent = prof.email || (C && C.email) || '';
    var inp = $('upName');
    if (document.activeElement !== inp) inp.value = prof.name || '';
    $('upPhotoDel').hidden = !prof.photo;
    var au = $('upAuto'); if (au) au.hidden = !prof.auto;
  }

  /* ---------------- save: name / photo ---------------- */
  function profileRef(C) { return C.M.fs.doc(C.fdb, 'users', C.uid); }
  async function saveProfile(patch, okText) {
    var C = cloud();
    if (!C) { msg('সেভ করতে ইন্টারনেট ও লগইন লাগবে।'); return false; }
    patch.profileT = Date.now();
    try {
      await C.M.fs.setDoc(profileRef(C), patch, { merge: true });
    } catch (e) {
      msg('সেভ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
      return false;
    }
    /* Firebase Auth-এর displayName-ও মিলিয়ে রাখা (থাকলে) */
    try {
      var u = C.user;
      if (u && C.M.auth.updateProfile && patch.name != null) await C.M.auth.updateProfile(u, { displayName: patch.name || null });
    } catch (e) {}
    cacheSave(); render(); announce(); beat(true);
    if (okText) msg(okText, true);
    return true;
  }
  async function saveName() {
    var n = cleanName($('upName').value);
    if (n.length < 2) { msg('নাম কমপক্ষে ২ অক্ষরের হতে হবে।'); $('upName').focus(); return; }
    var old = prof.name; prof.name = n;
    if (!await saveProfile({ name: n }, '✅ নাম সেভ হয়েছে। সব জায়গায় এই নামটাই দেখাবে।')) { prof.name = old; render(); }
  }
  /* ছবি মাঝখান থেকে বর্গ করে সর্বোচ্চ 256px JPEG — ফাইল খুব ছোট থাকে */
  function shrinkPhoto(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var side = Math.min(img.naturalWidth, img.naturalHeight);
          var sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
          var out = 256, q = 0.82, data = '';
          for (var i = 0; i < 4; i++) {
            var cv = document.createElement('canvas'); cv.width = out; cv.height = out;
            cv.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, out, out);
            data = cv.toDataURL('image/jpeg', q);
            if (data.length <= 120000) break;
            out = Math.round(out * 0.75); q = Math.max(0.6, q - 0.08);
          }
          URL.revokeObjectURL(url);
          if (data.length > 200000) reject(new Error('big')); else resolve(data);
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }
  async function onPhoto(e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type || '')) { msg('শুধু ছবি (image) ফাইল দেওয়া যাবে।'); return; }
    if (f.size > 10 * 1024 * 1024) { msg('ছবিটা অনেক বড়। ১০ MB-এর ছোট ছবি দিন।'); return; }
    msg('ছবি তৈরি হচ্ছে…', true);
    try {
      var data = await shrinkPhoto(f), old = prof.photo;
      prof.photo = data; render();
      if (!await saveProfile({ photo: data }, '✅ ছবি সেভ হয়েছে।')) { prof.photo = old; render(); }
    } catch (err) { msg('এই ছবিটা পড়া যায়নি। অন্য ছবি দিয়ে চেষ্টা করুন।'); }
  }
  async function removePhoto() {
    var old = prof.photo; prof.photo = ''; render();
    if (!await saveProfile({ photo: '' }, 'ছবি মুছে ফেলা হয়েছে।')) { prof.photo = old; render(); }
  }

  /* ---------------- load ---------------- */
  var loadingUid = '';
  async function load() {
    var C = cloud();
    if (!C) { render(); return; }
    if (loadingUid === C.uid && prof.loaded) { render(); return; }
    loadingUid = C.uid;
    prof.uid = C.uid; prof.email = C.email || prof.email;
    cacheLoad(C.uid); render();
    try {
      var snap = await C.M.fs.getDoc(profileRef(C));
      var x = (snap && snap.exists && snap.exists()) ? (snap.data() || {}) : {};
      prof.name = cleanName(x.name);
      prof.photo = (typeof x.photo === 'string' && x.photo.indexOf('data:image/') === 0) ? x.photo : '';
      if (!prof.name && C.user && C.user.displayName) prof.name = cleanName(C.user.displayName);
      /* আগের দৈনিক পরীক্ষার নাম থাকলে সেটাই profile নাম হিসেবে তুলে নেওয়া */
      if (!prof.name) {
        try {
          var legacy = cleanName(localStorage.getItem('itqa_daily_name'));
          if (legacy.length >= 2) prof.name = legacy;
        } catch (e) {}
      }
      /* নাম একদম না থাকলে Gmail মিলিয়ে automatic নাম বসিয়ে save —
         ব্লগ/\u006d\u0065\u006e\u0074\u0069\u006f\u006e/dashboard-এ নাম দেখাবে, পরে Account panel থেকে edit করা যাবে */
      if (!prof.name) { prof.name = autoName(prof.email || C.email, C.uid); prof.auto = true; }
      if (prof.name && cleanName(x.name) !== prof.name) saveProfile({ name: prof.name });
      prof.loaded = true; cacheSave(); render(); announce(); startBeat(); beat(false);
    } catch (e) { /* অফলাইন/ভুল হলে cache-এর নাম/ছবিই চলবে */ render(); }
  }

  window.ITQA_PROFILE = {
    get name() { return prof.name; },
    get photo() { return prof.photo; },
    get email() { return prof.email; },
    examName: examName, autoName: autoName,
    refresh: load
  };
  window.addEventListener('itqa-auth', function () { prof.loaded = false; loadingUid = ''; load(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { buildPanel(); load(); });
  else { buildPanel(); load(); }
  /* auth তৈরি হতে দেরি হলে কয়েকবার দেখে নেওয়া */
  var tries = 0, iv = setInterval(function () {
    tries++;
    if (cloud()) { load(); clearInterval(iv); }
    else if (tries > 40) clearInterval(iv);
  }, 500);
})();
