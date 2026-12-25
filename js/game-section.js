/* Game Section (z186, test) — daily exam advertisement robust scan + ৫ game rotation (z180: মোট ৫টা game — ১) Scenario Journey (ভেতরে ৫ journey + ৫ action), ২) Startup, ৩) Cyber, ৪) Academy, ৫) Insider। universal energy + per-game life + auto-save foundation. z176: প্রতিটা journey ১৫ ধাপ। branching scenario journey — বড় topic থেকে
   real-life ঘটনা, choice অনুযায়ী ডালপালা, শেষে ending + recap।
   Template generator: নাম/সংখ্যা/সমস্যার ধরন/option ক্রম প্রতিবার বদলায়।
   কোনো AI/API call নেই, quota শূন্য। Login-এর পর s.js থেকে load হয়। */
(function(){
'use strict';
if(window.__ITQA_GAME)return;window.__ITQA_GAME=1;
var GKEY='itqa_game_guide_seen_v1';
function esc(s){return String(s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function bn(n){return String(n).replace(/\d/g,function(d){return'০১২৩৪৫৬৭৮৯'[+d]})}
function rnd(a){return a[Math.floor(Math.random()*a.length)]}
function shuf(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}

/* ===== Universal Energy + Life + Save (z179, test) =====
   Energy: সবার জন্য একটাই, সর্বোচ্চ ৫০। আসে শুধু MCQ (৫ সঠিক=১)
   আর Written পড়া (১=১) থেকে; Viva থেকে নয়। একই প্রশ্ন আবার = ০।
   Life: প্রতিটা game-এর আলাদা, ভেতরে দেখা যায়। Admin energy শুধু
   বাড়াতে পারে, life ছুঁতে পারে না। Save: প্রতিটা ধাপে device +
   cloud (users/{uid}/data/gameState), crash/exit-এ resume। */
var GS_KEY='itqa_game_state_v1',GS_MAX=50,GS_LIVES=5,GS_REFILL=4*3600*1000;
var GS_GAMES=['journey','startup','cyber','academy','insider'];
var GS_JOURNEY_PARTS=['net','db','os','sec','prog','debug','output','terminal','sql','memory'];
function gsGameId(g){return GS_JOURNEY_PARTS.indexOf(g)>=0?'journey':g}
var GS_NAMES={journey:'Scenario Journey',net:'Networking Journey',db:'Database Journey',os:'OS Journey',sec:'Cyber Security Journey',prog:'Programming Journey',debug:'Debug Hunt',output:'Output Prediction',terminal:'Terminal Challenge',sql:'SQL Builder',memory:'Memory Match',startup:'Startup Tycoon',cyber:'Cyber Defender',academy:'Turing Academy',insider:'The Insider'};
var GS=null,gsSaveT=null,gsCloudLoaded=false;
function gsDefault(){var l={};GS_GAMES.forEach(function(g){l[g]={n:GS_LIVES,at:0}});return{energy:0,mcqProg:0,seenMcq:{},seenWritten:{},lives:l,saves:{},examLife:{},disabled:{},baseInit:false,updatedAt:0}}
function gsLoad(){try{var o=JSON.parse(localStorage.getItem(GS_KEY)||'null');if(o&&typeof o==='object'){var d=gsDefault();for(var k in d)if(o[k]!==undefined)d[k]=o[k];GS=d;return}}catch(e){}GS=gsDefault()}
function gsMigrate(){
 /* z180: আগের ১০টা আলাদা life -> Scenario Journey-র একটাই life।
    Progress save (net/db/.../memory) অপরিবর্তিত থাকে, কিছু হারায় না।
    Life: আগেরগুলোর মধ্যে সবচেয়ে বেশি যেটা ছিল সেটাই থাকে (কমে না);
    refill timer সবচেয়ে পুরনোটা। Disabled: সবগুলো বন্ধ থাকলেই বন্ধ। */
 if(!GS.lives)GS.lives={};if(!GS.disabled)GS.disabled={};if(!GS.saves)GS.saves={};
 if(!GS.lives.journey){
  var best=null,oldest=0,any=false;
  GS_JOURNEY_PARTS.forEach(function(g){var L=GS.lives[g];if(L){any=true;if(best===null||L.n>best)best=L.n;if(L.at&&(!oldest||L.at<oldest))oldest=L.at}});
  GS.lives.journey={n:any?best:GS_LIVES,at:(any&&best<GS_LIVES)?oldest:0};
 }
 if(GS.disabled.journey===undefined&&GS_JOURNEY_PARTS.every(function(g){return GS.disabled[g]}))GS.disabled.journey=1;
 GS_GAMES.forEach(function(g){if(!GS.lives[g])GS.lives[g]={n:GS_LIVES,at:0}});
}
function gsCloud(){var C=window.ITQA_CLOUD;return C&&C.ready&&C.uid&&C.fdb&&C.M&&C.M.fs?C:null}
function gsPersist(){
 GS.updatedAt=Date.now();
 try{localStorage.setItem(GS_KEY,JSON.stringify(GS))}catch(e){}
 if(gsSaveT)clearTimeout(gsSaveT);
 gsSaveT=setTimeout(function(){
  var C=gsCloud();if(!C)return;
  try{C.M.fs.setDoc(C.M.fs.doc(C.fdb,'users',C.uid,'data','gameState'),
   {energy:GS.energy,mcqProg:GS.mcqProg,lives:GS.lives,saves:GS.saves,examLife:GS.examLife,disabled:GS.disabled||{},
    seenMcq:Object.keys(GS.seenMcq),seenWritten:Object.keys(GS.seenWritten),updatedAt:GS.updatedAt},
   {merge:true}).catch(function(){})}catch(e){}
 },1200);
}
function gsCloudLoad(){
 var C=gsCloud();if(!C||gsCloudLoaded)return;gsCloudLoaded=true;
 try{C.M.fs.getDoc(C.M.fs.doc(C.fdb,'users',C.uid,'data','gameState')).then(function(snap){
  if(snap&&snap.exists&&snap.exists()){
   var d=snap.data()||{};
   if((+d.updatedAt||0)>=(+GS.updatedAt||0)){
    GS.energy=Math.min(GS_MAX,Math.max(0,+d.energy||0));GS.mcqProg=+d.mcqProg||0;
    if(d.lives)GS.lives=d.lives;if(d.saves)GS.saves=d.saves;if(d.examLife)GS.examLife=d.examLife;if(d.disabled)GS.disabled=d.disabled;gsMigrate();
    (d.seenMcq||[]).forEach(function(id){GS.seenMcq[id]=1});
    (d.seenWritten||[]).forEach(function(id){GS.seenWritten[id]=1});
    GS.baseInit=true;
    try{localStorage.setItem(GS_KEY,JSON.stringify(GS))}catch(e){}
    if(root&&root.style.display!=='none'&&!state&&!act)render();
   }
  }
 }).catch(function(){})}catch(e){}
}
function gsRefill(){
 var now=Date.now(),changed=false;
 GS_GAMES.forEach(function(g){var L=GS.lives[g];if(!L){GS.lives[g]={n:GS_LIVES,at:0};return}
  if(L.n<GS_LIVES&&L.at&&now-L.at>=GS_REFILL){
   var add=Math.floor((now-L.at)/GS_REFILL);
   L.n=Math.min(GS_LIVES,L.n+add);L.at=L.n>=GS_LIVES?0:L.at+add*GS_REFILL;changed=true}});
 if(changed)gsPersist();
}
function gsLives(g){g=gsGameId(g);gsRefill();var L=GS.lives[g]||{n:GS_LIVES};return L.n}
function gsLoseLife(g){
 g=gsGameId(g);var L=GS.lives[g];if(!L)return;
 if(L.n>0){L.n--;if(!L.at)L.at=Date.now()}
 gsPersist();
}
function gsGrantLife(g){
 g=gsGameId(g);var L=GS.lives[g];if(!L)return false;
 if(L.n>=GS_LIVES)return false;
 L.n++;if(L.n>=GS_LIVES)L.at=0;gsPersist();return true;
}
function gsSpend(n){
 if(GS.energy<n)return false;
 GS.energy-=n;gsPersist();return true;
}
function gsToast(m){
 if(window.__lazyToast){window.__lazyToast(m);return}
 var t=document.createElement('div');t.textContent=m;
 t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(20,20,25,.94);color:#fff;padding:11px 18px;border-radius:999px;font-size:14px;z-index:2147482900;max-width:90vw;text-align:center';
 document.body.appendChild(t);setTimeout(function(){t.remove()},3200);
}
/* পড়াশোনা থেকে energy: bundle-এর নিজের mark storage পড়া হয়,
   reading code-এ হাত দেওয়া হয় না। প্রথমবার baseline, retro নয়। */
function gsScanStudy(){
 try{
  var done=JSON.parse(localStorage.getItem('itqa_mcqdone')||'{}')||{};
  var marks=JSON.parse(localStorage.getItem('itqa')||'{}')||{};
  var read=marks.read||{};
  if(!GS.baseInit){
   Object.keys(done).forEach(function(id){if(done[id]===1)GS.seenMcq[id]=1});
   Object.keys(read).forEach(function(id){GS.seenWritten[id]=1});
   GS.baseInit=true;gsPersist();return;
  }
  var gained=0,newMcq=0,newW=0;
  Object.keys(done).forEach(function(id){
   if(done[id]===1&&!GS.seenMcq[id]){GS.seenMcq[id]=1;newMcq++;
    GS.mcqProg++;if(GS.mcqProg>=5){GS.mcqProg-=5;gained++}}});
  Object.keys(read).forEach(function(id){
   if(!GS.seenWritten[id]){GS.seenWritten[id]=1;newW++;gained++}});
  if(gained>0){
   var before=GS.energy;
   GS.energy=Math.min(GS_MAX,GS.energy+gained);
   if(GS.energy>before)gsToast('⚡ +'+bn(GS.energy-before)+' energy (পড়াশোনা থেকে) · মোট '+bn(GS.energy)+'/'+bn(GS_MAX));
  }
  if(newMcq||newW)gsPersist();
 }catch(e){}
}
/* Daily exam pass = free life — ৫টা game-ই rotation-এ:
   প্রতিদিন সহজ/মাঝারি/কঠিন তিনটা আলাদা game, পরের দিন ঘুরে যায়,
   তাই Scenario Journey ও Insider-সহ সব game-ই life পায়। */
function gsDayNum(day){
 var m=String(day||'').match(/(\d{4})\D?(\d{1,2})\D?(\d{1,2})/);
 if(m)return Math.floor(Date.UTC(+m[1],+m[2]-1,+m[3])/86400000);
 var d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
}
function gsTodayStr(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function gsExamGameFor(day,lv){
 return GS_GAMES[((gsDayNum(day)%5)+5+(+lv||0))%5];
}
var GS_LV_NAME=['সহজ','মাঝারি','কঠিন'];
function gsScanExam(){
 try{
  var a=JSON.parse(localStorage.getItem('itqa_daily')||'[]')||[];
  var C=window.ITQA_CLOUD,uid=C&&C.uid?C.uid:'';
  a.forEach(function(r){
   if(!r||r.status!=='done'||!r.passed)return;
   if(uid&&r.uid&&r.uid!==uid)return;
   var key=r.day+'_'+r.lv;
   if(GS.examLife[key])return;
   GS.examLife[key]=1;
   var g=gsExamGameFor(r.day,r.lv);
   if(gsGrantLife(g)){
    gsToast('❤️ Daily exam pass — '+GS_NAMES[g]+'-এ ১টা free life পেয়েছেন!');
    GS.lastGrant={game:g,day:r.day,lv:r.lv,at:Date.now()};gsPersist();
   }else{GS.lastGrant={game:g,day:r.day,lv:r.lv,full:true,at:Date.now()};gsPersist();
    gsToast('❤️ '+GS_NAMES[g]+'-এর life ইতিমধ্যে পূর্ণ — free life জমা হয়নি।');}
  });
 }catch(e){}
}
/* Daily exam-এর পাশে advertisement — exam শুরু করার আগেই দেখা যাবে।
   আসল exam UI payload-এর ভেতরে, তাই selector অনুমান না করে
   সহজ/মাঝারি/কঠিন লেখা visible row খুঁজে তার পাশে বসানো হয়। */
function gsExamAds(){
 try{
  /* z211: ad শুধু পরীক্ষার কার্ডে — (১) Self Assessment daily exam
     (#saRoot .sa-li, ২০ প্রশ্ন+পাস hint, level data-i/নাম থেকে),
     (২) Non-IT পরীক্ষা entry কার্ড (#nitExGo-র article, level
     selected [data-exhomelv] tab থেকে)। পড়াশোনা কার্ডে কখনো নয়:
     study কার্ডে #nitExGo নেই, #saRoot-এর বাইরে।
     z210-এ root.hidden থাকলে পুরো scan বাদ যেত আর Non-IT
     পরীক্ষা কার্ড scope-এর বাইরে ছিল — তাই ad কোথাও দেখা যেত না। */
  var today=gsTodayStr();
  function adLine(host,lv){
   var g=gsExamGameFor(today,lv);
   var txt='🎮 এই '+GS_LV_NAME[lv]+' exam pass করলে '+GS_NAMES[g]+'-এ ১টা free life!';
   var old=host.querySelector(':scope > .gm-exam-ad');
   if(old){if(old.textContent!==txt)old.textContent=txt;return old;}
   var ad=document.createElement('div');
   ad.className='gm-exam-ad';
   ad.style.cssText='display:block;clear:both;width:100%;box-sizing:border-box;flex:1 1 100%'
    +'color:#e8c476;font-size:13px;margin:6px 0 2px;font-weight:700;line-height:1.5';
   ad.textContent=txt;host.appendChild(ad);return ad;
  }
  function banner(host,before){
   if(host.querySelector(':scope > .gm-exam-ad-banner'))return;
   var b=document.createElement('div');b.className='gm-exam-ad-banner';
   b.style.cssText='display:block;clear:both;width:100%;box-sizing:border-box;flex:1 1 100%'
    +'border:1px solid rgba(232,196,118,.55);border-radius:12px;padding:10px 12px;'
    +'margin:8px 0;color:#f3ead2;font-size:13.5px;line-height:1.65;'
    +'background:rgba(232,196,118,.08)';
   b.innerHTML='<b>🎮 Daily exam pass = game-এ free life!</b><br>'
    +GS_LV_NAME.map(function(n,lv){
      return n+' → <b>'+GS_NAMES[gsExamGameFor(today,lv)]+'</b>';}).join(' · ')
    +'<br><span style="opacity:.8">প্রতিদিন game ঘুরে যায় — ৫টা game-ই পালা করে আসে। '
    +'একটা exam থেকে দিনে একবারই life পাওয়া যাবে।</span>';
   host.insertBefore(b,before||host.firstChild);
  }
  /* ভুল জায়গার (পড়াশোনা ইত্যাদি) পুরনো ad/banner সরানো */
  document.querySelectorAll('.gm-exam-ad,.gm-exam-ad-banner,#gmExamAdBanner').forEach(function(x){
   var ok=x.closest('#saRoot')||(x.closest('article')&&x.closest('article').querySelector('#nitExGo'));
   if(!ok)x.remove();});
  /* ১) Daily exam কার্ড */
  var root=document.getElementById('saRoot'),done={};
  if(root)root.querySelectorAll('.sa-li').forEach(function(el){
   var btn=el.querySelector('[data-sa="dstart"]');
   var lv=btn?+btn.getAttribute('data-i'):-1;
   if(!(lv>=0&&lv<=2)){
    var b=el.querySelector('.m b');
    lv=GS_LV_NAME.indexOf(b?(b.textContent||'').trim():'');
   }
   if(lv<0||lv>2||done[lv])return;
   var t=(el.textContent||'').replace(/\s+/g,' ');
   if(t.indexOf('২০ প্রশ্ন')<0||t.indexOf('পাস')<0)return;
   done[lv]=1;adLine(el,lv);
  });
  if(Object.keys(done).length){
   var card=root.querySelector('.sa-li .gm-exam-ad');
   if(card&&card.parentElement&&card.parentElement.parentElement)
    banner(card.parentElement.parentElement,card.parentElement);
  }
  /* ২) Non-IT পরীক্ষা entry কার্ড, selected difficulty অনুযায়ী */
  var go=document.getElementById('nitExGo');
  if(go){
   var art=go.closest('article')||go.parentElement;
   var lv2=0;
   document.querySelectorAll('[data-exhomelv]').forEach(function(b){
    if(/background/.test(b.getAttribute('style')||''))lv2=+b.getAttribute('data-exhomelv');});
   if(!(lv2>=0&&lv2<=2))lv2=0;
   banner(art,art.querySelector('.acts'));adLine(art,lv2);
  }
 }catch(e){}
}

function gsBatteryHTML(){
 gsRefill();
 var pct=Math.round(GS.energy/GS_MAX*100);
 return '<div style="border:1px solid rgba(232,196,118,.45);border-radius:14px;padding:12px 14px;margin:14px 0 4px;background:rgba(232,196,118,.07)">'
 +'<div style="display:flex;justify-content:space-between;align-items:center;color:#fff;font-weight:700"><span>⚡ Energy</span><span>'+bn(GS.energy)+' / '+bn(GS_MAX)+'</span></div>'
 +'<div class="gm-meter" style="height:12px"><div class="gm-fill" style="width:'+pct+'%"></div></div>'
 +'<div style="color:#b9c4e8;font-size:13px;margin-top:7px;line-height:1.55">সব game-এর একই energy। ৫টা সঠিক MCQ = ১ ⚡ · ১টা Written পড়া = ১ ⚡ · একই প্রশ্ন আবার দাগালে energy নেই। Game শুরুতে ১ ⚡ লাগে।'
 +(GS.mcqProg?' পরের energy-র জন্য আর '+bn(5-GS.mcqProg)+'টা সঠিক MCQ।':'')+'</div></div>';
}
function gsLifeHTML(g){
 g=gsGameId(g);var n=gsLives(g),s='';
 for(var i=0;i<GS_LIVES;i++)s+=i<n?'❤️':'🤍';
 return '<span class="gm-chip">'+s+' '+bn(n)+'</span>';
}
function gsIsAdmin(){
 var C=window.ITQA_CLOUD;if(!C||!C.email)return false;
 var adm=(window.ITQA_ADMINS||[]).map(function(x){return String(x).toLowerCase()});
 return adm.indexOf(String(C.email).toLowerCase())>=0;
}
function gsAdminHTML(){
 if(!gsIsAdmin())return '';
 return '<h3 style="color:#fff;margin:20px 0 2px">🛠️ Admin — Game Control</h3>'
 +'<div class="gm-scene"><div style="color:#dbe4ff;font-size:14px;line-height:1.6">'
 +'User-এর UID বসিয়ে energy বাড়ান (কমানো যাবে না 🔒)। Life বাড়ানো/কমানো admin-এর পক্ষেও বন্ধ 🔒 — life ফেরে refill অথবা daily exam pass-এ।</div>'
 +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'
 +'<input id="gmAdmUid" placeholder="User UID" style="flex:1;min-width:160px;padding:10px 12px;border-radius:10px;border:1px solid rgba(185,196,232,.4);background:rgba(10,18,48,.7);color:#fff;font:inherit">'
 +'<button class="gm-b gold" data-gm-adm="+10" style="margin-top:0">⚡ +১০</button>'
 +'<button class="gm-b gold" data-gm-adm="+25" style="margin-top:0">⚡ +২৫</button>'
 +'<button class="gm-b" disabled style="margin-top:0;opacity:.5">⚡ কমানো 🔒</button>'
 +'<button class="gm-b" disabled style="margin-top:0;opacity:.5">❤️ Life 🔒</button>'
 +'</div><div id="gmAdmMsg" style="color:#b9c4e8;font-size:13px;margin-top:8px"></div></div>';
}
function gsAdminGrant(amount){
 var inp=document.getElementById('gmAdmUid'),msg=document.getElementById('gmAdmMsg');
 var uid=inp?inp.value.trim():'';
 var C=gsCloud();
 if(!uid){if(msg)msg.textContent='আগে User UID বসান।';return}
 if(!C){if(msg)msg.textContent='Cloud সংযোগ নেই।';return}
 var ref=C.M.fs.doc(C.fdb,'users',uid,'data','gameState');
 C.M.fs.getDoc(ref).then(function(snap){
  var cur=snap&&snap.exists&&snap.exists()?(+snap.data().energy||0):0;
  var next=Math.min(GS_MAX,cur+amount);
  return C.M.fs.setDoc(ref,{energy:next,updatedAt:Date.now()},{merge:true}).then(function(){
   if(msg)msg.textContent='✅ Energy '+bn(cur)+' → '+bn(next)+' (শুধু বাড়ানো হয়েছে)';
  });
 }).catch(function(e){if(msg)msg.textContent='হয়নি: '+((e&&e.code)||'error')});
}
gsLoad();gsMigrate();gsRefill();
window.ITQA_GAME_ENERGY={
 get:function(){return GS.energy},
 earnMcq:function(id){if(id&&!GS.seenMcq[id]){GS.seenMcq[id]=1;GS.mcqProg++;if(GS.mcqProg>=5){GS.mcqProg-=5;GS.energy=Math.min(GS_MAX,GS.energy+1)}gsPersist()}},
 earnWritten:function(id){if(id&&!GS.seenWritten[id]){GS.seenWritten[id]=1;GS.energy=Math.min(GS_MAX,GS.energy+1);gsPersist()}},
 lives:function(g){return gsLives(g)},
 state:function(){return GS},
 spend:gsSpend,loseLife:gsLoseLife,grantLife:gsGrantLife,persist:gsPersist,toast:gsToast,lifeHTML:gsLifeHTML,esc:esc,bn:bn,isAdmin:gsIsAdmin,cloud:gsCloud,names:GS_NAMES,games:GS_GAMES,journeyParts:GS_JOURNEY_PARTS,gameId:gsGameId,MAX:GS_MAX,LIVES:GS_LIVES
};
setTimeout(function(){gsCloudLoad();gsScanStudy();gsScanExam();gsExamAds()},2500);
setInterval(function(){gsScanStudy();gsScanExam();gsExamAds()},3000);
document.addEventListener('click',function(){setTimeout(gsExamAds,600)},true);
document.addEventListener('visibilitychange',function(){if(!document.hidden){gsScanStudy();gsScanExam()}});


/* প্রতিটা step: q=ঘটনা, o=option [লেখা, মান(2=সেরা,1=আংশিক,0=ঝুঁকি), পরিণতি, ধারণা]
   ভুল/আংশিক পথে detour ঘটনা আসে, তারপর মূল পথে ফেরে — গেম আগেই শেষ হয় না। */
var JOURNEYS=[
{id:'net',icon:'🌐',title:'Networking',sub:'নেটওয়ার্ক ডাউন: অফিসের সকাল',color:'#4da3ff',
 vars:{name:['রফিক','তানিয়া','সাকিব','মিতা'],place:['ব্যাংকের শাখা','বিশ্ববিদ্যালয়ের ল্যাব','হাসপাতালের রিসেপশন','কর্পোরেট অফিস'],num:['৪০','৬৫','১২০','২৫']},
 steps:[
 {q:'সকাল ৯টা। {place}-এ {num}টা কম্পিউটারের বেশিরভাগেই ইন্টারনেট নেই, কিন্তু দু-একটায় চলছে। {name} ফোন করে বলল, "সবাই বসে আছে!" প্রথমে কী দেখবেন?',
  o:[['কোন কোন PC-তে চলছে আর কোনগুলোতে চলছে না, pattern খুঁজব',2,'Pattern মিলল: একটা নির্দিষ্ট switch-এর সব port-এর PC বন্ধ, বাকিরা ঠিক। সমস্যা ছোট জায়গায় আটকে গেল।','সমস্যা ভাগ করা: পুরো network না দেখে pattern খুঁজলে কারণের জায়গা ছোট হয়ে আসে।'],
     ['Router restart দিয়ে দেব, সাধারণত এতেই ঠিক হয়',0,'Restart-এর পর চলমান PC-গুলোও কিছুক্ষণ বন্ধ থাকল, তারপর আগের অবস্থাই ফিরল। সময় গেল, তথ্য মিলল না।','অন্ধ restart-এ চলমান অংশও ভোগে, আর কারণের প্রমাণ মুছে যায়।'],
     ['ISP-কে ফোন করে line check করতে বলব',1,'ISP বলল তাদের line ঠিক আছে। উত্তর পেতে ২০ মিনিট গেল, এর মধ্যে ভিতরের pattern দেখা হয়নি।','বাইরের দোষ ধরার আগে ভিতরের লক্ষণ দেখা সস্তা ও দ্রুত।']]},
 {q:'ওই switch-এর সব port-এর আলো জ্বলছে, কিন্তু PC-গুলো IP পাচ্ছে না — 169.254 দিয়ে শুরু ঠিকানা দেখাচ্ছে। এটা কীসের ইঙ্গিত?',
  o:[['DHCP server থেকে IP পাচ্ছে না, তাই নিজে নিজে ঠিকানা বানিয়েছে',2,'ঠিক জায়গায় নজর গেল: DHCP পৌঁছাচ্ছে না। এখন কেন পৌঁছাচ্ছে না সেটা খুঁজতে হবে।','169.254.x.x (APIPA) মানে DHCP থেকে IP মেলেনি।'],
     ['DNS server ভুল ঠিকানা দিচ্ছে',0,'DNS বদলেও IP বদলাল না — কারণ IP-ই আসেনি, নামের প্রশ্ন পরে।','DNS নামকে IP করে; IP না থাকলে DNS-এর কাজ শুরুই হয় না।'],
     ['PC-গুলোর network card নষ্ট হয়ে গেছে',1,'একসাথে এতগুলো card নষ্ট হওয়া অস্বাভাবিক; একটা PC অন্য port-এ লাগাতেই IP পেল।','একসাথে অনেকের একই লক্ষণ মানে সাধারণ কারণ খুঁজতে হয়।']]},
 {q:'DHCP server অন্য switch-এ আছে। দুই switch-এর মাঝের uplink cable-টা দেখতে ঠিক আছে। পরের পরীক্ষা কোনটা সবচেয়ে তথ্যবহুল?',
  o:[['Uplink port-এ error/drop counter আর link speed দেখব',2,'Counter-এ প্রচুর error, link 100 Mbps-এ নেমে গেছে — cable বা port-এ সমস্যা প্রায় নিশ্চিত।','Counter মিথ্যা বলে না: error বাড়া মানে physical স্তরে গণ্ডগোল।'],
     ['DHCP server restart দেব',0,'Server restart-এর পর অন্য অংশের PC-রাও সাময়িক IP হারাল, সমস্যার জায়গা একই রইল।','সুস্থ অংশ ছোঁয়ার আগে অসুস্থ অংশের প্রমাণ নিতে হয়।'],
     ['সব PC-তে static IP বসিয়ে দেব',1,'কয়েকটা PC চলল, কিন্তু {num}টা PC-তে হাতে IP বসাতে গিয়ে দুটোতে একই IP পড়ে নতুন ঝামেলা হলো।','Static IP জরুরি workaround হতে পারে, কিন্তু বড় সংখ্যায় ভুলের ঝুঁকি বাড়ে।']]},
 {q:'Cable বদলাতেই error বন্ধ, PC-গুলো IP পেল। কিন্তু এখন কিছু website খুলছে, কিছু খুলছে না। Ping-এ IP দিয়ে সাড়া মেলে, নাম দিয়ে মেলে না।',
  o:[['DNS resolution-এ সমস্যা; কোন DNS server ব্যবহার হচ্ছে দেখব',2,'দেখা গেল পুরনো, বন্ধ হয়ে যাওয়া একটা DNS server-এর ঠিকানা DHCP দিয়ে যাচ্ছে।','IP চললে কিন্তু নাম না চললে দোষ DNS-এ।'],
     ['আবার cable বদলাব, হয়তো এটাও খারাপ',0,'নতুন cable-ও একই ফল দিল। Physical স্তর এখন পরিষ্কার, সমস্যা উপরের স্তরে।','লক্ষণ বদলালে স্তর বদলাতে হয় — OSI ধরে উপরে উঠুন।'],
     ['Browser cache মুছে দেব সবার',1,'দু-একটা site খুলল cache থেকে, কিন্তু নতুন site এখনো খুলছে না।','Cache পুরনো উত্তর দেখায়, নতুন নামের সমাধান করে না।']]},
 {q:'DNS ঠিক করার পর সব চলছে। হঠাৎ পুরো floor-এর network আবার ধীর, switch-এর আলো সব একসাথে ঝলকাচ্ছে। কেউ একজন দুইটা port cable দিয়ে জুড়ে দিয়েছে বলে সন্দেহ।',
  o:[['Loop হচ্ছে কিনা দেখব — broadcast storm-এর লক্ষণ এটা',2,'সত্যিই loop: একই frame ঘুরপাক খেয়ে broadcast বাড়িয়ে দিচ্ছে। Cable খুলতেই শান্ত।','Switch loop-এ broadcast storm হয়; STP এই loop আটকায়।'],
     ['Internet speed কম, ISP-র package বাড়াতে বলব',0,'Package বাড়ালেও ভিতরের ঝলকানি কমল না — সমস্যা বাইরে নয়, ভিতরে।','ভিতরের traffic-এর লক্ষণ বাইরের bandwidth দিয়ে সারে না।'],
     ['সব switch একসাথে restart দেব',1,'Restart-এর পর কিছুক্ষণ ভালো, তারপর loop আবার storm তুলল।','কারণ না সরালে restart শুধু সময় কেনে।']]},
 {q:'শান্ত হওয়ার পর একটা PC বারবার disconnect হচ্ছে। Log-এ "IP conflict" দেখাচ্ছে। ওই IP-টা কে ব্যবহার করছে বের করতে হবে।',
  o:[['ARP table / DHCP lease দেখে কোন MAC ওই IP নিয়েছে খুঁজব',2,'দেখা গেল একটা printer-এ হাতে বসানো static IP, DHCP pool-এর ভিতরে পড়েছে।','IP conflict মানে দুই device একই ঠিকানা দাবি করছে।'],
     ['PC-টার IP বদলে অন্য একটা বসিয়ে দেব',1,'PC চলল, কিন্তু printer-এর static IP pool-এ রয়ে গেল — পরের বার অন্য কারো সাথে বাঁধবে।','লক্ষণ সরালে কারণ থাকে; pool থেকে static ঠিকানা আলাদা রাখতে হয়।'],
     ['Printer বন্ধ করে দেব স্থায়ীভাবে',0,'Printer বন্ধে conflict গেল, কিন্তু ছাপার কাজ বন্ধ — সমাধান নয়, আত্মসমর্পণ।','Device বন্ধ করা সমাধান নয়, ঠিকানা সাজানো সমাধান।']]},
 {q:'Printer-এর IP pool-এর বাইরে সরানো হলো। এখন বস জানতে চান, এমন ঘটনা আবার হলে দ্রুত ধরার ব্যবস্থা কী?',
  o:[['Monitoring + DHCP reservation + switch-এ STP চালু রাখব',2,'তিনটাই জায়গামতো: নজরদারি, ঠিকানা সংরক্ষণ, loop প্রতিরোধ।','প্রতিরোধ চিকিৎসার চেয়ে সস্তা: monitoring, reservation, STP।'],
     ['প্রতিবার সমস্যা হলে আমাকে ফোন করলেই হবে',1,'কাজ চলবে, কিন্তু রাত-বিরাতে ফোন আর অপেক্ষা — ব্যবস্থা নয়, নির্ভরতা।','মানুষ-নির্ভর ব্যবস্থা মানুষের অনুপস্থিতিতে ভাঙে।'],
     ['আরো দামি router কিনলেই সব ঠিক',0,'দামি router-ও loop আর conflict আটকায় না নিজে থেকে।','যন্ত্রের দাম নয়, configuration-ই সুরক্ষা।']]},
  {q:'একটা PC-তে IP ঠিক, DNS ঠিক, কিন্তু নিজের floor-এর বাইরে কিছুই খুলছে না। পাশের PC ঠিক চলছে। দুটোর setting মিলিয়ে একটা জিনিস আলাদা।',
  o:[['Default gateway-এর ঠিকানা মিলিয়ে দেখব',2,'Gateway ভুল বসানো ছিল; ঠিক করতেই বাইরের পথ খুলল।','নিজের network-এর বাইরে যেতে default gateway লাগে।'],
     ['আবার DNS বদলে দেখব',1,'নাম মিলল, কিন্তু প্যাকেট বাইরে যাওয়ার পথই পেল না।','নাম মেলা আর পথ পাওয়া আলাদা ধাপ।'],
     ['PC-টা অন্য floor-এ নিয়ে যাব',0,'সেখানে চলল, ফিরিয়ে আনতেই আবার বন্ধ — কারণ সঙ্গে ফিরল।','জায়গা বদলালে setting-এর ভুল বদলায় না।']]},
 {q:'ওয়াই-ফাই মাঝে মাঝে খুব ধীর, বিশেষ করে দুপুরে যখন পাশের অফিসের সবাই অনলাইনে। তারে লাগালে গতি ঠিক।',
  o:[['কোন channel-এ ভিড় বেশি দেখে কম ভিড়ের channel বাছব',2,'ভিড়ের channel ছেড়ে ফাঁকা channel-এ যেতেই গতি স্থির হলো।','Wi-Fi channel ভাগ করা মাধ্যম; ভিড় মানেই ধীর।'],
     ['Router-এর antenna বড় লাগাব',1,'Signal বাড়ল, কিন্তু ভিড়ের ধাক্কাধাক্কি রয়ে গেল।','Signal শক্তি আর channel-ভিড় আলাদা সমস্যা।'],
     ['সবার ফোনের Wi-Fi বন্ধ রাখতে বলব',0,'কিছুক্ষণ ভালো, তারপর আবার সবাই চালু করল।','মানুষের আচরণের উপর নির্ভর করা সমাধান টেকে না।']]},
 {q:'হিসাব বিভাগের PC আর অতিথিদের ল্যাপটপ একই switch-এ। অতিথিরা হিসাবের printer পর্যন্ত পৌঁছে যাচ্ছে।',
  o:[['VLAN দিয়ে দুই দলকে আলাদা network-এ ভাগ করব',2,'একই switch, কিন্তু যুক্তিতে আলাদা জগৎ — অতিথি আর ভিতরে ঢুকতে পারল না।','VLAN এক যন্ত্রে একাধিক আলাদা network বানায়।'],
     ['Printer-এর নাম বদলে গোপন রাখব',1,'নাম লুকাল, কিন্তু IP জানলেই পৌঁছানো যায়।','নাম লুকানো সুরক্ষা নয়।'],
     ['অতিথিদের তার খুলে দেব',0,'অতিথির কাজ বন্ধ, সমস্যার গোড়া রয়ে গেল।','বন্ধ করা আর আলাদা করা এক নয়।']]},
 {q:'{name} বাসা থেকে অফিসের PC-তে সরাসরি ঢুকতে চায়, কিন্তু PC-র IP 192.168 দিয়ে শুরু। বাইরে থেকে ওই ঠিকানায় পৌঁছানো যাচ্ছে না।',
  o:[['NAT-এর কারণে private IP বাইরে থেকে সরাসরি মেলে না; VPN ব্যবহার করব',2,'VPN দিয়ে নিরাপদে ভিতরে ঢোকা গেল, ঠিকানার ঝামেলাও মিটল।','Private IP ইন্টারনেটে সরাসরি চলাচল করে না; NAT তা অনুবাদ করে।'],
     ['PC-র IP মুখস্থ করে বারবার চেষ্টা করব',0,'ঠিকানা ঠিকই আছে, পথটাই নেই বাইরে থেকে।','ঠিকানা জানা আর পৌঁছাতে পারা আলাদা।'],
     ['Router-এর সব port খুলে দেব',1,'ঢোকা গেল, কিন্তু পুরো network বাইরের জন্য খুলে গেল।','সব দরজা খোলা সুবিধা নয়, ঝুঁকি।']]},
 {q:'ভিডিও মিটিং চলাকালে কেউ বড় file download শুরু করলেই কথা আটকে যায়। মোট bandwidth কিন্তু যথেষ্ট মনে হয়।',
  o:[['QoS দিয়ে মিটিংয়ের traffic-কে অগ্রাধিকার দেব',2,'Download চললেও কথা আর আটকাল না।','QoS জরুরি traffic আগে পাঠায়।'],
     ['Download নিষিদ্ধ করে দেব',1,'মিটিং বাঁচল, কাজের file আনা বন্ধ হলো।','নিষেধাজ্ঞা শেষ উপায়, অগ্রাধিকার প্রথম।'],
     ['আরো bandwidth কিনব শুধু',0,'ব্যান্ডউইথ বাড়ল, কিন্তু ভিড়ের মুহূর্তে আবার আটকাল।','অগ্রাধিকার ছাড়া বড় পথেও জট হয়।']]},
 {q:'Firewall log-এ দেখা যাচ্ছে বাইরে থেকে একের পর এক নানা port-এ চেষ্টা হচ্ছে, একই ঠিকানা থেকে।',
  o:[['Port scan হচ্ছে ধরে ওই ঠিকানা block ও অপ্রয়োজনীয় port বন্ধ করব',2,'চেষ্টা থামল, খোলা দরজার তালিকাও ছোট হলো।','Port scan মানে খোলা দরজা খোঁজা; কম দরজা, কম ঝুঁকি।'],
     ['Log মুছে ফেলব, চোখে না পড়লেই শান্তি',0,'Log গেল, চেষ্টা চলতেই থাকল অদৃশ্যে।','প্রমাণ মোছা সুরক্ষা নয়।'],
     ['সব port খুলে দিলে scan থামবে',1,'Scan থামল বটে, কারণ সব দরজাই খোলা পেয়ে গেল।','সব খুলে দেওয়া আত্মসমর্পণ।']]},
 {q:'সব ঠিক হওয়ার পর {name} বলল, "পরের বার আবার গোড়া থেকে ভাবতে হবে।"',
  o:[['Network-এর ছক, IP তালিকা আর বদলের log লিখে রাখব',2,'পরের ঘটনায় ছক দেখেই অর্ধেক পথ এগোনো গেল।','Documentation পরের সমস্যার অর্ধেক সমাধান।'],
     ['মনে রাখলেই হবে, লেখার দরকার নেই',1,'মনে থাকল কিছুদিন, ছুটিতে গেলেই সব অন্ধকার।','স্মৃতি ব্যবস্থা নয়।'],
     ['প্রতিবার নতুন করে সাজাব',0,'প্রতিবার নতুন সাজানো মানেই প্রতিবার নতুন ভুলের সুযোগ।','স্থির ছকই নির্ভরযোগ্য।']]},
 {q:'শেষ পরীক্ষা: নতুন একটা floor-এ {num}টা PC বসবে। IP পরিকল্পনায় কোনটা ঠিক?',
  o:[['Subnet ভাগ করে DHCP pool, static-এর জন্য আলাদা range রাখব',2,'পরিকল্পনা পরিষ্কার: pool আর static আলাদা, ভবিষ্যতে বাড়ানোও সহজ।','Subnet পরিকল্পনা মানে ঠিকানার হিসাব আগে, ঝামেলা পরে নয়।'],
     ['সবাইকে একই বড় network-এ ছেড়ে দেব, যা হয় হবে',0,'Broadcast আর খোঁজাখুঁজি বাড়ল, সমস্যা হলে জায়গা খুঁজে পাওয়া কঠিন।','ভাগ না করলে broadcast domain বড় হয়, দোষ খোঁজা কঠিন।'],
     ['প্রতিটা PC-তে হাতে IP বসাব, নিয়ন্ত্রণ থাকবে',1,'নিয়ন্ত্রণ থাকল, কিন্তু {num}টা PC-র হিসাব রাখতে গিয়ে ভুল অনিবার্য।','হাতে হিসাব ছোট সংখ্যায় চলে, বড় সংখ্যায় automation লাগে।']]}]},
{id:'db',icon:'🗄️',title:'Database',sub:'রিপোর্ট ধীর, ডেটা উধাও?',color:'#2fbf9b',
 vars:{name:['নুসরাত','আরিফ','দীপা','হাসান'],place:['ই-কমার্স সাইট','ব্যাংকের রিপোর্টিং সিস্টেম','হাসপাতালের রোগী-তথ্য','বিশ্ববিদ্যালয়ের ফলাফল সিস্টেম'],num:['৫ লাখ','১২ লাখ','৮০ হাজার','৩ লাখ']},
 steps:[
 {q:'{place}-এ রিপোর্ট তৈরি হতে আগে লাগত ১০ সেকেন্ড, এখন ৪ মিনিট। Table-এ row {num}। {name} বলল, "সার্ভার আপগ্রেড করলেই হবে।" প্রথমে কী দেখবেন?',
  o:[['Query-টা কীভাবে চলছে — execution plan দেখব',2,'Plan-এ দেখা গেল পুরো table scan হচ্ছে, index ব্যবহার হচ্ছে না।','ধীর query-র প্রথম সাক্ষী execution plan।'],
     ['সার্ভারের RAM বাড়িয়ে দেব',0,'RAM বাড়ল, সময় প্রায় একই — সমস্যা memory নয়, পথ।','যন্ত্র বড় করলে ভুল পথও বড় হয়, ছোট হয় না।'],
     ['রিপোর্ট রাতে চালানোর ব্যবস্থা করব',1,'রাতে চলল, কিন্তু দিনে দরকার হলে আবার ৪ মিনিট।','সময় সরালে সমস্যা সরে না।']]},
 {q:'Plan বলছে WHERE-এর column-এ index নেই। Index বসালে পড়া দ্রুত হবে, কিন্তু লেখা (INSERT/UPDATE) কিছুটা ধীর হবে। এই table-এ লেখা হয় দিনে কয়েকবার, পড়া হয় হাজারবার।',
  o:[['Index বসাব — পড়া-প্রধান table-এ লাভ বেশি',2,'রিপোর্ট ৪ মিনিট থেকে ৮ সেকেন্ডে নামল।','Index পড়া দ্রুত করে, লেখায় সামান্য খরচ; ব্যবহার বুঝে সিদ্ধান্ত।'],
     ['Index বসাব না, লেখা ধীর হওয়ার ঝুঁকি নেব না',0,'লেখা আগের মতোই রইল, রিপোর্টও ৪ মিনিটই রইল।','ঝুঁকি এড়াতে গিয়ে নিশ্চিত ক্ষতি মেনে নেওয়া হলো।'],
     ['সব column-এ index বসিয়ে দেব',1,'রিপোর্ট দ্রুত হলো, কিন্তু লেখা লক্ষণীয় ধীর আর জায়গা ফুলে গেল।','অপ্রয়োজনীয় index খরচ বাড়ায়, লাভ নয়।']]},
 {q:'এরপর অভিযোগ: একই customer-এর ঠিকানা দুই জায়গায় দুই রকম। একটা table-এ নতুন, আরেকটায় পুরনো।',
  o:[['তথ্য এক জায়গায় রাখব, অন্যখানে শুধু reference (normalization)',2,'ঠিকানা এক জায়গায় থাকায় বদলালে সবখানে একই দেখায়।','এক তথ্য এক জায়গায় — নইলে কোনটা সত্য বোঝা যায় না।'],
     ['দুই জায়গাতেই update করার নিয়ম বানাব',1,'নিয়ম চলল কিছুদিন, তারপর একবার এক জায়গা বাদ পড়ল আবার।','মানুষের মনে রাখার উপর নির্ভর করা নিয়ম ভাঙে।'],
     ['পুরনো table মুছে ফেলব',0,'মুছতে গিয়ে দেখা গেল ওখানে এমন তথ্যও আছে যা আর কোথাও নেই।','মোছার আগে কী আছে জানতে হয়।']]},
 {q:'টাকা পাঠানোর সময় মাঝপথে সার্ভার বন্ধ হয়ে এক অ্যাকাউন্ট থেকে টাকা কেটেছে, অন্যটায় জমা হয়নি।',
  o:[['দুই কাজ এক transaction-এ বাঁধব — হয় দুটোই, নয় কোনোটাই নয়',2,'এরপর মাঝপথে বন্ধ হলেও হয় পুরোটা হয়, নয় আগের অবস্থা ফেরে।','Transaction-এর atomicity: সব অথবা কিছুই নয়।'],
     ['প্রতিদিন রাতে মিলিয়ে দেখে ঠিক করব',1,'মেলানো যায়, কিন্তু সারাদিন ভুল হিসাব দেখে গ্রাহক আতঙ্কিত হয়।','পরে মেলানো যায়, কিন্তু মাঝের সময়টা ভুল থাকে।'],
     ['সার্ভার বন্ধ না হওয়ার ব্যবস্থা করব',0,'ভালো ব্যবস্থাতেও বিদ্যুৎ যায়; বন্ধ হওয়ার সম্ভাবনা শূন্য হয় না।','ব্যর্থতা ধরে নিয়ে নকশা করতে হয়।']]},
 {q:'দুইজন একই row একসাথে বদলাতে গিয়ে একজন আরেকজনের লেখা মুছে দিচ্ছে (lost update)।',
  o:[['Locking বা version check ব্যবহার করব',2,'দ্বিতীয়জন সতর্কবার্তা পেল: তথ্য বদলে গেছে, আবার দেখুন।','একসাথে লেখার সংঘর্ষ lock/version দিয়ে সামলাতে হয়।'],
     ['একজনকে লেখার অনুমতি বন্ধ করে দেব',1,'সংঘর্ষ গেল, কাজও অর্ধেক গেল।','অনুমতি কেড়ে নেওয়া সমাধান নয়।'],
     ['যার লেখা শেষে থাকবে সেটাই মেনে নেব',0,'নীরবে তথ্য হারাতে থাকল, কেউ জানলও না।','নীরব তথ্য-হারানো সবচেয়ে বিপজ্জনক।']]},
 {q:'Backup নেওয়া হয় সপ্তাহে একবার। গতকালের তথ্য হারালে কতটা ক্ষতি?',
  o:[['সপ্তাহের তথ্য ঝুঁকিতে — backup ঘন ঘন + restore পরীক্ষা দরকার',2,'দৈনিক backup আর মাসে একবার restore মহড়া চালু হলো।','Backup আছে বলা আর restore হয় বলা এক নয় — পরীক্ষা করতে হয়।'],
     ['Backup তো আছেই, চিন্তা নেই',0,'Restore করতে গিয়ে দেখা গেল file-টাই অসম্পূর্ণ ছিল।','পরীক্ষা না করা backup আশা মাত্র।'],
     ['তথ্য হারালে আবার entry দেব',1,'{num} row আবার entry — সপ্তাহের কাজ, ভুলসহ।','পুনরায় entry সবচেয়ে দামি backup।']]},
 {q:'একটা query-তে user-এর লেখা সরাসরি বসানো হচ্ছে। {name} সন্দেহ করল এতে ঝুঁকি আছে।',
  o:[['Parameterized query ব্যবহার করব — SQL injection আটকাবে',2,'User-এর লেখা এখন তথ্য হিসেবে যায়, নির্দেশ হিসেবে নয়।','SQL injection রোধে parameterized query-ই নিয়ম।'],
     ['খারাপ শব্দগুলো filter করে দেব',1,'কিছু আক্রমণ আটকাল, নতুন কৌশল আবার ফাঁক গলল।','Filter তালিকা সবসময় অসম্পূর্ণ থাকে।'],
     ['User-রা ভালো, ঝুঁকি নেই',0,'একজন কৌতূহলী user-ই পুরো table দেখে ফেলল।','বিশ্বাস সুরক্ষা নয়।']]},
  {q:'রিপোর্টে একই order বারবার দেখাচ্ছে, মোট টাকাও ফুলে গেছে। JOIN করার পর থেকেই এমন।',
  o:[['JOIN-এর শর্ত মিলছে কিনা আর এক-থেকে-অনেক সম্পর্ক দেখব',2,'এক order-এর অনেক item থাকায় row বেড়ে যাচ্ছিল; হিসাব আলাদা করে ঠিক হলো।','JOIN-এ row বাড়া স্বাভাবিক; যোগফলে সাবধান।'],
     ['DISTINCT বসিয়ে দেব সবখানে',1,'দেখতে ঠিক হলো, কিন্তু আসল হিসাবের ভুল লুকিয়ে রইল।','DISTINCT লক্ষণ ঢাকে, কারণ নয়।'],
     ['রিপোর্টের মোট হাতে ঠিক করে দেব',0,'আজ ঠিক, কাল আবার ফুলবে।','হাতে ঠিক করা হিসাব টেকে না।']]},
 {q:'কিছু গ্রাহকের ফোন নম্বর শূন্য দিয়ে শুরু, কিন্তু সংরক্ষণের পর শূন্যটা হারিয়ে যাচ্ছে।',
  o:[['ফোন নম্বর সংখ্যা নয়, লেখা (text) হিসেবে রাখব',2,'শূন্যসহ পুরো নম্বরই থাকল।','যে সংখ্যায় হিসাব হয় না, তা text।'],
     ['সামনে একটা অঙ্ক জুড়ে দেব',1,'শূন্য বাঁচল, কিন্তু নম্বরটাই বদলে গেল।','তথ্য বদলে সংরক্ষণ করা যায় না।'],
     ['গ্রাহককে শূন্য ছাড়া নম্বর দিতে বলব',0,'গ্রাহকের নম্বর তো তারই; ব্যবস্থা বদলাতে হয়।','তথ্যের ধরন বাছাই নকশার কাজ।']]},
 {q:'একই ইমেইল দিয়ে দুইবার অ্যাকাউন্ট খোলা যাচ্ছে, পরে লগইনে গণ্ডগোল।',
  o:[['ইমেইল column-এ UNIQUE বাধা দেব',2,'দ্বিতীয়বার একই ইমেইল ঢুকতেই বাধা পেল।','অনন্যতা database-এর বাধা দিয়েই নিশ্চিত হয়।'],
     ['খোলার আগে code-এ খুঁজে দেখব আছে কিনা',1,'সাধারণত আটকাল, কিন্তু একই মুহূর্তে দুই চেষ্টায় দুটোই ঢুকে গেল।','খুঁজে দেখা আর ঢোকানোর মাঝের ফাঁকেই race হয়।'],
     ['দুই অ্যাকাউন্ট মিলিয়ে নিতে বলব ব্যবহারকারীকে',0,'ঝামেলা ব্যবহারকারীর ঘাড়ে গেল, কারণ রয়ে গেল।','নকশার ভুল ব্যবহারকারীর নয়।']]},
 {q:'গড় হিসাব (AVG) প্রত্যাশার চেয়ে বেশি আসছে; অনেক row-তে মান ফাঁকা (NULL)।',
  o:[['NULL গড়ে ধরা হয় না — ফাঁকা মানে শূন্য নয়, অজানা',2,'হিসাবের অর্থ পরিষ্কার হলো; দরকার হলে শূন্য ধরে আলাদা হিসাব করা গেল।','NULL মানে অজানা, শূন্য নয়।'],
     ['ফাঁকা জায়গায় শূন্য বসিয়ে দেব সব',1,'গড় নামল, কিন্তু অজানা তথ্য শূন্য হয়ে মিথ্যা বলল।','অজানাকে শূন্য বানানো তথ্য বিকৃতি।'],
     ['গড়ের বদলে যোগফল দেখাব',0,'প্রশ্ন বদলে গেল, উত্তর মিলল না।','প্রশ্ন এড়ানো উত্তর নয়।']]},
 {q:'দুইটা কাজ একে অপরকে আটকে deadlock হচ্ছে মাঝে মাঝে; দুটোই দুই table উল্টো ক্রমে ছোঁয়।',
  o:[['সব কাজে table ছোঁয়ার একই ক্রম মানব',2,'ক্রম এক হতেই গোল অপেক্ষা ভাঙল।','একই ক্রমে lock নিলে deadlock কমে।'],
     ['একটা কাজ বন্ধ করে দেব স্থায়ীভাবে',1,'আটকানো গেল, কাজও গেল।','বন্ধ করা শেষ উপায়।'],
     ['আরো শক্তিশালী সার্ভার নেব',0,'গতি বাড়ল, গোল অপেক্ষা একই রইল।','Deadlock গতির সমস্যা নয়, ক্রমের।']]},
 {q:'তালিকার পাতা বদলাতে গেলে শেষের দিকে খুব ধীর; OFFSET বড় হলেই এমন হয়।',
  o:[['শেষ দেখা id ধরে পরের পাতা আনব (cursor pagination)',2,'শেষ পাতাও প্রথম পাতার মতো দ্রুত হলো।','বড় OFFSET মানে অনেক row ফেলে দেওয়া; cursor সরাসরি লাফ দেয়।'],
     ['সব তথ্য এক পাতায় দেখাব',1,'পাতা বদল গেল, কিন্তু {num} row একসাথে আসতে গিয়ে আরো ধীর।','সব একসাথে আনা সমাধান নয়।'],
     ['ব্যবহারকারীকে ধৈর্য ধরতে বলব',0,'ধৈর্য ফুরাল, ব্যবহারকারীও গেল।','অপেক্ষা চাওয়া নকশা নয়।']]},
 {q:'ভুল করে একটা table-এর তথ্য মুছে গেছে এক ঘণ্টা আগে। Backup আছে গত রাতের, কিন্তু সকালের কাজও দরকার।',
  o:[['Point-in-time recovery দিয়ে মোছার ঠিক আগের মুহূর্তে ফিরব',2,'সকালের কাজসহ তথ্য ফিরল, শুধু মোছাটাই বাদ গেল।','Log থাকলে নির্দিষ্ট মুহূর্তে ফেরা যায়।'],
     ['গত রাতের backup-ই বসিয়ে দেব',1,'তথ্য ফিরল, সকালের সব কাজ হারিয়ে।','পুরনো backup মানে মাঝের কাজ হারানো।'],
     ['আবার entry দিতে বলব সবাইকে',0,'সপ্তাহের কাজ, ভুলসহ ফিরল।','পুনরায় entry সবচেয়ে দামি পথ।']]},
 {q:'শেষে বস জানতে চান, database সুস্থ রাখতে নিয়মিত কী করবেন?',
  o:[['Slow query নজরদারি, index পর্যালোচনা, backup restore মহড়া',2,'তিনটাই মিলে সুস্থতার ছক সম্পূর্ণ হলো।','নজরদারি, রক্ষণাবেক্ষণ, মহড়া — এই তিনে database বাঁচে।'],
     ['সমস্যা হলেই দেখব',1,'সমস্যা হবে, তারপর দৌড় — প্রতিবারই দেরি।','প্রতিক্রিয়াশীল ব্যবস্থা সবসময় পিছিয়ে থাকে।'],
     ['বছরে একবার নতুন সার্ভার কিনব',0,'নতুন সার্ভারেও পুরনো query ধীরই থাকল।','যন্ত্র বদলালে নকশার দোষ বদলায় না।']]}]},
{id:'os',icon:'💻',title:'Operating System',sub:'কম্পিউটার হ্যাং, কাজ আটকে',color:'#b78bff',
 vars:{name:['সুমন','রিয়া','করিম','নীলা'],place:['অফিসের PC','ল্যাবের কম্পিউটার','বাসার ল্যাপটপ','সার্ভার রুমের মেশিন'],num:['৯৮','৮৫','১০০','৯২']},
 steps:[
 {q:'{place} হঠাৎ খুব ধীর। {name} বলল CPU {num}%। প্রথমে কী দেখবেন?',
  o:[['কোন process CPU খাচ্ছে, সেটা দেখব',2,'একটা process-ই প্রায় পুরো CPU নিচ্ছে, বাকিরা অপেক্ষায়।','ধীরতার প্রথম সাক্ষী: কে সম্পদ খাচ্ছে।'],
     ['Restart দিয়ে দেব',0,'Restart-এ ঠিক হলো, কাল আবার একই — কারণ অজানা রইল।','Restart লক্ষণ সরায়, কারণ লুকায়।'],
     ['আরো RAM লাগাব',1,'RAM বাড়ল, CPU-খাওয়া process আগের মতোই চলল।','CPU-র সমস্যা RAM দিয়ে সারে না।']]},
 {q:'ওই process-টা একটা হিসাবের program, অনেকক্ষণ ধরে চলছে, শেষ হচ্ছে না। Memory-ও বাড়ছেই।',
  o:[['Infinite loop বা memory leak সন্দেহ করব',2,'Code-এ দেখা গেল loop-এর শেষ শর্ত কখনো সত্য হয় না।','শেষ না হওয়া + বাড়তে থাকা memory = loop/leak-এর গন্ধ।'],
     ['আরো সময় দেব, শেষ হবেই',0,'ঘণ্টা গেল, memory ভরে অন্য program-ও বন্ধ হতে লাগল।','অপেক্ষা সব সমস্যার ওষুধ নয়।'],
     ['Program-টা মুছে ফেলব',1,'মুছলে কাজটাই বন্ধ; দরকার ছিল code ঠিক করা।','যন্ত্র মুছলে কাজও মুছে যায়।']]},
 {q:'আরেকটা program খুললেই "memory full" আসে, অথচ RAM-এর অর্ধেক খালি দেখায়।',
  o:[['Virtual memory / swap আর process-এর নিজের সীমা দেখব',2,'দেখা গেল swap বন্ধ, আর program-টা বড় টুকরো একসাথে চাইছে।','খালি RAM থাকলেও ঠিকানা-জায়গা বা swap-এর অভাবে আটকাতে পারে।'],
     ['RAM নষ্ট, বদলে ফেলব',0,'নতুন RAM-এও একই বার্তা — দোষ যন্ত্রে ছিল না।','বার্তা পড়ে কারণ বুঝতে হয়, যন্ত্র বদলানো পরে।'],
     ['সব program বন্ধ করে একটা চালাব',1,'চলল, কিন্তু একসাথে কাজ করার সুবিধাই গেল।','Multitasking ছাড়া আধুনিক OS অর্থহীন।']]},
 {q:'দুইটা program একে অপরের জন্য অপেক্ষা করে আটকে আছে — কেউ এগোচ্ছে না।',
  o:[['Deadlock: দুজনেই অন্যের ধরা resource চাইছে',2,'একটাকে থামিয়ে resource ছাড়াতেই অন্যটা এগোল।','Deadlock মানে গোল অপেক্ষা; ভাঙতে হয় একদিক ছেড়ে।'],
     ['দুজনকেই আরো CPU দেব',0,'CPU বাড়লেও অপেক্ষা কমল না — তারা CPU চাইছে না, resource চাইছে।','অপেক্ষার সমস্যা গতিতে সারে না।'],
     ['দুজনকেই বন্ধ করে দেব',1,'আটকানো গেল, দুজনের কাজও গেল।','সব বন্ধ করা শেষ উপায়, প্রথম নয়।']]},
 {q:'File খুলতে গিয়ে "permission denied"। {name} admin হলেও খুলছে না।',
  o:[['File-এর permission আর owner দেখব',2,'Owner অন্য user, পড়ার অনুমতিও নেই — ঠিক করতেই খুলল।','Permission denied মানে অনুমতির হিসাব মেলেনি।'],
     ['Antivirus বন্ধ করে দেব',0,'Antivirus বন্ধেও একই বার্তা, ঝুঁকি শুধু বাড়ল।','সুরক্ষা বন্ধ করা রোগ নির্ণয় নয়।'],
     ['File-টা অন্য নামে copy করব',1,'Copy-তেও অনুমতি লাগল — পড়তেই পারছে না তো copy কীভাবে।','পড়ার অনুমতি ছাড়া copy-ও হয় না।']]},
 {q:'Disk প্রায় ভরা, জায়গা খালি করলেও দুদিনে আবার ভরে যায়।',
  o:[['কোন folder বাড়ছে খুঁজব — log file সন্দেহে',2,'একটা log প্রতিদিন গিগাবাইট বাড়ছিল, rotation ছিল না।','বাড়তে থাকা জিনিসের নাম জানলেই সমাধান অর্ধেক।'],
     ['বড় disk কিনব',1,'জায়গা বাড়ল, বাড়ার গতিও একই — আবার ভরবে, দেরিতে।','বড় পাত্রে ফুটো সারে না।'],
     ['যা পাই মুছে দেব',0,'দরকারি file-ও গেল, log আবার বাড়তে থাকল।','অন্ধ মোছা বিপজ্জনক।']]},
 {q:'Program চালু হলেই অন্য সব ধীর, কিন্তু CPU মোটেও ভরা নয়। Disk-এর আলো জ্বলেই আছে।',
  o:[['I/O bottleneck: disk-এর জন্য সবাই অপেক্ষা করছে',2,'ওই program প্রচুর ছোট file পড়ছে; SSD-তে সরাতেই গতি ফিরল।','CPU খালি কিন্তু ধীর মানে অপেক্ষা অন্য কোথাও — প্রায়ই disk।'],
     ['CPU আপগ্রেড করব',0,'নতুন CPU-ও disk-এর জন্য অপেক্ষাই করল।','Bottleneck যেখানে, উন্নতি সেখানে।'],
     ['Program-টা রাতে চালাব',1,'রাতে চলল, দিনের দরকার মিটল না।','সময় সরানো সমাধান নয়।']]},
  {q:'একটা program বন্ধ হয়েছে, কিন্তু তালিকায় এখনো zombie হয়ে ঝুলে আছে।',
  o:[['Parent process ফল সংগ্রহ করছে না; parent-কে ঠিক করব',2,'Parent ঠিক হতেই zombie সরে গেল।','Zombie মানে শেষ, কিন্তু parent খবর নেয়নি।'],
     ['মেশিন restart দেব প্রতিবার',1,'সরল, কিন্তু প্রতিবার restart কাজের ক্ষতি।','লক্ষণ সরানো কারণ সারায় না।'],
     ['Zombie-কে আবার kill করব',0,'মৃতকে আবার মারা যায় না; অপেক্ষা parent-এর।','Zombie ইতিমধ্যে শেষ।']]},
 {q:'Program অনেকক্ষণ চললে "too many open files" বলে থামে।',
  o:[['File খুলে বন্ধ করা হচ্ছে কিনা দেখব — descriptor leak',2,'প্রতিটা খোলা file বন্ধ না হওয়ায় সীমা ভরছিল; ঠিক হতেই থামল।','খোলা সম্পদ বন্ধ না করলে সীমা ভরে।'],
     ['সীমা বাড়িয়ে দেব শুধু',1,'আরো দেরিতে থামল, থামলই।','সীমা বাড়ালে leak সারে না।'],
     ['Program প্রতিদিন restart দেব',0,'চলল, কিন্তু কারণ অজানা রইল।','Restart অভ্যাস নয়, মহড়া হতে পারে।']]},
 {q:'RAM ভরতেই মেশিন প্রায় থেমে গেছে, disk-এর আলো নিভছেই না।',
  o:[['Swap-এ অতিরিক্ত আসা-যাওয়া (thrashing) হচ্ছে; memory চাপ কমাব',2,'একসাথে চলা কাজ কমাতেই গতি ফিরল।','Thrashing-এ সময় যায় অদলবদলে, কাজে নয়।'],
     ['আরো program খুলব, কাজ ভাগ হবে',0,'চাপ আরো বাড়ল, মেশিন আরো ধীর।','ভিড়ে আরো ভিড় সমাধান নয়।'],
     ['Swap বন্ধ করে দেব হঠাৎ',1,'কিছু program সরাসরি বন্ধ হয়ে গেল।','হঠাৎ বন্ধে কাজ হারায়।']]},
 {q:'গুরুত্বপূর্ণ কাজটা সবসময় পিছিয়ে থাকে, ছোট ছোট কাজ আগে শেষ হয়।',
  o:[['Priority আর starvation দেখব; বয়স অনুযায়ী অগ্রাধিকার বাড়াব (aging)',2,'অপেক্ষা বাড়লে অগ্রাধিকার বেড়ে কাজটা এগোল।','Aging অনাহার (starvation) রোধ করে।'],
     ['ছোট কাজ নিষিদ্ধ করব',1,'বড় কাজ এগোল, ছোটগুলো জমে গেল।','একদলকে থামানো ভারসাম্য নয়।'],
     ['আরো CPU লাগাব শুধু',0,'গতি বাড়ল, ক্রমের অন্যায় রয়ে গেল।','ক্রমের সমস্যা গতিতে সারে না।']]},
 {q:'মেশিন চালু হলে একটা সেবা মাঝে মাঝে ব্যর্থ হয়, হাতে চালালে ঠিক চলে।',
  o:[['সেবাটা অন্য সেবার উপর নির্ভরশীল; চালুর ক্রম ঠিক করব',2,'নির্ভরতা মেনে ক্রম সাজাতেই প্রতিবার উঠল।','Dependency ছাড়া চালু হলে ব্যর্থতা স্বাভাবিক।'],
     ['প্রতিবার হাতে চালাব',1,'চলল, কিন্তু মানুষ না থাকলে থামে।','হাতের উপর নির্ভরতা ব্যবস্থা নয়।'],
     ['সেবাটা মুছে ফেলব',0,'ব্যর্থতা গেল, সেবাও গেল।','মোছা শেষ উপায়।']]},
 {q:'দুই মেশিনের ঘড়িতে কয়েক মিনিট ফারাক; log মেলাতে গিয়ে ঘটনার ক্রম উল্টে যাচ্ছে।',
  o:[['NTP দিয়ে সব মেশিনের সময় এক সূত্রে মেলাব',2,'ঘড়ি মিলতেই log-এর ক্রম পরিষ্কার হলো।','সময় না মিললে ঘটনার ক্রম মেলে না।'],
     ['যে log আগে দেখব সেটাই আগে ধরে নেব',0,'ক্রম ভুল বুঝে ভুল সিদ্ধান্ত হলো।','দেখার ক্রম ঘটনার ক্রম নয়।'],
     ['প্রতিদিন হাতে ঘড়ি মেলাব',1,'মিলল, পরদিন আবার ফারাক।','হাতে মেলানো টেকে না।']]},
 {q:'{name}-এর program হঠাৎ বন্ধ, বার্তা: segmentation fault।',
  o:[['ভুল memory ঠিকানায় হাত পড়েছে; code-এ সীমানা যাচাই করব',2,'তালিকার বাইরে পড়তে যাওয়াই কারণ ছিল।','Segfault মানে অবৈধ memory ছোঁয়া।'],
     ['আরো RAM দিলেই ঠিক হবে',1,'RAM বাড়ল, ভুল ঠিকানা একই রইল।','ঠিকানার ভুল জায়গা বাড়ালে সারে না।'],
     ['বার্তা লুকিয়ে আবার চালাব',0,'আবার একই জায়গায় পড়ল।','লুকানো বার্তা কারণ সরায় না।']]},
 {q:'শেষে {name} জানতে চায়, মেশিন সুস্থ রাখতে নিয়মিত কী দেখবে?',
  o:[['CPU/memory/disk নজরদারি, update, অপ্রয়োজনীয় startup বন্ধ',2,'তিনটাই মিলে সুস্থতার ছক দাঁড়াল।','নজরদারি আর রক্ষণাবেক্ষণেই OS সুস্থ থাকে।'],
     ['ধীর হলেই restart',1,'Restart সাময়িক স্বস্তি, কারণ জমতেই থাকে।','লক্ষণ চাপা দিলে রোগ বাড়ে।'],
     ['কিছুই না, চলছে তো',0,'একদিন হঠাৎ থামল, তখন প্রস্তুতি ছিল না।','অবহেলা একদিন বিল পাঠায়।']]}]},
{id:'sec',icon:'🛡️',title:'Cyber Security',sub:'সন্দেহজনক মেইল, অদ্ভুত লগইন',color:'#ff7a7a',
 vars:{name:['ফারহান','শারমিন','তৌহিদ','পলাশ'],place:['অ্যাকাউন্টস বিভাগ','মানবসম্পদ বিভাগ','বিক্রয় দল','পরিচালকের অফিস'],num:['৩','৫','২','৭']},
 steps:[
 {q:'{place}-এ একটা মেইল এসেছে: "আপনার পাসওয়ার্ড আজই বদলান, এখানে ক্লিক করুন।" প্রেরকের ঠিকানা প্রায় আসলের মতো, এক অক্ষর আলাদা। {name} ক্লিক করতে যাচ্ছিল।',
  o:[['থামাব — এটা phishing-এর লক্ষণ, IT-কে জানাব',2,'মেইলটা ভুয়া প্রমাণিত হলো, আরো কয়েকজনের কাছেও গিয়েছিল।','তাড়া + ভুয়া ঠিকানা + ক্লিকের চাপ = phishing।'],
     ['ক্লিক করে দেখব কী হয়',0,'ভুয়া পাতায় পাসওয়ার্ড দেওয়ার আগেই ধরা পড়ল — অল্পের জন্য রক্ষা।','কৌতূহল এখানে সবচেয়ে দামি ভুল।'],
     ['মেইলটা মুছে ফেলব, কাউকে বলব না',1,'নিজে বাঁচল, কিন্তু সহকর্মীরা জানল না — একজন ক্লিক করল।','সতর্কবার্তা ভাগ করলে সবাই বাঁচে।']]},
 {q:'এক সহকর্মী ক্লিক করে পাসওয়ার্ড দিয়েই ফেলেছে। এখন প্রথম কাজ?',
  o:[['সাথে সাথে আসল সাইটে পাসওয়ার্ড বদল + সব session logout',2,'আক্রমণকারীর ঢোকার পথ বন্ধ হলো সময়মতো।','পাসওয়ার্ড ফাঁস হলে প্রথম কাজ বদলানো ও session বন্ধ।'],
     ['দেখি কী হয়, তারপর ব্যবস্থা',0,'এর মধ্যে অচেনা জায়গা থেকে লগইন হয়ে গেল।','অপেক্ষা আক্রমণকারীকে সময় দেয়।'],
     ['কম্পিউটার বন্ধ করে রাখব',1,'মেশিন বন্ধ, কিন্তু পাসওয়ার্ড তো বাইরে — অন্য জায়গা থেকে ঢোকা যায়।','পাসওয়ার্ড ফাঁস মেশিনে আটকে থাকে না।']]},
 {q:'পাসওয়ার্ড বদলের পরও অচেনা লগইনের চেষ্টা চলছে {num} বার।',
  o:[['Two-factor authentication (2FA) চালু করব',2,'পাসওয়ার্ড জানলেও দ্বিতীয় ধাপ ছাড়া ঢোকা গেল না।','2FA পাসওয়ার্ড ফাঁসের ক্ষতি অনেক কমায়।'],
     ['আরো লম্বা পাসওয়ার্ড দেব শুধু',1,'ভালো, কিন্তু ফাঁস হলে আবার একই গল্প।','এক স্তরের সুরক্ষা একবারই ভাঙে।'],
     ['অ্যাকাউন্ট মুছে ফেলব',0,'অ্যাকাউন্ট গেল, কাজও গেল — অপ্রয়োজনীয় আত্মসমর্পণ।','মুছে ফেলা শেষ উপায়।']]},
 {q:'একটা USB পাওয়া গেছে পার্কিংয়ে, গায়ে লেখা "বেতনের তালিকা"।',
  o:[['লাগাব না, IT-র কাছে জমা দেব',2,'USB-তে ক্ষতিকর program ছিল — কৌতূহলের ফাঁদ।','অচেনা USB মানেই ঝুঁকি; লোভনীয় নাম ফাঁদ।'],
     ['লাগিয়ে দেখব কার',0,'লাগাতেই অচেনা program চলতে শুরু করল।','কৌতূহল আক্রমণকারীর সেরা বন্ধু।'],
     ['বাসার কম্পিউটারে লাগাব',1,'ঝুঁকি অফিস থেকে বাসায় গেল, কমল না।','জায়গা বদলালে ঝুঁকি বদলায় না।']]},
 {q:'একটা ফাইল খুলতেই সব document-এর নাম বদলে গেছে, মুক্তিপণ চেয়ে বার্তা।',
  o:[['Network থেকে আলাদা করে IT-কে জানাব, backup থেকে ফেরাব',2,'আলাদা করায় ছড়ানো থামল, backup থেকে ফাইল ফিরল।','Ransomware-এ প্রথম কাজ ছড়ানো থামানো, তারপর backup।'],
     ['মুক্তিপণ দিয়ে দেব',0,'টাকা গেল, ফাইল ফেরার নিশ্চয়তাও নেই।','মুক্তিপণ দিলে ফেরার গ্যারান্টি নেই, উৎসাহ বাড়ে।'],
     ['সব মুছে নতুন করে শুরু করব',1,'কাজ ফিরল সপ্তাহখানেক পরে, অনেক তথ্য হারিয়ে।','Backup থাকলে মোছা লাগে না।']]},
 {q:'সবার পাসওয়ার্ড নীতি কেমন হবে বলে {name} জানতে চায়।',
  o:[['লম্বা ও আলাদা পাসওয়ার্ড + password manager + 2FA',2,'মনে রাখার বোঝা manager নিল, শক্তিও বাড়ল।','লম্বা, অনন্য, manager-এ রাখা — এই তিন নিয়ম।'],
     ['প্রতি মাসে বদলাতে বাধ্য করব',1,'সবাই প্যাটার্ন বানিয়ে ফেলল: Jan2026, Feb2026…','জোর করে বদলালে অনুমানযোগ্য হয়।'],
     ['সবার একই পাসওয়ার্ড, মনে রাখা সহজ',0,'একটা ফাঁস মানেই সব ফাঁস।','ভাগ করা পাসওয়ার্ড মানে ভাগ করা বিপদ।']]},
 {q:'ওয়াই-ফাই-এর পাসওয়ার্ড দেয়ালে লেখা, অতিথিরাও একই network-এ।',
  o:[['অতিথিদের জন্য আলাদা guest network করব',2,'অতিথি ইন্টারনেট পেল, ভিতরের যন্ত্রে পৌঁছাতে পারল না।','Guest network ভিতর-বাইর আলাদা রাখে।'],
     ['পাসওয়ার্ড আরো কঠিন করব, দেয়ালেই থাকবে',1,'কঠিন হলো, কিন্তু দেয়ালে থাকলে কঠিনের মানে নেই।','লিখে রাখা পাসওয়ার্ড পাসওয়ার্ড নয়।'],
     ['অতিথিদের ইন্টারনেটই দেব না',0,'নিরাপদ, কিন্তু কাজের অসুবিধা — আলাদা network-ই উত্তর ছিল।','বন্ধ করা আর আলাদা করা এক নয়।']]},
  {q:'ফোনে বারবার অনুমতির অনুরোধ (push) আসছে লগইনের, {name} বিরক্ত হয়ে একবার অনুমতি দিয়েই ফেলল।',
  o:[['MFA fatigue আক্রমণ; অনুরোধে সংখ্যা মেলানো (number matching) চালু করব',2,'অন্ধ অনুমতি বন্ধ হলো; আক্রমণকারী সংখ্যা জানে না।','বারবার push পাঠিয়ে ক্লান্ত করাই MFA fatigue।'],
     ['Push বন্ধ করে শুধু পাসওয়ার্ড রাখব',1,'বিরক্তি গেল, দ্বিতীয় স্তরও গেল।','স্তর কমানো নিরাপত্তা নয়।'],
     ['অনুমতি দিলেই শান্তি, দিতে বলব',0,'শান্তি মিলল, অ্যাকাউন্টও অন্যের হাতে গেল।','ক্লান্তির অনুমতিই আক্রমণকারীর জয়।']]},
 {q:'একই পাসওয়ার্ড অনেক সাইটে ব্যবহার; এক সাইট ফাঁস হতেই এখানেও লগইনের চেষ্টা।',
  o:[['Credential stuffing; প্রতিটা সাইটে আলাদা পাসওয়ার্ড + manager',2,'এক সাইট ফাঁস হলেও অন্যগুলো অক্ষত রইল।','পুনঃব্যবহৃত পাসওয়ার্ড এক ফাঁসে সব খোলে।'],
     ['পাসওয়ার্ডের শেষে সাইটের নাম জুড়ব',1,'ধরন অনুমান করা সহজ রইল।','অনুমানযোগ্য বদল সুরক্ষা নয়।'],
     ['ফাঁস হওয়া সাইট ব্যবহার বন্ধ করব শুধু',0,'পাসওয়ার্ড তো বাইরে; অন্য সাইটেও চলবে।','ফাঁস পাসওয়ার্ড সবখানে বিপদ।']]},
 {q:'সব কর্মীর অ্যাকাউন্টেই admin ক্ষমতা, সুবিধার জন্য।',
  o:[['Least privilege: যার যতটুকু দরকার ততটুকুই',2,'একটা অ্যাকাউন্ট আক্রান্ত হলেও ক্ষতি ছোট জায়গায় আটকাল।','কম ক্ষমতা মানে কম ক্ষতির পরিধি।'],
     ['Admin থাক, শুধু সাবধানে চলতে বলব',1,'সাবধানতা ভাঙল এক ক্লিকেই।','উপদেশ বাধা নয়।'],
     ['কারো অ্যাকাউন্টই রাখব না',0,'কাজই বন্ধ হয়ে গেল।','বন্ধ করা নিরাপত্তা নয়।']]},
 {q:'Software-এর নিরাপত্তা update এসেছে এক মাস আগে, এখনো লাগানো হয়নি "সময় নেই" বলে।',
  o:[['জানা ফাঁক খোলা আছে; পরীক্ষা করে দ্রুত update লাগাব',2,'ফাঁক বন্ধ হলো আক্রমণের আগেই।','জানা ফাঁক খোলা রাখা আমন্ত্রণ।'],
     ['Update-এ ঝামেলা হতে পারে, থাক',1,'ঝামেলা এড়ানো গেল, ঝুঁকি রয়ে গেল।','পরীক্ষা করে লাগানোই পথ, এড়ানো নয়।'],
     ['ইন্টারনেট থেকে আলাদা করে রাখব সব',0,'কাজের যোগাযোগও বন্ধ হলো।','আলাদা করা সবখানে চলে না।']]},
 {q:'ফোনে একজন নিজেকে IT বিভাগের বলে পাসওয়ার্ডের কোড চাইল, জরুরি বলে তাড়া দিল।',
  o:[['কোড কাউকে নয়; পরিচয় যাচাই করে IT-কে জানাব',2,'ভুয়া ফোন ধরা পড়ল, আরো কয়েকজনকে একইভাবে ডেকেছিল।','জরুরি তাড়া + কোড চাওয়া = social engineering।'],
     ['IT বিভাগ তো, দিয়ে দেব',0,'কোড যেতেই অ্যাকাউন্ট অন্যের হাতে।','পদবি শুনে বিশ্বাস নয়, যাচাই।'],
     ['ফোন কেটে চুপ থাকব',1,'নিজে বাঁচল, সহকর্মীরা জানল না।','সতর্কবার্তা ভাগ করলে সবাই বাঁচে।']]},
 {q:'বিমানবন্দরের খোলা Wi-Fi দিয়ে অফিসের কাজ করতে হচ্ছে।',
  o:[['VPN চালু করে তারপর কাজ করব',2,'খোলা network-এও তথ্য মোড়কে গেল।','খোলা Wi-Fi-তে VPN তথ্য আড়াল করে।'],
     ['খোলা Wi-Fi মানেই সবার জন্য, নিরাপদ',0,'পাশের অচেনা যন্ত্র traffic দেখতে পেল।','খোলা মানে অনিরাপদও বটে।'],
     ['কাজ পিছিয়ে দেব অনির্দিষ্টকাল',1,'ঝুঁকি এড়ানো গেল, কাজও আটকাল।','এড়ানো সবসময় সম্ভব নয়।']]},
 {q:'ওয়েবসাইটে লগইন থাকা অবস্থায় অন্য সাইটে ক্লিক করতেই নিজের অ্যাকাউন্টে অজানা কাজ হয়ে গেল।',
  o:[['CSRF: token যাচাই ছাড়া কাজ নেওয়া যাবে না',2,'ভুয়া অনুরোধ token ছাড়া ফিরে গেল।','CSRF লগইন থাকা browser-কে দিয়ে কাজ করায়।'],
     ['লগইন সবসময় বন্ধ রাখব',1,'ঝুঁকি কমল, ব্যবহারের সুবিধাও গেল।','বন্ধ রাখা সমাধান নয়, যাচাই সমাধান।'],
     ['অন্য সাইটে যাওয়াই নিষেধ',0,'নিষেধ মানা যায় না বাস্তবে।','আচরণের নিষেধ প্রযুক্তির বাধা নয়।']]},
 {q:'শেষে বস জানতে চান, নিরাপত্তা বাড়াতে সবচেয়ে কার্যকর অভ্যাস কোনটা?',
  o:[['নিয়মিত সচেতনতা প্রশিক্ষণ + update + backup মহড়া',2,'মানুষ, যন্ত্র, প্রস্তুতি — তিন দিকই ঢাকা পড়ল।','নিরাপত্তা প্রযুক্তি আর অভ্যাসের যোগফল।'],
     ['সবচেয়ে দামি antivirus কেনা',1,'ভালো, কিন্তু phishing-এ ক্লিক মানুষই করে।','যন্ত্র মানুষের ভুল সব আটকাতে পারে না।'],
     ['ইন্টারনেটই বন্ধ রাখা',0,'নিরাপদ বটে, কাজও বন্ধ।','বন্ধ করা নিরাপত্তা নয়।']]}]},
{id:'dsa',icon:'🧩',title:'Programming / DSA',sub:'কোড ধীর, উত্তর ভুল',color:'#ffb84d',
 vars:{name:['অনিক','সাদিয়া','রাকিব','তৃষা'],place:['অনলাইন পরীক্ষার সিস্টেম','লাইব্রেরির বই খোঁজা','বেতনের হিসাব','ফলাফল প্রকাশের পাতা'],num:['১০ লাখ','৫০ হাজার','২ লাখ','১ লাখ']},
 steps:[
 {q:'{place}-এ {num} তথ্যের মধ্যে খুঁজতে অনেক সময় লাগছে। {name}-এর code একে একে সব দেখে।',
  o:[['তথ্য সাজানো থাকলে binary search — অর্ধেক করে কমে',2,'খোঁজা মুহূর্তে শেষ; সাজানো তথ্যের শক্তি এটাই।','Binary search O(log n), তবে সাজানো লাগে।'],
     ['আরো দ্রুত কম্পিউটার লাগবে',0,'দ্রুত যন্ত্রেও একে একে দেখা ধীরই থাকল বড় তথ্যে।','Algorithm-এর গতি যন্ত্রের গতিকে হারায়।'],
     ['খোঁজা বন্ধ করে দেব',1,'ধীরতা গেল, সুবিধাও গেল।','বন্ধ করা সমাধান নয়।']]},
 {q:'একই হিসাব বারবার হচ্ছে — fibonacci-র মতো, প্রতিবার আগেরগুলো নতুন করে।',
  o:[['হিসাব করে ফল মনে রাখব (memoization/DP)',2,'সময় ঘণ্টা থেকে সেকেন্ডে নামল।','একই উপ-সমস্যা বারবার এলে DP।'],
     ['আরো অপেক্ষা করব',0,'তথ্য বাড়তেই সময় বিস্ফোরিত হলো।','Exponential বৃদ্ধি অপেক্ষায় সারে না।'],
     ['ছোট তথ্যেই সীমাবদ্ধ রাখব',1,'ছোটতে চলল, বড়তে আবার আটকাল।','সীমা এড়ানো সমাধান নয়।']]},
 {q:'সবচেয়ে বড় সংখ্যা খুঁজতে code পুরো তালিকা সাজিয়ে ফেলছে।',
  o:[['একবার ঘুরেই বড়টা মনে রাখব — O(n)',2,'সাজানোর খরচ বাঁচল, উত্তর একই।','শুধু বড়টা লাগলে sort অপ্রয়োজনীয়।'],
     ['Sort করাই সহজ, থাক',1,'উত্তর ঠিক, খরচ বেশি — বড় তথ্যে টের পাওয়া যাবে।','সহজ আর কার্যকর সবসময় এক নয়।'],
     ['প্রথমটাকেই বড় ধরে নেব',0,'মাঝে মাঝে ঠিক, বেশিরভাগ সময় ভুল।','অনুমান algorithm নয়।']]},
 {q:'দুই তালিকায় মিল আছে কিনা দেখতে code প্রতিটির সাথে প্রতিটি মেলাচ্ছে — O(n²)।',
  o:[['একটা তালিকা hash set-এ রাখব, মেলানো O(1) করে',2,'সময় নাটকীয়ভাবে কমল।','Hash set খোঁজা প্রায় ধ্রুব সময়ে করে।'],
     ['তালিকা ছোট করে ফেলব',1,'ছোটতে চলল, বড়তে আবার ধীর।','তথ্য ছোট করা সবসময় সম্ভব নয়।'],
     ['আরো thread চালাব',0,'Thread বাড়ল, কাজের পরিমাণ একই রইল।','সমান্তরাল করলে ধ্রুবক কমে, বৃদ্ধির হার নয়।']]},
 {q:'Code মাঝে মাঝে ভুল উত্তর দেয়, বিশেষ করে খালি তালিকা বা একটামাত্র তথ্যে।',
  o:[['Edge case আলাদা করে পরীক্ষা করব',2,'খালি আর একক ক্ষেত্রেই bug লুকিয়ে ছিল।','Bug প্রায়ই সীমানায় থাকে।'],
     ['বড় তথ্যে ঠিক চললেই যথেষ্ট',0,'ব্যবহারকারী ঠিক ওই সীমানাতেই আটকাল।','ব্যবহারকারী edge case-ই আগে পায়।'],
     ['ভুল হলে আবার চালাতে বলব',1,'আবার চালালেও একই ভুল।','Deterministic ভুল পুনরায় চালালে সারে না।']]},
 {q:'Recursion গভীর হয়ে stack overflow হচ্ছে বড় তথ্যে।',
  o:[['Loop দিয়ে লিখব বা গভীরতা সীমিত করব',2,'Stack-এর চাপ গেল, ফল একই।','গভীর recursion stack ভরে; loop নিরাপদ।'],
     ['Stack বড় করে দেব',1,'কিছুটা বাড়ল, আরো বড় তথ্যে আবার ভরল।','সীমা বাড়ানো সীমা সরানো নয়।'],
     ['তথ্য ছোট রাখব',0,'ব্যবহারকারীর তথ্য আপনার সীমা মানবে না।','তথ্যের আকার আপনার হাতে নয়।']]},
 {q:'কোন data structure বাছবেন — বারবার মাঝখানে ঢোকানো আর মোছা লাগে, খোঁজা কম।',
  o:[['Linked list — মাঝে ঢোকানো/মোছা সস্তা',2,'কাজের ধরন অনুযায়ী বাছাই ঠিক হলো।','কাজ বুঝে structure: ঢোকানো বেশি হলে linked list।'],
     ['Array — সবসময় array-ই ভালো',1,'মাঝে ঢোকাতে গিয়ে সব সরাতে হলো প্রতিবার।','Array-তে মাঝে ঢোকানো O(n)।'],
     ['যেটা আগে শিখেছি সেটাই',0,'অভ্যাস দিয়ে বাছলে খরচ বাড়ে।','বাছাই কাজ দিয়ে, অভ্যাস দিয়ে নয়।']]},
  {q:'সাজানো তালিকায় দুই সংখ্যার যোগফল নির্দিষ্ট মানের সমান কিনা খুঁজতে হবে, {num} সংখ্যা।',
  o:[['দুই প্রান্ত থেকে two pointer এগিয়ে আনব',2,'একবার ঘুরেই উত্তর মিলল।','সাজানো তালিকায় two pointer O(n)।'],
     ['সব জোড়া মিলিয়ে দেখব',1,'উত্তর মিলল, সময় বর্গহারে বাড়ল।','সব জোড়া O(n²)।'],
     ['এলোমেলো জোড়া চেষ্টা করব',0,'কপাল ভালো হলে মিলবে, নইলে নয়।','এলোমেলো চেষ্টা algorithm নয়।']]},
 {q:'পরপর কয়েকদিনের বিক্রির যোগফল সবচেয়ে বেশি কোন অংশে, জানতে হবে।',
  o:[['Sliding window: জানালা সরিয়ে যোগফল হালনাগাদ রাখব',2,'প্রতিবার নতুন করে যোগ না করেই উত্তর মিলল।','Sliding window পুনরাবৃত্ত যোগ বাঁচায়।'],
     ['প্রতিটা অংশ আলাদা যোগ করব',1,'ঠিক উত্তর, খরচ অনেক বেশি।','একই যোগ বারবার করা অপচয়।'],
     ['সবচেয়ে বড় দিনটাই উত্তর ধরে নেব',0,'একদিন বড় হলেও অংশের যোগ অন্যরকম হতে পারে।','অংশ আর একক এক নয়।']]},
 {q:'মানচিত্রে সবচেয়ে কম ধাপে গন্তব্যে পৌঁছাতে হবে, প্রতিটা রাস্তার খরচ সমান।',
  o:[['BFS: স্তরে স্তরে ছড়িয়ে প্রথম পৌঁছানোই সবচেয়ে কম ধাপ',2,'সবচেয়ে ছোট পথটাই প্রথম মিলল।','সমান খরচে BFS সবচেয়ে কম ধাপ দেয়।'],
     ['DFS: এক পথে গভীরে যাব আগে',1,'পৌঁছানো গেল, কিন্তু পথ লম্বা হতে পারে।','DFS পথ খোঁজে, ছোট পথের গ্যারান্টি নয়।'],
     ['যেদিকে মন চায় হাঁটব',0,'ঘুরপাক খেয়ে সময় গেল।','দিশাহীন হাঁটা খোঁজা নয়।']]},
 {q:'{num} নম্বরের মধ্যে সেরা ১০টা বারবার দরকার, পুরো সাজানো ব্যয়বহুল।',
  o:[['ছোট heap-এ সেরা ১০টা ধরে রাখব',2,'পুরো না সাজিয়েই সেরাগুলো মিলল।','Top-k-তে heap কার্যকর।'],
     ['প্রতিবার পুরো সাজাব',1,'উত্তর ঠিক, খরচ প্রতিবার পুরো।','অল্প দরকারে পুরো সাজানো অপচয়।'],
     ['প্রথম ১০টাই সেরা ধরে নেব',0,'সেরারা মাঝখানে লুকিয়ে রইল।','অনুমান বাছাই নয়।']]},
 {q:'দুই শব্দে একই অক্ষর একই সংখ্যায় আছে কিনা (anagram) যাচাই করতে হবে।',
  o:[['অক্ষরের গণনা মিলিয়ে দেখব',2,'একবার গুনেই উত্তর মিলল।','Frequency গণনা anagram যাচাইয়ের সোজা পথ।'],
     ['দুই শব্দ সাজিয়ে মেলাব',1,'মিলল, সাজানোর খরচ বাড়তি।','সাজানো যায়, গণনা সস্তা।'],
     ['দৈর্ঘ্য মিললেই anagram ধরে নেব',0,'দৈর্ঘ্য মিললেও অক্ষর আলাদা হতে পারে।','এক শর্ত যথেষ্ট নয়।']]},
 {q:'Linked list-এ চক্র (cycle) আছে কিনা জানতে হবে, বাড়তি জায়গা ছাড়া।',
  o:[['ধীর ও দ্রুত pointer: চক্র থাকলে তারা মিলবেই',2,'বাড়তি জায়গা ছাড়াই চক্র ধরা পড়ল।','Floyd-এর কচ্ছপ-খরগোশ পদ্ধতি।'],
     ['সব node মনে রেখে মেলাব',1,'ধরা পড়ল, জায়গা লাগল অনেক।','মনে রাখা যায়, জায়গা খরচ।'],
     ['কিছুদূর গিয়ে থামলেই চক্র ধরে নেব',0,'লম্বা তালিকাকেও চক্র ভাবা হলো।','অনুমান প্রমাণ নয়।']]},
 {q:'অনেক দলের মধ্যে কে কার সাথে যুক্ত, বারবার জানতে হচ্ছে; মাঝে মাঝে নতুন যোগও হয়।',
  o:[['Union-Find: দল চেনা আর জোড়া দুটোই প্রায় ধ্রুব সময়ে',2,'প্রতিটা প্রশ্নের উত্তর মুহূর্তে মিলল।','সংযোগের প্রশ্নে Union-Find।'],
     ['প্রতিবার পুরো graph ঘুরব',1,'উত্তর ঠিক, প্রতিবার পুরো খরচ।','বারবার পুরো ঘোরা অপচয়।'],
     ['যোগের তালিকা চোখে দেখে বলব',0,'বড় তালিকায় ভুল অনিবার্য।','চোখ হিসাবের যন্ত্র নয়।']]},
 {q:'শেষে {name} জানতে চায়, ভালো code-এর প্রথম নিয়ম কী?',
  o:[['আগে সঠিক, তারপর দ্রুত — পরীক্ষা দিয়ে প্রমাণ',2,'সঠিকতা ছাড়া গতি অর্থহীন।','সঠিক ভুল উত্তরের চেয়ে ধীর সঠিক ভালো।'],
     ['আগে দ্রুত, পরে ঠিক',1,'দ্রুত ভুল উত্তর কারো কাজে লাগে না।','গতি সঠিকতার পরে।'],
     ['ছোট code মানেই ভালো code',0,'ছোট কিন্তু দুর্বোধ্য code রক্ষণাবেক্ষণে ভোগায়।','পড়া যায় এমন code-ই ভালো।']]}]}
];

var CSS='#gmRoot{position:fixed;inset:0;z-index:2147482000;background:radial-gradient(120% 90% at 50% 0%,#12204a 0%,#0a1230 45%,#060b22 100%);color:#f3ead2;overflow:auto;padding:calc(18px + env(safe-area-inset-top,0px)) 16px calc(28px + env(safe-area-inset-bottom,0px));font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif}'
+'#gmRoot .gm-wrap{max-width:720px;margin:0 auto}'
+'#gmRoot .gm-top{display:flex;align-items:flex-start;gap:10px}'
+'#gmRoot h2{margin:0;font-size:clamp(22px,6vw,32px);line-height:1.25;color:#fff}'
+'#gmRoot h2 b{color:#e8c476}'
+'#gmRoot .gm-sub{color:#b9c4e8;margin:6px 0 0;font-size:14px}'
+'#gmRoot .gm-x{margin-left:auto;flex:none;width:40px;height:40px;border-radius:50%;border:1px solid rgba(232,196,118,.5);background:rgba(255,255,255,.05);color:#f3ead2;font-size:18px;cursor:pointer}'
+'#gmRoot .gm-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}'
+'@media(max-width:560px){#gmRoot .gm-grid{grid-template-columns:1fr}}'
+'#gmRoot button.gm-card{text-align:left;border:1px solid rgba(232,196,118,.35);background:rgba(255,255,255,.045);color:#f3ead2;border-radius:16px;padding:16px;font:inherit;cursor:pointer}'
+'#gmRoot .gm-card .ic{font-size:30px;display:block;margin-bottom:8px}'
+'#gmRoot .gm-card b{display:block;font-size:18px;color:#fff}'
+'#gmRoot .gm-card span{display:block;font-size:13.5px;color:#b9c4e8;margin-top:3px}'
+'#gmRoot .gm-hud{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 10px}'
+'#gmRoot .gm-chip{border:1px solid rgba(185,196,232,.35);border-radius:999px;padding:5px 12px;font-size:13px;color:#dbe4ff;background:rgba(255,255,255,.04)}'
+'#gmRoot .gm-meter{height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:6px}'
+'#gmRoot .gm-fill{height:100%;border-radius:99px;transition:width .4s;background:linear-gradient(90deg,#a8853f,#e8c476)}'
+'#gmRoot .gm-scene{border:1px solid rgba(232,196,118,.35);border-radius:16px;background:rgba(255,255,255,.045);padding:16px;margin-top:10px}'
+'#gmRoot .gm-art{display:flex;justify-content:center;padding:6px 0 12px}'
+'#gmRoot .gm-q{font-size:17px;line-height:1.65;color:#fff}'
+'#gmRoot .gm-opts{display:grid;gap:9px;margin-top:14px}'
+'#gmRoot button.gm-opt{text-align:left;border:1px solid rgba(185,196,232,.35);background:rgba(10,18,48,.65);color:#f3ead2;border-radius:13px;padding:12px 14px;font:inherit;font-size:15px;line-height:1.5;cursor:pointer;word-break:break-word}'
+'#gmRoot button.gm-opt:active{border-color:#e8c476}'
+'#gmRoot .gm-cons{border-left:3px solid #e8c476;background:rgba(232,196,118,.08);border-radius:0 12px 12px 0;padding:12px 14px;margin-top:14px;line-height:1.65;font-size:15.5px}'
+'#gmRoot button.gm-b{border:1px solid rgba(232,196,118,.55);background:rgba(232,196,118,.1);color:#f3ead2;border-radius:999px;padding:9px 18px;font:inherit;font-size:14.5px;font-weight:700;cursor:pointer;white-space:nowrap;margin-top:14px}'
+'#gmRoot button.gm-b.gold{background:linear-gradient(145deg,#e8c476,#b98f3e);color:#231a05;border-color:transparent}'
+'#gmRoot .gm-trail{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}'
+'#gmRoot .gm-dot{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.18);border:1px solid rgba(232,196,118,.4)}'
+'#gmRoot .gm-dot.done{background:#e8c476}'
+'#gmRoot .gm-recap{margin-top:14px;display:grid;gap:9px}'
+'#gmRoot .gm-rrow{border:1px solid rgba(185,196,232,.28);border-radius:13px;padding:11px 13px;background:rgba(10,18,48,.55);font-size:14.5px;line-height:1.6}'
+'#gmRoot .gm-rrow b{color:#fff}'
+'.gm-newbadge{display:inline-block;background:#e8c476;color:#231a05;border-radius:999px;font-size:10px;font-weight:800;padding:1px 7px;margin-left:6px;vertical-align:middle}';

function art(j,step){
 var c=j.color;
 var shapes=[
  '<circle cx="60" cy="34" r="16" fill="none" stroke="'+c+'" stroke-width="3"/><circle cx="24" cy="58" r="9" fill="'+c+'" opacity=".8"/><circle cx="96" cy="58" r="9" fill="'+c+'" opacity=".8"/><path d="M48 44 L30 52 M72 44 L90 52" stroke="'+c+'" stroke-width="2.5"/>',
  '<rect x="34" y="16" width="52" height="14" rx="4" fill="'+c+'" opacity=".9"/><rect x="34" y="36" width="52" height="14" rx="4" fill="'+c+'" opacity=".6"/><rect x="34" y="56" width="52" height="14" rx="4" fill="'+c+'" opacity=".35"/>',
  '<rect x="22" y="20" width="76" height="46" rx="7" fill="none" stroke="'+c+'" stroke-width="3"/><path d="M22 34h76" stroke="'+c+'" stroke-width="2.5"/><circle cx="32" cy="27" r="3" fill="'+c+'"/><circle cx="44" cy="27" r="3" fill="'+c+'" opacity=".6"/>',
  '<path d="M60 10 L92 22 V44 C92 62 78 74 60 80 C42 74 28 62 28 44 V22 Z" fill="none" stroke="'+c+'" stroke-width="3"/><path d="M46 44 l10 10 l20 -22" fill="none" stroke="'+c+'" stroke-width="3.5" stroke-linecap="round"/>',
  '<path d="M14 66 C36 66 36 26 58 26 C80 26 80 52 104 40" fill="none" stroke="'+c+'" stroke-width="3" stroke-linecap="round"/><circle cx="14" cy="66" r="6" fill="'+c+'"/><circle cx="104" cy="40" r="6" fill="#e8c476"/>'];
 var idx=JOURNEYS.indexOf(j);
 return '<svg viewBox="0 0 120 88" width="150" height="110" aria-hidden="true" style="max-width:60vw;height:auto">'+shapes[idx<0?0:idx]+'</svg>';
}
function fill(t,v){return t.replace(/\{(\w+)\}/g,function(m,k){return v[k]||m})}

var root=null,state=null,gmView='home';
function gsSaveJourney(){
 if(!state)return;
 GS.saves[state.j.id]={kind:'journey',v:state.v,step:state.step,score:state.score,trail:state.trail,phase:state.phase,lastCons:state.lastCons,started:state.started,risky:state.risky||0,at:Date.now()};
 gsPersist();
}
function gsGate(g){
 g=gsGameId(g);
 if(GS.disabled&&GS.disabled[g]){gsToast('🔒 এই game-টি আপনার জন্য বন্ধ করা আছে।');return false}
 if(gsLives(g)<=0){gsToast('❤️ Life শেষ — refill-এর অপেক্ষা করুন অথবা daily exam pass করে free life নিন।');return false}
 if(!gsSpend(1)){gsToast('⚡ Energy নেই — MCQ/Written পড়ে energy জমান।');return false}
 return true;
}
function start(j,resume){
 if(!resume&&!gsGate(j.id))return;
 if(resume){
  var sv=GS.saves[j.id];
  state={j:j,v:sv.v,step:sv.step,score:sv.score,max:j.steps.length*2,trail:sv.trail||[],phase:sv.phase==='end'?'q':sv.phase,lastCons:sv.lastCons||'',started:sv.started||Date.now(),risky:sv.risky||0};
 }else{
  var v={};Object.keys(j.vars).forEach(function(k){v[k]=rnd(j.vars[k])});
  state={j:j,v:v,step:0,score:0,max:j.steps.length*2,trail:[],phase:'q',lastCons:'',started:Date.now(),risky:0};
 }
 gsSaveJourney();render();
}
function hud(){
 var s=state,pct=Math.round(s.step/s.j.steps.length*100);
 var mins=Math.max(0,Math.round((Date.now()-s.started)/60000));
 return '<div class="gm-hud"><span class="gm-chip">'+s.j.icon+' '+esc(s.j.title)+'</span>'
 +'<span class="gm-chip">ধাপ '+bn(Math.min(s.step+1,s.j.steps.length))+'/'+bn(s.j.steps.length)+'</span>'
 +'<span class="gm-chip">⏱ '+bn(mins)+' মিনিট</span>'+gsLifeHTML(s.j.id)+'<span class="gm-chip">⚡ '+bn(GS.energy)+'/'+bn(GS_MAX)+'</span></div>'
 +'<div class="gm-meter"><div class="gm-fill" style="width:'+pct+'%"></div></div>'
 +'<div class="gm-trail">'+s.j.steps.map(function(_,i){return '<span class="gm-dot'+(i<s.step?' done':'')+'"></span>'}).join('')+'</div>';
}
function render(){
 if(!root)return;
 var head='<div class="gm-top"><div><h2>🎮 Game <b>Section</b></h2>'
 +'<p class="gm-sub">বাস্তব ঘটনা দিয়ে যাত্রা — প্রতিটা সিদ্ধান্তে পথ বদলাবে। ঠিক-ভুলের হিসাব মিলবে একদম শেষে।</p></div>'
 +'<button class="gm-x" id="gmClose" aria-label="বন্ধ করুন">✕</button></div>';
 var body=gsBatteryHTML();
 if(!state&&gmView==='journey'){
  body+=mascot('happy')
  +'<h3 style="color:#fff;margin:8px 0 2px">🗺️ Scenario Journey</h3>'
  +'<p style="color:#b9c4e8;font-size:13.5px;margin:4px 0 0">এই একটা game-এর ভেতরেই ৫টা topic journey আর ৫টা action game। Life একটাই: '+'❤️'.repeat(gsLives('journey'))+'</p>'
  +'<h3 style="color:#fff;margin:18px 0 2px">Topic Journey</h3><div class="gm-grid">'+JOURNEYS.map(function(j,i){
   var sv=GS.saves[j.id];return '<button class="gm-card" data-gm-j="'+i+'"><span class="ic">'+j.icon+'</span><b>'+esc(j.title)+'</b><span>'+esc(j.sub)+'</span><span>'+bn(j.steps.length)+' ধাপ'+(sv&&sv.phase!=='end'?' · ▶ ধাপ '+bn((sv.step||0)+1)+' থেকে continue (save আছে)':'')+'</span></button>';
  }).join('')+'</div>'
  +'<h3 style="color:#fff;margin:20px 0 2px">Action Games</h3><div class="gm-grid">'
  +ACT.map(function(a){return '<button class="gm-card" data-gm-act="'+a.id+'"><span class="ic">'+a.icon+'</span><b>'+esc(a.title)+'</b><span>'+esc(a.sub)+'</span><span>Level · timer · streak · ভুলে পয়েন্ট কাটবে</span></button>'}).join('')
  +'</div><button class="gm-b" data-gm-home="1">← ৫টা গেম</button>';
 }else if(!state){
  var jsv=GS_JOURNEY_PARTS.some(function(g){var sv=GS.saves[g];return sv&&sv.phase!=='end'});
  body+=mascot('happy')+'<div class="gm-grid">'
  +'<button class="gm-card" data-gm-journey="1"><span class="ic">🗺️</span><b>Scenario Journey</b><span>৫টা topic journey + ৫টা action game, এক game-এর ভেতরে</span><span>'+'❤️'.repeat(gsLives('journey'))+(jsv?' · ▶ continue (save আছে)':'')+'</span></button>'
  +[['startup','🏢','Startup Tycoon','IT company গড়ুন — ৬০ মাসের simulation'],['cyber','🛡️','Cyber Defender','ব্যাংকের security chief — ৯০ দিন, এশিয়া/ইউরোপ/আমেরিকা আক্রমণ'],['academy','🕵️','Turing Academy','গোয়েন্দা রহস্য — সব topic একসাথে জোড়া'],['insider','🎭','The Insider','hacker দলের ভেতরে গোপনে — বিশ্বাস বনাম নিরাপত্তা, ১২ অধ্যায়']].map(function(c){
    var sv=GS.saves[c[0]];
    return '<button class="gm-card" data-gm-camp="'+c[0]+'"><span class="ic">'+c[1]+'</span><b>'+c[2]+'</b><span>'+c[3]+'</span><span>'+'❤️'.repeat(gsLives(c[0]))+(sv?' · ▶ continue (save আছে)':'')+'</span></button>';
   }).join('')+'</div>'
  +(gsIsAdmin()?'<p style="color:#b9c4e8;font-size:13px;margin-top:16px">🛠️ Game Control এখন Admin Panel → 🎮 Game Control section-এ (user ধরে সব control)।</p>':'');
 }else if(state.phase==='q'){
  var st=state.j.steps[state.step];
  var opts=shuf(st.o.map(function(o,i){return{i:i,o:o}}));
  state.curOpts=opts;
  body=hud()+'<div class="gm-scene">'+mascot('neutral')+'<div class="gm-art">'+art(state.j,state.step)+'</div>'
  +'<div class="gm-q">'+esc(fill(st.q,state.v))+'</div>'
  +'<div class="gm-opts">'+opts.map(function(x,k){
     return '<button class="gm-opt" data-gm-o="'+k+'">'+esc(fill(x.o[0],state.v))+'</button>';
   }).join('')+'</div></div>'
  +'<button class="gm-b" data-gm-home="1">← Scenario Journey</button>';
 }else if(state.phase==='cons'){
  body=hud()+'<div class="gm-scene"><div class="gm-art">'+art(state.j,state.step)+'</div>'
  +'<div class="gm-cons">'+esc(fill(state.lastCons,state.v))+'</div>'
  +'<button class="gm-b gold" data-gm-next="1">এগিয়ে যাই →</button></div>';
 }else{
  var ratio=state.max?state.score/state.max:0;
  var end=ratio>=0.8?['🏆 সফল ending','আপনার সিদ্ধান্তগুলো বেশিরভাগই সঠিক পথে ছিল।']
        :ratio>=0.5?['🌤️ আংশিক সফল ending','কিছু সিদ্ধান্ত ঠিক, কিছুতে পথ ঘুরেছে — তবু গন্তব্যে পৌঁছেছেন।']
        :['🌱 শিক্ষামূলক ending','পথ অনেক ঘুরেছে, কিন্তু প্রতিটা বাঁকেই শেখার আছে। আবার খেললে অন্য পথ দেখবেন।'];
  body='<div class="gm-scene">'+mascot(ratio>=0.5?'happy':'sad')+'<div class="gm-art">'+art(state.j,0)+'</div>'
  +'<div class="gm-q" style="text-align:center"><b>'+end[0]+'</b><br>'+end[1]
  +'<br><span style="color:#e8c476;font-weight:700">পয়েন্ট: '+bn(state.score)+'/'+bn(state.max)+'</span></div></div>'
  +'<h3 style="color:#fff;margin:18px 0 4px">পুরো পথের হিসাব</h3><div class="gm-recap">'
  +state.trail.map(function(t,i){
     var mark=t.val===2?'✅ সেরা সিদ্ধান্ত':t.val===1?'🟡 আংশিক':'🔴 ঝুঁকির সিদ্ধান্ত';
     return '<div class="gm-rrow"><b>ধাপ '+bn(i+1)+' · '+mark+'</b><br>আপনার সিদ্ধান্ত: '+esc(fill(t.choice,state.v))
     +'<br><span style="color:#b9c4e8">মনে রাখো: '+esc(t.concept)+'</span></div>';
   }).join('')+'</div>'
  +'<button class="gm-b gold" data-gm-again="1">↻ অন্য পথে আবার খেলি</button> '
  +'<button class="gm-b" data-gm-home="1">Scenario Journey</button>';
 }
 root.innerHTML='<div class="gm-wrap">'+head+body+'</div>';
 root.scrollTop=0;
 root.querySelector('#gmClose').onclick=close;
 root.querySelectorAll('[data-gm-journey]').forEach(function(b){b.onclick=function(){if(GS.disabled&&GS.disabled.journey){gsToast('🔒 এই game-টি আপনার জন্য বন্ধ করা আছে।');return}gmView='journey';render()}});
 root.querySelectorAll('[data-gm-j]').forEach(function(b){b.onclick=function(){var j=JOURNEYS[+b.getAttribute('data-gm-j')];var sv=GS.saves[j.id];start(j,!!(sv&&sv.phase!=='end'))}});
 root.querySelectorAll('[data-gm-camp]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-gm-camp');
  if(GS.disabled&&GS.disabled[id]){gsToast('🔒 এই game-টি আপনার জন্য বন্ধ করা আছে।');return}
  if(window.ITQA_CAMPAIGN){window.ITQA_CAMPAIGN.open(id,root,function(){state=null;act=null;gmView='home';render()});return}
  gsToast('🎮 '+GS_NAMES[id]+' লোড হচ্ছে…');
  var sc=document.createElement('script');sc.src='js/campaign-games.js?v='+(window.__ITQA_VER||'z180');
  sc.onload=function(){if(window.ITQA_CAMPAIGN)window.ITQA_CAMPAIGN.open(id,root,function(){state=null;act=null;gmView='home';render()})};
  sc.onerror=function(){gsToast('লোড হয়নি — internet দেখে আবার চেষ্টা করুন।')};
  document.body.appendChild(sc);}});
 root.querySelectorAll('[data-gm-adm]').forEach(function(b){b.onclick=function(){gsAdminGrant(parseInt(b.getAttribute('data-gm-adm'),10))}});
 root.querySelectorAll('[data-gm-act]').forEach(function(b){b.onclick=function(){actStart(b.getAttribute('data-gm-act'))}});
 root.querySelectorAll('[data-gm-o]').forEach(function(b){b.onclick=function(){
  var x=state.curOpts[+b.getAttribute('data-gm-o')];
  state.score+=x.o[1];
  state.trail.push({choice:x.o[0],val:x.o[1],concept:x.o[3]});
  if(x.o[1]===0){state.risky=(state.risky||0)+1;
   if(state.risky%3===0){gsLoseLife(state.j.id);gsToast('❤️ ঝুঁকির পথে life গেল — বাকি '+bn(gsLives(state.j.id)))}}
  state.lastCons=x.o[2];state.phase='cons';gsSaveJourney();render();
 }});
 var nx=root.querySelector('[data-gm-next]');
 if(nx)nx.onclick=function(){
  state.step++;
  state.phase=state.step>=state.j.steps.length?'end':'q';gsSaveJourney();render();
 };
 var hm=root.querySelector('[data-gm-home]');
 if(hm)hm.onclick=function(){var wasPlaying=!!state;state=null;gmView=wasPlaying?'journey':'home';render()};
 var ag=root.querySelector('[data-gm-again]');
 if(ag)ag.onclick=function(){start(state.j)};
}

/* cartoon mascot (শুধু Game Section-এর ভিতরে, তার নির্দেশে) */
var GM_CSS2='@keyframes gmBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}'
+'@keyframes gmWiggle{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}'
+'#gmRoot .gm-mascot{display:flex;justify-content:center;padding:4px 0 2px}'
+'#gmRoot .gm-mascot svg{animation:gmBounce 1.6s ease-in-out infinite}'
+'#gmRoot .gm-mascot.happy svg{animation:gmWiggle .5s ease-in-out infinite}';
function mascot(mood){
 var mouth=mood==='happy'?'M44 62 Q60 76 76 62':mood==='sad'?'M46 70 Q60 60 74 70':'M48 66 Q60 70 72 66';
 var eyes=mood==='sad'
  ?'<path d="M38 44 l10 6 M48 44 l-10 6 M72 44 l10 6 M82 44 l-10 6" stroke="#233" stroke-width="3.5" stroke-linecap="round"/>'
  :'<circle cx="43" cy="47" r="6" fill="#233"/><circle cx="77" cy="47" r="6" fill="#233"/>'
   +'<circle cx="45" cy="45" r="2" fill="#fff"/><circle cx="79" cy="45" r="2" fill="#fff"/>';
 return '<div class="gm-mascot'+(mood==='happy'?' happy':'')+'"><svg viewBox="0 0 120 96" width="130" height="104" aria-hidden="true">'
 +'<line x1="60" y1="8" x2="60" y2="22" stroke="#e8c476" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="7" r="6" fill="#ffd166"/>'
 +'<rect x="18" y="22" width="84" height="62" rx="26" fill="#5b8cff"/>'
 +'<rect x="18" y="22" width="84" height="62" rx="26" fill="url(#gmg)"/>'
 +'<defs><linearGradient id="gmg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb4ff"/><stop offset="1" stop-color="#4a6fe0"/></linearGradient></defs>'
 +'<ellipse cx="60" cy="54" rx="34" ry="26" fill="#eaf2ff"/>'
 +eyes
 +'<circle cx="30" cy="60" r="6" fill="#ffb3c1" opacity=".85"/><circle cx="90" cy="60" r="6" fill="#ffb3c1" opacity=".85"/>'
 +'<path d="'+mouth+'" fill="none" stroke="#233" stroke-width="3.5" stroke-linecap="round"/>'
 +'<rect x="6" y="44" width="12" height="22" rx="6" fill="#ffd166"/><rect x="102" y="44" width="12" height="22" rx="6" fill="#ffd166"/>'
 +'</svg></div>';
}

/* ===== Action games (z171): সব template-generator, dynamic, quota শূন্য ===== */
var ACT=[
 {id:'debug',icon:'🐛',title:'Debug Hunt',sub:'কোডে লুকানো bug খুঁজুন, সময়ের চাপে'},
 {id:'output',icon:'🔮',title:'Output Prediction',sub:'কোড দেখে output বলুন, timer চলছে'},
 {id:'terminal',icon:'⌨️',title:'Terminal Challenge',sub:'আসল command লিখে server ঠিক করুন'},
 {id:'sql',icon:'🧱',title:'SQL Builder',sub:'টুকরো সাজিয়ে সঠিক query বানান'},
 {id:'memory',icon:'🃏',title:'Memory Match',sub:'Term আর definition মেলান'}];
var act=null,actTimer=null;
function actStop(){if(actTimer){clearInterval(actTimer);actTimer=null}}
function actHud(){
 return '<div class="gm-hud"><span class="gm-chip">'+act.def.icon+' '+esc(act.def.title)+'</span>'
 +'<span class="gm-chip">Level '+bn(act.level)+'</span>'
 +'<span class="gm-chip">⭐ '+bn(act.points)+'</span>'
 +'<span class="gm-chip">🔥 streak '+bn(act.streak)+'</span>'
 +'<span class="gm-chip" id="gmClock">⏱ '+bn(act.left)+'s</span>'+gsLifeHTML(act.def.id)+'<span class="gm-chip">⚡ '+bn(GS.energy)+'/'+bn(GS_MAX)+'</span></div>'
 +'<div class="gm-meter"><div class="gm-fill" id="gmTimeFill" style="width:'+Math.max(0,act.left/act.total*100)+'%"></div></div>';
}
function actTick(){
 actStop();
 actTimer=setInterval(function(){
  if(!act||act.phase!=='play'){actStop();return}
  act.left--;
  var c=document.getElementById('gmClock'),f=document.getElementById('gmTimeFill');
  if(c)c.textContent='⏱ '+bn(Math.max(0,act.left))+'s';
  if(f)f.style.width=Math.max(0,act.left/act.total*100)+'%';
  if(act.left<=0){actStop();act.phase='over';act.msg='⏰ সময় শেষ!';gsLoseLife(act.def.id);GS.saves[act.def.id]={kind:'action',level:act.level,points:act.points,at:Date.now()};gsPersist();renderAct()}
 },1000);
}
function actScore(ok,base){
 if(ok){act.streak++;act.points+=base+Math.min(50,act.streak*10)}
 else{act.streak=0;act.points=Math.max(0,act.points-30)}
}
function actNext(){
 act.round++;
 if(act.round>5){act.phase='over';act.msg='🎉 Level '+bn(act.level)+' শেষ!';actStop();renderAct();return}
 actGen();renderAct();
}
function actStart(id){
 if(!gsGate(id))return;
 var def=ACT.filter(function(a){return a.id===id})[0];
 act={def:def,level:1,points:0,streak:0,round:1,phase:'play',msg:''};GS.saves[id]={kind:'action',level:1,points:0,at:Date.now()};gsPersist();
 actGen();renderAct();
}
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1))}

