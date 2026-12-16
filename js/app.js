const $=id=>document.getElementById(id),LV=()=>{const t=(typeof I18N!=='undefined'&&I18N[LANG])||{easy:'সহজ',mid:'মাঝারি',hard:'কঠিন',roleA:'অ্যাডমিন',roleU:'ইউজার',adminLogout:'লগআউট',adminLogin:'অ্যাডমিন লগইন',found:n=>n+'টি',readN:n=>n+'টি পড়া',starN:n=>n+'টি স্টার',revN:n=>n+'টি রিভিশন',localOn:'',showA:'উত্তর দেখান / লুকান',markRead:'পড়া হয়েছে মার্ক করুন',markedRead:'✓ পড়া হয়েছে',markRev:'🔁 রিভিশন মার্ক',markedRev:'🔁 রিভিশন দিতে হবে',starEmpty:'☆☆☆ স্টার',allCh:'সব অধ্যায়',allLv:'সব লেভেল',allSt:'সব স্ট্যাটাস',unread:'না পড়া',read:'পড়া হয়েছে',rev:'🔁 রিভিশন দিতে হবে',starAll:'স্টার',s3:'★★★',s2:'★★☆',s1:'★☆☆',search:'সার্চ',reset:'↺ রিসেট',more:'আরও',passPh:'পাসকোড',loginBtn:'লগইন',wrongPass:'ভুল',closeMenu:'বন্ধ',sugTitle:'দুর্বল টপিক',slow:'⏱ বেশি সময় (দুর্বল)',sugEmpty:'',sugHint:''};return[t.easy,t.mid,t.hard]};
let DB=[],CFG={adminHash:''},admin=false,S={read:{},star:{},time:{},rev:{},dis:{},rtag:{}},edit=null,limit=100,local=false,openTimers={},openAnswers=new Set();
function H(s){let h=5381;for(const c of s)h=((h<<5)+h+c.charCodeAt(0))|0;return String(h)}

/* ===== অ্যাডমিন পাসকোড সুরক্ষা =====
   - PBKDF2-SHA256 (৬ লক্ষ ইটারেশন) + প্রতি পাসকোডে আলাদা র‍্যান্ডম salt; পুরনো djb2 হ্যাশ আর গ্রহণ করা হয় না; নিজে আপগ্রেড হয়
   - ভুল চেষ্টায় ক্রমবর্ধমান লকআউট (৩ বারের পর ৩০সে → ৬০সে → … সর্বোচ্চ ১৫ মিনিট), ব্রাউজারে সংরক্ষিত
   - ডিফল্ট পাসকোড (admin123) দিয়ে ঢুকলে আগে নতুন শক্তিশালী পাসকোড সেট করতে হয়
   - পাসকোড বদলাতে বর্তমান পাসকোড লাগে; নিষ্ক্রিয় ১৫ মিনিট পর অ্যাডমিন সেশন নিজে বন্ধ */
const PW_ITER=600000,PW_MIN=10,ADM_IDLE_MS=15*60*1000,ADM_LOCK_KEY='itqa_adm_lock';
const HAS_SUBTLE=!!(typeof crypto!=='undefined'&&crypto.subtle&&crypto.getRandomValues);
function b64e(u){let s='';u.forEach(b=>s+=String.fromCharCode(b));return btoa(s)}
function b64d(s){const r=atob(s),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u}
function ctEq(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a[i]^b[i];return d===0}
async function pbk(pw,salt,it,len){
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
 return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:it},k,len*8));
}
async function mkHash(pw){
 if(!HAS_SUBTLE)throw new Error('HTTPS required');                         /* HTTPS ছাড়া WebCrypto নেই — বাধ্য হয়ে পুরনো হ্যাশ */
 const salt=crypto.getRandomValues(new Uint8Array(16));
 return 'pbkdf2$sha256$'+PW_ITER+'$'+b64e(salt)+'$'+b64e(await pbk(pw,salt,PW_ITER,32));
}
/* {ok, nosubtle} */
const hasPw=()=>String(CFG.adminHash||'').indexOf('pbkdf2$sha256$')===0;
async function verifyAdmin(pw){
 if(!hasPw())return{ok:false};
 if(!HAS_SUBTLE)return{ok:false,nosubtle:true};
 const p=String(CFG.adminHash).split('$');if(p.length!==5)return{ok:false};
 let it=+p[2],want,salt;try{want=b64d(p[4]);salt=b64d(p[3])}catch(e){return{ok:false}}
 if(!(it>0&&it<=5e6)||!want.length)return{ok:false};
 return{ok:ctEq(await pbk(pw,salt,it,want.length),want)};
}
function pwPolicy(p,en){
 const bad=['admin123','admin1234','password','password1','12345678','123456789','1234567890','qwertyuiop','itqa1234'],l=p.toLowerCase();
 if(p.length<PW_MIN)return en?'Use at least '+PW_MIN+' characters.':'কমপক্ষে '+PW_MIN+' অক্ষরের পাসকোড দিন।';
 if(!/\p{L}/u.test(p)||!/\p{Nd}/u.test(p))return en?'Include at least one letter and one digit.':'অন্তত একটি অক্ষর ও একটি সংখ্যা রাখুন।';
 if(bad.some(w=>l.indexOf(w)>=0))return en?'That password is too common.':'এই পাসকোড খুব সাধারণ — অন্যটি দিন।';
 return '';
}
function admLockGet(){try{return JSON.parse(localStorage.getItem(ADM_LOCK_KEY)||'{}')||{}}catch(e){return{}}}
function admLockLeft(){return Math.max(0,Math.ceil(((+admLockGet().until||0)-Date.now())/1000))}
function admFail(){
 const n=(+admLockGet().n||0)+1,sec=n>=3?Math.min(900,30*Math.pow(2,n-3)):0;
 try{localStorage.setItem(ADM_LOCK_KEY,JSON.stringify({n:n,until:sec?Date.now()+sec*1000:0}))}catch(e){}
 return{n:n,sec:sec};
}
function admOk(){try{localStorage.removeItem(ADM_LOCK_KEY)}catch(e){}}
function admLockMsg(s,en){const t=s>=60?Math.ceil(s/60)+(en?' min':' মিনিট'):s+(en?' s':' সেকেন্ড');
 return en?'Too many wrong attempts. Try again in '+t+'.':'অনেকবার ভুল হয়েছে। '+t+' পরে আবার চেষ্টা করুন।'}
function admNote(msg){
 try{let b=document.getElementById('admNote');
  if(!b){b=document.createElement('div');b.id='admNote';b.setAttribute('role','status');
   b.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(20,20,25,.92);color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:2147483000;max-width:88vw;text-align:center;pointer-events:none';
   document.body.appendChild(b)}
  b.textContent=msg;b.style.display='block';clearTimeout(b._t);b._t=setTimeout(()=>{b.style.display='none'},4000)}catch(e){}
}
let _admT=null;
function admIdleArm(){
 clearTimeout(_admT);if(!admin)return;
 _admT=setTimeout(()=>{if(!admin)return;admin=false;edit=null;try{mcqEdit=null}catch(e){}
  try{render();if(mcqMode)renderMcq()}catch(e){}
  admNote(LANG==='en'?'Admin session ended (inactive).':'নিষ্ক্রিয় থাকায় অ্যাডমিন সেশন বন্ধ হয়েছে।')},ADM_IDLE_MS);
}
['click','keydown','touchstart','input'].forEach(ev=>document.addEventListener(ev,admIdleArm,true));
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const strip=h=>String(h).replace(/<[^>]+>/g,' ');
function clean(html){const d=new DOMParser().parseFromString(html,'text/html');d.querySelectorAll('script,iframe,object,embed,link,meta,style').forEach(e=>e.remove());d.querySelectorAll('*').forEach(e=>{for(const a of [...e.attributes]){if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))e.removeAttribute(a.name)}});return d.body.innerHTML}
/* ---- বড় প্রশ্নভাণ্ডার IndexedDB-তে (সীমা অনেক বেশি); ছোট অ্যাডমিন হ্যাশ আলাদা ছোট localStorage কী-তে ---- */
var IDB_NAME='itqa-store-v1',IDB_ST='kv',ADM_KEY='itqa_adm',_idbP=null;
function idbOpen(){if(_idbP)return _idbP;_idbP=new Promise(function(res,rej){try{var r=indexedDB.open(IDB_NAME,1);r.onupgradeneeded=function(){r.result.createObjectStore(IDB_ST)};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)};r.onblocked=function(){rej(new Error('blocked'))}}catch(e){rej(e)}});_idbP.catch(function(){_idbP=null});return _idbP}
function idbGet(k){return idbOpen().then(function(db){return new Promise(function(res,rej){var q=db.transaction(IDB_ST,'readonly').objectStore(IDB_ST).get(k);q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}})})}
function idbPut(k,v){return idbOpen().then(function(db){return new Promise(function(res,rej){var t=db.transaction(IDB_ST,'readwrite');t.objectStore(IDB_ST).put(v,k);t.oncomplete=function(){res(true)};t.onerror=t.onabort=function(){rej(t.error||new Error('idb'))}})})}
function idbDel(k){return idbOpen().then(function(db){return new Promise(function(res,rej){var t=db.transaction(IDB_ST,'readwrite');t.objectStore(IDB_ST).delete(k);t.oncomplete=function(){res(true)};t.onerror=t.onabort=function(){rej(t.error||new Error('idb'))}})})}
var _idbFailAt=0;
function saveDB(){
 try{if(CFG.adminHash)localStorage.setItem(ADM_KEY,CFG.adminHash);else localStorage.removeItem(ADM_KEY)}   /* ছোট কী: স্টোরেজ প্রায় ভরা থাকলেও সাধারণত সেভ হয় */
 catch(e){alert('সেভ করা যায়নি (স্টোরেজ ভরা বা বন্ধ)।');return false}
 local=true;
 idbPut('itqa_db',{questions:DB,base:REMOTE_FP}).catch(function(){
  var n=Date.now();if(n-_idbFailAt>15000){_idbFailAt=n;alert('প্রশ্ন সেভ করা যায়নি (ব্রাউজার ডেটাবেস বন্ধ বা ফোনের জায়গা শেষ)। প্রাইভেট মোড বন্ধ করুন বা জায়গা খালি করুন।')}});
 return true}
function saveMarks(){try{S.lastRead=S.lastRead||{};S.time=S.time||{};S.read=S.read||{};S.star=S.star||{};S.rev=S.rev||{};S.dis=S.dis||{};S.rtag=S.rtag||{};localStorage.setItem('itqa',JSON.stringify({read:S.read,star:S.star,rev:S.rev,dis:S.dis,rtag:S.rtag,v2:S.v2,time:S.time,lastRead:S.lastRead}))}catch(e){}}
const MAX_READ_SEC=600;
const REM_KEY='itqa_reminisce';
let REM={date:'',entries:[]};
function localDayKey(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function localClock(ts){return new Date(ts).toLocaleTimeString(LANG==='en'?'en-US':'bn-BD',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}
function ensureRemDay(){const today=localDayKey();if(REM.date!==today){Object.keys(openTimers).forEach(k=>delete openTimers[k]);openAnswers.clear();archiveRem(REM);REM={date:today,entries:[]};saveRem();renderRem();}}
function loadRem(){try{const r=JSON.parse(localStorage.getItem(REM_KEY)||'null');if(r&&r.date&&r.date!==localDayKey()&&Array.isArray(r.entries))archiveRem(r);REM=(r&&r.date===localDayKey()&&Array.isArray(r.entries))?r:{date:localDayKey(),entries:[]};}catch(e){REM={date:localDayKey(),entries:[]}}}
function saveRem(){try{localStorage.setItem(REM_KEY,JSON.stringify(REM))}catch(e){}}
let REM_ORDER='desc';try{REM_ORDER=localStorage.getItem('itqa_rem_order')==='asc'?'asc':'desc'}catch(e){}
function renderRem(){const d=$('remDate'),s=$('remSummary'),l=$('remLogs'),sel=$('remOrder');if(!d||!s||!l)return;if(sel)sel.value=REM_ORDER;d.textContent=new Date().toLocaleDateString(LANG==='en'?'en-US':'bn-BD',{month:'short',day:'numeric'});const es=REM.entries||[],now=Date.now(),active=Object.keys(openTimers).map(id=>{const start=openTimers[id],seconds=Math.max(0,(now-start)/1000),q=DB.find(x=>x.id===id);return{id,question:q?strip(q.q).trim():id,start:localClock(start),end:LANG==='en'?'In progress':'চলছে',seconds,startAt:start,active:true}}),total=es.reduce((a,x)=>a+(+x.seconds||0),0)+active.reduce((a,x)=>a+x.seconds,0);s.textContent=(LANG==='en'?'Today: ':'আজ: ')+(es.length+active.length)+(LANG==='en'?' sessions · ':'টি সেশন · ')+fmtTime(total);const completed=es.map((x,i)=>({...x,_order:i,_time:+(x.endAt||x.startAt||0)})),items=completed.concat(active.map((x,i)=>({...x,_order:es.length+i,_time:x.startAt})));items.sort((a,b)=>{const diff=a._time&&b._time?a._time-b._time:a._order-b._order;return REM_ORDER==='asc'?diff:-diff});const rows=items.map(x=>'<div style="padding:8px 0;border-bottom:1px solid var(--border)"><b>'+esc(x.question||x.id)+'</b><div class="meta" style="margin:2px 0">'+esc(x.start)+' – '+esc(x.end)+' · '+fmtTime(x.seconds)+'</div></div>');l.innerHTML=rows.length?rows.join(''):'<div class="meta">'+(LANG==='en'?'No study logs yet. Open an answer to start tracking.':'এখনো কোনো পড়ার লগ নেই। উত্তর খুললে সময় গণনা শুরু হবে।')+'</div>'}
function addRemLog(id,start,end,seconds){ensureRemDay();const q=DB.find(x=>x.id===id);if(seconds>0)REM.entries.push({id,question:q?strip(q.q).trim():id,start:localClock(start),end:localClock(end),startAt:start,endAt:end,seconds:Math.round(seconds)});saveRem();renderRem();}
function fmtStamp(ms){const d=new Date(+ms);if(isNaN(d))return'';const M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];let h=d.getHours();const ap=h>=12?'PM':'AM';h=h%12||12;return d.getDate()+' '+M[d.getMonth()]+' '+h+'.'+String(d.getMinutes()).padStart(2,'0')+' '+ap}
function lastReadOf(id){if(S.lastRead&&S.lastRead[id])return S.lastRead[id];try{const es=(typeof REM!=='undefined'&&REM&&REM.entries)||[];for(let i=es.length-1;i>=0;i--)if(es[i].id===id&&es[i].endAt)return es[i].endAt}catch(e){}return 0}
function fmtTime(sec){sec=Math.round(+sec||0);if(sec<60)return sec+'সে';const m=Math.floor(sec/60),s=sec%60;return m+'মি'+(s?' '+s+'সে':'')}
function stopTimer(id){openAnswers.delete(id);if(!openTimers[id])return;const start=openTimers[id],end=Date.now(),elapsed=(end-start)/1000;delete openTimers[id];addRemLog(id,start,end,elapsed);S.time=S.time||{};
 S.time[id]=Math.min(MAX_READ_SEC,(S.time[id]||0)+elapsed);
 S.lastRead=S.lastRead||{};S.lastRead[id]=end;
 if(S.dis)delete S.dis[id];
 saveMarks()}
function stopAllTimers(){Object.keys(openTimers).forEach(stopTimer);openAnswers.clear()}
function startTimer(id){if((S.time[id]||0)>=MAX_READ_SEC)return;if(!openTimers[id])openTimers[id]=Date.now();openAnswers.add(id)}
/* সর্বোচ্চ ৩টি প্রশ্নের টাইমার একসাথে চলবে; ৪র্থ খুললে সবচেয়ে পুরনোটির টাইমার ফ্রিজ হবে (উত্তর খোলাই থাকবে) */
var MAX_RUNNING_TIMERS=3;
function limitRunningTimers(keepId){var ids=Object.keys(openTimers);while(ids.length>MAX_RUNNING_TIMERS){var oldest=null;ids.forEach(function(k){if(k===keepId)return;if(oldest===null||openTimers[k]<openTimers[oldest])oldest=k});if(oldest===null)break;stopTimer(oldest);openAnswers.add(oldest);ids=Object.keys(openTimers)}}
function isAutoRev(id,avg){const t=+(S.time&&S.time[id]||0);if(!t)return false;if(avg===undefined)avg=avgReadTime();return t>=MAX_READ_SEC||(avg>0&&t>avg*1.6)}
var RTAGS=[{k:'deep',n:'Deep Concept',i:'🧠',tip:'তত্ত্বটি বুঝতে সমস্যা হচ্ছে'},{k:'mem',n:'High Memory',i:'🔁',tip:'বারবার মুখস্থ করতে হয় বা ভুলে যান'},{k:'conf',n:'Confusing Terms',i:'🔀',tip:'কাছাকাছি দুটি টার্মে প্যাঁচ লাগে'},{k:'solve',n:'Solve Needed',i:'✍️',tip:'গাণিতিক/লজিক্যাল সমস্যা — নিজে হাতে সমাধান করুন'}];
function isRev(id,avg){return !!S.rev[id]||(isAutoRev(id,avg)&&!(S.dis&&S.dis[id]))}
function avgReadTime(){const vals=Object.values(S.time||{}).filter(v=>v>0);if(!vals.length)return 0;return vals.reduce((a,b)=>a+b,0)/vals.length}
setInterval(function(){ensureRemDay();Object.keys(openTimers).forEach(function(id){var elapsed=(Date.now()-openTimers[id])/1000;var total=(S.time[id]||0)+elapsed;if(total>=MAX_READ_SEC){S.time[id]=MAX_READ_SEC;(S.lastRead=S.lastRead||{})[id]=Date.now();addRemLog(id,openTimers[id],Date.now(),elapsed);delete openTimers[id];if(S.dis)delete S.dis[id];saveMarks();try{render()}catch(e){}}});try{renderRem()}catch(e){}},1000);


var REMOTE_FP=null;
/* questions.json (লিখিত) ও mcqs.json (MCQ) আলাদা ফাইল; দুটো একসাথে (parallel) লোড হয় */
/* ===== JSON লোডিং ও fallback স্ট্যাটাস ===== */
var JST={files:{},src:{q:'none',m:'builtin'},phase:'idle',open:false,dismissed:false};
var JST_NAMES=['questions-py.json','questions-cm.json','mcqs.json'];
function jstEn(){try{return LANG==='en'}catch(e){return false}}
function jstSet(n,st,info){JST.files[n]={st:st,info:info==null?'':info};try{jstRender()}catch(e){}}
function jstNum(x){try{return (+x).toLocaleString(jstEn()?'en':'bn-BD')}catch(e){return String(x)}}
/* ---- JSON ক্যাশ: সার্ভার ঠিক থাকলে সবসময় সর্বশেষ কপি; ব্যর্থ হলে শেষবার সফলভাবে আনা কপি (Cache Storage) ---- */
var JC_NAME='itqa-json-v1',JC_TO=9000;
function jcUrl(n){return new URL('__itqa_json/'+n,location.href).href}
async function jcGet(n){
 try{if(!window.caches)return null;const c=await caches.open(JC_NAME),r=await c.match(jcUrl(n));
  if(!r)return null;return{text:await r.text(),ts:+r.headers.get('x-itqa-ts')||0}}catch(e){return null}
}
async function jcPut(n,text){
 try{if(!window.caches)return;const c=await caches.open(JC_NAME);
  await c.put(jcUrl(n),new Response(text,{headers:{'Content-Type':'application/json','x-itqa-ts':String(Date.now())}}))}catch(e){}
}
function jcRace(p,ms){
 return new Promise(function(res,rej){var t=setTimeout(function(){rej(new Error('timeout'))},ms);
  p.then(function(v){clearTimeout(t);res(v)},function(e){clearTimeout(t);rej(e)})});
}
function jcValid(n,t){try{var j=JSON.parse(t),has=function(a){return Array.isArray(a)&&a.length>0};
 if(n==='mcqs.json')return has(j)||has(j&&j.mcqs);return has(j&&j.questions)}catch(e){return false}}
async function jcLoad(n){
 if(window.ITQA_DATA_SOURCE==='firebase'&&window.ITQA_DATA_LOADER){
  /* Firebase মোড: login-এর পর Firestore থেকে আসবে, cache encrypted
     IndexedDB-তে থাকে (data-source.js)। Plaintext Cache Storage নয়। */
  try{var ft=await window.ITQA_DATA_LOADER(n);
   return ft!=null?{text:ft,from:'net'}:{text:null,from:'none',err:'net'}}
  catch(e){return{text:null,from:'none',err:'net'}}
 }
 var err=null,text=null;
 for(var a=0;a<2&&text==null&&err!=='http';a++){           /* নেটওয়ার্ক/টাইমআউটে একবার রিট্রাই; ৪০৪-এ নয় */
  try{text=await jcRace(fetchRemote(n),JC_TO);if(text==null)err='http'}
  catch(e){err='net';if(a===0)await new Promise(function(r){setTimeout(r,700)})}
 }
 if(text!=null){
  var ok=jcValid(n,text);
  if(ok){jcPut(n,text);return{text:text,from:'net'}}         /* শুধু বৈধ JSON ক্যাশ হয় */
  var c0=await jcGet(n);                                      /* ভাঙা/HTML রেসপন্স হলে ক্যাশ কপি */
  return c0?{text:c0.text,from:'cache',ts:c0.ts,err:'invalid'}:{text:text,from:'net',err:'invalid'};
 }
 var c=await jcGet(n);
 return c?{text:c.text,from:'cache',ts:c.ts,err:err}:{text:null,from:'none',err:err};
}
async function jstFetch(n){
 var r=await jcLoad(n);
 if(r.from==='cache'){JST.files[n]={st:'cache',info:{ts:r.ts,why:r.err}};try{jstRender()}catch(e){}}
 else if(r.text==null)jstSet(n,'fail',r.err==='net'?'net':'http');
 else jstSet(n,'got');
 return r.text;
}
async function jcClear(){try{if(window.caches)await caches.delete(JC_NAME)}catch(e){}}
function jstDate(ts){
 try{return ts?new Date(ts).toLocaleString(jstEn()?'en':'bn-BD',{dateStyle:'medium',timeStyle:'short'}):''}catch(e){return ''}
}
function jstCheck(n,t,kind){
 if(t==null)return null;
 try{const j=JSON.parse(t);
  const c=kind==='m'?(Array.isArray(j)?j.length:(j&&Array.isArray(j.mcqs)?j.mcqs.length:0)):(j&&Array.isArray(j.questions)?j.questions.length:0);
  var pv=JST.files[n];
  if(pv&&pv.st==='cache'){JST.files[n]={st:'cache',info:pv.info,count:c};try{jstRender()}catch(e){}}
  else jstSet(n,'ok',c);
  return j}
 catch(e){jstSet(n,'invalid');return null}
}
/* লোডিং শতাংশ: আসল অগ্রগতি (কয়টা অংশ এসেছে) অনুযায়ী মসৃণভাবে বাড়ে;
   সব না আসা পর্যন্ত ১০০% হয় না, ফাইলের নাম কখনো দেখানো হয় না */
var JST_PCT=1,JST_TICK=null;
function jstPctTarget(){
 var names=Object.keys(JST.files);if(!names.length)return 1;
 var done=names.filter(function(n){return JST.files[n].st!=='loading'}).length;
 if(JST.phase==='done')return 100;
 return [28,61,92][Math.min(done,2)]||92;
}
function jstPctPaint(){
 var el=document.getElementById('jsonStatus');if(!el)return;
 var p=Math.max(1,Math.min(100,Math.round(JST_PCT)));
 var bn=function(x){return jstEn()?String(x):String(x).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'[+d]})};
 var lab=el.querySelector('.jload-lab'),fill=el.querySelector('.jbar-fill'),bar=el.querySelector('.jbar');
 if(lab)lab.textContent=(jstEn()?'Loading questions… ':'প্রশ্ন লোড হচ্ছে… ')+bn(p)+'%';
 if(fill)fill.style.width=p+'%';
 if(bar)bar.setAttribute('aria-valuenow',String(p));
 try{if(window.__tsp)window.__tsp.data(p)}catch(e){}
}
function jstTick(){
 if(JST_TICK)return;
 JST_TICK=setInterval(function(){
  var t=jstPctTarget();
  if(JST_PCT<t)JST_PCT=Math.min(t,JST_PCT+Math.max(0.6,(t-JST_PCT)*0.14));
  jstPctPaint();
  if(JST.phase==='done'&&JST_PCT>=100){clearInterval(JST_TICK);JST_TICK=null}
 },110);
}
function jstRender(){
 var el=document.getElementById('jsonStatus');if(!el)return;
 if(JST.dismissed&&JST.phase==='done'){el.hidden=true;return}
 var en=jstEn(),fs=JST.files,names=Object.keys(fs);
 var T=function(b,e){return en?e:b};
 var bad=names.filter(function(n){return fs[n].st==='fail'||fs[n].st==='invalid'});
 var pending=names.filter(function(n){return fs[n].st==='loading'}).length;
 var cached=names.filter(function(n){return fs[n].st==='cache'});
 var cls,msg,retry=false;
 if(JST.phase!=='done'){
  cls='load';
  msg='<span class="jload-lab"></span><span class="jbar" role="progressbar" aria-valuemin="1" aria-valuemax="100" aria-valuenow="1"><span class="jbar-fill"></span></span>';
 }else if(!bad.length&&JST.src.q!=='seed'&&cached.length){
  cls='warn';retry=true;
  var ts=Math.min.apply(null,cached.map(function(n){return fs[n].info.ts||Date.now()}));
  var off2=(typeof navigator!=='undefined'&&navigator.onLine===false),dt=jstDate(ts);
  msg=T('💾 '+(off2?'ইন্টারনেট নেই':'সার্ভার পাওয়া যায়নি')+' — শেষবার সফলভাবে লোড করা কপি ব্যবহার হচ্ছে'+(dt?' ('+dt+')':''),
        '💾 '+(off2?'Offline':'Server unreachable')+' — using the last successfully loaded copy'+(dt?' ('+dt+')':''));
 }else if(bad.length||JST.src.q==='none'){
  cls='warn';retry=true;
  var off=(typeof navigator!=='undefined'&&navigator.onLine===false);
  var qs=JST.src.q==='local'?T('এই ডিভাইসের সেভ করা কপি','this device’s saved copy'):JST.src.q==='server'?T('সার্ভার','server'):T('login করলে আসবে','available after login');
  var ms=JST.src.m==='server'?T('সার্ভার','server'):T('built-in সেট','built-in set');
  msg=T('⚠️ সব প্রশ্ন লোড হয়নি'+(off?' (ইন্টারনেট নেই)':'')+' — প্রশ্ন: '+qs+' · MCQ: '+ms,
        '⚠️ Not all questions loaded'+(off?' (offline)':'')+' — Questions: '+qs+' · MCQ: '+ms);
 }else{
  cls='ok';JST_PCT=100;
  msg='<span class="jload-lab"></span><span class="jbar" role="progressbar" aria-valuemin="1" aria-valuemax="100" aria-valuenow="100"><span class="jbar-fill"></span></span>'
   +'<span class="jok">✓ '+T('সার্ভার থেকে সর্বশেষ ডেটা লোড হয়েছে','Latest data loaded from the server')+(JST.src.q==='local'?T(' · এই ডিভাইসের অ্যাডমিন কপি ব্যবহার হচ্ছে',' · using this device’s admin copy'):'')+'</span>';
 }
 el.className='jstat '+cls;el.hidden=false;
 el.innerHTML='<div class="jrow"><span class="jmsg">'+msg+'</span><span class="jact">'
  +(retry?'<button type="button" data-ja="retry">↻ '+T('আবার চেষ্টা','Retry')+'</button>':'')
  +(JST.phase==='done'?'<button type="button" data-ja="x" aria-label="close">×</button>':'')
  +'</span></div>';
 if(JST.phase!=='done'){jstTick();jstPctPaint()}
 else if(cls==='ok'){JST_PCT=100;jstPctPaint()}
}
(function(){
 var el=document.getElementById('jsonStatus');if(!el)return;
 el.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-ja]');if(!b)return;
  var a=b.getAttribute('data-ja');
  if(a==='retry')location.reload();
  else if(a==='det'){JST.open=!JST.open;jstRender()}
  else if(a==='x'){JST.dismissed=true;el.hidden=true}
 });
})();
function jstDone(){
 Object.keys(JST.files).forEach(function(n){if(JST.files[n].st==='loading')JST.files[n]={st:'fail',info:'net'}});
 JST.phase='done';try{if(window.__tsp)window.__tsp.data(100)}catch(e){}jstRender();
 var el=document.getElementById('jsonStatus');
 if(el&&el.classList.contains('ok')){
  var tries=0;(function w(){
   var g=document.getElementById('authGate'),cs=g?getComputedStyle(g):null;
   var gone=!g||g.hidden||cs.display==='none'||cs.visibility==='hidden';
   if(gone||++tries>50)setTimeout(function(){if(!JST.open&&el.classList.contains('ok'))el.hidden=true},6000);
   else setTimeout(w,300);
  })();
 }
}
async function fetchRemote(name){
 if(window.ITQA_DATA_SOURCE==='firebase'&&window.ITQA_DATA_LOADER)return window.ITQA_DATA_LOADER(name);
 let r=null;
 try{if(/\.github\.io$/.test(location.hostname)){const repo=location.pathname.split('/')[1];if(repo){const rr=await fetch('https://raw.githubusercontent.com/'+location.hostname.split('.')[0]+'/'+repo+'/main/'+name+'?t='+Date.now(),{cache:'no-store'});if(rr.ok)r=rr}}}catch(e){}
 if(!r)r=await fetch(name,{cache:'no-cache'});   /* অপরিবর্তিত হলে 304 — আবার ডাউনলোড হয় না */
 return r.ok?await r.text():null}
