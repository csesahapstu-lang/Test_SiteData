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
    var kind = p.kind === 'circular' ? 'circular' : '';
    var days = Math.min(kind ? 180 : 7, Math.max(1, +p.days || 1));
    return {
      id: String(p.id || ''), title: String(p.title || 'স্টাডি প্ল্যান').slice(0, 80),
      kind: kind, srcId: String(p.srcId || '').slice(0, 80),
      srcDate: /^\d{4}-\d{2}-\d{2}$/.test(p.srcDate || '') ? p.srcDate : '',
      srcLabel: String(p.srcLabel || '').slice(0, 40),
      srcLink: /^https:\/\//.test(p.srcLink || '') ? String(p.srcLink).slice(0, 500) : '',
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(p.startDate || '') ? p.startDate : dateStr(new Date()),
      days: days, remindMin: [0, 5, 10, 15, 30].indexOf(+p.remindMin) >= 0 ? +p.remindMin : 10,
      targets: (Array.isArray(p.targets) ? p.targets : []).slice(0, 200).map(function (t) {
        return { id: String(t.id || ''), title: String(t.title || '').slice(0, 80),
          date: /^\d{4}-\d{2}-\d{2}$/.test(t.date || '') ? t.date : dateStr(new Date()),
          time: /^\d{2}:\d{2}$/.test(t.time || '') ? t.time : '09:00',
          durMin: Math.min(600, Math.max(5, +t.durMin || 30)),
          amount: String(t.amount || '').slice(0, 60), done: !!t.done, failed: !!t.failed };
      }).filter(function (t) { return t.id && t.title; })
    };
  }



  /* ---------- সার্কুলার থেকে প্ল্যান ----------
     circulars.json-এর পরীক্ষা/সার্কুলার বেছে নিলে আজ থেকে ওই তারিখ
     পর্যন্ত countdown প্ল্যান: ৩০ দিনের মধ্যে হলে প্রতিদিনের টার্গেট,
     বেশি হলে সাপ্তাহিক milestone + শেষ ৭ দিন প্রতিদিন। Topic ঘূর্ণন
     দুর্বলতা রাডারের ওজন অনুযায়ী (দুর্বল topic বেশি বার)। তৈরি
     টার্গেটগুলো সাধারণ প্ল্যানেরই টার্গেট — edit/reminder/ফেইল সবই
     একই নিয়মে চলবে। পরীক্ষার তারিখ না থাকলে (সার্কুলার) আবেদনের
     শেষ তারিখ ধরা হয় এবং সেটা পরিষ্কার লিখে দেওয়া হয়। */
  function dayDiff(a, b) {
    var pa = String(a).split('-'), pb = String(b).split('-');
    return Math.round((new Date(+pb[0], +pb[1] - 1, +pb[2]) - new Date(+pa[0], +pa[1] - 1, +pa[2])) / 86400000);
  }
  var CIRC_TYPES = { circular: 'সার্কুলার', exam: 'পরীক্ষা', viva: 'ভাইভা', admit: 'অ্যাডমিট কার্ড' };
  function circDateLabel(it) {
    return it && it.type === 'circular' ? 'আবেদনের শেষ তারিখ (পরীক্ষার তারিখ এখনো জানা নেই)'
      : it && it.type === 'admit' ? 'অ্যাডমিট কার্ডের শেষ তারিখ' : 'পরীক্ষার তারিখ';
  }
  /* কোন কোন তারিখে টার্গেট বসবে: [{date, kind:'daily'|'weekly'|'final'|'day'}] */
  function circSchedule(today, target) {
    var left = dayDiff(today, target);
    if (left < 0) return [];
    var out = [];
    if (left <= 30) {
      for (var i = 0; i < left; i++) out.push({ date: addDays(today, i), kind: i >= left - 7 ? 'final' : 'daily' });
    } else {
      for (var w = 0; w < left - 7; w += 7) out.push({ date: addDays(today, w), kind: 'weekly' });
      for (var f = left - 7; f < left; f++) out.push({ date: addDays(today, f), kind: 'final' });
    }
    out.push({ date: target, kind: 'day' });
    return out;
  }
  var DEFAULT_TOPICS = ['ডেটাবেস', 'প্রোগ্রামিং', 'অপারেটিং সিস্টেম', 'নেটওয়ার্কিং', 'ডেটা স্ট্রাকচার', 'অ্যালগরিদম', 'ওয়েব টেকনোলজি', 'সাইবার সিকিউরিটি'];
  /* topics: [{name, weight}] — ওজন অনুযায়ী ঘূর্ণন তালিকা */
  function weightedRotation(topics) {
    var list = (topics && topics.length ? topics : DEFAULT_TOPICS.map(function (n) { return { name: n, weight: 1 }; }))
      .filter(function (t) { return t && t.name; }).slice(0, 14);
    if (!list.length) list = DEFAULT_TOPICS.map(function (n) { return { name: n, weight: 1 }; });
    var rot = [];
    list.forEach(function (t) {
      var w = Math.min(3, Math.max(1, Math.round(+t.weight || 1)));
      for (var i = 0; i < w; i++) rot.push(t.name);
    });
    return rot;
  }
  function buildCircularTargets(item, today, topics, opt) {
    opt = opt || {};
    var time = /^\d{2}:\d{2}$/.test(opt.time || '') ? opt.time : '09:00';
    var dur = Math.min(240, Math.max(15, +opt.durMin || 60));
    var rot = weightedRotation(topics);
    var sched = circSchedule(today, item.date);
    var isCirc = item.type === 'circular';
    return sched.map(function (s, i) {
      var topic = rot[i % rot.length];
      var left = dayDiff(s.date, item.date);
      var title, amount, d = dur;
      if (s.kind === 'day') {
        title = isCirc ? '📝 আবেদন শেষ দিন — আবেদন জমা নিশ্চিত করুন' : '🎯 আজই পরীক্ষা — হালকা রিভিশন ও প্রস্তুতি';
        amount = isCirc ? 'official link-এ আবেদন যাচাই' : 'অ্যাডমিট কার্ড + প্রয়োজনীয় কাগজ';
        d = 30;
      } else if (s.kind === 'weekly') {
        title = '📚 সাপ্তাহিক milestone: ' + topic;
        amount = 'এই সপ্তাহে ' + topic + ' শেষ করুন · ১০০ MCQ';
        d = Math.min(240, dur * 2);
      } else if (s.kind === 'final') {
        title = (i % 2 ? '🧪 মক টেস্ট + ভুল ঝালাই' : '🔁 শেষ রিভিশন: ' + topic);
        amount = i % 2 ? '১টা পূর্ণ মক টেস্ট' : '৫০টা MCQ + Next Read';
      } else {
        title = topic + ' পড়া + MCQ';
        amount = '৫০টা MCQ';
      }
      return { title: title.slice(0, 80), date: s.date, time: time, durMin: d,
        amount: (amount + ' · আর ' + bn(left) + ' দিন বাকি').slice(0, 60) };
    });
  }

  /* ---------- মুড-ভিত্তিক প্ল্যান: "আজ মন কেমন?" ----------
     ড্রপডাউনে ১০ ধরনের মনের অবস্থা; মুড অনুযায়ী ২–৪ ধাপের সেশন
     প্ল্যান তৈরি হয়। প্রতিটা ধাপে চাপ দিলে আসল মডিউল/প্রশ্ন খোলে
     (data-go নেভিগেশন)। মুড প্ল্যান cloud-এ একদমই যায় না: শুধু
     sessionStorage-এ থাকে যতক্ষণ অ্যাপ/ওয়েবসাইট খোলা, বন্ধ করলেই
     মুছে যায় (SUBRATA, 2026-12-16)। itqa_* key নয়, তাই cloud
     sync-এও ওঠে না। */
  function step(go, title, desc, min, count) { return { go: go, title: title, desc: desc, min: min, count: count }; }
  var MOODS = [
    { id: 'energetic', emoji: '⚡', label: 'খুব এনার্জি আছে', note: 'শক্তি থাকতেই কঠিনটা সেরে ফেলুন — লম্বা চ্যালেঞ্জ সেশন।', steps: [
      step('mcq-py', 'Previous Year MCQ চ্যালেঞ্জ', 'আগের বছরের প্রশ্ন টানা প্র্যাকটিস', 30, '৫০টা MCQ'),
      step('written-py', 'Previous Year Written', 'বড় উত্তর লেখার অনুশীলন', 30, '৫টা প্রশ্ন'),
      step('self', 'Self Assessment পরীক্ষা', 'সময় ধরে নিজেকে যাচাই', 20, '১টা পরীক্ষা'),
      step('wrong', 'Wrong / Next Read ঝালাই', 'ভুলগুলো শুধরে নিন', 15, 'ভুল প্রশ্নগুলো') ] },
    { id: 'focused', emoji: '🎯', label: 'পুরো ফোকাসড', note: 'গভীর মনোযোগের সেরা ব্যবহার — একটানা পড়া ও যাচাই।', steps: [
      step('written', 'Written গভীর পড়া', 'একটা অধ্যায় ধরে পুরোটা', 40, '১ অধ্যায়'),
      step('mcq', 'MCQ প্র্যাকটিস', 'পড়ার পরেই যাচাই', 25, '৪০টা MCQ'),
      step('cloze', 'শূন্যস্থান পূরণ', 'মুখস্থ অংশ পাকা করা', 15, '২০টা') ] },
    { id: 'normal', emoji: '🙂', label: 'সাধারণ / ঠিকঠাক', note: 'সুষম সেশন — পড়া, প্র্যাকটিস, রিভিশন সবই অল্প করে।', steps: [
      step('mcq', 'MCQ প্র্যাকটিস', 'নিয়মিত ছন্দ ধরে রাখুন', 20, '৩০টা MCQ'),
      step('written', 'Written পড়া', 'কয়েকটা প্রশ্ন-উত্তর', 20, '৫টা প্রশ্ন'),
      step('flashcards', 'ফ্ল্যাশকার্ড রিভিশন', 'শেষে হালকা ঝালাই', 10, '২০টা কার্ড') ] },
    { id: 'confident', emoji: '🏆', label: 'আত্মবিশ্বাসী, চ্যালেঞ্জ চাই', note: 'কঠিন প্রশ্ন আর পরীক্ষার চাপ — নিজেকে ছাড়িয়ে যান।', steps: [
      step('self', 'Self Assessment কঠিন পরীক্ষা', 'আসল পরীক্ষার মতো চাপ নিন', 30, '১টা পরীক্ষা'),
      step('mcq-py', 'Previous Year MCQ', 'আসল প্রশ্নের মান যাচাই', 25, '৪০টা MCQ'),
      step('logic', 'লজিক পাজল', 'মাথা আরও ধারালো করুন', 10, '৫টা পাজল') ] },
    { id: 'tired', emoji: '😮‍💨', label: 'ক্লান্ত', note: 'ভারী কিছু নয় — ছোট, সহজ, চাপ ছাড়া রিভিশন।', steps: [
      step('flashcards', 'ফ্ল্যাশকার্ড (সহজ)', 'শুয়ে-বসে হালকা ঝালাই', 10, '১৫টা কার্ড'),
      step('skim', 'Skim through রিভিশন', 'চোখ বুলিয়ে মনে করা', 10, '১ রাউন্ড') ] },
    { id: 'sleepy', emoji: '😴', label: 'ঘুম ঘুম পাচ্ছে', note: 'মাত্র কয়েক মিনিটের হালকা পড়া, তারপর বিশ্রাম।', steps: [
      step('flashcards', 'ফ্ল্যাশকার্ড অল্প', 'ঘুমানোর আগে ছোট ঝালাই', 5, '১০টা কার্ড'),
      step('skim', 'Skim through', 'হালকা চোখ বোলানো', 5, '১ রাউন্ড') ] },
    { id: 'stressed', emoji: '😰', label: 'স্ট্রেসড / চাপে আছি', note: 'টাইমার-চাপ ছাড়া শান্ত রিভিশন — ভুল শোধরানোই আজকের জয়।', steps: [
      step('wrong', 'Wrong প্রশ্ন ধীরে শোধরানো', 'চাপ ছাড়া, একটা একটা করে', 15, '১০টা ভুল'),
      step('flashcards', 'ফ্ল্যাশকার্ড রিভিশন', 'পরিচিত জিনিসে আত্মবিশ্বাস', 10, '১৫টা কার্ড'),
      step('skim', 'Skim through', 'শান্তভাবে চোখ বোলানো', 10, '১ রাউন্ড') ] },
    { id: 'distracted', emoji: '🌀', label: 'মন বসছে না', note: 'ছোট ছোট বিস্ফোরণে পড়া — মনকে টেনে আনার কৌশল।', steps: [
      step('logic', 'লজিক পাজল দিয়ে শুরু', 'মাথা চালু করে নিন', 5, '৩টা পাজল'),
      step('mcq', 'MCQ ছোট রাউন্ড', 'মাত্র কয়েকটা প্রশ্ন', 10, '১৫টা MCQ'),
      step('visual', 'ভিজুয়ালাইজেশন', 'দেখে দেখে শেখা', 10, '১টা টপিক') ] },
    { id: 'bored', emoji: '🥱', label: 'বোরিং লাগছে', note: 'একঘেয়েমি ভাঙতে মজার ধরন — পাজল, অ্যানিমেশন, তুলনা।', steps: [
      step('visual', 'অ্যালগরিদম ল্যাব অ্যানিমেশন', 'চোখে দেখে বোঝা', 15, '২টা টপিক'),
      step('logic', 'লজিক পাজল', 'খেলতে খেলতে শেখা', 10, '৫টা পাজল'),
      step('compare', 'কম্পেয়ার কার্ড', 'পাশাপাশি তুলনা করে পড়া', 10, '১০টা কার্ড') ] },
    { id: 'sad', emoji: '💙', label: 'মন খারাপ', note: 'সহজ জয় দিয়ে মন ভালো করুন — পারা জিনিসই আজ পড়ুন।', steps: [
      step('flashcards', 'সহজ ফ্ল্যাশকার্ড', 'পারবেন এমন কার্ড দিয়ে শুরু', 10, '১৫টা কার্ড'),
      step('skim', 'Skim through পরিচিত টপিক', 'জানা জিনিস মনে করে ভালো লাগা', 10, '১ রাউন্ড'),
      step('mcq', 'সহজ MCQ অল্প', 'ছোট সাফল্য জমা করুন', 10, '১৫টা MCQ') ] }
  ];
  function moodById(id) { return MOODS.filter(function (m) { return m.id === id; })[0] || null; }
  function cleanMood(m) {
    if (!m || typeof m !== 'object' || !moodById(m.moodId)) return null;
    return { date: /^\d{4}-\d{2}-\d{2}$/.test(m.date || '') ? m.date : dateStr(new Date()),
      moodId: m.moodId,
      done: (Array.isArray(m.done) ? m.done : []).filter(function (x) { return Number.isInteger(x) && x >= 0 && x < 10; }).slice(0, 10) };
  }

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { bn: bn, addDays: addDays, startTs: startTs, endTs: endTs, statusOf: statusOf, summary: summary, reminderDue: reminderDue, cleanPlan: cleanPlan, dayDiff: dayDiff, circSchedule: circSchedule, circDateLabel: circDateLabel, weightedRotation: weightedRotation, buildCircularTargets: buildCircularTargets, MOODS: MOODS, moodById: moodById, cleanMood: cleanMood };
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
    '.planfloat .pri{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:700}' +
    '.moodstep{display:flex;gap:9px;align-items:flex-start;width:100%;text-align:left;border:1px solid var(--border);border-radius:12px;padding:10px 12px;margin:0 0 8px;background:var(--bg);box-sizing:border-box}' +
    '.moodstep .bd{flex:1;min-width:0}.moodstep .tt{font-weight:700;font-size:14px}' +
    '.moodstep .mt{color:var(--mut);font-size:12.5px;margin-top:2px;line-height:1.6}' +
    '.moodstep.done{opacity:.62}.moodstep.done .tt{text-decoration:line-through}' +
    '.moodchk{flex:none;padding:5px 10px;font-size:12.5px}';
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



  var MOOD_KEY = 'turingMoodSession';
  function loadMood() {
    var m = null;
    try { m = cleanMood(JSON.parse(sessionStorage.getItem(MOOD_KEY) || 'null')); } catch (e) {}
    return m;
  }
  function saveMood(m) {
    try {
      if (m) sessionStorage.setItem(MOOD_KEY, JSON.stringify(m));
      else sessionStorage.removeItem(MOOD_KEY);
    } catch (e) {}
  }
  function moodHTML(o) {
    var today = dateStr(new Date());
    var m = loadMood(), mood = m ? moodById(m.moodId) : null;
    var h = '<div class="card"><h3>💭 আজ মন কেমন?</h3>' +
      '<p class="sub" style="margin:0 0 4px">মন যেমন, পড়ার প্ল্যানও তেমন — নিচের তালিকা থেকে এখনকার মনের অবস্থা বেছে নিন, সেই অনুযায়ী আজকের সেশন প্ল্যান তৈরি হয়ে যাবে। প্রতিটা ধাপে চাপ দিলেই সেই ধরনের প্রশ্ন খুলে যাবে। এই মুড প্ল্যান cloud-এ জমা হয় না — অ্যাপ/ওয়েবসাইট খোলা থাকলেই শুধু থাকে, বন্ধ করলেই মুছে যায়।</p>' +
      '<label>আমার মন এখন…</label><select id="moodPick">' +
      '<option value="">— বেছে নিন —</option>' +
      MOODS.map(function (x) { return '<option value="' + x.id + '"' + (mood && mood.id === x.id ? ' selected' : '') + '>' + x.emoji + ' ' + esc(x.label) + '</option>'; }).join('') +
      '</select>';
    if (mood) {
      var totalMin = mood.steps.reduce(function (a, x) { return a + x.min; }, 0);
      var doneN = mood.steps.filter(function (_, i) { return m.done.indexOf(i) >= 0; }).length;
      h += '<p class="sub" style="margin:10px 0 8px"><b>' + mood.emoji + ' ' + esc(mood.label) + '</b>' +
        (m.date === today ? ' · আজকের প্ল্যান' : ' · ' + bn(m.date) + '-এর প্ল্যান (আজ আবার বেছে নিন)') +
        ' · মোট প্রায় ' + bn(totalMin) + ' মিনিট · ' + bn(doneN) + '/' + bn(mood.steps.length) + ' ধাপ শেষ<br>' + esc(mood.note) + '</p>';
      h += mood.steps.map(function (x, i) {
        var dn = m.done.indexOf(i) >= 0;
        return '<div class="moodstep' + (dn ? ' done' : '') + '"><div class="bd">' +
          '<div class="tt">' + bn(i + 1) + '. ' + esc(x.title) + '</div>' +
          '<div class="mt">' + esc(x.desc) + '<br>⏱ ' + bn(x.min) + ' মিনিট · 🎯 ' + esc(x.count) + '</div>' +
          '<div class="acts"><button type="button" class="pri" data-moodgo="' + i + '">▶ পড়তে যান</button></div></div>' +
          '<button type="button" class="moodchk" data-mooddone="' + i + '">' + (dn ? '↩ হয়নি' : '✅ শেষ') + '</button></div>';
      }).join('');
      h += '<div class="row"><button type="button" id="moodRegen">🔄 প্ল্যান আবার বানান</button></div>';
    }
    return h + '</div>';
  }
  /* ধাপে চাপ → আসল মডিউল/প্রশ্ন: সাইডবারের data-go নেভিগেশনই ব্যবহার হয় */
  function moodGo(go) {
    close();
    var clickGo = function (key) {
      var b = document.querySelector('[data-go="' + key + '"]');
      if (b) { b.click(); return true; }
      return false;
    };
    if (go === 'wrong') { /* Next Read শুধু MCQ মোডে — আগে MCQ, তারপর Wrong প্যানেল */
      clickGo('mcq');
      setTimeout(function () { clickGo('wrong'); }, 250);
      return;
    }
    if (!clickGo(go)) clickGo('home');
  }


  /* ---------- সার্কুলার থেকে প্ল্যান (UI) ---------- */
  var circState = { items: null, loading: false, err: '', pick: '' };
  function loadCirc() {
    if (circState.items || circState.loading) return;
    circState.loading = true;
    var d = new Date(), v = '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    fetch('circulars.json?v=' + v).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (data) {
        var today = dateStr(new Date());
        circState.items = (Array.isArray(data.items) ? data.items : [])
          .filter(function (x) { return x && CIRC_TYPES[x.type] && /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') && x.date >= today; })
          .sort(function (a, b) { return (b.it - a.it) || (a.date < b.date ? -1 : 1); })
          .slice(0, 60);
        circState.loading = false;
        if (ov) render(true);
      })
      .catch(function () { circState.loading = false; circState.err = 'সার্কুলার আনা যায়নি। ইন্টারনেট দেখে আবার খুলুন।'; if (ov) render(true); });
  }
  /* রাডার data থাকলে দুর্বল topic-এ বেশি ওজন, না থাকলে default topic */
  function radarTopics() {
    try {
      if (window.WeaknessRadar && typeof MCQ_DB !== 'undefined' && MCQ_DB.length) {
        var done = {}, nr = {};
        try { done = JSON.parse(localStorage.getItem('itqa_mcqdone') || '{}'); } catch (e) {}
        try { nr = JSON.parse(localStorage.getItem('itqa_nr') || '{}'); } catch (e) {}
        var topics = window.WeaknessRadar.compute(MCQ_DB, done, nr);
        var att = topics.reduce(function (a, t) { return a + t.attempted; }, 0);
        if (att >= 5) return topics.slice(0, 10).map(function (t) {
          return { name: t.name, weight: t.level === 'weak' ? 3 : t.level === 'medium' ? 2 : 1 };
        });
      }
    } catch (e) {}
    return null;
  }
  function circHTML() {
    loadCirc();
    var h = '<div class="card"><h3>📢 সার্কুলার থেকে প্ল্যান</h3>' +
      '<p class="sub" style="margin:0 0 4px">সাম্প্রতিক সার্কুলার/পরীক্ষা থেকে একটা বেছে নিন — আজ থেকে ওই তারিখ পর্যন্ত countdown প্ল্যান নিজে তৈরি হয়ে যাবে। ৩০ দিনের মধ্যে হলে প্রতিদিনের টার্গেট, বেশি হলে সাপ্তাহিক milestone + শেষ ৭ দিন প্রতিদিন। দুর্বল topic (রাডার অনুযায়ী) বেশি বার আসবে। টার্গেটগুলো পরে বদলানো যাবে, রিমাইন্ডার আর ❌ ফেইল marking আগের নিয়মেই চলবে।</p>';
    if (circState.err) return h + '<p class="sub">' + esc(circState.err) + '</p></div>';
    if (!circState.items) return h + '<p class="sub">সার্কুলার লোড হচ্ছে…</p></div>';
    if (!circState.items.length) return h + '<p class="sub">এখন সামনে কোনো সার্কুলার/পরীক্ষার তারিখ নেই। নতুন এলে এখানেই দেখা যাবে।</p></div>';
    if (!circState.items.some(function (x) { return x.id === circState.pick; })) circState.pick = circState.items[0].id;
    var it = circState.items.filter(function (x) { return x.id === circState.pick; })[0];
    var left = dayDiff(dateStr(new Date()), it.date);
    h += '<label>সার্কুলার / পরীক্ষা বেছে নিন</label><select id="circPick">' +
      circState.items.map(function (x) {
        var l = dayDiff(dateStr(new Date()), x.date);
        return '<option value="' + esc(x.id) + '"' + (x.id === circState.pick ? ' selected' : '') + '>' +
          (x.it ? '💻 ' : '') + esc(CIRC_TYPES[x.type]) + ' · ' + esc(x.title.slice(0, 60)) + ' — আর ' + bn(l) + ' দিন</option>';
      }).join('') + '</select>' +
      '<p class="sub" style="margin:8px 0 0"><b>' + esc(it.title) + '</b>' + (it.org ? ' · ' + esc(it.org) : '') +
      '<br>' + esc(circDateLabel(it)) + ': <b>' + bn(it.date) + '</b> · আর <b>' + bn(left) + ' দিন</b> বাকি' +
      (left > 30 ? ' · সাপ্তাহিক milestone + শেষ ৭ দিন daily' : ' · প্রতিদিনের টার্গেট') +
      (radarTopics() ? '<br>🎯 দুর্বল topic বেশি বার আসবে (রাডার অনুযায়ী)।' : '<br>Topic ঘূর্ণন সাধারণ ICT topic দিয়ে হবে (রাডারে data জমলে দুর্বল topic বেশি আসবে)।') + '</p>' +
      '<div class="grid"><div><label>প্রতিদিন শুরুর সময়</label><input id="circTime" type="time" value="09:00"></div>' +
      '<div><label>প্রতিদিন কতক্ষণ (মিনিট)</label><input id="circDur" type="number" min="15" max="240" step="15" value="60"></div></div>' +
      '<label>রিমাইন্ডার কত মিনিট আগে</label><select id="circRemind">' +
      [5, 10, 15, 30].map(function (m) { return '<option value="' + m + '"' + (m === 10 ? ' selected' : '') + '>' + bn(m) + ' মিনিট আগে</option>'; }).join('') +
      '</select>' +
      '<div class="row"><button type="button" class="pri" id="circCreate">📢 এই সার্কুলার থেকে প্ল্যান বানান</button></div></div>';
    return h;
  }

  function render(keepScroll) {
    if (!ov) return;
    var st = ov.scrollTop;
    var o = markFailed(load()), p = active(o);
    var h = '<div class="ch"><b>🗓️ স্টাডি প্ল্যান</b><button type="button" id="planX" aria-label="বন্ধ করুন">✕</button></div>' +
      '<p class="sub">১ থেকে ৭ দিনের প্ল্যান বানান, প্রতিদিনের টার্গেটে সময় বসান। সময়ের আগে ভাসমান রিমাইন্ডার আসবে (সাইট/অ্যাপ খোলা থাকলে)। সময় পেরিয়ে গেলে টার্গেট <b>❌ ফেইল</b> marked হয়ে history-তে থেকে যাবে।</p>';
    h += moodHTML(o);
    h += circHTML();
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
        (p.kind === 'circular' && p.srcDate ? '📢 ' + esc(p.srcLabel) + ': <b>' + bn(p.srcDate) + '</b> · আর <b>' + bn(Math.max(0, dayDiff(dateStr(new Date()), p.srcDate))) + ' দিন</b> বাকি' +
          (p.srcLink ? ' · <a href="' + esc(p.srcLink) + '" target="_blank" rel="noopener noreferrer">official notice ↗</a>' : '') + '<br>' : '') +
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
        if (p.days > 14 && !dayT.length) continue; /* লম্বা countdown প্ল্যানে শুধু টার্গেটের দিন */
        h += '<div class="dayh">দিন ' + bn(d + 1) + ' · ' + bn(ds) + (ds === dateStr(new Date()) ? ' (আজ)' : '') +
          (p.kind === 'circular' && p.srcDate ? ' · আর ' + bn(Math.max(0, dayDiff(ds, p.srcDate))) + ' দিন বাকি' : '') + '</div>';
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
    var moodPick = ov.querySelector('#moodPick');
    if (moodPick) moodPick.onchange = function () {
      saveMood(moodPick.value ? { date: dateStr(new Date()), moodId: moodPick.value, done: [] } : null);
      render(true);
    };
    var moodRegen = ov.querySelector('#moodRegen');
    if (moodRegen) moodRegen.onclick = function () {
      var mm = loadMood();
      if (mm) { mm.date = dateStr(new Date()); mm.done = []; saveMood(mm); render(true); }
    };
    Array.prototype.forEach.call(ov.querySelectorAll('[data-moodgo]'), function (b) {
      b.onclick = function () {
        var sm = loadMood(), mood = sm && moodById(sm.moodId);
        var x = mood && mood.steps[+b.getAttribute('data-moodgo')];
        if (x) moodGo(x.go);
      };
    });
    Array.prototype.forEach.call(ov.querySelectorAll('[data-mooddone]'), function (b) {
      b.onclick = function () {
        var sm2 = loadMood(); if (!sm2) return;
        var i = +b.getAttribute('data-mooddone'), at = sm2.done.indexOf(i);
        if (at >= 0) sm2.done.splice(at, 1); else sm2.done.push(i);
        saveMood(sm2); render(true);
      };
    });
    var notif = ov.querySelector('#planNotif');
    if (notif) notif.onclick = function () {
      if (window.Notification) Notification.requestPermission().then(function () { render(true); });
    };
    var circPick = ov.querySelector('#circPick');
    if (circPick) circPick.onchange = function () { circState.pick = circPick.value; render(true); };
    var circCreate = ov.querySelector('#circCreate');
    if (circCreate) circCreate.onclick = function () {
      var it = (circState.items || []).filter(function (x) { return x.id === circState.pick; })[0];
      if (!it) return;
      var today = dateStr(new Date());
      var existing = o.plans.filter(function (x) { return x.srcId && x.srcId === it.id; })[0];
      if (existing && !window.confirm('এই সার্কুলারের প্ল্যান আগেই আছে। আরেকটা বানাবেন?')) { o.activeId = existing.id; save(o); render(false); return; }
      var targets = buildCircularTargets(it, today, radarTopics(), {
        time: ov.querySelector('#circTime').value, durMin: +ov.querySelector('#circDur').value
      }).map(function (t) { return Object.assign({ id: uid(), done: false, failed: false }, t); });
      var np = cleanPlan({ id: uid(), kind: 'circular', srcId: it.id, srcDate: it.date,
        srcLabel: circDateLabel(it), srcLink: it.link,
        title: '📢 ' + it.title, startDate: today,
        days: Math.min(180, dayDiff(today, it.date) + 1),
        remindMin: +ov.querySelector('#circRemind').value, targets: targets });
      o.plans.unshift(np); o.activeId = np.id; save(o); render(false);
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

  window.StudyPlan = { open: open, close: close, MOODS: MOODS };
  /* পেজ খুললেই ফেইল marking + রিমাইন্ডার যাচাই (কোনো Firestore read নয়) */
  setTimeout(checkReminders, 1500);
})();
