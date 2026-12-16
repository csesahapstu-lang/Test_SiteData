/* 📺 Topic-wise ছোট Tutorial (SUBRATA, 2026-12-16)
   সিলেবাসের ছোট ছোট subtopic-এর উপর ৪–২৫ মিনিটের focused video।
   ৪ ঘণ্টার full course নয়। Public comment/view/like দেখে বাছাই, ভাষা যেকোনো।
   পুরো syllabus-এর সব subtopic ধীরে ধীরে যোগ হচ্ছে — progress উপরে দেখায়। */
(function(){
'use strict';
var root=null,cur=null,data=null,dataP=null;
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]})}
function bn(n){return String(n).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'[+d]})}
function dur(s){s=+s||0;var m=Math.floor(s/60),r=s%60;return bn(m)+':'+bn(('0'+r).slice(-2))+' মিনিট'}
function short(n){n=+n||0;if(n>=1e6)return bn((n/1e6).toFixed(1))+'M';if(n>=1e3)return bn(Math.round(n/1e3))+'K';return bn(n)}
function tabBar(active){
 var items=[['syl','📚 সিলেবাস'],['exp','🧭 এক্সপ্লোরার'],['yt','📺 টিউটোরিয়াল']];
 return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px">'+items.map(function(it){
  var on=it[0]===active;
  return '<button type="button" data-yt-tab="'+it[0]+'" aria-pressed="'+on+'" style="border:1.5px solid var(--border,#ccc);border-radius:999px;padding:7px 16px;font-weight:800;cursor:pointer;background:'+(on?'var(--accent,#2563eb)':'var(--card,transparent)')+';color:'+(on?'#fff':'var(--fg,inherit)')+'">'+it[1]+'</button>'}).join('')+'</div>';
}
function sections(){return data&&data.sections?Object.keys(data.sections):[]}
function totalDone(){var n=0;sections().forEach(function(s){n+=data.sections[s].length});return n}
function build(){
 if(root)return root;
 root=document.createElement('div');root.id='ytRoot';root.hidden=true;
 root.style.cssText='position:fixed;inset:0;z-index:1200;overflow:auto;background:var(--bg,#0b1220);color:var(--fg,#e5e7eb);padding:16px';
 document.body.appendChild(root);
 root.addEventListener('click',function(e){
  var tab=e.target.closest&&e.target.closest('[data-yt-tab]');
  if(tab){var k=tab.getAttribute('data-yt-tab');close();
   if(k==='syl'&&window.SylAPI)window.SylAPI.open();
   if(k==='exp'&&window.SylExplorer)window.SylExplorer.open();
   return}
  var chip=e.target.closest&&e.target.closest('[data-yt-topic]');
  if(chip){cur=chip.getAttribute('data-yt-topic');render();return}
  var play=e.target.closest&&e.target.closest('[data-yt-play]');
  if(play){var id=play.getAttribute('data-yt-play');
   play.outerHTML='<div style="position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#000"><iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&rel=0" title="YouTube tutorial" allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe></div>';
   return}
  if(e.target.closest&&e.target.closest('[data-yt-close]'))close();
 });
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&root&&!root.hidden)close()});
 return root;
}
function cards(videos){
 if(!videos||!videos.length)return '<p>এই অংশের video এখনো যোগ হয়নি — ধীরে ধীরে আসছে।</p>';
 return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px">'+videos.map(function(v){
  return '<article style="border:1.5px solid var(--border,#ccc);border-radius:14px;padding:10px;background:var(--card,transparent)">'+
  '<p style="margin:0 0 8px;font-weight:800;font-size:14px">📌 '+esc(v.sub)+'</p>'+
  '<button type="button" data-yt-play="'+esc(v.id)+'" aria-label="চালান: '+esc(v.title)+'" style="display:block;width:100%;padding:0;border:0;background:none;cursor:pointer;position:relative">'+
  '<img src="https://i.ytimg.com/vi/'+esc(v.id)+'/hqdefault.jpg" alt="" loading="lazy" style="width:100%;border-radius:10px;display:block">'+
  '<span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:44px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7)">▶</span>'+
  '<span style="position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.8);color:#fff;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:800">⏱ '+dur(v.duration)+'</span></button>'+
  '<h3 style="font-size:15px;margin:10px 0 4px;line-height:1.4">'+esc(v.title)+'</h3>'+
  '<p style="margin:0;opacity:.8;font-size:13px">'+esc(v.channel)+' · '+(v.lang==='bn'?'বাংলা':v.lang==='hi'?'Hindi':'English')+
  (v.comments?' · 💬 '+short(v.comments):'')+(v.likes?' · 👍 '+short(v.likes):'')+(v.views?' · 👁 '+short(v.views):'')+'</p></article>'}).join('')+'</div>';
}
function render(){
 build();
 var secs=sections();
 if(!cur||secs.indexOf(cur)<0)cur=secs[0]||null;
 var done=data?totalDone():0,total=data?(data.totalSubtopics||done):0;
 root.innerHTML='<div style="max-width:980px;margin:0 auto">'+tabBar('yt')+
 '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 style="margin:4px 0">📺 ছোট Topic-wise Tutorial</h2>'+
 '<button type="button" data-yt-close aria-label="বন্ধ করুন" style="border:1.5px solid var(--border,#ccc);background:var(--card,transparent);color:var(--fg,inherit);border-radius:999px;padding:6px 14px;font-weight:800;cursor:pointer">✕ বন্ধ</button></div>'+
 '<p style="opacity:.85;margin:4px 0 6px">সিলেবাসের ছোট ছোট subtopic-এর উপর <b>৪–২৫ মিনিটের</b> focused video — লম্বা full course নয়। Public comment, like আর view দেখে সেরাটা বাছাই, ভাষা English, Hindi বা বাংলা যেকোনো।</p>'+
 (data?'<p style="margin:0 0 12px;font-weight:700">📈 এখন পর্যন্ত <b>'+bn(done)+'/'+bn(total)+'</b> subtopic-এ video যোগ হয়েছে — বাকিগুলো ধীরে ধীরে আসবে।</p>':'<p>⏳ তালিকা আনা হচ্ছে…</p>')+
 '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">'+secs.map(function(t){
   var on=t===cur;
   return '<button type="button" data-yt-topic="'+esc(t)+'" aria-pressed="'+on+'" style="border:1.5px solid var(--border,#ccc);border-radius:999px;padding:7px 14px;font-weight:700;cursor:pointer;background:'+(on?'var(--accent,#2563eb)':'var(--card,transparent)')+';color:'+(on?'#fff':'var(--fg,inherit)')+'">'+esc(t)+' ('+bn(data.sections[t].length)+')</button>'}).join('')+'</div>'+
 '<div id="ytBody">'+(data&&cur?cards(data.sections[cur]):'')+'</div></div>';
}
function load(){
 if(!dataP)dataP=fetch('tutorials.json?v=2026.12.16bm').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){data=j;return j}).catch(function(){dataP=null;return null});
 return dataP;
}
function open(){build();root.hidden=false;render();load().then(function(){if(root&&!root.hidden)render()})}
function close(){if(root){root.hidden=true;root.innerHTML=''}}
window.YtTutorials={open:open,close:close};
})();