/* --- generators --- */
function genDebug(){
 var n=rnd(['total','sum','count','marks','price']),lim=ri(5,20),bugKind=ri(0,3);
 var lines=['int '+n+' = 0;','for (int i = 1; i <= '+lim+'; i++) {','    '+n+' += i;','}','printf("%d", '+n+');'];
 var bug=1,why='';
 if(bugKind===0){lines[1]='for (int i = 1; i < '+lim+'; i++) {';why='i < '+lim+' হওয়ায় শেষ সংখ্যাটা যোগ হয়নি, i <= '+lim+' লাগবে।'}
 if(bugKind===1){lines[2]='    '+n+' = i;';bug=2;why='= দিয়ে প্রতিবার আগের যোগ মুছে যাচ্ছে, += লাগবে।'}
 if(bugKind===2){lines[0]='int '+n+';';bug=0;why=n+'-এর শুরুর মান দেওয়া হয়নি (uninitialized)।'}
 if(bugKind===3){lines[1]='for (int i = 1; i <= '+lim+'; i--) {';why='i-- হওয়ায় loop শেষ হবে না, i++ লাগবে।'}
 act.q='কোন line-এ bug লুকিয়ে আছে? সেটায় tap করুন।';
 act.lines=lines;act.answer=bug;act.why=why;
 act.total=Math.max(15,35-act.level*5);
}
function genOutput(){
 var kind=ri(0,3),a=ri(2,9),b=ri(3,12),code='',out=0;
 if(kind===0){code='int s=0;\nfor(int i=1;i<='+b+';i++) s+=i*'+a+';\nprintf("%d",s);';out=a*b*(b+1)/2}
 if(kind===1){code='int x='+a+';\nwhile(x<'+(a*b)+') x*='+2+';\nprintf("%d",x);';out=a;while(out<a*b)out*=2}
 if(kind===2){code='int a[]={'+[a,b,a+b,b-a+3].join(',')+'};\nprintf("%d",a[1]+a[3]);';out=b+(b-a+3)}
 if(kind===3){code='int n='+b+';\nif(n%2==0) printf("'+(b*2)+'");\nelse printf("'+(b*3)+'");';out=b%2===0?b*2:b*3}
 var opts=[out,out+a,out-b,out+10].filter(function(v,i,arr){return arr.indexOf(v)===i});
 while(opts.length<4)opts.push(out+opts.length*7+3);
 act.q='এই code চালালে output কী হবে?';act.code=code;act.answer=out;
 act.opts=shuf(opts.slice(0,4));act.why='সঠিক output: '+out;
 act.total=Math.max(10,25-act.level*3);
}
function genTerminal(){
 var tasks=[
  {q:'Server-এ disk কতটা ভরা দেখতে হবে। কোন command?',ok:['df -h','df'],why:'df -h disk-এর জায়গা মানুষের পড়ার মতো করে দেখায়।'},
  {q:'কোন process সবচেয়ে বেশি CPU খাচ্ছে দেখতে হবে।',ok:['top','htop'],why:'top/htop চলমান process-এর CPU ব্যবহার দেখায়।'},
  {q:'"error.log" ফাইলের শেষ ৫০ line দেখতে হবে।',ok:['tail -n 50 error.log','tail -50 error.log'],why:'tail শেষের line দেখায়, -n 50 মানে ৫০ line।'},
  {q:'বর্তমান folder-এ লুকানো ফাইলসহ সব দেখতে হবে।',ok:['ls -la','ls -al','ls -a'],why:'ls -la লুকানো ফাইলসহ বিস্তারিত তালিকা দেয়।'},
  {q:'"app" নামের process খুঁজতে হবে।',ok:['ps aux | grep app','pgrep app','ps -ef | grep app'],why:'ps দিয়ে process তালিকা, grep দিয়ে ছাঁকনি।'},
  {q:'Port 8080-এ কে শুনছে দেখতে হবে।',ok:['ss -tlnp | grep 8080','netstat -tlnp | grep 8080','lsof -i :8080'],why:'ss/netstat/lsof port-এর মালিক দেখায়।'},
  {q:'"config.txt"-তে "timeout" শব্দটা খুঁজতে হবে।',ok:['grep timeout config.txt','grep "timeout" config.txt'],why:'grep ফাইলে লেখা খোঁজে।'},
  {q:'নিজের বর্তমান folder-এর পথ জানতে হবে।',ok:['pwd'],why:'pwd বর্তমান directory-র পথ দেখায়।'}];
 var t=rnd(tasks);act.q=t.q;act.ok=t.ok;act.why=t.why;
 act.total=Math.max(15,40-act.level*5);
}
function genSql(){
 var tbl=rnd(['students','employees','orders','products']);
 var col=rnd(['name','city','salary','price','marks']);
 var cond=rnd(['marks > 80','salary > 50000','price < 1000','age >= 18']);
 var pieces=['SELECT',col,'FROM',tbl,'WHERE',cond];
 act.q='টুকরোগুলো সঠিক ক্রমে tap করে query বানান।';
 act.pieces=shuf(pieces.map(function(p,i){return{p:p,i:i}}));
 act.built=[];act.answer=pieces;act.why='সঠিক ক্রম: SELECT … FROM … WHERE …';
 act.total=Math.max(15,35-act.level*5);
}
var MEMPOOL=[['TCP','নির্ভরযোগ্য, ক্রম ঠিক রাখা protocol'],['DNS','নামকে IP ঠিকানায় বদলায়'],
 ['Index','খোঁজা দ্রুত করার কাঠামো'],['Deadlock','দুজনেই অন্যের জন্য অপেক্ষায় আটকে'],
 ['Cache','বারবার লাগা তথ্যের কাছের কপি'],['Compiler','পুরো code একবারে অনুবাদ করে'],
 ['Stack','LIFO — শেষে ঢোকা আগে বেরোয়'],['Queue','FIFO — আগে ঢোকা আগে বেরোয়'],
 ['Normalization','তথ্য এক জায়গায় রাখার নিয়ম'],['Encryption','তথ্যকে গোপন সংকেতে বদলানো'],
 ['Thread','Process-এর ভিতরে হালকা কাজের ধারা'],['Binary Search','সাজানো তালিকায় অর্ধেক করে খোঁজা']];
