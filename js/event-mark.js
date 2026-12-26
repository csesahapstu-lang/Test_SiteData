/* 📅 Event mark (z283, test) — star/revision-এর মতোই marker।
   Data একই 'itqa' key-র ভেতরে ev:{list,live,marks} — তাই sync একই
   debounce-এ (শেষ বদলের ১০s পর / সর্বোচ্চ ৪৫s-এ একবার, ১০০ mark-এ
   মাত্র ২ write)। আলাদা collection/watch/poll নেই, quota বাড়তি শূন্য।
   Live event যেটা select, প্রশ্নের card-এ 📅 চাপলে সেই event-এ mark;
   filter/sorting-এ event বাছলেই পড়ার জায়গায় শুধু ওই প্রশ্নগুলো। */
(function () {
  'use strict';
  if (window.TuringEvent) return;
  var cacheRaw = null, cacheEv = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function readAll() { try { return JSON.parse(localStorage.getItem('itqa') || '{}') || {}; } catch (e) { return {}; } }
  function norm(ev) {
    ev = (ev && typeof ev === 'object') ? ev : {};
    ev.list = Array.isArray(ev.list) ? ev.list.filter(function (e) { return e && e.id && e.name; }) : [];
    ev.list.forEach(function (e) { e.topics = Array.isArray(e.topics) ? e.topics.map(Number).filter(function (n) { return n > 0; }) : []; });
    ev.marks = (ev.marks && typeof ev.marks === 'object') ? ev.marks : {};
    if (!ev.list.some(function (e) { return e.id === ev.live; })) ev.live = ev.list.length ? ev.list[0].id : '';
    return ev;
  }
  function get() {
    var raw = null; try { raw = localStorage.getItem('itqa'); } catch (e) {}
    if (raw === cacheRaw && cacheEv) return cacheEv;
    cacheRaw = raw; cacheEv = norm(readAll().ev); return cacheEv;
  }
  function save(ev) {
    var all = readAll(); all.ev = norm(ev);
    try { localStorage.setItem('itqa', JSON.stringify(all)); } catch (e) {}
    cacheRaw = null; refreshFilters(); paintButtons();
  }
  function live() { var ev = get(); return ev.list.filter(function (e) { return e.id === ev.live; })[0] || null; }
  function has(qid, evId) { var m = get().marks[qid]; return !!(m && m.indexOf(evId) >= 0); }
  function count(evId) { var mk = get().marks, n = 0; Object.keys(mk).forEach(function (q) { if (mk[q].indexOf(evId) >= 0) n++; }); return n; }
  function toggle(qid) {
    var ev = get(), L = live();
    if (!L) { open(); return false; }
    var m = (ev.marks[qid] || []).slice(), i = m.indexOf(L.id);
    if (i >= 0) m.splice(i, 1); else m.push(L.id);
    if (m.length) ev.marks[qid] = m; else delete ev.marks[qid];
    save(ev); return i < 0;
  }
  function create(name, date) {
    name = String(name || '').trim().slice(0, 60); if (!name) return null;
    var ev = get(), id = 'ev' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    ev.list.push({ id: id, name: name, date: String(date || '').slice(0, 10), topics: [] });
    ev.live = id; save(ev); return id;
  }
  function rename(id, name, date) {
    var ev = get(); ev.list.forEach(function (e) { if (e.id === id) { e.name = String(name || e.name).trim().slice(0, 60) || e.name; if (date != null) e.date = String(date).slice(0, 10); } });
    save(ev);
  }
  function remove(id) {
    var ev = get(); ev.list = ev.list.filter(function (e) { return e.id !== id; });
    Object.keys(ev.marks).forEach(function (q) { ev.marks[q] = ev.marks[q].filter(function (x) { return x !== id; }); if (!ev.marks[q].length) delete ev.marks[q]; });
    save(ev);
  }
  function setLive(id) { var ev = get(); ev.live = id; save(ev); }
  /* topic = syllabus অধ্যায় (#ch তালিকা, বাড়তি load/quota শূন্য) */
  function setTopics(id, topics) { var ev = get(); ev.list.forEach(function (e) { if (e.id === id) e.topics = (topics || []).map(Number).filter(function (n) { return n > 0; }); }); save(ev); }
  function topicOk(evId, ch) { var e = get().list.filter(function (x) { return x.id === evId; })[0]; if (!e || !e.topics || !e.topics.length) return true; return e.topics.indexOf(+ch) >= 0; }
  /* ---- z293: দিন গোনা/reminder, পড়া progress, share (weak auto-যোগ নয়) ---- */
  function daysLeft(date, now) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return null;
    var t = String(date).split('-'), target = Date.UTC(+t[0], +t[1] - 1, +t[2]);
    var d = now ? new Date(now) : new Date();
    var today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((target - today) / 86400000);
  }
  function countdownText(e) {
    var n = daysLeft(e && e.date);
    if (n == null) return '';
    if (n < 0) return '⏰ পরীক্ষা ' + (-n) + ' দিন আগে হয়ে গেছে';
    if (n === 0) return '⏰ আজই পরীক্ষা!';
    if (n === 1) return '⏰ আগামীকাল পরীক্ষা';
    return '⏰ আর ' + n + ' দিন বাকি';
  }
  function progress(id) {
    var mk = get().marks, read = readAll().read || {}, total = 0, done = 0;
    Object.keys(mk).forEach(function (q) { if (mk[q].indexOf(id) >= 0) { total++; if (read[q]) done++; } });
    var e = get().list.filter(function (x) { return x.id === id; })[0], n = e ? daysLeft(e.date) : null;
    var left = total - done;
    return { total: total, done: done, left: left, pct: total ? Math.round(done * 100 / total) : 0,
      perDay: (n != null && n > 0 && left > 0) ? Math.ceil(left / n) : (left > 0 && n === 0 ? left : 0) };
  }
  function b64e(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(str) { str = String(str).replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; return decodeURIComponent(escape(atob(str))); }
  function shareData(id) {
    var e = get().list.filter(function (x) { return x.id === id; })[0]; if (!e) return null;
    var ids = Object.keys(get().marks).filter(function (q) { return get().marks[q].indexOf(id) >= 0; }).slice(0, 2000);
    return { v: 1, name: e.name, date: e.date || '', topics: e.topics || [], ids: ids };
  }
  function shareLink(id, base) {
    var d = shareData(id); if (!d) return '';
    var b = base || (window.location ? window.location.href.split('#')[0] : '');
    return b + '#event=' + b64e(JSON.stringify(d));
  }
  function importShare(str) {
    var d; try { d = JSON.parse(b64d(str)); } catch (e) { return null; }
    if (!d || d.v !== 1 || !String(d.name || '').trim() || !Array.isArray(d.ids)) return null;
    var id = create(String(d.name).slice(0, 60), /^\d{4}-\d{2}-\d{2}$/.test(d.date || '') ? d.date : '');
    if (!id) return null;
    var ev = get();
    d.ids.slice(0, 2000).forEach(function (q) {
      q = String(q).slice(0, 80); if (!q) return;
      ev.marks[q] = ev.marks[q] || []; if (ev.marks[q].indexOf(id) < 0) ev.marks[q].push(id);
    });
    ev.list.forEach(function (e) { if (e.id === id) e.topics = Array.isArray(d.topics) ? d.topics.map(Number).filter(function (n) { return n > 0; }) : []; });
    save(ev); return id;
  }
  function reminderDue(now) {
    return get().list.filter(function (e) { var n = daysLeft(e.date, now); return n != null && n >= 0 && n <= 7; });
  }
  function checkReminder() {
    var due = reminderDue(); if (!due.length || !document.body) return;
    var key = 'itqa_ev_remind_' + new Date().toISOString().slice(0, 10);
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) {}
    var msg = due.map(function (e) { var pr = progress(e.id); return e.name + ': ' + countdownText(e) + ', পড়া বাকি ' + pr.left + 'টি'; }).join(' · ');
    if (window.Notification && Notification.permission === 'granted') { try { new Notification('📅 Event reminder', { body: msg }); } catch (e) {} }
    var bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483001;background:var(--card,#16233a);color:var(--fg,#e8eef7);border:1px solid var(--border,#334);border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between';
    bar.innerHTML = '<span>📅 ' + esc(msg) + '</span><button type="button">ঠিক আছে</button>';
    bar.querySelector('button').onclick = function () { bar.remove(); };
    document.body.appendChild(bar);
  }
  function syllabusTopics() {
    var sel = document.getElementById('ch') || document.getElementById('mcqCh'), out = [];
    if (sel) sel.querySelectorAll('option').forEach(function (o) { if (+o.value > 0) out.push({ ch: +o.value, name: o.textContent }); });
    return out;
  }
  /* event চালু থাকলে অন্য status/sorting option বন্ধ; chapter/difficulty/
     keyword search (#s)/voice অপরিবর্তিত চালু। 'all' শুধু বের হওয়ার জন্য। */
  function applyEventMode() {
    ['st', 'mcqSt'].forEach(function (id) {
      var sel = document.getElementById(id); if (!sel) return;
      var on = sel.value.indexOf('ev:') === 0;
      sel.querySelectorAll('option').forEach(function (o) {
        o.disabled = on && o.value !== 'all' && o.value.indexOf('ev:') !== 0;
      });
      sel.title = on ? 'Event চালু — অন্য sorting বন্ধ, chapter/difficulty/search চালু' : '';
    });
    ['ch', 'df', 'mcqCh', 'mcqDiff', 's'].forEach(function (id) { var el = document.getElementById(id); if (el) el.disabled = false; });
  }
  document.addEventListener('change', function (e) {
    if (e.target && (e.target.id === 'st' || e.target.id === 'mcqSt')) applyEventMode();
  }, true);

  /* ---- card button label (payload card() বোতাম বসায়, এখানে রঙ/নাম) ---- */
  function paintButtons() {
    var L = live();
    document.querySelectorAll('[data-act="evmark"]').forEach(function (b) {
      var on = L && has(b.getAttribute('data-id'), L.id);
      b.classList.toggle('on', !!on); b.classList.toggle('o', !on);
      var nt = L ? ((on ? '✓ 📅 ' : '📅 ') + L.name) : '📅 Event'; if (b.textContent !== nt) b.textContent = nt;
      b.title = L ? ('Live event: ' + L.name + ' — চাপলে mark/খুলবে') : 'আগে Event বানান';
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act="evmark"]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    toggle(b.getAttribute('data-id'));
  }, true);

  /* ---- filter/sorting: #st (Written) ও #mcqSt (MCQ)-তে event option ---- */
  function refreshFilters() {
    [['st'], ['mcqSt']].forEach(function (x) {
      var sel = document.getElementById(x[0]); if (!sel) return;
      var sig = get().list.map(function (e) { return e.id + ':' + count(e.id); }).join('|');
      if (sel.getAttribute('data-ev-sig') === sig) { applyEventMode(); return; }
      sel.setAttribute('data-ev-sig', sig);
      var cur = sel.value;
      sel.querySelectorAll('option[data-ev]').forEach(function (o) { o.remove(); });
      get().list.forEach(function (ev) {
        var o = document.createElement('option');
        o.value = 'ev:' + ev.id; o.setAttribute('data-ev', '1');
        o.textContent = '📅 ' + ev.name + ' (' + count(ev.id) + ')';
        sel.appendChild(o);
      });
      if (cur && sel.querySelector('option[value="' + cur + '"]')) sel.value = cur;
    });
    applyEventMode();
  }
  var obsBusy = false;
  var obs = new MutationObserver(function () { if (obsBusy) return; obsBusy = true; obs.disconnect(); try { refreshFilters(); paintButtons(); } catch (e) {} startObs(); obsBusy = false; });
  function startObs() { if (document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  if (document.body) startObs(); else document.addEventListener('DOMContentLoaded', startObs);

  /* ---- Event module page ---- */
  function open() {
    close();
    var ev = get(), L = live();
    var d = document.createElement('div'); d.id = 'evPage';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;overflow:auto;background:var(--bg,#0b1220);color:var(--fg,#e8eef7);padding:18px;font:inherit';
    var rows = ev.list.map(function (e) {
      var isLive = L && e.id === L.id;
      return '<div style="border:1px solid var(--border,#334);border-radius:14px;padding:14px;margin:10px 0">' +
        '<b>📅 ' + esc(e.name) + '</b>' + (isLive ? ' <span style="color:#34d399">● Live</span>' : '') +
        '<div style="opacity:.8;margin:4px 0">' + (e.date ? 'পরীক্ষা: ' + esc(e.date) + ' · ' + countdownText(e) + ' · ' : '') + count(e.id) + 'টি প্রশ্ন mark করা' + (e.topics && e.topics.length ? ' · 🎯 ' + e.topics.length + 'টি টপিক' : '') + '</div>' +
        (function () { var pr = progress(e.id); return '<div style="margin:8px 0"><div style="height:8px;border-radius:99px;background:rgba(127,127,127,.25);overflow:hidden"><div style="height:100%;width:' + pr.pct + '%;background:#34d399"></div></div><div style="opacity:.85;margin-top:4px">পড়া ' + pr.done + '/' + pr.total + ' (' + pr.pct + '%) · বাকি ' + pr.left + 'টি' + (pr.perDay ? ' · দিনে অন্তত ' + pr.perDay + 'টি পড়লে শেষ হবে' : '') + '</div></div>'; })() +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
        (isLive ? '' : '<button data-evact="live" data-id="' + e.id + '">Live করুন</button>') +
        '<button data-evact="read" data-id="' + e.id + '">▶ পড়ুন</button>' +
        '<button data-evact="topics" data-id="' + e.id + '">🎯 টপিক বাছুন</button>' +
        '<button data-evact="share" data-id="' + e.id + '">🔗 Share</button>' +
        '<button data-evact="rename" data-id="' + e.id + '">✏️ নাম/তারিখ</button>' +
        '<button data-evact="del" data-id="' + e.id + '">🗑 মুছুন</button></div></div>';
    }).join('');
    d.innerHTML = '<button id="evClose" style="float:right">✕ বন্ধ</button><h2>📅 Event</h2>' +
      '<p style="opacity:.85">নির্দিষ্ট পরীক্ষার জন্য প্রশ্ন গুছিয়ে রাখুন। Live event select থাকলে প্রশ্নের card-এ 📅 চাপলেই সেই event-এ mark হবে। পরে filter-এ event বাছলেই শুধু ওই প্রশ্নগুলো আসবে।</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0"><input id="evName" maxlength="60" placeholder="Event-এর নাম (যেমন: ব্যাংক AD পরীক্ষা)" style="flex:1;min-width:180px;padding:10px;border-radius:10px">' +
      '<input id="evDate" type="date" style="padding:10px;border-radius:10px"><button id="evCreate">＋ Event বানান</button></div>' +
      '<p><button id="evRemind">🔔 Reminder চালু করুন</button> <span style="opacity:.8">পরীক্ষার ৭ দিনের মধ্যে দিনে একবার মনে করিয়ে দেবে।</span></p>' +
      (rows || '<p>এখনো কোনো event নেই। উপরে নাম দিয়ে প্রথমটা বানান।</p>');
    document.body.appendChild(d);
    d.querySelector('#evClose').onclick = close;
    d.querySelector('#evCreate').onclick = function () {
      var n = d.querySelector('#evName').value.trim();
      if (!n) { d.querySelector('#evName').focus(); return; }
      create(n, d.querySelector('#evDate').value); open();
    };
    d.querySelector('#evRemind').onclick = function () {
      if (!window.Notification) { window.alert('এই browser-এ notification নেই — site খুললেই reminder bar দেখাবে।'); return; }
      Notification.requestPermission().then(function (r) { window.alert(r === 'granted' ? 'Reminder চালু হয়েছে।' : 'Notification বন্ধ আছে — site খুললেই reminder bar দেখাবে।'); });
    };
    d.querySelectorAll('[data-evact]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-id'), act = b.getAttribute('data-evact'), e2 = get().list.filter(function (x) { return x.id === id; })[0];
        if (act === 'share') {
          var link = shareLink(id);
          if (navigator.share) navigator.share({ title: '📅 ' + e2.name, text: e2.name + ' event-এর প্রশ্ন', url: link }).catch(function () {});
          else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { window.alert('Share link copy হয়েছে।'); }, function () { window.prompt('Share link copy করুন', link); });
          else window.prompt('Share link copy করুন', link);
        }
        else if (act === 'live') { setLive(id); open(); }
        else if (act === 'del') { if (window.confirm('Event মুছবেন? Mark-গুলোও যাবে।')) { remove(id); open(); } }
        else if (act === 'rename') {
          var n = window.prompt('Event-এর নাম', e2.name); if (n == null) return;
          var dt = window.prompt('পরীক্ষার তারিখ (YYYY-MM-DD, খালি রাখা যাবে)', e2.date || ''); if (dt == null) return;
          rename(id, n, dt); open();
        } else if (act === 'topics') {
          var tops = syllabusTopics(), cur2 = (e2.topics || []).slice();
          var box = document.createElement('div');
          box.style.cssText = 'border:1px solid var(--border,#334);border-radius:14px;padding:14px;margin:10px 0';
          box.innerHTML = '<b>🎯 ' + esc(e2.name) + ' — সিলেবাসের টপিক (অধ্যায়) বাছুন</b><p style="opacity:.8">কিছু না বাছলে সব mark করা প্রশ্ন আসবে। বাছলে শুধু ওই টপিকের mark করা প্রশ্ন।</p>' +
            (tops.length ? tops.map(function (t) { return '<label style="display:block;padding:4px 0"><input type="checkbox" data-evtopic="' + t.ch + '"' + (cur2.indexOf(t.ch) >= 0 ? ' checked' : '') + '> ' + esc(t.name) + '</label>'; }).join('') : '<p>টপিক তালিকা এখনো load হয়নি — আগে Written/MCQ পড়ার জায়গা খুলুন।</p>') +
            '<button data-evtopic-done="1" style="margin-top:10px">✓ ঠিক আছে</button>';
          b.parentNode.parentNode.appendChild(box);
          box.querySelector('[data-evtopic-done]').onclick = function () {
            var picked = []; box.querySelectorAll('[data-evtopic]:checked').forEach(function (c) { picked.push(+c.getAttribute('data-evtopic')); });
            setTopics(id, picked); open();
          };
        } else if (act === 'read') {
          setLive(id); close(); refreshFilters();
          var sel = document.getElementById('st') || document.getElementById('mcqSt');
          if (sel) { sel.value = 'ev:' + id; sel.dispatchEvent(new Event('change', { bubbles: true })); }
          window.scrollTo(0, 0);
        }
      };
    });
  }
  function close() { var d = document.getElementById('evPage'); if (d) d.remove(); }

  window.TuringEvent = { get: get, live: live, has: has, count: count, toggle: toggle, create: create, rename: rename, remove: remove, setLive: setLive, setTopics: setTopics, topicOk: topicOk, syllabusTopics: syllabusTopics, applyEventMode: applyEventMode, open: open, close: close, refreshFilters: refreshFilters, daysLeft: daysLeft, countdownText: countdownText, progress: progress, shareData: shareData, shareLink: shareLink, importShare: importShare, reminderDue: reminderDue, checkReminder: checkReminder };

  /* ---- registry: search alias + Guide (NEW) + Admin per-user control ---- */
  function reg() {
    if (!window.ITQA_MODULES || !window.ITQA_MODULES.register) return false;
    window.ITQA_MODULES.register({
      id: 'event-mark', title: '📅 Event', icon: '📅', category: 'System', api: 'TuringEvent',
      aliases: 'event ইভেন্ট পরীক্ষা প্রস্তুতি mark মার্ক live exam preparation specific',
      desc: 'নির্দিষ্ট পরীক্ষার জন্য প্রশ্ন mark করে গুছিয়ে রাখা',
      open: open,
      controls: [
        { type: 'view', label: 'State', path: 'values.event-mark' },
        { type: 'toggle', label: 'চালু/বন্ধ', path: 'disabled.event-mark' },
        { type: 'reset', label: 'Progress reset', path: 'progress.event-mark' }
      ],
      guide: {
        bn: '<h3>📅 Event (নতুন)</h3><ul><li><b>কোথায়:</b> search-এ “event” লিখুন, অথবা প্রশ্নের card-এর 📅 বাটন।</li><li><b>ধাপ:</b> Event বানান (নাম + পরীক্ষার তারিখ) → Live করুন → প্রশ্নের card-এ 📅 চেপে mark করুন → পড়ার filter-এ 📅 event বাছুন, শুধু ওই প্রশ্নগুলো আসবে।</li><li><b>টপিক:</b> Event-এর ভেতরে 🎯 টপিক বাছুন — সিলেবাসের অধ্যায় থেকে বাছলে শুধু ওই টপিকের mark করা প্রশ্ন আসবে।</li><li><b>Event চালু থাকলে</b> অন্য sorting বন্ধ থাকে; শুধু chapter, difficulty, voice আর keyword search চালু থাকে। বের হতে filter-এ “সব স্ট্যাটাস” বাছুন।</li><li><b>পরীক্ষা:</b> Self Assessment-এর নতুন পরীক্ষায় অধ্যায় বাছাইয়ের সঙ্গে Event option আছে — event বাছলেই ওই event-এর mark করা MCQ দিয়ে পরীক্ষা।</li><li><b>দিন গোনা ও reminder:</b> তারিখ থাকলে কত দিন বাকি দেখাবে; ৭ দিনের মধ্যে site খুললে দিনে একবার reminder। 🔔 বাটনে notification চালু করা যাবে।</li><li><b>Progress:</b> mark করা প্রশ্নের কতটা পড়া হয়েছে, কত বাকি, দিনে কতটা পড়তে হবে।</li><li><b>Share:</b> 🔗 Share চাপলে link তৈরি হবে; অন্য user link খুলে confirm করলেই event ও mark তার account-এ যোগ হবে। প্রশ্নের লেখা share হয় না, শুধু প্রশ্নের ID।</li><li><b>সীমা:</b> mark star/revision-এর মতোই sync হয়, আলাদা খরচ নেই। Event মুছলে তার mark-ও যাবে।</li></ul>',
        en: '<h3>📅 Event (new)</h3><ul><li><b>Where:</b> search “event”, or the 📅 button on a question card.</li><li><b>Steps:</b> create an event (name + exam date) → set it Live → tap 📅 on question cards to mark → pick the 📅 event in the reading filter to see only those questions.</li><li><b>Topics:</b> inside an event tap 🎯 Topics — pick syllabus chapters to see only marked questions from those topics.</li><li><b>While an event is on</b> other sorting is off; only chapter, difficulty, voice and keyword search stay on. Pick “All status” in the filter to exit.</li><li><b>Exam:</b> in Self Assessment → New exam, next to chapter selection, pick an Event to sit an exam from that event marked MCQs.</li><li><b>Countdown & reminder:</b> with a date it shows days left; within 7 days, opening the site reminds once a day. Use 🔔 to enable notifications.</li><li><b>Progress:</b> how many marked questions are read, how many remain, and how many per day to finish.</li><li><b>Share:</b> tap 🔗 Share for a link; another user opening it and confirming gets the event and its marks. Only question IDs are shared, never question text.</li><li><b>Limits:</b> marks sync like star/revision at no extra cost. Deleting an event removes its marks.</li></ul>'
      }
    });
    return true;
  }
  if (!reg()) { var t = setInterval(function () { if (reg()) clearInterval(t); }, 500); setTimeout(function () { clearInterval(t); }, 15000); }

  /* ---- sidebar/rail বাটন (z290): আগে Event শুধু Admin search-এ ছিল,
     user sidebar/search-এ ছিল না বলেই পাওয়া যাচ্ছিল না ---- */
  function setIcon(el) {
    var old = el.querySelector('svg,img,[class*="icon"],[class*="ico"]');
    var holder = document.createElement('span'); holder.textContent = '📅';
    holder.style.cssText = 'display:inline-flex;flex:none;font-size:19px;line-height:1';
    if (old && old.parentNode) old.parentNode.replaceChild(holder, old);
    else el.insertBefore(holder, el.firstChild);
  }
  function injectNav() {
    var nav = document.getElementById('glossyNav');
    if (nav && !nav.querySelector('[data-go="event-mark"]')) {
      var sample = nav.querySelector('.gn-item[data-go]');
      if (sample) {
        var item = sample.cloneNode(true);
        item.setAttribute('data-go', 'event-mark');
        item.removeAttribute('data-sb-hidden'); item.style.display = '';
        item.classList.remove('active');
        var walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT), nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(function (n, i) { n.textContent = i === nodes.length - 1 ? 'Event' : ''; });
        if (!nodes.length) item.textContent = '📅 Event';
        item.title = 'Event — নির্দিষ্ট পরীক্ষার প্রশ্ন mark'; setIcon(item);
        var anchor = nav.querySelector('.gn-item[data-go="roadmap"]') || nav.querySelector('.gn-item[data-go="voicesearch"]');
        if (anchor && anchor.parentNode === nav) nav.insertBefore(item, anchor.nextSibling);
        else nav.appendChild(item);
      }
    }
    var rail = document.getElementById('appRail');
    if (rail && !rail.querySelector('[data-go="event-mark"]')) {
      var rs = rail.querySelector('[data-go="roadmap"],[data-go="home"],[data-go]');
      if (rs) {
        var rb = rs.cloneNode(true);
        rb.setAttribute('data-go', 'event-mark');
        rb.removeAttribute('data-sb-hidden'); rb.style.display = '';
        rb.classList.remove('active');
        rb.title = 'Event'; rb.setAttribute('aria-label', 'Event');
        var rw = document.createTreeWalker(rb, NodeFilter.SHOW_TEXT), rn = [];
        while (rw.nextNode()) rn.push(rw.currentNode);
        rn.forEach(function (n) { n.textContent = ''; });
        setIcon(rb);
        var spacer = rail.querySelector('.rail-spacer');
        if (spacer) rail.insertBefore(rb, spacer); else rail.appendChild(rb);
      }
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-go="event-mark"]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    open();
  }, true);
  injectNav();
  var nt = setInterval(function () {
    injectNav();
    if (document.querySelector('#glossyNav [data-go="event-mark"]')) clearInterval(nt);
  }, 800);
  setTimeout(function () { clearInterval(nt); }, 30000);

  /* share link খুললে confirm করে import; reminder দিনে একবার (load-এই, poll নয়) */
  setTimeout(function () {
    try {
      var h = window.location && window.location.hash || '';
      if (h.indexOf('#event=') === 0) {
        var raw = h.slice(7), preview = null;
        try { preview = JSON.parse(b64d(raw)); } catch (e) {}
        if (preview && window.confirm('“' + String(preview.name || 'Event') + '” event যোগ করবেন? ' + (Array.isArray(preview.ids) ? preview.ids.length : 0) + 'টি প্রশ্ন mark হবে।')) {
          if (importShare(raw)) open();
        }
        if (window.history && history.replaceState) history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch (e) {}
    checkReminder();
  }, 1200);
})();
