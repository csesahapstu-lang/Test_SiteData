/* 🔒 Feature code login-এর পেছনে (SUBRATA, 2026-12-16) — freeze fix ca: সব ধাপে timeout, module আলাদা yield-সহ, core navigation কখনো আটকায় না।
   সব feature module একটা encrypted bundle (js/bundle.dat) আকারে থাকে —
   login ছাড়া সরাসরি fetch করলে শুধু ciphertext পাওয়া যায়, code পড়া
   যায় না। Decrypt-এর key Firestore-এর content/code-key_json doc-এ,
   যেটা শুধু verified login করা user পড়তে পারে (rules: signedIn)।
   Login হলেই key (১টা read, পরে device cache) + bundle (HTTP cache)
   এনে decrypt করে module গুলো চালু হয়। ব্যর্থ হলে প্রশ্ন পড়া আটকায়
   না, পরের click-এ আবার চেষ্টা হয়। */
(function(){
'use strict';
var loading=false,done=false,waiters=[],started=false,failedUntil=0;
function withTimeout(p,ms,label){return Promise.race([p,new Promise(function(_,rej){setTimeout(function(){rej(new Error(label||'timeout'))},ms)})])}
function yieldNow(){return new Promise(function(res){if(window.requestIdleCallback){var d=false;requestIdleCallback(function(){if(!d){d=true;res()}},{timeout:120});setTimeout(function(){if(!d){d=true;res()}},160)}else setTimeout(res,0)})}
function dec(s){try{return decodeURIComponent(escape(atob(s)))}catch(e){return s}}
function authed(){
 if(window.__turingAuthed)return true;
 var c=window.ITQA_CLOUD;return !!(c&&c.uid);
}
function fillNames(){
 document.querySelectorAll('[data-x]').forEach(function(el){el.textContent=dec(el.getAttribute('data-x'));el.removeAttribute('data-x')});
 document.querySelectorAll('[data-xt]').forEach(function(el){el.setAttribute('title',dec(el.getAttribute('data-xt')));el.removeAttribute('data-xt')});
 document.querySelectorAll('[data-xa]').forEach(function(el){el.setAttribute('aria-label',dec(el.getAttribute('data-xa')));el.removeAttribute('data-xa')});
}
function b64buf(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function fetchKey(){
 try{var k=localStorage.getItem('turing_ck');if(k)return Promise.resolve(k)}catch(e){}
 var c=window.ITQA_CLOUD;
 if(!c||!c.M||!c.M.fs||!c.fdb)return Promise.reject(new Error('cloud not ready'));
 var fs=c.M.fs;
 return withTimeout(fs.getDoc(fs.doc(c.fdb,'content','code-key_json')),8000,'key timeout').then(function(snap){
  var d=snap.exists()?snap.data():null;
  var key=d&&d.extra&&d.extra.key;
  if(!key)throw new Error('code key missing');
  try{localStorage.setItem('turing_ck',key)}catch(e){}
  return key;
 });
}
function fetchBundle(){
 var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
 var timer=ctl?setTimeout(function(){try{ctl.abort()}catch(e){}},12000):null;
 return withTimeout(fetch('js/bundle.dat?v=2026.12.16cl',{signal:ctl?ctl.signal:undefined})
  .then(function(r){if(!r.ok)throw new Error('bundle '+r.status);return r.text()}),14000,'bundle timeout')
  .then(function(t){if(timer)clearTimeout(timer);return t},function(e){if(timer)clearTimeout(timer);throw e});
}
function runChunks(code){
 /* 37 module আলাদা script হিসেবে, মাঝে yield — ফোনের main thread
    একটানা block হবে না (আগে একটাই 878k script চলত, site freeze লাগত) */
 var chunks=String(code).split('/*__TURING_MODULE_BREAK__*/'),i=0;
 function step(){
  if(i>=chunks.length)return Promise.resolve();
  var src=chunks[i++].trim();
  if(src){try{var s=document.createElement('script');s.textContent=src;document.body.appendChild(s);s.remove()}catch(e){}}
  return yieldNow().then(step);
 }
 return step();
}
function loadBundle(){
 return Promise.all([fetchKey(),fetchBundle()]).then(function(res){
  var raw=b64buf(res[1].trim()),iv=raw.slice(0,12),ct=raw.slice(12);
  return withTimeout(crypto.subtle.importKey('raw',b64buf(res[0]),{name:'AES-GCM'},false,['decrypt']),5000,'import timeout')
   .then(function(key){return withTimeout(crypto.subtle.decrypt({name:'AES-GCM',iv:iv},key,ct),8000,'decrypt timeout')});
 }).then(function(gz){
  var stream=new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'));
  return withTimeout(new Response(stream).text(),8000,'gunzip timeout');
 }).then(runChunks);
}
function finish(){
 done=true;loading=false;
 try{window.dispatchEvent(new Event('itqa-auth'))}catch(e){}
 waiters.splice(0).forEach(function(cb){try{cb()}catch(e){}});
}
function loadAll(cb){
 if(done){if(cb)cb();return}
 if(cb)waiters.push(cb);
 if(loading||!authed())return;
 if(Date.now()<failedUntil){waiters.splice(0).forEach(function(cb2){try{cb2()}catch(_){}});return}
 loading=true;
 loadBundle().then(finish).catch(function(e){
  loading=false;started=false;failedUntil=Date.now()+20000;
  try{console.warn('feature bundle load failed, will retry',e&&e.message)}catch(_){}
  /* key ভুল/পুরনো হলে cache মুছে পরের চেষ্টায় নতুন key আনবে */
  try{localStorage.removeItem('turing_ck')}catch(_){}
  waiters.splice(0).forEach(function(cb2){try{cb2()}catch(_){}});
 });
}
window.__lazyLoadAll=loadAll;
window.__lazyDone=function(){return done};
var MODULE_GO={flashcards:1,visual:1,logic:1,skim:1,cloze:1,compare:1,syllabus:1,
 explorer:1,blog:1,circulars:1,plan:1,help:1,self:1,wrong:1,reminisce:1,daily:1,
 settings:1,account:1,search:1};
var navSeq=0;
function coreGo(key){
 try{
  var body=document.body;
  function click(id){var e=document.getElementById(id);if(e)e.click()}
  function panel(name){
   body.classList.add('menu');body.classList.remove('side-off');
   var header=document.querySelector('header');
   if(header)header.querySelectorAll('.sp').forEach(function(p){
    var on=p.getAttribute('data-sp')===name;
    p.classList.toggle('on',on);
    if(on)p.removeAttribute('hidden');else p.setAttribute('hidden','');
   });
  }
  if(key==='home'){body.classList.remove('menu');window.scrollTo({top:0,behavior:'smooth'});return}
  if(key.indexOf('written')===0){body.classList.remove('menu');click('swBook');return}
  if(key.indexOf('mcq')===0){body.classList.remove('menu');click('swMcq');return}
  if(key==='search'||key==='filters'||key==='progress'){panel('search');return}
  if(key==='settings'){panel('settings');return}
  if(key==='account'){panel('account');return}
 }catch(e){}
}
var CORE_GO={home:1,written:1,'written-py':1,'written-cm':1,mcq:1,'mcq-py':1,'mcq-cm':1,'mcq-website':1,search:1,filters:1,progress:1,settings:1,account:1};
document.addEventListener('click',function(e){
 var anyGo=e.target.closest?e.target.closest('[data-go]'):null;
 if(anyGo)navSeq++;
 if(done||!authed())return;
 var t=anyGo;
 if(!t)return;
 var key=t.getAttribute('data-go');
 /* core navigation bundle-এর অপেক্ষা করবে না — সরাসরি core handler-এ যাক,
    পাশাপাশি bundle load শুরু হোক। আগে সব click আটকে থাকত = freeze। */
 if(CORE_GO[key]){e.preventDefault();e.stopPropagation();coreGo(key);loadAll();return}
 e.preventDefault();e.stopPropagation();
 t.style.opacity='.55';
 var mySeq=navSeq,released=false;
 function release(){
  if(released)return;released=true;t.style.opacity='';
  if(mySeq!==navSeq)return;
  if(done){t.click();return}
  try{var toast=document.createElement('div');toast.textContent='একটু ধীর হচ্ছে — আবার চাপ দাও';
   toast.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,25,.92);color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:2147483000';
   document.body.appendChild(toast);setTimeout(function(){toast.remove()},2600)}catch(_){}
 }
 loadAll(release);
 setTimeout(release,12000);
},true);
try{
 var st=document.createElement('style');
 st.textContent='.qcard,.card,[class*="card"]{content-visibility:auto;contain-intrinsic-size:auto 120px}'+
 'img{content-visibility:auto}'+
 '@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}';
 document.head.appendChild(st);
}catch(e){}
function begin(){
 if(started||!authed())return;started=true;fillNames();
 if(window.requestIdleCallback)requestIdleCallback(function(){loadAll()},{timeout:3500});
 else setTimeout(loadAll,1200);
}
window.addEventListener('itqa-auth',begin);
var tries=0,poll=setInterval(function(){
 if(authed()){clearInterval(poll);begin()}
 else if(++tries>40)clearInterval(poll);
},500);
begin();
})();
