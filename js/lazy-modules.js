/* ⚡ Smoothness: heavy module JS lazy-load (SUBRATA, 2026-12-16)
   Core (login/প্রশ্ন/sidebar/viva) সঙ্গে সঙ্গে, বাকি module প্রথম paint-এর পর
   idle সময়ে একে একে load হয় — প্রথম খোলা fast, module খুলতে গেলে তখনই
   load করে তারপর খোলে (loading লেখা দেখায়), কোনো module ভাঙে না। */
(function(){
'use strict';
var pending=[],loading=false,done=false,waiters=[];
function collect(){
 document.querySelectorAll('script[data-lazy-src]').forEach(function(s){
  pending.push(s.getAttribute('data-lazy-src'));s.remove()});
}
function loadNext(){
 if(!pending.length){done=true;loading=false;
  waiters.splice(0).forEach(function(cb){try{cb()}catch(e){}});return}
 var src=pending.shift(),s=document.createElement('script');
 s.src=src;s.defer=true;
 s.onload=s.onerror=loadNext;
 document.body.appendChild(s);
}
function loadAll(cb){
 if(done){if(cb)cb();return}
 if(cb)waiters.push(cb);
 if(loading)return;
 loading=true;loadNext();
}
window.__lazyLoadAll=loadAll;
window.__lazyDone=function(){return done};
/* Module icon-এ চাপ: lazy বাকি থাকলে আগে load, তারপর আসল click */
var MODULE_GO={flashcards:1,visual:1,logic:1,skim:1,cloze:1,compare:1,syllabus:1,
 explorer:1,blog:1,circulars:1,plan:1,help:1};
var navSeq=0;
document.addEventListener('click',function(e){
 var anyGo=e.target.closest?e.target.closest('[data-go]'):null;
 if(anyGo)navSeq++;
 if(done)return;
 var t=e.target.closest?e.target.closest('[data-go]'):null;
 if(!t||!MODULE_GO[t.getAttribute('data-go')])return;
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
function idle(){
 if(window.requestIdleCallback)requestIdleCallback(function(){loadAll()},{timeout:3500});
 else setTimeout(loadAll,2500);
}
if(document.readyState==='complete')idle();
else window.addEventListener('load',idle);
})();