function mergeMcqs(a){if(!Array.isArray(a))return;const ix=new Map();MCQ_DB.forEach(function(x,i){ix.set(x.id,i)});a.forEach(function(x){if(!x||!x.id)return;if(ix.has(x.id))MCQ_DB[ix.get(x.id)]=x;else{ix.set(x.id,MCQ_DB.length);MCQ_DB.push(x)}})}
async function load(){
 let data=null; /* private: প্রশ্ন শুধু login-এর পর Firebase + encrypted device cache থেকে; public seed নেই */
 JST.phase='loading';JST.files={};JST_NAMES.forEach(function(n){jstSet(n,'loading')});
 try{
  const nul=function(){return null};
  const rs=await Promise.all([jstFetch('questions-py.json'),jstFetch('questions-cm.json'),jstFetch('mcqs.json')]);
  let tq=rs[0];const tc=rs[1],tm=rs[2];
  jstCheck('questions-py.json',tq,'q');jstCheck('questions-cm.json',tc,'q');jstCheck('mcqs.json',tm,'m');
  if(tq){const j=JSON.parse(tq);let fp=tq,qs=Array.isArray(j.questions)?j.questions:null;
   if(tc){try{const c=JSON.parse(tc);if(qs&&Array.isArray(c.questions)){qs=qs.concat(c.questions);fp=tq+tc}else qs=null}catch(e){qs=null}}else if(!j.__legacy)fp=null;
   if(fp)REMOTE_FP=fp.length+':'+H(fp);
   if(qs){j.questions=qs;data=j;JST.src.q='server'}
   if(Array.isArray(j.examWise))window.EXT_EXAM=j.examWise;if(j&&j.syllabus&&typeof j.syllabus==='object')window.EXT_SYL=j.syllabus;if(Array.isArray(j.mcqs))mergeMcqs(j.mcqs)}
  else{const t0=((await jcLoad('questions.json').catch(nul))||{}).text;if(t0){const j=JSON.parse(t0);REMOTE_FP=t0.length+':'+H(t0);if(Array.isArray(j.questions)){data=j;JST.src.q='server';jstSet('questions-py.json','legacy');if(!JST.files['questions-cm.json']||JST.files['questions-cm.json'].st!=='ok')jstSet('questions-cm.json','legacy')}if(Array.isArray(j.examWise))window.EXT_EXAM=j.examWise;if(j.syllabus&&typeof j.syllabus==='object')window.EXT_SYL=j.syllabus;if(Array.isArray(j.mcqs))mergeMcqs(j.mcqs)}}
  if(tm){try{const m=JSON.parse(tm);mergeMcqs(Array.isArray(m)?m:m&&m.mcqs);JST.src.m='server'}catch(e){}}
 }catch(e){}
 try{
  let j=null;
  try{j=await idbGet('itqa_db')}catch(e){}
  if(!j){   /* পুরনো সংস্করণের localStorage কপি → IndexedDB-তে সরিয়ে localStorage-এর জায়গা খালি করা */
   try{const l=localStorage.getItem('itqa_db');
    if(l){const o=JSON.parse(l);
     if(o&&Array.isArray(o.questions)){
      if(o.adminHash&&!localStorage.getItem(ADM_KEY))localStorage.setItem(ADM_KEY,o.adminHash);
      await idbPut('itqa_db',{questions:o.questions,base:o.base});j=o;localStorage.removeItem('itqa_db')}}}catch(e){}
  }
  try{const lb=localStorage.getItem('itqa_db_backup');if(lb){const o=JSON.parse(lb);await idbPut('itqa_db_backup',{questions:o.questions,base:o.base});localStorage.removeItem('itqa_db_backup')}}catch(e){}
  if(j&&Array.isArray(j.questions)){
   if(REMOTE_FP&&j.base!==REMOTE_FP){try{await idbPut('itqa_db_backup',{questions:j.questions,base:j.base});await idbDel('itqa_db')}catch(e){}}
   else{data=j;local=true;JST.src.q='local'}}
 }catch(e){}
 if(!data)data={questions:[]};
 try{const m=localStorage.getItem('itqa');if(m)S=JSON.parse(m)}catch(e){}
 S.read=S.read||{};S.star=S.star||{};S.rev=S.rev||{};S.dis=S.dis||{};S.rtag=(S.rtag&&typeof S.rtag==='object'&&!Array.isArray(S.rtag))?S.rtag:{};S.time=(S.time&&typeof S.time==='object'&&!Array.isArray(S.time))?S.time:{};S.lastRead=(S.lastRead&&typeof S.lastRead==='object'&&!Array.isArray(S.lastRead))?S.lastRead:{};
 if(!S.v2){ // one-time: old versions saved auto-flagged slow questions permanently in S.rev; drop those (questions with recorded time), keep manual ones
  Object.keys(S.rev).forEach(function(k){if(+S.time[k]>0)delete S.rev[k]});
  S.v2=1;
 }
 {let ah=null;try{ah=localStorage.getItem(ADM_KEY)}catch(e){}ah=ah||data.adminHash||'';CFG.adminHash=String(ah).indexOf('pbkdf2$sha256$')===0?String(ah):''}DB=data.questions;
 try{if(Array.isArray(window.EXT_EXAM)&&window.EXT_EXAM.length&&!DB.some(function(x){return x&&x.sec==='ex'})){
  var chn={};DB.forEach(function(x){if(x&&x.ch!=null&&!chn[x.ch])chn[x.ch]=x.chapter});
  var seen=new Set(DB.map(function(x){return x.id}));
  window.EXT_EXAM.forEach(function(e){if(!e||!e.q||seen.has(e.id))return;
   var ex=(Array.isArray(e.exams)&&e.exams.length)?e.exams.slice():(e.exam?[e.exam]:[]);
   DB.push({id:e.id,ch:e.ch,chapter:chn[e.ch]||e.chapter||'',q:e.q,a:e.a||'',d:0,tags:e.topic?[e.topic]:[],src:'py',sec:'ex',exam:ex})})}}catch(e){}
 try{jstDone()}catch(e){}
 init()}
function chapters(){const m=new Map();DB.forEach(x=>m.set(x.ch,x.chapter));return [...m]}
function init(){const o=chapters().map(([n,t])=>'<option value="'+n+'">'+n+'. '+esc(t)+'</option>').join('');
 $('ch').innerHTML='<option value="0">সব অধ্যায়</option>'+o;$('nch').innerHTML=o;$('uch').innerHTML='<option value="0">সব অধ্যায়</option>'+o;uInit();
 $('ch').onchange=()=>{limit=100;render()};['df','st'].forEach(i=>{$(i).oninput=()=>{limit=100;render()}});
 /* সার্চ: প্রতি অক্ষরে নয় — টাইপ থামার ~২০০ms পর একবার ফিল্টার; Enter/ক্লিয়ারে সাথে সাথে */
 {const se=$('s');
  se.oninput=()=>{clearTimeout(window._sDeb);window._sDeb=setTimeout(()=>{window._sDeb=null;limit=100;render()},200)};
  if(!se._dbn){se._dbn=1;['search','change'].forEach(ev=>se.addEventListener(ev,()=>{if(window._sDeb){clearTimeout(window._sDeb);window._sDeb=null;limit=100;render()}}))}}
 $('more').onclick=()=>{limit+=100;render()};
 $('adminBtn').onclick=()=>{if(admin){admin=false;edit=null;mcqEdit=null;blurK();render();if(mcqMode)renderMcq()}else{const g=$('lg');g.hidden=!g.hidden;$('lgm').textContent='';if(g.hidden)blurK();else $('lgp').focus()}};
 if(!window._lgMO){window._lgMO=1;try{new MutationObserver(function(){if($('lg').hidden&&_lgSetup){lgReset();$('lgp').value='';$('lgm').textContent=''}}).observe($('lg'),{attributes:true,attributeFilter:['hidden']})}catch(e){}}
 $('lgb').onclick=doLogin;$('lgp').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();doLogin()}};
 $('addBtn').onclick=addQ;$('exp').onclick=expJ;$('imp').onclick=()=>$('file').click();$('file').onchange=impJ;
 $('pw').onclick=()=>{const b=$('pwb');b.hidden=!b.hidden;$('pwm').textContent='';if(b.hidden)blurK();else $('opw').focus()};
 $('pws').onclick=savePw;$('npw').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();savePw()}};
 $('rst').onclick=()=>appConfirm('এই ব্রাউজারের সব অ্যাডমিন পরিবর্তন ও সেভ করা JSON ক্যাশ মুছে ফেলবেন? (আপনার পড়ার অগ্রগতি মুছবে না)','মুছুন',async()=>{try{localStorage.removeItem('itqa_db');localStorage.removeItem('itqa_db_backup');localStorage.removeItem(ADM_KEY)}catch(e){}try{await idbDel('itqa_db');await idbDel('itqa_db_backup')}catch(e){}await jcClear();location.reload()});
 $('list').onclick=onAct;applyTheme();applyLang();applyFont();render()}
const uLab=x=>(x.a?'✓ ':'○ ')+x.ch+'.'+(String(x.id).split('-')[1]||'')+' '+(x.q.length>70?x.q.slice(0,70)+'…':x.q);
function uList(){const v=+$('uch').value,e=$('uemp').checked,prev=$('uq').value,items=DB.filter(x=>keyW(x)===($('usrc')?$('usrc').value:'py')&&(!v||x.ch===v)&&(!e||!x.a));
 $('uq').innerHTML=items.map(x=>'<option value="'+esc(x.id)+'">'+esc(uLab(x))+'</option>').join('');
 if(items.some(x=>x.id===prev))$('uq').value=prev;
 $('ucount').textContent=items.length+'টি প্রশ্ন (✓ = উত্তর আছে, ○ = নেই)';uLoad()}
function uLoad(){const x=DB.find(i=>i.id===$('uq').value);$('umsg').textContent='';
 $('uqt').textContent=x?x.q:'কোনো প্রশ্ন পাওয়া যায়নি';$('ua').value=x?(x.a||''):'';$('ua').disabled=!x}
function uSave(next){const sel=$('uq'),x=DB.find(i=>i.id===sel.value);if(!x)return;
 x.a=clean($('ua').value.trim());saveDB();render();
 const o=sel.options[sel.selectedIndex];if(o)o.textContent=uLab(x);
 if(next&&sel.selectedIndex<sel.options.length-1){sel.selectedIndex++;uLoad();$('umsg').textContent='আগের উত্তর সেভ হয়েছে ✓'}
 else $('umsg').textContent='সেভ হয়েছে ✓'}
function uInit(){$('uch').onchange=uList;$('uemp').onchange=uList;$('uq').onchange=uLoad;
 $('usave').onclick=()=>uSave(false);$('unext').onclick=()=>uSave(true);$('udet').ontoggle=()=>{if($('udet').open)uList()}}
function blurK(){const a=document.activeElement;if(a&&a!==document.body&&a.blur)a.blur()}
let _lgBusy=false,_lgSetup=false;
function lgReset(){_lgSetup=false;const i=$('lgp'),b=$('lgb');if(i&&i._ph!=null)i.placeholder=i._ph;if(b&&b._tx!=null)b.textContent=b._tx}
function lgGrant(){const i=$('lgp');admin=true;i.value='';blurK();$('lg').hidden=true;$('lgm').textContent='';lgReset();admOk();admIdleArm();render();if(mcqMode)renderMcq()}
async function doLogin(){
 if(_lgBusy)return;
 const i=$('lgp'),m=$('lgm'),b=$('lgb'),en=LANG==='en',pw=i.value;
 m.style.color='var(--bad)';
 if((_lgSetup||!hasPw())&&!(window.ITQA_ADMIN_OK&&ITQA_ADMIN_OK())){m.textContent=en?'Sign in with an admin account first.':'আগে অ্যাডমিন অ্যাকাউন্টে সাইন ইন করুন।';return}
 if(!_lgSetup&&!hasPw()){
  const i2=$('lgp');if(!HAS_SUBTLE){m.textContent=en?'Open this page over HTTPS to log in.':'লগইন করতে পেজটি HTTPS-এ খুলুন।';return}
  i2._ph=i2._ph!=null?i2._ph:i2.placeholder;b._tx=b._tx!=null?b._tx:b.textContent;
  _lgSetup=true;i2.value='';i2.placeholder=en?'New password (min '+PW_MIN+' chars)':'নতুন পাসকোড (কমপক্ষে '+PW_MIN+' অক্ষর)';
  b.textContent=en?'Set':'সেট করুন';m.style.color='var(--mut)';m.textContent=en?'Choose a new admin password.':'নতুন অ্যাডমিন পাসকোড দিন।';i2.focus();return;
 }
 if(_lgSetup){                                   /* ডিফল্ট পাসকোডের পর: নতুন শক্তিশালী পাসকোড সেট */
  const why=pwPolicy(pw,en);if(why){m.textContent=why;return}
  _lgBusy=true;b.disabled=true;
  try{const old=CFG.adminHash;CFG.adminHash=await mkHash(pw);if(!saveDB()){CFG.adminHash=old;throw 0}lgGrant();admNote(en?'New admin password set ✓':'নতুন অ্যাডমিন পাসকোড সেট হয়েছে ✓')}
  catch(e){m.textContent=en?'Could not set the password.':'পাসকোড সেট করা যায়নি।'}
  finally{_lgBusy=false;b.disabled=false}
  return;
 }
 const w=admLockLeft();if(w>0){m.textContent=admLockMsg(w,en);return}
 if(!pw){return}
 _lgBusy=true;b.disabled=true;m.textContent=en?'Checking…':'যাচাই হচ্ছে…';
 try{
  const r=await verifyAdmin(pw);
  if(r.nosubtle){m.textContent=en?'Open this page over HTTPS to log in.':'লগইন করতে পেজটি HTTPS-এ খুলুন।';return}
  if(!r.ok){
   const f=admFail();
   m.textContent=f.sec?admLockMsg(f.sec,en):((I18N[LANG]||I18N.bn).wrongPass+(en?' ('+(3-f.n)+' tries left)':' (আর '+(3-f.n)+' বার চেষ্টা করা যাবে)'));
   i.select();return;
  }
  lgGrant();
 }catch(e){m.textContent=en?'Login failed.':'লগইন ব্যর্থ হয়েছে।'}
 finally{_lgBusy=false;b.disabled=false}
}
async function savePw(){
 const o=$('opw'),i=$('npw'),m=$('pwm'),en=LANG==='en',p=i.value,b=$('pws');
 if(_lgBusy)return;
 const w=admLockLeft();if(w>0){m.textContent=admLockMsg(w,en);return}
 if(!o.value){m.textContent=en?'Enter the current password':'বর্তমান পাসকোড লিখুন';o.focus();return}
 if(!p){m.textContent=en?'Enter a new password':'নতুন পাসকোড লিখুন';return}
 const why=pwPolicy(p,en);if(why){m.textContent=why;return}
 _lgBusy=true;b.disabled=true;m.textContent=en?'Checking…':'যাচাই হচ্ছে…';
 try{
  const r=await verifyAdmin(o.value);
  if(!r.ok){const f=admFail();m.textContent=f.sec?admLockMsg(f.sec,en):(en?'Current password is wrong':'বর্তমান পাসকোড ভুল');o.select();return}
  admOk();const old=CFG.adminHash;CFG.adminHash=await mkHash(p);if(!saveDB()){CFG.adminHash=old;throw 0}
  o.value='';i.value='';blurK();$('pwb').hidden=true;m.textContent=en?'Password changed ✓':'পাসকোড বদলানো হয়েছে ✓';
 }catch(e){m.textContent=en?'Could not change the password.':'পাসকোড বদলানো যায়নি।'}
 finally{_lgBusy=false;b.disabled=false}
}
function tags(v){return v.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean)}
function examList(x){var e=x&&x.exam;if(!e)return [];if(!Array.isArray(e))e=String(e).split(',');return e.map(function(s){return String(s).trim()}).filter(Boolean)}
function mcqExamChips(x){var e=x&&x.exam;if(!e)return '';if(!Array.isArray(e))e=[e];return e.map(function(t){t=String(t).trim();return t?'<span class="exm" title="'+esc(t)+'">'+esc(t)+'</span>':''}).join('')}
function examChips(x){return examList(x).map(function(e){return '<button type="button" class="exm" data-act="tag" data-id="'+esc(e)+'" title="'+esc(e)+'">'+esc(e)+'</button>'}).join('')}
function addQ(){const q=$('nq').value.trim();if(!q){alert('প্রশ্ন লিখুন');return}const ch=+$('nch').value;if($('nsrc')&&$('nsrc').value==='pyex'&&!examList({exam:$('nexam').value}).length){alert('পরীক্ষার নাম লিখুন (যেমন: BUET, Bank)');return}
 const nums=DB.filter(x=>x.ch===ch).map(x=>+String(x.id).split('-')[1]||0),id=ch+'-'+(Math.max(0,...nums)+1);
 const item={id,ch,chapter:(DB.find(x=>x.ch===ch)||{}).chapter||'',q,a:clean($('na').value.trim()),d:+$('nd').value,tags:tags($('nt').value),src:($('nsrc')&&$('nsrc').value==='cm'?'cm':'py')};
 if($('nsrc')&&$('nsrc').value==='pyex'){item.sec='ex';item.exam=examList({exam:$('nexam').value})}
 let at=DB.length;for(let i=DB.length-1;i>=0;i--){if(DB[i].ch===ch){at=i+1;break}}DB.splice(at,0,item);saveDB();
 $('nq').value=$('na').value=$('nt').value='';alert('যোগ হয়েছে: অধ্যায় '+ch+' · প্রশ্ন '+id.split('-')[1]);if(typeof setWKey==='function')setWKey(item);else render()}
