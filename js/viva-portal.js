/* 🎤 ভাইভা পোর্টাল v3 (SUBRATA, 2026-12-16): নিজের আলাদা section, দুই মোড —
   🎯 সিঙ্গেল ট্রায়াল (একক প্রশ্ন, জমা দিলেই সঙ্গে সঙ্গে মূল্যায়ন) + 🎤 ভাইভা পরীক্ষা
   (দিনে সর্বোচ্চ ২টা test, প্রশ্ন সংখ্যা ১–৫ নিজে বাছাই, default ৫)।
   দিনে মোট মূল্যায়ন pool ৩০টা — single আর test-এর প্রতিটা প্রশ্নই pool থেকে গোনা হয়,
   প্রতি মূল্যায়নের মাঝে ২ মিনিট বিরতি। Gemini ফ্রি ৫০০ request/day-এর মধ্যে রাখতে।
   প্রশ্ন বাছাই: আঁকাআঁকি/diagram-এর প্রশ্ন বাদ, মুখে বুঝিয়ে বলা যায় এমন conceptual প্রশ্ন আগে, chapter ভিন্নতা, দিনে repeat নয়। */
(function(){
'use strict';
var COOLDOWN=120000, DAILY_CAP=30, SINGLE_CAP=15, FULL_CAP=2, FOLLOW_CAP=3, FOLLOW_Q=5, SESSION_Q=5, MAX_REC=120000;
function dayNum(now){return Math.floor(((now==null?Date.now():now)+216e5)/86400000)}
function rateState(now){var s;try{s=JSON.parse(localStorage.getItem('itqa_viva')||'null')}catch(e){}
 if(!s||s.day!==dayNum(now))s={day:dayNum(now),count:0,lastAt:0,single:0,full:0,follow:0,seen:[]};
 if(typeof s.single!=='number')s.single=0;
 if(typeof s.full!=='number')s.full=0;
 if(typeof s.follow!=='number')s.follow=0;
 if(!Array.isArray(s.seen))s.seen=[];
 return s}
function saveState(s){try{localStorage.setItem('itqa_viva',JSON.stringify(s))}catch(e){}return s}
/* mode: 'single' | 'full'; sessionCounted=true হলে চলতি full session ইতিমধ্যে গোনা হয়েছে।
   Single trial-এ উত্তর জমা দিলেই তখনই মূল্যায়ন, তবে পরের মূল্যায়ন ২ মিনিট পরে (countdown দেখায়)।
   Full viva-তেও প্রশ্নের মাঝে ২ মিনিট বিরতি থাকে, সবই ৩০ pool থেকে গোনা হয়। */
function canAttend(now,mode,sessionCounted){var s=rateState(now);
 var base={count:s.count,single:s.single,full:s.full,follow:s.follow,
  poolLeft:Math.max(0,DAILY_CAP-s.count),singleLeft:Math.max(0,SINGLE_CAP-s.single),
  fullLeft:Math.max(0,FULL_CAP-s.full),followLeft:Math.max(0,FOLLOW_CAP-s.follow)};
 if(s.count>=DAILY_CAP)return Object.assign({ok:false,reason:'daily',wait:0},base);
 if(mode==='single'&&s.single>=SINGLE_CAP)return Object.assign({ok:false,reason:'single-daily',wait:0},base);
 if(mode==='full'&&!sessionCounted&&s.full>=FULL_CAP)return Object.assign({ok:false,reason:'full-daily',wait:0},base);
 if(mode==='follow'&&!sessionCounted&&s.follow>=FOLLOW_CAP)return Object.assign({ok:false,reason:'follow-daily',wait:0},base);
 var wait=s.lastAt+COOLDOWN-now;
 if(wait>0)return Object.assign({ok:false,reason:'cooldown',wait:wait},base)
 return Object.assign({ok:true,wait:0},base)}
/* countSession=true শুধু full session-এর প্রথম মূল্যায়নে — session তখনই গোনা হয় */
function markAttend(now,mode,countSession,qid){var s=rateState(now);
 s.count++;s.lastAt=now;
 if(mode==='single')s.single++;
 if(mode==='full'&&countSession)s.full++;
 if(mode==='follow'&&countSession)s.follow++;
 if(qid!=null&&s.seen.indexOf(qid)<0)s.seen.push(qid);
 return saveState(s)}
function markSeen(qids){var s=rateState(Date.now()),changed=false;
 (qids||[]).forEach(function(id){if(id!=null&&s.seen.indexOf(id)<0){s.seen.push(id);changed=true}});
 if(changed)saveState(s);return s}
/* ---------- প্রশ্নের মান: ভাইভায় মুখে বলা যায় কিনা ---------- */
function plainText(x){return String(x==null?'':x).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()}
/* আঁকা/diagram/figure/table-আঁকার প্রশ্ন — ভাইভা বোর্ডে হয় না, বাদ */
var DRAW_RE=/(diagram|draw|sketch|figure|fig\.|flowchart|block diagram|circuit diagram|truth table|plot (a|the)|graph (of|paper)|waveform|illustrate with|with (a )?(neat )?diagram|construct (a|the)|design (a|the) circuit|চিত্র|আঁক|অঙ্কন|ডায়াগ্রাম|নকশা|রেখাচিত্র|প্রবাহচিত্র|ছক|সারণি|গ্রাফ)/i;
var IMG_RE=/(<img|image|picture|ছবি)/i;
/* মুখে বুঝিয়ে বলার মতো conceptual প্রশ্নের লক্ষণ */
var CONCEPT_RE=/(কী|কেন|কিভাবে|কীভাবে|ব্যাখ্যা|পার্থক্য|সুবিধা|অসুবিধা|বলতে কী বোঝ|সংজ্ঞা|বৈশিষ্ট্য|কারণ|ভূমিকা|গুরুত্ব|what|why|how|explain|difference|advantage|disadvantage|define|describe|discuss|meaning|purpose|role of|features)/i;
function isVivaSuitable(x){
 if(!x||!x.q||!x.a)return false;
 var q=plainText(x.q),a=plainText(x.a);
 if(q.length<15||a.length<40)return false;
 if(DRAW_RE.test(q)||IMG_RE.test(String(x.q)))return false;
 if(/(diagram|draw|sketch|চিত্র|আঁক)/i.test(a.slice(0,200)))return false;
 return true}
function conceptScore(x){var q=plainText(x.q),s=0;
 if(CONCEPT_RE.test(q))s+=2;
 if(q.length>=30&&q.length<=260)s+=1;
 if(plainText(x.a).length>=120)s+=1;
 return s}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
/* pool থেকে nটা: suitable, আজকের seen বাদ, chapter round-robin ভিন্নতা, conceptual আগে */
function pickFrom(pool,n,seenIds){
 var seen={};(seenIds||[]).forEach(function(id){seen[id]=1});
 var suitable=(pool||[]).filter(isVivaSuitable);
 var fresh=suitable.filter(function(x){return !seen[x.id||x.q]});
 var cand=fresh.length>=n?fresh:suitable;
 shuffle(cand);
 cand.sort(function(a,b){return conceptScore(b)-conceptScore(a)});
 var byCh={},order=[];
 cand.forEach(function(x){var c=x.chapter||'—';
  if(!byCh[c]){byCh[c]=[];order.push(c)}byCh[c].push(x)});
 shuffle(order);
 var out=[],used={};
 while(out.length<n){
  var progressed=false;
  for(var i=0;i<order.length&&out.length<n;i++){
   var list=byCh[order[i]];
   while(list.length&&used[list[0].id||list[0].q])list.shift();
   if(list.length){var x=list.shift();used[x.id||x.q]=1;out.push(x);progressed=true}}
  if(!progressed)break}
 return out}
/* Follow-up: আগের উত্তরের মূল্যায়ন দেখে পরের প্রশ্ন — ঠিক হলে একই chapter-এ গভীরে,
   ভুল/দুর্বল হলে একই chapter-এর সহজ conceptual প্রশ্নে দুর্বল জায়গাটা probe। */
function pickAdaptive(pool,prevQ,result,seenIds){
 var seen={};(seenIds||[]).forEach(function(id){seen[id]=1});
 var cand=(pool||[]).filter(isVivaSuitable).filter(function(x){return !seen[x.id||x.q]});
 if(!cand.length)cand=(pool||[]).filter(isVivaSuitable);
 if(!cand.length)return null;
 var score=result&&typeof result.score==='number'?result.score:0;
 var same=cand.filter(function(x){return prevQ&&x.chapter&&x.chapter===prevQ.chapter});
 var list=same.length?same:cand;
 shuffle(list);
 if(score>=7)list.sort(function(a,b){return (conceptScore(b)*100+plainText(b.a).length)-(conceptScore(a)*100+plainText(a.a).length)});
 else if(score<=5)list.sort(function(a,b){return (plainText(a.q).length+plainText(a.a).length/3)-(plainText(b.q).length+plainText(b.a).length/3)});
 else list.sort(function(a,b){return conceptScore(b)-conceptScore(a)});
 return list[0]}
function demoScore(text,model){
 var words={};String(model||'').toLowerCase().split(/[^a-z0-9\u0980-\u09FF]+/).forEach(function(w){if(w.length>3)words[w]=1});
 var keys=Object.keys(words),hit=0,t=String(text||'').toLowerCase();
 keys.forEach(function(w){if(t.indexOf(w)>-1)hit++});
 var pct=keys.length?hit/keys.length:0;
 return{score:Math.max(0,Math.min(10,Math.round(pct*14))),demo:true,
  correct:hit?['কিছু মূল শব্দ মিলেছে (demo হিসাব)']:[],
  missing:['আসল Gemini মূল্যায়ন সংযোগ বাকি — এটা শুধু demo keyword হিসাব'],
  feedback:'Demo মূল্যায়ন: model উত্তরের মূল শব্দের সঙ্গে মিল দেখে নম্বর। Gemini সংযোগ হলে বাংলা voice শুনে সত্যিকারের মূল্যায়ন হবে।'}}
if(typeof document==='undefined'){if(typeof module!=='undefined'&&module.exports)module.exports={canAttend:canAttend,markAttend:markAttend,rateState:rateState,demoScore:demoScore,isVivaSuitable:isVivaSuitable,pickFrom:pickFrom,pickAdaptive:pickAdaptive,COOLDOWN:COOLDOWN,DAILY_CAP:DAILY_CAP,SINGLE_CAP:SINGLE_CAP,FULL_CAP:FULL_CAP,FOLLOW_CAP:FOLLOW_CAP,FOLLOW_Q:FOLLOW_Q,SESSION_Q:SESSION_Q};return}
function bn(n){return String(n).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'[+d]})}
function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function strip(x){var d=document.createElement('div');d.innerHTML=String(x||'');return d.textContent||''}
function en(){return typeof LANG!=='undefined'&&LANG==='en'}
var DEFAULT_PROXY='https://csesahapstu-lang-testsitedata-test.vercel.app/api/viva';
function proxyUrl(){try{return localStorage.getItem('turingVivaProxy')||DEFAULT_PROXY}catch(e){return DEFAULT_PROXY}}
var ov=null,tick=null,rec=null,chunks=[],stream=null,recStart=0;
function stopRec(){if(rec&&rec.state!=='inactive')try{rec.stop()}catch(e){}
 if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}}
function close(){if(tick){clearInterval(tick);tick=null}stopRec();if(ov){ov.remove();ov=null}}
function open(title,html){close();ov=document.createElement('div');
 ov.style.cssText='position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:18px 10px';
 ov.innerHTML='<div style="background:var(--card,#fff);color:var(--fg,#111);border-radius:16px;max-width:640px;width:100%;padding:18px">'+
 '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">'+esc(title)+'</b>'+
 '<button type="button" id="vpX" style="border:none;background:none;font-size:20px;cursor:pointer;color:inherit">✕</button></div>'+
 '<div id="vpBody" style="margin-top:10px;line-height:1.65">'+html+'</div></div>';
 document.body.appendChild(ov);ov.querySelector('#vpX').onclick=close;
 ov.onclick=function(e){if(e.target===ov)close()};
 return ov.querySelector('#vpBody')}
function pickQuestions(n){var pool=(typeof DB!=='undefined'&&Array.isArray(DB)?DB:[]);
 var out=pickFrom(pool,n,rateState(Date.now()).seen);
 markSeen(out.map(function(x){return x.id||x.q}));
 return out}
function fmtWait(ms){var s=Math.ceil(ms/1000);return bn(Math.floor(s/60))+':'+bn(('0'+(s%60)).slice(-2))}
function openPortal(startMode){
 var body=open(en()?'🎤 Viva Portal':'🎤 ভাইভা পোর্টাল','<div id="vpMain"></div>');
 var main=body.querySelector('#vpMain');
 var mode=null,qs=[],idx=0,results=[],audioBlob=null,sessionCounted=false;
 function settingsHtml(){var p=proxyUrl();
  return '<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">⚙️ Gemini সংযোগ '+(p?'✅':'⚠️ বাকি')+'</summary>'+
  (p?'<p style="font-size:13px">Gemini সংযুক্ত ✅ (default server)। বদলাতে নতুন URL বসান।</p>':'<p style="font-size:13px">⚠️ <b>Gemini সংযোগ বাকি</b> — এখন demo মূল্যায়ন চলবে (আসল AI না)। API key কখনো এই app-এ বসাবেন না, শুধু server-এর secret-এ থাকবে।</p>')+
  '<input id="vpProxy" placeholder="https://…" value="'+esc(p)+'" style="width:100%;padding:9px;border:1.5px solid var(--border,#ccc);border-radius:10px;background:var(--bg,#fff);color:inherit">'+
  '<button type="button" id="vpSaveProxy" style="margin-top:7px;padding:8px 14px;border-radius:10px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">সংরক্ষণ</button></details>'}
 function bindSettings(){var b=main.querySelector('#vpSaveProxy');if(b)b.onclick=function(){
   try{localStorage.setItem('turingVivaProxy',main.querySelector('#vpProxy').value.trim())}catch(e){}render()}}
 function counterLine(g){return 'আজ বাকি <b>'+bn(g.poolLeft)+'/'+bn(DAILY_CAP)+'</b> মূল্যায়ন'+
  ' · 🎯 সিঙ্গেল বাকি '+bn(g.singleLeft)+'/'+bn(SINGLE_CAP)+'টা · 🔁 follow-up session বাকি '+bn(g.followLeft)+'/'+bn(FOLLOW_CAP)+'টা · 🎤 test বাকি '+bn(g.fullLeft)+'/'+bn(FULL_CAP)+'টা'}
 function backBtn(){return '<button type="button" id="vpBack" style="padding:11px 18px;border-radius:11px;border:1.5px solid var(--border,#ccc);background:none;color:inherit;font-weight:700;cursor:pointer">← মোড বাছাই</button>'}
 function bindBack(){var b=main.querySelector('#vpBack');if(b)b.onclick=function(){mode=null;render()}}
 function renderModes(){
  if(tick){clearInterval(tick);tick=null}
  var g=canAttend(Date.now());
  var btn=function(id,label,disabled){return '<button type="button" id="'+id+'" '+(disabled?'disabled':'')+
   ' style="padding:11px 18px;border-radius:11px;border:none;background:'+(disabled?'#9ca3af':'var(--accent,#2563eb)')+';color:#fff;font-weight:800;cursor:'+(disabled?'default':'pointer')+'">'+label+'</button>'};
  main.innerHTML='<div style="color:var(--mut,#666);font-size:13px">'+counterLine(g)+'</div>'+
   '<div style="border:1.5px solid var(--border,#ccc);border-radius:14px;padding:13px;margin-top:10px">'+
   '<b>🎯 সিঙ্গেল ট্রায়াল</b><p style="font-size:13.5px;margin:5px 0 9px">একটা প্রশ্ন, উত্তর জমা দিলেই <b>সঙ্গে সঙ্গে মূল্যায়ন</b> — পুরো পরীক্ষায় বসতে হবে না। পরের মূল্যায়ন <b>২ মিনিট পরে</b> (countdown দেখাবে)। দিনে সর্বোচ্চ <b>'+bn(SINGLE_CAP)+'টা single</b> — আজ বাকি <b>'+bn(g.singleLeft)+'টা</b>। প্রতিটা আজকের মোট <b>'+bn(DAILY_CAP)+' pool</b> থেকেও ১টা গোনা হয়।</p>'+
   btn('vpSingle','একটা প্রশ্ন নিন',g.poolLeft<=0||g.singleLeft<=0)+'</div>'+
   '<div style="border:1.5px solid var(--border,#ccc);border-radius:14px;padding:13px;margin-top:10px">'+
   '<b>🔁 Follow-up ভাইভা</b><p style="font-size:13.5px;margin:5px 0 9px">আসল board-এর মতো ধারাবাহিক: দিনে সর্বোচ্চ <b>'+bn(FOLLOW_CAP)+'টা session</b>, প্রতিটা <b>'+bn(FOLLOW_Q)+' প্রশ্নের</b> — আজ বাকি <b>'+bn(g.followLeft)+'টা session</b>। ঠিক বললে পরের প্রশ্ন একই topic-এ <b>গভীরে</b> যাবে, ভুল বললে <b>দুর্বল জায়গাটাই</b> আবার ধরবে। শেষে শক্ত/দুর্বল topic আর পরের পড়ার report। প্রতিটা প্রশ্ন মোট '+bn(DAILY_CAP)+' pool থেকে গোনা হয়, মাঝে <b>২ মিনিট বিরতি</b>।</p>'+
   btn('vpFollow','Follow-up session শুরু',g.followLeft<=0||g.poolLeft<=0)+'</div>'+
   '<div style="border:1.5px solid var(--border,#ccc);border-radius:14px;padding:13px;margin-top:10px">'+
   '<b>🎤 ভাইভা পরীক্ষা</b><p style="font-size:13.5px;margin:5px 0 9px">দিনে সর্বোচ্চ <b>'+bn(FULL_CAP)+'টা test</b> — আজ বাকি <b>'+bn(g.fullLeft)+'টা</b>। প্রশ্ন সংখ্যা নিজে বাছুন (<b>সর্বোচ্চ '+bn(SESSION_Q)+'টা</b>), প্রশ্নের মাঝে <b>২ মিনিট বিরতি</b>। প্রতিটা প্রশ্ন মোট '+bn(DAILY_CAP)+' pool থেকে গোনা হয়।</p>'+
   '<label style="font-size:13.5px;font-weight:700">প্রশ্ন সংখ্যা: <select id="vpQCount" style="padding:8px;border:1.5px solid var(--border,#ccc);border-radius:9px;background:var(--bg,#fff);color:inherit;font-weight:800">'+
   [1,2,3,4,5].map(function(n){return '<option value="'+n+'"'+(n===SESSION_Q?' selected':'')+'>'+bn(n)+'টা</option>'}).join('')+'</select></label> '+
   btn('vpFull','ভাইভা পরীক্ষা শুরু',g.fullLeft<=0||g.poolLeft<=0)+'<div id="vpFullMsg" style="font-size:13px;margin-top:6px"></div></div>'+
   '<p style="font-size:13px;color:var(--mut,#666)">প্রশ্ন আসবে মুখে বুঝিয়ে বলা যায় এমন conceptual ধরনের — আঁকাআঁকি/diagram-এর প্রশ্ন আসবে না, topic-ও ভিন্ন ভিন্ন থাকবে। দিনে মোট '+bn(DAILY_CAP)+'টা মূল্যায়ন (single + test মিলিয়ে), যাতে Gemini-এর দিনে ৫০০ request-এর মধ্যে সবাই সুযোগ পায়।</p>'+
   settingsHtml();
  bindSettings();
  var sb=main.querySelector('#vpSingle');if(sb)sb.onclick=function(){startSession('single')};
  var fob=main.querySelector('#vpFollow');if(fob)fob.onclick=function(){startSession('follow')};
  var fb=main.querySelector('#vpFull');if(fb)fb.onclick=function(){
   var n=parseInt((main.querySelector('#vpQCount')||{}).value||SESSION_Q,10);
   if(!(n>=1&&n<=SESSION_Q))n=SESSION_Q;
   var gg=canAttend(Date.now());
   if(n>gg.poolLeft){var m=main.querySelector('#vpFullMsg');
    if(m)m.innerHTML='⚠️ আজ pool-এ বাকি মাত্র '+bn(gg.poolLeft)+'টা — প্রশ্ন সংখ্যা কমিয়ে বাছুন।';return}
   startSession('full',n)};
 }
 function startSession(m,n){mode=m;idx=0;results=[];sessionCounted=false;
  qs=pickQuestions(m==='single'||m==='follow'?1:Math.max(1,Math.min(SESSION_Q,n||SESSION_Q)));render()}
 function render(){
  if(tick){clearInterval(tick);tick=null}
  if(!mode){renderModes();return}
  if(!qs.length){main.innerHTML='<p>'+(en()?'Questions are still loading — try again in a moment.':'প্রশ্ন লোড হচ্ছে — একটু পরে আবার চেষ্টা করুন।')+'</p>'+backBtn()+settingsHtml();
   bindSettings();bindBack();return}
  if(idx>=qs.length||(mode==='follow'&&idx>=FOLLOW_Q)){var tot=results.reduce(function(a,r){return a+(r.score||0)},0);
   var g=canAttend(Date.now());
   var followReport='';
   if(mode==='follow'){var strong=[],weak=[],miss=[];
    results.forEach(function(r,i){var ch=qs[i]&&qs[i].chapter||'—';
     if(r.score>=7&&strong.indexOf(ch)<0)strong.push(ch);
     if(r.score<=5&&weak.indexOf(ch)<0)weak.push(ch);
     (r.missing||[]).forEach(function(m){if(miss.indexOf(m)<0)miss.push(m)})});
    followReport='<div style="border:1.5px solid var(--border,#ccc);border-radius:13px;padding:12px;margin:10px 0">'+
     '<b>📊 Follow-up report</b>'+
     '<p>💪 শক্ত topic: '+(strong.length?strong.map(esc).join(' · '):'এখনো স্পষ্ট নয়')+'</p>'+
     '<p>📌 দুর্বল topic: '+(weak.length?weak.map(esc).join(' · '):'বড় দুর্বলতা ধরা পড়েনি')+'</p>'+
     (miss.length?'<p>বাদ যাওয়া point: '+miss.slice(0,6).map(esc).join(' · ')+'</p>':'')+
     '<p>➡️ পরের পড়া: '+(weak.length?weak.map(esc).join(' · ')+' chapter-এর written প্রশ্ন আবার পড়ুন, তারপর follow-up দিন।':'আরো গভীর conceptual প্রশ্নে অনুশীলন করুন।')+'</p></div>'}
   main.innerHTML='<p style="font-size:19px"><b>'+(mode==='single'?'🎯 সিঙ্গেল ট্রায়াল শেষ: ':mode==='follow'?'🔁 Follow-up ভাইভা শেষ: ':'🎓 ভাইভা পরীক্ষা শেষ: ')+bn(tot)+'/'+bn(results.length*10)+'</b></p>'+followReport+
   results.map(function(r,i){return '<p>'+bn(i+1)+'. '+esc(strip(qs[i].q).slice(0,80))+' — <b>'+bn(r.score)+'/১০</b>'+(r.demo?' (demo)':'')+'</p>'}).join('')+
   '<div style="color:var(--mut,#666);font-size:13px">'+counterLine(g)+'</div>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+
   (mode==='single'&&g.poolLeft>0&&g.singleLeft>0?'<button type="button" id="vpAgain" style="padding:11px 18px;border-radius:11px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">আরেকটা single প্রশ্ন</button>':'')+
   backBtn()+'</div>'+settingsHtml();
   bindSettings();bindBack();
   var ag=main.querySelector('#vpAgain');if(ag)ag.onclick=function(){startSession('single')};
   return}
  var gate=canAttend(Date.now(),mode,sessionCounted),q=qs[idx];
  var head='<div style="color:var(--mut,#666);font-size:13px">'+(mode==='single'?'🎯 সিঙ্গেল ট্রায়াল':mode==='follow'?'🔁 Follow-up ভাইভা · প্রশ্ন '+bn(idx+1)+'/'+bn(FOLLOW_Q):'🎤 ভাইভা পরীক্ষা · প্রশ্ন '+bn(idx+1)+'/'+bn(qs.length))+
   ' · '+esc(q.chapter||'')+'<br>'+counterLine(gate)+'</div>';
  if(!gate.ok){
   var msg;
   if(gate.reason==='cooldown')msg='<p>⏳ পরের '+(mode==='single'?'single প্রশ্ন':'প্রশ্ন')+' শুরু করা যাবে <b id="vpWait">'+fmtWait(gate.wait)+'</b> পরে। প্রতি ২ মিনিটে একটা করে মূল্যায়ন — যাতে দিনে ৫০০ Gemini request-এর মধ্যে সবাই সুযোগ পায়।</p>';
   else if(gate.reason==='single-daily')msg='<p>⛔ আজকের '+bn(SINGLE_CAP)+'টা সিঙ্গেল ট্রায়াল শেষ। Pool-এ বাকি থাকলে follow-up বা ভাইভা test দিতে পারেন।</p>';
   else if(gate.reason==='follow-daily')msg='<p>⛔ আজকের '+bn(FOLLOW_CAP)+'টা follow-up session শেষ। কাল আবার আসুন।</p>';
   else if(gate.reason==='full-daily')msg='<p>⛔ আজকের '+bn(FULL_CAP)+'টা ভাইভা test শেষ। Pool-এ বাকি থাকলে সিঙ্গেল ট্রায়াল দিতে পারেন, নাহলে কাল আবার আসুন।</p>';
   else msg='<p>⛔ আজকের মোট '+bn(DAILY_CAP)+'টা মূল্যায়ন শেষ। Gemini-এর দিনে ৫০০ request সবার জন্য বাঁচাতে এই সীমা। কাল আবার আসুন।</p>';
   main.innerHTML=head+msg+backBtn()+settingsHtml();
   bindSettings();bindBack();
   if(gate.reason==='cooldown')tick=setInterval(function(){var gg=canAttend(Date.now(),mode,sessionCounted),w=main.querySelector('#vpWait');
    if(gg.ok){if(window.TuringNotify)TuringNotify('🎤 ভাইভা ready','পরের মূল্যায়ন এখন দেওয়া যাবে।','viva');render()}
    else if(w)w.textContent=fmtWait(gg.wait)},1000);
   return}
  audioBlob=null;
  main.innerHTML=head+'<p><b>'+esc(strip(q.q))+'</b></p>'+
   '<p style="font-size:13px;color:var(--mut,#666)">🎙 বাংলায় voice-এ উত্তর বলুন (সর্বোচ্চ ২ মিনিট), অথবা নিচে লিখুন। '+(mode==='single'?'জমা দিলেই সঙ্গে সঙ্গে '+(proxyUrl()?'Gemini':'demo')+' মূল্যায়ন দেখতে পাবেন, পরের single ২ মিনিট পর।':'জমা দিলে '+(proxyUrl()?'Gemini':'demo')+' মূল্যায়ন হবে, পরের প্রশ্ন ২ মিনিট পর।')+'</p>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="vpRec" style="padding:10px 16px;border-radius:11px;border:none;background:#dc2626;color:#fff;font-weight:800;cursor:pointer">🎙 রেকর্ড শুরু</button>'+
   '<span id="vpRecMsg"></span></div><div id="vpPlay"></div>'+
   '<textarea id="vpText" rows="3" placeholder="অথবা এখানে বাংলায় উত্তর লিখুন…" style="width:100%;margin-top:10px;padding:10px;border:1.5px solid var(--border,#ccc);border-radius:11px;background:var(--bg,#fff);color:inherit"></textarea>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px"><button type="button" id="vpSubmit" style="padding:11px 18px;border-radius:11px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">✔ উত্তর জমা দিন</button>'+
   '<button type="button" id="vpSkip" style="padding:11px 16px;border-radius:11px;border:1.5px solid var(--border,#ccc);background:none;color:inherit;font-weight:700;cursor:pointer">প্রশ্ন বদলান</button></div>'+
   '<div id="vpMsg"></div>'+settingsHtml();
  bindSettings();
  main.querySelector('#vpSkip').onclick=function(){
   var repl=pickQuestions(1);
   if(repl.length){qs[idx]=repl[0];render()}
   else main.querySelector('#vpMsg').innerHTML='<p>বদলি প্রশ্ন পাওয়া যাচ্ছে না।</p>'};
  var recBtn=main.querySelector('#vpRec'),recMsg=main.querySelector('#vpRecMsg');
  recBtn.onclick=function(){
   if(rec&&rec.state==='recording'){stopRec();return}
   if(!navigator.mediaDevices||!window.MediaRecorder){recMsg.textContent='⚠️ এই browser/app-এ রেকর্ড চলে না — নিচে লিখে উত্তর দিন। App-এ mic-এর জন্য নতুন APK লাগতে পারে।';return}
   /* Mic permission শুধু এই record বাটনে চাপ দিলেই চাওয়া হয় — load/module খোলায় কখনো নয় (SUBRATA, 2026-12-16)। Recording শেষে track বন্ধ। */
   navigator.mediaDevices.getUserMedia({audio:true}).then(function(st){
    stream=st;chunks=[];rec=new MediaRecorder(st);
    rec.ondataavailable=function(e){if(e.data.size)chunks.push(e.data)};
    rec.onstop=function(){audioBlob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});
     recBtn.textContent='🎙 আবার রেকর্ড';recMsg.textContent='✅ রেকর্ড হয়েছে';
     main.querySelector('#vpPlay').innerHTML='<audio controls src="'+URL.createObjectURL(audioBlob)+'" style="width:100%;margin-top:8px"></audio>';
     if(stream){stream.getTracks().forEach(function(t){t.stop()});stream=null}};
    rec.start();recStart=Date.now();recBtn.textContent='⏹ থামান';
    recMsg.textContent='🔴 রেকর্ড হচ্ছে…';
    setTimeout(function(){if(rec&&rec.state==='recording')stopRec()},MAX_REC);
   }).catch(function(){recMsg.textContent='⚠️ Mic permission পাওয়া যায়নি — permission দিন, অথবা নিচে লিখে উত্তর দিন। App-এ mic চালাতে নতুন APK-তে permission লাগতে পারে।'})};
  main.querySelector('#vpSubmit').onclick=function(){
   var typed=main.querySelector('#vpText').value.trim(),msg=main.querySelector('#vpMsg');
   if(!audioBlob&&!typed){msg.innerHTML='<p>আগে রেকর্ড করুন অথবা উত্তর লিখুন।</p>';return}
   var g=canAttend(Date.now(),mode,sessionCounted);if(!g.ok){render();return}
   markAttend(Date.now(),mode,(mode==='full'||mode==='follow')&&!sessionCounted,q.id||q.q);
   if(mode==='full'||mode==='follow')sessionCounted=true;
   msg.innerHTML='<p>⏳ মূল্যায়ন হচ্ছে…</p>';
   evaluate(q,audioBlob,typed).then(function(r){
    results[idx]=r;saveHistory(q,r,mode);
    msg.innerHTML='<div style="border:1.5px solid var(--border,#ccc);border-radius:13px;padding:12px;margin-top:10px">'+
     '<b style="font-size:17px">'+(r.demo?'🧪 Demo নম্বর: ':'🎓 নম্বর: ')+bn(r.score)+'/১০</b>'+
     (r.correct&&r.correct.length?'<p>✅ ঠিক বলেছেন: '+r.correct.map(esc).join(' · ')+'</p>':'')+
     (r.missing&&r.missing.length?'<p>📌 বাদ গেছে: '+r.missing.map(esc).join(' · ')+'</p>':'')+
     '<p>'+esc(r.feedback||'')+'</p></div>'+
     '<button type="button" id="vpNext" style="margin-top:10px;padding:11px 18px;border-radius:11px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">'+((mode==='follow'?idx+1>=FOLLOW_Q:idx+1>=qs.length)?'ফলাফল দেখুন':'পরের প্রশ্ন →')+'</button>';
    msg.querySelector('#vpNext').onclick=function(){
     if(mode==='follow'&&idx+1<FOLLOW_Q){
      var pool=(typeof DB!=='undefined'&&Array.isArray(DB)?DB:[]);
      var nxt=pickAdaptive(pool,q,r,rateState(Date.now()).seen);
      if(nxt){qs[idx+1]=nxt;markSeen([nxt.id||nxt.q])}
      else{idx=FOLLOW_Q;render();return}}
     idx++;render()};
   }).catch(function(e){msg.innerHTML='<p>⚠️ মূল্যায়ন হয়নি: '+esc(e.message||e)+' — ২ মিনিট পর আবার চেষ্টা করুন।'+'</p>'});
  };
 }
 function evaluate(q,blob,typed){
  var url=proxyUrl(),model=strip(q.a).slice(0,4000);
  if(!url)return Promise.resolve(demoScore(typed,model));
  function send(audioB64,mime){
   return fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({question:strip(q.q),modelAnswer:model,audioBase64:audioB64||'',mimeType:mime||'',typedText:typed||''})})
   .then(function(r){if(!r.ok)throw new Error('proxy '+r.status);return r.json()})}
  if(!blob)return send('','');
  return new Promise(function(res,rej){var fr=new FileReader();
   fr.onload=function(){send(String(fr.result).split(',')[1]||'',blob.type).then(res,rej)};
   fr.onerror=rej;fr.readAsDataURL(blob)});
 }
 if(startMode==='single'||startMode==='full'||startMode==='follow')startSession(startMode);else render();
}
function cardHtml(id,title,desc,btnId,btnLabel,countId){
 return '<div id="'+id+'" style="flex:1 1 240px;padding:12px;border:1.5px solid var(--border,#ccc);border-radius:14px;background:var(--card,#fff)">'+
 '<b>'+title+'</b><div style="color:var(--mut,#666);font-size:13px;margin:5px 0 9px;line-height:1.6">'+desc+'<br><span id="'+countId+'"></span></div>'+
 '<button type="button" id="'+btnId+'" style="padding:9px 15px;border-radius:10px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">'+btnLabel+'</button></div>'}
