/* ======================================================================
   সাম্প্রতিক সার্কুলার ও পরীক্ষা (auto)
   - তথ্য আসে circulars.json থেকে, যেটা প্রতিদিন auto-update হয়
     (tools/fetch-circulars.mjs; Teletalk Alljobs + Bangladesh Bank
      e-Recruitment-এর notice, প্রতিটা official link সহ)।
   - Firestore read/write: শূন্য। Manual যোগ করার কিছু নেই।
   ====================================================================== */
(function () {
  'use strict';

  var TYPES = {
    circular: { label: 'সার্কুলার', dateLabel: 'আবেদনের শেষ তারিখ' },
    exam:     { label: 'পরীক্ষা', dateLabel: 'তারিখ' },
    admit:    { label: 'অ্যাডমিট কার্ড', dateLabel: 'শেষ তারিখ' },
    result:   { label: 'ফলাফল', dateLabel: 'তারিখ' },
    viva:     { label: 'ভাইভা', dateLabel: 'তারিখ' }
  };
  var MONTHS = ['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];

  function bn(n) { return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'[+d]; }); }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return NaN;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return NaN;
    return d.getTime();
  }
  function daysLeft(dateStr, now) {
    var t = parseDate(dateStr);
    if (isNaN(t)) return null;
    var d = new Date(now == null ? Date.now() : now); d.setHours(0, 0, 0, 0);
    return Math.round((t - d.getTime()) / 86400000);
  }
  function fmtDate(dateStr) {
    var t = parseDate(dateStr);
    if (isNaN(t)) return '';
    var d = new Date(t);
    return bn(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + bn(d.getFullYear());
  }
  function countdownText(item, now) {
    var n = daysLeft(item && item.date, now);
    if (n == null) return '';
    if (n < 0) return item.type === 'circular' ? 'মেয়াদ শেষ' : 'হয়ে গেছে';
    if (n === 0) return item.type === 'circular' ? 'আজই শেষ দিন' : 'আজ';
    if (n === 1) return 'আগামীকাল · আর ১ দিন বাকি';
    return 'আর ' + bn(n) + ' দিন বাকি';
  }
  function sortItems(items, now) {
    return (items || []).slice().sort(function (a, b) {
      var da = daysLeft(a.date, now), db = daysLeft(b.date, now);
      var ua = da != null && da >= 0, ub = db != null && db >= 0;
      if (ua !== ub) return ua ? -1 : 1;
      if (ua && da !== db) return da - db;
      if (!ua && da !== db) return (db == null ? -1e9 : db) - (da == null ? -1e9 : da);
      return String(b.publishedAt || '') < String(a.publishedAt || '') ? -1 : 1;
    });
  }
  /* 'exam' filter-এ পরীক্ষা-সংক্রান্ত সব (পরীক্ষা/অ্যাডমিট/ফলাফল/ভাইভা) */
  function filterItems(items, f) {
    if (!f || f === 'all') return (items || []).slice();
    if (f === 'exam') return (items || []).filter(function (x) { return x.type !== 'circular'; });
    return (items || []).filter(function (x) { return x.type === f; });
  }
  function cleanItem(x) {
    if (!x || typeof x !== 'object') return null;
    var title = String(x.title || '').replace(/\s+/g, ' ').trim().slice(0, 180);
    var link = String(x.link || '').trim();
    if (title.length < 3 || isNaN(parseDate(x.date)) || !/^https:\/\/[^\s]+$/i.test(link)) return null;
    return {
      id: String(x.id || '').slice(0, 60),
      type: TYPES[x.type] ? x.type : 'circular',
      title: title,
      org: String(x.org || '').trim().slice(0, 90),
      date: x.date,
      publishedAt: /^\d{4}-\d{2}-\d{2}$/.test(x.publishedAt || '') ? x.publishedAt : '',
      link: link.slice(0, 500),
      vacancies: +x.vacancies > 0 ? +x.vacancies : null,
      jobs: Array.isArray(x.jobs) ? x.jobs.slice(0, 6).map(function (j) { return String(j).slice(0, 80); }) : [],
      it: !!x.it,
      source: String(x.source || '').slice(0, 60)
    };
  }

  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { TYPES: TYPES, bn: bn, daysLeft: daysLeft, fmtDate: fmtDate, countdownText: countdownText, sortItems: sortItems, filterItems: filterItems, cleanItem: cleanItem };
    }
    return;
  }

  var state = { items: null, filter: 'all', updatedAt: '', credit: '', err: '', loading: false };

  var css = document.createElement('style');
  css.textContent =
    '.circov{position:fixed;inset:0;z-index:2147482400;background:var(--bg);color:var(--fg);overflow:auto;padding:calc(10px + env(safe-area-inset-top,0px)) 12px calc(24px + env(safe-area-inset-bottom,0px))}' +
    '.circov .ch{display:flex;align-items:center;gap:8px;margin-bottom:4px;position:sticky;top:0;background:var(--bg);padding:6px 0;z-index:1}' +
    '.circov .ch b{flex:1;font-size:16px;min-width:0}' +
    '.circov .sub{color:var(--mut);font-size:12.5px;margin:0 0 10px;line-height:1.6}' +
    '.circov button{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:10px;padding:7px 12px;font-size:13px;cursor:pointer}' +
    '.circov .chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}' +
    '.circov .chips button{border-radius:999px;padding:6px 14px}' +
    '.circov .chips button.on{background:var(--acc);color:#fff;border-color:var(--acc)}' +
    '.circov .card{background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px 14px;margin:0 0 9px;box-sizing:border-box}' +
    '.circov .card.old{opacity:.55}' +
    '.circov .top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px}' +
    '.circov .badge{font-size:11.5px;font-weight:600;padding:2px 9px;border-radius:999px;background:var(--acc-soft);color:var(--acc)}' +
    '.circov .badge.exam,.circov .badge.viva{background:rgba(236,72,153,.12);color:#db2777}' +
    '.circov .badge.admit{background:rgba(245,158,11,.14);color:#b45309}' +
    '.circov .badge.result{background:rgba(22,163,74,.12);color:var(--ok)}' +
    '.circov .badge.it{background:rgba(13,148,136,.13);color:#0f766e}' +
    '.circov .left{font-size:12.5px;font-weight:600;color:var(--ok)}' +
    '.circov .left.soon{color:#b45309}.circov .left.past{color:var(--mut)}' +
    '.circov h3{margin:0 0 3px;font-size:15px;line-height:1.45;overflow-wrap:anywhere}' +
    '.circov .org{color:var(--mut);font-size:13px;overflow-wrap:anywhere}' +
    '.circov .jobs{font-size:13px;line-height:1.55;margin-top:5px;overflow-wrap:anywhere}' +
    '.circov .when{font-size:13px;margin-top:5px}' +
    '.circov .src{color:var(--mut);font-size:11.5px;margin-top:7px}' +
    '.circov .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}' +
    '.circov a.go{display:inline-block;background:var(--acc);color:#fff;text-decoration:none;border-radius:10px;padding:7px 14px;font-size:13px}' +
    '.circov .empty{text-align:center;color:var(--mut);padding:34px 14px;font-size:14px;line-height:1.7}' +
    '.circov .note{font-size:12.5px;color:var(--mut);background:var(--acc-soft);border-radius:10px;padding:9px 11px;margin:0 0 10px;line-height:1.6}' +
    '.circov .foot{color:var(--mut);font-size:11.5px;line-height:1.7;margin:14px 2px 0}';
  document.head.appendChild(css);

  var ov = null;
  function close() { if (ov) { ov.remove(); ov = null; } document.documentElement.style.overflow = ''; }

  function cardHTML(it) {
    var n = daysLeft(it.date), past = n != null && n < 0;
    var leftCls = past ? 'past' : (n != null && n <= 3 ? 'soon' : '');
    var showOrg = it.org && it.title.toLowerCase().indexOf(it.org.toLowerCase()) !== 0;
    var h = '<article class="card' + (past ? ' old' : '') + '">' +
      '<div class="top"><span class="badge ' + it.type + '">' + esc(TYPES[it.type].label) + '</span>' +
      (it.it ? '<span class="badge it">IT সংশ্লিষ্ট</span>' : '') +
      '<span class="left ' + leftCls + '">' + esc(countdownText(it)) + '</span></div>' +
      '<h3>' + esc(it.title) + '</h3>' +
      (showOrg ? '<div class="org">' + esc(it.org) + '</div>' : '') +
      (it.jobs.length ? '<div class="jobs">' + esc(it.jobs.join(' · ')) + (it.vacancies ? ' — মোট ' + bn(it.vacancies) + ' পদ' : '') + '</div>'
                      : (it.vacancies ? '<div class="jobs">মোট ' + bn(it.vacancies) + ' পদ</div>' : '')) +
      '<div class="when">' + esc(TYPES[it.type].dateLabel) + ': <b>' + esc(fmtDate(it.date)) + '</b>' +
      (it.publishedAt ? ' <span class="org">(প্রকাশ: ' + esc(fmtDate(it.publishedAt)) + ')</span>' : '') + '</div>' +
      '<div class="acts"><a class="go" href="' + esc(it.link) + '" target="_blank" rel="noopener noreferrer">' +
      (it.type === 'circular' ? 'বিস্তারিত / আবেদন ↗' : 'official notice দেখুন ↗') + '</a></div>' +
      (it.source ? '<div class="src">সূত্র: ' + esc(it.source) + '</div>' : '') +
      '</article>';
    return h;
  }

  function render() {
    if (!ov) return;
    var upd = '';
    if (state.updatedAt) {
      var d = new Date(state.updatedAt);
      if (!isNaN(d)) upd = 'শেষ update: ' + bn(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ', ' +
        bn(((d.getHours() + 11) % 12) + 1) + ':' + bn(String(d.getMinutes()).padStart(2, '0')) + (d.getHours() >= 12 ? ' PM' : ' AM');
    }
    var h = '<div class="ch"><b>📢 সাম্প্রতিক সার্কুলার ও পরীক্ষা</b>' +
      '<button type="button" id="circRef" title="রিফ্রেশ">⟳</button>' +
      '<button type="button" id="circX" aria-label="বন্ধ করুন">✕</button></div>' +
      '<p class="sub">সরকারি চাকরির সার্কুলার, ব্যাংক পরীক্ষা, অ্যাডমিট কার্ড ও ফলাফল — প্রতিদিন auto-update হয়।' +
      (upd ? '<br>' + esc(upd) : '') + '</p>' +
      '<div class="chips">' +
      [['all', 'সব'], ['circular', 'সার্কুলার'], ['exam', 'পরীক্ষা']].map(function (c) {
        return '<button type="button" data-f="' + c[0] + '"' + (state.filter === c[0] ? ' class="on"' : '') + '>' + c[1] + '</button>';
      }).join('') + '</div>';
    if (state.err) h += '<div class="note">' + esc(state.err) + '</div>';
    if (state.items == null) {
      h += '<div class="empty">' + (state.loading ? 'লোড হচ্ছে…' : 'তথ্য আনা যায়নি।') + '</div>';
    } else {
      var list = sortItems(filterItems(state.items, state.filter));
      h += list.length ? list.map(cardHTML).join('')
        : '<div class="empty">এখন কোনো ' + (state.filter === 'exam' ? 'পরীক্ষার খবর' : 'সার্কুলার') + ' নেই।<br>নতুন কিছু এলে এখানেই auto দেখা যাবে।</div>';
    }
    if (state.credit) h += '<p class="foot">' + esc(state.credit) + '</p>';
    ov.innerHTML = h;
    ov.querySelector('#circX').onclick = close;
    ov.querySelector('#circRef').onclick = function () { load(true); };
    Array.prototype.forEach.call(ov.querySelectorAll('[data-f]'), function (b) {
      b.onclick = function () { state.filter = b.getAttribute('data-f'); render(); };
    });
  }

  async function load(force) {
    state.loading = true; render();
    try {
      var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
      var v = d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + (force ? String(d.getHours()) : '');
      var res = await fetch('circulars.json?v=' + v, { cache: force ? 'reload' : 'default' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      state.items = (Array.isArray(data.items) ? data.items : []).map(cleanItem).filter(Boolean);
      state.updatedAt = data.updatedAt || '';
      state.credit = data.credit || '';
      state.err = '';
    } catch (e) {
      if (state.items == null) state.err = 'সার্কুলার আনা যায়নি। ইন্টারনেট ঠিক আছে কিনা দেখে ⟳ চাপুন।';
    }
    state.loading = false;
    render();
  }

  function open() {
    close();
    ov = document.createElement('div');
    ov.className = 'circov'; ov.id = 'circRoot';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'সাম্প্রতিক সার্কুলার ও পরীক্ষা');
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    render();
    load(false);
  }

  window.Circulars = { open: open, close: close };
})();