function dlJson(o,n){const b=new Blob([JSON.stringify(o,null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function expJ(){const W=DB.filter(function(x){return x&&x.src!=='cm'}),C=DB.filter(function(x){return x&&x.src==='cm'});
 dlJson({adminHash:CFG.adminHash,questions:W,syllabus:(window.SylAPI&&SylAPI.get())||undefined},'questions-py.json');
 setTimeout(function(){dlJson({questions:C},'questions-cm.json')},600);
 setTimeout(function(){dlJson({mcqs:MCQ_DB},'mcqs.json')},1200)}
function validImport(j){
 const bad=[],obj=x=>x&&typeof x==='object'&&!Array.isArray(x),str=v=>typeof v==='string'&&v.trim()!=='';
 if(!obj(j))return['ফাইলের মূল অংশ JSON object নয়'];
 const Q=j.questions,M=j.mcqs;
 if(Q===undefined&&M===undefined)return['questions বা mcqs তালিকা নেই'];
 const list=(L,n,ok)=>{if(L===undefined)return;if(!Array.isArray(L)||!L.length){bad.push(n+' খালি বা তালিকা নয়');return}
  const seen=new Set();L.forEach((x,i)=>{if(!obj(x)||!(str(x.id)||Number.isFinite(x.id))||!str(x.q)||!ok(x))bad.push(n+' #'+(i+1)+': তথ্য অসম্পূর্ণ বা ভুল');
   else if(seen.has(String(x.id)))bad.push(n+' #'+(i+1)+': একই id দুইবার ('+x.id+')');else seen.add(String(x.id))})};
 list(Q,'questions',x=>Number.isFinite(+x.ch)&&(x.a===undefined||typeof x.a==='string'));
 list(M,'mcqs',x=>Array.isArray(x.opts)&&x.opts.length>1&&Number.isInteger(x.ans)&&x.ans>=0&&x.ans<x.opts.length);
 return bad;
}
function autoBackup(){const d=new Date(),z=n=>String(n).padStart(2,'0');
 dlJson({questions:DB,mcqs:MCQ_DB,syllabus:(window.SylAPI&&SylAPI.get())||undefined},'itqa-backup-'+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'-'+z(d.getHours())+z(d.getMinutes())+z(d.getSeconds())+'.json')}
async function applyImport(j){   /* সব সেভ হবে, নয়তো কিছুই বদলাবে না */
 const iq=j.questions,sy=j.syllabus&&typeof j.syllabus==='object'&&window.SylAPI?j.syllabus:null,done=[];
 let db=DB,ml=null,oldIdb,iqDone=false;
 try{
  const w=[];
  if(iq){iq.forEach(x=>{x.ch=+x.ch;if(x.a)x.a=clean(x.a)});
   const ic=iq.some(x=>x.src==='cm'),ip=iq.some(x=>x.src!=='cm');
   if(ic&&!ip)db=DB.filter(x=>x.src!=='cm').concat(iq);else if(ip&&!ic&&DB.some(x=>x.src==='cm'))db=iq.concat(DB.filter(x=>x.src==='cm'));else db=iq;
   }   /* প্রশ্নভাণ্ডার নিচে IndexedDB-তে যায়; পাসকোড ফাইল থেকে নেওয়া হয় না */
  if(j.mcqs){ml=Object.assign({},MCQL);j.mcqs.forEach(x=>{if(x.id)ml[x.id]=x});w.push(['itqa_mcq_local',ml])}
  if(sy)w.push(['itqa_syl',sy]);
  if(iq){oldIdb=await idbGet('itqa_db').catch(function(){return undefined});await idbPut('itqa_db',{questions:db,base:REMOTE_FP});iqDone=true}
  w.forEach(([k,v])=>{const old=localStorage.getItem(k);localStorage.setItem(k,JSON.stringify(v));done.push([k,old])});
 }catch(e){
  let restored=true;
  if(iqDone){try{if(oldIdb)await idbPut('itqa_db',oldIdb);else await idbDel('itqa_db')}catch(x){restored=false}}
  done.forEach(([k])=>{try{localStorage.removeItem(k)}catch(x){}});   /* আগে জায়গা খালি, তারপর পুরনো মান */
  done.forEach(([k,old])=>{try{if(old!==null)localStorage.setItem(k,old)}catch(x){restored=false}});
  alert(restored?'ইমপোর্ট ব্যর্থ (স্টোরেজ ভরা বা বন্ধ)। কিছু বদলায়নি।':'ইমপোর্ট ব্যর্থ, আগের ডেটা পুরো ফেরানো যায়নি। ডাউনলোড হওয়া ব্যাকআপটি ইমপোর্ট করুন।');
  return;
 }
 if(iq){DB=db;local=true}
 if(ml){MCQL=ml;j.mcqs.forEach(x=>{if(x.id)putMcq(x)})}
 if(sy)SylAPI.set(sy);
 if(iq)init();
 alert('ইমপোর্ট সফল');
}
function impPreview(j){
 const norm=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((o,i)=>(o[i]=v[i],o),{}):v);
 const diff=(old,inc,fix)=>{const m=new Map(old.map(x=>[String(x.id),x]));let add=0,chg=0,same=0;inc.forEach(x=>{const o=m.get(String(x.id));if(!o)add++;else if(norm(o)!==norm(fix(x)))chg++;else same++});return{add,chg,same}};
 const line=(n,d,del)=>n+': নতুন '+d.add+', পরিবর্তন '+d.chg+', অপরিবর্তিত '+d.same+', বাদ '+del;
 const out=[],iq=j.questions;
 if(iq){const ic=iq.some(x=>x.src==='cm'),ip=iq.some(x=>x.src!=='cm');
  const scope=DB.filter(x=>ic&&!ip?x.src==='cm':ip&&!ic?x.src!=='cm':true),ids=new Set(iq.map(x=>String(x.id)));
  out.push(line('প্রশ্ন',diff(DB,iq,x=>{const y=Object.assign({},x,{ch:+x.ch});if(y.a)y.a=clean(y.a);return y}),scope.filter(x=>!ids.has(String(x.id))).length))}
 if(j.mcqs)out.push(line('MCQ',diff(MCQ_DB,j.mcqs,x=>x),0));
 if(j.syllabus)out.push('সিলেবাস: ফাইলেরটি দিয়ে বদলে যাবে');
 return out.join('\n')}
function impJ(e){const f=e.target.files[0];e.target.value='';if(!f)return;
 if(f.size>20*1048576){alert('ফাইলটি ২০ MB-এর বেশি');return}
 const r=new FileReader();r.onerror=()=>alert('ফাইল পড়া যায়নি');
 r.onload=()=>{let j;try{j=JSON.parse(r.result)}catch(x){alert('এটি বৈধ JSON নয়');return}
  const bad=validImport(j);if(bad.length){alert('ইমপোর্ট বাতিল, কিছু বদলায়নি:\n'+bad.slice(0,5).join('\n')+(bad.length>5?'\n… মোট '+bad.length+'টি সমস্যা':''));return}
  try{autoBackup()}catch(x){alert('ব্যাকআপ বানানো যায়নি, তাই ইমপোর্ট বাতিল।');return}
  appConfirm(impPreview(j)+'\n\nবর্তমান ডেটার ব্যাকআপ ডাউনলোড শুরু হয়েছে। Downloads-এ ফাইলটি দেখে নিয়ে ইমপোর্ট করুন।','ইমপোর্ট',()=>applyImport(j));const m=document.getElementById('amod');if(m)m.style.whiteSpace='pre-line'};
 r.readAsText(f)}
/* ---- সার্চ ইনডেক্স: প্রতিটি প্রশ্নের lowercase টেক্সট/ট্যাগ একবারই বানানো হয় (প্রশ্ন/উত্তর/ট্যাগ/পরীক্ষা বদলালে নিজে নতুন হয়) ---- */
const _SIX=new WeakMap();
function sIdx(x){
 const tg=Array.isArray(x.tags)?x.tags:[],tj=tg.join('\u0001'),ex=examList(x),ej=ex.join('\u0001');
 let c=_SIX.get(x);
 if(c&&c.q===x.q&&c.a===x.a&&c.tj===tj&&c.ej===ej)return c;
 c={q:x.q,a:x.a,tj:tj,ej:ej,
  tl:tg.map(g=>String(g).toLowerCase()),el:ex.map(g=>g.toLowerCase()),
  hay:(x.q+' '+tg.join(' ')+' '+ex.join(' ')+' '+strip(x.a)).toLowerCase()};
 _SIX.set(x,c);return c;
}
let _SQ={s:null};
function sQuery(s){
 if(_SQ.s===s)return _SQ;
 const t=s.toLowerCase().trim();
 _SQ={s:s,tag:t[0]==='#',k:t.slice(1),w:t.split(/\s+/)};return _SQ;
}
function match(x,s){if(!s)return true;const Q=sQuery(s),c=sIdx(x);
 if(Q.tag)return c.tl.some(g=>g.includes(Q.k))||c.el.some(g=>g.includes(Q.k));
 return Q.w.every(w=>c.hay.includes(w))}
function qStarSvg(){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.55 5.4 5.9.75-4.35 4.05 1.12 5.85L12 16.35 6.78 19.25l1.12-5.85L3.55 9.35l5.9-.75L12 3.2z"/></svg>'}
function card(x){const v=isRev(x.id),r=!!S.read[x.id],f=Math.min(3,+S.star[x.id]||0),id=esc(x.id),k=id.split('-')[1];
 const tSpent=Math.round(+(S.time&&S.time[x.id]||0));
 const avg=avgReadTime();
 const isMax=tSpent>=MAX_READ_SEC;
 let tClass=''; if(isMax)tClass=' maxed'; else if(tSpent&&avg){ if(tSpent>avg*1.6)tClass=' slow'; else if(tSpent<avg*0.7)tClass=' fast'; }
 if(admin&&edit===x.id)return '<div class="q"><span class="n">অধ্যায় '+x.ch+' · প্রশ্ন '+k+' (সম্পাদনা)</span><textarea id="eq">'+esc(x.q)+'</textarea><textarea id="ea">'+esc(x.a)+'</textarea><div class="row"><select id="ed">'+LV().map((l,i)=>'<option value="'+i+'"'+(x.d===i?' selected':'')+'>'+l+'</option>').join('')+'</select><input id="et" value="'+esc(x.tags.join(', '))+'" placeholder="ট্যাগ"></div>'+(x.sec==='ex'?'<input id="eex" value="'+esc(examList(x).join(', '))+'" placeholder="পরীক্ষার নাম (কমা দিয়ে আলাদা করুন)">':'')+'<div class="bar"><button data-act="save" data-id="'+id+'">সেভ</button><button class="o" data-act="cancel" data-id="'+id+'">বাতিল</button></div></div>';
 let h='<div class="q'+(r?' rd':'')+(v?' rvq':'')+tClass+'"><button type="button" class="sqs'+(f?' on':'')+'" title="চাপলে ১→২→৩ স্টার, আবার চাপলে বন্ধ" data-act="star" data-id="'+id+'" aria-label="star">'+qStarSvg()+(f?'<i class="lvl">'+f+'</i>':'')+'</button><span class="n">QUESTION '+k+'</span><div class="qmeta"><span class="cm">'+(LANG==='en'?'Chapter ':'অধ্যায় ')+x.ch+'</span><span class="lv">'+LV()[x.d]+'</span>'+examChips(x);
 if(tSpent){ h+='<span class="tm'+(isMax?' max':'')+'" title="'+(isMax?'সর্বোচ্চ ১০ মিনিট — টাইমার বন্ধ':'আপনি এই প্রশ্নে মোট '+fmtTime(tSpent)+' সময় দিয়েছেন')+'">⏱ '+(isMax?'১০মি (ম্যাক্স)':fmtTime(tSpent))+'</span>';
 h+='<button class="tmreset" data-act="resettimer" data-id="'+id+'" title="এই প্রশ্নের সময় রিসেট করুন">↺</button>';
  const lr=lastReadOf(x.id); if(lr){ h+='<span class="lrs" title="'+(LANG==='en'?'Last read':'সর্বশেষ পড়া হয়েছে')+'"><span class="lrt">Last Read:</span> '+fmtStamp(lr)+'</span>'; } }
 h+='</div>';
 h+='<div class="qt">'+esc(x.q)+'</div>';
 h+='<div class="chips">'+x.tags.map(t=>'<button class="tag" data-act="tag" data-id="'+esc(t)+'">#'+esc(t)+'</button>').join('')+'</div>';
 h+=x.a?'<button data-act="show" data-id="'+id+'">'+(I18N[LANG]||I18N.bn).showA+'</button><div class="a"'+(openAnswers.has(x.id)?'':' hidden')+'>'+clean(x.a)+'</div>':'<div class="a pend">উত্তর এখনো লেখা হয়নি।</div>';
 if(v){const _rt=(S.rtag&&S.rtag[x.id])||[];h+='<div class="rtags"><span class="rl">'+(LANG==='en'?'Why revise? (tag your weakness)':'কেন রিভিশন? (দুর্বলতার ধরন বাছুন)')+'</span>'+RTAGS.map(g=>'<button type="button" class="rt'+(_rt.indexOf(g.k)>=0?' on':'')+'" data-act="rtag" data-t="'+g.k+'" data-id="'+id+'" title="'+g.tip+'">'+g.i+' '+g.n+'</button>').join('')+'</div>'}
 h+='<div class="bar"><button class="'+(r?'on':'o')+'" data-act="read" data-id="'+id+'">'+(r?(I18N[LANG]||I18N.bn).markedRead:(I18N[LANG]||I18N.bn).markRead)+'</button><button class="rv '+(v?'on':'o')+'" data-act="rev" data-id="'+id+'">'+(v?(I18N[LANG]||I18N.bn).markedRev:(I18N[LANG]||I18N.bn).markRev)+'</button>';
 if(x.a)h+='<button class="o" data-act="share" data-id="'+id+'">'+(LANG==='en'?'📤 Share':'📤 শেয়ার')+'</button>';
 if(admin)h+='<button class="o" data-act="edit" data-id="'+id+'">✎ সম্পাদনা</button><button class="o dg" data-act="del" data-id="'+id+'">মুছুন</button>';
 return h+'</div></div>'}

function updateProgress(){
  const PDB=DB.filter(inWPart);const total=PDB.length;
  const readAll=PDB.filter(x=>!!S.read[x.id]).length;
  const pctAll=total?Math.round(readAll*100/total):0;
  const allL=$('progAllLabel'), allT=$('progAllText'), allF=$('progAllFill');
  if(allL) allL.textContent=LANG==='en'?('Overall · '+pctAll+'%'):('মোট অগ্রগতি · '+pctAll+'%');
  if(allT) allT.textContent=readAll+'/'+total;
  if(allF) allF.style.width=pctAll+'%';

  const chVal=+(window.progChFill?window.progChFill('progCh','itqa_pgch_w',PDB):($('progCh')?$('progCh').value:0));
  const chL=$('progChLabel'), chT=$('progChText'), chF=$('progChFill');
  const chRow=chF&&chF.closest?chF.closest('.progress-row'):null;
  const multi=$('progChMulti');

  // Single chapter selected → only that chapter's questions on the bar
  if(chVal){
    const chQs=PDB.filter(x=>x.ch===chVal);
    const readCh=chQs.filter(x=>!!S.read[x.id]).length;
    const pctCh=chQs.length?Math.round(readCh*100/chQs.length):0;
    const hit=DB.find(x=>x.ch===chVal);
    const chName=hit?(hit.ch+'. '+(hit.chapter||'')):((LANG==='en'?'Chapter ':'অধ্যায় ')+chVal);
    if(chRow) chRow.hidden=false;
    if(multi) multi.hidden=true;
    if(chL) chL.textContent=(LANG==='en'?'Chapter · ':'অধ্যায় · ')+chName+' · '+pctCh+'%';
    if(chT) chT.textContent=readCh+'/'+chQs.length;
    if(chF) chF.style.width=pctCh+'%';
    return;
  }

  // All chapters → list each chapter progress (only its own questions)
  if(chRow) chRow.hidden=true;
  if(multi){
    multi.hidden=false;
    const map=new Map();
    PDB.forEach(x=>{
      if(!map.has(x.ch)) map.set(x.ch,{ch:x.ch,name:x.chapter||'',total:0,read:0});
      const o=map.get(x.ch); o.total++; if(S.read[x.id]) o.read++;
    });
    const rows=[...map.values()].sort((a,b)=>a.ch-b.ch);
    multi.innerHTML=rows.map(o=>{
      const pct=o.total?Math.round(o.read*100/o.total):0;
      const title=o.ch+'. '+(o.name||'');
      return '<div class="progress-row mini"><div class="progress-label"><span>'+esc(title)+' · '+pct+'%</span><span>'+o.read+'/'+o.total+'</span></div><div class="progress-track"><div class="progress-fill ch" style="width:'+pct+'%"></div></div></div>';
    }).join('');
  }
}

function render(){const t=(typeof I18N!=='undefined'&&I18N[LANG])||{roleA:'অ্যাডমিন',roleU:'ইউজার',adminLogout:'লগআউট',adminLogin:'অ্যাডমিন লগইন'};$('role').textContent=admin?t.roleA:t.roleU;$('role').className='pill'+(admin?' ad':'');$('adminBtn').textContent=admin?t.adminLogout:t.adminLogin;$('admin').hidden=!admin;if(!admin){$('pwb').hidden=true;$('pwm').textContent=''}
 const v=+$('ch').value,s=$('s').value,df=+$('df').value,st=$('st').value,out=[];
 const _avg=avgReadTime();
 for(const x of DB){if(!inWPart(x))continue;if(v&&x.ch!==v)continue;if(df>=0&&x.d!==df)continue;const r=!!S.read[x.id],f=Math.min(3,+S.star[x.id]||0);const tSpent=+(S.time&&S.time[x.id]||0);if(st==='unread'&&r)continue;if(st==='read'&&!r)continue;if(st==='star'&&!f)continue;if(st==='rev'&&!isRev(x.id,_avg))continue;if(st==='slow'){const isSlow=tSpent>=MAX_READ_SEC||(_avg>0&&tSpent>_avg*1.6);if(!isSlow)continue;}if(/^s[123]$/.test(st)&&f!==+st[1])continue;if(st.indexOf('rt_')===0){if(!isRev(x.id,_avg))continue;const _tg=(S.rtag&&S.rtag[x.id])||[];if(_tg.indexOf(st.slice(3))<0)continue}if(!match(x,s))continue;out.push(x)}
 $('list').innerHTML=out.slice(0,limit).map(card).join('');$('more').hidden=out.length<=limit;
 const cnt={};DB.forEach(x=>x.tags.forEach(t=>cnt[t]=(cnt[t]||0)+1));
 if(WPART==='py'&&WSEC==='ex'){DB.forEach(x=>{if(inWPart(x))examList(x).forEach(e=>{cnt[e]=(cnt[e]||0)+100000})})}
 $('chips').innerHTML=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([t])=>'<button class="tag" data-act="tag" data-id="'+esc(t)+'">#'+esc(t)+'</button>').join('');
 $('chips').onclick=onAct;
 try{const t2=(typeof I18N!=='undefined'&&I18N[LANG])?I18N[LANG]:null;
  const times=Object.values(S.time||{}).filter(v=>v>0);
  const totalT=times.reduce((a,b)=>a+b,0);
  const avgT=times.length?totalT/times.length:0;
  let timeStr='';
  if(times.length) timeStr=' · ⏱ মোট '+fmtTime(totalT)+' · গড় '+fmtTime(avgT);
  let easy=0,mid=0,hard=0;
  out.forEach(x=>{if(x.d===0)easy++;else if(x.d===2)hard++;else mid++;});
  const diffStr=t2
   ?(' · '+easy+' '+(t2.easy||'সহজ')+' · '+mid+' '+(t2.mid||'মাঝারি')+' · '+hard+' '+(t2.hard||'কঠিন'))
   :(' · '+easy+' easy · '+mid+' mid · '+hard+' hard');
  if(t2)$('info').textContent=t2.found(out.length)+diffStr+' · '+t2.readN(Object.keys(S.read).length)+' · '+t2.starN(Object.keys(S.star).length)+' · '+t2.revN(DB.filter(x=>isRev(x.id,_avg)).length)+timeStr+(local?t2.localOn:'');
  else $('info').textContent=out.length+' found'+diffStr+timeStr;
  updateProgress();
 }catch(e){$('info').textContent=out.length+' found'}
}
function onAct(e){const b=e.target.closest('button[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id,y=window.scrollY;
 if(a==='share'){shareOpen('w',id);return}
 if(a==='rtag'){const k=b.dataset.t;S.rtag=S.rtag||{};const cur=(S.rtag[id]||[]).slice(),i=cur.indexOf(k);if(i>=0)cur.splice(i,1);else cur.push(k);if(cur.length)S.rtag[id]=cur;else delete S.rtag[id];saveMarks();render();window.scrollTo(0,y);return}
 if(a==='show'){const d=b.nextElementSibling;const opening=d.hidden;d.hidden=!d.hidden;if(opening){openAnswers.add(id);startTimer(id);limitRunningTimers(id)}else{stopTimer(id);openAnswers.delete(id)}return}
 if(a==='filterslow'){stopAllTimers();openAnswers.clear();$('st').value='slow';$('s').value='';limit=100;document.body.classList.remove('menu');render();window.scrollTo(0,0);return}
 if(a==='resettimer'){
  delete openTimers[id];
  openAnswers.delete(id);
  S.time=S.time||{};
  try{window.BIN&&BIN.addTime1(id)}catch(e){}
  delete S.time[id];
  if(S.lastRead)delete S.lastRead[id];
  saveMarks();
  render();window.scrollTo(0,y);return
 }
 if(a==='tag'){stopAllTimers();openAnswers.clear();$('s').value='#'+id;limit=100;document.body.classList.remove('menu');render();window.scrollTo(0,0);return}
 // only stop THIS question's timer when marking it — keep other answers open
 if(a==='star'||a==='read'||a==='rev'){stopTimer(id);openAnswers.delete(id)}
 if(a==='star'){const n=((+S.star[id]||0)%4+1)%4;if(n)S.star[id]=n;else delete S.star[id];saveMarks()}
 else if(a==='read'){const t=S.read;if(t[id])delete t[id];else t[id]=1;saveMarks()}
 else if(a==='rev'){S.dis=S.dis||{};if(isRev(id)){delete S.rev[id];if(S.rtag)delete S.rtag[id];if(isAutoRev(id))S.dis[id]=1}else{S.rev[id]=1;delete S.dis[id]}saveMarks()}
 else if(!admin){/* non-admin other acts already handled */;render();window.scrollTo(0,y);return}
 else if(a==='edit'){stopTimer(id);openAnswers.delete(id);edit=id}
 else if(a==='cancel')edit=null;
 else if(a==='save'){const x=DB.find(i=>i.id===id);if(x){x.q=$('eq').value.trim()||x.q;x.a=clean($('ea').value.trim());x.d=+$('ed').value;x.tags=tags($('et').value);if($('eex'))x.exam=examList({exam:$('eex').value});saveDB()}edit=null}
 else if(a==='del'){appConfirm('প্রশ্নটি মুছে ফেলবেন?','মুছুন',()=>{stopTimer(id);openAnswers.delete(id);DB=DB.filter(i=>i.id!==id);saveDB()})}
 render();window.scrollTo(0,y)}


/* ===== MCQ Practice ===== */
const MCQ_DB=[
{id:'m1-1',src:'cm',ch:1,chapter:'Computer Fundamentals & Number Systems',d:0,q:'System software-এর উদাহরণ কোনটি?',opts:['Microsoft Word','Windows Operating System','Google Chrome','Adobe Photoshop'],ans:1,exp:'OS, driver, compiler ইত্যাদি system software — hardware ও application পরিচালনা করে।'},
{id:'m1-2',src:'cm',ch:1,chapter:'Computer Fundamentals & Number Systems',d:0,q:'1 byte-এ কত bit থাকে?',opts:['4','8','16','32'],ans:1,exp:'1 byte = 8 bits — এটি মৌলিক সংজ্ঞা।'},
{id:'m1-3',src:'cm',ch:1,chapter:'Computer Fundamentals & Number Systems',d:1,q:'OMR পূর্ণরূপ কী?',opts:['Optical Mark Recognition','Optical Media Reader','Online Mark Register','Ordered Mark Reader'],ans:0,exp:'OMR = Optical Mark Recognition — পরীক্ষার উত্তরপত্রে বাবল পড়ে।'},
{id:'m1-4',src:'cm',ch:1,chapter:'Computer Fundamentals & Number Systems',d:1,q:'MICR সাধারণত কোথায় ব্যবহৃত হয়?',opts:['স্কুল পরীক্ষা','ব্যাংক চেক','ওয়েব ফর্ম','প্রিন্টার ক্যালিব্রেশন'],ans:1,exp:'MICR (Magnetic Ink Character Recognition) ব্যাংক চেকের নিচের ম্যাগনেটিক অক্ষর পড়ে।'},
{id:'m1-5',src:'cm',ch:1,chapter:'Computer Fundamentals & Number Systems',d:1,q:'ASCII-তে একটি অক্ষর সাধারণত কত bit নেয়?',opts:['4','7 বা 8','16','32'],ans:1,exp:'ঐতিহ্যগত ASCII 7-bit; praktikal ব্যবহার প্রায়ই 8-bit (extended)।'},
{id:'m1-6',src:'cm',ch:1,chapter:'Computer Fundamentals & Number Systems',d:2,q:'Signed 8-bit two\'s complement-এর রেঞ্জ কী?',opts:['0 থেকে 255','−127 থেকে 127','−128 থেকে 127','−256 থেকে 255'],ans:2,exp:'8-bit two\'s complement: −128 … +127।'},
{id:'m1-7',src:'cm',ch:1,chapter:'Computer Fundamentals & Number Systems',d:1,q:'UTF-8 সম্পর্কে সঠিক কোনটি?',opts:['সব অক্ষরই 1 byte','Variable-length encoding','শুধু ইংরেজির জন্য','সবসময় UTF-16-এর চেয়ে বড়'],ans:1,exp:'UTF-8 variable-length (1–4 byte); ASCII অক্ষর 1 byte-এই থাকে।'},
{id:'m2-1',src:'cm',ch:2,chapter:'Computer Architecture, Organization & Microprocessors',d:0,q:'SRAM সাধারণত কোথায় ব্যবহার হয়?',opts:['মেইন মেমোরি','CPU ক্যাশ','হার্ড ডিস্ক','অপটিক্যাল ডিস্ক'],ans:1,exp:'SRAM দ্রুত ও ব্যয়বহুল — সাধারণত cache-এ। DRAM মেইন মেমোরিতে।'},
{id:'m2-2',src:'cm',ch:2,chapter:'Computer Architecture, Organization & Microprocessors',d:0,q:'DRAM-এর বৈশিষ্ট্য কোনটি?',opts:['Refresh লাগে না','Flip-flop সেল','Refresh প্রয়োজন','শুধু ROM-এ থাকে'],ans:2,exp:'DRAM capacitor-ভিত্তিক; charge ধরে রাখতে পর্যায়ক্রমে refresh করতে হয়।'},
{id:'m2-3',src:'cm',ch:2,chapter:'Computer Architecture, Organization & Microprocessors',d:1,q:'RAID 5-এ ৫টি ৪ TB ড্রাইভের usable capacity?',opts:['20 TB','16 TB','12 TB','4 TB'],ans:1,exp:'RAID 5-এ এক ড্রাইভ parity: (5−1)×4 = 16 TB।'},
{id:'m2-4',src:'cm',ch:2,chapter:'Computer Architecture, Organization & Microprocessors',d:1,q:'Pipelining-এর মূল সুবিধা কী?',opts:['প্রতিটি instruction ধীর হয়','Throughput বাড়ে','মেমোরি সরিয়ে দেয়','শুধু CISC-এ কাজ করে'],ans:1,exp:'একসাথে একাধিক instruction-এর ভিন্ন stage চলে — throughput বাড়ে।'},
{id:'m2-5',src:'cm',ch:2,chapter:'Computer Architecture, Organization & Microprocessors',d:0,q:'Microprocessor-এ সাধারণত কী থাকে?',opts:['CPU + RAM + ROM + I/O','শুধু CPU','শুধু GPU','শুধু BIOS'],ans:1,exp:'Microprocessor মূলত CPU; microcontroller-এ CPU+মেমোরি+I/O একসাথে থাকে।'},
{id:'m2-6',src:'cm',ch:2,chapter:'Computer Architecture, Organization & Microprocessors',d:1,q:'Cache hit ratio 90%, t_cache=5ns, t_mem=80ns হলে AMAT?',opts:['5 ns','13 ns','80 ns','85 ns'],ans:1,exp:'AMAT = 0.9×5 + 0.1×(5+80) = 4.5 + 8.5 = 13 ns।'},
{id:'m3-1',src:'cm',ch:3,chapter:'Programming Languages, C/C++/Java & Object-Oriented',d:0,q:'OOP-এর চার স্তম্ভের মধ্যে কোনটি নেই?',opts:['Encapsulation','Compilation','Inheritance','Polymorphism'],ans:1,exp:'চার স্তম্ভ: encapsulation, abstraction, inheritance, polymorphism — compilation নয়।'},
{id:'m3-2',src:'cm',ch:3,chapter:'Programming Languages, C/C++/Java & Object-Oriented',d:0,q:'Method overloading কখন resolve হয়?',opts:['Runtime','Compile-time','শুধু JVM start-এ','লিংক টাইমে'],ans:1,exp:'Overloading = compile-time (static) polymorphism।'},
{id:'m3-3',src:'cm',ch:3,chapter:'Programming Languages, C/C++/Java & Object-Oriented',d:1,q:'Java platform-independent কেন?',opts:['সরাসরি machine code','Bytecode + JVM','শুধু Windows-এ চলে','Interpreter নেই'],ans:1,exp:'Source → bytecode; যেকোনো প্ল্যাটফর্মের JVM সেই bytecode চালায়।'},
{id:'m3-4',src:'cm',ch:3,chapter:'Programming Languages, C/C++/Java & Object-Oriented',d:1,q:'C-তে pointer arithmetic-এ p+1 মানে কী?',opts:['ঠিক 1 byte এগোয়','sizeof(*p) byte এগোয়','সবসময় 4 byte','অবৈধ'],ans:1,exp:'p+1 = পরের element; অ্যাড্রেস sizeof(type) বাড়ে।'},
{id:'m3-5',src:'cm',ch:3,chapter:'Programming Languages, C/C++/Java & Object-Oriented',d:0,q:'== এবং = এর পার্থক্য?',opts:['একই','== তুলনা, = অ্যাসাইনমেন্ট','দুটোই অ্যাসাইনমেন্ট','== শুধু স্ট্রিং'],ans:1,exp:'= মান বসায়; == সমতা যাচাই করে।'},
{id:'m15-1',src:'cm',ch:15,chapter:'Cloud Computing, Virtualization, Data Centers & Storage',d:0,q:'IaaS-এর উদাহরণ কোন ধরনের সার্ভিস?',opts:['Gmail','Virtual machines / cloud servers','Google Docs শুধু','Photoshop online'],ans:1,exp:'IaaS = infrastructure (VM, storage, network)। SaaS = ready software।'},
{id:'m15-2',src:'cm',ch:15,chapter:'Cloud Computing, Virtualization, Data Centers & Storage',d:1,q:'Container vs VM — সঠিক কোনটি?',opts:['Container-এ পূর্ণ guest OS থাকে','Container হালকা, app+library','VM সেকেন্ডেই সবসময় স্টার্ট','Container-এ isolation নেই'],ans:1,exp:'Container app+deps নিয়ে হালকা; VM-এ পূর্ণ guest OS থাকে।'},
{id:'m15-3',src:'cm',ch:15,chapter:'Cloud Computing, Virtualization, Data Centers & Storage',d:0,q:'RAID backup-এর বিকল্প নয় কেন?',opts:['দ্রুত','ডিস্ক ফেইলর থেকে বাঁচায় কিন্তু ডিলিট/র‍্যানসমওয়্যার থেকে নয়','সব ডেটা ডুপ্লিকেট করে সবসময়','ক্লাউডে কাজ করে না'],ans:1,exp:'RAID redundancy; deletion, corruption, ransomware-এর জন্য আলাদা backup দরকার।'},
{id:'m16-1',src:'cm',ch:16,chapter:'Artificial Intelligence, Machine Learning, Big Data & IoT',d:0,q:'Supervised learning-এ ডেটা কেমন?',opts:['লেবেলবিহীন','লেবেলযুক্ত','শুধু রিওয়ার্ড','শুধু ইমেজ'],ans:1,exp:'Supervised = labeled input→output; unsupervised = unlabeled patterns।'},
{id:'m16-2',src:'cm',ch:16,chapter:'Artificial Intelligence, Machine Learning, Big Data & IoT',d:1,q:'Overfitting মানে কী?',opts:['ট্রেনে ও টেস্টে দুটোই খারাপ','ট্রেনে ভালো, টেস্টে খারাপ','মডেল খুব ছোট','ডেটা নেই'],ans:1,exp:'Overfit: training মুখস্থ, নতুন ডেটায় generalize করতে পারে না।'},
{id:'m16-3',src:'cm',ch:16,chapter:'Artificial Intelligence, Machine Learning, Big Data & IoT',d:0,q:'Turing Test কী মাপে?',opts:['CPU স্পিড','মানুষের সাথে কথায় machine আলাদা করা যায় কিনা','RAM সাইজ','নেটওয়ার্ক ল্যাটেন্সি'],ans:1,exp:'Turing Test: বিচারক মানুষ/মেশিন আলাদা করতে না পারলে machine পাস।'}
];
let mcqMode=false, mcqLimit=20, mcqRevealed={}, mcqPicked={};
let mcqStar={};
try{ mcqStar=JSON.parse(localStorage.getItem('itqa_mcqstar')||'{}')||{}; }catch(e){ mcqStar={}; }
let mcqDone={};
try{ mcqDone=JSON.parse(localStorage.getItem('itqa_mcqdone')||'{}')||{}; }catch(e){ mcqDone={}; }
function saveMcqDone(){ try{ localStorage.setItem('itqa_mcqdone',JSON.stringify(mcqDone)); }catch(e){} }
function saveMcqStar(){ try{ localStorage.setItem('itqa_mcqstar',JSON.stringify(mcqStar)); }catch(e){} }
const MCQ_STAR_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.55 5.4 5.9.75-4.35 4.05 1.12 5.85L12 16.35 6.78 19.25l1.12-5.85L3.55 9.35l5.9-.75L12 3.2z"/></svg>';
function mcqIcon(ok){
  return '<span class="mcq-ico '+(ok?'ck':'xx')+'" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12"/>'+
    (ok?'<path class="mark" d="M7 12.6l3.3 3.3L17 8.9"/>':'<path class="mark" d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>')+'</svg></span>';
}
function mcqConfetti(ico){
  const cols=['#22c55e','#3b82f6','#f59e0b','#ec4899','#8b5cf6','#14b8a6'];
  for(let k=0;k<10;k++){
    const a=(Math.PI*2*k)/10+Math.random()*.4, r=26+Math.random()*16;
    const d=document.createElement('i'); d.className='cf';
    d.style.setProperty('--dx',Math.cos(a)*r+'px');
    d.style.setProperty('--dy',Math.sin(a)*r+'px');
    d.style.setProperty('--c',cols[k%cols.length]);
    ico.appendChild(d);
  }
  setTimeout(()=>{ico.querySelectorAll('.cf').forEach(n=>n.remove())},1200);
}

function syncModeSw(){
  const sw=$('modeSw'); if(!sw)return;
  sw.classList.toggle('mcq',mcqMode);
  const a=$('swBook'), b=$('swMcq');
  if(a){a.classList.toggle('on',!mcqMode);a.setAttribute('aria-selected',String(!mcqMode));}
  if(b){b.classList.toggle('on',mcqMode);b.setAttribute('aria-selected',String(mcqMode));}
}
function setMode(mode){
  mcqMode=(mode==='mcq');
  syncModeSw();
  const bookEls=['info','list','more','progressWrap','helpPanel'];
  bookEls.forEach(id=>{const e=$(id); if(e && id!=='helpPanel') e.hidden=mcqMode;});
  const pw=$('progressWrap'); if(pw) pw.hidden=mcqMode;
  const bt=$('bookToolbar'); if(bt) bt.hidden=mcqMode;
  const hp=$('helpPanel'); if(hp) hp.hidden=true;
  const mp=$('mcqPanel'); if(mp) mp.hidden=!mcqMode;
  const mb=$('mcqBtn'), bb=$('bookBtn');
  if(mb){mb.style.display=mcqMode?'none':'block';}
  if(bb){bb.style.display=mcqMode?'block':'none';}
  document.body.classList.remove('menu');
  if(mcqMode){ fillMcqCh(); renderMcq(); }
  else render();
}

function fillMcqCh(){
  const sel=$('mcqCh'); if(!sel)return;
  const cur=sel.value;
  const m=new Map(), cnt={};
  MCQ_DB.forEach(x=>{ if(typeof MPART!=='undefined'&&!inMPart(x))return; m.set(x.ch,x.chapter); cnt[x.ch]=(cnt[x.ch]||0)+1; });
  sel.innerHTML='<option value="0">'+(LANG==='en'?'All chapters':'সব অধ্যায়')+'</option>'+
    [...m].sort((a,b)=>a[0]-b[0]).map(([n,t])=>'<option value="'+n+'">'+n+'. '+esc(t)+' ('+cnt[n]+')</option>').join('');
  if([...m].some(([n])=>String(n)===String(cur))) sel.value=cur;
}

function mcqFiltered(){
  const ch=+$('mcqCh').value, df=+$('mcqDiff').value;
  const kw=mcqKw();
  const a=MCQ_DB.filter(x=>inMPart(x)&&(!ch||x.ch===ch)&&(df<0||x.d===df)&&mcqStOk(x)&&mcqKwOk(x,kw));
  return a.map((x,i)=>[x,i]).sort((p,q)=>(p[0].ch-q[0].ch)||(p[1]-q[1])).map(p=>p[0]);
}
function mcqKw(){var e=$('s');return e?String(e.value||'').trim().replace(/^#/,'').toLowerCase():''}
function mcqKwOk(x,kw){if(!kw)return true;
  var h=[x.q,(x.opts||[]).join(' '),x.exp||'',x.chapter||'',Array.isArray(x.tags)?x.tags.join(' '):''].join(' ').toLowerCase();
  return h.indexOf(kw)>=0}
function mcqChHead(x,idx,slice,items){
  const kw=mcqKw();
  if(kw){ if(idx>0)return '';
    return '<div class="mcq-chhead"><span>🔍 '+esc(String($('s').value||'').trim().replace(/^#/,''))+'</span><b>'+items.length+'</b></div>'; }
  if(idx>0&&slice[idx-1].ch===x.ch)return '';
  const n=items.filter(y=>y.ch===x.ch).length;
  return '<div class="mcq-chhead"><span>'+(LANG==='en'?'Chapter ':'অধ্যায় ')+x.ch+' · '+esc(x.chapter||'')+'</span><b>'+n+'</b></div>';
}

let mcqEdit=null;
function mcqAdminBtn(id){return '<button type="button" class="o" data-act="mcqshare" data-id="'+esc(id)+'">'+(LANG==='en'?'📤 Share':'📤 শেয়ার')+'</button>'+(admin?'<button type="button" class="o" data-act="mcqedit" data-id="'+esc(id)+'">✎ সম্পাদনা / ব্যাখ্যা</button>':'')}
function renderMcq(){
  const items=mcqFiltered();
  const box=$('mcqList'), info=$('mcqInfo'), more=$('mcqMore');
  if(!box)return;
  const slice=items.slice(0,mcqLimit);
  const LV=['সহজ','মাঝারি','কঠিন'];
  if(LANG==='en'){LV[0]='Easy';LV[1]='Medium';LV[2]='Hard';}
  refreshMcqInfo();
  box.innerHTML=slice.map((x,idx)=>mcqChHead(x,idx,slice,items)+((x,idx)=>{
    if(admin&&mcqEdit===x.id){
      const lvOpts=LV.map((l,i)=>'<option value="'+i+'"'+(x.d===i?' selected':'')+'>'+l+'</option>').join('');
      const ansOpts=['A','B','C','D'].map((l,i)=>'<option value="'+i+'"'+(x.ans===i?' selected':'')+'>সঠিক: '+l+'</option>').join('');
      return '<div class="mcq-card mcq-edit" data-mid="'+esc(x.id)+'"><div class="mcq-qn">QUESTION '+(idx+1)+' (সম্পাদনা)</div>'+
        '<textarea id="meq">'+esc(x.q)+'</textarea>'+
        ['A','B','C','D'].map((l,i)=>'<input id="meo'+i+'" value="'+esc(x.opts[i]||'')+'" placeholder="অপশন '+l+'">').join('')+
        '<div class="row"><select id="mea">'+ansOpts+'</select><select id="med">'+lvOpts+'</select></div>'+
        '<textarea id="mee" style="min-height:110px" placeholder="ব্যাখ্যা">'+esc(x.exp||'')+'</textarea>'+
        '<div class="mcq-actions"><button type="button" data-act="mcqsave" data-id="'+esc(x.id)+'">সেভ</button><button type="button" class="o" data-act="mcqcancel" data-id="'+esc(x.id)+'">বাতিল</button></div></div>';
    }
    const revealed=!!mcqRevealed[x.id];
    const letters='ABCD';
    let opts=x.opts.map((t,i)=>{
      let cls='mcq-opt';
      if(revealed){
        cls+=' disabled';
        if(i===x.ans) cls+=' correct';
      }
      if(revealed && mcqPicked[x.id]!=null && +mcqPicked[x.id]===i && i!==x.ans) cls+=' wrong';
      return '<button type="button" class="'+cls+'" data-act="mcqpick" data-id="'+esc(x.id)+'" data-i="'+i+'"><span class="lt">'+letters[i]+'</span><span class="t">'+esc(t)+'</span>'+mcqIcon(i===x.ans)+'</button>';
    }).join('');
    const expCls=revealed?'mcq-exp':'mcq-exp hidden-exp';
    const ansLetter=letters[x.ans];
    return '<div class="mcq-card" data-mid="'+esc(x.id)+'">'+
      '<button type="button" class="mcq-star'+(mcqStar[x.id]?' on':'')+'" data-act="mcqstar" data-id="'+esc(x.id)+'" aria-label="star">'+MCQ_STAR_SVG+'</button>'+
      '<div class="mcq-qn">QUESTION '+(idx+1)+'</div>'+
      '<div class="mcq-meta qmeta">'+(LANG==='en'?'Chapter ':'অধ্যায় ')+x.ch+' · '+LV[x.d]+mcqExamChips(x)+'</div>'+
      '<div class="mcq-q">'+esc(x.q)+'</div>'+
      '<div class="mcq-opts">'+opts+'</div>'+
      '<div class="'+expCls+'" id="exp-'+esc(x.id)+'"><b>'+(LANG==='en'?'Answer: ':'উত্তর: ')+ansLetter+'</b><br>'+(x.exp?esc(x.exp):'<i>'+(LANG==='en'?'No explanation added yet.':'ব্যাখ্যা এখনো যোগ করা হয়নি।')+'</i>')+'</div>'+
      '<div class="mcq-actions">'+
        (revealed
          ?'<button type="button" class="o" data-act="mcqhide" data-id="'+esc(x.id)+'">'+(LANG==='en'?'Hide answer':'উত্তর লুকাও')+'</button>'
          :'<button type="button" data-act="mcqshow" data-id="'+esc(x.id)+'">'+(LANG==='en'?'Show answer & explanation':'উত্তর ও ব্যাখ্যা দেখুন')+'</button>')+
        mcqAdminBtn(x.id)+
      '</div></div>';
  })(x,idx)).join('');
  if(more) more.hidden=items.length<=mcqLimit;
  updateMcqProgress();
}

function refreshMcqInfo(){
  const items=mcqFiltered(), info=$('mcqInfo'); if(!info)return;
  const en=LANG==='en';
  let e0=0,m0=0,h0=0,dn=0;
  items.forEach(x=>{ if(x.d===0)e0++; else if(x.d===2)h0++; else m0++; if(mcqDone[x.id])dn++; });
  const starN=Object.keys(mcqStar).filter(k=>mcqStar[k]).length;
  info.textContent=en
    ? (items.length+' MCQs · '+e0+' easy · '+m0+' mid · '+h0+' hard · '+dn+' done · '+(items.length-dn)+' left · '+starN+' starred')
    : (items.length+'টি MCQ · '+e0+' সহজ · '+m0+' মাঝারি · '+h0+' কঠিন · '+dn+'টি করা হয়েছে · '+(items.length-dn)+'টি বাকি · '+starN+'টি স্টার');
}

function updateMcqProgress(){
  const en=LANG==='en';
  const total=MPD().length;
  const done=MPD().filter(x=>mcqDone[x.id]).length;
  const pct=total?Math.round(done*100/total):0;
  const set=(i,v)=>{const e=$(i); if(e) e.textContent=v;};
  set('mpAllLabel',(en?'Overall · ':'মোট অগ্রগতি · ')+pct+'%');
  set('mpAllText',done+'/'+total+(en?' · '+(total-done)+' left':' · বাকি '+(total-done)));
  const af=$('mpAllFill'); if(af) af.style.width=pct+'%';

  const chVal=+(window.progChFill?window.progChFill('mpCh','itqa_pgch_m',MPD()):($('mpCh')?$('mpCh').value:0));
  const chRow=$('mpChFill')&&$('mpChFill').closest('.progress-row');
  const multi=$('mpMulti');
  if(chVal){
    const qs=MPD().filter(x=>x.ch===chVal);
    const d=qs.filter(x=>mcqDone[x.id]).length;
    const p=qs.length?Math.round(d*100/qs.length):0;
    const hit=qs[0];
    const nm=hit?(hit.ch+'. '+(hit.chapter||'')):((en?'Chapter ':'অধ্যায় ')+chVal);
    if(chRow) chRow.hidden=false;
    if(multi) multi.hidden=true;
    set('mpChLabel',(en?'Chapter · ':'অধ্যায় · ')+nm+' · '+p+'%');
    set('mpChText',d+'/'+qs.length+(en?' · '+(qs.length-d)+' left':' · বাকি '+(qs.length-d)));
    const cf=$('mpChFill'); if(cf) cf.style.width=p+'%';
  }else{
    if(chRow) chRow.hidden=true;
    if(multi){
      multi.hidden=false;
      const map=new Map();
      MPD().forEach(x=>{
        if(!map.has(x.ch)) map.set(x.ch,{ch:x.ch,name:x.chapter||'',total:0,done:0});
        const o=map.get(x.ch); o.total++; if(mcqDone[x.id]) o.done++;
      });
      multi.innerHTML=[...map.values()].sort((a,b)=>a.ch-b.ch).map(o=>{
        const p=o.total?Math.round(o.done*100/o.total):0;
        return '<div class="progress-row mini"><div class="progress-label"><span>'+o.ch+'. '+esc(o.name)+' · '+p+'%</span><span>'+o.done+'/'+o.total+'</span></div><div class="progress-track"><div class="progress-fill ch" style="width:'+p+'%"></div></div></div>';
      }).join('');
    }
  }
  let ok=0,bad=0,seen=0;
  MPD().forEach(x=>{const s=mcqDone[x.id]; if(s===1)ok++; else if(s===2)bad++; else if(s)seen++;});
  const acc=(ok+bad)?Math.round(ok*100/(ok+bad)):0;
  const st=$('mpStat');
  if(st) st.innerHTML=en
    ? '<span class="g">✓ Correct <b>'+ok+'</b></span><span class="r">✗ Wrong <b>'+bad+'</b></span><span>👁 Viewed <b>'+seen+'</b></span><span>Accuracy <b>'+acc+'%</b></span>'
    : '<span class="g">✓ সঠিক <b>'+ok+'</b></span><span class="r">✗ ভুল <b>'+bad+'</b></span><span>👁 দেখা <b>'+seen+'</b></span><span>সঠিক হার <b>'+acc+'%</b></span>';
}

function mcqShow(id, pick){
  if(mcqRevealed[id]) return;           // already answered
  mcqRevealed[id]=1;
  if(pick!=null) mcqPicked[id]=+pick;
  const x=MCQ_DB.find(i=>i.id===id);
  if(x){
    if(pick!=null) mcqDone[id]=(+pick===x.ans)?1:2;
    else if(!mcqDone[id]) mcqDone[id]=3;
    saveMcqDone();
  }
  const card=document.querySelector('.mcq-card[data-mid="'+id+'"]');
  if(!card||!x){renderMcq();return;}
  const picked=(pick!=null)?+pick:null;
  const hit=(picked===x.ans);
  card.querySelectorAll('.mcq-opt').forEach((btn,i)=>{
    btn.classList.add('disabled');
    if(i===x.ans){
      btn.classList.add('correct','anim');
      if(picked!=null && !hit) btn.classList.add('late');
      if(hit){ const ico=btn.querySelector('.mcq-ico'); if(ico) mcqConfetti(ico); }
    } else if(picked===i){
      btn.classList.add('wrong','anim');
    }
  });
  if(navigator.vibrate && picked!=null){ try{ navigator.vibrate(hit?[18]:[30,40,30]); }catch(e){} }
  const exp=card.querySelector('.mcq-exp');
  if(exp){ exp.classList.remove('hidden-exp'); exp.classList.add('pop'); }
  const act=card.querySelector('.mcq-actions');
  if(act) act.innerHTML='<button type="button" class="o" data-act="mcqhide" data-id="'+esc(id)+'">'+(LANG==='en'?'Hide answer':'উত্তর লুকাও')+'</button>'+mcqAdminBtn(id);
  updateMcqProgress();
  refreshMcqInfo();
}

function mcqHide(id){
  delete mcqRevealed[id];
  delete mcqPicked[id];
  renderMcq();
}

/* ===== Theme / Language / Weakness suggestions ===== */
const I18N={
 bn:{
  title:'Turing IT Job Solution', roleU:'ইউজার', roleA:'অ্যাডমিন',
  adminLogin:'অ্যাডমিন লগইন', adminLogout:'লগআউট',
  allCh:'সব অধ্যায়', allLv:'সব লেভেল', easy:'সহজ', mid:'মাঝারি', hard:'কঠিন',
  allSt:'সব স্ট্যাটাস', unread:'না পড়া', read:'পড়া হয়েছে', rev:'🔁 রিভিশন দিতে হবে',
  starAll:'স্টার দেওয়া (সব) ⭐', s3:'★★★ খুব গুরুত্বপূর্ণ', s2:'★★☆ মাঝারি গুরুত্বপূর্ণ', s1:'★☆☆ কম গুরুত্বপূর্ণ',
  search:'কিওয়ার্ড লিখে সার্চ করুন (শুধু ট্যাগ খুঁজতে #ট্যাগ লিখুন)',
  reset:'↺ সব ফিল্টার রিসেট করুন', more:'আরও দেখুন',
  showA:'উত্তর দেখান / লুকান', markRead:'পড়া হয়েছে মার্ক করুন', markedRead:'✓ পড়া হয়েছে',
  markRev:'🔁 রিভিশন মার্ক', markedRev:'🔁 রিভিশন দিতে হবে', starEmpty:'☆☆☆ স্টার',
  sugTitle:'🎯 আপনার দুর্বল টপিক',slow:'⏱ বেশি সময় (দুর্বল)',
  sugEmpty:'কিছু প্রশ্ন "পড়া হয়েছে" মার্ক করুন — তারপর এখানে দুর্বল টপিক সাজেস্ট হবে।',
  sugHint:'যে ট্যাগে আপনি কিছু পড়েছেন কিন্তু এখনো অনেক অপঠিত আছে — সেগুলো প্র্যাকটিস করুন।',
  found:n=>n+'টি পাওয়া গেছে', readN:n=>n+'টি পড়া', starN:n=>n+'টি স্টার', revN:n=>n+'টি রিভিশন',
  localOn:' · লোকাল সম্পাদনা চালু',
  passPh:'অ্যাডমিন পাসকোড', loginBtn:'লগইন', wrongPass:'ভুল পাসকোড',
  closeMenu:'মেনু বন্ধ করুন'
 },
 en:{
  title:'Turing IT Job Solution', roleU:'User', roleA:'Admin',
  adminLogin:'Admin Login', adminLogout:'Logout',
  allCh:'All chapters', allLv:'All levels', easy:'Easy', mid:'Medium', hard:'Hard',
  allSt:'All status', unread:'Unread', read:'Read', rev:'🔁 Needs revision',
  starAll:'Starred (all) ⭐', s3:'★★★ Very important', s2:'★★☆ Medium', s1:'★☆☆ Low',
  search:'Search keywords (use #tag for tags only)',
  reset:'↺ Reset all filters', more:'Load more',
  showA:'Show / hide answer', markRead:'Mark as read', markedRead:'✓ Read',
  markRev:'🔁 Mark revision', markedRev:'🔁 Needs revision', starEmpty:'☆☆☆ Star',
  sugTitle:'🎯 Your weak topics',slow:'⏱ Slow (weak)',
  sugEmpty:'Mark some questions as "Read" — weak topics will be suggested here.',
  sugHint:'Tags you started but still have many unread — practice these.',
  found:n=>n+' found', readN:n=>n+' read', starN:n=>n+' starred', revN:n=>n+' revision',
  localOn:' · local edits on',
  passPh:'Admin passcode', loginBtn:'Login', wrongPass:'Wrong passcode',
  closeMenu:'Close menu'
 }
};
let LANG=localStorage.getItem('itqa_lang')||'bn';
let THEME=localStorage.getItem('itqa_theme')||'auto';
let FONT=(localStorage.getItem('itqa_style2')?localStorage.getItem('itqa_font'):null)||'serif'; try{localStorage.setItem('itqa_style2','1')}catch(e){}
let FSIZE=localStorage.getItem('itqa_fsize')||'16';

function applyTheme(){
 const r=document.documentElement;
 const valid=['light','dark','ocean','forest','sunset','rose','lilac','mocha','amoled','mint'];
 if(valid.includes(THEME)) r.setAttribute('data-theme',THEME);
 else r.removeAttribute('data-theme');
 const ts=$('themeSel'); if(ts) ts.value=THEME||'auto';
 localStorage.setItem('itqa_theme',THEME);
}
function applyFont(){
 const r=document.documentElement;
 const fonts=['system','noto','serif','hind','mono','mukta','anek','baloo','tiro','mina'];
 r.setAttribute('data-font', fonts.includes(FONT)?FONT:'system');
 r.style.setProperty('--fs', (FSIZE||'16')+'px');
 const fs=$('fontSel'); if(fs) fs.value=FONT||'system';
 const ss=$('sizeSel'); if(ss) ss.value=String(FSIZE||'16');
 localStorage.setItem('itqa_font',FONT);
 localStorage.setItem('itqa_fsize',String(FSIZE||'16'));
}
function applyLang(){
 const t=(typeof I18N!=='undefined'&&I18N[LANG])||{easy:'সহজ',mid:'মাঝারি',hard:'কঠিন',roleA:'অ্যাডমিন',roleU:'ইউজার',adminLogout:'লগআউট',adminLogin:'অ্যাডমিন লগইন',found:n=>n+'টি',readN:n=>n+'টি পড়া',starN:n=>n+'টি স্টার',revN:n=>n+'টি রিভিশন',localOn:'',showA:'উত্তর দেখান / লুকান',markRead:'পড়া হয়েছে মার্ক করুন',markedRead:'✓ পড়া হয়েছে',markRev:'🔁 রিভিশন মার্ক',markedRev:'🔁 রিভিশন দিতে হবে',starEmpty:'☆☆☆ স্টার',allCh:'সব অধ্যায়',allLv:'সব লেভেল',allSt:'সব স্ট্যাটাস',unread:'না পড়া',read:'পড়া হয়েছে',rev:'🔁 রিভিশন দিতে হবে',starAll:'স্টার',s3:'★★★',s2:'★★☆',s1:'★☆☆',search:'সার্চ',reset:'↺ রিসেট',more:'আরও',passPh:'পাসকোড',loginBtn:'লগইন',wrongPass:'ভুল',closeMenu:'বন্ধ',sugTitle:'দুর্বল টপিক',sugEmpty:'',sugHint:''};
 document.documentElement.lang=LANG;
 const nm=document.getElementById('appName'); if(nm)nm.textContent=t.title;
 document.title=t.title;
 const ch=$('ch');
 if(ch){
  const cur=ch.value;
  const opts=['<option value="0">'+t.allCh+'</option>'];
  if(typeof chapters==='function'){
   chapters().forEach(([n,name])=>opts.push('<option value="'+n+'">'+n+'. '+esc(name)+'</option>'));
  }else{
   for(let i=1;i<ch.options.length;i++)opts.push(ch.options[i].outerHTML);
  }
  ch.innerHTML=opts.join('');
  ch.value=cur||'0';
 }
 const df=$('df'); if(df){df.options[0].textContent=t.allLv;df.options[1].textContent=t.easy;df.options[2].textContent=t.mid;df.options[3].textContent=t.hard}
 const st=$('st'); if(st){st.options[0].textContent=t.allSt;st.options[1].textContent=t.unread;st.options[2].textContent=t.read;st.options[3].textContent=t.rev;if(st.options[4]&&st.options[4].value==='slow'){st.options[4].textContent=t.slow||'⏱ বেশি সময় (দুর্বল)';st.options[5].textContent=t.starAll;st.options[6].textContent=t.s3;st.options[7].textContent=t.s2;st.options[8].textContent=t.s1}else{st.options[4].textContent=t.starAll;st.options[5].textContent=t.s3;st.options[6].textContent=t.s2;st.options[7].textContent=t.s1}}
 const s=$('s'); if(s)s.placeholder=t.search;
 const rf=$('rf'); if(rf){const _l=LANG==='en'?'Reset all filters':'সব ফিল্টার রিসেট করুন';rf.title=_l;rf.setAttribute('aria-label',_l);const _x=$('rfL');if(_x)_x.textContent=LANG==='en'?'Reset':'রিসেট'}
 const more=$('more'); if(more)more.textContent=t.more;
 const ct=$('cleartimes'); if(ct){const _l=LANG==='en'?'Clear all reading times':'সব পড়ার সময় মুছুন';ct.title=_l;ct.setAttribute('aria-label',_l);const _x=$('ctL');if(_x)_x.textContent=LANG==='en'?'Clear time':'সময় মুছুন'}
 const hb=$('helpBtn'); if(hb){const _l=LANG==='en'?'App guide / Help':'অ্যাপ গাইড / সাহায্য';hb.title=_l;hb.setAttribute('aria-label',_l);const _x=$('hbL');if(_x)_x.textContent=LANG==='en'?'Guide':'গাইড'}
 const mq=$('mcqBtn'); if(mq)mq.textContent=LANG==='en'?'📝 MCQ Practice':'📝 MCQ প্র্যাকটিস';
 const bq=$('bookBtn'); if(bq)bq.textContent=LANG==='en'?'✍️ Back to Written':'✍️ Written-এ ফিরুন';
 syncModeSw();
 if(mcqMode) renderMcq();

 const fsel=$('fontSel');
 if(fsel){
  const fl=LANG==='en'
   ?['Font · System','Font · Noto Sans','Font · Serif (reading)','Font · Hind Siliguri','Font · Mono']
   :['ফন্ট · সিস্টেম','ফন্ট · Noto Sans','ফন্ট · সেরিফ (পড়া)','ফন্ট · Hind Siliguri','ফন্ট · মোনো'];
  for(let i=0;i<fsel.options.length&&i<fl.length;i++) fsel.options[i].textContent=fl[i];
 }
 const ssel=$('sizeSel');
 if(ssel){
  const sl=LANG==='en'
   ?['Size · Small','Size · Medium','Size · Large','Size · XL']
   :['সাইজ · ছোট','সাইজ · মাঝারি','সাইজ · বড়','সাইজ · আরও বড়'];
  for(let i=0;i<ssel.options.length&&i<sl.length;i++) ssel.options[i].textContent=sl[i];
 }

 const lgp=$('lgp'); if(lgp)lgp.placeholder=t.passPh;
 const lgb=$('lgb'); if(lgb)lgb.textContent=t.loginBtn;
 const close=$('closeMenu'); if(close)close.setAttribute('aria-label',t.closeMenu);
 const sugT=$('sugTitle'); if(sugT)sugT.textContent=t.sugTitle;
 const ls=$('langSel'); if(ls) ls.value=LANG||'bn';
 const ts=$('themeSel');
 if(ts){
  const labels=LANG==='en'
   ?['Theme · Auto','Theme · Light','Theme · Dark','Theme · Ocean','Theme · Forest','Theme · Sunset']
   :['থিম · Auto','থিম · Light','থিম · Dark','থিম · Ocean','থিম · Forest','থিম · Sunset'];
  for(let i=0;i<ts.options.length&&i<labels.length;i++) ts.options[i].textContent=labels[i];
 }
 if(ls){
  ls.options[0].textContent=LANG==='en'?'Language · বাংলা':'ভাষা · বাংলা';
  ls.options[1].textContent=LANG==='en'?'Language · English':'ভাষা · English';
 }
 localStorage.setItem('itqa_lang',LANG);
 if(typeof render==='function')render();
}

function weakSuggestions(){
 const t=(typeof I18N!=='undefined'&&I18N[LANG])||{sugTitle:'দুর্বল টপিক',sugEmpty:'কিছু প্রশ্ন পড়ুন — দুর্বল টপিক এখানে আসবে।',sugHint:'বেশি সময় বা অপঠিত ট্যাগ',slow:'⏱ বেশি সময় (দুর্বল)'};
 const box=$('sugBox'), chips=$('sugChips'), empty=$('sugEmpty');
 if(!box||!chips)return;
 const avg=avgReadTime();
 const slowTags={}; // tag -> count of slow questions
 const readTags={};
 DB.forEach(x=>{
  const tSpent=+(S.time&&S.time[x.id]||0);
  const isSlow=tSpent>=MAX_READ_SEC||(avg>0&&tSpent>avg*1.6);
  if(isSlow){
   (x.tags||[]).forEach(tag=>{slowTags[tag]=(slowTags[tag]||0)+1});
  }
  if(S.read[x.id]){
   (x.tags||[]).forEach(tag=>{readTags[tag]=(readTags[tag]||0)+1});
  }
 });
 const scored=[];
 // Prefer slow tags first
 Object.keys(slowTags).forEach(tag=>{
  scored.push({tag,slow:slowTags[tag],unread:0,total:0,score:1000+slowTags[tag],kind:'slow'});
 });
 Object.keys(readTags).forEach(tag=>{
  if(slowTags[tag])return; // already added
  let unread=0,total=0;
  DB.forEach(x=>{
   if(!(x.tags||[]).includes(tag))return;
   total++;
   if(!S.read[x.id])unread++;
  });
  if(unread>0)scored.push({tag,unread,total,read:readTags[tag],score:unread,kind:'unread'});
 });
 scored.sort((a,b)=>b.score-a.score||b.total-a.total);
 const top=scored.slice(0,12);
 // Also a special chip to show all slow questions
 let html='';
 const slowCount=Object.keys(S.time||{}).filter(id=>{const t=S.time[id];return t>=MAX_READ_SEC||(avg>0&&t>avg*1.6)}).length;
 if(slowCount){
  html+='<button class="tag slowtag" data-act="filterslow" title="গড়ের চেয়ে ৬০% বেশি সময় লাগা প্রশ্ন">⏱ দুর্বল প্রশ্ন · '+slowCount+'</button>';
 }
 if(!top.length&&!slowCount){
  box.hidden=false;
  chips.innerHTML='';
  empty.hidden=false;
  empty.textContent=t.sugEmpty||'কিছু প্রশ্ন পড়ুন — দুর্বল টপিক এখানে আসবে।';
  return;
 }
 empty.hidden=true;
 box.hidden=false;
 html+=top.map(x=>{
  if(x.kind==='slow')return '<button class="tag slowtag" data-act="tag" data-id="'+esc(x.tag)+'" title="এই ট্যাগে বেশি সময় লেগেছে">⏱ #'+esc(x.tag)+' · '+x.slow+'</button>';
  return '<button class="tag" data-act="tag" data-id="'+esc(x.tag)+'" title="'+(t.sugHint||'')+'">#'+esc(x.tag)+' · '+x.unread+' left</button>';
 }).join('');
 chips.innerHTML=html;
}

// hook into existing render
const _origRender=typeof render==='function'?render:null;
// will re-bind after functions exist

const _ts=document.getElementById('themeSel');
if(_ts){ _ts.value=THEME||'auto'; _ts.addEventListener('change',()=>{ THEME=_ts.value; applyTheme(); }); }
const _ls=document.getElementById('langSel');
if(_ls){ _ls.value=LANG||'bn'; _ls.addEventListener('change',()=>{ LANG=_ls.value; applyLang();renderRem(); }); }
const _fs=document.getElementById('fontSel');
if(_fs){ _fs.value=FONT||'system'; _fs.addEventListener('change',()=>{ FONT=_fs.value; applyFont(); }); }
const _ss=document.getElementById('sizeSel');
if(_ss){ _ss.value=String(FSIZE||'16'); _ss.addEventListener('change',()=>{ FSIZE=_ss.value; applyFont(); }); }



let HELP=null;window.__HELP_ENC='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';var __helpPending=false;window.__turingSetHelpText=function(t){try{HELP=JSON.parse(t)}catch(e){}if(HELP&&__helpPending){__helpPending=false;showHelp(true)}};
function showHelp(on){
 const pan=$('helpPanel'), body=$('helpBody'), title=$('helpTitle');
 if(!pan)return;
 if(!on){pan.hidden=true;return}
 if(!HELP){__helpPending=true;if(window.__turingEnsureSecurity)window.__turingEnsureSecurity();return} const h=HELP[LANG]||HELP.bn;
 if(title)title.textContent=h.title;
 if(body)body.innerHTML=h.html;
 pan.hidden=false;
 window.scrollTo(0,0);
 document.body.classList.remove('menu');
}

window.addEventListener('beforeunload',stopAllTimers);window.addEventListener('visibilitychange',()=>{if(document.hidden)stopAllTimers()});
$('resetStudyTime')&&($('resetStudyTime').onclick=()=>{if(!confirm(LANG==='en'?'Reset all accumulated reading times?':'সব প্রশ্নের জমা পড়ার সময় রিসেট করবেন?'))return;Object.keys(openTimers).forEach(k=>delete openTimers[k]);openAnswers.clear();S.time={};S.lastRead={};saveMarks();render();renderRem();});
$('resetRemLogs')&&($('resetRemLogs').onclick=()=>{if(!confirm(LANG==='en'?'Clear today’s Reminisce logs?':'আজকের Reminisce লগ মুছে ফেলবেন?'))return;REM={date:localDayKey(),entries:[]};saveRem();renderRem();});
/* ===== Extension: Written/MCQ parts, per-part filters, Day-to-day, in-app confirm, MCQ admin ===== */
var WPART=(function(){try{return localStorage.getItem('itqa_wpart')==='cm'?'cm':'py'}catch(e){return 'py'}})();
var MPART=(function(){try{var p=localStorage.getItem('itqa_mpart');return p==='py'||p==='website'?p:'cm'}catch(e){return 'cm'}})();
function partW(x){return x&&x.src==='cm'?'cm':'py'}
function partM(x){return x&&x.src==='website'?'website':(x&&(x.src==='py'||x.prev===true)?'py':'cm')}
var WSEC=(function(){try{return localStorage.getItem('itqa_wsec')==='ex'?'ex':'ch'}catch(e){return 'ch'}})();
function secW(x){return x&&x.sec==='ex'?'ex':'ch'}
function keyW(x){return partW(x)==='cm'?'cm':(secW(x)==='ex'?'pyex':'py')}
function curKeyW(){return WPART==='cm'?'cm':(WSEC==='ex'?'pyex':'py')}
function inWPart(x){return partW(x)===WPART&&(WPART!=='py'||secW(x)===WSEC)}
function inMPart(x){return partM(x)===MPART}
function MPD(){return MCQ_DB.filter(inMPart)}
function mcqStOk(x){var e=$('mcqSt'),v=e?e.value:'all';if(v==='done')return !!mcqDone[x.id];if(v==='undone')return !mcqDone[x.id];if(v==='star')return !!mcqStar[x.id];return true}
/* per-part filters (level / status / chapter) */
var PFK={w:['ch','df','st'],m:['mcqCh','mcqDiff','mcqSt']},PFD=['0','-1','all'];
function pfAll(){try{return JSON.parse(localStorage.getItem('itqa_pf')||'{}')||{}}catch(e){return {}}}
function pfKey(k){return k==='w'?('w_'+WPART+(WPART==='py'&&WSEC==='ex'?'ex':'')):('m_'+MPART)}
function savePF(k){var a=pfAll();a[pfKey(k)]=PFK[k].map(function(i){return $(i)?$(i).value:''});try{localStorage.setItem('itqa_pf',JSON.stringify(a))}catch(e){}}
function loadPF(k){var v=pfAll()[pfKey(k)];PFK[k].forEach(function(i,n){var e=$(i);if(!e)return;var val=(v&&v[n]!=null)?v[n]:PFD[n];if(![].some.call(e.options,function(o){return o.value===val}))val=PFD[n];e.value=val})}
/* sub tabs */
function curKind(){return mcqMode?'m':'w'}
function nexamVis(){var e=$('nexam'),s=$('nsrc');if(e&&s)e.style.display=s.value==='pyex'?'':'none'}
function syncSub(){var k=curKind(),cur=k==='w'?WPART:MPART,pf=k==='w'?partW:partM,src=k==='w'?DB:MCQ_DB;
 var a=$('subPy'),b=$('subCm'),w=$('subWebsite');if(!a||!b)return;var n={py:0,cm:0,website:0},ne=0,nc=0;src.forEach(function(x){n[pf(x)]++;if(k==='w'&&pf(x)==='py'){if(secW(x)==='ex')ne++;else nc++}});
 a.textContent='Previous Year · '+n.py;b.textContent='Custom Made · '+n.cm;
 a.className=cur==='py'?'on':'o';b.className=cur==='cm'?'on':'o';
 if(w){w.hidden=k!=='m';w.textContent='Website · '+n.website;w.className=cur==='website'?'on':'o'}
 var st=$('secTabs');if(st){st.hidden=!(k==='w'&&WPART==='py');var e1=$('secEx'),e2=$('secCh');if(e1){e1.textContent='Exam Wise · '+ne;e1.className=WSEC==='ex'?'on':'o'}if(e2){e2.textContent='Chapter Wise · '+nc;e2.className=WSEC==='ch'?'on':'o'}}
 if($('nsrc'))$('nsrc').value=curKeyW();nexamVis();if($('usrc')&&$('usrc').value!==curKeyW()&&!$('udet').open)$('usrc').value=curKeyW()}
function setPart(p){var k=curKind();savePF(k);if(k==='w')WPART=p;else MPART=p;try{localStorage.setItem(k==='w'?'itqa_wpart':'itqa_mpart',p)}catch(e){}
 if(k==='m')fillMcqCh();loadPF(k);if(k==='w'){limit=100;render()}else{mcqLimit=20;renderMcq()}syncSub()}
try{window.setPart=setPart;window.setSec=setSec}catch(e){}
function setSec(s){savePF('w');WSEC=s==='ex'?'ex':'ch';try{localStorage.setItem('itqa_wsec',WSEC)}catch(e){}loadPF('w');limit=100;if(!mcqMode)render();else syncSub()}
function setWKey(it){savePF('w');var p=it.src==='cm'?'cm':'py';WPART=p;if(p==='py')WSEC=it.sec==='ex'?'ex':'ch';try{localStorage.setItem('itqa_wpart',p);localStorage.setItem('itqa_wsec',WSEC)}catch(e){}loadPF('w');limit=100;if(!mcqMode)render();else syncSub()}
function setWPart(p){savePF('w');WPART=p;try{localStorage.setItem('itqa_wpart',p)}catch(e){}loadPF('w');limit=100;if(!mcqMode)render();else syncSub()}
var _sm=setMode;setMode=function(){_sm.apply(this,arguments);syncSub()};
var _rn=render;render=function(){_rn.apply(this,arguments);syncSub();
 if(!mcqMode&&DB.length&&!DB.some(inWPart)){$('list').innerHTML='<div class="meta" style="padding:22px 8px;text-align:center">'+(LANG==='en'?'No questions added to this part yet.':'এই অংশে এখনো কোনো প্রশ্ন যোগ করা হয়নি।')+'</div>';$('more').hidden=true}};
var _rm=renderMcq;renderMcq=function(){_rm.apply(this,arguments);syncSub();
 if(!MPD().length){$('mcqList').innerHTML='<div class="meta" style="padding:22px 8px;text-align:center">'+(LANG==='en'?'No MCQs added to this part yet.':'এই অংশে এখনো কোনো MCQ যোগ করা হয়নি।')+'</div>';$('mcqMore').hidden=true}};
/* short icon labels */
function relabel(){var en=LANG==='en';
 function set(id,map){var e=$(id);if(!e)return;[].forEach.call(e.options,function(o,i){var t=map[o.value];if(t!=null)o.textContent=t})}
 set('themeSel',{auto:'Auto',light:'Light',dark:'Dark',ocean:'Ocean',forest:'Forest',sunset:'Sunset',rose:'Rose',lilac:'Lilac',mocha:'Mocha',amoled:'Amoled',mint:'Mint'});
 set('langSel',{bn:'বাংলা',en:'English'});
 set('fontSel',{system:'System',noto:'Noto',serif:'Serif',hind:'Hind',mono:'Mono',mukta:'Mukta',anek:'Anek',baloo:'Baloo',tiro:'Tiro',mina:'Mina'});
 set('sizeSel',{'15':'1','16':'2','18':'3','20':'4','22':'5'});
 set('mcqSt',en?{all:'All status',done:'Done',undone:'Pending',star:'Starred'}:{all:'সব স্ট্যাটাস',done:'সম্পন্ন',undone:'বাকি',star:'স্টার'})}
var _al=applyLang;applyLang=function(){_al.apply(this,arguments);relabel();try{renderRem()}catch(e){}};
/* ---- Reminisce -> Day to day ---- */
function dtdLoad(){try{return JSON.parse(localStorage.getItem('itqa_dtd')||'{}')||{}}catch(e){return {}}}
function archiveRem(r){try{if(!r||!r.date||!Array.isArray(r.entries))return;var ids=[];r.entries.forEach(function(e){if(e&&e.id&&ids.indexOf(e.id)<0)ids.push(e.id)});if(!ids.length)return;
  try{var fl=JSON.parse(localStorage.getItem('itqa_dtd_full')||'{}')||{},oe=fl[r.date]||[],sn={};oe.forEach(function(q){sn[q.id+'|'+q.startAt]=1});r.entries.forEach(function(q){if(q&&q.id&&!sn[q.id+'|'+q.startAt])oe.push({id:q.id,startAt:q.startAt,endAt:q.endAt,seconds:q.seconds})});fl[r.date]=oe;var fk=Object.keys(fl).sort();while(fk.length>7)delete fl[fk.shift()];localStorage.setItem('itqa_dtd_full',JSON.stringify(fl))}catch(x){}
 var o=dtdLoad(),old=o[r.date]||[];ids.forEach(function(i){if(old.indexOf(i)<0)old.push(i)});o[r.date]=old;
 var ks=Object.keys(o).sort();while(ks.length>7)delete o[ks.shift()];localStorage.setItem('itqa_dtd',JSON.stringify(o))}catch(e){}}
function codeOf(id){var p=String(id).split('-');return 'Ch'+p[0]+'Q'+p[1]}
function cmpId(a,b){var x=String(a).split('-').map(Number),y=String(b).split('-').map(Number);return (x[0]-y[0])||(x[1]-y[1])||0}
var _lastDaily='',_lastDtd='';
function renderDaily(){var box=$('remDaily');if(!box)return;var en=LANG==='en',ids=[];(REM.entries||[]).forEach(function(e){if(ids.indexOf(e.id)<0)ids.push(e.id)});Object.keys(openTimers).forEach(function(i){if(ids.indexOf(i)<0)ids.push(i)});
 var m={};ids.forEach(function(id){var q=DB.find(function(x){return x.id===id}),ch=q?q.ch:+String(id).split('-')[0];if(!m[ch])m[ch]={ch:ch,name:q?q.chapter:'',n:0};m[ch].n++});
 var rows=Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return a.ch-b.ch}).map(function(o){var tot=DB.filter(function(x){return x.ch===o.ch}).length,p=tot?Math.min(100,Math.round(o.n*100/tot)):0;
  return '<div class="progress-row mini"><div class="progress-label"><span>Ch'+o.ch+' · '+esc(o.name||'')+'</span><span>'+o.n+'/'+tot+'</span></div><div class="progress-track"><div class="progress-fill ch" style="width:'+p+'%"></div></div></div>'}).join('');
 var h='<div class="meta" style="margin:2px 0 4px"><b>'+(en?'Daily progress (by chapter)':'ডেইলি প্রগ্রেস (অধ্যায় অনুযায়ী)')+'</b></div>'+(rows||'<div class="meta">'+(en?'Nothing read yet today.':'আজ এখনো কিছু পড়া হয়নি।')+'</div>');
 if(h!==_lastDaily){_lastDaily=h;box.innerHTML=h}}
function renderDtd(){var box=$('dtdBody');if(!box)return;var en=LANG==='en',o=dtdLoad(),days=[],mx=1,tot=0;
 for(var n=1;n<=7;n++){var d=new Date();d.setDate(d.getDate()-n);var k=localDayKey(d),ids=(o[k]||[]).slice().sort(cmpId);days.push({d:d,ids:ids});mx=Math.max(mx,ids.length);tot+=ids.length}
 var h=days.map(function(x){var p=Math.round(x.ids.length*100/mx),lab=x.d.toLocaleDateString(en?'en-US':'bn-BD',{weekday:'short',day:'numeric',month:'short'});
  return '<div style="padding:8px 0;border-bottom:1px solid var(--border)"><div class="progress-label"><span><b>'+esc(lab)+'</b></span><span>'+x.ids.length+(en?' read':'টি পড়া')+'</span></div><div class="progress-track"><div class="progress-fill" style="width:'+p+'%"></div></div><div>'+(x.ids.length?x.ids.map(function(i){return '<span class="dchip">'+esc(codeOf(i))+'</span>'}).join(''):'<span class="meta">'+(en?'No reading':'পড়া হয়নি')+'</span>')+'</div></div>'}).join('');
 var t=$('dtdTitle'),pl=$('dtdPill'),sm=$('dtdSummary');if(t)t.textContent='📅 Day to day progress';if(pl)pl.textContent=en?'7 days':'৭ দিন';if(sm)sm.textContent=(en?'Last 7 days: ':'গত ৭ দিনে: ')+tot+(en?' questions read':'টি প্রশ্ন পড়া হয়েছে');
 if(h!==_lastDtd){_lastDtd=h;box.innerHTML=h}}
var _rr=renderRem;renderRem=function(){_rr.apply(this,arguments);renderDaily();renderDtd()};
/* ---- in-app confirm window (works inside the app, unlike window.confirm) ---- */
function appConfirm(msg,okText,fn){var old=document.getElementById('amod');if(old)old.remove();
 var w=document.createElement('div');w.className='amod';w.id='amod';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');
 var b=document.createElement('div');b.className='box';var p=document.createElement('p');p.textContent=msg;var bar=document.createElement('div');bar.className='bar';
 var c=document.createElement('button');c.type='button';c.className='o';c.textContent=LANG==='en'?'Cancel':'বাতিল';
 var k=document.createElement('button');k.type='button';k.textContent=okText;k.style.cssText='background:var(--bad);color:#fff;border-color:transparent';
 function close(){w.remove();document.removeEventListener('keydown',kd)}function kd(e){if(e.key==='Escape')close()}
 c.onclick=close;k.onclick=function(){close();fn()};w.onclick=function(e){if(e.target===w)close()};document.addEventListener('keydown',kd);
 bar.appendChild(c);bar.appendChild(k);b.appendChild(p);b.appendChild(bar);w.appendChild(b);document.body.appendChild(w);k.focus()}
$('resetRemLogs')&&($('resetRemLogs').onclick=function(){appConfirm(LANG==='en'?'Remove today’s Reminisce logs?':'আজকের Reminisce লগ মুছে ফেলবেন?',LANG==='en'?'Remove':'মুছুন',function(){REM={date:localDayKey(),entries:[]};saveRem();renderRem()})});
$('resetStudyTime')&&($('resetStudyTime').onclick=function(){appConfirm(LANG==='en'?'Reset all accumulated reading times?':'সব প্রশ্নের জমা পড়ার সময় রিসেট করবেন?',LANG==='en'?'Reset':'রিসেট',function(){Object.keys(openTimers).forEach(function(k){delete openTimers[k]});openAnswers.clear();S.time={};S.lastRead={};saveMarks();render();renderRem()})});
/* ---- MCQ add / update (admin) ---- */
var MCQL={};try{MCQL=JSON.parse(localStorage.getItem('itqa_mcq_local')||'{}')||{}}catch(e){MCQL={}}
function saveMcqLocal(){try{localStorage.setItem('itqa_mcq_local',JSON.stringify(MCQL));return true}catch(e){alert('সেভ করা যায়নি (ব্রাউজার স্টোরেজ বন্ধ)।')}}
function putMcq(x){var k=MCQ_DB.findIndex(function(y){return y.id===x.id});if(k>=0)MCQ_DB[k]=x;else MCQ_DB.push(x)}
function applyMcqLocal(){Object.keys(MCQL).forEach(function(k){putMcq(MCQL[k])})}
function mcqChaps(){var m=new Map();DB.forEach(function(x){m.set(x.ch,x.chapter)});MCQ_DB.forEach(function(x){if(!m.has(x.ch))m.set(x.ch,x.chapter)});return Array.from(m).sort(function(a,b){return a[0]-b[0]})}
function amChFill(){var s=$('amCh');if(!s)return;var c=s.value;s.innerHTML=mcqChaps().map(function(a){return '<option value="'+a[0]+'">'+a[0]+'. '+esc(a[1]||'')+'</option>'}).join('');if(c)s.value=c}
function amLoad(){var x=MCQ_DB.find(function(i){return i.id===$('amSel').value});$('amMsg').textContent='';$('amQ').value=x?x.q:'';['amA','amB','amC','amD'].forEach(function(id,n){$(id).value=x?(x.opts[n]||''):''});$('amAns').value=x?String(x.ans):'0';$('amLv').value=x?String(x.d):'1';$('amExp').value=x?(x.exp||''):'';if(x)$('amCh').value=String(x.ch)}
function amList(){var t=$('amType').value,prev=$('amSel').value,items=MCQ_DB.filter(function(x){return partM(x)===t});
 $('amSel').innerHTML='<option value="">➕ নতুন MCQ যোগ করুন</option>'+items.map(function(x){return '<option value="'+esc(x.id)+'">'+x.ch+'. '+esc(x.q.length>60?x.q.slice(0,60)+'…':x.q)+'</option>'}).join('');
 if(items.some(function(x){return x.id===prev}))$('amSel').value=prev;amLoad()}
function amSave(){var q=$('amQ').value.trim(),o=['amA','amB','amC','amD'].map(function(i){return $(i).value.trim()});
 if(!q||o.some(function(v){return !v})){$('amMsg').textContent='প্রশ্ন ও চারটি অপশনই লিখুন';return}
 var ch=+$('amCh').value,nm=(mcqChaps().find(function(c){return c[0]===ch})||[0,''])[1],cur=MCQ_DB.find(function(i){return i.id===$('amSel').value});
 var item={id:cur?cur.id:'mx'+Date.now().toString(36),ch:ch,chapter:nm,d:+$('amLv').value,q:q,opts:o,ans:+$('amAns').value,exp:$('amExp').value.trim(),src:cur?partM(cur):$('amType').value};
 putMcq(item);MCQL[item.id]=item;saveMcqLocal();fillMcqCh();amList();
 if(cur){$('amSel').value=item.id;amLoad()}else{$('amSel').value='';amLoad()}
 $('amMsg').textContent=cur?'আপডেট হয়েছে ✓':'যোগ হয়েছে ✓ ('+({py:'Previous Year',cm:'Custom Made',website:'Website'}[item.src]||item.src)+')';syncSub();if(mcqMode)renderMcq()}


/* ===== Share answer as image / PDF ===== */
var SH_CSS='.shcard{box-sizing:border-box;width:760px;background:#fff;color:#0f172a;font-family:system-ui,-apple-system,"Segoe UI","Nirmala UI","Kohinoor Bangla","Bangla Sangam MN",Roboto,"Noto Sans Bengali",sans-serif;border:1px solid #e2e8f0;padding-bottom:12px}'+
'.shcard .sh-h{background:#1d4ed8;color:#fff;padding:22px 28px;font-size:30px;font-weight:800;letter-spacing:.3px;line-height:1.3}'+
'.shcard .sh-b{padding:22px 28px 6px}'+
'.shcard .sh-ch{font-size:15px;font-weight:700;color:#1d4ed8;background:#eff6ff;display:inline-block;padding:5px 14px;border-radius:999px;margin:0 0 16px;line-height:1.5}'+
'.shcard .sh-l{font-size:15px;font-weight:800;letter-spacing:.06em;color:#475569;text-transform:uppercase;margin:8px 0 6px}'+
'.shcard .sh-q{font-size:22px;font-weight:700;line-height:1.55;margin:0 0 18px;overflow-wrap:anywhere}'+
'.shcard .sh-a{font-size:17px;line-height:1.8;border-left:4px solid #16a34a;padding:6px 0 6px 16px;background:#f0fdf4;overflow-wrap:anywhere}'+
'.shcard .sh-a.pl{white-space:pre-line}'+
'.shcard .sh-a table{border-collapse:collapse;max-width:100%;margin:8px 0}.shcard .sh-a th,.shcard .sh-a td{border:1px solid #cbd5e1;padding:6px 10px;text-align:left}'+
'.shcard .sh-a code,.shcard .sh-a pre{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px;background:#e2e8f0;padding:1px 6px;border-radius:5px}'+
'.shcard .sh-a pre{padding:10px 12px;white-space:pre-wrap}'+
'.shcard .sh-a img{max-width:100%}.shcard .sh-a ul,.shcard .sh-a ol{margin:6px 0;padding-left:24px}.shcard .sh-a p{margin:6px 0}'+
'.shcard .sh-o{border:1.5px solid #cbd5e1;border-radius:10px;padding:8px 14px;margin:7px 0;font-size:17px;line-height:1.5}'+
'.shcard .sh-o.ok{border-color:#16a34a;background:#f0fdf4;font-weight:700;color:#14532d}'+
'.shcard .sh-f{margin:16px 28px 0;padding-top:14px;border-top:1px dashed #cbd5e1;font-size:15px;color:#475569;line-height:1.5}';
function shTime(){var d=new Date(),M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],h=d.getHours(),ap=h>=12?'PM':'AM';h=h%12||12;
 return d.getDate()+' '+M[d.getMonth()]+' '+d.getFullYear()+', '+h+':'+String(d.getMinutes()).padStart(2,'0')+' '+ap}
function shPlain(html){var h=document.createElement('div');h.style.cssText='position:fixed;left:-10000px;top:0;width:700px';h.innerHTML=html;document.body.appendChild(h);var t=(h.innerText||h.textContent||'').replace(/\n{3,}/g,'\n\n').trim();h.remove();return t}
function shData(kind,id){var en=LANG==='en',L=en?{ch:'Chapter ',q:'Question',a:'Answer',ex:'Explanation',when:'Shared on'}:{ch:'অধ্যায় ',q:'প্রশ্ন',a:'উত্তর',ex:'ব্যাখ্যা',when:'শেয়ারের সময়'},x,body='',tm=shTime(),txt;
 if(kind==='w'){x=DB.find(function(i){return i.id===id});if(!x||!x.a)return null;
  body='<div class="sh-l">'+L.q+'</div><div class="sh-q">'+esc(x.q)+'</div><div class="sh-l">'+L.a+'</div><div class="sh-a">'+clean(x.a)+'</div>';
  txt=[L.q+': '+x.q,'',L.a+':',shPlain(clean(x.a))].join('\n')}
 else{x=MCQ_DB.find(function(i){return i.id===id});if(!x)return null;
  body='<div class="sh-l">'+L.q+'</div><div class="sh-q">'+esc(x.q)+'</div>'+x.opts.map(function(o,i){return '<div class="sh-o'+(i===x.ans?' ok':'')+'">'+'ABCD'[i]+'. '+esc(o)+(i===x.ans?' ✓':'')+'</div>'}).join('')+
   '<div class="sh-l" style="margin-top:14px">'+L.a+': '+'ABCD'[x.ans]+'</div>'+(x.exp?'<div class="sh-l">'+L.ex+'</div><div class="sh-a pl">'+esc(x.exp)+'</div>':'');
  txt=[L.q+': '+x.q,''].concat(x.opts.map(function(o,i){return 'ABCD'[i]+'. '+o+(i===x.ans?' ✓':'')}),['',L.a+': '+'ABCD'[x.ans]]).concat(x.exp?['',L.ex+': '+x.exp]:[]).join('\n')}
 var chLine=L.ch+x.ch+(x.chapter?': '+x.chapter:'');
 return {id:id,title:x.q,text:'Turing IT Job Solution\n\n'+chLine+'\n\n'+txt+'\n\n'+L.when+': '+tm,html:'<div class="shcard" xmlns="http://www.w3.org/1999/xhtml"><style>'+SH_CSS+'</style><div class="sh-h">Turing IT Job Solution</div><div class="sh-b"><div class="sh-ch">'+esc(chLine)+'</div>'+body+'</div><div class="sh-f">'+L.when+': '+tm+'</div></div>'}}
function shRender(html){return new Promise(function(res,rej){
 var host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;width:760px';host.innerHTML=html;document.body.appendChild(host);
 var card=host.querySelector('.shcard'),W=760,H=Math.ceil(card.getBoundingClientRect().height)+16;var CH=Math.ceil(card.getBoundingClientRect().height);card.style.position='relative';card.style.overflow='hidden';var wm=document.createElement('div');wm.style.cssText='position:absolute;left:0;top:0;width:760px;height:'+CH+'px;overflow:hidden;pointer-events:none';for(var wy=70;wy<CH+60;wy+=230){var ws=document.createElement('span');ws.textContent='Turing IT Job Solution';ws.style.cssText='position:absolute;left:-60px;width:880px;top:'+wy+'px;text-align:center;font-size:44px;font-weight:800;white-space:nowrap;color:rgba(29,78,216,.055);transform:rotate(-25deg);letter-spacing:1px';wm.appendChild(ws)}card.appendChild(wm);var xml=new XMLSerializer().serializeToString(card);host.remove();
 var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><foreignObject x="0" y="0" width="'+W+'" height="'+H+'">'+xml+'</foreignObject></svg>',img=new Image();
 img.onload=function(){try{var sc=Math.min(2,Math.sqrt(12e6/(W*H))),cv=document.createElement('canvas');cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);
  var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.scale(sc,sc);cx.drawImage(img,0,0,W,H);
  cv.toBlob(function(b){b?res({blob:b,url:URL.createObjectURL(b),cv:cv,W:W,H:H}):rej(new Error('blob'))},'image/png')}catch(e){rej(e)}};
 img.onerror=function(){rej(new Error('img'))};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})}
function shPdf(r){var j=atob(r.cv.toDataURL('image/jpeg',0.92).split(',')[1]),u=new Uint8Array(j.length);for(var i=0;i<j.length;i++)u[i]=j.charCodeAt(i);
 var w=r.W*0.75,h=r.H*0.75,k=Math.min(1,14400/Math.max(w,h));w*=k;h*=k;var enc=new TextEncoder(),parts=[],off=[],len=0;
 function add(x){var b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length}
 add('%PDF-1.4\n');off[1]=len;add('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
 off[2]=len;add('2 0 obj\n<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n');
 off[3]=len;add('3 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+w.toFixed(2)+' '+h.toFixed(2)+']/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>\nendobj\n');
 off[4]=len;add('4 0 obj\n<</Type/XObject/Subtype/Image/Width '+r.cv.width+'/Height '+r.cv.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+u.length+'>>\nstream\n');add(u);add('\nendstream\nendobj\n');
 var c='q '+w.toFixed(2)+' 0 0 '+h.toFixed(2)+' 0 0 cm /Im0 Do Q';off[5]=len;add('5 0 obj\n<</Length '+c.length+'>>\nstream\n'+c+'\nendstream\nendobj\n');
 var xr=len,x='xref\n0 6\n0000000000 65535 f \n';for(var n=1;n<=5;n++)x+=String(off[n]).padStart(10,'0')+' 00000 n \n';
 add(x+'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF');return new Blob(parts,{type:'application/pdf'})}
function shFile(blob,name,type){return new File([blob],name,{type:type})}
function shNative(){return !!(window.AndroidShare&&typeof window.AndroidShare.shareFile==='function')}
function shCan(type,ext){if(shNative())return true;try{return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([new Blob(['x'])],'a.'+ext,{type:type})]}))}catch(e){return false}}
function shWV(){var u=navigator.userAgent;return /\bwv\b/.test(u)||(/Android/.test(u)&&/Version\/\d/.test(u)&&/Chrome\//.test(u))}
function shCopy(text){return new Promise(function(res,rej){function fb(){try{var t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.cssText='position:fixed;left:-10000px;top:0;opacity:0';document.body.appendChild(t);t.focus();t.select();t.setSelectionRange(0,text.length);var ok=document.execCommand('copy');t.remove();ok?res():rej()}catch(e){rej(e)}}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(res,fb)}else fb()})}
function shView(url){var en=LANG==='en',v=document.createElement('div');v.className='shview';
 v.innerHTML='<div class="vh"><span>'+(en?'Press and hold the image to save or share it.':'ছবিটি চেপে ধরে সেভ বা শেয়ার করুন।')+'</span><button type="button" class="o">✕</button></div><div class="vb"><img alt=""></div>';
 v.querySelector('img').src=url;v.querySelector('button').onclick=function(){v.remove()};document.body.appendChild(v)}
function shDeliver(blob,name,type,title,note){var f=shFile(blob,name,type),en=LANG==='en',wv=shWV();
 function dl(){try{var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;if(wv){a.target='_blank';a.rel='noopener'}document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},8000)}catch(e){}
  note(wv?(en?'A save was attempted. If nothing was saved in this app, use “View image” below and press-and-hold the picture.':'সেভ করার চেষ্টা করা হয়েছে। এই অ্যাপে সেভ না হলে নিচের “ছবি দেখুন” চেপে ছবিটি চেপে ধরে সেভ করুন।'):(en?'Download started ✓':'ডাউনলোড শুরু হয়েছে ✓'))}
 if(shNative()){var fr=new FileReader();fr.onload=function(){try{window.AndroidShare.shareFile(String(fr.result).split(',')[1],name,type,'Turing IT Job Solution')}catch(e){dl()}};fr.onerror=dl;fr.readAsDataURL(blob);return}
 if(shCan(type,name.split('.').pop())){navigator.share({files:[f],title:'Turing IT Job Solution',text:title}).catch(function(e){if(!e||e.name!=='AbortError')dl()});return}
 dl()}
function shareOpen(kind,id){var d=shData(kind,id);if(!d)return;var old=document.getElementById('shmod');if(old)old.remove();
 var en=LANG==='en',w=document.createElement('div');w.className='shmod';w.id='shmod';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');
 var imgOk=shCan('image/png','png'),pdfOk=shCan('application/pdf','pdf');
 w.innerHTML='<div class="box"><div class="hd"><span>'+(en?'Share answer':'উত্তর শেয়ার করুন')+'</span><button type="button" class="o" id="shx" aria-label="close">✕</button></div>'+
  '<div class="pv" id="shpv"><div class="pvm">'+(en?'Preparing the image…':'ছবি তৈরি হচ্ছে…')+'</div></div>'+
  '<div class="bar sh3"><button type="button" id="shimg" disabled>'+(imgOk?(en?'📤 Share image':'📤 ছবি শেয়ার'):(en?'⬇ Save image':'⬇ ছবি সেভ'))+'</button>'+
  '<button type="button" id="shpdf" disabled>'+(pdfOk?(en?'📤 Share PDF':'📤 PDF শেয়ার'):(en?'⬇ Save PDF':'⬇ PDF সেভ'))+'</button>'+
  '<button type="button" class="o" id="shvw" disabled>'+(en?'🖼 View image':'🖼 ছবি দেখুন')+'</button></div>'+
  '<div class="st" id="shst"></div></div>';
 var cur=null;function note(t){var e=$('shst');if(e)e.textContent=t}
 function close(){if(cur)URL.revokeObjectURL(cur.url);w.remove();document.removeEventListener('keydown',kd)}function kd(e){if(e.key==='Escape'&&!document.querySelector('.shview'))close()}
 w.onclick=function(e){if(e.target===w)close()};document.addEventListener('keydown',kd);document.body.appendChild(w);$('shx').onclick=close;
 if(!imgOk&&shWV())note(en?'If saving does not work in this app: tap “View image” and press-and-hold the picture.':'এই অ্যাপে সেভ না হলে: “ছবি দেখুন” চেপে ছবিটি চেপে ধরে সেভ করুন।');
 var nm='turing-it-'+String(id).replace(/[^\w-]+/g,'_');
 shRender(d.html).then(function(r){cur=r;var pv=$('shpv');if(!pv)return;pv.innerHTML='';var im=new Image();im.alt='';im.src=r.url;pv.appendChild(im);
  $('shimg').disabled=false;$('shpdf').disabled=false;$('shvw').disabled=false;
  $('shvw').onclick=function(){shView(r.url)};
  $('shimg').onclick=function(){shDeliver(r.blob,nm+'.png','image/png',d.title,note)};
  $('shpdf').onclick=function(){shDeliver(shPdf(r),nm+'.pdf','application/pdf',d.title,note)}
 }).catch(function(){var pv=$('shpv');if(pv)pv.innerHTML='<div class="pvm">'+(en?'Could not create the image on this browser.':'এই ব্রাউজারে ছবি তৈরি করা যায়নি।')+'</div>'})}
/* ===== Progress report (PDF / image) — Written questions only ===== */
var RP_W=794,RP_H=1123,RP_HEAD=100,RP_FOOT=36,RP_AVAIL=1123-100-36-24-8;
var rpState={days:1};
var RP_CSS='.rppage{box-sizing:border-box;width:794px;height:1123px;position:relative;overflow:hidden;background:#fff;color:#0f172a;font-family:system-ui,-apple-system,"Segoe UI","Nirmala UI","Kohinoor Bangla","Bangla Sangam MN",Roboto,"Noto Sans Bengali",sans-serif;line-height:1.45}'+
'.rppage *{box-sizing:border-box}'+
'.rp-h{position:absolute;left:0;top:0;width:794px;height:100px;background:#1d4ed8;color:#fff;padding:10px 28px}'+
'.rp-h .t{font-size:28px;font-weight:800;line-height:1.3;letter-spacing:.3px}'+
'.rp-h .s{font-size:12.5px;line-height:1.45;margin-top:3px;color:#dbeafe}'+
'.rp-c{position:absolute;left:0;top:100px;width:794px;height:987px;padding:12px 28px;overflow:hidden}'+
'.rp-f{position:absolute;left:0;bottom:0;width:794px;height:36px;border-top:1px solid #cbd5e1;padding:9px 28px;font-size:12px;color:#475569;display:flex;justify-content:space-between;background:#fff}'+
'.rp-wm{position:absolute;left:0;top:0;width:794px;height:1123px;overflow:hidden}'+
'.rp-wm span{position:absolute;left:-80px;width:954px;text-align:center;font-size:58px;font-weight:800;white-space:nowrap;color:rgba(29,78,216,.10);transform:rotate(-30deg);letter-spacing:1px}'+
'.rp-m{display:flow-root}'+
'.rp-sum{padding:2px 0 4px}.rp-sum .hd{font-size:16px;font-weight:800;color:#1e3a8a;margin-bottom:8px}'+
'.rp-g{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px}.rp-b{border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:7px 12px}'+
'.rp-b .k{font-size:12px;color:#475569}.rp-b .v{font-size:20px;font-weight:800;color:#1d4ed8;line-height:1.3}'+
'.rp-lg{font-size:12px;color:#475569;line-height:1.6;padding:2px 0 4px}'+
'.rp-chw{padding-top:10px}.rp-ch{display:flex;justify-content:space-between;background:#1e3a8a;color:#fff;border-radius:8px;padding:7px 12px;font-size:14.5px;font-weight:800;line-height:1.4}.rp-ch .s{font-size:12px;font-weight:600;padding-left:12px;white-space:nowrap}'+
'.rp-qw{padding-top:8px}'+
'.rp-qh{border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px 8px 0 0;padding:8px 12px 6px}'+
'.rp-q1{display:flex;justify-content:space-between;font-size:12.5px}.rp-code{font-weight:800;color:#1d4ed8;background:#dbeafe;border-radius:999px;padding:1px 10px}.rp-lv{color:#64748b;margin-left:8px}.rp-tt{color:#334155;font-weight:700}'+
'.rp-qt{font-size:15px;font-weight:700;line-height:1.55;margin:5px 0 2px;overflow-wrap:anywhere}'+
'.rp-chip{display:inline-block;font-size:11.5px;font-weight:700;padding:1px 9px;border-radius:999px;margin:4px 6px 0 0;border:1px solid #cbd5e1;color:#64748b;background:#fff}'+
'.rp-chip.s{border-color:#f59e0b;background:#fffbeb;color:#b45309}.rp-chip.r{border-color:#8b5cf6;background:#f5f3ff;color:#6d28d9}.rp-chip.w{border-color:#ef4444;background:#fef2f2;color:#b91c1c}.rp-chip.d{border-color:#16a34a;background:#f0fdf4;color:#15803d}'+
'.rp-th,.rp-r{display:flex;border-left:1px solid #cbd5e1;border-right:1px solid #cbd5e1;padding:3px 12px;font-size:12.5px}'+
'.rp-th{background:#e2e8f0;font-weight:800;font-size:11.5px;color:#334155}.rp-r{border-bottom:1px solid #eef2f7}.rp-r.last{border-bottom:1px solid #cbd5e1;border-radius:0 0 8px 8px}'+
'.rp-r .c1,.rp-th .c1{width:40%}.rp-r .c2,.rp-th .c2,.rp-r .c3,.rp-th .c3,.rp-r .c4,.rp-th .c4{width:20%}.rp-r .c4{font-weight:700}.rp-r .nd{color:#64748b}'+
'.rp-qc{margin-top:8px;border:1px solid #cbd5e1;border-bottom:none;background:#f8fafc;border-radius:8px 8px 0 0;padding:4px 12px;font-size:12px;font-weight:700;color:#1d4ed8}'+
'.rp-note{padding:14px 0 0;font-size:12px;color:#475569;line-height:1.6}';

function rpT(){var en=LANG==='en';return en?{
 title:'Progress Report',writ:'Written questions',per:'Period',gen:'Generated',
 dayN:function(n){return n+(n===1?' day':' days')},dayOpt:function(n){return n===1?'1 day (today)':n+' days (today + previous '+(n-1)+')'},
 q:'Questions read',se:'Sessions',tm:'Total time',star:'Star',rev:'Revision',weak:'Weak',read:'Read',stars:'Starred',revs:'For revision',weaks:'Weak topics',yes:'Yes',no:'No',
 date:'Date',st:'Start',ed:'End',dur:'Time',ch:'Chapter',cont:'cont.',page:'Page',nod:'— (no detailed time recorded)',live:'in progress',total:'Total',nq:'questions',ns:'sessions',
 legend:'Star = stars given by the user (1–3) · Revision = selected for revision · Weak = took much longer than the average reading time.',
 note:'Star, Revision and Weak show the status at the time this report was created. Only Written questions are included.',
 modal:'Progress report',pick:'Report period',btnGen:'Create report',prog:'Creating page',none:'No Written question was read in this period.',
 info:function(q,s,t){return q+' questions · '+s+' sessions · '+t},pages:function(n){return n+(n===1?' page':' pages')},
 pdfS:'📤 Share PDF',pdfD:'⬇ Save PDF',imgS:'📤 Share image',imgD:'⬇ Save image',imgSm:'📤 Share images',imgDm:'⬇ Save images',view:'🖼 View images',
 btn:'📄 Download progress report (PDF / image)',err:'Could not create the report on this browser.',dlOk:'Download started ✓',
 wvHint:'If nothing was saved in this app, tap “View images” and press-and-hold a picture.'
}:{
 title:'প্রগ্রেস রিপোর্ট',writ:'লিখিত (Written) প্রশ্ন',per:'সময়কাল',gen:'তৈরির সময়',
 dayN:function(n){return n+' দিন'},dayOpt:function(n){return n===1?'১ দিন (আজ)':n+' দিন (আজ + আগের '+(n-1)+' দিন)'},
 q:'পড়া প্রশ্ন',se:'সেশন',tm:'মোট সময়',star:'স্টার',rev:'রিভিশন',weak:'দুর্বল',read:'পড়া',stars:'স্টার দেওয়া',revs:'রিভিশনের জন্য',weaks:'দুর্বল বিষয়',yes:'হ্যাঁ',no:'না',
 date:'তারিখ',st:'শুরু',ed:'শেষ',dur:'সময়',ch:'অধ্যায়',cont:'চলমান',page:'পেইজ',nod:'— (বিস্তারিত সময়ের তথ্য নেই)',live:'চলছে',total:'মোট',nq:'প্রশ্ন',ns:'সেশন',
 legend:'স্টার = ইউজারের দেওয়া স্টার (১–৩) · রিভিশন = রিভিশনের জন্য সিলেক্টেড · দুর্বল = গড় পড়ার সময়ের চেয়ে অনেক বেশি সময় লেগেছে।',
 note:'স্টার, রিভিশন ও দুর্বল চিহ্ন রিপোর্ট তৈরির সময়ের বর্তমান অবস্থা দেখায়। শুধু Written প্রশ্ন রিপোর্টে ধরা হয়েছে।',
 modal:'প্রগ্রেস রিপোর্ট',pick:'কত দিনের রিপোর্ট?',btnGen:'রিপোর্ট তৈরি করুন',prog:'পেইজ তৈরি হচ্ছে',none:'এই সময়ে কোনো Written প্রশ্ন পড়া হয়নি।',
 info:function(q,s,t){return q+'টি প্রশ্ন · '+s+'টি সেশন · '+t},pages:function(n){return n+' পেইজ'},
 pdfS:'📤 PDF শেয়ার',pdfD:'⬇ PDF সেভ',imgS:'📤 ছবি শেয়ার',imgD:'⬇ ছবি সেভ',imgSm:'📤 ছবিগুলো শেয়ার',imgDm:'⬇ ছবিগুলো সেভ',view:'🖼 ছবি বড় করে দেখুন',
 btn:'📄 প্রগ্রেস রিপোর্ট ডাউনলোড (PDF / ছবি)',err:'এই ব্রাউজারে রিপোর্ট তৈরি করা যায়নি।',dlOk:'ডাউনলোড শুরু হয়েছে ✓',
 wvHint:'এই অ্যাপে সেভ না হলে “ছবি বড় করে দেখুন” চেপে ছবি চেপে ধরে সেভ করুন।'}}
function rpLoc(){return LANG==='en'?'en-US':'bn-BD'}
function rpDur(sec){sec=Math.round(+sec||0);if(LANG!=='en')return fmtTime(sec);if(sec<60)return sec+'s';var m=Math.floor(sec/60),s=sec%60;return m+'m'+(s?' '+s+'s':'')}
function rpDate(k){return new Date(k+'T00:00:00').toLocaleDateString(rpLoc(),{weekday:'short',day:'numeric',month:'short'})}
function rpDateY(k){return new Date(k+'T00:00:00').toLocaleDateString(rpLoc(),{day:'numeric',month:'short',year:'numeric'})}

function rpData(days){
 var today=localDayKey(),keys=[],i,d,now=Date.now(),full={},dtd=dtdLoad(),map={},anyNo=false;
 for(i=0;i<days;i++){d=new Date();d.setDate(d.getDate()-i);keys.push(localDayKey(d))}
 try{full=JSON.parse(localStorage.getItem('itqa_dtd_full')||'{}')||{}}catch(e){}
 function add(id,s){var q=DB.find(function(x){return x.id===id});if(!q)return;(map[id]=map[id]||{q:q,ss:[]}).ss.push(s)}
 keys.forEach(function(k){var es=[],cov={};
  if(k===today){(REM.entries||[]).forEach(function(e){es.push({id:e.id,startAt:e.startAt,endAt:e.endAt,seconds:+e.seconds||0})});
   Object.keys(openTimers).forEach(function(id){es.push({id:id,startAt:openTimers[id],endAt:now,seconds:Math.max(0,(now-openTimers[id])/1000),active:true})})}
  else es=(full[k]||[]).slice();
  es.forEach(function(e){cov[e.id]=1;add(e.id,{date:k,startAt:+e.startAt||0,endAt:+e.endAt||0,seconds:+e.seconds||0,active:!!e.active})});
  if(k!==today)(dtd[k]||[]).forEach(function(id){if(!cov[id]){anyNo=true;add(id,{date:k,nodetail:true,seconds:0,startAt:new Date(k+'T00:00:00').getTime()})}})});
 var avg=avgReadTime(),chm={},stat={q:0,s:0,t:0,star:0,rev:0,weak:0};
 Object.keys(map).sort(cmpId).forEach(function(id){var r=map[id],q=r.q;
  r.ss.sort(function(a,b){return (a.startAt||0)-(b.startAt||0)});
  r.tot=r.ss.reduce(function(a,s){return a+s.seconds},0);r.n=r.ss.filter(function(s){return !s.nodetail}).length||r.ss.length;
  r.star=Math.min(3,+S.star[id]||0);r.rev=!!isRev(id,avg);r.weak=!!isAutoRev(id,avg);r.read=!!S.read[id];
  stat.q++;stat.s+=r.ss.length;stat.t+=r.tot;if(r.star)stat.star++;if(r.rev)stat.rev++;if(r.weak)stat.weak++;
  var c=chm[q.ch]=chm[q.ch]||{ch:q.ch,name:q.chapter||'',qs:[],tot:0};c.qs.push(r);c.tot+=r.tot});
 var chs=Object.keys(chm).map(function(k){return chm[k]}).sort(function(a,b){return a.ch-b.ch});
 return{days:days,keys:keys,chs:chs,stat:stat,anyNo:anyNo}}

function rpUnits(D){var T=rpT(),u=[],st=D.stat;
 function chip(on,cls,txt){return '<span class="rp-chip'+(on?' '+cls:'')+'">'+esc(txt)+'</span>'}
 var range=rpDateY(D.keys[D.keys.length-1])+(D.days>1?' – '+rpDateY(D.keys[0]):'');
 var sum='<div class="rp-sum"><div class="hd">'+esc(T.writ+' · '+range+' ('+T.dayN(D.days)+')')+'</div><div class="rp-g">'+
  [[T.q,st.q],[T.se,st.s],[T.tm,rpDur(st.t)],[T.stars,st.star],[T.revs,st.rev],[T.weaks,st.weak]].map(function(b){return '<div class="rp-b"><div class="k">'+esc(b[0])+'</div><div class="v">'+esc(b[1])+'</div></div>'}).join('')+
  '</div><div class="rp-lg">'+esc(T.legend)+'</div></div>';
 u.push({html:sum});
 D.chs.forEach(function(c){
  function hdr(cont){return '<div class="rp-chw"><div class="rp-ch"><span>'+esc(T.ch+' '+c.ch+(c.name?': '+c.name:'')+(cont?' ('+T.cont+')':''))+'</span><span class="s">'+esc(c.qs.length+' '+T.nq+' · '+rpDur(c.tot))+'</span></div></div>'}
  var chCont={html:hdr(true)};
  u.push({html:hdr(false),glue:true});
  c.qs.forEach(function(r){var q=r.q,code=codeOf(q.id),qCont={html:'<div class="rp-qc">'+esc(code+' ('+T.cont+')')+'</div>'};
   function row(s,last){var cls='rp-r'+(last?' last':'');
    if(s.nodetail)return '<div class="'+cls+'"><span class="c1">'+esc(rpDate(s.date))+'</span><span class="nd" style="width:60%">'+esc(T.nod)+'</span></div>';
    return '<div class="'+cls+'"><span class="c1">'+esc(rpDate(s.date))+'</span><span class="c2">'+esc(localClock(s.startAt))+'</span><span class="c3">'+esc(s.active?T.live:localClock(s.endAt))+'</span><span class="c4">'+esc(rpDur(s.seconds))+'</span></div>'}
   var n=r.ss.length,head='<div class="rp-qw"><div class="rp-qh"><div class="rp-q1"><span><span class="rp-code">'+esc(code)+'</span><span class="rp-lv">'+esc(LV()[q.d]||'')+'</span></span><span class="rp-tt">'+esc(T.total+': '+rpDur(r.tot)+' · '+r.n+' '+T.ns)+'</span></div>'+
    '<div class="rp-qt">'+esc(q.q)+'</div><div>'+chip(r.star>0,'s',T.star+': '+(r.star?'★'.repeat(r.star)+'☆'.repeat(3-r.star):T.no))+chip(r.rev,'r',T.rev+': '+(r.rev?T.yes:T.no))+chip(r.weak,'w',T.weak+': '+(r.weak?T.yes:T.no))+chip(r.read,'d',T.read+': '+(r.read?T.yes:T.no))+'</div></div>'+
    '<div class="rp-th"><span class="c1">'+esc(T.date)+'</span><span class="c2">'+esc(T.st)+'</span><span class="c3">'+esc(T.ed)+'</span><span class="c4">'+esc(T.dur)+'</span></div>'+row(r.ss[0],n===1)+'</div>';
   u.push({html:head,cont:[chCont]});
   for(var i=1;i<n;i++)u.push({html:row(r.ss[i],i===n-1),cont:[chCont,qCont]})})});
 u.push({html:'<div class="rp-note">'+esc(T.note)+'</div>'});
 return u}

function rpPaginate(units){var T=rpT(),host=document.createElement('div');host.className='rppage';
 host.style.cssText='position:fixed;left:-10000px;top:0;width:738px;height:auto;overflow:visible';
 var all=[];units.forEach(function(x){all.push(x);(x.cont||[]).forEach(function(c){if(all.indexOf(c)<0)all.push(c)})});
 host.innerHTML='<style>'+RP_CSS+'</style>'+all.map(function(x){return '<div class="rp-m">'+x.html+'</div>'}).join('');document.body.appendChild(host);
 var els=host.querySelectorAll('.rp-m');all.forEach(function(x,i){x.h=Math.ceil(els[i].getBoundingClientRect().height)});host.remove();
 var pages=[[]],used=0;
 units.forEach(function(x,i){var need=x.h+(x.glue&&units[i+1]?units[i+1].h:0),cur=pages[pages.length-1];
  if(used+need>RP_AVAIL&&used>0){cur=[];pages.push(cur);used=0;(x.cont||[]).forEach(function(c){cur.push(c);used+=c.h})}
  cur.push(x);used+=x.h});
 return pages}

function rpPageHtml(items,idx,total,D){var T=rpT(),sub=T.title+' · '+T.writ+' · '+T.per+': '+rpDateY(D.keys[D.keys.length-1])+(D.days>1?' – '+rpDateY(D.keys[0]):'')+' ('+T.dayN(D.days)+') · '+T.gen+': '+shTime();
 return '<div class="rppage" xmlns="http://www.w3.org/1999/xhtml"><style>'+RP_CSS+'</style><div class="rp-h"><div class="t">Turing IT Job Solution</div><div class="s">'+esc(sub)+'</div></div>'+
  '<div class="rp-c">'+items.map(function(x){return x.html}).join('')+'</div>'+
  '<div class="rp-wm"><span style="top:120px">Turing IT Job Solution</span><span style="top:480px">Turing IT Job Solution</span><span style="top:840px">Turing IT Job Solution</span></div>'+
  '<div class="rp-f"><span>Turing IT Job Solution · '+esc(T.title)+'</span><span>'+esc(T.page+' '+(idx+1)+' / '+total)+'</span></div></div>'}

function rpRenderPage(html){return new Promise(function(res,rej){
 var host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0';host.innerHTML=html;document.body.appendChild(host);
 var xml=new XMLSerializer().serializeToString(host.firstChild);host.remove();
 var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+RP_W+'" height="'+RP_H+'"><foreignObject x="0" y="0" width="'+RP_W+'" height="'+RP_H+'">'+xml+'</foreignObject></svg>',img=new Image();
 img.onload=function(){try{var sc=2,cv=document.createElement('canvas');cv.width=RP_W*sc;cv.height=RP_H*sc;var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.scale(sc,sc);cx.drawImage(img,0,0,RP_W,RP_H);
  var j=atob(cv.toDataURL('image/jpeg',0.9).split(',')[1]),u=new Uint8Array(j.length);for(var i=0;i<j.length;i++)u[i]=j.charCodeAt(i);
  cv.toBlob(function(b){b?res({png:b,jpg:u,w:cv.width,h:cv.height}):rej(new Error('blob'))},'image/png')}catch(e){rej(e)}};
 img.onerror=function(){rej(new Error('img'))};img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})}

function rpPdf(pg){var enc=new TextEncoder(),parts=[],off=[],len=0,n=pg.length,PW=595.28,PH=841.89,kids=[],i;
 function add(x){var b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length}
 for(i=0;i<n;i++)kids.push((3+i*3)+' 0 R');
 add('%PDF-1.4\n');off[1]=len;add('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
 off[2]=len;add('2 0 obj\n<</Type/Pages/Kids['+kids.join(' ')+']/Count '+n+'>>\nendobj\n');
 pg.forEach(function(p,i){var pi=3+i*3,ci=pi+1,ii=pi+2,c='q '+PW+' 0 0 '+PH+' 0 0 cm /Im0 Do Q';
  off[pi]=len;add(pi+' 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+PW+' '+PH+']/Resources<</XObject<</Im0 '+ii+' 0 R>>>>/Contents '+ci+' 0 R>>\nendobj\n');
  off[ci]=len;add(ci+' 0 obj\n<</Length '+c.length+'>>\nstream\n'+c+'\nendstream\nendobj\n');
  off[ii]=len;add(ii+' 0 obj\n<</Type/XObject/Subtype/Image/Width '+p.w+'/Height '+p.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.jpg.length+'>>\nstream\n');add(p.jpg);add('\nendstream\nendobj\n')});
 var total=3+n*3,xr=len,x='xref\n0 '+total+'\n0000000000 65535 f \n';for(var k=1;k<total;k++)x+=String(off[k]).padStart(10,'0')+' 00000 n \n';
 add(x+'trailer\n<</Size '+total+'/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF');return new Blob(parts,{type:'application/pdf'})}

function rpBytes(blob){return new Promise(function(res,rej){var fr=new FileReader();fr.onload=function(){res(new Uint8Array(fr.result))};fr.onerror=rej;fr.readAsArrayBuffer(blob)})}
function rpZip(files){var T=[],c,n,k,enc=new TextEncoder(),loc=[],cen=[],off=0;
 for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0}
 files.forEach(function(f){var nm=enc.encode(f.name),d=f.data,crc=0xFFFFFFFF,i;for(i=0;i<d.length;i++)crc=T[(crc^d[i])&255]^(crc>>>8);crc=(crc^0xFFFFFFFF)>>>0;
  var h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);
  var z=new DataView(new ArrayBuffer(46));z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(8,0x0800,true);z.setUint16(14,0x21,true);z.setUint32(16,crc,true);z.setUint32(20,d.length,true);z.setUint32(24,d.length,true);z.setUint16(28,nm.length,true);z.setUint32(42,off,true);
  loc.push(new Uint8Array(h.buffer),nm,d);cen.push(new Uint8Array(z.buffer),nm);off+=30+nm.length+d.length});
 var cs=0;cen.forEach(function(b){cs+=b.length});var e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob(loc.concat(cen,[new Uint8Array(e.buffer)]),{type:'application/zip'})}
