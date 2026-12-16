(function(){
'use strict';
var loading=false,done=false,waiters=[],started=false,failedUntil=0;
function withTimeout(p,ms,label){return Promise.race([p,new Promise(function(_,rej){setTimeout(function(){rej(new Error(label||'timeout'))},ms)})])}
function yieldNow(){return new Promise(function(res){if(window.requestIdleCallback){var d=false;requestIdleCallback(function(){if(!d){d=true;res()}},{timeout:120});setTimeout(function(){if(!d){d=true;res()}},160)}else setTimeout(res,0)})}
var GO_ENC='AEqYDEgEMHkA3pK8o39J9l0t8bDmDDhqkqVDbIx91M2k8gLPNLSvYIGMzt+NNy4tzgs5b2GF4CDBtRIWK3mnqfV4lZKeOSln4aa6d5zoAI2bnVTiubBfWHzEgp7XWgJ0TeXGbswxOHB89ae2lIJalAsX0UwEKgR31mHhFtEHppZ+KHkJbDfR7dMvCX9FfZqRLWnOq8ipsD6/OLP5T5aVileegfYJkMawIvWZCu+s4JhbSJ2uz2IBylMGbfWdWreAiysDeljvdy2L4wSHUMnXVI5sEHRzBdDXZSCrd8v2ldRHjQ5iMDlt62tPZFQJYHwhqBVzlCDqdOqOJp6CTcTl1s97pVX51BfwJ/tWm+ki',goReady=false,wasAuthed=false;
function authed(){var c=window.ITQA_CLOUD;return !!(c&&c.uid)}
function decryptText(s){return fetchKey().then(function(k){var raw=b64buf(s);return withTimeout(crypto.subtle.importKey('raw',b64buf(k),{name:'AES-GCM'},false,['decrypt']),5000,'import timeout').then(function(key){return withTimeout(crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},key,raw.slice(12)),8000,'decrypt timeout')})}).then(function(buf){return new TextDecoder().decode(buf)})}
function fillNames(){
 var els=[].slice.call(document.querySelectorAll('[data-x],[data-xt],[data-xa]')),i=0;
 function step(){if(i>=els.length)return Promise.resolve();var el=els[i++],a=el.hasAttribute('data-x')?'data-x':el.hasAttribute('data-xt')?'data-xt':'data-xa';
  return decryptText(el.getAttribute(a)).then(function(t){if(a==='data-x')el.textContent=t;else if(a==='data-xt')el.setAttribute('title',t);else el.setAttribute('aria-label',t);el.removeAttribute(a)}).catch(function(){}).then(function(){return i%8?step():yieldNow().then(step)})}
 return step();
}
function fillGo(){if(goReady)return Promise.resolve();return decryptText(GO_ENC).then(function(t){var map=JSON.parse(t);document.querySelectorAll('[data-go]').forEach(function(el){var v=el.getAttribute('data-go');if(map[v])el.setAttribute('data-go',map[v])});goReady=true}).catch(function(){})}
function fillGuide(){if(!window.__HELP_ENC||!window.__turingSetHelpText)return Promise.resolve();return decryptText(window.__HELP_ENC).then(function(t){window.__turingSetHelpText(t)}).catch(function(){})}
function ensureSecurity(){if(!authed())return Promise.resolve();return fillNames().then(fillGo).then(fillGuide)}
window.__turingEnsureSecurity=ensureSecurity;
function b64buf(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
var sessionKey=null;
try{localStorage.removeItem('turing_ck')}catch(e){}
function fetchKey(){
 if(sessionKey)return Promise.resolve(sessionKey);
 var c=window.ITQA_CLOUD;
 if(!c||!c.M||!c.M.fs||!c.fdb)return Promise.reject(new Error('cloud not ready'));
 var fs=c.M.fs;
 return withTimeout(fs.getDoc(fs.doc(c.fdb,'content','code-key_json')),8000,'key timeout').then(function(snap){
  var d=snap.exists()?snap.data():null;
  var key=d&&d.extra&&d.extra.key;
  if(!key)throw new Error('code key missing');
  sessionKey=key;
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
 
 var chunks=String(code).split(''),i=0;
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
 loading=true;var attempt=0;
 function tryOnce(){attempt++;loadBundle().then(finish).catch(function(e){
  sessionKey=null;try{localStorage.removeItem('turing_ck')}catch(_){}
  if(attempt<3){setTimeout(tryOnce,attempt*1000);return}
  loading=false;started=false;
  try{console.warn('feature bundle load failed',e&&e.message)}catch(_){}
  waiters.splice(0).forEach(function(cb2){try{cb2()}catch(_){}});
 })}
 tryOnce();
}
window.__lazyLoadAll=loadAll;
window.__lazyDone=function(){return done};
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
 ensureSecurity().then(function(){if(goReady&&!done){loadAll(release)}else if(done){release()}else{loadAll(release)}});
},true);
try{
 var st=document.createElement('style');
 st.textContent='.qcard,.card,[class*="card"]{content-visibility:auto;contain-intrinsic-size:auto 120px}'+
 'img{content-visibility:auto}'+
 '@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}';
 document.head.appendChild(st);
}catch(e){}
function begin(){
 if(!authed()){if(wasAuthed){wasAuthed=false;sessionKey=null;try{localStorage.removeItem('turing_ck')}catch(e){}location.reload()}return}
 wasAuthed=true;
 if(started)return;started=true;
 var kick=function(){ensureSecurity().then(function(){loadAll()})};
 if(window.requestIdleCallback)requestIdleCallback(kick,{timeout:3500});else setTimeout(kick,300);
}
window.addEventListener('itqa-auth',begin);
var tries=0,poll=setInterval(function(){
 if(authed()){clearInterval(poll);begin()}
 else if(++tries>40)clearInterval(poll);
},500);
begin();
})();
