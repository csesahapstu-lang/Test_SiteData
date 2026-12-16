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



const HELP = {
 bn: {
  title: 'অ্যাপ গাইড / সাহায্য',
  html: `
<h3>✨ সব ফিচার এক নজরে</h3>
<ol>
<li><b>নতুন:</b> 🗓 দৈনিক পরীক্ষা ও পারফরম্যান্স ড্যাশবোর্ড, ⚡ Skim through, ✍️ শূন্যস্থান পূরণ, ⚖️ কম্পেয়ার কার্ড, 📥 ডাউনলোডস, ♻️ রিসাইকেল বিন, 📦 ডাটা মাইগ্রেশন (বিস্তারিত গাইডের নিচের দিকে)</li>
<li><b>✍️ Written</b> — Previous Year ও Custom Made (লিখিত প্রশ্ন–উত্তর)</li>
<li><b>📝 MCQ</b> — Previous Year ও Custom Made</li>
<li>মোড ও পার্ট বদল (স্লাইডার, সোয়াইপ, Previous Year / Custom Made ট্যাব)</li>
<li>সাইডবার মেনু ও লেবেলসহ তিন আইকন বাটন (<b>রিসেট</b>, <b>সময় মুছুন</b>, <b>গাইড</b>)</li>
<li>সার্চ ও #ট্যাগ</li>
<li>অধ্যায় / লেভেল / স্ট্যাটাস ফিল্টার (প্রতিটি পার্টে আলাদা)</li>
<li>স্টার (১–৩), পড়া চিহ্ন ও রিভিশন</li>
<li>পড়ার সময়, <b>Last Read</b> টাইম স্ট্যাম্প ও ধীর প্রশ্ন</li>
<li><b>📤 শেয়ার</b> — প্রতিটি প্রশ্নের উত্তর ছবি (PNG) বা PDF আকারে শেয়ার/সেভ</li>
<li>দুর্বল টপিক সাজেশন</li>
<li>মোট ও অধ্যায়ভিত্তিক অগ্রগতি বার</li>
<li><b>🕰 \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065</b> — ডেইলি প্রগ্রেস (অধ্যায় অনুযায়ী) ও আজকের লগ</li>
<li><b>📅 \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 progress</b> — গত ৭ দিনের কোন দিন কোন প্রশ্ন পড়েছেন</li>
<li>মুছা/রিসেটের আগে অ্যাপের ভেতরের কনফার্ম উইন্ডো (ফিল্টার রিসেট, সময় মুছুন, লগ, ফ্ল্যাশকার্ড অগ্রগতি, প্রশ্ন মোছা)</li>
<li><b>🎨 থিম</b> (১১টি), <b>🌐 ভাষা</b>, <b>🔤 ফন্ট</b> (১০টি), <b>🔢 সাইজ</b> (১–৫) — এক লাইনে আইকন দিয়ে</li>
<li>অ্যাডমিন: Written ও MCQ — দুটোতেই নতুন যোগ ও পুরাতন আপডেট, MCQ-তে ব্যাখ্যা যোগ/আপডেট ও কার্ডেই ✎ সম্পাদনা, JSON এক্সপোর্ট/ইমপোর্ট, পাসকোড</li>
<li><b>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b> — সময়বাঁধা MCQ পরীক্ষা, লাইফ টোকেন ও রিপোর্ট</li>
<li><b>📚 সিলেবাস</b> — নিজের সিলেবাস যোগ করে টপিক ধরে টিক দেওয়া</li>
<li><b>🃏 ফ্ল্যাশকার্ড</b> ও <b>🧠 ব্লারটিং</b> — গুরুত্বপূর্ণ টার্মিনোলজি মুখস্থ ও যাচাই</li>
<li><b>📄 প্রগ্রেস রিপোর্ট</b> — গত ১–৭ দিনের পড়ার রিপোর্ট PDF / ছবিতে</li>
<li><b>⬅ ব্যাক বাটন</b> ও অ্যাপ বন্ধের নিশ্চিতকরণ</li>
<li>ডেটা কোথায় থাকে</li>
</ol>
<p>নিচে একটি একটি করে বিস্তারিত দেওয়া হলো।</p>
<h3>এই অ্যাপ কী?</h3>
<ul>
<li>আইটি জব ইন্টারভিউ প্রশ্ন–উত্তর অনুশীলনের বই। দুটি মোড আছে: <b>✍️ Written</b> (বই) ও <b>📝 MCQ</b>।</li>
<li>অধ্যায়, লেভেল, স্ট্যাটাস ও ট্যাগ দিয়ে প্রশ্ন ছেঁকে নেওয়া যায়। পড়ার সময়, স্টার, রিভিশন ও অগ্রগতি সব ট্র্যাক হয়।</li>
</ul>
<h3>✍️ Written ও 📝 MCQ — দুই মোড, প্রতিটিতে দুই পার্ট</h3>
<ul>
<li>পেজের উপরের স্লাইডারে <b>Written / MCQ</b> ট্যাপ করুন, বা স্লাইডারে ডানে/বামে সোয়াইপ করুন। স্লাইডার ফোকাসে কীবোর্ডের <b>← →</b>-ও কাজ করে।</li>
<li>স্লাইডারের ঠিক নিচে দুটি ট্যাব: <b>Previous Year</b> ও <b>Custom Made</b>। ট্যাবে প্রশ্নের সংখ্যাও দেখায়। ট্যাপ করলেই সেই পার্টের প্রশ্ন আসে।</li>
<li><b>Written → Previous Year</b>-এ আবার দুটি সেকশন: <b>Exam Wise</b> (প্রশ্নের পাশে ছোট করে পরীক্ষার নামের ট্যাগ থাকে; ট্যাগে ট্যাপ করলে সেই পরীক্ষার প্রশ্ন ফিল্টার হয়) ও <b>Chapter Wise</b> (আগের সব লিখিত প্রশ্ন–উত্তর)। অ্যাডমিন থেকে যোগ করা অন্য প্রশ্ন <b>Custom Made</b>-এ আসে।</li>
<li><b>MCQ</b>: আগের সব MCQ এখন <b>Custom Made</b>-এ। <b>Previous Year</b> আপাতত ফাঁকা।</li>
<li>প্রতিটি পার্টের অগ্রগতি, লেভেল ও স্ট্যাটাস ফিল্টার আলাদা; শেষ খোলা পার্ট ও ফিল্টার মনে থাকে।</li>
</ul>
<h3>সাইডবার মেনু</h3>
<ul>
<li>খুলতে <b>☰</b> বোতাম চাপুন, বা স্ক্রিনের বাঁ প্রান্ত থেকে ডানে সোয়াইপ করুন।</li>
<li>বন্ধ করতে বাইরে ট্যাপ, <b>✕</b>, বামে সোয়াইপ বা কীবোর্ডে <b>Esc</b>। সার্চ বক্সে <b>Enter</b> দিলেও মেনু বন্ধ হয়ে ফল দেখায়।</li>
<li>সাইডবারে আছে: থিম/ভাষা/ফন্ট/সাইজ, অ্যাডমিন লগইন, সার্চ, দুর্বল টপিক, তিন আইকন বাটন, <b>📝 MCQ প্র্যাকটিস</b>, <b>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b>, <b>📚 সিলেবাস</b>, <b>🃏 ফ্ল্যাশকার্ড</b>, \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 লগ, \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 ও <b>📄 প্রগ্রেস রিপোর্ট</b> বাটন।</li>
<li><b>তিন আইকন বাটন</b> (সার্চ বক্সের নিচে এক লাইনে) — প্রতিটি আইকনের নিচে ছোট লেখা আছে, যাতে আইকন না চিনলেও কাজ বোঝা যায়:
<ul>
<li><b>রিসেট</b> (ফিল্টার আইকন) — বর্তমান পার্টের সব ফিল্টার ফাঁকা করে (নিশ্চিত করতে বলবে)।</li>
<li><b>সময় মুছুন</b> (ঘড়ি আইকন) — সব প্রশ্নের জমা পড়ার সময় একসাথে মুছে (নিশ্চিত করতে বলবে)।</li>
<li><b>গাইড</b> (প্রশ্নচিহ্ন আইকন) — এই অ্যাপ গাইড খোলে।</li>
</ul></li>
<li>ভাষা English করলে লেবেলগুলো হয় <b>Reset</b>, <b>Clear time</b>, <b>Guide</b>। বোতামে চেপে ধরলে/হোভারে পুরো নামও দেখায়।</li>
</ul>
<h3>প্রশ্ন পড়া ও উত্তর (Written)</h3>
<ul>
<li><b>উত্তর দেখান / লুকান</b> — উত্তর খুললে সেই প্রশ্নের পড়ার টাইমার চালু হয়, লুকালে থামে। যে প্রশ্নের উত্তর এখনো লেখা হয়নি সেখানে “উত্তর এখনো লেখা হয়নি” দেখায়।</li>
<li>একাধিক প্রশ্নের উত্তর একসাথে খোলা রাখা যায়। কোনো প্রশ্ন <b>পড়া/রিভিশন/স্টার</b> মার্ক করলে শুধু সেই প্রশ্নের উত্তর বন্ধ হয় ও টাইমার থামে।</li>
<li>প্রতিটি কার্ডে দেখায়: প্রশ্ন নম্বর, অধ্যায়, লেভেল (সহজ/মাঝারি/কঠিন), ট্যাগ চিপ, পড়ার সময় ও (আগে পড়া থাকলে) <b>Last Read:</b> লেখাসহ শেষ পড়ার সময়।</li>
<li>ট্যাব বদলালে, অ্যাপ থেকে বেরোলে বা পেজ বন্ধ করলে সব চালু টাইমার নিজে থেকে থেমে যায়।</li>
</ul>
<h3>📤 উত্তর শেয়ার (ছবি / PDF)</h3>
<ul>
<li>যে Written প্রশ্নের উত্তর লেখা আছে তার কার্ডের নিচে <b>📤 শেয়ার</b> বোতাম আসে। MCQ কার্ডেও একই বোতাম আছে।</li>
<li>বোতাম চাপলে একটি উইন্ডো খোলে, যেখানে তৈরি হওয়া ছবির প্রিভিউ দেখা যায়। নিচে দুটি বোতাম: <b>ছবি</b> ও <b>PDF</b>।</li>
<li>ছবি ও PDF-এর একেবারে উপরে সবসময় <b>Turing IT Job Solution</b> শিরোনাম থাকে। তার নিচে থাকে <b>অধ্যায়ের নাম</b>, <b>প্রশ্নের টাইটেল</b> ও <b>উত্তর</b>, আর সবার নিচে <b>শেয়ারের সময়</b> (তারিখ ও সময়)।</li>
<li>MCQ-তে উত্তরের জায়গায় চারটি অপশন (সঠিকটি সবুজ চিহ্নসহ), সঠিক উত্তরের অক্ষর ও ব্যাখ্যা থাকে।</li>
<li>ফোনে শেয়ারের সুবিধা থাকলে বোতামে <b>📤 ছবি শেয়ার / 📤 PDF শেয়ার</b> লেখা থাকে এবং চাপলে WhatsApp, Messenger ইত্যাদির শেয়ার মেনু খোলে। না থাকলে (যেমন কম্পিউটারে) বোতামে <b>⬇ ছবি সেভ / ⬇ PDF সেভ</b> লেখা থাকে এবং ফাইল ডাউনলোড হয়।</li>
<li><b>অ্যাপে:</b> নতুন সংস্করণের APK-তে 📤 বোতাম চাপলে ফোনের নিজস্ব শেয়ার মেনু খোলে, সেখান থেকে WhatsApp, Messenger, Drive ইত্যাদিতে ছবি বা PDF পাঠানো যায়।</li>
<li><b>পুরোনো অ্যাপে (WebView) শেয়ার/সেভ না হলে:</b> কিছু অ্যাপে ফোনের শেয়ার মেনু বা ফাইল ডাউনলোড চালু থাকে না। তখন উইন্ডোর <b>🖼 ছবি দেখুন</b> চেপে ছবিটি চেপে ধরে সেভ/শেয়ার করুন।</li>
<li>PDF একটি দীর্ঘ পাতায় ছবি আকারে তৈরি হয়, তাই PDF-এর লেখা সিলেক্ট বা কপি করা যায় না।</li>
<li>অফলাইনেও কাজ করে; ইন্টারনেট লাগে না। ফন্ট আপনার ডিভাইসের সিস্টেম ফন্ট থেকে আসে।</li>
</ul>
<h3>স্টার, পড়া ও রিভিশন</h3>
<ul>
<li><b>★ স্টার</b> (কার্ডের কোণে) — চাপলে গুরুত্ব ১ → ২ → ৩, আবার চাপলে বন্ধ। ৩ = খুব গুরুত্বপূর্ণ।</li>
<li><b>পড়া হয়েছে</b> — পড়া শেষ মার্ক; আবার চাপলে আনমার্ক। অগ্রগতি বার এটি দিয়েই চলে।</li>
<li><b>রিভিশন দিতে হবে</b> — পরে আবার দেখার জন্য মার্ক। যে প্রশ্নে অনেক বেশি সময় লাগে সেটি <b>নিজে থেকেই রিভিশন</b> তালিকায় আসে। ওই অটো-রিভিশন বাতিল করলে আর ফিরে আসে না।</li>
</ul>
<h3>পড়ার সময় ও দুর্বল প্রশ্ন</h3>
<ul>
<li>প্রতি প্রশ্নে সময় দেখায় (যেমন ⏱ ২মি ১০সে)। সব প্রশ্নের গড় সময়ের চেয়ে <b>৬০% বেশি</b> লাগলে <b>দুর্বল</b>; গড়ের ৭০%-এর কম হলে <b>দ্রুত</b> ধরা হয়, কার্ডের রঙে তা বোঝা যায়।</li>
<li>সর্বোচ্চ <b>১০ মিনিট</b> — তার পর টাইমার থেমে যায়, প্রশ্ন লাল মার্ক হয় ও “১০মি (ম্যাক্স)” দেখায়।</li>
<li>প্রশ্নের পাশে <b>↺</b> দিয়ে শুধু সেই প্রশ্নের সময় মুছে ফেলা যায়।</li>
<li><b>Last Read:</b> — প্রশ্নের মেটা লাইনে ছোট করে <b>Last Read:</b> লেখার ডানে সেই প্রশ্ন সর্বশেষ কখন পড়েছেন তার তারিখ-সময় দেখায়। যে প্রশ্ন এখনো পড়া হয়নি সেখানে এটি আসে না।</li>
<li>সাইডবারের <b>সময় মুছুন</b> (ঘড়ি আইকন) বাটনে সব প্রশ্নের সময় একসাথে ডিলিট হয় (নিশ্চিত করতে বলবে)।</li>
</ul>
<h3>দুর্বল টপিক সাজেশন</h3>
<ul>
<li>সাইডবারে দুর্বল টপিক আসে: <b>⏱ #ট্যাগ</b> (বেশি সময় লাগা) ও <b>#ট্যাগ · N left</b> (যে ট্যাগে এখনো না-পড়া প্রশ্ন বাকি)।</li>
<li><b>⏱ দুর্বল প্রশ্ন · N</b> চাপলে শুধু দুর্বল প্রশ্নগুলো দেখায়। কোনো ট্যাগ চাপলে সেই ট্যাগে ফিল্টার হয়।</li>
<li>কিছু প্রশ্ন না পড়া পর্যন্ত এখানে “কিছু প্রশ্ন পড়ুন” লেখা দেখায়।</li>
</ul>
<h3>ফিল্টার ও সার্চ (প্রতি পার্টে আলাদা)</h3>
<ul>
<li>Written-এ তিনটি ড্রপডাউন: <b>অধ্যায়</b>, <b>লেভেল</b> (সহজ/মাঝারি/কঠিন), <b>স্ট্যাটাস</b> (না পড়া, পড়া, স্টার, রিভিশন, ধীর ইত্যাদি)।</li>
<li>MCQ-তেও তিনটি: <b>অধ্যায়</b>, <b>লেভেল</b>, <b>স্ট্যাটাস</b> (সম্পন্ন / বাকি / স্টার)।</li>
<li>Previous Year-এ যা বেছেছেন Custom Made-এ তা মেশে না; ট্যাব বদলালে ঐ ট্যাবের নিজের পছন্দ ফিরে আসে।</li>
<li>সাইডবারের সার্চ বক্সে কিওয়ার্ড লিখলে প্রশ্ন, ট্যাগ ও উত্তরে খোঁজে। শুধু ট্যাগ খুঁজতে <b>#ট্যাগ</b> লিখুন। কার্ডের ট্যাগে ট্যাপ করলেও ফিল্টার হয়।</li>
<li>সাইডবারের <b>রিসেট</b> (ফিল্টার আইকন) বাটন বর্তমান পার্টের সব ফিল্টার ফাঁকা করে; আগে অ্যাপের ভেতরের কনফার্ম উইন্ডো আসে।</li>
</ul>
<h3>অগ্রগতি বার</h3>
<ul>
<li>Written-এ ওপরে <b>মোট অগ্রগতি</b> ও <b>অধ্যায় অগ্রগতি</b> বার থাকে। গণনা শুধু বর্তমান পার্টের প্রশ্ন ধরে হয়। অধ্যায় বাছাই না থাকলে সব অধ্যায়ের ছোট বার দেখায়।</li>
<li>MCQ-তে আলাদা বার আছে (সম্পন্ন MCQ ধরে), সাথে সঠিক/ভুলের হার।</li>
<li>এছাড়া সাইডবারে আরও দুই ধরনের প্রগ্রেস আছে — নিচে \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 ও \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 দেখুন।</li>
</ul>
<h3>🕰 \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 — ডেইলি প্রগ্রেস ও আজকের লগ</h3>
<ul>
<li>সাইডবারের এই অংশে ওপরে <b>ডেইলি প্রগ্রেস (অধ্যায় অনুযায়ী)</b>: আজ কোন অধ্যায়ের কতগুলো প্রশ্ন পড়েছেন তার বার।</li>
<li>নিচে লগ: কোন প্রশ্ন কখন থেকে কখন, কত সময়। <b>ক্রম</b> বদলে “প্রথম → শেষ” বা “শেষ → প্রথম” করা যায়; পছন্দ মনে থাকে।</li>
<li>রাত ১২টার পর এটি নিজে রিসেট হয়ে যায়, এবং আগের দিনের পড়া প্রশ্নগুলো আগে \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079-তে চলে যায়।</li>
<li><b>⏱ সময় মুছুন</b> — সব প্রশ্নের জমা সময় মুছে। <b>🗑 লগ মুছুন</b> — শুধু আজকের লগ ও ডেইলি বার মুছে। দুটোতেই অ্যাপের ভেতরেই একটি কনফার্ম উইন্ডো আসে: <b>বাতিল</b> বা <b>মুছুন</b> চাপুন (বাইরে ট্যাপ বা Esc দিলে বাতিল)।</li>
<li>ডিভাইসের স্থানীয় সময় ধরা হয়।</li>
</ul>
<h3>📅 \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 progress — গত ৭ দিন</h3>
<ul>
<li>\u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065-এর নিচে এই অংশ। আজকের দিন বাদে আগের ৭ দিন, নতুন থেকে পুরোনো ক্রমে।</li>
<li>প্রতি দিনের সারিতে: তারিখ, কতগুলো প্রশ্ন পড়া হলো, একটি বার, আর পড়া প্রশ্নের নম্বর (যেমন <b>Ch12Q3</b> = অধ্যায় ১২-এর ৩ নম্বর)। প্রশ্নের নাম দেখায় না।</li>
<li>বার দৈর্ঘ্য ৭ দিনের সবচেয়ে বেশি পড়া দিনের সাথে তুলনা করে হয়।</li>
<li>এই লগ নিজে নিজে জমে (রাত ১২টায় বা অ্যাপ নতুন দিনে খুললে)। হাতে কিছু করতে হয় না; ৭ দিনের বেশি পুরোনো ডেটা সরে যায়।</li>
<li>\u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065-এর “লগ রিসেট” \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079-র আগের দিনের ডেটা মোছে না।</li>
</ul>
<h3>📝 MCQ প্র্যাকটিস</h3>
<ul>
<li>MCQ মোডে দুই পার্ট: <b>Previous Year</b> (আপাতত ফাঁকা) ও <b>Custom Made</b> (আগের সব MCQ)।</li>
<li>অপশনে ট্যাপ করে উত্তর দিন; ঠিক/ভুল দেখায়। <b>উত্তর ও ব্যাখ্যা দেখুন</b> / <b>উত্তর লুকাও</b> বোতামে ব্যাখ্যা খোলে/বন্ধ হয়। প্রশ্নে স্টারও দেওয়া যায়।</li>
<li>ফিল্টার: অধ্যায়, লেভেল, স্ট্যাটাস। নিচে <b>আরও MCQ</b> চেপে আরও দেখুন।</li>
<li>ওপরে MCQ-এর নিজস্ব অগ্রগতি বার ও সঠিকতার হার।</li><li><b>🎯 Wrong ট্র্যাকিং → \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064</b>: ট্র্যাকিং চালু করলে ভুল অপশন দাগানো MCQ নিজে থেকে \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064-এ জমা হয়। স্ট্যাটাস থেকে বা <b>📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064</b> বোতাম চেপে শুধু সেগুলো আবার পড়ুন, সাজানোর ক্রম বেছে নিন, <b>📄 PDF রিপোর্ট</b> বানিয়ে সেভ/শেয়ার করুন। কার্ডের <b>✕ আনমার্ক</b> দিয়ে একটি বা <b>সব আনমার্ক</b> দিয়ে সবগুলো সরান। ট্র্যাকিং বন্ধ থাকলে সবকিছু আগের মতোই চলে, \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 সক্রিয় থাকে না।</li>
<li>কোনো MCQ-তে ব্যাখ্যা না থাকলে উত্তর খুললে “ব্যাখ্যা এখনো যোগ করা হয়নি” দেখায়। ব্যাখ্যায় নতুন লাইন দিলে তা লাইন ভেঙেই দেখায়।</li>
<li>অ্যাডমিন লগইন থাকলে প্রতিটি MCQ কার্ডে <b>✎ সম্পাদনা / ব্যাখ্যা</b> বোতাম আসে।</li>
</ul>
<h3>🎨 থিম, 🌐 ভাষা, 🔤 ফন্ট, 🔢 সাইজ</h3>
<ul>
<li>সাইডবারের ওপরে চারটি ড্রপডাউন একই লাইনে, আইকন দেখে চিনুন: 🎨 থিম, 🌐 ভাষা, 🔤 ফন্ট, 🔢 সাইজ।</li>
<li><b>থিম (১১টি)</b>: Auto, Light, Dark, Ocean, Forest, Sunset এবং নতুন Rose, Lilac, Mocha, Amoled, Mint। Auto আপনার ফোনের মোড অনুসরণ করে।</li>
<li><b>ভাষা</b>: বাংলা / English।</li>
<li><b>ফন্ট (১০টি)</b>: System, Noto, Serif, Hind, Mono এবং নতুন Mukta, Anek, Baloo, Tiro, Mina। নতুন ফন্টগুলো ইন্টারনেট থাকলে লোড হয়।</li>
<li><b>সাইজ ১–৫</b>: ১ সবচেয়ে ছোট, ২ ডিফল্ট, ৫ সবচেয়ে বড়।</li>
<li>সব পছন্দ মনে থাকে।</li>
</ul>
<h3>অ্যাডমিন সুবিধা</h3>
<ul>
<li>সাইডবারের <b>অ্যাডমিন লগইন</b>-এ পাসকোড দিন; <b>লগআউট</b> দিয়ে বেরোন। অ্যাডমিন প্যানেলে <b>✍️ Written</b> ও <b>📝 MCQ</b> — দুই ধরনের জন্যই নতুন যোগ ও পুরাতন আপডেটের অপশন আছে।</li>
<li><b>নতুন প্রশ্ন ও উত্তর যোগ</b> — প্রথম ড্রপডাউনে <b>Previous Year · Chapter Wise / Exam Wise / Custom Made</b> বেছে নিন, তারপর অধ্যায়, প্রশ্ন, উত্তর (HTML চলবে), লেভেল ও ট্যাগ। যোগ করার পর ঐ পার্ট খুলে যায়।</li>
<li><b>পুরাতন প্রশ্নের উত্তর আপডেট</b> — <b>Previous Year · Chapter Wise / Exam Wise / Custom Made</b> বেছে, অধ্যায় ও প্রশ্ন বেছে উত্তর লিখুন; <b>সেভ করুন</b> বা <b>সেভ করে পরের প্রশ্ন ▶</b>। “শুধু উত্তর নেই এমন প্রশ্ন” ফিল্টারও আছে।</li>
<li><b>📝 MCQ — নতুন MCQ যোগ / পুরাতন MCQ আপডেট</b> — পার্ট বেছে “➕ নতুন MCQ যোগ করুন” বা আগের কোনো MCQ বাছুন; অধ্যায়, প্রশ্ন, চার অপশন, সঠিক উত্তর, লেভেল ও ব্যাখ্যা দিয়ে সেভ করুন।</li>
<li>প্রতিটি Written কার্ডে <b>✎ সম্পাদনা</b> ও <b>মুছুন</b> বোতাম আসে। MCQ কার্ডে আসে <b>✎ সম্পাদনা / ব্যাখ্যা</b> — এতে প্রশ্ন, চার অপশন, সঠিক উত্তর, লেভেল ও ব্যাখ্যা কার্ডেই বদলানো যায়।</li>
<li><b>📝 MCQ — ব্যাখ্যা যোগ / আপডেট</b> — পার্ট ও অধ্যায় বেছে, সঠিক উত্তরসহ প্রশ্ন দেখে ব্যাখ্যা লিখুন; “শুধু ব্যাখ্যা নেই এমন MCQ” ফিল্টার দিতে পারেন; <b>সেভ করুন</b> বা <b>সেভ করে পরের MCQ ▶</b> চাপুন (✓ = ব্যাখ্যা আছে, ○ = নেই)। অ্যাডমিন হিসেবে MCQ কার্ডের <b>✎ সম্পাদনা / ব্যাখ্যা</b> বাটন দিয়েও সরাসরি প্রশ্ন, অপশন ও ব্যাখ্যা বদলানো যায়।</li>
<li><b>JSON এক্সপোর্ট / ইমপোর্ট</b> (প্রশ্ন ও MCQ সহ), <b>পাসকোড বদলান</b>, <b>লোকাল পরিবর্তন মুছুন</b>।</li>
<li>অ্যাডমিন পরিবর্তন শুধু এই ডিভাইস/ব্রাউজারে সেভ হয়। সবার জন্য প্রকাশ করতে এক্সপোর্ট করা questions-py.json, questions-cm.json ও mcqs.json দিয়ে সার্ভারের ফাইল বদলান।</li>
</ul>
<h3>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</h3>
<ul>
<li>সাইডবারের <b>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b> বাটনে খোলে — নিজের প্রস্তুতি যাচাইয়ের সময়বাঁধা MCQ পরীক্ষা। প্রশ্ন সংখ্যা (২০–৫০), অধ্যায় ও লেভেল (সহজ / মাঝারি / কঠিন) বেছে <b>▶ পরীক্ষা শুরু করুন</b> চাপুন।</li>
<li>পাস করলে <b>🛡 লাইফ টোকেন</b> মেলে; ফলাফল <b>📋 রিপোর্ট</b> ট্যাবে ৩০ দিন থাকে। মার্ক, সময় ও টোকেনের পূর্ণ নিয়ম এই গাইডের একদম নিচের <b>\u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b> অংশে আছে।</li>
</ul>
<h3>📚 সিলেবাস</h3>
<ul>
<li>সাইডবারের <b>📚 সিলেবাস</b> বাটনে খোলে। প্রথমবার ফাঁকা থাকে; <b>✎ এডিট</b> চেপে সিলেবাসের নাম, ছোট বর্ণনা ও সিলেবাস লিখুন বা পেস্ট করে <b>💾 সেভ করুন</b>।</li>
<li>লেখার নিয়ম: অধ্যায়ের নাম আলাদা লাইনে (শুরুতে <b>#</b> বা “অধ্যায় ১: …”), তার নিচে প্রতি লাইনে একটি টপিক। কমা (,) দিয়ে লিখলে টপিকগুলো ছোট ট্যাগ আকারে সাজে।</li>
<li>লেখা থেকে অধ্যায়ভিত্তিক কার্ড তৈরি হয়। প্রতিটি টপিকে <b>টিক</b> দিয়ে সম্পন্ন মার্ক করুন। উপরে অধ্যায়, টপিক ও সম্পন্নের সংখ্যা এবং শতকরা রিং দেখায়; প্রতিটি কার্ডে ছোট প্রগ্রেস বার থাকে।</li>
<li><b>🔍 টপিক খুঁজুন</b> বক্সে সার্চ করুন; <b>↕ সব</b> বাটনে সব কার্ড একসাথে খোলা/বন্ধ হয়। বন্ধ করতে <b>✕ বন্ধ</b>, Esc বা ব্যাক।</li>
<li>সিলেবাস ও টিক এই ডিভাইসে সেভ হয়; Cloud Sync-এ লগইন থাকলে ক্লাউডেও যায়।</li>
</ul>
<h3>🃏 ফ্ল্যাশকার্ড ও 🧠 ব্লারটিং</h3>
<ul>
<li>সাইডবারের <b>🃏 ফ্ল্যাশকার্ড</b> বাটনে (পাশে কার্ডের সংখ্যা) গুরুত্বপূর্ণ টার্মিনোলজির কার্ড খোলে। কার্ডের সামনে টার্ম, ক্যাটাগরি ও (থাকলে) প্রশ্নব্যাংকে কতটি প্রশ্নে এসেছে তা দেখায়।</li>
<li>কার্ডে ট্যাপ করলে উল্টে সংজ্ঞা, পয়েন্ট, <b>💡 মনে রাখার কৌশল</b> ও <b>⚡ দ্রুত যাচাই</b> (ছোট MCQ) দেখায়; কার্ডের ফাঁকা জায়গায় ট্যাপ করলে আবার সামনে ফেরে।</li>
<li><b>‹ ›</b> দিয়ে আগের/পরের কার্ড (কীবোর্ডে <b>← →</b>), উল্টাতে <b>Space</b>, বন্ধ করতে <b>Esc</b>।</li>
<li><b>✓ জানি</b> বা <b>↻ আবার দেখব</b> মার্ক করুন। উপরের চিপ (<b>সব / আবার দেখব / জানি</b>) দিয়ে ছেঁকে নিন; উপরে প্রগ্রেস বার ও “আয়ত্তে” সংখ্যা দেখায়।</li>
<li><b>🔀 এলোমেলো করুন</b> কার্ডের ক্রম বদলায়। <b>🗑️ অগ্রগতি মুছুন</b> চাপলে কনফার্ম উইন্ডো আসে; নিশ্চিত করলে মার্কগুলো মুছে যায়।</li>
<li><b>🧠 ব্লারটিং</b> মোড (উপরের মোড বাটনে): টপিক দেখে বই না দেখে নিজে মনে করে লিখুন → <b>👁 Key Points দেখুন</b> (Ctrl+Enter-ও চলে) → যে পয়েন্টগুলো মনে ছিল সেগুলোতে টিক দিন। স্কোর দেখায়; <b>✍️ আবার লিখুন</b> বা <b>পরের টপিক ›</b> চাপুন। এটি শুধু নির্বাচিত কিছু টপিকে চালু। এই মোডে চিপগুলো <b>সব / অসম্পূর্ণ / সম্পূর্ণ</b>।</li>
<li>অগ্রগতি এই ডিভাইসে সেভ হয়; Cloud Sync-এ লগইন থাকলে ক্লাউডেও যায়।</li>
</ul>
<h3>📄 প্রগ্রেস রিপোর্ট (PDF / ছবি)</h3>
<ul>
<li>সাইডবারে <b>📅 \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 progress</b>-এর নিচে <b>📄 প্রগ্রেস রিপোর্ট ডাউনলোড (PDF / ছবি)</b> বাটন আছে।</li>
<li>উইন্ডোতে কত দিনের রিপোর্ট চাই তা বেছে নিন (আজ থেকে শুরু করে ১ থেকে ৭ দিন); নিচে পড়া প্রশ্ন, সেশন ও মোট সময়ের সারাংশ দেখায়। <b>রিপোর্ট তৈরি করুন</b> চাপলে প্রিভিউ আসে।</li>
<li>রিপোর্টে প্রতিদিনের অধ্যায়ভিত্তিক পড়া, শুরু–শেষ ও সময়, এবং স্টার / রিভিশন / দুর্বল অবস্থা থাকে। শুধু <b>Written</b> প্রশ্ন ধরা হয়; স্টার, রিভিশন ও দুর্বল অবস্থা রিপোর্ট তৈরির সময়কার।</li>
<li>তৈরির পর <b>PDF</b> ও <b>ছবি</b> বোতামে শেয়ার বা সেভ করা যায় (ফোনে শেয়ার মেনু, কম্পিউটারে ডাউনলোড); <b>ছবি দেখুন</b> চেপে ছবি দেখাও যায়। রিপোর্ট একাধিক পাতার হতে পারে।</li>
</ul>
<h3>⬅ ব্যাক বাটন ও অ্যাপ বন্ধ</h3>
<ul>
<li>ব্যাক চাপলে আগে সবচেয়ে উপরের খোলা অংশ বন্ধ হয়: কনফার্ম/শেয়ার উইন্ডো, সাইডবার, \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074, সিলেবাস, ফ্ল্যাশকার্ড; MCQ মোডে থাকলে Written-এ ফেরে।</li>
<li>হোমে থাকা অবস্থায় ব্যাক চাপলে “⚠️ সতর্কতা: আপনি কি অ্যাপটি বন্ধ করতে চান?” উইন্ডো আসে। <b>না, থাকব</b> চাপলে অ্যাপেই থাকবেন; <b>হ্যাঁ, বন্ধ করুন</b> চাপলে তবেই বের হবে।</li>
</ul>
<h3>ডেটা কোথায় থাকে?</h3>
<ul>
<li>অগ্রগতি, চিহ্ন ও সেটিং আগে <b>এই ডিভাইসের ব্রাউজারে</b> সেভ হয়। যাচাই করা ইমেইলে লগইন করলে Cloud Sync অন্য ডিভাইসেও আনে (সীমা ও ব্যতিক্রম <b>☁️ Cloud Sync</b> অংশে)। লগইন না করলে অন্য ডিভাইসে যাবে না।</li>
</ul>
<h3>সাধারণ সমস্যা</h3>
<ul>
<li>সময় বা মার্ক উধাও? — ব্রাউজার ডেটা ক্লিয়ার বা প্রাইভেট মোড হলে localStorage মুছে যায়।</li>
<li>উত্তর খোলা আছে কিন্তু সময় বাড়ে না? — ১০ মিনিট ম্যাক্স হলে টাইমার ফ্রিজ থাকে; ↺ দিয়ে রিসেট করুন।</li>
<li>কোনো প্রশ্ন নিজে থেকে রিভিশনে এসেছে? — বেশি সময় লাগায় অটো মার্ক হয়েছে; দরকার না হলে রিভিশন বোতাম চেপে বাতিল করুন।</li>
<li>প্রশ্ন কম দেখাচ্ছে? — স্ট্যাটাস/লেভেল/সার্চে ফিল্টার চালু আছে কিনা দেখুন, বা <b>সব ফিল্টার রিসেট</b> চাপুন।</li>
</ul>`
 },
 en: {
  title: 'App guide / Help',
  html: `
<h3>✨ All features at a glance</h3>
<ol>
<li><b>New:</b> ✍️ Fill in the blanks, ⚖️ Compare cards (details near the end of the guide)</li>
<li><b>✍️ Written</b> — Previous Year &amp; Custom Made</li>
<li><b>📝 MCQ</b> — Previous Year &amp; Custom Made</li>
<li>Mode &amp; part switching (slider, swipe, Previous Year / Custom Made tabs)</li>
<li>Sidebar menu &amp; the three labelled icon buttons (<b>Reset</b>, <b>Clear time</b>, <b>Guide</b>)</li>
<li>Search &amp; #tags</li>
<li>Chapter / level / status filters (separate for each part)</li>
<li>Stars (1–3), read mark &amp; revision</li>
<li>Reading time, the <b>Last Read</b> timestamp &amp; slow questions</li>
<li><b>📤 Share</b> — share or save any answer as an image (PNG) or PDF</li>
<li>Weak topic suggestions</li>
<li>Overall &amp; per-chapter progress bars</li>
<li><b>🕰 \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065</b> — daily progress (by chapter) &amp; today’s log</li>
<li><b>📅 \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 progress</b> — what you read on each of the last 7 days</li>
<li>In-app confirm window before deleting/resetting (reset filters, clear time, logs, flashcard progress, deleting a question)</li>
<li><b>🎨 Theme</b> (11), <b>🌐 Language</b>, <b>🔤 Font</b> (10), <b>🔢 Size</b> (1–5) — one icon row</li>
<li>Admin: Written and MCQ both — add new &amp; update old, MCQ explanation add/update and in-card ✎ edit, JSON export/import, passcode</li>
<li><b>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b> — timed MCQ exam, Life Tokens and reports</li>
<li><b>📚 Syllabus</b> — add your syllabus and tick off topics</li>
<li><b>🃏 \u0046\u006c\u0061\u0073\u0068\u0063\u0061\u0072\u0064\u0073</b> and <b>🧠 Blurting</b> — memorise and self-check key terminology</li>
<li><b>📄 Progress report</b> — last 1–7 days of reading as PDF / image</li>
<li><b>⬅ Back button</b> and the exit confirmation</li>
<li>Where data is stored</li>
</ol>
<p>Each one is explained in detail below.</p>
<h3>What is this app?</h3>
<ul>
<li>An IT job interview Q&amp;A practice book with two modes: <b>✍️ Written</b> (the book) and <b>📝 MCQ</b>.</li>
<li>Filter by chapter, level, status and tags. Reading time, stars, revision and progress are all tracked.</li>
</ul>
<h3>✍️ Written &amp; 📝 MCQ — two modes, two parts each</h3>
<ul>
<li>Tap <b>Written / MCQ</b> on the top slider, or swipe it left/right. With the slider focused, <b>← →</b> also work.</li>
<li>Right below it are two tabs: <b>Previous Year</b> and <b>Custom Made</b>, each with its question count.</li>
<li><b>Written → Previous Year</b> has two sections: <b>Exam Wise</b> (a tiny exam-name tag sits beside each question; tap it to filter by that exam) and <b>Chapter Wise</b> (all earlier written Q&amp;A). Other questions added from Admin appear in <b>Custom Made</b>.</li>
<li><b>MCQ</b>: all earlier MCQs now sit in <b>Custom Made</b>. <b>Previous Year</b> is empty for now.</li>
<li>Each part keeps its own progress, level and status filters; the last part and filters are remembered.</li>
</ul>
<h3>Sidebar menu</h3>
<ul>
<li>Open with the <b>☰</b> button or by swiping right from the left screen edge.</li>
<li>Close by tapping outside, <b>✕</b>, swiping left or pressing <b>Esc</b>. Pressing <b>Enter</b> in the search box also closes it and shows results.</li>
<li>It holds: theme/language/font/size, admin login, search, weak topics, three icon buttons, <b>📝 MCQ practice</b>, <b>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b>, <b>📚 Syllabus</b>, <b>🃏 \u0046\u006c\u0061\u0073\u0068\u0063\u0061\u0072\u0064\u0073</b>, the \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 log, \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 and the <b>📄 Progress report</b> button.</li>
<li><b>Three icon buttons</b> (one row below the search box) — each icon has a small text label so the purpose is clear even if you do not recognise the icon:
<ul>
<li><b>Reset</b> (filter icon) — clears all filters of the current part (asks to confirm).</li>
<li><b>Clear time</b> (clock icon) — removes every stored reading time at once (asks to confirm).</li>
<li><b>Guide</b> (question-mark icon) — opens this app guide.</li>
</ul></li>
<li>In বাংলা the labels read <b>রিসেট</b>, <b>সময় মুছুন</b>, <b>গাইড</b>. The full name also shows on hover/long-press.</li>
</ul>
<h3>Reading questions (Written)</h3>
<ul>
<li><b>Show / hide answer</b> starts the reading timer for that question; hiding stops it. Questions without an answer yet show a “not written yet” note.</li>
<li>You can keep several answers open. Marking one as <b>Read / Revision / Star</b> closes only that one and stops its timer.</li>
<li>Each card shows question number, chapter, level (Easy/Medium/Hard), tag chips, reading time and (if read before) the last read time with a <b>Last Read:</b> label.</li>
<li>All running timers stop automatically when you switch tabs, leave the app or close the page.</li>
</ul>
<h3>📤 Share an answer (image / PDF)</h3>
<ul>
<li>Every Written question that has an answer gets a <b>📤 Share</b> button under its card. MCQ cards have the same button.</li>
<li>It opens a window with a preview of the generated image and two buttons: <b>image</b> and <b>PDF</b>.</li>
<li>The image and PDF always carry the heading <b>Turing IT Job Solution</b> at the very top, then the <b>chapter name</b>, the <b>question title</b> and the <b>answer</b>, and at the bottom the <b>time of sharing</b> (date and time).</li>
<li>For an MCQ the answer area shows the four options (the correct one marked green with a tick), the correct letter and the explanation.</li>
<li>Where the device supports sharing, the buttons read <b>📤 Share image / 📤 Share PDF</b> and open the share sheet (WhatsApp, Messenger, etc.). Otherwise (e.g. on a computer) they read <b>⬇ Save image / ⬇ Save PDF</b> and download the file.</li>
<li><b>In the app:</b> in the newer APK the 📤 button opens the phone’s own share sheet, so you can send the image or PDF to WhatsApp, Messenger, Drive and so on.</li>
<li><b>If sharing/saving does not work inside an older app version (WebView):</b> some apps do not enable the phone’s share sheet or file downloads. Then tap <b>🖼 View image</b> in the window and press-and-hold the picture to save or share it.</li>
<li>The PDF is one long page holding the picture, so its text cannot be selected or copied.</li>
<li>Works offline; no internet needed. Fonts come from your device’s system fonts.</li>
</ul>
<h3>Star, Read &amp; Revision</h3>
<ul>
<li><b>★ Star</b> (card corner): tap for importance 1 → 2 → 3, tap again to clear. 3 = very important.</li>
<li><b>Read</b> marks a question finished (tap again to undo). The progress bars use this.</li>
<li><b>Revision</b> flags a question to review later. A question that takes unusually long is <b>added to revision automatically</b>; if you remove that auto flag it does not come back.</li>
</ul>
<h3>Reading time &amp; weak questions</h3>
<ul>
<li>Time is shown per question (e.g. ⏱ 2m 10s). <b>60% above the average</b> counts as weak; under 70% of the average counts as fast. The card colour reflects this.</li>
<li>Cap is <b>10 minutes</b> — the timer freezes, the card turns red and shows “10m (max)”.</li>
<li>Use <b>↺</b> on a card to clear just that question’s time.</li>
<li><b>Last Read:</b> — in the card’s meta line, the small <b>Last Read:</b> label sits left of the date and time you last read that question. It does not appear for questions not read yet.</li>
<li>The sidebar <b>Clear time</b> (clock icon) button removes every stored time (asks to confirm).</li>
</ul>
<h3>Weak topic suggestions</h3>
<ul>
<li>The sidebar lists <b>⏱ #tag</b> (slow tags) and <b>#tag · N left</b> (tags with unread questions remaining).</li>
<li><b>⏱ Weak questions · N</b> shows only the slow ones. Tapping a tag filters by it.</li>
<li>Until you read some questions it shows “Read some questions first”.</li>
</ul>
<h3>Filters &amp; search (separate per part)</h3>
<ul>
<li>Written has three dropdowns: <b>Chapter</b>, <b>Level</b> (easy/medium/hard) and <b>Status</b> (unread, read, starred, revision, slow…).</li>
<li>MCQ has three too: <b>Chapter</b>, <b>Level</b>, <b>Status</b> (done / pending / starred).</li>
<li>What you pick in Previous Year never mixes with Custom Made; switching tabs restores that tab’s own choices.</li>
<li>The sidebar search looks through questions, tags and answers. Type <b>#tag</b> to search tags only; tapping a tag on a card also filters.</li>
<li>The sidebar <b>Reset</b> (filter icon) button clears all filters of the current part; an in-app confirm window opens first.</li>
</ul>
<h3>Progress bars</h3>
<ul>
<li>Written shows an <b>overall</b> and a <b>chapter</b> bar, counted only within the current part. With no chapter selected, small bars for every chapter appear.</li>
<li>MCQ has its own bars (done MCQs) plus accuracy.</li>
<li>The sidebar has two more kinds of progress — see \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 and \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 below.</li>
</ul>
<h3>🕰 \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 — daily progress &amp; today’s log</h3>
<ul>
<li>At the top: <b>Daily progress (by chapter)</b> — bars showing how many questions of each chapter you read today.</li>
<li>Below it, the log: which question, from when to when, and how long. Change the <b>order</b> (first → last / last → first); the choice is remembered.</li>
<li>After 12:00 AM it resets itself, and the previous day’s read questions are first sent to \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079.</li>
<li><b>⏱ Reset time</b> clears all accumulated reading times. <b>🗑 Reset log</b> clears only today’s log and daily bars. Both open an in-app confirm window: tap <b>Cancel</b> or <b>Remove</b> (tapping outside or Esc cancels).</li>
<li>The device’s local time is used.</li>
</ul>
<h3>📅 \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 progress — last 7 days</h3>
<ul>
<li>Shown below \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065: the 7 days before today, newest first.</li>
<li>Each day shows the date, how many questions were read, a bar, and the question numbers (e.g. <b>Ch12Q3</b> = chapter 12, question 3) — no question titles.</li>
<li>Bar length is relative to your busiest day of the 7.</li>
<li>It fills automatically (at midnight, or when you open the app on a new day). Data older than 7 days drops off.</li>
<li>“Reset log” in \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 does not erase earlier days here.</li>
</ul>
<h3>📝 MCQ practice</h3>
<ul>
<li>Two parts: <b>Previous Year</b> (empty for now) and <b>Custom Made</b> (all earlier MCQs).</li>
<li>Tap an option to answer; right/wrong is shown. <b>Show answer &amp; explanation</b> / <b>Hide answer</b> toggles the explanation. You can star questions too.</li>
<li>Filters: chapter, level, status. Tap <b>More MCQ</b> to load more.</li>
<li>MCQ has its own progress bar and accuracy rate on top.</li><li><b>🎯 Wrong-answer tracking → \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064</b>: with tracking ON, an MCQ where you pick a wrong option is saved to \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 automatically. Re-read only those from the Status filter or the <b>📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064</b> button, pick a sort order, and make a <b>📄 PDF report</b> to save or share. Use <b>✕ Unmark</b> on a card (or <b>Unmark all</b>) to remove them. With tracking OFF everything works as before and \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 stays inactive.</li>
<li>If an MCQ has no explanation yet, opening the answer shows “No explanation added yet.” Line breaks in an explanation are kept.</li>
<li>When logged in as admin, every MCQ card gets an <b>✎ Edit / explanation</b> button.</li>
</ul>
<h3>🎨 Theme, 🌐 Language, 🔤 Font, 🔢 Size</h3>
<ul>
<li>Four dropdowns on one line at the top of the sidebar, identified by icons: 🎨 theme, 🌐 language, 🔤 font, 🔢 size.</li>
<li><b>Themes (11)</b>: Auto, Light, Dark, Ocean, Forest, Sunset plus new Rose, Lilac, Mocha, Amoled, Mint. Auto follows your phone.</li>
<li><b>Language</b>: বাংলা / English.</li>
<li><b>Fonts (10)</b>: System, Noto, Serif, Hind, Mono plus new Mukta, Anek, Baloo, Tiro, Mina. New fonts load when online.</li>
<li><b>Size 1–5</b>: 1 smallest, 2 default, 5 largest.</li>
<li>All choices are remembered.</li>
</ul>
<h3>Admin features</h3>
<ul>
<li>Use <b>Admin login</b> in the sidebar; <b>Logout</b> to leave. The admin panel offers add-new and update-old options for both <b>✍️ Written</b> and <b>📝 MCQ</b>.</li>
<li><b>Add new question &amp; answer</b> — pick <b>Previous Year · Chapter Wise / Exam Wise / Custom Made</b> first, then chapter, question, answer (HTML allowed), level and tags. The part opens after adding.</li>
<li><b>Update old answers</b> — pick <b>Previous Year · Chapter Wise / Exam Wise / Custom Made</b>, then chapter and question, write the answer; <b>Save</b> or <b>Save &amp; next ▶</b>. A “only unanswered” filter exists.</li>
<li><b>📝 MCQ — add new / update old</b> — pick the part, then “➕ Add new MCQ” or an existing one; fill chapter, question, four options, correct answer, level, explanation and save.</li>
<li>Each Written card gets <b>✎ Edit</b> and <b>Delete</b>. Each MCQ card gets <b>✎ Edit / explanation</b>, which changes the question, four options, correct answer, level and explanation in place.</li>
<li><b>📝 MCQ — explanation add / update</b> — pick the part and chapter, read the question with its correct answer and write the explanation; optionally tick “only MCQs without explanation”; press <b>Save</b> or <b>Save &amp; next MCQ ▶</b> (✓ = has explanation, ○ = none). As admin, the <b>✎ Edit / explanation</b> button on an MCQ card edits the question, options and explanation in place.</li>
<li><b>JSON export / import</b> (questions and MCQs), <b>Change passcode</b>, <b>Clear local changes</b>.</li>
<li>Admin changes are saved only on this device/browser. To publish for everyone, replace the server’s questions-py.json, questions-cm.json and mcqs.json with the exported files.</li>
</ul>
<h3>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</h3>
<ul>
<li>Open it from the <b>🎯 \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b> button in the sidebar — a timed MCQ exam to check your preparation. Choose the number of questions (20–50), the chapters and a level (Easy / Medium / Hard), then press <b>▶ Start exam</b>.</li>
<li>Passing earns a <b>🛡 Life Token</b>; results stay in the <b>📋 Reports</b> tab for 30 days. The full rules for marks, time and tokens are in the <b>\u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074</b> part at the very bottom of this guide.</li>
</ul>
<h3>📚 Syllabus</h3>
<ul>
<li>Open it with the <b>📚 Syllabus</b> button in the sidebar. It starts empty; press <b>✎ Edit</b>, type or paste a title, a short description and the syllabus, then <b>💾 Save</b>.</li>
<li>How to write it: put each chapter name on its own line (start it with <b>#</b> or write “Chapter 1: …”), then one topic per line below it. Topics separated by commas are shown as small tags.</li>
<li>Your text turns into one card per chapter. Tick a topic when it is done. The top shows chapters, topics, done count and a percentage ring; every card has its own small progress bar.</li>
<li>Use the <b>🔍 search</b> box to find a topic and <b>↕ All</b> to open/close every card at once. Close with <b>✕</b>, Esc or Back.</li>
<li>The syllabus and your ticks are saved on this device, and also synced when you are signed in to Cloud Sync.</li>
</ul>
<h3>🃏 \u0046\u006c\u0061\u0073\u0068\u0063\u0061\u0072\u0064\u0073 &amp; 🧠 Blurting</h3>
<ul>
<li>The <b>🃏 \u0046\u006c\u0061\u0073\u0068\u0063\u0061\u0072\u0064\u0073</b> button in the sidebar (with the card count beside it) opens key-terminology cards. The front shows the term, its category and, where available, how many question-bank questions it appeared in.</li>
<li>Tap a card to flip it: definition, key points, a <b>💡 memory trick</b> and a <b>⚡ quick check</b> (a small MCQ). Tap the empty area of the card to flip back.</li>
<li>Use <b>‹ ›</b> for the previous/next card (keyboard <b>← →</b>), <b>Space</b> to flip and <b>Esc</b> to close.</li>
<li>Mark a card <b>✓ Know</b> or <b>↻ Review again</b>. The chips at the top (<b>All / Review again / Know</b>) filter the deck, and a progress bar shows how many you have mastered.</li>
<li><b>🔀 Shuffle</b> changes the card order. <b>🗑️ Clear progress</b> opens a confirm window; confirming removes your marks.</li>
<li><b>🧠 Blurting</b> mode (switch at the top): look at the topic, write what you remember without peeking → <b>👁 Show key points</b> (Ctrl+Enter also works) → tick the points you remembered. You get a score; then <b>✍️ Write again</b> or <b>Next topic ›</b>. It is switched on for selected topics only, and the chips become <b>All / Incomplete / Complete</b>.</li>
<li>Progress is saved on this device, and also synced when you are signed in to Cloud Sync.</li>
</ul>
<h3>📄 Progress report (PDF / image)</h3>
<ul>
<li>Under <b>📅 \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 progress</b> in the sidebar there is a <b>📄 Download progress report (PDF / image)</b> button.</li>
<li>In the window pick how many days you want (1 to 7, counting from today); a summary of questions read, sessions and total time is shown. Press the generate button to get a preview.</li>
<li>The report lists, per day, what you read by chapter with start, end and time, plus Star / Revision / Weak status. Only <b>Written</b> questions are included, and the status reflects the moment the report is created.</li>
<li>Afterwards use the <b>PDF</b> and <b>image</b> buttons to share or save (share sheet on phones, download on a computer); <b>View image</b> shows the picture. A report can have several pages.</li>
</ul>
<h3>⬅ Back button &amp; closing the app</h3>
<ul>
<li>Back first closes the topmost open layer: a confirm/share window, the sidebar, \u0053\u0065\u006c\u0066 \u0041\u0073\u0073\u0065\u0073\u0073\u006d\u0065\u006e\u0074, Syllabus or \u0046\u006c\u0061\u0073\u0068\u0063\u0061\u0072\u0064\u0073; in MCQ mode it returns to Written.</li>
<li>Pressing Back on the home screen shows “⚠️ Warning: do you want to close the app?”. <b>No, stay</b> keeps you in the app; the app closes only if you press <b>Yes, close</b>.</li>
</ul>
<h3>Where is data stored?</h3>
<ul>
<li>Progress, marks and settings are saved in <b>this browser</b> first. Signing in with a verified email lets Cloud Sync bring them to other devices (see <b>☁️ Cloud Sync</b> for limits and exceptions). Without signing in they stay on this device.</li>
</ul>
<h3>Common problems</h3>
<ul>
<li>Times or marks vanished? — Clearing browser data or private mode wipes localStorage.</li>
<li>Answer open but time not growing? — The 10-minute cap froze it; reset with ↺.</li>
<li>A question went to Revision by itself? — It took long and was auto-flagged; press the Revision button to remove it.</li>
<li>Fewer questions than expected? — Check status/level/search filters or press <b>Reset all filters</b>.</li>
</ul>`
 }
};
function showHelp(on){
 const pan=$('helpPanel'), body=$('helpBody'), title=$('helpTitle');
 if(!pan)return;
 if(!on){pan.hidden=true;return}
 const h=HELP[LANG]||HELP.bn;
 if(title)title.textContent=h.title;
 if(body)body.innerHTML=h.html;
 pan.hidden=false;
 window.scrollTo(0,0);
 document.body.classList.remove('menu');
}

