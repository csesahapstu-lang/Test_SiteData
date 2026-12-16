/* ======================================================================
   ইন্টার‌্যাক্টিভ হাব — ৫টা ফিচার এক module-এ, sidebar থেকে খোলে:
   ২. 🧠 ভুলের খাতা   — Next Read-এর ভুল, ১/৩/৭ দিনের spaced repetition
   ৩. 🏆 সাপ্তাহিক লিগ — শেষ ৭ দিনের dailyScores ranking
   ৪. 🎲 ভাগ্য পরীক্ষা  — প্রতিদিন সবার একই surprise প্রশ্ন, bonus point
   ৫. 👥 পড়ার রুম     — topic room, কে কী পড়ছে, green dot
   ৬. 🔥 স্ট্রিক        — টানা পড়ার দিন, নামের পাশে আগুন

   Quota: ভুলের খাতা/ভাগ্য/স্ট্রিক local + বিদ্যমান itqa_* sync-এই থাকে,
   আলাদা Firestore read নেই। লিগে একবারে সর্বোচ্চ ৩০০টা score doc
   (১০ মিনিট cache)। পড়ার রুমের listener শুধু রুম tab খোলা + page
   visible থাকলে, সর্বোচ্চ ৫০ জন। অন্য user শুধু নাম/ছবি/badge/streak
   দেখবে, Gmail কখনো নয়।
   ====================================================================== */
