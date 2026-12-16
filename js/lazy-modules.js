/* 🔒 Feature code login-এর পেছনে (SUBRATA, 2026-12-16)
   সব feature module একটা encrypted bundle (js/bundle.dat) আকারে থাকে —
   login ছাড়া সরাসরি fetch করলে শুধু ciphertext পাওয়া যায়, code পড়া
   যায় না। Decrypt-এর key Firestore-এর content/code-key_json doc-এ,
   যেটা শুধু verified login করা user পড়তে পারে (rules: signedIn)।
   Login হলেই key (১টা read, পরে device cache) + bundle (HTTP cache)
   এনে decrypt করে module গুলো চালু হয়। ব্যর্থ হলে প্রশ্ন পড়া আটকায়
   না, পরের click-এ আবার চেষ্টা হয়। */
(function(){
'use strict';
var loading=false,done=false,waiters=[],started=false;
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
 return fs.getDoc(fs.doc(c.fdb,'content','code-key_json')).then(function(snap){
  var d=snap.exists()?snap.data():null;
  var key=d&&d.extra&&d.extra.key;
  if(!key)throw new Error('code key missing');
  try{localStorage.setItem('turing_ck',key)}catch(e){}
  return key;
 });
}
function loadBundle(){
 return Promise.all([
  fetchKey(),
  fetch('js/bundle.dat?v=2026.12.16bw').then(function(r){if(!r.ok)throw new Error('bundle '+r.status);return r.text()})
 ]).then(function(res){
  var raw=b64buf(res[1].trim()),iv=raw.slice(0,12),ct=raw.slice(12);
  return crypto.subtle.importKey('raw',b64buf(res[0]),{name:'AES-GCM'},false,['decrypt'])
   .then(function(key){return crypto.subtle.decrypt({name:'AES-GCM',iv:iv},key,ct)});
 }).then(function(gz){
  var stream=new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
 }).then(function(code){
  var s=document.createElement('script');
  s.textContent=code;
  document.body.appendChild(s);
 });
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
 loading=true;
 loadBundle().then(finish).catch(function(e){
  loading=false;started=false;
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
document.addEventListener('click',function(e){
 var anyGo=e.target.closest?e.target.closest('[data-go]'):null;
 if(anyGo)navSeq++;
 if(done||!authed())return;
 var t=e.target.closest?e.target.closest('[data-go]'):null;
 if(!t)return;
 e.preventDefault();e.stopPropagation();
 var old=t.textContent;t.style.opacity='.55';
 var mySeq=navSeq;loadAll(function(){t.style.opacity='';if(mySeq===navSeq&&done)t.click()});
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