window.addEventListener('beforeunload',stopAllTimers);window.addEventListener('visibilitychange',()=>{if(document.hidden)stopAllTimers()});
$('resetStudyTime')&&($('resetStudyTime').onclick=()=>{if(!confirm(LANG==='en'?'Reset all accumulated reading times?':'সব প্রশ্নের জমা পড়ার সময় রিসেট করবেন?'))return;Object.keys(openTimers).forEach(k=>delete openTimers[k]);openAnswers.clear();S.time={};S.lastRead={};saveMarks();render();renderRem();});
$('resetRemLogs')&&($('resetRemLogs').onclick=()=>{if(!confirm(LANG==='en'?'Clear today’s \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 logs?':'আজকের \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 লগ মুছে ফেলবেন?'))return;REM={date:localDayKey(),entries:[]};saveRem();renderRem();});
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
/* ---- \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 -> \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 ---- */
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
 var t=$('dtdTitle'),pl=$('dtdPill'),sm=$('dtdSummary');if(t)t.textContent='📅 \u0044\u0061\u0079 \u0074\u006f \u0064\u0061\u0079 progress';if(pl)pl.textContent=en?'7 days':'৭ দিন';if(sm)sm.textContent=(en?'Last 7 days: ':'গত ৭ দিনে: ')+tot+(en?' questions read':'টি প্রশ্ন পড়া হয়েছে');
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
$('resetRemLogs')&&($('resetRemLogs').onclick=function(){appConfirm(LANG==='en'?'Remove today’s \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 logs?':'আজকের \u0052\u0065\u006d\u0069\u006e\u0069\u0073\u0063\u0065 লগ মুছে ফেলবেন?',LANG==='en'?'Remove':'মুছুন',function(){REM={date:localDayKey(),entries:[]};saveRem();renderRem()})});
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

