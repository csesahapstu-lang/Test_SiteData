/* Admin Firestore meter — EXACT (z258): Google Cloud Monitoring-এর
   server count omega /api/quota-usage দিয়ে (console Usage dashboard-এর
   একই metrics)। Firestore read/write খরচ শূন্য; ৫ মিনিট client+server
   cache, Admin Panel খোলা থাকলেই শুধু fetch, কোনো poll নয়।
   Metrics আসতে সর্বোচ্চ ~৪ মিনিট দেরি হতে পারে (Google-এর সীমা)।
   Exact আনা না গেলে (permission/network) কারণ লিখে এই browser-এর
   request-count fallback দেখায় — সেটা আনুমানিক বলে স্পষ্ট লেখা থাকে। */
(function(){try{
 var KEY='turingFsMeter4';try{localStorage.removeItem('turingFsMeter3');localStorage.removeItem('turingFsMeter2');localStorage.removeItem('turingFsMeter1')}catch(e){} var EKEY='turingFsExact1';
 var OMEGA='https://csesahapstu-lang-testsitedata-test-omega.vercel.app/api/quota-usage';
 function quotaDay(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles'}).format(new Date())}catch(e){return new Date().toISOString().slice(0,10)}}
 function load(){try{var o=JSON.parse(localStorage.getItem(KEY)||'{}');if(o.d!==quotaDay())o={d:quotaDay(),r:0,w:0,x:0};return o}catch(e){return{d:quotaDay(),r:0,w:0,x:0}}}
 function classify(u,m,body){
  u=String(u||'');if(u.indexOf('firestore.googleapis.com')<0)return null;
  var p;try{p=new URL(u,location.href).pathname}catch(e){p=u}
  m=(m||'GET').toUpperCase();
  var b='';try{b=typeof body==='string'?body:(body&&body.toString?body.toString():'');try{b=decodeURIComponent(b.replace(/\+/g,' '))}catch(e2){}}catch(e){}
  if(/\/Listen\/channel$/.test(p))return /addTarget/.test(b)?'r':null;
  if(/\/Write\/channel$/.test(p))return (m!=='GET'&&/mutations|\"update\"|\"delete\"|\"create\"/.test(b))?'w':null;
  if(/:(runQuery|runAggregationQuery|batchGet|partitionQuery|listen)$/.test(p))return 'r';
  if(/\/(RunQuery|RunAggregationQuery|BatchGetDocuments|Listen)$/.test(p))return 'r';
  if(/:(commit|batchWrite|write)$/.test(p)||/\/(Commit|BatchWrite|Write)$/.test(p))return 'w';
  if(/:(beginTransaction|rollback)$/.test(p))return null;
  if(/\/documents(\/|$)/.test(p)){
   if(m==='GET')return 'r';if(m==='DELETE')return 'x';
   if(m==='POST'||m==='PATCH'||m==='PUT')return 'w';}
  return null;
 }
 var seen={};
 function dataOff(){try{return localStorage.getItem('turingAdminDataLoadOff')==='1'&&localStorage.getItem('turingAdminDataLoadOffAdmin')==='1'}catch(e){return false}}
 function bump(u,m,body){
  if(dataOff())return;
  if(window.QuotaOptionsGuard&&QuotaOptionsGuard.blocking&&QuotaOptionsGuard.blocking())return;
  var k=classify(u,m,body);if(!k)return;
  var sig=k+'|'+String(u).split('?')[0]+'|'+String(body||'').slice(0,400);
  var now=Date.now();if(seen[sig]&&now-seen[sig]<120000)return;seen[sig]=now;
  var o=load();o[k]++;
  try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}render();
 }
 var of=window.fetch;
 if(of&&!window.__rmHook){window.__rmHook=1;window.fetch=function(a,b){bump(a&&(a.url||a),(b&&b.method)||(a&&a.method),b&&b.body);return of.apply(this,arguments)}}
 try{
  var XO=XMLHttpRequest.prototype.open,XS=XMLHttpRequest.prototype.send;
  if(!window.__rmXhr){window.__rmXhr=1;
   XMLHttpRequest.prototype.open=function(m,url){this.__qmM=m;this.__qmU=url;return XO.apply(this,arguments)};
   XMLHttpRequest.prototype.send=function(body){bump(this.__qmU,this.__qmM,body);return XS.apply(this,arguments)};
  }
 }catch(e){}
 function line(label,n,lim){var p=Math.min(100,Math.round(n/lim*100));return label+' '+n.toLocaleString()+'/'+lim.toLocaleString()+' ('+p+'%)'+(p>=90?' 🔴':p>=70?' 🟠':'')}
 function exactCache(){try{return JSON.parse(localStorage.getItem(EKEY)||'null')}catch(e){return null}}
 var fetching=false,lastTry=0,exactErr='';
 function fetchExact(){
  var c=exactCache();
  if(c&&Date.now()-c.t<5*60*1000)return;
  if(fetching||Date.now()-lastTry<60*1000)return;
  var C=window.ITQA_CLOUD;
  if(!C||!C.user||!C.user.getIdToken)return;
  fetching=true;lastTry=Date.now();
  var tokP=Promise.race([C.user.getIdToken(),new Promise(function(_,rej){setTimeout(function(){rej(new Error('token timeout'))},10000)})]);
  tokP.then(function(tok){
   return of(OMEGA,{method:'POST',headers:{'Content-Type':'text/plain'},
    body:JSON.stringify({action:'usage',idToken:tok})});
  }).then(function(r){return r.json()}).then(function(j){
   fetching=false;
   if(j&&j.ok){
    exactErr='';
    try{localStorage.setItem(EKEY,JSON.stringify({t:Date.now(),read:j.read,write:j.write,del:j.del,asOf:j.asOf}))}catch(e){}
   }else{
    var rawErr=(j&&j.error)||'exact usage আনা যায়নি';
    exactErr=/billing/i.test(rawErr)?'Google billing চালু নেই — exact সংখ্যা Firebase console-এ দেখা যাবে'
      :/permission|403/i.test(rawErr)?'Monitoring permission বাকি'
      :String(rawErr).slice(0,90);
   }
   render();
  }).catch(function(e){fetching=false;exactErr='exact usage আনা যায়নি (network)';render()});
 }
 function render(){var host=document.querySelector('.apov');if(!host)return;var el=document.getElementById('readMeter');
  if(!el){el=document.createElement('div');el.id='readMeter';el.style.cssText='margin:8px;padding:10px;border-radius:10px;background:#10162e;color:#e8ecff;font-size:14px;line-height:1.7';host.insertBefore(el,host.firstChild)}
  fetchExact();
  var c=exactCache();
  if(c&&Date.now()-c.t<30*60*1000){
   var when='';try{when=new Date(c.asOf).toLocaleTimeString('bn-BD',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit'})}catch(e){}
   el.textContent='📊 Firestore exact (Google server count, সব device মিলিয়ে) · '+line('Read',c.read,50000)+' · '+line('Write',c.write,20000)+' · '+line('Delete',c.del,20000)+' · Reset দুপুর ~২টা (ঢাকা)'+(when?' · হিসাব '+when+' পর্যন্ত (আসতে ~৪ মিনিট দেরি হতে পারে)':'');
   return;
  }
  var o=load();
  el.textContent='📊 Firestore request (আনুমানিক fallback, এই browser) · '+line('Read',o.r,50000)+' · '+line('Write',o.w,20000)+' · '+line('Delete',o.x,20000)+' · Reset দুপুর ~২টা (ঢাকা)'+(exactErr?' · ⚠️ Exact আসেনি: '+exactErr:' · Exact আসছে…');}
 setInterval(render,3000);
 window.__quotaMeterClassify=classify;
}catch(e){}})();
