/* Admin device binding (main z233, from test z337) — Admin Panel সর্বোচ্চ ২টা bound device-এ
   খুলবে। Device add/remove দুটোতেই মেইল OTP। Server-verified
   (omega /api/admin-device, text/plain body-token — delete-PIN pattern)।
   Admin-only: user Guide-এ নেই, Admin Panel search-এ "device binding"। */
(function(){
'use strict';
if(window.__adminDevice)return; window.__adminDevice=true;
var URL_='https://csesahapstu-lang-testsitedata-test-omega.vercel.app/api/admin-device';
var state={checked:false,known:false,trusted:false,count:0,max:2,devices:[],log:[],error:'',lockUntil:0};
var checking=false,busy=false,checkStage='',checkT0=0,checkLog=[],suppressed=false,explicitOpen=false,panelWasVisible=false,mode='add',removeSlot=0,lastPanelCheck=0;
/* z251 quota: আগে admin session থাকলেই প্রতি ২০ সেকেন্ডে server check
   যেত, প্রতিটা ১টা Firestore read — এক tab-এই ঘণ্টায় ১৮০ read।
   এখন ফলাফল cache হয় (sessionStorage, ৫ মিনিট), panel খোলা থাকলে
   সর্বোচ্চ ১ মিনিটে একবার, panel বন্ধ থাকলে ৫ মিনিটে একবার, tab
   লুকানো থাকলে একদম নয়। Quota শেষ (429) হলে auto-check ৩০ মিনিট
   থেমে থাকে, শুধু হাতে 'আবার চেষ্টা' চাপলে যায়। */
var lastCheckAt=0,quotaBackoffUntil=0,quotaDead=false;
try{
  var cachedStatus=JSON.parse(sessionStorage.getItem('adminDeviceStatus')||'null');
  if(cachedStatus&&Date.now()-cachedStatus.t<300000){
    state.checked=true;state.known=true;state.trusted=!!cachedStatus.trusted;
    state.count=cachedStatus.count||0;state.max=cachedStatus.max||2;
    /* z337: পুরনো cache-এ unbound অবস্থায় device list থাকলেও দেখানো নয় */
    state.devices=state.trusted?(cachedStatus.devices||[]):[];
    state.log=state.trusted?(cachedStatus.log||[]):[];
    state.lockUntil=cachedStatus.lockUntil||0;lastCheckAt=cachedStatus.t;
  }
}catch(e){}
function esc(s){return String(s==null?'':s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function isAdmin(){
  var C=window.ITQA_CLOUD,adm=(window.ITQA_ADMINS||[]).map(function(x){return String(x).toLowerCase()});
  return !!(C&&C.ready&&C.email&&adm.indexOf(String(C.email).toLowerCase())>=0);
}
/* z234 (SUBRATA-র স্পষ্ট নির্দেশ 2026-12-28): সাময়িকভাবে main device
   binding বন্ধ — এই ফোন থেকে Admin Panel-এ ঢুকে code-key.json ইত্যাদি
   download করার জন্য। Binding section/data/server একদম অক্ষত; আবার
   চালু করতে শুধু এই flag false করে push, অথবা z233-তে revert।
   Admin email চেনা আগের মতোই; normal user Admin পাবে না। */
var BINDING_TEMP_OFF=false;
function bindingOff(){return BINDING_TEMP_OFF===true}
/* z240: bound থাকলেও "bound নেই" — কারণ device id শুধু localStorage-এ
   ছিল, logout-এ localStorage মুছলে নতুন id তৈরি হয়ে server চিনত না।
   এখন id তিন জায়গায় থাকে: localStorage + cookie + IndexedDB।
   Logout localStorage মুছলেও cookie/IndexedDB থেকে আসল id ফিরে আসে
   এবং তিন জায়গাতেই আবার লেখা হয়। নতুন id তৈরি হয় শুধু তিন
   জায়গাতেই না থাকলে (আগে IndexedDB পর্যন্ত দেখে নেওয়া হয়)। */
var DID_KEY='turingAdminDeviceId',cachedId='',idReady=null;
function idOk(v){return !!v&&String(v).length>=16&&String(v).length<=128}
function idFromCookie(){
  try{
    var m=document.cookie.match(/(?:^|;\s*)turingAdminDeviceId=([^;]+)/);
    return m?decodeURIComponent(m[1]):'';
  }catch(e){return ''}
}
function mirrorId(v){
  cachedId=v;
  try{localStorage.setItem(DID_KEY,v)}catch(e){}
  try{document.cookie=DID_KEY+'='+encodeURIComponent(v)
    +'; max-age=31536000; path=/; SameSite=Lax'
    +(location.protocol==='https:'?'; Secure':'');}catch(e){}
  idbSet(v);
}
function idbOpen(){
  return new Promise(function(res){
    try{
      var r=indexedDB.open('turingAdminDevice',1);
      r.onupgradeneeded=function(){try{r.result.createObjectStore('kv')}catch(e){}};
      r.onsuccess=function(){res(r.result)};
      r.onerror=function(){res(null)};
      setTimeout(function(){res(null)},3000);
    }catch(e){res(null)}
  });
}
function idbGet(){
  return idbOpen().then(function(db){
    if(!db)return '';
    return new Promise(function(res){
      try{
        var rq=db.transaction('kv','readonly').objectStore('kv').get(DID_KEY);
        rq.onsuccess=function(){res(rq.result||'')};
        rq.onerror=function(){res('')};
        setTimeout(function(){res('')},3000);
      }catch(e){res('')}
    });
  });
}
function idbSet(v){
  idbOpen().then(function(db){
    if(!db)return;
    try{db.transaction('kv','readwrite').objectStore('kv').put(v,DID_KEY)}catch(e){}
  });
}
function ensureDeviceId(){
  if(cachedId)return Promise.resolve(cachedId);
  if(idReady)return idReady;
  var v='';
  try{v=localStorage.getItem(DID_KEY)||''}catch(e){}
  if(!idOk(v))v=idFromCookie();
  if(idOk(v)){mirrorId(v);return Promise.resolve(v)}
  idReady=idbGet().then(function(iv){
    idReady=null;
    if(idOk(iv)){mirrorId(iv);return iv}
    var nv='dev-'+Date.now().toString(36)+'-'
      +Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
    mirrorId(nv);return nv;
  });
  return idReady;
}
function deviceId(){return cachedId}
function deviceLabel(){
  var ua=navigator.userAgent||'';
  var browser=/Edg\//.test(ua)?'Edge':/OPR\//.test(ua)?'Opera'
    :/SamsungBrowser\//.test(ua)?'Samsung Internet'
    :/Firefox\//.test(ua)?'Firefox'
    :/Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'Browser';
  try{
    var brands=(navigator.userAgentData&&navigator.userAgentData.brands)||[];
    for(var i=0;i<brands.length;i++){
      if(/Brave/i.test(brands[i].brand))browser='Brave';
      else if(/Microsoft Edge/i.test(brands[i].brand))browser='Edge';
      else if(/Opera/i.test(brands[i].brand))browser='Opera';
    }
  }catch(e){}
  var os=/Android/i.test(ua)?'Android':/iPhone/i.test(ua)?'iPhone'
    :/iPad/i.test(ua)?'iPad':/Windows/i.test(ua)?'Windows'
    :/Macintosh|Mac OS/i.test(ua)?'Mac':/Linux/i.test(ua)?'Linux':'';
  return (os?browser+' · '+os:browser).slice(0,80);
}
/* z241: পুরনো raw label (যেমন 'Linux armv81 Android 10 K') দেখানোর
   সময় মানুষের পড়ার মতো করা — browser জানা না থাকলে শুধু OS। */
function prettyLabel(label){
  var s=String(label||'').trim();
  if(!s)return 'Device';
  var browser=/Brave/i.test(s)?'Brave':/Edge/i.test(s)?'Edge'
    :/Opera/i.test(s)?'Opera':/Samsung/i.test(s)?'Samsung Internet'
    :/Firefox/i.test(s)?'Firefox':/Chrome/i.test(s)?'Chrome'
    :/Safari/i.test(s)?'Safari':'';
  var os=/Android/i.test(s)?'Android':/iPhone/i.test(s)?'iPhone'
    :/iPad/i.test(s)?'iPad':/Windows/i.test(s)?'Windows'
    :/Mac/i.test(s)?'Mac':/Linux/i.test(s)?'Linux':'';
  if(browser&&os)return browser+' · '+os;
  if(browser)return browser;
  if(os)return os+' device';
  return s.slice(0,80);
}
function dhakaTime(ts){
  if(!ts)return '';
  try{return new Date(ts).toLocaleString('bn-BD',{timeZone:'Asia/Dhaka',
    day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});}
  catch(e){return new Date(ts).toLocaleString('bn-BD');}
}
/* z235: delete-PIN-এর proven pattern — একটাই attempt, 45s timeout।
   z234-এর 7s+retry তাঁর phone-এ দুবারই abort করেছে (15s screenshot):
   server-এর বৈধ authenticated পথ (cold start+service-token+firestore
   read, তারপর mail+write) 7s ছাড়াতে পারে, client আগেই কেটে দিত। */

/* z236: Brave-এ fetch TypeError (response আসার আগেই reject) — CORS
   header delete-PIN-এর সঙ্গে identical প্রমাণিত, তাই transport fallback:
   fetch -> XMLHttpRequest -> hidden form POST (iframe, CORS-read লাগে না)।
   Form-এ payload field-এ JSON যায় (simple request, preflight নেই)। */
function parseResp(status,t){
  var j=null;try{j=JSON.parse(t)}catch(e){}
  if(status<200||status>=300){
    /* z251: quota শেষ হলে কাঁচা stage/api নয়, পরিষ্কার বাংলা বার্তাই যাবে */
    if(j&&j.quota){var qe=new Error(j.error);qe.quota=true;qe.resetAt=j.resetAt||0;throw qe}
    throw new Error(((j&&j.error)||('server HTTP '+status))
      +((j&&j.stage)?' [ধাপ: '+j.stage+']':'')+((j&&j.api)?' ['+j.api+']':''));
  }
  return j||{};
}
function netErr(err){var e=new Error('server-এ পৌঁছানো যায়নি ('+((err&&err.name)||'network')
  +((err&&err.message)?': '+err.message:'')+')');e.network=true;return e}
function fetchOnce(body,tmo){
  var ctl=('AbortController' in window)?new AbortController():null;
  var timer=ctl?setTimeout(function(){try{ctl.abort()}catch(e){}},tmo||45000):null;
  var opts={method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(body)};
  if(ctl)opts.signal=ctl.signal;
  return fetch(URL_,opts).then(function(r){
    if(timer)clearTimeout(timer);
    return r.text().then(function(t){return parseResp(r.status,t)});
  },function(err){if(timer)clearTimeout(timer);throw netErr(err)});
}
function xhrOnce(body,tmo){
  return new Promise(function(res,rej){
    var x=new XMLHttpRequest();
    x.open('POST',URL_,true);
    x.setRequestHeader('Content-Type','text/plain');
    x.timeout=tmo||45000;
    x.onload=function(){try{res(parseResp(x.status,x.responseText||''))}catch(e){rej(e)}};
    x.onerror=function(){rej(netErr(new Error('XHR network error')))};
    x.ontimeout=function(){var e=netErr(new Error('XHR timeout'));e.name='AbortError';rej(e)};
    x.send(JSON.stringify(body));
  });
}
function formOnce(body){
  return new Promise(function(res){
    var name='adForm'+Date.now();
    var ifr=document.createElement('iframe');ifr.name=name;ifr.style.display='none';
    var form=document.createElement('form');
    form.method='POST';form.action=URL_;form.target=name;
    form.enctype='application/x-www-form-urlencoded';form.style.display='none';
    var inp=document.createElement('input');inp.type='hidden';inp.name='payload';
    inp.value=JSON.stringify(body);form.appendChild(inp);
    var done=false;
    function finish(){if(done)return;done=true;
      setTimeout(function(){try{form.remove();ifr.remove()}catch(e){}},500);
      res({ok:true,sent:true,viaForm:true});}
    ifr.onload=function(){if(form.dataset.sent)finish()};
    document.body.appendChild(ifr);document.body.appendChild(form);
    form.dataset.sent='1';form.submit();
    setTimeout(finish,25000);
  });
}
function transport(body,allowForm,tmo){
  return fetchOnce(body,tmo).catch(function(e){
    if(!e.network)throw e;
    checkLog.push('fetch: '+e.message);
    return xhrOnce(body,tmo).catch(function(e2){
      checkLog.push('XHR: '+e2.message);
      if(!e2.network||!allowForm)throw e2;
      return formOnce(body);
    });
  });
}
/* z237: প্রথম attempt-এ TypeError (33s) তারপর retry-তে 2s-এ সফল —
   cold omega function + প্রথম authenticated পথই ধীর। দুটো ব্যবস্থা:
   ১) binding screen/Admin Panel খুললেই unauthenticated ping দিয়ে
      function + service-token cache আগেই warm (OTP side-effect নেই);
   ২) send-এ network error হলে একই requestId দিয়ে ভেতরে একবার
      auto-retry — server requestId dedupe করে, double OTP যাবে না। */
var lastWarm=0;
function warmup(){
  if(bindingOff())return;
  var now=Date.now();
  if(now-lastWarm<60000)return; lastWarm=now;
  var ping={action:'ping'};
  try{fetch(URL_,{method:'POST',headers:{'Content-Type':'text/plain'},
    body:JSON.stringify(ping)}).then(function(r){if(!r.ok)throw new Error('ping')})
    .catch(function(){try{var x=new XMLHttpRequest();x.open('POST',URL_,true);
      x.setRequestHeader('Content-Type','text/plain');x.timeout=15000;
      x.send(JSON.stringify(ping));}catch(e){}});}catch(e){}
}
function transportRetry(body,allowForm,tmo){
  return transport(body,allowForm,tmo).catch(function(e){
    if(!e.network)throw e;
    return new Promise(function(r){setTimeout(r,1500)}).then(function(){
      return transport(body,allowForm,tmo);
    });
  });
}

function call(action,extra){
  if(bindingOff())return Promise.reject(new Error('Device binding সাময়িকভাবে বন্ধ আছে।'));
  var C=window.ITQA_CLOUD;
  if(!C||!C.user||!C.user.getIdToken)return Promise.reject(new Error('login পাওয়া যায়নি — আবার login করুন।'));
  if(action==='check'){checkStage='login token আনা হচ্ছে';}
  var tokP=Promise.race([C.user.getIdToken(),new Promise(function(_,rej){
    setTimeout(function(){rej(new Error('login token আনতে দেরি হচ্ছে (10s timeout) — internet দেখে আবার চাপুন।'))},10000);})]);
  return Promise.all([tokP,ensureDeviceId()]).then(function(pr){
    var tok=pr[0];
    var body={action:action,idToken:tok,deviceId:pr[1],deviceLabel:deviceLabel()};
    if(extra)for(var k in extra)body[k]=extra[k];
    if(action==='check')checkStage='server-এ যাচাই পাঠানো হচ্ছে (fetch/XHR)';
    if(action==='send')return transportRetry(body,true);
    if(action==='verify')return transport(body,true);
    /* z263: check-এও send-এর মতো retry — Brave-এ fetch+XHR দুটোই
       network error দিলে (18:14 screenshot) আগে সরাসরি fail হতো, retry/
       form fallback ছিল না। এখন: retry, তাতেও network fail হলে form
       POST দিয়ে server warm করে আবার readable check (form-এর response
       পড়া যায় না, তাই form শুধু warm-এর জন্য; বাড়তি server read
       শুধু এই failure পথেই, সর্বোচ্চ ১টা)। */
    return transportRetry(body,false,20000).catch(function(e){
      if(!e.network)throw e;
      checkStage='form পথে server warm করে আবার যাচাই';
      return Promise.race([formOnce(body),
        new Promise(function(r){setTimeout(r,8000)})])
        .then(function(){return transportRetry(body,false,20000)});
    });
  });
}
function applyStatus(j){
  state.checked=true;state.known=true;state.error='';
  state.trusted=!!j.trusted;state.count=j.count||0;state.max=j.max||2;
  /* z337: unbound হলে server পাঠালেও list/history রাখা/দেখানো নয় */
  state.devices=state.trusted?(j.devices||[]):[];
  state.log=state.trusted?(j.log||[]):[];
  state.lockUntil=j.lockUntil||0;
  lastCheckAt=Date.now();quotaBackoffUntil=0;
  try{sessionStorage.setItem('adminDeviceStatus',JSON.stringify({t:lastCheckAt,
    trusted:state.trusted,count:state.count,max:state.max,
    devices:state.devices,log:state.log,lockUntil:state.lockUntil}));}catch(e){}
}
var loggingOut=false;
function forceLogout(){
  if(bindingOff())return;
  if(loggingOut)return;loggingOut=true;
  draw('⛔ ২টা device ইতিমধ্যে bound। এই device bound নয় — শুধু ID/password দিয়ে Admin Panel খুলবে না। এই session logout হচ্ছে…',true,false);
  setTimeout(function(){
    var els=document.querySelectorAll('button,a,[role="button"]');
    for(var i=0;i<els.length;i++){
      var t=(els[i].textContent||'').trim();
      if(t==='লগআউট'||t==='Logout'||t==='Log out'){els[i].click();return}
    }
    try{Object.keys(localStorage).forEach(function(k){
      if(k.indexOf('firebase')>=0)localStorage.removeItem(k)});}catch(e){}
    try{indexedDB.deleteDatabase('firebaseLocalStorageDb');}catch(e){}
    setTimeout(function(){location.reload()},600);
  },2500);
}
function checkStatusText(){
  var sec=checkT0?Math.round((Date.now()-checkT0)/1000):0;
  return '⏳ যাচাই হচ্ছে… ধাপ: '+(checkStage||'শুরু')+' · '+sec+'s'
    +' · Data '+(window.QuotaOptionsGuard&&window.QuotaOptionsGuard.off()?'OFF':'ON')
    +' · z233';
}
function check(force){
  if(bindingOff()){hide();return Promise.resolve()}
  if(checking||busy){
    var ov0=document.getElementById('adminDeviceRoot');
    if(ov0&&ov0.style.display!=='none')draw(checkStatusText(),false,explicitOpen);
    return Promise.resolve();
  }
  if(!isAdmin()){
    state.checked=true;state.error='ধাপ: login যাচাই — admin login পাওয়া যায়নি (session শেষ হতে পারে)। আবার login করে চেষ্টা করুন। [z233]';
    return Promise.resolve();
  }
  /* z260 audit: Data OFF থাকলে idle binding check server-এ যাবে না
     (আগে panel খোলা থাকলে প্রতি ৬০s-এ ১ server Firestore read হতো)।
     Explicit OTP send/verify আগের মতোই চলবে। */
  if(!force&&window.QuotaOptionsGuard&&window.QuotaOptionsGuard.off())return Promise.resolve();
  if(quotaDead&&!force)return Promise.resolve();
  if(window.QuotaOptionsGuard&&window.QuotaOptionsGuard.quotaDead()&&!force){quotaDead=true;hide();return Promise.resolve()}
  var nowMs=Date.now();
  if(!force){
    if(nowMs<quotaBackoffUntil)return Promise.resolve();
    if(document.hidden)return Promise.resolve();
    var ttl=adminPanelVisible()?60000:300000;
    if(state.checked&&nowMs-lastCheckAt<ttl)return Promise.resolve();
  }
  checking=true;checkT0=Date.now();checkLog=[];checkStage='শুরু';
  var ov1=document.getElementById('adminDeviceRoot');
  if(ov1&&ov1.style.display!=='none'&&ov1.innerHTML)draw(checkStatusText(),false,explicitOpen);
  var tick=setInterval(function(){
    var el=document.querySelector('#adminDeviceRoot [data-ad-status]');
    if(el&&checking)el.textContent=checkStatusText();
  },1000);
  return call('check').then(function(j){clearInterval(tick);applyStatus(j);checking=false;
    if(!state.trusted&&state.count>=state.max){forceLogout();return}
    render();},
    function(e){clearInterval(tick);checking=false;state.checked=true;
      state.error='ধাপ: '+(checkStage||'server যাচাই')+' — '+(e.message||String(e))
        +' · সময় '+Math.round((Date.now()-checkT0)/1000)+'s'
        +' · Data '+(window.QuotaOptionsGuard&&window.QuotaOptionsGuard.off()?'OFF':'ON')
        +(checkLog.length?' · চেষ্টা: '+checkLog.slice(-3).join(' | '):'')
        +' [z233]';
      if(e.quota){quotaBackoffUntil=Date.now()+1800000;quotaDead=true;
        if(window.QuotaOptionsGuard)window.QuotaOptionsGuard.markQuotaDead(quotaBackoffUntil);
        hide();render();return}
      /* z240: check fail হলে "bound নেই" বলা যাবে না — জানা নেই, সেটাই বলবে */
      var ov=document.getElementById('adminDeviceRoot');
      if((ov&&ov.style.display!=='none')||adminPanelVisible())draw('',true,explicitOpen);
      render();});
}
/* Admin Panel খোলা আছে কিনা: module-registry-র findSearch-এর মতোই
   search input + ancestor-এ System/Content category লেখা */
function adminPanelVisible(){
  var inputs=document.querySelectorAll('input[type="search"],input[type="text"],input:not([type])');
  for(var i=0;i<inputs.length;i++){
    var inp=inputs[i];
    if(!inp.getClientRects||!inp.getClientRects().length)continue;
    var node=inp;
    for(var d=0;d<8&&node;d++){
      node=node.parentElement;if(!node)break;
      var txt=node.textContent||'';
      if(txt.length<4000&&txt.indexOf('System')>=0&&txt.indexOf('Content')>=0)return true;
    }
  }
  return false;
}
function overlay(){
  var ov=document.getElementById('adminDeviceRoot');
  if(!ov){
    ov=document.createElement('div');ov.id='adminDeviceRoot';
    ov.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#050814;'
      +'color:#f3ead2;overflow:auto;padding:20px 16px;box-sizing:border-box;'
      +'font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif';
    document.body.appendChild(ov);
  }
  return ov;
}
function btn(label,id,primary){
  return '<button type="button" id="'+id+'" style="display:block;width:100%;margin:10px 0;padding:13px;'
    +'border-radius:12px;border:1px solid '+(primary?'#d4af37':'#556')+';cursor:pointer;font-size:16px;'
    +'background:'+(primary?'#d4af37':'transparent')+';color:'+(primary?'#14100a':'#f3ead2')+'">'+esc(label)+'</button>';
}
function devicesHtml(){
  var canRemove=state.trusted;/* z337: remove শুধু bound device থেকে */
  if(!state.devices.length)return '<p>এখনো কোনো device bound নেই।</p>';
  return state.devices.map(function(d){
    var when=dhakaTime(d.at),seen=dhakaTime(d.lastSeen);
    return '<div style="border:1px solid #445;border-radius:12px;padding:12px;margin:10px 0">'
      +'<b>Device '+d.slot+'</b>'+(d.current?' (এই device)':'')+'<br>'+esc(d.label)
      +(d.browserLabel&&d.browserLabel!==d.label?'<br><small>'+esc(d.browserLabel)+'</small>':'')
      +'<br><small>Bound: '+(when?esc(when)+' (ঢাকা)':'সময় জানা নেই')+'</small>'
      +'<br><small>শেষ দেখা: '+(seen?esc(seen)+' (ঢাকা)':'জানা নেই')+'</small>'
      +(!d.current&&state.devices.length>1?'<br><small>৯০ দিন ব্যবহার না হলে এই binding নিজে থেকে উঠে যাবে (history-তে উঠবে)।</small>':'')
      +(state.trusted?btn('✏️ এই device-এর নাম বদলান','adRename'+d.slot,false):'')
      +(canRemove?btn('🗑 এই binding remove করুন (OTP লাগবে)','adRemove'+d.slot,false):'')+'</div>';
  }).join('');
}
var LOG_LABEL={bind:'✅ Device bound',rebind:'🔁 আবার bound (পুরনো slot বদল)',
  remove:'🗑 Binding remove',otp_sent:'📧 OTP পাঠানো হয়েছে',
  otp_failed:'⚠️ OTP ব্যর্থ',unbound:'⛔ Bound নয় এমন device থেকে চেষ্টা',
  auto_logout:'🚪 Auto-logout (bound নয়)',
  bind_alert:'📧 Bind alert মেইল গেছে',bind_alert_failed:'⚠️ Bind alert মেইল যায়নি',
  rename:'✏️ Device-এর নাম বদল',auto_remove:'🧹 ৯০ দিন অব্যবহৃত — binding auto-remove',
  lock:'🔒 সন্দেহজনক চেষ্টায় সাময়িক lock'};
function logHtml(){
  if(!state.log||!state.log.length)
    return '<h3 style="margin:18px 0 6px">📜 Binding history</h3>'
      +'<p><small>এখনো কোনো history নেই।</small></p>';
  return '<h3 style="margin:18px 0 6px">📜 Binding history</h3>'
    +state.log.slice(0,30).map(function(e){
      var when=dhakaTime(e.t);
      return '<div style="border-bottom:1px solid #334;padding:8px 0">'
        +esc(LOG_LABEL[e.ev]||e.ev)
        +(e.slot?' · Device '+e.slot:'')
        +'<br><small>'+esc(prettyLabel(e.label))+' · '
        +(when?esc(when)+' (ঢাকা)':'সময় জানা নেই')+'</small></div>';
    }).join('')
    +btn('⬇️ Binding history export (JSON file)','adExport',false);
}
function draw(msg,isErr,showPanel){
  warmup();
  var ov=overlay();ov.style.display='block';
  var full=state.known&&state.count>=state.max&&!state.trusted;
  ov.innerHTML='<div style="max-width:520px;margin:24px auto">'
    +'<h2 style="margin:0 0 8px">🔐 Admin device binding</h2>'
    +'<p>'+(!state.known
      ?'এই device bound কিনা যাচাই করা যায়নি — নিচে আবার চেষ্টা করুন।'
      :state.trusted
      ?'এই device bound আছে ('+state.count+'/'+state.max+')।'
      :'এই browser-টা bound হিসেবে চেনা যাচ্ছে না। Admin Panel খুলতে মেইল OTP দিয়ে এই device যোগ করুন (সর্বোচ্চ '+state.max+'টা device)।')
    +'</p>'
    +(state.known&&!state.trusted&&state.count>0
      ?'<p><small>আগে এই device-ই bound করে থাকলে: অন্য browser-এ খুললে বা browser-এর storage মুছে গেলে এমন দেখায়। '
        +'একই device থেকে আবার OTP দিয়ে যোগ করলে পুরনো slot-টাই বদলে যাবে — নতুন slot খরচ হবে না।</small></p>':'')
    +(state.lockUntil&&state.lockUntil>Date.now()&&!state.trusted
      ?'<p style="color:#f87171">🔒 সন্দেহজনক চেষ্টার জন্য OTP পথ সাময়িক lock। Unlock হবে '+esc(dhakaTime(state.lockUntil))+' (ঢাকা)। Bound device থেকে ঢুকতে বাধা নেই।</p>':'')
    +(full?'<p style="color:#fbbf24">ইতিমধ্যে '+state.max+'টা device bound আছে। নতুন device যোগ করতে bound device থেকে আগে একটা binding remove করুন।</p>':'')
    +(state.known&&state.trusted?devicesHtml():'')
    +(state.known&&!state.trusted&&state.count<state.max?btn('📧 মেইলে OTP পাঠান (device যোগ)','adSendAdd',true):'')
    +(!state.known?btn('↻ আবার চেষ্টা','adRetry',true):'')
    +'<div id="adOtpBox" style="display:none">'
    +'<label style="display:block;margin:12px 0 6px">মেইলে পাঠানো ৬ সংখ্যার OTP</label>'
    +'<input id="adOtp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" '
    +'style="width:100%;box-sizing:border-box;padding:13px;border-radius:12px;border:1px solid #556;'
    +'background:#0b1020;color:#f3ead2;font-size:20px;letter-spacing:4px;text-align:center">'
    +btn('✅ OTP যাচাই করুন','adVerify',true)+'</div>'
    +(msg?'<p data-ad-status="1" style="color:'+(isErr?'#f87171':'#4ade80')+'">'+esc(msg)+'</p>'
      :(checking?'<p data-ad-status="1" style="color:#fbbf24">'+esc(checkStatusText())+'</p>':''))
    +(!msg&&state.error?'<p style="color:#f87171">'+esc(state.error)+'</p>'
      +(state.known?btn('↻ আবার চেষ্টা','adRetry',false):''):'')
    +(showPanel||state.trusted?btn('✕ বন্ধ করুন','adClose',false)
      :btn('Admin Panel ছাড়া সাইট ব্যবহার করুন','adLater',false))
    +(state.known&&state.trusted?logHtml():'')
    +'<p><small>OTP প্রাইমারি মেইলে যাবে, ১০ মিনিটের মধ্যে একবারই ব্যবহার করা যাবে। '
    +'Device হারালে bound device থেকে OTP দিয়ে binding remove করে নতুন device যোগ করা যাবে।</small></p>'
    +'</div>';
  function status(m,e){draw(m,e,showPanel)}
  var sendAdd=document.getElementById('adSendAdd');
  if(sendAdd)sendAdd.onclick=function(){sendOtp('add',0,status)};
  state.devices.forEach(function(d){
    var b=document.getElementById('adRemove'+d.slot);
    if(b)b.onclick=function(){sendOtp('remove',d.slot,status)};
  });
  state.devices.forEach(function(d){
    var rb=document.getElementById('adRename'+d.slot);
    if(rb)rb.onclick=function(){
      var name=prompt('Device '+d.slot+'-এর নতুন নাম (খালি রাখলে আগের browser নাম ফিরবে):',d.label);
      if(name===null)return;
      busy=true;
      call('rename',{slot:d.slot,name:name}).then(function(j){
        busy=false;applyStatus(j);status('✅ নাম বদল হয়েছে।',false);
      },function(e){busy=false;status(e.message,true);});
    };
  });
  var exp=document.getElementById('adExport');
  if(exp)exp.onclick=function(){
    var data={exportedAt:new Date().toISOString(),devices:state.devices,history:state.log};
    var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    var a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='binding-history-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.appendChild(a);a.click();
    setTimeout(function(){try{URL.revokeObjectURL(a.href);a.remove()}catch(e){}},1000);
    status('✅ Binding history file download শুরু হয়েছে।',false);
  };
  var verify=document.getElementById('adVerify');
  if(verify)verify.onclick=function(){
    var otp=(document.getElementById('adOtp')||{}).value||'';
    if(!/^\d{6}$/.test(otp.trim())){status('৬ সংখ্যার OTP বসান।',true);showOtp();return}
    verify.disabled=true;verify.textContent='যাচাই হচ্ছে…';busy=true;state.error='';
    call('verify',{otp:otp.trim()}).then(function(j){
      busy=false;
      if(j.viaForm){status('✅ যাচাইয়ের অনুরোধ গেছে (fallback পথে) — একটু পরে আবার চেষ্টা বাটনে চাপুন, bound হলে panel খুলবে।',false);state.checked=false;setTimeout(check,3000);return}
      applyStatus(j);
      if(state.trusted){hide();render();}
      else status('✅ হয়ে গেছে। এখন '+(state.count)+'/'+state.max+'টা device bound।',false);
    },function(e){busy=false;status(e.message,true);showOtp();});
  };
  var retry=document.getElementById('adRetry');
  if(retry)retry.onclick=function(){state.error='';draw('⏳ যাচাই শুরু হচ্ছে… [z233]',false,showPanel);check(true);};
  var close=document.getElementById('adClose');
  if(close)close.onclick=function(){suppressed=true;hide();};
  var later=document.getElementById('adLater');
  if(later)later.onclick=function(){
    suppressed=true;hide();
    var home=document.querySelector('#glossyNav [data-go="home"],#appRail [data-go="home"]');
    if(home)home.click();
  };
}
function showOtp(){
  var box=document.getElementById('adOtpBox');
  if(box){box.style.display='block';var i=document.getElementById('adOtp');if(i)i.focus();}
}
function sendOtp(m,slot,status){
  mode=m;removeSlot=slot;busy=true;state.error='';
  var t0=Date.now(),done=false;
  status('⏳ OTP পাঠানো হচ্ছে… 0s',false);
  var tick=setInterval(function(){
    if(done){clearInterval(tick);return}
    var sec=Math.round((Date.now()-t0)/1000);
    var el=document.querySelector('#adminDeviceRoot [data-ad-status]');
    if(el)el.textContent='⏳ OTP পাঠানো হচ্ছে… '+sec+'s';
    if(sec>=150){done=true;busy=false;clearInterval(tick);
      status('OTP পাঠাতে অনেক বেশি লাগছে — server সাড়া দিচ্ছে না। Internet দেখে আবার চাপুন।',true);}
  },1000);
  var reqId='req-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
  call('send',{mode:m,slot:slot,requestId:reqId}).then(function(j){
    busy=false;
    if(done)return;done=true;clearInterval(tick);
    if(j.already){applyStatus(j);hide();render();return}
    status(j.viaForm?'✅ OTP পাঠানোর অনুরোধ গেছে (fallback পথে) — মেইল দেখে OTP বসান। না এলে আবার চাপুন।':'✅ OTP মেইলে পাঠানো হয়েছে ('+Math.round((Date.now()-t0)/1000)+'s) — ১০ মিনিটের মধ্যে বসান।',false);showOtp();
  },function(e){busy=false;if(done)return;done=true;clearInterval(tick);
    status(e.message+' ('+Math.round((Date.now()-t0)/1000)+'s)',true);});
}
function hide(){explicitOpen=false;var ov=document.getElementById('adminDeviceRoot');if(ov)ov.style.display='none';}
function render(){
  if(bindingOff()){hide();return}
  if(!isAdmin()){hide();return}
  var vis=adminPanelVisible();
  if(vis)warmup();
  var opened=vis&&!panelWasVisible;
  if(opened)suppressed=false;
  panelWasVisible=vis;
  if(quotaDead&&!explicitOpen){hide();return}
  if(!state.checked){
    /* z263: panel খোলা explicit কাজ — Data OFF হলেও একবার check চলবে
       (idle poll নয়; একই panel খোলায় সর্বোচ্চ ৬০s-এ একবার)। */
    if(opened&&Date.now()-lastPanelCheck>60000){lastPanelCheck=Date.now();check(true)}
    else if(vis)check();
    return}
  /* z265: option tap করে explicit খুললে render() সেটা hide করবে না।
     আগে trusted device-এ draw()-এর পরপরই MutationObserver->render()
     state.trusted দেখে hide() করত, তাই option খুলেই বন্ধ হয়ে যেত। */
  if(vis&&!state.trusted&&!suppressed&&!explicitOpen){
    var ov=document.getElementById('adminDeviceRoot');
    if(!ov||ov.style.display==='none'||!ov.innerHTML)draw('',false,false);
  }
  else if(state.trusted&&!explicitOpen)hide();
}
try{new MutationObserver(function(){render()}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
setInterval(render,1500);
setInterval(function(){if(isAdmin()&&!loggingOut)check()},60000);
/* z234: binding সাময়িক বন্ধ থাকলে card খুললে শুধু এই বার্তা, OTP/server call নেই */
function drawOff(){
  var ov=overlay();ov.style.display='block';
  ov.innerHTML='<div style="max-width:520px;margin:24px auto">'
    +'<h2 style="margin:0 0 8px">🔐 Admin device binding</h2>'
    +'<p>Device binding সাময়িকভাবে বন্ধ রাখা হয়েছে। কাজ শেষ হলে আবার চালু করা হবে — '
    +'তখন Admin Panel শুধু bound device-এই খুলবে, আগের binding data অক্ষত আছে।</p>'
    +btn('✕ বন্ধ করুন','adCloseOff',false)+'</div>';
  var c=document.getElementById('adCloseOff');
  if(c)c.onclick=function(){suppressed=true;hide()};
}
/* Admin Panel-এ section: search/category/Guide (admin-only, user Guide-এ নয়) */
function register(){
  if(!window.ITQA_MODULES||!window.ITQA_MODULES.register)return false;
  window.ITQA_MODULES.register({
    id:'admin-device-binding',title:'Admin device binding 🆕',icon:'🔐',category:'Access',
    adminOnly:true,
    aliases:'device binding otp admin security ডিভাইস বাইন্ডিং ওটিপি নিরাপত্তা লক',
    desc:'Admin Panel সর্বোচ্চ ২টা bound device-এ খুলবে; device যোগ/remove-এ মেইল OTP; নিচে binding history',
    guide:{bn:'Admin device binding: Admin Panel সর্বোচ্চ ২টা bound device-এ খুলবে। নতুন device যোগ করতে ও binding remove করতে — দুটোতেই প্রাইমারি মেইলে OTP যাবে, ১০ মিনিটের মধ্যে বসাতে হবে। এই section-এর নিচে binding history-তে কখন কোন device bound/remove হয়েছে, OTP পাঠানো/ব্যর্থ, bound নয় এমন চেষ্টা — সব ঢাকার সময়সহ দেখা যাবে। একই device আবার যোগ করলে পুরনো slot-ই বদলে যায়। নতুন device bound হলে প্রাইমারি মেইলে alert যাবে। Bound নয় এমন device existing device-এর নাম/list/history দেখতে পায় না, remove-ও করতে পারে না — remove শুধু bound device থেকে OTP দিয়ে। Bound device থেকে যেকোনো device-এর নাম বদলানো যায়। ৯০ দিন ব্যবহার না হলে binding নিজে থেকে উঠে যায় (শেষ/বর্তমান device নয়), history-তে ওঠে। সন্দেহজনক চেষ্টা বেশি হলে OTP পথ ৩০ মিনিট lock হয়, unlock সময় দেখায়, bound device আটকায় না। History-র নিচে export বাটনে JSON file download হয়। Firestore quota শেষ হলে যাচাই সাময়িক থামে, reset সময় (ঢাকায় প্রায় দুপুর ২টা) দেখায়; binding মুছে যায় না।',
           en:'Admin device binding: the Admin Panel opens only on up to 2 bound devices. Adding a device and removing a binding both need a mail OTP within 10 minutes. Binding history at the bottom shows bind/remove/OTP events with Dhaka time and can be exported as a JSON file. A mail alert is sent on every new bind. An unbound device never sees existing device names, the list or history, and cannot remove a binding — removal is only from a bound device with OTP. Device names can be renamed from a bound device. Bindings unused for 90 days are auto-removed (never the current or last device). Repeated suspicious attempts lock the OTP path for 30 minutes with the unlock time shown; bound devices are never blocked.'},
    open:function(){
      suppressed=false;explicitOpen=true;
      if(bindingOff()){drawOff();return}
      check(true).then(function(){draw('',false,true)});
      draw('আনা হচ্ছে…',false,true);
    }
  });
  return true;
}
if(!register()){var t=setInterval(function(){if(register())clearInterval(t)},1000);
  setTimeout(function(){clearInterval(t)},30000);}
window.AdminDevice={check:check,open:function(){suppressed=false;explicitOpen=true;if(bindingOff()){drawOff();return}draw('',false,true)}};
})();
