/* Feature bundle loads only after login; navigation labels are encrypted with the same key. */
(function(){
'use strict';
var loading=false,done=false,waiters=[],started=false;
var NAV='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';
function applyNav(text){try{var p=JSON.parse(text);document.querySelectorAll('[data-go]').forEach(function(el){var g=p.go[el.getAttribute('data-go')];if(g)el.setAttribute('data-go',g)});var els=document.querySelectorAll('[data-n]');p.items.forEach(function(it,i){if(it[0]==='id'){var e=document.getElementById(it[1]);if(e)e.textContent=it[2];return}var el=els[i];if(!el)return;if(it[0]==='x')el.textContent=it[1];else if(it[0]==='xt')el.setAttribute('title',it[1]);else el.setAttribute('aria-label',it[1]);el.removeAttribute('data-n')})}catch(e){}}
function authed(){
 if(window.__turingAuthed)return true;
 var c=window.ITQA_CLOUD;return !!(c&&c.uid);
}
function fillNames(){}
function b64buf(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function fetchKey(){
 try{localStorage.removeItem('turing_ck');var k=sessionStorage.getItem('turing_ck');if(k)return Promise.resolve(k)}catch(e){}
 var c=window.ITQA_CLOUD;
 if(!c||!c.M||!c.M.fs||!c.fdb)return Promise.reject(new Error('cloud not ready'));
 var fs=c.M.fs;
 return fs.getDoc(fs.doc(c.fdb,'content','code-key_json')).then(function(snap){
  var d=snap.exists()?snap.data():null;
  var key=d&&d.extra&&d.extra.key;
  if(!key)throw new Error('code key missing');
  try{sessionStorage.setItem('turing_ck',key)}catch(e){}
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
   .then(function(key){
    var navRaw=b64buf(NAV);
    return crypto.subtle.decrypt({name:'AES-GCM',iv:navRaw.slice(0,12)},key,navRaw.slice(12))
     .then(function(nb){applyNav(new TextDecoder().decode(nb))})
     .catch(function(){})
     .then(function(){return crypto.subtle.decrypt({name:'AES-GCM',iv:iv},key,ct)});
   });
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
  try{sessionStorage.removeItem('turing_ck');localStorage.removeItem('turing_ck')}catch(_){}
  waiters.splice(0).forEach(function(cb2){try{cb2()}catch(_){}});
 });
}
window.__lazyLoadAll=loadAll;
window.__lazyDone=function(){return done};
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
 else{try{sessionStorage.removeItem('turing_ck');localStorage.removeItem('turing_ck')}catch(e){}if(++tries>40)clearInterval(poll)}
},500);
begin();
})();