(function () {
  'use strict';
  var DAY = 86400000, INTERVALS = [1, 3, 7];

  /* ---------- pure logic (simulation-এর জন্য export) ---------- */
  function dayNum(now) { return Math.floor(((now == null ? Date.now() : now) + 216e5) / DAY); } /* ঢাকার দিন */
  function hash(s) {
    var h = 2166136261, i;
    s = String(s);
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  /* ভুলের খাতা: সঠিক হলে পরের ধাপ (১→৩→৭ দিন), ৭ দিনের ধাপ পার হলে
     খাতা থেকে মুছে যায় (graduated)। ভুল হলে আবার প্রথম ধাপ, কাল due। */
  function srsNext(entry, correct, today) {
    if (!correct) return { stage: 0, due: today + INTERVALS[0], graduated: false };
    var stage = (entry && entry.stage | 0) + 1;
    if (stage >= INTERVALS.length) return { stage: stage, due: 0, graduated: true };
    return { stage: stage, due: today + INTERVALS[stage], graduated: false };
  }
  function dueIds(book, today) {
    return Object.keys(book || {}).filter(function (id) {
      var e = book[id]; return e && e.due > 0 && e.due <= today;
    }).sort(function (a, b) { return book[a].due - book[b].due; });
  }
  /* স্ট্রিক: আজ বা গতকাল পড়া থাকলে টানা দিন গোনা হয়, একদিন বাদ
     গেলেই ভেঙে যায়। */
  function streakCalc(days, today) {
    var set = {};
    (days || []).forEach(function (d) { set[d | 0] = 1; });
    var start = set[today] ? today : (set[today - 1] ? today - 1 : null);
    if (start == null) return 0;
    var n = 0, d = start;
    while (set[d]) { n++; d--; }
    return n;
  }
  /* ভাগ্য পরীক্ষা: তারিখের seed-এ সবার একই প্রশ্ন, কোথাও জমা রাখতে হয় না */
  function luckyPick(list, day) {
    var pool = (list || []).filter(function (x) { return x && x.opts && x.opts.length > 1; });
    if (!pool.length) return null;
    var sorted = pool.slice().sort(function (a, b) {
      return hash('lucky|' + day + '|' + a.id) - hash('lucky|' + day + '|' + b.id);
    });
    return sorted[0];
  }
  /* সাপ্তাহিক লিগ: uid অনুযায়ী score/right যোগ, দিন গোনা */
  function leagueAgg(rows, today) {
    var map = {};
    (rows || []).forEach(function (r) {
      if (!r || !r.uid || r.status !== 'done') return;
      if (!(r.day > today - 7 && r.day <= today)) return;
      var o = map[r.uid] || (map[r.uid] = { uid: r.uid, name: r.name || '', score: 0, right: 0, days: {}, games: 0 });
      o.score += +r.score || 0; o.right += +r.right || 0; o.games++;
      o.days[r.day] = 1;
      if (r.name) o.name = r.name;
    });
    return Object.keys(map).map(function (u) {
      var o = map[u]; o.dayCount = Object.keys(o.days).length; delete o.days; return o;
    }).sort(function (a, b) { return (b.score - a.score) || (b.right - a.right) || (b.dayCount - a.dayCount); });
  }
  function roomGroups(profiles, now) {
    var groups = {};
    (profiles || []).forEach(function (p) {
      if (!p || !p.room) return;
      if (!(p.lastActive > 0 && now - p.lastActive < 10 * 60000)) return; /* ১০ মিনিটের বেশি পুরনো = রুমে নেই */
      var g = groups[p.room] || (groups[p.room] = { room: p.room, members: [] });
      g.members.push(p);
    });
    return Object.keys(groups).map(function (k) { return groups[k]; })
      .sort(function (a, b) { return b.members.length - a.members.length; });
  }

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { dayNum: dayNum, hash: hash, srsNext: srsNext, dueIds: dueIds,
        streakCalc: streakCalc, luckyPick: luckyPick, leagueAgg: leagueAgg,
        roomGroups: roomGroups, INTERVALS: INTERVALS };
    }
    return;
  }

  /* ---------- helpers ---------- */
  function bn(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[+d]; }); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function jget(k, fb) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function cloud() { var C = window.ITQA_CLOUD; return C && C.ready ? C : null; }
  function en() { return typeof LANG !== 'undefined' && LANG === 'en'; }
  function mcqs() { return typeof MCQ_DB !== 'undefined' && Array.isArray(MCQ_DB) ? MCQ_DB : []; }
  function byId(id) { return mcqs().filter(function (x) { return x.id === id; })[0] || null; }

  /* ---------- স্ট্রিক + আজকের activity ---------- */
  function streakData() {
    var s = jget('itqa_streak', null);
    if (!s || !Array.isArray(s.days)) s = { days: [], best: 0 };
    return s;
  }
  function streakNow() { return streakCalc(streakData().days, dayNum()); }
  function activityToday() {
    var a = jget('itqa_activity', null);
    return a && a.day === dayNum() ? (+a.count || 0) : 0;
  }
  var pubStreakDay = 0;
  function publishPublic(extra) {
    var C = cloud(); if (!C) return Promise.resolve(false);
    var payload = { streak: streakNow(), todayCount: activityToday() };
    Object.keys(extra || {}).forEach(function (k) { payload[k] = extra[k]; });
    return C.M.fs.setDoc(C.M.fs.doc(C.fdb, 'publicProfiles', C.uid), payload, { merge: true })
      .then(function () { return true; })
      .catch(function () { return false; }); /* rules publish না হলে চুপচাপ ব্যর্থ, UI-তে নোট থাকে */
  }
  function recordActivity(correct) {
    var today = dayNum();
    var a = jget('itqa_activity', null);
    if (!a || a.day !== today) a = { day: today, count: 0 };
    a.count++; jset('itqa_activity', a);
    if (correct === true || correct === false) {
      var ds = jget('itqa_daystats', null);
      if (!ds || typeof ds !== 'object') ds = {};
      var d0 = ds[today] || { a: 0, c: 0 };
      d0.a++; if (correct) d0.c++;
      ds[today] = d0;
      Object.keys(ds).forEach(function (k) { if (+k < today - 30) delete ds[k]; });
      jset('itqa_daystats', ds);
    }
    var s = streakData();
    if (s.days.indexOf(today) < 0) {
      s.days.push(today);
      s.days = s.days.filter(function (d) { return d > today - 90; }).sort(function (x, y) { return x - y; });
      var cur = streakCalc(s.days, today);
      if (cur > (s.best | 0)) s.best = cur;
      jset('itqa_streak', s);
    }
    renderStreakPill();
    if (pubStreakDay !== today) { pubStreakDay = today; publishPublic({}); }
  }
  function renderStreakPill() {
    var host = document.getElementById('upNameShow');
    if (!host || !host.parentNode) return;
    var pill = document.getElementById('streakPill');
    var n = streakNow();
    if (!pill) {
      pill = document.createElement('span'); pill.id = 'streakPill';
      pill.style.cssText = 'margin-left:8px;font-size:12.5px;font-weight:800;color:#ea580c;white-space:nowrap';
      host.parentNode.appendChild(pill);
    }
    pill.textContent = n > 0 ? '🔥 ' + bn(n) + (en() ? ' day streak' : ' দিনের স্ট্রিক') : '';
    pill.title = en() ? 'Consecutive study days' : 'টানা পড়ার দিন';
  }

  /* ---------- ভুলের খাতা ---------- */
  function book() { var b = jget('itqa_mistakebook', null); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; }
  function saveBook(b) { jset('itqa_mistakebook', b); }
  /* Next Read-এ আগে থেকে জমা ভুল খাতায় তোলা: পুরনো হলে আজই due */
  function seedBook() {
    if (typeof NR === 'undefined') return;
    var b = book(), today = dayNum(), changed = false;
    Object.keys(NR).forEach(function (id) {
      if (b[id]) return;
      var t = NR[id] && +NR[id].t || 0;
      var addedDay = t ? dayNum(t) : today - 1;
      b[id] = { stage: 0, due: Math.min(today, addedDay + INTERVALS[0]), added: addedDay };
      changed = true;
    });
    if (changed) saveBook(b);
  }
  function bookAnswer(id, correct) {
    var b = book(), today = dayNum();
    if (!correct) {
      var prev = b[id];
      b[id] = { stage: 0, due: today + INTERVALS[0], added: prev ? prev.added : today };
      saveBook(b); return;
    }
    if (!b[id]) return;
    var nx = srsNext(b[id], true, today);
    if (nx.graduated) {
      delete b[id];
      var g = jget('itqa_mistakebook_grad', 0); jset('itqa_mistakebook_grad', (+g || 0) + 1);
      if (typeof NR !== 'undefined' && NR[id]) { delete NR[id]; if (typeof nrSave === 'function') nrSave(); }
    } else {
      b[id] = { stage: nx.stage, due: nx.due, added: b[id].added };
    }
    saveBook(b);
  }
  var queue = null;
  function openQueue(ids) {
    if (!ids.length) return;
    queue = {}; ids.forEach(function (id) { queue[id] = 1; });
    if (typeof setMode === 'function' && typeof mcqMode !== 'undefined' && !mcqMode) setMode('mcq');
    var st = document.getElementById('mcqSt'); if (st) st.value = 'all';
    var ch = document.getElementById('mcqCh'); if (ch) ch.value = '0';
    if (typeof mcqLimit !== 'undefined') mcqLimit = Math.max(20, ids.length);
    close();
    if (typeof renderMcq === 'function') renderMcq();
    var list = document.getElementById('mcqList');
    if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (typeof mcqFiltered === 'function') {
    var _mf = mcqFiltered;
    mcqFiltered = function () {
      var a = _mf.apply(this, arguments);
      if (!queue) return a;
      var order = Object.keys(queue);
      return mcqs().filter(function (x) { return queue[x.id]; })
        .sort(function (p, q) { return order.indexOf(p.id) - order.indexOf(q.id); });
    };
  }
  /* উত্তর দিলেই: ভুলের খাতা হালনাগাদ + স্ট্রিক/activity */
  if (typeof mcqShow === 'function') {
    var _ms = mcqShow;
    mcqShow = function (id, pick) {
      var fresh = pick != null && !(typeof mcqRevealed !== 'undefined' && mcqRevealed[id]);
      _ms.apply(this, arguments);
      if (!fresh) return;
      var x = byId(id);
      if (x) bookAnswer(id, +pick === x.ans);
      recordActivity(x ? +pick === x.ans : null);
      if (ov && tab === 'book') renderTab();
    };
  }

  /* ---------- ভাগ্য পরীক্ষা ---------- */
  function luckyState() { var s = jget('itqa_lucky', null); return s && typeof s === 'object' ? s : { points: 0 }; }

  /* ---------- UI ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.intov{position:fixed;inset:0;z-index:2147482400;background:var(--bg);color:var(--fg);display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(10px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
    '.intov .ch{display:flex;align-items:center;gap:8px}.intov .ch b{flex:1;font-size:16px;min-width:0}' +
    '.intov button{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:10px;padding:7px 12px;font-size:13px;cursor:pointer}' +
    '.intov .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}' +
    '.intov .tabs button{border-radius:999px;padding:7px 13px;font-weight:700}' +
    '.intov .tabs button.on{background:var(--acc);color:#fff;border-color:var(--acc)}' +
    '.intov .body{flex:1;overflow:auto;min-height:0;padding-bottom:8px}' +
    '.intov .sub{color:var(--mut);font-size:12.5px;line-height:1.6;margin:2px 0 10px}' +
    '.intov .card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px;margin:0 0 9px;box-sizing:border-box}' +
    '.intov .row{display:flex;align-items:center;gap:9px;padding:7px 0;border-top:1px solid var(--border)}' +
    '.intov .row:first-child{border-top:0}' +
    '.intov .main{flex:1;min-width:0}.intov .nm{font-size:13.5px;font-weight:700;overflow-wrap:anywhere}' +
    '.intov .meta{font-size:11.5px;color:var(--mut);line-height:1.55}' +
    '.intov .big{font-size:26px;font-weight:900;line-height:1.2}' +
    '.intov .go{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:800;padding:10px 16px}' +
    '.intov .opt{display:block;width:100%;text-align:left;margin:0 0 7px;padding:11px 13px;border-radius:12px}' +
    '.intov .opt.ok{background:rgba(34,197,94,.16);border-color:#22c55e;font-weight:800}' +
    '.intov .opt.no{background:rgba(239,68,68,.14);border-color:#ef4444;font-weight:800}' +
    '.intov select{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:10px;padding:8px 10px;font:inherit;font-size:13.5px;max-width:100%}' +
    '.intov .rank{flex:none;width:30px;text-align:center;font-weight:900;font-size:15px}' +
    '.intov .me{background:var(--acc-soft);border-radius:10px;padding-left:6px;padding-right:6px}' +
    '.intov .flame{color:#ea580c;font-weight:800;white-space:nowrap}';
  document.head.appendChild(css);

  var ov = null, tab = 'book', roomUnsub = null, roomMembers = [], roomErr = '', myRoom = '',
      leagueCache = null, leagueAt = 0, visHandler = null;

  function tabsHTML() {
    var t = en()
      ? [['book', '🧠 Mistake Book'], ['league', '🏆 Weekly League'], ['lucky', '🎲 Lucky Test'], ['room', '👥 Study Room'], ['streak', '🔥 Streak']]
      : [['book', '🧠 ভুলের খাতা'], ['league', '🏆 সাপ্তাহিক লিগ'], ['lucky', '🎲 ভাগ্য পরীক্ষা'], ['room', '👥 পড়ার রুম'], ['streak', '🔥 স্ট্রিক']];
    return t.map(function (x) {
      return '<button type="button" data-tab="' + x[0] + '"' + (tab === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>';
    }).join('');
  }

  function bookHTML() {
    seedBook();
    var b = book(), today = dayNum(), due = dueIds(b, today);
    var total = Object.keys(b).length, grad = +jget('itqa_mistakebook_grad', 0) || 0;
    var up = { 1: 0, 3: 0, 7: 0 };
    Object.keys(b).forEach(function (id) {
      var d = b[id].due - today;
      if (d === 1) up[1]++; else if (d > 1 && d <= 3) up[3]++; else if (d > 3) up[7]++;
    });
    var h = '<div class="sub">' + (en()
      ? 'Wrong answers return after <b>1, then 3, then 7 days</b>. Answer correctly each time and the question leaves the book. Wrong again sends it back to day 1. Built on Next Read — no extra cloud cost.'
      : 'ভুল প্রশ্ন <b>১ দিন, তারপর ৩ দিন, তারপর ৭ দিন</b> পর আবার আসবে। প্রতিবার সঠিক করলে খাতা থেকে মুছে যাবে, আবার ভুল হলে প্রথম ধাপে ফিরবে। Next Read-এর উপরেই — বাড়তি cloud খরচ নেই।') + '</div>';
    h += '<div class="card"><div class="big">' + bn(due.length) + '</div><div class="meta">' +
      (en() ? 'due today · ' : 'আজ due · ') + bn(total) + (en() ? ' in book · ' : 'টি খাতায় · ') +
      bn(grad) + (en() ? ' graduated 🎓' : 'টি শেখা শেষ 🎓') + '<br>' +
      (en() ? 'Coming: tomorrow ' : 'আসছে: কাল ') + bn(up[1]) + (en() ? ', within 3 days ' : 'টি, ৩ দিনের মধ্যে ') +
      bn(up[3]) + (en() ? ', within 7 days ' : 'টি, ৭ দিনের মধ্যে ') + bn(up[7]) + (en() ? '' : 'টি') + '</div>' +
      (due.length ? '<p><button type="button" class="go" id="intDueGo">' +
        (en() ? '▶ Start today\'s revision (' + bn(due.length) + ')' : '▶ আজকের রিভিশন শুরু (' + bn(due.length) + 'টি)') + '</button></p>' : '') +
      '</div>';
    if (!total) {
      h += '<div class="card">' + (en()
        ? 'The book is empty. Answer MCQs — wrong ones land here automatically.'
        : 'খাতা খালি। MCQ উত্তর দিন — ভুলগুলো নিজে থেকেই এখানে জমবে।') + '</div>';
    } else if (due.length) {
      h += '<div class="card">' + due.slice(0, 30).map(function (id) {
        var x = byId(id), e = b[id];
        return '<div class="row"><div class="main"><div class="nm">' + esc(x ? x.q : id) + '</div>' +
          '<div class="meta">' + esc(x ? (x.ch + '. ' + (x.chapter || '')) : '') + ' · ' +
          (en() ? 'stage ' : 'ধাপ ') + bn((e.stage | 0) + 1) + '/৩ · ' +
          (e.due < today ? (en() ? bn(today - e.due) + ' days overdue' : bn(today - e.due) + ' দিন পেরিয়ে গেছে') : (en() ? 'due today' : 'আজ due')) +
          '</div></div></div>';
      }).join('') + '</div>';
    } else {
      h += '<div class="card">' + (en() ? 'Nothing due today. Come back tomorrow 🌱' : 'আজ কিছু due নেই। কাল আবার আসুন 🌱') + '</div>';
    }
    return h;
  }

  function leagueHTML() {
    return '<div class="sub">' + (en()
      ? 'Last 7 days of Daily Exam scores. Play the daily exam to climb. Only username, photo, badges and streak show — never Gmail.'
      : 'শেষ ৭ দিনের দৈনিক পরীক্ষার নম্বরের ranking। দৈনিক পরীক্ষা দিলেই উপরে ওঠা যাবে। শুধু username, ছবি, badge আর streak দেখায় — Gmail কখনো নয়।') +
      '</div><div id="intLeague"><div class="card">' + (en() ? 'Loading…' : 'লোড হচ্ছে…') + '</div></div>';
  }
  function loadLeague() {
    var box = ov && ov.querySelector('#intLeague'); if (!box) return;
    var C = cloud();
    if (!C) { box.innerHTML = '<div class="card">' + (en() ? 'Login to see the league.' : 'লিগ দেখতে লগইন করুন।') + '</div>'; return; }
    var renderRows = function (rows) {
      if (!ov || tab !== 'league') return;
      var b2 = ov.querySelector('#intLeague'); if (!b2) return;
      if (!rows.length) {
        b2.innerHTML = '<div class="card">' + (en() ? 'No daily exam scores in the last 7 days yet. Be the first!' : 'শেষ ৭ দিনে এখনো কারো দৈনিক পরীক্ষার নম্বর নেই। প্রথম হোন!') + '</div>';
        return;
      }
      var P = window.ITQA_PRESENCE;
      b2.innerHTML = '<div class="card">' + rows.map(function (r, i) {
        var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : bn(i + 1);
        var ava = P ? P.avatarHTML(r.name || 'পরীক্ষার্থী', r.photo || '', r.lastActive || 0) : '';
        return '<div class="row' + (r.uid === C.uid ? ' me' : '') + '"><span class="rank">' + medal + '</span>' + ava +
          '<div class="main"><div class="nm">' + esc(r.name || 'পরীক্ষার্থী') +
          (window.ITQA_BADGES ? window.ITQA_BADGES.pillHTML(r.badges) : '') +
          (r.streak > 1 ? ' <span class="flame">🔥' + bn(r.streak) + '</span>' : '') + '</div>' +
          '<div class="meta">' + bn(r.dayCount) + (en() ? ' days · ' : ' দিন · ') + bn(r.games) +
          (en() ? ' exams · ' : ' পরীক্ষা · ') + bn(r.right) + (en() ? ' correct' : ' সঠিক') + '</div></div>' +
          '<b>' + bn(r.score) + '</b></div>';
      }).join('') + '</div>';
    };
    if (leagueCache && Date.now() - leagueAt < 30 * 60000) { renderRows(leagueCache); return; }
    var F = C.M.fs, today = dayNum();
    F.getDocs(F.query(F.collection(C.fdb, 'dailyScores'),
      F.where('day', '>', today - 7), F.orderBy('day', 'desc'), F.limit(300)))
      .then(function (snap) {
        var raw = []; snap.forEach(function (d) { raw.push(d.data()); });
        var rows = leagueAgg(raw, today).slice(0, 30);
        var P = window.ITQA_PRESENCE;
        var finish = function () { leagueCache = rows; leagueAt = Date.now(); renderRows(rows); };
        if (!P || !rows.length) { finish(); return; }
        P.fetch(C, rows.map(function (r) { return r.uid; })).then(function (out) {
          rows.forEach(function (r) {
            var p = out[r.uid];
            if (p) { r.name = p.name || r.name; r.photo = p.photo; r.badges = p.badges; r.lastActive = p.lastActive; r.streak = p.streak || 0; }
          });
          finish();
        }).catch(finish);
      })
      .catch(function () {
        if (ov && tab === 'league') {
          var b3 = ov.querySelector('#intLeague');
          if (b3) b3.innerHTML = '<div class="card">' + (en() ? 'Could not load the league. Check internet and reopen.' : 'লিগ লোড হয়নি। ইন্টারনেট দেখে আবার খুলুন।') + '</div>';
        }
      });
  }

  function luckyHTML() {
    var today = dayNum(), s = luckyState(), x = luckyPick(mcqs(), today);
    var h = '<div class="sub">' + (en()
      ? 'One surprise question every day — the same for everyone. Correct = <b>+10 bonus points</b>. One attempt per day.'
      : 'প্রতিদিন একটা surprise প্রশ্ন — সবার জন্য একই। সঠিক হলে <b>+১০ bonus point</b>। দিনে একবারই চেষ্টা।') + '</div>';
    h += '<div class="card"><div class="meta">' + (en() ? 'Your bonus points' : 'আপনার bonus point') +
      '</div><div class="big">🎲 ' + bn(+s.points || 0) + '</div></div>';
    if (!x) return h + '<div class="card">' + (en() ? 'Questions are still loading…' : 'প্রশ্ন লোড হচ্ছে…') + '</div>';
    var done = s.day === today;
    h += '<div class="card"><div class="meta">' + esc(x.ch + '. ' + (x.chapter || '')) + '</div>' +
      '<p style="font-size:15px;line-height:1.65;margin:6px 0 12px"><b>' + esc(x.q) + '</b></p>' +
      x.opts.map(function (o, i) {
        var cls = 'opt';
        if (done && i === x.ans) cls += ' ok';
        else if (done && i === s.pick) cls += ' no';
        return '<button type="button" class="' + cls + '" data-lucky="' + i + '"' + (done ? ' disabled' : '') + '>' +
          bn(i + 1) + '. ' + esc(o) + '</button>';
      }).join('');
    if (done) {
      h += '<div class="meta" style="margin-top:6px">' + (s.correct
        ? (en() ? '🎉 Correct! +10 points. Tomorrow a new surprise.' : '🎉 সঠিক! +১০ point। কাল নতুন surprise।')
        : (en() ? 'Not this time — the correct answer is green. It went to your Mistake Book.' : 'এবার হলো না — সঠিক উত্তর সবুজে। প্রশ্নটা ভুলের খাতায় গেছে।')) +
        (x.exp ? '<br>' + esc(x.exp) : '') + '</div>';
    }
    return h + '</div>';
  }

  function roomHTML() {
    var chapters = [], seen = {};
    mcqs().forEach(function (x) {
      var name = x.chapter || ('Chapter ' + x.ch);
      if (!seen[name]) { seen[name] = 1; chapters.push(name); }
    });
    var h = '<div class="sub">' + (en()
      ? 'Pick a topic room and study together — see who is studying what, with green dot, today\'s count and streak. Leaving or closing removes you.'
      : 'Topic room বেছে একসঙ্গে পড়ুন — কে কী পড়ছে, green dot, আজকের পড়া আর streak দেখা যাবে। বেরিয়ে গেলে বা বন্ধ করলে নাম সরে যাবে।') + '</div>';
    h += '<div class="card"><div class="row" style="border:0"><div class="main">' +
      '<select id="intRoomSel">' + chapters.slice(0, 40).map(function (c) {
        return '<option' + (myRoom === c ? ' selected' : '') + '>' + esc(c) + '</option>';
      }).join('') + '</select></div>' +
      (myRoom
        ? '<button type="button" id="intRoomLeave">' + (en() ? 'Leave room' : 'রুম ছাড়ুন') + '</button>'
        : '<button type="button" class="go" id="intRoomJoin">' + (en() ? 'Join room' : 'রুমে ঢুকুন') + '</button>') +
      '</div>' + (roomErr ? '<div class="meta" style="color:#dc2626;margin-top:6px">' + esc(roomErr) + '</div>' : '') + '</div>';
    h += '<div id="intRooms"><div class="card">' + (en() ? 'Loading rooms…' : 'রুম লোড হচ্ছে…') + '</div></div>';
    return h;
  }
  function renderRooms() {
    var box = ov && ov.querySelector('#intRooms'); if (!box) return;
    var groups = roomGroups(roomMembers, Date.now());
    if (!groups.length) {
      box.innerHTML = '<div class="card">' + (en() ? 'Nobody is in a room right now. Join one and be first 👥' : 'এখন কেউ রুমে নেই। ঢুকে প্রথম হোন 👥') + '</div>';
      return;
    }
    var P = window.ITQA_PRESENCE;
    box.innerHTML = groups.map(function (g) {
      return '<div class="card"><div class="nm">👥 ' + esc(g.room) + ' · ' + bn(g.members.length) + (en() ? ' studying' : ' জন পড়ছে') + '</div>' +
        g.members.map(function (m) {
          var ava = P ? P.avatarHTML(m.name || 'পরীক্ষার্থী', m.photo || '', m.lastActive || 0) : '';
          return '<div class="row">' + ava + '<div class="main"><div class="nm">' + esc(m.name || 'পরীক্ষার্থী') +
            (window.ITQA_BADGES ? window.ITQA_BADGES.pillHTML(m.badges) : '') +
            (m.streak > 1 ? ' <span class="flame">🔥' + bn(m.streak) + '</span>' : '') + '</div>' +
            '<div class="meta">' + esc(m.roomTopic || g.room) + ' · ' + (en() ? 'today ' : 'আজ ') + bn(m.todayCount || 0) +
            (en() ? ' answered' : 'টি উত্তর') + '</div></div></div>';
        }).join('') + '</div>';
    }).join('');
  }
  function startRoomListener() {
    var C = cloud();
    if (!C || roomUnsub) { if (!C) { roomMembers = []; renderRooms(); } return; }
    var F = C.M.fs;
    roomUnsub = F.onSnapshot(F.query(F.collection(C.fdb, 'publicProfiles'), F.where('room', '!=', ''), F.limit(50)), function (snap) {
      roomMembers = [];
      snap.forEach(function (d) {
        var x = d.data() || {};
        roomMembers.push({ uid: d.id, name: x.name || '', photo: x.photo || '', lastActive: +x.lastActive || 0,
          badges: Array.isArray(x.badges) ? x.badges : [], room: x.room || '', roomTopic: x.roomTopic || '',
          todayCount: +x.todayCount || 0, streak: +x.streak || 0 });
      });
      if (ov && tab === 'room') renderRooms();
    }, function () { roomMembers = []; if (ov && tab === 'room') renderRooms(); });
  }
  function stopRoomListener() { if (roomUnsub) { try { roomUnsub(); } catch (e) {} roomUnsub = null; } }

  function streakHTML() {
    var s = streakData(), today = dayNum(), cur = streakCalc(s.days, today);
    var last7 = [];
    for (var i = 6; i >= 0; i--) last7.push({ day: today - i, on: s.days.indexOf(today - i) >= 0 });
    var names = en() ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
    var h = '<div class="sub">' + (en()
      ? 'Answer at least one MCQ every day to keep the flame alive. Miss a day and it goes out. Your streak shows beside your name in Blog, League and Study Room.'
      : 'প্রতিদিন অন্তত একটা MCQ উত্তর দিলেই আগুন জ্বলবে। একদিন বাদ গেলেই নিভে যাবে। Streak নামের পাশে ব্লগ, লিগ আর পড়ার রুমে দেখাবে।') + '</div>';
    h += '<div class="card" style="text-align:center"><div class="big">🔥 ' + bn(cur) + '</div>' +
      '<div class="meta">' + (en() ? 'day streak · best ' : 'দিনের স্ট্রিক · সেরা ') + bn(Math.max(+s.best || 0, cur)) +
      (en() ? ' · answered today ' : ' · আজ উত্তর ') + bn(activityToday()) + '</div>' +
      '<div style="display:flex;gap:6px;justify-content:center;margin-top:12px">' +
      last7.map(function (d) {
        var wd = new Date(d.day * DAY).getUTCDay();
        return '<span style="text-align:center;font-size:11px;color:var(--mut)">' +
          '<span style="display:block;font-size:19px;' + (d.on ? '' : 'opacity:.25;filter:grayscale(1)') + '">🔥</span>' +
          names[wd] + (d.day === today ? '<br><b>' + (en() ? 'today' : 'আজ') + '</b>' : '') + '</span>';
      }).join('') + '</div>' +
      (s.days.indexOf(today) < 0
        ? '<p class="meta" style="color:#ea580c;font-weight:700">' + (en() ? 'Not studied yet today — answer one MCQ to keep the flame!' : 'আজ এখনো পড়া হয়নি — একটা MCQ উত্তর দিলেই আগুন বাঁচবে!') + '</p>'
        : '<p class="meta">' + (en() ? 'Done for today ✅ Come back tomorrow.' : 'আজকের পড়া হয়েছে ✅ কাল আবার আসুন।') + '</p>') +
      '</div>';
    return h;
  }

  function renderTab() {
    if (!ov) return;
    ov.querySelector('.tabs').innerHTML = tabsHTML();
    ov.querySelectorAll('[data-tab]').forEach(function (b) {
      b.onclick = function () { tab = b.getAttribute('data-tab'); renderTab(); };
    });
    var body = ov.querySelector('.body');
    if (tab !== 'room') stopRoomListener();
    if (tab === 'book') {
      body.innerHTML = bookHTML();
      var go = body.querySelector('#intDueGo');
      if (go) go.onclick = function () { openQueue(dueIds(book(), dayNum())); };
    } else if (tab === 'league') {
      body.innerHTML = leagueHTML(); loadLeague();
    } else if (tab === 'lucky') {
      body.innerHTML = luckyHTML();
      body.querySelectorAll('[data-lucky]').forEach(function (b) {
        b.onclick = function () {
          var today = dayNum(), s = luckyState(), x = luckyPick(mcqs(), today);
          if (!x || s.day === today) return;
          var pick = +b.getAttribute('data-lucky'), correct = pick === x.ans;
          s.day = today; s.pick = pick; s.correct = correct;
          s.points = (+s.points || 0) + (correct ? 10 : 0);
          jset('itqa_lucky', s);
          if (!correct) bookAnswer(x.id, false);
          recordActivity(correct);
          renderTab();
        };
      });
    } else if (tab === 'room') {
      body.innerHTML = roomHTML();
      var join = body.querySelector('#intRoomJoin'), leave = body.querySelector('#intRoomLeave');
      if (join) join.onclick = function () {
        var sel = body.querySelector('#intRoomSel');
        var room = sel ? sel.value : '';
        if (!cloud()) { roomErr = en() ? 'Login to join a room.' : 'রুমে ঢুকতে লগইন করুন।'; renderTab(); return; }
        myRoom = room; roomErr = '';
        publishPublic({ room: room, roomTopic: room, roomAt: Date.now() }).then(function (ok) {
          if (!ok) {
            roomErr = en()
              ? 'Could not join — new Firestore rules need publishing (room/streak fields).'
              : 'রুমে ঢোকা যায়নি — নতুন Firestore rules publish করতে হবে (room/streak field)।';
            myRoom = '';
          }
          if (ov && tab === 'room') renderTab();
        });
        renderTab();
      };
      if (leave) leave.onclick = function () {
        myRoom = ''; roomErr = '';
        publishPublic({ room: '', roomTopic: '' });
        renderTab();
      };
      startRoomListener(); renderRooms();
    } else {
      body.innerHTML = streakHTML();
    }
  }

  function open(tabName) {
    if (tabName) tab = tabName;
    if (ov) { renderTab(); return; }
    seedBook(); renderStreakPill();
    ov = document.createElement('div');
    ov.className = 'intov'; ov.id = 'intRoot';
    ov.innerHTML = '<div class="ch"><b>' + (en() ? '🎮 Interactive' : '🎮 ইন্টার‌্যাক্টিভ') + '</b>' +
      '<span class="flame" id="intFlame"></span>' +
      '<button type="button" id="intX" aria-label="বন্ধ করুন">✕</button></div>' +
      '<div class="tabs"></div><div class="body"></div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    var fl = ov.querySelector('#intFlame');
    if (fl && streakNow() > 0) fl.textContent = '🔥 ' + bn(streakNow());
    ov.querySelector('#intX').onclick = close;
    visHandler = function () {
      if (document.visibilityState !== 'visible') stopRoomListener();
      else if (ov && tab === 'room') startRoomListener();
    };
    document.addEventListener('visibilitychange', visHandler);
    renderTab();
  }
  function close() {
    stopRoomListener();
    if (visHandler) { document.removeEventListener('visibilitychange', visHandler); visHandler = null; }
    if (ov) { ov.remove(); ov = null; }
    document.body.style.overflow = '';
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov) close(); });


  /* ---------- existing module-এ বসানো (sidebar-এ নতুন item নেই) ---------- */
  function hostBtn(label, tabName) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.style.cssText = 'border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:999px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap';
    b.onclick = function () { open(tabName); };
    return b;
  }
  function injectHosts() {
    /* 🧠 ভুলের খাতা → MCQ / Next Read-এর নিচে কার্ড */
    var anchor = document.getElementById('wrBar') || document.getElementById('nrBar');
    if (anchor && !document.getElementById('intBookCard')) {
      seedBook();
      var card = document.createElement('div');
      card.id = 'intBookCard';
      card.style.cssText = 'margin:0 0 10px;padding:12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
      anchor.parentNode.insertBefore(card, anchor.nextSibling);
    }
    var bc = document.getElementById('intBookCard');
    if (bc) {
      seedBook();
      var due = dueIds(book(), dayNum()), total = Object.keys(book()).length;
      var html = '<b>🧠 ভুলের খাতা</b> <span style="color:var(--mut);font-size:12.5px">আজ due ' + bn(due.length) +
        'টি · খাতায় ' + bn(total) + 'টি · ১/৩/৭ দিনের রিভিশন</span> ';
      bc.innerHTML = html;
      if (due.length) {
        var go = hostBtn('▶ আজকের রিভিশন (' + bn(due.length) + ')', 'book');
        go.onclick = function () { openQueue(dueIds(book(), dayNum())); };
        bc.appendChild(go);
      }
      bc.appendChild(hostBtn('খাতা দেখুন', 'book'));
    }
    /* 🎲 ভাগ্য পরীক্ষা → Self Assessment (হোমপেজ পরিষ্কার) */
    var saL = document.getElementById('saRoot');
    if (saL && !document.getElementById('intHomeCard')) {
      var hc = document.createElement('div');
      hc.id = 'intHomeCard';
      hc.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
      saL.insertBefore(hc, saL.firstChild);
    }
    var hc2 = document.getElementById('intHomeCard');
    if (hc2) {
      var ls = luckyState(), doneToday = ls.day === dayNum();
      hc2.innerHTML = '<b>🎲 ভাগ্য পরীক্ষা</b><span style="color:var(--mut);font-size:12.5px">' +
        (doneToday ? 'আজকেরটা দেওয়া হয়েছে · ⭐ ' + bn(+ls.points || 0) + ' point' : 'আজকের surprise প্রশ্ন তৈরি · সঠিক হলে +১০ point') +
        '</span><span style="color:#ea580c;font-weight:800">🔥 ' + bn(streakNow()) + ' দিন</span>';
      hc2.appendChild(hostBtn(doneToday ? 'ফলাফল দেখুন' : '🎲 খেলুন', 'lucky'));
    }
    /* 🔥 স্ট্রিক → Account/profile panel */
    var acctS = document.getElementById('sp-account');
    if (acctS && !document.getElementById('intStreakCard')) {
      var sc = document.createElement('div');
      sc.id = 'intStreakCard';
      sc.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
      acctS.appendChild(sc);
    }
    var sc2 = document.getElementById('intStreakCard');
    if (sc2) {
      sc2.innerHTML = '<span style="color:#ea580c;font-weight:800">🔥 স্ট্রিক ' + bn(streakNow()) + ' দিন</span>';
      sc2.appendChild(hostBtn('🔥 স্ট্রিক দেখুন', 'streak'));
    }
    /* 👥 পড়ার রুম → ব্লগের header-এ বাটন */
    var blogCh = document.querySelector('.blogov .ch');
    if (blogCh && !blogCh.querySelector('[data-int-room]')) {
      var rb = hostBtn('👥 পড়ার রুম', 'room');
      rb.setAttribute('data-int-room', '1');
      blogCh.insertBefore(rb, blogCh.lastChild);
    }
    /* 🏆 সাপ্তাহিক লিগ → Self Assessment-এর উপরে কার্ড */
    var sa = document.getElementById('saRoot');
    if (sa && !sa.querySelector('[data-int-league]')) {
      var lc = document.createElement('div');
      lc.setAttribute('data-int-league', '1');
      lc.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
      lc.innerHTML = '<b>🏆 সাপ্তাহিক লিগ</b><span style="color:var(--mut);font-size:12.5px">শেষ ৭ দিনের দৈনিক পরীক্ষার ranking</span>';
      lc.appendChild(hostBtn('লিগ দেখুন', 'league'));
      sa.insertBefore(lc, sa.firstChild);
    }
  }
  setInterval(injectHosts, 1600);
  setTimeout(injectHosts, 800);

  window.Interactive = { open: open, close: close, streakNow: streakNow, recordActivity: recordActivity, dayNum: dayNum,
    dueCount: function () { seedBook(); return dueIds(book(), dayNum()).length; } };
  renderStreakPill();
  setTimeout(renderStreakPill, 2000);
  window.addEventListener('itqa-profile', renderStreakPill);
})();