/* ===== MCQ Wrong-answer tracking -> feature ===== */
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
 title:'🎯 Wrong-answer tracking → \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064',hintOn:'ON: MCQs you answer wrongly are saved to \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 automatically.',hintOff:'OFF: practice as usual. \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 stays inactive.',
 view:function(n){return '📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 ('+n+')'},back:'↩ Back to all MCQs',pdf:'📄 PDF report',clear:'Unmark all',opt:'📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064',
 tag:'📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064',un:'✕ Unmark',empty:'No MCQ in \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 yet. With tracking ON, MCQs you answer wrongly will appear here.',
 sort:{'new':'Newest first','old':'Oldest first',ch:'By chapter',easy:'Easy → Hard',hard:'Hard → Easy'},
 clearQ:'Remove every MCQ from \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064?',clearOk:'Unmark all',
 backQ:function(n){return 'Also add the '+n+' MCQs you answered wrongly before to \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064?'},backOk:'Add them',
 mTitle:'\u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 report',scope:'Which questions?',scAll:function(n){return 'All \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 ('+n+')'},scView:function(n){return 'Current part & filters ('+n+')'},
 info:function(n){return n+' MCQs in this report'},none:'No MCQ to include in the report.',gen:'Generated',rTitle:'\u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 report (MCQ)',nq:function(n){return n+' MCQs'},
 sumHd:'Summary',sTotal:'Total MCQs',sCh:'Chapters',sOrd:'Order',right:'Correct',your:'Your answer',exp:'Explanation',added:'Added',ch:'Chapter ',
 note:'Correct answers are green and your wrong answer is red. Built from your \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 list at the time of creating this report.'
}:{
 title:'🎯 Wrong ট্র্যাকিং → \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064',hintOn:'চালু: ভুল উত্তর দাগানো MCQ নিজে থেকে \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064-এ জমা হবে।',hintOff:'বন্ধ: আগের মতোই পড়ুন। \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 সক্রিয় থাকবে না।',
 view:function(n){return '📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 ('+n+')'},back:'↩ সব MCQ-তে ফিরুন',pdf:'📄 PDF রিপোর্ট',clear:'সব আনমার্ক',opt:'📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064',
 tag:'📌 \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064',un:'✕ আনমার্ক',empty:'\u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064-এ এখনো কোনো MCQ নেই। ট্র্যাকিং চালু রেখে ভুল উত্তর দাগালে এখানে জমা হবে।',
 sort:{'new':'সর্বশেষ আগে','old':'পুরাতন আগে',ch:'অধ্যায় অনুযায়ী',easy:'সহজ → কঠিন',hard:'কঠিন → সহজ'},
 clearQ:'\u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 থেকে সব MCQ সরিয়ে ফেলবেন?',clearOk:'সব আনমার্ক',
 backQ:function(n){return 'আগে যে '+n+'টি MCQ-তে ভুল উত্তর দিয়েছিলেন সেগুলোও \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064-এ যোগ করবেন?'},backOk:'যোগ করুন',
 mTitle:'\u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 রিপোর্ট',scope:'কোন প্রশ্নগুলো?',scAll:function(n){return 'সব \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 ('+n+'টি)'},scView:function(n){return 'বর্তমান পার্ট ও ফিল্টার অনুযায়ী ('+n+'টি)'},
 info:function(n){return 'রিপোর্টে '+n+'টি MCQ থাকবে'},none:'রিপোর্টের জন্য কোনো MCQ নেই।',gen:'তৈরির সময়',rTitle:'\u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 রিপোর্ট (MCQ)',nq:function(n){return n+'টি MCQ'},
 sumHd:'সারসংক্ষেপ',sTotal:'মোট MCQ',sCh:'অধ্যায়',sOrd:'ক্রম',right:'সঠিক',your:'আপনার উত্তর',exp:'ব্যাখ্যা',added:'যোগ',ch:'অধ্যায় ',
 note:'সঠিক উত্তর সবুজ ও আপনার ভুল উত্তর লাল রঙে দেখানো হয়েছে। রিপোর্ট তৈরির সময়ের \u004e\u0065\u0078\u0074 \u0052\u0065\u0061\u0064 তালিকা থেকে বানানো।'}}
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
/* ---- feature report (PDF / image), reuses the progress-report page engine ---- */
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
