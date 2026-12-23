/* z197: diagnostic — elapsed seconds + exact fetch error name shown;
   server stage error (non-200 body) displayed verbatim and re-asserted
   so payload generic text cannot overwrite it.
   z196: PIN URL force omega, 45s timeout single attempt no retry, watchdog 75s.
   z194: একবার auto-retry (phone->omega connection মাঝে মাঝে ঝুলে যায়),
   status একটাই (duplicate error বন্ধ)। z193: delete mail PIN — phone 'Failed to fetch' fix.
   Root cause: payload called omega with Authorization header /
   application/json -> CORS preflight dies on his phone/network
   (same as z166/z167 other APIs). Rewrite to simple text/plain
   request, token in body (server accepts body.idToken since z167),
   30s manual AbortController timeout (z192 15s aborted on his phone ->
   raw 'signal is aborted without reason' shown by payload). Thrown
   error is friendly Bengali so payload never displays raw abort text.
   Also layout: label full-width above PIN input, button own row. */
(function () {
  'use strict';
  var TIMEOUT = 45000;
  var PIN_URL = 'https://csesahapstu-lang-testsitedata-test-omega.vercel.app/api/delete-pin';

  /* ---------- fetch rewrite ---------- */
  var origFetch = window.fetch;
  if (origFetch && !window.__pinFixFetch) {
    window.__pinFixFetch = true;
    window.fetch = function (input, init) {
      var url = '';
      try { url = typeof input === 'string' ? input : (input && input.url) || ''; } catch (e) {}
      if (url.indexOf('/api/delete-pin') === -1) return origFetch.apply(this, arguments);
      init = init || {};
      var headers = {};
      try {
        var h = init.headers;
        if (h) {
          if (typeof h.forEach === 'function') h.forEach(function (v, k) { headers[k.toLowerCase()] = v; });
          else if (Array.isArray(h)) h.forEach(function (p) { headers[String(p[0]).toLowerCase()] = p[1]; });
          else Object.keys(h).forEach(function (k) { headers[k.toLowerCase()] = h[k]; });
        }
      } catch (e) {}
      var body = {};
      try { body = JSON.parse(init.body || '{}') || {}; } catch (e) { body = {}; }
      var auth = headers['authorization'] || '';
      if (auth && !body.idToken) body.idToken = auth.replace(/^Bearer\s+/i, '');
      var t0 = Date.now();
      function elapsed() { return Math.round((Date.now() - t0) / 1000); }
      var tick = setInterval(function () {
        setStatus('⏳ PIN পাঠানো হচ্ছে… ' + elapsed() + ' সেকেন্ড', '');
      }, 1000);
      setStatus('⏳ PIN পাঠানো হচ্ছে… 0 সেকেন্ড', '');
      function attempt() {
        var ctl = ('AbortController' in window) ? new AbortController() : null;
        var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, TIMEOUT) : null;
        var opts = {
          method: init.method || 'POST',
          headers: { 'Content-Type': 'text/plain' },
          body: JSON.stringify(body)
        };
        if (ctl) opts.signal = ctl.signal;
        return origFetch.call(window, PIN_URL, opts).then(function (r) {
          if (timer) clearTimeout(timer);
          return r;
        }, function (err) {
          if (timer) clearTimeout(timer);
          throw err;
        });
      }
      /* z196: single attempt, no retry — retry-তে দ্বিতীয় attempt-ও
         ঝুলে মোট সময় client abort পেরিয়ে যেত */
      return attempt().then(function (r) {
        clearInterval(tick);
        var sec = elapsed();
        /* z197: server error body verbatim (stage name সহ) — payload
           generic লেখা দিয়ে মুছে ফেলতে পারে, তাই re-assert */
        r.clone().text().then(function (txt) {
          var j = null;
          try { j = JSON.parse(txt); } catch (e) {}
          var msg, color;
          if (j && j.sent) { msg = '✅ PIN মেইলে পাঠানো হয়েছে (' + sec + ' সেকেন্ড) — ১০ মিনিটের মধ্যে বসান।'; color = '#4ade80'; }
          else if (j && j.error && r.status === 429) { msg = '✅ PIN হয়তো আগের চেষ্টাতেই পাঠানো হয়েছে — mail দেখুন। (' + sec + ' সেকেন্ড, server: ' + j.error + ')'; color = '#4ade80'; }
          else if (j && j.error) { msg = '❌ server (' + r.status + ', ' + sec + ' সেকেন্ড): ' + j.error; color = '#f87171'; }
          else { msg = '❌ server সাড়া দিয়েছে কিন্তু error লেখা নেই (HTTP ' + r.status + ', ' + sec + ' সেকেন্ড): ' + String(txt || '').slice(0, 200); color = '#f87171'; }
          setStatus(msg, color);
          setTimeout(function () { setStatus(msg, color); }, 400);
          setTimeout(function () { setStatus(msg, color); }, 1500);
        }).catch(function (e) {
          setStatus('❌ server response পড়া যায়নি (' + sec + ' সেকেন্ড, ' + (e && e.name) + ')', '#f87171');
        });
        return r;
      }, function (err) {
        clearInterval(tick);
        var sec = elapsed();
        var ename = (err && err.name) || 'Error';
        var emsg = (err && err.message) || String(err);
        var msg = 'PIN পাঠানো যায়নি — ' + sec + ' সেকেন্ডে fetch ব্যর্থ (' + ename + ': ' + emsg + ')। আবার “মেইলে PIN পাঠান” চাপুন।';
        setStatus('❌ ' + msg, '#f87171');
        setTimeout(function () { setStatus('❌ ' + msg, '#f87171'); }, 400);
        setTimeout(function () { setStatus('❌ ' + msg, '#f87171'); }, 1500);
        throw new Error(msg);
      });
    };
  }

  /* ---------- status + layout ---------- */
  function pinButton() {
    var bs = document.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++)
      if ((bs[i].textContent || '').indexOf('মেইলে PIN পাঠান') !== -1) return bs[i];
    return null;
  }
  function pinBox(btn) {
    var el = btn;
    for (var i = 0; i < 6 && el; i++) {
      el = el.parentElement;
      if (el && el.querySelector('input')) return el;
    }
    return btn.parentElement;
  }
  function setStatus(msg, color) {
    var btn = pinButton(); if (!btn) return;
    var box = pinBox(btn); if (!box) return;
    var st = box.querySelector('[data-pin-status]');
    if (!st) {
      var els = box.querySelectorAll('div,p,span');
      for (var i = 0; i < els.length; i++)
        if (/PIN পাঠানো হচ্ছে|Failed to fetch|PIN পাঠানো যায়নি|PIN মেইলে|PIN হয়তো/.test(els[i].textContent || '') &&
            els[i].children.length === 0) { st = els[i]; break; }
    }
    if (!st) {
      st = document.createElement('div');
      box.appendChild(st);
    }
    st.setAttribute('data-pin-status', '1');
    /* একই লেখার অন্য status থাকলে মুছে দাও — error দুবার নয় */
    var all = box.querySelectorAll('div,p,span');
    for (var k = 0; k < all.length; k++)
      if (all[k] !== st && all[k].children.length === 0 &&
          /PIN পাঠানো যায়নি|Failed to fetch|signal is aborted|network ধীর|^❌|^✅ PIN|^⏳ PIN/.test((all[k].textContent || '').trim()))
        all[k].remove();
    st.textContent = msg;
    st.style.color = color || '';
    st.style.marginTop = '8px';
    btn.disabled = false;
  }

  var stuckSince = 0;
  function fixLayout() {
    var btn = pinButton(); if (!btn) { stuckSince = 0; return; }
    var box = pinBox(btn); if (!box) return;
    if (!box.getAttribute('data-pin-fixed')) {
      box.setAttribute('data-pin-fixed', '1');
      box.style.display = 'flex';
      box.style.flexDirection = 'column';
      box.style.alignItems = 'stretch';
      box.style.gap = '10px';
      /* wrap the loose 'Mail PIN (...)' text node into its own full-width label row */
      var walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (/Mail PIN/.test(node.nodeValue || '')) {
          var lab = document.createElement('div');
          lab.textContent = node.nodeValue.trim();
          lab.style.width = '100%';
          lab.style.fontWeight = '600';
          node.parentNode.replaceChild(lab, node);
          /* label directly above the PIN input */
          var input = box.querySelector('input');
          if (input && input.parentNode === box) box.insertBefore(lab, input);
          break;
        }
      }
      btn.style.alignSelf = 'flex-start';
      var inp = box.querySelector('input');
      if (inp) { inp.style.width = '100%'; inp.style.boxSizing = 'border-box'; }
    }
    /* watchdog: sending text stuck >30s -> error, never frozen */
    var txt = box.textContent || '';
    if (txt.indexOf('PIN পাঠানো হচ্ছে') !== -1) {
      if (!stuckSince) stuckSince = Date.now();
      else if (Date.now() - stuckSince > 75000) {
        stuckSince = 0;
        setStatus('❌ PIN পাঠানো যায়নি — সময় শেষ। আবার “মেইলে PIN পাঠান” চাপুন।', '#f87171');
      }
    } else stuckSince = 0;
  }
  try {
    new MutationObserver(function () { fixLayout(); })
      .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  } catch (e) {}
  setInterval(fixLayout, 1000);
  fixLayout();
})();
