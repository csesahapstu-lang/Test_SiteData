/* ⚡ Smoothness + 🔒 feature গোপনীয়তা (SUBRATA, 2026-12-16)
   Feature module-এর code আর নাম login-এর আগে load হয় না: index-এ শুধু
   encoded ঠিকানা/নাম থাকে, login সফল হলেই decode হয়ে module গুলো idle
   সময়ে একে একে load হয়। Login পর্দা তাই হালকা ও দ্রুত থাকে, আর
   login-এর পর সব feature আগের মতোই চলে। Module icon-এ চাপ দিলে
   load শেষ করে তারপর খোলে। */
(function(){
'use strict';
var pending=[],loading=false,done=false,waiters=[],started=false;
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
function collect(){
 document.querySelectorAll('script[data-lazy-src]').forEach(function(s){
  pending.push(dec(s.getAttribute('data-lazy-src')));s.remove()});
}
function loadNext(){
 if(!pending.length){done=true;loading=false;
  /* দেরিতে load হওয়া module গুলো যেন login সংকেতটা পায় */
  try{window.dispatchEvent(new Event('itqa-auth'))}catch(e){}
  waiters.splice(0).forEach(function(cb){try{cb()}catch(e){}});return}
 var src=pending.shift(),s=document.createElement('script');
 s.src=src;s.defer=true;
 s.onload=s.onerror=loadNext;
 document.body.appendChild(s);
}
function loadAll(cb){
 if(done){if(cb)cb();return}
 if(cb)waiters.push(cb);
 if(loading||!authed())return;
 loading=true;loadNext();
}
window.__lazyLoadAll=loadAll;
window.__lazyDone=function(){return done};
/* Module icon-এ চাপ: lazy বাকি থাকলে আগে load, তারপর আসল click */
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
 var mySeq=navSeq;loadAll(function(){t.style.opacity='';if(mySeq===navSeq)t.click()});
},true);
/* CSS containment: লম্বা তালিকার card off-screen থাকলে render খরচ কম */
try{
 var st=document.createElement('style');
 st.textContent='.qcard,.card,[class*="card"]{content-visibility:auto;contain-intrinsic-size:auto 120px}'+
 'img{content-visibility:auto}'+
 '@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}';
 document.head.appendChild(st);
}catch(e){}
collect();
function begin(){
 if(started||!authed())return;started=true;fillNames();
 if(window.requestIdleCallback)requestIdleCallback(function(){loadAll()},{timeout:3500});
 else setTimeout(loadAll,1200);
}
window.addEventListener('itqa-auth',begin);
/* আগে থেকে login থাকলে auth সংকেত এই script-এর আগেই এসে থাকতে পারে */
var tries=0,poll=setInterval(function(){
 if(authed()){clearInterval(poll);begin()}
 else if(++tries>40)clearInterval(poll);
},500);
begin();
})();
