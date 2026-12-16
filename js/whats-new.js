/* ✨ What's New (SUBRATA, 2026-12-16)
   - Login-এর পর load-এ গত ২ দিনের নতুন feature-এর panel দেখায়।
   - "আর দেখাবেন না / Don't show again" চাপলে ওই user-এর জন্য panel আর আসে না
     (itqa_whatsnew — cloud sync-এ per-user থাকে, অন্য device-এও মনে থাকে)।
   - এরপর নতুন changelog entry যোগ হলে শুধু ওইটাই ছোট toast-এ ভাসে,
     সর্বোচ্চ ৮ সেকেন্ড; toast-এ চাপ দিলে বিস্তারিত panel খোলে।
   - নতুন release-এ শুধু CHANGELOG-এর উপরে একটা entry যোগ করলেই হবে। */
(function(){
'use strict';
var TOAST_MS=8000;
var KEY='itqa_whatsnew';
/* নতুন entry উপরে যোগ করুন: {id:'অদ্বিতীয়-id',date:'YYYY-MM-DD',group:'🎤 ভাইভা',
   bn:'শিরোনাম — এক লাইনে কী',en:'Title — one line'} */
var CHANGELOG=[
 /* ---- 2026-12-16 ---- */
 {id:'ai-study',date:'2026-12-16',group:'🤖 AI',bn:'AI পড়ার পরামর্শ — ভুল বিশ্লেষণ করে দুর্বল concept ও আজকের ৪০টা — ২০ MCQ + ১০ written + ১০ Explorer topic (Study Plan-এ)',en:'AI study advice — analyses your mistakes for weak concepts and today\'s 20 questions (in Study Plan)'},
 {id:'whats-new',date:'2026-12-16',group:'✨ নতুন',bn:'নতুন কী এসেছে panel — গত দুই দিনের feature, Don\'t show again সহ',en:'What\'s New panel — last two days of features, with Don\'t show again'},
 {id:'followup-viva',date:'2026-12-16',group:'🎤 ভাইভা',bn:'Follow-up ভাইভা — উত্তরের ভিত্তিতে পরের প্রশ্ন, দিনে ৩ session × ৫ প্রশ্ন, শেষে report',en:'Follow-up viva — next question based on your answer, 3 sessions × 5 questions a day, report at the end'},
 {id:'viva-v3',date:'2026-12-16',group:'🎤 ভাইভা',bn:'ভাইভার আলাদা section — দিনে মোট ৩০ মূল্যায়ন, ২ মিনিট বিরতি, single trial ১৫টা, test ২টা (১–৫ প্রশ্ন বাছাই)',en:'Own viva section — 30 evaluations a day, 2-minute gap, 15 single trials, 2 tests (choose 1–5 questions)'},
 {id:'viva-history',date:'2026-12-16',group:'🎤 ভাইভা',bn:'ভাইভা ইতিহাস ৭ দিন — শুধু প্রশ্ন, missing point ও mark; CSV/PDF download',en:'7-day viva history — question, missing points and marks only; CSV/PDF download'},
 {id:'notifications',date:'2026-12-16',group:'🔔 Notification',bn:'Notification centre — study reminder, blog mention, ভাইভা ready, সার্কুলার, মিশন; permission শুধু চালু চাপলেই',en:'Notification centre — study reminder, blog mention, viva ready, circulars, missions; permission only when you tap enable'},
 {id:'smoothness',date:'2026-12-16',group:'⚡ গতি',bn:'ওয়েবসাইট আরও smooth ও দ্রুত — ভারী module এখন খোলার সময় load হয়',en:'Smoother, faster website — heavy modules now load when opened'},
 {id:'seed-private',date:'2026-12-16',group:'🔐 নিরাপত্তা',bn:'সব প্রশ্ন এখন সম্পূর্ণ private — শুধু login-এর পর Firebase থেকে আসে',en:'All questions fully private — only from Firebase after login'},
 {id:'read-reduction',date:'2026-12-16',group:'⚡ গতি',bn:'Firebase read আরও কম — cache বাড়ানো, অপ্রয়োজনীয় sync বন্ধ',en:'Fewer Firebase reads — longer caches, unnecessary sync removed'},
 {id:'interactive-8',date:'2026-12-16',group:'🎮 নতুন মজা',bn:'দিনের পাজল, এক মিনিটের পড়া, প্রতিশোধ পরীক্ষা, টার্গেট লক, প্রস্তুতির মিটার, ঘুমানোর আগের রিভিশন, স্পিড রান, সার্টিফিকেট',en:'Daily puzzle, one-minute read, revenge test, target lock, readiness meter, bedtime revision, speed run, certificate'},
 {id:'interactive-11',date:'2026-12-16',group:'🎮 নতুন মজা',bn:'ভুলের খাতা, সাপ্তাহিক লিগ, ভাগ্য পরীক্ষা, পড়ার রুম, স্ট্রিক, আজকের মিশন, সিলেবাস যাত্রা, ফোকাস টাইমার, পড়ার সঙ্গী, নিজের রেকর্ড ভাঙো, রহস্য বাক্স',en:'Mistake book, weekly league, lucky test, study room, streak, daily missions, syllabus journey, focus timer, study buddy, beat your record, mystery box'},
 {id:'weakness-radar',date:'2026-12-16',group:'📊 বিশ্লেষণ',bn:'দুর্বলতা রাডার — কোন topic দুর্বল, Next Read-এর সঙ্গে যুক্ত',en:'Weakness radar — which topics are weak, linked with Next Read'},
 {id:'circular-plan',date:'2026-12-16',group:'📢 সার্কুলার',bn:'সার্কুলার থেকে প্ল্যান — পরীক্ষা/শেষ তারিখ ধরে countdown study plan',en:'Circular-to-plan — countdown study plan from exam/deadline date'},
 {id:'icon-sets',date:'2026-12-16',group:'🎨 ডিজাইন',bn:'৫ ধরনের icon set, border ছাড়া রঙিন icon, নতুন feature এলে Guide icon জ্বলজ্বল করে',en:'5 icon sets, borderless colourful icons, Guide icon glows when something new arrives'},
 {id:'mood-badges',date:'2026-12-16',group:'🌈 পড়া',bn:'মুড অনুযায়ী study plan ও topic badge (Database Pro, Premium…)',en:'Mood-based study plan and topic badges (Database Pro, Premium…)'},
 {id:'clean-home',date:'2026-12-16',group:'🎨 ডিজাইন',bn:'হোমপেজ পরিষ্কার — শুধু Written/MCQ ও প্রশ্ন; Syllabus ও Reminisce এক item-এ tab সহ',en:'Clean homepage — only Written/MCQ and questions; Syllabus and Reminisce merged with tabs'},
 /* ---- 2026-12-15 ---- */
 {id:'blog',date:'2026-12-15',group:'💬 ব্লগ',bn:'ব্লগ — text post ২৪ ঘণ্টা থাকে, @mention ও notification',en:'Blog — text posts stay 24 hours, @mentions with notification'},
 {id:'study-plan',date:'2026-12-15',group:'🗓️ স্টাডি প্ল্যান',bn:'স্টাডি প্ল্যান — ১–৭ দিনের plan, reminder, target fail হলে ❌ চিহ্ন',en:'Study plan — 1–7 day plans, reminders, ❌ mark on missed targets'},
 {id:'circulars-auto',date:'2026-12-15',group:'📢 সার্কুলার',bn:'সাম্প্রতিক সার্কুলার ও পরীক্ষা — প্রতিদিন auto update, official link সহ',en:'Recent circulars & exams — auto-updated daily with official links'},
 {id:'user-panel',date:'2026-12-15',group:'👤 প্রোফাইল',bn:'User panel — নাম ও ছবি, অন্য user শুধু username দেখে (Gmail লুকানো), active হলে সবুজ dot',en:'User panel — name and photo, others see username only (Gmail hidden), green dot when active'},
 {id:'splash',date:'2026-12-15',group:'🎨 ডিজাইন',bn:'খোলার সময় TURING logo animation ও ১–১০০% loading',en:'TURING logo animation and 1–100% loading on open'},
 {id:'lab-video',date:'2026-12-15',group:'📊 Algorithm Lab',bn:'Animation video save — 720p, ১৬:৯, ২৪fps, কম্পিউটার/file manager-এ save, app-এ ৩ দিন',en:'Animation video save — 720p, 16:9, 24fps, save to computer/file manager, 3 days in app'},
 {id:'guide-complete',date:'2026-12-15',group:'📖 Guide',bn:'সম্পূর্ণ Guide — সব feature-এর বিবরণ বাংলা ও English-এ',en:'Complete Guide — every feature explained in Bengali and English'},
 {id:'sidebar-toggle',date:'2026-12-15',group:'🧭 Sidebar',bn:'Sidebar-এর প্রতিটা icon চাপলেই module চালু/বন্ধ, শুভেচ্ছা ও username উপরে',en:'Every sidebar icon toggles its module, greeting and username at the top'},
 {id:'daily-exam-fix',date:'2026-12-15',group:'🎯 পরীক্ষা',bn:'দৈনিক পরীক্ষা ঠিক হয়েছে — profile-এর নামেই পরীক্ষা, আলাদা নাম লাগে না',en:'Daily exam fixed — uses your profile name, no separate name needed'}
];
function esc(x){return String(x==null?'':x).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function lang(){try{return localStorage.getItem('itqa_lang')==='en'?'en':'bn'}catch(e){return 'bn'}}
function state(){var s;try{s=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
 if(!s||typeof s!=='object')s={};
 if(!Array.isArray(s.seen))s.seen=[];
 return s}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
/* pure decision — simulation-এ যাচাই হয় */
function decide(s,entries){
 var ids=entries.map(function(e){return e.id});
 if(!s.dismissed)return{action:'panel',items:entries};
 var unseen=entries.filter(function(e){return s.seen.indexOf(e.id)<0});
 if(unseen.length)return{action:'toast',items:unseen};
 return{action:'none',items:[]};
}
function closePanel(){var r=document.getElementById('wnRoot');if(r)r.remove()}
function openGuide(){
 closePanel();
 var b=document.querySelector('[data-go="help"],#helpBtn');
 if(b)b.click();
}
function openPanel(only){
 closePanel();
 var L=lang(),entries=only&&only.length?only:CHANGELOG;
 var groups={},order=[];
 entries.forEach(function(e){var k=e.date+'|'+e.group;
  if(!groups[k]){groups[k]=[];order.push(k)}groups[k].push(e)});
 var html=order.map(function(k){
  var parts=k.split('|');
  return '<div style="margin:14px 0 4px;font-weight:700;font-size:14px">'+esc(parts[1])+
   ' <span style="opacity:.6;font-weight:400;font-size:12px">'+esc(parts[0])+'</span></div>'+
   groups[k].map(function(e){
    return '<button type="button" class="wn-item" data-wn-guide="1" style="display:block;width:100%;text-align:left;background:none;border:none;border-bottom:1px solid var(--border,#ddd);color:inherit;padding:9px 2px;cursor:pointer;font-size:13.5px;line-height:1.55">✨ '+esc(L==='en'?e.en:e.bn)+'</button>';
   }).join('');
 }).join('');
 var root=document.createElement('div');root.id='wnRoot';
 root.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px';
 root.innerHTML='<div role="dialog" aria-label="What\'s New" style="background:var(--card,#fff);color:var(--fg,#111);border-radius:18px;max-width:560px;width:100%;max-height:86vh;display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.35)">'+
  '<div style="padding:18px 20px 6px;display:flex;align-items:flex-start;gap:10px">'+
   '<div style="flex:1"><div style="font-size:19px;font-weight:800">✨ '+(L==='en'?"What's New":'নতুন কী এসেছে')+'</div>'+
   '<div style="opacity:.7;font-size:12.5px;margin-top:2px">'+(L==='en'?'New features from the last two days — tap any item to read the Guide.':'গত দুই দিনের নতুন feature — যেকোনোটায় চাপ দিলে Guide খুলবে।')+'</div></div>'+
   '<button type="button" id="wnClose" aria-label="Close" style="border:none;background:none;color:inherit;font-size:19px;cursor:pointer">✕</button></div>'+
  '<div style="overflow-y:auto;padding:0 20px 10px">'+html+'</div>'+
  '<div style="padding:14px 20px 18px;display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;border-top:1px solid var(--border,#ddd)">'+
   '<button type="button" id="wnNever" style="border:1.5px solid var(--border,#bbb);background:none;color:inherit;border-radius:999px;padding:9px 16px;cursor:pointer;font-size:13.5px;font-weight:600">'+(L==='en'?"Don't show again":'আর দেখাবেন না')+' <span style="opacity:.65;font-weight:400">/ Don\'t show again</span></button>'+
   '<button type="button" id="wnOk" style="border:none;background:#2563eb;color:#fff;border-radius:999px;padding:9px 20px;cursor:pointer;font-size:13.5px;font-weight:700">'+(L==='en'?'Got it':'বুঝেছি')+'</button>'+
  '</div></div>';
 document.body.appendChild(root);
 root.addEventListener('click',function(e){if(e.target===root)closePanel()});
 root.querySelector('#wnClose').onclick=closePanel;
 root.querySelector('#wnOk').onclick=closePanel;
 root.querySelector('#wnNever').onclick=function(){
  var s=state();s.dismissed=true;
  s.seen=CHANGELOG.map(function(e){return e.id});
  save(s);closePanel();
 };
 root.querySelectorAll('[data-wn-guide]').forEach(function(b){b.onclick=openGuide});
}
function toast(entry){
 var L=lang();
 var card=document.createElement('div');card.id='wnToast';
 card.style.cssText='position:fixed;right:12px;bottom:12px;z-index:10001;max-width:min(350px,92vw);background:var(--card,#fff);color:var(--fg,#111);border:1.5px solid var(--border,#ccc);border-radius:14px;padding:12px 14px 14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font-size:13.5px;line-height:1.55;cursor:pointer;overflow:hidden';
 card.innerHTML='<b>✨ '+(L==='en'?'New: ':'নতুন: ')+'</b>'+esc(L==='en'?entry.en:entry.bn)+
  '<div style="position:absolute;left:0;bottom:0;height:3px;background:#2563eb;width:100%;transform-origin:left;animation:wnBar '+TOAST_MS+'ms linear forwards"></div>'+
  '<style>@keyframes wnBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}</style>';
 document.body.appendChild(card);
 var done=false;
 function finish(open){
  if(done)return;done=true;
  var s=state();if(s.seen.indexOf(entry.id)<0)s.seen.push(entry.id);save(s);
  card.remove();
  if(open)openPanel([entry]);
 }
 card.onclick=function(){finish(true)};
 setTimeout(function(){finish(false)},TOAST_MS);
}
function run(){
 var d=decide(state(),CHANGELOG);
 if(d.action==='panel')openPanel();
 else if(d.action==='toast')toast(d.items[0]);
}
/* login-এর পরেই দেখাবে; splash শেষ হওয়ার সময় দিতে একটু দেরি */
function waitLogin(tries){
 var u=null;
 try{u=window.ITQA_CLOUD&&window.ITQA_CLOUD.user}catch(e){}
 if(u){setTimeout(run,2200);return}
 if(tries>600)return;
 setTimeout(function(){waitLogin(tries+1)},1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){waitLogin(0)});
else waitLogin(0);
window.WhatsNew={open:function(){openPanel()},changelog:CHANGELOG,decide:decide,toastMs:TOAST_MS};
})();
