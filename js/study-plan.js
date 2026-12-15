/* ======================================================================
   স্টাডি প্ল্যান — ১ থেকে ৭ দিনের প্ল্যান, টার্গেট, রিমাইন্ডার
   - প্ল্যান: শিরোনাম, শুরুর তারিখ, ১–৭ দিন। প্রতিদিনের টার্গেট:
     বিষয়, তারিখ, শুরুর সময়, কতক্ষণ (মিনিট), পরিমাণ (যেমন ৫০ MCQ)।
   - রিমাইন্ডার: টার্গেটের আগে বেছে নেওয়া মিনিটে (৫/১০/১৫/৩০)
     ভাসমান কার্ড (floating notification) + অনুমতি থাকলে browser
     notification। সাইট/অ্যাপ খোলা থাকলেই এটা কাজ করে; অ্যাপ পুরো
     বন্ধ থাকলে native alarm লাগে (AndroidApp bridge থাকলে ডাকা হয়)।
   - টার্গেটের সময়+মেয়াদ পেরিয়ে গেলে আর done না হলে নিজে থেকে
     ❌ ফেইল/মিসড marked হয়ে history-তে থেকে যায়; আবার সময়
     বদলে (reschedule) করা যায়।
   - Data: localStorage 'itqa_studyplan' — itqa_* বলে বিদ্যমান
     cloud sync-এই debounced সিঙ্ক হয়, আলাদা Firestore read নেই।
   ====================================================================== */