function refreshCards(){
 var g=canAttend(Date.now()),s=rateState(Date.now());
 var wait=s.lastAt+COOLDOWN-Date.now();
 var waitTxt=wait>0?' · ⏳ পরের মূল্যায়ন '+fmtWait(wait)+' পরে':'';
 var sc=document.getElementById('vivaSingleCount'),fc=document.getElementById('vivaFullCount'),foc=document.getElementById('vivaFollowCount');
 if(sc)sc.textContent='সিঙ্গেল বাকি '+bn(g.singleLeft)+'/'+bn(SINGLE_CAP)+'টা · pool বাকি '+bn(g.poolLeft)+'/'+bn(DAILY_CAP)+waitTxt;
 if(foc)foc.textContent='Session বাকি '+bn(g.followLeft)+'/'+bn(FOLLOW_CAP)+'টা · pool বাকি '+bn(g.poolLeft)+'/'+bn(DAILY_CAP)+waitTxt;
 if(fc)fc.textContent='আজ test বাকি '+bn(g.fullLeft)+'/'+bn(FULL_CAP)+'টা · pool বাকি '+bn(g.poolLeft)+'/'+bn(DAILY_CAP)+waitTxt;
 var sb=document.getElementById('vivaSingleOpen'),fb=document.getElementById('vivaFullOpen'),fob=document.getElementById('vivaFollowOpen');
 if(sb){var sd=g.poolLeft<=0||g.singleLeft<=0;sb.disabled=sd;sb.style.background=sd?'#9ca3af':'var(--accent,#2563eb)'}
 if(fob){var fod=g.poolLeft<=0||g.followLeft<=0;fob.disabled=fod;fob.style.background=fod?'#9ca3af':'var(--accent,#2563eb)'}
 if(fb){var fd=g.fullLeft<=0||g.poolLeft<=0;fb.disabled=fd;fb.style.background=fd?'#9ca3af':'var(--accent,#2563eb)'}
}

