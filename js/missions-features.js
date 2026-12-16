/* ======================================================================
   মিশন ও যাত্রা হাব — দ্বিতীয় batch, sidebar থেকে খোলে:
   ১. 🎯 আজকের মিশন    — ২০ MCQ + দুর্বল topic + ৫ flashcard, point
   ২. 🗺️ সিলেবাস যাত্রা — chapter ধরে পথ, শেষে 🏁
   ৩. ⏱️ ২৫ মিনিট ফোকাস — Pomodoro, break, point
   ৪. 🤝 পড়ার সঙ্গী     — দুর্বল topic-এ শক্তিশালী user খোঁজা
   ৫. 📈 নিজের রেকর্ড ভাঙো — গত সপ্তাহ বনাম এই সপ্তাহের accuracy
   ৬. 🎁 রহস্য বাক্স     — সপ্তাহে ৫ দিন সব mission শেষ হলে reward

   Quota: সব local + বিদ্যমান itqa_* sync; শুধু পড়ার সঙ্গীতে
   publicProfiles একবারে সর্বোচ্চ ৫০ জন (১০ মিনিট cache)।
   Gmail কখনো দেখায় না।
   ====================================================================== */
(function () {
  'use strict';
  var DAY = 86400000;

  /* ---------- pure logic ---------- */
  function dayNum(now) { return Math.floor(((now == null ? Date.now() : now) + 216e5) / DAY); }
  function weekStart(day) {
    var wd = new Date(day * DAY).getUTCDay(); /* 0=রবি */
    return day - ((wd + 6) % 7);             /* সোমবার থেকে সপ্তাহ */
  }
  function hash(s) {
    var h = 2166136261, i; s = String(s);
    for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  /* mission অবস্থা: প্রতিটা {done, cur, target} */
  function missionState(p) {
    var list = [
      { id: 'mcq20', cur: Math.min(p.mcqToday || 0, 20), target: 20 },
      { id: 'weak', cur: Math.min(p.weakToday || 0, 5), target: 5 },
      { id: 'flash', cur: Math.min(p.flashToday || 0, 5), target: 5 }
    ];
    list.forEach(function (m) { m.done = m.cur >= m.target; });
    return { list: list, allDone: list.every(function (m) { return m.done; }),
             doneCount: list.filter(function (m) { return m.done; }).length };
  }
  /* সিলেবাস যাত্রা: chapter অনুযায়ী completion, বর্তমান অবস্থান */
  function journey(list, done) {
    var map = {};
    (list || []).forEach(function (x) {
      var o = map[x.ch] || (map[x.ch] = { ch: x.ch, name: x.chapter || '', total: 0, attempted: 0, correct: 0 });
      o.total++;
      var s = done[x.id];
      if (s === 1) { o.attempted++; o.correct++; }
      else if (s === 2) { o.attempted++; }
    });
    var nodes = Object.keys(map).map(function (k) {
      var o = map[k];
      o.pct = o.total ? Math.round(o.attempted * 100 / o.total) : 0;
      o.state = o.pct >= 100 ? 'done' : (o.attempted > 0 ? 'going' : 'todo');
      return o;
    }).sort(function (a, b) { return a.ch - b.ch; });
    var cur = -1;
    for (var i = 0; i < nodes.length; i++) if (nodes[i].state !== 'done') { cur = i; break; }
    var tot = nodes.reduce(function (s, o) { return s + o.total; }, 0);
    var att = nodes.reduce(function (s, o) { return s + o.attempted; }, 0);
    return { nodes: nodes, current: cur, overall: tot ? Math.round(att * 100 / tot) : 0,
             finished: nodes.length > 0 && cur === -1 };
  }
  /* নিজের রেকর্ড: এই ৭ দিন বনাম আগের ৭ দিন accuracy */
  function recordCompare(stats, today) {
    function agg(from, to) {
      var a = 0, c = 0;
      for (var d = from; d <= to; d++) {
        var s = stats && stats[d];
        if (s) { a += +s.a || 0; c += +s.c || 0; }
      }
      return { attempted: a, correct: c, acc: a ? Math.round(c * 100 / a) : null };
    }
    var cur = agg(today - 6, today), prev = agg(today - 13, today - 7);
    return { cur: cur, prev: prev,
             diff: (cur.acc != null && prev.acc != null) ? cur.acc - prev.acc : null };
  }
  /* পড়ার সঙ্গী: আমার দুর্বল topic-এ যাদের badge আছে */
  function buddyMatch(myWeak, profiles, myUid) {
    var weak = (myWeak || []).map(function (t) { return String(t).toLowerCase(); });
    return (profiles || []).filter(function (p) {
      if (!p || p.uid === myUid || !Array.isArray(p.badges)) return false;
      return p.badges.some(function (b) {
        return b && b.t && weak.indexOf(String(b.t).toLowerCase()) >= 0;
      });
    }).map(function (p) {
      var hit = p.badges.filter(function (b) {
        return b && b.t && weak.indexOf(String(b.t).toLowerCase()) >= 0;
      })[0];
      return { uid: p.uid, name: p.name || '', photo: p.photo || '', lastActive: p.lastActive || 0,
               badges: p.badges, streak: p.streak || 0, topic: hit ? hit.t : '', tier: hit ? hit.tier : '' };
    }).sort(function (a, b) { return (b.lastActive || 0) - (a.lastActive || 0); });
  }
  /* দুর্বল MCQ বাছাই (SUBRATA 2026-12-16): ভুলের খাতা (আটকে থাকা আগে) →
     Next Read → ভুল উত্তর → দুর্বল chapter-এর অপঠিত → fallback অপঠিত date-seed।
     যেকোনো প্রশ্ন নয়; weak data না থাকলেই কেবল fallback। */
  function weakMcqIds(list, done, nr, book, weakCh, today, limit) {
    var byId = {}; (list || []).forEach(function (x) { if (x && x.opts && x.opts.length > 1) byId[x.id] = x; });
    var out = [], seen = {};
    function take(ids) { (ids || []).forEach(function (id) {
      if (out.length < limit && byId[id] && !seen[id]) { seen[id] = 1; out.push(id); } }); }
    var stuck = Object.keys(book || {}).sort(function (a, b) {
      var ea = book[a] || {}, eb = book[b] || {};
      return ((3 - (ea.stage | 0)) * 10 + Math.max(0, today - (ea.due || today))) <
             ((3 - (eb.stage | 0)) * 10 + Math.max(0, today - (eb.due || today))) ? 1 : -1; });
    take(stuck);
    take(Object.keys(nr || {}).filter(function (id) { return nr[id]; }));
    take((list || []).filter(function (x) { return done[x.id] === 2; }).map(function (x) { return x.id; }));
    if (weakCh) take((list || []).filter(function (x) { return x.ch === weakCh && !done[x.id]; })
      .map(function (x) { return x.id; }));
    var src = out.length ? 'weak' : 'fallback';
    if (out.length < limit) {
      var rest = (list || []).filter(function (x) { return byId[x.id] && !seen[x.id] && !done[x.id]; })
        .sort(function (a, b) { return hash('mission|' + today + '|' + a.id) - hash('mission|' + today + '|' + b.id); });
      take(rest.map(function (x) { return x.id; }));
    }
    return { ids: out, src: src };
  }
  /* রহস্য বাক্সের কঠিন প্রশ্ন: সবচেয়ে আটকে থাকা দুর্বল প্রশ্ন, না থাকলে hard fallback */
  function mysteryPick(list, nr, book, today, week) {
    var r = weakMcqIds(list, {}, nr, book, 0, today, 1);
    var byId = {}; (list || []).forEach(function (x) { byId[x.id] = x; });
    if (r.src === 'weak' && r.ids.length) return { q: byId[r.ids[0]], src: 'weak' };
    var hard = (list || []).filter(function (x) { return x.d === 2 && x.opts && x.opts.length > 1; });
    return hard.length ? { q: hard[hash('boxq|' + week) % hard.length], src: 'fallback' } : { q: null, src: 'none' };
  }
  /* রহস্য বাক্স: সপ্তাহে ৫ দিন সব mission = unlock; reward seed থেকে */
  function boxState(missionDays, today, openedWeek) {
    var ws = weekStart(today);
    var days = (missionDays || []).filter(function (d) { return d >= ws && d <= today; });
    var uniq = {}; days.forEach(function (d) { uniq[d] = 1; });
    var count = Object.keys(uniq).length;
    return { weekStart: ws, count: count, need: 5, unlocked: count >= 5,
             opened: openedWeek === ws };
  }
  function boxReward(weekStartDay, uid) {
    var kinds = ['points', 'question', 'title'];
    var kind = kinds[hash('box|' + weekStartDay + '|' + (uid || '')) % kinds.length];
    return kind;
  }

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { dayNum: dayNum, weekStart: weekStart, missionState: missionState,
        journey: journey, recordCompare: recordCompare, buddyMatch: buddyMatch,
        boxState: boxState, boxReward: boxReward, weakMcqIds: weakMcqIds, mysteryPick: mysteryPick };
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
  function mcqDoneMap() { return typeof mcqDone !== 'undefined' && mcqDone ? mcqDone : jget('itqa_mcqdone', {}); }
  function addPoints(n, why) {
    var p = jget('itqa_points', null);
    if (!p || typeof p !== 'object') p = { total: 0 };
    p.total = (+p.total || 0) + n;
    jset('itqa_points', p);
    return p.total;
  }
  function pointsTotal() { var p = jget('itqa_points', null); return p ? (+p.total || 0) : 0; }

  /* ---------- mission progress ---------- */
  function flashCount() {
    var st = jget('turingFlashcards_v1', null);
    if (!st || !st.status) return 0;
    return Object.keys(st.status).filter(function (k) { return st.status[k]; }).length;
  }
  function weakChapter() {
    if (window.WeaknessRadar && window.WeaknessRadar.compute) {
      var topics = window.WeaknessRadar.compute(mcqs(), mcqDoneMap(),
        typeof NR !== 'undefined' ? NR : jget('itqa_nr', {}));
      var w = topics.filter(function (o) { return o.level === 'weak' || o.level === 'medium'; })[0] || topics[0];
      if (w) return { ch: w.ch, name: w.name, level: w.level };
    }
    return null;
  }
  function missionProg() {
    var today = dayNum();
    var p = jget('itqa_missionprog', null);
    if (!p || p.day !== today) {
      var w = weakChapter();
      var sel = weakMcqIds(mcqs(), mcqDoneMap(), jget('itqa_nr', {}),
        jget('itqa_mistakebook', {}), w ? w.ch : 0, today, 20);
      p = { day: today, weakCh: w ? w.ch : 0, weakName: w ? w.name : '',
            weakCount: 0, flashBase: flashCount(), claimed: [],
            weakIds: sel.ids, weakSrc: sel.src, weakDone: [] };
      jset('itqa_missionprog', p);
    }
    return p;
  }
  function missionNow() {
    var p = missionProg();
    var act = jget('itqa_activity', null);
    var mcqToday = act && act.day === dayNum() ? (+act.count || 0) : 0;
    var flashToday = Math.max(0, flashCount() - (p.flashBase || 0));
    var weakDoneN = Array.isArray(p.weakDone) ? p.weakDone.length : 0;
    var st = missionState({ mcqToday: (p.weakIds && p.weakIds.length) ? weakDoneN : mcqToday, weakToday: p.weakCount || 0, flashToday: flashToday });
    /* শেষ হওয়া mission-এর point দিনে একবারই */
    var changed = false;
    st.list.forEach(function (m) {
      if (m.done && p.claimed.indexOf(m.id) < 0) { p.claimed.push(m.id); addPoints(15); changed = true; }
    });
    if (st.allDone) {
      var md = jget('itqa_missions', null);
      if (!md || !Array.isArray(md.days)) md = { days: [] };
      if (md.days.indexOf(dayNum()) < 0) { md.days.push(dayNum()); jset('itqa_missions', md); }
    }
    if (changed) jset('itqa_missionprog', p);
    return { prog: p, state: st, mcqToday: mcqToday, flashToday: flashToday };
  }
  /* উত্তর দিলে দুর্বল topic mission-এর হিসাব */
  if (typeof mcqShow === 'function') {
    var _ms = mcqShow;
    mcqShow = function (id, pick) {
      var fresh = pick != null && !(typeof mcqRevealed !== 'undefined' && mcqRevealed[id]);
      _ms.apply(this, arguments);
      if (!fresh) return;
      var p = missionProg();
      var x = mcqs().filter(function (i) { return i.id === id; })[0];
      var dirty = false;
      if (Array.isArray(p.weakIds) && p.weakIds.indexOf(id) >= 0) {
        if (!Array.isArray(p.weakDone)) p.weakDone = [];
        if (p.weakDone.indexOf(id) < 0) { p.weakDone.push(id); dirty = true; }
        var first5 = p.weakIds.slice(0, 5);
        p.weakCount = first5.filter(function (i) { return p.weakDone.indexOf(i) >= 0; }).length;
        dirty = true;
      } else if (x && p.weakCh && x.ch === p.weakCh && !(p.weakIds && p.weakIds.length)) {
        p.weakCount = (p.weakCount || 0) + 1; dirty = true;
      }
      if (dirty) jset('itqa_missionprog', p);
      if (ov && tab === 'mission') renderTab();
    };
  }

  /* ---------- UI ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.misov{position:fixed;inset:0;z-index:2147482400;background:var(--bg);color:var(--fg);display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(10px + env(safe-area-inset-bottom,0px));box-sizing:border-box}' +
    '.misov .ch{display:flex;align-items:center;gap:8px}.misov .ch b{flex:1;font-size:16px;min-width:0}' +
    '.misov button{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:10px;padding:7px 12px;font-size:13px;cursor:pointer}' +
    '.misov .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}' +
    '.misov .tabs button{border-radius:999px;padding:7px 13px;font-weight:700}' +
    '.misov .tabs button.on{background:var(--acc);color:#fff;border-color:var(--acc)}' +
    '.misov .body{flex:1;overflow:auto;min-height:0;padding-bottom:8px}' +
    '.misov .sub{color:var(--mut);font-size:12.5px;line-height:1.6;margin:2px 0 10px}' +
    '.misov .card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px;margin:0 0 9px;box-sizing:border-box}' +
    '.misov .row{display:flex;align-items:center;gap:9px;padding:8px 0;border-top:1px solid var(--border)}' +
    '.misov .row:first-child{border-top:0}' +
    '.misov .main{flex:1;min-width:0}.misov .nm{font-size:13.5px;font-weight:700;overflow-wrap:anywhere}' +
    '.misov .meta{font-size:11.5px;color:var(--mut);line-height:1.55}' +
    '.misov .big{font-size:26px;font-weight:900;line-height:1.2}' +
    '.misov .go{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:800;padding:10px 16px}' +
    '.misov .track{height:8px;border-radius:99px;background:var(--border);overflow:hidden;margin-top:5px}' +
    '.misov .fill{height:100%;border-radius:99px;background:var(--acc);transition:width .3s}' +
    '.misov .node{display:flex;gap:10px;align-items:flex-start;padding:7px 0}' +
    '.misov .dot{flex:none;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;background:var(--border)}' +
    '.misov .node.done .dot{background:#22c55e;color:#fff}.misov .node.going .dot{background:var(--acc);color:#fff;box-shadow:0 0 0 4px var(--acc-soft)}' +
    '.misov .timer{font-size:52px;font-weight:900;text-align:center;line-height:1.15;font-variant-numeric:tabular-nums}' +
    '.misov .flame{color:#ea580c;font-weight:800;white-space:nowrap}';
  document.head.appendChild(css);

  var ov = null, tab = 'mission', buddyCache = null, buddyAt = 0;
  var focus = { mode: 'focus', left: 25 * 60, running: false, iv: null, endAt: 0 };

  function tabsHTML() {
    var t = en()
      ? [['mission', '🎯 Today\'s Missions'], ['journey', '🗺️ Syllabus Journey'], ['focus', '⏱️ 25-min Focus'],
         ['buddy', '🤝 Study Buddy'], ['record', '📈 Beat Your Record'], ['box', '🎁 Mystery Box']]
      : [['mission', '🎯 আজকের মিশন'], ['journey', '🗺️ সিলেবাস যাত্রা'], ['focus', '⏱️ ২৫ মিনিট ফোকাস'],
         ['buddy', '🤝 পড়ার সঙ্গী'], ['record', '📈 নিজের রেকর্ড ভাঙো'], ['box', '🎁 রহস্য বাক্স']];
    return t.map(function (x) {
      return '<button type="button" data-tab="' + x[0] + '"' + (tab === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>';
    }).join('');
  }
  function bar(cur, target) {
    return '<div class="track"><div class="fill" style="width:' + Math.min(100, Math.round(cur * 100 / target)) + '%"></div></div>';
  }

  function missionHTML() {
    var m = missionNow(), p = m.prog;
    var labels = en()
      ? { mcq20: p.weakSrc === 'weak' ? '20 weak MCQs (Mistake Book / Next Read first)' : '20 MCQs (no weak data yet — daily pick)',
          weak: 'First 5 weak: ' + (p.weakName || 'your most-missed'), flash: '5 weak flashcards (\'again\' cards first)' }
      : { mcq20: p.weakSrc === 'weak' ? '২০টা দুর্বল MCQ (ভুলের খাতা / Next Read আগে)' : '২০টা MCQ (এখনো weak data নেই — আজকের বাছাই)',
          weak: 'প্রথম ৫টা দুর্বল: ' + (p.weakName || 'সবচেয়ে বেশি ভুল করা'), flash: '৫টা দুর্বল flashcard (\'আবার দেখব\' কার্ড আগে)' };
    var h = '<div class="sub">' + (en()
      ? 'Three missions every day, <b>+15 points</b> each. Progress comes from your real answers. Finish all three on 5 days this week to unlock the 🎁 Mystery Box.'
      : 'প্রতিদিন তিনটা mission, প্রতিটায় <b>+১৫ point</b>। হিসাব আপনার আসল উত্তর থেকেই। সপ্তাহে ৫ দিন তিনটাই শেষ করলে 🎁 রহস্য বাক্স খুলবে।') + '</div>';
    h += '<div class="card"><div class="meta">' + (en() ? 'Total points' : 'মোট point') +
      '</div><div class="big">⭐ ' + bn(pointsTotal()) + '</div></div>';
    h += '<div class="card">' + m.state.list.map(function (x) {
      return '<div class="row"><span style="font-size:19px">' + (x.done ? '✅' : '⬜') + '</span>' +
        '<div class="main"><div class="nm">' + esc(labels[x.id]) + '</div>' + bar(x.cur, x.target) + '</div>' +
        '<b>' + bn(x.cur) + '/' + bn(x.target) + '</b></div>';
    }).join('') + '</div>';
    h += '<div class="card" style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="go" id="misWeakGo">' + (en() ? '▶ Start weak MCQs' : '▶ দুর্বল MCQ শুরু করুন') + '</button>' +
      '<button type="button" id="misFlashGo">' + (en() ? '🃏 Weak flashcards' : '🃏 দুর্বল flashcard') + '</button></div>';
    if (m.state.allDone) {
      h += '<div class="card" style="text-align:center"><div class="big">🎉</div>' +
        (en() ? 'All missions done today! See you tomorrow.' : 'আজকের সব mission শেষ! কাল আবার দেখা হবে।') + '</div>';
    }
    return h;
  }

  function journeyHTML() {
    var j = journey(mcqs(), mcqDoneMap());
    var h = '<div class="sub">' + (en()
      ? 'Your path through the syllabus. Answer a chapter\'s MCQs to walk it — 100% turns the node green, the glowing node is where you are now.'
      : 'সিলেবাসের পথে আপনার যাত্রা। Chapter-এর MCQ উত্তর দিলেই পথ এগোবে — ১০০% হলে node সবুজ, জ্বলজ্বলে node-টাই আপনার এখনকার অবস্থান।') + '</div>';
    h += '<div class="card"><div class="meta">' + (en() ? 'Overall journey' : 'পুরো যাত্রা') +
      '</div><div class="big">🗺️ ' + bn(j.overall) + '%</div>' + bar(j.overall, 100) + '</div>';
    if (!j.nodes.length) return h + '<div class="card">' + (en() ? 'Questions are still loading…' : 'প্রশ্ন লোড হচ্ছে…') + '</div>';
    h += '<div class="card">' + j.nodes.map(function (o, i) {
      var icon = o.state === 'done' ? '✓' : (i === j.current ? '📍' : bn(o.ch));
      return '<div class="node ' + o.state + '"><span class="dot">' + icon + '</span>' +
        '<div class="main"><div class="nm">' + bn(o.ch) + '. ' + esc(o.name) + '</div>' +
        '<div class="meta">' + bn(o.attempted) + '/' + bn(o.total) + (en() ? ' attempted · ' : ' উত্তর · ') + bn(o.pct) + '%</div>' +
        bar(o.pct, 100) + '</div></div>';
    }).join('') +
      '<div class="node' + (j.finished ? ' done' : '') + '"><span class="dot">🏁</span>' +
      '<div class="main"><div class="nm">' + (en() ? 'Finish — full syllabus' : 'শেষ — পুরো সিলেবাস') + '</div>' +
      '<div class="meta">' + (j.finished
        ? (en() ? 'Journey complete 🎓' : 'যাত্রা শেষ 🎓')
        : (en() ? 'Keep walking, chapter by chapter' : 'Chapter ধরে এগিয়ে চলুন')) + '</div></div></div></div>';
    return h;
  }

  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return bn(m) + ':' + bn(s < 10 ? '0' + s : s);
  }
  function focusHTML() {
    var f = jget('itqa_focus', null);
    var today = dayNum();
    var sessions = f && f.day === today ? (+f.sessions || 0) : 0;
    var h = '<div class="sub">' + (en()
      ? '25 minutes of focus, then a 5-minute break. Finishing a focus session earns <b>+20 points</b> and keeps your 🔥 streak alive.'
      : '২৫ মিনিট ফোকাস, তারপর ৫ মিনিট break। ফোকাস শেষ করলে <b>+২০ point</b>, আর 🔥 streak-ও বাঁচবে।') + '</div>';
    h += '<div class="card" style="text-align:center">' +
      '<div class="meta">' + (focus.mode === 'focus' ? (en() ? '🎯 Focus time' : '🎯 ফোকাসের সময়') : (en() ? '☕ Break time' : '☕ Break-এর সময়')) + '</div>' +
      '<div class="timer" id="misTimer">' + fmtTime(focus.left) + '</div>' +
      '<div class="meta">' + (en() ? 'Sessions today: ' : 'আজকের session: ') + bn(sessions) + '</div>' +
      '<p style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
      '<button type="button" class="go" id="misFocusToggle">' +
      (focus.running ? (en() ? '⏸ Pause' : '⏸ থামান') : (en() ? '▶ Start' : '▶ শুরু করুন')) + '</button>' +
      '<button type="button" id="misFocusReset">' + (en() ? '↺ Reset' : '↺ আবার শুরু') + '</button>' +
      '<button type="button" id="misFocusMode">' + (focus.mode === 'focus' ? (en() ? '☕ Break 5 min' : '☕ Break ৫ মিনিট') : (en() ? '🎯 Focus 25 min' : '🎯 ফোকাস ২৫ মিনিট')) + '</button>' +
      '</p></div>';
    return h;
  }
  function focusTick() {
    focus.left = Math.max(0, Math.round((focus.endAt - Date.now()) / 1000));
    var el = ov && ov.querySelector('#misTimer');
    if (el) el.textContent = fmtTime(focus.left);
    if (focus.left > 0) return;
    clearInterval(focus.iv); focus.iv = null; focus.running = false;
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
    if (focus.mode === 'focus') {
      var today = dayNum();
      var f = jget('itqa_focus', null);
      if (!f || f.day !== today) f = { day: today, sessions: 0 };
      f.sessions++; jset('itqa_focus', f);
      addPoints(20);
      if (window.Interactive && window.Interactive.recordActivity) window.Interactive.recordActivity(null);
      focus.mode = 'break'; focus.left = 5 * 60;
    } else {
      focus.mode = 'focus'; focus.left = 25 * 60;
    }
    if (ov && tab === 'focus') renderTab();
  }
  function bindFocus(body) {
    var t = body.querySelector('#misFocusToggle');
    if (t) t.onclick = function () {
      if (focus.running) {
        clearInterval(focus.iv); focus.iv = null; focus.running = false;
        focus.left = Math.max(0, Math.round((focus.endAt - Date.now()) / 1000));
      } else {
        focus.endAt = Date.now() + focus.left * 1000;
        focus.running = true;
        focus.iv = setInterval(focusTick, 500);
      }
      renderTab();
    };
    var r = body.querySelector('#misFocusReset');
    if (r) r.onclick = function () {
      clearInterval(focus.iv); focus.iv = null; focus.running = false;
      focus.left = focus.mode === 'focus' ? 25 * 60 : 5 * 60;
      renderTab();
    };
    var m = body.querySelector('#misFocusMode');
    if (m) m.onclick = function () {
      clearInterval(focus.iv); focus.iv = null; focus.running = false;
      focus.mode = focus.mode === 'focus' ? 'break' : 'focus';
      focus.left = focus.mode === 'focus' ? 25 * 60 : 5 * 60;
      renderTab();
    };
  }

  function myWeakTopics() {
    var out = [];
    if (window.ITQA_BADGES && window.ITQA_BADGES.myTopics) {
      var topics = window.ITQA_BADGES.myTopics().filter(function (t) {
        return (t.correct || 0) + (t.wrong || 0) >= 5;
      }).map(function (t) {
        var att = (t.correct || 0) + (t.wrong || 0);
        return { topic: t.topic, acc: att ? Math.round((t.correct || 0) * 100 / att) : 0 };
      }).sort(function (a, b) { return a.acc - b.acc; });
      out = topics.slice(0, 3).map(function (t) { return t.topic; });
    }
    if (!out.length) {
      var w = weakChapter();
      if (w) out = [w.name];
    }
    return out;
  }
  function buddyHTML() {
    return '<div class="sub">' + (en()
      ? 'Users who hold a badge in your weak topics — ask them in Blog with @mention. Only username, photo, badges and streak show, never Gmail.'
      : 'আপনার দুর্বল topic-এ যাদের badge আছে — ব্লগে @mention করে সাহায্য চান। শুধু username, ছবি, badge আর streak দেখায়, Gmail কখনো নয়।') +
      '</div><div id="misBuddy"><div class="card">' + (en() ? 'Finding buddies…' : 'সঙ্গী খোঁজা হচ্ছে…') + '</div></div>';
  }
  function loadBuddy() {
    var box = ov && ov.querySelector('#misBuddy'); if (!box) return;
    var C = cloud();
    if (!C) { box.innerHTML = '<div class="card">' + (en() ? 'Login to find a study buddy.' : 'পড়ার সঙ্গী খুঁজতে লগইন করুন।') + '</div>'; return; }
    var weak = myWeakTopics();
    var renderList = function (profiles) {
      if (!ov || tab !== 'buddy') return;
      var b2 = ov.querySelector('#misBuddy'); if (!b2) return;
      var list = buddyMatch(weak, profiles, C.uid).slice(0, 20);
      var head = '<div class="card"><div class="meta">' + (en() ? 'Your weak topics: ' : 'আপনার দুর্বল topic: ') +
        esc(weak.join(', ') || '—') + '</div></div>';
      if (!list.length) {
        b2.innerHTML = head + '<div class="card">' + (en()
          ? 'No badge holder found for these topics yet. Keep practising — or be the first badge holder!'
          : 'এই topic-গুলোতে এখনো badge-ধারী পাওয়া যায়নি। অনুশীলন চালিয়ে যান — নিজেই প্রথম badge-ধারী হোন!') + '</div>';
        return;
      }
      var P = window.ITQA_PRESENCE;
      b2.innerHTML = head + '<div class="card">' + list.map(function (m) {
        var ava = P ? P.avatarHTML(m.name || 'পরীক্ষার্থী', m.photo || '', m.lastActive || 0) : '';
        return '<div class="row">' + ava + '<div class="main"><div class="nm">' + esc(m.name || 'পরীক্ষার্থী') +
          (window.ITQA_BADGES ? window.ITQA_BADGES.pillHTML(m.badges) : '') +
          (m.streak > 1 ? ' <span class="flame">🔥' + bn(m.streak) + '</span>' : '') + '</div>' +
          '<div class="meta">' + esc(m.topic) + (en() ? ' badge holder' : '-এ badge আছে') +
          (P ? ' · ' + esc(P.agoText(m.lastActive)) : '') + '</div></div>' +
          '<button type="button" data-mention="' + esc(m.name || '') + '">@ ' + (en() ? 'Ask in Blog' : 'ব্লগে জিজ্ঞেস করুন') + '</button></div>';
      }).join('') + '</div>';
      b2.querySelectorAll('[data-mention]').forEach(function (btn) {
        btn.onclick = function () {
          var name = btn.getAttribute('data-mention');
          close();
          if (window.Blog && window.Blog.open) {
            window.Blog.open();
            setTimeout(function () {
              var ta = document.getElementById('blogText');
              if (ta) { ta.value = '@' + name + ' '; ta.focus(); }
            }, 350);
          }
        };
      });
    };
    if (buddyCache && Date.now() - buddyAt < 30 * 60000) { renderList(buddyCache); return; }
    var F = C.M.fs;
    F.getDocs(F.query(F.collection(C.fdb, 'publicProfiles'), F.limit(50)))
      .then(function (snap) {
        var profiles = [];
        snap.forEach(function (d) {
          var x = d.data() || {};
          profiles.push({ uid: d.id, name: x.name || '', photo: x.photo || '', lastActive: +x.lastActive || 0,
            badges: Array.isArray(x.badges) ? x.badges : [], streak: +x.streak || 0 });
        });
        buddyCache = profiles; buddyAt = Date.now();
        renderList(profiles);
      })
      .catch(function () {
        if (ov && tab === 'buddy') {
          var b3 = ov.querySelector('#misBuddy');
          if (b3) b3.innerHTML = '<div class="card">' + (en() ? 'Could not load buddies. Check internet and reopen.' : 'সঙ্গী লোড হয়নি। ইন্টারনেট দেখে আবার খুলুন।') + '</div>';
        }
      });
  }

  function recordHTML() {
    var stats = jget('itqa_daystats', {}) || {};
    var r = recordCompare(stats, dayNum());
    function card(title, o) {
      return '<div class="card" style="flex:1;text-align:center"><div class="meta">' + title + '</div>' +
        '<div class="big">' + (o.acc == null ? '—' : bn(o.acc) + '%') + '</div>' +
        '<div class="meta">' + bn(o.correct) + '/' + bn(o.attempted) + (en() ? ' correct' : ' সঠিক') + '</div></div>';
    }
    var h = '<div class="sub">' + (en()
      ? 'This week\'s MCQ accuracy against last week. Beat your own record — nobody else matters.'
      : 'এই সপ্তাহের MCQ accuracy বনাম গত সপ্তাহ। নিজের রেকর্ড নিজেই ভাঙুন — অন্য কারো সঙ্গে তুলনা নয়।') + '</div>';
    h += '<div style="display:flex;gap:9px">' +
      card(en() ? 'Last 7 days before' : 'আগের ৭ দিন', r.prev) +
      card(en() ? 'This week' : 'এই সপ্তাহ', r.cur) + '</div>';
    if (r.diff == null) {
      h += '<div class="card">' + (en()
        ? 'Accuracy tracking starts now — answer MCQs for a few days and your record will appear here.'
        : 'Accuracy-র হিসাব এখন থেকে শুরু — কয়েকদিন MCQ উত্তর দিলেই আপনার রেকর্ড এখানে দেখা যাবে।') + '</div>';
    } else if (r.diff > 0) {
      h += '<div class="card" style="text-align:center"><div class="big">📈 +' + bn(r.diff) + '%</div>' +
        (en() ? 'Record broken! Keep going 🎉' : 'রেকর্ড ভেঙেছেন! এগিয়ে চলুন 🎉') + '</div>';
    } else if (r.diff === 0) {
      h += '<div class="card" style="text-align:center">' +
        (en() ? 'Exactly level with last week. One good day breaks it!' : 'গত সপ্তাহের সমান। একটা ভালো দিনেই রেকর্ড ভাঙবে!') + '</div>';
    } else {
      h += '<div class="card" style="text-align:center"><div class="big">📉 ' + bn(r.diff) + '%</div>' +
        (en() ? 'Behind last week — the Weakness Radar knows where to push.' : 'গত সপ্তাহের পিছনে — দুর্বলতা রাডার জানে কোথায় জোর দিতে হবে।') + '</div>';
    }
    return h;
  }

  function boxHTML() {
    var md = jget('itqa_missions', null);
    var opened = jget('itqa_box', null);
    var st = boxState(md && md.days, dayNum(), opened && opened.week);
    var h = '<div class="sub">' + (en()
      ? 'Finish all 3 daily missions on <b>5 days this week</b> (Monday–Sunday) and the mystery box unlocks — bonus points, a special question, or a title.'
      : 'এই সপ্তাহে (সোম–রবি) <b>৫ দিন</b> তিনটা mission-ই শেষ করলে রহস্য বাক্স খুলবে — bonus point, বিশেষ প্রশ্ন, অথবা উপাধি।') + '</div>';
    h += '<div class="card" style="text-align:center"><div class="big">' +
      (st.opened ? '🎁' : st.unlocked ? '🎁' : '🔒') + '</div>' +
      '<div class="meta">' + bn(st.count) + '/' + bn(st.need) + (en() ? ' full-mission days this week' : ' দিন সব mission শেষ এই সপ্তাহে') + '</div>' +
      bar(st.count, st.need);
    if (st.opened && opened) {
      h += '<p><b>' + esc(opened.rewardText || '') + '</b></p>' +
        '<div class="meta">' + (en() ? 'Next box next week.' : 'পরের বাক্স আগামী সপ্তাহে।') + '</div>';
    } else if (st.unlocked) {
      h += '<p><button type="button" class="go" id="misBoxOpen">' + (en() ? '🎁 Open the box' : '🎁 বাক্স খুলুন') + '</button></p>';
    } else {
      h += '<p class="meta">' + (en() ? 'Locked — finish today\'s missions first 🎯' : 'বন্ধ আছে — আগে আজকের mission শেষ করুন 🎯') + '</p>';
    }
    return h + '</div>';
  }
  function bindBox(body) {
    var b = body.querySelector('#misBoxOpen');
    if (!b) return;
    b.onclick = function () {
      var C = cloud();
      var ws = weekStart(dayNum());
      var kind = boxReward(ws, C ? C.uid : 'local');
      var text = '';
      if (kind === 'points') {
        addPoints(50);
        text = en() ? '⭐ +50 bonus points!' : '⭐ +৫০ bonus point!';
      } else if (kind === 'title') {
        text = en() ? '🏅 Title earned: Warrior of the Week!' : '🏅 উপাধি পেয়েছেন: সপ্তাহের যোদ্ধা!';
      } else {
        var mp = mysteryPick(mcqs(), jget('itqa_nr', {}), jget('itqa_mistakebook', {}), dayNum(), ws);
        var q = mp.q;
        text = q
          ? (mp.src === 'weak'
              ? (en() ? '❓ Your most-stuck weak question: ' : '❓ আপনার সবচেয়ে আটকে থাকা দুর্বল প্রশ্ন: ')
              : (en() ? '❓ Special hard question (no weak data yet): ' : '❓ বিশেষ কঠিন প্রশ্ন (এখনো weak data নেই): ')) + q.q +
            ' — ' + (en() ? 'answer: ' : 'উত্তর: ') + q.opts[q.ans]
          : (en() ? '⭐ +50 bonus points!' : '⭐ +৫০ bonus point!');
        if (!q) addPoints(50);
      }
      jset('itqa_box', { week: ws, kind: kind, rewardText: text });
      renderTab();
    };
  }

  function openWeakQueue() {
    var p = missionProg(), ids = (p.weakIds || []).filter(function (id) {
      return !(p.weakDone || []).length || p.weakDone.indexOf(id) < 0; });
    if (!ids.length) ids = p.weakIds || [];
    if (!ids.length) return;
    close();
    if (typeof setMode === 'function' && typeof mcqMode !== 'undefined' && !mcqMode) setMode('mcq');
    var queue = {}; ids.forEach(function (id) { queue[id] = 1; });
    if (typeof mcqFiltered === 'function' && !window.__misQueueWrapped) {
      window.__misQueueWrapped = 1;
      var _mf = mcqFiltered;
      mcqFiltered = function () {
        if (!window.__misQueue) return _mf.apply(this, arguments);
        var order = Object.keys(window.__misQueue);
        return mcqs().filter(function (x) { return window.__misQueue[x.id]; })
          .sort(function (a, b) { return order.indexOf(String(a.id)) - order.indexOf(String(b.id)); });
      };
    }
    window.__misQueue = queue;
    var st = document.getElementById('mcqSt'); if (st) st.value = 'all';
    var ch = document.getElementById('mcqCh'); if (ch) ch.value = '0';
    if (typeof mcqLimit !== 'undefined') mcqLimit = Math.max(20, ids.length);
    if (typeof renderMcq === 'function') renderMcq();
    var list = document.getElementById('mcqList');
    if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function openWeakFlash() {
    /* 'again' (আবার দেখব) কার্ড আগে সাজিয়ে flashcard খোলা */
    var st = jget('turingFlashcards_v1', null);
    if (st && Array.isArray(st.order) && st.status) {
      var again = st.order.filter(function (id) { return st.status[id] === 'again'; });
      var rest = st.order.filter(function (id) { return st.status[id] !== 'again'; });
      st.order = again.concat(rest); jset('turingFlashcards_v1', st);
    }
    close();
    if (window.Flashcards && window.Flashcards.open) window.Flashcards.open();
    else { var b = document.getElementById('fcBtn'); if (b) b.click(); }
  }
  function bindMission(body) {
    var g = body.querySelector('#misWeakGo'); if (g) g.onclick = openWeakQueue;
    var f = body.querySelector('#misFlashGo'); if (f) f.onclick = openWeakFlash;
  }
  function renderTab() {
    if (!ov) return;
    ov.querySelector('.tabs').innerHTML = tabsHTML();
    ov.querySelectorAll('[data-tab]').forEach(function (b) {
      b.onclick = function () { tab = b.getAttribute('data-tab'); renderTab(); };
    });
    var body = ov.querySelector('.body');
    if (tab === 'mission') { body.innerHTML = missionHTML(); bindMission(body); }
    else if (tab === 'journey') body.innerHTML = journeyHTML();
    else if (tab === 'focus') { body.innerHTML = focusHTML(); bindFocus(body); }
    else if (tab === 'buddy') { body.innerHTML = buddyHTML(); loadBuddy(); }
    else if (tab === 'record') body.innerHTML = recordHTML();
    else { body.innerHTML = boxHTML(); bindBox(body); }
  }

  function open(tabName) {
    if (tabName) tab = tabName;
    if (ov) { renderTab(); return; }
    missionNow();
    ov = document.createElement('div');
    ov.className = 'misov'; ov.id = 'misRoot';
    ov.innerHTML = '<div class="ch"><b>' + (en() ? '🎯 Missions & Journey' : '🎯 মিশন ও যাত্রা') + '</b>' +
      '<span style="font-weight:800">⭐ ' + bn(pointsTotal()) + '</span>' +
      '<button type="button" id="misX" aria-label="বন্ধ করুন">✕</button></div>' +
      '<div class="tabs"></div><div class="body"></div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    ov.querySelector('#misX').onclick = close;
    renderTab();
  }
  function close() {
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
  function hostCard(html) {
    var c = document.createElement('div');
    c.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:10px 12px;border:1.5px solid var(--border);border-radius:14px;background:var(--card)';
    c.innerHTML = html;
    return c;
  }
  function injectHosts() {
    /* 🎯 মিশন + ⏱️ ফোকাস + 🎁 বাক্স → স্টাডি প্ল্যানের উপরে */
    var plan = document.getElementById('planRoot');
    if (plan && !plan.querySelector('[data-mis-host]')) {
      var m = missionNow();
      var md = jget('itqa_missions', null), opened = jget('itqa_box', null);
      var bs = boxState(md && md.days, dayNum(), opened && opened.week);
      var c = hostCard('<b>🎯 আজকের মিশন</b><span style="color:var(--mut);font-size:12.5px">' +
        bn(m.state.doneCount) + '/৩ শেষ · ⭐ ' + bn(pointsTotal()) + ' point · 🎁 বাক্স ' +
        bn(bs.count) + '/' + bn(bs.need) + ' দিন</span>');
      c.setAttribute('data-mis-host', '1');
      c.appendChild(hostBtn('🎯 মিশন', 'mission'));
      c.appendChild(hostBtn('⏱️ ২৫ মিনিট ফোকাস', 'focus'));
      c.appendChild(hostBtn('🎁 রহস্য বাক্স', 'box'));
      plan.insertBefore(c, plan.firstChild);
    }
    /* 🗺️ সিলেবাস যাত্রা → সিলেবাস এক্সপ্লোরারের উপরে */
    var sx = document.getElementById('sxRoot');
    if (sx && !sx.querySelector('[data-mis-journey]')) {
      var j = journey(mcqs(), mcqDoneMap());
      var c2 = hostCard('<b>🗺️ সিলেবাস যাত্রা</b><span style="color:var(--mut);font-size:12.5px">পুরো যাত্রা ' + bn(j.overall) + '%</span>');
      c2.setAttribute('data-mis-journey', '1');
      c2.appendChild(hostBtn('পথ দেখুন', 'journey'));
      sx.insertBefore(c2, sx.firstChild);
    }
    /* 🤝 পড়ার সঙ্গী → ব্লগের header-এ বাটন */
    var blogCh = document.querySelector('.blogov .ch');
    if (blogCh && !blogCh.querySelector('[data-mis-buddy]')) {
      var bb = hostBtn('🤝 পড়ার সঙ্গী', 'buddy');
      bb.setAttribute('data-mis-buddy', '1');
      blogCh.insertBefore(bb, blogCh.lastChild);
    }
    /* 📈 নিজের রেকর্ড → Self Assessment-এ বাটন */
    var sa = document.getElementById('saRoot');
    if (sa && !sa.querySelector('[data-mis-record]')) {
      var c3 = hostCard('<b>📈 নিজের রেকর্ড ভাঙো</b><span style="color:var(--mut);font-size:12.5px">গত সপ্তাহ বনাম এই সপ্তাহের accuracy</span>');
      c3.setAttribute('data-mis-record', '1');
      c3.appendChild(hostBtn('রেকর্ড দেখুন', 'record'));
      sa.insertBefore(c3, sa.firstChild);
    }
    /* 🎁 বাক্স + ⭐ point → Account panel */
    var acct = document.getElementById('sp-account');
    if (acct && !acct.querySelector('[data-mis-acct]')) {
      var c4 = hostCard('<b>⭐ ' + bn(pointsTotal()) + ' point</b>');
      c4.setAttribute('data-mis-acct', '1');
      c4.appendChild(hostBtn('🎯 মিশন', 'mission'));
      c4.appendChild(hostBtn('🎁 রহস্য বাক্স', 'box'));
      acct.appendChild(c4);
    }
  }
  setInterval(injectHosts, 1600);
  setTimeout(injectHosts, 900);

  window.Missions = { open: open, close: close, missionNow: missionNow, pointsTotal: pointsTotal };
})();