function genMemory(){
 var pairs=shuf(MEMPOOL).slice(0,6);
 var cards=[];
 pairs.forEach(function(p,i){cards.push({t:p[0],id:i});cards.push({t:p[1],id:i})});
 act.cards=shuf(cards);act.open=[];act.matched={};act.moves=0;
 act.q='একই জোড়ার দুটো card মেলান। ভুল মিলে পয়েন্ট কাটবে।';
 act.total=Math.max(30,75-act.level*10);
}
function actGen(){
 act.phase='play';act.msg='';act.feedback='';
 if(act.def.id==='debug')genDebug();
 else if(act.def.id==='output')genOutput();
 else if(act.def.id==='terminal')genTerminal();
 else if(act.def.id==='sql')genSql();
 else genMemory();
 act.left=act.total;
}
function actFeedback(ok){
 act.feedback=(ok?'✅ ঠিক! ':'❌ হলো না। ')+act.why;
 act.phase='fb';actStop();renderAct();
}
function renderAct(){
 if(!root||!act)return;
 var head='<div class="gm-top"><div><h2>'+act.def.icon+' <b>'+esc(act.def.title)+'</b></h2>'
 +'<p class="gm-sub">Round '+bn(act.round)+'/৫ · ভুলে পয়েন্ট কাটবে, streak-এ বাড়তি পয়েন্ট।</p></div>'
 +'<button class="gm-x" id="gmClose" aria-label="বন্ধ করুন">✕</button></div>';
 var body=actHud();
 if(act.phase==='over'){
  body+='<div class="gm-scene"><div class="gm-q" style="text-align:center"><b>'+esc(act.msg)+'</b>'
  +'<br><span style="color:#e8c476;font-weight:700">মোট পয়েন্ট: '+bn(act.points)+'</span></div></div>'
  +'<button class="gm-b gold" data-act-level="1">Level '+bn(act.level+1)+' — আরো কঠিন →</button> '
  +'<button class="gm-b" data-act-home="1">Scenario Journey</button>';
 }else{
  body+='<div class="gm-scene">'+mascot(act.phase==='fb'?(act.feedback.indexOf('✅')===0?'happy':'sad'):'neutral')+'<div class="gm-q">'+esc(act.q)+'</div>';
  if(act.def.id==='debug'){
   body+='<div class="gm-opts">'+act.lines.map(function(l,i){
    return '<button class="gm-opt" data-act-line="'+i+'" style="font-family:monospace;white-space:pre-wrap">'+bn(i+1)+'. '+esc(l)+'</button>'}).join('')+'</div>';
  }else if(act.def.id==='output'){
   body+='<pre style="background:rgba(0,0,0,.35);border-radius:12px;padding:13px;overflow:auto;color:#dbe4ff;font-size:15px;line-height:1.6">'+esc(act.code)+'</pre>'
   +'<div class="gm-opts">'+act.opts.map(function(o){
     return '<button class="gm-opt" data-act-out="'+o+'">'+bn(o)+'</button>'}).join('')+'</div>';
  }else if(act.def.id==='terminal'){
   body+='<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">'
   +'<input id="gmCmd" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="command লিখুন…" '
   +'style="flex:1;min-width:200px;background:rgba(0,0,0,.4);border:1px solid rgba(185,196,232,.4);border-radius:12px;padding:12px 14px;color:#7dffb0;font-family:monospace;font-size:16px">'
   +'<button class="gm-b gold" data-act-cmd="1" style="margin-top:0">চালান ▶</button></div>';
  }else if(act.def.id==='sql'){
   body+='<div class="gm-cons" style="min-height:24px;font-family:monospace">'
   +(act.built.length?esc(act.built.map(function(x){return x.p}).join(' ')):'<span style="color:#b9c4e8">এখানে query তৈরি হবে…</span>')+'</div>'
   +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'
   +act.pieces.map(function(x,k){
     var used=act.built.indexOf(x)>=0;
     return '<button class="gm-b" data-act-piece="'+k+'" '+(used?'disabled style="opacity:.35;margin-top:0"':'style="margin-top:0"')+'>'+esc(x.p)+'</button>'}).join('')
   +'</div><button class="gm-b" data-act-sqlreset="1">↩ আবার সাজাই</button>';
  }else{
   body+='<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px">'
   +act.cards.map(function(c,k){
     var open=act.open.indexOf(k)>=0||act.matched[c.id];
     return '<button class="gm-opt" data-act-card="'+k+'" style="min-height:74px;text-align:center;font-size:13.5px;'
     +(act.matched[c.id]?'border-color:#2fbf9b;opacity:.75':'')+'">'
     +(open?esc(c.t):'🂠')+'</button>'}).join('')+'</div>'
   +'<p style="color:#b9c4e8;font-size:13.5px">চাল: '+bn(act.moves)+'</p>';
  }
  if(act.phase==='fb'){
   body+='<div class="gm-cons">'+esc(act.feedback)+'</div>'
   +'<button class="gm-b gold" data-act-next="1">পরের round →</button>';
  }
  body+='</div><button class="gm-b" data-act-home="1">← Scenario Journey</button>';
 }
 root.innerHTML='<div class="gm-wrap">'+head+body+'</div>';
 root.scrollTop=0;
 root.querySelector('#gmClose').onclick=function(){actStop();close()};
 var hm=root.querySelector('[data-act-home]');
 if(hm)hm.onclick=function(){actStop();act=null;state=null;gmView='journey';render()};
 var lv=root.querySelector('[data-act-level]');
 if(lv)lv.onclick=function(){act.level++;act.round=1;actGen();renderAct()};
 var nx=root.querySelector('[data-act-next]');
 if(nx)nx.onclick=actNext;
 root.querySelectorAll('[data-act-line]').forEach(function(b){b.onclick=function(){
  if(act.phase!=='play')return;
  var ok=+b.getAttribute('data-act-line')===act.answer;actScore(ok,100);actFeedback(ok)}});
 root.querySelectorAll('[data-act-out]').forEach(function(b){b.onclick=function(){
  if(act.phase!=='play')return;
  var ok=+b.getAttribute('data-act-out')===act.answer;actScore(ok,100);actFeedback(ok)}});
 var cmd=root.querySelector('[data-act-cmd]');
 if(cmd)cmd.onclick=function(){
  if(act.phase!=='play')return;
  var v=(document.getElementById('gmCmd').value||'').trim().replace(/\s+/g,' ');
  var ok=act.ok.indexOf(v)>=0;actScore(ok,120);actFeedback(ok)};
 root.querySelectorAll('[data-act-piece]').forEach(function(b){b.onclick=function(){
  if(act.phase!=='play')return;
  var x=act.pieces[+b.getAttribute('data-act-piece')];
  if(x.i===act.built.length){act.built.push(x);
   if(act.built.length===act.answer.length){actScore(true,120);actFeedback(true);return}
  }else{actScore(false,0)}
  renderAct()}});
 var sr=root.querySelector('[data-act-sqlreset]');
 if(sr)sr.onclick=function(){act.built=[];renderAct()};
 root.querySelectorAll('[data-act-card]').forEach(function(b){b.onclick=function(){
  if(act.phase!=='play')return;
  var k=+b.getAttribute('data-act-card'),c=act.cards[k];
  if(act.matched[c.id]||act.open.indexOf(k)>=0)return;
  act.open.push(k);
  if(act.open.length===2){
   act.moves++;
   var a=act.cards[act.open[0]];
   if(a.id===c.id){act.matched[c.id]=1;actScore(true,60);act.open=[];
    if(Object.keys(act.matched).length===6){act.why='সব জোড়া মিলেছে '+bn(act.moves)+' চালে!';actFeedback(true);return}
   }else{actScore(false,0);var keep=act.open.slice();renderAct();
    setTimeout(function(){if(act){act.open=[];renderAct()}},750);return}
  }
  renderAct()}});
 if(act.phase==='play')actTick();
}

