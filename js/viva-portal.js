/* 🎤 ভাইভা পোর্টাল — দুই মোড: 🎯 সিঙ্গেল ট্রায়াল (আলাদা কার্ড, দিনে ৫টা একক প্রশ্ন, জমা দিলেই সঙ্গে সঙ্গে মূল্যায়ন)
   + 🎤 ভাইভা পরীক্ষা (আলাদা কার্ড, ৫ প্রশ্নের session, দিনে ৬টা test, প্রশ্নের মাঝে ৩ মিনিট বিরতি)।
   একজনের দিনে সর্বোচ্চ ৩৫টা মূল্যায়ন (৫+৩০) — Gemini ফ্রি ৫০০ request/day-এর মধ্যে রাখতে।
   প্রশ্ন বাছাই: আঁকাআঁকি/diagram-এর প্রশ্ন বাদ, মুখে বুঝিয়ে বলা যায় এমন conceptual প্রশ্ন আগে, chapter ভিন্নতা, দিনে repeat নয়। */
(function(){
'use strict';
var COOLDOWN=180000, SINGLE_CAP=5, FULL_CAP=6, SESSION_Q=5, DAILY_CAP=SINGLE_CAP+FULL_CAP*SESSION_Q, MAX_REC=120000;
function dayNum(now){return Math.floor(((now==null?Date.now():now)+216e5)/86400000)}
function rateState(now){var s;try{s=JSON.parse(localStorage.getItem('itqa_viva')||'null')}catch(e){}
 if(!s||s.day!==dayNum(now))s={day:dayNum(now),count:0,lastAt:0,single:0,full:0,seen:[]};
 if(typeof s.single!=='number')s.single=0;
 if(typeof s.full!=='number')s.full=0;
 if(!Array.isArray(s.seen))s.seen=[];
 return s}
function saveState(s){try{localStorage.setItem('itqa_viva',JSON.stringify(s))}catch(e){}return s}
/* mode: 'single' | 'full'; sessionCounted=true হলে চলতি full session ইতিমধ্যে গোনা হয়েছে।
   Single trial-এ উত্তর জমা দিলেই তখনই মূল্যায়ন, তবে পরের single শুরু ৩ মিনিট পরে (countdown দেখায়)।
   Full viva-তেও প্রশ্নের মাঝে ৩ মিনিট বিরতি থাকে। */
function canAttend(now,mode,sessionCounted){var s=rateState(now);
 var base={count:s.count,single:s.single,full:s.full,
  singleLeft:Math.max(0,SINGLE_CAP-s.single),fullLeft:Math.max(0,FULL_CAP-s.full)};
 if(s.count>=DAILY_CAP)return Object.assign({ok:false,reason:'daily',wait:0},base);
 if(mode==='single'&&s.single>=SINGLE_CAP)return Object.assign({ok:false,reason:'single-daily',wait:0},base);
 if(mode==='full'&&!sessionCounted&&s.full>=FULL_CAP)return Object.assign({ok:false,reason:'full-daily',wait:0},base);
 var wait=s.lastAt+COOLDOWN-now;
 if(wait>0)return Object.assign({ok:false,reason:'cooldown',wait:wait},base)
 return Object.assign({ok:true,wait:0},base)}
/* countSession=true শুধু full session-এর প্রথম মূল্যায়নে — session তখনই গোনা হয় */
function markAttend(now,mode,countSession,qid){var s=rateState(now);
 s.count++;s.lastAt=now;
 if(mode==='single')s.single++;
 if(mode==='full'&&countSession)s.full++;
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
function demoScore(text,model){
 var words={};String(model||'').toLowerCase().split(/[^a-z0-9\u0980-\u09FF]+/).forEach(function(w){if(w.length>3)words[w]=1});
 var keys=Object.keys(words),hit=0,t=String(text||'').toLowerCase();
 keys.forEach(function(w){if(t.indexOf(w)>-1)hit++});
 var pct=keys.length?hit/keys.length:0;
 return{score:Math.max(0,Math.min(10,Math.round(pct*14))),demo:true,
  correct:hit?['কিছু মূল শব্দ মিলেছে (demo হিসাব)']:[],
  missing:['আসল Gemini মূল্যায়ন সংযোগ বাকি — এটা শুধু demo keyword হিসাব'],
  feedback:'Demo মূল্যায়ন: model উত্তরের মূল শব্দের সঙ্গে মিল দেখে নম্বর। Gemini সংযোগ হলে বাংলা voice শুনে সত্যিকারের মূল্যায়ন হবে।'}}
if(typeof document==='undefined'){if(typeof module!=='undefined'&&module.exports)module.exports={canAttend:canAttend,markAttend:markAttend,rateState:rateState,demoScore:demoScore,isVivaSuitable:isVivaSuitable,pickFrom:pickFrom,COOLDOWN:COOLDOWN,DAILY_CAP:DAILY_CAP,SINGLE_CAP:SINGLE_CAP,FULL_CAP:FULL_CAP,SESSION_Q:SESSION_Q};return}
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
 function counterLine(g){return 'আজ: 🎯 সিঙ্গেল ট্রায়াল বাকি '+bn(g.singleLeft)+'/'+bn(SINGLE_CAP)+
  ' · 🎤 ভাইভা পরীক্ষা বাকি '+bn(g.fullLeft)+'/'+bn(FULL_CAP)+' session · মোট মূল্যায়ন '+bn(g.count)+'/'+bn(DAILY_CAP)}
 function backBtn(){return '<button type="button" id="vpBack" style="padding:11px 18px;border-radius:11px;border:1.5px solid var(--border,#ccc);background:none;color:inherit;font-weight:700;cursor:pointer">← মোড বাছাই</button>'}
 function bindBack(){var b=main.querySelector('#vpBack');if(b)b.onclick=function(){mode=null;render()}}
 function renderModes(){
  if(tick){clearInterval(tick);tick=null}
  var g=canAttend(Date.now());
  var btn=function(id,label,disabled){return '<button type="button" id="'+id+'" '+(disabled?'disabled':'')+
   ' style="padding:11px 18px;border-radius:11px;border:none;background:'+(disabled?'#9ca3af':'var(--accent,#2563eb)')+';color:#fff;font-weight:800;cursor:'+(disabled?'default':'pointer')+'">'+label+'</button>'};
  main.innerHTML='<div style="color:var(--mut,#666);font-size:13px">'+counterLine(g)+'</div>'+
   '<div style="border:1.5px solid var(--border,#ccc);border-radius:14px;padding:13px;margin-top:10px">'+
   '<b>🎯 সিঙ্গেল ট্রায়াল</b><p style="font-size:13.5px;margin:5px 0 9px">একটা প্রশ্ন, উত্তর জমা দিলেই <b>সঙ্গে সঙ্গে মূল্যায়ন</b> — পুরো পরীক্ষায় বসতে হবে না। পরের single শুরু করা যাবে <b>৩ মিনিট পরে</b> (countdown দেখাবে)। দিনে <b>'+bn(SINGLE_CAP)+'টা</b> free single প্রশ্ন — আজ বাকি <b>'+bn(g.singleLeft)+'টা</b>।</p>'+
   btn('vpSingle','একটা প্রশ্ন নিন',g.singleLeft<=0)+'</div>'+
   '<div style="border:1.5px solid var(--border,#ccc);border-radius:14px;padding:13px;margin-top:10px">'+
   '<b>🎤 ভাইভা পরীক্ষা</b><p style="font-size:13.5px;margin:5px 0 9px">এক session-এ <b>'+bn(SESSION_Q)+'টা প্রশ্ন</b> (প্রশ্নের মাঝে ৩ মিনিট বিরতি), দিনে সর্বোচ্চ <b>'+bn(FULL_CAP)+'টা session</b> ('+bn(FULL_CAP*SESSION_Q)+' প্রশ্ন) — আজ বাকি <b>'+bn(g.fullLeft)+'টা session</b>।</p>'+
   btn('vpFull','ভাইভা পরীক্ষা শুরু',g.fullLeft<=0)+'</div>'+
   '<p style="font-size:13px;color:var(--mut,#666)">প্রশ্ন আসবে মুখে বুঝিয়ে বলা যায় এমন conceptual ধরনের — আঁকাআঁকি/diagram-এর প্রশ্ন আসবে না, topic-ও ভিন্ন ভিন্ন থাকবে। একজনের দিনে সর্বোচ্চ '+bn(DAILY_CAP)+'টা মূল্যায়ন, যাতে Gemini-এর দিনে ৫০০ request-এর মধ্যে সবাই সুযোগ পায়।</p>'+
   settingsHtml();
  bindSettings();
  var sb=main.querySelector('#vpSingle');if(sb)sb.onclick=function(){startSession('single')};
  var fb=main.querySelector('#vpFull');if(fb)fb.onclick=function(){startSession('full')};
 }
 function startSession(m){mode=m;idx=0;results=[];sessionCounted=false;
  qs=pickQuestions(m==='single'?1:SESSION_Q);render()}
 function render(){
  if(tick){clearInterval(tick);tick=null}
  if(!mode){renderModes();return}
  if(!qs.length){main.innerHTML='<p>'+(en()?'Questions are still loading — try again in a moment.':'প্রশ্ন লোড হচ্ছে — একটু পরে আবার চেষ্টা করুন।')+'</p>'+backBtn()+settingsHtml();
   bindSettings();bindBack();return}
  if(idx>=qs.length){var tot=results.reduce(function(a,r){return a+(r.score||0)},0);
   var g=canAttend(Date.now());
   main.innerHTML='<p style="font-size:19px"><b>'+(mode==='single'?'🎯 সিঙ্গেল ট্রায়াল শেষ: ':'🎓 ভাইভা পরীক্ষা শেষ: ')+bn(tot)+'/'+bn(qs.length*10)+'</b></p>'+
   results.map(function(r,i){return '<p>'+bn(i+1)+'. '+esc(strip(qs[i].q).slice(0,80))+' — <b>'+bn(r.score)+'/১০</b>'+(r.demo?' (demo)':'')+'</p>'}).join('')+
   '<div style="color:var(--mut,#666);font-size:13px">'+counterLine(g)+'</div>'+
   '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+
   (mode==='single'&&g.singleLeft>0?'<button type="button" id="vpAgain" style="padding:11px 18px;border-radius:11px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">আরেকটা single প্রশ্ন</button>':'')+
   backBtn()+'</div>'+settingsHtml();
   bindSettings();bindBack();
   var ag=main.querySelector('#vpAgain');if(ag)ag.onclick=function(){startSession('single')};
   return}
  var gate=canAttend(Date.now(),mode,sessionCounted),q=qs[idx];
  var head='<div style="color:var(--mut,#666);font-size:13px">'+(mode==='single'?'🎯 সিঙ্গেল ট্রায়াল':'🎤 ভাইভা পরীক্ষা · প্রশ্ন '+bn(idx+1)+'/'+bn(qs.length))+
   ' · '+esc(q.chapter||'')+'<br>'+counterLine(gate)+'</div>';
  if(!gate.ok){
   var msg;
   if(gate.reason==='cooldown')msg='<p>⏳ পরের '+(mode==='single'?'single প্রশ্ন':'প্রশ্ন')+' শুরু করা যাবে <b id="vpWait">'+fmtWait(gate.wait)+'</b> পরে। প্রতি ৩ মিনিটে একটা করে মূল্যায়ন — যাতে দিনে ৫০০ Gemini request-এর মধ্যে সবাই সুযোগ পায়।</p>';
   else if(gate.reason==='single-daily')msg='<p>⛔ আজকের '+bn(SINGLE_CAP)+'টা সিঙ্গেল ট্রায়াল শেষ। ভাইভা পরীক্ষা বাকি থাকলে সেটা দিতে পারেন, নাহলে কাল আবার আসুন।</p>';
   else if(gate.reason==='full-daily')msg='<p>⛔ আজকের '+bn(FULL_CAP)+'টা ভাইভা পরীক্ষা শেষ। সিঙ্গেল ট্রায়াল বাকি থাকলে সেটা দিতে পারেন, নাহলে কাল আবার আসুন।</p>';
   else msg='<p>⛔ আজকের সীমা শেষ ('+bn(DAILY_CAP)+'টা মূল্যায়ন)। Gemini-এর দিনে ৫০০ request সবার জন্য বাঁচাতে এই সীমা। কাল আবার আসুন।</p>';
   main.innerHTML=head+msg+backBtn()+settingsHtml();
   bindSettings();bindBack();
   if(gate.reason==='cooldown')tick=setInterval(function(){var gg=canAttend(Date.now(),mode,sessionCounted),w=main.querySelector('#vpWait');
    if(gg.ok){render()}else if(w)w.textContent=fmtWait(gg.wait)},1000);
   return}
  audioBlob=null;
  main.innerHTML=head+'<p><b>'+esc(strip(q.q))+'</b></p>'+
   '<p style="font-size:13px;color:var(--mut,#666)">🎙 বাংলায় voice-এ উত্তর বলুন (সর্বোচ্চ ২ মিনিট), অথবা নিচে লিখুন। '+(mode==='single'?'জমা দিলেই সঙ্গে সঙ্গে '+(proxyUrl()?'Gemini':'demo')+' মূল্যায়ন দেখতে পাবেন, পরের single ৩ মিনিট পর।':'জমা দিলে '+(proxyUrl()?'Gemini':'demo')+' মূল্যায়ন হবে, পরের প্রশ্ন ৩ মিনিট পর।')+'</p>'+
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
   markAttend(Date.now(),mode,mode==='full'&&!sessionCounted,q.id||q.q);
   if(mode==='full')sessionCounted=true;
   msg.innerHTML='<p>⏳ মূল্যায়ন হচ্ছে…</p>';
   evaluate(q,audioBlob,typed).then(function(r){
    results[idx]=r;
    msg.innerHTML='<div style="border:1.5px solid var(--border,#ccc);border-radius:13px;padding:12px;margin-top:10px">'+
     '<b style="font-size:17px">'+(r.demo?'🧪 Demo নম্বর: ':'🎓 নম্বর: ')+bn(r.score)+'/১০</b>'+
     (r.correct&&r.correct.length?'<p>✅ ঠিক বলেছেন: '+r.correct.map(esc).join(' · ')+'</p>':'')+
     (r.missing&&r.missing.length?'<p>📌 বাদ গেছে: '+r.missing.map(esc).join(' · ')+'</p>':'')+
     '<p>'+esc(r.feedback||'')+'</p></div>'+
     '<button type="button" id="vpNext" style="margin-top:10px;padding:11px 18px;border-radius:11px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">'+(idx+1>=qs.length?'ফলাফল দেখুন':'পরের প্রশ্ন →')+'</button>';
    msg.querySelector('#vpNext').onclick=function(){idx++;render()};
   }).catch(function(e){msg.innerHTML='<p>⚠️ মূল্যায়ন হয়নি: '+esc(e.message||e)+' — ৩ মিনিট পর আবার চেষ্টা করুন।'+'</p>'});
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
 if(startMode==='single'||startMode==='full')startSession(startMode);else render();
}
function cardHtml(id,title,desc,btnId,btnLabel,countId){
 return '<div id="'+id+'" style="flex:1 1 240px;padding:12px;border:1.5px solid var(--border,#ccc);border-radius:14px;background:var(--card,#fff)">'+
 '<b>'+title+'</b><div style="color:var(--mut,#666);font-size:13px;margin:5px 0 9px;line-height:1.6">'+desc+'<br><span id="'+countId+'"></span></div>'+
 '<button type="button" id="'+btnId+'" style="padding:9px 15px;border-radius:10px;border:none;background:var(--accent,#2563eb);color:#fff;font-weight:800;cursor:pointer">'+btnLabel+'</button></div>'}
function refreshCards(){
 var g=canAttend(Date.now()),s=rateState(Date.now());
 var wait=s.lastAt+COOLDOWN-Date.now();
 var waitTxt=wait>0?' · ⏳ পরের মূল্যায়ন '+fmtWait(wait)+' পরে':'';
 var sc=document.getElementById('vivaSingleCount'),fc=document.getElementById('vivaFullCount');
 if(sc)sc.textContent='আজ বাকি '+bn(g.singleLeft)+'/'+bn(SINGLE_CAP)+'টা'+waitTxt;
 if(fc)fc.textContent='আজ বাকি '+bn(g.fullLeft)+'/'+bn(FULL_CAP)+'টা test'+waitTxt;
 var sb=document.getElementById('vivaSingleOpen'),fb=document.getElementById('vivaFullOpen');
 if(sb){sb.disabled=g.singleLeft<=0;sb.style.background=g.singleLeft<=0?'#9ca3af':'var(--accent,#2563eb)'}
 if(fb){fb.disabled=g.fullLeft<=0;fb.style.background=g.fullLeft<=0?'#9ca3af':'var(--accent,#2563eb)'}
}
function inject(){
 var sa=document.getElementById('saRoot');if(!sa)return;
 if(document.getElementById('vivaCards')){refreshCards();return}
 var wrap=document.createElement('div');wrap.id='vivaCards';
 wrap.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:0 0 10px';
 wrap.innerHTML=
  cardHtml('vivaSingleCard','🎯 সিঙ্গেল ট্রায়াল','একটা প্রশ্ন, উত্তর জমা দিলেই <b>সঙ্গে সঙ্গে মূল্যায়ন</b>। পরেরটা <b>৩ মিনিট পরে</b>। দিনে <b>'+bn(SINGLE_CAP)+'টা</b>। বাংলা voice-এ Gemini মূল্যায়ন।','vivaSingleOpen','সিঙ্গেল ট্রায়াল শুরু','vivaSingleCount')+
  cardHtml('vivaFullCard','🎤 ভাইভা পরীক্ষা','এক test-এ <b>'+bn(SESSION_Q)+'টা প্রশ্ন</b>, প্রশ্নের মাঝে <b>৩ মিনিট বিরতি</b>। দিনে সর্বোচ্চ <b>'+bn(FULL_CAP)+'টা test</b>। বাংলা voice-এ Gemini মূল্যায়ন।','vivaFullOpen','ভাইভা পরীক্ষা শুরু','vivaFullCount');
 sa.insertBefore(wrap,sa.firstChild);
 wrap.querySelector('#vivaSingleOpen').onclick=function(){openPortal('single')};
 wrap.querySelector('#vivaFullOpen').onclick=function(){openPortal('full')};
 refreshCards();
}
setInterval(inject,500);setTimeout(inject,100);try{var _sa=document.getElementById('saRoot');if(_sa&&window.MutationObserver)new MutationObserver(function(){inject()}).observe(_sa,{childList:true})}catch(e){}
window.VivaPortal={open:openPortal};
})();
