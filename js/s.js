(function () {
  'use strict';
  var CFG = {
  apiKey: "AIzaSyBARgdotD27hrFV20Iru79fq0YOoQPWN28",
  authDomain: "turing-83b2b.firebaseapp.com",
  projectId: "turing-83b2b",
  storageBucket: "turing-83b2b.firebasestorage.app",
  messagingSenderId: "618423845316",
  appId: "1:618423845316:web:b547fd0756500b35ef6491"
};
  var VER = '2026.12.26z228'; window.__ITQA_VER = VER;
  var gate = document.getElementById('authGate');
  var M = null, auth = null, fdb = null, booted = false, loading = false, loaded = false, wasIn = false;
  var flow = { email: '', sent: undefined };
  var resendLeft = 0, resendTimer = null, pollTimer = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function showGate(on) { if (!gate) return; gate.style.display = on ? 'flex' : 'none'; document.documentElement.classList.toggle('ag-lock', on); }
  function body(html) { var b = $('agBody'); if (b) b.innerHTML = html; }
  function splash(text, extra) { showGate(true); body('<div class="agsplash"><div class="agspin"></div><p>' + esc(text) + '</p>' + (extra || '') + '</div>'); }
  function msg(t, ok) { var m = $('agMsg'); if (!m) return; m.className = 'agmsg' + (t ? (ok ? ' ok' : ' bad') : ''); m.textContent = t || ''; }
  function setBusy(b, label) { var g = $('agGo'); if (!g) return; g.disabled = !!b; if (label) g.textContent = label; }
  function withTimeout(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]); }
  function yieldNow() { return new Promise(function (res) { if (window.requestIdleCallback) { var d = false; requestIdleCallback(function () { if (!d) { d = true; res(); } }, { timeout: 120 }); setTimeout(function () { if (!d) { d = true; res(); } }, 160); } else setTimeout(res, 0); }); }
  function authErr(e) {
    if (!navigator.onLine) return 'ইন্টারনেট সংযোগ নেই। সংযোগ চালু করে আবার চেষ্টা করুন।';
    switch (String((e && e.code) || '')) {
      case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found': case 'auth/invalid-login-credentials': return 'ইমেইল বা পাসওয়ার্ড ভুল।';
      case 'auth/email-already-in-use': return 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন।';
      case 'auth/weak-password': return 'পাসওয়ার্ড দুর্বল। কমপক্ষে ৮ অক্ষর দিন।';
      case 'auth/invalid-email': return 'সঠিক ইমেইল ঠিকানা দিন।';
      case 'auth/too-many-requests': return 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।';
      case 'auth/user-disabled': return 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।';
      case 'auth/network-request-failed': return 'ইন্টারনেট সংযোগ নেই।';
      default: return 'কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।';
    }
  }
  var EYE = '<button type="button" class="ageye" tabindex="-1" aria-label="পাসওয়ার্ড দেখান">👁</button>';
  function bindEyes() { var eyes = gate.querySelectorAll('.ageye'); for (var i = 0; i < eyes.length; i++) eyes[i].onclick = function () { var inp = this.parentNode.querySelector('input'); inp.type = inp.type === 'password' ? 'text' : 'password'; }; }
  function bindLinks(map) { Object.keys(map).forEach(function (id) { var e = $(id); if (e) e.onclick = map[id]; }); }
  function submitOf(fn) { var f = gate.querySelector('form'); if (f) f.onsubmit = function (ev) { ev.preventDefault(); fn(); }; }
  function viewLogin(note) {
    try { if (window.__tsp) window.__tsp.login(); } catch (e) {}
    showGate(true); clearInterval(resendTimer);
    body('<h2>🔐 লগইন</h2><p class="agsub">আপনার অ্যাকাউন্টে ঢুকুন</p>' +
      '<form novalidate><label>ইমেইল<input id="agEmail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@gmail.com" value="' + esc(flow.email) + '"></label>' +
      '<label>পাসওয়ার্ড<span class="agpw"><input id="agPw" type="password" autocomplete="current-password" placeholder="••••••••">' + EYE + '</span></label>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="submit">লগইন</button></form>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agToReg">নতুন অ্যাকাউন্ট খুলুন</button><button type="button" class="aglink" id="agToForgot">পাসওয়ার্ড ভুলে গেছেন?</button></div>');
    bindEyes(); bindLinks({ agToReg: function () { viewReg(); }, agToForgot: function () { viewForgot(); } }); submitOf(doLogin);
    if (note) msg(note, true);
  }
  async function doLogin() {
    var email = $('agEmail').value.trim().toLowerCase(), pw = $('agPw').value;
    if (!email || !pw) { msg('ইমেইল ও পাসওয়ার্ড দিন।'); return; }
    flow.email = email; msg(''); setBusy(true, 'অপেক্ষা করুন…');
    try { await withTimeout(M.auth.signInWithEmailAndPassword(auth, email, pw), 20000); }
    catch (e) { setBusy(false, 'লগইন'); msg(authErr(e)); }
  }
  function viewReg() {
    clearInterval(resendTimer);
    body('<h2>✉️ নতুন অ্যাকাউন্ট</h2><p class="agsub">ইমেইল ও পাসওয়ার্ড দিন। আপনার ইমেইলে একটি ভেরিফিকেশন লিংক যাবে</p>' +
      '<form novalidate><label>ইমেইল (Gmail)<input id="agEmail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@gmail.com" value="' + esc(flow.email) + '"></label>' +
      '<label>পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)<span class="agpw"><input id="agPw" type="password" autocomplete="new-password" placeholder="••••••••">' + EYE + '</span></label>' +
      '<label>পাসওয়ার্ড আবার<span class="agpw"><input id="agPw2" type="password" autocomplete="new-password" placeholder="••••••••">' + EYE + '</span></label>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="submit">অ্যাকাউন্ট তৈরি করুন</button></form>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agBack">← লগইনে ফিরে যান</button></div>');
    bindEyes(); bindLinks({ agBack: function () { viewLogin(); } }); submitOf(doRegister);
  }
  async function doRegister() {
    var email = $('agEmail').value.trim().toLowerCase(), p1 = $('agPw').value, p2 = $('agPw2').value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg('সঠিক ইমেইল ঠিকানা দিন।'); return; }
    if (p1.length < 8) { msg('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।'); return; }
    if (p1 !== p2) { msg('দুটি পাসওয়ার্ড মিলছে না।'); return; }
    flow.email = email; msg(''); setBusy(true, 'অপেক্ষা করুন…');
    try {
      var cred = await withTimeout(M.auth.createUserWithEmailAndPassword(auth, email, p1), 20000);
      try { await M.auth.sendEmailVerification(cred.user); flow.sent = true; } catch (e) { flow.sent = false; }
    } catch (e) { setBusy(false, 'অ্যাকাউন্ট তৈরি করুন'); msg(authErr(e)); }
  }
  function stopPoll() { clearInterval(pollTimer); pollTimer = null; }
  async function checkVerified(u, manual) {
    try {
      await u.reload();
      if (u.emailVerified) { stopPoll(); clearInterval(resendTimer); try { await u.getIdToken(true); } catch (e) {} onUser(auth.currentUser || u); return true; }
      if (manual) msg('এখনো যাচাই হয়নি। ইমেইলের লিংকে ক্লিক করে আবার চাপুন।');
    } catch (e) { if (manual) msg(authErr(e)); }
    return false;
  }
  function viewVerify(u) {
    try { if (window.__tsp) window.__tsp.login(); } catch (e) {}
    showGate(true);
    body('<h2>📩 ইমেইল যাচাই করুন</h2><p class="agsub"><b>' + esc(u.email || flow.email) + '</b> ঠিকানায় একটি ভেরিফিকেশন লিংক পাঠানো হয়েছে। লিংকে ক্লিক করুন (স্প্যাম ফোল্ডারও দেখুন), তারপর নিচের বাটন চাপুন।</p>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="button">আমি যাচাই করেছি</button>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agResend">লিংক আবার পাঠান</button><button type="button" class="aglink" id="agOut">অন্য ইমেইল / লগআউট</button></div>');
    $('agGo').onclick = async function () { setBusy(true); await checkVerified(u, true); setBusy(false); };
    bindLinks({
      agResend: async function () { if (resendLeft > 0) return; try { await M.auth.sendEmailVerification(u); msg('নতুন লিংক পাঠানো হয়েছে।', true); startResendTimer(); } catch (e) { msg(authErr(e)); } },
      agOut: function () { stopPoll(); M.auth.signOut(auth); }
    });
    startResendTimer();
    if (flow.sent === false) msg('লিংক পাঠানো যায়নি। "লিংক আবার পাঠান" চাপুন।');
    else if (flow.sent) msg('লিংক পাঠানো হয়েছে।', true);
    flow.sent = undefined;
    stopPoll(); pollTimer = setInterval(function () { checkVerified(u, false); }, 4000);
  }
  function startResendTimer() {
    clearInterval(resendTimer); resendLeft = 60;
    function tick() { var b = $('agResend'); if (!b) { clearInterval(resendTimer); return; } if (resendLeft > 0) { b.textContent = 'লিংক আবার পাঠান (' + resendLeft + ')'; resendLeft--; } else { b.textContent = 'লিংক আবার পাঠান'; clearInterval(resendTimer); } }
    tick(); resendTimer = setInterval(tick, 1000);
  }
  function viewForgot() {
    body('<h2>🔑 পাসওয়ার্ড রিসেট</h2><p class="agsub">ইমেইল দিন, পাসওয়ার্ড বদলানোর লিংক পাঠানো হবে</p>' +
      '<form novalidate><label>ইমেইল<input id="agEmail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="you@gmail.com" value="' + esc(flow.email) + '"></label>' +
      '<div id="agMsg" class="agmsg"></div><button id="agGo" class="agbtn" type="submit">লিংক পাঠান</button></form>' +
      '<div class="aglinks"><button type="button" class="aglink" id="agBack">← লগইনে ফিরে যান</button></div>');
    bindLinks({ agBack: function () { viewLogin(); } }); submitOf(doForgot);
  }
  async function doForgot() {
    var email = $('agEmail').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg('সঠিক ইমেইল ঠিকানা দিন।'); return; }
    flow.email = email; msg(''); setBusy(true, 'পাঠানো হচ্ছে…');
    try { await withTimeout(M.auth.sendPasswordResetEmail(auth, email), 20000); viewLogin('পাসওয়ার্ড রিসেটের লিংক ইমেইলে পাঠানো হয়েছে (অ্যাকাউন্ট থাকলে)। লিংক থেকে নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'); }
    catch (e) { setBusy(false, 'লিংক পাঠান'); msg(authErr(e)); }
  }
  function b64buf(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function cachedKey() { try { return localStorage.getItem('turingPayloadKeyCache') || ''; } catch (e) { return ''; } }
  function storeKey(k) {
    try {
      if (localStorage.getItem('turingAdminDataLoadOffAdmin') === '1' || localStorage.getItem('turingAdminDataLoadOff') === '1') localStorage.setItem('turingPayloadKeyCache', k);
    } catch (e) {}
  }
  async function fetchKey() {
    var guard = window.QuotaOptionsGuard;
    if (guard && guard.blocking() && cachedKey()) return cachedKey();
    /* z261/z216: Data OFF কিন্তু cached key নেই (logout-এ মুছেছে) —
       শুধু payload key-র ১টা read-এর জন্য guard সাময়িক ছাড় দেবে,
       যাতে options খোলে; বাকি সব fetch বন্ধই থাকে। */
    if (guard && guard.blocking() && guard.allowKeyFetch) guard.allowKeyFetch(15000);
    try {
      /* z271 gate-mandatory: payload key আগে server gate দিয়ে আনা হয়,
         যাতে Firestore rules-এ content direct read বন্ধ হলেও site খোলে।
         Gate ব্যর্থ হলে (rules publish-এর আগে) পুরনো direct পথ fallback।
         Quota: gate-এ ১ read (cache warm হলে ০), direct-এও ১ read — বাড়ে না। */
      try {
        var cu = auth && auth.currentUser;
        if (cu && cu.getIdToken) {
          var idt = await withTimeout(cu.getIdToken(), 8000);
          var gr = await withTimeout(fetch('https://csesahapstu-lang-testsitedata-test-omega.vercel.app/api/chunk', {
            method: 'POST', headers: { 'Content-Type': 'text/plain' },
            body: JSON.stringify({ path: 'content/code-key_json', idToken: idt })
          }), 15000);
          if (gr && gr.ok) {
            var gj = await gr.json();
            var gk = gj && gj.data && gj.data.extra && gj.data.extra.key;
            if (gk) { storeKey(gk); return gk; }
          }
        }
      } catch (ge) { /* gate ব্যর্থ: নিচের direct fallback */ }
      var snap = await withTimeout(M.fs.getDoc(M.fs.doc(fdb, 'content', 'code-key_json')), 10000);
      var d = snap.exists() ? snap.data() : null;
      var k = d && d.extra && d.extra.key;
      if (!k) throw new Error('missing');
      storeKey(k);
      return k;
    } catch (e) {
      var msg = String((e && (e.code || e.message)) || e || '');
      if (cachedKey() && ((guard && guard.blocking()) || /resource-exhausted|quota|429|permission|unavailable|timeout/i.test(msg))) {
        if (guard) guard.markQuotaDead(Date.now() + 1800000);
        return cachedKey();
      }
      throw e;
    }
  }
  async function fetchBlob() {
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 20000) : null;
    try {
      var r = await withTimeout(fetch('js/p.dat?v=' + VER, { signal: ctl ? ctl.signal : undefined }), 25000);
      if (!r.ok) throw new Error('http ' + r.status);
      return await withTimeout(r.text(), 10000);
    } finally { if (timer) clearTimeout(timer); }
  }
  async function openPayload(keyB64, blobText) {
    var raw = b64buf(blobText.trim());
    var ck = await withTimeout(crypto.subtle.importKey('raw', b64buf(keyB64), { name: 'AES-GCM' }, false, ['decrypt']), 5000);
    var gz = await withTimeout(crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, ck, raw.slice(12)), 10000);
    var stream = new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'));
    var text = await withTimeout(new Response(stream).text(), 10000);
    return JSON.parse(text);
  }
  async function applyPayload(p) {
    if (p.head) { var h = document.createElement('div'); h.innerHTML = p.head; while (h.firstChild) document.head.appendChild(h.firstChild); }
    var st = document.createElement('style'); st.textContent = p.css; document.head.appendChild(st);
    await yieldNow();
    var wrap = document.createElement('div'); wrap.innerHTML = p.body;
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    await yieldNow();
    for (var i = 0; i < p.scripts.length; i++) {
      var s = document.createElement('script'); s.textContent = p.scripts[i]; document.body.appendChild(s); s.remove();
      await yieldNow();
    }
  }
  async function loadInside(u) {
    if (loaded || loading) return;
    loading = true;
    splash('লোড হচ্ছে…');
    try {
      var res = await Promise.all([fetchKey(), fetchBlob()]);
      window.__ck = res[0];
      var p = await openPayload(res[0], res[1]);
      await applyPayload(p);
      try{var mr=document.createElement('script');mr.src='js/module-registry.js?v='+VER;document.body.appendChild(mr);}catch(e){}
      try{var ev=document.createElement('script');ev.src='js/event-mark.js?v='+VER;document.body.appendChild(ev);}catch(e){}
      try{var rs=document.createElement('script');rs.src='js/roadmap.js?v='+VER;document.body.appendChild(rs);}catch(e){}
      try{var vs=document.createElement('script');vs.src='js/voice-search.js?v='+VER;document.body.appendChild(vs);}catch(e){}
      try{var gs=document.createElement('script');gs.src='js/game-section.js?v='+VER;document.body.appendChild(gs);}catch(e){}
      try{var ag=document.createElement('script');ag.src='js/admin-game-control.js?v='+VER;document.body.appendChild(ag);}catch(e){}
      loaded = true; loading = false;
    } catch (e) {
      loading = false; window.__ck = null;
      try { if (window.__tsp) window.__tsp.fail(); } catch (x) {}
      var dataOff = false;
      try { dataOff = localStorage.getItem('turingAdminDataLoadOff') === '1'; } catch (x) {}
      if (dataOff) {
        try { localStorage.removeItem('turingPayloadKeyCache'); } catch (x) {}
        splash('Data OFF আছে, কিন্তু option খুলতে payload key পাওয়া যায়নি। Data ON করে একবার ঢুকলেই key cache হয়ে যাবে, তারপর Data OFF-এও option খুলবে।',
          '<div class="agrow"><button class="agbtn" id="agDataOn" type="button">Data ON করে আবার চেষ্টা</button><button class="agbtn ghost" id="agRetry" type="button">আবার চেষ্টা</button><button class="agbtn ghost" id="agOut" type="button">লগআউট</button></div>');
        bindLinks({
          agDataOn: function () { try { localStorage.removeItem('turingAdminDataLoadOff'); } catch (x) {} location.reload(); },
          agRetry: function () { loadInside(u); },
          agOut: function () { M.auth.signOut(auth).then(function () { location.reload(); }); }
        });
      } else {
        splash('লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।',
          '<div class="agrow"><button class="agbtn" id="agRetry" type="button">আবার চেষ্টা</button><button class="agbtn ghost" id="agOut" type="button">লগআউট</button></div>');
        bindLinks({
          agRetry: function () { loadInside(u); },
          agOut: function () { M.auth.signOut(auth).then(function () { location.reload(); }); }
        });
      }
    }
  }
  function onUser(u) {
    if (!u.emailVerified) { viewVerify(u); return; }
    stopPoll(); clearInterval(resendTimer); wasIn = true;
    loadInside(u);
  }
  function onNoUser() {
    stopPoll();
    if (wasIn || loaded) { window.__ck = null; location.reload(); return; }
    viewLogin();
  }
  async function boot() {
    if (booted) return;
    var V = '10.14.1', B = 'https://www.gstatic.com/firebasejs/' + V + '/';
    try {
      var r = await withTimeout(Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]), 15000);
      M = { app: r[0], auth: r[1], fs: r[2] };
    } catch (e) {
      try { if (window.__tsp) window.__tsp.fail(); } catch (x) {}
      showGate(true);
      body('<div class="agsplash"><p>📴 লগইনের জন্য ইন্টারনেট সংযোগ দরকার।</p><div class="agrow"><button class="agbtn" id="agReload" type="button">আবার চেষ্টা</button></div></div>');
      bindLinks({ agReload: function () { location.reload(); } });
      return;
    }
    booted = true;
    var app; try { app = M.app.getApp(); } catch (e) { app = M.app.initializeApp(CFG); }
    auth = M.auth.getAuth(app); fdb = M.fs.getFirestore(app);
    M.auth.onAuthStateChanged(auth, function (u) { if (u) onUser(u); else onNoUser(); });
  }
  boot();
})();
