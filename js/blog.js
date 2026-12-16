/* ======================================================================
   ব্লগ — text-only আলোচনা (chat)
   - শুধু লেখা: ছবি/ফাইল/embed নেই, সর্বোচ্চ ৫০০ অক্ষর।
   - প্রতিটা message-এর মেয়াদ ২৪ ঘণ্টা (expireAt); মেয়াদ শেষ হলে
     দেখা যায় না, সুযোগমতো ছোট batch-এ মুছে ফেলা হয়।
   - Quota বাঁচাতে: listener শুধু ব্লগ খোলা + page visible থাকলে,
     একবারে সর্বশেষ ৩০টা; পুরনো দেখতে "আরো দেখুন" (আরো ৩০টা)।
     পাঠানোর মাঝে ১০ সেকেন্ড বিরতি, দিনে একজন সর্বোচ্চ ৫০টা।
   - অন্য user শুধু নাম/ছবি/active dot দেখবে, Gmail কখনো নয়।
   - @mention (SUBRATA, 2026-12-16): mention হলে recipient-এর কাছে
     notification (in-app সবসময় + browser permission থাকলে), unread
     সংখ্যা ব্লগ icon-এ badge, message পড়লে sender-এর message-এর নিচে
     read status + সময়। Mention record (blogMentions) মেয়াদও ২৪ ঘণ্টা,
     এক message-এ সর্বোচ্চ ৫ জনকে mention record যাবে (quota)।
   ====================================================================== */