function rpSave(blob,name){var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},8000)}
function rpDeliverImgs(pages,base,note){var T=rpT(),n=pages.length;
 if(n===1)return shDeliver(pages[0].png,base+'.png','image/png','Turing IT Job Solution',note);
 var files=pages.map(function(p,i){return new File([p.png],base+'-p'+(i+1)+'.png',{type:'image/png'})});
 function dlAll(){var i=0;(function nx(){if(i>=n){note(T.dlOk+(shWV()?' '+T.wvHint:''));return}rpSave(pages[i].png,base+'-p'+(i+1)+'.png');i++;setTimeout(nx,600)})()}
 if(shNative()){Promise.all(pages.map(function(p){return rpBytes(p.png)})).then(function(bs){shDeliver(rpZip(bs.map(function(b,i){return{name:base+'-p'+(i+1)+'.png',data:b}})),base+'.zip','application/zip','Turing IT Job Solution',note)},dlAll);return}
 try{if(navigator.share&&navigator.canShare&&navigator.canShare({files:files})){navigator.share({files:files,title:'Turing IT Job Solution'}).catch(function(e){if(!e||e.name!=='AbortError')dlAll()});return}}catch(e){}
 dlAll()}
function rpView(urls){var T=rpT(),v=document.createElement('div');v.className='shview';
 v.innerHTML='<div class="vh"><span>'+esc(LANG==='en'?'Press and hold an image to save or share it.':'ছবি চেপে ধরে সেভ বা শেয়ার করুন।')+'</span><button type="button" class="o">✕</button></div><div class="vb"></div>';
 var vb=v.querySelector('.vb');urls.forEach(function(u){var im=new Image();im.alt='';im.src=u;im.style.cssText='width:100%;display:block;border-bottom:6px solid #cbd5e1';vb.appendChild(im)});
 v.querySelector('button').onclick=function(){v.remove()};document.body.appendChild(v)}

