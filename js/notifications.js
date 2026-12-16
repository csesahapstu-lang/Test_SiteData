/* 🔔 Notification centre (SUBRATA, 2026-12-16)
   - Permission শুধু user নিজে "চালু করুন" বাটনে চাপ দিলেই চাওয়া হয়,
     load/module খোলায় কখনো নয়।
   - Browser Notification API (site/app খোলা থাকলে) + in-app floating fallback সবসময়।
   - App (WebView)-এ বন্ধ অবস্থায় push-এর জন্য native APK bridge লাগবে —
     এখানে সেটা দাবি করা হয় না, floating notification app খোলা থাকলে চলবে। */
(function(){
'use strict';
var KEY='turingNotify_v1';
var SECTIONS=[['study','⏰ স্টাডি প্ল্যান reminder'],['blog','💬 ব্লগ @mention'],
 ['viva','🎤 ভাইভা — পরের মূল্যায়ন ready'],['circular','📢 নতুন সার্কুলার'],['mission','🎯 আজকের মিশন']];
function prefs(){var p;try{p=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
 if(!p||typeof p!=='object')p={enabled:false};
 SECTIONS.forEach(function(s){if(typeof p[s[0]]!=='boolean')p[s[0]]=true});
 return p}
function save(p){try{localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}}
function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function floating(title,body){
 var box=document.getElementById('tnFloat');
 if(!box){box=document.createElement('div');box.id='tnFloat';
  box.style.cssText='position:fixed;right:12px;bottom:12px;z-index:9999;display:flex;flex-direction:column;gap:8px;max-width:min(340px,90vw)';
  document.body.appendChild(box)}
 var card=document.createElement('div');
 card.style.cssText='background:var(--card,#fff);color:var(--fg,#111);border:1.5px solid var(--border,#ccc);border-radius:14px;padding:12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.25);font-size:13.5px;line-height:1.55';
 card.innerHTML='<b>'+esc(title)+'</b>'+(body?'<div>'+esc(body)+'</div>':'')+
  '<button type="button" style="float:right;border:none;background:none;cursor:pointer;color:inherit;font-size:15px">✕</button>';
 card.querySelector('button').onclick=function(){card.remove()};
 box.appendChild(card);
 setTimeout(function(){if(card.parentNode)card.remove()},9000);
}
/* section: study|blog|viva|circular|mission */
function notify(title,body,section){
 var p=prefs();
 if(!p.enabled)return false;
 if(section&&p[section]===false)return false;
 floating(title,body);
 /* Browser notification: tab/app পেছনে থাকলে, permission granted হলেই */
 try{
  if(window.Notification&&Notification.permission==='granted'&&document.visibilityState!=='visible')
   new Notification(title,{body:body||'',tag:'turing-'+(section||'general')});
 }catch(e){}
 /* App wrapper hook (ভবিষ্যৎ APK bridge থাকলে) */
 try{if(window.TuringNative&&window.TuringNative.notify)window.TuringNative.notify(title,body||'')}catch(e){}
 return true;
}
window.TuringNotify=notify;
window.TuringNotifyPrefs=prefs;
function statusText(p){
 if(!window.Notification)return 'এই browser/app-এ Notification API নেই — in-app floating notification চলবে। App বন্ধ থাকলে push-এর জন্য নতুন APK-তে native bridge লাগবে।';
 if(Notification.permission==='granted')return p.enabled?'✅ চালু আছে — browser notification + floating দুটোই আসবে (site খোলা থাকলে)।':'Permission দেওয়া আছে, নিচে চালু করুন।';
 if(Notification.permission==='denied')return '⚠️ Browser permission বন্ধ করা — browser settings থেকে allow করুন। ততদিন floating notification চলবে।';
 return 'Permission এখনো চাওয়া হয়নি — "চালু করুন" চাপ দিলেই browser জিজ্ঞেস করবে।';
}
function renderCard(host){
 if(!host||document.getElementById('tnCard'))return;
 var p=prefs();
 var card=document.createElement('div');card.id='tnCard';
 card.style.cssText='margin:12px 0;padding:13px;border:1.5px solid var(--border,#ccc);border-radius:14px;background:var(--card,#fff)';
 card.innerHTML='<b>🔔 Notification</b>'+
  '<div style="font-size:13px;color:var(--mut,#666);margin:5px 0 9px;line-height:1.6" id="tnStatus">'+esc(statusText(p))+'</div>'+
  '<button type="button" id="tnToggle" style="padding:9px 16px;border-radius:10px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">'+
  (p.enabled?'Notification বন্ধ করুন':'Notification চালু করুন')+'</button> '+
  '<button type="button" id="tnTest" style="padding:9px 14px;border-radius:10px;border:1.5px solid var(--border,#ccc);background:none;color:inherit;font-weight:700;cursor:pointer">Test পাঠান</button>'+
  '<div style="margin-top:10px;display:grid;gap:6px;font-size:13.5px">'+
  SECTIONS.map(function(s){return '<label style="cursor:pointer"><input type="checkbox" data-tnsec="'+s[0]+'" '+(p[s[0]]?'checked':'')+'> '+s[1]+'</label>'}).join('')+
  '</div><div style="font-size:12.5px;color:var(--mut,#666);margin-top:8px">App বন্ধ থাকলে push এখন আসবে না — তার জন্য নতুন APK-তে native bridge লাগবে। Site/app খোলা থাকলে সব notification আসবে।</div>';
 host.appendChild(card);
 card.querySelector('#tnToggle').onclick=function(){
  var pp=prefs();
  if(pp.enabled){pp.enabled=false;save(pp);card.remove();renderCard(host);return}
  /* Permission শুধু এই explicit tap-এই চাওয়া হয় */
  pp.enabled=true;save(pp);
  if(window.Notification&&Notification.permission==='default'){
   Notification.requestPermission().then(function(){card.remove();renderCard(host);
    notify('🔔 Notification চালু হয়েছে','স্টাডি reminder, ব্লগ mention, ভাইভা ready — সব এখানে আসবে।','mission')});
  }else{card.remove();renderCard(host);
   notify('🔔 Notification চালু হয়েছে','স্টাডি reminder, ব্লগ mention, ভাইভা ready — সব এখানে আসবে।','mission')}
 };
 card.querySelector('#tnTest').onclick=function(){
  if(!prefs().enabled){floating('🔔 আগে Notification চালু করুন','উপরের বাটনে চাপ দিন, permission শুধু তখনই চাইবে।');return}
  notify('🔔 Test notification','Notification ঠিকমতো কাজ করছে।','mission')};
 card.querySelectorAll('[data-tnsec]').forEach(function(cb){
  cb.onchange=function(){var pp=prefs();pp[cb.getAttribute('data-tnsec')]=cb.checked;save(pp)}});
}
function inject(){
 renderCard(document.getElementById('sp-settings')||document.getElementById('sp-account'));
}
/* নতুন সার্কুলার: circulars.json-এর updatedAt বদলালে একবার জানানো (খোলা থাকলে) */
function checkCircular(){
 if(!prefs().enabled||prefs().circular===false)return;
 fetch('circulars.json?v='+new Date().toISOString().slice(0,10)).then(function(r){return r.json()})
 .then(function(d){
  var at=d&&(d.updatedAt||d.generatedAt);if(!at)return;
  var prev=null;try{prev=localStorage.getItem('turingCircSeen')}catch(e){}
  try{localStorage.setItem('turingCircSeen',String(at))}catch(e){}
  if(prev&&prev!==String(at))
   notify('📢 সার্কুলার update হয়েছে','সাম্প্রতিক সার্কুলার ও পরীক্ষা section-এ নতুন তথ্য এসেছে।','circular');
 }).catch(function(){});
}
setInterval(inject,700);setTimeout(inject,200);
setTimeout(checkCircular,6000);
})();
