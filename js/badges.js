/* ======================================================================
   টপিক ব্যাজ (Topic Badges)
   - যে টপিক বেশি পড়া / MCQ সঠিক বেশি, সেই টপিকের ব্যাজ:
     যেমন "Database Pro", "Database Premium"।
   - হিসাব বিদ্যমান progress থেকেই: Written পড়া (S.read) +
     MCQ সঠিক (mcqDone=1)। পয়েন্ট = পড়া×২ + সঠিক×৩।
     বাড়তি Firestore read নেই।
   - স্তর: Starter ২৫ · Pro ১০০ · Premium ২৫০ (কমপক্ষে ৩০ MCQ সঠিক)
     · Master ৫০০ (কমপক্ষে ৮০ MCQ সঠিক ও নির্ভুলতা ৬০%+)।
   - সেরা ৩ ব্যাজ publicProfiles/{uid}.badges-এ প্রকাশ হয় (ছোট
     data, শুধু বদলালে একবার write), যাতে অন্য user-রা নামের পাশে
     দেখতে পায় কে কতটা পড়েছে। Gmail কখনো প্রকাশ হয় না।
   - ব্যাজের মেয়াদ ৩০ দিন (SUBRATA, 2026-12-16): প্রতিটা ব্যাজে
     exp (মেয়াদ শেষের সময়) থাকে; ওই টপিকে পড়া/MCQ চালিয়ে গেলে
     মেয়াদ আবার ৩০ দিন বাড়ে, না হলে ৩০ দিন পর ব্যাজ আর দেখায় না।
   - নিজের ব্যাজ গ্যালারি Account / Sync প্যানেলে: পাওয়া ব্যাজ,
     পরের ব্যাজের progress bar ও শর্ত।
   ====================================================================== */