(function () {
  'use strict';
  var KEY = 'itqa_studyplan', NKEY = 'turingPlanNotified';

  function bn(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[+d]; }); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(ds, n) {
    var p = String(ds).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n);
    return dateStr(d);
  }
  function startTs(t) {
    var p = String(t.date || '').split('-'), q = String(t.time || '00:00').split(':');
    return new Date(+p[0], +p[1] - 1, +p[2], +q[0] || 0, +q[1] || 0).getTime();
  }
  function endTs(t) { return startTs(t) + (Math.max(1, +t.durMin || 30)) * 60000; }
  /* অবস্থা: done / failed (সময় পেরিয়ে গেছে, হয়নি) / running / upcoming */
  function statusOf(t, now) {
    now = now == null ? Date.now() : now;
    if (t.done) return 'done';
    if (endTs(t) <= now) return 'failed';
    if (startTs(t) <= now) return 'running';
    return 'upcoming';
  }
  function summary(plan, now) {
    var s = { total: 0, done: 0, failed: 0, running: 0, upcoming: 0, pct: 0 };
    (plan && plan.targets || []).forEach(function (t) { s.total++; s[statusOf(t, now)]++; });
    var decided = s.done + s.failed;
    s.pct = decided ? Math.round(s.done * 100 / decided) : 0;
    return s;
  }
  /* রিমাইন্ডার এখন দেওয়ার সময় কিনা: শুরুর remindMin মিনিট আগে থেকে
     শুরুর সময় পর্যন্ত, একবারই (notified তালিকায় থাকলে নয়) */
  function reminderDue(t, remindMin, now, notified) {
    now = now == null ? Date.now() : now;
    if (!t || t.done || statusOf(t, now) === 'failed') return false;
    if (notified && notified[t.id] && notified[t.id] > now) return false; /* snooze */
    var at = startTs(t) - (Math.max(0, +remindMin || 0)) * 60000;
    return now >= at && now < startTs(t) + 60000;
  }
  function cleanPlan(p) {
    if (!p || typeof p !== 'object') return null;
    var days = Math.min(7, Math.max(1, +p.days || 1));
    return {
      id: String(p.id || ''), title: String(p.title || 'স্টাডি প্ল্যান').slice(0, 60),
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(p.startDate || '') ? p.startDate : dateStr(new Date()),
      days: days, remindMin: [0, 5, 10, 15, 30].indexOf(+p.remindMin) >= 0 ? +p.remindMin : 10,
      targets: (Array.isArray(p.targets) ? p.targets : []).slice(0, 200).map(function (t) {
        return { id: String(t.id || ''), title: String(t.title || '').slice(0, 80),
          date: /^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? t.date : dateStr(new Date()),
          time: /^\d{2}:\d{2}$/.test(t.time || '') ? t.time : '09:00',
          durMin: Math.min(600, Math.max(5, +t.durMin || 30)),
          amount: String(t.amount || '').slice(0, 40), done: !!t.done, failed: !!t.failed };
      }).filter(function (t) { return t.id && t.title; })
    };
  }

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { bn: bn, addDays: addDays, startTs: startTs, endTs: endTs, statusOf: statusOf, summary: summary, reminderDue: reminderDue, cleanPlan: cleanPlan };
    }
    return;
  }

  var css = document.createElement('style');
  css.textContent =
    '.planov{position:fixed;inset:0;z-index:2147482400;background:var(--bg);color:var(--fg);overflow:auto;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(24px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
    '.planov .ch{display:flex;align-items:center;gap:8px;position:sticky;top:0;background:var(--bg);padding:6px 0;z-index:1}' +
    '.planov .ch b{flex:1;font-size:16px;min-width:0}' +
    '.planov button{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:10px;padding:7px 12px;font-size:13px;cursor:pointer}' +
    '.planov .sub{color:var(--mut);font-size:12.5px;margin:4px 0 10px;line-height:1.6}' +
    '.planov .card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px 14px;margin:0 0 10px;box-sizing:border-box}' +
    '.planov .card h3{margin:0 0 6px;font-size:15px}' +
    '.planov label{display:block;font-size:12.5px;color:var(--mut);margin:8px 0 3px}' +
    '.planov input,.planov select{width:100%;box-sizing:border-box;border:1px solid var(--border);border-radius:10px;background:var(--bg);color:var(--fg);padding:9px 11px;font:inherit;font-size:14px}' +
    '.planov .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '.planov .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px}' +
    '.planov .pri{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:700;padding:9px 18px}' +
    '.planov .tgt{display:flex;gap:9px;align-items:flex-start;border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin:0 0 8px;background:var(--bg)}' +
    '.planov .tgt .bd{flex:1;min-width:0}' +
    '.planov .tgt .tt{font-weight:700;font-size:14px;overflow-wrap:anywhere}' +
    '.planov .tgt .mt{color:var(--mut);font-size:12.5px;margin-top:2px;line-height:1.6}' +
    '.planov .st{font-size:12px;font-weight:700;padding:2px 9px;border-radius:999px;flex:none}' +
    '.planov .st.done{background:rgba(22,163,74,.13);color:var(--ok)}' +
    '.planov .st.failed{background:rgba(220,38,38,.12);color:#dc2626}' +
    '.planov .st.running{background:rgba(245,158,11,.15);color:#b45309}' +
    '.planov .st.upcoming{background:var(--acc-soft);color:var(--acc)}' +
    '.planov .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}' +
    '.planov .acts button{padding:5px 10px;font-size:12.5px}' +
    '.planov .dayh{font-weight:700;margin:14px 0 8px;font-size:14px}' +
    '.planov .empty{text-align:center;color:var(--mut);padding:26px 14px;font-size:14px;line-height:1.7}' +
    '.planfloat{position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:2147483000;background:var(--card);color:var(--fg);border:1px solid var(--acc);border-radius:16px;padding:14px 16px;box-shadow:0 12px 34px rgba(0,0,0,.35);box-sizing:border-box}' +
    '.planfloat b{font-size:15px}.planfloat p{margin:4px 0 10px;font-size:13.5px;line-height:1.6}' +
    '.planfloat .row{display:flex;gap:8px;flex-wrap:wrap}' +
    '.planfloat button{border:1px solid var(--border);background:var(--bg);color:var(--fg);border-radius:10px;padding:8px 14px;font-size:13px;cursor:pointer}' +
    '.planfloat .pri{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:700}';
  document.head.appendChild(css);

  var ov = null, editing = null; /* editing = target id */
  function load() {
    var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!o || !Array.isArray(o.plans)) o = { plans: [], activeId: '' };
    o.plans = o.plans.map(cleanPlan).filter(Boolean);
    if (!o.plans.some(function (p) { return p.id === o.activeId; })) o.activeId = o.plans.length ? o.plans[0].id : '';
    return o;
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} scheduleNative(o); }
  function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function active(o) { return o.plans.filter(function (p) { return p.id === o.activeId; })[0] || null; }

  /* মেয়াদ পেরোনো টার্গেট ❌ ফেইল marked করে রাখা (history-তে থাকে) */
  function markFailed(o) {
    var now = Date.now(), changed = false;
    o.plans.forEach(function (p) {
      p.targets.forEach(function (t) {
        if (!t.done && !t.failed && endTs(t) <= now) { t.failed = true; changed = true; }
      });
    });
    if (changed) save(o);
    return o;
  }

  /* ---------- রিমাইন্ডার ---------- */
  function notified() {
    var o = null; try { o = JSON.parse(localStorage.getItem(NKEY) || 'null'); } catch (e) {}
    return o && typeof o === 'object' ? o : {};
  }
  function setNotified(id, until) {
    var o = notified(), now = Date.now();
    Object.keys(o).forEach(function (k) { if (o[k] < now - 86400000) delete o[k]; });
    o[id] = until;
    try { localStorage.setItem(NKEY, JSON.stringify(o)); } catch (e) {}
  }
  var floatEl = null;
  function showFloat(plan, t) {
    if (floatEl) floatEl.remove();
    floatEl = document.createElement('div');
    floatEl.className = 'planfloat'; floatEl.setAttribute('role', 'alert');
    var mins = Math.max(0, Math.round((startTs(t) - Date.now()) / 60000));
    floatEl.innerHTML = '<b>⏰ স্টাডি রিমাইন্ডার</b><p><b>' + esc(t.title) + '</b>' +
      (t.amount ? ' · ' + esc(t.amount) : '') + '<br>' +
      (mins > 0 ? bn(mins) + ' মিনিট পর শুরু (' + bn(t.time) + ')' : 'এখনই শুরু (' + bn(t.time) + ')') +
      ' · ' + bn(t.durMin) + ' মিনিটের টার্গেট</p>' +
      '<div class="row"><button type="button" class="pri" data-a="start">▶ এখনই শুরু করি</button>' +
      '<button type="button" data-a="snooze">৫ মিনিট পরে মনে করাও</button>' +
      '<button type="button" data-a="x">বন্ধ করুন</button></div>';
    document.body.appendChild(floatEl);
    floatEl.querySelector('[data-a="x"]').onclick = function () { setNotified(t.id, Date.now() + 86400000); floatEl.remove(); floatEl = null; };
    floatEl.querySelector('[data-a="snooze"]').onclick = function () { setNotified(t.id, Date.now() + 5 * 60000); floatEl.remove(); floatEl = null; };
    floatEl.querySelector('[data-a="start"]').onclick = function () { setNotified(t.id, Date.now() + 86400000); floatEl.remove(); floatEl = null; open(); };
    if (window.Notification && Notification.permission === 'granted') {
      try { new Notification('⏰ স্টাডি রিমাইন্ডার: ' + t.title, { body: (t.amount ? t.amount + ' · ' : '') + t.time + ' থেকে ' + t.durMin + ' মিনিট' }); } catch (e) {}
    }
  }
  function checkReminders() {
    var o = markFailed(load()), n = notified(), now = Date.now();
    for (var i = 0; i < o.plans.length; i++) {
      var p = o.plans[i];
      for (var j = 0; j < p.targets.length; j++) {
        if (reminderDue(p.targets[j], p.remindMin, now, n)) { showFloat(p, p.targets[j]); return; }
      }
    }
    if (ov) render(true);
  }
  /* অ্যাপের native bridge থাকলে বন্ধ অবস্থার alarm-এর জন্য জানানো হয়;
     না থাকলে রিমাইন্ডার শুধু সাইট/অ্যাপ খোলা থাকলেই আসবে। */
  function scheduleNative(o) {
    try {
      var B = window.AndroidApp;
      if (!B || typeof B.scheduleReminder !== 'function') return;
      o.plans.forEach(function (p) {
        p.targets.forEach(function (t) {
          if (!t.done && endTs(t) > Date.now()) {
            B.scheduleReminder(t.id, '⏰ স্টাডি রিমাইন্ডার: ' + t.title,
              (t.amount ? t.amount + ' · ' : '') + t.time + ' থেকে ' + t.durMin + ' মিনিট',
              String(startTs(t) - p.remindMin * 60000));
          }
        });
      });
    } catch (e) {}
  }
  setInterval(checkReminders, 20000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') checkReminders(); });

  /* ---------- UI ---------- */
  function close() { if (ov) { ov.remove(); ov = null; } document.documentElement.style.overflow = ''; editing = null; }
  var ST = { done: '✅ সম্পন্ন', failed: '❌ ফেইল / মিসড', running: '▶ চলছে', upcoming: '⏳ বাকি' };

  function targetHTML(p, t) {
    var st = statusOf(t);
    return '<div class="tgt"><div class="bd"><div class="tt">' + esc(t.title) + '</div>' +
      '<div class="mt">🕐 ' + bn(t.time) + ' · ' + bn(t.durMin) + ' মিনিট' + (t.amount ? ' · 🎯 ' + esc(t.amount) : '') + '</div>' +
      '<div class="acts">' +
      (t.done ? '<button type="button" data-act="undone" data-id="' + esc(t.id) + '">↩ সম্পন্ন নয়</button>'
              : '<button type="button" data-act="done" data-id="' + esc(t.id) + '">✅ সম্পন্ন করেছি</button>') +
      (st === 'failed' ? '<button type="button" data-act="resched" data-id="' + esc(t.id) + '">📅 আগামীকাল একই সময়ে নিন</button>' : '') +
      '<button type="button" data-act="edit" data-id="' + esc(t.id) + '">✏️ বদলান</button>' +
      '<button type="button" data-act="del" data-id="' + esc(t.id) + '">🗑 মুছুন</button>' +
      '</div></div><span class="st ' + st + '">' + ST[st] + '</span></div>';
  }

  function render(keepScroll) {
    if (!ov) return;
    var st = ov.scrollTop;
    var o = markFailed(load()), p = active(o);
    var h = '<div class="ch"><b>🗓️ স্টাডি প্ল্যান</b><button type="button" id="planX" aria-label="বন্ধ করুন">✕</button></div>' +
      '<p class="sub">১ থেকে ৭ দিনের প্ল্যান বানান, প্রতিদিনের টার্গেটে সময় বসান। সময়ের আগে ভাসমান রিমাইন্ডার আসবে (সাইট/অ্যাপ খোলা থাকলে)। সময় পেরিয়ে গেলে টার্গেট <b>❌ ফেইল</b> marked হয়ে history-তে থেকে যাবে।</p>';
    /* নতুন প্ল্যান */
    h += '<div class="card"><h3>➕ নতুন প্ল্যান</h3>' +
      '<label>প্ল্যানের নাম</label><input id="npTitle" maxlength="60" placeholder="যেমন: ৭ দিনের ICT রিভিশন">' +
      '<div class="grid"><div><label>শুরুর তারিখ</label><input id="npStart" type="date" value="' + dateStr(new Date()) + '"></div>' +
      '<div><label>কত দিনের প্ল্যান (১–৭)</label><select id="npDays">' +
      [1, 2, 3, 4, 5, 6, 7].map(function (d) { return '<option value="' + d + '"' + (d === 7 ? ' selected' : '') + '>' + bn(d) + ' দিন</option>'; }).join('') +
      '</select></div></div>' +
      '<label>রিমাইন্ডার কত মিনিট আগে</label><select id="npRemind">' +
      [5, 10, 15, 30].map(function (m) { return '<option value="' + m + '"' + (m === 10 ? ' selected' : '') + '>' + bn(m) + ' মিনিট আগে</option>'; }).join('') +
      '</select>' +
      '<div class="row"><button type="button" class="pri" id="npCreate">প্ল্যান বানান</button>' +
      (window.Notification && Notification.permission !== 'granted'
        ? '<button type="button" id="planNotif">🔔 ব্রাউজার নোটিফিকেশন চালু করুন</button>' : '') +
      '</div></div>';
    if (o.plans.length > 1) {
      h += '<div class="card"><label>আমার প্ল্যানগুলো</label><select id="planPick">' +
        o.plans.map(function (x) { return '<option value="' + esc(x.id) + '"' + (p && x.id === p.id ? ' selected' : '') + '>' + esc(x.title) + ' (' + bn(x.days) + ' দিন)</option>'; }).join('') +
        '</select></div>';
    }
    if (!p) {
      h += '<div class="empty">এখনো কোনো প্ল্যান নেই।<br>উপরে নাম, তারিখ আর দিন বেছে প্রথম প্ল্যানটা বানান।</div>';
    } else {
      var s = summary(p);
      h += '<div class="card"><h3>' + esc(p.title) + '</h3>' +
        '<div class="mt" style="color:var(--mut);font-size:13px;line-height:1.7">' +
        bn(p.startDate) + ' থেকে ' + bn(addDays(p.startDate, p.days - 1)) + ' · ' + bn(p.days) + ' দিন · রিমাইন্ডার ' + bn(p.remindMin) + ' মিনিট আগে<br>' +
        'মোট টার্গেট ' + bn(s.total) + ' · ✅ ' + bn(s.done) + ' · ❌ ' + bn(s.failed) + ' · ▶ ' + bn(s.running) + ' · ⏳ ' + bn(s.upcoming) +
        (s.done + s.failed ? ' · সাফল্য <b>' + bn(s.pct) + '%</b>' : '') + '</div>' +
        '<div class="row"><button type="button" id="planDel">🗑 এই প্ল্যান মুছুন</button></div></div>';
      /* টার্গেট যোগ/বদল */
      var ed = editing ? p.targets.filter(function (t) { return t.id === editing; })[0] : null;
      h += '<div class="card"><h3>' + (ed ? '✏️ টার্গেট বদলান' : '🎯 টার্গেট যোগ করুন') + '</h3>' +
        '<label>বিষয় / টপিক</label><input id="tgTitle" maxlength="80" placeholder="যেমন: ডেটাবেস MCQ" value="' + esc(ed ? ed.title : '') + '">' +
        '<div class="grid"><div><label>তারিখ</label><input id="tgDate" type="date" min="' + p.startDate + '" max="' + addDays(p.startDate, p.days - 1) + '" value="' + (ed ? ed.date : p.startDate) + '"></div>' +
        '<div><label>শুরুর সময়</label><input id="tgTime" type="time" value="' + (ed ? ed.time : '09:00') + '"></div></div>' +
        '<div class="grid"><div><label>কতক্ষণ (মিনিট)</label><input id="tgDur" type="number" min="5" max="600" step="5" value="' + (ed ? ed.durMin : 60) + '"></div>' +
        '<div><label>পরিমাণ (ইচ্ছামতো)</label><input id="tgAmt" maxlength="40" placeholder="যেমন: ৫০টা MCQ" value="' + esc(ed ? ed.amount : '') + '"></div></div>' +
        '<div class="row"><button type="button" class="pri" id="tgSave">' + (ed ? 'সেভ করুন' : 'টার্গেট যোগ করুন') + '</button>' +
        (ed ? '<button type="button" id="tgCancel">বাতিল</button>' : '') + '</div></div>';
      if (!p.targets.length) h += '<div class="empty">এই প্ল্যানে এখনো টার্গেট নেই।<br>উপরে প্রথম টার্গেটটা যোগ করুন।</div>';
      for (var d = 0; d < p.days; d++) {
        var ds = addDays(p.startDate, d);
        var dayT = p.targets.filter(function (t) { return t.date === ds; })
          .sort(function (a, b) { return startTs(a) - startTs(b); });
        h += '<div class="dayh">দিন ' + bn(d + 1) + ' · ' + bn(ds) + (ds === dateStr(new Date()) ? ' (আজ)' : '') + '</div>';
        h += dayT.length ? dayT.map(function (t) { return targetHTML(p, t); }).join('')
          : '<div class="sub">এই দিনে কোনো টার্গেট নেই।</div>';
      }
      var outside = p.targets.filter(function (t) { return t.date < p.startDate || t.date > addDays(p.startDate, p.days - 1); });
      if (outside.length) {
        h += '<div class="dayh">প্ল্যানের বাইরের তারিখে সরানো টার্গেট</div>' +
          outside.sort(function (a, b) { return startTs(a) - startTs(b); }).map(function (t) { return targetHTML(p, t); }).join('');
      }
    }
    ov.innerHTML = h;
    if (keepScroll) ov.scrollTop = st;
    bind(o, p);
  }

  function bind(o, p) {
    ov.querySelector('#planX').onclick = close;
    var notif = ov.querySelector('#planNotif');
    if (notif) notif.onclick = function () {
      if (window.Notification) Notification.requestPermission().then(function () { render(true); });
    };
    ov.querySelector('#npCreate').onclick = function () {
      var title = ov.querySelector('#npTitle').value.trim() || 'স্টাডি প্ল্যান';
      var np = cleanPlan({ id: uid(), title: title, startDate: ov.querySelector('#npStart').value,
        days: +ov.querySelector('#npDays').value, remindMin: +ov.querySelector('#npRemind').value, targets: [] });
      o.plans.unshift(np); o.activeId = np.id; save(o); render(false);
    };
    var pick = ov.querySelector('#planPick');
    if (pick) pick.onchange = function () { o.activeId = pick.value; editing = null; save(o); render(false); };
    if (!p) return;
    var del = ov.querySelector('#planDel');
    if (del) del.onclick = function () {
      if (!window.confirm('“' + p.title + '” প্ল্যানটা মুছে ফেলবেন?')) return;
      o.plans = o.plans.filter(function (x) { return x.id !== p.id; });
      o.activeId = o.plans.length ? o.plans[0].id : ''; editing = null; save(o); render(false);
    };
    var cancel = ov.querySelector('#tgCancel');
    if (cancel) cancel.onclick = function () { editing = null; render(true); };
    ov.querySelector('#tgSave').onclick = function () {
      var title = ov.querySelector('#tgTitle').value.trim();
      if (!title) { ov.querySelector('#tgTitle').focus(); return; }
      var data = { title: title.slice(0, 80), date: ov.querySelector('#tgDate').value || p.startDate,
        time: ov.querySelector('#tgTime').value || '09:00',
        durMin: Math.min(600, Math.max(5, +ov.querySelector('#tgDur').value || 60)),
        amount: ov.querySelector('#tgAmt').value.trim().slice(0, 40) };
      if (editing) {
        p.targets.forEach(function (t) {
          if (t.id === editing) { Object.assign(t, data); if (endTs(t) > Date.now()) t.failed = false; }
        });
        setNotified(editing, 0); editing = null;
      } else {
        p.targets.push(Object.assign({ id: uid(), done: false, failed: false }, data));
      }
      save(o); render(true);
    };
    Array.prototype.forEach.call(ov.querySelectorAll('[data-act]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-id'), act = b.getAttribute('data-act');
        var t = p.targets.filter(function (x) { return x.id === id; })[0];
        if (!t) return;
        if (act === 'done') { t.done = true; t.failed = false; }
        else if (act === 'undone') { t.done = false; if (endTs(t) <= Date.now()) t.failed = true; }
        else if (act === 'del') {
          if (!window.confirm('এই টার্গেটটা মুছে ফেলবেন?')) return;
          p.targets = p.targets.filter(function (x) { return x.id !== id; });
        } else if (act === 'edit') { editing = id; render(true); ov.scrollTop = 0; return; }
        else if (act === 'resched') {
          t.date = addDays(dateStr(new Date()), 1); t.failed = false; t.done = false; setNotified(id, 0);
        }
        save(o); render(true);
      };
    });
  }

  function open() {
    close();
    ov = document.createElement('div');
    ov.className = 'planov'; ov.id = 'planRoot';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'স্টাডি প্ল্যান');
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    render(false);
    scheduleNative(load());
  }

  window.StudyPlan = { open: open, close: close };
  /* পেজ খুললেই ফেইল marking + রিমাইন্ডার যাচাই (কোনো Firestore read নয়) */
  setTimeout(checkReminders, 1500);
})();