function open(){
 if(!state&&!act)gmView='home';
 if(root){root.style.display='block';render();return}
 var st=document.createElement('style');st.textContent=CSS+GM_CSS2;document.head.appendChild(st);
 root=document.createElement('div');root.id='gmRoot';root.setAttribute('role','dialog');
 root.setAttribute('aria-label','Game Section');
 document.body.appendChild(root);render();
}
function close(){if(root)root.style.display='none'}
window.GameSection={open:open,close:close};

var GM_ICON='<svg viewBox="0 0 48 48" width="30" height="30" aria-hidden="true" style="flex:none;vertical-align:middle;width:30px!important;height:30px!important;max-width:none!important;max-height:none!important"><path fill="#7c5cff" d="M14 12h20a10 10 0 0 1 9.8 12.2l-1.6 7A7 7 0 0 1 35.4 37c-2 0-3.9-.9-5.2-2.4L28 32H20l-2.2 2.6A7 7 0 0 1 6.2 31.2l-1.6-7A10 10 0 0 1 14 12z"/><path fill="#fff" d="M15 20h4v-4h4v4h4v4h-4v4h-4v-4h-4z"/><circle cx="34" cy="21" r="2.6" fill="#ffd166"/><circle cx="39" cy="27" r="2.6" fill="#06d6a0"/></svg>';
function setGmIcon(el){
 var old=el.querySelector('svg,img,[class*="icon"],[class*="ico"]');
 var holder=document.createElement('span');holder.innerHTML=GM_ICON;
 holder.style.cssText='display:inline-flex;flex:none;width:30px;height:30px;align-items:center;justify-content:center';
 if(old&&old.parentNode)old.parentNode.replaceChild(holder,old);
 else el.insertBefore(holder,el.firstChild);
}
function injectNav(){
 document.querySelectorAll('[data-go="game"]').forEach(function(el){
  if(!el.dataset.gmIcon){el.dataset.gmIcon='1';setGmIcon(el)}});
 var nav=document.getElementById('glossyNav');
 if(nav&&!nav.querySelector('[data-go="game"]')){
  var sample=nav.querySelector('.gn-item[data-go]');
  if(sample){
   var item=sample.cloneNode(true);
   item.setAttribute('data-go','game');
   item.removeAttribute('data-sb-hidden');item.style.display='';
   item.classList.remove('active');
   var walker=document.createTreeWalker(item,NodeFilter.SHOW_TEXT),nodes=[];
   while(walker.nextNode())nodes.push(walker.currentNode);
   nodes.forEach(function(n,i){n.textContent=i===nodes.length-1?'Game Section':''});
   if(!nodes.length)item.textContent='🎮 Game Section';
   item.title='Game Section';setGmIcon(item);
   var anchor=nav.querySelector('.gn-item[data-go="roadmap"]')||nav.querySelector('.gn-item[data-go="account"]');
   if(anchor&&anchor.parentNode===nav)nav.insertBefore(item,anchor.nextSibling);
   else nav.appendChild(item);
  }
 }
 var rail=document.getElementById('appRail');
 if(rail&&!rail.querySelector('[data-go="game"]')){
  var rs=rail.querySelector('[data-go="roadmap"],[data-go="home"],[data-go]');
  if(rs){
   var rb=rs.cloneNode(true);
   rb.setAttribute('data-go','game');
   rb.removeAttribute('data-sb-hidden');rb.style.display='';
   rb.classList.remove('active');
   rb.title='Game Section';rb.setAttribute('aria-label','Game Section');
   var rw=document.createTreeWalker(rb,NodeFilter.SHOW_TEXT),rn=[];
   while(rw.nextNode())rn.push(rw.currentNode);
   rn.forEach(function(n){n.textContent=''});
   setGmIcon(rb);
   var spacer=rail.querySelector('.rail-spacer');
   if(spacer)rail.insertBefore(rb,spacer);else rail.appendChild(rb);
  }
 }
}
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-go="game"]');
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 open(); /* z175: toggle atomic handler-এর কাজ; এখানে সবসময় open */
},true);
injectNav();
if(window.MutationObserver){
 var mo=new MutationObserver(function(){injectNav()});
 mo.observe(document.body,{childList:true,subtree:false});
 setTimeout(function(){mo.disconnect()},15000);
}

