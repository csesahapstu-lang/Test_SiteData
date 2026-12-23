/* Preparation Roadmap (z143, test): দুই স্তরের পথ — বড় ধাপ + ভিতরের
   unique feature শাখা। Login-এর পর s.js থেকে load হয়, তাই signed-out
   অবস্থায় feature নাম দেখা যায় না। */
(function(){
'use strict';
if(window.__ITQA_ROADMAP)return;window.__ITQA_ROADMAP=1;
var KEY='itqa_roadmap_done_v1',GKEY='itqa_roadmap_guide_seen_v1';
function done(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return{}}}
function setDone(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function bn(n){return String(n).replace(/\d/g,function(d){return'০১২৩৪৫৬৭৮৯'[+d]})}

/* api: window object-এর open(); go: sidebar [data-go] click fallback */
var STEPS=[
{icon:'📖',title:'সিলেবাস',note:'কোন কোন টপিক কভার হবে',go:'syllabus',branches:[
 ['সিলেবাস এক্সপ্লোরার','অধ্যায় ধরে পুরো সিলেবাস','SylExplorer','syllabus'],
 ['সিলেবাস যাত্রা','chapter ধরে ধাপে ধাপে পথ','SylExplorer','syllabus'],
 ['Topic-wise YouTube Tutorial','ছোট টপিকে ছোট ভিডিও','YtTutorials','syllabus'],
 ['টার্গেট লক','লক্ষ্য ঠিক করে এগোনো',null,'syllabus']]},
{icon:'✍️',title:'Written পড়া',note:'মূল ধারণা ও লিখিত উত্তরের প্রস্তুতি',go:'written',branches:[
 ['Previous Year','Exam Wise / Chapter Wise আগের প্রশ্ন',null,'written'],
 ['Custom Made','নিজের মতো সাজানো প্রশ্ন',null,'written'],
 ['Skim through','দ্রুত চোখ বুলিয়ে revision','SkimThrough','written'],
 ['Doubt জিজ্ঞেস','সন্দেহ হলে সাথে সাথে জিজ্ঞাসা','AiDoubt','written'],
 ['AI পড়ার পরামর্শ','কী পড়বেন, AI সাজিয়ে দেয়','AiDoubt','written']]},
{icon:'✅',title:'MCQ অনুশীলন',note:'অধ্যায়ভিত্তিক ও টাইমড প্র্যাকটিস',go:'mcq',branches:[
 ['MCQ Practice','অধ্যায় ধরে অনুশীলন',null,'mcq'],
 ['Wrong Tracking / Next Read','ভুল প্রশ্ন আবার সামনে আসে',null,'wrong'],
 ['ভুলের খাতা','১, ৩, ৭ দিনে ভুল revision',null,'wrong'],
 ['স্পিড রান','৬০ সেকেন্ডে দ্রুত শেষ করা',null,'mcq'],
 ['প্রতিশোধ পরীক্ষা','ভুলের বদলা পরীক্ষা দিয়ে',null,'mcq'],
 ['দুর্বল topic থেকে AI প্রশ্ন','weak জায়গায় নতুন প্রশ্ন','AiWeakQ','mcq'],
 ['ফ্ল্যাশকার্ড','ঝটপট মনে রাখা','Flashcards','flashcards'],
 ['শূন্যস্থান পূরণ','ফাঁকা জায়গা পূরণ অনুশীলন','ClozeMode','cloze'],
 ['কম্পেয়ার কার্ড','পাশাপাশি তুলনা করে শেখা','CompareCards','compare']]},
{icon:'🎯',title:'Weak Topic',note:'দুর্বল টপিকগুলো আবার ঝালাই করো',go:'wrong',branches:[
 ['দুর্বলতা রাডার','কোন জায়গা দুর্বল, এক নজরে','WeaknessRadar','wrong'],
 ['প্রস্তুতির মিটার','কতটা তৈরি, মাপা যায়','WeaknessRadar','wrong'],
 ['স্টাডি প্ল্যান','১–৭ দিনের পড়ার ছক','StudyPlan','plan'],
 ['মুড অনুযায়ী স্টাডি প্ল্যান','মন অনুযায়ী পড়া সাজানো','StudyPlan','plan'],
 ['আজকের মিশন','আজকের ছোট লক্ষ্য',null,'daily'],
 ['স্ট্রিক','রোজ পড়ার ধারাবাহিকতা',null,'daily']]},
{icon:'🕐',title:'পরীক্ষা',note:'মডেল টেস্ট দিয়ে নিজেকে যাচাই করো',go:'self',branches:[
 ['Self Assessment','তিনটা section-এ নিজেকে যাচাই','SelfAssessment','self'],
 ['দৈনিক পরীক্ষা','রোজ ছোট পরীক্ষা',null,'daily'],
 ['সাম্প্রতিক পরীক্ষার প্রশ্ন','সদ্য হওয়া পরীক্ষার প্রশ্ন','RecentExam','recent'],
 ['সাম্প্রতিক সার্কুলার ও পরীক্ষা','চাকরির খবর এক জায়গায়','Circulars','circulars'],
 ['সার্কুলার থেকে প্ল্যান','countdown ধরে প্রস্তুতি','Circulars','circulars'],
 ['Non-IT পরীক্ষা','ব্যাংক/BCS ধরনের পরীক্ষা','NonIT','nonit']]},
{icon:'🎤',title:'Viva',note:'মৌখিক পরীক্ষার প্রস্তুতি ও আত্মবিশ্বাস',go:'viva',branches:[
 ['ভাইভা Practice','একা একা অনুশীলন','VivaPortal','viva'],
 ['Board room','আসল বোর্ডের মতো পরিবেশ','VivaPortal','viva'],
 ['ভুলের viva','ভুল জায়গা থেকে আবার প্রশ্ন','VivaPortal','viva'],
 ['অ্যালগরিদম ল্যাব','ভিজুয়ালাইজেশন দেখে শেখা','VisualizationLab','visual']]}
];

var CSS='#rmRoot{position:fixed;inset:0;z-index:2147482000;background:radial-gradient(120% 90% at 50% 0%,#12204a 0%,#0a1230 45%,#060b22 100%);color:#f3ead2;overflow:auto;padding:calc(18px + env(safe-area-inset-top,0px)) 16px calc(28px + env(safe-area-inset-bottom,0px));font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif}'
+'#rmRoot .rm-wrap{max-width:720px;margin:0 auto}'
+'#rmRoot .rm-top{display:flex;align-items:flex-start;gap:10px}'
+'#rmRoot h2{margin:0;font-size:clamp(22px,6vw,32px);line-height:1.25;color:#fff}'
+'#rmRoot h2 b{color:#e8c476}'
+'#rmRoot .rm-sub{color:#b9c4e8;margin:6px 0 0;font-size:14px}'
+'#rmRoot .rm-x{margin-left:auto;flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(232,196,118,.5);background:rgba(255,255,255,.05);color:#f3ead2;font-size:18px;cursor:pointer}'
+'#rmRoot .rm-prog{margin:18px 0 6px;border:1px solid rgba(232,196,118,.35);border-radius:16px;padding:14px 16px;background:rgba(255,255,255,.04)}'
+'#rmRoot .rm-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:8px}'
+'#rmRoot .rm-fill{height:100%;background:linear-gradient(90deg,#a8853f,#e8c476);border-radius:99px;transition:width .4s}'
+'#rmRoot .rm-path{position:relative;margin-top:10px}'
+'#rmRoot .rm-path:before{content:"";position:absolute;left:27px;top:14px;bottom:14px;width:3px;border-radius:3px;background:linear-gradient(180deg,#e8c476,rgba(232,196,118,.25))}'
+'#rmRoot .rm-step{position:relative;padding:12px 0 12px 68px}'
+'#rmRoot .rm-node{position:absolute;left:4px;top:14px;width:50px;height:50px;border-radius:50%;border:2px solid #e8c476;background:#0d173c;display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:0 0 18px rgba(232,196,118,.35)}'
+'#rmRoot .rm-step.done .rm-node{background:linear-gradient(145deg,#e8c476,#b98f3e);color:#231a05}'
+'#rmRoot .rm-card{border:1px solid rgba(232,196,118,.35);border-radius:16px;background:rgba(255,255,255,.045);padding:13px 14px}'
+'#rmRoot .rm-step.open .rm-card{border-color:#e8c476;box-shadow:0 0 22px rgba(232,196,118,.22)}'
+'#rmRoot .rm-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}'
+'#rmRoot .rm-num{color:#e8c476;font-weight:700;font-size:13px}'
+'#rmRoot .rm-title{font-size:19px;font-weight:700;color:#fff}'
+'#rmRoot .rm-note{color:#b9c4e8;font-size:13.5px;margin-top:3px}'
+'#rmRoot .rm-btns{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}'
+'#rmRoot button.rm-b{border:1px solid rgba(232,196,118,.55);background:rgba(232,196,118,.1);color:#f3ead2;border-radius:999px;padding:7px 13px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer;white-space:nowrap}'
+'#rmRoot button.rm-b.gold{background:linear-gradient(145deg,#e8c476,#b98f3e);color:#231a05;border-color:transparent}'
+'#rmRoot .rm-branches{display:none;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}'
+'#rmRoot .rm-step.open .rm-branches{display:grid}'
+'@media(max-width:560px){#rmRoot .rm-branches{grid-template-columns:1fr}}'
+'#rmRoot button.rm-branch{text-align:left;border:1px solid rgba(185,196,232,.3);background:rgba(10,18,48,.65);color:#f3ead2;border-radius:13px;padding:10px 12px;font:inherit;cursor:pointer}'
+'#rmRoot .rm-branch b{display:block;font-size:14.5px;color:#fff}'
+'#rmRoot .rm-branch span{display:block;font-size:12.5px;color:#b9c4e8;margin-top:2px}'
+'#rmRoot .rm-branch:active{border-color:#e8c476}'
+'.rm-newbadge{display:inline-block;background:#e8c476;color:#231a05;border-radius:999px;font-size:10px;font-weight:800;padding:1px 7px;margin-left:6px;vertical-align:middle}';

var root=null,openIdx=2;
function toast(m){
 var t=document.createElement('div');t.textContent=m;
 t.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,25,.94);color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:2147483000;max-width:88vw;text-align:center';
 document.body.appendChild(t);setTimeout(function(){t.remove()},2600);
}
function goBranch(api,go){
 close();
 setTimeout(function(){
  try{
   var o=api&&window[api];
   if(o&&typeof o.open==='function'){o.open();return}
   if(o&&typeof o.show==='function'){o.show();return}
  }catch(e){}
  var b=go&&document.querySelector('#glossyNav [data-go="'+go+'"],#appRail [data-go="'+go+'"]');
  if(b){b.click();return}
  toast('এই অংশটা এখন খোলা যাচ্ছে না — sidebar থেকে খুলুন।');
 },60);
}
function render(){
 if(!root)return;
 var d=done(),doneN=STEPS.filter(function(_,i){return d[i]}).length;
 var pct=Math.round(doneN/STEPS.length*100);
 root.innerHTML='<div class="rm-wrap">'
 +'<div class="rm-top"><div><h2>তোমার Preparation <b>Roadmap</b></h2>'
 +'<p class="rm-sub">ধাপে ধাপে এগিয়ে যাও, সাফল্য তোমারই হবে। প্রতিটা ধাপ খুললে ভিতরের বিশেষ feature-গুলো শাখা হয়ে দেখা যাবে।</p></div>'
 +'<button class="rm-x" id="rmClose" aria-label="বন্ধ করুন">✕</button></div>'
 +'<div class="rm-prog"><b>'+bn(doneN)+'/'+bn(STEPS.length)+' সম্পন্ন</b>'
 +'<span style="color:#b9c4e8;font-size:13px"> · ধাপ শেষ হলে নিজে ✓ tick দিন</span>'
 +'<div class="rm-bar"><div class="rm-fill" style="width:'+pct+'%"></div></div></div>'
 +'<div class="rm-path">'
 +STEPS.map(function(st,i){
   return '<section class="rm-step'+(d[i]?' done':'')+(openIdx===i?' open':'')+'">'
   +'<div class="rm-node">'+(d[i]?'✓':st.icon)+'</div>'
   +'<div class="rm-card"><div class="rm-head"><span class="rm-num">০'+bn(i+1)+'</span>'
   +'<span class="rm-title">'+esc(st.title)+'</span>'
   +(d[i]?'<span style="color:#e8c476;font-size:12.5px;font-weight:700">✓ সম্পন্ন</span>':'')
   +'</div><div class="rm-note">'+esc(st.note)+'</div>'
   +'<div class="rm-btns">'
   +'<button class="rm-b gold" data-rm-open="'+i+'">▶ শুরু করুন</button>'
   +'<button class="rm-b" data-rm-expand="'+i+'">'+(openIdx===i?'− শাখা বন্ধ':'+ ভিতরের feature')+'</button>'
   +'<button class="rm-b" data-rm-done="'+i+'">'+(d[i]?'↩ tick তুলুন':'✓ সম্পন্ন tick')+'</button>'
   +'</div><div class="rm-branches">'
   +st.branches.map(function(br,j){
     return '<button class="rm-branch" data-rm-branch="'+i+':'+j+'"><b>'+esc(br[0])+'</b><span>'+esc(br[1])+'</span></button>';
   }).join('')
   +'</div></div></section>';
 }).join('')
 +'</div></div>';
 root.querySelector('#rmClose').onclick=close;
 root.querySelectorAll('[data-rm-expand]').forEach(function(b){
  b.onclick=function(){var i=+b.getAttribute('data-rm-expand');openIdx=(openIdx===i?-1:i);render()};});
 root.querySelectorAll('[data-rm-done]').forEach(function(b){
  b.onclick=function(){var i=+b.getAttribute('data-rm-done'),dd=done();
   if(dd[i])delete dd[i];else dd[i]=1;setDone(dd);render()};});
 root.querySelectorAll('[data-rm-open]').forEach(function(b){
  b.onclick=function(){var st=STEPS[+b.getAttribute('data-rm-open')];
   goBranch(st.branches[0][2],st.go)};});
 root.querySelectorAll('[data-rm-branch]').forEach(function(b){
  b.onclick=function(){var p=b.getAttribute('data-rm-branch').split(':');
   var br=STEPS[+p[0]].branches[+p[1]];goBranch(br[2],br[3])};});
}
function open(){
 if(root){root.style.display='block';render();return}
 var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 root=document.createElement('div');root.id='rmRoot';root.setAttribute('role','dialog');
 root.setAttribute('aria-label','Preparation Roadmap');
 document.body.appendChild(root);render();root.scrollTop=0;
}
function close(){if(root)root.style.display='none'}
window.PreparationRoadmap={open:open,close:close};

var RM_ICON='<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" data-rm-icon="signpost3" style="flex:none;vertical-align:middle;width:30px!important;height:30px!important;max-width:none!important;max-height:none!important"><rect x="20" y="2" width="8" height="42" rx="2" fill="#c99b45"/><path fill="#e8c476" d="M6 9h27l9 7-9 7H6a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z"/><path fill="#e8c476" d="M42 25H15l-9 7 9 7h27a3 3 0 0 0 3-3v-8a3 3 0 0 0-3-3z"/><rect x="13" y="43" width="22" height="4" rx="2" fill="#e8c476"/></svg>';
function setRmIcon(el){
 var old=el.querySelector('svg,img,[class*="icon"],[class*="ico"]');
 var holder=document.createElement('span');holder.innerHTML=RM_ICON;holder.style.cssText='display:inline-flex;flex:none;width:30px;height:30px;align-items:center;justify-content:center';
 if(old&&old.parentNode){old.parentNode.replaceChild(holder,old)}
 else el.insertBefore(holder,el.firstChild);
}
/* sidebar entry: glossyNav + rail, existing item clone করে */
function injectNav(){
 document.querySelectorAll('[data-go="roadmap"]').forEach(function(el){if(!el.dataset.rmIcon2){el.dataset.rmIcon2='1';setRmIcon(el)}});
 var nav=document.getElementById('glossyNav');
 if(nav&&!nav.querySelector('[data-go="roadmap"]')){
  var sample=nav.querySelector('.gn-item[data-go]');
  if(sample){
   var item=sample.cloneNode(true);
   item.setAttribute('data-go','roadmap');
   item.removeAttribute('data-sb-hidden');item.style.display='';
   item.classList.remove('active');
   var label=item.querySelector('.gn-label,.gn-title,span:last-child');
   /* clone-এর সব text বদলে শুধু রোডম্যাপ */
   var walker=document.createTreeWalker(item,NodeFilter.SHOW_TEXT),nodes=[];
   while(walker.nextNode())nodes.push(walker.currentNode);
   nodes.forEach(function(n,i){n.textContent=i===nodes.length-1?'রোডম্যাপ':''});
   if(!nodes.length)item.textContent='🗺️ রোডম্যাপ';
   item.title='Preparation Roadmap';setRmIcon(item);
   var anchor=nav.querySelector('.gn-item[data-go="account"]');
   if(anchor&&anchor.parentNode===nav)nav.insertBefore(item,anchor.nextSibling);
   else nav.appendChild(item);
  }
 }
 var rail=document.getElementById('appRail');
 if(rail&&!rail.querySelector('[data-go="roadmap"]')){
  var rs=rail.querySelector('[data-go="home"],[data-go]');
  if(rs){
   var rb=rs.cloneNode(true);
   rb.setAttribute('data-go','roadmap');
   rb.removeAttribute('data-sb-hidden');rb.style.display='';
   rb.classList.remove('active');
   rb.title='রোডম্যাপ';rb.setAttribute('aria-label','রোডম্যাপ');
   var rw=document.createTreeWalker(rb,NodeFilter.SHOW_TEXT),rn=[];
   while(rw.nextNode())rn.push(rw.currentNode);
   rn.forEach(function(n,i){n.textContent=i===0?'🗺️':''});
   var spacer=rail.querySelector('.rail-spacer');
   setRmIcon(rb);
   if(spacer)rail.insertBefore(rb,spacer);else rail.appendChild(rb);
  }
 }
}
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-go="roadmap"]');
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 if(root&&root.style.display!=='none')close();else open();
},true);
injectNav();
if(window.MutationObserver){
 var mo=new MutationObserver(function(){injectNav()});
 mo.observe(document.body,{childList:true,subtree:false});
 setTimeout(function(){mo.disconnect()},15000);
}