function rpOpen(){var old=$('rpmod');if(old)old.remove();var T=rpT(),w=document.createElement('div'),urls=[],pages=null,busy=false,n,opts='';
 for(n=1;n<=7;n++)opts+='<option value="'+n+'"'+(n===rpState.days?' selected':'')+'>'+esc(T.dayOpt(n))+'</option>';
 w.className='shmod';w.id='rpmod';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');
 var pdfOk=shCan('application/pdf','pdf'),imgOk=shCan('image/png','png');
 w.innerHTML='<div class="box"><div class="hd"><span>'+esc(T.modal)+'</span><button type="button" class="o" id="rpx" aria-label="close">✕</button></div>'+
  '<label for="rpdays" class="meta" style="margin:0 0 4px">'+esc(T.pick)+'</label><select id="rpdays">'+opts+'</select><div class="meta" id="rpinfo" style="margin:6px 0"></div>'+
  '<div class="pv" id="rppv" hidden></div>'+
  '<div class="bar"><button type="button" id="rpgen">'+esc(T.btnGen)+'</button></div>'+
  '<div id="rpact" hidden><div class="bar"><button type="button" id="rppdf">'+esc(pdfOk?T.pdfS:T.pdfD)+'</button><button type="button" id="rpimg"></button></div><div class="bar"><button type="button" class="o" id="rpvw">'+esc(T.view)+'</button></div></div>'+
  '<div class="st" id="rpst"></div></div>';
 document.body.appendChild(w);
 function note(t){var e=$('rpst');if(e)e.textContent=t}
 function reset(){urls.forEach(function(u){URL.revokeObjectURL(u)});urls=[];pages=null;$('rppv').hidden=true;$('rppv').innerHTML='';$('rpact').hidden=true;note('')}
 function close(){reset();w.remove();document.removeEventListener('keydown',kd)}
 function kd(e){if(e.key==='Escape'&&!document.querySelector('.shview'))close()}
 function info(){var D=rpData(+$('rpdays').value);$('rpinfo').textContent=D.stat.q?T.info(D.stat.q,D.stat.s,rpDur(D.stat.t)):T.none;$('rpgen').disabled=!D.stat.q||busy}
 w.onclick=function(e){if(e.target===w&&!busy)close()};document.addEventListener('keydown',kd);$('rpx').onclick=function(){if(!busy)close()};
 $('rpdays').onchange=function(){rpState.days=+this.value;reset();info()};info();
 $('rpgen').onclick=async function(){if(busy)return;busy=true;reset();$('rpgen').disabled=true;$('rpdays').disabled=true;
  try{var D=rpData(+$('rpdays').value),groups=rpPaginate(rpUnits(D)),total=groups.length,out=[];
   for(var i=0;i<total;i++){note(T.prog+' '+(i+1)+' / '+total+'…');await new Promise(function(r){setTimeout(r,30)});if(!document.body.contains(w))return;
    out.push(await rpRenderPage(rpPageHtml(groups[i],i,total,D)))}
   pages=out;urls=out.map(function(p){return URL.createObjectURL(p.png)});
   var pv=$('rppv');pv.hidden=false;pv.innerHTML='';var im=new Image();im.alt='';im.src=urls[0];pv.appendChild(im);
   var multi=total>1;$('rpimg').textContent=multi?(imgOk?T.imgSm:T.imgDm):(imgOk?T.imgS:T.imgD);
   var base='turing-it-progress-'+localDayKey()+'-'+D.days+'d';
   $('rppdf').onclick=function(){shDeliver(rpPdf(pages),base+'.pdf','application/pdf','Turing IT Job Solution',note)};
   $('rpimg').onclick=function(){rpDeliverImgs(pages,base,note)};
   $('rpvw').onclick=function(){try{FS.addPages(pages,base)}catch(e){}rpView(urls)};
   $('rpact').hidden=false;note(T.pages(total)+(shWV()&&!shNative()?' · '+T.wvHint:''))
  }catch(e){note(T.err)}
  busy=false;if($('rpgen')){$('rpgen').disabled=false;$('rpdays').disabled=false}}}
