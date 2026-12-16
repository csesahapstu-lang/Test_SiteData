/* 🤖 AI পড়ার পরামর্শ (SUBRATA, 2026-12-16)
   Next Read + ভুলের খাতা + MCQ progress-এর topic হিসাব Gemini-কে পাঠিয়ে
   দুর্বল concept, কেন ভুল হচ্ছে, আজকের সাজানো suggestion percentage অনুযায়ী: ৫০% MCQ + ২৫% written + ২৫% Syllabus Explorer topic, সর্বোচ্চ ৪০টা (২০+১০+১০)। Next Read+ভুলের খাতার weak pool কম হলে মোটও অনুপাতে কমে, যেমন weak ২০ হলে ১০+৫+৫ (SUBRATA 2026-12-16)।
   - প্রতি ১ ঘণ্টায় ১টা request/user, দিনে সর্বোচ্চ ৮টা, ফলাফল cache (itqa_ai_study)।
   - ব্যক্তিগত data যায় না — শুধু topic-এর হিসাব আর ভুল প্রশ্নের লেখা (সর্বোচ্চ ১৫টা)।
   - Gemini না পেলে স্থানীয় হিসাবেই পরামর্শ (label সহ)। */
(function(){
'use strict';
var ENDPOINT='https://csesahapstu-lang-testsitedata-test.vercel.app/api/viva';
var KEY='itqa_ai_study';
function esc(x){return String(x==null?'':x).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function jget(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
function today(){var d=new Date(Date.now()+216e5);return d.toISOString().slice(0,10)} /* ঢাকার দিন */
function mcqs(){return typeof MCQ_DB!=='undefined'&&Array.isArray(MCQ_DB)?MCQ_DB:[]}
function writtens(){try{return typeof DB!=='undefined'&&Array.isArray(DB)?DB:[]}catch(e){return[]}}
function explorerSecs(){return Array.isArray(window.SXP_DATA)?window.SXP_DATA:[]}
/* pure: percentage ভাগ ৫০/২৫/২৫, যোগফল ঠিক থাকে (rounding-এ MCQ আগে) */
function splitCounts(total){total=Math.max(0,Math.round(total));
 var mcq=Math.round(total*0.5),written=Math.round(total*0.25);
 return{total:total,mcq:mcq,written:written,explorer:total-mcq-written}}
/* pure: topic হিসাব + আজকের suggestion (weak pool অনুযায়ী সর্বোচ্চ ৪০, ৫০/২৫/২৫) — simulation-এ যাচাই হয় */
function analyze(list,done,nr,book,written,sections,readMap,expDone){
 written=written||[];sections=sections||[];readMap=readMap||{};expDone=expDone||{};
 var map={};
 list.forEach(function(x){
  var k=x.ch+'|'+(x.chapter||'');
  var o=map[k]||(map[k]={name:x.chapter||'',total:0,attempted:0,correct:0,wrong:0,nr:0,book:0,ids:[]});
  o.total++;o.ids.push(x.id);
  if(done[x.id]===1){o.attempted++;o.correct++}
  else if(done[x.id]===2){o.attempted++;o.wrong++}
  if(nr[x.id])o.nr++;
  if(book[x.id])o.book++;
 });
 var topics=Object.keys(map).map(function(k){var o=map[k];
  o.acc=o.attempted?Math.round(o.correct*100/o.attempted):0;
  o.weakScore=(o.attempted>=3?100-o.acc:30)+o.nr*4+o.book*5+o.wrong*2;
  return o}).sort(function(a,b){return b.weakScore-a.weakScore});
 var weakIds={};Object.keys(nr).forEach(function(id){if(nr[id])weakIds[id]=1});
 Object.keys(book).forEach(function(id){if(book[id])weakIds[id]=1});
 var weakTotal=Object.keys(weakIds).length;
 var counts=splitCounts(Math.min(40,Math.max(4,weakTotal))); /* weak কম হলে অনুপাতে কম, সর্বনিম্ন ৪টা (২+১+১) */
 var byId={};list.forEach(function(x){byId[x.id]=x});
 var picked=[],seen={};
 function take(ids){ids.forEach(function(id){if(picked.length<counts.mcq&&!seen[id]&&byId[id]){seen[id]=1;picked.push(id)}})}
 topics.slice(0,6).forEach(function(o){
  take(o.ids.filter(function(id){return book[id]}));
  take(o.ids.filter(function(id){return nr[id]&&!book[id]}));
  take(o.ids.filter(function(id){return done[id]===2&&!nr[id]}));
 });
 topics.forEach(function(o){take(o.ids.filter(function(id){return !done[id]}))});
 take(list.map(function(x){return x.id}));
 var wrongSample=picked.slice(0,15).map(function(id){var x=byId[id];
  return{topic:x.chapter||'',q:String(x.q||x.question||'').slice(0,180)}})
  .filter(function(s){return s.q});
 /* written (২৫%): দুর্বল অধ্যায়ের অপঠিত আগে */
 var weakCh={};topics.slice(0,6).forEach(function(o){weakCh[o.name]=o.weakScore});
 var wSorted=written.slice().sort(function(a,b){
  var wa=(weakCh[a.chapter]||0)+(readMap[a.id]?0:50),wb=(weakCh[b.chapter]||0)+(readMap[b.id]?0:50);
  return wb-wa});
 var wids=[],wseen={};
 wSorted.forEach(function(x){if(wids.length<counts.written&&x.id!=null&&!wseen[x.id]){wseen[x.id]=1;wids.push(x.id)}});
 /* Explorer topic (২৫%): দুর্বল topic-এর শব্দ মিলিয়ে, অপঠিত আগে */
 var words={};topics.slice(0,6).forEach(function(o){String(o.name).toLowerCase().split(/[^a-z]+/).forEach(function(w){if(w.length>3)words[w]=(words[w]||0)+o.weakScore})});
 var cand=[];
 sections.forEach(function(sec,i){(sec.t||[]).forEach(function(t,j){
  var hay=(sec.h+' '+t.t).toLowerCase(),score=0;
  Object.keys(words).forEach(function(w){if(hay.indexOf(w)>=0)score+=words[w]});
  if(!expDone[i+'.'+j])score+=30;
  cand.push({sec:i,topic:j,title:t.t,section:sec.h,score:score})})});
 cand.sort(function(a,b){return b.score-a.score});
 var expTopics=cand.slice(0,counts.explorer).map(function(c){return{sec:c.sec,topic:c.topic,title:c.title,section:c.section}});
 return{wids:wids,expTopics:expTopics,weakTotal:weakTotal,counts:counts,topics:topics.slice(0,8).map(function(o){
   return{name:o.name,attempted:o.attempted,total:o.total,acc:o.acc,nr:o.nr,book:o.book}}),
  ids:picked,wrongSample:wrongSample,
  attempted:topics.reduce(function(s,o){return s+o.attempted},0)};
}
function localAdvice(a){
 var weak=a.topics.filter(function(t){return t.attempted>=3&&t.acc<70}).slice(0,3);
 return{weakConcepts:weak.map(function(t){return t.name+' ('+t.acc+'%)'}),
  whyWrong:['ভুলের খাতা/Next Read-এ জমা প্রশ্নগুলো আবার ভুল হচ্ছে — concept পরিষ্কার না করে মুখস্থ হচ্ছে সম্ভবত।'],
  advice:'আজকের '+(a.counts?a.counts.total:40)+'টা করুন percentage অনুযায়ী: '+(a.counts?a.counts.mcq:20)+' MCQ (৫০%, আগে ভুলের খাতা, তারপর Next Read), '+(a.counts?a.counts.written:10)+' written (২৫%), '+(a.counts?a.counts.explorer:10)+' Explorer topic (২৫%)।',
  local:true};
}
function cached(){var c=jget(KEY,null);if(!c||c.date!==today())return null;
 if(!c.wids||!c.expTopics||!c.counts){var a=analyze(mcqs(),jget('itqa_mcqdone',{}),jget('itqa_nr',{}),jget('itqa_mistakebook',{}),writtens(),explorerSecs(),(typeof S!=='undefined'&&S.read)||{},jget('itqa_explorer_done',{}));
  c.ids=a.ids;c.wids=a.wids;c.expTopics=a.expTopics;c.counts=a.counts;c.weakTotal=a.weakTotal;
  try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}}
 return c}
var queue=null;
function openQueue(ids){
 if(!ids.length)return;
 queue={};ids.forEach(function(id){queue[id]=1});
 var root=document.getElementById('planRoot');if(root)root.remove();
 if(typeof setMode==='function'&&typeof mcqMode!=='undefined'&&!mcqMode)setMode('mcq');
 var st=document.getElementById('mcqSt');if(st)st.value='all';
 var ch=document.getElementById('mcqCh');if(ch)ch.value='0';
 if(typeof mcqLimit!=='undefined')mcqLimit=Math.max(20,ids.length);
 if(typeof renderMcq==='function')renderMcq();
 var list=document.getElementById('mcqList');
 if(list)list.scrollIntoView({behavior:'smooth',block:'start'});
}
if(typeof mcqFiltered==='function'){
 var _mf=mcqFiltered;
 mcqFiltered=function(){
  var a=_mf.apply(this,arguments);
  if(!queue)return a;
  var order=Object.keys(queue);
  return mcqs().filter(function(x){return queue[x.id]})
   .sort(function(p,q){return order.indexOf(String(p.id))-order.indexOf(String(q.id))});
 };
}
function openWritten(id){
 var x=writtens().filter(function(q){return String(q.id)===String(id)})[0];if(!x)return;
 var root=document.getElementById('planRoot');if(root)root.remove();
 if(typeof setMode==='function')setMode('written');
 var inp=document.getElementById('s');
 if(inp){inp.value=String(x.q||'').slice(0,60);inp.dispatchEvent(new Event('input',{bubbles:true}))}
 if(typeof render==='function')render();
 window.scrollTo({top:0,behavior:'smooth'});
}
function openExplorer(t){
 function go(){
  if(window.SylExplorer)SylExplorer.open();
  setTimeout(function(){
   var inp=document.querySelector('#sxp input[type=search]');
   if(inp){inp.value=t.title;inp.dispatchEvent(new Event('input',{bubbles:true}))}
  },350);
 }
 if(window.SylExplorer)go();
 else{ /* lazy module এখনো load হয়নি — sidebar explorer item চাপের পথ */
  var b=document.querySelector('[data-go="explorer"]');if(b)b.click();setTimeout(go,600);
 }
}
function itemsHTML(c){
 function btn(kind,key,label){return '<button type="button" class="o" data-ai-kind="'+kind+'" data-ai-key="'+esc(key)+'" style="display:block;width:100%;text-align:left;margin:4px 0">'+esc(label)+'</button>'}
 var byId={};mcqs().forEach(function(x){byId[x.id]=x});
 var wBy={};writtens().forEach(function(x){wBy[x.id]=x});
 var h='<h4 style="margin:10px 0 4px">🎯 MCQ — '+(c.ids||[]).length+'টা</h4>'+
  (c.ids||[]).map(function(id,i){var x=byId[id];return btn('mcq',id,(i+1)+'. '+String(x?x.q:id).slice(0,90))}).join('')+
  '<h4 style="margin:10px 0 4px">✍️ Written — '+(c.wids||[]).length+'টা</h4>'+
  (c.wids||[]).map(function(id,i){var x=wBy[id];return btn('written',id,(i+1)+'. '+String(x?x.q:id).slice(0,90))}).join('')+
  '<h4 style="margin:10px 0 4px">🧭 Syllabus Explorer topic — '+(c.expTopics||[]).length+'টা</h4>'+
  (c.expTopics||[]).map(function(t,i){return btn('exp',i,(i+1)+'. '+t.title+' ('+t.section+')')}).join('');
 return h;
}
function cardHTML(){
 var c=cached();
 var h='<div class="card" id="aiStudyCard"><h3>🤖 AI পড়ার পরামর্শ</h3>'+
  '<p class="sub" style="margin:0 0 8px">Next Read ও ভুলের খাতার ভুল বিশ্লেষণ করে দুর্বল concept, কেন ভুল হচ্ছে আর আজকের সাজানো suggestion percentage অনুযায়ী — ৫০% MCQ, ২৫% written, ২৫% Explorer topic, সর্বোচ্চ ৪০টা। Weak প্রশ্ন কম হলে মোটও অনুপাতে কমবে। প্রতি ১ ঘণ্টায় ১ বার, দিনে সর্বোচ্চ ৮ বার, ব্যক্তিগত data যায় না — শুধু topic-এর হিসাব।</p>';
 if(c&&c.result){
  var r=c.result;
  h+='<div style="font-size:13.5px;line-height:1.65">'+
   (r.local?'<p class="sub">Gemini পাওয়া যায়নি — স্থানীয় হিসাবের পরামর্শ।</p>':'')+
   '<b>দুর্বল concept:</b> '+esc((r.weakConcepts||[]).join(' · ')||'—')+'<br>'+
   '<b>কেন ভুল হচ্ছে:</b><ul style="margin:4px 0 4px 18px;padding:0">'+
   (r.whyWrong||[]).map(function(w){return '<li>'+esc(w)+'</li>'}).join('')+'</ul>'+
   '<b>আজকের পরামর্শ:</b> '+esc(r.advice||'')+'</div>'+
   '<p class="sub" style="margin:8px 0 0">📊 আজকের মোট <b>'+((c.counts||{}).total||((c.ids||[]).length+(c.wids||[]).length+(c.expTopics||[]).length))+'টা</b> (weak প্রশ্ন '+(c.weakTotal!=null?c.weakTotal:'—')+'টা): 🎯 MCQ '+(c.ids||[]).length+'টা (৫০%) · ✍️ Written '+(c.wids||[]).length+'টা (২৫%) · 🧭 Explorer '+(c.expTopics||[]).length+'টা (২৫%)</p>'+
   itemsHTML(c)+'<div class="row"><button type="button" class="pri" id="aiStart">▶ '+(c.ids||[]).length+' MCQ একসাথে শুরু করুন</button></div>'+
   '<p class="sub" style="margin:8px 0 0">আজ '+(c.uses||1)+'/৮ বার নেওয়া হয়েছে। '+( (c.uses||1)>=8 ? 'আজকের সীমা শেষ, কাল আবার।' : (Date.now()-(c.ts||0)<3600000 ? 'পরের পরামর্শ '+Math.ceil((3600000-(Date.now()-(c.ts||0)))/60000)+' মিনিট পর নেওয়া যাবে।' : 'এখন নতুন পরামর্শ নেওয়া যাবে।'))+'</p>'+
   (((c.uses||1)<8&&Date.now()-(c.ts||0)>=3600000)?'<div class="row"><button type="button" class="pri" id="aiGen">🤖 নতুন পরামর্শ নিন</button></div><p class="sub" id="aiMsg" style="margin:8px 0 0"></p>':'');
 }else{
  h+='<div class="row"><button type="button" class="pri" id="aiGen">🤖 আজকের পরামর্শ নিন</button></div>'+
   '<p class="sub" id="aiMsg" style="margin:8px 0 0"></p>';
 }
 return h+'</div>';
}
function bindCard(card){
 var gen=card.querySelector('#aiGen');
 if(gen)gen.onclick=function(){
  var msg=card.querySelector('#aiMsg');
  var a=analyze(mcqs(),jget('itqa_mcqdone',{}),jget('itqa_nr',{}),jget('itqa_mistakebook',{}),writtens(),explorerSecs(),(typeof S!=='undefined'&&S.read)||{},jget('itqa_explorer_done',{}));
  if(a.attempted<5){msg.textContent='আগে অন্তত ৫টা MCQ-র উত্তর দিন — তাহলে বিশ্লেষণ অর্থবহ হবে।';return}
  gen.disabled=true;msg.textContent='Gemini বিশ্লেষণ করছে…';
  fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({mode:'study',topics:a.topics,wrongSample:a.wrongSample})})
  .then(function(r){return r.json()})
  .then(function(r){
   var result=(r&&!r.error&&(r.weakConcepts||r.advice))?r:localAdvice(a);
   try{localStorage.setItem(KEY,JSON.stringify({date:today(),ts:Date.now(),uses:((cached()||{}).uses||0)+1,result:result,ids:a.ids,wids:a.wids,expTopics:a.expTopics,counts:a.counts,weakTotal:a.weakTotal}))}catch(e){}
   inject(true);
  })
  .catch(function(){
   try{localStorage.setItem(KEY,JSON.stringify({date:today(),ts:Date.now(),uses:((cached()||{}).uses||0)+1,result:localAdvice(a),ids:a.ids,wids:a.wids,expTopics:a.expTopics,counts:a.counts,weakTotal:a.weakTotal}))}catch(e){}
   inject(true);
  });
 };
 card.querySelectorAll('[data-ai-kind]').forEach(function(b){b.onclick=function(){
  var c=cached();if(!c)return;
  if(b.dataset.aiKind==='mcq')openQueue([b.dataset.aiKey]);
  else if(b.dataset.aiKind==='written')openWritten(b.dataset.aiKey);
  else openExplorer((c.expTopics||[])[+b.dataset.aiKey]||{title:''});
 }});
 var start=card.querySelector('#aiStart');
 if(start)start.onclick=function(){var c=cached();if(c)openQueue(c.ids||[])};
}
function inject(force){
 var root=document.getElementById('planRoot');
 if(!root)return;
 var old=document.getElementById('aiStudyCard');
 if(old&&!force)return;
 var tmp=document.createElement('div');tmp.innerHTML=cardHTML();
 var card=tmp.firstChild;
 if(old)old.replaceWith(card);
 else{
  var anchor=root.querySelector('.sub');
  if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(card,anchor.nextSibling);
  else root.insertBefore(card,root.firstChild);
 }
 bindCard(card);
}
if(window.MutationObserver){
 new MutationObserver(function(){inject(false)})
  .observe(document.body,{childList:true,subtree:true});
}
window.AiStudy={analyze:analyze,localAdvice:localAdvice,splitCounts:splitCounts};
})();