(function () {
  'use strict';
  var PAGE = 30, MAXLEN = 500, COOLDOWN = 10000, DAILY_CAP = 50, DAY = 86400000;

  function bn(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[+d]; }); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cleanText(s) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAXLEN); }
  function timeText(ts, now) {
    var d = (now == null ? Date.now() : now) - ts;
    if (d < 60000) return 'এইমাত্র';
    if (d < 3600000) return bn(Math.floor(d / 60000)) + ' মিনিট আগে';
    if (d < DAY) return bn(Math.floor(d / 3600000)) + ' ঘণ্টা আগে';
    return 'মেয়াদ শেষ';
  }
  function leftText(expireAt, now) {
    var ms = expireAt - (now == null ? Date.now() : now);
    if (ms <= 0) return '';
    var h = Math.floor(ms / 3600000);
    return h >= 1 ? 'আর ' + bn(h) + ' ঘণ্টা থাকবে' : 'আর ' + bn(Math.max(1, Math.floor(ms / 60000))) + ' মিনিট থাকবে';
  }
  /* quota হিসাব (simulation/report-এর জন্য): users জন, প্রত্যেকে দিনে
     posts টা পাঠায়, opens বার ব্লগ খোলে, প্রতিবার page টা message পড়ে */
  var MENTION_CAP = 5;
  /* text-এ @নাম খুঁজে user বের করা: লম্বা নাম আগে (এক নাম আরেকটার
     অংশ হলে ভুল না হয়), নিজেকে বাদ, একই user একবারই, সর্বোচ্চ ৫ জন */
  function resolveMentions(text, users, selfUid) {
    var t = String(text || ''), hits = [];
    (users || []).forEach(function (u) {
      if (!u || !u.uid || !u.name || u.uid === selfUid) return;
      var needle = '@' + u.name, i = t.indexOf(needle);
      if (i >= 0) hits.push({ uid: u.uid, name: u.name, at: i, end: i + needle.length });
    });
    /* লম্বা নাম আগে জায়গা দখল করবে — "@রাহিম উদ্দিন" লিখলে শুধু
       রাহিম উদ্দিনই mention পাবেন, রাহিম নন */
    hits.sort(function (a, b) { return (b.end - b.at) - (a.end - a.at); });
    var claimed = [], picked = [], seen = {};
    hits.forEach(function (h) {
      if (seen[h.uid]) return;
      var overlap = claimed.some(function (c) { return h.at < c.end && c.at < h.end; });
      if (overlap) return;
      seen[h.uid] = 1; claimed.push(h); picked.push(h);
    });
    picked.sort(function (a, b) { return a.at - b.at; });
    return picked.slice(0, MENTION_CAP).map(function (h) { return { uid: h.uid, name: h.name }; });
  }
  function unreadCount(mentions, now) {
    now = now == null ? Date.now() : now;
    return (mentions || []).filter(function (m) { return m && !m.readAt && m.expireAt > now; }).length;
  }
  function clockText(ts) {
    var d = new Date(ts), h = d.getHours(), ap = h < 12 ? 'সকাল' : h < 17 ? 'দুপুর' : h < 20 ? 'সন্ধ্যা' : 'রাত';
    h = h % 12; if (!h) h = 12;
    var m = d.getMinutes();
    return ap + ' ' + bn(h) + ':' + bn((m < 10 ? '0' : '') + m);
  }
  /* sender-এর message-এর নিচের status লাইন */
  function receiptText(recs) {
    if (!recs || !recs.length) return '';
    return recs.map(function (r) {
      return r.readAt ? '✓✓ @' + r.toName + ' পড়েছেন · ' + clockText(r.readAt)
                      : '✓ @' + r.toName + ' এখনো পড়েননি';
    }).join('  ·  ');
  }
  function filterNames(names, q) {
    q = String(q || '').toLowerCase();
    return (names || []).filter(function (n) { return n && n.toLowerCase().indexOf(q) >= 0; }).slice(0, 8);
  }
  function quotaModel(users, posts, opens, page) {
    page = page || PAGE;
    var writes = users * posts;
    var reads = users * opens * page;      /* খুললেই সর্বশেষ page টা */
    var liveReads = writes * Math.min(users, 10); /* গড়ে ~১০ জন একসঙ্গে খুলে আছে ধরে */ /* খোলা থাকা অবস্থায় নতুন message সবার কাছে */
    return { writes: writes, reads: reads + liveReads, deletes: writes, storageMB: Math.round(writes * 1.2) / 1000 };
  }

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { bn: bn, esc: esc, cleanText: cleanText, timeText: timeText, leftText: leftText, quotaModel: quotaModel, filterNames: filterNames, resolveMentions: resolveMentions, unreadCount: unreadCount, clockText: clockText, receiptText: receiptText, PAGE: PAGE, MAXLEN: MAXLEN, MENTION_CAP: MENTION_CAP };
    }
    return;
  }

  var css = document.createElement('style');
  css.textContent =
    '.blogov{position:fixed;inset:0;z-index:2147482400;background:var(--bg);color:var(--fg);display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(10px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
    '.blogov .ch{display:flex;align-items:center;gap:8px}' +
    '.blogov .ch b{flex:1;font-size:16px;min-width:0}' +
    '.blogov button{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:10px;padding:7px 12px;font-size:13px;cursor:pointer}' +
    '.blogov .sub{color:var(--mut);font-size:12.5px;margin:4px 0 10px;line-height:1.6}' +
    '.blogov .list{flex:1;overflow:auto;min-height:0;padding-bottom:6px}' +
    '.blogov .msg{display:flex;gap:9px;background:var(--card);border:1px solid var(--border);border-radius:14px;padding:10px 12px;margin:0 0 8px;box-sizing:border-box}' +
    '.blogov .msg .bd{flex:1;min-width:0}' +
    '.blogov .msg .who{font-size:13px;font-weight:700;display:flex;gap:7px;flex-wrap:wrap;align-items:baseline}' +
    '.blogov .msg .when{color:var(--mut);font-size:11.5px;font-weight:400}' +
    '.blogov .msg .tx{font-size:14px;line-height:1.65;margin-top:3px;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.blogov .msg .del{flex:none;align-self:flex-start;padding:3px 8px;font-size:12px;color:var(--mut)}' +
    '.blogov .empty{text-align:center;color:var(--mut);padding:34px 14px;font-size:14px;line-height:1.7}' +
    '.blogov .note{font-size:12.5px;color:var(--mut);background:var(--acc-soft);border-radius:10px;padding:9px 11px;margin:0 0 10px;line-height:1.6}' +
    '.blogov .more{display:block;margin:4px auto 10px}' +
    '.blogov .comp{border-top:1px solid var(--border);padding-top:10px}' +
    '.blogov textarea{width:100%;box-sizing:border-box;resize:vertical;min-height:52px;max-height:130px;border:1px solid var(--border);border-radius:12px;background:var(--card);color:var(--fg);padding:10px 12px;font:inherit;font-size:14px}' +
    '.blogov .crow{display:flex;align-items:center;gap:8px;margin-top:8px}' +
    '.blogov .cnt{flex:1;color:var(--mut);font-size:12px}' +
    '.blogov .send{background:var(--acc);color:#fff;border-color:var(--acc);padding:9px 20px;font-weight:700}' +
    '.blogov .send:disabled{opacity:.45;cursor:default}' +
    '.blogov .mention{background:var(--acc-soft);color:var(--acc);font-weight:700;border-radius:6px;padding:0 3px}' +
    '.blogov .comp{position:relative}' +
    '.blogov .mdd{position:absolute;left:0;right:0;bottom:calc(100% + 6px);background:var(--card);border:1px solid var(--border);border-radius:12px;box-shadow:var(--shadow-lg);overflow:hidden;z-index:5}' +
    '.blogov .mdd button{display:flex;width:100%;align-items:center;gap:8px;border:0;border-radius:0;background:none;padding:9px 12px;font-size:14px;text-align:left}' +
    '.blogov .mdd button.on{background:var(--acc-soft)}' +
    '.blogov .rcpt{font-size:11.5px;color:var(--mut);margin-top:5px;line-height:1.5}' +
    '.blogov .rcpt .rd{color:#16a34a;font-weight:700}' +
    '.blog-unread-badge{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;line-height:18px;text-align:center;box-sizing:border-box;pointer-events:none;z-index:3}' +
    '[data-go="blog"]{position:relative}';
  document.head.appendChild(css);

  var ov = null, unsub = null, msgs = [], older = [], profiles = {}, lastDoc = null,
      inbox = [], inboxUnsub = null, inboxSeen = null, outbox = {}, outUnsub = null, markingRead = {},
      loadingOlder = false, noMore = false, err = '', cleaned = false, visHandler = null;

  function cloud() { var C = window.ITQA_CLOUD; return C && C.ready ? C : null; }
  function isAdmin(C) {
    var list = (window.ITQA_ADMINS || []).map(function (x) { return String(x).toLowerCase(); });
    return !!(C && C.email && list.indexOf(String(C.email).toLowerCase()) >= 0);
  }
  /* নাম না থাকা পুরনো লেখাতেও নাম দেখাবে — Anonymous + uid-র ছোট অংশ,
     যাতে mention করা যায় (full Gmail কখনো নয়) */
  function displayName(m) {
    var n = (profiles[m.uid] && profiles[m.uid].name) || m.name || '';
    n = String(n).replace(/\s+/g, ' ').trim();
    if (!n || n === 'পরীক্ষার্থী') n = 'Anonymous ' + String(m.uid || '').slice(0, 4);
    return n.slice(0, 30);
  }
  function myName() {
    var P = window.ITQA_PROFILE;
    var n = P && P.examName ? String(P.examName() || '') : '';
    n = n.replace(/\s+/g, ' ').trim().slice(0, 30);
    return n.length >= 2 ? n : 'পরীক্ষার্থী';
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function sentToday() {
    var d = new Date(), key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    var o = null; try { o = JSON.parse(lsGet('turingBlogSent') || 'null'); } catch (e) {}
    return o && o.day === key ? +o.n || 0 : 0;
  }
  function bumpSent() {
    var d = new Date(), key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    lsSet('turingBlogSent', JSON.stringify({ day: key, n: sentToday() + 1 }));
  }
  function cooldownLeft() { return Math.max(0, COOLDOWN - (Date.now() - (+lsGet('turingBlogLast') || 0))); }

  function detach() { if (unsub) { try { unsub(); } catch (e) {} unsub = null; } }
  function close() {
    detach();
    if (outUnsub) { try { outUnsub(); } catch (e) {} outUnsub = null; } outbox = {};
    if (visHandler) { document.removeEventListener('visibilitychange', visHandler); visHandler = null; }
    if (ov) { ov.remove(); ov = null; }
    document.documentElement.style.overflow = '';
    msgs = []; older = []; lastDoc = null; noMore = false; cleaned = false; seenIds = null;
  }

  function highlightMentions(text) {
    var out = esc(text);
    var names = [];
    msgs.concat(older).forEach(function (m) {
      var n = displayName(m);
      if (n && names.indexOf(n) < 0) names.push(n);
    });
    names.sort(function (a, b) { return b.length - a.length; });
    names.forEach(function (n) {
      out = out.split('@' + esc(n)).join('<span class="mention">@' + esc(n) + '</span>');
    });
    return out;
  }
  function msgHTML(m) {
    var C = cloud(), p = profiles[m.uid] || {};
    var name = displayName(m);
    var P = window.ITQA_PRESENCE;
    var ava = P ? P.avatarHTML(name, p.photo || '', p.lastActive || 0)
                : '<span class="pres-ava">' + esc(name.charAt(0).toUpperCase()) + '</span>';
    var canDel = C && (m.uid === C.uid || isAdmin(C));
    var rcpt = (C && m.uid === C.uid && outbox[m.id] && outbox[m.id].length)
      ? '<div class="rcpt">' + outbox[m.id].map(function (r) {
          return r.readAt ? '<span class="rd">✓✓ @' + esc(r.toName) + ' পড়েছেন</span> · ' + esc(clockText(r.readAt))
                          : '✓ @' + esc(r.toName) + ' এখনো পড়েননি';
        }).join(' &nbsp;·&nbsp; ') + '</div>' : '';
    return '<article class="msg">' + ava + '<div class="bd">' +
      '<div class="who">' + esc(name) + (window.ITQA_BADGES ? window.ITQA_BADGES.pillHTML(p.badges) : '') + (p.streak > 1 ? '<span style="color:#ea580c;font-weight:800">🔥' + bn(p.streak) + '</span>' : '') + '<span class="when">' + esc(timeText(m.createdAt)) +
      ' · ' + esc(leftText(m.expireAt)) + '</span></div>' +
       '<div class="tx">' + highlightMentions(m.text) + '</div>' + rcpt + '</div>' +
      (canDel ? '<button type="button" class="del" data-del="' + esc(m.id) + '" title="মুছে ফেলুন" aria-label="মুছে ফেলুন">🗑</button>' : '') +
      '</article>';
  }

  function render(keepScroll) {
    if (!ov) return;
    var list = ov.querySelector('.list');
    var st = list ? list.scrollTop : 0;
    var now = Date.now();
    var all = msgs.concat(older).filter(function (m) { return m.expireAt > now; });
    var seen = {}, uniq = [];
    all.forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; uniq.push(m); } });
    var h = '';
    if (err) h += '<div class="note">' + esc(err) + '</div>';
    if (!uniq.length) h += '<div class="empty">' + (cloud() ? 'এখনো কোনো লেখা নেই।<br>প্রথম লেখাটা আপনিই লিখুন ✍️' : 'ব্লগ পড়তে ও লিখতে লগইন করুন।') + '</div>';
    else h += uniq.map(msgHTML).join('');
    if (uniq.length && !noMore) h += '<button type="button" class="more" id="blogMore"' + (loadingOlder ? ' disabled' : '') + '>' + (loadingOlder ? 'লোড হচ্ছে…' : 'আরো পুরনো দেখুন') + '</button>';
    list.innerHTML = h;
    if (keepScroll) list.scrollTop = st;
    var more = ov.querySelector('#blogMore');
    if (more) more.onclick = loadOlder;
    Array.prototype.forEach.call(ov.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () { delMsg(b.getAttribute('data-del')); };
    });
    syncComposer();
  }

  function syncComposer() {
    if (!ov) return;
    var ta = ov.querySelector('#blogText'), btn = ov.querySelector('#blogSend'), cnt = ov.querySelector('#blogCnt');
    if (!ta || !btn) return;
    var n = cleanText(ta.value).length, cd = cooldownLeft(), cap = sentToday() >= DAILY_CAP;
    cnt.textContent = bn(n) + ' / ' + bn(MAXLEN) + ' অক্ষর · শুধু লেখা, ছবি/ফাইল নয়' +
      (cap ? ' · আজকের সীমা (' + bn(DAILY_CAP) + 'টা) শেষ' : cd > 0 ? ' · আবার পাঠাতে ' + bn(Math.ceil(cd / 1000)) + ' সেকেন্ড অপেক্ষা করুন' : '');
    btn.disabled = !cloud() || n < 1 || cd > 0 || cap;
    if (cd > 0 && ov) setTimeout(syncComposer, Math.min(cd + 50, 1100));
  }

  function fetchProfiles(list) {
    var C = cloud(), P = window.ITQA_PRESENCE;
    if (!C || !P) return;
    var uids = [];
    list.forEach(function (m) { if (!profiles[m.uid] && uids.indexOf(m.uid) < 0) uids.push(m.uid); }); /* session-এ একবারই profile read */
    uids = uids.slice(0, 40); /* একবারে সর্বোচ্চ ৪০ জনের profile */
    P.fetch(C, uids).then(function (out) {
      var changed = false;
      Object.keys(out || {}).forEach(function (u) {
        if (out[u] && JSON.stringify(profiles[u]) !== JSON.stringify(out[u])) { profiles[u] = out[u]; changed = true; }
      });
      if (changed && ov) render(true);
    }).catch(function () {});
  }

  function toMsg(d) {
    var x = d.data() || {};
    var ca = x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : +x.createdAt || 0;
    var ea = x.expireAt && x.expireAt.toMillis ? x.expireAt.toMillis() : +x.expireAt || (ca + DAY);
    return { id: d.id, uid: String(x.uid || ''), name: String(x.name || '').slice(0, 30),
             text: cleanText(x.text), createdAt: ca, expireAt: ea };
  }

  /* মেয়াদ শেষ message সুযোগমতো মোছা: একবারে সর্বোচ্চ ২০টা,
     যাতে delete quota-তে চাপ না পড়ে। */
  /* মেয়াদ (২৪ ঘণ্টা) শেষ লেখা Firestore থেকে সত্যিই মুছে ফেলা হয়:
     ব্লগ খুললেই batch ধরে (একবারে ২০টা, সর্বোচ্চ ৫ batch = ১০০টা)
     delete চলে, যাতে delete quota-তে চাপ না পড়ে। Free plan-এ
     server-side TTL নেই, তাই শারীরিক delete হয় পরেরবার ব্লগ
     খোলার সময় — তবে ২৪ ঘণ্টা পেরোলেই লেখা আর কেউ দেখতে পায় না। */
  function cleanup() {
    var C = cloud(); if (!C || cleaned) return; cleaned = true;
    var F = C.M.fs, batches = 0;
    function step() {
      var q = F.query(F.collection(C.fdb, 'blogMessages'),
        F.where('expireAt', '<=', F.Timestamp.fromMillis(Date.now())), F.limit(20));
      F.getDocs(q).then(function (snap) {
        var jobs = [];
        snap.forEach(function (d) { jobs.push(F.deleteDoc(d.ref).catch(function () {})); });
        return Promise.all(jobs).then(function () {
          batches++;
          if (jobs.length >= 20 && batches < 5) step();
        });
      }).catch(function () {});
    }
    step();
  }

  function listen() {
    var C = cloud();
    detach();
    if (!C || !ov || document.visibilityState === 'hidden') return;
    var F = C.M.fs;
    var q = F.query(F.collection(C.fdb, 'blogMessages'), F.orderBy('createdAt', 'desc'), F.limit(PAGE));
    unsub = F.onSnapshot(q, function (snap) {
      msgs = []; lastDoc = null;
      snap.forEach(function (d) { msgs.push(toMsg(d)); lastDoc = d; });
      seenIds = {}; msgs.forEach(function (m) { seenIds[m.id] = 1; });
      markMentionsRead();
      err = '';
      render(true);
      fetchProfiles(msgs);
      cleanup();
    }, function () {
      err = 'ব্লগ লোড হয়নি। ইন্টারনেট ঠিক আছে কিনা দেখুন — তবু না হলে admin-কে জানান (Firestore rules publish করা লাগতে পারে)।';
      render(true);
    });
  }

  function loadOlder() {
    var C = cloud();
    if (!C || loadingOlder || noMore || !lastDoc) return;
    loadingOlder = true; render(true);
    var F = C.M.fs;
    var q = F.query(F.collection(C.fdb, 'blogMessages'), F.orderBy('createdAt', 'desc'),
      F.startAfter(lastDoc), F.limit(PAGE));
    F.getDocs(q).then(function (snap) {
      var got = [];
      snap.forEach(function (d) { got.push(toMsg(d)); lastDoc = d; });
      older = older.concat(got);
      if (got.length < PAGE) noMore = true;
      loadingOlder = false; render(true); fetchProfiles(got);
    }).catch(function () { loadingOlder = false; err = 'আরো পুরনো লেখা আনা যায়নি।'; render(true); });
  }

  var mSel = 0, mItems = [], seenIds = null, dirNames = null, dirUsers = null, dirLoading = false;
  /* @mention সাজেশনের উৎস: সাম্প্রতিক লেখক + cache করা profile +
     নিজের নাম + (প্রথম @-এ একবার) publicProfiles থেকে সর্বোচ্চ
     ৩০ জন user — session-এ cache, তাই বারবার read খরচ হয় না।
     আগে শুধু সাম্প্রতিক লেখক ছিল বলে ব্লগ খালি/নিজের লেখা
     থাকলেই সাজেশন আসত না। */
  function mentionNames() {
    var seen = {}, out = [];
    function add(n) {
      n = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 30);
      if (n && n !== 'পরীক্ষার্থী' && !seen[n]) { seen[n] = 1; out.push(n); }
    }
    msgs.concat(older).forEach(function (m) { add(displayName(m)); });
    Object.keys(profiles).forEach(function (u) { add(profiles[u] && profiles[u].name); });
    (dirNames || []).forEach(add);
    add(myName());
    return out.slice(0, 60);
  }
  function ensureDirectory() {
    var C = cloud();
    if (!C || dirNames || dirLoading) return;
    dirLoading = true;
    var F = C.M.fs;
    F.getDocs(F.query(F.collection(C.fdb, 'publicProfiles'), F.limit(30))).then(function (snap) {
      dirNames = []; dirUsers = [];
      snap.forEach(function (d) {
        var x = d.data() || {};
        var n = String(x.name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
        if (n.length >= 2) { dirNames.push(n); dirUsers.push({ uid: d.id, name: n }); }
        if (!profiles[d.id]) profiles[d.id] = { name: n, photo: x.photo || '', lastActive: x.lastActive || 0, badges: x.badges };
      });
      dirLoading = false;
      if (ov) showMention();
    }).catch(function () { dirLoading = false; dirNames = []; dirUsers = []; if (ov) showMention(); });
  }
  function mentionQuery(ta) {
    var upto = ta.value.slice(0, ta.selectionStart);
    var m = upto.match(/(?:^|\s)@([\p{L}\p{M}\p{N}._-]*(?: [\p{L}\p{M}\p{N}._-]+)*)$/u);
    return m ? { q: m[1], start: upto.length - m[1].length - 1 } : null;
  }
  function hideMention() { var d = ov && ov.querySelector('.mdd'); if (d) d.remove(); mItems = []; }
  function showMention() {
    if (!ov) return;
    var ta = ov.querySelector('#blogText'); var mq = mentionQuery(ta);
    hideMention();
    if (!mq) return;
    ensureDirectory();
    mItems = filterNames(mentionNames(), mq.q);
    mSel = 0;
    var me = myName();
    var d = document.createElement('div'); d.className = 'mdd';
    d.innerHTML = mItems.length ? mItems.map(function (n, i) {
      return '<button type="button" data-mi="' + i + '" class="' + (i === 0 ? 'on' : '') + '">@' + esc(n) + (n === me ? ' <span style="color:var(--mut)">(আপনি)</span>' : '') + '</button>';
    }).join('') : '<button type="button" disabled style="color:var(--mut)">' + (dirLoading ? 'নাম খোঁজা হচ্ছে…' : 'কোনো user পাওয়া যায়নি') + '</button>';
    d.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-mi]'); if (!b) return;
      e.preventDefault(); pickMention(+b.getAttribute('data-mi'));
    });
    ov.querySelector('.comp').appendChild(d);
  }
  function pickMention(i) {
    var ta = ov.querySelector('#blogText'); var mq = mentionQuery(ta);
    if (!mq || !mItems[i]) return;
    var ins = '@' + mItems[i] + ' ';
    ta.value = ta.value.slice(0, mq.start) + ins + ta.value.slice(ta.selectionStart);
    var pos = mq.start + ins.length;
    hideMention(); ta.focus(); ta.setSelectionRange(pos, pos); syncComposer();
  }
  function knownUsers() {
    var seen = {}, out = [];
    function add(uid, name) {
      name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
      if (uid && name.length >= 2 && name !== 'পরীক্ষার্থী' && !seen[uid]) { seen[uid] = 1; out.push({ uid: uid, name: name }); }
    }
    (dirUsers || []).forEach(function (u) { add(u.uid, u.name); });
    msgs.concat(older).forEach(function (m) { add(m.uid, displayName(m)); });
    Object.keys(profiles).forEach(function (u) { add(u, profiles[u] && profiles[u].name); });
    return out;
  }
  /* mention record পাঠানো: deterministic id (msgId_toUid) — একই
     message-এ একই user দুবার record পাবেন না। Rules publish না
     থাকলে message তবু যাবে, শুধু notification record যাবে না। */
  function writeMentions(msgId, text, now) {
    var C = cloud(); if (!C) return;
    var targets = resolveMentions(text, knownUsers(), C.uid);
    if (!targets.length) return;
    var F = C.M.fs;
    targets.forEach(function (u) {
      F.setDoc(F.doc(C.fdb, 'blogMentions', msgId + '_' + u.uid), {
        toUid: u.uid, toName: u.name, fromUid: C.uid, fromName: myName(), msgId: msgId,
        createdAt: F.Timestamp.fromMillis(now),
        expireAt: F.Timestamp.fromMillis(now + DAY), readAt: null
      }).catch(function () {});
    });
  }
  function notifyMention(m) {
    var from = m.fromName || displayName(m);
    /* Notification centre চালু থাকলে ওটাই floating + browser (permission
       থাকলে) দুটোই দেবে; না থাকলে এখানকার in-app toast-ই আসবে —
       mention notification কোনো অবস্থাতেই হারাবে না। */
    if (window.TuringNotify && window.TuringNotify('🔔 ব্লগে mention', from + ' ব্লগে আপনাকে mention করেছেন', 'blog')) return;
    var t = document.createElement('div');
    t.textContent = '🔔 ' + from + ' ব্লগে আপনাকে mention করেছেন — দেখতে চাপুন';
    t.onclick = function () { t.remove(); open(); };
    t.style.cursor = 'pointer';
    t.style.cssText = 'position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translateX(-50%);background:rgba(20,20,25,.94);color:#fff;padding:11px 18px;border-radius:999px;font-size:14px;z-index:2147483000;max-width:90vw;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.35)';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 4500);
  }

  function send() {
    var C = cloud(); if (!C || !ov) return;
    var ta = ov.querySelector('#blogText');
    var text = cleanText(ta.value);
    if (text.length < 1) return;
    if (cooldownLeft() > 0 || sentToday() >= DAILY_CAP) { syncComposer(); return; }
    var F = C.M.fs, now = Date.now();
    var btn = ov.querySelector('#blogSend'); btn.disabled = true;
    F.addDoc(F.collection(C.fdb, 'blogMessages'), {
      uid: C.uid, name: myName(), text: text,
      createdAt: F.Timestamp.fromMillis(now),
      expireAt: F.Timestamp.fromMillis(now + DAY)
    }).then(function (ref) {
      if (ref && ref.id) writeMentions(ref.id, text, now);
      ta.value = ''; lsSet('turingBlogLast', String(Date.now())); bumpSent();
      err = ''; syncComposer();
      var list = ov && ov.querySelector('.list'); if (list) list.scrollTop = 0;
    }).catch(function () {
      err = 'লেখা পাঠানো যায়নি। ইন্টারনেট দেখুন — তবু না হলে admin-কে জানান (Firestore rules publish করা লাগতে পারে)।';
      render(true);
    });
  }

  function delMsg(id) {
    var C = cloud(); if (!C) return;
    if (!window.confirm('এই লেখাটা মুছে ফেলবেন?')) return;
    var F = C.M.fs;
    F.deleteDoc(F.doc(C.fdb, 'blogMessages', id)).then(function () {
      msgs = msgs.filter(function (m) { return m.id !== id; });
      older = older.filter(function (m) { return m.id !== id; });
      render(true);
    }).catch(function () { err = 'মুছে ফেলা যায়নি।'; render(true); });
  }

  /* ---- mention inbox: ব্লগ বন্ধ থাকলেও notification + unread badge ----
     একটা ছোট listener শুধু নিজের mention-গুলোর ওপর (where toUid==me,
     সর্বোচ্চ ৫০টা) — পুরো ব্লগের listener নয়, তাই quota খরচ সামান্য:
     login-এ নিজের mention কয়টা আছে তত read, নতুন mention এলে ১ read। */
  function toMention(d) {
    var x = d.data() || {};
    function ms(v) { return v && v.toMillis ? v.toMillis() : +v || 0; }
    return { id: d.id, toUid: String(x.toUid || ''), toName: String(x.toName || '').slice(0, 30),
             fromUid: String(x.fromUid || ''), fromName: String(x.fromName || '').slice(0, 30),
             msgId: String(x.msgId || ''), createdAt: ms(x.createdAt), expireAt: ms(x.expireAt),
             readAt: x.readAt ? ms(x.readAt) : null };
  }
  function paintBadge() {
    var n = unreadCount(inbox);
    document.querySelectorAll('[data-go="blog"]').forEach(function (b) {
      var bd = b.querySelector('.blog-unread-badge');
      if (!n) { if (bd) bd.remove(); return; }
      if (!bd) { bd = document.createElement('span'); bd.className = 'blog-unread-badge'; b.appendChild(bd); }
      bd.textContent = n > 99 ? bn(99) + '+' : bn(n);
      b.setAttribute('aria-label', 'ব্লগ — ' + bn(n) + 'টা unread mention');
    });
  }
  function listenInbox() {
    var C = cloud(); if (!C || inboxUnsub) return;
    var F = C.M.fs;
    var q = F.query(F.collection(C.fdb, 'blogMentions'), F.where('toUid', '==', C.uid), F.limit(50));
    inboxUnsub = F.onSnapshot(q, function (snap) {
      var now = Date.now(), list = [];
      snap.forEach(function (d) {
        var m = toMention(d);
        if (m.expireAt <= now) { F.deleteDoc(d.ref).catch(function () {}); return; }
        list.push(m);
      });
      if (inboxSeen) {
        list.forEach(function (m) {
          if (!inboxSeen[m.id] && !m.readAt && !(ov && document.visibilityState !== 'hidden')) notifyMention(m);
        });
      }
      inboxSeen = {}; list.forEach(function (m) { inboxSeen[m.id] = 1; });
      inbox = list; paintBadge();
      if (ov) markMentionsRead();
    }, function () { /* rules publish না থাকলে badge আসবে না, ব্লগ চলবে */ });
  }
  /* ব্লগ খুলে message চোখে পড়লেই read: শুধু যেসব mention-এর message
     এখন তালিকায় আছে সেগুলোই read হবে, বাকি unread badge-এ থাকবে */
  function markMentionsRead() {
    var C = cloud(); if (!C || !ov || document.visibilityState === 'hidden') return;
    var visible = {};
    msgs.concat(older).forEach(function (m) { visible[m.id] = 1; });
    var F = C.M.fs, now = Date.now();
    inbox.forEach(function (m) {
      if (m.readAt || !visible[m.msgId] || markingRead[m.id]) return;
      markingRead[m.id] = 1;
      F.updateDoc(F.doc(C.fdb, 'blogMentions', m.id),
        { readAt: F.Timestamp.fromMillis(now) }).catch(function () { delete markingRead[m.id]; });
    });
  }
  /* sender-এর read receipt: ব্লগ খোলা থাকলেই নিজের পাঠানো mention-এর
     status listener (where fromUid==me, সর্বোচ্চ ৫০টা) */
  function listenOutbox() {
    var C = cloud(); if (!C || outUnsub) return;
    var F = C.M.fs;
    var q = F.query(F.collection(C.fdb, 'blogMentions'), F.where('fromUid', '==', C.uid), F.limit(50));
    outUnsub = F.onSnapshot(q, function (snap) {
      var now = Date.now(); outbox = {};
      snap.forEach(function (d) {
        var m = toMention(d);
        if (m.expireAt <= now) return;
        (outbox[m.msgId] = outbox[m.msgId] || []).push(m);
      });
      if (ov) render(true);
    }, function () {});
  }
  /* login হয়ে cloud ready হলেই inbox listener (blog.js idle-load হয়,
     তাই ব্লগ না খুললেও badge/notification আসবে) */
  var inboxTimer = setInterval(function () {
    if (cloud()) { listenInbox(); if (inboxUnsub) clearInterval(inboxTimer); }
  }, 2000);
  setTimeout(function () { clearInterval(inboxTimer); }, 180000);

  function open() {
    close();
    ov = document.createElement('div');
    ov.className = 'blogov'; ov.id = 'blogRoot';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'ব্লগ');
    ov.innerHTML =
      '<div class="ch"><b>✍️ ব্লগ</b><button type="button" id="blogX" aria-label="বন্ধ করুন">✕</button></div>' +
      '<p class="sub">সবার আলোচনার জায়গা — শুধু লেখা, ছবি/ফাইল নয়। প্রতিটা লেখা <b>২৪ ঘণ্টা</b> পর নিজে থেকে মুছে যায়। অন্যরা শুধু আপনার নাম ও ছবি দেখবেন, Gmail নয়।</p>' +
      '<div class="list"></div>' +
      '<div class="comp"><textarea id="blogText" maxlength="' + MAXLEN + '" placeholder="কিছু লিখুন… @ দিলে কাউকে mention করতে পারবেন (সর্বোচ্চ  (সর্বোচ্চ ' + bn(MAXLEN) + ' অক্ষর)"></textarea>' +
      '<div class="crow"><span class="cnt" id="blogCnt"></span>' +
      '<button type="button" class="send" id="blogSend">পাঠান</button></div></div>';
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    ov.querySelector('#blogX').onclick = close;
    ov.querySelector('#blogSend').onclick = send;
    var taEl = ov.querySelector('#blogText');
    taEl.addEventListener('input', function () { syncComposer(); showMention(); });
    taEl.addEventListener('keydown', function (e) {
      if (!mItems.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        mSel = (mSel + (e.key === 'ArrowDown' ? 1 : -1) + mItems.length) % mItems.length;
        ov.querySelectorAll('.mdd button').forEach(function (b, i) { b.classList.toggle('on', i === mSel); });
      } else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pickMention(mSel); }
      else if (e.key === 'Escape') hideMention();
    });
    visHandler = function () {
      if (document.visibilityState === 'hidden') detach(); else listen();
    };
    document.addEventListener('visibilitychange', visHandler);
    render(false);
    listen();
    listenInbox();
    listenOutbox();
  }

  window.Blog = { open: open, close: close };
})();