function rpLabel(){var b=$('rpOpenBtn');if(b)b.textContent=rpT().btn}
$('rpOpenBtn')&&($('rpOpenBtn').onclick=rpOpen);rpLabel();
var _alRp=applyLang;applyLang=function(){_alRp.apply(this,arguments);rpLabel()};

/* ---- MCQ explanation add / update (admin) ---- */
function mxLab(x){return (x.exp?'✓ ':'○ ')+x.ch+'. '+(x.q.length>70?x.q.slice(0,70)+'…':x.q)}
function mxChFill(){var s=$('mxch');if(!s)return;var c=s.value;s.innerHTML='<option value="0">সব অধ্যায়</option>'+mcqChaps().map(function(a){return '<option value="'+a[0]+'">'+a[0]+'. '+esc(a[1]||'')+'</option>'}).join('');if(c)s.value=c}
function mxList(){var v=+$('mxch').value,e=$('mxemp').checked,t=$('mxsrc').value,prev=$('mxq').value,
 items=MCQ_DB.filter(function(x){return partM(x)===t&&(!v||x.ch===v)&&(!e||!x.exp)});
 $('mxq').innerHTML=items.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(mxLab(x))+'</option>'}).join('');
 if(items.some(function(x){return x.id===prev}))$('mxq').value=prev;
 $('mxcount').textContent=items.length+'টি MCQ (✓ = ব্যাখ্যা আছে, ○ = নেই)';mxLoad()}