(function () {
  'use strict';

  var TIERS = [
    { id: 'Starter', pts: 25, correct: 0, acc: 0, icon: '🌱' },
    { id: 'Pro', pts: 100, correct: 0, acc: 0, icon: '⭐' },
    { id: 'Premium', pts: 250, correct: 30, acc: 0, icon: '💎' },
    { id: 'Master', pts: 500, correct: 80, acc: 60, icon: '👑' }
  ];
  /* chapter নাম → ছোট টপিক নাম (আসল chapter তালিকা থেকে) */
  var TOPIC_RULES = [
    [/database|sql/i, 'Database'],
    [/data structure/i, 'Data Structures'],
    [/algorithm|graph theory|discrete/i, 'Algorithms'],
    [/operating system|linux/i, 'Operating Systems'],
    [/network|data communication|signal|telecommunication/i, 'Networking'],
    [/security|cryptograph|cyber|firewall|hashing|attack/i, 'Cybersecurity'],
    [/programming|oop|java|c\+\+|c programming|object-oriented/i, 'Programming'],
    [/architecture|microprocessor|organization/i, 'Computer Architecture'],
    [/fundamental|number system/i, 'Computer Fundamentals'],
    [/digital logic/i, 'Digital Logic'],
    [/web/i, 'Web Technology'],
    [/cloud|virtualization|data center|storage|client-server/i, 'Cloud Computing'],
    [/artificial intelligence|machine learning|big data|iot/i, 'AI & ML'],
    [/software engineering|system modeling|testing/i, 'Software Engineering'],
    [/compiler|theory of computation/i, 'Compiler & Theory'],
    [/electrical|electronics/i, 'Electrical & Electronics'],
    [/e-commerce|banking|fintech|cbdc|ict application/i, 'E-Banking & ICT'],
    [/english|translation/i, 'English'],
    [/mathematics|numerical|statistics/i, 'Mathematics'],
    [/general knowledge/i, 'General Knowledge'],
    [/information systems|it governance/i, 'IT Governance']
  ];
  function topicOf(chapter) {
    var s = String(chapter || '');
    for (var i = 0; i < TOPIC_RULES.length; i++) if (TOPIC_RULES[i][0].test(s)) return TOPIC_RULES[i][1];
    return s ? s.split(/[,&]/)[0].trim().slice(0, 28) : 'General';
  }
  function pointsOf(t) { return (t.read || 0) * 2 + (t.correct || 0) * 3; }
  function accuracyOf(t) {
    var att = (t.correct || 0) + (t.wrong || 0);
    return att ? Math.round((t.correct || 0) * 100 / att) : 0;
  }
  function tierOf(t) {
    var pts = pointsOf(t), got = null;
    TIERS.forEach(function (tier) {
      if (pts >= tier.pts && (t.correct || 0) >= tier.correct && accuracyOf(t) >= tier.acc) got = tier;
    });
    return got;
  }
  function nextTierOf(t) {
    var cur = tierOf(t), idx = cur ? TIERS.indexOf(cur) : -1;
    return idx + 1 < TIERS.length ? TIERS[idx + 1] : null;
  }
  /* topics: [{topic, read, correct, wrong}] → ব্যাজ তালিকা (পয়েন্ট অনুযায়ী) */
  function badgesFrom(topics) {
    return (topics || []).map(function (t) {
      var tier = tierOf(t);
      return { topic: t.topic, read: t.read || 0, correct: t.correct || 0, wrong: t.wrong || 0,
        pts: pointsOf(t), acc: accuracyOf(t), tier: tier ? tier.id : null,
        icon: tier ? tier.icon : '', next: nextTierOf(t) };
    }).sort(function (a, b) { return b.pts - a.pts; });
  }
  function topBadges(topics, n) {
    return badgesFrom(topics).filter(function (b) { return b.tier; })
      .slice(0, n || 3).map(function (b) { return { t: b.topic, tier: b.tier }; });
  }

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { TIERS: TIERS, topicOf: topicOf, pointsOf: pointsOf, accuracyOf: accuracyOf,
        tierOf: tierOf, nextTierOf: nextTierOf, badgesFrom: badgesFrom, topBadges: topBadges };
    }
    return;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bn(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[+d]; }); }
  var TIER_ICON = { Starter: '🌱', Pro: '⭐', Premium: '💎', Master: '👑' };

  var css = document.createElement('style');
  css.textContent =
    '.bdg-pill{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:700;line-height:1;' +
    'padding:3px 7px;border-radius:999px;margin-left:5px;vertical-align:middle;white-space:nowrap;' +
    'background:linear-gradient(135deg,rgba(212,175,55,.22),rgba(212,175,55,.08));color:#8a6d1a;border:1px solid rgba(212,175,55,.55)}' +
    '.bdg-pill.Master{background:linear-gradient(135deg,rgba(147,51,234,.22),rgba(212,175,55,.18));color:#6d28a8;border-color:rgba(147,51,234,.5)}' +
    '.bdg-pill.Premium{background:linear-gradient(135deg,rgba(14,165,233,.2),rgba(14,165,233,.06));color:#0369a1;border-color:rgba(14,165,233,.5)}' +
    '.bdg-gallery{margin-top:12px}.bdg-gallery h4{margin:0 0 4px;font-size:14px}' +
    '.bdg-gallery .sub{color:var(--mut);font-size:12.5px;line-height:1.6;margin:0 0 8px}' +
    '.bdg-row{border:1px solid var(--border);border-radius:12px;padding:9px 11px;margin:0 0 7px;background:var(--bg)}' +
    '.bdg-row .top{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13.5px}' +
    '.bdg-row .mt{color:var(--mut);font-size:12px;margin-top:3px;line-height:1.6}' +
    '.bdg-bar{height:7px;border-radius:999px;background:var(--border);overflow:hidden;margin-top:6px}' +
    '.bdg-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#d4af37,#b8860b)}';
  document.head.appendChild(css);

  /* নামের পাশে ছোট pill: সেরা ব্যাজটা (আরো থাকলে +n) */
  function pillHTML(badges) {
    if (!Array.isArray(badges) || !badges.length) return '';
    var now = Date.now();
    var clean = badges.filter(function (b) { return b && b.t && TIER_ICON[b.tier] && (!b.exp || +b.exp > now); }).slice(0, 3);
    if (!clean.length) return '';
    var b = clean[0];
    var title = clean.map(function (x) { return x.t + ' ' + x.tier; }).join(' · ');
    return '<span class="bdg-pill ' + esc(b.tier) + '" title="' + esc(title) + '">' +
      TIER_ICON[b.tier] + ' ' + esc(b.t) + ' ' + esc(b.tier) +
      (clean.length > 1 ? ' +' + bn(clean.length - 1) : '') + '</span>';
  }

  /* নিজের progress থেকে টপিক হিসাব (DB/MCQ_DB/S/mcqDone = app-এর global) */
  function myTopics() {
    var map = {};
    function slot(chapter) {
      var t = topicOf(chapter);
      if (!map[t]) map[t] = { topic: t, read: 0, correct: 0, wrong: 0 };
      return map[t];
    }
    try {
      var read = (typeof S !== 'undefined' && S && S.read) || {};
      if (typeof DB !== 'undefined' && Array.isArray(DB)) {
        DB.forEach(function (x) { if (x && read[x.id]) slot(x.chapter).read++; });
      }
    } catch (e) {}
    try {
      var done = (typeof mcqDone !== 'undefined' && mcqDone) || {};
      if (typeof MCQ_DB !== 'undefined' && Array.isArray(MCQ_DB)) {
        MCQ_DB.forEach(function (x) {
          if (!x) return;
          if (done[x.id] === 1) slot(x.chapter).correct++;
          else if (done[x.id] === 2) slot(x.chapter).wrong++;
        });
      }
    } catch (e) {}
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  /* সেরা ব্যাজ publicProfiles-এ প্রকাশ — শুধু বদলালে একবার write */
  var PUB_KEY = 'turingBadgesPub';
  var VALID_MS = 30 * 86400000;   /* ব্যাজের মেয়াদ ৩০ দিন */
  function publish() {
    var C = window.ITQA_CLOUD;
    if (!C || !C.ready || !C.uid) return;
    var all = badgesFrom(myTopics());
    var top = all.filter(function (b) { return b.tier; }).slice(0, 3);
    /* activity signature: সেরা টপিকগুলোর পয়েন্ট বদলালেই মেয়াদ refresh */
    var actSig = top.map(function (b) { return b.topic + ':' + b.tier + ':' + b.pts; }).join('|');
    var prev = null;
    try { prev = JSON.parse(localStorage.getItem(PUB_KEY) || 'null'); } catch (e) {}
    if (!prev || prev.uid !== C.uid) prev = null;
    var now = Date.now();
    var prevByTopic = {};
    if (prev && Array.isArray(prev.badges)) prev.badges.forEach(function (b) { prevByTopic[b.t] = b; });
    var refreshed = !prev || prev.actSig !== actSig;
    var badges = top.map(function (b) {
      var old = prevByTopic[b.topic];
      var exp = (!refreshed && old && old.tier === b.tier && +old.exp > now) ? +old.exp : now + VALID_MS;
      return { t: b.topic, tier: b.tier, exp: exp };
    }).filter(function (b) { return b.exp > now; });
    var sig = JSON.stringify(badges.map(function (b) { return b.t + ':' + b.tier; }));
    if (prev && prev.sig === sig && !refreshed) return;   /* বদল নেই, write নয় */
    C.M.fs.setDoc(C.M.fs.doc(C.fdb, 'publicProfiles', C.uid), { badges: badges }, { merge: true })
      .then(function () {
        try { localStorage.setItem(PUB_KEY, JSON.stringify({ uid: C.uid, sig: sig, actSig: actSig, badges: badges })); } catch (e) {}
      })
      .catch(function () { /* rules publish না হলে পরে আবার চেষ্টা হবে */ });
  }

  /* Account প্যানেলে ব্যাজ গ্যালারি */
  function renderGallery() {
    var host = document.getElementById('sp-account');
    if (!host) return;
    var box = document.getElementById('bdgGallery');
    if (!box) {
      box = document.createElement('div');
      box.id = 'bdgGallery'; box.className = 'bdg-gallery';
      host.appendChild(box);
    }
    var all = badgesFrom(myTopics());
    var earned = all.filter(function (b) { return b.tier; });
    var upcoming = all.filter(function (b) { return b.next && b.pts > 0; }).slice(0, 5);
    var h = '<h4>🏅 আমার টপিক ব্যাজ</h4>' +
      '<p class="sub">যে টপিক বেশি পড়বেন আর MCQ সঠিক করবেন, সেই টপিকের ব্যাজ পাবেন — ' +
      'পয়েন্ট = পড়া×২ + সঠিক×৩। স্তর: 🌱 Starter ২৫ · ⭐ Pro ১০০ · 💎 Premium ২৫০ (কমপক্ষে ৩০ MCQ সঠিক) · ' +
      '👑 Master ৫০০ (কমপক্ষে ৮০ MCQ সঠিক ও নির্ভুলতা ৬০%+)। সেরা ৩ ব্যাজ আপনার নামের পাশে অন্য user-রাও দেখতে পাবে।</p>';
    if (!earned.length && !upcoming.length) {
      h += '<p class="sub">এখনো কোনো ব্যাজের দিকে অগ্রগতি নেই। যেকোনো টপিকের প্রশ্ন পড়া বা MCQ প্র্যাকটিস শুরু করুন — এখানেই progress দেখা যাবে।</p>';
    }
    earned.forEach(function (b) {
      h += '<div class="bdg-row"><div class="top"><b>' + esc(b.topic) + '</b>' +
        '<span class="bdg-pill ' + esc(b.tier) + '">' + b.icon + ' ' + esc(b.tier) + '</span></div>' +
        '<div class="mt">পড়া ' + bn(b.read) + ' · MCQ সঠিক ' + bn(b.correct) + ' · নির্ভুলতা ' + bn(b.acc) + '% · পয়েন্ট ' + bn(b.pts) + '</div></div>';
    });
    upcoming.forEach(function (b) {
      var pct = Math.min(100, Math.round(b.pts * 100 / b.next.pts));
      var need = [];
      if (b.pts < b.next.pts) need.push('আরো ' + bn(b.next.pts - b.pts) + ' পয়েন্ট');
      if (b.correct < b.next.correct) need.push('কমপক্ষে ' + bn(b.next.correct) + ' MCQ সঠিক (এখন ' + bn(b.correct) + ')');
      if (b.acc < b.next.acc) need.push('নির্ভুলতা ' + bn(b.next.acc) + '%+ (এখন ' + bn(b.acc) + '%)');
      h += '<div class="bdg-row"><div class="top"><b>' + esc(b.topic) + '</b>' +
        '<span class="mt" style="margin:0">পরের ব্যাজ: ' + b.next.icon + ' ' + esc(b.next.id) + '</span></div>' +
        '<div class="bdg-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="mt">পয়েন্ট ' + bn(b.pts) + '/' + bn(b.next.pts) + ' · পড়া ' + bn(b.read) + ' · MCQ সঠিক ' + bn(b.correct) +
        (need.length ? '<br>লাগবে: ' + esc(need.join(' · ')) : '') + '</div></div>';
    });
    box.innerHTML = h;
  }

  window.ITQA_BADGES = { pillHTML: pillHTML, myTopics: myTopics, topBadges: function () { return topBadges(myTopics(), 3); }, refresh: function () { renderGallery(); publish(); } };

  function boot() { renderGallery(); publish(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('itqa-auth', function () { setTimeout(boot, 800); });
  window.addEventListener('itqa-profile', renderGallery);
  setInterval(function () { if (document.visibilityState === 'visible') publish(); }, 300000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { renderGallery(); publish(); }
  });
})();