/* ---------- ভাইভা ইতিহাস: শুধু summary, Firebase-এ সর্বোচ্চ ৭ দিন ----------
   রাখা হয় শুধু {প্রশ্ন, chapter, missing point, mark, mode, তারিখ} —
   audio বা পুরো উত্তর/transcript কখনো রাখা হয় না। ৭ দিন পর expire,
   ইতিহাস খুললেই মেয়াদ শেষগুলো delete হয়ে যায়। নিজের
   users/{uid}/vivaHistory — বিদ্যমান rules-এই চলে, নতুন rules লাগে না। */
var HIST_DAYS=7, histCache=null;
function cloud(){var C=window.ITQA_CLOUD;return C&&C.ready&&C.M&&C.fdb&&C.uid?C:null}
function histCol(C){return C.M.fs.collection(C.fdb,'users',C.uid,'vivaHistory')}
function saveHistory(q,r,m){
 var C=cloud();if(!C)return;
 var F=C.M.fs,now=Date.now();
 F.addDoc(histCol(C),{
  q:strip(q.q).slice(0,500),chapter:String(q.chapter||'').slice(0,80),
  missing:(r.missing||[]).slice(0,8).map(function(x){return String(x).slice(0,200)}),
  score:typeof r.score==='number'?r.score:0,mode:m,demo:!!r.demo,
  at:F.Timestamp.fromMillis(now),
  expireAt:F.Timestamp.fromMillis(now+HIST_DAYS*86400000)
 }).then(function(){histCache=null}).catch(function(){});
}
function loadHistory(cb){
 var C=cloud();
 if(!C){cb(null,'login');return}
 if(histCache){cb(histCache);return}
 var F=C.M.fs;
 var qq=F.query(histCol(C),F.orderBy('at','desc'),F.limit(100));
 F.getDocs(qq).then(function(snap){
  var now=Date.now(),items=[],jobs=[];
  snap.forEach(function(d){var x=d.data()||{};
   var exp=x.expireAt&&x.expireAt.toMillis?x.expireAt.toMillis():0;
   if(exp&&exp<=now){jobs.push(F.deleteDoc(d.ref).catch(function(){}));return}
   items.push({q:x.q||'',chapter:x.chapter||'',missing:x.missing||[],
    score:x.score||0,mode:x.mode||'',demo:!!x.demo,
    at:x.at&&x.at.toMillis?x.at.toMillis():0})});
  Promise.all(jobs).catch(function(){});
  histCache=items;cb(items);
 }).catch(function(e){cb(null,e&&e.message||'error')});
}
function fmtDate(ms){if(!ms)return'';var d=new Date(ms);
 return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)+' '+
 ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