/* Guide entry bn+en + NEW badge (guide খুললে badge যাবে) */
try{
 if(typeof window.addGuideFeature==='function'){
  window.addGuideFeature({id:'preparation-roadmap-guide',
  bn:'<h3>🗺️ Preparation Roadmap (নতুন)</h3>'
  +'<p>এত feature-এর মধ্যে কোথা থেকে শুরু করবেন বুঝতে না পারলে এই পথটা ধরুন: <b>সিলেবাস → Written পড়া → MCQ অনুশীলন → Weak Topic → পরীক্ষা → Viva</b>।</p><ol>'
  +'<li>Sidebar-এর <b>রোডম্যাপ</b> খুলুন।</li>'
  +'<li>প্রতিটা ধাপে <b>+ ভিতরের feature</b> চাপলে ওই module-এর বিশেষ feature-গুলো শাখা হয়ে খুলবে — শাখায় চাপলেই সরাসরি ওই feature-এ যাবেন।</li>'
  +'<li><b>▶ শুরু করুন</b> চাপলে ধাপের মূল module খুলবে।</li>'
  +'<li>ধাপ শেষ হলে <b>✓ সম্পন্ন tick</b> দিন, উপরে progress বাড়বে। Tick এই ডিভাইসেই থাকে।</li></ol>',
  en:'<h3>🗺️ Preparation Roadmap (new)</h3>'
  +'<p>If you do not know where to start among so many features, follow this path: <b>Syllabus → Written → MCQ practice → Weak Topic → Exam → Viva</b>.</p><ol>'
  +'<li>Open <b>রোডম্যাপ</b> (Roadmap) in the sidebar.</li>'
  +'<li>Tap <b>+ ভিতরের feature</b> on any step to expand its special inner features as branches — tap a branch to go straight to that feature.</li>'
  +'<li><b>▶ শুরু করুন</b> (Start) opens the step’s main module.</li>'
  +'<li>When a step is done, tap <b>✓ সম্পন্ন tick</b>; progress at the top grows. Ticks stay on this device.</li></ol>'});
 }
 var seen=false;try{seen=localStorage.getItem(GKEY)==='1'}catch(e){}
 if(!seen){
  document.querySelectorAll('[data-go="help"],#helpBtn').forEach(function(b){
   if(!b.querySelector('.rm-newbadge')){
    var s=document.createElement('span');s.className='rm-newbadge';s.textContent='NEW';
    b.appendChild(s);
   }
   b.addEventListener('click',function(){
    try{localStorage.setItem(GKEY,'1')}catch(e){}
    document.querySelectorAll('.rm-newbadge').forEach(function(x){x.remove()});
   },{once:true});
  });
 }
}catch(e){}
})();