function mxLoad(){var x=MCQ_DB.find(function(i){return i.id===$('mxq').value});$('mxmsg').textContent='';
 $('mxqt').innerHTML=x?'<div style="font-weight:600">'+esc(x.q)+'</div>'+x.opts.map(function(o,i){return '<div class="mxo'+(i===x.ans?' ok':'')+'">'+'ABCD'[i]+'. '+esc(o)+(i===x.ans?' ✓':'')+'</div>'}).join(''):'<div class="meta">কোনো MCQ পাওয়া যায়নি</div>';
 $('mxa').value=x?(x.exp||''):'';$('mxa').disabled=!x}
function mxSave(next){var sel=$('mxq'),x=MCQ_DB.find(function(i){return i.id===sel.value});if(!x)return;
 x.exp=$('mxa').value.trim();MCQL[x.id]=x;saveMcqLocal();if(mcqMode)renderMcq();
 var o=sel.options[sel.selectedIndex];if(o)o.textContent=mxLab(x);
 try{if($('amSel')&&$('amSel').value===x.id)amLoad()}catch(e){}
 if(next&&sel.selectedIndex<sel.options.length-1){sel.selectedIndex++;mxLoad();$('mxmsg').textContent='আগের ব্যাখ্যা সেভ হয়েছে ✓'}
 else $('mxmsg').textContent='সেভ হয়েছে ✓'}
$('mxch')&&($('mxch').onchange=mxList);$('mxemp')&&($('mxemp').onchange=mxList);$('mxsrc')&&($('mxsrc').onchange=mxList);$('mxq')&&($('mxq').onchange=mxLoad);
$('mxsave')&&($('mxsave').onclick=function(){mxSave(false)});$('mxnext')&&($('mxnext').onclick=function(){mxSave(true)});
$('mxdet')&&($('mxdet').ontoggle=function(){if($('mxdet').open){mxChFill();if(typeof MPART!=='undefined')$('mxsrc').value=MPART;mxList()}});
/* ---- wiring ---- */
['ch','df','st'].forEach(function(i){var e=$(i);if(e){e.addEventListener('change',function(){savePF('w')});e.addEventListener('input',function(){savePF('w')})}});
['mcqCh','mcqDiff','mcqSt'].forEach(function(i){var e=$(i);if(e)e.addEventListener('change',function(){savePF('m')})});
$('mcqSt')&&($('mcqSt').onchange=function(){mcqLimit=20;renderMcq()});
$('secEx')&&($('secEx').onclick=function(){setSec('ex')});$('secCh')&&($('secCh').onclick=function(){setSec('ch')});$('nsrc')&&($('nsrc').onchange=nexamVis);
$('subPy')&&($('subPy').onclick=function(){setPart('py')});$('subCm')&&($('subCm').onclick=function(){setPart('cm')});$('subWebsite')&&($('subWebsite').onclick=function(){setPart('website')});
$('usrc')&&($('usrc').onchange=function(){uList()});
$('amType')&&($('amType').onchange=amList);$('amSel')&&($('amSel').onchange=amLoad);$('amSave')&&($('amSave').onclick=amSave);
$('amdet')&&($('amdet').ontoggle=function(){if($('amdet').open){amChFill();amList()}});
var _in=init;init=function(){_in.apply(this,arguments);applyMcqLocal();fillMcqCh();loadPF('w');loadPF('m');amChFill();relabel();
 if($('usrc'))$('usrc').onchange=function(){uList()};
 if(mcqMode)renderMcq();else render();try{renderRem()}catch(e){}};