/* Guide entry bn+en + NEW badge */
try{
 if(typeof window.addGuideFeature==='function'){
  window.addGuideFeature({id:'game-section-guide',
  bn:'<h3>🎮 Game Section (নতুন)</h3>'
  +'<p>বাস্তব জীবনের ঘটনা দিয়ে শেখার খেলা: একটা বড় topic বেছে যাত্রা শুরু করুন, প্রতিটা যাত্রা ১৫ ধাপের, প্রতিটা সিদ্ধান্তে পথ বদলাবে, শেষে ending আর পুরো পথের হিসাব মিলবে।</p><ol>'
  +'<li>Sidebar-এর <b>Game Section</b> খুলুন।</li>'
  +'<li>মোট ৫টা game: Scenario Journey, Startup Tycoon, Cyber Defender, Turing Academy, The Insider। Scenario Journey খুললে তার ভেতরে ৫টা topic journey (Networking, Database, Operating System, Cyber Security, Programming) আর ৫টা action game পাবেন।</li>'
  +'<li>প্রতিটা ধাপে ঘটনা পড়ে একটা সিদ্ধান্ত নিন; পরিণতি দেখে এগিয়ে যান। মাঝপথে ঠিক-ভুল বলা হবে না।</li>'
  +'<li>শেষে ending, পয়েন্ট আর ধাপে ধাপে কোন সিদ্ধান্ত কেমন ছিল তার হিসাব পাবেন। প্রতিবার খেলায় নাম, সংখ্যা আর option-এর ক্রম বদলায়।</li></ol>'+'<p><b>⚡ Action Games:</b> 🐛 Debug Hunt (কোডে bug খুঁজুন), 🔮 Output Prediction (output বলুন), ⌨️ Terminal Challenge (command লিখুন), 🧱 SQL Builder (টুকরো সাজিয়ে query), 🃏 Memory Match (জোড়া মেলান)। প্রতিটায় Level, timer, streak আর পয়েন্ট আছে; ভুলে পয়েন্ট কাটবে, Level বাড়লে সময় কমবে। সব গেম প্রতিবার নতুন করে তৈরি হয়।</p><p><b>⚡ Energy ও ❤️ Life:</b> সব game-এর একই energy (সর্বোচ্চ ৫০), Game Section-এর উপরে battery-র মতো দেখা যায়। ৫টা সঠিক MCQ = ১ energy, ১টা Written পড়া = ১ energy; Viva থেকে energy আসে না, একই প্রশ্ন আবার দাগালে আসে না। Game শুরুতে ১ energy লাগে। Life ৫টা game-এর প্রতিটার আলাদা (Scenario Journey-র ভেতরের সব অংশের life একটাই); ঝুঁকির পথে life যাবে, সময়ে refill হবে, daily exam (সহজ/মাঝারি/কঠিন) pass করলে নির্দিষ্ট game-এ free life। Progress প্রতিটা ধাপে auto-save — app crash বা বের হয়ে গেলেও সেখান থেকেই continue হবে।</p><p><b>🏙️ Long Campaign:</b> 🏢 Startup Tycoon (৬০ মাস company simulation), 🛡️ Cyber Defender (৯০ দিন, এশিয়া/ইউরোপ/আমেরিকা আক্রমণ), 🕵️ Turing Academy (১৮ দৃশ্যের গোয়েন্দা রহস্য), 🎭 The Insider (১২ অধ্যায় × ১৮ ধাপ, hacker দলের ভেতরে বিশ্বাস বনাম নিরাপত্তা)। প্রতিটা বড় ধাপে ১ energy, ভুল পথে ফেরত নেই, প্রতিবার নতুন গল্পের variation। Life শেষ হলে refill-এর অপেক্ষা অথবা daily exam pass করে free life।</p>',
  en:'<h3>🎮 Game Section (new)</h3>'
  +'<p>Learn through real-life scenarios: pick a big topic, start the journey, and each journey has 15 steps and every decision changes your path. The ending and a full recap wait at the finish.</p><ol>'
  +'<li>Open <b>Game Section</b> in the sidebar.</li>'
  +'<li>There are 5 games in total: Scenario Journey, Startup Tycoon, Cyber Defender, Turing Academy, and The Insider. Open Scenario Journey to find its 5 topic journeys (Networking, Database, Operating System, Cyber Security, Programming) and 5 action games inside it.</li>'
  +'<li>Read each situation and make a decision; see the consequence and move on. Right or wrong is not revealed mid-game.</li>'
  +'<li>At the end you get your ending, points, and a step-by-step recap. Names, numbers, and option order change every play.</li></ol>'+'<p><b>⚡ Action Games:</b> 🐛 Debug Hunt (find the bug), 🔮 Output Prediction (guess the output), ⌨️ Terminal Challenge (type commands), 🧱 SQL Builder (arrange query pieces), 🃏 Memory Match (match pairs). Each has levels, a timer, streaks and points; mistakes cost points and higher levels give less time. Every game is generated fresh each play.</p><p><b>⚡ Energy &amp; ❤️ Lives:</b> one shared energy for all games (max 50), shown like a battery at the top of the Game Section. 5 correct MCQs = 1 energy, reading 1 Written question = 1 energy; Viva gives none and repeats give none. Starting a game costs 1 energy. Lives are per game (all parts inside Scenario Journey share one life pool); risky paths cost lives, they refill over time, and passing a daily exam (easy/medium/hard) grants a free life in its game. Progress auto-saves every step — crash or exit and you resume exactly there.</p><p><b>🏙️ Long Campaign:</b> 🏢 Startup Tycoon (60-month company simulation), 🛡️ Cyber Defender (90 days, Asia/Europe/America attacks), 🕵️ Turing Academy (18-scene detective mystery), 🎭 The Insider (12 chapters × 18 steps, trust vs safety inside a hacker group). Each big step costs 1 energy, wrong paths are not refunded, and every run varies. Lives refill over time or via a passed daily exam.</p>'});
 }
 var seen=false;try{seen=localStorage.getItem(GKEY)==='1'}catch(e){}
 if(!seen){
  document.querySelectorAll('[data-go="help"],#helpBtn').forEach(function(b){
   if(!b.querySelector('.gm-newbadge')){
    var s=document.createElement('span');s.className='gm-newbadge';s.textContent='NEW';
    b.appendChild(s);
   }
   b.addEventListener('click',function(){
    try{localStorage.setItem(GKEY,'1')}catch(e){}
    document.querySelectorAll('.gm-newbadge').forEach(function(x){x.remove()});
   },{once:true});
  });
 }
}catch(e){}
})();