function downloadBlob(blob,name){var a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},800)}
function csvCell(x){return '"'+String(x==null?'':x).replace(/"/g,'""')+'"'}
function exportCsv(items){
 var rows=[['তারিখ','মোড','Chapter','প্রশ্ন','Missing point','Mark (১০-এ)']];
 items.forEach(function(x){rows.push([fmtDate(x.at),x.mode==='full'?'ভাইভা পরীক্ষা':x.mode==='follow'?'Follow-up ভাইভা':'সিঙ্গেল ট্রায়াল',
  x.chapter,x.q,(x.missing||[]).join(' · '),x.score])});
 var csv='\uFEFF'+rows.map(function(r){return r.map(csvCell).join(',')}).join('\r\n');
 downloadBlob(new Blob([csv],{type:'text/csv;charset=utf-8'}),'viva-history.csv');
}
function exportPdf(items){
 var w=window.open('','_blank');
 if(!w)return false;
 var rows=items.map(function(x,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(fmtDate(x.at))+'</td><td>'+
  esc(x.mode==='full'?'ভাইভা পরীক্ষা':x.mode==='follow'?'Follow-up ভাইভা':'সিঙ্গেল ট্রায়াল')+'</td><td>'+esc(x.chapter)+'</td><td>'+esc(x.q)+
  '</td><td>'+esc((x.missing||[]).join(' · '))+'</td><td><b>'+esc(x.score)+'/10</b></td></tr>'}).join('');
 w.document.write('<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8"><title>ভাইভা ইতিহাস</title>'+
 '<style>body{font-family:sans-serif;padding:24px;color:#111}h1{font-size:20px}table{border-collapse:collapse;width:100%;font-size:12.5px}th,td{border:1px solid #bbb;padding:6px;text-align:left;vertical-align:top}th{background:#f1f5f9}</style></head><body>'+
 '<h1>🎤 ভাইভা ইতিহাস — শেষ ৭ দিন</h1><p>শুধু প্রশ্ন, missing point আর mark — improve করার জন্য।</p>'+
 '<table><tr><th>#</th><th>তারিখ</th><th>মোড</th><th>Chapter</th><th>প্রশ্ন</th><th>Missing point</th><th>Mark</th></tr>'+
 rows+'</table><script>window.onload=function(){window.print()}<\/script></body></html>');
 w.document.close();return true;
}
function renderHistory(box){
 box.innerHTML='<p style="font-size:13px">⏳ ইতিহাস লোড হচ্ছে…</p>';
 loadHistory(function(items,err){
  if(!items){box.innerHTML='<p style="font-size:13px">⚠️ '+(err==='login'?'Login করলে ইতিহাস দেখা যাবে।':'ইতিহাস লোড হয়নি, পরে চেষ্টা করুন।')+'</p>';return}
  if(!items.length){box.innerHTML='<p style="font-size:13px">এখনো কোনো ভাইভা ইতিহাস নেই — একটা single বা test দিলেই এখানে জমবে (৭ দিন থাকবে)।</p>';return}
  box.innerHTML=items.map(function(x){
   return '<div style="border-top:1px solid var(--border,#ddd);padding:8px 0;font-size:13.5px">'+
   '<b>'+bn(x.score)+'/১০</b> · '+esc(fmtDate(x.at))+' · '+(x.mode==='full'?'🎤 ভাইভা পরীক্ষা':x.mode==='follow'?'🔁 Follow-up ভাইভা':'🎯 সিঙ্গেল ট্রায়াল')+
   (x.demo?' (demo)':'')+'<br>'+esc(x.q)+
   ((x.missing||[]).length?'<br><span style="color:var(--mut,#666)">📌 Missing: '+esc(x.missing.join(' · '))+'</span>':'')+
   '</div>'}).join('');
 });
}
function inject(){
 var sa=document.getElementById('saRoot');if(!sa)return;
 if(document.getElementById('vivaCards')){refreshCards();return}
 var wrap=document.createElement('div');wrap.id='vivaCards';
 wrap.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:0 0 10px';
 wrap.innerHTML=
  cardHtml('vivaSingleCard','🎯 সিঙ্গেল ট্রায়াল','একটা প্রশ্ন, উত্তর জমা দিলেই <b>সঙ্গে সঙ্গে মূল্যায়ন</b>। পরেরটা <b>২ মিনিট পরে</b>। দিনে সর্বোচ্চ <b>'+bn(SINGLE_CAP)+'টা</b>, মোট <b>'+bn(DAILY_CAP)+' pool</b> থেকে গোনা হয়। বাংলা voice-এ Gemini মূল্যায়ন।','vivaSingleOpen','সিঙ্গেল ট্রায়াল শুরু','vivaSingleCount')+
  cardHtml('vivaFollowCard','🔁 Follow-up ভাইভা','আসল board-এর মতো: দিনে <b>'+bn(FOLLOW_CAP)+' session × '+bn(FOLLOW_Q)+' প্রশ্ন</b>, ঠিক বললে গভীরে, ভুল বললে দুর্বল জায়গা probe। শেষে শক্ত/দুর্বল report।','vivaFollowOpen','Follow-up শুরু','vivaFollowCount')+
  cardHtml('vivaFullCard','🎤 ভাইভা পরীক্ষা','দিনে সর্বোচ্চ <b>'+bn(FULL_CAP)+'টা test</b>, প্রশ্ন সংখ্যা <b>১–'+bn(SESSION_Q)+'টা নিজে বাছাই</b>, মাঝে <b>২ মিনিট বিরতি</b>। বাংলা voice-এ Gemini মূল্যায়ন।','vivaFullOpen','ভাইভা পরীক্ষা শুরু','vivaFullCount')+
  '<div id="vivaHistCard" style="flex:1 1 100%;padding:12px;border:1.5px solid var(--border,#ccc);border-radius:14px;background:var(--card,#fff)">'+
  '<b>📋 ভাইভা ইতিহাস (৭ দিন)</b><div style="color:var(--mut,#666);font-size:13px;margin:5px 0 9px;line-height:1.6">শুধু কোন প্রশ্নে ভাইভা হয়েছে, কী <b>missing</b> হয়েছে আর কত <b>mark</b> — এই summary Firebase-এ সর্বোচ্চ <b>৭ দিন</b> থাকে, তারপর মুছে যায়। Audio বা পুরো উত্তর রাখা হয় না।</div>'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
  '<button type="button" id="vivaHistOpen" style="padding:9px 15px;border-radius:10px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">ইতিহাস দেখুন</button>'+
  '<button type="button" id="vivaHistCsv" style="padding:9px 15px;border-radius:10px;border:1.5px solid var(--border,#ccc);background:none;color:inherit;font-weight:800;cursor:pointer">⬇ CSV</button>'+
  '<button type="button" id="vivaHistPdf" style="padding:9px 15px;border-radius:10px;border:1.5px solid var(--border,#ccc);background:none;color:inherit;font-weight:800;cursor:pointer">⬇ PDF</button></div>'+
  '<div id="vivaHistList"></div></div>';
 sa.insertBefore(wrap,sa.firstChild);
 wrap.querySelector('#vivaSingleOpen').onclick=function(){openPortal('single')};
 wrap.querySelector('#vivaFullOpen').onclick=function(){openPortal('full')};
 wrap.querySelector('#vivaFollowOpen').onclick=function(){openPortal('follow')};
 var histBox=wrap.querySelector('#vivaHistList');
 wrap.querySelector('#vivaHistOpen').onclick=function(){
  if(histBox.innerHTML){histBox.innerHTML='';histCache=null;return}
  renderHistory(histBox)};
 wrap.querySelector('#vivaHistCsv').onclick=function(){
  loadHistory(function(items){if(items&&items.length)exportCsv(items);
   else histBox.innerHTML='<p style="font-size:13px">Export করার মতো ইতিহাস এখনো নেই।</p>'})};
 wrap.querySelector('#vivaHistPdf').onclick=function(){
  loadHistory(function(items){if(items&&items.length){if(!exportPdf(items))
    histBox.innerHTML='<p style="font-size:13px">⚠️ PDF window খোলা যায়নি — popup allow করে আবার চেষ্টা করুন, অথবা CSV নিন।</p>'}
   else histBox.innerHTML='<p style="font-size:13px">Export করার মতো ইতিহাস এখনো নেই।</p>'})};
 refreshCards();
}
setInterval(inject,500);setTimeout(inject,100);try{var _sa=document.getElementById('saRoot');if(_sa&&window.MutationObserver)new MutationObserver(function(){inject()}).observe(_sa,{childList:true})}catch(e){}
window.VivaPortal={open:openPortal};
})();