loadRem();renderRem();$('remOrder')&&($('remOrder').onchange=e=>{REM_ORDER=e.target.value==='asc'?'asc':'desc';try{localStorage.setItem('itqa_rem_order',REM_ORDER)}catch(err){}renderRem()});
load();
(function(){const B=document.body,open=()=>B.classList.add('menu'),close=()=>B.classList.remove('menu');
$('rf').onclick=()=>appConfirm(LANG==='en'?'Reset search and all filters?':'সার্চ ও সব ফিল্টার রিসেট করবেন?',LANG==='en'?'Reset':'রিসেট',function(){window.resetAllFilters()});
(function(){const ct=$('cleartimes');if(!ct)return;ct.onclick=function(){appConfirm(LANG==='en'?'Delete all reading times from local storage?':'সব প্রশ্নের পড়ার সময় মুছে ফেলবেন? localStorage থেকে ডিলিট হবে।',LANG==='en'?'Clear':'মুছুন',function(){
  Object.keys(openTimers).forEach(function(k){delete openTimers[k]});
  openAnswers.clear();
  S.time={};S.lastRead={};
  saveMarks();
  render();
})};})();
$('helpBtn')&&($('helpBtn').onclick=()=>showHelp(true));
$('helpClose')&&($('helpClose').onclick=()=>showHelp(false));
$('mcqBtn')&&($('mcqBtn').onclick=()=>setMode('mcq'));
$('swBook')&&($('swBook').onclick=()=>{ if(mcqMode){ setMode('book'); window.scrollTo(0,0);} });
$('swMcq')&&($('swMcq').onclick=()=>{ if(!mcqMode){ setMode('mcq'); window.scrollTo(0,0);} });
$('modeSw')&&$('modeSw').addEventListener('keydown',e=>{ if(e.key==='ArrowRight')setMode('mcq'); else if(e.key==='ArrowLeft')setMode('book'); });
(function(){const sw=$('modeSw'); if(!sw)return; let sx=null;
  sw.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
  sw.addEventListener('touchend',e=>{ if(sx===null)return; const dx=e.changedTouches[0].clientX-sx; sx=null;
    if(dx>24&&!mcqMode)setMode('mcq'); else if(dx<-24&&mcqMode)setMode('book'); },{passive:true});
})();
$('bookBtn')&&($('bookBtn').onclick=()=>setMode('book'));
/* progress-only chapter selector (independent of list filter) */
function progChFill(id,key,items){
  var sel=$(id); if(!sel)return '0';
  var m=new Map(),c={};items.forEach(function(x){m.set(x.ch,x.chapter);c[x.ch]=(c[x.ch]||0)+1});
  var arr=[...m].sort(function(a,b){return a[0]-b[0]});
  var sig=arr.map(function(a){return a[0]+':'+c[a[0]]}).join(',')+'|'+LANG;
  if(sel.getAttribute('data-sig')!==sig){
    var cur=sel.value; if(!cur||cur==='0'){try{cur=localStorage.getItem(key)||'0'}catch(e){cur='0'}}
    sel.innerHTML='<option value="0">'+(LANG==='en'?'All chapters':'সব অধ্যায়')+'</option>'+arr.map(function(a){return '<option value="'+a[0]+'">'+a[0]+'. '+esc(a[1]||'')+' ('+c[a[0]]+')</option>'}).join('');
    sel.setAttribute('data-sig',sig);
    sel.value=cur; if(sel.value!==String(cur))sel.value='0';
  }
  return sel.value||'0';
}
[['progCh','itqa_pgch_w','updateProgress'],['mpCh','itqa_pgch_m','updateMcqProgress']].forEach(function(a){
  var e=$(a[0]);if(!e)return;
  ['change','input'].forEach(function(ev){e.addEventListener(ev,function(){try{localStorage.setItem(a[1],e.value)}catch(x){}try{window[a[2]]?window[a[2]]():eval(a[2]+'()')}catch(x){}})})});
/* reset EVERYTHING: search box + written/MCQ filters + progress selectors */
function resetAllFilters(){
  var set=function(id,v){var e=$(id);if(e)e.value=v};
  set('s','');set('ch','0');set('df','-1');set('st','all');
  set('mcqCh','0');set('mcqDiff','-1');set('mcqSt','all');set('progCh','0');set('mpCh','0');
  try{localStorage.removeItem('itqa_pgch_w');localStorage.removeItem('itqa_pgch_m')}catch(e){}
  try{savePF('w');savePF('m')}catch(e){}
  limit=100;mcqLimit=20;
  try{render()}catch(e){}
  try{if(mcqMode)renderMcq()}catch(e){}
  try{updateProgress();updateMcqProgress()}catch(e){}
  window.scrollTo(0,0)}
window.progChFill=progChFill;window.resetAllFilters=resetAllFilters;
try{updateProgress();updateMcqProgress()}catch(e){}
/* keyword search also filters MCQs (shared search box) */
(function(){var se=$('s'),tm=0;if(!se)return;
 se.addEventListener('input',function(){if(!mcqMode)return;clearTimeout(tm);tm=setTimeout(function(){mcqLimit=20;renderMcq()},200)});
 se.addEventListener('search',function(){if(mcqMode){mcqLimit=20;renderMcq()}})})();
/* MCQ filters: Android may fire only 'input' or both 'input'+'change' -> listen to both, render once, jump to list top */
(function(){var raf=0;
 function apply(){raf=0;mcqLimit=20;try{savePF('m')}catch(e){}renderMcq();
  try{var t=$('mcqInfo');if(t){var y=t.getBoundingClientRect().top+(window.pageYOffset||0)-70;if(y<(window.pageYOffset||0))window.scrollTo({top:Math.max(0,y),behavior:'instant'})}}catch(e){}}
 ['mcqCh','mcqDiff','mcqSt'].forEach(function(id){var e=$(id);if(!e)return;e.onchange=null;
  ['change','input'].forEach(function(ev){e.addEventListener(ev,function(){if(raf)cancelAnimationFrame(raf);raf=requestAnimationFrame(apply)})})})})();
$('mcqMore')&&($('mcqMore').onclick=()=>{mcqLimit+=20;renderMcq()});
$('mcqList')&&($('mcqList').onclick=function(e){
  const b=e.target.closest('button[data-act]'); if(!b)return;
  const a=b.dataset.act, id=b.dataset.id;
  if(a==='mcqshow') mcqShow(id, null);
  else if(a==='mcqhide') mcqHide(id);
  else if(a==='mcqpick') mcqShow(id, b.dataset.i);
  else if(a==='mcqshare') shareOpen('m',id);
  else if(a==='mcqedit'){ if(!admin)return; mcqEdit=id; renderMcq(); }
  else if(a==='mcqcancel'){ mcqEdit=null; renderMcq(); }
  else if(a==='mcqsave'){
    const x=MCQ_DB.find(i=>i.id===id); if(!x||!admin)return;
    const q=$('meq').value.trim(), o=[0,1,2,3].map(i=>$('meo'+i).value.trim());
    if(!q||o.some(v=>!v)){alert('প্রশ্ন ও চারটি অপশনই লিখুন');return}
    const item=Object.assign({},x,{q:q,opts:o,ans:+$('mea').value,d:+$('med').value,exp:$('mee').value.trim()});
    putMcq(item); MCQL[item.id]=item; saveMcqLocal(); mcqEdit=null; renderMcq();
    try{ if($('amSel')&&$('amSel').value===item.id)amLoad() }catch(err){}
  }
  else if(a==='mcqstar'){
    if(mcqStar[id]) delete mcqStar[id]; else mcqStar[id]=1;
    saveMcqStar();
    refreshMcqInfo();
    b.classList.toggle('on',!!mcqStar[id]);
    if(mcqStar[id]){ b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
  }
});
$('tab').onclick=open;$('scrim').onclick=close;$('closeMenu').onclick=close;
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
$('s').addEventListener('keydown',e=>{if(e.key==='Enter'){e.target.blur();close()}});
let x0=null,y0=null;
document.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY},{passive:true});
document.addEventListener('touchend',e=>{if(x0===null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=Math.abs(t.clientY-y0);
if(dy<60){if(!B.classList.contains('menu')&&x0<24&&dx>60)open();else if(B.classList.contains('menu')&&dx<-60)close()}x0=null},{passive:true});

/* ===== MCQ Wrong-answer tracking -> Next Read ===== */
var NR_ON=false,NR={},NR_SORT='new';
function nrLoad(){try{NR_ON=localStorage.getItem('itqa_nr_on')==='1'}catch(e){NR_ON=false}
 try{var o=JSON.parse(localStorage.getItem('itqa_nr')||'{}');NR=(o&&typeof o==='object'&&!Array.isArray(o))?o:{}}catch(e){NR={}}
 try{var s=localStorage.getItem('itqa_nr_sort');NR_SORT=['new','old','ch','easy','hard'].indexOf(s)>=0?s:'new'}catch(e){NR_SORT='new'}}
function nrSave(){try{localStorage.setItem('itqa_nr',JSON.stringify(NR))}catch(e){}}
function nrOn(){return !!NR_ON}
function nrHas(id){return nrOn()&&!!NR[id]}
function nrAdd(id,w){if(NR[id]){if(w!=null)NR[id].w=w}else NR[id]={t:Date.now(),w:(w==null?-1:w)};nrSave()}
function nrDel(id){delete NR[id];nrSave()}
function NRT(){return LANG==='en'?{
 title:'🎯 Wrong-answer tracking → Next Read',hintOn:'ON: MCQs you answer wrongly are saved to Next Read automatically.',hintOff:'OFF: practice as usual. Next Read stays inactive.',
 view:function(n){return '📌 Next Read ('+n+')'},back:'↩ Back to all MCQs',pdf:'📄 PDF report',clear:'Unmark all',opt:'📌 Next Read',
 tag:'📌 Next Read',un:'✕ Unmark',empty:'No MCQ in Next Read yet. With tracking ON, MCQs you answer wrongly will appear here.',
 sort:{'new':'Newest first','old':'Oldest first',ch:'By chapter',easy:'Easy → Hard',hard:'Hard → Easy'},
 clearQ:'Remove every MCQ from Next Read?',clearOk:'Unmark all',
 backQ:function(n){return 'Also add the '+n+' MCQs you answered wrongly before to Next Read?'},backOk:'Add them',
 mTitle:'Next Read report',scope:'Which questions?',scAll:function(n){return 'All Next Read ('+n+')'},scView:function(n){return 'Current part & filters ('+n+')'},
 info:function(n){return n+' MCQs in this report'},none:'No MCQ to include in the report.',gen:'Generated',rTitle:'Next Read report (MCQ)',nq:function(n){return n+' MCQs'},
 sumHd:'Summary',sTotal:'Total MCQs',sCh:'Chapters',sOrd:'Order',right:'Correct',your:'Your answer',exp:'Explanation',added:'Added',ch:'Chapter ',
 note:'Correct answers are green and your wrong answer is red. Built from your Next Read list at the time of creating this report.'
}:{
 title:'🎯 Wrong ট্র্যাকিং → Next Read',hintOn:'চালু: ভুল উত্তর দাগানো MCQ নিজে থেকে Next Read-এ জমা হবে।',hintOff:'বন্ধ: আগের মতোই পড়ুন। Next Read সক্রিয় থাকবে না।',
 view:function(n){return '📌 Next Read ('+n+')'},back:'↩ সব MCQ-তে ফিরুন',pdf:'📄 PDF রিপোর্ট',clear:'সব আনমার্ক',opt:'📌 Next Read',
 tag:'📌 Next Read',un:'✕ আনমার্ক',empty:'Next Read-এ এখনো কোনো MCQ নেই। ট্র্যাকিং চালু রেখে ভুল উত্তর দাগালে এখানে জমা হবে।',
 sort:{'new':'সর্বশেষ আগে','old':'পুরাতন আগে',ch:'অধ্যায় অনুযায়ী',easy:'সহজ → কঠিন',hard:'কঠিন → সহজ'},
 clearQ:'Next Read থেকে সব MCQ সরিয়ে ফেলবেন?',clearOk:'সব আনমার্ক',
 backQ:function(n){return 'আগে যে '+n+'টি MCQ-তে ভুল উত্তর দিয়েছিলেন সেগুলোও Next Read-এ যোগ করবেন?'},backOk:'যোগ করুন',
 mTitle:'Next Read রিপোর্ট',scope:'কোন প্রশ্নগুলো?',scAll:function(n){return 'সব Next Read ('+n+'টি)'},scView:function(n){return 'বর্তমান পার্ট ও ফিল্টার অনুযায়ী ('+n+'টি)'},
 info:function(n){return 'রিপোর্টে '+n+'টি MCQ থাকবে'},none:'রিপোর্টের জন্য কোনো MCQ নেই।',gen:'তৈরির সময়',rTitle:'Next Read রিপোর্ট (MCQ)',nq:function(n){return n+'টি MCQ'},
 sumHd:'সারসংক্ষেপ',sTotal:'মোট MCQ',sCh:'অধ্যায়',sOrd:'ক্রম',right:'সঠিক',your:'আপনার উত্তর',exp:'ব্যাখ্যা',added:'যোগ',ch:'অধ্যায় ',
 note:'সঠিক উত্তর সবুজ ও আপনার ভুল উত্তর লাল রঙে দেখানো হয়েছে। রিপোর্ট তৈরির সময়ের Next Read তালিকা থেকে বানানো।'}}
function nrCount(){return MCQ_DB.filter(function(x){return inMPart(x)&&NR[x.id]}).length}
function nrTotal(){return MCQ_DB.filter(function(x){return NR[x.id]}).length}
function nrSortList(a){var ix=new Map();MCQ_DB.forEach(function(x,i){ix.set(x.id,i)});
 var m=NR_SORT,g=function(x){return (NR[x.id]&&NR[x.id].t)||0};
 return a.slice().sort(function(p,q){
  if(m==='new')return g(q)-g(p);
  if(m==='old')return g(p)-g(q);
  if(m==='easy')return (p.d-q.d)||(p.ch-q.ch)||(ix.get(p.id)-ix.get(q.id));
  if(m==='hard')return (q.d-p.d)||(p.ch-q.ch)||(ix.get(p.id)-ix.get(q.id));
  return (p.ch-q.ch)||(ix.get(p.id)-ix.get(q.id))})}
function nrList(scope){var a=MCQ_DB.filter(function(x){return NR[x.id]});
 if(scope==='view'){var ch=+$('mcqCh').value,df=+$('mcqDiff').value;a=a.filter(function(x){return inMPart(x)&&(!ch||x.ch===ch)&&(df<0||x.d===df)})}
 return nrSortList(a)}
function nrUnBtn(id){return nrHas(id)?'<button type="button" class="o nr-un" data-act="nrun" data-id="'+esc(id)+'">'+esc(NRT().un)+'</button>':''}
function nrDecorate(card){if(!card||card.classList.contains('mcq-edit'))return;var id=card.getAttribute('data-mid'),m=card.querySelector('.mcq-meta');if(!m)return;
 var s=card.querySelector('.nr-slot');
 if(nrHas(id)){if(!s){s=document.createElement('div');s.className='nr-slot';m.parentNode.insertBefore(s,m.nextSibling)}s.innerHTML='<span class="nr-tag">'+esc(NRT().tag)+'</span>'}
 else if(s)s.remove()}
function nrDecorateAll(){[].forEach.call(document.querySelectorAll('#mcqList .mcq-card'),nrDecorate)}
function nrInView(){var s=$('mcqSt');return nrOn()&&!!s&&s.value==='nr'}
function nrEmpty(){if(!nrInView())return;var box=$('mcqList');if(!box||!MPD().length)return;if(!mcqFiltered().length)box.innerHTML='<div class="nr-empty">'+esc(NRT().empty)+'</div>'}
function nrSyncOpt(){var s=$('mcqSt');if(!s)return;var o=[].filter.call(s.options,function(x){return x.value==='nr'})[0];
 if(nrOn()){if(!o){o=document.createElement('option');o.value='nr';s.appendChild(o)}o.textContent=NRT().opt}
 else if(o){var was=s.value==='nr';o.remove();if(was)s.value='all'}}
function nrLabels(){var T=NRT(),t=$('nrTitle');if(t)t.textContent=T.title;
 var p=$('nrPdf');if(p)p.textContent=T.pdf;var c=$('nrClear');if(c)c.textContent=T.clear;
 var so=$('nrSort');if(so){so.innerHTML=['new','old','ch','easy','hard'].map(function(k){return '<option value="'+k+'">'+esc(T.sort[k])+'</option>'}).join('');so.value=NR_SORT}
 nrSyncOpt()}
function nrUi(){var T=NRT(),on=nrOn(),inNr=nrInView();
 var t=$('nrTrack');if(t)t.checked=on;
 var h=$('nrHint');if(h)h.textContent=on?T.hintOn:T.hintOff;
 var ops=$('nrOps');if(ops)ops.hidden=!on;
 var v=$('nrView');if(v){v.textContent=inNr?T.back:T.view(nrCount());v.classList.toggle('act',inNr)}
 var so=$('nrSort');if(so)so.hidden=!inNr;
 var tot=nrTotal(),pd=$('nrPdf'),cl=$('nrClear');if(pd)pd.disabled=!tot;if(cl)cl.disabled=!tot}
/* wrap existing MCQ functions */
var _nrSo=mcqStOk;mcqStOk=function(x){var e=$('mcqSt');if(e&&e.value==='nr')return nrHas(x.id);return _nrSo.apply(this,arguments)};
var _nrMf=mcqFiltered;mcqFiltered=function(){var a=_nrMf.apply(this,arguments);return nrInView()?nrSortList(a):a};
var _nrMab=mcqAdminBtn;mcqAdminBtn=function(id){return _nrMab.apply(this,arguments)+nrUnBtn(id)};
var _nrRm=renderMcq;renderMcq=function(){_nrRm.apply(this,arguments);nrDecorateAll();nrEmpty();nrUi()};
var _nrMs=mcqShow;mcqShow=function(id,pick){
 if(nrOn()&&pick!=null&&!mcqRevealed[id]){var x=MCQ_DB.find(function(i){return i.id===id});if(x&&+pick!==x.ans)nrAdd(id,+pick)}
 _nrMs.apply(this,arguments);
 nrDecorate(document.querySelector('.mcq-card[data-mid="'+id+'"]'));nrUi()};
$('mcqList')&&$('mcqList').addEventListener('click',function(e){var b=e.target.closest('button[data-act="nrun"]');if(!b)return;
 nrDel(b.dataset.id);
 if(nrInView())renderMcq();else{nrDecorate(b.closest('.mcq-card'));b.remove();nrUi()}});
/* controls */
function nrBackfill(){var T=NRT(),l=MCQ_DB.filter(function(x){return mcqDone[x.id]===2&&!NR[x.id]});if(!l.length)return;
 appConfirm(T.backQ(l.length),T.backOk,function(){var n=Date.now();l.forEach(function(x,i){NR[x.id]={t:n-(l.length-i),w:-1}});nrSave();if(mcqMode)renderMcq();else nrUi()})}
$('nrTrack')&&($('nrTrack').onchange=function(){var on=this.checked;NR_ON=on;try{localStorage.setItem('itqa_nr_on',on?'1':'0')}catch(e){}
 nrSyncOpt();var st=$('mcqSt');
 if(!on&&st&&st.value==='nr'){st.value='all';mcqLimit=20}
 try{savePF('m')}catch(e){}
 if(mcqMode)renderMcq();else nrUi();
 if(on)nrBackfill()});
$('nrView')&&($('nrView').onclick=function(){var s=$('mcqSt');if(!s||!nrOn())return;s.value=(s.value==='nr')?'all':'nr';try{savePF('m')}catch(e){}mcqLimit=20;renderMcq()});
$('nrSort')&&($('nrSort').onchange=function(){NR_SORT=this.value;try{localStorage.setItem('itqa_nr_sort',NR_SORT)}catch(e){}mcqLimit=20;renderMcq()});
$('nrClear')&&($('nrClear').onclick=function(){var T=NRT();appConfirm(T.clearQ,T.clearOk,function(){NR={};nrSave();if(mcqMode)renderMcq();else nrUi()})});
$('nrPdf')&&($('nrPdf').onclick=function(){nrReportOpen()});
/* ---- Next Read report (PDF / image), reuses the progress-report page engine ---- */
RP_CSS+='.nr-qw{padding-top:8px}.nr-q{border:1px solid #cbd5e1;border-radius:10px;background:#fff;padding:9px 12px 8px}'+
'.nr-qh{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-size:12px;color:#475569;margin-bottom:2px}'+
'.nr-o{font-size:13px;line-height:1.45;border:1px solid #cbd5e1;border-radius:8px;padding:3px 10px;margin:4px 0 0;overflow-wrap:anywhere}'+
'.nr-o.ok{border-color:#16a34a;background:#f0fdf4;color:#14532d;font-weight:700}.nr-o.bad{border-color:#ef4444;background:#fef2f2;color:#991b1b;font-weight:700}'+
'.nr-o i{font-style:normal;font-size:11.5px;font-weight:800;margin-left:8px;white-space:nowrap}'+
'.nr-e{margin-top:7px;font-size:12.5px;line-height:1.55;color:#334155;white-space:pre-line;border-left:3px solid #16a34a;padding:2px 0 2px 9px;overflow-wrap:anywhere}';
function nrUnits(list){var T=NRT(),u=[],chs={},LVn=LANG==='en'?['Easy','Medium','Hard']:['সহজ','মাঝারি','কঠিন'];list.forEach(function(x){chs[x.ch]=1});
 u.push({html:'<div class="rp-sum"><div class="hd">'+esc(T.sumHd)+'</div><div class="rp-g"><div class="rp-b"><div class="k">'+esc(T.sTotal)+'</div><div class="v">'+list.length+'</div></div><div class="rp-b"><div class="k">'+esc(T.sCh)+'</div><div class="v">'+Object.keys(chs).length+'</div></div><div class="rp-b"><div class="k">'+esc(T.sOrd)+'</div><div class="v" style="font-size:14px;padding-top:4px">'+esc(T.sort[NR_SORT])+'</div></div></div></div>'});
 list.forEach(function(x,i){var nr=NR[x.id]||{},w=nr.w,ds='';
  try{if(nr.t)ds=new Date(nr.t).toLocaleDateString(rpLoc(),{day:'numeric',month:'short',year:'numeric'})}catch(e){}
  var ops=x.opts.map(function(o,k){var cls='nr-o',tg='';if(k===x.ans){cls+=' ok';tg='<i>✓ '+esc(T.right)+'</i>'}if(w===k&&k!==x.ans){cls+=' bad';tg='<i>✗ '+esc(T.your)+'</i>'}return '<div class="'+cls+'">'+'ABCD'[k]+'. '+esc(o)+tg+'</div>'}).join('');
  u.push({html:'<div class="nr-qw"><div class="nr-q"><div class="nr-qh"><span class="rp-code">#'+(i+1)+'</span><span>'+esc(T.ch+x.ch+(x.chapter?': '+x.chapter:''))+'</span><span class="rp-lv" style="margin:0">'+esc(LVn[x.d]||'')+'</span>'+(ds?'<span style="margin-left:auto">'+esc(T.added+': '+ds)+'</span>':'')+'</div><div class="rp-qt">'+esc(x.q)+'</div>'+ops+(x.exp?'<div class="nr-e"><b>'+esc(T.exp)+':</b> '+esc(x.exp)+'</div>':'')+'</div></div>'})});
 u.push({html:'<div class="rp-note">'+esc(T.note)+'</div>'});return u}
function nrPageHtml(items,idx,total,n){var T=NRT(),sub=T.rTitle+' · '+T.nq(n)+' · '+T.gen+': '+shTime();
 return '<div class="rppage" xmlns="http://www.w3.org/1999/xhtml"><style>'+RP_CSS+'</style><div class="rp-h"><div class="t">Turing IT Job Solution</div><div class="s">'+esc(sub)+'</div></div>'+
  '<div class="rp-c">'+items.map(function(x){return x.html}).join('')+'</div>'+
  '<div class="rp-wm"><span style="top:120px">Turing IT Job Solution</span><span style="top:480px">Turing IT Job Solution</span><span style="top:840px">Turing IT Job Solution</span></div>'+
  '<div class="rp-f"><span>Turing IT Job Solution · '+esc(T.rTitle)+'</span><span>'+esc(rpT().page+' '+(idx+1)+' / '+total)+'</span></div></div>'}
function nrReportOpen(){var old=$('nrmod');if(old)old.remove();
 var T=NRT(),RT=rpT(),w=document.createElement('div'),urls=[],pages=null,busy=false,nAll=nrList('all').length,nView=nrList('view').length;
 w.className='shmod';w.id='nrmod';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');
 var pdfOk=shCan('application/pdf','pdf'),imgOk=shCan('image/png','png');
 w.innerHTML='<div class="box"><div class="hd"><span>'+esc(T.mTitle)+'</span><button type="button" class="o" id="nrx" aria-label="close">✕</button></div>'+
  '<label for="nrscope" class="meta" style="margin:0 0 4px">'+esc(T.scope)+'</label><select id="nrscope"><option value="all">'+esc(T.scAll(nAll))+'</option><option value="view">'+esc(T.scView(nView))+'</option></select><div class="meta" id="nrinfo" style="margin:6px 0"></div>'+
  '<div class="pv" id="nrpv" hidden></div>'+
  '<div class="bar"><button type="button" id="nrgen">'+esc(RT.btnGen)+'</button></div>'+
  '<div id="nract" hidden><div class="bar"><button type="button" id="nrpdfb">'+esc(pdfOk?RT.pdfS:RT.pdfD)+'</button><button type="button" id="nrimgb"></button></div><div class="bar"><button type="button" class="o" id="nrvw">'+esc(RT.view)+'</button></div></div>'+
  '<div class="st" id="nrst"></div></div>';
 document.body.appendChild(w);
 $('nrscope').value=nrInView()?'view':'all';
 function note(t){var e=$('nrst');if(e)e.textContent=t}
 function reset(){urls.forEach(function(u){URL.revokeObjectURL(u)});urls=[];pages=null;$('nrpv').hidden=true;$('nrpv').innerHTML='';$('nract').hidden=true;note('')}
 function close(){reset();w.remove();document.removeEventListener('keydown',kd)}
 function kd(e){if(e.key==='Escape'&&!document.querySelector('.shview'))close()}
 function info(){var n=nrList($('nrscope').value).length;$('nrinfo').textContent=n?T.info(n):T.none;$('nrgen').disabled=!n||busy}
 w.onclick=function(e){if(e.target===w&&!busy)close()};document.addEventListener('keydown',kd);$('nrx').onclick=function(){if(!busy)close()};
 $('nrscope').onchange=function(){reset();info()};info();
 $('nrgen').onclick=async function(){if(busy)return;busy=true;reset();$('nrgen').disabled=true;$('nrscope').disabled=true;
  try{var list=nrList($('nrscope').value),groups=rpPaginate(nrUnits(list)),total=groups.length,out=[];
   for(var i=0;i<total;i++){note(RT.prog+' '+(i+1)+' / '+total+'…');await new Promise(function(r){setTimeout(r,30)});if(!document.body.contains(w))return;
    out.push(await rpRenderPage(nrPageHtml(groups[i],i,total,list.length)))}
   pages=out;urls=out.map(function(p){return URL.createObjectURL(p.png)});
   var pv=$('nrpv');pv.hidden=false;pv.innerHTML='';var im=new Image();im.alt='';im.src=urls[0];pv.appendChild(im);
   var multi=total>1;$('nrimgb').textContent=multi?(imgOk?RT.imgSm:RT.imgDm):(imgOk?RT.imgS:RT.imgD);
   var base='turing-it-next-read-'+localDayKey();
   $('nrpdfb').onclick=function(){shDeliver(rpPdf(pages),base+'.pdf','application/pdf','Turing IT Job Solution',note)};
   $('nrimgb').onclick=function(){rpDeliverImgs(pages,base,note)};
   $('nrvw').onclick=function(){try{FS.addPages(pages,base)}catch(e){}rpView(urls)};
   $('nract').hidden=false;note(RT.pages(total)+(shWV()&&!shNative()?' · '+RT.wvHint:''))
  }catch(e){note(RT.err)}
  busy=false;if($('nrgen')){$('nrgen').disabled=false;$('nrscope').disabled=false}}}
/* init hooks */
nrLoad();nrLabels();nrUi();
var _nrIn=init;init=function(){nrLoad();nrSyncOpt();_nrIn.apply(this,arguments);nrLabels();nrUi()};
var _nrAl=applyLang;applyLang=function(){_nrAl.apply(this,arguments);nrLabels();nrUi()};
})();
